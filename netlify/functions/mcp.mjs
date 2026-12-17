// Connector for the Claude app: an MCP server (Streamable HTTP, stateless JSON responses)
// at /mcp/<FITNESS_MCP_KEY>. Added to Claude as a custom connector, it lets Claude read
// the food & fitness diary and log to it, e.g. after you send it a photo of a meal:
// Claude works out the ingredients and their weights, looks them up (USDA FoodData
// Central, Open Food Facts, the web) and logs the result here, where the app shows it.
//
// The secret in the URL is the only key, so it's off until FITNESS_MCP_KEY is set on
// Netlify, and the URL should be kept private like a password.

import { timingSafeEqual } from "node:crypto";
import { json, str, updateDoc, liveStore } from "../lib/shared-doc.mjs";
import { lookupFood, lookupUsda } from "../lib/food-lookup.mjs";
import { notifyChange } from "../lib/notify.mjs";
import { FITNESS_KEY, MEALS, applyOp, defaultDoc, normalize } from "./fitness.mjs";
import { DAILY_KEY, applyOp as applyDailyOp, defaultDoc as defaultDailyDoc, normalize as normalizeDaily } from "./daily.mjs";
import { dayTargets, weekBalance, weekNote } from "../../public/calc.js";

const SERVER = { name: "our-food-diary", version: "1.0.0" };
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const TZ = "Asia/Singapore";

const INSTRUCTIONS = `Karstin and Lilin's food & fitness diary (calories, macros, weight, exercise), shown in their app at https://japan-trip-budget.netlify.app/fitness/.
When someone sends a photo or description of food to log:
0. Check find_saved_foods first: their saved foods and home recipes have exact numbers per portion.
1. Identify each dish and break it into ingredients. Estimate each ingredient's weight in grams from the photo's scale cues (a dinner plate is ~26 cm, a hawker plate ~23 cm, a rice bowl ~250 ml, a dessert spoon ~15 cm), counting pieces where you can, and include cooking oil and sauces.
2. Look up nutrition per 100 g and scale it to each weight: lookup_usda for whole foods and cooked staples; lookup_open_food_facts for packaged products (by barcode if visible); web search for restaurant and chain items (the brand's published nutrition facts) and local dishes (e.g. Singapore HPB). A dish's totals are the sum of its ingredients.
3. Show the person the breakdown (ingredients, grams, kcal, protein, carbs, fat, sources) and the totals, then log it with log_food to the right person, meal and date. If whose diary or which meal isn't clear, ask or infer from the time of day (Singapore time). Mention calories left for the day from the result.
Use get_food_diary to answer questions about the day, goals and what's left. Use delete_food to fix a mistake. When they ask to add a food or recipe to the database (without saying they ate it), use save_food.

Fixed expenses (Everyday expenses, https://japan-trip-budget.netlify.app/daily/): costs that recur every month, such as rent, phone plan, subscriptions or insurance. When someone asks to add one, use add_fixed_expense with its name, monthly amount in S$, day of the month it's paid, category, whose it is (or that it's shared) and the card. Ask for anything missing (especially the day). list_fixed_expenses shows them; delete_fixed_expense stops one (expenses already posted stay).`;

// ---------------------------------------------------------------- tools

const num = (description) => ({ type: "number", description });
const PERSON = { type: "string", description: "Whose diary: Karstin or Lilin." };
const DATE = { type: "string", description: "Day as YYYY-MM-DD. Defaults to today in Singapore." };

const TOOLS = [
  {
    name: "get_food_diary",
    title: "Read the food diary",
    description: "A person's diary for one day: calorie and macro goals, each meal's foods (with ids), exercise, totals and what's left, plus their latest weight and goal weight.",
    annotations: { readOnlyHint: true },
    inputSchema: { type: "object", properties: { person: PERSON, date: DATE }, required: ["person"] },
  },
  {
    name: "log_food",
    title: "Log food",
    description: "Log one or more foods to a meal in a person's diary. Give the nutrition for the amount eaten. For a dish, include its ingredients with estimated grams and their nutrition (the item's totals should be their sum), and the source of the numbers.",
    inputSchema: {
      type: "object",
      required: ["person", "meal", "foods"],
      properties: {
        person: PERSON,
        date: DATE,
        meal: { type: "string", enum: MEALS },
        foods: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            required: ["name", "kcal", "protein_g", "carbs_g", "fat_g"],
            properties: {
              name: { type: "string", description: "Short name, with brand or restaurant if known." },
              amount: { type: "string", description: "Portion in everyday words, e.g. \"1 plate\"." },
              grams: num("Weight of the portion in grams (ml for drinks)."),
              kcal: num("Calories for the portion."),
              protein_g: num("Protein, g."),
              carbs_g: num("Carbohydrates, g."),
              fat_g: num("Fat, g."),
              fiber_g: num("Fibre, g (optional)."),
              sugar_g: num("Sugars, g (optional)."),
              sodium_mg: num("Sodium, mg (optional)."),
              source: { type: "string", description: "Where the numbers came from, e.g. \"USDA FoodData Central\", \"mcdonalds.com.sg\", \"Ingredients\"." },
              source_url: { type: "string", description: "Link to the source, if any." },
              ingredients: {
                type: "array",
                items: {
                  type: "object",
                  required: ["name", "grams", "kcal"],
                  properties: {
                    name: { type: "string" }, grams: num("g"), kcal: num("kcal"),
                    protein_g: num("g"), carbs_g: num("g"), fat_g: num("g"),
                    source: { type: "string" }, source_url: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  {
    name: "delete_food",
    title: "Delete a logged food",
    description: "Remove a food from the diary by its id (from get_food_diary or log_food).",
    annotations: { destructiveHint: true },
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "log_weight",
    title: "Log weight",
    description: "Record a weigh-in in kg (replaces any other weigh-in that day).",
    inputSchema: { type: "object", properties: { person: PERSON, date: DATE, kg: num("Weight in kg.") }, required: ["person", "kg"] },
  },
  {
    name: "log_exercise",
    title: "Log exercise",
    description: "Record exercise and the calories it burned (added back to the day's goal unless the person turned that off; see exercise_added_to_goal). Estimate calories from MET x kg x hours if the person doesn't give them.",
    inputSchema: {
      type: "object",
      properties: { person: PERSON, date: DATE, name: { type: "string" }, minutes: num("Minutes."), kcal: num("Calories burned."), note: { type: "string" } },
      required: ["person", "name", "minutes", "kcal"],
    },
  },
  {
    name: "find_saved_foods",
    title: "Find saved foods",
    description: "Search the foods and recipes Karstin and Lilin saved (shared by both), with nutrition per portion. Check here first for home recipes and foods they eat often, then log with log_food using these numbers (scaled to the amount eaten).",
    annotations: { readOnlyHint: true },
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Part of the name; leave out to list all." } } },
  },
  {
    name: "save_food",
    title: "Save a food or recipe",
    description: "Save a food or home recipe to the shared saved foods, so it can be added to either diary in one tap. Give the nutrition for one portion (say what a portion is in amount); for a recipe, list the ingredients for one portion and put the full recipe (quantities for the whole batch, servings, method) in recipe. Doesn't log it to a diary.",
    inputSchema: {
      type: "object",
      required: ["name", "kcal", "protein_g", "carbs_g", "fat_g"],
      properties: {
        name: { type: "string" }, amount: { type: "string", description: "What one portion is, e.g. \"1 serving (8 g)\"." },
        grams: num("Weight of one portion in grams."), kcal: num("Calories per portion."),
        protein_g: num("g"), carbs_g: num("g"), fat_g: num("g"), fiber_g: num("g"), sugar_g: num("g"), sodium_mg: num("mg"),
        source: { type: "string" }, source_url: { type: "string" },
        recipe: { type: "string", description: "Whole-batch recipe and notes." },
        ingredients: { type: "array", items: { type: "object", required: ["name", "grams", "kcal"], properties: { name: { type: "string" }, grams: num("g"), kcal: num("kcal"), protein_g: num("g"), carbs_g: num("g"), fat_g: num("g"), source: { type: "string" }, source_url: { type: "string" } } } },
      },
    },
  },
  {
    name: "add_fixed_expense",
    title: "Add a fixed expense",
    description: "Set up a monthly fixed expense in Everyday expenses (rent, phone plan, subscriptions, insurance). It's posted as an ordinary expense on its day each month, and right away for this month if that day has already passed. Personal: give owner. Shared: split equally unless shares are given. Categories are the tracker's own, e.g. Bills & Home, Transport, Fun, Other.",
    inputSchema: {
      type: "object",
      required: ["note", "category", "amount", "day"],
      properties: {
        note: { type: "string", description: "What it is, e.g. \"Netflix\" or \"SINGTEL SIM ONLY PLUS\"." },
        kind: { type: "string", enum: ["personal", "shared"], description: "personal (default) or shared." },
        owner: { type: "string", description: "Personal only: whose it is, Karstin or Lilin." },
        paid_by: { type: "string", description: "Shared only: who pays it. Not needed when a card is given, as its owner pays." },
        shares: { type: "object", description: "Shared only: what each person owes, e.g. {\"Karstin\": 0.5, \"Lilin\": 0.5}. Split equally if left out.", additionalProperties: { type: "number" } },
        category: { type: "string", description: "Category name, e.g. Bills & Home." },
        amount: num("Amount in S$ each month."),
        day: { type: "integer", minimum: 1, maximum: 31, description: "Day of the month it's paid (in a shorter month, its last day)." },
        card: { type: "string", description: "Card or account it's paid from, by name, e.g. \"UOB PPV\"." },
      },
    },
  },
  {
    name: "list_fixed_expenses",
    title: "List fixed expenses",
    description: "Every fixed (monthly) expense with its id, amount, day, whose it is and whether it's posted for this month, plus the monthly total.",
    annotations: { readOnlyHint: true },
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "delete_fixed_expense",
    title: "Delete a fixed expense",
    description: "Stop a fixed expense from recurring, by its id (from list_fixed_expenses). Expenses already posted from it stay.",
    annotations: { destructiveHint: true },
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "lookup_usda",
    title: "Look up USDA FoodData Central",
    description: "Search USDA FoodData Central (Foundation and SR Legacy) for an ingredient. Returns up to 5 matches with nutrition per 100 g and links. Use cooked forms for cooked food, e.g. \"rice white cooked\".",
    annotations: { readOnlyHint: true, openWorldHint: true },
    inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
  },
  {
    name: "lookup_open_food_facts",
    title: "Look up Open Food Facts",
    description: "Search the Open Food Facts database of packaged foods and drinks, by barcode (most exact) or product name and brand. Returns up to 5 products with nutrition per 100 g/ml and per serving, and links.",
    annotations: { readOnlyHint: true, openWorldHint: true },
    inputSchema: { type: "object", properties: { barcode: { type: "string" }, query: { type: "string" } } },
  },
];

// ---------------------------------------------------------------- diary helpers

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

class ToolError extends Error {}

function dayOf(value) {
  const d = value ? str(value, 10) : today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new ToolError("date must be YYYY-MM-DD");
  return d;
}

function personOf(doc, name) {
  const n = str(name, 30).toLowerCase();
  const p = doc.people.find((x) => x.toLowerCase() === n) ?? doc.people.find((x) => n && (x.toLowerCase().startsWith(n) || n.startsWith(x.toLowerCase())));
  if (!p) throw new ToolError(`Unknown person. Use one of: ${doc.people.join(", ")}`);
  return p;
}

async function readDoc() {
  const stored = await liveStore().get(FITNESS_KEY, { type: "json" });
  return stored ? normalize(stored) : defaultDoc();
}

// Same goals as the page (public/calc.js dayTargets(): lowered while making up for going over).
function targets(doc, p, d) {
  const t = dayTargets(doc, p, d);
  return {
    kcal: t.kcal, protein_g: Math.round(t.p), carbs_g: Math.round(t.c), fat_g: Math.round(t.f), personalised: t.set,
    ...(t.cut ? { usual_kcal: t.base, lowered_by_kcal: t.cut, why: "making up for going over earlier" } : {}),
  };
}

const r1 = (v) => Math.round(v * 10) / 10;
const total = (list, k) => r1(list.reduce((s, x) => s + (Number(x[k]) || 0), 0));

function diary(doc, p, d) {
  const foods = doc.foods.filter((f) => f.person === p && f.date === d);
  const ex = doc.exercises.filter((x) => x.person === p && x.date === d);
  const goal = targets(doc, p, d);
  const eaten = { kcal: total(foods, "kcal"), protein_g: total(foods, "p"), carbs_g: total(foods, "c"), fat_g: total(foods, "f") };
  const burned = total(ex, "kcal");
  const addsBack = doc.profiles[p]?.addExercise !== false;
  const latest = doc.weights.filter((w) => w.person === p).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return {
    person: p,
    date: d,
    goal,
    eaten,
    exercise_kcal: burned,
    exercise_added_to_goal: addsBack,
    remaining: {
      kcal: Math.round(goal.kcal - eaten.kcal + (addsBack ? burned : 0)),
      protein_g: r1(goal.protein_g - eaten.protein_g), carbs_g: r1(goal.carbs_g - eaten.carbs_g), fat_g: r1(goal.fat_g - eaten.fat_g),
    },
    meals: Object.fromEntries(MEALS.map((m) => [m, foods.filter((f) => f.meal === m).map((f) => ({
      id: f.id, name: f.name, amount: f.amount, grams: f.grams, kcal: f.kcal, protein_g: f.p, carbs_g: f.c, fat_g: f.f,
    }))])),
    exercise: ex.map((x) => ({ id: x.id, name: x.name, minutes: x.minutes, kcal: x.kcal })),
    week: (() => {
      const w = weekBalance(doc, p, d);
      return { from: w.start, to: w.end, budget_kcal: w.weekly, over_budget_kcal: Math.round(w.surplus), aim_kcal_per_day_for_rest_of_week: w.surplus > 0 ? w.perDay : null, reminder: weekNote(w, new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })) };
    })(),
    weight_kg: latest?.kg ?? null,
    goal_weight_kg: doc.profiles[p]?.goalKg ?? null,
    app: "https://japan-trip-budget.netlify.app/fitness/",
  };
}

// Applies one diary change as the page would, signed "Claude".
async function change(body) {
  const doc = await updateDoc({ key: FITNESS_KEY, defaultDoc, normalize, by: "Claude", mutate: (d) => applyOp(d, body, "Claude") })
    .catch((err) => {
      throw err.status ? new ToolError(err.message) : err; // fail() from applyOp: a message for Claude
    });
  if (!doc) throw new ToolError("The diary is busy, try again.");
  await notifyChange(FITNESS_KEY, body, "Claude", doc);
  return doc;
}

const foodFromTool = (f) => ({
  name: f.name, amount: f.amount ?? "", grams: f.grams, kcal: Math.round(Number(f.kcal) || 0),
  p: f.protein_g ?? 0, c: f.carbs_g ?? 0, f: f.fat_g ?? 0,
  fiber: f.fiber_g, sugar: f.sugar_g, sodium: f.sodium_mg,
  ref: f.source_url, refName: f.source, source: "claude",
  ingredients: (f.ingredients ?? []).map((g) => ({
    name: g.name, grams: g.grams, kcal: g.kcal, p: g.protein_g ?? 0, c: g.carbs_g ?? 0, f: g.fat_g ?? 0, url: g.source_url, source: g.source,
  })),
});

async function lookup(source, run) {
  try {
    return JSON.parse(await run());
  } catch (err) {
    throw new ToolError(`Couldn't search ${source} (${err.message}). Use another source or web search instead.`);
  }
}

// ---------------------------------------------------------------- everyday expenses (fixed expenses)

async function readDailyDoc() {
  const stored = await liveStore().get(DAILY_KEY, { type: "json" });
  return stored ? normalizeDaily(stored) : defaultDailyDoc();
}

// Applies one Everyday expenses change as the page would, signed "Claude".
async function dailyChange(body) {
  const doc = await updateDoc({ key: DAILY_KEY, defaultDoc: defaultDailyDoc, normalize: normalizeDaily, by: "Claude", mutate: (d) => applyDailyOp(d, body, "Claude") })
    .catch((err) => {
      throw err.status ? new ToolError(err.message) : err;
    });
  if (!doc) throw new ToolError("Everyday expenses is busy, try again.");
  await notifyChange(DAILY_KEY, body, "Claude", doc);
  return doc;
}

// A category or card by name (case ignored; a part of the name works if it's the only match).
function findByName(list, name, label, nameOf) {
  const n = str(name, 60).toLowerCase();
  const exact = list.filter((x) => nameOf(x).toLowerCase() === n || x.id === String(name ?? ""));
  const partial = n ? list.filter((x) => nameOf(x).toLowerCase().includes(n)) : [];
  const hits = exact.length ? exact : partial;
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) throw new ToolError(`More than one ${label} matches "${name}": ${hits.map(nameOf).join(", ")}. Say which one.`);
  throw new ToolError(`No ${label} called "${name ?? ""}". Use one of: ${list.map(nameOf).join(", ")}`);
}

const cardLabel = (c) => `${c.owner}'s ${c.name}`;

function fixedFromTool(doc, args) {
  const shared = args.kind === "shared";
  const body = {
    kind: shared ? "shared" : "personal",
    cat: findByName(doc.categories, args.category, "category", (c) => c.name).id,
    a: Math.round(Number(args.amount) * 100),
    note: str(args.note, 80),
    day: args.day,
  };
  if (args.card) body.card = findByName(doc.cards, args.card, "card", cardLabel).id;
  if (shared) {
    body.paidBy = args.paid_by ? personOf(doc, args.paid_by) : undefined;
    body.shares = args.shares;
  } else {
    body.owner = personOf(doc, args.owner);
  }
  return body;
}

const monthlyTotal = (doc) => Math.round(doc.fixed.reduce((s, f) => s + f.a, 0)) / 100;

function fixedView(doc, f) {
  return {
    id: f.id,
    note: f.note,
    kind: f.kind,
    owner: f.owner ?? null,
    paid_by: f.paidBy ?? null,
    shares: f.shares ?? null,
    category: doc.categories.find((c) => c.id === f.cat)?.name ?? f.cat,
    amount: f.a / 100,
    day: f.day,
    card: f.card ? doc.cards.find((c) => c.id === f.card)?.name ?? null : null,
    posted_this_month: f.postedMonth === today().slice(0, 7),
  };
}

async function callTool(name, args = {}) {
  switch (name) {
    case "add_fixed_expense": {
      const pre = await readDailyDoc();
      const body = fixedFromTool(pre, args);
      const before = new Set(pre.fixed.map((f) => f.id));
      const doc = await dailyChange({ op: "addFixed", ...body });
      const f = doc.fixed.find((x) => !before.has(x.id));
      return { added: f ? fixedView(doc, f) : null, monthly_total_sgd: monthlyTotal(doc) };
    }
    case "list_fixed_expenses": {
      const doc = await readDailyDoc();
      return { fixed: doc.fixed.map((f) => fixedView(doc, f)), monthly_total_sgd: monthlyTotal(doc) };
    }
    case "delete_fixed_expense": {
      const pre = await readDailyDoc();
      const f = pre.fixed.find((x) => x.id === args.id);
      if (!f) throw new ToolError("No fixed expense with that id");
      await dailyChange({ op: "deleteFixed", id: f.id });
      return { deleted: f.note, id: f.id };
    }
    case "get_food_diary": {
      const doc = await readDoc();
      return diary(doc, personOf(doc, args.person), dayOf(args.date));
    }
    case "log_food": {
      const pre = await readDoc();
      const p = personOf(pre, args.person);
      const d = dayOf(args.date);
      const before = new Set(pre.foods.map((f) => f.id));
      const doc = await change({ op: "addFoods", person: p, date: d, meal: args.meal, foods: (args.foods ?? []).map(foodFromTool) });
      const added = doc.foods.filter((f) => !before.has(f.id) && f.person === p && f.date === d && f.meal === args.meal);
      return { logged: added.map((f) => ({ id: f.id, name: f.name, kcal: f.kcal })), day: diary(doc, p, d) };
    }
    case "delete_food": {
      const pre = await readDoc();
      const f = pre.foods.find((x) => x.id === args.id);
      if (!f) throw new ToolError("No food with that id");
      const doc = await change({ op: "deleteFood", id: f.id });
      return { deleted: f.name, day: diary(doc, f.person, f.date) };
    }
    case "log_weight": {
      const pre = await readDoc();
      const p = personOf(pre, args.person);
      const doc = await change({ op: "addWeight", person: p, date: dayOf(args.date), kg: args.kg });
      return { saved: true, weight_kg: Number(args.kg), goal_weight_kg: doc.profiles[p]?.goalKg ?? null };
    }
    case "log_exercise": {
      const pre = await readDoc();
      const p = personOf(pre, args.person);
      const d = dayOf(args.date);
      const doc = await change({ op: "addExercise", person: p, date: d, name: args.name, minutes: args.minutes, kcal: Math.round(Number(args.kcal) || 0), note: args.note ?? "" });
      return { saved: true, day: diary(doc, p, d) };
    }
    case "find_saved_foods": {
      const doc = await readDoc();
      const q = String(args.query ?? "").toLowerCase().trim();
      return (doc.library ?? []).filter((f) => !q || f.name.toLowerCase().includes(q)).map((f) => ({
        name: f.name, amount: f.amount, grams: f.grams, kcal: f.kcal, protein_g: f.p, carbs_g: f.c, fat_g: f.f,
        fiber_g: f.fiber, sugar_g: f.sugar, sodium_mg: f.sodium, recipe: f.recipe,
        ingredients: f.ingredients?.map((g) => ({ name: g.name, grams: g.grams, kcal: g.kcal, protein_g: g.p, carbs_g: g.c, fat_g: g.f })),
      }));
    }
    case "save_food": {
      const food = foodFromTool(args);
      delete food.source;
      await change({ op: "saveLibraryFood", ...food, recipe: args.recipe ?? "" });
      return { saved: args.name };
    }
    case "lookup_usda":
      return lookup("USDA FoodData Central", () => lookupUsda(args));
    case "lookup_open_food_facts":
      return lookup("Open Food Facts", () => lookupFood({ barcode: args.barcode ?? "", query: args.query ?? "" }));
    default:
      throw new ToolError(`Unknown tool ${name}`);
  }
}

// ---------------------------------------------------------------- JSON-RPC over HTTP

function sameSecret(a, b) {
  const x = Buffer.from(String(a ?? ""));
  const y = Buffer.from(String(b ?? ""));
  return x.length === y.length && timingSafeEqual(x, y);
}

const rpcResult = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function handle(msg) {
  const { id, method, params } = msg ?? {};
  if (id === undefined || id === null) return null; // a notification: nothing to answer
  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: PROTOCOLS.includes(params?.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER,
        instructions: INSTRUCTIONS,
      });
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: TOOLS });
    case "tools/call": {
      try {
        const out = await callTool(params?.name, params?.arguments);
        return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(out) }], structuredContent: out });
      } catch (err) {
        if (!(err instanceof ToolError)) console.error("Tool failed:", params?.name, err);
        const text = err instanceof ToolError ? err.message : `Something went wrong: ${err.message}`;
        return rpcResult(id, { content: [{ type: "text", text }], isError: true });
      }
    }
    default:
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
}

export default async (req, context) => {
  const key = process.env.FITNESS_MCP_KEY;
  if (!key || key.length < 16 || !sameSecret(context.params?.key, key)) return new Response("Not found", { status: 404 });
  if (req.method === "GET" || req.method === "DELETE") return new Response(null, { status: 405, headers: { allow: "POST" } });
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });

  let body;
  try {
    body = await req.json();
  } catch {
    return json(rpcError(null, -32700, "Parse error"), 400);
  }
  const batch = Array.isArray(body);
  const answers = (await Promise.all((batch ? body : [body]).map(handle))).filter(Boolean);
  if (!answers.length) return new Response(null, { status: 202 });
  return json(batch ? answers : answers[0]);
};

export const config = { path: "/mcp/:key" };
