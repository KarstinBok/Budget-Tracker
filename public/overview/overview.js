// Overview (/overview/): today at a glance (each card opens its app), quick-add buttons (above
// the habits calendar) that open an app straight into its dialog (it comes back here
// afterwards), and the apps in the bottom bar. The home page (/) is the categories hub.

import { $, esc, store, localToday, toast, fetchJson, setupIdentity, checkIdentity, setupAddMenu } from "/common.js";
import { hasModule } from "/modules-client.js";
import { FEATURES } from "/new/features.js";
import { dayTargets, exerciseAddsBack, settleUp, spendingItems, typeEmojis, typeIcon, WORKOUT_TYPES, workoutDay } from "/calc.js";

// The ＋ in the bottom bar fans out the quick-add pills.
setupAddMenu(document.getElementById("addFab"), document.getElementById("addMenu"));

const money = (c) => `S$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmt = (v) => Math.round(v).toLocaleString("en-US");
const sum = (list, k) => list.reduce((s, x) => s + (Number(x[k]) || 0), 0);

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

// Who uses this phone: asked once, with a button for each of us.
setupIdentity();
checkIdentity(["Karstin", "Lilin"]);

// The message from the dialog just used, e.g. "Added S$12.50".
try {
  const msg = sessionStorage.getItem("home.toast");
  if (msg) {
    sessionStorage.removeItem("home.toast");
    toast(`✅ ${msg}`);
  }
} catch { /* private mode */ }

// ---------------------------------------------------------------- today at a glance
// Shown straight away at the top; each card opens its app.

const me = () => {
  const n = (localStorage.getItem("trip.name") || "").toLowerCase().replace(/\s+/g, "");
  return ["Karstin", "Lilin"].find((p) => n && (n.startsWith(p.toLowerCase()) || p.toLowerCase().startsWith(n))) ?? null;
};
// The phone's person first.
const order = (people) => { const m = me(); return m ? [m, ...people.filter((p) => p !== m)] : people; };
const row = (who, big, sub, cls = "") => `<div class="g-row ${cls}"><span class="g-who">${esc(who)}</span><b>${big}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
const failed = (id) => { $(`#${id} .g-body`).innerHTML = `<p class="muted small">Couldn't load. Tap to open.</p>`; };

function renderFood(doc) {
  const today = localToday();
  $("#gFood .g-body").innerHTML = order(doc.people).map((p) => {
    const goal = dayTargets(doc, p, today).kcal;
    const eaten = sum(doc.foods.filter((f) => f.person === p && f.date === today), "kcal");
    const burned = exerciseAddsBack(doc, p) ? sum(doc.exercises.filter((x) => x.person === p && x.date === today), "kcal") : 0;
    const left = goal - eaten + burned;
    const pct = Math.min(100, (eaten / ((goal + burned) || 1)) * 100);
    return `<div class="g-row"><span class="g-who">${esc(p)}</span><b class="${left < 0 ? "over" : ""}">${fmt(Math.abs(left))} ${left < 0 ? "over" : "left"}</b>
      <small>${fmt(eaten)} / ${fmt(goal + burned)} kcal</small><span class="g-meter${left < 0 ? " over" : ""}"><i style="width:${pct}%"></i></span></div>`;
  }).join("");
}

let fitDoc = null, dailyDoc = null;
async function loadFitnessCards() {
  try {
    const { doc } = await fetchJson("/api/fitness");
    fitDoc = doc;
    renderCal();
    renderFood(doc);
  } catch { failed("gFood"); }
}

async function loadSpending() {
  try {
    const { doc } = await fetchJson("/api/daily");
    dailyDoc = doc;
    if (fitDoc) renderCal();
    const today = localToday(), month = today.slice(0, 7);
    const spending = spendingItems(doc); // investments (e.g. Syfe) aren't spending
    const personal = spending.filter((i) => i.kind === "personal" && i.date.startsWith(month));
    const shared = spending.filter((i) => i.kind === "shared" && i.date.startsWith(month));
    const owed = settleUp(doc);
    $("#gSpend .g-body").innerHTML = order(doc.people).map((p) => {
      const mine = personal.filter((i) => i.owner === p);
      return row(p, money(sum(mine, "a")), `${money(sum(mine.filter((i) => i.date === today), "a"))} today`);
    }).join("") + row("Shared", money(sum(shared, "a")), "this month") +
      `<p class="g-note">${owed.length ? owed.map((x) => `${esc(x.from)} owes ${esc(x.to)} ${money(x.a)}`).join(" · ") : "✅ All square"}</p>`;
  } catch { failed("gSpend"); }
}

async function loadInsurance() {
  try {
    const { doc } = await fetchJson("/api/insurance");
    const live = doc.plans.filter((p) => p.status === "active" || p.status === "pending");
    if (!live.length) return; // the line stays hidden until there are plans
    const today = localToday();
    const dated = live.filter((p) => p.nextDue).sort((a, b) => a.nextDue.localeCompare(b.nextDue));
    const overdue = dated.filter((p) => p.nextDue < today).length;
    const next = dated.find((p) => p.nextDue >= today);
    // One line in the Spending card: the next insurance payment (or how many are overdue).
    $("#gInsLine").innerHTML = overdue ? `🛡️ <span class="over">⚠️ ${overdue} insurance payment${overdue > 1 ? "s" : ""} overdue</span>`
      : next ? `🛡️ ${esc(next.name)} due ${new Date(`${next.nextDue}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" })}` : "";
    $("#gInsLine").hidden = !$("#gInsLine").innerHTML;
  } catch { /* stays hidden */ }
}

// ---------------------------------------------------------------- 📅 habits calendar
// The calendar's marks, drawn as cute icons (alt text keeps the symbol for screen readers):
// blue tick = met, angry red cross = not met.
const TICK = `<img class="cal-icon" src="/icons/cal-tick.png" alt="✓" />`;
const CROSS = `<img class="cal-icon" src="/icons/cal-x-red.png" alt="✕" />`;

// A week or month for one of us. The All tab is a check-in sheet (habitSheet): a row per habit,
// a square per day. A day gets ✓ when every habit was kept (calories within the goal, a poop
// logged and, for anyone who logs water, the water goal reached) and ✕ when none was. The other
// tabs show one habit on a calendar. Below it, how many days each habit was kept in the period
// so far. Tap a day for what was eaten, logged and spent.

const shift = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const monthAdd = (ym, n) => { const [y, m] = ym.split("-").map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
const mondayOf = (iso) => shift(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
const fmtD = (iso, o) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
let calWho = null, calMonth = localToday().slice(0, 7), calWeek = mondayOf(localToday()), calPick = null;
let calMode = store.get("home.calMode") === "week" ? "week" : "month";
// Which habit the calendar shows, picked with the tabs above it (or by tapping a habit in the
// progress list): "all" (every habit side by side), or one habit on its own (✓ met, ✕ not met,
// grey not logged) with its own totals underneath. Remembered on this phone.
const CATS = {
  all: { icon: "📅", tab: "All", name: "Habits", sub: "Calories, water & poop, every day" },
  cals: { icon: "🍔", tab: "Calories", name: "Calories", sub: "Within your calorie goal", href: "/fitness/#progress", open: "Open the food diary" },
  water: { icon: "💧", tab: "Water", name: "Water", sub: "Reached your water goal", href: "/fitness/#diary", open: "Open the food diary" },
  poop: { icon: "💩", tab: "Toilet", name: "Toilet", sub: "A poop logged that day", href: "/toilet/", open: "Open the toilet log" },
  gym: { icon: "🏋️", tab: "Workouts", name: "Workouts", sub: "The kinds of exercise done each day", href: "/workouts/", open: "Open workouts" },
};
// Only the habits whose module is included (modules.js); with none, there's no calendar.
const CAT_MODULE = { cals: "food", water: "food", poop: "toilet", gym: "workouts" };
const shows = (k) => hasModule(CAT_MODULE[k]);
for (const k of Object.keys(CAT_MODULE)) if (!shows(k)) delete CATS[k];
CATS.all.sub = `${[["cals", "Calories"], ["water", "Water"], ["poop", "Poop"], ["gym", "Workouts"]].filter(([k]) => shows(k) && (k !== "gym" || !hasModule("food") || !hasModule("toilet"))).map(([, n], i) => (i ? n.toLowerCase() : n)).join(", ").replace(/, ([^,]*)$/, " & $1")}, every day`;
$(".habits").hidden = Object.keys(CATS).length === 1;
let calCat = CATS[store.get("home.calCat")] ? store.get("home.calCat") : "all";
// One day for the chosen habit: "met", "miss" (not met) or "none" (nothing logged yet).
function catStatus(r, d, today) {
  if (calCat === "cals") return r.eaten === 0 ? "none" : r.cals ? "met" : "miss";
  if (calCat === "water") return r.watered ? "met" : d === today ? "none" : "miss";
  if (calCat === "poop") return r.pooped ? "met" : d === today ? "none" : "miss";
  if (calCat === "gym") return r.gym.types.length ? "met" : "none"; // a rest day isn't a miss
  return r.status;
}
// Water counts toward "all habits" only for someone who logs it.
const logsWater = (p) => (fitDoc.water ?? []).some((w) => w.person === p);

function dayInfo(p, d) {
  const eaten = sum(fitDoc.foods.filter((f) => f.person === p && f.date === d), "kcal");
  const burned = exerciseAddsBack(fitDoc, p) ? sum(fitDoc.exercises.filter((x) => x.person === p && x.date === d), "kcal") : 0;
  const goal = dayTargets(fitDoc, p, d).kcal + burned;
  const poops = (fitDoc.toilet ?? []).filter((x) => x.person === p && x.date === d);
  const spent = dailyDoc ? sum(spendingItems(dailyDoc).filter((i) => i.date === d && i.kind === "personal" && i.owner === p), "a")
    + spendingItems(dailyDoc).filter((i) => i.date === d && i.kind === "shared").reduce((a, i) => a + i.a * (i.shares?.[p] ?? 0), 0) : 0;
  const ml = sum((fitDoc.water ?? []).filter((w) => w.person === p && w.date === d), "ml");
  const waterGoal = fitDoc.profiles?.[p]?.waterMl || 2000;
  const cals = eaten > 0 && eaten <= goal; // calories met (today: so far)
  const pooped = poops.length > 0;
  const watered = ml >= waterGoal;
  const gym = workoutDay(fitDoc, p, d); // not one of the daily habits (rest days are fine), unless it's the only one
  const habits = [...(shows("cals") ? [cals] : []), ...(shows("poop") ? [pooped] : []), ...(shows("water") && logsWater(p) ? [watered] : [])];
  if (!habits.length) habits.push(gym.types.length > 0);
  const kept = habits.filter(Boolean).length;
  return { gym, worked: gym.types.length > 0, eaten, goal, over: eaten - goal, poops, spent, ml, waterGoal, cals, pooped, watered, status: kept === habits.length ? "all" : kept ? "some" : "none" };
}

function calRange() {
  if (calMode === "week") return { from: calWeek, to: shift(calWeek, 6) };
  const [y, m] = calMonth.split("-").map(Number);
  return { from: `${calMonth}-01`, to: `${calMonth}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}` };
}

// The All tab: a row per habit and a coloured square for each day it was kept, with ✓ (all
// kept) or ✕ (none kept) for the day at the bottom. A week is one block with names and a badge
// for a perfect row; a month is two blocks (1–16 and 17 on) so it fits a phone without scrolling.
// Tap anywhere in a day's column for its details. days: [{ d, r (null = future), label }].
const PERFECT = `<span class="hs-perfect" role="img" aria-label="Every day this week">👍<i>PERFECT</i></span>`;
function habitSheet(days, today) {
  const week = calMode === "week";
  const rows = [["cals", "cals"], ...(logsWater(calWho) ? [["water", "watered"]] : []), ["poop", "pooped"], ["gym", "worked"]].filter(([k]) => shows(k));
  const block = (list) => {
    const fill = (cls) => (week ? "" : `<span class="${cls}"></span>`.repeat(16 - list.length)); // keeps both month blocks 16 wide
    const at = ({ d, r }, cls) => `class="${cls}${d === today ? " now" : ""}${d === calPick ? " picked" : ""}"${r ? ` data-day="${d}"` : ""}`;
    const head = list.map((x) => `<button type="button" ${at(x, "sh-day")} ${x.r ? "" : "disabled"} aria-label="${x.label}"><i>${fmtD(x.d, { weekday: "narrow" })}</i><b>${Number(x.d.slice(8))}</b></button>`).join("");
    const body = rows.map(([k, key]) => `<button type="button" class="sh-name" data-cat="${k}" aria-label="Show ${CATS[k].tab} on its own"><span>${CATS[k].icon}</span>${week ? `<b>${CATS[k].tab}</b>` : ""}</button>`
      + list.map((x) => `<span ${at(x, "sh-cell")} aria-hidden="true"><i class="${x.r ? (x.r[key] ? `on c-${k}` : "") : "future"}"></i></span>`).join("")
      + fill("") + (week ? `<span class="sh-end">${list.every((x) => x.r?.[key]) ? PERFECT : ""}</span>` : "")).join("");
    const foot = `<span class="sh-name sh-foot"><span>✅</span>${week ? "<b>All habits</b>" : ""}</span>`
      + list.map((x) => `<span ${at(x, "sh-cell sh-foot")} aria-hidden="true">${x.r?.status === "all" ? TICK : x.r?.status === "none" && x.d !== today ? CROSS : ""}</span>`).join("")
      + fill("sh-foot") + (week ? `<span class="sh-end sh-foot">${list.every((x) => x.r?.status === "all") ? PERFECT : ""}</span>` : "");
    return `<div class="hab-sheet ${week ? "week" : "month"}"><span class="sh-corner"></span>${head}${week ? `<span class="sh-corner"></span>` : fill("sh-corner")}${body}${foot}</div>`;
  };
  return week ? block(days) : block(days.slice(0, 16)) + block(days.slice(16));
}

function renderCal() {
  const today = localToday();
  const people = fitDoc.people;
  calWho ??= me() ?? people[0];
  $("#calWho").innerHTML = people.map((p) => `<label><input type="radio" name="calWho" value="${esc(p)}" ${p === calWho ? "checked" : ""} /><span>${esc(p)}</span></label>`).join("");
  for (const r of document.querySelectorAll('input[name="calMode"]')) r.checked = r.value === calMode;
  const { from, to } = calRange();
  $("#calTitle").textContent = calMode === "week"
    ? `${fmtD(from, { month: "short", day: "numeric" })} – ${fmtD(to, from.slice(0, 7) === to.slice(0, 7) ? { day: "numeric" } : { month: "short", day: "numeric" })}`
    : fmtD(from, { month: "long", year: "numeric" });
  $("#calNext").disabled = shift(to, 1) > today;
  $("#habitsTitle").closest(".habits").dataset.mode = calMode;

  const cat = CATS[calCat];
  $("#calCat").innerHTML = Object.entries(CATS).map(([k, c]) => `<label title="${c.tab}"><input type="radio" name="calCat" value="${k}" ${k === calCat ? "checked" : ""} aria-label="${c.tab}" /><span${k === "all" ? "" : ' class="tab-ic"'}>${k === "all" ? c.tab : c.icon}</span></label>`).join("");
  $("#habIcon").textContent = cat.icon;
  $("#habitsTitle").textContent = cat.name;
  $("#habSub").textContent = cat.sub;
  const gymKeys = new Set();
  if (calCat === "gym") for (let d = from; d <= to && d <= today; d = shift(d, 1)) workoutDay(fitDoc, calWho, d).types.forEach((k) => gymKeys.add(k));
  const gymKey = Object.keys(WORKOUT_TYPES).filter((k) => gymKeys.has(k));
  $("#habKey").innerHTML = calCat === "gym"
    ? (gymKey.length ? gymKey : ["upper", "glutes", "core", "run", "walk"]).map((k) => `<span>${typeIcon(k)} ${WORKOUT_TYPES[k].name}</span>`).join("")
    : calCat === "all"
    ? `<span><i class="hk sq on"></i> Done</span><span><i class="hk sq"></i> Not done</span><span><i class="hk all ic">${TICK}</i> All done</span><span><i class="hk miss ic">${CROSS}</i> None done</span>`
    : `<span><i class="hk all ic">${TICK}</i> Met</span><span><i class="hk miss ic">${CROSS}</i> Not met</span><span><i class="hk none"></i> Not logged</span>`;
  const counts = { days: 0, cals: 0, watered: 0, pooped: 0, worked: 0, all: 0, met: 0, miss: 0, none: 0 };
  const lead = (new Date(`${from}T00:00:00Z`).getUTCDay() + 6) % 7;
  const days = []; // for the All tab's sheet
  const cells = Array.from({ length: lead }, () => `<span class="cal-day blank"></span>`);
  for (let d = from; d <= to; d = shift(d, 1)) {
    const future = d > today;
    const r = future ? null : dayInfo(calWho, d);
    if (r) { counts.days++; if (r.cals) counts.cals++; if (r.watered) counts.watered++; if (r.pooped) counts.pooped++; if (r.worked) counts.worked++; if (r.status === "all") counts.all++; }
    const status = r ? catStatus(r, d, today) : "future";
    if (r && calCat !== "all") counts[status]++;
    const mark = calCat === "gym" ? (status === "met" ? typeEmojis(r.gym.types) : "")
      : status === "met" ? TICK : status === "miss" ? CROSS : "";
    const label = calCat === "gym" ? `${fmtD(d, { month: "short", day: "numeric" })}${r ? `: ${r.gym.types.map((k) => WORKOUT_TYPES[k].name).join(", ") || "no exercise"}` : ""}`
      : `${fmtD(d, { month: "short", day: "numeric" })}${r ? `: ${r.cals ? "calories met" : "calories not met"}, ${r.watered ? "water goal reached" : "water goal not reached"}, ${r.pooped ? "pooped" : "no poop logged"}` : ""}`;
    if (calCat === "all") { days.push({ d, r, label: label + (r ? `, ${r.worked ? "exercised" : "no exercise"}` : "") }); continue; }
    cells.push(`<button type="button" class="cal-day st-${status}${d === today ? " today" : ""}${d === calPick ? " picked" : ""}" data-day="${d}" ${future ? "disabled" : ""} aria-label="${label}">
      <b>${Number(d.slice(8))}</b><span class="cal-tick${calCat === "gym" ? ` cal-emoji wo-types n${Math.min(r?.gym.types.length ?? 0, 3)}` : ""}" aria-hidden="true">${mark}</span></button>`);
  }
  $("#calGrid").classList.toggle("sheets", calCat === "all");
  $("#calGrid").innerHTML = calCat === "all" ? habitSheet(days, today) : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => `<span class="cal-wd">${w}</span>`).join("") + cells.join("");

  // Progress for the days so far in this week or month.
  $("#progTitle").textContent = calMode === "week" ? "Weekly progress" : "Monthly progress";
  $("#progRange").textContent = `(${fmtD(from, { month: "short", day: "numeric" })} – ${fmtD(to, { month: "short", day: "numeric" })})`;
  const n = counts.days;
  const prog = (icon, name, k, href) => { // href: the habit to show when tapped
    if (href && !shows(href)) return "";
    const pct = n ? Math.round((counts[k] / n) * 100) : 0;
    const inner = `<span class="hp-ic" aria-hidden="true">${icon}</span><b class="hp-name">${name}</b><span class="hp-days">${counts[k]} / ${n} day${n === 1 ? "" : "s"}</span>
      <span class="hp-bar"><i style="width:${pct}%"></i></span><span class="hp-pct">${pct}%</span><span class="hp-go" aria-hidden="true">${href ? "›" : ""}</span>`;
    return `<li>${href ? `<button type="button" data-cat="${href}" aria-label="Show ${name} on the calendar">${inner}</button>` : `<div>${inner}</div>`}</li>`;
  };
  $("#progList").hidden = calCat !== "all";
  $("#catStats").hidden = calCat === "all";
  $("#progList").innerHTML = prog("🍔", "Calories", "cals", "cals") + prog("💧", "Water", "watered", "water") + prog("💩", "Toilet", "pooped", "poop") + prog("🏋️", "Workouts", "worked", "gym") + prog("✅", "All habits", "all", "");
  if (calCat !== "all") {
    const rate = n ? Math.round((counts.met / n) * 100) : 0;
    const stat = (cls, mark, v, label) => `<div class="hs"><b>${mark ? `<i class="hk ${cls}">${mark}</i>` : ""}${v}</b><span>${label}</span></div>`;
    $("#catStats").innerHTML = calCat === "gym"
      ? `<div class="hs-row">${stat("", "", counts.met, "Workout days")}${stat("", "", counts.none, "Rest days")}${stat("", "", gymKey.length, `Kind${gymKey.length === 1 ? "" : "s"} of exercise`)}${stat("", "", `${rate}%`, "Days active")}</div>
      <a class="hs-open" href="${cat.href}">${cat.open} ›</a>`
      : `<div class="hs-row">${stat("all ic", TICK, counts.met, "Met")}${stat("miss ic", CROSS, counts.miss, "Not met")}${stat("none", " ", counts.none, "Not logged")}${stat("", "", `${rate}%`, "Success rate")}</div>
      <a class="hs-open" href="${cat.href}">${cat.open} ›</a>`;
  }
  renderCalDay();
}

function renderCalDay() {
  if (!calPick) { if ($("#calDayDlg").open) $("#calDayDlg").close(); return; }
  const r = dayInfo(calWho, calPick);
  const label = fmtD(calPick, { weekday: "long", day: "numeric", month: "short" });
  $("#calDay").innerHTML = `<h3>${label} · ${r.status === "all" ? "✓ all habits met" : r.status === "some" ? "○ some met" : "not met"}</h3>
    <div class="g-row" data-module="food"><span class="g-who">🍔 Calories</span><b class="${r.over > 0 ? "over" : ""}">${r.eaten ? `${fmt(r.eaten)} / ${fmt(r.goal)}` : "nothing logged"}</b>${r.eaten ? `<small>${r.over > 0 ? `${fmt(r.over)} over` : `${fmt(-r.over)} under`}</small>` : ""}</div>
    <div class="g-row" data-module="food"><span class="g-who">💧 Water</span><b>${r.ml ? `${fmt(r.ml)} / ${fmt(r.waterGoal)} ml` : "nothing logged"}</b>${r.ml ? `<small>${r.watered ? "goal reached" : `${fmt(r.waterGoal - r.ml)} ml short`}</small>` : ""}</div>
    <div class="g-row" data-module="workouts"><span class="g-who">🏋️ Exercise</span><b>${r.worked ? typeEmojis(r.gym.types, 9) : "rest day"}</b>${r.worked ? `<small>${[...r.gym.workouts.map((w) => w.name || "Workout"), ...r.gym.extra.map((x) => x.name)].map(esc).join(", ")}</small>` : ""}</div>
    <div class="g-row" data-module="toilet"><span class="g-who">💩 Poop</span><b>${r.poops.length || "none"}</b>${r.poops.length ? `<small>${r.poops.map((x) => `${x.time || "?"} · type ${x.type}`).join(", ")}</small>` : ""}</div>
    ${dailyDoc ? `<div class="g-row"><span class="g-who">💸 Spent</span><b>${money(r.spent)}</b><small>own expenses plus share of shared</small></div>` : ""}
    <a class="btn ghost small-btn" href="/fitness/#diary">Open the food diary</a>`;
}

$("#calWho").addEventListener("change", (e) => { calWho = e.target.value; renderCal(); });
const pickCat = (k) => { calCat = k; store.set("home.calCat", k); renderCal(); };
$("#calCat").addEventListener("change", (e) => pickCat(e.target.value));
$("#progList").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) pickCat(b.dataset.cat); });
$("#calMode").addEventListener("change", (e) => {
  calMode = e.target.value; store.set("home.calMode", calMode);
  // Keep looking at roughly the same time: the week of the month's last day shown, or the week's month.
  const today = localToday();
  if (calMode === "week") { const end = calRange().to; calWeek = mondayOf(end > today ? today : end); } else calMonth = shift(calWeek, 6) > today ? today.slice(0, 7) : shift(calWeek, 6).slice(0, 7);
  calPick = null; renderCal();
});
const step = (dir) => { if (calMode === "week") calWeek = shift(calWeek, 7 * dir); else calMonth = monthAdd(calMonth, dir); calPick = null; renderCal(); };
$("#calPrev").addEventListener("click", () => step(-1));
$("#calNext").addEventListener("click", () => step(1));
$("#calGrid").addEventListener("click", (e) => {
  const name = e.target.closest("[data-cat]"); // a habit's name on the All tab
  if (name) { pickCat(name.dataset.cat); return; }
  const b = e.target.closest("[data-day]");
  if (!b || b.disabled) return;
  calPick = b.dataset.day;
  renderCal();
  $("#calDayDlg").showModal();
});
// The day's details open on top, so the home page stays one screen tall.
$("#calDayClose").addEventListener("click", () => $("#calDayDlg").close());
$("#calDayDlg").addEventListener("close", () => { calPick = null; renderCal(); });

loadFitnessCards();
loadSpending();
loadInsurance();
