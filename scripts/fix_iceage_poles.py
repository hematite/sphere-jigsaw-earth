#!/usr/bin/env python3
"""
Fix polar distortion and +/-180° seam artifacts on assets/textures/earth_iceage.png.

The original Ice Age texture had 2D equirectangular noise and hillshading near the
North and South Poles, causing radial star-burst pinching and longitude seams when
mapped onto the 3D sphere. This script reconstructs both polar caps in distortion-free
polar azimuthal disks using true 3D spherical fBm noise evaluated on unit-sphere
coordinates (X, Y, Z), preserving all mid-latitude LGM features (exposed shelves,
Beringia, Sundaland, Sahul, Laurentide, Fennoscandian, Patagonian, etc.).
"""

from __future__ import annotations

import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_dilation, binary_opening, distance_transform_edt, gaussian_filter


# ---------------------------------------------------------------------------
# Fast vectorized 3D gradient/value noise on unit-sphere coordinates (X, Y, Z)
# ---------------------------------------------------------------------------
def _hash3(ix: np.ndarray, iy: np.ndarray, iz: np.ndarray, seed: int) -> np.ndarray:
    """Deterministic integer lattice hash returning float32 in [0, 1)."""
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
    """Smooth quintic-interpolated 3D value noise in [0, 1]."""
    ix = np.floor(x).astype(np.int32)
    iy = np.floor(y).astype(np.int32)
    iz = np.floor(z).astype(np.int32)

    fx = (x - ix).astype(np.float32)
    fy = (y - iy).astype(np.float32)
    fz = (z - iz).astype(np.float32)

    # Quintic fade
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
    freq: float = 4.0,
    octaves: int = 5,
    lacunarity: float = 2.05,
    gain: float = 0.5,
    seed: int = 101,
) -> np.ndarray:
    """Isotropic 3D fBm evaluated on sphere coordinates, normalized to [0, 1]."""
    total = np.zeros_like(x, dtype=np.float32)
    amp = 1.0
    amp_sum = 0.0
    f = freq
    for o in range(octaves):
        total += amp * value_noise_3d(x * f, y * f, z * f, seed=seed + o * 37)
        amp_sum += amp
        f *= lacunarity
        amp *= gain
    return total / amp_sum


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


# ---------------------------------------------------------------------------
# Bilinear sampling helpers between Equirectangular <-> Polar Azimuthal Disk
# ---------------------------------------------------------------------------
def sample_equirect_bilinear(img: np.ndarray, lat: np.ndarray, lon: np.ndarray) -> np.ndarray:
    """Sample HxWxC equirectangular image at (lat, lon) in radians with wrap-around lon."""
    H, W, C = img.shape
    u = (((lon / (2.0 * np.pi)) + 0.5) % 1.0) * W - 0.5
    v = np.clip((0.5 - lat / np.pi) * H - 0.5, 0.0, H - 1.0001)

    x0 = np.floor(u).astype(np.int32)
    y0 = np.floor(v).astype(np.int32)
    fx = (u - x0).astype(np.float32)[..., None]
    fy = (v - y0).astype(np.float32)[..., None]

    x0w = x0 % W
    x1w = (x0 + 1) % W
    y0c = np.clip(y0, 0, H - 1)
    y1c = np.clip(y0 + 1, 0, H - 1)

    c00 = img[y0c, x0w]
    c10 = img[y0c, x1w]
    c01 = img[y1c, x0w]
    c11 = img[y1c, x1w]

    return (c00 * (1.0 - fx) + c10 * fx) * (1.0 - fy) + (c01 * (1.0 - fx) + c11 * fx) * fy


def sample_disk_bilinear(disk: np.ndarray, px: np.ndarray, py: np.ndarray) -> np.ndarray:
    """Sample NxNxC polar disk image at float pixel coords (px, py)."""
    N = disk.shape[0]
    pxc = np.clip(px, 0.0, N - 1.0001)
    pyc = np.clip(py, 0.0, N - 1.0001)
    x0 = np.floor(pxc).astype(np.int32)
    y0 = np.floor(pyc).astype(np.int32)
    fx = (pxc - x0).astype(np.float32)[..., None]
    fy = (pyc - y0).astype(np.float32)[..., None]
    c00 = disk[y0, x0]
    c10 = disk[y0, x0 + 1]
    c01 = disk[y0 + 1, x0]
    c11 = disk[y0 + 1, x0 + 1]
    return (c00 * (1.0 - fx) + c10 * fx) * (1.0 - fy) + (c01 * (1.0 - fx) + c11 * fx) * fy


def make_polar_disk_grid(size: int, max_colat_deg: float, pole: str):
    """Return (lat, lon, X, Y, Z, colat_deg) arrays for an azimuthal equidistant polar disk."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    half = (size - 1) / 2.0
    nx = (xx - half) / half
    ny = (yy - half) / half
    r = np.hypot(nx, ny)
    colat_deg = r * max_colat_deg
    colat = np.deg2rad(np.clip(colat_deg, 0.0, 89.9))
    if pole == "north":
        lat = (np.pi / 2.0) - colat
        lon = np.arctan2(nx, -ny)
    else:
        lat = -(np.pi / 2.0) + colat
        lon = np.arctan2(nx, ny)
    cos_lat = np.cos(lat)
    X = cos_lat * np.cos(lon)
    Y = cos_lat * np.sin(lon)
    Z = np.sin(lat)
    return lat, lon, X, Y, Z, colat_deg


def shade_ice_dome_in_disk(
    mask_float: np.ndarray,
    X: np.ndarray,
    Y: np.ndarray,
    Z: np.ndarray,
    seed: int,
    light_dir: tuple[float, float, float] = (-0.52, -0.58, 0.63),
    dome_scale: float = 16.0,
) -> tuple[np.ndarray, np.ndarray]:
    """
    Generate sculptural ice-sheet dome RGB (0..255) and alpha (0..1) in a distortion-free polar disk.
    Uses polar-disk distance transform + 3D spherical fBm undulations for 100% isotropic relief.
    """
    bin_mask = mask_float > 0.5
    dist = distance_transform_edt(bin_mask).astype(np.float32)
    # Smooth dome profile: steeper near margin, gently domed in interior
    dome = np.tanh(dist / dome_scale)
    dome = gaussian_filter(dome, sigma=3.5)

    # 3D spherical fBm for organic glacial topography (crevasses/ridges/ice-streams)
    n_broad = fbm3d(X, Y, Z, freq=7.0, octaves=4, seed=seed)
    n_fine = fbm3d(X, Y, Z, freq=22.0, octaves=4, seed=seed + 19)
    height = dome * (0.82 + 0.24 * n_broad + 0.08 * n_fine)

    # Compute surface gradient in polar disk (distortion-free right across the pole!)
    gy, gx = np.gradient(height)
    strength = 7.5
    nx_n = -gx * strength
    ny_n = -gy * strength
    nz_n = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx_n * nx_n + ny_n * ny_n + nz_n * nz_n)
    nx_n *= inv_len
    ny_n *= inv_len
    nz_n *= inv_len

    lx, ly, lz = light_dir
    ll = np.sqrt(lx * lx + ly * ly + lz * lz)
    lx, ly, lz = lx / ll, ly / ll, lz / ll

    ndotl = np.clip(nx_n * lx + ny_n * ly + nz_n * lz, 0.0, 1.0)
    # Match the crisp snow/glacial blue-gray palette of existing ice sheets in earth_iceage.png
    # Sunlit crest: ~(247, 250, 253), Mid: ~(228, 236, 245), Shadowed slope: ~(184, 200, 218)
    shade = np.clip(0.32 + 0.78 * ndotl, 0.0, 1.0)
    # Subtle micro-texture from 3D noise
    micro = (n_fine - 0.5) * 0.06
    t = np.clip(shade + micro, 0.0, 1.0)

    # Edge rim slightly cooler/darker for 3D thickness cue
    edge_cool = 1.0 - smoothstep(0.0, 10.0, dist)

    r = 186.0 + (248.0 - 186.0) * t - 10.0 * edge_cool
    g = 201.0 + (251.0 - 201.0) * t - 6.0 * edge_cool
    b = 219.0 + (254.0 - 219.0) * t + 2.0 * edge_cool

    rgb = np.stack([r, g, b], axis=-1).clip(0.0, 255.0)
    alpha = gaussian_filter(mask_float.astype(np.float32), sigma=1.1).clip(0.0, 1.0)
    return rgb, alpha


def fix_south_pole(iceage: np.ndarray, albedo: np.ndarray) -> np.ndarray:
    """Reconstruct South Polar cap (lat < -50°) with true 3D spherical sea ice & Antarctic ice dome."""
    size = 1024
    max_colat_deg = 42.0  # covers -90° to -48°
    lat, lon, X, Y, Z, colat_deg = make_polar_disk_grid(size, max_colat_deg, "south")

    disk_iceage = sample_equirect_bilinear(iceage, lat, lon)
    disk_albedo = sample_equirect_bilinear(albedo, lat, lon)

    # 1. Identify modern Antarctica in albedo (bright white, low saturation, lat < -61°)
    alb_lum = 0.299 * disk_albedo[..., 0] + 0.587 * disk_albedo[..., 1] + 0.114 * disk_albedo[..., 2]
    alb_sat = disk_albedo.max(axis=-1) - disk_albedo.min(axis=-1)
    modern_ant = (alb_lum > 185.0) & (alb_sat < 42.0) & (colat_deg < 30.0)
    modern_ant = binary_closing(modern_ant, iterations=4)
    modern_ant = binary_opening(modern_ant, iterations=2)

    # 2. Expand slightly onto the LGM Antarctic continental shelf in polar-disk space
    #    (isotropic dilation + gentle 3D spherical fBm coastline perturbation)
    dist_out = distance_transform_edt(~modern_ant).astype(np.float32)
    coast_noise = fbm3d(X, Y, Z, freq=11.0, octaves=4, seed=401)
    fine_coast = fbm3d(X, Y, Z, freq=28.0, octaves=3, seed=419)
    # ~18-32 px expansion in 1024px disk (~150-300km shelf expansion, matching LGM grounded ice sheet)
    expand_px = 18.0 + 18.0 * coast_noise + 6.0 * fine_coast
    lgm_ant_mask = smoothstep(1.5, -1.5, dist_out - expand_px)
    # Smoothly fill minor bays for a cohesive LGM ice sheet
    lgm_ant_mask = gaussian_filter(lgm_ant_mask, sigma=2.2)
    lgm_ant_mask = smoothstep(0.38, 0.62, lgm_ant_mask)

    # 3. Clean Southern Ocean base:
    #    Preserve exposed LGM land/shelves (Patagonia, Falklands, Tasmania, NZ, sub-Antarctic islands)
    #    from iceage while replacing pinched ocean/sea-ice with clean albedo ocean!
    #    Detect non-Antarctic land/shelf in iceage: greenish/tan/brown OR Patagonia ice sheet (colat > 32°)
    ia_r, ia_g, ia_b = disk_iceage[..., 0], disk_iceage[..., 1], disk_iceage[..., 2]
    is_land_or_shelf = ((ia_g > ia_b + 4.0) | (ia_r > ia_b + 10.0)) & (colat_deg > 28.0)
    # Also preserve Patagonian ice sheet at bottom-left (lat > -56°, lon around -75° to -65°)
    is_patagonia_ice = (colat_deg > 34.0) & (ia_r > 180.0) & (ia_g > 185.0) & (ia_b > 190.0)
    keep_iceage_land = gaussian_filter((is_land_or_shelf | is_patagonia_ice).astype(np.float32), sigma=2.0)

    # Base ocean is clean albedo ocean (slightly darkened/cooled to match iceage Southern Ocean tone)
    ocean_base = disk_albedo * np.array([0.92, 0.96, 1.00], dtype=np.float32)
    base = ocean_base * (1.0 - keep_iceage_land[..., None]) + disk_iceage * keep_iceage_land[..., None]

    # 4. 3D Spherical LGM Antarctic Sea Ice Pack (surrounding the ice sheet out to ~-56°..-62°)
    dist_from_ice = distance_transform_edt(lgm_ant_mask < 0.5).astype(np.float32)
    sea_ice_extent_noise = fbm3d(X, Y, Z, freq=6.0, octaves=4, seed=503)
    sea_ice_floes = fbm3d(X, Y, Z, freq=16.0, octaves=5, seed=521)
    sea_ice_detail = fbm3d(X, Y, Z, freq=38.0, octaves=3, seed=547)

    # Pack ice belt extends ~60-130 px outside the Antarctic ice sheet edge (~5° to 11° latitude)
    belt_outer = 65.0 + 75.0 * sea_ice_extent_noise
    belt_falloff = 1.0 - smoothstep(10.0, belt_outer, dist_from_ice)
    # Don't cover land/shelves (Patagonia/Falklands/NZ/Tasmania)
    belt_falloff *= (1.0 - keep_iceage_land)
    # Keep sea ice strictly south of -52°
    belt_falloff *= 1.0 - smoothstep(35.0, 39.0, colat_deg)

    # Combine dense inner pack ice + wispy broken outer floes
    floe_pattern = 0.65 * sea_ice_floes + 0.35 * sea_ice_detail
    # Inner pack near ice sheet is denser; outer margin breaks into organic wispy floes
    threshold = 0.30 + 0.36 * (1.0 - belt_falloff)
    sea_ice_alpha = smoothstep(threshold - 0.14, threshold + 0.18, floe_pattern) * smoothstep(0.02, 0.35, belt_falloff)
    sea_ice_alpha = np.clip(sea_ice_alpha * 0.86, 0.0, 0.88)

    # Sea ice color: cool pale glacier-blue to icy white (matches existing iceage sea ice palette)
    ice_bright = smoothstep(0.35, 0.78, floe_pattern)
    sea_ice_rgb = np.stack(
        [
            174.0 + (228.0 - 174.0) * ice_bright,
            200.0 + (238.0 - 200.0) * ice_bright,
            222.0 + (247.0 - 222.0) * ice_bright,
        ],
        axis=-1,
    )

    comp = base * (1.0 - sea_ice_alpha[..., None]) + sea_ice_rgb * sea_ice_alpha[..., None]

    # 5. Composite sculptural 3D-shaded Antarctic Ice Dome on top
    dome_rgb, dome_alpha = shade_ice_dome_in_disk(
        lgm_ant_mask, X, Y, Z, seed=601, light_dir=(-0.48, -0.55, 0.68), dome_scale=22.0
    )
    # Subtle drop shadow around ice sheet margin onto sea ice / ocean
    shadow_band = smoothstep(12.0, 0.0, dist_from_ice) * (1.0 - dome_alpha) * 0.22
    comp = comp * (1.0 - shadow_band[..., None])
    comp = comp * (1.0 - dome_alpha[..., None]) + dome_rgb * dome_alpha[..., None]

    # 6. Project fixed South Polar disk back to equirectangular (lat < -50°)
    H, W, _ = iceage.shape
    out = iceage.copy()
    y_start = int(np.floor((0.5 - (-50.0 / 180.0)) * H)) - 4
    ys = np.arange(y_start, H, dtype=np.float32)
    xs = np.arange(W, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)

    eq_lon = ((gx + 0.5) / W - 0.5) * (2.0 * np.pi)
    eq_lat = (0.5 - (gy + 0.5) / H) * np.pi
    eq_colat_deg = np.rad2deg(eq_lat + np.pi / 2.0)  # 0 at South Pole

    r_norm = eq_colat_deg / max_colat_deg
    half = (size - 1) / 2.0
    # Inverse of lon = arctan2(nx, ny) => nx = r*sin(lon), ny = r*cos(lon)
    px = half + (r_norm * np.sin(eq_lon)) * half
    py = half + (r_norm * np.cos(eq_lon)) * half

    resampled = sample_disk_bilinear(comp, px, py)

    # Smooth blend between -50° (colat 40°) and -55° (colat 35°)
    blend = 1.0 - smoothstep(35.0, 40.0, eq_colat_deg)
    out[y_start:H] = iceage[y_start:H] * (1.0 - blend[..., None]) + resampled * blend[..., None]
    return out


def fix_north_pole(iceage: np.ndarray, albedo: np.ndarray) -> np.ndarray:
    """Reconstruct North Polar cap (lat > 64°) with true 3D spherical Arctic sea ice & smooth polar ice domes."""
    size = 1024
    max_colat_deg = 32.0  # covers 90°N to 58°N
    lat, lon, X, Y, Z, colat_deg = make_polar_disk_grid(size, max_colat_deg, "north")

    disk_iceage = sample_equirect_bilinear(iceage, lat, lon)
    disk_albedo = sample_equirect_bilinear(albedo, lat, lon)

    ia_r, ia_g, ia_b = disk_iceage[..., 0], disk_iceage[..., 1], disk_iceage[..., 2]
    ia_lum = 0.299 * ia_r + 0.587 * ia_g + 0.114 * ia_b
    ia_sat = disk_iceage.max(axis=-1) - disk_iceage.min(axis=-1)

    # 1. Separate existing LGM features in the North Polar disk:
    #    (a) Land / exposed LGM shelves (green/tan/brown, where R or G exceeds B noticeably, or dark green land)
    #    (b) Ice sheets (bright near-white domes: Laurentide, Innuitian, Greenland, Barents-Kara, Iceland)
    #    (c) Arctic Ocean + pinched sea ice (everything bluish or inside central Arctic basin)
    #    Note: albedo ocean has alb_b > alb_r + 12 and alb_lum < 155; albedo land/Greenland is green/brown/white.
    alb_r, alb_g, alb_b = disk_albedo[..., 0], disk_albedo[..., 1], disk_albedo[..., 2]
    alb_lum = 0.299 * alb_r + 0.587 * alb_g + 0.114 * alb_b
    alb_is_ocean = (alb_b > alb_r + 12.0) & (alb_lum < 155.0)

    # Existing LGM ice sheets are very bright white/silver (lum > 192, sat < 34)
    # Note: in the central Arctic ocean (colat < 11°), sea ice in the original image was mostly blueish-gray,
    # NOT pure white ice sheet, EXCEPT near the northern tips of Greenland/Ellesmere/Svalbard.
    raw_ice_sheet = (ia_lum > 192.0) & (ia_sat < 34.0) & (colat_deg > 5.5)
    # Clean radial spikes from high-latitude ice sheet edges in distortion-free polar-disk space!
    raw_ice_sheet = binary_opening(raw_ice_sheet, iterations=2)
    raw_ice_sheet = binary_closing(raw_ice_sheet, iterations=4)
    # Smooth ice-sheet silhouette more strongly near the pole (colat < 18°, i.e. lat > 72°)
    ice_sheet_smooth = gaussian_filter(raw_ice_sheet.astype(np.float32), sigma=3.2)
    ice_sheet_mask = smoothstep(0.42, 0.58, ice_sheet_smooth)

    # Exposed LGM land/shelf in iceage (Siberia, Beringia, Alaska, Barents/Kara shelves, modern coastlines):
    # Not ice sheet, and either greenish/tan in iceage OR non-ocean in albedo.
    ia_is_land = ((ia_g > ia_b + 3.0) | (ia_r > ia_b + 6.0)) & (ice_sheet_mask < 0.3)
    # Also preserve thin modern coastline lines on exposed shelves (they sit within a few px of ia_is_land)
    near_land = binary_dilation(ia_is_land, iterations=6)
    is_shelf_coastline = near_land & (colat_deg > 11.5) & (ice_sheet_mask < 0.3)
    land_mask = gaussian_filter((ia_is_land | is_shelf_coastline).astype(np.float32), sigma=1.4)

    # Ocean mask: where it is neither land/shelf nor ice sheet
    ocean_mask = np.clip(1.0 - np.maximum(land_mask, ice_sheet_mask), 0.0, 1.0)
    # Only replace ocean where albedo says it's ocean OR right around the pole (colat < 11°, central Arctic)
    arctic_ocean_zone = np.where((colat_deg < 11.5) | alb_is_ocean, 1.0, 0.0).astype(np.float32)
    arctic_ocean_zone = gaussian_filter(arctic_ocean_zone, sigma=2.5)
    replace_ocean_weight = ocean_mask * arctic_ocean_zone * (1.0 - smoothstep(19.0, 24.5, colat_deg))

    # 2. Clean Arctic Ocean base from earth_albedo.png (zero polar pinching!)
    #    Match the deep Arctic blue tone of earth_iceage.png
    clean_arctic_ocean = disk_albedo * np.array([0.88, 0.94, 1.00], dtype=np.float32)

    # 3. 3D Spherical Arctic Sea Ice Pack (100% isotropic, zero radial streaks, zero ±180° seam!)
    n_pack = fbm3d(X, Y, Z, freq=7.5, octaves=5, seed=701)
    n_floe = fbm3d(X, Y, Z, freq=18.0, octaves=4, seed=733)
    n_fine = fbm3d(X, Y, Z, freq=42.0, octaves=3, seed=761)
    # Leads / cracks in multi-year polar pack ice using ridged 3D noise
    n_lead_raw = fbm3d(X, Y, Z, freq=14.0, octaves=4, seed=797)
    leads = 1.0 - np.abs(n_lead_raw * 2.0 - 1.0)  # ridged [0, 1], 1 along cracks
    lead_crack = smoothstep(0.84, 0.96, leads)

    # Central Arctic (lat > 78°, colat < 12°) has dense perennial pack ice with subtle leads;
    # transitions to broken sea-ice floes in Fram Strait / Greenland Sea / Barents Sea (colat 12°..24°)
    core_density = 1.0 - smoothstep(8.0, 21.0, colat_deg)
    floe_field = 0.55 * n_pack + 0.30 * n_floe + 0.15 * n_fine

    # Dense pack in central Arctic, wispy floes further south
    thresh = 0.52 - 0.30 * core_density
    sea_ice_alpha = smoothstep(thresh - 0.15, thresh + 0.18, floe_field)
    # Carve subtle dark-blue ocean leads through the pack ice for realistic satellite texture
    sea_ice_alpha *= 1.0 - 0.42 * lead_crack * smoothstep(0.3, 0.9, sea_ice_alpha)
    # Scale opacity so deep Arctic bathymetry still hints through thin ice, brighter near pole
    sea_ice_alpha = np.clip(sea_ice_alpha * (0.68 + 0.24 * core_density), 0.0, 0.90)

    # Arctic sea ice color: cool glacier blue-white matching the iceage North Atlantic sea ice
    ice_tone = smoothstep(0.30, 0.78, floe_field)
    sea_ice_rgb = np.stack(
        [
            168.0 + (232.0 - 168.0) * ice_tone,
            196.0 + (241.0 - 196.0) * ice_tone,
            220.0 + (249.0 - 220.0) * ice_tone,
        ],
        axis=-1,
    )

    arctic_ocean_with_ice = (
        clean_arctic_ocean * (1.0 - sea_ice_alpha[..., None])
        + sea_ice_rgb * sea_ice_alpha[..., None]
    )

    # Blend clean Arctic ocean + 3D sea ice into disk_iceage
    comp = (
        disk_iceage * (1.0 - replace_ocean_weight[..., None])
        + arctic_ocean_with_ice * replace_ocean_weight[..., None]
    )

    # 4. Re-shade high-latitude ice sheets (lat > 63°, colat < 27°) in polar-disk space
    #    to eliminate radial spiky shading streaks on Greenland, northern Laurentide, Ellesmere, Barents-Kara!
    dome_rgb, dome_alpha = shade_ice_dome_in_disk(
        ice_sheet_mask, X, Y, Z, seed=809, light_dir=(-0.50, -0.56, 0.66), dome_scale=15.0
    )
    high_lat_ice_weight = (1.0 - smoothstep(22.0, 27.5, colat_deg)) * dome_alpha
    comp = comp * (1.0 - high_lat_ice_weight[..., None]) + dome_rgb * high_lat_ice_weight[..., None]

    # 5. Project fixed North Polar disk back to equirectangular (lat > 60°)
    H, W, _ = iceage.shape
    out = iceage.copy()
    y_end = int(np.ceil((0.5 - (60.0 / 180.0)) * H)) + 4
    ys = np.arange(0, y_end, dtype=np.float32)
    xs = np.arange(W, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)

    eq_lon = ((gx + 0.5) / W - 0.5) * (2.0 * np.pi)
    eq_lat = (0.5 - (gy + 0.5) / H) * np.pi
    eq_colat_deg = np.rad2deg(np.pi / 2.0 - eq_lat)  # 0 at North Pole

    r_norm = eq_colat_deg / max_colat_deg
    half = (size - 1) / 2.0
    # Inverse of lon = arctan2(nx, -ny) => nx = r*sin(lon), ny = -r*cos(lon)
    px = half + (r_norm * np.sin(eq_lon)) * half
    py = half - (r_norm * np.cos(eq_lon)) * half

    resampled = sample_disk_bilinear(comp, px, py)

    # Smooth blend between 61°N (colat 29°) and 66°N (colat 24°)
    blend = 1.0 - smoothstep(24.0, 29.0, eq_colat_deg)
    out[0:y_end] = iceage[0:y_end] * (1.0 - blend[..., None]) + resampled * blend[..., None]
    return out


def main() -> None:
    iceage_path = "assets/textures/earth_iceage.png"
    albedo_path = "assets/textures/earth_albedo.png"

    iceage = np.asarray(Image.open(iceage_path).convert("RGB"), dtype=np.float32)
    albedo = np.asarray(Image.open(albedo_path).convert("RGB"), dtype=np.float32)

    print("Fixing South Pole (3D spherical Antarctic ice dome & sea ice)...")
    fixed = fix_south_pole(iceage, albedo)

    print("Fixing North Pole (3D spherical Arctic sea ice & polar ice-sheet caps)...")
    fixed = fix_north_pole(fixed, albedo)

    out_img = Image.fromarray(np.clip(fixed + 0.5, 0, 255).astype(np.uint8), mode="RGB")
    out_img.save(iceage_path, optimize=True)
    print(f"Saved fixed texture to {iceage_path} ({out_img.size[0]}x{out_img.size[1]})")


if __name__ == "__main__":
    main()
