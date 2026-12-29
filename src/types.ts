export type PieceCount =
  | 24
  | 60
  | 96
  | 180
  | 216
  | 240
  | 384
  | 540
  | 600
  | 720
  | 864
  | 960;

export type SubdivisionMethod = 'octahedron' | 'cube' | 'icosahedron' | 'fullerene';

export interface PieceCountOption {
  count: PieceCount;
  subLabel: string;
}

export interface SubdivisionMethodMeta {
  id: SubdivisionMethod;
  label: string;
  subtitle: string;
  baseQuadCount: number;
  defaultPieceCount: PieceCount;
  quickOptions: PieceCountOption[];
  dropdownOptions: PieceCountOption[];
}

export const SUBDIVISION_METHODS: Record<SubdivisionMethod, SubdivisionMethodMeta> = {
  octahedron: {
    id: 'octahedron',
    label: '正八面体',
    subtitle: '8面×3四角形',
    baseQuadCount: 24,
    defaultPieceCount: 96,
    quickOptions: [
      { count: 24, subLabel: '入門・1×1' },
      { count: 96, subLabel: '標準・2×2' },
    ],
    dropdownOptions: [
      { count: 216, subLabel: '上級・3×3' },
      { count: 384, subLabel: '達人・4×4' },
      { count: 600, subLabel: '超人・5×5' },
      { count: 864, subLabel: '極限・6×6' },
    ],
  },
  fullerene: {
    id: 'fullerene',
    label: 'C60フラーレン',
    subtitle: '五角+六角分割',
    baseQuadCount: 180,
    defaultPieceCount: 180,
    quickOptions: [
      { count: 180, subLabel: '標準・1×1' },
      { count: 720, subLabel: '達人・2×2' },
    ],
    dropdownOptions: [],
  },
  icosahedron: {
    id: 'icosahedron',
    label: '正二十面体',
    subtitle: '20面×3四角形',
    baseQuadCount: 60,
    defaultPieceCount: 240,
    quickOptions: [
      { count: 60, subLabel: '入門・1×1' },
      { count: 240, subLabel: '標準・2×2' },
    ],
    dropdownOptions: [
      { count: 540, subLabel: '上級・3×3' },
      { count: 960, subLabel: '達人・4×4' },
    ],
  },
  cube: {
    id: 'cube',
    label: '立方体',
    subtitle: '6面グリッド',
    baseQuadCount: 6,
    defaultPieceCount: 96,
    quickOptions: [
      { count: 24, subLabel: '入門・2×2' },
      { count: 96, subLabel: '標準・4×4' },
    ],
    dropdownOptions: [
      { count: 216, subLabel: '上級・6×6' },
      { count: 384, subLabel: '達人・8×8' },
      { count: 600, subLabel: '超人・10×10' },
      { count: 864, subLabel: '極限・12×12' },
    ],
  },
};

export function getAllowedPieceCounts(method: SubdivisionMethod): PieceCount[] {
  const meta = SUBDIVISION_METHODS[method] ?? SUBDIVISION_METHODS.octahedron;
  return [
    ...meta.quickOptions.map((o) => o.count),
    ...meta.dropdownOptions.map((o) => o.count),
  ];
}

export function isValidSubdivisionMethod(v: unknown): v is SubdivisionMethod {
  return v === 'octahedron' || v === 'cube' || v === 'icosahedron' || v === 'fullerene';
}

export function isValidPieceCountForMethod(
  method: SubdivisionMethod,
  count: unknown,
): count is PieceCount {
  return typeof count === 'number' && getAllowedPieceCounts(method).includes(count as PieceCount);
}

/**
 * Returns a concise Japanese educational explanation when a (method, pieceCount) pair
 * produces the exact same spherical subdivision as another base method, or null if unique.
 *
 * Geometry note: The regular octahedron (8 triangles -> 24 base quads) and cube (6 squares ->
 * 2x2 = 24 quads) are dual polyhedra. Their 24-quad spherical meshes are identical (deltoidal
 * icositetrahedron projection), so every k×k octahedron split equals (2k)×(2k) on the cube.
 */
export function getSubdivisionEquivalenceInfo(
  method: SubdivisionMethod,
  count: PieceCount,
): string | null {
  if (method !== 'octahedron' && method !== 'cube') return null;
  const k = Math.round(Math.sqrt(count / 24));
  if (24 * k * k !== count) return null;

  if (method === 'octahedron') {
    return `「立方体」の${count}ピース（${2 * k}×${2 * k}）と幾何学的に同一の分割です。正八面体と立方体は双対多面体のため、各面を3分割した24四角形と立方体各面の2×2分割が完全に一致します。`;
  }
  return `「正八面体」の${count}ピース（${k}×${k}）と幾何学的に同一の分割です。立方体と正八面体は双対多面体のため、立方体各面の2×2分割と正八面体各面の3分割（24四角形）が完全に一致します。`;
}

export type GameMode = 'relax' | 'timeattack';
export type RotationMode = 'free' | 'orbit';
export type GlobeTheme = 'earth' | 'moon' | 'mars' | 'celestial' | 'animal';
export type GlobeVariation =
  | 'standard'
  | 'night'
  | 'antique'
  | 'antique2'
  | 'topo'
  | 'atlas'
  | 'elevation'
  | 'retro'
  | 'terraformed'
  | 'starfield'
  | 'panda'
  | 'calico'
  | 'duck';
export type TrayFilter = 'all' | 'land' | 'ocean' | 'polar';
export type GameScreen = 'title' | 'playing' | 'paused';
export type PieceCategory = 'land' | 'ocean' | 'polar';

export type BestTimes = Partial<Record<PieceCount, number | null>>;

export interface GameConfig {
  pieceCount: PieceCount;
  subdivisionMethod: SubdivisionMethod;
  mode: GameMode;
  theme: GlobeTheme;
  variation: GlobeVariation;
  hintEnabled: boolean;
  baseContrast: number; // 0.0 (v4 soft) .. 1.0 (v5 high), default 0.5 (midpoint)
  baseBlur: number; // 0.0 (sharp) .. 1.0 (heavy blur), default 0.5
  baseSaturation: number; // 0.0 (grayscale) .. 1.0 (full color), default 1.0
  rotationMode: RotationMode; // 'free' (trackball) | 'orbit' (north-up clamped)
}

export type PersistedConfig = Omit<
  GameConfig,
  'baseContrast' | 'baseBlur' | 'baseSaturation' | 'rotationMode'
>;

export interface PersistedRecords {
  schemaVersion: number;
  bestTimes: BestTimes;
  bestTimesByTheme?: Partial<Record<GlobeTheme, BestTimes>>;
  lastConfig: PersistedConfig;
}

export interface PieceInfo {
  id: number;
  category: PieceCategory;
  thumbnailUrl: string;
  placed: boolean;
  latDeg: number;
  lonDeg: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  uiScreen: GameScreen;
  completed: boolean;
  score: number;
  lives: number;
  placedCount: number;
  totalPieces: number;
  pieceCount: PieceCount;
  subdivisionMethod: SubdivisionMethod;
  mode: GameMode;
  theme: GlobeTheme;
  variation: GlobeVariation;
  hintEnabled: boolean;
  baseContrast: number;
  baseBlur: number;
  baseSaturation: number;
  rotationMode: RotationMode;
  referenceLinesVisible: boolean;
  elapsedSeconds: number;
  selectedPieceId: number | null;
  bestTimeSeconds: number | null;
  isNewBest: boolean;
  activeLandmark: string | null;
  landmarkMarkerVisible: boolean;
  puzzleSeed: number | null;
  previewLinesVisible: boolean;
  player: {
    x: number;
    y: number;
    z: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(config?: Partial<GameConfig>): void;
  setConfig(config: Partial<GameConfig>): void;
  setBaseContrast(contrast: number): void;
  setBaseBlur(blur: number): void;
  setBaseSaturation(saturation: number): void;
  setRotationMode(mode: RotationMode): void;
  levelNorth(): void;
  snapPiece(pieceId?: number): boolean;
  completeAllForTest(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
