// The app's feature log: the single source of truth for Settings → Feature log
// (public/settings/feature-log.js) and FEATURES.md (npm run features:md).
// Keep ids stable, sort by category then name, and never put secrets or env var values here.
// See CLAUDE.md for how to keep it up to date.

export const CATEGORIES = [
  "Frontend — Pages & Navigation",
  "Frontend — UI & Interactions",
  "Frontend — State & Client Storage",
  "Authentication & Authorisation",
  "Backend — API & Server Logic",
  "Backend — MCP / Agent Tools",
  "Data & Database",
  "Integrations & Third-party Services",
  "AI / ML",
  "Notifications & Messaging",
  "Security & Privacy",
  "Performance & Offline",
  "Native App (Android)",
  "Accessibility & Localisation",
  "Analytics & Logging",
  "Infrastructure & Deployment",
  "Developer Tooling & Testing",
  "Planned / Partial"
];

export default {
  "app": "Life Kalicc",
  "version": "1.0.0",
  "lastUpdated": "2027-01-02",
  "stack": {
    "framework": "Static HTML + vanilla JavaScript ES modules (no front-end build)",
    "language": "JavaScript (ES modules); Java for the Android wrapper",
    "packageManager": "npm",
    "backend": "Cloudflare Workers (one Worker, server/worker.mjs; Node.js compatibility)",
    "database": "Cloudflare R2 (JSON documents, ETag compare-and-swap)",
    "hosting": "Cloudflare Workers static assets (japan-trip-budget.lohlilin.workers.dev); the old Netlify site is frozen",
    "auth": "None; optional shared passcode and a per-device name",
    "styling": "One hand-written stylesheet (public/style.css) with CSS variables, light and dark",
    "mobile": "Installable PWA + Android WebView app (Gradle, GitHub Actions)",
    "ai": "Anthropic Claude API; Google Gemini API; MCP connector for the Claude app"
  },
  "features": [
    {
      "id": "page-whats-new",
      "name": "✨ What's new",
      "category": "Frontend — Pages & Navigation",
      "description": "/new/: the latest features, newest first, each with a screenshot or a ▶ walkthrough, filter chips per app and Mark all as read. The ✨ button on Home and Overview shows a dot until they've been seen.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/new/index.html",
        "public/new/new.js",
        "public/new/features.js"
      ],
      "addedOn": "2026-11-25"
    },
    {
      "id": "nav-home-button",
      "name": "🏠 Home button on every page",
      "category": "Frontend — Pages & Navigation",
      "description": "Each app's top bar has a 🏠 link back to the home page.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/index.html",
        "public/fitness/index.html",
        "public/settings/index.html"
      ]
    },
    {
      "id": "nav-app-map",
      "name": "App map",
      "category": "Frontend — Pages & Navigation",
      "description": "A tree in Settings of every page and the button that reaches it.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/settings/index.html"
      ],
      "addedOn": "2026-11-10"
    },
    {
      "id": "nav-bottom-bar",
      "name": "Apps bottom bar",
      "category": "Frontend — Pages & Navigation",
      "description": "A bottom navigation bar on the Home and Overview pages linking the apps and Settings, with a ＋ quick-add button in the middle.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/home/index.html",
        "public/overview/index.html",
        "public/style.css"
      ],
      "addedOn": "2026-11-12"
    },
    {
      "id": "page-category",
      "name": "Category pages",
      "category": "Frontend — Pages & Navigation",
      "description": "/category/?c=finances: a category's apps and lists, grouped. Live items open their app; the rest open a page (…&i=item) with an empty preview of how it will look (table, list, checklist, recipe or board).",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/category/index.html",
        "public/category/category.js",
        "public/life.js"
      ],
      "addedOn": "2026-12-09"
    },
    {
      "id": "page-daily",
      "name": "Everyday expenses page",
      "category": "Frontend — Pages & Navigation",
      "description": "/daily/: day-to-day SGD spending with 👤 Personal and 🤝 Shared screens (#personal, #shared) and a bottom bar of views: 🧾 Spending, 💰 Income, 📊 Overview, 📈 Invest and 💳 Cards, plus ⚙️ Settings.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/index.html",
        "public/daily/daily.js"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "page-fitness",
      "name": "Food & weight page",
      "category": "Frontend — Pages & Navigation",
      "description": "/fitness/: a calorie and macro diary per person with 📒 Diary and 📈 Progress tabs (#diary, #progress). The 🎯 Goals dialog opens from Settings.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/index.html",
        "public/fitness/fitness.js",
        "public/fitness/helpers.js"
      ],
      "addedOn": "2026-11-07",
      "notes": "Workouts moved to /workouts/ on 2027-01-02; /fitness/#workouts goes there."
    },
    {
      "id": "page-home",
      "name": "Home page by category",
      "category": "Frontend — Pages & Navigation",
      "description": "/home/: our life by category (Finances, Insurance, Health & fitness, Travels, Big events, Yearly, Personal, Interests) with ✨ daily insights, ＋ quick add, 📅 Upcoming, ⚠️ Needs attention, 📈 Our progress and ⭐ Quick access. Reached from 🏠 on the Overview.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/home/index.html",
        "public/hub.js",
        "public/life.js"
      ],
      "addedOn": "2026-12-09",
      "notes": "Until 2026-12-09 the home page was the day-to-day dashboard, now 📊 Overview."
    },
    {
      "id": "page-insurance",
      "name": "Insurance page",
      "category": "Frontend — Pages & Navigation",
      "description": "/insurance/: Karstin and Lilin's insurance plans, what they cost, when they're due and what they cover.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/insurance/index.html",
        "public/insurance/insurance.js"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "page-japan",
      "name": "Japan trip budget page",
      "category": "Frontend — Pages & Navigation",
      "description": "/japan/: the shared Japan trip budget in ¥ and S$, with a daily table, summary, payments, settle-up and trip settings.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/japan/index.html",
        "public/app.js"
      ],
      "addedOn": "2026-10-26",
      "notes": "Moved from / to /japan/ on 2026-11-07."
    },
    {
      "id": "page-overview",
      "name": "Overview page",
      "category": "Frontend — Pages & Navigation",
      "description": "/overview/: the day-to-day dashboard the app opens on (/ redirects here): today at a glance, ＋ quick add, the Habits calendar and ✨ What's new. 🏠 opens the category home page.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/overview/index.html",
        "public/overview/overview.js",
        "public/_redirects"
      ],
      "addedOn": "2026-12-09",
      "notes": "Was the home page (/) until 2026-12-09."
    },
    {
      "id": "nav-quick-add-deep-links",
      "name": "Quick-add deep links",
      "category": "Frontend — Pages & Navigation",
      "description": "Links like /daily/?add=personal&from=home open an app straight into its add dialog; with from=home the page returns to where it came from when the dialog closes and shows the saved message.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js",
        "public/overview/index.html"
      ],
      "addedOn": "2026-11-07",
      "notes": "Actions: add=personal|shared|income|payment (expenses), food|weight|exercise (fitness), add=1 (toilet)."
    },
    {
      "id": "page-settings",
      "name": "Settings page",
      "category": "Frontend — Pages & Navigation",
      "description": "/settings/: who's using this phone, appearance, a link to your food & fitness goals, feedback, the app map and this feature log.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/settings/index.html",
        "public/settings/settings.js"
      ],
      "addedOn": "2026-11-10"
    },
    {
      "id": "page-toilet",
      "name": "Toilet log page",
      "category": "Frontend — Pages & Navigation",
      "description": "/toilet/: each person's toilet visits by date and time, with the type on the Bristol stool scale. The old /fitness/#toilet link redirects here.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/toilet/index.html",
        "public/toilet/toilet.js"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "page-journal",
      "name": "Trip journal page",
      "category": "Frontend — Pages & Navigation",
      "description": "/journal.html: write-ups of what happened on the trip with lessons learned, linked from the Japan page (📒 Journal).",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/journal.html",
        "public/journal.js"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "page-workouts",
      "name": "Workouts page",
      "category": "Frontend — Pages & Navigation",
      "description": "/workouts/: the workouts module. Choose a plan or log a session, workout calendar, recent workouts, your exercises with best sets, and ⚖️ Your details (weight, sex, year of birth) for calories burned. Works without the food module.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/workouts/workouts.js",
        "public/workouts/index.html"
      ],
      "addedOn": "2027-01-02"
    },
    {
      "id": "ui-quick-add",
      "name": "＋ Quick add pills",
      "category": "Frontend — UI & Interactions",
      "description": "The round ＋ in the bottom bar of Home, Overview and Expenses fans out pill buttons: Expense (with a Shared switch), Food, Food photo (opens Claude), Weight, Exercise, Income, Record a payment and Poop.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/overview/index.html",
        "public/home/index.html",
        "public/daily/index.html"
      ],
      "addedOn": "2026-11-07",
      "notes": "Fan-out pills since 2026-12-10."
    },
    {
      "id": "fitness-strava",
      "name": "⌚ Strava sync",
      "category": "Frontend — UI & Interactions",
      "description": "Each person connects their Strava once under Exercise; workouts from Garmin, Life Fitness etc. are added to the diary automatically (with a 🔔), and Sync now checks the last two weeks. Disconnect removes access.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "server/functions/strava.mjs",
        "server/lib/strava.mjs"
      ],
      "services": [
        "Strava"
      ],
      "envVars": [
        "STRAVA_CLIENT_ID",
        "STRAVA_CLIENT_SECRET"
      ],
      "addedOn": "2026-11-26"
    },
    {
      "id": "ui-tours",
      "name": "▶ Feature walkthroughs",
      "category": "Frontend — UI & Interactions",
      "description": "A tour player opens the real pages and spotlights each button in turn (Play/Pause, Back, Next, speed, Close; Space, ←, →, Esc). Started with ?tour=<id>; steps only open forms and fill examples, nothing is saved.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/tour/tour.js",
        "public/tour/tours.js",
        "public/tour/tour.css"
      ],
      "addedOn": "2026-11-25"
    },
    {
      "id": "ui-daily-insights",
      "name": "✨ Daily insights",
      "category": "Frontend — UI & Interactions",
      "description": "At the top of Home, plain-language notes about yesterday for the phone's person (tab for the other): spending against the usual day and its biggest category, this month's pace, calories against goal with a streak, weight change, water and exercise.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/insights.js",
        "public/home/index.html"
      ],
      "addedOn": "2026-12-10"
    },
    {
      "id": "fitness-workouts",
      "name": "🏋️ Gym workouts",
      "category": "Frontend — UI & Interactions",
      "description": "A gym log per person: name a workout and add exercises with sets of kg × reps (bodyweight allowed); last time's sets in grey with Same as last time while a card is empty, best sets, repeat or edit past workouts (each shows its name and sets; ＋ Details opens the date, minutes, calories and heart rate), a note for machine settings and resistance unloaded, how it felt (Easy/Medium/Hard) and notes. A finished exercise folds down to one line (name, sets and how it felt; the feel buttons stay until one is picked) and opens again with a tap.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/workouts/workouts.js",
        "public/workouts/index.html",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-12-04"
    },
    {
      "id": "fitness-water",
      "name": "💧 Water",
      "category": "Frontend — UI & Interactions",
      "description": "Log drinks against a daily water goal (2,000 ml unless set in Goals) with a bar for the day; save your own one-tap amounts as buttons (up to 12 each) and delete drinks. 🥤 Add a drink (also a Quick add pill) logs coffee, tea, juice… to the food diary with its calories and counts its ml toward water; recent drinks are one tap, and a drink's water can be changed when editing it.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "public/fitness/index.html",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-12-03",
      "notes": "Custom buttons since 2026-12-07. Drinks count as water since 2026-12-16."
    },
    {
      "id": "daily-invest",
      "name": "📈 Investment tracker",
      "category": "Frontend — UI & Interactions",
      "description": "Money put into investments, savings and paying off debt, by kind (stocks & ETFs, robo-advisor, fixed deposit/T-bills/SSB, CPF/SRS, crypto, …), where and whose; it all counts toward the 🌱 long-term goal.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-12-08"
    },
    {
      "id": "fitness-workout-plans",
      "name": "📋 Workout plans to choose from",
      "category": "Frontend — UI & Interactions",
      "description": "Choose one of 8 ready-made plans (Glutes & Legs, Full Body at Home, Abs & Core, Full Body Gym, Push, Pull, Leg Day, Incline Walk & Core) on tiles; the choice is remembered per person on the phone. ▶ Start fills in its exercises, sets and targets as the workout in progress, with your own machine settings from last time.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/workouts/plans.js",
        "public/workouts/workouts.js",
        "public/workouts/index.html"
      ],
      "addedOn": "2026-12-11"
    },
    {
      "id": "daily-add-expense",
      "name": "Add / edit / delete an expense",
      "category": "Frontend — UI & Interactions",
      "description": "Dialog with category buttons, an amount that accepts forms like \"$12.5\" or \"S$ 12\", date, note and Paid with. Tapping an expense edits or deletes it. The last category used is preselected.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "fitness-add-food",
      "name": "Add food",
      "category": "Frontend — UI & Interactions",
      "description": "🕒 Recent, 📖 Recipes and ✏️ Manual tabs. Every food is kept per 100 g (or 100 ml): tap it, enter the grams eaten (or the pieces, for crackers in a pack and other foods eaten by the piece) and its calories, protein, carbs and fat are worked out; ＋ logs the same amount as last time. Manual takes numbers per 100 g or for the amount eaten. It logs to the meal that fits the time of day and the dialog stays open.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/fitness.js",
        "public/fitness/index.html",
        "public/fitness/per100.js"
      ],
      "addedOn": "2026-11-07",
      "notes": "One-tap logging without a Log food button since 2026-11-10; amounts worked out per 100 g since 2026-12-22 (public/fitness/per100.js). Foods logged without a weight go by portion until one is entered. By the piece since 2026-12-22: a piece's weight (pieceG) comes from the amount first logged, e.g. \"1 pack (7 pieces)\" of 31 g, or from the pieces counted in that portion once."
    },
    {
      "id": "daily-borrowed-card",
      "name": "Borrowed-card debts",
      "category": "Frontend — UI & Interactions",
      "description": "Paying a personal expense with the other person's card means owing them the whole amount; on a shared expense the card's owner counts as the payer.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/calc.js",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "daily-budget-check",
      "name": "Budget check",
      "category": "Frontend — UI & Interactions",
      "description": "On Overview (Personal), a table comparing each budget group with its share of the month's income: non-negotiables 55%, surplus 5%, debt or investment 10%, short-term 15% and long-term 15%. Categories are assigned to groups in Settings; take-home pay is used when no salary is recorded.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/calc.js",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-12-08"
    },
    {
      "id": "fitness-calorie-overview",
      "name": "Calorie overview",
      "category": "Frontend — UI & Interactions",
      "description": "📈 Progress by Day, Week or Month: food, exercise, net, goal on logged days, over/under and average a day; a day splits by meal, a week by day and a month by week, with ‹ › to go back.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/fitness.js"
      ],
      "addedOn": "2026-11-23"
    },
    {
      "id": "daily-card-art",
      "name": "Card pictures",
      "category": "Frontend — UI & Interactions",
      "description": "A picture of each card's front, cropped card-shaped and compressed to a small JPEG on the phone, shown on the 💳 Cards tiles.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "server/functions/card-art.mjs"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "daily-cards",
      "name": "Cards and accounts",
      "category": "Frontend — UI & Interactions",
      "description": "Each card or bank account has an owner, emoji and the categories it's for. Adding an expense picks the card for that category (your own first). A card with expenses can't be removed or given to someone else.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-06",
      "notes": "Accounts (kind \"account\") added 2026-11-10."
    },
    {
      "id": "insurance-cover-check",
      "name": "Cover check",
      "category": "Frontend — UI & Interactions",
      "description": "For each person, whether they have hospitalisation, critical illness, life, personal accident and disability cover.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/insurance/insurance.js"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "daily-table",
      "name": "Daily spending table",
      "category": "Frontend — UI & Interactions",
      "description": "One row per calendar day with today on top, a week at a time; scrolls back to the first expense, 📅 Go to date and ⬆ Today, a sticky footer with the last 7 days' total and average, and tap-to-expand expenses under an amount.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "fitness-ingredients",
      "name": "Dish ingredient breakdown",
      "category": "Frontend — UI & Interactions",
      "description": "Foods logged by Claude (💬) show each ingredient's estimated grams and nutrition with a link to its source.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/fitness.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "fitness-edit-food",
      "name": "Edit, move or delete a logged food",
      "category": "Frontend — UI & Interactions",
      "description": "Tap a food to change its weight (the rest is worked out per 100 g) or its numbers, move it to another meal or delete it.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "workout-moves",
      "name": "Exercise animations",
      "category": "Frontend — UI & Interactions",
      "description": "An animated person in the focus view's ring shows how to do the exercise, with the working limbs in green and a short instruction for each phase; tap to pause. Holds stay in position while the hold timer runs, and rests keep the big countdown. Tapping an exercise in a plan or under Your exercises shows it too. Covers every exercise in the ready-made plans, recognised by name; others show no animation. Starts paused when the phone is set to reduce motion.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/workouts/moves.js",
        "public/workouts/workouts.js",
        "public/workouts/index.html"
      ],
      "addedOn": "2027-01-02"
    },
    {
      "id": "fitness-exercise",
      "name": "Exercise logging",
      "category": "Frontend — UI & Interactions",
      "description": "Pick an activity and minutes; calories burned are estimated from MET values and the latest weight, or typed in. Tap an exercise to edit it.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07",
      "notes": "Editing (updateExercise) added 2026-11-26."
    },
    {
      "id": "daily-export",
      "name": "Expenses CSV and JSON export",
      "category": "Frontend — UI & Interactions",
      "description": "Downloads every expense as CSV, or the whole document as JSON.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "daily-settings",
      "name": "Expenses settings",
      "category": "Frontend — UI & Interactions",
      "description": "Rename people (their expenses, cards and payments follow), add/edit/remove categories (not while in use), edit Which card for what, and download data.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "daily-summary-chart",
      "name": "Expenses summary chart",
      "category": "Frontend — UI & Interactions",
      "description": "📊 Summary with an SVG donut by category and category rows.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "fitness-favourites",
      "name": "Favourite and recent foods",
      "category": "Frontend — UI & Interactions",
      "description": "Per-person favourites shown first when adding food, ordered by how often they're logged, then foods either person logged before (shared, marked with whose they were), each food once whatever the amount. A favourite is a copy, so it stays when the original log is deleted. 🗑 takes a food off the recent list (shared, not the diary) until it is logged again.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-10",
      "notes": "Most-logged-first since 2026-11-15; recent foods shared between both people since 2026-12-09; 🗑 to remove repeats from the recent list since 2026-12-21."
    },
    {
      "id": "settings-feature-log",
      "name": "Feature log",
      "category": "Frontend — UI & Interactions",
      "description": "This list: every feature of the app by category, with search, status and layer filters, technical details and a changelog, read from one data file.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/data/features.js",
        "public/settings/feature-log.js",
        "public/settings/index.html"
      ],
      "addedOn": "2026-12-12"
    },
    {
      "id": "settings-feedback",
      "name": "Feedback form",
      "category": "Frontend — UI & Interactions",
      "description": "💬 Send a problem, idea or other note for a part of the app; the list shows everything sent with a status (open, planned, done, won't do) that can be changed, and any reply.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/settings/settings.js",
        "public/settings/index.html",
        "server/functions/feedback.mjs"
      ],
      "addedOn": "2026-11-12"
    },
    {
      "id": "settings-feedback-screenshots",
      "name": "Feedback screenshots with highlighting",
      "category": "Frontend — UI & Interactions",
      "description": "Attach up to 4 screenshots and circle (pen) or box the problem on a canvas with undo; images are scaled and JPEG-compressed on the phone before upload.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/settings/settings.js",
        "server/functions/feedback-photo.mjs"
      ],
      "addedOn": "2026-11-14"
    },
    {
      "id": "fitness-calendar",
      "name": "Food calendar and streak",
      "category": "Frontend — UI & Interactions",
      "description": "A month calendar ticking days that stayed within the calorie goal, plus the streak of days within goal; tap a day to open it.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/fitness.js"
      ],
      "addedOn": "2026-11-10"
    },
    {
      "id": "fitness-diary",
      "name": "Food diary",
      "category": "Frontend — UI & Interactions",
      "description": "Each day in four meals plus exercise and weight, with Goal − Food + Exercise = Remaining and protein, carbs, fat and fibre against goals (fibre: 25 g a day unless set in Goals). Switch between Karstin's and Lilin's diary.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/fitness.js",
        "public/fitness/index.html"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "ui-keyboard-fit",
      "name": "Forms fit above the phone keyboard",
      "category": "Frontend — UI & Interactions",
      "description": "The viewport resizes for the on-screen keyboard (interactive-widget=resizes-content) and a focused field inside a dialog is scrolled into view.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/theme.js",
        "public/settings/index.html"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "fitness-goals",
      "name": "Goals",
      "category": "Frontend — UI & Interactions",
      "description": "🎯 Sex, birth year, height, goal weight, weekly goal (±1 kg), activity level or a custom calorie goal, macro split, and switches for adding exercise back, making up for going over, and over-calorie alerts.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "public/fitness/index.html",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "ui-home-calendar",
      "name": "Habits calendar",
      "category": "Frontend — UI & Interactions",
      "description": "📅 On the Overview, a week or month of habits for Karstin or Lilin. The All tab is a check-in sheet that fits one screen: a row per habit with a coloured square for each day it was kept, ✓ at the bottom when every habit was kept (calories within goal, a poop logged and, for anyone who logs water, the water goal reached), ✕ when none was, and a PERFECT badge for a full week (a month is two blocks, 1–16 and 17 on). Tabs (All · 🍔 · 💧 · 💩 · 🏋️, icons only, named for screen readers) show one habit's ticks on its own with its totals (Workouts shows the kinds of exercise done each day instead of a tick, with workout and rest days); monthly/weekly progress per habit, and tap a day for what was eaten, drunk, logged and spent.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/overview/overview.js",
        "public/overview/index.html",
        "public/icons/cal-tick.png"
      ],
      "addedOn": "2026-11-16",
      "notes": "Became the Habits calendar on 2026-11-25. Habit tabs and water since 2026-12-17; Workouts tab since 2026-12-18. All tab became a check-in sheet on 2027-01-01."
    },
    {
      "id": "ui-home-hub-panels",
      "name": "Home: upcoming, needs attention, progress and quick access",
      "category": "Frontend — UI & Interactions",
      "description": "📅 Upcoming (insurance payments due in 90 days), ⚠️ Needs attention (insurance due within 14 days or overdue, and who owes whom), 📈 Our progress and ⭐ Quick access shortcuts.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/hub.js",
        "public/home/index.html"
      ],
      "addedOn": "2026-12-09"
    },
    {
      "id": "daily-income",
      "name": "Income",
      "category": "Frontend — UI & Interactions",
      "description": "💰 Income entries (transfer, winnings, salary, gift, refund, other) with who it came from and which account it landed in. An Expense / Income switch sits at the top of the add form.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-12"
    },
    {
      "id": "daily-income-year",
      "name": "Income by year and payslips",
      "category": "Frontend — UI & Interactions",
      "description": "📅 The year's take-home and gross pay, split by payslip line into basic pay + allowance, road rewards, short-term bonus and outpatient GP, SP & flex benefit (anything else is listed by name as Other), your and your employer's CPF and overtime with a row per month; pay can carry payslip details (earnings, deductions, CPF), shown when it's tapped.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-12-09",
      "notes": "Payslip details are added by Claude through addIncome/updateIncome."
    },
    {
      "id": "daily-income-month",
      "name": "Income, fixed expenses and surplus",
      "category": "Frontend — UI & Interactions",
      "description": "💰 Income view: each person's income for the month and their fixed lines in four kinds — 🏠 expenses, 🛡️ insurance (grouped by what it covers: life, critical illness, hospital, accident, long-term care), 🐷 savings and 📈 investment plans (monthly or one-off, with an optional note such as when a yearly premium is paid) — with a surplus calculator: income − fixed − insurance − savings − plans − investments − everyday spending. Investment plans also count in 📈 Invest and the long-term goal.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-15"
    },
    {
      "id": "insurance-plans",
      "name": "Insurance plans",
      "category": "Frontend — UI & Interactions",
      "description": "Add and edit plans: type, status, insurer, policy no., whose (or Joint), monthly/yearly cost (each fills in the other), frequency, paid with (including cards from Everyday expenses), payment term, cover until, sum assured, what it covers, agent and a link. Filter by person.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/insurance/insurance.js",
        "public/insurance/index.html",
        "server/functions/insurance.mjs"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "journal-entries",
      "name": "Journal entries",
      "category": "Frontend — UI & Interactions",
      "description": "Entries with date, topic, title and a write-up of any length (long ones collapse), grouped by trip day. Deleting takes two clicks.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/journal.js",
        "public/journal.html",
        "server/functions/journal.mjs"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "journal-export",
      "name": "Journal Markdown export and print",
      "category": "Frontend — UI & Interactions",
      "description": "Export Markdown downloads the lessons and whole journal as one file; Print prints every write-up in full (Android print dialog inside the app).",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/journal.js"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "journal-search",
      "name": "Journal search and topic filter",
      "category": "Frontend — UI & Interactions",
      "description": "Filter entries by text or topic.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/journal.js",
        "public/journal.html"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "journal-lessons",
      "name": "Lessons learned",
      "category": "Frontend — UI & Interactions",
      "description": "Lessons on an entry marked ⚠️ Avoid, 💡 Tip or ✅ Do again; Lessons to remember collects them all, filterable and linked to their entry.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/journal.js",
        "server/functions/journal.mjs"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "ui-theme",
      "name": "Light / dark / auto theme",
      "category": "Frontend — UI & Interactions",
      "description": "Per-device Auto, Light or Dark mode, applied in <head> so pages never flash the wrong colours. Picked in Settings → Appearance; the browser theme-color follows, and other open tabs update via the storage event.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/theme.js",
        "public/style.css",
        "public/settings/settings.js"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "ui-sync-indicator",
      "name": "Live / saving / offline indicator",
      "category": "Frontend — UI & Interactions",
      "description": "A badge showing Live, Saving…, Reconnecting…, Offline or Not saved for the synced document.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "fitness-workout-live",
      "name": "Live workout and timers",
      "category": "Frontend — UI & Interactions",
      "description": "A workout timer, ✓ per set, a rest timer with recommended rest (longer for heavy compound sets), a ▶ hold timer for planks, and 🔁 circuit mode (a set of each exercise per round). ▶ Start workout (or ▶ Start on a plan) opens a full-screen focus view: one exercise at a time with its sets or rounds as a ring (the countdown while resting or holding), what's next, last time and best set, − / + for reps and weight, a nudge up or down from how it felt last time, undo and skip; ☰ goes back to the whole list.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/workouts/workouts.js",
        "public/workouts/index.html"
      ],
      "addedOn": "2026-12-07",
      "notes": "Recommended rest 2026-12-09; hold timer and circuit 2026-12-10. The full-screen focus view replaced the One at a time list on 2027-01-01."
    },
    {
      "id": "insurance-mark-paid",
      "name": "Mark a premium paid",
      "category": "Frontend — UI & Interactions",
      "description": "Moves the plan's next payment date on by its frequency and keeps the last 60 payments.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/insurance/insurance.js",
        "server/functions/insurance.mjs"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "settings-modules",
      "name": "Modules list",
      "category": "Frontend — UI & Interactions",
      "description": "🧩 In Settings, every module with what it does and whether this installation includes it. Opening a page of a missing module lands here.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/settings/index.html",
        "public/settings/settings.js",
        "public/modules-client.js"
      ],
      "addedOn": "2027-01-02"
    },
    {
      "id": "daily-months",
      "name": "Month by month",
      "category": "Frontend — UI & Interactions",
      "description": "📅 Months lists every month's total, average per day, count and ▲▼ against the monthly average; tapping one opens it.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "daily-history",
      "name": "Monthly history and 60/40 check",
      "category": "Frontend — UI & Interactions",
      "description": "📜 On 💰 Income: a table per year of each month's take-home income, fixed expenses and insurance, everyday spending, saved and invested, surplus and bank balance, with a check against the targets (spend at most 60% of income, save or invest at least 40%) and a summary of the last 12 months. Months before the app come from our spreadsheet; later ones are worked out from the app.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-12-13",
      "notes": "Spreadsheet months are stored in the daily doc's history (importHistory) and month-end bank balances from statements in balances (setBank); savings and investment plan premiums the spreadsheet kept in Fixed are stored as plans and counted as saved."
    },
    {
      "id": "workout-muscles",
      "name": "Muscles worked figure",
      "category": "Frontend — UI & Interactions",
      "description": "A mini front/back body beside each exercise (plans, recent workouts, your exercises, the workout form, the focus view and an exercise's history) with its main muscles bright and helping muscles pale, worked out from the exercise's name. Names it does not recognise show no figure.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/workouts/muscles.js",
        "public/workouts/workouts.js",
        "public/workouts/index.html"
      ],
      "addedOn": "2027-01-02"
    },
    {
      "id": "ui-no-zoom",
      "name": "No pinch zoom",
      "category": "Frontend — UI & Interactions",
      "description": "Pinch and gesture zoom are blocked (user-scalable=no plus gesture/touchmove handlers for iPhone Safari) so the app feels native.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/theme.js"
      ],
      "addedOn": "2026-11-12",
      "notes": "Trade-off: people who rely on zoom can't use it."
    },
    {
      "id": "daily-overview",
      "name": "Overview cards and month browsing",
      "category": "Frontend — UI & Interactions",
      "description": "Spent this month, average per day, top category and change from last month, with ‹ › to browse months.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "daily-fold-panels",
      "name": "Overview fold-outs",
      "category": "Frontend — UI & Interactions",
      "description": "Summary, Payments, Months and Recent changes open one at a time from a row of buttons; the last one opened is remembered.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "insurance-due",
      "name": "Payments due",
      "category": "Frontend — UI & Interactions",
      "description": "A next-payment card and a list of payments due in the next 30 days or overdue, highlighted within 7 days.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/insurance/insurance.js"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "ui-print",
      "name": "Print styles",
      "category": "Frontend — UI & Interactions",
      "description": "A print stylesheet hides controls when printing (used by the journal's Print).",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/style.css"
      ]
    },
    {
      "id": "fitness-progress",
      "name": "Progress",
      "category": "Frontend — UI & Interactions",
      "description": "📈 Current and goal weight with an estimated date, the daily goal, last 7 days' average, an SVG weight chart with a goal line (1 mo / 3 mo / 1 yr), calories for the last 14 days against the goal, average macros on logged days and every weigh-in.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/fitness.js",
        "public/fitness/index.html"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "fitness-saved-foods",
      "name": "Saved foods and recipes",
      "category": "Frontend — UI & Interactions",
      "description": "A shared library of foods and home recipes with nutrition per portion and the full recipe text, added to a diary in one tap.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "daily-settle-up",
      "name": "Settle up and record a payment",
      "category": "Frontend — UI & Interactions",
      "description": "Shows who owes whom across shared expenses, borrowed cards and payments, as the fewest transfers, on both screens and the home page. 💸 Record a payment logs money paid back.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/calc.js",
        "public/daily/daily.js",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "daily-shared-split",
      "name": "Shared expenses and splits",
      "category": "Frontend — UI & Interactions",
      "description": "Shared expenses record who paid and split equally or by custom percentages; shares are normalised on the server.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "daily-spending-view",
      "name": "Spending view",
      "category": "Frontend — UI & Interactions",
      "description": "The month's total with today and the average per day, a 6-month bar chart that pages back with ‹ ›, a chip for every month with spending, average-per-month pills, and every expense grouped by day.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js",
        "public/daily/index.html"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "ui-toast",
      "name": "Toast messages",
      "category": "Frontend — UI & Interactions",
      "description": "A short status message after each action (saved, errors), announced to screen readers.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js",
        "public/style.css"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "ui-home-glance",
      "name": "Today at a glance",
      "category": "Frontend — UI & Interactions",
      "description": "Overview cards per person: calories left with a progress meter, and spending this month and today with who owes whom. Each card opens its app; the phone's own person is listed first.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/overview/overview.js",
        "public/overview/index.html"
      ],
      "addedOn": "2026-11-14",
      "notes": "The toilet card was dropped on 2026-11-25."
    },
    {
      "id": "toilet-log",
      "name": "Toilet log",
      "category": "Frontend — UI & Interactions",
      "description": "Log a poop with date, time, Bristol type (with a small drawing of each type) and a note; list and delete per person.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/toilet/toilet.js",
        "public/toilet/index.html",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "journal-transcript-upload",
      "name": "Transcript upload",
      "category": "Frontend — UI & Interactions",
      "description": "📄 Upload a transcript as .txt, .srt, .docx (unzipped in the browser) or .pdf; Claude drafts the entry for checking before saving.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/journal.js",
        "server/functions/categorize.mjs"
      ],
      "services": [
        "Anthropic Claude API"
      ],
      "envVars": [
        "ANTHROPIC_API_KEY"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "fitness-workout-cardio",
      "name": "Treadmill / cardio entries",
      "category": "Frontend — UI & Interactions",
      "description": "A cardio exercise records minutes, distance, speed, incline, heart rate and kcal instead of sets; calories count toward the workout.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/workouts/workouts.js",
        "public/workouts/index.html",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-12-07"
    },
    {
      "id": "japan-settings",
      "name": "Trip settings",
      "category": "Frontend — UI & Interactions",
      "description": "Trip name, dates, budget in S$, live or manual exchange rate, categories (add, rename, reorder, remove) and cards (owner, limit, shared limit, billed amount).",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "public/japan/index.html",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-add-expense",
      "name": "Trip: add and edit expenses",
      "category": "Frontend — UI & Interactions",
      "description": "Enter a price in ¥ or S$ with the other currency shown as you type, a date and category (new expenses start on Food); ✏️ edits an expense. On phones it's a round ＋ button.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "public/japan/index.html",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-card-limits",
      "name": "Trip: card limit warnings and shared limits",
      "category": "Frontend — UI & Interactions",
      "description": "Shows how much of a card's limit an expense uses, warns at 80% (dialog and banner) and needs a second click to go over. Cards can share one limit (the lower of the two).",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-cards-billed",
      "name": "Trip: cards & Suica vs bank bill",
      "category": "Frontend — UI & Interactions",
      "description": "Compares each card's recorded spending (including Suica top-ups) with the amount the bank billed, and lists each Suica's top-ups and spending.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "japan-cash-pool",
      "name": "Trip: cash pool and settle up",
      "category": "Frontend — UI & Interactions",
      "description": "Records who put cash into the pool and who holds it, shares cash spending by pool share and card spending evenly, counts Suica top-ups, takes the cash counted at the end, and lists the transfers that settle up. After the trip the Budget card becomes Settle up.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "japan-daily-table",
      "name": "Trip: daily table",
      "category": "Frontend — UI & Interactions",
      "description": "One row per trip day and one column per category. Click an amount to see (and delete) the expenses behind it, a day total for the whole day, or an empty cell to add one there.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/app.js",
        "public/japan/index.html"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-export-csv",
      "name": "Trip: export CSV",
      "category": "Frontend — UI & Interactions",
      "description": "Downloads every trip expense (date, category, note, ¥, S$, who added it, how it was paid).",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/app.js"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-fold-panels",
      "name": "Trip: fold-out panels",
      "category": "Frontend — UI & Interactions",
      "description": "Summary, Payments, Settle up and Recent changes open one at a time; the last one is remembered and ⚠️ shows when a card is near its limit.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/app.js",
        "public/japan/index.html"
      ],
      "addedOn": "2026-10-27"
    },
    {
      "id": "japan-paid-with",
      "name": "Trip: paid with cash, card or Suica",
      "category": "Frontend — UI & Interactions",
      "description": "Each expense records 💵 cash (and whose), 💳 which card, or 🚃 Suica. The last payment method is remembered.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-summary",
      "name": "Trip: spending summary",
      "category": "Frontend — UI & Interactions",
      "description": "A big S$ total, an SVG donut by category, category rows with S$, ¥, share and average per day, per-day bars, budget left with a daily allowance, and the biggest day.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/app.js"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-suica",
      "name": "Trip: Suica fares for everyone",
      "category": "Frontend — UI & Interactions",
      "description": "One fare entered once is saved on each ticked person's Suica as linked expenses; Suica fares count by how each Suica was topped up.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-10-31"
    },
    {
      "id": "fitness-weight",
      "name": "Weigh-ins",
      "category": "Frontend — UI & Interactions",
      "description": "Log weight in kg, one per person per day (a new one replaces that day's).",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "daily-card-guide",
      "name": "Which card for what",
      "category": "Frontend — UI & Interactions",
      "description": "A table of the card each person usually uses for dining, flights, transport, overseas, online and big-ticket spending, with your column highlighted; editable in Settings.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "settings-who",
      "name": "Who's using this phone",
      "category": "Frontend — UI & Interactions",
      "description": "Settings picker that sets which person this device saves things under.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/settings/settings.js",
        "public/settings/index.html"
      ],
      "addedOn": "2026-11-10"
    },
    {
      "id": "fitness-workout-calendar",
      "name": "Workout calendar",
      "category": "Frontend — UI & Interactions",
      "description": "📅 On the Workouts page, a month calendar where each day shows the kinds of exercise done instead of a tick, as drawn icons (public/icons/workout/: upper body, glutes & legs, abs & core, run, walk / treadmill, cycling, rowing, swim, yoga, racket sports, ball games, climbing), worked out from each exercise's name and cardio speed, each kind in its own colour; diary exercise that isn't a workout (e.g. from Strava) counts too. Tap a day for its workouts.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/workouts/workouts.js",
        "public/workouts/index.html",
        "public/calc.js",
        "public/icons/workout/upper.png"
      ],
      "addedOn": "2026-12-18"
    },
    {
      "id": "fitness-workout-heart-rate",
      "name": "Workout heart rate calories",
      "category": "Frontend — UI & Interactions",
      "description": "Any workout (strength and circuits too) records the watch's average and max heart rate; calories are then worked out from heart rate, age, sex and weight (Keytel formula) instead of a flat MET estimate, in the app and through the Claude connector.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/workouts/workouts.js",
        "public/workouts/index.html",
        "public/calc.js",
        "server/functions/fitness.mjs",
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-12-15"
    },
    {
      "id": "fitness-workout-draft-sync",
      "name": "Workout in progress synced",
      "category": "Frontend — UI & Interactions",
      "description": "The workout in progress is kept on the phone and synced through the server (newest wins), so it carries on on another device; these saves skip backups and 🔔.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/workouts/workouts.js",
        "public/workouts/index.html",
        "server/functions/fitness.mjs",
        "server/lib/shared-doc.mjs"
      ],
      "addedOn": "2026-12-10"
    },
    {
      "id": "state-rate-cache",
      "name": "Cached exchange rate",
      "category": "Frontend — State & Client Storage",
      "description": "The last live ¥/S$ rate is kept on the device for a quick start before /api/rate answers.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/app.js"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "state-card-art-cache",
      "name": "Card picture cache",
      "category": "Frontend — State & Client Storage",
      "description": "Card pictures load once and reload only when a card's picture version (card.art) changes.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "state-journal-draft",
      "name": "Journal draft kept on device",
      "category": "Frontend — State & Client Storage",
      "description": "An unsaved new journal entry is saved to localStorage as you type, so a long draft survives closing the dialog.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/journal.js"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "state-live-sync",
      "name": "Live-synced documents",
      "category": "Frontend — State & Client Storage",
      "description": "createSync polls the API every 3 s (20 s when hidden) with ?v=<version>, ignores stale responses, reloads the page when the server's schema is newer, and polls again on focus and when back online.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "state-remembered-prefs",
      "name": "Remembered choices per device",
      "category": "Frontend — State & Client Storage",
      "description": "localStorage keeps the open fold-out, person filters, the last category and payment method, the Add food tab, whose diary/plans are shown and when notifications were last read.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js",
        "public/daily/daily.js",
        "public/fitness/fitness.js",
        "public/insurance/insurance.js",
        "public/app.js"
      ],
      "addedOn": "2026-10-27"
    },
    {
      "id": "state-home-toast",
      "name": "Saved message carried back",
      "category": "Frontend — State & Client Storage",
      "description": "After a quick add, the confirmation is passed back to the page it came from through sessionStorage and shown there.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js",
        "public/overview/overview.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "auth-mcp-secret-url",
      "name": "Connector secret URL",
      "category": "Authentication & Authorisation",
      "description": "The MCP connector only answers at /mcp/<FITNESS_MCP_KEY>; the key must be at least 16 characters, is compared in constant time, and any other path returns 404.",
      "audience": "admin",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "envVars": [
        "FITNESS_MCP_KEY"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "auth-passcode",
      "name": "Optional shared passcode",
      "category": "Authentication & Authorisation",
      "description": "When TRIP_PASSCODE is set, every API call must carry it in the x-trip-code header; a 401 opens a passcode dialog and the code is remembered on the device.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/lib/shared-doc.mjs",
        "public/common.js"
      ],
      "envVars": [
        "TRIP_PASSCODE"
      ],
      "addedOn": "2026-10-24",
      "notes": "Off by default: without it, anyone with the URL can view and edit."
    },
    {
      "id": "auth-device-identity",
      "name": "Who's this? device identity",
      "category": "Authentication & Authorisation",
      "description": "Each device picks a person (button per person or a typed name, matched loosely, e.g. \"Karstin Bok\" → Karstin); every change is signed with that name in `by`.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/common.js",
        "server/lib/shared-doc.mjs"
      ],
      "addedOn": "2026-10-24",
      "notes": "Self-declared, not authentication. Person buttons since 2026-11-10."
    },
    {
      "id": "api-backups",
      "name": "/api/backups",
      "category": "Backend — API & Server Logic",
      "description": "Lists a document's backups (newest 100), downloads one as a JSON file, backs up everything now, or restores a backup as the live document.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/backups.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "api-card-art",
      "name": "/api/card-art",
      "category": "Backend — API & Server Logic",
      "description": "Gets all card pictures, or sets/removes one card's picture (data URL up to ~150 KB, at most 60 cards).",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/card-art.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "api-categorize",
      "name": "/api/categorize",
      "category": "Backend — API & Server Logic",
      "description": "Turns a transcript (text or base64 PDF up to ~6 MB) into a journal entry draft with Claude; nothing is saved.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/categorize.mjs"
      ],
      "services": [
        "Anthropic Claude API"
      ],
      "envVars": [
        "ANTHROPIC_API_KEY",
        "CLAUDE_MODEL"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "api-daily",
      "name": "/api/daily",
      "category": "Backend — API & Server Logic",
      "description": "Everyday expenses operations: add/update/deleteItem, add/update/deleteIncome, add/update/deleteInvestment, add/update/stop/deleteBudget, setBudgetIncome, add/deleteSettlement, add/edit/removeCard, updateCardGuide, updateSettings, add/edit/removeCategory, importItems, undoImport.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/daily.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "api-feedback",
      "name": "/api/feedback",
      "category": "Backend — API & Server Logic",
      "description": "Feedback operations: addFeedback, updateFeedback (status, reply), deleteFeedback.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/feedback.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-11-12"
    },
    {
      "id": "api-feedback-photo",
      "name": "/api/feedback-photo",
      "category": "Backend — API & Server Logic",
      "description": "Stores a feedback screenshot (data URL up to ~500 KB) under a random id and returns it by id.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/feedback-photo.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-11-14"
    },
    {
      "id": "api-fireflies-sync",
      "name": "/api/fireflies-sync (Check Fireflies)",
      "category": "Backend — API & Server Logic",
      "description": "📼 Check Fireflies on the journal starts a background import of every trip recording not yet in the journal.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/functions/fireflies-sync.mjs",
        "public/journal.js"
      ],
      "services": [
        "Fireflies"
      ],
      "envVars": [
        "FIREFLIES_API_KEY",
        "ANTHROPIC_API_KEY"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "api-fireflies-webhook",
      "name": "/api/fireflies-webhook",
      "category": "Backend — API & Server Logic",
      "description": "Receives Fireflies' meeting.transcribed webhook (V1 and V2 formats), checks the signature and queues the recording for the background import.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/fireflies-webhook.mjs"
      ],
      "services": [
        "Fireflies"
      ],
      "envVars": [
        "FIREFLIES_API_KEY",
        "FIREFLIES_WEBHOOK_SECRET"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "api-fitness",
      "name": "/api/fitness",
      "category": "Backend — API & Server Logic",
      "description": "Food & fitness operations: add/update/deleteFood, add/deleteWeight, add/update/deleteExercise, saveWorkout, saveWorkoutDraft (quiet: no backup or 🔔), deleteWorkout, add/deleteWater, add/removeWaterCup, add/deleteBowel, add/removeFavourite, save/deleteLibraryFood, saveProfile.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/fitness.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "api-insights",
      "name": "/api/insights and the daily build",
      "category": "Backend — API & Server Logic",
      "description": "Builds the day's insights from the expenses and fitness documents; a cron job runs at 7 AM Singapore time (23:00 UTC) and the API builds them on the spot if the stored ones are older.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/insights.mjs",
        "server/worker.mjs",
        "server/lib/insights.mjs"
      ],
      "services": [
        "Cloudflare Cron Triggers",
        "Cloudflare R2"
      ],
      "addedOn": "2026-12-10"
    },
    {
      "id": "api-insurance",
      "name": "/api/insurance",
      "category": "Backend — API & Server Logic",
      "description": "Insurance operations: savePlan, deletePlan, markPaid.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/insurance.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "api-journal",
      "name": "/api/journal",
      "category": "Backend — API & Server Logic",
      "description": "Journal operations: addEntry, updateEntry (refused with 409 if someone else changed the entry first), deleteEntry.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/journal.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "api-notifications",
      "name": "/api/notifications",
      "category": "Backend — API & Server Logic",
      "description": "GET returns the notification feed, the people and the VAPID public key; POST subscribes or unsubscribes a device for push.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/notifications.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "api-rate",
      "name": "/api/rate live exchange rate",
      "category": "Backend — API & Server Logic",
      "description": "Returns ¥ per S$1 from Coinbase, falling back to the ECB rate (frankfurter.dev) then open.er-api.com, cached 5 minutes in Blobs so everyone sees the same rate; the last known rate if all fail.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/rate.mjs"
      ],
      "services": [
        "Coinbase",
        "Frankfurter (ECB)",
        "open.er-api.com",
        "Cloudflare R2"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "api-rest-timer",
      "name": "/api/rest-timer",
      "category": "Backend — API & Server Logic",
      "description": "Schedules or cancels a push 10 seconds before a workout rest ends, for when the page is in the background; a Durable Object alarm wakes at that time and sends it only if it's still the latest alert.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/rest-timer.mjs",
        "server/lib/rest-timer-alarm.mjs"
      ],
      "services": [
        "Cloudflare Durable Objects",
        "Web Push (VAPID)"
      ],
      "addedOn": "2026-12-07"
    },
    {
      "id": "api-strava",
      "name": "/api/strava/*",
      "category": "Backend — API & Server Logic",
      "description": "connect (OAuth URL), callback, sync, disconnect and webhook (subscription check and activity create/update/delete events). Tokens are refreshed and kept in a private Blobs store; the webhook subscription is made on first connect.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/strava.mjs",
        "server/lib/strava.mjs"
      ],
      "services": [
        "Strava",
        "Cloudflare R2"
      ],
      "envVars": [
        "STRAVA_CLIENT_ID",
        "STRAVA_CLIENT_SECRET"
      ],
      "addedOn": "2026-11-26"
    },
    {
      "id": "api-trip",
      "name": "/api/trip",
      "category": "Backend — API & Server Logic",
      "description": "Japan trip document operations: addItem/addToCell, updateItem, deleteItem, addCard/editCard/removeCard, updateSettle, updateTrip, add/edit/remove/moveCategory.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/trip.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "logic-calorie-targets",
      "name": "Calorie and macro targets",
      "category": "Backend — API & Server Logic",
      "description": "Mifflin-St Jeor BMR × activity plus the weekly goal (7,700 kcal per kg), never below 1,200 kcal (women) or 1,500 (men), or the person's own goal (2,000 if unset); macros as a % split.",
      "audience": "internal",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/calc.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "api-backup-daily",
      "name": "Daily scheduled backup",
      "category": "Backend — API & Server Logic",
      "description": "A daily cron job (2 AM Singapore time) snapshots every document, so there's a copy even on days without changes.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/worker.mjs",
        "server/lib/backups.mjs"
      ],
      "services": [
        "Cloudflare Cron Triggers"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "api-daily-import",
      "name": "Expense import and undo",
      "category": "Backend — API & Server Logic",
      "description": "importItems adds a batch of personal expenses from another app's export (e.g. Spendee) with a stable key per row so nothing is added twice; undoImport removes a whole batch. Big imports can be sent in parts.",
      "audience": "developer",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/daily.mjs"
      ],
      "addedOn": "2026-11-07",
      "notes": "API only (used by Claude); no button in the app."
    },
    {
      "id": "api-fireflies-import",
      "name": "Fireflies import list",
      "category": "Backend — API & Server Logic",
      "description": "Recordings to import wait on a list: the webhook and Check Fireflies add to it and start straight away, and a cron job every 10 minutes works through the rest, retrying ones whose text isn't ready yet (after 1, 3, 10, 30 and 120 min).",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/fireflies.mjs",
        "server/worker.mjs"
      ],
      "services": [
        "Cloudflare Cron Triggers",
        "Fireflies"
      ],
      "envVars": [
        "FIREFLIES_API_KEY"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "modules",
      "name": "Modules",
      "category": "Backend — API & Server Logic",
      "description": "The app is split into modules (expenses, food, workouts, toilet, insurance, travel). The MODULES setting on the Worker says which an installation has (\"all\" or a list). Links and pages of missing modules are hidden; their API routes, operations and connector tools are refused by the server. GET /api/modules lists the included ones. No buying or payment yet: the setting is changed by hand.",
      "audience": "admin",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/modules.js",
        "public/modules-client.js",
        "server/lib/modules.mjs",
        "server/functions/modules.mjs",
        "server/worker.mjs",
        "wrangler.jsonc"
      ],
      "addedOn": "2027-01-02",
      "envVars": [
        "MODULES"
      ]
    },
    {
      "id": "logic-pasted-notes",
      "name": "Pasted Fireflies notes become lessons",
      "category": "Backend — API & Server Logic",
      "description": "Timestamped points pasted into a journal write-up (e.g. \"Pack one clothing set (00:01)\") become lessons, sorted into Avoid, Tip or Do again by their wording, without AI. Older entries are sorted on load.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/notes.mjs",
        "server/functions/journal.mjs"
      ],
      "addedOn": "2026-10-28"
    },
    {
      "id": "logic-insurance-schedule",
      "name": "Premium schedule maths",
      "category": "Backend — API & Server Logic",
      "description": "addMonths() keeps the payment day (or the month's last day); paymentOf() works out one payment from monthly or yearly cost and the frequency.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/insurance.mjs"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "logic-settle-up",
      "name": "Settle-up calculation",
      "category": "Backend — API & Server Logic",
      "description": "settleUp(): nets shared expenses, borrowed cards and payments per person and returns the fewest transfers; shared by the pages and the server.",
      "audience": "internal",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/calc.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "api-shared-doc",
      "name": "Shared document engine",
      "category": "Backend — API & Server Logic",
      "description": "createDocHandler/updateDoc: GET with version check, POST applies one operation to the latest copy using the blob ETag (compare-and-swap, up to 10 retries with back-off), bumps the version, adds an activity-log line, backs up and notifies.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/shared-doc.mjs"
      ],
      "services": [
        "Cloudflare R2",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "api-telegram",
      "name": "Telegram bot webhook",
      "category": "Backend — API & Server Logic",
      "description": "POST /api/telegram receives bot messages (checked against the webhook secret), logs meal photos and descriptions (carrying on after the answer while Gemini works) and handles ↩️ Undo; GET connects the webhook using the saved token.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/telegram-webhook.mjs",
        "server/functions/telegram-meal.mjs",
        "server/lib/keep-going.mjs",
        "server/lib/telegram.mjs"
      ],
      "services": [
        "Telegram Bot API",
        "Cloudflare Workers"
      ],
      "envVars": [
        "TELEGRAM_BOT_TOKEN",
        "TELEGRAM_WEBHOOK_SECRET",
        "TELEGRAM_USERS"
      ],
      "addedOn": "2026-11-28"
    },
    {
      "id": "logic-week-balance",
      "name": "Weekly calorie budget and make-up",
      "category": "Backend — API & Server Logic",
      "description": "Tracks each Monday–Sunday week against 7 × the daily goal; for people who chose it, lowers the next days' goal (down to the floor) to make up for going over, spread over the rest of the week (each Monday starts fresh), with a plain-language reminder. Eating under never raises the goal.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/calc.js"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "mcp-server",
      "name": "Food diary MCP server",
      "category": "Backend — MCP / Agent Tools",
      "description": "A Streamable HTTP MCP server (stateless JSON-RPC: initialize, ping, tools/list, tools/call, batches) added to Claude as a custom connector, with usage instructions for logging meals, workouts, water, poops and expenses. Changes are signed \"Claude\" and notify like the app.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "services": [
        "Claude app (MCP connector)",
        "Cloudflare R2"
      ],
      "envVars": [
        "FITNESS_MCP_KEY"
      ],
      "addedOn": "2026-11-07",
      "notes": "Protocol versions 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05."
    },
    {
      "id": "mcp-tool-delete-exercise",
      "name": "Tool: delete_exercise",
      "category": "Backend — MCP / Agent Tools",
      "description": "Removes a logged exercise. Inputs: id.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ]
    },
    {
      "id": "mcp-tool-delete-expense",
      "name": "Tool: delete_expense",
      "category": "Backend — MCP / Agent Tools",
      "description": "Removes an everyday expense. Inputs: id.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ]
    },
    {
      "id": "mcp-tool-delete-food",
      "name": "Tool: delete_food",
      "category": "Backend — MCP / Agent Tools",
      "description": "Removes a logged food. Inputs: id.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-delete-poop",
      "name": "Tool: delete_poop",
      "category": "Backend — MCP / Agent Tools",
      "description": "Removes a toilet entry. Inputs: id.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ]
    },
    {
      "id": "mcp-tool-delete-water",
      "name": "Tool: delete_water",
      "category": "Backend — MCP / Agent Tools",
      "description": "Removes a drink. Inputs: id.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-12-03"
    },
    {
      "id": "mcp-tool-delete-workout",
      "name": "Tool: delete_workout",
      "category": "Backend — MCP / Agent Tools",
      "description": "Removes a workout and its calories from the diary. Inputs: id.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-12-04"
    },
    {
      "id": "mcp-tool-find-saved-foods",
      "name": "Tool: find_saved_foods",
      "category": "Backend — MCP / Agent Tools",
      "description": "Searches the shared saved foods and recipes, and the foods logged before (one per food), with nutrition per 100 g, and what one piece weighs for foods eaten by the piece. Inputs: query?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs",
        "public/fitness/per100.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-gemini-nutrition",
      "name": "Tool: gemini_nutrition",
      "category": "Backend — MCP / Agent Tools",
      "description": "Nutrition for described items and estimated grams from Gemini with Google Search; only offered when GEMINI_API_KEY is set.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs",
        "server/lib/gemini.mjs"
      ],
      "services": [
        "Google Gemini API"
      ],
      "envVars": [
        "GEMINI_API_KEY"
      ],
      "addedOn": "2026-11-28"
    },
    {
      "id": "mcp-tool-get-expenses",
      "name": "Tool: get_expenses",
      "category": "Backend — MCP / Agent Tools",
      "description": "The people, categories and cards/accounts to log against, and expenses between two dates with totals per person and category. Inputs: from?, to?, person?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ]
    },
    {
      "id": "mcp-tool-get-food-diary",
      "name": "Tool: get_food_diary",
      "category": "Backend — MCP / Agent Tools",
      "description": "Reads a person's day: goals (lowered when making up), each meal's foods with ids, exercise, totals, what's left, the week's balance and latest/goal weight. Inputs: person, date?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-get-toilet-log",
      "name": "Tool: get_toilet_log",
      "category": "Backend — MCP / Agent Tools",
      "description": "A person's toilet visits (with ids) for the last few days with a count per day. Inputs: person, days?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ]
    },
    {
      "id": "mcp-tool-get-workouts",
      "name": "Tool: get_workouts",
      "category": "Backend — MCP / Agent Tools",
      "description": "A person's recent workouts and every exercise with its last and best set, or one exercise's full history. Inputs: person, exercise?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-12-04"
    },
    {
      "id": "mcp-tool-log-exercise",
      "name": "Tool: log_exercise",
      "category": "Backend — MCP / Agent Tools",
      "description": "Records exercise and calories burned. Inputs: person, date?, name, minutes, kcal, note?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-log-expense",
      "name": "Tool: log_expense",
      "category": "Backend — MCP / Agent Tools",
      "description": "Adds a personal (owner) or shared (paid_by or card, optional split) SGD expense. Inputs: kind, amount, category, date?, note?, owner?, paid_by?, split?, card?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ]
    },
    {
      "id": "mcp-tool-log-food",
      "name": "Tool: log_food",
      "category": "Backend — MCP / Agent Tools",
      "description": "Logs foods to a meal with kcal, macros, fibre, optional sugar/sodium, grams, per_100g benchmark, source and per-ingredient breakdown; a drink's drink_ml also counts toward the day's water. Inputs: person, date?, meal, foods[].",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-log-poop",
      "name": "Tool: log_poop",
      "category": "Backend — MCP / Agent Tools",
      "description": "Logs a toilet visit with its Bristol type. Inputs: person, type, date?, time?, note?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ]
    },
    {
      "id": "mcp-tool-log-water",
      "name": "Tool: log_water",
      "category": "Backend — MCP / Agent Tools",
      "description": "Logs a drink in ml. Inputs: person, ml, date?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-12-03"
    },
    {
      "id": "mcp-tool-log-weight",
      "name": "Tool: log_weight",
      "category": "Backend — MCP / Agent Tools",
      "description": "Records a weigh-in (replaces that day's). Inputs: person, date?, kg.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-log-workout",
      "name": "Tool: log_workout",
      "category": "Backend — MCP / Agent Tools",
      "description": "Logs (or with an id, replaces) a gym workout: exercises with sets of reps and kg, base_kg, cardio details, feel, notes and minutes. Inputs: person, date?, name?, minutes?, kcal?, exercises[], id?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-12-04"
    },
    {
      "id": "mcp-tool-lookup-off",
      "name": "Tool: lookup_open_food_facts",
      "category": "Backend — MCP / Agent Tools",
      "description": "Searches Open Food Facts by barcode or name for up to 5 products with nutrition per 100 g/ml and per serving. Inputs: barcode?, query?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs",
        "server/lib/food-lookup.mjs"
      ],
      "services": [
        "Open Food Facts"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-lookup-usda",
      "name": "Tool: lookup_usda",
      "category": "Backend — MCP / Agent Tools",
      "description": "Searches USDA FoodData Central (Foundation, SR Legacy) for up to 5 foods with nutrition per 100 g and links. Inputs: query.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs",
        "server/lib/food-lookup.mjs"
      ],
      "services": [
        "USDA FoodData Central"
      ],
      "envVars": [
        "FDC_API_KEY"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-save-food",
      "name": "Tool: save_food",
      "category": "Backend — MCP / Agent Tools",
      "description": "Saves a food or recipe to saved foods without logging it. Inputs: name, amount?, grams?, kcal, protein_g, carbs_g, fat_g, fibre/sugar/sodium?, source?, recipe?, ingredients?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "db-backups",
      "name": "Backups and restore",
      "category": "Data & Database",
      "description": "Every saved change is backed up with its time, version and item count in the key; the newest 300 per document are kept plus the last of every earlier day. Restoring continues the live version numbering and backs up the current state first, so it can be undone.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/lib/backups.mjs",
        "server/functions/backups.mjs",
        "public/app.js",
        "public/japan/index.html"
      ],
      "services": [
        "Cloudflare R2"
      ],
      "addedOn": "2026-10-24",
      "notes": "The Backups list and restore UI is in the Japan page's Settings and shows the trip and journal; daily and fitness backups can be listed and restored through /api/backups."
    },
    {
      "id": "db-defaults",
      "name": "Default data",
      "category": "Data & Database",
      "description": "New documents start with the two people, default categories (e.g. Food & Drinks, Groceries, Transport) and a Which card for what table.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/daily.mjs",
        "server/functions/trip.mjs",
        "server/functions/fitness.mjs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "db-normalize",
      "name": "In-place document upgrades",
      "category": "Data & Database",
      "description": "Each API's normalize() fills in fields older documents lack (cards, incomes, imports, toilet, favourites, …); a higher schema number makes open pages reload.",
      "audience": "developer",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/functions/daily.mjs",
        "server/functions/fitness.mjs",
        "server/functions/trip.mjs",
        "public/common.js"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "db-documents",
      "name": "JSON documents",
      "category": "Data & Database",
      "description": "One JSON document per app: trip-v1, journal-v1, daily-v1, fitness-v1 (foods, weights, exercises, toilet, saved foods, favourites, profiles), insurance-v1 and feedback-v1, each with version, schema, updatedAt and an activity log.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/trip.mjs",
        "server/functions/journal.mjs",
        "server/functions/daily.mjs",
        "server/functions/fitness.mjs",
        "server/functions/insurance.mjs",
        "server/functions/feedback.mjs"
      ],
      "services": [
        "Cloudflare R2"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "db-blob-stores",
      "name": "R2 stores",
      "category": "Data & Database",
      "description": "One R2 bucket with a folder per store (server/lib/store.mjs keeps the Netlify Blobs calls the code was written for): japan-trip (live documents, the rate cache and insights), japan-trip-backups, notify (feed, subscriptions, VAPID keys, rest-timer alerts), card-art, feedback-photos, strava (private tokens) and telegram.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/store.mjs",
        "server/lib/shared-doc.mjs",
        "server/lib/backups.mjs",
        "server/lib/notify.mjs",
        "server/lib/strava.mjs",
        "server/functions/telegram-webhook.mjs"
      ],
      "services": [
        "Cloudflare R2"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "db-size-limits",
      "name": "Size limits",
      "category": "Data & Database",
      "description": "Caps on items per document (e.g. 20,000 everyday expenses, 40,000 foods, 100 plans, 2,000 feedback), text lengths and the activity log (150 lines).",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/daily.mjs",
        "server/functions/fitness.mjs",
        "server/functions/insurance.mjs",
        "server/lib/shared-doc.mjs"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "int-exchange-rates",
      "name": "Exchange-rate feeds",
      "category": "Integrations & Third-party Services",
      "description": "Coinbase's public exchange-rate API, with frankfurter.dev (ECB) and open.er-api.com as fallbacks, for ¥ per S$.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/rate.mjs"
      ],
      "services": [
        "Coinbase",
        "Frankfurter (ECB)",
        "open.er-api.com"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "int-fireflies",
      "name": "Fireflies.ai recordings",
      "category": "Integrations & Third-party Services",
      "description": "Reads recordings over the Fireflies GraphQL API and imports only those made during the trip dates (Japan time) that Claude judges to be about the trip; other recordings are remembered by id only.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/fireflies.mjs"
      ],
      "services": [
        "Fireflies"
      ],
      "envVars": [
        "FIREFLIES_API_KEY",
        "FIREFLIES_WEBHOOK_SECRET"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "int-claude-app",
      "name": "Food photo in Claude",
      "category": "Integrations & Third-party Services",
      "description": "The 📷 Food photo quick-add opens claude.ai, where the Food diary connector logs the meal.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/overview/index.html",
        "public/home/index.html"
      ],
      "services": [
        "Claude app"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "int-open-food-facts",
      "name": "Open Food Facts",
      "category": "Integrations & Third-party Services",
      "description": "Packaged food nutrition by barcode or name, with an identifying User-Agent.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/food-lookup.mjs"
      ],
      "services": [
        "Open Food Facts"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "int-usda",
      "name": "USDA FoodData Central",
      "category": "Integrations & Third-party Services",
      "description": "Nutrition per 100 g for whole foods; uses FDC_API_KEY or the shared, rate-limited DEMO_KEY.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/food-lookup.mjs"
      ],
      "services": [
        "USDA FoodData Central"
      ],
      "envVars": [
        "FDC_API_KEY"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "ai-sort-what-i-wrote",
      "name": "✨ Sort what I wrote",
      "category": "AI / ML",
      "description": "Sends text already typed into \"What happened\" to Claude to add lessons, keeping the text as written.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/journal.js",
        "server/functions/categorize.mjs"
      ],
      "services": [
        "Anthropic Claude API"
      ],
      "envVars": [
        "ANTHROPIC_API_KEY"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "ai-gemini-nutrition",
      "name": "Gemini nutrition for the connector",
      "category": "AI / ML",
      "description": "When GEMINI_API_KEY is set, Claude describes each item and its weight and the gemini_nutrition tool asks Gemini (grounded in Google Search) for the numbers, with cited sources.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/gemini.mjs",
        "server/functions/mcp.mjs"
      ],
      "services": [
        "Google Gemini API"
      ],
      "envVars": [
        "GEMINI_API_KEY",
        "GEMINI_MODEL"
      ],
      "addedOn": "2026-11-28"
    },
    {
      "id": "ai-meal-logging",
      "name": "Meal logging from photos via Claude",
      "category": "AI / ML",
      "description": "In the Claude app, Claude splits a meal photo or description into ingredients, estimates grams from scale cues, looks up nutrition and logs it through the connector; the app marks these foods 💬.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/functions/mcp.mjs",
        "public/fitness/fitness.js"
      ],
      "services": [
        "Claude app (MCP connector)"
      ],
      "addedOn": "2026-11-07",
      "notes": "Runs in the user's Claude app: no API key or cost on the site."
    },
    {
      "id": "ai-telegram-meal",
      "name": "Telegram meal logging with Gemini",
      "category": "AI / ML",
      "description": "Send the bot a meal photo or description: Gemini estimates each item's weight, searches Google for nutrition, logs it to the right diary and meal (from the caption or time of day) and replies with the breakdown, sources, calories left and Undo.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/telegram-meal.mjs",
        "server/lib/gemini.mjs"
      ],
      "services": [
        "Google Gemini API",
        "Telegram Bot API"
      ],
      "envVars": [
        "GEMINI_API_KEY",
        "GEMINI_MODEL",
        "TELEGRAM_USERS"
      ],
      "addedOn": "2026-11-28",
      "notes": "Defaults to gemini-3.5-flash-lite; reports which free limit a 429 hit."
    },
    {
      "id": "ai-transcript-draft",
      "name": "Transcript → journal entry",
      "category": "AI / ML",
      "description": "Claude (Messages API with a forced save_journal_entry tool) writes the title, topic, summary and lessons from a transcript of up to 200,000 characters, or reads a PDF directly.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/claude.mjs",
        "server/functions/categorize.mjs"
      ],
      "services": [
        "Anthropic Claude API"
      ],
      "envVars": [
        "ANTHROPIC_API_KEY",
        "CLAUDE_MODEL"
      ],
      "addedOn": "2026-10-25",
      "notes": "Model defaults to claude-sonnet-5-5; override with CLAUDE_MODEL."
    },
    {
      "id": "ai-travel-check",
      "name": "Trip-recording privacy check",
      "category": "AI / ML",
      "description": "For Fireflies imports Claude also answers is_travel_note, so health, work, money and other private recordings are never written to the shared journal.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/claude.mjs",
        "server/lib/fireflies.mjs"
      ],
      "services": [
        "Anthropic Claude API"
      ],
      "envVars": [
        "ANTHROPIC_API_KEY"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "notify-feed",
      "name": "🔔 Notification feed",
      "category": "Notifications & Messaging",
      "description": "Every page has a 🔔 with one-line summaries of what the other person added (expenses, shared expenses, payments, investments, imports, food, exercise including Strava, workouts, weight), an unread count, and a pop-up when something new arrives while the page is open.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/notify.js",
        "server/lib/notify.mjs"
      ],
      "services": [
        "Cloudflare R2"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "notify-over-calories",
      "name": "Over-calorie alert",
      "category": "Notifications & Messaging",
      "description": "If chosen in Goals, adding food that puts a person over their calories sends a push to their own phones with the week's balance; a newer alert for the same day replaces the last.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/notify.mjs",
        "public/calc.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "notify-web-push",
      "name": "Phone push notifications",
      "category": "Notifications & Messaging",
      "description": "Turn on notifications to get the other person's additions on the phone even when the app is closed (Web Push via the service worker). VAPID keys are generated and kept in Blobs; expired subscriptions are removed; tapping opens the page.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/notify.js",
        "public/sw.js",
        "server/lib/notify.mjs",
        "server/functions/notifications.mjs"
      ],
      "services": [
        "Web Push (VAPID)",
        "Cloudflare R2"
      ],
      "addedOn": "2026-11-07",
      "notes": "On iPhone the app must be added to the Home Screen first."
    },
    {
      "id": "notify-rest-timer",
      "name": "Rest timer heads-up",
      "category": "Notifications & Messaging",
      "description": "A notification 10 seconds before a workout rest ends while the app is in the background: an Android alarm inside the app, or a server push in the browser and installed web app.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "server/functions/rest-timer.mjs",
        "android/app/src/main/java/app/netlify/japantripbudget/RestAlarmReceiver.java",
        "public/sw.js"
      ],
      "addedOn": "2026-12-07"
    },
    {
      "id": "notify-web-push-crypto",
      "name": "Web Push with Web Crypto",
      "category": "Notifications & Messaging",
      "description": "Push messages are encrypted (aes128gcm) and signed (VAPID ES256) with the Web Crypto API, in place of the web-push package; the saved VAPID keys keep working.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/webpush.mjs",
        "server/lib/notify.mjs"
      ],
      "services": [
        "Web Push (VAPID)"
      ],
      "addedOn": "2026-12-15"
    },
    {
      "id": "sec-data-export",
      "name": "Download all data",
      "category": "Security & Privacy",
      "description": "Download the current trip and journal (Japan Settings → Backups), or the expenses (Expenses Settings), as JSON files you keep.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/app.js",
        "public/daily/daily.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "sec-webhook-signature",
      "name": "Fireflies webhook signature",
      "category": "Security & Privacy",
      "description": "The webhook's x-hub-signature is checked against FIREFLIES_WEBHOOK_SECRET before anything is queued.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/fireflies.mjs",
        "server/functions/fireflies-webhook.mjs"
      ],
      "envVars": [
        "FIREFLIES_WEBHOOK_SECRET"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "sec-html-escaping",
      "name": "HTML escaping",
      "category": "Security & Privacy",
      "description": "esc() escapes all user text before it is put into the page.",
      "audience": "internal",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "sec-image-validation",
      "name": "Image upload checks",
      "category": "Security & Privacy",
      "description": "Card pictures and screenshots must be JPEG, PNG or WebP data URLs under a size limit; photo ids must be UUIDs.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/card-art.mjs",
        "server/functions/feedback-photo.mjs",
        "server/functions/feedback.mjs"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "sec-no-store",
      "name": "No caching of API responses",
      "category": "Security & Privacy",
      "description": "API responses are sent with cache-control: no-store; the service worker never caches data.",
      "audience": "internal",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/lib/shared-doc.mjs",
        "public/sw.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "sec-secrets-in-env",
      "name": "Secrets in environment variables",
      "category": "Security & Privacy",
      "description": "API keys live only in Worker secrets (.env and .dev.vars are git-ignored); the VAPID private key stays in storage on the server.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        ".gitignore",
        "server/lib/notify.mjs"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "sec-input-validation",
      "name": "Server-side input validation",
      "category": "Security & Privacy",
      "description": "Every operation trims and caps text, checks dates (YYYY-MM-DD), numbers within ranges, enums and people, and keeps only https links.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/shared-doc.mjs",
        "server/functions/daily.mjs",
        "server/functions/fitness.mjs",
        "server/functions/insurance.mjs"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "sec-strava-tokens-private",
      "name": "Strava tokens kept private",
      "category": "Security & Privacy",
      "description": "Strava logins live in a private Blobs store and are never sent to the page; the fitness document only notes who is connected.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/strava.mjs"
      ],
      "addedOn": "2026-11-26"
    },
    {
      "id": "sec-telegram-allowlist",
      "name": "Telegram secret and allowlist",
      "category": "Security & Privacy",
      "description": "The bot webhook must carry TELEGRAM_WEBHOOK_SECRET, only accounts listed in TELEGRAM_USERS can log, and only the webhook can start the background job.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/telegram-webhook.mjs",
        "server/lib/telegram.mjs"
      ],
      "envVars": [
        "TELEGRAM_WEBHOOK_SECRET",
        "TELEGRAM_USERS"
      ],
      "addedOn": "2026-11-28"
    },
    {
      "id": "perf-conditional-polling",
      "name": "Cheap polling",
      "category": "Performance & Offline",
      "description": "Pages send their version; the server answers {changed:false} without the document when nothing changed, and hidden tabs poll less often.",
      "audience": "internal",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/common.js",
        "server/lib/shared-doc.mjs"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "perf-image-compression",
      "name": "Image compression on the phone",
      "category": "Performance & Offline",
      "description": "Card pictures and feedback screenshots are resized and JPEG quality is stepped down until under the size limit before upload.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/daily/daily.js",
        "public/settings/settings.js"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "perf-images-apart",
      "name": "Images stored apart from documents",
      "category": "Performance & Offline",
      "description": "Card pictures and screenshots live in their own Blob stores so the synced documents stay small.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/functions/card-art.mjs",
        "server/functions/feedback-photo.mjs"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "pwa-install-help",
      "name": "Install on your phone",
      "category": "Performance & Offline",
      "description": "Japan Settings offers Chrome's Install app prompt, iPhone and Android instructions, and the APK download (hidden inside the Android app).",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/app.js",
        "public/japan/index.html"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "pwa-manifests",
      "name": "Installable web apps",
      "category": "Performance & Offline",
      "description": "Three manifests: Life Kalicc (/), Our Expenses (/daily/) and Japan Trip Budget (/japan/), with standalone display and regular and maskable icons.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/manifest.webmanifest",
        "public/daily/manifest.webmanifest",
        "public/japan/manifest.webmanifest",
        "public/icons/icon-512.png"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "perf-no-build",
      "name": "No front-end build step",
      "category": "Performance & Offline",
      "description": "The front end is plain HTML, CSS and ES modules served as-is; only the Worker is bundled (by Wrangler).",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "wrangler.jsonc",
        "public/overview/index.html"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "pwa-service-worker",
      "name": "Service worker with offline page",
      "category": "Performance & Offline",
      "description": "sw.js shows offline.html when a page can't load, without ever caching the app's data, and handles push notifications.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/sw.js",
        "public/offline.html",
        "public/common.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "android-wrapper",
      "name": "Android app (WebView wrapper)",
      "category": "Native App (Android)",
      "description": "A small native app with no extra libraries that shows the live site full screen (opening on the Overview), keeps localStorage, goes back through page history and opens other sites in the browser.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java",
        "android/app/src/main/AndroidManifest.xml"
      ],
      "addedOn": "2026-10-25",
      "notes": "Android 8+ (minSdk 26, targetSdk 34)."
    },
    {
      "id": "android-night-theme",
      "name": "Android day/night theme",
      "category": "Native App (Android)",
      "description": "Separate light and night themes for the app's window.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "android/app/src/main/res/values/themes.xml",
        "android/app/src/main/res/values-night/themes.xml"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "android-file-picker",
      "name": "File picker",
      "category": "Native App (Android)",
      "description": "<input type=file> opens Android's file picker, e.g. for transcripts, card pictures and screenshots.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "android-print",
      "name": "Print from the app",
      "category": "Native App (Android)",
      "description": "AndroidBridge.print opens Android's print dialog (which can also save a PDF) for the journal.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java",
        "public/journal.js"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "android-rest-alarm",
      "name": "Rest alarm notifications",
      "category": "Native App (Android)",
      "description": "AndroidBridge.scheduleRest sets an alarm that shows \"10 seconds left\" as a notification, only when the app isn't on screen.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "android/app/src/main/java/app/netlify/japantripbudget/RestAlarmReceiver.java",
        "android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java"
      ],
      "addedOn": "2026-12-07"
    },
    {
      "id": "android-save-files",
      "name": "Save exports to Downloads",
      "category": "Native App (Android)",
      "description": "AndroidBridge.saveFile saves CSV, Markdown and JSON exports to the phone's Downloads folder, since the WebView can't save blob downloads.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "android/app/src/main/java/app/netlify/japantripbudget/MainActivity.java",
        "public/common.js"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "a11y-aria",
      "name": "ARIA labels and roles",
      "category": "Accessibility & Localisation",
      "description": "Icon buttons have aria-labels, choice groups are radiogroups, fold-outs set aria-expanded and toasts are aria-live.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/overview/index.html",
        "public/daily/index.html",
        "public/fitness/index.html"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "l10n-currency",
      "name": "Currency formatting",
      "category": "Accessibility & Localisation",
      "description": "Amounts stored as whole cents (SGD) or yen and shown as S$1,234.50 and ¥1,234; narrow phone layouts show short forms like 12.6k.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/daily/daily.js",
        "public/app.js",
        "server/functions/trip.mjs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "a11y-keyboard",
      "name": "Keyboard use",
      "category": "Accessibility & Localisation",
      "description": "Native <dialog>s close with Escape, the theme menu closes with Escape, and diary foods open with Enter or Space.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/theme.js",
        "public/fitness/fitness.js"
      ],
      "addedOn": "2026-11-09"
    },
    {
      "id": "l10n-timezones",
      "name": "Time zones",
      "category": "Accessibility & Localisation",
      "description": "The server's \"today\" is Singapore time, Fireflies recordings are dated in Japan time, and calendar dates use UTC maths so days never shift.",
      "audience": "internal",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/functions/mcp.mjs",
        "server/lib/fireflies.mjs",
        "public/common.js"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "log-activity",
      "name": "Activity log and Recent changes",
      "category": "Analytics & Logging",
      "description": "Each document keeps its last 150 changes with who and when, shown under 🕒 Recent changes in the trip and everyday expenses.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "server/lib/shared-doc.mjs",
        "public/daily/daily.js",
        "public/app.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "log-server",
      "name": "Server logs",
      "category": "Analytics & Logging",
      "description": "Functions log failed backups, pushes, rate sources and Fireflies imports to the Worker's logs (Cloudflare observability); failures there never fail the change itself.",
      "audience": "developer",
      "status": "live",
      "layer": "backend",
      "files": [
        "server/lib/backups.mjs",
        "server/lib/notify.mjs",
        "server/functions/rate.mjs"
      ],
      "services": [
        "Cloudflare Workers"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "infra-redirect-overview",
      "name": "/ redirects to the Overview",
      "category": "Infrastructure & Deployment",
      "description": "public/_redirects sends / to /overview/ (302); the installed app and APK open there.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "public/_redirects"
      ],
      "addedOn": "2026-12-09"
    },
    {
      "id": "infra-android-ci",
      "name": "Android build and release workflow",
      "category": "Infrastructure & Deployment",
      "description": "GitHub Actions builds the APK for pull requests touching android/; on main it publishes a GitHub release and commits the APK to public/downloads/, and the Cloudflare deploy then serves it.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        ".github/workflows/android.yml",
        "android/app/build.gradle"
      ],
      "services": [
        "GitHub Actions",
        "GitHub Releases"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "infra-apk-download",
      "name": "APK download",
      "category": "Infrastructure & Deployment",
      "description": "The latest APK is served at /downloads/japan-trip-budget.apk and on GitHub releases.",
      "audience": "user",
      "status": "live",
      "layer": "infra",
      "files": [
        "public/downloads/japan-trip-budget.apk"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "infra-cloudflare",
      "name": "Cloudflare Workers hosting",
      "category": "Infrastructure & Deployment",
      "description": "One Worker serves public/ as static assets and routes /api/* and /mcp/* to server/functions/ (each sets its own config.path); data in R2, cron jobs for backups, insights and Fireflies, a Durable Object for rest-timer alarms. Runs on the Free plan (10 ms CPU a request).",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "wrangler.jsonc",
        "server/worker.mjs",
        "server/lib/store.mjs"
      ],
      "services": [
        "Cloudflare Workers",
        "Cloudflare R2",
        "Cloudflare Durable Objects",
        "Cloudflare Cron Triggers"
      ],
      "addedOn": "2026-12-15"
    },
    {
      "id": "infra-netlify-migration",
      "name": "Copy data from Netlify",
      "category": "Infrastructure & Deployment",
      "description": "A one-off GitHub Action copies every Netlify Blobs store to R2 through a temporary, key-protected /api/migrate, and the Netlify environment variables to Worker secrets; documents already changed on Cloudflare are kept, and phones' push sign-ups stay behind.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        ".github/workflows/migrate.yml",
        "scripts/migrate-from-netlify.mjs",
        "server/functions/migrate.mjs"
      ],
      "services": [
        "GitHub Actions",
        "Netlify",
        "Cloudflare R2"
      ],
      "envVars": [
        "MIGRATE_KEY",
        "NETLIFY_AUTH_TOKEN",
        "NETLIFY_SITE_ID"
      ],
      "addedOn": "2026-12-15"
    },
    {
      "id": "infra-headers",
      "name": "Custom headers",
      "category": "Infrastructure & Deployment",
      "description": "APK served as an Android package download, sw.js with no-cache so updates apply at once, and manifests as application/manifest+json.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "public/_headers"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "infra-cloudflare-deploy",
      "name": "Deploy to Cloudflare (GitHub Actions)",
      "category": "Infrastructure & Deployment",
      "description": "Every push to main (and each Android build, for the new APK) deploys the Worker with Wrangler, making the R2 bucket on the first run.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        ".github/workflows/cloudflare.yml"
      ],
      "services": [
        "GitHub Actions",
        "Cloudflare Workers"
      ],
      "addedOn": "2026-12-15"
    },
    {
      "id": "infra-android-signing",
      "name": "Fixed APK signing key",
      "category": "Infrastructure & Deployment",
      "description": "The APK is signed with a keystore kept in the repo so each version installs over the last; the version code is the CI run number.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "android/app/trip-app.keystore",
        "android/app/build.gradle"
      ],
      "addedOn": "2026-10-24",
      "notes": "Deliberately not secret; a Play Store release would need a private key."
    },
    {
      "id": "infra-netlify",
      "name": "Netlify hosting (frozen)",
      "category": "Infrastructure & Deployment",
      "description": "The old Netlify site: netlify.toml now skips every build, so it stays at its last deploy, with its own data, until everyone uses the Cloudflare address.",
      "audience": "developer",
      "status": "deprecated",
      "layer": "infra",
      "files": [
        "netlify.toml"
      ],
      "services": [
        "Netlify"
      ],
      "addedOn": "2026-10-24",
      "notes": "Replaced by Cloudflare Workers on 2026-12-15."
    },
    {
      "id": "infra-env-config",
      "name": "Worker secrets",
      "category": "Infrastructure & Deployment",
      "description": "Optional settings, as Cloudflare Worker secrets: passcode, Claude, Fireflies, the connector key, a USDA key, Gemini, Strava and the Telegram bot. Everything else (storage, VAPID keys) needs no setup.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "README.md",
        "server/lib/claude.mjs",
        "server/lib/gemini.mjs",
        "server/lib/strava.mjs",
        "server/lib/telegram.mjs"
      ],
      "envVars": [
        "TRIP_PASSCODE",
        "ANTHROPIC_API_KEY",
        "CLAUDE_MODEL",
        "FIREFLIES_API_KEY",
        "FIREFLIES_WEBHOOK_SECRET",
        "FITNESS_MCP_KEY",
        "FDC_API_KEY",
        "GEMINI_API_KEY",
        "GEMINI_MODEL",
        "STRAVA_CLIENT_ID",
        "STRAVA_CLIENT_SECRET",
        "TELEGRAM_BOT_TOKEN",
        "TELEGRAM_WEBHOOK_SECRET",
        "TELEGRAM_USERS"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "dev-feature-log",
      "name": "Feature log generator and check",
      "category": "Developer Tooling & Testing",
      "description": "npm run features:md writes FEATURES.md from the feature data; npm run features:check checks ids, categories, statuses, sort order and that every file path exists.",
      "audience": "developer",
      "status": "live",
      "layer": "tooling",
      "files": [
        "scripts/features.mjs",
        "public/data/features.js",
        "FEATURES.md",
        "CLAUDE.md"
      ],
      "addedOn": "2026-12-12"
    },
    {
      "id": "dev-netlify-dev",
      "name": "Local dev server",
      "category": "Developer Tooling & Testing",
      "description": "npm run dev runs wrangler dev with R2, the cron jobs and the Durable Object emulated (http://localhost:8787); secrets in .dev.vars.",
      "audience": "developer",
      "status": "live",
      "layer": "tooling",
      "files": [
        "package.json",
        "wrangler.jsonc"
      ],
      "services": [
        "Wrangler"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "dev-readme",
      "name": "README",
      "category": "Developer Tooling & Testing",
      "description": "How each app works, setting up the connector, Fireflies and passcode, deploying and running locally.",
      "audience": "developer",
      "status": "live",
      "layer": "tooling",
      "files": [
        "README.md"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "partial-backups-coverage",
      "name": "Backups for insurance and feedback",
      "category": "Planned / Partial",
      "description": "Insurance and feedback documents are saved through the same engine, but backups.mjs only lists trip, journal, daily and fitness, so their backups can't be listed, restored or daily-snapshotted from the app.",
      "audience": "developer",
      "status": "partial",
      "layer": "backend",
      "files": [
        "server/lib/backups.mjs"
      ],
      "notes": "saveBackup still writes their copies (with count 0) on every change."
    },
    {
      "id": "deprecated-in-app-food-scan",
      "name": "In-app food photo / description scan",
      "category": "Planned / Partial",
      "description": "The fitness API still accepts food sources \"photo\" and \"describe\" and its header mentions food-scan.mjs, but that function no longer exists; photos and descriptions now go through Claude in the Claude app.",
      "audience": "developer",
      "status": "deprecated",
      "layer": "backend",
      "files": [
        "server/functions/fitness.mjs"
      ],
      "notes": "Leftover references only."
    },
    {
      "id": "partial-life-placeholders",
      "name": "Placeholder life categories",
      "category": "Planned / Partial",
      "description": "Items in life.js without an href (e.g. Reno, Wedding, Yearly, Personal lists) only show an empty preview of the table, list or board they'll become; 📈 Our progress on Home is placeholders until they have data.",
      "audience": "user",
      "status": "planned",
      "layer": "frontend",
      "files": [
        "public/life.js",
        "public/category/category.js",
        "public/hub.js"
      ],
      "addedOn": "2026-12-09"
    },
    {
      "id": "deprecated-trip-setcell",
      "name": "Trip setCell operation",
      "category": "Planned / Partial",
      "description": "The old per-cell setCell operation is refused with \"This page is out of date, please refresh it\" since expenses became individual items.",
      "audience": "developer",
      "status": "deprecated",
      "layer": "backend",
      "files": [
        "server/functions/trip.mjs"
      ]
    }
  ],
  "changelog": [
    {
      "date": "2027-01-02",
      "summary": "🏋️ Workouts: past workouts show just the name and exercises; the date, minutes, calories and heart rate moved into ＋ Details."
    },
    {
      "date": "2027-01-02",
      "summary": "🏋️ Workouts: a tidier workout screen, without the muscle names and the plan's target under the exercise (your own machine settings still show)."
    },
    {
      "date": "2027-01-02",
      "summary": "🏋️ Workouts: an animated person shows how to do each exercise in the plans, in the middle of the workout screen and when you tap an exercise."
    },
    {
      "date": "2027-01-02",
      "summary": "🧩 Modules: the app is split into modules that can be included or left out per installation (MODULES setting), listed in Settings."
    },
    {
      "date": "2027-01-02",
      "summary": "🏋️ Workouts is its own module and page (/workouts/), out of Food & fitness, which is now Food & weight. It is in the bottom bars and quick add; the Overview's bottom bar no longer repeats 🏠 Home, which is at its top left."
    },
    {
      "date": "2027-01-02",
      "summary": "📋 Workouts: choose from 8 workout plans; the choice is remembered."
    },
    {
      "date": "2027-01-02",
      "summary": "💪 Workouts: a mini body figure beside each exercise shows the muscles it works."
    },
    {
      "date": "2027-01-01",
      "summary": "🎯 Workouts: ▶ Start workout opens a full-screen view of the exercise (or circuit round) you're on, with a ring for sets and rest and what's next."
    },
    {
      "date": "2027-01-01",
      "summary": "🎯 Calories left over from earlier in the week no longer raise your goal: it stays at your usual one. Going over still lowers it if you even out your week."
    },
    {
      "date": "2027-01-01",
      "summary": "📅 Habits calendar: the All tab is now a check-in sheet with every habit side by side, a week or a whole month on one screen."
    },
    {
      "date": "2026-12-28",
      "summary": "📱 iPhone: the bottom bar no longer floats in the middle of the page after a quick add with the keyboard open."
    },
    {
      "date": "2026-12-27",
      "summary": "🌾 Fibre in the food diary: a daily bar next to protein, carbs and fat with a 25 g goal (change it in Goals), a fibre field when adding or editing food, and fibre in Claude's food tools."
    },
    {
      "date": "2026-12-24",
      "summary": "🍑 Workout calendar: leg and glute exercises share one Glutes & legs icon; the separate leg icon is gone, as the two looked alike."
    },
    {
      "date": "2026-12-23",
      "summary": "⚙️ Light/dark mode and 🎯 Goals moved from the top bar into Settings."
    },
    {
      "date": "2026-12-22",
      "summary": "🍘 Food by the piece: foods like crackers in a pack can be logged in pieces as well as grams, worked out from the portion first logged (e.g. 1 pack of 7 pieces, 31 g)."
    },
    {
      "date": "2026-12-22",
      "summary": "⚖️ Food by weight: every food has its numbers per 100 g and is listed once; enter the grams eaten and the calories, protein, carbs and fat are worked out."
    },
    {
      "date": "2026-12-20",
      "summary": "💰 Income: insurance lines have a type (life, critical illness, hospital, accident, long-term care) and the 🛡️ Insurance list is grouped by it, with a total per group."
    },
    {
      "date": "2026-12-20",
      "summary": "💰 Income: payslip groups match the real line names (PRD Service Incentive Plan as short-term bonus; overtime, long service award and Bravo tax allowance as Other), and a fixed line can be S$0 to fill in later, e.g. income tax."
    },
    {
      "date": "2026-12-20",
      "summary": "📅 Income by year: gross pay split into basic pay + allowance, road rewards, short-term bonus, outpatient GP/SP & flex benefit, and other pay listed by name."
    },
    {
      "date": "2026-12-20",
      "summary": "🏋️ Workout in progress: a finished exercise folds down to one line (tap to open it again); its card no longer repeats last time's sets, feel and notes."
    },
    {
      "date": "2026-12-20",
      "summary": "📅 Workout calendars: each kind of exercise has its own colour."
    },
    {
      "date": "2026-12-18",
      "summary": "📅 Habits calendar tabs show just their icons (🍔 💧 💩 🏋️), no words."
    },
    {
      "date": "2026-12-18",
      "summary": "📅 Workout calendar: the Workouts screen and a new 🏋️ Workouts tab on the Habits calendar show the kinds of exercise done each day as Lilin's drawn icons (upper body, legs, glutes, abs, run, treadmill and more) instead of a tick."
    },
    {
      "date": "2026-12-17",
      "summary": "📅 Habits calendar tabs: switch between All, 🍔 Calories, 💧 Water and 💩 Toilet to see just that habit's ticks. Water is now a habit too."
    },
    {
      "date": "2026-12-16",
      "summary": "🎯 Evening out the week now works both ways: eating under your calories raises your goal for the rest of the week, just as going over lowers it."
    },
    {
      "date": "2026-12-16",
      "summary": "🥤 Drink is its own Quick add: drinks go in the food diary with their calories and count toward water too (also when Claude logs them)."
    },
    {
      "date": "2026-12-15",
      "summary": "The app and the Android app now use the Cloudflare address, japan-trip-budget.lohlilin.workers.dev."
    },
    {
      "date": "2026-12-15",
      "summary": "Moved hosting from Netlify to Cloudflare Workers (free plan): R2 storage, cron jobs, a Durable Object for the rest timer, Web Push with Web Crypto, deploys from GitHub Actions and a one-off copy of all the data. The Netlify site is frozen."
    },
    {
      "date": "2026-12-15",
      "summary": "Workouts: average and max heart rate for any workout (strength and circuits too); calories are worked out from heart rate, age, sex and weight (Keytel) when not typed in, in the app and the Claude connector."
    },
    {
      "date": "2026-12-13",
      "summary": "Monthly history: month-end bank balances from statements (setBank) fill in the Bank column for months worked out from the app."
    },
    {
      "date": "2026-12-13",
      "summary": "Income: fixed lines now come in four kinds (expense, insurance, savings, investment plan) with notes; added the 📜 monthly history with the 60/40 check."
    },
    {
      "date": "2026-12-12",
      "summary": "Merged main: added Overview, category home, What's new tours, daily insights, income/invest/budget check, water, workouts, Strava, Telegram + Gemini and the new connector tools to the log."
    },
    {
      "date": "2026-12-12",
      "summary": "Added the feature log (Settings → Feature log, FEATURES.md) covering every feature found in the codebase."
    }
  ]
};
