// Wakes up at a rest's alert time (a Durable Object alarm, one object per device) and runs
// sendRestAlert from rest-timer.mjs, which pushes only if that alert is still the latest.

import { DurableObject } from "cloudflare:workers";
import { sendRestAlert } from "../functions/rest-timer.mjs";

export class RestTimer extends DurableObject {
  async schedule(endpoint, id, at) {
    await this.ctx.storage.put("job", { endpoint, id });
    await this.ctx.storage.setAlarm(Math.max(at, Date.now()));
  }

  async alarm() {
    const job = await this.ctx.storage.get("job");
    await this.ctx.storage.delete("job");
    if (job) await sendRestAlert(job.endpoint, job.id);
  }
}
