import type { GlobeTheme, GlobeVariation } from './types';

interface GeoidLobe {
  cx: number;
  cy: number;
  cz: number;
  amp: number;
  k: number;
}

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

const GEOID_LOBES: readonly GeoidLobe[] = RAW_GEOID_LOBES.map(([latDeg, lonDeg, amp, sigmaDeg]) => {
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

/** Oblate spheroid flattening amplitude (equatorial bulge + polar flattening). */
const GEOID_OBLATENESS = 0.042;
/** Exaggerated geoid undulation amplitude in unit-sphere radius units. */
const GEOID_UNDULATION_SCALE = 0.115;

export const GEOID_MAX_RADIUS = 1.16;
export const GEOID_MIN_RADIUS = 0.86;

export function isGeoidVariation(theme: GlobeTheme, variation: GlobeVariation): boolean {
  return theme === 'earth' && variation === 'geoid';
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
 * Shared deterministic radius function for the deformed Geoid Earth surface.
 * Combines oblate spheroid flattening + exaggerated global geoid undulation lobes.
 */
export function getGeoidRadiusFromCoords(nx: number, ny: number, nz: number): number {
  const oblate = -GEOID_OBLATENESS * (ny * ny - 1 / 3);
  const undulation = GEOID_UNDULATION_SCALE * getGeoidHeightNormalized(nx, ny, nz);
  return 1.0 + oblate + undulation;
}

export function getGeoidRadius(dir: { x: number; y: number; z: number }): number {
  const len = Math.hypot(dir.x, dir.y, dir.z);
  if (len < 1e-8) return 1.0;
  const inv = 1 / len;
  return getGeoidRadiusFromCoords(dir.x * inv, dir.y * inv, dir.z * inv);
}
