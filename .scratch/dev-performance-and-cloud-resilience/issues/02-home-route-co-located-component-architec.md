<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-home-route-component-modularization -->
<!-- DSH-CREATED: 2026-11-05T05:07:51.978Z -->
# 02: Home Route Co-located Component Architecture Modularization

**What to build:** Deconstruct monolithic `web/src/app/page.tsx` (1,330 lines) into clean, co-located sub-components inside `web/src/app/_components/` while preserving 100% of DOM IDs, visual styling, accessibility contracts, and bilingual support:

**Blocked by:** 01 (Dev Acceleration and Build Concurrency Optimization)

**Status:** resolved

- [x] Extract `HeroIntakeConsole`, `PhotographyDirectives`, `HerbariumSpecimenTray`, and `SupportedCropsRoster` into `web/src/app/_components/`.
- [x] Preserve all DOM IDs (`#photography-directives`, intake dropzone attributes) and test contract elements referenced in `tests/test_web_pwa_arkui.py`.
- [x] Keep client-side image downsampling logic intact, preventing `sessionStorage` quota errors on mobile photo uploads.
- [x] Verify `web/src/app/page.tsx` renders identically and passes bilingual dictionary key checks.

- `HeroIntakeConsole`: Primary editorial headline, crop scope badges (Kamatis, Talong, Okra), unified dropzone with client-side canvas downsampling (`downsampleImage`), and instant sample trigger row.
- `PhotographyDirectives`: Comparative visual Do/Don't photography directives preserving anchor id `#photography-directives`.
- `HerbariumSpecimenTray`: Interactive specimen voucher cards with one-click direct diagnosis triggers (`FIELD_DEMO_SAMPLES`).
- `SupportedCropsRoster`: Botanical taxonomy pills representing all 24 supported foliar conditions across tomato, eggplant, and okra.
Transform `web/src/app/page.tsx` into a lean page orchestrator under 250 lines.

## Comments

### local — 2026-11-05T06:27:27.751Z
Completed Ticket 02. Extracted 4 co-located sub-components under web/src/app/_components/ (HeroIntakeConsole, PhotographyDirectives, HerbariumSpecimenTray, SupportedCropsRoster) and index.ts barrel export. Reduced page.tsx orchestrator to 154 lines (< 250 lines target). Preserved all DOM IDs, canvas downsampling, accessibility attributes, and bilingual keys. Updated tests/test_web_pwa_arkui.py with read_home_page_composite_source(). Verified npm run build and 85/85 pytest tests passing cleanly.

### local — 2026-11-05T06:27:27.804Z
Completed modularization of home route components into web/src/app/_components/ (HeroIntakeConsole, PhotographyDirectives, HerbariumSpecimenTray, SupportedCropsRoster, index.ts), reduced page.tsx to 154 lines (<250), updated test composite reader helper, verified npm run build succeeds and all 85 pytest contract tests pass.




## 进度
