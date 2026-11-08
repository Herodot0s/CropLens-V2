"""
CropLens Official Brand Asset Generation Script
Synchronizes the official CropLens brand identity (from 'Croplens logo/Icon.svg') across:
- web/public/favicon.svg (clean vector SVG)
- web/public/favicon.ico (multi-resolution ICO: 16x16, 32x32, 48x48, 64x64)
- web/public/icon-192.png (192x192 maskable PWA icon)
- web/public/icon-512.png (512x512 high-res PWA icon)
- web/public/apple-touch-icon.png (180x180 iOS touch icon)
- static/icon-192.png (static PWA icon)
- static/icon-512.png (static PWA icon)
- static/favicon.ico (static favicon)
"""

import math
import os
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw


def parse_svg_path(d: str, steps: int = 50) -> list[tuple[float, float]]:
    """
    Evaluates SVG path commands (M, L, C, Z) into a list of 2D polygon vertices.
    Cubic beziers are accurately sampled with `steps` interpolations.
    """
    tokens = re.findall(r'([MLCSZmlcsz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?)', d)
    points: list[tuple[float, float]] = []
    curr = (0.0, 0.0)
    start_subpath = (0.0, 0.0)
    i = 0
    last_cmd = 'M'

    while i < len(tokens):
        cmd = tokens[i]
        if cmd in 'MLCSZmlcsz':
            i += 1
        else:
            cmd = last_cmd
        last_cmd = cmd

        if cmd in ('M', 'm'):
            is_rel = (cmd == 'm')
            x, y = float(tokens[i]), float(tokens[i + 1])
            curr = (curr[0] + x, curr[1] + y) if is_rel else (x, y)
            start_subpath = curr
            points.append(curr)
            i += 2
        elif cmd in ('L', 'l'):
            is_rel = (cmd == 'l')
            x, y = float(tokens[i]), float(tokens[i + 1])
            curr = (curr[0] + x, curr[1] + y) if is_rel else (x, y)
            points.append(curr)
            i += 2
        elif cmd in ('C', 'c'):
            is_rel = (cmd == 'c')
            ox, oy = curr if is_rel else (0.0, 0.0)
            p0 = curr
            p1 = (ox + float(tokens[i]), oy + float(tokens[i + 1]))
            p2 = (ox + float(tokens[i + 2]), oy + float(tokens[i + 3]))
            p3 = (ox + float(tokens[i + 4]), oy + float(tokens[i + 5]))
            for s in range(1, steps + 1):
                t = s / steps
                mt = 1.0 - t
                px = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
                py = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
                points.append((px, py))
            curr = p3
            i += 6
        elif cmd in ('Z', 'z'):
            points.append(start_subpath)
            curr = start_subpath

    return points


def extract_official_paths(icon_svg_path: Path) -> dict:
    """Extracts raw vector path strings from the official Icon.svg."""
    tree = ET.parse(icon_svg_path)
    root = tree.getroot()
    ns = {'svg': 'http://www.w3.org/2000/svg'}
    paths = root.findall('.//svg:path', ns)

    return {
        'white_leaf': paths[2].attrib['d'],
        'green_leaf': paths[7].attrib['d'],
        'blades': [paths[i].attrib['d'] for i in [9, 10, 11, 12, 13, 14]],
    }


def generate_favicon_svg(paths_data: dict) -> str:
    """
    Returns clean vector SVG for favicon.svg matching official brandmark
    with botanical emerald (#16a34a) and mint (#4ade80) accents.
    """
    white_leaf_d = paths_data['white_leaf']
    green_leaf_d = paths_data['green_leaf']
    blades_d = paths_data['blades']

    blades_markup = "\n".join(
        f'    <path d="{bd}" fill-rule="evenodd" />' for bd in blades_d
    )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1500" width="100%" height="100%">
  <!-- Squircle Dark Botanical Baseline (#1a4a21) with #16a34a emerald border -->
  <rect x="24" y="24" width="1452" height="1452" rx="280" fill="#1a4a21" stroke="#16a34a" stroke-width="36" />

  <!-- Optical Lens Focal Reference Ring (#4ade80 mint accent) -->
  <circle cx="711.7" cy="398.8" r="260" fill="none" stroke="#4ade80" stroke-width="12" stroke-opacity="0.35" stroke-dasharray="24 24" />

  <!-- Foliar White Leaf Half -->
  <path fill="#ffffff" d="{white_leaf_d}" fill-opacity="1" fill-rule="nonzero" />

  <!-- Foliar Neon Green Leaf Half (#07fd8c) -->
  <path fill="#07fd8c" d="{green_leaf_d}" fill-opacity="1" fill-rule="nonzero" />

  <!-- Camera Aperture Shutter Blades (White #ffffff) -->
  <g fill="#ffffff">
{blades_markup}
  </g>
</svg>'''.strip()


def render_raster_image(paths_data: dict, target_size: int, round_corners: bool = False) -> Image.Image:
    """
    Renders high-fidelity raster brandmark at 1500x1500 coordinate space
    and downsamples with LANCZOS for razor-sharp edge anti-aliasing.
    """
    canvas_size = 1500
    BG_COLOR = (26, 74, 33, 255)       # #1a4a21 deep forest botanical green
    BORDER_COLOR = (22, 163, 74, 255)   # #16a34a emerald
    MINT_ACCENT = (74, 222, 128, 90)    # #4ade80 mint subtle accent
    LEAF_GREEN = (7, 253, 140, 255)     # #07fd8c neon mint foliar leaf
    WHITE = (255, 255, 255, 255)

    img = Image.new("RGBA", (canvas_size, canvas_size), BG_COLOR)
    draw = ImageDraw.Draw(img)

    # Optional rounded squircle border
    if round_corners:
        draw.rounded_rectangle(
            [20, 20, canvas_size - 20, canvas_size - 20],
            radius=260,
            fill=BG_COLOR,
            outline=BORDER_COLOR,
            width=32,
        )

    # Aperture subtle focal circle
    cx, cy, r = 711.7, 398.8, 260
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=MINT_ACCENT, width=8)

    # Foliar neon green leaf half
    green_pts = parse_svg_path(paths_data['green_leaf'], steps=60)
    draw.polygon(green_pts, fill=LEAF_GREEN)

    # Foliar white leaf half
    white_pts = parse_svg_path(paths_data['white_leaf'], steps=60)
    draw.polygon(white_pts, fill=WHITE)

    # 6 Camera aperture shutter blades
    for bd in paths_data['blades']:
        blade_pts = parse_svg_path(bd, steps=40)
        draw.polygon(blade_pts, fill=WHITE)

    return img.resize((target_size, target_size), Image.Resampling.LANCZOS)


def main():
    repo_root = Path(__file__).resolve().parent.parent.parent
    icon_svg_path = repo_root / "docs" / "assets" / "croplens-logo" / "Icon.svg"
    if not icon_svg_path.exists():
        icon_svg_path = repo_root / "Croplens logo" / "Icon.svg"
    public_dir = repo_root / "web" / "public"
    static_dir = repo_root / "static"

    public_dir.mkdir(parents=True, exist_ok=True)
    static_dir.mkdir(parents=True, exist_ok=True)

    if not icon_svg_path.exists():
        raise FileNotFoundError(f"Source icon not found at {icon_svg_path}")

    paths_data = extract_official_paths(icon_svg_path)

    # 1. web/public/favicon.svg
    svg_path = public_dir / "favicon.svg"
    svg_content = generate_favicon_svg(paths_data)
    svg_path.write_text(svg_content, encoding="utf-8")
    print(f"Generated {svg_path} ({svg_path.stat().st_size} bytes)")

    # 2. web/public/icon-512.png (512x512 maskable PWA icon)
    img_512 = render_raster_image(paths_data, 512)
    path_512 = public_dir / "icon-512.png"
    img_512.save(path_512, format="PNG")
    print(f"Generated {path_512} ({path_512.stat().st_size} bytes)")

    # Also sync to static/icon-512.png
    static_512 = static_dir / "icon-512.png"
    img_512.save(static_512, format="PNG")
    print(f"Generated {static_512} ({static_512.stat().st_size} bytes)")

    # 3. web/public/icon-192.png (192x192 maskable PWA icon)
    img_192 = render_raster_image(paths_data, 192)
    path_192 = public_dir / "icon-192.png"
    img_192.save(path_192, format="PNG")
    print(f"Generated {path_192} ({path_192.stat().st_size} bytes)")

    # Also sync to static/icon-192.png
    static_192 = static_dir / "icon-192.png"
    img_192.save(static_192, format="PNG")
    print(f"Generated {static_192} ({static_192.stat().st_size} bytes)")

    # 4. web/public/apple-touch-icon.png (180x180 iOS icon)
    img_apple = render_raster_image(paths_data, 180)
    path_apple = public_dir / "apple-touch-icon.png"
    img_apple.save(path_apple, format="PNG")
    print(f"Generated {path_apple} ({path_apple.stat().st_size} bytes)")

    # 5. web/public/favicon.ico (16, 32, 48, 64)
    img_ico_source = render_raster_image(paths_data, 64)
    path_ico = public_dir / "favicon.ico"
    img_ico_source.save(path_ico, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    print(f"Generated {path_ico} ({path_ico.stat().st_size} bytes)")

    # Also sync to static/favicon.ico
    static_ico = static_dir / "favicon.ico"
    img_ico_source.save(static_ico, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    print(f"Generated {static_ico} ({static_ico.stat().st_size} bytes)")

    # Verify binary signatures
    png_header = b"\x89PNG\r\n\x1a\n"
    ico_header = b"\x00\x00\x01\x00"

    for p in [path_512, path_192, path_apple, static_512, static_192]:
        data = p.read_bytes()
        assert data.startswith(png_header), f"Invalid PNG header for {p}"
        assert len(data) > 1024, f"{p} unexpectedly small ({len(data)} bytes)"

    for p in [path_ico, static_ico]:
        ico_data = p.read_bytes()
        assert ico_data.startswith(ico_header), f"Invalid ICO header for {p}"

    assert svg_path.read_text(encoding="utf-8").startswith("<svg"), f"Invalid SVG for {svg_path}"

    print("All PWA assets synchronized and verified successfully with valid magic headers!")


if __name__ == "__main__":
    main()
