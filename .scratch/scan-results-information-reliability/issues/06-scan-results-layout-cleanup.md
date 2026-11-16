<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-06-scan-results-layout-cleanup -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 06: Scan Results Layout Cleanup and Accurate Disclosures

**What to build:** The Urban Farmer gets a single, non-repetitive results page on every screen size, with one clear next action, no ML telemetry, and disclosures that are accurate for guests vs signed-in users. See spec "Scan page layout".

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Swarm coordination:** this ticket owns the scan page layout. Tickets 04 and 05 may add minimal prop wiring on the same page; rebase onto them if they land first and do not alter their components.

- [ ] Mobile outcomes bottom sheet and its trigger removed; results render directly on all breakpoints.
- [ ] "Jump to" bar and footer "Field Inspection Completed" card removed; exactly one "Scan Another Leaf" action remains.
- [ ] Demo banner shows a plain "Demo specimen" indicator; ArcMargin copy and Δθ badge removed.
- [ ] Gemini processing disclosure rendered only for signed-in users.
- [ ] Guest hint copy: "You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf." (no "Unlock" sales language).
- [ ] Out-of-distribution and crop-mismatch flows unchanged.
- [ ] Any tests referencing the removed mobile sheet test ids are updated or removed.
- [ ] SSR render tests: no Δθ / ArcMargin text in demo mode; Gemini disclosure absent for guest and present for signed-in; single "Scan Another Leaf".
- [ ] vitest and Next.js build green.
