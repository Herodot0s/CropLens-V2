<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: admin-console/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: admin-console-ticket-02 -->
<!-- DSH-CREATED: 2026-11-14T14:25:00.000Z -->
# 02: Admin Console Shell & Overview Route

**Parent:** `admin-console/spec.md`

**What to build:** Create shared `AdminShell` layout (`web/src/components/admin/admin-shell.tsx` + `web/src/app/admin/layout.tsx`) with 6-route navigation, clean access-denied/suspended gate, and Redwood Botanical readability polish. Rewrite `/admin` (`web/src/app/admin/page.tsx`) and `/api/admin/telemetry` to show truthful p50/p95 latency, rolling 7-day Outbreak Signals, review/governance quick links, and remove password-reset terminal box, fake `18.4 ms`, `RFC 4180`/`Nominal` jargon, and Tagalog subtitles.

**Blocked by:** `01`

**Status:** done

- [x] `AdminShell` renders persistent 6-route navigation across all `/admin/*` pages.
- [x] `/api/admin/telemetry` returns real latency percentiles, Outbreak Signals, cascade breakdown, and review summary.
- [x] `/admin` Overview removes credential recovery snippet, hardcoded `18.4 ms`, `RFC 4180`, `Nominal`, and vernacular subtitles.
- [x] `i18n.ts` and `locales/en.json` updated cleanly with zero `admin.*` keys leaked to `fil`.
