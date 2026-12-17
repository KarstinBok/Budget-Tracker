// Posts each fixed (monthly) expense on its day in Everyday expenses, as an ordinary expense.
// Runs every day just after midnight in Singapore (16:05 UTC); postDue() in daily.mjs does the
// work and only posts what hasn't been posted for this month yet, so a missed run catches up.

import { liveStore, updateDoc } from "../lib/shared-doc.mjs";
import { DAILY_KEY, defaultDoc, dueCount, normalize, postDue, singaporeToday } from "./daily.mjs";

export default async () => {
  const today = singaporeToday();
  const stored = await liveStore().get(DAILY_KEY, { type: "json" });
  if (!stored || !dueCount(normalize(stored), today)) return;
  const doc = await updateDoc({
    key: DAILY_KEY,
    defaultDoc,
    normalize,
    by: "Fixed expenses",
    mutate: (d) => {
      const n = postDue(d, today, "Fixed expenses");
      return n ? `posted ${n} fixed expense${n === 1 ? "" : "s"}` : null;
    },
  });
  console.log(doc ? `Posted fixed expenses for ${today}` : "Everyday expenses busy; the next run will post them");
};

export const config = { schedule: "5 16 * * *" };
