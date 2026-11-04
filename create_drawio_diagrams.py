"""
create_drawio_diagrams.py
CropLens V2 - Master DrawIO Architecture Diagram Generator
Delegates to scripts/generate_drawio_diagrams.py to produce:
1. croplens_physical_erd.drawio (Physical ERD using Crow's Foot Notation)
2. croplens_erd.drawio (Primary ERD - Physical Crow's Foot Notation)
3. croplens_relational_model.drawio (Relational Model / Database Schema)
4. croplens_db_deployment_architecture.drawio (Database Deployment Architecture)
5. croplens_architecture_diagrams.drawio (Consolidated Multi-Page Workbook)
"""

import os
import sys

# Ensure UTF-8 output on Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Add scripts directory to path
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "scripts"))

from generate_drawio_diagrams import main as run_generator

if __name__ == "__main__":
    run_generator()
