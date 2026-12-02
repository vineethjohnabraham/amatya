export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const pad = (n: number) => String(n).padStart(2, "0");
export const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toDateStr(new Date());
export const addDays = (dateStr: string, n: number) => {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};
export const addMonths = (dateStr: string, n: number) => {
  const d = new Date(dateStr + "T00:00:00");
  d.setMonth(d.getMonth() + n);
  return toDateStr(d);
};
export const mondayOf = (dateStr: string) => {
  const d = new Date(dateStr + "T00:00:00");
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return toDateStr(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + "T00:00:00").getTime() - new Date(a + "T00:00:00").getTime()) / 86400000);

export const fmtDate = (dateStr?: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr.length === 10 ? dateStr + "T00:00:00" : dateStr);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export const relDue = (due?: string) => {
  if (!due) return "";
  const n = daysBetween(today(), due);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n < 0) return `${-n} days overdue`;
  if (n < 7) return `In ${n} days`;
  return fmtDate(due);
};

export const inr = (n?: number) => (n == null ? "" : "₹" + n.toLocaleString("en-IN"));

/**
 * Trust guardrail: Amatyas must never record OTPs, PINs, passwords or card numbers.
 * Returns a reason string if the text looks sensitive, otherwise null.
 */
export function sensitiveReason(text: string): string | null {
  if (!text) return null;
  if (/\b(otp|one[- ]time password|upi\s*pin|atm\s*pin|m-?pin|cvv|password|passcode|net\s*banking)\b/i.test(text))
    return "This looks like it mentions an OTP, PIN, password or banking login.";
  if (/\b(?:\d[ -]?){13,19}\b/.test(text)) return "This looks like it contains a card or account number.";
  return null;
}

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};
