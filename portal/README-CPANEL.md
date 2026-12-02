# AMATYA Portal: installing at rydelabs.xyz/amatya (cPanel)

This package runs with cPanel's **Setup Node.js App** at **https://rydelabs.xyz/amatya**. The rest of rydelabs.xyz isn't affected.

**No "Run NPM Install" needed.** Everything the server uses is already bundled inside, so it doesn't matter if that button is greyed out.

> In the paths below, replace `YOUR-CPANEL-USERNAME` with your cPanel username (File Manager shows your home folder as `/home/<username>`).

---

## Step 1: Put the files in the right folder

The files must be in **`/home/YOUR-CPANEL-USERNAME/amatya-portal`**, directly in your home folder. **Not** inside `rydelabs.xyz` or `public_html`, which are website folders anyone can download from.

1. **cPanel → File Manager → Home** (`/home/YOUR-CPANEL-USERNAME`).
2. Open **`amatya-portal`**, or create it with **+ Folder** if it isn't there.
3. **If there are old files inside from an earlier upload**, click **Select All → Delete** first. Keep the `data` folder if it exists, because it holds your database.
4. **Upload** `amatya-portal-cpanel.zip` → right-click it → **Extract** → extract to `/home/YOUR-CPANEL-USERNAME/amatya-portal` → **Extract Files** → **Reload**.
5. Check that you see these directly inside `amatya-portal`:
   ```
   app.js
   app.cjs
   package.json
   README-CPANEL.md
   dist/
   server/      (contains index.mjs and demo-accounts.mjs)
   ```
6. Delete the zip.
7. If an `amatya-portal` folder exists inside `rydelabs.xyz` from an earlier attempt, delete it.

## Step 2: Set up the application

**cPanel → Setup Node.js App** → **Create Application**, or click the **pencil/Edit** icon on your existing `rydelabs.xyz/amatya` app:

| Field | Value |
|---|---|
| Node.js version | **22.x or newer** (your 24.x is fine) |
| Application mode | **Production** |
| Application root | `amatya-portal` |
| Application URL | **`rydelabs.xyz`**, with **`amatya`** in the box after it |
| Application startup file | `app.js` |
| Passenger log file | `/home/YOUR-CPANEL-USERNAME/amatya-portal/passenger.log` |

**Environment variables** (use **Add Variable**, or the **pencil** to edit an existing one):

| Name | Value |
|---|---|
| `BASE_PATH` | `/amatya` |
| `SETUP_TOKEN` | A **long random** secret of your own (24+ mixed letters and numbers). Keep a private copy |
| `TRUST_PROXY` | `1` |
| `COOKIE_SECURE` | `1` |
| `SEED_DEMO` | `1` *(optional: adds 3 demo families)* |

Click **Create** or **Save**.

## Step 3: Restart

On the app's page, click **Restart** (or **Stop App**, then **Start App**). **Skip "Run NPM Install"**; it isn't needed.

## Step 4: Create your admin account

1. Open **https://rydelabs.xyz/amatya**.
2. You'll see **Create the admin account**. Enter your **Setup code** (the `SETUP_TOKEN` value), your name, email and a password of at least 10 characters.
3. You're in. Setup can never run again once an admin exists.

### Your addresses

| Page | Address |
|---|---|
| Home: About AMATYA (share this) | **https://rydelabs.xyz/amatya/about** |
| Sign up: families | **https://rydelabs.xyz/amatya/signup?as=family** |
| Sign up: become an Amatya | **https://rydelabs.xyz/amatya/signup?as=amatya** |
| Sign in | **https://rydelabs.xyz/amatya/signin** |

Always use **https://rydelabs.xyz** (without www). Sign-ins belong to one exact address.

---

## Optional: demo accounts

1. Sign in as admin → **Settings → Demo accounts → Create demo accounts**.
2. The page shows a **Demo Admin** and a **Demo Amatya** login **once**. Note them privately. Clicking again issues new passwords.
3. Deactivate the demo accounts on the **Team** page before real families use the portal.

(Alternative without the portal: **cPanel → Terminal** → `cd ~/amatya-portal && node server/demo-accounts.mjs`, then read and delete `data/DEMO-ACCOUNTS.txt`.)

## Backups

Use either of these:
- **In the portal:** sign in as admin → **Settings → Export backup**.
- **In File Manager:** download `amatya-portal/data/amatya.db`.

## Updating to a new version

1. Upload the new zip into `amatya-portal` → **Extract**, letting it overwrite files. Your `data/` folder isn't in the zip, so families and accounts are kept.
2. Click **Restart**.

## Troubleshooting

| What you see | What to do |
|---|---|
| Page shows only **"It works! NodeJS 24…"** | That is cPanel's placeholder `app.js`, not the portal. Extract the zip **into the Application root folder** (letting it overwrite `app.js`), check the Application root is exactly `amatya-portal` and the startup file is `app.js`, then **Restart** |
| "Run NPM Install" is greyed out | That's fine. This version doesn't need it. Just **Restart** |
| "Passenger log file should be placed in user's home" | Use the full path `/home/YOUR-CPANEL-USERNAME/amatya-portal/passenger.log` |
| 503 / "Web application could not be started" | Open `amatya-portal/passenger.log` in File Manager and check the last lines. Make sure `app.cjs` is directly in `amatya-portal` and the Node.js version is 22+ |
| 404 at rydelabs.xyz/amatya | Make sure the app shows **started**, and the Application URL is `rydelabs.xyz` + `amatya`. Click **Save** on the app again so cPanel recreates `public_html/amatya/.htaccess` (or `rydelabs.xyz/amatya/.htaccess`) |
| Page has no styling or stays on "Loading…" | Check that `BASE_PATH` is exactly `/amatya`, then **Restart** |
| "Setup is locked" | Add `SETUP_TOKEN`, **Restart**, and reload the page |
| "That setup code isn't right" | Check `SETUP_TOKEN` for typos or spaces. After 5 wrong tries, wait 15 minutes |
| Signed out straight after signing in | Use **https://** and the same address every time (no www) |
| Everyone gets "Too many attempts" | Set `TRUST_PROXY` to `1`, then **Restart** |

## Before real families' data goes in

- Use **HTTPS only**, with strong passwords.
- **Deactivate demo accounts.**
- **Back up regularly.**
- Review your obligations under India's **Digital Personal Data Protection Act 2023**.
