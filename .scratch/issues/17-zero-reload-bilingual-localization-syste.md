<!-- DSH-IDEMPOTENCY-KEY: deck-cbefc52c-5977930 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 14 -->
<!-- created: 2026-10-30T16:54:01.734Z -->
# Zero-Reload Bilingual Localization System (Tagalog / English)

## Parent
#14

## What to build
Build a zero-reload client-side bilingual localization engine supporting English (`en`) and Filipino/Tagalog (`fil`). Implement the translation dictionary in `web/src/lib/i18n.ts` covering navigation, camera instructions, OOD explanations, and IPM remediation tiers. Provide a `LanguageProvider` React context with `localStorage` persistence and integrate an accessible `EN | FIL` toggle pill into `web/src/components/navbar.tsx`. Preserve canonical botanical condition taxonomy alongside localized Tagalog vernacular subtitles.

## Acceptance criteria
- [x] `web/src/lib/i18n.ts` created with 100% key parity between `en` and `fil` dictionaries.
- [x] `LanguageProvider` context created in `web/src/components/language-provider.tsx` with automatic persistence in `localStorage`.
- [x] Accessible `EN | FIL` toggle button added to `web/src/components/navbar.tsx`.
- [x] Switching languages re-renders UI copy instantaneously without triggering a page reload.
- [x] Botanical condition titles maintain scientific naming while displaying Tagalog vernacular descriptions.

## 进度

- 进度：100%（2026-10-31T01:58:58+08:00）：Completed Zero-Reload Bilingual Localization System with 100% en/fil key parity, LanguageProvider, and navbar toggle.

Status: resolved
Blocked by: #15
Labels: ready-for-agent

## Comments


### local — 2026-10-30T17:58:59.520Z
Ticket #17 completed successfully:
1. `web/src/lib/i18n.ts`:
   - Full bilingual dictionaries (`en` and `fil`) with 100% key parity (97 keys each, 0 missing, 0 extra).
   - Navigation copy: `nav.home`, `nav.scan`, `nav.history`, `nav.admin`, `nav.login`, `nav.logout`, `nav.tagline`.
   - Crop species: `crop.auto`, `crop.tomato`, `crop.eggplant`, `crop.okra`.
   - Scan viewfinder copy & instructions: `scan.title`, `scan.subtitle`, `scan.cameraInstruction`, `scan.frameLeaf`, `scan.avoidFruit`, `scan.lighting`, `scan.shutter`, `scan.upload`.
   - Photography guidelines: `guidelines.title`, `guidelines.centering`, `guidelines.lighting`, `guidelines.distance`, `guidelines.singleLeaf`.
   - Out-of-Distribution & error handling: `ood.title`, `ood.subtitle`, `ood.reason`, `ood.recapture`, `ood.tips`.
   - Phased IPM Remediation headers & status: `ipm.sanitationTitle`, `ipm.organicTitle`, `ipm.chemicalTitle`, `ipm.urgencyImmediate`, `ipm.urgencyMedium`, `ipm.urgencyControlled`.
   - Prescription Card modal copy: `rx.title`, `rx.subtitle`, `rx.printButton`, `rx.confidenceScore`, `rx.modelVerifier`, `rx.notes`.
   - Botanical condition vernacular dictionary: `BOTANICAL_TAXONOMY` mapping scientific binomial taxonomy to canonical English and Tagalog vernacular titles for all 24 classes + OOD.
   - Helper functions: `translate()`, `getVernacularTitle()`, `getScientificName()`.
2. `web/src/components/language-provider.tsx`:
   - Client component (`use client`) providing `LanguageContext`, `LanguageProvider`, and `useLanguage` hook.
   - Supplies `language` ('en' | 'fil'), `setLanguage`, `toggleLanguage`, and `t` helper.
   - Hydration-safe initial state defaulting to `'en'` with post-mount sync to `localStorage` (`croplens_lang`).
   - Automatically synchronizes `document.documentElement.lang` on language mutation.
3. `web/src/app/layout.tsx`:
   - Wrapped application body in `<LanguageProvider>`.
4. `web/src/components/navbar.tsx`:
   - Integrated accessible `EN | FIL` toggle pill with smooth active indicator and ARIA attributes (`role="group"`, `aria-label`, `aria-pressed`).
   - Re-renders navigation labels and brand tagline dynamically with zero page reload.
5. Verification:
   - Created `tests/test_i18n.py` contract test suite verifying 100% key parity and presence of all required sections; 9/9 tests pass in pytest.
   - Created `web/scripts/verify-i18n.js` and added `"i18n:verify"` npm script; passes cleanly with 97 keys.
   - Verified `npm run build` compiles all 13 routes cleanly without errors.


## Answer

