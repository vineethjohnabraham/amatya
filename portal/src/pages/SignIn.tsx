import { useState } from "react";
import { Link } from "react-router-dom";
import { LogIn, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { User } from "../types";

const MIN = 10;

export default function SignIn({ mode, notice, needsCode, onSignedIn }: { mode: "setup" | "signin"; notice?: string; needsCode?: boolean; onSignedIn: (u: User) => void }) {
  const [setupCode, setSetupCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const setup = mode === "setup";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (setup && password !== confirm) return setError("The two passwords don’t match.");
    setBusy(true);
    try {
      const r = await api<{ user: User }>("POST", setup ? "/auth/setup" : "/auth/login", setup ? { name, email, password, setupCode } : { email, password });
      onSignedIn(r.user);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="signin">
      <div className="signin-art">
        <img src="emblem-ivory.svg" alt="AMATYA emblem" />
        <div className="signin-word">AMATYA</div>
        <div className="signin-dev">अमात्य</div>
        <p>Quiet Strength for Busy Lives</p>
      </div>
      <div className="signin-panel">
        <form className="signin-form" onSubmit={submit}>
          <div className="kicker">{setup ? "First-time setup" : "AMATYA Portal"}</div>
          <h1>{setup ? "Create the admin account" : "Sign in"}</h1>
          {setup ? (
            <p className="fine">This is the first account on this portal. As admin you can add Amatyas and decide which households each one looks after.</p>
          ) : (
            notice && <p className="notice">{notice}</p>
          )}
          {setup && needsCode && (
            <label className="field"><span className="field-label">Setup code</span><input required type="password" value={setupCode} onChange={(e) => setSetupCode(e.target.value)} autoComplete="off" /><span className="field-hint">The SETUP_TOKEN you added in your hosting panel. Only needed once.</span></label>
          )}
          {setup && (
            <label className="field"><span className="field-label">Your name</span><input required autoFocus value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
          )}
          <label className="field"><span className="field-label">Email</span><input required type="email" autoFocus={!setup} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
          <label className="field">
            <span className="field-label">Password</span>
            <input required type="password" minLength={setup ? MIN : undefined} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={setup ? "new-password" : "current-password"} />
            {setup && <span className="field-hint">At least {MIN} characters.</span>}
          </label>
          {setup && (
            <label className="field"><span className="field-label">Confirm password</span><input required type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></label>
          )}
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn primary big" disabled={busy}>
            {setup ? <><ShieldCheck size={18} /> Create admin & sign in</> : <><LogIn size={18} /> Sign in</>}
          </button>
          {!setup && <p className="fine">Forgot your password? Ask your admin to set a new one.</p>}
          {!setup && (
            <div className="signin-links">
              <span>New to AMATYA?</span>
              <Link to="/signup?as=family">Sign up your family</Link>
              <Link to="/signup?as=amatya">Become an Amatya</Link>
              <Link to="/about">What is AMATYA?</Link>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
