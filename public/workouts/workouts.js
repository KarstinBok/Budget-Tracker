// 🏋️ Workouts – client for /workouts/, its own module (public/modules.js).
// Pick a plan (plans.js) or log your own session: each exercise's sets of reps × kg, with last
// time and best sets, timers, and the muscles each exercise works (muscles.js).
//
// It shares one document with Food & weight (/api/fitness, server/functions/fitness.mjs), so a
// workout's calories show in the food diary when that module is there too.

import {
  $, esc, store, localToday, fmtDay, toast, myName, setupIdentity, createSync, personOf,
  launchAction, returnHomeAfter, checkIdentity, inAndroidApp, sendBeaconJson, postJson
} from "/common.js";
import { hrKcal, latestWeightOf, typeEmojis, typeIcon, WORKOUT_TYPES, workoutDay } from "/calc.js";
import { fmt, monthAdd, num, r0, r1, shiftDay } from "/fitness/helpers.js";
import { bodyMap, muscleText, musclesOf } from "/workouts/muscles.js";
import { hasMove, moveAnim } from "/workouts/moves.js";
import { PLANS } from "/workouts/plans.js";

let doc = null;
let who = store.get("fitness.person") || ""; // the same choice as in Food & weight

const sync = createSync({
  path: "/api/fitness",
  schema: 1,
  onDoc(next) {
    checkIdentity(next.people);
    doc = next;
    syncDrafts();
    render();
    // From the home page: /workouts/?add=workout opens the workout straight away.
    if (launchAction() === "workout") { who = personOf(myName(), doc.people) ?? who; render(); openWorkout(); returnHomeAfter($("#woDlg")); }
  },
});
const latestWeight = (p = who, onOrBefore = "9999") => latestWeightOf(doc, p, onOrBefore);

function render() {
  if (!doc) return;
  if (!doc.people.includes(who)) who = personOf(myName(), doc.people) ?? doc.people[0];
  $("#personPick").innerHTML = doc.people.map((p) => `<label><input type="radio" name="who" value="${esc(p)}"
    ${p === who ? "checked" : ""} /><span>${esc(p)}</span></label>`).join("");
  $("#subtitle").textContent = `${who}'s workouts`;
  renderWorkouts();
}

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
  const full = `<ul>${w.items.map((x) => `<li class="ex-row">${bodyMap(x.name) || `<span class="mb"></span>`}<span>${esc(x.name)}${settingsLine(x.note, x.baseKg)}${feelLine(x.feel)}${commentLine(x.comment)}</span><span>${esc(itemText(x))}</span></li>`).join("")}</ul>
      ${w.note ? `<p class="muted small">${esc(w.note)}</p>` : ""}`;
  const short = `<ul>${w.items.map((x) => `<li class="ex-row">${bodyMap(x.name) || `<span class="mb"></span>`}<span>${esc(x.name)}</span><span>${esc(shortText(x))}</span></li>`).join("")}</ul>`;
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

// ---- 📋 plans: pick one from the ready-made ones (plans.js) and ▶ Start fills in its exercises,
// sets and targets as the workout in progress. The choice is remembered for each person.
const planKey = (p = who) => `workouts.plan.${p}`;
const chosenPlan = () => PLANS.find((p) => p.id === store.get(planKey())) ?? PLANS[0];
// A plan as a workout to start, with your own machine settings from last time over its notes.
const PLAN_NOTES = new Set(PLANS.flatMap((p) => p.items.map((x) => x.note))); // targets, not settings
const planWorkout = (p) => ({ ...p, items: p.items.map((x) => {
  const own = lastSettings(x.name);
  return { ...x, note: own && !PLAN_NOTES.has(own) ? own : x.note, baseKg: lastBaseKg(x.name) };
}) });
// An exercise's row, with the muscles it works beside it.
// Tap it to see how it's done, and its history.
const exRow = (x, text) => `<li class="ex-row" data-wo-hist="${esc(exKey(x.name))}" data-name="${esc(x.name)}" role="button" tabindex="0">${bodyMap(x.name) || `<span class="mb"></span>`}<span>${esc(x.name)}<small>${esc(muscleText(x.name))}</small></span><span>${esc(text)}</span></li>`;
function renderPlans() {
  const cur = chosenPlan();
  $("#woPlanPick").innerHTML = PLANS.map((p) => `<label class="plan-tile"><input type="radio" name="plan" value="${esc(p.id)}" ${p === cur ? "checked" : ""} />
      <span><span class="plan-emoji" aria-hidden="true">${p.emoji}</span><b>${esc(p.name)}</b><small>${esc(p.where)} · ~${p.mins} min</small></span></label>`).join("");
  $("#woPlan").innerHTML = `<div class="wo-card-head">
        <div><b>${cur.emoji} ${esc(cur.name)}</b><span class="item-meta">${[cur.about, `${cur.items.length} exercises`, cur.circuit ? "🔁 Circuit" : "", cur.where, `about ${cur.mins} min`].filter(Boolean).map(esc).join(" · ")}</span></div>
        <button type="button" class="btn" data-wo-plan="${esc(cur.id)}">▶ Start</button>
      </div>
      <ul>${cur.items.map((x) => exRow(x, shortText(x))).join("")}</ul>`;
}
$("#woPlanPick").addEventListener("change", (e) => { store.set(planKey(), e.target.value); renderPlans(); $(`#woPlanPick input[value="${e.target.value}"]`)?.focus({ preventScroll: true }); });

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
  renderDetailsLine();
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
      ${bodyMap(x.name) || `<span class="mb"></span>`}
      <div class="item-main"><span class="item-note"><b>${esc(x.name)}</b></span>
        <span class="item-meta">Last ${fmtDay(last.workout.date)}: ${esc(itemText(last))}</span>${settingsLine(x.entries.find((e) => e.note)?.note, x.entries.find((e) => e.baseKg != null)?.baseKg)}${feelLine(last.feel, true)}${commentLine(last.comment)}</div>
      <div class="item-amt">${best ? `<span class="wo-best">🏆 ${esc(setTxt(best, isHold(x.name)))}</span>` : far ? `<span class="wo-best">🏆 ${far} km</span>` : ""}</div>
    </li>`;
  }).join("") || `<li class="muted">The exercises you log show here with your best set.</li>`;
}

function openHistory(key, name) {
  const x = exerciseHistory().get(key) ?? (name ? { name, entries: [] } : null); // from a plan, maybe not done yet
  if (!x) return;
  const best = bestSet(x.entries.flatMap((e) => e.sets));
  $("#woHistTitle").textContent = x.name;
  $("#woHistMove").innerHTML = hasMove(x.name) ? `${moveAnim(x.name, musclesOf(x.name)?.main)}<p class="mv-cue" data-cue aria-hidden="true"></p>` : "";
  $("#woHistBody").innerHTML = musclesOf(x.name) ? `${bodyMap(x.name, { full: true })}<span>${esc(muscleText(x.name))}</span>` : "";
  $("#woHistSub").textContent = !x.entries.length ? `${who} · not done yet` : `${who} · done ${x.entries.length} time${x.entries.length === 1 ? "" : "s"}${best ? ` · best ${setTxt(best, isHold(x.name))}` : ""}`;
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
        <span class="wo-ex-tick" aria-hidden="true">✓</span>${FEELS[x.feel] ? `<span title="Felt ${FEELS[x.feel].name.toLowerCase()}">${FEELS[x.feel].emoji}</span>` : ""}${bodyMap(x.name)}<b>${esc(x.name)}</b><span class="muted">${esc(itemText(x))}</span><span class="wo-ex-chev" aria-hidden="true">▾</span>
      </button>
      ${x.feel ? "" : feelButtons(x)}
    </div>`;
    return `<div class="wo-ex${hold ? " wo-timed" : ""}${allDone ? " all-done" : ""}" data-i="${i}">
      <div class="wo-ex-head">
        <span class="wo-ex-body" data-body>${bodyMap(x.name)}</span>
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
    $("#woHint").textContent = `Set your ${hr.missing} in ⚖️ Your details (on the Workouts page) to work out calories from heart rate.${est ? ` For now about ${fmt(est)} kcal.` : ""}`;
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
    box.querySelector("[data-body]").innerHTML = bodyMap(x.name);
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
  if (doc) {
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
// With `move`, the animated person is in the middle and the numbers go under them.
const fxRing = (svg, label, big, of, sub, move = "") => `<div class="fx-ring${move ? " moving" : ""}"><svg viewBox="0 0 200 200" aria-hidden="true">${svg}</svg>${move}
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
    // How it's done, in the middle of the ring (the rest keeps its big countdown).
    const move = rest || exDone(x) || wo.naming ? "" : moveAnim(x.name, musclesOf(x.name)?.main, { hold: holding });
    const ring = rest ? restRing()
      : holding ? fxRing(timeRing, "HOLD", "", "", "", move)
      : x.cardio ? fxRing(setsRing(1, () => !!x.done, -1), "CARDIO", num(x.cardio.minutes) > 0 ? num(x.cardio.minutes) : "–", "min", x.done ? "✓ Done" : "", move)
      : j < 0 ? fxRing(setsRing(n, () => true, -1), wo.circuit ? "ROUNDS" : "SETS", n, "", "✓ All done")
      : fxRing(setsRing(n, (k) => !!x.sets[k].done, j), round ? "ROUND" : "SET", j + 1, `/${n}`, doneN === n - 1 ? round ? "Last round" : "Last set" : `${n - doneN} to go`, move);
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
        ${move ? `<p class="mv-cue" data-cue aria-hidden="true"></p>` : ""}
        ${x.name && !wo.naming ? `<div class="fx-title">${bodyMap(x.name)}<div><h2>${esc(x.name)}</h2><small>${esc(muscleText(x.name))}</small></div></div>` : `<input class="fx-name" data-fx="name" value="${esc(x.name)}" list="woNames" maxlength="60" placeholder="Name this exercise" aria-label="Exercise name" />`}
        ${sub && !move ? `<p class="fx-target">${esc(sub)}</p>` : ""}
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

// ---------------------------------------------------------------- ⚖️ your details
// Weight, sex and year of birth, for working out calories burned. The same ones as the goals
// in Food & weight, so there's nothing to fill in twice.

function renderDetailsLine() {
  const kg = latestWeight()?.kg, pr = doc.profiles[who] ?? {};
  $("#detailsLine").textContent = kg ? `${kg} kg${pr.sex && pr.birthYear ? "" : " · add sex and year of birth to use heart rate"}` : "Add your weight to have calories burned worked out";
}
const detailsForm = $("#detailsForm");
$("#openDetails").addEventListener("click", () => {
  if (!doc) return;
  const f = detailsForm.elements, pr = doc.profiles[who] ?? {};
  $("#detailsWho").textContent = who;
  f.kg.value = latestWeight()?.kg ?? "";
  f.sex.value = pr.sex ?? "";
  f.birthYear.value = pr.birthYear ?? "";
  $("#detailsDlg").showModal();
});
$("#detailsCancel").addEventListener("click", () => $("#detailsDlg").close());
detailsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = detailsForm.elements, kg = num(f.kg.value);
  if (f.kg.value.trim() && !(kg > 0)) return toast("Check the weight");
  if (kg > 0 && kg !== latestWeight()?.kg && !(await sync.runOp({ op: "addWeight", person: who, date: localToday(), kg }))) return;
  if (await sync.runOp({ op: "saveProfile", person: who, sex: f.sex.value, birthYear: f.birthYear.value }, "Details saved")) $("#detailsDlg").close();
});

// ---------------------------------------------------------------- wiring

document.addEventListener("click", (e) => {
  if (e.target.closest("[data-start-workout], #startWorkout")) return openWorkout();
  const wm = e.target.closest("[data-wo-more]");
  if (wm) {
    const id = wm.dataset.woMore;
    if (!woOpen.delete(id)) woOpen.add(id);
    return renderWorkouts();
  }
  const wp = e.target.closest("[data-wo-plan]");
  if (wp) return openWorkout({ repeat: planWorkout(PLANS.find((p) => p.id === wp.dataset.woPlan)), start: true });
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
  if (wh) return openHistory(wh.dataset.woHist, wh.dataset.name);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target.closest?.("[data-wo-hist]");
  if (el && !e.target.closest("button")) { e.preventDefault(); el.click(); }
});
$("#personPick").addEventListener("change", (e) => {
  who = e.target.value;
  store.set("fitness.person", who);
  render();
});
setupIdentity();
sync.start();
