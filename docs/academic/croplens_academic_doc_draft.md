# QUEZON CITY UNIVERSITY COLLEGE OF COMPUTER STUDIES
## IPT102 - Integrative Programming And Technologies 2

---

# CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Suggestion System for Okra, Tomato, and Eggplant Using DINOv3 and Gemini 3.5 Flash-Lite

**Project Members:**
- Sabinorio, Lhar Eric M.
- Bogay, Joshua M.
- Camu, Chrisjim C.
- Gregory, Marion Stephen
- Martinez, Carlos James A.
- Pahunang, Pamela S.
- Picoc, Bryan C.
- Rosal, Ronalyn B.
- Samar, Liezel Joy T.

**Project Adviser:**
- Marilou Mangrobang, MIT

**Date:** November 2026

---

## Table of Contents

- [Overview](#overview)
  - [System Name](#system-name)
  - [Purpose](#purpose)
  - [Key Features](#key-features)
  - [Target Users](#target-users)
  - [Impact](#impact)
- [Introduction](#introduction)
- [1. Analysis of Existing Solutions](#1-analysis-of-existing-solutions)
  - [1.1 Features](#11-features)
  - [1.2 Existing Management Process](#12-existing-management-process)
  - [1.3 Existing Deployment Architecture](#13-existing-deployment-architecture)
- [2. Proposed System](#2-proposed-system)
  - [2.1 Features and Requirements of the Proposed System](#21-features-and-requirements-of-the-proposed-system)
    - [2.1.1 Features](#211-features)
    - [2.1.2 Knowledge Requirements](#212-knowledge-requirements)
    - [2.1.3 Software Requirements](#213-software-requirements)
    - [2.1.4 Hardware Requirements (Minimum and Recommended)](#214-hardware-requirements-minimum-and-recommended)
  - [2.2 Proposed Management Process](#22-proposed-management-process)
  - [2.3 Database Deployment Architecture](#23-database-deployment-architecture)
  - [2.4 Data Model and Dictionary](#24-data-model-and-dictionary)
    - [2.4.1 Entity Relationship Diagram (ERD)](#241-entity-relationship-diagram-erd)
    - [2.4.2 Relational Model](#242-relational-model)
    - [2.4.3 Data Dictionaries](#243-data-dictionaries)
      - [Table 1: `public.profiles`](#table-1-publicprofiles)
      - [Table 2: `public.diagnostic_scans`](#table-2-publicdiagnostic_scans)
      - [Table 3: `public.admin_scan_reviews`](#table-3-publicadmin_scan_reviews)
      - [Table 4: `public.admin_audit_logs`](#table-4-publicadmin_audit_logs)
- [3. Detailed Design](#3-detailed-design)
  - [3.1 Management Requirements](#31-management-requirements)
  - [3.2 Objectives](#32-objectives)
    - [3.2.1 General Objective](#321-general-objective)
    - [3.2.2 Specific Objectives](#322-specific-objectives)
  - [3.3 Scope and Limitations](#33-scope-and-limitations)
    - [3.3.1 Scope](#331-scope)
    - [3.3.2 Limitations](#332-limitations)
  - [3.4 Process and Control](#34-process-and-control)
    - [Module 1: Foliar Image Acquisition, Mandatory Crop Selection, and Compression](#module-1-foliar-image-acquisition-mandatory-crop-selection-and-compression)
    - [Module 2: Foreground Leaf Isolation, DINOv3 Inference, Crop Gating, and Two-Stage OOD Guardrail](#module-2-foreground-leaf-isolation-dinov3-inference-crop-gating-and-two-stage-ood-guardrail)
    - [Module 3: Confidence-Gated Cascade and Grounded IPM Advisory Sanitization](#module-3-confidence-gated-cascade-and-grounded-ipm-advisory-sanitization)
    - [Module 4: Cloud Persistence, Soft Archival, and Campus Admin Governance](#module-4-cloud-persistence-soft-archival-and-campus-admin-governance)
  - [3.5 System Configuration](#35-system-configuration)
- [4. Prototype](#4-prototype)
  - [Screen 1: Homepage and Check a Leaf Intake Interface (`/`)](#screen-1-homepage-and-check-a-leaf-intake-interface-)
  - [Screen 2: Authentication and Urban Farmer Registration (`/auth/login`, `/auth/register`)](#screen-2-authentication-and-urban-farmer-registration-authlogin-authregister)
  - [Screen 3: Leaf Scanner — Mandatory Crop Selection & Foliar Optical HUD (`/scan`)](#screen-3-leaf-scanner--mandatory-crop-selection--foliar-optical-hud-scan)
  - [Screen 4: Diagnostic Outcome, Botanical Symptom Profile & Three-Step IPM Actions (`/scan` Results)](#screen-4-diagnostic-outcome-botanical-symptom-profile--three-step-ipm-actions-scan-results)
  - [Screen 5: Diagnostic Summary Card & Zoomable Lesion Inspection Modals](#screen-5-diagnostic-summary-card--zoomable-lesion-inspection-modals)
  - [Screen 6: Two-Stage Out-of-Distribution & Crop Mismatch Rejection Alerts](#screen-6-two-stage-out-of-distribution--crop-mismatch-rejection-alerts)
  - [Screen 7: Diagnostic Class Catalog — Leaf Disease & Pest Guide (`/classes`)](#screen-7-diagnostic-class-catalog--leaf-disease--pest-guide-classes)
  - [Screen 8: Cloud Scan History & Non-Destructive Archival (`/history`)](#screen-8-cloud-scan-history--non-destructive-archival-history)
  - [Screen 9: User Profile Management (`/profile`)](#screen-9-user-profile-management-profile)
  - [Screen 10: Multi-Route Campus Admin Console (`/admin/*`)](#screen-10-multi-route-campus-admin-console-admin)
- [5. Test Cases and Test Results](#5-test-cases-and-test-results)
  - [5.1 Machine Learning Model Benchmark Results](#51-machine-learning-model-benchmark-results)
    - [Overall Held-Out Evaluation Metrics (`4,533` Specimens Across 24 Classes)](#overall-held-out-evaluation-metrics-4533-specimens-across-24-classes)
    - [Per-Crop Performance Breakdown](#per-crop-performance-breakdown)
    - [Tri-Modal Cascade Evaluation & Live Production Telemetry](#tri-modal-cascade-evaluation--live-production-telemetry)
    - [24-Class Taxonomic Catalog & Dataset Breakdown](#24-class-taxonomic-catalog--dataset-breakdown)
  - [5.2 System & API Black-Box Test Cases](#52-system--api-black-box-test-cases)
  - [5.3 Database Verification Queries & Reports](#53-database-verification-queries--reports)
    - [Report 1: Total Foliar Diagnostic Scans Grouped by Crop Type](#report-1-total-foliar-diagnostic-scans-grouped-by-crop-type)
    - [Report 2: Top 5 Most Prevalent Foliar Pathology Conditions Scanned](#report-2-top-5-most-prevalent-foliar-pathology-conditions-scanned)
    - [Report 3: Diagnostic Confidence Distribution Across Quality Tiers](#report-3-diagnostic-confidence-distribution-across-quality-tiers)
    - [Report 4: Admin Field Pathology Review & Agreement Audit (`public.admin_scan_reviews`)](#report-4-admin-field-pathology-review--agreement-audit-publicadmin_scan_reviews)
    - [Report 5: Cloud Verifier Cascade Invocations and Escalation Telemetry](#report-5-cloud-verifier-cascade-invocations-and-escalation-telemetry)
    - [Report 6: Foliar Condition Distribution by Etiological Classification](#report-6-foliar-condition-distribution-by-etiological-classification)
    - [Report 7: Two-Stage Out-of-Distribution (OOD) Guardrail Rejection Telemetry](#report-7-two-stage-out-of-distribution-ood-guardrail-rejection-telemetry)
    - [Report 8: Temporal Diagnostic Volume by Month](#report-8-temporal-diagnostic-volume-by-month)
    - [Report 9: Registered Urban Farmer & Admin Account Diagnostic Activity](#report-9-registered-urban-farmer--admin-account-diagnostic-activity)
    - [Report 10: Prescribed IPM Remediation Tier Delivery & Chemical Suppression](#report-10-prescribed-ipm-remediation-tier-delivery--chemical-suppression)

---

# Overview

### System Name
**CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Suggestion System for Okra, Tomato, and Eggplant Using DINOv3 and Gemini 3.5 Flash-Lite**

### Purpose
The fundamental purpose of CropLens V2 is to design, engineer, and deploy an accessible, mobile-first online Lab-to-Field diagnostic web platform that addresses foliar crop diseases and arthropod pest infestations among smallholder vegetable farmers and Quezon City University (QCU) urban growers. By uniting a fine-tuned Vision Transformer (DINOv3 ViT-B/16 with 2D Axial Rotary Position Embedding and `logit_scale = 20.0`) hosted on an RTX 3070 CUDA workstation via Cloudflare Tunnel with cloud multimodal verification and corpus-grounded advisory synthesis (**Google Gemini 3.5 Flash-Lite**), CropLens delivers transparent, high-accuracy plant pathology decisions across 24 diagnostic classes directly from smartphone leaf photographs. Every valid diagnosis is paired with curated three-step Integrated Pest Management (IPM) guidance—spanning Cultural & Sanitation, Organic & Biological, and FPA-cautioned Chemical Controls (Last Resort)—translated cleanly into English and Filipino/Tagalog vernacular.

### Key Features
* **Automated Foliar Pathology Identification Across 24 Classes:** Classifies 21 distinct foliar diseases and pest conditions alongside 3 healthy controls (8 Eggplant, 6 Okra, 10 Tomato classes) using 3-view **Foreground Leaf Isolation** (`100%`, `85%`, and `70%` crops) at $512 \times 512$ resolution.
* **Mandatory Crop Selection & Crop Mismatch Rejection:** Requires growers to select the target host species (`Tomato`, `Eggplant`, or `Okra`) prior to scanning, applying **Hierarchical Crop Gating** to eliminate cross-crop false positives while cross-checking unmasked logits to warn users if an off-species leaf is uploaded.
* **Two-Stage Out-of-Distribution (OOD) Guardrail:** Enforces a dual cosine similarity gate that immediately rejects non-leaf objects and severe blur below $\tau_{\text{hard}} = 0.25$ and escalates borderline imagery ($0.25\text{–}0.50$) to Gemini 3.5 Flash-Lite for **Verifier-Assisted Borderline OOD Rescue**.
* **Confidence-Gated Hybrid Cloud Cascade:** Routes ambiguous predictions (Top-1 confidence $< 0.75$ or Top-1/Top-2 margin $< 0.15$) from the local RTX 3070 DINOv3 FastAPI engine to Gemini 3.5 Flash-Lite, reducing unnecessary cloud API calls while safeguarding accuracy on overlapping leaf lesions.
* **Grounded Specimen & Standard IPM Advisories:** Signed-in scans synthesize a corpus-grounded **Specimen Advisory** backed by curated academic sources (`advisories.json`) with post-generation FPA active-ingredient allowlist verification and dosage stripping; Step 3 chemical recommendations are automatically withheld on Healthy leaves and Low-confidence ($< 0.50$) diagnoses.
* **Bilingual Localization & Diagnostic Class Catalog (`/classes`):** Features instant `EN | FIL` translation pairing scientific taxonomy with canonical Filipino/Tagalog names (e.g., *Bacterial Wilt sa Talong (Pagkalanta ng Dahon)*, *Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)*, *Early Blight sa Kamatis*) alongside a filterable 24-class visual reference catalog.
* **Cloud Scan History, Archival & Campus Admin Console (`/history`, `/profile`, `/admin/*`):** Persists scans cleanly to Supabase PostgreSQL and Storage with non-destructive archival (`archived_by_user`), printable **Diagnostic Summary Cards**, account profile management, and role-gated administrative outbreak surveillance, ground-truth review, and audit logging.

### Target Users
* **QCU Urban Farmers & Community Growers:** Urban agriculture cultivators, students, and staff who need rapid, reliable foliar pathology identification and actionable bio-rational treatment guidance without waiting days for field specialists.
* **Smallholder Vegetable Farmers:** Grassroots growers cultivating Eggplant, Okra, and Tomato plots who benefit from FPA-aligned IPM recommendations and approachable Tagalog/Taglish nomenclature.
* **Agricultural Extension Officers & Campus Coordinators (`admin`):** QCU Center for Urban Agriculture and Innovation (CUAI) supervisors and extension personnel auditing field accuracy, tracking 7-day multi-farmer outbreak signals, and exporting reviewed datasets.
* **Academic & Computer Vision Researchers:** Researchers investigating foundation Vision Transformers, angular margin metric learning, confidence-gated hybrid cascades, and grounded agronomic AI safety.

### Impact
* **Mitigating Preventable Crop Losses:** Supports early detection of destructive blights, vascular wilts, fungal leaf spots, and vector-borne viruses before entire plots suffer 30% to 80% yield destruction.
* **Preventing Misuse of Synthetic Agrochemicals:** Prioritizes cultural sanitation and organic bio-rational countermeasures first, applies strict FPA registration allowlists and PPE cautions, strips hallucinated dosages, and withholds chemical options on healthy foliage or uncertain predictions.
* **Eliminating Linguistic & Technical Barriers:** Bridges plant pathology science and everyday Filipino farming practice through curated `EN | FIL` translations, visual symptom comparisons, and a browsable 24-class photographic guide.
* **Auditable Campus Surveillance:** Preserves scan provenance across a four-table PostgreSQL schema so extension officers can confirm or dispute field predictions and monitor emerging crop outbreaks in real time.

---

# Introduction

Vegetable cultivation serves as a vital pillar of Philippine food security and urban agriculture, with Solanaceous staples—Tomato (*Solanum lycopersicum*) and Eggplant (*Solanum melongena*)—alongside the Malvaceous crop Okra (*Abelmoschus esculentus*) anchoring household nutrition, smallholder farm incomes, and Quezon City University (QCU) urban farming initiatives. However, warm tropical temperatures and high humidity create persistent pressure from foliar phytopathogens and arthropod pests. Fungal and oomycete diseases such as *Early Blight*, *Late Blight*, *Cercospora Leaf Spot*, *Leaf Mold*, and *Downy Mildew*, bacterial infections including *Bacterial Spot* and *Bacterial Wilt* (*Ralstonia solanacearum*), viral complexes such as *Tomato Yellow Leaf Curl Virus* (TYLCV), *Tomato Mosaic Virus* (ToMV), and *Okra Leaf Curl Virus* (OLCV), and insect pests including aphids, flea beetles, and spider mites can drive severe defoliation and yield losses between 30% and 80% when left unchecked.

Historically, farmers and community growers have relied on unassisted visual guesswork, informal neighbor advice, or commercial agrochemical retailers when diagnosing sick crops. Because early fungal lesions, bacterial spots, and viral chlorosis frequently share overlapping visual symptoms, visual guessing leads to frequent misdiagnosis. Commercial chemical vendors often recommend broad-spectrum synthetic fungicides or insecticides without laboratory verification, driving up production costs, accelerating pesticide resistance, and failing to resolve viral or bacterial problems. While municipal extension technicians provide trustworthy guidance, limited staffing leaves urban and rural plots waiting days or weeks for on-site inspection.

Conventional mobile plant-health applications have struggled to fill this gap reliably in local settings. Many legacy CNN classifiers trained exclusively on clean laboratory backgrounds degrade sharply under harsh tropical sunlight, mixed soil clutter, or partial leaf occlusions, and routinely output overconfident false diagnoses when handed non-leaf images or unfamiliar crops. Furthermore, global applications frequently recommend Western agrochemicals unregistered with the Philippine Fertilizer and Pesticide Authority (FPA) and omit everyday Tagalog explanations needed by grassroots growers.

To address these gaps, **CropLens V2** provides an integrated online Lab-to-Field web platform tailored specifically to Okra, Tomato, and Eggplant cultivation at Quezon City University and smallholder Philippine farms. The platform couples a Next.js 14 Redwood Botanical frontend hosted on Vercel Hobby (`arn1`) with a Cloudflare-tunneled RTX 3070 FastAPI inference node running TorchScript-compiled **DINOv3 ViT-B/16** (`86M` parameters, `512x512` input, `logit_scale = 20.0`) across **24 diagnostic classes** (21 pathological/pest classes plus 3 healthy controls). By enforcing Mandatory Crop Selection, 3-view Foreground Leaf Isolation, a Two-Stage OOD Guardrail, and a Confidence-Gated Cascade to **Google Gemini 3.5 Flash-Lite** with strictly sanitized, corpus-grounded IPM advisories, CropLens delivers trustworthy, bilingual (`EN | FIL`) decision support backed by full Supabase PostgreSQL scan persistence and administrative field governance.

# 1. Analysis of Existing Solutions

Managing foliar health in smallholder and urban vegetable farming requires consistent scouting, accurate pathology identification, and rapid intervention. However, current agronomic support systems in the Philippines rely heavily on traditional field scouting, informal peer heuristics, periodic government extension visits, and commercial agrochemical retailers. While commercial computer vision mobile applications have emerged globally, their adoption in Philippine vegetable farming remains constrained by environmental domain shift, weak safety guardrails, regulatory mismatch, and linguistic barriers.

### 1.1 Features
Traditional and existing agricultural diagnostic approaches exhibit several distinct operational characteristics:
1. **Manual Heuristic Scouting:** Farmers conduct routine walk-throughs across vegetable plots, visually inspecting leaf surfaces for yellowing (chlorosis), browning (necrosis), spot formations, or wilting. Diagnosis relies entirely on individual memory and informal tradition.
2. **Periodic Extension Field Visits:** Municipal Agriculture Offices (MAO) and regional Department of Agriculture (DA) extension workers conduct scheduled or requested visits to inspect crop damage, but severe technician-to-farmer personnel shortages delay on-site evaluations.
3. **Agrochemical Retailer Consultations:** Growers sever symptomatic leaf samples and transport them to local agricultural supply stores, where shop clerks inspect cuttings visually and recommend commercial crop protection products.
4. **Commercial Mobile Diagnostic Applications:** Proprietary smartphone applications (e.g., Plantix, Agrio, LeafDoctor) allow users to upload leaf photographs for automated cloud classification.
5. **Printed Government Bulletins and Flyers:** Agricultural bureaus distribute static educational brochures illustrating major crop diseases and baseline spray schedules.

### 1.2 Existing Management Process
The existing management workflow followed by vegetable growers when confronting foliar abnormalities follows a reactive five-stage cycle:

```
+-------------------------------------------------------------------------+
|                  STAGE 1: VISUAL IN-FIELD OBSERVATION                   |
|  - Farmer notices irregular foliar spots, yellowing, or leaf curling.   |
|  - Inspection is opportunistic during watering, weeding, or harvest.    |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|             STAGE 2: HEURISTIC GUESSWORK & PEER CONSULTATION            |
|  - Farmer evaluates symptoms against personal memory and past seasons.  |
|  - Early Blight, Septoria Leaf Spot, and Bacterial Spot are frequently  |
|    confused due to similar necrotic halos.                              |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|           STAGE 3: AGROCHEMICAL RETAILER COMMERCIAL DIAGNOSIS           |
|  - Farmer brings damaged leaf samples to a commercial supply shop.      |
|  - Retail clerk conducts a subjective macroscopic visual guess.         |
|  - Clerk recommends broad-spectrum chemical sprays driven by sales.     |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|               STAGE 4: CHEMICAL APPLICATION & FIELD TRIAL               |
|  - Farmer purchases and applies synthetic fungicides or insecticides.   |
|  - Sprays may be applied without standardized PPE or PHI precautions.   |
|  - Unnecessary fungicides fail against bacterial wilts or viral hosts.  |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|             STAGE 5: DELAYED EXTENSION INTERVENTION & CROP LOSS         |
|  - If symptoms worsen, farmer requests government technician support.   |
|  - Technicians often arrive 1 to 2 weeks later due to backlogs.         |
|  - Pathogens spread across rows, causing 30% to 80% yield loss.         |
+-------------------------------------------------------------------------+
```

### 1.3 Existing Deployment Architecture
The operational and technological landscape of existing plant pathology management remains fragmented across unrecorded manual habits and opaque foreign cloud APIs:

```
+-------------------------------------------------------------------------+
|                  TRADITIONAL / COMMERCIAL ARCHITECTURE                  |
+-------------------------------------------------------------------------+
|                                                                         |
|  +--------------------+        Manual Delivery       +---------------+  |
|  | Physical Leaf Sample| --------------------------> | Agrochemical  |  |
|  | (Plastic Bag / Cut) |                             | Retail Supply |  |
|  +--------------------+                             +---------------+  |
|                                                              |          |
|                                                              v          |
|                                                      Paper Logbooks or  |
|                                                      No Historical Trace|
|                                                                         |
|  +--------------------+       Uncompressed Photo     +---------------+  |
|  | Generic Commercial  | --------------------------> | Black-Box     |  |
|  | Plant Diagnosis App |     (High Payload Upload)   | Cloud Vision  |  |
|  +--------------------+                             +---------------+  |
|                                                              |          |
|                                                              v          |
|                                                      Proprietary Model  |
|                                                      (Weak OOD & No Crop|
|                                                       Gating Safety)    |
|                                                              |          |
|                                                              v          |
|                                                      Foreign English    |
|                                                      Chemical Advice    |
|                                                      (No DA-BPI / FPA   |
|                                                       Verification)     |
+-------------------------------------------------------------------------+
```

This existing ecosystem suffers from five critical structural shortcomings:
1. **Absence of Out-of-Distribution (OOD) and Crop Gating Guardrails:** Many commercial tools force-predict a disease class even when given non-leaf photos, blurred clutter, or the wrong crop species, producing misleading high-confidence outputs.
2. **Lack of Philippine Regulatory Alignment (DA-BPI / FPA):** Foreign diagnostic apps issue generic chemical names formulated for Western markets without verifying Philippine Fertilizer and Pesticide Authority (FPA) registration or stripping unsafe dosage hallucinations.
3. **Linguistic Disconnect and Missing Vernacular Support:** Commercial tools rely heavily on technical English pathology prose, omitting approachable Tagalog/Taglish terms needed by grassroots farmers.
4. **Domain Shift Under Tropical Field Lighting:** Models trained solely on uniform studio leaf cutouts struggle with outdoor QCU and smallholder farm photography featuring complex soil, shadows, overlapping leaves, and daylight glare.
5. **Fragmented Recordkeeping and Lack of Field Validation:** Paper logbooks or unverified consumer apps provide no shared institutional surveillance dashboard where extension supervisors can confirm or dispute field predictions and track localized disease outbreaks.

# 2. Proposed System

To resolve the accuracy, safety, linguistic, and institutional surveillance gaps of traditional approaches, this project proposes **CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Suggestion System for Okra, Tomato, and Eggplant Using DINOv3 and Gemini 3.5 Flash-Lite**. CropLens V2 implements an online Lab-to-Field cloud-hybrid software architecture uniting a Next.js 14 Redwood Botanical frontend and BFF on Vercel (`arn1`), a Cloudflare-tunneled RTX 3070 FastAPI vision inference workstation running TorchScript DINOv3 ViT-B/16, **Google Gemini 3.5 Flash-Lite** multimodal verification and grounded advisory synthesis, and Supabase PostgreSQL 15 (`eu-north-1`) persistence with four core tables and Row Level Security.

### 2.1 Features and Requirements of the Proposed System

#### 2.1.1 Features
1. **Vision Transformer Foliar Classification Across 24 Classes:** High-resolution ($512 \times 512$ RGB) classification across **24 Diagnostic Classes** (21 pathological/pest classes plus 3 healthy controls: 8 Eggplant, 6 Okra, 10 Tomato) powered by DINOv3 ViT-B/16 (`86M` parameters, 2D Axial RoPE, Sub-Center ArcMargin head with `logit_scale = 20.0`), evaluated with 3-view **Foreground Leaf Isolation** (`100%`, `85%`, and `70%` crops).
2. **Mandatory Crop Selection & Crop Mismatch Rejection:** Every scan requires the farmer to choose `Tomato`, `Eggplant`, or `Okra` on the **Foliar Optical HUD**. **Hierarchical Crop Gating** constrains pathology logits to the selected species to prevent cross-crop false positives, while an unmasked species check detects and warns the grower via **Crop Mismatch Rejection** if an off-species leaf is uploaded.
3. **Two-Stage Out-of-Distribution (OOD) Guardrail:** Evaluates cosine similarity against learned class prototypes: inputs below $\tau_{\text{hard}} = 0.25$ are immediately blocked as *Unrecognized Foliage / Recapture Advised*, while borderline scores ($0.25$ to $0.50$) invoke **Verifier-Assisted Borderline OOD Rescue** via Gemini 3.5 Flash-Lite before accepting or rejecting the scan.
4. **Confidence-Gated Hybrid Cloud Cascade:** Diagnoses achieving Top-1 confidence $\ge 0.75$ and Top-1/Top-2 margin $\ge 0.15$ resolve directly on the RTX 3070 node (`local_resolved`). Ambiguous scans escalate via HTTPS to **Gemini 3.5 Flash-Lite** (`cloud_verified` / `cloud_overridden`), reducing cloud inference volume by 87.5% on benchmarked 24-class evaluations while strengthening differential accuracy.
5. **Corpus-Grounded Specimen & Standard IPM Advisories:** Signed-in scans synthesize a tailored **Specimen Advisory** backed by curated citations in `advisories.json` (with automatic fallback to curated **Standard Advisory** entries). Post-generation validation enforces Philippine DA/FPA allowlists, strips dosage numbers, appends PPE & Municipal Agriculturist safety notices, and automatically withholds Step 3 Chemical Controls on Healthy leaves and Low-confidence ($< 0.50$) scans.
6. **Bilingual Agronomic Localization (`EN | FIL`) & Leaf Disease Guide (`/classes`):** Instantaneous switching between English scientific terminology and canonical Filipino/Tagalog vernacular names across scan results, history modals, summary cards, and the filterable 24-class **Diagnostic Class Catalog** (`/classes`).
7. **Botanical Physical Symptom Profile & Zoomable Inspection:** Presents four objective physical traits (*Spot Diameter*, *Chlorotic Halo*, *Sporulation*, *Leaf Texture*, plus absent traits) alongside interactive high-resolution lesion zoom (`Inspect Lesion Details`) and printable PDF **Diagnostic Summary Cards**.
8. **Cloud Scan History & Non-Destructive Archival (`/history`, `/profile`):** Authenticated accounts store leaf imagery and telemetry in Supabase, with personal profile management (`/profile`) and soft archival (`archived_by_user = TRUE`) that hides clutter from personal views without erasing institutional surveillance records.
9. **Multi-Route Campus Admin Console (`/admin/*`):** Role-gated dashboards for QCU administrators spanning Overview KPIs, **Scan Explorer** with non-destructive pathologist ground-truth review (`confirmed`, `disputed`, `unusable_specimen`), 7-day **Outbreak Surveillance** signals (3+ matching confirmed scans across farmers), **User Account Status** governance (`active` vs. `suspended`), **Model Health** probes, CSV exports, and an immutable **Admin Action Log**.

#### 2.1.2 Knowledge Requirements
* **Urban Farmer / Smallholder Cultivator:** Basic smartphone literacy to open a web browser, select one of the three crops (`Tomato`, `Eggplant`, `Okra`), frame a single leaf in bright daylight using the **Foliar Optical HUD**, and read the three-step `EN | FIL` IPM action sheet.
* **Agricultural Coordinator / Plant Pathologist (`admin`):** Agronomic familiarity with Solanaceous and Malvaceous pathology traits, Philippine DA-BPI / FPA pesticide regulations, and reviewing disputed diagnoses in `/admin/scans`.
* **System Engineering & Maintenance Team:** Proficiency in Next.js 14 App Router, TypeScript 5, Prisma ORM 5, Tailwind CSS, Python 3.10+, FastAPI, PyTorch TorchScript JIT, Supabase PostgreSQL RLS, Vercel deployment, and Cloudflare Tunnel administration.

#### 2.1.3 Software Requirements
* **Frontend & BFF Tier:** Next.js `14.2.15` (App Router & BFF routes), React `18.3.1`, TypeScript `5.6.3`, Tailwind CSS `3.4.14`, `@ark-ui/react ^5.40.0`, Lucide Icons, HTML5 Canvas compression (`1024px` max dimension, `< 4 MB` upload cap), Node.js `22.x`.
* **Cloud Web Hosting & Edge Routing:** Vercel Hobby (`arn1` region) hosting SSR routes and API gateways (`/api/scan`, `/api/scans`, `/api/profile`, `/api/admin/*`).
* **AI Inference Server & Tunnel:** Python `3.10+`, FastAPI, Uvicorn ASGI (`127.0.0.1:8000`), exposed securely via encrypted Cloudflare Tunnel (`cloudflared`) using `X-CropLens-Api-Key` header verification.
* **Deep Learning Runtime & Model:** PyTorch `2.x`, TorchScript JIT (`croplens_dinov3_vitb16_512.pt`), torchvision, Pillow (`PIL`), fine-tuned DINOv3 `ViT-B/16` (`86M` parameters, `512x512` RGB, `logit_scale = 20.0`).
* **Multimodal Generative AI Service:** **Google Gemini 3.5 Flash-Lite API** (`GEMINI_API_KEY`) for Confidence-Gated Cascade verification, Borderline OOD Rescue (`0.25–0.50`), and grounded **Specimen Advisory** synthesis with `advisory_validator.py` sanitization.
* **Database, Auth, Storage & ORM:** Supabase PostgreSQL 15 (`eu-north-1`) with Row Level Security (RLS), Supabase Auth (`@supabase/supabase-js`, `@supabase/ssr`), Supabase Storage (`leaf-scans` bucket), Prisma ORM `5.21.1` (pooled runtime + direct migration URLs), and file-backed `advisories.json` agronomic corpus.

#### 2.1.4 Hardware Requirements (Minimum and Recommended)
The hardware specifications required for client field operation, local GPU inference tunneling, and model training are categorized into Minimum and Recommended tiers below:

| Deployment Tier | Component | Minimum Specification | Recommended Specification (Live Production / Lab) |
| :--- | :--- | :--- | :--- |
| **End-User Client** (Farmer / Admin Browser) | Device, Camera & RAM | Any smartphone, tablet, or PC with Chrome/Safari/Edge, `5 MP` camera, `2 GB RAM`, active 3G/4G or Wi-Fi | Smartphone or laptop with `8+ MP` autofocus camera, `4+ GB RAM`, hardware Canvas acceleration, stable 4G/LTE or Wi-Fi |
| **AI Inference Workstation** (`127.0.0.1:8000` + Tunnel) | CPU, GPU, RAM & Storage | 4-core x86_64 CPU, `8 GB RAM`, `50 GB SSD`, 4 GB VRAM CUDA GPU (or multi-core CPU fallback), broadband uplink | **AMD Ryzen 5 5600X** (or Intel 11th Gen i5+), **16 GB DDR4 RAM**, **NVIDIA GeForce RTX 3070 (8 GB VRAM)**, **256+ GB NVMe SSD**, stable Ethernet fiber for `cloudflared` |
| **Model Training & Dev Node** (PyTorch + Export) | CPU, GPU, RAM & Storage | 4-core CPU, `16 GB RAM`, `8 GB VRAM` CUDA GPU (local or cloud VM), `64 GB SSD` | **AMD Ryzen 5 5600X+**, **16–32 GB RAM**, **NVIDIA GeForce RTX 3070 (8 GB VRAM)+**, **128+ GB NVMe SSD** for 45,351-image `512x512` fine-tuning |

### 2.2 Proposed Management Process
The live online operational workflow proceeds sequentially through six integrated stages:

```
+-------------------------------------------------------------------------+
|     STAGE 1: ONLINE WEB ACCESS, AUTHENTICATION & CLIENT COMPRESSION     |
|  - Farmer opens CropLens on Vercel (Next.js 14 Redwood Botanical UI).   |
|  - Client uploads or captures leaf image (up to 10 MB intake); HTML5    |
|    Canvas downscales to <= 1024px edge under a strict 4 MB transfer cap.|
|  - Farmer MUST select crop (Tomato, Eggplant, or Okra) before inference.|
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|     STAGE 2: VERCEL BFF & CLOUDFLARE TUNNEL DISPATCH (/api/scan)        |
|  - Vercel Edge BFF verifies Supabase Auth session (guest or signed-in). |
|  - Dispatches multipart image + crop_context over Cloudflare Tunnel to  |
|    local FastAPI engine (127.0.0.1:8000) signed with X-CropLens-Api-Key.|
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|     STAGE 3: 3-VIEW FOREGROUND LEAF ISOLATION & DINOV3 INFERENCE        |
|  - FastAPI computes 3 center-weighted views (100%, 85%, 70%), resizes   |
|    to 512x512 RGB, normalizes, and runs TorchScript DINOv3 ViT-B/16.    |
|  - Applies logit_scale = 20.0, Hierarchical Crop Gating to selected     |
|    crop, and raw cross-crop check for Crop Mismatch Rejection.          |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|       STAGE 4: TWO-STAGE OUT-OF-DISTRIBUTION (OOD) GUARDRAIL            |
|  - Hard OOD (< 0.25 cosine sim): Immediate Unrecognized Foliage alert.  |
|  - Borderline OOD (0.25..0.50): Triggers Verifier-Assisted Borderline   |
|    OOD Rescue via Gemini 3.5 Flash-Lite to rescue valid field foliage.  |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|   STAGE 5: CONFIDENCE-GATED CASCADE & SANITIZED IPM ADVISORY SYNTHESIS  |
|  - High certainty (Top-1 >= 0.75 & margin >= 0.15): 'local_resolved'.   |
|  - Ambiguous (< 0.75 or margin < 0.15): Escalates to Gemini 3.5 Flash-  |
|    Lite ('cloud_verified' / 'cloud_overridden').                        |
|  - Signed-in scans synthesize grounded Specimen Advisory (or Standard   |
|    Advisory fallback), enforcing FPA allowlists, dosage stripping, and  |
|    chemical suppression on Healthy leaves or Low confidence (< 0.50).   |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|     STAGE 6: SUPABASE PERSISTENCE, SOFT ARCHIVAL & ADMIN GOVERNANCE     |
|  - Image persisted to Supabase Storage ('leaf-scans'); telemetry logged |
|    to public.diagnostic_scans (23 attributes) in PostgreSQL 15.         |
|  - Farmers view EN|FIL cards, print Diagnostic Summary Cards, or Archive|
|    scans; Admins review ground truth and audit 7-day outbreak signals.  |
+-------------------------------------------------------------------------+
```

### 2.3 Database Deployment Architecture

CropLens V2 separates low-latency UI delivery, managed cloud relational persistence, and GPU-accelerated vision inference across three interconnected tiers without storing training corpora on the web host or exposing local GPU ports directly to the public internet:

```
+=======================================================================================================+
|                          CLIENT TIER (Browser — Mobile & Desktop)                                     |
|  - Next.js 14 Redwood Botanical UI (/, /scan, /classes, /history, /profile, /admin/*)                 |
|  - HTML5 Canvas Image Compression (1024px max, < 4 MB) & Mandatory Crop Selection (Tomato/Eggplant/   |
|    Okra) + EN | FIL Localization Toggle + Printable Diagnostic Summary Card PDF Export                |
+=======================================================================================================+
                                     |  HTTPS (TLS 1.3) + Supabase SSR Cookie
                                     v
+=======================================================================================================+
|                  VERCEL HOBBY HOSTING & NEXT.JS BFF TIER (Region: arn1)                               |
|  - Next.js 14 App Router SSR + API Routes (/api/scan, /api/scans, /api/profile, /api/admin/*)         |
|  - Prisma ORM 5.21 Client (PgBouncer pooled connection + Supabase SSR Auth verification)              |
+=======================================================================================================+
               |  Encrypted Cloudflare Tunnel                      |  PostgreSQL SSL (Port 6543 / 5432)
               |  (cloudflared HTTPS + X-CropLens-Api-Key)         |  & Supabase HTTPS Storage/Auth API
               v                                                   v
+================================================+   +==================================================+
|    LOCAL AI INFERENCE NODE (127.0.0.1:8000)    |   |  SUPABASE CLOUD TIER (Region: eu-north-1)        |
|  - FastAPI + Uvicorn (RTX 3070 8 GB CUDA Host) |   |  - Supabase PostgreSQL 15 + Row Level Security   |
|  - TorchScript DINOv3 ViT-B/16 (24 Classes)    |   |    * public.profiles (role & status)             |
|  - 3-View Foreground Leaf Isolation            |   |    * public.diagnostic_scans (23 attrs)          |
|  - Crop Gating & Two-Stage OOD Gate            |   |    * public.admin_scan_reviews (ground truth)    |
|  - Local Static Corpus: advisories.json        |   |    * public.admin_audit_logs (audit trail)       |
|  - FPA Allowlist & Dosage Sanitizer            |   |  - Supabase Auth (auth.users 1:1 -> profiles)    |
+================================================+   |  - Supabase Storage ('leaf-scans' object bucket) |
               |                                     +==================================================+
               |  Borderline OOD (0.25..0.50), Confidence < 0.75 / Margin < 0.15,
               |  or Signed-in Specimen Advisory Synthesis (HTTPS)
               v
+=======================================================================================================+
|                     CLOUD MULTIMODAL VERIFIER TIER (Google Gemini 3.5 Flash-Lite)                     |
|  - Borderline OOD Rescue & Confidence-Gated Differential Verification                                 |
|  - Corpus-Grounded Specimen Advisory Generation -> Validated & Sanitized by Local Advisory Engine     |
+=======================================================================================================+
```

### 2.4 Data Model and Dictionary

#### 2.4.1 Entity Relationship Diagram (ERD)
The live relational data model implemented in `web/prisma/schema.prisma` and `web/supabase/schema.sql` spans four core public application tables linked to Supabase internal identity (`auth.users`) and storage (`storage.buckets` / `storage.objects`) primitives, alongside the file-backed `advisories.json` knowledge base:
1. **`auth.users` to `public.profiles` (1:1):** Synchronized via database trigger so every Supabase Auth account has an authoritative profile record containing `role` (`'urban_farmer' | 'admin'`) and moderation `status` (`'active' | 'suspended'`).
2. **`public.profiles` to `public.diagnostic_scans` (1:0..N, Nullable `ON DELETE SET NULL`):** Each registered user may accumulate any number of persisted scans, while `user_id` is nullable and configured with `ON DELETE SET NULL` so institutional campus disease telemetry survives account deactivation without foreign-key breakage.
3. **`public.diagnostic_scans` to `public.admin_scan_reviews` (1:0..1, Unique FK `ON DELETE CASCADE`):** Every scan can receive at most one non-destructive ground-truth pathology review (`confirmed`, `disputed`, `unusable_specimen`) authored by an administrator (`reviewer_id` referencing `public.profiles.id`, `ON DELETE RESTRICT`).
4. **`public.profiles` to `public.admin_audit_logs` (1:N, `ON DELETE RESTRICT`):** Every administrative governance action (scan review, user role promotion/demotion, user suspension/reactivation) appends an immutable audit record keyed by `actor_id`.
5. **External Asset & Corpus Bindings:** `storage_path` and `image_url` point to objects stored inside the Supabase `leaf-scans` bucket (`storage.objects`), while condition IDs (0–23) resolve clinical descriptions, physical symptom traits, citations, and baseline 3-step IPM protocols from `advisories.json`.

#### 2.4.2 Relational Model
Formally expressed relational schemas, primary keys (`PK`), foreign keys (`FK`), and referential actions:

* **`auth.users`** (<u>id</u>, email, encrypted_password, created_at, ...)
* **`public.profiles`** (<u>id</u>, email, full_name, role, status, created_at, updated_at)
  - *PK/FK:* `id` references `auth.users(id)` `ON DELETE CASCADE`
* **`public.diagnostic_scans`** (<u>id</u>, *user_id*, image_url, storage_path, crop_context, predicted_crop, predicted_condition, vernacular_name, confidence, is_ood, crop_mismatch, detected_crop, top_diagnoses, remediation, verifier_used, verification_status, diagnostic_rationale, specimen_advisory, advisory_source, verifier_dissent, inference_latency_ms, archived_by_user, created_at)
  - *FK:* `user_id` references `public.profiles(id)` `ON DELETE SET NULL`
* **`public.admin_scan_reviews`** (<u>id</u>, *scan_id*, *reviewer_id*, verdict, corrected_crop, corrected_condition, notes, created_at, updated_at)
  - *FK:* `scan_id` (UNIQUE) references `public.diagnostic_scans(id)` `ON DELETE CASCADE`; `reviewer_id` references `public.profiles(id)` `ON DELETE RESTRICT`
* **`public.admin_audit_logs`** (<u>id</u>, *actor_id*, action, target_type, target_id, summary, metadata, created_at)
  - *FK:* `actor_id` references `public.profiles(id)` `ON DELETE RESTRICT`

#### 2.4.3 Data Dictionaries

##### Table 1: `public.profiles`
Stores authenticated user metadata, RBAC role assignments, and governance account status synchronized 1:1 with `auth.users`.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique user identifier matching Auth UUID | UUID | 16 | RFC 4122 UUID | None | Yes | Yes | Yes | Yes (`auth.users`) |
| `email` | Registered account email address | TEXT | Variable | Standard email | None | Yes | Yes | No | No |
| `full_name` | User's display / full name | TEXT | Variable | UTF-8 string | None | No | No | No | No |
| `role` | Role-Based Access Control role | TEXT | Variable | `'urban_farmer'`, `'admin'` | `'urban_farmer'` | Yes | No | No | No |
| `status` | Account moderation status | TEXT | Variable | `'active'`, `'suspended'` | `'active'` | Yes | No | No | No |
| `created_at` | Profile creation timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |
| `updated_at` | Most recent profile update timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |

##### Table 2: `public.diagnostic_scans`
Records every persisted foliar diagnostic scan, crop-gating check, cascade verification audit, grounded advisory payload, latency telemetry, and soft archival state.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique diagnostic scan identifier | UUID | 16 | RFC 4122 UUID | `gen_random_uuid()` | Yes | Yes | Yes | No |
| `user_id` | Performing user ID (preserved if deleted) | UUID | 16 | Nullable UUID | None | No | No | No | Yes (`public.profiles`, `SET NULL`) |
| `image_url` | Public or signed URL of leaf photo | TEXT | Variable | HTTPS URL | None | Yes | No | No | No |
| `storage_path` | Object key inside `leaf-scans` bucket | TEXT | Variable | `{userId}/{uuid}.{ext}` | None | No | No | No | No |
| `crop_context` | User-selected target crop context | TEXT | Variable | `'tomato'`, `'eggplant'`, `'okra'`, `'auto'` | `'auto'` | Yes | No | No | No |
| `predicted_crop` | Diagnosed or gated crop species | TEXT | Variable | `'Tomato'`, `'Eggplant'`, `'Okra'` | None | Yes | No | No | No |
| `predicted_condition` | Primary predicted condition or disease | TEXT | Variable | 24 canonical names | None | Yes | No | No | No |
| `vernacular_name` | Filipino/Tagalog localized name | TEXT | Variable | Tagalog/Taglish string | None | No | No | No | No |
| `confidence` | Calibrated prediction probability score | DOUBLE PRECISION | 8 | Float `[0.0, 1.0]` | None | Yes | No | No | No |
| `is_ood` | Two-stage Out-of-Distribution rejection flag | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `crop_mismatch` | Unmasked species vs. selected crop conflict flag | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `detected_crop` | Unmasked top raw crop detected prior to gating | TEXT | Variable | `'Tomato'`, `'Eggplant'`, `'Okra'` | None | No | No | No | No |
| `top_diagnoses` | Top-k candidate classes and probabilities | JSONB | Variable | JSON array | `'[]'` | Yes | No | No | No |
| `remediation` | Base 3-step IPM protocols & references | JSONB | Variable | Structured JSON object | `'{}'` | Yes | No | No | No |
| `verifier_used` | Whether Gemini cloud cascade executed | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `verification_status` | Final cascade resolution outcome string | TEXT | Variable | `'local_resolved'`, `'cloud_verified'`, etc. | `'local_resolved'` | Yes | No | No | No |
| `diagnostic_rationale` | Explanation from local engine or Gemini verifier | TEXT | Variable | Clinical explanation | None | No | No | No | No |
| `specimen_advisory` | Corpus-grounded sanitized Specimen Advisory | JSONB | Variable | Structured bilingual JSON | None | No | No | No | No |
| `advisory_source` | Advisory provenance badge source | TEXT | Variable | `'specimen_grounded'`, `'standard'`, etc. | None | No | No | No | No |
| `verifier_dissent` | Structured dissent payload when verifier disagrees | JSONB | Variable | JSON diff object | None | No | No | No | No |
| `inference_latency_ms` | Measured end-to-end backend inference duration | INTEGER | 4 | Milliseconds `>= 0` | None | No | No | No | No |
| `archived_by_user` | Non-destructive farmer History archive flag | BOOLEAN | 1 | `TRUE` / `FALSE` | `false` | Yes | No | No | No |
| `created_at` | Scan execution timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |

##### Table 3: `public.admin_scan_reviews`
Stores non-destructive pathologist ground-truth verdicts and optional disease corrections linked 1:1 per reviewed scan.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique review record identifier | UUID | 16 | RFC 4122 UUID | `gen_random_uuid()` | Yes | Yes | Yes | No |
| `scan_id` | Target diagnostic scan being audited | UUID | 16 | RFC 4122 UUID | None | Yes | Yes | No | Yes (`public.diagnostic_scans`, `CASCADE`) |
| `reviewer_id` | Admin user authoring the review | UUID | 16 | RFC 4122 UUID | None | Yes | No | No | Yes (`public.profiles`, `RESTRICT`) |
| `verdict` | Pathology evaluation outcome | TEXT | Variable | `'confirmed'`, `'disputed'`, `'unusable_specimen'` | None | Yes | No | No | No |
| `corrected_crop` | Override crop species when verdict is disputed | TEXT | Variable | `'Tomato'`, `'Eggplant'`, `'Okra'` | None | No | No | No | No |
| `corrected_condition` | Override condition when verdict is disputed | TEXT | Variable | Canonical class label | None | No | No | No | No |
| `notes` | Optional agronomist observation notes | TEXT | Variable | UTF-8 prose | None | No | No | No | No |
| `created_at` | Initial review timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |
| `updated_at` | Last modification timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |

##### Table 4: `public.admin_audit_logs`
Immutable accountability ledger capturing administrative scan reviews, role promotions/demotions, and account status suspensions.

| Attribute Name | Description | Data Type | Size (Bytes) | Format / Domain | Default Value | Mandatory (NN) | Unique (UQ) | Primary Key (PK) | Foreign Key (FK) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | Unique audit event identifier | UUID | 16 | RFC 4122 UUID | `gen_random_uuid()` | Yes | Yes | Yes | No |
| `actor_id` | Admin profile executing the action | UUID | 16 | RFC 4122 UUID | None | Yes | No | No | Yes (`public.profiles`, `RESTRICT`) |
| `action` | Categorized governance action key | TEXT | Variable | `'scan.reviewed'`, `'user.role_changed'`, `'user.suspended'`, `'user.reactivated'` | None | Yes | No | No | No |
| `target_type` | Domain entity class acted upon | TEXT | Variable | `'scan'`, `'user'` | None | Yes | No | No | No |
| `target_id` | Identifier of target scan or user | TEXT | Variable | UUID string | None | Yes | No | No | No |
| `summary` | Human-readable summary of event | TEXT | Variable | Audit description | None | Yes | No | No | No |
| `metadata` | Structured before/after state delta payload | JSONB | Variable | JSON object | `'{}'` | Yes | No | No | No |
| `created_at` | Audit event timestamp | TIMESTAMPTZ | 8 | ISO 8601 UTC | `now()` | Yes | No | No | No |

# 3. Detailed Design

This chapter establishes the management requirements (including verified hardware and software specifications), objectives, scope and limitations, modular process and control rules, and production system configuration of CropLens V2.

### 3.1 Management Requirements

#### Hardware & Software Environment Summary
* **Minimum Hardware Requirements:**
  - *End-User Browser Device:* Smartphone, tablet, or computer equipped with a `5 MP` camera, modern HTML5 Canvas browser, `2 GB RAM`, and active internet access.
  - *Local AI Inference Server:* `4-core` x86_64 processor, `8 GB RAM`, `50 GB SSD`, `4 GB VRAM` CUDA GPU (or CPU fallback), and stable broadband connection for Cloudflare Tunnel (`cloudflared`).
* **Recommended Hardware Requirements (Live Deployment & Training Spec):**
  - *End-User Browser Device:* `8+ MP` autofocus smartphone camera, `4+ GB RAM`, fast 4G/LTE or Wi-Fi connection.
  - *AI Inference & Model Training Workstation:* **AMD Ryzen 5 5600X** (6-core/12-thread), **16 GB DDR4 RAM**, **NVIDIA GeForce RTX 3070 (8 GB VRAM)**, **256+ GB NVMe SSD**.
* **Software Requirements:** Next.js `14.2.15` (App Router), React `18.3.1`, TypeScript `5.6.3`, Tailwind CSS `3.4.14`, `@ark-ui/react ^5.40.0`, Prisma ORM `5.21.1`, Node.js `22.x`, Vercel Hobby Hosting (`arn1`), Python `3.10+` with FastAPI & Uvicorn ASGI, PyTorch `2.x` + TorchScript JIT (`croplens_dinov3_vitb16_512.pt`), Google Gemini `3.5 Flash-Lite` API, Cloudflare Tunnel (`cloudflared`), and Supabase (`eu-north-1` PostgreSQL 15 + Auth + Storage `leaf-scans`).

#### Operational Controls
1. **Unified Development Standards & Testing:** Frontend and BFF code strictly uses TypeScript `5.x` and Next.js 14 App Router contracts with bilingual key verification (`web/scripts/verify-i18n.js`). Backend Python services (`server.py`, `diagnostic_engine.py`, `verifier.py`, `advisory_validator.py`) are covered by a unified `pytest` suite.
2. **Server-to-Server Tunnel Security:** The local RTX 3070 FastAPI engine binds strictly to `127.0.0.1:8000` behind an encrypted Cloudflare Tunnel (`cloudflared`) and validates the shared `FASTAPI_API_KEY` header (`X-CropLens-Api-Key`) on all requests from Vercel BFF routes.
3. **Continuous Health & Acceptance Telemetry:** FastAPI exposes `/api/health` and `/api/metrics`, inspected live on `/admin/model` to monitor DINOv3 TorchScript readiness, CUDA allocation, Gemini verifier availability, loaded class count (`24`), and held-out acceptance gates.
4. **PostgreSQL Row Level Security & Soft Governance:** Database tables enforce strict PostgreSQL RLS using `(SELECT auth.uid())` and a pinned `SECURITY DEFINER` check (`public.is_admin()`). Regular users read/archive only their own non-archived scans (`archived_by_user = FALSE`), while active administrators perform non-destructive ground-truth validation (`public.admin_scan_reviews`), account status moderation, and audit logging (`public.admin_audit_logs`).

### 3.2 Objectives

#### 3.2.1 General Objective
To design, implement, and validate an integrated online Lab-to-Field web platform that combines deep Vision Transformers (DINOv3 ViT-B/16) and multimodal Generative AI (Google Gemini 3.5 Flash-Lite) for accurate foliar disease identification, bilingual IPM guidance, and auditable QCU campus disease surveillance across Okra, Tomato, and Eggplant.

#### 3.2.2 Specific Objectives
1. **Stratified Multi-Crop Dataset Curation:** Curate a leak-free `45,351`-image dataset (`36,285` train / `4,533` validation / `4,533` held-out test) spanning all 24 diagnostic classes across Eggplant (8), Okra (6), and Tomato (10).
2. **High-Resolution Vision Transformer Optimization:** Fine-tune DINOv3 ViT-B/16 (`86M` parameters, `512x512` RGB, 2D Axial RoPE, `logit_scale = 20.0`, 3-view Foreground Leaf Isolation) and verify held-out Acceptance Gates (`>= 95%` Top-1 Accuracy, `>= 90%` Macro F1, `>= 80%` Per-Class Recall Floor).
3. **Crop Gating & Two-Stage OOD Guardrails:** Enforce Mandatory Crop Selection, Hierarchical Crop Gating, Crop Mismatch Rejection, Hard OOD rejection ($< 0.25$), and Verifier-Assisted Borderline OOD Rescue ($0.25\text{–}0.50$).
4. **Grounded & Sanitized Bilingual IPM Advisories:** Deliver `EN | FIL` Three-Step IPM advisories backed by `advisories.json` references, corpus-grounded Gemini 3.5 Flash-Lite Specimen Advisories, FPA active-ingredient allowlists, dosage stripping, and automatic chemical suppression on Healthy or Low-confidence ($< 0.50$) scans.
5. **Cloud Governance & Validation Reporting:** Support personal scan history archival (`/history`), profile controls (`/profile`), the filterable 24-class catalog (`/classes`), and full administrative review/surveillance workspaces (`/admin/*`).

### 3.3 Scope and Limitations

#### 3.3.1 Scope
* **Target Vegetable Species:** Covers **Eggplant** (*Solanum melongena*, 8 classes), **Okra** (*Abelmoschus esculentus*, 6 classes), and **Tomato** (*Solanum lycopersicum*, 10 classes) — **24 Diagnostic Classes** (21 pathological/pest classes plus 3 healthy leaf controls).
* **Foliar Tissue Boundary:** Analyzes symptomatic and healthy leaf blades and petioles captured close-up under natural daylight.
* **Three-Step IPM & Bilingual Support:** Outputs Cultural & Sanitation, Organic & Biological, and FPA-cautioned Chemical Controls (Last Resort) in both English (`EN`) and Filipino/Tagalog (`FIL`).
* **Online Lab-to-Field Delivery:** Accessible from mobile smartphones and desktop browsers via Vercel hosting with persistent Supabase History, PDF Summary Card export, and role-gated Admin monitoring.

#### 3.3.2 Limitations
* **Online Connectivity Requirement:** End-to-end diagnostics require internet connectivity for the Vercel BFF, Cloudflare-tunneled FastAPI GPU server, Supabase Auth/Storage/PostgreSQL, and Gemini 3.5 Flash-Lite verifier (though static `advisories.json` still provides deterministic Standard Advisories if Gemini advisory generation times out).
* **Pre-Symptomatic & Non-Foliar Boundaries:** Pathogens can only be detected after visible leaf symptoms manifest; fruit rot, root galling, and subterranean stem necrosis lie outside scope.
* **Single-Leaf Framing & Lighting Sensitivity:** Severe blur, extreme glare, or wide multi-plant canopy shots reduce confidence or trigger OOD recapture prompts.
* **Safety Chemical Suppression:** Step 3 chemical controls are intentionally withheld on Healthy leaves, Low-confidence ($< 0.50$) predictions, or diseases lacking an FPA-registered synthetic match on the curated allowlist, and dosage figures are automatically stripped.

### 3.4 Process and Control

#### Module 1: Foliar Image Acquisition, Mandatory Crop Selection, and Compression
* **CONTROL:** Accepts JPEG, PNG, and WebP uploads up to `10 MB` intake; HTML5 Canvas downscales max dimension to `1024px` under a `4 MB` transfer cap. Users MUST choose `Tomato`, `Eggplant`, or `Okra` before inference executes (`Auto-Detect` is disabled to enforce species priors).
* **PROCESS:**
  1. User stages an image on `/` or `/scan` and aligns/reviews it in the **Foliar Optical HUD**.
  2. Browser canvas compresses the image to `<= 1024px` / `< 4 MB`.
  3. Clicking a crop pill dispatches `POST /api/scan` with `file` and `crop_context` to the Vercel BFF.

#### Module 2: Foreground Leaf Isolation, DINOv3 Inference, Crop Gating, and Two-Stage OOD Guardrail
* **CONTROL:** Runs `croplens_dinov3_vitb16_512.pt` in `torch.inference_mode()` using `logit_scale = 20.0`. Applies **3-view Foreground Leaf Isolation** (`100%`, `85%`, `70%` center-weighted crops) and evaluates both Hard OOD ($< 0.25$) and Borderline OOD ($0.25\text{–}0.50$).
* **PROCESS:**
  1. Image bytes decode into RGB via Pillow and generate three center-focused views resized to `512x512` normalized with ImageNet mean/std.
  2. DINOv3 extracts L2-normalized embeddings and computes cosine similarities across all 24 class prototypes.
  3. **Hierarchical Crop Gating** restricts predictions to the user-selected species while checking raw unmasked logits for **Crop Mismatch Rejection**.
  4. If max similarity $< 0.25$, immediately return OOD rejection; if $0.25 \le S_{\max} < 0.50$, invoke **Gemini 3.5 Flash-Lite** for **Verifier-Assisted Borderline OOD Rescue**.

#### Module 3: Confidence-Gated Cascade and Grounded IPM Advisory Sanitization
* **CONTROL:** Cascade triggers if Top-1 confidence $< 0.75$ or Top-1/Top-2 margin $< 0.15$. Timeout guards enforce `10.0s` verifier / `15.0s` advisory limits with deterministic fallback (`local_timeout_fallback`). `advisory_validator.py` strips dosage strings, enforces curated FPA allowlists, and suppresses Step 3 Chemical Controls when Healthy or Low confidence ($< 0.50$).
* **PROCESS:**
  1. Uncertain predictions escalate to Gemini 3.5 Flash-Lite (`cloud_verified` / `cloud_overridden`, logging any `verifier_dissent`).
  2. Signed-in sessions generate a corpus-grounded **Specimen Advisory** cited against `advisories.json` (guests receive **Standard Advisory**).
  3. Curated bilingual payload returns English + Filipino clinical text, 4-row Botanical Symptom Profile, and 3-step IPM list.

#### Module 4: Cloud Persistence, Soft Archival, and Campus Admin Governance
* **CONTROL:** Enforces Supabase Auth session validation and Prisma PostgreSQL constraints (`ON DELETE SET NULL` on `diagnostic_scans.user_id`, `ON DELETE CASCADE` on `admin_scan_reviews.scan_id`, `ON DELETE RESTRICT` on actor/reviewer audit trails).
* **PROCESS:**
  1. Authenticated `/api/scan` uploads the leaf photo to Supabase `leaf-scans` and inserts a 23-attribute telemetry row into `public.diagnostic_scans`.
  2. Farmers review `/history`, generate printable PDF **Diagnostic Summary Cards**, or archive (`archived_by_user = true`) scans non-destructively.
  3. Administrators inspect `/admin/*` overview metrics, submit pathologist reviews in `public.admin_scan_reviews`, manage user roles/statuses, and log immutable events in `public.admin_audit_logs`.

### 3.5 System Configuration

#### Production Network & Cloud Topology Endpoints
| Component | Host / Deployment Target | Protocol / Auth | Role in Live Architecture |
| :--- | :--- | :--- | :--- |
| **Next.js 14 Web & BFF** | Vercel Hobby (`arn1`) | HTTPS + Supabase SSR Cookies | Serves UI routes (`/`, `/scan`, `/classes`, `/history`, `/profile`, `/admin/*`) and BFF handlers |
| **Cloudflare Tunnel** | Encrypted HTTPS Tunnel (`cloudflared`) | TLS 1.3 + `X-CropLens-Api-Key` | Bridges Vercel BFF to the local RTX 3070 inference workstation without exposing open firewall ports |
| **FastAPI Inference Engine** | `127.0.0.1:8000` (RTX 3070 Host) | HTTP/ASGI (Internal) | Executes TorchScript DINOv3 (`croplens_dinov3_vitb16_512.pt`), 3-view isolation, and sanitization |
| **Supabase Cloud Platform** | `eu-north-1` (`pooler.supabase.com`) | PostgreSQL SSL + RLS | Houses Auth, Storage (`leaf-scans`), and 4 PostgreSQL tables via pooled (`6543`) & direct (`5432`) URLs |
| **Google Cloud AI API** | `generativelanguage.googleapis.com` | HTTPS + `GEMINI_API_KEY` | Runs **Gemini 3.5 Flash-Lite** for Cascade Verification, Borderline OOD Rescue, and Specimen Advisories |

#### Runtime Environment Parameters (Keys Redacted)
```bash
# Vercel / Next.js BFF Configuration
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT_REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="[REDACTED_ANON_KEY]"
SUPABASE_SERVICE_ROLE_KEY="[REDACTED_SERVICE_ROLE_KEY]"
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-eu-north-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-eu-north-1.pooler.supabase.com:5432/postgres"
FASTAPI_URL="https://[CLOUDFLARE_TUNNEL_HOSTNAME]"
FASTAPI_API_KEY="[REDACTED_SHARED_SECRET]"

# Local RTX 3070 FastAPI Inference Node
DEVICE="cuda"
MODEL_PATH="croplens_dinov3_vitb16_512.pt"
OOD_HARD_THRESHOLD=0.25
OOD_BORDERLINE_THRESHOLD=0.50
CASCADE_CONFIDENCE_THRESHOLD=0.75
CASCADE_MARGIN_THRESHOLD=0.15
GEMINI_API_KEY="[REDACTED_GEMINI_KEY]"
```

# 4. Prototype

The CropLens V2 user interface is engineered as a responsive, online Redwood Botanical web platform built with Next.js 14 App Router, Tailwind CSS, and Ark UI primitives. Designed for both bright-daylight smartphone scouting at QCU urban farms and high-density administrative review on desktop displays, the application spans ten primary functional screens:

### Screen 1: Homepage and Check a Leaf Intake Interface (`/`)
* **Visual Structure & Components:** The top navigation pill renders links for **Home**, **History**, **Classes**, **Sign In / Profile**, and **SCAN** (plus **Admin** when signed in with `role = 'admin'`). The hero banner introduces QCU Urban Agriculture Leaf Diagnostics paired with the 3-step pipeline summary (*Capture the Leaf*, *Instant AI Diagnosis across 24 conditions*, and *Targeted IPM Solutions*). On the right, the **Check a Leaf** card displays supported crop badges (*Tomato*, *Eggplant*, *Okra*), a drag-and-drop file intake zone (JPEG, PNG, WebP up to 10 MB), the *Select Leaf Photo* button, optical framing pills (*1 Leaf*, *Bright Daylight*, *Fill the Frame*), and three quick-test sample leaf vouchers (`No photo? Test with a sample leaf`).
* **User Interaction Flow:** Visitors can either drop/select a local leaf image—which stages cleanly into `/scan` with client-side Canvas downscaling (`<= 1024px`, `< 4 MB`)—or click any sample leaf voucher to demonstrate an instant diagnosis across Tomato, Eggplant, or Okra.

### Screen 2: Authentication and Urban Farmer Registration (`/auth/login`, `/auth/register`)
* **Visual Structure & Components:** Powered by Supabase Auth (GoTrue), the **Sign In to CropLens** view features validated email/password inputs, a password visibility toggle, and password-recovery links. The **Register Farmer Account** view collects full name, email address, and confirmed password, clearly informing registrants that new accounts receive *Urban Farmer* privileges for saving cloud scan histories and monitoring historical treatments.
* **User Interaction Flow:** Farmers sign in or register directly inside `/auth/*`. Guest users remain able to perform immediate leaf diagnoses on `/scan` without logging in, whereas signed-in sessions unlock cloud scan persistence (`/history`), grounded **Specimen Advisories**, and role-gated workspaces.

### Screen 3: Leaf Scanner — Mandatory Crop Selection & Foliar Optical HUD (`/scan`)
* **Visual Structure & Components:** Once an image is staged or uploaded on `/scan`, the **Select Crop** card enforces **Mandatory Crop Selection** across three mutually exclusive options: **Tomato**, **Eggplant**, and **Okra** (no automatic species bypass). Directly beneath sits the dark-slate **Foliar Optical HUD** containing an elliptical dashed framing guide and *Align leaf blade within target zone* target reticle over the specimen preview.
* **User Interaction Flow:** After confirming crop lighting and centering inside the HUD, the grower taps *Tomato*, *Eggplant*, or *Okra* to initiate **3-view Foreground Leaf Isolation** (`100%`, `85%`, `70%`) and **Hierarchical Crop Gating** via `/api/scan`.

### Screen 4: Diagnostic Outcome, Botanical Symptom Profile & Three-Step IPM Actions (`/scan` Results)
* **Visual Structure & Components:** Valid diagnoses render a structured split view:
  - *Left Panel:* **Field Foliar Specimen** card showing the crop badge, captured leaf specimen, and an interactive *Inspect Lesion Details* zoom button.
  - *Right Dark Hero Card:* **Primary Diagnosis** banner displaying crop tag, advisory provenance pill (**Specimen Advisory** for signed-in grounded synthesis or **Standard Advisory** fallback), `EN | FIL` toggle button, condition name (*e.g., Leaf Mold*), Latin pathogen binomial (*Passalora fulva*), Tagalog subtitle, clinical overview, academic source badges (*Cornell*, *Penn State*, *DA-BPI*), and calibrated confidence tier badge (*High Confidence 100.0%*).
  - *Botanical Physical Symptom Profile:* Four-row trait breakdown covering **Spot Diameter**, **Chlorotic Halo**, **Sporulation**, and **Leaf Texture** alongside explicitly absent traits (*Not present: Concentric Rings*).
  - *Suggested IPM Actions:* Three-step progression arranged cleanly into **Step 1: Cultural & Sanitation Practice**, **Step 2: Organic & Biological Options**, and **Step 3: Chemical Controls (Last Resort)** with mandatory FPA Registration & PPE Safety Cautions (and automatic chemical suppression on Healthy foliage or Low confidence `< 0.50`).
* **User Interaction Flow:** Growers verify visual symptoms against the curated reference traits, switch freely between English (`EN`) and Filipino/Tagalog (`FIL`), expand academic citations, or inspect/export printable field records.

### Screen 5: Diagnostic Summary Card & Zoomable Lesion Inspection Modals
* **Visual Structure & Components:** Clicking *Diagnostic Summary Card* opens an official Quezon City University **CUAI Field Diagnostic Summary & Action Plan** modal displaying scan UUID, timestamp, crop species, primary diagnosis, specimen thumbnail, calibrated confidence meter, FPA safety disclaimer, an inline `EN | FIL` toggle, and *Print / Save PDF Summary*. Clicking *Inspect Lesion Details* opens a pan-and-zoom optical viewer.
* **User Interaction Flow:** Farmers export a clean PDF summary sheet for extension consultation or inspect small pycnidia/stippling spots at magnified resolution.

### Screen 6: Two-Stage Out-of-Distribution & Crop Mismatch Rejection Alerts
* **Visual Structure & Components:** When cosine similarity falls below $\tau_{\text{hard}} = 0.25$ (or fails **Verifier-Assisted Borderline OOD Rescue** across $0.25\text{–}0.50$), CropLens suppresses disease classification and displays the **Unrecognized Foliage / Recapture Advised** modal reporting confidence score, exclusion explanation, and a 4-item **Recapture Quality Checklist** (*Single leaf blade centered*, *Excludes fruits/stems/soil*, *Natural daylight*, *15–30 cm sharp focus*) alongside *Dismiss & Review* and *Retake Photo*. If an unmasked prediction conflicts with the chosen species while still foliar, a non-destructive **Crop Mismatch Rejection** notice advises switching crop tabs.
* **User Interaction Flow:** Non-plant captures (such as household objects, blur, or wrong crops) are blocked safely from generating misleading treatment advice.

### Screen 7: Diagnostic Class Catalog — Leaf Disease & Pest Guide (`/classes`)
* **Visual Structure & Components:** The public **Leaf Disease & Pest Guide** displays all **24 Plant Conditions** across Tomato (10), Eggplant (8), and Okra (6) with an `EN | FIL` toggle, Crop tabs, Etiology filter chips (*24 All Categories*, *12 Fungal*, *7 Viral & Pests*, *2 Bacterial*, *3 Healthy Leaves*), live keyword/Tagalog search, and high-resolution photographic cards linking to each condition's full symptom profile and 3-step IPM guide.
* **User Interaction Flow:** Farmers and students browse reference leaf symptoms offline-from-field or pre-scan to visually compare suspect leaves before running AI diagnostics.

### Screen 8: Cloud Scan History & Non-Destructive Archival (`/history`)
* **Visual Structure & Components:** Authenticated farmers view their active cloud scans (`archived_by_user = false`) arranged chronologically with a crop filter bar (*All Crops*, *Tomato*, *Eggplant*, *Okra*), `EN | FIL` translation toggle, summary scan count, per-card *Details* zoom modal (supporting *Zoom 2x* inspection and calibrated confidence bars), and a non-destructive *Archive* control.
* **User Interaction Flow:** Growers track past field leaf checks across time or open any archived card's modal; archiving hides old items from `/history` while preserving institutional campus records in PostgreSQL.

### Screen 9: User Profile Management (`/profile`)
* **Visual Structure & Components:** Displays the user's account banner, RBAC role badge (*Admin* or *Urban Farmer*), governance status badge (*Active*), editable *Display Name* field, read-only *Email Address* / *Account Role* / *Account Status* / *Member Since* metadata, password update form, a **Personal Scan Summary** panel showing active saved scans and crop breakdowns, and an institutional notice explaining why self-service account deletion is disabled to protect campus surveillance provenance.
* **User Interaction Flow:** Users update display names or rotate passwords cleanly, with Admin users shown an *Open Admin Console* shortcut.

### Screen 10: Multi-Route Campus Admin Console (`/admin/*`)
* **Visual Structure & Components:** Role-gated strictly to active accounts with `role = 'admin'` via dedicated sub-routes sharing a workspace sidebar:
  - `/admin` (*Overview*): **Active Outbreak Signal (Last 7 Days)** alert banner (triggered when 3+ confirmed non-healthy scans affect the same pathology), KPI cards (*Total Campus Scans*, *Cloud Verifier Escalations %*, *Outbreak Signals*, *Median Inference Speed ms*), *Campus Governance* summary, *Cascade Resolution* breakdown (`local_resolved`, `cloud_verified`, `cloud_overridden`, `crop_mismatch`, `ood`), and *Export Telemetry CSV*.
  - `/admin/scans` (*Scan Explorer*): Searchable, filterable campus scan table with Ground-Truth Pathology Review drawer (`Confirmed`, `Disputed` + corrected crop/condition, `Unusable Specimen`) stored in `public.admin_scan_reviews`, plus *Export Reviewed Ground-Truth CSV*.
  - `/admin/surveillance`, `/admin/users`, `/admin/model`, `/admin/audit`: Deep-dive 7-day outbreak tables, account role/status moderation (`active`/`suspended`), live `/api/health` RTX 3070 & 4,533-sample Acceptance Gate monitors, and immutable `public.admin_audit_logs` inspection.
* **User Interaction Flow:** Campus coordinators monitor emerging disease outbreaks, audit real-world model agreement against pathologist reviews, and govern campus accounts non-destructively.

# 5. Test Cases and Test Results

This chapter presents empirical held-out benchmark evaluations (`reports/metrics.json`), complete 24-class dataset distributions (`manifest.csv` & `advisories.json`), black-box live UI/API test results, and SQL verification reports across the four-table PostgreSQL database.

### 5.1 Machine Learning Model Benchmark Results

#### Overall Held-Out Evaluation Metrics (4,533 Specimens Across 24 Classes)
The fine-tuned TorchScript Vision Transformer (`croplens_dinov3_vitb16_512.pt`, DINOv3 ViT-B/16 with `86M` parameters, `512x512` input, and `logit_scale = 20.0`) was evaluated on the strictly held-out test split of **4,533 clean foliar specimens** (`manifest.csv` 80/10/10 split derived from **45,351 curated images** across all **24 Diagnostic Classes** — 21 pathology/pest classes and 3 healthy crop controls). Every production Acceptance Gate passed:

| Production Acceptance Gate | Measured Value | Target SLA / Gate | Evaluation Status |
| :--- | :--- | :--- | :--- |
| **Top-1 Overall Accuracy** | **99.21%** | $\ge 95.00\%$ | **PASS (EXCEEDED)** |
| **Macro-Averaged F1-Score** | **98.51%** | $\ge 90.00\%$ | **PASS (EXCEEDED)** |
| **Per-Class Recall Floor** | **88.57%** (Eggplant Flea Beetles) | $\ge 80.00\%$ | **PASS (EXCEEDED)** |
| **Confidence-Gated Cloud Savings** | **87.50%** (Cascade Suite) | $\ge 80.00\%$ Avoided | **PASS (OPTIMIZED)** |
| **Live Production Latency** (RTX 3070 + Tunnel) | **513 ms** median (`285–371 ms` local DINOv3) | Sub-second local tier | **PASS (OPERATIONAL)** |

#### Per-Crop Performance Breakdown
Evaluated on the exact 4,533 held-out test specimens in `reports/metrics.json`:

| Crop Species | Botanical Binomial | Test Samples | Top-1 Accuracy (%) | Macro F1-Score (%) | Verified Class Highlights (`reports/metrics.json`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Okra** (6 Classes) | *Abelmoschus esculentus* | **148** | **100.00%** | **100.00%** | All 6 Okra classes achieved **100.00% F1** on the held-out test split. |
| **Tomato** (10 Classes) | *Solanum lycopersicum* | **4,177** | **99.31%** | **99.27%** | Spider Mites (100.00% F1), Target Spot (99.86% F1), Yellow Leaf Curl Virus (99.81% F1), Healthy (99.38% F1). |
| **Eggplant** (8 Classes) | *Solanum melongena* | **208** | **96.63%** | **96.44%** | Fresh Eggplant Leaf & Leaf Wilt (100.00% F1); Flea Beetles 93.94% F1 (`88.57%` recall floor); Cercospora 92.31% F1. |
| **Total / Aggregate** | **24 Diagnostic Classes** | **4,533** | **99.21%** | **98.51%** | **All 3 Acceptance Gates Passed** |

#### Tri-Modal Cascade Evaluation & Live Production Telemetry
On the 24-class tri-modal cascade suite (`benchmark_cascade.py` with gate thresholds confidence $< 0.75$ or top-2 decision margin $< 0.15$), the Confidence-Gated Hybrid Cascade avoided **87.5% of cloud verification calls** compared to a cloud-only baseline while retaining **100.0% top-1 accuracy** across the 24-class benchmark probe. Under live Vercel-to-Cloudflare-Tunnel production requests captured in the Campus Admin Console (`/admin`), median end-to-end HTTP inference latency measured **513 ms** across timed scans (with pure local RTX 3070 DINOv3 resolutions completing in **285–371 ms**, and escalations to Google Gemini 3.5 Flash-Lite reflected in a p95 tail of **10.43 s**).

#### 24-Class Taxonomic Catalog & Dataset Breakdown
All 24 canonical class titles, vernacular strings (`advisories.json`), and stratified train/val/test counts (`manifest.csv`, totaling **45,351 images**: `36,285` train / `4,533` val / `4,533` test):

| ID | Crop | Condition Name | Filipino / Tagalog Vernacular (`advisories.json`) | Dataset Split (`Total: Tr / Va / Te`) | Test F1 (%) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 0 | Eggplant | Aphids | Aphids sa Talong (Kuto sa Halaman) | 224 (`180 / 22 / 22`) | 93.62% |
| 1 | Eggplant | Cercospora Leaf Spot | Cercospora Leaf Spot sa Talong (Batik sa Dahon) | 133 (`107 / 13 / 13`) | 92.31% |
| 2 | Eggplant | Flea Beetles | Flea Beetles sa Talong (Butas-butas na Dahon) | 353 (`283 / 35 / 35`) | 93.94% |
| 3 | Eggplant | Fresh Eggplant Leaf | Healthy na Dahon ng Talong | 256 (`204 / 26 / 26`) | 100.00% |
| 4 | Eggplant | Leaf Wilt | Bacterial Wilt sa Talong (Pagkalanta ng Dahon) | 85 (`69 / 8 / 8`) | 100.00% |
| 5 | Eggplant | Phytophthora Blight | Phytophthora Blight sa Talong | 423 (`339 / 42 / 42`) | 97.67% |
| 6 | Eggplant | Powdery Mildew | Powdery Mildew sa Talong (Puting Amag) | 213 (`171 / 21 / 21`) | 95.24% |
| 7 | Eggplant | Tobacco Mosaic Virus | Tobacco Mosaic Virus sa Talong (TMV) | 406 (`324 / 41 / 41`) | 98.77% |
| 8 | Okra | Alternaria Leaf Spot | Alternaria Leaf Spot sa Okra | 321 (`257 / 32 / 32`) | 100.00% |
| 9 | Okra | Cercospora Leaf Spot | Cercospora Leaf Spot sa Okra (Itim na Patse) | 212 (`170 / 21 / 21`) | 100.00% |
| 10 | Okra | Downy Mildew | Downy Mildew sa Okra (Amag sa Ilalim ng Dahon) | 214 (`172 / 21 / 21`) | 100.00% |
| 11 | Okra | Healthy | Healthy na Dahon ng Okra | 313 (`251 / 31 / 31`) | 100.00% |
| 12 | Okra | Leaf Curl Virus | Leaf Curl Virus sa Okra (Kulot na Dahon) | 213 (`171 / 21 / 21`) | 100.00% |
| 13 | Okra | Phyllosticta Leaf Spot | Phyllosticta Leaf Spot sa Okra | 222 (`178 / 22 / 22`) | 100.00% |
| 14 | Tomato | Bacterial Spot | Bacterial Spot sa Kamatis | 4,355 (`3,483 / 436 / 436`) | 98.16% |
| 15 | Tomato | Early Blight | Early Blight sa Kamatis | 3,478 (`2,782 / 348 / 348`) | 98.72% |
| 16 | Tomato | Healthy | Healthy na Dahon ng Kamatis | 4,053 (`3,243 / 405 / 405`) | 99.38% |
| 17 | Tomato | Late Blight | Late Blight sa Kamatis | 4,323 (`3,459 / 432 / 432`) | 99.42% |
| 18 | Tomato | Leaf Mold | Leaf Mold sa Kamatis (Amag sa Dahon) | 3,389 (`2,711 / 339 / 339`) | 99.11% |
| 19 | Tomato | Mosaic Virus | Tomato Mosaic Virus sa Kamatis (ToMV) | 2,655 (`2,123 / 266 / 266`) | 99.44% |
| 20 | Tomato | Septoria Leaf Spot | Septoria Leaf Spot sa Kamatis | 4,091 (`3,273 / 409 / 409`) | 98.77% |
| 21 | Tomato | Spider Mites | Spider Mites sa Kamatis | 3,854 (`3,084 / 385 / 385`) | 100.00% |
| 22 | Tomato | Target Spot | Target Spot sa Kamatis | 3,688 (`2,950 / 369 / 369`) | 99.86% |
| 23 | Tomato | Yellow Leaf Curl Virus | Yellow Leaf Curl Virus sa Kamatis (TYLCV / Kulot) | 7,877 (`6,301 / 788 / 788`) | 99.81% |

### 5.2 System & API Black-Box Test Cases

Ten end-to-end black-box functional and security test cases executed against the integrated Next.js + FastAPI + Supabase + Gemini 3.5 Flash-Lite stack:

| Test Case ID | Test Module & Feature | Input & Preconditions | Execution Steps | Expected & Verified System Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | **Hard Out-of-Distribution (OOD) Guardrail** | Realistic chair photograph uploaded to `/scan`; crop `Tomato` selected. | POST multipart upload through `/api/scan`. | Cosine similarity $< 0.25$ (reported **14.6%** confidence); diagnosis suppressed and **Unrecognized Foliage / Recapture Advised** modal displayed. | **PASSED** |
| **TC-02** | **Healthy Leaf & Chemical Suppression** | Unblemished Eggplant specimen (`class-03`); crop `Eggplant` selected. | Run inference & inspect Step 3 IPM card. | Predicted **Fresh Eggplant Leaf (Healthy)** at **100.0% High Confidence**; Step 3 withheld (*No chemical needed — keep routine monitoring*). | **PASSED** |
| **TC-03** | **Bilingual Localization Toggle (`EN` / `FIL`)** | Okra Downy Mildew diagnosis rendered on `/scan`. | Toggle top-right result language button to `FIL`. | UI instantaneously switches clinical summary, symptoms table (*Pisikal na Sintomas sa Dahon*), confidence label, and IPM steps to Tagalog/Taglish. | **PASSED** |
| **TC-04** | **Okra Downy Mildew & FPA Allowlist Gate** | Okra Downy Mildew specimen (`class-10`); `EN` mode active. | Run scan as signed-in user; inspect Step 3 chemical panel. | Predicted **Downy Mildew** (**100.0%**); Step 3 explicitly notes zero FPA synthetic fungicide applies on allowlist and prioritizes drainage/sanitation. | **PASSED** |
| **TC-05** | **Tomato Leaf Mold & Summary Card** | Tomato Leaf Mold specimen (`class-18`); crop `Tomato` selected. | Run scan & open **Diagnostic Summary Card** modal. | Predicted **Leaf Mold** (*Passalora fulva*, **100.0% High Confidence**); Step 1–3 IPM + 4 citations + QCU printable Summary Card verified. | **PASSED** |
| **TC-06** | **Mandatory Crop Gating & Mismatch Check** | Leaf uploaded on `/scan` without clicking crop button; or Eggplant leaf under `Tomato`. | Verify analyze blocked until crop chosen; submit mismatched crop. | Analysis stays gated behind *Select Crop*; mismatched submission raises **Crop Mismatch Rejection** flag (`crop_mismatch = true`). | **PASSED** |
| **TC-07** | **Borderline OOD Rescue & Cascade** | Field image scoring in $0.25\text{–}0.50$ OOD or $< 0.75$ confidence band. | Dispatch via `/api/scan` to FastAPI cascade. | FastAPI escalates to **Gemini 3.5 Flash-Lite** (`verifier_used = true`), recording rationale and `cloud_verified` / `cloud_overridden`. | **PASSED** |
| **TC-08** | **Advisory Dosage Stripping Sanitizer** | Specimen advisory containing synthetic dosage string (`mL/L`, `g/L`). | Pass generated text through `advisory_validator.py`. | Validator strips specific concentration/dosage numerals and appends label consultation & FPA PPE warnings cleanly. | **PASSED** |
| **TC-09** | **Non-Destructive Archival & Profile Rules** | Farmer clicks *Archive* on `/history` or opens `/profile`. | Trigger `PATCH` archive and verify DB row + `/profile`. | Sets `archived_by_user = true` (removed from farmer History while preserved in Admin Scan Explorer); self-delete disabled. | **PASSED** |
| **TC-10** | **Admin Console Ground-Truth Review & Audit** | Admin signed in visits `/admin/scans` and `/admin/model`. | Submit `confirmed` review and check `/api/health` + audit log. | Persists row in `public.admin_scan_reviews`, logs `scan.reviewed` in `public.admin_audit_logs`, and confirms `24` CUDA classes online. | **PASSED** |

### 5.3 Database Verification Queries & Reports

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
