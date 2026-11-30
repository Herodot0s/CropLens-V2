<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Always-On Multimodal Specimen Integrity Gate and Typed Rejection Guardrails -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-specimen-integrity-guardrail-20261130 -->
<!-- DSH-CREATED: 2026-11-30T11:50:00.000Z -->

## Problem Statement

Urban Farmers and campus evaluators testing CropLens V2 can currently submit invalid or manipulated images—such as two-crop collages (combining an Okra leaf and a Tomato leaf into a single frame) or leaf photos with drawn markers, circles, or digital annotations—and still receive a confident disease diagnosis and IPM remediation plan. Two gaps cause this:

1. Locally confident scans bypass the **Cloud Diagnostic Verifier** (`gemini-3.5-flash-lite`) altogether under the current **Confidence-Gated Cascade** (`ADR-0019`), leaving local visual embeddings to accept collages or marked-up leaves whenever central crops resemble a target class.
2. Even when the **Cloud Diagnostic Verifier** is invoked, its instructions set `is_ood = false` whenever genuine Tomato, Eggplant, or Okra foliage appears anywhere in the image, without rules or schema fields to reject collages, co-subject multi-species frames, digital edits, or screenshots.
3. When a scan is rejected, the interface shows the same generic **Out-of-Distribution Rejection** message (*"Unrecognized Foliage"*) rather than explaining why an edited or combined photo was blocked, and guest visitors on `/scan` do not see a Google Gemini processing notice even though every scan above the hard rejection floor will now be checked in the cloud.

## Solution

Strengthen CropLens V2 with an always-on multimodal **Specimen Integrity Gate** in `gemini-3.5-flash-lite` for every scan that clears the local hard out-of-distribution floor (`peak_cosine >= 0.25`), backed by **Specimen Integrity Rejection**, five typed rejection reasons, explicit Philippine urban-farm allow-list boundaries, two-track telemetry, and end-to-end persistence and UI updates:

- **Always-On Two-Track Cloud Integrity Gate**: Keep the zero-cost `< 0.25` local cosine rejection floor untouched. For confident local scans (`peak_cosine >= 0.50`, `confidence >= 0.75`, `top2_margin >= 0.15`, and no local cross-crop conflict), run a compact integrity-gate check with `gemini-3.5-flash-lite` under the `10.0s` timeout budget and failover chain while preserving local DINOv3 classification authority on valid leaves (`verification_status = "local_resolved"`, `verifier_used = false`, `integrity_checked = true`). For borderline scans, evaluate specimen integrity, **Out-of-Distribution Rejection**, **Crop Mismatch Rejection**, and differential pathology in a single merged assessment call.
- **Typed `Specimen Integrity Rejection` & Field Allow-List**: Reject `composite_or_collage`, `multi_species_frame`, `digitally_edited_or_annotated`, `indirect_or_synthetic_media`, and `insufficient_leaf_quality` while explicitly permitting normal single-leaf cropping, non-overlapping corner phone camera watermarks or date stamps, Tomato compound leaves and blurred same-species background foliage, natural farm backgrounds, and ambiguous natural leaf deposits (powdery mildew, sooty mold, dried mud, or spray residue).
- **Split Outage Resilience & Universal Disclosure**: Preserve the split availability policy during Gemini timeouts or quota errors (failing closed when `peak_cosine < 0.50` and failing open to local DINOv3 as `local_timeout_fallback` when `peak_cosine >= 0.50`), and display an accurate Google Gemini disclosure notice to both guest visitors and signed-in **Urban Farmers** on `/scan`.
- **Tailored Bilingual Farmer UX, Clean History & Structured Admin Telemetry**: Persist typed `rejection_reason` and `integrity_rejected` status under `ADR-0032` schema governance, render tailored English and everyday QC Taglish rejection cards and recapture checklists on `/scan`, hide empty symptom/IPM sections on rejected `/history` dossiers, and surface `Integrity Rejected` stage badges, telemetry breakdowns, drawer details, and CSV export fields in the **Admin Console** without polluting **Outbreak Signals**.

## User Stories

1. As an `Urban Farmer`, I want a combined split-screen or collage photo (such as Okra and Tomato leaves stitched together, or two leaves of the same crop combined) to be rejected with a clear explanation, so that I do not receive a false diagnosis from a composite image.
2. As an `Urban Farmer`, I want a photo showing two distinct crop species held side-by-side in the foreground (such as Okra and Tomato together) to be rejected with guidance to photograph one crop leaf at a time, so that cross-species symptoms are never mixed.
3. As an `Urban Farmer`, I want a leaf photo containing drawn markers, pen scribbles, digital circles, arrows, stickers, or painted spots to be rejected as digitally annotated, so that manual markings are never mistaken for foliar lesions or allowed to pass validation.
4. As an `Urban Farmer`, I want a phone screenshot (showing UI chrome or black letterboxing), a photo of a monitor/laptop screen, a printed photo, or an AI-generated/illustrated leaf to be rejected as indirect or synthetic media, so that only genuine field captures are diagnosed.
5. As an `Urban Farmer`, I want an extremely blurry, severely over/under-exposed, or distant whole-plant photo with no inspectable foreground leaf to be rejected with recapture guidance, so that low-quality captures do not trigger unreliable IPM advice.
6. As an `Urban Farmer`, I want a normal cropped photo of a single affected leaf to be accepted without being flagged as tampered, so that I can center my leaf cleanly before uploading.
7. As an `Urban Farmer` using a budget Android smartphone (such as Redmi, Realme, or Tecno) that stamps a small brand watermark or date in the corner away from the leaf blade, I want my photo to be accepted normally, so that default camera settings do not block me.
8. As an `Urban Farmer` photographing a naturally compound Tomato leaf (multiple leaflets on one stem) or a single foreground leaf against soil, pots, or blurred background foliage of the same plant, I want my photo to pass validation, so that real urban farm conditions are supported.
9. As an `Urban Farmer` scanning a real leaf coated with powdery mildew, sooty mold, dried mud splatters, or chalky spray residue, I want those natural deposits given the benefit of the doubt rather than flagged as marker edits, so that genuine field specimens are diagnosed accurately.
10. As an `Urban Farmer` who accidentally selected the wrong target crop in Step 1—even when the local model appears confident—I want the always-on **Cloud Diagnostic Verifier** to catch the species disagreement and offer the one-tap **Crop Mismatch Rejection** switch, so that I get a species-accurate diagnosis.
11. As a guest visitor on `/scan`, I want to see a clear notice that uploaded leaf photos are checked by Google Gemini for image integrity and species verification, so that I understand how my image is processed before scanning.
12. As a signed-in `Urban Farmer` on `/scan`, I want to see an accurate notice that my leaf photo is checked by Google Gemini for image integrity, verification, and my scan-specific **Specimen Advisory**, so that the disclosure matches the actual pipeline.
13. As an `Urban Farmer` scanning a genuine high-confidence leaf during a temporary Gemini quota spike or timeout, I want the system to fail open cleanly to the local model rather than leaving me stuck—while still failing closed when local similarity is borderline—so that field reliability stays high.
14. As an `Urban Farmer` reviewing my **Diagnostic Scan Records** in `/history`, I want integrity-rejected scans to display a clear rejection badge and explanation without empty Symptom Profile, Suggested IPM Actions, or Philippine Sources sections, so that rejected records are unambiguous.
15. As an `Admin`, I want `/admin` telemetry, the scan detail drawer, and CSV exports to distinguish `Integrity Rejected` scans and their specific `rejection_reason` from genuine borderline escalations (`verifier_used`) and exclude all rejected scans from **Outbreak Signals**, so that campus surveillance stays accurate and tampering or capture issues can be audited.
16. As a system maintainer, I want an opt-in live `gemini-3.5-flash-lite` adversarial and field smoke harness, so that I can verify real prompt rejection and allow-list accuracy against actual collages, marked-up leaves, and QCU field photos without slowing automated offline tests.

## Implementation Decisions

- **Governing Architecture Decision & Glossary**: Record the design in `ADR-0036` (amending `ADR-0019` and `ADR-0027`, while preserving `ADR-0032`, `ADR-0025`, `ADR-0030`, and `ADR-0035`) and update the project glossary with **`Specimen Integrity Rejection`** plus sharpened definitions for **`Cloud Diagnostic Verifier`** and **`Confidence-Gated Cascade`**.
- **Canonical Rejection Taxonomy & Field Allow-List**: Define a nullable five-value `rejection_reason` domain contract:
  - `composite_or_collage`: stitched collages, split-screens, grids, before/after panels, or picture-in-picture layouts (even when showing the same crop).
  - `multi_species_frame`: two or more distinct crop species positioned as foreground co-subjects (such as Okra + Tomato).
  - `digitally_edited_or_annotated`: drawn marker/pen strokes, circles, arrows, stickers, text overlays over or around the leaf, or artificial spot/color manipulation.
  - `indirect_or_synthetic_media`: phone screenshots showing UI bars or letterboxing, photos of screens/monitors, printed paper photos, illustrations, 3D renders, or AI-generated foliage.
  - `insufficient_leaf_quality`: extreme motion/focus blur, unusable glare or darkness, or distant canopy/whole-plant shots lacking an inspectable foreground leaf.
  - Explicitly permit inside Gemini's prompt: normal single-leaf photo cropping, non-overlapping corner phone camera watermarks/timestamps, natural compound Tomato leaves and blurred same-species background foliage, natural QCU farm backgrounds, and ambiguous natural organic deposits (powdery mildew, sooty mold, dried mud, spray residue).
- **100% Multimodal Verification Engine (No Local Pixel Heuristics)**: Perform all integrity detection inside `gemini-3.5-flash-lite` using structured Pydantic schemas, temperature `0.1`, the existing `10.0s` borderline timeout budget, and the existing model failover chain—without adding brittle local edge/seam or color-saturation heuristics.
- **Cloud Diagnostic Verifier Interface Expansion**:
  - Add a compact integrity-gate schema (`SpecimenIntegritySchema`: `integrity_ok`, `rejection_reason`, `is_ood`, `detected_crop`, `confidence`, `rationale`) and a lightweight `check_integrity(image_bytes, crop_context)` capability on the **Cloud Diagnostic Verifier** adapter for confident local scans, omitting corpus/remediation injection to keep latency low.
  - Extend `UnifiedAssessmentSchema` and `CloudVerificationResult` with nullable `rejection_reason` so borderline scans perform integrity checking, **Out-of-Distribution Rejection**, **Crop Mismatch Rejection**, and differential diagnosis in a single call.
- **Confidence-Gated Cascade Two-Track Execution & Telemetry**:
  - Scans below the hard OOD floor (`peak_cosine < 0.25`) reject locally with zero cloud calls (`verifier_used = false`, `integrity_checked = false`).
  - Confident scans (`peak_cosine >= 0.50`, `confidence >= 0.75`, `top2_margin >= 0.15`, no local conflict) run the compact integrity gate when a verifier is configured:
    - Integrity pass & crop agreement → keep DINOv3's diagnosis with `verification_status = "local_resolved"`, `verifier_used = false`, `integrity_checked = true`.
    - Supported crop mismatch → reject as **Crop Mismatch Rejection** (`is_ood = true`, `crop_mismatch = true`, `detected_crop`, `verification_status = "crop_mismatch"`, `verifier_used = true`, `integrity_checked = true`).
    - Non-leaf OOD → reject as **Out-of-Distribution Rejection** (`is_ood = true`, `verification_status = "cloud_verified"`, `verifier_used = true`, `integrity_checked = true`).
    - Integrity failure → reject as **Specimen Integrity Rejection** (`is_ood = true`, `crop = "Out of Distribution"`, `condition = "Specimen Integrity Rejected"`, `verification_status = "integrity_rejected"`, `rejection_reason`, `verifier_used = true`, `integrity_checked = true`, `advisory_source = "none"`).
    - Timeout / `429` / API error → preserve split policy: fail open to local DINOv3 (`verification_status = "local_timeout_fallback"`, `verifier_used = false`, `integrity_checked = false`) when `peak_cosine >= 0.50`; fail closed to OOD when `peak_cosine < 0.50`.
  - Provide an explicit local-only option or `verifier = None` path so offline model benchmarks can run deterministically without requiring cloud calls.
- **Diagnostic HTTP API Contract**: Extend FastAPI diagnostic responses with additive fields `rejection_reason` (nullable string) and `integrity_checked` (boolean, default `false`), keeping `is_ood = true` on integrity rejections so guest and signed-in flows withhold disease advisories and **Outbreak Signals** automatically exclude rejected scans.
- **Database Schema & Immutability Governance (`ADR-0032`)**:
  - Update the Prisma schema and create a non-destructive Prisma migration adding nullable `rejection_reason` with a `CHECK` constraint enforcing the 5 canonical values (or `NULL`), and expanding `diagnostic_scans_verification_status_check` to include `'integrity_rejected'`.
  - Update the Supabase client-immutability trigger overlay so `rejection_reason` cannot be modified via direct client updates, and verify against the live database.
  - Keep persisting rejected scans (including Supabase Storage imagery) for signed-in users in the Next.js `/api/scan` BFF route and project `rejectionReason` in `/api/scans`, `/api/admin/scans`, and `/api/admin/telemetry`.
- **Farmer `/scan` UX, Bilingual QC Taglish & Disclosure**:
  - Render tailored English and everyday Metro Manila / Quezon City Taglish (`EN | FIL`) titles, explanations, and recapture guidance for all 5 `rejection_reason` codes in both the inline alert card and modal warning dialog, falling back cleanly to existing **Out-of-Distribution Rejection** copy when `rejection_reason` is null.
  - Update the Recapture Quality Checklist to state explicitly that the photo must be an original, unedited single-leaf capture (no collages, drawings/markers, or screenshots), maintaining strict English/Filipino dictionary and locale parity and passing all banned-term checks (`ADR-0025`, `ADR-0030`).
  - Update `/scan` header disclosure so guests see the Google Gemini image-integrity & species-verification notice and signed-in users see the integrity, verification, and **Specimen Advisory** notice.
- **`/history` & `/admin` Integration**:
  - In `/history` cards and inspection dossiers, surface the typed rejection badge and diagnostic rationale for `integrity_rejected` / `isOod` records while hiding empty Symptom Profile, Suggested IPM Actions, and Philippine Sources sections when `isOod` is true.
  - In the **Admin Console**, add an `"Integrity Rejected"` resolution stage label/tone, add `integrityRejected` to `cascadeBreakdown` telemetry (excluding it from `localResolved` and `cloudVerified` counts), classify integrity-rejected conditions under `"Guardrail / OOD"`, display `rejectionReason` in the scan detail drawer, and include it in telemetry CSV exports.

## Testing Decisions

- Good tests verify external, observable behavior through stable boundaries—HTTP endpoints, database constraints, rendered UI alerts/dossiers, and structured prompt/schema contracts—without coupling to private internal helper call counts or implementation details.
- **Seam 1 — Python Diagnostic & HTTP Contract Seam**: Exercise `/api/predict` and `FoliarDiagnosticEngine.diagnose()` using the existing injectable `CloudVisionVerifier` protocol (`MockVisionVerifier` and mocked `google.genai` clients). Verify `< 0.25` hard OOD bypass, always-on confident integrity checks preserving `local_resolved` + `verifier_used: false` + `integrity_checked: true` on pass, merged borderline verification, all 5 `rejection_reason` outcomes, confident-scan `Crop Mismatch Rejection`, split fail-open/fail-closed outage handling, prompt allow-list rules, and JSON serialization.
- **Seam 2 — Next.js BFF Route, DB Governance & Rendered UI Seam**: Exercise Vitest route and component tests for `/api/scan`, `/api/scans`, `/api/admin/telemetry`, `/scan` (all 5 typed rejection cards/dialogs, updated checklist, guest & signed-in Gemini disclosures), `/history` (rejected dossier badge & hidden IPM/symptom sections), and `/admin` (`Integrity Rejected` stage badge, breakdown telemetry, drawer, CSV export), alongside bilingual `i18n` contract verification, TypeScript typechecking, production build, and live Supabase `db:verify`.
- **Seam 3 — Opt-In Live Multimodal Smoke Seam**: Provide a standalone opt-in live `gemini-3.5-flash-lite` verification script covering real multi-crop collages (Okra + Tomato), marker-drawn leaves, screenshots, and valid QCU field photos (cropped leaf, Tomato compound leaf, corner phone watermark, farm background).
- **Prior Art**: Existing Python borderline OOD rescue tests, crop mismatch rejection tests, server FastAPI contract tests, Next.js scan/history/admin Vitest suites, i18n parity/denylist verifier scripts, and live Gemini cascade smoke scripts.

## Out of Scope

- Local deterministic OpenCV/PIL collage seam, border, or ink-saturation pre-filters.
- Retroactively re-verifying or mutating already-persisted immutable `DiagnosticScan` rows in Supabase (`ADR-0032`).
- Enforcing strict fail-closed blocking on high-confidence local scans during Google Gemini outages or quota exhaustion.
- Re-running specimen integrity checks inside the deferred asynchronous `Specimen Advisory` RAG endpoint (already gated at `/api/predict` time).
- Client-side in-browser tampering detection or cryptographic EXIF/C2PA provenance checking.

## Further Notes

- Governing ADR: `ADR-0036` (amending `ADR-0019` and `ADR-0027`, preserving `ADR-0032`, `ADR-0025`, `ADR-0030`, and `ADR-0035`).
- Running the compact integrity check on every scan clearing `peak_cosine >= 0.25` increases `gemini-3.5-flash-lite` API call volume from borderline-only scans to all in-range scans (including guests), so keeping the confident-scan integrity prompt compact and free of corpus dumps is essential to control token cost and latency.

## Comments

- Implemented and verified on `feature/specimen-integrity-guardrail` across Tickets 01–05 (`43698856`, `b28b81b5`, `c0480880`, `aac14bae`, `6388b8e6`) plus two-axis Standards & Spec code review remediation (`8b10b5b0`).
- Live `gemini-3.5-flash-lite` smoke harness (`scripts/smoke_specimen_integrity_live.py`) passed `7/7`; live Supabase `db:verify`, `i18n:verify` (`596 EN / 322 FIL`), `tsc --noEmit`, `462/462` Vitest tests (`29` files), Next.js `build`, and `199` targeted Pytest tests (`1` opt-in skip) all passed green.
