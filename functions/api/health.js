export async function onRequestGet({ env }) {
  if (!env.DB) return Response.json({ ok: false, database: "not_bound" }, { status: 503 });
  const [snapshot, run] = await Promise.all([
    env.DB.prepare("SELECT collected_at FROM timetable_snapshots ORDER BY collected_at DESC LIMIT 1").first(),
    env.DB.prepare("SELECT status, message, collected_at FROM collection_runs ORDER BY id DESC LIMIT 1").first()
  ]);
  return Response.json({
    ok: true,
    database: "connected",
    lastSuccessfulCollection: snapshot?.collected_at || null,
    lastRun: run || null
  }, { headers: { "cache-control": "no-store" } });
}
