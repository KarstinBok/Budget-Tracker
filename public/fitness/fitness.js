// Food & fitness – client for /fitness/ (netlify/functions/fitness.mjs, /api/fitness).
// A diary per person, like the big calorie-counting apps: each day's food in four meals
// (breakfast, lunch, snacks, dinner), exercise, and calories and macros left against goals
// worked out from body details and a weight goal. In the app, food can be added again from
// foods logged before, or typed in. Photos and descriptions go to Claude in the Claude app,
// which works out the nutrition and logs it through the connector (netlify/functions/mcp.mjs).
// 🏋️ Workouts logs gym sessions: each exercise's sets of reps × kg, with last time and best sets.
// 📈 Progress shows weight against the goal and recent calories.

import {
  $, esc, store, localToday, fmtDay, timeAgo, toast, myName, setupIdentity, createSync,
  launchAction, returnHomeAfter, checkIdentity, inAndroidApp, sendBeaconJson, postJson
} from "/common.js";
import { dayTargets, exerciseAddsBack, fibreGoal, fibreMissing, fitnessTargets, hrKcal, latestWeightOf, typeEmojis, typeIcon, weekBalance, weekNote, weighInsOf, WORKOUT_TYPES, workoutDay } from "/calc.js";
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
    syncDrafts();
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

const r0 = (v) => Math.round(Number(v) || 0);
const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
const fmt = (v) => r0(v).toLocaleString("en-US");
const g = (v) => `${r1(v)}g`;
const num = (v) => {
  const n = Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : NaN;
};
const shiftDay = (iso, by) => new Date(Date.parse(iso + "T00:00:00Z") + by * 86400000).toISOString().slice(0, 10);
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
const sum = (list, k) => list.reduce((s, x) => s + (Number(x[k]) || 0), 0);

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
  $("#subtitle").textContent = `${who}'s ${{ diary: "food diary", workouts: "workouts" }[screen] ?? "progress"}`;
  // ＋ starts a workout on 🏋️ Workouts, and adds food everywhere else.
  const fab = $(".fab");
  if (screen === "workouts") { fab.removeAttribute("data-add-food"); fab.setAttribute("data-start-workout", ""); fab.setAttribute("aria-label", "Log a workout"); }
  else { fab.removeAttribute("data-start-workout"); fab.setAttribute("data-add-food", ""); fab.setAttribute("aria-label", "Add food"); }
  if (screen === "diary") renderDiary();
  else if (screen === "workouts") renderWorkouts();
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
const monthAdd = (ym, n) => { const [y, m] = ym.split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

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

// ---------------------------------------------------------------- 🏋️ workouts
// Gym sessions: each exercise with its sets (reps × kg). A new workout is kept as a draft
// (on this phone and synced to the server for other devices) while it's filled in at the gym, until it's saved. With minutes, its calories
// are added to the diary's Exercise like any other exercise (the server keeps that row).

const GYM_MET = 5;
let wo = null; // the workout in the dialog: { id?, date, name, minutes, kcal, note, items: [{ name, sets: [{ reps, kg }] }] }
let woShown = 10;
const blankSet = () => ({ reps: "", kg: "" });
// Held for time, not counted in reps (plank, wall sit, dead hang…): the reps box holds the seconds,
// and a ▶ timer counts the hold and fills them in.
const HOLD = /plank|wall ?sit|dead ?hang|\bhang\b|hollow|l ?-?sit|\bhold\b|isometric|superman/;
const isHold = (name) => HOLD.test(String(name ?? "").trim().toLowerCase());
const secsTxt = (t) => t >= 60 ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")} min` : `${t} s`;
// ---- the workout in progress (the draft): kept on this phone and synced through the server,
// so it can be started on one device and carried on on another. Each copy has t (when it was
// last changed); the newer one wins. A finished or discarded draft leaves { cleared: t }, so an
// older copy elsewhere doesn't come back.
const draftKey = (p = who) => `fitness.woDraft.${p}`;
function localDraft(p = who) {
  try {
    const v = JSON.parse(store.get(draftKey(p)) || "null");
    if (!v) return { draft: null, t: 0 };
    return v.cleared ? { draft: null, t: v.cleared } : { draft: v, t: v.t || 0 };
  } catch { return { draft: null, t: 0 }; }
}
const serverDraft = (p = who) => doc?.woDrafts?.[p] ?? { draft: null, t: 0 };
function readDraft(p = who) {
  const l = localDraft(p), s = serverDraft(p);
  return (s.t > l.t ? s.draft : l.draft) ?? null;
}
let draftTimer = null;
let draftPending = null; // { person, draft, t } waiting to go to the server
function pushDraft(now = false) {
  clearTimeout(draftTimer);
  if (!draftPending) return;
  const send = () => {
    if (!draftPending) return;
    const body = { op: "saveWorkoutDraft", ...draftPending };
    draftPending = null;
    if (now === "beacon") sendBeaconJson("/api/fitness", body);
    else postJson("/api/fitness", body).catch(() => { draftPending ??= { person: body.person, draft: body.draft, t: body.t }; }); // offline: tried again with the next change
  };
  if (now) send();
  else draftTimer = setTimeout(send, 2000);
}
// Leaving the page: send what's waiting straight away.
document.addEventListener("visibilitychange", () => { if (document.hidden) pushDraft("beacon"); });
window.addEventListener("pagehide", () => pushDraft("beacon"));
function writeDraft(d, p = who) {
  const t = Date.now();
  if (d) d.t = t;
  store.set(draftKey(p), JSON.stringify(d ?? { cleared: t }));
  draftPending = { person: p, draft: d ? JSON.parse(JSON.stringify(d)) : null, t };
  pushDraft(!d);
}
const woHasContent = (w) => !!w && (w.startedAt || w.name || w.note || w.hrAvg || w.items.some((x) => x.name || x.note || x.baseKg || x.comment || x.feel || (x.cardio && Object.values(x.cardio).some((v) => v !== "")) || x.sets.some((s) => s.reps !== "" || s.kg !== "")));
function saveDraft() {
  if (wo && !wo.id) writeDraft(woHasContent(wo) ? wo : null);
}
// A newer draft from another device: take it, and if it's open here, show it.
// A draft from before syncing (only on this phone): send it up.
function syncDrafts() {
  for (const p of doc.people) {
    const l = localDraft(p), s = serverDraft(p);
    if (l.t > s.t || (l.draft && !l.t && !s.t)) {
      if ((l.draft || s.draft) && draftPending?.person !== p) { draftPending = { person: p, draft: l.draft, t: l.t || Date.now() }; pushDraft(true); }
    } else if (s.t > l.t) {
      store.set(draftKey(p), JSON.stringify(s.draft ?? { cleared: s.t }));
      if (p === who && wo && !wo.id && $("#woDlg").open) {
        if (!s.draft) { wo = null; $("#woDlg").close(); toast("This workout was saved or discarded on another device"); }
        else { wo = s.draft; fillWoForm(); renderWoItems(); updateWoHint(); }
      }
    }
  }
}
const workoutsOf = (p = who) => (doc.workouts ?? []).filter((w) => w.person === p).sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t);
const kgTxt = (kg) => `${+Number(kg).toFixed(2)} kg`;
const setTxt = (s, hold) => hold ? `${secsTxt(s.reps)}${s.kg ? ` @ ${kgTxt(s.kg)}` : ""}` : s.kg ? `${kgTxt(s.kg)} × ${s.reps}` : `${s.reps} reps`;

// "3×8 @ 40 kg, 1×6 @ 45 kg": runs of the same set grouped together.
function setsText(sets, hold) {
  const runs = [];
  for (const s of sets) {
    const last = runs.at(-1);
    if (last && last.reps === s.reps && (last.kg || 0) === (s.kg || 0)) last.n++;
    else runs.push({ ...s, n: 1 });
  }
  return runs.map((r) => `${r.n}×${hold ? secsTxt(r.reps) : r.reps}${r.kg ? ` @ ${kgTxt(r.kg)}` : ""}`).join(", ") || "no sets";
}
// ---- 🏃 treadmill / cardio: an exercise with time, distance, speed, incline and heart rate
// instead of sets. Distance or speed is worked out from the other with the minutes, and the
// calories (when not typed in, e.g. from a Garmin) from speed, incline and weight (ACSM).
const CARDIO_KEYS = ["minutes", "km", "kmh", "incline", "hrAvg", "hrMax", "kcal"];
const blankCardio = () => Object.fromEntries(CARDIO_KEYS.map((k) => [k, ""]));
const cardioSpeed = (c) => num(c.kmh) > 0 ? num(c.kmh) : num(c.km) > 0 && num(c.minutes) > 0 ? r1(num(c.km) / (num(c.minutes) / 60)) : NaN;
const cardioKm = (c) => num(c.km) > 0 ? num(c.km) : num(c.kmh) > 0 && num(c.minutes) > 0 ? Math.round(num(c.kmh) * num(c.minutes) / 60 * 100) / 100 : NaN;
function cardioEstimate(c, kg = latestWeight()?.kg) {
  const kmh = cardioSpeed(c), min = num(c.minutes);
  if (!(kmh > 0 && min > 0 && kg)) return null;
  const v = (kmh * 1000) / 60, grade = (num(c.incline) || 0) / 100; // metres a minute, slope
  const walk = 0.1 * v + 1.8 * v * grade + 3.5, run = 0.2 * v + 0.9 * v * grade + 3.5; // VO2 ml/kg/min
  const vo2 = kmh <= 6.5 ? walk : kmh >= 8 ? run : walk + ((run - walk) * (kmh - 6.5)) / 1.5;
  return r0(((vo2 * kg) / 1000) * 5 * min);
}
// From heart rate when there is one (age, sex and weight), else from speed and incline.
const hrEstimate = (hr, minutes) => doc ? hrKcal(doc, who, { hr: num(hr), minutes: num(minutes) }) : { kcal: null, missing: "" };
const cardioKcal = (c) => String(c.kcal ?? "").trim() !== "" && num(c.kcal) >= 0 ? num(c.kcal) : hrEstimate(c.hrAvg, c.minutes).kcal ?? cardioEstimate(c);
function cardioText(c) {
  if (!c) return "";
  const km = cardioKm(c), kmh = cardioSpeed(c);
  return [num(c.minutes) > 0 && `${num(c.minutes)} min`, km > 0 && `${km} km`, kmh > 0 && `${kmh} km/h`,
    num(c.incline) > 0 && `${num(c.incline)}% incline`,
    num(c.hrAvg) > 0 && `♥ ${num(c.hrAvg)}${num(c.hrMax) > 0 ? `/${num(c.hrMax)}` : ""} bpm`,
    num(c.kcal) > 0 && `${fmt(c.kcal)} kcal`].filter(Boolean).join(" · ") || "no details";
}
// The short version for a workout card: cardio as time and distance only.
const shortText = (x) => x.cardio ? [num(x.cardio.minutes) > 0 && `${num(x.cardio.minutes)} min`, cardioKm(x.cardio) > 0 && `${cardioKm(x.cardio)} km`].filter(Boolean).join(" · ") || "cardio" : setsText(x.sets, isHold(x.name));
// Recent workouts show the main summary; ＋ Details opens settings, feel, notes and the full cardio.
const woOpen = new Set();
function woCardBody(w) {
  const full = `<ul>${w.items.map((x) => `<li><span>${esc(x.name)}${settingsLine(x.note, x.baseKg)}${feelLine(x.feel)}${commentLine(x.comment)}</span><span>${esc(itemText(x))}</span></li>`).join("")}</ul>
      ${w.note ? `<p class="muted small">${esc(w.note)}</p>` : ""}`;
  const short = `<ul>${w.items.map((x) => `<li><span>${esc(x.name)}</span><span>${esc(shortText(x))}</span></li>`).join("")}</ul>`;
  const more = w.note || w.items.some((x) => x.note || num(x.baseKg) > 0 || x.feel || x.comment || (x.cardio && itemText(x) !== shortText(x)));
  if (!more) return short;
  const open = woOpen.has(w.id);
  return `${open ? full : short}<button type="button" class="link-btn wo-more" data-wo-more="${esc(w.id)}" aria-expanded="${open}">${open ? "− Less" : "＋ Details"}</button>`;
}
const itemText = (x) => x.cardio ? cardioText(x.cardio) : setsText(x.sets, isHold(x.name));

const exKey = (name) => String(name ?? "").trim().toLowerCase();

// Every exercise this person has done: name -> { name, entries (newest first): [{ workout, sets }] }.
function exerciseHistory(p = who) {
  const map = new Map();
  for (const w of workoutsOf(p)) for (const x of w.items) {
    const k = exKey(x.name);
    if (!map.has(k)) map.set(k, { key: k, name: x.name, entries: [] });
    map.get(k).entries.push({ workout: w, name: x.name, sets: x.sets, cardio: x.cardio ?? null, note: x.note || "", baseKg: x.baseKg ?? null, comment: x.comment || "", feel: x.feel || "" });
  }
  return map;
}
const bestSet = (sets) => sets.reduce((b, s) => !b || (s.kg || 0) > (b.kg || 0) || ((s.kg || 0) === (b.kg || 0) && s.reps > b.reps) ? s : b, null);
// The last time an exercise was done, outside the workout being edited.
// The latest machine settings noted for an exercise.
const lastBaseKg = (name) => exerciseHistory().get(exKey(name))?.entries.find((e) => e.baseKg != null && e.workout.id !== wo?.id)?.baseKg ?? "";
const lastSettings = (name) => exerciseHistory().get(exKey(name))?.entries.find((e) => e.note && e.workout.id !== wo?.id)?.note ?? "";
// Machine settings and its resistance unloaded: "⚙️ Seat 4 · unloaded 10 kg".
const settingsLine = (note, baseKg) => {
  const parts = [note && esc(note), baseKg != null && baseKg !== "" && `unloaded ${kgTxt(baseKg)}`].filter(Boolean);
  return parts.length ? `<span class="wo-settings">⚙️ ${parts.join(" · ")}</span>` : "";
};
const commentLine = (c) => c ? `<span class="wo-settings wo-comment">📝 ${esc(c)}</span>` : "";
// How an exercise felt, and what that means for next time.
const FEELS = {
  easy: { emoji: "😌", name: "Easy", next: "go up" },
  medium: { emoji: "🙂", name: "Medium", next: "stay the same" },
  hard: { emoji: "😣", name: "Hard", next: "go down" },
};
const feelLine = (f, withNext = false) => FEELS[f] ? `<span class="wo-settings wo-feel wo-feel-${f}">${FEELS[f].emoji} ${FEELS[f].name}${withNext ? ` → ${FEELS[f].next}` : ""}</span>` : "";
const lastTime = (name) => exerciseHistory().get(exKey(name))?.entries.find((e) => e.workout.id !== wo?.id) ?? null;

// ---- 📋 ready-made plans: Start fills in the exercises, sets and target reps (bodyweight), as the workout in progress.
const planSets = (n, reps) => Array.from({ length: n }, () => ({ reps, kg: "" }));
const PLANS = [
  {
    id: "glutes-legs", name: "Glutes & Legs", emoji: "🍑",
    about: "8 bodyweight exercises · 3–4 sets each",
    items: [
      { name: "Squat", note: "Target 15–20 reps · 3–4 sets", sets: planSets(3, 15) },
      { name: "Glute Bridge", note: "Target 15–20 reps · 3–4 sets", sets: planSets(3, 15) },
      { name: "Bulgarian Split Squat", note: "Target 10–12 reps each leg · 3–4 sets", sets: planSets(3, 10) },
      { name: "Reverse Lunge", note: "Target 12–15 reps each leg · 3–4 sets", sets: planSets(3, 12) },
      { name: "Sumo Squat", note: "Target 15–20 reps · 3–4 sets", sets: planSets(3, 15) },
      { name: "Donkey Kick", note: "Target 15–20 reps each leg · 3–4 sets", sets: planSets(3, 15) },
      { name: "Side-Lying Leg Raise", note: "Target 15–20 reps each leg · 3–4 sets", sets: planSets(3, 15) },
      { name: "Wall Sit", note: "Hold 30–60 s · 3–4 sets", sets: planSets(3, 45) },
    ],
  },
];
function renderPlans() {
  $("#woPlans").innerHTML = PLANS.map((p) => `<li class="wo-card">
      <div class="wo-card-head">
        <div><b>${p.emoji} ${esc(p.name)}</b><span class="item-meta">${esc(p.about)}</span></div>
        <button type="button" class="btn" data-wo-plan="${esc(p.id)}">▶ Start</button>
      </div>
      <ul>${p.items.map((x) => `<li><span>${esc(x.name)}</span><span>${esc(setsText(x.sets, isHold(x.name)))}</span></li>`).join("")}</ul>
    </li>`).join("");
}

const woCard = (w) => `<li class="wo-card">
      <div class="wo-card-head">
        <div><b>${esc(w.name || "Workout")}</b><span class="item-meta">${w.circuit ? "🔁 Circuit · " : ""}${fmtDay(w.date)}${w.minutes ? ` · ${w.minutes} min · ${fmt(w.kcal)} kcal` : ""}${w.hrAvg ? ` · ♥ ${w.hrAvg}${w.hrMax ? `/${w.hrMax}` : ""} bpm` : ""} · by ${esc(w.by)}</span></div>
        <button type="button" class="icon-btn" data-wo-repeat="${esc(w.id)}" title="Do this workout again" aria-label="Do ${esc(w.name || "this workout")} again">🔁</button>
        <button type="button" class="icon-btn" data-wo-edit="${esc(w.id)}" title="Edit" aria-label="Edit workout">✏️</button>
        <button type="button" class="icon-btn" data-wo-del="${esc(w.id)}" title="Delete" aria-label="Delete workout">🗑</button>
      </div>
      ${woCardBody(w)}
    </li>`;

// 📅 Workout calendar: each day of the month shows the kinds of exercise done (💪 upper body,
// 🍑 glutes & legs, 🔥 abs, 🏃 run, 🚶 walk…). Tap a day for its workouts.
let woCalMonth = localToday().slice(0, 7), woCalPick = null;
function renderWoCal() {
  const today = localToday();
  const [y, m] = woCalMonth.split("-").map(Number);
  const first = `${woCalMonth}-01`;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday first
  $("#woCalTitle").textContent = new Date(`${first}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  $("#woCalNext").disabled = woCalMonth >= today.slice(0, 7);
  const cells = Array.from({ length: lead }, () => `<span class="cal-day blank"></span>`);
  const seen = new Set();
  let active = 0;
  for (let n = 1; n <= days; n++) {
    const d = `${woCalMonth}-${String(n).padStart(2, "0")}`;
    const r = d <= today ? workoutDay(doc, who, d) : null;
    const types = r?.types ?? [];
    types.forEach((k) => seen.add(k));
    if (types.length) active++;
    const names = types.map((k) => WORKOUT_TYPES[k].name).join(", ");
    cells.push(`<button type="button" class="cal-day${types.length ? " ok" : ""}${d === today ? " today" : ""}${d === woCalPick ? " picked" : ""}" data-wo-day="${d}" ${d > today ? "disabled" : ""}
      title="${names || "Rest day"}" aria-label="${fmtDay(d)}: ${names || "no exercise"}"><b>${n}</b><span class="cal-emoji wo-types n${Math.min(types.length, 3)}" aria-hidden="true">${typeEmojis(types)}</span></button>`);
  }
  $("#woCalGrid").innerHTML = ["M", "T", "W", "T", "F", "S", "S"].map((w) => `<span class="cal-wd">${w}</span>`).join("") + cells.join("");
  $("#woCalSummary").textContent = active ? `${who}: exercised ${active} day${active === 1 ? "" : "s"} this month` : `${who}: no exercise logged this month yet`;
  const keys = Object.keys(WORKOUT_TYPES).filter((k) => seen.has(k));
  $("#woCalKey").innerHTML = (keys.length ? keys : ["upper", "glutes", "core", "run", "walk"]).map((k) => `<span class="wo-key">${typeIcon(k)} ${WORKOUT_TYPES[k].name}</span>`).join(" · ") + " · tap a day for its workouts";
  // The picked day's workouts (and other exercise from the diary) under the calendar.
  const box = $("#woCalDay");
  box.hidden = !woCalPick;
  if (!woCalPick) return;
  const r = workoutDay(doc, who, woCalPick);
  box.innerHTML = `<li class="wo-cal-day-head"><b>${fmtDay(woCalPick)}</b><button type="button" class="icon-btn" data-wo-cal-close aria-label="Close the day">✕</button></li>`
    + r.workouts.map(woCard).join("")
    + r.extra.map((x) => `<li class="wo-card"><div class="wo-card-head"><div><b>${esc(x.name)}</b><span class="item-meta">${[x.minutes ? `${x.minutes} min` : "", x.kcal ? `${fmt(x.kcal)} kcal` : "", x.note].filter(Boolean).map(esc).join(" · ")}</span></div></div></li>`).join("")
    || `<li class="muted">Rest day: nothing logged.</li>`;
}
$("#woCalPrev").addEventListener("click", () => { woCalMonth = monthAdd(woCalMonth, -1); woCalPick = null; renderWoCal(); });
$("#woCalNext").addEventListener("click", () => { woCalMonth = monthAdd(woCalMonth, 1); woCalPick = null; renderWoCal(); });
$("#woCalGrid").addEventListener("click", (e) => {
  const b = e.target.closest("[data-wo-day]");
  if (!b || b.disabled) return;
  woCalPick = woCalPick === b.dataset.woDay ? null : b.dataset.woDay;
  renderWoCal();
});
$("#woCalDay").addEventListener("click", (e) => { if (e.target.closest("[data-wo-cal-close]")) { woCalPick = null; renderWoCal(); } });

function renderWorkouts() {
  renderPlans();
  const list = workoutsOf();
  const week = list.filter((w) => w.date > shiftDay(localToday(), -7) && w.date <= localToday()).length;
  $("#woSummary").textContent = list.length ? `${week} in the last 7 days · ${list.length} in all` : "Log each exercise's sets, reps and weight";
  const draft = readDraft();
  $("#startWorkout").textContent = draft ? "▶ Carry on workout" : "＋ Log a workout";
  $("#woDraftNote").hidden = !draft;
  $("#woDraftNote").textContent = draft ? draftNote(draft) : "";

  renderWoCal();
  $("#woList").innerHTML = list.slice(0, woShown).map(woCard).join("") || `<li class="muted">No workouts yet. Tap ＋ Log a workout at the gym and fill in each set as you go, or afterwards.</li>`;
  $("#woMore").hidden = list.length <= woShown;

  const exs = [...exerciseHistory().values()];
  $("#woExercises").innerHTML = exs.map((x) => {
    const last = x.entries[0];
    const best = bestSet(x.entries.flatMap((e) => e.sets));
    const far = Math.max(0, ...x.entries.map((e) => (e.cardio ? cardioKm(e.cardio) || 0 : 0)));
    return `<li data-wo-hist="${esc(x.key)}" role="button" tabindex="0">
      <div class="item-main"><span class="item-note"><b>${esc(x.name)}</b></span>
        <span class="item-meta">Last ${fmtDay(last.workout.date)}: ${esc(itemText(last))}</span>${settingsLine(x.entries.find((e) => e.note)?.note, x.entries.find((e) => e.baseKg != null)?.baseKg)}${feelLine(last.feel, true)}${commentLine(last.comment)}</div>
      <div class="item-amt">${best ? `<span class="wo-best">🏆 ${esc(setTxt(best, isHold(x.name)))}</span>` : far ? `<span class="wo-best">🏆 ${far} km</span>` : ""}</div>
    </li>`;
  }).join("") || `<li class="muted">The exercises you log show here with your best set.</li>`;
}

function openHistory(key) {
  const x = exerciseHistory().get(key);
  if (!x) return;
  const best = bestSet(x.entries.flatMap((e) => e.sets));
  $("#woHistTitle").textContent = x.name;
  $("#woHistSub").textContent = `${who} · done ${x.entries.length} time${x.entries.length === 1 ? "" : "s"}${best ? ` · best ${setTxt(best, isHold(x.name))}` : ""}`;
  $("#woHistList").innerHTML = x.entries.map((e) => `<li class="wo-card">
      <div class="wo-card-head"><div><b>${fmtDay(e.workout.date)}</b><span class="item-meta">${esc(e.workout.name || "Workout")}</span>${settingsLine(e.note, e.baseKg)}${feelLine(e.feel)}${commentLine(e.comment)}${e.workout.note ? `<span class="wo-settings">🗒 ${esc(e.workout.note)}</span>` : ""}</div></div>
      <ul>${e.cardio ? `<li><span>${esc(cardioText(e.cardio))}</span></li>` : e.sets.map((s, i) => `<li><span>Set ${i + 1}</span><span>${esc(setTxt(s, isHold(x.name)))}</span></li>`).join("")}</ul>
    </li>`).join("");
  $("#woHistDlg").showModal();
}

// keepComment: when editing. A repeat starts with no notes (last time's show in the hint).
const copyCardio = (c, all) => c ? Object.fromEntries(CARDIO_KEYS.map((k) => [k, all || !["hrAvg", "hrMax", "kcal"].includes(k) ? String(c[k] ?? "") : ""])) : undefined;
const copyItems = (items, keepComment = false) => items.map((x) => ({ name: x.name, ...(x.cardio ? { cardio: copyCardio(x.cardio, keepComment) } : {}), note: x.note ?? "", baseKg: x.baseKg ?? "", comment: keepComment ? x.comment ?? "" : "", feel: keepComment ? x.feel ?? "" : "", sets: x.sets.map((s) => ({ reps: s.reps ?? "", kg: s.kg ?? "" })) }));

// New (carrying on this phone's draft), `repeat` (a past workout's exercises and numbers, for today) or `edit`.
function fillWoForm() {
  const f = $("#woForm").elements;
  for (const k of ["date", "name", "minutes", "kcal", "hrAvg", "hrMax", "note"]) f[k].value = wo[k] ?? "";
  f.circuit.checked = !!wo.circuit;
}
function openWorkout({ repeat = null, edit = null, start = false } = {}) {
  const draft = readDraft();
  if (edit) {
    wo = { id: edit.id, date: edit.date, name: edit.name, minutes: edit.minutes ?? "", kcal: edit.minutes ? edit.kcal : "", hrAvg: edit.hrAvg ?? "", hrMax: edit.hrMax ?? "", note: edit.note, circuit: !!edit.circuit, items: copyItems(edit.items, true) };
  } else if (repeat) {
    if (woHasContent(draft) && !confirm("Replace the workout in progress with this one?")) return;
    wo = { date: localToday(), name: repeat.name, minutes: "", kcal: "", note: "", circuit: !!repeat.circuit, items: copyItems(repeat.items) };
    saveDraft();
  } else {
    wo = draft ?? { date: localToday(), name: "", minutes: "", kcal: "", note: "", items: [{ name: "", sets: [blankSet()] }] };
  }
  fillWoForm();
  const f = $("#woForm").elements;
  f.date.max = localToday();
  $("#woTitle").textContent = wo.id ? "Edit workout" : `${who}'s workout`;
  $("#woDiscard").hidden = !!wo.id;
  $("#woCancel").textContent = wo.id ? "Cancel" : "Close";
  $("#woDraftHint").textContent = wo.id ? "" : "Saved as you go and synced, so you can close this between sets or carry on on another device.";
  $("#woNames").innerHTML = [...exerciseHistory().values()].map((x) => `<option value="${esc(x.name)}"></option>`).join("");
  wo.cur = Math.min(wo.cur ?? 0, wo.items.length - 1);
  $("#woLive").hidden = !!wo.id; // the timers are for a workout in progress
  f.circuit.checked = !!wo.circuit;
  if (start) { unlockSound(); wo.focus = true; wo.startedAt = Date.now(); saveDraft(); }
  renderWoItems();
  updateWoHint();
  $("#woDlg").append($("#toast")); // a modal dialog covers the page, so messages show inside it
  $("#woDlg").showModal();
  liveTick();
  if (wo.startedAt) keepAwake(true);
}

// Last time's sets, feel and notes are shown elsewhere in the app, so the
// exercise card only offers to copy them while its sets are still empty.
function lastHint(i) {
  const x = wo.items[i];
  const last = x.name.trim() && lastTime(x.name);
  if (!last) return "";
  const empty = x.cardio ? CARDIO_KEYS.every((k) => x.cardio[k] === "") : x.sets.every((s) => s.reps === "" && s.kg === "");
  return empty ? `<button type="button" class="link-btn" data-wo-same="${i}">Same as last time</button>` : "";
}

const feelButtons = (x, what = "it") => `<div class="wo-feels" role="group" aria-label="How did ${esc(x.name || "it")} feel?">
        <span class="muted small">How did ${esc(what)} feel?</span>
        ${Object.entries(FEELS).map(([k, f]) => `<button type="button" class="wo-feel-btn${x.feel === k ? " on" : ""}" data-wo-feel="${k}" aria-pressed="${x.feel === k}">${f.emoji} ${f.name}</button>`).join("")}
      </div>`;

function renderWoItems(focus) {
  renderFocus();
  const rounds = circuitRounds(wo);
  $("#woAddRound").hidden = !wo.circuit;
  $("#woRound").hidden = !wo.circuit || !rounds;
  if (wo.circuit) {
    const n = circuitNext(wo);
    $("#woRound").textContent = n ? `🔁 Round ${n.j + 1} of ${rounds} · next: ${wo.items[n.i].name || "exercise"}` : `🔁 All ${rounds} round${rounds === 1 ? "" : "s"} done 💪`;
  }
  $("#woItems").innerHTML = wo.items.map((x, i) => {
    const last = x.name.trim() ? lastTime(x.name) : null;
    const allDone = exDone(x);
    const hold = !x.cardio && isHold(x.name);
    const holding = wo.hold?.i === i ? wo.hold : null;
    const holdNext = x.sets.findIndex((s) => !s.done);
    // A finished exercise folds down to one line (and the feel buttons until one is picked); tap it to open again.
    if (allDone && !wo.id && !x.open) return `<div class="wo-ex all-done wo-folded" data-i="${i}">
      <button type="button" class="wo-ex-sum" data-wo-open aria-expanded="false" title="Show the sets">
        <span class="wo-ex-tick" aria-hidden="true">✓</span>${FEELS[x.feel] ? `<span title="Felt ${FEELS[x.feel].name.toLowerCase()}">${FEELS[x.feel].emoji}</span>` : ""}<b>${esc(x.name)}</b><span class="muted">${esc(itemText(x))}</span><span class="wo-ex-chev" aria-hidden="true">▾</span>
      </button>
      ${x.feel ? "" : feelButtons(x)}
    </div>`;
    return `<div class="wo-ex${hold ? " wo-timed" : ""}${allDone ? " all-done" : ""}" data-i="${i}">
      <div class="wo-ex-head">
        <input data-k="name" value="${esc(x.name)}" list="woNames" maxlength="60" placeholder="Exercise, e.g. Squat" aria-label="Exercise ${i + 1}" />
        ${allDone && !wo.id ? `<button type="button" class="icon-btn" data-wo-open aria-expanded="true" title="Fold away" aria-label="Fold away">▴</button>` : ""}
        <button type="button" class="icon-btn" data-wo-rm-ex="${i}" title="Remove exercise" aria-label="Remove exercise">✕</button>
      </div>
      <p class="wo-last" data-last="${i}">${lastHint(i)}</p>
      <label class="wo-note"><span aria-hidden="true">⚙️</span><input data-k="note" value="${esc(x.note ?? "")}" maxlength="200" placeholder="${x.cardio ? "Settings, e.g. hill program, fan on" : "Machine settings, e.g. seat 4, back pad 2"}" aria-label="Machine settings for exercise ${i + 1}" /></label>
      ${x.cardio ? cardioFields(x, i) + (wo.id ? "" : `<div class="wo-ex-actions"><button type="button" class="btn${x.done ? "" : " ghost"}" data-wo-cardio-done aria-pressed="${!!x.done}" title="${x.done ? "Done (tap to undo)" : "Mark done and start the timer to the next exercise"}">${x.done ? "✓ Done" : "✓ Done, rest before the next exercise"}</button></div>`) : `<label class="wo-note wo-base"><span aria-hidden="true">🏋️</span><span class="muted small">Unloaded resistance</span><input data-k="baseKg" value="${esc(x.baseKg ?? "")}" inputmode="decimal" placeholder="0" aria-label="Resistance when unloaded, in kg, for exercise ${i + 1}" /><span class="muted small">kg</span></label>
      <div class="wo-sets">${x.sets.map((s, j) => {
        const ls = last?.sets[j] ?? last?.sets.at(-1);
        return `<div class="wo-set${s.done ? " done" : ""}">
          <b>${j + 1}</b>
          <input data-s="${j}" data-k="kg" value="${esc(s.kg)}" inputmode="decimal" placeholder="${ls?.kg ?? "kg"}" aria-label="Set ${j + 1} weight in kg" />
          <span class="muted">kg ×</span>
          <input data-s="${j}" data-k="reps" value="${esc(s.reps)}" inputmode="numeric" placeholder="${ls?.reps ?? (hold ? "sec" : "reps")}" aria-label="Set ${j + 1} ${hold ? "seconds held" : "reps"}" />
          <span class="muted">${hold ? "sec" : "reps"}</span>
          ${wo.id ? "<span></span>" : `<button type="button" class="wo-done${s.done ? " on" : ""}" data-wo-done="${j}" title="${s.done ? "Done (tap to undo)" : "Mark done and start the rest timer"}" aria-pressed="${!!s.done}" aria-label="Set ${j + 1} done">✓</button>`}
          <button type="button" class="icon-btn" data-wo-rm-set="${j}" title="Remove set" aria-label="Remove set ${j + 1}">✕</button>
        </div>`;
      }).join("")}</div>
      ${hold && !wo.id && (holding || holdNext >= 0) ? `<button type="button" class="btn wo-hold-btn${holding ? " on" : ""}" data-wo-hold aria-pressed="${!!holding}">${holdLabel(holding, holdNext)}</button>` : ""}
      <div class="wo-ex-actions"><button type="button" class="btn ghost" data-wo-add-set="${i}">＋ Set</button></div>`}
      ${feelButtons(x)}
      <label class="wo-note"><span aria-hidden="true">📝</span><input data-k="comment" value="${esc(x.comment ?? "")}" maxlength="300" placeholder="Notes, e.g. watch posture next time" aria-label="Notes on exercise ${i + 1}" /></label>
    </div>`;
  }).join("");
  if (focus) $(`#woItems ${focus}`)?.focus();
}

// The minutes typed in, or else the timer's.
// The minutes typed in, or else the timer's, or else the cardio's.
const cardioMinutes = () => wo.items.reduce((s, x) => s + (x.cardio && num(x.cardio.minutes) > 0 ? num(x.cardio.minutes) : 0), 0);
const woMinutes = () => num(wo.minutes) > 0 ? num(wo.minutes) : wo.startedAt ? Math.max(1, Math.round((Date.now() - wo.startedAt) / 60000)) : cardioMinutes() || NaN;
// From the whole workout's average heart rate when there is one (best for strength and
// circuits); else cardio's own calories, plus weight training (MET 5) for the rest of the time.
const woHr = () => num(wo.hrAvg) > 0 && woMinutes() > 0 ? hrEstimate(wo.hrAvg, woMinutes()) : { kcal: null, missing: "" };
function woEstimate() {
  const hr = woHr().kcal;
  if (hr != null) return hr;
  const kg = latestWeight()?.kg;
  const min = woMinutes();
  if (!(kg && min > 0)) return null;
  const cardio = wo.items.reduce((s, x) => s + (x.cardio ? cardioKcal(x.cardio) ?? 0 : 0), 0);
  return r0(cardio + (GYM_MET * kg * Math.max(0, min - cardioMinutes())) / 60);
}

function cardioFields(x, i) {
  const c = x.cardio;
  const field = (k, label, mode, ph) => `<label>${label}<input data-c="${k}" value="${esc(c[k])}" inputmode="${mode}" placeholder="${ph}" /></label>`;
  return `<div class="wo-cardio">
      ${field("minutes", "Minutes", "decimal", "30")}${field("km", "Distance km", "decimal", "treadmill's")}
      ${field("kmh", "Avg speed km/h", "decimal", "e.g. 6.5")}${field("incline", "Incline %", "decimal", "0")}
      ${field("hrAvg", "Avg heart rate", "numeric", "Garmin")}${field("hrMax", "Max heart rate", "numeric", "Garmin")}
      ${field("kcal", "Calories", "numeric", "Garmin, or worked out")}
    </div>
    <p class="wo-last wo-cardio-calc" data-calc="${i}">${cardioCalc(c)}</p>`;
}
// What's worked out from what was typed: the missing distance or speed, and the calories.
function cardioCalc(c) {
  const out = [];
  if (!(num(c.km) > 0) && cardioKm(c) > 0) out.push(`≈ ${cardioKm(c)} km`);
  if (!(num(c.kmh) > 0) && cardioSpeed(c) > 0) out.push(`≈ ${cardioSpeed(c)} km/h`);
  if (String(c.kcal).trim() === "") {
    const hr = hrEstimate(c.hrAvg, c.minutes).kcal, est = cardioEstimate(c);
    out.push(hr != null ? `≈ ${fmt(hr)} kcal (from heart rate)` : est ? `≈ ${fmt(est)} kcal (from speed, incline and ${latestWeight().kg} kg)` : latestWeight() ? "" : "Log your weight to have the calories worked out");
  }
  return out.filter(Boolean).join(" · ");
}
function updateWoHint() {
  const est = woEstimate();
  const hr = woHr();
  if (!String(wo.kcal).trim() && hr.kcal != null) {
    $("#woHint").textContent = `♥ About ${fmt(hr.kcal)} kcal for ${who} from an average heart rate of ${num(wo.hrAvg)} over ${woMinutes()} min${num(wo.minutes) > 0 ? "" : wo.startedAt ? " (the timer's)" : " (the cardio's)"}.`;
    return;
  }
  if (!String(wo.kcal).trim() && hr.missing) {
    $("#woHint").textContent = `Set your ${hr.missing} in ⚙️ Settings → 🎯 Goals to work out calories from heart rate.${est ? ` For now about ${fmt(est)} kcal.` : ""}`;
    return;
  }
  $("#woHint").textContent = !(woMinutes() > 0) ? "Add the minutes (or start the timer) to count this workout's calories in the diary."
    : String(wo.kcal).trim() ? (num(wo.minutes) > 0 ? "" : `${wo.startedAt ? "⏱ The timer's" : "🏃 The cardio's"} ${woMinutes()} min are used when you save.`)
      : !(num(wo.minutes) > 0) && est ? `${wo.startedAt ? "⏱ The timer's" : "🏃 The cardio's"} ${woMinutes()} min are used when you save: about ${fmt(est)} kcal for ${who}.`
      : est ? `About ${fmt(est)} kcal for ${who} at ${latestWeight().kg} kg. Enter your watch's number to use that instead.`
        : "Log your weight to have calories burned worked out for you.";
}

$("#woItems").addEventListener("input", (e) => {
  const box = e.target.closest(".wo-ex");
  if (!box) return;
  const x = wo.items[Number(box.dataset.i)];
  const { k, s } = e.target.dataset;
  if (e.target.dataset.c) {
    x.cardio[e.target.dataset.c] = e.target.value.trim();
    box.querySelector("[data-calc]").textContent = cardioCalc(x.cardio);
    updateWoHint();
  } else if (k === "note") x.note = e.target.value;
  else if (k === "baseKg") x.baseKg = e.target.value.trim();
  else if (k === "comment") x.comment = e.target.value;
  else if (s === undefined) {
    x.name = e.target.value;
    const p = box.querySelector("[data-last]");
    p.innerHTML = lastHint(Number(box.dataset.i));
  } else {
    x.sets[Number(s)][k] = e.target.value.trim();
    const p = box.querySelector("[data-last]");
    if (p.querySelector("[data-wo-same]")) p.innerHTML = lastHint(Number(box.dataset.i));
  }
  saveDraft();
});
// An exercise done before: the same machine settings as last time, and cardio if it was
// cardio then (e.g. Treadmill) and nothing's typed yet.
function takeSettings(x) {
  if (lastTime(x.name)?.cardio && !x.cardio && x.sets.every((s) => s.reps === "" && s.kg === "")) { x.cardio = blankCardio(); x.sets = []; }
  if (!x.note?.trim()) x.note = lastSettings(x.name) ?? "";
  if (x.baseKg === undefined || x.baseKg === "") x.baseKg = String(lastBaseKg(x.name) ?? "");
}
// A name picked from the list: fill in the placeholders from last time.
// (in place, so focus moving to the next box isn't lost).
$("#woItems").addEventListener("change", (e) => {
  const box = e.target.closest(".wo-ex");
  if (e.target.dataset.k !== "name" || !box) return;
  const last = lastTime(e.target.value);
  const x = wo.items[Number(box.dataset.i)];
  const wasCardio = !!x.cardio;
  takeSettings(x);
  saveDraft();
  if (x.cardio && !wasCardio) {
    return renderWoItems(`.wo-ex[data-i="${box.dataset.i}"] input[data-c="minutes"]`);
  }
  const noteBox = box.querySelector('input[data-k="note"]');
  noteBox.value = x.note;
  const bk = box.querySelector('input[data-k="baseKg"]');
  if (bk) bk.value = x.baseKg;
  for (const input of box.querySelectorAll("input[data-s]")) {
    const ls = last?.sets[Number(input.dataset.s)] ?? last?.sets.at(-1);
    input.placeholder = ls?.[input.dataset.k] ?? input.dataset.k;
  }
  // The ▶ timer and "sec" come and go: redraw once the focus has moved, and keep it where it went.
  if (isHold(x.name) !== box.classList.contains("wo-timed")) setTimeout(() => {
    const a = document.activeElement, ex = a?.closest?.("#woItems .wo-ex");
    renderWoItems(ex && a.dataset.k ? `.wo-ex[data-i="${ex.dataset.i}"] input[data-k="${a.dataset.k}"]${a.dataset.s ? `[data-s="${a.dataset.s}"]` : ""}` : undefined);
  });
});
// What set j of an exercise will be: what's typed in, or last time's (shown in grey).
function setVal(x, j, k) {
  if (x.sets[j]?.[k] !== "") return String(x.sets[j]?.[k] ?? "");
  const last = x.name.trim() ? lastTime(x.name) : null;
  const v = (last?.sets[j] ?? last?.sets.at(-1))?.[k];
  return v != null && v !== "" && num(v) >= 0 ? String(num(v)) : "";
}
// ✓ on a set: empty boxes take last time's numbers, and the rest timer starts. False if something's missing.
function completeSet(i, j) {
  const x = wo.items[i], set = x.sets[j];
  for (const k of ["kg", "reps"]) set[k] = setVal(x, j, k);
  if (!(num(set.reps) > 0)) { toast(isHold(x.name) ? "Enter the seconds, or tap ▶ to time the hold" : "Enter the reps first"); return false; }
  if (!x.name.trim()) { toast("Name the exercise first"); return false; }
  set.done = true;
  x.open = false; // fold it again once the last set is done
  unlockSound();
  if (!wo.startedAt) startTimer();
  afterSetDone(i, j);
  return true;
}
function completeCardio(i) {
  const x = wo.items[i];
  if (!x.name.trim()) { toast("Name the exercise first"); return false; }
  x.done = true;
  x.open = false;
  unlockSound();
  if (!wo.startedAt) startTimer();
  exerciseDone(i);
  return true;
}
function startHold(i, j) {
  const x = wo.items[i];
  if (!x.name.trim()) { toast("Name the exercise first"); return false; }
  if (wo.hold) stopHold(); // one hold at a time
  if (!x.sets[j]) return false;
  const goal = num(setVal(x, j, "reps"));
  unlockSound();
  if (!wo.startedAt) startTimer();
  endRest(); // the rest is over once you start
  wo.hold = { i, j, start: Date.now() + HOLD_READY_MS, goal: goal > 0 ? goal : 0 };
  saveDraft();
  keepAwake(true);
  return true;
}
function endRest() {
  wo.restStart = wo.restEnd = wo.restKind = null;
  restAlert(null);
}
$("#woItems").addEventListener("click", (e) => {
  const box = e.target.closest(".wo-ex");
  if (!box) return;
  const i = Number(box.dataset.i);
  const x = wo.items[i];
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.woHold !== undefined) {
    if (wo.hold?.i === i) stopHold();
    else if (!startHold(i, x.sets.findIndex((s) => !s.done))) return;
    renderWoItems();
  } else if (b.dataset.woOpen !== undefined) {
    x.open = !x.open;
    saveDraft();
    renderWoItems();
  } else if (b.dataset.woFeel !== undefined) {
    x.feel = x.feel === b.dataset.woFeel ? "" : b.dataset.woFeel; // tap again to clear
    renderWoItems();
  } else if (b.dataset.woDone !== undefined) {
    const j = Number(b.dataset.woDone);
    const set = x.sets[j];
    if (set.done) set.done = false;
    else if (!completeSet(i, j)) return;
    renderWoItems();
  } else if (b.dataset.woCardioDone !== undefined) {
    if (x.done) x.done = false;
    else if (!completeCardio(i)) return;
    renderWoItems();
  } else if (b.dataset.woAddSet !== undefined) {
    x.sets.push({ ...(x.sets.at(-1) ?? blankSet()), done: false }); // same as the set before, to change if needed
    renderWoItems(`.wo-ex[data-i="${i}"] .wo-set:last-child input[data-k="kg"]`);
  } else if (b.dataset.woRmSet !== undefined) {
    if (wo.hold?.i === i) wo.hold = null;
    wo.lastTick = wo.restNext = null;
    x.sets.splice(Number(b.dataset.woRmSet), 1);
    if (!x.sets.length) x.sets.push(blankSet());
    renderWoItems();
  } else if (b.dataset.woRmEx !== undefined) {
    if (woHasContent({ items: [x] }) && !confirm(`Remove ${x.name || "this exercise"}?`)) return;
    wo.hold = wo.lastTick = wo.restNext = null; // they point at exercises by place
    wo.items.splice(i, 1);
    if (!wo.items.length) wo.items.push({ name: "", sets: [blankSet()] });
    wo.cur = Math.min(wo.cur ?? 0, wo.items.length - 1);
    renderWoItems();
  } else if (b.dataset.woSame !== undefined) {
    const last = lastTime(x.name);
    if (last?.cardio) x.cardio = copyCardio(last.cardio, false);
    else if (last) x.sets = last.sets.map((s) => ({ reps: s.reps, kg: s.kg ?? "" }));
    renderWoItems();
  } else return;
  saveDraft();
});
$("#woAddCardio").addEventListener("click", () => {
  wo.items.push({ name: "Treadmill", cardio: blankCardio(), sets: [] });
  wo.cur = wo.items.length - 1;
  renderWoItems(`.wo-ex:last-child input[data-c="minutes"]`);
  updateWoHint();
  saveDraft();
});
$("#woAddEx").addEventListener("click", () => {
  wo.items.push({ name: "", sets: [blankSet()] });
  wo.cur = wo.items.length - 1;
  renderWoItems(`.wo-ex:last-child input[data-k="name"]`);
  saveDraft();
});
// 🔁 One more round: another set of each exercise, the same as its last one.
$("#woAddRound").addEventListener("click", () => {
  const R = circuitRounds(wo);
  for (const x of wo.items) if (!x.cardio) while (x.sets.length < R + 1) x.sets.push({ ...(x.sets.at(-1) ?? blankSet()), done: false });
  renderWoItems();
  saveDraft();
  toast(`🔁 Round ${R + 1} added`);
});
$("#woForm").addEventListener("input", (e) => {
  if (e.target.name === "circuit") {
    wo.circuit = e.target.checked;
    saveDraft();
    return renderWoItems();
  }
  if (!["date", "name", "minutes", "kcal", "hrAvg", "hrMax", "note"].includes(e.target.name)) return;
  wo[e.target.name] = e.target.value;
  if (["minutes", "kcal", "hrAvg"].includes(e.target.name)) updateWoHint();
  saveDraft();
});
$("#woForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const items = wo.items.map((x) => ({ name: x.name.trim(), note: (x.note ?? "").trim(), baseKg: String(x.baseKg ?? "").trim(), feel: x.feel ?? "", comment: (x.comment ?? "").trim(), cardio: x.cardio, sets: x.cardio ? [] : x.sets.filter((s) => s.reps !== "" || s.kg !== "") }))
    .filter((x) => x.name || x.sets.length || (x.cardio && CARDIO_KEYS.some((k) => x.cardio[k] !== "")));
  if (!items.length) return toast("Add an exercise");
  if (items.some((x) => !x.name)) return toast("Name each exercise");
  for (const x of items) if (x.baseKg !== "" && !(num(x.baseKg) >= 0)) return toast(`Check the unloaded weight for ${x.name}`);
  for (const x of items) if (x.cardio) {
    if (!(num(x.cardio.minutes) > 0)) return toast(`Enter the minutes for ${x.name}`);
    for (const k of CARDIO_KEYS) if (x.cardio[k] !== "" && !(num(x.cardio[k]) >= 0)) return toast(`Check the numbers for ${x.name}`);
  }
  for (const x of items) for (const s of x.sets) {
    if (!(num(s.reps) > 0)) return toast(`Enter the ${isHold(x.name) ? "seconds" : "reps"} for each set of ${x.name}`);
    if (s.kg !== "" && !(num(s.kg) >= 0)) return toast(`Check the weight for ${x.name}`);
  }
  for (const k of ["hrAvg", "hrMax"]) if (String(wo[k] ?? "").trim() && !(num(wo[k]) >= 30 && num(wo[k]) <= 250)) return toast("Check the heart rate (30 to 250)");
  const minutes = woMinutes() > 0 ? woMinutes() : "";
  const kcal = !minutes ? "" : String(wo.kcal).trim() ? num(wo.kcal) : woEstimate() ?? 0;
  const body = {
    op: "saveWorkout", id: wo.id, person: who, date: wo.date || localToday(), name: wo.name.trim(), minutes, kcal, note: wo.note.trim(), circuit: !!wo.circuit,
    hrAvg: String(wo.hrAvg ?? "").trim() ? num(wo.hrAvg) : "", hrMax: String(wo.hrMax ?? "").trim() ? num(wo.hrMax) : "",
    items: items.map((x) => ({ name: x.name, note: x.note, baseKg: x.baseKg === "" ? "" : num(x.baseKg), feel: x.feel, comment: x.comment,
      ...(x.cardio ? { cardio: { ...Object.fromEntries(CARDIO_KEYS.map((k) => [k, x.cardio[k] === "" ? "" : num(x.cardio[k])])), km: cardioKm(x.cardio) || "", kmh: cardioSpeed(x.cardio) || "", kcal: cardioKcal(x.cardio) ?? "" } } : {}),
      sets: x.sets.map((s) => ({ reps: num(s.reps), kg: s.kg === "" ? "" : num(s.kg) })) })),
  };
  if (await sync.runOp(body, wo.id ? "Workout updated" : "💪 Workout saved")) {
    if (!wo.id) { writeDraft(null); restAlert(null); }
    wo = null;
    $("#woDlg").close();
    render();
  }
});
$("#woCancel").addEventListener("click", () => $("#woDlg").close());
$("#woDiscard").addEventListener("click", () => {
  if (woHasContent(wo) && !confirm("Discard this workout?")) return;
  writeDraft(null);
  restAlert(null);
  wo = null;
  $("#woDlg").close();
});
$("#woDlg").addEventListener("close", () => {
  document.body.append($("#toast"));
  wo = null; // a workout in progress stays in this phone's draft
  keepAwake(false);
  render();
});

// ---- live workout: the workout timer, ✓ per set, the rest timer and the focus screen.
// All of it lives in the draft (startedAt, restStart/restEnd, each set's done), so it keeps
// going when the dialog is closed or the page reloads.

// ---- recommended rest. From the usual guidance (NSCA; Schoenfeld et al. 2016 on rest and
// growth): heavy, low-rep sets of big multi-joint lifts need the longest rest (about 3 min),
// moderate sets 1.5-2.5 min, light high-rep and single-joint work 1-1.5 min, core about 45 s.
// It goes up 30 s for a set near your best weight and for an exercise that felt hard. Your
// −15s / +15s taps are remembered per exercise and added on top.
const COMPOUND = /squat|dead ?lift|\brdl\b|bench|(over ?head|shoulder|military|chest|leg|incline|decline|machine|dumbbell|db) ?press|press$|^press|\brow|pull ?-?up|chin ?-?up|lat ?pull|pull ?down|dip|lunge|split squat|step ?-?up|hip thrust|glute bridge|good ?morning|clean|snatch|jerk|thruster|hack|push ?-?up|kettlebell swing|farmer/;
const CORE = /plank|crunch|sit ?-?up|ab |abs|\bab\b|leg raise|knee raise|russian twist|dead ?bug|bird ?dog|hollow|oblique|woodchop|back extension|hyperextension|ab wheel|rollout/;
const restAdj = () => { try { return JSON.parse(store.get("fitness.restAdj") || "{}"); } catch { return {}; } };
function recommendRest(x, set) {
  const name = exKey(x?.name);
  const reps = num(set?.reps) || 10;
  const kind = CORE.test(name) ? "core" : COMPOUND.test(name) ? "compound" : "isolation";
  let secs, why;
  if (kind === "core") { secs = 45; why = "Core"; }
  else if (kind === "compound") {
    secs = reps <= 5 ? 180 : reps <= 8 ? 150 : reps <= 12 ? 120 : 90;
    why = reps <= 5 ? "Heavy compound lift" : reps <= 12 ? "Compound lift" : "Light compound lift";
  } else {
    secs = reps <= 6 ? 120 : reps <= 12 ? 90 : 60;
    why = reps <= 6 ? "Heavy isolation" : reps <= 12 ? "Isolation" : "Light isolation";
  }
  why += ` · ${reps} reps`;
  const kg = num(set?.kg);
  const best = bestSet(exerciseHistory().get(name)?.entries.filter((e) => e.workout.id !== wo?.id).flatMap((e) => e.sets) ?? []);
  if (kg > 0 && best?.kg > 0 && kg >= best.kg * 0.95) { secs += 30; why += kg > best.kg ? " · a new best" : " · near your best"; }
  if (x?.feel === "hard") { secs += 30; why += " · felt hard"; }
  const adj = restAdj()[name] || 0;
  if (adj) why += ` · ${adj > 0 ? "+" : "−"}${Math.abs(adj)}s yours`;
  return { secs: Math.min(600, Math.max(15, secs + adj)), why };
}
// Between exercises: the rest after that set, plus a minute to get to the next machine and set
// it up (after cardio, 2 min to get your breath back). Your taps are remembered for all exercises.
function recommendExRest(x, set) {
  const adj = Number(store.get("fitness.exRestAdj")) || 0;
  const base = x?.cardio ? { secs: 120, why: "After cardio" } : recommendRest(x, set);
  return { secs: Math.min(900, Math.max(30, base.secs + 60 + adj)), why: `${base.why} · +1 min to move${adj ? ` · ${adj > 0 ? "+" : "−"}${Math.abs(adj)}s yours` : ""}` };
}
// The exercise after this one that isn't done yet.
const exDone = (x) => x.cardio ? !!x.done : x.sets.length > 0 && x.sets.every((s) => s.done);
const nextExercise = (w, i) => w.items.findIndex((x, k) => k > i && !exDone(x));
const clock = (ms) => {
  const t = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
function draftNote(d) {
  const n = d.items.filter((x) => x.name).length;
  const now = Date.now();
  const time = d.startedAt ? `⏱ ${clock(now - d.startedAt)} · ` : "📝 ";
  const rest = d.restEnd && d.restEnd > now ? ` · resting ${clock(d.restEnd - now)}` : "";
  return `${time}Workout in progress (${n} exercise${n === 1 ? "" : "s"})${rest}. It's synced to your other devices until you save it.`;
}

// Changes the workout in progress, whether it's open in the dialog or only in the draft.
function changeLive(fn) {
  if (wo && !wo.id) { fn(wo); saveDraft(); return wo; }
  const d = readDraft();
  if (!d) return null;
  fn(d);
  writeDraft(d);
  return d;
}

function startTimer() {
  wo.startedAt = Date.now();
  saveDraft();
  keepAwake(true);
  liveTick();
  updateWoHint();
}
// ---- ▶ the hold timer for timed exercises (plank…): 3 s to get into position, then it counts
// up, beeps at the goal (what's typed in, or last time's) and keeps going until ■ Stop, which
// fills in the seconds, ticks the set done and starts the rest.
const HOLD_READY_MS = 3000;
function holdLabel(h, j) {
  if (!h) return `▶ Start timer · set ${j + 1}`;
  const ms = Date.now() - h.start;
  if (ms < 0) return `Get ready… ${Math.ceil(-ms / 1000)}`;
  const t = Math.floor(ms / 1000);
  return `■ Stop · ${clock(ms)}${h.goal ? (t >= h.goal ? " ✓ goal" : ` / ${clock(h.goal * 1000)}`) : ""}`;
}
function stopHold() {
  const h = wo.hold;
  wo.hold = null;
  const x = wo.items[h.i];
  const set = x?.sets[h.j];
  const t = Math.floor((Date.now() - h.start) / 1000);
  if (!set || t < 1) { saveDraft(); return toast("Timer stopped"); }
  set.reps = String(t);
  set.done = true;
  toast(`✓ Held ${secsTxt(t)}`);
  afterSetDone(h.i, h.j);
}
function holdTick(now) {
  const h = wo.hold;
  focusTick(now);
  const btn = $(`#woItems .wo-ex[data-i="${h.i}"] [data-wo-hold]`);
  if (btn) btn.textContent = holdLabel(h, h.j);
  const t = Math.floor((now - h.start) / 1000);
  if (now >= h.start && !h.went) { h.went = true; navigator.vibrate?.(200); beep(1); }
  if (h.goal && t >= h.goal && !h.hit) { h.hit = true; saveDraft(); navigator.vibrate?.([300, 100, 300]); beep(); toast(`⏱ ${secsTxt(h.goal)}: goal reached! Keep going or stop`); }
}

// ---- 🔁 circuit: one set of each exercise in turn (a round), then the next round.
// Set j of every exercise is round j + 1. Cardio sits outside the rounds.
const circuitRounds = (w) => Math.max(0, ...w.items.filter((x) => !x.cardio).map((x) => x.sets.length));
// The next set to do after `from` ({ i, j }); ones skipped earlier come back at the end.
function circuitNext(w, from = null) {
  const R = circuitRounds(w), left = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < w.items.length; i++) {
    const x = w.items[i];
    if (!x.cardio && x.sets[j] && !x.sets[j].done) left.push({ i, j });
  }
  return (from && left.find((p) => p.j > from.j || (p.j === from.j && p.i > from.i))) || left[0] || null;
}
// Between exercises of a round: just long enough to move (15 s); between rounds: 90 s.
// Your −15s / +15s taps are remembered for each.
function recommendCircuitRest(kind) {
  const adj = Number(store.get(`fitness.${kind}RestAdj`)) || 0;
  const base = kind === "move" ? { secs: 15, why: "Circuit · move to the next exercise" } : { secs: 90, why: "Circuit · rest between rounds" };
  return { secs: Math.min(600, Math.max(5, base.secs + adj)), why: base.why + (adj ? ` · ${adj > 0 ? "+" : "−"}${Math.abs(adj)}s yours` : "") };
}
// Set j of exercise i was just ticked: rest before the next set, exercise or round.
function afterSetDone(i, j) {
  wo.lastTick = { i, j };
  wo.cur = i;
  wo.curJ = null;
  if (!wo.circuit) {
    if (wo.items[i].sets.every((t) => t.done)) exerciseDone(i);
    else startRest("set", i);
    return;
  }
  const n = circuitNext(wo, { i, j });
  if (!n) {
    endRest();
    const left = nextExercise(wo, -1); // cardio after the rounds
    if (left >= 0) wo.cur = left;
    saveDraft();
    return toast(`🔁 Circuit done: ${circuitRounds(wo)} rounds 💪`);
  }
  wo.cur = n.i;
  wo.curJ = n.j;
  const secs = startRest(n.j > j ? "round" : "move", i, n);
  if (n.j > j) toast(`✓ Round ${j + 1} done · round ${n.j + 1} in ${clock(secs * 1000)}`);
}

// An exercise's last set (or the cardio) is done: rest until the next exercise, which the
// focus screen shows already, so it can be set up during the rest.
function exerciseDone(i) {
  if (wo.items[i].cardio) wo.lastTick = { i };
  let n = nextExercise(wo, i);
  if (n < 0) n = nextExercise(wo, -1); // one skipped earlier
  const next = wo.items[n];
  wo.cur = next ? n : i;
  wo.curJ = null;
  const secs = startRest("ex", i);
  toast(`✓ ${wo.items[i].name} done${next ? ` · next: ${next.name || "another exercise"} in ${clock(secs * 1000)}` : ""}`);
}
// Rest after exercise i's last ✓ set: its recommended time.
function startRest(kind, i, next = null) {
  const x = wo.items[i];
  const set = x?.sets.filter((s) => s.done).at(-1);
  const { secs, why } = kind === "ex" ? recommendExRest(x, set) : kind === "move" || kind === "round" ? recommendCircuitRest(kind) : recommendRest(x, set);
  wo.restKind = kind;
  wo.restNext = next;
  wo.restWhy = why;
  wo.restEx = exKey(x?.name);
  wo.restStart = Date.now();
  wo.restEnd = wo.restStart + secs * 1000;
  saveDraft();
  restAlert(wo.restEnd);
  liveTick();
  // In the browser, the heads-up when away needs notifications on: say so if they're off.
  if (!inAndroidApp()) pushEndpoint().then((e) => { $("#woRestPush").hidden = !!e; renderFocus(); });
  return secs;
}

// ---- the heads-up 10 seconds before a rest ends. On screen, the page warns itself (liveTick).
// Once the app is in the background its timers stop, so the warning comes from outside:
// in the Android app, an Android alarm (MainActivity.Bridge.scheduleRest); in the browser or
// installed web app, a push from the server (/api/rest-timer), set when the page is hidden
// and cancelled when it's back, which needs 🔔 notifications turned on on this phone.
const REST_WARN_MS = 10000;
function restAlertText() {
  const w = wo && !wo.id ? wo : readDraft();
  const r = w?.circuit && w.restNext;
  const c = r && w.items[r.i]?.sets[r.j] && !w.items[r.i].sets[r.j].done ? r : w?.circuit ? circuitNext(w) : null;
  if (c) {
    const x = w.items[c.i], s = x.sets[c.j];
    const what = s.reps !== "" ? ` · ${s.kg !== "" ? `${s.kg} kg × ` : ""}${s.reps}${isHold(x.name) ? " s" : ""}` : "";
    return `Next: ${x.name || "exercise"}, round ${c.j + 1}${what}`;
  }
  for (const x of w ? [w.items[w.cur ?? 0], ...w.items].filter(Boolean) : []) {
    if (x.cardio) { if (x.name && !x.done) return `Next: ${x.name}`; continue; }
    const j = x.sets.findIndex((s) => !s.done);
    if (x.name && j >= 0) {
      const s = x.sets[j];
      const what = s.kg !== "" && s.reps !== "" ? ` · ${s.kg} kg × ${s.reps}` : "";
      return `Next: ${x.name}, set ${j + 1}${what}`;
    }
  }
  return `Rest is nearly over. Get ready for your next ${w?.restKind === "ex" ? "exercise" : "set"}!`;
}
async function pushEndpoint() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    return (await reg?.pushManager?.getSubscription())?.endpoint ?? null;
  } catch { return null; }
}
// Android app: set (or cancel, with null) the alarm whenever the rest changes.
function restAlert(restEnd) {
  if (!inAndroidApp() || !window.AndroidBridge.scheduleRest) return;
  if (restEnd && restEnd - REST_WARN_MS > Date.now()) window.AndroidBridge.scheduleRest(String(restEnd - REST_WARN_MS), "⏱ 10 seconds left", restAlertText());
  else window.AndroidBridge.cancelRest();
}
// Browser / installed web app: ask the server for a push while the page is away.
let restPushSet = false;
async function restPush(on) {
  if (inAndroidApp()) return;
  const d = wo && !wo.id ? wo : readDraft();
  const at = d?.restEnd ? d.restEnd - REST_WARN_MS : 0;
  if (on && !(at > Date.now())) return;
  if (!on && !restPushSet) return;
  const endpoint = await pushEndpoint();
  if (!endpoint) return;
  restPushSet = on;
  sendBeaconJson("/api/rest-timer", on ? { op: "schedule", endpoint, at, title: "⏱ 10 seconds left", text: restAlertText() } : { op: "cancel", endpoint });
}
document.addEventListener("visibilitychange", () => restPush(document.hidden));
window.addEventListener("pagehide", () => restPush(true));

let restAlertedFor = 0;
let restWarnedFor = 0;
function liveTick() {
  const open = $("#woDlg").open && wo && !wo.id;
  const w = open ? wo : readDraft();
  const now = Date.now();
  if (w?.restEnd && now >= w.restEnd && restAlertedFor !== w.restEnd) {
    restAlertedFor = w.restEnd;
    restOver(w.restKind);
    changeLive((d) => { d.restStart = d.restEnd = null; d.restKind = null; });
  } else if (w?.restEnd && w.restEnd - now <= REST_WARN_MS && restWarnedFor !== w.restEnd && !document.hidden) {
    restWarnedFor = w.restEnd;
    navigator.vibrate?.(250);
    toast("⏱ 10 seconds left");
  }
  if (open) {
    $("#woStartTimer").textContent = wo.startedAt ? "🎯 One at a time" : "▶ Start workout";
    $("#woClock").hidden = !wo.startedAt;
    if (wo.startedAt) $("#woClock b").textContent = clock(now - wo.startedAt);
    const resting = wo.restEnd && wo.restEnd > now;
    $("#woRest").hidden = !resting;
    if (resting) {
      $("#woRestLeft").textContent = clock(wo.restEnd - now);
      const n = wo.restKind === "ex" && !exDone(wo.items[wo.cur ?? 0]) ? wo.cur ?? 0 : -1;
      $("#woRestWhy").textContent = wo.restWhy || "";
      const c = wo.restNext && wo.items[wo.restNext.i];
      $("#woRestWhat").textContent = (wo.restKind === "move" || wo.restKind === "round") && c
        ? `🔁 ${wo.restKind === "round" ? `Round ${wo.restNext.j + 1}: ` : "Next: "}${c.name || "exercise"} in`
        : wo.restKind !== "ex" ? "😮‍💨 Rest" : n >= 0 ? `🚶 Next: ${wo.items[n].name || "exercise"} in` : "🚶 Next exercise in";
      $("#woRest .wo-rest-bar span").style.width = `${Math.max(0, Math.min(100, ((wo.restEnd - now) / (wo.restEnd - wo.restStart)) * 100))}%`;
    }
    if (wo.hold) holdTick(now);
    else focusTick(now);
    if (!num(wo.minutes) && wo.startedAt && now % 60000 < 1000) updateWoHint();
  }
  if (screen === "workouts" && doc) {
    const d = readDraft();
    if (d && !$("#woDraftNote").hidden) $("#woDraftNote").textContent = draftNote(d);
  }
}
setInterval(liveTick, 1000);
setInterval(() => { if (wo?.hold && $("#woDlg").open) holdTick(Date.now()); }, 250); // the hold's clock and countdown, smoother
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  liveTick();
  if ($("#woDlg").open && wo?.startedAt) keepAwake(true); // the screen lock is dropped when the page is hidden
});

let audio = null;
function unlockSound() {
  try { audio ??= new AudioContext(); audio.resume(); } catch { /* no Web Audio */ }
}
function beep(n = 3) {
  if (!audio) return;
  for (const at of [0, 0.35, 0.7].slice(0, n)) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.3, audio.currentTime + at);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + 0.25);
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + at);
    o.stop(audio.currentTime + at + 0.25);
  }
}
function restOver(kind) {
  navigator.vibrate?.([400, 150, 400, 150, 400]);
  beep();
  const what = kind === "ex" || kind === "move" ? "next exercise" : kind === "round" ? "next round" : "next set";
  const next = restAlertText();
  toast(`⏰ Rest's over: ${what}!`);
  if (document.hidden && "Notification" in window && Notification.permission === "granted") {
    navigator.serviceWorker?.ready.then((r) => r.showNotification("⏰ Rest's over", { body: next.startsWith("Next: ") ? next : `Time for your ${what}`, tag: "rest-timer", renotify: true })).catch(() => {});
  }
}

let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } else if (!on && wakeLock) await wakeLock.release();
  } catch { /* not allowed right now */ }
}

$("#woStartTimer").addEventListener("click", () => {
  unlockSound();
  wo.focus = true;
  if (wo.startedAt) saveDraft();
  else startTimer();
  renderWoItems();
});
$("#woDlg").addEventListener("click", (e) => { // the rest's buttons, in the list and on the focus screen
  const b = e.target.closest("[data-wo-rest]");
  if (!b || !wo) return;
  if (b.dataset.woRest === "skip") wo.restStart = wo.restEnd = wo.restKind = null;
  else if (b.dataset.woRest === "push") { $("#woRestPush").hidden = true; return document.querySelector(".bell")?.click(); }
  else {
    const by = Number(b.dataset.woRest);
    wo.restEnd = Math.max(Date.now() + 5000, wo.restEnd + by * 1000);
    // Remembered: between exercises for all of them, between sets for this exercise.
    if (wo.restKind === "ex") store.set("fitness.exRestAdj", String((Number(store.get("fitness.exRestAdj")) || 0) + by));
    else if (wo.restKind === "move" || wo.restKind === "round") store.set(`fitness.${wo.restKind}RestAdj`, String((Number(store.get(`fitness.${wo.restKind}RestAdj`)) || 0) + by));
    else if (wo.restEx) {
      const adj = restAdj();
      adj[wo.restEx] = (adj[wo.restEx] || 0) + by;
      if (!adj[wo.restEx]) delete adj[wo.restEx];
      store.set("fitness.restAdj", JSON.stringify(adj));
    }
  }
  saveDraft();
  restAlert(wo.restEnd);
  liveTick();
  renderFocus();
});

// ---- 🎯 the focus screen (▶ Start workout): one exercise at a time, full screen, with its
// sets (or the circuit's rounds) as a ring, what's next at the top, and the rest as a
// countdown in the same ring. ☰ goes back to the whole list (wo.focus in the draft).
// wo.cur is the exercise shown; in a circuit wo.curJ is the round it's shown for.
const focusOn = () => !!wo && !wo.id && !!wo.startedAt && !!wo.focus;
const resting = (now = Date.now()) => !!wo.restEnd && wo.restEnd > now;
function focusPos() {
  if (wo.hold) return { i: wo.hold.i, j: wo.hold.j };
  const i = Math.max(0, Math.min(wo.items.length - 1, wo.cur ?? 0));
  const x = wo.items[i];
  if (x.cardio) return { i, j: -1 };
  const at = wo.circuit ? x.sets[wo.curJ] : null;
  return { i, j: at && !at.done ? wo.curJ : x.sets.findIndex((s) => !s.done) };
}
function upNext({ i, j }) {
  if (wo.circuit) {
    const c = circuitNext(wo, wo.items[i].cardio ? null : { i, j });
    if (c && !(c.i === i && c.j === j)) return c;
  }
  let n = nextExercise(wo, i);
  if (n < 0) n = nextExercise(wo, -1);
  return n < 0 || n === i ? null : { i: n };
}

// The ring: an arc per set, yellow to teal once done, a dot where you are; or one arc for a countdown.
function setsRing(n, done, cur) {
  const gap = n > 1 ? Math.min(10, 150 / n) : 0;
  const pt = (deg) => `${(100 + 90 * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(100 - 90 * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
  const color = (k) => `hsl(${n > 1 ? 45 + (115 * k) / (n - 1) : 150} 58% 48%)`;
  let out = "";
  for (let k = 0; k < n; k++) {
    const a = (360 / n) * k + gap / 2, b = (360 / n) * (k + 1) - gap / 2 - (n > 1 ? 0 : 0.01);
    out += `<path d="M ${pt(a)} A 90 90 0 ${b - a > 180 ? 1 : 0} 1 ${pt(b)}" class="${k === cur ? "now" : ""}"${done(k) ? ` style="stroke:${color(k)}"` : ""} />`;
    if (k === cur) out += `<circle cx="${pt(a).split(" ")[0]}" cy="${pt(a).split(" ")[1]}" r="5" class="dot" />`;
  }
  return out;
}
const timeRing = `<defs><linearGradient id="fxGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(45 75% 52%)" /><stop offset="1" stop-color="hsl(165 55% 45%)" /></linearGradient></defs>
  <circle cx="100" cy="100" r="90" class="track" /><circle cx="100" cy="100" r="90" class="time" id="fxTime" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 100 100)" />`;
const fxRing = (svg, label, big, of, sub) => `<div class="fx-ring"><svg viewBox="0 0 200 200" aria-hidden="true">${svg}</svg>
    <div class="fx-ring-in"><span class="fx-label">${label}</span><span class="fx-big"><b id="fxBig">${big}</b>${of ? `<small>${of}</small>` : ""}</span><span class="fx-sub" id="fxSub">${sub}</span></div></div>`;

// Last time felt easy or hard: offer a bit more or less than then.
function fxTip(x, j) {
  const last = x.name.trim() ? lastTime(x.name) : null;
  const ls = last?.sets[j] ?? last?.sets.at(-1);
  if (!ls || !["easy", "hard"].includes(last.feel)) return null;
  const k = num(ls.kg) > 0 ? "kg" : "reps";
  const was = num(ls[k]);
  if (!(was > 0) || num(setVal(x, j, k)) !== was) return null; // already changed
  const by = k === "kg" ? (was < 10 ? 1 : 2.5) : isHold(x.name) ? 5 : 2;
  const to = Math.round((last.feel === "easy" ? was + by : was - by) * 100) / 100;
  if (!(to > 0)) return null;
  return { k, to, text: k === "kg" ? kgTxt(to) : isHold(x.name) ? secsTxt(to) : `${to} reps`, feel: last.feel };
}
// A changed weight carries on to the sets still to do that had the same one.
function setFocusVal(x, j, k, v, spread = k === "kg") {
  const old = setVal(x, j, k);
  const same = spread ? x.sets.filter((s, m) => m > j && !s.done && setVal(x, m, k) === old) : [];
  for (const s of [x.sets[j], ...same]) s[k] = v;
}

let fxKey = ""; // what the screen was drawn for, so the tick redraws it only when that changes
function renderFocus() {
  const on = focusOn(), box = $("#woFocus");
  $("#woDlg").classList.toggle("focus", on);
  if (!on) { box.innerHTML = ""; return; }
  const had = box.contains(document.activeElement) ? document.activeElement.dataset.fx : null;
  const rest = resting();
  fxKey = String(rest);
  const pos = focusPos(), { i, j } = pos;
  const x = wo.items[i];
  const allDone = wo.items.every(exDone);
  const next = allDone ? null : upNext(pos);
  const rounds = circuitRounds(wo);
  const round = wo.circuit && !x.cardio && j >= 0;
  const hold = !x.cardio && isHold(x.name);
  const holding = !!wo.hold;
  const tick = wo.lastTick && wo.items[wo.lastTick.i];
  const undo = tick && !holding ? `<button type="button" class="link-btn" data-fx="undo">↩ Undo last ${tick.cardio ? "exercise" : "set"}</button>` : "";
  const part = (y) => exDone(y) ? 1 : y.cardio ? 0 : round ? (y.sets[j] ? +!!y.sets[j].done : 1) : y.sets.filter((s) => s.done).length / (y.sets.length || 1);

  const head = `<header class="fx-head">
      <button type="button" class="fx-round" data-fx="close" title="Close (the workout carries on)" aria-label="Close, the workout carries on">‹</button>
      <div><b>${esc(wo.name || "Workout")}</b><span>${allDone ? "All done" : `${round ? `🔁 Round ${j + 1} of ${rounds} · ` : "Exercise "}${i + 1} of ${wo.items.length}`}</span></div>
      <span class="fx-clock" title="Time since you started">⏱ <b id="fxClock">${clock(Date.now() - wo.startedAt)}</b></span>
    </header>
    <div class="fx-now"><b>${allDone ? "" : esc(x.name || "New exercise")}</b>${allDone ? "" : `<span>${next ? `Next <b>${next.j > j && round ? `Round ${next.j + 1}: ` : ""}${esc(wo.items[next.i].name || "New exercise")}</b>` : "Last one 💪"}</span>`}</div>
    <div class="fx-bars">${wo.items.map((y, k) => `<button type="button" data-fx="go:${k}" ${k === i && !allDone ? `aria-current="step"` : ""} ${holding ? "disabled" : ""} title="${esc(y.name || "New exercise")}" aria-label="${esc(y.name || "New exercise")}${exDone(y) ? ", done" : ""}"><i><u style="width:${part(y) * 100}%"></u></i></button>`).join("")}</div>`;
  const restRing = () => fxRing(timeRing, "REST", "", "", "");
  const restRow = `<div class="fx-main">
        <button type="button" class="fx-round" data-wo-rest="-15" data-fx="less" aria-label="15 seconds less">−15</button>
        <button type="button" class="fx-go" data-wo-rest="skip" data-fx="main">${x.cardio ? "▶ Start now" : round ? "▶ Start now" : `▶ Start set ${j + 1} now`}</button>
        <button type="button" class="fx-round" data-wo-rest="15" data-fx="more" aria-label="15 seconds more">+15</button>
      </div>`;
  const pushOff = rest && !$("#woRestPush").hidden ? `<button type="button" class="link-btn" data-wo-rest="push" title="Get a heads-up 10 seconds before your rest ends when you leave the app">🔔 Turn on alerts</button>` : "";

  let html;
  if (allDone) {
    const lastOne = tick && !tick.cardio ? tick : null;
    html = `<div class="fx-body end">
        ${rest ? restRing() : fxRing(setsRing(wo.items.length, () => true, -1), "DONE", wo.items.length, "", `exercise${wo.items.length === 1 ? "" : "s"} 💪`)}
        <h2>Workout done</h2>
        <ul class="fx-sum">${wo.items.map((y, k) => `<li data-i="${k}"><div><b>${FEELS[y.feel] ? `${FEELS[y.feel].emoji} ` : ""}${esc(y.name)}</b><span class="muted">${esc(itemText(y))}</span></div>${y.feel ? "" : feelButtons(y)}</li>`).join("")}</ul>
      </div>
      <div class="fx-sheet">
        <div class="fx-two">${lastOne ? `<button type="button" class="btn ghost" data-fx="addSet">＋ ${wo.circuit ? "Round" : "Set"}</button>` : ""}<button type="button" class="btn ghost" data-fx="addEx">＋ Exercise</button></div>
        <div class="fx-main"><button type="button" class="fx-round" data-fx="list" title="All exercises" aria-label="All exercises">☰</button><button type="button" class="fx-go" data-fx="finish">✓ Finish workout</button></div>
        <div class="fx-links">${undo}${rest ? `<button type="button" class="link-btn" data-wo-rest="skip">Skip rest</button>` : ""}${pushOff}</div>
      </div>`;
  } else {
    const last = x.name.trim() ? lastTime(x.name) : null;
    const best = x.cardio ? null : bestSet(exerciseHistory().get(exKey(x.name))?.entries.filter((e) => e.workout.id !== wo.id).flatMap((e) => e.sets) ?? []);
    const ls = last?.sets[j] ?? last?.sets.at(-1);
    const kcal = woEstimate();
    const n = x.sets.length, doneN = x.sets.filter((s) => s.done).length;
    const ring = rest ? restRing()
      : holding ? fxRing(timeRing, "HOLD", "", "", "")
      : x.cardio ? fxRing(setsRing(1, () => !!x.done, -1), "CARDIO", num(x.cardio.minutes) > 0 ? num(x.cardio.minutes) : "–", "min", x.done ? "✓ Done" : "")
      : j < 0 ? fxRing(setsRing(n, () => true, -1), wo.circuit ? "ROUNDS" : "SETS", n, "", "✓ All done")
      : fxRing(setsRing(n, (k) => !!x.sets[k].done, j), round ? "ROUND" : "SET", j + 1, `/${n}`, doneN === n - 1 ? round ? "Last round" : "Last set" : `${n - doneN} to go`);
    const target = j >= 0 ? setTxt({ reps: setVal(x, j, "reps") || "–", kg: num(setVal(x, j, "kg")) || "" }, hold) : "";
    const sub = x.cardio || j < 0 || !setVal(x, j, "reps") ? "" : `${rest ? `${round ? "Round" : "Set"} ${j + 1}: ` : ""}${target}`;
    const stat = (icon, big, small) => `<div><span aria-hidden="true">${icon}</span><p><b>${esc(big)}</b><small>${small}</small></p></div>`;
    const tip = j >= 0 && !holding ? fxTip(x, j) : null;
    const ask = x.cardio && !x.done ? null : tick && tick !== x && exDone(tick) && !tick.feel ? tick : x.feel || !exDone(x) ? null : x;
    const step = (k, label, by, mode) => `<div class="fx-step">
          <button type="button" class="fx-round" data-fx="step:${k}:${-by}" aria-label="Less ${label.toLowerCase()}">−</button>
          <label><input data-fx="val:${k}" value="${esc(setVal(x, j, k))}" inputmode="${mode}" placeholder="${k === "kg" ? "0" : "–"}" aria-label="${label}" /><span>${label}</span></label>
          <button type="button" class="fx-round dark" data-fx="step:${k}:${by}" aria-label="More ${label.toLowerCase()}">+</button>
        </div>`;
    const main = holding ? `<button type="button" class="fx-go on" data-fx="stop">■ Stop</button>`
      : exDone(x) ? (next ? `<button type="button" class="fx-go" data-fx="skip">Next: ${esc(wo.items[next.i].name || "exercise")} ›</button>` : "")
      : x.cardio ? `<button type="button" class="fx-go" data-fx="cardio">✓ Done</button>`
      : hold ? `<button type="button" class="fx-go" data-fx="hold">▶ Start hold</button>`
      : `<button type="button" class="fx-go" data-fx="done">✓ Complete set</button>`;
    html = `<div class="fx-body${x.cardio ? " short" : ""}">
        ${ring}
        ${x.name && !wo.naming ? `<h2>${esc(x.name)}</h2>` : `<input class="fx-name" data-fx="name" value="${esc(x.name)}" list="woNames" maxlength="60" placeholder="Name this exercise" aria-label="Exercise name" />`}
        ${sub ? `<p class="fx-target">${esc(sub)}</p>` : ""}
        ${rest && wo.restWhy ? `<p class="muted small">${esc(wo.restWhy)}</p>` : ""}
        ${settingsLine(x.note, x.baseKg)}${commentLine(last?.comment)}
        ${rest && ask ? "" : `<div class="fx-stats">
          ${stat("🕘", last ? (x.cardio || !ls ? shortText(last) : setTxt(ls, hold)) : "–", "last time")}
          ${x.cardio ? "" : stat("🏆", best ? setTxt(best, hold) : "–", "best set")}
          ${stat("🔥", kcal != null ? fmt(kcal) : "–", "kcal so far")}
        </div>`}
      </div>
      <div class="fx-sheet">
        ${ask ? `<div class="fx-ask" data-i="${wo.items.indexOf(ask)}">${feelButtons(ask, ask.name || "it")}</div>`
          : tip ? `<div class="fx-tip"><span>✨ Felt ${tip.feel} last time. Try ${tip.text}?</span><button type="button" data-fx="tip">Use ${tip.text}</button></div>` : ""}
        ${x.cardio ? cardioFields(x, i) : j >= 0 && !holding ? `<div class="fx-two">${step("reps", hold ? "Seconds" : "Reps", hold ? 5 : 1, "numeric")}${step("kg", "Weight (kg)", 2.5, "decimal")}</div>` : ""}
        ${rest && !exDone(x) ? restRow : `<div class="fx-main">
          <button type="button" class="fx-round" data-fx="list" title="All exercises" aria-label="All exercises">☰</button>
          ${main}
          <button type="button" class="fx-round" data-fx="skip" title="Skip to the next one" aria-label="Skip to the next one" ${next && !holding ? "" : "disabled"}>⏭</button>
        </div>`}
        <div class="fx-links">${undo}${holding || rest || x.cardio ? "" : `<button type="button" class="link-btn" data-fx="addSet">＋ ${wo.circuit ? "Round" : "Set"}</button>`}${hold && !holding && !rest && j >= 0 ? `<button type="button" class="link-btn" data-fx="done">✓ Done without the timer</button>` : ""}${rest ? `<button type="button" class="link-btn" data-fx="list">☰ All exercises</button>` : next || holding ? "" : `<button type="button" class="link-btn" data-fx="addEx">＋ Exercise</button>`}${!x.name && !x.cardio && !rest ? `<button type="button" class="link-btn" data-fx="toCardio">🏃 Treadmill / cardio</button>` : ""}${pushOff}</div>
      </div>`;
  }
  box.innerHTML = head + html;
  focusTick(Date.now());
  if (had) box.querySelector(`[data-fx="${had}"]`)?.focus({ preventScroll: true });
}

// Every second (4 times a second in a hold): the clock and the countdown.
function focusTick(now) {
  if (!focusOn() || !$("#fxClock")) return;
  const rest = resting(now);
  if (fxKey !== String(rest)) return renderFocus(); // a rest started or ended
  $("#fxClock").textContent = clock(now - wo.startedAt);
  const arc = $("#fxTime");
  if (!arc) return;
  let part;
  if (wo.hold) {
    const ms = now - wo.hold.start, goal = wo.hold.goal * 1000;
    $("#fxBig").textContent = ms < 0 ? Math.ceil(-ms / 1000) : clock(Math.floor(ms / 1000) * 1000);
    $("#fxSub").textContent = ms < 0 ? "Get ready…" : !goal ? "" : ms >= goal ? "✓ Goal reached" : `goal ${secsTxt(wo.hold.goal)}`;
    part = ms < 0 ? 0 : goal ? ms / goal : 1;
  } else if (rest) {
    const all = wo.restEnd - wo.restStart;
    $("#fxBig").textContent = clock(wo.restEnd - now);
    $("#fxSub").textContent = `of ${clock(all)}`;
    part = (wo.restEnd - now) / all;
  } else return;
  arc.setAttribute("stroke-dasharray", `${Math.max(0, Math.min(1, part)) * 100} 100`);
}

$("#woFocus").addEventListener("input", (e) => {
  const { fx, c } = e.target.dataset;
  const { i, j } = focusPos();
  const x = wo.items[i];
  if (c) {
    x.cardio[c] = e.target.value.trim();
    $("#woFocus [data-calc]").textContent = cardioCalc(x.cardio);
    if (c === "minutes") $("#fxBig").textContent = num(x.cardio.minutes) > 0 ? num(x.cardio.minutes) : "–";
  } else if (fx === "name") { x.name = e.target.value; wo.naming = true; }
  else if (fx?.startsWith("val:")) setFocusVal(x, j, fx.slice(4), e.target.value.trim());
  saveDraft();
});
$("#woFocus").addEventListener("change", (e) => {
  if (e.target.dataset.fx !== "name") return;
  const x = wo.items[focusPos().i];
  delete wo.naming;
  takeSettings(x);
  saveDraft();
  // Redrawn a moment later, so a tap that left the box still lands on its button.
  setTimeout(() => { if (focusOn()) renderWoItems(); }, 300);
});
$("#woFocus").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) e.target.blur(); });
$("#woFocus").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !wo) return;
  if (b.dataset.woFeel) {
    wo.items[Number(b.closest("[data-i]").dataset.i)].feel = b.dataset.woFeel;
    saveDraft();
    return renderWoItems();
  }
  const [what, a, by] = (b.dataset.woRest ? "" : b.dataset.fx ?? "").split(":");
  const pos = focusPos(), { i, j } = pos;
  const x = wo.items[i];
  if (what === "close") return $("#woDlg").close();
  if (what === "done") { if (!completeSet(i, j)) return; }
  else if (what === "cardio") { if (!completeCardio(i)) return; }
  else if (what === "hold") { if (!startHold(i, j)) return; }
  else if (what === "stop") stopHold();
  else if (what === "step") {
    const v = Math.max(a === "kg" ? 0 : 1, Math.round(((num(setVal(x, j, a)) || 0) + Number(by)) * 100) / 100);
    setFocusVal(x, j, a, String(v));
  } else if (what === "tip") {
    const tip = fxTip(x, j);
    if (tip) setFocusVal(x, j, tip.k, String(tip.to), true);
  } else if (what === "go") { wo.cur = Number(a); wo.curJ = null; }
  else if (what === "skip") {
    const n = upNext(pos);
    if (!n) return;
    wo.cur = n.i;
    wo.curJ = n.j ?? null;
  } else if (what === "undo") {
    const t = wo.lastTick, y = wo.items[t.i];
    if (y.cardio) y.done = false;
    else if (y.sets[t.j]) y.sets[t.j].done = false;
    endRest();
    wo.cur = t.i;
    wo.curJ = t.j ?? null;
    wo.lastTick = null;
  } else if (what === "addSet") {
    if (wo.circuit) return $("#woAddRound").click();
    const k = wo.items.every(exDone) ? wo.lastTick.i : i;
    const y = wo.items[k];
    y.sets.push({ ...(y.sets.at(-1) ?? blankSet()), done: false });
    wo.cur = k;
    toast(`＋ Set ${y.sets.length} added`);
  } else if (what === "toCardio") {
    Object.assign(x, { name: "Treadmill", cardio: blankCardio(), sets: [] });
    delete wo.naming;
    takeSettings(x);
  } else if (what === "addEx") {
    wo.items.push({ name: "", sets: [blankSet()] });
    wo.cur = wo.items.length - 1;
    saveDraft();
    renderWoItems();
    return $("#woFocus .fx-name")?.focus();
  } else if (what === "list" || what === "finish") {
    wo.focus = false;
    if (what === "finish") endRest();
    saveDraft();
    renderWoItems();
    updateWoHint();
    liveTick();
    $("#woDlg").scrollTop = what === "finish" ? $("#woDlg").scrollHeight : 0; // the minutes, heart rate and Save are at the end
    return;
  } else return;
  saveDraft();
  renderWoItems();
});
$("#woMore").addEventListener("click", () => { woShown += 20; render(); });
$("#woHistClose").addEventListener("click", () => $("#woHistDlg").close());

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
  if (e.target.closest("[data-start-workout], #startWorkout")) return openWorkout();
  const wm = e.target.closest("[data-wo-more]");
  if (wm) {
    const id = wm.dataset.woMore;
    if (!woOpen.delete(id)) woOpen.add(id);
    return renderWorkouts();
  }
  const wp = e.target.closest("[data-wo-plan]");
  if (wp) return openWorkout({ repeat: PLANS.find((p) => p.id === wp.dataset.woPlan), start: true });
  const wr = e.target.closest("[data-wo-repeat]");
  if (wr) return openWorkout({ repeat: doc.workouts.find((w) => w.id === wr.dataset.woRepeat) });
  const we = e.target.closest("[data-wo-edit]");
  if (we) return openWorkout({ edit: doc.workouts.find((w) => w.id === we.dataset.woEdit) });
  const wd = e.target.closest("[data-wo-del]");
  if (wd) {
    const w = doc.workouts.find((x) => x.id === wd.dataset.woDel);
    if (w && confirm(`Delete ${w.name || "this workout"} on ${fmtDay(w.date)}?`)) sync.runOp({ op: "deleteWorkout", id: w.id }, "Workout deleted");
    return;
  }
  const wh = e.target.closest("[data-wo-hist]");
  if (wh) return openHistory(wh.dataset.woHist);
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
  const el = e.target.closest?.("[data-edit-food], [data-edit-ex], [data-recent], [data-fav], [data-saved], [data-drink], [data-wo-hist]");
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
  screen = { "#progress": "progress", "#workouts": "workouts" }[location.hash] ?? "diary";
  render();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", readScreen);
setInterval(() => { if (doc) renderLog(); }, 60000);
setupIdentity();
readScreen();
sync.start();
