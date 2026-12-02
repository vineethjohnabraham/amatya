import { createContext, ReactNode, useCallback, useContext, useEffect, useReducer, useState } from "react";
import { AppState, Collection, User } from "./types";
import { api } from "./api";
import { useAuth } from "./auth";

// The browser keeps a copy of the signed-in person's data for instant UI updates;
// the Node.js server (/api) is the source of truth, stores everything in SQLite,
// and only ever returns households the person is allowed to see.

type Item = { id: string };
type Action =
  | { type: "upsert"; coll: Collection; item: Item }
  | { type: "remove"; coll: Collection; id: string }
  | { type: "replace"; state: AppState };

function reducer(state: AppState | null, a: Action): AppState | null {
  if (a.type === "replace") return a.state;
  if (!state) return state;
  switch (a.type) {
    case "upsert": {
      const list = state[a.coll] as Item[];
      const exists = list.some((x) => x.id === a.item.id);
      return { ...state, [a.coll]: exists ? list.map((x) => (x.id === a.item.id ? a.item : x)) : [...list, a.item] };
    }
    case "remove": {
      const next = { ...state, [a.coll]: (state[a.coll] as Item[]).filter((x) => x.id !== a.id) };
      if (a.coll === "households") {
        const keep = <T extends { householdId: string }>(l: T[]) => l.filter((x) => x.householdId !== a.id);
        return { ...next, tasks: keep(next.tasks), checkins: keep(next.checkins), logs: keep(next.logs), reminders: keep(next.reminders), meals: keep(next.meals) };
      }
      return next;
    }
  }
}

interface Store {
  state: AppState;
  /** Everyone with a portal account (admins only; empty for Amatyas). */
  users: User[];
  refreshUsers: () => Promise<void>;
  /** Re-fetch household data from the server. */
  reload: () => Promise<void>;
  upsert: <T extends Item>(coll: Collection, item: T) => void;
  remove: (coll: Collection, id: string) => void;
  replace: (s: AppState) => Promise<void>;
  reset: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  const [state, dispatch] = useReducer(reducer, null);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  const refresh = useCallback(async () => {
    try {
      dispatch({ type: "replace", state: await api<AppState>("GET", "/state") });
      setLoadError("");
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);
  const refreshUsers = useCallback(async () => {
    if (isAdmin) setUsers(await api<User[]>("GET", "/users"));
  }, [isAdmin]);
  useEffect(() => { refresh(); refreshUsers().catch(() => undefined); }, [refresh, refreshUsers]);

  // Optimistic update; if the server refuses, show why and reload the server's copy.
  // Upserts take the server's reply (it may adjust fields such as assignedTo).
  const sync = (p: Promise<unknown>) => p.catch((e: Error) => { setError(e.message); refresh(); });

  if (!state) {
    return (
      <div className="boot">
        <img src="emblem-gold.svg" alt="" />
        {loadError ? <p>Couldn’t load your households: {loadError}</p> : <p>Loading…</p>}
      </div>
    );
  }

  const store: Store = {
    state,
    users,
    refreshUsers,
    reload: refresh,
    upsert: (coll, item) => {
      dispatch({ type: "upsert", coll, item });
      sync(api<Item>("PUT", `/${coll}/${encodeURIComponent(item.id)}`, item).then((saved) => dispatch({ type: "upsert", coll, item: saved })));
    },
    remove: (coll, id) => { dispatch({ type: "remove", coll, id }); sync(api("DELETE", `/${coll}/${encodeURIComponent(id)}`)); },
    replace: async (s) => dispatch({ type: "replace", state: await api<AppState>("POST", "/import", s) }),
    reset: async () => dispatch({ type: "replace", state: await api<AppState>("POST", "/reset") }),
  };
  return (
    <Ctx.Provider value={store}>
      {children}
      {error && (
        <div className="toast" role="alert">
          <span>{error}</span>
          <button className="icon-btn" onClick={() => setError("")} aria-label="Dismiss">✕</button>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

export function useHousehold(id?: string) {
  const { state } = useStore();
  return state.households.find((h) => h.id === id);
}
