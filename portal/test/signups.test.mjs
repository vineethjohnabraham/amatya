// End-to-end API test for public sign-ups and admin review.
// Starts its own server on a throwaway database; accounts use generated passwords.
//   node test/signups.test.mjs
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = 3126;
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
    return { s: r.status, j };
  };
}

const family = {
  kind: "family", name: "Meera Nair", email: "meera@family.test", phone: "+971 50 123 4567", city: "Dubai",
  householdName: "Nair family", plan: "NRI", livesAbroad: true, country: "UAE", parentsCity: "Kochi",
  adults: 1, children: 0, seniors: 2, helpWith: ["Parents & seniors", "Household admin & bills"], language: "Malayalam, English",
  bestTime: "Evenings (Dubai time)", notes: "Parents prefer morning calls.", consent: true,
};

try {
  const anon = client(), admin = client(), applicant = client();
  const adminPw = pw(), applicantPw = pw();
  let r;

  r = await anon("POST", "/signups", { ...family, consent: false }); check("consent is required", r.s === 400);
  r = await anon("POST", "/signups", { ...family, phone: "abc" }); check("invalid phone rejected", r.s === 400);
  r = await anon("POST", "/signups", { ...family, notes: "Dad's UPI PIN is 4321" }); check("OTP/PIN guardrail applies to sign-ups", r.s === 400 && /OTPs/.test(r.j.error));
  r = await anon("POST", "/signups", { ...family, helpWith: [] }); check("at least one help area required", r.s === 400);
  r = await anon("POST", "/signups", { ...family, website: "http://spam" }); check("honeypot returns fake success", r.s === 201);
  r = await anon("POST", "/signups", { ...family, isAdmin: true, role: "admin" }); const famRef = r.j.ref;
  check("family sign-up accepted with a reference", r.s === 201 && /^AMT-[A-Z2-9]{6}$/.test(famRef));

  const amatya = { kind: "amatya", name: "Lakshmi Rao", email: "lakshmi@apply.test", phone: "98450 12345", city: "Mysuru",
    languages: "Kannada, English, Hindi", background: "Retired teacher or administrator", availability: "Part-time",
    experience: "30 years teaching", motivation: "I want to help families stay organised and connected.", password: applicantPw, consent: true };
  r = await anon("POST", "/signups", { ...amatya, password: "short" }); check("applicant password must be strong", r.s === 400);
  r = await anon("POST", "/signups", amatya); const amRef = r.j.ref; check("Amatya application accepted", r.s === 201);
  r = await anon("POST", "/signups", amatya); check("duplicate pending application rejected", r.s === 409);

  r = await anon("GET", `/signups/status?ref=${famRef}&email=MEERA@family.test`);
  check("status check works with ref + email (any case)", r.s === 200 && r.j.status === "pending" && !("data" in r.j));
  r = await anon("GET", `/signups/status?ref=${famRef}&email=someone@else.test`); check("status check needs the matching email", r.s === 404);
  r = await anon("GET", "/signups"); check("sign-up list requires sign-in", r.s === 401);

  r = await applicant("POST", "/auth/login", { email: amatya.email, password: applicantPw }); check("applicant can't sign in before approval", r.s === 401);

  await admin("POST", "/auth/setup", { name: "Founder", email: "founder@amatya.test", password: adminPw, setupCode: "test-setup-code" });
  r = await admin("GET", "/signups");
  const fam = r.j.find((s) => s.ref === famRef), app = r.j.find((s) => s.ref === amRef);
  check("admin sees both sign-ups, honeypot one excluded", r.j.length === 2 && fam && app);
  check("list never exposes password hashes", !JSON.stringify(r.j).includes("scrypt$") && !("password_hash" in app));
  check("unknown fields are dropped", !("isAdmin" in fam.data) && !("role" in fam.data));

  r = await admin("POST", `/signups/${fam.id}/approve`); check("approve family", r.s === 200 && r.j.status === "approved" && r.j.resultId);
  const st = (await admin("GET", "/state")).j;
  const h = st.households.find((x) => x.id === r.j.resultId);
  check("approved family becomes an unassigned NRI household", h && h.name === "Nair family" && h.plan === "NRI" && h.city === "Kochi" && h.assignedTo.length === 0 && h.signupRef === famRef);
  r = await admin("POST", `/signups/${fam.id}/approve`); check("can't approve twice", r.s === 409);

  r = await admin("POST", `/signups/${app.id}/approve`); check("approve Amatya applicant", r.s === 200);
  r = await applicant("POST", "/auth/login", { email: amatya.email, password: applicantPw });
  check("approved applicant signs in with the password they chose", r.s === 200 && r.j.user.role === "amatya");
  r = await applicant("GET", "/signups"); check("new Amatya can't see sign-ups", r.s === 403);

  r = await anon("POST", "/signups", { ...family, email: "second@family.test" }); const ref2 = r.j.ref;
  const id2 = (await admin("GET", "/signups")).j.find((s) => s.ref === ref2).id;
  r = await admin("POST", `/signups/${id2}/decline`, { note: "Outside our cities" }); check("decline with a note", r.s === 200 && r.j.status === "declined");
  r = await anon("GET", `/signups/status?ref=${ref2}&email=second@family.test`); check("applicant sees declined status", r.j.status === "declined");

  // rate limit: 5 accepted sign-ups per IP per hour (3 accepted so far; rejected attempts don't count)
  let last;
  for (let i = 0; i < 2; i++) last = await anon("POST", "/signups", { ...family, email: `x${i}@family.test` });
  check("5th accepted sign-up still allowed", last.s === 201);
  last = await anon("POST", "/signups", { ...family, email: "x9@family.test" });
  check("6th sign-up from one IP in an hour is limited", last.s === 429);
} catch (e) {
  failN++;
  console.error(e);
  console.error(log);
} finally {
  server.kill();
}
console.log(`\n${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
