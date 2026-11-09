<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: History and Diagnostic Prescription Card use persisted advisory; remove frontend catalogues -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: gemini-specimen-advisory/spec.md -->
<!-- DSH-CREATED: 2026-11-09T11:52:00.000Z -->

# 09: History and Diagnostic Prescription Card use persisted advisory; remove frontend catalogues

**Parent:** [spec.md](../spec.md)

**What to build:** Reopening a past scan and exporting the Diagnostic Prescription Card show the exact persisted advisory (including Foliar Severity and Disease Stage), falling back to the Standard Advisory for legacy records. With no remaining consumers, the frontend hard-coded bilingual condition data and botanical symptom catalogue are deleted.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] History renders the persisted advisory per scan
- [ ] Prescription Card export includes Specimen Advisory, Foliar Severity, Disease Stage
- [ ] Legacy records fall back to Standard Advisory
- [ ] Frontend condition catalogue and botanical symptom catalogue removed (static contract test)
- [ ] i18n verification passes
- [ ] Manual E2E checklist run: confident, borderline, guest, OOD, key removed, language toggle, history reopen, card export

