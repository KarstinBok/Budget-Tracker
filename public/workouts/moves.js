// The animated person who shows how an exercise is done, to follow along with: in the ring on the
// focus screen, and when an exercise is tapped. Each move is a few poses that the figure glides
// between, drawn as SVG, so there are no videos to download. The working limbs are green, like
// the muscles figure (muscles.js). To teach it an exercise, add a move to MOVES and its name to
// RULES. A name that isn't recognised has no animation, rather than a wrong one.
//
// The drawing is 200 wide with the floor at y = 150. Angles are in degrees: 0 points down, 90 to
// the right, 180 up and -90 to the left. A pose seen from the side has:
//   hip or sh  where the hips (or the shoulders) are
//   lean       the back, from the hips to the shoulders: 0 upright, 90 lying to the right, -90 to
//              the left. chest: the upper half of the back, and head, when they differ
//   foot, hand where the ankle and wrist are ([x, y], or [x, y, "sh" | "hip" | "head"] from there);
//              the knee and elbow bend by themselves, towards `knee` and `elbow` (1 or -1)
//   leg, arm   or [upper, lower] angles instead
//   toe        the angle of the foot
// The same with a 2 (foot2, arm2…) is for the far side; without one it does the same as the near side.
// Seen from the front (front: true): hip [x, y], `up` (the back's length), and knee, foot, elbow
// and hand as [x, y] from the middle line, mirrored unless there's a 2.
//
// steps: [pose changes, seconds to get there, what to do meanwhile]. The last one goes back to the start.
// hold: the step that is held, for exercises done for time.

const TORSO = 40, THIGH = 30, SHIN = 30, UPPER = 21, FORE = 20, NECK = 15;
const rad = (d) => (d * Math.PI) / 180;
const go = ([x, y], deg, len) => [x + len * Math.sin(rad(deg)), y + len * Math.cos(rad(deg))];
const up = (p, lean, len) => go(p, 180 - lean, len);

// ---- equipment: each takes the joints and gives [behind, in front] of the person
const n1 = (v) => Math.round(v * 10) / 10;
const line = (a, b, cls = "mv-gear") => `<path class="${cls}" d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}"/>`;
const rect = (x, y, w, h) => `<rect class="mv-prop" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`;
const plate = ([x, y], r = 12) => `<circle class="mv-plate" cx="${n1(x)}" cy="${n1(y)}" r="${r}"/><circle class="mv-hub" cx="${n1(x)}" cy="${n1(y)}" r="2.5"/>`;
const bell = ([x, y]) => `<path class="mv-bell" d="M${n1(x - 6)} ${n1(y)}H${n1(x + 6)}"/><path class="mv-bell end" d="M${n1(x - 6)} ${n1(y - 3)}V${n1(y + 3)}M${n1(x + 6)} ${n1(y - 3)}V${n1(y + 3)}"/>`;
const bells = (j) => ["", bell(j.hand) + bell(j.hand2)];
const seat = (x, y = 124, w = 34) => rect(x, y, w, 6) + rect(x + w / 2 - 3, y + 6, 6, 144 - y);
const flat = rect(38, 123, 80, 6) + rect(46, 129, 5, 21) + rect(104, 129, 5, 21);
const wall = (x) => rect(x, 22, 5, 128);

const STAND = { hip: [100, 86.5], lean: 2, foot: [100, 146], arm: [4, 10] };
const ON_BACK = { hip: [100, 143], lean: -90, arm: [90, 90] };
const SIT_FRONT = { front: true, hip: [100, 118], up: 40, knee: [13, 122], foot: [13, 146] };
const SQUAT = [
  [{ hip: [80, 117], lean: 36, arm: [82, 90] }, 1.6, "Sit back and down"],
  [{}, 0.3, "Chest up, heels down"],
  [null, 1.1, "Push up through your heels"],
  [null, 0.4, "Stand tall"],
];

const MOVES = {
  squat: { start: { ...STAND, arm: [30, 45] }, steps: SQUAT },
  barbellSquat: {
    start: { ...STAND, hand: [-3, 4, "sh"], arm: undefined, elbow: 1 },
    steps: [[{ hip: [80, 117], lean: 36 }, 1.8, "Sit back and down"], [{}, 0.2, "Chest up, heels down"], [null, 1.2, "Push up through your heels"], [null, 0.5, "Brace your core"]],
    gear: (j) => [plate([j.sh[0] - 5, j.sh[1] - 1], 13), ""],
  },
  sumoSquat: {
    start: { front: true, hip: [100, 93], up: 40, knee: [22, 119], foot: [34, 146], elbow: [19, 71], hand: [3, 69] },
    steps: [[{ hip: [100, 117], up: 38, knee: [37, 119], elbow: [19, 97], hand: [3, 95] }, 1.6, "Feet wide, sink straight down"], [{}, 0.3, "Knees out over your toes"], [null, 1.1, "Squeeze your glutes to stand"], [null, 0.4, "Stand tall"]],
  },
  splitSquat: {
    start: { hip: [98, 88], lean: 6, foot: [112, 146], foot2: [56, 117], toe2: 10, hand: [5, -4, "hip"] },
    steps: [[{ hip: [92, 116], lean: 16 }, 1.6, "Lower your back knee"], [{}, 0.3, "Weight on your front heel"], [null, 1.1, "Push up through your front heel"], [null, 0.4, "Stay balanced"]],
    gear: () => [rect(34, 122, 34, 6) + rect(39, 128, 5, 22) + rect(58, 128, 5, 22), ""],
  },
  reverseLunge: {
    start: { hip: [108, 86.5], lean: 2, foot: [110, 146], foot2: [110, 146], toe2: 90, hand: [5, -4, "hip"] },
    steps: [[{ hip: [102, 95], foot2: [84, 137], toe2: 60 }, 0.6, "Step one foot back"], [{ hip: [92, 114], lean: 6, foot2: [60, 141], toe2: 25 }, 0.9, "Lower your back knee"], [{}, 0.3, "Front knee over your ankle"], [{ hip: [102, 95], lean: 4, foot2: [84, 137], toe2: 60 }, 0.8, "Push off your front heel"], [null, 0.6, "Step back in"]],
  },
  gluteBridge: {
    start: { sh: [62, 143], lean: -90, head: -90, foot: [126, 146], arm: [90, 90] },
    steps: [[{ lean: -122 }, 1.1, "Push your hips up"], [{}, 0.7, "Squeeze your glutes"], [null, 1.3, "Lower slowly"], [null, 0.2, "Lower slowly"]],
  },
  hipThrust: {
    start: { sh: [62, 113], lean: -42, head: -35, foot: [130, 146], hand: [0, -7, "hip"], elbow: -1 },
    steps: [[{ lean: -90, head: -70 }, 1.1, "Drive your hips up"], [{}, 0.6, "Squeeze at the top"], [null, 1.5, "Lower slowly"], [null, 0.2, "Chin tucked"]],
    gear: (j) => [rect(36, 119, 34, 7) + rect(41, 126, 5, 24) + rect(60, 126, 5, 24), plate([j.hip[0], j.hip[1] - 10], 11)],
  },
  donkeyKick: {
    start: { hip: [86, 115], lean: 76, head: 88, leg: [0, -90], toe: -75, leg2: [0, -90], toe2: -75, hand: [127, 146], elbow: -1 },
    steps: [[{ leg: [-98, -180], toe: -90 }, 1.1, "Kick your heel to the ceiling"], [{}, 0.4, "Squeeze, back flat"], [null, 1.2, "Lower with control"], [null, 0.2, "Knee under your hip"]],
  },
  sideLegRaise: {
    start: { hip: [104, 141], lean: -78, head: -60, leg: [91, 91], leg2: [91, 91], toe: 100, toe2: 100, hand: [82, 146], elbow: 1, hand2: [47, 128], elbow2: 1 },
    steps: [[{ leg: [131, 131], toe: 140 }, 1.1, "Lift your top leg"], [{}, 0.4, "Hips stacked, toes forward"], [null, 1.3, "Lower slowly"], [null, 0.2, "Keep it straight"]],
  },
  wallSit: {
    start: { hip: [84, 87], lean: 0, foot: [104, 142], arm: [8, 8] }, hold: 1,
    steps: [[{ hip: [84, 116], foot: [114, 146] }, 1.4, "Slide down the wall"], [{}, 4, "Thighs level, back flat, breathe"], [null, 1.2, "Slide back up"], [null, 0.5, "Stand tall"]],
    gear: () => [wall(69), ""],
  },
  pushUp: {
    start: { sh: [137, 106], lean: 71.3, head: 78, foot: [42, 138], toe: 12, hand: [137, 146], elbow: -1 },
    steps: [[{ sh: [141, 133], lean: 87, head: 88 }, 1.4, "Lower your chest"], [{}, 0.2, "Body in one straight line"], [null, 1, "Push the floor away"], [null, 0.3, "Core tight"]],
  },
  superman: {
    start: { hip: [94, 143], lean: 90, head: 90, arm: [92, 92], leg: [-90, -90], toe: -90 }, hold: 1,
    steps: [[{ chest: 70, head: 66, arm: [108, 110], leg: [-102, -106], toe: -106 }, 1.1, "Lift arms, chest and legs"], [{}, 2.6, "Look at the floor, breathe"], [null, 1.1, "Lower slowly"], [null, 0.4, "Rest"]],
  },
  plank: {
    start: { sh: [140, 122], lean: 81, head: 85, foot: [42, 138], toe: 12, arm: [0, 90] }, hold: 0,
    steps: [[{}, 2, "Straight line, head to heels"], [{}, 2, "Squeeze glutes and abs"], [{}, 2, "Keep breathing"]],
  },
  sidePlank: {
    start: { hip: [99, 143], sh: undefined, lean: -66, head: -66, leg: [90, 90], toe: 100, arm: [60, 60], hand2: [76, 147], arm2: [-8, 88] }, hold: 1,
    steps: [[{ hip: [99, 133], lean: -78, head: -78, leg: [78, 78], toe: 95, arm: [180, 180], arm2: [0, 88] }, 1.1, "Lift your hips"], [{}, 4, "Hips high, body straight"], [null, 1.1, "Lower slowly"], [null, 0.4, "Elbow under your shoulder"]],
  },
  crunch: {
    start: { ...ON_BACK, hip: [104, 143], head: -90, foot: [134, 146], arm: undefined, hand: [-1, 0, "head"], elbow: -1 },
    steps: [[{ chest: -48, head: -42 }, 1, "Curl your shoulders up"], [{}, 0.3, "Breathe out, squeeze"], [null, 1.3, "Lower slowly"], [null, 0.2, "Lower back on the floor"]],
  },
  deadBug: {
    start: { ...ON_BACK, arm: [180, 180], leg: [180, 90], toe: 170, toe2: 170, arm2: [180, 180], leg2: [180, 90] },
    steps: [[{ leg: [102, 98], toe: 170, arm2: [262, 262] }, 1.5, "Opposite arm and leg out"], [null, 1.2, "Back to the middle"], [{ leg2: [102, 98], arm: [262, 262] }, 1.5, "Now the other side"], [null, 1.2, "Lower back pressed down"]],
  },
  legRaise: {
    start: { ...ON_BACK, leg: [95, 95], toe: 130 },
    steps: [[{ leg: [176, 178], toe: 200 }, 1.3, "Lift your legs, straight"], [{}, 0.2, "Lower back pressed down"], [null, 1.7, "Lower slowly"], [null, 0.2, "Don't touch the floor"]],
  },
  russianTwist: {
    start: { front: true, hip: [100, 140], up: 40, knee: [13, 117], foot: [10, 145], tilt: 0, elbow: [19, 118], hand: [3, 117], elbow2: [19, 118], hand2: [3, 117] },
    steps: [[{ tilt: 7, elbow: [31, 117], hand: [33, 135], elbow2: [0, 117], hand2: [-25, 132] }, 0.8, "Twist to one side"], [{}, 0.2, "Turn from your ribs"], [null, 0.5, "Through the middle"], [{ tilt: -7, elbow2: [31, 117], hand2: [33, 135], elbow: [0, 117], hand: [-25, 132] }, 0.8, "Twist to the other side"], [{}, 0.2, "Chest up, lean back"], [null, 0.5, "Through the middle"]],
    gear: (j) => ["", `<circle class="mv-ball" cx="${n1((j.hand[0] + j.hand2[0]) / 2)}" cy="${n1((j.hand[1] + j.hand2[1]) / 2)}" r="7"/>`],
  },
  legPress: {
    start: { hip: [78, 130], lean: -48, head: -38, foot: [118, 90], toe: 225, hand: [78, 136], elbow: -1 },
    steps: [[{ foot: [103, 105] }, 1.6, "Bend your knees towards you"], [{}, 0.2, "Lower back on the pad"], [null, 1.1, "Push the platform away"], [null, 0.3, "Don't lock your knees"]],
    gear: (j) => [line([72, 139], [36, 106], "mv-pad") + line([72, 139], [88, 139], "mv-pad") + rect(70, 142, 8, 8) + line([92, 148], [150, 90], "mv-rail"), line([j.foot[0] - 11, j.foot[1] - 20], [j.foot[0] + 18, j.foot[1] + 9], "mv-pad")],
  },
  chestPress: {
    start: { hip: [80, 117], lean: -3, foot: [108, 146], hand: [99, 86], elbow: -1 },
    steps: [[{ hand: [118, 82] }, 1, "Push the handles forward"], [{}, 0.2, "Shoulders down"], [null, 1.5, "Bring them back slowly"], [null, 0.2, "Back against the pad"]],
    gear: (j) => [seat(64) + line([68, 120], [66, 74], "mv-pad"), line([112, 34], j.hand, "mv-rail") + line([j.hand[0], j.hand[1] - 6], [j.hand[0], j.hand[1] + 6], "mv-bar")],
  },
  latPulldown: {
    start: { ...SIT_FRONT, elbow: [23, 57], hand: [32, 38] },
    steps: [[{ elbow: [28, 94], hand: [32, 74] }, 1.1, "Pull the bar to your chest"], [{}, 0.3, "Elbows down, squeeze your back"], [null, 1.6, "Let it up slowly"], [null, 0.2, "Arms long"]],
    gear: (j) => [seat(83), line([100, 14], [100, j.hand[1] - 5], "mv-rail") + `<path class="mv-bar" d="M${n1(j.hand2[0] - 8)} ${n1(j.hand[1] + 2)}L${n1(j.hand2[0])} ${n1(j.hand[1] - 3)}H${n1(j.hand[0])}L${n1(j.hand[0] + 8)} ${n1(j.hand[1] + 2)}"/>`],
  },
  romanianDeadlift: {
    start: { ...STAND, hip: [102, 87], arm: [-3, 0] },
    steps: [[{ hip: [86, 92], lean: 72, head: 66, arm: [-24, -22] }, 1.8, "Push your hips back"], [{}, 0.3, "Back flat, feel the stretch"], [null, 1.2, "Drive your hips forward"], [null, 0.4, "Stand tall, squeeze"]],
    gear: (j) => ["", plate(j.hand)],
  },
  shoulderPress: {
    start: { ...SIT_FRONT, elbow: [27, 92], hand: [25, 72] },
    steps: [[{ elbow: [20, 58], hand: [13, 39] }, 1.1, "Press straight up"], [{}, 0.2, "Ribs down"], [null, 1.5, "Lower to your ears"], [null, 0.2, "Wrists over your elbows"]],
    gear: (j) => [seat(83) + rect(89, 74, 22, 50), bells(j)[1]],
  },
  benchPress: {
    start: { hip: [102, 116], lean: -90, foot: [130, 146], hand: [64, 76], elbow: -1 },
    steps: [[{ hand: [71, 103] }, 1.5, "Lower the bar to your chest"], [{}, 0.2, "Elbows tucked a little"], [null, 1.1, "Press it up"], [null, 0.3, "Shoulder blades squeezed"]],
    gear: (j) => [flat, plate(j.hand)],
  },
  inclinePress: {
    start: { hip: [98, 121], lean: -45, head: -50, foot: [128, 146], hand: [72, 53], elbow: -1 },
    steps: [[{ hand: [83, 80] }, 1.5, "Lower to your upper chest"], [{}, 0.2, "Elbows tucked a little"], [null, 1.1, "Press up"], [null, 0.3, "Shoulder blades squeezed"]],
    gear: (j) => [line([92, 129], [52, 89], "mv-pad") + line([92, 129], [112, 129], "mv-pad") + rect(96, 131, 6, 19) + rect(66, 110, 5, 40), bell(j.hand)],
  },
  lateralRaise: {
    start: { front: true, hip: [100, 87], up: 40, knee: [10, 116], foot: [12, 146], elbow: [18, 67], hand: [20, 86] },
    steps: [[{ elbow: [33, 48], hand: [52, 47] }, 1.1, "Lift out to shoulder height"], [{}, 0.3, "Soft elbows, no shrugging"], [null, 1.6, "Lower slowly"], [null, 0.2, "Stand tall"]],
    gear: bells,
  },
  tricepsPushdown: {
    start: { ...STAND, hip: [94, 87], lean: 8, foot: [96, 146], arm: [2, 118] },
    steps: [[{ arm: [2, 8] }, 1, "Push down until straight"], [{}, 0.3, "Squeeze your triceps"], [null, 1.5, "Let it up slowly"], [null, 0.2, "Elbows by your sides"]],
    gear: (j) => [rect(140, 20, 7, 130), line([140, 26], [j.hand[0], j.hand[1] - 2], "mv-rail") + line([j.hand[0] - 4, j.hand[1]], [j.hand[0] + 5, j.hand[1]], "mv-bar")],
  },
  cableRow: {
    start: { hip: [74, 125], lean: 10, foot: [127, 126], toe: 165, hand: [119, 94], elbow: -1 },
    steps: [[{ lean: -4, hand: [88, 105] }, 1.1, "Pull to your belly"], [{}, 0.3, "Squeeze your shoulder blades"], [null, 1.6, "Arms out slowly"], [null, 0.2, "Back straight"]],
    gear: (j) => [rect(52, 131, 50, 6) + rect(60, 137, 5, 13) + rect(90, 137, 5, 13) + rect(158, 60, 7, 90) + line([134, 112], [138, 142], "mv-pad"), line([158, 104], j.hand, "mv-rail") + line([j.hand[0], j.hand[1] - 5], [j.hand[0], j.hand[1] + 5], "mv-bar")],
  },
  dumbbellRow: {
    start: { hip: [80, 92], lean: 70, head: 75, foot: [72, 146], foot2: [92, 146], hand2: [128, 113], elbow2: 1, hand: [119, 118], elbow: -1 },
    steps: [[{ hand: [101, 94] }, 1, "Pull your elbow to the ceiling"], [{}, 0.3, "Squeeze your back"], [null, 1.5, "Lower slowly"], [null, 0.2, "Back flat"]],
    gear: (j) => [rect(112, 118, 52, 6) + rect(118, 124, 5, 26) + rect(152, 124, 5, 26), bell(j.hand)],
  },
  facePull: {
    start: { ...STAND, hip: [88, 87], lean: -2, foot: [90, 146], arm: undefined, hand: [125, 42], elbow: 1 },
    steps: [[{ hand: [110, 36] }, 1, "Pull the rope to your face"], [{}, 0.4, "Elbows high, squeeze"], [null, 1.5, "Arms out slowly"], [null, 0.2, "Stand tall"]],
    gear: (j) => [rect(156, 20, 7, 130), line([156, 40], j.hand, "mv-rail")],
  },
  bicepsCurl: {
    start: { ...STAND, arm: [0, 8] },
    steps: [[{ arm: [6, 148] }, 1, "Curl up"], [{}, 0.3, "Squeeze at the top"], [null, 1.6, "Lower slowly"], [null, 0.2, "Elbows by your sides"]],
    gear: (j) => ["", bell(j.hand)],
  },
  skullCrusher: {
    start: { hip: [102, 116], lean: -90, foot: [130, 146], arm: [184, 180], arm2: [85, 90] },
    steps: [[{ arm: [190, 282] }, 1.5, "Bend your elbow, lower the weight"], [{}, 0.2, "Upper arm stays still"], [null, 1.1, "Straighten your arm"], [null, 0.3, "Squeeze your triceps"]],
    gear: (j) => [flat, bell(j.hand)],
  },
  legExtension: {
    start: { hip: [78, 112], lean: -10, leg: [88, -8], toe: 85, hand: [80, 117], elbow: -1 },
    steps: [[{ leg: [88, 84], toe: 165 }, 1.1, "Straighten your legs"], [{}, 0.4, "Squeeze your thighs"], [null, 1.6, "Lower slowly"], [null, 0.2, "Back against the pad"]],
    gear: (j) => [seat(62, 119, 40) + line([67, 114], [59, 72], "mv-pad"), `<circle class="mv-pad-dot" cx="${n1(j.foot[0] + 5 * Math.cos(rad(j.shin)))}" cy="${n1(j.foot[1] - 5 * Math.sin(rad(j.shin)))}" r="5"/>`],
  },
  legCurl: {
    start: { hip: [78, 112], lean: -10, leg: [88, 82], toe: 165, hand: [80, 117], elbow: -1 },
    steps: [[{ leg: [88, -18], toe: 75 }, 1.1, "Pull your heels under you"], [{}, 0.4, "Squeeze your hamstrings"], [null, 1.6, "Let them up slowly"], [null, 0.2, "Back against the pad"]],
    gear: (j) => [seat(62, 119, 40) + line([67, 114], [59, 72], "mv-pad"), `<circle class="mv-pad-dot" cx="${n1(j.foot[0] - 6 * Math.cos(rad(j.shin)))}" cy="${n1(j.foot[1] + 6 * Math.sin(rad(j.shin)))}" r="5"/>`],
  },
  calfRaise: {
    start: { ...STAND, toe: 90 },
    steps: [[{ hip: [103, 76.5], foot: [103, 136], toe: 32 }, 1, "Rise onto your toes"], [{}, 0.5, "Pause at the top"], [null, 1.5, "Lower slowly"], [null, 0.2, "All the way down"]],
  },
  // A walk uphill: the far leg is half a step behind.
  walk: {
    linear: true,
    start: { hip: [100, 84], lean: 7, foot: [121, 142], toe: 100, foot2: [78, 143], toe2: 60, arm: [-28, 5], arm2: [25, 55] },
    steps: [[{ hip: [100, 82.5], foot: [101, 145], toe: 97, foot2: [93, 134], toe2: 75, arm: [-2, 25], arm2: [-2, 25] }, 0.32, "Stand tall, short steps"], [{ hip: [100, 84], foot: [78, 143], toe: 60, foot2: [121, 142], toe2: 100, arm: [25, 55], arm2: [-28, 5] }, 0.32, "Stand tall, short steps"], [{ hip: [100, 82.5], foot: [93, 134], toe: 75, foot2: [101, 145], toe2: 97, arm: [-2, 25], arm2: [-2, 25] }, 0.32, "Don't hold the rails"], [null, 0.32, "Don't hold the rails"]],
    gear: () => [`<path class="mv-prop" d="M46 153L156 139L157 145L46 159Z"/>` + line([150, 140], [158, 84], "mv-rail") + line([158, 84], [144, 86], "mv-rail"), ""], floor: false,
  },
};

// [name pattern, move]; the first match wins, so specific names come first. null: no animation yet.
const RULES = [
  [/bulgarian|split squat/, "splitSquat"],
  [/sumo/, "sumoSquat"],
  [/(barbell|back|smith).*squat/, "barbellSquat"],
  [/hack|pistol|jump|front squat|overhead squat|sissy/, null],
  [/squat/, "squat"],
  [/(reverse|back(ward)?).*lunge/, "reverseLunge"],
  [/hip thrust/, "hipThrust"],
  [/glute bridge|^bridge|hip bridge/, "gluteBridge"],
  [/donkey.*kick|quadruped.*kick/, "donkeyKick"],
  [/side.?lying.*leg (raise|lift)/, "sideLegRaise"],
  [/wall ?sit/, "wallSit"],
  [/side plank/, "sidePlank"],
  [/^(forearm |elbow |front )?plank( hold)?$/, "plank"],
  [/superman/, "superman"],
  [/pike|diamond|incline push|decline|handstand/, null],
  [/^(knee |wide )?push ?-?ups?$|^press ?-?ups?$/, "pushUp"],
  [/^(ab |abs |basic |floor )?crunch(es)?$/, "crunch"],
  [/dead ?bug/, "deadBug"],
  [/^(lying )?leg raises?$/, "legRaise"],
  [/russian twist/, "russianTwist"],
  [/leg press/, "legPress"],
  [/leg extension/, "legExtension"],
  [/(leg|ham|hamstring) curl/, "legCurl"],
  [/calf raise/, "calfRaise"],
  [/romanian|\brdl\b|stiff.?leg/, "romanianDeadlift"],
  [/skull ?crusher|lying.*tricep.*extension/, "skullCrusher"],
  [/push ?-?down/, "tricepsPushdown"],
  [/face pull/, "facePull"],
  [/pull ?-?down/, "latPulldown"],
  [/(seated|cable|machine).*\brow\b/, "cableRow"],
  [/(dumbbell|\bdb\b|one.?arm|single.?arm).*\brow\b/, "dumbbellRow"],
  [/lateral raise|side raise/, "lateralRaise"],
  [/shoulder press|overhead press|military press/, "shoulderPress"],
  [/incline.*press/, "inclinePress"],
  [/(machine|seated).*chest press|^chest press/, "chestPress"],
  [/bench press/, "benchPress"],
  [/wrist|preacher|concentration/, null],
  [/^(standing |seated |dumbbell |db |hammer |barbell |cable )*(biceps? )?curls?$/, "bicepsCurl"],
  [/treadmill|walk/, "walk"],
];
const CARRIES = { lunge: /walking/, band: /band walk|lateral walk|farmer/ }; // not the treadmill walk
const moveOf = (name) => {
  const n = String(name ?? "").trim().toLowerCase();
  if (!n || Object.values(CARRIES).some((re) => re.test(n))) return null;
  return MOVES[RULES.find(([re]) => re.test(n))?.[1]] ?? null;
};
export const hasMove = (name) => !!moveOf(name);

// ---- poses over time
// Each step's pose carries on from the one before; null is back to the start.
for (const m of Object.values(MOVES)) {
  let at = m.start;
  m.frames = m.steps.map(([to, secs, cue]) => ({ from: at, to: (at = to ? { ...at, ...to } : m.start), secs, cue }));
  m.secs = m.frames.reduce((n, f) => n + f.secs, 0);
}
const mix = (a, b, t) => typeof a === "number" ? a + ((b ?? a) - a) * t : Array.isArray(a) ? a.map((v, i) => mix(v, b?.[i], t)) : a;
function poseAt(m, t, holding) {
  const f0 = m.frames[m.hold];
  if (holding && f0) return { pose: f0.to, cue: m.frames[m.hold].cue };
  let left = t % m.secs, k = 0;
  while (k < m.frames.length - 1 && left >= m.frames[k].secs) left -= m.frames[k++].secs;
  const f = m.frames[k], p = Math.min(1, left / f.secs);
  const e = m.linear ? p : p * p * (3 - 2 * p);
  const pose = {};
  for (const key of new Set([...Object.keys(f.from), ...Object.keys(f.to)])) {
    const a = f.from[key], b = f.to[key];
    // The upper back and head follow the lower back until they're given their own angle.
    const rest = key === "chest" || key === "head" ? [f.from.lean, f.to.lean] : [a ?? b, b ?? a];
    pose[key] = mix(a ?? rest[0], b ?? rest[1], e);
  }
  return { pose, cue: f.cue };
}

// Where the knee or elbow goes, to reach from a to b: `side` is which way it bends.
function reach(a, b, l1, l2, side) {
  let dx = b[0] - a[0], dy = b[1] - a[1];
  const far = Math.hypot(dx, dy) || 0.01, d = Math.min(far, l1 + l2 - 0.05);
  dx /= far; dy /= far;
  const along = (d * d + l1 * l1 - l2 * l2) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return { mid: [a[0] + dx * along + dy * out, a[1] + dy * along - dx * out], end: [a[0] + dx * d, a[1] + dy * d] };
}

function sideJoints(p) {
  const chest = p.chest ?? p.lean;
  const hip = p.hip ?? up(up(p.sh, chest, -TORSO / 2), p.lean, -TORSO / 2);
  const waist = up(hip, p.lean, TORSO / 2), sh = up(waist, chest, TORSO / 2);
  const head = up(sh, p.head ?? chest, NECK);
  const j = { hip, waist, sh, head };
  const spot = ([x, y, from]) => from ? [j[from][0] + x, j[from][1] + y] : [x, y];
  for (const s of ["", "2"]) {
    const own = (k) => p[k + s] ?? p[k]; // the far side copies the near one
    const use = (a, b) => p[a + s] !== undefined ? a : p[b + s] !== undefined ? b : p[a] !== undefined ? a : b;
    if (use("leg", "foot") === "leg") {
      const [a, b] = own("leg");
      j["knee" + s] = go(hip, a, THIGH);
      j["foot" + s] = go(j["knee" + s], b, SHIN);
      j["toe" + s] = own("toe") ?? b + 90;
      j["shin" + s] = b;
    } else {
      const r = reach(hip, own("foot"), THIGH, SHIN, own("knee") ?? 1);
      j["knee" + s] = r.mid;
      j["foot" + s] = r.end;
      j["toe" + s] = own("toe") ?? 90;
    }
    if (use("hand", "arm") === "hand") {
      const r = reach(sh, spot(own("hand")), UPPER, FORE, own("elbow") ?? -1);
      j["elbow" + s] = r.mid;
      j["hand" + s] = r.end;
    } else {
      const [a, b] = own("arm");
      j["elbow" + s] = go(sh, a, UPPER);
      j["hand" + s] = go(j["elbow" + s], b, FORE);
    }
  }
  return j;
}

function frontJoints(p) {
  const [cx, y] = p.hip, sway = p.tilt ?? 0;
  const j = { hip: [cx, y], sh: [cx + sway, y - p.up], head: [cx + sway * 1.3, y - p.up - NECK] };
  for (const [s, d] of [["", 1], ["2", -1]]) {
    const at = (k) => { const v = p[k + s] ?? p[k]; return [cx + d * v[0], v[1]]; };
    j["hipAt" + s] = [cx + d * 6, y];
    j["shAt" + s] = [j.sh[0] + d * 12, j.sh[1] + 2 - d * sway * 0.3];
    for (const k of ["knee", "foot", "elbow", "hand"]) j[k + s] = at(k);
  }
  return j;
}

// ---- drawing
const limb = (cls, on, ...pts) => `<path class="${cls}${on ? " on" : ""}" d="M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}"/>`;
const edge = (w, ...pts) => limb("mv-edge", false, ...pts).replace("<path", `<path stroke-width="${w}"`); // sets a limb off from the body behind it
const WORKS = { thigh: /quads|glutes|hamstrings|adductors/, shin: /calves/, arm: /biceps|triceps|shoulders/, torso: /chest|abs|obliques|lats|back/ };
function draw(m, t, works, holding) {
  const { pose, cue } = poseAt(m, t, holding);
  // Breathing, so a held pose doesn't look frozen.
  if (m.hold != null) for (const k of ["hip", "sh"]) if (pose[k]) pose[k] = [pose[k][0], pose[k][1] + Math.sin(t * 2) * 0.5];
  const on = (part) => WORKS[part].test(works);
  const j = pose.front ? frontJoints(pose) : sideJoints(pose);
  const [behind, before] = m.gear?.(j) ?? ["", ""];
  let body;
  if (pose.front) {
    const leg = (s) => edge(14, j["hipAt" + s], j["knee" + s]) + limb("mv-thigh", on("thigh"), j["hipAt" + s], j["knee" + s]) + limb("mv-shin", on("shin"), j["knee" + s], j["foot" + s])
      + limb("mv-foot", false, j["foot" + s], [j["foot" + s][0] + (s ? -5 : 5), j["foot" + s][1] + 2]);
    const arm = (s) => edge(10.5, j["shAt" + s], j["elbow" + s], j["hand" + s]) + limb("mv-arm", on("arm"), j["shAt" + s], j["elbow" + s]) + limb("mv-fore", false, j["elbow" + s], j["hand" + s]);
    const a = j.shAt2, b = j.shAt;
    const torso = `<path class="mv-trunk${on("torso") ? " on" : ""}" d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}L${n1(j.hip[0] + 6)} ${n1(j.hip[1])}H${n1(j.hip[0] - 6)}Z"/>`;
    body = torso + leg("2") + leg("") + limb("mv-neck", false, j.sh, j.head) + arm("2") + arm("");
  } else {
    const toe = (s) => limb("mv-foot", false, j["foot" + s], go(j["foot" + s], j["toe" + s], 9));
    const leg = (s) => toe(s) + limb("mv-shin", on("shin"), j["knee" + s], j["foot" + s]) + limb("mv-thigh", on("thigh"), j.hip, j["knee" + s]);
    const arm = (s) => (s ? "" : edge(10.5, j.sh, j.elbow, j.hand)) + limb("mv-arm", on("arm"), j.sh, j["elbow" + s]) + limb("mv-fore", false, j["elbow" + s], j["hand" + s]);
    const torso = `<path class="mv-torso${on("torso") ? " on" : ""}" d="M${n1(j.hip[0])} ${n1(j.hip[1])}Q${n1(j.waist[0])} ${n1(j.waist[1])} ${n1(j.sh[0])} ${n1(j.sh[1])}"/>`;
    body = `<g class="mv-far" transform="translate(3 -1.5)">${arm("2")}${leg("2")}</g>` + limb("mv-neck", false, j.sh, j.head) + torso + leg("") + arm("");
  }
  const head = `<circle class="mv-head" cx="${n1(j.head[0])}" cy="${n1(j.head[1])}" r="8.5"/>`;
  return { cue, svg: `${m.floor === false ? "" : `<path class="mv-floor" d="M28 151.5H172"/>`}${behind}${body}${head}${before}` };
}

// ---- on the page
const began = performance.now();
const still = matchMedia("(prefers-reduced-motion: reduce)");
let paused = still.matches, stopped = 0, lost = 0; // tap to pause; it carries on from there
const clock = () => ((paused ? stopped : performance.now() - began) - lost) / 1000;
const label = (name) => `How to do ${name}. Tap to ${paused ? "play" : "pause"}`;

// The animation, as HTML, or "" when the exercise has none. `works`: its main muscles (the green limbs).
// With { hold: true } the figure stays in the held position.
export function moveAnim(name, works = [], { hold = false } = {}) {
  const m = moveOf(name);
  if (!m) return "";
  const q = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<button type="button" class="mv" data-move="${q(name)}" data-works="${q(works.join(" "))}"${hold ? " data-hold" : ""} aria-label="${q(label(name))}"><svg viewBox="16 10 168 146" aria-hidden="true">${draw(m, clock(), works.join(" "), hold).svg}</svg></button>`;
}

// Draws every animation on screen; its words go to [data-cue] in the same dialog.
function paint() {
  const t = clock();
  for (const el of document.querySelectorAll("[data-move]")) {
    if (!el.offsetParent) continue; // in a closed dialog
    if (paused && el.painted) continue; // standing still
    el.painted = paused;
    const { svg, cue } = draw(moveOf(el.dataset.move), t, el.dataset.works, "hold" in el.dataset);
    el.firstElementChild.innerHTML = svg;
    el.classList.toggle("paused", paused);
    const words = el.closest("dialog")?.querySelector("[data-cue]"), text = paused ? "▶ Tap to play" : cue;
    if (words && words.textContent !== text) words.textContent = text;
  }
}
function tick() {
  paint();
  requestAnimationFrame(tick); // the browser stops this while the app is in the background
}
document.addEventListener("click", (e) => {
  const el = e.target.closest?.("[data-move]");
  if (!el) return;
  const now = performance.now() - began;
  if (paused) lost += now - stopped;
  else stopped = now;
  paused = !paused;
  el.setAttribute("aria-label", label(el.dataset.move));
  paint();
});
tick();
