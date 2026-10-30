"""
CropLens Monoline Vector Brand Asset Generation Script (Ticket #24)
Generates:
- web/public/favicon.svg (pure monoline vector SVG)
- web/public/favicon.ico (multi-resolution ICO: 16x16, 32x32, 48x48, 64x64)
- web/public/icon-192.png (192x192 maskable PWA icon)
- web/public/icon-512.png (512x512 high-res PWA icon)
- web/public/apple-touch-icon.png (180x180 iOS icon)
"""

import math
import os
from pathlib import Path
from PIL import Image, ImageDraw

def bezier_point(p0, p1, p2, p3, t):
    mt = 1 - t
    return (
        mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0],
        mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
    )

def sample_bezier(p0, p1, p2, p3, steps=100):
    return [bezier_point(p0, p1, p2, p3, i / (steps - 1)) for i in range(steps)]

def sample_arc(cx, cy, r, start_deg, end_deg, steps=100):
    start_rad = math.radians(start_deg)
    end_rad = math.radians(end_deg)
    return [
        (cx + r * math.cos(start_rad + (end_rad - start_rad) * i / (steps - 1)),
         cy + r * math.sin(start_rad + (end_rad - start_rad) * i / (steps - 1)))
        for i in range(steps)
    ]

def filter_pts(pts, min_dist=4.0):
    if not pts:
        return []
    res = [pts[0]]
    for p in pts[1:]:
        dx = p[0] - res[-1][0]
        dy = p[1] - res[-1][1]
        if math.hypot(dx, dy) >= min_dist:
            res.append(p)
    if res[-1] != pts[-1]:
        res.append(pts[-1])
    return [(round(x), round(y)) for x, y in res]

def draw_clean_stroke(draw, pts, color, width):
    filtered = filter_pts(pts, min_dist=4.0)
    if len(filtered) < 2:
        return
    draw.line(filtered, fill=color, width=width, joint="curve")
    r = width / 2.0
    draw.ellipse([filtered[0][0] - r, filtered[0][1] - r, filtered[0][0] + r, filtered[0][1] + r], fill=color)
    draw.ellipse([filtered[-1][0] - r, filtered[-1][1] - r, filtered[-1][0] + r, filtered[-1][1] + r], fill=color)

def generate_svg() -> str:
    """
    Returns clean monoline SVG for favicon.svg without gradients, shadows, or shutter polygons.
    """
    return '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="100%" height="100%">
  <!-- Squircle Dark Botanical Baseline (#09130d) -->
  <rect x="1" y="1" width="46" height="46" rx="10" fill="#09130d" stroke="#16a34a" stroke-width="1.2" stroke-opacity="0.8" />

  <!-- Optical Lens Aperture Ring (Mint #4ade80) -->
  <path
    d="M 7 24 A 17 17 0 1 1 41 24 A 17 17 0 1 1 7 24"
    fill="none"
    stroke="#4ade80"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  />

  <!-- Viewfinder Reticle Horizontal Alignment Ticks (Mint #4ade80) -->
  <path
    d="M 3 24 H 7 M 41 24 H 45"
    fill="none"
    stroke="#4ade80"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  />

  <!-- Optical Lens Center Focal Ring (Mint #4ade80) -->
  <path
    d="M 16.5 24 A 7.5 7.5 0 1 1 31.5 24 A 7.5 7.5 0 1 1 16.5 24"
    fill="none"
    stroke="#4ade80"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  />

  <!-- Foliar Leaf Contour (Canonical Botanical Emerald #16a34a) -->
  <path
    d="M 24 42 C 10.5 31 10.5 17 24 6 C 37.5 17 37.5 31 24 42 Z"
    fill="none"
    stroke="#16a34a"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  />

  <!-- Foliar Diagnostic Midrib Vein (Emerald #16a34a) -->
  <path
    d="M 24 42 V 11"
    fill="none"
    stroke="#16a34a"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  />

  <!-- Foliar Diagnostic Lateral Veins (Emerald #16a34a) -->
  <path
    d="M 17 23.5 L 24 29 L 31 23.5"
    fill="none"
    stroke="#16a34a"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
'''.strip()

def render_raster_image(target_size: int) -> Image.Image:
    """
    Renders high-fidelity raster brandmark with supersampling (16x coordinate space)
    and downsamples with LANCZOS for razor-sharp edge anti-aliasing.
    """
    scale = 16
    canvas_size = 48 * scale  # 768x768
    
    EMERALD = (22, 163, 74, 255)   # #16a34a
    MINT = (74, 222, 128, 255)     # #4ade80
    stroke_w = int(2.5 * scale)

    def S(v):
        return v * scale

    img = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 1. Background Squircle (#09130d with subtle #16a34a border)
    pad = S(1)
    radius = S(10)
    d.rounded_rectangle(
        [pad, pad, canvas_size - pad, canvas_size - pad],
        radius=radius,
        fill=(9, 19, 13, 255),
        outline=(22, 163, 74, 204),
        width=int(S(1.2))
    )

    # 2. Geometric paths
    leaf_l = sample_bezier((S(24), S(42)), (S(10.5), S(31)), (S(10.5), S(17)), (S(24), S(6)), 80)
    leaf_r = sample_bezier((S(24), S(6)), (S(37.5), S(17)), (S(37.5), S(31)), (S(24), S(42)), 80)
    midrib = [(S(24), S(42)), (S(24), S(11))]
    vein_l1 = [(S(24), S(29)), (S(17), S(23.5))]
    vein_r1 = [(S(24), S(29)), (S(31), S(23.5))]

    lens_circle = sample_arc(S(24), S(24), S(17), 0, 360, 120)
    center_focal = sample_arc(S(24), S(24), S(7.5), 0, 360, 80)
    tick_l = [(S(3), S(24)), (S(7), S(24))]
    tick_r = [(S(41), S(24)), (S(45), S(24))]

    # Draw Mint elements (Lens & Optics)
    draw_clean_stroke(d, lens_circle, MINT, stroke_w)
    draw_clean_stroke(d, center_focal, MINT, stroke_w)
    draw_clean_stroke(d, tick_l, MINT, stroke_w)
    draw_clean_stroke(d, tick_r, MINT, stroke_w)

    # Draw Emerald elements (Foliar Leaf)
    draw_clean_stroke(d, leaf_l, EMERALD, stroke_w)
    draw_clean_stroke(d, leaf_r, EMERALD, stroke_w)
    draw_clean_stroke(d, midrib, EMERALD, stroke_w)
    draw_clean_stroke(d, vein_l1, EMERALD, int(stroke_w * 0.88))
    draw_clean_stroke(d, vein_r1, EMERALD, int(stroke_w * 0.88))

    return img.resize((target_size, target_size), Image.Resampling.LANCZOS)

def main():
    root = Path(__file__).resolve().parent.parent
    public_dir = root / "public"
    public_dir.mkdir(parents=True, exist_ok=True)

    # 1. favicon.svg
    svg_path = public_dir / "favicon.svg"
    svg_content = generate_svg()
    svg_path.write_text(svg_content, encoding="utf-8")
    print(f"Generated {svg_path} ({svg_path.stat().st_size} bytes)")

    # 2. icon-512.png
    img_512 = render_raster_image(512)
    path_512 = public_dir / "icon-512.png"
    img_512.save(path_512, format="PNG")
    print(f"Generated {path_512} ({path_512.stat().st_size} bytes)")

    # 3. icon-192.png
    img_192 = render_raster_image(192)
    path_192 = public_dir / "icon-192.png"
    img_192.save(path_192, format="PNG")
    print(f"Generated {path_192} ({path_192.stat().st_size} bytes)")

    # 4. apple-touch-icon.png (180x180)
    img_apple = render_raster_image(180)
    path_apple = public_dir / "apple-touch-icon.png"
    img_apple.save(path_apple, format="PNG")
    print(f"Generated {path_apple} ({path_apple.stat().st_size} bytes)")

    # 5. favicon.ico (16, 32, 48, 64)
    img_ico_source = render_raster_image(64)
    path_ico = public_dir / "favicon.ico"
    img_ico_source.save(path_ico, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    print(f"Generated {path_ico} ({path_ico.stat().st_size} bytes)")

    # Verify signatures
    png_header = b"\x89PNG\r\n\x1a\n"
    ico_header = b"\x00\x00\x01\x00"

    for p in [path_512, path_192, path_apple]:
        data = p.read_bytes()
        assert data.startswith(png_header), f"Invalid PNG header for {p}"
    ico_data = path_ico.read_bytes()
    assert ico_data.startswith(ico_header), f"Invalid ICO header for {path_ico}"
    assert svg_path.read_text(encoding="utf-8").startswith("<svg"), f"Invalid SVG for {svg_path}"

    print("All PWA assets verified successfully with valid magic headers!")

if __name__ == "__main__":
    main()
