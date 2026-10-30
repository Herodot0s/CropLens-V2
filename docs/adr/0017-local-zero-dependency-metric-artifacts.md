# Local Zero-Dependency Metric Artifacts

External cloud-hosted machine learning tracking platforms introduce internet dependencies, credential management, and failure points in isolated environments. We decided to log all training progress and evaluation results strictly to local standard artifacts: a structured `metrics.json` recording accuracy, Macro F1, and per-class recall gates, alongside a normalized `confusion_matrix.png`. This keeps evaluation self-contained, auditable, and easily parsed by automated verification scripts.
