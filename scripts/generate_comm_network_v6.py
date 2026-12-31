#!/usr/bin/env python3
"""
Generate Earth Comm Network v6.1 (assets/textures/earth_comm_network_v6_1.png).

Design:
- Base map: assets/textures/earth_coastline_test.png (WGS84 Equirectangular 2048x1024)
- Ocean color: v5.3 Midnight Navy (~#081f39 median, preserving shallow shelf & graticules)
- Land color: Calm darkened slate-gray (~RGB 118, 126, 136; ~35% darker than v5.3 light gray)
  so both greenish-cyan fiber lines and sepia/gold historic telegraph lines stand out clearly
  while preserving clear continent & island silhouettes.
- Route data: Faithfully restored v3 geographic route topology (modern fiber optic network +
  historic international telegraph & 5 European optical semaphore networks + hub nodes),
  rendered fresh from WGS84 lat/lon waypoints using smooth spherical Catmull-Rom splines
  at 2x supersampling (4096x2048 -> 2048x1024 LANCZOS) with seamless +-180 deg wrapping.
"""

import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 2048, 1024
SW, SH = W * 2, H * 2  # 2x supersampling


# ---------------------------------------------------------------------------
# Spherical geometry & smooth spline utilities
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
    """Split a lat/lon polyline cleanly across the +-180 deg dateline into pixel polylines.

    Extends one unwrapped point beyond x=0 and x=w on each crossing so stroke widths and
    outlines continue at the exact diagonal angle without butt-cap clipping at the seam.
    """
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
                # wrapped from near -180 (left edge) to near +180 (right edge)
                cur.append((x1 - float(w), y1))
                segs.append(cur)
                cur = [(x0 + float(w), y0), (x1, y1)]
            else:
                # wrapped from near +180 (right edge) to near -180 (left edge)
                cur.append((x1 + float(w), y1))
                segs.append(cur)
                cur = [(x0 - float(w), y0), (x1, y1)]
        else:
            cur.append(latlon_to_px(lat1, lon1, w, h))
    if len(cur) >= 2:
        segs.append(cur)
    return segs


def draw_wrapped_line(
    draw: ImageDraw.ImageDraw,
    pts_latlon: list[tuple[float, float]],
    color: tuple[int, int, int, int],
    width: int,
    step_deg: float = 0.65,
    tension: float = 0.5,
):
    sampled = sample_spherical_catmull_rom(pts_latlon, step_deg=step_deg, tension=tension)
    for poly in split_wrapped_polylines(sampled, SW, SH):
        if len(poly) >= 2:
            draw.line(poly, fill=color, width=width, joint="curve")


def draw_wrapped_circle(
    draw: ImageDraw.ImageDraw,
    lat: float,
    lon: float,
    radius: float,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int] | None = None,
    outline_width: int = 2,
):
    cx, cy = latlon_to_px(lat, lon, SW, SH)
    for dx in (0.0, -SW, SW):
        x = cx + dx
        if -radius * 2 <= x <= SW + radius * 2:
            bbox = [x - radius, cy - radius, x + radius, cy + radius]
            draw.ellipse(bbox, fill=fill, outline=outline, width=outline_width if outline else 0)


# ---------------------------------------------------------------------------
# Base map color styling (v5.3 Midnight Navy Ocean + Darker Slate-Gray Land)
# ---------------------------------------------------------------------------

def build_v6_base(base_path: str) -> Image.Image:
    """
    Transform earth_coastline_test.png into v6.1 base:
    - Ocean: v5.3 Midnight Navy (~#081f39 median), preserving shallow shelf glow & graticules.
    - Land: Darker calm slate-gray (~RGB 116, 124, 134; ~35% darker than v5.3's ~188 light gray)
      so glowing cyan fiber and warm sepia/gold telegraph lines both have high contrast.
    """
    base = np.array(Image.open(base_path).convert("RGB"), dtype=np.float32)
    r, g, b = base[:, :, 0], base[:, :, 1], base[:, :, 2]

    # Soft ocean/land blend weight based on (b - r), centered near the coastline transition.
    # Pure land in earth_coastline_test.png has b - r ~ 8..14; ocean has b - r ~ 60..96.
    diff = b - r
    ocean_w = np.clip((diff - 18.0) / 14.0, 0.0, 1.0)
    land_w = 1.0 - ocean_w

    # Ocean transform matching v5.3 midnight navy ratios (R*0.308, G*0.392, B*0.467)
    o_r = np.clip(r * 0.308, 0, 255)
    o_g = np.clip(g * 0.392, 0, 255)
    o_b = np.clip(b * 0.467, 0, 255)

    # Land transform: darken neutral light gray (~183, 189, 193) -> calm slate gray (~116, 124, 134)
    # Using gentle multiplicative scaling preserves subtle coastline shading and graticule lines.
    l_r = np.clip(r * 0.635, 0, 255)
    l_g = np.clip(g * 0.656, 0, 255)
    l_b = np.clip(b * 0.694, 0, 255)

    out_r = o_r * ocean_w + l_r * land_w
    out_g = o_g * ocean_w + l_g * land_w
    out_b = o_b * ocean_w + l_b * land_w

    out = np.stack([out_r, out_g, out_b], axis=-1).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


# ---------------------------------------------------------------------------
# Restored v3 Route Data (WGS84 lat, lon)
# ---------------------------------------------------------------------------

# Major geographic hubs (shared across historic & modern networks)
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


# --- 1. MODERN SUBMARINE FIBER OPTIC ROUTES (Greenish-Cyan #0cffba) ---
MODERN_SUBMARINE_ROUTES: list[list[tuple[float, float]]] = [
    # Transatlantic bundle (NY / Virginia Beach / Halifax <-> UK / France / Spain / Azores)
    [C["newyork"], (43.5, -55.0), (48.0, -30.0), (50.8, -10.0), C["porthcurno"]],
    [C["newyork"], (41.5, -55.0), (45.8, -30.0), (48.5, -10.5), C["brest"]],
    [C["virginia"], (38.8, -55.0), (42.5, -30.0), (43.8, -12.0), (43.4, -3.0)],  # MAREA to Bilbao
    [C["newyork"], (39.5, -52.0), C["azores"], C["lisbon"]],
    [C["halifax"], (48.5, -48.0), (52.5, -24.0), (53.2, -9.5), C["london"]],
    # Far North Atlantic (Greenland Connect / FARICE / Danice)
    [C["halifax"], (54.0, -50.0), (61.0, -44.0), C["iceland"], (61.5, -8.0), (58.8, -2.5), C["bergen"]],
    [C["iceland"], (61.0, -11.0), (56.0, -4.5), C["london"]],
    [C["london"], (56.0, 2.0), C["bergen"], (65.0, 10.5), (69.5, 18.0)],
    [C["london"], (54.5, 4.5), C["copenhagen"]],
    [C["london"], (52.0, 2.5), C["amsterdam"]],
    [C["amsterdam"], (55.5, 7.0), C["bergen"]],
    [C["copenhagen"], (57.5, 16.5), C["stockholm"], (60.0, 24.5), C["stpetersburg"]],

    # Europe -> Mediterranean -> Red Sea -> Arabian Sea -> Indian Ocean -> SE Asia (SEA-ME-WE / AAE-1 / 2Africa)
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

    # Indian Ocean Crossings (SAFE / METISS / ASC / Indigo)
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
    [C["chikura"], (39.5, 143.0), (43.5, 144.0)],  # Northern Japan coastal

    # Trans-Pacific Bundle (North, Mid, South)
    [C["chikura"], (42.5, 158.0), (47.5, -175.0), (49.5, -145.0), C["vancouver"]],
    [C["chikura"], (40.0, 160.0), (44.0, -172.0), (46.0, -142.0), C["seattle"]],
    [C["chikura"], (37.5, 162.0), (40.5, -170.0), (40.5, -142.0), C["sanfrancisco"]],
    [C["chikura"], (33.5, 164.0), (32.5, -172.0), (34.0, -142.0), C["losangeles"]],
    [C["vancouver"], (55.5, -137.0), C["anchorage"]],
    [C["guam"], (18.5, 165.0), (20.5, -174.0), C["honolulu"]],
    [C["honolulu"], (27.5, -143.0), (33.0, -130.0), C["sanfrancisco"]],
    [C["honolulu"], (26.0, -142.0), (30.5, -129.0), C["losangeles"]],
    [C["honolulu"], (31.5, -144.0), (40.0, -132.0), C["seattle"]],

    # Australia & South Pacific (Southern Cross / Hawaiki / Guam-Sydney)
    [C["guam"], (2.0, 149.5), (-13.0, 154.5), (-25.0, 155.5), C["sydney"]],
    [C["perth"], (-36.0, 122.0), (-37.0, 134.0), C["adelaide"], (-39.0, 143.5), C["melbourne"], (-37.5, 150.5), C["sydney"]],
    [C["sydney"], (-36.5, 163.0), C["auckland"]],
    [C["sydney"], (-28.0, 164.0), C["fiji"]],
    [C["auckland"], (-28.0, 177.5), C["fiji"]],
    [C["fiji"], (-4.0, -174.0), (9.5, -165.5), C["honolulu"]],
    [C["fiji"], (-2.0, -172.0), (11.5, -163.5), C["honolulu"]],

    # Americas Submarine (Atlantic, Caribbean, Pacific, South Atlantic)
    [C["newyork"], (34.0, -72.0), C["miami"]],
    [C["newyork"], (33.0, -68.0), (25.0, -65.5), C["puertorico"]],
    [C["miami"], (24.0, -74.0), C["puertorico"], (14.5, -62.0), C["trinidad"], (5.5, -50.0), C["fortaleza"]],
    [C["miami"], (22.5, -84.0), (17.0, -83.5), C["panama"]],
    [C["neworleans"], (25.0, -90.0), (22.5, -86.0), C["miami"]],
    [C["fortaleza"], (-11.0, -34.0), (-18.5, -37.5), C["rio"], (-29.0, -47.5), C["buenosaires"]],
    [C["losangeles"], (26.0, -115.5), (19.5, -106.5), C["acapulco"], (12.0, -90.0), C["panama"]],
    [C["losangeles"], (20.0, -114.0), (5.0, -96.0), C["lima"]],  # Curie
    [C["panama"], (4.0, -81.0), C["guayaquil"], (-7.5, -81.5), C["lima"], (-22.0, -73.0), C["valparaiso"]],
    [C["lima"], (-20.0, -74.5), C["valparaiso"]],
    # South Atlantic Crossings (EllaLink, SACS, SAIL)
    [C["fortaleza"], (10.0, -28.0), (26.0, -19.0), C["lisbon"]],
    [C["fortaleza"], (-5.5, -18.0), (-7.5, 0.0), C["luanda"]],
    [C["fortaleza"], (0.0, -20.0), (3.5, -5.0), C["lagos"]],
    [C["rio"], (-27.0, -20.0), (-31.5, 0.0), C["capetown"]],
]

# --- 2. MODERN TERRESTRIAL FIBER BACKBONES (Greenish-Cyan, refined v2/v3 multi-city waypoints) ---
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
    # Africa (v2/v3 documented Central Africa & East Africa corridors!)
    [C["lagos"], C["yaounde"], C["bangui"], C["kigali"], C["kampala"], C["nairobi"]],
    [C["cairo"], C["khartoum"], C["addis"], C["nairobi"], (-15.4, 28.3), C["johannesburg"], C["capetown"]],
    [C["johannesburg"], C["durban"]],
    [C["nairobi"], C["mombasa"]],
    # Eurasia (v2/v3 documented Trans-Eurasia multi-city route!)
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


# --- 3. HISTORIC INTERNATIONAL TELEGRAPH NETWORK (Thick Sepia/Gold + Major Hub Nodes) ---
HISTORIC_TRUNK_ROUTES: list[list[tuple[float, float]]] = [
    # 1866 Transatlantic Cable (Valentia - Heart's Content - Halifax - NY)
    [C["london"], C["valentia"], (51.5, -24.0), (50.2, -39.0), C["heartscontent"], C["halifax"], C["newyork"]],
    # 1900 Azores Transatlantic Cable
    [C["lisbon"], C["azores"], (39.5, -52.0), C["newyork"]],
    # All-Red Line: London - Porthcurno - Lisbon - Gibraltar - Malta - Alexandria - Suez - Aden - Mumbai
    [C["london"], C["porthcurno"], (45.0, -10.0), C["lisbon"], (36.4, -8.0), C["gibraltar"], (37.2, 4.5), C["malta"], (33.6, 22.5), C["alexandria"], C["suez"], (22.0, 38.0), C["aden"], (15.5, 58.5), C["mumbai"]],
    # Indo-European Telegraph Line (1870)
    [C["london"], (52.4, 5.0), C["berlin"], C["warsaw"], C["odessa"], (44.0, 38.0), C["tbilisi"], C["tehran"], C["bushire"], (26.5, 56.5), C["karachi"], C["delhi"], C["calcutta"]],
    # India & SE Asia (Eastern / All-Red)
    [C["mumbai"], C["calcutta"]],
    [C["mumbai"], C["chennai"], (8.5, 92.5), C["penang"], C["singapore"]],
    # Great Northern Telegraph & Trans-Siberian Line (1871)
    [C["london"], (54.5, 5.5), C["copenhagen"], (57.8, 21.0), C["stpetersburg"], C["moscow"], C["omsk"], C["irkutsk"], C["khabarovsk"], C["vladivostok"], (38.0, 131.0), C["nagasaki"], C["shanghai"]],
    # Eastern Extension Southern Route (1871) & Manila-Guam
    [C["singapore"], (5.5, 105.0), C["saigon"], (16.5, 111.5), C["hongkong"], C["fuzhou"], C["shanghai"]],
    [C["hongkong"], (27.0, 119.8), C["shanghai"]],
    [C["hongkong"], (18.2, 117.2), C["manila"], (13.6, 133.0), C["guam"]],
    # East Asia Branch Cables (Korea-Beijing, Ryukyu-Taiwan, Ogasawara-Guam 1906)
    [C["nagasaki"], C["busan"], C["seoul"], (39.3, 122.0), C["beijing"], (35.5, 119.0), C["shanghai"]],
    [C["nagasaki"], C["naha"], C["taipei"], C["fuzhou"]],
    [C["nagasaki"], (34.2, 134.8), C["tokyo"], C["ogasawara"], C["guam"]],
    # Java - Australia Overland Telegraph (1872)
    [C["singapore"], (-2.0, 105.5), C["jakarta"], (-8.8, 119.5), C["darwin"], C["alicesprings"], C["adelaide"], C["sydney"]],
    # Indian Ocean All-Red Line (1901)
    [C["durban"], (-25.5, 44.5), C["mauritius"], (-15.5, 78.0), C["cocos"], (-21.0, 106.5), C["perth"], (-34.5, 127.0), C["adelaide"]],
    # East African Coastal Telegraph (1879) & Zanzibar-Seychelles-Mauritius (1893)
    [C["aden"], (11.5, 51.0), (2.5, 47.0), C["zanzibar"], (-10.8, 41.5), C["mozambique"], (-22.5, 37.5), C["durban"], (-34.5, 25.0), C["capetown"]],
    [C["zanzibar"], (-4.5, 47.5), C["seychelles"], (-12.5, 57.5), C["mauritius"]],
    # South Atlantic All-Red Line (1899-1901)
    [C["lisbon"], (28.0, -18.5), C["capeverde"], (4.0, -21.0), C["ascension"], C["sthelena"], (-25.5, 5.5), C["capetown"]],
    # West African Coastal Telegraph (1886)
    [C["capeverde"], C["dakar"], C["freetown"], (3.5, -5.0), C["lagos"], (0.0, 8.5), C["luanda"], (-21.5, 12.0), C["capetown"]],
    # US Transcontinental (1861) & Canadian All-Red Overland (1886)
    [C["newyork"], C["omaha"], C["saltlake"], C["sanfrancisco"]],
    [C["halifax"], C["montreal"], C["winnipeg"], C["vancouver"]],
    # South Atlantic (1874) & Trans-Andean (1872)
    [C["capeverde"], (4.5, -29.5), C["recife"], (-15.5, -37.5), C["rio"], (-29.5, -49.5), C["montevideo"], C["buenosaires"]],
    [C["buenosaires"], C["mendoza"], C["valparaiso"]],
    # South America Pacific Coast -> Central America -> Gulf -> NY (1875-1882)
    [C["valparaiso"], (-26.5, -72.0), C["iquique"], C["lima"], (-6.5, -82.0), C["guayaquil"], (3.5, -81.0), C["panama"], (12.5, -90.5), C["acapulco"], C["veracruz"], (24.5, -95.0), C["neworleans"], C["newyork"]],
    # Caribbean Telegraph Network (1867-1874)
    [C["newyork"], (32.5, -78.0), C["keywest"], C["havana"], C["kingston"], C["panama"]],
    [C["kingston"], C["puertorico"], (14.5, -62.5), C["trinidad"], (5.5, -52.0), C["belem"], (-3.5, -40.5), C["recife"]],
    # All-Red Pacific Cable (1902) + Australian East Coast Overland Trunk (Brisbane-Sydney)
    [C["vancouver"], C["fanning"], C["fiji"], C["norfolk"]],
    [C["norfolk"], C["auckland"]],
    [C["norfolk"], C["brisbane"]],
    [C["brisbane"], C["sydney"]],
    # Commercial Pacific Cable (1903)
    [C["sanfrancisco"], (29.5, -141.0), C["honolulu"], C["midway"], (22.5, 162.5), C["guam"]],
]

# --- 4. EUROPEAN OPTICAL SEMAPHORE NETWORKS & DOVER STRAIT CABLE (Finer Sepia/Gold) ---
OPTICAL_SEMAPHORE_ROUTES: list[list[tuple[float, float]]] = [
    # French Chappe Optical Telegraph (1794+)
    [C["paris"], C["brest"]],
    [C["paris"], C["lille"], C["brussels"], C["amsterdam"]],
    [C["paris"], C["strasbourg"], C["mainz"]],
    [C["paris"], C["lyon"], C["marseille"]],
    [C["lyon"], C["turin"], C["milan"], C["venice"]],
    [C["paris"], C["bordeaux"], C["bayonne"], C["madrid"], C["cadiz"]],
    # Dover Strait Submarine Telegraph Cable (1850-1851)
    [C["lille"], C["calais"], C["dover"], C["london"]],
    # British Admiralty Optical Semaphore (1796-1847)
    [C["london"], C["portsmouth"], C["plymouth"]],
    [C["london"], C["deal"]],
    # Prussian Royal Optical Telegraph (1832-1849)
    [C["berlin"], C["potsdam"], C["magdeburg"], C["cologne"], C["koblenz"]],
    # Swedish Optical Semaphore (1794-1881)
    [C["stockholm"], C["gavle"]],
    [C["stockholm"], C["karlskrona"]],
    [C["stockholm"], C["gothenburg"]],
    # Russian Imperial Optical Telegraph (1833-1854)
    [C["stpetersburg"], C["kronstadt"]],
    [C["stpetersburg"], C["vilnius"], C["warsaw"]],
]

# Hub node markers (matching v3's major and minor historic station markers)
MAJOR_HUB_NODES = [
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

MINOR_SEMAPHORE_NODES = [
    "brest", "lille", "brussels", "amsterdam", "strasbourg", "mainz",
    "lyon", "marseille", "bordeaux", "madrid", "cadiz", "milan", "venice",
    "calais", "dover", "portsmouth", "plymouth", "cologne", "koblenz",
    "stockholm", "gavle", "karlskrona", "gothenburg", "vilnius", "kronstadt",
]


def render_v6_1(base_path: str, out_path: str) -> None:
    print(f"Building v6.1 base map from {base_path}...")
    base_2k = build_v6_base(base_path)
    canvas = base_2k.resize((SW, SH), Image.Resampling.LANCZOS).convert("RGBA")

    # ------------------------------------------------------------------
    # Layer 1: Modern Fiber Optic Network (Greenish-Cyan #0cffba + glow)
    # ------------------------------------------------------------------
    print(f"Rendering {len(MODERN_SUBMARINE_ROUTES)} modern submarine + {len(MODERN_TERRESTRIAL_ROUTES)} terrestrial fiber routes...")
    cyan_glow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    cyan_core = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(cyan_glow)
    c_draw = ImageDraw.Draw(cyan_core)

    # Submarine fiber: wide soft glow + crisp glowing core
    for route in MODERN_SUBMARINE_ROUTES:
        draw_wrapped_line(g_draw, route, (10, 245, 185, 85), width=7, step_deg=0.7)
        draw_wrapped_line(c_draw, route, (18, 255, 192, 225), width=2, step_deg=0.7)

    # Terrestrial fiber: slightly softer emerald-cyan with subtle dark backing for contrast on slate land
    terr_back = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    tb_draw = ImageDraw.Draw(terr_back)
    for route in MODERN_TERRESTRIAL_ROUTES:
        draw_wrapped_line(tb_draw, route, (10, 32, 30, 120), width=5, step_deg=0.7)
        draw_wrapped_line(g_draw, route, (12, 235, 178, 70), width=5, step_deg=0.7)
        draw_wrapped_line(c_draw, route, (40, 255, 200, 215), width=2, step_deg=0.7)

    # Horizontal wrap-safe blur for cyan glow
    pad = 16
    padded = Image.new("RGBA", (SW + 2 * pad, SH), (0, 0, 0, 0))
    padded.paste(cyan_glow, (pad, 0))
    padded.paste(cyan_glow.crop((SW - pad, 0, SW, SH)), (0, 0))
    padded.paste(cyan_glow.crop((0, 0, pad, SH)), (SW + pad, 0))
    blurred_glow = padded.filter(ImageFilter.GaussianBlur(radius=4.5)).crop((pad, 0, SW + pad, SH))

    canvas = Image.alpha_composite(canvas, terr_back)
    canvas = Image.alpha_composite(canvas, blurred_glow)
    canvas = Image.alpha_composite(canvas, cyan_core)

    # ------------------------------------------------------------------
    # Layer 2: Historic Telegraph & Optical Semaphore Network (Sepia/Gold)
    # ------------------------------------------------------------------
    print(f"Rendering {len(HISTORIC_TRUNK_ROUTES)} historic trunk + {len(OPTICAL_SEMAPHORE_ROUTES)} optical semaphore routes...")
    hist_glow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hist_outline = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hist_core = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    hg_draw = ImageDraw.Draw(hist_glow)
    ho_draw = ImageDraw.Draw(hist_outline)
    hc_draw = ImageDraw.Draw(hist_core)

    # Optical semaphore (finer lines first so major trunks sit cleanly on top)
    for route in OPTICAL_SEMAPHORE_ROUTES:
        draw_wrapped_line(hg_draw, route, (240, 185, 95, 65), width=8, step_deg=0.5)
        draw_wrapped_line(ho_draw, route, (36, 20, 6, 235), width=6, step_deg=0.5)
        draw_wrapped_line(hc_draw, route, (238, 192, 112, 245), width=3, step_deg=0.5)

    # Major historic telegraph trunk routes
    for route in HISTORIC_TRUNK_ROUTES:
        draw_wrapped_line(hg_draw, route, (245, 190, 96, 85), width=13, step_deg=0.6)
        draw_wrapped_line(ho_draw, route, (34, 18, 5, 248), width=9, step_deg=0.6)
        draw_wrapped_line(hc_draw, route, (244, 198, 114, 255), width=5, step_deg=0.6)

    # Wrap-safe subtle warm halo behind historic lines
    padded_h = Image.new("RGBA", (SW + 2 * pad, SH), (0, 0, 0, 0))
    padded_h.paste(hist_glow, (pad, 0))
    padded_h.paste(hist_glow.crop((SW - pad, 0, SW, SH)), (0, 0))
    padded_h.paste(hist_glow.crop((0, 0, pad, SH)), (SW + pad, 0))
    blurred_h = padded_h.filter(ImageFilter.GaussianBlur(radius=4.0)).crop((pad, 0, SW + pad, SH))

    canvas = Image.alpha_composite(canvas, blurred_h)
    canvas = Image.alpha_composite(canvas, hist_outline)
    canvas = Image.alpha_composite(canvas, hist_core)

    # ------------------------------------------------------------------
    # Layer 3: Historic Station & Landing Hub Nodes (v3 signature dots)
    # ------------------------------------------------------------------
    nodes_layer = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    n_draw = ImageDraw.Draw(nodes_layer)

    for key in MINOR_SEMAPHORE_NODES:
        lat, lon = C[key]
        draw_wrapped_circle(n_draw, lat, lon, radius=5.0, fill=(255, 238, 200, 255), outline=(34, 18, 5, 255), outline_width=2)

    for key in MAJOR_HUB_NODES:
        lat, lon = C[key]
        draw_wrapped_circle(n_draw, lat, lon, radius=7.5, fill=(255, 244, 214, 255), outline=(34, 18, 5, 255), outline_width=3)

    canvas = Image.alpha_composite(canvas, nodes_layer)

    # Downsample 2x -> 2048x1024 with LANCZOS for silky-smooth anti-aliasing
    final_rgb = canvas.convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    final_rgb.save(out_path, format="PNG", optimize=True)
    print(f"Saved {out_path} ({W}x{H})")


if __name__ == "__main__":
    render_v6_1(
        "assets/textures/earth_coastline_test.png",
        "assets/textures/earth_comm_network_v6_1.png",
    )
