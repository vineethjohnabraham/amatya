import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useHousehold, useStore } from "../store";
import { useAuth } from "../auth";
import { STATUSES } from "../types";
import { Badge, Empty, PageHeader } from "../components/ui";
import { CheckInItem, LogItem, ReminderRow, TaskRow } from "../components/items";
import { CheckInForm, HouseholdForm, LogForm, ReminderForm, TaskForm } from "../components/forms";
import MealPlanner from "../components/MealPlanner";
import Digest from "../components/Digest";

const TABS = ["Overview", "Tasks", "Check-ins", "Journal", "Meals", "Bills & dates", "Daily digest"] as const;
type Tab = (typeof TABS)[number];

export default function HouseholdDetail() {
  const { id } = useParams();
  const h = useHousehold(id);
  const { state, remove, users } = useStore();
  const { isAdmin } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>("Overview");
  const [modal, setModal] = useState<null | "edit" | "task" | "checkin" | "log" | "reminder">(null);
  const [showDone, setShowDone] = useState(false);

  if (!h) return <Empty>This household isn’t available to you. <Link to="/households">Back to households</Link></Empty>;

  const tasks = state.tasks.filter((t) => t.householdId === h.id);
  const checkins = state.checkins.filter((c) => c.householdId === h.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const logs = state.logs.filter((l) => l.householdId === h.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const reminders = state.reminders.filter((r) => r.householdId === h.id).sort((a, b) => (a.due < b.due ? -1 : 1));
  const counts: Partial<Record<Tab, number>> = {
    Tasks: tasks.filter((t) => t.status !== "done").length,
    "Check-ins": checkins.length,
    Journal: logs.length,
    "Bills & dates": reminders.filter((r) => !r.done).length,
  };

  const del = () => {
    if (confirm(`Remove ${h.name} and all their tasks, notes and check-ins from this device? This cannot be undone.`)) {
      remove("households", h.id);
      nav("/households");
    }
  };

  return (
    <>
      <Link to="/households" className="back"><ArrowLeft size={16} /> Households</Link>
      <PageHeader
        kicker={`${h.plan} plan · ${h.city}`}
        title={h.name}
        actions={
          <>
            <button className="btn ghost" onClick={() => setModal("log")}>Add note</button>
            <button className="btn ghost" onClick={() => setModal("checkin")}>Log check-in</button>
            <button className="btn primary" onClick={() => setModal("task")}><Plus size={16} /> Task</button>
          </>
        }
      />
      <nav className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t}{counts[t] ? <span className="count">{counts[t]}</span> : null}
          </button>
        ))}
      </nav>

      {tab === "Overview" && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-head"><h2>Family</h2><button className="btn ghost small" onClick={() => setModal("edit")}><Pencil size={14} /> Edit profile</button></div>
            {h.members.length ? (
              <ul className="members">
                {h.members.map((m) => (
                  <li key={m.id}>
                    <div className={"avatar sm " + m.role}>{m.name.charAt(0)}</div>
                    <div>
                      <strong>{m.name}</strong> <span className="muted">· {m.relation}</span> {m.role !== "adult" && <Badge tone={m.role === "senior" ? "gold" : "teal"}>{m.role}</Badge>}
                      {(m.phone || m.city) && <div className="muted small">{[m.phone, m.city].filter(Boolean).join(" · ")}</div>}
                      {m.notes && <div className="small">{m.notes}</div>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <Empty>No members added yet.</Empty>}
          </section>
          <section className="panel">
            <h2>Preferences</h2>
            <dl className="facts">
              <dt>Language</dt><dd>{h.language || "—"}</dd>
              {h.timezone && <><dt>Time zone</dt><dd>{h.timezone}</dd></>}
              <dt>Communication</dt><dd>{h.preferences || "—"}</dd>
              <dt>Food</dt><dd>{h.dietary || "—"}</dd>
              <dt>Wellbeing check-ins</dt><dd>{h.consent.wellbeingCheckins ? `Opted in · ${h.consent.checkinTimes || "times not set"}` : "Not opted in"}</dd>
              <dt>Updates go to</dt><dd>{h.consent.familyUpdatesTo || "—"}</dd>
            </dl>
          </section>
          <section className="panel escalation">
            <h2>Escalation plan</h2>
            <p>{h.escalation || "Not agreed yet. Agree one with the family before starting senior or wellbeing check-ins."}</p>
          </section>
          <section className="panel">
            <h2>Trusted service providers</h2>
            {h.vendors.length ? (
              <ul className="vendors">
                {h.vendors.map((v) => <li key={v.id}><strong>{v.name}</strong> <span className="muted">· {v.service}</span>{v.phone && <div className="muted small">{v.phone}</div>}{v.notes && <div className="small">{v.notes}</div>}</li>)}
              </ul>
            ) : <Empty>No providers yet.</Empty>}
          </section>
          <div className="span-2 danger-zone">
            {isAdmin && (
              <>
                <span className="muted small grow">
                  {h.assignedTo?.length ? <>Looked after by <strong>{h.assignedTo.map((id) => users.find((u) => u.id === id)?.name ?? "Unknown").join(", ")}</strong></> : "Not assigned to an Amatya yet. Use Edit profile to assign."}
                </span>
                <button className="btn danger ghost small" onClick={del}><Trash2 size={14} /> Remove household</button>
              </>
            )}
          </div>
        </div>
      )}

      {tab === "Tasks" && (
        <section className="panel">
          <div className="panel-head">
            <h2>Tasks</h2>
            <label className="check"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show completed</label>
          </div>
          {STATUSES.filter((s) => showDone || s.id !== "done").map((s) => {
            const list = tasks.filter((t) => t.status === s.id).sort((a, b) => ((a.due ?? "9") < (b.due ?? "9") ? -1 : 1));
            if (!list.length) return null;
            return <div key={s.id}><h3 className="sub">{s.label} <span className="muted">({list.length})</span></h3>{list.map((t) => <TaskRow key={t.id} task={t} showHousehold={false} />)}</div>;
          })}
          {!tasks.some((t) => showDone || t.status !== "done") && <Empty>No open tasks.</Empty>}
        </section>
      )}

      {tab === "Check-ins" && (
        <section className="panel">
          <div className="panel-head"><h2>Check-ins</h2><button className="btn primary small" onClick={() => setModal("checkin")}><Plus size={14} /> Log check-in</button></div>
          {!h.consent.wellbeingCheckins && <p className="fine">This household hasn't opted in to wellbeing check-ins. Only log conversations they've asked for.</p>}
          {checkins.length ? checkins.map((c) => <CheckInItem key={c.id} c={c} showHousehold={false} />) : <Empty>No check-ins yet.</Empty>}
        </section>
      )}

      {tab === "Journal" && (
        <section className="panel">
          <div className="panel-head"><h2>Journal</h2><button className="btn primary small" onClick={() => setModal("log")}><Plus size={14} /> Add note</button></div>
          {logs.length ? logs.map((l) => <LogItem key={l.id} l={l} showHousehold={false} />) : <Empty>Every call, message and visit you note here builds the household's memory.</Empty>}
        </section>
      )}

      {tab === "Meals" && <MealPlanner household={h} />}

      {tab === "Bills & dates" && (
        <section className="panel">
          <div className="panel-head"><h2>Bills, renewals & important dates</h2><button className="btn primary small" onClick={() => setModal("reminder")}><Plus size={14} /> Add</button></div>
          {reminders.length ? reminders.map((r) => <ReminderRow key={r.id} r={r} showHousehold={false} />) : <Empty>No reminders yet.</Empty>}
          <p className="fine">Ticking a repeating item moves it to its next due date.</p>
        </section>
      )}

      {tab === "Daily digest" && <Digest household={h} />}

      {modal === "edit" && <HouseholdForm household={h} onClose={() => setModal(null)} />}
      {modal === "task" && <TaskForm householdId={h.id} onClose={() => setModal(null)} />}
      {modal === "checkin" && <CheckInForm householdId={h.id} onClose={() => setModal(null)} />}
      {modal === "log" && <LogForm householdId={h.id} onClose={() => setModal(null)} />}
      {modal === "reminder" && <ReminderForm householdId={h.id} onClose={() => setModal(null)} />}
    </>
  );
}
