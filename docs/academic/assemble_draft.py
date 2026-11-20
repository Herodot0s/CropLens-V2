import os
import sys
from pathlib import Path

ACADEMIC_DIR = Path(__file__).resolve().parent
ROOT_DIR = ACADEMIC_DIR.parent.parent

if str(ACADEMIC_DIR) not in sys.path:
    sys.path.insert(0, str(ACADEMIC_DIR))

from draft_sections import (
    sec0_front_matter,
    sec1_overview_intro,
    sec2_existing_solutions,
    sec3_proposed_system,
    sec4_detailed_design,
    sec5_prototype,
    sec6_test_cases_benchmarks,
    sec7_database_reports,
)

sections = [
    sec0_front_matter.text,
    sec1_overview_intro.text,
    sec2_existing_solutions.text,
    sec3_proposed_system.text,
    sec4_detailed_design.text,
    sec5_prototype.text,
    sec6_test_cases_benchmarks.text,
    sec7_database_reports.text,
]

output_path = ACADEMIC_DIR / "croplens_academic_doc_draft.md"

full_text = "\n\n".join(s.strip() for s in sections) + "\n"

with open(output_path, "w", encoding="utf-8") as f:
    f.write(full_text)

word_count = len(full_text.split())
char_count = len(full_text)
line_count = len(full_text.splitlines())

print("SUCCESS: Assembled", output_path)
print(f"Lines: {line_count:,}")
print(f"Words: {word_count:,}")
print(f"Characters: {char_count:,}")

# Verification of forbidden/stale terms
forbidden = [
    "fireguard", "extinguisher", "prevel", "fire protection", "refill",
    "gemini 2.5 flash", "indexeddb", "service worker", "nginx",
    "auto-detect", "prescription card", "0 / 5", "6,461",
    "is_synced_offline", "luksong hanip", "maagang salot", "huling salot",
    "kuping amag", "halamanong kuto", "jushua", "leaf curly",
]
found_forbidden = [term for term in forbidden if term in full_text.lower()]
if found_forbidden:
    print("WARNING: Found forbidden/stale terms:", found_forbidden)
else:
    print("VERIFIED: Zero traces of old Fireguard or stale V1 sample terms found.")

# Verification of required terms
required = [
    "Quezon City University", "College of Computer Studies", "IPT102",
    "CropLens", "Sabinorio", "Joshua M.", "Marilou Mangrobang",
    "DINOv3", "Gemini 3.5 Flash-Lite", "Next.js 14", "Supabase", "Prisma ORM", "FastAPI",
    "Cloudflare Tunnel", "Minimum", "Recommended",
    "public.profiles", "public.diagnostic_scans", "public.admin_scan_reviews", "public.admin_audit_logs",
    "Sub-Center ArcMargin", "2D Axial RoPE", "512", "0.25", "0.50", "0.75",
    "Okra", "Tomato", "Eggplant", "Alternaria", "Bacterial Spot", "Septoria", "IPM",
    "Cultural", "Organic", "Chemical", "Tagalog",
    "4,533", "99.21%", "98.51%", "88.57%",
    "Report 1", "Report 2", "Report 3", "Report 4", "Report 5",
    "Report 6", "Report 7", "Report 8", "Report 9", "Report 10"
]
missing_required = [term for term in required if term.lower() not in full_text.lower()]
if missing_required:
    print("WARNING: Missing required terms:", missing_required)
else:
    print("VERIFIED: All required academic terms, benchmarks, reports, and team details are present.")
