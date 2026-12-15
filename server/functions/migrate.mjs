// One-off copy of the data from Netlify Blobs (scripts/migrate-from-netlify.mjs).
// Off unless the Worker has a MIGRATE_KEY secret (16+ characters); delete that secret
// once the copy is done.
//
//   PUT /api/migrate?store=<store>&key=<key>   header x-migrate-key, body: the value as is
//   GET /api/migrate?store=<store>             header x-migrate-key -> { keys: [...] }
//   GET /api/migrate?store=<store>&key=<key>   -> { version } of that JSON document, or null

import { getStore } from "../lib/store.mjs";
import { sameSecret } from "../lib/fireflies.mjs";
import { json } from "../lib/shared-doc.mjs";

export const STORES = ["japan-trip", "japan-trip-backups", "notify", "feedback-photos", "card-art", "strava", "telegram"];

export default async (req) => {
  const secret = process.env.MIGRATE_KEY;
  if (!secret || secret.length < 16 || !sameSecret(req.headers.get("x-migrate-key"), secret)) return new Response("Not found", { status: 404 });

  const url = new URL(req.url);
  const name = url.searchParams.get("store");
  if (!STORES.includes(name)) return json({ error: `store must be one of ${STORES.join(", ")}` }, 400);

  if (req.method === "GET" && url.searchParams.has("key")) {
    const doc = await getStore(name).get(url.searchParams.get("key"), { type: "json" }).catch(() => null);
    return json({ version: doc?.version ?? null });
  }
  if (req.method === "GET") {
    const { blobs } = await getStore(name).list();
    return json({ keys: blobs.map((b) => b.key) });
  }
  if (req.method === "PUT") {
    const key = url.searchParams.get("key") ?? "";
    if (!key || key.length > 500) return json({ error: "key needed" }, 400);
    const type = req.headers.get("content-type") ?? "";
    const store = getStore(name);
    await (type.includes("json") ? store.setJSON(key, await req.text()) : store.set(key, await req.text()));
    return json({ ok: true });
  }
  return json({ error: "Method not allowed" }, 405);
};
