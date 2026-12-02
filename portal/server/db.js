// SQLite storage using Node's built-in node:sqlite (no native dependencies).
// Household records are JSON documents keyed by (collection, id).
// Users and sessions have their own tables; every change is written to an audit trail.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export const COLLECTIONS = ["households", "tasks", "checkins", "logs", "reminders", "meals"];

export function openDb(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS docs (
      coll TEXT NOT NULL,
      id TEXT NOT NULL,
      household_id TEXT,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (coll, id)
    );
    CREATE INDEX IF NOT EXISTS docs_household ON docs (household_id);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      at TEXT NOT NULL,
      action TEXT NOT NULL,
      coll TEXT,
      record_id TEXT
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'amatya')),
      password_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);
    CREATE TABLE IF NOT EXISTS signups (
      id TEXT PRIMARY KEY,
      ref TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL CHECK (kind IN ('family', 'amatya')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
      email TEXT NOT NULL COLLATE NOCASE,
      data TEXT NOT NULL,
      password_hash TEXT,
      created_at TEXT NOT NULL,
      reviewed_at TEXT,
      reviewed_by TEXT,
      note TEXT,
      result_id TEXT
    );
    CREATE INDEX IF NOT EXISTS signups_status ON signups (status);
  `);
  // Older databases: audit rows gain the acting user.
  const auditCols = db.prepare("PRAGMA table_info(audit)").all().map((c) => c.name);
  if (!auditCols.includes("user_id")) db.exec("ALTER TABLE audit ADD COLUMN user_id TEXT");

  const q = {
    all: db.prepare("SELECT coll, household_id, data FROM docs"),
    get: db.prepare("SELECT data FROM docs WHERE coll = ? AND id = ?"),
    upsert: db.prepare(`INSERT INTO docs (coll, id, household_id, data, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (coll, id) DO UPDATE SET household_id = excluded.household_id, data = excluded.data, updated_at = excluded.updated_at`),
    del: db.prepare("DELETE FROM docs WHERE coll = ? AND id = ?"),
    delHousehold: db.prepare("DELETE FROM docs WHERE household_id = ? AND coll != 'households'"),
    clear: db.prepare("DELETE FROM docs"),
    count: db.prepare("SELECT COUNT(*) AS n FROM docs"),
    audit: db.prepare("INSERT INTO audit (at, action, coll, record_id, user_id) VALUES (?, ?, ?, ?, ?)"),

    userCount: db.prepare("SELECT COUNT(*) AS n FROM users"),
    adminCount: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1"),
    userByEmail: db.prepare("SELECT * FROM users WHERE email = ?"),
    userById: db.prepare("SELECT * FROM users WHERE id = ?"),
    users: db.prepare("SELECT * FROM users ORDER BY role, name"),
    insertUser: db.prepare("INSERT INTO users (id, email, name, role, password_hash, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"),
    updateUser: db.prepare("UPDATE users SET name = ?, role = ?, active = ?, password_hash = ? WHERE id = ?"),

    insertSession: db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"),
    session: db.prepare("SELECT * FROM sessions WHERE token_hash = ?"),
    touchSession: db.prepare("UPDATE sessions SET expires_at = ? WHERE token_hash = ?"),
    delSession: db.prepare("DELETE FROM sessions WHERE token_hash = ?"),
    delUserSessions: db.prepare("DELETE FROM sessions WHERE user_id = ?"),
    delUserSessionsExcept: db.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?"),
    purgeSessions: db.prepare("DELETE FROM sessions WHERE expires_at < ?"),

    insertSignup: db.prepare("INSERT INTO signups (id, ref, kind, status, email, data, password_hash, created_at) VALUES (?, ?, ?, 'pending', ?, ?, ?, ?)"),
    signups: db.prepare("SELECT * FROM signups ORDER BY created_at DESC"),
    signup: db.prepare("SELECT * FROM signups WHERE id = ?"),
    signupByRef: db.prepare("SELECT * FROM signups WHERE ref = ?"),
    pendingAmatyaSignup: db.prepare("SELECT id FROM signups WHERE kind = 'amatya' AND status = 'pending' AND email = ?"),
    reviewSignup: db.prepare("UPDATE signups SET status = ?, reviewed_at = ?, reviewed_by = ?, note = ?, result_id = ?, password_hash = NULL WHERE id = ?"),
    pendingCount: db.prepare("SELECT COUNT(*) AS n FROM signups WHERE status = 'pending'"),
  };
  const now = () => new Date().toISOString();
  const tx = (fn) => {
    db.exec("BEGIN");
    try { fn(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  const parseSignup = (r) => (r ? { ...r, data: JSON.parse(r.data) } : null);
  const hhOf = (coll, item) => (coll === "households" ? item.id : item.householdId ?? null);

  return {
    isEmpty: () => q.count.get().n === 0,

    /** All records, optionally limited to the given household ids. */
    getState(allowed /* Set<string> | null */) {
      const state = {};
      for (const c of COLLECTIONS) state[c] = [];
      for (const row of q.all.all()) {
        if (allowed && !allowed.has(row.household_id)) continue;
        state[row.coll]?.push(JSON.parse(row.data));
      }
      return state;
    },
    getDoc(coll, id) {
      const row = q.get.get(coll, id);
      return row ? JSON.parse(row.data) : null;
    },
    households() {
      return q.all.all().filter((r) => r.coll === "households").map((r) => JSON.parse(r.data));
    },
    upsert(coll, item, userId) {
      tx(() => {
        q.upsert.run(coll, item.id, hhOf(coll, item), JSON.stringify(item), now());
        q.audit.run(now(), "upsert", coll, item.id, userId);
      });
    },
    remove(coll, id, userId) {
      tx(() => {
        q.del.run(coll, id);
        if (coll === "households") q.delHousehold.run(id); // cascade
        q.audit.run(now(), "delete", coll, id, userId);
      });
    },
    replaceAll(state, action, userId) {
      tx(() => {
        q.clear.run();
        for (const c of COLLECTIONS)
          for (const item of state[c] ?? []) q.upsert.run(c, item.id, hhOf(c, item), JSON.stringify(item), now());
        q.audit.run(now(), action, null, null, userId);
      });
    },
    audit: (action, coll, id, userId) => q.audit.run(now(), action, coll, id, userId),

    // ---- users
    userCount: () => q.userCount.get().n,
    activeAdminCount: () => q.adminCount.get().n,
    userByEmail: (email) => q.userByEmail.get(email) ?? null,
    userById: (id) => q.userById.get(id) ?? null,
    listUsers: () => q.users.all(),
    createUser: (u) => q.insertUser.run(u.id, u.email, u.name, u.role, u.password_hash, now()),
    updateUser: (u) => q.updateUser.run(u.name, u.role, u.active ? 1 : 0, u.password_hash, u.id),

    // ---- sessions
    createSession: (tokenHash, userId, expiresAt) => q.insertSession.run(tokenHash, userId, expiresAt, now()),
    session: (tokenHash) => q.session.get(tokenHash) ?? null,
    touchSession: (tokenHash, expiresAt) => q.touchSession.run(expiresAt, tokenHash),
    deleteSession: (tokenHash) => q.delSession.run(tokenHash),
    deleteUserSessions: (userId, exceptHash) =>
      exceptHash ? q.delUserSessionsExcept.run(userId, exceptHash) : q.delUserSessions.run(userId),
    purgeSessions: () => q.purgeSessions.run(Date.now()),

    // ---- sign-ups (public requests reviewed by an admin)
    createSignup: (s) => q.insertSignup.run(s.id, s.ref, s.kind, s.email, JSON.stringify(s.data), s.password_hash ?? null, now()),
    listSignups: () => q.signups.all().map(parseSignup),
    signup: (id) => parseSignup(q.signup.get(id)),
    signupByRef: (ref) => parseSignup(q.signupByRef.get(ref)),
    hasPendingAmatyaSignup: (email) => !!q.pendingAmatyaSignup.get(email),
    /** Marks a sign-up approved/declined. The stored password hash is always cleared once reviewed. */
    reviewSignup: (id, status, userId, note, resultId) => q.reviewSignup.run(status, now(), userId, note ?? null, resultId ?? null, id),
    pendingSignupCount: () => q.pendingCount.get().n,
  };
}
