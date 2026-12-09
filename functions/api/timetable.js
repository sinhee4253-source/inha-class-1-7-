import { collectTimetable, mondayISO, persistCollection } from "../_lib/comcigan.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function weekStartFor(offset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + (offset - 1) * 7);
  return mondayISO(d);
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const week = Number(url.searchParams.get("week") || 1);
  if (![1, 2].includes(week)) return json({ ok: false, error: "week는 1 또는 2만 허용됩니다." }, 400);

  const weekStart = weekStartFor(week);
  try {
    if (!env.DB) {
      return json({ ok: false, error: "D1 데이터베이스가 연결되지 않았습니다. Cloudflare Pages의 DB 바인딩을 설정해야 합니다." }, 503);
    }

    const row = await env.DB.prepare(
      "SELECT payload, collected_at FROM timetable_snapshots WHERE week_start = ?"
    ).bind(weekStart).first();

    const stale = !row || Date.now() - new Date(row.collected_at).getTime() > 5 * 60 * 1000;
    if (stale) {
      const fresh = await collectTimetable(week);
      await persistCollection(env.DB, weekStart, fresh);
    }

    const latest = await env.DB.prepare(
      "SELECT payload, collected_at FROM timetable_snapshots WHERE week_start = ?"
    ).bind(weekStart).first();

    if (!latest) return json({ ok: false, error: "시간표 스냅샷이 아직 없습니다." }, 502);
    const timetable = JSON.parse(latest.payload);
    return json({ ...timetable, collectedAt: latest.collected_at });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const fallback = await env.DB.prepare(
      "SELECT payload, collected_at FROM timetable_snapshots WHERE week_start = ?"
    ).bind(weekStart).first().catch(() => null);
    if (fallback) {
      return json({
        ...JSON.parse(fallback.payload),
        collectedAt: fallback.collected_at,
        stale: true,
        warning: "최신 수집에 실패해 마지막 정상 데이터를 반환합니다.",
        collectionError: message
      });
    }
    return json({ ok: false, error: "컴시간 시간표를 가져오지 못했습니다.", detail: message }, 502);
  }
}
