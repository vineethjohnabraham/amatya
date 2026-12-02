// AMATYA Portal — Node.js server.
//   npm run dev    → API + React app with hot reload (Vite middleware)
//   npm start      → builds the app, then serves it from Node in production mode
import crypto from "node:crypto";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COLLECTIONS, openDb } from "./db.js";
import { createDemoAccounts } from "./demo.js";
import { findSensitive } from "./guard.js";
import { seedState } from "./seed.js";
import { signupAdminRoutes, signupPublicRoutes } from "./signups.js";
import {
  COOKIE, SESSION_TTL_MS, createLoginLimiter, hashPassword, hashToken, newId, newToken, publicUser, readCookie,
  sessionCookie, validateEmail, validatePassword, verifyAgainstDummy, verifyPassword,
} from "./auth.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROD = process.argv.includes("--prod") || process.env.NODE_ENV === "production";
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1"; // local-only by default: household data is private
const DB_FILE = process.env.AMATYA_DB || path.join(ROOT, "data", "amatya.db");

// Production (e.g. cPanel): first-time admin setup needs this secret code, so a stranger
// who opens the site first can't claim the admin account. Locally no code is needed.
const SETUP_TOKEN = process.env.SETUP_TOKEN || "";
const SETUP_NEEDS_CODE = PROD;

const db = openDb(DB_FILE);
// Demo households load automatically on a new local database. In production only if SEED_DEMO=1.
if (db.isEmpty() && (!PROD || process.env.SEED_DEMO === "1")) {
  db.replaceAll(seedState(), "seed", null);
  console.log("Loaded demo households into a new database.");
}
db.purgeSessions();
setInterval(() => db.purgeSessions(), 60 * 60 * 1000).unref();

// Optional sub-folder, e.g. BASE_PATH=/amatya for https://rydelabs.xyz/amatya/.
// cPanel/Passenger also provides PASSENGER_BASE_URI. Requests work with or without the prefix.
const BASE_PATH = (process.env.BASE_PATH || process.env.PASSENGER_BASE_URI || "").replace(/\/+$/, "").replace(/^(?!\/)(.)/, "/$1");

const app = express();
app.disable("x-powered-by");
if (BASE_PATH) {
  app.use((req, res, next) => {
    const [pathname, query = ""] = req.url.split("?");
    // …/amatya → …/amatya/ so the page's relative links resolve inside the folder
    if (pathname === BASE_PATH) return res.redirect(301, BASE_PATH + "/" + (query ? "?" + query : ""));
    if (pathname.startsWith(BASE_PATH + "/")) req.url = req.url.slice(BASE_PATH.length);
    next();
  });
}
// Behind cPanel/Passenger or another proxy, set TRUST_PROXY=1 so visitor IPs (used for rate limits)
// and HTTPS detection (used for secure cookies) come from the proxy's headers.
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});
app.use(express.json({ limit: "5mb" }));

const api = express.Router();
const limiter = createLoginLimiter();
const fail = (res, status, error) => res.status(status).json({ error });
const isSecure = (req) => req.secure || process.env.COOKIE_SECURE === "1";

// ---------------------------------------------------------------- request guards
// CSRF defence: state-changing requests must carry a custom header, which a
// cross-site page cannot send without a CORS preflight (and we allow none).
api.use((req, res, next) => {
  if (req.method === "GET" || req.method === "HEAD") return next();
  if (req.get("X-Amatya") !== "1") return fail(res, 403, "Missing request header");
  next();
});

// Load the signed-in user from the session cookie; extend the session while in use.
api.use((req, res, next) => {
  const token = readCookie(req, COOKIE);
  if (!token) return next();
  const th = hashToken(token);
  const s = db.session(th);
  if (!s || s.expires_at < Date.now()) { if (s) db.deleteSession(th); return next(); }
  const user = db.userById(s.user_id);
  if (!user || !user.active) { db.deleteSession(th); return next(); }
  if (s.expires_at - Date.now() < SESSION_TTL_MS / 2) {
    db.touchSession(th, Date.now() + SESSION_TTL_MS);
    res.setHeader("Set-Cookie", sessionCookie(token, { secure: isSecure(req), maxAgeMs: SESSION_TTL_MS }));
  }
  req.user = user;
  req.sessionHash = th;
  next();
});

const requireAuth = (req, res, next) => (req.user ? next() : fail(res, 401, "Please sign in"));
const requireAdmin = (req, res, next) => (req.user?.role === "admin" ? next() : fail(res, 403, "Only an admin can do that"));

function startSession(req, res, user) {
  const token = newToken();
  db.createSession(hashToken(token), user.id, Date.now() + SESSION_TTL_MS);
  res.setHeader("Set-Cookie", sessionCookie(token, { secure: isSecure(req), maxAgeMs: SESSION_TTL_MS }));
}

// ---------------------------------------------------------------- access rules
const isAssigned = (household, user) => Array.isArray(household?.assignedTo) && household.assignedTo.includes(user.id);
function allowedHouseholds(user) {
  if (user.role === "admin") return null; // everything
  return new Set(db.households().filter((h) => isAssigned(h, user)).map((h) => h.id));
}
function canAccessHousehold(user, householdId) {
  const h = householdId && db.getDoc("households", householdId);
  if (!h) return false;
  return user.role === "admin" || isAssigned(h, user);
}
const sensitive = (value, res) => {
  const reason = findSensitive(value);
  if (!reason) return false;
  fail(res, 422, `Not saved: this ${reason}. Amatyas never record OTPs, PINs, passwords or card numbers.`);
  return true;
};

// ---------------------------------------------------------------- auth routes
api.get("/health", (_req, res) => res.json({ ok: true }));

api.get("/auth/status", (req, res) =>
  res.json({ needsSetup: db.userCount() === 0, setupNeedsCode: SETUP_NEEDS_CODE, user: req.user ? publicUser(req.user) : null }));

api.post("/auth/setup", async (req, res) => {
  if (db.userCount() > 0) return fail(res, 409, "Setup is already complete. Please sign in.");
  if (limiter.blocked(req.ip, "setup")) return fail(res, 429, "Too many attempts. Please wait 15 minutes.");
  if (SETUP_NEEDS_CODE) {
    if (!SETUP_TOKEN) return fail(res, 403, "Setup is locked. Add a SETUP_TOKEN environment variable in your hosting panel, restart the app, then enter it here.");
    const given = Buffer.from(String(req.body?.setupCode ?? ""));
    const want = Buffer.from(SETUP_TOKEN);
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
      limiter.fail(req.ip, "setup");
      return fail(res, 403, "That setup code isn't right.");
    }
  }
  const { name, email, password } = req.body ?? {};
  if (!String(name ?? "").trim()) return fail(res, 400, "Please enter your name.");
  if (!validateEmail(email)) return fail(res, 400, "Please enter a valid email address.");
  const pwErr = validatePassword(password);
  if (pwErr) return fail(res, 400, pwErr);
  const user = { id: newId(), email: email.trim(), name: String(name).trim().slice(0, 80), role: "admin", password_hash: await hashPassword(password) };
  db.createUser(user);
  db.audit("setup", "users", user.id, user.id);
  startSession(req, res, db.userById(user.id));
  res.status(201).json({ user: publicUser(db.userById(user.id)) });
});

api.post("/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") return fail(res, 400, "Enter your email and password.");
  if (limiter.blocked(req.ip, email)) return fail(res, 429, "Too many attempts. Please wait 15 minutes and try again.");
  const user = db.userByEmail(email.trim());
  const ok = user ? await verifyPassword(password, user.password_hash) : (await verifyAgainstDummy(password), false);
  if (!ok || !user.active) {
    limiter.fail(req.ip, email);
    return fail(res, 401, "Email or password is incorrect.");
  }
  limiter.clear(req.ip, email);
  startSession(req, res, user);
  db.audit("login", "users", user.id, user.id);
  res.json({ user: publicUser(user) });
});

api.post("/auth/logout", (req, res) => {
  if (req.sessionHash) db.deleteSession(req.sessionHash);
  res.setHeader("Set-Cookie", sessionCookie("", { secure: isSecure(req), maxAgeMs: 0 }));
  res.status(204).end();
});

signupPublicRoutes(api, { db, fail });

api.use(requireAuth);

api.patch("/auth/me", (req, res) => {
  const name = String(req.body?.name ?? "").trim().slice(0, 80);
  if (!name) return fail(res, 400, "Name can't be empty.");
  db.updateUser({ ...req.user, name });
  res.json({ user: publicUser(db.userById(req.user.id)) });
});

api.post("/auth/password", async (req, res) => {
  const { current, next } = req.body ?? {};
  if (!(await verifyPassword(String(current ?? ""), req.user.password_hash))) return fail(res, 400, "Current password is incorrect.");
  const pwErr = validatePassword(next);
  if (pwErr) return fail(res, 400, pwErr);
  db.updateUser({ ...req.user, password_hash: await hashPassword(next) });
  db.deleteUserSessions(req.user.id, req.sessionHash); // sign out everywhere else
  db.audit("password", "users", req.user.id, req.user.id);
  res.status(204).end();
});

// ---------------------------------------------------------------- household data
api.get("/state", (req, res) => res.json(db.getState(allowedHouseholds(req.user))));

const checkColl = (req, res, next) =>
  COLLECTIONS.includes(req.params.coll) ? next() : fail(res, 404, `Unknown collection "${req.params.coll}"`);

api.put("/:coll/:id", checkColl, (req, res) => {
  const { coll, id } = req.params;
  const user = req.user;
  const item = req.body;
  if (!item || typeof item !== "object" || Array.isArray(item) || item.id !== id) return fail(res, 400, "Body must be a record whose id matches the URL");

  if (coll === "households") {
    const existing = db.getDoc("households", id);
    if (user.role === "admin") {
      const amatyaIds = new Set(db.listUsers().filter((u) => u.role === "amatya").map((u) => u.id));
      item.assignedTo = Array.isArray(item.assignedTo)
        ? [...new Set(item.assignedTo.filter((x) => amatyaIds.has(x)))]
        : existing?.assignedTo ?? [];
    } else {
      if (existing && !isAssigned(existing, user)) return fail(res, 403, "This household isn't assigned to you");
      item.assignedTo = existing ? existing.assignedTo ?? [] : [user.id]; // Amatyas can't change assignments
    }
  } else {
    if (!item.householdId) return fail(res, 400, "Record needs a householdId");
    if (!canAccessHousehold(user, item.householdId)) return fail(res, 403, "This household isn't assigned to you");
    const existing = db.getDoc(coll, id);
    if (existing && existing.householdId !== item.householdId && !canAccessHousehold(user, existing.householdId))
      return fail(res, 403, "This record belongs to a household that isn't assigned to you");
  }
  if (sensitive(item, res)) return;
  db.upsert(coll, item, user.id);
  res.json(item);
});

api.delete("/:coll/:id", checkColl, (req, res) => {
  const { coll, id } = req.params;
  if (coll === "households") {
    if (req.user.role !== "admin") return fail(res, 403, "Only an admin can remove a household");
  } else {
    const existing = db.getDoc(coll, id);
    if (!existing) return res.status(204).end();
    if (!canAccessHousehold(req.user, existing.householdId)) return fail(res, 403, "This household isn't assigned to you");
  }
  db.remove(coll, id, req.user.id);
  res.status(204).end();
});

api.get("/export", requireAdmin, (req, res) => {
  const day = new Date().toISOString().slice(0, 10);
  db.audit("export", null, null, req.user.id);
  res.setHeader("Content-Disposition", `attachment; filename="amatya-backup-${day}.json"`);
  res.json(db.getState(null));
});

api.post("/import", requireAdmin, (req, res) => {
  const s = req.body;
  if (!s || !Array.isArray(s.households) || !Array.isArray(s.tasks)) return fail(res, 400, "Not an AMATYA backup file");
  if (sensitive(s, res)) return;
  db.replaceAll(s, "import", req.user.id);
  res.json(db.getState(null));
});

api.post("/reset", requireAdmin, (req, res) => {
  db.replaceAll(seedState(), "reset", req.user.id);
  res.json(db.getState(null));
});

// Admin: create the demo logins (or reset their passwords). The passwords are returned once and never stored.
api.post("/demo-accounts", requireAdmin, async (req, res) => {
  const { accounts, assigned } = await createDemoAccounts(db, { byUserId: req.user.id, keepSessionOf: req.user.id });
  res.setHeader("Cache-Control", "no-store");
  res.json({ accounts: accounts.map(({ name, email, role, password, status }) => ({ name, email, role, password, status })), assigned });
});

// ---------------------------------------------------------------- user management (admin)
api.get("/users", requireAdmin, (_req, res) => res.json(db.listUsers().map(publicUser)));

api.post("/users", requireAdmin, async (req, res) => {
  const { name, email, role, password } = req.body ?? {};
  if (!String(name ?? "").trim()) return fail(res, 400, "Please enter a name.");
  if (!validateEmail(email)) return fail(res, 400, "Please enter a valid email address.");
  if (!["admin", "amatya"].includes(role)) return fail(res, 400, "Role must be admin or amatya.");
  const pwErr = validatePassword(password);
  if (pwErr) return fail(res, 400, pwErr);
  if (db.userByEmail(email.trim())) return fail(res, 409, "Someone already uses that email.");
  const user = { id: newId(), email: email.trim(), name: String(name).trim().slice(0, 80), role, password_hash: await hashPassword(password) };
  db.createUser(user);
  db.audit("create", "users", user.id, req.user.id);
  res.status(201).json(publicUser(db.userById(user.id)));
});

api.patch("/users/:id", requireAdmin, async (req, res) => {
  const target = db.userById(req.params.id);
  if (!target) return fail(res, 404, "User not found");
  const { name, role, active, password } = req.body ?? {};
  const next = { ...target };
  if (name !== undefined) { next.name = String(name).trim().slice(0, 80); if (!next.name) return fail(res, 400, "Name can't be empty."); }
  if (role !== undefined) { if (!["admin", "amatya"].includes(role)) return fail(res, 400, "Role must be admin or amatya."); next.role = role; }
  if (active !== undefined) next.active = active ? 1 : 0;
  if (target.id === req.user.id && (next.role !== "admin" || !next.active))
    return fail(res, 400, "You can't remove your own admin access or deactivate yourself.");
  const wasActiveAdmin = target.role === "admin" && target.active;
  if (wasActiveAdmin && (next.role !== "admin" || !next.active) && db.activeAdminCount() <= 1)
    return fail(res, 400, "There must always be at least one active admin.");
  if (password !== undefined) {
    const pwErr = validatePassword(password);
    if (pwErr) return fail(res, 400, pwErr);
    next.password_hash = await hashPassword(password);
  }
  db.updateUser(next);
  if (password !== undefined || !next.active || next.role !== target.role) db.deleteUserSessions(target.id); // force fresh sign-in
  db.audit("update", "users", target.id, req.user.id);
  res.json(publicUser(db.userById(target.id)));
});

signupAdminRoutes(api, { db, fail, requireAdmin });

app.use("/api", api);
app.use("/api", (_req, res) => fail(res, 404, "Not found"));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  fail(res, err.status === 400 ? 400 : 500, err.status === 400 ? "Malformed request" : "Something went wrong on the server");
});

if (PROD) {
  const dist = path.join(ROOT, "dist");
  // Every page address (/, /about, /households/h1 …) gets index.html with the right <base href>,
  // so clean URLs without "#" work at the domain root or in a sub-folder.
  const indexHtml = fs
    .readFileSync(path.join(dist, "index.html"), "utf8")
    .replace(/<base href="[^"]*"\s*\/?>/, `<base href="${BASE_PATH}/" />`);
  app.use(express.static(dist, { index: false }));
  app.get(/^\/(?!api\/)[^.]*$/, (_req, res) => res.type("html").setHeader("Cache-Control", "no-cache").send(indexHtml));
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
}

app.listen(PORT, HOST, () => {
  console.log(`AMATYA Portal (${PROD ? "production" : "development"}) → http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
  console.log(`Database: ${DB_FILE}`);
  if (BASE_PATH) console.log(`Serving under sub-folder: ${BASE_PATH}/`);
});
