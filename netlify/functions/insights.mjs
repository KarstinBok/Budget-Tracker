// ✨ Daily insights API: GET /api/insights -> the current snapshot (see netlify/lib/insights.mjs).
// It changes once a day at 7 AM Singapore time; built here on the spot if the scheduled
// run (insights-daily.mjs) hasn't happened yet.

import { json, passcodeError } from "../lib/shared-doc.mjs";
import { currentInsights } from "../lib/insights.mjs";

export default async (req) => {
  const denied = passcodeError(req);
  if (denied) return denied;
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
  return json(await currentInsights());
};

export const config = { path: "/api/insights" };
