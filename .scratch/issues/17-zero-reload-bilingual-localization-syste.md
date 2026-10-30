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
- [ ] `web/src/lib/i18n.ts` created with 100% key parity between `en` and `fil` dictionaries.
- [ ] `LanguageProvider` context created in `web/src/components/language-provider.tsx` with automatic persistence in `localStorage`.
- [ ] Accessible `EN | FIL` toggle button added to `web/src/components/navbar.tsx`.
- [ ] Switching languages re-renders UI copy instantaneously without triggering a page reload.
- [ ] Botanical condition titles maintain scientific naming while displaying Tagalog vernacular descriptions.

## 进度

Status: ready-for-agent
Blocked by: #15
Labels: ready-for-agent

## Comments


## Answer

