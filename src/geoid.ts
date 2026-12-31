import type { GeoidMultipliers, GlobeTheme, GlobeVariation } from './types';

const RAW_GEOID_LOBES: ReadonlyArray<readonly [number, number, number, number]> = [
  // [latDeg, lonDeg, amplitude (~100m units), sigmaDeg]
  [3.5, 79.0, -1.06, 24.5],     // Indian Ocean Geoid Low (IOGL, ~ -106m)
  [-4.0, 147.0, 0.88, 25.0],    // West Pacific / New Guinea High (~ +85m)
  [63.0, -19.0, 0.72, 22.0],    // North Atlantic / Iceland High (~ +68m)
  [-18.0, -70.0, 0.52, 16.5],   // Central Andes High (~ +46m)
  [2.0, -76.5, 0.34, 13.5],     // Northern Andes High
  [-74.0, -165.0, -0.66, 21.0], // Ross Sea / West Antarctica Low (~ -62m)
  [59.0, -84.0, -0.48, 18.5],   // Hudson Bay / Laurentide Low (~ -46m)
  [26.0, -65.0, -0.52, 17.5],   // Western Atlantic / Puerto Rico Low (~ -50m)
  [20.0, -124.0, -0.42, 21.0],  // East Pacific / Baja Low (~ -38m)
  [50.0, 86.0, -0.34, 22.0],    // Central Asia / Siberia Low (~ -45m)
  [27.0, 141.0, 0.42, 17.5],    // Japan / Mariana High (~ +40m)
  [-46.0, 34.0, 0.42, 21.0],    // South Atlantic / Crozet High (~ +38m)
  [43.0, 4.0, 0.30, 17.0],      // Western Europe / Mediterranean High (~ +35m)
  [37.0, -29.0, 0.26, 16.0],    // Mid-Atlantic / Azores High
  [-65.0, -38.0, -0.30, 19.0],  // Weddell Sea Low
  [-49.0, 71.0, 0.34, 15.0],    // Kerguelen Plateau High
  [-50.0, -118.0, -0.30, 19.0], // Southeast Pacific / Bellingshausen Low
  [-17.0, -145.0, 0.26, 20.0],  // South-Central Pacific / Polynesia High
  [52.0, -172.0, 0.22, 16.0],   // Aleutian Arc High
  [12.0, 48.0, -0.18, 14.0],    // Arabian / Gulf of Aden Low
];

interface SphericalLobe {
  cx: number;
  cy: number;
  cz: number;
  amp: number;
  k: number;
}

function compileSphericalLobes(
  raw: ReadonlyArray<readonly [number, number, number, number]>,
): readonly SphericalLobe[] {
  return raw.map(([latDeg, lonDeg, amp, sigmaDeg]) => {
    const latRad = (latDeg * Math.PI) / 180;
    const lonRad = (lonDeg * Math.PI) / 180;
    const sigmaRad = (sigmaDeg * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    return {
      cx: cosLat * Math.sin(lonRad),
      cy: Math.sin(latRad),
      cz: cosLat * Math.cos(lonRad),
      amp,
      k: 1 / (1 - Math.cos(sigmaRad)),
    };
  });
}

const GEOID_LOBES: readonly SphericalLobe[] = compileSphericalLobes(RAW_GEOID_LOBES);

/**
 * Major terrestrial mountain ranges, plateaus, and ice sheets (positive elevation above sea level).
 * Sea level is the geoid surface itself (elevation >= 0); ocean trenches are intentionally excluded.
 * Amplitudes are normalized so the Himalayas / Mount Everest peak (~8,848 m) reaches ~+1.00.
 * [latDeg, lonDeg, normalizedAmp, sigmaDeg]
 */
const RAW_TOPO_LOBES: ReadonlyArray<readonly [number, number, number, number]> = [
  // Himalayas & Tibetan Plateau (peak ~+1.00 at Everest 28.0°N, 86.9°E)
  [33.0, 88.0, 0.50, 9.5],     // Tibetan Plateau broad uplift (~4,500-5,000 m)
  [28.0, 86.9, 0.56, 4.6],     // Himalayas main arc / Mount Everest (8,848 m)
  [35.8, 76.5, 0.38, 4.8],     // Karakoram / K2 & Western Himalayas
  [29.5, 95.5, 0.30, 5.2],     // Eastern Himalayas / Hengduan
  [41.5, 77.0, 0.28, 5.8],     // Pamir / Tian Shan
  [48.0, 93.0, 0.22, 8.5],     // Altai & Mongolian Plateau

  // Andes Cordillera (peak ~+0.68 at Aconcagua / Central Andes)
  [1.5, -76.5, 0.34, 4.8],     // Northern Andes (Colombia / Ecuador)
  [-16.5, -69.5, 0.56, 6.2],   // Central Andes / Altiplano
  [-32.5, -70.0, 0.50, 5.0],   // Southern Andes / Aconcagua (6,961 m)
  [-47.0, -73.0, 0.28, 5.5],   // Patagonian Andes

  // North American Cordillera & Rockies (peak ~+0.48)
  [63.0, -151.0, 0.44, 5.5],   // Alaska Range / Denali (6,190 m)
  [54.0, -120.0, 0.30, 6.8],   // Canadian Rockies / Coast Mountains
  [39.5, -107.0, 0.34, 7.5],   // US Rockies / Colorado Plateau
  [23.0, -104.0, 0.24, 6.5],   // Sierra Madre / Mexican Plateau
  [37.0, -81.0, 0.12, 6.0],    // Appalachians

  // Alpine-Himalayan Belt (Alps, Caucasus, Anatolia, Iran)
  [46.5, 9.5, 0.34, 4.8],      // European Alps (Mont Blanc 4,808 m)
  [43.0, 43.0, 0.32, 4.5],     // Caucasus (Elbrus 5,642 m)
  [34.5, 51.0, 0.26, 8.0],     // Iranian & Anatolian Plateaus
  [32.0, -5.0, 0.20, 5.0],     // Atlas Mountains

  // Africa (Ethiopian Highlands, East African Rift, Southern Plateau)
  [9.5, 39.0, 0.36, 6.2],      // Ethiopian Highlands
  [-3.0, 36.5, 0.34, 5.8],     // East African Rift / Kilimanjaro (5,895 m)
  [-26.0, 26.5, 0.22, 8.0],    // Southern African Plateau / Drakensberg

  // Polar Ice Sheets & Ranges
  [72.5, -41.0, 0.34, 9.0],    // Greenland Ice Sheet (~3,200 m)
  [-82.0, 75.0, 0.38, 12.5],   // East Antarctic Ice Sheet (~3,800 m)
  [-78.0, -102.0, 0.18, 8.0],  // West Antarctica / Ellsworth Mountains

  // Other Major Ranges & High Islands
  [-4.5, 138.0, 0.34, 4.5],    // New Guinea Highlands (Puncak Jaya 4,884 m)
  [36.2, 138.0, 0.22, 4.2],    // Japanese Alps / Mount Fuji
  [64.0, 13.5, 0.18, 5.5],     // Scandinavian Mountains
  [60.0, 59.5, 0.15, 6.5],     // Ural Mountains
  [-34.0, 148.5, 0.16, 6.0],   // Great Dividing Range (Australia)
  [-43.5, 170.5, 0.24, 4.0],   // Southern Alps (New Zealand)
  [-18.0, -45.0, 0.16, 8.0],   // Brazilian Highlands
];

const TOPO_LOBES: readonly SphericalLobe[] = compileSphericalLobes(RAW_TOPO_LOBES);

/** Earth mean radius in meters (used to derive exact real-scale exaggeration ratios). */
export const EARTH_MEAN_RADIUS_M = 6_371_000;
/** Real WGS84 Earth flattening f = 1 / 298.257223563 (~0.33528%). */
export const WGS84_FLATTENING = 1 / 298.257223563;
/** Real-scale exaggeration factor for WGS84 oblateness (40x: ~13.41% flattening). */
export const GEOID_OBLATENESS_EXAGGERATION = 40;
/** Real-scale exaggeration factor for geoid undulation (4,000x: 100m -> ~6.28% of radius). */
export const GEOID_UNDULATION_EXAGGERATION = 4000;
/** Real-scale exaggeration factor for surface topography (80x: Himalayas 8,848m -> ~11.11% of radius). */
export const GEOID_TOPO_EXAGGERATION = 80;

/** Exaggerated geoid undulation amplitude in unit-sphere radius units (100m * 4,000 / 6,371,000m ≈ 0.06278). */
export const GEOID_UNDULATION_SCALE = (100 * GEOID_UNDULATION_EXAGGERATION) / EARTH_MEAN_RADIUS_M;
/** Exaggerated surface topography amplitude in unit-sphere radius units (8,848m * 80 / 6,371,000m ≈ 0.11110). */
export const GEOID_TOPO_SCALE = (8848 * GEOID_TOPO_EXAGGERATION) / EARTH_MEAN_RADIUS_M;

export const GEOID_MAX_RADIUS = 1.26;
export const GEOID_MIN_RADIUS = 0.84;

export type GeoidProfileKey = 'geoid';

interface GeoidProfileParams {
  oblatenessExaggeration: number;
  undulationExaggeration: number;
  topoExaggeration: number;
  undulationScale: number;
  topoScale: number;
  maxRadius: number;
}

export const GEOID_MULTIPLIER_LIMITS = {
  oblateness: { min: 0, max: 100, step: 1 },
  elevation: { min: 0, max: 150, step: 1 },
  undulation: { min: 0, max: 10000, step: 100 },
} as const;

export const DEFAULT_GEOID_MULTIPLIERS: Record<GeoidProfileKey, Readonly<GeoidMultipliers>> = {
  geoid: {
    oblateness: GEOID_OBLATENESS_EXAGGERATION,
    elevation: GEOID_TOPO_EXAGGERATION,
    undulation: GEOID_UNDULATION_EXAGGERATION,
  },
};

function clampGeoidMultipliers(m: GeoidMultipliers): GeoidMultipliers {
  const oblateness = Math.max(
    GEOID_MULTIPLIER_LIMITS.oblateness.min,
    Math.min(GEOID_MULTIPLIER_LIMITS.oblateness.max, Math.round(m.oblateness)),
  );
  const elevation = Math.max(
    GEOID_MULTIPLIER_LIMITS.elevation.min,
    Math.min(GEOID_MULTIPLIER_LIMITS.elevation.max, Math.round(m.elevation)),
  );
  const undulation = Math.max(
    GEOID_MULTIPLIER_LIMITS.undulation.min,
    Math.min(
      GEOID_MULTIPLIER_LIMITS.undulation.max,
      Math.round(m.undulation / GEOID_MULTIPLIER_LIMITS.undulation.step) *
        GEOID_MULTIPLIER_LIMITS.undulation.step,
    ),
  );
  return { oblateness, elevation, undulation };
}

function buildGeoidProfileParams(m: GeoidMultipliers): GeoidProfileParams {
  const clamped = clampGeoidMultipliers(m);
  const undulationScale = (100 * clamped.undulation) / EARTH_MEAN_RADIUS_M;
  const topoScale = (8848 * clamped.elevation) / EARTH_MEAN_RADIUS_M;
  const f = clamped.oblateness * WGS84_FLATTENING;
  const eqRadius = 1 / (1 - f / 3);
  const maxRadius = Math.max(1.0, eqRadius + 0.95 * undulationScale + 1.15 * topoScale + 0.02);
  return {
    oblatenessExaggeration: clamped.oblateness,
    undulationExaggeration: clamped.undulation,
    topoExaggeration: clamped.elevation,
    undulationScale,
    topoScale,
    maxRadius,
  };
}

const GEOID_PROFILES: Record<GeoidProfileKey, GeoidProfileParams> = {
  geoid: buildGeoidProfileParams(DEFAULT_GEOID_MULTIPLIERS.geoid),
};

export function getDefaultGeoidMultipliers(profile: GeoidProfileKey): GeoidMultipliers {
  return { ...DEFAULT_GEOID_MULTIPLIERS[profile] };
}

export function getGeoidMultipliers(profile: GeoidProfileKey): GeoidMultipliers {
  const p = GEOID_PROFILES[profile];
  return {
    oblateness: p.oblatenessExaggeration,
    elevation: p.topoExaggeration,
    undulation: p.undulationExaggeration,
  };
}

export function setGeoidMultipliers(
  profile: GeoidProfileKey,
  partial: Partial<GeoidMultipliers>,
): GeoidMultipliers {
  const cur = getGeoidMultipliers(profile);
  const next: GeoidMultipliers = {
    oblateness:
      typeof partial.oblateness === 'number' && Number.isFinite(partial.oblateness)
        ? partial.oblateness
        : cur.oblateness,
    elevation:
      typeof partial.elevation === 'number' && Number.isFinite(partial.elevation)
        ? partial.elevation
        : cur.elevation,
    undulation:
      typeof partial.undulation === 'number' && Number.isFinite(partial.undulation)
        ? partial.undulation
        : cur.undulation,
  };
  GEOID_PROFILES[profile] = buildGeoidProfileParams(next);
  return getGeoidMultipliers(profile);
}

export function resetGeoidMultipliers(profile: GeoidProfileKey): GeoidMultipliers {
  GEOID_PROFILES[profile] = buildGeoidProfileParams(DEFAULT_GEOID_MULTIPLIERS[profile]);
  return getGeoidMultipliers(profile);
}

export function getGeoidProfile(
  theme: GlobeTheme,
  variation: GlobeVariation,
): GeoidProfileKey | null {
  if (theme !== 'earth') return null;
  if (variation === 'geoid') return 'geoid';
  return null;
}

export function isGeoidVariation(theme: GlobeTheme, variation: GlobeVariation): boolean {
  return getGeoidProfile(theme, variation) !== null;
}

export function getGeoidMaxRadius(profile: GeoidProfileKey | null): number {
  return profile ? GEOID_PROFILES[profile].maxRadius : 1.0;
}

/**
 * Deterministic normalized geoid undulation height (~100 m per 1.0 unit, range ~[-1.06, +0.88]).
 * Matches the exact mathematical field used to render `assets/textures/earth_geoid_v7_1.png`.
 */
export function getGeoidHeightNormalized(nx: number, ny: number, nz: number): number {
  let h = 0;
  for (let i = 0; i < GEOID_LOBES.length; i++) {
    const lobe = GEOID_LOBES[i];
    const dot = nx * lobe.cx + ny * lobe.cy + nz * lobe.cz;
    h += lobe.amp * Math.exp(-lobe.k * (1 - dot));
  }
  // Subtle smooth degree 3–4 harmonic detail
  h += 0.045 * (nx * nz * (1 - ny * ny)) - 0.032 * (ny * (nx * nx - nz * nz));
  return h;
}

/**
 * Deterministic normalized terrestrial elevation (>= 0; ~+1.0 at Himalayas / Everest, 0 over oceans).
 * Ocean surface coincides with the geoid surface itself, with only positive land/ice elevation added.
 */
export function getEarthTopographyNormalized(nx: number, ny: number, nz: number): number {
  let t = 0;
  for (let i = 0; i < TOPO_LOBES.length; i++) {
    const lobe = TOPO_LOBES[i];
    const dot = nx * lobe.cx + ny * lobe.cy + nz * lobe.cz;
    t += lobe.amp * Math.exp(-lobe.k * (1 - dot));
  }
  return t > 0 ? t : 0;
}

/**
 * Reference oblate ellipsoid radius along unit direction with vertical component `ny`.
 * Uses exact oblate ellipsoid with WGS84 flattening exaggerated by `oblatenessExaggeration`,
 * normalized to mean radius (2a + b)/3 = 1.
 */
function getReferenceEllipsoidRadius(ny: number, oblatenessExaggeration: number): number {
  const ny2 = ny * ny;
  const f = oblatenessExaggeration * WGS84_FLATTENING;
  const a = 1 / (1 - f / 3);
  const b = a * (1 - f);
  const a2 = a * a;
  const b2 = b * b;
  return (a * b) / Math.sqrt(b2 * (1 - ny2) + a2 * ny2);
}

/**
 * Geoid sea-level radius without terrestrial mountain/ice-sheet topography.
 * Combines oblate spheroid flattening + exaggerated global geoid undulation.
 * Used for the outer atmosphere halo so it smoothly follows the geoid without mountain bumps.
 */
export function getGeoidSeaLevelRadiusFromCoords(
  nx: number,
  ny: number,
  nz: number,
  profile: GeoidProfileKey = 'geoid',
): number {
  const params = GEOID_PROFILES[profile];
  const baseR = getReferenceEllipsoidRadius(ny, params.oblatenessExaggeration);
  const undulation = params.undulationScale * getGeoidHeightNormalized(nx, ny, nz);
  return baseR + undulation;
}

/**
 * Shared deterministic radius function for the deformed Geoid Earth surface.
 * Combines oblate spheroid flattening + exaggerated global geoid undulation + positive land elevation.
 */
export function getGeoidRadiusFromCoords(
  nx: number,
  ny: number,
  nz: number,
  profile: GeoidProfileKey = 'geoid',
): number {
  const params = GEOID_PROFILES[profile];
  const seaLevelR = getGeoidSeaLevelRadiusFromCoords(nx, ny, nz, profile);
  const topo = params.topoScale * getEarthTopographyNormalized(nx, ny, nz);
  return seaLevelR + topo;
}

export function getGeoidRadius(
  dir: { x: number; y: number; z: number },
  profile: GeoidProfileKey = 'geoid',
): number {
  const len = Math.hypot(dir.x, dir.y, dir.z);
  if (len < 1e-8) return 1.0;
  const inv = 1 / len;
  return getGeoidRadiusFromCoords(dir.x * inv, dir.y * inv, dir.z * inv, profile);
}

export interface GeoidSurfaceSample {
  radius: number;
  normalX: number;
  normalY: number;
  normalZ: number;
}

/**
 * Computes both the deformed surface radius and exact analytical outward surface normal
 * for `S(d) = (R(d) + radiusOffset) * d` in a single lobe pass (zero extra exp() calls).
 * Because the normal depends only on the unit direction `d` and the continuous geoid+elevation
 * field, adjacent jigsaw pieces receive bit-identical normals along every shared boundary.
 */
export function sampleGeoidSurface(
  nx: number,
  ny: number,
  nz: number,
  profile: GeoidProfileKey = 'geoid',
  out: GeoidSurfaceSample,
  radiusOffset = 0,
): void {
  const params = GEOID_PROFILES[profile];
  const ny2 = ny * ny;
  const f = params.oblatenessExaggeration * WGS84_FLATTENING;
  const a = 1 / (1 - f / 3);
  const b = a * (1 - f);
  const a2 = a * a;
  const b2 = b * b;
  const denom = b2 * (1 - ny2) + a2 * ny2;
  const baseR = (a * b) / Math.sqrt(denom);

  // Gradient of reference ellipsoid radius w.r.t. (nx, ny, nz)
  let gx = 0;
  let gy = (-baseR * (a2 - b2) * ny) / denom;
  let gz = 0;

  // Geoid undulation lobes + smooth degree 3-4 harmonic detail
  let h = 0;
  const uScale = params.undulationScale;
  if (uScale !== 0) {
    let hgx = 0;
    let hgy = 0;
    let hgz = 0;
    for (let i = 0; i < GEOID_LOBES.length; i++) {
      const lobe = GEOID_LOBES[i];
      const dot = nx * lobe.cx + ny * lobe.cy + nz * lobe.cz;
      const w = lobe.amp * Math.exp(-lobe.k * (1 - dot));
      h += w;
      const wk = w * lobe.k;
      hgx += wk * lobe.cx;
      hgy += wk * lobe.cy;
      hgz += wk * lobe.cz;
    }
    const oneMinusNy2 = 1 - ny2;
    h += 0.045 * (nx * nz * oneMinusNy2) - 0.032 * (ny * (nx * nx - nz * nz));
    hgx += 0.045 * nz * oneMinusNy2 - 0.064 * nx * ny;
    hgy += -0.090 * nx * ny * nz - 0.032 * (nx * nx - nz * nz);
    hgz += 0.045 * nx * oneMinusNy2 + 0.064 * ny * nz;

    gx += uScale * hgx;
    gy += uScale * hgy;
    gz += uScale * hgz;
  }

  // Terrestrial topography lobes (positive land & ice-sheet elevation above sea level)
  let topo = 0;
  const tScale = params.topoScale;
  if (tScale !== 0) {
    let tgx = 0;
    let tgy = 0;
    let tgz = 0;
    for (let i = 0; i < TOPO_LOBES.length; i++) {
      const lobe = TOPO_LOBES[i];
      const dot = nx * lobe.cx + ny * lobe.cy + nz * lobe.cz;
      const w = lobe.amp * Math.exp(-lobe.k * (1 - dot));
      topo += w;
      const wk = w * lobe.k;
      tgx += wk * lobe.cx;
      tgy += wk * lobe.cy;
      tgz += wk * lobe.cz;
    }
    if (topo > 0) {
      gx += tScale * tgx;
      gy += tScale * tgy;
      gz += tScale * tgz;
    } else {
      topo = 0;
    }
  }

  const r = baseR + uScale * h + tScale * topo + radiusOffset;
  // Project 3D gradient onto unit-sphere tangent plane: grad_S R = g - (g . d) d
  const gDotD = gx * nx + gy * ny + gz * nz;
  const tsx = gx - gDotD * nx;
  const tsy = gy - gDotD * ny;
  const tsz = gz - gDotD * nz;

  // Exact outward surface normal of S(d) = r(d) * d is parallel to r * d - grad_S R
  const sx = r * nx - tsx;
  const sy = r * ny - tsy;
  const sz = r * nz - tsz;
  const nLen = Math.hypot(sx, sy, sz);
  const invN = nLen > 1e-8 ? 1 / nLen : 1;

  out.radius = r;
  out.normalX = sx * invN;
  out.normalY = sy * invN;
  out.normalZ = sz * invN;
}
