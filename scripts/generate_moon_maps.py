#!/usr/bin/env python3
"""
Generate LRO LOLA-accurate, 3D-spherically filtered Moon Elevation & Terraformed
equirectangular textures from a single unified selenographic elevation model:
  - assets/textures/moon_elevation.png    (2048x1024 RGB PNG, LOLA hypsometric relief)
  - assets/textures/moon_terraformed.png  (2048x1024 RGB PNG, LOLA-based terraformed globe)

Pipeline overview:
  1. True 3D unit-sphere coordinates (nx, ny, nz) matching src/earthMap.ts:
       lon in [-pi, +pi], lat in [-pi/2, +pi/2]
       nx = cos(lat)*sin(lon), ny = sin(lat), nz = cos(lat)*cos(lon)
  2. Unified LRO LOLA selenographic elevation model (in km relative to 1737.4 km datum):
       - Global nearside/farside crustal thickness dichotomy (+3..+6 km farside highlands,
         Selenean Summit ~+10 km vs low Procellarum KREEP Terrane)
       - Nearside maria & basins: Oceanus Procellarum, Mare Imbrium, Sinus Iridum,
         Mare Serenitatis, Mare Tranquillitatis, Mare Crisium, Mare Fecunditatis,
         Mare Nectaris, Mare Nubium, Mare Humorum, Mare Frigoris, Mare Vaporum,
         Mare Smythii, Mare Marginis, Mare Australe, Mare Humboldtianum
       - Farside & limb mega-basins: South Pole-Aitken Basin (SPA, deepest ~-8.5 km,
         seamlessly crossing +/-180 deg), Mare Orientale (concentric Cordillera & Rook
         rings), Mare Moscoviense, Apollo Basin, Hertzsprung, Korolev, Mendeleev,
         Schrodinger
       - Major lunar mountain arcs: Montes Apenninus, Caucasus, Carpatus, Alpes,
         Jura, Haemus, Taurus, Rupes Altai, Cordillera, Rook
       - Iconic craters & plateaus: Copernicus, Tycho, Kepler, Aristarchus Plateau,
         Plato, Grimaldi, Clavius, Petavius, Giordano Bruno, Tsiolkovskiy (with central
         peak), Archimedes, Eratosthenes, Theophilus, Langrenus, Gassendi
  3. Elevation Map (moon_elevation.png):
       - Preserves sharp crater rims, mountain arcs, multi-ring basins & highland detail
       - NASA LRO LOLA scientific hypsometric color ramp + spherical tangent-plane
         hillshade + subtle elevation contours
  4. Terraformed Map (moon_terraformed.png):
       - Derived directly from the LOLA elevation model (same pipeline as Mars Terraformed)
       - Smooths small noisy crater speckles while retaining major basins, mountain arcs,
         and iconic landmark craters
       - Multi-octave 3D fractal shoreline erosion, depth-driven continental shelf &
         abyssal bathymetry, meandering highland river networks, physically motivated
         climate biomes, snow-capped peaks, and 3D spherical polar ice caps
       - 100% compatible with src/earthMap.ts runtime classification & MOON_TERRAFORMED_LANDMARKS

Usage:
  python3 scripts/generate_moon_maps.py [--preview-dir .gemini/moon_preview]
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
MOON_RADIUS_KM = 1737.4

# Terraformed sea level in km relative to LOLA 1737.4 km datum:
# Floods Oceanus Procellarum, Imbrium, Serenitatis, Tranquillitatis, Crisium,
# Fecunditatis, Nectaris, Nubium, Humorum, Frigoris, Moscoviense, Plato, Grimaldi,
# Tsiolkovskiy, Orientale central sea, and South Pole-Aitken inland sea.
SEA_LEVEL_KM = -1.45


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


def spherical_coastal_distance_deg(mask: np.ndarray) -> np.ndarray:
    """Spherical great-circle distance (deg) from boundary of `mask` with polar disk EDT."""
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
# Stage 2: Unified LRO LOLA Lunar Elevation Model (km relative to 1737.4 km)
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
class BasinFeature:
    lat: float
    lon: float
    depth_km: float
    rx_deg: float
    ry_deg: float
    angle_deg: float = 0.0
    rim_km: float = 1.2
    bowl_power: float = 3.2
    rim_pos: float = 1.16
    rim_width: float = 0.22


@dataclass(frozen=True)
class CraterFeature:
    lat: float
    lon: float
    radius_deg: float
    depth_km: float
    rim_km: float
    peak_km: float = 0.0
    ray_strength: float = 0.0


@dataclass(frozen=True)
class MountainArc:
    points: Sequence[tuple[float, float]]
    width_deg: float
    height_km: float


@dataclass(frozen=True)
class ChannelPath:
    points: Sequence[tuple[float, float]]
    width_deg: float
    depth_km: float
    river_strength: float = 1.0


def build_lola_elevation(
    nx: np.ndarray,
    ny: np.ndarray,
    nz: np.ndarray,
    lat_deg: np.ndarray,
    lon_deg: np.ndarray,
) -> dict[str, np.ndarray]:
    """
    Build the unified LRO LOLA-faithful lunar elevation model (in km) and return:
      - `elev_lola`: Full-precision LOLA elevation for the Elevation Map (crisp craters & rims)
      - `elev_terra_base`: Crater-speckle-smoothed LOLA elevation for Terraforming
      - `river_mask`: Continuous [0, 1] highland river network for Terraforming
      - `mountain_mask`: Continuous [0, 1] major lunar mountain ranges (Apennines, Caucasus, etc.)
      - `ray_mask`: Subtle bright-ejecta / alpine highlight mask for Tycho, Copernicus, Aristarchus, Giordano Bruno
    """
    # Gentle 3D domain warp for organic geological boundaries
    wx = fbm3d(nx, ny, nz, freq=2.8, octaves=4, seed=17) * 0.085
    wy = fbm3d(nx, ny, nz, freq=2.8, octaves=4, seed=37) * 0.085
    wz = fbm3d(nx, ny, nz, freq=2.8, octaves=4, seed=59) * 0.085
    wnx, wny, wnz = nx + wx, ny + wy, nz + wz
    wlen = np.sqrt(wnx * wnx + wny * wny + wnz * wnz) + 1e-8
    wnx, wny, wnz = wnx / wlen, wny / wlen, wnz / wlen

    # Medium-scale domain warp for meandering rivers & organic shorelines
    rwx = fbm3d(nx, ny, nz, freq=10.0, octaves=4, seed=139) * 0.040
    rwy = fbm3d(nx, ny, nz, freq=10.0, octaves=4, seed=163) * 0.040
    rwz = fbm3d(nx, ny, nz, freq=10.0, octaves=4, seed=191) * 0.040
    rnx, rny, rnz = nx + rwx, ny + rwy, nz + rwz
    rlen = np.sqrt(rnx * rnx + rny * rny + rnz * rnz) + 1e-8
    rnx, rny, rnz = rnx / rlen, rny / rlen, rnz / rlen

    # 1. Global Nearside–Farside Crustal Asymmetry (LOLA ~1.9 km center-of-figure offset)
    # Nearside (+Z) is lower, Farside (-Z) is elevated thick anorthositic crust.
    # Also includes slight equatorial-to-polar flattening/highland bulge.
    elev = (
        0.55
        - 2.25 * nz
        - 0.45 * nx
        - 0.35 * (ny * ny)
        + 0.75 * np.maximum(-nz, 0.0) * (1.0 - 0.35 * ny * ny)
    ).astype(np.float32)

    # 2. Broad Selenographic Provinces & Regional Highlands / Maria Lowlands
    regional_features = [
        # --- Farside Megahighlands (Selenean Summit & northern/equatorial farside crest) ---
        GaussianFeature(12.0, -152.0, 3.25, 34.0, 26.0, 12.0, 2.0),   # Farside Highlands Core
        GaussianFeature(5.4, -158.6, 2.45, 9.5, 8.2, 0.0, 2.0),       # Selenean Summit crest (~+9.8 km)
        GaussianFeature(22.0, 175.0, 2.65, 32.0, 24.0, -10.0, 2.0),   # Northern Farside Highlands
        GaussianFeature(38.0, 115.0, 2.35, 28.0, 22.0, 15.0, 2.0),    # NE Farside Highlands (Giordano Bruno region)
        GaussianFeature(-10.0, 112.0, 1.95, 22.0, 20.0, 0.0, 2.0),    # Eastern Farside Highlands
        GaussianFeature(15.0, -110.0, 2.10, 22.0, 22.0, -8.0, 2.0),   # Western Farside Highlands
        # --- Southern Nearside Highlands (Tycho / Clavius / Descartes / Altai / Petavius) ---
        GaussianFeature(-44.0, 8.0, 2.65, 34.0, 22.0, -8.0, 2.0),     # Southern Nearside Highlands
        GaussianFeature(-58.0, -18.0, 2.00, 24.0, 16.0, 5.0, 2.0),    # Clavius / Maginus Highlands
        GaussianFeature(-14.0, 16.0, 1.55, 13.0, 12.0, 0.0, 2.2),     # Descartes / Central Highlands
        GaussianFeature(-26.0, 62.0, 1.95, 13.0, 11.0, 0.0, 2.2),     # Petavius / SE Limb Highlands
        GaussianFeature(14.0, 47.0, 1.85, 6.2, 9.5, 10.0, 2.2),       # Highland barrier separating Crisium
        GaussianFeature(6.0, 74.0, 1.75, 12.0, 16.0, 0.0, 2.2),       # Eastern Limb Highlands (between Crisium & Smythii)
        # --- Northern Imbrium / Frigoris Land Bridge (holds Plato Crater Lake) ---
        GaussianFeature(50.5, -10.0, 2.65, 19.5, 4.6, -4.0, 2.3),     # Plato / Montes Alpes northern ridge
        # --- Procellarum KREEP Terrane & Western Oceanus Procellarum ---
        GaussianFeature(18.4, -57.4, -2.55, 22.0, 26.0, -10.0, 2.4),  # Oceanus Procellarum West/Central
        GaussianFeature(36.0, -48.0, -2.05, 17.0, 15.0, 12.0, 2.3),   # Sinus Roris / Northern Procellarum
        GaussianFeature(-2.0, -48.0, -2.15, 17.0, 14.0, -15.0, 2.3),  # Southern Oceanus Procellarum
        GaussianFeature(6.0, -30.0, -1.95, 14.0, 11.0, 5.0, 2.2),     # Mare Insularum
        GaussianFeature(-11.0, -24.0, -1.85, 12.0, 9.5, -10.0, 2.2),  # Mare Cognitum
        GaussianFeature(-21.3, -16.6, -2.35, 14.0, 10.5, 8.0, 2.4),   # Mare Nubium
        # --- Mare Tranquillitatis & Mare Fecunditatis ---
        GaussianFeature(8.5, 31.4, -2.30, 14.5, 11.5, -18.0, 2.4),    # Mare Tranquillitatis
        GaussianFeature(-7.8, 51.3, -2.45, 10.5, 14.0, 12.0, 2.4),    # Mare Fecunditatis
        GaussianFeature(13.3, 3.6, -1.65, 8.0, 6.5, 0.0, 2.2),        # Mare Vaporum
        GaussianFeature(1.6, 1.0, -1.35, 6.5, 5.5, 0.0, 2.2),         # Sinus Medii
        # --- Mare Frigoris (elongated northern strait north of Imbrium & Serenitatis) ---
        GaussianFeature(57.5, 2.0, -2.65, 32.0, 4.4, -3.0, 2.5),      # Mare Frigoris Central/East
        GaussianFeature(56.5, -24.0, -2.15, 16.0, 4.5, 8.0, 2.4),     # Mare Frigoris West
        # --- Limb Maria ---
        GaussianFeature(-38.9, 93.0, -2.55, 14.0, 12.0, 10.0, 2.2),   # Mare Australe
        GaussianFeature(13.3, 86.5, -2.20, 7.5, 9.0, 0.0, 2.3),       # Mare Marginis
    ]
    for feat in regional_features:
        d = spherical_ellipse_dist_rad(
            wnx, wny, wnz, feat.lat, feat.lon, feat.rx_deg, feat.ry_deg, feat.angle_deg
        )
        elev += (feat.amp_km * np.exp(-(d**feat.power))).astype(np.float32)

    # 3. Major Impact Basins (SPA, Imbrium, Serenitatis, Crisium, Humorum, Nectaris,
    #    Moscoviense, Smythii, Humboldtianum, Apollo, Hertzsprung, Korolev, Mendeleev, Schrodinger)
    basin_warp = (
        0.085 * fbm3d(nx, ny, nz, freq=6.0, octaves=4, seed=223)
        + 0.035 * fbm3d(nx, ny, nz, freq=16.0, octaves=3, seed=241)
    )
    basins = [
        # --- South Pole-Aitken Basin (Giant Farside Southern Basin, crosses +/-180 deg!) ---
        BasinFeature(-53.0, 169.0, -7.85, 36.0, 31.0, -14.0, rim_km=2.05, bowl_power=2.6, rim_pos=1.18, rim_width=0.26),
        # Deepest inner trough of SPA (Antoniadi / Minkowski / Ingenii sub-lowland)
        BasinFeature(-59.5, -172.0, -2.35, 16.0, 13.5, 10.0, rim_km=0.35, bowl_power=2.4),
        # Apollo Basin (nested NE inside SPA, double ring -> crescent lake!)
        BasinFeature(-36.1, -151.8, -3.20, 8.6, 8.2, 0.0, rim_km=1.45, bowl_power=3.0, rim_pos=1.14, rim_width=0.20),
        # Schrodinger Basin (deep southern polar basin inside SPA)
        BasinFeature(-75.0, 132.4, -2.60, 5.2, 5.0, 0.0, rim_km=1.15, bowl_power=3.2),
        # --- Nearside Circular Maria Basins ---
        BasinFeature(32.8, -15.6, -3.35, 17.8, 16.2, -8.0, rim_km=1.75, bowl_power=3.4, rim_pos=1.14, rim_width=0.20),  # Mare Imbrium
        BasinFeature(44.1, -31.6, -2.35, 5.2, 4.6, 25.0, rim_km=1.45, bowl_power=3.2, rim_pos=1.16, rim_width=0.20),    # Sinus Iridum
        BasinFeature(28.0, 17.5, -3.35, 10.8, 10.4, 5.0, rim_km=1.45, bowl_power=3.4, rim_pos=1.15, rim_width=0.20),    # Mare Serenitatis
        BasinFeature(17.0, 59.1, -4.65, 8.8, 7.2, 6.0, rim_km=1.85, bowl_power=3.6, rim_pos=1.14, rim_width=0.19),      # Mare Crisium
        BasinFeature(-15.2, 34.6, -3.05, 6.8, 6.5, 0.0, rim_km=1.15, bowl_power=3.4, rim_pos=1.16, rim_width=0.20),     # Mare Nectaris
        BasinFeature(-24.4, -38.6, -3.15, 7.0, 6.8, 0.0, rim_km=1.20, bowl_power=3.4, rim_pos=1.16, rim_width=0.20),    # Mare Humorum
        BasinFeature(-1.7, 87.1, -4.05, 6.5, 6.2, 0.0, rim_km=1.25, bowl_power=3.4),                                    # Mare Smythii
        BasinFeature(56.9, 81.5, -3.20, 5.6, 5.4, 0.0, rim_km=1.15, bowl_power=3.4),                                    # Mare Humboldtianum
        # --- Farside Circular Basins ---
        BasinFeature(27.3, 147.9, -7.65, 6.4, 6.1, 0.0, rim_km=1.55, bowl_power=3.6, rim_pos=1.15, rim_width=0.20),     # Mare Moscoviense
        BasinFeature(1.4, -128.5, -3.35, 9.5, 9.2, 0.0, rim_km=1.35, bowl_power=3.0, rim_pos=1.15, rim_width=0.20),     # Hertzsprung
        BasinFeature(-4.0, -157.4, -3.20, 7.2, 7.0, 0.0, rim_km=1.40, bowl_power=3.2, rim_pos=1.15, rim_width=0.20),    # Korolev
        BasinFeature(5.4, 141.1, -2.95, 5.6, 5.4, 0.0, rim_km=1.15, bowl_power=3.2, rim_pos=1.16, rim_width=0.20),      # Mendeleev
    ]
    for b in basins:
        d = spherical_ellipse_dist_rad(nx, ny, nz, b.lat, b.lon, b.rx_deg, b.ry_deg, b.angle_deg)
        d_w = d + basin_warp
        bowl = np.exp(-np.maximum(d_w, 0.0) ** b.bowl_power)
        rim = np.exp(-((d_w - b.rim_pos) / b.rim_width) ** 2)
        elev += (b.depth_km * bowl + b.rim_km * rim).astype(np.float32)

    # Inner ring inside Apollo Basin (creates the signature crescent lake / double ring!)
    d_apollo = spherical_dist_rad(nx, ny, nz, -36.1, -151.8) / (8.4 * DEG)
    elev += (2.15 * np.exp(-((d_apollo - 0.52) / 0.14) ** 2)).astype(np.float32)

    # Open narrow natural straits between connected nearside maria
    straits = [
        ((18.5, 24.5), (14.5, 27.0), 3.6, 1.85),    # Serenitatis <-> Tranquillitatis strait
        ((24.0, -35.0), (29.0, -27.0), 6.2, 2.25),  # Procellarum <-> Imbrium western opening
        ((3.0, 41.0), (-2.0, 46.5), 4.2, 1.75),     # Tranquillitatis <-> Fecunditatis strait
        ((-5.5, 33.5), (-9.5, 34.5), 3.4, 1.50),    # Tranquillitatis <-> Nectaris strait
        ((-14.0, -37.0), (-18.0, -38.0), 3.8, 1.65),# Procellarum <-> Humorum opening
    ]
    for (la1, lo1), (la2, lo2), wdeg, dep in straits:
        ds, _ = spherical_segment_dist_rad(rnx, rny, rnz, la1, lo1, la2, lo2)
        elev -= (dep * np.exp(-((ds / (wdeg * DEG)) ** 2.2))).astype(np.float32)

    # 4. Mare Orientale (Iconic Concentric Multi-Ring Basin at -19.4, -92.8 with organic erosion)
    d_ori = spherical_dist_rad(nx, ny, nz, -19.4, -92.8) / DEG
    ori_warp = (
        1.15 * fbm3d(nx, ny, nz, freq=10.0, octaves=4, seed=277)
        + 0.45 * fbm3d(nx, ny, nz, freq=22.0, octaves=3, seed=283)
    )
    ori_mod = 0.70 + 0.55 * ridged3d(nx, ny, nz, freq=15.0, octaves=4, seed=293)
    do = np.maximum(d_ori + ori_warp, 0.0)
    ori_center = -4.85 * np.exp(-((do / 5.2) ** 3.4))
    ori_inner_rook = 1.85 * ori_mod * np.exp(-((do - 7.8) / 1.55) ** 2)
    ori_moat1 = -1.35 * np.exp(-((do - 10.1) / 1.40) ** 2)
    ori_outer_rook = 2.15 * ori_mod * np.exp(-((do - 12.2) / 1.65) ** 2)
    ori_moat2 = -0.95 * np.exp(-((do - 14.5) / 1.50) ** 2)
    ori_cordillera = 2.25 * ori_mod * np.exp(-((do - 16.8) / 1.95) ** 2)
    elev += (
        ori_center + ori_inner_rook + ori_moat1 + ori_outer_rook + ori_moat2 + ori_cordillera
    ).astype(np.float32)

    # 5. Major Lunar Mountain Ranges (Arcuate Basin Rim Ranges)
    mtn_ridge_tex = ridged3d(nx, ny, nz, freq=18.0, octaves=4, seed=317)
    mountain_arcs = [
        # Montes Apenninus (SE rim of Mare Imbrium — rises up to +5.5 km!)
        MountainArc([(15.0, -8.5), (18.5, -4.0), (22.0, 0.0), (26.2, 3.8)], width_deg=2.7, height_km=4.35),
        # Montes Caucasus (between Imbrium & Serenitatis)
        MountainArc([(30.5, 8.2), (35.5, 9.8), (41.0, 10.5)], width_deg=2.4, height_km=3.55),
        # Montes Carpatus (S rim of Mare Imbrium, north of Copernicus)
        MountainArc([(14.2, -29.5), (15.2, -23.0), (15.6, -15.5)], width_deg=2.1, height_km=2.45),
        # Montes Alpes (NE rim of Mare Imbrium)
        MountainArc([(42.5, 2.5), (46.8, -1.5), (50.8, -4.5)], width_deg=2.3, height_km=3.20),
        # Montes Jura (NW arc behind Sinus Iridum)
        MountainArc([(41.0, -39.0), (46.5, -36.5), (49.2, -31.0), (47.5, -25.0)], width_deg=1.8, height_km=2.55),
        # Montes Haemus (SW rim of Mare Serenitatis)
        MountainArc([(15.5, 19.5), (18.2, 13.5), (21.5, 8.5)], width_deg=2.0, height_km=2.35),
        # Montes Taurus (E rim of Mare Serenitatis)
        MountainArc([(22.0, 31.5), (28.5, 33.5), (34.0, 32.0)], width_deg=2.3, height_km=2.45),
        # Rupes Altai (SW scarp of Mare Nectaris)
        MountainArc([(-18.5, 21.0), (-24.0, 23.0), (-29.5, 27.5), (-32.0, 33.0)], width_deg=2.1, height_km=2.15),
    ]
    mountain_mask = np.zeros_like(elev, dtype=np.float32)
    for arc in mountain_arcs:
        pts = arc.points
        arc_h = np.zeros_like(elev, dtype=np.float32)
        for i in range(len(pts) - 1):
            ds, _ = spherical_segment_dist_rad(
                rnx, rny, rnz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]
            )
            prof = np.exp(-((ds / (arc.width_deg * DEG)) ** 2.1))
            arc_h = np.maximum(arc_h, prof)
        elev += (arc.height_km * arc_h * (0.72 + 0.56 * mtn_ridge_tex)).astype(np.float32)
        mountain_mask = np.maximum(mountain_mask, arc_h)

    # Also add Orientale mountain rings to mountain_mask
    ori_mtn = np.clip((ori_outer_rook + ori_cordillera) / 2.6, 0.0, 1.0)
    mountain_mask = np.maximum(mountain_mask, ori_mtn)

    # 6. Iconic Landmarked Craters & Plateaus (preserved in BOTH Elevation and Terraformed)
    iconic_craters = [
        # Copernicus (ring island in eastern Oceanus Procellarum!)
        CraterFeature(9.6, -20.1, radius_deg=2.15, depth_km=2.4, rim_km=3.45, peak_km=1.4, ray_strength=0.65),
        # Tycho (bright ray crater in southern highlands!)
        CraterFeature(-43.3, -11.2, radius_deg=1.85, depth_km=3.4, rim_km=2.75, peak_km=1.3, ray_strength=1.00),
        # Kepler (crater island west of Copernicus)
        CraterFeature(8.1, -38.0, radius_deg=1.15, depth_km=1.5, rim_km=2.65, peak_km=0.6, ray_strength=0.55),
        # Plato (dark flat-floored circular lake on northern land bridge of Imbrium!)
        CraterFeature(51.6, -9.3, radius_deg=1.95, depth_km=5.45, rim_km=1.65, peak_km=0.0, ray_strength=0.0),
        # Grimaldi (isolated deep oval lake in western highlands!)
        CraterFeature(-5.2, -68.3, radius_deg=2.95, depth_km=4.85, rim_km=1.35, peak_km=0.0, ray_strength=0.0),
        # Clavius (giant southern highland basin with green floor)
        CraterFeature(-58.4, -14.4, radius_deg=4.15, depth_km=3.40, rim_km=1.65, peak_km=0.0, ray_strength=0.0),
        # Tsiolkovskiy (deep farside crater lake with prominent central peak island!)
        CraterFeature(-20.4, 129.1, radius_deg=3.35, depth_km=7.40, rim_km=1.95, peak_km=4.55, ray_strength=0.0),
        # Petavius (SE highland crater with green rim and central peak)
        CraterFeature(-25.3, 60.4, radius_deg=3.05, depth_km=1.85, rim_km=1.75, peak_km=1.75, ray_strength=0.0),
        # Giordano Bruno (young bright-ray crater in NE farside highlands)
        CraterFeature(35.9, 102.9, radius_deg=1.15, depth_km=2.2, rim_km=2.15, peak_km=0.5, ray_strength=0.95),
        # Supporting landmark craters for authentic LOLA look
        CraterFeature(29.7, -4.0, radius_deg=1.55, depth_km=1.7, rim_km=1.85, peak_km=0.0),      # Archimedes
        CraterFeature(14.5, -11.3, radius_deg=1.15, depth_km=1.8, rim_km=1.90, peak_km=0.8),     # Eratosthenes
        CraterFeature(-11.4, 26.4, radius_deg=1.85, depth_km=2.8, rim_km=1.65, peak_km=1.2),     # Theophilus
        CraterFeature(-8.9, 61.0, radius_deg=2.25, depth_km=2.9, rim_km=1.55, peak_km=1.1),      # Langrenus
        CraterFeature(-17.5, -40.0, radius_deg=1.95, depth_km=1.6, rim_km=1.85, peak_km=0.9),    # Gassendi
        CraterFeature(-9.2, -1.8, radius_deg=2.65, depth_km=2.2, rim_km=1.20, peak_km=0.0),      # Ptolemaeus
        CraterFeature(-69.7, -172.0, radius_deg=2.55, depth_km=2.8, rim_km=1.25, peak_km=0.7),   # Antoniadi (deepest point in SPA)
    ]

    ray_mask = np.zeros_like(elev, dtype=np.float32)
    crater_warp = 0.09 * fbm3d(nx, ny, nz, freq=22.0, octaves=3, seed=389)
    for c in iconic_craters:
        d_raw = spherical_dist_rad(nx, ny, nz, c.lat, c.lon)
        r_rad = c.radius_deg * DEG
        rn = d_raw / r_rad
        rn_w = np.maximum(rn * (1.0 + crater_warp), 0.0)
        bowl = np.exp(-(rn_w**3.4))
        rim = np.exp(-((rn_w - 1.06) / 0.22) ** 2)
        elev += (-c.depth_km * bowl + c.rim_km * rim).astype(np.float32)
        if c.peak_km > 0.0:
            peak = np.exp(-((rn / 0.28) ** 2.2))
            elev += (c.peak_km * peak).astype(np.float32)
        if c.ray_strength > 0.0:
            # Subtle angular radial ray pattern using 3D ridged noise around crater
            ray_falloff = np.exp(-((rn / 3.4) ** 1.35)) * smoothstep(0.65, 1.15, rn)
            ray_pat = smoothstep(0.56, 0.86, ridged3d(nx, ny, nz, freq=19.0, octaves=3, seed=433))
            ray_mask = np.maximum(ray_mask, c.ray_strength * (0.45 * rim + 0.55 * ray_falloff * ray_pat))

    # Aristarchus Plateau (bright raised diamond/oval plateau island inside Oceanus Procellarum!)
    d_aris = spherical_ellipse_dist_rad(wnx, wny, wnz, 23.7, -47.4, 3.2, 2.6, angle_deg=-25.0)
    aris_plat = np.exp(-(d_aris**2.5))
    elev += (4.35 * aris_plat).astype(np.float32)
    ray_mask = np.maximum(ray_mask, 0.85 * aris_plat)

    # 7. Multi-Scale 3D Spherical Geological Relief
    macro_fbm = fbm3d(wnx, wny, wnz, freq=3.4, octaves=4, seed=607)
    mid_fbm = fbm3d(nx, ny, nz, freq=10.0, octaves=5, seed=719)
    fine_fbm = fbm3d(nx, ny, nz, freq=26.0, octaves=4, seed=829)
    ridges = ridged3d(wnx, wny, wnz, freq=7.5, octaves=5, seed=929) - 0.45

    highland_mask = smoothstep(-2.4, 1.2, elev)
    elev_macro = elev + (
        0.85 * macro_fbm
        + (0.35 + 0.55 * highland_mask) * mid_fbm
        + (0.12 + 0.25 * highland_mask) * fine_fbm
        + (0.20 + 0.85 * highland_mask) * ridges
    ).astype(np.float32)

    # 8. Extract strictly band-passed crater & micro-relief detail from moon_albedo.png
    # (never biases macro elevation; gives authentic lunar crater texture on Elevation map
    # and gentle geological micro-relief on Terraformed map)
    albedo_hp = np.zeros_like(elev_macro, dtype=np.float32)
    albedo_path = "assets/textures/moon_albedo.png"
    if os.path.exists(albedo_path):
        alb = np.asarray(Image.open(albedo_path).convert("RGB"), dtype=np.float32) / 255.0
        if alb.shape[0] == H and alb.shape[1] == W:
            lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
            low_f = gaussian_filter(lum, sigma=(12.0, 12.0), mode=("reflect", "wrap"))
            mid_f = gaussian_filter(lum, sigma=(1.1, 1.1), mode=("reflect", "wrap"))
            albedo_hp = np.clip(mid_f - low_f, -0.22, 0.22).astype(np.float32)

    lat_fade = smoothstep(76.0, 58.0, np.abs(lat_deg))

    # --- Branch A: Full-Precision LRO LOLA Elevation Field (with crisp procedural highland craters) ---
    elev_lola = elev_macro.copy()
    # Add deterministic 3D-uniform procedural medium craters on highlands (zero polar distortion!)
    rng = np.random.default_rng(20260401)
    n_craters = 260
    # Uniform points on unit sphere
    u_z = rng.uniform(-1.0, 1.0, n_craters)
    u_phi = rng.uniform(-math.pi, math.pi, n_craters)
    u_r = np.sqrt(1.0 - u_z * u_z)
    c_x = u_r * np.sin(u_phi)
    c_y = u_z
    c_z = u_r * np.cos(u_phi)
    c_lats = np.arcsin(c_y) / DEG
    c_lons = np.arctan2(c_x, c_z) / DEG
    c_rads = rng.uniform(1.1, 4.2, n_craters) ** 1.15
    c_depths = rng.uniform(0.55, 1.95, n_craters) * (c_rads / 3.0) ** 0.55

    # Only accumulate craters cleanly in highland zones (keep maria floors smoother like real LOLA)
    for k in range(n_craters):
        cla, clo, crad, cdep = float(c_lats[k]), float(c_lons[k]), float(c_rads[k]), float(c_depths[k])
        # Quick bounding-box check in equirectangular rows to keep runtime fast (~1s total!)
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
        rim = np.exp(-((rn - 1.06) / 0.20) ** 2)
        h_w = 0.18 + 0.82 * highland_mask[r0:r1]
        elev_lola[r0:r1] += ((-cdep * bowl + 0.42 * cdep * rim) * h_w).astype(np.float32)

    # Blend subtle band-passed albedo micro-relief into LOLA elevation
    elev_lola += (albedo_hp * 1.45 * lat_fade * (0.25 + 0.75 * highland_mask)).astype(np.float32)
    elev_lola = spherical_gaussian_blur(elev_lola, sigma_deg=0.18)

    # --- Branch B: Terraformed Base Elevation (crater-speckle smoothed + fractal coastline + rivers) ---
    elev_terra = spherical_gaussian_blur(elev_macro, sigma_deg=0.42)

    # Meandering highland river networks draining into lunar seas & inland basins
    channels = [
        # Apennine & Central Highlands -> Mare Imbrium / Mare Vaporum
        ChannelPath([(4.0, 10.0), (11.0, 7.5), (17.5, 4.0), (24.0, -1.0)], width_deg=0.95, depth_km=0.95, river_strength=0.84),
        # Southern Nearside Highlands -> Mare Nubium
        ChannelPath([(-48.0, -2.0), (-39.0, -6.5), (-30.0, -11.5), (-23.0, -14.5)], width_deg=1.05, depth_km=1.05, river_strength=0.86),
        # Southern Highlands -> Mare Nectaris
        ChannelPath([(-42.0, 26.0), (-32.0, 29.0), (-22.0, 32.5)], width_deg=0.90, depth_km=0.95, river_strength=0.82),
        # Eastern Highlands -> Mare Fecunditatis
        ChannelPath([(-26.0, 72.0), (-18.0, 64.0), (-11.0, 56.5)], width_deg=0.90, depth_km=0.95, river_strength=0.80),
        # NE Highlands -> Mare Crisium
        ChannelPath([(34.0, 76.0), (27.5, 69.5), (21.5, 64.0)], width_deg=0.85, depth_km=0.85, river_strength=0.78),
        # Western Highlands -> Oceanus Procellarum
        ChannelPath([(10.0, -92.0), (13.0, -82.0), (15.5, -72.0)], width_deg=0.95, depth_km=0.95, river_strength=0.80),
        # Northern Farside Highlands -> South Pole-Aitken Sea (West)
        ChannelPath([(-6.0, 146.0), (-17.0, 151.0), (-28.5, 156.5)], width_deg=1.15, depth_km=1.15, river_strength=0.86),
        # Northern Farside Highlands -> South Pole-Aitken Sea (East, crossing near 180)
        ChannelPath([(-8.0, -172.0), (-18.5, -169.0), (-29.0, -166.5)], width_deg=1.15, depth_km=1.15, river_strength=0.86),
        # Korolev / Farside Crest -> Apollo Basin / SPA
        ChannelPath([(-10.0, -142.0), (-20.0, -146.5), (-30.0, -150.0)], width_deg=1.00, depth_km=1.00, river_strength=0.82),
        # Eastern Farside Highlands -> Mare Moscoviense
        ChannelPath([(38.0, 168.0), (34.0, 160.0), (30.0, 153.5)], width_deg=0.85, depth_km=0.85, river_strength=0.78),
        # Northern Highlands -> Mare Frigoris
        ChannelPath([(70.0, -15.0), (64.0, -11.0), (58.5, -7.5)], width_deg=0.90, depth_km=0.85, river_strength=0.76),
        # Northern Highlands -> Mare Serenitatis
        ChannelPath([(46.0, 26.0), (39.0, 23.0), (33.5, 21.0)], width_deg=0.85, depth_km=0.85, river_strength=0.76),
    ]
    river_meander = fbm3d(nx, ny, nz, freq=22.0, octaves=3, seed=541) * (0.34 * DEG)
    river_mask = np.zeros_like(elev_terra, dtype=np.float32)
    for ch in channels:
        pts = ch.points
        n_seg = len(pts) - 1
        for i in range(n_seg):
            d_seg, t_seg = spherical_segment_dist_rad(
                rnx, rny, rnz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]
            )
            prog = (i + t_seg) / float(n_seg)
            taper = 0.45 + 0.75 * prog
            dw = np.maximum(d_seg + river_meander, 0.0)
            valley = np.exp(-((dw / (ch.width_deg * taper * DEG)) ** 2.0))
            elev_terra -= (ch.depth_km * taper * valley).astype(np.float32)
            ribbon = (
                np.exp(-((dw / (ch.width_deg * 0.16 * taper * DEG)) ** 2.2))
                * ch.river_strength
                * (0.55 + 0.45 * prog)
            )
            river_mask = np.maximum(river_mask, ribbon.astype(np.float32))

    # Multi-octave 3D fractal shoreline erosion around SEA_LEVEL_KM for bays, peninsulas & islets
    coastal_band = np.exp(-(((elev_terra - SEA_LEVEL_KM) / 1.9) ** 2))
    coastal_erosion = (
        0.78 * fbm3d(rnx, rny, rnz, freq=12.5, octaves=5, seed=883)
        + 0.34 * fbm3d(nx, ny, nz, freq=30.0, octaves=4, seed=907)
    ) * coastal_band

    # Subtle submerged ocean-floor bathymetry (mare wrinkle ridges & abyssal basins)
    abyss_mask = smoothstep(SEA_LEVEL_KM + 0.4, SEA_LEVEL_KM - 1.6, elev_terra)
    ocean_bathy = (
        0.65 * fbm3d(wnx, wny, wnz, freq=5.8, octaves=4, seed=947)
        + 0.38 * (ridged3d(nx, ny, nz, freq=9.5, octaves=4, seed=967) - 0.45)
    ) * abyss_mask

    elev_terra += (
        coastal_erosion
        + ocean_bathy
        + albedo_hp * 0.65 * lat_fade * (0.20 + 0.80 * highland_mask)
    ).astype(np.float32)
    elev_terra = spherical_gaussian_blur(elev_terra, sigma_deg=0.20)

    return {
        "elev_lola": elev_lola,
        "elev_terra": elev_terra,
        "river_mask": river_mask,
        "mountain_mask": mountain_mask,
        "ray_mask": ray_mask,
    }


# ---------------------------------------------------------------------------
# Spherical Tangent-Plane Hillshading
# ---------------------------------------------------------------------------
def compute_spherical_hillshade(
    elev_km: np.ndarray,
    lat_1d: np.ndarray,
    sun_az_deg: float = 315.0,
    sun_alt_deg: float = 38.0,
    exaggeration: float = 2.4,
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
    sx = (de_dlon / (MOON_RADIUS_KM * cos_lat)) * exaggeration * 12.5
    sy = (de_dlat / MOON_RADIUS_KM) * exaggeration * 12.5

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
# Output 1: LRO LOLA Hypsometric Elevation Map (moon_elevation.png)
# ---------------------------------------------------------------------------
def render_moon_elevation(
    elev_lola: np.ndarray,
    lat_1d: np.ndarray,
    output_path: str,
) -> np.ndarray:
    print("Rendering LRO LOLA hypsometric elevation map...")
    # NASA LRO LOLA color ramp (km -> RGB in [0, 1])
    # Deepest SPA (-8.5) -> indigo/blue -> cyan (maria -3.5..-1.5) -> emerald (-1..+0.5)
    # -> yellow (+1.8) -> orange (+3.5) -> vermilion/red (+5.5) -> magenta/white (+8.5+)
    stops_km = np.array(
        [-8.5, -6.2, -4.4, -2.8, -1.6, -0.5, 0.7, 2.0, 3.6, 5.4, 7.4, 9.6],
        dtype=np.float32,
    )
    stops_rgb = np.array(
        [
            [0.10, 0.09, 0.42],  # -8.5 km: deepest SPA indigo
            [0.13, 0.21, 0.65],  # -6.2 km: deep cobalt
            [0.13, 0.40, 0.80],  # -4.4 km: royal/cerulean blue (Crisium / deep Imbrium)
            [0.14, 0.62, 0.84],  # -2.8 km: bright cyan-blue (Maria)
            [0.19, 0.76, 0.72],  # -1.6 km: turquoise-teal (mare margins)
            [0.34, 0.80, 0.42],  # -0.5 km: emerald green
            [0.74, 0.86, 0.25],  # +0.7 km: chartreuse-yellow
            [0.95, 0.78, 0.20],  # +2.0 km: warm gold
            [0.94, 0.50, 0.16],  # +3.6 km: vivid orange (highlands / Apennines)
            [0.82, 0.20, 0.16],  # +5.4 km: crimson red (farside crest)
            [0.84, 0.42, 0.64],  # +7.4 km: rose-magenta
            [0.96, 0.94, 0.98],  # +9.6 km: summit pale white (Selenean Summit)
        ],
        dtype=np.float32,
    )

    e_clamped = np.clip(elev_lola, stops_km[0], stops_km[-1])
    rgb = np.empty((H, W, 3), dtype=np.float32)
    for c in range(3):
        rgb[..., c] = np.interp(e_clamped, stops_km, stops_rgb[:, c])

    # Spherical tangent-plane hillshade + cavity AO
    shade, slope = compute_spherical_hillshade(
        elev_lola, lat_1d, sun_az_deg=315.0, sun_alt_deg=40.0, exaggeration=2.5
    )
    elev_smooth = spherical_gaussian_blur(elev_lola, sigma_deg=1.4)
    cavity = np.clip((elev_lola - elev_smooth) / 3.2, -1.0, 1.0)
    ao = 1.0 + 0.14 * cavity
    light = np.clip((0.56 + 0.64 * shade) * ao, 0.44, 1.24)
    rgb = np.clip(rgb * light[..., None], 0.0, 1.0)

    # Subtle scientific topographic contour lines every 1.5 km (like MOLA/LOLA atlases)
    contour_interval = 1.5
    phase = np.abs(((elev_lola / contour_interval) + 0.5) % 1.0 - 0.5)
    # Scale line width inversely with local slope so contours stay crisp without muddying cliffs
    contour_line = (1.0 - smoothstep(0.015, 0.055, phase)) * (1.0 - 0.55 * smoothstep(0.35, 0.75, slope))
    rgb *= (1.0 - 0.13 * contour_line)[..., None]

    img_u8 = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    Image.fromarray(img_u8, mode="RGB").save(output_path, optimize=True)
    print(f"Saved {output_path} ({W}x{H} RGB)")
    return img_u8


# ---------------------------------------------------------------------------
# Output 2: LOLA-Based Terraformed Moon (moon_terraformed.png)
# ---------------------------------------------------------------------------
def render_moon_terraformed(
    elev: np.ndarray,
    river_mask: np.ndarray,
    mountain_mask: np.ndarray,
    ray_mask: np.ndarray,
    nx: np.ndarray,
    ny: np.ndarray,
    nz: np.ndarray,
    lat_1d: np.ndarray,
    lat_rad: np.ndarray,
    lon_rad: np.ndarray,
    lat_deg: np.ndarray,
    output_path: str,
) -> np.ndarray:
    print("Rendering LOLA-based Terraformed Moon map...")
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
    shelf_depth = np.clip(depth_km / 2.2, 0.0, 1.0)
    shelf_prox = np.clip(ocean_dist_deg / 1.9, 0.0, 1.0)
    deep_t = np.clip(0.75 * shelf_depth + 0.25 * shelf_prox, 0.0, 1.0)
    deep_t = smoothstep(0.0, 1.0, deep_t)

    c_surf = np.array([0.14, 0.60, 0.73], dtype=np.float32)     # crisp coastal turquoise
    c_shelf = np.array([0.09, 0.44, 0.69], dtype=np.float32)    # continental shelf cyan-blue
    c_mid = np.array([0.06, 0.27, 0.56], dtype=np.float32)      # open sea azure-cobalt
    c_abyss = np.array([0.032, 0.14, 0.37], dtype=np.float32)   # deep abyssal navy

    t1 = smoothstep(0.0, 0.20, deep_t)[..., None]
    t2 = smoothstep(0.16, 0.60, deep_t)[..., None]
    t3 = smoothstep(0.54, 1.0, deep_t)[..., None]
    ocean_rgb = lerp(c_surf, c_shelf, t1)
    ocean_rgb = lerp(ocean_rgb, c_mid, t2)
    ocean_rgb = lerp(ocean_rgb, c_abyss, t3)

    bathy_shade, _ = compute_spherical_hillshade(
        np.minimum(elev, SEA_LEVEL_KM), lat_1d, exaggeration=2.0
    )
    ocean_rgb *= (0.82 + 0.28 * bathy_shade)[..., None]

    # -----------------------------------------------------------------------
    # CLIMATE & BIOME SYNTHESIS (Temperature + Moisture + Altitude)
    # -----------------------------------------------------------------------
    abs_lat = np.abs(lat_deg)
    clim_macro = fbm3d(nx, ny, nz, freq=2.8, octaves=4, seed=1021)
    clim_mid = fbm3d(nx, ny, nz, freq=7.5, octaves=4, seed=1061)
    micro_tex = fbm3d(nx, ny, nz, freq=24.0, octaves=4, seed=1117)

    lat_temp = np.cos(lat_rad) ** 1.12
    alt_km = np.maximum(rel_elev, 0.0)
    temp = np.clip(lat_temp - alt_km * 0.052 + 0.06 * clim_macro, 0.0, 1.0)

    # Moisture: coastal oceans + SPA/Crisium/Moscoviense lake-effect + highland rivers
    # + subtropical & farside high-plateau aridity (gives authentic ochre highland interiors!)
    maritime = np.exp(-land_dist_deg / 18.5)
    subtrop_dry = (0.20 + 0.12 * clim_macro) * np.exp(-((abs_lat - 22.0) / 14.0) ** 2)
    highland_dry = 0.24 * smoothstep(3.2, 7.2, alt_km)
    riparian = np.clip(river_mask * 0.80, 0.0, 0.80)
    moisture = np.clip(
        0.26
        + 0.70 * maritime
        + riparian
        - subtrop_dry
        - highland_dry
        + 0.20 * clim_macro
        + 0.09 * clim_mid,
        0.0,
        1.0,
    )

    # Rich Earth-like satellite atlas palette (harmonized with earth_albedo & mars_terraformed)
    c_lush_forest = np.array([0.13, 0.42, 0.19], dtype=np.float32)   # deep coastal/lowland forest
    c_temperate = np.array([0.26, 0.53, 0.23], dtype=np.float32)     # temperate woodland/meadow
    c_savanna = np.array([0.52, 0.58, 0.30], dtype=np.float32)       # warm savanna / steppe
    c_ochre = np.array([0.75, 0.62, 0.40], dtype=np.float32)         # ochre lunar highland plateau
    c_arid_tan = np.array([0.69, 0.54, 0.36], dtype=np.float32)      # dry interior highland
    c_taiga = np.array([0.17, 0.36, 0.22], dtype=np.float32)         # boreal pine forest
    c_tundra = np.array([0.44, 0.48, 0.36], dtype=np.float32)        # subpolar tundra
    c_alpine_rock = np.array([0.48, 0.45, 0.41], dtype=np.float32)   # anorthositic alpine rock
    c_snow = np.array([0.93, 0.96, 0.99], dtype=np.float32)          # alpine snow

    dry_base = lerp(c_arid_tan, c_ochre, smoothstep(0.0, 0.38, moisture + 0.12 * micro_tex)[..., None])
    semi_arid = lerp(dry_base, c_savanna, smoothstep(0.22, 0.52, moisture)[..., None])
    veg_green = lerp(c_temperate, c_lush_forest, smoothstep(0.55, 0.88, moisture)[..., None])
    warm_biome = lerp(semi_arid, veg_green, smoothstep(0.35, 0.68, moisture)[..., None])

    cold_veg = lerp(c_tundra, c_taiga, smoothstep(0.28, 0.68, moisture)[..., None])
    land_rgb = lerp(cold_veg, warm_biome, smoothstep(0.20, 0.50, temp)[..., None])
    land_rgb *= (0.92 + 0.16 * micro_tex)[..., None]

    # High-elevation alpine rock & lunar mountain arcs (Apennines, Caucasus, Cordillera, Farside peaks)
    shade, slope = compute_spherical_hillshade(elev, lat_1d, exaggeration=2.5)
    rock_blend = np.clip(
        smoothstep(5.8, 9.2, alt_km) * 0.78
        + smoothstep(0.28, 0.60, slope) * 0.45
        + mountain_mask * smoothstep(2.6, 5.2, alt_km) * 0.46,
        0.0,
        0.90,
    )
    land_rgb = lerp(
        land_rgb, c_alpine_rock * (0.88 + 0.22 * micro_tex)[..., None], rock_blend[..., None]
    )

    # High-altitude snowline: crowns Selenean Summit ridges, highest Apennine peaks,
    # and Tycho/Aristarchus/Giordano Bruno accents without blanketing the equatorial farside
    snow_noise = 0.90 * clim_mid + 0.45 * micro_tex
    snowline_km = 9.8 - 2.6 * (1.0 - np.cos(lat_rad)) + snow_noise
    alpine_snow = smoothstep(snowline_km - 0.7, snowline_km + 1.1, alt_km) * (
        1.0 - 0.42 * smoothstep(0.40, 0.82, slope)
    )
    # Also dust the highest mountain-arc summits (Apennines / Caucasus / Cordillera)
    mtn_snow = mountain_mask * smoothstep(4.2, 6.2, alt_km + 0.6 * micro_tex) * 0.75
    ray_snow = np.clip(ray_mask * 0.72, 0.0, 0.78)
    total_snow = np.clip(np.maximum(np.maximum(alpine_snow, mtn_snow), ray_snow), 0.0, 1.0)
    land_rgb = lerp(land_rgb, c_snow, total_snow[..., None])

    # -----------------------------------------------------------------------
    # MEANDERING RIVERS & FERTILE RIPARIAN VALLEYS
    # -----------------------------------------------------------------------
    valley_green = smoothstep(0.08, 0.50, river_mask) * smoothstep(0.16, 0.45, temp)
    land_rgb = lerp(land_rgb, c_lush_forest * 0.94, (valley_green * 0.52)[..., None])

    river_water = smoothstep(0.55, 0.86, river_mask) * (1.0 - total_snow)
    c_river = np.array([0.12, 0.45, 0.66], dtype=np.float32)
    land_rgb = lerp(land_rgb, c_river, (river_water * 0.78)[..., None])

    # -----------------------------------------------------------------------
    # SPHERICAL HILLSHADING + AMBIENT CAVITY SHADING
    # -----------------------------------------------------------------------
    elev_smooth = spherical_gaussian_blur(elev, sigma_deg=1.5)
    cavity = np.clip((elev - elev_smooth) / 3.4, -1.0, 1.0)
    ao = 1.0 + 0.14 * cavity
    light = np.clip((0.58 + 0.60 * shade) * ao, 0.48, 1.22)
    land_rgb = np.clip(land_rgb * light[..., None], 0.0, 1.0)

    # -----------------------------------------------------------------------
    # COMPOSITE LAND + OCEAN + CRISP COASTLINE
    # -----------------------------------------------------------------------
    land_alpha = smoothstep(-0.07, 0.09, rel_elev)[..., None]
    rgb = lerp(ocean_rgb, land_rgb, land_alpha)

    shore_band = smoothstep(0.0, 0.35, land_dist_deg) * (1.0 - smoothstep(0.35, 1.15, land_dist_deg))
    warm_shore = np.array([0.62, 0.63, 0.42], dtype=np.float32)
    shore_w = shore_band * is_land * (1.0 - smoothstep(55.0, 72.0, abs_lat)) * 0.18
    rgb = lerp(rgb, warm_shore * light[..., None], shore_w[..., None])

    # -----------------------------------------------------------------------
    # POLAR ICE CAPS (3D Spherical North & South Lunar Ice Caps)
    # -----------------------------------------------------------------------
    ice_edge_noise = (
        fbm3d(nx, ny, nz, freq=6.0, octaves=4, seed=1319) * 3.6
        + fbm3d(nx, ny, nz, freq=16.0, octaves=3, seed=1433) * 1.3
    )

    north_ice_lat = 76.0 + ice_edge_noise - 1.2 * is_land.astype(np.float32)
    north_cap = smoothstep(north_ice_lat - 1.6, north_ice_lat + 1.4, lat_deg)

    south_ice_lat = -74.5 + ice_edge_noise + 0.45 * np.clip(alt_km - 1.5, 0.0, 3.5)
    south_cap = smoothstep(south_ice_lat + 1.6, south_ice_lat - 1.4, lat_deg)

    polar_cap = np.maximum(north_cap, south_cap)

    ice_relief = fbm3d(nx, ny, nz, freq=9.5, octaves=3, seed=1523)
    c_ice_bright = np.array([0.95, 0.97, 0.995], dtype=np.float32)
    c_ice_shadow = np.array([0.81, 0.88, 0.95], dtype=np.float32)
    ice_t = np.clip(0.55 + 0.35 * ice_relief + 0.15 * (shade - 0.5), 0.0, 1.0)
    ice_rgb = lerp(c_ice_shadow, c_ice_bright, ice_t[..., None])

    rgb = lerp(rgb, ice_rgb, polar_cap[..., None])

    img_u8 = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    Image.fromarray(img_u8, mode="RGB").save(output_path, optimize=True)
    print(f"Saved {output_path} ({W}x{H} RGB)")
    return img_u8


# ---------------------------------------------------------------------------
# Diagnostics & Landmark Consistency Audit
# ---------------------------------------------------------------------------
def _save_diagnostic_previews(img_u8: np.ndarray, preview_dir: str, prefix: str) -> None:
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
        Image.fromarray(out, mode="RGB").save(os.path.join(preview_dir, f"{prefix}_{name}.png"))

    seam_strip = np.concatenate([img_u8[:, -256:], img_u8[:, :256]], axis=1)
    Image.fromarray(seam_strip, mode="RGB").save(os.path.join(preview_dir, f"{prefix}_seam_180.png"))


def run_diagnostics(
    elev_lola: np.ndarray,
    elev_terra: np.ndarray,
    elev_u8: np.ndarray,
    terra_u8: np.ndarray,
    lat_rad: np.ndarray,
    lat_deg: np.ndarray,
) -> None:
    area_w = np.cos(lat_rad)
    w_sum = float(area_w.sum())
    abs_lat = np.abs(lat_deg)

    print(
        f"\n[LOLA Elevation] range = [{elev_lola.min():.2f}, {elev_lola.max():.2f}] km, "
        f"mean = {float((elev_lola * area_w).sum() / w_sum):.2f} km"
    )
    seam_e = np.abs(elev_u8[:, 0].astype(np.float32) - elev_u8[:, -1].astype(np.float32))
    print(f"[Elevation Seam +/-180 deg] mean diff = {seam_e.mean():.2f}, max diff = {seam_e.max():.1f}")

    # Elevation map runtime classification check (matches src/earthMap.ts)
    re, ge, be = elev_u8[..., 0].astype(np.float32), elev_u8[..., 1].astype(np.float32), elev_u8[..., 2].astype(np.float32)
    e_basin = (be > re + 16.0) & (be > 105.0)
    print(
        f"[Elevation Runtime Classification] Lowland/Basin={100.0 * (e_basin * area_w).sum() / w_sum:.1f}%, "
        f"Highland={100.0 * ((~e_basin) * area_w).sum() / w_sum:.1f}%"
    )

    seam_t = np.abs(terra_u8[:, 0].astype(np.float32) - terra_u8[:, -1].astype(np.float32))
    print(f"\n[Terraformed Seam +/-180 deg] mean diff = {seam_t.mean():.2f}, max diff = {seam_t.max():.1f}")

    r_c = terra_u8[..., 0].astype(np.float32)
    g_c = terra_u8[..., 1].astype(np.float32)
    b_c = terra_u8[..., 2].astype(np.float32)
    lum = 0.2126 * r_c + 0.7152 * g_c + 0.0722 * b_c
    cls_ice = (abs_lat > 62.0) & (lum > 195.0) & (np.abs(r_c - b_c) < 32.0)
    cls_polar = (abs_lat > 68.0) | cls_ice
    cls_ocean = (~cls_ice) & (b_c > r_c + 14.0) & ((b_c > g_c - 12.0) | ((g_c > r_c + 18.0) & (b_c > r_c + 28.0)))
    cls_land = ~cls_ocean
    print(
        f"[Terraformed Runtime Classification] Ocean={100.0 * (cls_ocean * area_w).sum() / w_sum:.1f}%, "
        f"Land={100.0 * (cls_land * area_w).sum() / w_sum:.1f}%, "
        f"Polar={100.0 * (cls_polar * area_w).sum() / w_sum:.1f}%"
    )
    is_ocean = (elev_terra - SEA_LEVEL_KM) <= 0.0
    missed = is_ocean & (~cls_ocean) & (~cls_ice)
    print(
        f"[Terraformed Ocean Accuracy] {100.0 * (1.0 - missed.sum() / max(1, (is_ocean & ~cls_ice).sum())):.2f}%"
    )

    # Landmark audit at exact MOON_TERRAFORMED_LANDMARKS coordinates
    landmarks = [
        ("Oceanus Procellarum", 18.4, -57.4, "ocean"),
        ("Mare Imbrium", 32.8, -15.6, "ocean"),
        ("Mare Serenitatis", 28.0, 17.5, "ocean"),
        ("Mare Tranquillitatis", 8.5, 31.4, "ocean"),
        ("Mare Crisium", 17.0, 59.1, "ocean"),
        ("Copernicus Rim", 11.7, -20.1, "land"),
        ("Tycho", -43.3, -11.2, "land"),
        ("Mare Fecunditatis", -7.8, 51.3, "ocean"),
        ("Mare Nectaris", -15.2, 34.6, "ocean"),
        ("Mare Nubium", -21.3, -16.6, "ocean"),
        ("Mare Humorum", -24.4, -38.6, "ocean"),
        ("Mare Frigoris", 56.0, 1.4, "ocean"),
        ("Sinus Iridum", 44.1, -31.6, "ocean"),
        ("Plato Lake", 51.6, -9.3, "ocean"),
        ("Aristarchus Island", 23.7, -47.4, "land"),
        ("Grimaldi Lake", -5.2, -68.3, "ocean"),
        ("Clavius Basin", -58.4, -14.4, "land"),
        ("Mare Orientale Center", -19.4, -92.8, "ocean"),
        ("South Pole-Aitken", -53.0, 169.0, "ocean"),
        ("Mare Moscoviense", 27.3, 147.9, "ocean"),
        ("Giordano Bruno", 35.9, 102.9, "land"),
        ("Tsiolkovskiy Peak", -20.4, 129.1, "land"),
        ("Tsiolkovskiy Lake", -20.4, 131.0, "ocean"),
        ("Apollo Basin", -36.1, -151.8, "ocean"),
        ("Petavius", -25.3, 60.4, "land"),
        ("Montes Apenninus", 20.0, -2.0, "land"),
        ("Selenean Summit", 5.4, -158.6, "land"),
    ]
    print("\n[Landmark Elevation & Terraformed State Audit]")
    for name, la, lo, expected in landmarks:
        x = int(((lo + 180.0) / 360.0) * W) % W
        y = int(np.clip(((90.0 - la) / 180.0) * H, 0, H - 1))
        el_l = float(elev_lola[y, x])
        el_t = float(elev_terra[y, x])
        state = "ocean" if el_t <= SEA_LEVEL_KM else "land"
        ok = "OK" if state == expected else f"MISMATCH (expected {expected})"
        print(f"  {name:24s} ({la:+6.1f}, {lo:+6.1f}): LOLA={el_l:+6.2f} km, Terra={el_t:+6.2f} km -> {state:5s} [{ok}]")


def generate_moon_maps(
    elev_output: str,
    terra_output: str,
    preview_dir: str | None = None,
) -> None:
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

    print("Synthesizing unified LRO LOLA lunar elevation model...")
    fields = build_lola_elevation(nx, ny, nz, lat_deg, lon_deg)

    elev_u8 = render_moon_elevation(fields["elev_lola"], lat_1d, elev_output)
    terra_u8 = render_moon_terraformed(
        fields["elev_terra"],
        fields["river_mask"],
        fields["mountain_mask"],
        fields["ray_mask"],
        nx,
        ny,
        nz,
        lat_1d,
        lat_rad,
        lon_rad,
        lat_deg,
        terra_output,
    )

    run_diagnostics(fields["elev_lola"], fields["elev_terra"], elev_u8, terra_u8, lat_rad, lat_deg)

    if preview_dir:
        _save_diagnostic_previews(elev_u8, preview_dir, "elev")
        _save_diagnostic_previews(terra_u8, preview_dir, "terra")
        print(f"\nSaved diagnostic previews to {preview_dir}/")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate LRO LOLA Moon Elevation and Terraformed equirectangular textures."
    )
    parser.add_argument(
        "--elev-output",
        default="assets/textures/moon_elevation.png",
        help="Output path for Moon Elevation PNG",
    )
    parser.add_argument(
        "--terra-output",
        default="assets/textures/moon_terraformed.png",
        help="Output path for Moon Terraformed PNG",
    )
    parser.add_argument(
        "--preview-dir",
        default="",
        help="Optional directory for polar & +/-180 deg seam diagnostic previews",
    )
    args = parser.parse_args()
    generate_moon_maps(args.elev_output, args.terra_output, args.preview_dir or None)


if __name__ == "__main__":
    main()
