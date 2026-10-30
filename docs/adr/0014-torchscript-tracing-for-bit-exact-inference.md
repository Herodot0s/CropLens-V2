# TorchScript Tracing for Bit-Exact Inference

DINOv3 utilizes 2D Axial RoPE positional embeddings that frequently encounter operator translation errors and numerical divergence when exported to standard ONNX runtimes. We decided to trace and serialize the fine-tuned model directly into an optimized TorchScript graph (`croplens_dinov3_vitb16_512.pt`) for server-side execution. This guarantees bit-exact numerical parity against training predictions, eliminates runtime dependency on model source definitions, and supports native FP16/BF16 CUDA acceleration.
