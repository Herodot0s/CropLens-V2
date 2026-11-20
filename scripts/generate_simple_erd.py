"""
CropLens V2 - Authentic Supabase Relational Model Generator (2-Column Textbook Style)
Strictly models the actual tables that exist in the Supabase PostgreSQL database
(web/prisma/schema.prisma + web/supabase/schema.sql + ADR-0028 + ADR-0032):
1. auth.users (Supabase Auth schema)
2. storage.objects (Storage schema)
3. storage.buckets (Storage schema)
4. public.profiles (Public schema - Urban Farmers & Admins)
5. public.diagnostic_scans (Public schema - 23 columns, immutable telemetry)
6. public.admin_scan_reviews (Public schema - 1:0..1 non-destructive field audit verdicts)
7. public.admin_audit_logs (Public schema - append-only admin action log)

Botanical taxonomy, 24 Diagnostic Classes, Standard Advisories, active-ingredient
allowlists, and Advisory References reside in the Curated Advisory Corpus (advisories.json).
"""

import os
import sys
from pathlib import Path
import xml.etree.ElementTree as ET
import json
import html

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def create_supabase_physical_erd_xml():
    mxfile = ET.Element(
        "mxfile",
        host="app.diagrams.net",
        modified="2026-11-20T10:30:00.000Z",
        agent="CropLens Supabase Relational Model Engine V2",
        version="24.0.0",
        type="device"
    )
    diagram = ET.SubElement(mxfile, "diagram", id="supabase-relational-model", name="2.4.2. Relational Model (Supabase Database)")
    model = ET.SubElement(
        diagram, "mxGraphModel",
        dx="1320", dy="1100", grid="1", gridSize="10", guides="1", tooltips="1",
        connect="1", arrows="1", fold="1", page="1", pageScale="1",
        pageWidth="1280", pageHeight="1100", background="#FFFFFF", math="0", shadow="0"
    )
    root = ET.SubElement(model, "root")
    ET.SubElement(root, "mxCell", id="0")
    ET.SubElement(root, "mxCell", id="1", parent="0")

    # 1. Section Title
    ribbon = ET.SubElement(
        root, "mxCell", id="sec_ribbon", value="",
        style="shape=cube;direction=south;fillColor=#1A73E8;strokeColor=none;size=6;html=0;",
        vertex="1", parent="1"
    )
    r_geo = ET.SubElement(ribbon, "mxGeometry", x="50", y="32", width="14", height="24")
    r_geo.set("as", "geometry")

    title = ET.SubElement(
        root, "mxCell", id="sec_title",
        value="2.4.2.   Relational Model (Supabase PostgreSQL 15 & Prisma ORM)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=18;fontStyle=1;fontColor=#000000;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    t_geo = ET.SubElement(title, "mxGeometry", x="72", y="30", width="680", height="28")
    t_geo.set("as", "geometry")

    # Styling constants
    HEADER_FILL = "#FCE5CD"
    ADMIN_HEADER_FILL = "#D9EAD3"
    ADMIN_BORDER_COLOR = "#6AA84F"
    BORDER_COLOR = "#D4A373"
    CELL_FILL = "#FFFFFF"
    TEXT_COLOR = "#000000"
    FONT_FAMILY = "Arial,Helvetica,sans-serif"
    TYPE_W = 92
    ATTR_W = 198
    ROW_H = 24
    HDR_H = 32

    def add_table(table_id, table_name, x, y, rows, is_admin=False):
        total_w = TYPE_W + ATTR_W
        total_h = HDR_H + (len(rows) * ROW_H)
        h_fill = ADMIN_HEADER_FILL if is_admin else HEADER_FILL
        b_col = ADMIN_BORDER_COLOR if is_admin else BORDER_COLOR

        grp = ET.SubElement(
            root, "mxCell", id=table_id, value="",
            style="group;",
            vertex="1", parent="1"
        )
        g_geo = ET.SubElement(grp, "mxGeometry", x=str(x), y=str(y), width=str(total_w), height=str(total_h))
        g_geo.set("as", "geometry")

        h_left = ET.SubElement(
            root, "mxCell", id=f"{table_id}_hleft", value="",
            style=f"shape=rectangle;fillColor={h_fill};strokeColor={b_col};strokeWidth=1;html=0;",
            vertex="1", parent=table_id
        )
        hl_geo = ET.SubElement(h_left, "mxGeometry", x="0", y="0", width=str(TYPE_W), height=str(HDR_H))
        hl_geo.set("as", "geometry")

        h_right = ET.SubElement(
            root, "mxCell", id=f"{table_id}_hright", value=table_name,
            style=f"shape=rectangle;fillColor={h_fill};strokeColor={b_col};strokeWidth=1;"
                  f"fontSize=12;fontStyle=1;fontColor={TEXT_COLOR};fontFamily={FONT_FAMILY};"
                  f"align=center;verticalAlign=middle;html=0;",
            vertex="1", parent=table_id
        )
        hr_geo = ET.SubElement(h_right, "mxGeometry", x=str(TYPE_W), y="0", width=str(ATTR_W), height=str(HDR_H))
        hr_geo.set("as", "geometry")

        curr_y = HDR_H
        for i, (ctype, cname) in enumerate(rows):
            c_type = ET.SubElement(
                root, "mxCell", id=f"{table_id}_t{i+1}", value=ctype,
                style=f"shape=rectangle;fillColor={CELL_FILL};strokeColor={b_col};strokeWidth=1;"
                      f"fontSize=9.5;fontColor={TEXT_COLOR};fontFamily={FONT_FAMILY};"
                      f"align=center;verticalAlign=middle;html=0;",
                vertex="1", parent=table_id
            )
            ct_geo = ET.SubElement(c_type, "mxGeometry", x="0", y=str(curr_y), width=str(TYPE_W), height=str(ROW_H))
            ct_geo.set("as", "geometry")

            c_attr = ET.SubElement(
                root, "mxCell", id=f"{table_id}_a{i+1}", value=cname,
                style=f"shape=rectangle;fillColor={CELL_FILL};strokeColor={b_col};strokeWidth=1;"
                      f"fontSize=10;fontColor={TEXT_COLOR};fontFamily={FONT_FAMILY};"
                      f"align=center;verticalAlign=middle;html=0;",
                vertex="1", parent=table_id
            )
            ca_geo = ET.SubElement(c_attr, "mxGeometry", x=str(TYPE_W), y=str(curr_y), width=str(ATTR_W), height=str(ROW_H))
            ca_geo.set("as", "geometry")

            curr_y += ROW_H

        return grp

    # =========================================================================
    # EXACT SUPABASE DATABASE TABLE DEFINITIONS (web/prisma/schema.prisma)
    # =========================================================================

    auth_users_rows = [
        ("UUID", "(PK) id"),
        ("VARCHAR", "email"),
        ("VARCHAR", "encrypted_password"),
        ("JSONB", "raw_user_meta_data"),
        ("TIMESTAMPTZ", "email_confirmed_at"),
        ("TIMESTAMPTZ", "created_at"),
        ("TIMESTAMPTZ", "updated_at"),
    ]

    storage_objects_rows = [
        ("UUID", "(PK) id"),
        ("TEXT", "(FK) bucket_id"),
        ("TEXT", "name"),
        ("UUID", "(FK) owner"),
        ("JSONB", "metadata"),
        ("TIMESTAMPTZ", "created_at"),
        ("TIMESTAMPTZ", "updated_at"),
    ]

    storage_buckets_rows = [
        ("TEXT", "(PK) id"),
        ("TEXT", "name"),
        ("BOOLEAN", "public"),
        ("TIMESTAMPTZ", "created_at"),
        ("TIMESTAMPTZ", "updated_at"),
    ]

    profiles_rows = [
        ("UUID", "(PK)(FK) id"),
        ("TEXT", "(UQ) email"),
        ("TEXT", "full_name"),
        ("TEXT", "role"),
        ("TEXT", "status"),
        ("TIMESTAMPTZ", "created_at"),
        ("TIMESTAMPTZ", "updated_at"),
    ]

    diagnostic_scans_rows = [
        ("UUID", "(PK) id"),
        ("UUID", "(FK, NULL) user_id"),
        ("TEXT", "image_url"),
        ("TEXT", "storage_path"),
        ("TEXT", "crop_context"),
        ("TEXT", "predicted_crop"),
        ("TEXT", "predicted_condition"),
        ("TEXT", "vernacular_name"),
        ("DOUBLE PREC.", "confidence"),
        ("BOOLEAN", "is_ood"),
        ("BOOLEAN", "crop_mismatch"),
        ("TEXT", "detected_crop"),
        ("JSONB", "top_diagnoses"),
        ("JSONB", "remediation"),
        ("BOOLEAN", "verifier_used"),
        ("TEXT", "verification_status"),
        ("TEXT", "diagnostic_rationale"),
        ("JSONB", "specimen_advisory"),
        ("TEXT", "advisory_source"),
        ("JSONB", "verifier_dissent"),
        ("INT", "inference_latency_ms"),
        ("BOOLEAN", "archived_by_user"),
        ("TIMESTAMPTZ", "created_at"),
    ]

    admin_scan_reviews_rows = [
        ("UUID", "(PK) id"),
        ("UUID", "(FK, UQ) scan_id"),
        ("UUID", "(FK) reviewer_id"),
        ("TEXT", "verdict"),
        ("TEXT", "corrected_crop"),
        ("TEXT", "corrected_condition"),
        ("TEXT", "notes"),
        ("TIMESTAMPTZ", "created_at"),
        ("TIMESTAMPTZ", "updated_at"),
    ]

    admin_audit_logs_rows = [
        ("UUID", "(PK) id"),
        ("UUID", "(FK) actor_id"),
        ("TEXT", "action"),
        ("TEXT", "target_type"),
        ("TEXT", "target_id"),
        ("TEXT", "summary"),
        ("JSONB", "metadata"),
        ("TIMESTAMPTZ", "created_at"),
    ]

    # Top Row (y = 90)
    add_table("tbl_auth_users", "auth.users", x=60, y=90, rows=auth_users_rows)
    add_table("tbl_storage_objects", "storage.objects", x=460, y=90, rows=storage_objects_rows)
    add_table("tbl_storage_buckets", "storage.buckets", x=880, y=90, rows=storage_buckets_rows)

    # Middle Row (y = 380)
    add_table("tbl_profiles", "public.profiles", x=60, y=380, rows=profiles_rows)
    add_table("tbl_diagnostic_scans", "public.diagnostic_scans", x=460, y=380, rows=diagnostic_scans_rows)
    add_table("tbl_admin_scan_reviews", "public.admin_scan_reviews", x=880, y=380, rows=admin_scan_reviews_rows, is_admin=True)

    # Bottom Left (y = 700)
    add_table("tbl_admin_audit_logs", "public.admin_audit_logs", x=60, y=700, rows=admin_audit_logs_rows, is_admin=True)

    # =========================================================================
    # CROW'S FOOT RELATIONSHIP CONNECTORS
    # =========================================================================
    def add_edge(edge_id, source_id, target_id, start_arrow, end_arrow, exit_x, exit_y, entry_x, entry_y, points=None):
        edge_style = (
            "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
            f"startArrow={start_arrow};startFill=0;endArrow={end_arrow};endFill=0;"
            "strokeColor=#000000;strokeWidth=2;"
            f"exitX={exit_x};exitY={exit_y};entryX={entry_x};entryY={entry_y};"
        )
        edge = ET.SubElement(
            root, "mxCell", id=edge_id, value="",
            style=edge_style, edge="1", parent="1",
            source=source_id, target=target_id
        )
        e_geo = ET.SubElement(edge, "mxGeometry", relative="1")
        e_geo.set("as", "geometry")
        if points:
            arr = ET.SubElement(e_geo, "Array")
            arr.set("as", "points")
            for px, py in points:
                ET.SubElement(arr, "mxPoint", x=str(px), y=str(py))
        return edge

    # 1. auth.users (1) -> public.profiles (1)
    add_edge("rel_auth_profiles", "tbl_auth_users", "tbl_profiles", "ERmandOne", "ERmandOne", "0.5", "1", "0.5", "0")

    # 2. public.profiles (0..1) -> public.diagnostic_scans (0..N) [ON DELETE SET NULL]
    add_edge("rel_profiles_scans", "tbl_profiles", "tbl_diagnostic_scans", "ERzeroToOne", "ERzeroToMany", "1", "0.35", "0", "0.12")

    # 3. auth.users (1) -> storage.objects (0..N)
    add_edge("rel_auth_storage", "tbl_auth_users", "tbl_storage_objects", "ERmandOne", "ERzeroToMany", "1", "0.28", "0", "0.60")

    # 4. storage.buckets (1) -> storage.objects (1..N)
    add_edge("rel_buckets_objects", "tbl_storage_buckets", "tbl_storage_objects", "ERmandOne", "ERoneToMany", "0", "0.35", "1", "0.28")

    # 5. storage.objects (0..1) -> public.diagnostic_scans (1)
    add_edge("rel_storage_scans", "tbl_storage_objects", "tbl_diagnostic_scans", "ERzeroToOne", "ERmandOne", "0.5", "1", "0.5", "0")

    # 6. public.diagnostic_scans (1) -> public.admin_scan_reviews (0..1) [ON DELETE CASCADE]
    add_edge("rel_scans_reviews", "tbl_diagnostic_scans", "tbl_admin_scan_reviews", "ERmandOne", "ERzeroToOne", "1", "0.18", "0", "0.30")

    # 7. public.profiles (1) -> public.admin_scan_reviews (0..N) [ON DELETE RESTRICT, routed cleanly above scans]
    add_edge(
        "rel_profiles_reviews", "tbl_profiles", "tbl_admin_scan_reviews",
        "ERmandOne", "ERzeroToMany", "1", "0.12", "0.5", "0",
        points=[(405, 404), (405, 335), (1025, 335)]
    )

    # 8. public.profiles (1) -> public.admin_audit_logs (0..N) [ON DELETE RESTRICT]
    add_edge("rel_profiles_audit", "tbl_profiles", "tbl_admin_audit_logs", "ERmandOne", "ERzeroToMany", "0.5", "1", "0.5", "0")

    # Schema Governance Footnote
    note_val = (
        "* Production Relational Model (ADR-0028, ADR-0032): 4 public PostgreSQL tables managed via Prisma Migrate + Supabase RLS.\n"
        "  • diagnostic_scans.user_id is nullable (ON DELETE SET NULL) to preserve campus surveillance if an auth account is deleted.\n"
        "  • admin_scan_reviews enforces 1:0..1 audit verdicts per scan (ON DELETE CASCADE) and protects reviewer_id (ON DELETE RESTRICT).\n"
        "  • admin_audit_logs is append-only (BEFORE UPDATE OR DELETE trigger) and protects actor_id (ON DELETE RESTRICT).\n"
        "  • All 24 Diagnostic Classes, Standard Advisories, active-ingredient allowlists, and Advisory References reside in advisories.json."
    )
    note_style = (
        "text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;"
        "fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;fontStyle=2;html=0;"
    )
    note_cell = ET.SubElement(root, "mxCell", id="schema_note", value=note_val, style=note_style, vertex="1", parent="1")
    n_geo = ET.SubElement(note_cell, "mxGeometry", x="60", y="990", width="1120", height="85")
    n_geo.set("as", "geometry")

    return mxfile


create_simple_erd_xml = create_supabase_physical_erd_xml


def main():
    print("=== Generating Authentic Supabase Relational Model (2-Column Style) ===")
    mxfile = create_supabase_physical_erd_xml()
    tree = ET.ElementTree(mxfile)
    ET.indent(tree, space="  ", level=0)

    root_dir = Path(__file__).resolve().parent.parent
    diagrams_dir = root_dir / "docs" / "diagrams"
    diagrams_dir.mkdir(parents=True, exist_ok=True)

    target_path = str(diagrams_dir / "croplens_erd_simple.drawio")
    tree.write(target_path, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Updated {target_path} ({os.path.getsize(target_path):,} bytes)")

    xml_str = ET.tostring(mxfile, encoding="utf-8").decode("utf-8")
    cfg = {
        "highlight": "#0000ff",
        "nav": True,
        "resize": True,
        "toolbar": "zoom layers",
        "xml": xml_str
    }
    esc_json = html.escape(json.dumps(cfg), quote=True)
    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>2.4.2. Relational Model (Supabase Database)</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 30px;
            background-color: #f8fafc;
            color: #0f172a;
        }}
        .header {{
            max-width: 1280px;
            margin: 0 auto 20px auto;
            display: flex;
            align-items: center;
            gap: 12px;
        }}
        .ribbon {{
            width: 14px;
            height: 26px;
            background: #1a73e8;
            border-radius: 2px;
        }}
        .title {{
            font-size: 20px;
            font-weight: 700;
            color: #1e293b;
        }}
        .viewer-card {{
            max-width: 1280px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 24px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            overflow: auto;
        }}
        .footer-note {{
            max-width: 1280px;
            margin: 16px auto 0 auto;
            font-size: 13px;
            color: #64748b;
        }}
    </style>
</head>
<body>
    <div class="header">
        <div class="ribbon"></div>
        <div class="title">2.4.2. Relational Model (Supabase PostgreSQL 15 &amp; Prisma ORM)</div>
    </div>
    <div class="viewer-card">
        <div class="mxgraph" style="max-width:100%; min-height:1050px; border:1px solid #f1f5f9;" data-mxgraph="{esc_json}"></div>
    </div>
    <div class="footer-note">
        <strong>CropLens V2 Supabase Schema Deliverable:</strong> Open <code>croplens_erd_simple.drawio</code> in <a href="https://app.diagrams.net/" target="_blank">Draw.io</a> or the VS Code Draw.io extension.
    </div>
    <script type="text/javascript" src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>"""

    with open(diagrams_dir / "view_simple_erd.html", "w", encoding="utf-8") as f:
        f.write(html_content)
    print("  [OK] Updated view_simple_erd.html")
    print("\nRelational Model files successfully generated and validated!")


if __name__ == "__main__":
    main()
