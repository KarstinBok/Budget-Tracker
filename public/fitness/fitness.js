// Food & fitness – client for /fitness/ (netlify/functions/fitness.mjs, /api/fitness).
// A diary per person, like the big calorie-counting apps: each day's food in four meals
// (breakfast, lunch, snacks, dinner), exercise, and calories and macros left against goals
// worked out from body details and a weight goal. In the app, food can be added again from
// foods logged before, or typed in. Photos and descriptions go to Claude in the Claude app,
// which works out the nutrition and logs it through the connector (netlify/functions/mcp.mjs).
// Gym workouts are their own module, /workouts/; their calories show under Exercise here.
// 📈 Progress shows weight against the goal and recent calories.

import {
  $, esc, store, localToday, fmtDay, timeAgo, toast, myName, setupIdentity, createSync,
  launchAction, returnHomeAfter, checkIdentity, postJson
} from "/common.js";
import { dayTargets, exerciseAddsBack, fibreGoal, fibreMissing, fitnessTargets, latestWeightOf, weekBalance, weekNote, weighInsOf } from "/calc.js";
import { fmt, monthAdd, num, r0, r1, shiftDay, sum } from "/fitness/helpers.js";
import { cleanName, fromPer100, nameKey, per100Of, pieceOf, pieceWord, piecesIn, portionOf, scaleIngredients, toPer100, uniqueFoods, weightOf } from "/fitness/per100.js";

const MEALS = [
  { id: "breakfast", name: "Breakfast", emoji: "🌅" },
  { id: "lunch", name: "Lunch", emoji: "🍱" },
  { id: "snacks", name: "Snacks", emoji: "🍎" },
  { id: "dinner", name: "Dinner", emoji: "🍲" },
];
// Rough MET values for working out calories burned when none are given.
const EXERCISES = [
  ["🚶", "Walking", 3.5], ["🏃", "Running", 9.8], ["🚴", "Cycling", 7.5], ["🏋️", "Gym / weights", 5],
  ["🏊", "Swimming", 7], ["🧘", "Yoga / pilates", 3], ["🏸", "Badminton", 5.5], ["🔥", "HIIT", 8],
];

let doc = null;
let screen = "diary";
let day = localToday();
let who = store.get("fitness.person") || "";
let review = []; // foods waiting to be logged in the add dialog
let editing = null; // food being edited
let ovMode = store.get("fitness.ov") || "week"; // calorie overview: day | week | month
let ovAt = localToday(); // a day inside the period shown
let editingEx = null; // exercise being edited

const sync = createSync({
  path: "/api/fitness",
  schema: 1,
  onDoc(next) {
    checkIdentity(next.people);
    doc = next;
    render();
    quickAction();
  },
});

// From the home page: /fitness/?add=food|drink|weight|exercise opens that dialog for today.
// ⚙️ Settings opens ?add=goals, for the person using this phone.
function quickAction() {
  const action = launchAction();
  const dialogs = { food: ["#foodDlg", () => openFood()], drink: ["#drinkDlg", () => openDrink()], weight: ["#weightDlg", () => $("#addWeight").click()], exercise: ["#exDlg", () => $("#addExercise").click()], goals: ["#goalsDlg", openGoals] };
  if (!dialogs[action]) return;
  if (action === "goals") who = me() ?? who;
  if (screen !== "diary") { history.replaceState(null, "", `${location.pathname}#diary`); screen = "diary"; }
  day = localToday();
  render();
  dialogs[action][1]();
  returnHomeAfter($(dialogs[action][0]));
}

// ---------------------------------------------------------------- helpers

const g = (v) => `${r1(v)}g`;
const norm = (s) => (s ?? "").toLowerCase().replace(/\s+/g, "");

// The listed person this device's name belongs to ("Karstin Bok" -> Karstin).
function me() {
  const n = norm(myName());
  return doc.people.find((p) => n && (norm(p) === n || n.startsWith(norm(p)) || norm(p).startsWith(n))) ?? null;
}

const foodsOn = (d, p = who) => doc.foods.filter((f) => f.person === p && f.date === d);
const exercisesOn = (d, p = who) => doc.exercises.filter((x) => x.person === p && x.date === d);
const waterOn = (d, p = who) => doc.water.filter((x) => x.person === p && x.date === d);
const waterGoal = (p = who) => doc.profiles[p]?.waterMl || 2000;
const fibreText = (n) => (n.fiber == null ? "" : ` · Fibre ${g(n.fiber)}`);

const weighIns = (p = who) => weighInsOf(doc, p);
const latestWeight = (p = who, onOrBefore = "9999") => latestWeightOf(doc, p, onOrBefore);
// The day's goals (lowered while making up for going over, if the person chose that).
const targets = (p = who, onDay = day) => dayTargets(doc, p, onDay);

function dayLabel(d) {
  const today = localToday();
  const name = d === today ? "Today" : d === shiftDay(today, -1) ? "Yesterday" : d === shiftDay(today, 1) ? "Tomorrow" : null;
  return name ? `${name}, ${fmtDay(d, { month: "short", day: "numeric" })}` : fmtDay(d, { weekday: "long", month: "short", day: "numeric" });
}

// ---------------------------------------------------------------- rendering

function render() {
  if (!doc) return;
  if (!doc.people.includes(who)) who = me() ?? doc.people[0];
  for (const el of document.querySelectorAll("[data-only]")) el.hidden = el.dataset.only !== screen;
  for (const a of document.querySelectorAll(".screen-tabs a[data-screen]")) {
    a.classList.toggle("active", a.dataset.screen === screen);
    if (a.dataset.screen === screen) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  $("#personPick").innerHTML = doc.people.map((p) => `<label><input type="radio" name="who" value="${esc(p)}"
    ${p === who ? "checked" : ""} /><span>${esc(p)}</span></label>`).join("");
  $("#subtitle").textContent = `${who}'s ${screen === "diary" ? "food diary" : "progress"}`;
  if (screen === "diary") renderDiary();
  else renderProgress();
  renderLog();
}

function renderDiary() {
  $("#dayTitle").textContent = dayLabel(day);
  $("#dayInput").value = day;
  const foods = foodsOn(day);
  const ex = exercisesOn(day);
  const t = targets();
  const eaten = sum(foods, "kcal");
  const burned = sum(ex, "kcal");
  const addsBack = exerciseAddsBack(doc, who);
  const left = t.kcal - eaten + (addsBack ? burned : 0);
  $("#kcalEq").innerHTML = `
    <div><b>${fmt(t.kcal)}</b><span>Goal${t.cut ? ` <s>${fmt(t.base)}</s>` : ""}</span></div><i>−</i>
    <div><b>${fmt(eaten)}</b><span>Food</span></div>${addsBack ? "<i>+</i>" : ""}
    ${addsBack ? `<div><b>${fmt(burned)}</b><span>Exercise</span></div><i>=</i>` : `<i class="eq-gap">=</i>`}
    <div class="left ${left < 0 ? "over" : ""}"><b>${fmt(left)}</b><span>${left < 0 ? "Over" : "Remaining"}</span></div>`;
  const pct = Math.min(100, (eaten / (t.kcal + (addsBack ? burned : 0) || 1)) * 100);
  $("#burnNote").hidden = addsBack || !burned;
  $("#burnNote").innerHTML = `🏃 <b>${fmt(burned)} kcal</b> burned today from exercise · not added to ${esc(who)}'s calories`;
  const wk = day === localToday() ? weekNote(weekBalance(doc, who, day)) : null;
  $("#weekNote").hidden = !wk;
  $("#weekNote").textContent = !wk ? "" : wk.startsWith("🎯") ? wk : `⚠️ ${wk}`;
  $("#weekNote").classList.toggle("calm", !!wk?.startsWith("🎯"));
  $("#kcalMeter").classList.toggle("over", left < 0);
  $("#kcalMeter span").style.width = `${pct}%`;
  $("#macroBars").innerHTML = [["p", "Protein"], ["c", "Carbs"], ["f", "Fat"]].map(([k, name]) => {
    const have = sum(foods, k);
    const want = t[k];
    return `<div class="macro macro-${k}"><div class="macro-top"><b>${name}</b><span>${fmt(have)} / ${fmt(want)}g</span></div>
      <div class="meter ${have > want * 1.05 ? "over" : ""}"><span style="width:${Math.min(100, (have / (want || 1)) * 100)}%"></span></div>
      <span class="muted small">${have <= want ? `${fmt(want - have)}g left` : `${fmt(have - want)}g over`}</span></div>`;
  }).join("");
  // Fibre is a minimum to reach, so there's no "over".
  const fibre = sum(foods, "fiber");
  const fibreWant = fibreGoal(doc, who);
  $("#macroBars").innerHTML += `<div class="macro macro-fiber"><div class="macro-top"><b>Fibre</b><span>${fmt(fibre)} / ${fmt(fibreWant)}g</span></div>
      <div class="meter"><span style="width:${Math.min(100, (fibre / fibreWant) * 100)}%"></span></div>
      <span class="muted small">${fibre >= fibreWant ? "🎉 reached" : `${fmt(Math.max(1, r0(fibreWant) - r0(fibre)))}g to go`}</span></div>`;
  const noFibre = fibreMissing(foods).length;
  $("#fibreNote").hidden = !noFibre;
  $("#fibreNote").textContent = `🌾 ${noFibre} of ${foods.length} food${foods.length === 1 ? "" : "s"} ${noFibre === 1 ? "has" : "have"} no fibre number yet, so the real total may be higher. Tap a food to add it.`;
  $("#goalHint").innerHTML = t.set ? "" : `Using a standard 2,000 kcal goal. <button type="button" class="linkish" data-open-goals>Set ${esc(who)}'s goals</button> for a personal one.`;

  for (const m of MEALS) {
    const list = foods.filter((f) => f.meal === m.id).sort((a, b) => a.t - b.t);
    const el = document.querySelector(`.meal[data-meal="${m.id}"]`);
    el.innerHTML = `
      <div class="meal-head"><h2>${m.emoji} ${m.name}</h2><span class="meal-kcal">${list.length ? `${fmt(sum(list, "kcal"))} kcal` : ""}</span></div>
      ${list.length ? `<ul class="items-list food-list">${list.map(foodRow).join("")}</ul>
        <p class="meal-macros muted small">P ${g(sum(list, "p"))} · C ${g(sum(list, "c"))} · F ${g(sum(list, "f"))}${list.some((f) => f.fiber != null) ? ` · Fibre ${g(sum(list, "fiber"))}` : ""}</p>` : ""}
      <button type="button" class="btn ghost meal-add" data-add-food="${m.id}">＋ Add food</button>`;
  }

  $("#exerciseKcal").textContent = ex.length ? `${fmt(burned)} kcal` : "";
  $("#exerciseList").innerHTML = ex.map((x) => `<li class="food-row" data-edit-ex="${esc(x.id)}" tabindex="0" role="button" aria-label="Edit ${esc(x.name)}">
    <div class="item-main"><span class="item-note">${x.stravaId ? `<span title="Synced from Strava">⌚</span> ` : ""}<b>${esc(x.name)}</b>${x.note ? ` · ${esc(x.note)}` : ""}</span>
      <span class="item-meta">${x.minutes} min · ${x.source === "strava" ? "from Strava" : `added by ${esc(x.by)}`} ${timeAgo(x.t)}${x.edited ? " · edited" : ""}</span></div>
    <div class="item-amt">${fmt(x.kcal)} kcal</div>
    <button type="button" class="icon-btn" data-del-ex="${esc(x.id)}" title="Delete" aria-label="Delete ${esc(x.name)}">🗑</button>
  </li>`).join("");

  renderWater();
  renderStrava();

  const w = latestWeight(who, day);
  const goal = doc.profiles[who]?.goalKg;
  $("#weighNow").innerHTML = w
    ? `<b>${w.kg} kg</b> <span class="muted small">on ${fmtDay(w.date)}${goal ? ` · ${r1(Math.abs(w.kg - goal))} kg ${w.kg > goal ? "to lose" : w.kg < goal ? "to gain" : "— at goal 🎉"}` : ""}</span>`
    : `<span class="muted">No weigh-ins yet.</span>`;
}

function renderWater() {
  const cups = doc.profiles[who]?.waterCups ?? [];
  $("#waterAdds").innerHTML = [
    ...cups.map((c) => `<div class="water-cup">
      <button type="button" class="btn ghost" data-add-water="${c.ml}">🥤 ${esc(c.name)}<small>${fmt(c.ml)} ml</small></button>
      <button type="button" class="water-cup-del" data-del-cup="${esc(c.id)}" title="Remove this button" aria-label="Remove the ${esc(c.name)} button">✕</button>
    </div>`),
    `<button type="button" class="btn ghost" id="addWaterOther">✏️ Other<small>any amount · save new</small></button>`,
  ].join("");
  const list = waterOn(day).sort((a, b) => a.t - b.t);
  const drunk = sum(list, "ml");
  const goal = waterGoal();
  $("#waterTotal").textContent = `${fmt(drunk)} / ${fmt(goal)} ml`;
  $("#waterMeter span").style.width = `${Math.min(100, (drunk / goal) * 100)}%`;
  $("#waterMeter").classList.toggle("done", drunk >= goal);
  $("#waterNote").textContent = drunk >= goal ? `🎉 ${who} reached the water goal` : `${fmt(goal - drunk)} ml to go · about ${Math.ceil((goal - drunk) / 250)} more glass${Math.ceil((goal - drunk) / 250) === 1 ? "" : "es"}`;
  $("#waterList").innerHTML = list.map((x) => `<li>
    <div class="item-main"><span class="item-note">${x.name ? `🥤 ${esc(x.name)} · ` : ""}<b>${fmt(x.ml)} ml</b></span>
      <span class="item-meta">${new Date(x.t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · added by ${esc(x.by)}</span></div>
    <button type="button" class="icon-btn" data-del-water="${esc(x.id)}" title="Delete" aria-label="Delete ${fmt(x.ml)} ml of water"${x.name ? ` title="Stop counting ${esc(x.name)} as water (it stays in the food diary)"` : ""}>🗑</button>
  </li>`).join("");
}

function foodRow(f) {
  const tag = f.source === "claude" ? `<span class="by-claude" title="Logged by Claude">💬</span> ` : "";
  return `<li class="food-row" data-edit-food="${esc(f.id)}" tabindex="0" role="button" aria-label="Edit ${esc(f.name)}">
    <div class="item-main">
      <span class="item-note">${tag}<b>${esc(f.name)}</b></span>
      <span class="item-meta">${f.waterMl ? `💧 ${fmt(f.waterMl)} ml · ` : ""}${[f.amount, f.grams && !f.waterMl ? `${fmt(f.grams)} g` : ""].filter(Boolean).map(esc).join(" · ")}${f.amount || (f.grams && !f.waterMl) ? " · " : ""}P ${g(f.p)} · C ${g(f.c)} · F ${g(f.f)}${fibreText(f)}</span>
    </div>
    <div class="item-amt">${fmt(f.kcal)}</div>
  </li>`;
}

// ---------------------------------------------------------------- progress

// 📅 Calendar: each day of the month, ✓ when that day stayed within its calorie goal.
let calMonth = localToday().slice(0, 7);

function dayResult(d) {
  const eaten = sum(foodsOn(d), "kcal");
  if (!eaten) return null;
  const burned = exerciseAddsBack(doc, who) ? sum(exercisesOn(d), "kcal") : 0;
  const goal = targets(who, d).kcal + burned;
  return { eaten, goal, diff: eaten - goal };
}

function renderCalendar() {
  const today = localToday();
  const [y, m] = calMonth.split("-").map(Number);
  const first = `${calMonth}-01`;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday first
  $("#calTitle").textContent = new Date(`${first}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  $("#calNext").disabled = calMonth >= today.slice(0, 7);
  let under = 0, over = 0;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(`<span class="cal-day blank"></span>`);
  for (let n = 1; n <= days; n++) {
    const d = `${calMonth}-${String(n).padStart(2, "0")}`;
    const r = d <= today ? dayResult(d) : null;
    let cls = "", mark = "", sub = "";
    if (r && d === today && r.diff <= 0) { cls = "now"; mark = "•"; sub = `${fmt(r.goal - r.eaten)} left`; }
    else if (r && r.diff <= 0) { cls = "ok"; mark = `<img class="cal-icon" src="/icons/cal-tick.png" alt="✓" />`; sub = fmt(r.eaten); under++; }
    else if (r) { cls = "over"; mark = `<img class="cal-icon" src="/icons/cal-x-red.png" alt="✕" />`; sub = `+${fmt(r.diff)}`; over++; }
    cells.push(`<button type="button" class="cal-day ${cls}${d === today ? " today" : ""}" data-day="${d}" ${d > today ? "disabled" : ""}
      title="${r ? `${fmt(r.eaten)} of ${fmt(r.goal)} kcal` : "Nothing logged"}"><b>${n}</b><span class="cal-mark ${cls}">${mark}</span><small>${sub}</small></button>`);
  }
  $("#calGrid").innerHTML = ["M", "T", "W", "T", "F", "S", "S"].map((w) => `<span class="cal-wd">${w}</span>`).join("") + cells.join("");
  // Streak of finished days within goal, counting back from yesterday.
  let streak = 0;
  for (let d = shiftDay(today, -1); ; d = shiftDay(d, -1)) {
    const r = dayResult(d);
    if (!r || r.diff > 0) break;
    streak++;
    if (streak > 365) break;
  }
  const logged = under + over;
  $("#calSummary").textContent = logged
    ? `${who}: ${under} of ${logged} logged day${logged === 1 ? "" : "s"} within goal this month${streak ? ` · 🔥 ${streak}-day streak` : ""}`
    : `${who}: nothing logged this month yet`;
}
$("#calPrev").addEventListener("click", () => { calMonth = monthAdd(calMonth, -1); renderCalendar(); });
$("#calNext").addEventListener("click", () => { calMonth = monthAdd(calMonth, 1); renderCalendar(); });
$("#calGrid").addEventListener("click", (e) => {
  const b = e.target.closest("[data-day]");
  if (!b || b.disabled) return;
  day = b.dataset.day;
  location.hash = "#diary";
});

function renderProgress() {
  renderOverview();
  renderCalendar();
  const ws = weighIns();
  const pr = doc.profiles[who] ?? {};
  const t = fitnessTargets(doc, who, localToday()); // the usual goal
  const cur = ws.at(-1);
  const first = ws[0];
  $("#pCurrent").textContent = cur ? `${cur.kg} kg` : "—";
  $("#pCurrentSub").textContent = cur
    ? (first && first !== cur ? `${cur.kg - first.kg > 0 ? "+" : ""}${r1(cur.kg - first.kg)} kg since ${fmtDay(first.date, { month: "short", day: "numeric" })}` : `on ${fmtDay(cur.date)}`)
    : "Log your weight on the diary";
  $("#pGoal").textContent = pr.goalKg ? `${pr.goalKg} kg` : "—";
  if (pr.goalKg && cur) {
    const diff = r1(cur.kg - pr.goalKg);
    const rate = Math.abs(pr.weeklyKg || 0);
    const weeks = rate && Math.sign(-diff) === Math.sign(pr.weeklyKg) ? Math.ceil(Math.abs(diff) / rate) : null;
    const when = weeks ? new Date(Date.now() + weeks * 7 * 86400000).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : null;
    $("#pGoalSub").textContent = diff === 0 ? "You're there 🎉" : `${Math.abs(diff)} kg to ${diff > 0 ? "lose" : "gain"}${when ? ` · around ${when}` : ""}`;
  } else $("#pGoalSub").textContent = "Set it in ⚙️ Settings → 🎯 Goals";
  $("#pKcal").textContent = `${fmt(t.kcal)} kcal`;
  $("#pKcalSub").textContent = `P ${fmt(t.p)}g · C ${fmt(t.c)}g · F ${fmt(t.f)}g${t.set ? "" : " (standard)"}`;

  const last14 = Array.from({ length: 14 }, (_, n) => shiftDay(localToday(), n - 13));
  const addsBack = exerciseAddsBack(doc, who); // burned below is what counts towards the goal
  const byDay = last14.map((d) => ({ d, kcal: sum(foodsOn(d), "kcal"), burned: addsBack ? sum(exercisesOn(d), "kcal") : 0, goal: targets(who, d).kcal }));
  const logged7 = byDay.slice(7).filter((x) => x.kcal > 0);
  const avg = logged7.length ? sum(logged7, "kcal") / logged7.length : 0;
  $("#pWeek").textContent = logged7.length ? `${fmt(avg)} kcal` : "—";
  const net = logged7.reduce((s, x) => s + (x.kcal - x.burned - x.goal), 0);
  $("#pWeekSub").textContent = logged7.length
    ? `a day on average, over ${logged7.length} logged day${logged7.length === 1 ? "" : "s"} · ${fmt(Math.abs(net))} kcal ${net > 0 ? "over" : "under"} goal`
    : "Nothing logged this week";

  renderWeightChart(ws, pr.goalKg);
  renderKcalBars(byDay);
  const foods14 = doc.foods.filter((f) => f.person === who && f.date >= last14[0]);
  const days14 = new Set(foods14.map((f) => f.date)).size;
  $("#macroAvg").textContent = days14
    ? `Average on logged days: P ${fmt(sum(foods14, "p") / days14)}g · C ${fmt(sum(foods14, "c") / days14)}g · F ${fmt(sum(foods14, "f") / days14)}g`
    : "";

  $("#weightList").innerHTML = [...ws].reverse().slice(0, 60).map((w, n, arr) => {
    const prev = arr[n + 1];
    const d = prev ? r1(w.kg - prev.kg) : null;
    return `<li><div class="item-main"><span class="item-note"><b>${w.kg} kg</b>${d ? ` <span class="muted small">${d > 0 ? "+" : ""}${d}</span>` : ""}</span>
      <span class="item-meta">${fmtDay(w.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span></div>
      <button type="button" class="icon-btn" data-del-weight="${esc(w.id)}" title="Delete" aria-label="Delete weigh-in">🗑</button></li>`;
  }).join("") || `<li class="muted small">No weigh-ins yet.</li>`;
}

// ---------------------------------------------------------------- calorie overview

const mondayOf = (d) => shiftDay(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));
const monthEnd = (d) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).toISOString().slice(0, 10);

function ovPeriod(mode = ovMode, at = ovAt) {
  if (mode === "day") return { from: at, to: at };
  if (mode === "week") { const from = mondayOf(at); return { from, to: shiftDay(from, 6) }; }
  return { from: `${at.slice(0, 7)}-01`, to: monthEnd(at) };
}

// One day's actual calories. `net` is food minus exercise when exercise is added back.
function dayStats(d) {
  const eaten = sum(foodsOn(d), "kcal");
  const burned = sum(exercisesOn(d), "kcal");
  const net = eaten - (exerciseAddsBack(doc, who) ? burned : 0);
  return { d, eaten, burned, net, goal: targets(who, d).kcal, logged: eaten > 0 };
}

// Totals over [from, to], up to today. Goal and over/under count logged days only.
function rangeStats(from, to) {
  const days = [];
  const last = to < localToday() ? to : localToday();
  for (let d = from; d <= last; d = shiftDay(d, 1)) days.push(dayStats(d));
  const logged = days.filter((x) => x.logged);
  return {
    days, logged: logged.length, eaten: sum(days, "eaten"), burned: sum(days, "burned"), net: sum(days, "net"),
    goal: sum(logged, "goal"), diff: logged.reduce((s, x) => s + x.net - x.goal, 0),
    p: doc.foods.filter((f) => f.person === who && f.date >= from && f.date <= last).reduce((a, f) => a + (f.p || 0), 0),
  };
}

function ovTitle(from, to) {
  if (ovMode === "day") return dayLabel(from);
  if (ovMode === "month") return fmtDay(from, { month: "long", year: "numeric" });
  const thisWeek = mondayOf(localToday());
  const name = from === thisWeek ? "This week" : from === shiftDay(thisWeek, -7) ? "Last week" : "Week";
  return `${name}, ${fmtDay(from, { month: "short", day: "numeric" })} – ${fmtDay(to, { month: "short", day: "numeric" })}`;
}

const diffText = (v) => `${fmt(Math.abs(v))} ${v > 0 ? "over" : "under"}`;

function ovRow({ label, sub, net, goal, logged, diff, attrs = "" }) {
  const pct = goal ? Math.min(100, (net / goal) * 100) : 0;
  return `<li class="ov-row" ${attrs}><div class="item-main"><span class="item-note"><b>${label}</b>${sub ? ` <span class="muted small">${sub}</span>` : ""}</span>
      ${logged ? `<div class="meter ${diff > 0 ? "over" : ""}"><span style="width:${Math.max(pct, 0)}%"></span></div>` : ""}</div>
    <div class="ov-nums">${logged
      ? `<b>${fmt(net)}</b><span class="muted small">of ${fmt(goal)}</span><span class="ov-diff ${diff > 0 ? "over" : "under"}">${diffText(diff)}</span>`
      : `<span class="muted small">Not logged</span>`}</div></li>`;
}

function renderOverview() {
  for (const r of document.querySelectorAll('input[name="ovMode"]')) r.checked = r.value === ovMode;
  const { from, to } = ovPeriod();
  const today = localToday();
  $("#ovTitle").textContent = ovTitle(from, to);
  $("#ovNext").disabled = to >= today;
  const s = rangeStats(from, to);
  const addsBack = exerciseAddsBack(doc, who);
  const avg = s.logged ? s.eaten / s.logged : 0;
  const tile = (name, v, cls = "") => `<div class="ov-stat ${cls}"><span>${name}</span><b>${v}</b></div>`;
  $("#ovStats").innerHTML = [
    tile("Food eaten", `${fmt(s.eaten)} kcal`),
    tile("Exercise", `${fmt(s.burned)} kcal`),
    tile(addsBack ? "Net (food − exercise)" : "Net (exercise not added back)", `${fmt(s.net)} kcal`),
    tile(ovMode === "day" ? "Goal" : "Goal (logged days)", s.logged ? `${fmt(s.goal)} kcal` : "—"),
    tile("Over / under goal", s.logged ? diffText(s.diff) : "—", s.logged ? (s.diff > 0 ? "over" : "under") : ""),
    ovMode === "day" ? tile("Protein", s.logged ? `${fmt(s.p)}g` : "—") : tile("Average a logged day", s.logged ? `${fmt(avg)} kcal` : "—"),
  ].join("");
  const span = s.days.length;
  $("#ovNote").textContent = from > today ? "This period hasn't started yet."
    : ovMode === "day" ? (s.logged ? "" : "No food logged on this day.")
    : `${s.logged} of ${span} day${span === 1 ? "" : "s"} logged${to > today ? " so far" : ""}. Days without food logged don't count towards the goal. Tap a row to open it.`;

  let rows = "";
  if (ovMode === "day") {
    rows = MEALS.map((m) => {
      const kcal = sum(foodsOn(from).filter((f) => f.meal === m.id), "kcal");
      return `<li class="ov-row"><div class="item-main"><span class="item-note"><b>${m.emoji} ${m.name}</b></span></div><div class="ov-nums"><b>${fmt(kcal)}</b><span class="muted small">kcal</span></div></li>`;
    }).join("") + `<li class="ov-row"><div class="item-main"><span class="item-note"><b>🏃 Exercise</b>${addsBack ? "" : ' <span class="muted small">not added back</span>'}</span></div><div class="ov-nums"><b>−${fmt(s.burned)}</b><span class="muted small">kcal</span></div></li>`
      + `<li class="ov-row" data-ov-day="${from}"><div class="item-main"><span class="item-note"><b>📒 Open this day's diary</b></span></div><div class="ov-nums">›</div></li>`;
  } else if (ovMode === "week") {
    rows = s.days.map((x) => ovRow({
      label: fmtDay(x.d, { weekday: "long" }), sub: fmtDay(x.d, { month: "short", day: "numeric" }) + (x.d === today ? " · today so far" : ""),
      net: x.net, goal: x.goal, logged: x.logged, diff: x.net - x.goal, attrs: `data-ov-day="${x.d}" tabindex="0"`,
    })).join("");
  } else {
    for (let w = mondayOf(from); w <= to && w <= today; w = shiftDay(w, 7)) {
      const a = w < from ? from : w, b = shiftDay(w, 6) > to ? to : shiftDay(w, 6);
      const ws = rangeStats(a, b);
      rows += ovRow({
        label: a === b ? fmtDay(a, { weekday: "short", month: "short", day: "numeric" }) : `${fmtDay(a, { month: "short", day: "numeric" })} – ${fmtDay(b, { month: "short", day: "numeric" })}`,
        sub: ws.logged ? `${ws.logged} day${ws.logged === 1 ? "" : "s"} logged · ${fmt(ws.eaten)} eaten` : "",
        net: ws.days.filter((x) => x.logged).reduce((t, x) => t + x.net, 0), goal: ws.goal, logged: ws.logged > 0, diff: ws.diff,
        attrs: `data-ov-week="${a}" tabindex="0"`,
      });
    }
  }
  $("#ovRows").innerHTML = rows || `<li class="muted small">Nothing to show yet.</li>`;
}

$("#ovMode").addEventListener("change", (e) => { ovMode = e.target.value; store.set("fitness.ov", ovMode); renderOverview(); });
$("#ovPrev").addEventListener("click", () => {
  const { from } = ovPeriod();
  ovAt = shiftDay(from, -1);
  if (ovMode !== "month") ovAt = ovPeriod(ovMode, ovAt).from;
  renderOverview();
});
$("#ovNext").addEventListener("click", () => { ovAt = shiftDay(ovPeriod().to, 1); renderOverview(); });
$("#ovRows").addEventListener("click", (e) => {
  const d = e.target.closest("[data-ov-day]");
  if (d) { day = d.dataset.ovDay; location.hash = "#diary"; return; }
  const w = e.target.closest("[data-ov-week]");
  if (w) { ovMode = "week"; ovAt = w.dataset.ovWeek; renderOverview(); }
});
$("#ovRows").addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.closest(".ov-row[tabindex]")) { e.preventDefault(); e.target.closest(".ov-row").click(); }
});

function renderWeightChart(ws, goal) {
  const svg = $("#weightChart");
  const title = svg.querySelector("title").outerHTML;
  const days = Number(document.querySelector('input[name="range"]:checked')?.value ?? 90);
  const from = shiftDay(localToday(), -days);
  const pts = ws.filter((w) => w.date >= from);
  $("#weightRange").textContent = pts.length ? `${fmtDay(pts[0].date, { month: "short", day: "numeric" })} – ${fmtDay(pts.at(-1).date, { month: "short", day: "numeric" })}` : "";
  if (!pts.length) {
    svg.innerHTML = `${title}<text x="300" y="120" text-anchor="middle" class="chart-empty">No weigh-ins in this period</text>`;
    return;
  }
  const vals = pts.map((w) => w.kg).concat(goal ? [goal] : []);
  // Whole-kilo axis with 3–5 ticks, padded so the lines never touch the edges.
  const span = Math.max(...vals) - Math.min(...vals);
  const step = span > 12 ? 5 : span > 5 ? 2 : 1;
  const lo = Math.floor((Math.min(...vals) - 0.5) / step) * step, hi = Math.ceil((Math.max(...vals) + 0.5) / step) * step;
  const W = 600, H = 260, L = 44, R = 44, T = 40, B = 30;
  // Start the axis at the first weigh-in in the range, not the start of the range,
  // so a few weeks of data fill the width instead of bunching up on the right.
  const start = pts[0].date > from ? pts[0].date : from;
  const t0 = Date.parse(start), t1 = Math.max(Date.parse(localToday()), t0 + 864e5);
  const mid = new Date((t0 + t1) / 2).toISOString().slice(0, 10);
  const x = (d) => L + ((Date.parse(d) - t0) / (t1 - t0 || 1)) * (W - L - R);
  const y = (v) => T + ((hi - v) / (hi - lo || 1)) * (H - T - B);
  const ticks = []; for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(v);
  const line = pts.map((w, n) => `${n ? "L" : "M"}${x(w.date).toFixed(1)},${y(w.kg).toFixed(1)}`).join("");
  const last = pts.at(-1);
  // Legend: the two lines, weight and goal.
  const legend = `<g class="chart-legend">
      <line class="chart-line" x1="${L}" x2="${L + 22}" y1="14" y2="14" /><circle class="chart-dot" cx="${L + 11}" cy="14" r="3.5" />
      <text x="${L + 30}" y="19">Weight</text>
      ${goal ? `<line class="chart-goal" x1="${L + 104}" x2="${L + 126}" y1="14" y2="14" /><text x="${L + 134}" y="19">Goal ${goal} kg</text>` : ""}
    </g>`;
  svg.innerHTML = title + legend +
    ticks.map((v) => `<line class="chart-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" /><text class="chart-axis" x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join("") +
    (goal ? `<line class="chart-goal" x1="${L}" x2="${W - R}" y1="${y(goal)}" y2="${y(goal)}"><title>Goal: ${goal} kg</title></line>` : "") +
    `<path class="chart-line" d="${line}" />` +
    pts.map((w) => `<circle class="chart-dot" cx="${x(w.date)}" cy="${y(w.kg)}" r="3.5"><title>${fmtDay(w.date)}: ${w.kg} kg</title></circle>`).join("") +
    `<text class="chart-last" x="${x(last.date) + 8}" y="${y(last.kg) + 5}">${last.kg}</text>` +
    `<text class="chart-axis" x="${L}" y="${H - 6}">${fmtDay(start, { month: "short", day: "numeric" })}</text>` +
    `<text class="chart-axis" x="${x(mid)}" y="${H - 6}" text-anchor="middle">${fmtDay(mid, { month: "short", day: "numeric" })}</text>` +
    `<text class="chart-axis" x="${W - R}" y="${H - 6}" text-anchor="end">Today</text>`;
}

function showTip(html, x, y) {
  const tip = $("#vizTip");
  tip.innerHTML = html;
  tip.hidden = false;
  const box = tip.parentElement.getBoundingClientRect();
  tip.style.left = `${Math.min(Math.max(x - box.left, 60), box.width - 60)}px`;
  tip.style.top = `${y - box.top}px`;
}

function renderKcalBars(byDay) {
  const max = Math.max(...byDay.map((x) => Math.max(x.kcal, x.goal + x.burned)), 1);
  const top = Math.ceil(max / 500) * 500;
  const el = $("#kcalBars");
  el.innerHTML = `
    <div class="db-axis">${[top, top / 2, 0].map((t) => `<span>${fmt(t)}</span>`).join("")}</div>
    <div class="db-plot">${[top, top / 2, 0].map((t) => `<i class="db-grid" style="bottom:${(t / top) * 100}%"></i>`).join("")}
      ${byDay.map((x) => `<button type="button" class="db-col${x.d === localToday() ? " today" : ""}${x.kcal > x.goal + x.burned ? " over" : ""}" data-day="${x.d}" aria-label="${fmtDay(x.d)}: ${fmt(x.kcal)} kcal">
        <span class="db-bar" style="height:${x.kcal ? Math.max((x.kcal / top) * 100, 1.5) : 0}%"></span>
        <span class="db-goal" style="bottom:${((x.goal + x.burned) / top) * 100}%"></span>
        <span class="db-label">${Number(x.d.slice(8))}</span></button>`).join("")}
    </div>`;
  el.onpointermove = (e) => {
    const col = e.target.closest(".db-col");
    if (!col) return void ($("#vizTip").hidden = true);
    const x = byDay.find((b) => b.d === col.dataset.day);
    const r = col.querySelector(".db-bar").getBoundingClientRect();
    showTip(`<b>${fmtDay(x.d)}</b><br>${fmt(x.kcal)} of ${fmt(x.goal + x.burned)} kcal`, r.left + r.width / 2, r.top);
  };
  el.onpointerleave = () => { $("#vizTip").hidden = true; };
  el.onclick = (e) => {
    const col = e.target.closest(".db-col");
    if (col) { day = col.dataset.day; location.hash = "#diary"; }
  };
}

function renderLog() {
  $("#log").innerHTML = doc.log.slice(0, 40).map((e) =>
    `<li><b>${esc(e.by)}</b> ${esc(e.msg)}<time>${timeAgo(e.t)}</time></li>`).join("") || `<li class="empty">No changes yet.</li>`;
}

// ---------------------------------------------------------------- add food

const foodForm = $("#foodForm");
const src = () => foodForm.querySelector('input[name="src"]:checked').value;
const mealNow = () => foodForm.querySelector('input[name="meal"]:checked')?.value;

// The meal that fits the time of day, for a new entry on today.
function mealForNow() {
  const h = new Date().getHours();
  return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 18 ? "snacks" : "dinner";
}

function mealChips(container, name, selected) {
  $(container).innerHTML = MEALS.map((m) => `<label class="cat-choice"><input type="radio" name="${name}" value="${m.id}"
    ${m.id === selected ? "checked" : ""} required /><span><span class="emoji">${m.emoji}</span>${m.name}</span></label>`).join("");
}

function openFood(meal) {
  if (!doc) return;
  review = [];
  mealChips("#mealChoices", "meal", meal || (day === localToday() ? mealForNow() : "lunch"));
  $("#foodTitle").textContent = `Add food · ${who} · ${dayLabel(day)}`;
  const last = store.get("fitness.src");
  (foodForm.querySelector(`input[name="src"][value="${last}"]`) ?? foodForm.querySelector('input[name="src"]')).checked = true;
  $("#recentSearch").value = "";
  $("#recipeSearch").value = "";
  clearManual();
  $("#foodCancel").textContent = "Cancel";
  showSrc();
  renderReview();
  $("#foodDlg").showModal();
}

function showSrc() {
  for (const p of foodForm.querySelectorAll(".src-pane")) p.hidden = p.dataset.src !== src();
  renderFoodLists();
}

foodForm.addEventListener("change", (e) => {
  if (e.target.name === "src") { store.set("fitness.src", src()); showSrc(); }
});

// Review list: each food scales with its portion (x1 = as first logged). When its weight is
// known, the portion is set in grams instead.
function renderReview() {
  $("#reviewBox").hidden = !review.length;
  const on = review.filter((r) => r.on);
  const kcal = on.reduce((s, r) => s + r.kcal * r.x, 0);
  $("#foodSubmit").disabled = !on.length;
  $("#foodSubmit").hidden = !review.length; // tapping a food logs it straight away; this is only for a list
  $("#foodSubmit").textContent = on.length ? `Log ${on.length} food${on.length === 1 ? "" : "s"} · ${fmt(kcal)} kcal` : "Log food";
  $("#reviewTotal").textContent = on.length > 1
    ? `Total: ${fmt(kcal)} kcal · P ${g(on.reduce((s, r) => s + r.p * r.x, 0))} · C ${g(on.reduce((s, r) => s + r.c * r.x, 0))} · F ${g(on.reduce((s, r) => s + r.f * r.x, 0))}`
    : "";
  const open = new Set([...$("#reviewList").querySelectorAll("details[open]")].map((d) => d.closest("li").dataset.n));
  $("#reviewList").innerHTML = review.map((r, n) => `<li class="${r.on ? "" : "off"}" data-n="${n}">
    <label class="rv-check"><input type="checkbox" data-k="on" ${r.on ? "checked" : ""} aria-label="Log ${esc(r.name)}" /></label>
    <div class="rv-main">
      <input class="rv-name" data-k="name" value="${esc(r.name)}" maxlength="80" aria-label="Food name" />
      <div class="rv-sub">
        <input class="rv-amount" data-k="amount" value="${esc(r.amount)}" maxlength="60" placeholder="Amount" aria-label="Amount" />
        ${r.grams
          ? `<label class="rv-x"><input data-k="grams" inputmode="decimal" value="${r0(r.grams * r.x)}" aria-label="Weight in grams" /> g</label>`
          : `<label class="rv-x">× <input data-k="x" inputmode="decimal" value="${r.x}" aria-label="Portions" /></label>`}
      </div>
      <div class="rv-nums">
        <label><input data-k="kcal" inputmode="decimal" value="${r0(r.kcal * r.x)}" /><span>kcal</span></label>
        <label><input data-k="p" inputmode="decimal" value="${r1(r.p * r.x)}" /><span>P g</span></label>
        <label><input data-k="c" inputmode="decimal" value="${r1(r.c * r.x)}" /><span>C g</span></label>
        <label><input data-k="f" inputmode="decimal" value="${r1(r.f * r.x)}" /><span>F g</span></label>
      </div>
      ${r.ref ? `<span class="rv-src muted small">Source: ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.ref)} ↗</a>` : esc(r.ref)}</span>` : ""}
      ${r.ingredients?.length ? ingredientList(r.ingredients, r.x, open.has(String(n))) : ""}
    </div>
    <button type="button" class="icon-btn" data-rv-remove title="Remove" aria-label="Remove ${esc(r.name)}">✕</button>
  </li>`).join("");
}

// How a dish was worked out: each ingredient's estimated weight and nutrition, with its source.
function ingredientList(list, x = 1, open = false) {
  return `<details class="ingredients"${open ? " open" : ""}><summary>How it was worked out: ${list.length} ingredient${list.length === 1 ? "" : "s"}</summary>
    <table><thead><tr><th>Ingredient</th><th>g</th><th>kcal</th><th>P</th><th>C</th><th>F</th></tr></thead><tbody>
    ${list.map((i) => `<tr><td>${i.url ? `<a href="${esc(i.url)}" target="_blank" rel="noopener" title="${esc(i.source || "Source")}">${esc(i.name)} ↗</a>` : esc(i.name)}</td>
      <td>${fmt(i.grams * x)}</td><td>${fmt(i.kcal * x)}</td><td>${r1(i.p * x)}</td><td>${r1(i.c * x)}</td><td>${r1(i.f * x)}</td></tr>`).join("")}
    </tbody></table></details>`;
}

$("#reviewList").addEventListener("change", (e) => {
  const li = e.target.closest("li[data-n]");
  const k = e.target.dataset.k;
  if (!li || !k) return;
  const r = review[Number(li.dataset.n)];
  if (k === "on") r.on = e.target.checked;
  else if (k === "name" || k === "amount") r[k] = e.target.value;
  else if (k === "x") {
    const x = num(e.target.value);
    if (x > 0 && x <= 20) r.x = x;
  } else if (k === "grams") {
    const grams = num(e.target.value);
    if (grams > 0 && grams <= 20 * r.grams) r.x = grams / r.grams;
  } else {
    const v = num(e.target.value);
    if (v >= 0) r[k] = v / r.x; // typed numbers are for the whole portion
  }
  renderReview();
});
$("#reviewList").addEventListener("click", (e) => {
  const li = e.target.closest("li[data-n]");
  if (li && e.target.closest("[data-rv-remove]")) { review.splice(Number(li.dataset.n), 1); renderReview(); }
});

// Builds add-list items (all at × 1) from foods logged before, saved foods or the manual form.
function reviewItems(items, source) {
  return items.map((i) => ({
    on: true, x: 1, source, name: i.name, amount: i.amount ?? "",
    kcal: Number(i.kcal) || 0, p: Number(i.p) || 0, c: Number(i.c) || 0, f: Number(i.f) || 0,
    fiber: i.fiber, sugar: i.sugar, sodium: i.sodium, grams: Number(i.grams) || 0, waterMl: Number(i.waterMl) || 0,
    ingredients: i.ingredients ?? [],
    ref: i.refName ?? "",
    url: i.ref ?? "",
  }));
}

// Logs straight to the chosen meal; the dialog stays open to add more.
async function logNow(food, row) {
  const meal = mealNow();
  row?.classList.add("adding");
  const ok = await sync.runOp({ op: "addFoods", person: who, date: day, meal, foods: [food] },
    `✅ Logged ${food.name}${food.grams ? ` · ${fmt(food.grams)} ${weightOf(food).unit}` : ""} · ${fmt(food.kcal)} kcal to ${MEALS.find((m) => m.id === meal).name.toLowerCase()}`);
  row?.classList.remove("adding");
  if (!ok) return false;
  row?.classList.add("added");
  $("#foodCancel").textContent = "Done";
  return true;
}

// The food to work amounts out from: itself, or when its weight isn't known, the same food
// logged with one.
const weighed = (f) => withFibre(weightOf(f) ? f : uniqueFoods(doc.foods.filter((x) => nameKey(x) === nameKey(f))).find(weightOf) ?? f);
// A food with no fibre number takes it from the newest log or saved food of the same name that
// has one, so it only needs entering once.
function withFibre(f) {
  const w = weightOf(f);
  if (!w || per100Of(f).fiber != null) return f;
  const key = nameKey(f);
  const has = (x) => nameKey(x) === key && weightOf(x) && per100Of(x).fiber != null;
  const from = doc.foods.filter(has).sort((a, b) => b.t - a.t)[0] ?? (doc.library ?? []).find(has);
  if (!from) return f;
  const { fiber } = per100Of(from);
  return { ...f, fiber: r1((fiber * w.size) / 100), per100: { ...per100Of(f), fiber } };
}
// The same amount as last time.
const sameAgain = (f) => {
  const w = weightOf(f);
  return { ...(w ? portionOf(f, w.size) : foodPayload(reviewItems([f], "recent")[0])), source: "recent" };
};
const per100Text = (n) => `${fmt(n.kcal)} kcal · P ${g(n.p)} · C ${g(n.c)} · F ${g(n.f)}${fibreText(n)}`;

// What one piece of a food weighs, and the log or saved food that says so: the food itself, or
// the same food logged or saved before with its pieces (newest first). { piece, from } or null.
function pieceFrom(f) {
  const same = [f, ...[...doc.foods].sort((a, b) => b.t - a.t), ...(doc.library ?? []), ...favouritesOf()]
    .filter((x) => x === f || nameKey(x) === nameKey(f));
  const from = same.find(pieceOf);
  if (!from) return null;
  const piece = pieceOf(from);
  // Name the portion it was first worked out from ("1 pack (7 pieces)"), not a later log that carried it.
  const first = same.findLast((x) => !x.pieceG && pieceOf(x)?.g === piece.g);
  return { piece, from: first ?? from };
}
// A logged or saved food in a few words: "1 pack (7 pieces), 31 g, logged Sat, Dec 20".
const logText = (x) => [x.amount, weightOf(x) ? `${fmt(weightOf(x).size)} ${weightOf(x).unit}` : "", x.date ? `logged ${fmtDay(x.date)}` : "saved"]
  .filter(Boolean).join(", ");

// How much of a food: grams (or ml), worked out from its benchmark per 100 g, or pieces (crackers
// in a pack, dumplings) for a food whose piece weight is known from how it was logged before, or
// from how many pieces were in a portion logged before. onLog(food) logs it and says whether
// that worked.
let portion = null;
const portionForm = $("#portionForm");
function openPortion(food, onLog) {
  const f = weighed(food);
  const w = weightOf(f);
  const pf = w?.unit === "g" ? pieceFrom(f) : null;
  portion = { f, w, onLog, piece: pf?.piece ?? null, from: pf?.from ?? null };
  $("#portionTitle").textContent = w ? cleanName(f.name) : f.name;
  $("#portionBase").textContent = w ? `Per 100 ${w.unit}: ${per100Text(per100Of(f))}` : `${f.amount || "1 portion"}: ${per100Text(f)}`;
  $("#portionNoWeight").hidden = !!w;
  $("#portionSizeLabel").textContent = w ? `How many ${w.unit === "ml" ? "ml" : "grams"}?` : "";
  $("#portionUnits").hidden = w?.unit !== "g";
  const el = portionForm.elements;
  el.size.value = w ? r1(w.size) : "";
  el.x.value = "1";
  el.weight.value = "";
  el.pack.value = "";
  el.pieces.value = String(piecesIn(f)?.n ?? 1);
  el.unit.value = portion.piece ? "pc" : "g";
  showPortionUnit();
  $("#portionDlg").showModal();
  focusPortion();
}
const byPiece = () => !$("#portionUnits").hidden && portionForm.elements.unit.value === "pc";
function focusPortion() {
  const el = portionForm.elements;
  const first = !portion.w ? el.x : !byPiece() ? el.size : portion.piece ? el.pieces : el.pack;
  first.focus();
  first.select();
}
function showPortionUnit() {
  const { f, w, piece, from } = portion;
  const pc = byPiece();
  $("#portionSizeRow").hidden = !w || pc;
  $("#portionPieceRow").hidden = !pc;
  $("#portionPackRow").hidden = !pc || !!piece;
  const word = piece?.word ?? "piece";
  $("#portionPcTab").textContent = piece && word !== "piece" ? `${pieceWord(word, 2)[0].toUpperCase()}${pieceWord(word, 2).slice(1)}` : "Pieces";
  $("#portionPieceLabel").textContent = `How many ${pieceWord(word, 2)}?`;
  if (pc && !piece) $("#portionPackLabel").textContent = `How many pieces were in the ${logText(f)}?`;
  renderPortion();
}
// The piece weight to use: known, or worked out from the pieces typed for the portion logged before.
function portionPiece() {
  if (portion.piece) return portion.piece;
  const n = num(portionForm.elements.pack.value);
  return n > 0 && n <= 1000 ? { g: Math.round((portion.w.size / n) * 100) / 100, word: "piece" } : null;
}
// The food as typed in the dialog, or null while the amount isn't a number.
function portionFood() {
  const { f, w } = portion;
  const v = (k) => num(portionForm.elements[k].value);
  if (w && byPiece()) {
    const piece = portionPiece();
    const n = v("pieces");
    if (!piece || !(n > 0) || n * piece.g > 10000) return null;
    return { ...portionOf(f, n * piece.g, { pieces: n, piece }), source: "recent" };
  }
  if (w) return v("size") > 0 && v("size") <= 10000 ? { ...portionOf(f, v("size"), { piece: portion.piece }), source: "recent" } : null;
  const x = v("x");
  if (!(x > 0 && x <= 100)) return null;
  const typed = portionForm.elements.weight.value.trim();
  if (!typed) return foodPayload({ ...reviewItems([f], "recent")[0], x });
  const one = v("weight");
  return one > 0 && one * x <= 10000 ? { ...portionOf({ ...f, grams: one }, one * x), source: "recent" } : null;
}
function renderPortion() {
  const food = portionFood();
  const pc = byPiece();
  $("#portionSubmit").disabled = !food;
  $("#portionCalc").textContent = food ? `= ${pc ? `${fmt(food.grams)} g · ` : ""}${per100Text(food)}` : pc && !portionPiece() ? "" : "Enter how much you had.";
  const piece = pc && portionPiece();
  $("#portionPieceNote").textContent = !pc ? ""
    : piece ? `1 ${piece.word} ≈ ${r1(piece.g)} g, worked out from the ${logText(portion.piece ? portion.from : portion.f)}.`
      : "Count the pieces in the portion logged before, once, and from then on this food can be logged by the piece.";
}
portionForm.addEventListener("change", (e) => {
  if (e.target.name === "unit") { showPortionUnit(); focusPortion(); }
});
portionForm.addEventListener("input", renderPortion);
portionForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const food = portionFood();
  if (!food) return;
  $("#portionSubmit").disabled = true;
  const ok = await portion.onLog(food);
  $("#portionSubmit").disabled = false;
  if (ok) $("#portionDlg").close();
});
$("#portionCancel").addEventListener("click", () => $("#portionDlg").close());

// Favourites and recent foods match on name, whatever the amount (nameKey). foodKey, with the
// amount, is only for foods taken off the recent list before that.
const foodKey = (f) => `${norm(f.name)}|${norm(f.amount)}`;
const favouritesOf = (p = who) => (doc.favourites ?? []).filter((f) => f.person === p);
const favouriteFor = (f) => favouritesOf().find((x) => nameKey(x) === nameKey(f));

// kind: "fav" (a favourite), "recent" (a food logged before) or "saved" (a recipe / saved food).
const pickRow = (f, kind) => {
  const fav = kind === "fav" || !!favouriteFor(f);
  const b = weighed(f);
  const w = weightOf(b);
  const n = w ? per100Of(b) : f; // the numbers shown: per 100 g when the weight is known
  return `<li data-${kind}="${esc(f.id)}" role="button" tabindex="0">
    <button type="button" class="star-btn${fav ? " on" : ""}" data-star title="${fav ? "Remove from favourites" : "Add to favourites"}" aria-label="${fav ? "Remove" : "Add"} ${esc(f.name)} ${fav ? "from" : "to"} favourites" aria-pressed="${fav}">${fav ? "★" : "☆"}</button>
    <div class="item-main"><span class="item-note"><b>${esc(w ? cleanName(f.name) : f.name)}</b></span>
      <span class="item-meta">${kind === "recent" && f.person && f.person !== who ? `${esc(f.person)}'s · ` : ""}${!w && f.amount ? `${esc(f.amount)} · ` : ""}P ${g(n.p)} · C ${g(n.c)} · F ${g(n.f)}${fibreText(n)}${w ? ` · ${kind === "saved" ? "serving" : "last"} ${piecesIn(b) ? `${esc(b.amount)}, ` : ""}${fmt(w.size)} ${w.unit}` : ""}</span>
      ${kind === "saved" && (f.recipe || f.ingredients?.length) ? `<details class="saved-recipe"><summary>Recipe</summary>
        ${f.ingredients?.length ? `<ul>${f.ingredients.map((i) => `<li>${esc(i.name)}${i.grams ? ` · ${r1(i.grams)} g` : ""} · ${fmt(i.kcal)} kcal</li>`).join("")}</ul>` : ""}
        ${f.recipe ? `<p>${esc(f.recipe).replace(/\n/g, "<br>")}</p>` : ""}</details>` : ""}</div>
    <div class="item-amt">${fmt(n.kcal)}${w ? `<small>per 100 ${w.unit}</small>` : ""}</div>
    ${kind === "recent" ? `<button type="button" class="icon-btn" data-hide-recent title="Remove from recent foods" aria-label="Remove ${esc(f.name)} from recent foods">🗑</button>` : ""}
    ${kind === "saved" ? `<button type="button" class="icon-btn" data-del-saved="${esc(f.id)}" title="Remove from recipes" aria-label="Remove ${esc(f.name)} from recipes">🗑</button>` : ""}
    ${againButton(b)}</li>`;
};
// ＋ on a food: logs the same amount as last time, without asking.
const againButton = (f) => {
  const w = weightOf(f);
  const what = `Log ${w && piecesIn(f) ? f.amount : w ? `${fmt(w.size)} ${w.unit}` : f.amount || "1 portion"} of ${w ? cleanName(f.name) : f.name}`;
  return `<button type="button" class="recent-add" data-again title="${esc(what)}" aria-label="${esc(what)}">＋</button>`;
};

// 🕒 Recent: this person's favourites first, then foods either of them logged before (newest
// first, one per food whatever the amount, leaving out ones already in favourites), so whatever one
// person eats is ready for the other to add too.
function renderRecent() {
  const q = norm($("#recentSearch").value);
  const match = (f) => !q || norm(f.name).includes(q);
  // Most-logged first (times either of them logged it in the last 60 days, by name), then A–Z.
  const since = shiftDay(localToday(), -60);
  const uses = new Map();
  for (const f of doc.foods) if (f.date >= since) uses.set(nameKey(f), (uses.get(nameKey(f)) ?? 0) + 1);
  const used = (f) => uses.get(nameKey(f)) ?? 0;
  const favs = uniqueFoods(favouritesOf()).filter(match).sort((a, b) => used(b) - used(a) || a.name.localeCompare(b.name));
  const seen = new Set(favouritesOf().map(nameKey));
  // Foods removed with 🗑 stay off the list until someone logs them again.
  const hidden = new Map((doc.hiddenRecent ?? []).map((h) => [h.key, h.t]));
  const shown = (f) => match(f) && !seen.has(nameKey(f)) && f.t > Math.max(hidden.get(foodKey(f)) ?? 0, hidden.get(`${nameKey(f)}|*`) ?? 0);
  const list = uniqueFoods(doc.foods.filter(shown)).slice(0, 40);
  $("#recentList").innerHTML =
    (favs.length ? `<li class="list-head">⭐ Favourites</li>${favs.map((f) => pickRow(f, "fav")).join("")}` : "") +
    (list.length ? `<li class="list-head">🕒 Logged recently</li>${list.map((f) => pickRow(f, "recent")).join("")}` : "") ||
    `<li class="muted small">${q ? "No match." : "Foods you log will show up here, ready to add again."}</li>`;
}

// 📖 Recipes: the shared saved foods and recipes.
function renderRecipes() {
  const q = norm($("#recipeSearch").value);
  const list = (doc.library ?? []).filter((f) => !q || norm(f.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  $("#recipeList").innerHTML = list.map((f) => pickRow(f, "saved")).join("") ||
    `<li class="muted small">${q ? "No match." : "No recipes yet. Ask Claude to save one, or tap a logged food in the diary and choose ⭐ Save food."}</li>`;
}

const renderFoodLists = () => { if (src() === "recent") renderRecent(); else if (src() === "recipes") renderRecipes(); };
$("#recentSearch").addEventListener("input", renderRecent);
$("#recipeSearch").addEventListener("input", renderRecipes);

async function toggleFavourite(f) {
  const fav = favouriteFor(f);
  if (fav) {
    // The same food may have been a favourite in several amounts.
    for (const x of favouritesOf().filter((x) => nameKey(x) === nameKey(f))) await sync.runOp({ op: "removeFavourite", id: x.id }, `Removed ${f.name} from favourites`);
  } else {
    const keep = ["name", "amount", "kcal", "p", "c", "f", "fiber", "sugar", "sodium", "grams", "per100", "pieceG", "pieceName", "waterMl", "ref", "refName", "ingredients", "note"];
    await sync.runOp({ op: "addFavourite", person: who, food: Object.fromEntries(keep.filter((k) => f[k] !== undefined).map((k) => [k, f[k]])) }, `⭐ ${f.name} added to favourites`);
  }
  renderFoodLists();
}

async function onFoodListClick(e) {
  if (e.target.closest("details")) return; // opening a recipe
  const li = e.target.closest("[data-recent], [data-saved], [data-fav]");
  if (!li) return;
  const f = li.dataset.saved ? doc.library.find((x) => x.id === li.dataset.saved)
    : li.dataset.fav ? favouritesOf().find((x) => x.id === li.dataset.fav)
    : doc.foods.find((x) => x.id === li.dataset.recent);
  if (!f) return;
  if (e.target.closest("[data-star]")) return toggleFavourite(f);
  if (e.target.closest("[data-hide-recent]")) {
    if (confirm(`Remove ${f.name} from recent foods? It stays in the diary, and comes back here if it's logged again.`)) {
      await sync.runOp({ op: "hideRecent", name: cleanName(f.name), amount: "*" }, `Removed ${f.name} from recent foods`);
      renderRecent();
    }
    return;
  }
  if (e.target.closest("[data-del-saved]")) {
    if (confirm(`Remove ${f.name} from recipes?`)) {
      await sync.runOp({ op: "deleteLibraryFood", id: f.id }, `Removed ${f.name}`);
      renderRecipes();
    }
    return;
  }
  if (li.classList.contains("adding")) return;
  if (e.target.closest("[data-again]")) await logNow(sameAgain(weighed(f)), li);
  else openPortion(f, (food) => logNow(food, li));
}
$("#recentList").addEventListener("click", onFoodListClick);
$("#recipeList").addEventListener("click", onFoodListClick);

// ✏️ Manual: the numbers are per 100 g (as on a label) and the amount eaten is worked out, or
// they're for the amount eaten.
const mPer100 = () => foodForm.querySelector('input[name="mBasis"]:checked').value === "100";
const mNums = ["#mKcal", "#mP", "#mC", "#mF"];
// Fibre as typed: left out when blank, as that means not known rather than none.
const typedFibre = (v) => (String(v).trim() !== "" && num(v) >= 0 ? { fiber: num(v) } : {});
function clearManual() {
  for (const id of ["#mName", "#mGrams", "#mAmount", "#mFiber", ...mNums]) $(id).value = "";
  renderManual();
}
// The food as typed, or a message saying what's missing.
function manualFood() {
  const name = $("#mName").value.trim();
  const grams = num($("#mGrams").value);
  const [kcal, p, c, f] = mNums.map((id) => num($(id).value));
  const n = { kcal, p: p || 0, c: c || 0, f: f || 0, ...typedFibre($("#mFiber").value) };
  if (!name) return "Name the food";
  if ($("#mKcal").value.trim() === "" || !(kcal >= 0)) return "Enter the calories";
  if ($("#mGrams").value.trim() && !(grams > 0)) return "Check the grams";
  if (mPer100()) return grams > 0 ? { name, ...fromPer100(n, grams), grams, per100: n, source: "manual" } : "Enter how many grams you had";
  return { name, amount: $("#mAmount").value.trim(), ...n, kcal: r0(kcal), ...(grams > 0 ? { grams, per100: toPer100(n, grams) } : {}), source: "manual" };
}
function renderManual() {
  $("#mAmountRow").hidden = mPer100();
  const food = manualFood();
  $("#mCalc").textContent = typeof food === "string" || !food.grams ? ""
    : mPer100() ? `${fmt(food.grams)} g = ${per100Text(food)}` : `Per 100 g: ${per100Text(food.per100)}`;
}
foodForm.addEventListener("input", (e) => { if (e.target.closest('[data-src="manual"]')) renderManual(); });
// A food logged before fills in its own numbers per 100 g.
$("#mName").addEventListener("change", () => {
  const key = nameKey({ name: $("#mName").value });
  if (!key || !mPer100() || mNums.some((id) => $(id).value.trim())) return;
  const known = uniqueFoods(doc.foods.filter((f) => nameKey(f) === key)).find(weightOf);
  if (!known) return;
  const n = per100Of(withFibre(known));
  ["kcal", "p", "c", "f"].forEach((k, i) => { $(mNums[i]).value = r1(n[k]); });
  $("#mFiber").value = n.fiber == null ? "" : r1(n.fiber);
  renderManual();
});
$("#manualAdd").addEventListener("click", async () => {
  const food = manualFood();
  if (typeof food === "string") return toast(food);
  if (await logNow(food)) clearManual();
});

// A food as the API takes it, from an item in the add list (scaled by its × amount).
const foodPayload = (r) => ({
    name: r.name.trim() || "Food", source: r.source,
    amount: r.x !== 1 && !r.grams ? `${r.amount.trim() || "1 portion"} × ${r.x}` : r.amount.trim(),
    kcal: r0(r.kcal * r.x), p: r1(r.p * r.x), c: r1(r.c * r.x), f: r1(r.f * r.x),
    ...(r.fiber != null ? { fiber: r1(r.fiber * r.x) } : {}), ...(r.sugar ? { sugar: r1(r.sugar * r.x) } : {}), ...(r.sodium ? { sodium: r0(r.sodium * r.x) } : {}),
    ...(r.grams ? { grams: r0(r.grams * r.x) } : {}),
    ...(r.waterMl ? { waterMl: r0(r.waterMl * r.x) } : {}),
    ...(r.url ? { ref: r.url, refName: r.ref } : {}),
    ...(r.ingredients?.length ? { ingredients: r.ingredients.map((i) => ({
      name: i.name, grams: r0(i.grams * r.x), kcal: r0(i.kcal * r.x), p: r1(i.p * r.x), c: r1(i.c * r.x), f: r1(i.f * r.x),
      ...(i.url ? { url: i.url } : {}), ...(i.source ? { source: i.source } : {}),
    })) } : {}),
  });

foodForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const foods = review.filter((r) => r.on).map(foodPayload);
  if (!foods.length) return;
  const meal = mealNow();
  const btn = $("#foodSubmit");
  btn.disabled = true;
  const ok = await sync.runOp({ op: "addFoods", person: who, date: day, meal, foods },
    `Logged ${fmt(sum(foods, "kcal"))} kcal to ${MEALS.find((m) => m.id === meal).name.toLowerCase()}`);
  btn.disabled = false;
  if (ok) $("#foodDlg").close();
});
$("#foodCancel").addEventListener("click", () => $("#foodDlg").close());

// ---------------------------------------------------------------- edit a logged food

const editForm = $("#editForm");
let editBase = null; // the food's numbers per 100 g; a new weight is worked out from them
const editScale = () => (editing.grams && num(editForm.elements.grams.value) > 0 ? num(editForm.elements.grams.value) / editing.grams : 1);
function renderEditBase() {
  $("#editBase").textContent = editBase ? `Per 100 g: ${per100Text(editBase)}. Change the weight and the rest is worked out.` : "Add the weight and this food can be logged in any amount.";
}
editForm.addEventListener("input", (e) => {
  const el = editForm.elements;
  const grams = num(el.grams.value);
  if (!(grams > 0)) return;
  if (e.target.name === "grams" && editBase) {
    const n = fromPer100(editBase, grams);
    for (const k of ["kcal", "p", "c", "f"]) el[k].value = n[k];
    if (n.fiber != null) el.fiber.value = n.fiber;
    if (editing.waterMl) el.waterMl.value = r0(editing.waterMl * editScale());
    el.amount.value = editScale() === 1 ? editing.amount ?? "" : ""; // "1 bowl" no longer fits
  } else if (["kcal", "p", "c", "f", "fiber"].includes(e.target.name)) {
    // Corrected numbers become the new benchmark (sugar and sodium stay as they were).
    const { fiber: _, ...rest } = editBase ?? {};
    editBase = { ...rest, ...toPer100({ kcal: num(el.kcal.value) || 0, p: num(el.p.value) || 0, c: num(el.c.value) || 0, f: num(el.f.value) || 0, ...typedFibre(el.fiber.value) }, grams) };
    renderEditBase();
  }
});
function openEdit(f) {
  editing = f;
  mealChips("#editMeals", "editMeal", f.meal);
  for (const k of ["name", "amount", "grams", "kcal", "p", "c", "f", "fiber", "waterMl"]) editForm.elements[k].value = f[k] ?? "";
  editBase = f.grams ? per100Of(f) : null;
  renderEditBase();
  const extra = [f.sugar ? `sugar ${g(f.sugar)}` : "", f.sodium ? `sodium ${fmt(f.sodium)} mg` : ""].filter(Boolean).join(" · ");
  $("#editMeta").innerHTML = `${esc(extra)}${extra ? ". " : ""}${f.ref ? `Source: <a href="${esc(f.ref)}" target="_blank" rel="noopener">${esc(f.refName || "link")} ↗</a>. ` : ""}Added by ${esc(f.by)} ${timeAgo(f.t)}${f.editedBy ? `, edited by ${esc(f.editedBy)}` : ""}.`
    + (f.ingredients?.length ? ingredientList(f.ingredients) : "");
  $("#editDlg").showModal();
}
editForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (k) => editForm.elements[k].value;
  const x = editScale();
  const more = (k, round) => (editing[k] == null ? undefined : round(editing[k] * x));
  if (await sync.runOp({ op: "updateFood", id: editing.id, meal: editForm.querySelector('input[name="editMeal"]:checked')?.value,
    name: v("name"), amount: v("amount"), kcal: num(v("kcal")), p: num(v("p")) || 0, c: num(v("c")) || 0, f: num(v("f")) || 0,
    fiber: typedFibre(v("fiber")).fiber, sugar: more("sugar", r1), sodium: more("sodium", r0),
    grams: num(v("grams")) > 0 ? num(v("grams")) : "", per100: editBase ?? undefined,
    ...(x !== 1 && editing.ingredients ? { ingredients: scaleIngredients(editing.ingredients, x) } : {}), waterMl: num(v("waterMl")) > 0 ? num(v("waterMl")) : "" }, "Saved")) $("#editDlg").close();
});
$("#editDelete").addEventListener("click", async () => {
  if (await sync.runOp({ op: "deleteFood", id: editing.id }, `Removed ${editing.name}`)) $("#editDlg").close();
});
$("#editCancel").addEventListener("click", () => $("#editDlg").close());
$("#editKeep").addEventListener("click", async () => {
  const f = editing;
  const same = (doc.library ?? []).find((x) => nameKey(x) === nameKey(f) && (weightOf(x) || norm(x.amount) === norm(f.amount)));
  if (same) return toast(`${f.name} is already in saved foods`);
  const keep = ["name", "amount", "kcal", "p", "c", "f", "fiber", "sugar", "sodium", "grams", "per100", "pieceG", "pieceName", "waterMl", "ref", "refName", "ingredients", "note"];
  await sync.runOp({ op: "saveLibraryFood", ...Object.fromEntries(keep.filter((k) => f[k] !== undefined).map((k) => [k, f[k]])) }, `⭐ Saved ${f.name}`);
});

// ---------------------------------------------------------------- exercise and weight

const exForm = $("#exForm");
function exEstimate() {
  const name = exForm.elements.name.value.trim().toLowerCase();
  const met = EXERCISES.find(([, n]) => n.toLowerCase() === name)?.[2] ?? 5;
  const kg = latestWeight()?.kg;
  const min = num(exForm.elements.minutes.value);
  return kg && min > 0 ? r0((met * kg * min) / 60) : null;
}
function updateExHint() {
  const est = exEstimate();
  $("#exHint").textContent = exForm.elements.kcal.value.trim() ? ""
    : est ? `About ${fmt(est)} kcal for ${who} at ${latestWeight().kg} kg. Enter your watch's number to use that instead.`
      : latestWeight() ? "" : "Log your weight to have calories burned worked out for you.";
}
// ⌚ Strava: workouts from Garmin, Life Fitness etc. come in by themselves once connected.
function renderStrava() {
  const link = doc.strava?.[who];
  $("#stravaLine").innerHTML = link
    ? `⌚ Workouts from ${esc(who)}'s Strava (${esc(link.name)}) are added automatically. <button type="button" class="linkish" data-strava="sync">Sync now</button> · <button type="button" class="linkish" data-strava="disconnect">Disconnect</button>`
    : `⌚ <button type="button" class="linkish" data-strava="connect">Connect ${esc(who)}'s Strava</button> to add workouts automatically.`;
}
async function stravaAction(action) {
  try {
    if (action === "connect") {
      if (me() && me() !== who && !confirm(`Log in to Strava as ${who}? Their workouts will go into ${who}'s diary.`)) return;
      location.href = (await postJson("/api/strava/connect", { person: who })).url;
    } else if (action === "sync") {
      toast("Checking Strava…");
      const { added } = await postJson("/api/strava/sync", { person: who });
      toast(added ? `Added ${added} workout${added === 1 ? "" : "s"} from Strava` : "Up to date with Strava");
    } else if (action === "disconnect") {
      if (!confirm(`Stop syncing ${who}'s Strava? Workouts already added stay in the diary.`)) return;
      await postJson("/api/strava/disconnect", { person: who });
      toast("Strava disconnected");
    }
  } catch (err) {
    toast(err.message);
  }
}
// Back from Strava's login page: /fitness/?strava=connected|error
(function stravaReturn() {
  const q = new URLSearchParams(location.search);
  const state = q.get("strava");
  if (!state) return;
  if (state === "connected") {
    const n = Number(q.get("added")) || 0;
    toast(`⌚ ${q.get("person") ?? "Strava"} connected${n ? ` · added ${n} recent workout${n === 1 ? "" : "s"}` : ""}`);
    if (q.get("person")) { who = q.get("person"); store.set("fitness.person", who); }
  } else toast(q.get("msg") || "Strava wasn't connected");
  history.replaceState(null, "", `${location.pathname}${location.hash || "#diary"}`);
})();

function openExercise(x = null) {
  editingEx = x;
  exForm.reset();
  $("#exTitle").textContent = x ? "Edit exercise" : "Add exercise";
  $("#exSave").textContent = x ? "Save" : "Add";
  $("#exChoices").hidden = !!x;
  if (x) {
    const f = exForm.elements;
    f.name.value = x.name;
    f.minutes.value = x.minutes;
    f.kcal.value = x.kcal;
    f.note.value = x.note ?? "";
    $("#exHint").textContent = x.stravaId ? "From Strava. Change the calories to match Garmin if they differ; later Strava changes won't overwrite them." : "";
    return $("#exDlg").showModal();
  }
  $("#exChoices").innerHTML = EXERCISES.map(([e, n]) => `<label class="cat-choice"><input type="radio" name="exPick" value="${esc(n)}" /><span><span class="emoji">${e}</span>${esc(n)}</span></label>`).join("");
  updateExHint();
  $("#exDlg").showModal();
}
$("#addExercise").addEventListener("click", () => openExercise());
exForm.addEventListener("input", (e) => {
  if (e.target.name === "exPick") exForm.elements.name.value = e.target.value;
  if (!editingEx) updateExHint();
});
exForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = exForm.elements;
  const minutes = num(f.minutes.value);
  if (!(minutes > 0)) return toast("Enter the minutes");
  const kcal = f.kcal.value.trim() ? num(f.kcal.value) : exEstimate();
  if (!(kcal >= 0)) return toast("Enter the calories burned, or log your weight so they can be worked out");
  const op = editingEx
    ? { op: "updateExercise", id: editingEx.id, name: f.name.value, minutes, kcal, note: f.note.value }
    : { op: "addExercise", person: who, date: day, name: f.name.value, minutes, kcal, note: f.note.value };
  if (await sync.runOp(op, editingEx ? "Exercise saved" : `Added ${f.name.value}`)) $("#exDlg").close();
});
$("#exCancel").addEventListener("click", () => $("#exDlg").close());

const addWater = (ml) => sync.runOp({ op: "addWater", person: who, date: day, ml }, `💧 Added ${fmt(ml)} ml`);
const showWaterSave = () => {
  const on = $("#waterForm").elements.save.checked;
  $("#waterNameRow").hidden = !on;
  $("#waterSaveNote").hidden = !on;
};
$("#waterForm").elements.save.addEventListener("change", showWaterSave);
$("#waterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  const ml = num(f.ml.value);
  if (!(ml > 0 && ml <= 5000)) return toast("Enter the amount in ml");
  if (f.save.checked) {
    const name = f.name.value.trim() || `${fmt(ml)} ml`;
    if (!(await sync.runOp({ op: "addWaterCup", person: who, name, ml }, `Saved the ${name} button`))) return;
  }
  if (await addWater(ml)) $("#waterDlg").close();
});
$("#waterCancel").addEventListener("click", () => $("#waterDlg").close());

// ---------------------------------------------------------------- drinks

// A drink is a food with waterMl: it goes in the food diary and its ml count toward water too.
const drinkForm = $("#drinkForm");
const drinkMeal = () => drinkForm.querySelector('input[name="drinkMeal"]:checked')?.value;
const drinkKey = nameKey;

function openDrink() {
  if (!doc) return;
  drinkForm.reset();
  mealChips("#drinkMeals", "drinkMeal", day === localToday() ? mealForNow() : "snacks");
  $("#drinkTitle").textContent = `🥤 Add a drink · ${who} · ${dayLabel(day)}`;
  $("#drinkCancel").textContent = "Cancel";
  renderDrinks();
  $("#drinkDlg").showModal();
}

// Drinks either of you had before (favourites first, then most-logged in the last 60 days), one tap to log again.
function renderDrinks() {
  const since = shiftDay(localToday(), -60);
  const uses = new Map();
  for (const f of doc.foods) if (f.waterMl && f.date >= since) uses.set(drinkKey(f), (uses.get(drinkKey(f)) ?? 0) + 1);
  const favs = uniqueFoods(favouritesOf().filter((x) => x.waterMl));
  const list = [...favs, ...uniqueFoods(doc.foods.filter((x) => x.waterMl)).filter((f) => !favs.some((x) => drinkKey(x) === drinkKey(f)))];
  const fav = (f) => (favouriteFor(f) ? 1 : 0);
  list.sort((a, b) => fav(b) - fav(a) || (uses.get(drinkKey(b)) ?? 0) - (uses.get(drinkKey(a)) ?? 0) || b.t - a.t);
  $("#drinkList").innerHTML = list.slice(0, 20).map((f) => { const w = weightOf(f); const n = per100Of(f); return `<li data-drink="${esc(f.id)}" role="button" tabindex="0">
    <div class="item-main"><span class="item-note">${favouriteFor(f) ? "★ " : ""}<b>${esc(cleanName(f.name))}</b></span>
      <span class="item-meta">P ${g(n.p)} · C ${g(n.c)} · F ${g(n.f)} · last ${fmt(w.size)} ${w.unit} (💧 ${fmt(f.waterMl)} ml)</span></div>
    <div class="item-amt">${fmt(n.kcal)}<small>per 100 ${w.unit}</small></div>
    ${againButton(f)}</li>`; }).join("")
    || `<li class="muted small">Drinks you add show up here, ready to add again.</li>`;
}

async function logDrink(food, row) {
  const meal = drinkMeal();
  row?.classList.add("adding");
  const ok = await sync.runOp({ op: "addFoods", person: who, date: day, meal, foods: [food] },
    `🥤 Logged ${food.name} · ${fmt(food.kcal)} kcal${food.waterMl ? ` · 💧 ${fmt(food.waterMl)} ml` : ""}`);
  row?.classList.remove("adding");
  if (ok) { row?.classList.add("added"); $("#drinkCancel").textContent = "Done"; }
  return ok;
}

$("#drinkList").addEventListener("click", (e) => {
  const li = e.target.closest("[data-drink]");
  if (!li || li.classList.contains("adding")) return;
  const id = li.dataset.drink;
  const f = doc.foods.find((x) => x.id === id) ?? favouritesOf().find((x) => x.id === id);
  if (!f) return;
  if (e.target.closest("[data-again]")) logDrink(sameAgain(f), li);
  else openPortion(f, (food) => logDrink(food, li));
});

drinkForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (k) => drinkForm.elements[k].value.trim();
  const name = v("name");
  const ml = num(v("ml"));
  const kcal = v("kcal") === "" ? 0 : num(v("kcal"));
  const water = drinkForm.elements.water.checked;
  if (!(ml > 0 && ml <= 5000)) return toast("Enter how many ml");
  if (!(kcal >= 0)) return toast("Check the calories");
  const macros = { p: num(v("p")) || 0, c: num(v("c")) || 0, f: num(v("f")) || 0, ...typedFibre(v("fiber")) };
  // Plain water: just the water log.
  if ((!name || /^(plain )?water$/i.test(name)) && !kcal && !macros.p && !macros.c && !macros.f) {
    if (await addWater(ml)) $("#drinkDlg").close();
    return;
  }
  if (!name) return toast("Name the drink");
  const food = { name, amount: water ? "" : `${fmt(ml)} ml`, kcal: r0(kcal), ...macros, source: "manual", ...(water ? { grams: r0(ml), waterMl: r0(ml) } : {}) };
  if (await logDrink(food)) $("#drinkDlg").close();
});
$("#drinkCancel").addEventListener("click", () => $("#drinkDlg").close());
$("#addDrink").addEventListener("click", openDrink);
$("#foodToDrink").addEventListener("click", () => {
  const meal = mealNow();
  $("#foodDlg").close();
  openDrink();
  if (meal) drinkForm.querySelector(`input[name="drinkMeal"][value="${meal}"]`).checked = true;
});

$("#addWeight").addEventListener("click", () => {
  const f = $("#weightForm").elements;
  f.kg.value = latestWeight()?.kg ?? "";
  f.date.value = day > localToday() ? localToday() : day;
  f.date.max = localToday();
  $("#weightDlg").showModal();
  f.kg.select();
});
$("#weightForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  const kg = num(f.kg.value);
  if (!(kg > 0)) return toast("Enter your weight in kg");
  if (await sync.runOp({ op: "addWeight", person: who, date: f.date.value, kg }, `Logged ${kg} kg`)) $("#weightDlg").close();
});
$("#weightCancel").addEventListener("click", () => $("#weightDlg").close());

// ---------------------------------------------------------------- goals

const goalsForm = $("#goalsForm");
function goalPreview() {
  const f = goalsForm.elements;
  const pr = {
    ...doc.profiles[who], sex: f.sex.value, birthYear: num(f.birthYear.value) || null, heightCm: num(f.heightCm.value) || null,
    weeklyKg: num(f.weeklyKg.value), activity: f.activity.value, kcalTarget: num(f.kcalTarget.value) || null,
    macros: { p: num(f.mp.value) || 0, c: num(f.mc.value) || 0, f: num(f.mf.value) || 0 },
  };
  const kg = num(f.currentKg.value);
  const saved = { profiles: doc.profiles, weights: doc.weights };
  doc.profiles = { ...doc.profiles, [who]: pr };
  if (kg > 0) doc.weights = [...doc.weights, { person: who, date: "9998-12-31", kg, t: 0 }];
  const t = fitnessTargets(doc, who, "9999");
  Object.assign(doc, saved);
  $("#goalCalc").textContent = t.calc
    ? `Burns about ${fmt(t.calc.tdee)} kcal a day, so the goal is ${fmt(t.calc.kcal)} kcal a day${t.calc.kcal === t.calc.floor ? " (the safe minimum)" : ""}.${pr.kcalTarget ? ` Using your override of ${fmt(pr.kcalTarget)} instead.` : ""}`
    : "Fill in sex, year of birth, height and weight to work out your calorie goal.";
  const total = pr.macros.p + pr.macros.c + pr.macros.f;
  $("#macroCalc").textContent = total === 100
    ? `${fmt(t.p)}g protein · ${fmt(t.c)}g carbs · ${fmt(t.f)}g fat a day`
    : `These add up to ${total}%; make them 100%.`;
}
function openGoals() {
  if (!doc) return;
  const pr = doc.profiles[who] ?? {};
  const f = goalsForm.elements;
  $("#goalsWho").textContent = who;
  f.sex.value = pr.sex ?? "";
  f.birthYear.value = pr.birthYear ?? "";
  f.heightCm.value = pr.heightCm ?? "";
  f.currentKg.value = latestWeight()?.kg ?? "";
  f.goalKg.value = pr.goalKg ?? "";
  f.weeklyKg.value = String(pr.weeklyKg ?? -0.5);
  f.activity.value = pr.activity ?? "light";
  f.kcalTarget.value = pr.kcalTarget ?? "";
  f.waterMl.value = pr.waterMl ?? "";
  f.fiberG.value = pr.fiberG ?? "";
  f.addExercise.checked = pr.addExercise !== false;
  f.overAlert.checked = !!pr.overAlert;
  f.makeUp.checked = !!pr.makeUp;
  f.mp.value = pr.macros?.p ?? 30;
  f.mc.value = pr.macros?.c ?? 40;
  f.mf.value = pr.macros?.f ?? 30;
  goalPreview();
  $("#goalsDlg").showModal();
}
goalsForm.addEventListener("input", goalPreview);
goalsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = goalsForm.elements;
  const kg = num(f.currentKg.value);
  const latest = latestWeight();
  if (kg > 0 && kg !== latest?.kg && !(await sync.runOp({ op: "addWeight", person: who, date: localToday(), kg }))) return;
  if (await sync.runOp({
    op: "saveProfile", person: who, sex: f.sex.value, birthYear: f.birthYear.value, heightCm: f.heightCm.value,
    goalKg: f.goalKg.value, weeklyKg: f.weeklyKg.value, activity: f.activity.value, kcalTarget: f.kcalTarget.value, waterMl: f.waterMl.value, fiberG: f.fiberG.value, addExercise: f.addExercise.checked, overAlert: f.overAlert.checked, makeUp: f.makeUp.checked,
    macros: { p: num(f.mp.value), c: num(f.mc.value), f: num(f.mf.value) },
  }, "Goals saved")) $("#goalsDlg").close();
});
$("#goalsCancel").addEventListener("click", () => $("#goalsDlg").close());

// ---------------------------------------------------------------- wiring

document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add-food]");
  if (add) return openFood(add.dataset.addFood || null);
  if (e.target.closest("[data-open-goals]")) return openGoals();
  const row = e.target.closest("[data-edit-food]");
  if (row) return openEdit(doc.foods.find((f) => f.id === row.dataset.editFood));
  const ex = e.target.closest("[data-del-ex]");
  if (ex) return sync.runOp({ op: "deleteExercise", id: ex.dataset.delEx }, "Exercise removed");
  if (e.target.closest("#addWaterOther")) {
    $("#waterForm").reset();
    showWaterSave();
    return $("#waterDlg").showModal();
  }
  const dc = e.target.closest("[data-del-cup]");
  if (dc) return sync.runOp({ op: "removeWaterCup", person: who, id: dc.dataset.delCup }, "Water button removed");
  const wa = e.target.closest("[data-add-water]");
  if (wa) return addWater(Number(wa.dataset.addWater));
  const dw = e.target.closest("[data-del-water]");
  if (dw) return sync.runOp({ op: "deleteWater", id: dw.dataset.delWater }, "Water removed");
  const exRow = e.target.closest("[data-edit-ex]");
  if (exRow) return openExercise(doc.exercises.find((x) => x.id === exRow.dataset.editEx));
  const st = e.target.closest("[data-strava]");
  if (st) return stravaAction(st.dataset.strava);
  const w = e.target.closest("[data-del-weight]");
  if (w) return sync.runOp({ op: "deleteWeight", id: w.dataset.delWeight }, "Weigh-in removed");
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target.closest?.("[data-edit-food], [data-edit-ex], [data-recent], [data-fav], [data-saved], [data-drink]");
  if (el && !e.target.closest("button, summary")) { e.preventDefault(); el.click(); }
});

$("#personPick").addEventListener("change", (e) => {
  who = e.target.value;
  store.set("fitness.person", who);
  render();
});
$("#prevDay").addEventListener("click", () => { day = shiftDay(day, -1); render(); });
$("#nextDay").addEventListener("click", () => { day = shiftDay(day, 1); render(); });
$("#dayInput").addEventListener("change", (e) => { if (e.target.value) { day = e.target.value; render(); } });
$("#rangePick").addEventListener("change", () => render());

for (const btn of document.querySelectorAll(".fold-tab")) {
  btn.addEventListener("click", () => {
    const open = !btn.classList.contains("active");
    btn.classList.toggle("active", open);
    btn.setAttribute("aria-expanded", String(open));
    $(`#${btn.dataset.fold}`).hidden = !open;
  });
}

function readScreen() {
  if (location.hash === "#toilet") return location.replace("/toilet/"); // moved to its own page
  if (location.hash === "#workouts") return location.replace("/workouts/"); // now its own module
  screen = location.hash === "#progress" ? "progress" : "diary";
  render();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", readScreen);
setInterval(() => { if (doc) renderLog(); }, 60000);
setupIdentity();
readScreen();
sync.start();
