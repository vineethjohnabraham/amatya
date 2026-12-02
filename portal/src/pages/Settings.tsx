import { useRef, useState } from "react";
import { Copy, Download, KeyRound, RotateCcw, Upload, UserPlus } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { useStore } from "../store";
import { AppState, User } from "../types";
import { Field, PageHeader } from "../components/ui";

export default function Settings() {
  const { isAdmin } = useAuth();
  return (
    <>
      <PageHeader kicker="Your workspace" title="Settings" />
      <div className="grid-2">
        <Account />
        <ChangePassword />
        {isAdmin && <Backup />}
        {isAdmin && <DemoAccounts />}
        {isAdmin && <DemoData />}
        <section className="panel trust">
          <h2>Amatya code of trust</h2>
          <ul>
            <li>Never ask for, record or share OTPs, UPI PINs, passwords or card numbers. The portal blocks notes that look like them.</li>
            <li>Purchases and bookings need the family’s approval. Families pay providers directly.</li>
            <li>No medical or financial decisions. Follow each household’s escalation plan.</li>
            <li>Only share updates with the people the family has named.</li>
            <li>Never share your portal password. Sign out on shared devices.</li>
          </ul>
        </section>
      </div>
    </>
  );
}

function Account() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [msg, setMsg] = useState("");
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const r = await api<{ user: User }>("PATCH", "/auth/me", { name });
      setUser(r.user);
      setMsg("Saved.");
    } catch (err) {
      setMsg((err as Error).message);
    }
  };
  return (
    <section className="panel">
      <h2>Your account</h2>
      <form onSubmit={save} className="stack">
        <Field label="Name"><input required value={name} onChange={(e) => { setName(e.target.value); setMsg(""); }} /></Field>
        <Field label="Email (sign-in)"><input value={user.email} disabled /></Field>
        <div className="form-actions"><span className="muted small grow">{msg}</span><button className="btn primary" disabled={name.trim() === user.name}>Save</button></div>
      </form>
    </section>
  );
}

function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) return setMsg({ ok: false, text: "The new passwords don’t match." });
    try {
      await api("POST", "/auth/password", { current, next });
      setCurrent(""); setNext(""); setConfirm("");
      setMsg({ ok: true, text: "Password changed. You’ve been signed out on other devices." });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
  };
  return (
    <section className="panel">
      <h2><KeyRound size={18} /> Change password</h2>
      <form onSubmit={save} className="stack">
        <Field label="Current password"><input required type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" /></Field>
        <Field label="New password" hint="At least 10 characters."><input required type="password" minLength={10} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></Field>
        <Field label="Confirm new password"><input required type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></Field>
        {msg && <div className={msg.ok ? "form-ok" : "form-error"} role="status">{msg.text}</div>}
        <div className="form-actions"><span className="grow" /><button className="btn primary">Change password</button></div>
      </form>
    </section>
  );
}

function Backup() {
  const { replace } = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const importJson = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text()) as Partial<AppState>;
      if (!Array.isArray(data.households) || !Array.isArray(data.tasks)) throw new Error("Not an AMATYA backup");
      if (!confirm(`Replace all household data with ${f.name}? Accounts are kept.`)) return;
      const defaults: AppState = { households: [], tasks: [], checkins: [], logs: [], reminders: [], meals: [] };
      await replace({ ...defaults, ...data });
      setMsg(`Restored ${data.households.length} households from ${f.name}.`);
    } catch (e) {
      setMsg("Couldn’t restore that file: " + (e as Error).message);
    }
  };
  return (
    <section className="panel">
      <h2>Backup & restore</h2>
      <p className="fine">Household data is saved by the AMATYA server in <code>data/amatya.db</code>. Backups include every household. Store them somewhere private.</p>
      <div className="form-actions">
        <button className="btn primary" onClick={() => (window.location.href = "api/export")}><Download size={16} /> Export backup</button>
        <button className="btn ghost" onClick={() => file.current?.click()}><Upload size={16} /> Restore from file</button>
        <input ref={file} type="file" accept="application/json" hidden onChange={(e) => importJson(e.target.files?.[0])} />
      </div>
      {msg && <p className="fine">{msg}</p>}
    </section>
  );
}

function DemoData() {
  const { reset } = useStore();
  return (
    <section className="panel">
      <h2>Demo data</h2>
      <p className="fine">Reload the three fictional demo households. This replaces all household data (accounts are kept, assignments are cleared).</p>
      <button className="btn danger ghost" onClick={() => confirm("Replace all household data with demo data?") && reset()}><RotateCcw size={16} /> Reset to demo data</button>
    </section>
  );
}

interface DemoLogin { name: string; email: string; role: string; password: string; status: string }

/** Admin: create demo logins (or reset their passwords) and show them once. */
function DemoAccounts() {
  const { reload, refreshUsers } = useStore();
  const [result, setResult] = useState<{ accounts: DemoLogin[]; assigned: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const create = async () => {
    if (!confirm("Create the demo logins? If they already exist, their passwords are reset and anyone signed in with them is signed out.")) return;
    setBusy(true); setMsg("");
    try {
      setResult(await api<{ accounts: DemoLogin[]; assigned: string[] }>("POST", "/demo-accounts"));
      await Promise.all([reload(), refreshUsers()]);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const copy = (text: string) => navigator.clipboard?.writeText(text).then(() => setMsg("Copied."), () => undefined);
  const signinUrl = new URL("signin", document.baseURI).href;
  return (
    <section className="panel">
      <h2><UserPlus size={18} /> Demo accounts</h2>
      <p className="fine">Create a <strong>Demo Admin</strong> (sees everything) and a <strong>Demo Amatya</strong> (sees only assigned families) to try the portal. New passwords are made each time and shown <strong>only once</strong>.</p>
      {result && (
        <div className="demo-logins" role="status">
          {result.accounts.map((a) => (
            <div key={a.email} className="demo-login">
              <div className="demo-login-head"><strong>{a.name}</strong> <span className="muted small">{a.role === "admin" ? "Admin" : "Amatya"} · {a.status}</span></div>
              <div className="demo-row"><span className="muted small">Email</span><code>{a.email}</code><button className="btn ghost small" onClick={() => copy(a.email)} aria-label={"Copy email for " + a.name}><Copy size={14} /></button></div>
              <div className="demo-row"><span className="muted small">Password</span><code>{a.password}</code><button className="btn ghost small" onClick={() => copy(a.password)} aria-label={"Copy password for " + a.name}><Copy size={14} /></button></div>
            </div>
          ))}
          <p className="fine">Sign in at <code>{signinUrl}</code> (a private window is easiest). Demo Amatya is assigned: {result.assigned.join(", ") || "no families (load demo data first)"}. Deactivate these on the <strong>Team</strong> page before real families use the portal.</p>
        </div>
      )}
      {msg && <p className="fine">{msg}</p>}
      <div className="form-actions"><span className="grow" /><button className="btn primary" disabled={busy} onClick={create}><UserPlus size={16} /> {result ? "Reset demo passwords" : "Create demo accounts"}</button></div>
    </section>
  );
}
