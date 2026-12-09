import Comcigan from "parse-comcigan";

const SCHOOL_NAME = "인하대학교사범대학부속고등학교";
const GRADE = 1;
const CLASS_NUM = 7;

export function mondayISO(date = new Date()) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function weekDates(weekStart) {
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(weekStart + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

export async function collectTimetable(week = 1) {
  const schools = await Comcigan.search(SCHOOL_NAME);
  const school = schools.find((x) => x.name === SCHOOL_NAME && /인천/.test(x.region))
    || schools.find((x) => x.name === SCHOOL_NAME);
  if (!school) throw new Error("컴시간 학교 검색에서 인하부고를 찾지 못했습니다.");

  const client = new Comcigan(school.code);
  const [result, info] = await Promise.all([
    client.timetable({ grade: GRADE, classNum: CLASS_NUM, week }),
    client.schoolInfo()
  ]);

  const days = result.timetable.map((day) => ({
    total: day.total,
    items: day.items.map((item) => ({
      subject: item.subject || "",
      teacher: item.teacher || "",
      classRoom: item.classRoom || "",
      changed: Boolean(item.original),
      original: item.original ? {
        subject: item.original.subject || "",
        teacher: item.original.teacher || "",
        classRoom: item.original.classRoom || ""
      } : null
    }))
  }));

  return {
    ok: true,
    school: school.name,
    region: school.region,
    schoolCode: school.code,
    grade: GRADE,
    classNum: CLASS_NUM,
    week,
    changedAt: info.changedAt?.toISOString?.() || null,
    times: result.times || [],
    days
  };
}

export function compareTimetables(previous, current, weekStart, detectedAt = new Date()) {
  if (!previous?.days || !current?.days) return [];
  const dates = weekDates(weekStart);
  const changes = [];
  for (let day = 0; day < 5; day++) {
    const before = previous.days[day]?.items || [];
    const after = current.days[day]?.items || [];
    for (let period = 0; period < Math.max(before.length, after.length); period++) {
      const a = before[period] || {};
      const b = after[period] || {};
      if ((a.subject || "") === (b.subject || "") &&
          (a.teacher || "") === (b.teacher || "") &&
          (a.classRoom || "") === (b.classRoom || "")) continue;
      changes.push({
        id: [weekStart, day, period + 1, detectedAt.getTime()].join("-"),
        weekStart,
        classDate: dates[day],
        weekday: day,
        period: period + 1,
        beforeSubject: a.subject || "",
        beforeTeacher: a.teacher || "",
        afterSubject: b.subject || "",
        afterTeacher: b.teacher || "",
        detectedAt: detectedAt.toISOString(),
        sourceChangedAt: current.changedAt || null
      });
    }
  }
  return changes;
}

export async function persistCollection(db, weekStart, current) {
  const now = new Date();
  const previousRow = await db.prepare(
    "SELECT payload FROM timetable_snapshots WHERE week_start = ?"
  ).bind(weekStart).first();
  const previous = previousRow ? JSON.parse(previousRow.payload) : null;
  const changes = compareTimetables(previous, current, weekStart, now);

  await db.prepare(
    "INSERT INTO timetable_snapshots (week_start, payload, source_changed_at, collected_at) VALUES (?, ?, ?, ?) ON CONFLICT(week_start) DO UPDATE SET payload=excluded.payload, source_changed_at=excluded.source_changed_at, collected_at=excluded.collected_at"
  ).bind(weekStart, JSON.stringify(current), current.changedAt, now.toISOString()).run();

  for (const c of changes) {
    await db.prepare(
      "INSERT OR IGNORE INTO timetable_changes (id, week_start, class_date, weekday, period, before_subject, before_teacher, after_subject, after_teacher, detected_at, source_changed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(c.id, c.weekStart, c.classDate, c.weekday, c.period, c.beforeSubject, c.beforeTeacher, c.afterSubject, c.afterTeacher, c.detectedAt, c.sourceChangedAt).run();
  }

  await db.prepare(
    "INSERT INTO collection_runs (week_start, status, message, collected_at) VALUES (?, 'success', ?, ?)"
  ).bind(weekStart, changes.length ? changes.length + "건 변경 감지" : "변경 없음", now.toISOString()).run();

  await db.prepare(
    "DELETE FROM timetable_changes WHERE detected_at < ?"
  ).bind(new Date(now.getTime() - 14 * 86400000).toISOString()).run();

  await db.prepare(
    "DELETE FROM collection_runs WHERE collected_at < ?"
  ).bind(new Date(now.getTime() - 30 * 86400000).toISOString()).run();

  return { changes, previousExists: Boolean(previous), collectedAt: now.toISOString() };
}
