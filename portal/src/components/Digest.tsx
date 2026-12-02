import { useMemo, useState } from "react";
import { Check, ClipboardCopy } from "lucide-react";
import { useStore } from "../store";
import { Household } from "../types";
import { addDays, daysBetween, inr, relDue, today } from "../utils";

/** Builds the 8 PM family update: what got done today and what needs attention tomorrow. */
export default function Digest({ household }: { household: Household }) {
  const { state } = useStore();
  const [copied, setCopied] = useState(false);
  const t = today();
  const draft = useMemo(() => {
    const mine = <T extends { householdId: string }>(l: T[]) => l.filter((x) => x.householdId === household.id);
    const done = mine(state.tasks).filter((x) => x.completedAt?.slice(0, 10) === t);
    const tomorrow = addDays(t, 1);
    const next = mine(state.tasks).filter((x) => x.status !== "done" && x.due && daysBetween(tomorrow, x.due) <= 0);
    const approvals = mine(state.tasks).filter((x) => x.status !== "done" && x.needsApproval && !x.approved);
    const dates = mine(state.reminders).filter((r) => !r.done && daysBetween(t, r.due) <= 3);
    const first = household.members[0]?.name.split(" ")[0] ?? "there";
    const lines = [`Good evening ${first} 🙏`, "", "Here’s today’s update from your Amatya:", ""];
    lines.push("✅ Done today");
    lines.push(...(done.length ? done.map((x) => `• ${x.title}`) : ["• Nothing closed today — all items on track"]));
    if (next.length) lines.push("", "📌 Needs attention tomorrow", ...next.map((x) => `• ${x.title} (${relDue(x.due)})`));
    if (dates.length) lines.push("", "🗓️ Coming up", ...dates.map((r) => `• ${r.title} — ${relDue(r.due)}${r.amount != null ? ` · ${inr(r.amount)}` : ""}`));
    if (approvals.length) lines.push("", "🙋 Waiting for your OK", ...approvals.map((x) => `• ${x.title}`));
    lines.push("", "Have a restful evening.");
    return lines.join("\n");
  }, [state, household, t]);
  const [text, setText] = useState(draft);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <section className="panel">
      <div className="panel-head"><h2>Daily family digest</h2><span className="muted small">Goes to: {household.consent.familyUpdatesTo || "—"}</span></div>
      <p className="fine">Drafted from today’s tasks and dates. Edit it, then paste into WhatsApp.</p>
      <textarea className="digest" rows={16} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="form-actions">
        <button className="btn ghost" onClick={() => setText(draft)}>Rebuild from latest</button>
        <span className="grow" />
        <button className="btn primary" onClick={copy}>{copied ? <><Check size={16} /> Copied</> : <><ClipboardCopy size={16} /> Copy digest</>}</button>
      </div>
    </section>
  );
}
