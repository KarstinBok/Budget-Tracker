// The Cloudflare Worker: serves the API and the Claude connector, and runs the cron jobs.
// Everything else (the pages in public/) is served as static assets before this runs;
// see "assets" in wrangler.jsonc.
//
// Each handler in server/functions/ exports `default (req, context) => Response` and
// `config.path`, e.g. "/api/trip" or "/mcp/:key"; the routes below are built from those. With
// `config.module` (an id or a list, public/modules.js) it only answers when one is included.

import * as backups from "./functions/backups.mjs";
import * as cardArt from "./functions/card-art.mjs";
import * as categorize from "./functions/categorize.mjs";
import * as daily from "./functions/daily.mjs";
import * as feedbackPhoto from "./functions/feedback-photo.mjs";
import * as feedback from "./functions/feedback.mjs";
import * as firefliesSync from "./functions/fireflies-sync.mjs";
import * as firefliesWebhook from "./functions/fireflies-webhook.mjs";
import * as fitness from "./functions/fitness.mjs";
import * as insights from "./functions/insights.mjs";
import * as insurance from "./functions/insurance.mjs";
import * as journal from "./functions/journal.mjs";
import * as mcp from "./functions/mcp.mjs";
import * as modules from "./functions/modules.mjs";
import * as notifications from "./functions/notifications.mjs";
import * as rate from "./functions/rate.mjs";
import * as restTimer from "./functions/rest-timer.mjs";
import * as strava from "./functions/strava.mjs";
import * as telegram from "./functions/telegram-webhook.mjs";
import * as trip from "./functions/trip.mjs";
import migrate from "./functions/migrate.mjs";
import { snapshotAll } from "./lib/backups.mjs";
import { firefliesConfigured, processPending } from "./lib/fireflies.mjs";
import { refreshInsights } from "./lib/insights.mjs";
import { hasModule, missingMessage } from "./lib/modules.mjs";
import { json } from "./lib/shared-doc.mjs";

export { RestTimer } from "./lib/rest-timer-alarm.mjs";

const handlers = [backups, cardArt, categorize, daily, feedbackPhoto, feedback, firefliesSync, firefliesWebhook,
  fitness, insights, insurance, journal, mcp, modules, notifications, rate, restTimer, strava, telegram, trip];

// "/mcp/:key" -> /^\/mcp\/(?<key>[^/]+)\/?$/ (config.path can also be a list of paths)
const routes = handlers.flatMap((mod) => [mod.config.path].flat().map((path) => ({
  pattern: new RegExp(`^${path.replace(/:(\w+)/g, "(?<$1>[^/]+)")}/?$`),
  handle: mod.default,
  module: mod.config.module,
})));
routes.push({ pattern: /^\/api\/migrate\/?$/, handle: migrate });

const BACKUP_CRON = "0 18 * * *"; // 2 am Singapore time
const INSIGHTS_CRON = "0 23 * * *"; // 7 am Singapore time

export default {
  async fetch(req, env, ctx) {
    const { pathname } = new URL(req.url);
    for (const { pattern, handle, module } of routes) {
      const m = pattern.exec(pathname);
      if (!m) continue;
      if (!hasModule(module)) return json({ error: missingMessage(module) }, 403);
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
    if (event.cron === BACKUP_CRON) {
      const saved = await snapshotAll();
      console.log(`Daily backup saved ${saved} document(s)`);
    } else if (event.cron === INSIGHTS_CRON) {
      const snap = await refreshInsights();
      console.log(`Insights for ${snap.day} built for ${Object.keys(snap.people).join(", ")}`);
    } else if (firefliesConfigured() && hasModule("travel")) {
      await processPending({ timeLimit: 10 * 60_000 });
    }
  },
};
