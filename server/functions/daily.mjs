// Everyday expenses API: GET/POST /api/daily (see server/lib/shared-doc.mjs).
//
// One shared document holds two kinds of expense:
//  - "personal": someone's own spending (owner), visible to everyone;
//  - "shared": spending the two of them split. paidBy says who paid, shares says who owes
//    what fraction (e.g. { Karstin: 0.5, Lilin: 0.5 }).
// Settlements record money paid back between people. Amounts are whole cents (SGD).
//
// Cards: each belongs to one person and lists the categories it's meant for. An expense can
// say which card paid. Using someone else's card on a personal expense means owing them the
// whole amount; on a shared expense the card's owner is the one who paid.
//
// Budget check: each category belongs to one of five groups, each with a share of income
// as its benchmark (BUCKETS). Investments are tracked on their own (doc.investments), each
// counting toward debt / short-term / long-term.

import { randomUUID } from "node:crypto";
import { createDocHandler, fail, str } from "../lib/shared-doc.mjs";

export const DAILY_KEY = "daily-v1";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_CENTS = 100_000_000; // S$1,000,000
const MAX_ITEMS = 20000;

export function defaultDoc() {
  return {
    version: 0,
    schema: 1,
    updatedAt: Date.now(),
    people: ["Karstin", "Lilin"],
    categories: [
      { id: "food", name: "Food & Drinks", emoji: "🍜", bucket: "needs" },
      { id: "groceries", name: "Groceries", emoji: "🛒", bucket: "needs" },
      { id: "transport", name: "Transport", emoji: "🚇", bucket: "needs" },
      { id: "bills", name: "Bills & Home", emoji: "🧾", bucket: "needs" },
      { id: "shopping", name: "Shopping", emoji: "🛍️", bucket: "surplus" },
      { id: "health", name: "Health", emoji: "💊", bucket: "needs" },
      { id: "fun", name: "Fun", emoji: "🎬", bucket: "surplus" },
      { id: "other", name: "Other", emoji: "📦", bucket: "surplus" },
    ],
    // { id, kind: "personal" | "shared", date, cat, a: cents, note, by, t,
    //   owner (personal), paidBy + shares (shared) }
    items: [],
    // { id, name, emoji, owner, cats: [category ids it's meant for] }
    cards: [],
    // Which card each person usually uses for what: [{ what, picks: { person: card } }]
    cardGuide: structuredClone(DEFAULT_GUIDE),
    // Money paid back: { id, date, from, to, a: cents, note, by, t }
    settlements: [],
    // Money coming in (friends paying you back, winnings, pay, …)
    incomes: [],
    // Money put into investments, savings or paying off debt:
    // { id, owner, date, a, bucket: "debt" | "short" | "long", type, where, note, by, t }
    investments: [],
    // Budget check: monthly take-home pay per person (cents), used when no salary is recorded that month.
    budgetIncome: {},
    // Fixed expenses and savings for the 💰 Income tab's surplus calculator
    budget: [],
    log: [],
  };
}

// The five budget groups and their benchmark share of income.
export const BUCKETS = { needs: 0.55, surplus: 0.05, debt: 0.1, short: 0.15, long: 0.15 };
const BUCKET_NAMES = { needs: "Non-negotiables", surplus: "Surplus", debt: "Debt / investment", short: "Short-term savings", long: "Long-term savings" };
// Where the built-in categories go; any other category starts as a non-negotiable.
// Categories in a saving group (debt, short-term, long-term), like Syfe and Investment, are
// money put aside, not spending: the app leaves them out of spending and shows them under 📈 Invest.
const DEFAULT_BUCKET = { food: "needs", groceries: "needs", transport: "needs", bills: "needs", health: "needs", shopping: "surplus", fun: "surplus", other: "surplus", syfe: "long", investment: "long", investments: "long" };
const bucketOf = (value, fallback = "needs") => (value in BUCKETS ? value : fallback);

// Kinds of investment. Every investment counts toward the long-term goal.
const INVEST_TYPES = ["stocks", "robo", "fixed", "savings", "cpf", "insurance", "crypto", "other"];

const MAX_CARDS = 60;

// Older documents had no cards.
// Which card each of us usually uses for what (shown under 💳 Cards, edited in Settings).
const pick = (karstin, lilin = karstin) => ({ Karstin: karstin, Lilin: lilin });
const DEFAULT_GUIDE = [
  { what: "🍜 Dining", picks: pick("UOB Lady's Card (Food)") },
  { what: "✈️ Flights + accommodation", picks: pick("UOB Lady's Card (Travels)") },
  { what: "🚇 Daily contactless + public transport", picks: pick("UOB PPV") },
  { what: "🌏 Overseas", picks: pick("Amaze + Citi Rewards → PPV", "Amaze + Citi Rewards") },
  { what: "🛒 Online shopping", picks: pick("UOB PPV") },
  { what: "💎 Big-ticket items", picks: pick("UOB PRVI (TBC)") },
];

export function normalize(doc) {
  doc.cards ??= [];
  doc.cardGuide ??= structuredClone(DEFAULT_GUIDE);
  // Money coming in: { id, owner, date, a (cents), source, from, account (card id), note, by, t }
  doc.incomes ??= [];
  // 💰 Income tab: fixed expenses and savings set aside each month, per person:
  // { id, kind: "fixed" | "saving", owner, name, a (cents), from ("YYYY-MM"), to? ("YYYY-MM"),
  //   once (only in the month `from`), by, t }
  doc.budget ??= [];
  // Imports from other apps (e.g. Spendee): { id, source, by, t, count, total }, so one can be undone.
  doc.imports ??= [];
  // Monthly history from the spreadsheet kept before the app (one row per person and month,
  // cents): { owner, month, bank, income, ot, net, fixed, spent, saved, surplus }. bank may be null.
  doc.history ??= [];
  doc.balances ??= []; // { owner, month: "YYYY-MM", bank: cents }: bank balance at the end of a month
  doc.investments ??= [];
  for (const i of doc.investments) i.bucket = "long";
  doc.budgetIncome ??= {};
  for (const c of doc.categories) c.bucket = bucketOf(c.bucket, DEFAULT_BUCKET[c.id] ?? "needs");
  return doc;
}

const money = (cents) => `S$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function prettyDate(iso) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

function person(doc, name, what) {
  const n = str(name, 30);
  const match = doc.people.find((p) => p.toLowerCase() === n.toLowerCase());
  if (!match) fail(`Pick ${what}`);
  return match;
}

function cents(value) {
  const c = Math.round(Number(value));
  if (!Number.isFinite(c) || c <= 0 || c > MAX_CENTS) fail("Enter an amount");
  return c;
}

function date(value) {
  const d = str(value, 10);
  if (!DATE_RE.test(d)) fail("Pick a date");
  return d;
}

// Who owes what fraction of a shared expense. Missing or invalid: split equally.
function shares(doc, input) {
  const out = {};
  let total = 0;
  for (const p of doc.people) {
    const f = Number(input?.[p]);
    out[p] = Number.isFinite(f) && f >= 0 ? f : 0;
    total += out[p];
  }
  if (!(total > 0)) {
    for (const p of doc.people) out[p] = 1 / doc.people.length;
    return out;
  }
  for (const p of doc.people) out[p] /= total;
  return out;
}

// Reads an expense from the page. kind decides whose it is: an owner, or a payer and shares.
function readItem(doc, body) {
  const kind = body.kind === "shared" ? "shared" : "personal";
  const cat = doc.categories.find((c) => c.id === body.cat);
  if (!cat) fail("Pick a category");
  const item = { kind, date: date(body.date), cat: cat.id, a: cents(body.a), note: str(body.note, 80) };
  let card = null;
  if (body.card) {
    card = doc.cards.find((c) => c.id === body.card);
    if (!card) fail("That card was removed, pick another");
    item.card = card.id;
  }
  if (kind === "personal") item.owner = person(doc, body.owner, "whose expense this is");
  else Object.assign(item, { paidBy: card ? card.owner : person(doc, body.paidBy, "who paid"), shares: shares(doc, body.shares) });
  return { item, cat, card };
}

const cardName = (card) => `${card.owner}'s ${card.name}`;

export const INCOME_SOURCES = ["transfer", "gambling", "salary", "gift", "refund", "other"];
const INCOME_NAMES = { transfer: "a transfer", gambling: "winnings", salary: "pay", gift: "a gift", refund: "a refund", other: "income" };

function readIncome(doc, body) {
  const inc = {
    owner: person(doc, body.owner, "whose income this is"),
    date: date(body.date), a: cents(body.a),
    source: INCOME_SOURCES.includes(body.source) ? body.source : "other",
    from: str(body.from, 40), note: str(body.note, 80),
  };
  if (body.account) {
    if (!doc.cards.some((c) => c.id === body.account)) fail("That account was removed, pick another");
    inc.account = body.account;
  }
  if (body.payslip) inc.payslip = readPayslip(body.payslip);
  return inc;
}

// What a payslip says about the pay it explains (cents), kept with that income:
// { kind: pay|bonus|overtime, period, gross, cpf (yours), cpfEr (employer's),
//   earnings: [[name, cents]], deductions: [[name, cents]] }. Editing the income keeps it.
const PAY_KINDS = ["pay", "bonus", "overtime"];
function readPayslip(p) {
  const amount = (v) => {
    const c = Math.round(Number(v ?? 0));
    if (!Number.isFinite(c) || c < 0 || c > MAX_CENTS) fail("Check the payslip amounts");
    return c;
  };
  const lines = (list) => (Array.isArray(list) ? list : []).slice(0, 15)
    .map((l) => [str(l?.[0], 50), amount(l?.[1])]).filter(([n]) => n);
  return {
    kind: PAY_KINDS.includes(p.kind) ? p.kind : "pay",
    period: str(p.period, 40),
    gross: amount(p.gross), cpf: amount(p.cpf), cpfEr: amount(p.cpfEr),
    earnings: lines(p.earnings), deductions: lines(p.deductions),
  };
}
function readInvestment(doc, body) {
  const type = INVEST_TYPES.includes(body.type) ? body.type : "other";
  return {
    owner: person(doc, body.owner, "whose investment this is"),
    date: date(body.date), a: cents(body.a),
    bucket: "long",
    type, where: str(body.where, 40), note: str(body.note, 80),
  };
}
const describeInvestment = (i) => `${i.owner}'s ${money(i.a)} into ${i.where || "an investment"} (${BUCKET_NAMES[i.bucket].toLowerCase()})`;
const YM_RE = /^\d{4}-\d{2}$/;
const BUDGET_KINDS = { fixed: "fixed expense", insurance: "insurance", saving: "savings", investment: "investment plan" };
const MAX_BUDGET = 300;
// What an insurance line covers, to group the 🛡️ Insurance list.
const INSURANCE_CATS = ["life", "ci", "hospital", "accident", "ltc", "other"];

function month(value) {
  const m = str(value, 7);
  if (!YM_RE.test(m)) fail("Pick a month");
  return m;
}

// A fixed expense or savings line: every month from `from`, or only that month (`once`).
function readBudget(doc, body) {
  const name = str(body.name, 40);
  if (!name) fail("Give it a name, e.g. Rent");
  if (!BUDGET_KINDS[body.kind]) fail("Pick expense, insurance, savings or investment");
  const b = { kind: body.kind, owner: person(doc, body.owner, "whose this is"), name, a: body.a === 0 || body.a === "0" ? 0 : cents(body.a), from: month(body.from), once: !!body.once };
  // An amount of 0 is a line to fill in later, e.g. income tax.
  const note = str(body.note, 80); // e.g. "S$4,800 paid yearly in May"
  if (note) b.note = note;
  if (b.kind === "insurance" && INSURANCE_CATS.includes(body.cat)) b.cat = body.cat;
  return b;
}

const describeBudget = (b) => `${b.owner}'s ${BUDGET_KINDS[b.kind]} ${b.name} (${money(b.a)}${b.once ? "" : " a month"})`;

const describeIncome = (i) => `${i.owner}'s ${INCOME_NAMES[i.source]} of S$${(i.a / 100).toFixed(2)}${i.from ? ` from ${i.from}` : ""}`;

function describe(doc, item, cat) {
  const whose = item.kind === "personal" ? `${item.owner}'s` : `shared (paid by ${item.paidBy})`;
  const card = item.card && doc.cards.find((c) => c.id === item.card);
  return `${money(item.a)} ${whose} ${cat.emoji} ${cat.name} on ${prettyDate(item.date)}` +
    `${card ? ` with ${cardName(card)}` : ""}${item.note ? ` (${item.note})` : ""}`;
}

// A card from the page: name, emoji, owner and the categories it's for.
function readCard(doc, body) {
  const name = str(body.name, 40);
  if (!name) fail("Give the card a name");
  const cats = [...new Set((Array.isArray(body.cats) ? body.cats : []).filter((id) => doc.categories.some((c) => c.id === id)))];
  // kind: "card" (credit/debit card) or "account" (a bank account, PayNow, e-wallet, …)
  const kind = body.kind === "account" ? "account" : "card";
  return { name, kind, emoji: str(body.emoji, 8) || (kind === "account" ? "🏦" : "💳"), owner: person(doc, body.owner, "whose card this is"), cats };
}

export function applyOp(doc, body, by) {
  switch (body.op) {
    case "updateCardGuide": {
      const rows = (Array.isArray(body.rows) ? body.rows : []).slice(0, 30).map((r) => ({
        what: str(r?.what, 60),
        picks: Object.fromEntries(doc.people.map((p) => [p, str(r?.picks?.[p], 80)])),
      })).filter((r) => r.what || Object.values(r.picks).some(Boolean));
      doc.cardGuide = rows;
      return `updated which card to use for what (${rows.length} row${rows.length === 1 ? "" : "s"})`;
    }

    case "importItems": {
      // A batch of personal expenses from another app's export, e.g. Spendee. Rows whose
      // key was imported before are skipped, so importing the same file twice is safe.
      const source = str(body.source, 30) || "import";
      const owner = person(doc, body.owner, "whose expenses these are");
      const rows = Array.isArray(body.items) ? body.items.slice(0, 2000) : [];
      if (!rows.length) fail("Nothing to import");
      const seen = new Set(doc.items.map((i) => i.importKey).filter(Boolean));
      const batch = str(body.batch, 60) || randomUUID();
      const t = Date.now();
      let count = 0, total = 0;
      for (const r of rows) {
        const key = str(r.key, 200);
        if (key && seen.has(key)) continue;
        if (doc.items.length >= MAX_ITEMS) fail("Too many expenses");
        const cat = doc.categories.find((c) => c.id === r.cat);
        if (!cat) fail(`Pick a category for ${str(r.from, 40) || "every row"}`);
        const item = { id: randomUUID(), kind: "personal", owner, date: date(r.date), cat: cat.id, a: cents(r.a), note: str(r.note, 80), by, t, src: source, importBatch: batch };
        if (key) { item.importKey = key; seen.add(key); }
        doc.items.push(item);
        count++;
        total += item.a;
      }
      if (!count) return null;
      const entry = doc.imports.find((x) => x.id === batch);
      if (entry) Object.assign(entry, { count: entry.count + count, total: entry.total + total });
      else doc.imports.push({ id: batch, source, by, owner, t, count, total });
      doc.imports = doc.imports.slice(-20);
      return `imported ${count} of ${owner}'s expenses (${money(total)}) from ${source}`;
    }

    case "undoImport": {
      const entry = doc.imports.find((x) => x.id === body.id);
      if (!entry) return null;
      const before = doc.items.length;
      doc.items = doc.items.filter((i) => i.importBatch !== entry.id);
      doc.imports = doc.imports.filter((x) => x !== entry);
      return `undid the ${entry.source} import (${before - doc.items.length} expenses removed)`;
    }

    case "addBudget": {
      if (doc.budget.length >= MAX_BUDGET) fail("Too many fixed expenses and savings");
      const b = readBudget(doc, body);
      doc.budget.push({ id: randomUUID(), ...b, by, t: Date.now() });
      return `added ${describeBudget(b)}`;
    }

    case "updateBudget": {
      const old = doc.budget.find((b) => b.id === body.id);
      if (!old) fail("This was deleted by someone else", 409);
      delete old.note;
      Object.assign(old, readBudget(doc, body), { editedBy: by, editedAt: Date.now() });
      if (old.once || (old.to && old.to < old.from)) delete old.to;
      return `edited ${describeBudget(old)}`;
    }

    // A monthly line that ends: it still counts up to and including `to`, not after.
    case "stopBudget": {
      const old = doc.budget.find((b) => b.id === body.id);
      if (!old) return null;
      const to = month(body.to);
      if (to < old.from) fail("It starts after that month, so delete it instead");
      old.to = to;
      return `stopped ${describeBudget(old)} after ${new Date(`${to}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`;
    }

    // Many fixed lines at once, e.g. from a spreadsheet: one log line for the lot.
    case "addBudgets": {
      const rows = Array.isArray(body.lines) ? body.lines.slice(0, 100) : [];
      if (!rows.length) fail("Nothing to add");
      if (doc.budget.length + rows.length > MAX_BUDGET) fail("Too many fixed expenses and savings");
      const lines = rows.map((r) => readBudget(doc, r));
      const t = Date.now();
      for (const b of lines) doc.budget.push({ id: randomUUID(), ...b, by, t });
      const owners = [...new Set(lines.map((b) => b.owner))].join(" and ");
      return `added ${lines.length} fixed expenses, insurance, savings and investment plans for ${owners} (${money(lines.reduce((s, b) => s + b.a, 0))} a month)`;
    }

    // Monthly history rows (from a spreadsheet), added or replaced by person and month.
    case "importHistory": {
      const owner = person(doc, body.owner, "whose history this is");
      const rows = Array.isArray(body.rows) ? body.rows.slice(0, 600) : [];
      if (!rows.length) fail("Nothing to import");
      const amt = (v, nullable) => {
        if (v === null || v === undefined || v === "") { if (nullable) return null; fail("Missing an amount"); }
        const c = Math.round(Number(v));
        if (!Number.isFinite(c) || Math.abs(c) > MAX_CENTS * 10) fail("An amount is out of range");
        return c;
      };
      let added = 0, replaced = 0;
      for (const r of rows) {
        const row = { owner, month: month(r.month), bank: amt(r.bank, true), income: amt(r.income), ot: amt(r.ot ?? 0), net: amt(r.net),
          fixed: amt(r.fixed), spent: amt(r.spent), saved: amt(r.saved), surplus: amt(r.surplus) };
        // Savings and investment plan premiums that the spreadsheet counted inside fixed.
        const plans = amt(r.plans ?? 0);
        if (plans > 0 && plans <= row.fixed) row.plans = plans;
        const n = doc.history.findIndex((h) => h.owner === owner && h.month === row.month);
        if (n >= 0) { doc.history[n] = row; replaced++; } else { doc.history.push(row); added++; }
      }
      doc.history.sort((a, b) => a.month.localeCompare(b.month) || a.owner.localeCompare(b.owner));
      return `imported ${owner}'s monthly history (${added} months added${replaced ? `, ${replaced} updated` : ""})`;
    }

    // Bank balance at the end of a month (from a statement); bank null or blank clears it.
    case "setBank": {
      const owner = person(doc, body.owner, "whose bank balance this is");
      const m = month(body.month);
      doc.balances = doc.balances.filter((b) => !(b.owner === owner && b.month === m));
      if (body.bank === null || body.bank === undefined || body.bank === "") return `cleared ${owner}'s bank balance for ${m}`;
      const bank = Math.round(Number(body.bank));
      if (!Number.isFinite(bank) || Math.abs(bank) > MAX_CENTS * 10) fail("Enter a bank balance");
      doc.balances.push({ owner, month: m, bank });
      doc.balances.sort((a, b) => a.month.localeCompare(b.month) || a.owner.localeCompare(b.owner));
      return `set ${owner}'s bank balance for ${m} to ${money(bank)}`;
    }

    case "deleteHistory": {
      const before = doc.history.length;
      doc.history = doc.history.filter((h) => !(h.owner === body.owner && h.month === body.month));
      return before === doc.history.length ? null : `removed ${body.owner}'s history for ${body.month}`;
    }

    case "deleteBudget": {
      const old = doc.budget.find((b) => b.id === body.id);
      if (!old) return null;
      doc.budget = doc.budget.filter((b) => b !== old);
      return `removed ${describeBudget(old)}`;
    }

    case "addIncome": {
      if (doc.incomes.length >= MAX_ITEMS) fail("Too many entries");
      const inc = readIncome(doc, body);
      doc.incomes.push({ id: randomUUID(), ...inc, by, t: Date.now() });
      return `added ${describeIncome(inc)}`;
    }

    case "updateIncome": {
      const old = doc.incomes.find((i) => i.id === body.id);
      if (!old) fail("This income was deleted by someone else", 409);
      const next = readIncome(doc, body);
      if (!next.account) delete old.account;
      Object.assign(old, next, { editedBy: by, editedAt: Date.now() });
      return `edited ${describeIncome(old)}`;
    }

    case "deleteIncome": {
      const old = doc.incomes.find((i) => i.id === body.id);
      if (!old) return null;
      doc.incomes = doc.incomes.filter((i) => i !== old);
      return `removed ${describeIncome(old)}`;
    }

    case "addInvestment": {
      if (doc.investments.length >= MAX_ITEMS) fail("Too many entries");
      const inv = readInvestment(doc, body);
      doc.investments.push({ id: randomUUID(), ...inv, by, t: Date.now() });
      return `added ${describeInvestment(inv)}`;
    }

    case "updateInvestment": {
      const old = doc.investments.find((i) => i.id === body.id);
      if (!old) fail("This investment was deleted by someone else", 409);
      Object.assign(old, readInvestment(doc, body), { editedBy: by, editedAt: Date.now() });
      return `edited ${describeInvestment(old)}`;
    }

    case "deleteInvestment": {
      const old = doc.investments.find((i) => i.id === body.id);
      if (!old) return null;
      doc.investments = doc.investments.filter((i) => i !== old);
      return `removed ${describeInvestment(old)}`;
    }

    case "setBudgetIncome": {
      // Monthly take-home pay per person, in cents (0 or blank: not set).
      const income = {};
      for (const p of doc.people) {
        const c = Math.round(Number(body.income?.[p]));
        if (Number.isFinite(c) && c > 0 && c <= MAX_CENTS) income[p] = c;
      }
      doc.budgetIncome = income;
      return `updated the monthly incomes for the budget check`;
    }

    case "addItem": {
      if (doc.items.length >= MAX_ITEMS) fail("Too many expenses");
      const { item, cat } = readItem(doc, body);
      doc.items.push({ id: randomUUID(), ...item, by, t: Date.now() });
      return `added ${describe(doc, item, cat)}`;
    }

    case "updateItem": {
      const old = doc.items.find((i) => i.id === body.id);
      if (!old) fail("This expense was deleted by someone else", 409);
      const { item, cat } = readItem(doc, { ...body, kind: body.kind ?? old.kind });
      for (const k of ["owner", "paidBy", "shares", "card"]) delete old[k];
      Object.assign(old, item, { editedBy: by, editedAt: Date.now() });
      return `edited ${describe(doc, old, cat)}`;
    }

    case "deleteItem": {
      const item = doc.items.find((i) => i.id === body.id);
      if (!item) return null;
      doc.items = doc.items.filter((i) => i !== item);
      const cat = doc.categories.find((c) => c.id === item.cat) ?? { emoji: "", name: "an expense" };
      return `deleted ${describe(doc, item, cat)}`;
    }

    case "addSettlement": {
      const from = person(doc, body.from, "who paid back");
      const to = person(doc, body.to, "who was paid back");
      if (from === to) fail("Pick two different people");
      const s = { id: randomUUID(), date: date(body.date), from, to, a: cents(body.a), note: str(body.note, 80), by, t: Date.now() };
      doc.settlements.push(s);
      return `recorded ${from} paying ${to} ${money(s.a)}`;
    }

    case "deleteSettlement": {
      const s = doc.settlements.find((x) => x.id === body.id);
      if (!s) return null;
      doc.settlements = doc.settlements.filter((x) => x !== s);
      return `removed the ${money(s.a)} payment from ${s.from} to ${s.to}`;
    }

    case "updateSettings": {
      const people = [...new Set((body.people ?? []).map((p) => str(p, 30)).filter(Boolean))];
      if (people.length < 1 || people.length > 6) fail("Add between one and six people");
      // Renaming keeps each person's expenses: names are mapped by position.
      const renames = new Map(doc.people.map((p, n) => [p, people[n]]).filter(([a, b]) => b && a !== b));
      const rename = (p) => renames.get(p) ?? p;
      for (const i of doc.items) {
        if (i.owner) i.owner = rename(i.owner);
        if (i.paidBy) i.paidBy = rename(i.paidBy);
        if (i.shares) i.shares = Object.fromEntries(Object.entries(i.shares).map(([p, f]) => [rename(p), f]));
      }
      for (const s of doc.settlements) Object.assign(s, { from: rename(s.from), to: rename(s.to) });
      for (const g of doc.cardGuide ?? []) g.picks = Object.fromEntries(Object.entries(g.picks ?? {}).map(([p, v]) => [rename(p), v]));
      for (const c of doc.cards) c.owner = rename(c.owner);
      for (const x of [...doc.incomes, ...doc.budget, ...doc.investments, ...doc.history, ...doc.balances]) x.owner = rename(x.owner);
      doc.budgetIncome = Object.fromEntries(Object.entries(doc.budgetIncome).map(([p, v]) => [rename(p), v]));
      doc.people = people;
      return `updated the people to ${people.join(" and ")}`;
    }

    case "addCategory": {
      const name = str(body.name, 40);
      if (!name) fail("Give the category a name");
      if (doc.categories.length >= 30) fail("Too many categories");
      const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cat";
      let id = base;
      for (let n = 2; doc.categories.some((c) => c.id === id); n++) id = `${base}-${n}`;
      doc.categories.push({ id, name, emoji: str(body.emoji, 8) || "💸", bucket: bucketOf(body.bucket) });
      return `added the category ${name}`;
    }

    case "editCategory": {
      const cat = doc.categories.find((c) => c.id === body.id);
      if (!cat) fail("That category was removed");
      cat.name = str(body.name, 40) || cat.name;
      cat.emoji = str(body.emoji, 8) || cat.emoji;
      const bucket = bucketOf(body.bucket, cat.bucket);
      if (bucket !== cat.bucket) {
        cat.bucket = bucket;
        return `moved ${cat.emoji} ${cat.name} to ${BUCKET_NAMES[bucket]}`;
      }
      return `renamed a category to ${cat.emoji} ${cat.name}`;
    }

    case "removeCategory": {
      const cat = doc.categories.find((c) => c.id === body.id);
      if (!cat) return null;
      const used = doc.items.filter((i) => i.cat === cat.id).length;
      if (used) fail(`${cat.name} has ${used} expense${used === 1 ? "" : "s"}, so it can't be removed`);
      doc.categories = doc.categories.filter((c) => c !== cat);
      for (const card of doc.cards) card.cats = card.cats.filter((id) => id !== cat.id);
      return `removed the category ${cat.name}`;
    }

    case "addCard": {
      if (doc.cards.length >= MAX_CARDS) fail("Too many cards");
      const card = { id: randomUUID(), ...readCard(doc, body) };
      if (body.id && /^[\w-]{8,60}$/.test(body.id) && !doc.cards.some((c) => c.id === body.id)) card.id = body.id; // picture already saved under this id
      const art = str(body.art, 40);
      if (art) card.art = art;
      doc.cards.push(card);
      return `added the card ${cardName(card)}`;
    }

    case "editCard": {
      const card = doc.cards.find((c) => c.id === body.id);
      if (!card) fail("That card was removed");
      const next = readCard(doc, body);
      if (next.owner !== card.owner && doc.items.some((i) => i.card === card.id)) {
        fail(`${cardName(card)} has expenses on it, so its owner can't change. Add a new card instead.`);
      }
      Object.assign(card, next);
      if (body.art !== undefined) { // version of the card's picture (see card-art.mjs); "" when removed
        const art = str(body.art, 40);
        if (art) card.art = art;
        else delete card.art;
      }
      return `updated the card ${cardName(card)}`;
    }

    case "removeCard": {
      const card = doc.cards.find((c) => c.id === body.id);
      if (!card) return null;
      const used = doc.items.filter((i) => i.card === card.id).length;
      if (used) fail(`${cardName(card)} has ${used} expense${used === 1 ? "" : "s"}, so it can't be removed`);
      doc.cards = doc.cards.filter((c) => c !== card);
      return `removed the card ${cardName(card)}`;
    }

    default:
      fail("Unknown operation");
  }
}

export default createDocHandler({
  key: DAILY_KEY,
  defaultDoc,
  normalize,
  applyOp,
  busyMessage: "The tracker is busy, please try again.",
});

export const config = { module: "expenses", path: "/api/daily" };
