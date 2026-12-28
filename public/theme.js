// 🌓 Light or dark mode, chosen per device: Auto (follow the phone), Light or Dark.
// Loaded in each page's <head> so the page never flashes the wrong colours. The choice is
// made in ⚙️ Settings → Appearance.
(() => {
  const KEY = "theme";
  const root = document.documentElement;
  const read = () => { try { return localStorage.getItem(KEY) || "auto"; } catch { return "auto"; } };
  const DARK_BG = "#15130f", LIGHT_ACCENT = "#bc002d";
  function apply(mode) {
    if (mode === "light" || mode === "dark") root.dataset.theme = mode;
    else delete root.dataset.theme;
    const dark = mode === "dark" || (mode === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? DARK_BG : LIGHT_ACCENT);
  }
  apply(read());
  // For the ⚙️ Settings page: read or change the choice.
  window.appTheme = {
    get: read,
    set(mode) {
      try { localStorage.setItem(KEY, mode); } catch { /* private mode */ }
      apply(mode);
    },
  };
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => apply(read()));

  // No pinch zoom (iPhone Safari ignores user-scalable=no on its own).
  for (const ev of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

  // Typing in a form on a phone: once the keyboard is up, bring the field into view.
  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (!el.matches?.("input:not([type=radio]):not([type=checkbox]), textarea, select") || !el.closest("dialog")) return;
    setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 300);
  });

  // iPhone, installed app: sometimes the page stays laid out for the shorter screen after the
  // keyboard has closed, so the bottom bar and ＋ float a keyboard's height too high. Remember
  // the full height for this width; when the page is much shorter with nothing being typed,
  // --stuck-gap (style.css) moves them back down. Other devices resize for real (split screen).
  if (navigator.standalone && /iPhone/.test(navigator.userAgent)) {
    const typing = () => document.activeElement?.matches?.("input:not([type=radio]):not([type=checkbox]), textarea, select");
    let timer;
    const fix = () => {
      const height = root.clientHeight, key = `fullHeight.${root.clientWidth}`;
      let full = height;
      try {
        full = Math.max(height, Number(localStorage.getItem(key)) || 0);
        if (full === height) localStorage.setItem(key, height);
      } catch { /* private mode */ }
      const gap = full - height;
      root.style.setProperty("--stuck-gap", gap > 120 && !typing() ? `${gap}px` : "0px");
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(fix, 400); }; // after the keyboard's animation
    document.addEventListener("DOMContentLoaded", fix);
    for (const ev of ["pageshow", "resize", "focusin", "focusout"]) addEventListener(ev, later);
    window.visualViewport?.addEventListener("resize", later);
    document.addEventListener("visibilitychange", later);
  }

  // Other tabs: follow a change made there.
  addEventListener("storage", (e) => { if (e.key === KEY) apply(read()); });
})();
