// "Check Fireflies" button on the journal page: POST /api/fireflies-sync
// Puts on the import list of every recording made during the trip that isn't in the
// journal yet. New entries then appear on everyone's page through the usual live sync.
// Catches anything the webhook missed, and recordings made before it was set up.

import { firefliesConfigured, processPending, queueTripRecordings } from "../lib/fireflies.mjs";
import { json, passcodeError } from "../lib/shared-doc.mjs";

export default async (req, context) => {
  const denied = passcodeError(req);
  if (denied) return denied;
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!firefliesConfigured()) {
    return json({ error: "Fireflies isn't connected yet: add FIREFLIES_API_KEY as a secret on the Cloudflare Worker (see README)." }, 503);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return json({ error: "Add ANTHROPIC_API_KEY as a Worker secret too, so recordings can be sorted." }, 503);
  }
  try {
    const queued = await queueTripRecordings();
    context.waitUntil(processPending());
    return json({ started: true, queued }, 202);
  } catch (err) {
    return json({ error: err.message }, 502);
  }
};

export const config = { module: "travel", path: "/api/fireflies-sync" };
