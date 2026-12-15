// For slow work started by a webhook (Gemini, Claude, Fireflies). Workers have no
// "background functions": work can carry on for up to 30 s after the response is sent
// (waitUntil). So the request waits for the work for up to holdMs first and answers when it
// finishes or that time is up, which gives slow work about holdMs + 30 s in all.
export async function keepGoing(context, work, holdMs = 25_000) {
  const done = work.catch((err) => console.error("Background work failed:", err));
  context.waitUntil(done);
  let timer;
  await Promise.race([done, new Promise((r) => { timer = setTimeout(r, holdMs); })]);
  clearTimeout(timer);
}
