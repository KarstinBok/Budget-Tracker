// ⏰ Rest timer heads-up for 🏋️ Workouts: a push notification 10 seconds before a rest ends,
// for when the app is in the background (the page's own timers stop then).
//   POST /api/rest-timer { op: "schedule", endpoint, at }   push to this device at `at` (ms)
//   POST /api/rest-timer { op: "cancel", endpoint }          rest skipped, changed or back in the app
// Each device has one pending alert. Scheduling starts rest-timer-background, which waits
// until `at` and sends the push only if that alert is still the latest one.

import { createHash, randomUUID } from "node:crypto";
import { json, passcodeError } from "../lib/shared-doc.mjs";
import { internalToken, notifyStore } from "../lib/notify.mjs";

export const MAX_WAIT_MS = 14 * 60 * 1000; // background functions run for up to 15 minutes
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
  const site = process.env.URL || new URL(req.url).origin;
  const res = await fetch(new URL("/.netlify/functions/rest-timer-background", site), {
    method: "POST",
    headers: { "content-type": "application/json", "x-internal-token": await internalToken("rest-timer") },
    body: JSON.stringify({ endpoint, id }),
  }).catch((err) => ({ ok: false, status: err.message }));
  if (!res.ok) return json({ error: `Couldn't start the rest timer (${res.status})` }, 502);
  return json({ ok: true, id });
};

export const config = { path: "/api/rest-timer" };
