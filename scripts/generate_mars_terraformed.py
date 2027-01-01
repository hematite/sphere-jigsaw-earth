#!/usr/bin/env python3
"""
Generate a high-fidelity, MOLA-accurate, 3D-spherically filtered Mars Terraformed
equirectangular texture (assets/textures/mars_terraformed.png, 2048x1024 RGB PNG).

Pipeline overview:
  1. True 3D unit-sphere coordinates (nx, ny, nz) matching src/earthMap.ts:
       lon in [-pi, +pi], lat in [-pi/2, +pi/2]
       nx = cos(lat)*sin(lon), ny = sin(lat), nz = cos(lat)*cos(lon)
  2. MOLA-faithful macro-topography (in km relative to MOLA datum):
       - Crustal dichotomy (Vastitas Borealis northern ocean vs southern highlands)
       - Major northern basins (Acidalia, Chryse, Utopia, Arcadia, Amazonis, Isidis)
       - Southern impact basins (Hellas Planitia, Argyre Planitia) with organic rims
       - Tharsis bulge, Olympus Mons, Tharsis Montes (Ascraeus/Pavonis/Arsia),
         Alba Mons promontory, Elysium Rise (Elysium Mons, Hecates, Albor),
         Syrtis Major volcanic highland
       - Valles Marineris rift fjord & Noctis Labyrinthus
       - Meandering outflow channels & river valleys (Kasei, Ares/Tiu/Simud,
         Uzboi-Ladon-Morava, Dao/Harmakhis, Ma'adim, Mangala, Maja)
       - Crater-smoothed highland relief preserving iconic craters (Gale, Jezero,
         Schiaparelli, Huygens)
  3. Multi-octave 3D-spherical shoreline erosion, depth-driven continental shelf
     & abyssal bathymetry (100% compatible with src/earthMap.ts runtime
     ocean/land/polar classification).
  4. Physically motivated climate & biome synthesis (latitude temperature,
     lapse-rate altitude cooling, maritime + lake-effect + riparian moisture,
     rain-shadow aridity, polar ice caps Planum Boreum & Planum Australe,
     irregular snow-capped volcanic peaks).
  5. True spherical tangent-plane hillshading & cavity shading with zero polar
     pinching and zero +/-180° longitude seam.

Usage:
  python3 scripts/generate_mars_terraformed.py [--preview-dir .gemini/mars_preview]
"""

from __future__ import annotations

import argparse
import math
import os
from dataclasses import dataclass
from typing import Sequence

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

W = 2048
H = 1024
DEG = math.pi / 180.0

# Terraformed sea level in km relative to MOLA datum (~ -1.85 km yields the
# iconic Borealis Ocean + Hellas/Argyre seas + Valles Marineris fjord)
SEA_LEVEL_KM = -1.85


# ---------------------------------------------------------------------------
# Fast vectorized 3D value noise & fBm on unit-sphere coordinates (nx, ny, nz)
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


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def lerp(a: np.ndarray | float, b: np.ndarray | float, t: np.ndarray | float) -> np.ndarray:
    return a + (b - a) * t


# ---------------------------------------------------------------------------
# Spherical geometry primitives (zero distortion at poles and +/-180° seam)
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
    """
    Latitude-compensated separable spherical blur on an equirectangular grid.
    Uses exact horizontal wrap around +/-180° + polar azimuthal disk isotropic pass.
    """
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


def spherical_coastal_distance_deg(mask: np.ndarray) -> np.ndarray:
    """
    Spherical great-circle distance (in degrees) from the boundary of `mask`.
    Uses horizontal wrap padding and azimuthal polar disk EDT for |lat| > 62°.
    """
    H_m, W_m = mask.shape
    pad = W_m // 4
    padded = np.concatenate([mask[:, -pad:], mask, mask[:, :pad]], axis=1)
    deg_per_px = 180.0 / H_m
    edt_px = distance_transform_edt(padded)[:, pad : pad + W_m].astype(np.float32)

    lat_rows = (0.5 - (np.arange(H_m, dtype=np.float32) + 0.5) / H_m) * math.pi
    cos_lat = np.cos(lat_rows)[:, None]
    dist_deg = edt_px * deg_per_px * np.sqrt(0.5 + 0.5 * cos_lat * cos_lat)

    disk_size = 512
    max_colat_deg = 32.0
    max_colat = max_colat_deg * DEG
    deg_per_disk_px = (2.0 * max_colat_deg) / (disk_size - 1)
    coords = np.linspace(-max_colat, max_colat, disk_size, dtype=np.float32)
    gx, gy = np.meshgrid(coords, coords)
    r = np.sqrt(gx * gx + gy * gy)
    theta = np.arctan2(gx, gy)
    lon_grid = (((np.arange(W_m, dtype=np.float32) + 0.5) / W_m) - 0.5) * (2.0 * math.pi)
    mask_f = mask.astype(np.float32)

    for hemi in (1, -1):
        lat_disk = hemi * (0.5 * math.pi - np.minimum(r, max_colat))
        lon_disk = theta if hemi == 1 else -theta
        disk_mask = _sample_equirect_2d(mask_f, lat_disk, lon_disk) > 0.5
        disk_edt = distance_transform_edt(disk_mask).astype(np.float32) * deg_per_disk_px

        rows = np.where((lat_rows >= 62.0 * DEG) if hemi == 1 else (lat_rows <= -62.0 * DEG))[0]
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
            disk_edt[y0, x0] * (1.0 - fx) * (1.0 - fy)
            + disk_edt[y0, x0 + 1] * fx * (1.0 - fy)
            + disk_edt[y0 + 1, x0] * (1.0 - fx) * fy
            + disk_edt[y0 + 1, x0 + 1] * fx * fy
        )
        w = smoothstep(62.0 * DEG, 72.0 * DEG, np.abs(lat_sub))
        dist_deg[rows] = lerp(dist_deg[rows], sampled, w)

    return dist_deg


# ---------------------------------------------------------------------------
# Stage 2: MOLA-faithful Martian Elevation Model (km relative to datum)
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
    caldera_depth_km: float = 1.4
    scarp_sharpness: float = 1.35


@dataclass(frozen=True)
class BasinFeature:
    lat: float
    lon: float
    depth_km: float
    rx_deg: float
    ry_deg: float
    angle_deg: float = 0.0
    rim_km: float = 1.35


@dataclass(frozen=True)
class ChannelPath:
    points: Sequence[tuple[float, float]]
    width_deg: float
    depth_km: float
    river_strength: float = 1.0



def build_mola_elevation(
    nx: np.ndarray,
    ny: np.ndarray,
    nz: np.ndarray,
    lat_deg: np.ndarray,
    lon_deg: np.ndarray,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Build MOLA-accurate Martian elevation (km), plus:
      - `river_mask`: continuous [0, 1] channel/river intensity for hydrography
      - `volcano_mask`: continuous [0, 1] volcanic edifice mask for alpine rock/snow
    """
    # Domain-warped 3D unit-sphere coordinates for organic tectonic/coastal shapes
    wx = fbm3d(nx, ny, nz, freq=2.6, octaves=4, seed=11) * 0.13
    wy = fbm3d(nx, ny, nz, freq=2.6, octaves=4, seed=29) * 0.13
    wz = fbm3d(nx, ny, nz, freq=2.6, octaves=4, seed=47) * 0.13
    wnx, wny, wnz = nx + wx, ny + wy, nz + wz
    wlen = np.sqrt(wnx * wnx + wny * wny + wnz * wnz) + 1e-8
    wnx, wny, wnz = wnx / wlen, wny / wlen, wnz / wlen

    # Medium-scale domain warp for meandering rivers & eroded coastlines
    rwx = fbm3d(nx, ny, nz, freq=9.5, octaves=4, seed=131) * 0.042
    rwy = fbm3d(nx, ny, nz, freq=9.5, octaves=4, seed=157) * 0.042
    rwz = fbm3d(nx, ny, nz, freq=9.5, octaves=4, seed=179) * 0.042
    rnx, rny, rnz = nx + rwx, ny + rwy, nz + rwz
    rlen = np.sqrt(rnx * rnx + rny * rny + rnz * rnz) + 1e-8
    rnx, rny, rnz = rnx / rlen, rny / rlen, rnz / rlen

    # 1. Global Hemispheric Dichotomy (tilted north-south crustal step)
    lon_rad = lon_deg * DEG
    dichotomy_lat = (
        11.0
        + 17.0 * np.cos(lon_rad - 28.0 * DEG)
        + 9.5 * np.cos(2.0 * (lon_rad + 68.0 * DEG))
        - 8.5 * np.exp(-((lon_deg + 36.0) / 22.0) ** 2)
        - 10.5 * np.exp(-((lon_deg - 95.0) / 24.0) ** 2)
        - 7.5 * np.exp(-(((lon_deg + 175.0 + 180.0) % 360.0 - 180.0) / 28.0) ** 2)
        + 8.5 * fbm3d(wnx, wny, wnz, freq=2.6, octaves=4, seed=71)
    )
    north_factor = smoothstep(-9.0, 13.0, lat_deg - dichotomy_lat)
    elev = lerp(2.05, -3.75, north_factor).astype(np.float32)

    # Gradual pole-to-pole MOLA slope (southern highlands rise gently toward South Pole)
    elev += (-0.85 * ny + 0.30 * (ny * ny)).astype(np.float32)

    # 2. Broad Regional Plateaus, Lowland Sub-Basins & Continents
    # Evaluated on gently domain-warped coordinates so continents/peninsulas look organic
    regional_features = [
        # --- Northern Ocean Sub-basins ---
        GaussianFeature(74.0, -90.0, -1.40, 38.0, 16.0, 0.0, 2.2),    # Vastitas Borealis West
        GaussianFeature(74.0, 90.0, -1.35, 40.0, 16.0, 0.0, 2.2),     # Vastitas Borealis East
        GaussianFeature(48.0, -24.0, -1.95, 24.0, 18.0, -12.0, 2.4),  # Acidalia Planitia
        GaussianFeature(24.0, -39.0, -2.35, 16.0, 13.0, 18.0, 2.2),   # Chryse Planitia Gulf
        GaussianFeature(46.7, 117.5, -1.85, 28.0, 20.0, 8.0, 2.4),    # Utopia Planitia
        GaussianFeature(46.0, -172.0, -1.50, 26.0, 17.0, 0.0, 2.2),   # Arcadia Planitia
        GaussianFeature(22.0, -162.0, -1.55, 22.0, 16.0, -10.0, 2.2), # Amazonis Planitia
        # --- Tharsis Bulge & Southern Volcanic Plateaus (realistic heights, no fake mega-glacier) ---
        GaussianFeature(-3.0, -108.0, 4.60, 30.0, 26.0, 12.0, 2.0),   # Main Tharsis Bulge
        GaussianFeature(-15.0, -96.0, 2.45, 20.0, 14.0, -8.0, 2.1),   # Syria & Sinai Planum
        GaussianFeature(-26.0, -86.0, 1.85, 18.0, 14.0, 10.0, 2.1),   # Solis Planum
        GaussianFeature(-34.0, -95.0, 2.15, 20.0, 12.0, -15.0, 2.0),  # Thaumasia Highlands
        GaussianFeature(38.0, -72.0, 2.90, 16.5, 11.5, 22.0, 2.2),    # Tempe Terra Peninsula
        GaussianFeature(30.0, -104.0, 3.10, 14.0, 14.0, -15.0, 2.0),  # Alba-Tharsis Land Bridge
        GaussianFeature(14.0, -68.0, 2.20, 12.0, 10.0, 0.0, 2.2),     # Lunae Planum
        # --- Arabia, Syrtis, Sabaea, Cimmeria, Sirenum, Noachis ---
        GaussianFeature(22.0, 28.0, 1.85, 26.0, 17.0, -8.0, 2.2),     # Arabia Terra
        GaussianFeature(8.4, 69.5, 2.35, 11.0, 13.0, 8.0, 2.2),       # Syrtis Major Shield (LAND)
        GaussianFeature(-6.0, 42.0, 1.55, 22.0, 14.0, 5.0, 2.0),      # Terra Sabaea
        GaussianFeature(-32.0, 145.0, 1.65, 28.0, 16.0, -10.0, 2.0),  # Terra Cimmeria
        GaussianFeature(-35.0, -155.0, 1.95, 26.0, 15.0, 8.0, 2.0),   # Terra Sirenum
        GaussianFeature(-46.0, 15.0, 1.60, 26.0, 16.0, 0.0, 2.0),     # Noachis Terra
        GaussianFeature(-8.0, -25.0, 0.65, 16.0, 12.0, -15.0, 2.0),   # Margaritifer Terra
        GaussianFeature(-4.0, -168.0, 2.20, 18.0, 6.8, -6.0, 2.2),    # Medusae Fossae Ridge
        # --- Elysium Volcanic Island / Rise ---
        GaussianFeature(25.0, 148.0, 5.45, 15.5, 13.0, 15.0, 2.1),    # Elysium Rise
        # --- Planum Boreum & Planum Australe ---
        GaussianFeature(86.5, 15.0, 2.10, 8.5, 7.5, 20.0, 2.4),       # Planum Boreum basal plateau
        GaussianFeature(-83.0, -25.0, 2.55, 18.0, 16.0, 0.0, 2.2),    # Planum Australe
    ]
    for feat in regional_features:
        d = spherical_ellipse_dist_rad(
            wnx, wny, wnz, feat.lat, feat.lon, feat.rx_deg, feat.ry_deg, feat.angle_deg
        )
        elev += (feat.amp_km * np.exp(-(d**feat.power))).astype(np.float32)

    # 3. Major Impact Basins (Hellas, Argyre, Isidis) with Organic Eroded Rims
    basin_warp_noise = (
        0.11 * fbm3d(nx, ny, nz, freq=5.5, octaves=4, seed=211)
        + 0.045 * fbm3d(nx, ny, nz, freq=15.0, octaves=3, seed=227)
    )
    basins = [
        BasinFeature(-42.4, 70.5, -9.6, 19.5, 14.5, 10.0, rim_km=1.55),  # Hellas Planitia
        BasinFeature(-49.7, -43.9, -7.6, 12.2, 10.4, -12.0, rim_km=1.45),  # Argyre Planitia
        BasinFeature(12.9, 87.0, -4.6, 10.5, 9.2, 15.0, rim_km=0.80),    # Isidis Planitia
    ]
    for b in basins:
        d = spherical_ellipse_dist_rad(nx, ny, nz, b.lat, b.lon, b.rx_deg, b.ry_deg, b.angle_deg)
        d_warp = d + basin_warp_noise
        bowl = np.exp(-np.maximum(d_warp, 0.0) ** 3.0)
        rim = np.exp(-((d_warp - 1.18) / 0.25) ** 2)
        elev += (b.depth_km * bowl + b.rim_km * rim).astype(np.float32)

    # Open Isidis Planitia northeast into Utopia Planitia
    d_isidis_strait, _ = spherical_segment_dist_rad(rnx, rny, rnz, 15.0, 89.0, 29.0, 101.0)
    elev -= (2.8 * np.exp(-((d_isidis_strait / (6.8 * DEG)) ** 2))).astype(np.float32)

    # 4. Giant Shield Volcanoes with Organic Flank Ridges (never geometric circles)
    flank_ridge = ridged3d(nx, ny, nz, freq=16.0, octaves=4, seed=349)
    flank_warp = fbm3d(nx, ny, nz, freq=12.0, octaves=3, seed=367)
    volcanoes = [
        VolcanoFeature(18.6, -133.8, 17.2, 6.6, 0.62, 2.0, 1.45),  # Olympus Mons
        VolcanoFeature(11.9, -104.1, 11.4, 4.6, 0.48, 1.4, 1.30),  # Ascraeus Mons
        VolcanoFeature(1.5, -112.9, 9.2, 4.4, 0.48, 1.3, 1.28),    # Pavonis Mons
        VolcanoFeature(-8.3, -120.1, 11.0, 4.9, 0.72, 1.5, 1.32),  # Arsia Mons
        VolcanoFeature(40.5, -109.6, 5.2, 11.5, 0.85, 0.7, 1.00),  # Alba Mons (broad promontory)
        VolcanoFeature(25.0, 147.2, 10.6, 5.0, 0.42, 1.2, 1.35),   # Elysium Mons
        VolcanoFeature(32.1, 150.2, 4.2, 2.8, 0.25, 0.6, 1.25),    # Hecates Tholus
        VolcanoFeature(18.9, 150.5, 3.6, 2.5, 0.26, 0.6, 1.25),    # Albor Tholus
        VolcanoFeature(-21.2, 108.0, 2.4, 3.6, 0.35, 0.5, 1.15),   # Tyrrhenus Mons
        VolcanoFeature(-30.2, 92.8, 2.2, 3.3, 0.35, 0.5, 1.15),    # Hadriacus Mons
        VolcanoFeature(-9.3, 174.4, 2.8, 3.1, 0.36, 0.6, 1.22),    # Apollinaris Mons
    ]
    volcano_mask = np.zeros_like(elev, dtype=np.float32)
    for v in volcanoes:
        r_raw = spherical_dist_rad(nx, ny, nz, v.lat, v.lon)
        r_norm = r_raw / (v.radius_deg * DEG)
        # Warp flank radius organically so volcanic footprints & snowlines are irregular
        r_eff = np.maximum(r_norm * (1.0 + 0.16 * flank_warp), 0.0)
        cone = np.exp(-(r_eff**v.scarp_sharpness) * 1.45) * smoothstep(1.38, 0.82, r_eff)
        # Add subtle radial erosion gullies / volcanic ribs on the flanks
        cone = cone * (0.86 + 0.28 * flank_ridge)
        caldera = np.exp(-((r_raw / (v.caldera_deg * DEG)) ** 4.0))
        elev += (v.peak_km * cone - v.caldera_depth_km * caldera).astype(np.float32)
        volcano_mask = np.maximum(volcano_mask, np.clip(cone * 1.15, 0.0, 1.0))

    # 5. Valles Marineris Rift Fjord & Noctis Labyrinthus
    vm_main = [
        (-7.2, -98.5),
        (-7.8, -90.0),
        (-9.5, -80.5),
        (-11.4, -71.5),  # Melas / Candor widest section
        (-13.4, -61.5),  # Coprates Chasma
        (-14.0, -51.5),  # Eos Chasma
        (-11.8, -42.5),  # Capri / Aurorae Chaos
        (-4.5, -37.0),   # Hydraotes / Simud outlet
        (6.0, -35.5),    # Chryse mouth
        (16.5, -37.5),   # Open into Chryse Gulf
    ]
    vm_width = [0.85, 1.4, 2.1, 3.0, 2.2, 2.4, 3.1, 2.9, 3.9, 5.4]
    vm_depth = [3.8, 6.4, 8.5, 10.2, 9.2, 8.5, 7.4, 6.0, 4.9, 4.0]
    vm_wobble = (
        fbm3d(nx, ny, nz, freq=14.0, octaves=4, seed=313) * (0.52 * DEG)
        + fbm3d(nx, ny, nz, freq=32.0, octaves=3, seed=331) * (0.20 * DEG)
    )
    vm_carve = np.zeros_like(elev, dtype=np.float32)
    for i in range(len(vm_main) - 1):
        d_seg, t_seg = spherical_segment_dist_rad(
            rnx, rny, rnz, vm_main[i][0], vm_main[i][1], vm_main[i + 1][0], vm_main[i + 1][1]
        )
        w_rad = (vm_width[i] + (vm_width[i + 1] - vm_width[i]) * t_seg) * DEG
        dep = vm_depth[i] + (vm_depth[i + 1] - vm_depth[i]) * t_seg
        prof = np.exp(-((np.maximum(d_seg + vm_wobble, 0.0) / w_rad) ** 2.5))
        vm_carve = np.maximum(vm_carve, dep * prof)

    vm_branches = [
        ((-6.8, -76.5), (-8.5, -67.0), 1.55, 8.4),   # Candor/Ophir Chasma
        ((-7.5, -52.5), (-8.8, -43.0), 1.45, 7.0),   # Ganges Chasma
        ((-4.8, -101.5), (-8.0, -95.5), 0.75, 3.6),  # Noctis Labyrinthus north tributary
        ((-10.2, -101.5), (-8.6, -94.0), 0.70, 3.4), # Noctis Labyrinthus south tributary
    ]
    for (la1, lo1), (la2, lo2), wdeg, dep in vm_branches:
        d_seg, _ = spherical_segment_dist_rad(rnx, rny, rnz, la1, lo1, la2, lo2)
        prof = np.exp(-((np.maximum(d_seg + vm_wobble * 0.7, 0.0) / (wdeg * DEG)) ** 2.3))
        vm_carve = np.maximum(vm_carve, dep * prof)

    elev -= vm_carve

    # 6. Meandering Outflow Channels & River Systems
    # Evaluated on domain-warped (rnx, rny, rnz) with gentle valley carving & tapered widths
    # so rivers wind naturally instead of looking like straight carved rulers!
    channels = [
        # Kasei Valles (broad curved canyon/estuary around Lunae Planum into Chryse)
        ChannelPath(
            [(10.0, -78.0), (19.0, -76.0), (24.5, -67.0), (24.0, -56.0), (21.0, -47.0)],
            width_deg=1.65,
            depth_km=2.8,
            river_strength=0.95,
        ),
        # Ares Vallis (Margaritifer Terra -> Chryse)
        ChannelPath(
            [(-4.0, -15.5), (2.5, -19.5), (9.5, -26.0), (16.5, -32.5)],
            width_deg=1.05,
            depth_km=1.15,
            river_strength=0.88,
        ),
        # Uzboi-Ladon-Morava (Argyre Sea northward -> Margaritifer -> Chryse)
        ChannelPath(
            [(-38.0, -39.0), (-29.5, -36.5), (-20.0, -31.0), (-11.0, -28.0), (-4.0, -34.0)],
            width_deg=0.95,
            depth_km=1.05,
            river_strength=0.85,
        ),
        # Dao & Harmakhis Valles (draining Hesperia / Hadriacus into Hellas Sea)
        ChannelPath(
            [(-30.5, 96.5), (-35.5, 90.5), (-39.5, 84.0)],
            width_deg=0.95,
            depth_km=1.10,
            river_strength=0.82,
        ),
        ChannelPath(
            [(-43.5, 97.5), (-42.5, 89.0)],
            width_deg=0.80,
            depth_km=0.90,
            river_strength=0.75,
        ),
        # Ma'adim Vallis (Terra Cimmeria -> Gusev bay)
        ChannelPath(
            [(-29.0, 179.0), (-22.0, 177.2), (-15.0, 175.5), (-8.5, 174.0)],
            width_deg=0.88,
            depth_km=1.05,
            river_strength=0.82,
        ),
        # Mangala Valles (Terra Sirenum -> Amazonis Sea)
        ChannelPath(
            [(-18.5, -149.5), (-11.0, -151.0), (-3.0, -153.5), (5.0, -155.0)],
            width_deg=0.88,
            depth_km=1.00,
            river_strength=0.80,
        ),
        # Maja Valles (Juventae Chasma -> Chryse)
        ChannelPath(
            [(-3.0, -61.0), (6.0, -58.5), (15.0, -54.0), (19.5, -48.0)],
            width_deg=0.85,
            depth_km=0.95,
            river_strength=0.75,
        ),
        # Arabia Terra watershed draining north into Acidalia / Borealis
        ChannelPath(
            [(9.0, 22.5), (18.5, 16.5), (27.5, 11.5), (36.5, 8.5)],
            width_deg=0.85,
            depth_km=0.85,
            river_strength=0.74,
        ),
        # Sabaea -> Isidis watershed
        ChannelPath(
            [(-10.0, 56.0), (-2.0, 64.5), (5.0, 73.5), (11.5, 79.0)],
            width_deg=0.80,
            depth_km=0.80,
            river_strength=0.70,
        ),
        # Noachis -> Hellas western watershed
        ChannelPath(
            [(-44.0, 32.0), (-43.0, 44.0), (-42.5, 53.0)],
            width_deg=0.90,
            depth_km=0.90,
            river_strength=0.76,
        ),
    ]

    river_meander = fbm3d(nx, ny, nz, freq=22.0, octaves=3, seed=521) * (0.35 * DEG)
    river_mask = np.zeros_like(elev, dtype=np.float32)
    for ch in channels:
        pts = ch.points
        n_seg = len(pts) - 1
        for i in range(n_seg):
            d_seg, t_seg = spherical_segment_dist_rad(
                rnx, rny, rnz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]
            )
            # Progress from headwater (0) to mouth (1)
            prog = (i + t_seg) / float(n_seg)
            taper = 0.45 + 0.75 * prog
            dw = np.maximum(d_seg + river_meander, 0.0)
            valley = np.exp(-((dw / (ch.width_deg * taper * DEG)) ** 2.0))
            elev -= (ch.depth_km * taper * valley).astype(np.float32)
            # Delicate winding river ribbon inside the valley
            ribbon = (
                np.exp(-((dw / (ch.width_deg * 0.16 * taper * DEG)) ** 2.2))
                * ch.river_strength
                * (0.55 + 0.45 * prog)
            )
            river_mask = np.maximum(river_mask, ribbon.astype(np.float32))

    # 7. Preserved Iconic Craters (Gale, Jezero, Schiaparelli, Huygens)
    d_gale = spherical_dist_rad(nx, ny, nz, -5.4, 137.8)
    gale_bowl = np.exp(-((d_gale / (1.55 * DEG)) ** 3.2))
    gale_peak = np.exp(-((d_gale / (0.42 * DEG)) ** 2.2))
    elev += (-3.2 * gale_bowl + 2.0 * gale_peak).astype(np.float32)

    d_jezero = spherical_dist_rad(nx, ny, nz, 18.4, 77.5)
    elev -= (2.2 * np.exp(-((d_jezero / (1.15 * DEG)) ** 3.0))).astype(np.float32)

    for cla, clo, cr in ((-2.7, 16.7, 2.3), (-14.1, 55.5, 2.2)):
        dc = spherical_dist_rad(nx, ny, nz, cla, clo) / (cr * DEG)
        elev += (-1.25 * np.exp(-(dc**3.2)) + 0.65 * np.exp(-((dc - 1.12) / 0.22) ** 2)).astype(
            np.float32
        )

    # 8. Multi-scale 3D Spherical Geological Relief & Fractal Shoreline Erosion
    macro_fbm = fbm3d(wnx, wny, wnz, freq=3.6, octaves=4, seed=601)
    mid_fbm = fbm3d(nx, ny, nz, freq=10.5, octaves=5, seed=709)
    fine_fbm = fbm3d(nx, ny, nz, freq=28.0, octaves=4, seed=823)
    ridges = ridged3d(wnx, wny, wnz, freq=7.0, octaves=5, seed=919) - 0.45

    highland_roughness = smoothstep(-2.6, 1.4, elev)
    # Extra coastal fractal erosion right around sea level for authentic bays, peninsulas & islets
    coastal_band = np.exp(-(((elev - SEA_LEVEL_KM) / 2.2) ** 2))
    coastal_erosion = (
        0.95 * fbm3d(rnx, rny, rnz, freq=12.0, octaves=5, seed=881)
        + 0.42 * fbm3d(nx, ny, nz, freq=30.0, octaves=4, seed=887)
    ) * coastal_band

    # Subtle submerged ocean-floor ridges & abyssal bathymetry for puzzle texture in Borealis Ocean
    abyss_mask = smoothstep(-1.4, -3.2, elev)
    ocean_bathy = (
        0.85 * fbm3d(wnx, wny, wnz, freq=5.2, octaves=4, seed=941)
        + 0.45 * (ridged3d(nx, ny, nz, freq=9.0, octaves=4, seed=953) - 0.45)
    ) * abyss_mask

    elev += (
        0.95 * macro_fbm
        + (0.45 + 0.58 * highland_roughness) * mid_fbm
        + (0.16 + 0.28 * highland_roughness) * fine_fbm
        + (0.30 + 1.10 * highland_roughness) * ridges
        + coastal_erosion
        + ocean_bathy
    ).astype(np.float32)

    # Subtle crater-smoothed high-frequency geological texture from mars_albedo.png
    # Strictly band-passed so dark/bright albedo blotches NEVER bias macro elevation
    albedo_path = "assets/textures/mars_albedo.png"
    if os.path.exists(albedo_path):
        alb = np.asarray(Image.open(albedo_path).convert("RGB"), dtype=np.float32) / 255.0
        if alb.shape[0] == H and alb.shape[1] == W:
            lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
            low_f = gaussian_filter(lum, sigma=(10.0, 10.0), mode=("reflect", "wrap"))
            mid_f = gaussian_filter(lum, sigma=(1.2, 1.2), mode=("reflect", "wrap"))
            hp = np.clip(mid_f - low_f, -0.16, 0.16)
            lat_fade = smoothstep(74.0, 56.0, np.abs(lat_deg))
            elev += (hp * 1.05 * lat_fade * (0.20 + 0.80 * highland_roughness)).astype(np.float32)

    # Light spherical smoothing to remove harsh sub-pixel noise while preserving sharp coastlines
    elev = spherical_gaussian_blur(elev, sigma_deg=0.22)

    return elev, river_mask, volcano_mask


# ---------------------------------------------------------------------------
# Stage 3–5: Bathymetry, Climate/Biomes, Polar Caps & Spherical Hillshading
# ---------------------------------------------------------------------------
def compute_spherical_hillshade(
    elev_km: np.ndarray,
    lat_rad: np.ndarray,
    sun_az_deg: float = 315.0,
    sun_alt_deg: float = 38.0,
    exaggeration: float = 2.6,
) -> tuple[np.ndarray, np.ndarray]:
    """True spherical tangent-plane hillshade in [0, 1] and normalized slope."""
    H_e, W_e = elev_km.shape
    d_lon = (2.0 * math.pi) / W_e
    d_lat = math.pi / H_e
    mars_radius_km = 3389.5

    de_dlon = (np.roll(elev_km, -1, axis=1) - np.roll(elev_km, 1, axis=1)) / (2.0 * d_lon)
    de_dlat = np.empty_like(elev_km)
    de_dlat[1:-1] = (elev_km[:-2] - elev_km[2:]) / (2.0 * d_lat)
    de_dlat[0] = (elev_km[0] - elev_km[1]) / d_lat
    de_dlat[-1] = (elev_km[-2] - elev_km[-1]) / d_lat

    cos_lat = np.maximum(np.cos(lat_rad)[:, None], 0.12)
    sx = (de_dlon / (mars_radius_km * cos_lat)) * exaggeration * 22.0
    sy = (de_dlat / mars_radius_km) * exaggeration * 22.0

    pole_taper = smoothstep(88.5 * DEG, 78.0 * DEG, np.abs(lat_rad)[:, None])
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


def generate_mars_terraformed(output_path: str, preview_dir: str | None = None) -> None:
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

    print("Synthesizing MOLA-accurate Martian elevation & hydrography...")
    elev, river_mask, volcano_mask = build_mola_elevation(nx, ny, nz, lat_deg, lon_deg)

    rel_elev = elev - SEA_LEVEL_KM
    is_ocean = rel_elev <= 0.0
    is_land = ~is_ocean

    print("Computing spherical coastal distances (shelf & maritime moisture)...")
    ocean_dist_deg = spherical_coastal_distance_deg(is_ocean)
    land_dist_deg = spherical_coastal_distance_deg(is_land)

    # -----------------------------------------------------------------------
    # OCEAN COLORING (Depth-driven Continental Shelf + Abyssal Bathymetry)
    # Guarantees b > r + 14 and b > g - 12 for 100% src/earthMap.ts accuracy
    # -----------------------------------------------------------------------
    depth_km = np.maximum(-rel_elev, 0.0)
    shelf_depth = np.clip(depth_km / 2.4, 0.0, 1.0)
    shelf_prox = np.clip(ocean_dist_deg / 1.8, 0.0, 1.0)
    # Primarily bathymetry-driven so broad shallow basins (Chryse, Isidis, Amazonis)
    # have wide turquoise shelves while steep cliffs (Olympus, Valles Marineris, Hellas)
    # drop swiftly into deep cobalt-navy
    deep_t = np.clip(0.76 * shelf_depth + 0.24 * shelf_prox, 0.0, 1.0)
    deep_t = smoothstep(0.0, 1.0, deep_t)

    c_surf = np.array([0.15, 0.60, 0.72], dtype=np.float32)     # crisp coastal turquoise
    c_shelf = np.array([0.10, 0.45, 0.68], dtype=np.float32)    # continental shelf cyan-blue
    c_mid = np.array([0.07, 0.28, 0.55], dtype=np.float32)      # open sea azure-cobalt
    c_abyss = np.array([0.035, 0.145, 0.37], dtype=np.float32)  # deep abyssal navy

    t1 = smoothstep(0.0, 0.20, deep_t)[..., None]
    t2 = smoothstep(0.16, 0.60, deep_t)[..., None]
    t3 = smoothstep(0.54, 1.0, deep_t)[..., None]
    ocean_rgb = lerp(c_surf, c_shelf, t1)
    ocean_rgb = lerp(ocean_rgb, c_mid, t2)
    ocean_rgb = lerp(ocean_rgb, c_abyss, t3)

    # Bathymetric underwater relief (subtle seamounts & basins give puzzle pieces landmarks)
    bathy_shade, _ = compute_spherical_hillshade(
        np.minimum(elev, SEA_LEVEL_KM), lat_1d, exaggeration=2.1
    )
    ocean_rgb *= (0.82 + 0.28 * bathy_shade)[..., None]

    # -----------------------------------------------------------------------
    # CLIMATE & BIOME SYNTHESIS (Temperature + Moisture + Altitude)
    # -----------------------------------------------------------------------
    print("Computing climate zones, biomes & polar ice caps...")
    abs_lat = np.abs(lat_deg)
    clim_macro = fbm3d(nx, ny, nz, freq=2.8, octaves=4, seed=1013)
    clim_mid = fbm3d(nx, ny, nz, freq=7.5, octaves=4, seed=1049)
    micro_tex = fbm3d(nx, ny, nz, freq=24.0, octaves=4, seed=1103)

    lat_temp = np.cos(lat_rad) ** 1.12
    alt_km = np.maximum(rel_elev, 0.0)
    temp = np.clip(lat_temp - alt_km * 0.044 + 0.06 * clim_macro, 0.0, 1.0)

    # Moisture: maritime coasts + Hellas/Argyre lake-effect + riparian valleys
    # + longitudinal monsoon/rain-shadow variations to break up flat zonal bands
    maritime = np.exp(-land_dist_deg / 16.5)
    subtrop_dry = (0.24 + 0.14 * clim_macro) * np.exp(-((abs_lat - 26.0) / 12.5) ** 2)
    tharsis_dry = 0.20 * smoothstep(4.5, 9.0, alt_km)
    riparian = np.clip(river_mask * 0.80, 0.0, 0.80)
    moisture = np.clip(
        0.24
        + 0.68 * maritime
        + riparian
        - subtrop_dry
        - tharsis_dry
        + 0.18 * clim_macro
        + 0.08 * clim_mid,
        0.0,
        1.0,
    )

    # Rich satellite-atlas biome palette (harmonized with earth_albedo & moon_terraformed)
    c_lush_forest = np.array([0.14, 0.41, 0.19], dtype=np.float32)   # deep coastal/equatorial forest
    c_temperate = np.array([0.27, 0.52, 0.23], dtype=np.float32)     # temperate woodland/meadow
    c_savanna = np.array([0.53, 0.58, 0.30], dtype=np.float32)       # warm savanna / steppe
    c_arid = np.array([0.74, 0.60, 0.41], dtype=np.float32)          # arid ochre plateau
    c_desert_red = np.array([0.70, 0.48, 0.34], dtype=np.float32)    # Martian terracotta desert
    c_taiga = np.array([0.17, 0.35, 0.22], dtype=np.float32)         # boreal pine forest
    c_tundra = np.array([0.44, 0.47, 0.36], dtype=np.float32)        # subpolar tundra
    c_alpine_rock = np.array([0.47, 0.40, 0.34], dtype=np.float32)   # basaltic volcanic rock
    c_snow = np.array([0.93, 0.96, 0.99], dtype=np.float32)          # alpine snow

    dry_base = lerp(c_desert_red, c_arid, smoothstep(0.0, 0.36, moisture + 0.12 * micro_tex)[..., None])
    semi_arid = lerp(dry_base, c_savanna, smoothstep(0.22, 0.52, moisture)[..., None])
    veg_green = lerp(c_temperate, c_lush_forest, smoothstep(0.55, 0.88, moisture)[..., None])
    warm_biome = lerp(semi_arid, veg_green, smoothstep(0.36, 0.70, moisture)[..., None])

    cold_veg = lerp(c_tundra, c_taiga, smoothstep(0.28, 0.68, moisture)[..., None])
    land_rgb = lerp(cold_veg, warm_biome, smoothstep(0.20, 0.50, temp)[..., None])

    land_rgb *= (0.92 + 0.16 * micro_tex)[..., None]

    # High-elevation alpine rock & volcanic flanks
    shade, slope = compute_spherical_hillshade(elev, lat_1d, exaggeration=2.7)
    rock_blend = np.clip(
        smoothstep(6.0, 10.5, alt_km) * 0.82
        + smoothstep(0.30, 0.62, slope) * 0.45
        + volcano_mask * smoothstep(5.0, 8.8, alt_km) * 0.40,
        0.0,
        0.92,
    )
    land_rgb = lerp(
        land_rgb, c_alpine_rock * (0.88 + 0.22 * micro_tex)[..., None], rock_blend[..., None]
    )

    # High-altitude snowline: crowns Olympus Mons, Tharsis Montes, Elysium Mons,
    # and highest Tharsis volcanic ridges without blanketing all of Solis Planum
    snow_noise = 1.15 * clim_mid + 0.55 * micro_tex
    snowline_km = 11.4 - 3.8 * (1.0 - np.cos(lat_rad)) + snow_noise
    alpine_snow = smoothstep(snowline_km - 1.0, snowline_km + 1.5, alt_km) * (
        1.0 - 0.42 * smoothstep(0.40, 0.82, slope)
    )
    land_rgb = lerp(land_rgb, c_snow, np.clip(alpine_snow, 0.0, 1.0)[..., None])

    # -----------------------------------------------------------------------
    # MEANDERING RIVERS & FERTILE RIPARIAN VALLEYS (on land pixels only)
    # -----------------------------------------------------------------------
    valley_green = smoothstep(0.08, 0.50, river_mask) * smoothstep(0.16, 0.45, temp)
    land_rgb = lerp(land_rgb, c_lush_forest * 0.94, (valley_green * 0.52)[..., None])

    river_water = smoothstep(0.55, 0.86, river_mask) * (1.0 - alpine_snow)
    c_river = np.array([0.12, 0.45, 0.66], dtype=np.float32)
    land_rgb = lerp(land_rgb, c_river, (river_water * 0.78)[..., None])

    # -----------------------------------------------------------------------
    # SPHERICAL HILLSHADING + AMBIENT CAVITY SHADING
    # -----------------------------------------------------------------------
    elev_smooth = spherical_gaussian_blur(elev, sigma_deg=1.6)
    cavity = np.clip((elev - elev_smooth) / 3.8, -1.0, 1.0)
    ao = 1.0 + 0.14 * cavity
    light = np.clip((0.58 + 0.60 * shade) * ao, 0.48, 1.22)
    land_rgb = np.clip(land_rgb * light[..., None], 0.0, 1.0)

    # -----------------------------------------------------------------------
    # COMPOSITE LAND + OCEAN + CRISP COASTLINE
    # -----------------------------------------------------------------------
    land_alpha = smoothstep(-0.07, 0.09, rel_elev)[..., None]
    rgb = lerp(ocean_rgb, land_rgb, land_alpha)

    # Subtle coastal foreshore highlight on warm/temperate coastlines
    shore_band = smoothstep(0.0, 0.35, land_dist_deg) * (1.0 - smoothstep(0.35, 1.15, land_dist_deg))
    warm_shore = np.array([0.62, 0.63, 0.42], dtype=np.float32)
    shore_w = shore_band * is_land * (1.0 - smoothstep(55.0, 72.0, abs_lat)) * 0.18
    rgb = lerp(rgb, warm_shore * light[..., None], shore_w[..., None])

    # -----------------------------------------------------------------------
    # POLAR ICE CAPS (3D Spherical Planum Boreum & Planum Australe)
    # -----------------------------------------------------------------------
    ice_edge_noise = (
        fbm3d(nx, ny, nz, freq=6.0, octaves=4, seed=1307) * 3.8
        + fbm3d(nx, ny, nz, freq=16.0, octaves=3, seed=1423) * 1.4
    )

    north_ice_lat = 77.5 + ice_edge_noise - 1.4 * is_land.astype(np.float32)
    north_cap = smoothstep(north_ice_lat - 1.6, north_ice_lat + 1.4, lat_deg)

    south_offset = 2.6 * np.cos(lon_rad + 25.0 * DEG)
    south_ice_lat = -71.8 + south_offset + ice_edge_noise + 0.50 * np.clip(alt_km - 2.0, 0.0, 4.0)
    south_cap = smoothstep(south_ice_lat + 1.6, south_ice_lat - 1.4, lat_deg)

    polar_cap = np.maximum(north_cap, south_cap)

    ice_relief = fbm3d(nx, ny, nz, freq=9.5, octaves=3, seed=1511)
    c_ice_bright = np.array([0.95, 0.97, 0.995], dtype=np.float32)
    c_ice_shadow = np.array([0.81, 0.88, 0.95], dtype=np.float32)
    ice_t = np.clip(0.55 + 0.35 * ice_relief + 0.15 * (shade - 0.5), 0.0, 1.0)
    ice_rgb = lerp(c_ice_shadow, c_ice_bright, ice_t[..., None])

    rgb = lerp(rgb, ice_rgb, polar_cap[..., None])

    img_u8 = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    Image.fromarray(img_u8, mode="RGB").save(output_path, optimize=True)
    print(f"Saved {output_path} ({W}x{H} RGB)")

    # Automated Quality Diagnostics
    seam_diff = np.abs(img_u8[:, 0].astype(np.float32) - img_u8[:, -1].astype(np.float32))
    print(
        f"Seam check (+/-180°): mean diff = {seam_diff.mean():.2f}, max diff = {seam_diff.max():.1f}"
    )

    r_c = img_u8[..., 0].astype(np.float32)
    g_c = img_u8[..., 1].astype(np.float32)
    b_c = img_u8[..., 2].astype(np.float32)
    lum = 0.2126 * r_c + 0.7152 * g_c + 0.0722 * b_c
    cls_ice = (abs_lat > 62.0) & (lum > 195.0) & (np.abs(r_c - b_c) < 30.0)
    cls_polar = (abs_lat > 68.0) | cls_ice
    cls_ocean = (~cls_ice) & (b_c > r_c + 14.0) & (b_c > g_c - 12.0)
    cls_land = ~cls_ocean
    area_w = np.cos(lat_rad)
    w_sum = float(area_w.sum())
    print(
        f"Runtime classification (area-weighted): "
        f"Ocean={100.0 * (cls_ocean * area_w).sum() / w_sum:.1f}%, "
        f"Land={100.0 * (cls_land * area_w).sum() / w_sum:.1f}%, "
        f"Polar={100.0 * (cls_polar * area_w).sum() / w_sum:.1f}%"
    )
    missed_ocean = is_ocean & (~cls_ocean) & (~cls_ice)
    print(
        f"Ocean classification accuracy (non-ice ocean pixels classified as ocean): "
        f"{100.0 * (1.0 - missed_ocean.sum() / max(1, (is_ocean & ~cls_ice).sum())):.2f}%"
    )

    if preview_dir:
        _save_diagnostic_previews(img_u8, preview_dir)


def _save_diagnostic_previews(img_u8: np.ndarray, preview_dir: str) -> None:
    os.makedirs(preview_dir, exist_ok=True)
    img_f = img_u8.astype(np.float32)

    size = 512
    coords = np.linspace(-1.0, 1.0, size, dtype=np.float32)
    gx, gy = np.meshgrid(coords, coords)
    r2 = gx * gx + gy * gy
    inside = r2 <= 1.0
    r = np.sqrt(np.minimum(r2, 1.0))
    colat = np.arcsin(r)
    theta = np.arctan2(gx, gy)

    for name, hemi in (("north_pole", 1), ("south_pole", -1)):
        lat_p = hemi * (0.5 * math.pi - colat)
        lon_p = theta if hemi == 1 else -theta
        out = np.zeros((size, size, 3), dtype=np.uint8)
        for c in range(3):
            ch = _sample_equirect_2d(img_f[..., c], lat_p, lon_p)
            ch[~inside] = 24
            out[..., c] = np.clip(np.round(ch), 0, 255).astype(np.uint8)
        Image.fromarray(out, mode="RGB").save(os.path.join(preview_dir, f"{name}.png"))

    seam_strip = np.concatenate([img_u8[:, -256:], img_u8[:, :256]], axis=1)
    Image.fromarray(seam_strip, mode="RGB").save(os.path.join(preview_dir, "seam_180.png"))
    print(f"Saved diagnostic previews to {preview_dir}/")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate MOLA-accurate Mars Terraformed texture.")
    parser.add_argument(
        "--output",
        default="assets/textures/mars_terraformed.png",
        help="Output equirectangular PNG path",
    )
    parser.add_argument(
        "--preview-dir",
        default="",
        help="Optional directory to write polar & +/-180° seam diagnostic previews",
    )
    args = parser.parse_args()
    generate_mars_terraformed(args.output, args.preview_dir or None)


if __name__ == "__main__":
    main()
