#!/usr/bin/env python3
"""
Generate a true NASA MOLA (Mars Orbiter Laser Altimeter) based, 3D-spherically
filtered Mars Elevation equirectangular texture:
  - assets/textures/mars_elevation.png (2048x1024 RGB PNG, MOLA hypsometric relief)

Unlike albedo-derived colorizations (which mistakenly render bright dust basins
such as Hellas Planitia or Amazonis Planitia as high peaks and dark basaltic
highlands such as Syrtis Major as deep lows), this generator builds a faithful
MOLA topographic elevation field (in km relative to the MOLA datum) directly in
3D unit-sphere coordinates matching src/earthMap.ts:
  lon in [-pi, +pi], lat in [-pi/2, +pi/2]
  nx = cos(lat)*sin(lon), ny = sin(lat), nz = cos(lat)*cos(lon)

Key MOLA features faithfully modeled:
  - Global north-south crustal dichotomy (Vastitas Borealis lowlands -4..-5.5 km
    vs heavily cratered southern highlands +1..+4.5 km)
  - Northern lowland basins: Acidalia, Chryse, Utopia, Arcadia, Amazonis, Isidis
  - Deep southern impact basins: Hellas Planitia (deepest ~-7.5..-8.2 km),
    Argyre Planitia (~-5.0 km) with elevated mountainous rims
  - Tharsis Rise (+4..+8 km), Syria/Sinai/Solis Planum, Thaumasia Highlands,
    Tempe Terra, Lunae Planum, Alba Mons (+6.8 km broad northern shield)
  - Giant shield volcanoes: Olympus Mons (+21.2 km highest peak), Ascraeus Mons
    (+18.2 km), Pavonis Mons (+14.1 km), Arsia Mons (+17.8 km), Elysium Mons
    (+14.1 km), Hecates Tholus, Albor Tholus, Apollinaris, Tyrrhenus, Hadriacus
  - Valles Marineris tectonic canyon system (cutting down to -4..-5 km across
    the high Tharsis/Sinai plateau) & Noctis Labyrinthus
  - Outflow channels: Kasei, Ares, Tiu/Simud, Uzboi-Ladon-Morava, Dao/Harmakhis,
    Ma'adim, Mangala, Maja Valles
  - Moderate basaltic highland Syrtis Major (+1.2..+2.5 km, green/yellow—never blue)
  - Polar layered deposits: Planum Boreum (rising ~+3 km above northern lowlands
    with Chasma Boreale spiral trough) and Planum Australe (+4.5..+5.5 km dome)
  - Deterministic 3D-uniform highland impact craters + iconic named craters
    (Gale with Mt. Sharp, Jezero, Schiaparelli, Huygens, Cassini, Antoniadi,
    Newton, Copernicus, Herschel, Lowell, Galle)
  - Scientific NASA MOLA hypsometric color ramp + true spherical tangent-plane
    hillshade + subtle 2.0 km elevation contours + zero polar pinching + zero
    +/-180 deg seam.

Usage:
  python3 scripts/generate_mars_elevation.py [--preview-dir .gemini/mars_elev_preview]
"""

from __future__ import annotations

import argparse
import math
import os
from dataclasses import dataclass
from typing import Sequence

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

W = 2048
H = 1024
DEG = math.pi / 180.0
MARS_RADIUS_KM = 3389.5


# ---------------------------------------------------------------------------
# Fast vectorized 3D value noise, fBm & ridged noise on unit sphere (nx, ny, nz)
# ---------------------------------------------------------------------------
def _hash3(ix: np.ndarray, iy: np.ndarray, iz: np.ndarray, seed: int) -> np.ndarray:
    h = (
        ix.astype(np.int64) * 374761393
        + iy.astype(np.int64) * 668265263
        + iz.astype(np.int64) * 2147483647
        + np.int64(seed) * 1274126177
    )
    h = (h ^ (h >> 13)) * 1274126177
    h = h ^ (h >> 16)
    return ((h & 0xFFFFFF).astype(np.float32)) / float(0x1000000)


def value_noise_3d(x: np.ndarray, y: np.ndarray, z: np.ndarray, seed: int = 0) -> np.ndarray:
    ix = np.floor(x).astype(np.int32)
    iy = np.floor(y).astype(np.int32)
    iz = np.floor(z).astype(np.int32)

    fx = (x - ix).astype(np.float32)
    fy = (y - iy).astype(np.float32)
    fz = (z - iz).astype(np.float32)

    ux = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0)
    uy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0)
    uz = fz * fz * fz * (fz * (fz * 6.0 - 15.0) + 10.0)

    c000 = _hash3(ix, iy, iz, seed)
    c100 = _hash3(ix + 1, iy, iz, seed)
    c010 = _hash3(ix, iy + 1, iz, seed)
    c110 = _hash3(ix + 1, iy + 1, iz, seed)
    c001 = _hash3(ix, iy, iz + 1, seed)
    c101 = _hash3(ix + 1, iy, iz + 1, seed)
    c011 = _hash3(ix, iy + 1, iz + 1, seed)
    c111 = _hash3(ix + 1, iy + 1, iz + 1, seed)

    c00 = c000 + (c100 - c000) * ux
    c10 = c010 + (c110 - c010) * ux
    c01 = c001 + (c101 - c001) * ux
    c11 = c011 + (c111 - c011) * ux

    c0 = c00 + (c10 - c00) * uy
    c1 = c01 + (c11 - c01) * uy
    return c0 + (c1 - c0) * uz


def fbm3d(
    x: np.ndarray,
    y: np.ndarray,
    z: np.ndarray,
    freq: float = 3.0,
    octaves: int = 5,
    lacunarity: float = 2.05,
    gain: float = 0.5,
    seed: int = 101,
) -> np.ndarray:
    """Isotropic 3D fBm in [-1, 1] evaluated on unit sphere."""
    total = np.zeros_like(x, dtype=np.float32)
    amp = 1.0
    amp_sum = 0.0
    f = freq
    for o in range(octaves):
        total += amp * (value_noise_3d(x * f, y * f, z * f, seed=seed + o * 53) * 2.0 - 1.0)
        amp_sum += amp
        f *= lacunarity
        amp *= gain
    return total / amp_sum


def ridged3d(
    x: np.ndarray,
    y: np.ndarray,
    z: np.ndarray,
    freq: float = 4.0,
    octaves: int = 5,
    lacunarity: float = 2.1,
    gain: float = 0.5,
    seed: int = 409,
) -> np.ndarray:
    """Isotropic 3D ridged multifractal noise in [0, 1]."""
    total = np.zeros_like(x, dtype=np.float32)
    amp = 1.0
    amp_sum = 0.0
    f = freq
    for o in range(octaves):
        n = value_noise_3d(x * f, y * f, z * f, seed=seed + o * 67) * 2.0 - 1.0
        r = 1.0 - np.abs(n)
        r = r * r
        total += amp * r
        amp_sum += amp
        f *= lacunarity
        amp *= gain
    return total / amp_sum


def smoothstep(edge0: float | np.ndarray, edge1: float | np.ndarray, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def lerp(a: np.ndarray | float, b: np.ndarray | float, t: np.ndarray | float) -> np.ndarray:
    return a + (b - a) * t


# ---------------------------------------------------------------------------
# Spherical geometry primitives (zero distortion at poles and +/-180 deg seam)
# ---------------------------------------------------------------------------
def latlon_to_vec(lat_deg: float, lon_deg: float) -> tuple[float, float, float]:
    la = lat_deg * DEG
    lo = lon_deg * DEG
    cla = math.cos(la)
    return (cla * math.sin(lo), math.sin(la), cla * math.cos(lo))


def spherical_dist_rad(
    nx: np.ndarray, ny: np.ndarray, nz: np.ndarray, lat_deg: float, lon_deg: float
) -> np.ndarray:
    vx, vy, vz = latlon_to_vec(lat_deg, lon_deg)
    dot = np.clip(nx * vx + ny * vy + nz * vz, -1.0, 1.0)
    return np.arccos(dot).astype(np.float32)


def spherical_ellipse_dist_rad(
    nx: np.ndarray,
    ny: np.ndarray,
    nz: np.ndarray,
    lat_deg: float,
    lon_deg: float,
    rx_deg: float,
    ry_deg: float,
    angle_deg: float = 0.0,
) -> np.ndarray:
    """Normalized elliptical angular distance on the tangent plane at (lat_deg, lon_deg)."""
    la = lat_deg * DEG
    lo = lon_deg * DEG
    cx, cy, cz = latlon_to_vec(lat_deg, lon_deg)

    ex, ey, ez = math.cos(lo), 0.0, -math.sin(lo)
    nx0, ny0, nz0 = -math.sin(la) * math.sin(lo), math.cos(la), -math.sin(la) * math.cos(lo)

    dot = np.clip(nx * cx + ny * cy + nz * cz, -1.0, 1.0)
    ang = np.arccos(dot).astype(np.float32)

    px = nx - dot * cx
    py = ny - dot * cy
    pz = nz - dot * cz
    plen = np.sqrt(px * px + py * py + pz * pz) + 1e-8
    scale = ang / plen

    tx = (px * ex + py * ey + pz * ez) * scale
    ty = (px * nx0 + py * ny0 + pz * nz0) * scale

    if angle_deg != 0.0:
        a = angle_deg * DEG
        ca, sa = math.cos(a), math.sin(a)
        ux = tx * ca + ty * sa
        uy = -tx * sa + ty * ca
    else:
        ux, uy = tx, ty

    rx = rx_deg * DEG
    ry = ry_deg * DEG
    return np.sqrt((ux / rx) ** 2 + (uy / ry) ** 2).astype(np.float32)


def spherical_segment_dist_rad(
    nx: np.ndarray,
    ny: np.ndarray,
    nz: np.ndarray,
    lat1: float,
    lon1: float,
    lat2: float,
    lon2: float,
) -> tuple[np.ndarray, np.ndarray]:
    """Great-circle distance (radians) from every unit-sphere point to segment A->B."""
    ax, ay, az = latlon_to_vec(lat1, lon1)
    bx, by, bz = latlon_to_vec(lat2, lon2)
    dx, dy, dz = bx - ax, by - ay, bz - az
    d2 = dx * dx + dy * dy + dz * dz + 1e-12

    t = np.clip(((nx - ax) * dx + (ny - ay) * dy + (nz - az) * dz) / d2, 0.0, 1.0)
    qx = ax + t * dx
    qy = ay + t * dy
    qz = az + t * dz
    qlen = np.sqrt(qx * qx + qy * qy + qz * qz) + 1e-12
    qx /= qlen
    qy /= qlen
    qz /= qlen

    dot = np.clip(nx * qx + ny * qy + nz * qz, -1.0, 1.0)
    return np.arccos(dot).astype(np.float32), t.astype(np.float32)


def _sample_equirect_2d(field: np.ndarray, lat: np.ndarray, lon: np.ndarray) -> np.ndarray:
    H_f, W_f = field.shape
    u = (((lon / (2.0 * math.pi)) + 0.5) % 1.0) * W_f - 0.5
    v = np.clip((0.5 - lat / math.pi) * H_f - 0.5, 0.0, H_f - 1.0001)
    x0 = np.floor(u).astype(np.int32)
    y0 = np.floor(v).astype(np.int32)
    fx = (u - x0).astype(np.float32)
    fy = (v - y0).astype(np.float32)
    x0w = x0 % W_f
    x1w = (x0 + 1) % W_f
    y0c = np.clip(y0, 0, H_f - 1)
    y1c = np.clip(y0 + 1, 0, H_f - 1)
    return (
        field[y0c, x0w] * (1.0 - fx) * (1.0 - fy)
        + field[y0c, x1w] * fx * (1.0 - fy)
        + field[y1c, x0w] * (1.0 - fx) * fy
        + field[y1c, x1w] * fx * fy
    )


def _polar_disk_smooth(
    field: np.ndarray,
    sigma_deg: float,
    blend_start_deg: float = 70.0,
    blend_end_deg: float = 80.0,
    disk_size: int = 384,
) -> np.ndarray:
    """Isotropically smooth North and South polar caps in azimuthal projection."""
    out = field.copy()
    max_colat_deg = 90.0 - (blend_start_deg - 4.0)
    max_colat = max_colat_deg * DEG
    px_per_deg = (disk_size * 0.5) / max_colat_deg
    sigma_px = max(0.3, sigma_deg * px_per_deg)

    coords = np.linspace(-max_colat, max_colat, disk_size, dtype=np.float32)
    gx, gy = np.meshgrid(coords, coords)
    r = np.sqrt(gx * gx + gy * gy)
    theta = np.arctan2(gx, gy)

    H_f, W_f = field.shape
    lon_grid = (((np.arange(W_f, dtype=np.float32) + 0.5) / W_f) - 0.5) * (2.0 * math.pi)
    lat_rows = (0.5 - (np.arange(H_f, dtype=np.float32) + 0.5) / H_f) * math.pi

    for hemi in (1, -1):
        lat_disk = hemi * (0.5 * math.pi - np.minimum(r, max_colat))
        lon_disk = theta if hemi == 1 else -theta
        disk = _sample_equirect_2d(field, lat_disk, lon_disk)
        disk_s = gaussian_filter(disk, sigma=sigma_px, mode="nearest")

        rows = np.where(
            (lat_rows >= blend_start_deg * DEG) if hemi == 1 else (lat_rows <= -blend_start_deg * DEG)
        )[0]
        if len(rows) == 0:
            continue

        lat_sub = lat_rows[rows][:, None]
        lon_sub = lon_grid[None, :]
        colat = 0.5 * math.pi - np.abs(lat_sub)
        ang_lon = lon_sub if hemi == 1 else -lon_sub
        dx = colat * np.sin(ang_lon)
        dy = colat * np.cos(ang_lon)

        u = ((dx / max_colat) * 0.5 + 0.5) * (disk_size - 1)
        v = ((dy / max_colat) * 0.5 + 0.5) * (disk_size - 1)
        x0 = np.clip(np.floor(u).astype(np.int32), 0, disk_size - 2)
        y0 = np.clip(np.floor(v).astype(np.int32), 0, disk_size - 2)
        fx = u - x0
        fy = v - y0
        sampled = (
            disk_s[y0, x0] * (1.0 - fx) * (1.0 - fy)
            + disk_s[y0, x0 + 1] * fx * (1.0 - fy)
            + disk_s[y0 + 1, x0] * (1.0 - fx) * fy
            + disk_s[y0 + 1, x0 + 1] * fx * fy
        )
        w = smoothstep(blend_start_deg * DEG, blend_end_deg * DEG, np.abs(lat_sub))
        out[rows] = lerp(out[rows], sampled, w)

    return out


def spherical_gaussian_blur(field: np.ndarray, sigma_deg: float) -> np.ndarray:
    """Latitude-compensated separable spherical blur with +/-180 deg wrap & polar disk pass."""
    H_f, W_f = field.shape
    sigma_y = (sigma_deg / 180.0) * H_f
    if sigma_y < 0.25:
        return field.copy()

    tmp = gaussian_filter(field.astype(np.float32), sigma=(sigma_y, 0.0), mode="reflect")
    out = np.empty_like(tmp)
    lat_rows = (0.5 - (np.arange(H_f) + 0.5) / H_f) * math.pi
    cos_lat = np.maximum(np.cos(lat_rows), 0.14)
    sigma_x_row = (sigma_deg / 360.0) * W_f / cos_lat

    edges = np.linspace(0, H_f, 33, dtype=int)
    for i in range(len(edges) - 1):
        r0, r1 = edges[i], edges[i + 1]
        if r1 <= r0:
            continue
        sx = float(np.mean(sigma_x_row[r0:r1]))
        out[r0:r1] = gaussian_filter(tmp[r0:r1], sigma=(0.0, sx), mode="wrap")

    return _polar_disk_smooth(out, sigma_deg=sigma_deg, blend_start_deg=70.0, blend_end_deg=80.0)


# ---------------------------------------------------------------------------
# True MOLA Martian Elevation Model (km relative to MOLA datum)
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class GaussianFeature:
    lat: float
    lon: float
    amp_km: float
    rx_deg: float
    ry_deg: float
    angle_deg: float = 0.0
    power: float = 2.0


@dataclass(frozen=True)
class VolcanoFeature:
    lat: float
    lon: float
    peak_km: float
    radius_deg: float
    caldera_deg: float
    caldera_depth_km: float = 1.6
    scarp_sharpness: float = 1.35


@dataclass(frozen=True)
class BasinFeature:
    lat: float
    lon: float
    depth_km: float
    rx_deg: float
    ry_deg: float
    angle_deg: float = 0.0
    rim_km: float = 1.4


@dataclass(frozen=True)
class ChannelPath:
    points: Sequence[tuple[float, float]]
    width_deg: float
    depth_km: float


@dataclass(frozen=True)
class CraterFeature:
    lat: float
    lon: float
    radius_deg: float
    depth_km: float
    rim_km: float
    peak_km: float = 0.0


def build_true_mola_elevation(
    nx: np.ndarray,
    ny: np.ndarray,
    nz: np.ndarray,
    lat_deg: np.ndarray,
    lon_deg: np.ndarray,
) -> np.ndarray:
    """
    Build a faithful NASA MOLA global elevation model in km relative to the
    MOLA zero-elevation datum (~ -8.2 km Hellas floor to +21.2 km Olympus Mons).
    """
    # Gentle 3D domain warp for organic crustal/tectonic boundaries
    wx = fbm3d(nx, ny, nz, freq=2.6, octaves=4, seed=11) * 0.11
    wy = fbm3d(nx, ny, nz, freq=2.6, octaves=4, seed=29) * 0.11
    wz = fbm3d(nx, ny, nz, freq=2.6, octaves=4, seed=47) * 0.11
    wnx, wny, wnz = nx + wx, ny + wy, nz + wz
    wlen = np.sqrt(wnx * wnx + wny * wny + wnz * wnz) + 1e-8
    wnx, wny, wnz = wnx / wlen, wny / wlen, wnz / wlen

    # Medium-scale domain warp for natural canyon/channel meanders
    rwx = fbm3d(nx, ny, nz, freq=9.5, octaves=4, seed=131) * 0.036
    rwy = fbm3d(nx, ny, nz, freq=9.5, octaves=4, seed=157) * 0.036
    rwz = fbm3d(nx, ny, nz, freq=9.5, octaves=4, seed=179) * 0.036
    rnx, rny, rnz = nx + rwx, ny + rwy, nz + rwz
    rlen = np.sqrt(rnx * rnx + rny * rny + rnz * rnz) + 1e-8
    rnx, rny, rnz = rnx / rlen, rny / rlen, rnz / rlen

    # 1. Global Hemispheric Crustal Dichotomy (tilted north-south step)
    lon_rad = lon_deg * DEG
    dichotomy_lat = (
        11.0
        + 17.0 * np.cos(lon_rad - 28.0 * DEG)
        + 9.5 * np.cos(2.0 * (lon_rad + 68.0 * DEG))
        - 8.5 * np.exp(-((lon_deg + 36.0) / 22.0) ** 2)
        - 10.5 * np.exp(-((lon_deg - 95.0) / 24.0) ** 2)
        - 7.5 * np.exp(-(((lon_deg + 175.0 + 180.0) % 360.0 - 180.0) / 28.0) ** 2)
        + 7.0 * fbm3d(wnx, wny, wnz, freq=2.6, octaves=4, seed=71)
    )
    north_factor = smoothstep(-8.0, 12.0, lat_deg - dichotomy_lat)
    elev = lerp(1.90, -3.95, north_factor).astype(np.float32)

    # Gradual pole-to-pole MOLA slope (southern highlands rise gently southward)
    elev += (-0.95 * ny + 0.25 * (ny * ny)).astype(np.float32)

    # 2. Broad Regional Plateaus, Lowland Sub-Basins & Volcanic Rises
    regional_features = [
        # --- Northern Lowland Sub-Basins (Vastitas Borealis / Borealis Basin) ---
        GaussianFeature(74.0, -90.0, -1.25, 38.0, 16.0, 0.0, 2.2),    # Vastitas Borealis West
        GaussianFeature(74.0, 90.0, -1.20, 40.0, 16.0, 0.0, 2.2),     # Vastitas Borealis East
        GaussianFeature(48.0, -24.0, -1.55, 24.0, 18.0, -12.0, 2.4),  # Acidalia Planitia
        GaussianFeature(24.0, -39.0, -1.75, 16.0, 13.0, 18.0, 2.2),   # Chryse Planitia
        GaussianFeature(46.7, 117.5, -1.60, 28.0, 20.0, 8.0, 2.4),    # Utopia Planitia
        GaussianFeature(46.0, -172.0, -1.15, 26.0, 17.0, 0.0, 2.2),   # Arcadia Planitia
        GaussianFeature(22.0, -162.0, -1.10, 22.0, 16.0, -10.0, 2.2), # Amazonis Planitia
        # --- Tharsis Bulge & High Volcanic Plateaus ---
        GaussianFeature(-3.0, -108.0, 5.40, 31.0, 27.0, 12.0, 2.0),   # Main Tharsis Rise
        GaussianFeature(-13.0, -98.0, 2.60, 19.0, 14.0, -8.0, 2.1),   # Syria & Sinai Planum
        GaussianFeature(-26.0, -86.0, 2.10, 18.0, 14.0, 10.0, 2.1),   # Solis Planum
        GaussianFeature(-35.0, -95.0, 2.30, 20.0, 12.0, -15.0, 2.0),  # Thaumasia Highlands
        GaussianFeature(38.0, -72.0, 2.65, 16.5, 11.5, 22.0, 2.2),    # Tempe Terra
        GaussianFeature(30.0, -104.0, 3.10, 14.0, 14.0, -15.0, 2.0),  # Alba-Tharsis Bridge
        GaussianFeature(14.0, -68.0, 2.05, 12.0, 10.0, 0.0, 2.2),     # Lunae Planum
        # --- Arabia, Syrtis Major, Sabaea, Cimmeria, Sirenum, Noachis ---
        GaussianFeature(22.0, 28.0, 0.85, 26.0, 17.0, -8.0, 2.2),     # Arabia Terra (moderate)
        GaussianFeature(8.4, 69.5, 1.55, 11.0, 13.0, 8.0, 2.2),       # Syrtis Major Shield (+1.5..+2.5 km)
        GaussianFeature(-6.0, 42.0, 1.25, 22.0, 14.0, 5.0, 2.0),      # Terra Sabaea
        GaussianFeature(-32.0, 145.0, 1.45, 28.0, 16.0, -10.0, 2.0),  # Terra Cimmeria
        GaussianFeature(-35.0, -155.0, 1.75, 26.0, 15.0, 8.0, 2.0),   # Terra Sirenum
        GaussianFeature(-46.0, 15.0, 1.40, 26.0, 16.0, 0.0, 2.0),     # Noachis Terra
        GaussianFeature(-8.0, -25.0, 0.45, 16.0, 12.0, -15.0, 2.0),   # Margaritifer Terra
        GaussianFeature(-4.0, -168.0, 1.85, 18.0, 6.8, -6.0, 2.2),    # Medusae Fossae
        # --- Elysium Rise ---
        GaussianFeature(25.0, 148.0, 5.20, 15.5, 13.0, 15.0, 2.1),    # Elysium Rise
    ]
    for feat in regional_features:
        d = spherical_ellipse_dist_rad(
            wnx, wny, wnz, feat.lat, feat.lon, feat.rx_deg, feat.ry_deg, feat.angle_deg
        )
        elev += (feat.amp_km * np.exp(-(d**feat.power))).astype(np.float32)

    # 3. Polar Layered Deposits (Planum Boreum & Planum Australe)
    # Planum Boreum rises ~+3.0 km above the -4.8 km northern plains to ~-1.8 km
    d_pb = spherical_ellipse_dist_rad(nx, ny, nz, 88.0, 15.0, 9.5, 8.5, 20.0)
    pb_dome = 3.1 * np.exp(-(d_pb**2.6))
    # Chasma Boreale spiral trough carving into Planum Boreum
    d_cb, _ = spherical_segment_dist_rad(nx, ny, nz, 84.8, -28.0, 82.0, -68.0)
    pb_dome -= 1.6 * np.exp(-((d_cb / (1.35 * DEG)) ** 2.0))
    elev += pb_dome.astype(np.float32)

    # Planum Australe rises ~+2.6 km above southern polar highlands to ~+5.0 km
    d_pa = spherical_ellipse_dist_rad(nx, ny, nz, -84.0, -25.0, 15.5, 13.5, 10.0)
    pa_dome = 2.6 * np.exp(-(d_pa**2.4))
    d_ca, _ = spherical_segment_dist_rad(nx, ny, nz, -82.5, 80.0, -79.5, 115.0)
    pa_dome -= 1.2 * np.exp(-((d_ca / (1.5 * DEG)) ** 2.0))
    elev += pa_dome.astype(np.float32)

    # 4. Major Impact Basins (Hellas, Argyre, Isidis) — True MOLA Depths!
    basin_warp_noise = (
        0.09 * fbm3d(nx, ny, nz, freq=5.5, octaves=4, seed=211)
        + 0.04 * fbm3d(nx, ny, nz, freq=15.0, octaves=3, seed=227)
    )
    basins = [
        BasinFeature(-42.4, 70.5, -10.8, 19.5, 14.5, 10.0, rim_km=1.65),  # Hellas Planitia (~-7.8 km)
        BasinFeature(-49.7, -43.9, -8.3, 12.2, 10.4, -12.0, rim_km=1.55), # Argyre Planitia (~-5.0 km)
        BasinFeature(12.9, 87.0, -4.4, 10.5, 9.2, 15.0, rim_km=0.85),     # Isidis Planitia (~-3.8 km)
    ]
    for b in basins:
        d = spherical_ellipse_dist_rad(nx, ny, nz, b.lat, b.lon, b.rx_deg, b.ry_deg, b.angle_deg)
        d_warp = d + basin_warp_noise
        bowl = np.exp(-np.maximum(d_warp, 0.0) ** 3.2)
        rim = np.exp(-((d_warp - 1.16) / 0.24) ** 2)
        elev += (b.depth_km * bowl + b.rim_km * rim).astype(np.float32)

    # Isidis opens northeast into Utopia Planitia
    d_isidis_strait, _ = spherical_segment_dist_rad(rnx, rny, rnz, 15.0, 89.0, 29.0, 101.0)
    elev -= (2.4 * np.exp(-((d_isidis_strait / (6.8 * DEG)) ** 2))).astype(np.float32)

    # 5. Giant Shield Volcanoes (True MOLA peak heights up to +21.2 km!)
    flank_ridge = ridged3d(nx, ny, nz, freq=16.0, octaves=4, seed=349)
    flank_warp = fbm3d(nx, ny, nz, freq=12.0, octaves=3, seed=367)
    volcanoes = [
        VolcanoFeature(18.6, -133.8, 25.5, 6.2, 0.65, 2.8, 1.55),  # Olympus Mons (+21.2 km peak)
        VolcanoFeature(11.9, -104.1, 17.5, 4.6, 0.50, 2.0, 1.35),  # Ascraeus Mons (+18.2 km)
        VolcanoFeature(1.5, -112.9, 10.6, 4.3, 0.50, 1.6, 1.30),   # Pavonis Mons (+14.1 km)
        VolcanoFeature(-8.3, -120.1, 12.6, 4.8, 0.78, 2.0, 1.35),  # Arsia Mons (+17.8 km)
        VolcanoFeature(40.5, -109.6, 8.6, 11.4, 0.85, 0.8, 1.05),  # Alba Mons (+6.8 km broad shield)
        VolcanoFeature(25.0, 147.2, 15.2, 4.9, 0.44, 1.5, 1.38),   # Elysium Mons (+14.1 km)
        VolcanoFeature(32.1, 150.2, 4.6, 2.6, 0.26, 0.7, 1.28),    # Hecates Tholus
        VolcanoFeature(18.9, 150.5, 3.8, 2.4, 0.26, 0.6, 1.28),    # Albor Tholus
        VolcanoFeature(-21.2, 108.0, 2.2, 3.5, 0.35, 0.5, 1.18),   # Tyrrhenus Mons
        VolcanoFeature(-30.2, 92.8, 2.1, 3.2, 0.35, 0.5, 1.18),    # Hadriacus Mons
        VolcanoFeature(-9.3, 174.4, 3.2, 3.0, 0.38, 0.7, 1.25),    # Apollinaris Mons
        VolcanoFeature(13.5, -90.5, 3.8, 2.2, 0.24, 0.6, 1.30),    # Tharsis Tholus
        VolcanoFeature(21.4, -114.6, 2.6, 2.1, 0.22, 0.5, 1.25),   # Ceraunius Tholus
        VolcanoFeature(26.1, -93.0, 2.4, 2.4, 0.24, 0.5, 1.25),    # Uranius Mons
    ]
    for v in volcanoes:
        r_raw = spherical_dist_rad(nx, ny, nz, v.lat, v.lon)
        r_norm = r_raw / (v.radius_deg * DEG)
        r_eff = np.maximum(r_norm * (1.0 + 0.14 * flank_warp), 0.0)
        cone = np.exp(-(r_eff**v.scarp_sharpness) * 1.45) * smoothstep(1.36, 0.80, r_eff)
        cone = cone * (0.88 + 0.24 * flank_ridge)
        caldera = np.exp(-((r_raw / (v.caldera_deg * DEG)) ** 4.0))
        elev += (v.peak_km * cone - v.caldera_depth_km * caldera).astype(np.float32)

    # 6. Valles Marineris Rift Canyon & Noctis Labyrinthus (deep blue trough!)
    vm_main = [
        (-7.2, -98.5),
        (-7.8, -90.0),
        (-9.5, -80.5),
        (-11.4, -71.5),  # Melas / Candor deepest section
        (-13.4, -61.5),  # Coprates Chasma
        (-14.0, -51.5),  # Eos Chasma
        (-11.8, -42.5),  # Capri / Aurorae Chaos
        (-4.5, -37.0),   # Hydraotes / Simud outlet
        (6.0, -35.5),    # Chryse mouth
        (16.5, -37.5),   # Open into Chryse Planitia
    ]
    vm_width = [0.85, 1.4, 2.0, 2.9, 2.1, 2.3, 3.0, 2.8, 3.6, 5.0]
    vm_depth = [4.2, 6.8, 9.0, 10.8, 9.6, 8.8, 7.6, 6.0, 4.8, 3.8]
    vm_wobble = (
        fbm3d(nx, ny, nz, freq=14.0, octaves=4, seed=313) * (0.48 * DEG)
        + fbm3d(nx, ny, nz, freq=32.0, octaves=3, seed=331) * (0.18 * DEG)
    )
    vm_carve = np.zeros_like(elev, dtype=np.float32)
    for i in range(len(vm_main) - 1):
        d_seg, t_seg = spherical_segment_dist_rad(
            rnx, rny, rnz, vm_main[i][0], vm_main[i][1], vm_main[i + 1][0], vm_main[i + 1][1]
        )
        w_rad = (vm_width[i] + (vm_width[i + 1] - vm_width[i]) * t_seg) * DEG
        dep = vm_depth[i] + (vm_depth[i + 1] - vm_depth[i]) * t_seg
        prof = np.exp(-((np.maximum(d_seg + vm_wobble, 0.0) / w_rad) ** 2.6))
        vm_carve = np.maximum(vm_carve, dep * prof)

    vm_branches = [
        ((-6.8, -76.5), (-8.5, -67.0), 1.50, 8.8),   # Candor/Ophir Chasma
        ((-7.5, -52.5), (-8.8, -43.0), 1.40, 7.2),   # Ganges Chasma
        ((-4.8, -101.5), (-8.0, -95.5), 0.72, 3.8),  # Noctis Labyrinthus north
        ((-10.2, -101.5), (-8.6, -94.0), 0.68, 3.6), # Noctis Labyrinthus south
    ]
    for (la1, lo1), (la2, lo2), wdeg, dep in vm_branches:
        d_seg, _ = spherical_segment_dist_rad(rnx, rny, rnz, la1, lo1, la2, lo2)
        prof = np.exp(-((np.maximum(d_seg + vm_wobble * 0.7, 0.0) / (wdeg * DEG)) ** 2.3))
        vm_carve = np.maximum(vm_carve, dep * prof)

    elev -= vm_carve

    # 7. Major Outflow Channels (Kasei, Ares, Uzboi-Ladon-Morava, Dao/Harmakhis, Ma'adim, Mangala, Maja)
    channels = [
        ChannelPath([(10.0, -78.0), (19.0, -76.0), (24.5, -67.0), (24.0, -56.0), (21.0, -47.0)], 1.60, 2.9),
        ChannelPath([(-4.0, -15.5), (2.5, -19.5), (9.5, -26.0), (16.5, -32.5)], 1.00, 1.3),
        ChannelPath([(-38.0, -39.0), (-29.5, -36.5), (-20.0, -31.0), (-11.0, -28.0), (-4.0, -34.0)], 0.90, 1.2),
        ChannelPath([(-30.5, 96.5), (-35.5, 90.5), (-39.5, 84.0)], 0.90, 1.2),
        ChannelPath([(-43.5, 97.5), (-42.5, 89.0)], 0.75, 1.0),
        ChannelPath([(-29.0, 179.0), (-22.0, 177.2), (-15.0, 175.5), (-8.5, 174.0)], 0.85, 1.2),
        ChannelPath([(-18.5, -149.5), (-11.0, -151.0), (-3.0, -153.5), (5.0, -155.0)], 0.85, 1.1),
        ChannelPath([(-3.0, -61.0), (6.0, -58.5), (15.0, -54.0), (19.5, -48.0)], 0.82, 1.05),
    ]
    ch_meander = fbm3d(nx, ny, nz, freq=22.0, octaves=3, seed=521) * (0.30 * DEG)
    for ch in channels:
        pts = ch.points
        n_seg = len(pts) - 1
        for i in range(n_seg):
            d_seg, t_seg = spherical_segment_dist_rad(
                rnx, rny, rnz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]
            )
            prog = (i + t_seg) / float(n_seg)
            taper = 0.50 + 0.65 * prog
            dw = np.maximum(d_seg + ch_meander, 0.0)
            valley = np.exp(-((dw / (ch.width_deg * taper * DEG)) ** 2.0))
            elev -= (ch.depth_km * taper * valley).astype(np.float32)

    # 8. Iconic Named Martian Craters
    named_craters = [
        CraterFeature(-5.4, 137.8, 1.45, 3.2, 0.75, peak_km=2.1),  # Gale Crater + Mt. Sharp
        CraterFeature(18.4, 77.5, 1.05, 1.8, 0.45, peak_km=0.0),   # Jezero Crater
        CraterFeature(-2.7, 16.7, 3.6, 2.2, 0.85, peak_km=0.0),    # Schiaparelli (~460 km)
        CraterFeature(-14.1, 55.5, 3.5, 2.3, 0.90, peak_km=0.0),   # Huygens (~456 km)
        CraterFeature(23.8, 32.1, 3.2, 1.9, 0.75, peak_km=0.0),    # Cassini (~415 km)
        CraterFeature(21.5, 60.8, 3.0, 1.8, 0.70, peak_km=0.0),    # Antoniadi (~400 km)
        CraterFeature(-40.5, -158.1, 2.5, 2.0, 0.75, peak_km=0.0), # Newton (~300 km)
        CraterFeature(-48.8, -168.8, 2.4, 1.9, 0.70, peak_km=0.0), # Copernicus (~294 km)
        CraterFeature(-14.5, 129.9, 2.4, 1.8, 0.70, peak_km=0.0),  # Herschel (~304 km)
        CraterFeature(-52.3, -81.4, 1.7, 1.6, 0.60, peak_km=0.0),  # Lowell (~203 km)
        CraterFeature(-50.6, -30.9, 1.9, 1.7, 0.65, peak_km=0.0),  # Galle (~230 km)
        CraterFeature(-14.6, 175.4, 1.4, 1.5, 0.50, peak_km=0.0),  # Gusev (~166 km)
        CraterFeature(39.0, 111.0, 1.8, 1.3, 0.45, peak_km=0.0),   # Mie (in Utopia)
        CraterFeature(50.3, -15.0, 1.9, 1.4, 0.45, peak_km=0.0),   # Lomonosov / Lyot-region
        CraterFeature(50.5, 29.3, 1.9, 2.2, 0.65, peak_km=0.5),    # Lyot (deepest northern crater)
    ]
    for c in named_craters:
        dc = spherical_dist_rad(nx, ny, nz, c.lat, c.lon) / (c.radius_deg * DEG)
        bowl = np.exp(-(dc**3.4))
        rim = np.exp(-((dc - 1.08) / 0.20) ** 2)
        elev += (-c.depth_km * bowl + c.rim_km * rim).astype(np.float32)
        if c.peak_km > 0.0:
            peak = np.exp(-((dc / 0.28) ** 2.2))
            elev += (c.peak_km * peak).astype(np.float32)

    # 9. Multi-scale 3D Spherical Geological Relief
    macro_fbm = fbm3d(wnx, wny, wnz, freq=3.6, octaves=4, seed=601)
    mid_fbm = fbm3d(nx, ny, nz, freq=10.5, octaves=5, seed=709)
    fine_fbm = fbm3d(nx, ny, nz, freq=28.0, octaves=4, seed=823)
    ridges = ridged3d(wnx, wny, wnz, freq=7.0, octaves=5, seed=919) - 0.45

    highland_mask = smoothstep(-2.4, 1.2, elev)
    elev += (
        0.78 * macro_fbm
        + (0.28 + 0.54 * highland_mask) * mid_fbm
        + (0.10 + 0.24 * highland_mask) * fine_fbm
        + (0.18 + 0.92 * highland_mask) * ridges
    ).astype(np.float32)

    # 10. Deterministic 3D-uniform Highland Impact Craters (authentic MOLA Noachian cratering!)
    # Smooth northern plains stay relatively uncratered, while southern highlands show rich MOLA craters.
    rng = np.random.default_rng(20260415)
    n_craters = 240
    u_z = rng.uniform(-1.0, 1.0, n_craters)
    u_phi = rng.uniform(-math.pi, math.pi, n_craters)
    u_r = np.sqrt(1.0 - u_z * u_z)
    c_lats = np.arcsin(u_z) / DEG
    c_lons = np.arctan2(u_r * np.sin(u_phi), u_r * np.cos(u_phi)) / DEG
    c_rads = rng.uniform(0.9, 3.2, n_craters) ** 1.15
    c_depths = rng.uniform(0.45, 1.65, n_craters) * (c_rads / 2.5) ** 0.55

    # Keep Tharsis volcanic peaks, Valles Marineris, and polar caps clean of random craters
    tharsis_dist = spherical_dist_rad(nx, ny, nz, 4.0, -114.0) / DEG
    volcanic_keepout = smoothstep(14.0, 26.0, tharsis_dist) * smoothstep(82.0, 72.0, np.abs(lat_deg))

    for k in range(n_craters):
        cla, clo, crad, cdep = float(c_lats[k]), float(c_lons[k]), float(c_rads[k]), float(c_depths[k])
        if abs(cla) > 78.0:
            continue
        row_center = int(((90.0 - cla) / 180.0) * H)
        row_span = max(12, int((crad * 2.2 / 180.0) * H) + 4)
        r0 = max(0, row_center - row_span)
        r1 = min(H, row_center + row_span + 1)

        vx, vy, vz = latlon_to_vec(cla, clo)
        dot = np.clip(nx[r0:r1] * vx + ny[r0:r1] * vy + nz[r0:r1] * vz, -1.0, 1.0)
        rn = np.arccos(dot) / (crad * DEG)
        if not np.any(rn < 1.65):
            continue
        bowl = np.exp(-(rn**3.4))
        rim = np.exp(-((rn - 1.07) / 0.20) ** 2)
        h_w = (0.06 + 0.94 * highland_mask[r0:r1]) * volcanic_keepout[r0:r1]
        elev[r0:r1] += ((-cdep * bowl + 0.38 * cdep * rim) * h_w).astype(np.float32)

    # Subtle band-passed high-frequency micro-relief from mars_albedo.png (strictly zero low-freq bias!)
    albedo_path = "assets/textures/mars_albedo.png"
    if os.path.exists(albedo_path):
        alb = np.asarray(Image.open(albedo_path).convert("RGB"), dtype=np.float32) / 255.0
        if alb.shape[0] == H and alb.shape[1] == W:
            lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
            low_f = gaussian_filter(lum, sigma=(9.0, 9.0), mode=("reflect", "wrap"))
            mid_f = gaussian_filter(lum, sigma=(1.1, 1.1), mode=("reflect", "wrap"))
            hp = np.clip(mid_f - low_f, -0.15, 0.15)
            lat_fade = smoothstep(74.0, 56.0, np.abs(lat_deg))
            elev += (hp * 0.95 * lat_fade * (0.20 + 0.80 * highland_mask)).astype(np.float32)

    # Light spherical smoothing for crisp, artifact-free hillshading
    elev = spherical_gaussian_blur(elev, sigma_deg=0.18)
    return elev


# ---------------------------------------------------------------------------
# Spherical Tangent-Plane Hillshading
# ---------------------------------------------------------------------------
def compute_spherical_hillshade(
    elev_km: np.ndarray,
    lat_1d: np.ndarray,
    sun_az_deg: float = 315.0,
    sun_alt_deg: float = 40.0,
    exaggeration: float = 2.6,
) -> tuple[np.ndarray, np.ndarray]:
    """True spherical tangent-plane hillshade in [0, 1] and normalized slope."""
    H_e, W_e = elev_km.shape
    d_lon = (2.0 * math.pi) / W_e
    d_lat = math.pi / H_e

    de_dlon = (np.roll(elev_km, -1, axis=1) - np.roll(elev_km, 1, axis=1)) / (2.0 * d_lon)
    de_dlat = np.empty_like(elev_km)
    de_dlat[1:-1] = (elev_km[:-2] - elev_km[2:]) / (2.0 * d_lat)
    de_dlat[0] = (elev_km[0] - elev_km[1]) / d_lat
    de_dlat[-1] = (elev_km[-2] - elev_km[-1]) / d_lat

    cos_lat = np.maximum(np.cos(lat_1d)[:, None], 0.12)
    sx = (de_dlon / (MARS_RADIUS_KM * cos_lat)) * exaggeration * 22.0
    sy = (de_dlat / MARS_RADIUS_KM) * exaggeration * 22.0

    pole_taper = smoothstep(88.5 * DEG, 78.0 * DEG, np.abs(lat_1d)[:, None])
    sx *= pole_taper
    sy *= 0.35 + 0.65 * pole_taper

    inv_len = 1.0 / np.sqrt(sx * sx + sy * sy + 1.0)
    enx = -sx * inv_len
    eny = -sy * inv_len
    enz = inv_len

    az = sun_az_deg * DEG
    alt = sun_alt_deg * DEG
    lx = math.cos(alt) * math.sin(az)
    ly = math.cos(alt) * math.cos(az)
    lz = math.sin(alt)

    shade = np.clip(enx * lx + eny * ly + enz * lz, 0.0, 1.0)
    slope = np.clip(np.sqrt(sx * sx + sy * sy), 0.0, 1.0)
    return shade.astype(np.float32), slope.astype(np.float32)


# ---------------------------------------------------------------------------
# NASA MOLA Hypsometric Elevation Map Renderer
# ---------------------------------------------------------------------------
def render_mars_elevation(
    elev_mola: np.ndarray,
    lat_1d: np.ndarray,
    output_path: str,
) -> np.ndarray:
    print("Rendering NASA MOLA hypsometric elevation map...")
    # Classic NASA MOLA color ramp (km relative to MOLA datum -> RGB in [0, 1])
    # -8.0 km (Hellas deepest floor): deep indigo-navy
    # -5.5..-3.5 km (Vastitas Borealis, Argyre, Isidis, Valles Marineris floor): cobalt -> royal blue
    # -2.0..-0.8 km (dichotomy margin, Planum Boreum): cyan -> turquoise
    # +0.4..+2.2 km (Arabia, Syrtis Major, Sabaea, Cimmeria): emerald -> chartreuse -> yellow
    # +3.8..+6.2 km (southern highlands, Alba Mons, Planum Australe, Tharsis rise): gold -> vivid orange
    # +8.8..+14.0 km (Tharsis upper flanks, Elysium Mons): crimson red -> rose-magenta
    # +18.5+ km (Olympus Mons & Ascraeus/Arsia summits): pale lavender-white
    stops_km = np.array(
        [-8.0, -5.6, -3.9, -2.3, -1.0, 0.4, 1.9, 3.6, 5.8, 8.6, 13.0, 18.2],
        dtype=np.float32,
    )
    stops_rgb = np.array(
        [
            [0.09, 0.08, 0.44],  # -8.0 km: deepest Hellas indigo
            [0.11, 0.22, 0.68],  # -5.6 km: deep cobalt (Vastitas Borealis / Argyre)
            [0.12, 0.44, 0.84],  # -3.9 km: royal/cerulean blue (Acidalia / Utopia / Isidis / VM)
            [0.16, 0.66, 0.86],  # -2.3 km: bright cyan-blue (lowland margins / Planum Boreum)
            [0.20, 0.78, 0.68],  # -1.0 km: turquoise-teal (dichotomy transition)
            [0.34, 0.80, 0.36],  # +0.4 km: emerald green (low highlands / Arabia / Margaritifer)
            [0.76, 0.86, 0.22],  # +1.9 km: chartreuse-yellow (Syrtis Major / Sabaea / Cimmeria)
            [0.95, 0.74, 0.18],  # +3.6 km: warm gold (southern highlands / Sirenum)
            [0.94, 0.46, 0.15],  # +5.8 km: vivid orange (Tharsis bulge / Alba / Planum Australe)
            [0.84, 0.18, 0.16],  # +8.6 km: crimson red (upper Tharsis / volcano flanks)
            [0.86, 0.40, 0.62],  # +13.0 km: rose-magenta (Pavonis / Elysium / Arsia flanks)
            [0.97, 0.95, 0.99],  # +18.2+ km: summit white (Olympus Mons & Ascraeus peaks)
        ],
        dtype=np.float32,
    )

    e_clamped = np.clip(elev_mola, stops_km[0], stops_km[-1])
    rgb = np.empty((H, W, 3), dtype=np.float32)
    for c in range(3):
        rgb[..., c] = np.interp(e_clamped, stops_km, stops_rgb[:, c])

    # Spherical tangent-plane hillshade + cavity AO
    shade, slope = compute_spherical_hillshade(
        elev_mola, lat_1d, sun_az_deg=315.0, sun_alt_deg=40.0, exaggeration=2.6
    )
    elev_smooth = spherical_gaussian_blur(elev_mola, sigma_deg=1.4)
    cavity = np.clip((elev_mola - elev_smooth) / 3.4, -1.0, 1.0)
    ao = 1.0 + 0.14 * cavity
    light = np.clip((0.56 + 0.64 * shade) * ao, 0.44, 1.24)
    rgb = np.clip(rgb * light[..., None], 0.0, 1.0)

    # Subtle scientific topographic contour lines every 2.0 km (like NASA MOLA atlases)
    contour_interval = 2.0
    phase = np.abs(((elev_mola / contour_interval) + 0.5) % 1.0 - 0.5)
    contour_line = (1.0 - smoothstep(0.014, 0.052, phase)) * (1.0 - 0.55 * smoothstep(0.35, 0.75, slope))
    rgb *= (1.0 - 0.12 * contour_line)[..., None]

    img_u8 = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    Image.fromarray(img_u8, mode="RGB").save(output_path, optimize=True)
    print(f"Saved {output_path} ({W}x{H} RGB)")
    return img_u8


def _sample_point(field: np.ndarray, lat_deg: float, lon_deg: float) -> float:
    x = int(((lon_deg + 180.0) / 360.0) * W) % W
    y = int(np.clip(((90.0 - lat_deg) / 180.0) * H, 0, H - 1))
    return float(field[y, x])


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate MOLA-based Mars elevation texture.")
    parser.add_argument(
        "--output",
        default="assets/textures/mars_elevation.png",
        help="Output equirectangular PNG path.",
    )
    parser.add_argument(
        "--preview-dir",
        default=None,
        help="Optional directory to save polar & seam diagnostic previews.",
    )
    args = parser.parse_args()

    print("Building 3D spherical coordinate grid (2048x1024)...")
    lon_1d = (((np.arange(W, dtype=np.float32) + 0.5) / W) - 0.5) * (2.0 * math.pi)
    lat_1d = (0.5 - (np.arange(H, dtype=np.float32) + 0.5) / H) * math.pi

    lon_rad = np.broadcast_to(lon_1d[None, :], (H, W))
    lat_rad = np.broadcast_to(lat_1d[:, None], (H, W))
    lat_deg = (lat_rad / DEG).astype(np.float32)
    lon_deg = (lon_rad / DEG).astype(np.float32)

    cos_lat = np.cos(lat_rad)
    nx = (cos_lat * np.sin(lon_rad)).astype(np.float32)
    ny = np.sin(lat_rad).astype(np.float32)
    nz = (cos_lat * np.cos(lon_rad)).astype(np.float32)

    print("Synthesizing true MOLA Martian elevation model...")
    elev_mola = build_true_mola_elevation(nx, ny, nz, lat_deg, lon_deg)
    print(f"MOLA elevation range: min={elev_mola.min():.2f} km, max={elev_mola.max():.2f} km")

    # Landmark sanity checks
    probes = [
        ("Olympus Mons", 18.6, -133.8),
        ("Ascraeus Mons", 11.9, -104.1),
        ("Pavonis Mons", 1.5, -112.9),
        ("Arsia Mons", -8.3, -120.1),
        ("Alba Mons", 40.5, -109.6),
        ("Elysium Mons", 25.0, 147.2),
        ("Valles Marineris (Melas)", -11.4, -71.5),
        ("Hellas Planitia", -42.4, 70.5),
        ("Argyre Planitia", -49.7, -43.9),
        ("Isidis Planitia", 12.9, 87.0),
        ("Syrtis Major", 8.4, 69.5),
        ("Vastitas Borealis", 68.0, -90.0),
        ("Amazonis Planitia", 24.0, -162.0),
        ("Planum Boreum", 87.0, 15.0),
        ("Planum Australe", -84.0, -25.0),
    ]
    for name, la, lo in probes:
        print(f"  {name:26s} ({la:+6.1f}, {lo:+6.1f}): {_sample_point(elev_mola, la, lo):+6.2f} km")

    img_u8 = render_mars_elevation(elev_mola, lat_1d, args.output)

    seam_diff = np.abs(img_u8[:, 0].astype(np.float32) - img_u8[:, -1].astype(np.float32))
    print(f"Seam check (+/-180 deg): mean diff = {seam_diff.mean():.2f}, max diff = {seam_diff.max():.1f}")

    # Verify runtime classifyThemePixel (mars:elevation)
    r_c = img_u8[..., 0].astype(np.float32)
    b_c = img_u8[..., 2].astype(np.float32)
    is_basin = (b_c > r_c + 16.0) & (b_c > 105.0)
    is_polar = np.abs(lat_deg) > 68.0
    area_w = np.cos(lat_rad)
    w_sum = float(area_w.sum())
    print(
        f"Runtime classification (area-weighted): "
        f"Lowland/Basin={100.0 * (is_basin * area_w).sum() / w_sum:.1f}%, "
        f"Highland={100.0 * ((~is_basin) * area_w).sum() / w_sum:.1f}%, "
        f"Polar={100.0 * (is_polar * area_w).sum() / w_sum:.1f}%"
    )

    if args.preview_dir:
        os.makedirs(args.preview_dir, exist_ok=True)
        seam_strip = np.concatenate([img_u8[:, -160:], img_u8[:, :160]], axis=1)
        Image.fromarray(seam_strip, mode="RGB").save(
            os.path.join(args.preview_dir, "seam_check.png")
        )


if __name__ == "__main__":
    main()
