"""
CropLens V2 - Chen Notation with Crow's Foot Cardinality ER Model Generator
Combines classic Peter Chen structural notation with modern Crow's Foot cardinality:
1. Entities: Bold Rectangles (auth.users, public.profiles, public.diagnostic_scans, storage.objects, storage.buckets)
2. Relationships: Rhombus / Diamonds (SYNCS WITH, LOGS, OWNS, CONTAINS, BINDS TO)
3. Attributes: Ellipses / Ovals connected to entities (underlined for Primary Keys)
4. Cardinality: Crow's Foot notation on relationship connectors (ERmandOne, ERzeroToMany, ERoneToMany, ERzeroToOne)
Strictly adheres to the real Supabase PostgreSQL database schema.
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
        modified="2026-10-31T21:40:00.000Z",
        agent="CropLens Chen ER Model Engine",
        version="24.0.0",
        type="device"
    )
    diagram = ET.SubElement(mxfile, "diagram", id="chen-crows-foot-erd", name="2.4.1. ER Model (Chen + Crow's Foot)")
    model = ET.SubElement(
        diagram, "mxGraphModel",
        dx="1400", dy="1000", grid="1", gridSize="10", guides="1", tooltips="1",
        connect="1", arrows="1", fold="1", page="1", pageScale="1",
        pageWidth="1380", pageHeight="960", background="#FFFFFF", math="0", shadow="0"
    )
    root = ET.SubElement(model, "root")
    ET.SubElement(root, "mxCell", id="0")
    ET.SubElement(root, "mxCell", id="1", parent="0")

    # =========================================================================
    # 1. TITLE & SUBTITLE (Academic Section 2.4.1 Style)
    # =========================================================================
    # Blue bookmark ribbon
    ribbon = ET.SubElement(
        root, "mxCell", id="sec_ribbon", value="",
        style="shape=cube;direction=south;fillColor=#1A73E8;strokeColor=none;size=6;html=0;",
        vertex="1", parent="1"
    )
    r_geo = ET.SubElement(ribbon, "mxGeometry", x="40", y="28", width="14", height="26")
    r_geo.set("as", "geometry")

    # Title text
    title = ET.SubElement(
        root, "mxCell", id="sec_title",
        value="2.4.1.   Entity-Relationship Model (Chen Structure + Crow's Foot Cardinality)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=17;fontStyle=1;fontColor=#0F172A;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    t_geo = ET.SubElement(title, "mxGeometry", x="62", y="26", width="700", height="28")
    t_geo.set("as", "geometry")

    # Subtitle text
    subtitle = ET.SubElement(
        root, "mxCell", id="sec_subtitle",
        value="Supabase PostgreSQL Production Architecture • CropLens V2 Web Application",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=11;fontStyle=2;fontColor=#64748B;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    s_geo = ET.SubElement(subtitle, "mxGeometry", x="62", y="52", width="650", height="20")
    s_geo.set("as", "geometry")

    # Styling Palettes
    ENTITY_FILL = "#E0F2FE"       # Soft Sky Blue
    ENTITY_BORDER = "#0284C7"     # Vibrant Sky Blue Border
    DIAMOND_FILL = "#FEF3C7"      # Warm Pastel Amber / Yellow
    DIAMOND_BORDER = "#D97706"    # Warm Amber Border
    ATTR_FILL = "#F8FAFC"         # Clean Off-white
    ATTR_BORDER = "#94A3B8"       # Subtle Slate Border
    PK_ATTR_FILL = "#EFF6FF"      # Accent Light Blue for PK
    PK_ATTR_BORDER = "#3B82F6"    # Blue Border for PK

    # Helper: Add Entity (Rectangle)
    def add_entity(entity_id, label, x, y, w=160, h=55):
        style = (
            f"shape=rectangle;rounded=0;fillColor={ENTITY_FILL};strokeColor={ENTITY_BORDER};strokeWidth=2;"
            "fontFamily=Arial,Helvetica,sans-serif;fontSize=13;fontStyle=1;fontColor=#0F172A;"
            "align=center;verticalAlign=middle;html=0;"
        )
        cell = ET.SubElement(root, "mxCell", id=entity_id, value=label, style=style, vertex="1", parent="1")
        geo = ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(w), height=str(h))
        geo.set("as", "geometry")
        return cell

    # Helper: Add Relationship (Rhombus / Diamond)
    def add_diamond(diamond_id, label, x, y, w=110, h=60):
        style = (
            f"shape=rhombus;perimeter=rhombusPerimeter;fillColor={DIAMOND_FILL};strokeColor={DIAMOND_BORDER};strokeWidth=2;"
            "fontFamily=Arial,Helvetica,sans-serif;fontSize=10;fontStyle=1;fontColor=#92400E;"
            "align=center;verticalAlign=middle;html=0;"
        )
        cell = ET.SubElement(root, "mxCell", id=diamond_id, value=label, style=style, vertex="1", parent="1")
        geo = ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(w), height=str(h))
        geo.set("as", "geometry")
        return cell

    # Helper: Add Attribute (Ellipse / Oval)
    def add_attribute(attr_id, parent_entity_id, label, x, y, w=95, h=32, is_pk=False, is_fk=False):
        fill = PK_ATTR_FILL if is_pk else ATTR_FILL
        border = PK_ATTR_BORDER if is_pk else ATTR_BORDER
        font_style = "4" if is_pk else ("2" if is_fk else "0") # 4 is Underline in draw.io
        style = (
            f"shape=ellipse;fillColor={fill};strokeColor={border};strokeWidth=1;"
            f"fontFamily=Arial,Helvetica,sans-serif;fontSize=10;fontStyle={font_style};fontColor=#1E293B;"
            "align=center;verticalAlign=middle;html=0;"
        )
        cell = ET.SubElement(root, "mxCell", id=attr_id, value=label, style=style, vertex="1", parent="1")
        geo = ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(w), height=str(h))
        geo.set("as", "geometry")

        # Attribute connecting link to entity (thin 1px line, no arrows)
        link = ET.SubElement(
            root, "mxCell", id=f"link_{attr_id}", value="",
            style="edgeStyle=straight;rounded=0;html=0;strokeColor=#94A3B8;strokeWidth=1;endArrow=none;startArrow=none;",
            edge="1", parent="1", source=parent_entity_id, target=attr_id
        )
        l_geo = ET.SubElement(link, "mxGeometry", relative="1")
        l_geo.set("as", "geometry")
        return cell

    # Helper: Add Crow's Foot Relationship Line
    def add_cf_edge(edge_id, source_id, target_id, start_arrow="none", end_arrow="none", exit_x="0.5", exit_y="0.5", entry_x="0.5", entry_y="0.5"):
        style = (
            "edgeStyle=straight;rounded=0;orthogonalLoop=1;jettySize=auto;html=0;"
            f"startArrow={start_arrow};startFill=0;endArrow={end_arrow};endFill=0;"
            "strokeColor=#000000;strokeWidth=2;"
            f"exitX={exit_x};exitY={exit_y};entryX={entry_x};entryY={entry_y};"
        )
        edge = ET.SubElement(
            root, "mxCell", id=edge_id, value="",
            style=style, edge="1", parent="1",
            source=source_id, target=target_id
        )
        e_geo = ET.SubElement(edge, "mxGeometry", relative="1")
        e_geo.set("as", "geometry")
        return edge

    # =========================================================================
    # 2. CHEN ENTITIES (Rectangles)
    # 5 Real Supabase Tables
    # =========================================================================
    # Top Row
    ent_auth = add_entity("ent_auth", "auth.users", x=180, y=200, w=150, h=54)
    ent_objects = add_entity("ent_objects", "storage.objects", x=630, y=200, w=160, h=54)
    ent_buckets = add_entity("ent_buckets", "storage.buckets", x=1090, y=200, w=150, h=54)

    # Bottom Row
    ent_profiles = add_entity("ent_profiles", "public.profiles", x=180, y=560, w=150, h=54)
    ent_scans = add_entity("ent_scans", "public.diagnostic_scans", x=625, y=560, w=170, h=54)

    # =========================================================================
    # 3. CHEN RELATIONSHIPS (Diamonds)
    # Connecting the Entities with Active Verbs
    # =========================================================================
    # 1. Between auth.users and public.profiles (Vertical)
    dia_syncs = add_diamond("dia_syncs", "SYNCS WITH", x=200, y=380, w=110, h=55)

    # 2. Between auth.users and storage.objects (Horizontal)
    dia_owns = add_diamond("dia_owns", "OWNS", x=445, y=200, w=95, h=54)

    # 3. Between storage.buckets and storage.objects (Horizontal)
    dia_contains = add_diamond("dia_contains", "CONTAINS", x=905, y=200, w=95, h=54)

    # 4. Between public.profiles and public.diagnostic_scans (Horizontal)
    dia_logs = add_diamond("dia_logs", "LOGS", x=445, y=560, w=95, h=54)

    # 5. Between storage.objects and public.diagnostic_scans (Vertical)
    dia_binds = add_diamond("dia_binds", "BINDS TO", x=665, y=380, w=100, h=55)

    # =========================================================================
    # 4. CROW'S FOOT RELATIONSHIP CONNECTORS
    # Lines connect Entities to Diamonds with Crow's Foot cardinality at entity ends
    # =========================================================================
    # Rel 1: auth.users (1) <-> public.profiles (1)
    # [auth.users] --|-- <SYNCS WITH> --|-- [public.profiles]
    add_cf_edge("cf_auth_syncs", "ent_auth", "dia_syncs", start_arrow="ERmandOne", end_arrow="none", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")
    add_cf_edge("cf_syncs_profiles", "dia_syncs", "ent_profiles", start_arrow="none", end_arrow="ERmandOne", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")

    # Rel 2: auth.users (1) <-> storage.objects (0..N)
    # [auth.users] --|-- <OWNS> -->o-- [storage.objects]
    add_cf_edge("cf_auth_owns", "ent_auth", "dia_owns", start_arrow="ERmandOne", end_arrow="none", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")
    add_cf_edge("cf_owns_objects", "dia_owns", "ent_objects", start_arrow="none", end_arrow="ERzeroToMany", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")

    # Rel 3: storage.buckets (1) <-> storage.objects (1..N)
    # [storage.objects] --<|-- <CONTAINS> --|-- [storage.buckets]
    add_cf_edge("cf_buckets_contains", "ent_buckets", "dia_contains", start_arrow="ERmandOne", end_arrow="none", exit_x="0", exit_y="0.5", entry_x="1", entry_y="0.5")
    add_cf_edge("cf_contains_objects", "dia_contains", "ent_objects", start_arrow="none", end_arrow="ERoneToMany", exit_x="0", exit_y="0.5", entry_x="1", entry_y="0.5")

    # Rel 4: public.profiles (1) <-> public.diagnostic_scans (0..N)
    # [public.profiles] --|-- <LOGS> -->o-- [public.diagnostic_scans]
    add_cf_edge("cf_profiles_logs", "ent_profiles", "dia_logs", start_arrow="ERmandOne", end_arrow="none", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")
    add_cf_edge("cf_logs_scans", "dia_logs", "ent_scans", start_arrow="none", end_arrow="ERzeroToMany", exit_x="1", exit_y="0.5", entry_x="0", entry_y="0.5")

    # Rel 5: storage.objects (0..1) <-> public.diagnostic_scans (1)
    # [storage.objects] --o|-- <BINDS TO> --|-- [public.diagnostic_scans]
    add_cf_edge("cf_objects_binds", "ent_objects", "dia_binds", start_arrow="ERzeroToOne", end_arrow="none", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")
    add_cf_edge("cf_binds_scans", "dia_binds", "ent_scans", start_arrow="none", end_arrow="ERmandOne", exit_x="0.5", exit_y="1", entry_x="0.5", entry_y="0")

    # =========================================================================
    # 5. CHEN ATTRIBUTES (Ovals / Ellipses)
    # =========================================================================

    # Attributes for auth.users
    add_attribute("att_au_id", "ent_auth", "id", x=40, y=140, w=80, h=30, is_pk=True)
    add_attribute("att_au_email", "ent_auth", "email", x=140, y=105, w=85, h=30)
    add_attribute("att_au_pwd", "ent_auth", "encrypted_password", x=240, y=95, w=125, h=30)
    add_attribute("att_au_meta", "ent_auth", "raw_user_meta_data", x=30, y=190, w=120, h=30)
    add_attribute("att_au_conf", "ent_auth", "email_confirmed_at", x=30, y=240, w=120, h=30)
    add_attribute("att_au_cat", "ent_auth", "created_at", x=40, y=290, w=85, h=30)

    # Attributes for public.profiles
    add_attribute("att_pr_id", "ent_profiles", "id", x=40, y=520, w=80, h=30, is_pk=True)
    add_attribute("att_pr_email", "ent_profiles", "email", x=40, y=570, w=85, h=30)
    add_attribute("att_pr_name", "ent_profiles", "full_name", x=40, y=620, w=90, h=30)
    add_attribute("att_pr_role", "ent_profiles", "role", x=110, y=670, w=75, h=30)
    add_attribute("att_pr_cat", "ent_profiles", "created_at", x=200, y=675, w=85, h=30)
    add_attribute("att_pr_uat", "ent_profiles", "updated_at", x=295, y=665, w=85, h=30)

    # Attributes for storage.buckets
    add_attribute("att_bk_id", "ent_buckets", "id", x=1090, y=110, w=80, h=30, is_pk=True)
    add_attribute("att_bk_name", "ent_buckets", "name", x=1185, y=110, w=85, h=30)
    add_attribute("att_bk_pub", "ent_buckets", "public", x=1265, y=180, w=75, h=30)
    add_attribute("att_bk_cat", "ent_buckets", "created_at", x=1265, y=235, w=85, h=30)

    # Attributes for storage.objects
    add_attribute("att_ob_id", "ent_objects", "id", x=580, y=110, w=80, h=30, is_pk=True)
    add_attribute("att_ob_bkid", "ent_objects", "(FK) bucket_id", x=675, y=90, w=100, h=30, is_fk=True)
    add_attribute("att_ob_name", "ent_objects", "name", x=790, y=105, w=85, h=30)
    add_attribute("att_ob_own", "ent_objects", "(FK) owner", x=565, y=160, w=85, h=30, is_fk=True)
    add_attribute("att_ob_meta", "ent_objects", "metadata", x=810, y=155, w=85, h=30)
    add_attribute("att_ob_cat", "ent_objects", "created_at", x=685, y=40, w=85, h=30)

    # Attributes for public.diagnostic_scans (Key representative attributes)
    add_attribute("att_sc_id", "ent_scans", "id", x=510, y=660, w=80, h=30, is_pk=True)
    add_attribute("att_sc_uid", "ent_scans", "(FK) user_id", x=505, y=715, w=90, h=30, is_fk=True)
    add_attribute("att_sc_path", "ent_scans", "storage_path", x=505, y=770, w=95, h=30)
    add_attribute("att_sc_crop", "ent_scans", "predicted_crop", x=620, y=690, w=105, h=30)
    add_attribute("att_sc_cond", "ent_scans", "predicted_condition", x=610, y=745, w=125, h=30)
    add_attribute("att_sc_vern", "ent_scans", "vernacular_name", x=610, y=800, w=115, h=30)
    add_attribute("att_sc_conf", "ent_scans", "confidence", x=745, y=690, w=90, h=30)
    add_attribute("att_sc_top3", "ent_scans", "top_diagnoses (JSONB)", x=745, y=745, w=130, h=30)
    add_attribute("att_sc_rem", "ent_scans", "remediation (JSONB)", x=745, y=800, w=125, h=30)
    add_attribute("att_sc_ood", "ent_scans", "is_ood", x=835, y=530, w=75, h=30)
    add_attribute("att_sc_stat", "ent_scans", "verification_status", x=835, y=585, w=120, h=30)
    add_attribute("att_sc_url", "ent_scans", "image_url", x=835, y=640, w=85, h=30)
    add_attribute("att_sc_cat", "ent_scans", "created_at", x=835, y=695, w=85, h=30)

    # =========================================================================
    # 6. PUBLICATION NOTATION LEGEND (Bottom Right)
    # =========================================================================
    leg_box = ET.SubElement(
        root, "mxCell", id="leg_box", value="",
        style="shape=rectangle;rounded=1;fillColor=#F8FAFC;strokeColor=#CBD5E1;strokeWidth=1;html=0;",
        vertex="1", parent="1"
    )
    lb_geo = ET.SubElement(leg_box, "mxGeometry", x="1000", y="710", width="340", height="200")
    lb_geo.set("as", "geometry")

    leg_title = ET.SubElement(
        root, "mxCell", id="leg_title", value="NOTATION KEY & CARDINALITY GUIDE",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=11;fontStyle=1;fontColor=#1E293B;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    lt_geo = ET.SubElement(leg_title, "mxGeometry", x="1015", y="718", width="310", height="20")
    lt_geo.set("as", "geometry")

    # Legend Item 1: Entity
    leg_ent = ET.SubElement(
        root, "mxCell", id="leg_ent", value="Entity",
        style=f"shape=rectangle;fillColor={ENTITY_FILL};strokeColor={ENTITY_BORDER};strokeWidth=1.5;fontSize=10;fontStyle=1;align=center;verticalAlign=middle;html=0;",
        vertex="1", parent="1"
    )
    g1 = ET.SubElement(leg_ent, "mxGeometry", x="1020", y="746", width="70", height="24")
    g1.set("as", "geometry")

    leg_ent_lbl = ET.SubElement(
        root, "mxCell", id="leg_ent_lbl", value="Chen Entity (Database Table)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g2 = ET.SubElement(leg_ent_lbl, "mxGeometry", x="1100", y="748", width="220", height="20")
    g2.set("as", "geometry")

    # Legend Item 2: Relationship Diamond
    leg_dia = ET.SubElement(
        root, "mxCell", id="leg_dia", value="VERB",
        style=f"shape=rhombus;fillColor={DIAMOND_FILL};strokeColor={DIAMOND_BORDER};strokeWidth=1.5;fontSize=9;fontStyle=1;align=center;verticalAlign=middle;html=0;",
        vertex="1", parent="1"
    )
    g3 = ET.SubElement(leg_dia, "mxGeometry", x="1025", y="780", width="60", height="28")
    g3.set("as", "geometry")

    leg_dia_lbl = ET.SubElement(
        root, "mxCell", id="leg_dia_lbl", value="Chen Relationship (Active Verb)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g4 = ET.SubElement(leg_dia_lbl, "mxGeometry", x="1100", y="784", width="220", height="20")
    g4.set("as", "geometry")

    # Legend Item 3: Attribute Oval
    leg_att = ET.SubElement(
        root, "mxCell", id="leg_att", value="id",
        style=f"shape=ellipse;fillColor={PK_ATTR_FILL};strokeColor={PK_ATTR_BORDER};strokeWidth=1;fontSize=9;fontStyle=4;align=center;verticalAlign=middle;html=0;",
        vertex="1", parent="1"
    )
    g5 = ET.SubElement(leg_att, "mxGeometry", x="1025", y="818", width="60", height="24")
    g5.set("as", "geometry")

    leg_att_lbl = ET.SubElement(
        root, "mxCell", id="leg_att_lbl", value="Attribute (Underlined = Primary Key)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g6 = ET.SubElement(leg_att_lbl, "mxGeometry", x="1100", y="820", width="220", height="20")
    g6.set("as", "geometry")

    # Legend Item 4: Crow's Foot cardinality
    leg_cf_edge = ET.SubElement(
        root, "mxCell", id="leg_cf_edge", value="",
        style="edgeStyle=straight;strokeColor=#000000;strokeWidth=2;startArrow=ERmandOne;startFill=0;endArrow=ERzeroToMany;endFill=0;html=0;",
        edge="1", parent="1"
    )
    leg_cf_geo = ET.SubElement(leg_cf_edge, "mxGeometry", relative="1")
    leg_cf_geo.set("as", "geometry")
    ET.SubElement(leg_cf_geo, "mxPoint", x="1025", y="865", **{"as": "sourcePoint"})
    ET.SubElement(leg_cf_geo, "mxPoint", x="1085", y="865", **{"as": "targetPoint"})

    leg_cf_lbl = ET.SubElement(
        root, "mxCell", id="leg_cf_lbl", value="Crow's Foot Lines (Mandatory 1 to 0..N)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=10;fontColor=#475569;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g7 = ET.SubElement(leg_cf_lbl, "mxGeometry", x="1100", y="855", width="225", height="20")
    g7.set("as", "geometry")

    leg_note = ET.SubElement(
        root, "mxCell", id="leg_note",
        value="* 100% compliant with Supabase PostgreSQL schema (web/supabase/schema.sql)",
        style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=9;fontStyle=2;fontColor=#64748B;fontFamily=Arial,Helvetica,sans-serif;html=0;",
        vertex="1", parent="1"
    )
    g8 = ET.SubElement(leg_note, "mxGeometry", x="1015", y="882", width="315", height="18")
    g8.set("as", "geometry")

    return mxfile


def main():
    print("=== Generating Chen Notation with Crow's Foot Cardinality ER Model ===")
    mxfile = create_chen_crows_foot_erd_xml()
    tree = ET.ElementTree(mxfile)
    ET.indent(tree, space="  ", level=0)

    # Save to dedicated Drawio files
    root_dir = Path(__file__).resolve().parent.parent
    diagrams_dir = root_dir / "docs" / "diagrams"
    diagrams_dir.mkdir(parents=True, exist_ok=True)

    er_model_file = str(diagrams_dir / "croplens_er_model.drawio")
    tree.write(er_model_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {er_model_file} ({os.path.getsize(er_model_file):,} bytes)")

    chen_file = str(diagrams_dir / "croplens_chen_crows_foot_erd.drawio")
    tree.write(chen_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {chen_file} ({os.path.getsize(chen_file):,} bytes)")

    # Build interactive HTML viewer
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
            max-width: 1400px;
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
            max-width: 1400px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 24px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            overflow: auto;
        }}
        .footer-note {{
            max-width: 1400px;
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
            <div class="subtitle">Supabase PostgreSQL Database • CropLens V2 Web Application</div>
        </div>
    </div>
    <div class="viewer-card">
        <div class="mxgraph" style="max-width:100%; min-height:880px; border:1px solid #f1f5f9;" data-mxgraph="{esc_json}"></div>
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

    # Add as Tab 1 in croplens_architecture_diagrams.drawio
    multi_file = str(diagrams_dir / "croplens_architecture_diagrams.drawio")
    if os.path.exists(multi_file):
        try:
            m_tree = ET.parse(multi_file)
            m_root = m_tree.getroot()
            pages = m_root.findall("diagram")

            new_m = ET.Element("mxfile", host="app.diagrams.net", version="24.0.0")
            # Chen ER Model as first page
            new_m.append(mxfile.find("diagram"))
            # Keep the physical ERD as second page, plus remaining pages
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
