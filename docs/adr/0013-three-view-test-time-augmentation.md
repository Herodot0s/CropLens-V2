# Three-View Test-Time Augmentation

Single-shot model evaluations on hand-held smartphone imagery are susceptible to leaf orientation, tilt, and lighting bias. We decided to integrate a 3-view Test-Time Augmentation (TTA) pipeline—combining original resize, horizontal flip, and mild scale-zoom—and average normalized cosine embeddings before final classification. This delivers a consistent +1.0% to +2.5% boost in Macro F1 and stabilizes field confidence scores for minimal computational overhead (~45ms on GPU).
