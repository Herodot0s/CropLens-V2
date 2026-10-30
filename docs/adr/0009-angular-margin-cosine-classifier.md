# Angular Margin Cosine Classifier

Unconstrained linear classification heads suffer from weight norm drift under imbalanced data distributions and fail to enforce clear boundaries between visually adjacent leaf spot diseases. We decided to implement an ArcMargin Cosine Classifier head ($s=16.0, m=0.30$) that normalizes embeddings and weight vectors onto a unit hypersphere and penalizes the ground-truth angular distance during training. This forces tight intra-class clustering and maximizes inter-class angular separation across confusable foliar spot conditions.
