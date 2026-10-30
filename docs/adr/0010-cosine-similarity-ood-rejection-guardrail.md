# Out-of-Distribution Rejection via Cosine Similarity Floor

Closed-set softmax classifiers produce overconfident diagnostic misclassifications when presented with non-crop imagery, weeds, or background noise. We decided to implement an Out-of-Distribution rejection guardrail that inspects the maximum normalized cosine similarity from the classifier head against a calibrated threshold ($\tau_{\text{reject}} = 0.50$). Predictions falling below this threshold withhold disease assignment and prompt the user to recapture a clear target crop leaf photo.
