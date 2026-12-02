// Demo logins for showing the portal, shared by the Settings button (API) and `npm run demo-accounts`.
//   • Demo Admin  — sees every household, Sign-ups, Team and Settings
//   • Demo Amatya — sees only the demo households assigned to them
// Passwords are freshly generated every time; running it again resets them.
import crypto from "node:crypto";
import { hashPassword, newId } from "./auth.js";

// Readable but strong: e.g. "lotus-K7m2-diya-Qx9p"
const WORDS = ["lotus", "diya", "mango", "monsoon", "peacock", "saffron", "banyan", "chai", "jasmine", "kolam", "tabla", "neem"];
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; // no look-alikes (0/O, 1/l/I) or symbols
const chunk = () => Array.from({ length: 4 }, () => CHARS[crypto.randomInt(CHARS.length)]).join("");
const pick = () => WORDS[crypto.randomInt(WORDS.length)];
const makePassword = () => `${pick()}-${chunk()}-${pick()}-${chunk()}`;

export const DEMO_ACCOUNTS = [
  { key: "admin", name: "Demo Admin", email: "demo-admin@amatya.demo", role: "admin" },
  { key: "amatya", name: "Demo Amatya", email: "demo-amatya@amatya.demo", role: "amatya" },
];
const ASSIGN_TO_AMATYA = ["h1", "h2"]; // Iyer family, Mehta family (Ananya Rao stays unassigned)

/**
 * Creates the demo accounts, or resets their passwords if they exist.
 * `keepSessionOf`: a user id whose sessions stay signed in (the admin clicking the button).
 */
export async function createDemoAccounts(db, { byUserId = null, keepSessionOf = null } = {}) {
  const accounts = [];
  for (const a of DEMO_ACCOUNTS) {
    const password = makePassword();
    const password_hash = await hashPassword(password);
    const existing = db.userByEmail(a.email);
    let id;
    if (existing) {
      id = existing.id;
      db.updateUser({ ...existing, name: a.name, role: a.role, active: 1, password_hash });
      if (id !== keepSessionOf) db.deleteUserSessions(id);
    } else {
      id = newId();
      db.createUser({ id, email: a.email, name: a.name, role: a.role, password_hash });
    }
    db.audit("demo-account", "users", id, byUserId);
    accounts.push({ id, key: a.key, name: a.name, email: a.email, role: a.role, password, status: existing ? "password reset" : "created" });
  }

  // Give the demo Amatya two of the demo families (if they exist).
  const amatyaId = accounts.find((c) => c.key === "amatya").id;
  const assigned = [];
  for (const hid of ASSIGN_TO_AMATYA) {
    const h = db.getDoc("households", hid);
    if (!h) continue;
    const assignedTo = [...new Set([...(h.assignedTo ?? []), amatyaId])];
    db.upsert("households", { ...h, assignedTo }, byUserId);
    assigned.push(h.name);
  }
  return { accounts, assigned };
}
