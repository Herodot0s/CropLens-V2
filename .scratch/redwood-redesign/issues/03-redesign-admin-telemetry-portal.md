<!-- DSH-ISSUE-KIND: map-ticket -->
<!-- DSH-ASSIGNEES: lead -->
<!-- parentKey: 00 -->
# Redesign Admin Telemetry and Surveillance Portal (/admin)

Type: task
Status: resolved
Blocked by: 01
Labels: wayfinder:task

## Question
How should the administrative telemetry dashboard be redesigned into a Linnaean research instrument without dark-theme clutter or drop-shadows?

Related note: `DESIGN.md` (authoritative specification for the Redwood Botanical System's 6-rung warm neutral ladder, Action Charcoal `#2a2e2a`, `stat-panel` wells on `canvas-warm`, `ex-data-table-cell` telemetry tables, zero box-shadow baseline, and 48px touch targets).

## What to build
Redesign `web/src/app/admin/page.tsx` using the warm botanical neutral ladder: replace emerald buttons with Action Charcoal, apply `ex-data-table-cell` styling to telemetry tables, use `stat-panel` wells on `canvas-warm` for aggregate metrics, eliminate all box-shadows, and maintain bilingual parity.

## Comments

### local — 2026-11-02T15:27:12.478Z
Completed redesign of web/src/app/admin/page.tsx:
- Embody Linnaean research instrument aesthetic using the warm botanical neutral ladder (canvas, canvas-soft, canvas-tint, canvas-warm, hairline).
- Replaced emerald CTA buttons with Action Charcoal (#2a2e2a / hover #3e443e) and 48px touch targets for RFC 4180 CSV export and scanner actions.
- Replaced neon borders and dark cards in Overview tab with stat-panel wells on canvas-warm for aggregate metrics (total scans, verifier escalation rate, outbreak alerts, average latency).
- Implemented ex-data-table-cell telemetry table with canvas-tint header, 1px hairline row dividers, and clean thumbnail specimen frames.
- Replaced legacy Edge SqueezeNet verifier label with On-Device DINOv3 for accurate architectural reflection.
- Retained full bilingual (English / Filipino) zero-reload parity and verified clean Next.js 14 production compilation and 100% pytest suite pass rate (242 passed).

## Answer

Completed Linnaean research instrument redesign of /admin with stat-panel wells on canvas-warm, ex-data-table-cell telemetry tables, Action Charcoal buttons, zero shadows, 48px touch targets, and full bilingual parity.
