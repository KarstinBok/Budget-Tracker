// Sums shared by the apps and the home page, so they always agree:
// who owes whom in everyday expenses, and daily calorie and macro goals.

// ---------------------------------------------------------------- everyday expenses (/daily/)

// An expense in a category set to a saving group (debt, short-term or long-term savings /
// investment), e.g. Syfe or Investment: money put aside, so it isn't counted as spending.
const SAVING_GROUPS = ["debt", "short", "long"];
export const isSavingItem = (doc, item) => SAVING_GROUPS.includes(doc.categories?.find((c) => c.id === item.cat)?.bucket);
// The expenses that count as spending.
export const spendingItems = (doc) => doc.items.filter((i) => !isSavingItem(doc, i));

// A personal expense paid with someone else's card: { from, to, card }, else null.
export function borrowedOf(doc, item) {
  const card = item.kind === "personal" && item.card && doc.cards?.find((c) => c.id === item.card);
  return card && card.owner !== item.owner ? { from: item.owner, to: card.owner, card } : null;
}

// Who owes whom over all time, from shared expenses, borrowed cards and payments back:
// the fewest transfers [{ from, to, a: cents }] that even it out.
export function settleUp(doc) {
  const net = Object.fromEntries(doc.people.map((p) => [p, 0])); // positive = is owed money
  for (const i of doc.items) {
    const b = borrowedOf(doc, i);
    if (b && b.from in net && b.to in net) {
      net[b.to] += i.a;
      net[b.from] -= i.a;
    }
  }
  for (const i of doc.items.filter((x) => x.kind === "shared")) {
    if (i.paidBy in net) net[i.paidBy] += i.a;
    for (const [p, f] of Object.entries(i.shares ?? {})) if (p in net) net[p] -= i.a * f;
  }
  for (const s of doc.settlements) {
    if (s.from in net) net[s.from] += s.a;
    if (s.to in net) net[s.to] -= s.a;
  }
  // Largest debtor pays largest creditor, repeat.
  const owe = Object.entries(net).map(([p, v]) => ({ p, v: Math.round(v) }));
  const transfers = [];
  for (let guard = 0; guard < 20; guard++) {
    owe.sort((a, b) => a.v - b.v);
    const debtor = owe[0], creditor = owe[owe.length - 1];
    if (!debtor || debtor.v > -1 || creditor.v < 1) break;
    const a = Math.min(-debtor.v, creditor.v);
    transfers.push({ from: debtor.p, to: creditor.p, a });
    debtor.v += a;
    creditor.v -= a;
  }
  return transfers;
}

// ---------------------------------------------------------------- food & fitness (/fitness/)

const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very: 1.9 };
const KCAL_PER_KG = 7700;

// Whether a person's exercise calories are added back to their daily goal (on unless they
// turned it off in Goals). Exercise is still logged and shown either way.
export const exerciseAddsBack = (doc, p) => doc.profiles?.[p]?.addExercise !== false;

// A person's weigh-ins, oldest first.
export function weighInsOf(doc, p) {
  return doc.weights.filter((w) => w.person === p).sort((a, b) => a.date.localeCompare(b.date) || a.t - b.t);
}

export const latestWeightOf = (doc, p, onOrBefore = "9999") => weighInsOf(doc, p).filter((w) => w.date <= onOrBefore).at(-1) ?? null;

// Daily goals from the profile: Mifflin-St Jeor BMR x activity, plus the weekly goal, never
// below 1,200 kcal (women) or 1,500 (men); or the person's own calorie goal. 2,000 if unset.
export function fitnessTargets(doc, p, onDay) {
  const pr = doc.profiles[p] ?? {};
  const w = latestWeightOf(doc, p, onDay)?.kg ?? null;
  const age = pr.birthYear ? new Date().getFullYear() - pr.birthYear : null;
  let calc = null;
  if (w && pr.heightCm && age) {
    const bmr = 10 * w + 6.25 * pr.heightCm - 5 * age + (pr.sex === "male" ? 5 : pr.sex === "female" ? -161 : -78);
    const tdee = bmr * (ACTIVITY[pr.activity] ?? 1.375);
    const floor = pr.sex === "male" ? 1500 : 1200;
    calc = { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal: Math.max(floor, Math.round((tdee + ((pr.weeklyKg ?? 0) * KCAL_PER_KG) / 7) / 10) * 10), floor };
  }
  const kcal = pr.kcalTarget || calc?.kcal || 2000;
  return { ...macroGoals(pr, kcal), calc, set: !!(pr.kcalTarget || calc) };
}

// The day's fibre goal, g: the person's own, or 25 g, the amount EFSA (2010) found adequate for
// normal bowel function in adults. It's a minimum to reach, not a limit.
export const FIBRE_GOAL = 25;
export const fibreGoal = (doc, p) => doc.profiles?.[p]?.fiberG || FIBRE_GOAL;
// Foods with no fibre number (logged before it was tracked), so the day's total may be higher.
// Under 5 kcal (water, Coke Zero) there's none to speak of.
export const fibreMissing = (foods) => foods.filter((f) => f.fiber == null && f.kcal >= 5);

// Calories burned from average heart rate (Keytel et al. 2005), for any kind of workout:
// strength and circuits too, which speed-based formulas can't cover. Needs sex, birth year
// and a weigh-in: { kcal } or { missing: "…" } saying what's not set. Never below 1.5 MET.
export function hrKcal(doc, p, { hr, minutes, onDay = "9999", kg } = {}) {
  const pr = doc.profiles?.[p] ?? {};
  kg = Number(kg) > 0 ? Number(kg) : latestWeightOf(doc, p, onDay)?.kg;
  hr = Number(hr);
  minutes = Number(minutes);
  if (!(hr > 0 && minutes > 0)) return { kcal: null, missing: "" };
  const missing = [!["male", "female"].includes(pr.sex) && "sex", !pr.birthYear && "birth year", !kg && "weight"].filter(Boolean);
  if (missing.length) return { kcal: null, missing: missing.join(", ") };
  const age = (onDay !== "9999" ? Number(onDay.slice(0, 4)) : new Date().getFullYear()) - pr.birthYear;
  const perMin = pr.sex === "male"
    ? (-55.0969 + 0.6309 * hr + 0.1988 * kg + 0.2017 * age) / 4.184
    : (-20.4022 + 0.4472 * hr - 0.1263 * kg + 0.074 * age) / 4.184;
  return { kcal: Math.round(Math.max(perMin, (1.5 * kg) / 60) * minutes), missing: "" };
}

function macroGoals(pr, kcal) {
  const m = pr.macros ?? { p: 30, c: 40, f: 30 };
  return { kcal, p: (kcal * m.p) / 100 / 4, c: (kcal * m.c) / 100 / 4, f: (kcal * m.f) / 100 / 9, pct: m };
}

const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const weekStart = (day) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7)); // Monday
const r10 = (v) => Math.round(v / 10) * 10;

// The lowest daily goal a make-up will go to.
export const kcalFloor = (doc, p) => (doc.profiles?.[p]?.sex === "male" ? 1500 : 1200);

// Whether a person's goal drops on the following days to make up for going over (Goals).
export const makesUp = (doc, p) => doc.profiles?.[p]?.makeUp === true;

// Calories eaten on a day, minus exercise when the person adds it back.
function netKcal(doc, p, d) {
  const eaten = doc.foods.reduce((s, f) => s + (f.person === p && f.date === d ? f.kcal : 0), 0);
  const burned = exerciseAddsBack(doc, p) ? doc.exercises.reduce((s, x) => s + (x.person === p && x.date === d ? x.kcal : 0), 0) : 0;
  return { eaten, net: eaten - burned };
}

// kcal over the usual goal across [from, to), counting only days with food logged (days
// under make up for days over).
function surplusBetween(doc, p, from, to) {
  let s = 0;
  for (let d = from; d < to; d = addDays(d, 1)) {
    const { eaten, net } = netKcal(doc, p, d);
    if (eaten) s += net - fitnessTargets(doc, p, d).kcal;
  }
  return s;
}

// The day's goals. For someone who makes up, the usual goal minus their surplus so far this
// week (Monday to Sunday) spread evenly over the days left, never below the floor. Each week
// starts fresh: going over never carries into the next week. Eating under raises the goal the
// same way (spread evenly over the days left).
//   base   the usual goal    cut  how much lower today's goal is (negative = higher)
export function dayTargets(doc, p, day) {
  const t = fitnessTargets(doc, p, day);
  if (!makesUp(doc, p)) return { ...t, base: t.kcal, cut: 0 };
  const start = weekStart(day);
  const before = surplusBetween(doc, p, start, day);
  const daysLeft = 7 - Math.round((Date.parse(day) - Date.parse(start)) / 86400000);
  const kcal = before ? Math.max(kcalFloor(doc, p), r10(t.kcal - before / daysLeft)) : t.kcal;
  return { ...t, ...macroGoals(doc.profiles[p] ?? {}, kcal), base: t.kcal, cut: t.kcal - kcal };
}

// How a person's week (Monday to Sunday) stands as of `day`. The budget is the usual goal x 7. Earlier days with food logged count fully;
// `day` counts only once it is over its goal, as it isn't finished yet.
//   goal      today's goal (lowered when making up)   base  the usual goal
//   over      kcal over today's goal (0 if not)
//   surplus   kcal over the week's budget so far (negative = under)
//   daysLeft  days still to come this week that can make up for it
//   perDay    the goal for each of those days that finishes the week on budget (not below the floor)
export function weekBalance(doc, p, day) {
  const start = weekStart(day);
  const t = dayTargets(doc, p, day);
  const dow = Math.round((Date.parse(day) - Date.parse(start)) / 86400000);
  const { net } = netKcal(doc, p, day);
  const over = Math.max(0, net - t.kcal);
  let surplus = surplusBetween(doc, p, start, day);
  if (over) surplus += net - t.base;
  const daysLeft = over ? 6 - dow : 7 - dow; // today still counts while it isn't over
  const floor = kcalFloor(doc, p);
  const perDay = daysLeft ? Math.max(floor, r10(t.base - surplus / daysLeft)) : null;
  return { goal: t.kcal, base: t.base, cut: t.cut, weekly: t.base * 7, start, end: addDays(start, 6), over, surplus, daysLeft, perDay, floor, makeUp: makesUp(doc, p) };
}

// The reminder for weekBalance(), or null when there's nothing to say. `when` is "today" or
// a day's name.
export function weekNote(w, when = "today") {
  const n = (v) => Math.round(v).toLocaleString("en-US");
  const span = w.daysLeft === 1 ? "tomorrow" : `for the next ${w.daysLeft} days`;
  const atFloor = w.perDay === w.floor ? ` (the lowest it goes; the rest stays over)` : "";
  if (w.over) {
    const head = `${n(w.over)} kcal over ${when}'s ${n(w.goal)} kcal goal.`;
    if (w.surplus <= 0) return `${head} This week is still ${n(-w.surplus)} kcal under its budget, so no need to cut back.`;
    const week = w.surplus !== w.over ? ` That's ${n(w.surplus)} kcal over for the week so far.` : "";
    if (!w.daysLeft) return `${head} That ends the week ${n(w.surplus)} kcal over its budget. Next week starts fresh on Monday.`;
    return w.makeUp
      ? `${head}${week} To make up for it, your goal drops to about ${n(w.perDay)} kcal ${span}${atFloor}.`
      : `${head}${week} To keep to ${n(w.base)} a day (${n(w.weekly)} kcal this week), aim for about ${n(w.perDay)} kcal ${span}${atFloor}.`;
  }
  if (w.makeUp && w.cut < 0) {
    return `🎯 ${when === "today" ? "Today's" : `${when}'s`} goal is ${n(w.goal)} kcal, ${n(-w.cut)} above your usual ${n(w.base)}, to make up for eating under earlier this week.`;
  }
  if (w.makeUp && w.cut > 0) {
    return `🎯 ${when === "today" ? "Today's" : `${when}'s`} goal is ${n(w.goal)} kcal, ${n(w.cut)} below your usual ${n(w.base)}, to make up for going over earlier this week${w.goal === w.floor ? " (the lowest it goes)" : ""}.`;
  }
  if (!w.makeUp && w.surplus > 0 && w.daysLeft) {
    return `This week is ${n(w.surplus)} kcal over its budget so far. To keep to ${n(w.base)} a day (${n(w.weekly)} kcal this week), aim for about ${n(w.perDay)} kcal ${w.daysLeft === 1 ? "today" : "a day for the rest of the week"}${atFloor}.`;
  }
  return null;
}

// ---------------------------------------------------------------- 🏋️ workout types
// What kind of exercise a workout was, for the calendars: each exercise is sorted by its name
// (and cardio by its speed), falling back to the workout's name ("Upper Body", "Legs").
// Listed in the order a day's icons are shown.
export const WORKOUT_TYPES = {
  upper: { emoji: "💪", name: "Upper body", icon: "upper" },
  glutes: { emoji: "🍑", name: "Glutes & legs", icon: "glutes" },
  core: { emoji: "🔥", name: "Abs & core", icon: "core" },
  run: { emoji: "🏃", name: "Run", icon: "run" },
  walk: { emoji: "🚶", name: "Walk / treadmill", icon: "walk" },
  bike: { emoji: "🚴", name: "Cycling", icon: "bike" },
  rowing: { emoji: "🚣", name: "Rowing", icon: "rowing" },
  swim: { emoji: "🏊", name: "Swim", icon: "swim" },
  yoga: { emoji: "🧘", name: "Yoga & stretching", icon: "yoga" },
  racket: { emoji: "🏸", name: "Badminton & racket sports", icon: "racket" },
  ball: { emoji: "🏀", name: "Ball games", icon: "ball" },
  climb: { emoji: "🧗", name: "Climbing", icon: "climb" },
  other: { emoji: "🏋️", name: "Other" },
};
const CARDIO_TYPES = [
  ["swim", /swim/],
  ["bike", /bike|cycl|spin|\bride\b/],
  ["rowing", /rower|rowing|erg\b/],
  ["run", /\brun|jog|sprint/],
  ["walk", /walk|treadmill|hike|stair|elliptical|cross.?trainer/],
];
// Strength first, so "Bicycle Crunch" is abs and "Walking Lunge" is glutes & legs.
const NAME_TYPES = [
  ["core", /\babs?\b|crunch|plank|twist|sit.?up|heel touch|sciss|hollow|v.?up|dead.?bug|mountain climb|oblique|\bcore\b|hanging leg|ab wheel/],
  ["glutes", /glute|hip thrust|hip abduct|bridge|donkey|kickback|thrust|abduct|fire hydrant|clam|side.?lying leg|frog pump|\blegs?\b|squat|lunge|calf|calves|deadlift|\brdl\b|step.?up|wall sit|adduct|hamstring|quad|good morning/],
  ["upper", /upper|bicep|tricep|curl|press|shoulder|chest|bench|\bfly|flye|pulldown|pull.?up|chin.?up|\brow\b|push.?up|\bdips?\b|\blats?\b|skull|raise|shrug|extension|delt|\barms?\b|\bback\b|push day|pull day/],
  ["climb", /boulder|climbing|rock climb/],
  ...CARDIO_TYPES,
  ["yoga", /yoga|pilates|stretch|mobility/],
  ["racket", /badminton|tennis|squash|pickleball|padel|ping.?pong/],
  ["ball", /football|soccer|basketball|volleyball|netball|frisbee|golf|futsal|rugby/],
];
const typeOfName = (name, list = NAME_TYPES) => {
  const n = String(name ?? "").toLowerCase();
  return list.find(([, re]) => re.test(n))?.[0] ?? null;
};
// One exercise of a workout (or a diary exercise row): its type key.
export function exerciseType(x, workoutName = "") {
  if (x.cardio) {
    const t = typeOfName(x.name, CARDIO_TYPES);
    if (t === "walk" && Number(x.cardio.kmh) >= 8) return "run"; // treadmill at running speed
    return t ?? "walk";
  }
  return typeOfName(x.name) ?? typeOfName(workoutName) ?? "other";
}
const typeOrder = (keys) => Object.keys(WORKOUT_TYPES).filter((k) => keys.has(k));
export const workoutTypes = (w) => typeOrder(new Set((w.items?.length ? w.items : [{ name: w.name }]).map((x) => exerciseType(x, w.name))));
// A person's day: their workouts, the diary's other exercise (e.g. a Strava run that isn't a
// workout) and every type of exercise done.
export function workoutDay(doc, p, d) {
  const workouts = (doc.workouts ?? []).filter((w) => w.person === p && w.date === d);
  const extra = (doc.exercises ?? []).filter((x) => x.person === p && x.date === d && !x.workoutId);
  const keys = new Set([...workouts.flatMap(workoutTypes), ...extra.map((x) => exerciseType(x))]);
  return { workouts, extra, types: typeOrder(keys) };
}
// One type's picture (drawn icons in /icons/workout/, an emoji for the rest), as HTML.
export const typeIcon = (k) => {
  const t = WORKOUT_TYPES[k];
  return t.icon ? `<img class="wo-ic" src="/icons/workout/${t.icon}.png?v=2" alt="${t.emoji}" title="${t.name}" />` : `<span class="wo-ic">${t.emoji}</span>`;
};
// The day's icons for a calendar cell.
export const typeEmojis = (types, max = 3) => types.slice(0, max).map(typeIcon).join("");
