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

// Foods eaten by the piece (crackers in a pack, dumplings, nuggets): what one piece weighs, so
// they can be logged by the piece as well as by weight. A food keeps it in pieceG (and the word
// for a piece in pieceName); older foods have it worked out from their amount, e.g. "1 pack
// (7 pieces)" weighing 31 g is 4.43 g a piece.
const PIECE_RE = /(\d+(?:\.\d+)?)\s*(pieces?|pcs?|crackers?|biscuits?|cookies?|sticks?|slices?|balls?|dumplings?|nuggets?|sheets?|bars?|squares?|wafers?|chips?|sweets?|candies|candy|gummies|gummy|tablets?|cubes?|rolls?|buns?|eggs?|wings?|skewers?|sushi)\b/i;
const SINGULAR = { candies: "candy", gummies: "gummy", sushi: "sushi", pcs: "piece", pc: "piece" };
export const pieceWord = (w = "piece", n = 1) => (n === 1 ? w : w === "sushi" ? w : w === "candy" ? "candies" : w === "gummy" ? "gummies" : /(ch|sh|x|s)$/.test(w) ? `${w}es` : `${w}s`);

// The pieces a logged portion was, from its amount: "1 pack (7 pieces)" is { n: 7, word: "piece" }.
export function piecesIn(f) {
  const m = PIECE_RE.exec(f.amount ?? "");
  if (!m || !(Number(m[1]) > 0)) return null;
  const w = m[2].toLowerCase();
  return { n: Number(m[1]), word: /^pcs?$/.test(w) ? "piece" : (SINGULAR[w] ?? w.replace(/(?<=(ch|sh|x))es$|s$/, "")) };
}
// { g, word } for one piece, or null when it isn't known.
export function pieceOf(f) {
  if (f.pieceG > 0) return { g: f.pieceG, word: f.pieceName || "piece" };
  const w = weightOf(f);
  const p = piecesIn(f);
  return w && w.unit === "g" && p ? { g: round(w.size / p.n, 2), word: p.word } : null;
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

// `size` g (or ml) of a food whose weight is known, ready to log. With `pieces`, the portion is
// that many pieces of `piece` ({ g, word }, from pieceOf), and size is their weight.
export function portionOf(food, size, { pieces, piece = pieceOf(food) } = {}) {
  const x = size / weightOf(food).size;
  const per100 = per100Of(food);
  const amount = pieces ? `${round(pieces, 2)} ${pieceWord(piece.word, pieces)}` : Math.abs(x - 1) < 1e-9 ? food.amount ?? "" : "";
  return {
    name: cleanName(food.name), amount,
    ...fromPer100(per100, size), grams: round(size, 0) || 1, per100,
    ...(piece ? { pieceG: piece.g, ...(piece.word !== "piece" ? { pieceName: piece.word } : {}) } : {}),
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
