"""
CropLens V2 - Academic Technical Documentation DOCX Generator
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

# Color Constants
COLOR_FOREST_TEAL = RGBColor(0x1B, 0x4D, 0x3E) # #1B4D3E
COLOR_LEAF_GREEN  = RGBColor(0x2D, 0x6A, 0x4F) # #2D6A4F
COLOR_SOFT_SAGE   = RGBColor(0xE8, 0xF0, 0xEC) # #E8F0EC
COLOR_CHARCOAL    = RGBColor(0x2B, 0x2D, 0x42) # #2B2D42
COLOR_MUTED_GRAY  = RGBColor(0x6B, 0x72, 0x80) # #6B7280
COLOR_DARK_SLATE  = RGBColor(0x1E, 0x29, 0x3B) # #1E293B
COLOR_WHITE       = RGBColor(0xFF, 0xFF, 0xFF) # #FFFFFF

HEX_FOREST_TEAL = "1B4D3E"
HEX_LEAF_GREEN  = "2D6A4F"
HEX_SOFT_SAGE   = "E8F0EC"
HEX_ALT_ROW     = "F4F7F5"
HEX_CODE_BG     = "F8F9FA"
HEX_BORDER_GRAY = "D1D5DB"
HEX_CALLOUT_BG  = "E8F0EC"

def set_cell_background(cell, hex_color):
    """Set background color of a table cell."""
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=140, right=140):
    """Set internal cell padding (margins) in dxa."""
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

def make_row_header(row):
    """Mark a table row as a repeating header."""
    trPr = row._tr.get_or_add_trPr()
    trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))

def prevent_row_split(row):
    """Prevent table row from splitting across a page boundary."""
    trPr = row._tr.get_or_add_trPr()
    trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))

def set_table_borders(table, color="D1D5DB", sz="4", val="single"):
    """Set clean subtle horizontal borders on a table."""
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)

def add_formatted_runs(p, text, base_font="Segoe UI", base_size=Pt(10.5), base_color=COLOR_CHARCOAL):
    """Parse markdown inline formatting (**bold**, *italic*, `code`) into styled runs."""
    pattern = re.compile(r'(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|[^*`]+)')
    tokens = pattern.findall(text)
    for token in tokens:
        if token.startswith('**') and token.endswith('**') and len(token) >= 4:
            run = p.add_run(token[2:-2])
            run.font.name = base_font
            run.font.size = base_size
            run.font.bold = True
            run.font.color.rgb = base_color
        elif token.startswith('*') and token.endswith('*') and len(token) >= 2:
            run = p.add_run(token[1:-1])
            run.font.name = base_font
            run.font.size = base_size
            run.font.italic = True
            run.font.color.rgb = base_color
        elif token.startswith('`') and token.endswith('`') and len(token) >= 2:
            run = p.add_run(token[1:-1])
            run.font.name = "Consolas"
            run.font.size = Pt(base_size.pt * 0.9 if hasattr(base_size, 'pt') else 9.5)
            run.font.bold = True
            run.font.color.rgb = COLOR_FOREST_TEAL
        else:
            run = p.add_run(token)
            run.font.name = base_font
            run.font.size = base_size
            run.font.color.rgb = base_color

def add_code_block(doc, code_text, lang="sql"):
    """Render a shaded monospace code box."""
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    
    cell = table.cell(0, 0)
    cell.width = Inches(6.5)
    set_cell_background(cell, HEX_CODE_BG)
    set_cell_margins(cell, top=120, bottom=120, left=160, right=160)
    
    # Border
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER_GRAY}"/>'
        f'<w:left w:val="single" w:sz="16" w:space="0" w:color="{HEX_LEAF_GREEN}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER_GRAY}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER_GRAY}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(tcBorders)
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.05
    
    # Language badge
    badge = p.add_run(f"[{lang.upper()} SCRIPT / QUERY EXECUTION]\n")
    badge.font.name = "Consolas"
    badge.font.size = Pt(8)
    badge.font.bold = True
    badge.font.color.rgb = COLOR_LEAF_GREEN
    
    for line in code_text.splitlines():
        lp = cell.add_paragraph()
        lp.paragraph_format.space_before = Pt(0)
        lp.paragraph_format.space_after = Pt(1)
        lp.paragraph_format.line_spacing = 1.05
        r = lp.add_run(line if line else " ")
        r.font.name = "Consolas"
        r.font.size = Pt(8.5)
        r.font.color.rgb = COLOR_DARK_SLATE
    
    # Space after code box
    p_after = doc.add_paragraph()
    p_after.paragraph_format.space_before = Pt(2)
    p_after.paragraph_format.space_after = Pt(4)

def add_callout_card(doc, title, subtitle, bullets, badge="ARCHITECTURAL SPECIFICATION & DRAWIO MODEL"):
    """Render a prominent callout card for architectural diagrams."""
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    
    cell = table.cell(0, 0)
    cell.width = Inches(6.5)
    set_cell_background(cell, HEX_CALLOUT_BG)
    set_cell_margins(cell, top=140, bottom=140, left=200, right=160)
    
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{HEX_LEAF_GREEN}"/>'
        f'<w:left w:val="single" w:sz="28" w:space="0" w:color="{HEX_FOREST_TEAL}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{HEX_LEAF_GREEN}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{HEX_LEAF_GREEN}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(tcBorders)
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    run_badge = p.add_run(f"[{badge}]\n")
    run_badge.font.name = "Segoe UI"
    run_badge.font.size = Pt(8.5)
    run_badge.font.bold = True
    run_badge.font.color.rgb = COLOR_LEAF_GREEN
    
    run_title = p.add_run(f"{title}\n")
    run_title.font.name = "Segoe UI"
    run_title.font.size = Pt(11.5)
    run_title.font.bold = True
    run_title.font.color.rgb = COLOR_FOREST_TEAL
    
    run_sub = p.add_run(f"{subtitle}\n")
    run_sub.font.name = "Segoe UI"
    run_sub.font.size = Pt(9.5)
    run_sub.font.italic = True
    run_sub.font.color.rgb = COLOR_MUTED_GRAY
    
    for b in bullets:
        bp = cell.add_paragraph()
        bp.paragraph_format.space_before = Pt(1.5)
        bp.paragraph_format.space_after = Pt(1.5)
        r_bullet = bp.add_run("• ")
        r_bullet.font.name = "Segoe UI"
        r_bullet.font.size = Pt(9)
        r_bullet.font.bold = True
        r_bullet.font.color.rgb = COLOR_FOREST_TEAL
        add_formatted_runs(bp, b, base_font="Segoe UI", base_size=Pt(9), base_color=COLOR_CHARCOAL)
    
    p_after = doc.add_paragraph()
    p_after.paragraph_format.space_before = Pt(2)
    p_after.paragraph_format.space_after = Pt(4)

def add_table_custom(doc, header_cols, data_rows, col_widths=None):
    """Add a professional academic table with Forest Teal header and alternating rows."""
    table = doc.add_table(rows=len(data_rows) + 1, cols=len(header_cols))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color=HEX_BORDER_GRAY, sz="4")
    
    # Calculate widths
    total_w = 6.5
    num_cols = len(header_cols)
    if not col_widths or len(col_widths) != num_cols:
        col_w = [total_w / num_cols] * num_cols
    else:
        col_w = col_widths
    
    # Header Row
    header_row = table.rows[0]
    make_row_header(header_row)
    prevent_row_split(header_row)
    for idx, col_name in enumerate(header_cols):
        cell = header_row.cells[idx]
        cell.width = Inches(col_w[idx])
        set_cell_background(cell, HEX_FOREST_TEAL)
        set_cell_margins(cell, top=120, bottom=120, left=140, right=140)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(col_name.replace('**', '').replace('*', ''))
        r.font.name = "Segoe UI"
        r.font.size = Pt(9.5)
        r.font.bold = True
        r.font.color.rgb = COLOR_WHITE
        
    # Data Rows
    for r_idx, row_data in enumerate(data_rows):
        row = table.rows[r_idx + 1]
        prevent_row_split(row)
        bg_color = HEX_ALT_ROW if (r_idx % 2 == 1) else "FFFFFF"
        for c_idx in range(len(header_cols)):
            cell = row.cells[c_idx]
            cell.width = Inches(col_w[c_idx])
            set_cell_background(cell, bg_color)
            set_cell_margins(cell, top=90, bottom=90, left=130, right=130)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            cell_text = row_data[c_idx] if c_idx < len(row_data) else ""
            add_formatted_runs(p, cell_text, base_font="Segoe UI", base_size=Pt(9), base_color=COLOR_CHARCOAL)
            
    p_after = doc.add_paragraph()
    p_after.paragraph_format.space_before = Pt(2)
    p_after.paragraph_format.space_after = Pt(4)

print("Helper definitions loaded successfully.")
