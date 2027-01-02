// Helpers shared by the budget tracker (app.js) and the trip journal (journal.js):
// formatting, the toast and sync indicator, who's using the page, and a live-synced
// document that polls its API for changes made by others.

import "/modules-client.js"; // hides what this installation doesn't include

const DAY_MS = 86400000;
const POLL_MS = 3000;
const POLL_HIDDEN_MS = 20000;

export const $ = (sel) => document.querySelector(sel);

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const toMs = (iso) => Date.parse(iso + "T00:00:00Z");
export const toIso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const dayNumber = (iso, startIso) => Math.round((toMs(iso) - toMs(startIso)) / DAY_MS) + 1;

export function fmtDay(iso, opts = { weekday: "short", month: "short", day: "numeric" }) {
  return new Date(toMs(iso)).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

export function timeAgo(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 3200);
}

export function setSync(state, label) {
  const el = $("#sync");
  el.className = `sync ${state}`;
  el.querySelector("span").textContent = label;
}

// True inside the Android app (android/), which provides window.AndroidBridge.
export const inAndroidApp = () => typeof window.AndroidBridge !== "undefined";

export function downloadFile(name, text, type) {
  // The app's WebView can't save blob downloads, so it saves the file itself.
  if (inAndroidApp()) return window.AndroidBridge.saveFile(name, text, type);
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(new Blob([text], { type })),
    download: name,
  });
  a.click();
  URL.revokeObjectURL(a.href);
}

// The installed web app's service worker (public/sw.js); not needed inside the Android app.
if ("serviceWorker" in navigator && !inAndroidApp()) {
  navigator.serviceWorker.register("/sw.js").catch(() => { /* installing is optional */ });
}

// ---------------------------------------------------------------- quick actions from the home page

// The quick buttons on the home page (/) and the overview (/overview/) open an app at e.g.
// /daily/?add=personal&from=overview. launchAction() is that "add" value, once;
// returnHomeAfter(dialog) goes back to that page when the dialog closes (it shows the last
// saved message).
const launch = new URLSearchParams(location.search);
const RETURN_TO = { home: "/home/", overview: "/overview/", settings: "/settings/" };
const returnTo = RETURN_TO[launch.get("from")] ?? null;
export const fromHome = !!returnTo;
let launchUsed = false;

export function launchAction() {
  if (launchUsed) return null;
  launchUsed = true;
  const action = launch.get("add");
  if (action) history.replaceState(null, "", location.pathname + location.hash);
  return action;
}

export function returnHomeAfter(dialog) {
  if (fromHome) dialog.addEventListener("close", async () => {
    await keyboardClosed();
    location.assign(returnTo);
  }, { once: true });
}

// Waits for the phone's keyboard to finish closing (at most 0.7 s; straight away if it isn't
// open). On iPhone, a page opened while the keyboard is up is laid out for the shorter screen,
// which left the bottom bar floating in the middle of the page.
function keyboardClosed() {
  const vv = window.visualViewport;
  const open = () => vv && innerHeight - vv.height * vv.scale > 120;
  document.activeElement?.blur?.();
  if (!open()) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { vv.removeEventListener("resize", check); resolve(); };
    const check = () => { if (!open()) setTimeout(done, 80); };
    vv.addEventListener("resize", check);
    setTimeout(done, 700);
  });
}

// ---------------------------------------------------------------- ＋ that fans out quick-add pills

// fab toggles menu (.add-menu with a [data-close] scrim and .add-pill links/buttons).
// Tapping a pill or outside closes it; onPick(pill) runs for a pill.
export function setupAddMenu(fab, menu, onPick = () => {}) {
  const label = fab.getAttribute("aria-label") || "Quick add";
  menu.querySelectorAll(".add-pill").forEach((a, i) => a.style.setProperty("--i", i));
  const setOpen = (open) => {
    fab.setAttribute("aria-expanded", String(open));
    fab.setAttribute("aria-label", open ? "Close" : label);
    if (open) {
      // Centre the pills over the ＋, kept on screen.
      const r = fab.getBoundingClientRect();
      const x = Math.min(Math.max(r.left + r.width / 2, 140), innerWidth - 140);
      menu.style.setProperty("--fab-x", `${x}px`);
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("open")));
      menu.querySelector(".add-pill:last-child")?.focus({ preventScroll: true });
    } else {
      menu.classList.remove("open");
      setTimeout(() => { if (!menu.classList.contains("open")) menu.hidden = true; }, 250);
    }
  };
  fab.setAttribute("aria-expanded", "false");
  fab.addEventListener("click", () => setOpen(fab.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => {
    const pill = e.target.closest(".add-pill");
    if (pill || e.target.closest("[data-close]")) setOpen(false);
    if (pill) onPick(pill);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setOpen(false); fab.focus(); } });
  // Coming back with the back button: start closed.
  window.addEventListener("pageshow", () => { menu.classList.remove("open"); menu.hidden = true; fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-label", label); });
}

// ---------------------------------------------------------------- who's using the page

let me = store.get("trip.name") || "";
let passcode = store.get("trip.code") || "";
const syncs = [];

export const myName = () => me;

// Sets this device's name (e.g. from the notifications panel, on pages without the 👤 button).
export function setMyName(name) {
  me = String(name ?? "").trim().slice(0, 30);
  store.set("trip.name", me);
  const label = document.getElementById("whoName");
  if (label) label.textContent = me || "Set name";
}

// The people the apps know about, for the "Who's this?" picker (pages pass the real list
// with checkIdentity once their data has loaded).
let people = ["Karstin", "Lilin"];
const normName = (x) => String(x ?? "").toLowerCase().replace(/\s+/g, "");

// The listed person a name belongs to ("Karstin Bok" -> Karstin, "lilin" -> Lilin), else null.
export function personOf(name, list = people) {
  const n = normName(name);
  return list.find((p) => n && (normName(p) === n || n.startsWith(normName(p)) || normName(p).startsWith(n))) ?? null;
}

function renderPeoplePick() {
  const form = document.getElementById("nameForm");
  if (!form) return;
  let pick = form.querySelector(".people-pick");
  if (!pick) {
    pick = document.createElement("div");
    pick.className = "people-pick";
    form.querySelector("#nameInput").before(pick);
    form.querySelector("#nameInput").placeholder = "Or type your name";
    pick.addEventListener("click", (e) => {
      const b = e.target.closest("[data-person]");
      if (!b) return;
      $("#nameInput").value = b.dataset.person;
      form.requestSubmit();
    });
  }
  const current = personOf(me);
  pick.innerHTML = people.map((p) => `<button type="button" class="btn ${p === current ? "" : "ghost"}" data-person="${esc(p)}">👤 I'm ${esc(p)}</button>`).join("");
}

function askName() {
  renderPeoplePick();
  $("#nameInput").value = personOf(me) ? me : "";
  $("#nameDlg").showModal();
}

// Called by each page once it knows who the people are: if this phone's name isn't one of
// them, ask "Who's this?" so everything added is put under the right person.
let identityChecked = false;
export function checkIdentity(list) {
  if (Array.isArray(list) && list.length) people = list;
  if (identityChecked) return;
  identityChecked = true;
  if (!personOf(me) && document.getElementById("nameDlg") && !$("#nameDlg").open) askName();
}

function askPasscode() {
  if ($("#codeDlg").open) return;
  $("#codeInput").value = "";
  $("#codeDlg").showModal();
}

// Wires up the name and passcode dialogs, which both pages include.
export function setupIdentity() {
  $("#nameForm").addEventListener("submit", () => {
    me = $("#nameInput").value.trim().slice(0, 30);
    store.set("trip.name", me);
    $("#whoName").textContent = me || "Set name";
    window.dispatchEvent(new CustomEvent("identitychange", { detail: me }));
  });
  $("#whoBtn").addEventListener("click", askName);
  $("#codeForm").addEventListener("submit", () => {
    passcode = $("#codeInput").value;
    store.set("trip.code", passcode);
    for (const s of syncs) s.poll();
  });
  $("#whoName").textContent = me || "Set name";
  if (!me) askName();
}

// One-off GET of another page's API (e.g. the journal reading the trip's dates).
export async function fetchJson(path) {
  const res = await fetch(path, { headers: passcode ? { "x-trip-code": passcode } : {}, cache: "no-store" });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

// One-off POST (e.g. to the backups API), signed with your name like every other change.
export async function postJson(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...(passcode ? { "x-trip-code": passcode } : {}) },
    body: JSON.stringify({ ...body, by: me }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// A small POST that still goes out while the page is being hidden or closed (keepalive).
export function sendBeaconJson(path, body) {
  return fetch(path, {
    method: "POST", keepalive: true,
    headers: { "content-type": "application/json", ...(passcode ? { "x-trip-code": passcode } : {}) },
    body: JSON.stringify({ ...body, by: me }),
  }).catch(() => null);
}

// ---------------------------------------------------------------- live-synced document

// path: the API (e.g. "/api/trip"); schema: the doc shape this page understands, so an
// updated server makes the page reload; onDoc(doc, prevDoc): called with each new
// version (prevDoc is set when the change came from someone else).
export function createSync({ path, schema, onDoc }) {
  let doc = null;
  let pollTimer = null;
  let inflight = 0;

  async function api(method, body) {
    const url = method === "GET" && doc ? `${path}?v=${doc.version}` : path;
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json", ...(passcode ? { "x-trip-code": passcode } : {}) },
      body: body ? JSON.stringify({ ...body, by: me }) : undefined,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      askPasscode();
      throw new Error("Passcode required");
    }
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  function applyDoc(next, fromRemote) {
    if ((next.schema ?? 1) > schema) return location.reload(); // the app was updated
    if (doc && next.version < doc.version) return; // stale response
    const prev = doc;
    doc = next;
    onDoc(doc, fromRemote && prev ? prev : null);
    if (!inflight) setSync("live", "Live");
  }

  async function poll() {
    clearTimeout(pollTimer);
    try {
      const data = await api("GET");
      if (data.changed) applyDoc(data.doc, true);
      if (!inflight) setSync("live", "Live");
    } catch (err) {
      setSync("offline", navigator.onLine ? "Reconnecting…" : "Offline");
      if (err.message !== "Passcode required") console.warn(err);
    }
    pollTimer = setTimeout(poll, document.hidden ? POLL_HIDDEN_MS : POLL_MS);
  }

  // Sends one operation; shows okMsg (or the error) as a toast. Resolves to true on success.
  async function runOp(op, okMsg) {
    inflight++;
    setSync("saving", "Saving…");
    let data;
    try {
      data = await api("POST", op);
    } catch (err) {
      toast(err.message);
      setSync("offline", "Not saved");
      return false;
    } finally {
      inflight--;
    }
    applyDoc(data.doc, false);
    if (okMsg) {
      toast(okMsg);
      if (fromHome) try { sessionStorage.setItem("home.toast", okMsg); } catch { /* private mode */ }
    }
    return true;
  }

  function start() {
    document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
    window.addEventListener("online", poll);
    poll();
  }

  const sync = { runOp, poll, start, get doc() { return doc; } };
  syncs.push(sync);
  return sync;
}
