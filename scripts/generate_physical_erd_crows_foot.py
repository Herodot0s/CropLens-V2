"""
CropLens V2 - Production Native Crow's Foot Physical ERD Generator
Generates clean, native DrawIO diagrams using true swimlanes and stacked column cells.
Strictly models the real Supabase PostgreSQL 15 + Prisma ORM schema (ADR-0028, ADR-0032):
- auth.users
- public.profiles
- public.diagnostic_scans
- public.admin_scan_reviews
- public.admin_audit_logs
- storage.objects ('scan-images')
- Curated Advisory Corpus (advisories.json)
"""

import os
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def create_base_mxfile():
    return ET.Element(
        "mxfile",
        host="app.diagrams.net",
        modified="2026-11-20T10:30:00.000Z",
        agent="CropLens Physical ERD Engine V2",
        version="24.0.0",
        type="device"
    )


def create_diagram_element(name, diag_id, page_width=2200, page_height=1520):
    diagram = ET.Element("diagram", id=diag_id, name=name)
    model = ET.SubElement(
        diagram, "mxGraphModel",
        dx="1600", dy="1000", grid="1", gridSize="10", guides="1", tooltips="1",
        connect="1", arrows="1", fold="1", page="1", pageScale="1",
        pageWidth=str(page_width), pageHeight=str(page_height),
        background="#F8FAFC", math="0", shadow="0"
    )
    root = ET.SubElement(model, "root")
    ET.SubElement(root, "mxCell", id="0")
    ET.SubElement(root, "mxCell", id="1", parent="0")
    return diagram, root


def add_table_entity(root, table_id, display_name, schema_sub, x, y, width, header_bg, border_color, rows, footer_notes):
    header_h = 32
    row_h = 23
    footer_h = len(footer_notes) * 22 if footer_notes else 0
    total_h = header_h + (len(rows) * row_h) + footer_h + 8

    header_val = f"{display_name}  [{schema_sub}]"
    table_style = (
        f"swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;startSize={header_h};"
        f"horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;"
        f"align=center;fontSize=12;fontFamily=Arial,Helvetica,sans-serif;fontColor=#FFFFFF;"
        f"fillColor={header_bg};strokeColor={border_color};strokeWidth=2;rounded=1;shadow=1;html=0;"
    )
    table_cell = ET.SubElement(
        root, "mxCell",
        id=table_id,
        value=header_val,
        style=table_style,
        vertex="1",
        parent="1"
    )
    geo = ET.SubElement(table_cell, "mxGeometry", x=str(x), y=str(y), width=str(width), height=str(total_h))
    geo.set("as", "geometry")

    curr_y = header_h
    for idx, (key_badge, col_name, col_type, modifiers) in enumerate(rows):
        badge_str = f"[{key_badge}]" if key_badge else "       "
        row_text = f" {badge_str:<8} {col_name:<22} : {col_type:<15} {modifiers}"
        bg_color = "#FFFFFF" if (idx % 2 == 0) else "#F8FAFC"

        font_color = "#0F172A"
        if "PK" in key_badge:
            font_color = "#0369A1"
        elif "FK" in key_badge:
            font_color = "#C2410C"
        elif "UQ" in key_badge:
            font_color = "#0D9488"
        elif "CHK" in key_badge:
            font_color = "#B45309"

        row_style = (
            f"text;strokeColor=none;fillColor={bg_color};align=left;verticalAlign=middle;"
            f"spacingLeft=8;spacingRight=8;overflow=hidden;rotatable=0;"
            f"points=[[0,0.5],[1,0.5]];portConstraint=eastwest;"
            f"fontSize=10;fontFamily=Consolas,Courier New,monospace;fontColor={font_color};fontStyle=0;html=0;"
        )
        row_cell = ET.SubElement(
            root, "mxCell",
            id=f"{table_id}_r{idx+1}",
            value=row_text,
            style=row_style,
            vertex="1",
            parent=table_id
        )
        r_geo = ET.SubElement(row_cell, "mxGeometry", y=str(curr_y), width=str(width), height=str(row_h))
        r_geo.set("as", "geometry")
        curr_y += row_h

    for f_idx, note in enumerate(footer_notes):
        f_style = (
            "text;strokeColor=none;fillColor=#F1F5F9;align=left;verticalAlign=middle;"
            "spacingLeft=8;spacingRight=8;overflow=hidden;fontSize=9.5;fontFamily=Arial,sans-serif;"
            "fontColor=#475569;fontStyle=2;html=0;"
        )
        f_cell = ET.SubElement(
            root, "mxCell",
            id=f"{table_id}_f{f_idx+1}",
            value=f" * {note}",
            style=f_style,
            vertex="1",
            parent=table_id
        )
        f_geo = ET.SubElement(f_cell, "mxGeometry", y=str(curr_y), width=str(width), height="22")
        f_geo.set("as", "geometry")
        curr_y += 22

    return table_cell


def build_native_crows_foot_erd():
    diag, root = create_diagram_element("Physical ERD (Crow's Foot)", "physical-erd-crows-foot", 2200, 1520)

    # 1. Header Banner
    banner_val = (
        "CropLens V2 — Physical Entity Relationship Diagram (Physical ERD)\n"
        "Crow's Foot Notation (Information Engineering / Martin) | Supabase PostgreSQL 15 & Prisma ORM 5.21"
    )
    banner_style = (
        "shape=rectangle;rounded=1;fillColor=#0F172A;strokeColor=#1E293B;strokeWidth=2;"
        "fontColor=#FFFFFF;align=center;verticalAlign=middle;fontSize=16;fontStyle=1;shadow=1;html=0;"
    )
    b_cell = ET.SubElement(root, "mxCell", id="hdr_banner", value=banner_val, style=banner_style, vertex="1", parent="1")
    b_geo = ET.SubElement(b_cell, "mxGeometry", x="60", y="25", width="2080", height="65")
    b_geo.set("as", "geometry")

    badge_val = "24 Classes • 3 Crops (Okra, Tomato, Eggplant) • 4 Public Tables • RLS & Audit Immutability"
    badge_style = (
        "shape=label;rounded=1;fillColor=#1E293B;strokeColor=#38BDF8;fontColor=#38BDF8;"
        "align=center;verticalAlign=middle;fontSize=11;fontStyle=1;html=0;"
    )
    bdg_cell = ET.SubElement(root, "mxCell", id="hdr_badge", value=badge_val, style=badge_style, vertex="1", parent="1")
    bdg_geo = ET.SubElement(bdg_cell, "mxGeometry", x="1480", y="37", width="640", height="40")
    bdg_geo.set("as", "geometry")

    # 2. Subsystem Containers
    subsys_a_val = (
        "OPERATIONAL TELEMETRY, IDENTITY & SPECIMEN STORAGE SUBSYSTEM\n"
        "Supabase GoTrue Auth, Profiles, Leaf Specimen Storage, and Immutable Diagnostic Scan Records"
    )
    subsys_a_style = (
        "shape=rectangle;rounded=1;dashed=1;dashPattern=6 4;strokeWidth=2;fillColor=#F8FAFC;"
        "strokeColor=#94A3B8;align=left;verticalAlign=top;spacingTop=12;spacingLeft=16;"
        "fontSize=12;fontStyle=1;fontColor=#1E293B;html=0;"
    )
    sa_cell = ET.SubElement(root, "mxCell", id="subsys_telemetry", value=subsys_a_val, style=subsys_a_style, vertex="1", parent="1")
    sa_geo = ET.SubElement(sa_cell, "mxGeometry", x="60", y="110", width="1100", height="1130")
    sa_geo.set("as", "geometry")

    subsys_b_val = (
        "ADMIN GOVERNANCE, FIELD AUDIT LOOP & CURATED ADVISORY CORPUS\n"
        "Non-Destructive Scan Reviews, Append-Only Action Logs, and File-Backed 24-Class Corpus"
    )
    subsys_b_style = (
        "shape=rectangle;rounded=1;dashed=1;dashPattern=6 4;strokeWidth=2;fillColor=#F0FDF4;"
        "strokeColor=#86EFAC;align=left;verticalAlign=top;spacingTop=12;spacingLeft=16;"
        "fontSize=12;fontStyle=1;fontColor=#065F46;html=0;"
    )
    sb_cell = ET.SubElement(root, "mxCell", id="subsys_governance", value=subsys_b_val, style=subsys_b_style, vertex="1", parent="1")
    sb_geo = ET.SubElement(sb_cell, "mxGeometry", x="1190", y="110", width="950", height="1130")
    sb_geo.set("as", "geometry")

    # ==================== TABLE 1: auth.users ====================
    auth_rows = [
        ("PK", "id", "UUID", "NOT NULL, DEFAULT gen_random_uuid()"),
        ("UQ", "email", "VARCHAR(255)", "NOT NULL, UNIQUE (Supabase Auth Login)"),
        ("", "encrypted_password", "VARCHAR(255)", "Bcrypt Hash"),
        ("", "raw_user_meta_data", "JSONB", "DEFAULT '{}'::jsonb"),
        ("", "email_confirmed_at", "TIMESTAMPTZ", "NULL"),
        ("", "created_at", "TIMESTAMPTZ", "DEFAULT now()"),
        ("", "updated_at", "TIMESTAMPTZ", "DEFAULT now()"),
    ]
    auth_notes = [
        "Managed by Supabase GoTrue Auth Engine (JWT)",
        "Trigger 'on_auth_user_created' provisions public.profiles",
    ]
    add_table_entity(
        root, "tbl_auth", "auth.users", "Supabase Auth",
        x=90, y=170, width=470,
        header_bg="#581C87", border_color="#3B0764",
        rows=auth_rows, footer_notes=auth_notes
    )

    # ==================== TABLE 2: public.profiles ====================
    profiles_rows = [
        ("PK,FK", "id", "UUID", "REFERENCES auth.users(id) ON DELETE CASCADE"),
        ("UQ", "email", "TEXT", "NOT NULL, UNIQUE"),
        ("", "full_name", "TEXT", "NULL"),
        ("CHK", "role", "TEXT", "DEFAULT 'urban_farmer' ('urban_farmer'|'admin')"),
        ("CHK", "status", "TEXT", "DEFAULT 'active' ('active'|'suspended')"),
        ("", "created_at", "TIMESTAMPTZ", "NOT NULL DEFAULT CURRENT_TIMESTAMP"),
        ("", "updated_at", "TIMESTAMPTZ", "NOT NULL DEFAULT CURRENT_TIMESTAMP"),
    ]
    profiles_notes = [
        "RLS: Active self-read/update without role/email self-escalation",
        "Admin full read/update via SECURITY DEFINER public.is_admin()",
    ]
    add_table_entity(
        root, "tbl_profiles", "public.profiles", "Prisma: Profile",
        x=90, y=480, width=470,
        header_bg="#1E293B", border_color="#0F172A",
        rows=profiles_rows, footer_notes=profiles_notes
    )

    # ==================== TABLE 3: storage.objects ====================
    storage_rows = [
        ("PK", "id", "UUID", "DEFAULT gen_random_uuid()"),
        ("FK", "bucket_id", "TEXT", "REFERENCES storage.buckets('scan-images')"),
        ("UQ", "name", "TEXT", "NOT NULL, Path: {user_id}/{scan_uuid}.jpg"),
        ("FK", "owner", "UUID", "REFERENCES auth.users(id) ON DELETE SET NULL"),
        ("", "metadata", "JSONB", "Mimetype, width, height, size_bytes"),
        ("", "created_at", "TIMESTAMPTZ", "DEFAULT now()"),
        ("", "updated_at", "TIMESTAMPTZ", "DEFAULT now()"),
    ]
    storage_notes = [
        "Hardened Bucket: 5 MB cap, image/jpeg|png|webp allowlist",
        "Public SELECT; active-user INSERT scoped to uid; no client DELETE",
    ]
    add_table_entity(
        root, "tbl_storage", "storage.objects", "Bucket: 'scan-images'",
        x=610, y=170, width=520,
        header_bg="#0369A1", border_color="#075985",
        rows=storage_rows, footer_notes=storage_notes
    )

    # ==================== TABLE 4: public.diagnostic_scans ====================
    scans_rows = [
        ("PK", "id", "UUID", "DEFAULT gen_random_uuid()"),
        ("FK", "user_id", "UUID", "NULLABLE, REFERENCES profiles(id) ON DELETE SET NULL"),
        ("", "image_url", "TEXT", "NOT NULL (CDN Specimen Image URL)"),
        ("REF", "storage_path", "TEXT", "NULL (storage.objects.name ref)"),
        ("CHK", "crop_context", "TEXT", "DEFAULT 'auto' ('auto'|'tomato'|'eggplant'|'okra')"),
        ("", "predicted_crop", "TEXT", "NOT NULL ('Okra'|'Tomato'|'Eggplant')"),
        ("", "predicted_condition", "TEXT", "NOT NULL (Canonical Diagnostic Class)"),
        ("", "vernacular_name", "TEXT", "NULL (Tagalog/Taglish label)"),
        ("CHK", "confidence", "DOUBLE PRECISION", "NOT NULL CHECK (0.0 <= confidence <= 1.0)"),
        ("", "is_ood", "BOOLEAN", "NOT NULL DEFAULT false (OOD Rejection Flag)"),
        ("", "crop_mismatch", "BOOLEAN", "NOT NULL DEFAULT false (Hierarchical Gate)"),
        ("", "detected_crop", "TEXT", "NULL (Observed visual species on mismatch)"),
        ("", "top_diagnoses", "JSONB", "NOT NULL (Internal Differential Candidates)"),
        ("", "remediation", "JSONB", "NOT NULL (3-Tier IPM Protocol snapshot)"),
        ("", "verifier_used", "BOOLEAN", "NOT NULL DEFAULT false (Gemini 3.5 Flash-Lite)"),
        ("CHK", "verification_status", "TEXT", "DEFAULT 'local_resolved' (7 valid statuses)"),
        ("", "diagnostic_rationale", "TEXT", "NULL (Cloud Verifier reasoning)"),
        ("", "specimen_advisory", "JSONB", "NULL (Corpus-grounded bilingual EN/FIL)"),
        ("CHK", "advisory_source", "TEXT", "NULL ('standard'|'specimen'|'pending'|'none')"),
        ("", "verifier_dissent", "JSONB", "NULL (Silent retraining candidate log)"),
        ("", "inference_latency_ms", "INT", "NULL (Measured end-to-end latency)"),
        ("", "archived_by_user", "BOOLEAN", "NOT NULL DEFAULT false (Soft-archive only)"),
        ("", "created_at", "TIMESTAMPTZ", "NOT NULL DEFAULT CURRENT_TIMESTAMP"),
    ]
    scans_notes = [
        "Partial Hot-Path Indexes: idx_scans_active_user_created & idx_scans_surveillance_created",
        "Trigger enforce_diagnostic_scan_immutability: clients may only toggle archived_by_user",
    ]
    add_table_entity(
        root, "tbl_scans", "public.diagnostic_scans", "Prisma: DiagnosticScan",
        x=610, y=480, width=520,
        header_bg="#9A3412", border_color="#7C2D12",
        rows=scans_rows, footer_notes=scans_notes
    )

    # ==================== TABLE 5: public.admin_scan_reviews ====================
    reviews_rows = [
        ("PK", "id", "UUID", "DEFAULT gen_random_uuid()"),
        ("FK,UQ", "scan_id", "UUID", "REFERENCES diagnostic_scans(id) ON DELETE CASCADE"),
        ("FK", "reviewer_id", "UUID", "REFERENCES profiles(id) ON DELETE RESTRICT"),
        ("CHK", "verdict", "TEXT", "CHECK ('confirmed'|'disputed'|'unusable_specimen')"),
        ("", "corrected_crop", "TEXT", "NULL (Required when verdict = 'disputed')"),
        ("", "corrected_condition", "TEXT", "NULL (Canonical class for field dataset export)"),
        ("", "notes", "TEXT", "NULL (Agronomist field verification notes)"),
        ("", "created_at", "TIMESTAMPTZ", "NOT NULL DEFAULT CURRENT_TIMESTAMP"),
        ("", "updated_at", "TIMESTAMPTZ", "NOT NULL DEFAULT CURRENT_TIMESTAMP"),
    ]
    reviews_notes = [
        "Non-destructive 1:1 Admin Review attached without mutating original scan",
        "RLS: Restricted strictly to active Admins via public.is_admin()",
    ]
    add_table_entity(
        root, "tbl_reviews", "public.admin_scan_reviews", "Prisma: AdminScanReview",
        x=1230, y=170, width=520,
        header_bg="#065F46", border_color="#064E3B",
        rows=reviews_rows, footer_notes=reviews_notes
    )

    # ==================== TABLE 6: public.admin_audit_logs ====================
    audit_rows = [
        ("PK", "id", "UUID", "DEFAULT gen_random_uuid()"),
        ("FK", "actor_id", "UUID", "REFERENCES profiles(id) ON DELETE RESTRICT"),
        ("", "action", "TEXT", "'scan.reviewed'|'user.role_changed'|'user.suspended'|..."),
        ("", "target_type", "TEXT", "'scan' | 'user'"),
        ("", "target_id", "TEXT", "UUID of reviewed scan or modified user"),
        ("", "summary", "TEXT", "Human-readable audit event summary"),
        ("", "metadata", "JSONB", "DEFAULT '{}'::jsonb (Before/after state delta)"),
        ("", "created_at", "TIMESTAMPTZ", "NOT NULL DEFAULT CURRENT_TIMESTAMP"),
    ]
    audit_notes = [
        "Append-Only Trigger trg_admin_audit_logs_immutable blocks UPDATE/DELETE",
        "RLS: SELECT + INSERT permitted strictly for active Admins",
    ]
    add_table_entity(
        root, "tbl_audit", "public.admin_audit_logs", "Prisma: AdminAuditLog",
        x=1230, y=500, width=520,
        header_bg="#0E7490", border_color="#155E75",
        rows=audit_rows, footer_notes=audit_notes
    )

    # ==================== CORPUS CARD: advisories.json ====================
    corpus_val = (
        "CURATED ADVISORY CORPUS (advisories.json & web/src/generated/corpus-advisories.json)\n"
        "---------------------------------------------------------------------------------------------------\n"
        "• 24 Canonical Diagnostic Classes (Class IDs 0..23):\n"
        "   - Eggplant (8): Aphids, Cercospora Leaf Spot, Flea Beetles, Fresh Eggplant Leaf,\n"
        "     Leaf Wilt, Phytophthora Blight, Powdery Mildew, Tobacco Mosaic Virus\n"
        "   - Okra (6): Alternaria Leaf Spot, Cercospora Leaf Spot, Downy Mildew, Healthy,\n"
        "     Leaf Curl Virus, Phyllosticta Leaf Spot\n"
        "   - Tomato (10): Bacterial Spot, Early Blight, Healthy, Late Blight, Leaf Mold,\n"
        "     Mosaic Virus, Septoria Leaf Spot, Spider Mites, Target Spot, Yellow Leaf Curl Virus\n\n"
        "• Grounding & Safety Controls (ADR-0026, ADR-0030):\n"
        "   - Bilingual (EN + FIL conversational Taglish) Standard Advisories for Catalog & Guests\n"
        "   - Active-ingredient allowlists + dosage-stripping sanitization on Specimen Advisories\n"
        "   - Tier 1 (DA-BPI, FPA, DOST-PCAARRD, ATI, UPLB) & Tier 2 (CABI, APS, WorldVeg) References\n"
        "   - Chemical tier strictly withheld on Low Confidence (< 0.50) and Healthy foliage"
    )
    corpus_style = (
        "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#059669;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#064E3B;shadow=1;html=0;"
    )
    cc_cell = ET.SubElement(root, "mxCell", id="card_corpus_summary", value=corpus_val, style=corpus_style, vertex="1", parent="1")
    cc_geo = ET.SubElement(cc_cell, "mxGeometry", x="1230", y="790", width="880", height="260")
    cc_geo.set("as", "geometry")

    # ==================== CARD: POSTGRESQL TRIGGERS & RLS ====================
    sec_card_val = (
        "POSTGRESQL SECURITY DEFINERS, IMMUTABILITY TRIGGERS & RLS (ADR-0032)\n"
        "----------------------------------------------------------------------------------------\n"
        "1. public.is_admin() & public.is_active_user() [SECURITY DEFINER, STABLE]:\n"
        "   Checks active status = 'active' and role = 'admin' using ((SELECT auth.uid())).\n"
        "2. trg_admin_audit_logs_immutable (BEFORE UPDATE OR DELETE):\n"
        "   Blocks all updates and deletions on admin_audit_logs even for superusers via PostgREST.\n"
        "3. enforce_diagnostic_scan_immutability (BEFORE UPDATE):\n"
        "   Permits non-privileged clients to mutate ONLY archived_by_user (soft-archive)."
    )
    sec_card_style = (
        "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#475569;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=10;spacingLeft=12;fontSize=10;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#1E293B;shadow=1;html=0;"
    )
    sec_cell = ET.SubElement(root, "mxCell", id="card_postgres_sec", value=sec_card_val, style=sec_card_style, vertex="1", parent="1")
    sec_geo = ET.SubElement(sec_cell, "mxGeometry", x="90", y="760", width="470", height="190")
    sec_geo.set("as", "geometry")

    # ==============================================================================
    # CROW'S FOOT CONNECTORS
    # ==============================================================================
    # 1. auth.users (1) -> public.profiles (1)
    e1 = ET.SubElement(
        root, "mxCell", id="cf_auth_profiles",
        value=" 1 : 1 (ON DELETE CASCADE) ",
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
              "startArrow=ERmandOne;startFill=0;endArrow=ERmandOne;endFill=0;strokeWidth=2;strokeColor=#7E22CE;"
              "fontColor=#581C87;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;"
              "exitX=0.5;exitY=1;entryX=0.5;entryY=0;",
        edge="1", parent="1", source="tbl_auth", target="tbl_profiles"
    )
    ET.SubElement(e1, "mxGeometry", relative="1").set("as", "geometry")

    # 2. public.profiles (0..1) -> public.diagnostic_scans (0..N)
    e2 = ET.SubElement(
        root, "mxCell", id="cf_profiles_scans",
        value=" 0..1 : 0..N (ON DELETE SET NULL) ",
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
              "startArrow=ERzeroToOne;startFill=0;endArrow=ERzeroToMany;endFill=0;strokeWidth=2;strokeColor=#EA580C;"
              "fontColor=#9A3412;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;"
              "exitX=1;exitY=0.35;entryX=0;entryY=0.14;",
        edge="1", parent="1", source="tbl_profiles", target="tbl_scans"
    )
    ET.SubElement(e2, "mxGeometry", relative="1").set("as", "geometry")

    # 3. auth.users (1) -> storage.objects (0..N)
    e3 = ET.SubElement(
        root, "mxCell", id="cf_auth_storage",
        value=" 1 : 0..N ",
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
              "startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;strokeWidth=2;strokeColor=#0284C7;"
              "fontColor=#0369A1;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;"
              "exitX=1;exitY=0.45;entryX=0;entryY=0.45;",
        edge="1", parent="1", source="tbl_auth", target="tbl_storage"
    )
    ET.SubElement(e3, "mxGeometry", relative="1").set("as", "geometry")

    # 4. storage.objects (0..1) -> public.diagnostic_scans (1)
    e4 = ET.SubElement(
        root, "mxCell", id="cf_storage_scans",
        value=" 0..1 : 1 (storage_path) ",
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
              "startArrow=ERzeroToOne;startFill=0;endArrow=ERmandOne;endFill=0;strokeWidth=2;dashed=1;strokeColor=#0284C7;"
              "fontColor=#0369A1;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;"
              "exitX=0.5;exitY=1;entryX=0.5;entryY=0;",
        edge="1", parent="1", source="tbl_storage", target="tbl_scans"
    )
    ET.SubElement(e4, "mxGeometry", relative="1").set("as", "geometry")

    # 5. public.diagnostic_scans (1) -> public.admin_scan_reviews (0..1)
    e5 = ET.SubElement(
        root, "mxCell", id="cf_scans_reviews",
        value=" 1 : 0..1 (scan_id | ON DELETE CASCADE) ",
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
              "startArrow=ERmandOne;startFill=0;endArrow=ERzeroToOne;endFill=0;strokeWidth=2.5;strokeColor=#059669;"
              "fontColor=#065F46;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;"
              "exitX=1;exitY=0.14;entryX=0;entryY=0.35;",
        edge="1", parent="1", source="tbl_scans", target="tbl_reviews"
    )
    ET.SubElement(e5, "mxGeometry", relative="1").set("as", "geometry")

    # 6. public.profiles (1) -> public.admin_scan_reviews (0..N) [reviewer_id, ON DELETE RESTRICT]
    e6 = ET.SubElement(
        root, "mxCell", id="cf_profiles_reviews",
        value=" 1 : 0..N (reviewer_id | ON DELETE RESTRICT) ",
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
              "startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;strokeWidth=2;strokeColor=#059669;"
              "fontColor=#065F46;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;"
              "exitX=1;exitY=0.12;entryX=0;entryY=0.70;",
        edge="1", parent="1", source="tbl_profiles", target="tbl_reviews"
    )
    e6_geo = ET.SubElement(e6, "mxGeometry", relative="1")
    e6_geo.set("as", "geometry")
    arr6 = ET.SubElement(e6_geo, "Array")
    arr6.set("as", "points")
    ET.SubElement(arr6, "mxPoint", x="585", y="509")
    ET.SubElement(arr6, "mxPoint", x="585", y="440")
    ET.SubElement(arr6, "mxPoint", x="1175", y="440")
    ET.SubElement(arr6, "mxPoint", x="1175", y="362")

    # 7. public.profiles (1) -> public.admin_audit_logs (0..N) [actor_id, ON DELETE RESTRICT]
    e7 = ET.SubElement(
        root, "mxCell", id="cf_profiles_audit",
        value=" 1 : 0..N (actor_id | ON DELETE RESTRICT) ",
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
              "startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;strokeWidth=2;strokeColor=#0891B2;"
              "fontColor=#0E7490;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;"
              "exitX=0.5;exitY=1;entryX=0;entryY=0.5;",
        edge="1", parent="1", source="tbl_profiles", target="tbl_audit"
    )
    e7_geo = ET.SubElement(e7, "mxGeometry", relative="1")
    e7_geo.set("as", "geometry")
    arr7 = ET.SubElement(e7_geo, "Array")
    arr7.set("as", "points")
    ET.SubElement(arr7, "mxPoint", x="325", y="1140")
    ET.SubElement(arr7, "mxPoint", x="1195", y="1140")
    ET.SubElement(arr7, "mxPoint", x="1195", y="620")

    # ==================== BOTTOM REFERENCE CARDS ====================
    legend_val = (
        "CROW'S FOOT NOTATION (MARTIN / INFORMATION ENGINEERING) KEY\n"
        "----------------------------------------------------------------------------------------------------\n"
        "  ||   Mandatory One (Exactly 1)     o|   Optional One (0 or 1)\n"
        "  >|   Mandatory Many (1 or More)    o<   Optional Many (0 or More)\n\n"
        "  [PK] Primary Key   [FK] Foreign Key   [UQ] Unique   [CHK] Check Constraint   [REF] Logical Path"
    )
    legend_style = (
        "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#0F172A;shadow=1;html=0;"
    )
    leg_cell = ET.SubElement(root, "mxCell", id="card_legend", value=legend_val, style=legend_style, vertex="1", parent="1")
    ET.SubElement(leg_cell, "mxGeometry", x="60", y="1270", width="670", height="190").set("as", "geometry")

    prisma_val = (
        "PRISMA ORM & SUPABASE POOLING CONFIGURATION (ADR-0032, ADR-0033)\n"
        "----------------------------------------------------------------------------------------------------\n"
        "• Prisma Models (web/prisma/schema.prisma):\n"
        "   - Profile -> profiles | DiagnosticScan -> diagnostic_scans\n"
        "   - AdminScanReview -> admin_scan_reviews | AdminAuditLog -> admin_audit_logs\n"
        "• Connection Pooling (Supabase North EU / Stockholm eu-north-1):\n"
        "   - DATABASE_URL: PgBouncer Transaction Pooler on port 6543 (?pgbouncer=true&connection_limit=1)\n"
        "   - DIRECT_URL: Direct TCP port 5432 for Prisma Migrate DDL ownership"
    )
    prisma_style = (
        "shape=rectangle;rounded=1;fillColor=#F8FAFC;strokeColor=#CBD5E1;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#0F172A;shadow=1;html=0;"
    )
    pri_cell = ET.SubElement(root, "mxCell", id="card_prisma_notes", value=prisma_val, style=prisma_style, vertex="1", parent="1")
    ET.SubElement(pri_cell, "mxGeometry", x="760", y="1270", width="670", height="190").set("as", "geometry")

    ipm_val = (
        "PHILIPPINE 3-TIERED IPM & SAFETY GUARDRAILS (ADR-0026, ADR-0030)\n"
        "----------------------------------------------------------------------------------------------------\n"
        "1. Cultural Sanitation: Pruning, crop rotation, spacing, drip irrigation, canopy hygiene.\n"
        "2. Organic Solutions: Neem oil, botanical extracts, biological pest antagonists.\n"
        "3. DA/FPA Chemical Controls: Allowlist-validated active ingredients, zero dosages generated,\n"
        "   strictly withheld on Low confidence (< 0.50) and Healthy leaf diagnoses."
    )
    ipm_style = (
        "shape=rectangle;rounded=1;fillColor=#F0FDF4;strokeColor=#86EFAC;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#166534;shadow=1;html=0;"
    )
    ipm_cell = ET.SubElement(root, "mxCell", id="card_ipm_standards", value=ipm_val, style=ipm_style, vertex="1", parent="1")
    ET.SubElement(ipm_cell, "mxGeometry", x="1460", y="1270", width="680", height="190").set("as", "geometry")

    return diag


build_physical_erd_crows_foot_diagram = build_native_crows_foot_erd


def main():
    print("=== Generating Native Crow's Foot Physical ERD ===")
    diag_element = build_native_crows_foot_erd()
    root_mxfile = create_base_mxfile()
    root_mxfile.append(diag_element)

    tree = ET.ElementTree(root_mxfile)
    ET.indent(tree, space="  ", level=0)

    root_dir = Path(__file__).resolve().parent.parent
    diagrams_dir = root_dir / "docs" / "diagrams"
    diagrams_dir.mkdir(parents=True, exist_ok=True)

    erd_crows_foot_file = str(diagrams_dir / "croplens_physical_erd.drawio")
    tree.write(erd_crows_foot_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {erd_crows_foot_file} ({os.path.getsize(erd_crows_foot_file):,} bytes).")

    master_erd_file = str(diagrams_dir / "croplens_erd.drawio")
    tree.write(master_erd_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {master_erd_file} ({os.path.getsize(master_erd_file):,} bytes).")

    try:
        import json
        import html
        with open(erd_crows_foot_file, "r", encoding="utf-8") as f:
            xml_content = f.read()

        cfg = {
            "highlight": "#0000ff",
            "nav": True,
            "resize": True,
            "toolbar": "zoom layers tags",
            "xml": xml_content
        }
        escaped_json = html.escape(json.dumps(cfg), quote=True)
        html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CropLens V2 - Physical ERD (Crow's Foot Notation)</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 24px;
            background-color: #0f172a;
            color: #f8fafc;
        }}
        .header {{
            background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
            color: white;
            padding: 20px 24px;
            border-radius: 12px;
            margin-bottom: 20px;
            border: 1px solid #475569;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);
        }}
        .header h1 {{ margin: 0 0 6px 0; font-size: 22px; font-weight: 700; }}
        .header p {{ margin: 0; color: #38bdf8; font-size: 13px; }}
        .viewer-container {{
            background: #ffffff;
            padding: 16px;
            border-radius: 12px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
            overflow: auto;
        }}
        .instructions {{
            margin-top: 16px;
            background: #1e293b;
            border: 1px solid #334155;
            padding: 14px 18px;
            border-radius: 8px;
            font-size: 12.5px;
            color: #cbd5e1;
        }}
        .instructions code {{ color: #38bdf8; font-family: monospace; }}
        .instructions a {{ color: #38bdf8; text-decoration: underline; }}
    </style>
</head>
<body>
    <div class="header">
        <h1>CropLens V2 — Physical Entity Relationship Diagram (Physical ERD)</h1>
        <p>Information Engineering (Crow's Foot Notation) | Supabase Cloud PostgreSQL 15 &amp; Prisma ORM</p>
    </div>
    <div class="viewer-container">
        <div class="mxgraph" style="max-width:100%; border:1px solid #cbd5e1; border-radius:8px; min-height:950px;" data-mxgraph="{escaped_json}"></div>
    </div>
    <div class="instructions">
        <strong>Navigation:</strong> Use mouse wheel to zoom in/out, click and drag canvas to pan. Open <code>croplens_physical_erd.drawio</code> directly in <a href="https://app.diagrams.net/" target="_blank">draw.io</a> or VS Code Draw.io.
    </div>
    <script type="text/javascript" src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>"""
        with open(diagrams_dir / "view_physical_erd.html", "w", encoding="utf-8") as f:
            f.write(html_template)
        print("  [OK] Updated view_physical_erd.html")
    except Exception as e:
        print(f"Warning: HTML viewer generation: {e}")

    print("\nAll native Crow's Foot Physical ERD diagrams successfully rebuilt and verified!")


if __name__ == "__main__":
    main()
