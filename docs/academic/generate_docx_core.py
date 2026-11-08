"""
CropLens V2 - Full Academic Technical Documentation Generator
Compiles comprehensive technical documentation into CropLens_IPT2_Technical_Documentation.docx
Adheres strictly to the Academic Agronomy Palette:
  - Deep Forest Teal #1B4D3E
  - Leaf Green #2D6A4F
  - Soft Sage #E8F0EC
  - Charcoal Body #2B2D42
  - Light Sage Alternate #F4F7F5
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

def configure_document_styles(doc):
    """Set standard margins and typography styles for the document."""
    # Margins: 1 inch on all sides
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        
        # Configure Header and Footer
        section.different_first_page_header_footer = True
        
        # Normal Header (Pages 2+)
        p_h = section.header.paragraphs[0]
        p_h.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p_h.paragraph_format.space_after = Pt(4)
        r_h = p_h.add_run("CropLens V2 — IPT102 Technical Documentation & System Specifications")
        r_h.font.name = "Segoe UI"
        r_h.font.size = Pt(8.5)
        r_h.font.color.rgb = COLOR_MUTED_GRAY
        
        # Normal Footer (Pages 2+)
        p_f = section.footer.paragraphs[0]
        p_f.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p_f.paragraph_format.space_before = Pt(4)
        
        r_fl = p_f.add_run("Quezon City University — College of Computer Studies     |     Page ")
        r_fl.font.name = "Segoe UI"
        r_fl.font.size = Pt(8.5)
        r_fl.font.color.rgb = COLOR_MUTED_GRAY
        
        fld = parse_xml(r'<w:fldSimple %s w:instr="PAGE"/>' % nsdecls('w'))
        p_f._p.append(fld)

def add_cover_page(doc):
    """Generate the official academic cover page matching QCU and IPT102 requirements."""
    # Top University Header
    p_uni = doc.add_paragraph()
    p_uni.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_uni.paragraph_format.space_before = Pt(12)
    p_uni.paragraph_format.space_after = Pt(2)
    
    r_uni = p_uni.add_run("QUEZON CITY UNIVERSITY\n")
    r_uni.font.name = "Segoe UI"
    r_uni.font.size = Pt(14)
    r_uni.font.bold = True
    r_uni.font.color.rgb = COLOR_FOREST_TEAL
    
    r_col = p_uni.add_run("COLLEGE OF COMPUTER STUDIES\n")
    r_col.font.name = "Segoe UI"
    r_col.font.size = Pt(11)
    r_col.font.bold = True
    r_col.font.color.rgb = COLOR_LEAF_GREEN
    
    r_dept = p_uni.add_run("Department of Information Technology\nSan Bartolome, Novaliches, Quezon City, Metro Manila\n")
    r_dept.font.name = "Segoe UI"
    r_dept.font.size = Pt(9.5)
    r_dept.font.italic = True
    r_dept.font.color.rgb = COLOR_MUTED_GRAY
    
    # App Logo
    logo_path = ROOT_DIR / "web" / "public" / "icon-192.png"
    if not logo_path.exists():
        logo_path = ROOT_DIR / "static" / "icon-192.png"
    if logo_path.exists():
        p_logo = doc.add_paragraph()
        p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_logo.paragraph_format.space_before = Pt(14)
        p_logo.paragraph_format.space_after = Pt(14)
        run_logo = p_logo.add_run()
        run_logo.add_picture(str(logo_path), width=Inches(1.2))
        
    # Course Code
    p_course = doc.add_paragraph()
    p_course.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_course.paragraph_format.space_before = Pt(10)
    p_course.paragraph_format.space_after = Pt(4)
    r_course = p_course.add_run("IPT102 — INTEGRATIVE PROGRAMMING AND TECHNOLOGIES 2")
    r_course.font.name = "Segoe UI"
    r_course.font.size = Pt(11)
    r_course.font.bold = True
    r_course.font.color.rgb = COLOR_LEAF_GREEN
    
    # Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(12)
    p_title.paragraph_format.space_after = Pt(6)
    p_title.paragraph_format.line_spacing = 1.2
    
    r_title_crop = p_title.add_run("CropLens\n")
    r_title_crop.font.name = "Segoe UI"
    r_title_crop.font.size = Pt(22)
    r_title_crop.font.bold = True
    r_title_crop.font.color.rgb = COLOR_FOREST_TEAL
    
    r_title_sub = p_title.add_run("An Integrated Web-Based Plant Disease Diagnosis and Remediation Advisory System for Okra, Tomato, and Eggplant Using DinoV3 and Gemini 2.5 Flash")
    r_title_sub.font.name = "Segoe UI"
    r_title_sub.font.size = Pt(13)
    r_title_sub.font.bold = True
    r_title_sub.font.color.rgb = COLOR_CHARCOAL
    
    p_desc = doc.add_paragraph()
    p_desc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_desc.paragraph_format.space_before = Pt(4)
    p_desc.paragraph_format.space_after = Pt(20)
    r_desc = p_desc.add_run("Comprehensive Academic Technical Documentation, Architectural Models, and Empirical Verification Reports")
    r_desc.font.name = "Segoe UI"
    r_desc.font.size = Pt(10)
    r_desc.font.italic = True
    r_desc.font.color.rgb = COLOR_MUTED_GRAY
    
    # Project Members Header
    p_team_hdr = doc.add_paragraph()
    p_team_hdr.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_team_hdr.paragraph_format.space_before = Pt(14)
    p_team_hdr.paragraph_format.space_after = Pt(4)
    r_th = p_team_hdr.add_run("PROJECT RESEARCH AND DEVELOPMENT TEAM")
    r_th.font.name = "Segoe UI"
    r_th.font.size = Pt(9.5)
    r_th.font.bold = True
    r_th.font.color.rgb = COLOR_FOREST_TEAL
    
    # 3x3 Table for 9 Members
    members = [
        ["Sabinorio, Lhar Eric", "Gregory, Marion Stephen", "Picoc, Bryan C."],
        ["Bogay, Joshua M.", "Martinez, Carlos James A.", "Rosal, Ronalyn B."],
        ["Camu, Chrisjim C.", "Pahunang, Pamela S.", "Samar, Liezel Joy T."]
    ]
    
    table_m = doc.add_table(rows=3, cols=3)
    table_m.alignment = WD_TABLE_ALIGNMENT.CENTER
    table_m.autofit = False
    set_table_borders(table_m, color="E5E7EB", sz="4")
    
    col_w = [2.16, 2.16, 2.16]
    for r_idx, row_data in enumerate(members):
        row = table_m.rows[r_idx]
        prevent_row_split(row)
        for c_idx, name in enumerate(row_data):
            cell = row.cells[c_idx]
            cell.width = Inches(col_w[c_idx])
            set_cell_background(cell, HEX_ALT_ROW if r_idx % 2 == 1 else "FFFFFF")
            set_cell_margins(cell, top=70, bottom=70, left=100, right=100)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(name)
            r.font.name = "Segoe UI"
            r.font.size = Pt(9)
            r.font.bold = True
            r.font.color.rgb = COLOR_CHARCOAL

    # Adviser & Date Section
    p_adv = doc.add_paragraph()
    p_adv.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_adv.paragraph_format.space_before = Pt(20)
    p_adv.paragraph_format.space_after = Pt(2)
    
    r_adv_lbl = p_adv.add_run("Project Adviser:\n")
    r_adv_lbl.font.name = "Segoe UI"
    r_adv_lbl.font.size = Pt(9)
    r_adv_lbl.font.italic = True
    r_adv_lbl.font.color.rgb = COLOR_MUTED_GRAY
    
    r_adv = p_adv.add_run("Marilou Mangrobang, MIT\n")
    r_adv.font.name = "Segoe UI"
    r_adv.font.size = Pt(11)
    r_adv.font.bold = True
    r_adv.font.color.rgb = COLOR_FOREST_TEAL
    
    p_date = doc.add_paragraph()
    p_date.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_date.paragraph_format.space_before = Pt(4)
    p_date.paragraph_format.space_after = Pt(0)
    r_date = p_date.add_run("Academic Year 2026–2027  |  First Semester\nOctober 2026")
    r_date.font.name = "Segoe UI"
    r_date.font.size = Pt(9)
    r_date.font.color.rgb = COLOR_MUTED_GRAY
    
    # End of cover page
    doc.add_page_break()

def add_table_of_contents(doc):
    """Add a clean, structured Table of Contents."""
    p_h = doc.add_paragraph()
    p_h.paragraph_format.space_before = Pt(12)
    p_h.paragraph_format.space_after = Pt(8)
    r_h = p_h.add_run("Table of Contents")
    r_h.font.name = "Segoe UI"
    r_h.font.size = Pt(16)
    r_h.font.bold = True
    r_h.font.color.rgb = COLOR_FOREST_TEAL
    
    toc_data = [
        ("Overview & Executive Summary", "Overview"),
        ("  • System Name & Identity", "Overview"),
        ("  • Purpose & Problem Statement", "Overview"),
        ("  • Key System Capabilities", "Overview"),
        ("  • Target Beneficiaries & Impact", "Overview"),
        ("Introduction & Background", "Introduction"),
        ("  • Philippine Vegetable Agronomy & Foliar Pathology", "Introduction"),
        ("  • Smallholder Constraints & Diagnostic Divide", "Introduction"),
        ("  • Deep Vision Transformers & Multimodal AI Strategy", "Introduction"),
        ("1. Analysis of Existing Solutions", "Chapter 1"),
        ("  • 1.1 Existing Features & Modalities", "1.1"),
        ("  • 1.2 Existing Management Process (5 Field Stages)", "1.2"),
        ("  • 1.3 Existing Deployment Architecture & Bottlenecks", "1.3"),
        ("2. Proposed System Specifications", "Chapter 2"),
        ("  • 2.1 Features and Requirements (Knowledge, Software, Hardware)", "2.1"),
        ("  • 2.2 Proposed Management Process (8 End-to-End Stages)", "2.2"),
        ("  • 2.3 Database Deployment Architecture (4 Tiers, Edge & Cloud)", "2.3"),
        ("  • 2.4 Data Model and Dictionaries", "2.4"),
        ("      - 2.4.1 Entity Relationship Diagram (ERD & Subsystems)", "2.4.1"),
        ("      - 2.4.2 Relational Model & Physical Schema", "2.4.2"),
        ("      - 2.4.3 Data Dictionaries (Tables 1 to 5)", "2.4.3"),
        ("3. Detailed Design & Engineering", "Chapter 3"),
        ("  • 3.1 Management Requirements & Security Controls", "3.1"),
        ("  • 3.2 System Objectives (General & 6 Specific Objectives)", "3.2"),
        ("  • 3.3 Scope and Limitations", "3.3"),
        ("  • 3.4 Process and Modular Control (Modules 1 to 4)", "3.4"),
        ("  • 3.5 System Configuration & Production Endpoints", "3.5"),
        ("4. User Interface Prototype Specifications", "Chapter 4"),
        ("  • Screen 1 to Screen 11 UI Architecture & Field Interaction Flows", "Screens 1-11"),
        ("5. Test Cases and Empirical Test Results", "Chapter 5"),
        ("  • 5.1 Machine Learning Benchmark Results", "5.1"),
        ("      - Overall Metrics, Per-Crop Breakdown & Tri-Modal Cascade", "5.1"),
        ("      - Inference Latency, VRAM Efficiency & Confusion Matrix", "5.1"),
        ("  • 5.2 System & API Black-Box Test Cases (TC-01 to TC-10)", "5.2"),
        ("  • 5.3 Database Verification Queries & Diagnostic Reports (Reports 1 to 10)", "5.3")
    ]
    
    header = ["Document Section & Technical Topic", "Chapter / Section"]
    add_table_custom(doc, header, toc_data, col_widths=[5.2, 1.3])
    doc.add_page_break()

print("Cover page and TOC functions compiled.")
