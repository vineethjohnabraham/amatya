import { useCallback, useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { HeartHandshake, Home, Inbox, Info, LayoutDashboard, ListChecks, LogOut, Settings as Cog, UsersRound } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Households from "./pages/Households";
import HouseholdDetail from "./pages/HouseholdDetail";
import Tasks from "./pages/Tasks";
import Activity from "./pages/Activity";
import Settings from "./pages/Settings";
import Users from "./pages/Users";
import Signups from "./pages/Signups";
import { api } from "./api";
import { Signup } from "./types";
import { useStore } from "./store";
import { useAuth } from "./auth";
import { Empty } from "./components/ui";

export default function App() {
  const { state } = useStore();
  const { user, isAdmin, signOut } = useAuth();
  const open = state.tasks.filter((t) => t.status !== "done").length;
  const [pending, setPending] = useState(0);
  const loadPending = useCallback(async () => {
    if (!isAdmin) return;
    const list = await api<Signup[]>("GET", "/signups").catch(() => [] as Signup[]);
    setPending(list.filter((s) => s.status === "pending").length);
  }, [isAdmin]);
  useEffect(() => { loadPending(); }, [loadPending]);
  const nav = [
    { to: "/", label: "Today", icon: LayoutDashboard, end: true },
    { to: "/households", label: "Households", icon: Home },
    { to: "/tasks", label: "Tasks", icon: ListChecks },
    { to: "/activity", label: "Check-ins & journal", icon: HeartHandshake },
    ...(isAdmin ? [{ to: "/signups", label: "Sign-ups", icon: Inbox }, { to: "/team", label: "Team", icon: UsersRound }] : []),
    { to: "/settings", label: "Settings", icon: Cog },
  ];
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="emblem-ivory.svg" alt="" />
          <div>
            <div className="brand-name">AMATYA</div>
            <div className="brand-sub">Portal</div>
          </div>
        </div>
        <nav>
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "on" : "")}>
              <Icon size={18} /> <span>{label}</span>
              {to === "/tasks" && open > 0 && <span className="nav-count">{open}</span>}
              {to === "/signups" && pending > 0 && <span className="nav-count">{pending}</span>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/about" className="about-link"><Info size={16} /> <span>About AMATYA</span></NavLink>
        <div className="sidebar-foot">
          <div className="me">
            <div className="avatar sm">{user.name.charAt(0)}</div>
            <div className="me-text">
              <div className="me-name">{user.name}</div>
              <div className="me-role">{isAdmin ? "Admin" : "Amatya"}</div>
            </div>
            <button className="icon-btn signout" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={17} /></button>
          </div>
          <div className="devanagari">अमात्य</div>
        </div>
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/signin" element={<Navigate to="/" replace />} />
          <Route path="/households" element={<Households />} />
          <Route path="/households/:id" element={<HouseholdDetail />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/signups" element={isAdmin ? <Signups onChanged={loadPending} /> : <Empty>Only admins can review sign-ups.</Empty>} />
          <Route path="/team" element={isAdmin ? <Users /> : <Empty>Only admins can manage the team.</Empty>} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}
