# TITANS Camiguin ’26 — Trip Budget & Live Expense Tracker

Mobile-responsive trip webpage with real-time PostgreSQL sync for **TITANS Camiguin ’26 (December 12–14, 2026)**.

## Features
- **Live PostgreSQL Sync** (`api/budget.js` + `api/_db.js`): All changes sync across everyone's devices automatically every 3 seconds (and immediately on tab focus). Falls back gracefully to browser `localStorage` when previewed locally without a database.
- **Auto-Bootstrapped Schema**: Tables (`trip_meta`, `contributors`, `expense_items`) and the initial 4 contributors (`Wildence`, `Marvin`, `Aljun`, `Niel P.`) are created automatically on first request—no manual SQL execution required.
- **Contributors (`₱5,000` max cap)**: Add, edit, or remove participants, with both frontend and database-level `CHECK (paid >= 0 AND paid <= 5000)` validation.
- **Multi-Item Named Expenses & Custom Splits**: Add multiple named items under **Barge Fare**, **Accommodation**, **Food**, **Entrance Fees**, **Boat Rental**, and **Other Expenses**, and split each item across **All participants** or **Select people** (e.g., motorcycle vs. passenger barge fares).
- **Per-Contributor Deduction Breakdown**: Automatically computes each participant's itemized deductions and net **Excess / Refundable** or **Additional Needed** balance.

## Deploy to Vercel with a Free Database (3 Steps)

### Step 1 — Push this folder to GitHub
Create a new GitHub repository (e.g., `titans-camiguin-2026`), then run:

```bash
git remote add origin https://github.com/YOUR_USERNAME/titans-camiguin-2026.git
git branch -M main
git push -u origin main
```

### Step 2 — Import & Deploy on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your `titans-camiguin-2026` repository.
2. Leave **Framework Preset** as **Other** and click **Deploy**.

### Step 3 — Attach a Free Postgres Database (Neon or Supabase)
1. Open your newly deployed project in the Vercel Dashboard and click the **Storage** tab.
2. Click **Create Database** → select **Neon (Serverless Postgres)** *(or **Supabase**)* → follow the prompts to create a free database and connect it to your project.
3. Vercel automatically adds `DATABASE_URL` / `POSTGRES_URL` to your project's Environment Variables.
4. Go to **Deployments** → click **⋯** on your latest deployment → **Redeploy**.
5. Open your live `.vercel.app` URL — the header status pill will turn green (**`Live`**), the tables will auto-create and seed the 4 initial contributors, and any edits will sync across all devices in real time!

## Project Structure
- `index.html`, `styles.css`, `script.js`, `assets/camiguin-hero.jpg` — Responsive frontend
- `api/budget.js` — Vercel Serverless Function (`GET` live sync & `POST` atomic mutations)
- `api/_db.js` — PostgreSQL pool, schema auto-bootstrap, and state loader
- `sql/schema.sql` — Reference SQL schema
- `vercel.json`, `package.json` — Vercel headers & `pg` dependency
