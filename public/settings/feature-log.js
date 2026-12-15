// 🧩 Feature log in ⚙️ Settings: every feature of the app, read from public/data/features.js
// (the same data FEATURES.md is made from). Search, status and layer filters, collapsible
// categories, technical details per feature and the changelog. No network calls beyond
// loading the bundled data file.

import log, { CATEGORIES } from "/data/features.js";
import { $, esc } from "/common.js";

const STATUS = { live: "Live", beta: "Beta", partial: "Partial", deprecated: "Deprecated", planned: "Planned" };
const LAYER = { frontend: "Frontend", backend: "Backend", fullstack: "Full stack", infra: "Infra", tooling: "Tooling" };
const AUDIENCE = { user: "Everyone", admin: "Owner", internal: "Internal", developer: "Developer" };
const on = { status: new Set(), layer: new Set() };
let query = "";

const fmtDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// Filter chips: only the values the log uses, each with its count.
function chips(key, names) {
  const counts = {};
  for (const f of log.features) counts[f[key]] = (counts[f[key]] ?? 0) + 1;
  return Object.keys(names).filter((k) => counts[k]).map((k) =>
    `<button type="button" class="chip fl-chip" data-${key}="${k}" aria-pressed="false">${names[k]} <small>${counts[k]}</small></button>`).join("");
}

function matches(f) {
  if (on.status.size && !on.status.has(f.status)) return false;
  if (on.layer.size && !on.layer.has(f.layer)) return false;
  if (!query) return true;
  return `${f.name} ${f.description} ${f.notes ?? ""}`.toLowerCase().includes(query);
}

function item(f) {
  const tech = [
    `<dt>Files</dt><dd>${f.files.map((p) => `<code>${esc(p)}</code>`).join(" ")}</dd>`,
    f.services?.length ? `<dt>Services</dt><dd>${f.services.map(esc).join(", ")}</dd>` : "",
    f.envVars?.length ? `<dt>Env vars</dt><dd>${f.envVars.map((v) => `<code>${esc(v)}</code>`).join(" ")}</dd>` : "",
    f.addedOn ? `<dt>Added</dt><dd>${fmtDate(f.addedOn)}</dd>` : "",
    `<dt>ID</dt><dd><code>${esc(f.id)}</code></dd>`,
  ].join("");
  return `<li class="fl-item">
    <div class="fl-top"><b>${esc(f.name)}</b><span class="fl-status fl-${f.status}">${STATUS[f.status]}</span>
      <span class="tag">${AUDIENCE[f.audience]} · ${LAYER[f.layer]}</span></div>
    <p>${esc(f.description)}</p>
    ${f.notes ? `<p class="muted small">${esc(f.notes)}</p>` : ""}
    <details class="fl-tech"><summary>Technical details</summary><dl>${tech}</dl></details>
  </li>`;
}

function render() {
  const filtering = Boolean(query || on.status.size || on.layer.size);
  const groups = CATEGORIES.map((c) => [c, log.features.filter((f) => f.category === c)]).filter(([, all]) => all.length);
  let shown = 0;
  $("#flGroups").innerHTML = groups.map(([c, all]) => {
    const list = all.filter(matches);
    shown += list.length;
    if (!list.length) return "";
    const count = filtering ? `${list.length} of ${all.length}` : `${all.length}`;
    return `<details class="fl-group"${filtering ? " open" : ""}>
      <summary><span>${esc(c)}</span><span class="badge">${count}</span></summary>
      <ul class="fl-list">${list.map(item).join("")}</ul>
    </details>`;
  }).join("") || `<p class="muted small">No features match.</p>`;
  $("#flShown").textContent = filtering ? `Showing ${shown} of ${log.features.length} features` : "";
}

$("#flMeta").innerHTML = `<b>${esc(log.app)}</b> · version ${esc(log.version)} · updated ${fmtDate(log.lastUpdated)} · <b>${log.features.length}</b> features`;
$("#flStatus").innerHTML = chips("status", STATUS);
$("#flLayer").innerHTML = chips("layer", LAYER);
$("#flChangelog").innerHTML = log.changelog.map((c) => `<li><span class="muted small">${fmtDate(c.date)}</span> ${esc(c.summary)}</li>`).join("");

let typing;
$("#flSearch").addEventListener("input", (e) => {
  clearTimeout(typing);
  typing = setTimeout(() => { query = e.target.value.trim().toLowerCase(); render(); }, 150);
});
for (const id of ["#flStatus", "#flLayer"]) {
  $(id).addEventListener("click", (e) => {
    const b = e.target.closest(".fl-chip");
    if (!b) return;
    const [key, value] = b.dataset.status ? ["status", b.dataset.status] : ["layer", b.dataset.layer];
    if (on[key].has(value)) on[key].delete(value);
    else on[key].add(value);
    b.setAttribute("aria-pressed", String(on[key].has(value)));
    render();
  });
}
render();
