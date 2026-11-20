"""
CropLens V2 - DrawIO Architecture Diagram Generator (Production Master)
Generates:
1. croplens_erd.drawio (Native Crow's Foot Physical ERD)
2. croplens_relational_model.drawio (Relational Model / Database Schema - 4 Public Tables)
3. croplens_db_deployment_architecture.drawio (Database & System Deployment Architecture - ADR-0026/0027/0028/0032/0033)
4. croplens_architecture_diagrams.drawio (Multi-page consolidated DrawIO workbook)
5. view_deployment_architecture.html (Interactive Draw.io viewer for Deployment Architecture)
"""

import html
import json
import os
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.abspath("."))

try:
    from generate_chen_crows_foot_erd import create_chen_crows_foot_erd_xml
    from generate_simple_erd import create_simple_erd_xml
    from generate_physical_erd_crows_foot import build_native_crows_foot_erd
except ImportError:
    from scripts.generate_chen_crows_foot_erd import create_chen_crows_foot_erd_xml
    from scripts.generate_simple_erd import create_simple_erd_xml
    from scripts.generate_physical_erd_crows_foot import build_native_crows_foot_erd


def create_base_mxfile():
    return ET.Element(
        "mxfile",
        host="app.diagrams.net",
        modified="2026-11-20T10:40:00.000Z",
        agent="CropLens Diagram Architect V2",
        version="24.0.0",
        type="device"
    )


def create_diagram_element(name, diag_id, page_width=1980, page_height=1300):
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
            ET.SubElement(arr, "mxPoint", x=str(pt[0]), y=str(pt[1]))
    return cell


# ==============================================================================
# DIAGRAM 2: RELATIONAL MODEL / SCHEMA DIAGRAM (4 Public Tables + Auth/Storage)
# ==============================================================================
def build_relational_diagram():
    diag, root = create_diagram_element("Relational Model (Schema Diagram)", "relational-page", 1980, 1280)

    add_vertex(
        root, "rel_hdr",
        "<b style='font-size:21px;letter-spacing:0.3px;'>CropLens V2 — Relational Database Schema &amp; Physical Model</b><br/>"
        "<span style='font-size:12.5px;color:#93C5FD;'>Supabase Cloud PostgreSQL 15 (eu-north-1) | Prisma ORM 5.21 (DDL Owner) | Row Level Security &amp; Audit Immutability</span>",
        "shape=rectangle;rounded=1;fillColor=#0F172A;strokeColor=#1E293B;fontColor=#FFFFFF;align=left;verticalAlign=middle;spacingLeft=22;whiteSpace=wrap;shadow=1;html=1;",
        50, 20, 1880, 75
    )

    add_vertex(
        root, "rel_badge",
        "<b>Tables:</b> 4 Public Tables &bull; <b>Pooler:</b> PgBouncer 6543 &bull; <b>Corpus:</b> advisories.json (24 Classes)",
        "shape=label;rounded=1;fillColor=#1E293B;strokeColor=#38BDF8;fontColor=#F8FAFC;align=center;verticalAlign=middle;fontSize=11;whiteSpace=wrap;html=1;",
        1250, 37, 660, 40
    )

    auth_html = (
        "<table style='width:100%;border-collapse:collapse;font-size:11px;'>"
        "<tr style='background-color:#581C87;color:#FFFFFF;'><th colspan='4' style='padding:6px;font-size:13px;'>auth.users <span style='font-size:10px;font-weight:normal;'>[Supabase GoTrue Auth]</span></th></tr>"
        "<tr style='background-color:#F3E8FF;font-weight:bold;color:#581C87;border-bottom:1px solid #D8B4FE;'><td style='padding:4px 6px;'>Key</td><td style='padding:4px 6px;'>Column</td><td style='padding:4px 6px;'>Type</td><td style='padding:4px 6px;'>Modifiers</td></tr>"
        "<tr><td style='padding:3px 6px;color:#0284C7;font-weight:bold;'>PK</td><td style='padding:3px 6px;font-weight:bold;'>id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;color:#DC2626;'>NOT NULL</td></tr>"
        "<tr style='background-color:#FAF5FF;'><td style='padding:3px 6px;color:#0D9488;font-weight:bold;'>UQ</td><td style='padding:3px 6px;'>email</td><td style='padding:3px 6px;'>VARCHAR(255)</td><td style='padding:3px 6px;color:#DC2626;'>NOT NULL</td></tr>"
        "<tr><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>encrypted_password</td><td style='padding:3px 6px;'>VARCHAR(255)</td><td style='padding:3px 6px;'>Bcrypt hash</td></tr>"
        "<tr style='background-color:#FAF5FF;'><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>raw_user_meta_data</td><td style='padding:3px 6px;'>JSONB</td><td style='padding:3px 6px;'>DEFAULT '{}'</td></tr>"
        "<tr><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>created_at / updated_at</td><td style='padding:3px 6px;'>TIMESTAMPTZ</td><td style='padding:3px 6px;'>DEFAULT now()</td></tr>"
        "</table>"
    )
    add_vertex(root, "tbl_auth", auth_html, "shape=rectangle;rounded=1;strokeColor=#7E22CE;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 50, 125, 420, 175)

    profiles_html = (
        "<table style='width:100%;border-collapse:collapse;font-size:11px;'>"
        "<tr style='background-color:#1E293B;color:#FFFFFF;'><th colspan='4' style='padding:6px;font-size:13px;'>public.profiles <span style='font-size:10px;font-weight:normal;'>[Prisma: Profile]</span></th></tr>"
        "<tr style='background-color:#F1F5F9;font-weight:bold;color:#1E293B;border-bottom:1px solid #CBD5E1;'><td style='padding:4px 6px;'>Key</td><td style='padding:4px 6px;'>Column</td><td style='padding:4px 6px;'>Type</td><td style='padding:4px 6px;'>Modifiers</td></tr>"
        "<tr><td style='padding:3px 6px;color:#0284C7;font-weight:bold;'>PK,FK</td><td style='padding:3px 6px;font-weight:bold;'>id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;color:#DC2626;'>REFERENCES auth.users(id) ON DELETE CASCADE</td></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:3px 6px;color:#0D9488;font-weight:bold;'>UQ</td><td style='padding:3px 6px;'>email</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;color:#DC2626;'>NOT NULL, UNIQUE</td></tr>"
        "<tr><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>full_name</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>NULL</td></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:3px 6px;color:#B45309;font-weight:bold;'>CHK</td><td style='padding:3px 6px;'>role</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>DEFAULT 'urban_farmer' ('urban_farmer'|'admin')</td></tr>"
        "<tr><td style='padding:3px 6px;color:#B45309;font-weight:bold;'>CHK</td><td style='padding:3px 6px;'>status</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>DEFAULT 'active' ('active'|'suspended')</td></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>created_at / updated_at</td><td style='padding:3px 6px;'>TIMESTAMPTZ</td><td style='padding:3px 6px;'>NOT NULL DEFAULT CURRENT_TIMESTAMP</td></tr>"
        "<tr style='background-color:#EFF6FF;'><td colspan='4' style='padding:5px 6px;font-size:10px;color:#1E40AF;'><b>RLS:</b> Self-update blocks role/email escalation; suspended blocked; Admins via is_admin()</td></tr>"
        "</table>"
    )
    add_vertex(root, "tbl_profiles", profiles_html, "shape=rectangle;rounded=1;strokeColor=#334155;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 50, 355, 420, 240)

    storage_html = (
        "<table style='width:100%;border-collapse:collapse;font-size:11px;'>"
        "<tr style='background-color:#0369A1;color:#FFFFFF;'><th colspan='4' style='padding:6px;font-size:13px;'>storage.objects <span style='font-size:10px;font-weight:normal;'>[Bucket: 'scan-images']</span></th></tr>"
        "<tr style='background-color:#E0F2FE;font-weight:bold;color:#0369A1;border-bottom:1px solid #BAE6FD;'><td style='padding:4px 6px;'>Key</td><td style='padding:4px 6px;'>Column</td><td style='padding:4px 6px;'>Type</td><td style='padding:4px 6px;'>Modifiers</td></tr>"
        "<tr><td style='padding:3px 6px;color:#0284C7;font-weight:bold;'>PK</td><td style='padding:3px 6px;font-weight:bold;'>id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;color:#DC2626;'>NOT NULL</td></tr>"
        "<tr style='background-color:#F0F9FF;'><td style='padding:3px 6px;'>FK</td><td style='padding:3px 6px;'>bucket_id</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>REFERENCES storage.buckets('scan-images')</td></tr>"
        "<tr><td style='padding:3px 6px;color:#0D9488;font-weight:bold;'>UQ</td><td style='padding:3px 6px;font-weight:bold;'>name</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>Path: {user_id}/{scan_uuid}.jpg</td></tr>"
        "<tr style='background-color:#F0F9FF;'><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>metadata</td><td style='padding:3px 6px;'>JSONB</td><td style='padding:3px 6px;'>5 MB max; image/jpeg|png|webp</td></tr>"
        "<tr style='background-color:#E0F2FE;'><td colspan='4' style='padding:5px 6px;font-size:10px;color:#0369A1;'><b>Storage RLS:</b> Public SELECT; active-user INSERT scoped to uid; no client DELETE</td></tr>"
        "</table>"
    )
    add_vertex(root, "tbl_storage", storage_html, "shape=rectangle;rounded=1;strokeColor=#0284C7;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 540, 125, 510, 175)

    scans_html = (
        "<table style='width:100%;border-collapse:collapse;font-size:10.5px;'>"
        "<tr style='background-color:#9A3412;color:#FFFFFF;'><th colspan='4' style='padding:6px;font-size:13px;'>public.diagnostic_scans <span style='font-size:10px;font-weight:normal;'>[Prisma: DiagnosticScan • 23 Columns]</span></th></tr>"
        "<tr style='background-color:#FFEDD5;font-weight:bold;color:#9A3412;border-bottom:1px solid #FDBA74;'><td style='padding:3px 6px;'>Key</td><td style='padding:3px 6px;'>Column</td><td style='padding:3px 6px;'>Type</td><td style='padding:3px 6px;'>Modifiers / Defaults</td></tr>"
        "<tr><td style='padding:2px 6px;color:#0284C7;font-weight:bold;'>PK</td><td style='padding:2px 6px;font-weight:bold;'>id</td><td style='padding:2px 6px;'>UUID</td><td style='padding:2px 6px;color:#DC2626;'>DEFAULT uuid()</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;color:#C2410C;font-weight:bold;'>FK</td><td style='padding:2px 6px;font-weight:bold;'>user_id</td><td style='padding:2px 6px;'>UUID</td><td style='padding:2px 6px;'>NULLABLE, REFERENCES profiles(id) ON DELETE SET NULL</td></tr>"
        "<tr><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>image_url</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;color:#DC2626;'>NOT NULL (CDN Specimen Image URL)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;color:#0369A1;font-weight:bold;'>REF</td><td style='padding:2px 6px;'>storage_path</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;'>NULL (storage.objects.name ref)</td></tr>"
        "<tr><td style='padding:2px 6px;color:#B45309;font-weight:bold;'>CHK</td><td style='padding:2px 6px;'>crop_context</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;'>DEFAULT 'auto' CHECK ('auto'|'tomato'|'eggplant'|'okra')</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>predicted_crop / condition</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;color:#DC2626;'>NOT NULL (Canonical crop &amp; 24-class condition)</td></tr>"
        "<tr><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>vernacular_name</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;'>NULL (FIL localized label)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;color:#B45309;font-weight:bold;'>CHK</td><td style='padding:2px 6px;'>confidence</td><td style='padding:2px 6px;'>DOUBLE PREC.</td><td style='padding:2px 6px;'>NOT NULL CHECK (0.0 &lt;= confidence &lt;= 1.0)</td></tr>"
        "<tr><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>is_ood / crop_mismatch</td><td style='padding:2px 6px;'>BOOLEAN</td><td style='padding:2px 6px;'>NOT NULL DEFAULT false (Safety Gates)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>detected_crop</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;'>NULL (Observed species on mismatch)</td></tr>"
        "<tr><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>top_diagnoses / remediation</td><td style='padding:2px 6px;'>JSONB</td><td style='padding:2px 6px;'>NOT NULL (Differential telemetry &amp; 3-Tier IPM)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>verifier_used</td><td style='padding:2px 6px;'>BOOLEAN</td><td style='padding:2px 6px;'>NOT NULL DEFAULT false</td></tr>"
        "<tr><td style='padding:2px 6px;color:#B45309;font-weight:bold;'>CHK</td><td style='padding:2px 6px;'>verification_status</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;'>DEFAULT 'local_resolved' (7 valid statuses)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>diagnostic_rationale</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;'>NULL (Cloud Verifier reasoning)</td></tr>"
        "<tr><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>specimen_advisory</td><td style='padding:2px 6px;'>JSONB</td><td style='padding:2px 6px;'>NULL (Corpus-grounded bilingual EN/FIL)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;color:#B45309;font-weight:bold;'>CHK</td><td style='padding:2px 6px;'>advisory_source</td><td style='padding:2px 6px;'>TEXT</td><td style='padding:2px 6px;'>NULL ('standard'|'specimen'|'pending'|'none')</td></tr>"
        "<tr><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>verifier_dissent</td><td style='padding:2px 6px;'>JSONB</td><td style='padding:2px 6px;'>NULL (Silent retraining candidate log)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>inference_latency_ms</td><td style='padding:2px 6px;'>INT4</td><td style='padding:2px 6px;'>NULL (Measured latency telemetry)</td></tr>"
        "<tr><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>archived_by_user</td><td style='padding:2px 6px;'>BOOLEAN</td><td style='padding:2px 6px;'>NOT NULL DEFAULT false (Soft-archive only)</td></tr>"
        "<tr style='background-color:#FFF7ED;'><td style='padding:2px 6px;'></td><td style='padding:2px 6px;'>created_at</td><td style='padding:2px 6px;'>TIMESTAMPTZ</td><td style='padding:2px 6px;'>NOT NULL DEFAULT CURRENT_TIMESTAMP</td></tr>"
        "<tr style='background-color:#FFEDD5;'><td colspan='4' style='padding:4px 6px;font-size:10px;color:#9A3412;'><b>Partial Hot-Path Indexes:</b> idx_scans_active_user_created, idx_scans_surveillance_created</td></tr>"
        "<tr style='background-color:#EFF6FF;'><td colspan='4' style='padding:4px 6px;font-size:10px;color:#1E40AF;'><b>Immutability:</b> Trigger restricts client UPDATE strictly to archived_by_user; zero client DELETE</td></tr>"
        "</table>"
    )
    add_vertex(root, "tbl_scans", scans_html, "shape=rectangle;rounded=1;strokeColor=#EA580C;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 540, 355, 510, 625)

    reviews_html = (
        "<table style='width:100%;border-collapse:collapse;font-size:11px;'>"
        "<tr style='background-color:#065F46;color:#FFFFFF;'><th colspan='4' style='padding:6px;font-size:13px;'>public.admin_scan_reviews <span style='font-size:10px;font-weight:normal;'>[Prisma: AdminScanReview]</span></th></tr>"
        "<tr style='background-color:#D1FAE5;font-weight:bold;color:#065F46;border-bottom:1px solid #6EE7B7;'><td style='padding:4px 6px;'>Key</td><td style='padding:4px 6px;'>Column</td><td style='padding:4px 6px;'>Type</td><td style='padding:4px 6px;'>Modifiers</td></tr>"
        "<tr><td style='padding:3px 6px;color:#0284C7;font-weight:bold;'>PK</td><td style='padding:3px 6px;font-weight:bold;'>id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;color:#DC2626;'>DEFAULT gen_random_uuid()</td></tr>"
        "<tr style='background-color:#ECFDF5;'><td style='padding:3px 6px;color:#C2410C;font-weight:bold;'>FK,UQ</td><td style='padding:3px 6px;font-weight:bold;'>scan_id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;'>UNIQUE REFERENCES diagnostic_scans(id) CASCADE</td></tr>"
        "<tr><td style='padding:3px 6px;color:#C2410C;font-weight:bold;'>FK</td><td style='padding:3px 6px;font-weight:bold;'>reviewer_id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;'>REFERENCES profiles(id) ON DELETE RESTRICT</td></tr>"
        "<tr style='background-color:#ECFDF5;'><td style='padding:3px 6px;color:#B45309;font-weight:bold;'>CHK</td><td style='padding:3px 6px;'>verdict</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>CHECK ('confirmed'|'disputed'|'unusable_specimen')</td></tr>"
        "<tr><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>corrected_crop / condition</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>NULL (Field ground-truth export)</td></tr>"
        "<tr style='background-color:#ECFDF5;'><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>notes</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>NULL (Agronomist audit notes)</td></tr>"
        "<tr><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>created_at / updated_at</td><td style='padding:3px 6px;'>TIMESTAMPTZ</td><td style='padding:3px 6px;'>NOT NULL DEFAULT CURRENT_TIMESTAMP</td></tr>"
        "<tr style='background-color:#D1FAE5;'><td colspan='4' style='padding:5px 6px;font-size:10px;color:#065F46;'><b>RLS:</b> Active Admin only via public.is_admin(); non-destructive 1:1 verdict overlay</td></tr>"
        "</table>"
    )
    add_vertex(root, "tbl_reviews", reviews_html, "shape=rectangle;rounded=1;strokeColor=#059669;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1130, 125, 510, 265)

    audit_html = (
        "<table style='width:100%;border-collapse:collapse;font-size:11px;'>"
        "<tr style='background-color:#0E7490;color:#FFFFFF;'><th colspan='4' style='padding:6px;font-size:13px;'>public.admin_audit_logs <span style='font-size:10px;font-weight:normal;'>[Prisma: AdminAuditLog]</span></th></tr>"
        "<tr style='background-color:#CFFAFE;font-weight:bold;color:#0E7490;border-bottom:1px solid #67E8F9;'><td style='padding:4px 6px;'>Key</td><td style='padding:4px 6px;'>Column</td><td style='padding:4px 6px;'>Type</td><td style='padding:4px 6px;'>Modifiers</td></tr>"
        "<tr><td style='padding:3px 6px;color:#0284C7;font-weight:bold;'>PK</td><td style='padding:3px 6px;font-weight:bold;'>id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;color:#DC2626;'>DEFAULT gen_random_uuid()</td></tr>"
        "<tr style='background-color:#F0FDFA;'><td style='padding:3px 6px;color:#C2410C;font-weight:bold;'>FK</td><td style='padding:3px 6px;font-weight:bold;'>actor_id</td><td style='padding:3px 6px;'>UUID</td><td style='padding:3px 6px;'>REFERENCES profiles(id) ON DELETE RESTRICT</td></tr>"
        "<tr><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>action</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>NOT NULL ('scan.reviewed'|'user.role_changed'|...)</td></tr>"
        "<tr style='background-color:#F0FDFA;'><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>target_type / target_id</td><td style='padding:3px 6px;'>TEXT</td><td style='padding:3px 6px;'>NOT NULL ('scan'|'user' + UUID)</td></tr>"
        "<tr><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>summary / metadata</td><td style='padding:3px 6px;'>TEXT / JSONB</td><td style='padding:3px 6px;'>Summary + state delta (DEFAULT '{}')</td></tr>"
        "<tr style='background-color:#F0FDFA;'><td style='padding:3px 6px;'></td><td style='padding:3px 6px;'>created_at</td><td style='padding:3px 6px;'>TIMESTAMPTZ</td><td style='padding:3px 6px;'>NOT NULL DEFAULT CURRENT_TIMESTAMP</td></tr>"
        "<tr style='background-color:#CFFAFE;'><td colspan='4' style='padding:5px 6px;font-size:10px;color:#0E7490;'><b>Append-Only:</b> Trigger trg_admin_audit_logs_immutable blocks UPDATE and DELETE</td></tr>"
        "</table>"
    )
    add_vertex(root, "tbl_audit", audit_html, "shape=rectangle;rounded=1;strokeColor=#0891B2;strokeWidth=2;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1130, 440, 510, 240)

    sec_funcs_html = (
        "<div style='background-color:#1E1E2E;color:#FFFFFF;padding:8px;font-weight:bold;font-size:13px;'>"
        "POSTGRESQL GOVERNANCE, TRIGGERS &amp; CURATED ADVISORY CORPUS</div>"
        "<div style='padding:10px 14px;font-size:10.5px;line-height:1.55;background-color:#FFFFFF;'>"
        "<b style='color:#7C3AED;'>1. SECURITY DEFINER Helpers (search_path = public):</b><br/>"
        "<span style='color:#475569;'><code>public.is_admin()</code> &amp; <code>public.is_active_user()</code> enforce <code>status='active'</code> and prevent RLS recursion.</span><br/><br/>"
        "<b style='color:#059669;'>2. Triggers:</b> <code>on_auth_user_created</code> (provisions <code>urban_farmer</code>), <code>trg_admin_audit_logs_immutable</code> (blocks UPDATE/DELETE), <code>enforce_diagnostic_scan_immutability</code> (allows client soft-archive only).<br/><br/>"
        "<b style='color:#B45309;'>3. File-Backed Corpus (advisories.json):</b><br/>"
        "<span style='color:#475569;'>24 Diagnostic Classes (Okra 6, Tomato 10, Eggplant 8), bilingual Standard Advisories, active-ingredient allowlists, and Tier 1/2 Advisory References live outside Postgres and sync to <code>web/src/generated/</code>.</span>"
        "</div>"
    )
    add_vertex(root, "box_sec_funcs", sec_funcs_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1130, 720, 800, 260)

    prisma_spec_html = (
        "<table style='width:100%;border-collapse:collapse;font-size:11px;'>"
        "<tr style='background-color:#0F172A;color:#FFFFFF;'><th colspan='2' style='padding:6px;font-size:13px;'>PRISMA ORM &amp; POOLING SPECS</th></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:4px 6px;font-weight:bold;color:#4338CA;width:36%;'>DDL Owner:</td><td style='padding:4px 6px;'>Prisma Migrate 5.21 (Single Owner)</td></tr>"
        "<tr><td style='padding:4px 6px;font-weight:bold;color:#059669;'>Pooler (6543):</td><td style='padding:4px 6px;'>PgBouncer (?pgbouncer=true&amp;connection_limit=1)</td></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:4px 6px;font-weight:bold;color:#DC2626;'>Direct (5432):</td><td style='padding:4px 6px;'>DIRECT_URL for migrations &amp; db:verify</td></tr>"
        "<tr><td style='padding:4px 6px;font-weight:bold;color:#0E7490;'>Overlay:</td><td style='padding:4px 6px;'>web/supabase/schema.sql (RLS &amp; Triggers)</td></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:4px 6px;font-weight:bold;color:#7C3AED;'>Retention:</td><td style='padding:4px 6px;'>SET NULL on scan user_id; RESTRICT on audit/reviews</td></tr>"
        "</table>"
    )
    add_vertex(root, "box_prisma_specs", prisma_spec_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 50, 640, 420, 195)

    # Foreign Key Connectors
    add_edge(root, "fk_auth_profiles", "tbl_auth", "tbl_profiles", "1:1 CASCADE", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#7E22CE;strokeWidth=2;fontColor=#581C87;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    add_edge(root, "fk_profiles_scans", "tbl_profiles", "tbl_scans", "0..1:0..N SET NULL", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#EA580C;strokeWidth=2;fontColor=#9A3412;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.35;entryX=0;entryY=0.14;")
    add_edge(root, "fk_storage_scans", "tbl_storage", "tbl_scans", "storage_path (0..1:1)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0284C7;strokeWidth=2;dashed=1;fontColor=#0369A1;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    add_edge(root, "fk_scans_reviews", "tbl_scans", "tbl_reviews", "1:0..1 CASCADE", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=2;fontColor=#065F46;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.15;entryX=0;entryY=0.35;")
    add_edge(root, "fk_profiles_reviews", "tbl_profiles", "tbl_reviews", "1:0..N RESTRICT (reviewer_id)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=1.8;fontColor=#065F46;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.15;entryX=0;entryY=0.70;", points=[[505, 390], [505, 325], [1095, 325], [1095, 310]])
    add_edge(root, "fk_profiles_audit", "tbl_profiles", "tbl_audit", "1:0..N RESTRICT (actor_id)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0891B2;strokeWidth=1.8;fontColor=#0E7490;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.75;entryX=0;entryY=0.50;", points=[[505, 535], [505, 1020], [1095, 1020], [1095, 560]])

    footer_html = (
        "<b style='font-size:12px;color:#0F172A;'>PHYSICAL SCHEMA DESIGN NOTES &amp; GOVERNANCE SUMMARY (ADR-0028, ADR-0032)</b><br/>"
        "<table style='font-size:10px;width:1840px;table-layout:fixed;margin-top:4px;border-collapse:collapse;line-height:1.45;'>"
        "<tr>"
        "<td style='width:33%;vertical-align:top;padding-right:14px;'><b style='color:#0284C7;'>&#9632; Prisma DDL Ownership:</b><br/>Prisma Migrate owns all 4 tables (<code>profiles</code>, <code>diagnostic_scans</code>, <code>admin_scan_reviews</code>, <code>admin_audit_logs</code>), partial indexes, and CHECK constraints.</td>"
        "<td style='width:33%;vertical-align:top;padding-right:14px;'><b style='color:#15803D;'>&#9632; Non-Destructive Audit Loop:</b><br/>User archiving sets <code>archived_by_user=true</code> without removing epidemiology. Admin verdicts live in <code>admin_scan_reviews</code>.</td>"
        "<td style='width:34%;vertical-align:top;'><b style='color:#EA580C;'>&#9632; Curated Advisory Corpus:</b><br/><code>advisories.json</code> grounds every Specimen Advisory and backs the public <code>/classes</code> Diagnostic Class Catalog.</td>"
        "</tr>"
        "</table>"
    )
    add_vertex(root, "rel_footer", footer_html, "shape=rectangle;rounded=1;fillColor=#F8FAFC;strokeColor=#CBD5E1;strokeWidth=1.5;align=left;verticalAlign=top;spacing=8;whiteSpace=wrap;html=1;shadow=1;", 50, 1085, 1880, 115)

    return diag


# ==============================================================================
# DIAGRAM 3: DATABASE & SYSTEM DEPLOYMENT ARCHITECTURE (ADR-0026/0027/0033)
# ==============================================================================
def build_deployment_diagram():
    diag, root = create_diagram_element("Database Deployment Architecture", "deployment-page", 2060, 1320)

    # 1. Header Banner
    add_vertex(
        root, "dep_hdr",
        "<b style='font-size:21px;letter-spacing:0.3px;'>CropLens V2 — System &amp; Database Deployment Architecture</b><br/>"
        "<span style='font-size:12.5px;color:#93C5FD;'>Vercel Hobby (arn1 Stockholm) + Supabase Cloud (eu-north-1) + Cloudflare Tunnel RTX 3070 GPU + Gemini 3.5 Flash-Lite</span>",
        "shape=rectangle;rounded=1;fillColor=#0F172A;strokeColor=#1E293B;fontColor=#FFFFFF;align=left;verticalAlign=middle;spacingLeft=22;whiteSpace=wrap;shadow=1;html=1;",
        40, 20, 1980, 75
    )

    add_vertex(
        root, "dep_badge",
        "<b>Region:</b> Vercel arn1 &harr; Supabase eu-north-1 &bull; <b>GPU:</b> RTX 3070 (22.11 ms P95) &bull; <b>Auth:</b> API Key + RLS",
        "shape=label;rounded=1;fillColor=#1E293B;strokeColor=#38BDF8;fontColor=#F8FAFC;align=center;verticalAlign=middle;fontSize=11;whiteSpace=wrap;html=1;",
        1260, 37, 740, 40
    )

    # ==================== TIER CONTAINERS (4 COLUMNS WITH GENEROUS GUTTERS) ====================
    add_vertex(
        root, "c_tier1",
        "<b style='font-size:13px;color:#92400E;'>TIER 1: CLIENT PRESENTATION TIER</b><br/>"
        "<span style='font-size:10px;color:#B45309;'>Mobile-First Web App (Redwood Botanical UI, 1024px Canvas Compression)</span>",
        "shape=rectangle;rounded=1;strokeColor=#F59E0B;strokeWidth=2;fillColor=#FFFBEB;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;whiteSpace=wrap;html=1;",
        40, 115, 390, 915
    )

    add_vertex(
        root, "c_tier2",
        "<b style='font-size:13px;color:#0F172A;'>TIER 2: VERCEL HOBBY BFF TIER (arn1)</b><br/>"
        "<span style='font-size:10px;color:#475569;'>Next.js 14.2 App Router (Stockholm) &bull; Prisma ORM 5.21 &bull; maxDuration=60s</span>",
        "shape=rectangle;rounded=1;strokeColor=#64748B;strokeWidth=2;fillColor=#F8FAFC;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;whiteSpace=wrap;html=1;",
        520, 115, 430, 915
    )

    add_vertex(
        root, "c_tier3",
        "<b style='font-size:13px;color:#312E81;'>TIER 3: EDGE GPU INFERENCE &amp; CLOUD VERIFIER</b><br/>"
        "<span style='font-size:10px;color:#4338CA;'>Cloudflare Tunnel &rarr; RTX 3070 FastAPI &bull; Gemini 3.5 Flash-Lite &bull; Corpus</span>",
        "shape=rectangle;rounded=1;strokeColor=#6366F1;strokeWidth=2;fillColor=#EEF2FF;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;whiteSpace=wrap;html=1;",
        1040, 115, 460, 915
    )

    add_vertex(
        root, "c_tier4",
        "<b style='font-size:13px;color:#064E3B;'>TIER 4: SUPABASE CLOUD (eu-north-1 Stockholm)</b><br/>"
        "<span style='font-size:10px;color:#047857;'>PostgreSQL 15 (4 Tables) &bull; PgBouncer (6543) &bull; GoTrue Auth &bull; S3 Storage</span>",
        "shape=rectangle;rounded=1;strokeColor=#10B981;strokeWidth=2;fillColor=#ECFDF5;align=left;verticalAlign=top;spacingTop=10;spacingLeft=14;whiteSpace=wrap;html=1;",
        1580, 115, 440, 915
    )

    # ==================== TIER 1 COMPONENTS ====================
    mobile_html = (
        "<div style='background-color:#D97706;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Urban Farmer Mobile &amp; Desktop Web UI<br/><span style='font-size:10px;font-weight:normal;'>[Online Lab-to-Field Pipeline | English Shell + Scoped FIL]</span></div>"
        "<div style='padding:8px 10px;font-size:11px;line-height:1.58;background-color:#FFFFFF;'>"
        "<b style='color:#B45309;'>&#128241; Farmer Routes (/ , /scan, /classes, /history, /profile):</b><br/>"
        "&bull; Unified /scan card: Mandatory 3-Pill Crop Selector<br/>&nbsp;&nbsp;(Tomato, Eggplant, Okra) + Foliar Alignment Reticle<br/>"
        "&bull; Mobile Canopy Forest bottom dock (md:hidden)<br/>"
        "&bull; /classes: 24-class Leaf Disease &amp; Pest Guide<br/>"
        "&bull; /history: Saved Leaf Scans + Soft-Archive<br/>"
        "<hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'/>"
        "<b style='color:#059669;'>&#128172; Honest Result Framing &amp; Bilingual [EN | FIL]:</b><br/>"
        "&bull; Primary Diagnosis + Confidence Band (High/Mod/Low)<br/>"
        "&bull; Read-only 3-Tier IPM Steps + Collapsible Sources &amp; Review<br/>"
        "&bull; Exportable Diagnostic Summary Card<br/>"
        "<hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'/>"
        "<b style='color:#7C3AED;'>&#128444; Client Canvas Normalizer:</b><br/>"
        "&bull; HTML5 Canvas downsamples to max 1024px JPEG (85%)<br/>"
        "&bull; Proactive Demo Leaf fallback if GPU tunnel is offline"
        "</div>"
    )
    add_vertex(root, "node_mobile", mobile_html, "shape=rectangle;rounded=1;strokeColor=#D97706;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 60, 175, 350, 370)

    desktop_html = (
        "<div style='background-color:#475569;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Campus Admin Console (/admin/*)<br/><span style='font-size:10px;font-weight:normal;'>[6-Route Surveillance &amp; Governance Workstation]</span></div>"
        "<div style='padding:8px 10px;font-size:11px;line-height:1.58;background-color:#FFFFFF;'>"
        "<b style='color:#1E293B;'>&#128187; Dedicated Admin Routes:</b><br/>"
        "&bull; <code>/admin</code> Overview KPIs &amp; Measured Latency (P50/P95)<br/>"
        "&bull; <code>/admin/scans</code> Scan Explorer + Non-Destructive Admin Reviews<br/>"
        "&bull; <code>/admin/surveillance</code> Rolling 7-Day Outbreak Signals<br/>"
        "&bull; <code>/admin/users</code> Role Governance &amp; Last-Admin Guardrail<br/>"
        "&bull; <code>/admin/model</code> Acceptance Gate &amp; Verifier Health<br/>"
        "&bull; <code>/admin/audit</code> Append-Only Admin Action Log + CSV Exports"
        "</div>"
    )
    add_vertex(root, "node_desktop", desktop_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 60, 575, 350, 235)

    edge_conn_html = (
        "<div style='padding:6px;font-size:10px;color:#92400E;line-height:1.45;text-align:center;'>"
        "<b>&#128225; Online Connectivity &amp; Bandwidth Policy:</b><br/>"
        "4G/LTE &amp; QCU Campus WiFi &bull; 4 MB Upload Cap<br/>"
        "Proactive /api/health liveness check &amp; Demo Leaf fallback"
        "</div>"
    )
    add_vertex(root, "node_conn_badge", edge_conn_html, "shape=rectangle;rounded=1;strokeColor=#F59E0B;strokeWidth=1;fillColor=#FEF3C7;whiteSpace=wrap;html=1;", 60, 840, 350, 65)

    # ==================== TIER 2 COMPONENTS (VERCEL HOBBY BFF) ====================
    nextjs_html = (
        "<div style='background-color:#0F172A;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Next.js 14.2 App Router (Vercel Hobby - arn1)<br/><span style='font-size:10px;font-weight:normal;color:#94A3B8;'>[BFF Gateway, Auth &amp; Upstream Normalization]</span></div>"
        "<div style='padding:8px 10px;font-size:11px;line-height:1.58;background-color:#FFFFFF;'>"
        "<b style='color:#0F172A;'>&#9889; Route Handlers (maxDuration = 60s):</b><br/>"
        "&bull; <code>POST /api/scan</code> (4 MB guard, 50s timeout, Specimen save)<br/>"
        "&bull; <code>GET /api/scans</code> &amp; <code>DELETE /api/scans</code> (Soft-archive)<br/>"
        "&bull; <code>GET /api/health</code> (Tunnel liveness + verifier_ready)<br/>"
        "&bull; <code>/api/admin/*</code> (Telemetry, Reviews, Users, Model, Audit)<br/>"
        "<hr style='border:0;border-top:1px dashed #CBD5E1;margin:4px 0;'/>"
        "<b style='color:#7C3AED;'>&#128272; Server-Enforced Active-Admin &amp; Gateway Guards:</b><br/>"
        "&bull; <code>requireAdminUser()</code> verifies role='admin' &amp; status='active'<br/>"
        "&bull; Normalizes tunnel HTML 502/530/524 &rarr; <code>BACKEND_UNAVAILABLE</code><br/>"
        "&bull; Injects <code>X-CropLens-Api-Key</code> header to FastAPI"
        "</div>"
    )
    add_vertex(root, "node_nextjs", nextjs_html, "shape=rectangle;rounded=1;strokeColor=#1E293B;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 540, 175, 390, 280)

    prisma_html = (
        "<div style='background-color:#1E1E2E;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Prisma Client ORM 5.21 Engine<br/><span style='font-size:10px;font-weight:normal;color:#C7D2FE;'>[Co-Located with Supabase eu-north-1]</span></div>"
        "<div style='padding:8px 10px;font-size:11px;line-height:1.58;background-color:#FFFFFF;'>"
        "<b style='color:#4338CA;'>&#128196; Models:</b> <code>Profile</code>, <code>DiagnosticScan</code>, <code>AdminScanReview</code>, <code>AdminAuditLog</code><br/>"
        "<b style='color:#059669;'>&#128268; Transaction Pooler (Port 6543):</b><br/>"
        "&bull; <code>?pgbouncer=true&amp;connection_limit=1</code> for serverless functions<br/>"
        "&bull; Slim projections for /history &amp; /api/admin/telemetry<br/>"
        "<b style='color:#DC2626;'>&#128295; Direct TCP (Port 5432):</b> Prisma Migrate DDL ownership"
        "</div>"
    )
    add_vertex(root, "node_prisma", prisma_html, "shape=rectangle;rounded=1;strokeColor=#4338CA;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 540, 485, 390, 200)

    secrets_html = (
        "<div style='background-color:#334155;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Vercel Env Vault &amp; Config Hardening<br/><span style='font-size:10px;font-weight:normal;color:#CBD5E1;'>[ADR-0033 Production Settings]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.52;background-color:#FFFFFF;'>"
        "&bull; <b>DATABASE_URL</b> (6543) &amp; <b>DIRECT_URL</b> (5432)<br/>"
        "&bull; <b>NEXT_PUBLIC_SUPABASE_URL</b> / <b>ANON_KEY</b> / <b>SERVICE_ROLE_KEY</b><br/>"
        "&bull; <b>FASTAPI_BACKEND_URL:</b> Cloudflare Named / Quick Tunnel HTTPS<br/>"
        "&bull; <b>FASTAPI_API_KEY:</b> Shared HMAC secret (<code>X-CropLens-Api-Key</code>)<br/>"
        "&bull; <code>images: { unoptimized: true }</code> &amp; <code>X-Robots-Tag: noindex</code>"
        "</div>"
    )
    add_vertex(root, "node_secrets", secrets_html, "shape=rectangle;rounded=1;strokeColor=#475569;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 540, 715, 390, 175)

    # ==================== TIER 3 COMPONENTS (CLOUDFLARE + FASTAPI + GEMINI) ====================
    tunnel_html = (
        "<div style='background-color:#F97316;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Cloudflare Tunnel Ingress (cloudflared)<br/><span style='font-size:10px;font-weight:normal;'>[Named Tunnel Primary / Quick Tunnel Fallback]</span></div>"
        "<div style='padding:7px 10px;font-size:10.5px;line-height:1.5;background-color:#FFFFFF;'>"
        "&bull; Terminates HTTPS TLS &rarr; proxies to local <code>127.0.0.1:8000</code><br/>"
        "&bull; Zero open router ports; protected by <code>X-CropLens-Api-Key</code>"
        "</div>"
    )
    add_vertex(root, "node_tunnel", tunnel_html, "shape=rectangle;rounded=1;strokeColor=#EA580C;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1060, 175, 420, 95)

    fastapi_html = (
        "<div style='background-color:#312E81;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "FastAPI Inference Engine (RTX 3070 Workstation)<br/><span style='font-size:10px;font-weight:normal;color:#C7D2FE;'>[127.0.0.1:8000 • server.py • TorchScript JIT]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.52;background-color:#FFFFFF;'>"
        "<b style='color:#4338CA;'>&#128260; Endpoints:</b> <code>/api/predict</code>, <code>/api/advisory</code>, <code>/api/metrics</code>, <code>/api/health</code><br/>"
        "<b style='color:#7C3AED;'>&#129504; DINOv3 ViT-B/16 (343 MB TorchScript, 512&times;512 RoPE):</b><br/>"
        "&bull; 22.11 ms P95 GPU latency, 699.6 MB VRAM, Sub-Center ArcMargin<br/>"
        "&bull; 3-View Foreground Leaf Isolation (100%, 85% flip, 70% center-crop)<br/>"
        "<b style='color:#059669;'>&#127807; Hierarchical Crop Gating &amp; Two-Tier OOD Gate:</b><br/>"
        "&bull; Crop Mismatch Rejection if visual crop conflicts with selected crop<br/>"
        "&bull; Calibrated <code>logit_scale=20.0</code>; Hard OOD (&lt;0.25); Borderline (0.25..0.50)<br/>"
        "<b style='color:#0D9488;'>&#128218; Curated Advisory Corpus (advisories.json):</b><br/>"
        "&bull; Grounds prompts, validates chemical allowlists, supplies Advisory Refs"
        "</div>"
    )
    add_vertex(root, "node_fastapi", fastapi_html, "shape=rectangle;rounded=1;strokeColor=#4338CA;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1060, 300, 420, 275)

    cascade_gate_html = (
        "<div style='background-color:#581C87;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Confidence-Gated Cascade &amp; Override Policy<br/><span style='font-size:10px;font-weight:normal;color:#F3E8FF;'>[ADR-0019, ADR-0026, ADR-0027]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.52;background-color:#FFFFFF;'>"
        "<b style='color:#059669;'>&#9989; High Confidence (&ge; 0.75 &amp; margin &ge; 0.15):</b><br/>"
        "Local DINOv3 diagnosis authoritative; Gemini dissent saved silently in <code>verifier_dissent</code>.<br/>"
        "<b style='color:#7C3AED;'>&#9889; Borderline / Low Margin (&lt; 0.75 or margin &lt; 0.15 or OOD 0.25..0.50):</b><br/>"
        "Cloud Diagnostic Verifier holds override authority across crop class menu."
        "</div>"
    )
    add_vertex(root, "node_cascade", cascade_gate_html, "shape=rectangle;rounded=1;strokeColor=#7E22CE;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1060, 605, 420, 145)

    gemini_html = (
        "<div style='background-color:#701A75;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Google Gemini 3.5 Flash-Lite API (Cloud Verifier)<br/><span style='font-size:10px;font-weight:normal;color:#F5D0FE;'>[Unified Verification &amp; Bilingual Specimen Advisory]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.52;background-color:#FFFFFF;'>"
        "&bull; Generates scan-specific EN/FIL <b>Specimen Advisory</b> for signed-in users<br/>"
        "&bull; Post-gen validator enforces active-ingredient allowlist &amp; strips dosages<br/>"
        "&bull; Fail-open fallback (10s/15s budgets) &rarr; verbatim <b>Standard Advisory</b>"
        "</div>"
    )
    add_vertex(root, "node_gemini", gemini_html, "shape=rectangle;rounded=1;strokeColor=#A21CAF;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1060, 780, 420, 130)

    # ==================== TIER 4 COMPONENTS (SUPABASE CLOUD) ====================
    gateways_html = (
        "<div style='background-color:#065F46;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Supabase Network Gateways (eu-north-1)<br/><span style='font-size:10px;font-weight:normal;color:#A7F3D0;'>[PgBouncer 6543 &amp; Direct 5432]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.55;background-color:#FFFFFF;'>"
        "<b style='color:#059669;'>&#128268; PgBouncer Transaction Pooler (Port 6543):</b> Serverless query multiplexing<br/>"
        "<b style='color:#0284C7;'>&#128295; Direct PostgreSQL Session (Port 5432):</b> Prisma Migrate &amp; db:verify"
        "</div>"
    )
    add_vertex(root, "node_gateways", gateways_html, "shape=rectangle;rounded=1;strokeColor=#059669;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1600, 175, 400, 120)

    postgres_html = (
        "<div style='background-color:#0F172A;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Supabase Managed PostgreSQL 15 DBMS<br/><span style='font-size:10px;font-weight:normal;color:#94A3B8;'>[4 Public Tables • RLS • Immutability Triggers]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.55;background-color:#FFFFFF;'>"
        "<b style='color:#1E293B;'>&#128196; Tables:</b> <code>profiles</code>, <code>diagnostic_scans</code>, <code>admin_scan_reviews</code>, <code>admin_audit_logs</code><br/>"
        "<b style='color:#DC2626;'>&#128737; Hardening (ADR-0032):</b><br/>"
        "&bull; <code>public.is_admin()</code> &amp; <code>is_active_user()</code> block suspended accounts<br/>"
        "&bull; Append-only trigger on <code>admin_audit_logs</code>; client soft-archive only<br/>"
        "&bull; Partial indexes: <code>idx_scans_active_user_created</code>, <code>idx_scans_surveillance_created</code>"
        "</div>"
    )
    add_vertex(root, "node_postgres", postgres_html, "shape=rectangle;rounded=1;strokeColor=#1E293B;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1600, 325, 400, 215)

    storage_html = (
        "<div style='background-color:#0369A1;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Supabase Storage Bucket ('scan-images')<br/><span style='font-size:10px;font-weight:normal;color:#BAE6FD;'>[5 MB Cap • MIME Allowlist • Folder-Scoped]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.55;background-color:#FFFFFF;'>"
        "&bull; Path: <code>{user_id}/{scan_uuid}.jpg</code>; public CDN read for scan cards<br/>"
        "&bull; Active-user INSERT to own uid folder; client UPDATE/DELETE blocked"
        "</div>"
    )
    add_vertex(root, "node_storage", storage_html, "shape=rectangle;rounded=1;strokeColor=#0284C7;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1600, 570, 400, 125)

    auth_service_html = (
        "<div style='background-color:#581C87;color:#FFFFFF;padding:6px;font-weight:bold;font-size:12px;text-align:center;'>"
        "Supabase Auth (GoTrue) &amp; Admin Recovery<br/><span style='font-size:10px;font-weight:normal;color:#E9D5FF;'>[JWT Sessions + Service Role Recovery]</span></div>"
        "<div style='padding:8px 10px;font-size:10.5px;line-height:1.55;background-color:#FFFFFF;'>"
        "&bull; JWT sessions; trigger <code>on_auth_user_created</code> provisions <code>urban_farmer</code><br/>"
        "&bull; <code>npm run reset-admin</code> (Service Role) restores campus Admin credentials"
        "</div>"
    )
    add_vertex(root, "node_auth_svc", auth_service_html, "shape=rectangle;rounded=1;strokeColor=#7E22CE;strokeWidth=1.5;fillColor=#FFFFFF;overflow=hidden;shadow=1;whiteSpace=wrap;html=1;", 1600, 725, 400, 125)

    # ==================== DATA FLOW EDGES (WITH WHITE LABEL BACKGROUNDS) ====================
    add_edge(root, "e_mobile_nextjs", "node_mobile", "node_nextjs", "HTTPS (443)<br/><b>POST /api/scan + JWT</b>", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#D97706;strokeWidth=2.5;fontColor=#B45309;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.3;entryX=0;entryY=0.3;")
    add_edge(root, "e_desktop_nextjs", "node_desktop", "node_nextjs", "HTTPS (443)<br/><b>/api/admin/*</b>", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#475569;strokeWidth=2;fontColor=#1E293B;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.25;entryX=0;entryY=0.75;")
    add_edge(root, "e_nextjs_tunnel", "node_nextjs", "node_tunnel", "HTTPS + <b>X-CropLens-Api-Key</b><br/>POST /api/predict &amp; /api/metrics", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#EA580C;strokeWidth=2.5;fontColor=#C2410C;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.18;entryX=0;entryY=0.50;")
    add_edge(root, "e_tunnel_fastapi", "node_tunnel", "node_fastapi", "127.0.0.1:8000", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#4338CA;strokeWidth=2;fontColor=#312E81;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    add_edge(root, "e_fastapi_cascade", "node_fastapi", "node_cascade", "Cascade &amp; Advisory Gate", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#7E22CE;strokeWidth=2;fontColor=#581C87;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    add_edge(root, "e_cascade_gemini", "node_cascade", "node_gemini", "HTTPS (443) Gemini API (10s/15s)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#A21CAF;strokeWidth=2;fontColor=#701A75;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    add_edge(root, "e_nextjs_pgbouncer", "node_prisma", "node_gateways", "PgBouncer TLS (6543) &amp; Direct (5432)", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=2.5;fontColor=#065F46;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.45;entryX=0;entryY=0.50;", points=[[985, 575], [985, 965], [1545, 965], [1545, 235]])
    add_edge(root, "e_pgbouncer_postgres", "node_gateways", "node_postgres", "Pooled Transactions", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#059669;strokeWidth=2;fontColor=#065F46;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    add_edge(root, "e_nextjs_storage", "node_nextjs", "node_storage", "S3 HTTPS (443) Upload", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0284C7;strokeWidth=2;fontColor=#0369A1;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=1;exitY=0.75;entryX=0;entryY=0.50;", points=[[990, 385], [990, 940], [1560, 940], [1560, 632]])
    add_edge(root, "e_mobile_auth", "node_mobile", "node_auth_svc", "HTTPS (443) Auth Handshake &amp; JWT Refresh", "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#7E22CE;strokeWidth=1.5;dashed=1;fontColor=#581C87;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=0;exitY=0.50;entryX=0;entryY=0.50;", points=[[22, 360], [22, 1000], [1530, 1000], [1530, 787]])

    # ==================== FOOTER SPECIFICATIONS TABLE ====================
    foot_html = (
        "<b style='font-size:12px;color:#0F172A;'>CROPLENS V2 SYSTEM &amp; DATABASE DEPLOYMENT SPECIFICATIONS (ADR-0026, ADR-0027, ADR-0032, ADR-0033)</b><br/>"
        "<table style='font-size:10px;width:1940px;table-layout:fixed;margin-top:6px;border-collapse:collapse;line-height:1.45;'>"
        "<tr style='background-color:#E2E8F0;font-weight:bold;'>"
        "<td style='padding:4px 8px;width:23%;'>Channel / Boundary</td><td style='padding:4px 8px;width:21%;'>Host &amp; Protocol</td><td style='padding:4px 8px;width:23%;'>Authentication / Security</td><td style='padding:4px 8px;width:33%;'>Operational Function &amp; Payload</td>"
        "</tr>"
        "<tr><td style='padding:3px 8px;font-weight:bold;color:#D97706;'>Client &rarr; Vercel BFF (arn1)</td><td style='padding:3px 8px;'>HTTPS / TLS 1.3 (Port 443)</td><td style='padding:3px 8px;'>Supabase JWT Bearer + Active-Status Guard</td><td style='padding:3px 8px;'>1024px JPEG leaf upload (&le;4 MB), mandatory crop tag, scan history &amp; Admin Console</td></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:3px 8px;font-weight:bold;color:#EA580C;'>Vercel BFF &rarr; Cloudflare Tunnel &rarr; FastAPI</td><td style='padding:3px 8px;'>HTTPS Ingress &rarr; 127.0.0.1:8000</td><td style='padding:3px 8px;'>X-CropLens-Api-Key (FASTAPI_API_KEY) + CORS</td><td style='padding:3px 8px;'>3-View DINOv3 ViT-B/16 (512&times;512), Hierarchical Crop Gate, OOD Gate &amp; Metrics</td></tr>"
        "<tr><td style='padding:3px 8px;font-weight:bold;color:#A21CAF;'>FastAPI &rarr; Gemini 3.5 Flash-Lite</td><td style='padding:3px 8px;'>HTTPS (generativelanguage.googleapis.com)</td><td style='padding:3px 8px;'>Paid-Tier GEMINI_API_KEY</td><td style='padding:3px 8px;'>Gated verification (&lt;0.75 or margin &lt;0.15 or OOD 0.25..0.50) + Bilingual Specimen Advisory</td></tr>"
        "<tr style='background-color:#F8FAFC;'><td style='padding:3px 8px;font-weight:bold;color:#059669;'>Vercel BFF &rarr; Supabase DB (eu-north-1)</td><td style='padding:3px 8px;'>PgBouncer (6543) &amp; Direct (5432)</td><td style='padding:3px 8px;'>SSL + RLS + Immutability Triggers</td><td style='padding:3px 8px;'>Prisma ORM persistence across 4 tables: profiles, diagnostic_scans, admin_scan_reviews, admin_audit_logs</td></tr>"
        "<tr><td style='padding:3px 8px;font-weight:bold;color:#0284C7;'>Vercel BFF &rarr; Supabase Storage</td><td style='padding:3px 8px;'>S3 REST API (Port 443)</td><td style='padding:3px 8px;'>Service Role / Folder-Scoped RLS</td><td style='padding:3px 8px;'>Leaf specimen upload to 'scan-images' bucket (5 MB max, MIME allowlist, no client deletes)</td></tr>"
        "</table>"
    )
    add_vertex(root, "dep_footer", foot_html, "shape=rectangle;rounded=1;fillColor=#FFFFFF;strokeColor=#CBD5E1;strokeWidth=1.5;align=left;verticalAlign=top;spacing=8;whiteSpace=wrap;html=1;shadow=1;", 40, 1060, 1980, 185)

    return diag


def main():
    print("Generating CropLens V2 DrawIO Architecture Diagrams...")
    root_dir = Path(__file__).resolve().parent.parent
    diagrams_dir = root_dir / "docs" / "diagrams"
    diagrams_dir.mkdir(parents=True, exist_ok=True)

    erd_file = str(diagrams_dir / "croplens_erd.drawio")
    erd_root = create_base_mxfile()
    erd_root.append(build_native_crows_foot_erd())
    erd_tree = ET.ElementTree(erd_root)
    ET.indent(erd_tree, space="  ")
    erd_tree.write(erd_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {erd_file}")

    rel_file = str(diagrams_dir / "croplens_relational_model.drawio")
    rel_root = create_base_mxfile()
    rel_root.append(build_relational_diagram())
    rel_tree = ET.ElementTree(rel_root)
    ET.indent(rel_tree, space="  ")
    rel_tree.write(rel_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {rel_file}")

    dep_file = str(diagrams_dir / "croplens_db_deployment_architecture.drawio")
    dep_root = create_base_mxfile()
    dep_root.append(build_deployment_diagram())
    dep_tree = ET.ElementTree(dep_root)
    ET.indent(dep_tree, space="  ")
    dep_tree.write(dep_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {dep_file}")

    dep_xml_str = ET.tostring(dep_root, encoding="utf-8").decode("utf-8")
    dep_cfg = {"highlight": "#0000ff", "nav": True, "resize": True, "toolbar": "zoom layers", "xml": dep_xml_str}
    esc_dep_json = html.escape(json.dumps(dep_cfg), quote=True)
    dep_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>2.3. System &amp; Database Deployment Architecture - CropLens V2</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }}
        .viewer-card {{ max-width: 2100px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; overflow: auto; }}
    </style>
</head>
<body>
    <div class="viewer-card">
        <div class="mxgraph" style="max-width:100%; min-height:1260px;" data-mxgraph="{esc_dep_json}"></div>
    </div>
    <script type="text/javascript" src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>"""
    with open(diagrams_dir / "view_deployment_architecture.html", "w", encoding="utf-8") as f:
        f.write(dep_html)
    print(f"  [OK] Created {diagrams_dir / 'view_deployment_architecture.html'}")

    multi_file = str(diagrams_dir / "croplens_architecture_diagrams.drawio")
    multi_root = create_base_mxfile()
    multi_root.append(create_chen_crows_foot_erd_xml().find("diagram"))
    multi_root.append(create_simple_erd_xml().find("diagram"))
    multi_root.append(build_native_crows_foot_erd())
    multi_root.append(build_relational_diagram())
    multi_root.append(build_deployment_diagram())
    multi_tree = ET.ElementTree(multi_root)
    ET.indent(multi_tree, space="  ")
    multi_tree.write(multi_file, encoding="utf-8", xml_declaration=True)
    print(f"  [OK] Created {multi_file} (5 pages)")

    print("\nValidating XML files...")
    for f in [erd_file, rel_file, dep_file, multi_file]:
        tree = ET.parse(f)
        root = tree.getroot()
        diagrams = root.findall("diagram")
        vertex_count = sum(len([c for c in d.findall(".//mxCell") if c.get("vertex") == "1"]) for d in diagrams)
        edge_count = sum(len([c for c in d.findall(".//mxCell") if c.get("edge") == "1"]) for d in diagrams)
        print(f"  [VALID XML] {f}: {len(diagrams)} page(s), {vertex_count} nodes, {edge_count} edges, {os.path.getsize(f):,} bytes")


if __name__ == "__main__":
    main()
