<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Remove HerbariumSpecimenTray Component and Consolidate Homepage Specimen Triggers -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: spec-remove-herbarium-specimen-tray-20261114 -->
<!-- DSH-CREATED: 2026-11-14T15:30:00.000Z -->

## Problem Statement

Urban Farmers, QCU agriculture students, and evaluators navigating the CropLens V2 home portal encounter redundant demonstration flows and unnecessary vertical scrolling caused by the lower specimen tray band:

1. **Duplicate Demonstration Entry Points**: The above-the-fold Hero Intake Console already provides instant one-click demonstration triggers across all three target crops (Tomato, Eggplant, Okra) right beneath the leaf upload dropzone. Rendering a separate full-bleed specimen tray band further down the page duplicates those exact sample vouchers and competes with the primary leaf intake workflow.
2. **Extended Scroll Travel Between Directives and Crop Coverage**: Placing an extra specimen preview and card carousel band between the Field Photography Directives and Supported Urban Crops sections lengthens the landing page without introducing unique diagnostic capabilities, delaying access to the supported Diagnostic Classes roster and Field-Tested Guarantees.
3. **Maintainer Burden Across Localization, Tests, and Design Documentation**: Maintaining an extra homepage component, its dedicated carousel test suite, 31 demo-tray localization keys, and stale planning/design references creates unnecessary surface area and coupling whenever homepage layout or sample data evolves.

## Solution

Completely remove the lower specimen tray component (`HerbariumSpecimenTray`), its dedicated unit test suite, its associated `home.demo.*` localization keys, and all planning/design documentation references so zero trace remains on the homepage or in documentation:

1. **Retire the Component and Homepage Band**: Delete the `HerbariumSpecimenTray` component and remove its export, import, and JSX band from the home route so `PhotographyDirectives` flows directly into `SupportedCropsRoster`.
2. **Consolidate Sample Triggers and Dropzone Loading Copy**: Keep the three quick-pick demonstration specimens exclusively inside the Hero Intake Console (and the resilient fallback banner inside the scan workstation), migrating the intake dropzone's loading copy from the retired demo-tray namespace to the console namespace (`home.console.loading`).
3. **Purge Obsolete Localization Keys and Test Suites**: Delete the `home.demo.*` dictionary keys from the English localization files and remove the standalone specimen tray test suite, updating the home route integration and contract suites to assert that the retired component is absent.
4. **Synchronize Design and Planning Documentation**: Remove references to `HerbariumSpecimenTray`, the Band 4 specimen tray, and the sample output preview across `DESIGN.md` and `.scratch/` planning documents so documentation accurately reflects the streamlined homepage architecture.

## User Stories

1. As an Urban Farmer visiting the CropLens V2 home page, I want the page to move directly from Field Photography Directives to the Supported Urban Crops roster without a redundant specimen tray band, so that I reach crop coverage and guarantees faster.
2. As a First-Time Visitor evaluating CropLens V2, I want demonstration sample leaves consolidated into the eye-level Hero Intake Console, so that I can test a specimen immediately without scrolling past duplicate sample cards.
3. As an Urban Farmer uploading a leaf photo in the Hero Intake Console, I want the dropzone loading indicator to display clear status feedback using the console's own localization key, so that removing the lower specimen tray causes zero broken or missing copy.
4. As an Urban Farmer on mobile devices, I want shorter vertical scroll travel between photography rules, crop coverage, and field guarantees, so that I can review agronomic scope cleanly with one-handed operation.
5. As an Urban Farmer experiencing backend downtime on the scan workstation, I want the pre-packaged demonstration specimens to remain available for resilient fallback testing, so that removing the homepage tray does not affect workstation fallback behavior.
6. As a Screen Reader User navigating the home page, I want only active content sections (Hero Intake, Photography Directives, Supported Urban Crops, Guarantees, and Research Methodology) exposed as page landmarks, so that duplicate specimen carousel announcements are eliminated.
7. As a Bilingual Urban Farmer, I want English-only shell navigation and scoped Vernacular Localization on diagnostic findings, Specimen Advisories, and Remediation Protocols to remain completely intact per ADR-0025 after removing the specimen tray.
8. As an Urban Farmer inspecting my past Diagnostic Scan Records in the History archive, I want the existing archival folio plate layout and styling to remain untouched, so that historical scan browsing continues working as designed.
9. As a Developer maintaining the home route, I want the co-located home components directory and barrel exports to contain only active components (`HeroIntakeConsole`, `PhotographyDirectives`, `SupportedCropsRoster`), so that dead code does not pollute builds or test helpers.
10. As a Developer maintaining localization dictionaries, I want unused `home.demo.*` translation keys removed from both TypeScript and JSON locale sources, so that `verify-i18n.js` checks only active keys.
11. As a Developer reading `DESIGN.md` and `.scratch/` planning records, I want references to the removed specimen tray purged from active design and planning documents, so that architectural specs match the live codebase.
12. As a Developer running the automated test suite, I want contract and integration tests to assert the absence of `HerbariumSpecimenTray` while verifying all remaining homepage layout, accessibility, and build gates pass.

## Implementation Decisions

- **Home Route Component Retirement**: Delete the specimen tray co-located component and remove it from the home route barrel exports and the landing page composition, leaving the Hero Intake Console, Photography Directives, Supported Urban Crops Roster, Field-Tested Guarantees, and Research Methodology accordion as the complete landing page band sequence.
- **Console Loading Copy Ownership**: Reassign the intake dropzone's processing message key from the retired demo-tray prefix (`home.demo.loading`) to the intake console prefix (`home.console.loading`) so the Hero Intake Console has zero dependency on demo-tray localization keys.
- **Localization Cleanup**: Remove all `home.demo.*` keys from the English TypeScript and JSON localization dictionaries while keeping `home.console.*` and all scoped Filipino diagnostic keys untouched per ADR-0025.
- **Preservation of Shared Demo Data**: Retain the demonstration sample catalog and session staging helper solely for the Hero Intake Console quick-sample strip and the scan workstation's resilient backend fallback path.
- **Preservation of History Archive Styling**: Leave the Linnaean archive card styling used on the historical scan log page intact, as it belongs to the personal Diagnostic Scan Record archive rather than the retired homepage tray.
- **Test and Documentation Synchronization**: Delete the dedicated specimen tray test suite, remove obsolete component mocks and Band 4 section splits from the home route integration and contract test suites, replace them with negative assertions confirming the component's removal, and remove `HerbariumSpecimenTray` / Band 4 specimen tray descriptions across `DESIGN.md` and `.scratch/` planning docs.

## Testing Decisions

- **Good Test Principles**: Test externally observable DOM output, module boundaries, localization integrity, and production compilation rather than internal component state. Verify both the absence of the retired component and the continued functionality of all remaining homepage sections.
- **Single Highest-Altitude Testing Seam (Home Route Contract Seam)**:
  - **Vitest Home Layout & Hierarchy Integration Suite**: Update the home layout integration suite and guarantee card test mocks so they no longer import or mock `HerbariumSpecimenTray`, and verify that the rendered home page omits the specimen preview container while the component file and barrel export are absent.
  - **Pytest Web PWA Contract Suite**: Update the composite home-page reader helper and section-splitting assertions to transition cleanly from Band 3 (`PhotographyDirectives`) to Band 5 (`SupportedCropsRoster`), remove obsolete Band 4 specimen card tests, and assert that the retired component file does not exist in the home co-located components directory.
  - **Localization & Build Verification Gates**: Run the i18n verification script, full Vitest suite, Pytest contract/localization suites, and the Next.js production build to confirm zero broken imports, missing keys, or regressions.
- **Prior Art**: Existing Vitest home layout integration tests, guarantee card contract tests, and Pytest web PWA / scoped bilingual localization contract tests.

## Out of Scope

- Removing or altering the quick-pick demonstration sample row inside the Hero Intake Console or removing `FIELD_DEMO_SAMPLES` / `saveDemoSession` from the shared demo sample library.
- Altering the scan workstation's resilient offline/unavailable demo fallback trigger.
- Removing or renaming archival folio plate styling (`.herbarium-plate`) used on the `/history` page.
- Modifying backend DINOv3 inference, FastAPI endpoints, `advisories.json`, or Prisma database schemas.

## Further Notes

- Removing the redundant lower tray streamlines the Redwood Botanical neutral ladder flow on the home page while preserving ADR-0024 (clutter-free single diagnosis) and ADR-0025 (English-only web application shell with scoped Vernacular Localization).
