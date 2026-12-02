import { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";

/** Header and footer shared by the public pages (About, Sign up). */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public">
      <header className="pub-nav">
        <Link to="/about" className="pub-brand" aria-label="AMATYA home">
          <img src="emblem-ivory.svg" alt="" />
          <span className="pub-word">AMATYA</span>
          <span className="pub-dev">अमात्य</span>
        </Link>
        <nav>
          <NavLink to="/about" className={({ isActive }) => (isActive ? "on" : "")}>About</NavLink>
          <NavLink to="/signup" className={({ isActive }) => (isActive ? "on" : "")}>Sign up</NavLink>
          <Link to="/signin" className="btn primary small pub-signin">Sign in</Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="pub-foot">
        <div>
          <img src="emblem-gold.svg" alt="" />
          <div>
            <strong>AMATYA</strong> · <span className="devanagari-inline">अमात्य</span>
            <div className="muted small">Quiet Strength for Busy Lives · Dignified Livelihood Across India</div>
          </div>
        </div>
        <div className="small muted">
          A contemporary family-care service inspired by Kautilya’s Arthaśāstra. Not a medical, nursing or emergency service.
        </div>
      </footer>
    </div>
  );
}
