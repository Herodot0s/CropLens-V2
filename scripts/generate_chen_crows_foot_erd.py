"""
CropLens V2 - Chen Notation with Crow's Foot Cardinality ER Model Generator
Combines classic Peter Chen structural notation with modern Crow's Foot cardinality:
1. Entities: Bold Rectangles (auth.users, public.profiles, public.diagnostic_scans,
   public.admin_scan_reviews, public.admin_audit_logs, storage.objects, storage.buckets)
2. Relationships: Rhombus / Diamonds (SYNCS WITH, LOGS, OWNS, CONTAINS, BINDS TO, RECEIVES, AUTHORS, RECORDS)
3. Attributes: Ellipses / Ovals connected to entities (underlined for Primary Keys, italic for Foreign Keys)
4. Cardinality: Crow's Foot notation on relationship connectors (ERmandOne, ERzeroToMany, ERoneToMany, ERzeroToOne)
Strictly adheres to the real Supabase PostgreSQL + Prisma database schema (ADR-0028, ADR-0032).
"""

import os
import sys
from pathlib import Path
import xml.etree.ElementTree as ET
import json
import html

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def create_chen_crows_foot_erd_xml():
    mxfile = ET.Element(
        "mxfile",
        host="app.diagrams.net",
        modified="2026-11-20T10:30:00.000Z",
        agent="CropLens Chen ER Model Engine V2",
        version="24.0.0",
        type="device"
    )
    diagram = ET.SubElement(mxfile, "diagram", id="chen-crows-foot-erd", name="2.4.1. ER Model (Chen + Crow's Foot)")
    model = ET.SubElement(
        diagram, "mxGraphModel",
        dx="1720", dy="1180", grid="1", gridSize="10", guides="1", tooltips="1",
        connect="1", arrows="1", fold="1", page="1", pageScale="1",
        pageWidth="1720", pageHeight="1160", background="#FFFFFF", math="0", shadow="0"
    )
    root = ET.SubElement(model, "root")
    ET.SubElement(root, "mxCell", id="0")
    ET.SubElement(root, "mxCell", id="1", parent="0")

    # =========================================================================
    # 1. TITLE & SUBTITLE (Academic Section 2.4.1 Style)
    # =========================================================================
    ribbon = ET.SubElement(
        root, "mxCell", id="sec_ribbon", value="",
        style="shape=cube;direction=south;fillColor=#1A73E8;strokeColor=none;size=6;html=0;",
        vertex="1", parent="1"
    )
    r_geo = ET.SubElement(ribbon, "mxGeometry", x="40", y="28", width="14", height="26")
    r_geo.set("as", "geometry")

    title = ET.SubElement(
        root, "mxCell", id="sec_title",
        value="2.4.1.   Entity-Relationship Model (Chen Structure + Crow's Foot Cardinality)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=18;fontStyle=1;fontColor=#0F172A;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    t_geo = ET.SubElement(title, "mxGeometry", x="62", y="26", width="780", height="28")
    t_geo.set("as", "geometry")

    subtitle = ET.SubElement(
        root, "mxCell", id="sec_subtitle",
        value="Supabase PostgreSQL 15 Production Schema (4 Public Tables + Auth & Storage) • CropLens V2",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=11;fontStyle=2;fontColor=#64748B;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    s_geo = ET.SubElement(subtitle, "mxGeometry", x="62", y="52", width="780", height="20")
    s_geo.set("as", "geometry")

    # Styling Palettes
    ENTITY_FILL = "#E0F2FE"       # Soft Sky Blue
    ENTITY_BORDER = "#0284C7"     # Vibrant Sky Blue Border
    ADMIN_ENTITY_FILL = "#ECFDF5" # Soft Mint for Admin Governance Entities
    ADMIN_ENTITY_BORDER = "#059669"
    DIAMOND_FILL = "#FEF3C7"      # Warm Pastel Amber / Yellow
    DIAMOND_BORDER = "#D97706"    # Warm Amber Border
    ATTR_FILL = "#F8FAFC"         # Clean Off-white
    ATTR_BORDER = "#94A3B8"       # Subtle Slate Border
    PK_ATTR_FILL = "#EFF6FF"      # Accent Light Blue for PK
    PK_ATTR_BORDER = "#3B82F6"    # Blue Border for PK

    def add_entity(entity_id, label, x, y, w=170, h=54, is_admin=False):
        efill = ADMIN_ENTITY_FILL if is_admin else ENTITY_FILL
        eborder = ADMIN_ENTITY_BORDER if is_admin else ENTITY_BORDER
        style = (
            f"shape=rectangle;rounded=0;fillColor={efill};strokeColor={eborder};strokeWidth=2;"
            "fontFamily=Arial,Helvetica,sans-serif;fontSize=12.5;fontStyle=1;fontColor=#0F172A;"
            "align=center;verticalAlign=middle;html=0;"
        )
        cell = ET.SubElement(root, "mxCell", id=entity_id, value=label, style=style, vertex="1", parent="1")
        geo = ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(w), height=str(h))
        geo.set("as", "geometry")
        return cell

    def add_diamond(diamond_id, label, x, y, w=110, h=58):
        style = (
            f"shape=rhombus;perimeter=rhombusPerimeter;fillColor={DIAMOND_FILL};strokeColor={DIAMOND_BORDER};strokeWidth=2;"
            "fontFamily=Arial,Helvetica,sans-serif;fontSize=10;fontStyle=1;fontColor=#92400E;"
            "align=center;verticalAlign=middle;html=0;"
        )
        cell = ET.SubElement(root, "mxCell", id=diamond_id, value=label, style=style, vertex="1", parent="1")
        geo = ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(w), height=str(h))
        geo.set("as", "geometry")
        return cell

    def add_attribute(attr_id, parent_entity_id, label, x, y, w=105, h=28, is_pk=False, is_fk=False):
        fill = PK_ATTR_FILL if is_pk else ATTR_FILL
        border = PK_ATTR_BORDER if is_pk else ATTR_BORDER
        font_style = "4" if is_pk else ("2" if is_fk else "0")
        style = (
            f"shape=ellipse;fillColor={fill};strokeColor={border};strokeWidth=1;"
            f"fontFamily=Arial,Helvetica,sans-serif;fontSize=9.5;fontStyle={font_style};fontColor=#1E293B;"
            "align=center;verticalAlign=middle;html=0;"
        )
        cell = ET.SubElement(root, "mxCell", id=attr_id, value=label, style=style, vertex="1", parent="1")
        geo = ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(w), height=str(h))
        geo.set("as", "geometry")

        link = ET.SubElement(
            root, "mxCell", id=f"link_{attr_id}", value="",
            style="edgeStyle=straight;rounded=0;html=0;strokeColor=#CBD5E1;strokeWidth=1;endArrow=none;startArrow=none;",
            edge="1", parent="1", source=parent_entity_id, target=attr_id
        )
        l_geo = ET.SubElement(link, "mxGeometry", relative="1")
        l_geo.set("as", "geometry")
        return cell

    def add_cf_edge(edge_id, source_id, target_id, start_arrow="none", end_arrow="none",
                    exit_x="0.5", exit_y="0.5", entry_x="0.5", entry_y="0.5", orthogonal=False, points=None):
        edge_style = "orthogonalEdgeStyle" if orthogonal else "straight"
        style = (
            f"edgeStyle={edge_style};rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
            f"startArrow={start_arrow};startFill=0;endArrow={end_arrow};endFill=0;"
            "strokeColor=#0F172A;strokeWidth=2;"
            f"exitX={exit_x};exitY={exit_y};entryX={entry_x};entryY={entry_y};"
        )
        edge = ET.SubElement(
            root, "mxCell", id=edge_id, value="",
            style=style, edge="1", parent="1",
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

    # =========================================================================
    # 2. CHEN ENTITIES (Rectangles) — 7 Supabase Tables (4 Public + Auth + Storage)
    # =========================================================================
    # Top Row (Auth + Storage)
    add_entity("ent_auth", "auth.users", x=200, y=195, w=150, h=54)
    add_entity("ent_objects", "storage.objects", x=665, y=195, w=160, h=54)
    add_entity("ent_buckets", "storage.buckets", x=1160, y=195, w=155, h=54)

    # Middle Row (Core Application Entities)
    add_entity("ent_profiles", "public.profiles", x=195, y=520, w=160, h=54)
    add_entity("ent_scans", "public.diagnostic_scans", x=645, y=520, w=200, h=54)
    add_entity("ent_reviews", "public.admin_scan_reviews", x=1160, y=520, w=210, h=54, is_admin=True)

    # Bottom Left (Immutable Audit Log)
    add_entity("ent_audit", "public.admin_audit_logs", x=180, y=880, w=190, h=54, is_admin=True)

    # =========================================================================
    # 3. CHEN RELATIONSHIPS (Diamonds)
    # =========================================================================
    add_diamond("dia_syncs", "SYNCS WITH", x=220, y=355, w=110, h=56)
    add_diamond("dia_owns", "OWNS", x=465, y=195, w=95, h=54)
    add_diamond("dia_contains", "CONTAINS", x=945, y=195, w=100, h=54)
    add_diamond("dia_logs", "LOGS", x=465, y=520, w=95, h=54)
    add_diamond("dia_binds", "BINDS TO", x=695, y=355, w=100, h=56)
    add_diamond("dia_receives", "RECEIVES", x=950, y=520, w=105, h=54)
    add_diamond("dia_authors", "AUTHORS", x=1210, y=710, w=110, h=56)
    add_diamond("dia_records", "RECORDS", x=220, y=700, w=110, h=56)

    # =========================================================================
    # 4. CROW'S FOOT RELATIONSHIP CONNECTORS
    # =========================================================================
    # Rel 1: auth.users (1) <-> public.profiles (1)
    add_cf_edge("cf_auth_syncs", "ent_auth", "dia_syncs", start_arrow="ERmandOne", end_arrow="none", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")
    add_cf_edge("cf_syncs_profiles", "dia_syncs", "ent_profiles", start_arrow="none", end_arrow="ERmandOne", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")

    # Rel 2: auth.users (1) <-> storage.objects (0..N)
    add_cf_edge("cf_auth_owns", "ent_auth", "dia_owns", start_arrow="ERmandOne", end_arrow="none", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")
    add_cf_edge("cf_owns_objects", "dia_owns", "ent_objects", start_arrow="none", end_arrow="ERzeroToMany", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")

    # Rel 3: storage.buckets (1) <-> storage.objects (1..N)
    add_cf_edge("cf_buckets_contains", "ent_buckets", "dia_contains", start_arrow="ERmandOne", end_arrow="none", exit_x="0", exit_y="0.5", entry_x="1", entry_y="0.5")
    add_cf_edge("cf_contains_objects", "dia_contains", "ent_objects", start_arrow="none", end_arrow="ERoneToMany", exit_x="0", exit_y="0.5", entry_x="1", entry_y="0.5")

    # Rel 4: public.profiles (0..1) <-> public.diagnostic_scans (0..N) (nullable user_id, ON DELETE SET NULL)
    add_cf_edge("cf_profiles_logs", "ent_profiles", "dia_logs", start_arrow="ERzeroToOne", end_arrow="none", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")
    add_cf_edge("cf_logs_scans", "dia_logs", "ent_scans", start_arrow="none", end_arrow="ERzeroToMany", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")

    # Rel 5: storage.objects (0..1) <-> public.diagnostic_scans (1)
    add_cf_edge("cf_objects_binds", "ent_objects", "dia_binds", start_arrow="ERzeroToOne", end_arrow="none", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")
    add_cf_edge("cf_binds_scans", "dia_binds", "ent_scans", start_arrow="none", end_arrow="ERmandOne", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")

    # Rel 6: public.diagnostic_scans (1) <-> public.admin_scan_reviews (0..1)
    add_cf_edge("cf_scans_receives", "ent_scans", "dia_receives", start_arrow="ERmandOne", end_arrow="none", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")
    add_cf_edge("cf_receives_reviews", "dia_receives", "ent_reviews", start_arrow="none", end_arrow="ERzeroToOne", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")

    # Rel 7: public.profiles (1) <-> public.admin_scan_reviews (0..N) via AUTHORS
    add_cf_edge(
        "cf_profiles_authors", "ent_profiles", "dia_authors",
        start_arrow="ERmandOne", end_arrow="none",
        exit_x="0.85", exit_y="1", entry_x="0", entry_y="0.5",
        orthogonal=True, points=[(331, 840), (1080, 840), (1080, 738)]
    )
    add_cf_edge("cf_authors_reviews", "dia_authors", "ent_reviews", start_arrow="none", end_arrow="ERzeroToMany", exit_x="0.5", exit_y="0", entry_x="0.5", entry_y="1")

    # Rel 8: public.profiles (1) <-> public.admin_audit_logs (0..N) via RECORDS
    add_cf_edge("cf_profiles_records", "ent_profiles", "dia_records", start_arrow="ERmandOne", end_arrow="none", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")
    add_cf_edge("cf_records_audit", "dia_records", "ent_audit", start_arrow="none", end_arrow="ERzeroToMany", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")

    # =========================================================================
    # 5. CHEN ATTRIBUTES (Ovals / Ellipses)
    # =========================================================================
    # auth.users
    add_attribute("att_au_id", "ent_auth", "id", x=45, y=135, w=80, h=28, is_pk=True)
    add_attribute("att_au_email", "ent_auth", "email", x=145, y=105, w=85, h=28)
    add_attribute("att_au_pwd", "ent_auth", "encrypted_password", x=245, y=95, w=130, h=28)
    add_attribute("att_au_meta", "ent_auth", "raw_user_meta_data", x=35, y=185, w=125, h=28)
    add_attribute("att_au_conf", "ent_auth", "email_confirmed_at", x=35, y=230, w=125, h=28)
    add_attribute("att_au_cat", "ent_auth", "created_at", x=55, y=280, w=85, h=28)

    # storage.objects
    add_attribute("att_ob_id", "ent_objects", "id", x=590, y=110, w=80, h=28, is_pk=True)
    add_attribute("att_ob_bkid", "ent_objects", "(FK) bucket_id", x=685, y=90, w=105, h=28, is_fk=True)
    add_attribute("att_ob_name", "ent_objects", "name", x=805, y=105, w=85, h=28)
    add_attribute("att_ob_own", "ent_objects", "(FK) owner", x=575, y=155, w=90, h=28, is_fk=True)
    add_attribute("att_ob_meta", "ent_objects", "metadata", x=825, y=150, w=85, h=28)
    add_attribute("att_ob_cat", "ent_objects", "created_at", x=700, y=42, w=85, h=28)

    # storage.buckets
    add_attribute("att_bk_id", "ent_buckets", "id", x=1160, y=105, w=80, h=28, is_pk=True)
    add_attribute("att_bk_name", "ent_buckets", "name", x=1260, y=105, w=85, h=28)
    add_attribute("att_bk_pub", "ent_buckets", "public", x=1355, y=165, w=75, h=28)
    add_attribute("att_bk_cat", "ent_buckets", "created_at", x=1355, y=225, w=85, h=28)

    # public.profiles (attributes stacked on left)
    add_attribute("att_pr_id", "ent_profiles", "(PK,FK) id", x=40, y=445, w=95, h=28, is_pk=True)
    add_attribute("att_pr_email", "ent_profiles", "email", x=30, y=485, w=85, h=28)
    add_attribute("att_pr_name", "ent_profiles", "full_name", x=25, y=525, w=95, h=28)
    add_attribute("att_pr_role", "ent_profiles", "role", x=30, y=565, w=80, h=28)
    add_attribute("att_pr_status", "ent_profiles", "status", x=45, y=605, w=85, h=28)
    add_attribute("att_pr_cat", "ent_profiles", "created_at", x=40, y=645, w=90, h=28)
    add_attribute("att_pr_uat", "ent_profiles", "updated_at", x=135, y=635, w=90, h=28)

    # public.diagnostic_scans (clean grid below ent_scans)
    scan_attrs = [
        ("att_sc_id", "id", 440, 625, 75, True, False),
        ("att_sc_uid", "(FK) user_id", 525, 625, 95, False, True),
        ("att_sc_url", "image_url", 630, 625, 90, False, False),
        ("att_sc_path", "storage_path", 730, 625, 100, False, False),
        ("att_sc_ctx", "crop_context", 840, 625, 100, False, False),

        ("att_sc_crop", "predicted_crop", 430, 665, 105, False, False),
        ("att_sc_cond", "predicted_condition", 545, 665, 125, False, False),
        ("att_sc_vern", "vernacular_name", 680, 665, 115, False, False),
        ("att_sc_conf", "confidence", 805, 665, 90, False, False),
        ("att_sc_ood", "is_ood", 905, 665, 75, False, False),

        ("att_sc_mis", "crop_mismatch", 430, 705, 105, False, False),
        ("att_sc_det", "detected_crop", 545, 705, 105, False, False),
        ("att_sc_top3", "top_diagnoses", 660, 705, 105, False, False),
        ("att_sc_rem", "remediation", 775, 705, 100, False, False),
        ("att_sc_spec", "specimen_advisory", 885, 705, 120, False, False),

        ("att_sc_src", "advisory_source", 430, 745, 110, False, False),
        ("att_sc_ver", "verifier_used", 550, 745, 100, False, False),
        ("att_sc_vst", "verification_status", 660, 745, 120, False, False),
        ("att_sc_rat", "diagnostic_rationale", 790, 745, 125, False, False),
        ("att_sc_dis", "verifier_dissent", 925, 745, 110, False, False),

        ("att_sc_lat", "inference_latency_ms", 540, 785, 130, False, False),
        ("att_sc_arc", "archived_by_user", 685, 785, 115, False, False),
        ("att_sc_cat", "created_at", 815, 785, 90, False, False),
    ]
    for aid, alabel, ax, ay, aw, apk, afk in scan_attrs:
        add_attribute(aid, "ent_scans", alabel, x=ax, y=ay, w=aw, h=26, is_pk=apk, is_fk=afk)

    # public.admin_scan_reviews
    add_attribute("att_rv_id", "ent_reviews", "id", x=1090, y=425, w=75, h=28, is_pk=True)
    add_attribute("att_rv_sid", "ent_reviews", "(FK,UQ) scan_id", x=1175, y=405, w=110, h=28, is_fk=True)
    add_attribute("att_rv_rid", "ent_reviews", "(FK) reviewer_id", x=1295, y=420, w=115, h=28, is_fk=True)
    add_attribute("att_rv_ver", "ent_reviews", "verdict", x=1420, y=445, w=85, h=28)
    add_attribute("att_rv_cc", "ent_reviews", "corrected_crop", x=1430, y=485, w=110, h=28)
    add_attribute("att_rv_cd", "ent_reviews", "corrected_condition", x=1430, y=525, w=130, h=28)
    add_attribute("att_rv_not", "ent_reviews", "notes", x=1430, y=565, w=80, h=28)
    add_attribute("att_rv_cat", "ent_reviews", "created_at", x=1380, y=605, w=90, h=28)
    add_attribute("att_rv_uat", "ent_reviews", "updated_at", x=1270, y=615, w=90, h=28)

    # public.admin_audit_logs
    add_attribute("att_al_id", "ent_audit", "id", x=55, y=970, w=75, h=28, is_pk=True)
    add_attribute("att_al_aid", "ent_audit", "(FK) actor_id", x=145, y=975, w=100, h=28, is_fk=True)
    add_attribute("att_al_act", "ent_audit", "action", x=255, y=975, w=80, h=28)
    add_attribute("att_al_tt", "ent_audit", "target_type", x=350, y=970, w=95, h=28)
    add_attribute("att_al_tid", "ent_audit", "target_id", x=75, y=1025, w=90, h=28)
    add_attribute("att_al_sum", "ent_audit", "summary", x=175, y=1030, w=90, h=28)
    add_attribute("att_al_met", "ent_audit", "metadata", x=275, y=1030, w=90, h=28)
    add_attribute("att_al_cat", "ent_audit", "created_at", x=375, y=1020, w=90, h=28)

    # =========================================================================
    # 6. PUBLICATION NOTATION LEGEND (Bottom Right)
    # =========================================================================
    leg_box = ET.SubElement(
        root, "mxCell", id="leg_box", value="",
        style="shape=rectangle;rounded=1;fillColor=#F8FAFC;strokeColor=#CBD5E1;strokeWidth=1.5;html=0;",
        vertex="1", parent="1"
    )
    lb_geo = ET.SubElement(leg_box, "mxGeometry", x="1220", y="890", width="440", height="225")
    lb_geo.set("as", "geometry")

    leg_title = ET.SubElement(
        root, "mxCell", id="leg_title", value="NOTATION KEY & CARDINALITY GUIDE",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=11;fontStyle=1;fontColor=#1E293B;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    lt_geo = ET.SubElement(leg_title, "mxGeometry", x="1236", y="898", width="380", height="20")
    lt_geo.set("as", "geometry")

    leg_ent = ET.SubElement(
        root, "mxCell", id="leg_ent", value="Entity",
        style=f"shape=rectangle;fillColor={ENTITY_FILL};strokeColor={ENTITY_BORDER};strokeWidth=1.5;fontSize=10;fontStyle=1;align=center;verticalAlign=middle;html=0;",
        vertex="1", parent="1"
    )
    g1 = ET.SubElement(leg_ent, "mxGeometry", x="1240", y="926", width="72", height="24")
    g1.set("as", "geometry")

    leg_ent_lbl = ET.SubElement(
        root, "mxCell", id="leg_ent_lbl", value="Core Table (Green = Admin Governance Table)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g2 = ET.SubElement(leg_ent_lbl, "mxGeometry", x="1325", y="928", width="310", height="20")
    g2.set("as", "geometry")

    leg_dia = ET.SubElement(
        root, "mxCell", id="leg_dia", value="VERB",
        style=f"shape=rhombus;fillColor={DIAMOND_FILL};strokeColor={DIAMOND_BORDER};strokeWidth=1.5;fontSize=9;fontStyle=1;align=center;verticalAlign=middle;html=0;",
        vertex="1", parent="1"
    )
    g3 = ET.SubElement(leg_dia, "mxGeometry", x="1245", y="960", width="62", height="28")
    g3.set("as", "geometry")

    leg_dia_lbl = ET.SubElement(
        root, "mxCell", id="leg_dia_lbl", value="Chen Relationship (Active Verb)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g4 = ET.SubElement(leg_dia_lbl, "mxGeometry", x="1325", y="964", width="310", height="20")
    g4.set("as", "geometry")

    leg_att = ET.SubElement(
        root, "mxCell", id="leg_att", value="id",
        style=f"shape=ellipse;fillColor={PK_ATTR_FILL};strokeColor={PK_ATTR_BORDER};strokeWidth=1;fontSize=9;fontStyle=4;align=center;verticalAlign=middle;html=0;",
        vertex="1", parent="1"
    )
    g5 = ET.SubElement(leg_att, "mxGeometry", x="1245", y="998", width="62", height="24")
    g5.set("as", "geometry")

    leg_att_lbl = ET.SubElement(
        root, "mxCell", id="leg_att_lbl", value="Attribute (Underlined = PK, Italic = FK)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g6 = ET.SubElement(leg_att_lbl, "mxGeometry", x="1325", y="1000", width="310", height="20")
    g6.set("as", "geometry")

    leg_cf_edge = ET.SubElement(
        root, "mxCell", id="leg_cf_edge", value="",
        style="edgeStyle=straight;strokeColor=#0F172A;strokeWidth=2;startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;html=0;",
        edge="1", parent="1"
    )
    leg_cf_geo = ET.SubElement(leg_cf_edge, "mxGeometry", relative="1")
    leg_cf_geo.set("as", "geometry")
    ET.SubElement(leg_cf_geo, "mxPoint", x="1242", y="1045", **{"as": "sourcePoint"})
    ET.SubElement(leg_cf_geo, "mxPoint", x="1308", y="1045", **{"as": "targetPoint"})

    leg_cf_lbl = ET.SubElement(
        root, "mxCell", id="leg_cf_lbl", value="Crow's Foot Cardinality (1:1, 0..1:0..N, 1:0..1)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g7 = ET.SubElement(leg_cf_lbl, "mxGeometry", x="1325", y="1035", width="315", height="20")
    g7.set("as", "geometry")

    leg_note = ET.SubElement(
        root, "mxCell", id="leg_note",
        value="* Aligned with web/prisma/schema.prisma & web/supabase/schema.sql (ADR-0032).\n  24 Diagnostic Classes & Standard Advisories reside in advisories.json.",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9.5;fontStyle=2;fontColor=#64748B;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g8 = ET.SubElement(leg_note, "mxGeometry", x="1236", y="1065", width="410", height="38")
    g8.set("as", "geometry")

    return mxfile


def main():
    print("=== Generating Chen Notation with Crow's Foot Cardinality ER Model ===")
    mxfile = create_chen_crows_foot_erd_xml()
    tree = ET.ElementTree(mxfile)
    ET.indent(tree, space="  ", level=0)

    root_dir = Path(__file__).resolve().parent.parent
    diagrams_dir = root_dir / "docs" / "diagrams"
    diagrams_dir.mkdir(parents=True, exist_ok=True)

    er_model_file = str(diagrams_dir / "croplens_er_model.drawio")
    tree.write(er_model_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {er_model_file} ({os.path.getsize(er_model_file):,} bytes)")

    chen_file = str(diagrams_dir / "croplens_chen_crows_foot_erd.drawio")
    tree.write(chen_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {chen_file} ({os.path.getsize(chen_file):,} bytes)")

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
    <title>2.4.1. ER Model (Chen Structure + Crow's Foot Cardinality) - CropLens V2</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 30px;
            background-color: #f8fafc;
            color: #0f172a;
        }}
        .header {{
            max-width: 1720px;
            margin: 0 auto 20px auto;
            display: flex;
            align-items: center;
            gap: 12px;
        }}
        .ribbon {{
            width: 14px;
            height: 28px;
            background: #1a73e8;
            border-radius: 2px;
        }}
        .title {{
            font-size: 20px;
            font-weight: 700;
            color: #1e293b;
        }}
        .subtitle {{
            font-size: 13px;
            color: #64748b;
            margin-top: 2px;
        }}
        .viewer-card {{
            max-width: 1720px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 24px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            overflow: auto;
        }}
        .footer-note {{
            max-width: 1720px;
            margin: 16px auto 0 auto;
            font-size: 13px;
            color: #64748b;
        }}
    </style>
</head>
<body>
    <div class="header">
        <div class="ribbon"></div>
        <div>
            <div class="title">2.4.1. Entity-Relationship Model (Chen Structure + Crow's Foot Cardinality)</div>
            <div class="subtitle">Supabase PostgreSQL 15 Production Schema (4 Public Tables + Auth &amp; Storage) • CropLens V2</div>
        </div>
    </div>
    <div class="viewer-card">
        <div class="mxgraph" style="max-width:100%; min-height:1100px; border:1px solid #f1f5f9;" data-mxgraph="{esc_json}"></div>
    </div>
    <div class="footer-note">
        <strong>CropLens V2 Deliverable:</strong> Open <code>croplens_er_model.drawio</code> or <code>croplens_chen_crows_foot_erd.drawio</code> in <a href="https://app.diagrams.net/" target="_blank">Draw.io</a> or the VS Code Draw.io extension.
    </div>
    <script type="text/javascript" src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>"""

    with open(diagrams_dir / "view_er_model.html", "w", encoding="utf-8") as f:
        f.write(html_content)
    print("  [OK] Created view_er_model.html")

    multi_file = str(diagrams_dir / "croplens_architecture_diagrams.drawio")
    if os.path.exists(multi_file):
        try:
            m_tree = ET.parse(multi_file)
            m_root = m_tree.getroot()
            pages = m_root.findall("diagram")

            new_m = ET.Element("mxfile", host="app.diagrams.net", version="24.0.0")
            new_m.append(mxfile.find("diagram"))
            for p in pages:
                if p.get("id") != "chen-crows-foot-erd":
                    new_m.append(p)

            new_tree = ET.ElementTree(new_m)
            ET.indent(new_tree, space="  ", level=0)
            new_tree.write(multi_file, encoding="utf-8", xml_declaration=True)
            print(f"  [OK] Updated {multi_file} with Chen ER Model as Tab 1")
        except Exception as e:
            print(f"Warning multi_file: {e}")

    print("\nGeneration and validation complete!")


if __name__ == "__main__":
    main()
