<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-honest-suggested-ipm-actions -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 04: Honest Suggested IPM Actions (Remediation Protocol)

**What to build:** The Urban Farmer sees the Remediation Protocol as read-only "Suggested IPM Actions" that recommend, never promise a cure, and never track execution; chemical suggestions are withheld when the leaf is healthy or the diagnosis is low confidence. See ADR-0030 (amends ADR-0011) and spec "Remediation component".

**Blocked by:** 01 (Results View Model)

**Status:** ready-for-agent

**Swarm coordination:** this ticket owns the remediation component. Keep edits to the scan page itself to minimal prop wiring; ticket 06 owns scan page layout.

- [ ] Checkboxes, "x / y completed" summary, Reset, "All Verified" badge, and all localStorage persistence removed.
- [ ] Hard-coded per-tier fallback directives deleted; tiers not in `visibleTiers` are not rendered.
- [ ] Urgency badges replaced by "Step 1 · Cultural", "Step 2 · Organic", "Step 3 · Chemical (last resort)" plus the line "Start with Step 1; move to the next step only if symptoms keep spreading."
- [ ] Heading "Suggested IPM Actions" / "Mga Mungkahing Hakbang"; "Gamutan" no longer appears.
- [ ] Persistent disclaimer: "CropLens is decision support, not a guaranteed diagnosis or cure." (EN + FIL).
- [ ] Chemical tier keeps PPE caution, rewords the FPA badge so it does not assert registration, and adds the agriculturist / DA Regional Field Office / FPA registration check note.
- [ ] When `chemicalWithheldReason` is set, a single explanatory line replaces the chemical tier (healthy → no chemical needed, keep routine monitoring; low confidence → retake photo or consult agriculturist before any chemical).
- [ ] Healthy results read "No disease detected — keep routine monitoring" with cultural/organic upkeep only.
- [ ] AI prioritised-tier highlight retained for Specimen Advisories only.
- [ ] The component's own language toggle removed.
- [ ] SSR render tests: no checkbox inputs or "completed" text; no "5ml/L"; disclaimer present; escalation note present when chemical shown; chemical absent for a Healthy fixture and a low-confidence fixture with the right reason; step labels present.
- [ ] `i18n:verify` and vitest green.
