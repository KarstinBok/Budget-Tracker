// Our calendar: the month as a white sheet, week by week, each plan a colored chip across its days.
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically;
const K = { ground: P("#FFFFFF", "#15161A"), ink: P("#1A1A1A", "#F2F2F2"), soft: P("#5C5C5C", "#B5B5B5"), faint: P("#6E6E6E", "#94949A"), line: P("#E1E1E4", "#34353A"), sat: P("#1A53C6", "#8DB4FF"), sun: P("#C62828", "#FF9B94"), onInk: P("#FFFFFF", "#15161A") };
// solid: all-day and longer plans. pale: plans with a time.
const WHO = {
  Karstin: { name: "Karstin", solid: P("#1747B8", "#2B5FD9"), pale: P("#DCE7FF", "#1D2C52"), ink: P("#1747B8", "#B4CCFF") },
  Lilin: { name: "Lilin", solid: P("#B01657", "#C2356F"), pale: P("#FCDDEA", "#4A1B31"), ink: P("#A01450", "#FFB3D0") },
  Both: { name: "Both of you", solid: P("#5B2A9D", "#7A4CC2"), pale: P("#E9DEFB", "#33234F"), ink: P("#5B2A9D", "#D6C0FF") },
};
const who = e => WHO[e.who] ?? WHO.Both;
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);         // the 7 days of the week that holds the day. firstWeekday: 0 Sunday, 1 Monday
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };   // rows of 7 cells. Leave a cell empty, or faint, when inMonth is false
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));   // the head of the grid, in the same order
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const okDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const text = v => (typeof v === "string" ? v : "");
// Does a plan start on this day? The same rules as the calendar page.
const starts = (e, day) => {
  const first = dayOf(e.date), p = partsOf(day), q = partsOf(first);
  if (day < first || (e.repeat && okDate(e.until) && day > dayOf(e.until)) || e.skip.includes(new Date(day * DAY).toISOString().slice(0, 10))) return false;
  switch (e.repeat) {
    case "daily": return true;
    case "weekdays": return p.weekday % 6 !== 0;
    case "weekly": return (day - first) % 7 === 0;
    case "monthly": return p.n === q.n;
    case "yearly": return p.n === q.n && p.month === q.month;
    default: return day === first;
  }
};
const longOf = e => (okDate(e.endDate) ? Math.min(Math.max(dayOf(e.endDate) - dayOf(e.date), 0), 60) : 0);
const plansOn = (events, day) => events.filter(e => { for (let k = 0, n = longOf(e); k <= n; k++) if (starts(e, day - k)) return true; return false; }).sort((a, b) => a.start.localeCompare(b.start));
// The plans of a week as pieces { e, from 0-6, n days }, put in lanes so that none lie on each other. Longer ones first.
const lanesOf = (events, monday) => {
  const parts = [];
  for (const e of events) for (let day = monday - longOf(e); day < monday + 7; day++) if (starts(e, day)) {
    const from = Math.max(0, day - monday), to = Math.min(6, day + longOf(e) - monday);
    if (to >= from) parts.push({ e, from, n: to - from + 1 });
  }
  parts.sort((a, b) => b.n - a.n || !!a.e.start - !!b.e.start || a.e.start.localeCompare(b.e.start));
  const lanes = [];
  for (const p of parts) { const lane = lanes.find(l => l.every(q => p.from >= q.from + q.n || q.from >= p.from + p.n)); if (lane) lane.push(p); else lanes.push([p]); }
  return lanes.map(l => l.sort((a, b) => a.from - b.from));
};
const clock = (t, ctx) => { const [h, m] = t.split(":").map(Number); return ctx.units.hours === 24 ? t : (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " am" : " pm"); };
const widthOf = (t, size) => [...t].reduce((w, c) => w + (/[iljtfrI .,:'’()-]/.test(c) ? 0.32 : /[a-z]/.test(c) ? (/[mw]/.test(c) ? 0.78 : 0.51) : c > "\u2E7F" ? 1 : 0.62), 0) * size;
// As much of a title as a chip holds, as on a wall planner. The whole title stands below and in the chip's description.
const inChip = (title, w, size) => { if (widthOf(title, size) <= w) return title; let out = ""; for (const c of title) { if (widthOf(out + c, size) > w) break; out += c; } return out.trim(); };
const lineCount = (title, w, size) => { let n = 1, at = 0; for (const word of title.split(/\s+/)) { const x = widthOf(word + " ", size) * 1.1; if (at && at + x > w) { n++; at = 0; } at += x; } return n; };

widget = {
  initialState: { events: [], at: 0, off: 0 }, refreshMinutes: 60,
  load(ctx) {
    const d = storage.get("data", null);
    if (!d || !Array.isArray(d.events)) return;
    ctx.state.events = d.events.filter(e => e && okDate(e.date) && text(e.title)).slice(0, 90).map(e => ({ title: text(e.title), date: e.date, endDate: text(e.endDate), start: /^\d\d:\d\d$/.test(e.start) ? e.start : "", who: text(e.who), repeat: text(e.repeat), until: text(e.until), skip: text(e.skip) }));
    ctx.state.at = Date.parse(d.at) || 0;
  },
  timeline(ctx) {
    const at = ctx.state.at, ages = at ? [2, 3].map(k => ({ at: at + k * DAY + 3600000 + 1000, state: {} })).filter(e => e.at > ctx.now) : [];
    return [...midnights(ctx.now, 2).map(e => ({ ...e, state: { off: 0 } })), ...ages].sort((a, b) => a.at - b.at);
  },
  actions: {
    prev(ctx) { ctx.state.off = Math.max(-12, ctx.state.off - 1); },
    next(ctx) { ctx.state.off = Math.min(12, ctx.state.off + 1); },
    today(ctx) { ctx.state.off = 0; },
  },
  leftOut: { small: ["prev", "next", "today"], wide: ["prev", "next", "today"] },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, high = f === "large" || f === "tall", big = f === "large", flat = H < 160, E = big ? 16 : edge(ctx), fs = Math.min(ctx.fontScale, 1.3);
    const s = ctx.state, off = high ? s.off : 0, today = dayOf(ctx.now, ctx.timeZone), t = partsOf(today);
    const first = dayAt(t.year, t.month + off, 1), { year, month } = partsOf(first), weeks = monthGrid(year, month, 1);
    const old = s.at && ctx.now - s.at > 49 * 3600000 ? Math.floor((ctx.now - s.at) / DAY) + " d ago" : null;
    const rowsOf = [], from = off ? first : today;
    for (let day = from; day < from + 120 && rowsOf.length < 16; day++) for (const e of plansOn(s.events, day)) if (day === from || starts(e, day)) rowsOf.push({ e, day, id: day + "|" + rowsOf.length });

    // THE SHEET. A week is a line, its numbers, then its plans: chips where they fit, else thin bars in the same colors.
    const sheet = (w, h, m) => {
      const cw = w / 7, n = weeks.length, headed = cw >= 16.5 * ctx.fontScale && h / n >= 24 * fs, headH = headed ? 22 * fs : 0, equal = (h - headH) / n, numbered = cw >= 16.5 * ctx.fontScale && equal >= 16.5 * fs;
      const lanes = weeks.map(week => lanesOf(s.events, week[0].day)), size = 13, numH = 24 * fs, chipH = 18 * fs, chips = cw >= 32 * fs;
      // A week gets the room of its plans, and all share the rest. Where that is too much, the weeks that are over fold to bars.
      const needs = lanes.map(l => numH + 5 + l.length * (chipH + 2)), slack = (h - headH - needs.reduce((a, b) => a + b, 0)) / n, fold = chips && slack < 0;
      const past = weeks.map(week => fold && week[6].day < today), over = past.filter(Boolean).length, thin = Math.min(equal, numH + 18), left = over < n ? (h - headH - over * thin) / (n - over) : equal;
      const roomOf = i => (!chips ? equal : !fold ? needs[i] + slack : past[i] ? thin : left), plain = equal - 1 - numH < 5;
      const number = c => {
        const now = c.day === today, dow = partsOf(c.day).weekday, first = plain && !now ? plansOn(s.events, c.day)[0] : null, ink = now ? K.onInk : first ? who(first).ink : !c.inMonth ? K.faint : dow === 6 ? K.sat : dow === 0 ? K.sun : K.ink, d = Math.min(numH - 2, cw, equal);
        return Box(M.weight(1).height(Math.min(numH, equal)), { contentAlignment: Alignment.Center }, Box((now ? M.size(d).background(K.ink, CircleShape) : first ? M.size(Math.min(cw - 2, 28), d).background(who(first).pale, RoundedCornerShape(4)) : M.size(d)), { contentAlignment: Alignment.Center }, say(c.n, 13, now || first ? Bold : Normal, ink)));
      };
      const lay = (lane, high, make) => { const out = []; let x = 0; for (const p of lane) { if (p.from > x) out.push(Spacer(M.weight(p.from - x))); out.push(make(p, M.weight(p.n).height(high).padding({ horizontal: 1 }))); x = p.from + p.n; } if (x < 7) out.push(Spacer(M.weight(7 - x))); return Row(M.fillMaxWidth(), out); };
      const chip = (p, box) => { const c = who(p.e), solid = !p.e.start || p.n > 1;
        return Box(box.background(solid ? c.solid : c.pale, RoundedCornerShape(4)).semantics({ contentDescription: p.e.title + ", " + c.name }), { contentAlignment: Alignment.Center }, say(inChip(p.e.title, (cw * p.n - 6) / fs, size), size, SemiBold, solid ? Color.White : c.ink, M, { fontFamily: FontFamily.Condensed, softWrap: false, overflow: TextOverflow.Clip })); };
      const bar = (p, box) => Box(box.background(who(p.e).ink, CircleShape));
      if (!numbered) return Column(m.semantics({ contentDescription: "Month with plans" }), weeks.map(week => Row(M.fillMaxWidth().weight(1), week.map(c => { const e = c.inMonth && plansOn(s.events, c.day)[0]; return !c.inMonth ? Spacer(M.weight(1)) : Box(M.weight(1).fillMaxHeight().padding(1.5).background(c.day === today ? K.ink : e ? who(e).ink : K.line, RoundedCornerShape(4))); }))));
      const week = (cells, i) => {
        const mine = lanes[i], space = roomOf(i) - 1 - numH, fit = Math.max(0, Math.floor(space / (chipH + 2))), asChips = chips && !past[i] && fit >= 1, bars = Math.max(0, Math.min(4, Math.floor(space / 5)));
        const show = asChips ? (mine.length > fit ? mine.slice(0, fit - 1) : mine) : mine.slice(0, bars), hidden = asChips ? mine.slice(show.length) : [];
        const more = cells.map((_, d) => hidden.reduce((k, lane) => k + lane.filter(p => p.from <= d && d < p.from + p.n).length, 0));
        return Column(M.fillMaxWidth().weight(roomOf(i)), HorizontalDivider({ thickness: 1, color: K.line }), Row(M.fillMaxWidth(), cells.map(number)),
          Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(2) }, show.map(lane => lay(lane, asChips ? chipH : 3, asChips ? chip : bar)),
            hidden.length ? Row(M.fillMaxWidth().height(chipH), more.map(k => Box(M.weight(1), { contentAlignment: Alignment.Center }, k ? say("+" + k, 13, SemiBold, K.soft) : null))) : null));
      };
      const busy = count(weeks.flat().filter(c => c.inMonth && plansOn(s.events, c.day).length).length, "day") + " with plans";
      return Column(m, headed ? Row(M.fillMaxWidth().height(headH).semantics({ contentDescription: busy }), weekdayLabels(ctx.locale, 1, cw >= 34 * fs ? "short" : "narrow").map(x => say(x, 13, Normal, K.soft, M.weight(1), { textAlign: TextAlign.Center }))) : null, weeks.map(week));
    };

    // THE NEXT PLANS, in whole words.
    const plan = w => { const size = w >= 270 * fs ? 15 : 13, lines = Math.min(5, Math.max(1, ...rowsOf.map(r => lineCount(r.e.title, (w - 14) / fs, size)))), two = f === "wide" && !flat && w < 130 * fs && lines < 4; return { size, lines, two, pitch: lines * size * 1.3 + 4 + (two ? 34 : 17) + 7 }; };
    const list = (w, k, m) => {
      if (!rowsOf.length) return Box(m, { contentAlignment: Alignment.CenterStart }, say(s.at ? "Nothing planned" : "No plans yet", 15, SemiBold, K.ink, M, { maxLines: 2 }));
      const { size, lines, two } = plan(w), row = ({ e, day }) => {
        const date = sayDay(day, ctx.locale, w >= 200 * fs ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" }), time = e.start ? clock(e.start, ctx) : "All day";
        return Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, Box(M.size(4, Math.min(34, 17 * lines + 17)).background(who(e).solid, CircleShape)),
          Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(e.title, size, SemiBold, K.ink, M, { maxLines: lines }), say(date + (w >= 130 * fs || two ? ", " + time : "") + (w >= 270 * fs ? " · " + who(e).name : ""), 13, Normal, K.soft, M, { maxLines: two ? 2 : 1 })));
      };
      return LazyColumn(m, items(rowsOf, { key: r => r.id }, row));
    };

    const inner = W - 2 * E, root = child => Surface({ color: K.ground, contentColor: K.ink }, child);
    const name = (width, most = 28) => { const long = sayDay(first, ctx.locale, { month: "long" }), size = heroSize(long, width / fs, most); return size > 20 || widthOf(long, 20) * 1.15 * fs < width ? [long, size] : [sayDay(first, ctx.locale, { month: "short" }), size]; };
    const title = (width, most) => { const [mon, size] = name(old ? width * 0.55 : width, most); return Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, say(mon, size, Bold, K.ink), old ? say(old, 13, Normal, K.soft) : null); };
    if (f === "small") {
      const headH = name(old ? inner * 0.55 : inner)[1] * 1.2 * fs, { pitch } = plan(inner), gh = H - 2 * E - headH - pitch * fs - 14, has = gh >= 36;
      return root(Column(M.fillMaxSize().padding(E), title(inner), Spacer(M.height(8)), has ? [sheet(inner, gh, M.fillMaxWidth().height(gh)), Spacer(M.height(6))] : null,
        list(inner, has ? 1 : fits(H - 2 * E - headH - 8, pitch, ctx), M.weight(1).fillMaxWidth())));
    }
    if (f === "wide") {
      const need = Math.ceil(7 * 16.5 * ctx.fontScale) + 1, half = Math.round(inner * (flat ? 0.36 : W >= 500 ? 0.6 : 0.52)), lw = !flat && need > half && inner - need - 16 >= 112 * fs ? need : Math.min(half, Math.max(56, Math.round(inner - 16 - 116 * fs))), rw = inner - lw - 16, most = H < 200 ? 20 : 28, headH = flat ? 0 : name(inner, most)[1] * 1.2 * fs + 6, gh = H - 2 * E - headH;
      const both = Row(M.fillMaxWidth().weight(1), { horizontalArrangement: Arrangement.spacedBy(16) }, sheet(lw, gh, M.width(lw).fillMaxHeight()), list(rw, fits(gh, plan(rw).pitch, ctx), M.weight(1).fillMaxHeight()));
      return root(Column(M.fillMaxSize().padding(E), flat ? null : [title(inner, most), Spacer(M.height(6))], both));
    }
    const nav = (icon, says, act) => IconButton(M.size(20).requiredSize(32), { onClick: action(act) }, Icon(icon, M.size(20), { tint: K.ink, contentDescription: says }));
    const [mon, size] = name(inner - 76), side = old ?? String(year), sideFits = inner >= 270 * fs, late = old && !sideFits;
    const head = Row(M.fillMaxWidth().padding({ horizontal: big ? 4 : 0 }).height(40), { verticalAlignment: middle }, Row(M.weight(1).height(36).clickable(action("today")).semantics({ contentDescription: "Back to this month" }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) },
      say(mon, size, Bold, K.ink), sideFits ? say(side, 15, Normal, K.soft) : null), nav("caretLeft", "Month before", "prev"), Spacer(M.width(18)), nav("caretRight", "Month after", "next"));
    const { pitch } = plan(inner), k = big ? (H >= 700 ? 2 : 1) : Math.max(1, Math.min(3, rowsOf.length, Math.floor(H * 0.32 / (pitch * fs)))), lh = k * pitch * fs, gh = H - 2 * E - 40 - 4 - 8 - lh - (late ? 20 * fs : 0);
    return root(Column(M.fillMaxSize().padding(E), head, late ? say(old, 13, Normal, K.soft) : null, Spacer(M.height(4)), sheet(inner, gh, M.fillMaxWidth().weight(1)), Spacer(M.height(8)), list(inner, k, M.fillMaxWidth().padding({ horizontal: big ? 4 : 0 }).height(lh))));
  },
};
