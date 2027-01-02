// The ready-made workout plans to choose from in 🏋️ Workouts. To add one, add it to PLANS:
// `sets(n, reps)` for sets to fill in (reps are seconds for held exercises like a plank),
// `cardio(…)` for the treadmill, bike and so on. `note` shows as the target while training.
// Weights are left blank: last time's show in grey.

const sets = (n, reps) => ({ sets: Array.from({ length: n }, () => ({ reps, kg: "" })) });
const cardio = (c) => ({ cardio: c, sets: [] });
const ex = (name, note, what) => ({ name, note, ...what });

export const PLANS = [
  {
    id: "glutes-legs", name: "Glutes & Legs", emoji: "🍑", where: "No equipment", mins: 45,
    items: [
      ex("Squat", "Target 15–20 reps · 3–4 sets", sets(3, 15)),
      ex("Glute Bridge", "Target 15–20 reps · 3–4 sets", sets(3, 15)),
      ex("Bulgarian Split Squat", "Target 10–12 reps each leg · 3–4 sets", sets(3, 10)),
      ex("Reverse Lunge", "Target 12–15 reps each leg · 3–4 sets", sets(3, 12)),
      ex("Sumo Squat", "Target 15–20 reps · 3–4 sets", sets(3, 15)),
      ex("Donkey Kick", "Target 15–20 reps each leg · 3–4 sets", sets(3, 15)),
      ex("Side-Lying Leg Raise", "Target 15–20 reps each leg · 3–4 sets", sets(3, 15)),
      ex("Wall Sit", "Hold 30–60 s · 3–4 sets", sets(3, 45)),
    ],
  },
  {
    id: "full-body-home", name: "Full Body at Home", emoji: "🏠", where: "No equipment", mins: 30, circuit: true,
    items: [
      ex("Squat", "Target 12–15 reps", sets(3, 15)),
      ex("Push-up", "Target 8–12 reps, on your knees if needed", sets(3, 10)),
      ex("Reverse Lunge", "Target 10–12 reps each leg", sets(3, 10)),
      ex("Glute Bridge", "Target 15 reps", sets(3, 15)),
      ex("Superman Hold", "Hold 20–30 s", sets(3, 20)),
      ex("Plank", "Hold 30–45 s", sets(3, 30)),
    ],
  },
  {
    id: "core", name: "Abs & Core", emoji: "🔥", where: "No equipment", mins: 20, circuit: true,
    items: [
      ex("Crunch", "Target 15–20 reps", sets(3, 15)),
      ex("Dead Bug", "Target 10 reps each side", sets(3, 10)),
      ex("Leg Raise", "Target 10–12 reps", sets(3, 10)),
      ex("Russian Twist", "Target 20 reps, 10 each side", sets(3, 20)),
      ex("Side Plank", "Hold 20–30 s each side", sets(3, 20)),
      ex("Plank", "Hold 30–60 s", sets(3, 40)),
    ],
  },
  {
    id: "full-body-gym", name: "Full Body Gym", emoji: "🏋️", where: "Gym", mins: 50,
    items: [
      ex("Leg Press", "Target 10–12 reps", sets(3, 10)),
      ex("Chest Press", "Target 8–12 reps", sets(3, 10)),
      ex("Lat Pulldown", "Target 8–12 reps", sets(3, 10)),
      ex("Romanian Deadlift", "Target 8–10 reps", sets(3, 8)),
      ex("Shoulder Press", "Target 8–12 reps", sets(3, 10)),
      ex("Plank", "Hold 30–60 s", sets(3, 40)),
    ],
  },
  {
    id: "push", name: "Push Day", emoji: "💪", where: "Gym", mins: 50, about: "Chest, shoulders and triceps",
    items: [
      ex("Bench Press", "Target 6–10 reps", sets(4, 8)),
      ex("Incline Dumbbell Press", "Target 8–12 reps", sets(3, 10)),
      ex("Shoulder Press", "Target 8–12 reps", sets(3, 10)),
      ex("Lateral Raise", "Target 12–15 reps", sets(3, 12)),
      ex("Triceps Pushdown", "Target 10–15 reps", sets(3, 12)),
    ],
  },
  {
    id: "pull", name: "Pull Day", emoji: "🧗", where: "Gym", mins: 50, about: "Back and biceps",
    items: [
      ex("Lat Pulldown", "Target 8–12 reps", sets(4, 10)),
      ex("Seated Cable Row", "Target 8–12 reps", sets(3, 10)),
      ex("Dumbbell Row", "Target 8–12 reps each side", sets(3, 10)),
      ex("Face Pull", "Target 12–15 reps", sets(3, 15)),
      ex("Biceps Curl", "Target 10–12 reps", sets(3, 10)),
    ],
  },
  {
    id: "leg-gym", name: "Leg Day", emoji: "🦵", where: "Gym", mins: 55,
    items: [
      ex("Barbell Squat", "Target 6–10 reps", sets(4, 8)),
      ex("Romanian Deadlift", "Target 8–10 reps", sets(3, 8)),
      ex("Hip Thrust", "Target 8–12 reps", sets(3, 10)),
      ex("Leg Extension", "Target 10–15 reps", sets(3, 12)),
      ex("Leg Curl", "Target 10–15 reps", sets(3, 12)),
      ex("Calf Raise", "Target 12–20 reps", sets(3, 15)),
    ],
  },
  {
    id: "incline-walk", name: "Incline Walk & Core", emoji: "🚶", where: "Gym", mins: 40,
    items: [
      ex("Treadmill", "Brisk walk uphill", cardio({ minutes: 30, kmh: 5, incline: 8 })),
      ex("Dead Bug", "Target 10 reps each side", sets(3, 10)),
      ex("Plank", "Hold 30–60 s", sets(3, 40)),
    ],
  },
];
