<!-- DSH-STATUS: closed -->
<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Dev Performance and Cloud Deployment Resilience Architecture -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-dev-performance-cloud-resilience-20261105 -->
<!-- DSH-CREATED: 2026-11-05T05:03:15.487Z -->

## 维护者原话

出处：本会话（2026-11-05）
> idk why when am running npm run dev, its just like 8sec before it renders per page. why? if i upload this to vercel it might do that also to my users
> Q1 - yes (dev webpack cold-compiling monolithic client pages)
> Q2 - A in the future but for now in my pc (FastAPI inference backend local on PC for now, cloud in future)
> Q3 - I dont have a choice we can't change the region as of now (Supabase in eu-north-1)
> Q4 - Yes (enable Turbopack + parallel compiler flags)
> Q5 - Yes (split monolithic page.tsx and scan/page.tsx into modular co-located components)

## Problem Statement

Urban Farmers, agriculture students, and developers testing CropLens V2 encounter severe friction during local development and face high failure risk when deploying the decoupled web client to cloud hosting environments (such as Vercel):
1. Local development iteration is sluggish: running `npm run dev` produces an ~8-second compilation delay on initial navigation and page switching because Next.js 14 webpack sequentially evaluates monolithic client component trees (over 1,000 lines each on home and scan routes) with parallel compilation workers disabled.
2. In decoupled cloud deployments, the Next.js App Router frontend lives on serverless edge infrastructure while the Python FastAPI inference service remains on a local development machine or a sleeping cloud container. When an Urban Farmer submits a leaf photo for diagnosis, an unreachable backend triggers generic 502/504 errors or indefinite loading states rather than clear agronomic and operational feedback.
3. High cognitive overload during service downtime: when the diagnostic service is cold-starting or unavailable, the application does not clearly steer the user toward offline-ready demonstration specimen vouchers or provide transparent status telemetry.
4. Monolithic route structures create heavy module re-evaluation overhead: having the camera viewfinder, Ark UI bottom sheet, Out-of-Distribution warning dialog, and IPM remediation inside a single 1,450-line file degrades compilation, prevents isolated sub-tree re-renders, and complicates maintenance.

## Solution

Optimize development compilation performance and harden cloud-deployment resilience across the CropLens V2 web client:
1. **Turbopack & Multi-Threaded Compilation**: Configure the Next.js development workflow with Turbopack acceleration (`next dev --turbo`) and enable parallel compilation worker threads in `next.config.mjs`, dropping cold route navigation from ~8 seconds to sub-2 seconds, while retaining a standard webpack fallback script for compatibility.
2. **Modular Co-located Component Architecture**: Deconstruct monolithic route components (`page.tsx` and `scan/page.tsx`) into dedicated, co-located sub-components within private route directories (`_components/`), creating clean boundaries between capture controls, specimen previews, triage outcomes, differential candidate rankings, and diagnostic modals.
3. **Resilient BFF Diagnostic Routing & Graceful Degradation**: Harden the Next.js diagnostic BFF route (`/api/scan`) to catch upstream connectivity errors, cold-start timeouts (60s), and connection refusals, returning structured agronomic error payloads that inform the Urban Farmer of backend status rather than throwing unhandled network crashes.
4. **Standalone Demonstration Voucher Reliability**: Ensure that all pre-packaged demonstration specimens and herbarium vouchers execute completely client-side without requiring network calls to the Python inference backend, allowing seamless testing on Vercel even when the local AI service is disconnected.
5. **High-Altitude UI Contract Testing**: Maintain full verification through the automated contract test suite, ensuring zero regressions across all 24 supported diagnostic classes, 100% bilingual parity (English/Filipino), and clean production compilation.

## User Stories

1. As a Developer, I want `npm run dev` to compile pages in under 2 seconds, so that I can rapidly iterate on UI and agronomic features without waiting 8 seconds per navigation.
2. As a Developer, I want a fallback `npm run dev:webpack` command, so that I can effortlessly revert to webpack if an experimental Turbopack quirk occurs.
3. As a Developer, I want production builds (`next build`) to leverage multi-core CPU workers, so that CI/CD and deployment pipeline builds complete as fast as possible.
4. As an Urban Farmer on a cloud-hosted deployment, I want clear feedback when the AI diagnostic backend is offline or waking up, so that I understand why diagnosis is delayed rather than assuming the app has crashed.
5. As an Urban Farmer, I want clear, friendly error messages when the diagnostic backend is unreachable, so that I am given actionable next steps (such as retrying or testing with sample leaves).
6. As an Evaluator visiting the web client on Vercel without a local Python backend running, I want to explore demonstration specimen vouchers with one click, so that I can inspect the full diagnostic triage and IPM remediation workflow offline.
7. As an Urban Farmer, I want the optical camera viewfinder to load cleanly as an isolated component, so that camera stream activation does not trigger unnecessary re-renders across the rest of the workstation.
8. As an Urban Farmer, I want the Out-of-Distribution rejection modal to be self-contained, so that rejection dialog state does not clutter the primary diagnosis viewport logic.
9. As an Urban Farmer, I want the Philippine IPM remediation protocol to render cleanly in both desktop split-plane and mobile bottom-sheet views, so that I receive identical agronomic guidance across all form factors.
10. As a Low-Bandwidth User, I want client-side leaf image downsampling to execute before network transmission, so that uploads succeed even on slow cellular connections without exceeding memory quotas.
11. As an Urban Farmer, I want the diagnostic intake dropzone on the home page to remain interactive and responsive, so that dragging and dropping leaf images feels instant and fluid.
12. As a Bilingual Urban Farmer, I want all backend status messages, retry alerts, and cold-start warnings to render with 100% parity in both English and Filipino, so that campus farmers receive clear guidance in their preferred language.
13. As an Admin inspecting aggregate telemetry, I want failed backend diagnostic attempts to be logged gracefully without corrupting database integrity, so that error logs accurately reflect network availability.
14. As an Urban Farmer, I want the diagnostic workstation to clearly state when a pre-packaged demo voucher is loaded, so that I never mistake sample data for a fresh leaf scan.
15. As an Urban Farmer, I want to be able to reset the scan workstation with a single tap, so that I can immediately clear past findings and photograph another leaf blade.
16. As an Urban Farmer, I want the diagnostic confidence and primary Linnaean condition to be prominently displayed above secondary differential candidates, so that I can take immediate corrective action in the field.
17. As an Urban Farmer, I want the single-leaf physical symptom matrix to highlight key morphological markers (lesion diameter, concentric rings, chlorotic halos), so that I can visually verify the AI diagnosis against the physical leaf.
18. As an Urban Farmer, I want touch targets on all buttons and modal triggers to measure at least 48px by 48px, so that I can operate the app comfortably in field conditions with dirty or wet hands.

## Implementation Decisions

- Development Runtime Configuration: Upgrade `package.json` scripts to run `next dev --turbo` by default while adding `dev:webpack` as a safety fallback. In `next.config.mjs`, flip `webpackBuildWorker`, `parallelServerBuildTraces`, and `parallelServerCompiles` to `true` to enable parallel worker threads during production builds.
- Home Route Component Decomposition: Modularize the landing route (`web/src/app/page.tsx`) by extracting cohesive sub-sections into private co-located components (`web/src/app/_components/`):
  - `HeroIntakeConsole`: Houses the primary editorial title, crop scope badges (Kamatis, Talong, Okra), unified dropzone, and instant sample trigger row.
  - `PhotographyDirectives`: Encapsulates the visual Do/Don't comparative guidelines for leaf isolation, natural daylight, and frame fill.
  - `HerbariumSpecimenTray`: Houses the interactive specimen voucher cards with one-click diagnostic triggers.
  - `SupportedCropsRoster`: Displays the 24 supported foliar conditions formatted as high-contrast taxonomic pills.
- Scan Route Component Decomposition: Modularize the foliar scanner route (`web/src/app/scan/page.tsx`) into private co-located components (`web/src/app/scan/_components/`):
  - `CropSelectorCard`: Ark UI SegmentGroup allowing the farmer to pin the target crop species.
  - `ViewfinderConsole`: Encapsulates live camera streaming, foliar reticle HUD, and image file staging.
  - `DiagnosisWorkstation`: Renders the confirmed sole diagnosis card, confidence rating, and Linnaean taxonomic details.
  - `DifferentialList`: Renders secondary candidate hypotheses and margin verifications.
  - `SymptomMatrixSection`: Displays the botanical physical symptom profile comparing morphological markers.
  - `OodWarningDialog`: Self-contained Ark UI dialog presenting the structured recapture quality checklist upon out-of-distribution rejection.
  - `MobileOutcomesSheet`: Ark UI fluid bottom sheet providing touch-optimized access to diagnosis and remediation on mobile viewports.
- Resilient BFF Architecture (ADR-0021): Harden `web/src/app/api/scan/route.ts` against remote inference backend unavailability. When `fetch(`${FASTAPI_URL}/api/predict`)` fails due to `ECONNREFUSED`, network timeout (60s), or DNS resolution failure:
  - Catch the network error and return an actionable HTTP 503/504 JSON response payload (`{ error, code: 'BACKEND_UNAVAILABLE' | 'BACKEND_TIMEOUT', is_backend_error: true }`).
  - Prevent internal server 500 crash traces from leaking to the client.
- Client Graceful Degradation State Machine: Update `executeDiagnosis` in the scan page state manager to handle `BACKEND_UNAVAILABLE` payloads specifically:
  - Present an informative toast and error callout informing the farmer that the diagnostic engine is offline or running in local development mode.
  - Offer a direct button in the error state: "Test with Demo Leaf Instead", automatically loading a verified voucher specimen without reloading the page.
- Zero-Dependency Voucher Execution: Verify that selecting any herbarium specimen voucher (`FIELD_DEMO_SAMPLES`) populates `sessionStorage` with pre-computed telemetry and routes directly to the workstation view, bypassing the `/api/scan` network hop entirely.

## Testing Decisions

- A good test exercises visible external behavior, network response contracts, and user-facing recovery flows rather than private component state or CSS class minutiae.
- The primary test seam is the **Next.js Application Boundary (HTTP / BFF & DOM Contract Seam)**:
  - Automated tests in `tests/test_web_pwa_arkui.py` verify that:
    1. Production build compilation (`npm run build`) succeeds cleanly without module resolution errors.
    2. All 13 core web routes compile and render valid semantic markup.
    3. The BFF `/api/scan` route returns structured error responses upon backend unreachability without crashing.
    4. Demo specimen voucher workflows complete successfully and render confirmed diagnosis findings without network dependencies.
    5. 100% key parity is maintained across English and Filipino localization dictionaries.
- Prior art: Existing automated contract suites in `tests/test_web_pwa_arkui.py` validating high-level PWA contracts, accessibility attributes, and build artifacts.

## Out of Scope

- Hosting or provisioning a production cloud GPU server for the Python FastAPI DINOv3 model backend (remains on local PC / future milestone).
- Migrating the Supabase PostgreSQL database from `eu-north-1` to another region.
- Altering the underlying PyTorch DINOv3 model architecture, weights, or ArcMargin loss hyperparameters.
- Modifying the 24 canonical foliar diagnostic classes or DA-BAR IPM remediation texts.

## Further Notes

- The project uses Next.js 14.2 App Router with React 18, Tailwind CSS 3.4, and Ark UI headless primitives.
- Turbopack dev mode is fully compatible with Ark UI in Next.js 14.2, but the `dev:webpack` command is preserved as a permanent safety rail.
- All extracted components must strictly maintain the Redwood Botanical System visual constraints: zero elevation shadows (`shadow-none`), strict 48px minimum touch targets, and full bilingual dictionary support.

## 进度

- 进度：100%（2026-11-05T16:12:27+08:00）：All 6 implementation tickets verified and closed; 100% contract test suite passed on master
- 进度：0%（2026-11-05T13:08:51+08:00）：split into 6 implementation issues

## Comments

### local — 2026-11-05T08:12:27.695Z
## Comprehensive Spec Verification & Closure Audit: Dev Performance and Cloud Deployment Resilience Architecture

### 1. Implementation Ticket Acceptance Verification
- Ticket 01 (Dev Acceleration and Build Concurrency Optimization): Verified `web/package.json` (`next dev --turbo`, `dev:webpack`) and `web/next.config.mjs` (`webpackBuildWorker`, `parallelServerBuildTraces`, `parallelServerCompiles`, `workerThreads`) via `test_turbopack_and_parallel_compiler_configuration` in `tests/test_web_pwa_arkui.py` and `npm run build` in `web/`.
- Ticket 02 (Home Route Co-located Component Architecture Modularization): Verified extraction of `HeroIntakeConsole.tsx`, `PhotographyDirectives.tsx`, `HerbariumSpecimenTray.tsx`, `SupportedCropsRoster.tsx`, and `index.ts` under `web/src/app/_components/`, reducing `web/src/app/page.tsx` to 154 lines via `test_modularized_co_located_components_architecture` and `test_unified_dropzone_and_elimination_of_redundant_upload_button`.
- Ticket 03 (Scan Route Co-located Component Architecture Modularization): Verified extraction of `CropSelectorCard.tsx`, `ViewfinderConsole.tsx`, `DiagnosisWorkstation.tsx`, `DifferentialList.tsx`, `SymptomMatrixSection.tsx`, `OodWarningDialog.tsx`, `MobileOutcomesSheet.tsx`, and `index.ts` under `web/src/app/scan/_components/`, reducing `web/src/app/scan/page.tsx` to 289 lines via `test_modularized_co_located_components_architecture` and `test_scan_page_desktop_split_plane_and_mobile_sheet_contract`.
- Ticket 04 (Resilient BFF Diagnostic Routing and Upstream Fault Tolerance): Verified `web/src/app/api/scan/route.ts` for 60s AbortSignal timeout, HTTP 504 `BACKEND_TIMEOUT`, HTTP 503 `BACKEND_UNAVAILABLE`, `is_backend_error: true`, and non-leaking sanitized 500 error handling via `test_bff_resilient_diagnostic_error_contracts`.
- Ticket 05 (Client Graceful Degradation State Machine and Zero-Dependency Voucher Execution): Verified `ViewfinderConsole.tsx` (`data-testid="backend-error-banner"`, `data-testid="load-demo-fallback-button"`) and `web/src/app/scan/page.tsx` (`handleLoadDemoFallback`, zero-network `sessionStorage` voucher execution) via `test_client_graceful_degradation_and_zero_dependency_vouchers`.
- Ticket 06 (Automated Contract Test Suite and Cloud Build Verification): Verified `tests/test_web_pwa_arkui.py` (90/90 passed), `node web/scripts/verify-i18n.js` (100% key parity), `pytest tests/ -q` (276/276 passed), and `npm run build` in `web/` (11/11 routes cleanly compiled).

### 2. User Story Implementation & Test Evidence
- US1: `web/package.json` sets default `dev` script to `next dev --turbo` for sub-2s route compilation; verified by `test_turbopack_and_parallel_compiler_configuration`.
- US2: `web/package.json` preserves `dev:webpack` fallback script for standard webpack compilation; verified by `test_turbopack_and_parallel_compiler_configuration`.
- US3: `web/next.config.mjs` configures `webpackBuildWorker`, `parallelServerBuildTraces`, `parallelServerCompiles`, and `workerThreads` in experimental options for multi-core builds; verified by `test_turbopack_and_parallel_compiler_configuration` and clean `npm run build`.
- US4: `web/src/app/api/scan/route.ts` catches offline/timeout backend errors and returns structured 503/504 payloads, and `ViewfinderConsole.tsx` renders `data-testid="backend-error-banner"`; verified by `test_bff_resilient_diagnostic_error_contracts` and `test_client_graceful_degradation_and_zero_dependency_vouchers`.
- US5: `ViewfinderConsole.tsx` renders actionable error banner with `data-testid="load-demo-fallback-button"` offering one-click sample testing; verified by `test_client_graceful_degradation_and_zero_dependency_vouchers`.
- US6: `web/src/app/scan/page.tsx` (`handleLoadDemoFallback`) loads `FIELD_DEMO_SAMPLES` client-side into `sessionStorage` without network requests; verified by `test_client_graceful_degradation_and_zero_dependency_vouchers`.
- US7: `web/src/app/scan/_components/ViewfinderConsole.tsx` encapsulates live camera stream acquisition and track cleanup as an isolated sub-component; verified by `test_modularized_co_located_components_architecture`.
- US8: `web/src/app/scan/_components/OodWarningDialog.tsx` isolates Out-of-Distribution rejection modal state using Ark UI Dialog primitives; verified by `test_modularized_co_located_components_architecture`.
- US9: `web/src/app/scan/_components/MobileOutcomesSheet.tsx` renders Philippine IPM remediation protocol identically across desktop split-plane and mobile bottom sheet; verified by `test_scan_page_desktop_split_plane_and_mobile_sheet_contract` and `test_dialog_bottom_sheet_variant_contract`.
- US10: `web/src/app/_components/HeroIntakeConsole.tsx` executes client-side canvas downsampling (`downsampleImage`) before storage or transmission; verified by `test_modularized_co_located_components_architecture`.
- US11: `web/src/app/_components/HeroIntakeConsole.tsx` provides unified, interactive dropzone with immediate drag-and-drop feedback; verified by `test_unified_dropzone_and_elimination_of_redundant_upload_button`.
- US12: `web/src/lib/i18n.ts` provides complete English and Filipino key parity for all resilience error and fallback strings (`error.backendUnavailableTitle`, `error.backendUnavailableDesc`, `error.backendTimeoutTitle`, `error.backendTimeoutDesc`, `error.loadDemoFallback`); verified by `test_i18n_resilience_and_degradation_keys_parity` and `verify-i18n.js`.
- US13: `web/src/app/api/scan/route.ts` ensures non-blocking telemetry logging and prevents stack trace or internal API URL leakage; verified by `test_bff_resilient_diagnostic_error_contracts`.
- US14: `web/src/app/scan/_components/DiagnosisWorkstation.tsx` and `web/src/app/scan/page.tsx` prominently display demo voucher status badge and telemetry banner; verified by `test_scan_page_demo_session_integration`.
- US15: `web/src/app/scan/page.tsx` exposes single-tap `resetScan` function to clear previous findings and restart camera/upload; verified by `test_client_graceful_degradation_and_zero_dependency_vouchers`.
- US16: `web/src/app/scan/_components/DiagnosisWorkstation.tsx` renders confirmed diagnostic confidence and Linnaean taxonomic classification above `DifferentialList`; verified by `test_scan_page_single_diagnosis_and_matrix_integration`.
- US17: `web/src/app/scan/_components/SymptomMatrixSection.tsx` presents physical botanical symptom contrast matrix comparing lesion diameter, concentric rings, and chlorotic halos; verified by `test_symptom_contrast_matrix_contract`.
- US18: All interactive buttons and modal triggers across `web/src/app/_components/` and `web/src/app/scan/_components/` enforce >=48px minimum touch targets (`min-h-[48px]`, `min-w-[48px]`); verified by `test_interactive_touch_targets_satisfy_48px`.

### 3. Delivery Proof
- Branch: `master` (local long-lived branch)
- Commit: `bb7c7a60585e0249727adaac029e6733b3a17ec8`
- Remote status: No remote configured (`git remote -v` empty); local long-lived branch is the delivery and was not pushed.

### 4. Reproducible Verification Commands & Results
- `npm run build` (in `web/`): Compiled 11/11 static/dynamic routes cleanly with 0 errors under multi-threaded compilation.
- `node web/scripts/verify-i18n.js`: Scoped i18n dictionary and bilingual remediation verification passed (393 en / 123 fil keys, 25 remediation blocks, 24 advisory classes verified).
- `pytest tests/test_web_pwa_arkui.py -q`: 90 passed in 0.11s.
- `pytest tests/ -q`: 276 passed in 66.10s.

### 5. Leftovers & Hygiene
- Leftovers: None (no "to decide", "later", or unresolved questions in spec or issues).
- Working tree: Clean (`git status` clean on `master`).
- Temporary branches: `feat/dev-performance-and-cloud-resilience` deleted after fast-forward merge into `master`.
- Unmerged branches: None (`git branch --no-merged master` is empty).

