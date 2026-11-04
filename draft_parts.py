# Helper module to store text parts
part1 = """# QUEZON CITY UNIVERSITY COLLEGE OF COMPUTER STUDIES
## IPT102 - Integrative Programming And Technologies 2

---

# CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Advisory System for Okra, Tomato, and Eggplant Using DinoV3 / DinoV2 and Gemini 2.5 Flash

**Project Members:**
- Sabinorio, Lhar Eric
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
    - [2.1.4 Hardware Requirements](#214-hardware-requirements)
  - [2.2 Proposed Management Process](#22-proposed-management-process)
  - [2.3 Database Deployment Architecture](#23-database-deployment-architecture)
  - [2.4 Data Model and Dictionary](#24-data-model-and-dictionary)
    - [2.4.1 Entity Relationship Diagram (ERD)](#241-entity-relationship-diagram-erd)
    - [2.4.2 Relational Model](#242-relational-model)
    - [2.4.3 Data Dictionaries](#243-data-dictionaries)
- [3. Detailed Design](#3-detailed-design)
  - [3.1 Management Requirements](#31-management-requirements)
  - [3.2 Objectives](#32-objectives)
    - [3.2.1 General Objective](#321-general-objective)
    - [3.2.2 Specific Objectives](#322-specific-objectives)
  - [3.3 Scope and Limitations](#33-scope-and-limitations)
  - [3.4 Process and Control](#34-process-and-control)
  - [3.5 System Configuration](#35-system-configuration)
- [4. Prototype](#4-prototype)
- [5. Test Cases and Test Results](#5-test-cases-and-test-results)
  - [5.1 Machine Learning Model Benchmark Results](#51-machine-learning-model-benchmark-results)
  - [5.2 System & API Black-Box Test Cases](#52-system--api-black-box-test-cases)
  - [5.3 Database Verification Queries & Reports](#53-database-verification-queries--reports)

---

# Overview

### System Name
**CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Advisory System for Okra, Tomato, and Eggplant Using Computer Vision and Generative AI**

### Purpose
The primary purpose of CropLens V2 is to design, implement, and deploy an accessible, resilient, mobile-first, and offline-capable diagnostic web platform that addresses the acute challenge of foliar crop diseases among smallholder vegetable farmers and urban campus growers in the Philippines. By coupling state-of-the-art vision transformer models (DINOv3 / DINOv2 ViT-B/16) with advanced multimodal generative artificial intelligence (Google Gemini 2.5 Flash), the system delivers rapid, high-accuracy foliar disease identification directly from leaf photographs. Furthermore, CropLens bridges the critical gap between disease identification and practical field intervention by providing actionable, multi-tiered Integrated Pest Management (IPM) advisories—categorized into Cultural, Organic, and Chemical countermeasures—fully translated into the Filipino (Tagalog) vernacular. Through its client-side Progressive Web Application (PWA) architecture, CropLens guarantees reliable diagnostic capability even in rural agricultural environments characterized by intermittent or nonexistent cellular network connectivity.

### Key Features
* **Automated Foliar Pathology Identification:** Provides instant, fine-grained classification of foliar diseases, arthropod pest damage, and healthy vegetative states across Okra (*Abelmoschus esculentus*), Tomato (*Solanum lycopersicum*), and Eggplant (*Solanum melongena*) across 21 pathological conditions and 3 healthy controls (24 total diagnostic classes).
* **Out-of-Distribution (OOD) Hyperspherical Guardrail:** Enforces an automated cosine similarity anomaly gate (threshold $\tau = 0.50$) that detects and rejects non-crop leaves, random background objects, soil, hands, and invalid imagery, completely withholding false positive diagnoses.
* **Three-Tiered IPM Remediation Framework:** Generates structured, pragmatic agronomic interventions organized into three distinct tiers:
  1. *Cultural Management:* Crop rotation, field sanitation, infected canopy pruning, plant spacing, and drip irrigation adjustments.
  2. *Organic Preparations:* Botanical infusions (neem oil, chili-garlic extract, baking soda sprays) and biological control agents.
  3. *Chemical Countermeasures:* Department of Agriculture (DA) and Fertilizer and Pesticide Authority (FPA) registered active ingredients with strict pre-harvest intervals (PHI) and safety notices.
* **Bilingual Diagnostic and Vernacular Output:** Features dual-language presentation that pairs canonical scientific and English pathology terminology with accessible Filipino/Tagalog vernacular disease names (e.g., *Bakteryal na Batik*, *Halamanong Kuto*, *Luksong Hanip*, *Maagang Salot*) to maximize rural comprehension.
* **Confidence-Gated Hybrid Cloud Cascade:** Deploys a two-stage inference cascade where edge vision models resolve high-confidence scans locally in under 25 milliseconds, while scans exhibiting low confidence (< 0.75) or ambiguous lesion margins are routed to Google Gemini 2.5 Flash for multimodal differential diagnosis, avoiding 91.7% of external API costs.
* **Offline-First Progressive Web App (PWA):** Features full Service Worker caching and an IndexedDB-backed `PendingDiagnoses` queue, allowing field growers in low-connectivity zones to capture leaf images, inspect cached advisories, and automatically synchronize completed scans once network access is restored.
* **Diagnostic History & Plant Recovery Tracking:** Maintains a persistent chronological scan timeline enabling urban farmers, students, and extension officers to track pathology progression, evaluate treatment efficacy, and log plant recovery over time.
* **Administrative Campus Disease Surveillance Dashboard:** Grants campus administrators and agricultural extension personnel real-time aggregate telemetry, displaying crop-specific disease prevalence rates, geographic hotspot distributions, and user diagnostic activity logs.

### Target Users
* **Smallholder Vegetable Farmers:** Grassroots agricultural producers operating family-owned plots who require immediate, accurate, and low-cost foliar pathology identification in the field without enduring days of delay awaiting visiting agronomists.
* **Urban Gardeners and Campus Growers:** Faculty, staff, and students participating in urban agricultural initiatives at Quezon City University (QCU) and community garden plots requiring practical guidance on bio-rational and organic pest control.
* **Agricultural Extension Workers & Municipal Technicians:** Field personnel from Local Government Units (LGUs) and the Department of Agriculture - Bureau of Plant Industry (DA-BPI) who utilize CropLens as a reliable decision-support tool during rural community farm evaluations.
* **Academic & Plant Pathology Researchers:** Agricultural researchers, computing scientists, and students investigating deep visual transformer representations, metric learning, and automated agronomic advisory systems.

### Impact
* **Mitigating Catastrophic Harvest Losses:** Enables timely, early-stage detection of devastating blights, bacterial wilts, and vector-transmitted viruses before systemic field-wide devastation occurs, preserving 30% to 80% of potential harvest yields.
* **Curbing Agrochemical Overuse and To
