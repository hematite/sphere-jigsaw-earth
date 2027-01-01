import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import EventEmitter from 'eventemitter3';
import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import {
  EquirectCubemapBaker,
  GLOBE_THEMES,
  getResolvedGlobeStyle,
  loadEarthTextures,
  normalizeVariation,
  type BakedCubemapSet,
  type EarthTextures,
} from './earthMap';
import {
  buildSphericalJigsaw,
  type GeneratedPiece,
  type JigsawEdgeRibbonData,
} from './sphericalJigsaw';
import {
  getGeoidMaxRadius,
  getGeoidMultipliers as getGeoidMultipliersFromStore,
  getGeoidProfile,
  getGeoidRadiusFromCoords,
  getGeoidSeaLevelRadiusFromCoords,
  resetGeoidMultipliers as resetGeoidMultipliersInStore,
  sampleGeoidSurface,
  setGeoidMultipliers as setGeoidMultipliersInStore,
  type GeoidProfileKey,
  type GeoidSurfaceSample,
} from './geoid';
import { findNewlyCoveredLandmarks, type GlobeLandmark } from './landmarks';
import { getLanguage, setLanguage, t } from './i18n';
import { SoundSystem } from './audio';
import { warmupShaders } from './shaderWarmup';
import {
  SUBDIVISION_METHODS,
  isValidPieceCountForMethod,
  isValidSubdivisionMethod,
  type BaseBlurMode,
  type BestTimes,
  type GameConfig,
  type GameMode,
  type GameScreen,
  type GameStateSnapshot,
  type GeoidMultipliers,
  type GlobeTheme,
  type GlobeVariation,
  type HintFeatureKey,
  type LandmarkFontSize,
  type LandmarkToastMode,
  type PersistedConfig,
  type PersistedRecords,
  type PieceCount,
  type PieceInfo,
  type RotationMode,
  type SavedPuzzleProgress,
  type SubdivisionMethod,
  type TrayTouchMode,
} from './types';

const STORAGE_KEY = 'spherical_jigsaw_earth_records_v1';
const PROGRESS_STORAGE_KEY = 'spherical_jigsaw_earth_progress_v1';
const LANDMARK_PREFS_STORAGE_KEY = 'spherical_jigsaw_landmark_prefs_v1';
const PLACED_BORDERS_STORAGE_KEY = 'spherical_jigsaw_placed_borders_v1';
const TRAY_TOUCH_MODE_STORAGE_KEY = 'spherical_jigsaw_tray_touch_mode_v1';

function loadTrayTouchModePref(): TrayTouchMode {
  try {
    const raw = window.localStorage?.getItem(TRAY_TOUCH_MODE_STORAGE_KEY);
    if (raw === 'standard' || raw === 'two_finger_scroll') return raw;
  } catch {
    // Ignore storage access failures
  }
  return 'two_finger_scroll';
}

function saveTrayTouchModePref(mode: TrayTouchMode): void {
  try {
    window.localStorage?.setItem(TRAY_TOUCH_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access failures
  }
}

function loadPlacedBordersPref(): boolean {
  try {
    const raw = window.localStorage?.getItem(PLACED_BORDERS_STORAGE_KEY);
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // Ignore storage access failures
  }
  return false;
}

function savePlacedBordersPref(show: boolean): void {
  try {
    window.localStorage?.setItem(PLACED_BORDERS_STORAGE_KEY, show ? '1' : '0');
  } catch {
    // Ignore storage access failures
  }
}

function loadLandmarkPrefs(): {
  landmarkToastMode: LandmarkToastMode;
  landmarkFontSize: LandmarkFontSize;
} {
  try {
    const raw = window.localStorage?.getItem(LANDMARK_PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{
        landmarkToastMode: unknown;
        landmarkFontSize: unknown;
      }>;
      const mode: LandmarkToastMode =
        parsed.landmarkToastMode === 'all' || parsed.landmarkToastMode === 'off'
          ? parsed.landmarkToastMode
          : 'single';
      const fontSize: LandmarkFontSize =
        parsed.landmarkFontSize === 'small' || parsed.landmarkFontSize === 'large'
          ? parsed.landmarkFontSize
          : 'medium';
      return { landmarkToastMode: mode, landmarkFontSize: fontSize };
    }
  } catch {
    // Ignore storage access failures
  }
  return { landmarkToastMode: 'single', landmarkFontSize: 'medium' };
}

function saveLandmarkPrefs(mode: LandmarkToastMode, fontSize: LandmarkFontSize): void {
  try {
    window.localStorage?.setItem(
      LANDMARK_PREFS_STORAGE_KEY,
      JSON.stringify({ landmarkToastMode: mode, landmarkFontSize: fontSize }),
    );
  } catch {
    // Ignore storage access failures
  }
}

const INITIAL_LANDMARK_PREFS = loadLandmarkPrefs();
const INITIAL_SHOW_PLACED_BORDERS = loadPlacedBordersPref();
const INITIAL_TRAY_TOUCH_MODE = loadTrayTouchModePref();

const HINT_DETAILS_STORAGE_KEY = 'globe_puzzle_hint_details_v1';

interface HintDetailPrefs {
  hintGridLines: boolean;
  hintCoreHighlight: boolean;
  hintProximityGlow: boolean;
  hintAnswerButton: boolean;
}

function loadHintDetailPrefs(): HintDetailPrefs {
  try {
    const raw = window.localStorage?.getItem(HINT_DETAILS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Record<keyof HintDetailPrefs, unknown>>;
      return {
        hintGridLines: typeof parsed.hintGridLines === 'boolean' ? parsed.hintGridLines : true,
        hintCoreHighlight: typeof parsed.hintCoreHighlight === 'boolean' ? parsed.hintCoreHighlight : true,
        hintProximityGlow: typeof parsed.hintProximityGlow === 'boolean' ? parsed.hintProximityGlow : true,
        hintAnswerButton: typeof parsed.hintAnswerButton === 'boolean' ? parsed.hintAnswerButton : true,
      };
    }
  } catch {
    // Ignore storage access failures
  }
  return {
    hintGridLines: true,
    hintCoreHighlight: true,
    hintProximityGlow: true,
    hintAnswerButton: true,
  };
}

function saveHintDetailPrefs(prefs: HintDetailPrefs): void {
  try {
    window.localStorage?.setItem(HINT_DETAILS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage access failures
  }
}

const INITIAL_HINT_DETAILS = loadHintDetailPrefs();

const DEFAULT_CONFIG: GameConfig = {
  pieceCount: 96,
  subdivisionMethod: 'octahedron',
  mode: 'relax',
  theme: 'earth',
  variation: 'standard',
  hintEnabled: true,
  hintGridLines: INITIAL_HINT_DETAILS.hintGridLines,
  hintCoreHighlight: INITIAL_HINT_DETAILS.hintCoreHighlight,
  hintProximityGlow: INITIAL_HINT_DETAILS.hintProximityGlow,
  hintAnswerButton: INITIAL_HINT_DETAILS.hintAnswerButton,
  baseContrast: 0.5,
  baseBlur: 0.5,
  baseBlurMode: 'gaussian',
  baseSaturation: 1.0,
  rotationMode: 'free',
  trayTouchMode: INITIAL_TRAY_TOUCH_MODE,
  landmarkToastMode: INITIAL_LANDMARK_PREFS.landmarkToastMode,
  landmarkFontSize: INITIAL_LANDMARK_PREFS.landmarkFontSize,
  showPlacedBorders: INITIAL_SHOW_PLACED_BORDERS,
};

function toPersistedConfig(config: GameConfig): PersistedConfig {
  return {
    pieceCount: config.pieceCount,
    subdivisionMethod: config.subdivisionMethod,
    mode: config.mode,
    theme: config.theme,
    variation: config.variation,
    hintEnabled: config.hintEnabled,
  };
}

const DEFAULT_RECORDS: PersistedRecords = {
  schemaVersion: 1,
  bestTimes: { 24: null, 96: null, 216: null },
  bestTimesByTheme: {},
  lastConfig: toPersistedConfig(DEFAULT_CONFIG),
};

function isValidTheme(v: unknown): v is GlobeTheme {
  return v === 'earth' || v === 'moon' || v === 'mars' || v === 'celestial' || v === 'animal';
}

function hydrateBestTimes(raw: unknown): BestTimes {
  const out: BestTimes = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, val] of Object.entries(raw as Record<string, unknown>)) {
    const numKey = Number(k) as PieceCount;
    if (Number.isFinite(numKey) && typeof val === 'number' && Number.isFinite(val)) {
      out[numKey] = val;
    }
  }
  return out;
}

function hydrateSavedProgress(raw: unknown): SavedPuzzleProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawCfg = obj.config;
  if (!rawCfg || typeof rawCfg !== 'object') return null;
  const cfg = rawCfg as Record<string, unknown>;

  if (!isValidTheme(cfg.theme)) return null;
  if (!isValidSubdivisionMethod(cfg.subdivisionMethod)) return null;
  if (
    typeof cfg.pieceCount !== 'number' ||
    !isValidPieceCountForMethod(cfg.subdivisionMethod, cfg.pieceCount)
  ) {
    return null;
  }
  const pieceCount = cfg.pieceCount as PieceCount;
  const variation = normalizeVariation(cfg.theme, cfg.variation);
  const mode: GameMode = cfg.mode === 'timeattack' ? 'timeattack' : 'relax';
  const hintEnabled = typeof cfg.hintEnabled === 'boolean' ? cfg.hintEnabled : true;

  const seed = typeof obj.seed === 'number' && Number.isFinite(obj.seed) ? (obj.seed >>> 0) : 0;
  if (seed === 0) return null;

  const rawPlaced = Array.isArray(obj.placedPieceIds) ? obj.placedPieceIds : [];
  const placedSet = new Set<number>();
  for (const id of rawPlaced) {
    if (typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < pieceCount) {
      placedSet.add(id);
    }
  }
  // Ignore already-completed puzzles
  if (placedSet.size >= pieceCount) return null;

  const rawOrder = Array.isArray(obj.pieceOrder) ? obj.pieceOrder : [];
  const orderSet = new Set<number>();
  const pieceOrder: number[] = [];
  for (const id of rawOrder) {
    if (
      typeof id === 'number' &&
      Number.isInteger(id) &&
      id >= 0 &&
      id < pieceCount &&
      !orderSet.has(id)
    ) {
      orderSet.add(id);
      pieceOrder.push(id);
    }
  }
  for (let id = 0; id < pieceCount; id++) {
    if (!orderSet.has(id)) pieceOrder.push(id);
  }

  const elapsedSeconds =
    typeof obj.elapsedSeconds === 'number' && Number.isFinite(obj.elapsedSeconds) && obj.elapsedSeconds >= 0
      ? obj.elapsedSeconds
      : 0;
  const shownLandmarks = Array.isArray(obj.shownLandmarks)
    ? obj.shownLandmarks.filter((s): s is string => typeof s === 'string' && s.length > 0)
    : [];
  const streak =
    typeof obj.streak === 'number' && Number.isInteger(obj.streak) && obj.streak >= 0
      ? obj.streak
      : 0;
  const savedAt =
    typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt) ? obj.savedAt : Date.now();

  return {
    schemaVersion: 1,
    savedAt,
    config: {
      pieceCount,
      subdivisionMethod: cfg.subdivisionMethod,
      mode,
      theme: cfg.theme,
      variation,
      hintEnabled,
    },
    seed,
    placedPieceIds: [...placedSet],
    pieceOrder,
    elapsedSeconds,
    shownLandmarks,
    streak,
  };
}

interface PieceRuntime {
  data: GeneratedPiece;
  mesh: THREE.Mesh;
  placed: boolean;
  // Snap animation state
  snapping: boolean;
  snapProgress: number;
  snapStartQuat: THREE.Quaternion;
  snapStartPos: THREE.Vector3;
  // Brief celebratory pop scale
  flashTimer: number;
}

interface SparkleParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  color: THREE.Color;
  scale: number;
}

const IDENTITY_QUAT = new THREE.Quaternion();
const ZERO_VEC = new THREE.Vector3(0, 0, 0);
const UP_VEC = new THREE.Vector3(0, 1, 0);
const DRAG_SPHERE_RADIUS = 1.055;
const HOVER_OFFSET = 0.058;
const DRAG_ALIGN_FULL_ANGLE = Math.PI / 2;
const DRAG_ALIGN_FADE_END_ANGLE = (3 * Math.PI) / 4;
const TOUCH_DRAG_OFFSET_Y = 60;
const TOUCH_OFFSET_RAMP_SEC = 0.12;
const LANDMARK_ARROW_HOVER_BASE = 0.068;
const LANDMARK_ARROW_BOB_AMP = 0.022;
// Gentle North-Up auto-leveling in Free Rotation mode:
// Top angular speed is computed directly from a 15-second full 180-deg (π rad) return,
// with smooth cosine S-curve ease-in / ease-out ramps applied at start and end.
const FREE_AUTO_LEVEL_FULL_RETURN_SEC = 15;
const FREE_AUTO_LEVEL_TOP_SPEED = Math.PI / FREE_AUTO_LEVEL_FULL_RETURN_SEC;
const FREE_AUTO_LEVEL_RAMP_SEC = 3.0;
// Smooth camera focus (landmark centering & hint focus):
// C1 cosine-ramped trapezoidal velocity profile with strict upper bounds on
// angular velocity (rad/s) and angular acceleration (rad/s^2), so typical
// rotations complete in ~1.0s and even ~180-deg swings remain calm and smooth.
const CAMERA_FOCUS_MAX_SPEED = 2.8; // rad/s (~160 deg/s)
const CAMERA_FOCUS_MAX_ACCEL = 7.2; // rad/s^2 (~412 deg/s^2)
const CAMERA_FOCUS_FULL_RAMP_SEC =
  (Math.PI * CAMERA_FOCUS_MAX_SPEED) / (2 * CAMERA_FOCUS_MAX_ACCEL);

export interface DragVisualState {
  active: boolean;
  isTouch: boolean;
  clientX: number;
  clientY: number;
  offsetY: number;
  hitGlobe: boolean;
}

export interface ToastPayload {
  title?: string;
  body: string;
  kind?: 'info' | 'landmark';
}

export interface LandmarkMarkerEntry {
  landmark: GlobeLandmark;
  rootGroup: THREE.Group;
  arrowGroup: THREE.Group;
  dir: THREE.Vector3;
  age: number;
}

export interface GameEvents {
  stateChange: (snapshot: GameStateSnapshot) => void;
  piecesChanged: (pieces: PieceInfo[]) => void;
  dragUpdate: (drag: DragVisualState) => void;
  toast: (payload: string | ToastPayload) => void;
  landmarkToasts: (landmarks: GlobeLandmark[]) => void;
  dismissLandmarkToast: () => void;
  ready: () => void;
  recordsLoaded: (records: PersistedRecords) => void;
  savedProgressChanged: (progress: SavedPuzzleProgress | null) => void;
}

export class SphericalJigsawGame extends EventEmitter<GameEvents> {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private timer: THREE.Timer;
  private rafId: number | null = null;
  private disposed = false;

  // Textures & shared materials
  private textureCache = new Map<string, EarthTextures>();
  private cubemapBaker = new EquirectCubemapBaker();
  private cubemapCache = new Map<string, BakedCubemapSet>();
  private themeLoadSeq = 0;
  private earthTextures: EarthTextures | null = null;
  private earthMaterial: THREE.MeshStandardMaterial;
  private geoidReliefUniforms = {
    uGeoidRelief: { value: 0.0 },
  };
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private earthCubeUniforms = {
    uAlbedoCube: { value: null as THREE.CubeTexture | null },
  };
  private sideMaterial: THREE.MeshStandardMaterial;
  private coreMaterial: THREE.MeshStandardMaterial;
  private coreContrastUniforms = {
    uCoreLowCube: { value: null as THREE.CubeTexture | null },
    uCoreHighCube: { value: null as THREE.CubeTexture | null },
    uContrast: { value: 0.5 },
    uBlur: { value: 0.5 },
    uBlurMode: { value: 1 },
    uSaturation: { value: 1.0 },
  };
  private readonly coreHintOffLowColor = new THREE.Color(0x6f849c);
  private readonly coreHintOffHighColor = new THREE.Color(0xdbe4ee);
  private gridLineMaterial: THREE.LineBasicMaterial;
  private previewLineMaterial: THREE.MeshBasicMaterial;
  private placedBorderMaterial: THREE.MeshBasicMaterial;
  private slotGlowMaterial: THREE.ShaderMaterial;
  private atmoMaterial: THREE.ShaderMaterial;

  // Base sphere reference lines (equator, 90-deg meridians, lunar terminator, celestial ecliptic)
  private referenceLinesGroup: THREE.Group;
  private refEquatorMat: THREE.LineBasicMaterial;
  private refMeridian0Mat: THREE.LineBasicMaterial;
  private refMeridian180Mat: THREE.LineBasicMaterial;
  private refMeridian90Mat: THREE.LineBasicMaterial;
  private refEclipticMat: THREE.LineBasicMaterial;
  private refEclipticLine: THREE.Line;

  // Scene hierarchy
  private globeGroup: THREE.Group;
  private coreMesh: THREE.Mesh;
  private coreBaseDirs: Float32Array;
  private atmosphereMesh: THREE.Mesh;
  private atmoBaseDirs: Float32Array;
  private geoidSilhouetteMesh: THREE.Mesh;
  private geoidSilhouetteMaterial: THREE.ShaderMaterial;
  private activeGeoidProfile: GeoidProfileKey | null = null;
  private geoidRebuildRafId: number | null = null;
  private get isGeoidActive(): boolean {
    return this.activeGeoidProfile !== null;
  }
  private piecesGroup: THREE.Group;
  private gridLines: THREE.LineSegments | null = null;
  private previewLines: THREE.Mesh | null = null;
  private placedBordersMesh: THREE.Mesh | null = null;
  private placedBorderRibbonData: JigsawEdgeRibbonData | null = null;
  private placedBorderIndexArray: Uint32Array | null = null;
  private placedBorderActiveIndexCount = 0;
  private slotGlowMesh: THREE.Mesh | null = null;

  // Floating 3D red arrow markers for completed landmarks (attached to globeGroup)
  private landmarkMarkersContainer: THREE.Group;
  private landmarkArrowGeo: THREE.ExtrudeGeometry;
  private landmarkArrowMaterials: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
  private activeLandmarkMarkers: LandmarkMarkerEntry[] = [];

  // Pooled sparkle burst InstancedMesh
  private sparklePool: SparkleParticle[] = [];
  private sparkleMesh: THREE.InstancedMesh;
  private dummyObj = new THREE.Object3D();

  // Puzzle state
  private config: GameConfig = { ...DEFAULT_CONFIG };
  private records: PersistedRecords = structuredClone(DEFAULT_RECORDS);
  private savedProgress: SavedPuzzleProgress | null = null;
  private unsubscribeAutoSave: (() => void) | null = null;
  private uiScreen: GameScreen = 'title';
  private pieces: PieceRuntime[] = [];
  private pieceOrder: number[] = [];
  private placedCount = 0;
  private completed = false;
  private elapsedSeconds = 0;
  private streak = 0;
  private isNewBest = false;
  private totalTime = 0;
  private shownLandmarks = new Set<string>();
  private lastPreviewSeed: number | null = null;
  private lastGameSeed: number | null = null;
  private currentPuzzleSeed: number | null = null;
  private seedCounter = 0;

  // Drag / selection state
  private selectedPieceId: number | null = null;
  private draggingPieceId: number | null = null;
  private dragPointerId: number | null = null;
  private dragIsTouch = false;
  private dragOffsetY = 0;
  private dragElapsed = 0;
  private dragClientX = 0;
  private dragClientY = 0;
  private dragSurfaceDir = new THREE.Vector3(0, 0, 1);
  private dragHasHitGlobe = false;
  private dragNearTarget = false;
  private hintPulseTimer = 0;
  private cameraFocusActive = false;
  private cameraFocusStartDir = new THREE.Vector3(0, 0, 1);
  private cameraFocusTargetDir = new THREE.Vector3(0, 0, 1);
  private cameraFocusAxis = new THREE.Vector3(0, 1, 0);
  private cameraFocusStartUp = new THREE.Vector3(0, 1, 0);
  private cameraFocusTotalAngle = 0;
  private cameraFocusElapsed = 0;
  private cameraFocusPeakSpeed = CAMERA_FOCUS_MAX_SPEED;
  private cameraFocusRampDur = CAMERA_FOCUS_FULL_RAMP_SEC;
  private cameraFocusCruiseDur = 0;
  private upLerpTarget: THREE.Vector3 | null = null;

  // Free rotation (quaternion trackball) state
  private freePointers = new Map<number, { x: number; y: number }>();
  private freePrevPinchDist = 0;
  private freePrevPinchAngle = 0;
  private freeRollDragging = false;
  private freeAngVel = new THREE.Vector3();
  private freeAutoLevelDelay = 0;
  private freeAutoLevelActive = false;
  private freeAutoLevelElapsed = 0;
  private freeAutoLevelStartUp = new THREE.Vector3(0, 1, 0);
  private freeAutoLevelViewDir = new THREE.Vector3(0, 0, 1);
  private freeAutoLevelTotalAngle = 0;
  private freeAutoLevelSign = 1;
  private freeAutoLevelPeakSpeed = FREE_AUTO_LEVEL_TOP_SPEED;
  private freeAutoLevelRampDur = FREE_AUTO_LEVEL_RAMP_SEC;
  private freeAutoLevelCruiseDur = 0;

  // Raycasting & drag orientation helpers
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private dragSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), DRAG_SPHERE_RADIUS);
  private rayHitPoint = new THREE.Vector3();
  private dragInvGlobeQuat = new THREE.Quaternion();
  private dragCamUp = new THREE.Vector3();
  private dragCamRight = new THREE.Vector3();
  private dragHitNorth = new THREE.Vector3();
  private dragHitEast = new THREE.Vector3();
  private dragBasisMat = new THREE.Matrix4();
  private dragTargetQuat = new THREE.Quaternion();

  // Audio
  public readonly sound = new SoundSystem();

  // Keyboard & Gamepad orbit input
  private pressedKeys = new Set<string>();
  private sphericalTmp = new THREE.Spherical();

  // Bound event listeners
  private resizeObserver: ResizeObserver | null = null;
  private onResizeBound: () => void;
  private onControlsStartBound: () => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onTouchMoveBound: (e: TouchEvent) => void;
  private onCanvasPointerDownBound: (e: PointerEvent) => void;
  private onCanvasWheelBound: (e: WheelEvent) => void;
  private onCanvasContextMenuBound: (e: MouseEvent) => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onVisibilityChangeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    super();
    this.canvas = canvas;
    this.timer = new THREE.Timer();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    this.camera.position.set(0, 0.65, 3.25);
    this.scene.add(this.camera);

    // Calm studio gradient sky dome
    const skyGeo = new THREE.SphereGeometry(28, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#1a2638') },
        uHorizon: { value: new THREE.Color('#273952') },
        uGround: { value: new THREE.Color('#162030') },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(max(h, 1e-4), 0.65))
            : mix(uHorizon, uGround, pow(max(-h, 1e-4), 0.65));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.frustumCulled = false;
    this.scene.add(skyMesh);

    // Subtle soft ambient dust/stars far in background for depth without distraction
    this.scene.add(this.createSubtleStarfield());

    // Balanced studio 3-point lighting attached to camera so every rotated face of Earth is evenly lit
    this.hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0x3a4d6b, 1.45);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff9f0, 1.9);
    this.keyLight.position.set(3.5, 4.2, 5.2);
    this.camera.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xaad8ff, 0.78);
    this.rimLight.position.set(-4.5, -2.0, -2.5);
    this.camera.add(this.rimLight);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.05;
    this.controls.maxDistance = 4.9;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.9;

    // Shared materials (seamless cubemap sampling eliminates polar pinching/noise)
    this.earthMaterial = new THREE.MeshStandardMaterial({
      roughness: 0.5,
      metalness: 0.04,
      flatShading: true,
    });
    this.earthMaterial.customProgramCacheKey = () => 'earth-cubemap-geoid-v4';
    this.earthMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uAlbedoCube = this.earthCubeUniforms.uAlbedoCube;
      shader.uniforms.uGeoidRelief = this.geoidReliefUniforms.uGeoidRelief;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vPieceDir;
          varying vec3 vSmoothViewNormal;
          varying float vSlopeSteepness;`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          vSmoothViewNormal = normalize(normalMatrix * objectNormal);
          vSlopeSteepness = clamp(1.0 - max(dot(normalize(objectNormal), normalize(position)), 0.0), 0.0, 1.0);`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vPieceDir = normalize(position);`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform samplerCube uAlbedoCube;
          uniform float uGeoidRelief;
          varying vec3 vPieceDir;
          varying vec3 vSmoothViewNormal;
          varying float vSlopeSteepness;
          vec3 pieceCubeSrgbToLinear(vec3 c) {
            vec3 lo = c / 12.92;
            vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
            return mix(lo, hi, step(vec3(0.04045), c));
          }`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 pieceCubeSrgb = texture(uAlbedoCube, normalize(vPieceDir)).rgb;
          vec3 pieceCubeCol = pieceCubeSrgbToLinear(pieceCubeSrgb);
          diffuseColor.rgb *= pieceCubeCol;`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
          if (uGeoidRelief > 0.001) {
            vec3 geoidSmoothN = normalize(vSmoothViewNormal) * faceDirection;
            normal = normalize(mix(normal, geoidSmoothN, uGeoidRelief));
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if (uGeoidRelief > 0.001) {
            float slopeMask = smoothstep(0.004, 0.11, vSlopeSteepness);
            float geoidRough = mix(0.42, 0.76, slopeMask);
            roughnessFactor = mix(roughnessFactor, geoidRough, uGeoidRelief);
          }`,
        );
    };

    this.sideMaterial = new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.68,
      metalness: 0.02,
      flatShading: true,
    });

    this.coreMaterial = new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.07,
      roughness: 0.86,
      metalness: 0.04,
    });
    this.coreMaterial.customProgramCacheKey = () => 'core-cubemap-contrast-blur-sat-v6';
    this.coreMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uCoreLowCube = this.coreContrastUniforms.uCoreLowCube;
      shader.uniforms.uCoreHighCube = this.coreContrastUniforms.uCoreHighCube;
      shader.uniforms.uContrast = this.coreContrastUniforms.uContrast;
      shader.uniforms.uBlur = this.coreContrastUniforms.uBlur;
      shader.uniforms.uBlurMode = this.coreContrastUniforms.uBlurMode;
      shader.uniforms.uSaturation = this.coreContrastUniforms.uSaturation;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vCoreDir;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vCoreDir = normalize(position);`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform samplerCube uCoreLowCube;
          uniform samplerCube uCoreHighCube;
          uniform float uContrast;
          uniform float uBlur;
          uniform int uBlurMode;
          uniform float uSaturation;
          varying vec3 vCoreDir;
          vec3 coreCubeSrgbToLinear(vec3 c) {
            vec3 lo = c / 12.92;
            vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
            return mix(lo, hi, step(vec3(0.04045), c));
          }
          vec3 sampleCoreTex(samplerCube cube, vec3 d, float lod) {
            return coreCubeSrgbToLinear(textureLod(cube, normalize(d), lod).rgb);
          }
          vec3 sampleCoreCubeBlurred(samplerCube cube, vec3 dir, float blurAmt, int blurMode) {
            vec3 n = normalize(dir);
            vec3 sharp = coreCubeSrgbToLinear(texture(cube, n).rgb);
            if (blurAmt <= 0.002) {
              return sharp;
            }
            vec3 refAxis = abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
            vec3 t1 = normalize(cross(refAxis, n));
            vec3 t2 = normalize(cross(n, t1));
            float blend = smoothstep(0.0, 0.06, blurAmt);

            if (blurMode == 1) {
              // 13-tap isotropic 2-ring Gaussian blur at gentle LOD
              float r = 0.004 + blurAmt * blurAmt * 0.055;
              float rIn = r * 0.5;
              float rDiag = r * 0.70710678;
              float lod = blurAmt * 2.4;
              vec3 c = sampleCoreTex(cube, n, lod) * 0.18;
              c += sampleCoreTex(cube, n + t1 * rIn, lod) * 0.095;
              c += sampleCoreTex(cube, n - t1 * rIn, lod) * 0.095;
              c += sampleCoreTex(cube, n + t2 * rIn, lod) * 0.095;
              c += sampleCoreTex(cube, n - t2 * rIn, lod) * 0.095;
              c += sampleCoreTex(cube, n + t1 * r, lod) * 0.055;
              c += sampleCoreTex(cube, n - t1 * r, lod) * 0.055;
              c += sampleCoreTex(cube, n + t2 * r, lod) * 0.055;
              c += sampleCoreTex(cube, n - t2 * r, lod) * 0.055;
              c += sampleCoreTex(cube, n + t1 * rDiag + t2 * rDiag, lod) * 0.055;
              c += sampleCoreTex(cube, n - t1 * rDiag + t2 * rDiag, lod) * 0.055;
              c += sampleCoreTex(cube, n + t1 * rDiag - t2 * rDiag, lod) * 0.055;
              c += sampleCoreTex(cube, n - t1 * rDiag - t2 * rDiag, lod) * 0.055;
              return mix(sharp, c, blend);
            }

            if (blurMode == 2) {
              // Luminance-preserving (Max/Glow-weighted) blur for thin bright lines
              float r = 0.0035 + blurAmt * blurAmt * 0.048;
              float rIn = r * 0.5;
              float rDiag = r * 0.70710678;
              float lod = blurAmt * 1.6;
              vec3 taps[13];
              float weights[13];
              float falloff[13];
              taps[0] = sampleCoreTex(cube, n, lod); weights[0] = 0.18; falloff[0] = 1.00;
              taps[1] = sampleCoreTex(cube, n + t1 * rIn, lod); weights[1] = 0.095; falloff[1] = 0.88;
              taps[2] = sampleCoreTex(cube, n - t1 * rIn, lod); weights[2] = 0.095; falloff[2] = 0.88;
              taps[3] = sampleCoreTex(cube, n + t2 * rIn, lod); weights[3] = 0.095; falloff[3] = 0.88;
              taps[4] = sampleCoreTex(cube, n - t2 * rIn, lod); weights[4] = 0.095; falloff[4] = 0.88;
              taps[5] = sampleCoreTex(cube, n + t1 * r, lod); weights[5] = 0.055; falloff[5] = 0.72;
              taps[6] = sampleCoreTex(cube, n - t1 * r, lod); weights[6] = 0.055; falloff[6] = 0.72;
              taps[7] = sampleCoreTex(cube, n + t2 * r, lod); weights[7] = 0.055; falloff[7] = 0.72;
              taps[8] = sampleCoreTex(cube, n - t2 * r, lod); weights[8] = 0.055; falloff[8] = 0.72;
              taps[9] = sampleCoreTex(cube, n + t1 * rDiag + t2 * rDiag, lod); weights[9] = 0.055; falloff[9] = 0.72;
              taps[10] = sampleCoreTex(cube, n - t1 * rDiag + t2 * rDiag, lod); weights[10] = 0.055; falloff[10] = 0.72;
              taps[11] = sampleCoreTex(cube, n + t1 * rDiag - t2 * rDiag, lod); weights[11] = 0.055; falloff[11] = 0.72;
              taps[12] = sampleCoreTex(cube, n - t1 * rDiag - t2 * rDiag, lod); weights[12] = 0.055; falloff[12] = 0.72;
              vec3 avgCol = vec3(0.0);
              vec3 lumaAccum = vec3(0.0);
              float lumaWeightSum = 0.0;
              vec3 peakCol = vec3(0.0);
              for (int i = 0; i < 13; i++) {
                vec3 s = taps[i];
                float w = weights[i];
                avgCol += s * w;
                float luma = dot(s, vec3(0.2126, 0.7152, 0.0722));
                float lw = w * (1.0 + 4.5 * luma);
                lumaAccum += s * lw;
                lumaWeightSum += lw;
                peakCol = max(peakCol, s * falloff[i]);
              }
              vec3 lumaAvg = lumaAccum / max(lumaWeightSum, 0.0001);
              vec3 glowPreserved = max(lumaAvg, mix(avgCol, peakCol, 0.72));
              vec3 c = mix(avgCol, glowPreserved, 0.65 * smoothstep(0.0, 0.3, blurAmt));
              return mix(sharp, c, blend);
            }

            if (blurMode == 3) {
              // Uniform 3x3 tangent-plane Box blur
              float r = 0.0035 + blurAmt * blurAmt * 0.046;
              float lod = blurAmt * 2.8;
              vec3 c = sampleCoreTex(cube, n, lod);
              c += sampleCoreTex(cube, n + t1 * r, lod);
              c += sampleCoreTex(cube, n - t1 * r, lod);
              c += sampleCoreTex(cube, n + t2 * r, lod);
              c += sampleCoreTex(cube, n - t2 * r, lod);
              c += sampleCoreTex(cube, n + t1 * r + t2 * r, lod);
              c += sampleCoreTex(cube, n - t1 * r + t2 * r, lod);
              c += sampleCoreTex(cube, n + t1 * r - t2 * r, lod);
              c += sampleCoreTex(cube, n - t1 * r - t2 * r, lod);
              c /= 9.0;
              return mix(sharp, c, blend);
            }

            // Default (mode 0): Standard 5-tap Mipmap LOD blur
            float lod = blurAmt * 4.8;
            float off = 0.0038 * exp2(lod);
            vec3 c = sampleCoreTex(cube, n, lod) * 0.4;
            c += sampleCoreTex(cube, n + t1 * off + t2 * off, lod) * 0.15;
            c += sampleCoreTex(cube, n - t1 * off + t2 * off, lod) * 0.15;
            c += sampleCoreTex(cube, n + t1 * off - t2 * off, lod) * 0.15;
            c += sampleCoreTex(cube, n - t1 * off - t2 * off, lod) * 0.15;
            return mix(sharp, c, blend);
          }
          vec3 applyCoreSaturation(vec3 rgb, float sat) {
            float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
            return max(vec3(0.0), mix(vec3(luma), rgb, sat));
          }`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 coreLowCol = sampleCoreCubeBlurred(uCoreLowCube, vCoreDir, uBlur, uBlurMode);
          vec3 coreHighCol = sampleCoreCubeBlurred(uCoreHighCube, vCoreDir, uBlur, uBlurMode);
          vec3 coreFinalCol = applyCoreSaturation(mix(coreLowCol, coreHighCol, uContrast), uSaturation);
          diffuseColor.rgb *= coreFinalCol;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance *= coreFinalCol;`,
        );
    };

    this.gridLineMaterial = new THREE.LineBasicMaterial({
      color: 0x99d8f5,
      transparent: true,
      opacity: 0.34,
    });

    this.previewLineMaterial = new THREE.MeshBasicMaterial({
      color: 0xeaf7ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.placedBorderMaterial = new THREE.MeshBasicMaterial({
      color: 0xeaf7ff,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.slotGlowMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uColorA: { value: new THREE.Color('#ffe58f') },
        uColorB: { value: new THREE.Color('#7ee8fa') },
      },
      vertexShader: `
        varying vec3 vNormalW;
        void main() {
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vNormalW;
        void main() {
          float pulse = 0.65 + 0.35 * sin(uTime * 5.2);
          vec3 col = mix(uColorB, uColorA, 0.5 + 0.5 * sin(uTime * 3.1));
          float alpha = uIntensity * pulse * 0.78;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    // Globe hierarchy
    this.globeGroup = new THREE.Group();
    this.scene.add(this.globeGroup);

    // Geodesic icosahedral base sphere eliminates polar vertex pinching
    const coreGeo = new THREE.IcosahedronGeometry(0.946, 8);
    const corePosAttr = coreGeo.getAttribute('position');
    this.coreBaseDirs = new Float32Array(corePosAttr.count * 3);
    for (let i = 0; i < corePosAttr.count; i++) {
      const vx = corePosAttr.getX(i);
      const vy = corePosAttr.getY(i);
      const vz = corePosAttr.getZ(i);
      const invLen = 1 / Math.max(1e-8, Math.hypot(vx, vy, vz));
      this.coreBaseDirs[i * 3] = vx * invLen;
      this.coreBaseDirs[i * 3 + 1] = vy * invLen;
      this.coreBaseDirs[i * 3 + 2] = vz * invLen;
    }
    this.coreMesh = new THREE.Mesh(coreGeo, this.coreMaterial);
    this.globeGroup.add(this.coreMesh);

    // Base sphere reference lines (equator, 90-deg meridians, lunar terminator, celestial ecliptic)
    this.refEquatorMat = new THREE.LineBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.refMeridian0Mat = new THREE.LineBasicMaterial({
      color: 0xaee8ff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.refMeridian180Mat = new THREE.LineBasicMaterial({
      color: 0x9ad4f2,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.refMeridian90Mat = new THREE.LineBasicMaterial({
      color: 0x9ad4f2,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.refEclipticMat = new THREE.LineBasicMaterial({
      color: 0xffd966,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const refBuilt = this.buildReferenceLines(null);
    this.referenceLinesGroup = refBuilt.group;
    this.refEclipticLine = refBuilt.eclipticLine;
    this.globeGroup.add(this.referenceLinesGroup);

    // Subtle pastel Fresnel atmosphere halo
    const atmoGeo = new THREE.SphereGeometry(1.095, 48, 32);
    const atmoPosAttr = atmoGeo.getAttribute('position');
    this.atmoBaseDirs = new Float32Array(atmoPosAttr.count * 3);
    for (let i = 0; i < atmoPosAttr.count; i++) {
      const vx = atmoPosAttr.getX(i);
      const vy = atmoPosAttr.getY(i);
      const vz = atmoPosAttr.getZ(i);
      const invLen = 1 / Math.max(1e-8, Math.hypot(vx, vy, vz));
      this.atmoBaseDirs[i * 3] = vx * invLen;
      this.atmoBaseDirs[i * 3 + 1] = vy * invLen;
      this.atmoBaseDirs[i * 3 + 2] = vz * invLen;
    }
    this.atmoMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#8cd7ff') },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(0.68 - dot(vNormal, vViewDir), 0.0, 1.0), 2.4);
          gl_FragColor = vec4(uColor, rim * 0.42);
        }
      `,
    });
    this.atmosphereMesh = new THREE.Mesh(atmoGeo, this.atmoMaterial);
    this.globeGroup.add(this.atmosphereMesh);

    // Billboarded dashed gray reference circle showing the mean spherical Earth silhouette (R = 1.0)
    // when the deformed Geoid variation is active.
    const silhouetteGeo = new THREE.RingGeometry(0.9915, 1.0085, 160, 1);
    this.geoidSilhouetteMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color('#b8c2cf') },
        uOpacity: { value: 0.88 },
        uDashes: { value: 44.0 },
      },
      vertexShader: `
        varying vec2 vLocalPos;
        void main() {
          vLocalPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uDashes;
        varying vec2 vLocalPos;
        void main() {
          float r = length(vLocalPos);
          float radialAlpha = 1.0 - smoothstep(0.0064, 0.0085, abs(r - 1.0));
          float angle = atan(vLocalPos.y, vLocalPos.x);
          float phase = fract((angle / 6.28318530718 + 0.5) * uDashes);
          float dashAlpha = smoothstep(0.0, 0.04, phase) * (1.0 - smoothstep(0.56, 0.60, phase));
          float alpha = radialAlpha * dashAlpha * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
    this.geoidSilhouetteMesh = new THREE.Mesh(silhouetteGeo, this.geoidSilhouetteMaterial);
    this.geoidSilhouetteMesh.name = 'GeoidTrueSphereSilhouette';
    this.geoidSilhouetteMesh.renderOrder = 4;
    this.geoidSilhouetteMesh.visible = false;
    this.scene.add(this.geoidSilhouetteMesh);

    this.piecesGroup = new THREE.Group();
    this.globeGroup.add(this.piecesGroup);

    // Pooled sparkle burst InstancedMesh (120 particles)
    const maxSparkles = 120;
    const sparkGeo = new THREE.OctahedronGeometry(0.022, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });
    this.sparkleMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, maxSparkles);
    this.sparkleMesh.frustumCulled = false;
    for (let i = 0; i < maxSparkles; i++) {
      this.sparklePool.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 0.7,
        color: new THREE.Color(0xfff0a0),
        scale: 1,
      });
      this.dummyObj.scale.set(0, 0, 0);
      this.dummyObj.updateMatrix();
      this.sparkleMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.sparkleMesh.setColorAt(i, new THREE.Color(0xfff0a0));
    }
    this.sparkleMesh.instanceMatrix.needsUpdate = true;
    if (this.sparkleMesh.instanceColor) this.sparkleMesh.instanceColor.needsUpdate = true;
    this.globeGroup.add(this.sparkleMesh);

    // Container for floating 3D red arrow markers for completed landmarks (child of globeGroup so they rotate with the globe)
    this.landmarkMarkersContainer = new THREE.Group();
    this.landmarkMarkersContainer.name = 'LandmarkMarkersContainer';
    this.globeGroup.add(this.landmarkMarkersContainer);
    const arrowRes = this.createLandmarkArrowResources();
    this.landmarkArrowGeo = arrowRes.geometry;
    this.landmarkArrowMaterials = arrowRes.materials;

    // Bound event listeners
    this.onResizeBound = () => this.handleResize();
    this.onControlsStartBound = () => {
      this.cancelCameraFocus();
      this.upLerpTarget = null;
    };
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onTouchMoveBound = (e) => {
      if (this.draggingPieceId !== null && this.dragIsTouch) {
        e.preventDefault();
      }
    };
    this.onCanvasPointerDownBound = (e) => this.handleCanvasPointerDown(e);
    this.onCanvasWheelBound = (e) => this.handleCanvasWheel(e);
    this.onCanvasContextMenuBound = (e) => {
      if (this.uiScreen === 'playing' && this.config.rotationMode === 'free') {
        e.preventDefault();
      }
    };
    this.onKeyDownBound = (e) => {
      if (this.uiScreen === 'playing') {
        this.pressedKeys.add(e.code);
        if (e.code === 'Space' || e.code === 'KeyH') {
          this.focusHintForSelected();
        }
      }
    };
    this.onKeyUpBound = (e) => {
      this.pressedKeys.delete(e.code);
    };
    this.onContextLostBound = (e) => {
      e.preventDefault();
    };
    this.onVisibilityChangeBound = () => {
      if (document.hidden) {
        this.saveCurrentProgress();
        this.pressedKeys.clear();
        this.freePointers.clear();
        this.freeAngVel.set(0, 0, 0);
        this.resetFreeAutoLevel();
        this.timer.reset();
      }
    };

    window.addEventListener('resize', this.onResizeBound);
    this.controls.addEventListener('start', this.onControlsStartBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    window.addEventListener('touchmove', this.onTouchMoveBound, { passive: false });
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDownBound);
    this.canvas.addEventListener('wheel', this.onCanvasWheelBound, { passive: false });
    this.canvas.addEventListener('contextmenu', this.onCanvasContextMenuBound);
    this.canvas.addEventListener('webglcontextlost', this.onContextLostBound);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    this.handleResize();
    this.registerWindowHandle();
  }

  private createLandmarkArrowResources(): {
    geometry: THREE.ExtrudeGeometry;
    materials: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
  } {
    const faceMat = new THREE.MeshStandardMaterial({
      color: 0xff2938,
      emissive: 0xc90d1c,
      emissiveIntensity: 0.44,
      roughness: 0.34,
      metalness: 0.06,
      flatShading: true,
    });

    const sideMat = new THREE.MeshStandardMaterial({
      color: 0xd41626,
      emissive: 0x990a16,
      emissiveIntensity: 0.32,
      roughness: 0.42,
      metalness: 0.08,
      flatShading: true,
    });

    // Classic 2D flat arrow silhouette (triangular tip at y=0 pointing -Y + rectangular shaft extending +Y)
    const headHeight = 0.11;
    const headHalfW = 0.068;
    const shaftHalfW = 0.028;
    const totalHeight = 0.255;
    const depth = 0.022;

    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 0);
    arrowShape.lineTo(headHalfW, headHeight);
    arrowShape.lineTo(shaftHalfW, headHeight);
    arrowShape.lineTo(shaftHalfW, totalHeight);
    arrowShape.lineTo(-shaftHalfW, totalHeight);
    arrowShape.lineTo(-shaftHalfW, headHeight);
    arrowShape.lineTo(-headHalfW, headHeight);
    arrowShape.closePath();

    const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.0035,
      bevelSize: 0.003,
      bevelSegments: 1,
    });
    // Center extrusion along Z so the flat arrow rotates symmetrically around its axis
    arrowGeo.translate(0, 0, -depth * 0.5);
    arrowGeo.computeVertexNormals();

    return { geometry: arrowGeo, materials: [faceMat, sideMat] };
  }

  private createLandmarkArrowMesh(): THREE.Group {
    const group = new THREE.Group();
    const arrowMesh = new THREE.Mesh(this.landmarkArrowGeo, this.landmarkArrowMaterials);
    group.add(arrowMesh);

    return group;
  }

  private createSubtleStarfield(): THREE.Points {
    const count = 260;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const r = 14 + Math.random() * 8;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = r * s * Math.cos(theta);
      pos[i * 3 + 1] = r * u;
      pos[i * 3 + 2] = r * s * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8ecff,
      size: 0.085,
      transparent: true,
      opacity: 0.35,
      sizeAttenuation: true,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private getSurfaceRadius(dir: THREE.Vector3): number {
    return this.activeGeoidProfile
      ? getGeoidRadiusFromCoords(dir.x, dir.y, dir.z, this.activeGeoidProfile)
      : 1.0;
  }

  private buildReferenceLines(
    geoidProfile: GeoidProfileKey | null,
  ): { group: THREE.Group; eclipticLine: THREE.Line } {
    const group = new THREE.Group();
    group.name = 'BaseReferenceLines';
    const refOffset = 1.0 - 0.9495; // Between coreMesh (R - 0.054) and piece INNER_RADIUS (R - 0.048)
    const evalRefR = (x: number, y: number, z: number): number =>
      (geoidProfile ? getGeoidRadiusFromCoords(x, y, z, geoidProfile) : 1.0) - refOffset;

    const makeCircle = (
      segments: number,
      sample: (t: number) => [number, number, number],
      mat: THREE.LineBasicMaterial,
    ): THREE.Line => {
      const pts: number[] = [];
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        const [x, y, z] = sample(t);
        const r = evalRefR(x, y, z);
        pts.push(x * r, y * r, z * r);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 0;
      return line;
    };

    const makeMeridian = (
      lonRad: number,
      segments: number,
      mat: THREE.LineBasicMaterial,
    ): THREE.Line => {
      const pts: number[] = [];
      const sinLon = Math.sin(lonRad);
      const cosLon = Math.cos(lonRad);
      for (let i = 0; i <= segments; i++) {
        const lat = -Math.PI * 0.5 + (i / segments) * Math.PI;
        const cosLat = Math.cos(lat);
        const sinLat = Math.sin(lat);
        // Matches dirToEquirectUV: +Y = North Pole, +Z = 0 deg, +X = 90 deg E
        const ux = cosLat * sinLon;
        const uy = sinLat;
        const uz = cosLat * cosLon;
        const r = evalRefR(ux, uy, uz);
        pts.push(ux * r, uy * r, uz * r);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 0;
      return line;
    };

    // Equator (lat = 0 deg)
    const equator = makeCircle(128, (t) => [Math.sin(t), 0, Math.cos(t)], this.refEquatorMat);
    group.add(equator);

    // 4 Meridians at 90-deg intervals: 0 deg (Prime / Lunar Terminator), 180 deg, 90 deg E, 90 deg W
    group.add(makeMeridian(0, 64, this.refMeridian0Mat));
    group.add(makeMeridian(Math.PI, 64, this.refMeridian180Mat));
    group.add(makeMeridian(Math.PI * 0.5, 64, this.refMeridian90Mat));
    group.add(makeMeridian(-Math.PI * 0.5, 64, this.refMeridian90Mat));

    // Celestial Ecliptic (tilted 23.44 deg around +Z vernal equinox)
    const obliquity = (23.44 * Math.PI) / 180;
    const cosOb = Math.cos(obliquity);
    const sinOb = Math.sin(obliquity);
    const eclipticLine = makeCircle(
      128,
      (t) => [Math.sin(t) * cosOb, Math.sin(t) * sinOb, Math.cos(t)],
      this.refEclipticMat,
    );
    eclipticLine.visible = false;
    group.add(eclipticLine);

    return { group, eclipticLine };
  }

  private updateLightingForMode(isGeoid: boolean): void {
    this.geoidReliefUniforms.uGeoidRelief.value = isGeoid ? 1.0 : 0.0;
    if (isGeoid) {
      // Oblique / raking upper-left key light with reduced hemisphere fill
      // so mountain ridges, plateaus, and slopes cast crisp cartographic relief shading.
      this.hemiLight.color.setHex(0xdce8ff);
      this.hemiLight.groundColor.setHex(0x1b2842);
      this.hemiLight.intensity = 0.62;

      this.keyLight.color.setHex(0xfff4e0);
      this.keyLight.intensity = 2.95;
      this.keyLight.position.set(-6.5, 4.0, 1.8);

      this.rimLight.color.setHex(0x7db8ff);
      this.rimLight.intensity = 0.58;
      this.rimLight.position.set(5.2, -2.2, -2.0);
    } else {
      // Balanced studio 3-point lighting for standard spherical globe puzzles
      this.hemiLight.color.setHex(0xf6f9ff);
      this.hemiLight.groundColor.setHex(0x3a4d6b);
      this.hemiLight.intensity = 1.45;

      this.keyLight.color.setHex(0xfff9f0);
      this.keyLight.intensity = 1.9;
      this.keyLight.position.set(3.5, 4.2, 5.2);

      this.rimLight.color.setHex(0xaad8ff);
      this.rimLight.intensity = 0.78;
      this.rimLight.position.set(-4.5, -2.0, -2.5);
    }
  }

  private applyGlobeDeformation(geoidProfile: GeoidProfileKey | null, force = false): void {
    if (!force && this.activeGeoidProfile === geoidProfile) return;
    this.activeGeoidProfile = geoidProfile;
    const isGeoid = geoidProfile !== null;

    // 1) Deform base globe coreMesh (radius = R(d) - 0.054) with exact analytical normals
    const corePos = this.coreMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const coreNorm = this.coreMesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const coreOffset = 1.0 - 0.946;
    const sample: GeoidSurfaceSample = { radius: 1, normalX: 0, normalY: 1, normalZ: 0 };
    for (let i = 0; i < corePos.count; i++) {
      const dx = this.coreBaseDirs[i * 3];
      const dy = this.coreBaseDirs[i * 3 + 1];
      const dz = this.coreBaseDirs[i * 3 + 2];
      if (geoidProfile) {
        sampleGeoidSurface(dx, dy, dz, geoidProfile, sample, -coreOffset);
        corePos.setXYZ(i, dx * sample.radius, dy * sample.radius, dz * sample.radius);
        coreNorm.setXYZ(i, sample.normalX, sample.normalY, sample.normalZ);
      } else {
        const r = 1.0 - coreOffset;
        corePos.setXYZ(i, dx * r, dy * r, dz * r);
        coreNorm.setXYZ(i, dx, dy, dz);
      }
    }
    corePos.needsUpdate = true;
    coreNorm.needsUpdate = true;
    this.coreMesh.geometry.computeBoundingSphere();

    // 2) Deform Fresnel atmosphere halo smoothly along the geoid sea-level surface (no mountain bumps)
    const atmoPos = this.atmosphereMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < atmoPos.count; i++) {
      const dx = this.atmoBaseDirs[i * 3];
      const dy = this.atmoBaseDirs[i * 3 + 1];
      const dz = this.atmoBaseDirs[i * 3 + 2];
      const r =
        (geoidProfile ? getGeoidSeaLevelRadiusFromCoords(dx, dy, dz, geoidProfile) : 1.0) + 0.095;
      atmoPos.setXYZ(i, dx * r, dy * r, dz * r);
    }
    atmoPos.needsUpdate = true;
    this.atmosphereMesh.geometry.computeVertexNormals();
    this.atmosphereMesh.geometry.computeBoundingSphere();

    // 3) Rebuild equator & meridian reference lines on the deformed surface
    const prevVisible = this.referenceLinesGroup.visible;
    const prevEclipticVisible = this.refEclipticLine.visible;
    this.globeGroup.remove(this.referenceLinesGroup);
    this.referenceLinesGroup.traverse((obj) => {
      if (obj instanceof THREE.Line) obj.geometry.dispose();
    });
    const rebuilt = this.buildReferenceLines(geoidProfile);
    this.referenceLinesGroup = rebuilt.group;
    this.refEclipticLine = rebuilt.eclipticLine;
    this.referenceLinesGroup.visible = prevVisible;
    this.refEclipticLine.visible = prevEclipticVisible;
    this.globeGroup.add(this.referenceLinesGroup);

    // 4) Update drag raycast bounding sphere radius
    this.dragSphere.radius = isGeoid
      ? getGeoidMaxRadius(geoidProfile) + HOVER_OFFSET
      : DRAG_SPHERE_RADIUS;

    // 5) Toggle billboarded true-sphere silhouette guideline & relief lighting
    this.geoidSilhouetteMesh.visible = isGeoid;
    if (isGeoid) {
      this.updateGeoidSilhouetteGuide();
    }
    this.updateLightingForMode(isGeoid);
    this.updateCoreAppearance();
  }

  private updateGeoidSilhouetteGuide(): void {
    if (!this.geoidSilhouetteMesh.visible) return;
    const camPos = this.camera.position;
    const d = camPos.length();
    if (d <= 1.01) return;
    const R = 1.0; // Mean spherical Earth radius
    const zOffset = (R * R) / d;
    const rSil = R * Math.sqrt(Math.max(0.01, 1 - (R * R) / (d * d)));
    this.geoidSilhouetteMesh.position.copy(camPos).multiplyScalar(zOffset / d);
    this.geoidSilhouetteMesh.quaternion.copy(this.camera.quaternion);
    this.geoidSilhouetteMesh.scale.setScalar(rSil);
  }

  private async ensureThemeTextures(
    theme: GlobeTheme,
    variation: GlobeVariation,
  ): Promise<{ textures: EarthTextures; cubemaps: BakedCubemapSet }> {
    const cacheKey = `${theme}:${variation}`;
    const cached = this.textureCache.get(cacheKey);
    const cachedCubes = this.cubemapCache.get(cacheKey);
    if (cached && cachedCubes) return { textures: cached, cubemaps: cachedCubes };

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const loaded = cached ?? (await loadEarthTextures(maxAniso, theme, variation));
    if (this.disposed) {
      if (!cached) {
        loaded.albedoTexture.dispose();
        loaded.coreLowTexture.dispose();
        loaded.coreHighTexture.dispose();
      }
      const dummyCubes =
        cachedCubes ?? this.cubemapBaker.bakeThemeSet(this.renderer, loaded, maxAniso);
      if (!cachedCubes) {
        dummyCubes.albedoTarget.dispose();
        dummyCubes.coreLowTarget.dispose();
        dummyCubes.coreHighTarget.dispose();
      }
      return { textures: loaded, cubemaps: dummyCubes };
    }
    this.textureCache.set(cacheKey, loaded);

    const cubemaps = cachedCubes ?? this.cubemapBaker.bakeThemeSet(this.renderer, loaded, maxAniso);
    this.cubemapCache.set(cacheKey, cubemaps);
    return { textures: loaded, cubemaps };
  }

  private applyThemeVisuals(
    textures: EarthTextures,
    cubemaps: BakedCubemapSet,
    forceMaterialUpdate = false,
  ): void {
    this.earthTextures = textures;
    const style = getResolvedGlobeStyle(textures.theme, textures.variation);
    this.applyGlobeDeformation(getGeoidProfile(textures.theme, textures.variation));

    this.earthCubeUniforms.uAlbedoCube.value = cubemaps.albedoTarget.texture;
    this.coreContrastUniforms.uCoreLowCube.value = cubemaps.coreLowTarget.texture;
    this.coreContrastUniforms.uCoreHighCube.value = cubemaps.coreHighTarget.texture;
    this.sideMaterial.color.setHex(style.sideColor);
    this.gridLineMaterial.color.setHex(style.gridColor);
    this.previewLineMaterial.color
      .setHex(0xf2faff)
      .lerp(new THREE.Color(style.gridColor), 0.25);
    this.placedBorderMaterial.color.copy(this.previewLineMaterial.color);
    this.atmoMaterial.uniforms.uColor.value.set(style.atmosphereColor);

    // Style base sphere reference lines for each theme & variation
    const isLightStyle =
      textures.theme === 'animal' || textures.variation === 'antique';
    if (textures.theme === 'moon') {
      // Moon: emphasize terminator meridian (0° / 180° great circle) as primary reference, red equator
      this.refMeridian0Mat.color.setHex(isLightStyle ? 0x7a481e : 0xffd278);
      this.refMeridian0Mat.opacity = isLightStyle ? 0.62 : 0.68;
      this.refMeridian180Mat.color.setHex(isLightStyle ? 0x7a481e : 0xffd278);
      this.refMeridian180Mat.opacity = isLightStyle ? 0.62 : 0.68;
      this.refEquatorMat.color.setHex(isLightStyle ? 0xdc2626 : 0xef4444);
      this.refEquatorMat.opacity = isLightStyle ? 0.68 : 0.72;
      this.refMeridian90Mat.color.setHex(isLightStyle ? 0x7a664c : 0xa8c8e8);
      this.refMeridian90Mat.opacity = 0.36;
      this.refEclipticLine.visible = false;
    } else if (textures.theme === 'celestial') {
      // Celestial: red celestial equator + 90° meridians + tilted ecliptic (23.44°)
      this.refEquatorMat.color.setHex(isLightStyle ? 0xdc2626 : 0xef4444);
      this.refEquatorMat.opacity = isLightStyle ? 0.68 : 0.74;
      this.refMeridian0Mat.color.setHex(isLightStyle ? 0x556480 : 0xb4e0ff);
      this.refMeridian0Mat.opacity = isLightStyle ? 0.46 : 0.48;
      this.refMeridian180Mat.color.setHex(isLightStyle ? 0x6a768a : 0x8ab4e8);
      this.refMeridian180Mat.opacity = 0.34;
      this.refMeridian90Mat.color.setHex(isLightStyle ? 0x6a768a : 0x8ab4e8);
      this.refMeridian90Mat.opacity = 0.34;
      this.refEclipticMat.color.setHex(isLightStyle ? 0x9c481e : 0xffd966);
      this.refEclipticMat.opacity = isLightStyle ? 0.64 : 0.72;
      this.refEclipticLine.visible = true;
    } else {
      // Earth, Mars, Animal: red equator + prime meridian (0°) + 90°/180°/270° divisions
      this.refEquatorMat.color.setHex(isLightStyle ? 0xdc2626 : 0xef4444);
      this.refEquatorMat.opacity = isLightStyle ? 0.72 : 0.76;
      this.refMeridian0Mat.color.setHex(isLightStyle ? 0x45627e : 0xaee8ff);
      this.refMeridian0Mat.opacity = isLightStyle ? 0.54 : 0.56;
      this.refMeridian180Mat.color.setHex(isLightStyle ? 0x607890 : 0x9ad4f2);
      this.refMeridian180Mat.opacity = 0.38;
      this.refMeridian90Mat.color.setHex(isLightStyle ? 0x607890 : 0x9ad4f2);
      this.refMeridian90Mat.opacity = 0.38;
      this.refEclipticLine.visible = false;
    }

    if (forceMaterialUpdate) {
      this.earthMaterial.needsUpdate = true;
      this.coreMaterial.needsUpdate = true;
    }
  }

  private getBestTimeFor(theme: GlobeTheme, count: PieceCount): number | null {
    const themeTimes = this.records.bestTimesByTheme?.[theme];
    const v1 = themeTimes?.[count];
    if (typeof v1 === 'number' && Number.isFinite(v1)) {
      return v1;
    }
    const v2 = this.records.bestTimes[count];
    if (theme === 'earth' && typeof v2 === 'number' && Number.isFinite(v2)) {
      return v2;
    }
    return null;
  }

  private setBestTimeFor(theme: GlobeTheme, count: PieceCount, sec: number): void {
    if (!this.records.bestTimesByTheme) {
      this.records.bestTimesByTheme = {};
    }
    if (!this.records.bestTimesByTheme[theme]) {
      this.records.bestTimesByTheme[theme] = {};
    }
    this.records.bestTimesByTheme[theme]![count] = sec;
    if (theme === 'earth') {
      this.records.bestTimes[count] = sec;
    }
  }

  async init(): Promise<void> {
    const initial = await this.ensureThemeTextures(this.config.theme, this.config.variation);
    if (this.disposed) return;

    this.applyThemeVisuals(initial.textures, initial.cubemaps, true);

    // Build initial title-screen preview immediately so the spinning globe appears right away
    this.globeGroup.rotation.set(0.12, GLOBE_THEMES[this.config.theme].startRotationY, 0);
    this.buildPuzzle(this.config.pieceCount, true);
    this.resetCameraFraming();

    // Warm up shaders before revealing Start CTA
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      textures: [
        initial.cubemaps.albedoTarget.texture,
        initial.cubemaps.coreLowTarget.texture,
        initial.cubemaps.coreHighTarget.texture,
      ],
    });

    this.emitState();
    this.emit('ready');
    this.startLoop();

    // Hydrate persisted records & preload BGM tracks in background without blocking title screen
    void this.sound.preload();
    void loadState<PersistedRecords>(STORAGE_KEY, DEFAULT_RECORDS).then((loaded) => {
      if (this.disposed || !loaded || typeof loaded !== 'object') return;
      const bt = hydrateBestTimes(loaded.bestTimes);
      const lc = loaded.lastConfig ?? DEFAULT_RECORDS.lastConfig;
      const savedTheme: GlobeTheme = isValidTheme(lc.theme) ? lc.theme : 'earth';
      const savedVariation: GlobeVariation = normalizeVariation(savedTheme, lc.variation);
      const savedSubdivision: SubdivisionMethod = isValidSubdivisionMethod(lc.subdivisionMethod)
        ? lc.subdivisionMethod
        : 'octahedron';
      const savedPieceCount: PieceCount = isValidPieceCountForMethod(
        savedSubdivision,
        lc.pieceCount,
      )
        ? lc.pieceCount
        : SUBDIVISION_METHODS[savedSubdivision].defaultPieceCount;

      const hydratedByTheme: Partial<Record<GlobeTheme, BestTimes>> = {};
      if (loaded.bestTimesByTheme && typeof loaded.bestTimesByTheme === 'object') {
        for (const tKey of ['earth', 'moon', 'mars', 'celestial', 'animal'] as GlobeTheme[]) {
          const entry = loaded.bestTimesByTheme[tKey];
          if (entry && typeof entry === 'object') {
            hydratedByTheme[tKey] = hydrateBestTimes(entry);
          }
        }
      }

      this.records = {
        schemaVersion: 1,
        bestTimes: bt,
        bestTimesByTheme: hydratedByTheme,
        lastConfig: {
          pieceCount: savedPieceCount,
          subdivisionMethod: savedSubdivision,
          mode: lc.mode === 'timeattack' ? 'timeattack' : 'relax',
          theme: savedTheme,
          variation: savedVariation,
          hintEnabled: typeof lc.hintEnabled === 'boolean' ? lc.hintEnabled : true,
        },
      };
      if (this.uiScreen === 'title') {
        const prevCount = this.config.pieceCount;
        const prevSub = this.config.subdivisionMethod;
        const prevTheme = this.config.theme;
        const prevVariation = this.config.variation;
        this.config = { ...this.config, ...this.records.lastConfig };
        if (this.config.theme !== prevTheme || this.config.variation !== prevVariation) {
          void this.switchThemeAndRebuild(this.config.theme, this.config.variation, true);
        } else if (
          this.config.pieceCount !== prevCount ||
          this.config.subdivisionMethod !== prevSub
        ) {
          this.buildPuzzle(this.config.pieceCount, true);
        } else {
          this.updateCoreAppearance();
        }
        this.emitState();
      }
      this.emit('recordsLoaded', this.records);
    });

    // Hydrate any in-progress puzzle saved from a previous session
    void loadState<SavedPuzzleProgress | null>(PROGRESS_STORAGE_KEY, null).then((loaded) => {
      if (this.disposed) return;
      const hydrated = hydrateSavedProgress(loaded);
      if (hydrated && !this.savedProgress) {
        this.savedProgress = hydrated;
        this.emit('savedProgressChanged', this.savedProgress);
        this.emitState();
      }
    });

    // Periodic & page-unload auto-save for active puzzles
    this.unsubscribeAutoSave = registerAutoSave(
      () => {
        const snap = this.buildSavedProgressSnapshot();
        if (!snap) return null;
        this.savedProgress = snap;
        return snap;
      },
      { intervalMs: 10000, key: PROGRESS_STORAGE_KEY },
    );
  }

  getSavedProgress(): SavedPuzzleProgress | null {
    return this.savedProgress;
  }

  private buildSavedProgressSnapshot(): SavedPuzzleProgress | null {
    if (
      (this.uiScreen !== 'playing' && this.uiScreen !== 'paused') ||
      this.completed ||
      this.pieces.length === 0 ||
      this.currentPuzzleSeed === null ||
      this.placedCount >= this.pieces.length
    ) {
      return null;
    }
    const placedPieceIds: number[] = [];
    for (const p of this.pieces) {
      if (p.placed) placedPieceIds.push(p.data.id);
    }
    if (placedPieceIds.length >= this.pieces.length) return null;

    return {
      schemaVersion: 1,
      savedAt: Date.now(),
      config: toPersistedConfig(this.config),
      seed: this.currentPuzzleSeed,
      placedPieceIds,
      pieceOrder: [...this.pieceOrder],
      elapsedSeconds: Math.round(this.elapsedSeconds * 10) / 10,
      shownLandmarks: [...this.shownLandmarks],
      streak: this.streak,
    };
  }

  private saveCurrentProgress(): void {
    const snap = this.buildSavedProgressSnapshot();
    if (!snap) return;
    this.savedProgress = snap;
    void saveState(PROGRESS_STORAGE_KEY, snap);
    this.emit('savedProgressChanged', this.savedProgress);
  }

  private clearSavedProgress(): void {
    if (this.savedProgress !== null) {
      this.savedProgress = null;
      this.emit('savedProgressChanged', null);
    }
    void deleteState(PROGRESS_STORAGE_KEY);
  }

  private async switchThemeAndRebuild(
    theme: GlobeTheme,
    variation: GlobeVariation,
    assembledPreview: boolean,
    restoredProgress?: SavedPuzzleProgress,
  ): Promise<void> {
    this.cancelPendingGeoidRebuild();
    const seq = ++this.themeLoadSeq;
    const loaded = await this.ensureThemeTextures(theme, variation);
    if (this.disposed || seq !== this.themeLoadSeq) return;
    this.applyThemeVisuals(loaded.textures, loaded.cubemaps, false);
    this.buildPuzzle(this.config.pieceCount, assembledPreview, restoredProgress);
    if (!assembledPreview && !this.completed) {
      this.saveCurrentProgress();
    }
    this.emitState();
  }

  private clearPuzzleMeshes(): void {
    for (const p of this.pieces) {
      this.piecesGroup.remove(p.mesh);
      p.data.geometry.dispose();
      p.data.slotGeometry.dispose();
    }
    this.pieces = [];
    this.pieceOrder = [];

    if (this.gridLines) {
      this.globeGroup.remove(this.gridLines);
      this.gridLines.geometry.dispose();
      this.gridLines = null;
    }
    if (this.previewLines) {
      this.globeGroup.remove(this.previewLines);
      this.previewLines.geometry.dispose();
      this.previewLines = null;
    }
    if (this.placedBordersMesh) {
      this.globeGroup.remove(this.placedBordersMesh);
      this.placedBordersMesh.geometry.dispose();
      this.placedBordersMesh = null;
    }
    this.placedBorderRibbonData = null;
    this.placedBorderIndexArray = null;
    this.placedBorderActiveIndexCount = 0;
    if (this.slotGlowMesh) {
      this.globeGroup.remove(this.slotGlowMesh);
      this.slotGlowMesh = null;
    }
  }

  /**
   * Generate a puzzle seed that is strictly distinct between the menu preview
   * and an actual gameplay run (as well as consecutive runs), so the temporary
   * division lines shown on the menu never match the real puzzle cut.
   */
  private generateDistinctSeed(isPreview: boolean): number {
    const domainSalt = isPreview ? 0x9e3779b9 : 0x85ebca6b;
    let seed = 0;
    for (let attempt = 0; attempt < 16; attempt++) {
      this.seedCounter = (this.seedCounter + 1) >>> 0;
      const rand = Math.floor(Math.random() * 0xffffffff) >>> 0;
      const mixed =
        (Math.imul((Date.now() ^ this.seedCounter) >>> 0, 0x27d4eb2d) ^
          rand ^
          domainSalt) >>>
        0;
      seed = mixed === 0 ? (domainSalt ^ this.seedCounter) >>> 0 : mixed;
      if (seed !== this.lastPreviewSeed && seed !== this.lastGameSeed) {
        break;
      }
    }
    if (seed === this.lastPreviewSeed || seed === this.lastGameSeed) {
      seed = ((seed ^ 0xa5a5a5a5) + 1) >>> 0;
    }
    if (isPreview) {
      this.lastPreviewSeed = seed;
    } else {
      this.lastGameSeed = seed;
    }
    this.currentPuzzleSeed = seed;
    return seed;
  }

  private buildPuzzle(
    pieceCount: PieceCount,
    assembledPreview: boolean,
    restoredProgress?: SavedPuzzleProgress,
    reuseSeed?: number,
  ): void {
    if (!this.earthTextures) return;
    this.clearPuzzleMeshes();

    const seed = restoredProgress
      ? restoredProgress.seed
      : reuseSeed !== undefined
        ? reuseSeed
        : this.generateDistinctSeed(assembledPreview);
    if (restoredProgress) {
      this.lastGameSeed = seed;
      this.currentPuzzleSeed = seed;
    } else if (reuseSeed !== undefined) {
      this.currentPuzzleSeed = seed;
    }
    const activeProfile = this.activeGeoidProfile;
    const geoidNormalSample: GeoidSurfaceSample = {
      radius: 1,
      normalX: 0,
      normalY: 1,
      normalZ: 0,
    };
    const built = buildSphericalJigsaw(
      pieceCount,
      this.earthTextures.sampler,
      seed,
      this.config.subdivisionMethod,
      !assembledPreview,
      assembledPreview,
      activeProfile
        ? (x, y, z) => getGeoidRadiusFromCoords(x, y, z, activeProfile)
        : undefined,
      activeProfile
        ? (x, y, z, out, radiusOffset = 0) => {
            sampleGeoidSurface(x, y, z, activeProfile, geoidNormalSample, radiusOffset);
            out.set(
              geoidNormalSample.normalX,
              geoidNormalSample.normalY,
              geoidNormalSample.normalZ,
            );
          }
        : undefined,
    );

    // Hint grid lines on the globe core
    this.gridLines = new THREE.LineSegments(built.gridLineGeometry, this.gridLineMaterial);
    this.gridLines.visible = !assembledPreview && this.isHintGridLinesActive();
    this.globeGroup.add(this.gridLines);

    // Temporary surface jigsaw boundary lines for the menu screen preview
    if (built.previewLineGeometry) {
      this.previewLineMaterial.opacity =
        pieceCount <= 100 ? 0.74 : pieceCount <= 250 ? 0.66 : pieceCount <= 600 ? 0.58 : 0.50;
      this.previewLines = new THREE.Mesh(
        built.previewLineGeometry,
        this.previewLineMaterial,
      );
      this.previewLines.renderOrder = 1;
      this.previewLines.visible = assembledPreview && this.uiScreen === 'title';
      this.globeGroup.add(this.previewLines);
    }

    // Optional jigsaw boundary lines between placed pieces during gameplay (opt-in)
    if (!assembledPreview && built.edgeRibbonData.indices.length > 0) {
      this.placedBorderRibbonData = built.edgeRibbonData;
      this.placedBorderIndexArray = new Uint32Array(built.edgeRibbonData.indices.length);
      this.placedBorderActiveIndexCount = 0;

      const placedBordersGeo = new THREE.BufferGeometry();
      placedBordersGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(built.edgeRibbonData.positions, 3),
      );
      placedBordersGeo.setIndex(new THREE.BufferAttribute(this.placedBorderIndexArray, 1));
      placedBordersGeo.setDrawRange(0, 0);
      placedBordersGeo.computeBoundingSphere();

      this.placedBorderMaterial.opacity =
        pieceCount <= 100 ? 0.68 : pieceCount <= 250 ? 0.60 : pieceCount <= 600 ? 0.52 : 0.45;
      this.placedBordersMesh = new THREE.Mesh(placedBordersGeo, this.placedBorderMaterial);
      this.placedBordersMesh.renderOrder = 1;
      this.placedBordersMesh.visible = false;
      this.globeGroup.add(this.placedBordersMesh);
    }

    const restoredPlacedSet = restoredProgress ? new Set(restoredProgress.placedPieceIds) : null;

    // Build piece meshes
    let restoredPlacedCount = 0;
    for (const data of built.pieces) {
      const isPlaced = assembledPreview || Boolean(restoredPlacedSet?.has(data.id));
      if (isPlaced) restoredPlacedCount++;
      const mesh = new THREE.Mesh(data.geometry, [this.earthMaterial, this.sideMaterial]);
      mesh.visible = isPlaced;
      mesh.userData.pieceId = data.id;
      this.piecesGroup.add(mesh);

      this.pieces.push({
        data,
        mesh,
        placed: isPlaced,
        snapping: false,
        snapProgress: 0,
        snapStartQuat: new THREE.Quaternion(),
        snapStartPos: new THREE.Vector3(),
        flashTimer: 0,
      });
    }

    // Create shuffled order for the tray (or restore saved tray order)
    if (restoredProgress && restoredProgress.pieceOrder.length === this.pieces.length) {
      this.pieceOrder = [...restoredProgress.pieceOrder];
    } else {
      this.pieceOrder = this.pieces.map((p) => p.data.id);
      for (let i = this.pieceOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = this.pieceOrder[i];
        this.pieceOrder[i] = this.pieceOrder[j];
        this.pieceOrder[j] = tmp;
      }
    }

    this.placedCount = assembledPreview ? this.pieces.length : restoredPlacedCount;
    this.completed = false;
    this.selectedPieceId = null;
    this.draggingPieceId = null;
    this.dragPointerId = null;
    this.dragIsTouch = false;
    this.dragOffsetY = 0;
    this.dragElapsed = 0;
    this.dragHasHitGlobe = false;
    this.dragNearTarget = false;
    this.elapsedSeconds = restoredProgress ? restoredProgress.elapsedSeconds : 0;
    this.streak = restoredProgress ? restoredProgress.streak : 0;
    this.isNewBest = false;
    this.shownLandmarks.clear();
    if (restoredProgress) {
      for (const lm of restoredProgress.shownLandmarks) {
        this.shownLandmarks.add(lm);
      }
    }
    this.clearLandmarkMarkers();
    this.emit('dismissLandmarkToast');

    this.rebuildPlacedBordersIndices();
    this.updateCoreAppearance();
    this.emitPieces();
  }

  private rebuildPlacedBordersIndices(): void {
    if (!this.placedBordersMesh || !this.placedBorderRibbonData || !this.placedBorderIndexArray) {
      return;
    }
    const src = this.placedBorderRibbonData.indices;
    const dst = this.placedBorderIndexArray;
    let writeOffset = 0;
    for (const span of this.placedBorderRibbonData.spans) {
      if (
        span.pieceB >= 0 &&
        this.pieces[span.pieceA]?.placed &&
        this.pieces[span.pieceB]?.placed
      ) {
        dst.set(src.subarray(span.indexStart, span.indexStart + span.indexCount), writeOffset);
        writeOffset += span.indexCount;
      }
    }
    this.placedBorderActiveIndexCount = writeOffset;
    const idxAttr = this.placedBordersMesh.geometry.getIndex();
    if (idxAttr) {
      idxAttr.needsUpdate = true;
    }
    this.placedBordersMesh.geometry.setDrawRange(0, writeOffset);
    this.updatePlacedBordersVisibility();
  }

  private updatePlacedBordersVisibility(): void {
    if (this.placedBordersMesh) {
      this.placedBordersMesh.visible =
        this.uiScreen !== 'title' &&
        this.config.showPlacedBorders &&
        this.placedBorderActiveIndexCount > 0;
    }
  }

  private updateCoreAppearance(): void {
    if (this.gridLines) {
      this.gridLines.visible =
        this.uiScreen === 'playing' && !this.completed && this.isHintGridLinesActive();
    }
    if (this.previewLines) {
      this.previewLines.visible = this.uiScreen === 'title';
    }
    this.updatePlacedBordersVisibility();
    this.referenceLinesGroup.visible = this.uiScreen !== 'title';

    const t = Math.max(0, Math.min(1, this.config.baseContrast));
    const b = Math.max(0, Math.min(1, this.config.baseBlur));
    const s = Math.max(0, Math.min(1, this.config.baseSaturation));
    this.coreContrastUniforms.uContrast.value = t;
    this.coreContrastUniforms.uBlur.value = b;
    this.coreContrastUniforms.uBlurMode.value =
      this.config.baseBlurMode === 'gaussian'
        ? 1
        : this.config.baseBlurMode === 'luma_preserve'
          ? 2
          : this.config.baseBlurMode === 'box'
            ? 3
            : 0;
    this.coreContrastUniforms.uSaturation.value = s;

    const coreHighlight = this.isHintCoreHighlightActive();
    if (coreHighlight) {
      this.coreMaterial.color.setHex(0xffffff);
    } else {
      this.coreMaterial.color
        .copy(this.coreHintOffLowColor)
        .lerp(this.coreHintOffHighColor, t);
    }

    // Interpolate emissive intensity smoothly between v4 (0.0) and v5 (0.14 hint ON / 0.10 hint OFF);
    // keep emissive lower in Geoid mode so raking directional terrain shadows stay crisp.
    const highEmissive = coreHighlight ? 0.14 : 0.10;
    const geoidEmissiveScale = this.isGeoidActive ? 0.45 : 1.0;
    this.coreMaterial.emissiveIntensity = highEmissive * t * geoidEmissiveScale;
  }

  private resetFreeAutoLevel(delaySec = 0): void {
    this.freeAutoLevelActive = false;
    this.freeAutoLevelElapsed = 0;
    this.freeAutoLevelTotalAngle = 0;
    if (delaySec > 0) {
      this.freeAutoLevelDelay = Math.max(this.freeAutoLevelDelay, delaySec);
    }
  }

  private cancelCameraFocus(): void {
    this.cameraFocusActive = false;
    this.cameraFocusElapsed = 0;
    this.cameraFocusTotalAngle = 0;
  }

  /**
   * Starts a smooth great-circle camera rotation toward `worldTargetDir` with strict upper
   * bounds on angular velocity (`CAMERA_FOCUS_MAX_SPEED`) and angular acceleration
   * (`CAMERA_FOCUS_MAX_ACCEL`) using a C1 cosine-ramped trapezoidal profile.
   */
  private startCameraFocus(worldTargetDir: THREE.Vector3): void {
    const tgtDir = worldTargetDir.clone().normalize();
    const curDir = this.camera.position.clone().normalize();
    const angle = curDir.angleTo(tgtDir);

    this.freeAngVel.set(0, 0, 0);
    this.upLerpTarget = null;
    this.resetFreeAutoLevel(0.35);

    if (angle < 0.002) {
      const currentDist = this.camera.position.length();
      this.camera.position.copy(tgtDir.multiplyScalar(currentDist));
      if (this.config.rotationMode === 'free') {
        this.camera.up.addScaledVector(tgtDir, -this.camera.up.dot(tgtDir)).normalize();
      }
      this.camera.lookAt(0, 0, 0);
      this.cancelCameraFocus();
      return;
    }

    const rotAxis = new THREE.Vector3().crossVectors(curDir, tgtDir);
    if (rotAxis.lengthSq() < 1e-8) {
      // Nearly antipodal (~180 deg): prefer rotating around current camera up to avoid an upside-down flip
      rotAxis.copy(this.camera.up);
      rotAxis.addScaledVector(curDir, -rotAxis.dot(curDir));
      if (rotAxis.lengthSq() < 1e-8) {
        rotAxis.set(-curDir.z, 0, curDir.x);
        if (rotAxis.lengthSq() < 1e-8) rotAxis.set(1, 0, 0);
      }
    }
    rotAxis.normalize();

    const critAngle = CAMERA_FOCUS_MAX_SPEED * CAMERA_FOCUS_FULL_RAMP_SEC;
    let rampDur: number;
    let cruiseDur: number;
    let peakSpeed: number;

    if (angle >= critAngle) {
      // Trapezoidal profile: ramps saturate max acceleration, cruise saturates max angular velocity
      rampDur = CAMERA_FOCUS_FULL_RAMP_SEC;
      cruiseDur = angle / CAMERA_FOCUS_MAX_SPEED - rampDur;
      peakSpeed = CAMERA_FOCUS_MAX_SPEED;
    } else {
      // Short/medium angle: cosine bell curve saturating max angular acceleration without exceeding max speed
      rampDur = Math.sqrt((Math.PI * angle) / (2 * CAMERA_FOCUS_MAX_ACCEL));
      cruiseDur = 0;
      peakSpeed = rampDur > 1e-6 ? angle / rampDur : CAMERA_FOCUS_MAX_SPEED;
    }

    this.cameraFocusStartDir.copy(curDir);
    this.cameraFocusTargetDir.copy(tgtDir);
    this.cameraFocusAxis.copy(rotAxis);
    this.cameraFocusStartUp
      .copy(this.camera.up)
      .addScaledVector(curDir, -this.camera.up.dot(curDir));
    if (this.cameraFocusStartUp.lengthSq() < 1e-6) {
      this.cameraFocusStartUp.set(0, 1, 0);
    } else {
      this.cameraFocusStartUp.normalize();
    }
    this.cameraFocusTotalAngle = angle;
    this.cameraFocusElapsed = 0;
    this.cameraFocusPeakSpeed = peakSpeed;
    this.cameraFocusRampDur = rampDur;
    this.cameraFocusCruiseDur = cruiseDur;
    this.cameraFocusActive = true;
  }

  /**
   * Evaluates cumulative angle traversed at elapsed time `t` along a C1 cosine-ramped
   * trapezoidal velocity profile (zero velocity and acceleration at both endpoints).
   */
  private evalCosineTrapezoidAngle(
    t: number,
    peakSpeed: number,
    rampDur: number,
    cruiseDur: number,
    totalAngle: number,
  ): number {
    const totalDur = 2 * rampDur + cruiseDur;
    if (t <= 0 || totalDur <= 0) return 0;
    if (t >= totalDur) return totalAngle;

    if (t <= rampDur) {
      return 0.5 * peakSpeed * (t - (rampDur / Math.PI) * Math.sin((Math.PI * t) / rampDur));
    }
    const rampAngle = 0.5 * peakSpeed * rampDur;
    if (t <= rampDur + cruiseDur) {
      return rampAngle + peakSpeed * (t - rampDur);
    }
    const s = t - (rampDur + cruiseDur);
    return (
      rampAngle +
      peakSpeed * cruiseDur +
      0.5 * peakSpeed * (s + (rampDur / Math.PI) * Math.sin((Math.PI * s) / rampDur))
    );
  }

  private syncControlsEnabled(): void {
    const canInteract = this.uiScreen === 'playing' || this.uiScreen === 'title';
    const useOrbit =
      canInteract &&
      this.draggingPieceId === null &&
      (this.uiScreen === 'title' || this.config.rotationMode === 'orbit');
    this.controls.enabled = useOrbit;
    if (useOrbit) {
      this.freePointers.clear();
      this.freeAngVel.set(0, 0, 0);
      this.freeRollDragging = false;
      this.freePrevPinchDist = 0;
      this.resetFreeAutoLevel();
    }
  }

  private applyFreeCameraRotation(axis: THREE.Vector3, angle: number): void {
    if (Math.abs(angle) < 1e-7 || axis.lengthSq() < 1e-10) return;
    const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
    this.camera.position.applyQuaternion(q);
    this.camera.up.applyQuaternion(q);
    // Keep camera.up strictly orthogonal to view direction to prevent drift
    const viewDir = this.camera.position.clone().normalize();
    this.camera.up.addScaledVector(viewDir, -this.camera.up.dot(viewDir)).normalize();
    this.camera.lookAt(0, 0, 0);
  }

  setBaseContrast(contrast: number, emit = true): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(contrast) ? contrast : 0.5));
    this.config.baseContrast = clamped;
    this.updateCoreAppearance();
    if (emit) {
      this.emitState();
    } else {
      this.syncHandleState();
    }
  }

  setBaseBlur(blur: number, emit = true): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(blur) ? blur : 0.5));
    this.config.baseBlur = clamped;
    this.updateCoreAppearance();
    if (emit) {
      this.emitState();
    } else {
      this.syncHandleState();
    }
  }

  setBaseBlurMode(mode: BaseBlurMode, emit = true): void {
    const nextMode: BaseBlurMode =
      mode === 'standard' || mode === 'luma_preserve' || mode === 'box' ? mode : 'gaussian';
    if (this.config.baseBlurMode === nextMode) return;
    this.config.baseBlurMode = nextMode;
    this.updateCoreAppearance();
    if (emit) {
      this.emitState();
    } else {
      this.syncHandleState();
    }
  }

  setBaseSaturation(saturation: number, emit = true): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(saturation) ? saturation : 1.0));
    this.config.baseSaturation = clamped;
    this.updateCoreAppearance();
    if (emit) {
      this.emitState();
    } else {
      this.syncHandleState();
    }
  }

  setRotationMode(mode: RotationMode): void {
    const nextMode: RotationMode = mode === 'orbit' ? 'orbit' : 'free';
    if (this.config.rotationMode === nextMode) {
      this.syncControlsEnabled();
      return;
    }
    this.config.rotationMode = nextMode;
    this.freePointers.clear();
    this.freeAngVel.set(0, 0, 0);
    this.freeRollDragging = false;
    this.freePrevPinchDist = 0;
    this.cancelCameraFocus();
    this.upLerpTarget = null;
    this.resetFreeAutoLevel();

    if (nextMode === 'orbit') {
      // Gently nudge camera off exact pole singularity before handing back to OrbitControls
      const dist = this.camera.position.length();
      const dir = this.camera.position.clone().normalize();
      if (Math.abs(dir.y) > 0.992) {
        const horiz = new THREE.Vector3(this.camera.up.x, 0, this.camera.up.z);
        if (horiz.lengthSq() < 1e-4) horiz.set(0, 0, 1);
        horiz.normalize();
        dir.set(horiz.x * 0.14, Math.sign(dir.y) * 0.99, horiz.z * 0.14).normalize();
        this.camera.position.copy(dir.multiplyScalar(dist));
      }
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(0, 0, 0);
      this.syncControlsEnabled();
      if (this.controls.enabled) {
        this.controls.update();
      }
    } else {
      // Preserve exact current view and orientation when entering Free Rotation
      const viewDir = this.camera.position.clone().normalize();
      this.camera.up.addScaledVector(viewDir, -this.camera.up.dot(viewDir));
      if (this.camera.up.lengthSq() < 1e-4) {
        this.camera.up.set(0, 1, 0);
      } else {
        this.camera.up.normalize();
      }
      this.camera.lookAt(0, 0, 0);
      this.syncControlsEnabled();
    }

    this.emitState();
  }

  toggleRotationMode(): RotationMode {
    const next: RotationMode = this.config.rotationMode === 'free' ? 'orbit' : 'free';
    this.sound.playUi();
    this.setRotationMode(next);
    return next;
  }

  /**
   * Smoothly level camera.up toward world North (+Y) without moving the viewed point on the sphere.
   */
  levelNorth(): void {
    if (this.uiScreen !== 'playing') return;
    this.sound.playUi();
    this.freeAngVel.set(0, 0, 0);
    this.resetFreeAutoLevel();
    const viewDir = this.camera.position.clone().normalize();
    const targetUp = UP_VEC.clone().addScaledVector(viewDir, -UP_VEC.dot(viewDir));
    if (targetUp.lengthSq() < 1e-4) {
      // Looking straight at a pole: align with prime meridian plane
      targetUp.set(0, 0, -Math.sign(viewDir.y) || 1);
      targetUp.addScaledVector(viewDir, -targetUp.dot(viewDir));
    }
    targetUp.normalize();
    this.upLerpTarget = targetUp;
  }

  getConfig(): GameConfig {
    return { ...this.config };
  }

  getRecords(): PersistedRecords {
    return this.records;
  }

  setConfig(partial: Partial<GameConfig>): void {
    this.cancelPendingGeoidRebuild();
    const prevCount = this.config.pieceCount;
    const prevSub = this.config.subdivisionMethod;
    const prevTheme = this.config.theme;
    const prevVariation = this.config.variation;

    const nextTheme: GlobeTheme =
      partial.theme && isValidTheme(partial.theme) ? partial.theme : this.config.theme;
    const nextVariation: GlobeVariation =
      partial.variation !== undefined
        ? normalizeVariation(nextTheme, partial.variation)
        : nextTheme !== prevTheme
          ? normalizeVariation(nextTheme, undefined)
          : normalizeVariation(nextTheme, this.config.variation);

    const nextSub: SubdivisionMethod =
      partial.subdivisionMethod && isValidSubdivisionMethod(partial.subdivisionMethod)
        ? partial.subdivisionMethod
        : this.config.subdivisionMethod;
    let nextCount: PieceCount =
      partial.pieceCount !== undefined && isValidPieceCountForMethod(nextSub, partial.pieceCount)
        ? partial.pieceCount
        : isValidPieceCountForMethod(nextSub, this.config.pieceCount)
          ? this.config.pieceCount
          : SUBDIVISION_METHODS[nextSub].defaultPieceCount;

    this.config = {
      ...this.config,
      ...partial,
      theme: nextTheme,
      variation: nextVariation,
      subdivisionMethod: nextSub,
      pieceCount: nextCount,
    };
    this.records.lastConfig = toPersistedConfig(this.config);
    void saveState(STORAGE_KEY, this.records);

    if (this.config.theme !== prevTheme || this.config.variation !== prevVariation) {
      if (this.uiScreen === 'title' && (this.config.theme !== prevTheme || this.config.theme === 'animal')) {
        const meta = GLOBE_THEMES[this.config.theme] ?? GLOBE_THEMES.earth;
        this.globeGroup.rotation.set(0.12, meta.startRotationY, 0);
      }
      void this.switchThemeAndRebuild(
        this.config.theme,
        this.config.variation,
        this.uiScreen !== 'playing',
      );
    } else if (
      this.uiScreen === 'title' &&
      (this.config.pieceCount !== prevCount || this.config.subdivisionMethod !== prevSub)
    ) {
      this.buildPuzzle(this.config.pieceCount, true);
    } else {
      this.updateCoreAppearance();
    }
    this.syncControlsEnabled();
    this.emitState();
  }

  private isHintGridLinesActive(): boolean {
    return this.config.hintEnabled && this.config.hintGridLines;
  }

  private isHintCoreHighlightActive(): boolean {
    return this.config.hintEnabled && this.config.hintCoreHighlight;
  }

  private isHintProximityGlowActive(): boolean {
    return this.config.hintEnabled && this.config.hintProximityGlow;
  }

  private isHintAnswerButtonActive(): boolean {
    return this.config.hintEnabled && this.config.hintAnswerButton;
  }

  private persistHintDetailPrefs(): void {
    saveHintDetailPrefs({
      hintGridLines: this.config.hintGridLines,
      hintCoreHighlight: this.config.hintCoreHighlight,
      hintProximityGlow: this.config.hintProximityGlow,
      hintAnswerButton: this.config.hintAnswerButton,
    });
  }

  toggleHint(): boolean {
    this.config.hintEnabled = !this.config.hintEnabled;
    if (
      this.config.hintEnabled &&
      !this.config.hintGridLines &&
      !this.config.hintCoreHighlight &&
      !this.config.hintProximityGlow &&
      !this.config.hintAnswerButton
    ) {
      this.config.hintGridLines = true;
      this.config.hintCoreHighlight = true;
      this.config.hintProximityGlow = true;
      this.config.hintAnswerButton = true;
      this.persistHintDetailPrefs();
    }
    this.records.lastConfig = toPersistedConfig(this.config);
    void saveState(STORAGE_KEY, this.records);
    this.updateCoreAppearance();
    if (!this.isHintProximityGlowActive() && this.hintPulseTimer <= 0) {
      this.slotGlowMaterial.uniforms.uIntensity.value = 0;
    }
    this.sound.playUi();
    if (this.uiScreen === 'playing' && !this.completed) {
      this.saveCurrentProgress();
    }
    this.emitState();
    return this.config.hintEnabled;
  }

  toggleHintFeature(feature: HintFeatureKey): boolean {
    let next = true;
    switch (feature) {
      case 'gridLines':
        this.config.hintGridLines = !this.config.hintGridLines;
        next = this.config.hintGridLines;
        break;
      case 'coreHighlight':
        this.config.hintCoreHighlight = !this.config.hintCoreHighlight;
        next = this.config.hintCoreHighlight;
        break;
      case 'proximityGlow':
        this.config.hintProximityGlow = !this.config.hintProximityGlow;
        next = this.config.hintProximityGlow;
        if (!next && this.hintPulseTimer <= 0) {
          this.slotGlowMaterial.uniforms.uIntensity.value = 0;
        }
        break;
      case 'answerButton':
        this.config.hintAnswerButton = !this.config.hintAnswerButton;
        next = this.config.hintAnswerButton;
        break;
    }
    this.persistHintDetailPrefs();
    this.updateCoreAppearance();
    this.emitState();
    return next;
  }

  startGame(overrideConfig?: Partial<GameConfig>): void {
    this.cancelPendingGeoidRebuild();
    if (overrideConfig) {
      const nextTheme: GlobeTheme =
        overrideConfig.theme && isValidTheme(overrideConfig.theme)
          ? overrideConfig.theme
          : this.config.theme;
      const nextVariation: GlobeVariation =
        overrideConfig.variation !== undefined
          ? normalizeVariation(nextTheme, overrideConfig.variation)
          : nextTheme !== this.config.theme
            ? normalizeVariation(nextTheme, undefined)
            : normalizeVariation(nextTheme, this.config.variation);
      const nextSub: SubdivisionMethod =
        overrideConfig.subdivisionMethod && isValidSubdivisionMethod(overrideConfig.subdivisionMethod)
          ? overrideConfig.subdivisionMethod
          : this.config.subdivisionMethod;
      const nextCount: PieceCount =
        overrideConfig.pieceCount !== undefined &&
        isValidPieceCountForMethod(nextSub, overrideConfig.pieceCount)
          ? overrideConfig.pieceCount
          : isValidPieceCountForMethod(nextSub, this.config.pieceCount)
            ? this.config.pieceCount
            : SUBDIVISION_METHODS[nextSub].defaultPieceCount;

      this.config = {
        ...this.config,
        ...overrideConfig,
        theme: nextTheme,
        variation: nextVariation,
        subdivisionMethod: nextSub,
        pieceCount: nextCount,
      };
      this.records.lastConfig = toPersistedConfig(this.config);
      void saveState(STORAGE_KEY, this.records);
    }

    // Starting a new game replaces any previous in-progress puzzle
    this.clearSavedProgress();

    this.sound.unlockAndStartBgm();
    this.sound.playUi();

    this.uiScreen = 'playing';
    const meta = GLOBE_THEMES[this.config.theme] ?? GLOBE_THEMES.earth;
    this.globeGroup.rotation.set(0, meta.startRotationY, 0);
    this.syncControlsEnabled();

    if (
      this.earthTextures &&
      this.earthTextures.theme === this.config.theme &&
      this.earthTextures.variation === this.config.variation
    ) {
      this.buildPuzzle(this.config.pieceCount, false);
      this.saveCurrentProgress();
      this.emitState();
      this.resetCameraFraming();
    } else {
      this.emitState();
      this.resetCameraFraming();
      void this.switchThemeAndRebuild(this.config.theme, this.config.variation, false);
    }
  }

  resumeSavedGame(): boolean {
    const saved = this.savedProgress;
    if (!saved) return false;
    this.cancelPendingGeoidRebuild();

    this.config = {
      ...this.config,
      ...saved.config,
    };
    this.records.lastConfig = toPersistedConfig(this.config);
    void saveState(STORAGE_KEY, this.records);

    this.sound.unlockAndStartBgm();
    this.sound.playUi();

    this.uiScreen = 'playing';
    const meta = GLOBE_THEMES[this.config.theme] ?? GLOBE_THEMES.earth;
    this.globeGroup.rotation.set(0, meta.startRotationY, 0);
    this.syncControlsEnabled();

    if (
      this.earthTextures &&
      this.earthTextures.theme === this.config.theme &&
      this.earthTextures.variation === this.config.variation
    ) {
      this.buildPuzzle(this.config.pieceCount, false, saved);
      this.saveCurrentProgress();
      this.emitState();
      this.resetCameraFraming();
    } else {
      this.emitState();
      this.resetCameraFraming();
      void this.switchThemeAndRebuild(this.config.theme, this.config.variation, false, saved);
    }
    return true;
  }

  restartGame(): void {
    this.startGame();
  }

  returnToTitle(): void {
    // Persist active progress before returning to the title screen so the player can resume later
    if ((this.uiScreen === 'playing' || this.uiScreen === 'paused') && !this.completed) {
      this.saveCurrentProgress();
    }
    this.sound.playUi();
    this.uiScreen = 'title';
    this.cancelDrag();
    this.buildPuzzle(this.config.pieceCount, true);
    this.syncControlsEnabled();
    this.emitState();
    this.resetCameraFraming();
  }

  pause(): void {
    if (this.uiScreen !== 'playing') return;
    this.cancelDrag();
    this.uiScreen = 'paused';
    if (!this.completed) {
      this.saveCurrentProgress();
    }
    this.freePointers.clear();
    this.freeAngVel.set(0, 0, 0);
    this.resetFreeAutoLevel();
    this.syncControlsEnabled();
    this.emitState();
  }

  resume(): void {
    if (this.uiScreen !== 'paused') return;
    this.uiScreen = 'playing';
    this.syncControlsEnabled();
    this.emitState();
  }

  private resetCameraFraming(): void {
    const aspect = this.camera.aspect;
    const dist = aspect < 0.85 ? 4.1 : aspect > 1.35 ? 3.55 : 3.65;
    this.camera.up.set(0, 1, 0);
    this.camera.position.set(0, 0.55, dist);
    this.camera.lookAt(0, 0, 0);
    this.controls.target.set(0, 0, 0);
    if (this.controls.enabled) {
      this.controls.update();
    }
    this.cancelCameraFocus();
    this.upLerpTarget = null;
    this.freeAngVel.set(0, 0, 0);
    this.resetFreeAutoLevel();
  }

  /**
   * Focus camera gently toward the currently selected piece's target hemisphere (Hint assist).
   */
  focusHintForSelected(): void {
    if (this.uiScreen !== 'playing') return;
    if (!this.isHintAnswerButtonActive()) return;
    const id = this.selectedPieceId ?? this.pieceOrder.find((pid) => !this.pieces[pid]?.placed) ?? null;
    if (id === null) return;

    this.selectPiece(id);
    const p = this.pieces[id];
    if (!p || p.placed) return;

    const worldDir = p.data.centerDir.clone().applyQuaternion(this.globeGroup.quaternion).normalize();
    this.startCameraFocus(worldDir);
    this.hintPulseTimer = 2.6;
    this.attachSlotGlow(p);
    this.sound.playHint();
    this.emit('toast', t().toastFocusHighlight);
  }

  getActiveLandmark(): GlobeLandmark | null {
    return this.activeLandmarkMarkers[0]?.landmark ?? null;
  }

  getActiveLandmarks(): GlobeLandmark[] {
    return this.activeLandmarkMarkers.map((entry) => entry.landmark);
  }

  /**
   * Show floating red 3D arrows at all newly completed landmarks' local spherical coordinates
   * and smoothly center the camera on the primary (first/closest) landmark without locking orbit controls.
   */
  private showLandmarkMarkers(landmarks: GlobeLandmark[]): void {
    this.clearLandmarkMarkers();
    if (landmarks.length === 0) return;

    for (const landmark of landmarks) {
      const dir = landmark.dir.clone().normalize();
      const rootGroup = new THREE.Group();
      rootGroup.name = `LandmarkMarker:${landmark.name}`;
      rootGroup.position.copy(dir).multiplyScalar(this.getSurfaceRadius(dir));
      if (dir.y < -0.9999) {
        rootGroup.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
      } else {
        rootGroup.quaternion.setFromUnitVectors(UP_VEC, dir);
      }

      const arrowTiltGroup = new THREE.Group();
      // Tilt ~39 deg toward local +X so the arrow silhouette reads clearly even when viewed straight-on
      arrowTiltGroup.rotation.z = -0.68;
      arrowTiltGroup.rotation.y = 0.25;

      const arrowGroup = this.createLandmarkArrowMesh();
      arrowGroup.position.y = LANDMARK_ARROW_HOVER_BASE;
      arrowGroup.rotation.y = 0;

      arrowTiltGroup.add(arrowGroup);
      rootGroup.add(arrowTiltGroup);
      this.landmarkMarkersContainer.add(rootGroup);

      this.activeLandmarkMarkers.push({
        landmark,
        rootGroup,
        arrowGroup,
        dir,
        age: 0,
      });
    }

    // Center smoothly on the primary (highest coverage / closest) landmark
    const primaryDir = this.activeLandmarkMarkers[0].dir;
    const worldDir = primaryDir
      .clone()
      .applyQuaternion(this.globeGroup.quaternion)
      .normalize();
    this.startCameraFocus(worldDir);
    this.syncHandleState();
  }

  dismissLandmarkMarker(landmarkName: string): void {
    const idx = this.activeLandmarkMarkers.findIndex((m) => m.landmark.name === landmarkName);
    if (idx === -1) return;
    const [removed] = this.activeLandmarkMarkers.splice(idx, 1);
    this.landmarkMarkersContainer.remove(removed.rootGroup);
    this.syncHandleState();
  }

  clearLandmarkMarkers(): void {
    if (this.activeLandmarkMarkers.length === 0) return;
    for (const entry of this.activeLandmarkMarkers) {
      this.landmarkMarkersContainer.remove(entry.rootGroup);
    }
    this.activeLandmarkMarkers.length = 0;
    this.syncHandleState();
  }

  clearLandmarkMarker(): void {
    this.clearLandmarkMarkers();
  }

  selectPiece(pieceId: number | null): void {
    if (this.uiScreen !== 'playing') return;
    if (pieceId !== null) {
      const p = this.pieces[pieceId];
      if (!p || p.placed) return;
    }
    this.selectedPieceId = pieceId;
    this.emitState();
  }

  /**
   * Called by the Tray UI when the player presses down on a piece card to drag it onto the globe.
   */
  beginTrayDrag(
    pieceId: number,
    pointerId: number,
    clientX: number,
    clientY: number,
    isTouch = false,
  ): void {
    if (this.uiScreen !== 'playing') return;
    const p = this.pieces[pieceId];
    if (!p || p.placed || p.snapping) return;

    this.sound.unlockAndStartBgm();
    this.sound.playPick();

    this.selectedPieceId = pieceId;
    this.draggingPieceId = pieceId;
    this.dragPointerId = pointerId;
    this.dragIsTouch = isTouch;
    this.dragOffsetY = 0;
    this.dragElapsed = 0;
    this.dragClientX = clientX;
    this.dragClientY = clientY;
    this.dragHasHitGlobe = false;
    this.dragNearTarget = false;
    this.freePointers.clear();
    this.freeAngVel.set(0, 0, 0);
    this.syncControlsEnabled();
    this.cancelCameraFocus();
    this.upLerpTarget = null;

    this.attachSlotGlow(p);
    this.updateDragAtClientPos(clientX, clientY);
    this.emitState();
  }

  private attachSlotGlow(p: PieceRuntime): void {
    if (this.slotGlowMesh) {
      this.globeGroup.remove(this.slotGlowMesh);
      this.slotGlowMesh = null;
    }
    this.slotGlowMesh = new THREE.Mesh(p.data.slotGeometry, this.slotGlowMaterial);
    this.slotGlowMesh.renderOrder = 2;
    this.globeGroup.add(this.slotGlowMesh);
  }

  private detachSlotGlow(): void {
    if (this.slotGlowMesh) {
      this.globeGroup.remove(this.slotGlowMesh);
      this.slotGlowMesh = null;
    }
    this.slotGlowMaterial.uniforms.uIntensity.value = 0;
  }

  private handleCanvasPointerDown(e: PointerEvent): void {
    this.sound.unlockAndStartBgm();
    if (this.uiScreen !== 'playing') return;
    this.cancelCameraFocus();
    this.upLerpTarget = null;

    if (this.config.rotationMode !== 'free' || this.draggingPieceId !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;

    this.freeAngVel.set(0, 0, 0);
    this.resetFreeAutoLevel(0.35);
    this.freePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.freePointers.size === 1) {
      this.freeRollDragging = e.pointerType === 'mouse' && (e.button === 2 || e.shiftKey);
    } else if (this.freePointers.size === 2) {
      this.freeRollDragging = false;
      const pts = Array.from(this.freePointers.values());
      this.freePrevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.freePrevPinchAngle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    }
  }

  private handleCanvasWheel(e: WheelEvent): void {
    if (this.uiScreen !== 'playing' || this.config.rotationMode !== 'free') return;
    e.preventDefault();
    const factor = Math.pow(1.0014, e.deltaY);
    const curDist = this.camera.position.length();
    const nextDist = Math.max(
      this.controls.minDistance,
      Math.min(this.controls.maxDistance, curDist * factor),
    );
    this.camera.position.normalize().multiplyScalar(nextDist);
  }

  private getSnapAndHintAngles(): { snapAngle: number; hintAngle: number } {
    const pieceRadius = Math.acos(
      Math.max(-1, Math.min(1, 1 - 2 / Math.max(6, this.config.pieceCount))),
    );
    const snapAngle = Math.max(0.072, Math.min(0.28, pieceRadius * 0.85));
    const hintAngle = Math.max(0.2, Math.min(0.64, pieceRadius * 2.0));
    return { snapAngle, hintAngle };
  }

  private emitDragInactive(): void {
    this.emit('dragUpdate', {
      active: false,
      isTouch: false,
      clientX: 0,
      clientY: 0,
      offsetY: 0,
      hitGlobe: false,
    });
  }

  /**
   * Compute 3D orientation for a dragged piece at `localHit`:
   * - Within 90 deg (`angle <= DRAG_ALIGN_FULL_ANGLE`), fully aligns orientation
   *   to the target's geodesic transport (`blend = 1.0`).
   * - Between 90 deg and 135 deg (`DRAG_ALIGN_FULL_ANGLE < angle < DRAG_ALIGN_FADE_END_ANGLE`),
   *   smoothly weakens alignment (`blend` smoothsteps from 1.0 down to 0.0) toward
   *   the camera-up tangent frame at `localHit`.
   * - At or beyond 135 deg (`angle >= DRAG_ALIGN_FADE_END_ANGLE`), `blend = 0.0`
   *   so the piece keeps its natural camera-aligned orientation without spinning
   *   near the antipode.
   */
  private computeDragPieceQuaternion(
    p: PieceRuntime,
    localHit: THREE.Vector3,
    angle: number,
    outQuat: THREE.Quaternion,
  ): THREE.Quaternion {
    if (angle <= DRAG_ALIGN_FULL_ANGLE) {
      return outQuat.setFromUnitVectors(p.data.centerDir, localHit);
    }

    const invGlobeQuat = this.dragInvGlobeQuat.copy(this.globeGroup.quaternion).invert();
    const localCamUp = this.dragCamUp
      .set(0, 1, 0)
      .applyQuaternion(this.camera.quaternion)
      .applyQuaternion(invGlobeQuat)
      .normalize();

    const hitNorth = this.dragHitNorth
      .copy(localCamUp)
      .addScaledVector(localHit, -localCamUp.dot(localHit));

    if (hitNorth.lengthSq() < 1e-6) {
      const localCamRight = this.dragCamRight
        .set(1, 0, 0)
        .applyQuaternion(this.camera.quaternion)
        .applyQuaternion(invGlobeQuat)
        .normalize();
      const fallbackEast = this.dragHitEast
        .copy(localCamRight)
        .addScaledVector(localHit, -localCamRight.dot(localHit));
      if (fallbackEast.lengthSq() < 1e-6) {
        fallbackEast.set(1, 0, 0).cross(localHit);
        if (fallbackEast.lengthSq() < 1e-6) {
          fallbackEast.set(0, 1, 0).cross(localHit);
        }
      }
      fallbackEast.normalize();
      hitNorth.crossVectors(localHit, fallbackEast).normalize();
    } else {
      hitNorth.normalize();
    }

    const hitEast = this.dragHitEast.crossVectors(hitNorth, localHit).normalize();
    this.dragBasisMat.makeBasis(hitEast, hitNorth, localHit);
    outQuat.setFromRotationMatrix(this.dragBasisMat).multiply(p.data.refBasisInvQuat);

    if (angle < DRAG_ALIGN_FADE_END_ANGLE) {
      const u =
        1 -
        (angle - DRAG_ALIGN_FULL_ANGLE) /
          (DRAG_ALIGN_FADE_END_ANGLE - DRAG_ALIGN_FULL_ANGLE);
      const blend = u * u * (3 - 2 * u);
      this.dragTargetQuat.setFromUnitVectors(p.data.centerDir, localHit);
      outQuat.slerp(this.dragTargetQuat, blend);
    }

    return outQuat;
  }

  private updateDragAtClientPos(clientX: number, clientY: number): void {
    if (this.draggingPieceId === null) return;
    const p = this.pieces[this.draggingPieceId];
    if (!p) return;

    this.dragClientX = clientX;
    this.dragClientY = clientY;

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Apply upward screen-space touch offset so the piece hovers clearly above the player's finger
    // and raycasts/snaps to where the piece visually is (mouse offset is strictly 0).
    const effectiveY = clientY - this.dragOffsetY;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((effectiveY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    let hit = this.raycaster.ray.intersectSphere(this.dragSphere, this.rayHitPoint);

    if (hit && this.activeGeoidProfile) {
      // Refine ray intersection onto the actual deformed geoid hover surface R(dir) + HOVER_OFFSET
      const geoidProfile = this.activeGeoidProfile;
      const rayOrigin = this.raycaster.ray.origin;
      const rayDir = this.raycaster.ray.direction;
      let t = this.rayHitPoint.distanceTo(rayOrigin);
      const localTmp = new THREE.Vector3();
      const hitTmp = new THREE.Vector3();
      for (let iter = 0; iter < 8; iter++) {
        hitTmp.copy(rayOrigin).addScaledVector(rayDir, t);
        localTmp.copy(hitTmp);
        this.globeGroup.worldToLocal(localTmp).normalize();
        const desiredR =
          getGeoidRadiusFromCoords(localTmp.x, localTmp.y, localTmp.z, geoidProfile) +
          HOVER_OFFSET;
        const curR = hitTmp.length();
        if (Math.abs(desiredR - curR) < 0.001) break;
        const radialDot = hitTmp.dot(rayDir) / Math.max(1e-6, curR);
        if (Math.abs(radialDot) < 0.08) break;
        t += (desiredR - curR) / radialDot;
        if (t <= 0) break;
      }
      if (t > 0) {
        this.rayHitPoint.copy(rayOrigin).addScaledVector(rayDir, t);
      }
    }

    if (hit) {
      this.dragHasHitGlobe = true;
      // Convert world hit point into globeGroup local space
      const localHit = this.globeGroup.worldToLocal(this.rayHitPoint.clone()).normalize();
      this.dragSurfaceDir.copy(localHit);

      const angle = p.data.centerDir.angleTo(localHit);
      const { snapAngle, hintAngle } = this.getSnapAndHintAngles();
      this.dragNearTarget = angle < snapAngle;

      this.computeDragPieceQuaternion(p, localHit, angle, p.mesh.quaternion);
      const radialHover = this.isGeoidActive
        ? (this.getSurfaceRadius(localHit) - this.getSurfaceRadius(p.data.centerDir)) + HOVER_OFFSET
        : HOVER_OFFSET;
      p.mesh.position.copy(localHit).multiplyScalar(radialHover);
      p.mesh.visible = true;

      // Update glowing target hint intensity
      if (this.isHintProximityGlowActive() && angle < hintAngle) {
        const proximity = 1 - angle / hintAngle;
        this.slotGlowMaterial.uniforms.uIntensity.value = Math.min(1, 0.25 + proximity * 0.95);
      } else if (this.hintPulseTimer > 0) {
        this.slotGlowMaterial.uniforms.uIntensity.value = 0.7;
      } else {
        this.slotGlowMaterial.uniforms.uIntensity.value = 0;
      }
    } else {
      this.dragHasHitGlobe = false;
      this.dragNearTarget = false;
      p.mesh.visible = false;
      if (this.hintPulseTimer <= 0) {
        this.slotGlowMaterial.uniforms.uIntensity.value = 0;
      }
    }

    this.emit('dragUpdate', {
      active: true,
      isTouch: this.dragIsTouch,
      clientX,
      clientY,
      offsetY: this.dragOffsetY,
      hitGlobe: this.dragHasHitGlobe,
    });
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.draggingPieceId !== null) {
      if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
      this.updateDragAtClientPos(e.clientX, e.clientY);
      return;
    }

    if (this.uiScreen !== 'playing' || this.config.rotationMode !== 'free') return;
    const prev = this.freePointers.get(e.pointerId);
    if (!prev) return;
    this.resetFreeAutoLevel(0.45);

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

    if (this.freePointers.size === 1) {
      const rect = this.canvas.getBoundingClientRect();
      const minDim = Math.max(200, Math.min(rect.width, rect.height));
      const radPerPx = 3.1 / minDim;

      if (this.freeRollDragging || e.shiftKey) {
        const rollAngle = -dx * radPerPx;
        if (Math.abs(rollAngle) > 1e-6) {
          this.applyFreeCameraRotation(camFwd, rollAngle);
          this.freeAngVel.copy(camFwd).multiplyScalar(Math.max(-6, Math.min(6, rollAngle * 42)));
        }
      } else {
        // Screen-space virtual trackball: drag right -> rotate around cameraUp, drag down -> rotate around cameraRight
        const rotVec = new THREE.Vector3()
          .addScaledVector(camUp, -dx * radPerPx)
          .addScaledVector(camRight, -dy * radPerPx);
        const angle = rotVec.length();
        if (angle > 1e-6) {
          const axis = rotVec.divideScalar(angle);
          this.applyFreeCameraRotation(axis, angle);
          const instVel = axis.clone().multiplyScalar(Math.min(7.5, angle * 45));
          this.freeAngVel.lerp(instVel, 0.55);
        }
      }
    } else if (this.freePointers.size >= 2) {
      const pts = Array.from(this.freePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ang = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);

      if (this.freePrevPinchDist > 10 && dist > 10) {
        const zoomFactor = this.freePrevPinchDist / dist;
        const curDist = this.camera.position.length();
        const nextDist = Math.max(
          this.controls.minDistance,
          Math.min(this.controls.maxDistance, curDist * zoomFactor),
        );
        this.camera.position.normalize().multiplyScalar(nextDist);
      }

      if (this.freePrevPinchDist > 10) {
        let dAng = ang - this.freePrevPinchAngle;
        if (dAng > Math.PI) dAng -= Math.PI * 2;
        else if (dAng < -Math.PI) dAng += Math.PI * 2;
        if (Math.abs(dAng) > 1e-5) {
          this.applyFreeCameraRotation(camFwd, dAng);
        }
      }

      this.freePrevPinchDist = dist;
      this.freePrevPinchAngle = ang;
      this.freeAngVel.set(0, 0, 0);
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (this.freePointers.has(e.pointerId)) {
      this.freePointers.delete(e.pointerId);
      if (this.freePointers.size < 2) {
        this.freePrevPinchDist = 0;
      }
      if (this.freePointers.size === 0) {
        this.freeRollDragging = false;
      }
    }

    if (this.draggingPieceId === null) return;
    if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;

    const pid = this.draggingPieceId;
    const p = this.pieces[pid];
    const hitGlobe = this.dragHasHitGlobe;
    const nearTarget = this.dragNearTarget;

    this.draggingPieceId = null;
    this.dragPointerId = null;
    this.dragIsTouch = false;
    this.dragOffsetY = 0;
    this.dragElapsed = 0;
    this.syncControlsEnabled();
    this.emitDragInactive();

    if (p && hitGlobe && nearTarget) {
      this.beginSnapAnimation(p);
    } else if (p) {
      p.mesh.visible = false;
      if (hitGlobe) {
        this.streak = 0;
        this.sound.playInvalid();
      }
      if (this.hintPulseTimer <= 0) {
        this.detachSlotGlow();
      }
    }

    this.emitState();
  }

  cancelActiveDrag(): void {
    if (this.draggingPieceId === null) return;
    this.cancelDrag();
    this.syncControlsEnabled();
    this.emitState();
  }

  private cancelDrag(): void {
    if (this.draggingPieceId !== null) {
      const p = this.pieces[this.draggingPieceId];
      if (p && !p.placed && !p.snapping) {
        p.mesh.visible = false;
      }
    }
    this.draggingPieceId = null;
    this.dragPointerId = null;
    this.dragIsTouch = false;
    this.dragOffsetY = 0;
    this.dragElapsed = 0;
    this.dragHasHitGlobe = false;
    this.dragNearTarget = false;
    this.detachSlotGlow();
    this.emitDragInactive();
  }

  private beginSnapAnimation(p: PieceRuntime): void {
    p.placed = true;
    p.snapping = true;
    p.snapProgress = 0;
    p.snapStartQuat.copy(p.mesh.quaternion);
    p.snapStartPos.copy(p.mesh.position);
    p.mesh.visible = true;

    this.placedCount++;
    this.rebuildPlacedBordersIndices();
    this.selectedPieceId = null;
    this.hintPulseTimer = 0;
    this.detachSlotGlow();

    this.sound.playSnap(this.streak);
    this.streak++;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }

    this.spawnSparkleBurst(p.data.centerDir, 18);
    this.emitPieces();

    // Always clear previous landmark markers & toasts when a new piece is placed,
    // then run the landmark completion check (including on the final piece)
    this.clearLandmarkMarkers();
    this.emit('dismissLandmarkToast');
    this.checkAndShowLandmarks(p.data.centerDir);

    if (this.placedCount >= this.pieces.length && !this.completed) {
      this.onPuzzleCompleted();
    } else {
      this.saveCurrentProgress();
      this.emitState();
    }
  }

  setTrayTouchMode(mode: TrayTouchMode): void {
    const nextMode: TrayTouchMode = mode === 'standard' ? 'standard' : 'two_finger_scroll';
    if (this.config.trayTouchMode === nextMode) return;
    this.config.trayTouchMode = nextMode;
    saveTrayTouchModePref(nextMode);
    this.emitState();
  }

  setShowPlacedBorders(show: boolean): void {
    const next = Boolean(show);
    if (this.config.showPlacedBorders === next) return;
    this.config.showPlacedBorders = next;
    savePlacedBordersPref(next);
    this.updatePlacedBordersVisibility();
    this.emitState();
  }

  setLandmarkToastMode(mode: LandmarkToastMode): void {
    const nextMode: LandmarkToastMode =
      mode === 'all' || mode === 'off' ? mode : 'single';
    if (this.config.landmarkToastMode === nextMode) return;
    this.config.landmarkToastMode = nextMode;
    saveLandmarkPrefs(this.config.landmarkToastMode, this.config.landmarkFontSize);
    if (nextMode === 'off') {
      this.clearLandmarkMarkers();
      this.emit('dismissLandmarkToast');
    } else if (nextMode === 'single' && this.activeLandmarkMarkers.length > 1) {
      while (this.activeLandmarkMarkers.length > 1) {
        const removed = this.activeLandmarkMarkers.pop()!;
        this.landmarkMarkersContainer.remove(removed.rootGroup);
      }
      this.emit('landmarkToasts', [this.activeLandmarkMarkers[0].landmark]);
    }
    this.emitState();
  }

  setLandmarkFontSize(size: LandmarkFontSize): void {
    const nextSize: LandmarkFontSize =
      size === 'small' || size === 'large' ? size : 'medium';
    if (this.config.landmarkFontSize === nextSize) return;
    this.config.landmarkFontSize = nextSize;
    saveLandmarkPrefs(this.config.landmarkToastMode, this.config.landmarkFontSize);
    this.emitState();
  }

  private checkAndShowLandmarks(placedDir: THREE.Vector3): boolean {
    if (this.config.landmarkToastMode === 'off') {
      return false;
    }
    // Show landmark toasts & 3D red arrows for unshown landmarks meeting the dynamic coverage threshold (72%–92%)
    const placedCenterDirs: THREE.Vector3[] = [];
    for (const piece of this.pieces) {
      if (piece.placed) {
        placedCenterDirs.push(piece.data.centerDir);
      }
    }
    const landmarks = findNewlyCoveredLandmarks(
      this.config.theme,
      placedCenterDirs,
      placedDir,
      this.pieces.length,
      this.shownLandmarks,
      this.config.variation,
    );
    const toShow =
      this.config.landmarkToastMode === 'single' ? landmarks.slice(0, 1) : landmarks;
    if (toShow.length > 0) {
      for (const lm of toShow) {
        this.shownLandmarks.add(lm.name);
      }
      this.showLandmarkMarkers(toShow);
      this.sound.playLandmark();
      this.emit('landmarkToasts', toShow);
      return true;
    }
    return false;
  }

  /**
   * Programmatic snap helper for automated testing or instant placement.
   */
  snapPiece(pieceId?: number): boolean {
    if (this.uiScreen !== 'playing') return false;
    const targetId =
      pieceId !== undefined
        ? pieceId
        : this.pieceOrder.find((id) => !this.pieces[id]?.placed);
    if (targetId === undefined) return false;
    const p = this.pieces[targetId];
    if (!p || p.placed) return false;

    p.mesh.quaternion.copy(IDENTITY_QUAT);
    p.mesh.position.copy(p.data.centerDir).multiplyScalar(0.05);
    this.beginSnapAnimation(p);
    return true;
  }

  completeAllForTest(): void {
    if (this.uiScreen !== 'playing') return;
    let lastDir: THREE.Vector3 | null = null;
    for (const p of this.pieces) {
      if (!p.placed) {
        p.placed = true;
        p.snapping = false;
        p.mesh.visible = true;
        p.mesh.position.copy(ZERO_VEC);
        p.mesh.quaternion.copy(IDENTITY_QUAT);
        lastDir = p.data.centerDir;
      }
    }
    this.placedCount = this.pieces.length;
    this.rebuildPlacedBordersIndices();
    this.emitPieces();
    this.clearLandmarkMarkers();
    this.emit('dismissLandmarkToast');
    if (lastDir) {
      this.checkAndShowLandmarks(lastDir);
    }
    if (!this.completed) {
      this.onPuzzleCompleted();
    } else {
      this.emitState();
    }
  }

  private onPuzzleCompleted(): void {
    this.completed = true;
    this.clearSavedProgress();
    this.cancelDrag();
    this.syncControlsEnabled();
    this.updateCoreAppearance();

    // Update best time in Time Attack mode (per theme & piece count)
    this.isNewBest = false;
    if (this.config.mode === 'timeattack') {
      const prev = this.getBestTimeFor(this.config.theme, this.config.pieceCount);
      if (prev === null || this.elapsedSeconds < prev) {
        const rounded = Math.round(this.elapsedSeconds * 10) / 10;
        this.setBestTimeFor(this.config.theme, this.config.pieceCount, rounded);
        this.isNewBest = true;
        void saveState(STORAGE_KEY, this.records);
      }
    }

    this.sound.playVictory();
    // Celebratory bursts around the globe
    for (let i = 0; i < 5; i++) {
      const dir = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
      ).normalize();
      this.spawnSparkleBurst(dir, 20);
    }
    this.emitState();
  }

  private spawnSparkleBurst(localDir: THREE.Vector3, count: number): void {
    const palette = [0xffe88c, 0x8ef5e4, 0xffb3c6, 0xffffff, 0xa8e0ff];
    const up = Math.abs(localDir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const t1 = new THREE.Vector3().crossVectors(up, localDir).normalize();
    const t2 = new THREE.Vector3().crossVectors(localDir, t1).normalize();

    let spawned = 0;
    for (let i = 0; i < this.sparklePool.length && spawned < count; i++) {
      const sp = this.sparklePool[i];
      if (sp.active) continue;

      const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
      const spread = 0.08 + Math.random() * 0.14;
      sp.active = true;
      sp.age = 0;
      sp.maxAge = 0.55 + Math.random() * 0.45;
      const surfaceR = this.getSurfaceRadius(localDir) + 0.03;
      sp.pos
        .copy(localDir)
        .multiplyScalar(surfaceR)
        .addScaledVector(t1, Math.cos(angle) * spread)
        .addScaledVector(t2, Math.sin(angle) * spread);

      const speed = 0.25 + Math.random() * 0.42;
      sp.vel
        .copy(localDir)
        .multiplyScalar(speed * 0.7)
        .addScaledVector(t1, Math.cos(angle) * speed)
        .addScaledVector(t2, Math.sin(angle) * speed);

      sp.color.setHex(palette[spawned % palette.length]);
      sp.scale = 0.75 + Math.random() * 0.75;
      spawned++;
    }
  }

  private stepSimulation(dt: number): void {
    this.totalTime += dt;
    this.slotGlowMaterial.uniforms.uTime.value = this.totalTime;

    if (this.uiScreen === 'title') {
      // Gentle showcase rotation of the globe on the title screen
      this.globeGroup.rotation.y += dt * 0.16;
    }

    if (this.uiScreen === 'playing') {
      if (this.config.mode === 'timeattack' && !this.completed) {
        this.elapsedSeconds += dt;
      }

      // Keyboard camera rotation (Arrow keys / WASD, plus Q/E roll in free mode)
      if (this.draggingPieceId === null && this.pressedKeys.size > 0) {
        const yawInput =
          (this.pressedKeys.has('ArrowRight') || this.pressedKeys.has('KeyD') ? 1 : 0) -
          (this.pressedKeys.has('ArrowLeft') || this.pressedKeys.has('KeyA') ? 1 : 0);
        const pitchInput =
          (this.pressedKeys.has('ArrowUp') || this.pressedKeys.has('KeyW') ? 1 : 0) -
          (this.pressedKeys.has('ArrowDown') || this.pressedKeys.has('KeyS') ? 1 : 0);
        const rollInput =
          (this.pressedKeys.has('KeyE') ? 1 : 0) - (this.pressedKeys.has('KeyQ') ? 1 : 0);

        if (yawInput !== 0 || pitchInput !== 0 || (rollInput !== 0 && this.config.rotationMode === 'free')) {
          this.cancelCameraFocus();
          this.upLerpTarget = null;
          this.resetFreeAutoLevel(0.45);
          const keySpeed = 1.65;
          if (this.config.rotationMode === 'free') {
            const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
            const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
            const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
            if (yawInput !== 0) this.applyFreeCameraRotation(camUp, yawInput * keySpeed * dt);
            if (pitchInput !== 0) this.applyFreeCameraRotation(camRight, -pitchInput * keySpeed * dt);
            if (rollInput !== 0) this.applyFreeCameraRotation(camFwd, rollInput * keySpeed * dt);
          } else {
            this.sphericalTmp.setFromVector3(this.camera.position);
            this.sphericalTmp.theta += yawInput * keySpeed * dt;
            this.sphericalTmp.phi = Math.max(
              0.08,
              Math.min(Math.PI - 0.08, this.sphericalTmp.phi - pitchInput * keySpeed * dt),
            );
            this.camera.position.setFromSpherical(this.sphericalTmp);
            this.camera.lookAt(0, 0, 0);
          }
        }
      }

      // Free rotation inertia damping
      if (
        this.config.rotationMode === 'free' &&
        this.draggingPieceId === null &&
        this.freePointers.size === 0 &&
        this.freeAngVel.lengthSq() > 1e-6
      ) {
        const speed = this.freeAngVel.length();
        const axis = this.freeAngVel.clone().divideScalar(speed);
        this.applyFreeCameraRotation(axis, speed * dt);
        this.freeAngVel.multiplyScalar(Math.exp(-dt * 8.5));
        if (this.freeAngVel.lengthSq() < 1e-5) {
          this.freeAngVel.set(0, 0, 0);
        }
      }

      // Smooth "北を上へ" horizon leveling in Free Rotation mode
      if (this.upLerpTarget && this.config.rotationMode === 'free') {
        this.resetFreeAutoLevel();
        const viewDir = this.camera.position.clone().normalize();
        const target = this.upLerpTarget
          .clone()
          .addScaledVector(viewDir, -this.upLerpTarget.dot(viewDir));
        if (target.lengthSq() < 1e-5) {
          this.upLerpTarget = null;
        } else {
          target.normalize();
          const ang = this.camera.up.angleTo(target);
          if (ang < 0.01) {
            this.camera.up.copy(target);
            this.camera.lookAt(0, 0, 0);
            this.upLerpTarget = null;
          } else {
            const stepT = 1 - Math.exp(-dt * 9.0);
            const cross = new THREE.Vector3().crossVectors(this.camera.up, target);
            const sign = cross.dot(viewDir) >= 0 ? 1 : -1;
            this.camera.up.applyAxisAngle(viewDir, sign * ang * stepT);
            this.camera.up.addScaledVector(viewDir, -this.camera.up.dot(viewDir)).normalize();
            this.camera.lookAt(0, 0, 0);
          }
        }
      } else if (this.config.rotationMode === 'free') {
        // Gentle automatic roll back toward North-Up around the view axis when idle,
        // keeping the current viewed point on the globe completely fixed.
        // Uses a C1 cosine S-curve ease-in-out velocity profile with top speed = π / 15 rad/s.
        if (this.freePointers.size > 0 || this.draggingPieceId !== null) {
          this.resetFreeAutoLevel(0.35);
        } else if (this.cameraFocusActive) {
          this.resetFreeAutoLevel(0.35);
        } else if (this.freeAutoLevelDelay > 0) {
          this.freeAutoLevelDelay = Math.max(0, this.freeAutoLevelDelay - dt);
        } else if (this.freeAngVel.lengthSq() >= 0.002) {
          this.resetFreeAutoLevel();
        } else {
          const viewDir = this.camera.position.clone().normalize();
          const northProj = UP_VEC.clone().addScaledVector(viewDir, -UP_VEC.dot(viewDir));
          const northProjLen = northProj.length();
          // Smoothly taper off near exact North/South poles so polar views never spin abruptly
          const poleT = Math.max(0, Math.min(1, (northProjLen - 0.06) / 0.22));
          const poleFade = poleT * poleT * (3 - 2 * poleT);

          if (poleFade <= 0.001) {
            this.resetFreeAutoLevel();
          } else {
            northProj.divideScalar(northProjLen);

            // If view direction shifted externally while active, restart cleanly
            if (this.freeAutoLevelActive && viewDir.dot(this.freeAutoLevelViewDir) < 0.99999) {
              this.resetFreeAutoLevel();
            }

            if (!this.freeAutoLevelActive) {
              const ang = this.camera.up.angleTo(northProj);
              if (ang > 0.002) {
                const topSpeed = FREE_AUTO_LEVEL_TOP_SPEED * poleFade;
                const rampDist = topSpeed * FREE_AUTO_LEVEL_RAMP_SEC;
                let rampDur: number;
                let cruiseDur: number;
                let peakSpeed: number;

                if (ang >= rampDist) {
                  rampDur = FREE_AUTO_LEVEL_RAMP_SEC;
                  cruiseDur = ang / topSpeed - rampDur;
                  peakSpeed = topSpeed;
                } else {
                  // Short tilt: smooth cosine bell curve with matched gentle acceleration
                  rampDur = Math.sqrt((ang * FREE_AUTO_LEVEL_RAMP_SEC) / topSpeed);
                  cruiseDur = 0;
                  peakSpeed = rampDur > 1e-6 ? ang / rampDur : topSpeed;
                }

                const cross = new THREE.Vector3().crossVectors(this.camera.up, northProj);
                this.freeAutoLevelSign = cross.dot(viewDir) >= 0 ? 1 : -1;
                this.freeAutoLevelStartUp
                  .copy(this.camera.up)
                  .addScaledVector(viewDir, -this.camera.up.dot(viewDir))
                  .normalize();
                this.freeAutoLevelViewDir.copy(viewDir);
                this.freeAutoLevelTotalAngle = ang;
                this.freeAutoLevelPeakSpeed = peakSpeed;
                this.freeAutoLevelRampDur = rampDur;
                this.freeAutoLevelCruiseDur = cruiseDur;
                this.freeAutoLevelElapsed = 0;
                this.freeAutoLevelActive = true;
              }
            }

            if (this.freeAutoLevelActive) {
              this.freeAutoLevelElapsed += dt;
              const totalDur = 2 * this.freeAutoLevelRampDur + this.freeAutoLevelCruiseDur;
              if (this.freeAutoLevelElapsed >= totalDur) {
                this.camera.up.copy(northProj);
                this.camera.up.addScaledVector(viewDir, -this.camera.up.dot(viewDir)).normalize();
                this.camera.lookAt(0, 0, 0);
                this.resetFreeAutoLevel();
              } else {
                const traversed = this.evalCosineTrapezoidAngle(
                  this.freeAutoLevelElapsed,
                  this.freeAutoLevelPeakSpeed,
                  this.freeAutoLevelRampDur,
                  this.freeAutoLevelCruiseDur,
                  this.freeAutoLevelTotalAngle,
                );
                this.camera.up
                  .copy(this.freeAutoLevelStartUp)
                  .applyAxisAngle(viewDir, this.freeAutoLevelSign * traversed);
                this.camera.up.addScaledVector(viewDir, -this.camera.up.dot(viewDir)).normalize();
                this.camera.lookAt(0, 0, 0);
              }
            }
          }
        }
      }

      // Smoothly ease touch drag offset from 0 -> TOUCH_DRAG_OFFSET_Y on pickup
      if (
        this.draggingPieceId !== null &&
        this.dragIsTouch &&
        this.dragElapsed < TOUCH_OFFSET_RAMP_SEC
      ) {
        this.dragElapsed = Math.min(TOUCH_OFFSET_RAMP_SEC, this.dragElapsed + dt);
        const t = this.dragElapsed / TOUCH_OFFSET_RAMP_SEC;
        const eased = 1 - Math.pow(1 - t, 3);
        this.dragOffsetY = TOUCH_DRAG_OFFSET_Y * eased;
        this.updateDragAtClientPos(this.dragClientX, this.dragClientY);
      }

      if (this.hintPulseTimer > 0) {
        this.hintPulseTimer = Math.max(0, this.hintPulseTimer - dt);
        if (this.draggingPieceId === null) {
          this.slotGlowMaterial.uniforms.uIntensity.value =
            this.hintPulseTimer > 0 ? Math.min(1, this.hintPulseTimer) * 0.85 : 0;
          if (this.hintPulseTimer === 0) {
            this.detachSlotGlow();
          }
        }
      }

      // Smooth camera focus toward hinted region or newly completed landmark (great-circle rotation
      // with bounded angular velocity & acceleration and smooth ease-in/ease-out endpoints)
      if (this.cameraFocusActive) {
        this.cameraFocusElapsed += dt;
        const currentDist = this.camera.position.length();
        const totalDur = 2 * this.cameraFocusRampDur + this.cameraFocusCruiseDur;

        if (this.cameraFocusElapsed >= totalDur) {
          const finalDir = this.cameraFocusTargetDir;
          this.camera.position.copy(finalDir).multiplyScalar(currentDist);
          if (this.config.rotationMode === 'free') {
            this.camera.up
              .copy(this.cameraFocusStartUp)
              .applyAxisAngle(this.cameraFocusAxis, this.cameraFocusTotalAngle);
            this.camera.up.addScaledVector(finalDir, -this.camera.up.dot(finalDir)).normalize();
          }
          this.camera.lookAt(0, 0, 0);
          this.cancelCameraFocus();
        } else {
          const traversed = this.evalCosineTrapezoidAngle(
            this.cameraFocusElapsed,
            this.cameraFocusPeakSpeed,
            this.cameraFocusRampDur,
            this.cameraFocusCruiseDur,
            this.cameraFocusTotalAngle,
          );
          const dir = this.cameraFocusStartDir
            .clone()
            .applyAxisAngle(this.cameraFocusAxis, traversed)
            .normalize();
          this.camera.position.copy(dir).multiplyScalar(currentDist);
          if (this.config.rotationMode === 'free') {
            this.camera.up
              .copy(this.cameraFocusStartUp)
              .applyAxisAngle(this.cameraFocusAxis, traversed);
            this.camera.up.addScaledVector(dir, -this.camera.up.dot(dir)).normalize();
          }
          this.camera.lookAt(0, 0, 0);
        }
      }
    }

    // Gentle bobbing & facet-glint rotation for all active floating red landmark arrows
    for (const marker of this.activeLandmarkMarkers) {
      marker.age += dt;
      marker.arrowGroup.position.y =
        LANDMARK_ARROW_HOVER_BASE + Math.sin(marker.age * 4.2) * LANDMARK_ARROW_BOB_AMP;
      marker.arrowGroup.rotation.y = marker.age * 1.4;
    }

    // Update snapping piece animations
    for (const p of this.pieces) {
      if (p.snapping) {
        p.snapProgress = Math.min(1, p.snapProgress + dt * 5.0);
        // Ease-out back-like curve
        const t = 1 - Math.pow(1 - p.snapProgress, 3);
        p.mesh.quaternion.slerpQuaternions(p.snapStartQuat, IDENTITY_QUAT, t);
        p.mesh.position.lerpVectors(p.snapStartPos, ZERO_VEC, t);
        if (p.snapProgress >= 1) {
          p.snapping = false;
          p.mesh.quaternion.copy(IDENTITY_QUAT);
          p.mesh.position.copy(ZERO_VEC);
        }
      }
    }

    // Update sparkle burst particles
    let anySparkleUpdated = false;
    for (let i = 0; i < this.sparklePool.length; i++) {
      const sp = this.sparklePool[i];
      if (!sp.active) continue;
      anySparkleUpdated = true;
      sp.age += dt;
      if (sp.age >= sp.maxAge) {
        sp.active = false;
        this.dummyObj.scale.set(0, 0, 0);
        this.dummyObj.updateMatrix();
        this.sparkleMesh.setMatrixAt(i, this.dummyObj.matrix);
        continue;
      }
      sp.pos.addScaledVector(sp.vel, dt);
      sp.vel.multiplyScalar(Math.pow(0.18, dt));
      const life = 1 - sp.age / sp.maxAge;
      const sc = sp.scale * Math.sin(life * Math.PI);
      this.dummyObj.position.copy(sp.pos);
      this.dummyObj.rotation.set(sp.age * 5, sp.age * 4, 0);
      this.dummyObj.scale.set(sc, sc, sc);
      this.dummyObj.updateMatrix();
      this.sparkleMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.sparkleMesh.setColorAt(i, sp.color);
    }
    if (anySparkleUpdated) {
      this.sparkleMesh.instanceMatrix.needsUpdate = true;
      if (this.sparkleMesh.instanceColor) {
        this.sparkleMesh.instanceColor.needsUpdate = true;
      }
    }

    // Only step OrbitControls when active so it never overrides Free Rotation camera.up
    if (this.controls.enabled) {
      this.controls.update();
    }

    // Keep true-sphere silhouette guideline aligned with camera view and distance
    this.updateGeoidSilhouetteGuide();
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      this.timer.update(now);
      const dt = Math.min(this.timer.getDelta(), 0.05);
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      // Update live window.game.state reference
      this.syncHandleState();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private applyTitleCameraViewOffset(width: number, height: number): void {
    if (this.uiScreen !== 'title') return;
    const titleOverlay = document.getElementById('title-overlay');
    if (!titleOverlay || titleOverlay.classList.contains('hidden')) return;

    const parent = this.canvas.parentElement;
    const stageRect = parent
      ? parent.getBoundingClientRect()
      : { left: 0, top: 0, width, height };
    if (stageRect.width <= 0 || stageRect.height <= 0) return;

    const panel = titleOverlay.querySelector<HTMLElement>('.title-panel');
    if (!panel) return;
    const panelRect = panel.getBoundingClientRect();
    if (panelRect.width <= 0 || panelRect.height <= 0) return;

    const tipStack = document.getElementById('title-tip-stack');
    const tipTicker = document.getElementById('title-tip-ticker');

    const isVisible = (el: HTMLElement | null): DOMRect | null => {
      if (!el) return null;
      if (window.getComputedStyle(el).display === 'none') return null;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? r : null;
    };

    const tipStackRect = isVisible(tipStack);
    const tipTickerRect = isVisible(tipTicker);

    const panelLeft = panelRect.left - stageRect.left;
    const panelRight = panelRect.right - stageRect.left;
    const panelTop = panelRect.top - stageRect.top;
    const panelCenterX = (panelLeft + panelRight) * 0.5;

    let targetCx = width * 0.5;
    let targetCy = height * 0.5;

    const isBottomCenteredPanel =
      Math.abs(panelCenterX - width * 0.5) < width * 0.14 && panelTop > height * 0.18;

    if (isBottomCenteredPanel) {
      // Portrait / narrow stacked layout: center globe in the open area above the bottom menu panel
      const topBound = tipTickerRect ? Math.max(0, tipTickerRect.bottom - stageRect.top) : 0;
      const bottomBound = Math.min(height, panelTop);
      if (bottomBound - topBound > 60) {
        targetCy = (topBound + bottomBound) * 0.5;
      }
    } else if (panelLeft < width * 0.25 && panelRight < width * 0.85) {
      // Side-by-side desktop / landscape layout: center globe between left menu panel and right tips stack (or right edge)
      const leftBound = Math.max(0, panelRight);
      const rightBound = tipStackRect
        ? Math.min(width, tipStackRect.left - stageRect.left)
        : width;
      if (rightBound - leftBound > 40) {
        targetCx = (leftBound + rightBound) * 0.5;
      }
      if (tipTickerRect) {
        const topBound = Math.max(0, tipTickerRect.bottom - stageRect.top);
        if (height - topBound > 60) {
          targetCy = (topBound + height) * 0.5;
        }
      }
    }

    const offsetX = width * 0.5 - targetCx;
    const offsetY = height * 0.5 - targetCy;
    if (Math.abs(offsetX) > 0.5 || Math.abs(offsetY) > 0.5) {
      this.camera.setViewOffset(width, height, offsetX, offsetY, width, height);
    }
  }

  handleResize(): void {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    if (width <= 0 || height <= 0) return;

    this.camera.clearViewOffset();
    this.camera.aspect = width / height;
    this.applyTitleCameraViewOffset(width, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  getPieceInfos(): PieceInfo[] {
    return this.pieceOrder.map((id) => {
      const p = this.pieces[id];
      return {
        id: p.data.id,
        category: p.data.category,
        thumbnailUrl: p.data.thumbnailUrl,
        placed: p.placed,
        latDeg: p.data.latDeg,
        lonDeg: p.data.lonDeg,
      };
    });
  }

  getSnapshot(): GameStateSnapshot {
    const mappedScreen: 'title' | 'playing' | 'gameover' =
      this.uiScreen === 'title' ? 'title' : 'playing';

    return {
      screen: mappedScreen,
      uiScreen: this.uiScreen,
      completed: this.completed,
      score: this.placedCount,
      lives: 1,
      placedCount: this.placedCount,
      totalPieces: this.pieces.length || this.config.pieceCount,
      pieceCount: this.config.pieceCount,
      subdivisionMethod: this.config.subdivisionMethod,
      mode: this.config.mode,
      theme: this.config.theme,
      variation: this.config.variation,
      hintEnabled: this.config.hintEnabled,
      hintGridLines: this.config.hintGridLines,
      hintCoreHighlight: this.config.hintCoreHighlight,
      hintProximityGlow: this.config.hintProximityGlow,
      hintAnswerButton: this.config.hintAnswerButton,
      baseContrast: this.config.baseContrast,
      baseBlur: this.config.baseBlur,
      baseBlurMode: this.config.baseBlurMode,
      baseSaturation: this.config.baseSaturation,
      rotationMode: this.config.rotationMode,
      trayTouchMode: this.config.trayTouchMode,
      landmarkToastMode: this.config.landmarkToastMode,
      landmarkFontSize: this.config.landmarkFontSize,
      showPlacedBorders: this.config.showPlacedBorders,
      referenceLinesVisible: this.referenceLinesGroup.visible,
      elapsedSeconds: this.elapsedSeconds,
      selectedPieceId: this.selectedPieceId,
      bestTimeSeconds: this.getBestTimeFor(this.config.theme, this.config.pieceCount),
      isNewBest: this.isNewBest,
      activeLandmark: this.activeLandmarkMarkers[0]?.landmark.name ?? null,
      activeLandmarks: this.activeLandmarkMarkers.map((m) => m.landmark.name),
      landmarkMarkerVisible: this.activeLandmarkMarkers.length > 0,
      puzzleSeed: this.currentPuzzleSeed,
      previewLinesVisible: Boolean(this.previewLines?.visible),
      hasSavedProgress: this.savedProgress !== null,
      geoidMultipliers: this.getActiveGeoidProfile()
        ? getGeoidMultipliersFromStore(this.getActiveGeoidProfile()!)
        : null,
      language: getLanguage(),
      player: {
        x: Math.round(this.camera.position.x * 100) / 100,
        y: Math.round(this.camera.position.y * 100) / 100,
        z: Math.round(this.camera.position.z * 100) / 100,
      },
    };
  }

  private emitState(): void {
    this.handleResize();
    const snap = this.getSnapshot();
    this.syncHandleState(snap);
    this.emit('stateChange', snap);
  }

  private emitPieces(): void {
    this.emit('piecesChanged', this.getPieceInfos());
  }

  private syncHandleState(snap?: GameStateSnapshot): void {
    if (window.game) {
      window.game.state = snap ?? this.getSnapshot();
    }
  }

  getActiveGeoidProfile(): GeoidProfileKey | null {
    return getGeoidProfile(this.config.theme, this.config.variation);
  }

  getGeoidMultipliers(profile?: GeoidProfileKey): GeoidMultipliers {
    const target = profile ?? this.getActiveGeoidProfile() ?? 'geoid';
    return getGeoidMultipliersFromStore(target);
  }

  setGeoidMultipliers(opts: Partial<GeoidMultipliers>, immediate = true): void {
    const profile = this.getActiveGeoidProfile();
    if (!profile) return;
    setGeoidMultipliersInStore(profile, opts);
    this.applyGeoidMultiplierChange(profile, immediate);
  }

  resetGeoidMultipliers(): void {
    const profile = this.getActiveGeoidProfile();
    if (!profile) return;
    resetGeoidMultipliersInStore(profile);
    this.applyGeoidMultiplierChange(profile, true);
  }

  private cancelPendingGeoidRebuild(): void {
    if (this.geoidRebuildRafId !== null) {
      cancelAnimationFrame(this.geoidRebuildRafId);
      this.geoidRebuildRafId = null;
    }
  }

  private applyGeoidMultiplierChange(profile: GeoidProfileKey, immediate: boolean): void {
    // Immediately deform base globe core, atmosphere halo, reference lines, drag sphere & silhouette guide
    this.applyGlobeDeformation(profile, true);

    if (this.uiScreen === 'title' && this.earthTextures) {
      const rebuildTitlePreview = () => {
        this.geoidRebuildRafId = null;
        if (this.disposed || this.uiScreen !== 'title') return;
        if (this.getActiveGeoidProfile() !== profile) return;
        this.buildPuzzle(
          this.config.pieceCount,
          true,
          undefined,
          this.currentPuzzleSeed ?? undefined,
        );
      };

      this.cancelPendingGeoidRebuild();
      if (immediate) {
        rebuildTitlePreview();
      } else {
        this.geoidRebuildRafId = requestAnimationFrame(rebuildTitlePreview);
      }
    }
    this.syncHandleState();
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.getSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(Math.min(stepDt, 0.05));
        }
        this.renderer.render(this.scene, this.camera);
        this.syncHandleState();
      },
      pause: () => this.pause(),
      resume: () => this.resume(),
      startGame: (cfg) => this.startGame(cfg),
      resumeSavedGame: () => this.resumeSavedGame(),
      setConfig: (cfg) => this.setConfig(cfg),
      setBaseContrast: (contrast) => this.setBaseContrast(contrast, true),
      setBaseBlur: (blur) => this.setBaseBlur(blur, true),
      setBaseBlurMode: (mode) => this.setBaseBlurMode(mode, true),
      setBaseSaturation: (saturation) => this.setBaseSaturation(saturation, true),
      setRotationMode: (mode) => this.setRotationMode(mode),
      setTrayTouchMode: (mode) => this.setTrayTouchMode(mode),
      setLandmarkToastMode: (mode) => this.setLandmarkToastMode(mode),
      setLandmarkFontSize: (size) => this.setLandmarkFontSize(size),
      setShowPlacedBorders: (show) => this.setShowPlacedBorders(show),
      setGeoidMultipliers: (opts) => this.setGeoidMultipliers(opts, true),
      resetGeoidMultipliers: () => this.resetGeoidMultipliers(),
      setLanguage: (lang) => {
        setLanguage(lang);
        this.syncHandleState();
      },
      levelNorth: () => this.levelNorth(),
      snapPiece: (id) => this.snapPiece(id),
      completeAllForTest: () => this.completeAllForTest(),
    };
  }

  dispose(): void {
    this.disposed = true;
    this.cancelPendingGeoidRebuild();
    if (this.unsubscribeAutoSave) {
      this.unsubscribeAutoSave();
      this.unsubscribeAutoSave = null;
    }
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    window.removeEventListener('resize', this.onResizeBound);
    this.controls.removeEventListener('start', this.onControlsStartBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    window.removeEventListener('touchmove', this.onTouchMoveBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDownBound);
    this.canvas.removeEventListener('wheel', this.onCanvasWheelBound);
    this.canvas.removeEventListener('contextmenu', this.onCanvasContextMenuBound);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);

    this.clearPuzzleMeshes();
    this.gridLineMaterial.dispose();
    this.previewLineMaterial.dispose();
    this.placedBorderMaterial.dispose();
    this.referenceLinesGroup.traverse((obj) => {
      if (obj instanceof THREE.Line) {
        obj.geometry.dispose();
      }
    });
    this.refEquatorMat.dispose();
    this.refMeridian0Mat.dispose();
    this.refMeridian180Mat.dispose();
    this.refMeridian90Mat.dispose();
    this.refEclipticMat.dispose();
    this.geoidSilhouetteMesh.geometry.dispose();
    this.geoidSilhouetteMaterial.dispose();

    this.clearLandmarkMarkers();
    this.landmarkArrowGeo.dispose();
    for (const mat of this.landmarkArrowMaterials) {
      mat.dispose();
    }
    for (const tex of this.textureCache.values()) {
      tex.albedoTexture.dispose();
      tex.coreLowTexture.dispose();
      tex.coreHighTexture.dispose();
    }
    this.textureCache.clear();
    for (const cubes of this.cubemapCache.values()) {
      cubes.albedoTarget.dispose();
      cubes.coreLowTarget.dispose();
      cubes.coreHighTarget.dispose();
    }
    this.cubemapCache.clear();
    this.cubemapBaker.dispose();
    this.earthTextures = null;
    this.controls.dispose();
    this.sound.dispose();
    this.renderer.dispose();
  }
}
