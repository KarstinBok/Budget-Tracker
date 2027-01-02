// Calories, macros, weight and exercise API: GET/POST /api/fitness (see server/lib/shared-doc.mjs).
//
// One shared document, with a separate diary per person:
//  - profiles: body details and goals, which set the daily calorie and macro targets;
//  - foods: what was eaten, by day and meal (breakfast, lunch, snacks, dinner);
//  - weights: weigh-ins (one per person per day);
//  - exercises: workouts and the calories they burned;
//  - water: glasses and bottles drunk, against a daily goal (2,000 ml unless set);
//  - workouts: gym sessions, each exercise with its sets (reps × kg). A workout with minutes
//    also keeps a linked row in exercises (workoutId) so its calories count like other exercise.
// Food can be added on the page (by hand, from foods logged before, or from a description
// Claude works out via food-scan.mjs), or by Claude in the Claude app through the
// connector (mcp.mjs), e.g. from a photo of a meal.

import { randomUUID } from "node:crypto";
import { createDocHandler, fail, str } from "../lib/shared-doc.mjs";
import { hasModule, missingMessage } from "../lib/modules.mjs";

export const FITNESS_KEY = "fitness-v1";
export const MEALS = ["breakfast", "lunch", "snacks", "dinner"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ACTIVITY = ["sedentary", "light", "moderate", "active", "very"];
const MAX_FOODS = 40000;
const MAX_ROWS = 10000;

function defaultProfile() {
  return {
    sex: "", birthYear: null, heightCm: null, goalKg: null, weeklyKg: -0.5,
    activity: "light", kcalTarget: null, macros: { p: 30, c: 40, f: 30 },
    addExercise: true, // add exercise calories back to the day's goal
    overAlert: false, // push a reminder to this person's phones when they go over for the day
    makeUp: false, // even out the week (Mon-Sun): lower the rest of it after going over (never raised after eating under)
    waterMl: null, // daily water goal in ml (2,000 when not set)
    fiberG: null, // daily fibre goal in g (25 when not set)
    waterCups: [], // this person's own one-tap water buttons: [{ id, name, ml }]
  };
}

export function defaultDoc() {
  return {
    version: 0,
    schema: 1,
    updatedAt: Date.now(),
    people: ["Karstin", "Lilin"],
    profiles: { Karstin: defaultProfile(), Lilin: defaultProfile() },
    // { id, person, date, meal, name, amount, kcal, p, c, f, fiber?, sugar?, sodium?, grams?,
    //   per100? { kcal, p, c, f, … } (the benchmark per 100 g/ml it was worked out from, public/fitness/per100.js),
    //   pieceG? + pieceName? (what one piece weighs, for foods logged by the piece),
    //   ref? + refName? (where the numbers came from), ingredients?: [{ name, grams, kcal, p, c, f, url?, source? }],
    //   source, by, t }
    foods: [],
    // { id, person, date, kg, by, t }
    weights: [],
    // { id, person, date, name, minutes, kcal, note, by, t, edited?,
    //   source?: "strava", stravaId? (synced from Strava, server/lib/strava.mjs) }
    exercises: [],
    // Gym workouts: { id, person, date, name, minutes, kcal, hrAvg?, hrMax? (the whole workout's heart rate, from a watch), note,
    //   items: [{ name, note? (machine settings, e.g. seat 4), baseKg? (the machine's resistance unloaded), feel? (easy | medium | hard), comment? (notes, e.g. watch posture), sets,
    //   cardio? { minutes, km, kmh, incline, hrAvg, hrMax, kcal } (treadmill etc., instead of sets): [{ reps, kg }] }], by, t, editedBy?, editedAt? }
    workouts: [],
    // Who has connected Strava: { [person]: { athlete, name, t } } (tokens are kept elsewhere)
    strava: {},
    // Strava workouts deleted in the diary, so syncing doesn't bring them back
    stravaIgnored: [],
    // Toilet log: { id, person, date, time ("HH:MM"), type (Bristol stool scale 1-7), note, by, t }
    toilet: [],
    // Water drunk: { id, person, date, ml, by, t }; from a drink in the food diary also
    // { name, foodId } (removed with that food)
    water: [],
    // Saved foods and recipes, shared by everyone, to add to a diary in one tap:
    // { id, name, amount, kcal, p, c, f, …same as a food…, recipe?, by, t }
    library: [],
    // Favourites: foods a person logs often, shown first when adding food (a copy of the
    // food, so it stays when the log it came from is deleted): { id, person, ...food, by, t }
    favourites: [],
    // Foods taken off the 🕒 Logged recently list (shared): { key, by, t }, key being
    // "name|amount" in lower case without spaces, or "name|*" for the food in any amount. Only logs from
    // before t are hidden, so logging the food again brings it back.
    hiddenRecent: [],
    log: [],
  };
}

export function normalize(doc) {
  for (const p of doc.people) {
    doc.profiles[p] ??= defaultProfile();
    doc.profiles[p].waterCups ??= [];
  }
  doc.library ??= [];
  doc.toilet ??= [];
  doc.water ??= [];
  doc.favourites ??= [];
  doc.hiddenRecent ??= [];
  doc.workouts ??= [];
  doc.woDrafts ??= {};
  doc.strava ??= {};
  doc.stravaIgnored ??= [];
  return doc;
}

const MEAL_NAMES = { breakfast: "breakfast", lunch: "lunch", snacks: "snacks", dinner: "dinner" };

function prettyDate(iso) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

function person(doc, name) {
  const n = str(name, 30).toLowerCase();
  const match = doc.people.find((p) => p.toLowerCase() === n);
  if (!match) fail("Pick whose diary this is");
  return match;
}

function date(value) {
  const d = str(value, 10);
  if (!DATE_RE.test(d)) fail("Pick a date");
  return d;
}

// A number within [min, max], rounded to `dp` decimals; null when blank and allowed.
function num(value, { min = 0, max, dp = 0, label, optional = false }) {
  if ((value === "" || value === null || value === undefined) && optional) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) fail(`Check the ${label}`);
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

function readFood(body) {
  const name = str(body.name, 80);
  if (!name) fail("Give the food a name");
  const food = {
    name,
    amount: str(body.amount, 60),
    kcal: num(body.kcal, { max: 10000, label: "calories" }),
    p: num(body.p ?? 0, { max: 1000, dp: 1, label: "protein" }),
    c: num(body.c ?? 0, { max: 1000, dp: 1, label: "carbs" }),
    f: num(body.f ?? 0, { max: 1000, dp: 1, label: "fat" }),
    source: ["claude", "photo", "describe", "manual", "recent"].includes(body.source) ? body.source : "manual",
  };
  for (const [k, max] of [["fiber", 500], ["sugar", 1000], ["sodium", 50000]]) {
    const v = num(body[k], { max, dp: k === "sodium" ? 0 : 1, label: k, optional: true });
    if (v !== null) food[k] = v;
  }
  const note = str(body.note, 200);
  if (note) food.note = note;
  const grams = num(body.grams, { max: 10000, label: "weight", optional: true });
  if (grams) food.grams = grams;
  // What it's worked out from, per 100 g (or ml), so another weight can be logged exactly.
  if (body.per100 && grams) {
    food.per100 = {};
    for (const [k, max] of [["kcal", 2000], ["p", 200], ["c", 200], ["f", 200], ["fiber", 200], ["sugar", 200], ["sodium", 100000]]) {
      const v = num(body.per100[k], { max, dp: 2, label: `${k === "kcal" ? "calories" : k} per 100 g`, optional: !["kcal", "p", "c", "f"].includes(k) });
      if (v !== null) food.per100[k] = v;
    }
  }
  // Eaten by the piece (crackers in a pack): what one piece weighs, and the word for a piece.
  const pieceG = num(body.pieceG, { max: 5000, dp: 2, label: "piece weight", optional: true });
  if (pieceG && grams) {
    food.pieceG = pieceG;
    const pieceName = str(body.pieceName, 20).toLowerCase();
    if (pieceName && pieceName !== "piece") food.pieceName = pieceName;
  }
  // A drink: the ml that count toward the day's water too (logged as a linked water entry).
  const waterMl = num(body.waterMl, { max: 5000, label: "drink amount", optional: true });
  if (waterMl) food.waterMl = waterMl;
  const ref = link(body.ref);
  if (ref) Object.assign(food, { ref, refName: str(body.refName, 60) });
  if (Array.isArray(body.ingredients) && body.ingredients.length) {
    food.ingredients = body.ingredients.slice(0, 15).map((g) => ({
      name: str(g?.name, 60) || "Ingredient",
      grams: num(g?.grams ?? 0, { max: 10000, dp: 1, label: "ingredient weight" }),
      kcal: num(g?.kcal ?? 0, { max: 10000, label: "ingredient calories" }),
      p: num(g?.p ?? 0, { max: 1000, dp: 1, label: "ingredient protein" }),
      c: num(g?.c ?? 0, { max: 1000, dp: 1, label: "ingredient carbs" }),
      f: num(g?.f ?? 0, { max: 1000, dp: 1, label: "ingredient fat" }),
      ...(link(g?.url) ? { url: link(g.url) } : {}),
      ...(str(g?.source, 60) ? { source: str(g.source, 60) } : {}),
    }));
  }
  return food;
}

// A source link: plain https only.
function link(value) {
  try {
    const u = new URL(String(value ?? ""));
    return u.protocol === "https:" ? u.href.slice(0, 300) : "";
  } catch {
    return "";
  }
}

// Treadmill or other cardio: time, distance, speed, incline, heart rate and calories.
function readCardio(c, name) {
  if (!c || typeof c !== "object") return null;
  const label = (what) => `${what} for ${name || "the cardio"}`;
  const out = {
    minutes: num(c.minutes, { min: 0.1, max: 1440, dp: 1, label: label("minutes") }),
    km: num(c.km, { max: 500, dp: 2, label: label("distance"), optional: true }),
    kmh: num(c.kmh, { max: 50, dp: 1, label: label("speed"), optional: true }),
    incline: num(c.incline, { max: 40, dp: 1, label: label("incline"), optional: true }),
    hrAvg: num(c.hrAvg, { min: 30, max: 250, label: label("average heart rate"), optional: true }),
    hrMax: num(c.hrMax, { min: 30, max: 250, label: label("max heart rate"), optional: true }),
    kcal: num(c.kcal, { max: 10000, label: label("calories"), optional: true }),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== null));
}

// A workout's exercises: [{ name, note? (machine settings), sets: [{ reps, kg }] }]. Empty exercises and sets are dropped.
function readWorkoutItems(list) {
  const items = (Array.isArray(list) ? list : []).slice(0, 30).map((x) => {
    const name = str(x?.name, 60);
    const sets = (Array.isArray(x?.sets) ? x.sets : []).slice(0, 30)
      .filter((s) => s && (s.reps !== "" && s.reps != null || s.kg !== "" && s.kg != null))
      .map((s) => ({
        reps: num(s.reps ?? 0, { max: 1000, label: `reps for ${name || "an exercise"}` }),
        kg: num(s.kg, { max: 1000, dp: 2, label: `weight for ${name || "an exercise"}`, optional: true }),
      }));
    const cardio = readCardio(x?.cardio, name);
    if (!name && (sets.length || cardio)) fail("Name each exercise");
    const note = str(x?.note, 200); // machine settings
    const baseKg = num(x?.baseKg, { max: 500, dp: 2, label: `unloaded weight for ${name || "an exercise"}`, optional: true });
    const comment = str(x?.comment, 300); // notes, e.g. "watch posture next time"
    const feel = ["easy", "medium", "hard"].includes(x?.feel) ? x.feel : ""; // easy: go up next time, hard: go down
    return { name, ...(note ? { note } : {}), ...(baseKg !== null ? { baseKg } : {}), ...(feel ? { feel } : {}), ...(comment ? { comment } : {}), ...(cardio ? { cardio, sets: [] } : { sets }) };
  }).filter((x) => x.name);
  if (!items.length) fail("Add at least one exercise");
  return items;
}

function meal(value) {
  if (!MEALS.includes(value)) fail("Pick a meal");
  return value;
}

function readProfile(body, old) {
  const p = { ...old };
  if (body.sex !== undefined) p.sex = ["male", "female"].includes(body.sex) ? body.sex : "";
  if (body.birthYear !== undefined) p.birthYear = num(body.birthYear, { min: 1900, max: 2030, label: "birth year", optional: true });
  if (body.heightCm !== undefined) p.heightCm = num(body.heightCm, { min: 50, max: 250, dp: 1, label: "height", optional: true });
  if (body.goalKg !== undefined) p.goalKg = num(body.goalKg, { min: 20, max: 400, dp: 1, label: "goal weight", optional: true });
  if (body.weeklyKg !== undefined) p.weeklyKg = num(body.weeklyKg, { min: -1, max: 1, dp: 2, label: "weekly goal" });
  if (body.activity !== undefined) p.activity = ACTIVITY.includes(body.activity) ? body.activity : "light";
  if (body.addExercise !== undefined) p.addExercise = body.addExercise === true || body.addExercise === "on";
  if (body.makeUp !== undefined) p.makeUp = body.makeUp === true || body.makeUp === "on";
  if (body.overAlert !== undefined) p.overAlert = body.overAlert === true || body.overAlert === "on";
  if (body.waterMl !== undefined) p.waterMl = num(body.waterMl, { min: 250, max: 10000, label: "water goal", optional: true });
  if (body.fiberG !== undefined) p.fiberG = num(body.fiberG, { min: 5, max: 100, label: "fibre goal", optional: true });
  if (body.kcalTarget !== undefined) p.kcalTarget = num(body.kcalTarget, { min: 800, max: 6000, label: "calorie goal", optional: true });
  if (body.macros !== undefined) {
    const m = { p: num(body.macros?.p, { max: 100, label: "protein %" }), c: num(body.macros?.c, { max: 100, label: "carbs %" }), f: num(body.macros?.f, { max: 100, label: "fat %" }) };
    if (m.p + m.c + m.f !== 100) fail("Protein, carbs and fat should add up to 100%");
    p.macros = m;
  }
  return p;
}

export function applyOp(doc, body, by) {
  switch (body.op) {
    case "addFoods": {
      const who = person(doc, body.person);
      const d = date(body.date);
      const m = meal(body.meal);
      const list = (Array.isArray(body.foods) ? body.foods : []).slice(0, 30).map(readFood);
      if (!list.length) fail("Pick at least one food");
      if (doc.foods.length + list.length > MAX_FOODS) fail("The food diary is full");
      const t = Date.now();
      let ml = 0;
      for (const f of list) {
        const id = randomUUID();
        doc.foods.push({ id, person: who, date: d, meal: m, ...f, by, t });
        if (f.waterMl) {
          doc.water.push({ id: randomUUID(), person: who, date: d, ml: f.waterMl, name: f.name, foodId: id, by, t });
          ml += f.waterMl;
        }
      }
      const kcal = list.reduce((s, f) => s + f.kcal, 0);
      const what = list.length === 1 ? list[0].name : `${list.length} foods`;
      return `logged ${what} (${kcal} kcal${ml ? `, ${ml} ml toward water` : ""}) to ${who}'s ${MEAL_NAMES[m]} on ${prettyDate(d)}`;
    }

    case "updateFood": {
      const old = doc.foods.find((f) => f.id === body.id);
      if (!old) fail("This food was deleted by someone else", 409);
      // Changing the numbers without a new benchmark drops the old one.
      const same = ["kcal", "p", "c", "f", "grams"].every((k) => body[k] === undefined || Number(body[k]) === Number(old[k] ?? 0));
      const next = readFood({ per100: same ? old.per100 : undefined, grams: old.grams, pieceG: old.pieceG, pieceName: old.pieceName, ref: old.ref, refName: old.refName, ingredients: old.ingredients, waterMl: old.waterMl, ...body, source: old.source });
      for (const k of ["fiber", "sugar", "sodium", "note", "grams", "per100", "pieceG", "pieceName", "ref", "refName", "ingredients", "waterMl"]) delete old[k];
      Object.assign(old, next, { meal: body.meal ? meal(body.meal) : old.meal, editedBy: by, editedAt: Date.now() });
      // Keep a drink's water entry in step with it.
      const w = doc.water.find((x) => x.foodId === old.id);
      if (w && old.waterMl) Object.assign(w, { ml: old.waterMl, name: old.name });
      else if (w) doc.water = doc.water.filter((x) => x !== w);
      else if (old.waterMl) doc.water.push({ id: randomUUID(), person: old.person, date: old.date, ml: old.waterMl, name: old.name, foodId: old.id, by, t: Date.now() });
      return `edited ${old.name} (${old.kcal} kcal) in ${old.person}'s ${MEAL_NAMES[old.meal]}`;
    }

    case "deleteFood": {
      const f = doc.foods.find((x) => x.id === body.id);
      if (!f) return null;
      doc.foods = doc.foods.filter((x) => x !== f);
      doc.water = doc.water.filter((x) => x.foodId !== f.id);
      return `removed ${f.name} from ${f.person}'s ${MEAL_NAMES[f.meal]} on ${prettyDate(f.date)}`;
    }

    case "addWeight": {
      const who = person(doc, body.person);
      const d = date(body.date);
      const kg = num(body.kg, { min: 20, max: 400, dp: 1, label: "weight" });
      doc.weights = doc.weights.filter((w) => !(w.person === who && w.date === d));
      if (doc.weights.length >= MAX_ROWS) fail("Too many weigh-ins");
      doc.weights.push({ id: randomUUID(), person: who, date: d, kg, by, t: Date.now() });
      return `recorded ${who} at ${kg} kg on ${prettyDate(d)}`;
    }

    case "deleteWeight": {
      const w = doc.weights.find((x) => x.id === body.id);
      if (!w) return null;
      doc.weights = doc.weights.filter((x) => x !== w);
      return `removed ${w.person}'s ${w.kg} kg weigh-in on ${prettyDate(w.date)}`;
    }

    case "addExercise": {
      const who = person(doc, body.person);
      const name = str(body.name, 60);
      if (!name) fail("Name the exercise");
      if (doc.exercises.length >= MAX_ROWS) fail("Too many exercises");
      const x = {
        id: randomUUID(), person: who, date: date(body.date), name,
        minutes: num(body.minutes ?? 0, { max: 1440, label: "minutes" }),
        kcal: num(body.kcal, { max: 10000, label: "calories burned" }),
        note: str(body.note, 120), by, t: Date.now(),
      };
      doc.exercises.push(x);
      return `logged ${who}'s ${name} (${x.minutes} min, ${x.kcal} kcal) on ${prettyDate(x.date)}`;
    }

    case "updateExercise": {
      const x = doc.exercises.find((e) => e.id === body.id);
      if (!x) fail("This exercise was deleted by someone else", 409);
      const name = str(body.name, 60);
      if (!name) fail("Name the exercise");
      Object.assign(x, {
        name,
        minutes: num(body.minutes ?? 0, { max: 1440, label: "minutes" }),
        kcal: num(body.kcal, { max: 10000, label: "calories burned" }),
        note: str(body.note, 120),
        edited: true, // a Strava update won't change what was typed here
        editedBy: by, editedAt: Date.now(),
      });
      return `edited ${x.person}'s ${name} (${x.minutes} min, ${x.kcal} kcal) on ${prettyDate(x.date)}`;
    }

    case "deleteExercise": {
      const x = doc.exercises.find((e) => e.id === body.id);
      if (!x) return null;
      doc.exercises = doc.exercises.filter((e) => e !== x);
      const w = x.workoutId && doc.workouts.find((e) => e.id === x.workoutId);
      if (w) Object.assign(w, { minutes: null, kcal: null }); // keeps the sets, drops the calories
      if (x.stravaId) doc.stravaIgnored = [...doc.stravaIgnored, x.stravaId].slice(-500);
      return `removed ${x.person}'s ${x.name} on ${prettyDate(x.date)}`;
    }

    case "saveWorkout": {
      const items = readWorkoutItems(body.items);
      const old = body.id ? doc.workouts.find((w) => w.id === body.id) : null;
      if (body.id && !old) fail("This workout was deleted by someone else", 409);
      const who = old ? old.person : person(doc, body.person);
      const minutes = num(body.minutes, { max: 1440, label: "minutes", optional: true });
      const kcal = num(body.kcal, { max: 10000, label: "calories burned", optional: true });
      const w = {
        date: date(body.date), name: str(body.name, 60), minutes, kcal: minutes ? kcal ?? 0 : null,
        note: str(body.note, 200), items, circuit: !!body.circuit,
        hrAvg: num(body.hrAvg, { min: 30, max: 250, label: "average heart rate", optional: true }),
        hrMax: num(body.hrMax, { min: 30, max: 250, label: "max heart rate", optional: true }),
      };
      if (w.hrAvg === null) delete w.hrAvg;
      if (w.hrMax === null) delete w.hrMax;
      if (old) { delete old.hrAvg; delete old.hrMax; }
      if (old) Object.assign(old, w, { editedBy: by, editedAt: Date.now() });
      else {
        if (doc.workouts.length >= MAX_ROWS) fail("Too many workouts");
        doc.workouts.push({ id: randomUUID(), person: who, ...w, by, t: Date.now() });
      }
      const saved = old ?? doc.workouts.at(-1);
      // Its calories, as a linked exercise row (only when the minutes are known).
      doc.exercises = doc.exercises.filter((x) => x.workoutId !== saved.id);
      if (saved.minutes) {
        doc.exercises.push({
          id: randomUUID(), person: who, date: saved.date, name: saved.name || "Gym workout",
          minutes: saved.minutes, kcal: saved.kcal, note: "🏋️ from Workouts", workoutId: saved.id, by, t: Date.now(),
        });
      }
      const what = saved.name || `${items.length} exercise${items.length === 1 ? "" : "s"}`;
      return `${old ? "edited" : "logged"} ${who}'s workout (${what}) on ${prettyDate(saved.date)}`;
    }

    // The workout in progress, synced between devices: { [person]: { draft (or null once
    // saved or discarded), t (when it was changed on the device), by } }. The newer one wins.
    // Returns null: no log line or 🔔 for it.
    case "saveWorkoutDraft": {
      const who = person(doc, body.person);
      const t = Number(body.t);
      if (!Number.isFinite(t) || t <= 0) fail("Bad draft time");
      const draft = body.draft && typeof body.draft === "object" && !Array.isArray(body.draft) ? body.draft : null;
      if (draft && JSON.stringify(draft).length > 60000) fail("The workout in progress is too big to sync");
      if ((doc.woDrafts[who]?.t ?? 0) > t) return null; // a newer one is already here
      doc.woDrafts[who] = { draft, t, by };
      return null;
    }

    case "deleteWorkout": {
      const w = doc.workouts.find((x) => x.id === body.id);
      if (!w) return null;
      doc.workouts = doc.workouts.filter((x) => x !== w);
      doc.exercises = doc.exercises.filter((x) => x.workoutId !== w.id);
      return `removed ${w.person}'s workout on ${prettyDate(w.date)}`;
    }

    case "addBowel": {
      const who = person(doc, body.person);
      const d = date(body.date);
      const time = str(body.time, 5);
      if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail("Pick a time");
      const type = num(body.type, { min: 1, max: 7, label: "type" });
      if (doc.toilet.length >= MAX_ROWS * 2) fail("The toilet log is full");
      doc.toilet.push({ id: randomUUID(), person: who, date: d, time, type, note: str(body.note, 120), by, t: Date.now() });
      return `logged a toilet visit for ${who} on ${prettyDate(d)}`;
    }

    case "deleteBowel": {
      const x = doc.toilet.find((e) => e.id === body.id);
      if (!x) return null;
      doc.toilet = doc.toilet.filter((e) => e !== x);
      return `removed ${x.person}'s toilet entry on ${prettyDate(x.date)}`;
    }

    case "addWater": {
      const who = person(doc, body.person);
      const d = date(body.date);
      const ml = num(body.ml, { min: 1, max: 5000, label: "amount of water" });
      if (doc.water.length >= MAX_ROWS * 5) fail("The water log is full");
      doc.water.push({ id: randomUUID(), person: who, date: d, ml, by, t: Date.now() });
      return `logged ${ml} ml of water for ${who} on ${prettyDate(d)}`;
    }

    case "deleteWater": {
      const x = doc.water.find((e) => e.id === body.id);
      if (!x) return null;
      doc.water = doc.water.filter((e) => e !== x);
      // A drink's water: the drink stays in the food diary but no longer counts as water.
      const drink = x.foodId && doc.foods.find((f) => f.id === x.foodId);
      if (drink) delete drink.waterMl;
      return `removed ${x.ml} ml of water from ${x.person}'s ${prettyDate(x.date)}`;
    }

    case "addWaterCup": {
      const who = person(doc, body.person);
      const ml = num(body.ml, { min: 1, max: 5000, label: "amount of water" });
      const name = str(body.name, 24) || `${ml} ml`;
      const cups = (doc.profiles[who].waterCups ??= []);
      if (cups.length >= 12) fail("Too many water buttons; remove one first");
      cups.push({ id: randomUUID(), name, ml });
      return `added a ${name} (${ml} ml) water button for ${who}`;
    }

    case "removeWaterCup": {
      const who = person(doc, body.person);
      const cups = doc.profiles[who].waterCups ?? [];
      const x = cups.find((c) => c.id === body.id);
      if (!x) return null;
      doc.profiles[who].waterCups = cups.filter((c) => c !== x);
      return `removed the ${x.name} water button for ${who}`;
    }

    case "addFavourite": {
      const who = person(doc, body.person);
      const food = readFood({ ...(body.food ?? {}), source: "recent" });
      delete food.source;
      const key = (f) => `${f.name.toLowerCase()}|${(f.amount ?? "").toLowerCase()}`;
      if (doc.favourites.some((f) => f.person === who && key(f) === key(food))) return null;
      if (doc.favourites.filter((f) => f.person === who).length >= 200) fail("Too many favourites");
      doc.favourites.push({ id: randomUUID(), person: who, ...food, by, t: Date.now() });
      return `added ${food.name} to ${who}'s favourites`;
    }

    case "removeFavourite": {
      const f = doc.favourites.find((x) => x.id === body.id);
      if (!f) return null;
      doc.favourites = doc.favourites.filter((x) => x !== f);
      return `removed ${f.name} from ${f.person}'s favourites`;
    }

    case "hideRecent": {
      const name = str(body.name, 200).trim();
      if (!name) fail("Name the food");
      const norm = (s) => s.toLowerCase().replace(/\s+/g, "");
      const key = `${norm(name)}|${norm(str(body.amount ?? "", 200))}`;
      doc.hiddenRecent = doc.hiddenRecent.filter((h) => h.key !== key).slice(-499);
      doc.hiddenRecent.push({ key, by, t: Date.now() });
      return `removed ${name} from recent foods`;
    }

    case "saveLibraryFood": {
      const food = readFood({ ...body, source: "manual" });
      delete food.source;
      const recipe = str(body.recipe, 1500);
      if (recipe) food.recipe = recipe;
      const old = body.id && doc.library.find((x) => x.id === body.id);
      if (old) {
        for (const k of Object.keys(old)) if (!["id", "by", "t"].includes(k)) delete old[k];
        Object.assign(old, food, { editedBy: by, editedAt: Date.now() });
        return `updated ${food.name} in saved foods`;
      }
      if (doc.library.length >= 1000) fail("Too many saved foods");
      doc.library.push({ id: randomUUID(), ...food, by, t: Date.now() });
      return `saved ${food.name} (${food.kcal} kcal) to saved foods`;
    }

    case "deleteLibraryFood": {
      const x = doc.library.find((f) => f.id === body.id);
      if (!x) return null;
      doc.library = doc.library.filter((f) => f !== x);
      return `removed ${x.name} from saved foods`;
    }

    case "saveProfile": {
      const who = person(doc, body.person);
      doc.profiles[who] = readProfile(body, doc.profiles[who] ?? defaultProfile());
      return `updated ${who}'s goals`;
    }

    default:
      fail("Unknown operation");
  }
}

// The food, workouts and toilet modules share this document, so a workout's calories reach the
// diary. Each operation needs its own module; the rest (weight, goals) come with any of them.
const OP_MODULE = {
  ...Object.fromEntries(["addFoods", "updateFood", "deleteFood", "addExercise", "updateExercise", "deleteExercise", "addWater", "deleteWater",
    "addWaterCup", "removeWaterCup", "addFavourite", "removeFavourite", "hideRecent", "saveLibraryFood", "deleteLibraryFood"].map((op) => [op, "food"])),
  saveWorkout: "workouts", saveWorkoutDraft: "workouts", deleteWorkout: "workouts",
  addBowel: "toilet", deleteBowel: "toilet",
};

export default createDocHandler({
  key: FITNESS_KEY,
  defaultDoc,
  normalize,
  applyOp(doc, body, by) {
    const need = Object.hasOwn(OP_MODULE, body.op) ? OP_MODULE[body.op] : null;
    if (!hasModule(need)) fail(missingMessage(need), 403);
    return applyOp(doc, body, by);
  },
  busyMessage: "The diary is busy, please try again.",
  quietOps: ["saveWorkoutDraft"],
});

export const config = { module: ["food", "workouts", "toilet"], path: "/api/fitness" };
