import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarClock, CheckCircle2, HeartHandshake, ListTodo, Plus, ShieldCheck, Users } from "lucide-react";
import { useStore } from "../store";
import { useAuth } from "../auth";
import { daysBetween, greeting, today } from "../utils";
import { Empty, PageHeader } from "../components/ui";
import { CheckInItem, ReminderRow, TaskRow } from "../components/items";
import { CheckInForm, LogForm, TaskForm } from "../components/forms";

export default function Dashboard() {
  const { state } = useStore();
  const { user } = useAuth();
  const [modal, setModal] = useState<null | "task" | "checkin" | "log">(null);
  const t = today();
  const open = state.tasks.filter((x) => x.status !== "done");
  const dueNow = open
    .filter((x) => x.due && daysBetween(t, x.due) <= 0)
    .sort((a, b) => (a.due! < b.due! ? -1 : 1));
  const overdue = dueNow.filter((x) => daysBetween(t, x.due!) < 0);
  const followUps = open.filter((x) => x.followUp && daysBetween(t, x.followUp) <= 0 && !(x.due && daysBetween(t, x.due) <= 0));
  const approvals = open.filter((x) => x.needsApproval && !x.approved);
  const reminders = state.reminders
    .filter((r) => !r.done && daysBetween(t, r.due) <= 7)
    .sort((a, b) => (a.due < b.due ? -1 : 1));
  const flagged = state.checkins.filter((c) => c.flag).sort((a, b) => (a.date < b.date ? 1 : -1));
  const checkinsToday = new Set(state.checkins.filter((c) => c.date.slice(0, 10) === t).map((c) => c.householdId));
  const pendingCheckins = state.households.filter((h) => h.consent.wellbeingCheckins && !checkinsToday.has(h.id));
  const doneToday = state.tasks.filter((x) => x.completedAt?.slice(0, 10) === t).length;

  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  return (
    <>
      <PageHeader
        kicker={date}
        title={`${greeting()}, ${user.name.split(" ")[0]}`}
        actions={
          <>
            <button className="btn ghost" onClick={() => setModal("log")}>Add note</button>
            <button className="btn ghost" onClick={() => setModal("checkin")}><HeartHandshake size={16} /> Log check-in</button>
            <button className="btn primary" onClick={() => setModal("task")}><Plus size={16} /> New task</button>
          </>
        }
      />

      <div className="stats">
        <Stat icon={<Users />} value={state.households.length} label="Households" to="/households" />
        <Stat icon={<ListTodo />} value={open.length} label="Open tasks" to="/tasks" />
        <Stat icon={<AlertTriangle />} value={overdue.length} label="Overdue" tone={overdue.length ? "warn" : ""} to="/tasks" />
        <Stat icon={<CheckCircle2 />} value={doneToday} label="Done today" tone="good" />
        <Stat icon={<ShieldCheck />} value={approvals.length} label="Awaiting approval" tone={approvals.length ? "gold" : ""} />
      </div>

      <div className="grid-2">
        <section className="panel">
          <h2>Today & overdue</h2>
          {dueNow.length ? dueNow.map((x) => <TaskRow key={x.id} task={x} />) : <Empty>Nothing due today. Lovely.</Empty>}
          {followUps.length > 0 && (
            <>
              <h3 className="sub">Follow-ups due</h3>
              {followUps.map((x) => <TaskRow key={x.id} task={x} />)}
            </>
          )}
        </section>

        <section className="panel">
          <h2>Wellbeing check-ins today</h2>
          {pendingCheckins.length ? (
            <ul className="checkin-due">
              {pendingCheckins.map((h) => (
                <li key={h.id}>
                  <Link to={`/households/${h.id}`}>{h.name}</Link>
                  <span className="muted small">{h.consent.checkinTimes || "As agreed"}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>All opted-in households have been checked in with today.</Empty>}
          <h3 className="sub">Flagged for attention</h3>
          {flagged.length ? flagged.slice(0, 3).map((c) => <CheckInItem key={c.id} c={c} />) : <Empty>No flags. Clear the flag once the escalation is handled.</Empty>}
        </section>

        <section className="panel">
          <h2><CalendarClock size={18} /> Bills, renewals & dates — next 7 days</h2>
          {reminders.length ? reminders.map((r) => <ReminderRow key={r.id} r={r} />) : <Empty>Nothing coming up this week.</Empty>}
        </section>

        <section className="panel">
          <h2>Waiting on family approval</h2>
          {approvals.length ? approvals.map((x) => <TaskRow key={x.id} task={x} />) : <Empty>No approvals pending.</Empty>}
          <p className="fine">Purchases and bookings always need the family's OK. Amatyas never handle OTPs, UPI PINs or banking logins.</p>
        </section>
      </div>

      {modal === "task" && <TaskForm onClose={() => setModal(null)} />}
      {modal === "checkin" && <CheckInForm onClose={() => setModal(null)} />}
      {modal === "log" && <LogForm onClose={() => setModal(null)} />}
    </>
  );
}

function Stat({ icon, value, label, tone = "", to }: { icon: React.ReactNode; value: number; label: string; tone?: string; to?: string }) {
  const body = (
    <>
      <span className="stat-icon">{icon}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </>
  );
  return to ? <Link to={to} className={"stat " + tone}>{body}</Link> : <div className={"stat " + tone}>{body}</div>;
}
