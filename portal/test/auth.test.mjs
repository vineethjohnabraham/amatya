// End-to-end API test for sign-in, roles and per-household access.
// Starts its own server on a throwaway database; accounts use generated passwords.
//   node test/auth.test.mjs
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = 3124;
const B = `http://127.0.0.1:${PORT}/api`;
const dbFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "amatya-test-")), "test.db");
const server = spawn(process.execPath, ["server/index.js", "--prod"], {
  env: { ...process.env, PORT: String(PORT), AMATYA_DB: dbFile, SETUP_TOKEN: "test-setup-code", SEED_DEMO: "1" }, stdio: ["ignore", "pipe", "pipe"],
});
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));
for (let i = 0; i < 50; i++) {
  try { if ((await fetch(B + "/health")).ok) break; } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 100));
}

const pw = () => crypto.randomBytes(12).toString("base64url");
let pass = 0, failN = 0;
const check = (name, cond) => { cond ? pass++ : failN++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); };
function client() {
  let cookie = "";
  return async (method, url, body, headers = { "X-Amatya": "1" }) => {
    const r = await fetch(B + url, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...headers, ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const sc = r.headers.get("set-cookie");
    if (sc) { const pair = sc.split(";")[0]; cookie = pair.endsWith("=") ? "" : pair; }
    let j = null;
    try { j = await r.json(); } catch { /* empty body */ }
    return { s: r.status, j, cookie: sc };
  };
}

try {
  const anon = client(), admin = client(), amA = client(), amB = client();
  const adminPw = pw(), aPw = pw(), bPw = pw();
  let r;

  r = await anon("GET", "/auth/status"); check("fresh database asks for setup (with a code in production)", r.j.needsSetup === true && r.j.setupNeedsCode === true);
  r = await anon("GET", "/state"); check("data requires sign-in", r.s === 401);
  r = await anon("POST", "/auth/setup", { name: "Intruder", email: "x@evil.test", password: pw() }); check("production setup without the code is refused", r.s === 403);
  r = await anon("POST", "/auth/setup", { name: "Intruder", email: "x@evil.test", password: pw(), setupCode: "guess" }); check("wrong setup code is refused", r.s === 403);
  r = await admin("POST", "/auth/setup", { name: "Founder", email: "founder@amatya.test", password: "short", setupCode: "test-setup-code" }); check("weak password rejected", r.s === 400);
  r = await admin("POST", "/auth/setup", { name: "Founder", email: "founder@amatya.test", password: adminPw, setupCode: "test-setup-code" }, {}); check("request without X-Amatya header blocked (CSRF)", r.s === 403);
  r = await admin("POST", "/auth/setup", { name: "Founder", email: "founder@amatya.test", password: adminPw, setupCode: "test-setup-code" }); check("first admin created", r.s === 201 && r.j.user.role === "admin");
  check("cookie is HttpOnly and SameSite=Strict", /HttpOnly/.test(r.cookie) && /SameSite=Strict/.test(r.cookie));
  r = await anon("POST", "/auth/setup", { name: "X", email: "x@amatya.test", password: pw() }); check("setup can't run twice", r.s === 409);
  r = await admin("GET", "/state"); check("admin sees all 3 households", r.j.households.length === 3);

  r = await admin("POST", "/users", { name: "Asha", email: "asha@amatya.test", role: "amatya", password: aPw }); const aId = r.j.id;
  check("admin creates Amatya A (no hash returned)", r.s === 201 && !("password_hash" in r.j));
  r = await admin("POST", "/users", { name: "Bala", email: "bala@amatya.test", role: "amatya", password: bPw }); const bId = r.j.id;
  check("admin creates Amatya B", r.s === 201);
  r = await admin("POST", "/users", { name: "Dup", email: "ASHA@amatya.test", role: "amatya", password: pw() }); check("duplicate email rejected (any case)", r.s === 409);

  const h1 = (await admin("GET", "/state")).j.households.find((h) => h.id === "h1");
  r = await admin("PUT", "/households/h1", { ...h1, assignedTo: [aId, "not-a-user"] });
  check("admin assigns h1 to A; unknown ids dropped", r.s === 200 && JSON.stringify(r.j.assignedTo) === JSON.stringify([aId]));

  r = await amA("POST", "/auth/login", { email: "asha@amatya.test", password: "wrong-password-1" }); check("wrong password → 401", r.s === 401);
  r = await amA("POST", "/auth/login", { email: "nobody@amatya.test", password: "wrong-password-1" });
  check("unknown email gives the same message", r.s === 401 && r.j.error === "Email or password is incorrect.");
  r = await amA("POST", "/auth/login", { email: "asha@amatya.test", password: aPw }); check("Amatya A signs in", r.s === 200 && r.j.user.role === "amatya");
  r = await amB("POST", "/auth/login", { email: "bala@amatya.test", password: bPw }); check("Amatya B signs in", r.s === 200);

  r = await amA("GET", "/state");
  check("A sees only h1 and its records", r.j.households.length === 1 && r.j.households[0].id === "h1" && r.j.tasks.length > 0 && r.j.tasks.every((t) => t.householdId === "h1"));
  r = await amB("GET", "/state"); check("B sees nothing until assigned", r.j.households.length === 0 && r.j.tasks.length === 0);

  const task = { id: "zz1", householdId: "h1", title: "x", category: "Admin", status: "todo", priority: "normal", needsApproval: false, notes: "", createdAt: new Date().toISOString() };
  r = await amB("PUT", "/tasks/zz1", task); check("B can't write into h1", r.s === 403);
  r = await amB("DELETE", "/tasks/t1"); check("B can't delete h1's task", r.s === 403);
  r = await amA("PUT", "/tasks/zz1", task); check("A can add a task to h1", r.s === 200);
  r = await amA("PUT", "/tasks/t5", { ...task, id: "t5" }); check("A can't move h2's task into h1", r.s === 403);
  r = await amA("PUT", "/households/h1", { ...h1, assignedTo: [aId, bId] });
  check("A edits h1 but can't change who it's assigned to", r.s === 200 && JSON.stringify(r.j.assignedTo) === JSON.stringify([aId]));
  r = await amA("PUT", "/households/h2", { id: "h2", name: "x" }); check("A can't edit unassigned h2", r.s === 403);
  r = await amA("DELETE", "/households/h1"); check("A can't remove a household", r.s === 403);
  r = await amB("PUT", "/households/hB", { id: "hB", name: "New family", members: [], vendors: [], consent: {}, assignedTo: [] });
  check("B onboards a household → auto-assigned to B", r.s === 200 && JSON.stringify(r.j.assignedTo) === JSON.stringify([bId]));
  r = await amA("GET", "/state"); check("A can't see B's household", !r.j.households.some((h) => h.id === "hB"));
  r = await amA("PUT", "/logs/zz2", { id: "zz2", householdId: "h1", kind: "Note", date: "x", text: "UPI PIN is 1234" }); check("PIN guardrail still applies", r.s === 422);
  r = await amA("GET", "/users"); check("Amatya can't list users", r.s === 403);
  r = await amA("GET", "/export"); check("Amatya can't export all data", r.s === 403);
  r = await amA("POST", "/reset"); check("Amatya can't reset data", r.s === 403);

  const adminId = (await admin("GET", "/users")).j.find((u) => u.role === "admin").id;
  r = await admin("PATCH", `/users/${adminId}`, { active: false }); check("admin can't deactivate themselves", r.s === 400);
  r = await admin("PATCH", `/users/${bId}`, { active: false }); check("admin deactivates B", r.s === 200 && r.j.active === false);
  r = await amB("GET", "/state"); check("B's session ends at once", r.s === 401);
  r = await amB("POST", "/auth/login", { email: "bala@amatya.test", password: bPw }); check("deactivated B can't sign in", r.s === 401);

  const newA = pw();
  r = await amA("POST", "/auth/password", { current: "not-my-password", next: newA }); check("password change needs the current password", r.s === 400);
  r = await amA("POST", "/auth/password", { current: aPw, next: newA }); check("A changes password", r.s === 204);
  r = await amA("GET", "/state"); check("A stays signed in on this device", r.s === 200);
  await amA("POST", "/auth/logout");
  r = await amA("GET", "/state"); check("sign-out ends the session", r.s === 401);

  const lim = client();
  for (let i = 0; i < 5; i++) await lim("POST", "/auth/login", { email: "founder@amatya.test", password: "wrong-password-" + i });
  r = await lim("POST", "/auth/login", { email: "founder@amatya.test", password: adminPw }); check("6th attempt in 15 min is rate-limited", r.s === 429);
} catch (e) {
  failN++;
  console.error(e);
  console.error(log);
} finally {
  server.kill();
}
console.log(`\n${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
