export type Plan = "Lite" | "Full" | "NRI";
export type Category = "Household" | "Kitchen" | "Seniors" | "Children" | "Wellbeing" | "Admin";
export const CATEGORIES: Category[] = ["Household", "Kitchen", "Seniors", "Children", "Wellbeing", "Admin"];

export type TaskStatus = "todo" | "in_progress" | "waiting" | "done";
export const STATUSES: { id: TaskStatus; label: string }[] = [
  { id: "todo", label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "waiting", label: "Waiting on someone" },
  { id: "done", label: "Done" },
];
export type Priority = "low" | "normal" | "high";

export interface Member {
  id: string;
  name: string;
  relation: string; // e.g. "Mother", "Son"
  role: "adult" | "child" | "senior";
  phone?: string;
  city?: string;
  notes?: string;
}

export interface Vendor {
  id: string;
  name: string;
  service: string;
  phone?: string;
  notes?: string;
}

export interface Household {
  id: string;
  name: string; // "Sharma family"
  city: string;
  language: string;
  plan: Plan;
  timezone?: string; // for NRI families
  members: Member[];
  preferences: string;
  dietary: string;
  consent: {
    wellbeingCheckins: boolean;
    checkinTimes: string;
    familyUpdatesTo: string;
  };
  escalation: string;
  vendors: Vendor[];
  /** User ids of the Amatyas who look after this household (set by an admin). */
  assignedTo?: string[];
  createdAt: string;
}

export interface Task {
  id: string;
  householdId: string;
  title: string;
  category: Category;
  status: TaskStatus;
  priority: Priority;
  due?: string; // yyyy-mm-dd
  followUp?: string; // yyyy-mm-dd
  vendorId?: string;
  needsApproval: boolean;
  approved?: boolean;
  notes: string;
  createdAt: string;
  completedAt?: string;
}

export type CheckInType = "Morning" | "Midday" | "Evening" | "Weekly reflection" | "Senior call";
export const CHECKIN_TYPES: CheckInType[] = ["Morning", "Midday", "Evening", "Weekly reflection", "Senior call"];

export interface CheckIn {
  id: string;
  householdId: string;
  memberId?: string;
  type: CheckInType;
  date: string; // ISO datetime
  mood?: number; // 1–5
  summary: string;
  flag: boolean;
}

export type LogKind = "Note" | "Call" | "WhatsApp" | "Visit" | "Vendor" | "Escalation";
export const LOG_KINDS: LogKind[] = ["Note", "Call", "WhatsApp", "Visit", "Vendor", "Escalation"];

export interface LogEntry {
  id: string;
  householdId: string;
  date: string; // ISO datetime
  kind: LogKind;
  text: string;
}

export type ReminderKind = "Bill" | "Renewal" | "Appointment" | "School" | "Medicine" | "Other";
export const REMINDER_KINDS: ReminderKind[] = ["Bill", "Renewal", "Appointment", "School", "Medicine", "Other"];
export type Repeat = "none" | "weekly" | "monthly" | "yearly";

export interface Reminder {
  id: string;
  householdId: string;
  title: string;
  kind: ReminderKind;
  due: string; // yyyy-mm-dd
  repeat: Repeat;
  amount?: number;
  notes?: string;
  done: boolean;
}

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Day = (typeof DAYS)[number];
export interface MealDay { breakfast: string; lunch: string; dinner: string }
export interface MealPlan {
  id: string; // householdId + weekOf
  householdId: string;
  weekOf: string; // Monday yyyy-mm-dd
  days: Record<Day, MealDay>;
  notesForCook: string;
}

export interface AppState {
  households: Household[];
  tasks: Task[];
  checkins: CheckIn[];
  logs: LogEntry[];
  reminders: Reminder[];
  meals: MealPlan[];
}

export type Collection = "households" | "tasks" | "checkins" | "logs" | "reminders" | "meals";

export type Role = "admin" | "amatya";
export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export type SignupKind = "family" | "amatya";
export type SignupStatus = "pending" | "approved" | "declined";
export interface Signup {
  id: string;
  ref: string;
  kind: SignupKind;
  status: SignupStatus;
  email: string;
  data: Record<string, unknown>;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  note?: string;
  resultId?: string;
}

export const HELP_AREAS = ["Household admin & bills", "Meals & cook coordination", "Parents & seniors", "Children's school routines", "Personal wellbeing"];
export const BACKGROUNDS = ["Homemaker returning to work", "Retired teacher or administrator", "Graduate", "Returning after a career break", "Remote professional", "Other"];
