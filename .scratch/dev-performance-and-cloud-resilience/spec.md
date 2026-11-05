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

- 进度：0%（2026-11-05T13:08:51+08:00）：split into 6 implementation issues
