<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: done -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-08-field-optical-augmentation-and-full-capacity-training -->
<!-- DSH-CREATED: 2026-11-11T02:34:00.000Z -->
# 08: Field-Optical Foliar-Safe Augmentation & Full-Capacity Training Defaults

**What to build:** A Maintainer retraining the local DINOv3 model on the Ground Truth Manifest gets a backbone that is robust to hand-held phone optics (15–35 cm distance, slight shake blur) and that sees every minority Okra and Eggplant training image, so minority conditions no longer sit at `0%` recall.

- **Foliar-Safe Augmentation** additions, strictly preserving ΔHue = 0.0:
  - Random scale-crop framing (`65%–100%` of image dimensions) before resizing to 512×512.
  - Mild optical defocus blur (Gaussian, radius `0.5–1.2`, probability `0.25`).
  - Existing D₄ dihedral symmetries, ±15% brightness/contrast, and 16×16–32×32 botanical cutout are kept.
- **Full-capacity defaults** aligned with ADR-0012: `warmup_epochs = 2`, `finetune_epochs = 8`, `max_train_samples = 1500` per class with square-root frequency sampling, and full validation/test split evaluation (no 100-sample cap).

This ticket changes code and defaults only; the actual GPU retrain is ticket 09. See Foliar-Safe Augmentation in `GLOSSARY.md`; ADR-0027.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] A pytest asserts augmented outputs are 512×512 and that mean hue of a deterministic test image is unchanged (ΔHue = 0.0) across many seeded augmentation draws.
- [x] A pytest asserts scale-crop and blur are applied (e.g., seeded draws produce framings within 65–100% and blur at roughly the configured rate).
- [x] Training CLI/function defaults are `2` warmup, `8` fine-tune epochs, `1500` max train samples per class; val/test loaders use the full split.
- [x] A smoke run on a tiny manifest subset completes one warmup and one fine-tune step without error.

## Comments
- **Merged by:** @merger
- **Merge Commit:** 6e60343cecfc641b4939bdbe349edbaadb5cb93e
- **Verification:** Verified pytest `tests/test_train.py` (10 passed) including foliar-safe ΔHue=0 invariance, scale-crop and blur checks, full capacity training defaults, and smoke step.

