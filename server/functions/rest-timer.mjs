// ⏰ Rest timer heads-up for 🏋️ Workouts: a push notification 10 seconds before a rest ends,
// for when the app is in the background (the page's own timers stop then).
//   POST /api/rest-timer { op: "schedule", endpoint, at }   push to this device at `at` (ms)
//   POST /api/rest-timer { op: "cancel", endpoint }          rest skipped, changed or back in the app
// Each device has one pending alert. Scheduling sets an alarm (server/lib/rest-timer-alarm.mjs)
// for `at`, which sends the push only if that alert is still the latest one.

import { env } from "cloudflare:workers";
import { createHash, randomUUID } from "node:crypto";
import { json, passcodeError } from "../lib/shared-doc.mjs";
import { notifyStore, pushTo } from "../lib/notify.mjs";

export const MAX_WAIT_MS = 14 * 60 * 1000;
export const restKey = (endpoint) => `rest/${createHash("sha256").update(endpoint).digest("hex").slice(0, 32)}`;

export default async (req) => {
  const denied = passcodeError(req);
  if (denied) return denied;
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await req.json().catch(() => null);
  const endpoint = String(body?.endpoint ?? "");
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000) return json({ error: "Turn on notifications first" }, 400);
  const store = notifyStore();

  if (body.op === "cancel") {
    await store.delete(restKey(endpoint));
    return json({ ok: true });
  }
  if (body.op !== "schedule") return json({ error: "Unknown operation" }, 400);
  const at = Number(body.at);
  if (!Number.isFinite(at) || at < Date.now() - 5000 || at > Date.now() + MAX_WAIT_MS) return json({ error: "Pick a time within 14 minutes" }, 400);

  const id = randomUUID();
  await store.setJSON(restKey(endpoint), { id, at, endpoint, title: String(body.title ?? "").slice(0, 80), text: String(body.text ?? "").slice(0, 160) });
  try {
    await env.REST_TIMER.get(env.REST_TIMER.idFromName(restKey(endpoint))).schedule(endpoint, id, at);
  } catch (err) {
    return json({ error: `Couldn't start the rest timer (${err.message})` }, 502);
  }
  return json({ ok: true, id });
};

// At the alert's time: pushes "10 seconds left" to the device, unless the alert was
// cancelled or replaced since.
export async function sendRestAlert(endpoint, id) {
  const store = notifyStore();
  const key = restKey(endpoint);
  const alert = await store.get(key, { type: "json" });
  if (alert?.id !== id) return; // cancelled, or a newer rest replaced it
  await store.delete(key);
  await pushTo(endpoint, {
    title: alert.title || "⏱ 10 seconds left",
    body: alert.text || "Rest is nearly over. Get ready for your next set!",
    url: "/workouts/", tag: "rest-timer", renotify: true,
  });
}

export const config = { module: "workouts", path: "/api/rest-timer" };
