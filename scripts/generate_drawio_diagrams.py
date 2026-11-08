"""
CropLens V2 - DrawIO Architecture Diagram Generator (Production Master)
Generates:
1. croplens_erd.drawio (Entity Relationship Diagram)
2. croplens_relational_model.drawio (Relational Model / Database Schema)
3. croplens_db_deployment_architecture.drawio (Database Deployment Architecture)
4. croplens_architecture_diagrams.drawio (Multi-page consolidated DrawIO file)
"""

import os
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Ensure workspace root and scripts are in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.abspath("."))

try:
    from generate_simple_erd import create_simple_erd_xml
    def build_physical_erd_crows_foot_diagram():
        return create_simple_erd_xml().find("diagram")
except ImportError:
    from scripts.generate_simple_erd import create_simple_erd_xml
    def build_physical_erd_crows_foot_diagram():
        return create_simple_erd_xml().find("diagram")

def create_base_mxfile():
    root = ET.Element(
        "mxfile",
        host="app.diagrams.net",
        modified="2026-10-31T18:30:00.000Z",
        agent="CropLens Diagram Architect V2",
        version="24.0.0",
        type="device"
    )
    return root

def create_diagram_element(name, diag_id, page_width=1800, page_height=1200):
    diagram = ET.Element("diagram", id=diag_id, name=name)
    model = ET.SubElement(
        diagram, "mxGraphModel",
        dx="1600", dy="1000", grid="1", gridSize="10", guides="1", tooltips="1",
        connect="1", arrows="1", fold="1", page="1", pageScale="1",
        pageWidth=str(page_width), pageHeight=str(page_height), math="0", shadow="0"
    )
    root = ET.SubElement(model, "root")
    ET.SubElement(root, "mxCell", id="0")
    ET.SubElement(root, "mxCell", id="1", parent="0")
    return diagram, root

def add_vertex(root, cell_id, value, style, x, y, width, height, parent="1"):
    cell = ET.SubElement(
        root, "mxCell",
        id=str(cell_id),
        value=value,
        style=style,
        vertex="1",
        parent=str(parent)
    )
    geo = ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(width), height=str(height))
    geo.set("as", "geometry")
    return cell

def add_edge(root, edge_id, source, target, value="", style="", points=None, parent="1"):
    cell = ET.SubElement(
        root, "mxCell",
        id=str(edge_id),
        value=value,
        style=style,
        edge="1",
        parent=str(parent),
        source=str(source),
        target=str(target)
    )
    geo = ET.SubElement(cell, "mxGeometry", relative="1")
    geo.set("as", "geometry")
    if points:
        arr = ET.SubElement(geo, "Array")
        arr.set("as", "points")
        for pt in points:
            p = ET.SubElement(arr, "mxPoint", x=str(pt[0]), y=str(pt[1]))
    return cell

# ==============================================================================
# DIAGRAM 1: ENTITY RELATIONSHIP DIAGRAM (ERD)
# ==============================================================================
def build_erd_diagram():
    diag, root = create_diagram_element("Entity Relationship Diagram (ERD)", "erd-page", 1780, 1180)
    
    # 1. Header Banner
    add_vertex(
        root, "erd_hdr",
        "&lt;b style='font-size:22px;letter-spacing:0.5px;'&gt;CropLens V2 — Entity Relationship Diagram (ERD)&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:13px;color:#93C5FD;'&gt;Conceptual &amp;amp; Logical Domain Model | Supabase PostgreSQL + Prisma ORM | Agricultural Foliar Pathology Domain&lt;/span&gt;",
        "shape=rectangle;rounded=1;fillColor=#0F172A;strokeColor=#1E293B;fontColor=#FFFFFF;align=center;verticalAlign=middle;shadow=1;html=1;",
        50, 20, 1680, 75
    )
    
    # Meta badge
    add_vertex(
        root, "erd_meta",
        "&lt;b&gt;Scope:&lt;/b&gt; 21 Foliar Pathologies &amp;bull; 3 Target Crops (Okra, Tomato, Eggplant) &amp;bull; 3-Tier IPM Protocols &amp;bull; Offline-First Telemetry",
        "shape=label;rounded=1;fillColor=#1E293B;strokeColor=#38BDF8;fontColor=#F8FAFC;align=center;verticalAlign=middle;fontSize=11;html=1;",
        1070, 37, 640, 40
    )

    # 2. Subsystem Background Containers
    # Subsystem A: Operational Telemetry & Auth
    add_vertex(
        root, "subsys_a",
        "&lt;b style='font-size:14px;color:#1E293B;'&gt;OPERATIONAL TELEMETRY &amp;amp; USER IDENTITY SUBSYSTEM&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:11px;color:#64748B;'&gt;Captures field user interactions, device camera uploads, inference outcomes, and audit histories&lt;/span&gt;",
        "shape=rectangle;rounded=1;dashed=1;dashPattern=6 4;strokeWidth=2;fillColor=#F8FAFC;strokeColor=#94A3B8;align=left;verticalAlign=top;spacingTop=12;spacingLeft=18;html=1;",
        50, 115, 760, 840
    )

    # Subsystem B: Domain Catalog & Knowledge Base
    add_vertex(
        root, "subsys_b",
        "&lt;b style='font-size:14px;color:#065F46;'&gt;BOTANICAL TAXONOMY &amp;amp; AGRONOMIC KNOWLEDGE BASE SUBSYSTEM&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:11px;color:#059669;'&gt;Master agricultural taxonomy, foliar disease catalog, and 3-tiered integrated pest management protocols&lt;/span&gt;",
        "shape=rectangle;rounded=1;dashed=1;dashPattern=6 4;strokeWidth=2;fillColor=#F0FDF4;strokeColor=#86EFAC;align=left;verticalAlign=top;spacingTop=12;spacingLeft=18;html=1;",
        840, 115, 890, 840
    )

    # --- ENTITY: PROFILES ---
    profiles_html = (
        "&lt;div style='background-color:#1E293B;color:#FFFFFF;padding:8px;font-weight:bold;font-size:14px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "PROFILES / USERS&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#94A3B8;'&gt;[Operational User Entity / Supabase Auth]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 12px;font-size:11px;line-height:1.7;text-align:left;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128273; id: UUID [PK]&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(auth.users.id)&lt;/i&gt;&lt;br/&gt;"
        "&lt;b style='color:#0D9488;'&gt;&amp;#10041; email: VARCHAR(255) [UQ]&lt;/b&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; full_name: VARCHAR(100) [NULL]&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; role: VARCHAR(20) &lt;i style='color:#E11D48;'&gt;('urban_farmer' | 'admin')&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; created_at: TIMESTAMPTZ &lt;i style='color:#64748B;'&gt;(DEFAULT now())&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; updated_at: TIMESTAMPTZ &lt;i style='color:#64748B;'&gt;(DEFAULT now())&lt;/i&gt;&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:6px 0;'&gt;"
        "&lt;span style='font-size:10px;color:#64748B;'&gt;&lt;b&gt;Security:&lt;/b&gt; Protected by Supabase RLS | Managed by Auth trigger&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "ent_profiles", profiles_html, "shape=rectangle;rounded=1;strokeColor=#334155;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 80, 180, 330, 225)

    # --- RELATIONSHIP DIAMOND 1: PROFILES -> DIAGNOSTIC_SCANS ---
    rel_profile_scan = (
        "&lt;b style='font-size:11px;color:#FFFFFF;'&gt;Performs &amp;amp;&lt;br/&gt;Records&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:9px;color:#FEF3C7;'&gt;1 : 0..N&lt;/span&gt;"
    )
    add_vertex(root, "rel_p_s", rel_profile_scan, "shape=rhombus;perimeter=rhombusPerimeter;fillColor=#B45309;strokeColor=#92400E;fontColor=#FFFFFF;align=center;verticalAlign=middle;shadow=1;html=1;", 190, 445, 110, 80)

    # --- ENTITY: DIAGNOSTIC_SCANS ---
    scans_html = (
        "&lt;div style='background-color:#9A3412;color:#FFFFFF;padding:8px;font-weight:bold;font-size:14px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "DIAGNOSTIC_SCANS / DIAGNOSIS_LOGS&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#FED7AA;'&gt;[Operational Telemetry &amp;amp; Inference Store]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 12px;font-size:11px;line-height:1.65;text-align:left;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128273; id: UUID [PK]&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(gen_random_uuid())&lt;/i&gt;&lt;br/&gt;"
        "&lt;b style='color:#C2410C;'&gt;&amp;#128279; user_id: UUID [FK -&amp;gt; profiles.id, CASCADE]&lt;/b&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; image_url: TEXT &lt;i style='color:#64748B;'&gt;(Public CDN endpoint)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; storage_path: TEXT &lt;i style='color:#64748B;'&gt;('{user_id}/{uuid}.jpg')&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; crop_context: VARCHAR(30) &lt;i style='color:#64748B;'&gt;('auto'|'okra'|'tomato'|'eggplant')&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; predicted_crop: VARCHAR(50) &lt;i style='color:#166534;'&gt;(Vegetable species)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; predicted_condition: VARCHAR(100) &lt;i style='color:#0E7490;'&gt;(Pathology class)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; vernacular_name: VARCHAR(150) [NULL] &lt;i style='color:#64748B;'&gt;(Tagalog label)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; confidence: FLOAT &lt;i style='color:#64748B;'&gt;(0.0000 - 1.0000)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; is_ood: BOOLEAN &lt;i style='color:#DC2626;'&gt;(OOD Cosine Gate &amp;tau;&amp;lt;0.50)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; top_diagnoses: JSONB &lt;i style='color:#64748B;'&gt;(Top-3 candidates array)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; remediation: JSONB &lt;i style='color:#16A34A;'&gt;(Cultural/Organic/Chemical snapshot)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; verifier_used: BOOLEAN &lt;i style='color:#7C3AED;'&gt;(Gemini 2.5 Flash cascade)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; verification_status: VARCHAR(30) &lt;i style='color:#64748B;'&gt;('local'|'verified')&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; diagnostic_rationale: TEXT [NULL] &lt;i style='color:#64748B;'&gt;(Multimodal reasoning)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; created_at: TIMESTAMPTZ &lt;i style='color:#64748B;'&gt;(DEFAULT now())&lt;/i&gt;&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:6px 0;'&gt;"
        "&lt;span style='font-size:10px;color:#64748B;'&gt;&lt;b&gt;Indexes:&lt;/b&gt; (user_id, created_at DESC) [Composite], (predicted_crop)&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "ent_scans", scans_html, "shape=rectangle;rounded=1;strokeColor=#EA580C;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 80, 565, 380, 370)

    # --- ENTITY: CROPS ---
    crops_html = (
        "&lt;div style='background-color:#065F46;color:#FFFFFF;padding:8px;font-weight:bold;font-size:14px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "CROPS&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#A7F3D0;'&gt;[Domain Master Catalog]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 12px;font-size:11px;line-height:1.75;text-align:left;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128273; crop_id: INT [PK]&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(Identity)&lt;/i&gt;&lt;br/&gt;"
        "&lt;b style='color:#0D9488;'&gt;&amp;#10041; crop_name: VARCHAR(50) [UQ]&lt;/b&gt; &lt;i style='color:#166534;'&gt;('Okra'|'Tomato'|'Eggplant')&lt;/i&gt;&lt;br/&gt;"
        "&lt;b style='color:#0D9488;'&gt;&amp;#10041; scientific_name: VARCHAR(100) [UQ]&lt;/b&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; local_name: VARCHAR(50) &lt;i style='color:#64748B;'&gt;('Okra'|'Kamatis'|'Talong')&lt;/i&gt;&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:6px 0;'&gt;"
        "&lt;span style='font-size:10px;color:#047857;'&gt;&lt;b&gt;Domain Scope:&lt;/b&gt; 3 High-Value Philippine Vegetable Crops&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "ent_crops", crops_html, "shape=rectangle;rounded=1;strokeColor=#059669;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 870, 180, 340, 205)

    # --- RELATIONSHIP DIAMOND 2: CROPS -> FOLIAR_CONDITIONS ---
    rel_crop_cond = (
        "&lt;b style='font-size:11px;color:#FFFFFF;'&gt;Hosts &amp;amp;&lt;br/&gt;Categorizes&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:9px;color:#D1FAE5;'&gt;1 : 1..N&lt;/span&gt;"
    )
    add_vertex(root, "rel_c_fc", rel_crop_cond, "shape=rhombus;perimeter=rhombusPerimeter;fillColor=#0D9488;strokeColor=#0F766E;fontColor=#FFFFFF;align=center;verticalAlign=middle;shadow=1;html=1;", 985, 420, 110, 80)

    # --- ENTITY: FOLIAR_CONDITIONS ---
    cond_html = (
        "&lt;div style='background-color:#0E7490;color:#FFFFFF;padding:8px;font-weight:bold;font-size:14px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "FOLIAR_CONDITIONS&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#CFFAFE;'&gt;[Pathology Classification Catalog]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 12px;font-size:11px;line-height:1.7;text-align:left;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128273; condition_id: INT [PK]&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(Identity)&lt;/i&gt;&lt;br/&gt;"
        "&lt;b style='color:#C2410C;'&gt;&amp;#128279; crop_id: INT [FK -&amp;gt; crops.crop_id, RESTRICT]&lt;/b&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; condition_name: VARCHAR(100) &lt;i style='color:#64748B;'&gt;(e.g. 'Early Blight')&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; vernacular_name: VARCHAR(150) &lt;i style='color:#64748B;'&gt;(Tagalog translation)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; pathogen_type: VARCHAR(30) &lt;i style='color:#B45309;'&gt;('Fungal'|'Bacterial'|'Viral'|'Pest'|'Healthy')&lt;/i&gt;&lt;br/&gt;"
        "&lt;b style='color:#0D9488;'&gt;&amp;#10041; class_index: INT [UQ]&lt;/b&gt; &lt;i style='color:#4338CA;'&gt;(ViT Head Index 0..20)&lt;/i&gt;&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:6px 0;'&gt;"
        "&lt;span style='font-size:10px;color:#0891B2;'&gt;&lt;b&gt;Taxonomy:&lt;/b&gt; 21 discrete diagnostic classes across 3 crops&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "ent_conditions", cond_html, "shape=rectangle;rounded=1;strokeColor=#0891B2;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 870, 545, 340, 235)

    # --- RELATIONSHIP DIAMOND 3: FOLIAR_CONDITIONS -> REMEDIATION_ADVISORIES ---
    rel_cond_adv = (
        "&lt;b style='font-size:11px;color:#FFFFFF;'&gt;Prescribes &amp;amp;&lt;br/&gt;Guides&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:9px;color:#DCFCE7;'&gt;1 : 1 (Strict)&lt;/span&gt;"
    )
    add_vertex(root, "rel_fc_ra", rel_cond_adv, "shape=rhombus;perimeter=rhombusPerimeter;fillColor=#15803D;strokeColor=#166534;fontColor=#FFFFFF;align=center;verticalAlign=middle;shadow=1;html=1;", 1255, 622, 110, 80)

    # --- ENTITY: REMEDIATION_ADVISORIES ---
    adv_html = (
        "&lt;div style='background-color:#166534;color:#FFFFFF;padding:8px;font-weight:bold;font-size:14px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "REMEDIATION_ADVISORIES&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#BBF7D0;'&gt;[Agronomic 3-Tier IPM Protocol]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 12px;font-size:11px;line-height:1.7;text-align:left;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128273; advisory_id: INT [PK]&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(Identity)&lt;/i&gt;&lt;br/&gt;"
        "&lt;b style='color:#C2410C;'&gt;&amp;#128279; condition_id: INT [FK, UQ -&amp;gt; foliar_conditions, CASCADE]&lt;/b&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; &lt;b style='color:#15803D;'&gt;cultural_remedy: TEXT&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(Sanitation, spacing, pruning)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; &lt;b style='color:#059669;'&gt;organic_remedy: TEXT&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(Bio-controls, botanical teas)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; &lt;b style='color:#DC2626;'&gt;chemical_remedy: TEXT&lt;/b&gt; &lt;i style='color:#64748B;'&gt;(DA/FPA approved active agents)&lt;/i&gt;&lt;br/&gt;"
        "&amp;nbsp;&amp;nbsp;&amp;bull; last_updated: TIMESTAMPTZ &lt;i style='color:#64748B;'&gt;(DEFAULT now())&lt;/i&gt;&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:6px 0;'&gt;"
        "&lt;span style='font-size:10px;color:#15803D;'&gt;&lt;b&gt;Standard:&lt;/b&gt; Compliant with PhilRice &amp;amp; BPI IPM standards&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "ent_advisories", adv_html, "shape=rectangle;rounded=1;strokeColor=#15803D;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1405, 545, 305, 235)

    # --- RELATIONSHIP DIAMOND 4 (Cross-subsystem): FOLIAR_CONDITIONS -> DIAGNOSTIC_SCANS ---
    rel_scan_cond = (
        "&lt;b style='font-size:11px;color:#FFFFFF;'&gt;Identified&lt;br/&gt;In&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:9px;color:#E0E7FF;'&gt;1 : 0..N&lt;/span&gt;"
    )
    add_vertex(root, "rel_fc_ds", rel_scan_cond, "shape=rhombus;perimeter=rhombusPerimeter;fillColor=#4338CA;strokeColor=#3730A3;fontColor=#FFFFFF;align=center;verticalAlign=middle;shadow=1;html=1;", 610, 680, 100, 75)

    # --- BOTANICAL TAXA CALLOUT (Right of Crops) ---
    taxa_card_html = (
        "&lt;div style='background-color:#047857;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "21 CROPLENS TARGET CLASSES BY CROP&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:10px;line-height:1.5;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#065F46;'&gt;&amp;#127793; Okra (6 classes):&lt;/b&gt; YVMV, Enation Leaf Curl, Cercospora Spot, Powdery Mildew, Leaf Miner, Healthy&lt;br/&gt;"
        "&lt;b style='color:#B45309;'&gt;&amp;#127813; Tomato (9 classes):&lt;/b&gt; Early Blight, Late Blight, Leaf Mold, Septoria Spot, Spider Mites, Target Spot, TYLCV, Bacterial Spot, Healthy&lt;br/&gt;"
        "&lt;b style='color:#581C87;'&gt;&amp;#127814; Eggplant (6 classes):&lt;/b&gt; Phomopsis Blight, Cercospora Spot, Little Leaf, Flea Beetle, Mosaic Virus, Healthy&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'&gt;"
        "&lt;span style='color:#64748B;'&gt;Model: DINOv3 ViT-B/16 (512x512 FixRes) with Sub-Center ArcMargin Cosine Head&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "erd_taxa_card", taxa_card_html, "shape=rectangle;rounded=1;strokeColor=#059669;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1255, 180, 455, 205)

    # --- EDGES WITH CARDINALITIES ---
    # 1. Profiles to Rel_P_S
    add_edge(root, "e_p_rel", "ent_profiles", "rel_p_s", "1 (One User)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#334155;strokeWidth=2;fontColor=#1E293B;fontSize=11;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    # 2. Rel_P_S to Diagnostic Scans
    add_edge(root, "e_rel_s", "rel_p_s", "ent_scans", "0..N (Many Scans)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#EA580C;strokeWidth=2;fontColor=#9A3412;fontSize=11;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")

    # 3. Crops to Rel_C_FC
    add_edge(root, "e_c_rel", "ent_crops", "rel_c_fc", "1 (One Crop)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=2;fontColor=#065F46;fontSize=11;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    # 4. Rel_C_FC to Foliar Conditions
    add_edge(root, "e_rel_fc", "rel_c_fc", "ent_conditions", "1..N (Pathologies)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0891B2;strokeWidth=2;fontColor=#0E7490;fontSize=11;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")

    # 5. Foliar Conditions to Rel_FC_RA
    add_edge(root, "e_fc_rel_ra", "ent_conditions", "rel_fc_ra", "1 (Condition)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0891B2;strokeWidth=2;fontColor=#0E7490;fontSize=11;exitX=1;exitY=0.5;entryX=0;entryY=0.5;")
    # 6. Rel_FC_RA to Remediation Advisories
    add_edge(root, "e_rel_ra_adv", "rel_fc_ra", "ent_advisories", "1 (IPM Protocol)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#15803D;strokeWidth=2;fontColor=#166534;fontSize=11;exitX=1;exitY=0.5;entryX=0;entryY=0.5;")

    # 7. Foliar Conditions to Rel_FC_DS
    add_edge(root, "e_fc_rel_ds", "ent_conditions", "rel_fc_ds", "1 (Diagnostic Class)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0891B2;strokeWidth=2;fontColor=#0E7490;fontSize=11;exitX=0;exitY=0.7;entryX=1;entryY=0.5;")
    # 8. Rel_FC_DS to Diagnostic Scans
    add_edge(root, "e_rel_ds_scans", "rel_fc_ds", "ent_scans", "0..N (Logged In)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#4338CA;strokeWidth=2;fontColor=#3730A3;fontSize=11;exitX=0;exitY=0.5;entryX=1;entryY=0.45;")

    # --- DOMAIN INFORMATION & LEGEND CARDS ---
    # Legend Box
    legend_html = (
        "&lt;b style='font-size:12px;color:#1E293B;'&gt;ERD NOTATION &amp;amp; ARCHITECTURE LEGEND&lt;/b&gt;&lt;br/&gt;"
        "&lt;table style='font-size:10px;width:100%;margin-top:4px;border-collapse:collapse;'&gt;"
        "&lt;tr&gt;&lt;td style='width:30%;'&gt;&lt;b style='color:#0284C7;'&gt;&amp;#128273; [PK]&lt;/b&gt; Primary Key&lt;/td&gt;&lt;td style='width:35%;'&gt;&lt;b style='color:#C2410C;'&gt;&amp;#128279; [FK]&lt;/b&gt; Foreign Key Constraint&lt;/td&gt;&lt;td style='width:35%;'&gt;&lt;b style='color:#0D9488;'&gt;&amp;#10041; [UQ]&lt;/b&gt; Unique Attribute&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td&gt;&lt;b&gt;1 : 0..N&lt;/b&gt; One-to-Zero-or-Many&lt;/td&gt;&lt;td&gt;&lt;b&gt;1 : 1..N&lt;/b&gt; One-to-One-or-Many&lt;/td&gt;&lt;td&gt;&lt;b&gt;1 : 1&lt;/b&gt; Strict One-to-One Mapping&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td colspan='3' style='padding-top:4px;color:#64748B;'&gt;&lt;i&gt;Note:&lt;/i&gt; User authentication and password hashes reside in Supabase managed &lt;b&gt;auth.users&lt;/b&gt;, isolating security credentials from application telemetry.&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "erd_legend", legend_html, "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;align=left;verticalAlign=top;spacing=8;html=1;shadow=1;", 50, 975, 760, 115)

    # 3-Tier IPM Architecture Note
    ipm_note_html = (
        "&lt;b style='font-size:12px;color:#166534;'&gt;THREE-TIERED INTEGRATED PEST MANAGEMENT (IPM) PROTOCOL&lt;/b&gt;&lt;br/&gt;"
        "&lt;table style='font-size:10px;width:100%;margin-top:4px;line-height:1.4;'&gt;"
        "&lt;tr&gt;&lt;td style='color:#15803D;'&gt;&lt;b&gt;1. Cultural Tier:&lt;/b&gt; Preventive sanitation, crop rotation, solarization, infected leaf rogueing, drip irrigation.&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='color:#059669;'&gt;&lt;b&gt;2. Organic Tier:&lt;/b&gt; Certified organic bio-pesticides (Neem oil, Bacillus subtilis, copper soaps, Trichoderma).&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='color:#DC2626;'&gt;&lt;b&gt;3. Chemical Tier:&lt;/b&gt; Judicious curative intervention with FPA-registered active ingredients (e.g., Mancozeb, Chlorothalonil).&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "erd_ipm_card", ipm_note_html, "shape=rectangle;rounded=1;fillColor=#F0FDF4;strokeColor=#86EFAC;strokeWidth=1.5;align=left;verticalAlign=top;spacing=8;html=1;shadow=1;", 840, 975, 890, 115)

    return diag

# ==============================================================================
# DIAGRAM 2: RELATIONAL MODEL / SCHEMA DIAGRAM
# ==============================================================================
def build_relational_diagram():
    diag, root = create_diagram_element("Relational Model (Schema Diagram)", "relational-page", 1850, 1250)
    
    # 1. Header Banner
    add_vertex(
        root, "rel_hdr",
        "&lt;b style='font-size:22px;letter-spacing:0.5px;'&gt;CropLens V2 — Relational Database Schema &amp;amp; Physical Model&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:13px;color:#93C5FD;'&gt;PostgreSQL 15 on Supabase Cloud | Prisma ORM Schema | Row Level Security (RLS) &amp;amp; Performance Indexes&lt;/span&gt;",
        "shape=rectangle;rounded=1;fillColor=#0F172A;strokeColor=#1E293B;fontColor=#FFFFFF;align=center;verticalAlign=middle;shadow=1;html=1;",
        50, 20, 1750, 75
    )
    
    # Subtitle Badge
    add_vertex(
        root, "rel_badge",
        "&lt;b&gt;Engine:&lt;/b&gt; Supabase Cloud PostgreSQL 15 &amp;bull; &lt;b&gt;Connection Pooler:&lt;/b&gt; PgBouncer Port 6543 (Transaction) &amp;bull; &lt;b&gt;ORM:&lt;/b&gt; Prisma Client JS",
        "shape=label;rounded=1;fillColor=#1E293B;strokeColor=#38BDF8;fontColor=#F8FAFC;align=center;verticalAlign=middle;fontSize=11;html=1;",
        1050, 37, 730, 40
    )

    # --- TABLE 1: auth.users (Supabase Auth System Table) ---
    auth_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#581C87;color:#FFFFFF;'&gt;&lt;th colspan='4' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;auth.users &lt;span style='font-size:10px;font-weight:normal;'&gt;[Supabase Auth]&lt;/span&gt;&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F3E8FF;font-weight:bold;color:#581C87;border-bottom:1px solid #D8B4FE;'&gt;&lt;td style='padding:4px 6px;'&gt;Key&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Column&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Type&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Modifiers&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0284C7;font-weight:bold;'&gt;PK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;UUID&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FAF5FF;'&gt;&lt;td style='padding:3px 6px;color:#0D9488;font-weight:bold;'&gt;UQ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;email&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(255)&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;encrypted_password&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(255)&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;Bcrypt hash&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FAF5FF;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;raw_user_meta_data&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;JSONB&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;DEFAULT '{}'&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;created_at&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TIMESTAMPTZ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;DEFAULT now()&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "tbl_auth", auth_html, "shape=rectangle;rounded=1;strokeColor=#7E22CE;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 60, 130, 360, 175)

    # --- TABLE 2: public.profiles ---
    profiles_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#1E293B;color:#FFFFFF;'&gt;&lt;th colspan='4' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;public.profiles &lt;span style='font-size:10px;font-weight:normal;'&gt;[Prisma: Profile]&lt;/span&gt;&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F1F5F9;font-weight:bold;color:#1E293B;border-bottom:1px solid #CBD5E1;'&gt;&lt;td style='padding:4px 6px;'&gt;Key&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Column&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Type&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Modifiers&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0284C7;font-weight:bold;'&gt;PK,FK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;UUID&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;REFERENCES auth.users(id) ON DELETE CASCADE&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:3px 6px;color:#0D9488;font-weight:bold;'&gt;UQ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;email&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL, UNIQUE&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;full_name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NULL&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:3px 6px;color:#B45309;font-weight:bold;'&gt;CHK&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;role&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;DEFAULT 'urban_farmer' CHECK ('urban_farmer'|'admin')&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;created_at&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TIMESTAMPTZ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT timezone('utc', now())&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;updated_at&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TIMESTAMPTZ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT timezone('utc', now())&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#EFF6FF;'&gt;&lt;td colspan='4' style='padding:5px 6px;font-size:10px;color:#1E40AF;'&gt;&lt;b&gt;RLS Policies:&lt;/b&gt; SELECT/UPDATE for (auth.uid() = id); Admin full SELECT via is_admin()&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "tbl_profiles", profiles_html, "shape=rectangle;rounded=1;strokeColor=#334155;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 60, 360, 380, 240)

    # --- TABLE 3: storage.objects (Supabase S3 Object Storage) ---
    storage_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#0369A1;color:#FFFFFF;'&gt;&lt;th colspan='4' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;storage.objects &lt;span style='font-size:10px;font-weight:normal;'&gt;[Bucket: 'scan-images']&lt;/span&gt;&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#E0F2FE;font-weight:bold;color:#0369A1;border-bottom:1px solid #BAE6FD;'&gt;&lt;td style='padding:4px 6px;'&gt;Key&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Column&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Type&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Modifiers&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0284C7;font-weight:bold;'&gt;PK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;UUID&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0F9FF;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;bucket_id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;REFERENCES storage.buckets('scan-images')&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0D9488;font-weight:bold;'&gt;UQ&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;Hierarchy: {user_id}/{scan_uuid}.jpg&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0F9FF;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;metadata&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;JSONB&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;Mime, width, height, size bytes&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#E0F2FE;'&gt;&lt;td colspan='4' style='padding:5px 6px;font-size:10px;color:#0369A1;'&gt;&lt;b&gt;Storage Policies:&lt;/b&gt; Public SELECT; INSERT/DELETE for auth user folder owner&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "tbl_storage", storage_html, "shape=rectangle;rounded=1;strokeColor=#0284C7;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 480, 130, 440, 180)

    # --- TABLE 4: public.diagnostic_scans ---
    scans_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#9A3412;color:#FFFFFF;'&gt;&lt;th colspan='4' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;public.diagnostic_scans &lt;span style='font-size:10px;font-weight:normal;'&gt;[Prisma: DiagnosticScan]&lt;/span&gt;&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFEDD5;font-weight:bold;color:#9A3412;border-bottom:1px solid #FDBA74;'&gt;&lt;td style='padding:4px 6px;'&gt;Key&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Column&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Type&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Modifiers / Defaults&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0284C7;font-weight:bold;'&gt;PK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;UUID&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;DEFAULT gen_random_uuid()&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;color:#C2410C;font-weight:bold;'&gt;FK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;user_id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;UUID&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;REFERENCES profiles(id) ON DELETE CASCADE&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;image_url&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (CDN Leaf Specimen URL)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;color:#0369A1;font-weight:bold;'&gt;REF&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;storage_path&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NULL (storage.objects.name ref)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;crop_context&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT 'auto'&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;predicted_crop&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL ('Okra'|'Tomato'|'Eggplant')&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;predicted_condition&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (e.g. 'Early Blight')&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;vernacular_name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NULL (Tagalog label)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;confidence&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;DOUBLE PRECISION&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (Float8 probability)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;is_ood&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;BOOLEAN&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT false&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;top_diagnoses&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;JSONB&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT '[]'::jsonb&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;remediation&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;JSONB&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT '{}'::jsonb&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;verifier_used&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;BOOLEAN&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT false&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;verification_status&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT 'local_resolved'&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;diagnostic_rationale&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NULL (Gemini multi-modal reason)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFF7ED;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;created_at&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TIMESTAMPTZ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT timezone('utc', now())&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#FFEDD5;'&gt;&lt;td colspan='4' style='padding:5px 6px;font-size:10px;color:#9A3412;'&gt;&lt;b&gt;Indexes:&lt;/b&gt; idx_scans_user_id, idx_scans_predicted_crop, idx_scans_created_at, idx_scans_user_created (user_id, created_at DESC)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#EFF6FF;'&gt;&lt;td colspan='4' style='padding:5px 6px;font-size:10px;color:#1E40AF;'&gt;&lt;b&gt;RLS Policies:&lt;/b&gt; SELECT/INSERT/UPDATE/DELETE FOR authenticated USING ((SELECT auth.uid()) = user_id); Admins via is_admin()&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "tbl_scans", scans_html, "shape=rectangle;rounded=1;strokeColor=#EA580C;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 480, 360, 440, 560)

    # --- TABLE 5: public.crops ---
    crops_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#065F46;color:#FFFFFF;'&gt;&lt;th colspan='4' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;public.crops &lt;span style='font-size:10px;font-weight:normal;'&gt;[Botanical Taxonomy]&lt;/span&gt;&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#D1FAE5;font-weight:bold;color:#065F46;border-bottom:1px solid #6EE7B7;'&gt;&lt;td style='padding:4px 6px;'&gt;Key&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Column&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Type&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Modifiers&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0284C7;font-weight:bold;'&gt;PK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;crop_id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;INT4&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;GENERATED ALWAYS AS IDENTITY&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#ECFDF5;'&gt;&lt;td style='padding:3px 6px;color:#0D9488;font-weight:bold;'&gt;UQ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;crop_name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(50)&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL, UNIQUE&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0D9488;font-weight:bold;'&gt;UQ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;scientific_name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(100)&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL, UNIQUE&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#ECFDF5;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;local_name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(50)&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (Filipino Vernacular)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#D1FAE5;'&gt;&lt;td colspan='4' style='padding:5px 6px;font-size:10px;color:#065F46;'&gt;&lt;b&gt;Taxa Catalog:&lt;/b&gt; 1: Okra, 2: Tomato (Kamatis), 3: Eggplant (Talong)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "tbl_crops", crops_html, "shape=rectangle;rounded=1;strokeColor=#059669;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 970, 130, 390, 195)

    # --- PRISMA SCHEMA & MIGRATION SPECIFICATION BOX (Right of Crops) ---
    prisma_spec_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#0F172A;color:#FFFFFF;'&gt;&lt;th colspan='2' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;PRISMA &amp;amp; DATABASE ARCHITECTURE SPECS&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:4px 6px;font-weight:bold;color:#4338CA;width:35%;'&gt;ORM Engine:&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Prisma Client JS (v5.x / Next.js 14)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:4px 6px;font-weight:bold;color:#059669;'&gt;Connection:&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;PgBouncer Port 6543 (?pgbouncer=true)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:4px 6px;font-weight:bold;color:#DC2626;'&gt;Migrations:&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Direct TCP Port 5432 (DIRECT_URL)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:4px 6px;font-weight:bold;color:#0E7490;'&gt;Row Security:&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;PostgreSQL RLS with Supabase Auth UID&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:4px 6px;font-weight:bold;color:#B45309;'&gt;JSONB Fields:&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;top_diagnoses (array), remediation (IPM)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:4px 6px;font-weight:bold;color:#7C3AED;'&gt;Cascade Rules:&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;ON DELETE CASCADE on all user telemetry&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "box_prisma_specs", prisma_spec_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1410, 130, 390, 195)

    # --- TABLE 6: public.foliar_conditions ---
    cond_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#0E7490;color:#FFFFFF;'&gt;&lt;th colspan='4' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;public.foliar_conditions &lt;span style='font-size:10px;font-weight:normal;'&gt;[21 Classes]&lt;/span&gt;&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#CFFAFE;font-weight:bold;color:#0E7490;border-bottom:1px solid #67E8F9;'&gt;&lt;td style='padding:4px 6px;'&gt;Key&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Column&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Type&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Modifiers&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0284C7;font-weight:bold;'&gt;PK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;condition_id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;INT4&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;GENERATED ALWAYS AS IDENTITY&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0FDFA;'&gt;&lt;td style='padding:3px 6px;color:#C2410C;font-weight:bold;'&gt;FK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;crop_id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;INT4&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;REFERENCES crops(crop_id) ON DELETE RESTRICT&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;condition_name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(100)&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (English botanical standard)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0FDFA;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;vernacular_name&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(150)&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (Tagalog vernacular label)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#B45309;font-weight:bold;'&gt;CHK&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;pathogen_type&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;VARCHAR(30)&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;CHECK ('Fungal'|'Bacterial'|'Viral'|'Pest'|'Healthy')&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0FDFA;'&gt;&lt;td style='padding:3px 6px;color:#0D9488;font-weight:bold;'&gt;UQ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;class_index&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;INT2&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;UNIQUE NOT NULL CHECK (0 &amp;lt;= class_index &amp;lt;= 20)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#CFFAFE;'&gt;&lt;td colspan='4' style='padding:5px 6px;font-size:10px;color:#0E7490;'&gt;&lt;b&gt;Indexes:&lt;/b&gt; idx_foliar_crop_id ON (crop_id), idx_foliar_class_index ON (class_index)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "tbl_conditions", cond_html, "shape=rectangle;rounded=1;strokeColor=#0891B2;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 970, 380, 390, 245)

    # --- TABLE 7: public.remediation_advisories ---
    adv_html = (
        "&lt;table style='width:100%;border-collapse:collapse;font-size:11px;'&gt;"
        "&lt;tr style='background-color:#15803D;color:#FFFFFF;'&gt;&lt;th colspan='4' style='padding:6px;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;public.remediation_advisories &lt;span style='font-size:10px;font-weight:normal;'&gt;[3-Tier IPM]&lt;/span&gt;&lt;/th&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#DCFCE7;font-weight:bold;color:#15803D;border-bottom:1px solid #86EFAC;'&gt;&lt;td style='padding:4px 6px;'&gt;Key&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Column&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Type&lt;/td&gt;&lt;td style='padding:4px 6px;'&gt;Modifiers&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;color:#0284C7;font-weight:bold;'&gt;PK&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;advisory_id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;INT4&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;GENERATED ALWAYS AS IDENTITY&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0FDF4;'&gt;&lt;td style='padding:3px 6px;color:#C2410C;font-weight:bold;'&gt;FK,UQ&lt;/td&gt;&lt;td style='padding:3px 6px;font-weight:bold;'&gt;condition_id&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;INT4&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;REFERENCES foliar_conditions(condition_id) ON DELETE CASCADE, UNIQUE&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;cultural_remedy&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (Sanitation, pruning, rotation)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0FDF4;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;organic_remedy&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (Neem oil, Bacillus, organics)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;chemical_remedy&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TEXT&lt;/td&gt;&lt;td style='padding:3px 6px;color:#DC2626;'&gt;NOT NULL (DA registered chemical controls)&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F0FDF4;'&gt;&lt;td style='padding:3px 6px;'&gt;&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;last_updated&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;TIMESTAMPTZ&lt;/td&gt;&lt;td style='padding:3px 6px;'&gt;NOT NULL DEFAULT timezone('utc', now())&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#DCFCE7;'&gt;&lt;td colspan='4' style='padding:5px 6px;font-size:10px;color:#15803D;'&gt;&lt;b&gt;Cardinality:&lt;/b&gt; UNIQUE constraint enforces 1:1 relationship between pathology and protocol&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "tbl_advisories", adv_html, "shape=rectangle;rounded=1;strokeColor=#16A34A;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1410, 380, 390, 245)

    # --- SECURITY HELPER FUNCTIONS BOX ---
    sec_funcs_html = (
        "&lt;div style='background-color:#1E1E2E;color:#FFFFFF;padding:8px;font-weight:bold;font-size:13px;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "POSTGRESQL STORED PROCEDURES, TRIGGERS &amp;amp; SECURITY DEFINERS&lt;/div&gt;"
        "&lt;div style='padding:10px 14px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#7C3AED;'&gt;1. FUNCTION public.is_admin() RETURNS BOOLEAN (SECURITY DEFINER)&lt;/b&gt;&lt;br/&gt;"
        "&lt;pre style='margin:2px 0;background-color:#F8FAFC;padding:4px;border:1px solid #E2E8F0;font-size:10px;'&gt;SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin');&lt;/pre&gt;"
        "&lt;span style='color:#64748B;'&gt;Prevents infinite RLS recursion by bypassing profile RLS during admin capability checks.&lt;/span&gt;&lt;br/&gt;&lt;br/&gt;"
        "&lt;b style='color:#059669;'&gt;2. TRIGGER on_auth_user_created ON auth.users&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='color:#64748B;'&gt;Executes &lt;code&gt;public.handle_new_user()&lt;/code&gt; after user insertion to automatically provision matching row in &lt;code&gt;public.profiles&lt;/code&gt;.&lt;/span&gt;&lt;br/&gt;&lt;br/&gt;"
        "&lt;b style='color:#B45309;'&gt;3. Optimized RLS Expression: &lt;code&gt;((SELECT auth.uid()) = user_id)&lt;/code&gt;&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='color:#64748B;'&gt;Executes session lookup once per query rather than once per evaluated row (100x+ faster sequential scans).&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "box_sec_funcs", sec_funcs_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 970, 675, 830, 245)

    # --- FOREIGN KEY CONNECTORS ---
    # 1. auth.users.id -> public.profiles.id
    add_edge(root, "fk_auth_profiles", "tbl_auth", "tbl_profiles", "1:1 CASCADE (auth.users.id -> profiles.id)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#7E22CE;strokeWidth=2;fontColor=#581C87;fontSize=10;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")

    # 2. profiles.id -> diagnostic_scans.user_id
    add_edge(root, "fk_profiles_scans", "tbl_profiles", "tbl_scans", "1:N CASCADE (profiles.id -> scans.user_id)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#EA580C;strokeWidth=2;fontColor=#9A3412;fontSize=10;exitX=1;exitY=0.4;entryX=0;entryY=0.25;")

    # 3. storage.objects.name -> diagnostic_scans.storage_path
    add_edge(root, "fk_storage_scans", "tbl_storage", "tbl_scans", "Object Path Reference (storage.objects.name)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0284C7;strokeWidth=2;fontColor=#0369A1;fontSize=10;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")

    # 4. crops.crop_id -> foliar_conditions.crop_id
    add_edge(root, "fk_crops_conditions", "tbl_crops", "tbl_conditions", "1:N RESTRICT (crops.crop_id -> conditions.crop_id)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=2;fontColor=#065F46;fontSize=10;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")

    # 5. foliar_conditions.condition_id -> remediation_advisories.condition_id
    add_edge(root, "fk_cond_adv", "tbl_conditions", "tbl_advisories", "1:1 CASCADE (conditions.condition_id -> advisories.condition_id)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#16A34A;strokeWidth=2;fontColor=#15803D;fontSize=10;exitX=1;exitY=0.4;entryX=0;entryY=0.4;")

    # 6. foliar_conditions.condition_name -> diagnostic_scans.predicted_condition
    add_edge(root, "fk_cond_scans", "tbl_conditions", "tbl_scans", "Logical Classification Link (predicted_condition)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0891B2;strokeWidth=1.5;dashed=1;fontColor=#0E7490;fontSize=10;exitX=0;exitY=0.6;entryX=1;entryY=0.55;", points=[[940, 527], [940, 668]])

    # --- SUMMARY LEGEND & PRISMA MAPPING FOOTER ---
    footer_html = (
        "&lt;b style='font-size:12px;color:#0F172A;'&gt;PHYSICAL SCHEMA DESIGN NOTES &amp;amp; PRISMA ORM SYNCHRONIZATION&lt;/b&gt;&lt;br/&gt;"
        "&lt;table style='font-size:10px;width:100%;margin-top:4px;border-collapse:collapse;line-height:1.5;'&gt;"
        "&lt;tr&gt;"
        "&lt;td style='width:33%;vertical-align:top;'&gt;&lt;b style='color:#0284C7;'&gt;&amp;#9632; Prisma Schema Mapping:&lt;/b&gt;&lt;br/&gt;Model &lt;code&gt;Profile&lt;/code&gt; maps to &lt;code&gt;profiles&lt;/code&gt;. Model &lt;code&gt;DiagnosticScan&lt;/code&gt; maps to &lt;code&gt;diagnostic_scans&lt;/code&gt;. Prisma relations enforce cascade deletion on scans when a profile is purged.&lt;/td&gt;"
        "&lt;td style='width:33%;vertical-align:top;'&gt;&lt;b style='color:#15803D;'&gt;&amp;#9632; Connection Pooling Configuration:&lt;/b&gt;&lt;br/&gt;Prisma connects via PgBouncer (&lt;code&gt;DATABASE_URL&lt;/code&gt;, port 6543, &lt;code&gt;?pgbouncer=true&lt;/code&gt;) with prepared statements disabled. Direct TCP (&lt;code&gt;DIRECT_URL&lt;/code&gt;, port 5432) is used for migrations.&lt;/td&gt;"
        "&lt;td style='width:34%;vertical-align:top;'&gt;&lt;b style='color:#EA580C;'&gt;&amp;#9632; Composite Indexing Strategy:&lt;/b&gt;&lt;br/&gt;The index &lt;code&gt;(user_id, created_at DESC)&lt;/code&gt; satisfies the mobile PWA history feed query with index-only backward scans, preventing costly sequential table sorts.&lt;/td&gt;"
        "&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "rel_footer", footer_html, "shape=rectangle;rounded=1;fillColor=#F8FAFC;strokeColor=#CBD5E1;strokeWidth=1.5;align=left;verticalAlign=top;spacing=8;html=1;shadow=1;", 50, 960, 1750, 120)

    return diag

# ==============================================================================
# DIAGRAM 3: DATABASE DEPLOYMENT ARCHITECTURE
# ==============================================================================
def build_deployment_diagram():
    diag, root = create_diagram_element("Database Deployment Architecture", "deployment-page", 1920, 1320)
    
    # 1. Header Banner
    add_vertex(
        root, "dep_hdr",
        "&lt;b style='font-size:22px;letter-spacing:0.5px;'&gt;CropLens V2 — Complete Database &amp;amp; System Deployment Architecture&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:13px;color:#93C5FD;'&gt;Decoupled Next.js BFF + Supabase Managed PostgreSQL + Dedicated Python FastAPI ML Inference + Cloud Verification Cascade&lt;/span&gt;",
        "shape=rectangle;rounded=1;fillColor=#0F172A;strokeColor=#1E293B;fontColor=#FFFFFF;align=center;verticalAlign=middle;shadow=1;html=1;",
        50, 20, 1820, 75
    )
    
    # Subtitle Badge
    add_vertex(
        root, "dep_badge",
        "&lt;b&gt;Topology:&lt;/b&gt; Multi-Tier Distributed Cloud &amp;bull; &lt;b&gt;Security:&lt;/b&gt; Zero-Trust TLS 1.3, Supabase RLS, JWT Auth &amp;bull; &lt;b&gt;Performance:&lt;/b&gt; 512x512 FixRes, PgBouncer",
        "shape=label;rounded=1;fillColor=#1E293B;strokeColor=#38BDF8;fontColor=#F8FAFC;align=center;verticalAlign=middle;fontSize=11;html=1;",
        1050, 37, 800, 40
    )

    # ==================== TIER CONTAINERS (4 COLUMNS) ====================
    # Tier 1: Client Tier
    add_vertex(
        root, "c_tier1",
        "&lt;b style='font-size:13px;color:#92400E;'&gt;TIER 1: CLIENT &amp;amp; EDGE PRESENTATION TIER&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:10px;color:#B45309;'&gt;Field capture devices, Service Worker caching &amp;amp; offline IndexedDB queue&lt;/span&gt;",
        "shape=rectangle;rounded=1;strokeColor=#F59E0B;strokeWidth=2;fillColor=#FFFBEB;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;html=1;",
        50, 115, 390, 890
    )

    # Tier 2: Frontend & BFF Tier
    add_vertex(
        root, "c_tier2",
        "&lt;b style='font-size:13px;color:#0F172A;'&gt;TIER 2: FRONTEND &amp;amp; BACKEND-FOR-FRONTEND (BFF)&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:10px;color:#475569;'&gt;Vercel Serverless Edge Platform &amp;bull; Next.js 14 App Router &amp;bull; Prisma Client ORM&lt;/span&gt;",
        "shape=rectangle;rounded=1;strokeColor=#64748B;strokeWidth=2;fillColor=#F8FAFC;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;html=1;",
        480, 115, 420, 890
    )

    # Tier 3: ML Inference Tier
    add_vertex(
        root, "c_tier3",
        "&lt;b style='font-size:13px;color:#312E81;'&gt;TIER 3: DEDICATED ML INFERENCE &amp;amp; AI CASCADE&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:10px;color:#4338CA;'&gt;Python FastAPI Microservice &amp;bull; TorchScript DINOv3 ViT-B/16 &amp;bull; Google Gemini 2.5 Flash&lt;/span&gt;",
        "shape=rectangle;rounded=1;strokeColor=#6366F1;strokeWidth=2;fillColor=#EEF2FF;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;html=1;",
        940, 115, 440, 890
    )

    # Tier 4: Supabase Database & Storage Tier
    add_vertex(
        root, "c_tier4",
        "&lt;b style='font-size:13px;color:#064E3B;'&gt;TIER 4: SUPABASE CLOUD DATABASE &amp;amp; STORAGE&lt;/b&gt;&lt;br/&gt;"
        "&lt;span style='font-size:10px;color:#047857;'&gt;Managed PostgreSQL 15 &amp;bull; PgBouncer Pooler (6543) &amp;bull; Row Level Security &amp;bull; S3 Storage&lt;/span&gt;",
        "shape=rectangle;rounded=1;strokeColor=#10B981;strokeWidth=2;fillColor=#ECFDF5;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;html=1;",
        1420, 115, 450, 890
    )

    # ==================== TIER 1 COMPONENTS ====================
    # Mobile Client / PWA
    mobile_html = (
        "&lt;div style='background-color:#D97706;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Urban Farmer Smartphone (Mobile PWA)&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;'&gt;[Android / iOS Modern Mobile Browser]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#B45309;'&gt;&amp;#128241; Next.js 14 Progressive Web App&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Ark UI Headless Primitives + Tailwind CSS&lt;br/&gt;"
        "&amp;bull; Camera Ingestion &amp;amp; Gallery Picker&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'&gt;"
        "&lt;b style='color:#059669;'&gt;&amp;#9881; Service Worker (sw.js)&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Cache Storage for App Shell &amp;amp; Icons&lt;br/&gt;"
        "&amp;bull; Dynamic Offline Routing &amp;amp; Network Listener&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128190; IndexedDB Engine ('PendingDiagnoses')&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Local Queue for captures with zero signal&lt;br/&gt;"
        "&amp;bull; Automatic background sync upon reconnection&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'&gt;"
        "&lt;b style='color:#7C3AED;'&gt;&amp;#128444; Client-Side Image Normalizer&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; HTML5 Canvas 2D downscaling to max 1024px&lt;br/&gt;"
        "&amp;bull; JPEG 85% compression (conserves 3G/4G data)&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_mobile", mobile_html, "shape=rectangle;rounded=1;strokeColor=#D97706;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 70, 165, 350, 310)

    # Desktop Client
    desktop_html = (
        "&lt;div style='background-color:#475569;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Campus Admin Workstation (Desktop Client)&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;'&gt;[Desktop Chrome / Edge / Firefox]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#1E293B;'&gt;&amp;#128187; Next.js 14 Admin Command Center&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Multi-Tenant Diagnostic Telemetry Dashboard&lt;br/&gt;"
        "&amp;bull; Real-time Campus Scan Feeds &amp;amp; Class Distribution&lt;br/&gt;"
        "&amp;bull; Confusion Matrix &amp;amp; Cloud Verifier Audit Logs&lt;br/&gt;"
        "&amp;bull; Agronomic IPM Knowledge Base Review Interface&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'&gt;"
        "&lt;span style='font-size:10px;color:#475569;'&gt;&lt;b&gt;Auth:&lt;/b&gt; Supabase JWT with &lt;code&gt;role = 'admin'&lt;/code&gt; claim&lt;/span&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_desktop", desktop_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 70, 520, 350, 190)

    # Edge Client Connectivity Badge
    edge_conn_html = (
        "&lt;div style='padding:6px;font-size:10px;color:#92400E;line-height:1.4;text-align:center;'&gt;"
        "&lt;b&gt;&amp;#128225; Field Connectivity Profile:&lt;/b&gt;&lt;br/&gt;"
        "Intermittent 3G / 4G Cellular &amp;amp; Local Campus WiFi&lt;br/&gt;"
        "Full offline resilience via Service Worker + IndexedDB"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_conn_badge", edge_conn_html, "shape=rectangle;rounded=1;strokeColor=#F59E0B;strokeWidth=1;fillColor=#FEF3C7;html=1;", 70, 740, 350, 60)

    # ==================== TIER 2 COMPONENTS (VERCEL BFF) ====================
    # Next.js 14 App Router
    nextjs_html = (
        "&lt;div style='background-color:#0F172A;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Next.js 14 App Router (Vercel Serverless)&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#94A3B8;'&gt;[BFF Gateway &amp;amp; Route Handlers]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#0F172A;'&gt;&amp;#9889; Server Actions &amp;amp; Controllers&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; &lt;code&gt;app/actions/diagnose.ts&lt;/code&gt; (Form dispatch)&lt;br/&gt;"
        "&amp;bull; &lt;code&gt;POST /api/predict&lt;/code&gt; (FastAPI proxy &amp;amp; cascade)&lt;br/&gt;"
        "&amp;bull; &lt;code&gt;GET /api/history&lt;/code&gt; (Paginated scan queries)&lt;br/&gt;"
        "&amp;bull; &lt;code&gt;POST /api/sync&lt;/code&gt; (IndexedDB queue batch flush)&lt;br/&gt;"
        "&amp;bull; &lt;code&gt;GET /api/health&lt;/code&gt; (Microservice probe)&lt;br/&gt;"
        "&lt;hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'&gt;"
        "&lt;b style='color:#7C3AED;'&gt;&amp;#128272; Auth &amp;amp; Session Verifier&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Extracts &amp;amp; validates Supabase JWT Bearer token&lt;br/&gt;"
        "&amp;bull; Injects authenticated &lt;code&gt;userId&lt;/code&gt; into downstream operations&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_nextjs", nextjs_html, "shape=rectangle;rounded=1;strokeColor=#1E293B;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 500, 165, 380, 240)

    # Prisma Client ORM
    prisma_html = (
        "&lt;div style='background-color:#1E1E2E;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Prisma Client ORM Engine&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#C7D2FE;'&gt;[Type-Safe Data Access Layer]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#4338CA;'&gt;&amp;#128196; Schema Models:&lt;/b&gt; &lt;code&gt;Profile&lt;/code&gt;, &lt;code&gt;DiagnosticScan&lt;/code&gt;&lt;br/&gt;"
        "&lt;b style='color:#059669;'&gt;&amp;#128268; Connection Pooling Adapter:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Targets PgBouncer Transaction Pooler on Port 6543&lt;br/&gt;"
        "&amp;bull; Prepared statements disabled (&lt;code&gt;pgbouncer=true&lt;/code&gt;)&lt;br/&gt;"
        "&amp;bull; Prevents serverless connection spikes from lambdas&lt;br/&gt;"
        "&lt;b style='color:#DC2626;'&gt;&amp;#128295; Direct Migration URL:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Direct Session TCP Port 5432 for CLI schema migrations&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_prisma", prisma_html, "shape=rectangle;rounded=1;strokeColor=#4338CA;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 500, 440, 380, 205)

    # Vercel Environment Secrets Vault
    secrets_html = (
        "&lt;div style='background-color:#334155;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Vercel Secure Secrets &amp;amp; Env Vault&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#CBD5E1;'&gt;[Serverless Environment Variables]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:10px;line-height:1.5;background-color:#FFFFFF;'&gt;"
        "&amp;bull; &lt;b&gt;DATABASE_URL:&lt;/b&gt; &lt;code&gt;postgres://...:6543/postgres?pgbouncer=true&lt;/code&gt;&lt;br/&gt;"
        "&amp;bull; &lt;b&gt;DIRECT_URL:&lt;/b&gt; &lt;code&gt;postgres://...:5432/postgres&lt;/code&gt;&lt;br/&gt;"
        "&amp;bull; &lt;b&gt;NEXT_PUBLIC_SUPABASE_URL&lt;/b&gt; &amp;amp; &lt;b&gt;ANON_KEY&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; &lt;b&gt;SUPABASE_SERVICE_ROLE_KEY&lt;/b&gt; (Server-only operations)&lt;br/&gt;"
        "&amp;bull; &lt;b&gt;FASTAPI_INFERENCE_URL&lt;/b&gt; (Private microservice host)&lt;br/&gt;"
        "&amp;bull; &lt;b&gt;GEMINI_API_KEY&lt;/b&gt; (Cloud cascade verification)&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_secrets", secrets_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 500, 680, 380, 160)

    # ==================== TIER 3 COMPONENTS (FASTAPI ML & CASCADE) ====================
    # FastAPI Microservice Container
    fastapi_html = (
        "&lt;div style='background-color:#312E81;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Python FastAPI Inference Microservice (Port 8000)&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#C7D2FE;'&gt;[Uvicorn ASGI + PyTorch TorchScript Engine]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#4338CA;'&gt;&amp;#128260; REST API Endpoints:&lt;/b&gt; &lt;code&gt;POST /predict&lt;/code&gt;, &lt;code&gt;GET /health&lt;/code&gt;&lt;br/&gt;"
        "&lt;b style='color:#059669;'&gt;&amp;#128444; 512x512 FixRes Preprocessing Pipeline:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Bicubic interpolation + ImageNet normalization&lt;br/&gt;"
        "&lt;b style='color:#7C3AED;'&gt;&amp;#129504; TorchScript DINOv3 ViT-B/16 Backbone:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; 2D Axial RoPE positional encoding (343MB artifact)&lt;br/&gt;"
        "&amp;bull; Bit-exact, zero-Python JIT execution on GPU/AVX2&lt;br/&gt;"
        "&lt;b style='color:#B45309;'&gt;&amp;#127919; Sub-Center ArcMargin Cosine Head:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; 3 sub-centers per class (captures intra-class symptom variance)&lt;br/&gt;"
        "&lt;b style='color:#2563EB;'&gt;&amp;#128260; 3-View Test-Time Augmentation (TTA):&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Original, Horizontal Flip, Vertical Flip prediction ensemble&lt;br/&gt;"
        "&lt;b style='color:#DC2626;'&gt;&amp;#128737; Out-of-Distribution (OOD) Cosine Gate:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Threshold &amp;tau; = 0.50 rejects non-leaf / invalid foliage&lt;br/&gt;"
        "&lt;b style='color:#0D9488;'&gt;&amp;#128202; Top-3 Differential Diagnosis Candidate Selector&lt;/b&gt;&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_fastapi", fastapi_html, "shape=rectangle;rounded=1;strokeColor=#4338CA;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 960, 165, 400, 320)

    # Cloud Cascade Gate
    cascade_gate_html = (
        "&lt;div style='background-color:#581C87;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Confidence-Gated Cascade Controller&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#F3E8FF;'&gt;[ADR-0019 Dual-Tier Verification Router]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#059669;'&gt;&amp;#9989; Confidence &amp;ge; 0.85 &amp;amp; Local Resolved:&lt;/b&gt;&lt;br/&gt;"
        "Return local Top-3 diagnosis &amp;amp; 3-tier IPM advisory immediately (&amp;lt;45ms).&lt;br/&gt;"
        "&lt;b style='color:#7C3AED;'&gt;&amp;#9889; Confidence &amp;lt; 0.85 OR Ambiguous Diagnosis:&lt;/b&gt;&lt;br/&gt;"
        "Dispatch image + candidate priors to Cloud Verifier Cascade.&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_cascade", cascade_gate_html, "shape=rectangle;rounded=1;strokeColor=#7E22CE;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 960, 520, 400, 130)

    # Google Gemini 2.5 Flash API
    gemini_html = (
        "&lt;div style='background-color:#701A75;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Google Gemini 2.5 Flash API (Cloud Verifier)&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#F5D0FE;'&gt;[Multimodal Vision-Language Verification]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#A21CAF;'&gt;&amp;#128065; Visual Diagnostic Rationale:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Confirms fine-grained foliar lesions &amp;amp; chlorotic halos&lt;br/&gt;"
        "&amp;bull; Resolves borderline fungal vs. bacterial symptom overlap&lt;br/&gt;"
        "&lt;b style='color:#059669;'&gt;&amp;#127807; Dynamic Remediation Synthesis:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Adapts 3-tier IPM advice to current weather and lesion severity&lt;br/&gt;"
        "&amp;bull; Returns structured rationale into &lt;code&gt;diagnostic_rationale&lt;/code&gt;&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_gemini", gemini_html, "shape=rectangle;rounded=1;strokeColor=#A21CAF;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 960, 685, 400, 185)

    # ==================== TIER 4 COMPONENTS (SUPABASE CLOUD) ====================
    # Connection Gateways: PgBouncer + Direct Session
    gateways_html = (
        "&lt;div style='background-color:#065F46;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Supabase Network Gateways &amp;amp; Connection Pooler&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#A7F3D0;'&gt;[Dual-Port Postgres Ingress]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#059669;'&gt;&amp;#128268; PgBouncer Pooler (Port 6543, Transaction Mode):&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Manages up to 10,000+ stateless connections from Vercel Lambdas&lt;br/&gt;"
        "&amp;bull; Releases Postgres backend connections immediately upon query completion&lt;br/&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128295; Direct PostgreSQL Session (Port 5432):&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Stateful connection dedicated for Prisma migrations &amp;amp; DDL scripts&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_gateways", gateways_html, "shape=rectangle;rounded=1;strokeColor=#059669;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1440, 165, 410, 160)

    # Managed PostgreSQL 15 Engine
    postgres_html = (
        "&lt;div style='background-color:#0F172A;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Supabase Managed PostgreSQL 15 DBMS&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#94A3B8;'&gt;[Relational Engine &amp;amp; Row Level Security]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#DC2626;'&gt;&amp;#128737; Row Level Security (RLS) Engine:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; User privacy: &lt;code&gt;(SELECT auth.uid()) = user_id&lt;/code&gt; evaluated once&lt;br/&gt;"
        "&amp;bull; Admin bypass: &lt;code&gt;public.is_admin()&lt;/code&gt; security definer function&lt;br/&gt;"
        "&lt;b style='color:#1E293B;'&gt;&amp;#128196; Relational Data Model:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; &lt;b&gt;profiles&lt;/b&gt; &amp;bull; &lt;b&gt;diagnostic_scans&lt;/b&gt; &lt;i style='color:#9A3412;'&gt;(JSONB Top-3 &amp;amp; Remediation)&lt;/i&gt;&lt;br/&gt;"
        "&amp;bull; &lt;b&gt;crops&lt;/b&gt; &amp;bull; &lt;b&gt;foliar_conditions&lt;/b&gt; &amp;bull; &lt;b&gt;remediation_advisories&lt;/b&gt;&lt;br/&gt;"
        "&lt;b style='color:#4338CA;'&gt;&amp;#128269; Composite B-Tree Indexes:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; &lt;code&gt;idx_scans_user_created (user_id, created_at DESC)&lt;/code&gt;&lt;br/&gt;"
        "&amp;bull; &lt;code&gt;idx_scans_predicted_crop (predicted_crop)&lt;/code&gt;&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_postgres", postgres_html, "shape=rectangle;rounded=1;strokeColor=#1E293B;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1440, 350, 410, 215)

    # Supabase Storage Bucket
    storage_html = (
        "&lt;div style='background-color:#0369A1;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Supabase Storage Engine (S3-Compatible)&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#BAE6FD;'&gt;[Public Object Bucket: 'scan-images']&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&lt;b style='color:#0284C7;'&gt;&amp;#128444; Leaf Imagery Repository:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Path hierarchy: &lt;code&gt;scan-images/{user_id}/{scan_uuid}.jpg&lt;/code&gt;&lt;br/&gt;"
        "&amp;bull; Global Edge CDN Caching for sub-second image asset loading&lt;br/&gt;"
        "&lt;b style='color:#DC2626;'&gt;&amp;#128272; Storage RLS Access Policies:&lt;/b&gt;&lt;br/&gt;"
        "&amp;bull; Public read access for diagnostic review cards&lt;br/&gt;"
        "&amp;bull; Authenticated upload restricted to caller folder prefix&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_storage", storage_html, "shape=rectangle;rounded=1;strokeColor=#0284C7;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1440, 590, 410, 160)

    # Supabase Auth Service
    auth_service_html = (
        "&lt;div style='background-color:#581C87;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;border-top-left-radius:6px;border-top-right-radius:6px;'&gt;"
        "Supabase Auth Service (GoTrue Engine)&lt;br/&gt;&lt;span style='font-size:10px;font-weight:normal;color:#E9D5FF;'&gt;[Cryptographic Identity Provider]&lt;/span&gt;&lt;/div&gt;"
        "&lt;div style='padding:8px 10px;font-size:11px;line-height:1.6;background-color:#FFFFFF;'&gt;"
        "&amp;bull; RS256/HS256 signed JSON Web Tokens (JWT) with user ID &amp;amp; role claims&lt;br/&gt;"
        "&amp;bull; Fires &lt;code&gt;on_auth_user_created&lt;/code&gt; trigger to sync with &lt;code&gt;profiles&lt;/code&gt;&lt;br/&gt;"
        "&lt;/div&gt;"
    )
    add_vertex(root, "node_auth_svc", auth_service_html, "shape=rectangle;rounded=1;strokeColor=#7E22CE;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;html=1;", 1440, 775, 410, 105)

    # ==================== DATA FLOW EDGES & PROTOCOLS ====================
    # 1. Mobile PWA -> Next.js BFF (Inference Request)
    add_edge(
        root, "e_mobile_nextjs", "node_mobile", "node_nextjs",
        "HTTPS / TLS 1.3 (Port 443)&lt;br/&gt;&lt;b&gt;POST /api/predict (Multipart/Form + JWT)&lt;/b&gt;",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#D97706;strokeWidth=2.5;fontColor=#B45309;fontSize=10;exitX=1;exitY=0.25;entryX=0;entryY=0.25;"
    )

    # 2. Desktop Admin -> Next.js BFF (Telemetry & Queries)
    add_edge(
        root, "e_desktop_nextjs", "node_desktop", "node_nextjs",
        "HTTPS / TLS 1.3 (Port 443)&lt;br/&gt;&lt;b&gt;GET /api/history (Admin Session)&lt;/b&gt;",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#475569;strokeWidth=2;fontColor=#1E293B;fontSize=10;exitX=1;exitY=0.3;entryX=0;entryY=0.75;"
    )

    # 3. Next.js BFF -> FastAPI Microservice (Inference Dispatch)
    add_edge(
        root, "e_nextjs_fastapi", "node_nextjs", "node_fastapi",
        "Private HTTPS / mTLS (Port 8000)&lt;br/&gt;&lt;b&gt;POST /predict (Image Stream + Crop Prior)&lt;/b&gt;",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#4338CA;strokeWidth=2.5;fontColor=#312E81;fontSize=10;exitX=1;exitY=0.3;entryX=0;entryY=0.3;"
    )

    # 4. FastAPI -> Cascade Gate
    add_edge(
        root, "e_fastapi_cascade", "node_fastapi", "node_cascade",
        "Internal Confidence Evaluation (&amp;theta; = 0.85)",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#7E22CE;strokeWidth=2;fontColor=#581C87;fontSize=10;exitX=0.5;exitY=1;entryX=0.5;entryY=0;"
    )

    # 5. Cascade Gate -> Gemini 2.5 Flash (When confidence < 0.85)
    add_edge(
        root, "e_cascade_gemini", "node_cascade", "node_gemini",
        "External HTTPS TLS 443&lt;br/&gt;&lt;b&gt;Vision Verification Request&lt;/b&gt;",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#A21CAF;strokeWidth=2;fontColor=#701A75;fontSize=10;exitX=0.5;exitY=1;entryX=0.5;entryY=0;"
    )

    # 6. Next.js BFF -> PgBouncer Pooler (Database Ingestion)
    add_edge(
        root, "e_nextjs_pgbouncer", "node_prisma", "node_gateways",
        "Pooled TLS PostgreSQL (Port 6543)&lt;br/&gt;&lt;b&gt;Prisma Client Query &amp;amp; Ingestion&lt;/b&gt;",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=2.5;fontColor=#065F46;fontSize=10;exitX=1;exitY=0.3;entryX=0;entryY=0.5;",
        points=[[910, 502], [910, 245]]
    )

    # 7. PgBouncer -> Managed PostgreSQL 15
    add_edge(
        root, "e_pgbouncer_postgres", "node_gateways", "node_postgres",
        "Internal Transaction Ingress",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=2;fontColor=#065F46;fontSize=10;exitX=0.5;exitY=1;entryX=0.5;entryY=0;"
    )

    # 8. Next.js BFF -> Supabase Storage (Image Upload)
    add_edge(
        root, "e_nextjs_storage", "node_nextjs", "node_storage",
        "S3 REST API HTTPS 443&lt;br/&gt;&lt;b&gt;Upload to 'scan-images'&lt;/b&gt;",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0284C7;strokeWidth=2;fontColor=#0369A1;fontSize=10;exitX=1;exitY=0.7;entryX=0;entryY=0.3;",
        points=[[920, 333], [920, 638]]
    )

    # 9. Mobile PWA -> Supabase Auth (Auth Handshake & Token Refresh)
    add_edge(
        root, "e_mobile_auth", "node_mobile", "node_auth_svc",
        "HTTPS / TLS 1.3 (Port 443) Direct Auth Handshake &amp; JWT Refresh",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#7E22CE;strokeWidth=1.5;dashed=1;fontColor=#581C87;fontSize=10;exitX=0.5;exitY=1;entryX=0;entryY=0.5;",
        points=[[245, 930], [1400, 930], [1400, 827]]
    )

    # 10. Direct Migration CLI -> Direct PostgreSQL Session (Port 5432)
    add_edge(
        root, "e_prisma_direct", "node_prisma", "node_gateways",
        "Direct TCP Session (Port 5432) &amp;bull; Prisma Migrate Deploy",
        "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0284C7;strokeWidth=1.5;dashed=1;fontColor=#0369A1;fontSize=10;exitX=1;exitY=0.7;entryX=0;entryY=0.8;",
        points=[[910, 584], [910, 293]]
    )

    # ==================== FOOTER SPECIFICATIONS & PROTOCOLS TABLE ====================
    foot_html = (
        "&lt;b style='font-size:12px;color:#0F172A;'&gt;CROPLENS V2 DATABASE &amp;amp; SYSTEM DEPLOYMENT ARCHITECTURE SPECIFICATIONS&lt;/b&gt;&lt;br/&gt;"
        "&lt;table style='font-size:10px;width:100%;margin-top:6px;border-collapse:collapse;line-height:1.5;'&gt;"
        "&lt;tr style='background-color:#E2E8F0;font-weight:bold;'&gt;"
        "&lt;td style='padding:4px 8px;'&gt;Channel / Boundary&lt;/td&gt;&lt;td style='padding:4px 8px;'&gt;Protocol &amp;amp; Port&lt;/td&gt;&lt;td style='padding:4px 8px;'&gt;Authentication / Security&lt;/td&gt;&lt;td style='padding:4px 8px;'&gt;Operational Function &amp;amp; Payload&lt;/td&gt;"
        "&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 8px;font-weight:bold;color:#D97706;'&gt;Client &amp;rarr; Vercel BFF&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;HTTPS / TLS 1.3 (Port 443)&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Bearer Supabase JWT Token&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Multipart leaf upload, IndexedDB batch sync, scan history retrieval&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:3px 8px;font-weight:bold;color:#4338CA;'&gt;Vercel BFF &amp;rarr; Python FastAPI&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Private HTTPS / mTLS (Port 8000)&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Internal API Key / VPC Isolation&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;TorchScript DINOv3 ViT-B/16 512x512 FixRes inference + OOD guardrail&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 8px;font-weight:bold;color:#A21CAF;'&gt;FastAPI &amp;rarr; Gemini 2.5 Flash&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;External HTTPS TLS (Port 443)&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Google AI Studio API Key&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Cloud verification cascade for confidence &amp;lt; 0.85 &amp;amp; visual rationale synthesis&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr style='background-color:#F8FAFC;'&gt;&lt;td style='padding:3px 8px;font-weight:bold;color:#059669;'&gt;Vercel BFF &amp;rarr; Supabase DB&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Postgres Wire via PgBouncer (Port 6543)&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;SSL Require + Postgres Credentials&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Prisma Client ORM queries with RLS enforcement &amp;amp; JSONB telemetry logging&lt;/td&gt;&lt;/tr&gt;"
        "&lt;tr&gt;&lt;td style='padding:3px 8px;font-weight:bold;color:#0284C7;'&gt;Vercel BFF &amp;rarr; Supabase Storage&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;S3 REST API (Port 443)&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;Supabase Service Role Key&lt;/td&gt;&lt;td style='padding:3px 8px;'&gt;High-throughput image persistence in 'scan-images' public bucket&lt;/td&gt;&lt;/tr&gt;"
        "&lt;/table&gt;"
    )
    add_vertex(root, "dep_footer", foot_html, "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;align=left;verticalAlign=top;spacing=8;html=1;shadow=1;", 50, 1025, 1820, 145)

    return diag

def main():
    print("Generating CropLens V2 DrawIO Architecture Diagrams...")
    
    # 1. Generate Individual Files
    # Diagram 1: Physical ERD (Crow's Foot Notation)
    root_dir = Path(__file__).resolve().parent.parent
    diagrams_dir = root_dir / "docs" / "diagrams"
    diagrams_dir.mkdir(parents=True, exist_ok=True)

    erd_file = str(diagrams_dir / "croplens_erd.drawio")
    erd_root = create_base_mxfile()
    erd_diag = build_physical_erd_crows_foot_diagram()
    erd_root.append(erd_diag)
    erd_tree = ET.ElementTree(erd_root)
    ET.indent(erd_tree, space="  ")
    erd_tree.write(erd_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {erd_file}")

    # Also keep dedicated croplens_physical_erd.drawio
    erd_cf_file = str(diagrams_dir / "croplens_physical_erd.drawio")
    erd_tree.write(erd_cf_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {erd_cf_file}")

    # Diagram 2: Relational Model
    rel_file = str(diagrams_dir / "croplens_relational_model.drawio")
    rel_root = create_base_mxfile()
    rel_diag = build_relational_diagram()
    rel_root.append(rel_diag)
    rel_tree = ET.ElementTree(rel_root)
    ET.indent(rel_tree, space="  ")
    rel_tree.write(rel_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {rel_file}")

    # Diagram 3: Deployment Architecture
    dep_file = str(diagrams_dir / "croplens_db_deployment_architecture.drawio")
    dep_root = create_base_mxfile()
    dep_diag = build_deployment_diagram()
    dep_root.append(dep_diag)
    dep_tree = ET.ElementTree(dep_root)
    ET.indent(dep_tree, space="  ")
    dep_tree.write(dep_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {dep_file}")

    # Diagram 4: Multi-page Consolidated File
    multi_file = str(diagrams_dir / "croplens_architecture_diagrams.drawio")
    multi_root = create_base_mxfile()
    multi_root.append(build_physical_erd_crows_foot_diagram())
    multi_root.append(build_relational_diagram())
    multi_root.append(build_deployment_diagram())
    multi_tree = ET.ElementTree(multi_root)
    ET.indent(multi_tree, space="  ")
    multi_tree.write(multi_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {multi_file}")

    # Validation Phase
    print("\nValidating XML files with xml.etree.ElementTree...")
    files = [erd_file, rel_file, dep_file, multi_file]
    stats = {}
    for f in files:
        try:
            tree = ET.parse(f)
            root = tree.getroot()
            diagrams = root.findall("diagram")
            total_cells = sum(len(d.findall(".//mxCell")) for d in diagrams)
            vertex_count = sum(len([c for c in d.findall(".//mxCell") if c.get("vertex") == "1"]) for d in diagrams)
            edge_count = sum(len([c for c in d.findall(".//mxCell") if c.get("edge") == "1"]) for d in diagrams)
            stats[f] = {
                "diagrams": len(diagrams),
                "total_cells": total_cells,
                "vertices": vertex_count,
                "edges": edge_count,
                "size_bytes": os.path.getsize(f)
            }
            print(f"  [VALID XML] {f}: {len(diagrams)} page(s), {vertex_count} nodes, {edge_count} edges, {os.path.getsize(f):,} bytes")
        except Exception as e:
            print(f"  [ERROR] Failed to parse {f}: {e}")
            sys.exit(1)

    print("\nSummary Statistics:")
    for f, s in stats.items():
        print(f" - {f}: {s['diagrams']} page(s) | {s['vertices']} nodes | {s['edges']} edges | {s['total_cells']} total mxCells | {s['size_bytes']:,} bytes")

if __name__ == "__main__":
    main()
