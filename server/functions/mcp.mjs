// Connector for the Claude app: an MCP server (Streamable HTTP, stateless JSON responses)
// at /mcp/<FITNESS_MCP_KEY>. Added to Claude as a custom connector, it lets Claude read
// and log to the food & fitness diary (food, weight, exercise), the toilet log and the
// everyday expenses, e.g. after you send it a photo of a meal:
// Claude works out the ingredients and their weights, looks them up (USDA FoodData
// Central, Open Food Facts, the web) and logs the result here, where the app shows it.
//
// The secret in the URL is the only key, so it's off until FITNESS_MCP_KEY is set on
// the Worker, and the URL should be kept private like a password.

import { SITE } from "../lib/site.mjs";
import { timingSafeEqual } from "node:crypto";
import { json, str, updateDoc, liveStore } from "../lib/shared-doc.mjs";
import { lookupFood, lookupUsda } from "../lib/food-lookup.mjs";
import { geminiEnabled, geminiNutrition } from "../lib/gemini.mjs";
import { notifyChange } from "../lib/notify.mjs";
import { hasModule, missingMessage } from "../lib/modules.mjs";
import { FITNESS_KEY, MEALS, applyOp, defaultDoc, normalize } from "./fitness.mjs";
import { DAILY_KEY, applyOp as applyDailyOp, defaultDoc as defaultDailyDoc, normalize as normalizeDaily } from "./daily.mjs";
import { dayTargets, fibreGoal, fibreMissing, hrKcal, weekBalance, weekNote } from "../../public/calc.js";
import { cleanName, per100Of, pieceOf, uniqueFoods, weightOf } from "../../public/fitness/per100.js";

const SERVER = { name: "our-food-diary", version: "1.2.0" };
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const TZ = "Asia/Singapore";

const INSTRUCTIONS = `Karstin and Lilin's food & fitness diary (calories, macros, water, weight, exercise), shown in their app at ${SITE}/fitness/.
When someone sends a photo or description of food to log:
0. Check find_saved_foods first: their saved foods and home recipes, and every food logged before, with nutrition per 100 g. When the food is there, scale its per_100g to the grams eaten, log it under the same name (no weight or portion in the name) with grams and that per_100g, and skip the lookups. Foods eaten by the piece (crackers in a pack, dumplings, nuggets) have per_piece: for "3 crackers", grams = 3 × per_piece.grams, amount "3 pieces", and send piece_g. When logging a new food eaten by the piece, put the pieces in amount (e.g. "1 pack (7 pieces)") and send piece_g.
1. Identify each dish and break it into ingredients. Estimate each ingredient's weight in grams from the photo's scale cues (a dinner plate is ~26 cm, a hawker plate ~23 cm, a rice bowl ~250 ml, a dessert spoon ~15 cm), counting pieces where you can, and include cooking oil and sauces.
2. Look up nutrition per 100 g and scale it to each weight: lookup_usda for whole foods and cooked staples; lookup_open_food_facts for packaged products (by barcode if visible); web search for restaurant and chain items (the brand's published nutrition facts) and local dishes (e.g. Singapore HPB). A dish's totals are the sum of its ingredients.
3. Show the person the breakdown (ingredients, grams, kcal, protein, carbs, fat, fibre, sources) and the totals, then log it with log_food to the right person, meal and date. If whose diary or which meal isn't clear, ask or infer from the time of day (Singapore time). Mention calories left for the day from the result.
Always send fibre (fiber_g, and in per_100g) for every food: the app tracks it against a daily goal. When a source or saved food has no fibre number, estimate it from the ingredients; send 0 only when there really is none (meat, plain drinks).
Use get_food_diary to answer questions about the day, goals and what's left. Use delete_food to fix a mistake. When they ask to add a food or recipe to the database (without saying they ate it), use save_food.

The same connector also logs the rest of their day:
- Weight: log_weight. Exercise: log_exercise (estimate calories burned if not given); delete_exercise to fix a mistake.
- Gym workouts (the 🏋️ Workouts app, ${SITE}/workouts/): log_workout with each exercise and its sets (reps, and kg unless bodyweight). A screenshot from a workout app works too: read every exercise and set from it. Give minutes when known so the calories count in the diary. For any workout (strength and circuits too) send the watch's average and max heart rate (hr_avg, hr_max) when known: without kcal, the calories are then worked out from heart rate, age, sex and weight. Use the same exercise names as before (get_workouts lists them) so history and best sets line up. Each exercise can have a note for its machine settings (seat height, pin, pad position); get_workouts shows the latest settings for each exercise. A treadmill (or bike, rower) is an exercise with cardio (minutes, km, kmh, incline, hr_avg, hr_max, kcal) instead of sets; if kcal isn't given, estimate it (ACSM: walking VO2 = 0.1·v + 1.8·v·grade + 3.5, running 0.2·v + 0.9·v·grade + 3.5 ml/kg/min with v in m/min; kcal = VO2·kg/1000·5·minutes) and give the workout's minutes and kcal too. A machine's resistance when unloaded goes in base_kg (kg per set stays what was added). Each exercise can also have how it felt (feel: easy = go up next time, medium = stay, hard = go down) and a comment for other notes (e.g. "watch posture"); when asked what to lift today, use the last sets, feel and notes from get_workouts. get_workouts shows recent workouts, an exercise's history and best set (e.g. "what did I squat last time?"). To fix a workout, log_workout with its id; delete_workout to remove it.
- Water: log_water in ml (a glass is 250 ml, a bottle 500 ml unless they say otherwise). Other drinks (coffee, tea, juice, milk, soft drinks; not alcohol) go in log_food with drink_ml, which logs the drink and counts it toward water too, so don't also log_water for them; delete_water to fix a mistake. get_food_diary shows the day's water against the goal.
- Toilet log (${SITE}/toilet/): log_poop with the Bristol stool type 1-7 (1 hard lumps, 2 lumpy sausage, 3 cracked sausage, 4 smooth soft sausage, 5 soft blobs, 6 mushy, 7 watery). If they don't say the type, ask, or use 4 for "normal". The time defaults to now. get_toilet_log and delete_poop to read and fix.
- Everyday expenses in SGD (${SITE}/daily/): call get_expenses first for the categories and cards, then log_expense. Personal expenses belong to one person; shared ones are split (equally unless told otherwise) and record who paid. Pick the category that fits; set the card only when they say which card or account paid. A receipt photo works too: read the total, shop and date from it. delete_expense to fix a mistake.
If it isn't clear whose entry it is, ask.`;

// With GEMINI_API_KEY set, Gemini (grounded in Google Search) works out the numbers instead.
const GEMINI_INSTRUCTIONS = `

Nutrition comes from Gemini: after step 1 (and unless find_saved_foods had the food), call gemini_nutrition with each item and your estimated grams, and use its numbers for step 2 instead of looking them up yourself. Log them exactly as Gemini gave them (source "Gemini (Google Search)" plus its source and link), even if they differ from what you'd expect; you can mention the difference. Only if gemini_nutrition fails, fall back to lookup_usda, lookup_open_food_facts and web search, and say so. If the person gives the weights or numbers themselves, use theirs.`;

// The module (public/modules.js) each tool belongs to; tools without one (weight) come with all.
const TOOL_MODULE = {
  get_food_diary: "food", log_food: "food", delete_food: "food", log_exercise: "food", delete_exercise: "food",
  log_water: "food", delete_water: "food", find_saved_foods: "food", save_food: "food",
  lookup_usda: "food", lookup_open_food_facts: "food", gemini_nutrition: "food",
  log_workout: "workouts", get_workouts: "workouts", delete_workout: "workouts",
  log_poop: "toilet", get_toilet_log: "toilet", delete_poop: "toilet",
  get_expenses: "expenses", log_expense: "expenses", delete_expense: "expenses",
};
// The lines of INSTRUCTIONS about one module; left out when it isn't included.
const LINE_MODULE = [["- Gym workouts", "workouts"], ["- Water:", "food"], ["- Toilet log", "toilet"], ["- Everyday expenses", "expenses"]];

function instructions() {
  const [food, rest] = INSTRUCTIONS.split("\n\n");
  const lines = rest.split("\n").filter((l) => hasModule(LINE_MODULE.find(([start]) => l.startsWith(start))?.[1]));
  if (!hasModule("food")) return [`Karstin and Lilin's shared app, at ${SITE}.`, ...lines.slice(1)].join("\n").replace(/ Exercise: log_exercise[^\n]*/, "");
  return `${food}\n\n${lines.join("\n")}${geminiEnabled() ? GEMINI_INSTRUCTIONS : ""}`;
}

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
    description: "Log one or more foods to a meal in a person's diary. Give the nutrition for the amount eaten, and its weight in grams whenever it can be estimated: the app works out other amounts from it per 100 g. Use the same name as before for the same food, without the weight or portion in it ('Apple', not 'Apple 90 g'). For a dish, include its ingredients with estimated grams and their nutrition (the item's totals should be their sum), and the source of the numbers.",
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
            required: ["name", "kcal", "protein_g", "carbs_g", "fat_g", "fiber_g"],
            properties: {
              name: { type: "string", description: "Short name, with brand or restaurant if known." },
              amount: { type: "string", description: "Portion in everyday words, e.g. \"1 plate\"." },
              grams: num("Weight of the portion in grams (ml for drinks)."),
              piece_g: num("For a food eaten by the piece (crackers, biscuits, dumplings, nuggets): what one piece weighs in grams, so it can be logged by the piece later. Needs grams."),
              piece_name: { type: "string", description: "The word for one piece if not \"piece\", e.g. \"cracker\" (optional)." },
              drink_ml: num("For a drink (tea, coffee, juice, milk, soft drink, soup…, not alcohol): the ml to count toward the day's water too. Leave out for food."),
              kcal: num("Calories for the portion."),
              per_100g: {
                type: "object",
                description: "The benchmark per 100 g (or ml) the portion was scaled from, e.g. from find_saved_foods or a lookup. Needs grams.",
                required: ["kcal", "protein_g", "carbs_g", "fat_g"],
                properties: { kcal: num("kcal"), protein_g: num("g"), carbs_g: num("g"), fat_g: num("g"), fiber_g: num("g"), sugar_g: num("g"), sodium_mg: num("mg") },
              },
              protein_g: num("Protein, g."),
              carbs_g: num("Carbohydrates, g."),
              fat_g: num("Fat, g."),
              fiber_g: num("Dietary fibre, g. Always send it: estimate it from the ingredients when the source doesn't say, 0 only if there is none."),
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
    name: "delete_exercise",
    title: "Delete logged exercise",
    description: "Remove an exercise entry by its id (from get_food_diary or log_exercise).",
    annotations: { destructiveHint: true },
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "log_workout",
    title: "Log a gym workout",
    description: "Record a gym workout: each exercise with its sets (reps × kg). With minutes, its calories also go into the day's exercise (kcal worked out from the person's weight at MET 5 if not given). With id (from get_workouts), replaces that workout instead: send all of it.",
    inputSchema: {
      type: "object",
      required: ["person", "exercises"],
      properties: {
        person: PERSON,
        date: DATE,
        id: { type: "string", description: "Only to change a workout already logged: its id from get_workouts." },
        name: { type: "string", description: "The workout's name, e.g. Legs or Push day (optional)." },
        circuit: { type: "boolean", description: "A circuit: one set of each exercise in turn, repeated in rounds (set n of each exercise is round n)." },
        minutes: num("How long the workout took (optional)."),
        kcal: num("Calories burned, if the person or their watch gives it (optional)."),
        hr_avg: num("The whole workout's average heart rate from their watch (optional). With minutes and no kcal, the calories are worked out from it (Keytel formula), which suits strength and circuit workouts better than the default estimate."),
        hr_max: num("The whole workout's max heart rate (optional)."),
        note: { type: "string" },
        exercises: {
          type: "array",
          description: "In the order done.",
          items: {
            type: "object",
            required: ["name"],
            properties: {
              name: { type: "string", description: "e.g. Squat, Bench press, Lat pulldown." },
              note: { type: "string", description: "Machine settings for this exercise, e.g. \"Seat 4, back pad 2\". When the person doesn't give any, reuse settings from get_workouts for that exercise." },
              cardio: {
                type: "object",
                description: "For a treadmill, bike, rower etc. instead of sets (send sets as []): minutes (required), km, kmh (average speed), incline (%), hr_avg, hr_max (heart rate, e.g. from a Garmin), kcal. Distance and speed come best from the machine's screen, heart rate and calories from the watch.",
                properties: { minutes: num("Minutes."), km: num("Distance in km."), kmh: num("Average speed in km/h."), incline: num("Incline in %."), hr_avg: num("Average heart rate."), hr_max: num("Max heart rate."), kcal: num("Calories burned.") },
              },
              base_kg: num("The machine's resistance when unloaded, in kg (e.g. a sled or a cable stack's starting weight). Optional; reuse it from get_workouts when not given."),
              feel: { type: "string", enum: ["easy", "medium", "hard"], description: "How it felt: easy (go up next time), medium (stay the same), hard (go down). Optional." },
              comment: { type: "string", description: "Other notes on this exercise, e.g. \"Watch posture next time\" (optional)." },
              sets: {
                type: "array",
                items: {
                  type: "object",
                  required: ["reps"],
                  properties: { reps: num("Reps in the set; for a timed hold (plank, wall sit, dead hang), the seconds held."), kg: num("Weight in kg; leave out for bodyweight.") },
                },
              },
            },
          },
        },
      },
    },
  },
  {
    name: "get_workouts",
    title: "Read gym workouts",
    description: "A person's recent gym workouts (with ids) and every exercise they've done with its last sets and best set. With exercise, that exercise's full history instead.",
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: "object",
      required: ["person"],
      properties: {
        person: PERSON,
        exercise: { type: "string", description: "An exercise name, for its history (optional)." },
        limit: num("How many recent workouts (default 10, max 50)."),
      },
    },
  },
  {
    name: "delete_workout",
    title: "Delete a gym workout",
    description: "Remove a workout by its id (from get_workouts or log_workout), with its calories in the diary.",
    annotations: { destructiveHint: true },
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "log_poop",
    title: "Log a toilet visit",
    description: "Record a bowel movement in a person's toilet log, with its type on the Bristol stool scale.",
    inputSchema: {
      type: "object",
      required: ["person", "type"],
      properties: {
        person: PERSON,
        date: DATE,
        time: { type: "string", description: "Time as HH:MM (24-hour, Singapore). Defaults to now when the date is today." },
        type: { type: "integer", minimum: 1, maximum: 7, description: "Bristol stool scale: 1 separate hard lumps, 2 lumpy sausage, 3 sausage with cracks, 4 smooth soft sausage, 5 soft blobs, 6 mushy ragged pieces, 7 watery." },
        note: { type: "string", description: "Optional note, e.g. \"after coffee\"." },
      },
    },
  },
  {
    name: "get_toilet_log",
    title: "Read the toilet log",
    description: "A person's toilet visits (with ids) for the last few days, newest first, with a count per day.",
    annotations: { readOnlyHint: true },
    inputSchema: { type: "object", properties: { person: PERSON, days: num("How many days back, including today (default 7).") }, required: ["person"] },
  },
  {
    name: "delete_poop",
    title: "Delete a toilet entry",
    description: "Remove a toilet log entry by its id (from get_toilet_log or log_poop).",
    annotations: { destructiveHint: true },
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "get_expenses",
    title: "Read everyday expenses",
    description: "The everyday expense tracker (SGD): the people, expense categories and cards/accounts to log against, and the expenses between two dates (with ids), with totals per person and category.",
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string", description: "First day, YYYY-MM-DD. Defaults to the 1st of this month." },
        to: { type: "string", description: "Last day, YYYY-MM-DD. Defaults to today." },
        person: { type: "string", description: "Only this person's personal expenses and shared ones (leave out for everyone)." },
      },
    },
  },
  {
    name: "log_expense",
    title: "Log an expense",
    description: "Add an expense to the everyday expense tracker. Personal: give owner. Shared: give paid_by (or a card, whose owner paid) and optionally split.",
    inputSchema: {
      type: "object",
      required: ["kind", "amount", "category"],
      properties: {
        kind: { type: "string", enum: ["personal", "shared"] },
        amount: num("Amount in SGD dollars, e.g. 12.5."),
        category: { type: "string", description: "Category id or name from get_expenses, e.g. food, groceries, transport." },
        date: DATE,
        note: { type: "string", description: "What it was, e.g. \"Ya Kun breakfast\" (max 80 characters)." },
        owner: { type: "string", description: "Personal: whose expense (Karstin or Lilin)." },
        paid_by: { type: "string", description: "Shared: who paid." },
        split: { type: "object", additionalProperties: { type: "number" }, description: "Shared: each person's share, e.g. {\"Karstin\": 0.5, \"Lilin\": 0.5}. Defaults to equal." },
        card: { type: "string", description: "Card or account name (or id) from get_expenses that paid, if they said." },
      },
    },
  },
  {
    name: "delete_expense",
    title: "Delete an expense",
    description: "Remove an expense by its id (from get_expenses or log_expense).",
    annotations: { destructiveHint: true },
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "log_water",
    title: "Log water",
    description: "Record water drunk, in ml (a glass is about 250 ml, a bottle 500 ml). Returns the day's total against the person's water goal.",
    inputSchema: { type: "object", properties: { person: PERSON, date: DATE, ml: num("Water drunk, ml.") }, required: ["person", "ml"] },
  },
  {
    name: "delete_water",
    title: "Delete logged water",
    description: "Remove a water entry by its id (from get_food_diary or log_water).",
    annotations: { destructiveHint: true },
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "find_saved_foods",
    title: "Find saved foods",
    description: "Search the foods and recipes Karstin and Lilin saved (saved) and the foods either of them logged before (logged, one per food), with nutrition per 100 g where the weight is known, and per_piece (what one piece weighs) for foods eaten by the piece. Check here first, then log with log_food using per_100g scaled to the grams eaten (pieces × per_piece.grams for a food counted in pieces).",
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

const GEMINI_TOOL = {
  name: "gemini_nutrition",
  title: "Nutrition from Gemini (Google Search)",
  description: "Ask Google's Gemini, grounded in Google Search, for the nutrition of foods at the weights you estimated from the photo. Returns each item's kcal, protein, carbs, fat (and fibre, sugar, sodium where found), its source, the totals and the Google results it used. Use these numbers when logging.",
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: {
    type: "object",
    required: ["items"],
    properties: {
      items: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", description: "The food or ingredient, as specific as you can, e.g. \"white rice, cooked\" or \"McDonald's McSpicy\"." },
            grams: num("Estimated weight eaten, g (ml for drinks)."),
            notes: { type: "string", description: "Anything that changes the numbers, e.g. \"deep-fried\", \"with skin\", \"less sugar\"." },
          },
        },
      },
      context: { type: "string", description: "Where it's from, if known: restaurant or brand, hawker dish, country." },
    },
  },
};

const tools = () => (geminiEnabled() ? [...TOOLS, GEMINI_TOOL] : TOOLS).filter((t) => hasModule(TOOL_MODULE[t.name]));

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

// Same goals as the page (public/calc.js dayTargets(): lowered after going over, never raised).
function targets(doc, p, d) {
  const t = dayTargets(doc, p, d);
  return {
    kcal: t.kcal, protein_g: Math.round(t.p), carbs_g: Math.round(t.c), fat_g: Math.round(t.f), fiber_g: fibreGoal(doc, p), personalised: t.set,
    ...(t.cut > 0 ? { usual_kcal: t.base, lowered_by_kcal: t.cut, why: "making up for going over earlier" } : {}),
  };
}

const r1 = (v) => Math.round(v * 10) / 10;
const total = (list, k) => r1(list.reduce((s, x) => s + (Number(x[k]) || 0), 0));

export function diary(doc, p, d) {
  const foods = doc.foods.filter((f) => f.person === p && f.date === d);
  const ex = doc.exercises.filter((x) => x.person === p && x.date === d);
  const goal = targets(doc, p, d);
  const eaten = { kcal: total(foods, "kcal"), protein_g: total(foods, "p"), carbs_g: total(foods, "c"), fat_g: total(foods, "f"), fiber_g: total(foods, "fiber") };
  const noFibre = fibreMissing(foods).length;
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
      protein_g: r1(goal.protein_g - eaten.protein_g), carbs_g: r1(goal.carbs_g - eaten.carbs_g), fat_g: r1(goal.fat_g - eaten.fat_g), fiber_g: r1(Math.max(0, goal.fiber_g - eaten.fiber_g)),
    },
    ...(noFibre ? { fiber_note: `${noFibre} of ${foods.length} foods have no fibre number, so the real fibre total is probably higher.` } : {}),
    meals: Object.fromEntries(MEALS.map((m) => [m, foods.filter((f) => f.meal === m).map((f) => ({
      id: f.id, name: f.name, amount: f.amount, grams: f.grams, kcal: f.kcal, protein_g: f.p, carbs_g: f.c, fat_g: f.f, fiber_g: f.fiber, ...(f.waterMl ? { drink_ml: f.waterMl } : {}),
    }))])),
    exercise: ex.map((x) => ({ id: x.id, name: x.name, minutes: x.minutes, kcal: x.kcal })),
    water: water(doc, p, d),
    week: (() => {
      const w = weekBalance(doc, p, d);
      return { from: w.start, to: w.end, budget_kcal: w.weekly, over_budget_kcal: Math.round(w.surplus), aim_kcal_per_day_for_rest_of_week: w.surplus > 0 ? w.perDay : null, reminder: weekNote(w, new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })) };
    })(),
    weight_kg: latest?.kg ?? null,
    goal_weight_kg: doc.profiles[p]?.goalKg ?? null,
    app: `${SITE}/fitness/`,
  };
}

function water(doc, p, d) {
  const list = (doc.water ?? []).filter((x) => x.person === p && x.date === d);
  const drunk = list.reduce((s, x) => s + x.ml, 0);
  const goal = doc.profiles[p]?.waterMl || 2000;
  return { drunk_ml: drunk, goal_ml: goal, left_ml: Math.max(0, goal - drunk), entries: list.map((x) => ({ id: x.id, ml: x.ml, ...(x.name ? { drink: x.name, food_id: x.foodId } : {}) })) };
}

// Gym workouts, newest first, and each exercise's history.
const workoutsOf = (doc, p) => (doc.workouts ?? []).filter((w) => w.person === p).sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t);
const setsOut = (sets) => sets.map((s) => (s.kg ? { reps: s.reps, kg: s.kg } : { reps: s.reps }));
// Treadmill calories from speed, incline and weight (ACSM walking/running equations).
function cardioKcal(c, kg) {
  const min = Number(c.minutes), kmh = Number(c.kmh) > 0 ? Number(c.kmh) : Number(c.km) > 0 && min > 0 ? Number(c.km) / (min / 60) : 0;
  if (!(kmh > 0 && min > 0 && kg)) return null;
  const v = (kmh * 1000) / 60, grade = (Number(c.incline) || 0) / 100;
  const walk = 0.1 * v + 1.8 * v * grade + 3.5, run = 0.2 * v + 0.9 * v * grade + 3.5;
  const vo2 = kmh <= 6.5 ? walk : kmh >= 8 ? run : walk + ((run - walk) * (kmh - 6.5)) / 1.5;
  return Math.round(((vo2 * kg) / 1000) * 5 * min);
}
const cardioOut = (c) => ({ minutes: c.minutes, km: c.km, kmh: c.kmh, incline: c.incline, hr_avg: c.hrAvg, hr_max: c.hrMax, kcal: c.kcal });
const workoutOut = (w) => ({
  ...(w.circuit ? { circuit: true } : {}),
  id: w.id, date: w.date, name: w.name || undefined, minutes: w.minutes ?? undefined, kcal: w.minutes ? w.kcal : undefined, hr_avg: w.hrAvg ?? undefined, hr_max: w.hrMax ?? undefined,
  note: w.note || undefined, exercises: w.items.map((x) => ({ name: x.name, ...(x.note ? { settings: x.note } : {}), ...(x.baseKg != null ? { base_kg: x.baseKg } : {}), ...(x.feel ? { feel: x.feel } : {}), ...(x.comment ? { notes: x.comment } : {}), ...(x.cardio ? { cardio: cardioOut(x.cardio) } : { sets: setsOut(x.sets) }) })),
});
const bestSet = (sets) => sets.reduce((b, s) => !b || (s.kg || 0) > (b.kg || 0) || ((s.kg || 0) === (b.kg || 0) && s.reps > b.reps) ? s : b, null);
function exerciseIndex(doc, p) {
  const map = new Map();
  for (const w of workoutsOf(doc, p)) for (const x of w.items) {
    const k = x.name.trim().toLowerCase();
    if (!map.has(k)) map.set(k, { name: x.name, entries: [] });
    map.get(k).entries.push({ date: w.date, workout: w.name || undefined, settings: x.note || undefined, base_kg: x.baseKg ?? undefined, feel: x.feel || undefined, notes: x.comment || undefined, workout_note: w.note || undefined, ...(x.cardio ? { cardio: x.cardio } : {}), sets: x.sets });
  }
  return map;
}
function workouts(doc, p, { exercise, limit } = {}) {
  const index = exerciseIndex(doc, p);
  if (exercise) {
    const x = index.get(String(exercise).trim().toLowerCase());
    if (!x) throw new ToolError(`${p} hasn't logged ${exercise}. Exercises logged: ${[...index.values()].map((e) => e.name).join(", ") || "none yet"}`);
    const best = bestSet(x.entries.flatMap((e) => e.sets));
    return { person: p, exercise: x.name, times_done: x.entries.length, best_set: best && setsOut([best])[0], history: x.entries.map((e) => (e.cardio ? { ...e, cardio: cardioOut(e.cardio), sets: undefined } : { ...e, sets: setsOut(e.sets) })) };
  }
  const n = Math.min(50, Math.max(1, Math.round(Number(limit) || 10)));
  return {
    person: p,
    recent: workoutsOf(doc, p).slice(0, n).map(workoutOut),
    exercises: [...index.values()].map((x) => {
      const best = bestSet(x.entries.flatMap((e) => e.sets));
      return { name: x.name, settings: x.entries.find((e) => e.settings)?.settings, base_kg: x.entries.find((e) => e.base_kg != null)?.base_kg, times_done: x.entries.length, last: { date: x.entries[0].date, ...(x.entries[0].cardio ? { cardio: cardioOut(x.entries[0].cardio) } : { sets: setsOut(x.entries[0].sets) }), feel: x.entries[0].feel, notes: x.entries[0].notes, workout_note: x.entries[0].workout_note }, best_set: best && setsOut([best])[0] };
    }),
    app: `${SITE}/workouts/`,
  };
}

// Applies one diary change as the page would, signed "Claude".
async function change(body) {
  return changeDoc({ key: FITNESS_KEY, defaultDoc, normalize, applyOp }, body);
}

const EXPENSES = { key: DAILY_KEY, defaultDoc: defaultDailyDoc, normalize: normalizeDaily, applyOp: applyDailyOp };

async function changeDoc({ key, defaultDoc, normalize, applyOp }, body) {
  const doc = await updateDoc({ key, defaultDoc, normalize, by: "Claude", mutate: (d) => applyOp(d, body, "Claude") })
    .catch((err) => {
      throw err.status ? new ToolError(err.message) : err; // fail() from applyOp: a message for Claude
    });
  if (!doc) throw new ToolError("The app is busy, try again.");
  await notifyChange(key, body, "Claude", doc);
  return doc;
}

async function readExpenses() {
  const stored = await liveStore().get(DAILY_KEY, { type: "json" });
  return stored ? normalizeDaily(stored) : defaultDailyDoc();
}

const nowTime = () => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
const shiftDay = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const BRISTOL = ["", "separate hard lumps", "lumpy sausage", "sausage with cracks", "smooth soft sausage", "soft blobs", "mushy ragged pieces", "watery"];
const dollars = (cents) => Math.round(cents) / 100;

function poopOut(x) {
  return { id: x.id, date: x.date, time: x.time || null, type: x.type, looks_like: BRISTOL[x.type], note: x.note || undefined };
}

function toiletLog(doc, p, days) {
  const to = today();
  const from = shiftDay(to, -(Math.min(Math.max(Math.round(Number(days) || 7), 1), 90) - 1));
  const list = (doc.toilet ?? []).filter((x) => x.person === p && x.date >= from && x.date <= to)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.time || "").localeCompare(a.time || "") || b.t - a.t);
  const perDay = {};
  for (const x of list) perDay[x.date] = (perDay[x.date] ?? 0) + 1;
  return { person: p, from, to, visits: list.length, per_day: perDay, entries: list.map(poopOut), app: `${SITE}/toilet/` };
}

function categoryOf(doc, value) {
  const v = str(value, 40).toLowerCase();
  const cat = doc.categories.find((c) => c.id === v) ?? doc.categories.find((c) => c.name.toLowerCase() === v) ??
    doc.categories.find((c) => v && (c.name.toLowerCase().includes(v) || c.id.includes(v)));
  if (!cat) throw new ToolError(`Unknown category. Use one of: ${doc.categories.map((c) => `${c.id} (${c.name})`).join(", ")}`);
  return cat;
}

function cardOf(doc, value, owner) {
  if (!value) return null;
  const v = str(value, 80).toLowerCase();
  const byId = doc.cards.find((c) => c.id === value);
  if (byId) return byId;
  const matches = doc.cards.filter((c) => c.name.toLowerCase() === v).concat(doc.cards.filter((c) => c.name.toLowerCase().includes(v) && c.name.toLowerCase() !== v));
  const card = matches.find((c) => c.owner === owner) ?? matches[0];
  if (!card) throw new ToolError(`Unknown card. Use one of: ${doc.cards.map((c) => `${c.owner}'s ${c.name}`).join(", ") || "(no cards set up; leave card out)"}`);
  return card;
}

function expenseOut(doc, i) {
  const cat = doc.categories.find((c) => c.id === i.cat);
  const card = i.card && doc.cards.find((c) => c.id === i.card);
  return {
    id: i.id, date: i.date, kind: i.kind, amount_sgd: dollars(i.a), category: cat ? `${cat.emoji} ${cat.name}` : i.cat, note: i.note || undefined,
    ...(i.kind === "personal" ? { owner: i.owner } : { paid_by: i.paidBy, split: i.shares }),
    ...(card ? { card: `${card.owner}'s ${card.name}` } : {}),
  };
}

function expenses(doc, { from, to, person }) {
  const end = to ? dayOf(to) : today();
  const start = from ? dayOf(from) : `${end.slice(0, 8)}01`;
  const items = doc.items.filter((i) => i.date >= start && i.date <= end &&
    (!person || (i.kind === "shared" ? true : i.owner === person)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t);
  // Each person's spending: their personal expenses plus their share of shared ones.
  const spent = Object.fromEntries(doc.people.map((p) => [p, 0]));
  const byCat = {};
  for (const i of items) {
    const cat = doc.categories.find((c) => c.id === i.cat)?.name ?? i.cat;
    byCat[cat] = (byCat[cat] ?? 0) + i.a;
    if (i.kind === "personal") spent[i.owner] = (spent[i.owner] ?? 0) + i.a;
    else for (const [p, f] of Object.entries(i.shares ?? {})) spent[p] = (spent[p] ?? 0) + i.a * f;
  }
  const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, dollars(v)]));
  return {
    from: start, to: end, currency: "SGD",
    people: doc.people,
    categories: doc.categories.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji })),
    cards: doc.cards.map((c) => ({ id: c.id, name: c.name, owner: c.owner, kind: c.kind ?? "card", for_categories: c.cats })),
    total_sgd: dollars(items.reduce((s, i) => s + i.a, 0)),
    spent_per_person_sgd: round(person ? { [person]: spent[person] ?? 0 } : spent),
    per_category_sgd: round(byCat),
    expenses: items.slice(0, 200).map((i) => expenseOut(doc, i)),
    ...(items.length > 200 ? { note: `Showing the latest 200 of ${items.length}; ask for a shorter range.` } : {}),
    app: `${SITE}/daily/`,
  };
}

const foodFromTool = (f) => ({
  name: f.name, amount: f.amount ?? "", grams: f.grams, kcal: Math.round(Number(f.kcal) || 0),
  p: f.protein_g ?? 0, c: f.carbs_g ?? 0, f: f.fat_g ?? 0,
  fiber: f.fiber_g, sugar: f.sugar_g, sodium: f.sodium_mg,
  ref: f.source_url, refName: f.source, source: "claude",
  ...(f.per_100g ? { per100: { kcal: f.per_100g.kcal, p: f.per_100g.protein_g ?? 0, c: f.per_100g.carbs_g ?? 0, f: f.per_100g.fat_g ?? 0, fiber: f.per_100g.fiber_g, sugar: f.per_100g.sugar_g, sodium: f.per_100g.sodium_mg } } : {}),
  ...(Number(f.drink_ml) > 0 ? { waterMl: Math.round(Number(f.drink_ml)) } : {}),
  ...(Number(f.piece_g) > 0 ? { pieceG: Number(f.piece_g), pieceName: f.piece_name } : {}),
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

async function callTool(name, args = {}) {
  if (!hasModule(TOOL_MODULE[name])) throw new ToolError(missingMessage(TOOL_MODULE[name]));
  switch (name) {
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
    case "delete_exercise": {
      const pre = await readDoc();
      const x = pre.exercises.find((e) => e.id === args.id);
      if (!x) throw new ToolError("No exercise with that id");
      const doc = await change({ op: "deleteExercise", id: x.id });
      return { deleted: x.name, day: diary(doc, x.person, x.date) };
    }
    case "log_workout": {
      const pre = await readDoc();
      const old = args.id ? (pre.workouts ?? []).find((w) => w.id === args.id) : null;
      if (args.id && !old) throw new ToolError("No workout with that id");
      const p = old ? old.person : personOf(pre, args.person);
      const d = args.date ? dayOf(args.date) : old?.date ?? dayOf();
      const cardios = (Array.isArray(args.exercises) ? args.exercises : []).map((x) => x?.cardio).filter(Boolean);
      const cardioMin = cardios.reduce((s, c) => s + (Number(c.minutes) || 0), 0);
      const minutes = Number(args.minutes) > 0 ? Math.round(Number(args.minutes)) : cardioMin ? Math.round(cardioMin) : "";
      const kg = pre.weights.filter((w) => w.person === p && w.date <= d).sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg;
      for (const c of cardios) if (c.kcal == null || c.kcal === "") {
        const hr = hrKcal(pre, p, { hr: c.hr_avg ?? c.hrAvg, minutes: c.minutes, onDay: d }).kcal; // heart rate first, else speed
        const est = hr ?? cardioKcal(c, kg);
        if (est != null) c.kcal = est;
      }
      const hrAvg = args.hr_avg ?? (args.id ? old?.hrAvg : undefined), hrMax = args.hr_max ?? (args.id ? old?.hrMax : undefined);
      const fromHr = minutes ? hrKcal(pre, p, { hr: hrAvg, minutes, onDay: d }) : { kcal: null, missing: "" };
      let kcal = "";
      if (minutes) {
        if (args.kcal != null && args.kcal !== "") kcal = Math.round(Number(args.kcal) || 0);
        else if (fromHr.kcal != null) kcal = fromHr.kcal; // the whole workout's average heart rate
        else {
          const cardioKcalSum = cardios.reduce((s, c) => s + (Number(c.kcal) || 0), 0);
          kcal = kg || cardioKcalSum ? Math.round(cardioKcalSum + (kg ? (5 * kg * Math.max(0, minutes - cardioMin)) / 60 : 0)) : 0; // MET 5 for weight training
        }
      }
      const items = (Array.isArray(args.exercises) ? args.exercises : []).map((x) => ({
        name: x?.name, note: x?.note ?? x?.settings ?? "", baseKg: x?.base_kg ?? x?.baseKg ?? "", feel: x?.feel ?? "", comment: x?.comment ?? x?.notes ?? "",
        ...(x?.cardio ? { cardio: { ...x.cardio, hrAvg: x.cardio.hr_avg ?? x.cardio.hrAvg, hrMax: x.cardio.hr_max ?? x.cardio.hrMax } } : {}), sets: (Array.isArray(x?.sets) ? x.sets : []).map((s) => ({ reps: s?.reps, kg: s?.kg ?? "" })),
      }));
      const doc = await change({ op: "saveWorkout", id: old?.id, person: p, date: d, name: args.name ?? old?.name ?? "", minutes, kcal, hrAvg: hrAvg ?? "", hrMax: hrMax ?? "", note: args.note ?? old?.note ?? "", circuit: args.circuit ?? old?.circuit ?? false, items });
      const saved = old ? doc.workouts.find((w) => w.id === old.id) : doc.workouts.at(-1);
      const kcal_from = !minutes ? undefined : args.kcal != null && args.kcal !== "" ? "given" : fromHr.kcal != null ? "heart rate" : "estimate (MET 5 for weights, plus cardio)";
      return { saved: true, workout: workoutOut(saved), kcal_from, ...(fromHr.missing ? { note: `Set ${p}'s ${fromHr.missing} in the app's Goals to work out calories from heart rate.` } : {}), day: minutes ? diary(doc, p, d) : undefined, app: `${SITE}/workouts/` };
    }
    case "get_workouts": {
      const doc = await readDoc();
      return workouts(doc, personOf(doc, args.person), { exercise: args.exercise, limit: args.limit });
    }
    case "delete_workout": {
      const pre = await readDoc();
      const w = (pre.workouts ?? []).find((x) => x.id === args.id);
      if (!w) throw new ToolError("No workout with that id");
      await change({ op: "deleteWorkout", id: w.id });
      return { deleted: w.name || `workout on ${w.date}`, person: w.person, date: w.date };
    }
    case "log_water": {
      const pre = await readDoc();
      const p = personOf(pre, args.person);
      const d = dayOf(args.date);
      const doc = await change({ op: "addWater", person: p, date: d, ml: Math.round(Number(args.ml) || 0) });
      return { saved: true, person: p, date: d, ...water(doc, p, d) };
    }
    case "delete_water": {
      const pre = await readDoc();
      const x = (pre.water ?? []).find((w) => w.id === args.id);
      if (!x) throw new ToolError("No water entry with that id");
      const doc = await change({ op: "deleteWater", id: x.id });
      return { deleted_ml: x.ml, ...water(doc, x.person, x.date) };
    }
    case "log_poop": {
      const pre = await readDoc();
      const p = personOf(pre, args.person);
      const d = dayOf(args.date);
      if (![1, 2, 3, 4, 5, 6, 7].includes(Number(args.type))) throw new ToolError("type must be 1-7 on the Bristol stool scale");
      const time = args.time ? str(args.time, 5).padStart(5, "0") : d === today() ? nowTime() : "";
      const before = new Set((pre.toilet ?? []).map((x) => x.id));
      const doc = await change({ op: "addBowel", person: p, date: d, time, type: args.type, note: args.note ?? "" });
      const added = doc.toilet.find((x) => !before.has(x.id) && x.person === p && x.date === d);
      return { logged: added ? poopOut(added) : true, today: d === today() ? doc.toilet.filter((x) => x.person === p && x.date === d).length : undefined, recent: toiletLog(doc, p, 7).per_day };
    }
    case "get_toilet_log": {
      const doc = await readDoc();
      return toiletLog(doc, personOf(doc, args.person), args.days);
    }
    case "delete_poop": {
      const pre = await readDoc();
      const x = (pre.toilet ?? []).find((e) => e.id === args.id);
      if (!x) throw new ToolError("No toilet entry with that id");
      await change({ op: "deleteBowel", id: x.id });
      return { deleted: poopOut(x), person: x.person };
    }
    case "get_expenses": {
      const doc = await readExpenses();
      return expenses(doc, { from: args.from, to: args.to, person: args.person ? personOf(doc, args.person) : null });
    }
    case "log_expense": {
      const pre = await readExpenses();
      const kind = args.kind === "shared" ? "shared" : "personal";
      const cat = categoryOf(pre, args.category);
      const amount = Number(args.amount);
      if (!(amount > 0)) throw new ToolError("amount must be more than 0 (SGD dollars)");
      const owner = kind === "personal" ? personOf(pre, args.owner) : null;
      const paidBy = kind === "shared" && args.paid_by ? personOf(pre, args.paid_by) : null;
      const card = cardOf(pre, args.card, owner ?? paidBy);
      if (kind === "shared" && !paidBy && !card) throw new ToolError("For a shared expense, say who paid (paid_by) or which card.");
      let shares;
      if (kind === "shared" && args.split && typeof args.split === "object") {
        shares = {};
        for (const [name, f] of Object.entries(args.split)) shares[personOf(pre, name)] = Number(f);
      }
      const body = {
        op: "addItem", kind, date: dayOf(args.date), cat: cat.id, a: Math.round(amount * 100), note: args.note ?? "",
        ...(owner ? { owner } : {}), ...(paidBy ? { paidBy } : {}), ...(shares ? { shares } : {}), ...(card ? { card: card.id } : {}),
      };
      const before = new Set(pre.items.map((i) => i.id));
      const doc = await changeDoc(EXPENSES, body);
      const added = doc.items.find((i) => !before.has(i.id));
      const month = expenses(doc, { from: `${body.date.slice(0, 8)}01`, to: body.date, person: owner ?? undefined });
      return {
        logged: added ? expenseOut(doc, added) : true,
        ...(card && owner && card.owner !== owner ? { heads_up: `${card.owner}'s card paid, so ${owner} owes ${card.owner} for it.` } : {}),
        month_so_far: { from: month.from, to: month.to, spent_per_person_sgd: month.spent_per_person_sgd, per_category_sgd: month.per_category_sgd },
      };
    }
    case "delete_expense": {
      const pre = await readExpenses();
      const i = pre.items.find((x) => x.id === args.id);
      if (!i) throw new ToolError("No expense with that id");
      await changeDoc(EXPENSES, { op: "deleteItem", id: i.id });
      return { deleted: expenseOut(pre, i) };
    }
    case "find_saved_foods": {
      const doc = await readDoc();
      const q = String(args.query ?? "").toLowerCase().trim();
      const match = (f) => !q || f.name.toLowerCase().includes(q);
      const per100 = (f) => {
        const n = per100Of(f);
        const piece = pieceOf(f);
        return n ? { per_100g: { kcal: n.kcal, protein_g: n.p, carbs_g: n.c, fat_g: n.f, fiber_g: n.fiber, sugar_g: n.sugar, sodium_mg: n.sodium }, ...(piece ? { per_piece: { grams: piece.g, word: piece.word } } : {}) } : {};
      };
      const logged = uniqueFoods(doc.foods.filter(match)).slice(0, 40).map((f) => ({
        name: weightOf(f) ? cleanName(f.name) : f.name, ...per100(f),
        last: { date: f.date, amount: f.amount, grams: f.grams, kcal: f.kcal, protein_g: f.p, carbs_g: f.c, fat_g: f.f, ...(f.waterMl ? { drink_ml: f.waterMl } : {}) },
      }));
      const saved = (doc.library ?? []).filter(match).map((f) => ({
        ...per100(f),
        name: f.name, amount: f.amount, grams: f.grams, kcal: f.kcal, protein_g: f.p, carbs_g: f.c, fat_g: f.f,
        fiber_g: f.fiber, sugar_g: f.sugar, sodium_mg: f.sodium, recipe: f.recipe,
        ingredients: f.ingredients?.map((g) => ({ name: g.name, grams: g.grams, kcal: g.kcal, protein_g: g.p, carbs_g: g.c, fat_g: g.f })),
      }));
      return { saved, logged };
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
    case "gemini_nutrition":
      if (!geminiEnabled()) throw new ToolError(`Unknown tool ${name}`);
      try {
        return await geminiNutrition(args);
      } catch (err) {
        throw new ToolError(`Couldn't get numbers from Gemini (${err.message}). Use lookup_usda, lookup_open_food_facts or web search instead, and tell the person.`);
      }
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
        instructions: instructions(),
      });
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: tools() });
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
