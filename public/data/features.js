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
  "lastUpdated": "2026-12-12",
  "stack": {
    "framework": "Static HTML + vanilla JavaScript ES modules (no front-end build)",
    "language": "JavaScript (ES modules); Java for the Android wrapper",
    "packageManager": "npm",
    "backend": "Netlify Functions (Node.js, bundled with esbuild)",
    "database": "Netlify Blobs (JSON documents, ETag compare-and-swap)",
    "hosting": "Netlify (japan-trip-budget.netlify.app)",
    "auth": "None; optional shared passcode and a per-device name",
    "styling": "One hand-written stylesheet (public/style.css) with CSS variables, light and dark",
    "mobile": "Installable PWA + Android WebView app (Gradle, GitHub Actions)",
    "ai": "Anthropic Claude API; MCP connector for the Claude app"
  },
  "features": [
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
      "description": "A bottom navigation bar on the home page with Expenses, Food, Toilet, Insurance, Japan and Settings.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/index.html",
        "public/style.css"
      ],
      "addedOn": "2026-11-12"
    },
    {
      "id": "page-daily",
      "name": "Everyday expenses page",
      "category": "Frontend — Pages & Navigation",
      "description": "/daily/: day-to-day SGD spending with 👤 Personal and 🤝 Shared screens (#personal, #shared) and a bottom bar of views: 🧾 Spending, 📊 Overview, 💳 Cards and ⚙️ Settings.",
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
      "name": "Food & fitness page",
      "category": "Frontend — Pages & Navigation",
      "description": "/fitness/: a calorie and macro diary per person with 📒 Diary and 📈 Progress tabs (#diary, #progress) and a 🎯 Goals dialog.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/index.html",
        "public/fitness/fitness.js"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "page-home",
      "name": "Home page",
      "category": "Frontend — Pages & Navigation",
      "description": "The app's start page (/): today at a glance, quick-add buttons and a bottom bar of apps. Opened by the installed web app and the Android app.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/index.html",
        "public/home.js"
      ],
      "addedOn": "2026-10-26",
      "notes": "Was the Japan budget page until the budget moved to /japan/."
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
      "id": "nav-quick-add-deep-links",
      "name": "Quick-add deep links",
      "category": "Frontend — Pages & Navigation",
      "description": "Links like /daily/?add=personal&from=home open an app straight into its add dialog; with from=home the page returns to / when the dialog closes and the home page shows the saved message.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js",
        "public/index.html"
      ],
      "addedOn": "2026-11-07",
      "notes": "Actions: add=personal|shared|income|payment (expenses), food|weight|exercise (fitness), add=1 (toilet)."
    },
    {
      "id": "page-settings",
      "name": "Settings page",
      "category": "Frontend — Pages & Navigation",
      "description": "/settings/: who's using this phone, appearance, feedback, the app map and this feature log.",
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
        "netlify/functions/daily.mjs"
      ],
      "addedOn": "2026-11-06"
    },
    {
      "id": "fitness-add-food",
      "name": "Add food",
      "category": "Frontend — UI & Interactions",
      "description": "🕒 Recent, 📖 Recipes and ✏️ Manual tabs. Picked foods go to a check-before-logging list with portion scaling (× or grams); one tap logs to the meal that fits the time of day and the dialog stays open.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/fitness/fitness.js",
        "public/fitness/index.html"
      ],
      "addedOn": "2026-11-07",
      "notes": "One-tap logging without a Log food button since 2026-11-10."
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
        "netlify/functions/daily.mjs"
      ],
      "addedOn": "2026-11-07"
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
        "netlify/functions/card-art.mjs"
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
        "netlify/functions/daily.mjs"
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
      "description": "Tap a food to change its numbers, move it to another meal or delete it.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "netlify/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "fitness-exercise",
      "name": "Exercise logging",
      "category": "Frontend — UI & Interactions",
      "description": "Pick an activity and minutes; calories burned are estimated from MET values and the latest weight, or typed in.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "netlify/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07"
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
        "netlify/functions/daily.mjs"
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
      "name": "Favourite foods",
      "category": "Frontend — UI & Interactions",
      "description": "Per-person favourites shown first when adding food, ordered by how often they're logged. A favourite is a copy, so it stays when the original log is deleted.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/fitness/fitness.js",
        "netlify/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-10",
      "notes": "Most-logged-first ordering added 2026-11-15."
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
        "netlify/functions/feedback.mjs"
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
        "netlify/functions/feedback-photo.mjs"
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
      "description": "Each day in four meals plus exercise and weight, with Goal − Food + Exercise = Remaining and protein, carbs and fat against goals. Switch between Karstin's and Lilin's diary.",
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
        "netlify/functions/fitness.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "ui-home-calendar",
      "name": "Home calendar",
      "category": "Frontend — UI & Interactions",
      "description": "📅 A month calendar per person: calories met or over, toilet visits and, for a tapped day, what was eaten, logged and spent. The card shows the last 7 days as small marks.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/home.js",
        "public/index.html"
      ],
      "addedOn": "2026-11-16"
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
        "netlify/functions/daily.mjs"
      ],
      "addedOn": "2026-11-12"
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
        "netlify/functions/insurance.mjs"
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
        "netlify/functions/journal.mjs"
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
        "netlify/functions/journal.mjs"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "ui-theme",
      "name": "Light / dark / auto theme",
      "category": "Frontend — UI & Interactions",
      "description": "Per-device Auto, Light or Dark mode, applied in <head> so pages never flash the wrong colours. A 🌓 menu is added to every top bar and Settings has a picker; the browser theme-color follows, and other open tabs update via the storage event.",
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
      "id": "insurance-mark-paid",
      "name": "Mark a premium paid",
      "category": "Frontend — UI & Interactions",
      "description": "Moves the plan's next payment date on by its frequency and keeps the last 60 payments.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/insurance/insurance.js",
        "netlify/functions/insurance.mjs"
      ],
      "addedOn": "2026-11-09"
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
      "id": "ui-quick-add",
      "name": "Quick add buttons",
      "category": "Frontend — UI & Interactions",
      "description": "Home buttons for Expense, Shared expense, Food, Food photo (opens Claude), Weight, Exercise, Income, Record a payment and Poop.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/index.html"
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
        "netlify/functions/fitness.mjs"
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
        "netlify/functions/daily.mjs"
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
        "netlify/functions/daily.mjs"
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
      "description": "Home cards per person: calories left with a progress meter, spending this month and today with who owes whom, today's toilet visits, and an insurance card that appears once plans exist. Each card opens its app; the phone's own person is listed first.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/home.js",
        "public/index.html"
      ],
      "addedOn": "2026-11-14"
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
        "netlify/functions/fitness.mjs"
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
        "netlify/functions/categorize.mjs"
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
        "netlify/functions/trip.mjs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "japan-add-expense",
      "name": "Trip: add and edit expenses",
      "category": "Frontend — UI & Interactions",
      "description": "Enter a price in ¥ or S$ with the other currency shown as you type, a date and category; ✏️ edits an expense. On phones it's a round ＋ button.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/app.js",
        "public/japan/index.html",
        "netlify/functions/trip.mjs"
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
        "netlify/functions/trip.mjs"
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
        "netlify/functions/trip.mjs"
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
        "netlify/functions/trip.mjs"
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
        "netlify/functions/trip.mjs"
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
        "netlify/functions/trip.mjs"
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
        "netlify/functions/fitness.mjs"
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
        "netlify/functions/daily.mjs"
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
      "name": "Saved message carried back home",
      "category": "Frontend — State & Client Storage",
      "description": "After a quick add, the confirmation is passed to the home page through sessionStorage and shown there.",
      "audience": "user",
      "status": "live",
      "layer": "frontend",
      "files": [
        "public/common.js",
        "public/home.js"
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
        "netlify/functions/mcp.mjs"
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
        "netlify/lib/shared-doc.mjs",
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
        "netlify/lib/shared-doc.mjs"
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
        "netlify/functions/backups.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/card-art.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/categorize.mjs"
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
      "description": "Everyday expenses operations: add/update/deleteItem, add/update/deleteIncome, add/deleteSettlement, add/edit/removeCard, updateCardGuide, updateSettings, add/edit/removeCategory, importItems, undoImport.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/functions/daily.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/feedback.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/feedback-photo.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/fireflies-sync.mjs",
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
        "netlify/functions/fireflies-webhook.mjs"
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
      "description": "Food & fitness operations: add/update/deleteFood, add/deleteWeight, add/deleteExercise, add/deleteBowel, add/removeFavourite, save/deleteLibraryFood, saveProfile.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/functions/fitness.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
      ],
      "addedOn": "2026-11-07"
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
        "netlify/functions/insurance.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/journal.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/notifications.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
        "netlify/functions/rate.mjs"
      ],
      "services": [
        "Coinbase",
        "Frankfurter (ECB)",
        "open.er-api.com",
        "Netlify Blobs"
      ],
      "addedOn": "2026-10-24"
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
        "netlify/functions/trip.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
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
      "description": "A scheduled function (@daily) snapshots every document, so there's a copy even on days without changes.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/functions/backup-daily.mjs"
      ],
      "services": [
        "Netlify Scheduled Functions"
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
        "netlify/functions/daily.mjs"
      ],
      "addedOn": "2026-11-07",
      "notes": "API only (used by Claude); no button in the app."
    },
    {
      "id": "api-fireflies-import",
      "name": "Fireflies background import",
      "category": "Backend — API & Server Logic",
      "description": "A background function (up to 15 min) imports recordings by id or syncs the whole trip, retrying recordings whose text isn't ready yet (after 30 s, 90 s, 180 s).",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/functions/fireflies-import-background.mjs",
        "netlify/lib/fireflies.mjs"
      ],
      "services": [
        "Netlify Background Functions",
        "Fireflies"
      ],
      "envVars": [
        "FIREFLIES_API_KEY"
      ],
      "addedOn": "2026-10-25"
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
        "netlify/lib/notes.mjs",
        "netlify/functions/journal.mjs"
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
        "netlify/functions/insurance.mjs"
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
        "netlify/lib/shared-doc.mjs"
      ],
      "services": [
        "Netlify Blobs",
        "Netlify Functions"
      ],
      "addedOn": "2026-10-25"
    },
    {
      "id": "logic-week-balance",
      "name": "Weekly calorie budget and make-up",
      "category": "Backend — API & Server Logic",
      "description": "Tracks each Monday–Sunday week against 7 × the daily goal; for people who chose it, lowers the next days' goal (down to the floor) to make up for going over, carrying into next week, with a plain-language reminder.",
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
      "description": "A Streamable HTTP MCP server (stateless JSON-RPC: initialize, ping, tools/list, tools/call, batches) added to Claude as a custom connector, with usage instructions for logging meals from photos. Changes are signed \"Claude\" and notify like the app.",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/functions/mcp.mjs"
      ],
      "services": [
        "Claude app (MCP connector)",
        "Netlify Blobs"
      ],
      "envVars": [
        "FITNESS_MCP_KEY"
      ],
      "addedOn": "2026-11-07",
      "notes": "Protocol versions 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05."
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
        "netlify/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-find-saved-foods",
      "name": "Tool: find_saved_foods",
      "category": "Backend — MCP / Agent Tools",
      "description": "Searches the shared saved foods and recipes with nutrition per portion. Inputs: query?",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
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
        "netlify/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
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
        "netlify/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
    },
    {
      "id": "mcp-tool-log-food",
      "name": "Tool: log_food",
      "category": "Backend — MCP / Agent Tools",
      "description": "Logs foods to a meal with kcal, macros, optional fibre/sugar/sodium, grams, source and per-ingredient breakdown. Inputs: person, date?, meal, foods[].",
      "audience": "user",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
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
        "netlify/functions/mcp.mjs"
      ],
      "addedOn": "2026-11-07"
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
        "netlify/functions/mcp.mjs",
        "netlify/lib/food-lookup.mjs"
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
        "netlify/functions/mcp.mjs",
        "netlify/lib/food-lookup.mjs"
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
        "netlify/functions/mcp.mjs"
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
        "netlify/lib/backups.mjs",
        "netlify/functions/backups.mjs",
        "public/app.js",
        "public/japan/index.html"
      ],
      "services": [
        "Netlify Blobs"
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
        "netlify/functions/daily.mjs",
        "netlify/functions/trip.mjs",
        "netlify/functions/fitness.mjs"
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
        "netlify/functions/daily.mjs",
        "netlify/functions/fitness.mjs",
        "netlify/functions/trip.mjs",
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
        "netlify/functions/trip.mjs",
        "netlify/functions/journal.mjs",
        "netlify/functions/daily.mjs",
        "netlify/functions/fitness.mjs",
        "netlify/functions/insurance.mjs",
        "netlify/functions/feedback.mjs"
      ],
      "services": [
        "Netlify Blobs"
      ],
      "addedOn": "2026-10-26"
    },
    {
      "id": "db-blob-stores",
      "name": "Netlify Blobs stores",
      "category": "Data & Database",
      "description": "Strongly consistent stores: japan-trip (live documents and the rate cache), japan-trip-backups, notify (feed, subscriptions, VAPID keys), card-art and feedback-photos.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/lib/shared-doc.mjs",
        "netlify/lib/backups.mjs",
        "netlify/lib/notify.mjs",
        "netlify/functions/card-art.mjs",
        "netlify/functions/feedback-photo.mjs"
      ],
      "services": [
        "Netlify Blobs"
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
        "netlify/functions/daily.mjs",
        "netlify/functions/fitness.mjs",
        "netlify/functions/insurance.mjs",
        "netlify/lib/shared-doc.mjs"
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
        "netlify/functions/rate.mjs"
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
        "netlify/lib/fireflies.mjs"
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
        "public/index.html"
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
        "netlify/lib/food-lookup.mjs"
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
        "netlify/lib/food-lookup.mjs"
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
        "netlify/functions/categorize.mjs"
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
      "id": "ai-meal-logging",
      "name": "Meal logging from photos via Claude",
      "category": "AI / ML",
      "description": "In the Claude app, Claude splits a meal photo or description into ingredients, estimates grams from scale cues, looks up nutrition and logs it through the connector; the app marks these foods 💬.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "netlify/functions/mcp.mjs",
        "public/fitness/fitness.js"
      ],
      "services": [
        "Claude app (MCP connector)"
      ],
      "addedOn": "2026-11-07",
      "notes": "Runs in the user's Claude app: no API key or cost on the site."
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
        "netlify/lib/claude.mjs",
        "netlify/functions/categorize.mjs"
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
        "netlify/lib/claude.mjs",
        "netlify/lib/fireflies.mjs"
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
      "description": "Every page has a 🔔 with one-line summaries of what the other person added (expenses, shared expenses, payments, imports, food, exercise, weight), an unread count, and a pop-up when something new arrives while the page is open.",
      "audience": "user",
      "status": "live",
      "layer": "fullstack",
      "files": [
        "public/notify.js",
        "netlify/lib/notify.mjs"
      ],
      "services": [
        "Netlify Blobs"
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
        "netlify/lib/notify.mjs",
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
        "netlify/lib/notify.mjs",
        "netlify/functions/notifications.mjs"
      ],
      "services": [
        "Web Push (VAPID)",
        "Netlify Blobs"
      ],
      "addedOn": "2026-11-07",
      "notes": "On iPhone the app must be added to the Home Screen first."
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
        "netlify/lib/fireflies.mjs",
        "netlify/functions/fireflies-webhook.mjs"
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
        "netlify/functions/card-art.mjs",
        "netlify/functions/feedback-photo.mjs",
        "netlify/functions/feedback.mjs"
      ],
      "addedOn": "2026-11-08"
    },
    {
      "id": "sec-internal-token",
      "name": "Internal import token",
      "category": "Security & Privacy",
      "description": "Only functions on the site can start the background import: they send a token derived (SHA-256) from the Fireflies key, compared in constant time.",
      "audience": "internal",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/lib/fireflies.mjs",
        "netlify/functions/fireflies-import-background.mjs"
      ],
      "envVars": [
        "FIREFLIES_API_KEY"
      ],
      "addedOn": "2026-10-25"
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
        "netlify/lib/shared-doc.mjs",
        "public/sw.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "sec-secrets-in-env",
      "name": "Secrets in environment variables",
      "category": "Security & Privacy",
      "description": "API keys live only in Netlify environment variables (.env is git-ignored); the VAPID private key stays in Blobs on the server.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        ".gitignore",
        "netlify/lib/notify.mjs"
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
        "netlify/lib/shared-doc.mjs",
        "netlify/functions/daily.mjs",
        "netlify/functions/fitness.mjs",
        "netlify/functions/insurance.mjs"
      ],
      "addedOn": "2026-10-24"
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
        "netlify/lib/shared-doc.mjs"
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
        "netlify/functions/card-art.mjs",
        "netlify/functions/feedback-photo.mjs"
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
      "description": "The front end is plain HTML, CSS and ES modules served as-is; only functions are bundled (esbuild).",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "netlify.toml",
        "public/index.html"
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
      "description": "A small native app with no extra libraries that shows the live home page full screen, keeps localStorage, goes back through page history and opens other sites in the browser.",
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
        "public/index.html",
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
        "netlify/functions/trip.mjs"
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
        "netlify/functions/mcp.mjs",
        "netlify/lib/fireflies.mjs",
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
        "netlify/lib/shared-doc.mjs",
        "public/daily/daily.js",
        "public/app.js"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "log-server",
      "name": "Server logs",
      "category": "Analytics & Logging",
      "description": "Functions log failed backups, pushes, rate sources and Fireflies imports to the Netlify function logs; failures there never fail the change itself.",
      "audience": "developer",
      "status": "live",
      "layer": "backend",
      "files": [
        "netlify/lib/backups.mjs",
        "netlify/lib/notify.mjs",
        "netlify/functions/rate.mjs"
      ],
      "services": [
        "Netlify Functions"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "infra-android-ci",
      "name": "Android build and release workflow",
      "category": "Infrastructure & Deployment",
      "description": "GitHub Actions builds the APK for pull requests touching android/; on main it publishes a GitHub release and commits the APK to public/downloads/ for Netlify to serve.",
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
      "id": "infra-headers",
      "name": "Custom headers",
      "category": "Infrastructure & Deployment",
      "description": "APK served as an Android package download, sw.js with no-cache so updates apply at once, and manifests as application/manifest+json.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "netlify.toml"
      ],
      "addedOn": "2026-10-24"
    },
    {
      "id": "infra-env-config",
      "name": "Environment variables",
      "category": "Infrastructure & Deployment",
      "description": "Optional settings on Netlify: passcode, Claude, Fireflies, the connector key and a USDA key. Everything else (Blobs, VAPID keys) needs no setup.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "README.md",
        "netlify/lib/claude.mjs",
        "netlify/lib/fireflies.mjs",
        "netlify/functions/mcp.mjs"
      ],
      "envVars": [
        "TRIP_PASSCODE",
        "ANTHROPIC_API_KEY",
        "CLAUDE_MODEL",
        "FIREFLIES_API_KEY",
        "FIREFLIES_WEBHOOK_SECRET",
        "FITNESS_MCP_KEY",
        "FDC_API_KEY"
      ],
      "addedOn": "2026-10-24"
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
      "name": "Netlify hosting",
      "category": "Infrastructure & Deployment",
      "description": "netlify.toml publishes public/ and deploys netlify/functions/ (esbuild); functions set their own routes (config.path) such as /api/* and /mcp/:key.",
      "audience": "developer",
      "status": "live",
      "layer": "infra",
      "files": [
        "netlify.toml"
      ],
      "services": [
        "Netlify"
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
      "description": "npm run dev runs netlify dev with Functions and Blobs emulated (http://localhost:8888).",
      "audience": "developer",
      "status": "live",
      "layer": "tooling",
      "files": [
        "package.json"
      ],
      "services": [
        "Netlify CLI"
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
        "netlify/lib/backups.mjs"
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
        "netlify/functions/fitness.mjs"
      ],
      "notes": "Leftover references only."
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
        "netlify/functions/trip.mjs"
      ]
    }
  ],
  "changelog": [
    {
      "date": "2026-12-12",
      "summary": "Added the feature log (Settings → Feature log, FEATURES.md) covering every feature found in the codebase."
    }
  ]
};
