CREATE TABLE IF NOT EXISTS docs (col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (col, id));
CREATE INDEX IF NOT EXISTS docs_at ON docs(at);
CREATE TABLE IF NOT EXISTS audit (n INTEGER PRIMARY KEY AUTOINCREMENT, col TEXT NOT NULL, id TEXT NOT NULL, op TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, who TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS audit_id ON audit(col,id);
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, pw TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0, ro INTEGER NOT NULL DEFAULT 0, off INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0, lock INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, user TEXT NOT NULL, exp INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user);
-- A row means the user must choose a new password before using the app (set when an admin creates or resets the account).
CREATE TABLE IF NOT EXISTS pwreset (id TEXT PRIMARY KEY);
-- Document numbers: one counter per doc type and Buddhist-era year, and every number issued (functions/api/docno.js).
CREATE TABLE IF NOT EXISTS docseq (type TEXT NOT NULL, year INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (type, year));
CREATE TABLE IF NOT EXISTS docno (no TEXT PRIMARY KEY, type TEXT NOT NULL, ref TEXT NOT NULL, hash TEXT NOT NULL, at INTEGER NOT NULL, who TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS docno_ref ON docno(type, ref, hash);
CREATE TABLE IF NOT EXISTS tr (k TEXT PRIMARY KEY, out TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ai_usage (day TEXT PRIMARY KEY, neurons INTEGER NOT NULL DEFAULT 0, scans INTEGER NOT NULL DEFAULT 0, tr_calls INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
-- Browser contractor identities. Only the display profile and team live in docs/crew.
CREATE TABLE IF NOT EXISTS crew_accounts (login TEXT PRIMARY KEY, member TEXT UNIQUE NOT NULL, pw TEXT NOT NULL, must INTEGER NOT NULL DEFAULT 1, fails INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0, epoch INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS crew_sessions (h TEXT PRIMARY KEY, member TEXT NOT NULL, epoch INTEGER NOT NULL, exp INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS crew_sessions_member ON crew_sessions(member);
CREATE INDEX IF NOT EXISTS crew_sessions_exp ON crew_sessions(exp);
-- Explicit profile images only. Never attach them to room records or their audit.
CREATE TABLE IF NOT EXISTS profile_photos (owner TEXT PRIMARY KEY, photo TEXT NOT NULL);
-- Room history uses audit_id for the room itself and this index for linked entries.
-- A contractor save looks up the notes and fixes of one room; without this it read every note there is.
CREATE INDEX IF NOT EXISTS docs_issue_k ON docs(json_extract(data,'$.k')) WHERE col='issues';
CREATE INDEX IF NOT EXISTS audit_room_key ON audit(json_extract(data,'$.k'));
