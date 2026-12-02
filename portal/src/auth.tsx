import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api, SIGNED_OUT_EVENT } from "./api";
import { User } from "./types";
import SignIn from "./pages/SignIn";

interface Auth {
  user: User;
  isAdmin: boolean;
  setUser: (u: User) => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Auth | null>(null);

type Phase = { kind: "loading" } | { kind: "error"; message: string } | { kind: "setup"; needsCode: boolean } | { kind: "signin"; notice?: string } | { kind: "ready"; user: User };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const { pathname } = useLocation();

  const check = useCallback(async () => {
    try {
      const s = await api<{ needsSetup: boolean; setupNeedsCode?: boolean; user: User | null }>("GET", "/auth/status");
      setPhase(s.user ? { kind: "ready", user: s.user } : s.needsSetup ? { kind: "setup", needsCode: !!s.setupNeedsCode } : { kind: "signin" });
    } catch (e) {
      setPhase({ kind: "error", message: (e as Error).message });
    }
  }, []);

  useEffect(() => { check(); }, [check]);
  useEffect(() => {
    const onSignedOut = () => setPhase({ kind: "signin", notice: "Your session ended. Please sign in again." });
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  if (phase.kind === "loading" || phase.kind === "error") {
    return (
      <div className="boot">
        <img src="emblem-gold.svg" alt="" />
        {phase.kind === "error" ? <p>Can’t reach the AMATYA server: {phase.message}. Is <code>npm run dev</code> running?</p> : <p>Loading…</p>}
      </div>
    );
  }
  // Visitors who open the main address see the About page; sign-in lives at /signin.
  if (phase.kind === "signin" && !phase.notice && pathname === "/") return <Navigate to="/about" replace />;
  if (phase.kind === "setup" || phase.kind === "signin") {
    return (
      <SignIn
        mode={phase.kind}
        notice={phase.kind === "signin" ? phase.notice : undefined}
        needsCode={phase.kind === "setup" ? phase.needsCode : false}
        onSignedIn={(user) => setPhase({ kind: "ready", user })}
      />
    );
  }

  const auth: Auth = {
    user: phase.user,
    isAdmin: phase.user.role === "admin",
    setUser: (user) => setPhase({ kind: "ready", user }),
    signOut: async () => {
      await api("POST", "/auth/logout").catch(() => undefined);
      setPhase({ kind: "signin", notice: "You’ve signed out." });
    },
  };
  // key: remount the data store when a different person signs in
  return <Ctx.Provider value={auth} key={phase.user.id}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const a = useContext(Ctx);
  if (!a) throw new Error("useAuth outside AuthProvider");
  return a;
}
