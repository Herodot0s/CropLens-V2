# Multi-Metric Acceptance Gating for Field Reliability

Overall top-1 accuracy can mask catastrophic failure on low-frequency agricultural diseases in imbalanced datasets. We decided to mandate a multi-metric acceptance gate: Macro F1 $\ge 90\%$, Top-1 Accuracy $\ge 95\%$, and an individual per-class recall floor of $\ge 80\%$ across all 24 classes on held-out test data. This guarantees that rare but lethal crop diseases are not traded away for marginal gains on common classes.
