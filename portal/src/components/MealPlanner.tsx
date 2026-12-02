import { useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardCopy, Check } from "lucide-react";
import { useStore } from "../store";
import { DAYS, Day, Household, MealDay, MealPlan } from "../types";
import { addDays, fmtDate, mondayOf, today } from "../utils";

const MEALS: (keyof MealDay)[] = ["breakfast", "lunch", "dinner"];

const emptyPlan = (householdId: string, weekOf: string): MealPlan => ({
  id: `${householdId}-${weekOf}`, householdId, weekOf, notesForCook: "",
  days: Object.fromEntries(DAYS.map((d) => [d, { breakfast: "", lunch: "", dinner: "" }])) as Record<Day, MealDay>,
});

export default function MealPlanner({ household }: { household: Household }) {
  const { state, upsert } = useStore();
  const [week, setWeek] = useState(mondayOf(today()));
  const [copied, setCopied] = useState(false);
  const plan = state.meals.find((m) => m.householdId === household.id && m.weekOf === week) ?? emptyPlan(household.id, week);
  const setCell = (d: Day, meal: keyof MealDay, v: string) =>
    upsert("meals", { ...plan, days: { ...plan.days, [d]: { ...plan.days[d], [meal]: v } } });
  const copyPrev = () => {
    const prev = state.meals.find((m) => m.householdId === household.id && m.weekOf === addDays(week, -7));
    if (prev) upsert("meals", { ...prev, id: plan.id, weekOf: week });
  };
  const cookText = () =>
    [`Menu for the week of ${fmtDate(week)} — ${household.name}`, "",
      ...DAYS.map((d) => `${d}: ${MEALS.map((m) => plan.days[d][m] || "—").join(" | ")}`),
      ...(plan.notesForCook ? ["", `Note: ${plan.notesForCook}`] : [])].join("\n");
  const copy = async () => {
    await navigator.clipboard.writeText(cookText());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>What’s cooking this week?</h2>
        <div className="week-nav">
          <button className="icon-btn" onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week"><ChevronLeft size={18} /></button>
          <span>Week of {fmtDate(week)}</span>
          <button className="icon-btn" onClick={() => setWeek(addDays(week, 7))} aria-label="Next week"><ChevronRight size={18} /></button>
        </div>
      </div>
      {household.dietary && <p className="fine"><strong>Dietary:</strong> {household.dietary}</p>}
      <div className="meal-grid">
        <div className="mg-head" />
        {MEALS.map((m) => <div key={m} className="mg-head">{m}</div>)}
        {DAYS.map((d) => (
          <div className="mg-row" key={d}>
            <div className="mg-day">{d}</div>
            {MEALS.map((m) => (
              <input key={m} aria-label={`${d} ${m}`} value={plan.days[d][m]} onChange={(e) => setCell(d, m, e.target.value)} placeholder="—" />
            ))}
          </div>
        ))}
      </div>
      <label className="field" style={{ marginTop: 16 }}>
        <span className="field-label">Notes for the cook</span>
        <textarea rows={2} value={plan.notesForCook} onChange={(e) => upsert("meals", { ...plan, notesForCook: e.target.value })} />
      </label>
      <div className="form-actions">
        <button className="btn ghost" onClick={copyPrev}>Copy last week’s menu</button>
        <span className="grow" />
        <button className="btn primary" onClick={copy}>{copied ? <><Check size={16} /> Copied</> : <><ClipboardCopy size={16} /> Copy menu for cook</>}</button>
      </div>
    </section>
  );
}
