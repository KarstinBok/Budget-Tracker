// Key-value storage on Cloudflare R2, with the small part of the Netlify Blobs API this app
// used, so the rest of the code didn't need to change. Every store is a folder of one R2
// bucket (binding DATA): store "japan-trip", key "trip-v1" -> object "japan-trip/trip-v1".
//
//   get(key, { type: "json" | "text" })        -> value, or null if there is none
//   getWithMetadata(key, { type })              -> { data, etag }, or null
//   setJSON(key, value, { onlyIfMatch | onlyIfNew }) / set(key, text, ...)
//                                               -> { modified }: false if the condition failed
//   delete(key), list({ prefix })               -> { blobs: [{ key }] }
//
// R2 is strongly consistent, and a conditional put on the ETag gives the same
// compare-and-swap that keeps two people saving at once from overwriting each other.

import { env } from "cloudflare:workers";

const read = (obj, type) => (type === "json" ? obj.json() : type === "arrayBuffer" ? obj.arrayBuffer() : obj.text());

export function getStore(options) {
  const name = typeof options === "string" ? options : options.name;
  const bucket = () => env.DATA;
  const path = (key) => `${name}/${key}`;

  async function put(key, body, opts = {}, contentType) {
    let onlyIf;
    if (opts.onlyIfMatch) onlyIf = { etagMatches: opts.onlyIfMatch };
    else if (opts.onlyIfNew) onlyIf = new Headers({ "if-none-match": "*" });
    const res = await bucket().put(path(key), body, { onlyIf, httpMetadata: { contentType } });
    return { modified: res !== null, etag: res?.etag };
  }

  return {
    async get(key, { type = "text" } = {}) {
      const obj = await bucket().get(path(key));
      return obj ? read(obj, type) : null;
    },
    async getWithMetadata(key, { type = "text" } = {}) {
      const obj = await bucket().get(path(key));
      return obj ? { data: await read(obj, type), etag: obj.etag } : null;
    },
    // value may be a string already made with JSON.stringify, to save doing it twice.
    setJSON(key, value, opts) {
      return put(key, typeof value === "string" ? value : JSON.stringify(value), opts, "application/json");
    },
    set(key, value, opts) {
      return put(key, value, opts, "text/plain");
    },
    async delete(key) {
      await bucket().delete(path(key));
    },
    async deleteMany(keys) {
      for (let i = 0; i < keys.length; i += 1000) await bucket().delete(keys.slice(i, i + 1000).map(path));
    },
    async list({ prefix = "" } = {}) {
      const blobs = [];
      let cursor;
      do {
        const page = await bucket().list({ prefix: path(prefix), cursor, limit: 1000 });
        for (const o of page.objects) blobs.push({ key: o.key.slice(name.length + 1) });
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      return { blobs };
    },
  };
}
