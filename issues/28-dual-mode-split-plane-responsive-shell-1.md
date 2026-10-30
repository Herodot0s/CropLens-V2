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

Status: ready-for-agent
Blocked by: #27
Labels: ready-for-agent

## Comments


## Answer

