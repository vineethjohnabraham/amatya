// Public sign-ups: families request the service, people apply to become an Amatya.
// Nothing a visitor submits grants access by itself — an admin reviews every request.
//   Approve a family   → creates an (unassigned) household from their details.
//   Approve an Amatya  → creates their Amatya login with the password they chose.
import crypto from "node:crypto";
import { hashPassword, newId, validateEmail, validatePassword } from "./auth.js";
import { findSensitive } from "./guard.js";

export const HELP_AREAS = ["Household admin & bills", "Meals & cook coordination", "Parents & seniors", "Children's school routines", "Personal wellbeing"];
export const BACKGROUNDS = ["Homemaker returning to work", "Retired teacher or administrator", "Graduate", "Returning after a career break", "Remote professional", "Other"];
const PLANS = ["Lite", "Full", "NRI", "Not sure"];
const AVAILABILITY = ["Full-time", "Part-time"];

// ---------------------------------------------------------------- helpers
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v, lo, hi) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0; };
const PHONE = /^\+?[\d][\d\s-]{6,18}$/;
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const newRef = () => "AMT-" + Array.from(crypto.randomBytes(6), (b) => REF_CHARS[b % REF_CHARS.length]).join("");

/** Fixed-window counter per key: allowed() checks without counting, hit() counts. */
function windowLimiter(max, windowMs) {
  const hits = new Map();
  const current = (key) => {
    const h = hits.get(key);
    if (!h || Date.now() - h.start > windowMs) return null;
    return h;
  };
  return {
    allowed: (key) => (current(key)?.n ?? 0) < max,
    hit: (key) => { const h = current(key); if (h) h.n++; else hits.set(key, { start: Date.now(), n: 1 }); },
  };
}

/** Validates and returns a clean copy containing only known fields, or { error }. */
export function cleanSignup(body) {
  const kind = body?.kind;
  if (kind !== "family" && kind !== "amatya") return { error: "Please choose whether you're a family or applying to be an Amatya." };
  const c = {
    name: str(body.name, 80),
    email: str(body.email, 200),
    phone: str(body.phone, 20),
    city: str(body.city, 80),
  };
  if (c.name.length < 2) return { error: "Please enter your full name." };
  if (!validateEmail(c.email)) return { error: "Please enter a valid email address." };
  if (!PHONE.test(c.phone)) return { error: "Please enter a valid phone number, with country code if outside India." };
  if (!c.city) return { error: "Please enter your city." };
  if (body.consent !== true) return { error: "Please agree to be contacted about your request." };

  if (kind === "family") {
    Object.assign(c, {
      householdName: str(body.householdName, 80),
      plan: PLANS.includes(body.plan) ? body.plan : "Not sure",
      livesAbroad: body.livesAbroad === true,
      country: str(body.country, 60),
      parentsCity: str(body.parentsCity, 80),
      adults: int(body.adults, 0, 20),
      children: int(body.children, 0, 20),
      seniors: int(body.seniors, 0, 20),
      helpWith: Array.isArray(body.helpWith) ? HELP_AREAS.filter((h) => body.helpWith.includes(h)) : [],
      language: str(body.language, 80),
      bestTime: str(body.bestTime, 80),
      notes: str(body.notes, 1000),
    });
    if (c.livesAbroad && (!c.country || !c.parentsCity)) return { error: "Please tell us the country you live in and your family's city in India." };
    if (!c.helpWith.length) return { error: "Please choose at least one area you'd like help with." };
  } else {
    Object.assign(c, {
      languages: str(body.languages, 120),
      background: BACKGROUNDS.includes(body.background) ? body.background : "Other",
      availability: AVAILABILITY.includes(body.availability) ? body.availability : "Part-time",
      experience: str(body.experience, 1500),
      motivation: str(body.motivation, 1500),
    });
    if (!c.languages) return { error: "Please list the languages you speak." };
    if (c.motivation.length < 20) return { error: "Please tell us a little more about why you'd like to be an Amatya." };
    const pwErr = validatePassword(body.password);
    if (pwErr) return { error: pwErr };
  }
  const reason = findSensitive(c);
  if (reason) return { error: `Please remove that: your details ${reason}. Never share OTPs, PINs, passwords or card numbers in a form.` };
  return { kind, data: c, password: kind === "amatya" ? body.password : undefined };
}

/** Builds a household record from an approved family sign-up. */
export function householdFromSignup(s) {
  const d = s.data;
  const helpSeniors = d.helpWith.includes("Parents & seniors");
  return {
    id: newId(),
    name: d.householdName || `${d.name.split(" ").slice(-1)[0]} family`,
    city: d.livesAbroad ? d.parentsCity : d.city,
    language: d.language || "English",
    plan: d.plan === "Not sure" ? (d.livesAbroad ? "NRI" : "Full") : d.plan,
    ...(d.livesAbroad ? { timezone: d.country } : {}),
    members: [{
      id: newId(),
      name: d.name,
      relation: d.livesAbroad ? `Primary contact (lives in ${d.country})` : "Primary contact",
      role: "adult",
      phone: d.phone,
      notes: `Email: ${d.email}`,
    }],
    preferences: [d.bestTime && `Best time to reach: ${d.bestTime}.`, `Wants help with: ${d.helpWith.join(", ")}.`,
      `Household: ${d.adults} adults, ${d.children} children, ${d.seniors} seniors.`, d.notes && `Notes from sign-up: ${d.notes}`].filter(Boolean).join(" "),
    dietary: "",
    consent: { wellbeingCheckins: d.helpWith.includes("Personal wellbeing"), checkinTimes: "", familyUpdatesTo: d.name },
    escalation: helpSeniors ? "To be agreed with the family at onboarding (required before senior check-ins start)." : "",
    vendors: [],
    assignedTo: [],
    signupRef: s.ref,
    createdAt: new Date().toISOString(),
  };
}

const publicSignup = (s) => ({ id: s.id, ref: s.ref, kind: s.kind, status: s.status, email: s.email, data: s.data, createdAt: s.created_at, reviewedAt: s.reviewed_at, reviewedBy: s.reviewed_by, note: s.note, resultId: s.result_id });

// ---------------------------------------------------------------- routes
export function signupPublicRoutes(api, { db, fail }) {
  const submitLimit = windowLimiter(5, 60 * 60 * 1000); // 5 accepted sign-ups per IP per hour
  const attemptLimit = windowLimiter(30, 60 * 60 * 1000); // 30 attempts (incl. rejected) per IP per hour
  const statusLimit = windowLimiter(30, 60 * 60 * 1000);

  api.post("/signups", async (req, res) => {
    // Honeypot: real people never fill the hidden "website" field. Pretend success for bots.
    if (str(req.body?.website, 200)) return res.status(201).json({ ref: newRef() });
    if (!submitLimit.allowed(req.ip) || !attemptLimit.allowed(req.ip)) return fail(res, 429, "Too many sign-ups from this connection. Please try again in an hour.");
    attemptLimit.hit(req.ip);
    const clean = cleanSignup(req.body);
    if (clean.error) return fail(res, 400, clean.error);
    if (clean.kind === "amatya" && (db.userByEmail(clean.data.email) || db.hasPendingAmatyaSignup(clean.data.email)))
      return fail(res, 409, "There's already an application or account with this email. Use “Check your sign-up” or sign in.");
    const s = {
      id: newId(), ref: newRef(), kind: clean.kind, email: clean.data.email, data: clean.data,
      password_hash: clean.password ? await hashPassword(clean.password) : null,
    };
    db.createSignup(s);
    submitLimit.hit(req.ip);
    db.audit("signup", "signups", s.id, null);
    res.status(201).json({ ref: s.ref });
  });

  // Status check needs both the reference and the email used, and reveals only the status.
  api.get("/signups/status", (req, res) => {
    if (!statusLimit.allowed(req.ip)) return fail(res, 429, "Too many checks. Please try again later.");
    statusLimit.hit(req.ip);
    const ref = str(req.query.ref, 20).toUpperCase();
    const email = str(req.query.email, 200).toLowerCase();
    const s = ref && email ? db.signupByRef(ref) : null;
    if (!s || s.email.toLowerCase() !== email) return fail(res, 404, "We couldn't find a sign-up with that reference and email.");
    res.json({ ref: s.ref, kind: s.kind, status: s.status, submittedAt: s.created_at, reviewedAt: s.reviewed_at, name: s.data.name });
  });
}

export function signupAdminRoutes(api, { db, fail, requireAdmin }) {
  api.get("/signups", requireAdmin, (_req, res) => res.json(db.listSignups().map(publicSignup)));

  api.post("/signups/:id/approve", requireAdmin, (req, res) => {
    const s = db.signup(req.params.id);
    if (!s) return fail(res, 404, "Sign-up not found");
    if (s.status !== "pending") return fail(res, 409, `This sign-up was already ${s.status}.`);
    let resultId;
    if (s.kind === "family") {
      const h = householdFromSignup(s);
      db.upsert("households", h, req.user.id);
      resultId = h.id;
    } else {
      if (db.userByEmail(s.email)) return fail(res, 409, "An account with this email already exists.");
      if (!s.password_hash) return fail(res, 409, "This application has no password on file; ask them to apply again.");
      resultId = newId();
      db.createUser({ id: resultId, email: s.email, name: s.data.name, role: "amatya", password_hash: s.password_hash });
    }
    db.reviewSignup(s.id, "approved", req.user.id, str(req.body?.note, 500), resultId);
    db.audit("approve", "signups", s.id, req.user.id);
    res.json(publicSignup(db.signup(s.id)));
  });

  api.post("/signups/:id/decline", requireAdmin, (req, res) => {
    const s = db.signup(req.params.id);
    if (!s) return fail(res, 404, "Sign-up not found");
    if (s.status !== "pending") return fail(res, 409, `This sign-up was already ${s.status}.`);
    db.reviewSignup(s.id, "declined", req.user.id, str(req.body?.note, 500), null);
    db.audit("decline", "signups", s.id, req.user.id);
    res.json(publicSignup(db.signup(s.id)));
  });
}
