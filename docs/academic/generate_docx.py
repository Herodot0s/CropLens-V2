"""
CropLens V2 - Full Document Compiler
Compiles croplens_academic_doc_draft.md into CropLens_IPT2_Technical_Documentation.docx
Adheres strictly to the Academic Agronomy Palette and QCU / IPT102 specifications.
"""

import os
import re
import sys
from pathlib import Path

ACADEMIC_DIR = Path(__file__).resolve().parent
ROOT_DIR = ACADEMIC_DIR.parent.parent

if str(ACADEMIC_DIR) not in sys.path:
    sys.path.insert(0, str(ACADEMIC_DIR))
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn

from generate_docx_helpers import (
    COLOR_FOREST_TEAL, COLOR_LEAF_GREEN, COLOR_SOFT_SAGE, COLOR_CHARCOAL,
    COLOR_MUTED_GRAY, COLOR_DARK_SLATE, COLOR_WHITE,
    HEX_FOREST_TEAL, HEX_LEAF_GREEN, HEX_SOFT_SAGE, HEX_ALT_ROW,
    HEX_CODE_BG, HEX_BORDER_GRAY, HEX_CALLOUT_BG,
    set_cell_background, set_cell_margins, make_row_header, prevent_row_split,
    set_table_borders, add_formatted_runs, add_code_block, add_callout_card,
    add_table_custom
)
from table_engine import parse_markdown_table, get_table_col_widths
from generate_docx_core import configure_document_styles, add_cover_page, add_table_of_contents

def compile_document():
    print("Initializing CropLens technical documentation document...")
    doc = docx.Document()
    configure_document_styles(doc)
    
    print("Adding Cover Page...")
    add_cover_page(doc)
    
    print("Adding Table of Contents...")
    add_table_of_contents(doc)
    
    print("Reading croplens_academic_doc_draft.md...")
    draft_path = ACADEMIC_DIR / "croplens_academic_doc_draft.md"
    with open(draft_path, "r", encoding="utf-8") as f:
        full_text = f.read()
        
    # Start parsing from '# Overview'
    idx_overview = full_text.find("# Overview")
    if idx_overview == -1:
        print("ERROR: '# Overview' not found in draft!")
        return
        
    body_text = full_text[idx_overview:]
    lines = body_text.splitlines()
    print(f"Total lines to parse in body: {len(lines)}")
    
    i = 0
    current_h1 = ""
    current_h2 = ""
    current_h3 = ""
    current_h4 = ""
    
    erd_card_added = False
    relational_card_added = False
    deployment_card_added = False
    confusion_matrix_added = False
    
    while i < len(lines):
        line = lines[i]
        sline = line.strip()
        
        # 1. Blank Line
        if not sline:
            i += 1
            continue
            
        # 2. Horizontal Divider
        if sline == "---":
            i += 1
            continue
            
        # 3. Code Block (``` ... ```)
        if sline.startswith("```"):
            lang = sline[3:].strip()
            code_lines = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1 # skip closing ```
            
            code_content = "\n".join(code_lines)
            add_code_block(doc, code_content, lang=lang if lang else "ARCHITECTURE DIAGRAM")
            continue
            
        # 4. Markdown Table or ASCII Box (starts and ends with |)
        if sline.startswith("|") and sline.endswith("|"):
            tbl_lines = []
            while i < len(lines) and lines[i].strip().startswith("|") and lines[i].strip().endswith("|"):
                tbl_lines.append(lines[i].strip())
                i += 1
                
            # Check if it's a real markdown data table
            is_real_table = False
            if len(tbl_lines) >= 2:
                sep = tbl_lines[1].replace("|", "").replace(":", "").replace("-", "").replace(" ", "")
                if sep == "":
                    is_real_table = True
                    
            if is_real_table:
                header, rows = parse_markdown_table(tbl_lines)
                if header and rows:
                    widths = get_table_col_widths(header)
                    add_table_custom(doc, header, rows, col_widths=widths)
            else:
                # ASCII Art block inside pipes
                ascii_text = "\n".join(tbl_lines)
                add_code_block(doc, ascii_text, lang="SYSTEM ARCHITECTURE FLOW")
            continue
            
        # 5. Headings (# to #####)
        if sline.startswith("#"):
            level = len(sline) - len(sline.lstrip("#"))
            title = sline.lstrip("#").strip()
            
            p = doc.add_paragraph()
            p.paragraph_format.keep_with_next = True
            
            if level == 1:
                current_h1 = title
                p.paragraph_format.space_before = Pt(16)
                p.paragraph_format.space_after = Pt(6)
                r = p.add_run(title)
                r.font.name = "Segoe UI"
                r.font.size = Pt(16)
                r.font.bold = True
                r.font.color.rgb = COLOR_FOREST_TEAL
                
            elif level == 2:
                current_h2 = title
                p.paragraph_format.space_before = Pt(12)
                p.paragraph_format.space_after = Pt(4)
                r = p.add_run(title)
                r.font.name = "Segoe UI"
                r.font.size = Pt(13)
                r.font.bold = True
                r.font.color.rgb = COLOR_LEAF_GREEN
                
            elif level == 3:
                current_h3 = title
                p.paragraph_format.space_before = Pt(10)
                p.paragraph_format.space_after = Pt(3)
                r = p.add_run(title)
                r.font.name = "Segoe UI"
                r.font.size = Pt(11.5)
                r.font.bold = True
                r.font.color.rgb = COLOR_LEAF_GREEN
                
                # Check for Database Deployment Architecture
                if "2.3 Database Deployment Architecture" in title and not deployment_card_added:
                    add_callout_card(
                        doc,
                        title="DrawIO Diagram: Multi-Tier Database Deployment Architecture",
                        subtitle="File Reference: croplens_db_deployment_architecture.drawio | Page 3 of croplens_architecture_diagrams.drawio",
                        bullets=[
                            "**Artifact Specifications:** 34.1 KB XML | 20 Structural Nodes, 10 Associative Edges | 4 Distributed Tiers",
                            "**Tier 1 (Client Edge):** Next.js 14 Progressive Web App (PWA) with Service Worker CacheStorage and IndexedDB (`croplens_db.PendingDiagnoses`) for offline rural resilience.",
                            "**Tier 2 (Edge Gateway & BFF):** Nginx reverse proxy with SSL termination + Next.js App Router server (Node.js 20) with Prisma ORM 5.x connection pooling.",
                            "**Tier 3 (Inference Server):** FastAPI ASGI engine running PyTorch TorchScript ViT-B/16 (512x512, 2D RoPE, < 25 ms P95 latency, 699.6 MB VRAM) with Sub-Center ArcMargin and Cosine Anomaly Gate (tau=0.50).",
                            "**Tier 4 (Cloud Verifier & Database):** Supabase PostgreSQL 15 via PgBouncer (Port 6543) + S3 Storage Bucket + Google Gemini 2.5 Flash Cloud Verifier Cascade (< 0.75 confidence escalation, 91.7% cost avoided).",
                            "**DrawIO Validation:** Verified with xml.etree.ElementTree; fully compliant with standard Draw.io / diagrams.net schema."
                        ]
                    )
                    deployment_card_added = True
                    
            elif level == 4:
                current_h4 = title
                p.paragraph_format.space_before = Pt(8)
                p.paragraph_format.space_after = Pt(2)
                r = p.add_run(title)
                r.font.name = "Segoe UI"
                r.font.size = Pt(10.5)
                r.font.bold = True
                r.font.color.rgb = COLOR_FOREST_TEAL
                
                # Check for ERD
                if "2.4.1 Entity Relationship Diagram" in title and not erd_card_added:
                    add_callout_card(
                        doc,
                        title="DrawIO Diagram: Conceptual & Logical Entity Relationship Diagram (ERD)",
                        subtitle="File Reference: croplens_erd.drawio | Page 1 of croplens_architecture_diagrams.drawio",
                        bullets=[
                            "**Artifact Specifications:** 24.6 KB XML | 16 Structural Nodes, 8 Associative Edges | Dual Subsystem Architecture",
                            "**Subsystem 1 (Foliar Taxonomy & Remediation):** CROPS (1:M) -> FOLIAR_CONDITIONS (1:1) -> REMEDIATION_ADVISORIES",
                            "**Subsystem 2 (User Profiles & Field Telemetry):** PROFILES (1:M) -> DIAGNOSTIC_SCANS (N:1 with FOLIAR_CONDITIONS)",
                            "**Agronomic Domain Scope:** 24 discrete classes (21 foliar pathology conditions + 3 healthy controls) across Okra, Tomato, and Eggplant",
                            "**DrawIO Validation:** Verified with xml.etree.ElementTree; native support for diagrams.net and Draw.io visual inspection."
                        ]
                    )
                    erd_card_added = True
                    
                # Check for Relational Model
                if "2.4.2 Relational Model" in title and not relational_card_added:
                    add_callout_card(
                        doc,
                        title="DrawIO Diagram: Physical Relational Schema & Storage Model",
                        subtitle="File Reference: croplens_relational_model.drawio | Page 2 of croplens_architecture_diagrams.drawio",
                        bullets=[
                            "**Artifact Specifications:** 38.4 KB XML | 12 Table Nodes, 6 Foreign Key Edges | Complete PostgreSQL 15 Physical Schema",
                            "**Core Schema Entities:** auth.users (Supabase GoTrue), public.profiles, public.diagnostic_scans, storage.objects ('scan-images'), public.crops, public.foliar_conditions, public.remediation_advisories",
                            "**Security & Row Level Security (RLS):** Evaluation uses `(SELECT auth.uid())` per query; `SECURITY DEFINER public.is_admin()` function with pinned search path; foreign keys enforce ON DELETE RESTRICT on taxonomy and ON DELETE CASCADE on user scans",
                            "**High-Performance Indexing:** B-Tree composite indexes on `diagnostic_scans(user_id, created_at DESC)` and `(predicted_crop, predicted_condition)`"
                        ]
                    )
                    add_callout_card(
                        doc,
                        title="Master Engineering Workbook: Multi-Page DrawIO Architecture",
                        subtitle="File Reference: croplens_architecture_diagrams.drawio (Consolidated Engineering Workbook)",
                        bullets=[
                            "**Workbook Characteristics:** 96.7 KB XML | 48 Diagram Nodes, 24 Connecting Edges, 78 Total Canvas Cells",
                            "**Multi-Page Tab Structure:** Tab 1: ERD | Tab 2: Relational Model | Tab 3: Database Deployment Architecture",
                            "**DrawIO Integration:** All 3 diagrams consolidated into a single multi-page workbook in the project root."
                        ],
                        badge="CONSOLIDATED MULTI-PAGE WORKBOOK"
                    )
                    relational_card_added = True
                    
            elif level == 5:
                p.paragraph_format.space_before = Pt(6)
                p.paragraph_format.space_after = Pt(2)
                r = p.add_run(title)
                r.font.name = "Segoe UI"
                r.font.size = Pt(10)
                r.font.bold = True
                r.font.color.rgb = COLOR_LEAF_GREEN
                
            i += 1
            continue
            
        # 6. Bullet Point (* or -)
        if sline.startswith("* ") or sline.startswith("- "):
            bullet_text = sline[2:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            p.paragraph_format.space_before = Pt(1.5)
            p.paragraph_format.space_after = Pt(1.5)
            
            r_bullet = p.add_run("• ")
            r_bullet.font.name = "Segoe UI"
            r_bullet.font.size = Pt(10)
            r_bullet.font.bold = True
            r_bullet.font.color.rgb = COLOR_LEAF_GREEN
            
            add_formatted_runs(p, bullet_text, base_font="Segoe UI", base_size=Pt(10), base_color=COLOR_CHARCOAL)
            i += 1
            continue
            
        # 7. Numbered List Item (1. , 2. , etc.)
        num_match = re.match(r"^(\d+\.)\s+(.*)", sline)
        if num_match:
            num_prefix = num_match.group(1)
            item_text = num_match.group(2)
            
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            
            r_num = p.add_run(f"{num_prefix} ")
            r_num.font.name = "Segoe UI"
            r_num.font.size = Pt(10)
            r_num.font.bold = True
            r_num.font.color.rgb = COLOR_FOREST_TEAL
            
            add_formatted_runs(p, item_text, base_font="Segoe UI", base_size=Pt(10), base_color=COLOR_CHARCOAL)
            i += 1
            continue
            
        # 8. Regular Body Paragraph
        p_lines = [sline]
        i += 1
        while (i < len(lines) and lines[i].strip() and 
               not lines[i].strip().startswith("#") and 
               not lines[i].strip().startswith("```") and 
               not (lines[i].strip().startswith("|") and lines[i].strip().endswith("|")) and 
               not lines[i].strip().startswith("* ") and 
               not lines[i].strip().startswith("- ") and 
               not re.match(r"^\d+\.\s+", lines[i].strip()) and 
               lines[i].strip() != "---"):
            p_lines.append(lines[i].strip())
            i += 1
            
        para_text = " ".join(p_lines)
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.15
        add_formatted_runs(p, para_text, base_font="Segoe UI", base_size=Pt(10.5), base_color=COLOR_CHARCOAL)
        
        # Check if we should insert Confusion Matrix image
        if "Confusion Matrix & Disambiguation Analysis" in current_h4 and not confusion_matrix_added:
            cm_path = ROOT_DIR / "reports" / "confusion_matrix.png"
            if not cm_path.exists():
                cm_path = ACADEMIC_DIR / "confusion_matrix.png"
            if cm_path.exists():
                p_img = doc.add_paragraph()
                p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_img.paragraph_format.space_before = Pt(8)
                p_img.paragraph_format.space_after = Pt(2)
                run_img = p_img.add_run()
                run_img.add_picture(str(cm_path), width=Inches(5.5))
                
                p_cap = doc.add_paragraph()
                p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_cap.paragraph_format.space_before = Pt(2)
                p_cap.paragraph_format.space_after = Pt(8)
                r_cap = p_cap.add_run(
                    "Figure 5.1: Normalized Confusion Matrix of CropLens DINOv3 ViT-B/16 across 24 Foliar Diagnostic Classes on the Held-Out Test Set (N = 6,461 specimens)."
                )
                r_cap.font.name = "Segoe UI"
                r_cap.font.size = Pt(8.5)
                r_cap.font.italic = True
                r_cap.font.color.rgb = COLOR_MUTED_GRAY
                confusion_matrix_added = True

    output_filename = ACADEMIC_DIR / "CropLens_IPT2_Technical_Documentation.docx"
    print(f"Saving compiled document to {output_filename}...")
    doc.save(output_filename)
    print(f"Successfully generated {output_filename}!")

if __name__ == "__main__":
    compile_document()
