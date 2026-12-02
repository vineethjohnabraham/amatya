// Trust guardrail, enforced on the server as well as in the browser:
// Amatyas must never store OTPs, PINs, passwords or card/account numbers.
const WORDS = /\b(otp|one[- ]time password|upi\s*pin|atm\s*pin|m-?pin|cvv|password|passcode|net\s*banking)\b/i;
const CARD = /\b(?:\d[ -]?){13,19}\b/;

// Structured fields that legitimately hold digits (phone numbers, dates, ids).
const SKIP_KEYS = new Set(["id", "phone", "householdId", "memberId", "vendorId", "date", "due", "followUp", "createdAt", "completedAt", "weekOf", "amount"]);

export function findSensitive(value, key = "") {
  if (typeof value === "string") {
    if (SKIP_KEYS.has(key)) return null;
    if (WORDS.test(value)) return "mentions an OTP, PIN, password or banking login";
    if (CARD.test(value)) return "looks like it contains a card or account number";
    return null;
  }
  if (Array.isArray(value)) {
    for (const v of value) { const r = findSensitive(v, key); if (r) return r; }
    return null;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) { const r = findSensitive(v, k); if (r) return r; }
  }
  return null;
}
