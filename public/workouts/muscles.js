// The little body figure beside each exercise, with the muscles it works lit up: bright for the
// main ones, pale for the ones that help. Muscles are worked out from the exercise's name, so it
// works for anything typed in, plans and past workouts alike. To teach it an exercise, add a
// line to RULES (the first match wins, so put specific names above general ones).

const NAMES = {
  chest: "Chest", shoulders: "Shoulders", biceps: "Biceps", triceps: "Triceps", forearms: "Forearms", abs: "Abs", obliques: "Obliques",
  traps: "Traps", upperback: "Upper back", lats: "Lats", lowerback: "Lower back",
  glutes: "Glutes", quads: "Quads", hamstrings: "Hamstrings", adductors: "Inner thighs", calves: "Calves",
};

// [name pattern, main muscles, helping muscles]
const RULES = [
  // names that would otherwise match something more general below
  [/side.?lying|lateral band|band walk|fire hydrant|clam/, "glutes", "hamstrings"],
  [/tricep|skull/, "triceps", "shoulders"],
  [/upright row|shrug/, "traps", "shoulders"],
  // core
  [/side plank|russian twist|oblique|wood ?chop|side bend|heel touch/, "obliques", "abs"],
  [/mountain climb/, "abs", "shoulders quads obliques"],
  [/bicycle/, "abs obliques", ""],
  [/plank|hollow/, "abs", "obliques shoulders lowerback"],
  [/dead ?bug|bird ?dog/, "abs", "lowerback glutes"],
  [/crunch|sit ?-?up|hanging leg|hanging knee|(^|lying )leg raise|knee raise|v ?-?up|scissor|flutter|ab wheel|roll ?-?out|\babs?\b|\bcore\b/, "abs", "obliques"],
  [/superman|back extension|hyper ?extension/, "lowerback", "glutes hamstrings"],
  // glutes and legs
  [/glute ham|nordic|(leg|ham|hamstring) curl/, "hamstrings", "calves"],
  [/leg extension|quad/, "quads", ""],
  [/adduct|inner thigh/, "adductors", ""],
  [/abduct|donkey|kick ?-?back|frog pump/, "glutes", "hamstrings"],
  [/hip thrust|bridge|glute/, "glutes", "hamstrings"],
  [/romanian|\brdl\b|stiff|good ?morning|hamstring/, "hamstrings glutes", "lowerback"],
  [/dead ?lift/, "glutes hamstrings lowerback", "quads traps lats forearms"],
  [/swing/, "glutes hamstrings", "lowerback shoulders"],
  [/sumo|goblet|plie/, "quads glutes adductors", "hamstrings"],
  [/thruster/, "quads shoulders", "glutes triceps"],
  [/squat|lunge|step ?-?up|leg press|pistol/, "quads glutes", "hamstrings adductors"],
  [/wall ?sit/, "quads", "glutes"],
  [/calf|calves/, "calves", ""],
  // arms, chest, shoulders and back
  [/push ?-?down|\bdips?\b|close.?grip/, "triceps", "chest shoulders"],
  [/reverse fly|rear delt|face pull|pull ?-?apart/, "shoulders upperback", "traps"],
  [/rower|rowing|\berg\b/, "lats upperback quads", "hamstrings biceps"],
  [/\brows?\b/, "upperback lats", "biceps"],
  [/wrist|farmer|grip/, "forearms", "traps"],
  [/curl|bicep/, "biceps", "forearms"],
  [/lateral raise|side raise|front raise|delt/, "shoulders", "traps"],
  [/shoulder|over ?head|military|arnold|pike push|\bohp\b/, "shoulders", "triceps"],
  [/push ?-?up|press ?-?up|bench|chest|\bfl(y|ye|ies|yes)\b|pec/, "chest", "triceps shoulders"],
  [/pull ?-?up|chin ?-?up|pull ?-?down|\blats?\b|dead ?hang/, "lats", "biceps upperback forearms"],
  [/press/, "chest shoulders", "triceps"],
  // whole body and cardio
  [/burpee|clean|snatch/, "quads glutes shoulders", "chest abs hamstrings"],
  [/jumping jack|star jump|skipping|jump rope/, "calves", "quads shoulders"],
  [/swim/, "lats shoulders", "upperback chest abs"],
  [/bike|cycl|spin/, "quads", "glutes hamstrings calves"],
  [/stair|incline walk|hike/, "glutes quads", "calves hamstrings"],
  [/\brun|jog|sprint|treadmill|walk|elliptical|cross.?trainer/, "quads calves", "hamstrings glutes"],
  [/upper|push day/, "chest shoulders", "triceps"],
  [/pull day|\bback\b/, "lats upperback", "biceps"],
  [/\blegs?\b/, "quads glutes hamstrings", "calves"],
  [/\barms?\b/, "biceps triceps", "forearms"],
];

const cache = new Map();
// { main: [...], help: [...] } for an exercise name, or null when it isn't recognised.
export function musclesOf(name) {
  const n = String(name ?? "").trim().toLowerCase();
  if (!cache.has(n)) {
    const r = n && RULES.find(([re]) => re.test(n));
    cache.set(n, r ? { main: r[1].split(" "), help: r[2].split(" ").filter(Boolean) } : null);
  }
  return cache.get(n);
}
export const muscleNames = (ids) => ids.map((id) => NAMES[id]).join(", ");

// The body, drawn as its right-hand half (x from 50 to 100) and mirrored.
const BODY = "M50 3C56 3 59 8 58.5 15C58 21 56 24 55.5 26L56 31C60 35 68 34 74 37C81 40 82 48 82 55C84 66 86 74 87 84C89 94 90 104 91 112C95 118 95 126 91 131C87 132 86 124 85 114C82 100 79 92 77 82C75 74 73 66 71 60C71 72 67 84 66 94C67 102 71 110 72 122C73 138 70 152 68 164C71 176 70 188 65 206C66 212 70 215 69 218L57 218C56 214 57 210 57 206C54 192 53 180 54 166C53 150 51 134 50 120Z";
const DELT = "M70 37C79 38 81 47 81 55C77 54 73 50 70 46Z";
const UPPER_ARM = "M73 53C77 56 81 58 82 60C84 68 84 74 83 79C79 79 77 76 76 72C74 65 72 59 73 53Z";
const FOREARM = "M77 80C81 82 84 81 85 80C88 90 89 100 89 110L86 111C83 100 79 91 77 80Z";
const VIEWS = {
  front: {
    traps: "M56 30L57 32C61 35 65 35 69 36L57 37Z",
    shoulders: DELT,
    chest: "M51 39L69 38C70 46 70 52 67 56C61 60 55 59 51 56Z",
    biceps: UPPER_ARM,
    forearms: FOREARM,
    abs: "M51 60L58.5 61V69H51ZM51 71H58.5V79H51ZM51 81H58.5V90H51ZM51 92H58.5L56 106L51 113Z",
    obliques: "M60.5 62C64 61 67 59 69 58C69 70 66 82 65 94L66 102L59 106L60.5 90Z",
    quads: "M61.5 112C67 106 70 113 70.5 122C71 138 69 150 67 160C64 154 61 140 61.5 112ZM59.7 126C60 142 62 152 63.5 160L56 161C55 152 56 140 59.7 126Z",
    adductors: "M51.5 118L59.5 111C59.5 123 55 137 54.5 148C53 138 51.5 128 51.5 118Z",
    calves: "M57 170C61 168 66 168 68 170C69 182 67 194 64 204H60C57 192 56 180 57 170Z",
  },
  back: {
    traps: "M50.7 27H55L56 32C60 35 65 36 69 37L58 48L50.7 70Z",
    shoulders: "M70.5 37.5C79 38 81 47 81 55C76 53 71 49 67.5 42Z",
    upperback: "M66.5 43.5L70.5 56C66 51 62 50 59 49.5Z",
    lats: "M58 51C63 51 68 54 70 60C70 72 66 82 65 88L52 80V72Z",
    lowerback: "M51 83L64 91L65 98L51 106Z",
    triceps: UPPER_ARM,
    forearms: FOREARM,
    glutes: "M51 109C58 100 67 101 70 108C73 118 70 128 63 129C56 130 51 126 51 120Z",
    hamstrings: "M52 131L60 133C61 145 60 154 58 163H55C53 150 52 140 52 131ZM62 133C66 133 70 130 71 127C71 142 69 152 67 162H61C62 152 63 142 62 133Z",
    calves: "M55 169L60.5 170L60 190L57 196C55 186 54 178 55 169ZM62 170L68 168C71 178 69 188 65 198L62 190Z",
  },
};

const both = (inner) => `<g>${inner}</g><g transform="matrix(-1 0 0 1 100 0)">${inner}</g>`;
function figure(view, m) {
  const cls = (id) => (m?.main.includes(id) ? "mb-main" : m?.help.includes(id) ? "mb-help" : "mb-rest");
  return `<svg viewBox="4 0 92 221" aria-hidden="true">${both(`<path class="mb-body" d="${BODY}"/>${Object.entries(VIEWS[view]).map(([id, d]) => `<path class="${cls(id)}" d="${d}"/>`).join("")}`)}</svg>`;
}

// The figure for an exercise, as HTML. It shows the front or the back, whichever has its main
// muscles, or both when they're on both sides (or always, with { full: true }). "" if the
// exercise isn't recognised.
export function bodyMap(name, { full = false } = {}) {
  const m = musclesOf(name);
  if (!m) return "";
  const shows = (view) => m.main.some((id) => VIEWS[view][id]);
  // Muscles seen from both sides (shoulders, calves…) need only one figure.
  const onlyFront = m.main.some((id) => !VIEWS.back[id]), onlyBack = m.main.some((id) => !VIEWS.front[id]);
  const views = full || (onlyFront && onlyBack) ? ["front", "back"] : onlyBack || !shows("front") ? ["back"] : ["front"];
  const label = `Works ${muscleNames(m.main)}${m.help.length ? `, with help from ${muscleNames(m.help)}` : ""}`;
  return `<span class="mb${full ? " mb-full" : ""}" role="img" aria-label="${label}" title="${label}">${views.map((v) => figure(v, m)).join("")}</span>`;
}
// The muscles in words, for under a name: "Quads, Glutes · also Hamstrings".
export function muscleText(name) {
  const m = musclesOf(name);
  return m ? muscleNames(m.main) + (m.help.length ? ` · also ${muscleNames(m.help).toLowerCase()}` : "") : "";
}
