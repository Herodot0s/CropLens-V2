<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Whole-App Flow Polish, Admin Telemetry Accuracy, and Mobile Ergonomics -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-whole-app-flow-audit-and-ux-polish-20261118 -->
<!-- DSH-CREATED: 2026-11-18T16:56:00.000Z -->

## Origin & Maintainer's Words

Source: `/grill-with-docs` + automated `/browser` whole-app audit session (2026-11-18) across guest, live inference (`http://localhost:3000/api/scan` -> `http://127.0.0.1:8000/api/predict`), authenticated `Urban Farmer` (`/history`), and `Admin Console` (`/admin*`) routes:
> "lets run a whole app flow automated using /browser , and see what breaks/lacks so we can take notes of it and make a spec out of it. Capture may flow errors, bugs and determine what lacks."

Terminology aligned strictly with [`GLOSSARY.md`](../../GLOSSARY.md): `Primary Diagnosis`, `Specimen Advisory`, `Standard Advisory`, `Advisory Reference`, `Curated Advisory Corpus`, `Diagnostic Class Catalog`, `Diagnostic Scan Record`, `Diagnostic Summary Card`, `Vernacular Localization`, `Crop Mismatch Rejection`, `Out-of-Distribution Rejection`, `Model Acceptance Gate`, `Admin Console`, `Urban Farmer`, `Admin`.

## Problem Statement

An automated end-to-end walkthrough of CropLens V2 (covering `/`, `/scan`, `/classes`, `/history`, `/auth/login`, `/auth/register`, all six `/admin*` routes, `390×844` mobile viewports, and live `:3000` -> `:8000` multipart `/api/scan` checks with [`tests/fixtures/internet_images/`](../../tests/fixtures/internet_images/)) surfaced **11 verified bugs, data mismatches, accessibility defects, and UX gaps**:

1. **`/admin/model` Model Acceptance Gates Falsely Report `Fail` / `Below Target`**:
   [`reports/metrics.json`](../../reports/metrics.json) emits `top1_accuracy_target: 0.95`, `top1_accuracy_met: true`, `macro_f1_met: true`, `recall_floor_met: true`, and `all_passed: true` (`99.2%` Top-1 Accuracy, `98.5%` Macro F1, `88.6%` Per-Class Recall Floor). However, [`web/src/app/admin/model/page.tsx`](../../web/src/app/admin/model/page.tsx) checks `top1_passed`, `macro_f1_passed`, `recall_floor_passed`, `all_gates_passed`, and `top1_target` (which evaluate to `undefined`), rendering every gate as **`Fail`**, **`Below Target`**, a `92.0%` fallback target, and **`Recall Floor Gate Below 80% Target`**.
2. **Legacy `[object object]` `predictedCrop` Leakage on `Crop Mismatch` Scans**:
   Six persisted `Crop Mismatch` `Diagnostic Scan Records` in the database carry `predictedCrop = "[object object]"` (from a prior client submission bug before `parseScanCropInput` hardened `/api/scan`), rendering `[object object]` verbatim in `/history`, `/admin` (`Diagnostic Records`), `/admin/scans`, and `/admin/surveillance` (`Crop Species Distribution` & `Top Foliar Conditions`).
3. **`/admin` & `/admin/surveillance` Mislabel `OOD` and `Crop Mismatch` as `"Pathology"`**:
   [`web/src/app/admin/page.tsx`](../../web/src/app/admin/page.tsx) and [`web/src/app/admin/surveillance/page.tsx`](../../web/src/app/admin/surveillance/page.tsx) only check `isHealthyCondition(item.condition)` and ignore [`isNonDiagnosticCondition()`](../../web/src/lib/admin-domain.ts), tagging `Out-of-Distribution Rejection` (`Unknown`) and `Crop Mismatch` rows as `"Pathology"`. Additionally, `<select>` control text (`Window`, `Threshold`) is top-aligned inside `48px` inputs and single-count labels read `"1 scans"`.
4. **Mobile (`390×844`) Layout Collisions, Overflow & Touch Targets**:
   - [`CropSelectorCard.tsx`](../../web/src/app/scan/_components/CropSelectorCard.tsx) enforces `grid-cols-3` at all widths, causing Tomato, Eggplant, and Okra titles and binomials to overlap and clip on `390px` viewports.
   - [`ViewfinderConsole.tsx`](../../web/src/app/scan/_components/ViewfinderConsole.tsx) passes `size="lg"` alongside `min-h-[124px]`, inheriting `h-12` and `whitespace-nowrap` from [`button.tsx`](../../web/src/components/ui/button.tsx) so sub-labels sit flush/clipped and `"ONE-CLICK TEST →"` wraps into three lines on mobile.
   - `/` exhibits horizontal overflow at `390px`, [`BottomActionDock`](../../web/src/components/bottom-action-dock.tsx) overlaps the `<footer>` on `/` and `/scan`, and [`DiagnosticLanguageToggle`](../../web/src/components/diagnostic-language-toggle.tsx) buttons measure `~37×28px` (below the 48px `field-touch-target` minimum).
5. **Mobile Shutter Trigger & Scan Reset State Defects**:
   - Tapping the raised mobile `BottomActionDock` `Scan` button from `/` navigates to `/scan?trigger=camera` without a crop; [`ViewfinderConsole.tsx`](../../web/src/app/scan/_components/ViewfinderConsole.tsx) ignores `autoTriggerCamera` when `selectedCrop` is `null`, silently dropping the camera intent.
   - [`resetScan()`](../../web/src/app/scan/page.tsx) clears image and result state when clicking `"Scan Another Leaf"` but retains the previous specimen's `selectedCrop`.
6. **Incomplete & Duplicated `FIL` `Vernacular Localization`**:
   - [`DiagnosisWorkstation.tsx`](../../web/src/app/scan/_components/DiagnosisWorkstation.tsx) and [`PrescriptionCardDialog`](../../web/src/components/prescription-card-dialog.tsx) print `"Tagalog: Bacterial Spot sa Kamatis"` directly beneath `"Bacterial Spot sa Kamatis"` when `FIL` is active.
   - Diagnostic-finding labels (`"Cloud Verified"`, `"Foliar Severity"`, `"Disease Stage"`, `"Lesion Distribution"`) and the `Cloud Verifier` rationale remain English or mixed in `FIL`, and `"Lesion Distribution"` truncates with ellipsis in `PrescriptionCardDialog`.
7. **Demo Specimen Missing `Advisory References` & Duplicate Print Controls**:
   - `FIELD_DEMO_SAMPLES` in [`web/src/lib/demo-samples.ts`](../../web/src/lib/demo-samples.ts) omits corpus `references` and review attribution on `standard_advisory`, displaying `0 sources · Pending review` on the Tomato Bacterial Spot demo even though the `Diagnostic Class Catalog` exposes 4 curated `Advisory References` for that class.
   - `PrescriptionCardDialog` renders duplicate `Print / Save PDF Summary` buttons in its sticky header and footer.
8. **Guest `/history` Misleading Empty State & Async Filter Race Condition**:
   - Unauthenticated `/history` visitors see `"You haven't scanned any crop foliage yet"` in [`web/src/app/history/page.tsx`](../../web/src/app/history/page.tsx) with no notice that `Diagnostic Scan Records` require signing in and no `Sign In` CTA.
   - `fetchScans()` lacks an `AbortController` / request sequence guard, so rapid crop-filter clicks allow aborted or stale responses to leave `/history` stuck displaying `0` scans.
9. **Auth Hydration Flash, Duplicate Profile Requests & Unauthenticated `/admin*` Guardrail**:
   - [`Navbar.tsx`](../../web/src/components/Navbar.tsx) initializes `loading = false`, briefly flashing `Sign In` before `getSession()` resolves, and truncates long admin names (`QCU Campus Adminis...`) at `max-w-[140px]`.
   - Both `Navbar` and [`AdminShell`](../../web/src/components/admin/admin-shell.tsx) independently fetch `GET /api/auth/profile` on navigation.
   - Signed-out visits to `/admin`, `/admin/scans`, and `/admin/users` render HTTP 200 `"Access Denied"` with only `"Return to Leaf Scanner"` instead of redirecting to `/auth/login?next=...`.
10. **Auth Form Usability & `Urban Farmer` Password Recovery**:
    - [`login/page.tsx`](../../web/src/app/auth/login/page.tsx) and [`register/page.tsx`](../../web/src/app/auth/register/page.tsx) lack show/hide password toggles, register lacks confirm-password validation, and `/auth/login` lacks a `"Forgot Password?"` recovery option.
11. **Invalid HTML Landmark & Interactive Element Nesting**:
    - Nested `<main>` inside [`layout.tsx`](../../web/src/app/layout.tsx)'s `<main>` in [`ClassesCatalogClient.tsx`](../../web/src/app/classes/_components/ClassesCatalogClient.tsx) and [`AdminShell`](../../web/src/components/admin/admin-shell.tsx).
    - Nested `<button>` inside `<div role="button">` in [`HeroIntakeConsole.tsx`](../../web/src/app/_components/HeroIntakeConsole.tsx), and `<Button>` elements wrapped inside `<Link>` (`<a>`) in `/history` and `/admin*`.

## Live API Check Baseline (2026-11-18)

Programmatic multipart `POST http://localhost:3000/api/scan` checks executed against the running Next.js (`:3000`) and FastAPI (`:8000` on `cuda`, `24` classes) servers using [`tests/fixtures/internet_images/`](../../tests/fixtures/internet_images/):
- `Tomato-bacterial-internet.jpg` (`crop="Tomato"`): `HTTP 200`, `Tomato` / `Septoria Leaf Spot`, `confidence=0.5855`, `verification_status="local_timeout_fallback"`, `standard_advisory_refs_count=4`.
- `Tomato-bacterial-internet.jpg` (`crop="Eggplant"`): `HTTP 200`, `crop_mismatch=true`, `is_ood=true`, `detected_crop="Tomato"`, `verification_status="crop_mismatch"`.
- `eggplant Phytophthora Blight.jpeg` (`crop="Eggplant"`): `HTTP 200`, `crop_mismatch=true`, `detected_crop="Tomato"`, `verification_status="crop_mismatch"`.

Model weights, cascade thresholds, and OOD/mismatch ML calibration remain out of scope for this polish specification.

## Solution & Implementation Decisions

### 1. Admin Telemetry, Gate Parity, and Legacy Data Cleanup
- **Acceptance Gate Normalization (`/api/admin/model` & `/admin/model`)**:
  - Normalize `gates` in [`web/src/app/api/admin/model/route.ts`](../../web/src/app/api/admin/model/route.ts) (and defensively in [`web/src/app/admin/model/page.tsx`](../../web/src/app/admin/model/page.tsx)) to read `reports/metrics.json`'s canonical keys (`top1_accuracy_target`, `macro_f1_target`, `recall_floor_target`, `top1_accuracy_met`, `macro_f1_met`, `recall_floor_met`, `all_passed`) with fallback support for legacy `*_passed` / `*_target` aliases.
  - Lock the header badge to reflect `all_passed` honestly (`"All Acceptance Gates Passed"` vs. specific failing gate).
- **Condition Tier Classification (`/admin` & `/admin/surveillance`)**:
  - Introduce a pure domain helper in [`web/src/lib/admin-domain.ts`](../../web/src/lib/admin-domain.ts) classifying conditions into three tiers: `Healthy` (`isHealthyCondition`), `Guardrail / OOD` (`isNonDiagnosticCondition`), and `Pathology` (everything else).
  - Apply it across `/admin` (`Prevalent Foliar Pathologies`) and `/admin/surveillance` (`Top Foliar Conditions`), vertically center `<select>` labels in `surveillance/page.tsx`, and singularize `1 scan` vs. `N scans`.
- **Legacy `[object object]` Remediation**:
  - Add an idempotent cleanup script/migration step to repair existing DB rows where `predictedCrop` equals `"[object object]"` / `"[object Object]"` (mapping to `cropContext` when canonical, otherwise `"Unknown"`).
  - Add a defensive `sanitizeCropLabel()` helper in `admin-domain.ts` / `taxonomy.ts` so non-canonical object strings never render verbatim across `/history`, `/admin`, `/admin/scans`, or `/admin/surveillance`.

### 2. Auth Provider, Guardrail Redirects, and `Urban Farmer` Password Reset
- **Unified Auth & Profile Context**:
  - Introduce a shared client auth/profile context (mounted in `RootLayout`) that resolves `supabase.auth.getSession()` and `GET /api/auth/profile` once per session/auth-event instead of duplicating fetches in `Navbar` and `AdminShell`.
  - Initialize auth state as `loading: true` so `Navbar` avoids flashing `Sign In` before hydration, and widen/refine the signed-in identity label so `"QCU Campus Administrator"` displays cleanly without `Adminis...` clipping.
- **Unauthenticated `/admin*` Redirect**:
  - In `AdminShell`, when `loading` finishes with no session (`!session`), redirect via `router.replace('/auth/login?next=' + encodeURIComponent(pathname))` rather than rendering `"Access Denied"`. Reserve `"Access Denied"` strictly for signed-in non-admin `Urban Farmer` accounts.
- **Auth Form Usability & Password Recovery**:
  - Add accessible show/hide password toggles (`48px` hit targets) to [`login/page.tsx`](../../web/src/app/auth/login/page.tsx) and [`register/page.tsx`](../../web/src/app/auth/register/page.tsx), plus confirm-password matching on registration.
  - Add a `"Forgot Password?"` flow on `/auth/login` (invoking `supabase.auth.resetPasswordForEmail()` targeting `/auth/reset-password`) and a `/auth/reset-password` recovery page for `Urban Farmers`, displaying clear campus-coordinator fallback instructions if email delivery is unavailable or rate-limited. Keep [`reset-admin`](../../web/scripts/reset-admin.ts) (`Admin Recovery Countermeasure`) unchanged.
  - Honor `?next=...` safe internal redirects after login on `/auth/login` (defaulting to `/scan`).

### 3. `/history` Guest Callout & Filter Concurrency
- **Explicit Guest Gate**:
  - Track authentication state explicitly on `/history`. For signed-out guests, replace the misleading `"You haven't scanned any crop foliage yet"` state with a clear callout explaining that guest scans are ephemeral and `Diagnostic Scan Records` are saved per signed-in `Urban Farmer` account, with a primary **`Sign In`** link (`/auth/login?next=/history`) and secondary **`Scan a Leaf`** link (`/scan`).
- **Abort-Safe Filter Fetching**:
  - Guard `fetchScans()` in [`web/src/app/history/page.tsx`](../../web/src/app/history/page.tsx) with an `AbortController` and monotonic request sequence counter, ignoring `AbortError` responses so rapid crop-filter clicks always converge on the latest selection.

### 4. `/scan` Mobile Ergonomics, Camera Intent & `Vernacular Localization`
- **Mobile `390×844` Responsive Fixes**:
  - [`CropSelectorCard.tsx`](../../web/src/app/scan/_components/CropSelectorCard.tsx): change `SegmentGroup` layout to `grid-cols-1 sm:grid-cols-3` so crop cards stack cleanly on narrow phones with zero overlap.
  - [`ViewfinderConsole.tsx`](../../web/src/app/scan/_components/ViewfinderConsole.tsx): fix capture tile button styling (`h-auto min-h-[124px] py-4 whitespace-normal`) so sub-labels have breathing room and `"One-Click Test →"` never wraps awkwardly; keep `cameraInputRef` gated on `Boolean(selectedCrop)`.
  - [`BottomActionDock.tsx`](../../web/src/components/bottom-action-dock.tsx) & [`layout.tsx`](../../web/src/app/layout.tsx): ensure sufficient bottom clearance above the fixed dock (`pb-28 md:pb-0` on `<main>` or footer wrapper) and eliminate horizontal overflow at `390px` on `/` and `/scan`.
  - [`DiagnosticLanguageToggle.tsx`](../../web/src/components/diagnostic-language-toggle.tsx): raise toggle button height/width to meet `48px` `field-touch-target` ergonomics (or `min-h-[44px] min-w-[44px]` mobile accessibility target with comfortable spacing).
- **Camera Intent & Scan Reset**:
  - When arriving via `/scan?trigger=camera` without a pre-selected crop, persist pending camera intent in state and automatically launch the camera stream as soon as the user selects Tomato, Eggplant, or Okra in Step 1 (showing a brief prompt in Step 1/2), while clearing pending intent if the user uploads from gallery or resets.
  - Clear `selectedCrop` (`setSelectedCrop(null)`), `croplens_staged_image`, and query/demo state cleanly inside [`resetScan()`](../../web/src/app/scan/page.tsx).
- **`Vernacular Localization` & Demo `Advisory References`**:
  - Strictly honor [`GLOSSARY.md`](../../GLOSSARY.md) (`Vernacular Localization`) & `ADR-0025`:
    - Suppress the redundant `"Tagalog: ..."` subtitle in `DiagnosisWorkstation` and `PrescriptionCardDialog` whenever `diagnosticLanguage === "fil"` (or when `vernacularName` matches `conditionTitle`).
    - Localize all remaining diagnostic-finding labels in `FIL` (`"Cloud Verified"`, `"Foliar Severity"`, `"Disease Stage"`, `"Lesion Distribution"`, and `Specimen Advisory` / `Diagnostic Summary Card` provenance tags), and prevent `"Lesion Distribution"` text truncation inside `PrescriptionCardDialog`.
    - When `Cloud Verifier` rationale prose has no Filipino translation (e.g., cached English rationale from older records), label its heading accurately and avoid mixing English sentence fragments inside untranslated labels.
  - Deduplicate the Print action in `PrescriptionCardDialog` (keep one primary `Print / Save PDF Summary` button in the dialog header bar and remove the redundant footer duplicate).
  - Enrich `FIELD_DEMO_SAMPLES` (or fallback in `resolveActiveAdvisory` / `demo-samples.ts`) with each class's canonical `references`, `remediation_references`, `symptom_references`, `clinical_references`, `reviewed_by`, and `reviewed_at` from `corpus-advisories.json` so demo specimens display their real `Advisory References` instead of `0 sources`.

### 5. Semantic HTML & Accessibility Cleanup
- Replace nested `<main>` tags inside [`ClassesCatalogClient.tsx`](../../web/src/app/classes/_components/ClassesCatalogClient.tsx) and [`admin-shell.tsx`](../../web/src/components/admin/admin-shell.tsx) with `<section>` or `<div>` so `layout.tsx` remains the sole top-level `<main>` landmark.
- Eliminate interactive nesting across:
  - [`HeroIntakeConsole.tsx`](../../web/src/app/_components/HeroIntakeConsole.tsx): restructure the dropzone wrapper so the file-picker CTA `<button>` is not nested inside a `<div role="button">`.
  - `/history`, `/admin*`, and any remaining `<Link><Button>` pairs: use styled `<Link>` (`buttonVariants(...)`) directly so `<a>` never wraps `<button>`.

## Proposed Ticket Slicing

1. **Ticket 01 — Admin Model Acceptance Gates, Surveillance Condition Badges & `[object object]` Cleanup**:
   Normalize `/api/admin/model` gate fields to match `reports/metrics.json`, add `Guardrail / OOD` condition tiering + `<select>` alignment + singular scan counts on `/admin` and `/admin/surveillance`, add `sanitizeCropLabel()`, and include an idempotent DB cleanup script for legacy `"[object object]"` rows.
2. **Ticket 02 — Shared Auth Context, Navbar Flash/Truncation Fix, `/admin*` Redirect & Password Recovery**:
   Create shared `AuthProfileProvider`, eliminate duplicate `/api/auth/profile` calls and `Sign In` flash, fix admin name truncation, redirect unauthenticated `/admin*` to `/auth/login?next=...`, and add password visibility toggles + `"Forgot Password?"` / `/auth/reset-password` + confirm-password on `/auth/login` & `/auth/register`.
3. **Ticket 03 — `/history` Guest Sign-In Gate & Abort-Safe Filter Fetching**:
   Add explicit unauthenticated guest explanation + `Sign In` CTA on `/history`, and add `AbortController` + sequence guard to `fetchScans()`.
4. **Ticket 04 — Mobile (`390×844`) Layout Ergonomics, `?trigger=camera` Intent & `resetScan()`**:
   Stack `CropSelectorCard` (`grid-cols-1 sm:grid-cols-3`), fix `ViewfinderConsole` button sizing & `ONE-CLICK TEST` wrapping, fix `/` horizontal overflow & `BottomActionDock` footer clearance, size `DiagnosticLanguageToggle` touch targets, carry `?trigger=camera` across Step 1 selection, and clear `selectedCrop` in `resetScan()`.
5. **Ticket 05 — `Vernacular Localization` Parity, Demo `Advisory References`, & Summary Card Polish**:
   Suppress duplicate `Tagalog:` line in `FIL`, localize `Cloud Verified` / `Foliar Severity` / `Disease Stage` / `Lesion Distribution` in `DiagnosisWorkstation` and `PrescriptionCardDialog`, remove `Lesion Distribution` ellipsis clipping, deduplicate Print button, and sync `FIELD_DEMO_SAMPLES` `Advisory References` from `corpus-advisories.json`.
6. **Ticket 06 — Semantic HTML Landmark & Interactive Nesting Remediation**:
   Remove nested `<main>` in `ClassesCatalogClient.tsx` and `admin-shell.tsx`, decouple `<div role="button">` vs `<button>` in `HeroIntakeConsole.tsx`, and replace `<Link><Button>` pairs with `buttonVariants` links.

## User Stories

1. As an `Admin`, I want `/admin/model` to read `reports/metrics.json`'s real `*_met` and target fields accurately, so passing Acceptance Gates (`99.2%` Top-1, `98.5%` Macro F1, `88.6%` Recall Floor) do not falsely display `Fail`.
2. As an `Admin`, I want legacy `"[object object]"` crop rows cleaned up and `OOD` / `Crop Mismatch` rows categorized as `Guardrail / OOD` instead of `Pathology`, so campus telemetry is trustworthy.
3. As an `Admin`, I want visiting `/admin*` while signed out to redirect cleanly to `/auth/login?next=...` instead of showing `"Access Denied"`.
4. As an `Urban Farmer` on a `390px` phone, I want Step 1 crop cards stacked cleanly, the footer visible above `BottomActionDock`, and the raised `Scan` button to honor my camera intent once I pick a crop, so field capture works without overlap or dead taps.
5. As a Filipino-speaking `Urban Farmer`, I want `FIL` `Vernacular Localization` to translate all diagnostic-finding labels cleanly without printing my disease name twice (`Tagalog: ...`).
6. As a guest user exploring `/scan` demo specimens and `/history`, I want demo specimens to display their class's real `Advisory References` and `/history` to explain clearly that saving `Diagnostic Scan Records` requires signing in.
7. As an `Urban Farmer`, I want password visibility toggles and a `"Forgot Password?"` reset path on `/auth/login` so I am not locked out of my account.
8. As a screen-reader or keyboard user, I want single `<main>` landmarks and zero nested interactive `<button>`/`<a>` elements across every route.

## Testing Decisions

Seams to verify via Vitest (`npm.cmd --prefix web test`), `npm.cmd --prefix web run i18n:verify`, `npm.cmd --prefix web run build`, and Pytest:
1. **Model Acceptance Gate Contract**: Test `/api/admin/model` and `AdminModelHealthPage` directly against the real [`reports/metrics.json`](../../reports/metrics.json) schema (`*_met`, `all_passed`, `top1_accuracy_target: 0.95`) asserting all three gates render `Pass` / `All Acceptance Gates Passed`.
2. **Admin Domain & Sanitization**: Unit-test `sanitizeCropLabel()` on `"[object object]"` / `"[object Object]"` and condition tier classification (`Healthy`, `Pathology`, `Guardrail / OOD`) on `/admin` and `/admin/surveillance`.
3. **Auth Provider & Guardrail Redirects**: Test `Navbar` loading state (no premature `Sign In` flash while resolving), `AdminShell` redirect to `/auth/login?next=...` when signed out vs `"Access Denied"` for signed-in `Urban Farmer`, and `/auth/login` `"Forgot Password?"` + password toggle DOM behavior.
4. **History Guest Gate & Concurrency**: Test `/history` unauthenticated view renders guest sign-in callout (not `"You haven't scanned any crop foliage yet"`) and test rapid filter switching cancels/ignores superseded responses.
5. **Scan Workstation, Demo References & `FIL` Localization**: Render `DiagnosisWorkstation`, `PrescriptionCardDialog`, `CropSelectorCard`, `ViewfinderConsole`, and `scan/page.tsx` asserting: `FIL` has no duplicate `Tagalog:` line and translates severity/stage/verifier labels; demo specimen renders non-empty `Advisory References`; `PrescriptionCardDialog` has 1 Print button; `?trigger=camera` triggers camera after Step 1 crop pick; `resetScan()` clears `selectedCrop`.
6. **Semantic HTML Structure**: Render tests checking no nested `<main>` on `/classes` or `/admin` and no `<button>` nested inside `<a>` or `[role="button"]`.

## Out of Scope

- Offline in-browser ML inference or guest `localStorage` scan persistence.
- Generating raster PNG image downloads from `Diagnostic Summary Card` (existing `Print / Save PDF Summary` remains the export mechanism).
- Changing `Admin Recovery Countermeasure` (`web/scripts/reset-admin.ts`) CLI workflow.
- Retraining DINOv3 or modifying `Crop Mismatch Rejection` / `Confidence-Gated Cascade` ML thresholds.
