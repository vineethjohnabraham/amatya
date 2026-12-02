import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Home, Pencil, Search, Send, UserPlus } from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import { GuardNotice, guardBlocks } from "../components/ui";
import { api } from "../api";
import { BACKGROUNDS, HELP_AREAS, SignupKind } from "../types";

type Step = "choose" | "form" | "review" | "done";

interface Form {
  name: string; email: string; phone: string; city: string; consent: boolean; website: string;
  // family
  householdName: string; plan: string; livesAbroad: boolean; country: string; parentsCity: string;
  adults: number; children: number; seniors: number; helpWith: string[]; language: string; bestTime: string; notes: string;
  // amatya
  languages: string; background: string; availability: string; experience: string; motivation: string; password: string; confirm: string;
}

const blank = (plan?: string | null): Form => ({
  name: "", email: "", phone: "", city: "", consent: false, website: "",
  householdName: "", plan: ["Lite", "Full", "NRI"].includes(plan ?? "") ? plan! : "Not sure", livesAbroad: plan === "NRI", country: "", parentsCity: "",
  adults: 2, children: 0, seniors: 0, helpWith: [], language: "", bestTime: "", notes: "",
  languages: "", background: BACKGROUNDS[0], availability: "Part-time", experience: "", motivation: "", password: "", confirm: "",
});

export default function SignUp() {
  const [params] = useSearchParams();
  const initialKind = params.get("as") === "family" || params.get("as") === "amatya" ? (params.get("as") as SignupKind) : null;
  const [kind, setKind] = useState<SignupKind | null>(initialKind);
  const [step, setStep] = useState<Step>(initialKind ? "form" : "choose");
  const [f, setF] = useState<Form>(blank(params.get("plan")));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ref, setRef] = useState("");
  const set = (p: Partial<Form>) => setF({ ...f, ...p });

  const freeText = [f.name, f.city, f.householdName, f.country, f.parentsCity, f.language, f.bestTime, f.notes, f.languages, f.experience, f.motivation];
  const blocked = guardBlocks(...freeText);

  const choose = (k: SignupKind) => { setKind(k); setStep("form"); setError(""); window.scrollTo(0, 0); };

  const toReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (kind === "family" && f.helpWith.length === 0) return setError("Please choose at least one area you’d like help with.");
    if (kind === "amatya" && f.password !== f.confirm) return setError("The two passwords don’t match.");
    if (!f.consent) return setError("Please agree to be contacted about your request.");
    setStep("review");
    window.scrollTo(0, 0);
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const body = kind === "family"
        ? { kind, name: f.name, email: f.email, phone: f.phone, city: f.city, consent: f.consent, website: f.website, householdName: f.householdName, plan: f.plan,
            livesAbroad: f.livesAbroad, country: f.country, parentsCity: f.parentsCity, adults: f.adults, children: f.children, seniors: f.seniors,
            helpWith: f.helpWith, language: f.language, bestTime: f.bestTime, notes: f.notes }
        : { kind, name: f.name, email: f.email, phone: f.phone, city: f.city, consent: f.consent, website: f.website, languages: f.languages,
            background: f.background, availability: f.availability, experience: f.experience, motivation: f.motivation, password: f.password };
      const r = await api<{ ref: string }>("POST", "/signups", body);
      setRef(r.ref);
      setStep("done");
      setF({ ...f, password: "", confirm: "" });
      window.scrollTo(0, 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="signup-wrap">
        {step !== "done" && (
          <ol className="progress" aria-label="Sign-up steps">
            {(["choose", "form", "review"] as Step[]).map((s, i) => (
              <li key={s} className={step === s ? "on" : (["choose", "form", "review"].indexOf(step) > i ? "done" : "")}>
                <span>{i + 1}</span>{["Who you are", "Your details", "Check & send"][i]}
              </li>
            ))}
          </ol>
        )}

        {/* ------------------------------------------------ step 1 */}
        {step === "choose" && (
          <section>
            <h1>Join AMATYA</h1>
            <p className="lead dark">Tell us who you are, and we’ll ask only what we need.</p>
            <div className="choose-grid">
              <button className="choose-card" onClick={() => choose("family")}>
                <Home size={34} />
                <h2>I’m a family</h2>
                <p>I’d like an Amatya to help run our household, look after my parents, or both, in India or from abroad.</p>
                <span className="choose-go">Request the service <ArrowRight size={16} /></span>
              </button>
              <button className="choose-card" onClick={() => choose("amatya")}>
                <UserPlus size={34} />
                <h2>I want to become an Amatya</h2>
                <p>I’m organised, warm and dependable, and I’d like flexible, respected work helping families.</p>
                <span className="choose-go">Apply now <ArrowRight size={16} /></span>
              </button>
            </div>
            <StatusCheck />
          </section>
        )}

        {/* ------------------------------------------------ step 2 */}
        {step === "form" && kind && (
          <section>
            <button className="back-link" onClick={() => { setStep("choose"); setError(""); }}><ArrowLeft size={16} /> Change</button>
            <h1>{kind === "family" ? "Tell us about your family" : "Apply to become an Amatya"}</h1>
            <p className="lead dark">{kind === "family" ? "Takes about three minutes. You’ll check everything on the next screen before it’s sent." : "Takes about five minutes. You’ll check everything on the next screen before it’s sent."}</p>

            <form className="signup-form" onSubmit={toReview}>
              <fieldset>
                <legend>About you</legend>
                <div className="grid2">
                  <label className="field"><span className="field-label">Full name *</span><input required minLength={2} value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" /></label>
                  <label className="field"><span className="field-label">Email *</span><input required type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" /></label>
                  <label className="field"><span className="field-label">Phone / WhatsApp *</span><input required value={f.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+91 98450 12345" autoComplete="tel" /></label>
                  <label className="field"><span className="field-label">{kind === "family" && f.livesAbroad ? "City you live in *" : "City *"}</span><input required value={f.city} onChange={(e) => set({ city: e.target.value })} autoComplete="address-level2" /></label>
                </div>
              </fieldset>

              {kind === "family" ? (
                <>
                  <fieldset>
                    <legend>Your household</legend>
                    <label className="check big"><input type="checkbox" checked={f.livesAbroad} onChange={(e) => set({ livesAbroad: e.target.checked, plan: e.target.checked && f.plan === "Not sure" ? "NRI" : f.plan })} /> I live outside India and want help for my family in India</label>
                    {f.livesAbroad && (
                      <div className="grid2">
                        <label className="field"><span className="field-label">Country you live in *</span><input required value={f.country} onChange={(e) => set({ country: e.target.value })} placeholder="e.g. UAE" /></label>
                        <label className="field"><span className="field-label">Your family’s city in India *</span><input required value={f.parentsCity} onChange={(e) => set({ parentsCity: e.target.value })} placeholder="e.g. Kochi" /></label>
                      </div>
                    )}
                    <div className="grid2">
                      <label className="field"><span className="field-label">Household name (optional)</span><input value={f.householdName} onChange={(e) => set({ householdName: e.target.value })} placeholder="e.g. Iyer family" /></label>
                      <label className="field"><span className="field-label">Preferred language(s)</span><input value={f.language} onChange={(e) => set({ language: e.target.value })} placeholder="e.g. Tamil, English" /></label>
                    </div>
                    <div className="grid3">
                      <Counter label="Adults" value={f.adults} onChange={(v) => set({ adults: v })} />
                      <Counter label="Children" value={f.children} onChange={(v) => set({ children: v })} />
                      <Counter label="Seniors (65+)" value={f.seniors} onChange={(v) => set({ seniors: v })} />
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>What would you like help with? *</legend>
                    <div className="chips">
                      {HELP_AREAS.map((h) => (
                        <label key={h} className={"assign-chip" + (f.helpWith.includes(h) ? " on" : "")}>
                          <input type="checkbox" checked={f.helpWith.includes(h)} onChange={() => set({ helpWith: f.helpWith.includes(h) ? f.helpWith.filter((x) => x !== h) : [...f.helpWith, h] })} />
                          {h}
                        </label>
                      ))}
                    </div>
                    <div className="grid2">
                      <label className="field"><span className="field-label">Plan you’re interested in</span>
                        <select value={f.plan} onChange={(e) => set({ plan: e.target.value })}>
                          <option>Not sure</option><option value="Lite">Lite · ₹2,999/month</option><option value="Full">Full · ₹5,999/month</option><option value="NRI">NRI · from ₹7,500/month</option>
                        </select>
                      </label>
                      <label className="field"><span className="field-label">Best time to call you</span><input value={f.bestTime} onChange={(e) => set({ bestTime: e.target.value })} placeholder="e.g. Weekday evenings" /></label>
                    </div>
                    <label className="field"><span className="field-label">Anything else we should know?</span><textarea rows={3} maxLength={1000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Allergies, a parent’s routine, what feels most overwhelming right now…" /></label>
                  </fieldset>
                </>
              ) : (
                <>
                  <fieldset>
                    <legend>Your background</legend>
                    <div className="grid2">
                      <label className="field"><span className="field-label">Languages you speak *</span><input required value={f.languages} onChange={(e) => set({ languages: e.target.value })} placeholder="e.g. Kannada, English, Hindi" /></label>
                      <label className="field"><span className="field-label">Which describes you best?</span>
                        <select value={f.background} onChange={(e) => set({ background: e.target.value })}>{BACKGROUNDS.map((b) => <option key={b}>{b}</option>)}</select>
                      </label>
                      <label className="field"><span className="field-label">Availability</span>
                        <select value={f.availability} onChange={(e) => set({ availability: e.target.value })}><option>Part-time</option><option>Full-time</option></select>
                      </label>
                    </div>
                    <label className="field"><span className="field-label">Relevant experience</span><textarea rows={3} maxLength={1500} value={f.experience} onChange={(e) => set({ experience: e.target.value })} placeholder="Running a household, teaching, administration, caring for family…" /></label>
                    <label className="field"><span className="field-label">Why would you like to be an Amatya? *</span><textarea required minLength={20} rows={4} maxLength={1500} value={f.motivation} onChange={(e) => set({ motivation: e.target.value })} /></label>
                  </fieldset>
                  <fieldset>
                    <legend>Choose a password</legend>
                    <p className="fine">You’ll use this to sign in once your application is approved.</p>
                    <div className="grid2">
                      <label className="field"><span className="field-label">Password *</span><input required type="password" minLength={10} value={f.password} onChange={(e) => set({ password: e.target.value })} autoComplete="new-password" /><span className="field-hint">At least 10 characters.</span></label>
                      <label className="field"><span className="field-label">Confirm password *</span><input required type="password" value={f.confirm} onChange={(e) => set({ confirm: e.target.value })} autoComplete="new-password" /></label>
                    </div>
                  </fieldset>
                </>
              )}

              {/* Honeypot: hidden from people, tempting for bots */}
              <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set({ website: e.target.value })} /></label>

              <label className="check consent"><input type="checkbox" checked={f.consent} onChange={(e) => set({ consent: e.target.checked })} /> I agree that AMATYA may contact me by phone, WhatsApp and email about this request, and store these details to process it. *</label>
              <GuardNotice texts={freeText} />
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="form-actions">
                <span className="grow" />
                <button className="btn primary big" disabled={blocked}>Review my details <ArrowRight size={18} /></button>
              </div>
            </form>
          </section>
        )}

        {/* ------------------------------------------------ step 3 */}
        {step === "review" && kind && (
          <section>
            <h1>Check your details</h1>
            <p className="lead dark">Please make sure everything is right. Nothing has been sent yet.</p>
            <div className="review">
              <ReviewGroup title="About you" onEdit={() => setStep("form")} rows={[["Name", f.name], ["Email", f.email], ["Phone / WhatsApp", f.phone], ["City", f.city]]} />
              {kind === "family" ? (
                <>
                  <ReviewGroup title="Your household" onEdit={() => setStep("form")} rows={[
                    ["Lives outside India", f.livesAbroad ? `Yes, in ${f.country}` : "No"],
                    ...(f.livesAbroad ? [["Family’s city in India", f.parentsCity] as [string, string]] : []),
                    ["Household name", f.householdName || "—"],
                    ["People", `${f.adults} adults · ${f.children} children · ${f.seniors} seniors`],
                    ["Preferred language", f.language || "—"],
                  ]} />
                  <ReviewGroup title="Help & plan" onEdit={() => setStep("form")} rows={[
                    ["Help with", f.helpWith.join(", ")], ["Plan", f.plan], ["Best time to call", f.bestTime || "—"], ["Notes", f.notes || "—"],
                  ]} />
                </>
              ) : (
                <ReviewGroup title="Your background" onEdit={() => setStep("form")} rows={[
                  ["Languages", f.languages], ["Background", f.background], ["Availability", f.availability],
                  ["Experience", f.experience || "—"], ["Why an Amatya", f.motivation], ["Password", "•••••••••• (set)"],
                ]} />
              )}
            </div>
            <p className="fine">By sending, you agree we may contact you about this request. We never ask for OTPs, PINs or bank details.</p>
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="form-actions">
              <button className="btn ghost big" onClick={() => setStep("form")}><Pencil size={16} /> Edit details</button>
              <span className="grow" />
              <button className="btn gold big" onClick={submit} disabled={busy}><Send size={16} /> {busy ? "Sending…" : kind === "family" ? "Send request" : "Send application"}</button>
            </div>
          </section>
        )}

        {/* ------------------------------------------------ done */}
        {step === "done" && (
          <section className="done">
            <CheckCircle2 size={56} className="done-icon" />
            <h1>Thank you, {f.name.split(" ")[0]}!</h1>
            <p className="lead dark">{kind === "family" ? "Your request has been received." : "Your application has been received."}</p>
            <div className="ref-box">
              <span>Your reference</span>
              <strong>{ref}</strong>
              <button className="btn ghost small" onClick={() => navigator.clipboard.writeText(ref)}>Copy</button>
            </div>
            <p>Keep this reference. With it and your email ({f.email}) you can check your status on the sign-up page at any time.</p>
            <h2>What happens next</h2>
            <ol className="next-steps">
              {kind === "family" ? (
                <>
                  <li>Our team reviews your request, usually within two working days.</li>
                  <li>We call you{f.bestTime ? ` (${f.bestTime})` : ""} to understand your household and agree what your Amatya will handle.</li>
                  <li>You meet your Amatya in a three-way introduction call.</li>
                </>
              ) : (
                <>
                  <li>Our team reviews your application, usually within a week.</li>
                  <li>We invite you to a conversation, then verify your identity and references.</li>
                  <li>Once approved, you sign in with your email and the password you chose, and start training.</li>
                </>
              )}
            </ol>
            <div className="hero-cta"><Link to="/about" className="btn primary">Back to AMATYA</Link></div>
          </section>
        )}
      </div>
    </PublicLayout>
  );
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="counter">
        <button type="button" onClick={() => onChange(Math.max(0, value - 1))} aria-label={`Fewer ${label}`}>−</button>
        <span aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(20, value + 1))} aria-label={`More ${label}`}>+</button>
      </div>
    </div>
  );
}

function ReviewGroup({ title, rows, onEdit }: { title: string; rows: [string, string][]; onEdit: () => void }) {
  return (
    <div className="review-group">
      <div className="review-head"><h2>{title}</h2><button className="btn ghost small" onClick={onEdit}><Pencil size={14} /> Edit</button></div>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  );
}

function StatusCheck() {
  const [ref, setRef] = useState("");
  const [email, setEmail] = useState("");
  const [res, setRes] = useState<null | { ok: true; status: string; kind: string; name: string; submittedAt: string } | { ok: false; msg: string }>(null);
  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const r = await api<{ status: string; kind: string; name: string; submittedAt: string }>("GET", `/signups/status?ref=${encodeURIComponent(ref.trim())}&email=${encodeURIComponent(email.trim())}`);
      setRes({ ok: true, ...r });
    } catch (err) {
      setRes({ ok: false, msg: (err as Error).message });
    }
  };
  const label = { pending: "Received, under review", approved: "Approved", declined: "Not taken forward" } as Record<string, string>;
  return (
    <div className="status-check">
      <h2><Search size={18} /> Already signed up? Check your status</h2>
      <form onSubmit={check} className="status-form">
        <input required placeholder="Reference, e.g. AMT-7K2QX9" value={ref} onChange={(e) => setRef(e.target.value)} aria-label="Reference" />
        <input required type="email" placeholder="Email you used" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
        <button className="btn primary">Check</button>
      </form>
      {res && (res.ok ? (
        <div className={"status-result " + res.status}>
          <strong>{label[res.status] ?? res.status}</strong>
          <span>{res.name} · {res.kind === "family" ? "Family request" : "Amatya application"} · sent {new Date(res.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
          {res.status === "approved" && res.kind === "amatya" && <span>You can now <Link to="/signin">sign in</Link> with your email and chosen password.</span>}
          {res.status === "approved" && res.kind === "family" && <span>Welcome aboard! We’ll be in touch to introduce your Amatya.</span>}
        </div>
      ) : <div className="form-error">{res.msg}</div>)}
    </div>
  );
}
