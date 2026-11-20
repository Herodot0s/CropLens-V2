text = """# 4. Prototype

The CropLens V2 user interface is engineered as a responsive, online Redwood Botanical web platform built with Next.js 14 App Router, Tailwind CSS, and Ark UI primitives. Designed for both bright-daylight smartphone scouting at QCU urban farms and high-density administrative review on desktop displays, the application spans ten primary functional screens:

### Screen 1: Homepage and Check a Leaf Intake Interface (`/`)
* **Visual Structure & Components:** The top navigation pill renders links for **Home**, **History**, **Classes**, **Sign In / Profile**, and **SCAN** (plus **Admin** when signed in with `role = 'admin'`). The hero banner introduces QCU Urban Agriculture Leaf Diagnostics paired with the 3-step pipeline summary (*Capture the Leaf*, *Instant AI Diagnosis across 24 conditions*, and *Targeted IPM Solutions*). On the right, the **Check a Leaf** card displays supported crop badges (*Tomato*, *Eggplant*, *Okra*), a drag-and-drop file intake zone (JPEG, PNG, WebP up to 10 MB), the *Select Leaf Photo* button, optical framing pills (*1 Leaf*, *Bright Daylight*, *Fill the Frame*), and three quick-test sample leaf vouchers (`No photo? Test with a sample leaf`).
* **User Interaction Flow:** Visitors can either drop/select a local leaf image—which stages cleanly into `/scan` with client-side Canvas downscaling (`<= 1024px`, `< 4 MB`)—or click any sample leaf voucher to demonstrate an instant diagnosis across Tomato, Eggplant, or Okra.

### Screen 2: Authentication and Urban Farmer Registration (`/auth/login`, `/auth/register`)
* **Visual Structure & Components:** Powered by Supabase Auth (GoTrue), the **Sign In to CropLens** view features validated email/password inputs, a password visibility toggle, and password-recovery links. The **Register Farmer Account** view collects full name, email address, and confirmed password, clearly informing registrants that new accounts receive *Urban Farmer* privileges for saving cloud scan histories and monitoring historical treatments.
* **User Interaction Flow:** Farmers sign in or register directly inside `/auth/*`. Guest users remain able to perform immediate leaf diagnoses on `/scan` without logging in, whereas signed-in sessions unlock cloud scan persistence (`/history`), grounded **Specimen Advisories**, and role-gated workspaces.

### Screen 3: Leaf Scanner — Mandatory Crop Selection & Foliar Optical HUD (`/scan`)
* **Visual Structure & Components:** Once an image is staged or uploaded on `/scan`, the **Select Crop** card enforces **Mandatory Crop Selection** across three mutually exclusive options: **Tomato**, **Eggplant**, and **Okra** (no automatic species bypass). Directly beneath sits the dark-slate **Foliar Optical HUD** containing an elliptical dashed framing guide and *Align leaf blade within target zone* target reticle over the specimen preview.
* **User Interaction Flow:** After confirming crop lighting and centering inside the HUD, the grower taps *Tomato*, *Eggplant*, or *Okra* to initiate **3-view Foreground Leaf Isolation** (`100%`, `85%`, `70%`) and **Hierarchical Crop Gating** via `/api/scan`.

### Screen 4: Diagnostic Outcome, Botanical Symptom Profile & Three-Step IPM Actions (`/scan` Results)
* **Visual Structure & Components:** Valid diagnoses render a structured split view:
  - *Left Panel:* **Field Foliar Specimen** card showing the crop badge, captured leaf specimen, and an interactive *Inspect Lesion Details* zoom button.
  - *Right Dark Hero Card:* **Primary Diagnosis** banner displaying crop tag, advisory provenance pill (**Specimen Advisory** for signed-in grounded synthesis or **Standard Advisory** fallback), `EN | FIL` toggle button, condition name (*e.g., Leaf Mold*), Latin pathogen binomial (*Passalora fulva*), Tagalog subtitle, clinical overview, academic source badges (*Cornell*, *Penn State*, *DA-BPI*), and calibrated confidence tier badge (*High Confidence 100.0%*).
  - *Botanical Physical Symptom Profile:* Four-row trait breakdown covering **Spot Diameter**, **Chlorotic Halo**, **Sporulation**, and **Leaf Texture** alongside explicitly absent traits (*Not present: Concentric Rings*).
  - *Suggested IPM Actions:* Three-step progression arranged cleanly into **Step 1: Cultural & Sanitation Practice**, **Step 2: Organic & Biological Options**, and **Step 3: Chemical Controls (Last Resort)** with mandatory FPA Registration & PPE Safety Cautions (and automatic chemical suppression on Healthy foliage or Low confidence `< 0.50`).
* **User Interaction Flow:** Growers verify visual symptoms against the curated reference traits, switch freely between English (`EN`) and Filipino/Tagalog (`FIL`), expand academic citations, or inspect/export printable field records.

### Screen 5: Diagnostic Summary Card & Zoomable Lesion Inspection Modals
* **Visual Structure & Components:** Clicking *Diagnostic Summary Card* opens an official Quezon City University **CUAI Field Diagnostic Summary & Action Plan** modal displaying scan UUID, timestamp, crop species, primary diagnosis, specimen thumbnail, calibrated confidence meter, FPA safety disclaimer, an inline `EN | FIL` toggle, and *Print / Save PDF Summary*. Clicking *Inspect Lesion Details* opens a pan-and-zoom optical viewer.
* **User Interaction Flow:** Farmers export a clean PDF summary sheet for extension consultation or inspect small pycnidia/stippling spots at magnified resolution.

### Screen 6: Two-Stage Out-of-Distribution & Crop Mismatch Rejection Alerts
* **Visual Structure & Components:** When cosine similarity falls below $\\tau_{\\text{hard}} = 0.25$ (or fails **Verifier-Assisted Borderline OOD Rescue** across $0.25\\text{–}0.50$), CropLens suppresses disease classification and displays the **Unrecognized Foliage / Recapture Advised** modal reporting confidence score, exclusion explanation, and a 4-item **Recapture Quality Checklist** (*Single leaf blade centered*, *Excludes fruits/stems/soil*, *Natural daylight*, *15–30 cm sharp focus*) alongside *Dismiss & Review* and *Retake Photo*. If an unmasked prediction conflicts with the chosen species while still foliar, a non-destructive **Crop Mismatch Rejection** notice advises switching crop tabs.
* **User Interaction Flow:** Non-plant captures (such as household objects, blur, or wrong crops) are blocked safely from generating misleading treatment advice.

### Screen 7: Diagnostic Class Catalog — Leaf Disease & Pest Guide (`/classes`)
* **Visual Structure & Components:** The public **Leaf Disease & Pest Guide** displays all **24 Plant Conditions** across Tomato (10), Eggplant (8), and Okra (6) with an `EN | FIL` toggle, Crop tabs, Etiology filter chips (*24 All Categories*, *12 Fungal*, *7 Viral & Pests*, *2 Bacterial*, *3 Healthy Leaves*), live keyword/Tagalog search, and high-resolution photographic cards linking to each condition's full symptom profile and 3-step IPM guide.
* **User Interaction Flow:** Farmers and students browse reference leaf symptoms offline-from-field or pre-scan to visually compare suspect leaves before running AI diagnostics.

### Screen 8: Cloud Scan History & Non-Destructive Archival (`/history`)
* **Visual Structure & Components:** Authenticated farmers view their active cloud scans (`archived_by_user = false`) arranged chronologically with a crop filter bar (*All Crops*, *Tomato*, *Eggplant*, *Okra*), `EN | FIL` translation toggle, summary scan count, per-card *Details* zoom modal (supporting *Zoom 2x* inspection and calibrated confidence bars), and a non-destructive *Archive* control.
* **User Interaction Flow:** Growers track past field leaf checks across time or open any archived card's modal; archiving hides old items from `/history` while preserving institutional campus records in PostgreSQL.

### Screen 9: User Profile Management (`/profile`)
* **Visual Structure & Components:** Displays the user's account banner, RBAC role badge (*Admin* or *Urban Farmer*), governance status badge (*Active*), editable *Display Name* field, read-only *Email Address* / *Account Role* / *Account Status* / *Member Since* metadata, password update form, a **Personal Scan Summary** panel showing active saved scans and crop breakdowns, and an institutional notice explaining why self-service account deletion is disabled to protect campus surveillance provenance.
* **User Interaction Flow:** Users update display names or rotate passwords cleanly, with Admin users shown an *Open Admin Console* shortcut.

### Screen 10: Multi-Route Campus Admin Console (`/admin/*`)
* **Visual Structure & Components:** Role-gated strictly to active accounts with `role = 'admin'` via dedicated sub-routes sharing a workspace sidebar:
  - `/admin` (*Overview*): **Active Outbreak Signal (Last 7 Days)** alert banner (triggered when 3+ confirmed non-healthy scans affect the same pathology), KPI cards (*Total Campus Scans*, *Cloud Verifier Escalations %*, *Outbreak Signals*, *Median Inference Speed ms*), *Campus Governance* summary, *Cascade Resolution* breakdown (`local_resolved`, `cloud_verified`, `cloud_overridden`, `crop_mismatch`, `ood`), and *Export Telemetry CSV*.
  - `/admin/scans` (*Scan Explorer*): Searchable, filterable campus scan table with Ground-Truth Pathology Review drawer (`Confirmed`, `Disputed` + corrected crop/condition, `Unusable Specimen`) stored in `public.admin_scan_reviews`, plus *Export Reviewed Ground-Truth CSV*.
  - `/admin/surveillance`, `/admin/users`, `/admin/model`, `/admin/audit`: Deep-dive 7-day outbreak tables, account role/status moderation (`active`/`suspended`), live `/api/health` RTX 3070 & 4,533-sample Acceptance Gate monitors, and immutable `public.admin_audit_logs` inspection.
* **User Interaction Flow:** Campus coordinators monitor emerging disease outbreaks, audit real-world model agreement against pathologist reviews, and govern campus accounts non-destructively.
"""
