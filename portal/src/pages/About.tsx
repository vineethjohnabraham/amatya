import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BookOpen, CalendarCheck, ChevronDown, Flower2, GraduationCap, HandHeart, Home, IdCard, Lock, MessageCircle,
  ShieldCheck, Sparkles, UserCheck, Users,
} from "lucide-react";
import PublicLayout from "../components/PublicLayout";

const PILLARS = [
  { icon: Home, title: "Household", text: "Bills, groceries, menus, repairs, appointments and renewals, coordinated and followed through." },
  { icon: HandHeart, title: "Parents & seniors", text: "Friendly check-ins, companionship, appointment coordination and family-approved updates." },
  { icon: GraduationCap, title: "Children", text: "School calendars, homework rhythms, tuition and activities, with parents in charge." },
  { icon: Flower2, title: "You", text: "Opt-in wellbeing check-ins, healthy routines and time set aside for yourself." },
  { icon: Users, title: "Dignified livelihoods", text: "A respected, flexible profession for capable people across India." },
];

const STEPS = [
  { icon: MessageCircle, title: "Tell us about your family", text: "Sign up in a few minutes. We call you to understand your household, preferences and priorities." },
  { icon: UserCheck, title: "Meet your Amatya", text: "A verified, trained Amatya is introduced to you in a three-way call. You agree what they'll handle, who gets updates and what happens if something seems wrong." },
  { icon: CalendarCheck, title: "One relationship, every day", text: "Your Amatya remembers, coordinates and follows through, mostly over WhatsApp, with an evening update on what got done." },
];

const PLANS = [
  { name: "Lite", price: "₹2,999", note: "The essentials, handled", items: ["Your dedicated Amatya", "Bill and renewal tracking", "Grocery and refill coordination", "Weekly household digest", "One daily wellbeing check-in"] },
  { name: "Full", price: "₹5,999", note: "The whole household, looked after", items: ["Everything in Lite", "Vendor and repair coordination", "Appointments and documents", "Meal planning with your cook", "Personal goals and weekly reflection"], featured: true },
  { name: "NRI", price: "From ₹7,500", note: "Your home, looked after", items: ["Scheduled calls with your parents", "Family-approved updates", "Local service coordination", "Time-zone-aware communication", "Home and family administration"] },
];

const FAQ = [
  { q: "Is an Amatya a maid or a cook?", a: "No. Your cook, cleaner, electrician and other providers still do the physical work. Your Amatya plans, coordinates and follows up so nothing falls through the cracks." },
  { q: "Does my Amatya come to my home?", a: "Most coordination happens over WhatsApp and phone. In-person visits depend on your plan and city, and are agreed at onboarding." },
  { q: "Will you ever ask for my OTP, UPI PIN or bank login?", a: "Never. Amatyas don't see or store banking details. Every purchase needs your approval, and you pay providers directly." },
  { q: "Is this a medical or emergency service?", a: "No. We coordinate appointments and keep you informed, but medical decisions stay with your family and qualified professionals. Each family agrees an escalation plan with us." },
  { q: "Where are you available?", a: "We're starting with a pilot in Bengaluru, then Mumbai, NCR, Hyderabad and Pune, plus NRI families in the UAE, UK, US and Singapore." },
  { q: "Can I change or cancel my plan?", a: "Yes. Plans are monthly. Pilot pricing is indicative, and final packages set out household size, response times and what's included." },
];

export default function About() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <PublicLayout>
      {/* ---------------------------------------------------- hero */}
      <section className="hero">
        <div className="hero-text">
          <div className="kicker gold">A family-care company · India</div>
          <h1>Quiet Strength for Busy Lives.</h1>
          <p className="lead">
            AMATYA gives your family one trusted person, your <strong>Amatya</strong>, who remembers the details,
            coordinates the people and services you rely on, and follows through, so you have time for what matters.
          </p>
          <div className="hero-cta">
            <Link to="/signup?as=family" className="btn gold big">Sign up your family <ArrowRight size={18} /></Link>
            <Link to="/signup?as=amatya" className="btn ghost-light big">Become an Amatya</Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="halo" />
          <img src="emblem-ivory.svg" alt="" />
        </div>
      </section>

      {/* ---------------------------------------------------- what is an Amatya */}
      <section className="pub-section">
        <div className="two-col">
          <div>
            <div className="kicker">What is an Amatya?</div>
            <h2>An idea more than 2,000 years old</h2>
            <p>
              In the <strong>Arthaśāstra</strong>, the treatise on statecraft traditionally credited to <strong>Kautilya</strong> (Chanakya),
              adviser to Chandragupta Maurya, an <em>Amātya</em> was a trusted minister who turned the ruler’s decisions into action.
            </p>
            <p>
              Kautilya listed the Amatya among the seven limbs of the state, right after the ruler, and wrote that a ruler
              needs capable helpers, because <em>“a single wheel can never move.”</em>
            </p>
            <p>
              We’ve brought that idea home. Your family makes the decisions; your Amatya makes them happen. This is a modern
              service inspired by that philosophy, not a recreation of the ancient office.
            </p>
          </div>
          <figure className="quote-card">
            <BookOpen size={28} />
            <blockquote>“A single wheel can never move.”</blockquote>
            <figcaption>Kautilya, Arthaśāstra, Book I (tr. R. Shamasastry, 1915)</figcaption>
            <div className="qualities">
              {["Sound judgement", "Remembering what matters", "Integrity", "Clear communication", "Patience", "Commitment"].map((q) => (
                <span key={q}>{q}</span>
              ))}
            </div>
            <div className="muted small">Qualities Kautilya expected of an Amatya, and the ones we hire and train for.</div>
          </figure>
        </div>
      </section>

      {/* ---------------------------------------------------- why */}
      <section className="pub-section tint">
        <div className="kicker">Why AMATYA</div>
        <h2>Families aren’t short of apps. They’re short of time.</h2>
        <div className="why-grid">
          {["Who remembers the electricity bill?", "Who chases the plumber?", "Who plans this week’s meals?", "Who follows up on Amma’s appointment?", "Who keeps track of the school project?", "Who checks you’ve had a moment for yourself?"].map((q) => (
            <div key={q} className="why-card"><Sparkles size={16} /> {q}</div>
          ))}
        </div>
        <p className="center-note">
          The hard part isn’t any single task. It’s the invisible work around it: remembering, finding the right person,
          coordinating, following up, and checking it’s done. <strong>That’s what your Amatya owns.</strong>
        </p>
      </section>

      {/* ---------------------------------------------------- what */}
      <section className="pub-section">
        <div className="kicker">What we do</div>
        <h2>Five pillars, one relationship</h2>
        <div className="pillar-grid">
          {PILLARS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="pillar">
              <span className="pillar-icon"><Icon size={22} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------- how */}
      <section className="pub-section tint">
        <div className="kicker">How it works</div>
        <h2>Simple to start</h2>
        <ol className="steps">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <span className="step-num">{i + 1}</span>
              <Icon size={22} className="step-icon" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------------------------------------------- plans */}
      <section className="pub-section">
        <div className="kicker">Plans</div>
        <h2>Pilot pricing</h2>
        <div className="plan-grid">
          {PLANS.map((p) => (
            <div key={p.name} className={"plan" + (p.featured ? " featured" : "")}>
              {p.featured && <span className="plan-tag">Most complete</span>}
              <div className="plan-name">AMATYA {p.name}</div>
              <div className="plan-price">{p.price}<span> / month</span></div>
              <div className="plan-note">{p.note}</div>
              <ul>{p.items.map((it) => <li key={it}>{it}</li>)}</ul>
              <Link to={`/signup?as=family&plan=${p.name}`} className={"btn " + (p.featured ? "gold" : "ghost") + " full"}>Choose {p.name}</Link>
            </div>
          ))}
        </div>
        <p className="fine center">Indicative pilot pricing. Final packages set out household size, task limits, response times and exclusions. No 24/7 availability implied.</p>
      </section>

      {/* ---------------------------------------------------- trust */}
      <section className="pub-section dark">
        <div className="kicker gold">Trust is our foundation</div>
        <h2>A trusted person. A protected family.</h2>
        <div className="trust-grid">
          <div><IdCard size={26} /><h3>Verified people</h3><p>Identity checks, references and background checks, plus a three-way introduction before your Amatya starts.</p></div>
          <div><Lock size={26} /><h3>Zero financial exposure</h3><p>No OTPs, UPI PINs or bank logins, ever. Every purchase needs your OK, and you pay providers directly.</p></div>
          <div><ShieldCheck size={26} /><h3>Your data, your consent</h3><p>Updates go only to the people you name. We handle personal data with consent, as India’s data-protection law requires.</p></div>
        </div>
      </section>

      {/* ---------------------------------------------------- careers */}
      <section className="pub-section">
        <div className="two-col center-v">
          <div>
            <div className="kicker">Become an Amatya</div>
            <h2>A respected profession, close to home</h2>
            <p>
              We’re looking for organised, warm, dependable people: homemakers returning to work, retired teachers and administrators,
              graduates in smaller cities, and professionals after a career break. You get training, flexible hours and a career path
              from Amatya to Senior Amatya, Pod Lead and Regional Lead.
            </p>
            <Link to="/signup?as=amatya" className="btn primary big">Apply to become an Amatya <ArrowRight size={18} /></Link>
          </div>
          <div className="ladder" aria-hidden="true">
            {["Amatya", "Senior Amatya", "Pod Lead", "Regional Lead"].map((s, i) => (
              <div key={s} style={{ height: `${60 + i * 34}px` }}><span>{s}</span></div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- FAQ */}
      <section className="pub-section tint">
        <div className="kicker">Questions</div>
        <h2>Frequently asked</h2>
        <div className="faq">
          {FAQ.map((f, i) => (
            <div key={f.q} className={"faq-item" + (open === i ? " open" : "")}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                {f.q} <ChevronDown size={18} />
              </button>
              {open === i && <p>{f.a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------- final CTA */}
      <section className="pub-cta">
        <h2>Ready for a little quiet strength?</h2>
        <p>Join the pilot. It takes about three minutes, and you’ll check every detail before you send it.</p>
        <div className="hero-cta center">
          <Link to="/signup?as=family" className="btn gold big">Sign up your family</Link>
          <Link to="/signup?as=amatya" className="btn ghost-light big">Become an Amatya</Link>
        </div>
      </section>
    </PublicLayout>
  );
}
