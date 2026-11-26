<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Aligned Revision V2 Safe Visual Embedding and End-to-End Document Verification -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: ipt2-aligned-revision-v2-alignment/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: ipt2-alignment-ticket-06 -->
<!-- DSH-CREATED: 2026-11-26T03:32:00.000Z -->

# 06: Aligned Revision V2 Safe Visual Embedding & End-to-End Document Verification

**Parent:** [spec.md](../spec.md)

**What to build:** Replace all outdated, broken, duplicated, blank, caption-contradicting, and PII-exposing UI screenshots inside **Aligned Revision V2** with Ticket `04`'s verified capture bundle while preserving every existing architecture/ERD/Relational diagram untouched, and perform a complete post-edit verification pass:
- Swap in all five side-by-side Desktop + Mobile (`390×844`) composite screenshots across Section 4 (`4.1` Home, `4.3` Scan Intake, `4.4` Diagnosis Results, `4.5` Saved History, `4.9` `Diagnostic Class Catalog`) and their matching Appendix B slots using aspect-ratio-safe image replacement (preventing cropping or distortion).
- Swap in the refreshed single-view captures for History Inspection modal (`4.6`), de-duplicated full-context diagnosis views (Body Figs 8 & 15), Tier-2 `Cloud Diagnostic Verifier` chair `Out-of-Distribution Rejection` proof (Body Fig 11), `100.0%` chemical withholding proof (Body Fig 12), unobstructed `EN | FIL` + localized specimen preview (Body Fig 13), active `FIL` diagnosis (Body Fig 14), loaded `/admin/model`, and PII-free `/admin/scans`, updating matching Appendix B slots 1:1.
- Embed the promoted Colab L4 confusion matrix graphic into Section 5.1 and its matching 1:1 slot in Appendix B.
- Verify strictly that the existing embedded architecture, Physical ERD, and Relational Model diagram graphics remain completely untouched in both Body and Appendix B.
- Export all document pages as PNGs and run automated Google Docs readback checks (`toc`, `structure`, `list-images`, `word-count`) to confirm clean typography, intact cover layout, zero duplicate mismatched images, zero PII, and 100% alignment between visuals, captions, prose, and the live CropLens V2 system.

**Blocked by:** `04: Refreshed Desktop, Mobile Composite, and Guardrail Screenshot Suite`, `05: Aligned Revision V2 Surgical Prose Alignment, Plain-Language De-Jargon Pass & Heading/Appendix Numbering`

**Status:** ready-for-agent

- [ ] All five Desktop + Mobile (`390×844`) composites and every refreshed single-view UI/guardrail/admin screenshot replace their Body and Appendix B slots cleanly without cropping or aspect-ratio distortion
- [ ] Existing architecture, Physical ERD, and Relational Model diagram images remain completely untouched (confirmed unchanged in post-edit image audit)
- [ ] Promoted Colab L4 confusion matrix appears cleanly in Section 5.1 and its matching 1:1 Appendix B slot
- [ ] Automated image and structural readback confirms zero duplicate mismatched screenshots, zero blank panels, and zero student personal Gmail PII
- [ ] Full page-by-page PNG visual review confirms intact cover page, consistent styling, valid clickable TOC/numbering, and 100% prose-to-visual alignment across **Aligned Revision V2**
