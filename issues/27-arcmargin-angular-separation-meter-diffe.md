<!-- DSH-IDEMPOTENCY-KEY: deck-0a4b4942-5977988 -->
<!-- DSH-ISSUE-KIND: ticket -->
<!-- parentKey: 23 -->
<!-- created: 2026-10-30T21:41:22.965Z -->
# ArcMargin Angular Separation Meter, Differential Telemetry & Symptom Contrast Matrix

## Parent

Spec #23: Strand-Inspired Diagnostic Command Center, Monoline Brand Identity, and Foliar Saliency Visualization

## What to build

Build rich diagnostic telemetry components for the diagnostic scan results (`web/src/app/scan/page.tsx`), highlighting the metric head properties of DINOv3 ViT-B trained with Sub-Center ArcMargin loss.

1. **ArcMargin Angular Separation Meter ($\Delta \theta$)**:
   - Compute and display the geodesic angular separation $\Delta \theta = \arccos(\text{cosine\_sim})$ on the unit hypersphere between the primary candidate and the second candidate.
   - Categorize metric confidence into explicit agronomic tiers:
     - `High Separation` (>0.25 rad): Distinct pathological cluster.
     - `Moderate Separation` (0.15–0.25 rad): Definite diagnosis with overlapping symptoms.
     - `Borderline Separation` (<0.15 rad): Close morphological lookalikes requiring microscopic or laboratory confirmation.
2. **Top-3 Differential Confidence Telemetry**:
   - Calibrated horizontal comparison bars displaying softmax probabilities for all Top-3 candidates with scientific binomials and vernacular Tagalog names.
3. **Botanical Symptom Contrast Matrix**:
   - A structured comparison table contrasting key physical symptoms across the Top-3 candidates (e.g. *Spot Diameter*, *Chlorotic Halo*, *Concentric Rings*, *Sporulation*, *Leaf Texture*).
4. **Phased IPM Checklist Integration**:
   - Add interactive completion checkboxes to the Cultural (Immediate), Organic (24-48h), and Chemical (Action Threshold) remediation cards, allowing field handlers to mark tasks finished.

## Acceptance criteria

- [ ] Telemetry displays the Angular Separation Margin ($\Delta \theta$) in radians and degrees between Top-1 and Top-2 diagnoses with an accessible visual arc meter.
- [ ] Metric separation certainty is clearly badged as High, Moderate, or Borderline based on angular thresholds.
- [ ] Top-3 differential candidates render calibrated comparative confidence meters with binomial and vernacular nomenclature.
- [ ] Botanical Symptom Contrast Matrix clearly differentiates physical lesion traits between the competing candidates.
- [ ] Phased IPM cards include interactive completion state saved to local storage so farmers can check off sanitation measures.
- [ ] Full bilingual support (English/Tagalog) is preserved across all telemetry metrics and contrast descriptors.

## Blocked by

- Spec-Ticket #26: Hardware-Accelerated Foliar Saliency HTML5 Canvas & Split-Curtain Controller

## 进度

- 进度：100%（2026-10-31T06:46:25+08:00）：Completed ArcMargin Angular Separation Meter, Top-3 Differential Bars, Symptom Contrast Matrix, and Phased Remediation localStorage persistence with 100% test pass
- 进度：10%（2026-10-31T06:36:36+08:00）：Starting implementation of angular margin meter, telemetry bars, and symptom contrast matrix

Status: resolved
Assignees: lead, Frontend Developer
Blocked by: #26
Labels: ready-for-agent

## Comments


### local — 2026-10-30T22:46:25.869Z
Implemented Ticket #27:
- Created web/src/components/arcmargin-meter.tsx: ArcMarginMeter with geodesic Delta theta = arccos(cosine_sim), visual SVG radial arc meter, High/Moderate/Borderline tiers with badges and colors, and DifferentialBars with binomial taxonomy, Tagalog vernacular names, and calibrated comparison progress bars.
- Created web/src/components/symptom-contrast-matrix.tsx: SymptomContrastMatrix with accessible table structure contrasting 5 physical symptoms (Spot Diameter, Chlorotic Halo, Concentric Rings, Sporulation, Leaf Texture) across competing candidates.
- Updated web/src/components/phased-remediation.tsx: Added localStorage checklist persistence so sanitation completion survives page reload, along with reset support.
- Updated web/src/lib/i18n.ts: Added genuine bilingual translations for all telemetry and matrix keys in en and fil dictionaries.
- Updated web/src/app/scan/page.tsx: Integrated ArcMarginMeter, DifferentialBars, and SymptomContrastMatrix into diagnostic scan view.
- Added TestArcMarginDifferentialAndSymptomMatrixContract in tests/test_web_pwa_arkui.py (50 tests passing in 0.17s).
- Verified with npm run build in web (0 errors).


## Answer

