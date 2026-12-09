// Builds the day's ✨ insights at 7 AM Singapore time (23:00 UTC; Netlify schedules run in UTC).
// See netlify/lib/insights.mjs.

import { refreshInsights } from "../lib/insights.mjs";

export default async () => {
  const snap = await refreshInsights();
  console.log(`Insights for ${snap.day} built for ${Object.keys(snap.people).join(", ")}`);
};

export const config = { schedule: "0 23 * * *" };
