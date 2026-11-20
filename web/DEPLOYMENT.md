# CropLens V2 — Production Deployment Guide (Vercel Hobby + Supabase + Local RTX 3070 Tunnel)

CropLens V2 uses a decoupled three-tier architecture (**ADR-0021**, **ADR-0032**, **ADR-0033**):
1. **Frontend UI & BFF (`web/`)**: Next.js 14 App Router + Tailwind CSS + Ark UI + Prisma on **Vercel Hobby (Free Tier)**, pinned to **`arn1` (Stockholm)** in `web/vercel.json` to co-locate with Supabase.
2. **Database, Auth & Storage**: **Supabase (`eu-north-1` Stockholm)** — PostgreSQL, Auth, and `scan-images` Storage bucket.
3. **Model Inference Backend (`server.py`)**: Python FastAPI serving the 343 MB DINOv3 ViT-B/16 TorchScript artifact (`croplens_dinov3_vitb16_512.pt`) on your **local/on-campus RTX 3070** behind a **Cloudflare Tunnel**, protected by `FASTAPI_API_KEY` (`X-CropLens-Api-Key`).

---

## Part 1: Supabase Setup (Database, Migrations, Auth Redirects & Storage)

1. Ensure your Supabase project exists (this project targets **North EU / Stockholm (`eu-north-1`)**).
2. Retrieve your Supabase keys from **Project Settings > API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` key → `SUPABASE_SERVICE_ROLE_KEY`
3. Retrieve your Postgres connection strings from **Project Settings > Database**:
   - **Transaction Pooler (port `6543`)** → `DATABASE_URL`
     Append `?pgbouncer=true&connection_limit=1` so Vercel serverless containers do not exhaust Supabase's session pool:
     ```text
     postgresql://postgres.[project-ref]:[encoded-password]@aws-0-eu-north-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
     ```
   - **Direct Session (port `5432`)** → `DIRECT_URL` (used by Prisma Migrate):
     ```text
     postgresql://postgres.[project-ref]:[encoded-password]@aws-0-eu-north-1.pooler.supabase.com:5432/postgres
     ```
   - *Special characters*: URL-encode reserved password characters (e.g., `@` → `%40`).
4. **Apply Prisma Migrations First (DDL Owner — ADR-0032)**:
   Prisma owns all tables, foreign keys, `CHECK` constraints, and partial indexes. On a fresh database, populate `web/.env` (or `.env.local`) and run:
   ```powershell
   cd web
   npx prisma migrate deploy
   ```
5. **Apply the Idempotent Supabase Overlay**:
   Open **SQL Editor** in the Supabase Dashboard, paste the full contents of `web/supabase/schema.sql`, and click **Run**. This safely applies RLS policies, `SECURITY DEFINER` helpers, `updated_at`/immutability triggers, and `scan-images` bucket hardening (5 MB cap, MIME allowlist, no client deletes).
6. **Configure Supabase Auth URLs**:
   In **Authentication > URL Configuration**:
   - **Site URL**: `https://<your-vercel-project>.vercel.app`
   - **Redirect URLs**: Add both:
     - `https://<your-vercel-project>.vercel.app/**`
     - `https://<your-vercel-project>.vercel.app/auth/reset-password`
7. **Verify Database Governance & Connectivity**:
   ```powershell
   npm.cmd --prefix web run db:verify
   ```

---

## Part 2: Predefined Administrator Account & Recovery

Standard registrations are always provisioned as `urban_farmer`. To create or recover the campus administrator account without SMTP email delivery:

1. Ensure `web/.env.local` has `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
2. Run:
   ```powershell
   npm.cmd --prefix web run reset-admin
   # Or specify custom credentials:
   # cd web && npx tsx scripts/reset-admin.ts admin@qcu.edu.ph YourNewSecurePassword123!
   ```
This updates credentials via Supabase Auth Admin API and promotes `role = 'admin'` in `public.profiles`.

---

## Part 3: Local RTX 3070 Inference Backend + Cloudflare Tunnel

1. **One-Tap Startup on the Inference PC (Windows)**:
   Double-click **`start-inference.bat`** at the repo root (or run `.\start-inference.bat` in PowerShell). It automatically:
   - Discovers `cloudflared.exe` (or installs it via `winget` if missing).
   - Ensures root `.env` has `FASTAPI_API_KEY` and `CORS_ALLOWED_ORIGINS` set.
   - Clears any stale port `8000` process, starts FastAPI bound strictly to `127.0.0.1:8000`, and waits for `/api/health`.
   - Opens a Cloudflare Tunnel (`Quick Tunnel` by default, copying the `https://*.trycloudflare.com` URL to your clipboard — and auto-updating Vercel + redeploying if `VERCEL_TOKEN` is set in `.env`; or runs your Named Tunnel automatically if `CLOUDFLARE_NAMED_TUNNEL` is set).

2. **Configure root `.env`** (copy from `.env.example` or let `start-inference.bat` auto-populate defaults):
   - `GEMINI_API_KEY`: Google Gemini API key for cloud cascade verification & grounded specimen advisories.
   - `GEMINI_MODEL`: Optional model override (defaults to `gemini-3.5-flash-lite`).
   - `FASTAPI_API_KEY`: Strong random shared secret enforced via the `X-CropLens-Api-Key` header on `/api/predict`, `/api/advisory`, and `/api/metrics` (`/api/health` remains public/minimal for tunnel liveness checks).
   - `CORS_ALLOWED_ORIGINS`: Set to your Vercel domain (e.g. `https://croplens-v2.vercel.app`).
   - `CLOUDFLARE_NAMED_TUNNEL`: *(Optional)* Persistent tunnel name so `start-inference.bat` launches your Named Tunnel automatically.
   - `VERCEL_TOKEN`: *(Optional)* Vercel access token so `start-inference.bat` auto-syncs `FASTAPI_BACKEND_URL` and triggers a production redeploy whenever a Quick Tunnel starts.

3. **Choose a Cloudflare Tunnel Mode**:

   ### Option A: Quick Tunnel (Default — Zero-Domain Setup)
   Double-click **`start-inference.bat`** (or run `.\scripts\start-inference-tunnel.ps1 -QuickTunnel`).
   It prints and copies the generated `https://<random>.trycloudflare.com` URL to your clipboard. Update `FASTAPI_BACKEND_URL` in Vercel and redeploy whenever you restart (or add `VERCEL_TOKEN` to `.env` to automate that step).

   ### Option B: Named Cloudflare Tunnel (Recommended — Persistent URL)
   Requires a free Cloudflare account and a domain managed on Cloudflare DNS so `FASTAPI_BACKEND_URL` never changes when you reboot:
   ```powershell
   cloudflared tunnel login
   cloudflared tunnel create croplens-api
   cloudflared tunnel route dns croplens-api api.yourdomain.com
   ```
   Create `%USERPROFILE%\.cloudflared\config.yml`:
   ```yaml
   tunnel: croplens-api
   credentials-file: C:\Users\<YOUR_USER>\.cloudflared\<TUNNEL-UUID>.json

   ingress:
     - hostname: api.yourdomain.com
       service: http://127.0.0.1:8000
     - service: http_status:404
   ```
   Add `CLOUDFLARE_NAMED_TUNNEL=croplens-api` to root `.env` and double-click **`start-inference.bat`** (or run `.\scripts\start-inference-tunnel.ps1 -NamedTunnel croplens-api`).

---

## Part 4: Vercel Hobby Deployment (`web/`)

1. Push your repository to GitHub and import it in the [Vercel Dashboard](https://vercel.com).
2. Configure **Project Settings**:
   - **Root Directory**: `web`
   - **Framework Preset**: `Next.js`
   - **Build Command**: `prisma generate && next build` (already set in `web/package.json`)
   - **Node.js Version**: `22.x` (pinned in `web/package.json` `engines`)
3. Add the following **Environment Variables** in Vercel:

   | Variable | Value / Notes |
   | :--- | :--- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase `anon` public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` secret key (Serverless only) |
   | `DATABASE_URL` | Transaction Pooler URL (port `6543`, `?pgbouncer=true&connection_limit=1`) |
   | `DIRECT_URL` | Direct Postgres URL (port `5432`) |
   | `FASTAPI_BACKEND_URL` | `https://api.yourdomain.com` (Named Tunnel) or `https://<id>.trycloudflare.com` (Quick Tunnel) |
   | `FASTAPI_API_KEY` | Same shared secret configured in root `.env` for `server.py` |

4. Click **Deploy**.

### Built-In Vercel Hobby Safeguards (ADR-0033)
- **Region Co-Location**: `web/vercel.json` pins Serverless Functions to `arn1` (Stockholm) alongside your `eu-north-1` Supabase database.
- **Timeouts**: `/api/scan` and `/api/scan/[id]/advisory` export `maxDuration = 60` with `50s` / `30s` upstream `AbortSignal` timeouts so clean JSON errors and DB persistence complete inside Hobby's 60s limit.
- **Upload & Image Quotas**: `/api/scan` enforces a `4 MB` upload cap (`413 PAYLOAD_TOO_LARGE` under Vercel's `4.5 MB` request ceiling), and `web/next.config.mjs` sets `images: { unoptimized: true }` to avoid Hobby Image Optimization quota usage.
- **Crawler & Security Hardening**: `web/public/robots.txt` (`Disallow: /`), `X-Robots-Tag: noindex, nofollow`, `Permissions-Policy: camera=(self)` (keeping the mobile viewfinder functional), and scrubbed `500` error payloads protect Hobby quotas and local tunnel resources.

---

## Part 5: Production Verification Checklist

- [ ] **Auth & Password Reset**: Sign up a test account (`role = 'urban_farmer'`), sign in, and verify password reset redirects cleanly to `https://<your-vercel-project>.vercel.app/auth/reset-password`.
- [ ] **Live Leaf Scan**: Capture/upload a Tomato, Eggplant, or Okra leaf with the RTX 3070 tunnel running → verifies Primary Diagnosis, calibrated confidence band, 3-Tier IPM remediation, Advisory References, and Supabase Storage + Postgres persistence.
- [ ] **Proactive Offline Fallback**: Stop the local tunnel/PC and open `/scan` → verifies the bilingual EN/FIL **"Leaf Analyzer Server is Offline"** banner (`GET /api/health`) appears immediately and **"Test with Demo Leaf Instead"** loads a verified demo specimen cleanly (and submitting while down gracefully handles Cloudflare `530`/`502`/`524` errors).
- [ ] **Admin Console (`/admin/model`) Online & Offline States**:
  - Tunnel running → verifies **Online & Loaded**, live **Held-Out Validation Acceptance Gates** + 24-class table from `GET /api/metrics`, and **Production Field Validation** from Supabase.
  - Tunnel stopped → verifies **Offline / Unreachable**, explicit **"Inference Server Offline"** card with **Retry Connection**, and live Supabase Field Validation still visible.
- [ ] **History Soft-Archive**: Archive a scan in `/history` → confirms it disappears from personal farmer history while remaining preserved in `/admin/scans` and campus surveillance (`ADR-0028`, `ADR-0032`).
