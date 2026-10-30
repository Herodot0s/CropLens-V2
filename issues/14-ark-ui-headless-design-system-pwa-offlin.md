<!-- DSH-IDEMPOTENCY-KEY: deck-81717c9d-5977927 -->
<!-- DSH-ISSUE-KIND: spec -->
<!-- created: 2026-10-30T16:37:25.115Z -->
# Ark UI Headless Design System, PWA Offline Queue and Bilingual UX Overhaul

## Problem Statement

Urban Farmers (Quezon City University students, faculty, and urban agriculture handlers) monitoring tomato, eggplant, and okra crops in campus gardens face severe usability and reliability hurdles when attempting to diagnose foliar diseases in the field:
1. The web application currently relies on rudimentary HTML controls and unmanaged component state without keyboard navigation or accessible ARIA compliance, leading to clunky interactions on mobile touchscreens.
2. There is no custom visual brand identity or PWA installation asset suite; the application lacks favicons, app store icons, and a web app manifest, preventing farmers from installing CropLens onto mobile home screens.
3. Campus plots suffer from fluctuating cellular connectivity; currently, any loss of internet connection causes immediate diagnostic failure with an unhelpful error message, losing captured imagery rather than staging it locally.
4. Leaf photography in outdoor sunlight often results in out-of-focus or improperly framed images (including whole plant canopies or fruit organs), triggering Out-of-Distribution rejections without in-app visual guidance to prevent framing errors.
5. While the diagnostic vision backend produces Tagalog vernacular titles, the web interface is exclusively in English, creating a language barrier for local agricultural workers who need instructions and remediation directives in Filipino.
6. Diagnostic outcomes present remediation protocols as dense paragraphs of text, making it difficult for farmers to execute clear, step-by-step cultural sanitation and organic treatments or export an official prescription card for university course logs and farm records.

## Solution

CropLens V2 introduces an accessible, headless Ark UI design system and offline-first progressive web architecture specifically engineered for outdoor field conditions:
1. A modular headless component architecture using Ark UI primitives styled with Tailwind CSS, providing smooth, state-machine driven tabs, dialogs, accordions, segment groups, and confidence meters.
2. A distinct CropLens vector brand identity featuring a leaf blade intertwined with an optical camera aperture ring and diagnostic reticle, complete with full PWA manifests and high-resolution icons for instant mobile installation.
3. An ambient, client-side Pending Diagnosis Queue powered by IndexedDB that transparently stages captured leaf imagery when offline, paired with a navbar connectivity badge and an automatic background synchronization drawer.
4. An interactive Foliar Alignment Reticle overlaid directly on the camera preview alongside collapsible photography guidelines to help farmers frame a single leaf blade and avoid fruit or background soil before submission.
5. A zero-reload bilingual localization toggle allowing instantaneous switching between English and Filipino (Tagalog) across all UI copy, camera steps, and remediation directives while preserving canonical botanical taxonomy.
6. A phased Integrated Pest Management (IPM) remediation structure (Immediate Sanitation, Organic Solutions, DA Chemical Controls) accompanied by an exportable and printable Diagnostic Prescription Card modal for university course submissions and field logbooks.
7. Enhanced campus Admin Telemetry with tabbed navigation, disease frequency visualization, and one-click CSV dataset export for agricultural researchers.

## User Stories

1. As an Urban Farmer, I want to install CropLens directly onto my smartphone home screen from the browser, so that I can launch the diagnostic scanner like a native mobile application.
2. As an Urban Farmer, I want to see a clear CropLens brand icon and high-contrast interface, so that I can easily recognize and operate the tool under bright outdoor sunlight.
3. As an Urban Farmer, I want to take a leaf photograph using my phone's camera even when my campus garden has no cellular reception, so that my work is never halted by connectivity drops.
4. As an Urban Farmer, I want the web app to automatically stage offline leaf captures in a Pending Diagnosis Queue, so that none of my photos or crop selections are lost.
5. As an Urban Farmer, I want to see a live network status badge in the header, so that I immediately know whether the app is currently connected or queueing scans offline.
6. As an Urban Farmer, I want to open a Pending Scans drawer to view all queued leaf captures with thumbnail previews, so that I can verify what has been staged locally.
7. As an Urban Farmer, I want the app to automatically synchronize all pending diagnoses when my phone reconnects to the network, so that I don't have to manually re-upload every photo.
8. As an Urban Farmer, I want a manual "Sync All Now" button in the queue drawer, so that I can force a sync immediately when I reach campus Wi-Fi.
9. As an Urban Farmer, I want an optical Foliar Alignment Reticle displayed over my camera preview, so that I know exactly how to center a single leaf blade before submitting.
10. As an Urban Farmer, I want collapsible photography rules explaining why fruit and soil must be excluded, so that I avoid triggering Out-of-Distribution rejections.
11. As an Urban Farmer, I want an ergonomic, touch-friendly segmented crop selector with 48px touch targets, so that I can easily toggle between Auto-Detect, Tomato, Eggplant, and Okra with one hand.
12. As an Urban Farmer, I want a smooth, animated confidence meter displaying the calibrated model certainty, so that I can quickly gauge the reliability of the diagnosis.
13. As an Urban Farmer, I want to switch between Top-3 Differential Diagnosis Candidates using accessible Ark UI tabs, so that I can review secondary pathological possibilities and their specific remedies.
14. As an Urban Farmer, I want the Out-of-Distribution rejection screen to clearly explain why my image was rejected and offer specific recapture guidelines, so that I can retake a compliant photo without frustration.
15. As an Urban Farmer, I want a bilingual language switcher in the navbar, so that I can toggle between English and Filipino (Tagalog) at any time without refreshing the page.
16. As an Urban Farmer, I want all IPM remediation tier headers and camera instructions displayed in Filipino when Tagalog mode is active, so that I can comprehend the agronomic directives without confusion.
17. As an Urban Farmer, I want canonical botanical condition names to remain visible alongside Tagalog vernacular names, so that I learn the official scientific terminology.
18. As an Urban Farmer, I want remediation protocols broken down into phased checklists (Sanitation, Organic, Chemical) with urgency badges, so that I know what action to take today versus what to prepare for tomorrow.
19. As an Urban Farmer, I want to open an exportable Diagnostic Prescription Card modal, so that I can review an official summary report of my diagnosis.
20. As an Urban Farmer, I want to print or save the Diagnostic Prescription Card using a clean, paper-optimized print layout, so that I can attach it to my physical field clipboard or course assignment.
21. As an Urban Farmer, I want to browse my personal Diagnostic Scan History with responsive thumbnail cards and filter by crop, so that I can track disease recurrence in my assigned garden bed.
22. As an Urban Farmer, I want to open any historical scan in a full-screen accessible dialog, so that I can inspect the magnified leaf image, verifier rationale, and prescribed remedies.
23. As a Campus Administrator, I want to view aggregate campus telemetry categorized under accessible Ark UI tabs, so that I can systematically review crop distribution, disease prevalence, and recent scans.
24. As a Campus Administrator, I want to download a complete telemetry CSV dataset with one click, so that faculty researchers can conduct statistical analyses on campus outbreak trends.
25. As a keyboard-only or screen-reader user, I want all modals, accordions, tabs, and menus to follow WAI-ARIA standards and support standard focus navigation, so that the application is fully accessible.

## Implementation Decisions

- Decision 1: Headless Component Architecture with Ark UI and Tailwind CSS
  The frontend UI replaces ad-hoc HTML buttons and manual React state variables with `@ark-ui/react` state-machine primitives (built on Zag.js). Primitive components are encapsulated in modular UI wrappers providing standard accessible APIs (`Tabs`, `Dialog`, `Accordion`, `SegmentGroup`, `Progress`, `Toast`, `Tooltip`, `Menu`). Component styling is bound strictly to Tailwind CSS utility classes targeting native Zag data-attributes (`data-state`, `data-selected`, `data-orientation`, `data-disabled`).

- Decision 2: Dedicated Vector Brand Identity and Public PWA Manifest Suite
  A custom vector SVG brand identity is established, merging an organic foliar leaf blade with an optical camera aperture ring and a 4-point diagnostic reticle. A public asset suite is created containing `favicon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, and a PWA `manifest.json`. The web application declares standalone display mode with QCU leaf green (`#15803d`) as the theme color and a clean botanical mint tint (`#f8faf9`) as the background.

- Decision 3: Client-Side Pending Diagnosis Queue using IndexedDB
  An offline staging engine backed by browser IndexedDB stores leaf capture records when the device is disconnected. The record schema stores:
  - `id`: unique UUID string
  - `imageBlob`: compressed JPEG leaf image Blob
  - `previewUrl`: local blob URL for immediate thumbnail rendering
  - `cropContext`: target crop string ('auto', 'Tomato', 'Eggplant', 'Okra')
  - `createdAt`: ISO 8601 timestamp string
  - `syncStatus`: state machine string ('pending' | 'syncing' | 'failed' | 'completed')
  - `errorMessage`: optional failure reason string
  The application listens to browser online/offline events. When online connectivity is detected, an ambient background sync sequentially dispatches pending items to the scan ingestion endpoint, triggering toast notifications upon completion. A manual queue drawer allows farmers to inspect, retry, or purge queued scans.

- Decision 4: Optical Foliar Alignment Reticle and Dual-Input Capture Mode
  The foliar capture interface adapts to device capabilities: on mobile touch devices, it surfaces an immediate high-resolution camera capture button (`capture="environment"`), while on desktop screens, it provides a drag-and-drop dropzone. Both interfaces render a custom Foliar Alignment Reticle over the active preview—featuring an elliptical target boundary and four corner framing brackets with real-time positioning advice. An Ark UI Accordion provides collapsible guidance on leaf lighting, avoiding non-foliar organs (fruits, flowers), and lesion centering.

- Decision 5: Zero-Reload Bilingual Localization System
  A client-side localization context (`LanguageProvider`) persists language selection in browser local storage (`en` or `fil`). The translation dictionary maps all UI headers, navigation links, camera guidelines, OOD rejection explanations, and IPM remediation tier titles between English and Filipino. Canonical botanical conditions retain their scientific identities while displaying localized Tagalog vernacular subtitles.

- Decision 6: Phased Remediation Protocol and Diagnostic Prescription Card
  Remediation protocols parse narrative text into three structured phases: Phase 1 (Immediate Cultural Sanitation), Phase 2 (Organic & Biological Spray), and Phase 3 (DA-Approved Chemical Control). An Ark UI Dialog renders an official printable Diagnostic Prescription Card formatted as a university agricultural extension advisory. A print-specific media query (`@media print`) hides navigation, footers, and interactive buttons, ensuring crisp physical printing on standard letter/A4 paper.

- Decision 7: Enhanced Admin Portal with Telemetry CSV Export
  The administrative telemetry dashboard organizes campus metrics into Ark UI tabs: 'Overview', 'Disease Frequency', and 'Recent Diagnostic Records'. A client-side CSV generator converts aggregated telemetry records into downloadable RFC 4180 CSV files containing scan IDs, timestamps, crop species, diagnosed conditions, confidence scores, and verifier flags for campus researchers.

## Testing Decisions

- A good test exercises system behavior through public contracts and high-level seams rather than private implementation details. Tests must verify that PWA manifests, offline queue persistence, bilingual translation dictionary parity, and remediation parsing behave deterministically across edge cases.
- Primary testing seam: High-level automated verification in `tests/test_web_pwa_arkui.py` covering:
  1. Web App Manifest and PWA public asset validation (JSON schema, icons, standalone display mode, theme color parity).
  2. Bilingual dictionary key parity between `en` and `fil` in `web/src/lib/i18n.ts` (ensuring zero missing translation keys).
  3. Offline queue data model and state transition validation.
  4. Phased remediation parser integrity (ensuring three distinct tiers are extracted with non-empty directives).
  5. Print layout media query structure.
- Build-time seam: Execution of `npm run build` in the `web/` directory to enforce strict TypeScript type safety, valid Ark UI JSX bindings, and successful Next.js static asset optimization.
- Prior art: Existing automated contracts in `tests/test_pwa.py` and `tests/test_server.py`.

## Out of Scope

- Modifying the underlying PyTorch DINOv3 neural network architecture or retrained weights (`croplens_dinov3_vitb16_512.pt`).
- Altering the FastAPI backend inference pipeline or Gemini vision verifier logic.
- Rewriting the database schema in Supabase/Prisma.
- Implementing third-party push notification servers.

## Further Notes

- All changes adhere strictly to the vocabulary established in `GLOSSARY.md` and the system design principles recorded in `docs/adr/0022-ark-ui-headless-primitives-and-offline-first-pwa.md`.
- Implementation will proceed via dedicated implementation tickets managed through the project issue tracker.

## 进度

- 进度：100%（2026-10-31T03:32:07+08:00）：All 8 child implementation tickets resolved, full pytest and next build verified, review addressed
- 进度：10%（2026-10-31T00:55:05+08:00）：split into 8 implementation issues (#15, #16, #17, #18, #19, #20, #21, #22)

Status: resolved
Blocked by:
Labels: ready-for-agent

## Comments


### local — 2026-10-30T19:32:07.490Z
### Spec #14 Verification & Closure Report

All 8 implementation tickets (#15–#22) under Spec #14 have been fully implemented, tested, and resolved on `feature/spec-14-ark-ui-pwa`:

- **Ticket #15: Ark UI Primitives Setup & Styling Tokens** (commit `c076fd5`)
  - Installed `@ark-ui/react` 5.40.0.
  - Implemented headless wrappers in `web/src/components/ui/` (`tabs.tsx`, `dialog.tsx`, `accordion.tsx`, `segment-group.tsx`, `progress.tsx`, `toast.tsx`, `tooltip.tsx`, `menu.tsx`).
  - Added high-contrast botanical sunlight tokens to `web/src/app/globals.css` and configured Tailwind `data-state`, `data-selected`, `data-orientation` variants.
- **Ticket #16: CropLens Vector Brand Identity & PWA Asset Suite** (commit `42f069a`)
  - Created vector brand logo in `BrandLogo` with leaf blade + aperture ring + reticle geometry.
  - Generated PWA icon suite (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon.svg`, `favicon.ico`) with maskable safe areas.
  - Deployed W3C-compliant `manifest.json` configured with `display: standalone` and botanical green theme.
- **Ticket #17: Zero-Reload Bilingual Localization System** (commit `c146802`)
  - Implemented zero-reload English and Filipino (Tagalog) localization in `web/src/lib/i18n.ts` and `LanguageProvider`.
  - Achieved 100% dictionary key parity (214 keys verified via `npm run i18n:verify`).
  - Integrated persistent language selection, HTML `lang` attribute binding, and vernacular species titles.
- **Ticket #18: IndexedDB Pending Diagnosis Queue & Offline Sync** (commit `820e4b4`)
  - Implemented `web/src/lib/offline-queue.ts` using IndexedDB (`croplens_offline_db`) with `QueuedScan` schema.
  - Built `OfflineQueueDrawer` with ambient sync, retry/delete controls, and bulk purge capabilities.
  - Added ambient navbar connectivity badge with auto-sync on reconnect and live count indicators.
- **Ticket #19: Smart Foliar Viewfinder Reticle & Scan Flow Overhaul** (commit `b0c5612`)
  - Built `FoliarReticle` with corner brackets, elliptical leaf boundary, cardinal ticks, bullseye, and animated scanline.
  - Integrated `PhotographyGuidelines` Ark UI Accordion with field illumination, single-leaf framing, and organ avoidance rules.
  - Rebuilt `web/src/app/scan/page.tsx` with Ark UI SegmentGroup crop selector (48px touch targets), camera stream, and drag-and-drop dropzone.
- **Ticket #20: Top-3 Differential Diagnosis Ark UI Tabs & Prescription Card** (commit `68a534a`)
  - Implemented Top-3 Differential Diagnosis tabs with animated confidence progress meters and Tagalog subtitles.
  - Built `PhasedRemediation` component organizing cultural, organic, and chemical IPM directives with urgency badges.
  - Built `PrescriptionCardDialog` rendering printable QCU CUAI Diagnostic Prescription Card with print stylesheet hooks.
- **Ticket #21: History & Admin Portal Overhaul with CSV Export** (commit `6dc13fb`)
  - Rebuilt `web/src/app/history/page.tsx` with Ark UI SegmentGroup crop filter and full-screen image inspection dialog.
  - Rebuilt `web/src/app/admin/page.tsx` with Ark UI Tabs (Overview, Disease Distribution, Diagnostic Records).
  - Implemented `web/src/lib/telemetry-export.ts` providing RFC 4180 compliant CSV export.
- **Ticket #22: Automated PWA & UI Contract Test Suite** (commit `8de7c9b`)
  - Authoring comprehensive contract test suite `tests/test_web_pwa_arkui.py` covering manifest, i18n, IndexedDB, IPM, and print CSS.
  - 109 passing UI & PWA contract tests; 195/195 tests passing across the entire repository (`pytest tests/ -q`).
  - Next.js 14 production build (`npm run build`) passes cleanly with zero errors across all 11 static/dynamic routes.

All acceptance criteria met. Spec #14 is closed.


## Answer

