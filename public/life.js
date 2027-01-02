// The parts of our life the home page (/) is organised into, and what's in each one.
// Used by the home page and the category pages (/category/?c=finances).
//
// An item with `href` is a live app or page and opens it. An item without one hasn't got
// data in the apps yet: its page shows an empty preview of how it will look, from `kind`
// and `cols` (a table's columns, a list's fields, a checklist, a recipe or a board).
// To add a page later, give the item an href; to add a new item, add a line here. An item of a
// module (modules.js) shows only when it's included.

import { moduleOfPath } from "/modules.js";
import { hasModule } from "/modules-client.js";

const ALL = [
  {
    id: "finances", name: "Finances", icon: "💰", tint: "gold",
    blurb: "Income, monthly bills, banks and the HDB loan.",
    groups: [{ items: [
      { id: "daily", name: "Everyday expenses", icon: "💸", href: "/daily/", note: "Spending, shared costs and who owes whom" },
      { id: "buincome", name: "Buincome (monthly)", icon: "💵", kind: "table", cols: ["Month", "Karstin", "Lilin", "Total"] },
      { id: "fixed", name: "Monthly fixed expenditure", icon: "🧾", kind: "table", cols: ["Item", "Amount", "Paid by", "Due"] },
      { id: "buincome-summary", name: "Buincome summary", icon: "📊", kind: "table", cols: ["Year", "Income", "Spent", "Saved"] },
      { id: "banks", name: "UOB or OCBC (Dec '25)", icon: "🏦", kind: "compare", cols: ["", "UOB", "OCBC"] },
      { id: "hdb-financing", name: "HDB financing", icon: "🏢", kind: "table", cols: ["Item", "Amount", "Notes"] },
      { id: "transfers", name: "Income transfer tracker", icon: "🔁", kind: "table", cols: ["Date", "From", "To", "Amount"] },
    ] }],
  },
  {
    id: "insurance", name: "Insurance", icon: "🛡️", tint: "blue",
    blurb: "Our plans, what they cost and when they're due.",
    groups: [{ items: [
      { id: "plans", name: "Insurance plans", icon: "📋", href: "/insurance/", note: "Every plan, premiums and payment dates" },
      { id: "hospital", name: "Hospital plan costing", icon: "🏥", kind: "compare", cols: ["", "Plan A", "Plan B"] },
      { id: "fd", name: "Fixed deposit payout", icon: "🪙", kind: "table", cols: ["Bank", "Principal", "Rate", "Matures"] },
      { id: "summary", name: "Insurance summary", icon: "🗂️", kind: "table", cols: ["Cover", "Karstin", "Lilin"] },
    ] }],
  },
  {
    id: "fitness", name: "Health & fitness", icon: "💪", tint: "pink",
    blurb: "Food, weight, workouts and runs.",
    groups: [{ items: [
      { id: "food", name: "Food & weight", icon: "🥗", href: "/fitness/", note: "Calories, macros and water" },
      { id: "workouts", name: "Workouts", icon: "🏋️", href: "/workouts/", note: "Plans, sets and reps, muscles worked" },
      { id: "weight", name: "Weight & body tracker", icon: "⚖️", href: "/fitness/#progress", note: "Weight over time" },
      { id: "toilet", name: "Toilet log", icon: "🚽", href: "/toilet/", note: "Visits and Bristol types" },
      { id: "runs", name: "Run log", icon: "🏃", module: "workouts", kind: "table", cols: ["Date", "Who", "km", "Time", "Pace"] },
      { id: "schedule", name: "Workout schedule", icon: "🗓️", module: "workouts", kind: "table", cols: ["Day", "Karstin", "Lilin"] },
    ] }],
  },
  {
    id: "travels", name: "Travels", icon: "✈️", tint: "sky",
    blurb: "Trip plans, budgets and journals.",
    groups: [{ items: [
      { id: "japan", name: "Japan trip", icon: "🗾", href: "/japan/", note: "Budget, cards and settle up" },
      { id: "journal", name: "Japan journal", icon: "📔", href: "/journal.html", note: "Day by day" },
      { id: "plan", name: "Travel plan", icon: "🧭", kind: "list", cols: ["Trip", "When", "Status"] },
      { id: "shanghai", name: "Shanghai 2026 expenses", icon: "🇨🇳", kind: "table", cols: ["Date", "Item", "Category", "S$"] },
      { id: "australia", name: "Australia 2026 expenses", icon: "🇦🇺", kind: "table", cols: ["Date", "Item", "Category", "S$"] },
      { id: "jb", name: "JB 2026 expenses", icon: "🇲🇾", kind: "table", cols: ["Date", "Item", "Category", "S$"] },
    ] }],
  },
  {
    id: "events", name: "Big events", icon: "🎉", tint: "rose",
    blurb: "The BTO and reno, and the wedding.",
    groups: [
      { name: "Reno", icon: "🏠", items: [
        { id: "appliances", name: "Appliances cost", icon: "🔌", kind: "table", cols: ["Appliance", "Brand", "Price", "Bought"] },
        { id: "bureno", name: "BURENO budget tracker", icon: "🧮", kind: "table", cols: ["Item", "Budget", "Spent", "Left"] },
        { id: "miro", name: "Miro board", icon: "🧩", kind: "board", cols: ["Living", "Kitchen", "Bedroom"] },
        { id: "bto", name: "BTO analysis 2022", icon: "📐", kind: "compare", cols: ["", "Option 1", "Option 2"] },
      ] },
      { name: "Wedding", icon: "💍", items: [
        { id: "invitation", name: "Wedding invitation", icon: "💌", kind: "table", cols: ["Guest", "Side", "RSVP", "Table"] },
        { id: "proposal", name: "Proposal planning", icon: "💐", kind: "checklist" },
        { id: "wedding-expenses", name: "Wedding expenses", icon: "💳", kind: "table", cols: ["Item", "Vendor", "Paid", "Total"] },
        { id: "rings", name: "Ring analysis", icon: "💎", kind: "compare", cols: ["", "Ring 1", "Ring 2"] },
      ] },
    ],
  },
  {
    id: "yearly", name: "Yearly", icon: "🧧", tint: "red",
    blurb: "Things that come round once a year.",
    groups: [{ items: [
      { id: "angbao", name: "Angbao", icon: "🧧", kind: "table", cols: ["Year", "Name", "Given", "Received"] },
    ] }],
  },
  {
    id: "personal", name: "Personal", icon: "👫", tint: "green",
    blurb: "Karstin's and Lilin's own pages.",
    groups: [
      { name: "Karbu", icon: "🙋‍♂️", items: [
        { id: "meal-prep", name: "Meal prep recipe", icon: "🍱", kind: "recipe" },
      ] },
      { name: "Libu", icon: "🙋‍♀️", items: [
        { id: "claims", name: "Medical claims", icon: "🩺", kind: "table", cols: ["Date", "Clinic", "Amount", "Claimed"] },
        { id: "lumihealth", name: "Lumihealth", icon: "✨", kind: "list", cols: ["Date", "Reward", "Points"] },
        { id: "laptop", name: "Laptop consideration", icon: "💻", kind: "compare", cols: ["", "Laptop 1", "Laptop 2"] },
      ] },
    ],
  },
  {
    id: "misc", name: "Interests & misc", icon: "🎮", tint: "violet",
    blurb: "Goals, recipes, anime and shopping.",
    groups: [{ items: [
      { id: "goals", name: "Goals", icon: "🎯", kind: "checklist" },
      { id: "anime", name: "Anime list", icon: "📺", kind: "list", cols: ["Title", "Status", "Rating"] },
      { id: "cookies", name: "Cookie recipe", icon: "🍪", kind: "recipe" },
      { id: "weekly", name: "Weekly schedule", icon: "🗓️", kind: "table", cols: ["Day", "Karstin", "Lilin"] },
      { id: "lenses", name: "Contact lens calculations", icon: "👁️", kind: "table", cols: ["Brand", "Box price", "Per day"] },
      { id: "taobao-may", name: "Taobao purchases (May '26)", icon: "📦", kind: "table", cols: ["Item", "Price", "Status"] },
      { id: "taobao-jan", name: "Taobao purchases (Jan '26)", icon: "📦", kind: "table", cols: ["Item", "Price", "Status"] },
    ] }],
  },
];

const included = (item) => hasModule(item.module ?? (item.href ? moduleOfPath(item.href) : null));
export const CATEGORIES = ALL
  .map((c) => ({ ...c, groups: c.groups.map((g) => ({ ...g, items: g.items.filter(included) })).filter((g) => g.items.length) }))
  .filter((c) => c.groups.length);

export const itemsOf = (cat) => cat.groups.flatMap((g) => g.items);
export const findCategory = (id) => CATEGORIES.find((c) => c.id === id) ?? null;
export const categoryUrl = (cat, item) => `/category/?c=${cat.id}${item ? `&i=${item.id}` : ""}`;
// Where an item opens: its app, or its own (empty for now) page.
export const itemUrl = (cat, item) => item.href ?? categoryUrl(cat, item);

// A greyed-out picture of how an empty item will look once it has data. Shapes, not
// made-up numbers: bars stand in for the values.
export function previewHtml(item, rows = 3) {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bar = (w) => `<i class="ph-bar" style="width:${w}%"></i>`;
  const widths = [70, 45, 60, 35, 55, 80, 40];
  const w = (r, c) => widths[(r * 3 + c) % widths.length];
  const n = Array.from({ length: rows }, (_, r) => r);
  switch (item.kind) {
    case "table":
    case "compare": {
      const cols = item.cols ?? ["Item", "Amount"];
      return `<div class="ph ph-table" style="--cols:${cols.length}" aria-hidden="true">
        ${cols.map((c) => `<b>${esc(c)}</b>`).join("")}
        ${n.map((r) => cols.map((_, c) => `<span>${item.kind === "compare" && c === 0 ? bar(80) : bar(w(r, c))}</span>`).join("")).join("")}
      </div>`;
    }
    case "list":
      return `<ul class="ph ph-list" aria-hidden="true">${n.map((r) => `<li><span class="ph-dot"></span><span class="ph-lines">${bar(w(r, 0))}${bar(w(r, 1) / 1.6)}</span>${bar(18)}</li>`).join("")}</ul>`;
    case "checklist":
      return `<ul class="ph ph-check" aria-hidden="true">${n.map((r) => `<li><span class="ph-box">${r === 0 ? "✓" : ""}</span>${bar(w(r, 2))}</li>`).join("")}</ul>`;
    case "recipe":
      return `<div class="ph ph-recipe" aria-hidden="true"><div><b>Ingredients</b>${n.map((r) => bar(w(r, 0))).join("")}</div><div><b>Steps</b>${n.map((r) => `<span class="ph-step"><em>${r + 1}</em>${bar(w(r, 1))}</span>`).join("")}</div></div>`;
    case "board":
      return `<div class="ph ph-board" aria-hidden="true">${(item.cols ?? ["Ideas", "To do", "Done"]).map((c, i) => `<div><b>${esc(c)}</b>${Array.from({ length: 2 + (i % 2) }, () => `<span class="ph-tile"></span>`).join("")}</div>`).join("")}</div>`;
    default:
      return "";
  }
}
