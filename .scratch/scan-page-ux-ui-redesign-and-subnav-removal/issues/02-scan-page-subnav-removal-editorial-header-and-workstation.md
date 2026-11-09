<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-scan-page-subnav-removal-editorial-header-and-workstation -->
<!-- DSH-CREATED: 2026-11-09T08:51:01.000Z -->
# 02: Scan Page Sub-Navigation Removal, Warm Botanical Surface, Editorial Header & Post-Scan Workstation Alignment

**What to build:** Remove the sticky dark `Diagnostic Sub-navigation` bar (`product-subnav`) from beneath the top floating pill navbar on `/scan`, set the scan page surface to warm sunlit linen (`bg-canvas-soft`), introduce a Redwood Botanical editorial header (`QCU Urban Agriculture • Foliar Diagnostic Workstation` eyebrow, Georgia serif `Foliar Leaf Scanner` title, 40×4px Harvest Gold rule, and live status badge), balance the pre-scan (`max-w-4xl`) and post-scan (`max-w-6xl lg:max-w-7xl`) container proportions, add an inline post-scan workstation toolbar with quick section jump pills and an immediate `Scan Another Leaf` reset trigger, align the sticky specimen preview offset (`lg:top-24`), and replace bright green `bg-primary` fills on `DiagnosisWorkstation` (`#foliar-triage`) and companion scan modals/sheets with deep Action Charcoal (`#2a2e2a`).

**Blocked by:** 01: Pre-Scan Intake Console Redesign (Taxonomic Crop Selector, Framing Checklist & Viewfinder Capture Ergonomics)

**Status:** ready-for-agent

- [ ] `<nav aria-label="Diagnostic Sub-navigation">` (`product-subnav`), `subnavItems`, and `activeSubnav` state are completely removed from `web/src/app/scan/page.tsx`, while all section DOM IDs (`#capture-triage`, `#foliar-triage`, `#differential-diagnosis`, `#ipm-remediation`, `#field-guide`) and `scan.subnav*` i18n keys remain intact.
- [ ] `ScanPage` uses a warm sunlit linen outer surface (`bg-canvas-soft text-ink`), renders a Redwood Botanical editorial header (`QCU Urban Agriculture` monospace eyebrow, Georgia serif `font-serif` `Foliar Leaf Scanner` title, 40×4px `bg-accent-gold` rule, and status pill) above `{!result ?`, and dynamically constrains pre-scan intake to `max-w-4xl` while expanding post-scan results to `max-w-6xl lg:max-w-7xl`.
- [ ] When a confirmed diagnosis is active, an inline workstation action bar at the top of the results view provides quick jump pills (`Primary Diagnosis`, `Differential`, `IPM Remediation`) and an immediate `Scan Another Leaf` reset button (`min-h-[48px]`), and the sticky left specimen preview column uses `lg:top-24`.
- [ ] `DiagnosisWorkstation` (`#foliar-triage`), `demo-session-banner`, `MobileOutcomesSheet`, and `OodWarningDialog` replace bright green `bg-primary` overrides with high-contrast Action Charcoal (`#2a2e2a`), ensuring WCAG AAA legibility for `accent-gold-soft` labels, Georgia serif scientific binomials, and white typography.
- [ ] Automated PWA/UI contract tests (`tests/test_web_pwa_arkui.py`, `tests/test_scan_flow_reticle.py`, `tests/test_differential_prescription.py`, `tests/test_scoped_bilingual_localization.py`), bilingual dictionary verification (`node web/scripts/verify-i18n.js`), and the Next.js production build (`npm run build`) complete with zero errors.
