// GET /api/modules -> { modules: ["food", "workouts", …] }: what this installation includes.
// Open without the passcode: pages need it before anything else, and it holds no personal data.
import { json } from "../lib/shared-doc.mjs";
import { ownedModules } from "../lib/modules.mjs";

export default async () => json({ modules: ownedModules() });

export const config = { path: "/api/modules" };
