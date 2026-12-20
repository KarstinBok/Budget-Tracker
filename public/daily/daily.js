// Everyday expenses – client for /daily/ (netlify/functions/daily.mjs, /api/daily).
// Two screens on one page: 👤 Personal (each person's own spending, visible to both) and
// 🤝 Shared (spending that is split, with who owes whom). Changes sync live like the
// Japan trip tracker; amounts are whole cents in SGD. Expenses can say which card paid:
// using the other person's card on your own expense means paying them back.

import {
  $, esc, store, localToday, fmtDay, timeAgo, toast, downloadFile,
  myName, setupIdentity, createSync, launchAction, returnHomeAfter, fetchJson, postJson, checkIdentity, setupAddMenu,
} from "/common.js";
import { borrowedOf, settleUp, isSavingItem, spendingItems } from "/calc.js";

let doc = null;
let screen = "personal";
let month = localToday().slice(0, 7); // "YYYY-MM"
let filter = store.get("daily.filter") || ""; // personal screen: a person, or "all"
let openCell = null; // { date, cat } dropped down in the table; cat null = whole day
let editing = null; // expense being edited in the dialog
let view = "home";
let chartEnd = null; // last month in the 6-month chart, when paged back with ‹ › // 🏠 home (spending by day) or 📊 overview (cards, summary, table)
let gridFrom = null; // earliest day the table shows, when a date further back was picked
let gridToTop = true; // next table render scrolls back to today
let cardTouched = false; // the card was picked by hand in the open dialog, so don't suggest one

const sync = createSync({
  path: "/api/daily",
  schema: 1,
  onDoc(next) {
    checkIdentity(next.people);
    doc = next;
    render();
    quickAction();
  },
});

// From the home page: /daily/?add=personal|shared|income|payment opens that dialog straight away.
function quickAction() {
  const action = launchAction();
  const dlg = startAdd(action);
  if (dlg) returnHomeAfter(dlg);
}

// Opens the dialog for an expense, shared expense, income, payment or investment, on the right screen;
// returns that dialog. Used by the home page's quick adds and the ＋ menu here.
function startAdd(action) {
  if (!doc) return null;
  if (action === "invest") { openInvest(); return $("#investDlg"); }
  const to = action === "income" ? "personal" : action === "payment" ? "shared" : action;
  if (to !== "personal" && to !== "shared") return null;
  if (screen !== to) {
    history.replaceState(null, "", `${location.pathname}#${to}`);
    screen = to;
    render();
  }
  if (action === "income") { openIncome(); return $("#incomeDlg"); }
  if (action === "payment") { $("#settleBtn").click(); return $("#settleDlg"); }
  openAdd();
  return $("#addDlg");
}

setupAddMenu($("#addFab"), $("#addMenu"), (pill) => startAdd(pill.dataset.quick));

// ---------------------------------------------------------------- formatting

const twoDp = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const money = (c) => `S$${twoDp.format(c / 100)}`;
// Table cells: the exact amount, plus a whole-dollar form the phone layout shows instead.
const cell = (c) => `<span class="n-full">${twoDp.format(c / 100)}</span><span class="n-short">${whole.format(c / 100)}</span>`;

// "12.50", "$12.5", "S$ 12" -> 1250 cents, or NaN.
function parseCents(text) {
  const t = String(text).replace(/S?\$|,|\s/gi, "");
  return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : NaN;
}

const monthName = (ym, opts = { month: "long", year: "numeric" }) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });

function shiftMonth(ym, by) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

function daysOf(ym) {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = localToday();
  const days = [];
  for (let d = 1; d <= last; d++) {
    const iso = `${ym}-${String(d).padStart(2, "0")}`;
    if (iso <= today) days.push(iso);
  }
  return days.reverse(); // newest first
}

// ---------------------------------------------------------------- people

const norm = (s) => (s ?? "").toLowerCase().replace(/\s+/g, "");
// The listed person this device's name belongs to ("Karstin Bok" -> Karstin).
function me() {
  const n = norm(myName());
  return doc.people.find((p) => n && (norm(p) === n || n.startsWith(norm(p)) || norm(p).startsWith(n))) ?? null;
}

const cardOf = (id) => (id && doc.cards.find((c) => c.id === id)) || null;
const cardLabel = (c) => `${c.emoji} ${c.owner}'s ${c.name}`;
// A personal expense paid with someone else's card: who owes whom.
const borrowed = (i) => borrowedOf(doc, i);

const catOf = (id) => doc.categories.find((c) => c.id === id) ?? { id, name: "Other", emoji: "📦" };

// ---------------------------------------------------------------- data

// The expenses this screen shows for a month.
// Expenses in a saving group's category (e.g. Syfe, Investment) are investments, not
// spending: they're left out here and shown under 📈 Invest.
function itemsFor(ym, who = filter) {
  return spendingItems(doc).filter((i) => i.kind === screen && i.date.startsWith(ym) &&
    (screen === "shared" || who === "all" || i.owner === who));
}

const sum = (items) => items.reduce((s, i) => s + i.a, 0);

// Money that came in for a month (personal screen only).
const INCOME_SOURCES = [["transfer", "🤝", "Transfer from a friend"], ["gambling", "🎰", "Gambling winnings"], ["salary", "💼", "Salary / pay"],
  ["gift", "🎁", "Gift"], ["refund", "↩️", "Refund"], ["other", "💰", "Other"]];
const incomeSource = (id) => INCOME_SOURCES.find((x) => x[0] === id) ?? INCOME_SOURCES.at(-1);
function incomesFor(ym, who = filter) {
  if (screen !== "personal") return [];
  return (doc.incomes ?? []).filter((i) => i.date.startsWith(ym) && (who === "all" || i.owner === who));
}

// The five budget groups, each with its benchmark share of income. "spend" groups are
// limits (going over is overspending); "save" groups are targets to reach.
const BUCKETS = [
  { id: "needs", pct: 0.55, emoji: "🏠", name: "Non-negotiables", kind: "spend", hint: "Food, groceries, transport, bills, health" },
  { id: "surplus", pct: 0.05, emoji: "🎉", name: "Surplus", kind: "spend", hint: "Shopping, fun and other wants" },
  { id: "debt", pct: 0.1, emoji: "💳", name: "Debt", kind: "save", hint: "Paying off debt, or investing if there's no debt" },
  { id: "short", pct: 0.15, emoji: "🐷", name: "Short-term savings / investment", kind: "save", hint: "Short-term savings, e.g. an emergency fund (investments count as long-term)" },
  { id: "long", pct: 0.15, emoji: "🌱", name: "Long-term savings / investment", kind: "save", hint: "Every investment, including Syfe and the Investment category" },
];
const SAVE_BUCKETS = BUCKETS.filter((b) => b.kind === "save");
const bucketOfCat = (id) => doc.categories.find((c) => c.id === id)?.bucket ?? "needs";

// Kinds of investment. Every investment counts toward the 🌱 long-term goal.
const INVEST_TYPES = [
  ["stocks", "📈", "Stocks & ETFs"], ["robo", "🤖", "Robo-advisor"], ["fixed", "🏦", "Fixed deposit / T-bills / SSB"],
  ["savings", "💰", "Savings account"], ["cpf", "🧓", "CPF / SRS top-up"], ["insurance", "🛡️", "Insurance (endowment / ILP)"],
  ["crypto", "🪙", "Crypto"], ["other", "📦", "Other"],
];
const investType = (id) => INVEST_TYPES.find((x) => x[0] === id) ?? INVEST_TYPES.at(-1);

const peopleIn = (who) => (who === "all" ? doc.people : doc.people.includes(who) ? [who] : doc.people);

// A person's income for the budget check in a month: the salary recorded that month (or,
// with none recorded, the take-home pay set in Settings), plus gifts, winnings and other
// income. Transfers and refunds are money paid back, so they don't count.
function budgetIncome(ym, who = filter) {
  let total = 0, fromSettings = false;
  for (const p of peopleIn(who)) {
    const rec = (doc.incomes ?? []).filter((i) => i.owner === p && i.date.startsWith(ym));
    const salary = sum(rec.filter((i) => i.source === "salary"));
    const extra = sum(rec.filter((i) => ["gambling", "gift", "other"].includes(i.source)));
    const set = doc.budgetIncome?.[p] ?? 0;
    if (!salary && set) fromSettings = true;
    total += (salary || set) + extra;
  }
  return { total, fromSettings };
}

// What went into each budget group in a month: own expenses, each person's share of shared
// expenses, and investments. { bucketId: { total, parts: [{ label, a }] } }
function budgetActuals(ym, who = filter) {
  const ps = peopleIn(who);
  const out = Object.fromEntries(BUCKETS.map((b) => [b.id, { total: 0, parts: new Map() }]));
  const add = (bucket, key, label, a) => {
    if (!a) return;
    const g = out[bucket] ?? out.needs;
    g.total += a;
    const part = g.parts.get(key) ?? { label, a: 0 };
    part.a += a;
    g.parts.set(key, part);
  };
  for (const i of doc.items) {
    if (!i.date.startsWith(ym)) continue;
    const a = i.kind === "personal" ? (ps.includes(i.owner) ? i.a : 0) : ps.reduce((s, p) => s + i.a * (i.shares?.[p] ?? 0), 0);
    const c = catOf(i.cat);
    add(bucketOfCat(i.cat), `c:${c.id}`, `${c.emoji} ${c.name}`, a);
  }
  // Fixed lines from 💰 Income: expenses and insurance are non-negotiables, savings short-term,
  // investment plans long-term.
  const LINE_BUCKET = { fixed: "needs", insurance: "needs", saving: "short", investment: "long" };
  for (const b of doc.budget ?? []) {
    if (!ps.includes(b.owner) || !budgetApplies(b, ym)) continue;
    const [emoji, , label] = BUDGET_KINDS[b.kind] ?? BUDGET_KINDS.fixed;
    add(LINE_BUCKET[b.kind] ?? "needs", `b:${b.kind}`, `${emoji} ${label}`, b.a);
  }
  for (const i of doc.investments ?? []) {
    if (!i.date.startsWith(ym) || !ps.includes(i.owner)) continue;
    const [id, emoji, name] = investType(i.type);
    add(i.bucket, `i:${id}`, `${emoji} ${name}`, i.a);
  }
  for (const g of Object.values(out)) g.parts = [...g.parts.values()].sort((a, b) => b.a - a.a);
  return out;
}

// Who owes whom over all time (shared expenses, borrowed cards and payments).
const balances = () => settleUp(doc);

// ---------------------------------------------------------------- rendering

function render() {
  if (!doc) return;
  if (filter !== "all" && !doc.people.includes(filter)) filter = me() ?? "all";
  for (const el of document.querySelectorAll("[data-only]")) el.hidden = el.dataset.only !== screen && !(view === "invest" && el.id === "personFilter");
  for (const a of document.querySelectorAll(".screen-tabs a")) {
    a.classList.toggle("active", a.dataset.screen === screen);
    if (a.dataset.screen === screen) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if ($(".fold-tab.active")?.hidden) openFold(null);
  document.body.dataset.view = view;
  const navOn = view;
  for (const b of document.querySelectorAll("[data-view-btn]")) b.classList.toggle("active", b.dataset.viewBtn === navOn);

  $("#subtitle").textContent = screen === "personal" ? "What each of us spends" : `Split between ${doc.people.join(" and ")}`;
  $("#monthTitle").textContent = monthName(month);
  $("#nextMonth").disabled = month >= localToday().slice(0, 7);
  $("#tableTitle").textContent = screen === "personal" ? "Daily spending" : "Shared spending";

  $("#personFilter").innerHTML = [...doc.people, "all"].map((p) => `<label><input type="radio" name="who" value="${esc(p)}"
    ${p === filter ? "checked" : ""} /><span>${p === "all" ? "Both" : esc(p)}</span></label>`).join("");

  const items = itemsFor(month);
  renderCards(items);
  renderFlow(items);
  renderSettle();
  renderCardGuide();
  renderCardList();
  renderGrid();
  renderSummary(items);
  renderLog();
  renderPayments();
  renderBudget();
  renderInvest();
  renderIncomeTab();
  $(".fab").setAttribute("aria-label", view === "invest" ? "Add investment" : "Add expense");
  if ($("#settingsDlg").open) renderSettings();
}

// ---------------------------------------------------------------- budget check (📊 Overview)

function renderBudget() {
  if (screen !== "personal") return;
  const { total: income, fromSettings } = budgetIncome(month);
  const act = budgetActuals(month);
  const current = month === thisMonth();
  const who = filter === "all" ? "both of you" : filter;
  const pctOf = (a) => (income ? `${Math.round((a / income) * 100)}% of income` : "");
  const rows = BUCKETS.map((b) => {
    const a = act[b.id].total;
    const bench = income * b.pct;
    let status = "", cls = "todo", ratio = bench ? a / bench : 0;
    if (!income) status = "—";
    else if (b.kind === "spend") {
      if (a > bench) [status, cls] = [`⚠️ Over by ${money(a - bench)}`, "over"];
      else if (ratio >= 0.9) [status, cls] = [`${money(bench - a)} left`, "near"];
      else [status, cls] = [`✅ ${money(bench - a)} left`, "ok"];
    } else if (a >= bench) [status, cls] = [`✅ On target${a > bench ? ` (+${money(a - bench)})` : ""}`, "ok"];
    else if (current) [status, cls] = [`${money(bench - a)} to go`, "todo"];
    else [status, cls] = [`Short by ${money(bench - a)}`, "near"];
    const meterCls = b.kind === "spend" ? (ratio > 1 ? " over" : ratio >= 0.9 ? " near" : "") : "";
    const parts = act[b.id].parts.slice(0, 6).map((x) => `${esc(x.label)} ${money(x.a)}`).join(" · ");
    return `<tr class="b-${b.kind}">
      <th scope="row"><span class="b-name"><span>${b.emoji} ${esc(b.name)}</span><small>${Math.round(b.pct * 100)}% of income${b.id === "debt" ? " · investment if no debt" : ""}</small></span>
        ${parts ? `<span class="b-cats">${parts}</span>` : ""}</th>
      <td>${income ? money(bench) : "—"}</td>
      <td><b>${money(a)}</b>${income ? `<br><small>${pctOf(a)}</small><div class="meter${meterCls}"><span style="width:${Math.min(ratio, 1) * 100}%"></span></div>
        <span class="b-status b-inline ${cls}">${status}</span>` : ""}</td>
      <td class="b-st"><span class="b-status ${cls}">${status}</span></td>
    </tr>`;
  }).join("");
  const spent = BUCKETS.filter((b) => b.kind === "spend").reduce((s, b) => s + act[b.id].total, 0);
  const saved = SAVE_BUCKETS.reduce((s, b) => s + act[b.id].total, 0);
  const left = income - spent - saved;
  const foot = income ? `<tr><th scope="row">Total<br><small>Spent ${money(spent)} · saved ${money(saved)}</small></th><td>${money(income)}</td><td>${money(spent + saved)}<br><small>${pctOf(spent + saved)}</small>
    <span class="b-status b-inline ${left < 0 ? "over" : "todo"}">${left < 0 ? `⚠️ ${money(-left)} over income` : `${money(left)} not yet used`}</span></td>
    <td class="b-st"><span class="b-status ${left < 0 ? "over" : "todo"}">${left < 0 ? `⚠️ ${money(-left)} more than income` : `${money(left)} not yet used`}</span></td></tr>` : "";
  $("#budgetTable").innerHTML = `
    <thead><tr><th scope="col">Group</th><th scope="col">Benchmark</th><th scope="col">Actual</th><th scope="col" class="b-st">Status</th></tr></thead>
    <tbody>${rows}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ""}`;
  $("#budgetNote").textContent = income
    ? `${monthName(month)} · ${who} · income ${money(income)}${fromSettings ? " (take-home pay from Settings where no salary was recorded)" : ""}. Shared expenses count at each person's share; investments come from 📈 Invest.`
    : `No income for ${monthName(month)} yet. Record your salary as 💰 Income, or set your monthly take-home pay under ⚙️ Income & groups, to compare against the benchmarks.`;
}
$("#budgetSettings").addEventListener("click", () => {
  if (!doc) return;
  renderSettings();
  $("#settingsDlg").showModal();
  $("#budgetHeading").scrollIntoView({ block: "start" });
});

// ---------------------------------------------------------------- 📈 invest

// Everything put into investments: entries made under 📈 Invest, plus expenses in a saving
// group's category (e.g. Syfe, Investment), counted at the chosen people's share.
function investEntries(who = filter) {
  const ps = peopleIn(who);
  const out = [];
  for (const i of doc.investments ?? []) {
    if (!ps.includes(i.owner)) continue;
    const [id, emoji, name] = investType(i.type);
    out.push({ key: `i:${id}`, emoji, name, a: i.a, date: i.date, t: i.t, bucket: i.bucket, owner: i.owner, where: i.where, note: i.note, inv: i });
  }
  for (const i of doc.items) {
    if (!isSavingItem(doc, i)) continue;
    const a = i.kind === "personal" ? (ps.includes(i.owner) ? i.a : 0) : ps.reduce((s, p) => s + i.a * (i.shares?.[p] ?? 0), 0);
    if (!a) continue;
    const c = catOf(i.cat);
    out.push({ key: `c:${c.id}`, emoji: c.emoji, name: c.name, a, date: i.date, t: i.t, bucket: c.bucket, owner: i.owner ?? "Shared", where: cardOf(i.card)?.name ?? "", note: i.note, item: i });
  }
  // 📈 Investment plans from 💰 Income: one entry for each month they count in, up to now.
  for (const b of doc.budget ?? []) {
    if (b.kind !== "investment" || !ps.includes(b.owner)) continue;
    const last = b.once ? b.from : [b.to, thisMonth()].filter(Boolean).sort()[0];
    for (let m = b.from; m <= last; m = shiftMonth(m, 1)) {
      out.push({ key: `b:${b.name}`, emoji: "📈", name: b.name, a: b.a, date: `${m}-01`, t: b.t, bucket: "long", owner: b.owner, where: "Monthly plan", note: b.note, line: b });
    }
  }
  return out;
}

function renderInvest() {
  const all = investEntries();
  const inMonth = all.filter((i) => i.date.startsWith(month));
  const year = month.slice(0, 4);
  const inYear = all.filter((i) => i.date.startsWith(year) && i.date.slice(0, 7) <= month);
  const who = filter === "all" ? "Both of you" : filter;
  const last = sum(all.filter((i) => i.date.startsWith(shiftMonth(month, -1))));
  $("#i1Label").textContent = `${who} · ${monthName(month, { month: "short" })}`;
  $("#i1").textContent = money(sum(inMonth));
  $("#i1Sub").textContent = `${inMonth.length} entr${inMonth.length === 1 ? "y" : "ies"} · ${monthName(shiftMonth(month, -1), { month: "short" })}: ${money(last)}`;

  const { total: income } = budgetIncome(month);
  const act = budgetActuals(month);
  const target = income * SAVE_BUCKETS.reduce((s, b) => s + b.pct, 0);
  const put = SAVE_BUCKETS.reduce((s, b) => s + act[b.id].total, 0);
  $("#i2").textContent = income ? money(target) : "—";
  $("#i2Sub").textContent = income ? `40% of income · ${Math.round((put / target) * 100)}% reached${put < target ? `, ${money(target - put)} to go` : " ✅"}` : "Add income to set a target";
  $("#i2Meter").querySelector("span").style.width = `${income ? Math.min(put / target, 1) * 100 : 0}%`;

  const monthsSoFar = Number(month.slice(5));
  $("#i3Label").textContent = `${year} so far`;
  $("#i3").textContent = money(sum(inYear));
  $("#i3Sub").textContent = `${money(sum(inYear) / monthsSoFar)} a month on average`;
  const first = [...all].sort((a, b) => a.date.localeCompare(b.date))[0];
  $("#i4").textContent = money(sum(all));
  $("#i4Sub").textContent = first ? `${all.length} entr${all.length === 1 ? "y" : "ies"} since ${fmtDay(first.date, { month: "short", day: "numeric", year: "numeric" })}` : "Nothing yet";

  $("#investGoalNote").textContent = income
    ? `${monthName(month)}: what went into each goal (entries here, plus expenses in categories like Syfe) against its share of ${money(income)} income.`
    : `${monthName(month)}: what went into each goal. Add income to compare against the benchmarks.`;
  $("#investGoals").innerHTML = SAVE_BUCKETS.map((b) => {
    const a = act[b.id].total;
    const bench = income * b.pct;
    const ever = sum(all.filter((i) => i.bucket === b.id));
    return `<li>
      <div class="g-top"><span>${b.emoji} <b>${esc(b.name)}</b> <span class="muted small">${Math.round(b.pct * 100)}%</span></span>
        <span><b>${money(a)}</b>${income ? ` <span class="muted small">of ${money(bench)}</span>` : ""}</span></div>
      <div class="meter"><span style="width:${bench ? Math.min(a / bench, 1) * 100 : 0}%"></span></div>
      <span class="muted small">${esc(b.hint)} · ${money(ever)} invested in all</span>
    </li>`;
  }).join("");

  const groupBy = (list) => {
    const m = new Map();
    for (const e of list) {
      const g = m.get(e.key) ?? { emoji: e.emoji, name: e.name, a: 0, n: 0 };
      g.a += e.a;
      g.n++;
      m.set(e.key, g);
    }
    return [...m.values()].sort((a, b) => b.a - a.a);
  };
  const typeRows = (list, empty) => {
    const total = sum(list);
    return list.length ? groupBy(list).map((x, n) => `<li><span class="cat-icon" style="--c:${catColor(n)}"><span>${esc(x.emoji)}</span></span>
      <span class="cat-main"><b>${esc(x.name)}</b><span class="muted small">${Math.round((x.a / total) * 100)}% · ${x.n} entr${x.n === 1 ? "y" : "ies"}</span></span>
      <span class="cat-amt"><b>${money(x.a)}</b></span></li>`).join("") : `<li class="muted small">${empty}</li>`;
  };
  $("#investSummaryTitle").textContent = `Investment summary · ${monthName(month)}`;
  $("#investMonthTypes").innerHTML = typeRows(inMonth, `Nothing invested in ${monthName(month)} yet.`);
  $("#investMonthTotal").textContent = inMonth.length ? `${money(sum(inMonth))} in ${inMonth.length} entr${inMonth.length === 1 ? "y" : "ies"}. Not counted as spending.` : "";
  $("#investTypes").innerHTML = typeRows(all, "Nothing invested yet.");

  $("#investListTitle").textContent = month === thisMonth() ? "This month" : monthName(month);
  const byDay = new Map();
  for (const i of [...inMonth].sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t)) {
    if (!byDay.has(i.date)) byDay.set(i.date, []);
    byDay.get(i.date).push(i);
  }
  $("#investList").innerHTML = byDay.size ? [...byDay].map(([d, list]) => `
    <section class="tx-day">
      <h3 class="tx-date"><span>${dayHeading(d)}</span><span class="in">+${money(sum(list))}</span></h3>
      <ul class="tx-card">${list.map(investRow).join("")}</ul>
    </section>`).join("")
    : `<div class="tx-empty"><span aria-hidden="true">📈</span><p>Nothing invested ${month === thisMonth() ? "this month" : `in ${monthName(month)}`} yet.</p><button type="button" class="btn" data-add>＋ Add investment</button></div>`;
}

function investRow(e) {
  const chips = [];
  if (filter === "all") chips.push(esc(e.owner));
  if (e.where) chips.push(esc(e.where));
  if (e.item) chips.push("🧾 From expenses");
  const target = e.inv ? `data-invest="${esc(e.inv.id)}"` : e.line ? `data-budget="${esc(e.line.id)}"` : `data-tx="${esc(e.item.id)}"`;
  return `<li><button type="button" class="tx income" ${target} aria-label="Edit ${esc(e.name)} ${money(e.a)}">
    <span class="tx-icon in"><span>${esc(e.emoji)}</span></span>
    <span class="tx-main">
      <b>${esc(e.name)}</b>
      <span class="tx-chips">${chips.map((x) => `<span class="tx-chip">${x}</span>`).join("")}</span>
      ${e.note ? `<span class="tx-note">${esc(e.note)}</span>` : ""}
    </span>
    <span class="tx-amt in"><b>${money(e.a)}</b></span>
  </button></li>`;
}
$("#investList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-invest]");
  if (b) return openInvest(doc.investments.find((i) => i.id === b.dataset.invest));
  const tx = e.target.closest("[data-tx]");
  if (tx) openAdd({}, doc.items.find((i) => i.id === tx.dataset.tx));
});
$("#addInvestBtn").addEventListener("click", () => openInvest());

// ---------------------------------------------------------------- 🏠 home view

const thisMonth = () => localToday().slice(0, 7);
// Short amounts for the chart's axis: 950, 1.9k.
const axis = (c) => (c >= 100000 ? `${+(c / 100000).toFixed(1)}k` : `${Math.round(c / 100)}`);

// Days counted for a month's average: so far this month, or every day of a past month.
function daysCounted(ym) {
  const now = thisMonth();
  if (ym > now) return 0;
  if (ym === now) return Number(localToday().slice(8));
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// Every month with spending on this screen (newest first), always including this month.
function dataMonths() {
  const set = new Set([thisMonth()]);
  for (const i of spendingItems(doc)) {
    if (i.kind === screen && (screen === "shared" || filter === "all" || i.owner === filter)) set.add(i.date.slice(0, 7));
  }
  return [...set].filter((m) => m <= thisMonth()).sort().reverse();
}

// Averages over the complete months with spending (this month left out until it's over).
function monthlyAverages() {
  const past = dataMonths().filter((m) => m < thisMonth());
  const totals = past.map(monthTotal);
  const days = past.reduce((s, m) => s + daysCounted(m), 0);
  const total = totals.reduce((s, v) => s + v, 0);
  return { months: past.length, perMonth: past.length ? total / past.length : 0, perDay: days ? total / days : 0 };
}

// Total spending a month for the current screen and person filter.
function monthTotal(ym) {
  return sum(spendingItems(doc).filter((i) => i.kind === screen && i.date.startsWith(ym) &&
    (screen === "shared" || filter === "all" || i.owner === filter)));
}

function dayHeading(d) {
  const today = localToday();
  if (d === today) return "Today";
  if (d === shiftDay(today, -1)) return "Yesterday";
  return fmtDay(d, d.slice(0, 4) === today.slice(0, 4) ? { weekday: "short", month: "long", day: "numeric" } : { month: "long", day: "numeric", year: "numeric" });
}

// The opening screen: the month's total, the last 6 months, and each day's expenses.
function renderFlow(items) {
  const total = sum(items);
  const now = thisMonth();
  const today = localToday();
  const mine = me() ?? doc.people[0];
  $("#flowTotal").textContent = `${total ? "−" : ""}${money(total)}`;
  $("#flowLabel").textContent = `${screen === "shared" ? "Shared spending" : filter === "all" ? "Spent by both of you" : `${filter}'s spending`} · ${month === now ? "This month" : monthName(month)}`;

  const pills = [];
  if (screen === "personal") {
    if (month === now) pills.push(["Today", sum(items.filter((i) => i.date === today))]);
    const days = daysCounted(month);
    pills.push(["Avg / day", days ? total / days : 0]);
    const avg = monthlyAverages();
    if (avg.months) pills.push([`Avg / month (${avg.months} mo)`, avg.perMonth]);
    const income = sum(incomesFor(month));
    if (income) pills.push(["Income", income, "in"], ["Net", income - total, income >= total ? "in" : ""]);
  } else {
    pills.push([`${mine}'s share`, items.reduce((s, i) => s + i.a * (i.shares?.[mine] ?? 0), 0)]);
    pills.push([`${mine} paid`, sum(items.filter((i) => i.paidBy === mine))]);
  }
  $("#flowPills").innerHTML = pills.map(([k, v, cls]) => `<span class="flow-pill${cls ? ` ${cls}` : ""}"><span>${esc(k)}</span><b>${cls === "in" && v > 0 ? "+" : ""}${v < 0 ? "−" : ""}${money(Math.abs(v))}</b></span>`).join("");

  // Six months ending this month, the chosen month if it's further back, or where ‹ › paged to.
  let end = chartEnd ?? (month < shiftMonth(now, -5) ? month : now);
  if (end > now) end = now;
  const oldest = dataMonths().at(-1) ?? now;
  const months = Array.from({ length: 6 }, (_, n) => shiftMonth(end, n - 5));
  const totals = months.map(monthTotal);
  const max = Math.max(...totals, 1);
  const mag = 10 ** Math.floor(Math.log10(max));
  const top = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((v) => v >= max);
  $("#flowChart").innerHTML = `
    <div class="flow-pager">
      <button type="button" class="icon-btn" data-chart-page="-6" aria-label="Earlier months" ${shiftMonth(end, -5) <= oldest ? "disabled" : ""}>‹</button>
      <span>${monthName(months[0], { month: "short", year: "numeric" })} – ${monthName(months.at(-1), { month: "short", year: "numeric" })}</span>
      <button type="button" class="icon-btn" data-chart-page="6" aria-label="Later months" ${end >= now ? "disabled" : ""}>›</button>
    </div>
    <div class="flow-axis">${[top, top / 2, 0].map((t) => `<span>${axis(t)}</span>`).join("")}</div>
    <div class="flow-plot">${[top, top / 2, 0].map((t) => `<i class="db-grid" style="bottom:${(t / top) * 100}%"></i>`).join("")}
      ${months.map((m, n) => `<button type="button" class="flow-col${m === month ? " on" : ""}" data-month="${m}" aria-pressed="${m === month}"
        aria-label="${monthName(m)}: ${money(totals[n])}"><span class="flow-bar" style="height:${totals[n] ? Math.max((totals[n] / top) * 100, 2) : 0}%"></span>
        <span class="flow-mlabel">${monthName(m, { month: "short" })}<br>${m.slice(0, 4)}</span></button>`).join("")}
    </div>`;

  // A chip for every month with spending, newest first, scrolling sideways.
  const chips = dataMonths();
  if (!chips.includes(month)) chips.push(month);
  $("#flowChips").innerHTML = chips.map((m) => `<button type="button" class="flow-chip${m === month ? " on" : ""}" data-month="${m}" role="radio" aria-checked="${m === month}">${m === now ? "This month" : monthName(m, { month: "short", year: "numeric" })}</button>`).join("");
  $("#flowChips .flow-chip.on")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  renderMonths();

  // Expenses by day, newest first, each day in its own card. Income is on the 💰 Income view.
  const byDay = new Map();
  for (const i of [...items].sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t)) {
    if (!byDay.has(i.date)) byDay.set(i.date, []);
    byDay.get(i.date).push(i);
  }
  $("#txList").innerHTML = byDay.size ? [...byDay].map(([d, list]) => `
    <section class="tx-day">
      <h3 class="tx-date"><span>${dayHeading(d)}</span><span>${(() => {
        const out = sum(list.filter((x) => !x.isIncome)), inn = sum(list.filter((x) => x.isIncome));
        return [out ? `−${money(out)}` : "", inn ? `<span class="in">+${money(inn)}</span>` : ""].filter(Boolean).join(" · ");
      })()}</span></h3>
      <ul class="tx-card">${list.map((x) => (x.isIncome ? incomeRow(x) : txRow(x))).join("")}</ul>
    </section>`).join("")
    : `<div class="tx-empty"><span aria-hidden="true">🧾</span><p>No ${screen === "shared" ? "shared " : ""}expenses ${month === now ? "this month" : `in ${monthName(month)}`} yet.</p><button type="button" class="btn" data-add>＋ Add expense</button></div>`;
}

function incomeRow(i) {
  const [, emoji, name] = incomeSource(i.source);
  const acct = cardOf(i.account);
  const chips = [];
  if (filter === "all") chips.push(esc(i.owner));
  if (i.payslip?.kind === "bonus") chips.push("🎉 Bonus");
  else if (i.payslip?.kind === "overtime") chips.push("⏱ Overtime");
  if (i.from) chips.push(`from ${esc(i.from)}`);
  if (acct) chips.push(`${isAccount(acct) ? "🏦" : "💳"} ${esc(acct.name)}`);
  if (i.payslip) chips.push("📄 Payslip");
  return `<li><button type="button" class="tx income" data-income="${esc(i.id)}" aria-label="Edit ${esc(name)} ${money(i.a)}">
    <span class="tx-icon in"><span>${emoji}</span></span>
    <span class="tx-main">
      <b>${esc(name)}</b>
      ${chips.length ? `<span class="tx-chips">${chips.map((x) => `<span class="tx-chip">${x}</span>`).join("")}</span>` : ""}
      ${i.note ? `<span class="tx-note">${esc(i.note)}</span>` : ""}
    </span>
    <span class="tx-amt in"><b>+${money(i.a)}</b></span>
  </button></li>`;
}

function txRow(i) {
  const c = catOf(i.cat);
  const n = Math.max(0, doc.categories.findIndex((x) => x.id === i.cat));
  const card = cardOf(i.card);
  const b = borrowed(i);
  const chips = [];
  if (i.kind === "personal" && filter === "all") chips.push(esc(i.owner));
  if (i.kind === "shared") {
    chips.push(`Paid by ${esc(i.paidBy)}`);
    const parts = Object.entries(i.shares ?? {}).filter(([, f]) => f > 0);
    if (parts.some(([, f]) => Math.abs(f - 1 / doc.people.length) > 0.001)) chips.push(parts.map(([, f]) => Math.round(f * 100)).join("/"));
  }
  if (card) chips.push(`💳 ${esc(card.name)}${card.owner !== (i.owner ?? i.paidBy) ? ` (${esc(card.owner)}'s)` : ""}`);
  if (b) chips.push(`${esc(b.from)} owes ${esc(b.to)}`);
  const mine = me();
  const share = i.kind === "shared" && mine ? i.a * (i.shares?.[mine] ?? 0) : null;
  return `<li><button type="button" class="tx" data-tx="${esc(i.id)}" aria-label="Edit ${esc(c.name)} ${money(i.a)}">
    <span class="tx-icon" style="--c:${catColor(n)}"><span>${esc(c.emoji)}</span></span>
    <span class="tx-main">
      <b>${esc(c.name)}</b>
      ${chips.length ? `<span class="tx-chips">${chips.map((x) => `<span class="tx-chip">${x}</span>`).join("")}</span>` : ""}
      ${i.note ? `<span class="tx-note">${esc(i.note)}</span>` : ""}
    </span>
    <span class="tx-amt"><b>−${money(i.a)}</b>${share !== null ? `<small>${esc(mine)}: ${money(share)}</small>` : ""}</span>
  </button></li>`;
}

for (const id of ["#flowChart", "#flowChips"]) {
  $(id).addEventListener("click", (e) => {
    const page = e.target.closest("[data-chart-page]");
    if (page) {
      const now = thisMonth();
      const cur = chartEnd ?? (month < shiftMonth(now, -5) ? month : now);
      const next = shiftMonth(cur, Number(page.dataset.chartPage));
      chartEnd = next >= now ? null : next;
      return render();
    }
    const b = e.target.closest("[data-month]");
    if (b) {
      month = b.dataset.month;
      openCell = null;
      if (b.closest("#flowChips")) chartEnd = null; // the chart follows the chosen month
      render();
    }
  });
}

// 📅 Months (Overview): each month's total, average per day and count, and the averages.
function renderMonths() {
  const months = dataMonths();
  const avg = monthlyAverages();
  const rows = months.map((m) => {
    const list = spendingItems(doc).filter((i) => i.kind === screen && i.date.startsWith(m) && (screen === "shared" || filter === "all" || i.owner === filter));
    const total = sum(list);
    const days = daysCounted(m);
    const diff = avg.perMonth && m < thisMonth() ? Math.round(((total - avg.perMonth) / avg.perMonth) * 100) : null;
    return `<tr data-month="${m}" class="${m === month ? "on" : ""}">
      <th scope="row">${m === thisMonth() ? "This month" : monthName(m, { month: "short", year: "numeric" })}</th>
      <td>${money(total)}${diff !== null ? `<span class="muted small"> ${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)}%</span>` : ""}</td>
      <td>${money(days ? total / days : 0)}</td>
      <td>${list.length}</td></tr>`;
  }).join("");
  $("#monthsTable").innerHTML = `
    <thead><tr><th scope="col">Month</th><th scope="col">Spent</th><th scope="col">Avg / day</th><th scope="col">Expenses</th></tr></thead>
    <tbody>${rows}</tbody>
    ${avg.months ? `<tfoot><tr><th scope="row">Average</th><td>${money(avg.perMonth)}<span class="muted small"> / month</span></td><td>${money(avg.perDay)}</td><td></td></tr></tfoot>` : ""}`;
  $("#monthsNote").textContent = avg.months
    ? `Averages over the ${avg.months} complete month${avg.months === 1 ? "" : "s"} with spending${screen === "personal" ? ` (${filter === "all" ? "both of you" : filter})` : " (shared)"}. ▲▼ compare each month with the monthly average. Tap a month to see it.`
    : "Averages appear once a full month has passed.";
}
$("#monthsTable").addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-month]");
  if (tr) { month = tr.dataset.month; chartEnd = null; openCell = null; setView("home"); }
});
$("#txList").addEventListener("click", (e) => {
  const inc = e.target.closest("[data-income]");
  if (inc) return openIncome(doc.incomes.find((i) => i.id === inc.dataset.income));
  const tx = e.target.closest("[data-tx]");
  if (tx) openAdd({}, doc.items.find((i) => i.id === tx.dataset.tx));
});

function setView(next, fold) {
  view = next;
  // #invest opens 📈 Invest (e.g. from a notification); other views use #personal / #shared.
  if (next === "invest") history.replaceState(null, "", `${location.pathname}#invest`);
  else if (location.hash === "#invest") history.replaceState(null, "", `${location.pathname}#${screen}`);
  // 💰 Income is about each person's own money, so it shows the 👤 Personal screen.
  if (next === "income" && screen !== "personal") {
    screen = "personal";
    history.replaceState(null, "", `${location.pathname}#personal`);
  }
  if (fold !== undefined) openFold(fold);
  render();
  if (fold) $(`#${fold}`)?.scrollIntoView({ block: "start" });
  else window.scrollTo(0, 0);
}
$(".bottom-nav").addEventListener("click", (e) => {
  const b = e.target.closest("[data-view-btn]");
  if (!b) return;
  setView(b.dataset.viewBtn);
});

function setCard(n, label, big, sub) {
  $(`#c${n}Label`).textContent = label;
  $(`#c${n}`).textContent = big;
  $(`#c${n}Sub`).textContent = sub;
}

function topCategory(items) {
  const by = new Map();
  for (const i of items) by.set(i.cat, (by.get(i.cat) ?? 0) + i.a);
  const [id, a] = [...by].sort((x, y) => y[1] - x[1])[0] ?? [];
  return id ? { cat: catOf(id), a } : null;
}

function renderCards(items) {
  const total = sum(items);
  const n = items.length;
  const days = month === localToday().slice(0, 7) ? Number(localToday().slice(8)) : daysOf(month).length;
  const top = topCategory(items);
  const whose = screen === "personal" ? (filter === "all" ? "Both of you" : filter) : "Shared";
  setCard(1, `${whose} · ${monthName(month, { month: "short" })}`, money(total), `${n} expense${n === 1 ? "" : "s"}`);
  setCard(3, "Top category", top ? `${top.cat.emoji} ${top.cat.name}` : "—", top ? `${money(top.a)} · ${Math.round((top.a / total) * 100)}%` : "Nothing yet");

  if (screen === "personal") {
    setCard(2, "Average per day", money(days ? total / days : 0), `over ${days} day${days === 1 ? "" : "s"}`);
    const last = sum(itemsFor(shiftMonth(month, -1)));
    const diff = last ? Math.round(((total - last) / last) * 100) : null;
    setCard(4, monthName(shiftMonth(month, -1), { month: "long" }), money(last),
      diff === null ? "Nothing recorded" : `This month is ${Math.abs(diff)}% ${diff >= 0 ? "higher" : "lower"} so far`);
  } else {
    const mine = me() ?? doc.people[0];
    const shareOf = (p) => items.reduce((s, i) => s + i.a * (i.shares?.[p] ?? 0), 0);
    setCard(2, `${mine}'s share`, money(shareOf(mine)),
      doc.people.filter((p) => p !== mine).map((p) => `${p}: ${money(shareOf(p))}`).join(" · "));
    const paid = (p) => sum(items.filter((i) => i.paidBy === p));
    setCard(4, `${mine} paid`, money(paid(mine)),
      doc.people.filter((p) => p !== mine).map((p) => `${p} paid ${money(paid(p))}`).join(" · "));
  }
}

function renderSettle() {
  const t = balances();
  // Borrowed-card totals this month, by direction, so the balance can be explained.
  const lent = new Map();
  for (const i of doc.items) {
    const b = i.date.startsWith(month) && borrowed(i);
    if (b) lent.set(`${b.from}\u0000${b.to}`, (lent.get(`${b.from}\u0000${b.to}`) ?? 0) + i.a);
  }
  const lines = [...lent].map(([k, a]) => {
    const [from, to] = k.split("\u0000");
    return `${esc(from)} used ${esc(to)}'s card for ${money(a)} in ${monthName(month, { month: "long" })}`;
  });
  $("#settleBox").classList.toggle("square", !t.length);
  $("#settleNow").innerHTML = (t.length
    ? t.map((x) => `<b>${esc(x.from)}</b> owes <b>${esc(x.to)}</b> <b>${money(x.a)}</b>`).join("<br>")
    : "✅ You're all square.") + (lines.length ? `<span class="muted small borrow-line">💳 ${lines.join(" · ")}</span>` : "");
}

// ---------------------------------------------------------------- 💳 cards

// "UOB Ladies (5897)" -> { name: "UOB Ladies", digits: "5897" }
function splitCardName(full) {
  const m = /^(.*?)\s*\((\d{3,4})\)\s*$/.exec(full);
  return m ? { name: m[1], digits: m[2] } : { name: full, digits: "" };
}

// A card's colour, from its emoji.
const CARD_ICONS = [["💳", "navy"], ["🔴", "red"], ["🟣", "purple"], ["🔵", "blue"], ["🟢", "green"], ["🟠", "orange"], ["🟡", "yellow"], ["⚫", "black"], ["⚪", "silver"], ["📲", "teal"], ["🏦", "slate"], ["💵", "cash"]];
const isAccount = (c) => c?.kind === "account";
const cardTone = (emoji) => CARD_ICONS.find(([e]) => e === emoji)?.[1] ?? "red";

// Card pictures (see netlify/functions/card-art.mjs), loaded once and again whenever a
// card's picture changes.
let cardArt = {};
let artKey = "";
let artLoading = null;
const artOf = (c) => (c?.art && cardArt[c.id]) || "";
function ensureArt() {
  const key = doc.cards.filter((c) => c.art).map((c) => `${c.id}:${c.art}`).join(",");
  if (key === artKey || artLoading === key) return;
  if (!key) { artKey = key; cardArt = {}; return; }
  artLoading = key;
  fetchJson("/api/card-art").then((r) => {
    cardArt = r.art ?? {};
    artKey = key;
    renderCardList();
    if ($("#addDlg").open) renderCardChoices(radioValue("card") ?? "", radioValue("owner") ?? doc.people[0]);
  }).catch(() => {}).finally(() => { artLoading = null; });
}

// Whose cards the 💳 Cards panel shows: one person or everyone ("all").
function cardsWho() {
  const saved = store.get("daily.cardsWho");
  return saved === "all" || doc.people.includes(saved) ? saved : me() ?? doc.people[0];
}

// "Which card for what": the card each person usually uses for each kind of spending.
function renderCardGuide() {
  const rows = doc.cardGuide ?? [];
  const who = cardsWho();
  const people = who === "all" ? doc.people : [who];
  $("#cardGuide").innerHTML = rows.length
    ? rows.map((r) => `<li><span class="g-what">${esc(r.what)}</span><span class="g-picks">${people.map((p) =>
        `<span class="g-pick">${people.length > 1 ? `<small>${esc(p)}</small>` : ""}${esc(r.picks?.[p] || "—")}</span>`).join("")}</span></li>`).join("")
    : `<li class="muted small">Nothing yet. Tap ✏️ Edit to add which card each of you uses for what.</li>`;
}

function guideRow(r = { what: "", picks: {} }) {
  return `<div class="guide-row">
    <input data-k="what" value="${esc(r.what)}" maxlength="60" placeholder="e.g. 🍜 Dining" aria-label="Kind of spending" />
    ${doc.people.map((p) => `<input data-p="${esc(p)}" value="${esc(r.picks?.[p] ?? "")}" maxlength="80" placeholder="${esc(p)}'s card" aria-label="${esc(p)}'s card" />`).join("")}
    <button type="button" class="icon-btn" data-guide-remove title="Remove row" aria-label="Remove row">✕</button>
  </div>`;
}

function renderGuideEdit() {
  if ($("#guideEdit").contains(document.activeElement)) return;
  $("#guideEdit").innerHTML = (doc.cardGuide ?? []).map(guideRow).join("");
}

$("#guideAdd").addEventListener("click", () => {
  $("#guideEdit").insertAdjacentHTML("beforeend", guideRow());
  $("#guideEdit").lastElementChild.querySelector("input").focus();
});
$("#guideEdit").addEventListener("click", (e) => {
  if (e.target.closest("[data-guide-remove]")) e.target.closest(".guide-row").remove();
});
$("#guideSave").addEventListener("click", async () => {
  const rows = [...$("#guideEdit").querySelectorAll(".guide-row")].map((row) => ({
    what: row.querySelector('[data-k="what"]').value,
    picks: Object.fromEntries([...row.querySelectorAll("[data-p]")].map((i) => [i.dataset.p, i.value])),
  }));
  if (await sync.runOp({ op: "updateCardGuide", rows }, "Saved which card for what")) {
    document.activeElement?.blur();
    renderGuideEdit();
  }
});

// 💳 Cards: each card as a tile with what went on it in the month being viewed.
function renderCardList() {
  ensureArt();
  const who = cardsWho();
  $("#cardsWho").innerHTML = [...doc.people, "all"].map((p) => `<label><input type="radio" name="cardsWho" value="${esc(p)}"
    ${p === who ? "checked" : ""} /><span>${p === "all" ? "Both" : esc(p)}</span></label>`).join("");
  const mon = monthName(month, { month: "short" });
  $("#cardsSpentH").textContent = `Spent on each card and account · ${monthName(month, { month: "long" })}`;
  const items = doc.items.filter((i) => i.date.startsWith(month));
  const spentOn = (c) => sum(items.filter((i) => i.card === c.id));
  const tile = (c) => {
    const on = items.filter((i) => i.card === c.id);
    const total = sum(on);
    const byOthers = new Map();
    for (const i of on) { const b = borrowed(i); if (b) byOthers.set(b.from, (byOthers.get(b.from) ?? 0) + i.a); }
    const { name, digits } = splitCardName(c.name);
    const art = artOf(c);
    const notes = [...byOthers].map(([p, a]) => `<span class="cc-note">${esc(p)} used it: ${money(a)}</span>`).join("");
    const sub = total ? `${on.length} expense${on.length === 1 ? "" : "s"}` : `Nothing in ${mon}`;
    if (art) {
      // The card's picture on top, what went on it underneath.
      return `<button type="button" class="cc cc-photo${total ? "" : " idle"}" data-card="${esc(c.id)}" aria-label="Edit ${esc(c.name)}">
        <span class="cc-pic" style="background-image:url('${art}')"></span>
        <span class="cc-info">
          <span class="cc-line"><b>${esc(name)}</b>${digits ? `<span class="cc-d">•••• ${esc(digits)}</span>` : ""}</span>
          <span class="cc-line"><span class="cc-amt">${total ? money(total) : "—"}</span><span class="cc-sub">${sub}</span></span>
          ${notes}
        </span>
      </button>`;
    }
    return `<button type="button" class="cc cc-${cardTone(c.emoji)}${total ? "" : " idle"}" data-card="${esc(c.id)}" aria-label="Edit ${esc(c.name)}">
      <span class="cc-top"><span class="cc-name">${esc(name)}</span><span class="cc-emoji" aria-hidden="true">${esc(c.emoji)}</span></span>
      <span class="cc-digits">${digits ? `•••• ${esc(digits)}` : "&nbsp;"}</span>
      <span class="cc-amt">${total ? money(total) : "—"}</span>
      <span class="cc-sub">${sub}</span>
      ${notes}
    </button>`;
  };
  const addTile = (owner, kind) => `<button type="button" class="cc cc-add" data-add-card="${esc(owner)}" data-kind="${kind}"><span aria-hidden="true">＋</span>Add ${esc(owner)}'s ${kind}</button>`;
  const group = (o) => {
    // Most used first, then by name.
    const cards = doc.cards.filter((c) => c.owner === o).sort((x, y) => spentOn(y) - spentOn(x) || x.name.localeCompare(y.name));
    const all = cards.reduce((s, c) => s + spentOn(c), 0);
    return `<section class="cc-group">
      <h4><span>${esc(o)} <span class="muted">· ${cards.length}</span></span><span class="muted">${all ? `${money(all)} in ${mon}` : `Nothing in ${mon}`}</span></h4>
      <h5 class="cc-sub-h">💳 Cards</h5>
      <div class="cc-tiles">${cards.filter((c) => !isAccount(c)).map(tile).join("")}${addTile(o, "card")}</div>
      <h5 class="cc-sub-h">🏦 Accounts</h5>
      <div class="cc-tiles">${cards.filter(isAccount).map(tile).join("")}${addTile(o, "account")}</div>
    </section>`;
  };
  $("#cardList").innerHTML = (who === "all" ? doc.people : [who]).map(group).join("");
}

$("#cardsWho").addEventListener("change", (e) => {
  store.set("daily.cardsWho", e.target.value);
  renderCardList();
  renderCardGuide();
});
$("#cardList").addEventListener("click", (e) => {
  const tile = e.target.closest("[data-card]");
  if (tile) return openCard(cardOf(tile.dataset.card));
  const add = e.target.closest("[data-add-card]");
  if (add) openCard(null, add.dataset.addCard, add.dataset.kind || "card");
});
$("#addCardBtn").addEventListener("click", () => openCard(null, cardsWho() === "all" ? me() ?? doc.people[0] : cardsWho(), "card"));
$("#addAccountBtn").addEventListener("click", () => openCard(null, cardsWho() === "all" ? me() ?? doc.people[0] : cardsWho(), "account"));
$("#editGuide").addEventListener("click", () => {
  if (!doc) return;
  renderSettings();
  $("#settingsDlg").showModal();
  $("#guideHeading").scrollIntoView({ block: "start" });
});

// ---------------------------------------------------------------- add or edit a card

let editingCard = null;
let pendingArt = null; // null: unchanged, "": remove, else a new picture (data URL)
const cardForm = $("#cardForm");

// A picture made card-shaped (cropped to the middle) and small: a JPEG data URL.
function cardPicture(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const W = 480, H = 302, ratio = W / H;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (sw / sh > ratio) { sx = (sw - sh * ratio) / 2; sw = sh * ratio; } else { sy = (sh - sw / ratio) / 2; sh = sw / ratio; }
      const cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      cv.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      URL.revokeObjectURL(img.src);
      let q = 0.85, url = cv.toDataURL("image/jpeg", q);
      while (url.length > 190000 && q > 0.4) url = cv.toDataURL("image/jpeg", (q -= 0.1));
      resolve(url);
    };
    img.onerror = () => reject(new Error("Couldn't read that picture"));
    img.src = URL.createObjectURL(file);
  });
}

$("#cardArtInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    pendingArt = await cardPicture(file);
    updateCardPreview();
  } catch (err) {
    toast(err.message);
  }
});
$("#cardArtRemove").addEventListener("click", () => { pendingArt = ""; updateCardPreview(); });

function openCard(card, owner, kind = "card") {
  if (!doc) return;
  editingCard = card;
  const k = card ? (isAccount(card) ? "account" : "card") : kind;
  cardForm.querySelector(`input[name="cardKind"][value="${k}"]`).checked = true;
  pendingArt = null;
  const { name, digits } = card ? splitCardName(card.name) : { name: "", digits: "" };
  cardForm.elements.name.value = name;
  cardForm.elements.digits.value = digits;
  const own = card?.owner ?? owner ?? me() ?? doc.people[0];
  $("#cardOwner").innerHTML = doc.people.map((p) => `<label><input type="radio" name="cardOwner" value="${esc(p)}" ${p === own ? "checked" : ""} /><span>${esc(p)}</span></label>`).join("");
  const icon = card?.emoji ?? (k === "account" ? "🏦" : "💳");
  const icons = CARD_ICONS.some(([e]) => e === icon) ? CARD_ICONS : [[icon, "red"], ...CARD_ICONS];
  $("#cardIcons").innerHTML = icons.map(([e, tone]) => `<label class="icon-choice cc-${tone}"><input type="radio" name="cardIcon" value="${esc(e)}" ${e === icon ? "checked" : ""} /><span>${esc(e)}</span></label>`).join("");
  $("#cardCats").innerHTML = doc.categories.map((k) => `<label class="cat-choice"><input type="checkbox" name="cats" value="${esc(k.id)}"
    ${card?.cats.includes(k.id) ? "checked" : ""} /><span><span class="emoji">${esc(k.emoji)}</span>${esc(k.name)}</span></label>`).join("");
  cardForm.querySelector(".card-auto").open = false;
  const noun = k === "account" ? "account" : "card";
  $("#cardDlgTitle").textContent = card ? `Edit ${noun}` : `Add ${noun}`;
  $("#cardSave").textContent = card ? "Save" : `Add ${noun}`;
  $("#cardDelete").hidden = !card;
  updateCardPreview();
  $("#cardDlg").showModal();
  if (!card) cardForm.elements.name.focus();
}

function cardFormValues() {
  const name = cardForm.elements.name.value.trim();
  const digits = cardForm.elements.digits.value.replace(/\D/g, "").slice(0, 4);
  return {
    name: digits ? `${name} (${digits})` : name,
    kind: cardForm.querySelector('input[name="cardKind"]:checked')?.value ?? "card",
    emoji: cardForm.querySelector('input[name="cardIcon"]:checked')?.value ?? "💳",
    owner: cardForm.querySelector('input[name="cardOwner"]:checked')?.value,
    cats: [...cardForm.querySelectorAll('input[name="cats"]:checked')].map((i) => i.value),
  };
}

function updateCardPreview() {
  const v = cardFormValues();
  const acct = v.kind === "account";
  $("#cardNameLabel").textContent = acct ? "Account name" : "Card name";
  cardForm.elements.name.placeholder = acct ? "e.g. OCBC 360, PayNow (UOB), GrabPay" : "e.g. DBS Live Fresh";
  if (!editingCard) {
    $("#cardDlgTitle").textContent = acct ? "Add account" : "Add card";
    $("#cardSave").textContent = acct ? "Add account" : "Add card";
  }
  const { name, digits } = splitCardName(v.name);
  const art = pendingArt ?? artOf(editingCard);
  $("#cardPreview").className = `cc-preview cc cc-${cardTone(v.emoji)}${art ? " has-art" : ""}`;
  $("#cardPreview").style.setProperty("--art", art ? `url('${art}')` : "none");
  $("#cardArtRemove").hidden = !art;
  $("#cardArtLabel").textContent = art ? "Change picture" : "Add a picture of the card";
  $("#cardPreview").innerHTML = `<span class="cc-top"><span class="cc-name">${esc(name || "Card name")}</span><span class="cc-emoji">${esc(v.emoji)}</span></span>
    <span class="cc-digits">•••• ${esc(digits || "0000")}</span><span class="cc-sub">${esc(v.owner ?? "")}</span>`;
  $("#cardCatsCount").textContent = v.cats.length ? `· ${v.cats.length} categor${v.cats.length === 1 ? "y" : "ies"}` : "· none";
}
cardForm.addEventListener("input", updateCardPreview);
cardForm.addEventListener("change", updateCardPreview);

cardForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = cardFormValues();
  const id = editingCard?.id ?? crypto.randomUUID();
  const btn = $("#cardSave");
  btn.disabled = true;
  try {
    if (pendingArt) {
      await postJson("/api/card-art", { op: "set", id, image: pendingArt });
      cardArt[id] = pendingArt;
      v.art = Date.now().toString(36);
    } else if (pendingArt === "" && editingCard?.art) {
      await postJson("/api/card-art", { op: "remove", id });
      delete cardArt[id];
      v.art = "";
    }
  } catch (err) {
    btn.disabled = false;
    return toast(`Couldn't save the picture: ${err.message}`);
  }
  const ok = editingCard
    ? await sync.runOp({ op: "editCard", id, ...v }, `Saved ${v.name}`)
    : await sync.runOp({ op: "addCard", id, ...v }, `Added ${v.name}`);
  btn.disabled = false;
  if (ok) {
    if (v.art) artKey = doc.cards.filter((c) => c.art).map((c) => `${c.id}:${c.art}`).join(","); // already have it
    $("#cardDlg").close();
  }
});
$("#cardCancel").addEventListener("click", () => $("#cardDlg").close());
$("#cardDelete").addEventListener("click", async () => {
  if (!editingCard || !confirm(`Remove ${editingCard.name}?`)) return;
  if (await sync.runOp({ op: "removeCard", id: editingCard.id }, `Removed ${editingCard.name}`)) $("#cardDlg").close();
});

// The table's expenses: this screen's kind and person filter, any date.
function gridItems() {
  return spendingItems(doc).filter((i) => i.kind === screen && (screen === "shared" || filter === "all" || i.owner === filter));
}

const shiftDay = (iso, by) => new Date(Date.parse(iso + "T00:00:00Z") + by * 86400000).toISOString().slice(0, 10);

// Every calendar day from today back to the first expense (at least four weeks, or further
// if a date was picked), newest first.
function gridDays(items) {
  const today = localToday();
  let from = shiftDay(today, -27);
  for (const i of items) if (i.date < from) from = i.date;
  if (gridFrom && gridFrom < from) from = gridFrom;
  const days = [];
  for (let d = today; d >= from; d = shiftDay(d, -1)) days.push(d);
  return days;
}

// Daily spending: one row per calendar day with today at the top. The table shows a week
// at a time and scrolls for earlier days; its footer totals the last 7 days.
function renderGrid() {
  const table = $("#grid");
  const wrap = table.parentElement;
  const scroll = wrap.scrollTop;
  const items = gridItems();
  const days = gridDays(items);
  const today = localToday();
  const week = days.slice(0, 7);
  // Columns: the categories used in these days (all of them if none yet), in category order.
  const shown = items.filter((i) => i.date >= days.at(-1) && i.date <= today);
  const used = new Set(shown.map((i) => i.cat));
  const cats = doc.categories.filter((c) => used.has(c.id));
  const cols = cats.length ? cats : doc.categories;
  const sums = {};
  for (const i of shown) (sums[i.date] ??= {})[i.cat] = (sums[i.date][i.cat] ?? 0) + i.a;
  const dayTotal = (d) => Object.values(sums[d] ?? {}).reduce((s, v) => s + v, 0);
  const weekCat = (c) => week.reduce((s, d) => s + (sums[d]?.[c] ?? 0), 0);
  const weekTotal = week.reduce((s, d) => s + dayTotal(d), 0);
  let lastMonth = null;

  table.innerHTML = `
    <thead><tr><th scope="col">Day</th>${cols.map((c) => `<th scope="col" title="${esc(c.name)}"><span class="emoji">${esc(c.emoji)}</span><span class="cat-name">${esc(c.name)}</span></th>`).join("")}<th scope="col">Total</th></tr></thead>
    <tbody>${days.map((d) => {
      // A month's first row (as you scroll back) is labelled with the month.
      const m = d.slice(0, 7);
      const newMonth = m !== lastMonth && lastMonth !== null;
      lastMonth = m;
      return `${newMonth ? `<tr class="month-row"><th scope="rowgroup" colspan="${cols.length + 2}">${monthName(m)}</th></tr>` : ""}
      <tr data-date="${d}" class="${d === today ? "today" : ""}">
      <th scope="row"><span class="day-label">${d === today ? "Today" : fmtDay(d)}${d === today ? ` <span class="muted small">${fmtDay(d, { month: "short", day: "numeric" })}</span>` : ""}</span><span class="day-short"><span>${d === today ? "Today" : fmtDay(d, { weekday: "short" })}</span><b>${Number(d.slice(8))}</b></span></th>
      ${cols.map((c) => {
        const v = sums[d]?.[c.id];
        return `<td><button type="button" class="cell${v ? "" : " empty"}" data-date="${d}" data-cat="${esc(c.id)}"
          aria-label="${esc(c.name)} on ${fmtDay(d)}: ${v ? money(v) : "nothing yet"}">${v ? cell(v) : "–"}</button></td>`;
      }).join("")}
      <td class="total"><button type="button" class="cell day-total" data-date="${d}" ${dayTotal(d) ? "" : "disabled"}>${dayTotal(d) ? cell(dayTotal(d)) : ""}</button></td>
    </tr>`;
    }).join("")}</tbody>
    <tfoot>
      <tr><th scope="row"><span class="n-full">Last 7 days</span><span class="n-short">7 days</span></th>${cols.map((c) => `<td>${cell(weekCat(c.id))}</td>`).join("")}<td><b>${cell(weekTotal)}</b></td></tr>
      <tr class="avg"><th scope="row">Avg / day</th>${cols.map((c) => `<td>${cell(weekCat(c.id) / 7)}</td>`).join("")}<td>${cell(weekTotal / 7)}</td></tr>
    </tfoot>`;
  renderDetail();
  sizeGrid();
  $("#gridDate").max = today;
  if (gridToTop) {
    wrap.scrollTop = 0;
    gridToTop = false;
  } else wrap.scrollTop = scroll;
}

// Fits the scrolling table to a week: the header, 7 days and the footer.
function sizeGrid() {
  const table = $("#grid");
  const rows = [...(table.tBodies[0]?.rows ?? [])].filter((r) => r.dataset.date).slice(0, 7);
  if (!rows.length) return;
  // The two footer rows stick to the bottom, the totals row just above the averages.
  table.style.setProperty("--avg-row-h", `${table.tFoot.rows[1]?.offsetHeight ?? 0}px`);
  const h = table.tHead.offsetHeight + table.tFoot.offsetHeight + rows.reduce((s, r) => s + r.offsetHeight, 0) + 2;
  table.parentElement.style.maxHeight = `${h}px`;
}
window.addEventListener("resize", () => { if (doc) sizeGrid(); });

// Scrolls the table to a day (adding earlier days if needed) and highlights it.
function goToDay(d) {
  const today = localToday();
  if (!d || d > today) return;
  if (d < (gridDays(gridItems()).at(-1) ?? today)) gridFrom = d;
  renderGrid();
  const table = $("#grid");
  const row = table.querySelector(`tbody tr[data-date="${d}"]`);
  if (!row) return;
  table.parentElement.scrollTop = row.offsetTop - table.tHead.offsetHeight;
  row.classList.remove("flash");
  void row.offsetWidth; // restart the highlight
  row.classList.add("flash");
}

function itemRow(i) {
  const c = catOf(i.cat);
  const who = i.kind === "personal"
    ? i.owner
    : `Paid by ${i.paidBy} · ${Object.entries(i.shares ?? {}).filter(([, f]) => f > 0).map(([p, f]) => `${p} ${Math.round(f * 100)}%`).join(" / ")}`;
  const card = cardOf(i.card);
  const b = borrowed(i);
  const paid = card ? `<span class="item-card">💳 ${esc(card.owner)}'s ${esc(card.name)}${b ? ` · ${esc(b.from)} owes ${esc(b.to)}` : ""}</span>` : "";
  return `<li>
    <div class="item-main">
      <span class="item-note">${esc(c.emoji)} <b class="item-who">${esc(who)}</b>${i.note ? ` · ${esc(i.note)}` : ""}</span>
      ${paid}
      <span class="item-meta">${fmtDay(i.date)} · added by ${esc(i.by)} ${timeAgo(i.t)}${i.editedAt ? ` · edited by ${esc(i.editedBy)}` : ""}</span>
    </div>
    <div class="item-amt">${money(i.a)}</div>
    <button type="button" class="icon-btn" data-edit-item="${esc(i.id)}" title="Edit" aria-label="Edit ${money(i.a)}">✏️</button>
    <button type="button" class="icon-btn" data-del="${esc(i.id)}" title="Delete" aria-label="Delete ${money(i.a)}">🗑</button>
  </li>`;
}

// The expenses behind an amount, dropped down under its day.
function renderDetail() {
  const table = $("#grid");
  table.querySelector("tr.detail-row")?.remove();
  for (const b of table.querySelectorAll("button.cell.open")) b.classList.remove("open");
  if (!openCell) return;
  const dayRow = table.querySelector(`tbody tr[data-date="${openCell.date}"]`);
  if (!dayRow) return void (openCell = null);
  const list = gridItems().filter((i) => i.date === openCell.date && (!openCell.cat || i.cat === openCell.cat)).sort((a, b) => a.t - b.t);
  const btn = openCell.cat ? dayRow.querySelector(`button.cell[data-cat="${CSS.escape(openCell.cat)}"]`) : dayRow.querySelector(".day-total");
  btn?.classList.add("open");
  const cat = openCell.cat && catOf(openCell.cat);
  const row = document.createElement("tr");
  row.className = "detail-row";
  row.innerHTML = `<td colspan="${dayRow.children.length}"><div class="detail" id="detail">
    <div class="detail-head">
      <div><h3>${cat ? `${esc(cat.emoji)} ${esc(cat.name)}` : "Everything this day"}</h3>
        <p class="muted small">${fmtDay(openCell.date, { weekday: "long", month: "short", day: "numeric" })} · ${list.length} expense${list.length === 1 ? "" : "s"}</p></div>
      <div class="detail-sum">${money(sum(list))}</div>
    </div>
    ${list.length ? `<ul class="items-list">${list.map(itemRow).join("")}</ul>` : `<p class="muted">Nothing here yet.</p>`}
    <div class="detail-actions">
      <button type="button" class="btn ghost" data-detail-close>▲ Close</button>
      <button type="button" class="btn" data-detail-add>＋ Add expense</button>
    </div>
  </div></td>`;
  dayRow.after(row);
}

$("#grid").addEventListener("click", async (e) => {
  const edit = e.target.closest("[data-edit-item]");
  if (edit) return openAdd({}, doc.items.find((i) => i.id === edit.dataset.editItem));
  const del = e.target.closest("[data-del]");
  if (del) {
    del.disabled = true;
    if (!(await sync.runOp({ op: "deleteItem", id: del.dataset.del }, "Deleted"))) del.disabled = false;
    return;
  }
  if (e.target.closest("[data-detail-close]")) return void (openCell = null, renderDetail());
  if (e.target.closest("[data-detail-add]")) return openAdd({ date: openCell.date, cat: openCell.cat });
  const btn = e.target.closest("button.cell");
  if (!btn) return;
  const { date, cat } = btn.dataset;
  if (btn.classList.contains("empty")) return openAdd({ date, cat });
  const target = btn.classList.contains("day-total") ? { date, cat: null } : { date, cat };
  openCell = openCell && openCell.date === target.date && openCell.cat === target.cat ? null : target;
  renderDetail();
});

// ---------------------------------------------------------------- summary chart

const catColor = (n) => `var(--series-${n < 7 ? n + 1 : "other"})`;

function arcPath(r, r0, a0, a1) {
  const pt = (rad, a) => [100 + rad * Math.sin(a), 100 - rad * Math.cos(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
  return `M${x0},${y0}A${r},${r} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
}

function showTip(html, x, y) {
  const tip = $("#vizTip");
  tip.innerHTML = html;
  tip.hidden = false;
  const box = tip.parentElement.getBoundingClientRect();
  tip.style.left = `${Math.min(Math.max(x - box.left, 60), box.width - 60)}px`;
  tip.style.top = `${y - box.top}px`;
}
const hideTip = () => { $("#vizTip").hidden = true; };

function renderSummary(items) {
  const total = sum(items);
  $("#donutCenter").textContent = `S$${whole.format(total / 100)}`;
  const slices = doc.categories.map((c, n) => ({ c, v: sum(items.filter((i) => i.cat === c.id)), color: catColor(n) })).filter((s) => s.v);
  const svg = $("#donut");
  const title = svg.querySelector("title").outerHTML;
  let a = 0;
  svg.innerHTML = title + (total ? slices.map((s) => {
    const sweep = (s.v / total) * Math.PI * 2;
    const d = arcPath(90, 58, a, a + Math.min(sweep, Math.PI * 2 - 0.0001));
    a += sweep;
    return `<path d="${d}" fill="${s.color}" data-slice="${esc(s.c.id)}" />`;
  }).join("") : `<circle cx="100" cy="100" r="74" fill="none" stroke="var(--surface-2)" stroke-width="32" />`);
  const pct = (v) => (total ? Math.round((v / total) * 100) : 0);
  $("#catLegend").innerHTML = slices.length ? [...slices].sort((x, y) => y.v - x.v).map((s) => `
    <li data-slice="${esc(s.c.id)}"><span class="cat-icon" style="--c:${s.color}"><span>${esc(s.c.emoji)}</span></span>
      <span class="cat-main"><b>${esc(s.c.name)}</b><span class="muted small">${pct(s.v)}%</span></span>
      <span class="cat-amt"><b>${money(s.v)}</b></span></li>`).join("") : `<li class="muted small">Nothing spent this month yet.</li>`;
  svg.onpointermove = (e) => {
    const s = slices.find((x) => x.c.id === e.target.closest("[data-slice]")?.dataset.slice);
    if (!s) return hideTip();
    showTip(`<b>${esc(s.c.emoji)} ${esc(s.c.name)}</b><br>${money(s.v)} · ${pct(s.v)}%`, e.clientX, e.clientY);
  };
  svg.onpointerleave = hideTip;

  const days = [...daysOf(month)].reverse();
  const byDay = (d) => sum(items.filter((i) => i.date === d));
  const max = Math.max(...days.map(byDay), 1) / 100;
  const mag = 10 ** Math.floor(Math.log10(max));
  const top = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((v) => v >= max);
  const tick = (v) => (v >= 1000 ? `${+(v / 1000).toFixed(2)}k` : `${Math.round(v)}`);
  $("#dayBars").innerHTML = `
    <div class="db-axis">${[top, top / 2, 0].map((t) => `<span>${tick(t)}</span>`).join("")}</div>
    <div class="db-plot">${[top, top / 2, 0].map((t) => `<i class="db-grid" style="bottom:${(t / top) * 100}%"></i>`).join("")}
      ${days.map((d) => `<button type="button" class="db-col${d === localToday() ? " today" : ""}" data-day="${d}" aria-label="${fmtDay(d)}: ${money(byDay(d))}">
        <span class="db-bar" style="height:${byDay(d) ? Math.max((byDay(d) / 100 / top) * 100, 1.5) : 0}%"></span>
        <span class="db-label">${Number(d.slice(8)) % 5 === 1 || days.length <= 10 ? Number(d.slice(8)) : ""}</span></button>`).join("")}
    </div>`;
  $("#dayBars").onpointermove = (e) => {
    const col = e.target.closest(".db-col");
    if (!col) return hideTip();
    const r = col.querySelector(".db-bar").getBoundingClientRect();
    showTip(`<b>${fmtDay(col.dataset.day)}</b><br>${money(byDay(col.dataset.day))}`, r.left + r.width / 2, r.top);
  };
  $("#dayBars").onpointerleave = hideTip;
}

function renderLog() {
  $("#log").innerHTML = doc.log.slice(0, 40).map((e) =>
    `<li><b>${esc(e.by)}</b> ${esc(e.msg)}<time>${timeAgo(e.t)}</time></li>`).join("") || `<li class="empty">No changes yet.</li>`;
}

function renderPayments() {
  const list = [...doc.settlements].sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t);
  $("#payments").innerHTML = list.length ? list.map((s) => `<li>
    <div class="item-main"><span class="item-note"><b>${esc(s.from)}</b> paid <b>${esc(s.to)}</b>${s.note ? ` · ${esc(s.note)}` : ""}</span>
      <span class="item-meta">${fmtDay(s.date)} · recorded by ${esc(s.by)}</span></div>
    <div class="item-amt">${money(s.a)}</div>
    <button type="button" class="icon-btn" data-del-payment="${esc(s.id)}" title="Delete" aria-label="Delete payment">🗑</button>
  </li>`).join("") : `<li class="muted small">No payments recorded yet.</li>`;
}

$("#payments").addEventListener("click", (e) => {
  const b = e.target.closest("[data-del-payment]");
  if (b) sync.runOp({ op: "deleteSettlement", id: b.dataset.delPayment }, "Payment removed");
});

// ---------------------------------------------------------------- add / edit expense

const form = $("#addForm");
const radioValue = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value;

function chips(container, name, options, selected) {
  $(container).innerHTML = options.map((o) => `<label class="cat-choice"><input type="radio" name="${name}" value="${esc(o.value)}"
    ${o.value === selected ? "checked" : ""} required /><span>${o.label}</span></label>`).join("");
}

// "Paid with": cash, then each person's cards under their name (the expense's person first).
function renderCardChoices(selected, first) {
  const chip = (value, label) => `<label class="cat-choice"><input type="radio" name="card" value="${esc(value)}"
    ${value === selected ? "checked" : ""} required /><span>${label}</span></label>`;
  const order = [first, ...doc.people.filter((p) => p !== first)];
  $("#cardChoices").innerHTML = `<div class="pay-group">${chip("", "💵 Cash / other")}</div>` + order.map((p) => {
    const cards = doc.cards.filter((c) => c.owner === p).sort((a, b) => Number(isAccount(a)) - Number(isAccount(b)) || a.name.localeCompare(b.name));
    return cards.length ? `<div class="pay-head">${esc(p)}'s cards &amp; accounts</div><div class="pay-group">${cards.map((c) => chip(c.id, `${artOf(c) ? `<img class="pay-art" src="${artOf(c)}" alt="" />` : esc(c.emoji)} ${esc(c.name)}`)).join("")}</div>` : "";
  }).join("");
}

function splitShares() {
  if (radioValue("split") !== "custom") return Object.fromEntries(doc.people.map((p) => [p, 1 / doc.people.length]));
  const raw = Object.fromEntries([...$("#splitCustom").querySelectorAll("input")].map((i) => [i.name, Math.max(0, Number(i.value) || 0)]));
  const total = Object.values(raw).reduce((s, v) => s + v, 0) || 1;
  return Object.fromEntries(Object.entries(raw).map(([p, v]) => [p, v / total]));
}

function updateSplitUI() {
  $("#splitCustom").hidden = radioValue("split") !== "custom";
  const a = parseCents(form.elements.amount.value);
  const shares = splitShares();
  $("#splitPreview").textContent = a > 0 ? doc.people.map((p) => `${p} ${money(a * shares[p])}`).join(" · ") : "";
}

// The card meant for this category, preferring the given person's own; null if none.
function suggestCard(cat, person) {
  const fits = doc.cards.filter((c) => c.cats.includes(cat));
  return fits.find((c) => c.owner === person) ?? fits[0] ?? null;
}

// Personal or shared, as picked with the "Shared?" switch in the add form.
const formKind = () => radioValue("entryShared") === "shared" ? "shared" : "personal";

function showFormKind() {
  const kind = formKind();
  for (const el of form.querySelectorAll("[data-kind]")) el.hidden = el.dataset.kind !== kind;
  $("#addTitle").textContent = `${editing ? "Edit" : "Add"} ${kind === "shared" ? "shared " : ""}expense`;
}

function updateCardUI() {
  const kind = formKind();
  if (!cardTouched) {
    const person = kind === "personal" ? radioValue("owner") : me();
    const id = suggestCard(radioValue("cat"), person)?.id ?? "";
    const input = form.querySelector(`input[name="card"][value="${CSS.escape(id)}"]`);
    if (input) input.checked = true;
  }
  const card = cardOf(radioValue("card"));
  const a = parseCents(form.elements.amount.value);
  const amt = a > 0 ? money(a) : "the amount";
  let note = "";
  if (card && kind === "shared") {
    note = `Paid by ${card.owner}, on their card.`;
    const payer = form.querySelector(`input[name="payer"][value="${CSS.escape(card.owner)}"]`);
    if (payer) payer.checked = true;
  } else if (card && card.owner !== radioValue("owner")) {
    note = `${radioValue("owner")} will owe ${card.owner} ${amt} for using ${card.owner}'s card.`;
  }
  $("#cardNote").textContent = note;
  $("#payerPick").hidden = kind !== "shared" || !!card;
}

// ---------------------------------------------------------------- 💰 income tab and surplus

const BUDGET_KINDS = { fixed: ["🏠", "fixed expense", "Fixed expenses"], insurance: ["🛡️", "insurance", "Insurance"],
  saving: ["🐷", "savings", "Savings"], investment: ["📈", "investment plan", "Investment plans"] };
// What an insurance line covers; the 🛡️ Insurance list is grouped by it, in this order.
const INSURANCE_CATS = [["life", "🏛️", "Life"], ["ci", "🎗️", "Critical illness"], ["hospital", "🏥", "Hospital"],
  ["accident", "🩹", "Accident"], ["ltc", "🧓", "Long-term care"], ["other", "🛡️", "Other insurance"]];
const insuranceCat = (b) => INSURANCE_CATS.find((c) => c[0] === b.cat) ?? INSURANCE_CATS.at(-1);
// A fixed expense or savings line counts every month from `from` (until `to`, if stopped),
// or only in its own month when `once`.
const budgetApplies = (b, ym) => (b.once ? b.from === ym : b.from <= ym && (!b.to || ym <= b.to));
function budgetFor(ym, kind, who = filter) {
  return (doc.budget ?? []).filter((b) => b.kind === kind && budgetApplies(b, ym) && (who === "all" || b.owner === who))
    .sort((a, b) => b.a - a.a || a.name.localeCompare(b.name));
}

// Everyday spending for the surplus: someone's personal expenses plus their share of shared ones.
// Investments (e.g. Syfe) aren't spending: they're their own step.
function spentFor(ym, who = filter) {
  let total = 0;
  for (const i of spendingItems(doc)) {
    if (!i.date.startsWith(ym)) continue;
    if (i.kind === "personal") { if (who === "all" || i.owner === who) total += i.a; }
    else total += who === "all" ? i.a : i.a * (i.shares?.[who] ?? 0);
  }
  return Math.round(total);
}

// Income pays for fixed expenses first, then savings, then everyday spending. Whatever is
// left is the surplus, never below zero. If there isn't enough, savings still come before
// the surplus: savingShort says how much of them the income couldn't cover.
function surplusOf({ income, fixed, saving, spent }) {
  const afterFixed = income - fixed;
  const saved = Math.min(saving, Math.max(0, afterFixed));
  const left = afterFixed - saving - spent;
  return { saved, savingShort: saving - saved, surplus: Math.max(0, left), over: Math.max(0, -left) };
}

function renderIncomeTab() {
  if (view !== "income") return;
  const now = thisMonth();
  const who = filter;
  const incomes = incomesFor(month, who).sort((a, b) => b.date.localeCompare(a.date) || b.t - a.t);
  const fixedL = budgetFor(month, "fixed", who);
  const insuranceL = budgetFor(month, "insurance", who);
  const savingL = budgetFor(month, "saving", who);
  const investL = budgetFor(month, "investment", who);
  const income = sum(incomes), everyday = spentFor(month, who);
  const bills = sum(fixedL), insurance = sum(insuranceL), plans = sum(investL);
  // Fixed costs (expenses and insurance) come first, then what's set aside (savings and
  // investment plans), then other investments (e.g. Syfe) and everyday spending.
  const fixed = bills + insurance, saving = sum(savingL) + plans;
  const invested = Math.round(sum(investEntries(who).filter((e) => !e.line && e.date.startsWith(month))));
  const spent = everyday + invested; // what comes out after savings
  const r = surplusOf({ income, fixed, saving, spent });
  const whose = who === "all" ? "Both of you" : who;
  const when = month === now ? "This month so far" : monthName(month);

  $("#surplusTotal").textContent = money(r.surplus);
  $("#surplusLabel").textContent = `${whose} · ${when}`;

  const steps = [
    ["income", "💰 Income", income, "+"],
    ["fixed", "🏠 Fixed expenses", bills, "−"],
    ...(insurance ? [["fixed", "🛡️ Insurance", insurance, "−"]] : []),
    ["saving", "🐷 Savings", saving - plans, "−", r.savingShort ? `Savings and plans: S$${twoDp.format(r.saved / 100)} covered, ${money(r.savingShort)} short` : ""],
    ...(plans ? [["saving", "📈 Investment plans", plans, "−"]] : []),
    ...(invested ? [["invest", "📈 Other investments", invested, "−", "From 📈 Invest, including Syfe and Investment"]] : []),
    ["spent", "🧾 Everyday spending", everyday, "−", who === "all" ? "Personal and shared expenses" : "Personal expenses and your share of shared ones"],
  ];
  $("#surplusSteps").innerHTML = steps.map(([k, label, v, sign, sub]) => `<li class="ss-${k}"><span><i aria-hidden="true"></i>${label}${sub ? `<small>${esc(sub)}</small>` : ""}</span>
      <b>${v ? sign : ""}${money(v)}</b></li>`).join("") +
    `<li class="ss-total"><span><i aria-hidden="true"></i>= Surplus</span><b>${money(r.surplus)}</b></li>`;

  // Where the income went: fixed, savings, spending, then the surplus.
  const parts = [["fixed", fixed], ["saving", r.saved], ["spent", spent], ["surplus", r.surplus]].filter(([, v]) => v > 0);
  const scale = Math.max(income, fixed + saving + spent, 1);
  $("#surplusBar").innerHTML = parts.map(([k, v]) => `<span class="sb-${k}" style="width:${(v / scale) * 100}%"></span>`).join("");
  $("#surplusBar").setAttribute("aria-label", parts.length ? `Where the income goes: ${parts.map(([k, v]) => `${k === "spent" ? "spending" : k} ${money(v)}`).join(", ")}` : "Nothing yet");
  $("#surplusBar").hidden = !parts.length;

  let note;
  if (!income && !fixed && !saving) note = `Add ${month === now ? "this month's" : "the month's"} income, fixed expenses and savings below to work out the surplus.`;
  else if (!income) note = "No income recorded for this month yet, so there's no surplus.";
  else if (r.savingShort) note = `⚠️ The income doesn't cover the fixed expenses and savings: savings are ${money(r.savingShort)} short, so there's no surplus.`;
  else if (r.over) note = `⚠️ Spending is ${money(r.over)} more than what was left after fixed expenses and savings, so there's no surplus. The ${money(saving)} of savings still comes first.`;
  else if (month === now) note = `All ${money(saving)} of savings is covered. Anything else spent this month comes out of the surplus.`;
  else note = `All ${money(saving)} of savings was covered, with ${money(r.surplus)} left over.`;
  $("#surplusNote").textContent = note;
  $("#surplusNote").classList.toggle("warn", !!(income && (r.savingShort || r.over)));

  const empty = (text) => `<li class="tx-none muted small">${text}</li>`;
  $("#incomeList").innerHTML = incomes.map(incomeRow).join("") || empty(`No income ${month === now ? "this month" : `in ${monthName(month)}`} yet.`);
  $("#fixedList").innerHTML = fixedL.map(budgetRow).join("") || empty("No fixed expenses yet.");
  $("#savingList").innerHTML = savingL.map(budgetRow).join("") || empty("No savings yet.");
  // Insurance grouped by what it covers, each group with its monthly total.
  $("#insuranceList").innerHTML = INSURANCE_CATS.map(([id, e, n]) => {
    const l = insuranceL.filter((b) => insuranceCat(b)[0] === id);
    return l.length ? `<li class="tx-none small budget-group"><span>${e} ${esc(n)}</span><span>${money(sum(l))} a month</span></li>${l.map(budgetRow).join("")}` : "";
  }).join("") || empty("No insurance yet.");
  $("#investmentList").innerHTML = investL.map(budgetRow).join("") || empty("No investment plans yet.");
  for (const [id, l] of [["#fixedList", fixedL], ["#insuranceList", insuranceL], ["#savingList", savingL], ["#investmentList", investL]]) {
    if (l.length > 1) $(id).insertAdjacentHTML("beforeend", `<li class="tx-none muted small budget-total">Total <b>${money(sum(l))}</b> a month</li>`);
  }
  renderIncomeYear();
  renderHistory();
}

// 📅 Income by year: take-home, gross pay and CPF from the payslips, gross pay split by what
// the payslip lines are (basic pay and allowances, road rewards, short-term bonus, outpatient
// GP/SP and flexible benefit, anything else), and a row per month (tap one to see it above).
const PAY_GROUPS = [
  ["flex", "Outpatient GP, SP & flex benefit", /outpatient|\bgp\b|\bsp\b|specialist|flex/i],
  ["road", "Road rewards", /road/i],
  ["sti", "Short-term bonus", /short[\s-]*term|\bsti\b|incentive plan|bonus/i],
  ["basic", "Basic pay + allowance", /basic|salary|wage|transport allowance|standby|on-call/i],
];
// Lines such as overtime, a long service award or a tax allowance (Bravo Rewards) fit none
// of the groups: they show as Other and are listed by name.
const payGroupOf = (name) => PAY_GROUPS.find(([, , re]) => re.test(name))?.[0] ?? "other";
let incomeYear = null; // the year picked, or null for the month being shown
function renderIncomeYear() {
  const all = (doc.incomes ?? []).filter((i) => filter === "all" || i.owner === filter);
  const years = [...new Set([...all.map((i) => i.date.slice(0, 4)), month.slice(0, 4)])].sort().reverse();
  const year = incomeYear && years.includes(incomeYear) ? incomeYear : month.slice(0, 4);
  const list = all.filter((i) => i.date.startsWith(year));
  const total = (l, f = (i) => i.a) => l.reduce((s, i) => s + f(i), 0);
  const pay = list.filter((i) => i.payslip);
  const ofKind = (k) => list.filter((i) => i.payslip?.kind === k);
  // The payslip lines of a list of incomes, by group: { basic, road, sti, flex, other }.
  const groups = (l) => {
    const g = { basic: 0, road: 0, sti: 0, flex: 0, other: 0 };
    for (const i of l) for (const [n, c] of i.payslip?.earnings ?? []) g[payGroupOf(n)] += c;
    return g;
  };
  // Lines that fit none of the groups, by name, with the months they were paid in.
  const others = new Map();
  for (const i of pay) for (const [n, c] of i.payslip.earnings ?? []) {
    if (payGroupOf(n) !== "other") continue;
    const o = others.get(n) ?? { a: 0, months: new Set() };
    o.a += c; o.months.add(i.date.slice(0, 7));
    others.set(n, o);
  }

  $("#incomeYearH").textContent = `📅 Income in ${year}`;
  $("#incomeYearSub").textContent = `${filter === "all" ? "Both of you" : filter}. Take-home is what was paid in; gross pay, its parts and CPF come from the payslips. Tap a month to see it, and an income for its payslip.`;
  $("#incomeYears").innerHTML = years.map((y) => `<button type="button" class="flow-chip${y === year ? " on" : ""}" data-year="${y}" role="radio" aria-checked="${y === year}">${y}</button>`).join("");

  const months = new Set(list.map((i) => i.date.slice(0, 7))).size;
  const yg = groups(pay);
  const pills = [["Take-home", total(list), "in"]];
  if (pay.length) {
    pills.push(["Gross pay", total(pay, (i) => i.payslip.gross)]);
    for (const k of ["basic", "road", "sti", "flex"]) if (yg[k]) pills.push([PAY_GROUPS.find((g) => g[0] === k)[1], yg[k]]);
    if (yg.other) pills.push(["Other pay", yg.other]);
    pills.push(["Your CPF", total(pay, (i) => i.payslip.cpf)], ["Employer CPF", total(pay, (i) => i.payslip.cpfEr)]);
  }
  if (ofKind("overtime").length) pills.push(["Overtime", total(ofKind("overtime"))]);
  if (months) pills.push([`Avg / month (${months} mo)`, total(list) / months]);
  $("#incomeYearPills").innerHTML = pills.map(([k, v, cls]) => `<span class="flow-pill${cls ? ` ${cls}` : ""}"><span>${esc(k)}</span><b>${cls ? "+" : ""}${money(v)}</b></span>`).join("");

  const byMonth = new Map();
  for (const i of [...list].sort((a, b) => b.date.localeCompare(a.date))) {
    const m = i.date.slice(0, 7);
    if (!byMonth.has(m)) byMonth.set(m, []);
    byMonth.get(m).push(i);
  }
  const showOther = !!yg.other;
  const cols = (l) => {
    const p = l.filter((i) => i.payslip);
    const dash = (v) => (p.length && v ? money(v) : "–");
    const g = groups(p);
    return `<td>${money(total(l))}</td><td>${p.length ? money(total(p, (i) => i.payslip.gross)) : "–"}</td>`
      + `<td>${dash(g.basic)}</td><td>${dash(g.road)}</td><td>${dash(g.sti)}</td><td>${dash(g.flex)}</td>${showOther ? `<td>${dash(g.other)}</td>` : ""}`
      + `<td>${p.length ? money(total(p, (i) => i.payslip.cpf)) : "–"}</td>`;
  };
  $("#incomeYearTable").innerHTML = list.length ? `
    <thead><tr><th scope="col">Month</th><th scope="col">Take-home</th><th scope="col">Gross</th><th scope="col">Basic + allowance</th><th scope="col">Road rewards</th><th scope="col">Short-term bonus</th><th scope="col">GP, SP & flex</th>${showOther ? '<th scope="col">Other</th>' : ""}<th scope="col">Your CPF</th></tr></thead>
    <tbody>${[...byMonth].map(([m, l]) => `<tr data-month="${m}" class="${m === month ? "on" : ""}"><th scope="row">${monthName(m, { month: "short", year: "numeric" })}</th>${cols(l)}</tr>`).join("")}</tbody>
    <tfoot><tr><th scope="row">${year}</th>${cols(list)}</tr></tfoot>`
    : `<tbody><tr><td class="muted">No income in ${year} yet.</td></tr></tbody>`;
  $("#incomeYearOther").innerHTML = others.size ? `Not in the four groups: ${[...others].sort((a, b) => b[1].a - a[1].a)
    .map(([n, o]) => `<b>${esc(n)}</b> ${money(o.a)} (${[...o.months].sort().map((m) => monthName(m, { month: "short" })).join(", ")})`).join("; ")}.` : "";
  $("#incomeYearOther").hidden = !others.size;
}
$("#incomeYears").addEventListener("click", (e) => {
  const b = e.target.closest("[data-year]");
  if (b) { incomeYear = b.dataset.year; renderIncomeYear(); }
});
$("#incomeYearTable").addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-month]");
  if (!tr) return;
  month = tr.dataset.month;
  incomeYear = month.slice(0, 4);
  openCell = null;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ---------------------------------------------------------------- 📜 month by month

// One person's month: from the spreadsheet kept before the app (doc.history) where there is
// a row, otherwise worked out from the app: take-home income (💰 Income), fixed expenses and
// insurance, everyday spending, and what was saved or invested (savings, investment plans
// and investments such as Syfe). Amounts in cents; bank is null when not known.
function monthRowFor(p, m) {
  const h = (doc.history ?? []).find((x) => x.owner === p && x.month === m);
  // A balance from a statement (setBank) wins over the spreadsheet's.
  const bal = (doc.balances ?? []).find((x) => x.owner === p && x.month === m);
  // Plan premiums the spreadsheet kept inside Fixed (h.plans) count as saved, as they do in the app.
  if (h) return { month: m, src: "sheet", bank: bal ? bal.bank : h.bank, income: h.net, fixed: h.fixed - (h.plans ?? 0), spent: h.spent, saved: h.saved + (h.plans ?? 0), surplus: h.surplus };
  const income = sum((doc.incomes ?? []).filter((i) => i.owner === p && i.date.startsWith(m)));
  const lines = (kinds) => sum((doc.budget ?? []).filter((b) => b.owner === p && kinds.includes(b.kind) && budgetApplies(b, m)));
  const fixed = lines(["fixed", "insurance"]);
  const spent = spentFor(m, p);
  const saved = lines(["saving", "investment"]) + Math.round(sum(investEntries(p).filter((e) => !e.line && e.date.startsWith(m))));
  if (!income && !spent && !saved) return null;
  return { month: m, src: "app", owner: p, bank: bal?.bank ?? null, income, fixed, spent, saved, surplus: income - fixed - spent - saved };
}

// Every month with data for the person filter, newest first. The app's own months start
// after the last spreadsheet month.
function monthRows(who = filter) {
  const ps = peopleIn(who);
  const hist = doc.history ?? [];
  const months = new Set(hist.filter((h) => ps.includes(h.owner)).map((h) => h.month));
  const lastSheet = [...months].sort().at(-1) ?? "0000-00";
  for (let m = thisMonth(); m > lastSheet && m >= "2023-01"; m = shiftMonth(m, -1)) months.add(m);
  const rows = [];
  for (const m of [...months].sort().reverse()) {
    const per = ps.map((p) => {
      const ownLast = hist.filter((h) => h.owner === p).map((h) => h.month).sort().at(-1) ?? "0000-00";
      return m <= ownLast && !hist.some((h) => h.owner === p && h.month === m) ? null : monthRowFor(p, m);
    }).filter(Boolean);
    if (!per.length) continue;
    const add = (k) => per.reduce((s, r) => s + r[k], 0);
    rows.push({ month: m, src: per.every((r) => r.src === "sheet") ? "sheet" : per.every((r) => r.src === "app") ? "app" : "mixed",
      people: per.length, missing: per.filter((r) => r.src === "app" && !r.income).map((r) => r.owner), bank: per.length === ps.length && per.every((r) => r.bank !== null) ? add("bank") : null,
      income: add("income"), fixed: add("fixed"), spent: add("spent"), saved: add("saved"), surplus: add("surplus") });
  }
  return rows;
}

// The requirement: spending (fixed expenses, insurance and everyday spending) within 60% of
// income (55% non-negotiables + 5% surplus) and at least 40% saved or invested (10% debt or
// investment + 15% short-term + 15% long-term).
const SPEND_MAX = 0.6, SAVE_MIN = 0.4;
function checkOf(r) {
  if (r.missing?.length || !r.income) return { cls: "todo", text: `No income${r.missing?.length ? ` for ${r.missing.join(" & ")}` : ""}`, spendPct: null, savePct: null };
  const spendPct = (r.fixed + r.spent) / r.income, savePct = r.saved / r.income;
  const over = spendPct > SPEND_MAX, short = savePct < SAVE_MIN;
  const text = !over && !short ? "✅ On track" : over && short ? "⚠️ Over & short" : over ? "⚠️ Overspent" : "🟡 Saving short";
  return { cls: !over && !short ? "ok" : over ? "over" : "near", text, spendPct, savePct };
}
const pctOf = (v) => (v === null ? "–" : `${Math.round(v * 100)}%`);

let historyYear = null;
function renderHistory() {
  const rows = monthRows();
  const whose = filter === "all" ? "Both of you" : filter;
  if (!rows.length) {
    $("#historySub").textContent = "Nothing yet.";
    $("#historyYears").innerHTML = $("#historyPills").innerHTML = $("#historyTable").innerHTML = "";
    return;
  }
  const years = [...new Set(rows.map((r) => r.month.slice(0, 4)))].sort().reverse();
  const year = historyYear && years.includes(historyYear) ? historyYear : years.includes(month.slice(0, 4)) ? month.slice(0, 4) : years[0];
  const list = rows.filter((r) => r.month.startsWith(year));
  const tot = (l, k) => l.reduce((s, r) => s + r[k], 0);

  // How you're doing: the last 12 complete months (this month is still going).
  const recent = rows.filter((r) => r.month < thisMonth() && r.income && !r.missing.length).slice(0, 12);
  const inc = tot(recent, "income"), spend = tot(recent, "fixed") + tot(recent, "spent"), saved = tot(recent, "saved");
  const onTrack = recent.filter((r) => checkOf(r).cls === "ok").length;
  const banks = rows.filter((r) => r.bank !== null);
  const bankNow = banks[0], bankYearAgo = banks.find((r) => r.month <= shiftMonth(banks[0]?.month ?? thisMonth(), -12));
  let verdict = "";
  if (recent.length) {
    const sp = spend / inc, sv = saved / inc;
    verdict = `Over the last ${recent.length} month${recent.length === 1 ? "" : "s"}, ${whose.toLowerCase() === "both of you" ? "you" : whose} spent ${pctOf(sp)} of income (target: at most 60%) and saved or invested ${pctOf(sv)} (target: at least 40%). `
      + `${onTrack} of ${recent.length} months were on track. `
      + (sp <= SPEND_MAX && sv >= SAVE_MIN ? "✅ Overall you're meeting the requirement."
        : sp > SPEND_MAX ? `⚠️ Spending is ${money(spend - inc * SPEND_MAX)} over the 60% limit across these months.`
        : `🟡 Spending is within the limit, but saving is ${money(inc * SAVE_MIN - saved)} short of 40% across these months.`)
      + (bankNow && bankYearAgo ? ` Bank balance: ${money(bankNow.bank)} (${monthName(bankNow.month, { month: "short", year: "numeric" })}), ${bankNow.bank >= bankYearAgo.bank ? "up" : "down"} ${money(Math.abs(bankNow.bank - bankYearAgo.bank))} on a year before.` : "");
  }
  $("#historySub").textContent = `${whose}. Income is take-home (after CPF). Months before the app come from your spreadsheet 📄 (savings and investment plan premiums it kept in Fixed count as saved); later months are worked out from the app. The check: spend at most 60% of income, save or invest at least 40%. Tap a month to see it above.`;
  $("#historyVerdict").textContent = verdict;
  $("#historyVerdict").hidden = !verdict;
  $("#historyYears").innerHTML = years.map((y) => `<button type="button" class="flow-chip${y === year ? " on" : ""}" data-year="${y}" role="radio" aria-checked="${y === year}">${y}</button>`).join("");

  // Year totals count only months with everyone's income, so a missing payslip doesn't skew them.
  const full = list.filter((r) => r.income && !r.missing?.length);
  const yi = tot(full, "income"), ys = tot(full, "fixed") + tot(full, "spent"), yv = tot(full, "saved");
  const yOk = full.filter((r) => checkOf(r).cls === "ok").length;
  $("#historyPills").innerHTML = [["Income", yi, "in"], ["Spent (fixed + everyday)", ys], ["Saved & invested", yv], ["Saving rate", null, "", yi ? pctOf(yv / yi) : "–"], ["On track", null, "", `${yOk} of ${full.length} months`]]
    .map(([k, v, cls, txt]) => `<span class="flow-pill${cls ? ` ${cls}` : ""}"><span>${esc(k)}</span><b>${txt ?? `${cls ? "+" : ""}${money(v)}`}</b></span>`).join("");

  const cells = (r) => {
    const c = checkOf(r);
    return `<td>${money(r.income)}</td><td>${money(r.fixed)}</td><td>${money(r.spent)}</td><td>${money(r.saved)}${c.savePct === null ? "" : `<small>${pctOf(c.savePct)}</small>`}</td>
      <td class="${r.surplus < 0 ? "neg" : ""}">${r.surplus < 0 ? "−" : ""}${money(Math.abs(r.surplus))}</td><td>${r.bank === null ? "–" : money(r.bank)}</td>
      <td><span class="b-status ${c.cls}" title="Spent ${pctOf(c.spendPct)} of income, saved ${pctOf(c.savePct)}">${c.text}</span>${c.spendPct === null ? "" : `<small>spent ${pctOf(c.spendPct)}</small>`}</td>`;
  };
  const totalRow = { income: yi, fixed: tot(full, "fixed"), spent: tot(full, "spent"), saved: yv, surplus: tot(full, "surplus"), bank: list[0]?.bank ?? null };
  $("#historyTable").innerHTML = `
    <thead><tr><th scope="col">Month</th><th scope="col">Income</th><th scope="col">Fixed</th><th scope="col">Spent</th><th scope="col">Saved</th><th scope="col">Surplus</th><th scope="col">Bank</th><th scope="col">Check</th></tr></thead>
    <tbody>${list.map((r) => `<tr data-month="${r.month}" class="${r.month === month ? "on" : ""}"><th scope="row">${monthName(r.month, { month: "short", year: "numeric" })}${r.src === "sheet" ? ' <span title="From your spreadsheet">📄</span>' : ""}${r.month === thisMonth() ? ' <small>so far</small>' : ""}</th>${cells(r)}</tr>`).join("")}</tbody>
    <tfoot><tr><th scope="row">${year}${full.length < list.length ? `<small>${full.length} month${full.length === 1 ? "" : "s"} with income</small>` : ""}</th>${cells(totalRow)}</tr></tfoot>`;
}
$("#historyYears").addEventListener("click", (e) => {
  const b = e.target.closest("[data-year]");
  if (b) { historyYear = b.dataset.year; renderHistory(); }
});
$("#historyTable").addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-month]");
  if (!tr) return;
  month = tr.dataset.month;
  historyYear = month.slice(0, 4);
  openCell = null;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// The payslip behind a pay entry, shown in its dialog.
function payslipHtml(p, net) {
  const kind = { pay: "Pay", bonus: "Bonus", overtime: "Overtime pay" }[p.kind] ?? "Pay";
  return `<h3>📄 Payslip${p.period ? ` · ${esc(p.period)}` : ""} · ${kind}</h3>
    <table>
      ${p.earnings.map(([n, c]) => `<tr><td>${esc(n)}</td><td>${money(c)}</td></tr>`).join("")}
      <tr class="sum"><td>Gross</td><td>${money(p.gross)}</td></tr>
      ${p.deductions.map(([n, c]) => `<tr><td>− ${esc(n)}</td><td>${money(c)}</td></tr>`).join("")}
      <tr class="sum"><td>Take-home</td><td>${money(net)}</td></tr>
      ${p.cpfEr ? `<tr class="sub"><td>Employer CPF (on top, not paid to you)</td><td>${money(p.cpfEr)}</td></tr>` : ""}
    </table>`;
}

function budgetRow(b) {
  const emoji = b.kind === "insurance" ? insuranceCat(b)[1] : BUDGET_KINDS[b.kind][0];
  const short = (ym) => monthName(ym, { month: "short", year: "numeric" });
  const chips = [];
  if (filter === "all") chips.push(esc(b.owner));
  chips.push(b.once ? `Only ${short(b.from)}` : `Monthly since ${short(b.from)}${b.to ? `, until ${short(b.to)}` : ""}`);
  return `<li><button type="button" class="tx" data-budget="${esc(b.id)}" aria-label="Edit ${esc(b.name)} ${money(b.a)}">
    <span class="tx-icon ${b.kind}"><span>${emoji}</span></span>
    <span class="tx-main"><b>${esc(b.name)}</b><span class="tx-chips">${chips.map((x) => `<span class="tx-chip">${x}</span>`).join("")}</span>
      ${b.note ? `<span class="tx-note">${esc(b.note)}</span>` : ""}</span>
    <span class="tx-amt"><b>−${money(b.a)}</b></span>
  </button></li>`;
}

let editingBudget = null;
const budgetForm = $("#budgetForm");
const budgetKind = () => budgetForm.querySelector('input[name="budgetKind"]:checked')?.value ?? "fixed";
const budgetOnce = () => budgetForm.querySelector('input[name="budgetOnce"]:checked')?.value === "once";
const budgetFrom = () => editingBudget?.from ?? month;

function updateBudgetDlg() {
  const [, noun] = BUDGET_KINDS[budgetKind()];
  const from = budgetFrom();
  const name = (ym) => monthName(ym);
  $("#budgetTitle").textContent = `${editingBudget ? "Edit" : "Add"} ${noun}`;
  $("#budgetSubmit").textContent = editingBudget ? "Save" : "Add";
  $("#budgetOnceLabel").textContent = `Only ${monthName(from, { month: "short", year: "numeric" })}`;
  const to = editingBudget?.to;
  $("#budgetCatWrap").hidden = budgetKind() !== "insurance";
  $("#budgetFromNote").textContent = budgetOnce() ? `Counts in ${name(from)} only.`
    : `Counts every month from ${name(from)}${to && !budgetOnce() ? ` until ${name(to)}` : " onwards"}.`;
}

function openBudget(kind, item = null) {
  if (!doc) return;
  editingBudget = item;
  budgetForm.reset();
  const f = budgetForm.elements;
  budgetForm.querySelector(`input[name="budgetKind"][value="${item?.kind ?? kind}"]`).checked = true;
  budgetForm.querySelector(`input[name="budgetOnce"][value="${item?.once ? "once" : "monthly"}"]`).checked = true;
  f.name.value = item?.name ?? "";
  f.amount.value = item ? (item.a / 100).toFixed(2) : "";
  f.note.value = item?.note ?? "";
  chips("#budgetOwners", "budgetOwner", doc.people.map((p) => ({ value: p, label: esc(p) })),
    item?.owner ?? (filter !== "all" ? filter : me() ?? doc.people[0]));
  chips("#budgetCats", "budgetCat", INSURANCE_CATS.map(([id, e, n]) => ({ value: id, label: `<span class="emoji">${e}</span>${esc(n)}` })),
    item?.kind === "insurance" ? insuranceCat(item)[0] : "life");
  $("#budgetDelete").hidden = !item;
  // Stopping keeps a monthly line in the months before this one.
  const canStop = item && !item.once && item.from < month && (!item.to || item.to >= month);
  $("#budgetStop").hidden = !canStop;
  $("#budgetStop").textContent = `🛑 Stop from ${monthName(month, { month: "short" })}`;
  updateBudgetDlg();
  $("#budgetDlg").showModal();
  if (!item) setTimeout(() => f.name.focus(), 50);
}

budgetForm.addEventListener("change", updateBudgetDlg);
budgetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = budgetForm.elements;
  const a = parseCents(f.amount.value);
  if (!(a >= 0)) return toast("Enter an amount, e.g. 50 (0 to fill in later)");
  const body = { kind: budgetKind(), name: f.name.value, a, note: f.note.value, once: budgetOnce(), from: budgetFrom(),
    owner: budgetForm.querySelector('input[name="budgetOwner"]:checked')?.value ?? "",
    cat: budgetForm.querySelector('input[name="budgetCat"]:checked')?.value ?? "" };
  const ok = editingBudget
    ? await sync.runOp({ op: "updateBudget", id: editingBudget.id, ...body }, `Saved ${body.name}`)
    : await sync.runOp({ op: "addBudget", ...body }, `Added ${body.name}`);
  if (ok) $("#budgetDlg").close();
});
$("#budgetCancel").addEventListener("click", () => $("#budgetDlg").close());
$("#budgetStop").addEventListener("click", async () => {
  const b = editingBudget;
  if (!b || !confirm(`Stop ${b.name} from ${monthName(month)}? It still counts in the months before.`)) return;
  if (await sync.runOp({ op: "stopBudget", id: b.id, to: shiftMonth(month, -1) }, `Stopped ${b.name}`)) $("#budgetDlg").close();
});
$("#budgetDelete").addEventListener("click", async () => {
  const b = editingBudget;
  if (!b) return;
  const past = !b.once && b.from < month;
  if (!confirm(past ? `Delete ${b.name} from every month, including past ones? To keep it in past months, use Stop instead.` : `Delete ${b.name}?`)) return;
  if (await sync.runOp({ op: "deleteBudget", id: b.id }, "Removed")) $("#budgetDlg").close();
});

document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add-budget]");
  if (add) return openBudget(add.dataset.addBudget);
  const row = e.target.closest("[data-budget]");
  if (row) return openBudget(null, (doc.budget ?? []).find((b) => b.id === row.dataset.budget));
});
$("#addIncomeBtn").addEventListener("click", () => openIncome(null, month === thisMonth() ? {} : { date: `${month}-01` }));
$("#incomeList").addEventListener("click", (e) => {
  const inc = e.target.closest("[data-income]");
  if (inc) openIncome(doc.incomes.find((i) => i.id === inc.dataset.income));
});

// ---------------------------------------------------------------- add or edit income

let editingIncome = null;
const incomeForm = $("#incomeForm");

function openIncome(item = null, prefill = {}) {
  if (!doc) return;
  editingIncome = item;
  const f = incomeForm.elements;
  incomeForm.reset();
  f.date.value = item?.date ?? prefill.date ?? localToday();
  f.date.max = localToday();
  f.amount.value = item ? (item.a / 100).toFixed(2) : "";
  f.from.value = item?.from ?? "";
  f.note.value = item?.note ?? prefill.note ?? "";
  const owner = item?.owner ?? me() ?? doc.people[0];
  chips("#incomeSources", "incomeSource", INCOME_SOURCES.map(([id, e, n]) => ({ value: id, label: `<span class="emoji">${e}</span>${esc(n)}` })), item?.source ?? "transfer");
  chips("#incomeOwners", "incomeOwner", doc.people.map((p) => ({ value: p, label: esc(p) })), owner);
  // Accounts first (where transfers usually land), then cards.
  const mine = doc.cards.filter((c) => c.owner === owner).sort((a, b) => Number(isAccount(b)) - Number(isAccount(a)) || a.name.localeCompare(b.name));
  const others = doc.cards.filter((c) => c.owner !== owner);
  chips("#incomeAccounts", "incomeAccount", [{ value: "", label: "💵 Cash / other" },
    ...[...mine, ...others].map((c) => ({ value: c.id, label: `${isAccount(c) ? "🏦" : "💳"} ${esc(c.name)}${c.owner !== owner ? ` <span class="muted small">${esc(c.owner)}</span>` : ""}` }))],
    item?.account ?? "");
  $("#incomePayslip").hidden = !item?.payslip;
  $("#incomePayslip").innerHTML = item?.payslip ? payslipHtml(item.payslip, item.a) : "";
  $("#incomeTitle").textContent = item ? "Edit income" : "Add income";
  $("#incomeSubmit").textContent = item ? "Save" : "Add income";
  $("#incomeDelete").hidden = !item;
  $("#incomeDlg").showModal();
  if (!item) setTimeout(() => f.amount.focus(), 50);
}

incomeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = incomeForm.elements;
  const a = parseCents(f.amount.value);
  if (!(a >= 0)) return toast("Enter an amount, e.g. 50 (0 to fill in later)");
  const pick = (n) => incomeForm.querySelector(`input[name="${n}"]:checked`)?.value ?? "";
  const body = { date: f.date.value, a, source: pick("incomeSource"), owner: pick("incomeOwner"), account: pick("incomeAccount"), from: f.from.value, note: f.note.value };
  const ok = editingIncome
    ? await sync.runOp({ op: "updateIncome", id: editingIncome.id, ...body }, `Saved +${money(a)}`)
    : await sync.runOp({ op: "addIncome", ...body }, `💰 Added +${money(a)}`);
  if (ok) $("#incomeDlg").close();
});
$("#incomeCancel").addEventListener("click", () => $("#incomeDlg").close());
$("#incomeDelete").addEventListener("click", async () => {
  if (!editingIncome || !confirm("Delete this income?")) return;
  if (await sync.runOp({ op: "deleteIncome", id: editingIncome.id }, "Removed")) $("#incomeDlg").close();
});

// ---------------------------------------------------------------- add or edit an investment

let editingInvest = null;
const investForm = $("#investForm");

function openInvest(item = null, prefill = {}) {
  if (!doc) return;
  editingInvest = item;
  const f = investForm.elements;
  investForm.reset();
  f.date.value = item?.date ?? prefill.date ?? localToday();
  f.date.max = localToday();
  f.amount.value = item ? (item.a / 100).toFixed(2) : "";
  f.where.value = item?.where ?? "";
  f.note.value = item?.note ?? "";
  const type = item?.type ?? store.get("daily.lastInvestType") ?? "stocks";
  chips("#investTypeChoices", "investType", INVEST_TYPES.map(([id, e, n]) => ({ value: id, label: `<span class="emoji">${e}</span>${esc(n)}` })), type);
  chips("#investOwners", "investOwner", doc.people.map((p) => ({ value: p, label: esc(p) })), item?.owner ?? me() ?? (filter !== "all" ? filter : doc.people[0]));
  $("#investTitle").textContent = item ? "Edit investment" : "Add investment";
  $("#investSubmit").textContent = item ? "Save" : "Add investment";
  $("#investDelete").hidden = !item;
  $("#investDlg").showModal();
  if (!item) setTimeout(() => f.amount.focus(), 50);
}

investForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = investForm.elements;
  const a = parseCents(f.amount.value);
  if (!(a > 0)) return toast("Enter an amount, e.g. 500");
  const pick = (n) => investForm.querySelector(`input[name="${n}"]:checked`)?.value ?? "";
  const body = { date: f.date.value, a, type: pick("investType"), owner: pick("investOwner"), where: f.where.value, note: f.note.value };
  const ok = editingInvest
    ? await sync.runOp({ op: "updateInvestment", id: editingInvest.id, ...body }, `Saved ${money(a)}`)
    : await sync.runOp({ op: "addInvestment", ...body }, `📈 Added ${money(a)}`);
  if (!ok) return;
  store.set("daily.lastInvestType", body.type);
  if (body.date.slice(0, 7) !== month) month = body.date.slice(0, 7);
  $("#investDlg").close();
  render();
});
$("#investCancel").addEventListener("click", () => $("#investDlg").close());
$("#investDelete").addEventListener("click", async () => {
  if (!editingInvest || !confirm("Delete this investment?")) return;
  if (await sync.runOp({ op: "deleteInvestment", id: editingInvest.id }, "Removed")) $("#investDlg").close();
});

// Expense / Income / Invest switch at the top of the add form (new personal entries only).
$("#kindSwitch").addEventListener("change", (e) => {
  if (e.target.value === "expense") return;
  const date = form.elements.date.value;
  e.target.form.querySelector('input[name="entryKind"][value="expense"]').checked = true;
  $("#addDlg").close();
  if (e.target.value === "income") openIncome(null, { date });
  else openInvest(null, { date });
});

function openAdd(prefill = {}, item = null) {
  if (!doc) return;
  editing = item;
  $("#addDelete").hidden = !item;
  $("#kindSwitch").hidden = !!item;
  form.querySelector('input[name="entryKind"][value="expense"]').checked = true;
  const kind = item?.kind ?? screen;
  form.querySelector(`input[name="entryShared"][value="${kind}"]`).checked = true;
  const f = form.elements;
  // New expenses always start on Food (or the first category if Food was removed).
  const cat = item?.cat ?? prefill.cat ?? "food";
  chips("#catChoices", "cat", doc.categories.map((c) => ({ value: c.id, label: `<span class="emoji">${esc(c.emoji)}</span>${esc(c.name)}` })),
    doc.categories.some((c) => c.id === cat) ? cat : doc.categories[0].id);
  const people = doc.people.map((p) => ({ value: p, label: esc(p) }));
  chips("#ownerChoices", "owner", people, item?.owner ?? me() ?? (filter !== "all" ? filter : doc.people[0]));
  chips("#payerChoices", "payer", people, item?.paidBy ?? me() ?? doc.people[0]);
  renderCardChoices(item?.card ?? "", item?.owner ?? me() ?? (filter !== "all" ? filter : doc.people[0]));
  cardTouched = !!item;
  const shares = item?.shares ?? {};
  const equal = !item || doc.people.every((p) => Math.abs((shares[p] ?? 0) - 1 / doc.people.length) < 0.001);
  form.querySelector(`input[name="split"][value="${equal ? "equal" : "custom"}"]`).checked = true;
  $("#splitCustom").innerHTML = doc.people.map((p) => `<label>${esc(p)} pays (%)
    <input name="${esc(p)}" type="number" min="0" max="100" step="1" inputmode="numeric" value="${Math.round((equal ? 1 / doc.people.length : shares[p] ?? 0) * 100)}" /></label>`).join("");
  f.date.value = item?.date ?? prefill.date ?? localToday();
  f.date.max = localToday();
  f.amount.value = item ? (item.a / 100).toFixed(2) : "";
  f.note.value = item?.note ?? "";
  showFormKind();
  $("#addSubmit").textContent = item ? "Save changes" : "Add";
  updateSplitUI();
  updateCardUI();
  $("#addDlg").showModal();
  f.amount.focus();
}

form.addEventListener("input", (e) => {
  if (e.target.name === "card") cardTouched = true;
  if (e.target.name === "entryShared") showFormKind();
  updateSplitUI();
  updateCardUI();
});
$("#addCancel").addEventListener("click", () => $("#addDlg").close());
$("#addDelete").addEventListener("click", async () => {
  if (editing && (await sync.runOp({ op: "deleteItem", id: editing.id }, `Deleted ${money(editing.a)}`))) $("#addDlg").close();
});
document.addEventListener("click", (e) => { if (e.target.closest("[data-add]")) (view === "invest" ? openInvest() : openAdd()); });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = parseCents(form.elements.amount.value);
  if (!(a > 0)) return toast("Enter an amount, e.g. 12.50");
  const kind = formKind();
  const body = {
    kind, date: form.elements.date.value, cat: radioValue("cat"), a, note: form.elements.note.value, card: radioValue("card") || "",
    ...(kind === "personal" ? { owner: radioValue("owner") } : { paidBy: cardOf(radioValue("card"))?.owner ?? radioValue("payer"), shares: splitShares() }),
  };
  const submit = $("#addSubmit");
  submit.disabled = true;
  const ok = await sync.runOp(editing ? { op: "updateItem", id: editing.id, ...body } : { op: "addItem", ...body },
    `${editing ? "Saved" : "Added"} ${money(a)}${kind !== screen ? ` to ${kind === "shared" ? "Shared" : "Daily"} spending` : ""}${isSavingItem(doc, body) ? " · it's an investment, so it's under 📈 Invest" : ""}`);
  submit.disabled = false;
  if (!ok) return;
  if (body.date.slice(0, 7) !== month) month = body.date.slice(0, 7);
  $("#addDlg").close();
  render();
});

// ---------------------------------------------------------------- settle up

$("#settleBtn").addEventListener("click", () => {
  const t = balances()[0];
  const f = $("#settleForm").elements;
  const opts = doc.people.map((p) => `<option>${esc(p)}</option>`).join("");
  f.from.innerHTML = opts;
  f.to.innerHTML = opts;
  f.from.value = t?.from ?? doc.people[1] ?? doc.people[0];
  f.to.value = t?.to ?? doc.people[0];
  f.amount.value = t ? (t.a / 100).toFixed(2) : "";
  f.date.value = localToday();
  f.note.value = "";
  $("#settleDlg").showModal();
});
$("#settleCancel").addEventListener("click", () => $("#settleDlg").close());
$("#settleForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  const a = parseCents(f.amount.value);
  if (!(a > 0)) return toast("Enter an amount, e.g. 42.50");
  if (await sync.runOp({ op: "addSettlement", from: f.from.value, to: f.to.value, a, date: f.date.value, note: f.note.value },
    `Recorded ${f.from.value} paying ${f.to.value} ${money(a)}`)) $("#settleDlg").close();
});

// ---------------------------------------------------------------- settings

function renderSettings() {
  renderGuideEdit();
  if ($("#settingsDlg").contains(document.activeElement)) return;
  $("#peopleInputs").innerHTML = doc.people.map((p, n) => `<label>Person ${n + 1} <input name="p${n}" value="${esc(p)}" maxlength="30" required /></label>`).join("");
  $("#budgetInputs").innerHTML = doc.people.map((p) => `<label>${esc(p)}'s monthly take-home pay (S$)
    <input name="${esc(p)}" inputmode="decimal" autocomplete="off" placeholder="e.g. 4,500" value="${doc.budgetIncome?.[p] ? (doc.budgetIncome[p] / 100).toFixed(2) : ""}" /></label>`).join("");
  const bucketSelect = (sel) => BUCKETS.map((b) => `<option value="${b.id}" ${b.id === sel ? "selected" : ""}>${b.emoji} ${esc(b.name)}</option>`).join("");
  $("#catAddBucket").innerHTML = bucketSelect("needs");
  $("#catForm").classList.add("has-bucket");
  $("#catList").innerHTML = doc.categories.map((c) => `<li data-id="${esc(c.id)}" class="has-bucket">
    <input class="emoji-in" name="emoji" value="${esc(c.emoji)}" maxlength="8" aria-label="Emoji" />
    <input name="name" value="${esc(c.name)}" maxlength="40" aria-label="Category name" />
    <select name="bucket" aria-label="Budget group for ${esc(c.name)}">${bucketSelect(c.bucket ?? "needs")}</select>
    <span class="acts"><button type="button" class="icon-btn" data-remove-cat title="Remove">🗑</button></span></li>`).join("");
}

// Redraws settings even while a field in it has focus (after a refused or finished edit).
function renderSettingsNow() {
  document.activeElement?.blur();
  renderSettings();
}
$("#settingsToCards").addEventListener("click", () => {
  $("#settingsDlg").close();
  setView("cards");
});

$("#settingsBtn").addEventListener("click", () => { if (doc) { renderSettings(); $("#settingsDlg").showModal(); } });
$("#closeSettings").addEventListener("click", () => $("#settingsDlg").close());
$("#peopleForm").addEventListener("submit", (e) => {
  e.preventDefault();
  sync.runOp({ op: "updateSettings", people: [...e.target.querySelectorAll("input")].map((i) => i.value) }, "Names saved");
});
$("#catList").addEventListener("change", (e) => {
  const li = e.target.closest("li");
  sync.runOp({ op: "editCategory", id: li.dataset.id, name: li.querySelector('[name="name"]').value, emoji: li.querySelector('[name="emoji"]').value, bucket: li.querySelector('[name="bucket"]').value });
});
$("#catList").addEventListener("click", (e) => {
  if (e.target.closest("[data-remove-cat]")) sync.runOp({ op: "removeCategory", id: e.target.closest("li").dataset.id }, "Category removed");
});
$("#catForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { name, emoji, bucket } = Object.fromEntries(new FormData(e.target));
  if (await sync.runOp({ op: "addCategory", name, emoji, bucket }, `Added ${name}`)) e.target.reset();
});
$("#budgetIncomeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const income = {};
  for (const input of e.target.querySelectorAll("input")) {
    const v = input.value.trim();
    if (!v) continue;
    const c = parseCents(v);
    if (!(c > 0)) return toast(`Enter ${input.name}'s pay as a number, e.g. 4500`);
    income[input.name] = c;
  }
  if (await sync.runOp({ op: "setBudgetIncome", income }, "Incomes saved")) renderSettingsNow();
});

$("#csvBtn").addEventListener("click", () => {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const rows = [...doc.items].sort((a, b) => a.date.localeCompare(b.date));
  const lines = [["Date", "Type", "Category", "Note", "Amount (SGD)", "Whose / paid by", "Split", "Card", "Added by"].map(q).join(","),
    ...rows.map((i) => [i.date, i.kind, q(catOf(i.cat).name), q(i.note), (i.a / 100).toFixed(2), q(i.owner ?? i.paidBy),
      q(i.shares ? Object.entries(i.shares).map(([p, f]) => `${p} ${Math.round(f * 100)}%`).join(" / ") : ""),
      q(cardOf(i.card) ? `${cardOf(i.card).owner}'s ${cardOf(i.card).name}` : ""), q(i.by)].join(","))];
  downloadFile(`our-expenses_${localToday()}.csv`, lines.join("\n"), "text/csv");
});
$("#jsonBtn").addEventListener("click", () => downloadFile(`our-expenses_${localToday()}.json`, JSON.stringify(doc, null, 2), "application/json"));

// ---------------------------------------------------------------- navigation

function openFold(id) {
  for (const btn of document.querySelectorAll(".fold-tab")) {
    const open = btn.dataset.fold === id;
    btn.classList.toggle("active", open);
    btn.setAttribute("aria-expanded", String(open));
    $(`#${btn.dataset.fold}`).hidden = !open;
  }
  store.set("daily.fold", id ?? "");
}
$(".fold-tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".fold-tab");
  if (btn) { openFold(btn.classList.contains("active") ? null : btn.dataset.fold); render(); }
});

$("#personFilter").addEventListener("change", (e) => {
  filter = e.target.value;
  store.set("daily.filter", filter);
  openCell = null;
  gridToTop = true;
  render();
});
$("#prevMonth").addEventListener("click", () => { month = shiftMonth(month, -1); openCell = null; render(); });
$("#nextMonth").addEventListener("click", () => { month = shiftMonth(month, 1); openCell = null; render(); });

function readScreen() {
  screen = location.hash === "#shared" ? "shared" : "personal";
  if (location.hash === "#invest") view = "invest";
  else if (view === "invest") view = "home";
  if (screen === "shared" && view === "income") view = "home";
  openCell = null;
  gridToTop = true;
  render();
}

$("#gridToday").addEventListener("click", () => {
  $("#grid").parentElement.scrollTo({ top: 0, behavior: "smooth" });
});
$("#gridDate").addEventListener("click", (e) => { try { e.target.showPicker(); } catch { /* opens natively */ } });
$("#gridDate").addEventListener("change", (e) => {
  goToDay(e.target.value);
  e.target.value = "";
});
window.addEventListener("hashchange", readScreen);

setInterval(() => { if (doc) renderLog(); }, 60000);
openFold(store.get("daily.fold") || null);
setupIdentity();
readScreen();
sync.start();
