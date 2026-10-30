<!-- DSH-IDEMPOTENCY-KEY: deck-b18bf640-5977988 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 23 -->
<!-- created: 2026-10-30T21:41:39.601Z -->
# Automated PWA & UI Contract Test Suite and Production Build Verification

## Parent

Spec #23: Strand-Inspired Diagnostic Command Center, Monoline Brand Identity, and Foliar Saliency Visualization

## What to build

Expand and run the automated behavioral test suite in `tests/test_web_pwa_arkui.py` to enforce the new contracts introduced across all five implementation tickets of Spec #23, followed by full Next.js production build verification:

1. **Brandmark & Asset Integrity Contract**:
   - Verify `web/src/components/brand-logo.tsx` contains pure monoline vector paths and is completely purged of legacy 8-blade camera shutter polygons, radial gradients, and drop shadows.
   - Verify physical existence and valid binary signatures (Magic bytes / SVG headers) for `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, and `icon-512.png`.
   - Verify `manifest.json` specifies `#16a34a` theme color and `#09130d` background color.
2. **Command Center & Demo Tray Contract**:
   - Verify `web/src/app/page.tsx` renders the 3-step value ribbon and interactive console card with sample tray chips.
   - Verify that demo images and telemetry manifests exist under `web/public/samples/`.
3. **Foliar Saliency & Split-Curtain Accessibility Contract**:
   - Verify `FoliarSaliencyCurtain` contains an HTML5 canvas element and an accessible split-curtain slider control (`role="slider"`, `aria-label`, `aria-valuenow`).
4. **Differential Telemetry & Margin Contract**:
   - Verify presence of ArcMargin angular separation meter ($\Delta \theta$) and botanical differential comparison matrix components.
5. **Ergonomic Touch & Sunlight Contrast Contract**:
   - Verify mobile bottom dock buttons meet the minimum touch target requirement ($\ge 48\text{px}$).
   - Verify `globals.css` high-glare sunlight mode contrast tokens comply with WCAG 2.1 AA ratios.
6. **Production Build & Regression Run**:
   - Run `pytest tests/` ensuring 100% test pass rate across all suites.
   - Run Next.js production compilation (`cd web && npm run build`) ensuring zero TypeScript, lint, or layout compilation errors.

## Acceptance criteria

- [ ] `tests/test_web_pwa_arkui.py` is updated with comprehensive contract tests validating monoline brandmark, public icon assets, sample tray data, saliency canvas ARIA controls, and mobile touch dimensions.
- [ ] `pytest tests/test_web_pwa_arkui.py` passes 100% cleanly without regressions.
- [ ] All test suites across the repository pass (`pytest tests/ -q`).
- [ ] `cd web && npm run build` completes with exit code 0, verifying all routes compile cleanly for production.

## Blocked by

- Spec-Ticket #24: Monoline Vector Brandmark & PWA Asset Synchronization
- Spec-Ticket #25: Strand-Style Diagnostic Command Center & Field Leaf Demo Tray
- Spec-Ticket #26: Hardware-Accelerated Foliar Saliency HTML5 Canvas & Split-Curtain Controller
- Spec-Ticket #27: ArcMargin Angular Separation Meter, Differential Telemetry & Symptom Contrast Matrix
- Spec-Ticket #28: Dual-Mode Split-Plane Responsive Shell & 100k-Lux Sunlight Contrast Mode

## 进度

Status: ready-for-agent
Blocked by: #24, #25, #26, #27, #28
Labels: ready-for-agent

## Comments


## Answer

