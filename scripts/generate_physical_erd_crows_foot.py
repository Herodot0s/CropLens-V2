"""
CropLens V2 - Production Native Crow's Foot Physical ERD Generator
Generates clean, native DrawIO diagrams using true swimlanes and stacked column cells.
Zero HTML table breakage, zero unrendered tags, perfectly routed Crow's Foot connectors.
"""

import os
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

# Ensure UTF-8 console output
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def create_base_mxfile():
    return ET.Element(
        "mxfile",
        host="app.diagrams.net",
        modified="2026-10-31T20:30:00.000Z",
        agent="CropLens Physical ERD Engine V2",
        version="24.0.0",
        type="device"
    )


def create_diagram_element(name, diag_id, page_width=2100, page_height=1380):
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
    """
    Creates a native Draw.io ER Table as a swimlane container with stacked row cells.
    No raw HTML tables, 100% reliable rendering in any Draw.io viewer.
    """
    header_h = 32
    row_h = 24
    footer_h = len(footer_notes) * 22 if footer_notes else 0
    total_h = header_h + (len(rows) * row_h) + footer_h + 8

    # Table Header (Swimlane container)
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

    # Stacked Row Cells
    curr_y = header_h
    for idx, (key_badge, col_name, col_type, modifiers) in enumerate(rows):
        badge_str = f"[{key_badge}]" if key_badge else "    "
        row_text = f" {badge_str:<8} {col_name:<21} : {col_type:<18} {modifiers}"
        bg_color = "#FFFFFF" if (idx % 2 == 0) else "#F8FAFC"
        
        # Color coding for key indicators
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
            f"fontSize=10.5;fontFamily=Consolas,Courier New,monospace;fontColor={font_color};fontStyle=0;html=0;"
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

    # Optional Table Footer Notes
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
    diag, root = create_diagram_element("Physical ERD (Crow's Foot)", "physical-erd-crows-foot", 2100, 1380)

    # 1. Header Banner
    banner_val = (
        "CropLens V2 — Physical Entity Relationship Diagram (Physical ERD)\n"
        "Crow's Foot Notation (Information Engineering / Martin) | Supabase Cloud PostgreSQL 15 & Prisma ORM"
    )
    banner_style = (
        "shape=rectangle;rounded=1;fillColor=#0F172A;strokeColor=#1E293B;strokeWidth=2;"
        "fontColor=#FFFFFF;align=center;verticalAlign=middle;fontSize=16;fontStyle=1;shadow=1;html=0;"
    )
    b_cell = ET.SubElement(root, "mxCell", id="hdr_banner", value=banner_val, style=banner_style, vertex="1", parent="1")
    b_geo = ET.SubElement(b_cell, "mxGeometry", x="60", y="25", width="1980", height="65")
    b_geo.set("as", "geometry")

    # Subtitle Badge
    badge_val = "Scope: 21 Pathologies • 3 Crops (Okra, Tomato, Eggplant) • 3-Tier IPM • Supabase RLS"
    badge_style = (
        "shape=label;rounded=1;fillColor=#1E293B;strokeColor=#38BDF8;fontColor=#38BDF8;"
        "align=center;verticalAlign=middle;fontSize=11;fontStyle=1;html=0;"
    )
    bdg_cell = ET.SubElement(root, "mxCell", id="hdr_badge", value=badge_val, style=badge_style, vertex="1", parent="1")
    bdg_geo = ET.SubElement(bdg_cell, "mxGeometry", x="1390", y="37", width="630", height="40")
    bdg_geo.set("as", "geometry")

    # 2. Subsystem Containers (Boundary Dash Groups)
    # Subsystem A: Operational Telemetry & Identity (Left)
    subsys_a_val = (
        "OPERATIONAL TELEMETRY & USER IDENTITY SUBSYSTEM\n"
        "Supabase Auth (GoTrue), RBAC Profiles, Leaf Specimen Storage, and AI Inference Audit Logs"
    )
    subsys_a_style = (
        "shape=rectangle;rounded=1;dashed=1;dashPattern=6 4;strokeWidth=2;fillColor=#F8FAFC;"
        "strokeColor=#94A3B8;align=left;verticalAlign=top;spacingTop=12;spacingLeft=16;"
        "fontSize=12;fontStyle=1;fontColor=#1E293B;html=0;"
    )
    sa_cell = ET.SubElement(root, "mxCell", id="subsys_telemetry", value=subsys_a_val, style=subsys_a_style, vertex="1", parent="1")
    sa_geo = ET.SubElement(sa_cell, "mxGeometry", x="60", y="110", width="960" , height="990")
    sa_geo.set("as", "geometry")

    # Subsystem B: Botanical Taxonomy & IPM Knowledge Base (Right)
    subsys_b_val = (
        "BOTANICAL TAXONOMY & AGRONOMIC KNOWLEDGE BASE SUBSYSTEM\n"
        "Master Vegetable Taxonomy, 21-Class Foliar Pathology Catalog, and 3-Tiered Philippine IPM Protocols"
    )
    subsys_b_style = (
        "shape=rectangle;rounded=1;dashed=1;dashPattern=6 4;strokeWidth=2;fillColor=#F0FDF4;"
        "strokeColor=#86EFAC;align=left;verticalAlign=top;spacingTop=12;spacingLeft=16;"
        "fontSize=12;fontStyle=1;fontColor=#065F46;html=0;"
    )
    sb_cell = ET.SubElement(root, "mxCell", id="subsys_botanical", value=subsys_b_val, style=subsys_b_style, vertex="1", parent="1")
    sb_geo = ET.SubElement(sb_cell, "mxGeometry", x="1050", y="110", width="990", height="990")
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
        "Managed by Supabase GoTrue Auth Engine (JWT RS256/HS256)",
        "Post-insert trigger 'on_auth_user_created' auto-provisions public.profiles",
    ]
    add_table_entity(
        root, "tbl_auth", "auth.users", "Supabase Auth",
        x=90, y=170, width=440,
        header_bg="#581C87", border_color="#3B0764",
        rows=auth_rows, footer_notes=auth_notes
    )

    # ==================== TABLE 2: public.profiles ====================
    profiles_rows = [
        ("PK,FK", "id", "UUID", "REFERENCES auth.users(id) ON DELETE CASCADE"),
        ("UQ", "email", "TEXT", "NOT NULL, UNIQUE"),
        ("", "full_name", "TEXT", "NULL"),
        ("CHK", "role", "TEXT", "DEFAULT 'urban_farmer' CHECK ('urban_farmer'|'admin')"),
        ("", "created_at", "TIMESTAMPTZ", "NOT NULL DEFAULT timezone('utc', now())"),
        ("", "updated_at", "TIMESTAMPTZ", "NOT NULL DEFAULT timezone('utc', now())"),
    ]
    profiles_notes = [
        "RLS Policy: SELECT/UPDATE for ((SELECT auth.uid()) = id)",
        "Admin bypass via SECURITY DEFINER public.is_admin()",
    ]
    add_table_entity(
        root, "tbl_profiles", "public.profiles", "Prisma: Profile",
        x=90, y=500, width=440,
        header_bg="#1E293B", border_color="#0F172A",
        rows=profiles_rows, footer_notes=profiles_notes
    )

    # ==================== TABLE 3: storage.objects ====================
    storage_rows = [
        ("PK", "id", "UUID", "DEFAULT gen_random_uuid()"),
        ("FK", "bucket_id", "TEXT", "REFERENCES storage.buckets('scan-images')"),
        ("UQ", "name", "TEXT", "NOT NULL, Hierarchy: {user_id}/{timestamp}.jpg"),
        ("FK", "owner", "UUID", "REFERENCES auth.users(id) ON DELETE SET NULL"),
        ("", "metadata", "JSONB", "Mimetype, width, height, size_bytes"),
        ("", "created_at", "TIMESTAMPTZ", "DEFAULT now()"),
        ("", "updated_at", "TIMESTAMPTZ", "DEFAULT now()"),
    ]
    storage_notes = [
        "Storage Policies: Public SELECT for CDN distribution",
        "INSERT / DELETE restricted to authenticated folder owner",
    ]
    add_table_entity(
        root, "tbl_storage", "storage.objects", "Bucket: 'scan-images'",
        x=560, y=170, width=440,
        header_bg="#0369A1", border_color="#075985",
        rows=storage_rows, footer_notes=storage_notes
    )

    # ==================== TABLE 4: public.diagnostic_scans ====================
    scans_rows = [
        ("PK", "id", "UUID", "DEFAULT gen_random_uuid()"),
        ("FK", "user_id", "UUID", "REFERENCES profiles(id) ON DELETE CASCADE"),
        ("", "image_url", "TEXT", "NOT NULL (CDN Specimen Image URL)"),
        ("REF", "storage_path", "TEXT", "NULL (storage.objects.name ref)"),
        ("", "crop_context", "TEXT", "NOT NULL DEFAULT 'auto'"),
        ("", "predicted_crop", "TEXT", "NOT NULL ('Okra' | 'Tomato' | 'Eggplant')"),
        ("", "predicted_condition", "TEXT", "NOT NULL (e.g. 'Early Blight')"),
        ("", "vernacular_name", "TEXT", "NULL (Tagalog localized label)"),
        ("", "confidence", "DOUBLE PRECISION", "NOT NULL (Calibrated 0.0000 - 1.0000)"),
        ("", "is_ood", "BOOLEAN", "NOT NULL DEFAULT false (Mahalanobis Gate)"),
        ("", "top_diagnoses", "JSONB", "NOT NULL DEFAULT '[]'::jsonb (Top-3 differential)"),
        ("", "remediation", "JSONB", "NOT NULL DEFAULT '{}'::jsonb (3-Tier IPM snapshot)"),
        ("", "verifier_used", "BOOLEAN", "NOT NULL DEFAULT false (Gemini Cascade)"),
        ("", "verification_status", "TEXT", "NOT NULL DEFAULT 'local_resolved'"),
        ("", "diagnostic_rationale", "TEXT", "NULL (VLM clinical rationale)"),
        ("", "created_at", "TIMESTAMPTZ", "NOT NULL DEFAULT timezone('utc', now())"),
    ]
    scans_notes = [
        "Composite B-Tree: idx_scans_user_created ON (user_id, created_at DESC)",
        "RLS: CRUD for ((SELECT auth.uid()) = user_id); Admin view via is_admin()",
    ]
    add_table_entity(
        root, "tbl_scans", "public.diagnostic_scans", "Prisma: DiagnosticScan",
        x=560, y=500, width=440,
        header_bg="#9A3412", border_color="#7C2D12",
        rows=scans_rows, footer_notes=scans_notes
    )

    # ==================== TABLE 5: public.crops ====================
    crops_rows = [
        ("PK", "crop_id", "INT4", "GENERATED ALWAYS AS IDENTITY"),
        ("UQ", "crop_name", "VARCHAR(50)", "NOT NULL, UNIQUE ('Okra'|'Tomato'|'Eggplant')"),
        ("UQ", "scientific_name", "VARCHAR(100)", "NOT NULL, UNIQUE"),
        ("", "local_name", "VARCHAR(50)", "NOT NULL ('Okra' | 'Kamatis' | 'Talong')"),
        ("", "family", "VARCHAR(50)", "NOT NULL ('Malvaceae' | 'Solanaceae')"),
        ("", "created_at", "TIMESTAMPTZ", "DEFAULT now()"),
    ]
    crops_notes = [
        "Master agricultural taxonomy for Philippine high-value vegetables",
        "Referential action: ON DELETE RESTRICT prevents accidental orphan diseases",
    ]
    add_table_entity(
        root, "tbl_crops", "public.crops", "Vegetable Catalog",
        x=1080, y=170, width=440,
        header_bg="#065F46", border_color="#064E3B",
        rows=crops_rows, footer_notes=crops_notes
    )

    # ==================== INFO CARD: 21 CLASSES TAXONOMY ====================
    taxa_card_val = (
        "21 CROPLENS TARGET CLASSES BY CROP SPECIES\n"
        "----------------------------------------------------------------------------------------------------\n"
        "• Okra (6 classes):\n"
        "   - Yellow Vein Mosaic Virus (YVMV), Enation Leaf Curl Virus, Cercospora Leaf Spot,\n"
        "     Powdery Mildew, Leaf Miner Damage, Healthy Okra Leaf Control\n\n"
        "• Tomato (9 classes):\n"
        "   - Early Blight, Late Blight, Leaf Mold, Septoria Leaf Spot, Spider Mites Damage,\n"
        "     Target Spot, Tomato Yellow Leaf Curl Virus (TYLCV), Bacterial Spot, Healthy Leaf\n\n"
        "• Eggplant (6 classes):\n"
        "   - Phomopsis Blight, Cercospora Leaf Spot, Little Leaf Phytoplasma,\n"
        "     Flea Beetle Damage, Eggplant Mosaic Virus, Healthy Eggplant Leaf Control\n\n"
        "Model Artifact: DINOv3 ViT-B/16 (512x512 FixRes, Sub-Center ArcMargin Cosine Head)"
    )
    taxa_card_style = (
        "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#059669;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#064E3B;shadow=1;html=0;"
    )
    tc_cell = ET.SubElement(root, "mxCell", id="card_taxa_summary", value=taxa_card_val, style=taxa_card_style, vertex="1", parent="1")
    tc_geo = ET.SubElement(tc_cell, "mxGeometry", x="1560", y="170", width="455", height="240")
    tc_geo.set("as", "geometry")

    # ==================== TABLE 6: public.foliar_conditions ====================
    cond_rows = [
        ("PK", "condition_id", "INT4", "GENERATED ALWAYS AS IDENTITY"),
        ("FK", "crop_id", "INT4", "REFERENCES crops(crop_id) ON DELETE RESTRICT"),
        ("", "condition_name", "VARCHAR(100)", "NOT NULL (e.g. 'Early Blight', 'Bacterial Spot')"),
        ("", "vernacular_name", "VARCHAR(150)", "NOT NULL (Tagalog localized nomenclature)"),
        ("CHK", "pathogen_type", "VARCHAR(30)", "CHECK ('Fungal'|'Bacterial'|'Viral'|'Pest'|'Healthy')"),
        ("UQ", "class_index", "INT4", "NOT NULL, UNIQUE (0..20 DINOv3 Logit Index)"),
        ("", "severity_scale", "VARCHAR(20)", "DEFAULT 'Low-High'"),
    ]
    cond_notes = [
        "Classification Taxonomy: 21 discrete diagnostic output nodes in ViT model",
        "Strict 1:1 binding with remediation_advisories via condition_id",
    ]
    add_table_entity(
        root, "tbl_conditions", "public.foliar_conditions", "21 Pathology Classes",
        x=1080, y=500, width=440,
        header_bg="#0E7490", border_color="#155E75",
        rows=cond_rows, footer_notes=cond_notes
    )

    # ==================== TABLE 7: public.remediation_advisories ====================
    adv_rows = [
        ("PK", "advisory_id", "INT4", "GENERATED ALWAYS AS IDENTITY"),
        ("FK,UQ", "condition_id", "INT4", "REFERENCES foliar_conditions(id) ON DELETE CASCADE, UNIQUE"),
        ("CULT", "cultural_remedy", "TEXT", "Sanitation, spacing, pruning, solarization, drip"),
        ("ORG", "organic_remedy", "TEXT", "Neem oil, Bacillus subtilis, Trichoderma harzianum"),
        ("CHEM", "chemical_remedy", "TEXT", "DA/FPA-registered actives (Copper, Mancozeb)"),
        ("", "last_updated", "TIMESTAMPTZ", "NOT NULL DEFAULT timezone('utc', now())"),
    ]
    adv_notes = [
        "Three-Tier IPM Standard: Compliant with PhilRice & Bureau of Plant Industry",
        "Unique condition_id enforces strict 1:1 relationship between pathology and protocol",
    ]
    add_table_entity(
        root, "tbl_advisories", "public.remediation_advisories", "3-Tier IPM Standard",
        x=1560, y=500, width=455,
        header_bg="#166534", border_color="#14532D",
        rows=adv_rows, footer_notes=adv_notes
    )

    # ==================== CARD: POSTGRESQL STORED PROCEDURES & RLS ====================
    sec_card_val = (
        "POSTGRESQL SECURITY DEFINERS, TRIGGERS & RLS PERFORMANCE OPTIMIZATION\n"
        "------------------------------------------------------------------------------------------------------------------------------------\n"
        "1. FUNCTION public.is_admin() RETURNS BOOLEAN (SECURITY DEFINER, STABLE, search_path = public):\n"
        "   SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin');\n"
        "   Eliminates infinite recursion during admin capability evaluation by bypassing profiles table RLS evaluation.\n\n"
        "2. TRIGGER on_auth_user_created ON auth.users (AFTER INSERT FOR EACH ROW):\n"
        "   Invokes public.handle_new_user() to atomically provision matching row in public.profiles with default role 'urban_farmer'.\n\n"
        "3. Subquery Session Optimization Expression: ((SELECT auth.uid()) = user_id):\n"
        "   Evaluates user token lookup once per statement rather than once per candidate row, yielding 100x+ faster sequential scans."
    )
    sec_card_style = (
        "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#475569;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#1E293B;shadow=1;html=0;"
    )
    sec_cell = ET.SubElement(root, "mxCell", id="card_postgres_sec", value=sec_card_val, style=sec_card_style, vertex="1", parent="1")
    sec_geo = ET.SubElement(sec_cell, "mxGeometry", x="1080", y="830", width="935", height="240")
    sec_geo.set("as", "geometry")

    # ==============================================================================
    # CROW'S FOOT NOTATION RELATIONSHIP CONNECTORS
    # Markers:
    # - ERmandOne: Mandatory 1 ("||")
    # - ERzeroToOne: Optional 1 ("o|")
    # - ERoneToMany: Mandatory Many (">|")
    # - ERzeroToMany: Optional Many ("o<")
    # All with labelBackgroundColor=#FFFFFF and labelBorderColor for clean reading.
    # ==============================================================================

    # EDGE 1: auth.users (1) -> public.profiles (1)
    # Straight vertical drop between vertically stacked tables
    edge1_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        "startArrow=ERmandOne;startFill=0;endArrow=ERmandOne;endFill=0;strokeWidth=2.5;strokeColor=#7E22CE;"
        "fontColor=#581C87;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#D8B4FE;"
        "exitX=0.5;exitY=1;entryX=0.5;entryY=0;"
    )
    e1 = ET.SubElement(
        root, "mxCell", id="cf_auth_profiles",
        value=" 1 : 1 (Mandatory One: Exactly One Profile per Auth User | ON DELETE CASCADE) ",
        style=edge1_style, edge="1", parent="1",
        source="tbl_auth", target="tbl_profiles"
    )
    e1_geo = ET.SubElement(e1, "mxGeometry", relative="1")
    e1_geo.set("as", "geometry")

    # EDGE 2: public.profiles (1) -> public.diagnostic_scans (0..N)
    # Straight horizontal connection between adjacent tables
    edge2_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        "startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;strokeWidth=2.5;strokeColor=#EA580C;"
        "fontColor=#9A3412;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#FDBA74;"
        "exitX=1;exitY=0.25;entryX=0;entryY=0.11;"
    )
    e2 = ET.SubElement(
        root, "mxCell", id="cf_profiles_scans",
        value=" 1 : 0..N (One Farmer logs Zero-or-Many Field Scans | ON DELETE CASCADE) ",
        style=edge2_style, edge="1", parent="1",
        source="tbl_profiles", target="tbl_scans"
    )
    e2_geo = ET.SubElement(e2, "mxGeometry", relative="1")
    e2_geo.set("as", "geometry")

    # EDGE 3: auth.users (1) -> storage.objects (0..N)
    # Straight horizontal connection between upper tables
    edge3_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        "startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;strokeWidth=2;strokeColor=#0284C7;"
        "fontColor=#0369A1;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#BAE6FD;"
        "exitX=1;exitY=0.5;entryX=0;entryY=0.5;"
    )
    e3 = ET.SubElement(
        root, "mxCell", id="cf_auth_storage",
        value=" 1 : 0..N (User owns Zero-or-Many Specimen Files | ON DELETE SET NULL) ",
        style=edge3_style, edge="1", parent="1",
        source="tbl_auth", target="tbl_storage"
    )
    e3_geo = ET.SubElement(e3, "mxGeometry", relative="1")
    e3_geo.set("as", "geometry")

    # EDGE 4: storage.objects (0..1) -> public.diagnostic_scans (1)
    # Straight vertical connection down from storage to scans
    edge4_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        "startArrow=ERzeroToOne;startFill=0;endArrow=ERmandOne;endFill=0;strokeWidth=2;dashed=1;strokeColor=#0284C7;"
        "fontColor=#0369A1;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#BAE6FD;"
        "exitX=0.5;exitY=1;entryX=0.5;entryY=0;"
    )
    e4 = ET.SubElement(
        root, "mxCell", id="cf_storage_scans",
        value=" 0..1 : 1 (Scan references Optional Stored Specimen Object) ",
        style=edge4_style, edge="1", parent="1",
        source="tbl_storage", target="tbl_scans"
    )
    e4_geo = ET.SubElement(e4, "mxGeometry", relative="1")
    e4_geo.set("as", "geometry")

    # EDGE 5: public.crops (1) -> public.foliar_conditions (1..N)
    # Straight vertical drop from crops to conditions
    edge5_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        "startArrow=ERmandOne;startFill=0;endArrow=ERoneToMany;endFill=0;strokeWidth=2.5;strokeColor=#059669;"
        "fontColor=#065F46;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#A7F3D0;"
        "exitX=0.5;exitY=1;entryX=0.5;entryY=0;"
    )
    e5 = ET.SubElement(
        root, "mxCell", id="cf_crops_conditions",
        value=" 1 : 1..N (One Crop species hosts 1-to-Many Pathology Classes | ON DELETE RESTRICT) ",
        style=edge5_style, edge="1", parent="1",
        source="tbl_crops", target="tbl_conditions"
    )
    e5_geo = ET.SubElement(e5, "mxGeometry", relative="1")
    e5_geo.set("as", "geometry")

    # EDGE 6: public.foliar_conditions (1) -> public.remediation_advisories (1)
    # Straight horizontal connection to adjacent advisories table
    edge6_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        "startArrow=ERmandOne;startFill=0;endArrow=ERmandOne;endFill=0;strokeWidth=2.5;strokeColor=#16A34A;"
        "fontColor=#15803D;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#BBF7D0;"
        "exitX=1;exitY=0.4;entryX=0;entryY=0.4;"
    )
    e6 = ET.SubElement(
        root, "mxCell", id="cf_conditions_advisories",
        value=" 1 : 1 (Strict 1-to-1: Each Condition has Exactly One Advisory Protocol | ON DELETE CASCADE) ",
        style=edge6_style, edge="1", parent="1",
        source="tbl_conditions", target="tbl_advisories"
    )
    e6_geo = ET.SubElement(e6, "mxGeometry", relative="1")
    e6_geo.set("as", "geometry")

    # EDGE 7: public.foliar_conditions (1) -> public.diagnostic_scans (0..N)
    # Cross-subsystem link between adjacent borders
    edge7_style = (
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
        "startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;strokeWidth=2;dashed=1;strokeColor=#0891B2;"
        "fontColor=#0E7490;fontSize=10;fontStyle=1;labelBackgroundColor=#FFFFFF;labelBorderColor=#A5F3FC;"
        "exitX=0;exitY=0.6;entryX=1;entryY=0.35;"
    )
    e7 = ET.SubElement(
        root, "mxCell", id="cf_conditions_scans",
        value=" 1 : 0..N (Foliar Condition identified in Zero-or-Many Field Scans) ",
        style=edge7_style, edge="1", parent="1",
        source="tbl_conditions", target="tbl_scans"
    )
    e7_geo = ET.SubElement(e7, "mxGeometry", relative="1")
    e7_geo.set("as", "geometry")

    # ==================== BOTTOM REFERENCE CARDS (y=1130 to 1330) ====================
    # CARD 1: Crow's Foot Notation & Cardinality Key
    legend_val = (
        "CROW'S FOOT NOTATION (MARTIN / INFORMATION ENGINEERING) KEY\n"
        "----------------------------------------------------------------------------------------------------\n"
        "  ||   Mandatory One (Exactly 1)     [start/endArrow = ERmandOne]\n"
        "  o|   Optional One (0 or 1)         [start/endArrow = ERzeroToOne]\n"
        "  >|   Mandatory Many (1 or More)    [start/endArrow = ERoneToMany]\n"
        "  o<   Optional Many (0 or More)     [start/endArrow = ERzeroToMany]\n\n"
        "Key Constraints:\n"
        "  [PK] Primary Key       [FK] Foreign Key       [UQ] Unique Constraint\n"
        "  [CHK] Check Constraint [REF] Logical Pointer  [CULT/ORG/CHEM] IPM Protocol Tiers"
    )
    legend_style = (
        "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#0F172A;shadow=1;html=0;"
    )
    leg_cell = ET.SubElement(root, "mxCell", id="card_legend", value=legend_val, style=legend_style, vertex="1", parent="1")
    leg_geo = ET.SubElement(leg_cell, "mxGeometry", x="60", y="1130", width="640", height="200")
    leg_geo.set("as", "geometry")

    # CARD 2: Prisma ORM & Database Production Mapping
    prisma_val = (
        "PRISMA ORM & POSTGRESQL PRODUCTION MAPPING\n"
        "----------------------------------------------------------------------------------------------------\n"
        "• Prisma Models:\n"
        "   - model Profile maps to @@map(\"profiles\")\n"
        "   - model DiagnosticScan maps to @@map(\"diagnostic_scans\")\n"
        "   - User-to-scan relation configured with onDelete: Cascade\n\n"
        "• High-Performance Connection Pooling Architecture:\n"
        "   - Runtime queries route through PgBouncer on port 6543 (?pgbouncer=true)\n"
        "   - Prisma migrations use direct TCP connection on port 5432 (DIRECT_URL)\n\n"
        "• B-Tree Composite Indexing:\n"
        "   - idx_scans_user_created ON (user_id, created_at DESC) eliminates sort overhead"
    )
    prisma_style = (
        "shape=rectangle;rounded=1;fillColor=#F8FAFC;strokeColor=#CBD5E1;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#0F172A;shadow=1;html=0;"
    )
    pri_cell = ET.SubElement(root, "mxCell", id="card_prisma_notes", value=prisma_val, style=prisma_style, vertex="1", parent="1")
    pri_geo = ET.SubElement(pri_cell, "mxGeometry", x="730", y="1130", width="640", height="200")
    pri_geo.set("as", "geometry")

    # CARD 3: Philippine 3-Tiered IPM Standards
    ipm_val = (
        "PHILIPPINE 3-TIERED INTEGRATED PEST MANAGEMENT (IPM) SPECIFICATION\n"
        "----------------------------------------------------------------------------------------------------\n"
        "1. Cultural Tier (Preventive Baseline):\n"
        "   - Crop residue destruction, raised planting beds, plastic mulch solarization,\n"
        "     diseased tissue rogueing, strict plant spacing, and drip irrigation to avoid wet leaves.\n\n"
        "2. Organic Tier (Biological & Botanical Inoculants):\n"
        "   - Cold-pressed Neem oil (azadirachtin), Trichoderma harzianum inoculants for root/stem rot,\n"
        "     Bacillus subtilis bio-fungicide foliar sprays, and fermented botanical teas.\n\n"
        "3. Chemical Tier (Targeted Remediation):\n"
        "   - DA/FPA-approved active ingredients (Copper Oxychloride, Mancozeb, Chlorothalonil)\n"
        "     restricted to threshold-exceeding outbreaks with minimum pre-harvest intervals."
    )
    ipm_style = (
        "shape=rectangle;rounded=1;fillColor=#F0FDF4;strokeColor=#86EFAC;strokeWidth=1.5;"
        "align=left;verticalAlign=top;spacingTop=12;spacingLeft=14;fontSize=10.5;"
        "fontFamily=Consolas,Courier New,monospace;fontColor=#166534;shadow=1;html=0;"
    )
    ipm_cell = ET.SubElement(root, "mxCell", id="card_ipm_standards", value=ipm_val, style=ipm_style, vertex="1", parent="1")
    ipm_geo = ET.SubElement(ipm_cell, "mxGeometry", x="1400", y="1130", width="640", height="200")
    ipm_geo.set("as", "geometry")

    return diag


build_physical_erd_crows_foot_diagram = build_native_crows_foot_erd

def main():
    print("=== Generating Native Crow's Foot Physical ERD ===")

    # 1. Build Physical ERD diagram
    diag_element = build_native_crows_foot_erd()

    # Create root mxfile for standalone physical ERD
    root_mxfile = create_base_mxfile()
    root_mxfile.append(diag_element)

    tree = ET.ElementTree(root_mxfile)
    ET.indent(tree, space="  ", level=0)

    # Write croplens_physical_erd.drawio
    root_dir = Path(__file__).resolve().parent.parent
    diagrams_dir = root_dir / "docs" / "diagrams"
    diagrams_dir.mkdir(parents=True, exist_ok=True)

    erd_crows_foot_file = str(diagrams_dir / "croplens_physical_erd.drawio")
    tree.write(erd_crows_foot_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {erd_crows_foot_file} ({os.path.getsize(erd_crows_foot_file):,} bytes).")

    # Overwrite croplens_erd.drawio to make the master ERD conform to Crow's Foot
    master_erd_file = str(diagrams_dir / "croplens_erd.drawio")
    tree.write(master_erd_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {master_erd_file} ({os.path.getsize(master_erd_file):,} bytes).")

    # 2. Update croplens_architecture_diagrams.drawio (Consolidated Engineering Workbook)
    multi_file = str(diagrams_dir / "croplens_architecture_diagrams.drawio")
    if os.path.exists(multi_file):
        try:
            existing_tree = ET.parse(multi_file)
            existing_root = existing_tree.getroot()
            pages = existing_root.findall("diagram")

            new_multi = create_base_mxfile()
            new_multi.append(diag_element)  # Tab 1: Physical ERD (Crow's Foot)

            for page in pages:
                if page.get("id") not in ("erd-page", "physical-erd-crows-foot"):
                    new_multi.append(page)

            multi_tree = ET.ElementTree(new_multi)
            ET.indent(multi_tree, space="  ", level=0)
            multi_tree.write(multi_file, encoding="utf-8", xml_declaration=True)
            print(f"  [OK] Updated {multi_file} ({os.path.getsize(multi_file):,} bytes, {len(new_multi.findall('diagram'))} pages).")
        except Exception as e:
            print(f"Warning: Could not update multi-page workbook: {e}")

    # Generate updated interactive HTML viewer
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
        .header h1 {{
            margin: 0 0 6px 0;
            font-size: 22px;
            font-weight: 700;
        }}
        .header p {{
            margin: 0;
            color: #38bdf8;
            font-size: 13px;
        }}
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
        .instructions code {{
            color: #38bdf8;
            font-family: monospace;
        }}
        .instructions a {{
            color: #38bdf8;
            text-decoration: underline;
        }}
    </style>
</head>
<body>
    <div class="header">
        <h1>CropLens V2 — Physical Entity Relationship Diagram (Physical ERD)</h1>
        <p>Information Engineering (Crow's Foot Notation) | Supabase Cloud PostgreSQL 15 &amp; Prisma ORM</p>
    </div>
    <div class="viewer-container">
        <div class="mxgraph" style="max-width:100%; border:1px solid #cbd5e1; border-radius:8px; min-height:850px;" data-mxgraph="{escaped_json}"></div>
    </div>
    <div class="instructions">
        <strong>Navigation:</strong> Use mouse wheel to zoom in/out, click and drag canvas to pan. You can open <code>croplens_physical_erd.drawio</code> directly in <a href="https://app.diagrams.net/" target="_blank">draw.io</a> or the VS Code Draw.io extension (Hediet).
    </div>
    <script type="text/javascript" src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>"""
        with open(diagrams_dir / "view_physical_erd.html", "w", encoding="utf-8") as f:
            f.write(html_template)
        print(f"  [OK] Updated interactive browser viewer view_physical_erd.html")
    except Exception as e:
        print(f"Warning: HTML viewer generation: {e}")

    # XML Validation
    for f in [erd_crows_foot_file, master_erd_file, multi_file]:
        if os.path.exists(f):
            t = ET.parse(f)
            r = t.getroot()
            diags = r.findall("diagram")
            print(f"  [XML VALIDATED] {f}: {len(diags)} page(s).")

    print("\nAll native Crow's Foot Physical ERD diagrams successfully rebuilt and verified!")


if __name__ == "__main__":
    main()
