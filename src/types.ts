export type PieceCount =
  | 12
  | 24
  | 30
  | 48
  | 60
  | 96
  | 108
  | 120
  | 180
  | 192
  | 216
  | 240
  | 270
  | 300
  | 384
  | 432
  | 480
  | 540
  | 588
  | 600
  | 720
  | 750
  | 768
  | 864
  | 960
  | 972
  | 1080
  | 1176
  | 1200
  | 1500
  | 1620;

export type SubdivisionMethod =
  | 'octahedron'
  | 'cube'
  | 'tetrahedron'
  | 'triacontahedron'
  | 'icosahedron'
  | 'fullerene';

export interface PieceCountOption {
  count: PieceCount;
  subLabel: string;
}

export interface SubdivisionMethodMeta {
  id: SubdivisionMethod;
  label: string;
  subtitle: string;
  faceCount: number;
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
    faceCount: 8,
    baseQuadCount: 24,
    defaultPieceCount: 96,
    quickOptions: [
      { count: 24, subLabel: '2分割/辺' },
      { count: 96, subLabel: '4分割/辺' },
    ],
    dropdownOptions: [
      { count: 216, subLabel: '6分割/辺' },
      { count: 384, subLabel: '8分割/辺' },
      { count: 600, subLabel: '10分割/辺' },
      { count: 864, subLabel: '12分割/辺' },
      { count: 1176, subLabel: '14分割/辺' },
    ],
  },
  cube: {
    id: 'cube',
    label: '立方体',
    subtitle: '6面グリッド',
    faceCount: 6,
    baseQuadCount: 6,
    defaultPieceCount: 96,
    quickOptions: [
      { count: 24, subLabel: '2分割/辺' },
      { count: 96, subLabel: '4分割/辺' },
    ],
    dropdownOptions: [
      { count: 216, subLabel: '6分割/辺' },
      { count: 384, subLabel: '8分割/辺' },
      { count: 600, subLabel: '10分割/辺' },
      { count: 864, subLabel: '12分割/辺' },
      { count: 1176, subLabel: '14分割/辺' },
    ],
  },
  tetrahedron: {
    id: 'tetrahedron',
    label: '正四面体',
    subtitle: '4面×3四角形',
    faceCount: 4,
    baseQuadCount: 12,
    defaultPieceCount: 48,
    quickOptions: [
      { count: 12, subLabel: '2分割/辺' },
      { count: 48, subLabel: '4分割/辺' },
    ],
    dropdownOptions: [
      { count: 108, subLabel: '6分割/辺' },
      { count: 192, subLabel: '8分割/辺' },
      { count: 300, subLabel: '10分割/辺' },
      { count: 432, subLabel: '12分割/辺' },
      { count: 588, subLabel: '14分割/辺' },
      { count: 768, subLabel: '16分割/辺' },
      { count: 972, subLabel: '18分割/辺' },
      { count: 1200, subLabel: '20分割/辺' },
    ],
  },
  triacontahedron: {
    id: 'triacontahedron',
    label: '菱形三十面体',
    subtitle: '30面の黄金菱形',
    faceCount: 30,
    baseQuadCount: 30,
    defaultPieceCount: 120,
    quickOptions: [
      { count: 30, subLabel: '1分割/辺' },
      { count: 120, subLabel: '2分割/辺' },
    ],
    dropdownOptions: [
      { count: 270, subLabel: '3分割/辺' },
      { count: 480, subLabel: '4分割/辺' },
      { count: 750, subLabel: '5分割/辺' },
      { count: 1080, subLabel: '6分割/辺' },
    ],
  },
  icosahedron: {
    id: 'icosahedron',
    label: '正二十面体',
    subtitle: '20面×3四角形',
    faceCount: 20,
    baseQuadCount: 60,
    defaultPieceCount: 240,
    quickOptions: [
      { count: 60, subLabel: '2分割/辺' },
      { count: 240, subLabel: '4分割/辺' },
    ],
    dropdownOptions: [
      { count: 540, subLabel: '6分割/辺' },
      { count: 960, subLabel: '8分割/辺' },
      { count: 1500, subLabel: '10分割/辺' },
    ],
  },
  fullerene: {
    id: 'fullerene',
    label: 'C60フラーレン',
    subtitle: '五角+六角分割',
    faceCount: 32,
    baseQuadCount: 180,
    defaultPieceCount: 180,
    quickOptions: [
      { count: 180, subLabel: '2分割/辺' },
      { count: 720, subLabel: '4分割/辺' },
    ],
    dropdownOptions: [
      { count: 1620, subLabel: '6分割/辺' },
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
  return (
    v === 'octahedron' ||
    v === 'cube' ||
    v === 'tetrahedron' ||
    v === 'triacontahedron' ||
    v === 'icosahedron' ||
    v === 'fullerene'
  );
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
    return `「立方体」の${count}ピース（各面 ${4 * k * k}分割）と幾何学的に同一の分割です。正八面体と立方体は双対多面体のため、各面を3分割した24四角形と立方体各面の2×2分割が完全に一致します。`;
  }
  return `「正八面体」の${count}ピース（各面 ${3 * k * k}分割）と幾何学的に同一の分割です。立方体と正八面体は双対多面体のため、立方体各面の2×2分割と正八面体各面の3分割（24四角形）が完全に一致します。`;
}

export type GameMode = 'relax' | 'timeattack';
export type RotationMode = 'free' | 'orbit';
export type LandmarkToastMode = 'all' | 'single' | 'off';
export type LandmarkFontSize = 'small' | 'medium' | 'large';
export type GlobeTheme = 'earth' | 'moon' | 'mars' | 'celestial' | 'animal';
export type GlobeVariation =
  | 'standard'
  | 'night'
  | 'antique'
  | 'atlas'
  | 'thermohaline'
  | 'iceage'
  | 'icefree'
  | 'geoid'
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
  landmarkToastMode: LandmarkToastMode; // 'all' | 'single' | 'off'
  landmarkFontSize: LandmarkFontSize; // 'small' | 'medium' | 'large'
}

export type PersistedConfig = Omit<
  GameConfig,
  | 'baseContrast'
  | 'baseBlur'
  | 'baseSaturation'
  | 'rotationMode'
  | 'landmarkToastMode'
  | 'landmarkFontSize'
>;

export interface PersistedRecords {
  schemaVersion: number;
  bestTimes: BestTimes;
  bestTimesByTheme?: Partial<Record<GlobeTheme, BestTimes>>;
  lastConfig: PersistedConfig;
}

export interface SavedPuzzleProgress {
  schemaVersion: 1;
  savedAt: number;
  config: PersistedConfig;
  seed: number;
  placedPieceIds: number[];
  pieceOrder: number[];
  elapsedSeconds: number;
  shownLandmarks: string[];
  streak: number;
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
  landmarkToastMode: LandmarkToastMode;
  landmarkFontSize: LandmarkFontSize;
  referenceLinesVisible: boolean;
  elapsedSeconds: number;
  selectedPieceId: number | null;
  bestTimeSeconds: number | null;
  isNewBest: boolean;
  activeLandmark: string | null;
  activeLandmarks: string[];
  landmarkMarkerVisible: boolean;
  puzzleSeed: number | null;
  previewLinesVisible: boolean;
  hasSavedProgress: boolean;
  language: 'ja' | 'en' | 'fr';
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
  resumeSavedGame(): boolean;
  setConfig(config: Partial<GameConfig>): void;
  setBaseContrast(contrast: number): void;
  setBaseBlur(blur: number): void;
  setBaseSaturation(saturation: number): void;
  setRotationMode(mode: RotationMode): void;
  setLandmarkToastMode(mode: LandmarkToastMode): void;
  setLandmarkFontSize(size: LandmarkFontSize): void;
  setLanguage(lang: 'ja' | 'en' | 'fr'): void;
  levelNorth(): void;
  snapPiece(pieceId?: number): boolean;
  completeAllForTest(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
