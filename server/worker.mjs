// The Cloudflare Worker: serves the API and the Claude connector, and runs the cron jobs.
// Everything else (the pages in public/) is served as static assets before this runs;
// see "assets" in wrangler.jsonc.
//
// Each handler in server/functions/ exports `default (req, context) => Response` and
// `config.path`, e.g. "/api/trip" or "/mcp/:key"; the routes below are built from those.

import * as backups from "./functions/backups.mjs";
import * as cardArt from "./functions/card-art.mjs";
import * as categorize from "./functions/categorize.mjs";
import * as daily from "./functions/daily.mjs";
import * as feedbackPhoto from "./functions/feedback-photo.mjs";
import * as feedback from "./functions/feedback.mjs";
import * as firefliesSync from "./functions/fireflies-sync.mjs";
import * as firefliesWebhook from "./functions/fireflies-webhook.mjs";
import * as fitness from "./functions/fitness.mjs";
import * as insurance from "./functions/insurance.mjs";
import * as journal from "./functions/journal.mjs";
import * as mcp from "./functions/mcp.mjs";
import * as notifications from "./functions/notifications.mjs";
import * as rate from "./functions/rate.mjs";
import * as trip from "./functions/trip.mjs";
import migrate from "./functions/migrate.mjs";
import { snapshotAll } from "./lib/backups.mjs";
import { firefliesConfigured, processPending } from "./lib/fireflies.mjs";

const handlers = [backups, cardArt, categorize, daily, feedbackPhoto, feedback, firefliesSync, firefliesWebhook,
  fitness, insurance, journal, mcp, notifications, rate, trip];

// "/mcp/:key" -> /^\/mcp\/(?<key>[^/]+)\/?$/
const routes = handlers.map((mod) => ({
  pattern: new RegExp(`^${mod.config.path.replace(/:(\w+)/g, "(?<$1>[^/]+)")}/?$`),
  handle: mod.default,
}));
routes.push({ pattern: /^\/api\/migrate\/?$/, handle: migrate });

const DAILY_CRON = "0 18 * * *"; // 2 am Singapore time

export default {
  async fetch(req, env, ctx) {
    const { pathname } = new URL(req.url);
    for (const { pattern, handle } of routes) {
      const m = pattern.exec(pathname);
      if (!m) continue;
      try {
        return await handle(req, { params: m.groups ?? {}, waitUntil: (p) => ctx.waitUntil(p) });
      } catch (err) {
        console.error(`${req.method} ${pathname} failed:`, err);
        return new Response(JSON.stringify({ error: "Something went wrong" }), {
          status: 500,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      }
    }
    // Not an API route: the page, or the site's 404.
    return env.ASSETS.fetch(req);
  },

  async scheduled(event, env, ctx) {
    if (event.cron === DAILY_CRON) {
      const saved = await snapshotAll();
      console.log(`Daily backup saved ${saved} document(s)`);
    } else if (firefliesConfigured()) {
      await processPending({ timeLimit: 10 * 60_000 });
    }
  },
};
