"""
Table Engine for CropLens V2 Technical Documentation
Provides markdown table parsing and precision column width distribution.
Total printable width = 6.5 inches (9360 dxa) on standard 8.5x11 Letter page with 1.0 inch margins.
"""

from pathlib import Path

ACADEMIC_DIR = Path(__file__).resolve().parent
ROOT_DIR = ACADEMIC_DIR.parent.parent


def parse_markdown_table(lines):
    """Parse markdown table lines into header list and list of row lists."""
    if len(lines) < 2:
        return None, []
    header = [c.strip() for c in lines[0].split('|')[1:-1]]
    data_rows = []
    for line in lines[2:]:
        cols = [c.strip() for c in line.split('|')[1:-1]]
        if cols and any(c for c in cols):
            data_rows.append(cols)
    return header, data_rows

def get_table_col_widths(header_cols):
    """Determine smart, precision column widths based on table header."""
    first_col = header_cols[0].lower() if header_cols else ""
    num_cols = len(header_cols)
    
    # Data Dictionaries (10 columns): Attribute Name | Description | Data Type | Size | Format | Default | NN | UQ | PK | FK
    if "attribute" in first_col and num_cols == 10:
        return [1.1, 1.5, 0.65, 0.4, 0.9, 0.65, 0.35, 0.3, 0.3, 0.35]
    
    # Server Endpoints (5 columns): Component | Host / IP | Port | Protocol | Purpose
    if "component" in first_col and num_cols == 5:
        return [1.2, 1.3, 0.7, 0.9, 2.4]
    
    # Overall ML Benchmark (4 columns): Metric | Value | Target | Status
    if "performance metric" in first_col and num_cols == 4:
        return [2.2, 1.2, 1.5, 1.6]
        
    # Per-Crop Benchmark (6 columns): Crop | Binomial | Samples | Acc | F1 | Delta
    if "crop species" in first_col and num_cols == 6:
        return [1.0, 1.3, 1.0, 1.1, 1.1, 1.0]
    elif "crop species" in first_col and num_cols == 5:
        return [1.0, 1.4, 1.1, 1.5, 1.5]
        
    # Tri-Modal Benchmark (6 columns): Metric | Local | Cloud | Hybrid | Gain | Status
    if "evaluation metric" in first_col and num_cols == 6:
        return [1.5, 1.0, 1.0, 1.2, 1.0, 0.8]
    elif "evaluation metric" in first_col and num_cols == 5:
        return [1.5, 1.2, 1.2, 1.4, 1.2]
        
    # Test Cases (7 columns): ID | Module | Inputs | Steps | Expected | Actual | Status
    if "test case" in first_col and num_cols == 7:
        return [0.65, 1.1, 1.1, 1.2, 1.2, 0.75, 0.5]
        
    # Report 1 (5 columns): Crop Type | Total Scans | Percentage Share | Farmers | Confidence
    if "crop type" in first_col and num_cols == 5:
        return [1.2, 1.1, 1.2, 1.5, 1.5]
        
    # Report 2 (6 columns): Crop | Pathology | Vernacular | Count | Prevalence | Confidence
    if first_col == "crop" and num_cols == 6 and "pathology condition" in header_cols[1].lower():
        return [0.9, 1.3, 1.4, 1.0, 1.0, 0.9]
        
    # Report 3 (5 columns): Confidence Tier | Total | Proportion | Avg Confidence | Verifier Invocations
    if "confidence" in first_col and num_cols == 5:
        return [1.8, 1.1, 1.0, 1.3, 1.3]
        
    # Report 4 (5 columns): Submission Channel | Volume | Share | Avg Confidence | SLA
    if "submission" in first_col and num_cols == 5:
        return [1.6, 1.1, 1.1, 1.4, 1.3]
    elif "submission" in first_col and num_cols == 4:
        return [1.8, 1.3, 1.4, 2.0]
        
    # Report 5 (6 columns): Verification Mode | Diagnoses | Proportion | Gemini Invocations | Latency | Agreement
    if "verification" in first_col and num_cols == 6:
        return [1.4, 1.0, 1.0, 1.0, 1.1, 1.0]
    elif "verification" in first_col and num_cols == 5:
        return [1.8, 1.1, 1.1, 1.2, 1.3]
        
    # Report 6 (5 columns): Etiological Category | Diagnosis Count | Share | Distinct | Primary
    if "etiological" in first_col and num_cols == 5:
        return [1.6, 1.1, 1.1, 1.2, 1.5]
        
    # Report 7 (5 columns): Guardrail State | Uploads | Proportion | Mean Metric | Action
    if "guardrail" in first_col and num_cols == 5:
        return [1.8, 1.1, 1.0, 1.2, 1.4]
        
    # Report 8 (6 columns): Month | Total | Tomato | Eggplant | Okra | Avg Confidence
    if "month" in first_col and num_cols == 6:
        return [1.1, 1.0, 1.0, 1.0, 1.0, 1.4]
        
    # Report 9 (5 columns): Account Role | Users | Associated Scans | Mean Scans | Share
    if "account role" in first_col and num_cols == 5:
        return [1.4, 1.1, 1.4, 1.3, 1.3]
    elif "account role" in first_col and num_cols == 4:
        return [1.5, 1.3, 1.7, 2.0]
        
    # Report 10 (6 columns): Crop | Pathological Diagnoses | Cultural | Organic | Chemical | Delivery Rate
    if first_col == "crop" and num_cols == 6 and "pathological" in header_cols[1].lower():
        return [1.0, 1.1, 1.1, 1.1, 1.1, 1.1]
        
    # Default equal split
    return [6.5 / num_cols] * num_cols

print("Table parser and width engine updated successfully.")
