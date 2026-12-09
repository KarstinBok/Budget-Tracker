// ✨ Daily insights panel on the home page and the overview: what yesterday's spending,
// food, weight and water say, for the person using this phone (tabs for the other).
// The insights are worked out on the server and change once a day at 7 AM Singapore
// time (netlify/lib/insights.mjs, /api/insights).

import { esc, store, fetchJson, fmtDay } from "/common.js";

const SHOWN = 3; // the rest open with "Show all"

const me = (people) => {
  const n = (localStorage.getItem("trip.name") || "").toLowerCase().replace(/\s+/g, "");
  return people.find((p) => n && (n.startsWith(p.toLowerCase()) || p.toLowerCase().startsWith(n))) ?? null;
};

export async function mountInsights(el) {
  if (!el) return;
  el.innerHTML = `<div class="hub-panel-head"><h2>✨ Daily insights</h2></div><p class="muted small">Loading…</p>`;
  let snap;
  try { snap = await fetchJson("/api/insights"); } catch {
    el.innerHTML = `<div class="hub-panel-head"><h2>✨ Daily insights</h2></div><p class="muted small">Couldn't load the insights. Try again later.</p>`;
    return;
  }
  const people = Object.keys(snap.people ?? {});
  if (!people.length) { el.hidden = true; return; }
  let who = store.get("insights.who");
  if (!people.includes(who)) who = me(people) ?? people[0];
  let all = false;

  const render = () => {
    const list = snap.people[who] ?? [];
    const shown = all ? list : list.slice(0, SHOWN);
    el.innerHTML = `<div class="hub-panel-head ins-head">
        <div><h2>✨ Daily insights</h2><p class="ins-sub">About ${esc(fmtDay(snap.day))} · new every day at 7 AM</p></div>
        ${people.length > 1 ? `<div class="ins-who" role="radiogroup" aria-label="Whose insights">${people.map((p) => `<button type="button" role="radio" aria-checked="${p === who}" data-who="${esc(p)}">${esc(p)}</button>`).join("")}</div>` : ""}
      </div>
      ${list.length ? `<ul class="ins-list">${shown.map((x) => `<li class="ins ins-${x.tone}"><a href="${esc(x.href || "#")}">
          <span class="ins-icon" aria-hidden="true">${esc(x.icon)}</span>
          <span class="ins-text"><b>${esc(x.title)}</b><small>${esc(x.text)}</small></span></a></li>`).join("")}</ul>
        ${list.length > SHOWN ? `<button type="button" class="ins-more" data-more>${all ? "Show less" : `Show all ${list.length}`}</button>` : ""}`
      : `<p class="muted small">Nothing to go on yet for ${esc(who)}. Log spending, food, weight or water and tomorrow's insights will use it.</p>`}`;
  };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-who]");
    if (b) { who = b.dataset.who; store.set("insights.who", who); all = false; render(); return; }
    if (e.target.closest("[data-more]")) { all = !all; render(); }
  });
  render();
}
