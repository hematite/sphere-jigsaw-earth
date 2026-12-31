#!/usr/bin/env python3
"""
Earth Comm Network v2 — Self-Contained Zero-Based Generator
===========================================================
Generates `assets/textures/earth_comm_network_v2.png` (2048x1024 RGB Equirectangular)
completely from scratch from declarative color/stroke parameters and WGS84 lat/lon
route topologies on top of the clean coastline base (`assets/textures/earth_coastline_test.png`).

Policy:
Maps containing thin vector paths (such as global fiber-optic and telegraph networks)
must always be regenerated from zero from their source parameters and path definitions
rather than patching or editing a previously baked raster texture.

Layers (composited at 2x supersampling 4096x2048 -> 2048x1024 LANCZOS with +-180 deg wrap):
  0. Base Map: Deep midnight-navy ocean (~#0e2f51) + calm dark slate-gray land (~RGB 116,124,134)
  1. Modern Fiber-Optic Network (82 submarine + 34 terrestrial spline routes):
     - Terrestrial dark backing -> Wrap-blurred slate-teal aura -> Cyan-teal sheath -> Crisp white-teal core
  2. Historic Telegraph & European Optical Semaphore Network (29 trunk + 15 semaphore routes):
     - Wrap-blurred warm gold halo -> Deep sepia-brown outline -> Warm sepia-gold core
  3. Historic Station & Landing Hub Nodes (94 major + 25 minor markers)
"""

from __future__ import annotations

import math
import os
from dataclasses import dataclass
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# ---------------------------------------------------------------------------
# Output & Supersampling Geometry
# ---------------------------------------------------------------------------
W, H = 2048, 1024
SCALE = 2
SW, SH = W * SCALE, H * SCALE  # 4096x2048 supersampled canvas

BASE_COASTLINE_PATH = "assets/textures/earth_coastline_test.png"
OUTPUT_TEXTURE_PATH = "assets/textures/earth_comm_network_v2.png"


# ---------------------------------------------------------------------------
# Declarative Color & Stroke Parameters (exact comm_network v8.3 palette)
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class BasePaletteParams:
    # Coastline blend threshold on (B - R) of earth_coastline_test.png
    ocean_diff_min: float = 18.0
    ocean_diff_span: float = 14.0
    # Deep midnight-navy ocean multiplicative ratios (~#0e2f51 median)
    ocean_rgb_scale: tuple[float, float, float] = (0.5385, 0.6026, 0.6630)
    # Calm dark slate-gray land multiplicative ratios (~RGB 116, 124, 134)
    land_rgb_scale: tuple[float, float, float] = (0.6350, 0.6560, 0.6940)


@dataclass(frozen=True)
class ModernFiberParams:
    step_deg: float = 0.7
    tension: float = 0.5
    sub_glow_color: tuple[int, int, int, int] = (36, 138, 126, 46)
    sub_glow_width: int = 7
    terr_back_color: tuple[int, int, int, int] = (10, 26, 26, 114)
    terr_back_width: int = 5
    terr_glow_color: tuple[int, int, int, int] = (40, 132, 122, 38)
    terr_glow_width: int = 5
    glow_blur_radius: float = 4.0
    glow_blur_pad: int = 18
    sub_cyan_color: tuple[int, int, int, int] = (58, 152, 140, 198)
    sub_cyan_width: int = 3
    terr_cyan_color: tuple[int, int, int, int] = (68, 148, 138, 188)
    terr_cyan_width: int = 3
    sub_white_color: tuple[int, int, int, int] = (158, 192, 188, 68)
    sub_white_width: int = 1
    terr_white_color: tuple[int, int, int, int] = (152, 186, 182, 58)
    terr_white_width: int = 1


@dataclass(frozen=True)
class HistoricTelegraphParams:
    semaphore_step_deg: float = 0.5
    trunk_step_deg: float = 0.6
    tension: float = 0.5
    sem_glow_color: tuple[int, int, int, int] = (240, 185, 95, 65)
    sem_glow_width: int = 8
    sem_outline_color: tuple[int, int, int, int] = (36, 20, 6, 235)
    sem_outline_width: int = 6
    sem_core_color: tuple[int, int, int, int] = (238, 192, 112, 245)
    sem_core_width: int = 3
    trunk_glow_color: tuple[int, int, int, int] = (245, 190, 96, 85)
    trunk_glow_width: int = 13
    trunk_outline_color: tuple[int, int, int, int] = (34, 18, 5, 248)
    trunk_outline_width: int = 9
    trunk_core_color: tuple[int, int, int, int] = (244, 198, 114, 255)
    trunk_core_width: int = 5
    glow_blur_radius: float = 4.0
    glow_blur_pad: int = 16
    minor_node_radius: float = 5.0
    minor_node_fill: tuple[int, int, int, int] = (255, 238, 200, 255)
    minor_node_outline: tuple[int, int, int, int] = (34, 18, 5, 255)
    minor_node_outline_width: int = 2
    major_node_radius: float = 7.5
    major_node_fill: tuple[int, int, int, int] = (255, 244, 214, 255)
    major_node_outline: tuple[int, int, int, int] = (34, 18, 5, 255)
    major_node_outline_width: int = 3


BASE_PALETTE = BasePaletteParams()
MODERN_FIBER = ModernFiberParams()
HISTORIC_TELEGRAPH = HistoricTelegraphParams()


# ---------------------------------------------------------------------------
# Spherical Geometry & Seamless Equirectangular Utilities
# ---------------------------------------------------------------------------

def latlon_to_vec(lat_deg: float, lon_deg: float) -> np.ndarray:
    lat = math.radians(lat_deg)
    lon = math.radians(lon_deg)
    cl = math.cos(lat)
    return np.array([cl * math.cos(lon), cl * math.sin(lon), math.sin(lat)], dtype=np.float64)


def vec_to_latlon(v: np.ndarray) -> tuple[float, float]:
    n = np.linalg.norm(v)
    if n < 1e-12:
        return 0.0, 0.0
    v = v / n
    lat = math.degrees(math.asin(max(-1.0, min(1.0, float(v[2])))))
    lon = math.degrees(math.atan2(float(v[1]), float(v[0])))
    return lat, lon


def latlon_to_px(lat_deg: float, lon_deg: float, w: int = SW, h: int = SH) -> tuple[float, float]:
    x = ((lon_deg + 180.0) / 360.0) * w
    y = ((90.0 - lat_deg) / 180.0) * h
    return x, y


def slerp(v0: np.ndarray, v1: np.ndarray, t: float) -> np.ndarray:
    dot = max(-1.0, min(1.0, float(np.dot(v0, v1))))
    if dot > 0.999995:
        v = v0 * (1.0 - t) + v1 * t
        return v / np.linalg.norm(v)
    omega = math.acos(dot)
    so = math.sin(omega)
    return (math.sin((1.0 - t) * omega) / so) * v0 + (math.sin(t * omega) / so) * v1


def sample_spherical_catmull_rom(
    pts_latlon: list[tuple[float, float]],
    step_deg: float = 0.65,
    tension: float = 0.5,
) -> list[tuple[float, float]]:
    """Centripetal Catmull-Rom spline evaluated in 3D unit-sphere space and re-projected."""
    if len(pts_latlon) < 2:
        return list(pts_latlon)
    vecs = [latlon_to_vec(lat, lon) for lat, lon in pts_latlon]
    if len(vecs) == 2:
        ang = math.degrees(math.acos(max(-1.0, min(1.0, float(np.dot(vecs[0], vecs[1]))))))
        steps = max(4, int(math.ceil(ang / step_deg)))
        return [vec_to_latlon(slerp(vecs[0], vecs[1], i / steps)) for i in range(steps + 1)]

    # Phantom end control points by reflection
    p_start = 2.0 * vecs[0] - vecs[1]
    p_start /= np.linalg.norm(p_start)
    p_end = 2.0 * vecs[-1] - vecs[-2]
    p_end /= np.linalg.norm(p_end)
    ext = [p_start] + vecs + [p_end]

    out: list[tuple[float, float]] = []
    alpha = tension
    for i in range(len(vecs) - 1):
        p0, p1, p2, p3 = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        d01 = max(1e-4, float(np.linalg.norm(p1 - p0))) ** alpha
        d12 = max(1e-4, float(np.linalg.norm(p2 - p1))) ** alpha
        d23 = max(1e-4, float(np.linalg.norm(p3 - p2))) ** alpha

        t0 = 0.0
        t1 = t0 + d01
        t2 = t1 + d12
        t3 = t2 + d23

        ang = math.degrees(math.acos(max(-1.0, min(1.0, float(np.dot(p1, p2))))))
        steps = max(4, int(math.ceil(ang / step_deg)))
        start_k = 0 if i == 0 else 1
        for k in range(start_k, steps + 1):
            t = t1 + (t2 - t1) * (k / steps)
            A1 = ((t1 - t) / (t1 - t0)) * p0 + ((t - t0) / (t1 - t0)) * p1
            A2 = ((t2 - t) / (t2 - t1)) * p1 + ((t - t1) / (t2 - t1)) * p2
            A3 = ((t3 - t) / (t3 - t2)) * p2 + ((t - t2) / (t3 - t2)) * p3
            B1 = ((t2 - t) / (t2 - t0)) * A1 + ((t - t0) / (t2 - t0)) * A2
            B2 = ((t3 - t) / (t3 - t1)) * A2 + ((t - t1) / (t3 - t1)) * A3
            C = ((t2 - t) / (t2 - t1)) * B1 + ((t - t1) / (t2 - t1)) * B2
            out.append(vec_to_latlon(C))
    return out


def split_wrapped_polylines(
    pts_latlon: list[tuple[float, float]], w: int = SW, h: int = SH
) -> list[list[tuple[float, float]]]:
    """Split a lat/lon polyline cleanly across the +-180 deg dateline into pixel polylines."""
    if len(pts_latlon) < 2:
        return []
    segs: list[list[tuple[float, float]]] = []
    cur: list[tuple[float, float]] = [latlon_to_px(*pts_latlon[0], w, h)]
    for i in range(1, len(pts_latlon)):
        lat0, lon0 = pts_latlon[i - 1]
        lat1, lon1 = pts_latlon[i]
        dlon = lon1 - lon0
        if abs(dlon) > 180.0:
            x0, y0 = latlon_to_px(lat0, lon0, w, h)
            x1, y1 = latlon_to_px(lat1, lon1, w, h)
            if dlon > 180.0:
                cur.append((x1 - float(w), y1))
                segs.append(cur)
                cur = [(x0 + float(w), y0), (x1, y1)]
            else:
                cur.append((x1 + float(w), y1))
                segs.append(cur)
                cur = [(x0 - float(w), y0), (x1, y1)]
        else:
            cur.append(latlon_to_px(lat1, lon1, w, h))
    if len(cur) >= 2:
        segs.append(cur)
    return segs


def precompute_polylines(
    routes: list[list[tuple[float, float]]],
    step_deg: float,
    tension: float = 0.5,
) -> list[list[tuple[float, float]]]:
    polys: list[list[tuple[float, float]]] = []
    for route in routes:
        sampled = sample_spherical_catmull_rom(route, step_deg=step_deg, tension=tension)
        for poly in split_wrapped_polylines(sampled, SW, SH):
            if len(poly) >= 2:
                polys.append(poly)
    return polys


def draw_wrapped_circle(
    draw: ImageDraw.ImageDraw,
    lat: float,
    lon: float,
    radius: float,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int] | None = None,
    outline_width: int = 2,
) -> None:
    cx, cy = latlon_to_px(lat, lon, SW, SH)
    for dx in (0.0, -SW, SW):
        x = cx + dx
        if -radius * 2 <= x <= SW + radius * 2:
            bbox = [x - radius, cy - radius, x + radius, cy + radius]
            draw.ellipse(bbox, fill=fill, outline=outline, width=outline_width if outline else 0)


def wrap_blur(img: Image.Image, radius: float, pad: int = 18) -> Image.Image:
    w, h = img.size
    padded = Image.new("RGBA", (w + 2 * pad, h), (0, 0, 0, 0))
    padded.paste(img, (pad, 0))
    padded.paste(img.crop((w - pad, 0, w, h)), (0, 0))
    padded.paste(img.crop((0, 0, pad, h)), (w + pad, 0))
    return padded.filter(ImageFilter.GaussianBlur(radius=radius)).crop((pad, 0, w + pad, h))


def wrap_resize_rgb(img: Image.Image, target_w: int, target_h: int, pad_src: int = 16) -> Image.Image:
    """Resize an equirectangular RGB image with horizontal wrapping across +-180 deg."""
    sw, sh = img.size
    pad_dst = round(pad_src * (target_w / sw))
    padded = Image.new("RGB", (sw + 2 * pad_src, sh))
    padded.paste(img, (pad_src, 0))
    padded.paste(img.crop((sw - pad_src, 0, sw, sh)), (0, 0))
    padded.paste(img.crop((0, 0, pad_src, sh)), (sw + pad_src, 0))
    resized = padded.resize((target_w + 2 * pad_dst, target_h), Image.Resampling.LANCZOS)
    return resized.crop((pad_dst, 0, target_w + pad_dst, target_h))


# ---------------------------------------------------------------------------
# Global Geographic Waypoint & Route Topology (WGS84 lat, lon)
# ---------------------------------------------------------------------------

CITIES: dict[str, tuple[float, float]] = {
    # Europe
    "london": (51.51, -0.13),
    "porthcurno": (50.05, -5.65),
    "valentia": (51.90, -10.30),
    "dover": (51.13, 1.31),
    "deal": (51.22, 1.40),
    "portsmouth": (50.80, -1.09),
    "plymouth": (50.37, -4.14),
    "paris": (48.85, 2.35),
    "brest": (48.39, -4.49),
    "calais": (50.95, 1.86),
    "lille": (50.63, 3.06),
    "brussels": (50.85, 4.35),
    "amsterdam": (52.37, 4.90),
    "strasbourg": (48.57, 7.75),
    "mainz": (50.00, 8.27),
    "lyon": (45.76, 4.83),
    "marseille": (43.30, 5.37),
    "bordeaux": (44.84, -0.58),
    "bayonne": (43.49, -1.47),
    "madrid": (40.42, -3.70),
    "cadiz": (36.53, -6.29),
    "lisbon": (38.72, -9.14),
    "gibraltar": (36.14, -5.35),
    "turin": (45.07, 7.69),
    "milan": (45.46, 9.19),
    "venice": (45.44, 12.32),
    "palermo": (38.12, 13.36),
    "malta": (35.90, 14.51),
    "berlin": (52.52, 13.40),
    "potsdam": (52.40, 13.06),
    "magdeburg": (52.13, 11.63),
    "cologne": (50.94, 6.96),
    "koblenz": (50.36, 7.59),
    "frankfurt": (50.11, 8.68),
    "copenhagen": (55.68, 12.57),
    "stockholm": (59.33, 18.07),
    "gavle": (60.67, 17.14),
    "karlskrona": (56.16, 15.59),
    "gothenburg": (57.71, 11.97),
    "warsaw": (52.23, 21.01),
    "vilnius": (54.69, 25.28),
    "stpetersburg": (59.93, 30.31),
    "kronstadt": (59.99, 29.77),
    "moscow": (55.75, 37.62),
    "odessa": (46.48, 30.72),
    "istanbul": (41.01, 28.98),
    "tbilisi": (41.72, 44.79),
    "azores": (38.53, -28.63),
    "iceland": (64.15, -21.94),
    "bergen": (60.39, 5.32),
    # Middle East & Eurasia
    "alexandria": (31.20, 29.92),
    "cairo": (30.04, 31.24),
    "suez": (29.97, 32.55),
    "jeddah": (21.49, 39.19),
    "djibouti": (11.59, 43.15),
    "aden": (12.78, 45.02),
    "tehran": (35.69, 51.39),
    "bushire": (28.97, 50.84),
    "fujairah": (25.13, 56.33),
    "muscat": (23.59, 58.38),
    "kazan": (55.79, 49.12),
    "yekaterinburg": (56.84, 60.60),
    "omsk": (54.99, 73.37),
    "astana": (51.17, 71.45),
    "almaty": (43.24, 76.89),
    "urumqi": (43.83, 87.62),
    "lanzhou": (36.06, 103.83),
    "xian": (34.34, 108.94),
    "irkutsk": (52.29, 104.30),
    "khabarovsk": (48.48, 135.07),
    "vladivostok": (43.12, 131.89),
    # South & Southeast Asia
    "karachi": (24.86, 67.00),
    "delhi": (28.61, 77.21),
    "mumbai": (19.07, 72.87),
    "chennai": (13.08, 80.27),
    "colombo": (6.93, 79.86),
    "calcutta": (22.57, 88.36),
    "penang": (5.41, 100.33),
    "bangkok": (13.76, 100.50),
    "singapore": (1.35, 103.82),
    "saigon": (10.78, 106.70),
    "jakarta": (-6.21, 106.85),
    "manila": (14.60, 120.98),
    # East Asia
    "hongkong": (22.30, 114.17),
    "fuzhou": (26.07, 119.30),
    "taipei": (25.17, 121.44),
    "naha": (26.21, 127.68),
    "shanghai": (31.23, 121.47),
    "beijing": (39.90, 116.40),
    "seoul": (37.57, 126.98),
    "busan": (35.18, 129.08),
    "nagasaki": (32.75, 129.87),
    "tokyo": (35.68, 139.69),
    "chikura": (34.97, 139.95),
    "ogasawara": (27.09, 142.19),
    "guam": (13.44, 144.79),
    # Africa & Indian Ocean
    "capeverde": (16.89, -24.99),
    "dakar": (14.72, -17.47),
    "freetown": (8.48, -13.23),
    "abidjan": (5.36, -4.01),
    "lagos": (6.45, 3.39),
    "yaounde": (3.87, 11.52),
    "bangui": (4.39, 18.56),
    "kigali": (-1.94, 30.06),
    "kampala": (0.35, 32.58),
    "nairobi": (-1.29, 36.82),
    "addis": (9.03, 38.74),
    "khartoum": (15.50, 32.56),
    "luanda": (-8.84, 13.23),
    "ascension": (-7.94, -14.36),
    "sthelena": (-15.96, -5.70),
    "capetown": (-33.92, 18.42),
    "johannesburg": (-26.20, 28.05),
    "durban": (-29.86, 31.02),
    "mozambique": (-15.03, 40.73),
    "zanzibar": (-6.17, 39.19),
    "mombasa": (-4.04, 39.67),
    "seychelles": (-4.62, 55.45),
    "mauritius": (-20.16, 57.50),
    "cocos": (-12.19, 96.83),
    # Oceania & Pacific
    "darwin": (-12.46, 130.84),
    "alicesprings": (-23.70, 133.88),
    "perth": (-31.95, 115.86),
    "adelaide": (-34.93, 138.60),
    "melbourne": (-37.81, 144.96),
    "sydney": (-33.87, 151.21),
    "brisbane": (-27.97, 153.41),
    "norfolk": (-29.04, 167.95),
    "auckland": (-36.85, 174.76),
    "fiji": (-18.14, 178.44),
    "fanning": (3.86, -159.36),
    "honolulu": (21.31, -157.86),
    "midway": (28.21, -177.38),
    # Americas
    "heartscontent": (47.87, -53.37),
    "halifax": (44.65, -63.57),
    "montreal": (45.50, -73.57),
    "toronto": (43.65, -79.38),
    "winnipeg": (49.90, -97.14),
    "calgary": (51.05, -114.07),
    "vancouver": (49.28, -123.12),
    "seattle": (47.61, -122.33),
    "newyork": (40.71, -74.01),
    "virginia": (36.85, -75.98),
    "chicago": (41.88, -87.63),
    "omaha": (41.26, -95.93),
    "denver": (39.74, -104.99),
    "saltlake": (40.76, -111.89),
    "sanfrancisco": (37.77, -122.42),
    "losangeles": (34.05, -118.24),
    "phoenix": (33.45, -112.07),
    "dallas": (32.78, -96.80),
    "houston": (29.76, -95.37),
    "atlanta": (33.75, -84.39),
    "neworleans": (29.95, -90.07),
    "miami": (25.76, -80.19),
    "keywest": (24.56, -81.78),
    "havana": (23.11, -82.37),
    "kingston": (17.97, -76.79),
    "puertorico": (18.47, -66.11),
    "trinidad": (10.66, -61.51),
    "veracruz": (19.17, -96.13),
    "mexicocity": (19.43, -99.13),
    "acapulco": (16.85, -99.82),
    "panama": (8.98, -79.52),
    "bogota": (4.71, -74.07),
    "guayaquil": (-2.19, -79.89),
    "lima": (-12.05, -77.15),
    "iquique": (-20.21, -70.15),
    "valparaiso": (-33.05, -71.62),
    "mendoza": (-32.89, -68.83),
    "buenosaires": (-34.60, -58.38),
    "montevideo": (-34.90, -56.16),
    "rio": (-22.91, -43.17),
    "saopaulo": (-23.55, -46.63),
    "brasilia": (-15.79, -47.88),
    "recife": (-8.05, -34.88),
    "fortaleza": (-3.72, -38.52),
    "belem": (-1.46, -48.50),
    "manaus": (-3.12, -60.02),
    "anchorage": (61.22, -149.90),
}

C = CITIES

# 1. Modern Submarine Fiber-Optic Routes (82 routes)
MODERN_SUBMARINE_ROUTES: list[list[tuple[float, float]]] = [
    # Transatlantic bundle
    [C["newyork"], (43.5, -55.0), (48.0, -30.0), (50.8, -10.0), C["porthcurno"]],
    [C["newyork"], (41.5, -55.0), (45.8, -30.0), (48.5, -10.5), C["brest"]],
    [C["virginia"], (38.8, -55.0), (42.5, -30.0), (43.8, -12.0), (43.4, -3.0)],
    [C["newyork"], (39.5, -52.0), C["azores"], C["lisbon"]],
    [C["halifax"], (48.5, -48.0), (52.5, -24.0), (53.2, -9.5), C["london"]],
    # Far North Atlantic
    [C["halifax"], (54.0, -50.0), (61.0, -44.0), C["iceland"], (61.5, -8.0), (58.8, -2.5), C["bergen"]],
    [C["iceland"], (61.0, -11.0), (56.0, -4.5), C["london"]],
    [C["london"], (56.0, 2.0), C["bergen"], (65.0, 10.5), (69.5, 18.0)],
    [C["london"], (54.5, 4.5), C["copenhagen"]],
    [C["london"], (52.0, 2.5), C["amsterdam"]],
    [C["amsterdam"], (55.5, 7.0), C["bergen"]],
    [C["copenhagen"], (57.5, 16.5), C["stockholm"], (60.0, 24.5), C["stpetersburg"]],
    # Europe -> Mediterranean -> Red Sea -> Arabian Sea -> Indian Ocean -> SE Asia
    [C["porthcurno"], (46.5, -9.5), (42.0, -10.5), C["lisbon"], (36.2, -8.5), C["gibraltar"]],
    [C["gibraltar"], (37.0, 2.0), (37.8, 10.0), C["malta"], (34.2, 22.0), C["alexandria"]],
    [C["marseille"], (41.0, 8.5), C["palermo"], (36.5, 16.5), (33.5, 24.5), C["alexandria"]],
    [C["marseille"], (42.0, 6.5), (39.5, 11.5), (35.5, 19.0), (32.8, 27.0), C["alexandria"]],
    [C["marseille"], (40.5, 2.5), (36.5, -1.5), C["gibraltar"]],
    [C["palermo"], (37.5, 21.0), (39.0, 25.5), C["istanbul"]],
    [C["suez"], (25.5, 35.8), C["jeddah"], (16.5, 41.2), C["djibouti"], C["aden"]],
    [C["suez"], (24.5, 36.4), (19.0, 39.8), C["djibouti"], C["aden"]],
    [C["aden"], (15.5, 54.0), (22.0, 60.0), C["muscat"], C["fujairah"]],
    [C["fujairah"], (22.5, 64.5), C["karachi"], (21.5, 69.0), C["mumbai"]],
    [C["aden"], (14.5, 57.0), (17.0, 66.0), C["mumbai"]],
    [C["aden"], (12.0, 56.0), (8.5, 69.0), C["colombo"], (6.0, 88.0), C["penang"], C["singapore"]],
    [C["mumbai"], (13.0, 74.0), C["colombo"], (10.5, 81.5), C["chennai"]],
    [C["chennai"], (11.5, 88.0), (7.5, 96.5), C["penang"], C["singapore"]],
    [C["calcutta"], (18.0, 89.5), (12.0, 94.0), C["penang"], C["singapore"]],
    # 2Africa & West/East Africa Submarine
    [C["lisbon"], (32.0, -15.0), (23.0, -18.5), C["dakar"], (10.0, -16.5), C["freetown"], (3.8, -8.5), C["abidjan"], (4.8, 1.0), C["lagos"]],
    [C["lagos"], (2.5, 8.0), (-4.0, 10.5), C["luanda"], (-18.0, 10.5), (-28.0, 14.0), C["capetown"]],
    [C["lisbon"], (28.0, -17.5), C["capeverde"], (6.0, -17.0), (-6.0, 4.0), C["luanda"], (-22.0, 11.5), C["capetown"]],
    [C["aden"], (11.8, 51.5), (4.5, 49.5), C["mombasa"], C["zanzibar"], (-14.5, 42.0), (-23.5, 36.5), C["durban"], (-34.8, 25.0), C["capetown"]],
    [C["djibouti"], (11.0, 50.5), (2.0, 47.0), C["mombasa"], (-11.0, 42.5), (-21.0, 38.0), C["durban"]],
    # Indian Ocean Crossings
    [C["capetown"], (-34.5, 28.0), C["durban"], (-26.5, 46.0), C["mauritius"], (-8.0, 65.0), C["mumbai"]],
    [C["mauritius"], (-12.5, 76.0), (-4.5, 92.0), C["singapore"]],
    [C["mumbai"], (6.0, 77.0), (-8.0, 88.0), (-22.0, 102.0), C["perth"]],
    [C["singapore"], (-4.0, 103.0), (-11.0, 104.5), (-22.0, 110.0), C["perth"]],
    [C["jakarta"], (-10.5, 108.5), (-21.5, 112.5), C["perth"]],
    [C["singapore"], (-2.5, 106.5), C["jakarta"]],
    # East Asia & SE Asia Dense Mesh
    [C["singapore"], (5.0, 106.0), C["saigon"], (16.5, 111.5), C["hongkong"]],
    [C["singapore"], (6.5, 109.5), (14.5, 114.0), C["hongkong"]],
    [C["singapore"], (5.5, 111.5), (11.0, 117.0), C["manila"]],
    [C["hongkong"], (18.5, 117.5), C["manila"]],
    [C["hongkong"], (23.0, 118.5), C["taipei"], (29.0, 124.0), C["shanghai"]],
    [C["hongkong"], (21.5, 120.5), (25.5, 125.5), C["naha"], (31.5, 134.5), C["chikura"]],
    [C["taipei"], (27.5, 126.5), C["busan"]],
    [C["shanghai"], (33.5, 126.0), C["busan"], (34.5, 133.5), C["chikura"]],
    [C["shanghai"], (32.5, 132.0), C["chikura"]],
    [C["taipei"], (21.5, 128.0), (17.5, 137.0), C["guam"]],
    [C["hongkong"], (19.0, 123.0), (16.0, 134.0), C["guam"]],
    [C["manila"], (14.0, 132.0), C["guam"]],
    [C["chikura"], (27.5, 141.5), (20.5, 143.5), C["guam"]],
    [C["chikura"], (39.5, 143.0), (43.5, 144.0)],
    # Trans-Pacific Bundle
    [C["chikura"], (42.5, 158.0), (47.5, -175.0), (49.5, -145.0), C["vancouver"]],
    [C["chikura"], (40.0, 160.0), (44.0, -172.0), (46.0, -142.0), C["seattle"]],
    [C["chikura"], (37.5, 162.0), (40.5, -170.0), (40.5, -142.0), C["sanfrancisco"]],
    [C["chikura"], (33.5, 164.0), (32.5, -172.0), (34.0, -142.0), C["losangeles"]],
    [C["vancouver"], (55.5, -137.0), C["anchorage"]],
    [C["guam"], (18.5, 165.0), (20.5, -174.0), C["honolulu"]],
    [C["honolulu"], (27.5, -143.0), (33.0, -130.0), C["sanfrancisco"]],
    [C["honolulu"], (26.0, -142.0), (30.5, -129.0), C["losangeles"]],
    [C["honolulu"], (31.5, -144.0), (40.0, -132.0), C["seattle"]],
    # Australia & South Pacific
    [C["guam"], (2.0, 149.5), (-13.0, 154.5), (-25.0, 155.5), C["sydney"]],
    [C["perth"], (-36.0, 122.0), (-37.0, 134.0), C["adelaide"], (-39.0, 143.5), C["melbourne"], (-37.5, 150.5), C["sydney"]],
    [C["sydney"], (-36.5, 163.0), C["auckland"]],
    [C["sydney"], (-28.0, 164.0), C["fiji"]],
    [C["auckland"], (-28.0, 177.5), C["fiji"]],
    [C["fiji"], (-4.0, -174.0), (9.5, -165.5), C["honolulu"]],
    [C["fiji"], (-2.0, -172.0), (11.5, -163.5), C["honolulu"]],
    # Americas Submarine
    [C["newyork"], (34.0, -72.0), C["miami"]],
    [C["newyork"], (33.0, -68.0), (25.0, -65.5), C["puertorico"]],
    [C["miami"], (24.0, -74.0), C["puertorico"], (14.5, -62.0), C["trinidad"], (5.5, -50.0), C["fortaleza"]],
    [C["miami"], (22.5, -84.0), (17.0, -83.5), C["panama"]],
    [C["neworleans"], (25.0, -90.0), (22.5, -86.0), C["miami"]],
    [C["fortaleza"], (-11.0, -34.0), (-18.5, -37.5), C["rio"], (-29.0, -47.5), C["buenosaires"]],
    [C["losangeles"], (26.0, -115.5), (19.5, -106.5), C["acapulco"], (12.0, -90.0), C["panama"]],
    [C["losangeles"], (20.0, -114.0), (5.0, -96.0), C["lima"]],
    [C["panama"], (4.0, -81.0), C["guayaquil"], (-7.5, -81.5), C["lima"], (-22.0, -73.0), C["valparaiso"]],
    [C["lima"], (-20.0, -74.5), C["valparaiso"]],
    # South Atlantic Crossings
    [C["fortaleza"], (10.0, -28.0), (26.0, -19.0), C["lisbon"]],
    [C["fortaleza"], (-5.5, -18.0), (-7.5, 0.0), C["luanda"]],
    [C["fortaleza"], (0.0, -20.0), (3.5, -5.0), C["lagos"]],
    [C["rio"], (-27.0, -20.0), (-31.5, 0.0), C["capetown"]],
]

# 2. Modern Terrestrial Fiber Backbones (34 routes)
MODERN_TERRESTRIAL_ROUTES: list[list[tuple[float, float]]] = [
    # North America
    [C["vancouver"], C["seattle"], C["sanfrancisco"], C["losangeles"], C["phoenix"], C["dallas"], C["atlanta"], C["newyork"]],
    [C["seattle"], C["saltlake"], C["denver"], C["chicago"], C["newyork"]],
    [C["vancouver"], C["calgary"], C["winnipeg"], C["toronto"], C["montreal"], C["halifax"]],
    [C["chicago"], C["dallas"], C["houston"], (25.69, -100.32), C["mexicocity"], C["acapulco"]],
    [C["phoenix"], (25.69, -100.32)],
    [C["atlanta"], C["miami"]],
    [C["toronto"], C["newyork"]],
    # South America
    [C["panama"], C["bogota"], C["lima"]],
    [C["lima"], (-11.0, -70.0), C["manaus"], C["belem"], C["fortaleza"]],
    [C["bogota"], C["manaus"]],
    [C["fortaleza"], C["brasilia"], C["saopaulo"], C["rio"]],
    [C["manaus"], (-12.5, -55.5), C["brasilia"]],
    [C["saopaulo"], (-28.5, -52.5), C["buenosaires"], C["mendoza"], C["valparaiso"]],
    # Europe
    [C["london"], C["paris"], C["frankfurt"], C["berlin"], C["warsaw"], C["moscow"]],
    [C["paris"], C["marseille"]],
    [C["lisbon"], C["madrid"], C["marseille"], C["milan"], (48.21, 16.37), C["istanbul"]],
    [C["frankfurt"], C["milan"]],
    [C["frankfurt"], (48.21, 16.37), C["warsaw"]],
    [C["istanbul"], C["tbilisi"], C["tehran"], C["fujairah"]],
    [C["moscow"], C["stpetersburg"]],
    # Africa
    [C["lagos"], C["yaounde"], C["bangui"], C["kigali"], C["kampala"], C["nairobi"]],
    [C["cairo"], C["khartoum"], C["addis"], C["nairobi"], (-15.4, 28.3), C["johannesburg"], C["capetown"]],
    [C["johannesburg"], C["durban"]],
    [C["nairobi"], C["mombasa"]],
    # Eurasia
    [C["moscow"], C["kazan"], C["yekaterinburg"], C["astana"], C["almaty"], C["urumqi"], C["lanzhou"], C["xian"], C["beijing"]],
    [C["yekaterinburg"], C["omsk"], (55.01, 82.93), C["irkutsk"], C["beijing"]],
    # China & South/SE Asia interior
    [C["beijing"], C["shanghai"], C["hongkong"]],
    [C["xian"], (30.57, 104.07), C["hongkong"]],
    [C["xian"], C["shanghai"]],
    [C["hongkong"], (22.0, 105.0), C["bangkok"], C["singapore"]],
    [C["calcutta"], (23.0, 96.0), C["bangkok"]],
    [C["mumbai"], C["delhi"], C["calcutta"]],
    [C["mumbai"], C["chennai"]],
    [C["tehran"], (31.0, 61.0), C["karachi"]],
]

# 3. Historic International Telegraph Network (29 trunk routes)
HISTORIC_TRUNK_ROUTES: list[list[tuple[float, float]]] = [
    [C["london"], C["valentia"], (51.5, -24.0), (50.2, -39.0), C["heartscontent"], C["halifax"], C["newyork"]],
    [C["lisbon"], C["azores"], (39.5, -52.0), C["newyork"]],
    [C["london"], C["porthcurno"], (45.0, -10.0), C["lisbon"], (36.4, -8.0), C["gibraltar"], (37.2, 4.5), C["malta"], (33.6, 22.5), C["alexandria"], C["suez"], (22.0, 38.0), C["aden"], (15.5, 58.5), C["mumbai"]],
    [C["london"], (52.4, 5.0), C["berlin"], C["warsaw"], C["odessa"], (44.0, 38.0), C["tbilisi"], C["tehran"], C["bushire"], (26.5, 56.5), C["karachi"], C["delhi"], C["calcutta"]],
    [C["mumbai"], C["calcutta"]],
    [C["mumbai"], C["chennai"], (8.5, 92.5), C["penang"], C["singapore"]],
    [C["london"], (54.5, 5.5), C["copenhagen"], (57.8, 21.0), C["stpetersburg"], C["moscow"], C["omsk"], C["irkutsk"], C["khabarovsk"], C["vladivostok"], (38.0, 131.0), C["nagasaki"], C["shanghai"]],
    [C["singapore"], (5.5, 105.0), C["saigon"], (16.5, 111.5), C["hongkong"], C["fuzhou"], C["shanghai"]],
    [C["hongkong"], (27.0, 119.8), C["shanghai"]],
    [C["hongkong"], (18.2, 117.2), C["manila"], (13.6, 133.0), C["guam"]],
    [C["nagasaki"], C["busan"], C["seoul"], (39.3, 122.0), C["beijing"], (35.5, 119.0), C["shanghai"]],
    [C["nagasaki"], C["naha"], C["taipei"], C["fuzhou"]],
    [C["nagasaki"], (34.2, 134.8), C["tokyo"], C["ogasawara"], C["guam"]],
    [C["singapore"], (-2.0, 105.5), C["jakarta"], (-8.8, 119.5), C["darwin"], C["alicesprings"], C["adelaide"], C["sydney"]],
    [C["durban"], (-25.5, 44.5), C["mauritius"], (-15.5, 78.0), C["cocos"], (-21.0, 106.5), C["perth"], (-34.5, 127.0), C["adelaide"]],
    [C["aden"], (11.5, 51.0), (2.5, 47.0), C["zanzibar"], (-10.8, 41.5), C["mozambique"], (-22.5, 37.5), C["durban"], (-34.5, 25.0), C["capetown"]],
    [C["zanzibar"], (-4.5, 47.5), C["seychelles"], (-12.5, 57.5), C["mauritius"]],
    [C["lisbon"], (28.0, -18.5), C["capeverde"], (4.0, -21.0), C["ascension"], C["sthelena"], (-25.5, 5.5), C["capetown"]],
    [C["capeverde"], C["dakar"], C["freetown"], (3.5, -5.0), C["lagos"], (0.0, 8.5), C["luanda"], (-21.5, 12.0), C["capetown"]],
    [C["newyork"], C["omaha"], C["saltlake"], C["sanfrancisco"]],
    [C["halifax"], C["montreal"], C["winnipeg"], C["vancouver"]],
    [C["capeverde"], (4.5, -29.5), C["recife"], (-15.5, -37.5), C["rio"], (-29.5, -49.5), C["montevideo"], C["buenosaires"]],
    [C["buenosaires"], C["mendoza"], C["valparaiso"]],
    [C["valparaiso"], (-26.5, -72.0), C["iquique"], C["lima"], (-6.5, -82.0), C["guayaquil"], (3.5, -81.0), C["panama"], (12.5, -90.5), C["acapulco"], C["veracruz"], (24.5, -95.0), C["neworleans"], C["newyork"]],
    [C["newyork"], (32.5, -78.0), C["keywest"], C["havana"], C["kingston"], C["panama"]],
    [C["kingston"], C["puertorico"], (14.5, -62.5), C["trinidad"], (5.5, -52.0), C["belem"], (-3.5, -40.5), C["recife"]],
    [C["vancouver"], C["fanning"], C["fiji"], C["norfolk"]],
    [C["norfolk"], C["auckland"]],
    [C["norfolk"], C["brisbane"]],
    [C["brisbane"], C["sydney"]],
    [C["sanfrancisco"], (29.5, -141.0), C["honolulu"], C["midway"], (22.5, 162.5), C["guam"]],
]

# 4. European Optical Semaphore Networks & Dover Strait Cable (15 routes)
OPTICAL_SEMAPHORE_ROUTES: list[list[tuple[float, float]]] = [
    [C["paris"], C["brest"]],
    [C["paris"], C["lille"], C["brussels"], C["amsterdam"]],
    [C["paris"], C["strasbourg"], C["mainz"]],
    [C["paris"], C["lyon"], C["marseille"]],
    [C["lyon"], C["turin"], C["milan"], C["venice"]],
    [C["paris"], C["bordeaux"], C["bayonne"], C["madrid"], C["cadiz"]],
    [C["lille"], C["calais"], C["dover"], C["london"]],
    [C["london"], C["portsmouth"], C["plymouth"]],
    [C["london"], C["deal"]],
    [C["berlin"], C["potsdam"], C["magdeburg"], C["cologne"], C["koblenz"]],
    [C["stockholm"], C["gavle"]],
    [C["stockholm"], C["karlskrona"]],
    [C["stockholm"], C["gothenburg"]],
    [C["stpetersburg"], C["kronstadt"]],
    [C["stpetersburg"], C["vilnius"], C["warsaw"]],
]

MAJOR_HUB_NODES: list[str] = [
    "london", "valentia", "porthcurno", "paris", "lisbon", "gibraltar", "malta",
    "berlin", "copenhagen", "warsaw", "stpetersburg", "moscow", "odessa", "tbilisi",
    "alexandria", "suez", "aden", "tehran", "karachi", "mumbai", "chennai", "calcutta",
    "omsk", "irkutsk", "vladivostok", "singapore", "saigon", "jakarta", "hongkong",
    "fuzhou", "taipei", "naha", "shanghai", "beijing", "seoul", "busan", "nagasaki",
    "tokyo", "ogasawara", "guam", "manila",
    "azores", "capeverde", "dakar", "freetown", "lagos", "luanda", "ascension", "sthelena",
    "capetown", "durban", "mozambique", "zanzibar", "seychelles", "mauritius", "cocos",
    "darwin", "alicesprings", "perth", "adelaide", "sydney", "brisbane", "norfolk", "auckland",
    "fiji", "fanning", "honolulu", "midway",
    "heartscontent", "halifax", "montreal", "winnipeg", "vancouver",
    "newyork", "omaha", "saltlake", "sanfrancisco", "neworleans", "keywest", "havana",
    "kingston", "puertorico", "trinidad", "veracruz", "acapulco", "panama",
    "guayaquil", "lima", "iquique", "valparaiso", "mendoza", "buenosaires", "rio",
    "recife", "belem",
]

MINOR_SEMAPHORE_NODES: list[str] = [
    "brest", "lille", "brussels", "amsterdam", "strasbourg", "mainz",
    "lyon", "marseille", "bordeaux", "madrid", "cadiz", "milan", "venice",
    "calais", "dover", "portsmouth", "plymouth", "cologne", "koblenz",
    "stockholm", "gavle", "karlskrona", "gothenburg", "vilnius", "kronstadt",
]


# ---------------------------------------------------------------------------
# Layer Builders
# ---------------------------------------------------------------------------

def build_base_map(base_path: str, palette: BasePaletteParams = BASE_PALETTE) -> Image.Image:
    """Recolor clean WGS84 coastline base into deep midnight-navy sea & dark slate-gray land."""
    base = np.array(Image.open(base_path).convert("RGB"), dtype=np.float32)
    r, g, b = base[:, :, 0], base[:, :, 1], base[:, :, 2]

    diff = b - r
    ocean_w = np.clip((diff - palette.ocean_diff_min) / palette.ocean_diff_span, 0.0, 1.0)
    land_w = 1.0 - ocean_w

    o_r = np.clip(r * palette.ocean_rgb_scale[0], 0, 255)
    o_g = np.clip(g * palette.ocean_rgb_scale[1], 0, 255)
    o_b = np.clip(b * palette.ocean_rgb_scale[2], 0, 255)

    l_r = np.clip(r * palette.land_rgb_scale[0], 0, 255)
    l_g = np.clip(g * palette.land_rgb_scale[1], 0, 255)
    l_b = np.clip(b * palette.land_rgb_scale[2], 0, 255)

    out = np.stack(
        [
            o_r * ocean_w + l_r * land_w,
            o_g * ocean_w + l_g * land_w,
            o_b * ocean_w + l_b * land_w,
        ],
        axis=-1,
    ).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


def build_modern_fiber_layers(params: ModernFiberParams = MODERN_FIBER) -> tuple[Image.Image, Image.Image, Image.Image, Image.Image]:
    """Render modern submarine + terrestrial fiber-optic splines at 2x supersampling."""
    sub_polys = precompute_polylines(MODERN_SUBMARINE_ROUTES, step_deg=params.step_deg, tension=params.tension)
    terr_polys = precompute_polylines(MODERN_TERRESTRIAL_ROUTES, step_deg=params.step_deg, tension=params.tension)

    terr_back = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    cyan_glow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    cyan_sheath = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    white_core = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))

    tb_draw = ImageDraw.Draw(terr_back)
    g_draw = ImageDraw.Draw(cyan_glow)
    c_draw = ImageDraw.Draw(cyan_sheath)
    w_draw = ImageDraw.Draw(white_core)

    for poly in sub_polys:
        g_draw.line(poly, fill=params.sub_glow_color, width=params.sub_glow_width, joint="curve")
        c_draw.line(poly, fill=params.sub_cyan_color, width=params.sub_cyan_width, joint="curve")
        w_draw.line(poly, fill=params.sub_white_color, width=params.sub_white_width, joint="curve")

    for poly in terr_polys:
        tb_draw.line(poly, fill=params.terr_back_color, width=params.terr_back_width, joint="curve")
        g_draw.line(poly, fill=params.terr_glow_color, width=params.terr_glow_width, joint="curve")
        c_draw.line(poly, fill=params.terr_cyan_color, width=params.terr_cyan_width, joint="curve")
        w_draw.line(poly, fill=params.terr_white_color, width=params.terr_white_width, joint="curve")

    blurred_glow = wrap_blur(cyan_glow, radius=params.glow_blur_radius, pad=params.glow_blur_pad)
    return terr_back, blurred_glow, cyan_sheath, white_core


def build_historic_and_nodes_overlay(params: HistoricTelegraphParams = HISTORIC_TELEGRAPH) -> Image.Image:
    """Render historic telegraph trunks, European optical semaphores, and station hub nodes."""
    sem_polys = precompute_polylines(OPTICAL_SEMAPHORE_ROUTES, step_deg=params.semaphore_step_deg, tension=params.tension)
    trunk_polys = precompute_polylines(HISTORIC_TRUNK_ROUTES, step_deg=params.trunk_step_deg, tension=params.tension)

    hist_glow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hist_outline = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hist_core = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hg_draw = ImageDraw.Draw(hist_glow)
    ho_draw = ImageDraw.Draw(hist_outline)
    hc_draw = ImageDraw.Draw(hist_core)

    for poly in sem_polys:
        hg_draw.line(poly, fill=params.sem_glow_color, width=params.sem_glow_width, joint="curve")
        ho_draw.line(poly, fill=params.sem_outline_color, width=params.sem_outline_width, joint="curve")
        hc_draw.line(poly, fill=params.sem_core_color, width=params.sem_core_width, joint="curve")

    for poly in trunk_polys:
        hg_draw.line(poly, fill=params.trunk_glow_color, width=params.trunk_glow_width, joint="curve")
        ho_draw.line(poly, fill=params.trunk_outline_color, width=params.trunk_outline_width, joint="curve")
        hc_draw.line(poly, fill=params.trunk_core_color, width=params.trunk_core_width, joint="curve")

    blurred_h = wrap_blur(hist_glow, radius=params.glow_blur_radius, pad=params.glow_blur_pad)

    overlay = Image.alpha_composite(blurred_h, hist_outline)
    overlay = Image.alpha_composite(overlay, hist_core)

    nodes_layer = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    n_draw = ImageDraw.Draw(nodes_layer)
    for key in MINOR_SEMAPHORE_NODES:
        lat, lon = C[key]
        draw_wrapped_circle(
            n_draw,
            lat,
            lon,
            radius=params.minor_node_radius,
            fill=params.minor_node_fill,
            outline=params.minor_node_outline,
            outline_width=params.minor_node_outline_width,
        )
    for key in MAJOR_HUB_NODES:
        lat, lon = C[key]
        draw_wrapped_circle(
            n_draw,
            lat,
            lon,
            radius=params.major_node_radius,
            fill=params.major_node_fill,
            outline=params.major_node_outline,
            outline_width=params.major_node_outline_width,
        )

    return Image.alpha_composite(overlay, nodes_layer)


def generate_comm_network_v2(
    base_path: str = BASE_COASTLINE_PATH,
    out_path: str = OUTPUT_TEXTURE_PATH,
) -> None:
    print(f"[comm_network_v2] Generating from scratch using {base_path}...")
    base_2k = build_base_map(base_path)
    base_4k = wrap_resize_rgb(base_2k, SW, SH, pad_src=8).convert("RGBA")

    print(
        f"[comm_network_v2] Rendering modern fiber network "
        f"({len(MODERN_SUBMARINE_ROUTES)} submarine + {len(MODERN_TERRESTRIAL_ROUTES)} terrestrial)..."
    )
    terr_back, blurred_glow, cyan_sheath, white_core = build_modern_fiber_layers()

    print(
        f"[comm_network_v2] Rendering historic telegraph & semaphore network "
        f"({len(HISTORIC_TRUNK_ROUTES)} trunk + {len(OPTICAL_SEMAPHORE_ROUTES)} semaphore, "
        f"{len(MAJOR_HUB_NODES)} major + {len(MINOR_SEMAPHORE_NODES)} minor nodes)..."
    )
    historic_overlay = build_historic_and_nodes_overlay()

    canvas = Image.alpha_composite(base_4k, terr_back)
    canvas = Image.alpha_composite(canvas, blurred_glow)
    canvas = Image.alpha_composite(canvas, cyan_sheath)
    canvas = Image.alpha_composite(canvas, white_core)
    canvas = Image.alpha_composite(canvas, historic_overlay)

    final_rgb = wrap_resize_rgb(canvas.convert("RGB"), W, H, pad_src=16)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    final_rgb.save(out_path, format="PNG", optimize=True)
    print(f"[comm_network_v2] Saved {out_path} ({W}x{H})")


if __name__ == "__main__":
    generate_comm_network_v2()
