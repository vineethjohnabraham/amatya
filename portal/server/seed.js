// Fictional demo households, loaded on first run and by "Reset to demo data".
const pad = (n) => String(n).padStart(2, "0");
const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (s, n) => { const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + n); return toDateStr(d); };
const mondayOf = (s) => { const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return toDateStr(d); };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function seedState() {
  const t = toDateStr(new Date());
  const now = Date.now();
  const ago = (h) => new Date(now - h * 3600_000).toISOString();

  const menu = [
    ["Idli & sambar", "Rice, dal, beans poriyal", "Chapati & paneer"],
    ["Oats & fruit", "Rice, fish curry", "Vegetable soup & dosa"],
    ["Eggs & toast", "Chapati & chicken", "Rice & dal"],
    ["Dosa & chutney", "Rice & vegetables", "Chapati & mixed curry"],
    ["Upma", "Rice & fish", "Vegetable pulao"],
    ["Poha", "Rice & chicken curry", "Dosa & sambar"],
    ["Pancakes", "Family lunch", "Light dinner"],
  ];
  const days = Object.fromEntries(DAYS.map((d, i) => [d, { breakfast: menu[i][0], lunch: menu[i][1], dinner: menu[i][2] }]));

  return {
    households: [
      {
        id: "h1", name: "Iyer family", city: "Bengaluru", language: "English, Tamil", plan: "Full",
        members: [
          { id: "m1", name: "Priya Iyer", relation: "Primary contact", role: "adult", phone: "+91 98450 00001" },
          { id: "m2", name: "Karthik Iyer", relation: "Spouse", role: "adult" },
          { id: "m3", name: "Aarav", relation: "Son, Class 6", role: "child", notes: "Peanut allergy. Tuition Tue/Thu 5 pm." },
          { id: "m4", name: "Lakshmi Iyer", relation: "Mother-in-law", role: "senior", city: "Chennai", notes: "Prefers calls after 10 am. Diabetic." },
        ],
        preferences: "WhatsApp for updates, call only if urgent. Weekly digest on Sunday evening.",
        dietary: "Mostly vegetarian on weekdays; fish/chicken twice a week. No peanuts.",
        consent: { wellbeingCheckins: true, checkinTimes: "Morning and evening", familyUpdatesTo: "Priya (all), Karthik (senior updates)" },
        escalation: "If Lakshmi-amma doesn't answer two calls 30 min apart: call neighbour Mrs. Raman, then Karthik. Medical concern → Karthik immediately; never advise on medicines.",
        vendors: [
          { id: "v1", name: "Ravi Electricals", service: "Electrician", phone: "+91 90000 11111" },
          { id: "v2", name: "Fresh Basket", service: "Groceries" },
          { id: "v3", name: "Shanthi", service: "Cook", notes: "Comes 7:30 am, Mon–Sat" },
        ],
        createdAt: ago(24 * 40),
      },
      {
        id: "h2", name: "Mehta family", city: "Pune (parents) · Dubai (son)", language: "Hindi, English", plan: "NRI", timezone: "Asia/Dubai",
        members: [
          { id: "m5", name: "Rohan Mehta", relation: "Son, lives in Dubai", role: "adult", phone: "+971 50 000 0000" },
          { id: "m6", name: "Suresh Mehta", relation: "Father", role: "senior", city: "Pune", notes: "Loves cricket chat. Knee pain." },
          { id: "m7", name: "Asha Mehta", relation: "Mother", role: "senior", city: "Pune", notes: "Thyroid medicine refill monthly." },
        ],
        preferences: "Send Rohan a short update every Friday, Dubai evening.",
        dietary: "Vegetarian. Low salt for Suresh-ji.",
        consent: { wellbeingCheckins: true, checkinTimes: "Senior call Mon/Wed/Fri 11 am", familyUpdatesTo: "Rohan" },
        escalation: "Any health worry → call Rohan, then family physician Dr. Kulkarni's clinic for an appointment. Emergency → 112 and Rohan.",
        vendors: [
          { id: "v4", name: "City Diagnostics", service: "Lab tests / home collection" },
          { id: "v5", name: "Ganesh Cabs", service: "Transport", phone: "+91 90000 22222" },
        ],
        createdAt: ago(24 * 20),
      },
      {
        id: "h3", name: "Ananya Rao", city: "Hyderabad", language: "English, Telugu", plan: "Lite",
        members: [{ id: "m8", name: "Ananya Rao", relation: "Founder, lives alone", role: "adult" }],
        preferences: "Short messages. No calls before 9 am.",
        dietary: "Vegan.",
        consent: { wellbeingCheckins: true, checkinTimes: "Evening only", familyUpdatesTo: "—" },
        escalation: "None agreed yet — discuss at next weekly reflection.",
        vendors: [],
        createdAt: ago(24 * 7),
      },
    ],
    tasks: [
      { id: "t1", householdId: "h1", title: "Electrician to fix kitchen light", category: "Household", status: "waiting", priority: "normal", due: t, followUp: t, vendorId: "v1", needsApproval: false, notes: "Ravi said he'd come between 4–6 pm.", createdAt: ago(30) },
      { id: "t2", householdId: "h1", title: "Order groceries for the week", category: "Kitchen", status: "todo", priority: "normal", due: t, vendorId: "v2", needsApproval: true, approved: false, notes: "List prepared from meal plan. Est. ₹3,200 — needs Priya's OK.", createdAt: ago(5) },
      { id: "t3", householdId: "h1", title: "Science project materials for Aarav", category: "Children", status: "todo", priority: "high", due: addDays(t, 2), needsApproval: false, notes: "Solar system model due Friday.", createdAt: ago(20) },
      { id: "t4", householdId: "h1", title: "Book Lakshmi-amma's HbA1c test", category: "Seniors", status: "in_progress", priority: "high", due: addDays(t, -1), needsApproval: false, notes: "Karthik approved home collection.", createdAt: ago(50) },
      { id: "t5", householdId: "h2", title: "Arrange cab for Suresh-ji's physiotherapy", category: "Seniors", status: "todo", priority: "normal", due: addDays(t, 1), vendorId: "v5", needsApproval: false, notes: "", createdAt: ago(10) },
      { id: "t6", householdId: "h2", title: "Thyroid medicine refill for Asha-ji", category: "Seniors", status: "todo", priority: "high", due: addDays(t, 3), needsApproval: true, approved: true, notes: "Prescription on file with Rohan.", createdAt: ago(12) },
      { id: "t7", householdId: "h3", title: "Find a yoga class near Jubilee Hills", category: "Wellbeing", status: "todo", priority: "low", due: addDays(t, 5), needsApproval: false, notes: "Weekend mornings preferred.", createdAt: ago(40) },
      { id: "t8", householdId: "h1", title: "Renew car insurance", category: "Admin", status: "done", priority: "normal", due: addDays(t, -3), needsApproval: true, approved: true, notes: "Renewed; policy PDF shared on WhatsApp.", createdAt: ago(100), completedAt: ago(4) },
    ],
    checkins: [
      { id: "c1", householdId: "h1", memberId: "m1", type: "Morning", date: ago(6), mood: 4, summary: "Busy day with a board review. Asked us to handle groceries.", flag: false },
      { id: "c2", householdId: "h2", memberId: "m6", type: "Senior call", date: ago(26), mood: 3, summary: "Knee pain worse after walk. Physio booked. Chatted about the match.", flag: true },
      { id: "c3", householdId: "h3", memberId: "m8", type: "Evening", date: ago(20), mood: 2, summary: "Long day, skipped lunch. Wants to make time for exercise.", flag: false },
    ],
    logs: [
      { id: "l1", householdId: "h1", date: ago(3), kind: "WhatsApp", text: "Shared tomorrow's menu with Shanthi." },
      { id: "l2", householdId: "h2", date: ago(26), kind: "Escalation", text: "Told Rohan about Suresh-ji's knee pain. He approved physiotherapy twice a week." },
      { id: "l3", householdId: "h1", date: ago(30), kind: "Vendor", text: "Ravi Electricals confirmed visit for today." },
    ],
    reminders: [
      { id: "r1", householdId: "h1", title: "BESCOM electricity bill", kind: "Bill", due: addDays(t, 2), repeat: "monthly", amount: 2840, done: false },
      { id: "r2", householdId: "h1", title: "Aarav — parent-teacher meeting", kind: "School", due: addDays(t, 6), repeat: "none", done: false },
      { id: "r3", householdId: "h2", title: "Airtel broadband (Pune)", kind: "Bill", due: addDays(t, 4), repeat: "monthly", amount: 999, done: false },
      { id: "r4", householdId: "h2", title: "Asha-ji thyroid refill", kind: "Medicine", due: addDays(t, 3), repeat: "monthly", done: false },
      { id: "r5", householdId: "h3", title: "Gym membership renewal", kind: "Renewal", due: addDays(t, 12), repeat: "yearly", amount: 18000, done: false },
      { id: "r6", householdId: "h1", title: "Water purifier service", kind: "Appointment", due: addDays(t, -1), repeat: "none", done: false },
    ],
    meals: [
      {
        id: "h1-" + mondayOf(t), householdId: "h1", weekOf: mondayOf(t), days,
        notesForCook: "Less oil on weekdays. Aarav has a peanut allergy — no peanuts in any dish.",
      },
    ],
  };
}
