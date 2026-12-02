import { useState } from "react";
import { Plus } from "lucide-react";
import { useStore } from "../store";
import { CATEGORIES, STATUSES } from "../types";
import { Empty, PageHeader } from "../components/ui";
import { TaskRow } from "../components/items";
import { TaskForm } from "../components/forms";

export default function Tasks() {
  const { state } = useStore();
  const [hh, setHh] = useState("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const list = state.tasks.filter(
    (t) => (!hh || t.householdId === hh) && (!cat || t.category === cat) && (!q || (t.title + " " + t.notes).toLowerCase().includes(q.toLowerCase()))
  );
  return (
    <>
      <PageHeader kicker="Follow-through" title="All tasks" actions={<button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> New task</button>} />
      <div className="filters">
        <input type="search" placeholder="Search tasks…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={hh} onChange={(e) => setHh(e.target.value)} aria-label="Filter by household">
          <option value="">All households</option>
          {state.households.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="board">
        {STATUSES.map((s) => {
          const col = list.filter((t) => t.status === s.id).sort((a, b) => ((a.due ?? "9") < (b.due ?? "9") ? -1 : 1));
          return (
            <section key={s.id} className={"column " + s.id}>
              <h2>{s.label} <span className="count">{col.length}</span></h2>
              {col.length ? col.map((t) => <TaskRow key={t.id} task={t} />) : <Empty>—</Empty>}
            </section>
          );
        })}
      </div>
      {adding && <TaskForm householdId={hh || undefined} onClose={() => setAdding(false)} />}
    </>
  );
}
