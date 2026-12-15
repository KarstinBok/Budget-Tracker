// The app's public address (SITE_URL in wrangler.jsonc), for links in notifications and
// the Claude connector's instructions.
import { env } from "cloudflare:workers";

export const SITE = String(env.SITE_URL ?? "").replace(/\/+$/, "");
