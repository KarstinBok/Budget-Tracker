# Life Kalicc — Feature Log
Version 1.0.0 · Last updated 2027-01-02 · 225 features

<!-- Generated from public/data/features.js by `npm run features:md`. Don't edit by hand. -->

## Stack
- Framework: Static HTML + vanilla JavaScript ES modules (no front-end build)
- Language: JavaScript (ES modules); Java for the Android wrapper
- Package manager: npm
- Backend: Cloudflare Workers (one Worker, server/worker.mjs; Node.js compatibility)
- Database: Cloudflare R2 (JSON documents, ETag compare-and-swap)
- Hosting: Cloudflare Workers static assets (japan-trip-budget.lohlilin.workers.dev); the old Netlify site is frozen
- Auth: None; optional shared passcode and a per-device name
- Styling: One hand-written stylesheet (public/style.css) with CSS variables, light and dark
- Mobile: Installable PWA + Android WebView app (Gradle, GitHub Actions)
- AI: Anthropic Claude API; Google Gemini API; MCP connector for the Claude app

## Summary
| Category | Count | Live | Partial/Planned |
|---|---|---|---|
| Frontend — Pages & Navigation | 16 | 16 | 0 |
| Frontend — UI & Interactions | 82 | 82 | 0 |
| Frontend — State & Client Storage | 6 | 6 | 0 |
| Authentication & Authorisation | 3 | 3 | 0 |
| Backend — API & Server Logic | 28 | 28 | 0 |
| Backend — MCP / Agent Tools | 23 | 23 | 0 |
| Data & Database | 6 | 6 | 0 |
| Integrations & Third-party Services | 5 | 5 | 0 |
| AI / ML | 6 | 6 | 0 |
| Notifications & Messaging | 5 | 5 | 0 |
| Security & Privacy | 9 | 9 | 0 |
| Performance & Offline | 7 | 7 | 0 |
| Native App (Android) | 6 | 6 | 0 |
| Accessibility & Localisation | 4 | 4 | 0 |
| Analytics & Logging | 2 | 2 | 0 |
| Infrastructure & Deployment | 10 | 9 | 1 |
| Developer Tooling & Testing | 3 | 3 | 0 |
| Planned / Partial | 4 | 0 | 4 |
| **Total** | **225** | **220** | **5** |

## Frontend — Pages & Navigation
- **✨ What's new** (`live`, user, frontend) — /new/: the latest features, newest first, each with a screenshot or a ▶ walkthrough, filter chips per app and Mark all as read. The ✨ button on Home and Overview shows a dot until they've been seen.
  Files: `public/new/index.html`, `public/new/new.js`, `public/new/features.js` · Added: 2026-11-25
- **🏠 Home button on every page** (`live`, user, frontend) — Each app's top bar has a 🏠 link back to the home page.
  Files: `public/daily/index.html`, `public/fitness/index.html`, `public/settings/index.html`
- **App map** (`live`, user, frontend) — A tree in Settings of every page and the button that reaches it.
  Files: `public/settings/index.html` · Added: 2026-11-10
- **Apps bottom bar** (`live`, user, frontend) — A bottom navigation bar on the Home and Overview pages linking the apps and Settings, with a ＋ quick-add button in the middle.
  Files: `public/home/index.html`, `public/overview/index.html`, `public/style.css` · Added: 2026-11-12
- **Category pages** (`live`, user, frontend) — /category/?c=finances: a category's apps and lists, grouped. Live items open their app; the rest open a page (…&i=item) with an empty preview of how it will look (table, list, checklist, recipe or board).
  Files: `public/category/index.html`, `public/category/category.js`, `public/life.js` · Added: 2026-12-09
- **Everyday expenses page** (`live`, user, frontend) — /daily/: day-to-day SGD spending with 👤 Personal and 🤝 Shared screens (#personal, #shared) and a bottom bar of views: 🧾 Spending, 💰 Income, 📊 Overview, 📈 Invest and 💳 Cards, plus ⚙️ Settings.
  Files: `public/daily/index.html`, `public/daily/daily.js` · Added: 2026-11-06
- **Food & weight page** (`live`, user, frontend) — /fitness/: a calorie and macro diary per person with 📒 Diary and 📈 Progress tabs (#diary, #progress). The 🎯 Goals dialog opens from Settings. _Note: Workouts moved to /workouts/ on 2027-01-02; /fitness/#workouts goes there._
  Files: `public/fitness/index.html`, `public/fitness/fitness.js`, `public/fitness/helpers.js` · Added: 2026-11-07
- **Home page by category** (`live`, user, frontend) — /home/: our life by category (Finances, Insurance, Health & fitness, Travels, Big events, Yearly, Personal, Interests) with ✨ daily insights, ＋ quick add, 📅 Upcoming, ⚠️ Needs attention, 📈 Our progress and ⭐ Quick access. Reached from 🏠 on the Overview. _Note: Until 2026-12-09 the home page was the day-to-day dashboard, now 📊 Overview._
  Files: `public/home/index.html`, `public/hub.js`, `public/life.js` · Added: 2026-12-09
- **Insurance page** (`live`, user, frontend) — /insurance/: Karstin and Lilin's insurance plans, what they cost, when they're due and what they cover.
  Files: `public/insurance/index.html`, `public/insurance/insurance.js` · Added: 2026-11-09
- **Japan trip budget page** (`live`, user, frontend) — /japan/: the shared Japan trip budget in ¥ and S$, with a daily table, summary, payments, settle-up and trip settings. _Note: Moved from / to /japan/ on 2026-11-07._
  Files: `public/japan/index.html`, `public/app.js` · Added: 2026-10-26
- **Overview page** (`live`, user, frontend) — /overview/: the day-to-day dashboard the app opens on (/ redirects here): today at a glance, ＋ quick add, the Habits calendar and ✨ What's new. 🏠 opens the category home page. _Note: Was the home page (/) until 2026-12-09._
  Files: `public/overview/index.html`, `public/overview/overview.js`, `public/_redirects` · Added: 2026-12-09
- **Quick-add deep links** (`live`, user, frontend) — Links like /daily/?add=personal&from=home open an app straight into its add dialog; with from=home the page returns to where it came from when the dialog closes and shows the saved message. _Note: Actions: add=personal|shared|income|payment (expenses), food|weight|exercise (fitness), add=1 (toilet)._
  Files: `public/common.js`, `public/overview/index.html` · Added: 2026-11-07
- **Settings page** (`live`, user, frontend) — /settings/: who's using this phone, appearance, a link to your food & fitness goals, feedback, the app map and this feature log.
  Files: `public/settings/index.html`, `public/settings/settings.js` · Added: 2026-11-10
- **Toilet log page** (`live`, user, frontend) — /toilet/: each person's toilet visits by date and time, with the type on the Bristol stool scale. The old /fitness/#toilet link redirects here.
  Files: `public/toilet/index.html`, `public/toilet/toilet.js` · Added: 2026-11-09
- **Trip journal page** (`live`, user, frontend) — /journal.html: write-ups of what happened on the trip with lessons learned, linked from the Japan page (📒 Journal).
  Files: `public/journal.html`, `public/journal.js` · Added: 2026-10-25
- **Workouts page** (`live`, user, frontend) — /workouts/: the workouts module. Choose a plan or log a session, workout calendar, recent workouts, your exercises with best sets, and ⚖️ Your details (weight, sex, year of birth) for calories burned. Works without the food module.
  Files: `public/workouts/workouts.js`, `public/workouts/index.html` · Added: 2027-01-02

## Frontend — UI & Interactions
- **＋ Quick add pills** (`live`, user, frontend) — The round ＋ in the bottom bar of Home, Overview and Expenses fans out pill buttons: Expense (with a Shared switch), Food, Food photo (opens Claude), Weight, Exercise, Income, Record a payment and Poop. _Note: Fan-out pills since 2026-12-10._
  Files: `public/overview/index.html`, `public/home/index.html`, `public/daily/index.html` · Added: 2026-11-07
- **⌚ Strava sync** (`live`, user, fullstack) — Each person connects their Strava once under Exercise; workouts from Garmin, Life Fitness etc. are added to the diary automatically (with a 🔔), and Sync now checks the last two weeks. Disconnect removes access.
  Files: `public/fitness/fitness.js`, `server/functions/strava.mjs`, `server/lib/strava.mjs` · Services: Strava · Env: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` · Added: 2026-11-26
- **▶ Feature walkthroughs** (`live`, user, frontend) — A tour player opens the real pages and spotlights each button in turn (Play/Pause, Back, Next, speed, Close; Space, ←, →, Esc). Started with ?tour=<id>; steps only open forms and fill examples, nothing is saved.
  Files: `public/tour/tour.js`, `public/tour/tours.js`, `public/tour/tour.css` · Added: 2026-11-25
- **✨ Daily insights** (`live`, user, frontend) — At the top of Home, plain-language notes about yesterday for the phone's person (tab for the other): spending against the usual day and its biggest category, this month's pace, calories against goal with a streak, weight change, water and exercise.
  Files: `public/insights.js`, `public/home/index.html` · Added: 2026-12-10
- **🏋️ Gym workouts** (`live`, user, fullstack) — A gym log per person: name a workout and add exercises with sets of kg × reps (bodyweight allowed); last time's sets in grey with Same as last time while a card is empty, best sets, repeat or edit past workouts (each shows its name and sets; ＋ Details opens the date, minutes, calories and heart rate), a note for machine settings and resistance unloaded, how it felt (Easy/Medium/Hard) and notes. A finished exercise folds down to one line (name, sets and how it felt; the feel buttons stay until one is picked) and opens again with a tap.
  Files: `public/workouts/workouts.js`, `public/workouts/index.html`, `server/functions/fitness.mjs` · Added: 2026-12-04
- **💧 Water** (`live`, user, fullstack) — Log drinks against a daily water goal (2,000 ml unless set in Goals) with a bar for the day; save your own one-tap amounts as buttons (up to 12 each) and delete drinks. 🥤 Add a drink (also a Quick add pill) logs coffee, tea, juice… to the food diary with its calories and counts its ml toward water; recent drinks are one tap, and a drink's water can be changed when editing it. _Note: Custom buttons since 2026-12-07. Drinks count as water since 2026-12-16._
  Files: `public/fitness/fitness.js`, `public/fitness/index.html`, `server/functions/fitness.mjs` · Added: 2026-12-03
- **📈 Investment tracker** (`live`, user, fullstack) — Money put into investments, savings and paying off debt, by kind (stocks & ETFs, robo-advisor, fixed deposit/T-bills/SSB, CPF/SRS, crypto, …), where and whose; it all counts toward the 🌱 long-term goal.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `server/functions/daily.mjs` · Added: 2026-12-08
- **📋 Workout plans to choose from** (`live`, user, frontend) — Choose one of 8 ready-made plans (Glutes & Legs, Full Body at Home, Abs & Core, Full Body Gym, Push, Pull, Leg Day, Incline Walk & Core) on tiles; the choice is remembered per person on the phone. ▶ Start fills in its exercises, sets and targets as the workout in progress, with your own machine settings from last time.
  Files: `public/workouts/plans.js`, `public/workouts/workouts.js`, `public/workouts/index.html` · Added: 2026-12-11
- **Add / edit / delete an expense** (`live`, user, fullstack) — Dialog with category buttons, an amount that accepts forms like "$12.5" or "S$ 12", date, note and Paid with. Tapping an expense edits or deletes it. The last category used is preselected.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `server/functions/daily.mjs` · Added: 2026-11-06
- **Add food** (`live`, user, frontend) — 🕒 Recent, 📖 Recipes and ✏️ Manual tabs. Every food is kept per 100 g (or 100 ml): tap it, enter the grams eaten (or the pieces, for crackers in a pack and other foods eaten by the piece) and its calories, protein, carbs and fat are worked out; ＋ logs the same amount as last time. Manual takes numbers per 100 g or for the amount eaten. It logs to the meal that fits the time of day and the dialog stays open. _Note: One-tap logging without a Log food button since 2026-11-10; amounts worked out per 100 g since 2026-12-22 (public/fitness/per100.js). Foods logged without a weight go by portion until one is entered. By the piece since 2026-12-22: a piece's weight (pieceG) comes from the amount first logged, e.g. "1 pack (7 pieces)" of 31 g, or from the pieces counted in that portion once._
  Files: `public/fitness/fitness.js`, `public/fitness/index.html`, `public/fitness/per100.js` · Added: 2026-11-07
- **Borrowed-card debts** (`live`, user, fullstack) — Paying a personal expense with the other person's card means owing them the whole amount; on a shared expense the card's owner counts as the payer.
  Files: `public/calc.js`, `server/functions/daily.mjs` · Added: 2026-11-07
- **Budget check** (`live`, user, fullstack) — On Overview (Personal), a table comparing each budget group with its share of the month's income: non-negotiables 55%, surplus 5%, debt or investment 10%, short-term 15% and long-term 15%. Categories are assigned to groups in Settings; take-home pay is used when no salary is recorded.
  Files: `public/daily/daily.js`, `public/calc.js`, `server/functions/daily.mjs` · Added: 2026-12-08
- **Calorie overview** (`live`, user, frontend) — 📈 Progress by Day, Week or Month: food, exercise, net, goal on logged days, over/under and average a day; a day splits by meal, a week by day and a month by week, with ‹ › to go back.
  Files: `public/fitness/fitness.js` · Added: 2026-11-23
- **Card pictures** (`live`, user, fullstack) — A picture of each card's front, cropped card-shaped and compressed to a small JPEG on the phone, shown on the 💳 Cards tiles.
  Files: `public/daily/daily.js`, `server/functions/card-art.mjs` · Added: 2026-11-08
- **Cards and accounts** (`live`, user, fullstack) — Each card or bank account has an owner, emoji and the categories it's for. Adding an expense picks the card for that category (your own first). A card with expenses can't be removed or given to someone else. _Note: Accounts (kind "account") added 2026-11-10._
  Files: `public/daily/daily.js`, `server/functions/daily.mjs` · Added: 2026-11-06
- **Cover check** (`live`, user, frontend) — For each person, whether they have hospitalisation, critical illness, life, personal accident and disability cover.
  Files: `public/insurance/insurance.js` · Added: 2026-11-09
- **Daily spending table** (`live`, user, frontend) — One row per calendar day with today on top, a week at a time; scrolls back to the first expense, 📅 Go to date and ⬆ Today, a sticky footer with the last 7 days' total and average, and tap-to-expand expenses under an amount.
  Files: `public/daily/daily.js`, `public/daily/index.html` · Added: 2026-11-07
- **Dish ingredient breakdown** (`live`, user, frontend) — Foods logged by Claude (💬) show each ingredient's estimated grams and nutrition with a link to its source.
  Files: `public/fitness/fitness.js` · Added: 2026-11-07
- **Edit, move or delete a logged food** (`live`, user, fullstack) — Tap a food to change its weight (the rest is worked out per 100 g) or its numbers, move it to another meal or delete it.
  Files: `public/fitness/fitness.js`, `server/functions/fitness.mjs` · Added: 2026-11-07
- **Exercise animations** (`live`, user, frontend) — An animated person in the focus view's ring shows how to do the exercise, with the working limbs in green and a short instruction for each phase; tap to pause. Holds stay in position while the hold timer runs, and rests keep the big countdown. Tapping an exercise in a plan or under Your exercises shows it too. Covers every exercise in the ready-made plans, recognised by name; others show no animation. Starts paused when the phone is set to reduce motion.
  Files: `public/workouts/moves.js`, `public/workouts/workouts.js`, `public/workouts/index.html` · Added: 2027-01-02
- **Exercise logging** (`live`, user, fullstack) — Pick an activity and minutes; calories burned are estimated from MET values and the latest weight, or typed in. Tap an exercise to edit it. _Note: Editing (updateExercise) added 2026-11-26._
  Files: `public/fitness/fitness.js`, `server/functions/fitness.mjs` · Added: 2026-11-07
- **Expenses CSV and JSON export** (`live`, user, frontend) — Downloads every expense as CSV, or the whole document as JSON.
  Files: `public/daily/daily.js` · Added: 2026-11-06
- **Expenses settings** (`live`, user, fullstack) — Rename people (their expenses, cards and payments follow), add/edit/remove categories (not while in use), edit Which card for what, and download data.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `server/functions/daily.mjs` · Added: 2026-11-06
- **Expenses summary chart** (`live`, user, frontend) — 📊 Summary with an SVG donut by category and category rows.
  Files: `public/daily/daily.js` · Added: 2026-11-06
- **Favourite and recent foods** (`live`, user, fullstack) — Per-person favourites shown first when adding food, ordered by how often they're logged, then foods either person logged before (shared, marked with whose they were), each food once whatever the amount. A favourite is a copy, so it stays when the original log is deleted. 🗑 takes a food off the recent list (shared, not the diary) until it is logged again. _Note: Most-logged-first since 2026-11-15; recent foods shared between both people since 2026-12-09; 🗑 to remove repeats from the recent list since 2026-12-21._
  Files: `public/fitness/fitness.js`, `server/functions/fitness.mjs` · Added: 2026-11-10
- **Feature log** (`live`, user, frontend) — This list: every feature of the app by category, with search, status and layer filters, technical details and a changelog, read from one data file.
  Files: `public/data/features.js`, `public/settings/feature-log.js`, `public/settings/index.html` · Added: 2026-12-12
- **Feedback form** (`live`, user, fullstack) — 💬 Send a problem, idea or other note for a part of the app; the list shows everything sent with a status (open, planned, done, won't do) that can be changed, and any reply.
  Files: `public/settings/settings.js`, `public/settings/index.html`, `server/functions/feedback.mjs` · Added: 2026-11-12
- **Feedback screenshots with highlighting** (`live`, user, fullstack) — Attach up to 4 screenshots and circle (pen) or box the problem on a canvas with undo; images are scaled and JPEG-compressed on the phone before upload.
  Files: `public/settings/settings.js`, `server/functions/feedback-photo.mjs` · Added: 2026-11-14
- **Food calendar and streak** (`live`, user, frontend) — A month calendar ticking days that stayed within the calorie goal, plus the streak of days within goal; tap a day to open it.
  Files: `public/fitness/fitness.js` · Added: 2026-11-10
- **Food diary** (`live`, user, frontend) — Each day in four meals plus exercise and weight, with Goal − Food + Exercise = Remaining and protein, carbs, fat and fibre against goals (fibre: 25 g a day unless set in Goals). Switch between Karstin's and Lilin's diary.
  Files: `public/fitness/fitness.js`, `public/fitness/index.html` · Added: 2026-11-07
- **Forms fit above the phone keyboard** (`live`, user, frontend) — The viewport resizes for the on-screen keyboard (interactive-widget=resizes-content) and a focused field inside a dialog is scrolled into view.
  Files: `public/theme.js`, `public/settings/index.html` · Added: 2026-11-09
- **Goals** (`live`, user, fullstack) — 🎯 Sex, birth year, height, goal weight, weekly goal (±1 kg), activity level or a custom calorie goal, macro split, and switches for adding exercise back, making up for going over, and over-calorie alerts.
  Files: `public/fitness/fitness.js`, `public/fitness/index.html`, `server/functions/fitness.mjs` · Added: 2026-11-07
- **Habits calendar** (`live`, user, frontend) — 📅 On the Overview, a week or month of habits for Karstin or Lilin. The All tab is a check-in sheet that fits one screen: a row per habit with a coloured square for each day it was kept, ✓ at the bottom when every habit was kept (calories within goal, a poop logged and, for anyone who logs water, the water goal reached), ✕ when none was, and a PERFECT badge for a full week (a month is two blocks, 1–16 and 17 on). Tabs (All · 🍔 · 💧 · 💩 · 🏋️, icons only, named for screen readers) show one habit's ticks on its own with its totals (Workouts shows the kinds of exercise done each day instead of a tick, with workout and rest days); monthly/weekly progress per habit, and tap a day for what was eaten, drunk, logged and spent. _Note: Became the Habits calendar on 2026-11-25. Habit tabs and water since 2026-12-17; Workouts tab since 2026-12-18. All tab became a check-in sheet on 2027-01-01._
  Files: `public/overview/overview.js`, `public/overview/index.html`, `public/icons/cal-tick.png` · Added: 2026-11-16
- **Home: upcoming, needs attention, progress and quick access** (`live`, user, frontend) — 📅 Upcoming (insurance payments due in 90 days), ⚠️ Needs attention (insurance due within 14 days or overdue, and who owes whom), 📈 Our progress and ⭐ Quick access shortcuts.
  Files: `public/hub.js`, `public/home/index.html` · Added: 2026-12-09
- **Income** (`live`, user, fullstack) — 💰 Income entries (transfer, winnings, salary, gift, refund, other) with who it came from and which account it landed in. An Expense / Income switch sits at the top of the add form.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `server/functions/daily.mjs` · Added: 2026-11-12
- **Income by year and payslips** (`live`, user, fullstack) — 📅 The year's take-home and gross pay, split by payslip line into basic pay + allowance, road rewards, short-term bonus and outpatient GP, SP & flex benefit (anything else is listed by name as Other), your and your employer's CPF and overtime with a row per month; pay can carry payslip details (earnings, deductions, CPF), shown when it's tapped. _Note: Payslip details are added by Claude through addIncome/updateIncome._
  Files: `public/daily/daily.js`, `server/functions/daily.mjs` · Added: 2026-12-09
- **Income, fixed expenses and surplus** (`live`, user, fullstack) — 💰 Income view: each person's income for the month and their fixed lines in four kinds — 🏠 expenses, 🛡️ insurance (grouped by what it covers: life, critical illness, hospital, accident, long-term care), 🐷 savings and 📈 investment plans (monthly or one-off, with an optional note such as when a yearly premium is paid) — with a surplus calculator: income − fixed − insurance − savings − plans − investments − everyday spending. Investment plans also count in 📈 Invest and the long-term goal.
  Files: `public/daily/daily.js`, `public/daily/index.html`, `server/functions/daily.mjs` · Added: 2026-11-15
- **Insurance plans** (`live`, user, fullstack) — Add and edit plans: type, status, insurer, policy no., whose (or Joint), monthly/yearly cost (each fills in the other), frequency, paid with (including cards from Everyday expenses), payment term, cover until, sum assured, what it covers, agent and a link. Filter by person.
  Files: `public/insurance/insurance.js`, `public/insurance/index.html`, `server/functions/insurance.mjs` · Added: 2026-11-09
- **Journal entries** (`live`, user, fullstack) — Entries with date, topic, title and a write-up of any length (long ones collapse), grouped by trip day. Deleting takes two clicks.
  Files: `public/journal.js`, `public/journal.html`, `server/functions/journal.mjs` · Added: 2026-10-25
- **Journal Markdown export and print** (`live`, user, frontend) — Export Markdown downloads the lessons and whole journal as one file; Print prints every write-up in full (Android print dialog inside the app).
  Files: `public/journal.js` · Added: 2026-10-25
- **Journal search and topic filter** (`live`, user, frontend) — Filter entries by text or topic.
  Files: `public/journal.js`, `public/journal.html` · Added: 2026-10-25
- **Lessons learned** (`live`, user, fullstack) — Lessons on an entry marked ⚠️ Avoid, 💡 Tip or ✅ Do again; Lessons to remember collects them all, filterable and linked to their entry.
  Files: `public/journal.js`, `server/functions/journal.mjs` · Added: 2026-10-25
- **Light / dark / auto theme** (`live`, user, frontend) — Per-device Auto, Light or Dark mode, applied in <head> so pages never flash the wrong colours. Picked in Settings → Appearance; the browser theme-color follows, and other open tabs update via the storage event.
  Files: `public/theme.js`, `public/style.css`, `public/settings/settings.js` · Added: 2026-11-09
- **Live / saving / offline indicator** (`live`, user, frontend) — A badge showing Live, Saving…, Reconnecting…, Offline or Not saved for the synced document.
  Files: `public/common.js` · Added: 2026-10-24
- **Live workout and timers** (`live`, user, frontend) — A workout timer, ✓ per set, a rest timer with recommended rest (longer for heavy compound sets), a ▶ hold timer for planks, and 🔁 circuit mode (a set of each exercise per round). ▶ Start workout (or ▶ Start on a plan) opens a full-screen focus view: one exercise at a time with its sets or rounds as a ring (the countdown while resting or holding), what's next, last time and best set, − / + for reps and weight, a nudge up or down from how it felt last time, undo and skip; ☰ goes back to the whole list. _Note: Recommended rest 2026-12-09; hold timer and circuit 2026-12-10. The full-screen focus view replaced the One at a time list on 2027-01-01._
  Files: `public/workouts/workouts.js`, `public/workouts/index.html` · Added: 2026-12-07
- **Mark a premium paid** (`live`, user, fullstack) — Moves the plan's next payment date on by its frequency and keeps the last 60 payments.
  Files: `public/insurance/insurance.js`, `server/functions/insurance.mjs` · Added: 2026-11-09
- **Modules list** (`live`, user, frontend) — 🧩 In Settings, every module with what it does and whether this installation includes it. Opening a page of a missing module lands here.
  Files: `public/settings/index.html`, `public/settings/settings.js`, `public/modules-client.js` · Added: 2027-01-02
- **Month by month** (`live`, user, frontend) — 📅 Months lists every month's total, average per day, count and ▲▼ against the monthly average; tapping one opens it.
  Files: `public/daily/daily.js` · Added: 2026-11-07
- **Monthly history and 60/40 check** (`live`, user, fullstack) — 📜 On 💰 Income: a table per year of each month's take-home income, fixed expenses and insurance, everyday spending, saved and invested, surplus and bank balance, with a check against the targets (spend at most 60% of income, save or invest at least 40%) and a summary of the last 12 months. Months before the app come from our spreadsheet; later ones are worked out from the app. _Note: Spreadsheet months are stored in the daily doc's history (importHistory) and month-end bank balances from statements in balances (setBank); savings and investment plan premiums the spreadsheet kept in Fixed are stored as plans and counted as saved._
  Files: `public/daily/daily.js`, `public/daily/index.html`, `server/functions/daily.mjs` · Added: 2026-12-13
- **Muscles worked figure** (`live`, user, frontend) — A mini front/back body beside each exercise (plans, recent workouts, your exercises, the workout form, the focus view and an exercise's history) with its main muscles bright and helping muscles pale, worked out from the exercise's name. Names it does not recognise show no figure.
  Files: `public/workouts/muscles.js`, `public/workouts/workouts.js`, `public/workouts/index.html` · Added: 2027-01-02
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
- **Saved foods and recipes** (`live`, user, fullstack) — A shared library of foods and home recipes with nutrition per portion and the full recipe text, added to a diary in one tap.
  Files: `public/fitness/fitness.js`, `server/functions/fitness.mjs` · Added: 2026-11-07
- **Settle up and record a payment** (`live`, user, fullstack) — Shows who owes whom across shared expenses, borrowed cards and payments, as the fewest transfers, on both screens and the home page. 💸 Record a payment logs money paid back.
  Files: `public/calc.js`, `public/daily/daily.js`, `server/functions/daily.mjs` · Added: 2026-11-06
- **Shared expenses and splits** (`live`, user, fullstack) — Shared expenses record who paid and split equally or by custom percentages; shares are normalised on the server.
  Files: `public/daily/daily.js`, `server/functions/daily.mjs` · Added: 2026-11-06
- **Spending view** (`live`, user, frontend) — The month's total with today and the average per day, a 6-month bar chart that pages back with ‹ ›, a chip for every month with spending, average-per-month pills, and every expense grouped by day.
  Files: `public/daily/daily.js`, `public/daily/index.html` · Added: 2026-11-07
- **Toast messages** (`live`, user, frontend) — A short status message after each action (saved, errors), announced to screen readers.
  Files: `public/common.js`, `public/style.css` · Added: 2026-10-24
- **Today at a glance** (`live`, user, frontend) — Overview cards per person: calories left with a progress meter, and spending this month and today with who owes whom. Each card opens its app; the phone's own person is listed first. _Note: The toilet card was dropped on 2026-11-25._
  Files: `public/overview/overview.js`, `public/overview/index.html` · Added: 2026-11-14
- **Toilet log** (`live`, user, fullstack) — Log a poop with date, time, Bristol type (with a small drawing of each type) and a note; list and delete per person.
  Files: `public/toilet/toilet.js`, `public/toilet/index.html`, `server/functions/fitness.mjs` · Added: 2026-11-09
- **Transcript upload** (`live`, user, fullstack) — 📄 Upload a transcript as .txt, .srt, .docx (unzipped in the browser) or .pdf; Claude drafts the entry for checking before saving.
  Files: `public/journal.js`, `server/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY` · Added: 2026-10-25
- **Treadmill / cardio entries** (`live`, user, fullstack) — A cardio exercise records minutes, distance, speed, incline, heart rate and kcal instead of sets; calories count toward the workout.
  Files: `public/workouts/workouts.js`, `public/workouts/index.html`, `server/functions/fitness.mjs` · Added: 2026-12-07
- **Trip settings** (`live`, user, fullstack) — Trip name, dates, budget in S$, live or manual exchange rate, categories (add, rename, reorder, remove) and cards (owner, limit, shared limit, billed amount).
  Files: `public/app.js`, `public/japan/index.html`, `server/functions/trip.mjs` · Added: 2026-10-26
- **Trip: add and edit expenses** (`live`, user, fullstack) — Enter a price in ¥ or S$ with the other currency shown as you type, a date and category (new expenses start on Food); ✏️ edits an expense. On phones it's a round ＋ button.
  Files: `public/app.js`, `public/japan/index.html`, `server/functions/trip.mjs` · Added: 2026-10-26
- **Trip: card limit warnings and shared limits** (`live`, user, fullstack) — Shows how much of a card's limit an expense uses, warns at 80% (dialog and banner) and needs a second click to go over. Cards can share one limit (the lower of the two).
  Files: `public/app.js`, `server/functions/trip.mjs` · Added: 2026-10-26
- **Trip: cards & Suica vs bank bill** (`live`, user, fullstack) — Compares each card's recorded spending (including Suica top-ups) with the amount the bank billed, and lists each Suica's top-ups and spending.
  Files: `public/app.js`, `server/functions/trip.mjs` · Added: 2026-11-07
- **Trip: cash pool and settle up** (`live`, user, fullstack) — Records who put cash into the pool and who holds it, shares cash spending by pool share and card spending evenly, counts Suica top-ups, takes the cash counted at the end, and lists the transfers that settle up. After the trip the Budget card becomes Settle up.
  Files: `public/app.js`, `server/functions/trip.mjs` · Added: 2026-11-07
- **Trip: daily table** (`live`, user, frontend) — One row per trip day and one column per category. Click an amount to see (and delete) the expenses behind it, a day total for the whole day, or an empty cell to add one there.
  Files: `public/app.js`, `public/japan/index.html` · Added: 2026-10-26
- **Trip: export CSV** (`live`, user, frontend) — Downloads every trip expense (date, category, note, ¥, S$, who added it, how it was paid).
  Files: `public/app.js` · Added: 2026-10-26
- **Trip: fold-out panels** (`live`, user, frontend) — Summary, Payments, Settle up and Recent changes open one at a time; the last one is remembered and ⚠️ shows when a card is near its limit.
  Files: `public/app.js`, `public/japan/index.html` · Added: 2026-10-27
- **Trip: paid with cash, card or Suica** (`live`, user, fullstack) — Each expense records 💵 cash (and whose), 💳 which card, or 🚃 Suica. The last payment method is remembered.
  Files: `public/app.js`, `server/functions/trip.mjs` · Added: 2026-10-26
- **Trip: spending summary** (`live`, user, frontend) — A big S$ total, an SVG donut by category, category rows with S$, ¥, share and average per day, per-day bars, budget left with a daily allowance, and the biggest day.
  Files: `public/app.js` · Added: 2026-10-26
- **Trip: Suica fares for everyone** (`live`, user, fullstack) — One fare entered once is saved on each ticked person's Suica as linked expenses; Suica fares count by how each Suica was topped up.
  Files: `public/app.js`, `server/functions/trip.mjs` · Added: 2026-10-31
- **Weigh-ins** (`live`, user, fullstack) — Log weight in kg, one per person per day (a new one replaces that day's).
  Files: `public/fitness/fitness.js`, `server/functions/fitness.mjs` · Added: 2026-11-07
- **Which card for what** (`live`, user, fullstack) — A table of the card each person usually uses for dining, flights, transport, overseas, online and big-ticket spending, with your column highlighted; editable in Settings.
  Files: `public/daily/daily.js`, `server/functions/daily.mjs` · Added: 2026-11-07
- **Who's using this phone** (`live`, user, frontend) — Settings picker that sets which person this device saves things under.
  Files: `public/settings/settings.js`, `public/settings/index.html` · Added: 2026-11-10
- **Workout calendar** (`live`, user, frontend) — 📅 On the Workouts page, a month calendar where each day shows the kinds of exercise done instead of a tick, as drawn icons (public/icons/workout/: upper body, glutes & legs, abs & core, run, walk / treadmill, cycling, rowing, swim, yoga, racket sports, ball games, climbing), worked out from each exercise's name and cardio speed, each kind in its own colour; diary exercise that isn't a workout (e.g. from Strava) counts too. Tap a day for its workouts.
  Files: `public/workouts/workouts.js`, `public/workouts/index.html`, `public/calc.js`, `public/icons/workout/upper.png` · Added: 2026-12-18
- **Workout heart rate calories** (`live`, user, fullstack) — Any workout (strength and circuits too) records the watch's average and max heart rate; calories are then worked out from heart rate, age, sex and weight (Keytel formula) instead of a flat MET estimate, in the app and through the Claude connector.
  Files: `public/workouts/workouts.js`, `public/workouts/index.html`, `public/calc.js`, `server/functions/fitness.mjs`, `server/functions/mcp.mjs` · Added: 2026-12-15
- **Workout in progress synced** (`live`, user, fullstack) — The workout in progress is kept on the phone and synced through the server (newest wins), so it carries on on another device; these saves skip backups and 🔔.
  Files: `public/workouts/workouts.js`, `public/workouts/index.html`, `server/functions/fitness.mjs`, `server/lib/shared-doc.mjs` · Added: 2026-12-10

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
- **Saved message carried back** (`live`, user, frontend) — After a quick add, the confirmation is passed back to the page it came from through sessionStorage and shown there.
  Files: `public/common.js`, `public/overview/overview.js` · Added: 2026-11-07

## Authentication & Authorisation
- **Connector secret URL** (`live`, admin, backend) — The MCP connector only answers at /mcp/<FITNESS_MCP_KEY>; the key must be at least 16 characters, is compared in constant time, and any other path returns 404.
  Files: `server/functions/mcp.mjs` · Env: `FITNESS_MCP_KEY` · Added: 2026-11-07
- **Optional shared passcode** (`live`, user, fullstack) — When TRIP_PASSCODE is set, every API call must carry it in the x-trip-code header; a 401 opens a passcode dialog and the code is remembered on the device. _Note: Off by default: without it, anyone with the URL can view and edit._
  Files: `server/lib/shared-doc.mjs`, `public/common.js` · Env: `TRIP_PASSCODE` · Added: 2026-10-24
- **Who's this? device identity** (`live`, user, fullstack) — Each device picks a person (button per person or a typed name, matched loosely, e.g. "Karstin Bok" → Karstin); every change is signed with that name in `by`. _Note: Self-declared, not authentication. Person buttons since 2026-11-10._
  Files: `public/common.js`, `server/lib/shared-doc.mjs` · Added: 2026-10-24

## Backend — API & Server Logic
- **/api/backups** (`live`, internal, backend) — Lists a document's backups (newest 100), downloads one as a JSON file, backs up everything now, or restores a backup as the live document.
  Files: `server/functions/backups.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-10-24
- **/api/card-art** (`live`, internal, backend) — Gets all card pictures, or sets/removes one card's picture (data URL up to ~150 KB, at most 60 cards).
  Files: `server/functions/card-art.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-11-08
- **/api/categorize** (`live`, internal, backend) — Turns a transcript (text or base64 PDF up to ~6 MB) into a journal entry draft with Claude; nothing is saved.
  Files: `server/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` · Added: 2026-10-25
- **/api/daily** (`live`, internal, backend) — Everyday expenses operations: add/update/deleteItem, add/update/deleteIncome, add/update/deleteInvestment, add/update/stop/deleteBudget, setBudgetIncome, add/deleteSettlement, add/edit/removeCard, updateCardGuide, updateSettings, add/edit/removeCategory, importItems, undoImport.
  Files: `server/functions/daily.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-11-06
- **/api/feedback** (`live`, internal, backend) — Feedback operations: addFeedback, updateFeedback (status, reply), deleteFeedback.
  Files: `server/functions/feedback.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-11-12
- **/api/feedback-photo** (`live`, internal, backend) — Stores a feedback screenshot (data URL up to ~500 KB) under a random id and returns it by id.
  Files: `server/functions/feedback-photo.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-11-14
- **/api/fireflies-sync (Check Fireflies)** (`live`, user, fullstack) — 📼 Check Fireflies on the journal starts a background import of every trip recording not yet in the journal.
  Files: `server/functions/fireflies-sync.mjs`, `public/journal.js` · Services: Fireflies · Env: `FIREFLIES_API_KEY`, `ANTHROPIC_API_KEY` · Added: 2026-10-25
- **/api/fireflies-webhook** (`live`, internal, backend) — Receives Fireflies' meeting.transcribed webhook (V1 and V2 formats), checks the signature and queues the recording for the background import.
  Files: `server/functions/fireflies-webhook.mjs` · Services: Fireflies · Env: `FIREFLIES_API_KEY`, `FIREFLIES_WEBHOOK_SECRET` · Added: 2026-10-25
- **/api/fitness** (`live`, internal, backend) — Food & fitness operations: add/update/deleteFood, add/deleteWeight, add/update/deleteExercise, saveWorkout, saveWorkoutDraft (quiet: no backup or 🔔), deleteWorkout, add/deleteWater, add/removeWaterCup, add/deleteBowel, add/removeFavourite, save/deleteLibraryFood, saveProfile.
  Files: `server/functions/fitness.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-11-07
- **/api/insights and the daily build** (`live`, user, backend) — Builds the day's insights from the expenses and fitness documents; a cron job runs at 7 AM Singapore time (23:00 UTC) and the API builds them on the spot if the stored ones are older.
  Files: `server/functions/insights.mjs`, `server/worker.mjs`, `server/lib/insights.mjs` · Services: Cloudflare Cron Triggers, Cloudflare R2 · Added: 2026-12-10
- **/api/insurance** (`live`, internal, backend) — Insurance operations: savePlan, deletePlan, markPaid.
  Files: `server/functions/insurance.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-11-09
- **/api/journal** (`live`, internal, backend) — Journal operations: addEntry, updateEntry (refused with 409 if someone else changed the entry first), deleteEntry.
  Files: `server/functions/journal.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-10-25
- **/api/notifications** (`live`, internal, backend) — GET returns the notification feed, the people and the VAPID public key; POST subscribes or unsubscribes a device for push.
  Files: `server/functions/notifications.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-11-07
- **/api/rate live exchange rate** (`live`, user, backend) — Returns ¥ per S$1 from Coinbase, falling back to the ECB rate (frankfurter.dev) then open.er-api.com, cached 5 minutes in Blobs so everyone sees the same rate; the last known rate if all fail.
  Files: `server/functions/rate.mjs` · Services: Coinbase, Frankfurter (ECB), open.er-api.com, Cloudflare R2 · Added: 2026-10-24
- **/api/rest-timer** (`live`, user, backend) — Schedules or cancels a push 10 seconds before a workout rest ends, for when the page is in the background; a Durable Object alarm wakes at that time and sends it only if it's still the latest alert.
  Files: `server/functions/rest-timer.mjs`, `server/lib/rest-timer-alarm.mjs` · Services: Cloudflare Durable Objects, Web Push (VAPID) · Added: 2026-12-07
- **/api/strava/*** (`live`, internal, backend) — connect (OAuth URL), callback, sync, disconnect and webhook (subscription check and activity create/update/delete events). Tokens are refreshed and kept in a private Blobs store; the webhook subscription is made on first connect.
  Files: `server/functions/strava.mjs`, `server/lib/strava.mjs` · Services: Strava, Cloudflare R2 · Env: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` · Added: 2026-11-26
- **/api/trip** (`live`, internal, backend) — Japan trip document operations: addItem/addToCell, updateItem, deleteItem, addCard/editCard/removeCard, updateSettle, updateTrip, add/edit/remove/moveCategory.
  Files: `server/functions/trip.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-10-26
- **Calorie and macro targets** (`live`, internal, fullstack) — Mifflin-St Jeor BMR × activity plus the weekly goal (7,700 kcal per kg), never below 1,200 kcal (women) or 1,500 (men), or the person's own goal (2,000 if unset); macros as a % split.
  Files: `public/calc.js` · Added: 2026-11-07
- **Daily scheduled backup** (`live`, internal, backend) — A daily cron job (2 AM Singapore time) snapshots every document, so there's a copy even on days without changes.
  Files: `server/worker.mjs`, `server/lib/backups.mjs` · Services: Cloudflare Cron Triggers · Added: 2026-10-24
- **Expense import and undo** (`live`, developer, backend) — importItems adds a batch of personal expenses from another app's export (e.g. Spendee) with a stable key per row so nothing is added twice; undoImport removes a whole batch. Big imports can be sent in parts. _Note: API only (used by Claude); no button in the app._
  Files: `server/functions/daily.mjs` · Added: 2026-11-07
- **Fireflies import list** (`live`, internal, backend) — Recordings to import wait on a list: the webhook and Check Fireflies add to it and start straight away, and a cron job every 10 minutes works through the rest, retrying ones whose text isn't ready yet (after 1, 3, 10, 30 and 120 min).
  Files: `server/lib/fireflies.mjs`, `server/worker.mjs` · Services: Cloudflare Cron Triggers, Fireflies · Env: `FIREFLIES_API_KEY` · Added: 2026-10-25
- **Modules** (`live`, admin, fullstack) — The app is split into modules (expenses, food, workouts, toilet, insurance, travel). The MODULES setting on the Worker says which an installation has ("all" or a list). Links and pages of missing modules are hidden; their API routes, operations and connector tools are refused by the server. GET /api/modules lists the included ones. No buying or payment yet: the setting is changed by hand.
  Files: `public/modules.js`, `public/modules-client.js`, `server/lib/modules.mjs`, `server/functions/modules.mjs`, `server/worker.mjs`, `wrangler.jsonc` · Env: `MODULES` · Added: 2027-01-02
- **Pasted Fireflies notes become lessons** (`live`, user, backend) — Timestamped points pasted into a journal write-up (e.g. "Pack one clothing set (00:01)") become lessons, sorted into Avoid, Tip or Do again by their wording, without AI. Older entries are sorted on load.
  Files: `server/lib/notes.mjs`, `server/functions/journal.mjs` · Added: 2026-10-28
- **Premium schedule maths** (`live`, internal, backend) — addMonths() keeps the payment day (or the month's last day); paymentOf() works out one payment from monthly or yearly cost and the frequency.
  Files: `server/functions/insurance.mjs` · Added: 2026-11-09
- **Settle-up calculation** (`live`, internal, fullstack) — settleUp(): nets shared expenses, borrowed cards and payments per person and returns the fewest transfers; shared by the pages and the server.
  Files: `public/calc.js` · Added: 2026-11-07
- **Shared document engine** (`live`, internal, backend) — createDocHandler/updateDoc: GET with version check, POST applies one operation to the latest copy using the blob ETag (compare-and-swap, up to 10 retries with back-off), bumps the version, adds an activity-log line, backs up and notifies.
  Files: `server/lib/shared-doc.mjs` · Services: Cloudflare R2, Cloudflare Workers · Added: 2026-10-25
- **Telegram bot webhook** (`live`, user, backend) — POST /api/telegram receives bot messages (checked against the webhook secret), logs meal photos and descriptions (carrying on after the answer while Gemini works) and handles ↩️ Undo; GET connects the webhook using the saved token.
  Files: `server/functions/telegram-webhook.mjs`, `server/functions/telegram-meal.mjs`, `server/lib/keep-going.mjs`, `server/lib/telegram.mjs` · Services: Telegram Bot API, Cloudflare Workers · Env: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_USERS` · Added: 2026-11-28
- **Weekly calorie budget and make-up** (`live`, user, fullstack) — Tracks each Monday–Sunday week against 7 × the daily goal; for people who chose it, lowers the next days' goal (down to the floor) to make up for going over, spread over the rest of the week (each Monday starts fresh), with a plain-language reminder. Eating under never raises the goal.
  Files: `public/calc.js` · Added: 2026-11-08

## Backend — MCP / Agent Tools
- **Food diary MCP server** (`live`, user, backend) — A Streamable HTTP MCP server (stateless JSON-RPC: initialize, ping, tools/list, tools/call, batches) added to Claude as a custom connector, with usage instructions for logging meals, workouts, water, poops and expenses. Changes are signed "Claude" and notify like the app. _Note: Protocol versions 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05._
  Files: `server/functions/mcp.mjs` · Services: Claude app (MCP connector), Cloudflare R2 · Env: `FITNESS_MCP_KEY` · Added: 2026-11-07
- **Tool: delete_exercise** (`live`, user, backend) — Removes a logged exercise. Inputs: id.
  Files: `server/functions/mcp.mjs`
- **Tool: delete_expense** (`live`, user, backend) — Removes an everyday expense. Inputs: id.
  Files: `server/functions/mcp.mjs`
- **Tool: delete_food** (`live`, user, backend) — Removes a logged food. Inputs: id.
  Files: `server/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: delete_poop** (`live`, user, backend) — Removes a toilet entry. Inputs: id.
  Files: `server/functions/mcp.mjs`
- **Tool: delete_water** (`live`, user, backend) — Removes a drink. Inputs: id.
  Files: `server/functions/mcp.mjs` · Added: 2026-12-03
- **Tool: delete_workout** (`live`, user, backend) — Removes a workout and its calories from the diary. Inputs: id.
  Files: `server/functions/mcp.mjs` · Added: 2026-12-04
- **Tool: find_saved_foods** (`live`, user, backend) — Searches the shared saved foods and recipes, and the foods logged before (one per food), with nutrition per 100 g, and what one piece weighs for foods eaten by the piece. Inputs: query?
  Files: `server/functions/mcp.mjs`, `public/fitness/per100.js` · Added: 2026-11-07
- **Tool: gemini_nutrition** (`live`, user, backend) — Nutrition for described items and estimated grams from Gemini with Google Search; only offered when GEMINI_API_KEY is set.
  Files: `server/functions/mcp.mjs`, `server/lib/gemini.mjs` · Services: Google Gemini API · Env: `GEMINI_API_KEY` · Added: 2026-11-28
- **Tool: get_expenses** (`live`, user, backend) — The people, categories and cards/accounts to log against, and expenses between two dates with totals per person and category. Inputs: from?, to?, person?
  Files: `server/functions/mcp.mjs`
- **Tool: get_food_diary** (`live`, user, backend) — Reads a person's day: goals (lowered when making up), each meal's foods with ids, exercise, totals, what's left, the week's balance and latest/goal weight. Inputs: person, date?
  Files: `server/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: get_toilet_log** (`live`, user, backend) — A person's toilet visits (with ids) for the last few days with a count per day. Inputs: person, days?
  Files: `server/functions/mcp.mjs`
- **Tool: get_workouts** (`live`, user, backend) — A person's recent workouts and every exercise with its last and best set, or one exercise's full history. Inputs: person, exercise?
  Files: `server/functions/mcp.mjs` · Added: 2026-12-04
- **Tool: log_exercise** (`live`, user, backend) — Records exercise and calories burned. Inputs: person, date?, name, minutes, kcal, note?
  Files: `server/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: log_expense** (`live`, user, backend) — Adds a personal (owner) or shared (paid_by or card, optional split) SGD expense. Inputs: kind, amount, category, date?, note?, owner?, paid_by?, split?, card?
  Files: `server/functions/mcp.mjs`
- **Tool: log_food** (`live`, user, backend) — Logs foods to a meal with kcal, macros, fibre, optional sugar/sodium, grams, per_100g benchmark, source and per-ingredient breakdown; a drink's drink_ml also counts toward the day's water. Inputs: person, date?, meal, foods[].
  Files: `server/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: log_poop** (`live`, user, backend) — Logs a toilet visit with its Bristol type. Inputs: person, type, date?, time?, note?
  Files: `server/functions/mcp.mjs`
- **Tool: log_water** (`live`, user, backend) — Logs a drink in ml. Inputs: person, ml, date?
  Files: `server/functions/mcp.mjs` · Added: 2026-12-03
- **Tool: log_weight** (`live`, user, backend) — Records a weigh-in (replaces that day's). Inputs: person, date?, kg.
  Files: `server/functions/mcp.mjs` · Added: 2026-11-07
- **Tool: log_workout** (`live`, user, backend) — Logs (or with an id, replaces) a gym workout: exercises with sets of reps and kg, base_kg, cardio details, feel, notes and minutes. Inputs: person, date?, name?, minutes?, kcal?, exercises[], id?
  Files: `server/functions/mcp.mjs` · Added: 2026-12-04
- **Tool: lookup_open_food_facts** (`live`, user, backend) — Searches Open Food Facts by barcode or name for up to 5 products with nutrition per 100 g/ml and per serving. Inputs: barcode?, query?
  Files: `server/functions/mcp.mjs`, `server/lib/food-lookup.mjs` · Services: Open Food Facts · Added: 2026-11-07
- **Tool: lookup_usda** (`live`, user, backend) — Searches USDA FoodData Central (Foundation, SR Legacy) for up to 5 foods with nutrition per 100 g and links. Inputs: query.
  Files: `server/functions/mcp.mjs`, `server/lib/food-lookup.mjs` · Services: USDA FoodData Central · Env: `FDC_API_KEY` · Added: 2026-11-07
- **Tool: save_food** (`live`, user, backend) — Saves a food or recipe to saved foods without logging it. Inputs: name, amount?, grams?, kcal, protein_g, carbs_g, fat_g, fibre/sugar/sodium?, source?, recipe?, ingredients?
  Files: `server/functions/mcp.mjs` · Added: 2026-11-07

## Data & Database
- **Backups and restore** (`live`, user, fullstack) — Every saved change is backed up with its time, version and item count in the key; the newest 300 per document are kept plus the last of every earlier day. Restoring continues the live version numbering and backs up the current state first, so it can be undone. _Note: The Backups list and restore UI is in the Japan page's Settings and shows the trip and journal; daily and fitness backups can be listed and restored through /api/backups._
  Files: `server/lib/backups.mjs`, `server/functions/backups.mjs`, `public/app.js`, `public/japan/index.html` · Services: Cloudflare R2 · Added: 2026-10-24
- **Default data** (`live`, internal, backend) — New documents start with the two people, default categories (e.g. Food & Drinks, Groceries, Transport) and a Which card for what table.
  Files: `server/functions/daily.mjs`, `server/functions/trip.mjs`, `server/functions/fitness.mjs` · Added: 2026-10-26
- **In-place document upgrades** (`live`, developer, fullstack) — Each API's normalize() fills in fields older documents lack (cards, incomes, imports, toilet, favourites, …); a higher schema number makes open pages reload.
  Files: `server/functions/daily.mjs`, `server/functions/fitness.mjs`, `server/functions/trip.mjs`, `public/common.js` · Added: 2026-10-26
- **JSON documents** (`live`, internal, backend) — One JSON document per app: trip-v1, journal-v1, daily-v1, fitness-v1 (foods, weights, exercises, toilet, saved foods, favourites, profiles), insurance-v1 and feedback-v1, each with version, schema, updatedAt and an activity log.
  Files: `server/functions/trip.mjs`, `server/functions/journal.mjs`, `server/functions/daily.mjs`, `server/functions/fitness.mjs`, `server/functions/insurance.mjs`, `server/functions/feedback.mjs` · Services: Cloudflare R2 · Added: 2026-10-26
- **R2 stores** (`live`, internal, backend) — One R2 bucket with a folder per store (server/lib/store.mjs keeps the Netlify Blobs calls the code was written for): japan-trip (live documents, the rate cache and insights), japan-trip-backups, notify (feed, subscriptions, VAPID keys, rest-timer alerts), card-art, feedback-photos, strava (private tokens) and telegram.
  Files: `server/lib/store.mjs`, `server/lib/shared-doc.mjs`, `server/lib/backups.mjs`, `server/lib/notify.mjs`, `server/lib/strava.mjs`, `server/functions/telegram-webhook.mjs` · Services: Cloudflare R2 · Added: 2026-10-24
- **Size limits** (`live`, internal, backend) — Caps on items per document (e.g. 20,000 everyday expenses, 40,000 foods, 100 plans, 2,000 feedback), text lengths and the activity log (150 lines).
  Files: `server/functions/daily.mjs`, `server/functions/fitness.mjs`, `server/functions/insurance.mjs`, `server/lib/shared-doc.mjs` · Added: 2026-10-24

## Integrations & Third-party Services
- **Exchange-rate feeds** (`live`, user, backend) — Coinbase's public exchange-rate API, with frankfurter.dev (ECB) and open.er-api.com as fallbacks, for ¥ per S$.
  Files: `server/functions/rate.mjs` · Services: Coinbase, Frankfurter (ECB), open.er-api.com · Added: 2026-10-24
- **Fireflies.ai recordings** (`live`, user, backend) — Reads recordings over the Fireflies GraphQL API and imports only those made during the trip dates (Japan time) that Claude judges to be about the trip; other recordings are remembered by id only.
  Files: `server/lib/fireflies.mjs` · Services: Fireflies · Env: `FIREFLIES_API_KEY`, `FIREFLIES_WEBHOOK_SECRET` · Added: 2026-10-25
- **Food photo in Claude** (`live`, user, frontend) — The 📷 Food photo quick-add opens claude.ai, where the Food diary connector logs the meal.
  Files: `public/overview/index.html`, `public/home/index.html` · Services: Claude app · Added: 2026-11-07
- **Open Food Facts** (`live`, user, backend) — Packaged food nutrition by barcode or name, with an identifying User-Agent.
  Files: `server/lib/food-lookup.mjs` · Services: Open Food Facts · Added: 2026-11-07
- **USDA FoodData Central** (`live`, user, backend) — Nutrition per 100 g for whole foods; uses FDC_API_KEY or the shared, rate-limited DEMO_KEY.
  Files: `server/lib/food-lookup.mjs` · Services: USDA FoodData Central · Env: `FDC_API_KEY` · Added: 2026-11-07

## AI / ML
- **✨ Sort what I wrote** (`live`, user, fullstack) — Sends text already typed into "What happened" to Claude to add lessons, keeping the text as written.
  Files: `public/journal.js`, `server/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY` · Added: 2026-10-25
- **Gemini nutrition for the connector** (`live`, user, backend) — When GEMINI_API_KEY is set, Claude describes each item and its weight and the gemini_nutrition tool asks Gemini (grounded in Google Search) for the numbers, with cited sources.
  Files: `server/lib/gemini.mjs`, `server/functions/mcp.mjs` · Services: Google Gemini API · Env: `GEMINI_API_KEY`, `GEMINI_MODEL` · Added: 2026-11-28
- **Meal logging from photos via Claude** (`live`, user, fullstack) — In the Claude app, Claude splits a meal photo or description into ingredients, estimates grams from scale cues, looks up nutrition and logs it through the connector; the app marks these foods 💬. _Note: Runs in the user's Claude app: no API key or cost on the site._
  Files: `server/functions/mcp.mjs`, `public/fitness/fitness.js` · Services: Claude app (MCP connector) · Added: 2026-11-07
- **Telegram meal logging with Gemini** (`live`, user, backend) — Send the bot a meal photo or description: Gemini estimates each item's weight, searches Google for nutrition, logs it to the right diary and meal (from the caption or time of day) and replies with the breakdown, sources, calories left and Undo. _Note: Defaults to gemini-3.5-flash-lite; reports which free limit a 429 hit._
  Files: `server/functions/telegram-meal.mjs`, `server/lib/gemini.mjs` · Services: Google Gemini API, Telegram Bot API · Env: `GEMINI_API_KEY`, `GEMINI_MODEL`, `TELEGRAM_USERS` · Added: 2026-11-28
- **Transcript → journal entry** (`live`, user, backend) — Claude (Messages API with a forced save_journal_entry tool) writes the title, topic, summary and lessons from a transcript of up to 200,000 characters, or reads a PDF directly. _Note: Model defaults to claude-sonnet-5-5; override with CLAUDE_MODEL._
  Files: `server/lib/claude.mjs`, `server/functions/categorize.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` · Added: 2026-10-25
- **Trip-recording privacy check** (`live`, user, backend) — For Fireflies imports Claude also answers is_travel_note, so health, work, money and other private recordings are never written to the shared journal.
  Files: `server/lib/claude.mjs`, `server/lib/fireflies.mjs` · Services: Anthropic Claude API · Env: `ANTHROPIC_API_KEY` · Added: 2026-10-25

## Notifications & Messaging
- **🔔 Notification feed** (`live`, user, fullstack) — Every page has a 🔔 with one-line summaries of what the other person added (expenses, shared expenses, payments, investments, imports, food, exercise including Strava, workouts, weight), an unread count, and a pop-up when something new arrives while the page is open.
  Files: `public/notify.js`, `server/lib/notify.mjs` · Services: Cloudflare R2 · Added: 2026-11-07
- **Over-calorie alert** (`live`, user, backend) — If chosen in Goals, adding food that puts a person over their calories sends a push to their own phones with the week's balance; a newer alert for the same day replaces the last.
  Files: `server/lib/notify.mjs`, `public/calc.js` · Added: 2026-11-07
- **Phone push notifications** (`live`, user, fullstack) — Turn on notifications to get the other person's additions on the phone even when the app is closed (Web Push via the service worker). VAPID keys are generated and kept in Blobs; expired subscriptions are removed; tapping opens the page. _Note: On iPhone the app must be added to the Home Screen first._
  Files: `public/notify.js`, `public/sw.js`, `server/lib/notify.mjs`, `server/functions/notifications.mjs` · Services: Web Push (VAPID), Cloudflare R2 · Added: 2026-11-07
- **Rest timer heads-up** (`live`, user, fullstack) — A notification 10 seconds before a workout rest ends while the app is in the background: an Android alarm inside the app, or a server push in the browser and installed web app.
  Files: `public/fitness/fitness.js`, `server/functions/rest-timer.mjs`, `android/app/src/main/java/app/netlify/japantripbudget/RestAlarmReceiver.java`, `public/sw.js` · Added: 2026-12-07
- **Web Push with Web Crypto** (`live`, internal, backend) — Push messages are encrypted (aes128gcm) and signed (VAPID ES256) with the Web Crypto API, in place of the web-push package; the saved VAPID keys keep working.
  Files: `server/lib/webpush.mjs`, `server/lib/notify.mjs` · Services: Web Push (VAPID) · Added: 2026-12-15

## Security & Privacy
- **Download all data** (`live`, user, frontend) — Download the current trip and journal (Japan Settings → Backups), or the expenses (Expenses Settings), as JSON files you keep.
  Files: `public/app.js`, `public/daily/daily.js` · Added: 2026-10-24
- **Fireflies webhook signature** (`live`, internal, backend) — The webhook's x-hub-signature is checked against FIREFLIES_WEBHOOK_SECRET before anything is queued.
  Files: `server/lib/fireflies.mjs`, `server/functions/fireflies-webhook.mjs` · Env: `FIREFLIES_WEBHOOK_SECRET` · Added: 2026-10-25
- **HTML escaping** (`live`, internal, frontend) — esc() escapes all user text before it is put into the page.
  Files: `public/common.js` · Added: 2026-10-24
- **Image upload checks** (`live`, internal, backend) — Card pictures and screenshots must be JPEG, PNG or WebP data URLs under a size limit; photo ids must be UUIDs.
  Files: `server/functions/card-art.mjs`, `server/functions/feedback-photo.mjs`, `server/functions/feedback.mjs` · Added: 2026-11-08
- **No caching of API responses** (`live`, internal, fullstack) — API responses are sent with cache-control: no-store; the service worker never caches data.
  Files: `server/lib/shared-doc.mjs`, `public/sw.js` · Added: 2026-10-24
- **Secrets in environment variables** (`live`, developer, infra) — API keys live only in Worker secrets (.env and .dev.vars are git-ignored); the VAPID private key stays in storage on the server.
  Files: `.gitignore`, `server/lib/notify.mjs` · Added: 2026-10-24
- **Server-side input validation** (`live`, internal, backend) — Every operation trims and caps text, checks dates (YYYY-MM-DD), numbers within ranges, enums and people, and keeps only https links.
  Files: `server/lib/shared-doc.mjs`, `server/functions/daily.mjs`, `server/functions/fitness.mjs`, `server/functions/insurance.mjs` · Added: 2026-10-24
- **Strava tokens kept private** (`live`, internal, backend) — Strava logins live in a private Blobs store and are never sent to the page; the fitness document only notes who is connected.
  Files: `server/lib/strava.mjs` · Added: 2026-11-26
- **Telegram secret and allowlist** (`live`, internal, backend) — The bot webhook must carry TELEGRAM_WEBHOOK_SECRET, only accounts listed in TELEGRAM_USERS can log, and only the webhook can start the background job.
  Files: `server/functions/telegram-webhook.mjs`, `server/lib/telegram.mjs` · Env: `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_USERS` · Added: 2026-11-28

## Performance & Offline
- **Cheap polling** (`live`, internal, fullstack) — Pages send their version; the server answers {changed:false} without the document when nothing changed, and hidden tabs poll less often.
  Files: `public/common.js`, `server/lib/shared-doc.mjs` · Added: 2026-10-24
- **Image compression on the phone** (`live`, user, frontend) — Card pictures and feedback screenshots are resized and JPEG quality is stepped down until under the size limit before upload.
  Files: `public/daily/daily.js`, `public/settings/settings.js` · Added: 2026-11-08
- **Images stored apart from documents** (`live`, internal, backend) — Card pictures and screenshots live in their own Blob stores so the synced documents stay small.
  Files: `server/functions/card-art.mjs`, `server/functions/feedback-photo.mjs` · Added: 2026-11-08
- **Install on your phone** (`live`, user, frontend) — Japan Settings offers Chrome's Install app prompt, iPhone and Android instructions, and the APK download (hidden inside the Android app).
  Files: `public/app.js`, `public/japan/index.html` · Added: 2026-10-24
- **Installable web apps** (`live`, user, frontend) — Three manifests: Life Kalicc (/), Our Expenses (/daily/) and Japan Trip Budget (/japan/), with standalone display and regular and maskable icons.
  Files: `public/manifest.webmanifest`, `public/daily/manifest.webmanifest`, `public/japan/manifest.webmanifest`, `public/icons/icon-512.png` · Added: 2026-10-24
- **No front-end build step** (`live`, developer, infra) — The front end is plain HTML, CSS and ES modules served as-is; only the Worker is bundled (by Wrangler).
  Files: `wrangler.jsonc`, `public/overview/index.html` · Added: 2026-10-24
- **Service worker with offline page** (`live`, user, frontend) — sw.js shows offline.html when a page can't load, without ever caching the app's data, and handles push notifications.
  Files: `public/sw.js`, `public/offline.html`, `public/common.js` · Added: 2026-10-24

## Native App (Android)
- **Android app (WebView wrapper)** (`live`, user, frontend) — A small native app with no extra libraries that shows the live site full screen (opening on the Overview), keeps localStorage, goes back through page history and opens other sites in the browser. _Note: Android 8+ (minSdk 26, targetSdk 34)._
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java`, `android/app/src/main/AndroidManifest.xml` · Added: 2026-10-25
- **Android day/night theme** (`live`, user, frontend) — Separate light and night themes for the app's window.
  Files: `android/app/src/main/res/values/themes.xml`, `android/app/src/main/res/values-night/themes.xml` · Added: 2026-10-24
- **File picker** (`live`, user, frontend) — <input type=file> opens Android's file picker, e.g. for transcripts, card pictures and screenshots.
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java` · Added: 2026-10-25
- **Print from the app** (`live`, user, frontend) — AndroidBridge.print opens Android's print dialog (which can also save a PDF) for the journal.
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java`, `public/journal.js` · Added: 2026-10-25
- **Rest alarm notifications** (`live`, user, frontend) — AndroidBridge.scheduleRest sets an alarm that shows "10 seconds left" as a notification, only when the app isn't on screen.
  Files: `android/app/src/main/java/app/netlify/japantripbudget/RestAlarmReceiver.java`, `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java` · Added: 2026-12-07
- **Save exports to Downloads** (`live`, user, fullstack) — AndroidBridge.saveFile saves CSV, Markdown and JSON exports to the phone's Downloads folder, since the WebView can't save blob downloads.
  Files: `android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java`, `public/common.js` · Added: 2026-10-25

## Accessibility & Localisation
- **ARIA labels and roles** (`live`, user, frontend) — Icon buttons have aria-labels, choice groups are radiogroups, fold-outs set aria-expanded and toasts are aria-live.
  Files: `public/overview/index.html`, `public/daily/index.html`, `public/fitness/index.html` · Added: 2026-10-24
- **Currency formatting** (`live`, user, fullstack) — Amounts stored as whole cents (SGD) or yen and shown as S$1,234.50 and ¥1,234; narrow phone layouts show short forms like 12.6k.
  Files: `public/daily/daily.js`, `public/app.js`, `server/functions/trip.mjs` · Added: 2026-10-26
- **Keyboard use** (`live`, user, frontend) — Native <dialog>s close with Escape, the theme menu closes with Escape, and diary foods open with Enter or Space.
  Files: `public/theme.js`, `public/fitness/fitness.js` · Added: 2026-11-09
- **Time zones** (`live`, internal, fullstack) — The server's "today" is Singapore time, Fireflies recordings are dated in Japan time, and calendar dates use UTC maths so days never shift.
  Files: `server/functions/mcp.mjs`, `server/lib/fireflies.mjs`, `public/common.js` · Added: 2026-10-25

## Analytics & Logging
- **Activity log and Recent changes** (`live`, user, fullstack) — Each document keeps its last 150 changes with who and when, shown under 🕒 Recent changes in the trip and everyday expenses.
  Files: `server/lib/shared-doc.mjs`, `public/daily/daily.js`, `public/app.js` · Added: 2026-10-24
- **Server logs** (`live`, developer, backend) — Functions log failed backups, pushes, rate sources and Fireflies imports to the Worker's logs (Cloudflare observability); failures there never fail the change itself.
  Files: `server/lib/backups.mjs`, `server/lib/notify.mjs`, `server/functions/rate.mjs` · Services: Cloudflare Workers · Added: 2026-10-24

## Infrastructure & Deployment
- **/ redirects to the Overview** (`live`, developer, infra) — public/_redirects sends / to /overview/ (302); the installed app and APK open there.
  Files: `public/_redirects` · Added: 2026-12-09
- **Android build and release workflow** (`live`, developer, infra) — GitHub Actions builds the APK for pull requests touching android/; on main it publishes a GitHub release and commits the APK to public/downloads/, and the Cloudflare deploy then serves it.
  Files: `.github/workflows/android.yml`, `android/app/build.gradle` · Services: GitHub Actions, GitHub Releases · Added: 2026-10-24
- **APK download** (`live`, user, infra) — The latest APK is served at /downloads/japan-trip-budget.apk and on GitHub releases.
  Files: `public/downloads/japan-trip-budget.apk` · Added: 2026-10-24
- **Cloudflare Workers hosting** (`live`, developer, infra) — One Worker serves public/ as static assets and routes /api/* and /mcp/* to server/functions/ (each sets its own config.path); data in R2, cron jobs for backups, insights and Fireflies, a Durable Object for rest-timer alarms. Runs on the Free plan (10 ms CPU a request).
  Files: `wrangler.jsonc`, `server/worker.mjs`, `server/lib/store.mjs` · Services: Cloudflare Workers, Cloudflare R2, Cloudflare Durable Objects, Cloudflare Cron Triggers · Added: 2026-12-15
- **Copy data from Netlify** (`live`, developer, infra) — A one-off GitHub Action copies every Netlify Blobs store to R2 through a temporary, key-protected /api/migrate, and the Netlify environment variables to Worker secrets; documents already changed on Cloudflare are kept, and phones' push sign-ups stay behind.
  Files: `.github/workflows/migrate.yml`, `scripts/migrate-from-netlify.mjs`, `server/functions/migrate.mjs` · Services: GitHub Actions, Netlify, Cloudflare R2 · Env: `MIGRATE_KEY`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` · Added: 2026-12-15
- **Custom headers** (`live`, developer, infra) — APK served as an Android package download, sw.js with no-cache so updates apply at once, and manifests as application/manifest+json.
  Files: `public/_headers` · Added: 2026-10-24
- **Deploy to Cloudflare (GitHub Actions)** (`live`, developer, infra) — Every push to main (and each Android build, for the new APK) deploys the Worker with Wrangler, making the R2 bucket on the first run.
  Files: `.github/workflows/cloudflare.yml` · Services: GitHub Actions, Cloudflare Workers · Added: 2026-12-15
- **Fixed APK signing key** (`live`, developer, infra) — The APK is signed with a keystore kept in the repo so each version installs over the last; the version code is the CI run number. _Note: Deliberately not secret; a Play Store release would need a private key._
  Files: `android/app/trip-app.keystore`, `android/app/build.gradle` · Added: 2026-10-24
- **Netlify hosting (frozen)** (`deprecated`, developer, infra) — The old Netlify site: netlify.toml now skips every build, so it stays at its last deploy, with its own data, until everyone uses the Cloudflare address. _Note: Replaced by Cloudflare Workers on 2026-12-15._
  Files: `netlify.toml` · Services: Netlify · Added: 2026-10-24
- **Worker secrets** (`live`, developer, infra) — Optional settings, as Cloudflare Worker secrets: passcode, Claude, Fireflies, the connector key, a USDA key, Gemini, Strava and the Telegram bot. Everything else (storage, VAPID keys) needs no setup.
  Files: `README.md`, `server/lib/claude.mjs`, `server/lib/gemini.mjs`, `server/lib/strava.mjs`, `server/lib/telegram.mjs` · Env: `TRIP_PASSCODE`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `FIREFLIES_API_KEY`, `FIREFLIES_WEBHOOK_SECRET`, `FITNESS_MCP_KEY`, `FDC_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_USERS` · Added: 2026-10-24

## Developer Tooling & Testing
- **Feature log generator and check** (`live`, developer, tooling) — npm run features:md writes FEATURES.md from the feature data; npm run features:check checks ids, categories, statuses, sort order and that every file path exists.
  Files: `scripts/features.mjs`, `public/data/features.js`, `FEATURES.md`, `CLAUDE.md` · Added: 2026-12-12
- **Local dev server** (`live`, developer, tooling) — npm run dev runs wrangler dev with R2, the cron jobs and the Durable Object emulated (http://localhost:8787); secrets in .dev.vars.
  Files: `package.json`, `wrangler.jsonc` · Services: Wrangler · Added: 2026-10-24
- **README** (`live`, developer, tooling) — How each app works, setting up the connector, Fireflies and passcode, deploying and running locally.
  Files: `README.md` · Added: 2026-10-25

## Planned / Partial
- **Backups for insurance and feedback** (`partial`, developer, backend) — Insurance and feedback documents are saved through the same engine, but backups.mjs only lists trip, journal, daily and fitness, so their backups can't be listed, restored or daily-snapshotted from the app. _Note: saveBackup still writes their copies (with count 0) on every change._
  Files: `server/lib/backups.mjs`
- **In-app food photo / description scan** (`deprecated`, developer, backend) — The fitness API still accepts food sources "photo" and "describe" and its header mentions food-scan.mjs, but that function no longer exists; photos and descriptions now go through Claude in the Claude app. _Note: Leftover references only._
  Files: `server/functions/fitness.mjs`
- **Placeholder life categories** (`planned`, user, frontend) — Items in life.js without an href (e.g. Reno, Wedding, Yearly, Personal lists) only show an empty preview of the table, list or board they'll become; 📈 Our progress on Home is placeholders until they have data.
  Files: `public/life.js`, `public/category/category.js`, `public/hub.js` · Added: 2026-12-09
- **Trip setCell operation** (`deprecated`, developer, backend) — The old per-cell setCell operation is refused with "This page is out of date, please refresh it" since expenses became individual items.
  Files: `server/functions/trip.mjs`

## Changelog
- 2027-01-02 — 🏋️ Workouts: past workouts show just the name and exercises; the date, minutes, calories and heart rate moved into ＋ Details.
- 2027-01-02 — 🏋️ Workouts: a tidier workout screen, without the muscle names and the plan's target under the exercise (your own machine settings still show).
- 2027-01-02 — 🏋️ Workouts: an animated person shows how to do each exercise in the plans, in the middle of the workout screen and when you tap an exercise.
- 2027-01-02 — 🧩 Modules: the app is split into modules that can be included or left out per installation (MODULES setting), listed in Settings.
- 2027-01-02 — 🏋️ Workouts is its own module and page (/workouts/), out of Food & fitness, which is now Food & weight. It is in the bottom bars and quick add; the Overview's bottom bar no longer repeats 🏠 Home, which is at its top left.
- 2027-01-02 — 📋 Workouts: choose from 8 workout plans; the choice is remembered.
- 2027-01-02 — 💪 Workouts: a mini body figure beside each exercise shows the muscles it works.
- 2027-01-01 — 🎯 Workouts: ▶ Start workout opens a full-screen view of the exercise (or circuit round) you're on, with a ring for sets and rest and what's next.
- 2027-01-01 — 🎯 Calories left over from earlier in the week no longer raise your goal: it stays at your usual one. Going over still lowers it if you even out your week.
- 2027-01-01 — 📅 Habits calendar: the All tab is now a check-in sheet with every habit side by side, a week or a whole month on one screen.
- 2026-12-28 — 📱 iPhone: the bottom bar no longer floats in the middle of the page after a quick add with the keyboard open.
- 2026-12-27 — 🌾 Fibre in the food diary: a daily bar next to protein, carbs and fat with a 25 g goal (change it in Goals), a fibre field when adding or editing food, and fibre in Claude's food tools.
- 2026-12-24 — 🍑 Workout calendar: leg and glute exercises share one Glutes & legs icon; the separate leg icon is gone, as the two looked alike.
- 2026-12-23 — ⚙️ Light/dark mode and 🎯 Goals moved from the top bar into Settings.
- 2026-12-22 — 🍘 Food by the piece: foods like crackers in a pack can be logged in pieces as well as grams, worked out from the portion first logged (e.g. 1 pack of 7 pieces, 31 g).
- 2026-12-22 — ⚖️ Food by weight: every food has its numbers per 100 g and is listed once; enter the grams eaten and the calories, protein, carbs and fat are worked out.
- 2026-12-20 — 💰 Income: insurance lines have a type (life, critical illness, hospital, accident, long-term care) and the 🛡️ Insurance list is grouped by it, with a total per group.
- 2026-12-20 — 💰 Income: payslip groups match the real line names (PRD Service Incentive Plan as short-term bonus; overtime, long service award and Bravo tax allowance as Other), and a fixed line can be S$0 to fill in later, e.g. income tax.
- 2026-12-20 — 📅 Income by year: gross pay split into basic pay + allowance, road rewards, short-term bonus, outpatient GP/SP & flex benefit, and other pay listed by name.
- 2026-12-20 — 🏋️ Workout in progress: a finished exercise folds down to one line (tap to open it again); its card no longer repeats last time's sets, feel and notes.
- 2026-12-20 — 📅 Workout calendars: each kind of exercise has its own colour.
- 2026-12-18 — 📅 Habits calendar tabs show just their icons (🍔 💧 💩 🏋️), no words.
- 2026-12-18 — 📅 Workout calendar: the Workouts screen and a new 🏋️ Workouts tab on the Habits calendar show the kinds of exercise done each day as Lilin's drawn icons (upper body, legs, glutes, abs, run, treadmill and more) instead of a tick.
- 2026-12-17 — 📅 Habits calendar tabs: switch between All, 🍔 Calories, 💧 Water and 💩 Toilet to see just that habit's ticks. Water is now a habit too.
- 2026-12-16 — 🎯 Evening out the week now works both ways: eating under your calories raises your goal for the rest of the week, just as going over lowers it.
- 2026-12-16 — 🥤 Drink is its own Quick add: drinks go in the food diary with their calories and count toward water too (also when Claude logs them).
- 2026-12-15 — The app and the Android app now use the Cloudflare address, japan-trip-budget.lohlilin.workers.dev.
- 2026-12-15 — Moved hosting from Netlify to Cloudflare Workers (free plan): R2 storage, cron jobs, a Durable Object for the rest timer, Web Push with Web Crypto, deploys from GitHub Actions and a one-off copy of all the data. The Netlify site is frozen.
- 2026-12-15 — Workouts: average and max heart rate for any workout (strength and circuits too); calories are worked out from heart rate, age, sex and weight (Keytel) when not typed in, in the app and the Claude connector.
- 2026-12-13 — Monthly history: month-end bank balances from statements (setBank) fill in the Bank column for months worked out from the app.
- 2026-12-13 — Income: fixed lines now come in four kinds (expense, insurance, savings, investment plan) with notes; added the 📜 monthly history with the 60/40 check.
- 2026-12-12 — Merged main: added Overview, category home, What's new tours, daily insights, income/invest/budget check, water, workouts, Strava, Telegram + Gemini and the new connector tools to the log.
- 2026-12-12 — Added the feature log (Settings → Feature log, FEATURES.md) covering every feature found in the codebase.
