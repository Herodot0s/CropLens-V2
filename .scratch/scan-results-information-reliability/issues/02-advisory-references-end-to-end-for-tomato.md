<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: scan-results-information-reliability -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-02-advisory-references-tomato -->
<!-- DSH-CREATED: 2026-11-16T15:20:00.000Z -->
# 02: Advisory References End-to-End for Tomato Classes

**What to build:** An Urban Farmer who scans a Tomato leaf sees a collapsible "Sources & Review" section listing the human-curated Advisory References behind the advice, the review status, and a one-line provenance note; the Diagnostic Class Catalog shows the same references for Tomato classes. Establishes the Curated Advisory Corpus schema and integrity check that ticket 03 extends to all crops. See ADR-0030 and spec "Curated Advisory Corpus schema".

**Blocked by:** 01 (Results View Model)

**Status:** in-progress

- [x] Corpus class entries support `references` (`id`, `title`, `publisher`, `year`, `url`, `tier` 1|2, `kind` ∈ government/academic/extension/journal/compendium), `reviewed_by`, `reviewed_at`; chemical allowlist items support `reference_ids`; numeric threshold claims are traceable to reference ids (simplest verifiable form).
- [x] All Tomato classes are sourced with real, reachable Tier 1 (DA-BPI, FPA, DOST-PCAARRD, ATI, UPLB) or Tier 2 (CABI, APS, World Vegetable Center, university extension IPM, peer-reviewed) references; no blogs, vendor pages, Wikipedia, or AI output. Gemini is not used to find or generate citations.
- [x] Every Tomato chemical allowlist item cites at least one FPA or BPI reference; every Tomato numeric threshold is sourced or deleted from the corpus (EN and FIL kept in sync).
- [x] `reviewed_by` / `reviewed_at` are null (no named reviewer yet).
- [x] Python corpus integrity test validates reference structure, tier, https URL, allowed kind, URL host denylist, chemical `reference_ids` resolution with an FPA/BPI publisher, and threshold mapping — enforced for every class that has references (mandatory-for-all is ticket 03). `ood_recapture` exempt.
- [x] Server Standard Advisory builder passes `references`, `reviewed_by`, `reviewed_at` through; scan and advisory routes return them inside `standard_advisory` for specimen and standard responses. Gemini prompt/output schema unchanged.
- [x] Scan results render a collapsed-by-default "Sources & Review" section after the remediation section: reference title, publisher, year, link; "Reviewed by … on …" or "Compiled by the CropLens team — pending agronomist review"; provenance note ("AI-generated from the curated corpus" vs "Curated reference"). Specimen Advisories label the list "Reference basis".
- [x] Diagnostic Class Catalog class view shows the same references.
- [x] New strings in EN and FIL; `i18n:verify` passes.
- [x] Tests: builder pass-through, route contract includes references, SSR render shows reference titles and the pending-review label.

## Comments

### Implementation Summary (@sources)
- **Corpus & Python (`advisories.json`, `corpus.py`, `tests/test_corpus.py`)**:
  - Sourced all 10 Tomato classes (`14`..`23`) with HTTP-200 verified Tier 1 & Tier 2 references, `reviewed_by: null`, `reviewed_at: null`, per-active `reference_ids` backed by FPA/DA-BPI, and `claim_references` for retained numeric thresholds.
  - Updated `build_standard_advisory` in `corpus.py` (found and fallback paths) to pass `references`, `reviewed_by`, and `reviewed_at`.
  - Added schema, denylist, FPA/BPI active-ingredient citation, numeric-threshold mapping, and builder pass-through tests in `tests/test_corpus.py`.
- **Web Server & API Routes (`web/src/lib/advisory-server.ts`, `web/src/app/api/scan/route.ts`, `web/src/app/api/scan/[id]/advisory/route.ts`)**:
  - Added `normalizeReferences`, `normalizeOptionalReviewField`, and `enrichStandardAdvisory`; passed `references`, `reviewed_by`, `reviewed_at` through `buildFallbackAdvisory`, `buildStandardAdvisoryFromEntry`, and `getAllDiagnosticClasses`.
  - Enriched `diagnosis.standard_advisory` in `/api/scan` and `/api/scan/[id]/advisory` without mutating `DiagnosticScan` database records.
- **UI & i18n (`web/src/components/advisory-sources-section.tsx`, `web/src/app/scan/page.tsx`, `web/src/app/classes/_components/ClassesCatalogClient.tsx`, `web/src/lib/i18n.ts`)**:
  - Added collapsed-by-default `<AdvisorySourcesSection />` rendering provenance note, review badge/status, clickable `https://` reference list (labeled `Reference basis` for Specimen Advisories), and `sources.*` EN/FIL keys.
  - Wired `<AdvisorySourcesSection />` into `/scan` results (after `#ipm-remediation`) and the `/classes` inspection modal.
- **Tests (`web/tests/advisory.test.ts`, `web/tests/scan-route.test.ts`, `web/tests/advisory-route.test.ts`, `web/src/__tests__/sources-review.test.tsx`)**:
  - Verified server builder pass-through, route contract `standard_advisory.references` enrichment, and SSR rendering in both `/scan` and `/classes`.

### Verified Sources Added (Tomato Classes 14..23)
1. `fpa-registered-pesticides-2026` — "List of Registered Agricultural Pesticides (as of September 30, 2026)", Fertilizer and Pesticide Authority (FPA), 2026, tier 1, `government`, `https://fpa.da.gov.ph/resources/reports/registered-products/` (classes 14, 15, 17, 18, 20, 21, 22, 23)
2. `da-bpi-tomato-2024` — "Tomato Production Guide", Department of Agriculture - Bureau of Plant Industry (DA-BPI), 2024, tier 1, `government`, `https://buplant.da.gov.ph/wp-content/uploads/2024/Production/Tomato.pdf` (classes 14, 15, 16, 17, 18, 20, 21, 22, 23)
3. `da-ati-tomato-car-2022` — "Tomato Production (For Urban and Home Gardening)", Department of Agriculture - Agricultural Training Institute (DA-ATI), 2022, tier 1, `government`, `https://ati2.da.gov.ph/ati-car/content/sites/default/files/2022-12/tomato_production_guide_leaflet.pdf` (classes 16, 19)
4. `da-ati-ffj-2024` — "Fermented Fruit Juice (FFJ) Production and Application Guide", Department of Agriculture - Agricultural Training Institute (DA-ATI), 2024, tier 1, `government`, `https://ati2.da.gov.ph/ati-4b/content/sites/default/files/2024-06/FFJ.pdf` (class 16)
5. `dost-pcaarrd-tomato-2021` — "DOST-PCAARRD webinar features technologies to increase tomato yield", DOST-PCAARRD, 2021, tier 1, `government`, `https://pcaarrd.dost.gov.ph/index.php/quick-information-dispatch-qid-articles/dost-pcaarrd-webinar-features-technologies-to-increase-tomato-yield` (class 23)
6. `ucanr-tomato-bacterial-spot` — "Bacterial Spot / Tomato / Agriculture: Pest Management Guidelines", UC IPM, 2025, tier 2, `extension`, `https://ipm.ucanr.edu/agriculture/tomato/bacterial-spot/` (class 14)
7. `ncsu-tomato-bacterial-spot` — "Bacterial Spot of Pepper and Tomato", NC State Extension, 2019, tier 2, `extension`, `https://content.ces.ncsu.edu/bacterial-spot-of-pepper-and-tomato` (class 14)
8. `ncsu-tomato-early-blight` — "Early Blight of Tomato", NC State Extension, 2025, tier 2, `extension`, `https://content.ces.ncsu.edu/early-blight-of-tomato` (class 15)
9. `psu-tomato-diseases` — "Tomato Diseases and Disorders in the Home Garden", Penn State Extension, 2025, tier 2, `extension`, `https://extension.psu.edu/tomato-diseases-and-disorders-in-the-home-garden` (classes 15, 20)
10. `ucanr-tomato-late-blight` — "Late Blight / Tomato / Agriculture: Pest Management Guidelines", UC IPM, 2025, tier 2, `extension`, `https://ipm.ucanr.edu/agriculture/tomato/late-blight/` (class 17)
11. `cornell-tomato-late-blight` — "Late Blight", Cornell Vegetables / Cornell Cooperative Extension, 2022, tier 2, `extension`, `https://www.vegetables.cornell.edu/crops/tomatoes/late-blight/` (class 17)
12. `cornell-tomato-leaf-mold` — "Tomato Leaf Mold", Cornell Vegetables / Cornell Cooperative Extension, 2022, tier 2, `extension`, `https://www.vegetables.cornell.edu/pest-management/disease-factsheets/tomato-leaf-mold/` (class 18)
13. `psu-leaf-mold-high-tunnels` — "Managing Leaf Mold in High Tunnels", Penn State Extension, 2025, tier 2, `extension`, `https://extension.psu.edu/managing-leaf-mold-in-high-tunnels` (class 18)
14. `ucanr-tomato-tobacco-mosaic` — "Tobacco Mosaic / Tomato / Agriculture: Pest Management Guidelines", UC IPM, 2025, tier 2, `extension`, `https://ipm.ucanr.edu/agriculture/tomato/tobacco-mosaic/` (class 19)
15. `ncsu-tomato-tobamoviruses` — "Tobamoviruses that affect tomato (TMV, ToMV, ToBRFV)", NC State Extension, 2023, tier 2, `extension`, `https://content.ces.ncsu.edu/tobamoviruses-that-affect-tomato-tmv-tomv-tobrfv` (class 19)
16. `ncsu-tomato-septoria` — "Septoria Leaf Spot of Tomato", NC State Extension, 2021, tier 2, `extension`, `https://content.ces.ncsu.edu/septoria-leaf-spot-of-tomato` (class 20)
17. `wisc-twospotted-spider-mite` — "Twospotted Spider Mite, Tetranychus urticae", UW-Madison Horticulture Extension, 2026, tier 2, `extension`, `https://hort.extension.wisc.edu/articles/twospotted-spider-mite-tetranychus-urticae/` (class 21)
18. `kstate-twospotted-spider-mites` — "Twospotted Spider Mites", Kansas State University Research and Extension, 2019, tier 2, `extension`, `https://www.k-state.edu/news/kansasbugs/articles/2019/08/twospotted-spider-mites-2.html` (class 21)
19. `frontiers-target-spot-2022` — "Comparative genomics of host-specialized populations of Corynespora cassiicola causing target spot epidemics in the southeastern United States", Frontiers in Fungal Biology, 2022, tier 2, `journal`, `https://www.frontiersin.org/journals/fungal-biology/articles/10.3389/ffunb.2022.910232/full` (class 22)
20. `cornell-tomato-circular-spots` — "Tomato Diagnostic Key: Circular Spots", Cornell Vegetables / Cornell Cooperative Extension, 2022, tier 2, `extension`, `https://www.vegetables.cornell.edu/pest-management/keys-for-identifying-vegetable-diseases/tomato-diagnostic-key/symptoms-on-leaves/circular-spots/` (class 22)
21. `ucanr-tomato-tylcv` — "Tomato Yellow Leaf Curl / Tomato / Agriculture: Pest Management Guidelines", UC IPM, 2025, tier 2, `extension`, `https://ipm.ucanr.edu/agriculture/tomato/tomato-yellow-leaf-curl/` (class 23)
22. `worldveg-protected-cultivation-2021` — "Evaluating the Potential of Protected Cultivation for Off-Season Leafy Vegetable Production: Prospects for Crop Productivity and Nutritional Improvement", World Vegetable Center / Frontiers in Sustainable Food Systems, 2021, tier 2, `journal`, `https://www.frontiersin.org/journals/sustainable-food-systems/articles/10.3389/fsufs.2021.731181/full` (class 23)
23. `worldveg-tomato-resistance-2022` — "Triple tomato breakthrough: WorldVeg pioneers insect resistance, virus tolerance, and market-ready traits", World Vegetable Center, 2022, tier 2, `academic`, `https://www.worldveg.org/tomato-insect-and-virus-resistance/` (class 23)

### Deleted / Aligned Claims (EN & FIL synced)
- **Class 22 (`Tomato_Target_Spot`)**: Removed `boscalid` from `chemical_allowlist`, `remediation.chemical`, and `remediation_fil.chemical` — verified against FPA's September 30, 2026 Registered Agricultural Pesticides list (`UPDATED-LIST-OF-REGISTERED-PRODUCTS-As-of-September-30-2026-PMID.xlsx`), where `boscalid` has 7 Banana registrations and 0 Tomato/vegetable registrations. (Remaining 17 Tomato active ingredients across classes 14..23 are verified FPA-registered for Tomato.)
- **Class 15 (`Tomato_Early_Blight`)**: Deleted unverified `30cm` clearance threshold from `remediation.cultural` and `remediation_fil.cultural`.
- **Class 16 (`Tomato_Healthy`)**: Deleted unverified `every 14 days` / `tuwing 14 na araw` interval from `remediation.organic` and `remediation_fil.organic`.
- **Class 22 (`Tomato_Target_Spot`)**: Deleted unverified `every 7-10 days` / `tuwing 7-10 araw` interval from `remediation.organic` and `remediation_fil.organic`.
- **Class 20 (`Tomato_Septoria_leaf_spot`)**: Aligned `2 seasons` / `2 season` to `2 years` / `2 taon` in `remediation.cultural` and `remediation_fil.cultural` to match NC State `ncsu-tomato-septoria` (`claim_references["2"]`), and cited `85%` in Class 18 (`cornell-tomato-leaf-mold`, `psu-leaf-mold-high-tunnels`) and `50-mesh` in Class 23 (`worldveg-protected-cultivation-2021`).

### Verification Results
- `py -m pytest tests/test_corpus.py tests/test_advisory_validator.py tests/test_i18n.py tests/test_web_pwa_arkui.py -q` -> `129 passed, 1 skipped`
- `$env:NODE_OPTIONS="--preserve-symlinks --preserve-symlinks-main"; npm.cmd --prefix web test` -> `14 passed | 1 failed (15 files)`, `179 passed | 5 failed (184 tests)` (only `src/__tests__/scan-crop-submission.test.tsx` fails due to pre-existing React dual-instance across `mklink /J web\node_modules` junction; all targeted suites pass: `advisory.test.ts` 47/47, `scan-route.test.ts` & `advisory-route.test.ts` 17/17, `sources-review.test.tsx` 7/7, `scan-results-layout.test.tsx` 6/6, `classes-catalog-page.test.tsx` 16/16)
- `npm.cmd --prefix web run i18n:verify` -> exit 0 (`en: 458`, `fil: 155`)
- `npm.cmd --prefix web run build` -> exit 0 (`Compiled successfully`, `16/16` static pages)
- `.\web\node_modules\.bin\tsc.cmd --noEmit -p web/tsconfig.json` -> 0 errors in owned/modified files (2 pre-existing errors in untouched `web/src/__tests__/mandatory-crop-selection.test.tsx`)
