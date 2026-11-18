<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: whole-app-flow-audit-and-ux-polish/spec.md -->
<!-- DSH-STATUS: in-progress -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: whole-app-flow-polish-ticket-01 -->
<!-- DSH-CREATED: 2026-11-18T17:16:00.000Z -->
# 01: Admin Model Acceptance Gates, Surveillance Condition Badges & `[object object]` Cleanup

**Parent:** `whole-app-flow-audit-and-ux-polish/spec.md`

**What to build:**
- Add `classifyConditionTier()` (`Healthy`, `Guardrail / OOD`, `Pathology`) and `sanitizeCropLabel()` in `web/src/lib/admin-domain.ts`.
- Normalize `/api/admin/model/route.ts` and `web/src/app/admin/model/page.tsx` to read canonical `reports/metrics.json` gate keys (`top1_accuracy_target`, `macro_f1_target`, `recall_floor_target`, `top1_accuracy_met`, `macro_f1_met`, `recall_floor_met`, `all_passed`) while supporting legacy aliases, and align Recall Floor card styling + header badge.
- Sanitize `predictedCrop` across `/api/admin/telemetry/route.ts`, `/api/admin/scans/route.ts`, `/admin/page.tsx`, `/admin/surveillance/page.tsx`, and `/admin/scans/page.tsx`.
- Apply `classifyConditionTier()` across `/admin/page.tsx` (`Prevalent Foliar Pathologies`) and `/admin/surveillance/page.tsx` (`Top Foliar Conditions`), vertically center `<select>` labels in `surveillance/page.tsx`, and singularize `"1 scan"` vs `"N scans"`.
- Create idempotent `web/scripts/cleanup-legacy-crops.js` to repair DB rows where `predictedCrop` equals `"[object object]"` / `"[object Object]"`.
- Add unit/integration tests in `web/tests/admin-console.test.ts` and `web/tests/telemetry-route.test.ts`.

**Blocked by:** None

**Status:** in-progress

- [ ] `classifyConditionTier()` and `sanitizeCropLabel()` added and unit-tested.
- [ ] `/api/admin/model` & `/admin/model` accurately reflect `reports/metrics.json` passing gates.
- [ ] `/admin` and `/admin/surveillance` classify OOD/Mismatch as `Guardrail / OOD`, vertically center `<select>` labels, and singularize `"1 scan"`.
- [ ] `web/scripts/cleanup-legacy-crops.js` created and executed idempotently.
