import { useState } from "react";
import { KeyRound, Plus, UserCheck, UserX } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { useStore } from "../store";
import { Role, User } from "../types";
import { Badge, Empty, Field, Modal, PageHeader } from "../components/ui";

export default function Users() {
  const { user: me } = useAuth();
  const { users, refreshUsers, state } = useStore();
  const [modal, setModal] = useState<null | { kind: "new" } | { kind: "edit"; user: User } | { kind: "password"; user: User }>(null);
  const [error, setError] = useState("");
  const households = (u: User) => state.households.filter((h) => h.assignedTo?.includes(u.id));

  const toggleActive = async (u: User) => {
    setError("");
    try {
      await api("PATCH", `/users/${u.id}`, { active: !u.active });
      await refreshUsers();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <PageHeader kicker="Team" title="Amatyas & admins" actions={<button className="btn primary" onClick={() => setModal({ kind: "new" })}><Plus size={16} /> Add person</button>} />
      <p className="fine page-note">
        <strong>Admins</strong> see every household, add people and assign households. <strong>Amatyas</strong> see only the households assigned to them.
        To assign, open a household and choose <em>Edit profile</em>.
      </p>
      {error && <div className="form-error" role="alert">{error}</div>}
      <section className="panel">
        {users.length === 0 && <Empty>No one yet.</Empty>}
        <div className="user-list">
          {users.map((u) => (
            <div key={u.id} className={"user-row" + (u.active ? "" : " inactive")}>
              <div className={"avatar sm " + (u.role === "admin" ? "" : "senior")}>{u.name.charAt(0)}</div>
              <div className="user-main">
                <div><strong>{u.name}</strong>{u.id === me.id && <span className="muted"> (you)</span>} <Badge tone={u.role === "admin" ? "navy" : "gold"}>{u.role === "admin" ? "Admin" : "Amatya"}</Badge>{!u.active && <Badge tone="slate">Deactivated</Badge>}</div>
                <div className="muted small">{u.email}</div>
                {u.role === "amatya" && (
                  <div className="small">{households(u).length ? households(u).map((h) => h.name).join(" · ") : <span className="muted">No households assigned</span>}</div>
                )}
              </div>
              <div className="user-actions">
                <button className="btn ghost small" onClick={() => setModal({ kind: "edit", user: u })}>Edit</button>
                <button className="btn ghost small" onClick={() => setModal({ kind: "password", user: u })}><KeyRound size={14} /> Set password</button>
                {u.id !== me.id && (
                  <button className={"btn ghost small" + (u.active ? " danger" : "")} onClick={() => toggleActive(u)}>
                    {u.active ? <><UserX size={14} /> Deactivate</> : <><UserCheck size={14} /> Reactivate</>}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
      {modal?.kind === "new" && <PersonForm onClose={() => setModal(null)} />}
      {modal?.kind === "edit" && <PersonForm user={modal.user} onClose={() => setModal(null)} />}
      {modal?.kind === "password" && <SetPassword user={modal.user} onClose={() => setModal(null)} />}
    </>
  );
}

function PersonForm({ user, onClose }: { user?: User; onClose: () => void }) {
  const { refreshUsers } = useStore();
  const { user: me, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "amatya");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (user) {
        const saved = await api<User>("PATCH", `/users/${user.id}`, { name, role });
        if (saved.id === me.id) setUser(saved);
      } else {
        await api("POST", "/users", { name, email, role, password });
      }
      await refreshUsers();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <Modal title={user ? `Edit ${user.name}` : "Add a person"} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <Field label="Name"><input required autoFocus value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Role">
          <select value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={user?.id === me.id}>
            <option value="amatya">Amatya</option>
            <option value="admin">Admin</option>
          </select>
        </Field>
        <Field label="Email (used to sign in)" span><input required type="email" value={email} disabled={!!user} onChange={(e) => setEmail(e.target.value)} autoComplete="off" /></Field>
        {!user && (
          <Field label="Temporary password" span hint="At least 10 characters. Share it with them privately and ask them to change it in Settings.">
            <input required type="password" minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </Field>
        )}
        {error && <div className="form-error span" role="alert">{error}</div>}
        <div className="form-actions span"><span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy}>{user ? "Save" : "Add person"}</button></div>
      </form>
    </Modal>
  );
}

function SetPassword({ user, onClose }: { user: User; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api("PATCH", `/users/${user.id}`, { password });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <Modal title={`Set a new password for ${user.name}`} onClose={onClose}>
      {done ? (
        <>
          <p>Password updated. {user.name} has been signed out everywhere and will need the new password.</p>
          <div className="form-actions"><span className="grow" /><button className="btn primary" onClick={onClose}>Done</button></div>
        </>
      ) : (
        <form className="form-grid" onSubmit={save}>
          <Field label="New password" span hint="At least 10 characters. Share it privately.">
            <input required autoFocus type="password" minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </Field>
          {error && <div className="form-error span" role="alert">{error}</div>}
          <div className="form-actions span"><span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary">Set password</button></div>
        </form>
      )}
    </Modal>
  );
}
