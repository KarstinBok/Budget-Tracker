# Life Kalicc

Karstin and Lilin's shared apps (expenses, food & weight, workouts, toilet log, insurance, Japan trip
budget and journal). Static front end in `public/` (plain HTML, CSS and ES modules, no build
step), served by a Cloudflare Worker (`server/worker.mjs`, `wrangler.jsonc`) with API handlers
in `server/functions/`, data in Cloudflare R2 (`server/lib/store.mjs`). Pushes to `main` deploy
through `.github/workflows/cloudflare.yml`. See README.md.

- Run locally: `npm run dev` (wrangler dev, http://localhost:8787; secrets in `.dev.vars`).
- Workers Free plan: 10 ms of CPU per request. Avoid extra `JSON.stringify`/`JSON.parse` of the
  big documents (daily, fitness) in a request; there are no background functions (see
  `server/lib/keep-going.mjs`, the cron jobs in `server/worker.mjs` and the rest-timer alarm).
- The app is split into modules (`public/modules.js`): what an installation has is `MODULES` in
  `wrangler.jsonc`. A new page or API belongs to one; follow the steps at the top of that file.
- There are no tests, linter or type checker; check changes in the browser.

## Feature Log
This repo has a feature log in `public/data/features.js`, rendered in Settings (`/settings/`, 🧩 Feature log, via `public/settings/feature-log.js`) and mirrored in FEATURES.md.
Whenever you add, change, or remove a feature (frontend, backend, infra, tooling — anything):
1. Add/update/remove the entry in the data file (keep `id` stable; set status correctly).
2. Add a one-line entry to `changelog` with today's date.
3. Update `lastUpdated` and regenerate FEATURES.md (`npm run features:md`, which also runs `npm run features:check`).
Never put secrets or env var values in the log.

Entries stay sorted by category (the order of `CATEGORIES` in the data file), then name, and every entry needs at least one real file path; `npm run features:check` enforces both.

## Git workflow

- After finishing each task, commit the changes with a clear, descriptive commit message.
- Push straight to `main`.
- Don't create branches or pull requests unless explicitly asked.
