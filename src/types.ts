export { APP_BUILD_TIME, APP_BUILD_TIME as APP_VERSION } from './buildInfo';

export type PieceCount = number;

export interface SubdivisionCustomSpec {
  baseQuadCount: number;
  edgeBase: 1 | 2;
  minMultiplier: number;
  maxMultiplier: number;
}

export const SUBDIVISION_CUSTOM_SPECS: Record<SubdivisionMethod, SubdivisionCustomSpec> = {
  octahedron: { baseQuadCount: 24, edgeBase: 2, minMultiplier: 1, maxMultiplier: 20 },
  cube: { baseQuadCount: 6, edgeBase: 1, minMultiplier: 2, maxMultiplier: 40 },
  tetrahedron: { baseQuadCount: 12, edgeBase: 2, minMultiplier: 1, maxMultiplier: 28 },
  triacontahedron: { baseQuadCount: 30, edgeBase: 1, minMultiplier: 1, maxMultiplier: 18 },
  icosahedron: { baseQuadCount: 60, edgeBase: 2, minMultiplier: 1, maxMultiplier: 12 },
  fullerene: { baseQuadCount: 180, edgeBase: 2, minMultiplier: 1, maxMultiplier: 7 },
};

export function getCustomSubdivisionSpec(method: SubdivisionMethod): SubdivisionCustomSpec {
  return SUBDIVISION_CUSTOM_SPECS[method] ?? SUBDIVISION_CUSTOM_SPECS.octahedron;
}

export function getPieceCountForMultiplier(
  method: SubdivisionMethod,
  multiplier: number,
): PieceCount {
  const spec = getCustomSubdivisionSpec(method);
  const k = Math.max(spec.minMultiplier, Math.min(spec.maxMultiplier, Math.round(multiplier)));
  return spec.baseQuadCount * k * k;
}

export function getMultiplierForPieceCount(
  method: SubdivisionMethod,
  count: PieceCount,
): number {
  const spec = getCustomSubdivisionSpec(method);
  const raw = Math.round(Math.sqrt(Math.max(1, count) / spec.baseQuadCount));
  return Math.max(spec.minMultiplier, Math.min(spec.maxMultiplier, raw));
}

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
      { count: 54, subLabel: '3分割/辺' },
    ],
    dropdownOptions: [
      { count: 96, subLabel: '4分割/辺' },
      { count: 150, subLabel: '5分割/辺' },
      { count: 216, subLabel: '6分割/辺' },
      { count: 294, subLabel: '7分割/辺' },
      { count: 384, subLabel: '8分割/辺' },
      { count: 486, subLabel: '9分割/辺' },
      { count: 600, subLabel: '10分割/辺' },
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

export interface AnySubdivisionPieceOption {
  count: PieceCount;
  method: SubdivisionMethod;
}

/**
 * Canonical priority order when multiple subdivision methods share a piece count
 * (e.g. octahedron & cube share 24, 96, 216 as geometrically identical duals).
 */
const ANY_SUBDIVISION_PRIORITY: readonly SubdivisionMethod[] = [
  'octahedron',
  'tetrahedron',
  'triacontahedron',
  'icosahedron',
  'fullerene',
  'cube',
];

const ANY_QUICK_COUNTS: readonly PieceCount[] = [12, 24];

export function getAllSubdivisionPieceOptions(maxExclusive = 250): {
  quickOptions: AnySubdivisionPieceOption[];
  dropdownOptions: AnySubdivisionPieceOption[];
} {
  const countToMethod = new Map<PieceCount, SubdivisionMethod>();
  for (const method of ANY_SUBDIVISION_PRIORITY) {
    for (const count of getAllowedPieceCounts(method)) {
      if (count < maxExclusive && !countToMethod.has(count)) {
        countToMethod.set(count, method);
      }
    }
  }

  const quickSet = new Set<PieceCount>(ANY_QUICK_COUNTS);
  const quickOptions: AnySubdivisionPieceOption[] = [];
  for (const count of ANY_QUICK_COUNTS) {
    const method = countToMethod.get(count);
    if (method) {
      quickOptions.push({ count, method });
    }
  }

  const dropdownOptions: AnySubdivisionPieceOption[] = Array.from(countToMethod.entries())
    .filter(([count]) => !quickSet.has(count))
    .sort(([a], [b]) => a - b)
    .map(([count, method]) => ({ count, method }));

  return { quickOptions, dropdownOptions };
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
  if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0) return false;
  const spec = getCustomSubdivisionSpec(method);
  if (count % spec.baseQuadCount !== 0) return false;
  const q = count / spec.baseQuadCount;
  const k = Math.round(Math.sqrt(q));
  return k >= spec.minMultiplier && k <= spec.maxMultiplier && k * k === q;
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
export type TrayTouchMode = 'two_finger_scroll' | 'standard';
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
  | 'telecom'
  | 'coastline_test'
  | 'elevation'
  | 'terraformed'
  | 'starfield'
  | 'panda'
  | 'calico'
  | 'duck'
  | 'pony';
export type TrayFilter = 'all' | 'land' | 'ocean' | 'polar';
export type GameScreen = 'title' | 'playing' | 'paused';
export type PieceCategory = 'land' | 'ocean' | 'polar';

export type BestTimes = Partial<Record<PieceCount, number | null>>;

export type BaseBlurMode = 'standard' | 'gaussian' | 'luma_preserve' | 'box';

export type HintFeatureKey = 'gridLines' | 'coreHighlight' | 'proximityGlow' | 'answerButton';

export interface GameConfig {
  pieceCount: PieceCount;
  subdivisionMethod: SubdivisionMethod;
  mode: GameMode;
  theme: GlobeTheme;
  variation: GlobeVariation;
  hintEnabled: boolean;
  hintGridLines: boolean;
  hintCoreHighlight: boolean;
  hintProximityGlow: boolean;
  hintAnswerButton: boolean;
  baseContrast: number; // 0.0 (v4 soft) .. 1.0 (v5 high), default 0.5 (midpoint)
  baseBlur: number; // 0.0 (sharp) .. 1.0 (heavy blur), default 0.5
  baseBlurMode: BaseBlurMode; // 'standard' | 'gaussian' | 'luma_preserve' | 'box'
  baseSaturation: number; // 0.0 (grayscale) .. 1.0 (full color), default 1.0
  rotationMode: RotationMode; // 'free' (trackball) | 'orbit' (north-up clamped)
  trayTouchMode: TrayTouchMode; // 'two_finger_scroll' | 'standard'
  landmarkToastMode: LandmarkToastMode; // 'all' | 'single' | 'off'
  landmarkFontSize: LandmarkFontSize; // 'small' | 'medium' | 'large'
  showPlacedBorders: boolean; // opt-in: draw jigsaw borders between placed pieces (default false)
}

export type PersistedConfig = Omit<
  GameConfig,
  | 'hintGridLines'
  | 'hintCoreHighlight'
  | 'hintProximityGlow'
  | 'hintAnswerButton'
  | 'baseContrast'
  | 'baseBlur'
  | 'baseBlurMode'
  | 'baseSaturation'
  | 'rotationMode'
  | 'trayTouchMode'
  | 'landmarkToastMode'
  | 'landmarkFontSize'
  | 'showPlacedBorders'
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

export interface GeoidMultipliers {
  oblateness: number;
  elevation: number;
  undulation: number;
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
  hintGridLines: boolean;
  hintCoreHighlight: boolean;
  hintProximityGlow: boolean;
  hintAnswerButton: boolean;
  baseContrast: number;
  baseBlur: number;
  baseBlurMode: BaseBlurMode;
  baseSaturation: number;
  rotationMode: RotationMode;
  trayTouchMode: TrayTouchMode;
  landmarkToastMode: LandmarkToastMode;
  landmarkFontSize: LandmarkFontSize;
  showPlacedBorders: boolean;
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
  geoidMultipliers: GeoidMultipliers | null;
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
  setBaseBlurMode(mode: BaseBlurMode): void;
  setBaseSaturation(saturation: number): void;
  setRotationMode(mode: RotationMode): void;
  setTrayTouchMode(mode: TrayTouchMode): void;
  setLandmarkToastMode(mode: LandmarkToastMode): void;
  setLandmarkFontSize(size: LandmarkFontSize): void;
  setShowPlacedBorders(show: boolean): void;
  setGeoidMultipliers(opts: Partial<GeoidMultipliers>): void;
  resetGeoidMultipliers(): void;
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
