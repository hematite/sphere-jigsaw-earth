import type { DragVisualState, SphericalJigsawGame, ToastPayload } from './game';
import { GLOBE_VARIATIONS } from './earthMap';
import { isBgmTrackId, type BgmSelection } from './audio';
import {
  BGM_TRACK_LABELS,
  MENU_FEATURE_TIPS_BY_LANG,
  SUBDIVISION_TEXTS,
  applyDocumentLanguage,
  getCustomSubdivisionConstraintText,
  getLanguage,
  getLocalizedBadgeLabels,
  getLocalizedFilterLabels,
  getLocalizedSubdivisionDualFigure,
  getLocalizedSubdivisionDualInfo,
  getLocalizedThemeText,
  getLocalizedVariationText,
  getPerFaceSplitLabel,
  onLanguageChange,
  setLanguage,
  t,
  toggleLanguage,
  type Language,
  type MenuFeatureTip,
} from './i18n';
import { getLandmarkDatasetIdForThemeVariation, type GlobeLandmark } from './landmarks';
import { getLocalizedLandmark } from './landmarksEn';
import { getLandmarkLink } from './landmarkLinks';
import { LandmarkViewerController } from './landmarkViewer';
import {
  APP_VERSION,
  SUBDIVISION_METHODS,
  getAllSubdivisionPieceOptions,
  getCustomSubdivisionSpec,
  getMultiplierForPieceCount,
  getPieceCountForMultiplier,
  type BaseBlurMode,
  type GameMode,
  type GameStateSnapshot,
  type GlobeTheme,
  type GlobeVariation,
  type HintFeatureKey,
  type LandmarkFontSize,
  type LandmarkToastMode,
  type PieceCount,
  type PieceInfo,
  type SubdivisionMethod,
  type TrayFilter,
  type TrayTouchMode,
} from './types';

type SubdivisionSelectionMode = 'any' | SubdivisionMethod;

const MENU_TIP_INTERVAL_MS = 30_000;
const OTHER_SUBDIVISION_METHODS: readonly SubdivisionMethod[] = [
  'octahedron',
  'cube',
  'triacontahedron',
  'icosahedron',
  'fullerene',
];

function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export class GameUI {
  private game: SphericalJigsawGame;
  private allPieces: PieceInfo[] = [];
  private activeFilter: TrayFilter = 'all';
  private activeTheme: GlobeTheme = 'earth';
  private activeVariation: GlobeVariation = 'standard';
  private subdivisionSelectionMode: SubdivisionSelectionMode = 'any';
  private activeSubdivision: SubdivisionSelectionMode | null = null;
  private renderedVariationTheme: GlobeTheme | null = null;
  private renderedSubdivisionDropdownLang: Language | null = null;
  private lastDropdownPieceCount = new Map<SubdivisionSelectionMode, PieceCount>();
  private trayZoomed = false;
  private wasCompleted = false;
  private toastTimeout: number | null = null;
  private timerInterval: number | null = null;
  private titleTipsActive = false;
  private titleTipBag: number[] = [];
  private lastTitleTipIndex = -1;
  private titleTipInterval: number | null = null;
  private titleTipInitialTimeout: number | null = null;

  private currentLang: Language = getLanguage();
  private unsubscribeLang: (() => void) | null = null;
  private activeInfoGetText: (() => string | null) | null = null;
  private currentTickerTipIndex = 0;

  // DOM elements
  private appEl: HTMLElement;
  private titleOverlay: HTMLElement;
  private hudOverlay: HTMLElement;
  private pieceTrayEl: HTMLElement;
  private pauseOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private resumeSavedBtn: HTMLButtonElement;
  private resumeSavedTitleEl: HTMLElement;
  private resumeSavedMetaEl: HTMLElement;
  private bestTimePreview: HTMLElement;
  private variationLabelEl: HTMLElement;
  private variationCardsEl: HTMLElement;
  private geoidTestPanelEl: HTMLElement | null;
  private geoidTestResetBtn: HTMLButtonElement | null;
  private geoidOblatenessInput: HTMLInputElement | null;
  private geoidElevationInput: HTMLInputElement | null;
  private geoidUndulationInput: HTMLInputElement | null;
  private geoidOblatenessValEl: HTMLElement | null;
  private geoidElevationValEl: HTMLElement | null;
  private geoidUndulationValEl: HTMLElement | null;
  private otherSubdivisionCardEl: HTMLButtonElement;
  private otherSubdivisionNumEl: HTMLElement;
  private otherSubdivisionSubEl: HTMLElement;
  private otherSubdivisionInfoBadgeEl: HTMLSpanElement | null = null;
  private pieceCountLabelEl: HTMLElement;
  private pieceCardsEl: HTMLElement;
  private timeAttackToggleBtn: HTMLButtonElement;
  private timeAttackToggleLabelEl: HTMLElement;
  private timeAttackToggleStateEl: HTMLElement;
  private hintToggleBtn: HTMLButtonElement;
  private hintToggleLabelEl: HTMLElement;
  private hintToggleStateEl: HTMLElement;
  private langButtons: NodeListOf<HTMLButtonElement>;
  private hudLangBtn: HTMLButtonElement;
  private hudLangCodeEl: HTMLElement | null;

  private hudStatsEl: HTMLElement | null;
  private hudProgressBar: HTMLElement;
  private hudTimerWrap: HTMLElement;
  private hudTimerText: HTMLElement;
  private hudHintBtn: HTMLButtonElement;
  private hudFocusBtn: HTMLButtonElement;
  private hudRotationBtn: HTMLButtonElement;
  private hudLevelNorthBtn: HTMLButtonElement;
  private hudBgmSelect: HTMLSelectElement;
  private hudBgmVolumeWrap: HTMLElement;
  private hudBgmVolumeSlider: HTMLInputElement;
  private hudBgmVolumeValue: HTMLElement;
  private pauseBgmSelect: HTMLSelectElement;
  private pauseBgmVolumeWrap: HTMLElement;
  private pauseBgmVolumeSlider: HTMLInputElement;
  private pauseBgmVolumeValue: HTMLElement;
  private pauseSeBtn: HTMLButtonElement;
  private pauseFocusBtn: HTMLButtonElement;
  private pauseHintButtons: NodeListOf<HTMLButtonElement>;
  private pauseHintDetailsWrap: HTMLElement;
  private pauseHintFeatureButtons: NodeListOf<HTMLButtonElement>;
  private pausePlacedBordersButtons: NodeListOf<HTMLButtonElement>;
  private pauseLandmarkModeButtons: NodeListOf<HTMLButtonElement>;
  private pauseLandmarkFontWrap: HTMLElement;
  private pauseLandmarkFontButtons: NodeListOf<HTMLButtonElement>;
  private pauseLevelNorthBtn: HTMLButtonElement;
  private pauseContrastSlider: HTMLInputElement;
  private pauseContrastValue: HTMLElement;
  private pauseBlurSlider: HTMLInputElement;
  private pauseBlurValue: HTMLElement;
  private pauseBlurModeSelect: HTMLSelectElement;
  private pauseSaturationSlider: HTMLInputElement;
  private pauseSaturationValue: HTMLElement;
  private pauseRotationButtons: NodeListOf<HTMLButtonElement>;
  private pauseRotationDesc: HTMLElement;
  private pauseTrayTouchButtons: NodeListOf<HTMLButtonElement>;
  private pauseTrayTouchDesc: HTMLElement;
  private trayTouchMode: TrayTouchMode = 'two_finger_scroll';
  private trayTwoFingerActive = false;
  private trayTwoFingerLastY = 0;
  private trayActiveTouchPointers = new Set<number>();
  private hudSeBtn: HTMLButtonElement;
  private hudMenuBtn: HTMLButtonElement;
  private hudMenuLabelEl: HTMLElement;
  private globeAdjustWrap: HTMLElement;
  private globeSlidersPanel: HTMLElement;
  private hudAdjustBtn: HTMLButtonElement;
  private adjustPanelOpen = false;
  private hudContrastSlider: HTMLInputElement;
  private hudContrastValue: HTMLElement;
  private hudBlurSlider: HTMLInputElement;
  private hudBlurValue: HTMLElement;
  private hudBlurModeSelect: HTMLSelectElement;
  private hudSaturationSlider: HTMLInputElement;
  private hudSaturationValue: HTMLElement;
  private hudControlHint: HTMLElement;
  private toastStackEl: HTMLElement;
  private toastEl: HTMLElement;
  private toastTitleEl: HTMLElement;
  private toastBodyEl: HTMLElement;
  private landmarkToastWrapEl: HTMLElement;
  private landmarkCloseAllBtnEl: HTMLButtonElement;
  private landmarkToastListEl: HTMLElement;
  private activeLandmarkToasts: Array<{
    landmark: GlobeLandmark;
    el: HTMLElement;
    titleEl: HTMLElement;
    linkEl: HTMLAnchorElement;
    linkTextEl: HTMLElement;
    linkBadgeEl: HTMLElement;
    bodyEl: HTMLElement;
  }> = [];

  private trayGrid: HTMLElement;
  private trayProgressEl: HTMLElement;
  private trayCountEl: HTMLElement;
  private trayZoomBtn: HTMLButtonElement;
  private filterButtons: NodeListOf<HTMLButtonElement>;

  private dragGhostEl: HTMLElement;
  private dragGhostImg: HTMLImageElement;
  private infoTooltipEl: HTMLElement;
  private infoTooltipFigEl: HTMLElement;
  private infoTooltipImgWrapEl: HTMLElement;
  private infoTooltipImgEl: HTMLImageElement;
  private infoTooltipCaptionEl: HTMLElement;
  private infoTooltipTextEl: HTMLElement;
  private activeInfoAnchor: HTMLElement | null = null;
  private activeInfoSubdivision: SubdivisionMethod | null = null;
  private infoTooltipPinned = false;
  private pieceDropdownMenuEl: HTMLElement;
  private pieceDropdownOpen = false;
  private pieceDropdownAnchor: HTMLButtonElement | null = null;
  private currentDropdownValue: PieceCount | null = null;
  private variationDropdownMenuEl: HTMLElement;
  private variationDropdownOpen = false;
  private variationDropdownAnchor: HTMLButtonElement | null = null;
  private subdivisionDropdownMenuEl: HTMLElement;
  private subdivisionDropdownOpen = false;
  private subdivisionDropdownAnchor: HTMLButtonElement | null = null;
  private titleTipStackEl: HTMLElement;
  private titleTipTickerEl: HTMLElement;
  private titleTipTickerBadgeEl: HTMLElement;
  private titleTipTickerTextEl: HTMLElement;
  private customSplitOverlayEl: HTMLElement;
  private customSplitMethodBadgeEl: HTMLElement;
  private customSplitBaseLineEl: HTMLElement;
  private customSplitConstraintEl: HTMLElement;
  private customSplitRangeHintEl: HTMLElement;
  private customSplitSliderEl: HTMLInputElement;
  private customSplitNumberEl: HTMLInputElement;
  private customSplitEdgeFormulaEl: HTMLElement;
  private customSplitTotalValEl: HTMLElement;
  private customSplitTotalFormulaEl: HTMLElement;
  private customSplitHeavyNoteEl: HTMLElement;
  private customSplitCancelBtn: HTMLButtonElement;
  private customSplitApplyBtn: HTMLButtonElement;
  private customSplitOpen = false;
  private customSplitMethod: SubdivisionMethod = 'octahedron';
  private customSplitMultiplier = 2;
  private landmarkViewer: LandmarkViewerController;

  constructor(game: SphericalJigsawGame) {
    this.game = game;

    this.appEl = document.getElementById('app')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudOverlay = document.getElementById('hud-overlay')!;
    this.pieceTrayEl = document.getElementById('piece-tray')!;
    this.pauseOverlay = document.getElementById('pause-overlay')!;
    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.resumeSavedBtn = document.getElementById('btn-resume-saved') as HTMLButtonElement;
    this.resumeSavedTitleEl = document.getElementById('resume-saved-title')!;
    this.resumeSavedMetaEl = document.getElementById('resume-saved-meta')!;
    this.bestTimePreview = document.getElementById('title-best-time')!;
    this.variationLabelEl = document.getElementById('variation-label')!;
    this.variationCardsEl = document.getElementById('variation-cards')!;
    this.geoidTestPanelEl = document.getElementById('geoid-test-panel');
    this.geoidTestResetBtn = document.getElementById('geoid-test-reset') as HTMLButtonElement | null;
    this.geoidOblatenessInput = document.getElementById('geoid-oblateness-slider') as HTMLInputElement | null;
    this.geoidElevationInput = document.getElementById('geoid-elevation-slider') as HTMLInputElement | null;
    this.geoidUndulationInput = document.getElementById('geoid-undulation-slider') as HTMLInputElement | null;
    this.geoidOblatenessValEl = document.getElementById('geoid-oblateness-val');
    this.geoidElevationValEl = document.getElementById('geoid-elevation-val');
    this.geoidUndulationValEl = document.getElementById('geoid-undulation-val');
    this.bindGeoidTestControls();
    this.otherSubdivisionCardEl = document.getElementById('btn-other-subdivisions') as HTMLButtonElement;
    this.otherSubdivisionNumEl = document.getElementById('other-subdivisions-num')!;
    this.otherSubdivisionSubEl = document.getElementById('other-subdivisions-sub')!;
    this.pieceCountLabelEl = document.getElementById('piece-count-label')!;
    this.pieceCardsEl = document.getElementById('piece-cards')!;
    this.timeAttackToggleBtn = document.getElementById('btn-toggle-timeattack') as HTMLButtonElement;
    this.timeAttackToggleLabelEl = this.timeAttackToggleBtn.querySelector('.option-toggle-label')!;
    this.timeAttackToggleStateEl = this.timeAttackToggleBtn.querySelector('.option-toggle-state')!;
    this.hintToggleBtn = document.getElementById('btn-toggle-hint') as HTMLButtonElement;
    this.hintToggleLabelEl = this.hintToggleBtn.querySelector('.option-toggle-label')!;
    this.hintToggleStateEl = this.hintToggleBtn.querySelector('.option-toggle-state')!;
    this.langButtons = document.querySelectorAll<HTMLButtonElement>('[data-lang-btn]');
    this.hudLangBtn = document.getElementById('btn-hud-lang') as HTMLButtonElement;
    this.hudLangCodeEl = document.getElementById('hud-lang-code');

    this.hudStatsEl = document.querySelector<HTMLElement>('.hud-stats');
    this.hudProgressBar = document.getElementById('hud-progress-fill')!;
    this.hudTimerWrap = document.getElementById('hud-timer-wrap')!;
    this.hudTimerText = document.getElementById('hud-timer-text')!;
    this.hudHintBtn = document.getElementById('btn-hud-hint') as HTMLButtonElement;
    this.hudFocusBtn = document.getElementById('btn-hud-focus') as HTMLButtonElement;
    this.hudRotationBtn = document.getElementById('btn-hud-rotation') as HTMLButtonElement;
    this.hudLevelNorthBtn = document.getElementById('btn-hud-level-north') as HTMLButtonElement;
    this.hudBgmSelect = document.getElementById('select-hud-bgm') as HTMLSelectElement;
    this.hudBgmVolumeWrap = document.getElementById('hud-bgm-volume-wrap')!;
    this.hudBgmVolumeSlider = document.getElementById('hud-bgm-volume-slider') as HTMLInputElement;
    this.hudBgmVolumeValue = document.getElementById('hud-bgm-volume-value')!;
    this.pauseBgmSelect = document.getElementById('select-pause-bgm') as HTMLSelectElement;
    this.pauseBgmVolumeWrap = document.getElementById('pause-bgm-volume-wrap')!;
    this.pauseBgmVolumeSlider = document.getElementById('pause-bgm-volume-slider') as HTMLInputElement;
    this.pauseBgmVolumeValue = document.getElementById('pause-bgm-volume-value')!;
    this.pauseSeBtn = document.getElementById('btn-pause-se') as HTMLButtonElement;
    this.pauseFocusBtn = document.getElementById('btn-pause-focus') as HTMLButtonElement;
    this.pauseHintButtons = document.querySelectorAll<HTMLButtonElement>('[data-pause-hint]');
    this.pauseHintDetailsWrap = document.getElementById('pause-hint-details-wrap')!;
    this.pauseHintFeatureButtons = document.querySelectorAll<HTMLButtonElement>(
      '[data-hint-feature]',
    );
    this.pausePlacedBordersButtons = document.querySelectorAll<HTMLButtonElement>(
      '[data-pause-placed-borders]',
    );
    this.pauseLandmarkModeButtons = document.querySelectorAll<HTMLButtonElement>(
      '[data-landmark-mode]',
    );
    this.pauseLandmarkFontWrap = document.getElementById('pause-landmark-font-wrap')!;
    this.pauseLandmarkFontButtons = document.querySelectorAll<HTMLButtonElement>(
      '[data-landmark-font]',
    );
    this.pauseLevelNorthBtn = document.getElementById('btn-pause-level-north') as HTMLButtonElement;
    this.pauseContrastSlider = document.getElementById('pause-contrast-slider') as HTMLInputElement;
    this.pauseContrastValue = document.getElementById('pause-contrast-value')!;
    this.pauseBlurSlider = document.getElementById('pause-blur-slider') as HTMLInputElement;
    this.pauseBlurValue = document.getElementById('pause-blur-value')!;
    this.pauseBlurModeSelect = document.getElementById('select-pause-blur-mode') as HTMLSelectElement;
    this.pauseSaturationSlider = document.getElementById('pause-saturation-slider') as HTMLInputElement;
    this.pauseSaturationValue = document.getElementById('pause-saturation-value')!;
    this.pauseRotationButtons = document.querySelectorAll<HTMLButtonElement>('[data-rotation-mode]');
    this.pauseRotationDesc = document.getElementById('pause-rotation-desc')!;
    this.pauseTrayTouchButtons = document.querySelectorAll<HTMLButtonElement>(
      '[data-tray-touch-mode]',
    );
    this.pauseTrayTouchDesc = document.getElementById('pause-tray-touch-desc')!;
    this.hudSeBtn = document.getElementById('btn-hud-se') as HTMLButtonElement;
    this.hudMenuBtn = document.getElementById('btn-hud-menu') as HTMLButtonElement;
    this.hudMenuLabelEl = document.getElementById('hud-menu-label')!;
    this.globeAdjustWrap = document.getElementById('globe-adjust-wrap')!;
    this.globeSlidersPanel = document.getElementById('globe-sliders-panel')!;
    this.hudAdjustBtn = document.getElementById('btn-hud-adjust') as HTMLButtonElement;
    this.hudContrastSlider = document.getElementById('hud-contrast-slider') as HTMLInputElement;
    this.hudContrastValue = document.getElementById('hud-contrast-value')!;
    this.hudBlurSlider = document.getElementById('hud-blur-slider') as HTMLInputElement;
    this.hudBlurValue = document.getElementById('hud-blur-value')!;
    this.hudBlurModeSelect = document.getElementById('select-hud-blur-mode') as HTMLSelectElement;
    this.hudSaturationSlider = document.getElementById('hud-saturation-slider') as HTMLInputElement;
    this.hudSaturationValue = document.getElementById('hud-saturation-value')!;
    this.hudControlHint = document.getElementById('hud-control-hint')!;
    this.toastStackEl = document.getElementById('hud-toast-stack')!;
    this.toastEl = document.getElementById('hud-toast')!;
    this.toastTitleEl = document.getElementById('hud-toast-title')!;
    this.toastBodyEl = document.getElementById('hud-toast-body')!;
    this.landmarkToastWrapEl = document.getElementById('hud-landmark-toast-wrap')!;
    this.landmarkCloseAllBtnEl = document.getElementById('btn-hud-landmark-close-all') as HTMLButtonElement;
    this.landmarkToastListEl = document.getElementById('hud-landmark-toasts')!;

    this.trayGrid = document.getElementById('tray-grid')!;
    this.trayProgressEl = document.getElementById('tray-progress')!;
    this.trayCountEl = document.getElementById('tray-remaining')!;
    this.trayZoomBtn = document.getElementById('btn-tray-zoom') as HTMLButtonElement;
    this.filterButtons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');

    this.dragGhostEl = document.getElementById('drag-ghost')!;
    this.dragGhostImg = document.getElementById('drag-ghost-img') as HTMLImageElement;
    this.infoTooltipEl = document.getElementById('subdiv-info-tooltip')!;
    this.infoTooltipFigEl = document.getElementById('subdiv-info-tooltip-fig')!;
    this.infoTooltipImgWrapEl = document.getElementById('subdiv-info-tooltip-img-wrap')!;
    this.infoTooltipImgEl = document.getElementById('subdiv-info-tooltip-img') as HTMLImageElement;
    this.infoTooltipCaptionEl = document.getElementById('subdiv-info-tooltip-caption')!;
    this.infoTooltipTextEl = document.getElementById('subdiv-info-tooltip-text')!;
    this.infoTooltipImgEl.addEventListener('error', () => {
      // Graceful fallback if figure fails to load: hide image box while preserving caption & description
      this.infoTooltipImgWrapEl.classList.add('hidden');
      if (this.activeInfoAnchor && this.infoTooltipEl.classList.contains('visible')) {
        this.positionInfoTooltip(this.activeInfoAnchor);
      }
    });
    this.infoTooltipImgEl.addEventListener('load', () => {
      this.infoTooltipImgWrapEl.classList.remove('hidden');
      if (this.activeInfoAnchor && this.infoTooltipEl.classList.contains('visible')) {
        this.positionInfoTooltip(this.activeInfoAnchor);
      }
    });
    this.pieceDropdownMenuEl = document.getElementById('piece-dropdown-menu')!;
    this.variationDropdownMenuEl = document.getElementById('variation-dropdown-menu')!;
    this.subdivisionDropdownMenuEl = document.getElementById('subdivision-dropdown-menu')!;
    this.titleTipStackEl = document.getElementById('title-tip-stack')!;
    this.titleTipTickerEl = document.getElementById('title-tip-ticker')!;
    this.titleTipTickerBadgeEl = document.getElementById('title-tip-ticker-badge')!;
    this.titleTipTickerTextEl = document.getElementById('title-tip-ticker-text')!;
    this.customSplitOverlayEl = document.getElementById('custom-split-overlay')!;
    this.customSplitMethodBadgeEl = document.getElementById('custom-split-method-badge')!;
    this.customSplitBaseLineEl = document.getElementById('custom-split-base-line')!;
    this.customSplitConstraintEl = document.getElementById('custom-split-constraint')!;
    this.customSplitRangeHintEl = document.getElementById('custom-split-range-hint')!;
    this.customSplitSliderEl = document.getElementById('custom-split-slider') as HTMLInputElement;
    this.customSplitNumberEl = document.getElementById('custom-split-number') as HTMLInputElement;
    this.customSplitEdgeFormulaEl = document.getElementById('custom-split-edge-formula')!;
    this.customSplitTotalValEl = document.getElementById('custom-split-total-val')!;
    this.customSplitTotalFormulaEl = document.getElementById('custom-split-total-formula')!;
    this.customSplitHeavyNoteEl = document.getElementById('custom-split-heavy-note')!;
    this.customSplitCancelBtn = document.getElementById('btn-custom-split-cancel') as HTMLButtonElement;
    this.customSplitApplyBtn = document.getElementById('btn-custom-split-apply') as HTMLButtonElement;
    this.landmarkViewer = new LandmarkViewerController(this.currentLang, () => {
      const snap = this.game.getSnapshot();
      return getLandmarkDatasetIdForThemeVariation(snap.theme, snap.variation);
    });

    this.bindControls();
    this.applyLanguage(this.currentLang);
    this.bindGameEvents();

    this.unsubscribeLang = onLanguageChange((lang) => {
      this.applyLanguage(lang);
    });

    // Refresh timer display smoothly at 10Hz during active Time Attack
    this.timerInterval = window.setInterval(() => {
      const snap = this.game.getSnapshot();
      if (snap.uiScreen === 'playing' && snap.mode === 'timeattack' && !snap.completed) {
        this.hudTimerText.textContent = formatTime(snap.elapsedSeconds);
      }
    }, 100);
  }

  private bindGeoidTestControls(): void {
    const onSliderChange = () => {
      const oblateness = Number(this.geoidOblatenessInput?.value ?? 40);
      const elevation = Number(this.geoidElevationInput?.value ?? 80);
      const undulation = Number(this.geoidUndulationInput?.value ?? 4000);
      this.game.setGeoidMultipliers({ oblateness, elevation, undulation }, false);
      this.syncGeoidTestUI();
    };
    this.geoidOblatenessInput?.addEventListener('input', onSliderChange);
    this.geoidElevationInput?.addEventListener('input', onSliderChange);
    this.geoidUndulationInput?.addEventListener('input', onSliderChange);
    this.geoidTestResetBtn?.addEventListener('click', () => {
      this.game.resetGeoidMultipliers();
      this.syncGeoidTestUI();
    });
    this.syncGeoidTestUI();
  }

  private syncGeoidTestUI(): void {
    const { oblateness, elevation, undulation } = this.game.getGeoidMultipliers();
    if (this.geoidOblatenessInput) this.geoidOblatenessInput.value = String(oblateness);
    if (this.geoidElevationInput) this.geoidElevationInput.value = String(elevation);
    if (this.geoidUndulationInput) this.geoidUndulationInput.value = String(undulation);
    if (this.geoidOblatenessValEl) this.geoidOblatenessValEl.textContent = `${oblateness}x`;
    if (this.geoidElevationValEl) this.geoidElevationValEl.textContent = `${elevation}x`;
    if (this.geoidUndulationValEl) {
      this.geoidUndulationValEl.textContent = `${undulation.toLocaleString('en-US')}x`;
    }
  }

  private applyLanguage(lang: Language): void {
    this.currentLang = lang;
    applyDocumentLanguage(lang);
    this.landmarkViewer.setLanguage(lang);
    const s = t(lang);

    // Language toggle buttons (title & pause modal)
    this.langButtons.forEach((btn) => {
      const isActive = btn.dataset.langBtn === lang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    // HUD compact flag toggle (2-line centered: flag + language code)
    this.hudLangBtn.title = s.langToggleTitle;
    this.hudLangBtn.setAttribute('aria-label', s.langToggleAria);
    this.hudLangBtn.querySelectorAll<HTMLElement>('[data-lang-flag]').forEach((el) => {
      el.classList.toggle('active', el.dataset.langFlag === lang);
    });
    if (this.hudLangCodeEl) {
      this.hudLangCodeEl.textContent = lang.toUpperCase();
    }

    // Title screen static texts
    const setText = (id: string, text: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setText('title-heading', s.gameTitle);

    const geoidLabels =
      lang === 'en'
        ? {
            title: 'Geoid Scale',
            reset: 'Reset',
            oblateness: 'Oblateness',
            oblatenessFull: 'Oblateness Multiplier',
            elevation: 'Elevation',
            elevationFull: 'Land Elevation Multiplier',
            undulation: 'Gravity',
            undulationFull: 'Gravity Anomaly Multiplier',
          }
        : lang === 'fr'
          ? {
              title: 'Échelle du géoïde',
              reset: 'Réinit.',
              oblateness: 'Aplatiss.',
              oblatenessFull: 'Facteur d’aplatissement',
              elevation: 'Relief',
              elevationFull: 'Facteur de relief terrestre',
              undulation: 'Gravité',
              undulationFull: 'Facteur d’anomalie gravitationnelle',
            }
          : {
              title: 'ジオイド倍率',
              reset: 'リセット',
              oblateness: '扁平率',
              oblatenessFull: '扁平率倍率',
              elevation: '陸上標高',
              elevationFull: '陸上標高倍率',
              undulation: '重力異常',
              undulationFull: '重力異常倍率',
            };
    setText('geoid-test-title', geoidLabels.title);
    setText('geoid-test-reset', geoidLabels.reset);
    setText('geoid-oblateness-label', geoidLabels.oblateness);
    setText('geoid-elevation-label', geoidLabels.elevation);
    setText('geoid-undulation-label', geoidLabels.undulation);
    document.getElementById('geoid-oblateness-label')?.setAttribute('title', geoidLabels.oblatenessFull);
    document.getElementById('geoid-elevation-label')?.setAttribute('title', geoidLabels.elevationFull);
    document.getElementById('geoid-undulation-label')?.setAttribute('title', geoidLabels.undulationFull);
    this.geoidTestPanelEl?.setAttribute('aria-label', geoidLabels.title);
    this.geoidOblatenessInput?.setAttribute('aria-label', geoidLabels.oblatenessFull);
    this.geoidElevationInput?.setAttribute('aria-label', geoidLabels.elevationFull);
    this.geoidUndulationInput?.setAttribute('aria-label', geoidLabels.undulationFull);
    setText('title-subtitle', s.gameSubtitle);
    const titleVersionEl = document.getElementById('title-version');
    if (titleVersionEl) {
      titleVersionEl.textContent = APP_VERSION.startsWith('Build')
        ? APP_VERSION
        : `Build: ${APP_VERSION}`;
      titleVersionEl.setAttribute('aria-label', s.titleVersionAria(APP_VERSION));
    }
    setText('label-theme', s.sectionTheme);
    setText('label-subdivision', s.sectionSubdivision);
    setText('label-game-options', s.sectionOptions);
    this.startBtn.textContent =
      this.startBtn.dataset.gate === 'loading' ? s.startLoading : s.startReady;
    this.renderResumeSavedButton();
    this.titleTipStackEl.setAttribute('aria-label', s.titleTipsAria);
    this.titleTipTickerEl.setAttribute('aria-label', s.titleTipsAria);
    this.titleTipTickerEl.title = s.tipClickMore;
    this.renderTitleTipTicker(this.currentTickerTipIndex, false);

    // Theme cards
    document.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((btn) => {
      const theme = btn.dataset.theme as GlobeTheme;
      const meta = getLocalizedThemeText(theme, lang);
      const numEl = btn.querySelector('.choice-num');
      const subEl = btn.querySelector('.choice-sub');
      if (numEl) numEl.textContent = meta.label;
      if (subEl) subEl.textContent = meta.subtitle;
    });

    // Subdivision cards
    document.querySelectorAll<HTMLButtonElement>('[data-subdivision]').forEach((btn) => {
      const raw = btn.dataset.subdivision;
      const numEl = btn.querySelector('.choice-num');
      const subEl = btn.querySelector('.choice-sub');
      const badgeEl = btn.querySelector('.piece-info-btn');
      if (raw === 'any') {
        if (numEl) numEl.textContent = s.anySubdivisionLabel;
        if (subEl) subEl.textContent = s.anySubdivisionSub;
        return;
      }
      const method = raw as SubdivisionMethod;
      const meta = SUBDIVISION_TEXTS[lang][method];
      if (!meta) return;
      if (numEl) numEl.textContent = meta.label;
      if (subEl) subEl.textContent = meta.subtitle;
      if (badgeEl) badgeEl.setAttribute('aria-label', s.infoBadgeAria);
    });
    if (this.otherSubdivisionInfoBadgeEl) {
      this.otherSubdivisionInfoBadgeEl.setAttribute('aria-label', s.infoBadgeAria);
    }

    // Game option single toggle buttons (Time Attack ON/OFF & Hints ON/OFF)
    const snapForToggle = this.game.getSnapshot();
    const isTimeAttack = snapForToggle.mode === 'timeattack';
    this.timeAttackToggleLabelEl.textContent = s.modeTimeAttack;
    this.timeAttackToggleStateEl.textContent = isTimeAttack ? s.hintOnShort : s.hintOffShort;
    this.hintToggleLabelEl.textContent = s.sectionHint;
    this.hintToggleStateEl.textContent = snapForToggle.hintEnabled ? s.hintOnShort : s.hintOffShort;

    // HUD static labels & titles
    setText('hud-timer-label', s.hudTimer);
    this.hudRotationBtn.title = s.hudRotationTitle;
    this.hudLevelNorthBtn.textContent = s.hudLevelNorth;
    this.hudLevelNorthBtn.title = s.hudLevelNorthTitle;
    this.hudFocusBtn.textContent = s.hudFocus;
    this.hudFocusBtn.title = s.hudFocusTitle;
    this.hudBgmSelect.setAttribute('aria-label', s.hudBgmAria);
    this.hudBgmSelect.title = s.hudBgmTitle;
    this.hudBgmVolumeWrap.title = s.hudBgmVolTitle;
    this.hudBgmVolumeSlider.setAttribute('aria-label', s.hudBgmVolAria);
    this.hudMenuLabelEl.textContent = s.hudMenu;
    this.hudMenuBtn.setAttribute('aria-label', s.hudMenu);
    this.hudMenuBtn.title = s.hudMenu;
    this.toastEl.title = s.hudToastCloseTitle;
    this.landmarkCloseAllBtnEl.textContent = s.hudLandmarkCloseAll;
    this.landmarkCloseAllBtnEl.title = s.hudLandmarkCloseAllTitle;
    this.landmarkCloseAllBtnEl.setAttribute('aria-label', s.hudLandmarkCloseAllTitle);

    // BGM dropdown options (HUD & Pause)
    const bgmLabels = BGM_TRACK_LABELS[lang];
    Array.from(this.hudBgmSelect.options).forEach((opt) => {
      if (opt.value === 'off') {
        opt.textContent = s.hudBgmOffOption;
      } else if (isBgmTrackId(opt.value)) {
        opt.textContent = `${s.hudBgmOptionPrefix}${bgmLabels[opt.value].shortLabel}`;
      }
    });
    Array.from(this.pauseBgmSelect.options).forEach((opt) => {
      if (opt.value === 'off') {
        opt.textContent = s.pauseBgmOffOption;
      } else if (isBgmTrackId(opt.value)) {
        opt.textContent = bgmLabels[opt.value].label;
      }
    });

    // Adjust popover & sliders
    this.globeSlidersPanel.setAttribute('aria-label', s.hudAdjustDialogAria);
    setText('label-slider-contrast', s.sliderContrast);
    setText('label-slider-blur', s.sliderBlur);
    setText('label-blur-mode', s.sliderBlurMode);
    setText('label-slider-saturation', s.sliderSaturation);
    this.hudContrastSlider.setAttribute('aria-label', s.sliderContrastAria);
    this.hudBlurSlider.setAttribute('aria-label', s.sliderBlurAria);
    this.hudBlurModeSelect.setAttribute('aria-label', s.sliderBlurModeAria);
    this.hudSaturationSlider.setAttribute('aria-label', s.sliderSaturationAria);
    this.hudAdjustBtn.textContent = s.hudAdjustBtn;
    this.hudAdjustBtn.title = s.hudAdjustTitle;

    // Tray header
    this.pieceTrayEl.setAttribute('aria-label', s.trayAria);
    this.trayProgressEl.title = s.hudProgress;
    this.trayProgressEl.setAttribute('aria-label', s.hudProgress);
    setText('tray-title-label', s.trayTitle);
    this.trayZoomBtn.title = s.trayZoomTitle;
    this.updateTrayZoomUI();

    // Pause / Unified Menu modal
    setText('pause-heading', s.pauseHeading);
    setText('pause-lang-label', s.pauseLanguageLabel);
    setText('pause-hint-label', s.pauseHintLabel);
    this.pauseHintButtons.forEach((btn) => {
      btn.textContent = btn.dataset.pauseHint === 'on' ? s.hintOnShort : s.hintOffShort;
    });
    setText('pause-hint-details-label', s.pauseHintDetailsLabel);
    this.pauseHintDetailsWrap
      .querySelector('.pause-hint-chips')
      ?.setAttribute('aria-label', s.pauseHintDetailsLabel);
    this.pauseHintFeatureButtons.forEach((btn) => {
      const f = btn.dataset.hintFeature;
      const labelEl = btn.querySelector('.chip-label');
      if (!labelEl) return;
      labelEl.textContent =
        f === 'gridLines'
          ? s.hintOptGrid
          : f === 'coreHighlight'
            ? s.hintOptCore
            : f === 'proximityGlow'
              ? s.hintOptGlow
              : s.hintOptAnswer;
    });
    setText('pause-placed-borders-label', s.pausePlacedBordersLabel);
    document
      .getElementById('pause-placed-borders-group')
      ?.setAttribute('aria-label', s.pausePlacedBordersLabel);
    this.pausePlacedBordersButtons.forEach((btn) => {
      btn.textContent = btn.dataset.pausePlacedBorders === 'on' ? s.hintOnShort : s.hintOffShort;
    });
    setText('pause-landmark-label', s.pauseLandmarkLabel);
    this.pauseLandmarkModeButtons.forEach((btn) => {
      const m = btn.dataset.landmarkMode;
      btn.textContent =
        m === 'single'
          ? s.pauseLandmarkSingle
          : m === 'off'
            ? s.pauseLandmarkOff
            : s.pauseLandmarkAll;
    });
    setText('pause-landmark-font-label', s.pauseLandmarkFontLabel);
    this.pauseLandmarkFontButtons.forEach((btn) => {
      const f = btn.dataset.landmarkFont;
      btn.textContent =
        f === 'small'
          ? s.pauseLandmarkFontSmall
          : f === 'large'
            ? s.pauseLandmarkFontLarge
            : s.pauseLandmarkFontMedium;
    });
    setText('pause-rotation-label', s.pauseRotationLabel);
    this.pauseRotationButtons.forEach((btn) => {
      btn.textContent =
        btn.dataset.rotationMode === 'orbit' ? s.pauseRotationOrbit : s.pauseRotationFree;
    });
    this.pauseLevelNorthBtn.textContent = s.pauseLevelNorth;
    setText('pause-tray-touch-label', s.pauseTrayTouchLabel);
    document
      .getElementById('pause-tray-touch-group')
      ?.setAttribute('aria-label', s.pauseTrayTouchLabel);
    this.pauseTrayTouchButtons.forEach((btn) => {
      btn.textContent =
        btn.dataset.trayTouchMode === 'standard'
          ? s.pauseTrayTouchStandard
          : s.pauseTrayTouchTwoFinger;
    });
    setText('pause-underlay-label', s.pauseUnderlayLabel);
    setText('pause-label-slider-contrast', s.sliderContrast);
    setText('pause-label-slider-blur', s.sliderBlur);
    setText('pause-label-blur-mode', s.sliderBlurMode);
    setText('pause-label-slider-saturation', s.sliderSaturation);
    this.pauseContrastSlider.setAttribute('aria-label', s.sliderContrastAria);
    this.pauseBlurSlider.setAttribute('aria-label', s.sliderBlurAria);
    this.pauseBlurModeSelect.setAttribute('aria-label', s.sliderBlurModeAria);
    this.pauseSaturationSlider.setAttribute('aria-label', s.sliderSaturationAria);

    const blurModeOptionLabels: Record<BaseBlurMode, string> = {
      standard: s.blurModeStandard,
      gaussian: s.blurModeGaussian,
      luma_preserve: s.blurModeLumaPreserve,
      box: s.blurModeBox,
    };
    for (const sel of [this.hudBlurModeSelect, this.pauseBlurModeSelect]) {
      Array.from(sel.options).forEach((opt) => {
        const key = opt.value as BaseBlurMode;
        if (blurModeOptionLabels[key]) {
          opt.textContent = blurModeOptionLabels[key];
        }
      });
    }
    setText('pause-bgm-label', s.pauseBgmLabel);
    this.pauseBgmSelect.setAttribute('aria-label', s.hudBgmAria);
    setText('pause-bgm-volume-label', s.pauseBgmVolumeLabel);
    this.pauseBgmVolumeSlider.setAttribute('aria-label', s.hudBgmVolAria);
    setText('btn-resume', s.pauseResume);
    setText('btn-pause-focus', s.pauseFocus);
    setText('btn-restart', s.pauseRestart);
    setText('btn-back-title', s.pauseBackTitle);

    // Floating dropdown & info tooltip
    this.pieceDropdownMenuEl.setAttribute('aria-label', s.pieceDropdownAria);
    this.variationDropdownMenuEl.setAttribute('aria-label', s.otherVariationsDropdownAria);
    this.subdivisionDropdownMenuEl.setAttribute('aria-label', s.otherSubdivisionsDropdownAria);
    this.infoTooltipEl.title = s.infoTooltipCloseTitle;
    setText('subdiv-info-tooltip-close', s.infoTooltipCloseText);

    // Custom Subdivision Modal static texts
    setText('custom-split-title', s.customSplitTitle);
    setText('custom-split-multiplier-label', s.customSplitMultiplierLabel);
    setText('custom-split-total-label', s.customSplitTotalLabel);
    this.customSplitSliderEl.setAttribute('aria-label', s.customSplitMultiplierLabel);
    this.customSplitHeavyNoteEl.textContent = s.customSplitHeavyNote;
    this.customSplitCancelBtn.textContent = s.customSplitCancel;
    this.customSplitApplyBtn.textContent = s.customSplitApply;
    if (this.customSplitOpen) {
      this.syncCustomSplitPreview();
    }

    // Force rebuild of dynamic variation, subdivision dropdown & piece cards in new language
    this.renderedVariationTheme = null;
    this.renderedSubdivisionDropdownLang = null;
    this.activeSubdivision = null;

    // Re-localize any currently stacked title tips in place
    const tipsList = MENU_FEATURE_TIPS_BY_LANG[lang];
    Array.from(this.titleTipStackEl.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      const idx = Number(child.dataset.tipIndex);
      if (!Number.isFinite(idx) || !tipsList[idx]) return;
      const tip = tipsList[idx];
      const badgeEl = child.querySelector('.title-tip-badge');
      const titleEl = child.querySelector('.title-tip-title');
      const bodyEl = child.querySelector('.title-tip-body');
      const hintEl = child.querySelector('.title-tip-hint');
      const pinBtn = child.querySelector<HTMLButtonElement>('.title-tip-pin');
      if (badgeEl) badgeEl.textContent = tip.badge;
      if (titleEl) titleEl.textContent = tip.title;
      if (bodyEl instanceof HTMLElement) this.renderTipBody(bodyEl, tip);
      if (hintEl) hintEl.textContent = s.tipClickMore;
      if (pinBtn) {
        const isPinned = child.dataset.pinned === '1';
        pinBtn.setAttribute('aria-label', s.tipPinAria);
        pinBtn.title = isPinned ? s.tipUnpinTitle : s.tipPinTitle;
      }
    });

    // Re-localize currently visible info tooltip if open
    if (this.infoTooltipEl.classList.contains('visible') && this.activeInfoGetText) {
      const updated = this.activeInfoGetText();
      if (updated) {
        this.infoTooltipTextEl.textContent = updated;
      }
      this.renderInfoTooltipFigure(this.activeInfoSubdivision);
      if (this.activeInfoAnchor) {
        this.positionInfoTooltip(this.activeInfoAnchor);
      }
    }

    // Re-localize all currently visible landmark toasts if open
    for (const item of this.activeLandmarkToasts) {
      this.updateLandmarkToastContent(item, lang);
    }

    this.updateAudioButtons();
    const snap = this.game.getSnapshot();
    this.syncState(snap);
    this.renderTray();
    if (window.game) {
      window.game.state = this.game.getSnapshot();
    }
  }

  private renderInfoTooltipFigure(method: SubdivisionMethod | null): void {
    if (!method) {
      this.infoTooltipFigEl.classList.add('hidden');
      return;
    }
    const fig = getLocalizedSubdivisionDualFigure(method, this.currentLang);
    this.infoTooltipFigEl.classList.remove('hidden');
    if (this.infoTooltipImgEl.dataset.figSrc !== fig.imageUrl) {
      this.infoTooltipImgWrapEl.classList.remove('hidden');
      this.infoTooltipImgEl.dataset.figSrc = fig.imageUrl;
      this.infoTooltipImgEl.src = fig.imageUrl;
    }
    this.infoTooltipImgEl.alt = fig.alt;

    this.infoTooltipCaptionEl.innerHTML = '';
    const leftSpan = document.createElement('span');
    leftSpan.className = 'info-tooltip-caption-left';
    leftSpan.textContent = fig.leftLabel;
    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'info-tooltip-caption-arrow';
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.textContent = '⇄';
    const rightSpan = document.createElement('span');
    rightSpan.className = 'info-tooltip-caption-right';
    rightSpan.textContent = fig.rightLabel;
    this.infoTooltipCaptionEl.append(leftSpan, arrowSpan, rightSpan);
  }

  private positionInfoTooltip(anchor: HTMLElement): void {
    const rect = anchor.getBoundingClientRect();
    const tipRect = this.infoTooltipEl.getBoundingClientRect();
    const pad = 10;

    if (this.subdivisionDropdownMenuEl.contains(anchor)) {
      const menuRect = this.subdivisionDropdownMenuEl.getBoundingClientRect();
      if (menuRect.right + 8 + tipRect.width <= window.innerWidth - pad) {
        const left = menuRect.right + 8;
        let top = rect.top + rect.height * 0.5 - tipRect.height * 0.5;
        top = Math.max(pad, Math.min(window.innerHeight - tipRect.height - pad, top));
        this.infoTooltipEl.style.left = `${Math.round(left)}px`;
        this.infoTooltipEl.style.top = `${Math.round(top)}px`;
        return;
      }
      if (menuRect.left - 8 - tipRect.width >= pad) {
        const left = menuRect.left - 8 - tipRect.width;
        let top = rect.top + rect.height * 0.5 - tipRect.height * 0.5;
        top = Math.max(pad, Math.min(window.innerHeight - tipRect.height - pad, top));
        this.infoTooltipEl.style.left = `${Math.round(left)}px`;
        this.infoTooltipEl.style.top = `${Math.round(top)}px`;
        return;
      }
    }

    let left = rect.left + rect.width * 0.5 - tipRect.width * 0.5;
    left = Math.max(pad, Math.min(window.innerWidth - tipRect.width - pad, left));
    let top = rect.top - tipRect.height - 8;
    if (top < pad) {
      top = rect.bottom + 8;
    }
    top = Math.max(pad, Math.min(window.innerHeight - tipRect.height - pad, top));
    this.infoTooltipEl.style.left = `${Math.round(left)}px`;
    this.infoTooltipEl.style.top = `${Math.round(top)}px`;
  }

  private showInfoTooltip(
    anchor: HTMLElement,
    text: string,
    pinned = false,
    getText?: () => string | null,
    subdivisionMethod: SubdivisionMethod | null = null,
  ): void {
    this.activeInfoAnchor = anchor;
    this.activeInfoGetText = getText ?? null;
    this.activeInfoSubdivision = subdivisionMethod;
    this.infoTooltipPinned = pinned;
    this.renderInfoTooltipFigure(subdivisionMethod);
    this.infoTooltipTextEl.textContent = text;
    this.infoTooltipEl.setAttribute('aria-hidden', 'false');
    this.infoTooltipEl.classList.toggle('pinned', pinned);
    this.infoTooltipEl.classList.add('visible');
    this.positionInfoTooltip(anchor);
  }

  private hideInfoTooltip(anchor?: HTMLElement, force = false): void {
    if (!force && this.infoTooltipPinned) return;
    if (anchor && this.activeInfoAnchor && this.activeInfoAnchor !== anchor) return;
    this.activeInfoAnchor = null;
    this.activeInfoGetText = null;
    this.activeInfoSubdivision = null;
    this.infoTooltipPinned = false;
    this.infoTooltipEl.classList.remove('visible', 'pinned');
    this.infoTooltipEl.setAttribute('aria-hidden', 'true');
  }

  private togglePinnedInfoTooltip(
    anchor: HTMLElement,
    getText: () => string | null,
    subdivisionMethod: SubdivisionMethod | null = null,
    keepSubdivisionDropdown = false,
  ): void {
    this.closePieceDropdown();
    this.closeVariationDropdown();
    if (!keepSubdivisionDropdown) {
      this.closeSubdivisionDropdown();
    }
    const text = getText();
    if (!text) {
      this.hideInfoTooltip(undefined, true);
      return;
    }
    if (
      this.infoTooltipPinned &&
      this.activeInfoAnchor === anchor &&
      this.infoTooltipEl.classList.contains('visible')
    ) {
      this.hideInfoTooltip(undefined, true);
    } else {
      this.showInfoTooltip(anchor, text, true, getText, subdivisionMethod);
    }
  }

  private positionPieceDropdown(anchor: HTMLButtonElement): void {
    const rect = anchor.getBoundingClientRect();
    const minWidth = Math.max(Math.round(rect.width), 168);
    this.pieceDropdownMenuEl.style.minWidth = `${minWidth}px`;

    const menuRect = this.pieceDropdownMenuEl.getBoundingClientRect();
    const pad = 10;
    const menuWidth = Math.max(menuRect.width, minWidth);
    const menuHeight = menuRect.height;

    let left = rect.right - menuWidth;
    left = Math.max(pad, Math.min(window.innerWidth - menuWidth - pad, left));

    let top = rect.bottom + 6;
    if (top + menuHeight > window.innerHeight - pad && rect.top - 6 - menuHeight >= pad) {
      top = rect.top - menuHeight - 6;
    }
    top = Math.max(pad, Math.min(window.innerHeight - menuHeight - pad, top));

    this.pieceDropdownMenuEl.style.left = `${Math.round(left)}px`;
    this.pieceDropdownMenuEl.style.top = `${Math.round(top)}px`;
  }

  private openPieceDropdown(anchor: HTMLButtonElement): void {
    this.hideInfoTooltip(undefined, true);
    this.closeVariationDropdown();
    this.closeSubdivisionDropdown();
    this.pieceDropdownAnchor = anchor;
    this.pieceDropdownOpen = true;
    anchor.classList.add('open');
    anchor.setAttribute('aria-expanded', 'true');
    this.pieceDropdownMenuEl.setAttribute('aria-hidden', 'false');
    this.pieceDropdownMenuEl.classList.add('visible');
    this.positionPieceDropdown(anchor);
  }

  private closePieceDropdown(): void {
    if (!this.pieceDropdownOpen && !this.pieceDropdownMenuEl.classList.contains('visible')) {
      return;
    }
    this.pieceDropdownOpen = false;
    if (this.pieceDropdownAnchor) {
      this.pieceDropdownAnchor.classList.remove('open');
      this.pieceDropdownAnchor.setAttribute('aria-expanded', 'false');
    }
    this.pieceDropdownMenuEl.classList.remove('visible');
    this.pieceDropdownMenuEl.setAttribute('aria-hidden', 'true');
  }

  private togglePieceDropdown(anchor: HTMLButtonElement): void {
    if (this.pieceDropdownOpen && this.pieceDropdownAnchor === anchor) {
      this.closePieceDropdown();
    } else {
      this.openPieceDropdown(anchor);
    }
  }

  private positionVariationDropdown(anchor: HTMLButtonElement): void {
    const rect = anchor.getBoundingClientRect();
    const minWidth = Math.max(Math.round(rect.width), 204);
    this.variationDropdownMenuEl.style.minWidth = `${minWidth}px`;

    const menuRect = this.variationDropdownMenuEl.getBoundingClientRect();
    const pad = 10;
    const menuWidth = Math.max(menuRect.width, minWidth);
    const menuHeight = menuRect.height;

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - pad) {
      left = rect.right - menuWidth;
    }
    left = Math.max(pad, Math.min(window.innerWidth - menuWidth - pad, left));

    let top = rect.bottom + 6;
    if (top + menuHeight > window.innerHeight - pad && rect.top - 6 - menuHeight >= pad) {
      top = rect.top - menuHeight - 6;
    }
    top = Math.max(pad, Math.min(window.innerHeight - menuHeight - pad, top));

    this.variationDropdownMenuEl.style.left = `${Math.round(left)}px`;
    this.variationDropdownMenuEl.style.top = `${Math.round(top)}px`;
  }

  private openVariationDropdown(anchor: HTMLButtonElement): void {
    this.hideInfoTooltip(undefined, true);
    this.closePieceDropdown();
    this.closeSubdivisionDropdown();
    this.variationDropdownAnchor = anchor;
    this.variationDropdownOpen = true;
    anchor.classList.add('open');
    anchor.setAttribute('aria-expanded', 'true');
    this.variationDropdownMenuEl.setAttribute('aria-hidden', 'false');
    this.variationDropdownMenuEl.classList.add('visible');
    this.positionVariationDropdown(anchor);
  }

  private closeVariationDropdown(): void {
    if (!this.variationDropdownOpen && !this.variationDropdownMenuEl.classList.contains('visible')) {
      return;
    }
    this.variationDropdownOpen = false;
    if (this.variationDropdownAnchor) {
      this.variationDropdownAnchor.classList.remove('open');
      this.variationDropdownAnchor.setAttribute('aria-expanded', 'false');
    }
    this.variationDropdownMenuEl.classList.remove('visible');
    this.variationDropdownMenuEl.setAttribute('aria-hidden', 'true');
  }

  private toggleVariationDropdown(anchor: HTMLButtonElement): void {
    if (this.variationDropdownOpen && this.variationDropdownAnchor === anchor) {
      this.closeVariationDropdown();
    } else {
      this.openVariationDropdown(anchor);
    }
  }

  private positionSubdivisionDropdown(anchor: HTMLButtonElement): void {
    const rect = anchor.getBoundingClientRect();
    const minWidth = Math.max(Math.round(rect.width), 214);
    this.subdivisionDropdownMenuEl.style.minWidth = `${minWidth}px`;

    const menuRect = this.subdivisionDropdownMenuEl.getBoundingClientRect();
    const pad = 10;
    const menuWidth = Math.max(menuRect.width, minWidth);
    const menuHeight = menuRect.height;

    let left = rect.right - menuWidth;
    left = Math.max(pad, Math.min(window.innerWidth - menuWidth - pad, left));

    let top = rect.bottom + 6;
    if (top + menuHeight > window.innerHeight - pad && rect.top - 6 - menuHeight >= pad) {
      top = rect.top - menuHeight - 6;
    }
    top = Math.max(pad, Math.min(window.innerHeight - menuHeight - pad, top));

    this.subdivisionDropdownMenuEl.style.left = `${Math.round(left)}px`;
    this.subdivisionDropdownMenuEl.style.top = `${Math.round(top)}px`;
  }

  private openSubdivisionDropdown(anchor: HTMLButtonElement): void {
    this.hideInfoTooltip(undefined, true);
    this.closePieceDropdown();
    this.closeVariationDropdown();
    this.subdivisionDropdownAnchor = anchor;
    this.subdivisionDropdownOpen = true;
    anchor.classList.add('open');
    anchor.setAttribute('aria-expanded', 'true');
    this.subdivisionDropdownMenuEl.setAttribute('aria-hidden', 'false');
    this.subdivisionDropdownMenuEl.classList.add('visible');
    this.positionSubdivisionDropdown(anchor);
  }

  private closeSubdivisionDropdown(): void {
    if (
      !this.subdivisionDropdownOpen &&
      !this.subdivisionDropdownMenuEl.classList.contains('visible')
    ) {
      return;
    }
    this.subdivisionDropdownOpen = false;
    if (this.subdivisionDropdownAnchor) {
      this.subdivisionDropdownAnchor.classList.remove('open');
      this.subdivisionDropdownAnchor.setAttribute('aria-expanded', 'false');
    }
    this.subdivisionDropdownMenuEl.classList.remove('visible');
    this.subdivisionDropdownMenuEl.setAttribute('aria-hidden', 'true');
    if (this.activeInfoAnchor && this.subdivisionDropdownMenuEl.contains(this.activeInfoAnchor)) {
      this.hideInfoTooltip(undefined, true);
    }
  }

  private toggleSubdivisionDropdown(anchor: HTMLButtonElement): void {
    if (this.subdivisionDropdownOpen && this.subdivisionDropdownAnchor === anchor) {
      this.closeSubdivisionDropdown();
    } else {
      this.openSubdivisionDropdown(anchor);
    }
  }

  private createPieceInfoBadge(
    anchor: HTMLElement,
    getText: () => string | null,
    subdivisionMethod: SubdivisionMethod | (() => SubdivisionMethod | null) | null = null,
    keepSubdivisionDropdown = false,
  ): HTMLSpanElement {
    const badge = document.createElement('span');
    badge.className = 'piece-info-btn';
    badge.setAttribute('role', 'button');
    badge.setAttribute('tabindex', '0');
    badge.setAttribute('aria-label', t(this.currentLang).infoBadgeAria);
    badge.textContent = 'i';

    const resolveMethod = (): SubdivisionMethod | null =>
      typeof subdivisionMethod === 'function' ? subdivisionMethod() : subdivisionMethod;

    const showHover = () => {
      if (this.infoTooltipPinned) return;
      const txt = getText();
      if (txt) this.showInfoTooltip(anchor, txt, false, getText, resolveMethod());
    };

    badge.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    badge.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      showHover();
    });
    badge.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.hideInfoTooltip(anchor, false);
    });
    badge.addEventListener('focus', () => {
      showHover();
    });
    badge.addEventListener('blur', () => {
      this.hideInfoTooltip(anchor, false);
    });
    badge.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        this.game.sound.playUi();
        this.togglePinnedInfoTooltip(anchor, getText, resolveMethod(), keepSubdivisionDropdown);
      }
    });
    badge.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.game.sound.playUi();
      this.togglePinnedInfoTooltip(anchor, getText, resolveMethod(), keepSubdivisionDropdown);
    });
    return badge;
  }

  private renderSubdivisionDropdown(selectionMode: SubdivisionSelectionMode): void {
    const lang = this.currentLang;
    const s = t(lang);
    const isOtherActive =
      selectionMode !== 'any' && OTHER_SUBDIVISION_METHODS.includes(selectionMode);

    if (this.renderedSubdivisionDropdownLang !== lang) {
      this.renderedSubdivisionDropdownLang = lang;
      this.closeSubdivisionDropdown();
      this.subdivisionDropdownMenuEl.innerHTML = '';

      for (const method of OTHER_SUBDIVISION_METHODS) {
        const meta = SUBDIVISION_TEXTS[lang][method];
        const optBtn = document.createElement('button');
        optBtn.type = 'button';
        optBtn.className = 'piece-dropdown-option subdivision-dropdown-option';
        optBtn.setAttribute('role', 'option');
        optBtn.setAttribute('aria-selected', 'false');
        optBtn.dataset.subdivisionDropdownOption = method;

        const optTextWrap = document.createElement('span');
        optTextWrap.className = 'subdivision-dropdown-option-text';

        const optName = document.createElement('span');
        optName.className = 'piece-dropdown-option-num';
        optName.textContent = meta.label;

        const optSub = document.createElement('span');
        optSub.className = 'piece-dropdown-option-sub';
        optSub.textContent = meta.subtitle;

        optTextWrap.appendChild(optName);
        optTextWrap.appendChild(optSub);
        optBtn.appendChild(optTextWrap);

        const getDualInfo = () => getLocalizedSubdivisionDualInfo(method, this.currentLang);
        if (getDualInfo()) {
          optBtn.appendChild(this.createPieceInfoBadge(optBtn, getDualInfo, method, true));
        }

        optBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const wasActive = optBtn.classList.contains('active');
          this.game.sound.playUi();
          if (wasActive && getDualInfo()) {
            this.togglePinnedInfoTooltip(optBtn, getDualInfo, method, true);
            return;
          }
          this.closeSubdivisionDropdown();
          this.hideInfoTooltip(undefined, true);
          this.subdivisionSelectionMode = method;
          this.game.setConfig({ subdivisionMethod: method });
        });

        this.subdivisionDropdownMenuEl.appendChild(optBtn);
      }
    }

    this.otherSubdivisionCardEl.classList.toggle('active', isOtherActive);
    this.otherSubdivisionCardEl.classList.toggle('has-info-badge', isOtherActive);
    if (isOtherActive) {
      const activeText = SUBDIVISION_TEXTS[lang][selectionMode];
      this.otherSubdivisionNumEl.textContent = activeText.label;
      this.otherSubdivisionSubEl.textContent = activeText.subtitle;
      if (this.otherSubdivisionInfoBadgeEl) {
        this.otherSubdivisionInfoBadgeEl.classList.remove('hidden');
        this.otherSubdivisionInfoBadgeEl.setAttribute('aria-label', s.infoBadgeAria);
      }
    } else {
      this.otherSubdivisionNumEl.textContent = s.otherSubdivisionsLabel;
      this.otherSubdivisionSubEl.textContent = s.otherSubdivisionsSub(OTHER_SUBDIVISION_METHODS.length);
      if (this.otherSubdivisionInfoBadgeEl) {
        this.otherSubdivisionInfoBadgeEl.classList.add('hidden');
      }
    }

    this.subdivisionDropdownMenuEl
      .querySelectorAll<HTMLButtonElement>('[data-subdivision-dropdown-option]')
      .forEach((optBtn) => {
        const isSelected =
          isOtherActive && optBtn.dataset.subdivisionDropdownOption === selectionMode;
        optBtn.classList.toggle('active', isSelected);
        optBtn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      });
  }

  private renderVariationCards(theme: GlobeTheme, activeVariation: GlobeVariation): void {
    const lang = this.currentLang;
    const s = t(lang);
    const themeMeta = getLocalizedThemeText(theme, lang);
    const allVariations = GLOBE_VARIATIONS[theme] ?? GLOBE_VARIATIONS.earth;
    const variations = allVariations.filter((v) => !v.hidden);
    this.variationLabelEl.textContent = s.sectionVariation(themeMeta.label);

    const earthAntiqueIndex =
      theme === 'earth' ? variations.findIndex((v) => v.id === 'antique') : -1;
    const otherVariations = earthAntiqueIndex >= 0 ? variations.slice(earthAntiqueIndex) : [];
    const otherVariationSet = new Set<GlobeVariation>(otherVariations.map((v) => v.id));
    const activeOtherVariation =
      otherVariations.find((v) => v.id === activeVariation) ?? null;
    const isOtherActive = activeOtherVariation !== null;

    if (this.renderedVariationTheme !== theme) {
      this.renderedVariationTheme = theme;
      this.closeVariationDropdown();
      this.variationDropdownAnchor = null;
      this.variationCardsEl.innerHTML = '';
      this.variationDropdownMenuEl.innerHTML = '';

      let otherGroupRendered = false;

      for (const vari of variations) {
        if (otherVariationSet.has(vari.id)) {
          if (otherGroupRendered) continue;
          otherGroupRendered = true;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.id = 'btn-other-variations';
          btn.className = 'variation-btn variation-btn-dropdown';
          btn.dataset.variationDropdownCard = '1';
          btn.setAttribute('aria-haspopup', 'listbox');
          btn.setAttribute('aria-expanded', 'false');
          btn.setAttribute('aria-controls', 'variation-dropdown-menu');

          const swatch = document.createElement('span');
          swatch.className = 'variation-swatch';
          swatch.id = 'other-variations-swatch';

          const textWrap = document.createElement('span');
          textWrap.className = 'variation-text';

          const nameEl = document.createElement('span');
          nameEl.className = 'variation-name';
          nameEl.id = 'other-variations-name';

          const subEl = document.createElement('span');
          subEl.className = 'variation-sub';
          subEl.id = 'other-variations-sub';

          const arrowEl = document.createElement('span');
          arrowEl.className = 'variation-dropdown-arrow';
          arrowEl.setAttribute('aria-hidden', 'true');
          arrowEl.innerHTML =
            '<svg viewBox="0 0 12 12" width="11" height="11" fill="none"><path d="M2.5 4.25L6 7.75L9.5 4.25" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

          textWrap.appendChild(nameEl);
          textWrap.appendChild(subEl);
          btn.appendChild(swatch);
          btn.appendChild(textWrap);
          btn.appendChild(arrowEl);

          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.game.sound.playUi();
            this.toggleVariationDropdown(btn);
          });

          this.variationDropdownAnchor = btn;
          this.variationCardsEl.appendChild(btn);

          // Populate dropdown menu with Antique and all subsequent Earth variations
          for (const ov of otherVariations) {
            const ovText = getLocalizedVariationText(theme, ov.id, lang);
            const optBtn = document.createElement('button');
            optBtn.type = 'button';
            optBtn.className = 'piece-dropdown-option variation-dropdown-option';
            optBtn.setAttribute('role', 'option');
            optBtn.setAttribute('aria-selected', 'false');
            optBtn.dataset.variationDropdownOption = ov.id;

            const optSwatch = document.createElement('span');
            optSwatch.className = 'variation-swatch';
            optSwatch.style.background = `linear-gradient(135deg, ${ov.swatch[0]} 0%, ${ov.swatch[1]} 100%)`;

            const optTextWrap = document.createElement('span');
            optTextWrap.className = 'variation-dropdown-option-text';

            const optName = document.createElement('span');
            optName.className = 'piece-dropdown-option-num';
            optName.textContent = ovText.label;

            const optSub = document.createElement('span');
            optSub.className = 'piece-dropdown-option-sub';
            optSub.textContent = ovText.subtitle;

            optTextWrap.appendChild(optName);
            optTextWrap.appendChild(optSub);
            optBtn.appendChild(optSwatch);
            optBtn.appendChild(optTextWrap);

            optBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              this.closeVariationDropdown();
              this.hideInfoTooltip(undefined, true);
              this.game.sound.playUi();
              this.game.setConfig({ variation: ov.id });
            });

            this.variationDropdownMenuEl.appendChild(optBtn);
          }
          continue;
        }

        const variText = getLocalizedVariationText(theme, vari.id, lang);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'variation-btn';
        btn.dataset.variation = vari.id;

        const swatch = document.createElement('span');
        swatch.className = 'variation-swatch';
        swatch.style.background = `linear-gradient(135deg, ${vari.swatch[0]} 0%, ${vari.swatch[1]} 100%)`;

        const textWrap = document.createElement('span');
        textWrap.className = 'variation-text';

        const nameEl = document.createElement('span');
        nameEl.className = 'variation-name';
        nameEl.textContent = variText.label;

        const subEl = document.createElement('span');
        subEl.className = 'variation-sub';
        subEl.textContent = variText.subtitle;

        textWrap.appendChild(nameEl);
        textWrap.appendChild(subEl);
        btn.appendChild(swatch);
        btn.appendChild(textWrap);

        btn.addEventListener('click', () => {
          this.closeVariationDropdown();
          this.game.sound.playUi();
          this.game.setConfig({ variation: vari.id });
        });

        this.variationCardsEl.appendChild(btn);
      }
    }

    this.variationCardsEl.querySelectorAll<HTMLButtonElement>('[data-variation]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.variation === activeVariation);
    });

    const otherCard = this.variationCardsEl.querySelector<HTMLButtonElement>(
      '[data-variation-dropdown-card]',
    );
    const otherSwatch = this.variationCardsEl.querySelector<HTMLElement>('#other-variations-swatch');
    const otherName = this.variationCardsEl.querySelector<HTMLElement>('#other-variations-name');
    const otherSub = this.variationCardsEl.querySelector<HTMLElement>('#other-variations-sub');
    if (otherCard && otherSwatch && otherName && otherSub && otherVariations.length > 0) {
      otherCard.classList.toggle('active', isOtherActive);
      if (activeOtherVariation) {
        const activeText = getLocalizedVariationText(theme, activeOtherVariation.id, lang);
        otherSwatch.style.background = `linear-gradient(135deg, ${activeOtherVariation.swatch[0]} 0%, ${activeOtherVariation.swatch[1]} 100%)`;
        otherName.textContent = activeText.label;
        otherSub.textContent = activeText.subtitle;
      } else {
        otherSwatch.style.background =
          'conic-gradient(from 45deg, #dfd2b8 0deg 90deg, #34a8d4 90deg 180deg, #ef6f48 180deg 270deg, #e6f2fc 270deg 360deg)';
        otherName.textContent = s.otherVariationsLabel;
        otherSub.textContent = s.otherVariationsSub(otherVariations.length);
      }

      this.variationDropdownMenuEl
        .querySelectorAll<HTMLButtonElement>('[data-variation-dropdown-option]')
        .forEach((optBtn) => {
          const isSelected =
            isOtherActive && optBtn.dataset.variationDropdownOption === activeVariation;
          optBtn.classList.toggle('active', isSelected);
          optBtn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        });
    }
  }

  private renderPieceCountCards(
    selectionMode: SubdivisionSelectionMode,
    actualMethod: SubdivisionMethod,
    activeCount: PieceCount,
  ): void {
    const lang = this.currentLang;
    const s = t(lang);
    const isAnyMode = selectionMode === 'any';

    let quickItems: { count: PieceCount; method: SubdivisionMethod; subText: string }[];
    let dropdownItems: { count: PieceCount; method: SubdivisionMethod; subText: string }[];

    if (isAnyMode) {
      this.pieceCountLabelEl.textContent = s.sectionPieceCount(
        s.anySubdivisionLabel,
        s.anySubdivisionSub,
      );
      const anyOpts = getAllSubdivisionPieceOptions(250);
      quickItems = anyOpts.quickOptions.map((o) => ({
        count: o.count,
        method: o.method,
        subText: SUBDIVISION_TEXTS[lang][o.method]?.label ?? SUBDIVISION_METHODS[o.method].label,
      }));
      dropdownItems = anyOpts.dropdownOptions.map((o) => ({
        count: o.count,
        method: o.method,
        subText: SUBDIVISION_TEXTS[lang][o.method]?.label ?? SUBDIVISION_METHODS[o.method].label,
      }));
    } else {
      const meta = SUBDIVISION_METHODS[selectionMode] ?? SUBDIVISION_METHODS.octahedron;
      const subText = SUBDIVISION_TEXTS[lang][selectionMode] ?? SUBDIVISION_TEXTS[lang].octahedron;
      this.pieceCountLabelEl.textContent = s.sectionPieceCount(subText.label, subText.subtitle);
      quickItems = meta.quickOptions.map((o) => ({
        count: o.count,
        method: selectionMode,
        subText: getPerFaceSplitLabel(selectionMode, o.count, lang),
      }));
      dropdownItems = meta.dropdownOptions.map((o) => ({
        count: o.count,
        method: selectionMode,
        subText: getPerFaceSplitLabel(selectionMode, o.count, lang),
      }));
    }

    const isQuickOption = quickItems.some((o) => o.count === activeCount);
    const isPresetInDropdown = dropdownItems.some((o) => o.count === activeCount);
    const isCustomCount = !isQuickOption && !isPresetInDropdown;
    const isInDropdown = isPresetInDropdown || isCustomCount;
    if (isInDropdown) {
      this.lastDropdownPieceCount.set(selectionMode, activeCount);
    }
    const dropdownValue =
      this.lastDropdownPieceCount.get(selectionMode) ?? dropdownItems[0]?.count ?? activeCount;
    this.currentDropdownValue = dropdownItems.length > 0 ? dropdownValue : null;

    if (this.activeSubdivision !== selectionMode) {
      this.activeSubdivision = selectionMode;
      this.closePieceDropdown();
      this.pieceDropdownAnchor = null;
      this.pieceCardsEl.innerHTML = '';
      this.pieceDropdownMenuEl.innerHTML = '';
      const totalCards = quickItems.length + (dropdownItems.length > 0 ? 1 : 0);
      this.pieceCardsEl.classList.toggle('cols-2', totalCards === 2);

      for (const opt of quickItems) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-card';
        btn.dataset.pieceCount = String(opt.count);

        const numEl = document.createElement('span');
        numEl.className = 'choice-num';
        numEl.textContent = s.pieceCountText(opt.count);

        const subEl = document.createElement('span');
        subEl.className = 'choice-sub';
        subEl.textContent = opt.subText;

        btn.appendChild(numEl);
        btn.appendChild(subEl);

        btn.addEventListener('click', () => {
          this.closePieceDropdown();
          this.game.sound.playUi();
          this.hideInfoTooltip(undefined, true);
          if (isAnyMode) {
            this.game.setConfig({ subdivisionMethod: opt.method, pieceCount: opt.count });
          } else {
            this.game.setConfig({ pieceCount: opt.count });
          }
        });

        this.pieceCardsEl.appendChild(btn);
      }

      if (dropdownItems.length > 0) {
        const cardBtn = document.createElement('button');
        cardBtn.type = 'button';
        cardBtn.id = 'btn-high-pieces';
        cardBtn.className = 'choice-card choice-card-dropdown';
        cardBtn.dataset.pieceDropdownCard = '1';
        cardBtn.setAttribute('aria-haspopup', 'listbox');
        cardBtn.setAttribute('aria-expanded', 'false');
        cardBtn.setAttribute('aria-controls', 'piece-dropdown-menu');

        const textWrap = document.createElement('span');
        textWrap.className = 'choice-dropdown-text';

        const numTextEl = document.createElement('span');
        numTextEl.className = 'choice-num';
        numTextEl.id = 'high-pieces-num';

        const subEl = document.createElement('span');
        subEl.className = 'choice-sub';
        subEl.id = 'high-pieces-sub';

        textWrap.appendChild(numTextEl);
        textWrap.appendChild(subEl);

        const arrowEl = document.createElement('span');
        arrowEl.className = 'choice-dropdown-arrow';
        arrowEl.setAttribute('aria-hidden', 'true');
        arrowEl.innerHTML =
          '<svg viewBox="0 0 12 12" width="11" height="11" fill="none"><path d="M2.5 4.25L6 7.75L9.5 4.25" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

        cardBtn.appendChild(textWrap);
        cardBtn.appendChild(arrowEl);

        cardBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.game.sound.playUi();
          this.togglePieceDropdown(cardBtn);
        });

        this.pieceDropdownAnchor = cardBtn;
        this.pieceCardsEl.appendChild(cardBtn);

        for (const opt of dropdownItems) {
          const optBtn = document.createElement('button');
          optBtn.type = 'button';
          optBtn.className = 'piece-dropdown-option';
          optBtn.setAttribute('role', 'option');
          optBtn.setAttribute('aria-selected', 'false');
          optBtn.dataset.pieceDropdownOption = String(opt.count);

          const optNum = document.createElement('span');
          optNum.className = 'piece-dropdown-option-num';
          optNum.textContent = s.pieceCountText(opt.count);

          const optSub = document.createElement('span');
          optSub.className = 'piece-dropdown-option-sub';
          optSub.textContent = opt.subText;

          optBtn.appendChild(optNum);
          optBtn.appendChild(optSub);

          optBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.lastDropdownPieceCount.set(selectionMode, opt.count);
            this.closePieceDropdown();
            this.hideInfoTooltip(undefined, true);
            this.game.sound.playUi();
            if (isAnyMode) {
              this.game.setConfig({ subdivisionMethod: opt.method, pieceCount: opt.count });
            } else {
              this.game.setConfig({ pieceCount: opt.count });
            }
          });

          this.pieceDropdownMenuEl.appendChild(optBtn);
        }

        const divider = document.createElement('div');
        divider.className = 'piece-dropdown-divider';
        divider.setAttribute('role', 'separator');
        this.pieceDropdownMenuEl.appendChild(divider);

        const customBtn = document.createElement('button');
        customBtn.type = 'button';
        customBtn.className = 'piece-dropdown-option piece-dropdown-custom-option';
        customBtn.setAttribute('role', 'option');
        customBtn.setAttribute('aria-selected', 'false');
        customBtn.dataset.pieceDropdownCustom = '1';

        const customNum = document.createElement('span');
        customNum.className = 'piece-dropdown-option-num';
        customNum.textContent = s.pieceDropdownCustomLabel;

        const customSub = document.createElement('span');
        customSub.className = 'piece-dropdown-option-sub';
        customSub.textContent = s.pieceDropdownCustomSub;

        customBtn.appendChild(customNum);
        customBtn.appendChild(customSub);

        customBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.closePieceDropdown();
          this.hideInfoTooltip(undefined, true);
          this.game.sound.playUi();
          this.openCustomSplitModal();
        });

        this.pieceDropdownMenuEl.appendChild(customBtn);
      }
    }

    // Sync active highlight & dropdown display
    this.pieceCardsEl.querySelectorAll<HTMLButtonElement>('[data-piece-count]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.pieceCount) === activeCount);
    });

    const dropdownCard = this.pieceCardsEl.querySelector<HTMLButtonElement>('[data-piece-dropdown-card]');
    const numEl = this.pieceCardsEl.querySelector<HTMLElement>('#high-pieces-num');
    const subEl = this.pieceCardsEl.querySelector<HTMLElement>('#high-pieces-sub');
    if (dropdownCard && numEl && subEl) {
      dropdownCard.classList.toggle('active', isInDropdown);
      numEl.textContent = s.pieceCountText(dropdownValue);
      if (isAnyMode) {
        const matchedOpt = dropdownItems.find((o) => o.count === dropdownValue);
        const displayMethod = matchedOpt?.method ?? actualMethod;
        subEl.textContent =
          SUBDIVISION_TEXTS[lang][displayMethod]?.label ?? SUBDIVISION_METHODS[displayMethod].label;
      } else {
        subEl.textContent = getPerFaceSplitLabel(selectionMode, dropdownValue, lang);
      }

      this.pieceDropdownMenuEl
        .querySelectorAll<HTMLButtonElement>('[data-piece-dropdown-option]')
        .forEach((optBtn) => {
          const isSelected = isPresetInDropdown && Number(optBtn.dataset.pieceDropdownOption) === activeCount;
          optBtn.classList.toggle('active', isSelected);
          optBtn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        });

      const customBtn = this.pieceDropdownMenuEl.querySelector<HTMLButtonElement>(
        '[data-piece-dropdown-custom]',
      );
      if (customBtn) {
        customBtn.classList.toggle('active', isCustomCount);
        customBtn.setAttribute('aria-selected', isCustomCount ? 'true' : 'false');
      }
    }
  }

  private openCustomSplitModal(): void {
    const snap = this.game.getSnapshot();
    const method = snap.subdivisionMethod;
    const spec = getCustomSubdivisionSpec(method);
    this.customSplitMethod = method;
    this.customSplitMultiplier = getMultiplierForPieceCount(method, snap.pieceCount);

    this.customSplitSliderEl.min = String(spec.minMultiplier);
    this.customSplitSliderEl.max = String(spec.maxMultiplier);
    this.customSplitSliderEl.value = String(this.customSplitMultiplier);
    this.customSplitNumberEl.min = String(spec.minMultiplier);
    this.customSplitNumberEl.max = String(spec.maxMultiplier);
    this.customSplitNumberEl.value = String(this.customSplitMultiplier);

    this.customSplitOpen = true;
    this.syncCustomSplitPreview();
    this.customSplitOverlayEl.classList.remove('hidden');
    this.customSplitNumberEl.focus();
    this.customSplitNumberEl.select();
  }

  private closeCustomSplitModal(): void {
    if (!this.customSplitOpen) return;
    this.customSplitOpen = false;
    this.customSplitOverlayEl.classList.add('hidden');
  }

  private syncCustomSplitPreview(): void {
    const lang = this.currentLang;
    const s = t(lang);
    const method = this.customSplitMethod;
    const spec = getCustomSubdivisionSpec(method);
    const subText = SUBDIVISION_TEXTS[lang][method] ?? SUBDIVISION_TEXTS[lang].octahedron;
    const k = Math.max(
      spec.minMultiplier,
      Math.min(spec.maxMultiplier, Math.round(this.customSplitMultiplier)),
    );
    this.customSplitMultiplier = k;
    const edgeSplits = spec.edgeBase * k;
    const totalPieces = getPieceCountForMultiplier(method, k);

    this.customSplitMethodBadgeEl.textContent = subText.label;
    this.customSplitBaseLineEl.textContent = s.customSplitBaseEdgeLabel(spec.edgeBase);
    this.customSplitConstraintEl.textContent = getCustomSubdivisionConstraintText(method, lang);
    this.customSplitRangeHintEl.textContent = `${spec.minMultiplier} – ${spec.maxMultiplier}`;
    this.customSplitEdgeFormulaEl.textContent = s.customSplitMultiplierFormula(
      spec.edgeBase,
      k,
      edgeSplits,
    );
    this.customSplitTotalValEl.textContent = s.pieceCountText(totalPieces);
    this.customSplitTotalFormulaEl.textContent = s.customSplitTotalFormula(spec.baseQuadCount, k);
    this.customSplitHeavyNoteEl.classList.toggle('hidden', totalPieces < 1200);
  }

  private prepareDragGhost(thumbnailUrl: string, isTouch: boolean): void {
    this.dragGhostImg.src = thumbnailUrl;
    this.dragGhostEl.classList.toggle('is-touch-drag', isTouch);
    this.dragGhostEl.classList.toggle('is-zoomed', this.trayZoomed);
    this.dragGhostEl.classList.remove('hidden');
  }

  private updateTrayZoomUI(): void {
    const s = t(this.currentLang);
    this.trayGrid.classList.toggle('is-zoomed', this.trayZoomed);
    this.trayZoomBtn.classList.toggle('active', this.trayZoomed);
    this.trayZoomBtn.setAttribute('aria-pressed', this.trayZoomed ? 'true' : 'false');
    this.trayZoomBtn.textContent = this.trayZoomed ? s.trayZoomed : s.trayZoom;
  }

  private applyDragVisual(drag: DragVisualState): void {
    if (!drag.active) {
      this.hideDragGhost();
      return;
    }
    const effectiveY = Math.max(24, drag.clientY - drag.offsetY);
    this.dragGhostEl.style.left = `${drag.clientX}px`;
    this.dragGhostEl.style.top = `${effectiveY}px`;
    this.dragGhostEl.classList.toggle('is-touch-drag', drag.isTouch);
    this.dragGhostEl.style.opacity = drag.hitGlobe ? '0' : '0.92';
  }

  private hideDragGhost(): void {
    this.dragGhostEl.classList.add('hidden');
    this.dragGhostEl.classList.remove('is-touch-drag');
  }

  private openAdjustPanel(): void {
    this.adjustPanelOpen = true;
    this.globeSlidersPanel.classList.remove('hidden');
    this.hudAdjustBtn.classList.add('active');
    this.hudAdjustBtn.setAttribute('aria-expanded', 'true');
  }

  private closeAdjustPanel(): void {
    if (!this.adjustPanelOpen && this.globeSlidersPanel.classList.contains('hidden')) return;
    this.adjustPanelOpen = false;
    this.globeSlidersPanel.classList.add('hidden');
    this.hudAdjustBtn.classList.remove('active');
    this.hudAdjustBtn.setAttribute('aria-expanded', 'false');
  }

  private toggleAdjustPanel(): void {
    if (this.adjustPanelOpen) {
      this.closeAdjustPanel();
    } else {
      this.openAdjustPanel();
    }
  }

  private updateAudioButtons(): void {
    const s = t(this.currentLang);
    const selection = this.game.sound.getBgmSelection();
    const bgmOn = selection !== 'off';
    const seOn = this.game.sound.isSeEnabled();
    const volPct = Math.round(this.game.sound.getBgmVolume() * 100);

    this.hudBgmSelect.value = selection;
    this.hudBgmSelect.classList.toggle('active', bgmOn);
    this.hudBgmSelect.classList.toggle('muted', !bgmOn);

    this.pauseBgmSelect.value = selection;
    this.pauseBgmSelect.classList.toggle('active', bgmOn);
    this.pauseBgmSelect.classList.toggle('muted', !bgmOn);

    if (this.hudBgmVolumeSlider.value !== String(volPct)) {
      this.hudBgmVolumeSlider.value = String(volPct);
    }
    this.hudBgmVolumeValue.textContent = `${volPct}%`;
    this.hudBgmVolumeWrap.classList.toggle('muted', !bgmOn);

    if (this.pauseBgmVolumeSlider.value !== String(volPct)) {
      this.pauseBgmVolumeSlider.value = String(volPct);
    }
    this.pauseBgmVolumeValue.textContent = `${volPct}%`;
    this.pauseBgmVolumeWrap.classList.toggle('muted', !bgmOn);

    this.hudSeBtn.textContent = seOn ? s.hudSeOn : s.hudSeOff;
    this.hudSeBtn.classList.toggle('active', seOn);
    this.hudSeBtn.classList.toggle('muted', !seOn);

    this.pauseSeBtn.textContent = seOn ? s.pauseSeOn : s.pauseSeOff;
    this.pauseSeBtn.classList.toggle('active', seOn);
    this.pauseSeBtn.classList.toggle('muted', !seOn);
  }

  private handleBgmVolumeInput(rawValue: string, persist: boolean): void {
    const pct = Math.max(0, Math.min(100, Math.round(Number(rawValue))));
    this.game.sound.setBgmVolume(pct / 100, persist);
    this.hudBgmVolumeSlider.value = String(pct);
    this.hudBgmVolumeValue.textContent = `${pct}%`;
    this.pauseBgmVolumeSlider.value = String(pct);
    this.pauseBgmVolumeValue.textContent = `${pct}%`;
  }

  private handleBgmSelectionChange(rawValue: string): void {
    const selection: BgmSelection =
      rawValue === 'off' ? 'off' : isBgmTrackId(rawValue) ? rawValue : 'off';
    const meta = this.game.sound.setBgmSelection(selection);
    this.game.sound.playUi();
    this.updateAudioButtons();
    const s = t(this.currentLang);
    if (meta) {
      const label = BGM_TRACK_LABELS[this.currentLang][meta.id]?.label ?? meta.label;
      this.showToast(s.toastBgmSelected(label));
    } else {
      this.showToast(s.toastBgmOff);
    }
  }

  private bindControls(): void {
    // Language toggle buttons (title screen & pause modal)
    this.langButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.langBtn;
        const nextLang: Language = raw === 'en' ? 'en' : raw === 'fr' ? 'fr' : 'ja';
        this.game.sound.playUi();
        setLanguage(nextLang);
      });
    });

    // HUD compact flag toggle button
    this.hudLangBtn.addEventListener('click', () => {
      this.game.sound.playUi();
      toggleLanguage();
    });

    // Theme selector cards
    document.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.theme as GlobeTheme;
        this.game.sound.playUi();
        this.game.setConfig({ theme });
      });
    });

    // Subdivision method selector cards (direct buttons + "Other" dropdown)
    document.querySelectorAll<HTMLButtonElement>('[data-subdivision]').forEach((btn) => {
      const raw = btn.dataset.subdivision;
      if (raw === 'any') {
        btn.addEventListener('click', () => {
          this.closeSubdivisionDropdown();
          this.game.sound.playUi();
          this.hideInfoTooltip(undefined, true);
          this.subdivisionSelectionMode = 'any';
          const snap = this.game.getSnapshot();
          this.syncState(snap);
        });
        return;
      }
      const subdivisionMethod = raw as SubdivisionMethod;
      const getDualInfo = () => getLocalizedSubdivisionDualInfo(subdivisionMethod, this.currentLang);
      if (getDualInfo()) {
        btn.appendChild(this.createPieceInfoBadge(btn, getDualInfo, subdivisionMethod));
      }
      btn.addEventListener('click', () => {
        const wasActive = btn.classList.contains('active');
        this.closeSubdivisionDropdown();
        this.game.sound.playUi();
        if (wasActive && getDualInfo()) {
          this.togglePinnedInfoTooltip(btn, getDualInfo, subdivisionMethod);
          return;
        }
        this.hideInfoTooltip(undefined, true);
        this.subdivisionSelectionMode = subdivisionMethod;
        this.game.setConfig({ subdivisionMethod });
      });
    });

    const getActiveOtherSubdivision = (): SubdivisionMethod | null => {
      if (this.subdivisionSelectionMode === 'any') return null;
      const current = this.game.getSnapshot().subdivisionMethod;
      return OTHER_SUBDIVISION_METHODS.includes(current) ? current : null;
    };
    const getActiveOtherDualInfo = (): string | null => {
      const method = getActiveOtherSubdivision();
      return method ? getLocalizedSubdivisionDualInfo(method, this.currentLang) : null;
    };
    const otherBadge = this.createPieceInfoBadge(
      this.otherSubdivisionCardEl,
      getActiveOtherDualInfo,
      getActiveOtherSubdivision,
    );
    otherBadge.id = 'other-subdivisions-info-btn';
    otherBadge.classList.add('hidden');
    this.otherSubdivisionInfoBadgeEl = otherBadge;
    this.otherSubdivisionCardEl.appendChild(otherBadge);

    this.otherSubdivisionCardEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.sound.playUi();
      this.toggleSubdivisionDropdown(this.otherSubdivisionCardEl);
    });

    // Game option single toggle buttons (Time Attack ON/OFF & Hints ON/OFF)
    this.timeAttackToggleBtn.addEventListener('click', () => {
      const snap = this.game.getSnapshot();
      const nextMode: GameMode = snap.mode === 'timeattack' ? 'relax' : 'timeattack';
      this.game.sound.playUi();
      this.game.setConfig({ mode: nextMode });
    });

    this.hintToggleBtn.addEventListener('click', () => {
      const snap = this.game.getSnapshot();
      this.game.sound.playUi();
      this.game.setConfig({ hintEnabled: !snap.hintEnabled });
    });

    // Start CTA
    this.startBtn.addEventListener('click', () => {
      if (this.startBtn.dataset.gate === 'loading') return;
      this.game.startGame();
    });

    this.resumeSavedBtn.addEventListener('click', () => {
      if (this.resumeSavedBtn.dataset.gate === 'loading') return;
      this.game.resumeSavedGame();
    });

    // HUD buttons
    this.hudRotationBtn.addEventListener('click', () => {
      const next = this.game.toggleRotationMode();
      const s = t(this.currentLang);
      this.showToast(next === 'free' ? s.toastRotationFree : s.toastRotationOrbit);
    });

    this.hudLevelNorthBtn.addEventListener('click', () => {
      this.game.levelNorth();
    });

    this.pauseRotationButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.rotationMode === 'orbit' ? 'orbit' : 'free';
        this.game.sound.playUi();
        this.game.setRotationMode(mode);
      });
    });

    this.pauseTrayTouchButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode: TrayTouchMode =
          btn.dataset.trayTouchMode === 'standard' ? 'standard' : 'two_finger_scroll';
        this.game.sound.playUi();
        this.game.setTrayTouchMode(mode);
      });
    });

    this.hudHintBtn.addEventListener('click', () => {
      const enabled = this.game.toggleHint();
      const s = t(this.currentLang);
      this.showToast(enabled ? s.toastHintOn : s.toastHintOff);
    });

    this.hudFocusBtn.addEventListener('click', () => {
      this.game.focusHintForSelected();
    });

    this.hudBgmSelect.addEventListener('change', () => {
      this.handleBgmSelectionChange(this.hudBgmSelect.value);
    });

    this.pauseBgmSelect.addEventListener('change', () => {
      this.handleBgmSelectionChange(this.pauseBgmSelect.value);
    });

    // Real-time BGM volume sliders (HUD & pause menu)
    this.hudBgmVolumeSlider.addEventListener('input', () => {
      this.handleBgmVolumeInput(this.hudBgmVolumeSlider.value, false);
    });
    this.hudBgmVolumeSlider.addEventListener('change', () => {
      this.handleBgmVolumeInput(this.hudBgmVolumeSlider.value, true);
    });
    this.pauseBgmVolumeSlider.addEventListener('input', () => {
      this.handleBgmVolumeInput(this.pauseBgmVolumeSlider.value, false);
    });
    this.pauseBgmVolumeSlider.addEventListener('change', () => {
      this.handleBgmVolumeInput(this.pauseBgmVolumeSlider.value, true);
    });

    this.hudSeBtn.addEventListener('click', () => {
      const seOn = this.game.sound.toggleSe();
      if (seOn) this.game.sound.playUi();
      this.updateAudioButtons();
      const s = t(this.currentLang);
      this.showToast(seOn ? s.toastSeOn : s.toastSeOff);
    });

    this.pauseSeBtn.addEventListener('click', () => {
      const seOn = this.game.sound.toggleSe();
      if (seOn) this.game.sound.playUi();
      this.updateAudioButtons();
      const s = t(this.currentLang);
      this.showToast(seOn ? s.toastSeOn : s.toastSeOff);
    });

    this.pauseFocusBtn.addEventListener('click', () => {
      this.game.sound.playUi();
      this.game.resume();
      this.game.focusHintForSelected();
    });

    this.pauseHintButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextEnabled = btn.dataset.pauseHint === 'on';
        const snap = this.game.getSnapshot();
        if (snap.hintEnabled === nextEnabled) return;
        this.game.sound.playUi();
        const enabled = this.game.toggleHint();
        const s = t(this.currentLang);
        this.showToast(enabled ? s.toastHintOn : s.toastHintOff);
      });
    });

    this.pauseHintFeatureButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.hintFeature;
        if (
          raw !== 'gridLines' &&
          raw !== 'coreHighlight' &&
          raw !== 'proximityGlow' &&
          raw !== 'answerButton'
        ) {
          return;
        }
        this.game.sound.playUi();
        this.game.toggleHintFeature(raw as HintFeatureKey);
      });
    });

    this.pausePlacedBordersButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextShow = btn.dataset.pausePlacedBorders === 'on';
        const snap = this.game.getSnapshot();
        if (snap.showPlacedBorders === nextShow) return;
        this.game.sound.playUi();
        this.game.setShowPlacedBorders(nextShow);
        const s = t(this.currentLang);
        this.showToast(nextShow ? s.toastPlacedBordersOn : s.toastPlacedBordersOff);
      });
    });

    this.pauseLandmarkModeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.landmarkMode;
        const mode: LandmarkToastMode =
          raw === 'all' || raw === 'off' ? raw : 'single';
        const snap = this.game.getSnapshot();
        if (snap.landmarkToastMode === mode) return;
        this.game.sound.playUi();
        this.game.setLandmarkToastMode(mode);
      });
    });

    this.pauseLandmarkFontButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.landmarkFont;
        const size: LandmarkFontSize =
          raw === 'small' || raw === 'large' ? raw : 'medium';
        const snap = this.game.getSnapshot();
        if (snap.landmarkFontSize === size) return;
        this.game.sound.playUi();
        this.game.setLandmarkFontSize(size);
      });
    });

    this.pauseLevelNorthBtn.addEventListener('click', () => {
      this.game.sound.playUi();
      this.game.resume();
      this.game.levelNorth();
    });

    this.hudMenuBtn.addEventListener('click', () => {
      this.closeAdjustPanel();
      this.game.sound.playUi();
      this.game.pause();
    });

    // Collapsible bottom-right globe adjustment slider popover
    this.globeAdjustWrap.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.hudAdjustBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.sound.playUi();
      this.toggleAdjustPanel();
    });

    // Real-time base globe contrast slider (HUD & unified Menu)
    const handleContrastInput = (rawValue: string, persist: boolean) => {
      const pct = Math.max(0, Math.min(100, Math.round(Number(rawValue))));
      this.hudContrastSlider.value = String(pct);
      this.hudContrastValue.textContent = `${pct}%`;
      this.pauseContrastSlider.value = String(pct);
      this.pauseContrastValue.textContent = `${pct}%`;
      this.game.setBaseContrast(pct / 100, persist);
    };
    this.hudContrastSlider.addEventListener('input', () => {
      handleContrastInput(this.hudContrastSlider.value, false);
    });
    this.hudContrastSlider.addEventListener('change', () => {
      handleContrastInput(this.hudContrastSlider.value, true);
    });
    this.pauseContrastSlider.addEventListener('input', () => {
      handleContrastInput(this.pauseContrastSlider.value, false);
    });
    this.pauseContrastSlider.addEventListener('change', () => {
      handleContrastInput(this.pauseContrastSlider.value, true);
    });

    // Real-time base globe blur slider (HUD & unified Menu)
    const handleBlurInput = (rawValue: string, persist: boolean) => {
      const pct = Math.max(0, Math.min(100, Math.round(Number(rawValue))));
      this.hudBlurSlider.value = String(pct);
      this.hudBlurValue.textContent = `${pct}%`;
      this.pauseBlurSlider.value = String(pct);
      this.pauseBlurValue.textContent = `${pct}%`;
      this.game.setBaseBlur(pct / 100, persist);
    };
    this.hudBlurSlider.addEventListener('input', () => {
      handleBlurInput(this.hudBlurSlider.value, false);
    });
    this.hudBlurSlider.addEventListener('change', () => {
      handleBlurInput(this.hudBlurSlider.value, true);
    });
    this.pauseBlurSlider.addEventListener('input', () => {
      handleBlurInput(this.pauseBlurSlider.value, false);
    });
    this.pauseBlurSlider.addEventListener('change', () => {
      handleBlurInput(this.pauseBlurSlider.value, true);
    });

    const handleBlurModeChange = (rawValue: string) => {
      const mode: BaseBlurMode =
        rawValue === 'standard' || rawValue === 'luma_preserve' || rawValue === 'box'
          ? rawValue
          : 'gaussian';
      this.hudBlurModeSelect.value = mode;
      this.pauseBlurModeSelect.value = mode;
      this.game.sound.playUi();
      this.game.setBaseBlurMode(mode, true);
    };
    this.hudBlurModeSelect.addEventListener('change', () => {
      handleBlurModeChange(this.hudBlurModeSelect.value);
    });
    this.pauseBlurModeSelect.addEventListener('change', () => {
      handleBlurModeChange(this.pauseBlurModeSelect.value);
    });

    // Real-time base globe saturation slider (HUD & unified Menu)
    const handleSaturationInput = (rawValue: string, persist: boolean) => {
      const pct = Math.max(0, Math.min(100, Math.round(Number(rawValue))));
      this.hudSaturationSlider.value = String(pct);
      this.hudSaturationValue.textContent = `${pct}%`;
      this.pauseSaturationSlider.value = String(pct);
      this.pauseSaturationValue.textContent = `${pct}%`;
      this.game.setBaseSaturation(pct / 100, persist);
    };
    this.hudSaturationSlider.addEventListener('input', () => {
      handleSaturationInput(this.hudSaturationSlider.value, false);
    });
    this.hudSaturationSlider.addEventListener('change', () => {
      handleSaturationInput(this.hudSaturationSlider.value, true);
    });
    this.pauseSaturationSlider.addEventListener('input', () => {
      handleSaturationInput(this.pauseSaturationSlider.value, false);
    });
    this.pauseSaturationSlider.addEventListener('change', () => {
      handleSaturationInput(this.pauseSaturationSlider.value, true);
    });

    // Tray zoom toggle button
    this.trayZoomBtn.addEventListener('click', () => {
      this.trayZoomed = !this.trayZoomed;
      this.game.sound.playUi();
      this.updateTrayZoomUI();
    });

    // Tray filter pills
    this.filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeFilter = (btn.dataset.filter as TrayFilter) || 'all';
        this.game.sound.playUi();
        this.updateFilterPills();
        this.trayGrid.scrollTop = 0;
        this.renderTray();
      });
    });

    // Two-finger tray scroll (when trayTouchMode === 'two_finger_scroll')
    this.trayGrid.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType !== 'touch') return;
        this.trayActiveTouchPointers.add(e.pointerId);
        if (
          this.trayTouchMode === 'two_finger_scroll' &&
          this.trayActiveTouchPointers.size >= 2
        ) {
          this.trayTwoFingerActive = true;
          this.game.cancelActiveDrag();
        }
      },
      { capture: true },
    );

    const onTrayTouchPointerEnd = (e: PointerEvent) => {
      if (this.trayActiveTouchPointers.delete(e.pointerId)) {
        if (this.trayActiveTouchPointers.size === 0) {
          this.trayTwoFingerActive = false;
        }
      }
    };
    window.addEventListener('pointerup', onTrayTouchPointerEnd);
    window.addEventListener('pointercancel', onTrayTouchPointerEnd);

    this.trayGrid.addEventListener(
      'touchstart',
      (e) => {
        if (this.trayTouchMode !== 'two_finger_scroll') return;
        if (e.touches.length >= 2) {
          e.preventDefault();
          this.trayTwoFingerActive = true;
          this.trayTwoFingerLastY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          this.game.cancelActiveDrag();
        }
      },
      { passive: false },
    );

    this.trayGrid.addEventListener(
      'touchmove',
      (e) => {
        if (this.trayTouchMode !== 'two_finger_scroll') return;
        if (e.touches.length >= 2) {
          e.preventDefault();
          const avgY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          if (!this.trayTwoFingerActive) {
            this.trayTwoFingerActive = true;
            this.trayTwoFingerLastY = avgY;
            this.game.cancelActiveDrag();
            return;
          }
          const dy = avgY - this.trayTwoFingerLastY;
          this.trayTwoFingerLastY = avgY;
          this.trayGrid.scrollTop -= dy;
        } else if (this.trayTwoFingerActive) {
          e.preventDefault();
        }
      },
      { passive: false },
    );

    const onTrayTouchEnd = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        this.trayTwoFingerLastY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      } else if (e.touches.length === 0) {
        this.trayTwoFingerActive = false;
      }
    };
    this.trayGrid.addEventListener('touchend', onTrayTouchEnd);
    this.trayGrid.addEventListener('touchcancel', onTrayTouchEnd);

    // Pause modal buttons
    document.getElementById('btn-resume')?.addEventListener('click', () => {
      this.game.sound.playUi();
      this.game.resume();
    });
    document.getElementById('btn-restart')?.addEventListener('click', () => {
      this.game.restartGame();
    });
    document.getElementById('btn-back-title')?.addEventListener('click', () => {
      this.game.returnToTitle();
    });

    // Click toast to dismiss immediately (along with any active landmark red arrow)
    this.toastEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.toastEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.toastEl.classList.contains('visible')) return;
      this.game.sound.playUi();
      this.dismissToast();
    });

    this.landmarkCloseAllBtnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.landmarkCloseAllBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.sound.playUi();
      this.dismissAllLandmarkToasts();
    });

    // Tap/click open info tooltip to close it
    this.infoTooltipEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.infoTooltipEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.infoTooltipEl.classList.contains('visible')) return;
      this.game.sound.playUi();
      this.hideInfoTooltip(undefined, true);
    });

    // Prevent pointerdown inside dropdown menus from bubbling to canvas
    this.pieceDropdownMenuEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.variationDropdownMenuEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.subdivisionDropdownMenuEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });

    // Close adjust slider popover immediately when interacting outside it
    document.addEventListener('pointerdown', (e) => {
      if (!this.adjustPanelOpen) return;
      const target = e.target as Node | null;
      if (!target || !this.globeAdjustWrap.contains(target)) {
        this.closeAdjustPanel();
      }
    });

    // Close pinned info tooltip and dropdowns when tapping/clicking elsewhere
    document.addEventListener('click', (e) => {
      const target = e.target as Node | null;
      if (this.pieceDropdownOpen) {
        if (
          !target ||
          (!this.pieceDropdownMenuEl.contains(target) && !this.pieceDropdownAnchor?.contains(target))
        ) {
          this.closePieceDropdown();
        }
      }
      if (this.variationDropdownOpen) {
        if (
          !target ||
          (!this.variationDropdownMenuEl.contains(target) &&
            !this.variationDropdownAnchor?.contains(target))
        ) {
          this.closeVariationDropdown();
        }
      }
      if (this.subdivisionDropdownOpen) {
        if (
          !target ||
          (!this.subdivisionDropdownMenuEl.contains(target) &&
            !this.subdivisionDropdownAnchor?.contains(target))
        ) {
          this.closeSubdivisionDropdown();
        }
      }
      if (!this.infoTooltipPinned || !this.infoTooltipEl.classList.contains('visible')) return;
      if (target && (this.infoTooltipEl.contains(target) || this.activeInfoAnchor?.contains(target))) {
        return;
      }
      this.hideInfoTooltip(undefined, true);
    });

    this.titleOverlay.querySelector('.title-panel')?.addEventListener(
      'scroll',
      () => {
        if (this.pieceDropdownOpen) {
          this.closePieceDropdown();
        }
        if (this.variationDropdownOpen) {
          this.closeVariationDropdown();
        }
        if (this.subdivisionDropdownOpen) {
          this.closeSubdivisionDropdown();
        }
        if (this.infoTooltipEl.classList.contains('visible')) {
          this.hideInfoTooltip(undefined, true);
        }
      },
      { passive: true },
    );

    // Tap top marquee ticker to advance to next tip immediately
    this.titleTipTickerEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.titleTipTickerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.titleTipsActive) return;
      this.game.sound.playUi();
      this.appendTitleTip();
      this.resetTitleTipInterval();
    });

    window.addEventListener('resize', () => {
      if (this.pieceDropdownOpen) {
        this.closePieceDropdown();
      }
      if (this.variationDropdownOpen) {
        this.closeVariationDropdown();
      }
      if (this.subdivisionDropdownOpen) {
        this.closeSubdivisionDropdown();
      }
      if (this.infoTooltipEl.classList.contains('visible')) {
        this.hideInfoTooltip(undefined, true);
      }
      if (this.titleTipsActive) {
        this.updateTitleTipLayoutMode();
        this.pruneOverflowingTitleTips();
      }
    });

    // Keyboard Escape to close dropdown, tooltip, adjust popover, or toggle pause
    // Custom Subdivision Modal controls
    const updateCustomMultiplier = (raw: number, syncInput: boolean) => {
      const spec = getCustomSubdivisionSpec(this.customSplitMethod);
      const clamped = Math.max(
        spec.minMultiplier,
        Math.min(spec.maxMultiplier, Number.isFinite(raw) ? Math.round(raw) : spec.minMultiplier),
      );
      this.customSplitMultiplier = clamped;
      this.customSplitSliderEl.value = String(clamped);
      if (syncInput) {
        this.customSplitNumberEl.value = String(clamped);
      }
      this.syncCustomSplitPreview();
    };
    this.customSplitSliderEl.addEventListener('input', () => {
      updateCustomMultiplier(Number(this.customSplitSliderEl.value), true);
    });
    this.customSplitNumberEl.addEventListener('input', () => {
      const raw = Number(this.customSplitNumberEl.value);
      if (Number.isFinite(raw) && raw >= 1) {
        updateCustomMultiplier(raw, false);
      }
    });
    this.customSplitNumberEl.addEventListener('change', () => {
      updateCustomMultiplier(Number(this.customSplitNumberEl.value), true);
    });
    this.customSplitNumberEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        updateCustomMultiplier(Number(this.customSplitNumberEl.value), true);
        this.customSplitApplyBtn.click();
      }
    });
    this.customSplitCancelBtn.addEventListener('click', () => {
      this.game.sound.playUi();
      this.closeCustomSplitModal();
    });
    this.customSplitApplyBtn.addEventListener('click', () => {
      updateCustomMultiplier(Number(this.customSplitNumberEl.value), true);
      const nextCount = getPieceCountForMultiplier(
        this.customSplitMethod,
        this.customSplitMultiplier,
      );
      this.lastDropdownPieceCount.set(this.customSplitMethod, nextCount);
      this.game.sound.playUi();
      this.closeCustomSplitModal();
      this.game.setConfig({ pieceCount: nextCount });
    });
    this.customSplitOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.customSplitOverlayEl) {
        this.closeCustomSplitModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.customSplitOpen) {
          this.closeCustomSplitModal();
          return;
        }
        if (this.adjustPanelOpen) {
          this.closeAdjustPanel();
          this.hudAdjustBtn.focus();
          return;
        }
        if (this.infoTooltipEl.classList.contains('visible')) {
          this.hideInfoTooltip(undefined, true);
          return;
        }
        if (this.pieceDropdownOpen) {
          this.closePieceDropdown();
          this.pieceDropdownAnchor?.focus();
          return;
        }
        if (this.variationDropdownOpen) {
          this.closeVariationDropdown();
          this.variationDropdownAnchor?.focus();
          return;
        }
        if (this.subdivisionDropdownOpen) {
          this.closeSubdivisionDropdown();
          this.subdivisionDropdownAnchor?.focus();
          return;
        }
        const snap = this.game.getSnapshot();
        if (snap.uiScreen === 'playing') this.game.pause();
        else if (snap.uiScreen === 'paused') this.game.resume();
      }
    });
  }

  private bindGameEvents(): void {
    this.game.on('ready', () => {
      this.startBtn.dataset.gate = 'ready';
      this.startBtn.disabled = false;
      this.startBtn.textContent = t(this.currentLang).startReady;
      this.resumeSavedBtn.dataset.gate = 'ready';
      this.resumeSavedBtn.disabled = false;
      this.renderResumeSavedButton();
      this.updateAudioButtons();
    });

    this.game.on('savedProgressChanged', () => {
      this.renderResumeSavedButton();
    });

    this.game.on('stateChange', (snap) => {
      this.syncState(snap);
    });

    this.game.on('piecesChanged', (pieces) => {
      this.allPieces = pieces;
      this.renderTray();
    });

    this.game.on('dragUpdate', (drag) => {
      this.applyDragVisual(drag);
    });

    this.game.on('toast', (msg) => {
      this.showToast(msg);
    });

    this.game.on('landmarkToasts', (landmarks) => {
      this.showLandmarkToasts(landmarks);
    });

    this.game.on('dismissLandmarkToast', () => {
      this.clearLandmarkToasts();
    });
  }

  private renderResumeSavedButton(): void {
    const saved = this.game.getSavedProgress();
    if (!saved) {
      this.resumeSavedBtn.classList.add('hidden');
      return;
    }
    const lang = this.currentLang;
    const s = t(lang);
    const themeText = getLocalizedThemeText(saved.config.theme, lang);
    const variText = getLocalizedVariationText(saved.config.theme, saved.config.variation, lang);
    this.resumeSavedTitleEl.textContent = s.resumeSavedTitle;
    this.resumeSavedMetaEl.textContent = s.resumeSavedMeta(
      themeText.label,
      variText.label,
      saved.placedPieceIds.length,
      saved.config.pieceCount,
      formatTime(saved.elapsedSeconds),
    );
    this.resumeSavedBtn.classList.remove('hidden');
  }

  private syncThemeLabels(theme: GlobeTheme, variation: GlobeVariation): void {
    const filterLabels = getLocalizedFilterLabels(theme, variation, this.currentLang);
    this.filterButtons.forEach((btn) => {
      const f = (btn.dataset.filter as TrayFilter) || 'all';
      btn.textContent = filterLabels[f];
    });
  }

  private syncState(snap: GameStateSnapshot): void {
    const lang = this.currentLang;
    const s = t(lang);
    const isPlayingLayout = snap.uiScreen === 'playing' || snap.uiScreen === 'paused';
    const layoutChanged = this.appEl.classList.contains('is-playing') !== isPlayingLayout;
    this.appEl.classList.toggle('is-playing', isPlayingLayout);

    // Toggle screen overlays & docked tray
    this.titleOverlay.classList.toggle('hidden', snap.uiScreen !== 'title');
    this.hudOverlay.classList.toggle('hidden', !isPlayingLayout);
    this.pieceTrayEl.classList.toggle('hidden', !isPlayingLayout);
    this.pauseOverlay.classList.toggle('hidden', snap.uiScreen !== 'paused');

    if (snap.uiScreen === 'title') {
      this.startTitleTips();
    } else {
      this.closePieceDropdown();
      this.closeVariationDropdown();
      this.closeSubdivisionDropdown();
      this.hideInfoTooltip(undefined, true);
      this.stopTitleTips();
    }

    if (!isPlayingLayout) {
      this.closeAdjustPanel();
      this.hideDragGhost();
      this.dismissToast();
    } else if (snap.uiScreen === 'paused') {
      this.closeAdjustPanel();
    }

    if (layoutChanged) {
      this.game.handleResize();
    }

    const themeChanged = this.activeTheme !== snap.theme || this.activeVariation !== snap.variation;
    const completedChanged = this.wasCompleted !== snap.completed;
    this.activeTheme = snap.theme;
    this.activeVariation = snap.variation;
    this.wasCompleted = snap.completed;
    this.syncThemeLabels(snap.theme, snap.variation);
    if (themeChanged || completedChanged) {
      this.renderTray();
    }

    const themeText = getLocalizedThemeText(snap.theme, lang);

    // Sync title setup selections
    document.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.theme === snap.theme);
    });

    this.renderVariationCards(snap.theme, snap.variation);
    const showGeoidTestPanel =
      snap.uiScreen === 'title' &&
      snap.theme === 'earth' &&
      snap.variation === 'geoid';
    if (this.geoidTestPanelEl) {
      this.geoidTestPanelEl.classList.toggle('hidden', !showGeoidTestPanel);
      if (showGeoidTestPanel) {
        this.syncGeoidTestUI();
      }
    }

    const selectionMode: SubdivisionSelectionMode =
      this.subdivisionSelectionMode === 'any' ? 'any' : snap.subdivisionMethod;
    document.querySelectorAll<HTMLButtonElement>('[data-subdivision]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.subdivision === selectionMode);
    });
    this.renderSubdivisionDropdown(selectionMode);

    this.renderPieceCountCards(selectionMode, snap.subdivisionMethod, snap.pieceCount);

    const isTimeAttack = snap.mode === 'timeattack';
    this.timeAttackToggleBtn.classList.toggle('active', isTimeAttack);
    this.timeAttackToggleBtn.setAttribute('aria-pressed', isTimeAttack ? 'true' : 'false');
    this.timeAttackToggleStateEl.textContent = isTimeAttack ? s.hintOnShort : s.hintOffShort;

    this.hintToggleBtn.classList.toggle('active', snap.hintEnabled);
    this.hintToggleBtn.setAttribute('aria-pressed', snap.hintEnabled ? 'true' : 'false');
    this.hintToggleStateEl.textContent = snap.hintEnabled ? s.hintOnShort : s.hintOffShort;

    if (snap.bestTimeSeconds !== null) {
      this.bestTimePreview.textContent = s.bestTimePreview(
        themeText.label,
        snap.pieceCount,
        formatTime(snap.bestTimeSeconds),
      );
      this.bestTimePreview.classList.remove('hidden');
    } else {
      this.bestTimePreview.classList.add('hidden');
    }

    // Sync integrated tray progress
    const isComplete = snap.completed || (snap.totalPieces > 0 && snap.placedCount >= snap.totalPieces);
    this.trayCountEl.textContent = isComplete
      ? s.trayComplete
      : `${snap.placedCount} / ${snap.totalPieces}`;
    this.trayProgressEl.classList.toggle('is-complete', isComplete);
    const pct = snap.totalPieces > 0 ? (snap.placedCount / snap.totalPieces) * 100 : 0;
    this.hudProgressBar.style.width = `${pct.toFixed(1)}%`;

    const showTimer = snap.mode === 'timeattack';
    this.hudTimerWrap.classList.toggle('hidden', !showTimer);
    if (this.hudStatsEl) {
      this.hudStatsEl.classList.toggle('hidden', !showTimer);
    }
    if (showTimer) {
      this.hudTimerText.textContent = formatTime(snap.elapsedSeconds);
    }

    this.hudRotationBtn.textContent =
      snap.rotationMode === 'free' ? s.hudRotationFree : s.hudRotationOrbit;
    this.hudRotationBtn.classList.toggle('active', snap.rotationMode === 'free');
    this.hudLevelNorthBtn.classList.toggle('hidden', snap.rotationMode !== 'free');
    this.pauseLevelNorthBtn.classList.toggle('hidden', snap.rotationMode !== 'free');

    this.pauseRotationButtons.forEach((btn) => {
      const isActive = btn.dataset.rotationMode === snap.rotationMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    this.pauseRotationDesc.textContent =
      snap.rotationMode === 'free' ? s.pauseRotationDescFree : s.pauseRotationDescOrbit;

    this.trayTouchMode = snap.trayTouchMode;
    const isTwoFingerScroll = snap.trayTouchMode === 'two_finger_scroll';
    this.trayGrid.classList.toggle('tray-two-finger-scroll', isTwoFingerScroll);
    if (!isTwoFingerScroll) {
      this.trayTwoFingerActive = false;
    }
    this.pauseTrayTouchButtons.forEach((btn) => {
      const isActive = btn.dataset.trayTouchMode === snap.trayTouchMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    this.pauseTrayTouchDesc.textContent = isTwoFingerScroll
      ? s.pauseTrayTouchDescTwoFinger
      : s.pauseTrayTouchDescStandard;

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (snap.rotationMode === 'free') {
      this.hudControlHint.textContent = isCoarse
        ? s.controlHintFreeCoarse
        : s.controlHintFreeFine;
    } else {
      this.hudControlHint.textContent = isCoarse
        ? s.controlHintOrbitCoarse
        : s.controlHintOrbitFine;
    }

    this.hudHintBtn.classList.toggle('active', snap.hintEnabled);
    this.hudHintBtn.textContent = snap.hintEnabled ? s.hudHintOn : s.hudHintOff;
    this.pauseHintButtons.forEach((btn) => {
      const isActive = (btn.dataset.pauseHint === 'on') === snap.hintEnabled;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    this.pauseHintDetailsWrap.classList.toggle('hidden', !snap.hintEnabled);
    this.pauseHintFeatureButtons.forEach((btn) => {
      const f = btn.dataset.hintFeature;
      const isActive =
        f === 'gridLines'
          ? snap.hintGridLines
          : f === 'coreHighlight'
            ? snap.hintCoreHighlight
            : f === 'proximityGlow'
              ? snap.hintProximityGlow
              : snap.hintAnswerButton;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    this.pausePlacedBordersButtons.forEach((btn) => {
      const isActive = (btn.dataset.pausePlacedBorders === 'on') === snap.showPlacedBorders;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    this.pauseLandmarkModeButtons.forEach((btn) => {
      const isActive = btn.dataset.landmarkMode === snap.landmarkToastMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    this.pauseLandmarkFontWrap.classList.toggle('hidden', snap.landmarkToastMode === 'off');
    this.pauseLandmarkFontButtons.forEach((btn) => {
      const isActive = btn.dataset.landmarkFont === snap.landmarkFontSize;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    this.landmarkToastListEl.dataset.fontSize = snap.landmarkFontSize;
    const showAnswerBtn = snap.hintEnabled && snap.hintAnswerButton && !snap.completed;
    this.hudFocusBtn.classList.toggle('hidden', !showAnswerBtn);
    this.pauseFocusBtn.classList.toggle('hidden', !showAnswerBtn);

    const contrastPct = Math.round(Math.max(0, Math.min(1, snap.baseContrast)) * 100);
    if (this.hudContrastSlider.value !== String(contrastPct)) {
      this.hudContrastSlider.value = String(contrastPct);
    }
    this.hudContrastValue.textContent = `${contrastPct}%`;
    if (this.pauseContrastSlider.value !== String(contrastPct)) {
      this.pauseContrastSlider.value = String(contrastPct);
    }
    this.pauseContrastValue.textContent = `${contrastPct}%`;

    const blurPct = Math.round(Math.max(0, Math.min(1, snap.baseBlur)) * 100);
    if (this.hudBlurSlider.value !== String(blurPct)) {
      this.hudBlurSlider.value = String(blurPct);
    }
    this.hudBlurValue.textContent = `${blurPct}%`;
    if (this.pauseBlurSlider.value !== String(blurPct)) {
      this.pauseBlurSlider.value = String(blurPct);
    }
    this.pauseBlurValue.textContent = `${blurPct}%`;

    const blurMode = snap.baseBlurMode ?? 'gaussian';
    if (this.hudBlurModeSelect.value !== blurMode) {
      this.hudBlurModeSelect.value = blurMode;
    }
    if (this.pauseBlurModeSelect.value !== blurMode) {
      this.pauseBlurModeSelect.value = blurMode;
    }

    const satPct = Math.round(Math.max(0, Math.min(1, snap.baseSaturation)) * 100);
    if (this.hudSaturationSlider.value !== String(satPct)) {
      this.hudSaturationSlider.value = String(satPct);
    }
    this.hudSaturationValue.textContent = `${satPct}%`;
    if (this.pauseSaturationSlider.value !== String(satPct)) {
      this.pauseSaturationSlider.value = String(satPct);
    }
    this.pauseSaturationValue.textContent = `${satPct}%`;

    // Highlight selected piece card in tray
    this.trayGrid.querySelectorAll<HTMLElement>('.piece-card').forEach((card) => {
      const pid = Number(card.dataset.pieceId);
      card.classList.toggle('selected', pid === snap.selectedPieceId);
    });
  }

  private updateFilterPills(): void {
    this.filterButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === this.activeFilter);
    });
  }

  private attachCardInteraction(card: HTMLButtonElement, piece: PieceInfo): void {
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        if (e.button !== 0) return;
        e.preventDefault();
        this.prepareDragGhost(piece.thumbnailUrl, false);
        this.game.beginTrayDrag(piece.id, e.pointerId, e.clientX, e.clientY, false);
        return;
      }

      const pointerId = e.pointerId;
      const isTouch = e.pointerType === 'touch';

      if (isTouch && this.trayTouchMode === 'two_finger_scroll') {
        if (this.trayTwoFingerActive || this.trayActiveTouchPointers.size >= 2) return;
        e.preventDefault();
        this.prepareDragGhost(piece.thumbnailUrl, true);
        this.game.beginTrayDrag(piece.id, pointerId, e.clientX, e.clientY, true);
        return;
      }

      const startX = e.clientX;
      const startY = e.clientY;
      let latestX = startX;
      let latestY = startY;
      let dragStarted = false;

      const startDrag = (cx: number, cy: number) => {
        if (dragStarted) return;
        dragStarted = true;
        cleanup();
        this.prepareDragGhost(piece.thumbnailUrl, isTouch);
        this.game.beginTrayDrag(piece.id, pointerId, cx, cy, isTouch);
      };

      const holdTimer = window.setTimeout(() => {
        startDrag(latestX, latestY);
      }, 220);

      const onMove = (me: PointerEvent) => {
        if (me.pointerId !== pointerId || dragStarted) return;
        latestX = me.clientX;
        latestY = me.clientY;
        const dx = me.clientX - startX;
        const dy = me.clientY - startY;
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);
        if (absDy > 10 && absDy > absDx * 1.2) {
          cleanup();
          return;
        }
        if (absDx > 8 && absDx > absDy) {
          me.preventDefault();
          startDrag(me.clientX, me.clientY);
        }
      };

      const onUp = (ue: PointerEvent) => {
        if (ue.pointerId !== pointerId) return;
        const wasStarted = dragStarted;
        cleanup();
        if (!wasStarted) {
          this.game.selectPiece(piece.id);
        }
      };

      const onCancel = (ce: PointerEvent) => {
        if (ce.pointerId !== pointerId) return;
        cleanup();
      };

      const cleanup = () => {
        window.clearTimeout(holdTimer);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
      };

      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    });
  }

  private renderTray(): void {
    const lang = this.currentLang;
    const s = t(lang);
    const prevScrollTop = this.trayGrid.scrollTop;
    const remaining = this.allPieces.filter((p) => !p.placed);
    const snap = this.game.getSnapshot();
    const isComplete = remaining.length === 0 && this.allPieces.length > 0;
    const totalCount = this.allPieces.length > 0 ? this.allPieces.length : snap.totalPieces;
    const placedCount = this.allPieces.length > 0 ? this.allPieces.length - remaining.length : snap.placedCount;
    this.trayCountEl.textContent = isComplete ? s.trayComplete : `${placedCount} / ${totalCount}`;
    this.trayProgressEl.classList.toggle('is-complete', isComplete);
    const pct = totalCount > 0 ? (placedCount / totalCount) * 100 : 0;
    this.hudProgressBar.style.width = `${pct.toFixed(1)}%`;

    const filtered =
      this.activeFilter === 'all'
        ? remaining
        : remaining.filter((p) => p.category === this.activeFilter);

    this.trayGrid.innerHTML = '';

    const themeText = getLocalizedThemeText(snap.theme, lang);
    const variText = getLocalizedVariationText(snap.theme, snap.variation, lang);
    const badgeLabels = getLocalizedBadgeLabels(snap.theme, snap.variation, lang);
    const subText = SUBDIVISION_TEXTS[lang][snap.subdivisionMethod] ?? SUBDIVISION_TEXTS[lang].octahedron;

    if (isComplete) {
      const card = document.createElement('div');
      card.className = 'tray-complete-card';

      const heading = document.createElement('h3');
      heading.className = 'victory-title';
      heading.textContent = s.completeHeading(themeText.label);
      card.appendChild(heading);

      if (snap.isNewBest) {
        const bestBadge = document.createElement('span');
        bestBadge.className = 'new-best-badge';
        bestBadge.textContent = s.completeNewBest;
        card.appendChild(bestBadge);
      }

      const stats = document.createElement('div');
      stats.className = 'stats-list';
      const themeDisplay =
        snap.variation === 'standard'
          ? themeText.label
          : lang !== 'ja'
            ? `${themeText.label} (${variText.label})`
            : `${themeText.label}（${variText.label}）`;
      const rows: Array<[string, string]> = [
        [s.completeStatTheme, themeDisplay],
        [s.completeStatSubdivision, subText.label],
        [s.completeStatPieces, s.pieceCountText(snap.pieceCount)],
        [s.completeStatMode, snap.mode === 'timeattack' ? s.modeTimeAttack : s.modeRelax],
      ];
      if (snap.mode === 'timeattack') {
        rows.push([s.completeStatTime, formatTime(snap.elapsedSeconds)]);
      }
      for (const [label, value] of rows) {
        const row = document.createElement('div');
        row.className = 'stat-row';
        const span = document.createElement('span');
        span.textContent = label;
        const strong = document.createElement('strong');
        strong.textContent = value;
        row.appendChild(span);
        row.appendChild(strong);
        stats.appendChild(row);
      }
      card.appendChild(stats);

      const actions = document.createElement('div');
      actions.className = 'tray-complete-actions';

      const playAgainBtn = document.createElement('button');
      playAgainBtn.type = 'button';
      playAgainBtn.className = 'cta-btn';
      playAgainBtn.textContent = s.completePlayAgain;
      playAgainBtn.addEventListener('click', () => {
        this.game.restartGame();
      });

      const titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'pill-btn';
      titleBtn.textContent = s.completeChangeSettings;
      titleBtn.addEventListener('click', () => {
        this.game.returnToTitle();
      });

      actions.appendChild(playAgainBtn);
      actions.appendChild(titleBtn);
      card.appendChild(actions);

      this.trayGrid.appendChild(card);
      return;
    }

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tray-empty';
      empty.textContent = s.trayEmpty;
      this.trayGrid.appendChild(empty);
      return;
    }

    const selectedId = this.game.getSnapshot().selectedPieceId;
    const frag = document.createDocumentFragment();

    for (const piece of filtered) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'piece-card';
      if (piece.id === selectedId) card.classList.add('selected');
      card.dataset.pieceId = String(piece.id);
      card.setAttribute('aria-label', s.trayPieceAria(piece.id + 1));

      const img = document.createElement('img');
      img.src = piece.thumbnailUrl;
      img.alt = '';
      img.draggable = false;

      const badge = document.createElement('span');
      badge.className = `piece-badge badge-${piece.category}`;
      badge.textContent = badgeLabels[piece.category];

      card.appendChild(img);
      card.appendChild(badge);
      this.attachCardInteraction(card, piece);

      frag.appendChild(card);
    }

    this.trayGrid.appendChild(frag);
    this.trayGrid.scrollTop = prevScrollTop;
  }

  private updateLandmarkToastContent(
    item: {
      landmark: GlobeLandmark;
      el: HTMLElement;
      linkEl: HTMLAnchorElement;
      linkTextEl: HTMLElement;
      linkBadgeEl: HTMLElement;
      bodyEl: HTMLElement;
    },
    lang: Language,
  ): void {
    const loc = getLocalizedLandmark(item.landmark, lang, this.activeVariation);
    const link = getLandmarkLink(item.landmark, lang);
    const closeTitle = t(lang).hudToastCloseTitle;

    item.el.title = closeTitle;
    item.linkEl.href = link.url;
    item.linkTextEl.textContent = `📍 ${loc.name}`;
    item.linkBadgeEl.textContent = link.kind === 'wikipedia' ? 'Wikipedia ↗' : 'Google ↗';
    item.linkEl.title =
      link.kind === 'wikipedia'
        ? lang === 'ja'
          ? `Wikipediaで「${link.label}」を開く`
          : lang === 'fr'
            ? `Ouvrir « ${link.label} » sur Wikipédia`
            : `Open "${link.label}" on Wikipedia`
        : lang === 'ja'
          ? `Googleで「${link.label}」を検索`
          : lang === 'fr'
            ? `Rechercher « ${link.label} » sur Google`
            : `Search "${link.label}" on Google`;
    item.bodyEl.textContent = loc.desc;
  }

  private updateLandmarkToastControls(): void {
    const count = this.activeLandmarkToasts.length;
    const isMulti = count > 1;
    this.landmarkToastListEl.classList.toggle('is-multi', isMulti);
    this.landmarkToastWrapEl.classList.toggle('hidden', count === 0);
    this.landmarkCloseAllBtnEl.classList.toggle('hidden', !isMulti);
  }

  private showLandmarkToasts(landmarks: GlobeLandmark[]): void {
    this.clearLandmarkToasts();
    if (landmarks.length === 0) return;

    const lang = this.currentLang;

    const frag = document.createDocumentFragment();
    for (const landmark of landmarks) {
      const el = document.createElement('div');
      el.className = 'hud-toast is-landmark visible';
      el.setAttribute('role', 'status');
      el.dataset.landmarkName = landmark.name;

      const titleEl = document.createElement('div');
      titleEl.className = 'hud-toast-title';
      // Title container holds the external link (and not the body text);
      // stop propagation here so clicking the link area never dismisses the toast.
      titleEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      titleEl.addEventListener('click', (e) => {
        e.stopPropagation();
      });

      const linkEl = document.createElement('a');
      linkEl.className = 'hud-toast-link';
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      linkEl.addEventListener('click', (e) => {
        e.stopPropagation();
      });

      const linkTextEl = document.createElement('span');
      linkTextEl.className = 'hud-toast-link-text';

      const linkBadgeEl = document.createElement('span');
      linkBadgeEl.className = 'hud-toast-link-badge';

      linkEl.appendChild(linkTextEl);
      linkEl.appendChild(document.createTextNode(' '));
      linkEl.appendChild(linkBadgeEl);
      titleEl.appendChild(linkEl);

      const bodyEl = document.createElement('div');
      bodyEl.className = 'hud-toast-body';

      el.appendChild(titleEl);
      el.appendChild(bodyEl);

      // Clicking anywhere on the toast outside the title/link container dismisses it
      // along with its corresponding 3D red arrow marker.
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (titleEl.contains(e.target as Node)) return;
        this.game.sound.playUi();
        this.dismissSingleLandmarkToast(landmark.name);
      });

      const item = { landmark, el, titleEl, linkEl, linkTextEl, linkBadgeEl, bodyEl };
      this.updateLandmarkToastContent(item, lang);
      this.activeLandmarkToasts.push(item);
      frag.appendChild(el);
    }

    this.landmarkToastListEl.appendChild(frag);
    this.updateLandmarkToastControls();
    this.toastStackEl.scrollTo({ top: 0 });
  }

  private dismissSingleLandmarkToast(landmarkName: string): void {
    const idx = this.activeLandmarkToasts.findIndex((item) => item.landmark.name === landmarkName);
    if (idx === -1) return;
    const [removed] = this.activeLandmarkToasts.splice(idx, 1);
    removed.el.remove();
    this.updateLandmarkToastControls();
    this.game.dismissLandmarkMarker(landmarkName);
  }

  private dismissAllLandmarkToasts(): void {
    this.clearLandmarkToasts();
    this.game.clearLandmarkMarkers();
  }

  private clearLandmarkToasts(): void {
    if (this.activeLandmarkToasts.length === 0 && this.landmarkToastListEl.childElementCount === 0) {
      this.updateLandmarkToastControls();
      return;
    }
    this.activeLandmarkToasts.length = 0;
    this.landmarkToastListEl.replaceChildren();
    this.updateLandmarkToastControls();
  }

  private showToast(payload: string | ToastPayload): void {
    const normalized: ToastPayload =
      typeof payload === 'string' ? { body: payload, kind: 'info' } : payload;

    this.toastEl.classList.remove('is-landmark');
    if (normalized.title) {
      this.toastTitleEl.textContent = normalized.title;
      this.toastTitleEl.classList.remove('hidden');
    } else {
      this.toastTitleEl.textContent = '';
      this.toastTitleEl.classList.add('hidden');
    }
    this.toastBodyEl.textContent = normalized.body;
    this.toastEl.classList.add('visible');

    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    this.toastTimeout = window.setTimeout(() => {
      this.dismissToast();
    }, 3200);
  }

  private dismissToast(): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    this.toastEl.classList.remove('visible');
  }

  private pickNextTitleTipIndex(): number {
    const tipCount = MENU_FEATURE_TIPS_BY_LANG[this.currentLang].length;
    if (this.titleTipBag.length === 0) {
      this.titleTipBag = Array.from({ length: tipCount }, (_, idx) => idx);
      for (let i = this.titleTipBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.titleTipBag[i], this.titleTipBag[j]] = [this.titleTipBag[j], this.titleTipBag[i]];
      }
      if (this.titleTipBag.length > 1 && this.titleTipBag[0] === this.lastTitleTipIndex) {
        const swapIdx = 1 + Math.floor(Math.random() * (this.titleTipBag.length - 1));
        [this.titleTipBag[0], this.titleTipBag[swapIdx]] = [
          this.titleTipBag[swapIdx],
          this.titleTipBag[0],
        ];
      }
    }
    const nextIdx = this.titleTipBag.shift() ?? 0;
    this.lastTitleTipIndex = nextIdx;
    return nextIdx;
  }

  private renderTipBody(container: HTMLElement, tip: MenuFeatureTip): void {
    container.innerHTML = '';
    container.appendChild(document.createTextNode(tip.body));
    if (tip.linkUrl) {
      const a = document.createElement('a');
      a.className = 'title-tip-link';
      a.href = tip.linkUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = tip.linkLabel ?? tip.linkUrl;
      a.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      a.addEventListener('click', (e) => {
        e.stopPropagation();
      });
      container.appendChild(document.createElement('br'));
      container.appendChild(a);
    }
  }

  private createTitleTipElement(tipIndex: number): HTMLElement {
    const s = t(this.currentLang);
    const tipsList = MENU_FEATURE_TIPS_BY_LANG[this.currentLang];
    const tip = tipsList[tipIndex] ?? tipsList[0];

    const aside = document.createElement('aside');
    aside.className = 'title-tip-toast';
    aside.dataset.tipIndex = String(tipIndex);
    aside.setAttribute('role', 'status');

    const header = document.createElement('div');
    header.className = 'title-tip-header';

    const badge = document.createElement('span');
    badge.className = 'title-tip-badge';
    badge.textContent = tip.badge;

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = 'title-tip-pin';
    pinBtn.setAttribute('aria-label', s.tipPinAria);
    pinBtn.setAttribute('aria-pressed', 'false');
    pinBtn.title = s.tipPinTitle;
    pinBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';

    header.appendChild(badge);
    header.appendChild(pinBtn);

    const titleEl = document.createElement('div');
    titleEl.className = 'title-tip-title';
    titleEl.textContent = tip.title;

    const bodyEl = document.createElement('div');
    bodyEl.className = 'title-tip-body';
    this.renderTipBody(bodyEl, tip);

    const footer = document.createElement('div');
    footer.className = 'title-tip-footer';
    const hint = document.createElement('span');
    hint.className = 'title-tip-hint';
    hint.textContent = s.tipClickMore;
    footer.appendChild(hint);

    aside.appendChild(header);
    aside.appendChild(titleEl);
    aside.appendChild(bodyEl);
    aside.appendChild(footer);

    aside.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    aside.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.titleTipsActive || aside.dataset.exiting) return;
      this.game.sound.playUi();
      this.appendTitleTip();
      this.resetTitleTipInterval();
    });

    pinBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (aside.dataset.exiting) return;
      const nextPinned = aside.dataset.pinned !== '1';
      aside.dataset.pinned = nextPinned ? '1' : '0';
      aside.classList.toggle('is-pinned', nextPinned);
      pinBtn.classList.toggle('pinned', nextPinned);
      pinBtn.setAttribute('aria-pressed', nextPinned ? 'true' : 'false');
      const cur = t(this.currentLang);
      pinBtn.title = nextPinned ? cur.tipUnpinTitle : cur.tipPinTitle;
      this.game.sound.playUi();
    });

    return aside;
  }

  private slideOutTitleTipUp(el: HTMLElement, gap: number): void {
    if (el.dataset.exiting) return;
    el.dataset.exiting = '1';
    const h = el.offsetHeight;
    el.classList.remove('visible');
    el.classList.add('is-exiting-up');
    el.style.marginTop = `${-(h + gap)}px`;
    window.setTimeout(() => {
      el.remove();
    }, 390);
  }

  private pruneOverflowingTitleTips(): void {
    const maxH = this.titleTipStackEl.clientHeight;
    if (maxH <= 0) return;
    const gap = parseFloat(window.getComputedStyle(this.titleTipStackEl).rowGap) || 8;
    const active = Array.from(this.titleTipStackEl.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && !el.dataset.exiting,
    );
    if (active.length <= 1) return;

    let totalH = active.reduce((sum, el) => sum + el.offsetHeight, 0) + gap * (active.length - 1);
    while (active.length > 1 && totalH > maxH) {
      // Remove oldest unpinned toast first; only remove a pinned toast if all remaining are pinned
      const unpinnedIdx = active.findIndex((el) => el.dataset.pinned !== '1');
      const removeIdx = unpinnedIdx !== -1 ? unpinnedIdx : 0;
      const victim = active.splice(removeIdx, 1)[0];
      totalH -= victim.offsetHeight + gap;
      this.slideOutTitleTipUp(victim, gap);
    }
  }

  private renderTitleTipTicker(tipIndex: number, restartAnimation: boolean): void {
    const tipsList = MENU_FEATURE_TIPS_BY_LANG[this.currentLang];
    const tip = tipsList[tipIndex] ?? tipsList[0];
    this.currentTickerTipIndex = tipIndex;
    this.titleTipTickerBadgeEl.textContent = tip.badge;
    this.titleTipTickerTextEl.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = tip.title;
    this.titleTipTickerTextEl.appendChild(strong);
    this.titleTipTickerTextEl.appendChild(document.createTextNode(tip.body));
    if (tip.linkUrl) {
      this.titleTipTickerTextEl.appendChild(document.createTextNode(' '));
      const a = document.createElement('a');
      a.className = 'title-tip-link';
      a.href = tip.linkUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = tip.linkLabel ?? tip.linkUrl;
      a.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      a.addEventListener('click', (e) => {
        e.stopPropagation();
      });
      this.titleTipTickerTextEl.appendChild(a);
    }
    if (restartAnimation) {
      this.titleTipTickerTextEl.style.animation = 'none';
      void this.titleTipTickerTextEl.offsetWidth;
      this.titleTipTickerTextEl.style.animation = '';
    }
  }

  private updateTitleTipLayoutMode(): void {
    const panel = this.titleOverlay.querySelector<HTMLElement>('.title-panel');
    if (!panel) return;
    const menuWidth = panel.getBoundingClientRect().width;
    const viewportWidth = window.innerWidth;
    const useTicker = menuWidth > 0 && menuWidth >= viewportWidth * 0.5;
    this.titleOverlay.classList.toggle('is-ticker-tips', useTicker);
    this.game.handleResize();
  }

  private appendTitleTip(): void {
    if (!this.titleTipsActive) return;
    const tipIndex = this.pickNextTitleTipIndex();
    this.renderTitleTipTicker(tipIndex, true);
    const el = this.createTitleTipElement(tipIndex);
    this.titleTipStackEl.appendChild(el);
    // Force reflow so the horizontal slide-in transition always plays from off-screen right
    void el.offsetWidth;
    el.classList.add('visible');
    this.pruneOverflowingTitleTips();
  }

  private resetTitleTipInterval(): void {
    if (this.titleTipInterval !== null) {
      window.clearInterval(this.titleTipInterval);
      this.titleTipInterval = null;
    }
    if (!this.titleTipsActive) return;
    this.titleTipInterval = window.setInterval(() => {
      if (!this.titleTipsActive) return;
      this.appendTitleTip();
    }, MENU_TIP_INTERVAL_MS);
  }

  private startTitleTips(): void {
    this.updateTitleTipLayoutMode();
    if (this.titleTipsActive) return;
    this.titleTipsActive = true;
    this.titleTipStackEl.innerHTML = '';

    this.titleTipInitialTimeout = window.setTimeout(() => {
      this.titleTipInitialTimeout = null;
      if (!this.titleTipsActive) return;
      this.appendTitleTip();
    }, 220);

    this.resetTitleTipInterval();
  }

  private stopTitleTips(): void {
    this.titleTipsActive = false;
    if (this.titleTipInterval !== null) {
      window.clearInterval(this.titleTipInterval);
      this.titleTipInterval = null;
    }
    if (this.titleTipInitialTimeout !== null) {
      window.clearTimeout(this.titleTipInitialTimeout);
      this.titleTipInitialTimeout = null;
    }
    this.titleTipStackEl.innerHTML = '';
  }

  dispose(): void {
    if (this.timerInterval !== null) clearInterval(this.timerInterval);
    if (this.toastTimeout !== null) clearTimeout(this.toastTimeout);
    if (this.unsubscribeLang) {
      this.unsubscribeLang();
      this.unsubscribeLang = null;
    }
    this.stopTitleTips();
  }
}
