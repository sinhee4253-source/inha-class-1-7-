import { collectTimetable, mondayISO, persistCollection } from "./functions/_lib/comcigan.js";

async function runCollection(env, weekOffset = 0) {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() + weekOffset * 7);
  const weekStart = mondayISO(start);
  try {
    const timetable = await collectTimetable(weekOffset + 1);
    const result = await persistCollection(env.DB, weekStart, timetable);
    console.log(JSON.stringify({
      status: "success",
      weekStart,
      changes: result.changes.length,
      collectedAt: result.collectedAt
    }));
    return { ok: true, weekStart, ...result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await env.DB.prepare(
      "INSERT INTO collection_runs (week_start, status, message, collected_at) VALUES (?, 'error', ?, ?)"
    ).bind(weekStart, message.slice(0, 1000), new Date().toISOString()).run();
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
    if (url.pathname === "/health") {
      return Response.json({ ok: true, service: "inha-class-1-7-collector" });
    }
    if (url.pathname === "/run" && request.method === "POST") {
      const results = await Promise.all([
        runCollection(env, 0),
        runCollection(env, 1)
      ]);
      return Response.json({ ok: results.every(x => x.ok), results });
    }
    return new Response("Not found", { status: 404 });
  }
};
