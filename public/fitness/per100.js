// Foods by weight: every food's benchmark is its nutrition per 100 g (or 100 ml for a drink),
// so any amount can be worked out from it and one food is listed once, however much of it was
// eaten each time. Used by the page (fitness.js) and the Claude connector (server/functions/mcp.mjs).
//
// A food keeps the benchmark it was logged from in per100: { kcal, p, c, f, fiber?, sugar?, sodium? },
// so rounding a small portion (3 g = 2 kcal) never changes it. Older foods have none: theirs is
// worked out from their weight and totals.

const NUTRIENTS = ["kcal", "p", "c", "f", "fiber", "sugar", "sodium"];
const round = (v, dp) => Math.round(v * 10 ** dp) / 10 ** dp;
const squash = (s) => (s ?? "").toLowerCase().replace(/\s+/g, "");

// The food's name without how much of it there was: "Apple 90 g", "Apple (90g)" and "Apple - half" are "Apple".
export function cleanName(name) {
  const full = (name ?? "").trim();
  const short = full
    .replace(/\s*\(\s*~?\d+(\.\d+)?\s*(g|grams?|ml)\s*\)/gi, "")
    .replace(/^~?\d+(\.\d+)?\s*(g|grams?|ml)\s+(of\s+)?/i, "")
    .replace(/[\s,–-]+~?\d+(\.\d+)?\s*(g|grams?|ml)$/i, "")
    .replace(/\s*(\s[-–]\s*half|\(half\))$/i, "")
    .trim();
  return short || full;
}
export const nameKey = (f) => squash(cleanName(f.name));

// A food's weight, from its own field or an amount that is just a weight ("90 g", "1 pack (31 g)").
// { size, unit: "g" | "ml" } or null when it isn't known.
export function weightOf(f) {
  if (f.grams > 0) return { size: f.grams, unit: f.waterMl === f.grams ? "ml" : "g" };
  const m = /^(?:1 [a-z ]+\()?~?(\d+(?:\.\d+)?)\s*(g|grams?|ml)\)?$/i.exec((f.amount ?? "").trim());
  if (m && Number(m[1]) > 0) return { size: Number(m[1]), unit: m[2].toLowerCase() === "ml" ? "ml" : "g" };
  return f.waterMl > 0 ? { size: f.waterMl, unit: "ml" } : null;
}

// Nutrition per 100 g of a portion weighing `size`.
export function toPer100(f, size) {
  const out = {};
  for (const k of NUTRIENTS) if (k in { kcal: 1, p: 1, c: 1, f: 1 } || f[k] != null) out[k] = round(((Number(f[k]) || 0) / size) * 100, k === "sodium" ? 0 : 2);
  return out;
}
export function per100Of(f) {
  if (f.per100) return f.per100;
  const w = weightOf(f);
  return w && toPer100(f, w.size);
}

// Nutrition of `size` g from a benchmark, rounded as the diary keeps it.
export function fromPer100(per100, size) {
  return Object.fromEntries(NUTRIENTS.filter((k) => per100[k] != null)
    .map((k) => [k, round((per100[k] * size) / 100, k === "kcal" || k === "sodium" ? 0 : 1)]));
}

export const scaleIngredients = (list, x) => list.map((i) => ({
  ...i, grams: round(i.grams * x, 1), kcal: round(i.kcal * x, 0), p: round(i.p * x, 1), c: round(i.c * x, 1), f: round(i.f * x, 1),
}));

// `size` g (or ml) of a food whose weight is known, ready to log.
export function portionOf(food, size) {
  const x = size / weightOf(food).size;
  const per100 = per100Of(food);
  return {
    name: cleanName(food.name), amount: Math.abs(x - 1) < 1e-9 ? food.amount ?? "" : "",
    ...fromPer100(per100, size), grams: round(size, 0) || 1, per100,
    ...(food.waterMl ? { waterMl: round(food.waterMl * x, 0) } : {}),
    ...(food.ref ? { ref: food.ref, refName: food.refName } : {}),
    ...(food.ingredients?.length ? { ingredients: scaleIngredients(food.ingredients, x) } : {}),
  };
}

// Logged foods, one per food whatever the amounts, newest first. Each is the newest log with a
// known weight (its benchmark), or the newest log when none has one.
export function uniqueFoods(foods) {
  const byName = new Map();
  for (const f of [...foods].sort((a, b) => b.t - a.t)) {
    const key = nameKey(f);
    const have = byName.get(key);
    if (!have || (!weightOf(have) && weightOf(f))) byName.set(key, f);
  }
  return [...byName.values()];
}
