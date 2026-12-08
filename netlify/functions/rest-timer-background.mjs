// Background job for the rest timer (see rest-timer.mjs): waits until the alert's time, then
// pushes "10 seconds left" to the device, unless the alert was cancelled or replaced since.
// Netlify runs "*-background" functions for up to 15 minutes. Only rest-timer can start it.

import { timingSafeEqual } from "node:crypto";
import { internalToken, notifyStore, pushTo } from "../lib/notify.mjs";
import { MAX_WAIT_MS, restKey } from "./rest-timer.mjs";

const same = (a, b) => {
  const x = Buffer.from(String(a ?? "")), y = Buffer.from(String(b ?? ""));
  return x.length === y.length && timingSafeEqual(x, y);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default async (req) => {
  if (!same(req.headers.get("x-internal-token"), await internalToken("rest-timer"))) return;
  const { endpoint, id } = (await req.json().catch(() => null)) ?? {};
  if (!endpoint || !id) return;
  const store = notifyStore();
  const key = restKey(endpoint);
  const deadline = Date.now() + MAX_WAIT_MS;
  for (;;) {
    const alert = await store.get(key, { type: "json" });
    if (alert?.id !== id) return; // cancelled, or a newer rest replaced it
    const wait = alert.at - Date.now();
    if (wait <= 0 || Date.now() > deadline) break;
    await sleep(Math.min(wait, 20000)); // wake up now and then to notice a cancel
  }
  const alert = await store.get(key, { type: "json" });
  if (alert?.id !== id) return;
  await store.delete(key);
  await pushTo(endpoint, {
    title: alert.title || "⏱ 10 seconds left",
    body: alert.text || "Rest is nearly over. Get ready for your next set!",
    url: "/fitness/#workouts", tag: "rest-timer", renotify: true,
  });
};
