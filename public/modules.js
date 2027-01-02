// The app's modules: the parts that can be sold and switched on separately. Plain data, used
// by the pages (modules-client.js) and the server (server/lib/modules.mjs).
//
// Which modules an installation has is the MODULES setting on the Worker (wrangler.jsonc):
// "all", or a list such as "food,workouts". Home, Overview, Settings and 🔔 are always there.
//
// To add a module:
//   1. add it here, with the paths of its pages;
//   2. set `module: "<id>"` in config of its API handlers (server/functions/), and for
//      operations or connector tools it shares with others, OP_MODULE / TOOL_MODULE there;
//   3. give its items in life.js `module: "<id>"`.
// Links to the pages of a module that isn't included are hidden everywhere by themselves. For
// anything else that belongs to one, put data-module="<id>" on the element.
export const MODULES = [
  { id: "expenses", name: "Everyday expenses", icon: "💸", href: "/daily/", paths: ["/daily/"], about: "Spending, income, shared costs, cards and who owes whom" },
  { id: "food", name: "Food & weight", icon: "🥗", href: "/fitness/", paths: ["/fitness/"], about: "Calories, macros, water, weight and daily goals" },
  { id: "workouts", name: "Workouts", icon: "🏋️", href: "/workouts/", paths: ["/workouts/"], about: "Workout plans, sets and reps, timers and the muscles you train" },
  { id: "toilet", name: "Toilet log", icon: "🚽", href: "/toilet/", paths: ["/toilet/"], about: "Visits and Bristol types" },
  { id: "insurance", name: "Insurance", icon: "🛡️", href: "/insurance/", paths: ["/insurance/"], about: "Plans, premiums and when they're due" },
  { id: "travel", name: "Trip budget & journal", icon: "🗾", href: "/japan/", paths: ["/japan/", "/journal.html"], about: "A trip's spending, settling up and a journal" },
];

const IDS = MODULES.map((m) => m.id);

// "all" (or nothing set) -> every id; "food, workouts" -> those that exist.
export function parseModules(setting) {
  const text = String(setting ?? "").trim().toLowerCase();
  if (!text || text === "all") return [...IDS];
  const wanted = text.split(/[\s,]+/);
  return IDS.filter((id) => wanted.includes(id));
}

// The module a page belongs to, or null for the pages everyone has.
export const moduleOfPath = (path) => MODULES.find((m) => m.paths.some((p) => path.startsWith(p)))?.id ?? null;
