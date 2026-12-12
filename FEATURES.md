# Life Kalicc — Feature Log
Version 1.0.0 · Last updated 2026-12-12 · 171 features

<!-- Generated from public/data/features.js by `npm run features:md`. Don't edit by hand. -->

## Stack
- Framework: Static HTML + vanilla JavaScript ES modules (no front-end build)
- Language: JavaScript (ES modules); Java for the Android wrapper
- Package manager: npm
- Backend: Netlify Functions (Node.js, bundled with esbuild)
- Database: Netlify Blobs (JSON documents, ETag compare-and-swap)
- Hosting: Netlify (japan-trip-budget.netlify.app)
- Auth: None; optional shared passcode and a per-device name
- Styling: One hand-written stylesheet (public/style.css) with CSS variables, light and dark
- Mobile: Installable PWA + Android WebView app (Gradle, GitHub Actions)
- AI: Anthropic Claude API; MCP connector for the Claude app

## Summary
| Category | Count | Live | Partial/Planned |
|---|---|---|---|
| Frontend — Pages & Navigation | 12 | 12 | 0 |
| Frontend — UI & Interactions | 61 | 61 | 0 |
| Frontend — State & Client Storage | 6 | 6 | 0 |
| Authentication & Authorisation | 3 | 3 | 0 |
| Backend — API & Server Logic | 23 | 23 | 0 |
| Backend — MCP / Agent Tools | 10 | 10 | 0 |
| Data & Database | 6 | 6 | 0 |
| Integrations & Third-party Services | 5 | 5 | 0 |
| AI / ML | 4 | 4 | 0 |
| Notifications & Messaging | 3 | 3 | 0 |
| Security & Privacy | 8 | 8 | 0 |
| Performance & Offline | 7 | 7 | 0 |
| Native App (Android) | 5 | 5 | 0 |
| Accessibility & Localisation | 4 | 4 | 0 |
| Analytics & Logging | 2 | 2 | 0 |
| Infrastructure & Deployment | 6 | 6 | 0 |
| Developer Tooling & Testing | 3 | 3 | 0 |
| Planned / Partial | 3 | 0 | 3 |
| **Total** | **171** | **168** | **3** |

## Frontend — Pages & Navigation
- **🏠 Home button on every page** (`live`, user, frontend) — Each app's top bar has a 🏠 link back to the home page.
  Files: `public/daily/index.html`, `public/fitness/index.html`, `public/settings/index.html`
- **App map** (`live`, user, frontend) — A tree in Settings of every page and the button that reaches it.
  Files: `public/settings/index.html` · Added: 2026-11-10
- **Apps bottom bar** (`live`, user, frontend) — A bottom navigation bar on the home page with Expenses, Food, Toilet, Insurance, Japan and Settings.
  Files: `public/index.html`, `public/style.css` · Added: 2026-11-12
- **Everyday expenses page** (`live`, user, frontend) — /daily/: day-to-day SGD spending with 👤 Personal and 🤝 Shared screens (#personal, #shared) and a bottom bar of views: 🧾 Spending, 📊 Overview, 💳 Cards and ⚙️ Settings.
  Files: `public/daily/index.html`, `public/daily/daily.js` · Added: 2026-11-06
- **Food & fitness page** (`live`, user, frontend) — /fitness/: a calorie and macro diary per person with 📒 Diary and 📈 Progress tabs (#diary, #progress) and a 🎯 Goals dialog.
  Files: `public/fitness/index.html`, `public/fitness/fitness.js` · Added: 2026-11-07
- **Home page** (`live`, user, frontend) — The app's start page (/): today at a glance, quick-add buttons and a bottom bar of apps. Opened by the installed web app and the Android app. _Note: Was the Japan budget page until the budget moved to /japan/._
  Files: `public/index.html`, `public/home.js` · Added: 2026-10-26
- **Insurance page** (`live`, user, frontend) — /insurance/: Karstin and Lilin's insurance plans, what they cost, when they're due and what they cover.
  Files: `public/insurance/index.html`, `public/insurance/insurance.js` · Added: 2026-11-09
- **Japan trip budget page** (`live`, user, frontend) — /japan/: the shared Japan trip budget in ¥ and S$, with a daily table, summary, payments, settle-up and trip settings. _Note: Moved from / to /japan/ on 2026-11-07._
  Files: `public/japan/index.html`, `public/app.js` · Added: 2026-10-26
- **Quick-add deep links** (`live`, user, frontend) — Links like /daily/?add=personal&from=home open an app straight into its add dialog; with from=home the page returns to / when the dialog closes and the home page shows the saved message. _Note: Actions: add=personal|shared|income|payment (expenses), food|weight|exercise (fitness), add=1 (toilet)._
  Files: `public/common.js`, `public/index.html` · Added: 2026-11-07
- **Settings page** (`live`, user, frontend) — /settings/: who's using this phone, appearance, feedback, the app map and this feature log.
  Files: `public/settings/index.html`, `public/settings/settings.js` · Added: 2026-11-10
- **Toilet log page** (`live`, user, frontend) — /toilet/: each person's toilet visits by date and time, with the type on the Bristol stool scale. The old /fitness/#toilet link redirects here.
  Files: `public/toilet/index.html`, `public/toilet/toilet.js` · Added: 2026-11-09
- **Trip journal page** (`live`, user, frontend) — /journal.html: write-ups of what happened on the trip with lessons learned, linked from the Japan page (📒 Journal).
  Files: `public/journal.html`, `public/journal.js` · Added: 2026-10-25

## Frontend — UI & Interactions
- **Add / edit / delete an expense** (`live`, user, fullstack) — Dialog with category buttons, an amount that accepts forms like "$12.5" or "S$ 12", date, note and Paid with. Tapping an expense edits or deletes it. The last category used is preselected.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `netlify/functions/daily.mjs` · Added: 2026-11-06
- **Add food** (`live`, user, frontend) — 🕒 Recent, 📖 Recipes and ✏️ Manual tabs. Picked foods go to a check-before-logging list with portion scaling (× or grams); one tap logs to the meal that fits the time of day and the dialog stays open. _Note: One-tap logging without a Log food button since 2026-11-10._
  Files: `public/fitness/fitness.js`, `public/fitness/index.html` · Added: 2026-11-07
- **Borrowed-card debts** (`live`, user, fullstack) — Paying a personal expense with the other person's card means owing them the whole amount; on a shared expense the card's owner counts as the payer.
  Files: `public/calc.js`, `netlify/functions/daily.mjs` · Added: 2026-11-07
- **Card pictures** (`live`, user, fullstack) — A picture of each card's front, cropped card-shaped and compressed to a small JPEG on the phone, shown on the 💳 Cards tiles.
  Files: `public/daily/daily.js`, `netlify/functions/card-art.mjs` · Added: 2026-11-08
- **Cards and accounts** (`live`, user, fullstack) — Each card or bank account has an owner, emoji and the categories it's for. Adding an expense picks the card for that category (your own first). A card with expenses can't be removed or given to someone else. _Note: Accounts (kind "account") added 2026-11-10._
  Files: `public/daily/daily.js`, `netlify/functions/daily.mjs` · Added: 2026-11-06
- **Cover check** (`live`, user, frontend) — For each person, whether they have hospitalisation, critical illness, life, personal accident and disability cover.
  Files: `public/insurance/insurance.js` · Added: 2026-11-09
- **Daily spending table** (`live`, user, frontend) — One row per calendar day with today on top, a week at a time; scrolls back to the first expense, 📅 Go to date and ⬆ Today, a sticky footer with the last 7 days' total and average, and tap-to-expand expenses under an amount.
  Files: `public/daily/daily.js`, `public/daily/index.html` · Added: 2026-11-07
- **Dish ingredient breakdown** (`live`, user, frontend) — Foods logged by Claude (💬) show each ingredient's estimated grams and nutrition with a link to its source.
  Files: `public/fitness/fitness.js` · Added: 2026-11-07
- **Edit, move or delete a logged food** (`live`, user, fullstack) — Tap a food to change its numbers, move it to another meal or delete it.
  Files: `public/fitness/fitness.js`, `netlify/functions/fitness.mjs` · Added: 2026-11-07
- **Exercise logging** (`live`, user, fullstack) — Pick an activity and minutes; calories burned are estimated from MET values and the latest weight, or typed in.
  Files: `public/fitness/fitness.js`, `netlify/functions/fitness.mjs` · Added: 2026-11-07
- **Expenses CSV and JSON export** (`live`, user, frontend) — Downloads every expense as CSV, or the whole document as JSON.
  Files: `public/daily/daily.js` · Added: 2026-11-06
- **Expenses settings** (`live`, user, fullstack) — Rename people (their expenses, cards and payments follow), add/edit/remove categories (not while in use), edit Which card for what, and download data.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `netlify/functions/daily.mjs` · Added: 2026-11-06
- **Expenses summary chart** (`live`, user, frontend) — 📊 Summary with an SVG donut by category and category rows.
  Files: `public/daily/daily.js` · Added: 2026-11-06
- **Favourite foods** (`live`, user, fullstack) — Per-person favourites shown first when adding food, ordered by how often they're logged. A favourite is a copy, so it stays when the original log is deleted. _Note: Most-logged-first ordering added 2026-11-15._
  Files: `public/fitness/fitness.js`, `netlify/functions/fitness.mjs` · Added: 2026-11-10
- **Feature log** (`live`, user, frontend) — This list: every feature of the app by category, with search, status and layer filters, technical details and a changelog, read from one data file.
  Files: `public/data/features.js`, `public/settings/feature-log.js`, `public/settings/index.html` · Added: 2026-12-12
- **Feedback form** (`live`, user, fullstack) — 💬 Send a problem, idea or other note for a part of the app; the list shows everything sent with a status (open, planned, done, won't do) that can be changed, and any reply.
  Files: `public/settings/settings.js`, `public/settings/index.html`, `netlify/functions/feedback.mjs` · Added: 2026-11-12
- **Feedback screenshots with highlighting** (`live`, user, fullstack) — Attach up to 4 screenshots and circle (pen) or box the problem on a canvas with undo; images are scaled and JPEG-compressed on the phone before upload.
  Files: `public/settings/settings.js`, `netlify/functions/feedback-photo.mjs` · Added: 2026-11-14
- **Food calendar and streak** (`live`, user, frontend) — A month calendar ticking days that stayed within the calorie goal, plus the streak of days within goal; tap a day to open it.
  Files: `public/fitness/fitness.js` · Added: 2026-11-10
- **Food diary** (`live`, user, frontend) — Each day in four meals plus exercise and weight, with Goal − Food + Exercise = Remaining and protein, carbs and fat against goals. Switch between Karstin's and Lilin's diary.
  Files: `public/fitness/fitness.js`, `public/fitness/index.html` · Added: 2026-11-07
- **Forms fit above the phone keyboard** (`live`, user, frontend) — The viewport resizes for the on-screen keyboard (interactive-widget=resizes-content) and a focused field inside a dialog is scrolled into view.
  Files: `public/theme.js`, `public/settings/index.html` · Added: 2026-11-09
- **Goals** (`live`, user, fullstack) — 🎯 Sex, birth year, height, goal weight, weekly goal (±1 kg), activity level or a custom calorie goal, macro split, and switches for adding exercise back, making up for going over, and over-calorie alerts.
  Files: `public/fitness/fitness.js`, `public/fitness/index.html`, `netlify/functions/fitness.mjs` · Added: 2026-11-07
- **Home calendar** (`live`, user, frontend) — 📅 A month calendar per person: calories met or over, toilet visits and, for a tapped day, what was eaten, logged and spent. The card shows the last 7 days as small marks.
  Files: `public/home.js`, `public/index.html` · Added: 2026-11-16
- **Income** (`live`, user, fullstack) — 💰 Income entries (transfer, winnings, salary, gift, refund, other) with who it came from and which account it landed in. An Expense / Income switch sits at the top of the add form.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `netlify/functions/daily.mjs` · Added: 2026-11-12
- **Insurance plans** (`live`, user, fullstack) — Add and edit plans: type, status, insurer, policy no., whose (or Joint), monthly/yearly cost (each fills in the other), frequency, paid with (including cards from Everyday expenses), payment term, cover until, sum assured, what it covers, agent and a link. Filter by person.
  Files: `public/insurance/insurance.js`, `public/insurance/index.html`, `netlify/functions/insurance.mjs` · Added: 2026-11-09
- **Journal entries** (`live`, user, fullstack) — Entries with date, topic, title and a write-up of any length (long ones collapse), grouped by trip day. Deleting takes two clicks.
  Files: `public/journal.js`, `public/journal.html`, `netlify/functions/journal.mjs` · Added: 2026-10-25
- **Journal Markdown export and print** (`live`, user, frontend) — Export Markdown downloads the lessons and whole journal as one file; Print prints every write-up in full (Android print dialog inside the app).
  Files: `public/journal.js` · Added: 2026-10-25
- **Journal search and topic filter** (`live`, user, frontend) — Filter entries by text or topic.
  Files: `public/journal.js`, `public/journal.html` · Added: 2026-10-25
- **Lessons learned** (`live`, user, fullstack) — Lessons on an entry marked ⚠️ Avoid, 💡 Tip or ✅ Do again; Lessons to remember collects them all, filterable and linked to their entry.
  Files: `public/journal.js`, `netlify/functions/journal.mjs` · Added: 2026-10-25
- **Light / dark / auto theme** (`live`, user, frontend) — Per-device Auto, Light or Dark mode, applied in <head> so pages never flash the wrong colours. A 🌓 menu is added to every top bar and Settings has a picker; the browser theme-color follows, and other open tabs update via the storage event.
  Files: `public/theme.js`, `public/style.css`, `public/settings/settings.js` · Added: 2026-11-09
- **Live / saving / offline indicator** (`live`, user, frontend) — A badge showing Live, Saving…, Reconnecting…, Offline or Not saved for the synced document.
  Files: `public/common.js` · Added: 2026-10-24
- **Mark a premium paid** (`live`, user, fullstack) — Moves the plan's next payment date on by its frequency and keeps the last 60 payments.
  Files: `public/insurance/insurance.js`, `netlify/functions/insurance.mjs` · Added: 2026-11-09
- **Month by month** (`live`, user, frontend) — 📅 Months lists every month's total, average per day, count and ▲▼ against the monthly average; tapping one opens it.
  Files: `public/daily/daily.js` · Added: 2026-11-07
- **No pinch zoom** (`live`, user, frontend) — Pinch and gesture zoom are blocked (user-scalable=no plus gesture/touchmove handlers for iPhone Safari) so the app feels native. _Note: Trade-off: people who rely on zoom can't use it._
  Files: `public/theme.js` · Added: 2026-11-12
- **Overview cards and month browsing** (`live`, user, frontend) — Spent this month, average per day, top category and change from last month, with ‹ › to browse months.
  Files: `public/daily/daily.js`, `public/daily/index.html` · Added: 2026-11-06
- **Overview fold-outs** (`live`, user, frontend) — Summary, Payments, Months and Recent changes open one at a time from a row of buttons; the last one opened is remembered.
  Files: `public/daily/daily.js`, `public/daily/index.html` · Added: 2026-11-06
- **Payments due** (`live`, user, frontend) — A next-payment card and a list of payments due in the next 30 days or overdue, highlighted within 7 days.
  Files: `public/insurance/insurance.js` · Added: 2026-11-09
- **Print styles** (`live`, user, frontend) — A print stylesheet hides controls when printing (used by the journal's Print).
  Files: `public/style.css`
- **Progress** (`live`, user, frontend) — 📈 Current and goal weight with an estimated date, the daily goal, last 7 days' average, an SVG weight chart with a goal line (1 mo / 3 mo / 1 yr), calories for the last 14 days against the goal, average macros on logged days and every weigh-in.
  Files: `public/fitness/fitness.js`, `public/fitness/index.html` · Added: 2026-11-07
- **Quick add buttons** (`live`, user, frontend) — Home buttons for Expense, Shared expense, Food, Food photo (opens Claude), Weight, Exercise, Income, Record a payment and Poop.
  Files: `public/index.html` · Added: 2026-11-07
- **Saved foods and recipes** (`live`, user, fullstack) — A shared library of foods and home recipes with nutrition per portion and the full recipe text, added to a diary in one tap.
  Files: `public/fitness/fitness.js`, `netlify/functions/fitness.mjs` · Added: 2026-11-07
- **Settle up and record a payment** (`live`, user, fullstack) — Shows who owes whom across shared expenses, borrowed cards and payments, as the fewest transfers, on both screens and the home page. 💸 Record a payment logs money paid back.
  Files: `public/calc.js`, `public/daily/daily.js`, `netlify/functions/daily.mjs` · Added: 2026-11-06
- **Shared expenses and splits** (`live`, user, fullstack) — Shared expenses record who paid and split equally or by custom percentages; shares are normalised on the server.
  Files: `public/daily/daily.js`, `netlify/functions/daily.mjs` · Added: 2026-11-06
- **Spending view** (`live`, user, frontend) — The month's total with today and the average per day, a 6-month bar chart that pages back with ‹ ›, a chip for every month with spending, average-per-month pills, and every expense grouped by day.
  Files: `public/daily/daily.js`, `public/daily/index.html` · Added: 2026-11-07
- **Toast messages** (`live`, user, frontend) — A short status message after each action (saved, errors), announced to screen readers.
  Files: `public/common.js`, `public/style.css` · Added: 2026-10-24
- **Today at a glance** (`live`, user, frontend) — Home cards per person: calories left with a progress meter, spending this month and today with who owes whom, today's toilet visits, and an insurance card that appears once plans exist. Each card opens its app; the phone's own person is listed first.
  Files: `public/home.js`, `public/index.html` · Added: 2026-11-14
- **Toilet log** (`live`, user, fullstack) — Log a poop with date, time, Bristol type (with a small drawing of each type) and a note; list and delete per person.
  Files: `public/toilet/toilet.js`, `public/toilet/index.html`, `netlify/functions/fitness.mjs` · Added: 2026-11-09
- **Transcript upload** (`live`, user, fullstack) — 📄 Upload a transcript as .txt, .srt, .docx (unzipped in the browser) or .pdf; Claude drafts the entry for checking before saving.
  Files: `public/journal.js`, `netlify/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY` · Added: 2026-10-25
- **Trip settings** (`live`, user, fullstack) — Trip name, dates, budget in S$, live or manual exchange rate, categories (add, rename, reorder, remove) and cards (owner, limit, shared limit, billed amount).
  Files: `public/app.js`, `public/japan/index.html`, `netlify/functions/trip.mjs` · Added: 2026-10-26
- **Trip: add and edit expenses** (`live`, user, fullstack) — Enter a price in ¥ or S$ with the other currency shown as you type, a date and category; ✏️ edits an expense. On phones it's a round ＋ button.
  Files: `public/app.js`, `public/japan/index.html`, `netlify/functions/trip.mjs` · Added: 2026-10-26
- **Trip: card limit warnings and shared limits** (`live`, user, fullstack) — Shows how much of a card's limit an expense uses, warns at 80% (dialog and banner) and needs a second click to go over. Cards can share one limit (the lower of the two).
  Files: `public/app.js`, `netlify/functions/trip.mjs` · Added: 2026-10-26
- **Trip: cards & Suica vs bank bill** (`live`, user, fullstack) — Compares each card's recorded spending (including Suica top-ups) with the amount the bank billed, and lists each Suica's top-ups and spending.
  Files: `public/app.js`, `netlify/functions/trip.mjs` · Added: 2026-11-07
- **Trip: cash pool and settle up** (`live`, user, fullstack) — Records who put cash into the pool and who holds it, shares cash spending by pool share and card spending evenly, counts Suica top-ups, takes the cash counted at the end, and lists the transfers that settle up. After the trip the Budget card becomes Settle up.
  Files: `public/app.js`, `netlify/functions/trip.mjs` · Added: 2026-11-07
- **Trip: daily table** (`live`, user, frontend) — One row per trip day and one column per category. Click an amount to see (and delete) the expenses behind it, a day total for the whole day, or an empty cell to add one there.
  Files: `public/app.js`, `public/japan/index.html` · Added: 2026-10-26
- **Trip: export CSV** (`live`, user, frontend) — Downloads every trip expense (date, category, note, ¥, S$, who added it, how it was paid).
  Files: `public/app.js` · Added: 2026-10-26
- **Trip: fold-out panels** (`live`, user, frontend) — Summary, Payments, Settle up and Recent changes open one at a time; the last one is remembered and ⚠️ shows when a card is near its limit.
  Files: `public/app.js`, `public/japan/index.html` · Added: 2026-10-27
- **Trip: paid with cash, card or Suica** (`live`, user, fullstack) — Each expense records 💵 cash (and whose), 💳 which card, or 🚃 Suica. The last payment method is remembered.
  Files: `public/app.js`, `netlify/functions/trip.mjs` · Added: 2026-10-26
- **Trip: spending summary** (`live`, user, frontend) — A big S$ total, an SVG donut by category, category rows with S$, ¥, share and average per day, per-day bars, budget left with a daily allowance, and the biggest day.
  Files: `public/app.js` · Added: 2026-10-26
- **Trip: Suica fares for everyone** (`live`, user, fullstack) — One fare entered once is saved on each ticked person's Suica as linked expenses; Suica fares count by how each Suica was topped up.
  Files: `public/app.js`, `netlify/functions/trip.mjs` · Added: 2026-10-31
- **Weigh-ins** (`live`, user, fullstack) — Log weight in kg, one per person per day (a new one replaces that day's).
  Files: `public/fitness/fitness.js`, `netlify/functions/fitness.mjs` · Added: 2026-11-07
- **Which card for what** (`live`, user, fullstack) — A table of the card each person usually uses for dining, flights, transport, overseas, online and big-ticket spending, with your column highlighted; editable in Settings.
  Files: `public/daily/daily.js`, `netlify/functions/daily.mjs` · Added: 2026-11-07
- **Who's using this phone** (`live`, user, frontend) — Settings picker that sets which person this device saves things under.
  Files: `public/settings/settings.js`, `public/settings/index.html` · Added: 2026-11-10

## Frontend — State & Client Storage
- **Cached exchange rate** (`live`, user, frontend) — The last live ¥/S$ rate is kept on the device for a quick start before /api/rate answers.
  Files: `public/app.js` · Added: 2026-10-26
- **Card picture cache** (`live`, user, frontend) — Card pictures load once and reload only when a card's picture version (card.art) changes.
  Files: `public/daily/daily.js` · Added: 2026-11-08
- **Journal draft kept on device** (`live`, user, frontend) — An unsaved new journal entry is saved to localStorage as you type, so a long draft survives closing the dialog.
  Files: `public/journal.js` · Added: 2026-10-25
- **Live-synced documents** (`live`, user, frontend) — createSync polls the API every 3 s (20 s when hidden) with ?v=<version>, ignores stale responses, reloads the page when the server's schema is newer, and polls again on focus and when back online.
  Files: `public/common.js` · Added: 2026-10-24
- **Remembered choices per device** (`live`, user, frontend) — localStorage keeps the open fold-out, person filters, the last category and payment method, the Add food tab, whose diary/plans are shown and when notifications were last read.
  Files: `public/common.js`, `public/daily/daily.js`, `public/fitness/fitness.js`, `public/insurance/insurance.js`, `public/app.js` · Added: 2026-10-27
- **Saved message carried back home** (`live`, user, frontend) — After a quick add, the confirmation is passed to the home page through sessionStorage and shown there.
  Files: `public/common.js`, `public/home.js` · Added: 2026-11-07

## Authentication & Authorisation
- **Connector secret URL** (`live`, admin, backend) — The MCP connector only answers at /mcp/<FITNESS_MCP_KEY>; the key must be at least 16 characters, is compared in constant time, and any other path returns 404.
  Files: `netlify/functions/mcp.mjs` · Env: `FITNESS_MCP_KEY` · Added: 2026-11-07
- **Optional shared passcode** (`live`, user, fullstack) — When TRIP_PASSCODE is set, every API call must carry it in the x-trip-code header; a 401 opens a passcode dialog and the code is remembered on the device. _Note: Off by default: without it, anyone with the URL can view and edit._
  Files: `netlify/lib/shared-doc.mjs`, `public/common.js` · Env: `TRIP_PASSCODE` · Added: 2026-10-24
- **Who's this? device identity** (`live`, user, fullstack) — Each device picks a person (button per person or a typed name, matched loosely, e.g. "Karstin Bok" → Karstin); every change is signed with that name in `by`. _Note: Self-declared, not authentication. Person buttons since 2026-11-10._
  Files: `public/common.js`, `netlify/lib/shared-doc.mjs` · Added: 2026-10-24

## Backend — API & Server Logic
- **/api/backups** (`live`, internal, backend) — Lists a document's backups (newest 100), downloads one as a JSON file, backs up everything now, or restores a backup as the live document.
  Files: `netlify/functions/backups.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-10-24
- **/api/card-art** (`live`, internal, backend) — Gets all card pictures, or sets/removes one card's picture (data URL up to ~150 KB, at most 60 cards).
  Files: `netlify/functions/card-art.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-11-08
- **/api/categorize** (`live`, internal, backend) — Turns a transcript (text or base64 PDF up to ~6 MB) into a journal entry draft with Claude; nothing is saved.
  Files: `netlify/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` · Added: 2026-10-25
- **/api/daily** (`live`, internal, backend) — Everyday expenses operations: add/update/deleteItem, add/update/deleteIncome, add/deleteSettlement, add/edit/removeCard, updateCardGuide, updateSettings, add/edit/removeCategory, importItems, undoImport.
  Files: `netlify/functions/daily.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-11-06
- **/api/feedback** (`live`, internal, backend) — Feedback operations: addFeedback, updateFeedback (status, reply), deleteFeedback.
  Files: `netlify/functions/feedback.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-11-12
- **/api/feedback-photo** (`live`, internal, backend) — Stores a feedback screenshot (data URL up to ~500 KB) under a random id and returns it by id.
  Files: `netlify/functions/feedback-photo.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-11-14
- **/api/fireflies-sync (Check Fireflies)** (`live`, user, fullstack) — 📼 Check Fireflies on the journal starts a background import of every trip recording not yet in the journal.
  Files: `netlify/functions/fireflies-sync.mjs`, `public/journal.js` · Services: Fireflies · Env: `FIREFLIES_API_KEY`, `ANTHROPIC_API_KEY` · Added: 2026-10-25
- **/api/fireflies-webhook** (`live`, internal, backend) — Receives Fireflies' meeting.transcribed webhook (V1 and V2 formats), checks the signature and queues the recording for the background import.
  Files: `netlify/functions/fireflies-webhook.mjs` · Services: Fireflies · Env: `FIREFLIES_API_KEY`, `FIREFLIES_WEBHOOK_SECRET` · Added: 2026-10-25
- **/api/fitness** (`live`, internal, backend) — Food & fitness operations: add/update/deleteFood, add/deleteWeight, add/deleteExercise, add/deleteBowel, add/removeFavourite, save/deleteLibraryFood, saveProfile.
  Files: `netlify/functions/fitness.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-11-07
- **/api/insurance** (`live`, internal, backend) — Insurance operations: savePlan, deletePlan, markPaid.
  Files: `netlify/functions/insurance.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-11-09
- **/api/journal** (`live`, internal, backend) — Journal operations: addEntry, updateEntry (refused with 409 if someone else changed the entry first), deleteEntry.
  Files: `netlify/functions/journal.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-10-25
- **/api/notifications** (`live`, internal, backend) — GET returns the notification feed, the people and the VAPID public key; POST subscribes or unsubscribes a device for push.
  Files: `netlify/functions/notifications.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-11-07
- **/api/rate live exchange rate** (`live`, user, backend) — Returns ¥ per S$1 from Coinbase, falling back to the ECB rate (frankfurter.dev) then open.er-api.com, cached 5 minutes in Blobs so everyone sees the same rate; the last known rate if all fail.
  Files: `netlify/functions/rate.mjs` · Services: Coinbase, Frankfurter (ECB), open.er-api.com, Netlify Blobs · Added: 2026-10-24
- **/api/trip** (`live`, internal, backend) — Japan trip document operations: addItem/addToCell, updateItem, deleteItem, addCard/editCard/removeCard, updateSettle, updateTrip, add/edit/remove/moveCategory.
  Files: `netlify/functions/trip.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-10-26
- **Calorie and macro targets** (`live`, internal, fullstack) — Mifflin-St Jeor BMR × activity plus the weekly goal (7,700 kcal per kg), never below 1,200 kcal (women) or 1,500 (men), or the person's own goal (2,000 if unset); macros as a % split.
  Files: `public/calc.js` · Added: 2026-11-07
- **Daily scheduled backup** (`live`, internal, backend) — A scheduled function (@daily) snapshots every document, so there's a copy even on days without changes.
  Files: `netlify/functions/backup-daily.mjs` · Services: Netlify Scheduled Functions · Added: 2026-10-24
- **Expense import and undo** (`live`, developer, backend) — importItems adds a batch of personal expenses from another app's export (e.g. Spendee) with a stable key per row so nothing is added twice; undoImport removes a whole batch. Big imports can be sent in parts. _Note: API only (used by Claude); no button in the app._
  Files: `netlify/functions/daily.mjs` · Added: 2026-11-07
- **Fireflies background import** (`live`, internal, backend) — A background function (up to 15 min) imports recordings by id or syncs the whole trip, retrying recordings whose text isn't ready yet (after 30 s, 90 s, 180 s).
  Files: `netlify/functions/fireflies-import-background.mjs`, `netlify/lib/fireflies.mjs` · Services: Netlify Background Functions, Fireflies · Env: `FIREFLIES_API_KEY` · Added: 2026-10-25
- **Pasted Fireflies notes become lessons** (`live`, user, backend) — Timestamped points pasted into a journal write-up (e.g. "Pack one clothing set (00:01)") become lessons, sorted into Avoid, Tip or Do again by their wording, without AI. Older entries are sorted on load.
  Files: `netlify/lib/notes.mjs`, `netlify/functions/journal.mjs` · Added: 2026-10-28
- **Premium schedule maths** (`live`, internal, backend) — addMonths() keeps the payment day (or the month's last day); paymentOf() works out one payment from monthly or yearly cost and the frequency.
  Files: `netlify/functions/insurance.mjs` · Added: 2026-11-09
- **Settle-up calculation** (`live`, internal, fullstack) — settleUp(): nets shared expenses, borrowed cards and payments per person and returns the fewest transfers; shared by the pages and the server.
  Files: `public/calc.js` · Added: 2026-11-07
- **Shared document engine** (`live`, internal, backend) — createDocHandler/updateDoc: GET with version check, POST applies one operation to the latest copy using the blob ETag (compare-and-swap, up to 10 retries with back-off), bumps the version, adds an activity-log line, backs up and notifies.
  Files: `netlify/lib/shared-doc.mjs` · Services: Netlify Blobs, Netlify Functions · Added: 2026-10-25
- **Weekly calorie budget and make-up** (`live`, user, fullstack) — Tracks each Monday–Sunday week against 7 × the daily goal; for people who chose it, lowers the next days' goal (down to the floor) to make up for going over, carrying into next week, with a plain-language reminder.
  Files: `public/calc.js` · Added: 2026-11-08

## Backend — MCP / Agent Tools
- **Food diary MCP server** (`live`, user, backend) — A Streamable HTTP MCP server (stateless JSON-RPC: initialize, ping, tools/list, tools/call, batches) added to Claude as a custom connector, with usage instructions for logging meals from photos. Changes are signed "Claude" and notify like the app. _Note: Protocol versions 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05._
  Files: `netlify/functions/mcp.mjs` · Services: Claude app (MCP connector), Netlify Blobs · Env: `FITNESS_MCP_KEY` · Added: 2026-11-07
- **Tool: delete_food** (`live`, user, backend) — Removes a logged food. Inputs: id.
  Files: `netlify/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: find_saved_foods** (`live`, user, backend) — Searches the shared saved foods and recipes with nutrition per portion. Inputs: query?
  Files: `netlify/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: get_food_diary** (`live`, user, backend) — Reads a person's day: goals (lowered when making up), each meal's foods with ids, exercise, totals, what's left, the week's balance and latest/goal weight. Inputs: person, date?
  Files: `netlify/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: log_exercise** (`live`, user, backend) — Records exercise and calories burned. Inputs: person, date?, name, minutes, kcal, note?
  Files: `netlify/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: log_food** (`live`, user, backend) — Logs foods to a meal with kcal, macros, optional fibre/sugar/sodium, grams, source and per-ingredient breakdown. Inputs: person, date?, meal, foods[].
  Files: `netlify/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: log_weight** (`live`, user, backend) — Records a weigh-in (replaces that day's). Inputs: person, date?, kg.
  Files: `netlify/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: lookup_open_food_facts** (`live`, user, backend) — Searches Open Food Facts by barcode or name for up to 5 products with nutrition per 100 g/ml and per serving. Inputs: barcode?, query?
  Files: `netlify/functions/mcp.mjs`, `netlify/lib/food-lookup.mjs` · Services: Open Food Facts · Added: 2026-11-07
- **Tool: lookup_usda** (`live`, user, backend) — Searches USDA FoodData Central (Foundation, SR Legacy) for up to 5 foods with nutrition per 100 g and links. Inputs: query.
  Files: `netlify/functions/mcp.mjs`, `netlify/lib/food-lookup.mjs` · Services: USDA FoodData Central · Env: `FDC_API_KEY` · Added: 2026-11-07
- **Tool: save_food** (`live`, user, backend) — Saves a food or recipe to saved foods without logging it. Inputs: name, amount?, grams?, kcal, protein_g, carbs_g, fat_g, fibre/sugar/sodium?, source?, recipe?, ingredients?
  Files: `netlify/functions/mcp.mjs` · Added: 2026-11-07

## Data & Database
- **Backups and restore** (`live`, user, fullstack) — Every saved change is backed up with its time, version and item count in the key; the newest 300 per document are kept plus the last of every earlier day. Restoring continues the live version numbering and backs up the current state first, so it can be undone. _Note: The Backups list and restore UI is in the Japan page's Settings and shows the trip and journal; daily and fitness backups can be listed and restored through /api/backups._
  Files: `netlify/lib/backups.mjs`, `netlify/functions/backups.mjs`, `public/app.js`, `public/japan/index.html` · Services: Netlify Blobs · Added: 2026-10-24
- **Default data** (`live`, internal, backend) — New documents start with the two people, default categories (e.g. Food & Drinks, Groceries, Transport) and a Which card for what table.
  Files: `netlify/functions/daily.mjs`, `netlify/functions/trip.mjs`, `netlify/functions/fitness.mjs` · Added: 2026-10-26
- **In-place document upgrades** (`live`, developer, fullstack) — Each API's normalize() fills in fields older documents lack (cards, incomes, imports, toilet, favourites, …); a higher schema number makes open pages reload.
  Files: `netlify/functions/daily.mjs`, `netlify/functions/fitness.mjs`, `netlify/functions/trip.mjs`, `public/common.js` · Added: 2026-10-26
- **JSON documents** (`live`, internal, backend) — One JSON document per app: trip-v1, journal-v1, daily-v1, fitness-v1 (foods, weights, exercises, toilet, saved foods, favourites, profiles), insurance-v1 and feedback-v1, each with version, schema, updatedAt and an activity log.
  Files: `netlify/functions/trip.mjs`, `netlify/functions/journal.mjs`, `netlify/functions/daily.mjs`, `netlify/functions/fitness.mjs`, `netlify/functions/insurance.mjs`, `netlify/functions/feedback.mjs` · Services: Netlify Blobs · Added: 2026-10-26
- **Netlify Blobs stores** (`live`, internal, backend) — Strongly consistent stores: japan-trip (live documents and the rate cache), japan-trip-backups, notify (feed, subscriptions, VAPID keys), card-art and feedback-photos.
  Files: `netlify/lib/shared-doc.mjs`, `netlify/lib/backups.mjs`, `netlify/lib/notify.mjs`, `netlify/functions/card-art.mjs`, `netlify/functions/feedback-photo.mjs` · Services: Netlify Blobs · Added: 2026-10-24
- **Size limits** (`live`, internal, backend) — Caps on items per document (e.g. 20,000 everyday expenses, 40,000 foods, 100 plans, 2,000 feedback), text lengths and the activity log (150 lines).
  Files: `netlify/functions/daily.mjs`, `netlify/functions/fitness.mjs`, `netlify/functions/insurance.mjs`, `netlify/lib/shared-doc.mjs` · Added: 2026-10-24

## Integrations & Third-party Services
- **Exchange-rate feeds** (`live`, user, backend) — Coinbase's public exchange-rate API, with frankfurter.dev (ECB) and open.er-api.com as fallbacks, for ¥ per S$.
  Files: `netlify/functions/rate.mjs` · Services: Coinbase, Frankfurter (ECB), open.er-api.com · Added: 2026-10-24
- **Fireflies.ai recordings** (`live`, user, backend) — Reads recordings over the Fireflies GraphQL API and imports only those made during the trip dates (Japan time) that Claude judges to be about the trip; other recordings are remembered by id only.
  Files: `netlify/lib/fireflies.mjs` · Services: Fireflies · Env: `FIREFLIES_API_KEY`, `FIREFLIES_WEBHOOK_SECRET` · Added: 2026-10-25
- **Food photo in Claude** (`live`, user, frontend) — The 📷 Food photo quick-add opens claude.ai, where the Food diary connector logs the meal.
  Files: `public/index.html` · Services: Claude app · Added: 2026-11-07
- **Open Food Facts** (`live`, user, backend) — Packaged food nutrition by barcode or name, with an identifying User-Agent.
  Files: `netlify/lib/food-lookup.mjs` · Services: Open Food Facts · Added: 2026-11-07
- **USDA FoodData Central** (`live`, user, backend) — Nutrition per 100 g for whole foods; uses FDC_API_KEY or the shared, rate-limited DEMO_KEY.
  Files: `netlify/lib/food-lookup.mjs` · Services: USDA FoodData Central · Env: `FDC_API_KEY` · Added: 2026-11-07

## AI / ML
- **✨ Sort what I wrote** (`live`, user, fullstack) — Sends text already typed into "What happened" to Claude to add lessons, keeping the text as written.
  Files: `public/journal.js`, `netlify/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY` · Added: 2026-10-25
- **Meal logging from photos via Claude** (`live`, user, fullstack) — In the Claude app, Claude splits a meal photo or description into ingredients, estimates grams from scale cues, looks up nutrition and logs it through the connector; the app marks these foods 💬. _Note: Runs in the user's Claude app: no API key or cost on the site._
  Files: `netlify/functions/mcp.mjs`, `public/fitness/fitness.js` · Services: Claude app (MCP connector) · Added: 2026-11-07
- **Transcript → journal entry** (`live`, user, backend) — Claude (Messages API with a forced save_journal_entry tool) writes the title, topic, summary and lessons from a transcript of up to 200,000 characters, or reads a PDF directly. _Note: Model defaults to claude-sonnet-5-5; override with CLAUDE_MODEL._
  Files: `netlify/lib/claude.mjs`, `netlify/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` · Added: 2026-10-25
- **Trip-recording privacy check** (`live`, user, backend) — For Fireflies imports Claude also answers is_travel_note, so health, work, money and other private recordings are never written to the shared journal.
  Files: `netlify/lib/claude.mjs`, `netlify/lib/fireflies.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY` · Added: 2026-10-25

## Notifications & Messaging
- **🔔 Notification feed** (`live`, user, fullstack) — Every page has a 🔔 with one-line summaries of what the other person added (expenses, shared expenses, payments, imports, food, exercise, weight), an unread count, and a pop-up when something new arrives while the page is open.
  Files: `public/notify.js`, `netlify/lib/notify.mjs` · Services: Netlify Blobs · Added: 2026-11-07
- **Over-calorie alert** (`live`, user, backend) — If chosen in Goals, adding food that puts a person over their calories sends a push to their own phones with the week's balance; a newer alert for the same day replaces the last.
  Files: `netlify/lib/notify.mjs`, `public/calc.js` · Added: 2026-11-07
- **Phone push notifications** (`live`, user, fullstack) — Turn on notifications to get the other person's additions on the phone even when the app is closed (Web Push via the service worker). VAPID keys are generated and kept in Blobs; expired subscriptions are removed; tapping opens the page. _Note: On iPhone the app must be added to the Home Screen first._
  Files: `public/notify.js`, `public/sw.js`, `netlify/lib/notify.mjs`, `netlify/functions/notifications.mjs` · Services: Web Push (VAPID), Netlify Blobs · Added: 2026-11-07

## Security & Privacy
- **Download all data** (`live`, user, frontend) — Download the current trip and journal (Japan Settings → Backups), or the expenses (Expenses Settings), as JSON files you keep.
  Files: `public/app.js`, `public/daily/daily.js` · Added: 2026-10-24
- **Fireflies webhook signature** (`live`, internal, backend) — The webhook's x-hub-signature is checked against FIREFLIES_WEBHOOK_SECRET before anything is queued.
  Files: `netlify/lib/fireflies.mjs`, `netlify/functions/fireflies-webhook.mjs` · Env: `FIREFLIES_WEBHOOK_SECRET` · Added: 2026-10-25
- **HTML escaping** (`live`, internal, frontend) — esc() escapes all user text before it is put into the page.
  Files: `public/common.js` · Added: 2026-10-24
- **Image upload checks** (`live`, internal, backend) — Card pictures and screenshots must be JPEG, PNG or WebP data URLs under a size limit; photo ids must be UUIDs.
  Files: `netlify/functions/card-art.mjs`, `netlify/functions/feedback-photo.mjs`, `netlify/functions/feedback.mjs` · Added: 2026-11-08
- **Internal import token** (`live`, internal, backend) — Only functions on the site can start the background import: they send a token derived (SHA-256) from the Fireflies key, compared in constant time.
  Files: `netlify/lib/fireflies.mjs`, `netlify/functions/fireflies-import-background.mjs` · Env: `FIREFLIES_API_KEY` · Added: 2026-10-25
- **No caching of API responses** (`live`, internal, fullstack) — API responses are sent with cache-control: no-store; the service worker never caches data.
  Files: `netlify/lib/shared-doc.mjs`, `public/sw.js` · Added: 2026-10-24
- **Secrets in environment variables** (`live`, developer, infra) — API keys live only in Netlify environment variables (.env is git-ignored); the VAPID private key stays in Blobs on the server.
  Files: `.gitignore`, `netlify/lib/notify.mjs` · Added: 2026-10-24
- **Server-side input validation** (`live`, internal, backend) — Every operation trims and caps text, checks dates (YYYY-MM-DD), numbers within ranges, enums and people, and keeps only https links.
  Files: `netlify/lib/shared-doc.mjs`, `netlify/functions/daily.mjs`, `netlify/functions/fitness.mjs`, `netlify/functions/insurance.mjs` · Added: 2026-10-24

## Performance & Offline
- **Cheap polling** (`live`, internal, fullstack) — Pages send their version; the server answers {changed:false} without the document when nothing changed, and hidden tabs poll less often.
  Files: `public/common.js`, `netlify/lib/shared-doc.mjs` · Added: 2026-10-24
- **Image compression on the phone** (`live`, user, frontend) — Card pictures and feedback screenshots are resized and JPEG quality is stepped down until under the size limit before upload.
  Files: `public/daily/daily.js`, `public/settings/settings.js` · Added: 2026-11-08
- **Images stored apart from documents** (`live`, internal, backend) — Card pictures and screenshots live in their own Blob stores so the synced documents stay small.
  Files: `netlify/functions/card-art.mjs`, `netlify/functions/feedback-photo.mjs` · Added: 2026-11-08
- **Install on your phone** (`live`, user, frontend) — Japan Settings offers Chrome's Install app prompt, iPhone and Android instructions, and the APK download (hidden inside the Android app).
  Files: `public/app.js`, `public/japan/index.html` · Added: 2026-10-24
- **Installable web apps** (`live`, user, frontend) — Three manifests: Life Kalicc (/), Our Expenses (/daily/) and Japan Trip Budget (/japan/), with standalone display and regular and maskable icons.
  Files: `public/manifest.webmanifest`, `public/daily/manifest.webmanifest`, `public/japan/manifest.webmanifest`, `public/icons/icon-512.png` · Added: 2026-10-24
- **No front-end build step** (`live`, developer, infra) — The front end is plain HTML, CSS and ES modules served as-is; only functions are bundled (esbuild).
  Files: `netlify.toml`, `public/index.html` · Added: 2026-10-24
- **Service worker with offline page** (`live`, user, frontend) — sw.js shows offline.html when a page can't load, without ever caching the app's data, and handles push notifications.
  Files: `public/sw.js`, `public/offline.html`, `public/common.js` · Added: 2026-10-24

## Native App (Android)
- **Android app (WebView wrapper)** (`live`, user, frontend) — A small native app with no extra libraries that shows the live home page full screen, keeps localStorage, goes back through page history and opens other sites in the browser. _Note: Android 8+ (minSdk 26, targetSdk 34)._
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java`, `android/app/src/main/AndroidManifest.xml` · Added: 2026-10-25
- **Android day/night theme** (`live`, user, frontend) — Separate light and night themes for the app's window.
  Files: `android/app/src/main/res/values/themes.xml`, `android/app/src/main/res/values-night/themes.xml` · Added: 2026-10-24
- **File picker** (`live`, user, frontend) — <input type=file> opens Android's file picker, e.g. for transcripts, card pictures and screenshots.
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java` · Added: 2026-10-25
- **Print from the app** (`live`, user, frontend) — AndroidBridge.print opens Android's print dialog (which can also save a PDF) for the journal.
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java`, `public/journal.js` · Added: 2026-10-25
- **Save exports to Downloads** (`live`, user, fullstack) — AndroidBridge.saveFile saves CSV, Markdown and JSON exports to the phone's Downloads folder, since the WebView can't save blob downloads.
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java`, `public/common.js` · Added: 2026-10-25

## Accessibility & Localisation
- **ARIA labels and roles** (`live`, user, frontend) — Icon buttons have aria-labels, choice groups are radiogroups, fold-outs set aria-expanded and toasts are aria-live.
  Files: `public/index.html`, `public/daily/index.html`, `public/fitness/index.html` · Added: 2026-10-24
- **Currency formatting** (`live`, user, fullstack) — Amounts stored as whole cents (SGD) or yen and shown as S$1,234.50 and ¥1,234; narrow phone layouts show short forms like 12.6k.
  Files: `public/daily/daily.js`, `public/app.js`, `netlify/functions/trip.mjs` · Added: 2026-10-26
- **Keyboard use** (`live`, user, frontend) — Native <dialog>s close with Escape, the theme menu closes with Escape, and diary foods open with Enter or Space.
  Files: `public/theme.js`, `public/fitness/fitness.js` · Added: 2026-11-09
- **Time zones** (`live`, internal, fullstack) — The server's "today" is Singapore time, Fireflies recordings are dated in Japan time, and calendar dates use UTC maths so days never shift.
  Files: `netlify/functions/mcp.mjs`, `netlify/lib/fireflies.mjs`, `public/common.js` · Added: 2026-10-25

## Analytics & Logging
- **Activity log and Recent changes** (`live`, user, fullstack) — Each document keeps its last 150 changes with who and when, shown under 🕒 Recent changes in the trip and everyday expenses.
  Files: `netlify/lib/shared-doc.mjs`, `public/daily/daily.js`, `public/app.js` · Added: 2026-10-24
- **Server logs** (`live`, developer, backend) — Functions log failed backups, pushes, rate sources and Fireflies imports to the Netlify function logs; failures there never fail the change itself.
  Files: `netlify/lib/backups.mjs`, `netlify/lib/notify.mjs`, `netlify/functions/rate.mjs` · Services: Netlify Functions · Added: 2026-10-24

## Infrastructure & Deployment
- **Android build and release workflow** (`live`, developer, infra) — GitHub Actions builds the APK for pull requests touching android/; on main it publishes a GitHub release and commits the APK to public/downloads/ for Netlify to serve.
  Files: `.github/workflows/android.yml`, `android/app/build.gradle` · Services: GitHub Actions, GitHub Releases · Added: 2026-10-24
- **APK download** (`live`, user, infra) — The latest APK is served at /downloads/japan-trip-budget.apk and on GitHub releases.
  Files: `public/downloads/japan-trip-budget.apk` · Added: 2026-10-24
- **Custom headers** (`live`, developer, infra) — APK served as an Android package download, sw.js with no-cache so updates apply at once, and manifests as application/manifest+json.
  Files: `netlify.toml` · Added: 2026-10-24
- **Environment variables** (`live`, developer, infra) — Optional settings on Netlify: passcode, Claude, Fireflies, the connector key and a USDA key. Everything else (Blobs, VAPID keys) needs no setup.
  Files: `README.md`, `netlify/lib/claude.mjs`, `netlify/lib/fireflies.mjs`, `netlify/functions/mcp.mjs` · Env: `TRIP_PASSCODE`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `FIREFLIES_API_KEY`, `FIREFLIES_WEBHOOK_SECRET`, `FITNESS_MCP_KEY`, `FDC_API_KEY` · Added: 2026-10-24
- **Fixed APK signing key** (`live`, developer, infra) — The APK is signed with a keystore kept in the repo so each version installs over the last; the version code is the CI run number. _Note: Deliberately not secret; a Play Store release would need a private key._
  Files: `android/app/trip-app.keystore`, `android/app/build.gradle` · Added: 2026-10-24
- **Netlify hosting** (`live`, developer, infra) — netlify.toml publishes public/ and deploys netlify/functions/ (esbuild); functions set their own routes (config.path) such as /api/* and /mcp/:key.
  Files: `netlify.toml` · Services: Netlify · Added: 2026-10-24

## Developer Tooling & Testing
- **Feature log generator and check** (`live`, developer, tooling) — npm run features:md writes FEATURES.md from the feature data; npm run features:check checks ids, categories, statuses, sort order and that every file path exists.
  Files: `scripts/features.mjs`, `public/data/features.js`, `FEATURES.md`, `CLAUDE.md` · Added: 2026-12-12
- **Local dev server** (`live`, developer, tooling) — npm run dev runs netlify dev with Functions and Blobs emulated (http://localhost:8888).
  Files: `package.json` · Services: Netlify CLI · Added: 2026-10-24
- **README** (`live`, developer, tooling) — How each app works, setting up the connector, Fireflies and passcode, deploying and running locally.
  Files: `README.md` · Added: 2026-10-25

## Planned / Partial
- **Backups for insurance and feedback** (`partial`, developer, backend) — Insurance and feedback documents are saved through the same engine, but backups.mjs only lists trip, journal, daily and fitness, so their backups can't be listed, restored or daily-snapshotted from the app. _Note: saveBackup still writes their copies (with count 0) on every change._
  Files: `netlify/lib/backups.mjs`
- **In-app food photo / description scan** (`deprecated`, developer, backend) — The fitness API still accepts food sources "photo" and "describe" and its header mentions food-scan.mjs, but that function no longer exists; photos and descriptions now go through Claude in the Claude app. _Note: Leftover references only._
  Files: `netlify/functions/fitness.mjs`
- **Trip setCell operation** (`deprecated`, developer, backend) — The old per-cell setCell operation is refused with "This page is out of date, please refresh it" since expenses became individual items.
  Files: `netlify/functions/trip.mjs`

## Changelog
- 2026-12-12 — Added the feature log (Settings → Feature log, FEATURES.md) covering every feature found in the codebase.
