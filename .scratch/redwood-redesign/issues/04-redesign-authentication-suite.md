<!-- DSH-ISSUE-KIND: map-ticket -->
<!-- DSH-ASSIGNEES: lead -->
<!-- parentKey: 00 -->
# Redesign Authentication Suite (/auth/login and /auth/register)

Type: task
Status: resolved
Blocked by: 01
Labels: wayfinder:task

## Question
How should the login and registration portals be styled to align with `ex-auth-form-card` and the warm neutral ladder?

Related note: `DESIGN.md` (authoritative specification for `ex-auth-form-card` on `canvas` with 1px `hairline` border, 8px radius, `field-border` inputs, Action Charcoal submit buttons, zero shadows, and warm neutral ladder).
Redesign `web/src/app/auth/login/page.tsx` and `web/src/app/auth/register/page.tsx` with `ex-auth-form-card` specifications: `canvas-warm` background, `canvas` card with 1px `hairline` border, 8px radius, `field-border` input outlines, Action Charcoal primary submit buttons, zero shadows, and bilingual error messaging.

## Comments

### local — 2026-11-02T15:41:51.360Z
Completed redesign of web/src/app/auth/login/page.tsx and web/src/app/auth/register/page.tsx:
- Applied ex-auth-form-card specifications: canvas-warm background, canvas card with 1px hairline border, 8px radius (rounded-md), and zero shadows (shadow-none).
- Implemented field-border input outlines with focus-ring in focus green (#1b6e4e) and 48px minimum touch envelope.
- Replaced legacy emerald buttons with Action Charcoal (#2a2e2a / hover #3e443e) primary submit buttons at 48px height.
- Editorial headers set in Georgia display serif; running telemetry and labels in Inter.
- Added front-door bilingual language switcher (DiagnosticLanguageToggle) and 25 new key-paired translations in web/src/lib/i18n.ts with genuine Tagalog translations.
- Verified TypeScript compilation (npx tsc --noEmit), Next.js 14 production build (next build), and 100% pytest suite pass rate (242 passed).

## Answer

Completed Redwood Botanical System redesign of /auth/login and /auth/register with ex-auth-form-card styling, canvas-warm background, hairline borders, 8px radius, field-border inputs, Action Charcoal submit buttons, zero shadows, and full bilingual parity.
