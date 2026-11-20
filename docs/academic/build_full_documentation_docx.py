"""
build_full_documentation_docx.py
Compiles croplens_academic_doc_draft.md into CropLens_IPT2_Technical_Documentation.docx
using python-docx with custom academic formatting, typography, styled tables,
callout boxes, and DrawIO diagram references.
"""

import sys
import os
import re
from pathlib import Path

ACADEMIC_DIR = Path(__file__).resolve().parent
ROOT_DIR = ACADEMIC_DIR.parent.parent

if str(ACADEMIC_DIR) not in sys.path:
    sys.path.insert(0, str(ACADEMIC_DIR))

sys.stdout.reconfigure(encoding='utf-8')

import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

# Palette constants
COLOR_PRIMARY_HEX = "1B4D3E"       # Deep Forest Teal
COLOR_SECONDARY_HEX = "2D6A4F"     # Leaf Green
COLOR_ACCENT_HEX = "40916C"        # Sage Green
COLOR_DARK_TEXT_HEX = "2B2D42"     # Charcoal
COLOR_LIGHT_BG_HEX = "F4F7F5"      # Light Sage Gray
COLOR_CARD_BG_HEX = "E8F0EC"       # Soft Sage Card Fill
COLOR_CODE_BG_HEX = "F8F9FA"       # Code Block Background
COLOR_BORDER_HEX = "CBD5E1"        # Light Gray Border

COLOR_PRIMARY = RGBColor(0x1B, 0x4D, 0x3E)
COLOR_SECONDARY = RGBColor(0x2D, 0x6A, 0x4F)
COLOR_ACCENT = RGBColor(0x40, 0x91, 0x6C)
COLOR_DARK_TEXT = RGBColor(0x2B, 0x2D, 0x42)
COLOR_MUTED = RGBColor(0x64, 0x74, 0x8B)


def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def set_cell_margins(cell, top=120, bottom=120, left=180, right=180):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)


def set_table_borders(table, color="D3D3D3", sz="4"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)


def add_callout_box(doc, title, text, border_color="1B4D3E", fill_color="E8F0EC"):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = tbl.cell(0, 0)
    set_cell_background(cell, fill_color)
    set_cell_margins(cell, top=140, bottom=140, left=200, right=200)

    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:left w:val="single" w:sz="24" w:space="0" w:color="{border_color}"/>'
        f'<w:top w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:bottom w:val="none"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)

    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(4)
    run_title = p.add_run(f"📌 {title}\n")
    run_title.font.name = "Calibri"
    run_title.font.size = Pt(11)
    run_title.font.bold = True
    run_title.font.color.rgb = COLOR_PRIMARY

    run_text = p.add_run(text)
    run_text.font.name = "Calibri"
    run_text.font.size = Pt(10)
    run_text.font.color.rgb = COLOR_DARK_TEXT
    
    doc.add_paragraph()  # spacing


def add_code_block(doc, code_text):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = tbl.cell(0, 0)
    set_cell_background(cell, COLOR_CODE_BG_HEX)
    set_cell_margins(cell, top=100, bottom=100, left=150, right=150)
    
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:left w:val="single" w:sz="12" w:space="0" w:color="{COLOR_BORDER_HEX}"/>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{COLOR_BORDER_HEX}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{COLOR_BORDER_HEX}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{COLOR_BORDER_HEX}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)

    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.05
    run = p.add_run(code_text.strip())
    run.font.name = "Consolas"
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)
    
    p_spacer = doc.add_paragraph()
    p_spacer.paragraph_format.space_before = Pt(0)
    p_spacer.paragraph_format.space_after = Pt(4)


def add_styled_table(doc, header_row, data_rows, col_widths=None):
    if not header_row or not data_rows:
        return
    tbl = doc.add_table(rows=len(data_rows) + 1, cols=len(header_row))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color="CBD5E1", sz="4")

    # Header Row
    for col_idx, heading in enumerate(header_row):
        cell = tbl.cell(0, col_idx)
        set_cell_background(cell, COLOR_PRIMARY_HEX)
        set_cell_margins(cell, top=140, bottom=140, left=140, right=140)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(heading.strip())
        run.font.name = "Calibri"
        run.font.size = Pt(10)
        run.font.bold = True
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    # Data Rows
    for row_idx, row_data in enumerate(data_rows):
        bg_color = COLOR_LIGHT_BG_HEX if (row_idx % 2 == 1) else "FFFFFF"
        for col_idx in range(len(header_row)):
            val = row_data[col_idx] if col_idx < len(row_data) else ""
            cell = tbl.cell(row_idx + 1, col_idx)
            set_cell_background(cell, bg_color)
            set_cell_margins(cell, top=100, bottom=100, left=140, right=140)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.15
            
            # Left align text, center align numbers/status
            val_clean = val.strip()
            if any(val_clean.startswith(x) for x in ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "YES", "NO", "INT", "UUID", "PASS"]):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            
            run = p.add_run(val_clean)
            run.font.name = "Calibri"
            run.font.size = Pt(9.5)
            run.font.color.rgb = COLOR_DARK_TEXT

    # Apply col widths if given
    if col_widths and len(col_widths) == len(header_row):
        for row in tbl.rows:
            for c_idx, width in enumerate(col_widths):
                row.cells[c_idx].width = Inches(width)

    p_after = doc.add_paragraph()
    p_after.paragraph_format.space_before = Pt(2)
    p_after.paragraph_format.space_after = Pt(6)


def format_markdown_in_paragraph(p, text):
    """Parses basic markdown bold **text** and `code` inline."""
    pattern = re.compile(r'(\*\*.*?\*\*|`.*?`|\*.*?\*)')
    tokens = pattern.split(text)
    for token in tokens:
        if not token:
            continue
        if token.startswith('**') and token.endswith('**'):
            run = p.add_run(token[2:-2])
            run.font.bold = True
            run.font.color.rgb = COLOR_DARK_TEXT
        elif token.startswith('*') and token.endswith('*'):
            run = p.add_run(token[1:-1])
            run.font.italic = True
            run.font.color.rgb = COLOR_DARK_TEXT
        elif token.startswith('`') and token.endswith('`'):
            run = p.add_run(token[1:-1])
            run.font.name = "Consolas"
            run.font.size = Pt(9.5)
            run.font.color.rgb = RGBColor(0x99, 0x1B, 0x1B)
        else:
            run = p.add_run(token)
            run.font.color.rgb = COLOR_DARK_TEXT


def build_docx_from_markdown(md_path, output_docx_path):
    print(f"Reading markdown source from {md_path}...")
    with open(md_path, "r", encoding="utf-8") as f:
        md_text = f.read()

    doc = docx.Document()

    # Set page margins to 1 inch
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        section.page_width = Inches(8.5)
        section.page_height = Inches(11.0)
        # Header / Footer
        header = section.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("CropLens V2: Integrative Plant Disease Diagnosis & Remediation System")
        hrun.font.name = "Calibri"
        hrun.font.size = Pt(8.5)
        hrun.font.color.rgb = COLOR_MUTED

    lines = md_text.splitlines()
    in_code_block = False
    code_lines = []
    in_table = False
    table_lines = []

    i = 0
    total_lines = len(lines)

    # Front matter flag: Skip initial markdown headings since we create a dedicated Cover Page
    cover_page_done = False

    # 1. CREATE DEDICATED ACADEMIC COVER PAGE
    print("Building formal academic cover page...")
    p_inst = doc.add_paragraph()
    p_inst.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_inst.paragraph_format.space_before = Pt(36)
    p_inst.paragraph_format.space_after = Pt(4)
    run_inst = p_inst.add_run("QUEZON CITY UNIVERSITY\nCOLLEGE OF COMPUTER STUDIES")
    run_inst.font.name = "Calibri"
    run_inst.font.size = Pt(14)
    run_inst.font.bold = True
    run_inst.font.color.rgb = COLOR_PRIMARY

    p_course = doc.add_paragraph()
    p_course.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_course.paragraph_format.space_before = Pt(4)
    p_course.paragraph_format.space_after = Pt(36)
    run_course = p_course.add_run("IPT102 - Integrative Programming And Technologies 2")
    run_course.font.name = "Calibri"
    run_course.font.size = Pt(12)
    run_course.font.bold = True
    run_course.font.color.rgb = COLOR_SECONDARY

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(24)
    p_title.paragraph_format.space_after = Pt(36)
    run_title = p_title.add_run("CropLens: An Integrated Web-Based Plant Disease Diagnosis and Remediation Suggestion System for Okra, Tomato, and Eggplant Using DINOv3 and Gemini 3.5 Flash-Lite")
    run_title.font.name = "Calibri"
    run_title.font.size = Pt(18)
    run_title.font.bold = True
    run_title.font.color.rgb = COLOR_PRIMARY

    # Team Members Table
    p_mem_label = doc.add_paragraph()
    p_mem_label.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_mem_label.paragraph_format.space_before = Pt(18)
    p_mem_label.paragraph_format.space_after = Pt(8)
    run_mem_lbl = p_mem_label.add_run("PROJECT PROPONENTS / TEAM MEMBERS")
    run_mem_lbl.font.name = "Calibri"
    run_mem_lbl.font.size = Pt(11)
    run_mem_lbl.font.bold = True
    run_mem_lbl.font.color.rgb = COLOR_SECONDARY

    members_data = [
        ["Sabinorio, Lhar Eric M.", "Gregory, Marion Stephen", "Picoc, Bryan C."],
        ["Bogay, Joshua M.", "Martinez, Carlos James A.", "Rosal, Ronalyn B."],
        ["Camu, Chrisjim C.", "Pahunang, Pamela S.", "Samar, Liezel Joy T."]
    ]
    tbl_mem = doc.add_table(rows=3, cols=3)
    tbl_mem.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl_mem, color="E2E8F0", sz="4")
    for r_idx, row in enumerate(members_data):
        for c_idx, val in enumerate(row):
            c = tbl_mem.cell(r_idx, c_idx)
            set_cell_background(c, "F8FAFC")
            set_cell_margins(c, top=80, bottom=80, left=100, right=100)
            c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
            r_run = c.paragraphs[0].add_run(val)
            r_run.font.name = "Calibri"
            r_run.font.size = Pt(10)
            r_run.font.color.rgb = COLOR_DARK_TEXT

    p_adv = doc.add_paragraph()
    p_adv.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_adv.paragraph_format.space_before = Pt(36)
    p_adv.paragraph_format.space_after = Pt(4)
    run_adv_lbl = p_adv.add_run("PROJECT ADVISER\n")
    run_adv_lbl.font.name = "Calibri"
    run_adv_lbl.font.size = Pt(11)
    run_adv_lbl.font.bold = True
    run_adv_lbl.font.color.rgb = COLOR_SECONDARY
    run_adv = p_adv.add_run("Marilou Mangrobang, MIT")
    run_adv.font.name = "Calibri"
    run_adv.font.size = Pt(12)
    run_adv.font.bold = True
    run_adv.font.color.rgb = COLOR_PRIMARY

    p_date = doc.add_paragraph()
    p_date.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_date.paragraph_format.space_before = Pt(24)
    p_date.paragraph_format.space_after = Pt(12)
    run_date = p_date.add_run("November 2026 | Academic Year 2026-2027")
    run_date.font.name = "Calibri"
    run_date.font.size = Pt(10)
    run_date.font.italic = True
    run_date.font.color.rgb = COLOR_MUTED

    doc.add_page_break()

    # Now parse the markdown body starting after the front-matter divider line
    print("Parsing markdown content lines into structured document elements...")
    
    # Locate where the actual content begins (after Table of Contents or Overview)
    start_idx = 0
    for idx, line in enumerate(lines):
        if line.strip().startswith("## Table of Contents") or line.strip() == "# Table of Contents":
            start_idx = idx
            break

    while i < total_lines:
        line = lines[i]
        stripped = line.strip()

        # Handle Code Block Start / End
        if stripped.startswith("```"):
            if in_code_block:
                # Flush code block
                full_code = "\n".join(code_lines)
                add_code_block(doc, full_code)
                code_lines = []
                in_code_block = False
            else:
                in_code_block = True
                code_lines = []
            i += 1
            continue

        if in_code_block:
            code_lines.append(line)
            i += 1
            continue

        # Handle Markdown Tables
        if stripped.startswith("|") and stripped.endswith("|"):
            if not in_table:
                in_table = True
                table_lines = [stripped]
            else:
                table_lines.append(stripped)
            i += 1
            continue
        else:
            if in_table:
                # Flush table
                in_table = False
                parsed_rows = []
                for t_line in table_lines:
                    # Skip separator line |:---|:---|
                    if re.match(r'^\|[\s\:\-\|]+$', t_line):
                        continue
                    cols = [c.strip() for c in t_line.split("|")[1:-1]]
                    parsed_rows.append(cols)
                if len(parsed_rows) >= 2:
                    header = parsed_rows[0]
                    data = parsed_rows[1:]
                    add_styled_table(doc, header, data)
                table_lines = []

        # Skip raw markdown metadata that was already put on cover page
        if i < start_idx:
            i += 1
            continue

        # Skip horizontal dividers
        if stripped in ["---", "***", "___"]:
            i += 1
            continue

        # Empty lines
        if not stripped:
            i += 1
            continue

        # Headings
        if stripped.startswith("# "):
            h_text = stripped[2:].strip()
            # If start of major chapter, add page break
            if any(h_text.startswith(x) for x in ["1.", "2.", "3.", "4.", "5."]):
                doc.add_page_break()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(16)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(h_text)
            run.font.name = "Calibri"
            run.font.size = Pt(16)
            run.font.bold = True
            run.font.color.rgb = COLOR_PRIMARY
            i += 1
            continue

        if stripped.startswith("## "):
            h_text = stripped[3:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(12)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(h_text)
            run.font.name = "Calibri"
            run.font.size = Pt(13)
            run.font.bold = True
            run.font.color.rgb = COLOR_SECONDARY
            i += 1
            continue

        if stripped.startswith("### "):
            h_text = stripped[4:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(h_text)
            run.font.name = "Calibri"
            run.font.size = Pt(11.5)
            run.font.bold = True
            run.font.color.rgb = COLOR_ACCENT
            i += 1
            continue

        if stripped.startswith("##### "):
            h_text = stripped[6:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(8)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(h_text)
            run.font.name = "Calibri"
            run.font.size = Pt(10.5)
            run.font.bold = True
            run.font.color.rgb = COLOR_PRIMARY
            i += 1
            continue

        if stripped.startswith("#### "):
            h_text = stripped[5:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(8)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(h_text)
            run.font.name = "Calibri"
            run.font.size = Pt(10.5)
            run.font.bold = True
            run.font.color.rgb = COLOR_PRIMARY
            i += 1
            continue

        # Check for Diagram callouts or blockquotes
        if stripped.startswith("> "):
            quote_text = stripped[2:].strip()
            # If it's a diagram callout or team guidance
            if "DIAGRAM" in quote_text.upper() or "DRAWIO" in quote_text.upper() or "ARCHITECTURE" in quote_text.upper() or "OVERVIEW" in quote_text.upper():
                title = "ARCHITECTURAL DIAGRAM SPECIFICATION & DRAWIO ARTIFACT"
                add_callout_box(doc, title, quote_text, border_color="059669", fill_color="ECFDF5")
            else:
                add_callout_box(doc, "ARCHITECTURAL NOTE", quote_text, border_color="1B4D3E", fill_color="F4F7F5")
            i += 1
            continue

        # Check for Bullet Points
        if stripped.startswith("- ") or stripped.startswith("* "):
            bullet_text = stripped[2:].strip()
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            format_markdown_in_paragraph(p, bullet_text)
            i += 1
            continue

        # Check for Numbered List
        if re.match(r'^\d+\.\s', stripped):
            num_match = re.match(r'^\d+\.\s', stripped)
            prefix = num_match.group(0)
            item_text = stripped[len(prefix):].strip()
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            run_pfx = p.add_run(prefix)
            run_pfx.font.bold = True
            run_pfx.font.color.rgb = COLOR_SECONDARY
            format_markdown_in_paragraph(p, item_text)
            i += 1
            continue

        # Standard Paragraph
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(5)
        p.paragraph_format.line_spacing = 1.15
        format_markdown_in_paragraph(p, stripped)
        i += 1

    # Flush remaining table if at end of file
    if in_table and table_lines:
        parsed_rows = []
        for t_line in table_lines:
            if re.match(r'^\|[\s\:\-\|]+$', t_line):
                continue
            cols = [c.strip() for c in t_line.split("|")[1:-1]]
            parsed_rows.append(cols)
        if len(parsed_rows) >= 2:
            header = parsed_rows[0]
            data = parsed_rows[1:]
            add_styled_table(doc, header, data)

    print(f"Saving compiled document to {output_docx_path}...")
    doc.save(output_docx_path)
    print("✓ Document successfully saved!")


def verify_generated_docx(docx_path):
    print(f"\nVerifying {docx_path} with python-docx...")
    doc = docx.Document(docx_path)
    para_count = len(doc.paragraphs)
    table_count = len(doc.tables)
    section_count = len(doc.sections)
    file_size_kb = os.path.getsize(docx_path) / 1024
    
    print(f"  Paragraphs: {para_count}")
    print(f"  Tables:     {table_count}")
    print(f"  Sections:   {section_count}")
    print(f"  File Size:  {file_size_kb:.1f} KB")

    # Sample check headings
    headings = [p.text for p in doc.paragraphs if p.text and (p.text.startswith(('1.', '2.', '3.', '4.', '5.', 'Overview', 'Introduction', 'Table of Contents')))]
    print(f"  Found {len(headings)} major headings:")
    for h in headings[:10]:
        print(f"    - {h}")

    assert para_count > 100, "Document should contain over 100 paragraphs."
    assert table_count >= 15, "Document should contain at least 15 tables (cover, data dictionaries, benchmarks, test cases, SQL reports)."
    print("\n✓ Document verification PASSED!")


if __name__ == "__main__":
    md_file = ACADEMIC_DIR / "croplens_academic_doc_draft.md"
    docx_file = ACADEMIC_DIR / "CropLens_IPT2_Technical_Documentation.docx"
    build_docx_from_markdown(md_file, docx_file)
    verify_generated_docx(docx_file)
