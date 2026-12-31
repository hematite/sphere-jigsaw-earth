import * as THREE from 'three';
import { dirToEquirectUV, type EarthMapSampler } from './earthMap';
import type { PieceCategory, PieceCount, SubdivisionMethod } from './types';

export interface GeneratedPiece {
  id: number;
  geometry: THREE.BufferGeometry;
  slotGeometry: THREE.BufferGeometry;
  centerDir: THREE.Vector3;
  refBasisInvQuat: THREE.Quaternion;
  innerRadiusRad: number;
  category: PieceCategory;
  thumbnailUrl: string;
  latDeg: number;
  lonDeg: number;
}

export interface JigsawEdgeRibbonSpan {
  pieceA: number;
  pieceB: number;
  indexStart: number;
  indexCount: number;
}

export interface JigsawEdgeRibbonData {
  positions: Float32Array;
  indices: Uint32Array;
  spans: JigsawEdgeRibbonSpan[];
}

export interface SphericalPuzzleBuild {
  pieces: GeneratedPiece[];
  gridLineGeometry: THREE.BufferGeometry;
  previewLineGeometry: THREE.BufferGeometry | null;
  edgeRibbonData: JigsawEdgeRibbonData;
}

const OUTER_RADIUS = 1.0;
const INNER_RADIUS = 0.952;
const SLOT_RADIUS = 0.959;
const GRID_LINE_RADIUS = 0.955;
const PREVIEW_LINE_CLEARANCE = 0.0045;

function quantizeKey(v: THREE.Vector3): string {
  const qx = Math.round(v.x * 1e5);
  const qy = Math.round(v.y * 1e5);
  const qz = Math.round(v.z * 1e5);
  return `${qx},${qy},${qz}`;
}

function hashEdge(a: number, b: number, seed: number): number {
  let h = (a * 374761393 + b * 668265263 + seed * 1597334677) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Validate that a spherical quad (v0, v1, v2, v3) remains strictly convex,
 * outward CCW-wound, non-self-intersecting, and keeps reasonable edge lengths.
 */
function isValidSphericalQuad(
  v0: THREE.Vector3,
  v1: THREE.Vector3,
  v2: THREE.Vector3,
  v3: THREE.Vector3,
  minEdgeChord: number,
): boolean {
  const verts = [v0, v1, v2, v3];
  const eOut = new THREE.Vector3();
  const eIn = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (let i = 0; i < 4; i++) {
    const curr = verts[i];
    const next = verts[(i + 1) & 3];
    const prev = verts[(i + 3) & 3];

    if (curr.distanceTo(next) < minEdgeChord) return false;

    eOut.subVectors(next, curr);
    eIn.subVectors(prev, curr);
    cross.crossVectors(eOut, eIn);
    // Outward CCW convexity: ((next - curr) x (prev - curr)) . curr > 0
    // Normalize by edge lengths so threshold checks actual interior angle (> ~32 deg)
    const lenProd = eOut.length() * eIn.length();
    if (lenProd < 1e-6) return false;
    const sinAngle = cross.dot(curr) / lenProd;
    if (sinAngle < 0.52) return false;
  }
  return true;
}

/**
 * Sample a smooth, curved interlocking jigsaw boundary between two unit vectors E0 -> E1.
 * Returns K + 1 unit vectors on the sphere.
 */
function sampleCurvedEdge(
  e0: THREE.Vector3,
  e1: THREE.Vector3,
  segments: number,
  tabSign: number,
  skew: number,
  tabScale = 1.0,
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const chordLen = e0.distanceTo(e1);
  // Normal perpendicular to the great-circle plane, tangent to the sphere
  const bNorm = new THREE.Vector3().crossVectors(e0, e1).normalize();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    if (i === 0) {
      pts.push(e0.clone());
      continue;
    }
    if (i === segments) {
      pts.push(e1.clone());
      continue;
    }

    const center = 0.5 + skew;
    const dt = t - center;
    // Smooth sinusoidal S-wave + wide rounded jigsaw tab
    const base = new THREE.Vector3()
      .copy(e0)
      .multiplyScalar(1 - t)
      .addScaledVector(e1, t)
      .normalize();

    const win = Math.sin(Math.PI * t);
    const w2 = win * win;
    // Broad, smooth bell lobe with subtle organic S-curve shoulders
    const bulb = 0.175 * Math.exp(-Math.pow(dt / 0.175, 2));
    const neck =
      -0.036 *
      (Math.exp(-Math.pow((t - (center - 0.21)) / 0.085, 2)) +
        Math.exp(-Math.pow((t - (center + 0.21)) / 0.085, 2)));
    const wave = 0.022 * Math.sin(2 * Math.PI * t);
    const offset = tabSign * tabScale * chordLen * w2 * (bulb + neck + wave);

    base.addScaledVector(bNorm, offset).normalize();
    pts.push(base);
  }

  return pts;
}

/**
 * Evaluate a Coons patch on the unit sphere given the 4 curved boundary arrays
 * (each of length K + 1):
 *   bottom: u in [0..1] at v=0 (P00 -> P10)
 *   top:    u in [0..1] at v=1 (P01 -> P11)
 *   left:   v in [0..1] at u=0 (P00 -> P01)
 *   right:  v in [0..1] at u=1 (P10 -> P11)
 */
function evaluateCoonsGrid(
  bottom: THREE.Vector3[],
  top: THREE.Vector3[],
  left: THREE.Vector3[],
  right: THREE.Vector3[],
  k: number,
): THREE.Vector3[][] {
  const p00 = bottom[0];
  const p10 = bottom[k];
  const p01 = top[0];
  const p11 = top[k];

  const grid: THREE.Vector3[][] = [];
  for (let iv = 0; iv <= k; iv++) {
    const v = iv / k;
    const row: THREE.Vector3[] = [];
    for (let iu = 0; iu <= k; iu++) {
      const u = iu / k;
      if (iv === 0) {
        row.push(bottom[iu].clone());
      } else if (iv === k) {
        row.push(top[iu].clone());
      } else if (iu === 0) {
        row.push(left[iv].clone());
      } else if (iu === k) {
        row.push(right[iv].clone());
      } else {
        const pt = new THREE.Vector3()
          .addScaledVector(bottom[iu], 1 - v)
          .addScaledVector(top[iu], v)
          .addScaledVector(left[iv], 1 - u)
          .addScaledVector(right[iv], u)
          .addScaledVector(p00, -(1 - u) * (1 - v))
          .addScaledVector(p10, -u * (1 - v))
          .addScaledVector(p01, -(1 - u) * v)
          .addScaledVector(p11, -u * v)
          .normalize();
        row.push(pt);
      }
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Render a crisp 2D thumbnail showing the piece's exact curved jigsaw silhouette
 * filled with high-resolution Earth geography sampled per-pixel.
 */
interface ThumbnailScratch {
  size: number;
  mapCanvas: HTMLCanvasElement;
  mapCtx: CanvasRenderingContext2D;
  imgData: ImageData;
}

function createThumbnailScratch(size: number): ThumbnailScratch {
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const mapCtx = mapCanvas.getContext('2d')!;
  const imgData = mapCtx.createImageData(size, size);
  return { size, mapCanvas, mapCtx, imgData };
}

/**
 * Build the piece's canonical right-handed tangent basis (east, north, centerDir)
 * used identically for both the 2D tray thumbnail and spoiler-free 3D dragging.
 */
export function computePieceTangentBasis(centerDir: THREE.Vector3): {
  east: THREE.Vector3;
  north: THREE.Vector3;
} {
  const worldUp =
    Math.abs(centerDir.y) > 0.92 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const east = new THREE.Vector3().crossVectors(worldUp, centerDir).normalize();
  const north = new THREE.Vector3().crossVectors(centerDir, east).normalize();
  return { east, north };
}

function renderPieceThumbnail(
  grid: THREE.Vector3[][],
  centerDir: THREE.Vector3,
  k: number,
  earthSampler: EarthMapSampler,
  scratch: ThumbnailScratch,
): string {
  const { size, mapCanvas, mapCtx, imgData } = scratch;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Build local tangent basis (east, north) at centerDir
  const { east, north } = computePieceTangentBasis(centerDir);

  // Project boundary vertices onto tangent plane to find bounding box
  const boundary: [number, number][] = [];
  const pushPt = (p: THREE.Vector3) => {
    const rel = p.clone().sub(centerDir);
    boundary.push([rel.dot(east), rel.dot(north)]);
  };

  for (let iu = 0; iu <= k; iu++) pushPt(grid[0][iu]);
  for (let iv = 1; iv <= k; iv++) pushPt(grid[iv][k]);
  for (let iu = k - 1; iu >= 0; iu--) pushPt(grid[k][iu]);
  for (let iv = k - 1; iv >= 1; iv--) pushPt(grid[iv][0]);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [bx, by] of boundary) {
    if (bx < minX) minX = bx;
    if (bx > maxX) maxX = bx;
    if (by < minY) minY = by;
    if (by > maxY) maxY = by;
  }

  const span = Math.max(maxX - minX, maxY - minY, 0.05);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const pad = 9;
  const scale = (size - pad * 2) / span;
  const invScale = 1 / scale;

  const toCanvas = (x: number, y: number): [number, number] => [
    size * 0.5 + (x - cx) * scale,
    size * 0.5 - (y - cy) * scale,
  ];

  // Reuse offscreen pixel buffer from scratch
  const out = imgData.data;

  // Render exact per-pixel high-res Earth colors across the tangent-plane bounding region
  const cX = centerDir.x;
  const cY = centerDir.y;
  const cZ = centerDir.z;
  const eX = east.x;
  const eY = east.y;
  const eZ = east.z;
  const nX = north.x;
  const nY = north.y;
  const nZ = north.z;

  const pxMin = Math.max(0, Math.floor(size * 0.5 + (minX - cx) * scale) - 2);
  const pxMax = Math.min(size - 1, Math.ceil(size * 0.5 + (maxX - cx) * scale) + 2);
  const pyMin = Math.max(0, Math.floor(size * 0.5 - (maxY - cy) * scale) - 2);
  const pyMax = Math.min(size - 1, Math.ceil(size * 0.5 - (minY - cy) * scale) + 2);

  for (let py = pyMin; py <= pyMax; py++) {
    const ty = cy - (py + 0.5 - size * 0.5) * invScale;
    const ty2 = ty * ty;
    for (let px = pxMin; px <= pxMax; px++) {
      const tx = cx + (px + 0.5 - size * 0.5) * invScale;
      const r2 = tx * tx + ty2;
      const w = r2 < 1 ? Math.sqrt(1 - r2) : 0;

      let dx = cX * w + eX * tx + nX * ty;
      let dy = cY * w + eY * tx + nY * ty;
      let dz = cZ * w + eZ * tx + nZ * ty;
      const invLen = 1 / Math.max(1e-6, Math.hypot(dx, dy, dz));
      dx *= invLen;
      dy *= invLen;
      dz *= invLen;

      const [u, v] = dirToEquirectUV(dx, dy, dz);
      const [r, g, b] = earthSampler.sampleRgbAtUV(u, v);

      const idx = (py * size + px) * 4;
      out[idx] = r;
      out[idx + 1] = g;
      out[idx + 2] = b;
      out[idx + 3] = 255;
    }
  }
  mapCtx.putImageData(imgData, 0, 0);

  // Draw silhouette shadow, clip, and composite crisp high-res Earth pixels inside
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < boundary.length; i++) {
    const [px, py] = toCanvas(boundary[i][0], boundary[i][1]);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  ctx.shadowColor = 'rgba(10, 20, 36, 0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3.5;
  ctx.fillStyle = '#2d6ea3';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.drawImage(mapCanvas, 0, 0);
  ctx.restore();

  // Crisp ivory rim around the curved jigsaw outline
  ctx.beginPath();
  for (let i = 0; i < boundary.length; i++) {
    const [px, py] = toCanvas(boundary[i][0], boundary[i][1]);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

type Quad4 = [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];

function buildOctahedronBaseQuads(): Quad4[] {
  const baseQuads: Quad4[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const vx = new THREE.Vector3(sx, 0, 0);
        const vy = new THREE.Vector3(0, sy, 0);
        const vz = new THREE.Vector3(0, 0, sz);

        // Ensure outward CCW winding: (V0 x V1) . V2 > 0
        const v0 = vx;
        const v1 = sx * sy * sz > 0 ? vy : vz;
        const v2 = sx * sy * sz > 0 ? vz : vy;

        const c = new THREE.Vector3().add(v0).add(v1).add(v2).normalize();
        const m01 = new THREE.Vector3().add(v0).add(v1).normalize();
        const m12 = new THREE.Vector3().add(v1).add(v2).normalize();
        const m20 = new THREE.Vector3().add(v2).add(v0).normalize();

        baseQuads.push([v0, m01, c, m20]);
        baseQuads.push([v1, m12, c, m01]);
        baseQuads.push([v2, m20, c, m12]);
      }
    }
  }
  return baseQuads;
}

function buildCubeBaseQuads(): Quad4[] {
  // 6 outward-CCW cube faces projected onto the unit sphere
  const corners = [
    new THREE.Vector3(-1, -1, -1).normalize(), // 0
    new THREE.Vector3(1, -1, -1).normalize(),  // 1
    new THREE.Vector3(1, 1, -1).normalize(),   // 2
    new THREE.Vector3(-1, 1, -1).normalize(),  // 3
    new THREE.Vector3(-1, -1, 1).normalize(),  // 4
    new THREE.Vector3(1, -1, 1).normalize(),   // 5
    new THREE.Vector3(1, 1, 1).normalize(),    // 6
    new THREE.Vector3(-1, 1, 1).normalize(),   // 7
  ];
  const faceIndices: [number, number, number, number][] = [
    [4, 5, 6, 7], // +Z
    [1, 0, 3, 2], // -Z
    [5, 1, 2, 6], // +X
    [0, 4, 7, 3], // -X
    [7, 6, 2, 3], // +Y
    [0, 1, 5, 4], // -Y
  ];
  return faceIndices.map(([a, b, c, d]) => [
    corners[a].clone(),
    corners[b].clone(),
    corners[c].clone(),
    corners[d].clone(),
  ]);
}

function getIcosahedronGeometry(): { verts: THREE.Vector3[]; faces: [number, number, number][] } {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw: [number, number, number][] = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const verts = raw.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const rawFaces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  // Guarantee outward CCW winding for every triangle
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cr = new THREE.Vector3();
  const faces: [number, number, number][] = rawFaces.map(([a, b, c]) => {
    e1.subVectors(verts[b], verts[a]);
    e2.subVectors(verts[c], verts[a]);
    cr.crossVectors(e1, e2);
    return cr.dot(verts[a]) >= 0 ? [a, b, c] : [a, c, b];
  });
  return { verts, faces };
}

function buildIcosahedronBaseQuads(): Quad4[] {
  const { verts, faces } = getIcosahedronGeometry();
  const baseQuads: Quad4[] = [];
  for (const [ia, ib, ic] of faces) {
    const v0 = verts[ia];
    const v1 = verts[ib];
    const v2 = verts[ic];
    const c = new THREE.Vector3().add(v0).add(v1).add(v2).normalize();
    const m01 = new THREE.Vector3().add(v0).add(v1).normalize();
    const m12 = new THREE.Vector3().add(v1).add(v2).normalize();
    const m20 = new THREE.Vector3().add(v2).add(v0).normalize();
    baseQuads.push([v0.clone(), m01, c, m20]);
    baseQuads.push([v1.clone(), m12, c, m01]);
    baseQuads.push([v2.clone(), m20, c, m12]);
  }
  return baseQuads;
}

function buildFullereneBaseQuads(): Quad4[] {
  // Truncated Icosahedron (C60 Fullerene):
  // 12 pentagons -> 5 quads each (60) + 20 hexagons -> 6 quads each (120) = 180 base quads
  const { verts, faces } = getIcosahedronGeometry();
  const baseQuads: Quad4[] = [];

  const truncPoint = (fromIdx: number, toIdx: number): THREE.Vector3 =>
    new THREE.Vector3()
      .addScaledVector(verts[fromIdx], 2)
      .addScaledVector(verts[toIdx], 1)
      .normalize();

  // Build adjacency of each icosahedron vertex to form the 12 pentagons in CCW order
  const neighbors: Set<number>[] = Array.from({ length: verts.length }, () => new Set<number>());
  for (const [a, b, c] of faces) {
    neighbors[a].add(b);
    neighbors[a].add(c);
    neighbors[b].add(a);
    neighbors[b].add(c);
    neighbors[c].add(a);
    neighbors[c].add(b);
  }

  // 1) 12 Pentagons (around each icosahedron vertex) -> 5 quads each = 60 quads
  for (let vIdx = 0; vIdx < verts.length; vIdx++) {
    const center = verts[vIdx];
    const refUp = Math.abs(center.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const t1 = new THREE.Vector3().crossVectors(refUp, center).normalize();
    const t2 = new THREE.Vector3().crossVectors(center, t1).normalize();

    const nbrs = Array.from(neighbors[vIdx]).sort((na, nb) => {
      const angA = Math.atan2(verts[na].dot(t2), verts[na].dot(t1));
      const angB = Math.atan2(verts[nb].dot(t2), verts[nb].dot(t1));
      return angA - angB;
    });

    const ring = nbrs.map((nIdx) => truncPoint(vIdx, nIdx));
    const n = ring.length; // 5
    const mids = ring.map((p, k) => new THREE.Vector3().add(p).add(ring[(k + 1) % n]).normalize());

    for (let k = 0; k < n; k++) {
      const prevMid = mids[(k + n - 1) % n];
      baseQuads.push([ring[k].clone(), mids[k].clone(), center.clone(), prevMid.clone()]);
    }
  }

  // 2) 20 Hexagons (one on each icosahedron face) -> 6 quads each = 120 quads
  for (const [a, b, c] of faces) {
    const center = new THREE.Vector3().add(verts[a]).add(verts[b]).add(verts[c]).normalize();
    const ring = [
      truncPoint(a, b),
      truncPoint(b, a),
      truncPoint(b, c),
      truncPoint(c, b),
      truncPoint(c, a),
      truncPoint(a, c),
    ];
    const n = ring.length; // 6
    const mids = ring.map((p, k) => new THREE.Vector3().add(p).add(ring[(k + 1) % n]).normalize());

    for (let k = 0; k < n; k++) {
      const prevMid = mids[(k + n - 1) % n];
      baseQuads.push([ring[k].clone(), mids[k].clone(), center.clone(), prevMid.clone()]);
    }
  }

  return baseQuads;
}

function buildTetrahedronBaseQuads(): Quad4[] {
  // Regular Tetrahedron: 4 equilateral triangle faces -> 3 quads each = 12 base quads
  const verts = [
    new THREE.Vector3(1, 1, 1).normalize(),
    new THREE.Vector3(1, -1, -1).normalize(),
    new THREE.Vector3(-1, 1, -1).normalize(),
    new THREE.Vector3(-1, -1, 1).normalize(),
  ];
  const rawFaces: [number, number, number][] = [
    [0, 1, 2],
    [0, 3, 1],
    [0, 2, 3],
    [1, 3, 2],
  ];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cr = new THREE.Vector3();
  const baseQuads: Quad4[] = [];

  for (const [ia, ib, ic] of rawFaces) {
    e1.subVectors(verts[ib], verts[ia]);
    e2.subVectors(verts[ic], verts[ia]);
    cr.crossVectors(e1, e2);
    const [a, b, cIdx] = cr.dot(verts[ia]) >= 0 ? [ia, ib, ic] : [ia, ic, ib];
    const v0 = verts[a];
    const v1 = verts[b];
    const v2 = verts[cIdx];
    const c = new THREE.Vector3().add(v0).add(v1).add(v2).normalize();
    const m01 = new THREE.Vector3().add(v0).add(v1).normalize();
    const m12 = new THREE.Vector3().add(v1).add(v2).normalize();
    const m20 = new THREE.Vector3().add(v2).add(v0).normalize();
    baseQuads.push([v0.clone(), m01, c, m20]);
    baseQuads.push([v1.clone(), m12, c, m01]);
    baseQuads.push([v2.clone(), m20, c, m12]);
  }
  return baseQuads;
}

function buildTriacontahedronBaseQuads(): Quad4[] {
  // Rhombic Triacontahedron: 30 golden rhombic faces formed around the 30 edges
  // of the regular icosahedron (vertices = 12 icosa vertices + 20 face centers).
  const { verts, faces } = getIcosahedronGeometry();
  const faceCenters = faces.map(([a, b, c]) =>
    new THREE.Vector3().add(verts[a]).add(verts[b]).add(verts[c]).normalize(),
  );

  // Map each undirected icosahedron edge (lo_hi) to its two adjacent face indices
  const edgeToFaces = new Map<string, { a: number; b: number; faces: number[] }>();
  for (let fIdx = 0; fIdx < faces.length; fIdx++) {
    const tri = faces[fIdx];
    for (let e = 0; e < 3; e++) {
      const u = tri[e];
      const v = tri[(e + 1) % 3];
      const lo = Math.min(u, v);
      const hi = Math.max(u, v);
      const key = `${lo}_${hi}`;
      let rec = edgeToFaces.get(key);
      if (!rec) {
        rec = { a: lo, b: hi, faces: [] };
        edgeToFaces.set(key, rec);
      }
      rec.faces.push(fIdx);
    }
  }

  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cr = new THREE.Vector3();
  const baseQuads: Quad4[] = [];

  for (const rec of edgeToFaces.values()) {
    if (rec.faces.length !== 2) continue;
    const va = verts[rec.a];
    const vb = verts[rec.b];
    const c0 = faceCenters[rec.faces[0]];
    const c1 = faceCenters[rec.faces[1]];

    // Ensure outward CCW winding for [va, c0, vb, c1]
    e1.subVectors(c0, va);
    e2.subVectors(c1, va);
    cr.crossVectors(e1, e2);
    if (cr.dot(va) >= 0) {
      baseQuads.push([va.clone(), c0.clone(), vb.clone(), c1.clone()]);
    } else {
      baseQuads.push([va.clone(), c1.clone(), vb.clone(), c0.clone()]);
    }
  }

  return baseQuads;
}

/**
 * Build a complete spherical jigsaw puzzle for any supported subdivision method:
 *  - octahedron:      24 base quads × (N×N) -> 24, 96, 216, 384, 600, 864, 1176
 *  - cube:             6 base quads × (N×N) -> 24, 96, 216, 384, 600, 864, 1176
 *  - tetrahedron:     12 base quads × (N×N) -> 12, 48, 108, 192, 300, 432, 588, 768, 972, 1200
 *  - triacontahedron: 30 base quads × (N×N) -> 30, 120, 270, 480, 750, 1080
 *  - icosahedron:     60 base quads × (N×N) -> 60, 240, 540, 960, 1500
 *  - fullerene:      180 base quads × (N×N) -> 180, 720, 1620
 */
export type SurfaceRadiusFn = (nx: number, ny: number, nz: number) => number;
export type SurfaceNormalFn = (
  nx: number,
  ny: number,
  nz: number,
  out: THREE.Vector3,
  radiusOffset?: number,
) => void;

export function buildSphericalJigsaw(
  pieceCount: PieceCount,
  earthSampler: EarthMapSampler,
  seed: number = ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0),
  method: SubdivisionMethod = 'octahedron',
  generateThumbnails = true,
  includePreviewLines = false,
  radiusFn?: SurfaceRadiusFn,
  surfaceNormalFn?: SurfaceNormalFn,
): SphericalPuzzleBuild {
  const evalR: SurfaceRadiusFn = radiusFn ?? (() => OUTER_RADIUS);
  const gridRadiusOffset = OUTER_RADIUS - GRID_LINE_RADIUS;
  const innerRadiusOffset = OUTER_RADIUS - INNER_RADIUS;
  const slotRadiusOffset = OUTER_RADIUS - SLOT_RADIUS;
  const baseQuads =
    method === 'cube'
      ? buildCubeBaseQuads()
      : method === 'tetrahedron'
        ? buildTetrahedronBaseQuads()
        : method === 'triacontahedron'
          ? buildTriacontahedronBaseQuads()
          : method === 'icosahedron'
            ? buildIcosahedronBaseQuads()
            : method === 'fullerene'
              ? buildFullereneBaseQuads()
              : buildOctahedronBaseQuads();

  const subdivisions = Math.max(1, Math.round(Math.sqrt(pieceCount / baseQuads.length)));
  const edgeSegments =
    pieceCount <= 30
      ? 18
      : pieceCount <= 100
        ? 14
        : pieceCount <= 250
          ? 10
          : pieceCount <= 400
            ? 8
            : 6;
  const thumbSize =
    pieceCount <= 240
      ? 160
      : pieceCount <= 400
        ? 120
        : pieceCount <= 1000
          ? 96
          : pieceCount <= 2400
            ? 80
            : pieceCount <= 5000
              ? 64
              : 48;
  const thumbScratch = generateThumbnails ? createThumbnailScratch(thumbSize) : null;

  // Step 3 & 4: Subdivide each base quad into N x N sub-quads and canonicalize vertices
  const vertexMap = new Map<string, number>();
  const uniqueVerts: THREE.Vector3[] = [];

  const getVertexId = (v: THREE.Vector3): number => {
    const key = quantizeKey(v);
    const existing = vertexMap.get(key);
    if (existing !== undefined) return existing;
    const id = uniqueVerts.length;
    uniqueVerts.push(v.clone().normalize());
    vertexMap.set(key, id);
    return id;
  };

  const subQuadIds: [number, number, number, number][] = [];

  for (const [p00, p10, p11, p01] of baseQuads) {
    const evalBilinear = (u: number, v: number): THREE.Vector3 => {
      return new THREE.Vector3()
        .addScaledVector(p00, (1 - u) * (1 - v))
        .addScaledVector(p10, u * (1 - v))
        .addScaledVector(p11, u * v)
        .addScaledVector(p01, (1 - u) * v)
        .normalize();
    };

    for (let j = 0; j < subdivisions; j++) {
      for (let i = 0; i < subdivisions; i++) {
        const u0 = i / subdivisions;
        const u1 = (i + 1) / subdivisions;
        const v0 = j / subdivisions;
        const v1 = (j + 1) / subdivisions;

        const id00 = getVertexId(evalBilinear(u0, v0));
        const id10 = getVertexId(evalBilinear(u1, v0));
        const id11 = getVertexId(evalBilinear(u1, v1));
        const id01 = getVertexId(evalBilinear(u0, v1));
        subQuadIds.push([id00, id10, id11, id01]);
      }
    }
  }

  // Step 4.5: Safely jitter grid feature vertices on the sphere so piece shapes
  // and split locations vary on every new game while remaining strictly convex quads.
  const rng = createMulberry32(seed);
  const incidentQuads: number[][] = Array.from({ length: uniqueVerts.length }, () => []);
  const minEdgeLen = new Float32Array(uniqueVerts.length).fill(Infinity);

  for (let qIdx = 0; qIdx < subQuadIds.length; qIdx++) {
    const q = subQuadIds[qIdx];
    for (let c = 0; c < 4; c++) {
      const a = q[c];
      const b = q[(c + 1) & 3];
      incidentQuads[a].push(qIdx);
      const len = uniqueVerts[a].distanceTo(uniqueVerts[b]);
      if (len < minEdgeLen[a]) minEdgeLen[a] = len;
      if (len < minEdgeLen[b]) minEdgeLen[b] = len;
    }
  }

  const origEdgeFloor = new Float32Array(subQuadIds.length);
  for (let qIdx = 0; qIdx < subQuadIds.length; qIdx++) {
    const [i0, i1, i2, i3] = subQuadIds[qIdx];
    const m = Math.min(
      uniqueVerts[i0].distanceTo(uniqueVerts[i1]),
      uniqueVerts[i1].distanceTo(uniqueVerts[i2]),
      uniqueVerts[i2].distanceTo(uniqueVerts[i3]),
      uniqueVerts[i3].distanceTo(uniqueVerts[i0]),
    );
    origEdgeFloor[qIdx] = m * 0.52;
  }

  const t1 = new THREE.Vector3();
  const t2 = new THREE.Vector3();
  const refUp = new THREE.Vector3();
  const origPos = new THREE.Vector3();
  const candidate = new THREE.Vector3();

  for (let vid = 0; vid < uniqueVerts.length; vid++) {
    const v = uniqueVerts[vid];
    origPos.copy(v);

    // Local tangent basis at v
    if (Math.abs(v.y) > 0.9) refUp.set(1, 0, 0);
    else refUp.set(0, 1, 0);
    t1.crossVectors(refUp, v).normalize();
    t2.crossVectors(v, t1).normalize();

    const angle = rng() * Math.PI * 2;
    // Uniform-in-disk jitter up to 22% of shortest incident edge
    const jitterRatio = method === 'fullerene' ? 0.11 : 0.22;
    const maxRadius = minEdgeLen[vid] * jitterRatio;
    let radius = maxRadius * Math.sqrt(rng());

    for (let attempt = 0; attempt < 4; attempt++) {
      candidate
        .copy(origPos)
        .addScaledVector(t1, Math.cos(angle) * radius)
        .addScaledVector(t2, Math.sin(angle) * radius)
        .normalize();
      v.copy(candidate);

      let valid = true;
      for (const qIdx of incidentQuads[vid]) {
        const [i0, i1, i2, i3] = subQuadIds[qIdx];
        if (
          !isValidSphericalQuad(
            uniqueVerts[i0],
            uniqueVerts[i1],
            uniqueVerts[i2],
            uniqueVerts[i3],
            origEdgeFloor[qIdx],
          )
        ) {
          valid = false;
          break;
        }
      }
      if (valid) break;
      radius *= 0.5;
      if (attempt === 3) {
        v.copy(origPos);
      }
    }
  }

  // Step 5 & 6: Build canonical curved edges so adjacent pieces interlock seamlessly
  const edgeCache = new Map<string, THREE.Vector3[]>();
  const edgeSpanByKey = new Map<string, JigsawEdgeRibbonSpan>();
  const edgeSpans: JigsawEdgeRibbonSpan[] = [];
  const gridLinePositions: number[] = [];
  const previewRibbonPositions: number[] = [];
  const previewRibbonIndices: number[] = [];
  const previewRibbonHalfWidth =
    pieceCount <= 100 ? 0.0026 : pieceCount <= 250 ? 0.0022 : pieceCount <= 600 ? 0.0018 : 0.0015;
  const tmpPrevTanA = new THREE.Vector3();
  const tmpPrevTanB = new THREE.Vector3();
  const tmpPrevTan = new THREE.Vector3();
  const tmpPrevBinorm = new THREE.Vector3();
  const edgeTabScale = method === 'fullerene' ? 0.68 : 1.0;

  const getEdgePoints = (fromId: number, toId: number, pieceId: number): THREE.Vector3[] => {
    const lo = Math.min(fromId, toId);
    const hi = Math.max(fromId, toId);
    const key = `${lo}_${hi}`;
    let pts = edgeCache.get(key);
    if (!pts) {
      const h = hashEdge(lo, hi, seed);
      const tabSign = (h & 1) === 0 ? 1 : -1;
      const skew = (((h >>> 8) & 255) / 255 - 0.5) * 0.08;
      pts = sampleCurvedEdge(
        uniqueVerts[lo],
        uniqueVerts[hi],
        edgeSegments,
        tabSign,
        skew,
        edgeTabScale,
      );
      edgeCache.set(key, pts);

      // Add this unique curved edge once to the globe core hint grid
      for (let s = 0; s < pts.length - 1; s++) {
        const a = pts[s];
        const b = pts[s + 1];
        const ra = evalR(a.x, a.y, a.z) - gridRadiusOffset;
        const rb = evalR(b.x, b.y, b.z) - gridRadiusOffset;
        gridLinePositions.push(
          a.x * ra,
          a.y * ra,
          a.z * ra,
          b.x * rb,
          b.y * rb,
          b.z * rb,
        );
      }

      // Build surface jigsaw boundary ribbon for preview & optional placed-piece borders
      const nPts = pts.length;
      const edgeRadii = new Float32Array(nPts);
      for (let s = 0; s < nPts; s++) {
        const p = pts[s];
        const sample = earthSampler.sampleAtDir(p.x, p.y, p.z);
        const edgeElev = sample.isLand && sample.elevation > 0 ? 0.005 : 0;
        edgeRadii[s] = evalR(p.x, p.y, p.z) + edgeElev + PREVIEW_LINE_CLEARANCE;
      }
      const baseVertIdx = previewRibbonPositions.length / 3;
      const indexStart = previewRibbonIndices.length;
      const capExtend = previewRibbonHalfWidth * 0.5;
      for (let s = 0; s < nPts; s++) {
        const p = pts[s];
        if (s === 0) {
          tmpPrevTan.subVectors(pts[1], pts[0]);
        } else if (s === nPts - 1) {
          tmpPrevTan.subVectors(pts[nPts - 1], pts[nPts - 2]);
        } else {
          tmpPrevTanA.subVectors(pts[s], pts[s - 1]).normalize();
          tmpPrevTanB.subVectors(pts[s + 1], pts[s]).normalize();
          tmpPrevTan.addVectors(tmpPrevTanA, tmpPrevTanB);
          if (tmpPrevTan.lengthSq() < 1e-10) {
            tmpPrevTan.subVectors(pts[s + 1], pts[s - 1]);
          }
        }
        // Project tangent onto sphere tangent plane and normalize
        tmpPrevTan.addScaledVector(p, -tmpPrevTan.dot(p));
        if (tmpPrevTan.lengthSq() < 1e-12) {
          tmpPrevTan.set(0, 1, 0);
        } else {
          tmpPrevTan.normalize();
        }
        // Outward CCW binormal B = N x T
        tmpPrevBinorm.crossVectors(p, tmpPrevTan).normalize();

        const r = edgeRadii[s];
        const ext = s === 0 ? -capExtend : s === nPts - 1 ? capExtend : 0;
        const cx = p.x * r + tmpPrevTan.x * ext;
        const cy = p.y * r + tmpPrevTan.y * ext;
        const cz = p.z * r + tmpPrevTan.z * ext;
        const ox = tmpPrevBinorm.x * previewRibbonHalfWidth;
        const oy = tmpPrevBinorm.y * previewRibbonHalfWidth;
        const oz = tmpPrevBinorm.z * previewRibbonHalfWidth;

        // Right vertex (-B), then Left vertex (+B)
        previewRibbonPositions.push(cx - ox, cy - oy, cz - oz);
        previewRibbonPositions.push(cx + ox, cy + oy, cz + oz);
      }
      for (let s = 0; s < nPts - 1; s++) {
        const r0 = baseVertIdx + s * 2;
        const l0 = r0 + 1;
        const r1 = r0 + 2;
        const l1 = r0 + 3;
        previewRibbonIndices.push(r0, r1, l1, r0, l1, l0);
      }
      const span: JigsawEdgeRibbonSpan = {
        pieceA: pieceId,
        pieceB: -1,
        indexStart,
        indexCount: previewRibbonIndices.length - indexStart,
      };
      edgeSpanByKey.set(key, span);
      edgeSpans.push(span);
    } else {
      const span = edgeSpanByKey.get(key);
      if (span && span.pieceB === -1 && span.pieceA !== pieceId) {
        span.pieceB = pieceId;
      }
    }
    return fromId === lo ? pts : [...pts].reverse();
  };

  // Step 7 & 8: Construct 3D solid shell geometry, slot highlight geometry, and thumbnails
  const pieces: GeneratedPiece[] = [];

  for (let pid = 0; pid < subQuadIds.length; pid++) {
    const [id00, id10, id11, id01] = subQuadIds[pid];

    const bottom = getEdgePoints(id00, id10, pid); // v = 0, u: 0 -> 1
    const right = getEdgePoints(id10, id11, pid);  // u = 1, v: 0 -> 1
    const top = getEdgePoints(id01, id11, pid);    // v = 1, u: 0 -> 1
    const left = getEdgePoints(id00, id01, pid);   // u = 0, v: 0 -> 1

    const grid = evaluateCoonsGrid(bottom, top, left, right, edgeSegments);

    // Piece center direction
    const centerDir = new THREE.Vector3();
    for (let iv = 0; iv <= edgeSegments; iv++) {
      for (let iu = 0; iu <= edgeSegments; iu++) {
        centerDir.add(grid[iv][iu]);
      }
    }
    centerDir.normalize();

    const [centerU] = dirToEquirectUV(centerDir.x, centerDir.y, centerDir.z);
    const latDeg = (Math.asin(Math.max(-1, Math.min(1, centerDir.y))) * 180) / Math.PI;
    const lonDeg = (Math.atan2(centerDir.x, centerDir.z) * 180) / Math.PI;

    // Sample surface elevations & classify piece for tray filtering
    let landSamples = 0;
    let polarSamples = 0;
    let totalSamples = 0;
    const elevGrid: number[][] = [];
    const baseRadiusGrid: number[][] = [];

    for (let iv = 0; iv <= edgeSegments; iv++) {
      const elevRow: number[] = [];
      const radRow: number[] = [];
      for (let iu = 0; iu <= edgeSegments; iu++) {
        const d = grid[iv][iu];
        const s = earthSampler.sampleAtDir(d.x, d.y, d.z);
        // Subtle low-poly elevation on continents (0 on ocean, up to 0.016 on mountains)
        // Fade elevation to 0 right at the boundary so adjacent piece rims meet smoothly
        const isEdge = iu === 0 || iu === edgeSegments || iv === 0 || iv === edgeSegments;
        const elev = isEdge ? (s.isLand && s.elevation > 0 ? 0.005 : 0) : s.elevation * 0.017;
        elevRow.push(elev);
        radRow.push(evalR(d.x, d.y, d.z));
        if (s.isLand) landSamples++;
        if (s.isPolar) polarSamples++;
        totalSamples++;
      }
      elevGrid.push(elevRow);
      baseRadiusGrid.push(radRow);
    }

    let category: PieceCategory = 'ocean';
    if (polarSamples / totalSamples >= 0.45) {
      category = 'polar';
    } else if (landSamples / totalSamples >= 0.14) {
      category = 'land';
    }

    // Build combined BufferGeometry with 2 material groups:
    // Group 0: Outer Earth surface (textured)
    // Group 1: Side walls + underside (pastel ceramic ivory)
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const topIndices: number[] = [];
    const sideIndices: number[] = [];

    const k1 = edgeSegments + 1;
    const tmpSurfNormal = new THREE.Vector3();

    // 1) Outer top surface vertices: 0 .. k1*k1 - 1
    for (let iv = 0; iv <= edgeSegments; iv++) {
      for (let iu = 0; iu <= edgeSegments; iu++) {
        const d = grid[iv][iu];
        const r = baseRadiusGrid[iv][iu] + elevGrid[iv][iu];
        positions.push(d.x * r, d.y * r, d.z * r);
        if (surfaceNormalFn) {
          surfaceNormalFn(d.x, d.y, d.z, tmpSurfNormal, 0);
          normals.push(tmpSurfNormal.x, tmpSurfNormal.y, tmpSurfNormal.z);
        } else {
          normals.push(d.x, d.y, d.z);
        }

        let [u, v] = dirToEquirectUV(d.x, d.y, d.z);
        // Unwrap longitude U continuously relative to piece center to prevent dateline seam
        while (u - centerU > 0.5) u -= 1;
        while (u - centerU < -0.5) u += 1;
        uvs.push(u, v);
      }
    }

    for (let iv = 0; iv < edgeSegments; iv++) {
      for (let iu = 0; iu < edgeSegments; iu++) {
        const a = iv * k1 + iu;
        const b = iv * k1 + (iu + 1);
        const c = (iv + 1) * k1 + (iu + 1);
        const d = (iv + 1) * k1 + iu;
        topIndices.push(a, b, c, a, c, d);
      }
    }

    // 2) Inner underside vertices
    const innerBase = positions.length / 3;
    for (let iv = 0; iv <= edgeSegments; iv++) {
      for (let iu = 0; iu <= edgeSegments; iu++) {
        const d = grid[iv][iu];
        const rIn = baseRadiusGrid[iv][iu] - innerRadiusOffset;
        positions.push(d.x * rIn, d.y * rIn, d.z * rIn);
        normals.push(-d.x, -d.y, -d.z);
        uvs.push(0.5, 0.5);
      }
    }

    for (let iv = 0; iv < edgeSegments; iv++) {
      for (let iu = 0; iu < edgeSegments; iu++) {
        const a = innerBase + iv * k1 + iu;
        const b = innerBase + iv * k1 + (iu + 1);
        const c = innerBase + (iv + 1) * k1 + (iu + 1);
        const d = innerBase + (iv + 1) * k1 + iu;
        // Reverse winding for inward-facing underside
        sideIndices.push(a, c, b, a, d, c);
      }
    }

    // 3) Side wall ribbon along the 4 CCW boundary edges
    const boundaryDirs: { dir: THREE.Vector3; baseR: number; elev: number }[] = [];
    for (let iu = 0; iu <= edgeSegments; iu++) {
      boundaryDirs.push({ dir: grid[0][iu], baseR: baseRadiusGrid[0][iu], elev: elevGrid[0][iu] });
    }
    for (let iv = 1; iv <= edgeSegments; iv++) {
      boundaryDirs.push({
        dir: grid[iv][edgeSegments],
        baseR: baseRadiusGrid[iv][edgeSegments],
        elev: elevGrid[iv][edgeSegments],
      });
    }
    for (let iu = edgeSegments - 1; iu >= 0; iu--) {
      boundaryDirs.push({
        dir: grid[edgeSegments][iu],
        baseR: baseRadiusGrid[edgeSegments][iu],
        elev: elevGrid[edgeSegments][iu],
      });
    }
    for (let iv = edgeSegments - 1; iv >= 1; iv--) {
      boundaryDirs.push({ dir: grid[iv][0], baseR: baseRadiusGrid[iv][0], elev: elevGrid[iv][0] });
    }

    let innerRadiusRad = Math.PI;
    const nB = boundaryDirs.length;
    for (let i = 0; i < nB; i++) {
      const ang = centerDir.angleTo(boundaryDirs[i].dir);
      if (ang < innerRadiusRad) innerRadiusRad = ang;
    }
    for (let i = 0; i < nB; i++) {
      const curr = boundaryDirs[i];
      const next = boundaryDirs[(i + 1) % nB];
      const pTop0 = curr.dir.clone().multiplyScalar(curr.baseR + curr.elev);
      const pTop1 = next.dir.clone().multiplyScalar(next.baseR + next.elev);
      const pBot0 = curr.dir.clone().multiplyScalar(curr.baseR - innerRadiusOffset);
      const pBot1 = next.dir.clone().multiplyScalar(next.baseR - innerRadiusOffset);

      const e1 = new THREE.Vector3().subVectors(pTop1, pTop0);
      const e2 = new THREE.Vector3().subVectors(pBot0, pTop0);
      const sideN = new THREE.Vector3().crossVectors(e2, e1).normalize();

      const baseIdx = positions.length / 3;
      positions.push(
        pTop0.x, pTop0.y, pTop0.z,
        pTop1.x, pTop1.y, pTop1.z,
        pBot1.x, pBot1.y, pBot1.z,
        pBot0.x, pBot0.y, pBot0.z,
      );
      for (let k = 0; k < 4; k++) {
        normals.push(sideN.x, sideN.y, sideN.z);
        uvs.push(0.5, 0.5);
      }
      // Outward-facing wall quad
      sideIndices.push(
        baseIdx, baseIdx + 3, baseIdx + 2,
        baseIdx, baseIdx + 2, baseIdx + 1,
      );
    }

    const allIndices = [...topIndices, ...sideIndices];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(allIndices);
    geometry.addGroup(0, topIndices.length, 0);
    geometry.addGroup(topIndices.length, sideIndices.length, 1);
    geometry.computeBoundingSphere();

    // Slot highlight patch geometry (outer surface at SLOT_RADIUS)
    const slotPositions: number[] = [];
    const slotNormals: number[] = [];
    for (let iv = 0; iv <= edgeSegments; iv++) {
      for (let iu = 0; iu <= edgeSegments; iu++) {
        const d = grid[iv][iu];
        const rSlot = baseRadiusGrid[iv][iu] - slotRadiusOffset;
        slotPositions.push(d.x * rSlot, d.y * rSlot, d.z * rSlot);
        if (surfaceNormalFn) {
          surfaceNormalFn(d.x, d.y, d.z, tmpSurfNormal, -slotRadiusOffset);
          slotNormals.push(tmpSurfNormal.x, tmpSurfNormal.y, tmpSurfNormal.z);
        } else {
          slotNormals.push(d.x, d.y, d.z);
        }
      }
    }
    const slotGeometry = new THREE.BufferGeometry();
    slotGeometry.setAttribute('position', new THREE.Float32BufferAttribute(slotPositions, 3));
    slotGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(slotNormals, 3));
    slotGeometry.setIndex(topIndices);
    if (radiusFn && !surfaceNormalFn) {
      slotGeometry.computeVertexNormals();
    }
    slotGeometry.computeBoundingSphere();

    const { east, north } = computePieceTangentBasis(centerDir);
    const refBasisInvQuat = new THREE.Quaternion()
      .setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, north, centerDir))
      .invert();

    const thumbnailUrl = thumbScratch
      ? renderPieceThumbnail(grid, centerDir, edgeSegments, earthSampler, thumbScratch)
      : '';

    pieces.push({
      id: pid,
      geometry,
      slotGeometry,
      centerDir,
      refBasisInvQuat,
      innerRadiusRad,
      category,
      thumbnailUrl,
      latDeg,
      lonDeg,
    });
  }

  const gridLineGeometry = new THREE.BufferGeometry();
  gridLineGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(gridLinePositions, 3),
  );

  const edgeRibbonPositions = new Float32Array(previewRibbonPositions);
  const edgeRibbonIndices = new Uint32Array(previewRibbonIndices);
  const edgeRibbonData: JigsawEdgeRibbonData = {
    positions: edgeRibbonPositions,
    indices: edgeRibbonIndices,
    spans: edgeSpans,
  };

  let previewLineGeometry: THREE.BufferGeometry | null = null;
  if (includePreviewLines) {
    previewLineGeometry = new THREE.BufferGeometry();
    previewLineGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(edgeRibbonPositions, 3),
    );
    previewLineGeometry.setIndex(new THREE.BufferAttribute(edgeRibbonIndices, 1));
    previewLineGeometry.computeBoundingSphere();
  }

  return { pieces, gridLineGeometry, previewLineGeometry, edgeRibbonData };
}
