# CropLens V2 - Production Deployment Guide (Vercel + Supabase + FastAPI)

CropLens V2 uses a decoupled architecture (**ADR-0021**):
1. **Frontend UI & BFF**: Next.js 14 + Tailwind CSS + shadcn/ui + Prisma on **Vercel** (`/web`).
2. **Database, Auth & Storage**: **Supabase** (PostgreSQL, Storage bucket `scan-images`, and Auth).
3. **Model Inference Backend**: Python FastAPI (`server.py`) serving the 343MB DINOv3 ViT-B/16 model (`croplens_dinov3_vitb16_512.pt`) with 3-View TTA, OOD guardrail, and Top-3 differential predictions on a GPU/CPU container (Render, Railway, Fly.io, or on-campus server).

---

## Part 1: Supabase Setup (Database, Storage & Auth)

1. Create a free project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase project dashboard.
3. Open `web/supabase/schema.sql` from this repository, copy the full content, paste it into the SQL Editor, and click **Run**.
   - This provisions the `profiles` and `diagnostic_scans` tables.
   - Configures automatic user profile creation upon signup.
   - Sets up Row Level Security (RLS) for Urban Farmers and Campus Admins.
   - Creates the public `scan-images` storage bucket with upload policies.
4. Retrieve your Supabase keys from **Project Settings > API**:
   - `Project URL` &rarr; `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key &rarr; `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` key &rarr; `SUPABASE_SERVICE_ROLE_KEY`
5. Retrieve your Postgres connection strings from **Project Settings > Database**:
   - Transaction Pooler (port 6543) &rarr; `DATABASE_URL` (append `?pgbouncer=true&connection_limit=10`)
   - Direct Session (port 5432) &rarr; `DIRECT_URL`
   - *Note on special characters*: If the database password contains special characters such as `@`, it must be URL-encoded (e.g., `@` becomes `%40`). Remove any placeholder brackets `[` `]` from the connection string.
6. Verify database connectivity:
   ```bash
   cd web
   npm run db:verify
   ```

---

## Part 2: Predefined Administrator Account & Recovery

The CropLens system designates standard registrations as `urban_farmer`. To provision the campus administrator account or recover forgotten admin credentials:

1. Copy `.env.example` to `.env.local` inside `/web` with your Supabase credentials:
   ```bash
   cd web
   cp .env.example .env.local
   ```
2. Run the admin recovery script:
   ```bash
   npm run reset-admin
   # or with custom credentials:
   npx tsx scripts/reset-admin.ts admin@qcu.edu.ph YourNewSecurePassword123!
   ```
This updates the admin password directly via Supabase Auth Admin API and sets `role = 'admin'` in `public.profiles`.

---

## Part 3: Python FastAPI Model Backend Deployment

The model backend requires PyTorch and the model weights file (`croplens_dinov3_vitb16_512.pt`, 343MB).

### Option A: Railway / Render (Docker or Python Service)
1. Point Railway/Render to this repository.
2. Build Command:
   ```bash
   pip install -r requirements.txt
   # or: pip install torch torchvision fastapi uvicorn pillow pydantic google-genai
   ```
3. Start Command:
   ```bash
   uvicorn server:app --host 0.0.0.0 --port $PORT
   ```
4. Set Environment Variables:
   - `GEMINI_API_KEY`: *(Optional)* For cloud verification cascade.
5. Copy the deployed service URL (e.g., `https://croplens-api-production.up.railway.app`).

### Option B: Local / On-Campus GPU Server
Run directly on campus hardware:
```bash
py server.py
# Runs FastAPI on http://0.0.0.0:8000
```

---

## Part 4: Frontend Deployment on Vercel

1. Import your Git repository into [Vercel](https://vercel.com).
2. Under **Project Settings**:
   - **Root Directory**: `web` (click Edit, select the `web` folder).
   - **Framework Preset**: Next.js.
   - **Build Command**: `prisma generate && next build`
3. Add the following **Environment Variables** in Vercel:
   | Variable | Description |
   | :--- | :--- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Anon public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role secret key |
   | `DATABASE_URL` | Supabase Pooler Postgres connection string |
   | `DIRECT_URL` | Supabase Direct Postgres connection string |
   | `FASTAPI_BACKEND_URL` | URL of your deployed Python FastAPI service |
4. Click **Deploy**.

---

## Part 5: Verification & Testing Checklist

- [ ] **Auth**: Sign up a test user &rarr; verifies user created with `role = 'urban_farmer'`.
- [ ] **Admin**: Run `npm run reset-admin` and log in &rarr; verifies Admin Badge and Admin Telemetry view appear.
- [ ] **Scan**: Upload or photograph a tomato leaf &rarr; verifies Top-3 Differential Diagnosis and 3-Tier Remediation display.
- [ ] **Interactive Switch**: Tap Candidate #2 &rarr; verifies Cultural/Organic/Chemical guidance updates for Candidate #2.
- [ ] **History**: Check `/history` &rarr; verifies scan card appears with thumbnail and crop filter.
- [ ] **Cascade Delete**: Delete a scan in history &rarr; verifies deletion in PostgreSQL and Supabase Storage bucket.
