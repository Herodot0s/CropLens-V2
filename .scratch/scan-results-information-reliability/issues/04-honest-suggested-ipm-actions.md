<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-honest-suggested-ipm-actions -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 04: Honest Suggested IPM Actions (Remediation Protocol)

**What to build:** The Urban Farmer sees the Remediation Protocol as read-only "Suggested IPM Actions" that recommend, never promise a cure, and never track execution; chemical suggestions are withheld when the leaf is healthy or the diagnosis is low confidence. See ADR-0030 (amends ADR-0011) and spec "Remediation component".

**Blocked by:** 01 (Results View Model)

**Status:** in-progress

**Swarm coordination:** this ticket owns the remediation component. Keep edits to the scan page itself to minimal prop wiring; ticket 06 owns scan page layout.

- [x] Checkboxes, "x / y completed" summary, Reset, "All Verified" badge, and all localStorage persistence removed.
- [x] Hard-coded per-tier fallback directives deleted; tiers not in `visibleTiers` are not rendered.
- [x] Urgency badges replaced by "Step 1 · Cultural", "Step 2 · Organic", "Step 3 · Chemical (last resort)" plus the line "Start with Step 1; move to the next step only if symptoms keep spreading."
- [x] Heading "Suggested IPM Actions" / "Mga Mungkahing Hakbang"; "Gamutan" no longer appears.
- [x] Persistent disclaimer: "CropLens is decision support, not a guaranteed diagnosis or cure." (EN + FIL).
- [x] Chemical tier keeps PPE caution, rewords the FPA badge so it does not assert registration, and adds the agriculturist / DA Regional Field Office / FPA registration check note.
- [x] When `chemicalWithheldReason` is set, a single explanatory line replaces the chemical tier (healthy → no chemical needed, keep routine monitoring; low confidence → retake photo or consult agriculturist before any chemical).
- [x] Healthy results read "No disease detected — keep routine monitoring" with cultural/organic upkeep only.
- [x] AI prioritised-tier highlight retained for Specimen Advisories only.
- [x] The component's own language toggle removed.
- [x] SSR render tests: no checkbox inputs or "completed" text; no "5ml/L"; disclaimer present; escalation note present when chemical shown; chemical absent for a Healthy fixture and a low-confidence fixture with the right reason; step labels present.
- [x] `i18n:verify` and vitest green.

## Comments

### Implementation Summary (2026-11-16)
- Rewrote `web/src/components/phased-remediation.tsx` as a read-only, step-ordered Suggested IPM Actions component per ADR-0030 (amending ADR-0011):
  - Removed `<Checkbox>`, `checkedState`, `toggleItem`, `resetAll`, progress summary (`x / y completed`, `All Verified`), all client persistence (`localStorage`), `<DiagnosticLanguageToggle>`, and all hard-coded `fallbackDirective` strings (including `5ml/L`).
  - Kept `export function parseDirectives` delegating to `@/lib/advisory` without hard-coded fallbacks.
  - Consumes `visibleTiers`, `chemicalWithheldReason`, `isHealthy`, and `prioritisedTier` from `@/lib/advisory` (with clean fallback derivation via `resolveActiveAdvisory` when legacy callers like `/classes` or `/history` omit those props).
  - Renders only visible non-empty tiers in step order (`Step 1 · Cultural`, `Step 2 · Organic`, `Step 3 · Chemical (last resort)`) using read-only `<ol>` numbered steps, the ladder instruction, persistent decision-support disclaimer, healthy monitoring banner, single explanatory chemical-withheld notice (`healthy` / `low_confidence`), non-assertive FPA check badge + PPE caution + DA/agriculturist escalation note when chemical is rendered, and specimen-only `prioritisedTier` badge.
- Wired `visibleTiers`, `chemicalWithheldReason`, and `isHealthy` from `resolveActiveAdvisory` into `<PhasedRemediation />` in `web/src/app/scan/page.tsx`.
- Updated `ipm.*` keys in `web/src/lib/i18n.ts` (`en` and `fil`) with distinct Taglish copy and removed all `"Gamutan"` occurrences.
- Added 11 SSR render & contract tests in `web/src/__tests__/phased-remediation.test.tsx`.
- Updated superseded static-grep assertions in `tests/test_differential_prescription.py`, `tests/test_scoped_bilingual_localization.py`, and `tests/test_web_pwa_arkui.py`.

### Verification
- `NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main" npm.cmd --prefix web test -- src/__tests__/phased-remediation.test.tsx` -> **11 passed (1/1 file)**
- `NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main" npm.cmd --prefix web test` -> **14/15 files, 179/184 tests passed** (5 pre-existing failures in untouched `src/__tests__/scan-crop-submission.test.tsx` due to `require("react")` vs `react-dom` across `mklink /J web\node_modules` junction, identical to baseline)
- `npm.cmd --prefix web run i18n:verify` -> **exit 0** (`en`: 454 keys, `fil`: 151 keys)
- `npm.cmd --prefix web run build` -> **exit 0** (16/16 static pages built cleanly)
- `py -m pytest tests/test_differential_prescription.py tests/test_scoped_bilingual_localization.py tests/test_web_pwa_arkui.py tests/test_i18n.py -q` -> **159 passed in 0.18s**
