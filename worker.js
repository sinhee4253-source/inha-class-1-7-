import { collectTimetable, mondayISO, persistCollection } from "./functions/_lib/comcigan.js";

async function runCollection(env, weekOffset = 0) {
  const seoulToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const start = new Date(seoulToday + "T12:00:00Z");
  start.setUTCDate(start.getUTCDate() + weekOffset * 7);
  const weekStart = mondayISO(start);
  try {
    const timetable = await collectTimetable(weekOffset + 1);
    const result = await persistCollection(env.DB, weekStart, timetable);
    console.log(JSON.stringify({ status: "success", weekStart, changes: result.changes.length, collectedAt: result.collectedAt }));
    return { ok: true, weekStart, ...result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await env.DB.prepare("INSERT INTO collection_runs (week_start, status, message, collected_at) VALUES (?, 'error', ?, ?)")
      .bind(weekStart, message.slice(0, 1000), new Date().toISOString()).run();
    console.error("Comcigan collection failed:", message);
    return { ok: false, weekStart, error: message };
  }
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      await runCollection(env, 0);
      await runCollection(env, 1);
    })());
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      try {
        await env.DB.prepare("SELECT 1").first();
        return Response.json({ ok: true, service: "inha-class-1-7-collector", database: "connected" });
      } catch (error) {
        return Response.json({ ok: false, database: "error", detail: String(error?.message || error) }, { status: 503 });
      }
    }
    return new Response("Not found", { status: 404 });
  }
};
