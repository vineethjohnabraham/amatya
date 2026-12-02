import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, Plus, Users } from "lucide-react";
import { useStore } from "../store";
import { useAuth } from "../auth";
import { relDue } from "../utils";
import { Badge, Empty, PageHeader } from "../components/ui";
import { HouseholdForm } from "../components/forms";

export default function Households() {
  const { state, users } = useStore();
  const { isAdmin } = useAuth();
  const nameOf = (id: string) => users.find((u) => u.id === id)?.name ?? "Unknown";
  const [adding, setAdding] = useState(false);
  const nav = useNavigate();
  return (
    <>
      <PageHeader kicker={isAdmin ? "All families" : "Families in your care"} title="Households" actions={<button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> Onboard household</button>} />
      {state.households.length === 0 && <Empty icon={<Users />}>{isAdmin ? "No households yet. Onboard your first family." : "No households are assigned to you yet. Your admin will assign families, or you can onboard one yourself."}</Empty>}
      <div className="hh-grid">
        {state.households.map((h) => {
          const open = state.tasks.filter((t) => t.householdId === h.id && t.status !== "done").length;
          const next = state.reminders.filter((r) => r.householdId === h.id && !r.done).sort((a, b) => (a.due < b.due ? -1 : 1))[0];
          const flags = state.checkins.filter((c) => c.householdId === h.id && c.flag).length;
          return (
            <Link key={h.id} to={`/households/${h.id}`} className="hh-card">
              <div className="hh-card-top">
                <div className="avatar">{h.name.charAt(0)}</div>
                <div>
                  <h3>{h.name}</h3>
                  <span className="muted small"><MapPin size={12} /> {h.city || "—"}</span>
                </div>
                <span className="grow" />
                <Badge tone={h.plan === "NRI" ? "gold" : h.plan === "Full" ? "navy" : "slate"}>{h.plan}</Badge>
              </div>
              <div className="hh-card-stats">
                <div><strong>{h.members.length}</strong><span>members</span></div>
                <div><strong>{open}</strong><span>open tasks</span></div>
                <div className={flags ? "warn" : ""}><strong>{flags}</strong><span>flags</span></div>
              </div>
              {isAdmin && (
                <div className="hh-card-assign small">
                  {h.assignedTo?.length ? <>Amatya: <strong>{h.assignedTo.map(nameOf).join(", ")}</strong></> : <span className="warn-text">Not assigned to an Amatya</span>}
                </div>
              )}
              <div className="hh-card-foot muted small">
                {next ? <>Next: <strong>{next.title}</strong> · {relDue(next.due)}</> : "No upcoming reminders"}
              </div>
            </Link>
          );
        })}
      </div>
      {adding && <HouseholdForm onClose={() => setAdding(false)} onSaved={(id) => nav(`/households/${id}`)} />}
    </>
  );
}
