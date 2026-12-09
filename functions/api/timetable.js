import Comcigan from "parse-comcigan";

const SCHOOL_NAME = "인하대학교사범대학부속고등학교";
const GRADE = 1;
const CLASS_NUM = 7;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const week = Number(url.searchParams.get("week") || 1);

  if (![1, 2].includes(week)) {
    return json({ ok: false, error: "week는 1 또는 2만 허용됩니다." }, 400);
  }

  try {
    const schools = await Comcigan.search("인하대학교사범대학부속고등학교");
    const school = schools.find((item) =>
      item.name === SCHOOL_NAME && /인천/.test(item.region)
    ) || schools.find((item) => item.name === SCHOOL_NAME);

    if (!school) {
      return json({
        ok: false,
        error: "컴시간 학교 검색 결과에서 인하대학교사범대학부속고등학교를 찾지 못했습니다.",
        searched: schools.map(({ name, region }) => ({ name, region }))
      }, 404);
    }

    const comcigan = new Comcigan(school.code);
    const result = await comcigan.timetable({
      grade: GRADE,
      classNum: CLASS_NUM,
      week
    });
    const info = await comcigan.schoolInfo();

    const days = result.timetable.map((day) => ({
      total: day.total,
      items: day.items.map((item) => ({
        subject: item.subject || "",
        teacher: item.teacher || "",
        classRoom: item.classRoom || "",
        changed: Boolean(item.original),
        original: item.original || null
      }))
    }));

    return json({
      ok: true,
      school: school.name,
      region: school.region,
      schoolCode: school.code,
      grade: GRADE,
      classNum: CLASS_NUM,
      week,
      changedAt: info.changedAt.toISOString(),
      times: result.times,
      days
    });
  } catch (error) {
    return json({
      ok: false,
      error: "컴시간 시간표를 가져오지 못했습니다.",
      detail: error instanceof Error ? error.message : String(error)
    }, 502);
  }
}