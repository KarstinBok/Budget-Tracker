// Copies everything from the Netlify site to the Cloudflare Worker: every Netlify Blobs
// store (the shared documents, backups, the 🔔 list and push keys, photos…) and,
// with --secrets, the Netlify environment variables as Worker secrets.
// Run by .github/workflows/migrate.yml, or by hand:
//
//   NETLIFY_AUTH_TOKEN=… NETLIFY_SITE_ID=… TARGET_URL=https://….workers.dev MIGRATE_KEY=… \
//     node scripts/migrate-from-netlify.mjs [--secrets secrets.json]
//
// Safe to run again: items are copied over what the Worker has, except a shared document
// (trip, expenses, diary…) that has already been changed on Cloudflare since: that one is
// kept and reported. Checks the counts at the end and exits with an error if anything is
// missing.

import { writeFileSync } from "node:fs";
import { getStore } from "@netlify/blobs";

const STORES = ["japan-trip", "japan-trip-backups", "notify", "feedback-photos", "card-art", "strava", "telegram"];
// Environment variables copied as Worker secrets (the ones the app reads).
const SECRETS = ["ANTHROPIC_API_KEY", "CLAUDE_MODEL", "FIREFLIES_API_KEY", "FIREFLIES_WEBHOOK_SECRET",
  "FITNESS_MCP_KEY", "FDC_API_KEY", "TRIP_PASSCODE", "GEMINI_API_KEY", "GEMINI_MODEL", "STRAVA_CLIENT_ID",
  "STRAVA_CLIENT_SECRET", "TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET", "TELEGRAM_USERS"];

const { NETLIFY_AUTH_TOKEN: token, NETLIFY_SITE_ID: siteID, MIGRATE_KEY: migrateKey } = process.env;
const target = String(process.env.TARGET_URL ?? "").replace(/\/+$/, "");
for (const [name, value] of Object.entries({ NETLIFY_AUTH_TOKEN: token, NETLIFY_SITE_ID: siteID, TARGET_URL: target, MIGRATE_KEY: migrateKey })) {
  if (!value) throw new Error(`Set ${name}`);
}

async function put(store, key, value, isJson) {
  const url = `${target}/api/migrate?store=${encodeURIComponent(store)}&key=${encodeURIComponent(key)}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: "PUT",
      headers: { "x-migrate-key": migrateKey, "content-type": isJson ? "application/json" : "text/plain" },
      body: value,
    }).catch((err) => ({ ok: false, status: err.message }));
    if (res.ok) return;
    if (attempt >= 8) throw new Error(`Couldn't copy ${store}/${key}: ${res.status}`);
    await sleep(1000 * attempt);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A new secret reaches Cloudflare's servers gradually, so a request can still land on the
// Worker version from before MIGRATE_KEY was set (404): those are retried.
async function targetKeys(store, tries = 10) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${target}/api/migrate?store=${store}`, { headers: { "x-migrate-key": migrateKey } }).catch((err) => ({ ok: false, status: err.message }));
    if (res.ok) return new Set((await res.json()).keys);
    if (attempt >= tries) throw new Error(`The Worker's import isn't on (${res.status}): is MIGRATE_KEY set as a Worker secret?`);
    await sleep(3000);
  }
}

// Waits until the import has answered 8 times in a row (up to about 3 minutes).
async function waitForImport() {
  let inARow = 0;
  for (let i = 0; i < 90 && inARow < 8; i++) {
    const res = await fetch(`${target}/api/migrate?store=japan-trip`, { headers: { "x-migrate-key": migrateKey } }).catch(() => ({ ok: false }));
    inARow = res.ok ? inARow + 1 : 0;
    await sleep(res.ok ? 500 : 2000);
  }
  if (inARow < 8) throw new Error("The Worker's import didn't turn on: is MIGRATE_KEY set as a Worker secret?");
  console.log("The Worker's import is on.");
}

// Not copied: phones' push sign-ups and pending rest-timer alerts belong to the old address
// (each phone turns notifications on again at the new one).
const SKIP = (store, key) => store === "notify" && (key === "subs" || key.startsWith("rest/"));

async function copyStore(name) {
  const source = getStore({ name, siteID, token });
  const blobs = (await source.list()).blobs.filter((b) => !SKIP(name, b.key));
  if (name === "japan-trip" && !blobs.length) throw new Error("Netlify returned no data for this site: check NETLIFY_SITE_ID (and that NETLIFY_AUTH_TOKEN is yours).");
  let done = 0;
  const queue = [...blobs];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let b; (b = queue.shift()); ) {
      const value = await source.get(b.key, { type: "text" });
      if (value === null) continue;
      let parsed;
      try { parsed = JSON.parse(value); } catch { parsed = undefined; }
      if (name === "japan-trip" && Number.isFinite(parsed?.version)) {
        const there = await fetch(`${target}/api/migrate?store=${name}&key=${encodeURIComponent(b.key)}`, { headers: { "x-migrate-key": migrateKey } }).then((r) => r.json());
        if (there.version > parsed.version) {
          console.log(`  ${name}/${b.key}: kept Cloudflare's copy (version ${there.version}, newer than Netlify's ${parsed.version})`);
          done++;
          continue;
        }
      }
      await put(name, b.key, value, parsed !== undefined);
      if (++done % 100 === 0) console.log(`  ${name}: ${done}/${blobs.length}`);
    }
  }));
  const copied = await targetKeys(name);
  const missing = blobs.filter((b) => !copied.has(b.key)).map((b) => b.key);
  console.log(`${name}: ${blobs.length} item(s) on Netlify, ${copied.size} on Cloudflare${missing.length ? `, MISSING ${missing.length}: ${missing.slice(0, 5).join(", ")}` : ""}`);
  return missing.length;
}

// The site's environment variables, for the production deploy context.
async function netlifyEnv() {
  const api = (path) => fetch(`https://api.netlify.com/api/v1${path}`, { headers: { authorization: `Bearer ${token}` } })
    .then(async (r) => { if (!r.ok) throw new Error(`Netlify API ${path}: ${r.status}`); return r.json(); });
  const site = await api(`/sites/${siteID}`);
  const vars = await api(`/accounts/${site.account_id ?? site.account_slug}/env?site_id=${siteID}`);
  const out = {};
  for (const v of vars) {
    if (!SECRETS.includes(v.key)) continue;
    const value = (v.values.find((x) => x.context === "production") ?? v.values.find((x) => x.context === "all"))?.value;
    if (value) out[v.key] = value;
  }
  return out;
}

await waitForImport(); // stops here if the Worker's import isn't on
let missing = 0;
for (const name of STORES) missing += await copyStore(name);

const secretsFile = process.argv[process.argv.indexOf("--secrets") + 1];
if (process.argv.includes("--secrets") && secretsFile) {
  const env = await netlifyEnv();
  writeFileSync(secretsFile, JSON.stringify(env), { mode: 0o600 });
  console.log(`Netlify environment variables to copy: ${Object.keys(env).join(", ") || "none"}`);
}

if (missing) {
  console.error(`${missing} item(s) didn't copy. Run it again.`);
  process.exit(1);
}
console.log("All data copied.");
