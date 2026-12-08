# Karstin & Lilin's apps

Shared, live-updating apps hosted on Netlify. The home page (https://japan-trip-budget.netlify.app/) is for everyday use:

- **Quick add:** 💸 Expense (with a Shared switch inside), 🍔 Food, ⚖️ Weight and 🚽 Poop each open the right app straight into its dialog, then come back to the home page with a confirmation. Exercise, income and payments are added from inside their apps.
- **📅 Habits:** a calendar on the home page for Karstin or Lilin (toggle at the top), by week or month. A day gets ✓ when both habits were kept (calories within the goal and a poop logged), ○ when one was, and stays grey otherwise. Underneath, Monthly (or Weekly) progress shows how many days so far each habit was kept, and both together. Tap a habit there to see it on its own (‹ goes back): ✓ met, ✕ not met, grey not logged, with Met / Not met / Not logged / Success rate totals. ‹ › changes the period, and tapping a day shows its calories, toilet visits and spending.
- **✨ What's new:** the ✨ button at the top right of the home page lists the latest features, newest first. Features you can understand from a picture show a screenshot (tap to enlarge) with where to find it; the rest have a ▶ Watch walkthrough that opens the real pages and spotlights each button in turn, with Play/Pause, Back, Next and 1x/2x (the player in `public/tour/tour.js` is adapted from the portfolio demos' product tour). Walkthroughs only open forms and switch tabs, never save. A feature stays marked New, and the ✨ button keeps a red dot, until its screenshot or walkthrough is opened or you tap **✓ Mark all as read**. To add a feature, put it at the top of `public/new/features.js` with either a `shot` (in `public/new/img/`) or a walkthrough in `public/tour/tours.js` under the same id.
- **Our apps:** a tab per app, opened with a tap. 💸 Expenses shows each person's spending this month and today, shared spending and who owes whom. 🍔 Food & fitness shows each person's calories left today and weight. 🗾 Japan trip links to the budget and journal. Each tab has links into its app.

- **🔔 Notifications:** whenever either of you adds an expense, shared expense, payment, food, exercise or weight (in the app or through Claude), a one-line summary like "Lilin added 500 kcal of Chicken rice for lunch" goes into the 🔔 list at the top of every page. It also pops up if the app is open, with a red count of what's new to you. In 🔔, **Turn on notifications** sends these to your phone even when the app is closed. Each person gets the other's additions, not their own. On iPhone, add the app to your Home Screen first and turn notifications on from there. This doesn't need setting up on Netlify: the keys are made and kept in Netlify Blobs on first use (`netlify/lib/notify.mjs`).

The apps themselves:

| App | Address |
|---|---|
| 💸 Everyday expenses | `/daily/` |
| 🍔 Food & fitness | `/fitness/` |
| 🗾 Japan trip budget and journal | `/japan/` (journal at `/journal.html`) |

Each app has a 🏠 button back to the home page. Installed on a phone from the home page, it's called **Our Apps**; installed from `/daily/` it's **Our Expenses**, and from `/japan/` it's **Japan Trip Budget**. The Android APK opens the home page.

## 🇯🇵 Japan trip budget (`/japan/`)

- **Add expense button:** pick the date, category and price (in ¥ or S$) and it's added to that day's total. New expenses always start on the Food category. The SGD (or yen) equivalent is shown as you type. On phones it's the round ＋ button in the corner.
- **SGD everywhere:** totals, daily averages, budget and each day's total are shown in both ¥ and S$. It follows the live market JPY→SGD rate, which `/api/rate` fetches from Coinbase's exchange-rate feed and refreshes every 5 minutes, so everyone sees the same rate. If Coinbase is unreachable it falls back to the daily ECB reference rate (frankfurter.dev), then open.er-api.com. You can also set a manual rate in Settings. All amounts, past ones included, are converted at the current rate.
- **Paid with:** each expense records 💵 cash (and whose cash) or 💳 card (which card). Cards are added once, inline or in Settings, with their owner and a limit (S$1,000 by default). The **Payments** panel shows each card's spending against its limit and how much each person paid by cash and card.
- **Card limit warnings:** while entering an expense, the dialog shows how much of the card's limit it will use. At 80% you get a warning, after saving and in a banner at the top of the page. Going over the limit needs a second click on Save.
- **Suica fares for everyone at once:** choose 🚃 **Suica** under "Paid with", enter the fare for one person, and tick whose Suica cards were used (everyone splitting the trip is ticked by default). The same fare is saved on each person's Suica as linked expenses, and the category switches to Transport. Editing one of them changes just that person's fare. Suica fares count as paid by their owner and are split evenly with card spending when settling up, and they don't count toward credit-card limits.
- **Shared card limits:** in Settings, set a card to "Shares limit with" another card (e.g. two cards on one account). They're then tracked against one limit, the lower of the two, with the warnings based on their combined spending.
- **After the trip:** the Budget card becomes **Settle up** (e.g. "¥15,872 · Karstin pays Lilin") when no budget is set, and the card-limit warnings stop. **💳 Cards & Suica** compares each card's recorded spending, including Suica top-ups paid with it, with the bank's **billed** amount (Settings → Cards; Amaze: Karstin S$825.66, Lilin S$1,141.48). It also lists each Suica, what topped it up and what was spent from it. If a card was billed more than recorded, Settle up says how much the owner would be owed if it was trip spending.
- **Cash pool & settle up:** records who put how much into the shared cash and who holds it. All cash expenses come from this pool and are filed under the holder, and so do expenses with no payment recorded. Cash spending, and the cash left at the end, are shared in proportion to what each person put into the pool. Card spending is split evenly between the people listed in Settings. The panel shows each person's share of the pool, their cash and card costs, and the transfers that settle up through the holder, with where each amount comes from. **Suica top-ups:** in Settings → Cash pool, set what each person's Suica was topped up with. Karstin's was topped up from the pool cash, so its fares count as pool cash, shared by pool share. Lilin's was topped up with her Amaze card, so its fares count as Amaze spending, split evenly and counted toward the Amaze limit. **Cash counted left:** enter the cash actually left (¥21,685 at the end of the trip). Settle-up then shares out that amount, and any gap from the recorded spending shows as "Spent but not entered" and is shared by pool share like other cash.
- **Edit expenses:** ✏️ in the breakdown changes an expense's date, category, price, note or payment.
- **Daily table:** one row per trip day and one column per category (Food, Transport, Lodging, …). It's read-only: click any amount to see the individual expenses behind it (note, who added it, ¥ and S$), and delete one if it was a mistake. Click a day's total to see everything spent that day. Clicking an empty cell opens Add expense for that day and category.
- **A short page:** the top cards and the daily table are always shown. The spending summary, payments, settle-up and recent changes each open from a row of buttons (📊 Summary, 💳 Payments, 🤝 Settle up, 🕒 Recent changes), one at a time, and the device remembers the last one opened. Payments shows ⚠️ when a card is near its limit, and the limit warning banner always stays visible.
- **Spending summary:** a big S$ total, a donut chart by category (hover or tap a slice for its amount), app-style category rows with each category's S$ and ¥ total, share and average per day, and a bar for each trip day (tap one to see that day's expenses).
- **Summary:** total spent (in ¥ and S$), average per day, budget left (set in S$) with a suggested daily allowance, your biggest day, and totals, averages and shares per category.
- **Live updates:** every change is saved to the server right away. Everyone who has the page open sees it within about 3 seconds, and the changed cell flashes. The **Recent changes** feed shows who changed what.
- **Settings:** trip name, dates, total budget, and live or manual exchange rate. You can add, rename, reorder or remove categories.
- **Export CSV** to download every expense (date, category, note, ¥, S$, who added it, how it was paid).

## Install on your phone

There are two ways, both linked from **⚙️ Settings → Install on your phone**. Either way you get the same live site, so everyone stays in sync.

- **Install the web app (Android and iPhone, no APK):** on Android, open the site in Chrome and tap **Install app** in Settings, or Chrome's **⋮ → Add to Home screen**. On iPhone, open it in Safari and tap **Share → Add to Home Screen**. This works because of `public/manifest.webmanifest`, the icons in `public/icons/`, and `public/sw.js`. The service worker only shows `offline.html` when there's no connection, and never caches the data.
- **Android app (APK):** download https://japan-trip-budget.netlify.app/downloads/japan-trip-budget.apk (or the [copy on GitHub](https://github.com/KarstinBok/Budget-Tracker/releases/latest/download/japan-trip-budget.apk)) on an Android 8+ phone and open it.
  - **If the download seems stuck at full size:** Chrome is waiting for you to confirm, because the file isn't from the Play Store. Open **⋮ → Downloads** and tap **Download anyway**.
  - **Installing:** if asked, allow Chrome to install unknown apps. New versions install over old ones.

### The Android app

The app (`android/`) is a small native wrapper with no extra libraries. It shows the live site full screen, so it always has the latest data and features and syncs with everyone else. Inside the app, exports (CSV, Markdown, backups) are saved to the phone's **Downloads** folder, and the journal's **Print** opens Android's print dialog, which can also save a PDF. Links to other sites open in the phone's browser.

GitHub Actions (`.github/workflows/android.yml`) builds the APK for every pull request that touches `android/`. On `main` it publishes the APK as a GitHub release and commits it to `public/downloads/`, so Netlify serves it from the site. The APK is signed with a fixed key kept in the repo (`android/app/trip-app.keystore`). It isn't secret: it only keeps the signature the same, so each new version can install over the last. For a Play Store release you'd sign with a private key stored as a GitHub secret instead.

## Backups

Every change to the expenses and the journal is also saved as a timestamped backup in a separate Netlify Blobs store (`japan-trip-backups`). A scheduled function (`backup-daily`) adds one more each day. The newest 300 backups of each are kept, plus the last one of every earlier day.

In **⚙️ Settings → Backups** you can:
- **Back up now** to save a copy immediately.
- **Download all data** to save the current expenses and journal as a JSON file on your device.
- See recent backups of the expenses or the journal, **download** any one, or **restore** it. Restoring replaces the current data for everyone, so it takes a second click. The current state is itself backed up first, so a restore can be undone by restoring the newer backup.

## Trip journal (`/journal.html`)

A second page, linked from the top of the budget page (📒 Journal), for writing up what happened on the trip and what you'd do differently next time.

- **Entries:** each has a date, a topic (Transport, Food & Drinks, Money, Planning & bookings, …), a title and a detailed write-up of any length. Long write-ups collapse behind "Show full write-up". Unsaved new entries are kept on your device, so a long draft isn't lost if you close the dialog.
- **Lessons learned:** attach any number of lessons to an entry, each marked ⚠️ *Avoid*, 💡 *Tip* or ✅ *Do again*. **Lessons to remember** at the top collects every lesson from every entry, filterable by kind and linked back to its entry.
- **Upload a transcript:** in the entry dialog, **📄 Upload transcript** takes a voice-note transcript (e.g. a Fireflies export as .txt, .docx, .pdf or .srt). Claude writes the title, topic and a summary, and sorts the lessons into Avoid, Tip and Do again, ready to check and save. **✨ Sort what I wrote** does the same for text already pasted into "What happened", keeping that text as it is. This needs an `ANTHROPIC_API_KEY` environment variable on Netlify (optionally `CLAUDE_MODEL` to pick the model, default `claude-sonnet-5-5`).
- **Pasted Fireflies notes:** if you paste a recording's **Notes** into "What happened" and save without lessons, each timestamped point, e.g. "Pack one clothing set (00:01)", becomes a lesson with its details attached, sorted into Avoid, Tip or Do again by its wording. This works without `ANTHROPIC_API_KEY` (`netlify/lib/notes.mjs`). Entries saved like this earlier are sorted once, the next time the journal loads.
- **Straight from Fireflies:** after each voice note you record in Fireflies, the journal adds it as an entry by itself, with the summary and sorted lessons, marked *From a Fireflies recording* and linked back to it. Only recordings made during the trip dates (⚙️ Settings on the budget page) **and** judged by Claude to be about the trip are added. Anything else, such as work calls or private conversations, is skipped, and nothing from it is stored apart from its id. **📼 Check Fireflies** picks up any trip recordings the automatic import missed.
- **Search and filter** entries by text or topic. Entries are grouped by trip day.
- **Shared and live:** everyone sees new and edited entries within a few seconds. If two people edit the same entry, the second save is refused with a message, and their text stays in the dialog so nothing is lost. Deleting an entry takes two clicks.
- **Keep it for next time:** **Export Markdown** downloads the lessons and the whole journal as one file, and **Print** prints every write-up in full.

## Everyday expenses (`/daily/`)

A separate tracker for Karstin and Lilin's day-to-day spending in Singapore dollars, built the same way as the trip budget (live sync, category buttons, tap-to-expand table, donut summary, backups). It has no journal and no transcript upload. Install it on a phone from `/daily/` as **Our Expenses**.

- **🏠 Home (what opens first):** the month's spending as a big total, with today and the average per day (or, on Shared, your share and what you paid). Below it, a bar chart of the last 6 months (tap a bar to pick a month), quick buttons for last month and this month, and every expense grouped by day, newest first. Each expense shows its category icon, labels (whose, which card, who paid, the split) and note; tap one to edit or delete it. Settle up appears as a short line when someone owes money. The **＋** button adds an expense, starting on the Food category. The bottom bar switches between 🏠 Home, 💰 Income, 📊 Overview (the cards, summary and daily table), 💳 Cards and ⚙️ Settings.
- **💰 Income:** each person's income for the month, their **🏠 fixed expenses** (rent, phone, insurance: every month, or only this month) and their **🐷 savings**, with a **surplus calculator** at the top: income − fixed expenses − savings − everyday spending (personal expenses plus your share of shared ones) = surplus. Savings come before the surplus: if there isn't enough, the surplus stays at S$0 and it says how much the savings or spending are short. A monthly fixed expense or savings counts from the month it was added; 🛑 Stop ends it from the month you're looking at and keeps it in the months before. Pick Both to see the two of you together, and ‹ › for other months.
- **👤 Personal** (`/daily/#personal`): each of you records your own expenses. Everyone can see them; the filter shows yours, the other person's, or both. Cards show the month's total, average per day, top category and the change from last month.
- **🤝 Shared** (`/daily/#shared`): expenses you split. Pick who paid and split equally or by custom %. **Settle up** shows who owes whom across all shared expenses and payments, and **💸 Record a payment** logs money paid back.
- **💳 Cards:** add each card in **⚙️ Settings → Cards** with whose it is and the categories it's for. When you add an expense, the card for that category is picked for you (your own first), and you can change it or pick 💵 Cash / other. Using the other person's card on a **personal** expense means owing them the whole amount, which shows in **Settle up** on both screens. On a **shared** expense, the card's owner counts as the one who paid. The 💳 Cards fold-out shows what each card is for and what went on it this month. A card with expenses on it can't be removed or given to someone else.
- **Daily spending table:** one row per calendar day with **today at the top**, a week at a time. Scroll down within the table for earlier days, across months, back to the first expense. **📅 Go to date** jumps to any day and **⬆ Today** comes back. The footer, which stays in view, totals the last 7 days with the average per day.
- **Imports:** past expenses from another app (e.g. a one-off Spendee CSV export) can be loaded by Claude with the `importItems` operation on `/api/daily`. It adds personal expenses with a stable key per row, so nothing is added twice, and `undoImport` removes a whole import.
- **Which card for what:** 💳 Cards shows a table of the card each of you usually uses for each kind of spending (dining, flights and accommodation, daily contactless and transport, overseas, online shopping, big-ticket items). Your own column is highlighted. Edit, add or remove rows in ⚙️ Settings → Which card for what.
- **Months and averages:** on 🏠 Home, a scrolling row has a button for every month with spending, and the chart pages back six months at a time with ‹ ›. The pills show the selected month's average per day and the **average per month** over all complete months. 📊 Overview → **📅 Months** lists every month with its total, average per day, number of expenses and ▲▼ against the monthly average; tap one to see it.
- **📈 Invest:** a separate tracker for money put into investments, savings and paying off debt. Each entry has a kind (stocks & ETFs, robo-advisor, fixed deposit / T-bills / SSB, savings account, CPF / SRS top-up, insurance, crypto, other), where it went (e.g. IBKR, Syfe) and whose it is. Every investment counts toward the 🌱 long-term goal. The screen shows what went in this month against the monthly target (40% of income), this year so far, the all-time total, each goal against its benchmark, all-time totals by kind, and the month's entries (tap one to edit). It's also under **📈 Invest** in the add dialog, and `/daily/#invest` opens it. **Expenses in an investment category** (any category set to debt, short-term or long-term in ⚙️ Settings → Categories; **Syfe** and **Investment** are set to long-term) aren't spending: they're left out of the spending totals, charts, daily table, months and the home page, and show instead in 📈 Invest's **Investment summary** for the month (marked 🧾 From expenses; tap one to edit it). They still count toward card totals and settle up.
- **Budget check (📊 Overview, Personal):** a table comparing each budget group with its benchmark, a share of the month's income: 🏠 non-negotiables 55%, 🎉 surplus 5%, 💳 debt (or investment if no debt) 10%, 🐷 short-term savings / investment 15% and 🌱 long-term savings / investment 15%. Each row shows the benchmark, what was actually spent or put aside (with the categories and kinds of investment behind it), its share of income, and a status: **⚠️ Over by** when spending in non-negotiables or surplus goes past its benchmark, **left** while under it, and **to go** / **✅ On target** for the saving groups. The total row shows how much of the income is spent, saved, and not yet used. It follows the person filter: each person counts their own expenses plus their share of shared ones.
  - **Income** for the check is the month's salary recorded as 💰 Income, plus gifts, winnings and other income; transfers and refunds don't count, since they're money paid back. In a month with no salary recorded, the take-home pay set in ⚙️ Settings → Budget check is used instead.
  - **Which group a category is in** is set in ⚙️ Settings → Categories. To start with, Food & Drinks, Groceries, Transport, Bills & Home and Health are non-negotiables, and Shopping, Fun and Other are surplus. Any other category starts as a non-negotiable. A category can also count toward a saving group (e.g. a loan repayment category toward debt).
- Browse months with ‹ › (for the cards and summary). **⚙️ Settings** renames people (their expenses follow), edits categories, and downloads a CSV or all data. Every change is backed up like the trip data (`daily-v1`).

## Food & fitness (`/fitness/`)

A calorie and macro diary for Karstin and Lilin, in the same app as the everyday expenses (🍔 Food & fitness tab), built like the big calorie-counting apps. Each person has their own diary; you can switch to see the other's.

- **📒 Diary:** each day in four meals (🌅 Breakfast, 🍱 Lunch, 🍎 Snacks, 🍲 Dinner), plus 🏃 Exercise and ⚖️ Weight. The top shows **Goal − Food + Exercise = Remaining** calories, and protein, carbs and fat against their goals. Tap a food to edit, move or delete it.
- **💧 Water:** on the diary, under Exercise. Tap ✏️ Other for any amount. In ✏️ Other, tick *Save as a button for next time* and give it a name (e.g. Mug, 350 ml) to add your own one-tap button; each person has their own, up to 12, and ✕ removes one. A bar shows the day's water against the goal (2,000 ml unless set in 🎯 Goals), and each drink can be deleted with 🗑. Claude can log it too (`log_water`), and `get_food_diary` includes the day's water. It isn't on the home page and doesn't send notifications.
- **Adding food in the app:** pick the meal, then
  - **🕒 Recent:** foods either of you logged before (shared, marked with whose they were), one tap to add again. **✏️ Manual:** type the numbers in.
  - Everything lands in a **Check before logging** list first, where you can untick items, change the portion (× 0.5, × 2) or any number.
- **🎯 Goals:** sex, year of birth, height, current and goal weight, weekly goal (lose or gain up to 1 kg a week) and activity level set the daily calorie goal (Mifflin-St Jeor, never below 1,200 kcal for women or 1,500 for men), or set your own. Macros are a % split of calories (30/40/30 to start). **Make up for going over** lowers the goal for the rest of that week only (Monday to Sunday); every Monday starts fresh.
- **Exercise:** pick an activity and the minutes; calories burned are worked out from your weight, or enter your watch's number. Exercise calories are added back to the day's goal.
- **🏋️ Workouts:** a gym log per person. **＋ Log a workout** (or the ＋ button on this tab): name it (e.g. Legs), then add each exercise and its sets as kg × reps (leave kg blank for bodyweight). ＋ Set copies the set before. Typing an exercise you've done before shows last time's sets, with **Same again** to copy them, and puts last time's numbers in the empty boxes. A new workout is kept on the phone as you go, so the dialog can be closed between sets; **Discard** throws it away. Recent workouts can be edited, deleted, or done again with 🔁 (today, with the same exercises and numbers). **Your exercises** lists each exercise's last sets and 🏆 best set; tap one for its full history. With the minutes filled in, the workout's calories (worked out from your weight, or your watch's number) also appear under 🏃 Exercise in the diary; deleting that row there keeps the sets. **⚙️ Machine settings:** each exercise has a settings note (e.g. "Seat 5, back pad 3"). Typing an exercise you've done before fills in the latest settings, and they show under the exercise in Recent workouts, Your exercises and its history. Next to it, **Unloaded resistance** records the machine's own resistance in kg with nothing added; it also fills in from last time and shows as "⚙️ Seat 5 · unloaded 12.5 kg". The kg in each set stays what you added. Claude sees and can log them through the connector too. **How it felt and notes:** under each exercise's sets, tap 😌 **Easy**, 🙂 **Medium** or 😣 **Hard** (tap again to clear), and use the 📝 notes box for anything else (e.g. "watch posture next time"). Next time you add that exercise, Last time shows "Felt easy → go up" (medium → stay the same, hard → go down), your notes and that workout's own note (🗒), to help pick today's weight. A 🔁 repeat starts with these empty; editing keeps them. **🏃 Treadmill / cardio:** the second button under the exercises adds a cardio entry (named Treadmill; rename it for a bike or rower) with minutes, distance, average speed, incline, average and max heart rate, and calories, instead of sets. Take distance, speed and incline from the treadmill's screen and heart rate and calories from the watch (a watch's indoor distance and the treadmill's hand grips aren't reliable). Distance or speed is worked out from the other and the minutes; blank calories are worked out from speed, incline and your weight (ACSM walking and running equations). The workout's minutes and calories include it: cardio calories plus weight training for the rest of the time. Typing an exercise that was cardio last time switches it to cardio, and Same again copies the time, distance, speed and incline. **At the gym:** ▶ **Start timer** shows how long you've been going (its minutes are used when you save, if you don't type them). Tap ✓ after each set (empty boxes take last time's numbers) and a **rest timer** counts down (90 s to start; −15s / +15s change it and are remembered, Skip ends it); when it ends the phone vibrates, beeps and shows a toast (a notification if the page is hidden and notifications are on). The first ✓ starts the workout timer if it isn't running. **One at a time** shows only the exercise you're on, with ‹ › and a Next button once its sets are done; **All** shows them all. The screen is kept awake while the timer runs. **10 seconds before a rest ends** you get a heads-up ("⏱ 10 seconds left · Next: Squat, set 2 · 40 kg × 8"): a vibration and toast when the app is on screen, or a phone notification when you've switched away from it. In the Android app that's an Android alarm (`RestAlarmReceiver`, set through `AndroidBridge.scheduleRest`; Android 13+ asks once to allow notifications). In the browser or installed web app it's a push sent by the server (`/api/rest-timer` and `rest-timer-background`, which waits until then), scheduled when the page is hidden and cancelled when you're back, so 🔔 notifications must be turned on for that phone; the rest timer says so if they aren't. Timers live in the phone's draft, so they keep going if the dialog is closed. Claude can log workouts too through the connector (log_workout, get_workouts, delete_workout), e.g. from a screenshot of another workout app or "what did I squat last time?".
- **📈 Progress:** a **calorie overview** by **Day, Week or Month** (food eaten, exercise, net, goal on logged days, over or under, average a day; a day splits by meal, a week by day, a month by week, with ‹ › to go back), current and goal weight with an estimated date, the daily goal, the last 7 days' average, a weight chart with the goal line (1 month, 3 months, 1 year), calories for the last 14 days against the goal, and every weigh-in.
- **📷 Photos and descriptions go through the Claude app**, with no API key or extra cost. Send Claude a photo of your meal (or its label), or describe it, and say whose meal it is, e.g. "log this to my lunch". Claude splits each dish into ingredients and estimates each one's weight from the photo. It then looks each up per 100 g, scales it to the weight, shows you the breakdown and logs it to the diary through the **Food diary connector** (`netlify/functions/mcp.mjs`). The connector has tools to read a day, log food, weight and exercise, delete a food or exercise, and search USDA FoodData Central and Open Food Facts. The same connector also logs 🚽 toilet visits ("log a poop for Lilin, type 4") and 💸 everyday expenses ("I spent $12.50 on lunch", "Lilin paid $80 for groceries, split it", or a receipt photo), and can read them back ("how much did I spend on food this month?"); these show in the Toilet and Expenses apps as added by Claude. Foods logged this way show 💬 in the app, with their ingredients and sources. You can also ask things like "how many calories do I have left today?"
- **Setting up the connector (once):**
  1. On Netlify, add the environment variable `FITNESS_MCP_KEY`: a long random password of at least 16 characters (e.g. from a password manager). Optionally add `FDC_API_KEY`, a free USDA key from [api.data.gov](https://api.data.gov/signup/); without it the shared `DEMO_KEY` allows only a few lookups an hour. Then redeploy.
  2. In Claude (claude.ai, **Settings → Connectors → Add custom connector**), name it *Food diary* and give the URL `https://japan-trip-budget.netlify.app/mcp/<your FITNESS_MCP_KEY>`. It then works in the Claude app on your phone too.
  The key in the URL is what protects the diary, so keep the URL private. To change it, set a new `FITNESS_MCP_KEY`, redeploy and update the connector. The diary is backed up like the other data (`fitness-v1`).
- **Nutrition from Gemini (optional):** add `GEMINI_API_KEY` on Netlify (a free key from [Google AI Studio](https://aistudio.google.com/apikey)) and redeploy. You still chat with Claude the same way: Claude looks at the photo and estimates each item's weight, then the connector's `gemini_nutrition` tool asks Gemini, which searches Google for the nutrition and scales it to those weights. Claude logs Gemini's numbers as given, with its sources (`netlify/lib/gemini.mjs`). If Gemini fails or its free limit runs out, Claude falls back to USDA, Open Food Facts and web search, and says so. `GEMINI_MODEL` is optional (default `gemini-3.5-flash-lite`). Without the key the connector works as before.
- **📱 Telegram bot (photo → Gemini → diary):** send the bot a photo of your meal, or describe it, and Gemini looks at the photo itself, estimates each item's weight, searches Google for the nutrition and logs it to your diary. The bot replies with the breakdown and sources, the calories left today, and **↩️ Undo** / **📒 Open diary** buttons. A caption helps: a weight or portion ("200 g rice", "half"), the place ("McDonald's"), the meal ("lunch"), the day ("yesterday") or "for Lilin"; without one, the meal comes from the time of day (Singapore time). Code: `netlify/functions/telegram-webhook.mjs`, `telegram-background.mjs`, `netlify/lib/telegram.mjs`.
- **Setting up the Telegram bot (once):**
  1. In Telegram, message **@BotFather**, send `/newbot` and follow the steps. It gives you the bot's token.
  2. On Netlify, add `TELEGRAM_BOT_TOKEN` (that token), `TELEGRAM_WEBHOOK_SECRET` (any long random password, letters, digits, `_` and `-` only) and `GEMINI_API_KEY` (above). Redeploy.
  3. Connect the bot to the site: open https://japan-trip-budget.netlify.app/api/telegram in a browser. It uses the token and secret saved on Netlify and should answer `"connected": true` with the bot's name.
  4. Each of you sends the bot any message. It replies with your Telegram id. Add `TELEGRAM_USERS` on Netlify, e.g. `123456789:Karstin,987654321:Lilin`, and redeploy. Messages from anyone else are ignored.

## How it works

| Piece | Where |
| --- | --- |
| Static front-end (no build step): budget page and journal | `public/` |
| API: `GET/POST /api/trip` | `netlify/functions/trip.mjs` |
| API: `GET /api/rate` (live ¥ per S$1) | `netlify/functions/rate.mjs` |
| API: `GET/POST /api/journal` | `netlify/functions/journal.mjs` |
| API: `POST /api/categorize` (transcript → entry draft, via Claude) | `netlify/functions/categorize.mjs` |
| Fireflies webhook (`POST /api/fireflies-webhook`), "Check Fireflies" (`POST /api/fireflies-sync`) and the background import | `netlify/functions/fireflies-*.mjs`, `netlify/lib/fireflies.mjs` |
| Claude prompt for turning a transcript into an entry | `netlify/lib/claude.mjs` |
| API: `GET/POST /api/backups` (list, download, restore, back up now) | `netlify/functions/backups.mjs` |
| Daily scheduled backup | `netlify/functions/backup-daily.mjs` |
| Backup storage and pruning | `netlify/lib/backups.mjs` |
| Shared sync logic for both APIs (ETag compare-and-swap) | `netlify/lib/shared-doc.mjs` |
| Helpers shared by both pages | `public/common.js` |
| Storage | [Netlify Blobs](https://docs.netlify.com/blobs/overview/), store `japan-trip` |

The whole trip is stored as one JSON document, with each expense as its own item. Each change is sent as a small operation, such as "add ¥1,200 to Food on Nov 3". The server applies it to the latest stored copy using an ETag compare-and-swap and retries if another write got there first. That way, two people adding expenses at the same moment don't overwrite each other. Browsers poll for a newer version every 3 seconds (every 20 seconds when the tab is hidden).

## Deploy to Netlify

1. In Netlify, go to **Add new site → Import an existing project** and pick this repo and branch.
   The settings come from `netlify.toml`: publish directory `public`, functions in `netlify/functions`, no build command.
2. Deploy. Netlify Blobs works automatically, with no database to set up.
3. Share the site URL with the group. Everyone enters their name the first time they open it.
4. Open **⚙️ Settings** to set the real trip dates and budget.

### Optional: transcripts and Fireflies

Add these under **Site configuration → Environment variables**, then redeploy:

| Variable | What it's for |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude, which writes the summaries and sorts the lessons (console.anthropic.com) |
| `FIREFLIES_API_KEY` | Reading your recordings (Fireflies → Settings → Developer settings → API key) |
| `FIREFLIES_WEBHOOK_SECRET` | Any long random text; the same value goes in the Fireflies webhook below |

Then in Fireflies, open **app.fireflies.ai/integrations/api/webhook** and set:
- **Webhook URL:** `https://japan-trip-budget.netlify.app/api/fireflies-webhook`
- **Signing secret:** the same value as `FIREFLIES_WEBHOOK_SECRET`
- **Event subscriptions:** `meeting.transcribed`

Save and use **Send Test Event**. Then tap **📼 Check Fireflies** on the journal once to bring in recordings made before the webhook was set up.

### Optional: protect it with a passcode

By default, anyone with the URL can view and edit. To require a shared passcode, go to **Site configuration → Environment variables**, add `TRIP_PASSCODE` with your chosen value, then redeploy. Visitors are asked for it once, and it's remembered on their device.

## Run locally

```bash
npm install
npx netlify-cli dev     # http://localhost:8888, with Functions + Blobs emulated
```
