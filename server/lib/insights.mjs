// ✨ Daily insights: a few plain-language observations per person about the day before,
// worked out from the everyday expenses (daily-v1) and food & fitness (fitness-v1) docs.
// Shown on the home page (public/insights.js).
//
// The insights are a snapshot that changes once a day at 7 AM Singapore time: the
// scheduled function insights-daily.mjs builds it then, and /api/insights builds it on the
// spot if the stored one is from before the latest 7 AM (e.g. the very first time).
//
// Each insight: { id, area: "spend" | "food" | "weight" | "water" | "exercise",
//   tone: "bad" | "warn" | "info" | "good", icon, title, text, href }

import { liveStore } from "./shared-doc.mjs";
import { hasModule } from "./modules.mjs";
import { dayTargets, exerciseAddsBack, spendingItems, weighInsOf } from "../../public/calc.js";

export const INSIGHTS_KEY = "insights-v1";
const SG_OFFSET_MS = 8 * 3600000; // Asia/Singapore is UTC+8 all year
export const REFRESH_HOUR = 7;

const DAY_MS = 86400000;
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
const n0 = (v) => Math.round(v).toLocaleString("en-US");
const kg1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
const money = (c) => `S$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const moneyRound = (c) => `S$${Math.round(c / 100).toLocaleString("en-US")}`;
const weekday = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
const TONE_ORDER = { bad: 0, warn: 1, info: 2, good: 3 };

// The day the current snapshot is about. Until 7 AM Singapore time the previous snapshot
// still stands, so at 06:59 on the 10th the insights are still about the 8th.
//   asOf: the Singapore date the snapshot belongs to   day: the day it describes (asOf - 1)
export function insightDay(now = Date.now()) {
  const sg = new Date(now + SG_OFFSET_MS);
  const today = sg.toISOString().slice(0, 10);
  const asOf = sg.getUTCHours() >= REFRESH_HOUR ? today : addDays(today, -1);
  return { asOf, day: addDays(asOf, -1) };
}

// When the snapshot for `asOf` was due: 7 AM Singapore time that day, as epoch ms.
export const refreshAt = (asOf) => Date.parse(`${asOf}T00:00:00Z`) - SG_OFFSET_MS + REFRESH_HOUR * 3600000;

// ---------------------------------------------------------------- spending

// What a person spent on a day: their own expenses plus their share of shared ones (cents),
// and the same split by category.
function spentOn(items, p, d) {
  let total = 0;
  const byCat = {};
  for (const i of items) {
    if (i.date !== d) continue;
    const a = i.kind === "personal" ? (i.owner === p ? i.a : 0) : i.a * (i.shares?.[p] ?? 0);
    if (!a) continue;
    total += a;
    byCat[i.cat] = (byCat[i.cat] ?? 0) + a;
  }
  return { total, byCat };
}

function spendInsights(daily, p, day) {
  const out = [];
  const items = spendingItems(daily);
  if (!items.some((i) => i.kind === "shared" || i.owner === p)) return out; // never tracked spending
  const catName = (id) => {
    const c = daily.categories?.find((x) => x.id === id);
    return c ? `${c.emoji ?? ""} ${c.name}`.trim() : id;
  };

  // Yesterday against the usual day: the average over the 28 days before it.
  const y = spentOn(items, p, day);
  let past = 0;
  for (let i = 1; i <= 28; i++) past += spentOn(items, p, addDays(day, -i)).total;
  const avg = past / 28;
  const top = Object.entries(y.byCat).sort((a, b) => b[1] - a[1])[0];
  const topText = top && Object.keys(y.byCat).length > 1 ? ` Most of it went on ${catName(top[0])} (${money(top[1])}).` : top ? ` All of it on ${catName(top[0])}.` : "";
  if (y.total === 0) {
    out.push({ id: "spend-day", area: "spend", tone: "good", icon: "🌱", title: "A no-spend day", text: `You didn't spend anything yesterday.${avg ? ` You usually spend about ${money(avg)} a day.` : ""}`, href: "/daily/" });
  } else if (avg && y.total > avg * 1.5 && y.total - avg > 2000) {
    const times = y.total / avg;
    out.push({ id: "spend-day", area: "spend", tone: times >= 3 ? "bad" : "warn", icon: "💸", title: "You spent a lot yesterday",
      text: `${money(y.total)} yesterday, ${times >= 2 ? `${times.toFixed(1)}×` : `${money(y.total - avg)} more than`} your usual ${money(avg)} a day.${topText}`, href: "/daily/" });
  } else if (avg && y.total < avg * 0.75) {
    out.push({ id: "spend-day", area: "spend", tone: "good", icon: "👛", title: "A light spending day", text: `${money(y.total)} yesterday, under your usual ${money(avg)} a day.${topText}`, href: "/daily/" });
  } else {
    out.push({ id: "spend-day", area: "spend", tone: "info", icon: "💸", title: "Spending as usual", text: `${money(y.total)} yesterday${avg ? `, close to your usual ${money(avg)} a day` : ""}.${topText}`, href: "/daily/" });
  }

  // This month so far against last month by the same date (from the 5th, once it means something).
  const dom = Number(day.slice(8));
  if (dom >= 5) {
    const month = day.slice(0, 7);
    const [yr, mo] = month.split("-").map(Number);
    const prev = new Date(Date.UTC(yr, mo - 2, 1)).toISOString().slice(0, 7);
    const prevLen = new Date(Date.UTC(yr, mo - 1, 0)).getUTCDate();
    let now = 0, then = 0, prevAll = 0;
    for (let d = 1; d <= 31; d++) {
      const dd = String(d).padStart(2, "0");
      if (d <= dom) now += spentOn(items, p, `${month}-${dd}`).total;
      if (d <= prevLen) {
        const v = spentOn(items, p, `${prev}-${dd}`).total;
        prevAll += v;
        if (d <= Math.min(dom, prevLen)) then += v;
      }
    }
    const prevName = new Date(Date.UTC(yr, mo - 2, 1)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
    if (then > 0 && now > then * 1.2 && now - then > 5000) {
      out.push({ id: "spend-month", area: "spend", tone: "warn", icon: "📈", title: "Ahead of last month's pace",
        text: `${moneyRound(now)} so far this month, ${moneyRound(now - then)} more than by the same date in ${prevName}. At this rate the month ends around ${moneyRound((now / dom) * new Date(Date.UTC(yr, mo, 0)).getUTCDate())}${prevAll ? ` (${prevName}: ${moneyRound(prevAll)})` : ""}.`, href: "/daily/" });
    } else if (then > 0 && now < then * 0.85 && then - now > 5000) {
      out.push({ id: "spend-month", area: "spend", tone: "good", icon: "📉", title: "Spending less than last month",
        text: `${moneyRound(now)} so far this month, ${moneyRound(then - now)} less than by the same date in ${prevName}.`, href: "/daily/" });
    }
  }
  return out;
}

// ---------------------------------------------------------------- food, weight, water, exercise

const sumWhere = (list, p, d, k) => list.reduce((s, x) => s + (x.person === p && x.date === d ? Number(x[k]) || 0 : 0), 0);

// A day's calories against the goal (exercise added back when the person does that).
function kcalDay(fit, p, d) {
  const eaten = sumWhere(fit.foods, p, d, "kcal");
  const burned = sumWhere(fit.exercises, p, d, "kcal");
  const t = dayTargets(fit, p, d);
  const goal = t.kcal + (exerciseAddsBack(fit, p) ? burned : 0);
  return { eaten, burned, goal, over: eaten - goal, t };
}

function fitnessInsights(fit, p, day, asOf) {
  const out = [];
  const logsFood = fit.foods.some((f) => f.person === p && f.date >= addDays(day, -14) && f.date <= day);
  const y = kcalDay(fit, p, day);

  // Calories yesterday.
  if (y.eaten === 0) {
    if (logsFood) out.push({ id: "kcal-day", area: "food", tone: "info", icon: "📝", title: "No food logged yesterday", text: `Nothing in the food diary for ${weekday(day)}. Add it if you can, so your week's numbers stay right.`, href: "/fitness/#diary" });
  } else if (y.over > 0) {
    out.push({ id: "kcal-day", area: "food", tone: y.over > y.goal * 0.1 ? "bad" : "warn", icon: "🍔", title: "Over your calorie goal",
      text: `${n0(y.eaten)} kcal yesterday, ${n0(y.over)} over your ${n0(y.goal)} kcal goal.${y.over > y.goal * 0.1 ? " Aim a little lower today to even out the week." : ""}`, href: "/fitness/#diary" });
  } else {
    // How many days in a row within the goal, ending yesterday.
    let streak = 0;
    for (let d = day; streak < 60; d = addDays(d, -1)) {
      const k = kcalDay(fit, p, d);
      if (!k.eaten || k.over > 0) break;
      streak++;
    }
    out.push({ id: "kcal-day", area: "food", tone: "good", icon: streak >= 3 ? "🔥" : "✅", title: streak >= 3 ? `${streak} days in a row within your goal` : "Within your calorie goal",
      text: `${n0(y.eaten)} of ${n0(y.goal)} kcal yesterday, ${n0(-y.over)} to spare.`, href: "/fitness/#diary" });
  }

  // Protein, when most of the day was logged.
  const protein = sumWhere(fit.foods, p, day, "p");
  if (y.eaten >= y.goal * 0.6 && y.t.p && protein < y.t.p * 0.7) {
    out.push({ id: "protein", area: "food", tone: "info", icon: "🥚", title: "Low on protein", text: `${n0(protein)} g of protein yesterday, under your ${n0(y.t.p)} g goal. Eggs, tofu, chicken or Greek yogurt help.`, href: "/fitness/#diary" });
  }

  // Weight: the latest weigh-in (yesterday or this morning) against the one before, and why.
  const ins = weighInsOf(fit, p).filter((w) => w.date <= asOf);
  const last = ins.at(-1);
  const prev = last && [...ins].reverse().find((w) => w.date < last.date && daysBetween(w.date, last.date) <= 14);
  if (last && prev && last.date >= day) {
    const diff = last.kg - prev.kg;
    // Calories on the days between the two weigh-ins, which the newer one reflects.
    let n = 0, overSum = 0, sodium = 0;
    for (let d = prev.date; d < last.date; d = addDays(d, 1)) {
      const k = kcalDay(fit, p, d);
      if (!k.eaten) continue;
      n++;
      overSum += k.over;
    }
    sodium = sumWhere(fit.foods, p, addDays(last.date, -1), "sodium");
    const avgOver = n ? overSum / n : 0;
    const since = daysBetween(prev.date, last.date) === 1 ? "since the day before" : `since ${weekday(prev.date)}`;
    const span = n === 1 ? "that day" : `those ${n} days`;
    if (Math.abs(diff) >= 0.2) {
      const head = `${kg1(prev.kg)} → ${kg1(last.kg)} kg ${since}.`;
      if (diff > 0 && n && avgOver > 100) {
        out.push({ id: "weight", area: "weight", tone: "bad", icon: "⚖️", title: `Weight up ${kg1(diff)} kg`, text: `${head} Calories were ${n0(avgOver)} kcal a day over your goal on ${span}, which is likely why.`, href: "/fitness/#progress" });
      } else if (diff > 0) {
        const salt = sodium > 2300 ? ` Yesterday's food had ${n0(sodium)} mg of sodium, and salt makes the body hold water.` : " A salty or late meal can do that.";
        out.push({ id: "weight", area: "weight", tone: "info", icon: "⚖️", title: `Weight up ${kg1(diff)} kg`, text: `${head}${n ? " Calories were on target, so this is most likely water, not fat." : ""}${salt}`, href: "/fitness/#progress" });
      } else {
        out.push({ id: "weight", area: "weight", tone: "good", icon: "📉", title: `Weight down ${kg1(-diff)} kg`, text: `${head}${n && avgOver < 0 ? ` Calories averaged ${n0(-avgOver)} kcal a day under your goal on ${span}. Keep it up!` : ""}`, href: "/fitness/#progress" });
      }
    } else if (y.eaten) {
      out.push({ id: "weight", area: "weight", tone: "info", icon: "⚖️", title: "Weight steady", text: `${kg1(last.kg)} kg, within 0.2 kg of ${weekday(prev.date)}.`, href: "/fitness/#progress" });
    }
  }

  // Water, for anyone who logs it.
  const logsWater = (fit.water ?? []).some((w) => w.person === p && w.date >= addDays(day, -14) && w.date <= day);
  if (logsWater) {
    const goal = fit.profiles?.[p]?.waterMl || 2000;
    const ml = sumWhere(fit.water, p, day, "ml");
    if (ml >= goal) out.push({ id: "water", area: "water", tone: "good", icon: "💧", title: "Water goal reached", text: `${n0(ml)} ml yesterday, goal ${n0(goal)} ml.`, href: "/fitness/#diary" });
    else if (ml < goal * 0.6) out.push({ id: "water", area: "water", tone: "warn", icon: "💧", title: "Not enough water", text: ml ? `Only ${n0(ml)} of ${n0(goal)} ml yesterday. Keep a bottle nearby today.` : `No water logged yesterday (goal ${n0(goal)} ml).`, href: "/fitness/#diary" });
    else out.push({ id: "water", area: "water", tone: "info", icon: "💧", title: "Almost enough water", text: `${n0(ml)} of ${n0(goal)} ml yesterday, ${n0(goal - ml)} ml short.`, href: "/fitness/#diary" });
  }

  // Exercise yesterday.
  const moves = fit.exercises.filter((x) => x.person === p && x.date === day);
  if (moves.length) {
    const names = [...new Set(moves.map((x) => x.name).filter(Boolean))].slice(0, 3).join(", ");
    out.push({ id: "exercise", area: "exercise", tone: "good", icon: "🏃", title: "You moved yesterday", text: `${names || "Exercise"}: ${n0(y.burned)} kcal burned${exerciseAddsBack(fit, p) ? ", added back to your goal" : ""}.`, href: "/fitness/" });
  }
  return out;
}

// ---------------------------------------------------------------- building and storing

// The snapshot for `now`: { asOf, day, generatedAt, refreshedAt, people: { name: [insight] } }.
export function buildInsights({ daily, fit, now = Date.now() }) {
  const { asOf, day } = insightDay(now);
  const people = [...new Set([...(fit?.people ?? []), ...(daily?.people ?? [])])];
  const result = {};
  for (const p of people) {
    const list = [...(daily ? spendInsights(daily, p, day) : []), ...(fit ? fitnessInsights(fit, p, day, asOf) : [])];
    result[p] = list.filter((x) => hasModule(x.area === "spend" ? "expenses" : x.area === "exercise" ? ["food", "workouts"] : "food")).map((x, i) => ({ ...x, i })).sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone] || a.i - b.i).map(({ i, ...x }) => x);
  }
  return { asOf, day, generatedAt: now, refreshedAt: refreshAt(asOf), people: result };
}

// Builds today's snapshot from the stored docs and saves it.
export async function refreshInsights(now = Date.now()) {
  const store = liveStore();
  const [daily, fit] = await Promise.all([store.get("daily-v1", { type: "json" }), store.get("fitness-v1", { type: "json" })]);
  const snap = buildInsights({ daily, fit, now });
  await store.setJSON(INSIGHTS_KEY, snap);
  return snap;
}

// The current snapshot: the stored one if it's from the latest 7 AM, else a fresh one.
export async function currentInsights(now = Date.now()) {
  const stored = await liveStore().get(INSIGHTS_KEY, { type: "json" });
  if (stored && stored.asOf === insightDay(now).asOf) return stored;
  return refreshInsights(now);
}
