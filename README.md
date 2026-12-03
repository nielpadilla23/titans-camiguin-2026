# TITANS Camiguin ’26 — Trip Budget & Live Expense Tracker

Mobile-responsive trip webpage with real-time PostgreSQL sync and **Admin-only editing** for **TITANS Camiguin ’26 (December 12–14, 2026)**.

## Features
- **Viewer-Only Main Page by Default**: Everyone opening the link sees live expenses, contributions, and their personal deduction breakdown in read-only mode—no accidental edits.
- **1 Admin Account (Server-Verified)**: Only the trip admin can sign in (via the header lock icon or footer **Admin Login** button) to add, edit, or delete contributors and expenses. Protected server-side with signed `HttpOnly` session cookies (`api/auth.js` & `api/_auth.js`) so raw API requests without admin login are rejected with `401 Unauthorized`.
- **Live PostgreSQL Sync** (`api/budget.js` + `api/_db.js`): All changes sync across everyone's devices automatically every 3 seconds (and immediately on tab focus).
- **Multi-Item Named Expenses & Custom Splits**: Add multiple named items under **Barge Fare**, **Accommodation**, **Food**, **Entrance Fees**, **Boat Rental**, and **Other Expenses**, and split each item across **All participants** or **Select people** (e.g., motorcycle vs. passenger barge fares).

## Deploy & Configure Admin on Vercel

1. **Upload / Push Project Files to GitHub** (root level):
   - `index.html`, `styles.css`, `script.js`, `package.json`, `vercel.json`
   - `api/_auth.js`, `api/_db.js`, `api/auth.js`, `api/budget.js`
   - `assets/camiguin-hero.jpg`
2. **Connect PostgreSQL Database in Vercel**:
   - Open your Vercel project → **Storage** tab → create & connect **Neon (Serverless Postgres)** *(or Supabase)*.
3. **Set Your Admin Password in Vercel**:
   - Open your Vercel project → **Settings → Environment Variables**.
   - Add **`ADMIN_PASSWORD`** = *(your chosen admin password)* for Production (and Preview if desired).
   - Optional: add **`ADMIN_USERNAME`** = *(defaults to `admin` if not set)*.
4. **Redeploy**:
   - Go to **Deployments → `⋯` → Redeploy**.
   - Open your live URL: viewers see read-only mode, and clicking the lock icon (or **Admin Login** in the footer) lets you sign in and edit live!
