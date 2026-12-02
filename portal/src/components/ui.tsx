import { ReactNode, useEffect } from "react";
import { ShieldAlert, X } from "lucide-react";
import { sensitiveReason } from "../utils";

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={"modal" + (wide ? " wide" : "")} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint, span }: { label: string; children: ReactNode; hint?: string; span?: boolean }) {
  return (
    <label className={"field" + (span ? " span" : "")}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Empty({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return <div className="empty">{icon}<span>{children}</span></div>;
}

export function PageHeader({ kicker, title, actions }: { kicker?: string; title: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        {kicker && <div className="kicker">{kicker}</div>}
        <h1>{title}</h1>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}

/** Shows a warning when free text looks like it contains banking secrets. */
export function GuardNotice({ texts }: { texts: string[] }) {
  const reason = texts.map(sensitiveReason).find(Boolean);
  if (!reason) return null;
  return (
    <div className="guard" role="alert">
      <ShieldAlert size={18} />
      <div>
        <strong>Zero financial exposure.</strong> {reason} Amatyas never record OTPs, PINs, passwords or card
        numbers. Remove it to save.
      </div>
    </div>
  );
}

export const guardBlocks = (...texts: (string | undefined)[]) => texts.some((t) => !!sensitiveReason(t || ""));

export const CAT_TONE: Record<string, string> = {
  Household: "navy", Kitchen: "verm", Seniors: "gold", Children: "teal", Wellbeing: "lotus", Admin: "slate",
};

export function Mood({ value }: { value?: number }) {
  if (!value) return null;
  const faces = ["", "😟", "🙁", "😐", "🙂", "😄"];
  return <span className="mood" title={`Mood ${value}/5`}>{faces[value]}</span>;
}
