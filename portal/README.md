# AMATYA Portal

The workspace where an Amatya keeps track of every household: tasks, check-ins, journal notes, bills and renewals, weekly menus and the evening family digest.

**Stack:** Node.js (Express 5) server with built-in SQLite (`node:sqlite`), plus a React + TypeScript front end built with Vite. Needs Node.js 22.13 or later.

## Run it

```powershell
npm install
npm run dev
```

Open http://localhost:3000.

- **First run:** the portal shows a one-time *Create the admin account* screen. There are no default passwords. The database (`data/amatya.db`) starts with three fictional demo households.
- Server code reloads on save; the React app hot-reloads.

For production:

```powershell
npm start
```

This builds the app into `dist/` and serves it from Node.

| Setting | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `HOST` | `127.0.0.1` | Local-only by default, because household data is private |
| `AMATYA_DB` | `data/amatya.db` | Database file location |
| `COOKIE_SECURE` | off | Set to `1` when served over HTTPS so the session cookie is HTTPS-only |
| `BASE_PATH` | (none) | Serve from a sub-folder, e.g. `/amatya` for `https://rydelabs.xyz/amatya/` |
| `SETUP_TOKEN` | (none) | Required in production to create the first admin account |
| `TRUST_PROXY` | off | Set to `1` behind cPanel or another proxy |
| `SEED_DEMO` | off in production | Set to `1` to load the 3 demo families into a new database |

### Demo accounts

```powershell
npm run demo-accounts
```

Creates **Demo Admin** (`demo-admin@amatya.demo`) and **Demo Amatya** (`demo-amatya@amatya.demo`, assigned the Iyer and Mehta families) with freshly generated passwords, written to `data/DEMO-ACCOUNTS.txt`. The `data/` folder is git-ignored. Run it again to issue new passwords. Deactivate both on the Team page before real family data goes in.

## Public pages (no sign-in needed)

| Page | Address | What it does |
|---|---|---|
| **About** | `/about` | What an Amatya is (the Kautilya story), why AMATYA exists, the five pillars, how it works, pilot plans, trust, careers and FAQs |
| **Sign up** | `/signup` | Two paths: a family requesting the service, or a person applying to become an Amatya. A **Check your details** step shows every answer, with Edit buttons, before anything is sent. The person then gets a reference such as `AMT-J72HUX` |
| **Check your status** | on `/signup` | Enter the reference plus the email used to see *under review*, *approved* or *not taken forward*. Nothing else is revealed |

Direct links that skip the first step: `/signup?as=family`, `/signup?as=amatya`, `/signup?as=family&plan=NRI`.

**Reviewing sign-ups (admins):** the *Sign-ups* page in the sidebar shows a count of requests waiting.
- **Approve a family:** creates a household from their details (plan, city, contact, what they want help with), unassigned until you assign an Amatya.
- **Approve an applicant:** creates their Amatya login with the password they chose when applying. The stored password hash is removed from the sign-up record once it's reviewed.
- **Decline:** optionally add an internal note. The person sees "not taken forward".

**Sign-up safeguards:**
- Nothing grants access until an admin approves it.
- 5 accepted sign-ups per connection per hour.
- A hidden field quietly ignores spam bots.
- Consent is required to submit.
- OTPs, PINs and card numbers are blocked.
- Only known fields are stored.

## Accounts and roles

| | Admin (founder, pod lead) | Amatya |
|---|---|---|
| Households visible | All | Only the ones assigned to them |
| Onboard a household | Yes | Yes; it's assigned to them automatically |
| Assign households to Amatyas | Yes (household → *Edit profile*) | No |
| Remove a household | Yes | No |
| Add people, set passwords, deactivate | Yes (*Team* page) | No |
| Export, restore, reset demo data | Yes | No |
| Change own name and password | Yes | Yes |

- **Forgotten password:** an admin uses *Team → Set password*. That signs the person out everywhere.
- **Someone leaves:** *Deactivate* ends their sessions immediately. Their households stay put for you to reassign.
- The portal always keeps at least one active admin, and admins can't deactivate themselves.

## Security

- Passwords are hashed with scrypt (a random salt for each password) and must be at least 10 characters.
- Sessions use a random token in an `HttpOnly`, `SameSite=Strict` cookie. The database stores only a SHA-256 hash of the token. Sessions last 12 hours and extend while in use.
- Changing your password signs you out on other devices.
- Every write request must carry an `X-Amatya: 1` header, which blocks cross-site request forgery.
- 5 failed sign-ins per email per 15 minutes, then sign-in is blocked (HTTP 429). A wrong password and an unknown email get the same message.
- Access rules are enforced on the server for every request, not just hidden in the UI.

## What's inside

- **Today**: tasks due and overdue, follow-ups, wellbeing check-ins still to do, flags, bills for the next 7 days, items awaiting family approval.
- **Households**: profile, members, preferences, consent, escalation plan and trusted providers; plus tabs for Tasks, Check-ins, Journal, Meals (weekly menu that can be copied for the cook), Bills & dates (repeating items roll forward when ticked) and the Daily digest (a WhatsApp-ready evening update).
- **Tasks**: a board of every task by status, with filters.
- **Check-ins & journal**: one timeline across your households.
- **Team** (admins): people, roles and passwords.
- **Settings**: your account and password; backup, restore and demo data for admins.

## Trust safeguards

- Text that looks like an OTP, UPI PIN, password or card number is blocked in the browser **and** rejected by the server (HTTP 422).
- Purchases and bookings are marked "Needs family approval" until the family says yes.
- Deleting a household also deletes all of its records.
- Every change, sign-in and password change is written to an `audit` table, with who did it.

## Tests

```powershell
npm test
```

Runs 66 end-to-end checks against throwaway databases: 40 for sign-in, roles and per-household access, and 26 for public sign-ups and admin review.

## API

Every route except `/api/health`, `/api/auth/{status,setup,login,logout}`, `POST /api/signups` and `GET /api/signups/status` needs a signed-in session.

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/api/auth/status` | anyone | `{ needsSetup, user }` |
| POST | `/api/auth/setup` | first run only | Create the first admin |
| POST | `/api/auth/login` · `/api/auth/logout` | anyone | Sign in / out |
| PATCH | `/api/auth/me` | signed in | Change own name |
| POST | `/api/auth/password` | signed in | `{ current, next }` |
| GET | `/api/state` | signed in | The households you can see, and their records |
| PUT | `/api/:collection/:id` | signed in | Create or update (`households`, `tasks`, `checkins`, `logs`, `reminders`, `meals`) |
| DELETE | `/api/:collection/:id` | signed in | Delete (households: admins only; cascades) |
| GET · POST · PATCH | `/api/users`, `/api/users/:id` | admin | List, add, edit, set password, deactivate |
| POST | `/api/signups` | anyone | Submit a family request or Amatya application |
| GET | `/api/signups/status?ref=&email=` | anyone | Status only, with matching reference and email |
| GET · POST | `/api/signups`, `/api/signups/:id/approve`, `/api/signups/:id/decline` | admin | Review sign-ups |
| GET | `/api/export` | admin | Download a JSON backup |
| POST | `/api/import` · `/api/reset` | admin | Restore from backup / reload demo data |

## Not yet built

Hosting with HTTPS; encryption at rest; family (Grihastha) logins; two-factor sign-in; WhatsApp Business integration. Hosting with HTTPS is needed before real family data goes in.
