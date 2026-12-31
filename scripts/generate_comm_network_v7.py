#!/usr/bin/env python3
"""
Generate Earth Comm Network v7.1, v7.2, v7.3:
  - assets/textures/earth_comm_network_v7_1.png (subtle white cyber core)
  - assets/textures/earth_comm_network_v7_2.png (medium white cyber core)
  - assets/textures/earth_comm_network_v7_3.png (bright high-contrast cyber core)

Design:
- Base map: assets/textures/earth_coastline_test.png (WGS84 Equirectangular 2048x1024)
- Ocean color: v5.2 Deep Navy (~#0e2f51 median, R*0.5385, G*0.6026, B*0.663)
- Land color: v6.1 Calm Dark Slate-Gray (~RGB 116, 124, 134, R*0.635, G*0.656, B*0.694)
- Route data: Identical to v6.1 (imported directly from generate_comm_network_v6.py)
- Modern fiber lines: Layered cyan aura + vivid cyan sheath + crisp white inner filament "core"
  at 3 intensity presets (v7.1 subtle, v7.2 medium, v7.3 bright cyber) rendered at 2x supersampling
  (4096x2048 -> 2048x1024 LANCZOS) with seamless +-180 deg wrapping.
"""

import os
import sys
from dataclasses import dataclass
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from generate_comm_network_v6 import (
    C,
    H,
    HISTORIC_TRUNK_ROUTES,
    MAJOR_HUB_NODES,
    MINOR_SEMAPHORE_NODES,
    MODERN_SUBMARINE_ROUTES,
    MODERN_TERRESTRIAL_ROUTES,
    OPTICAL_SEMAPHORE_ROUTES,
    SH,
    SW,
    W,
    draw_wrapped_circle,
    sample_spherical_catmull_rom,
    split_wrapped_polylines,
)


@dataclass(frozen=True)
class FiberCorePreset:
    version: str
    out_path: str
    sub_glow_color: tuple[int, int, int, int]
    sub_glow_width: int
    terr_back_color: tuple[int, int, int, int]
    terr_back_width: int
    terr_glow_color: tuple[int, int, int, int]
    terr_glow_width: int
    glow_blur_radius: float
    sub_cyan_color: tuple[int, int, int, int]
    sub_cyan_width: int
    terr_cyan_color: tuple[int, int, int, int]
    terr_cyan_width: int
    white_halo_color: tuple[int, int, int, int] | None
    white_halo_width: int
    sub_white_color: tuple[int, int, int, int]
    sub_white_width: int
    terr_white_color: tuple[int, int, int, int]
    terr_white_width: int


PRESETS: list[FiberCorePreset] = [
    FiberCorePreset(
        version="v7.1",
        out_path="assets/textures/earth_comm_network_v7_1.png",
        sub_glow_color=(10, 245, 190, 92),
        sub_glow_width=8,
        terr_back_color=(10, 32, 30, 120),
        terr_back_width=5,
        terr_glow_color=(12, 235, 182, 76),
        terr_glow_width=6,
        glow_blur_radius=4.5,
        sub_cyan_color=(18, 255, 198, 232),
        sub_cyan_width=3,
        terr_cyan_color=(36, 255, 204, 222),
        terr_cyan_width=3,
        white_halo_color=None,
        white_halo_width=0,
        sub_white_color=(232, 255, 248, 150),
        sub_white_width=1,
        terr_white_color=(226, 255, 246, 130),
        terr_white_width=1,
    ),
    FiberCorePreset(
        version="v7.2",
        out_path="assets/textures/earth_comm_network_v7_2.png",
        sub_glow_color=(10, 248, 198, 114),
        sub_glow_width=9,
        terr_back_color=(10, 32, 30, 126),
        terr_back_width=5,
        terr_glow_color=(12, 240, 190, 94),
        terr_glow_width=7,
        glow_blur_radius=5.0,
        sub_cyan_color=(20, 255, 206, 244),
        sub_cyan_width=3,
        terr_cyan_color=(38, 255, 212, 234),
        terr_cyan_width=3,
        white_halo_color=(195, 255, 242, 108),
        white_halo_width=2,
        sub_white_color=(250, 255, 253, 218),
        sub_white_width=1,
        terr_white_color=(244, 255, 251, 195),
        terr_white_width=1,
    ),
    FiberCorePreset(
        version="v7.3",
        out_path="assets/textures/earth_comm_network_v7_3.png",
        sub_glow_color=(14, 252, 208, 140),
        sub_glow_width=11,
        terr_back_color=(8, 28, 28, 136),
        terr_back_width=6,
        terr_glow_color=(16, 245, 200, 114),
        terr_glow_width=8,
        glow_blur_radius=5.5,
        sub_cyan_color=(24, 255, 214, 252),
        sub_cyan_width=4,
        terr_cyan_color=(42, 255, 220, 242),
        terr_cyan_width=4,
        white_halo_color=(215, 255, 248, 168),
        white_halo_width=3,
        sub_white_color=(255, 255, 255, 255),
        sub_white_width=2,
        terr_white_color=(252, 255, 254, 244),
        terr_white_width=2,
    ),
]


def build_v7_base(base_path: str) -> Image.Image:
    """
    Transform earth_coastline_test.png into v7.x base:
    - Ocean: v5.2 Deep Navy (~#0e2f51 median, R*0.5385, G*0.6026, B*0.663)
    - Land: v6.1 Dark Slate-Gray (~RGB 116, 124, 134, R*0.635, G*0.656, B*0.694)
    """
    base = np.array(Image.open(base_path).convert("RGB"), dtype=np.float32)
    r, g, b = base[:, :, 0], base[:, :, 1], base[:, :, 2]

    diff = b - r
    ocean_w = np.clip((diff - 18.0) / 14.0, 0.0, 1.0)
    land_w = 1.0 - ocean_w

    # v5.2 deep navy ocean ratios
    o_r = np.clip(r * 0.5385, 0, 255)
    o_g = np.clip(g * 0.6026, 0, 255)
    o_b = np.clip(b * 0.6630, 0, 255)

    # v6.1 dark slate-gray land ratios
    l_r = np.clip(r * 0.635, 0, 255)
    l_g = np.clip(g * 0.656, 0, 255)
    l_b = np.clip(b * 0.694, 0, 255)

    out_r = o_r * ocean_w + l_r * land_w
    out_g = o_g * ocean_w + l_g * land_w
    out_b = o_b * ocean_w + l_b * land_w

    out = np.stack([out_r, out_g, out_b], axis=-1).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


def wrap_blur(img: Image.Image, radius: float, pad: int = 18) -> Image.Image:
    padded = Image.new("RGBA", (SW + 2 * pad, SH), (0, 0, 0, 0))
    padded.paste(img, (pad, 0))
    padded.paste(img.crop((SW - pad, 0, SW, SH)), (0, 0))
    padded.paste(img.crop((0, 0, pad, SH)), (SW + pad, 0))
    return padded.filter(ImageFilter.GaussianBlur(radius=radius)).crop((pad, 0, SW + pad, SH))


def precompute_polylines(
    routes: list[list[tuple[float, float]]], step_deg: float
) -> list[list[tuple[float, float]]]:
    polys: list[list[tuple[float, float]]] = []
    for route in routes:
        sampled = sample_spherical_catmull_rom(route, step_deg=step_deg, tension=0.5)
        for poly in split_wrapped_polylines(sampled, SW, SH):
            if len(poly) >= 2:
                polys.append(poly)
    return polys


def build_historic_and_nodes_overlay() -> Image.Image:
    """Render Layer 2 (historic telegraph & semaphore) + Layer 3 (hub nodes) identically to v6.1."""
    sem_polys = precompute_polylines(OPTICAL_SEMAPHORE_ROUTES, step_deg=0.5)
    trunk_polys = precompute_polylines(HISTORIC_TRUNK_ROUTES, step_deg=0.6)

    hist_glow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hist_outline = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hist_core = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hg_draw = ImageDraw.Draw(hist_glow)
    ho_draw = ImageDraw.Draw(hist_outline)
    hc_draw = ImageDraw.Draw(hist_core)

    for poly in sem_polys:
        hg_draw.line(poly, fill=(240, 185, 95, 65), width=8, joint="curve")
        ho_draw.line(poly, fill=(36, 20, 6, 235), width=6, joint="curve")
        hc_draw.line(poly, fill=(238, 192, 112, 245), width=3, joint="curve")

    for poly in trunk_polys:
        hg_draw.line(poly, fill=(245, 190, 96, 85), width=13, joint="curve")
        ho_draw.line(poly, fill=(34, 18, 5, 248), width=9, joint="curve")
        hc_draw.line(poly, fill=(244, 198, 114, 255), width=5, joint="curve")

    blurred_h = wrap_blur(hist_glow, radius=4.0, pad=16)

    overlay = Image.alpha_composite(blurred_h, hist_outline)
    overlay = Image.alpha_composite(overlay, hist_core)

    nodes_layer = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    n_draw = ImageDraw.Draw(nodes_layer)
    for key in MINOR_SEMAPHORE_NODES:
        lat, lon = C[key]
        draw_wrapped_circle(
            n_draw, lat, lon, radius=5.0, fill=(255, 238, 200, 255), outline=(34, 18, 5, 255), outline_width=2
        )
    for key in MAJOR_HUB_NODES:
        lat, lon = C[key]
        draw_wrapped_circle(
            n_draw, lat, lon, radius=7.5, fill=(255, 244, 214, 255), outline=(34, 18, 5, 255), outline_width=3
        )

    return Image.alpha_composite(overlay, nodes_layer)


def render_v7_all(base_path: str) -> None:
    print(f"Building v7.x base map (v5.2 ocean + v6.1 land) from {base_path}...")
    base_2k = build_v7_base(base_path)
    base_4k = base_2k.resize((SW, SH), Image.Resampling.LANCZOS).convert("RGBA")

    print("Precomputing modern fiber splines...")
    sub_polys = precompute_polylines(MODERN_SUBMARINE_ROUTES, step_deg=0.7)
    terr_polys = precompute_polylines(MODERN_TERRESTRIAL_ROUTES, step_deg=0.7)

    print("Pre-rendering historic telegraph & hub nodes overlay (identical to v6.1)...")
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

        final_rgb = canvas.convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
        os.makedirs(os.path.dirname(preset.out_path), exist_ok=True)
        final_rgb.save(preset.out_path, format="PNG", optimize=True)
        print(f"Saved {preset.out_path} ({W}x{H})")


if __name__ == "__main__":
    render_v7_all("assets/textures/earth_coastline_test.png")
