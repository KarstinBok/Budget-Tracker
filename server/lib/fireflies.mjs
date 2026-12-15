// Fireflies → trip journal. Each recording is fetched from the Fireflies API, checked,
// and written into the journal as an entry with its lessons sorted by Claude.
//
// A recording only becomes an entry if it was made during the trip (the dates in the
// budget tracker's settings) AND Claude judges it to be a note about the trip. Anything
// else (work calls, private conversations) is skipped: only its id is remembered so it
// isn't checked again, and nothing from it is stored.
//
// Needs FIREFLIES_API_KEY (Fireflies → Settings → Developer settings) and ANTHROPIC_API_KEY.

import { createHmac, timingSafeEqual } from "node:crypto";
import { draftEntry } from "./claude.mjs";
import { liveStore, updateDoc } from "./shared-doc.mjs";
import {
  JOURNAL_KEY, TAGS, defaultDoc, importRecordingOp, markSeen, normalize, seenRecording,
} from "../functions/journal.mjs";

const API = "https://api.fireflies.ai/graphql";
const TRIP_TZ = "Asia/Tokyo"; // recordings are dated in Japan time
const TRIP_KEY = "trip-v1";

export const firefliesConfigured = () => Boolean(process.env.FIREFLIES_API_KEY);

async function gql(query, variables) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.FIREFLIES_API_KEY}` },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(30_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.errors?.length) {
    throw new Error(`Fireflies API: ${data.errors?.[0]?.message ?? res.status}`);
  }
  return data.data;
}

const tokyoDate = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: TRIP_TZ }).format(new Date(ms));

function mmss(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// One recording, with its transcript as "[mm:ss] Speaker: text" lines.
export async function getRecording(id) {
  const { transcript: t } = await gql(
    `query Transcript($id: String!) {
      transcript(id: $id) { id title date transcript_url sentences { speaker_name text start_time } }
    }`,
    { id },
  );
  if (!t) return null;
  const text = (t.sentences ?? [])
    .map((s) => `[${mmss(s.start_time)}] ${s.speaker_name ? `${s.speaker_name}: ` : ""}${s.text}`)
    .join("\n");
  return {
    id: t.id,
    title: t.title ?? "",
    date: tokyoDate(Number(t.date) || Date.now()),
    url: t.transcript_url || `https://app.fireflies.ai/view/${t.id}`,
    text,
  };
}

// Ids of the recordings you made between two dates (inclusive, YYYY-MM-DD).
export async function listRecordings(start, end) {
  const ids = [];
  const toDate = new Date(Date.parse(`${end}T00:00:00+09:00`) + 86_400_000).toISOString();
  for (let skip = 0; skip < 500; skip += 50) {
    const { transcripts } = await gql(
      `query Recent($from: DateTime, $to: DateTime, $skip: Int) {
        transcripts(fromDate: $from, toDate: $to, mine: true, limit: 50, skip: $skip) { id }
      }`,
      { from: new Date(`${start}T00:00:00+09:00`).toISOString(), to: toDate, skip },
    );
    ids.push(...(transcripts ?? []).map((t) => t.id));
    if (!transcripts || transcripts.length < 50) break;
  }
  return ids;
}

async function tripDates() {
  const trip = (await liveStore().get(TRIP_KEY, { type: "json" }))?.trip;
  return trip?.start && trip?.end ? { start: trip.start, end: trip.end } : null;
}

const saveJournal = (mutate) => updateDoc({ key: JOURNAL_KEY, defaultDoc, normalize, by: "Fireflies", mutate });

// Imports one recording. Returns what happened: "imported", "already", "not-travel",
// "outside-trip" or "empty".
export async function importRecording(id) {
  const journal = normalize((await liveStore().get(JOURNAL_KEY, { type: "json" })) ?? defaultDoc());
  if (seenRecording(journal, id)) return "already";

  const rec = await getRecording(id);
  if (!rec || !rec.text.trim()) return "empty"; // not transcribed yet; try again later

  const trip = await tripDates();
  if (trip && (rec.date < trip.start || rec.date > trip.end)) return "outside-trip";

  const draft = await draftEntry({ text: rec.text, fileName: rec.title, date: rec.date, tags: TAGS, travelCheck: true });
  if (!draft.isTravelNote) {
    await saveJournal((doc) => { markSeen(doc, id); return null; });
    return "not-travel";
  }

  const entry = { date: rec.date, tag: draft.tag, title: draft.title || rec.title || "Voice note", text: draft.text, lessons: draft.lessons };
  let added = false;
  await saveJournal((doc) => {
    const msg = importRecordingOp(doc, { id, url: rec.url, entry });
    added = Boolean(msg);
    return msg;
  });
  return added ? "imported" : "already";
}

// ---------------------------------------------------------------- import queue
//
// Fetching a recording and asking Claude can take longer than Fireflies waits for an
// answer, and a webhook can arrive before the transcript is ready. So recordings to import
// go on a pending list: the webhook and "Check Fireflies" add to it and start on it straight
// away (after answering), and the Worker's cron works through anything left every 10
// minutes, retrying ones that weren't transcribed yet.

const PENDING_KEY = "fireflies-pending";
const RETRY_MS = [60_000, 3 * 60_000, 10 * 60_000, 30 * 60_000, 2 * 3600_000]; // then give up

async function changePending(change) {
  const store = liveStore();
  for (let attempt = 0; attempt < 8; attempt++) {
    const cur = await store.getWithMetadata(PENDING_KEY, { type: "json" });
    const value = cur?.data ?? { ids: {} };
    change(value.ids);
    const res = await store.setJSON(PENDING_KEY, value, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (res.modified) return;
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
  }
  throw new Error("The Fireflies import list stayed busy");
}

export async function queueImport(ids) {
  await changePending((pending) => {
    for (const id of ids) pending[id] ??= { tries: 0, next: 0 };
  });
}

// Every recording made during the trip that isn't in the journal yet goes on the list.
export async function queueTripRecordings() {
  const trip = await tripDates();
  if (!trip) return 0;
  const journal = normalize((await liveStore().get(JOURNAL_KEY, { type: "json" })) ?? defaultDoc());
  const ids = (await listRecordings(trip.start, trip.end)).filter((id) => !seenRecording(journal, id));
  if (ids.length) await queueImport(ids);
  return ids.length;
}

// Imports the recordings that are due, until timeLimit ms have passed. Returns what
// happened to each.
export async function processPending({ timeLimit = 25_000 } = {}) {
  const started = Date.now();
  const due = Object.entries((await liveStore().get(PENDING_KEY, { type: "json" }))?.ids ?? {})
    .filter(([, p]) => p.next <= Date.now()).map(([id]) => id);
  const results = {};
  for (const id of due) {
    if (Date.now() - started > timeLimit) break;
    let result;
    try {
      result = await importRecording(id);
    } catch (err) {
      console.error("Fireflies import failed for", id, err);
      result = "error";
    }
    results[id] = result;
    await changePending((pending) => {
      const p = pending[id];
      if (!p) return;
      if (result !== "empty" && result !== "error") delete pending[id];
      else if (p.tries >= RETRY_MS.length) delete pending[id];
      else { p.next = Date.now() + RETRY_MS[p.tries]; p.tries += 1; }
    });
  }
  if (Object.keys(results).length) console.log("Fireflies import", results);
  return results;
}

// ---------------------------------------------------------------- request checks

export function sameSecret(a, b) {
  const x = Buffer.from(String(a ?? ""));
  const y = Buffer.from(String(b ?? ""));
  return x.length === y.length && timingSafeEqual(x, y);
}

// Fireflies signs webhooks as X-Hub-Signature: sha256=<hex HMAC-SHA256 of the raw body>.
export function validWebhookSignature(rawBody, header) {
  const secret = process.env.FIREFLIES_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  return sameSecret(expected, header);
}
