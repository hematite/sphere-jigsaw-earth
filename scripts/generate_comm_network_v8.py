#!/usr/bin/env python3
"""
Generate Earth Comm Network v8.1, v8.2, v8.3 (muted cyan variants based on v7.1):
  - assets/textures/earth_comm_network_v8_1.png (lightly muted cyan)
  - assets/textures/earth_comm_network_v8_2.png (medium muted teal-cyan)
  - assets/textures/earth_comm_network_v8_3.png (deeply muted slate-teal)

Design:
- Identical base map (v5.2 deep navy ocean + v6.1 dark slate-gray land),
  route splines, and historic telegraph/hub-node overlay as v7.1.
- Modern fiber lines tone down the vivid neon cyan saturation, brightness,
  outer aura, and white core intensity of v7.1 across 3 restrained presets.
"""

import os
import sys
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from generate_comm_network_v6 import (
    H,
    MODERN_SUBMARINE_ROUTES,
    MODERN_TERRESTRIAL_ROUTES,
    SH,
    SW,
    W,
)
from generate_comm_network_v7 import (
    FiberCorePreset,
    build_historic_and_nodes_overlay,
    build_v7_base,
    precompute_polylines,
    wrap_blur,
)

PRESETS: list[FiberCorePreset] = [
    FiberCorePreset(
        version="v8.3",
        out_path="assets/textures/earth_comm_network_v8_3.png",
        sub_glow_color=(36, 138, 126, 46),
        sub_glow_width=7,
        terr_back_color=(10, 26, 26, 114),
        terr_back_width=5,
        terr_glow_color=(40, 132, 122, 38),
        terr_glow_width=5,
        glow_blur_radius=4.0,
        sub_cyan_color=(58, 152, 140, 198),
        sub_cyan_width=3,
        terr_cyan_color=(68, 148, 138, 188),
        terr_cyan_width=3,
        white_halo_color=None,
        white_halo_width=0,
        sub_white_color=(158, 192, 188, 68),
        sub_white_width=1,
        terr_white_color=(152, 186, 182, 58),
        terr_white_width=1,
    ),
]


def wrap_resize_rgb(img: Image.Image, target_w: int, target_h: int, pad_src: int = 16) -> Image.Image:
    """Downscale an equirectangular RGB image with horizontal wrapping across +-180 deg."""
    sw, sh = img.size
    scale = sw // target_w
    pad_dst = pad_src // scale
    padded = Image.new("RGB", (sw + 2 * pad_src, sh))
    padded.paste(img, (pad_src, 0))
    padded.paste(img.crop((sw - pad_src, 0, sw, sh)), (0, 0))
    padded.paste(img.crop((0, 0, pad_src, sh)), (sw + pad_src, 0))
    resized = padded.resize((target_w + 2 * pad_dst, target_h), Image.Resampling.LANCZOS)
    return resized.crop((pad_dst, 0, target_w + pad_dst, target_h))


def render_v8_all(base_path: str) -> None:
    print(f"Building v8.x base map (v5.2 ocean + v6.1 land) from {base_path}...")
    base_2k = build_v7_base(base_path)
    base_4k = base_2k.resize((SW, SH), Image.Resampling.LANCZOS).convert("RGBA")

    print("Precomputing modern fiber splines...")
    sub_polys = precompute_polylines(MODERN_SUBMARINE_ROUTES, step_deg=0.7)
    terr_polys = precompute_polylines(MODERN_TERRESTRIAL_ROUTES, step_deg=0.7)

    print("Pre-rendering historic telegraph & hub nodes overlay...")
    historic_overlay = build_historic_and_nodes_overlay()

    for preset in PRESETS:
        print(f"Rendering {preset.version} -> {preset.out_path}...")
        terr_back = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
        cyan_glow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
        cyan_sheath = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
        white_core = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))

        tb_draw = ImageDraw.Draw(terr_back)
        g_draw = ImageDraw.Draw(cyan_glow)
        c_draw = ImageDraw.Draw(cyan_sheath)
        w_draw = ImageDraw.Draw(white_core)

        for poly in sub_polys:
            g_draw.line(poly, fill=preset.sub_glow_color, width=preset.sub_glow_width, joint="curve")
            c_draw.line(poly, fill=preset.sub_cyan_color, width=preset.sub_cyan_width, joint="curve")
            if preset.white_halo_color is not None:
                w_draw.line(poly, fill=preset.white_halo_color, width=preset.white_halo_width, joint="curve")
            w_draw.line(poly, fill=preset.sub_white_color, width=preset.sub_white_width, joint="curve")

        for poly in terr_polys:
            tb_draw.line(poly, fill=preset.terr_back_color, width=preset.terr_back_width, joint="curve")
            g_draw.line(poly, fill=preset.terr_glow_color, width=preset.terr_glow_width, joint="curve")
            c_draw.line(poly, fill=preset.terr_cyan_color, width=preset.terr_cyan_width, joint="curve")
            if preset.white_halo_color is not None:
                w_draw.line(poly, fill=preset.white_halo_color, width=preset.white_halo_width, joint="curve")
            w_draw.line(poly, fill=preset.terr_white_color, width=preset.terr_white_width, joint="curve")

        blurred_glow = wrap_blur(cyan_glow, radius=preset.glow_blur_radius, pad=18)

        canvas = Image.alpha_composite(base_4k, terr_back)
        canvas = Image.alpha_composite(canvas, blurred_glow)
        canvas = Image.alpha_composite(canvas, cyan_sheath)
        canvas = Image.alpha_composite(canvas, white_core)
        canvas = Image.alpha_composite(canvas, historic_overlay)

        final_rgb = wrap_resize_rgb(canvas.convert("RGB"), W, H, pad_src=16)
        os.makedirs(os.path.dirname(preset.out_path), exist_ok=True)
        final_rgb.save(preset.out_path, format="PNG", optimize=True)
        print(f"Saved {preset.out_path} ({W}x{H})")


if __name__ == "__main__":
    render_v8_all("assets/textures/earth_coastline_test.png")
