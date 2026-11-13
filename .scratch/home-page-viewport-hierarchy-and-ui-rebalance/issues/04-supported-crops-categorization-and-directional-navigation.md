<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: resolved -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-04-supported-crops-categorization-and-directional-navigation -->
<!-- DSH-CREATED: 2026-11-13T12:28:00.000Z -->
# 04: Supported Crops Roster Categorization, Directional CTAs, and Bilingual i18n

**What to build:** In `SupportedCropsRoster.tsx`, categorize the condition badges for each crop into clean botanical groups (`Fungal`, `Bacterial`, `Viral & Pests`, `Healthy Baseline`) or show the top campus conditions with a toggleable `+N more conditions` disclosure, preventing dense unreadable pill walls. Update the card action buttons to explicit directional CTAs (`Scan Tomato Leaf ↑`, `Scan Eggplant Leaf ↑`, `Scan Okra Leaf ↑`, and Filipino translations) that smooth-scroll directly to the intake console (`#hero-intake-console`) and pre-select the target crop. Ensure 100% bilingual parity across `en.json` and `fil.json`, validated by `node web/scripts/verify-i18n.js`.

**Blocked by:** Ticket 01 (container & layout foundation)

**Status:** resolved

- [x] `SupportedCropsRoster.tsx` groups crop conditions into botanical categories (`Fungal`, `Bacterial`, `Viral & Pests`, `Healthy Baseline`) or displays top campus conditions with a `+N more conditions` / `Show Less` toggle.
- [x] Crop card buttons use explicit directional CTAs (`Scan Tomato Leaf ↑`, etc.) that smooth-scroll to `#hero-intake-console` and pre-stage the selected crop.
- [x] Bilingual dictionaries in `web/src/locales/en.json` and `web/src/locales/fil.json` are extended with all new keys for primary CTA, photo tips drawer, visual comparison captions, condition categories, and directional scan buttons.
- [x] `node web/scripts/verify-i18n.js` passes with zero missing keys.

## Comments

### Resolution Summary
- **Crop Conditions Categorization (`web/src/app/_components/SupportedCropsRoster.tsx`)**: Replaced dense unorganized pill walls with top 4 campus conditions when collapsed, accompanied by a `+N more conditions` / `Show Less` disclosure toggle (`aria-expanded`, `aria-controls`), expanding into categorized groupings (`Bacterial Blights`, `Fungal Pathologies`, `Viral & Foliar Pests`, `Healthy Baseline`).
- **Directional CTAs & Smooth-Scrolling**: Replaced generic `Diagnose [Crop] →` links with directional buttons (`Scan Tomato Leaf ↑`, `Scan Eggplant Leaf ↑`, `Scan Okra Leaf ↑` and Tagalog equivalents). Clicking smooth-scrolls to `#hero-intake-console`, pre-stages selected crop in `sessionStorage` (`croplens_selected_crop`), and emits `croplens:select-crop`.
- **Bilingual Dictionaries & Verification**: Added all new keys to `web/src/lib/i18n.ts`, `web/src/locales/en.json`, and `web/src/locales/fil.json`. Validated 100% parity with `node web/scripts/verify-i18n.js`.
- **Verification**: Verified via `web/src/__tests__/home-page-layout-and-hierarchy.test.tsx` (tests 24-29) and `py -m pytest tests/test_i18n.py`.
