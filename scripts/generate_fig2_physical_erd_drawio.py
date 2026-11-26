"""Generate editable Draw.io XML for Fig 2 Physical ERD (Crow's Foot Notation).

Produces docs/diagrams/fig2_physical_erd_crows_foot.drawio matching the layout,
schema contents, palette, Crow's Foot connectors, and reference cards of
docs/diagrams/fig2_physical_erd_crows_foot.png.
"""

from __future__ import annotations

import html
import os
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DRAWIO = REPO_ROOT / "docs" / "diagrams" / "fig2_physical_erd_crows_foot.drawio"

BADGE_STYLES: dict[str, tuple[str, str, str]] = {
    "PK": ("#DBEAFE", "#1D4ED8", "#93C5FD"),
    "PK,FK": ("#E0E7FF", "#4338CA", "#A5B4FC"),
    "FK": ("#FFEDD5", "#C2410C", "#FDBA74"),
    "FK,UQ": ("#CCFBF1", "#0F766E", "#5EEAD4"),
    "UQ": ("#CCFBF1", "#0F766E", "#5EEAD4"),
    "CHK": ("#FEF3C7", "#B45309", "#FCD34D"),
    "REF": ("#F1F5F9", "#475569", "#CBD5E1"),
}

TABLES: list[dict[str, object]] = [
    {
        "id": "tbl_auth_users",
        "title": "auth.users",
        "sub": "Supabase Auth",
        "x": 28,
        "y": 104,
        "w": 470,
        "hdr_fill": "#581C87",
        "border": "#3B0764",
        "rows": [
            ("PK", "id", "UUID NOT NULL DEFAULT gen_random_uuid()"),
            ("UQ", "email", "VARCHAR(255) NOT NULL"),
            ("", "encrypted_password", "VARCHAR(255)"),
            ("", "raw_user_meta_data", "JSONB DEFAULT '{}'"),
            ("", "email_confirmed_at", "TIMESTAMPTZ NULL"),
            ("", "created_at", "TIMESTAMPTZ DEFAULT now()"),
            ("", "updated_at", "TIMESTAMPTZ DEFAULT now()"),
        ],
    },
    {
        "id": "tbl_profiles",
        "title": "public.profiles",
        "sub": "Prisma: Profile",
        "x": 28,
        "y": 396,
        "w": 470,
        "hdr_fill": "#1E3A5F",
        "border": "#0F172A",
        "rows": [
            ("PK,FK", "id", "UUID NOT NULL (FK auth.users)"),
            ("UQ", "email", "TEXT NOT NULL"),
            ("", "full_name", "TEXT NULL"),
            ("CHK", "role", "TEXT DEFAULT 'urban_farmer'"),
            ("CHK", "status", "TEXT DEFAULT 'active'"),
            ("", "created_at", "TIMESTAMPTZ NOT NULL DEFAULT now()"),
            ("", "updated_at", "TIMESTAMPTZ NOT NULL"),
        ],
    },
    {
        "id": "tbl_audit_logs",
        "title": "public.admin_audit_logs",
        "sub": "Prisma: AdminAuditLog",
        "x": 28,
        "y": 700,
        "w": 470,
        "hdr_fill": "#065F46",
        "border": "#064E3B",
        "rows": [
            ("PK", "id", "UUID NOT NULL DEFAULT gen_random_uuid()"),
            ("FK", "actor_id", "UUID NOT NULL (FK profiles.id)"),
            ("", "action", "TEXT NOT NULL (scan.* | user.*)"),
            ("", "target_type", "TEXT NOT NULL ('scan' | 'user')"),
            ("", "target_id", "TEXT NOT NULL"),
            ("", "summary", "TEXT NOT NULL"),
            ("", "metadata", "JSONB NOT NULL DEFAULT '{}'"),
            ("", "created_at", "TIMESTAMPTZ NOT NULL DEFAULT now()"),
        ],
    },
    {
        "id": "tbl_storage_objects",
        "title": "storage.objects",
        "sub": "Bucket: scan-images",
        "x": 602,
        "y": 104,
        "w": 556,
        "hdr_fill": "#0369A1",
        "border": "#075985",
        "rows": [
            ("PK", "id", "UUID NOT NULL DEFAULT gen_random_uuid()"),
            ("FK", "bucket_id", "TEXT NOT NULL (FK storage.buckets)"),
            ("UQ", "name", "TEXT NOT NULL ({user_id}/{uuid}.jpg)"),
            ("FK", "owner", "UUID NULL (FK auth.users ON DEL SET NULL)"),
            ("", "metadata", "JSONB NULL (mimetype, size)"),
            ("", "created_at", "TIMESTAMPTZ DEFAULT now()"),
            ("", "updated_at", "TIMESTAMPTZ DEFAULT now()"),
        ],
    },
    {
        "id": "tbl_diagnostic_scans",
        "title": "public.diagnostic_scans",
        "sub": "Prisma: DiagnosticScan • 23 Columns",
        "x": 602,
        "y": 396,
        "w": 556,
        "hdr_fill": "#9A3412",
        "border": "#7C2D12",
        "rows": [
            ("PK", "id", "UUID NOT NULL DEFAULT gen_random_uuid()"),
            ("FK", "user_id", "UUID NULL (FK profiles.id ON DEL SET NULL)"),
            ("", "image_url", "TEXT NOT NULL"),
            ("REF", "storage_path", "TEXT NULL (logical storage.objects.name)"),
            ("CHK", "crop_context", "TEXT NOT NULL DEFAULT 'auto'"),
            ("", "predicted_crop", "TEXT NOT NULL ('Okra'|'Tomato'|'Eggplant')"),
            ("", "predicted_condition", "TEXT NOT NULL (24 classes + OOD)"),
            ("", "vernacular_name", "TEXT NULL"),
            ("CHK", "confidence", "DOUBLE PRECISION NOT NULL [0.0..1.0]"),
            ("", "is_ood", "BOOLEAN NOT NULL DEFAULT false"),
            ("", "crop_mismatch", "BOOLEAN NOT NULL DEFAULT false"),
            ("", "detected_crop", "TEXT NULL"),
            ("", "top_diagnoses", "JSONB NOT NULL (Top-3 differential)"),
            ("", "remediation", "JSONB NOT NULL (3-tier IPM protocol)"),
            ("", "verifier_used", "BOOLEAN NOT NULL DEFAULT false"),
            ("CHK", "verification_status", "TEXT NOT NULL DEFAULT 'local_resolved'"),
            ("", "diagnostic_rationale", "TEXT NULL"),
            ("", "specimen_advisory", "JSONB NULL (bilingual EN/FIL)"),
            ("CHK", "advisory_source", "TEXT NULL ('standard'|'specimen'|'none')"),
            ("", "verifier_dissent", "JSONB NULL"),
            ("", "inference_latency_ms", "INT NULL"),
            ("", "archived_by_user", "BOOLEAN NOT NULL DEFAULT false"),
            ("", "created_at", "TIMESTAMPTZ NOT NULL DEFAULT now()"),
        ],
    },
    {
        "id": "tbl_storage_buckets",
        "title": "storage.buckets",
        "sub": "Supabase Storage",
        "x": 1262,
        "y": 104,
        "w": 470,
        "hdr_fill": "#0369A1",
        "border": "#075985",
        "rows": [
            ("PK", "id", "TEXT ('scan-images')"),
            ("", "name", "TEXT NOT NULL"),
            ("", "public", "BOOLEAN DEFAULT true"),
            ("", "file_size_limit", "BIGINT (5242880 / 5 MB)"),
            ("", "allowed_mime_types", "TEXT[] (jpeg, png, webp)"),
        ],
    },
    {
        "id": "tbl_scan_reviews",
        "title": "public.admin_scan_reviews",
        "sub": "Prisma: AdminScanReview",
        "x": 1262,
        "y": 396,
        "w": 470,
        "hdr_fill": "#065F46",
        "border": "#064E3B",
        "rows": [
            ("PK", "id", "UUID NOT NULL DEFAULT gen_random_uuid()"),
            ("FK,UQ", "scan_id", "UUID NOT NULL (FK scans ON DEL CASCADE)"),
            ("FK", "reviewer_id", "UUID NOT NULL (FK profiles RESTRICT)"),
            ("CHK", "verdict", "TEXT ('confirmed'|'disputed'|'unusable')"),
            ("", "corrected_crop", "TEXT NULL"),
            ("", "corrected_condition", "TEXT NULL"),
            ("", "notes", "TEXT NULL"),
            ("", "created_at", "TIMESTAMPTZ NOT NULL DEFAULT now()"),
            ("", "updated_at", "TIMESTAMPTZ NOT NULL"),
        ],
    },
]


def add_vertex(
    root: ET.Element,
    cell_id: str,
    value: str,
    style: str,
    x: int | float,
    y: int | float,
    width: int | float,
    height: int | float,
    parent: str = "1",
) -> ET.Element:
    cell = ET.SubElement(
        root,
        "mxCell",
        id=cell_id,
        value=value,
        style=style,
        vertex="1",
        parent=parent,
    )
    geo = ET.SubElement(
        cell,
        "mxGeometry",
        x=str(x),
        y=str(y),
        width=str(width),
        height=str(height),
    )
    geo.set("as", "geometry")
    return cell


def add_header_bar(root: ET.Element) -> None:
    add_vertex(
        root,
        "hdr_accent",
        "",
        "shape=rectangle;rounded=1;arcSize=25;fillColor=#14532D;strokeColor=none;html=0;",
        28,
        24,
        8,
        48,
    )
    add_vertex(
        root,
        "hdr_title",
        "Physical Entity Relationship Diagram (Crow's Foot Notation)",
        "text;strokeColor=none;fillColor=none;fontFamily=Arial,Helvetica,sans-serif;"
        "fontSize=22;fontStyle=1;fontColor=#0F172A;align=left;verticalAlign=middle;html=0;",
        46,
        20,
        780,
        30,
    )
    add_vertex(
        root,
        "hdr_subtitle",
        "CropLens V2 Physical Data Model • Supabase PostgreSQL 17 & Prisma ORM 5.21 • 4 Public Tables + Auth & Storage (ADR-0028, ADR-0032)",
        "text;strokeColor=none;fillColor=none;fontFamily=Arial,Helvetica,sans-serif;"
        "fontSize=12;fontStyle=0;fontColor=#475569;align=left;verticalAlign=middle;html=0;",
        46,
        50,
        980,
        22,
    )
    add_vertex(
        root,
        "hdr_badge",
        "PostgreSQL 17 • Crow's Foot (IE)",
        "shape=rectangle;rounded=1;arcSize=50;fillColor=#ECFDF5;strokeColor=#059669;"
        "strokeWidth=1.5;fontFamily=Arial,Helvetica,sans-serif;fontSize=12;fontStyle=1;"
        "fontColor=#065F46;align=center;verticalAlign=middle;html=0;",
        1430,
        28,
        302,
        36,
    )


def add_entity_table(root: ET.Element, spec: dict[str, object]) -> None:
    tid = str(spec["id"])
    title = str(spec["title"])
    sub = str(spec["sub"])
    x = int(spec["x"])  # type: ignore[arg-type]
    y = int(spec["y"])  # type: ignore[arg-type]
    w = int(spec["w"])  # type: ignore[arg-type]
    hdr_fill = str(spec["hdr_fill"])
    border = str(spec["border"])
    rows: list[tuple[str, str, str]] = spec["rows"]  # type: ignore[assignment]

    hdr_h = 32
    row_h = 24
    total_h = hdr_h + len(rows) * row_h

    header_html = (
        f'<div style="display:flex;justify-content:space-between;align-items:center;'
        f'width:{w - 20}px;padding:0 10px;box-sizing:border-box;">'
        f'<span style="font-size:13px;font-weight:700;color:#FFFFFF;">{html.escape(title)}</span>'
        f'<span style="font-size:10px;font-weight:600;color:#E2E8F0;">{html.escape(sub)}</span>'
        f"</div>"
    )
    table_style = (
        f"shape=table;startSize={hdr_h};container=1;collapsible=0;childLayout=tableLayout;"
        f"fixedRows=1;rowLines=1;fontStyle=1;align=left;verticalAlign=middle;resizeLast=1;"
        f"rounded=0;fillColor={hdr_fill};strokeColor={border};strokeWidth=1.8;"
        f"fontFamily=Arial,Helvetica,sans-serif;fontSize=12.5;fontColor=#FFFFFF;"
        f"spacingLeft=0;spacingRight=0;html=1;"
    )
    add_vertex(root, tid, header_html, table_style, x, y, w, total_h)

    col0_w = 58
    col1_w = 154 if w == 470 else 162
    col2_w = w - col0_w - col1_w

    for idx, (badge, col_name, dtype) in enumerate(rows):
        row_id = f"{tid}_r{idx + 1}"
        bg = "#FFFFFF" if idx % 2 == 0 else "#F8FAFC"
        ry = hdr_h + idx * row_h
        row_style = (
            f"shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;"
            f"fillColor={bg};collapsible=0;dropTarget=0;points=[[0,0.5],[1,0.5]];"
            f"portConstraint=eastwest;top=0;left=0;right=0;bottom=1;"
            f"strokeColor=#E2E8F0;strokeWidth=0.8;"
        )
        add_vertex(root, row_id, "", row_style, 0, ry, w, row_h, parent=tid)

        badge_html = ""
        if badge:
            bfill, btxt, bbrd = BADGE_STYLES[badge]
            badge_html = (
                f'<span style="display:inline-block;width:44px;line-height:15px;'
                f"border-radius:3px;background:{bfill};border:1px solid {bbrd};"
                f"color:{btxt};font-family:Arial,sans-serif;font-size:9px;"
                f'font-weight:700;text-align:center;">{html.escape(badge)}</span>'
            )

        col0_style = (
            "shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;"
            "bottom=0;right=0;strokeColor=none;align=center;verticalAlign=middle;"
            "overflow=hidden;html=1;"
        )
        add_vertex(root, f"{row_id}_c0", badge_html, col0_style, 0, 0, col0_w, row_h, parent=row_id)

        col1_style = (
            "shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;"
            "bottom=0;right=0;strokeColor=none;align=left;verticalAlign=middle;"
            "spacingLeft=4;overflow=hidden;fontFamily=Consolas,Courier New,monospace;"
            "fontSize=10.5;fontStyle=1;fontColor=#0F172A;html=0;"
        )
        add_vertex(root, f"{row_id}_c1", col_name, col1_style, col0_w, 0, col1_w, row_h, parent=row_id)

        col2_style = (
            "shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;"
            "bottom=0;right=0;strokeColor=none;align=left;verticalAlign=middle;"
            "spacingLeft=4;overflow=hidden;fontFamily=Consolas,Courier New,monospace;"
            "fontSize=9.8;fontStyle=0;fontColor=#475569;html=0;"
        )
        add_vertex(root, f"{row_id}_c2", dtype, col2_style, col0_w + col1_w, 0, col2_w, row_h, parent=row_id)


def add_relationship_edge(
    root: ET.Element,
    edge_id: str,
    source: str,
    target: str,
    start_arrow: str,
    end_arrow: str,
    exit_x: float,
    exit_y: float,
    entry_x: float,
    entry_y: float,
    label_html: str,
    points: list[tuple[int, int]] | None = None,
    dashed: bool = False,
    label_rel_x: float = 0.0,
    label_offset: tuple[int, int] = (0, 0),
) -> None:
    stroke = "#475569" if dashed else "#0F172A"
    dash_str = "dashed=1;dashPattern=6 4;" if dashed else ""
    edge_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        f"strokeWidth=2;strokeColor={stroke};{dash_str}"
        f"startArrow={start_arrow};startFill=0;endArrow={end_arrow};endFill=0;"
        "startSize=10;endSize=10;"
        f"exitX={exit_x};exitY={exit_y};exitDx=0;exitDy=0;"
        f"entryX={entry_x};entryY={entry_y};entryDx=0;entryDy=0;"
    )
    edge_cell = ET.SubElement(
        root,
        "mxCell",
        id=edge_id,
        value="",
        style=edge_style,
        edge="1",
        parent="1",
        source=source,
        target=target,
    )
    e_geo = ET.SubElement(edge_cell, "mxGeometry", relative="1")
    e_geo.set("as", "geometry")
    if points:
        arr = ET.SubElement(e_geo, "Array")
        arr.set("as", "points")
        for px, py in points:
            ET.SubElement(arr, "mxPoint", x=str(px), y=str(py))

    lbl_fill = "#F8FAFC" if dashed else "#FFFFFF"
    lbl_stroke = "#64748B" if dashed else "#94A3B8"
    lbl_color = "#334155" if dashed else "#0F172A"
    lbl_style = (
        f"edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];"
        f"labelBackgroundColor={lbl_fill};labelBorderColor={lbl_stroke};"
        f"fontFamily=Arial,Helvetica,sans-serif;fontSize=9;fontStyle=1;fontColor={lbl_color};"
    )
    padded_label = f'<div style="padding:2px 6px;line-height:1.25;">{label_html}</div>'
    lbl_cell = ET.SubElement(
        root,
        "mxCell",
        id=f"{edge_id}_lbl",
        value=padded_label,
        style=lbl_style,
        vertex="1",
        connectable="0",
        parent=edge_id,
    )
    l_geo = ET.SubElement(lbl_cell, "mxGeometry", x=str(label_rel_x), relative="1")
    l_geo.set("as", "geometry")
    off = ET.SubElement(l_geo, "mxPoint", x=str(label_offset[0]), y=str(label_offset[1]))
    off.set("as", "offset")


def add_all_relationships(root: ET.Element) -> None:
    # 1. auth.users (1) -> public.profiles (1)
    add_relationship_edge(
        root,
        "rel_auth_profiles",
        "tbl_auth_users",
        "tbl_profiles",
        "ERmandOne",
        "ERmandOne",
        0.5,
        1.0,
        0.5,
        0.0,
        "1:1  •  ON DELETE CASCADE",
    )

    # 2. auth.users (0..1) -> storage.objects (0..N)
    add_relationship_edge(
        root,
        "rel_auth_storage",
        "tbl_auth_users",
        "tbl_storage_objects",
        "ERzeroToOne",
        "ERzeroToMany",
        1.0,
        0.22,
        0.0,
        0.58,
        '0..1 : 0..N<br/><span style="font-size:8.5px;font-weight:600;color:#475569;">owner (SET NULL)</span>',
        points=[(550, 148), (550, 220)],
    )

    # 3. storage.buckets (1) -> storage.objects (0..N)
    add_relationship_edge(
        root,
        "rel_buckets_objects",
        "tbl_storage_buckets",
        "tbl_storage_objects",
        "ERmandOne",
        "ERzeroToMany",
        0.0,
        0.29,
        1.0,
        0.34,
        '1 : 0..N<br/><span style="font-size:8.5px;font-weight:600;color:#475569;">bucket_id</span>',
        points=[(1210, 148), (1210, 172)],
        label_offset=(0, -36),
    )

    # 4. storage.objects (0..1) -> public.diagnostic_scans (1) [logical dashed]
    add_relationship_edge(
        root,
        "rel_storage_scans",
        "tbl_storage_objects",
        "tbl_diagnostic_scans",
        "ERzeroToOne",
        "ERmandOne",
        0.5,
        1.0,
        0.5,
        0.0,
        "0..1 : 1  •  storage_path (logical)",
        dashed=True,
    )

    # 5. public.profiles (0..1) -> public.diagnostic_scans (0..N)
    add_relationship_edge(
        root,
        "rel_profiles_scans",
        "tbl_profiles",
        "tbl_diagnostic_scans",
        "ERzeroToOne",
        "ERzeroToMany",
        1.0,
        0.22,
        0.0,
        0.116,
        '0..1 : 0..N<br/><span style="font-size:8.5px;font-weight:600;color:#475569;">SET NULL</span>',
        points=[(550, 440), (550, 464)],
        label_offset=(0, -36),
    )

    # 6. public.diagnostic_scans (1) -> public.admin_scan_reviews (0..1)
    add_relationship_edge(
        root,
        "rel_scans_reviews",
        "tbl_diagnostic_scans",
        "tbl_scan_reviews",
        "ERmandOne",
        "ERzeroToOne",
        1.0,
        0.075,
        0.0,
        0.274,
        '1 : 0..1<br/><span style="font-size:8.5px;font-weight:600;color:#475569;">CASCADE</span>',
        points=[(1210, 440), (1210, 464)],
        label_offset=(0, -36),
    )

    # 7. public.profiles (1) -> public.admin_audit_logs (0..N)
    add_relationship_edge(
        root,
        "rel_profiles_audit",
        "tbl_profiles",
        "tbl_audit_logs",
        "ERmandOne",
        "ERzeroToMany",
        0.5,
        1.0,
        0.5,
        0.0,
        "1 : 0..N  •  ON DELETE RESTRICT",
    )

    # 8. public.profiles (1) -> public.admin_scan_reviews (0..N) via bottom corridor
    add_relationship_edge(
        root,
        "rel_profiles_reviews",
        "tbl_profiles",
        "tbl_scan_reviews",
        "ERmandOne",
        "ERzeroToMany",
        1.0,
        0.82,
        0.0,
        0.371,
        "reviewer_id  •  1 : 0..N  •  ON DELETE RESTRICT",
        points=[(550, 560), (550, 1020), (1210, 1020), (1210, 488)],
        label_rel_x=0.0,
    )


def add_notation_card(root: ET.Element) -> None:
    card_id = "card_notation"
    card_style = (
        "swimlane;startSize=28;collapsible=0;rounded=1;arcSize=4;"
        "fillColor=#1E293B;swimlaneFillColor=#F8FAFC;strokeColor=#94A3B8;strokeWidth=1.5;"
        "fontFamily=Arial,Helvetica,sans-serif;fontSize=11;fontStyle=1;fontColor=#FFFFFF;"
        "align=left;spacingLeft=12;html=0;"
    )
    add_vertex(
        root,
        card_id,
        "CROW'S FOOT NOTATION KEY (IE / MARTIN)",
        card_style,
        28,
        958,
        470,
        202,
    )

    glyph_rows: list[tuple[str, str, bool]] = [
        ("ERmandOne", "Mandatory One (1)", False),
        ("ERzeroToOne", "Optional One (0..1)", False),
        ("ERzeroToMany", "Zero or Many (0..N)", False),
        ("ERoneToMany", "One or Many (1..N)", False),
        ("none", "Logical Reference (storage_path)", True),
    ]
    for i, (arrow, label, is_dashed) in enumerate(glyph_rows):
        gy = 50 + i * 28
        stroke = "#475569" if is_dashed else "#0F172A"
        dash_str = "dashed=1;dashPattern=5 3;" if is_dashed else ""
        edge_style = (
            f"edgeStyle=none;html=0;startArrow=none;endArrow={arrow};endFill=0;"
            f"endSize=10;strokeWidth=2;strokeColor={stroke};{dash_str}"
        )
        e_cell = ET.SubElement(
            root,
            "mxCell",
            id=f"not_edge_{i + 1}",
            value="",
            style=edge_style,
            edge="1",
            parent=card_id,
        )
        e_geo = ET.SubElement(e_cell, "mxGeometry", relative="1")
        e_geo.set("as", "geometry")
        ET.SubElement(e_geo, "mxPoint", x="14", y=str(gy)).set("as", "sourcePoint")
        ET.SubElement(e_geo, "mxPoint", x="60", y=str(gy)).set("as", "targetPoint")

        lbl_color = "#475569" if is_dashed else "#1E293B"
        add_vertex(
            root,
            f"not_lbl_{i + 1}",
            label,
            f"text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;"
            f"fontFamily=Arial,Helvetica,sans-serif;fontSize=10.5;fontStyle=1;"
            f"fontColor={lbl_color};html=0;",
            72,
            40 + i * 28,
            185,
            20,
            parent=card_id,
        )

    key_legend = [
        ("PK", "Primary Key"),
        ("FK", "Foreign Key"),
        ("UQ", "Unique Constraint"),
        ("CHK", "CHECK Constraint"),
        ("REF", "Logical Bucket Key"),
    ]
    for i, (kb, klbl) in enumerate(key_legend):
        bfill, btxt, bbrd = BADGE_STYLES[kb]
        add_vertex(
            root,
            f"not_badge_{i + 1}",
            kb,
            f"shape=rectangle;rounded=1;arcSize=20;fillColor={bfill};strokeColor={bbrd};"
            f"strokeWidth=1;fontFamily=Arial,Helvetica,sans-serif;fontSize=9;fontStyle=1;"
            f"fontColor={btxt};align=center;verticalAlign=middle;html=0;",
            264,
            41 + i * 28,
            44,
            18,
            parent=card_id,
        )
        add_vertex(
            root,
            f"not_klbl_{i + 1}",
            klbl,
            "text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;"
            "fontFamily=Arial,Helvetica,sans-serif;fontSize=10.5;fontStyle=1;"
            "fontColor=#1E293B;html=0;",
            316,
            40 + i * 28,
            144,
            20,
            parent=card_id,
        )


def add_governance_card(root: ET.Element) -> None:
    card_id = "card_governance"
    card_style = (
        "swimlane;startSize=30;collapsible=0;rounded=1;arcSize=3;"
        "fillColor=#14532D;swimlaneFillColor=#F0FDF4;strokeColor=#86EFAC;strokeWidth=1.5;"
        "fontFamily=Arial,Helvetica,sans-serif;fontSize=11;fontStyle=1;fontColor=#FFFFFF;"
        "align=left;spacingLeft=12;html=0;"
    )
    add_vertex(
        root,
        card_id,
        "POSTGRESQL 17 GOVERNANCE & INDEXES (ADR-0032)",
        card_style,
        1262,
        688,
        470,
        296,
    )

    gov_sections: list[tuple[str, list[str], int, int]] = [
        (
            "Row-Level Security (RLS)",
            [
                "SECURITY DEFINER helpers: is_admin(), is_active_user()",
                "Suspended users blocked; self-elevation of role/status denied",
            ],
            38,
            48,
        ),
        (
            "Immutability Triggers",
            [
                "trg_diagnostic_scans_immutable: clients update archived_by_user only",
                "trg_admin_audit_logs_immutable: blocks UPDATE / DELETE for all roles",
            ],
            90,
            48,
        ),
        (
            "Auth Sync Trigger",
            [
                "on_auth_user_created -> handle_new_user() defaults to 'urban_farmer'",
            ],
            142,
            34,
        ),
        (
            "Partial Hot-Path Indexes",
            [
                "idx_scans_active_user_created (WHERE archived_by_user = false)",
                "idx_scans_surveillance_created (WHERE NOT is_ood AND NOT mismatch)",
            ],
            180,
            48,
        ),
        (
            "Storage Hardening (scan-images)",
            [
                "5 MB limit, public = true reads, uid-scoped INSERT, zero client DELETE",
            ],
            234,
            34,
        ),
    ]

    for idx, (hdr, bullets, sec_y, sec_h) in enumerate(gov_sections):
        bullets_html = "".join(
            f'<div style="margin-left:8px;font-size:10px;font-weight:500;color:#1E293B;line-height:1.45;">• {html.escape(b)}</div>'
            for b in bullets
        )
        sec_html = (
            f'<div style="font-size:10.8px;font-weight:700;color:#14532D;line-height:1.35;">{html.escape(hdr)}</div>'
            f"{bullets_html}"
        )
        add_vertex(
            root,
            f"gov_sec_{idx + 1}",
            sec_html,
            "text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;"
            "fontFamily=Arial,Helvetica,sans-serif;html=1;whiteSpace=wrap;",
            14,
            sec_y,
            444,
            sec_h,
            parent=card_id,
        )


def add_summary_card(root: ET.Element) -> None:
    card_id = "card_summary"
    card_style = (
        "swimlane;startSize=26;collapsible=0;rounded=1;arcSize=5;"
        "fillColor=#334155;swimlaneFillColor=#F8FAFC;strokeColor=#94A3B8;strokeWidth=1.5;"
        "fontFamily=Arial,Helvetica,sans-serif;fontSize=11;fontStyle=1;fontColor=#FFFFFF;"
        "align=left;spacingLeft=12;html=0;"
    )
    add_vertex(
        root,
        card_id,
        "PHYSICAL REFERENTIAL INTEGRITY & CARDINALITY MATRIX (6 PHYSICAL FKs + 1 LOGICAL STORAGE REF)",
        card_style,
        602,
        1054,
        1130,
        106,
    )

    matrix_cells = [
        ("auth.users -> public.profiles", "1:1  |  id PK/FK  |  ON DELETE CASCADE"),
        ("auth.users -> storage.objects", "0..1:0..N  |  owner  |  ON DELETE SET NULL"),
        ("storage.buckets -> storage.objects", "1:0..N  |  bucket_id  |  FK Hardened"),
        ("public.profiles -> diagnostic_scans", "0..1:0..N  |  user_id  |  ON DELETE SET NULL"),
        ("diagnostic_scans -> scan_reviews", "1:0..1  |  scan_id UQ  |  ON DELETE CASCADE"),
        ("public.profiles -> admin_scan_reviews", "1:0..N  |  reviewer_id  |  ON DELETE RESTRICT"),
        ("public.profiles -> admin_audit_logs", "1:0..N  |  actor_id  |  ON DELETE RESTRICT"),
        ("storage.objects -> diagnostic_scans", "0..1:1  |  storage_path  |  Logical Ref"),
    ]
    for i, (rel, rule) in enumerate(matrix_cells):
        col_i = i % 4
        row_i = i // 4
        mx = 14 + col_i * 278
        my = 32 + row_i * 34
        cell_html = (
            f'<div style="font-family:Consolas,Courier New,monospace;font-size:9.6px;'
            f'font-weight:700;color:#0F172A;line-height:1.3;">{html.escape(rel)}</div>'
            f'<div style="font-family:Arial,Helvetica,sans-serif;font-size:9.3px;'
            f'font-weight:500;color:#475569;line-height:1.35;">{html.escape(rule)}</div>'
        )
        add_vertex(
            root,
            f"sum_cell_{i + 1}",
            cell_html,
            "text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;"
            "html=1;whiteSpace=wrap;",
            mx,
            my,
            270,
            30,
            parent=card_id,
        )


def build_mxfile() -> ET.Element:
    mxfile = ET.Element(
        "mxfile",
        host="app.diagrams.net",
        modified="2026-11-26T09:58:00.000Z",
        agent="CropLens Fig2 Physical ERD DrawIO Generator",
        version="24.0.0",
        type="device",
    )
    diagram = ET.SubElement(
        mxfile,
        "diagram",
        id="fig2-physical-erd-crows-foot",
        name="Physical ERD (Crow's Foot)",
    )
    model = ET.SubElement(
        diagram,
        "mxGraphModel",
        dx="1760",
        dy="1185",
        grid="1",
        gridSize="10",
        guides="1",
        tooltips="1",
        connect="1",
        arrows="1",
        fold="1",
        page="1",
        pageScale="1",
        pageWidth="1760",
        pageHeight="1185",
        background="#FFFFFF",
        math="0",
        shadow="0",
    )
    root = ET.SubElement(model, "root")
    ET.SubElement(root, "mxCell", id="0")
    ET.SubElement(root, "mxCell", id="1", parent="0")

    add_header_bar(root)
    for spec in TABLES:
        add_entity_table(root, spec)
    add_all_relationships(root)
    add_notation_card(root)
    add_governance_card(root)
    add_summary_card(root)

    return mxfile


def validate_drawio(path: Path) -> None:
    tree = ET.parse(path)
    root = tree.getroot()
    cells = root.findall(".//mxCell")
    ids = [c.get("id") for c in cells]
    assert all(ids), "Every mxCell must have a non-empty id"
    assert len(ids) == len(set(ids)), "Duplicate mxCell IDs found"

    id_set = set(ids)
    for c in cells:
        parent = c.get("parent")
        if parent is not None:
            assert parent in id_set, f"Missing parent {parent} on {c.get('id')}"
        if c.get("edge") == "1":
            src = c.get("source")
            tgt = c.get("target")
            if src is not None:
                assert src in id_set, f"Missing source {src} on {c.get('id')}"
            if tgt is not None:
                assert tgt in id_set, f"Missing target {tgt} on {c.get('id')}"

    table_ids = [str(t["id"]) for t in TABLES]
    for tid in table_ids:
        assert tid in id_set, f"Missing table {tid}"

    row_count = sum(
        1 for c in cells if "shape=tableRow" in (c.get("style") or "")
    )
    assert row_count == 66, f"Expected 66 tableRow cells, found {row_count}"

    rel_edges = [
        c for c in cells if c.get("edge") == "1" and (c.get("id") or "").startswith("rel_")
    ]
    assert len(rel_edges) == 8, f"Expected 8 relationship edges, found {len(rel_edges)}"

    for card in ("card_notation", "card_governance", "card_summary"):
        assert card in id_set, f"Missing reference card {card}"

    print(
        f"[OK] Validated {path}: {len(cells)} cells, 7 tables, {row_count} rows, "
        f"{len(rel_edges)} relationships, 3 reference cards ({os.path.getsize(path):,} bytes)"
    )


def main() -> None:
    mxfile = build_mxfile()
    tree = ET.ElementTree(mxfile)
    ET.indent(tree, space="  ", level=0)
    OUT_DRAWIO.parent.mkdir(parents=True, exist_ok=True)
    tree.write(OUT_DRAWIO, encoding="utf-8", xml_declaration=True)
    validate_drawio(OUT_DRAWIO)


if __name__ == "__main__":
    main()
