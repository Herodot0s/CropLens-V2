# Input Resolution 512×512 with 2D RoPE Interpolation

Foliar diagnostic markers such as Septoria pycnidia and spider mite stippling are compressed into negligible tokens at 224×224 resolution. We decided to standardize on 512×512 input resolution (1,024 patch tokens) using DINOv3 2D Axial RoPE positional interpolation during fine-tuning and inference. This fully leverages the 8GB VRAM ceiling of the NVIDIA RTX 3070 while providing the spatial granularity required for fine-grained lesion discrimination.
