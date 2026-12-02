import { useState } from "react";
import { useStore } from "../store";
import { useAuth } from "../auth";
import {
  CATEGORIES, CHECKIN_TYPES, CheckIn, Household, LOG_KINDS, LogEntry, Member, REMINDER_KINDS, Reminder, STATUSES, Task, Vendor,
} from "../types";
import { today, uid } from "../utils";
import { Field, GuardNotice, Modal, guardBlocks } from "./ui";

function HouseholdSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { state } = useStore();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="" disabled>Choose a household…</option>
      {state.households.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
    </select>
  );
}

// ---------------------------------------------------------------- Task
export function TaskForm({ task, householdId, onClose }: { task?: Task; householdId?: string; onClose: () => void }) {
  const { state, upsert, remove } = useStore();
  const [t, setT] = useState<Task>(
    task ?? {
      id: uid(), householdId: householdId ?? "", title: "", category: "Household", status: "todo", priority: "normal",
      due: today(), needsApproval: false, notes: "", createdAt: new Date().toISOString(),
    }
  );
  const set = (p: Partial<Task>) => setT({ ...t, ...p });
  const vendors = state.households.find((h) => h.id === t.householdId)?.vendors ?? [];
  const blocked = guardBlocks(t.title, t.notes);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) return;
    const done = t.status === "done";
    upsert("tasks", { ...t, completedAt: done ? t.completedAt ?? new Date().toISOString() : undefined });
    onClose();
  };
  return (
    <Modal title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form onSubmit={save} className="form-grid">
        <Field label="What needs doing" span><input autoFocus required value={t.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Book plumber for bathroom leak" /></Field>
        <Field label="Household"><HouseholdSelect value={t.householdId} onChange={(v) => set({ householdId: v, vendorId: undefined })} /></Field>
        <Field label="Category">
          <select value={t.category} onChange={(e) => set({ category: e.target.value as Task["category"] })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select value={t.status} onChange={(e) => set({ status: e.target.value as Task["status"] })}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Priority">
          <select value={t.priority} onChange={(e) => set({ priority: e.target.value as Task["priority"] })}>
            <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
          </select>
        </Field>
        <Field label="Due"><input type="date" value={t.due ?? ""} onChange={(e) => set({ due: e.target.value || undefined })} /></Field>
        <Field label="Follow up on" hint="When to chase the vendor or family"><input type="date" value={t.followUp ?? ""} onChange={(e) => set({ followUp: e.target.value || undefined })} /></Field>
        <Field label="Service provider">
          <select value={t.vendorId ?? ""} onChange={(e) => set({ vendorId: e.target.value || undefined })}>
            <option value="">— None —</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.service}</option>)}
          </select>
        </Field>
        <div className="field checks">
          <label className="check"><input type="checkbox" checked={t.needsApproval} onChange={(e) => set({ needsApproval: e.target.checked, approved: e.target.checked ? t.approved : undefined })} /> Needs family approval (purchases, bookings)</label>
          {t.needsApproval && <label className="check"><input type="checkbox" checked={!!t.approved} onChange={(e) => set({ approved: e.target.checked })} /> Family has approved</label>}
        </div>
        <Field label="Notes" span><textarea rows={3} value={t.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Context, quotes, what was agreed…" /></Field>
        <div className="span"><GuardNotice texts={[t.title, t.notes]} /></div>
        <div className="form-actions span">
          {task && <button type="button" className="btn danger ghost" onClick={() => { remove("tasks", t.id); onClose(); }}>Delete</button>}
          <span className="grow" />
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={blocked}>Save task</button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Check-in
export function CheckInForm({ householdId, onClose }: { householdId?: string; onClose: () => void }) {
  const { state, upsert } = useStore();
  const [c, setC] = useState<CheckIn>({ id: uid(), householdId: householdId ?? "", type: "Morning", date: new Date().toISOString(), summary: "", flag: false });
  const set = (p: Partial<CheckIn>) => setC({ ...c, ...p });
  const hh = state.households.find((h) => h.id === c.householdId);
  const blocked = guardBlocks(c.summary);
  return (
    <Modal title="Log a check-in" onClose={onClose}>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (!blocked) { upsert("checkins", c); onClose(); } }}>
        <Field label="Household"><HouseholdSelect value={c.householdId} onChange={(v) => set({ householdId: v, memberId: undefined })} /></Field>
        <Field label="With">
          <select value={c.memberId ?? ""} onChange={(e) => set({ memberId: e.target.value || undefined })}>
            <option value="">— Choose —</option>
            {hh?.members.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.relation})</option>)}
          </select>
        </Field>
        <Field label="Type">
          <select value={c.type} onChange={(e) => set({ type: e.target.value as CheckIn["type"] })}>{CHECKIN_TYPES.map((x) => <option key={x}>{x}</option>)}</select>
        </Field>
        <div className="field">
          <span className="field-label">How are they feeling?</span>
          <div className="mood-pick">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} className={c.mood === n ? "on" : ""} onClick={() => set({ mood: n })} aria-label={`Mood ${n}`}>
                {["😟", "🙁", "😐", "🙂", "😄"][n - 1]}
              </button>
            ))}
          </div>
        </div>
        <Field label="What did you talk about?" span><textarea required rows={4} value={c.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="Key points, anything to follow up, how they sounded…" /></Field>
        <label className="check span flag"><input type="checkbox" checked={c.flag} onChange={(e) => set({ flag: e.target.checked })} /> Flag for attention (follow the household's escalation plan)</label>
        {c.flag && hh && <div className="span escalation-note"><strong>Escalation plan:</strong> {hh.escalation}</div>}
        <div className="span"><GuardNotice texts={[c.summary]} /></div>
        <p className="span fine">Supportive companionship only — not therapy, diagnosis or medical advice.</p>
        <div className="form-actions span"><span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={blocked}>Save check-in</button></div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Journal
export function LogForm({ householdId, onClose }: { householdId?: string; onClose: () => void }) {
  const { upsert } = useStore();
  const [l, setL] = useState<LogEntry>({ id: uid(), householdId: householdId ?? "", date: new Date().toISOString(), kind: "Note", text: "" });
  const blocked = guardBlocks(l.text);
  return (
    <Modal title="Add to journal" onClose={onClose}>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (!blocked) { upsert("logs", l); onClose(); } }}>
        <Field label="Household"><HouseholdSelect value={l.householdId} onChange={(v) => setL({ ...l, householdId: v })} /></Field>
        <Field label="Type"><select value={l.kind} onChange={(e) => setL({ ...l, kind: e.target.value as LogEntry["kind"] })}>{LOG_KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
        <Field label="Note" span><textarea autoFocus required rows={4} value={l.text} onChange={(e) => setL({ ...l, text: e.target.value })} placeholder="What happened, who said what, what's next…" /></Field>
        <div className="span"><GuardNotice texts={[l.text]} /></div>
        <div className="form-actions span"><span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={blocked}>Save note</button></div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Reminder
export function ReminderForm({ reminder, householdId, onClose }: { reminder?: Reminder; householdId?: string; onClose: () => void }) {
  const { upsert, remove } = useStore();
  const [r, setR] = useState<Reminder>(reminder ?? { id: uid(), householdId: householdId ?? "", title: "", kind: "Bill", due: today(), repeat: "monthly", done: false });
  const set = (p: Partial<Reminder>) => setR({ ...r, ...p });
  const blocked = guardBlocks(r.title, r.notes);
  return (
    <Modal title={reminder ? "Edit reminder" : "New bill, renewal or date"} onClose={onClose}>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (!blocked) { upsert("reminders", r); onClose(); } }}>
        <Field label="Title" span><input autoFocus required value={r.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. BESCOM electricity bill" /></Field>
        <Field label="Household"><HouseholdSelect value={r.householdId} onChange={(v) => set({ householdId: v })} /></Field>
        <Field label="Kind"><select value={r.kind} onChange={(e) => set({ kind: e.target.value as Reminder["kind"] })}>{REMINDER_KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
        <Field label="Due"><input type="date" required value={r.due} onChange={(e) => set({ due: e.target.value })} /></Field>
        <Field label="Repeats">
          <select value={r.repeat} onChange={(e) => set({ repeat: e.target.value as Reminder["repeat"] })}>
            <option value="none">Does not repeat</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option>
          </select>
        </Field>
        <Field label="Amount (₹, optional)"><input type="number" min={0} value={r.amount ?? ""} onChange={(e) => set({ amount: e.target.value ? Number(e.target.value) : undefined })} /></Field>
        <Field label="Notes" span hint="Never store account numbers or login details."><input value={r.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} /></Field>
        <div className="span"><GuardNotice texts={[r.title, r.notes ?? ""]} /></div>
        <div className="form-actions span">
          {reminder && <button type="button" className="btn danger ghost" onClick={() => { remove("reminders", r.id); onClose(); }}>Delete</button>}
          <span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={blocked}>Save</button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Household
export function blankHousehold(): Household {
  return {
    id: uid(), name: "", city: "", language: "English", plan: "Full", members: [], preferences: "", dietary: "",
    consent: { wellbeingCheckins: false, checkinTimes: "", familyUpdatesTo: "" }, escalation: "", vendors: [], createdAt: new Date().toISOString(),
  };
}

export function HouseholdForm({ household, onClose, onSaved }: { household?: Household; onClose: () => void; onSaved?: (id: string) => void }) {
  const { upsert, users } = useStore();
  const { isAdmin } = useAuth();
  const [h, setH] = useState<Household>(household ?? blankHousehold());
  const amatyas = users.filter((u) => u.role === "amatya" && (u.active || h.assignedTo?.includes(u.id)));
  const toggleAssign = (id: string) =>
    set({ assignedTo: h.assignedTo?.includes(id) ? h.assignedTo.filter((x) => x !== id) : [...(h.assignedTo ?? []), id] });
  const set = (p: Partial<Household>) => setH({ ...h, ...p });
  const setMember = (i: number, p: Partial<Member>) => set({ members: h.members.map((m, j) => (j === i ? { ...m, ...p } : m)) });
  const setVendor = (i: number, p: Partial<Vendor>) => set({ vendors: h.vendors.map((v, j) => (j === i ? { ...v, ...p } : v)) });
  const texts = [h.preferences, h.dietary, h.escalation, ...h.members.map((m) => m.notes ?? ""), ...h.vendors.map((v) => v.notes ?? "")];
  const blocked = guardBlocks(...texts);
  return (
    <Modal title={household ? "Edit household profile" : "Onboard a new household"} onClose={onClose} wide>
      <form className="form-grid three" onSubmit={(e) => { e.preventDefault(); if (!blocked) { upsert("households", h); onSaved?.(h.id); onClose(); } }}>
        <h3 className="span">Basics</h3>
        <Field label="Household name"><input autoFocus required value={h.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Iyer family" /></Field>
        <Field label="City"><input value={h.city} onChange={(e) => set({ city: e.target.value })} /></Field>
        <Field label="Plan"><select value={h.plan} onChange={(e) => set({ plan: e.target.value as Household["plan"] })}><option>Lite</option><option>Full</option><option>NRI</option></select></Field>
        <Field label="Preferred language(s)"><input value={h.language} onChange={(e) => set({ language: e.target.value })} /></Field>
        {h.plan === "NRI" && <Field label="Family time zone"><input value={h.timezone ?? ""} onChange={(e) => set({ timezone: e.target.value })} placeholder="e.g. Asia/Dubai" /></Field>}

        {isAdmin && (
          <>
            <h3 className="span">Assigned Amatya</h3>
            {amatyas.length ? (
              <div className="assign span">
                {amatyas.map((u) => (
                  <label key={u.id} className={"assign-chip" + (h.assignedTo?.includes(u.id) ? " on" : "")}>
                    <input type="checkbox" checked={!!h.assignedTo?.includes(u.id)} onChange={() => toggleAssign(u.id)} />
                    {u.name}{!u.active && " (deactivated)"}
                  </label>
                ))}
              </div>
            ) : <p className="fine span">No Amatya accounts yet. Add people on the Team page.</p>}
          </>
        )}

        <h3 className="span">Family members</h3>
        {h.members.map((m, i) => (
          <div className="row-edit span" key={m.id}>
            <input placeholder="Name" value={m.name} onChange={(e) => setMember(i, { name: e.target.value })} />
            <input placeholder="Relation" value={m.relation} onChange={(e) => setMember(i, { relation: e.target.value })} />
            <select value={m.role} onChange={(e) => setMember(i, { role: e.target.value as Member["role"] })}><option value="adult">Adult</option><option value="child">Child</option><option value="senior">Senior</option></select>
            <input placeholder="Phone" value={m.phone ?? ""} onChange={(e) => setMember(i, { phone: e.target.value })} />
            <input placeholder="Notes" value={m.notes ?? ""} onChange={(e) => setMember(i, { notes: e.target.value })} />
            <button type="button" className="icon-btn" aria-label="Remove member" onClick={() => set({ members: h.members.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn ghost small span-start" onClick={() => set({ members: [...h.members, { id: uid(), name: "", relation: "", role: "adult" }] })}>+ Add member</button>

        <h3 className="span">Preferences & consent</h3>
        <Field label="Communication preferences" span><textarea rows={2} value={h.preferences} onChange={(e) => set({ preferences: e.target.value })} /></Field>
        <Field label="Food & dietary needs" span><textarea rows={2} value={h.dietary} onChange={(e) => set({ dietary: e.target.value })} placeholder="Allergies, restrictions, cuisine…" /></Field>
        <div className="field checks"><label className="check"><input type="checkbox" checked={h.consent.wellbeingCheckins} onChange={(e) => set({ consent: { ...h.consent, wellbeingCheckins: e.target.checked } })} /> Opted in to wellbeing check-ins</label></div>
        <Field label="Check-in times"><input value={h.consent.checkinTimes} onChange={(e) => set({ consent: { ...h.consent, checkinTimes: e.target.value } })} /></Field>
        <Field label="Family updates go to"><input value={h.consent.familyUpdatesTo} onChange={(e) => set({ consent: { ...h.consent, familyUpdatesTo: e.target.value } })} /></Field>
        <Field label="Escalation plan (agreed with family)" span><textarea rows={3} value={h.escalation} onChange={(e) => set({ escalation: e.target.value })} placeholder="Who to call, in what order, if something seems wrong." /></Field>

        <h3 className="span">Trusted service providers</h3>
        {h.vendors.map((v, i) => (
          <div className="row-edit four span" key={v.id}>
            <input placeholder="Name" value={v.name} onChange={(e) => setVendor(i, { name: e.target.value })} />
            <input placeholder="Service" value={v.service} onChange={(e) => setVendor(i, { service: e.target.value })} />
            <input placeholder="Phone" value={v.phone ?? ""} onChange={(e) => setVendor(i, { phone: e.target.value })} />
            <input placeholder="Notes" value={v.notes ?? ""} onChange={(e) => setVendor(i, { notes: e.target.value })} />
            <button type="button" className="icon-btn" aria-label="Remove provider" onClick={() => set({ vendors: h.vendors.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn ghost small span-start" onClick={() => set({ vendors: [...h.vendors, { id: uid(), name: "", service: "" }] })}>+ Add provider</button>

        <div className="span"><GuardNotice texts={texts} /></div>
        <div className="form-actions span"><span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={blocked}>Save household</button></div>
      </form>
    </Modal>
  );
}
