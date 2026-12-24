CREATE TABLE IF NOT EXISTS attempts (
  exam TEXT NOT NULL,
  device TEXT NOT NULL,
  nickname TEXT NOT NULL,
  answers TEXT NOT NULL,
  submitted_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s','now') AS INTEGER)),
  score INTEGER CHECK(score BETWEEN 0 AND 100),
  feedback TEXT,
  lease TEXT,
  lease_until INTEGER,
  PRIMARY KEY (exam, device)
);
CREATE INDEX IF NOT EXISTS pending ON attempts(score, submitted_at);
CREATE INDEX IF NOT EXISTS rankings ON attempts(exam, score DESC, submitted_at);
