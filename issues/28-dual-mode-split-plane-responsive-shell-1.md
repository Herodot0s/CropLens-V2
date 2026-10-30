<!-- DSH-IDEMPOTENCY-KEY: deck-6e7af3eb-5977988 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 23 -->
<!-- created: 2026-10-30T21:41:30.527Z -->
# Dual-Mode Split-Plane Responsive Shell & 100k-Lux Sunlight Contrast Mode

## Parent

Spec #23: Strand-Inspired Diagnostic Command Center, Monoline Brand Identity, and Foliar Saliency Visualization

## What to build

Transform the application layout into a **Dual-Mode Split-Plane Responsive Shell** tailored for ergonomic field scouting on mobile and deep diagnostic analysis on desktop, while enhancing outdoor sunlight legibility:

1. **Mobile Viewport PWA Ergonomics (<768px)**:
   - Deliver an edge-to-edge camera viewfinder with full reticle guidance.
   - Introduce a sticky bottom action dock with minimum $48\text{px}$ touch targets within natural thumb sweep:
     - `[Camera Shutter / Upload]` (prominent central action, 56px).
     - `[History]` (48px).
     - `[Help / Guidelines]` (48px).
   - Display diagnostic outcomes in fluid, swipeable Ark UI bottom sheets.
2. **Desktop Workstation Split-Plane ($\ge 768\text{px}$)**:
   - Implement a side-by-side two-column workstation (`grid-cols-1 lg:grid-cols-12 gap-8`):
     - Left pane (`lg:col-span-6`): Pinned high-resolution leaf viewer with interactive split-curtain saliency slider.
     - Right pane (`lg:col-span-6`): Top-3 differential telemetry, angular margin meter, symptom contrast matrix, and phased IPM remediation checklist.
3. **High-Glare Sunlight Contrast Mode (100k lux)**:
   - Maintain the deep botanical dark baseline (`hsl(155, 35%, 6%)` / `#09130d`).
   - Add a high-visibility Sunlight Mode toggle in the navbar that activates stark `2px solid #16a34a` borders, maximum luminance card surfaces (`#ffffff`), and high-contrast deep forest text (`#052e16`) to guarantee WCAG 2.1 AA readability under intense outdoor sunlight.
4. **Cohesive Theme Unification**:
   - Align `/history` and `/admin` tables to the Strand dark technical aesthetic with matching borders, typography, and badges.

## Acceptance criteria

- [ ] Mobile viewports (<768px) render the sticky bottom action dock with all interactive touch targets meeting $\ge 48\text{px}$ height and width.
- [ ] Desktop viewports ($\ge 768\text{px}$) present a pinned two-column split-plane workstation layout with no unnecessary nested scrollbars.
- [ ] Toggling Sunlight Mode immediately flips interface tokens to high-luminance, high-contrast borders and text designed for 100,000-lux ambient light.
- [ ] History and Admin telemetry views adopt the dark technical styling with cohesive typography and status badges.
- [ ] Zero layout shift or text clipping occurs during English/Tagalog language toggling across both mobile and desktop viewports.

## Blocked by

- Spec-Ticket #27: ArcMargin Angular Separation Meter, Differential Telemetry & Symptom Contrast Matrix

## 进度

- 进度：100%（2026-10-31T07:04:52+08:00）：Implemented dual-mode split-plane responsive shell, mobile 56px/48px bottom dock, and 100k-lux sunlight contrast mode
- 进度：10%（2026-10-31T06:47:06+08:00）：Starting implementation of dual-mode split-plane responsive shell and sunlight contrast mode

Status: resolved
Assignees: lead, Frontend Developer
Blocked by: #27
Labels: ready-for-agent

## Comments


### local — 2026-10-30T23:04:52.378Z
### Dual-Mode Split-Plane Responsive Shell & 100k-Lux Sunlight Contrast Mode Implemented

1. **Mobile Ergonomics Dock (<768px)**:
   - Created `web/src/components/bottom-action-dock.tsx` delivering sticky ergonomic thumb navigation (`data-testid="bottom-action-dock"`).
   - Prominent central camera shutter ($56\times 56\text{px}$ `w-14 h-14` `data-testid="dock-shutter-button"`), with native camera trigger / smooth top-scroll.
   - History navigation target ($48\times 48\text{px}$ `data-testid="dock-history-button"`).
   - Photography Guidelines target ($48\times 48\text{px}$ `data-testid="dock-guidelines-button"`) opening an accessible Ark UI Dialog modal.
   - Fluid Ark UI Diagnostic Outcomes Bottom Sheet on mobile viewports (`variant="bottom-sheet"` in `DialogPositioner` and `DialogContent` with `data-testid="mobile-bottom-sheet"`).

2. **Desktop Workstation Split-Plane ($\ge 768\text{px}$)**:
   - Configured side-by-side workstation layout in `web/src/app/scan/page.tsx` (`grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8`).
   - Left Pane (`lg:col-span-6 lg:sticky lg:top-20`): Pinned foliar leaf viewer with split-curtain saliency slider (`FoliarSaliencyCurtain`) and action controls.
   - Right Pane (`lg:col-span-6`): Primary summary card, ArcMargin delta theta angular separation meter, top-3 differential bars, symptom contrast matrix, and Ark UI differential tabs with phased IPM checklists.

3. **100k-Lux Sunlight Contrast Mode**:
   - Built `web/src/components/sunlight-mode-provider.tsx` with `useSunlightMode` hook, toggle state, and `localStorage` persistence under `croplens_sunlight_mode`.
   - Synchronizes `.sunlight-mode` class and `data-sunlight-mode` attribute on `document.documentElement`.
   - Updated `web/src/app/globals.css` with stark `2px solid #16a34a` borders, maximum luminance `#ffffff` surface/card backgrounds, and deep high-contrast `#052e16` forest text.
   - Added accessible Sunlight Mode toggle button in `web/src/components/navbar.tsx` with Sun icon, `aria-pressed`, and `data-testid="sunlight-mode-toggle"`.

4. **Strand Dark Technical Aesthetic Alignment**:
   - Cohesive dark technical styling with `border-emerald-500/20`, `bg-card/90`, `dark:bg-[#09150e]/90`, and monospace telemetry labels across `/history` and `/admin`.

5. **Internationalization & Testing**:
   - Added 15 new i18n keys across `sunlight.*` and `dock.*` in both English (`en`) and Filipino (`fil`) with 100% key parity (285 keys each).
   - Extended test suite with `TestDualModeSplitPlaneAndSunlightModeContract` in `tests/test_web_pwa_arkui.py`.
   - All 59 tests in `test_web_pwa_arkui.py` passed, full test suite of 220 tests passed, and Next.js production build (`npm run build`) succeeded without warnings or errors.


## Answer

