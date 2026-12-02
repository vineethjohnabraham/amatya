// Creates (or refreshes) the demo logins from the command line and writes them to
// data/DEMO-ACCOUNTS.txt. Admins can do the same from Settings → Demo accounts in the portal.
//
//   npm run demo-accounts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db.js";
import { createDemoAccounts } from "./demo.js";
import { seedState } from "./seed.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DB_FILE = process.env.AMATYA_DB || path.join(ROOT, "data", "amatya.db");
const OUT = path.join(path.dirname(DB_FILE), "DEMO-ACCOUNTS.txt");

const db = openDb(DB_FILE);
if (db.isEmpty()) db.replaceAll(seedState(), "seed", null);

const { accounts, assigned } = await createDemoAccounts(db);

const lines = [
  "AMATYA Portal - demo accounts",
  `Generated: ${new Date().toLocaleString("en-IN")}`,
  "Sign in on the portal's /signin page",
  "",
  ...accounts.flatMap((c) => [
    `${c.name} (${c.role === "admin" ? "Admin: sees every household, Team page" : "Amatya: sees only assigned households"})`,
    `  Email:    ${c.email}`,
    `  Password: ${c.password}`,
    "",
  ]),
  `Demo Amatya is assigned: ${assigned.join(", ") || "none"}`,
  "",
  "These are for demos only. Run `npm run demo-accounts` again to issue new passwords,",
  "or deactivate them on the Team page before real family data goes in.",
  "Keep this file private; delete it once you've noted the passwords.",
];
fs.writeFileSync(OUT, lines.join("\n") + "\n", { mode: 0o600 });

for (const c of accounts) console.log(`${c.status.padEnd(14)} ${c.name} <${c.email}>`);
console.log(`Assigned to Demo Amatya: ${assigned.join(", ") || "none"}`);
console.log(`Passwords written to ${OUT}`);
