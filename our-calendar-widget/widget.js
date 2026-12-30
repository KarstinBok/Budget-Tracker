// Our calendar: the month as a grid, each day with its activities, and what comes next.
const M = Modifier, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically;
const K = { ground: ColorProvider("#03642B", "#01421A"), ink: ColorProvider("#FFFFFF", "#FFFFFF"), soft: ColorProvider("#C8DDD0", "#B8CABF"), muted: ColorProvider("#C0D8CA", "#9EB7A8"), box: ColorProvider("#015122", "#003011"), line: ColorProvider("#639F7C", "#628A71"), accent: ColorProvider("#EFDD71", "#EFDD71"), onAccent: ColorProvider("#01421A", "#01421A"), track: ColorProvider("#2E7E4F", "#3E6F51"), band: ColorProvider("#99EBAA", "#03642B"), onBand: ColorProvider("#04270F", "#FFFFFF"), softOnBand: ColorProvider("#2E5E3A", "#B8D4C4"), markOnBand: ColorProvider("#005725", "#EFDD71"), paper: ColorProvider("#FFFFFF", "#EDEDED"), mate: ColorProvider("#A5DDFE", "#A5DDFE"), mate2: ColorProvider("#FFBFDC", "#FFBFDC"), onMate: ColorProvider("#01421A", "#01421A") };   // deep green
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);         // the 7 days of the week that holds the day. firstWeekday: 0 Sunday, 1 Monday
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };   // rows of 7 cells. Leave a cell empty, or faint, when inMonth is false
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));   // the head of the grid, in the same order
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const okDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const text = v => (typeof v === "string" ? v : "");
const WHO = { Karstin: [K.mate, K.onMate, "Karstin"], Lilin: [K.mate2, K.onMate, "Lilin"], Both: [K.accent, K.onAccent, "Both of you"] };
const who = e => WHO[e.who] ?? WHO.Both;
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
const plansOn = (events, day) => events.filter(e => {
  const long = okDate(e.endDate) ? Math.min(Math.max(dayOf(e.endDate) - dayOf(e.date), 0), 60) : 0;
  for (let k = 0; k <= long; k++) if (starts(e, day - k)) return true;
  return false;
}).sort((a, b) => a.start.localeCompare(b.start));
const clock = (t, ctx) => { const [h, m] = t.split(":").map(Number); return ctx.units.hours === 24 ? t : (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " am" : " pm"); };
// A title in short lines of whole words, for a narrow day.
const wrap = (title, chars, most) => {
  const out = [];
  for (const w of title.split(/\s+/)) { const last = out.length - 1; if (last >= 0 && (out[last] + " " + w).length <= chars) out[last] += " " + w; else out.push(w); }
  return out.slice(0, most);
};
// What a day tile can say of a plan: its first words, whole, as many as fit, else its time.
const widthOf = t => [...t].reduce((w, c) => w + (/[iljtfrI .,:'’()-]/.test(c) ? 0.32 : /[a-z]/.test(c) ? (/[mw]/.test(c) ? 0.78 : 0.51) : c > "\u2E7F" ? 1 : 0.62), 0) * 13;
const brief = (e, w, lines, time) => {
  const out = [];
  for (const word of e.title.split(/\s+/)) {
    const last = out.length - 1;
    if (last >= 0 && widthOf(out[last] + " " + word) <= w) out[last] += " " + word;
    else if (out.length < lines && widthOf(word) <= w) out.push(word);
    else break;
  }
  while (out.length && /^(with|at|and|the|for|of|to|a|&|-)$/i.test(out[out.length - 1])) out.pop();
  return out.length ? out : [widthOf(time) <= w ? time : "•"];
};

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
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), fs = Math.min(ctx.fontScale, 1.3), big = f === "large", flat = H < 160;
    const s = ctx.state, off = big || f === "tall" ? s.off : 0, today = dayOf(ctx.now, ctx.timeZone), t = partsOf(today);
    const first = dayAt(t.year, t.month + off, 1), { year, month } = partsOf(first), weeks = monthGrid(year, month, 1);
    const old = s.at && ctx.now - s.at > 49 * 3600000 ? Math.floor((ctx.now - s.at) / DAY) + " d ago" : null;
    const on = new Map(weeks.flat().filter(c => c.inMonth).map(c => [c.day, plansOn(s.events, c.day)]));
    // What comes next: from today, or from the start of the month that is shown.
    const from = off > 0 ? first : off < 0 ? first : today, rowsOf = [];
    for (let day = from; day < from + 120 && rowsOf.length < 16; day++) for (const e of plansOn(s.events, day)) rowsOf.push({ e, day, id: day + "|" + rowsOf.length });

    // The month: a tile for each day, filled in the color of whose plan it is, with the plan's words where they fit.
    const grid = (w, h, m) => {
      const cw = w / 7, labels = cw >= 18 * ctx.fontScale && h / weeks.length >= 24, rh = (h - (labels ? 20 * fs : 0)) / weeks.length;
      const numbered = cw >= 18 * ctx.fontScale && rh >= 18 * fs, busy = count([...on.values()].filter(p => p.length).length, "day") + " with plans";
      const room = Math.floor((rh - 3 - 8 - 16 * fs) / (16 * fs)), wordsW = (cw - 3 - 8) / fs, roomy = cw >= 30 && rh >= 26, worded = numbered && room >= 1 && wordsW >= 32;
      const time = e => (e.start ? clock(e.start, ctx).replace(" ", "") : "All day");
      const cell = c => {
        const plans = c.inMonth ? on.get(c.day) : [], lit = plans.length ? who(plans[0]) : null, now = c.day === today, plain = now && !roomy && !lit, ink = lit ? lit[1] : plain ? K.onAccent : c.day < today ? K.soft : K.ink;
        let words = [];
        if (worded && plans.length === 1) words = brief(plans[0], wordsW, room, time(plans[0]));
        else if (worded && plans.length > room) words = room > 1 ? [...plans.slice(0, room - 1).map(p => brief(p, wordsW, 1, time(p))[0]), "+" + (plans.length - room + 1)] : [plans.length + "×"];
        else if (worded) words = plans.map(p => brief(p, wordsW, 1, time(p))[0]);
        const box = M.weight(1).fillMaxHeight().padding(1.5);
        if (!c.inMonth) return Spacer(box);
        const ground = box.background(lit ? lit[0] : plain ? K.ink : K.box, RoundedCornerShape(numbered ? 8 : 4));
        return Column((now && roomy ? ground.border(2, K.ink, RoundedCornerShape(8)) : ground).padding(worded ? 4 : 0), { horizontalAlignment: worded ? Alignment.Start : Alignment.CenterHorizontally, verticalArrangement: worded ? Arrangement.Top : Arrangement.Center },
          numbered ? say(c.n, 13, now || lit ? Bold : Normal, ink) : null, words.map(x => say(x, 13, Normal, ink, M, { fontFamily: FontFamily.Condensed, lineHeight: 16 })));
      };
      return Column(m.semantics({ contentDescription: busy }), labels ? Row(M.fillMaxWidth().height(20 * fs).semantics({ contentDescription: busy }), weekdayLabels(ctx.locale, 1).map(x => say(x, 13, Normal, K.soft, M.weight(1), { textAlign: TextAlign.Center }))) : null,
        weeks.map(week => Row(M.fillMaxWidth().weight(1), week.map(cell))));
    };

    // The plans, one below the other.
    const shape = w => {
      const tag = w >= 190 * fs, size = w >= 270 * fs ? 15 : 13, room = w - (tag ? 60 * fs + 10 : 0);
      const lines = Math.min(5, Math.max(1, ...rowsOf.map(r => wrap(r.e.title, Math.max(4, Math.floor(room / (size * 0.58 * fs))), 9).length)));
      return { tag, size, lines, pitch: Math.max(tag ? 50 : 0, lines * size * 1.3 + 4 + 17 + 7) };
    };
    const list = (w, k, m) => {
      if (!rowsOf.length) return Box(m, { contentAlignment: Alignment.CenterStart }, say(s.at ? "Nothing planned" : "No plans yet", 15, SemiBold, K.ink, M, { maxLines: 2 }));
      const { tag, size, lines } = shape(w), row = ({ e, day }) => {
        const time = e.start ? clock(e.start, ctx) : "All day", date = sayDay(day, ctx.locale, { day: "numeric", month: "short" });
        const meta = tag ? sayDay(day, ctx.locale, { weekday: "short" }) + ", " + time + (w >= 250 * fs ? " · " + who(e)[2] : "") : date + (w >= 120 * fs ? ", " + time : "");
        return Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(10) },
          tag ? Box(M.width(60 * fs).background(who(e)[0], RoundedCornerShape(10)).padding({ vertical: 7 }), { contentAlignment: Alignment.Center }, say(date, 13, Bold, who(e)[1])) : null,
          Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(e.title, size, SemiBold, K.ink, M, { maxLines: lines }), say(meta, 13, Normal, K.soft)));
      };
      return LazyColumn(m, items(rowsOf, { key: r => r.id }, row));
    };

    const name = (width, most) => { const long = sayDay(first, ctx.locale, { month: "long" }), size = heroSize(long, width, most); return [size > 20 || long.length * 12.5 * fs < width ? long : sayDay(first, ctx.locale, { month: "short" }), size]; };
    const root = child => Surface({ color: K.ground, contentColor: K.ink }, child);
    const inner = W - 2 * E;

    if (f === "small") {
      const [mon, size] = name(old ? inner * 0.5 : inner, 28), rowH = shape(inner).pitch * fs, headH = size * 1.2 * fs, gh = H - 2 * E - headH - rowH - 16;
      return root(Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: E }), Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, say(mon, size, Bold, K.ink), old ? say(old, 13, Normal, K.soft) : null), Spacer(M.height(8)),
        gh >= 36 ? [grid(inner, gh, M.fillMaxWidth().height(gh)), Spacer(M.height(8))] : null, list(inner, gh >= 36 ? 1 : fits(H - 2 * E - headH - 8, shape(inner).pitch, ctx), M.weight(1).fillMaxWidth())));
    }
    if (f === "wide") {
      const lw = Math.min(Math.round(inner * (flat ? 0.36 : 0.48)), 300), rw = inner - lw - 16, [mon, size] = name(flat ? rw * 0.8 : lw, 28), headH = size * 1.2 * fs, gh = H - 2 * E - (flat ? 0 : headH + 8);
      const title = Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, say(mon, size, Bold, K.ink), old ? say(old, 13, Normal, K.soft) : null);
      if (flat) return root(Row(M.fillMaxSize().padding(E), { horizontalArrangement: Arrangement.spacedBy(16) }, grid(lw, gh, M.width(lw).fillMaxHeight()), list(rw, fits(gh, shape(rw).pitch, ctx), M.weight(1).fillMaxHeight())));
      return root(Column(M.fillMaxSize().padding(E), title, Spacer(M.height(8)), Row(M.fillMaxWidth().weight(1), { horizontalArrangement: Arrangement.spacedBy(16) },
        grid(lw, gh, M.width(lw).fillMaxHeight()), list(rw, fits(gh, shape(rw).pitch, ctx), M.weight(1).fillMaxHeight()))));
    }
    const nav = (icon, says, act) => IconButton(M.size(20).requiredSize(32), { onClick: action(act) }, Icon(icon, M.size(20), { tint: K.ink, contentDescription: says }));
    const [mon, size] = name(inner - 72, 28), side = big ? old ?? String(year) : null;
    const head = Row(M.fillMaxWidth().height(40), { verticalAlignment: middle }, Row(M.weight(1).height(36).clickable(action("today")).semantics({ contentDescription: "Back to this month" }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) },
      say(mon, size, Bold, K.ink), side && inner >= 270 * fs ? say(side, 15, Normal, K.soft) : null), nav("caretLeft", "Month before", "prev"), Spacer(M.width(18)), nav("caretRight", "Month after", "next"));
    const pitch = shape(inner).pitch * fs, k = Math.max(1, Math.min(3, rowsOf.length, Math.floor(H * 0.32 / pitch))), lh = k * pitch, late = old && (!big || inner < 270 * fs), gh = H - 2 * E - 40 - 8 - 12 - (big ? 4 : 0) - lh - (late ? 20 * fs : 0);
    return root(Column(M.fillMaxSize().padding(E), head, late ? say(old, 13, Normal, K.soft) : null, big ? LinearProgressIndicator(M.fillMaxWidth().height(4).semantics({ contentDescription: "How much of the month has passed" }), { progress: Math.max(0, Math.min(1, (today - first + 1) / daysInMonth(year, month))), color: K.accent, trackColor: K.track }) : null, Spacer(M.height(8)), grid(inner, gh, M.fillMaxWidth().weight(1)), Spacer(M.height(12)), list(inner, k, M.fillMaxWidth().height(lh))));
  },
};
