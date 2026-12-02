import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Check, Flag, Hourglass, MessageCircle, Phone, Repeat2, StickyNote, Truck, Home, AlertTriangle } from "lucide-react";
import { useStore } from "../store";
import { CheckIn, LogEntry, Reminder, Task } from "../types";
import { addDays, addMonths, daysBetween, fmtDateTime, inr, relDue, today } from "../utils";
import { Badge, CAT_TONE, Mood } from "./ui";
import { ReminderForm, TaskForm } from "./forms";

export function TaskRow({ task, showHousehold = true }: { task: Task; showHousehold?: boolean }) {
  const { state, upsert } = useStore();
  const [edit, setEdit] = useState(false);
  const hh = state.households.find((h) => h.id === task.householdId);
  const vendor = hh?.vendors.find((v) => v.id === task.vendorId);
  const done = task.status === "done";
  const overdue = !done && task.due && daysBetween(today(), task.due) < 0;
  const awaiting = task.needsApproval && !task.approved && !done;
  const toggle = () =>
    upsert("tasks", { ...task, status: done ? "todo" : "done", completedAt: done ? undefined : new Date().toISOString() });
  return (
    <>
      <div className={"task-row" + (done ? " done" : "")}>
        <button className={"tick" + (done ? " on" : "")} onClick={toggle} aria-label={done ? "Mark not done" : "Mark done"}>
          {done && <Check size={14} />}
        </button>
        <button className="task-main" onClick={() => setEdit(true)}>
          <span className="task-title">
            {task.priority === "high" && !done && <span className="prio" title="High priority">!</span>}
            {task.title}
          </span>
          <span className="task-meta">
            {showHousehold && hh && <span className="hh-chip">{hh.name}</span>}
            <Badge tone={CAT_TONE[task.category]}>{task.category}</Badge>
            {task.status === "waiting" && <Badge tone="slate"><Hourglass size={11} /> Waiting</Badge>}
            {task.status === "in_progress" && <Badge tone="sky">In progress</Badge>}
            {awaiting && <Badge tone="verm-solid">Needs approval</Badge>}
            {task.needsApproval && task.approved && !done && <Badge tone="teal">Approved</Badge>}
            {vendor && <span className="muted small"><Truck size={12} /> {vendor.name}</span>}
          </span>
        </button>
        {task.due && <span className={"due" + (overdue ? " overdue" : "")}>{done ? "Done" : relDue(task.due)}</span>}
      </div>
      {edit && <TaskForm task={task} onClose={() => setEdit(false)} />}
    </>
  );
}

export function completeReminder(r: Reminder): Reminder {
  if (r.repeat === "none") return { ...r, done: true };
  const next = r.repeat === "weekly" ? addDays(r.due, 7) : r.repeat === "monthly" ? addMonths(r.due, 1) : addMonths(r.due, 12);
  return { ...r, due: next, done: false };
}

export function ReminderRow({ r, showHousehold = true }: { r: Reminder; showHousehold?: boolean }) {
  const { state, upsert } = useStore();
  const [edit, setEdit] = useState(false);
  const hh = state.households.find((h) => h.id === r.householdId);
  const overdue = !r.done && daysBetween(today(), r.due) < 0;
  return (
    <>
      <div className={"task-row" + (r.done ? " done" : "")}>
        <button className={"tick" + (r.done ? " on" : "")} onClick={() => upsert("reminders", r.done ? { ...r, done: false } : completeReminder(r))}
          aria-label="Mark handled" title={r.repeat !== "none" ? "Mark handled — moves to the next due date" : "Mark handled"}>
          {r.done && <Check size={14} />}
        </button>
        <button className="task-main" onClick={() => setEdit(true)}>
          <span className="task-title">{r.title}</span>
          <span className="task-meta">
            {showHousehold && hh && <span className="hh-chip">{hh.name}</span>}
            <Badge tone="navy"><CalendarClock size={11} /> {r.kind}</Badge>
            {r.repeat !== "none" && <span className="muted small"><Repeat2 size={12} /> {r.repeat}</span>}
            {r.amount != null && <span className="muted small">{inr(r.amount)}</span>}
          </span>
        </button>
        <span className={"due" + (overdue ? " overdue" : "")}>{r.done ? "Handled" : relDue(r.due)}</span>
      </div>
      {edit && <ReminderForm reminder={r} onClose={() => setEdit(false)} />}
    </>
  );
}

export function CheckInItem({ c, showHousehold = true }: { c: CheckIn; showHousehold?: boolean }) {
  const { state, upsert } = useStore();
  const hh = state.households.find((h) => h.id === c.householdId);
  const m = hh?.members.find((x) => x.id === c.memberId);
  return (
    <div className={"entry" + (c.flag ? " flagged" : "")}>
      <div className="entry-head">
        <Mood value={c.mood} />
        <strong>{c.type}</strong>
        {m && <span className="muted">with {m.name}</span>}
        {showHousehold && hh && <Link to={`/households/${hh.id}`} className="hh-chip">{hh.name}</Link>}
        <span className="grow" />
        <button className={"flag-btn" + (c.flag ? " on" : "")} onClick={() => upsert("checkins", { ...c, flag: !c.flag })} aria-label={c.flag ? "Clear flag" : "Flag"} title={c.flag ? "Clear flag" : "Flag for attention"}>
          <Flag size={14} />
        </button>
        <span className="muted small">{fmtDateTime(c.date)}</span>
      </div>
      <p>{c.summary}</p>
    </div>
  );
}

const LOG_ICON = { Note: StickyNote, Call: Phone, WhatsApp: MessageCircle, Visit: Home, Vendor: Truck, Escalation: AlertTriangle };

export function LogItem({ l, showHousehold = true }: { l: LogEntry; showHousehold?: boolean }) {
  const { state } = useStore();
  const hh = state.households.find((h) => h.id === l.householdId);
  const Icon = LOG_ICON[l.kind];
  return (
    <div className={"entry" + (l.kind === "Escalation" ? " flagged" : "")}>
      <div className="entry-head">
        <span className="log-icon"><Icon size={14} /></span>
        <strong>{l.kind}</strong>
        {showHousehold && hh && <Link to={`/households/${hh.id}`} className="hh-chip">{hh.name}</Link>}
        <span className="grow" />
        <span className="muted small">{fmtDateTime(l.date)}</span>
      </div>
      <p>{l.text}</p>
    </div>
  );
}
