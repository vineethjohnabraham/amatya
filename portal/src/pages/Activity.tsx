import { useState } from "react";
import { HeartHandshake, NotebookPen } from "lucide-react";
import { useStore } from "../store";
import { Empty, PageHeader } from "../components/ui";
import { CheckInItem, LogItem } from "../components/items";
import { CheckInForm, LogForm } from "../components/forms";

/** One timeline of every check-in and journal note, across households. */
export default function Activity() {
  const { state } = useStore();
  const [modal, setModal] = useState<null | "checkin" | "log">(null);
  const [filter, setFilter] = useState<"all" | "checkins" | "notes" | "flags">("all");
  const items = [
    ...state.checkins.map((c) => ({ kind: "c" as const, date: c.date, c })),
    ...state.logs.map((l) => ({ kind: "l" as const, date: l.date, l })),
  ]
    .filter((x) =>
      filter === "all" ? true : filter === "checkins" ? x.kind === "c" : filter === "notes" ? x.kind === "l" : x.kind === "c" ? x.c.flag : x.l.kind === "Escalation"
    )
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
    <>
      <PageHeader
        kicker="Remembering what matters"
        title="Check-ins & journal"
        actions={
          <>
            <button className="btn ghost" onClick={() => setModal("log")}><NotebookPen size={16} /> Add note</button>
            <button className="btn primary" onClick={() => setModal("checkin")}><HeartHandshake size={16} /> Log check-in</button>
          </>
        }
      />
      <div className="seg">
        {(["all", "checkins", "notes", "flags"] as const).map((f) => (
          <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
            {{ all: "Everything", checkins: "Check-ins", notes: "Journal", flags: "Flags & escalations" }[f]}
          </button>
        ))}
      </div>
      <section className="panel">
        {items.length ? items.map((x) => (x.kind === "c" ? <CheckInItem key={x.c.id} c={x.c} /> : <LogItem key={x.l.id} l={x.l} />)) : <Empty>Nothing here yet.</Empty>}
      </section>
      {modal === "checkin" && <CheckInForm onClose={() => setModal(null)} />}
      {modal === "log" && <LogForm onClose={() => setModal(null)} />}
    </>
  );
}
