// End-to-end API test for Settings → Demo accounts.
// Starts its own server on a throwaway database; accounts use generated passwords.
//   node test/demo.test.mjs
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = 3127;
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
  return async (method, url, body) => {
    const r = await fetch(B + url, {
      method,
      headers: { "X-Amatya": "1", ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const sc = r.headers.get("set-cookie");
    if (sc) { const pair = sc.split(";")[0]; cookie = pair.endsWith("=") ? "" : pair; }
    let j = null;
    try { j = await r.json(); } catch { /* empty */ }
    return { s: r.status, j, h: r.headers };
  };
}

try {
  const anon = client(), admin = client(), demoAdmin = client(), demoAmatya = client();
  let r;

  r = await anon("POST", "/demo-accounts"); check("signed-out visitors can't create demo accounts", r.s === 401);

  await admin("POST", "/auth/setup", { name: "Founder", email: "founder@amatya.test", password: pw(), setupCode: "test-setup-code" });
  r = await admin("POST", "/demo-accounts");
  check("admin creates demo accounts", r.s === 200 && r.j.accounts.length === 2 && r.j.accounts.every((a) => a.status === "created"));
  check("response is not cached", /no-store/.test(r.h.get("cache-control") || ""));
  check("demo Amatya gets two demo families", r.j.assigned.length === 2);
  const first = Object.fromEntries(r.j.accounts.map((a) => [a.role, a]));

  r = await demoAdmin("POST", "/auth/login", { email: first.admin.email, password: first.admin.password });
  check("demo admin can sign in", r.s === 200 && r.j.user.role === "admin");
  r = await demoAmatya("POST", "/auth/login", { email: first.amatya.email, password: first.amatya.password });
  check("demo Amatya can sign in", r.s === 200 && r.j.user.role === "amatya");
  r = await demoAmatya("GET", "/state"); check("demo Amatya sees only assigned families", r.s === 200 && r.j.households.length === 2);
  r = await demoAmatya("POST", "/demo-accounts"); check("an Amatya can't create demo accounts", r.s === 403);

  // The demo admin resets the passwords: they stay signed in, the demo Amatya is signed out.
  r = await demoAdmin("POST", "/demo-accounts");
  check("running again resets passwords", r.s === 200 && r.j.accounts.every((a) => a.status === "password reset"));
  const second = Object.fromEntries(r.j.accounts.map((a) => [a.role, a]));
  check("new passwords differ", second.admin.password !== first.admin.password && second.amatya.password !== first.amatya.password);
  r = await demoAdmin("GET", "/auth/status"); check("the admin who clicked stays signed in", r.j.user?.email === first.admin.email);
  r = await demoAmatya("GET", "/state"); check("other demo sessions are signed out", r.s === 401);
  r = await anon("POST", "/auth/login", { email: first.amatya.email, password: first.amatya.password }); check("old password no longer works", r.s === 401);
  r = await anon("POST", "/auth/login", { email: second.amatya.email, password: second.amatya.password }); check("new password works", r.s === 200);
} catch (e) {
  failN++;
  console.error(e, log);
} finally {
  server.kill();
}
console.log(`\n${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
