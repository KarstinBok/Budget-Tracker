// Home page (/home/): our life by category (each opens its page of apps and lists), quick-add
// buttons, what's coming up, what needs attention, progress on the big goals and pinned
// shortcuts. The day-to-day dashboard (calories, spending, calendar) is at /overview/.
// Categories and their items are defined in /life.js.

import { $, esc, store, localToday, toast, fetchJson, setupIdentity, checkIdentity, fmtDay, setupAddMenu } from "/common.js";
import { hasModule } from "/modules-client.js";
import { dayTargets, exerciseAddsBack, settleUp } from "/calc.js";
import { FEATURES } from "/new/features.js";
import { mountInsights } from "/insights.js";
import { CATEGORIES, itemsOf, findCategory, categoryUrl, itemUrl } from "/life.js";

// The ＋ in the bottom bar fans out the quick-add pills.
setupAddMenu(document.getElementById("addFab"), document.getElementById("addMenu"));

const money = (c) => `S$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmt = (v) => Math.round(v).toLocaleString("en-US");
const sum = (list, k) => list.reduce((s, x) => s + (Number(x[k]) || 0), 0);
const today = localToday();
const daysUntil = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);

// ✨ What's new button (top right): a dot until the latest features have been seen on this phone.
{
  let seen = [];
  try { seen = JSON.parse(store.get("new.seen") || "[]"); } catch { /* ignore */ }
  const unseen = FEATURES.filter((f) => !seen.includes(f.id)).length;
  if (unseen) {
    $("#newTab").classList.add("has-new");
    $("#newTab").setAttribute("aria-label", `What's new, ${unseen} feature${unseen === 1 ? "" : "s"} you haven't seen`);
  }
}

setupIdentity();
checkIdentity(["Karstin", "Lilin"]);

// The message from a quick-add dialog just used, e.g. "Added S$12.50".
try {
  const msg = sessionStorage.getItem("home.toast");
  if (msg) { sessionStorage.removeItem("home.toast"); toast(`✅ ${msg}`); }
} catch { /* private mode */ }

const me = () => {
  const n = (localStorage.getItem("trip.name") || "").toLowerCase().replace(/\s+/g, "");
  return ["Karstin", "Lilin"].find((p) => n && (n.startsWith(p.toLowerCase()) || p.toLowerCase().startsWith(n))) ?? null;
};

// ---------------------------------------------------------------- greeting

const hour = new Date().getHours();
$("#heroTitle").textContent = `${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}${me() ? `, ${me()}` : ""}`;
$("#heroDate").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });

// ---------------------------------------------------------------- categories

const hints = {}; // live one-liners per category, filled in as the apps' data arrives

function renderCats() {
  $("#cats").innerHTML = CATEGORIES.map((c) => {
    const items = itemsOf(c);
    const live = items.filter((i) => i.href).length;
    const sub = hints[c.id] ?? (live ? `${live} live · ${items.length - live} to set up` : `${items.length} to set up`);
    return `<a class="hub-cat tint-${c.tint}" href="${categoryUrl(c)}">
      <span class="hub-cat-icon" aria-hidden="true">${c.icon}</span>
      <span class="hub-cat-text"><b>${esc(c.name)}</b><small>${sub}</small></span>
      <span class="hub-chev" aria-hidden="true">›</span></a>`;
  }).join("");
}
renderCats();

// ---------------------------------------------------------------- upcoming & needs attention

let insurance = null, daily = null, loaded = 0;
const ghostRows = (n) => Array.from({ length: n }, () => `<li class="hub-ev ghost" aria-hidden="true"><span class="hub-ev-date"><i class="ph-bar" style="width:70%"></i></span><span class="hub-ev-main"><i class="ph-bar" style="width:65%"></i><i class="ph-bar" style="width:40%"></i></span></li>`).join("");

function renderUpcoming() {
  const plans = (insurance?.plans ?? []).filter((p) => (p.status === "active" || p.status === "pending") && p.nextDue && daysUntil(p.nextDue) >= 0 && daysUntil(p.nextDue) <= 90)
    .sort((a, b) => a.nextDue.localeCompare(b.nextDue)).slice(0, 4);
  const rows = plans.map((p) => `<li class="hub-ev"><a href="/insurance/">
    <span class="hub-ev-date"><b>${fmtDay(p.nextDue, { day: "numeric" })}</b><small>${fmtDay(p.nextDue, { month: "short" })}</small></span>
    <span class="hub-ev-main"><b>🛡️ ${esc(p.name)}</b><small>Premium due · ${esc(p.person)} · ${daysUntil(p.nextDue) === 0 ? "today" : `in ${daysUntil(p.nextDue)} days`}</small></span></a></li>`);
  $("#upcoming").innerHTML = `<ol class="hub-evs">${rows.join("")}${ghostRows(Math.max(0, 3 - rows.length))}</ol>
    <p class="hub-hint">${rows.length ? "Insurance payments from 🛡️ Insurance." : "Nothing coming up yet."} Appointments, trips and wedding dates will show here too.</p>`;
}

function renderAttention() {
  const list = [];
  for (const p of (insurance?.plans ?? []).filter((x) => (x.status === "active" || x.status === "pending") && x.nextDue)) {
    const d = daysUntil(p.nextDue);
    if (d < 0) list.push({ icon: "🛡️", title: p.name, tag: `Overdue ${-d} day${d === -1 ? "" : "s"}`, cls: "bad", href: "/insurance/", sort: d });
    else if (d <= 14) list.push({ icon: "🛡️", title: p.name, tag: d === 0 ? "Due today" : `Due in ${d} day${d === 1 ? "" : "s"}`, cls: d <= 7 ? "warn" : "", href: "/insurance/", sort: d });
  }
  let owed = [];
  try { owed = daily ? settleUp(daily) : []; } catch { /* leave it out */ }
  for (const x of owed) list.push({ icon: "🤝", title: `${x.from} owes ${x.to}`, tag: money(x.a), cls: "", href: "/daily/", sort: 999 });
  list.sort((a, b) => a.sort - b.sort);
  $("#attention").innerHTML = list.length
    ? `<ul class="hub-att">${list.slice(0, 5).map((x) => `<li><a href="${x.href}"><span class="hub-att-icon" aria-hidden="true">${x.icon}</span>
        <span><b>${esc(x.title)}</b><span class="hub-tag ${x.cls}">${esc(x.tag)}</span></span><span class="hub-chev" aria-hidden="true">›</span></a></li>`).join("")}</ul>`
    : `<div class="hub-clear"><span aria-hidden="true">✅</span><b>All clear</b><small>Payments due soon, renewals, warranties and who owes whom show here.</small></div>`;
}

function afterLoad() {
  loaded++;
  renderUpcoming();
  if (loaded >= 2) renderAttention();
}

fetchJson("/api/insurance").then(({ doc }) => {
  insurance = doc;
  const next = doc.plans.filter((p) => (p.status === "active" || p.status === "pending") && p.nextDue && daysUntil(p.nextDue) >= 0)
    .sort((a, b) => a.nextDue.localeCompare(b.nextDue))[0];
  if (next) { hints.insurance = `Next due ${fmtDay(next.nextDue, { day: "numeric", month: "short" })}`; renderCats(); }
}).catch(() => {}).finally(afterLoad);

fetchJson("/api/daily").then(({ doc }) => {
  daily = doc;
  const month = today.slice(0, 7);
  const spent = sum(doc.items.filter((i) => (i.kind === "personal" || i.kind === "shared") && i.date.startsWith(month)), "a");
  hints.finances = `${money(spent)} spent this month`;
  renderCats();
}).catch(() => {}).finally(afterLoad);

fetchJson("/api/fitness").then(({ doc }) => {
  const p = me();
  if (!hasModule("food") || !p || !doc.people.includes(p)) return;
  const goal = dayTargets(doc, p, today).kcal;
  const eaten = sum(doc.foods.filter((f) => f.person === p && f.date === today), "kcal");
  const burned = exerciseAddsBack(doc, p) ? sum(doc.exercises.filter((x) => x.person === p && x.date === today), "kcal") : 0;
  const left = goal - eaten + burned;
  hints.fitness = left < 0 ? `${fmt(-left)} kcal over today` : `${fmt(left)} kcal left today`;
  renderCats();
}).catch(() => {});

renderUpcoming();

// ---------------------------------------------------------------- our progress
// Placeholders until the reno, wedding and trip plans have their own data.

const GOALS = [
  { icon: "🏠", name: "BTO & reno", cat: "events" },
  { icon: "💍", name: "Wedding", cat: "events" },
  { icon: "✈️", name: "Next trip", cat: "travels" },
];
$("#progress").innerHTML = GOALS.filter((g) => findCategory(g.cat)).map((g) => `<a class="hub-goal" href="${categoryUrl(findCategory(g.cat))}">
  <span class="hub-goal-icon" aria-hidden="true">${g.icon}</span>
  <span class="hub-goal-text"><b>${g.name}</b><small>Not set up yet</small></span>
  <span class="hub-goal-bar"><i style="width:0"></i></span><span class="hub-goal-pct">—</span></a>`).join("");

// ---------------------------------------------------------------- quick access

const PINNED = [["insurance", "plans"], ["finances", "daily"], ["fitness", "food"], ["fitness", "workouts"], ["travels", "journal"], ["misc", "anime"], ["misc", "cookies"], ["misc", "goals"]];
$("#access").innerHTML = PINNED.map(([c, i]) => {
  const cat = findCategory(c);
  const item = cat && itemsOf(cat).find((x) => x.id === i);
  if (!item) return ""; // its module isn't included
  return `<a href="${itemUrl(cat, item)}"><span aria-hidden="true">${item.icon}</span>${esc(item.name)}</a>`;
}).join("");
mountInsights(document.getElementById("insights"));
