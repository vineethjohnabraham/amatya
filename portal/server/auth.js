// Authentication helpers: scrypt password hashing, opaque session tokens in an
// HttpOnly cookie (only a SHA-256 of the token is stored), and a simple login rate limit.
import crypto from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1 };
export const COOKIE = "amatya_sid";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours, extended while in use
export const MIN_PASSWORD = 10;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64, SCRYPT);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  const [alg, salt, key] = String(stored).split("$");
  if (alg !== "scrypt" || !salt || !key) return false;
  const expected = Buffer.from(key, "base64");
  const got = await scrypt(password, Buffer.from(salt, "base64"), expected.length, SCRYPT);
  return crypto.timingSafeEqual(expected, got);
}

// Used when the email is unknown, so failed logins take the same time either way.
const DUMMY_HASH = await hashPassword(crypto.randomBytes(16).toString("hex"));
export const verifyAgainstDummy = (password) => verifyPassword(password, DUMMY_HASH);

export const newToken = () => crypto.randomBytes(32).toString("base64url");
export const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
export const newId = () => crypto.randomUUID();

export function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function sessionCookie(token, { secure, maxAgeMs }) {
  const attrs = [`${COOKIE}=${token}`, "Path=/", "HttpOnly", "SameSite=Strict", `Max-Age=${Math.floor(maxAgeMs / 1000)}`];
  if (secure) attrs.push("Secure");
  return attrs.join("; ");
}

export function validatePassword(pw) {
  if (typeof pw !== "string" || pw.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters.`;
  if (pw.length > 200) return "Password is too long.";
  return null;
}

export function validateEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

/** 5 failed attempts per email+IP per 15 minutes. */
export function createLoginLimiter({ max = 5, windowMs = 15 * 60 * 1000 } = {}) {
  const hits = new Map();
  const key = (ip, email) => `${ip}|${String(email).toLowerCase()}`;
  return {
    blocked(ip, email) {
      const h = hits.get(key(ip, email));
      if (!h) return false;
      if (Date.now() - h.first > windowMs) { hits.delete(key(ip, email)); return false; }
      return h.count >= max;
    },
    fail(ip, email) {
      const k = key(ip, email);
      const h = hits.get(k);
      if (!h || Date.now() - h.first > windowMs) hits.set(k, { count: 1, first: Date.now() });
      else h.count++;
    },
    clear(ip, email) { hits.delete(key(ip, email)); },
  };
}

/** Public shape of a user: never includes the password hash. */
export const publicUser = (u) => u && { id: u.id, email: u.email, name: u.name, role: u.role, active: !!u.active, createdAt: u.created_at };
