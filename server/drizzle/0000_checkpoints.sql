CREATE TABLE checkpoints (
  owner TEXT NOT NULL PRIMARY KEY,
  revision TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(length(payload) <= 16384),
  updated_at INTEGER NOT NULL
) WITHOUT ROWID;
