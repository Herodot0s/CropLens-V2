text = """# QUEZON CITY UNIVERSITY COLLEGE OF COMPUTER STUDIES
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
"""
