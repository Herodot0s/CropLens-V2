"""
CropLens Brand Asset Generation Script
Generates:
- web/public/favicon.svg
- web/public/favicon.ico
- web/public/icon-192.png
- web/public/icon-512.png
- web/public/apple-touch-icon.png
"""

import math
import os
from PIL import Image, ImageDraw

def bezier_point(p0, p1, p2, p3, t):
    mt = 1 - t
    return (
        mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0],
        mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
    )

def sample_bezier(p0, p1, p2, p3, num_samples=30):
    return [bezier_point(p0, p1, p2, p3, i / (num_samples - 1)) for i in range(num_samples)]

def get_aperture_blades():
    # 8-blade camera iris diaphragm
    cx, cy = 256, 256
    R = 162.0
    r0 = 74.0
    t_len = math.sqrt(R*R - r0*r0)
    
    blades = []
    num_blades = 8
    for i in range(num_blades):
        theta = i * (2 * math.pi / num_blades)
        theta_next = (i + 1) * (2 * math.pi / num_blades)
        
        # Tangent point on inner circle
        tx = cx + r0 * math.cos(theta)
        ty = cy + r0 * math.sin(theta)
        # Point on outer circle along tangent direction
        ox = tx - t_len * math.sin(theta)
        oy = ty + t_len * math.cos(theta)
        
        # Arc points along outer circle to next blade
        arc_pts = []
        for step in range(5):
            frac = step / 4.0
            cur_th = math.atan2(oy - cy, ox - cx) + frac * (theta_next - theta)
            arc_pts.append((cx + R * math.cos(cur_th), cy + R * math.sin(cur_th)))
            
        blade_poly = [(ox, oy), (tx, ty)] + arc_pts
        blades.append(blade_poly)
    return blades

def create_svg():
    aperture_blades = get_aperture_blades()
    blades_svg = []
    for poly in aperture_blades:
        pts_str = " ".join(f"{p[0]:.1f},{p[1]:.1f}" for p in poly)
        blades_svg.append(f'    <polygon points="{pts_str}" />')
    blades_markup = "\n".join(blades_svg)

    svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <defs>
    <!-- Background Gradient (Deep Botanical Dark Forest) -->
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#041f0f" />
      <stop offset="50%" stop-color="#06381a" />
      <stop offset="100%" stop-color="#02180b" />
    </linearGradient>

    <!-- Leaf Left Gradient (Sharp Botanical Deep Green #15803d) -->
    <linearGradient id="leafLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#16a34a" />
      <stop offset="45%" stop-color="#15803d" />
      <stop offset="100%" stop-color="#0f5125" />
    </linearGradient>

    <!-- Leaf Right Gradient (Vibrant Chlorophyll Emerald #22c55e) -->
    <linearGradient id="leafRightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ade80" />
      <stop offset="40%" stop-color="#22c55e" />
      <stop offset="100%" stop-color="#15803d" />
    </linearGradient>

    <!-- Aperture Blade Metallic Forest Gradient -->
    <linearGradient id="bladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f4a25" />
      <stop offset="100%" stop-color="#062813" />
    </linearGradient>

    <!-- Reticle Glow -->
    <filter id="reticleShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.5" />
    </filter>
  </defs>

  <!-- Container Squircle Badge -->
  <rect x="20" y="20" width="472" height="472" rx="108" fill="url(#bgGrad)" stroke="#22c55e" stroke-width="3" stroke-opacity="0.3" />

  <!-- Outer Camera Lens Barrel -->
  <circle cx="256" cy="256" r="172" fill="none" stroke="#15803d" stroke-width="2.5" stroke-opacity="0.4" />
  <circle cx="256" cy="256" r="162" fill="none" stroke="#22c55e" stroke-width="2" stroke-opacity="0.5" />
  <circle cx="256" cy="256" r="144" fill="none" stroke="#86efac" stroke-width="1.8" stroke-opacity="0.55" stroke-dasharray="6 8" />

  <!-- Camera Aperture Iris Blades (8-Blade Shutter Mechanism) -->
  <g stroke="#22c55e" stroke-width="1.5" stroke-opacity="0.45" fill="url(#bladeGrad)">
{blades_markup}
  </g>

  <!-- Viewfinder Reticle Framing Brackets (4 corners) -->
  <g stroke="#22c55e" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#reticleShadow)">
    <!-- Top-Left -->
    <path d="M 68 132 L 68 68 L 132 68" />
    <!-- Top-Right -->
    <path d="M 380 68 L 444 68 L 444 132" />
    <!-- Bottom-Right -->
    <path d="M 444 380 L 444 444 L 380 444" />
    <!-- Bottom-Left -->
    <path d="M 132 444 L 68 444 L 68 380" />
  </g>

  <!-- Precision Optical Reticle Crosshairs (Cardinal Ticks) -->
  <g stroke="#4ade80" stroke-width="5" stroke-linecap="round">
    <line x1="256" y1="68" x2="256" y2="102" />
    <line x1="256" y1="410" x2="256" y2="444" />
    <line x1="68" y1="256" x2="102" y2="256" />
    <line x1="410" y1="256" x2="444" y2="256" />
  </g>

  <!-- Central Foliar Leaf Blade (Dual Toned Botanical Green & Vibrant Emerald) -->
  <g filter="url(#reticleShadow)">
    <!-- Left Leaf Blade (Sharp Botanical Green #15803d) -->
    <path d="M 256 112 C 194 148 166 218 166 274 C 166 332 218 376 256 392 L 256 112 Z" 
          fill="url(#leafLeftGrad)" />

    <!-- Right Leaf Blade (Vibrant Chlorophyll Emerald #22c55e) -->
    <path d="M 256 112 C 318 148 346 218 346 274 C 346 332 294 376 256 392 L 256 112 Z" 
          fill="url(#leafRightGrad)" />

    <!-- Foliar Veins (Diagnostic Scanlines - Left Side, ascending ~35°) -->
    <g stroke="#86efac" stroke-width="3" stroke-linecap="round" stroke-opacity="0.85">
      <line x1="256" y1="175" x2="212" y2="145" />
      <line x1="256" y1="225" x2="188" y2="195" />
      <line x1="256" y1="275" x2="178" y2="250" />
      <line x1="256" y1="325" x2="195" y2="305" />
    </g>

    <!-- Foliar Veins (Diagnostic Scanlines - Right Side, ascending ~35°) -->
    <g stroke="#bbf7d0" stroke-width="3" stroke-linecap="round" stroke-opacity="0.95">
      <line x1="256" y1="175" x2="300" y2="145" />
      <line x1="256" y1="225" x2="324" y2="195" />
      <line x1="256" y1="275" x2="334" y2="250" />
      <line x1="256" y1="325" x2="317" y2="305" />
    </g>

    <!-- Central Midrib / Diagnostic Laser Axis -->
    <line x1="256" y1="112" x2="256" y2="392" stroke="#f0fdf4" stroke-width="4.5" stroke-linecap="round" />
  </g>

  <!-- Center Diagnostic Reticle & Optical Target -->
  <g>
    <!-- Outer Focus Reticle Ring -->
    <circle cx="256" cy="256" r="40" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="10 6" stroke-opacity="0.9" />
    <!-- Inner Precision Optics Ring -->
    <circle cx="256" cy="256" r="20" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-opacity="0.95" />
    <!-- Micro Crosshairs -->
    <line x1="256" y1="238" x2="256" y2="274" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-opacity="0.9" />
    <line x1="238" y1="256" x2="274" y2="256" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-opacity="0.9" />
    <!-- Central Focal Bullseye Dot -->
    <circle cx="256" cy="256" r="6" fill="#4ade80" />
  </g>
</svg>'''
    return svg_content

def render_raster_image(size=512):
    scale = 4
    canvas_size = 512 * scale
    img = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    def S(val):
        return val * scale

    # 1. Background Squircle
    x0, y0, x1, y1 = S(20), S(20), S(492), S(492)
    radius = S(108)
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=(4, 31, 15, 255), outline=(34, 197, 94, 80), width=int(S(3)))

    center = (S(256), S(256))

    # 2. Outer Camera Aperture Rings
    draw.ellipse([S(256 - 172), S(256 - 172), S(256 + 172), S(256 + 172)], outline=(21, 128, 61, 100), width=int(S(2.5)))
    draw.ellipse([S(256 - 162), S(256 - 162), S(256 + 162), S(256 + 162)], outline=(34, 197, 94, 130), width=int(S(2)))

    # Dashed calibration track
    dash_r = S(144)
    num_dashes = 48
    for i in range(num_dashes):
        if i % 2 == 0:
            a1 = (i / num_dashes) * 360
            a2 = ((i + 0.6) / num_dashes) * 360
            draw.arc([center[0] - dash_r, center[1] - dash_r, center[0] + dash_r, center[1] + dash_r],
                     start=a1, end=a2, fill=(134, 239, 172, 140), width=int(S(1.8)))

    # 3. Aperture Iris Blades (8 blades)
    aperture_blades = get_aperture_blades()
    for poly in aperture_blades:
        scaled_poly = [(S(p[0]), S(p[1])) for p in poly]
        draw.polygon(scaled_poly, fill=(15, 74, 37, 210), outline=(34, 197, 94, 110))

    # 4. Viewfinder Reticle Framing Brackets (4 corners)
    bracket_width = int(S(14))
    bracket_col = (34, 197, 94, 255)
    # Top-Left
    draw.line([(S(68), S(132)), (S(68), S(68)), (S(132), S(68))], fill=bracket_col, width=bracket_width, joint="curve")
    # Top-Right
    draw.line([(S(380), S(68)), (S(444), S(68)), (S(444), S(132))], fill=bracket_col, width=bracket_width, joint="curve")
    # Bottom-Right
    draw.line([(S(444), S(380)), (S(444), S(444)), (S(380), S(444))], fill=bracket_col, width=bracket_width, joint="curve")
    # Bottom-Left
    draw.line([(S(132), S(444)), (S(68), S(444)), (S(68), S(380))], fill=bracket_col, width=bracket_width, joint="curve")

    # Round endpoints of brackets
    r_cap = bracket_width // 2
    for pt in [(68, 132), (68, 68), (132, 68), (380, 68), (444, 68), (444, 132),
               (444, 380), (444, 444), (380, 444), (132, 444), (68, 444), (68, 380)]:
        draw.ellipse([S(pt[0]) - r_cap, S(pt[1]) - r_cap, S(pt[0]) + r_cap, S(pt[1]) + r_cap], fill=bracket_col)

    # 5. Precision Optical Reticle Crosshairs (Ticks)
    tick_width = int(S(5))
    tick_col = (74, 222, 128, 255)
    draw.line([(S(256), S(68)), (S(256), S(102))], fill=tick_col, width=tick_width)
    draw.line([(S(256), S(410)), (S(256), S(444))], fill=tick_col, width=tick_width)
    draw.line([(S(68), S(256)), (S(102), S(256))], fill=tick_col, width=tick_width)
    draw.line([(S(410), S(256)), (S(444), S(256))], fill=tick_col, width=tick_width)
    r_tcap = tick_width // 2
    for pt in [(256, 68), (256, 102), (256, 410), (256, 444), (68, 256), (102, 256), (410, 256), (444, 256)]:
        draw.ellipse([S(pt[0]) - r_tcap, S(pt[1]) - r_tcap, S(pt[0]) + r_tcap, S(pt[1]) + r_tcap], fill=tick_col)

    # 6. Foliar Leaf Blade (Dual Toned)
    # Left Leaf: M 256 112 C 194 148 166 218 166 274 C 166 332 218 376 256 392
    left_pts1 = sample_bezier((S(256), S(112)), (S(194), S(148)), (S(166), S(218)), (S(166), S(274)), 25)
    left_pts2 = sample_bezier((S(166), S(274)), (S(166), S(332)), (S(218), S(376)), (S(256), S(392)), 25)
    left_poly = left_pts1 + left_pts2[1:] + [(S(256), S(392)), (S(256), S(112))]
    draw.polygon(left_poly, fill=(21, 128, 61, 255))  # Sharp botanical green #15803d

    # Right Leaf: M 256 112 C 318 148 346 218 346 274 C 346 332 294 376 256 392
    right_pts1 = sample_bezier((S(256), S(112)), (S(318), S(148)), (S(346), S(218)), (S(346), S(274)), 25)
    right_pts2 = sample_bezier((S(346), S(274)), (S(346), S(332)), (S(294), S(376)), (S(256), S(392)), 25)
    right_poly = right_pts1 + right_pts2[1:] + [(S(256), S(392)), (S(256), S(112))]
    draw.polygon(right_poly, fill=(34, 197, 94, 255))  # Vibrant chlorophyll green #22c55e

    # 7. Leaf Veins (Diagnostic Laser Scanlines - ascending ~35°)
    vein_width = int(S(3))
    # Left veins
    draw.line([(S(256), S(175)), (S(212), S(145))], fill=(134, 239, 172, 220), width=vein_width)
    draw.line([(S(256), S(225)), (S(188), S(195))], fill=(134, 239, 172, 220), width=vein_width)
    draw.line([(S(256), S(275)), (S(178), S(250))], fill=(134, 239, 172, 220), width=vein_width)
    draw.line([(S(256), S(325)), (S(195), S(305))], fill=(134, 239, 172, 220), width=vein_width)
    # Right veins
    draw.line([(S(256), S(175)), (S(300), S(145))], fill=(187, 247, 208, 240), width=vein_width)
    draw.line([(S(256), S(225)), (S(324), S(195))], fill=(187, 247, 208, 240), width=vein_width)
    draw.line([(S(256), S(275)), (S(334), S(250))], fill=(187, 247, 208, 240), width=vein_width)
    draw.line([(S(256), S(325)), (S(317), S(305))], fill=(187, 247, 208, 240), width=vein_width)

    # 8. Central Midrib / Diagnostic Laser Axis
    draw.line([(S(256), S(112)), (S(256), S(392))], fill=(240, 253, 244, 255), width=int(S(4.5)))

    # 9. Center Diagnostic Reticle & Optical Target
    outer_r = S(40)
    for i in range(16):
        if i % 2 == 0:
            a1 = (i / 16) * 360
            a2 = ((i + 0.62) / 16) * 360
            draw.arc([center[0] - outer_r, center[1] - outer_r, center[0] + outer_r, center[1] + outer_r],
                     start=a1, end=a2, fill=(255, 255, 255, 230), width=int(S(3)))

    inner_r = S(20)
    draw.ellipse([center[0] - inner_r, center[1] - inner_r, center[0] + inner_r, center[1] + inner_r],
                 outline=(34, 197, 94, 240), width=int(S(2.5)))

    # Micro Crosshairs
    draw.line([(S(256), S(238)), (S(256), S(274))], fill=(255, 255, 255, 230), width=int(S(2)))
    draw.line([(S(238), S(256)), (S(274), S(256))], fill=(255, 255, 255, 230), width=int(S(2)))

    # Focal Bullseye Dot
    dot_r = S(6)
    draw.ellipse([center[0] - dot_r, center[1] - dot_r, center[0] + dot_r, center[1] + dot_r],
                 fill=(74, 222, 128, 255))

    final_img = img.resize((size, size), Image.Resampling.LANCZOS)
    return final_img

def main():
    out_dir = os.path.join("web", "public")
    os.makedirs(out_dir, exist_ok=True)

    # 1. Write favicon.svg
    svg_path = os.path.join(out_dir, "favicon.svg")
    svg_content = create_svg()
    with open(svg_path, "w", encoding="utf-8") as f:
        f.write(svg_content)
    print(f"Generated {svg_path}")

    # 2. Generate 512x512 PNG
    img_512 = render_raster_image(512)
    path_512 = os.path.join(out_dir, "icon-512.png")
    img_512.save(path_512, format="PNG")
    print(f"Generated {path_512}")

    # 3. Generate 192x192 PNG
    img_192 = render_raster_image(192)
    path_192 = os.path.join(out_dir, "icon-192.png")
    img_192.save(path_192, format="PNG")
    print(f"Generated {path_192}")

    # 4. Generate apple-touch-icon.png (180x180)
    img_apple = render_raster_image(180)
    path_apple = os.path.join(out_dir, "apple-touch-icon.png")
    img_apple.save(path_apple, format="PNG")
    print(f"Generated {path_apple}")

    # 5. Generate favicon.ico (multi-resolution: 16, 32, 48, 64)
    ico_img_64 = render_raster_image(64)
    path_ico = os.path.join(out_dir, "favicon.ico")
    ico_img_64.save(path_ico, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    print(f"Generated {path_ico}")

if __name__ == "__main__":
    main()
