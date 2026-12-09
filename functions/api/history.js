function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "D1 데이터베이스 바인딩 DB가 필요합니다." }, 503);
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const requested = Number(url.searchParams.get("limit") || 100);
  if (!Number.isSafeInteger(requested) || requested < 1) return json({ok:false,error:"limit must be a positive integer"},400);
  const limit = Math.min(200, requested);
  let query = "SELECT id, week_start AS weekStart, class_date AS date, weekday, period, before_subject AS beforeSubject, before_teacher AS beforeTeacher, after_subject AS afterSubject, after_teacher AS afterTeacher, detected_at AS detectedAt FROM timetable_changes";
  const conditions = [], values = [];
  if (from) { conditions.push("class_date >= ?"); values.push(from); }
  if (to) { conditions.push("class_date <= ?"); values.push(to); }
  if (conditions.length) query += " WHERE " + conditions.join(" AND ");
  query += " ORDER BY detected_at DESC LIMIT ?";
  values.push(limit);
  const result = await env.DB.prepare(query).bind(...values).all();
  return json({ ok: true, changes: result.results || [] });
}
