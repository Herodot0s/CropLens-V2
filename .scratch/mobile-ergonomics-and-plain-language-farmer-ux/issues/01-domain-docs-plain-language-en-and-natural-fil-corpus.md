<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: mobile-ergonomics-and-plain-language-farmer-ux/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: mobile-ergonomics-farmer-ux-ticket-01 -->
<!-- DSH-CREATED: 2026-11-19T08:00:00.000Z -->
# 01: Domain Docs, Plain-Language EN & Natural FIL Corpus, Layout Footer, and Open Auth Copy

**Parent:** `mobile-ergonomics-and-plain-language-farmer-ux/spec.md`

**What to build:**
- Align `GLOSSARY.md` and `docs/adr/0031-mobile-first-ergonomics-and-plain-language-farmer-ux.md` with plain-language UI labels (`"Guide"` / `"Leaf Disease & Pest Guide"`) and expanded scoped `FIL` `Vernacular Localization`.
- Update `web/src/lib/i18n.ts`, `web/src/locales/en.json`, `web/src/locales/fil.json`, and `web/scripts/verify-i18n.js`:
  - Replace clinical/ML English jargon (`"Foliar Leaf Scanner"`, `"Leaf Diagnostic Intake"`, `"Herbarium Diagnostic Archives"`, `"Solanaceous and Malvaceous staples"`, `"DINOv3"` / `"Cloud Diagnostic Verifier"` in farmer-facing guarantee copy, `"Campus Email Address"`, `"Linnaean Research Instrument"`) with plain agricultural English and rename `/classes` nav/dock copy to `"Guide"`.
  - Add scoped `classes.*` and `history.*` translations in `fil` (keeping `nav.*`, `auth.*`, `admin.*`, `guidelines.*`, `home.*`, `reticle.*`, and non-subnav `scan.*` keys excluded from `fil` per ADR-0025).
- Update `web/src/app/layout.tsx` footer and metadata description to plain farmer language (`"Leaf Disease & Pest Guide • Practical 3-Step IPM Care"`).
- Update `web/src/app/auth/login/page.tsx` and `web/src/app/auth/register/page.tsx` email labels/placeholders (`"Email Address"`, `"farmer@qcu.edu.ph or personal email"`) and add `pb-24 md:pb-10` bottom dock clearance.
- Overhaul `advisories.json` across all 24 classes + `ood_recapture` to replace awkward conyo Taglish and pair retained pathology terms (`pycnidia`, `bacterial ooze`, `water-soaked lesions`, `chlorotic halo`, `sooty mold`, `shot-hole`) with plain Tagalog explanations, preserving semicolon directive counts, capitalization, and `claim_references`; regenerate `web/src/generated/corpus-taxonomy.json` and `corpus-advisories.json` via `scripts/sync_web_corpus.py`.
- Update `tests/test_i18n.py`, `tests/test_scoped_bilingual_localization.py`, `tests/test_corpus.py`, `tests/test_corpus_web_sync.py`, and `web/src/__tests__/auth-and-admin-guardrails.test.tsx`.

**Blocked by:** None

**Status:** done

- [x] `GLOSSARY.md` and `docs/adr/0031-mobile-first-ergonomics-and-plain-language-farmer-ux.md` verified aligned.
- [x] `web/src/lib/i18n.ts`, `web/src/locales/en.json`, `web/src/locales/fil.json`, and `web/scripts/verify-i18n.js` updated and passing `i18n:verify`.
- [x] `web/src/app/layout.tsx` and `/auth/login`, `/auth/register` updated with plain-language copy and `pb-24 md:pb-10` clearance.
- [x] `advisories.json` natural Filipino/Taglish overhaul completed and synced via `scripts/sync_web_corpus.py`.
- [x] All corpus, i18n, and auth contract tests verified passing.
