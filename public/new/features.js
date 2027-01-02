// ✨ What's new: the latest features, newest first. Add new ones at the top. Each has either
// `shot` (a screenshot in /new/img/ and `where` to find it) when a picture is enough, or `page`
// and a walkthrough with the same id in /tour/tours.js that spotlights the real buttons.
// `id` must be unique and never change: the ✨ button at the top right of the home page shows a dot until the newest
// id has been seen on this phone.

export const FEATURES = [
  {
    id: "workout-moves",
    shot: "/new/img/workout-moves.jpg",
    where: "🏋️ Workouts: ▶ Start on a plan, or tap an exercise",
    date: "2027-01-02",
    app: "🏋️ Workouts",
    title: "Follow along: an animation of every exercise in the plans",
    why: "In the middle of the workout screen, a little person now does the exercise with you, with the working muscles in green and what to do at each moment underneath (“Sit back and down”, “Push up through your heels”). Tap it to pause. Holds like the plank stay in position while the timer counts. To look one up before you start, tap it in a plan or under Your exercises.",
  },
  {
    id: "workouts-module",
    shot: "/new/img/workouts-module.jpg",
    where: "🏋️ Workouts in the bottom bar",
    date: "2027-01-02",
    app: "🏋️ Workouts",
    title: "Workouts has its own page, with plans to choose from and the muscles you work",
    why: "Workouts moved out of Food into its own page. Choose from 8 plans, at home or at the gym, and tap ▶ Start; your choice is remembered. Every exercise now has a little body beside it with the muscles it works lit up: bright for the main ones, pale for the ones that help. Your past workouts are all still there, and their calories still count in the food diary.",
  },
  {
    id: "workout-focus",
    shot: "/new/img/workout-focus.jpg",
    where: "🏋️ Workouts: ▶ Start on a plan, or ＋ Log a workout → ▶ Start workout",
    date: "2027-01-01",
    app: "🏋️ Workouts",
    title: "One exercise at a time, full screen",
    why: "Tap ▶ Start workout and the screen shows just the exercise you're on: a ring for your sets, last time's numbers, − / + for reps and weight, and what's next at the top. Tap ✓ Complete set and the ring counts down your rest. Circuits work the same way, round by round. ⏭ skips, ↩ undoes the last set and ☰ shows the whole list.",
  },
  {
    id: "workout-calendar",
    shot: "/new/img/workout-calendar.jpg",
    where: "🏋️ Workouts, and the 🏋️ Workouts tab on the Habits calendar",
    date: "2026-12-18",
    app: "🏋️ Workouts",
    title: "A workout calendar",
    why: "See your month of exercise at a glance: each day shows what kind of exercise you did instead of a tick, drawn as little icons for upper body, glutes & legs, abs, a run, the treadmill, cycling, swimming, yoga, badminton and more. Tap a day on the Workouts screen to see its workouts. The Habits calendar on the Overview has a 🏋️ Workouts tab too, with your workout and rest days.",
  },
  {
    id: "plus-quick-add",
    page: "/home/", // where its walkthrough (/tour/tours.js) starts
    date: "2026-12-10",
    app: "🏠 Home",
    title: "Quick add from the ＋",
    why: "The quick-add buttons are now behind the round ＋ in the middle of the bottom bar on Home and the Overview: tap it and pick Expense, Food, Weight, Exercise, Income, a payment or Poop. The ＋ in Expenses works the same way, with Expense, Income, Record a payment and Investment.",
  },
  {
    id: "recommended-rest",
    shot: "/new/img/exercise-rest.jpg", // the rest timer, same screenshot
    where: "🏋️ Workouts → ＋ Log a workout: tick ✓ on a set",
    date: "2026-12-09",
    app: "🏋️ Workouts",
    title: "Rest timers that fit the exercise",
    why: "The rest after each set now follows the usual guidance: about 3 minutes after heavy squats or presses, around 1.5 minutes after curls or leg extensions, 45 seconds for core, and a bit longer when the weight is near your best or it felt hard. The reason shows under the timer. Your −15s / +15s are remembered for each exercise.",
  },
  {
    id: "exercise-rest",
    shot: "/new/img/exercise-rest.jpg", // a screenshot is enough for this one
    where: "🏋️ Workouts → ＋ Log a workout: finish an exercise's last set",
    date: "2026-12-09",
    app: "🏋️ Workouts",
    title: "A timer between exercises",
    why: "When you tick the last set of an exercise (or ✓ Done on the treadmill), a longer countdown starts for moving to the next machine, showing what's next (3 minutes to start; −15s / +15s and it remembers, separately from your rest between sets). In One at a time it also jumps to the next exercise so you can set it up.",
  },
  {
    id: "rest-heads-up",
    shot: "/new/img/workout-timers.jpg", // the rest timer, same screenshot
    where: "🏋️ Workouts: start a rest, then switch to another app",
    date: "2026-12-07",
    app: "🏋️ Workouts",
    title: "A heads-up 10 seconds before your rest ends",
    why: "Switch to another app between sets and your phone still buzzes with a notification 10 seconds before the rest is over, showing your next set. In the Android app, update to the latest version and allow notifications; in the installed web app, turn on 🔔 notifications.",
  },
  {
    id: "machine-settings",
    shot: "/new/img/machine-settings.jpg", // a screenshot is enough for this one
    where: "🏋️ Workouts → ＋ Log a workout, under each exercise's name",
    date: "2026-12-07",
    app: "🏋️ Workouts",
    title: "Note your machine settings",
    why: "Write down the seat height, pin or pad position for each exercise. Next time you do it, the settings fill themselves in.",
  },
  {
    id: "workout-timers",
    shot: "/new/img/workout-timers.jpg", // a screenshot is enough for this one
    where: "🏋️ Workouts → ＋ Log a workout",
    date: "2026-12-07",
    app: "🏋️ Workouts",
    title: "Workout timer, rest timer and one exercise at a time",
    why: "Tap ▶ Start timer when you begin. Tap ✓ after each set and a rest countdown starts (−15s / +15s / Skip, and it remembers your rest), then your phone buzzes and beeps when it's time for the next set. Choose One at a time to see just the exercise you're on, with ‹ › to move between them. The timer's minutes are used when you save.",
  },
  {
    id: "gym-workouts",
    shot: "/new/img/gym-workouts.jpg", // a screenshot is enough for this one
    where: "🏋️ Workouts",
    date: "2026-12-04",
    app: "🏋️ Workouts",
    title: "Log your gym workouts: sets, reps and kg",
    why: "No more screenshots from another app. Log each exercise's sets as you go (it's kept on your phone between sets), see what you lifted last time, tap 🔁 to do a workout again, and see your best set of each exercise. Add the minutes and the calories go into the diary too.",
  },
  {
    id: "habits-calendar",
    shot: "/new/img/habits-calendar.jpg", // a screenshot is enough for this one
    where: "🏠 Home, under Today. Tap a day for its details",
    date: "2026-11-25",
    app: "🏠 Home",
    title: "Habits: a ✓ when both are done",
    why: "The home calendar ticks a day when calories stayed within the goal and you pooped (○ when only one), switches between week and month, and shows how many days each habit was kept. Tap Calories or Poop in the progress list to see one habit on its own: ✓ met, ✕ not met, with its success rate.",
  },
  {
    id: "home-redesign",
    shot: "/new/img/home-redesign.jpg",
    where: "🏠 Home",
    date: "2026-11-25",
    app: "🏠 Home",
    title: "A brighter home page on one screen",
    why: "Coloured cards and buttons, everything on one screen, a Home tab in the bottom bar, and the next insurance payment as a line in Spending.",
  },
  {
    id: "shared-switch",
    page: "/overview/", // where its walkthrough (/tour/tours.js) starts
    date: "2026-11-25",
    app: "💸 Expenses",
    title: "Shared expenses from the same Expense form",
    why: "No separate Shared expense button any more: mark any expense as shared while you add it.",
  },
  {
    id: "calorie-overview",
    shot: "/new/img/calorie-overview.jpg", // a screenshot is enough for this one
    where: "🍔 Food → 📈 Progress → Calorie overview",
    date: "2026-11-23",
    app: "🍔 Food & weight",
    title: "Calorie overview by day, week or month",
    why: "See what you ate and burned over a whole week or month against your goal.",
  },
  {
    id: "make-up-week",
    shot: "/new/img/make-up-week.jpg", // a screenshot is enough for this one
    where: "⚙️ Settings → 🎯 Goals",
    date: "2026-11-23",
    app: "🍔 Food & weight",
    title: "Make up for a big day within the week",
    why: "Going over lowers the rest of the week's goal a little, and every Monday starts fresh.",
  },
  {
    id: "exercise-and-alerts",
    shot: "/new/img/exercise-and-alerts.jpg", // a screenshot is enough for this one
    where: "⚙️ Settings → 🎯 Goals. For the alert, also tap 🔔 → Turn on notifications",
    date: "2026-11-16",
    app: "🍔 Food & weight",
    title: "Exercise calories and over-the-limit alerts",
    why: "Choose whether exercise earns extra calories, and get a nudge on your phone when you go over.",
  },
  {
    id: "income-surplus",
    page: "/daily/",
    date: "2026-11-15",
    app: "💸 Expenses",
    title: "Income tab: fixed bills, savings and your surplus",
    why: "Work out what's left each month after bills, savings and spending.",
  },
  {
    id: "favourites-recipes",
    page: "/fitness/",
    date: "2026-11-15",
    app: "🍔 Food & weight",
    title: "Favourites first, and recipes in their own tab",
    why: "Log the things you eat every day in one tap.",
  },
  {
    id: "feedback-screenshots",
    shot: "/new/img/feedback-screenshots.jpg", // a screenshot is enough for this one
    where: "⚙️ Settings → 💬 Feedback",
    date: "2026-11-14",
    app: "⚙️ Settings",
    title: "Feedback with screenshots you can mark up",
    why: "Show exactly what's wrong instead of describing it.",
  },
  {
    id: "today-glance",
    shot: "/new/img/today-glance.jpg", // a screenshot is enough for this one
    where: "🏠 Home, at the top",
    date: "2026-11-14",
    app: "🏠 Home",
    title: "Today at a glance",
    why: "The home page opens on today's calories and spending for both of you.",
  },
  {
    id: "record-income",
    page: "/daily/",
    date: "2026-11-12",
    app: "💸 Expenses",
    title: "Record money coming in",
    why: "Transfers from friends, winnings, pay, gifts and refunds sit next to your spending.",
  },
  {
    id: "who-and-map",
    shot: "/new/img/who-and-map.jpg", // a screenshot is enough for this one
    where: "⚙️ Settings. You can also tap 👤 at the top of any page",
    date: "2026-11-10",
    app: "⚙️ Settings",
    title: "Who's using this phone, light or dark, and the app map",
    why: "Everything you add goes under the right person, and you can always find your way around.",
  },
  {
    id: "cards-accounts",
    page: "/daily/",
    date: "2026-11-10",
    app: "💸 Expenses",
    title: "Cards and accounts, with pictures",
    why: "Bank accounts, PayNow and e-wallets sit alongside cards, and each card can show its real picture.",
  },
  {
    id: "toilet-insurance",
    page: "/overview/",
    date: "2026-11-09",
    app: "🚽 Toilet · 🛡️ Insurance",
    title: "Toilet log and insurance tracker",
    why: "Two new apps on the home page's bottom bar.",
  },
];
