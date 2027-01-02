// Which modules this installation has (see modules.js), for the pages. Loaded by common.js, so
// every page hides the links to modules it doesn't have, and a page of one goes to Settings.
// This only tidies the screens: the server is what refuses a missing module's data.
// The answer is remembered on the phone, so pages draw right straight away; if it has changed
// since, the page reloads once.

import { MODULES, moduleOfPath, parseModules } from "/modules.js";

const KEY = "modules";
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

const saved = read();
const owned = new Set(saved === null ? parseModules("all") : saved.split(",").filter(Boolean));
export const hasModule = (id) => !id || owned.has(id);
export const moduleList = () => MODULES.map((m) => ({ ...m, included: owned.has(m.id) }));

const style = document.head.appendChild(document.createElement("style"));
function apply() {
  const missing = MODULES.filter((m) => !owned.has(m.id));
  const hide = missing.flatMap((m) => [`[data-module="${m.id}"]`, ...m.paths.map((p) => `a[href^="${p}"]`)]);
  style.textContent = hide.length ? `${hide.join(",")} { display: none !important; }` : "";
  document.documentElement.classList.toggle("modules-partial", missing.length > 0);
  if (!hasModule(moduleOfPath(location.pathname))) location.replace("/settings/#modules");
}
apply();

fetch("/api/modules", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((data) => {
  if (!Array.isArray(data?.modules)) return;
  const now = data.modules.join(",");
  const before = [...owned].join(",");
  try { localStorage.setItem(KEY, now); } catch { /* private mode */ }
  if (now === before) return;
  owned.clear();
  data.modules.forEach((id) => owned.add(id));
  apply();
  if (read() === now && hasModule(moduleOfPath(location.pathname))) location.reload();
}).catch(() => { /* offline: keep what was remembered */ });
