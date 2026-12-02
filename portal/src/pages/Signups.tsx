import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Home, Inbox, UserPlus, X } from "lucide-react";
import { api } from "../api";
import { useStore } from "../store";
import { Signup, SignupStatus } from "../types";
import { Badge, Empty, Field, Modal, PageHeader } from "../components/ui";
import { fmtDateTime } from "../utils";

const LABELS: Record<string, string> = {
  name: "Name", email: "Email", phone: "Phone / WhatsApp", city: "City", householdName: "Household name", plan: "Plan",
  livesAbroad: "Lives outside India", country: "Country", parentsCity: "Family’s city in India", adults: "Adults", children: "Children",
  seniors: "Seniors", helpWith: "Help with", language: "Language", bestTime: "Best time to call", notes: "Notes",
  languages: "Languages", background: "Background", availability: "Availability", experience: "Experience", motivation: "Why an Amatya",
};
const show = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v ?? "")) || "—";

export default function Signups({ onChanged }: { onChanged?: () => void }) {
  const { reload, refreshUsers } = useStore();
  const [list, setList] = useState<Signup[] | null>(null);
  const [tab, setTab] = useState<SignupStatus>("pending");
  const [error, setError] = useState("");
  const [decline, setDecline] = useState<Signup | null>(null);

  const load = useCallback(async () => {
    try { setList(await api<Signup[]>("GET", "/signups")); } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const approve = async (s: Signup) => {
    const what = s.kind === "family"
      ? `Approve ${s.data.name}'s request? A new household will be created from their details (unassigned until you assign an Amatya).`
      : `Approve ${s.data.name} as an Amatya? Their account will be created and they can sign in with the password they chose.`;
    if (!confirm(what)) return;
    setError("");
    try {
      await api("POST", `/signups/${s.id}/approve`);
      await Promise.all([load(), s.kind === "family" ? reload() : refreshUsers()]);
      onChanged?.();
    } catch (e) { setError((e as Error).message); }
  };

  const counts = (st: SignupStatus) => list?.filter((s) => s.status === st).length ?? 0;
  const shown = (list ?? []).filter((s) => s.status === tab);

  return (
    <>
      <PageHeader kicker="New people" title="Sign-ups" />
      <p className="fine page-note">
        Families who requested the service and people applying to become an Amatya. Check each one, call them, then approve or decline.
        Share the public pages: <Link to="/about">About</Link> · <Link to="/signup">Sign up</Link>.
      </p>
      <div className="seg">
        {(["pending", "approved", "declined"] as SignupStatus[]).map((st) => (
          <button key={st} className={tab === st ? "on" : ""} onClick={() => setTab(st)}>
            {{ pending: "Waiting for review", approved: "Approved", declined: "Declined" }[st]} <span className="count">{counts(st)}</span>
          </button>
        ))}
      </div>
      {error && <div className="form-error" role="alert">{error}</div>}
      {list === null ? <Empty>Loading…</Empty> : shown.length === 0 ? <section className="panel"><Empty icon={<Inbox />}>Nothing here.</Empty></section> : (
        <div className="signup-list">
          {shown.map((s) => (
            <section key={s.id} className="panel signup-card">
              <div className="panel-head">
                <div className="su-title">
                  <span className={"su-icon " + s.kind}>{s.kind === "family" ? <Home size={18} /> : <UserPlus size={18} />}</span>
                  <div>
                    <h2>{String(s.data.name)}</h2>
                    <div className="muted small">{s.kind === "family" ? "Family request" : "Amatya application"} · {s.ref} · {fmtDateTime(s.createdAt)}</div>
                  </div>
                </div>
                {s.status === "pending" ? (
                  <div className="actions">
                    <button className="btn ghost small danger" onClick={() => setDecline(s)}><X size={14} /> Decline</button>
                    <button className="btn primary small" onClick={() => approve(s)}><Check size={14} /> Approve</button>
                  </div>
                ) : (
                  <div className="actions">
                    <Badge tone={s.status === "approved" ? "teal" : "slate"}>{s.status === "approved" ? "Approved" : "Declined"}</Badge>
                    {s.status === "approved" && s.kind === "family" && s.resultId && <Link className="btn ghost small" to={`/households/${s.resultId}`}>Open household</Link>}
                    {s.status === "approved" && s.kind === "amatya" && <Link className="btn ghost small" to="/team">Open Team</Link>}
                  </div>
                )}
              </div>
              <dl className="facts su-facts">
                {Object.entries(s.data).filter(([k]) => k !== "name" && LABELS[k]).filter(([k, v]) => !(k === "country" || k === "parentsCity") || s.data.livesAbroad || v).map(([k, v]) => (
                  <div key={k} className={["notes", "experience", "motivation"].includes(k) ? "wide" : ""}><dt>{LABELS[k]}</dt><dd>{show(v)}</dd></div>
                ))}
              </dl>
              {s.note && <p className="fine"><strong>Review note:</strong> {s.note}</p>}
            </section>
          ))}
        </div>
      )}
      {decline && <DeclineModal s={decline} onClose={() => setDecline(null)} onDone={async () => { setDecline(null); await load(); onChanged?.(); }} />}
    </>
  );
}

function DeclineModal({ s, onClose, onDone }: { s: Signup; onClose: () => void; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await api("POST", `/signups/${s.id}/decline`, { note }); onDone(); } catch (err) { setError((err as Error).message); }
  };
  return (
    <Modal title={`Decline ${String(s.data.name)}?`} onClose={onClose}>
      <form className="form-grid" onSubmit={go}>
        <Field label="Internal note (optional, not shown to them)" span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Outside our pilot cities; revisit in phase 2" /></Field>
        <p className="fine span">They’ll see “Not taken forward” if they check their status. Consider calling them to explain.</p>
        {error && <div className="form-error span">{error}</div>}
        <div className="form-actions span"><span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary">Decline</button></div>
      </form>
    </Modal>
  );
}
