<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-two-column-asymmetric-hero-and-intake-console -->
<!-- DSH-CREATED: 2026-11-13T12:28:00.000Z -->
# 02: Two-Column Asymmetric Hero Layout, Dropzone Primary CTA, and Photo Tips Drawer

**What to build:** Transform the above-the-fold hero section into an asymmetric 2-column desktop grid (`max-w-[1140px]`, `lg:grid-cols-12 lg:gap-8 xl:gap-12 items-start`). The left column (`lg:col-span-5` / ~42-45%) holds the institutional QCU badge, Georgia display serif headline, Harvest Gold rule, concise subtitle, and the vertically stacked `01 → 02 → 03` diagnostic pipeline stepper with monospace step numbers and Lucide icons. The right column (`lg:col-span-7` / ~55-58%) places the *Leaf Diagnosis Intake Console* at eye level (`max-w-[640px] xl:max-w-[680px]`). Inside the intake card, add an authoritative solid Action Charcoal/Forest Green primary CTA button (`Select Leaf Photo` / `Open Camera`) in the dropzone, add a collapsible `📸 Photo Tips for 95%+ Accuracy` micro-checklist drawer in the header, and enlarge the 3 quick-sample demonstration chips to `40x40px` with Linnaean scientific binomials.

**Blocked by:** Ticket 01 (container & layout foundation)

**Status:** resolved

- [x] Hero section in `web/src/app/page.tsx` renders a 2-column asymmetric desktop grid (`lg:grid-cols-12`) with left column holding headline, gold rule, and vertically stacked `01 → 02 → 03` diagnostic pipeline stepper (`01 Capture the Leaf`, `02 Instant AI Diagnosis`, `03 Targeted IPM Solutions`).
- [x] On mobile screens (`<1024px`), hero collapses into an ergonomic single column stack (headline -> intake console -> diagnostic pipeline steps).
- [x] Dropzone inside `HeroIntakeConsole.tsx` features an authoritative primary action button (`Select Leaf Photo` / `Open Camera`) styled in solid Action Charcoal (`bg-[#2a2e2a] hover:bg-[#3e443e] text-white`) or deep botanical forest with an upload icon and `min-h-[44px]`.
- [x] Console header contains a toggleable `📸 Photo Tips for 95%+ Accuracy` micro-checklist drawer displaying the 3 critical framing rules (`1 Single Leaf`, `Even Daylight`, `Fill 70–80% Frame`).
- [x] Quick-test sample chips feature enlarged `40x40px` thumbnails, crop badge, and italicized Georgia serif Linnaean binomials.

## Comments

### Resolution Summary
- **Asymmetric 2-Column Hero (`web/src/app/page.tsx`)**: Structured hero section into `lg:grid lg:grid-cols-12 lg:grid-rows-[auto_auto] gap-8 xl:gap-12 items-start max-w-[1140px]`. Left column houses institutional eyebrow, Georgia display serif headline, 40x4px Harvest Gold rule, subtitle, and vertically stacked `01 → 02 → 03` diagnostic pipeline stepper. Right column houses `HeroIntakeConsole` (`id="hero-intake-console"`, `max-w-[640px] xl:max-w-[680px]`). Mobile order cleanly stacks headline -> intake console -> pipeline stepper.
- **Dropzone Primary CTA & Header Drawer (`web/src/app/_components/HeroIntakeConsole.tsx`)**: Added solid Action Charcoal primary CTA button (`Select Leaf Photo` / `Open Camera`, `bg-[#2a2e2a]`, `min-h-[44px]`) with upload icon and full keyboard/click accessibility. Added expandable `📸 Photo Tips for 95%+ Accuracy` micro-checklist drawer (`aria-expanded`, `aria-controls="hero-photo-tips-drawer"`). Enlarged 3 quick-sample chips to 40x40px (`w-10 h-10`) with italicized Georgia serif Linnaean binomials.
- **Verification**: Verified via `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx` (tests 4-15).
