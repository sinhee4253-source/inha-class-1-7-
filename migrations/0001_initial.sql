CREATE TABLE IF NOT EXISTS timetable_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week_start TEXT NOT NULL,
  payload TEXT NOT NULL,
  source_changed_at TEXT,
  collected_at TEXT NOT NULL,
  UNIQUE(week_start)
);
CREATE TABLE IF NOT EXISTS timetable_changes (
  id TEXT PRIMARY KEY,
  week_start TEXT NOT NULL,
  class_date TEXT NOT NULL,
  weekday INTEGER NOT NULL,
  period INTEGER NOT NULL,
  before_subject TEXT,
  before_teacher TEXT,
  after_subject TEXT,
  after_teacher TEXT,
  detected_at TEXT NOT NULL,
  source_changed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_changes_date ON timetable_changes(class_date);
CREATE INDEX IF NOT EXISTS idx_changes_detected ON timetable_changes(detected_at);
CREATE TABLE IF NOT EXISTS collection_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week_start TEXT NOT NULL,
  status TEXT NOT NULL,
  message TEXT,
  collected_at TEXT NOT NULL
);
