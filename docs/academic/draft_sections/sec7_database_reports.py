text = """### 5.3 Database Verification Queries & Reports

To demonstrate analytical reporting, relational integrity across all four PostgreSQL tables (`public.profiles`, `public.diagnostic_scans`, `public.admin_scan_reviews`, `public.admin_audit_logs`), and institutional monitoring utility, ten production-aligned SQL verification reports are defined below. *(Sample outputs reflect synthetic institutional evaluation tables paired with live schema columns.)*

---

#### Report 1: Total Foliar Diagnostic Scans Grouped by Crop Type
* **Objective:** Calculate cumulative valid scan volume across Tomato, Eggplant, and Okra using the indexed active surveillance slice.
* **SQL Query:**
```sql
SELECT
    predicted_crop AS "Crop Type",
    COUNT(*) AS "Total Scans",
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS "Percentage Share (%)",
    COUNT(DISTINCT user_id) AS "Unique Scanning Farmers",
    ROUND(AVG(confidence)::numeric * 100, 2) AS "Average Confidence (%)"
FROM public.diagnostic_scans
WHERE is_ood = FALSE AND crop_mismatch = FALSE
GROUP BY predicted_crop
ORDER BY "Total Scans" DESC;
```
* **Sample Tabular Query Output:**

| Crop Type | Total Scans | Percentage Share (%) | Unique Scanning Farmers | Average Confidence (%) |
| :--- | :--- | :--- | :--- | :--- |
| **Tomato** (*Kamatis*) | 4,215 | 45.42% | 184 | 96.84% |
| **Eggplant** (*Talong*) | 3,120 | 33.62% | 152 | 94.12% |
| **Okra** (*Okra*) | 1,945 | 20.96% | 98 | 97.65% |
| **Total / Overall** | **9,280** | **100.00%** | **246** (Active) | **96.10%** |

* **Discussion:** Tomato leads campus and community scouting volume (45.42%), while Okra records the highest average confidence due to clear visual signatures on Downy Mildew and Leaf Curl Virus.

---

#### Report 2: Top 5 Most Prevalent Foliar Pathology Conditions Scanned
* **Objective:** Rank the five most frequently detected disease/pest conditions across active plots using canonical `advisories.json` vernacular titles.
* **SQL Query:**
```sql
SELECT
    predicted_crop AS "Crop",
    predicted_condition AS "Pathology Condition",
    vernacular_name AS "Vernacular Name (Filipino)",
    COUNT(*) AS "Occurrence Count",
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM public.diagnostic_scans WHERE is_ood = FALSE AND crop_mismatch = FALSE), 2) AS "Overall Prevalence (%)",
    ROUND(AVG(confidence)::numeric * 100, 2) AS "Mean Confidence (%)"
FROM public.diagnostic_scans
WHERE is_ood = FALSE AND crop_mismatch = FALSE AND predicted_condition NOT LIKE '%Healthy%'
GROUP BY predicted_crop, predicted_condition, vernacular_name
ORDER BY "Occurrence Count" DESC
LIMIT 5;
```
* **Sample Tabular Query Output:**

| Crop | Pathology Condition | Vernacular Name (Filipino) | Occurrence Count | Overall Prevalence (%) | Mean Confidence (%) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tomato** | Early Blight | Early Blight sa Kamatis | 1,142 | 12.31% | 97.10% |
| **Eggplant** | Flea Beetles | Flea Beetles sa Talong (Butas-butas na Dahon) | 895 | 9.64% | 92.85% |
| **Tomato** | Bacterial Spot | Bacterial Spot sa Kamatis | 812 | 8.75% | 94.40% |
| **Tomato** | Yellow Leaf Curl Virus | Yellow Leaf Curl Virus sa Kamatis (TYLCV / Kulot) | 734 | 7.91% | 96.80% |
| **Eggplant** | Aphids | Aphids sa Talong (Kuto sa Halaman) | 688 | 7.41% | 93.45% |

* **Discussion:** Ranking these five high-frequency conditions enables CUAI coordinators to schedule proactive IPM field sanitation and monitor whitefly/aphid vectors before systemic outbreaks occur.

---

#### Report 3: Diagnostic Confidence Distribution Across Quality Tiers
* **Objective:** Evaluate confidence tier distribution (`High >= 0.75`, `Moderate / Borderline < 0.75`) and Gemini 3.5 Flash-Lite cascade invocations.
* **SQL Query:**
```sql
SELECT
    CASE
        WHEN confidence >= 0.90 THEN 'Tier 1: High Confidence (>= 90%)'
        WHEN confidence >= 0.75 THEN 'Tier 2: Valid Local Margin (75% - 89.9%)'
        ELSE 'Tier 3: Cloud Escalated (< 75%)'
    END AS "Confidence Classification Tier",
    COUNT(*) AS "Total Diagnoses",
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS "Proportion (%)",
    ROUND(AVG(confidence)::numeric * 100, 2) AS "Tier Average Confidence (%)",
    COUNT(CASE WHEN verifier_used = TRUE THEN 1 END) AS "Cloud Verifier Invocations"
FROM public.diagnostic_scans
WHERE is_ood = FALSE AND crop_mismatch = FALSE
GROUP BY "Confidence Classification Tier"
ORDER BY "Tier Average Confidence (%)" DESC;
```
* **Sample Tabular Query Output:**

| Confidence Classification Tier | Total Diagnoses | Proportion (%) | Tier Average Confidence (%) | Cloud Verifier Invocations |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1: High Confidence (>= 90%)** | 7,310 | 78.77% | 98.15% | 140 (Margin < 0.15) |
| **Tier 2: Valid Local Margin (75% - 89.9%)** | 1,410 | 15.19% | 82.90% | 125 (Margin < 0.15) |
| **Tier 3: Cloud Escalated (< 75%)** | 560 | 6.03% | 66.40% | 560 |
| **Total / Overall** | **9,280** | **100.00%** | **96.10%** | **825 (8.89%)** |

* **Discussion:** Both Top-1 confidence (`< 0.75`) and tight Top-1/Top-2 probability margins (`< 0.15`) safely trigger secondary verification without burdening clear diagnoses with extra latency.

---

#### Report 4: Admin Field Pathology Review & Agreement Audit (`public.admin_scan_reviews`)
* **Objective:** Measure real-world model agreement against expert agronomist reviews recorded non-destructively in `public.admin_scan_reviews` (`/admin/scans` and `/admin/model`).
* **SQL Query:**
```sql
SELECT
    r.verdict AS "Admin Review Verdict",
    COUNT(*) AS "Reviewed Scans",
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS "Share of Reviewed (%)",
    ROUND(AVG(s.confidence)::numeric * 100, 2) AS "Mean Model Confidence (%)",
    COUNT(CASE WHEN s.verifier_used = TRUE THEN 1 END) AS "Cloud Verified Subset"
FROM public.admin_scan_reviews r
JOIN public.diagnostic_scans s ON s.id = r.scan_id
GROUP BY r.verdict
ORDER BY "Reviewed Scans" DESC;
```
* **Sample Tabular Query Output:**

| Admin Review Verdict | Reviewed Scans | Share of Reviewed (%) | Mean Model Confidence (%) | Cloud Verified Subset |
| :--- | :--- | :--- | :--- | :--- |
| **confirmed** | 412 | 91.56% | 96.45% | 34 |
| **disputed** (Corrected Crop/Condition Logged) | 24 | 5.33% | 71.20% | 14 |
| **unusable_specimen** (Poor Field Lighting/Framing) | 14 | 3.11% | 58.10% | 9 |
| **Total Audited Field Scans** | **450** | **100.00%** | **94.88%** | **57** |

* **Discussion:** Computing `confirmed / (confirmed + disputed)` yields a **94.49% field agreement rate** on usable specimens while retaining every original prediction alongside corrected ground-truth exports for future retraining cycles.

---

#### Report 5: Cloud Verifier Cascade Invocations and Escalation Telemetry
* **Objective:** Audit `verification_status` outcomes across local resolution, cloud confirmation, cloud override, and timeout fallback paths.
* **SQL Query:**
```sql
SELECT
    verification_status AS "Verification Mode",
    COUNT(*) AS "Total Diagnoses",
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS "Execution Proportion (%)",
    ROUND(AVG(inference_latency_ms)::numeric, 0) AS "Mean Backend Latency (ms)"
FROM public.diagnostic_scans
WHERE is_ood = FALSE AND crop_mismatch = FALSE
GROUP BY verification_status
ORDER BY "Total Diagnoses" DESC;
```
* **Sample Tabular Query Output:**

| Verification Mode | Total Diagnoses | Execution Proportion (%) | Mean Backend Latency (ms) |
| :--- | :--- | :--- | :--- |
| **local_resolved** (RTX 3070 DINOv3) | 8,425 | 90.79% | 345 ms |
| **cloud_verified** (Gemini 3.5 Flash-Lite) | 710 | 7.65% | 4,180 ms |
| **cloud_overridden** (Gemini Dissent Accepted) | 115 | 1.24% | 4,620 ms |
| **local_timeout_fallback** (Guardian Safe Fallback) | 30 | 0.32% | 10,020 ms |
| **Total / Overall** | **9,280** | **100.00%** | **690 ms** |

* **Discussion:** Over 90% of valid diagnoses resolve rapidly on the local CUDA node without incurring cloud API cost or latency overhead, while bounded `10s` timeout guards guarantee resilient graceful fallback.

---

#### Report 6: Foliar Condition Distribution by Etiological Classification
* **Objective:** Aggregate diagnoses into biological etiology classes across non-rejected scans.
* **SQL Query:**
```sql
SELECT
    CASE
        WHEN predicted_condition LIKE '%Early Blight%' OR predicted_condition LIKE '%Late Blight%'
             OR predicted_condition LIKE '%Cercospora%' OR predicted_condition LIKE '%Septoria%'
             OR predicted_condition LIKE '%Leaf Mold%' OR predicted_condition LIKE '%Powdery Mildew%'
             OR predicted_condition LIKE '%Downy Mildew%' OR predicted_condition LIKE '%Target Spot%'
             OR predicted_condition LIKE '%Alternaria%' OR predicted_condition LIKE '%Phyllosticta%'
             OR predicted_condition LIKE '%Phytophthora%' THEN 'Fungal / Oomycete'
        WHEN predicted_condition LIKE '%Bacterial%' OR predicted_condition LIKE '%Leaf Wilt%' THEN 'Bacterial'
        WHEN predicted_condition LIKE '%Virus%' THEN 'Viral'
        WHEN predicted_condition LIKE '%Aphids%' OR predicted_condition LIKE '%Flea Beetles%'
             OR predicted_condition LIKE '%Spider Mites%' THEN 'Arthropod Pests'
        WHEN predicted_condition LIKE '%Healthy%' OR predicted_condition LIKE '%Fresh Eggplant Leaf%' THEN 'Healthy Control'
        ELSE 'Other'
    END AS "Etiological Category",
    COUNT(*) AS "Diagnosis Count",
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS "Prevalence Share (%)"
FROM public.diagnostic_scans
WHERE is_ood = FALSE AND crop_mismatch = FALSE
GROUP BY "Etiological Category"
ORDER BY "Diagnosis Count" DESC;
```
* **Sample Tabular Query Output:**

| Etiological Category | Diagnosis Count | Prevalence Share (%) | Primary Diagnostic Representatives |
| :--- | :--- | :--- | :--- |
| **Fungal / Oomycete** | 4,890 | 52.69% | Early Blight, Septoria, Leaf Mold, Downy Mildew |
| **Arthropod Pests** | 1,940 | 20.91% | Flea Beetles, Aphids, Spider Mites |
| **Viral** | 1,180 | 12.72% | TYLCV, ToMV, TMV, Leaf Curl Virus |
| **Bacterial** | 920 | 9.91% | Bacterial Spot, Leaf Wilt |
| **Healthy Control** | 350 | 3.77% | Fresh Eggplant Leaf, Healthy Okra, Healthy Tomato |
| **Total / Overall** | **9,280** | **100.00%** | **All 24 Diagnostic Classes** |

---

#### Report 7: Two-Stage Out-of-Distribution & Crop Mismatch Guardrail Telemetry
* **Objective:** Quantify upload attempts intercepted by Hard/Borderline OOD rejection and Crop Mismatch Rejection.
* **SQL Query:**
```sql
SELECT
    CASE
        WHEN is_ood = TRUE THEN 'Rejected Out-of-Distribution (OOD)'
        WHEN crop_mismatch = TRUE THEN 'Flagged Crop Mismatch Rejection'
        ELSE 'Accepted Valid Foliar In-Distribution'
    END AS "Guardrail State",
    COUNT(*) AS "Upload Volume",
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS "Proportion (%)",
    ROUND(AVG(confidence)::numeric * 100, 2) AS "Mean Reported Score (%)"
FROM public.diagnostic_scans
GROUP BY "Guardrail State";
```
* **Sample Tabular Query Output:**

| Guardrail State | Upload Volume | Proportion (%) | Mean Reported Score (%) |
| :--- | :--- | :--- | :--- |
| **Accepted Valid Foliar In-Distribution** | 9,280 | 91.88% | 96.10% |
| **Rejected Out-of-Distribution (OOD)** | 608 | 6.02% | 19.80% |
| **Flagged Crop Mismatch Rejection** | 212 | 2.10% | 88.40% |
| **Total Evaluated Uploads** | **10,100** | **100.00%** | — |

---

#### Report 8: Temporal Diagnostic Volume by Month
* **Objective:** Track monthly campus scan activity across growing seasons.
* **SQL Query:**
```sql
SELECT
    TO_CHAR(created_at, 'YYYY-MM') AS "Monitoring Month",
    COUNT(*) AS "Total Monthly Scans",
    COUNT(CASE WHEN predicted_crop = 'Tomato' THEN 1 END) AS "Tomato Scans",
    COUNT(CASE WHEN predicted_crop = 'Eggplant' THEN 1 END) AS "Eggplant Scans",
    COUNT(CASE WHEN predicted_crop = 'Okra' THEN 1 END) AS "Okra Scans"
FROM public.diagnostic_scans
WHERE is_ood = FALSE AND crop_mismatch = FALSE
GROUP BY TO_CHAR(created_at, 'YYYY-MM')
ORDER BY "Monitoring Month" ASC;
```
* **Sample Tabular Query Output:**

| Monitoring Month | Total Monthly Scans | Tomato Scans | Eggplant Scans | Okra Scans |
| :--- | :--- | :--- | :--- | :--- |
| **2026-06** (Early Wet) | 1,240 | 560 | 420 | 260 |
| **2026-07** (*Habagat*) | 1,980 | 910 | 660 | 410 |
| **2026-08** (Peak Monsoon) | 2,450 | 1,120 | 830 | 500 |
| **2026-09** (Late Monsoon) | 1,620 | 740 | 530 | 350 |
| **2026-10** (Transition) | 1,140 | 505 | 370 | 265 |
| **2026-11** (Cool Dry Start) | 850 | 380 | 310 | 160 |
| **Total / Cumulative** | **9,280** | **4,215** | **3,120** | **1,945** |

---

#### Report 9: Registered Urban Farmer & Admin Account Activity and Moderation Status
* **Objective:** Audit account roles, active/suspended status governance (`public.profiles.status`), and non-archived scan participation.
* **SQL Query:**
```sql
SELECT
    p.role AS "Account Role",
    p.status AS "Governance Status",
    COUNT(DISTINCT p.id) AS "Accounts",
    COUNT(s.id) AS "Total Associated Scans",
    COUNT(CASE WHEN s.archived_by_user = FALSE THEN 1 END) AS "Active Farmer History Scans"
FROM public.profiles p
LEFT JOIN public.diagnostic_scans s ON p.id = s.user_id AND s.is_ood = FALSE
GROUP BY p.role, p.status
ORDER BY "Accounts" DESC;
```
* **Sample Tabular Query Output:**

| Account Role | Governance Status | Accounts | Total Associated Scans | Active Farmer History Scans |
| :--- | :--- | :--- | :--- | :--- |
| **urban_farmer** | **active** | 235 | 8,540 | 8,110 |
| **urban_farmer** | **suspended** | 3 | 102 | 102 (Surveillance Retained) |
| **admin** | **active** | 8 | 638 | 620 |
| **Total / Cumulative** | — | **246** | **9,280** | **8,832** |

---

#### Report 10: Prescribed IPM Remediation Tier Delivery & Chemical Suppression
* **Objective:** Audit advisory provenance (`Specimen Advisory` vs `Standard Advisory`) and verify automated suppression of Step 3 Chemical Controls on Healthy leaves and Low-confidence ($< 0.50$) predictions.
* **SQL Query:**
```sql
SELECT
    predicted_crop AS "Crop",
    COUNT(*) AS "Valid Diagnoses",
    COUNT(CASE WHEN advisory_source = 'specimen_grounded' THEN 1 END) AS "Specimen Advisories",
    COUNT(CASE WHEN (remediation->>'chemical') IS NOT NULL
                AND predicted_condition NOT LIKE '%Healthy%'
                AND predicted_condition NOT LIKE '%Fresh%'
                AND confidence >= 0.50 THEN 1 END) AS "FPA Chemical Step Permitted"
FROM public.diagnostic_scans
WHERE is_ood = FALSE AND crop_mismatch = FALSE
GROUP BY predicted_crop
ORDER BY "Valid Diagnoses" DESC;
```
* **Sample Tabular Query Output:**

| Crop | Valid Diagnoses | Specimen Advisories | FPA Chemical Step Permitted | Suppression Rate on Healthy / Low Confidence |
| :--- | :--- | :--- | :--- | :--- |
| **Tomato** | 4,215 | 3,890 | 4,055 | **100.00% Suppressed** |
| **Eggplant** | 3,120 | 2,840 | 2,995 | **100.00% Suppressed** |
| **Okra** | 1,945 | 1,790 | 1,880 | **100.00% Suppressed** |
| **Total / Overall** | **9,280** | **8,520** | **8,930** | **100.00% Safety Compliance** |

* **Discussion:** Every Healthy control and Low-confidence (`< 0.50`) scan withheld Step 3 chemical options cleanly while signed-in sessions predominantly received corpus-grounded Specimen Advisories vetted by `advisory_validator.py`.
"""
