import * as THREE from 'three';
import type { GlobeTheme, GlobeVariation } from './types';
import { getGeoidHeightNormalized, isGeoidVariation } from './geoid';

export interface EarthSample {
  isLand: boolean;
  isPolar: boolean;
  elevation: number; // 0 for ocean, 0..1 for land
  r: number;
  g: number;
  b: number;
}

export interface EarthMapSampler {
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
  sampleRgbAtUV(u: number, v: number): [number, number, number];
  sampleAtDir(nx: number, ny: number, nz: number): EarthSample;
}

export interface EarthTextures {
  theme: GlobeTheme;
  variation: GlobeVariation;
  albedoTexture: THREE.Texture;
  coreLowTexture: THREE.CanvasTexture;
  coreHighTexture: THREE.CanvasTexture;
  sampler: EarthMapSampler;
}

export interface BakedCubemapSet {
  albedoTarget: THREE.WebGLCubeRenderTarget;
  coreLowTarget: THREE.WebGLCubeRenderTarget;
  coreHighTarget: THREE.WebGLCubeRenderTarget;
}

export interface GlobeThemeMeta {
  id: GlobeTheme;
  label: string;
  subtitle: string;
  textureUrl: string;
  atmosphereColor: string;
  sideColor: number;
  gridColor: number;
  startRotationY: number;
  filterLabels: { all: string; land: string; ocean: string; polar: string };
  badgeLabels: { land: string; ocean: string; polar: string };
}

export interface GlobeVariationMeta {
  id: GlobeVariation;
  label: string;
  subtitle: string;
  textureUrl: string;
  swatch: [string, string];
  atmosphereColor?: string;
  sideColor?: number;
  gridColor?: number;
  filterLabels?: { all: string; land: string; ocean: string; polar: string };
  badgeLabels?: { land: string; ocean: string; polar: string };
  /** When true, kept internally as a base asset/model but omitted from user-facing variation menus. */
  hidden?: boolean;
}

export interface ResolvedGlobeStyle {
  theme: GlobeTheme;
  variation: GlobeVariation;
  themeLabel: string;
  variationLabel: string;
  textureUrl: string;
  atmosphereColor: string;
  sideColor: number;
  gridColor: number;
  startRotationY: number;
  filterLabels: { all: string; land: string; ocean: string; polar: string };
  badgeLabels: { land: string; ocean: string; polar: string };
}

export const GLOBE_THEMES: Record<GlobeTheme, GlobeThemeMeta> = {
  earth: {
    id: 'earth',
    label: '地球',
    subtitle: '大陸と海',
    textureUrl: 'assets/textures/earth_albedo.png',
    atmosphereColor: '#8cd7ff',
    sideColor: 0xf4efe6,
    gridColor: 0x99d8f5,
    startRotationY: -1.9,
    filterLabels: { all: 'すべて', land: '陸', ocean: '海', polar: '極' },
    badgeLabels: { land: '陸', ocean: '海', polar: '極' },
  },
  moon: {
    id: 'moon',
    label: '月面',
    subtitle: 'クレーター',
    textureUrl: 'assets/textures/moon_albedo.png',
    atmosphereColor: '#c8d8ec',
    sideColor: 0xdce2ea,
    gridColor: 0xb8d4f0,
    startRotationY: -1.2,
    filterLabels: { all: 'すべて', land: '高地', ocean: '月海', polar: '極' },
    badgeLabels: { land: '高', ocean: '海', polar: '極' },
  },
  mars: {
    id: 'mars',
    label: '火星',
    subtitle: '渓谷と極冠',
    textureUrl: 'assets/textures/mars_albedo.png',
    atmosphereColor: '#f0a27a',
    sideColor: 0xeed8ca,
    gridColor: 0xf7c5a3,
    startRotationY: -1.5,
    filterLabels: { all: 'すべて', land: '高地', ocean: '暗部', polar: '極冠' },
    badgeLabels: { land: '高', ocean: '暗', polar: '極' },
  },
  celestial: {
    id: 'celestial',
    label: '天球',
    subtitle: '星空と星座',
    textureUrl: 'assets/textures/celestial_albedo.png',
    atmosphereColor: '#9cb6ff',
    sideColor: 0x344468,
    gridColor: 0xb8c8ff,
    startRotationY: -1.0,
    filterLabels: { all: 'すべて', land: '星雲', ocean: '深空', polar: '極' },
    badgeLabels: { land: '星', ocean: '空', polar: '極' },
  },
  animal: {
    id: 'animal',
    label: 'どうぶつ',
    subtitle: 'まるい仲間',
    textureUrl: 'assets/textures/animal_duck.png',
    atmosphereColor: '#9ce2ff',
    sideColor: 0xfff4c8,
    gridColor: 0x88d4f8,
    startRotationY: 0.24,
    filterLabels: { all: 'すべて', land: '模様', ocean: 'ベース', polar: '極' },
    badgeLabels: { land: '模', ocean: '体', polar: '極' },
  },
};

export const GLOBE_VARIATIONS: Record<GlobeTheme, GlobeVariationMeta[]> = {
  earth: [
    {
      id: 'standard',
      label: '標準',
      subtitle: '衛星写真',
      textureUrl: 'assets/textures/earth_albedo.png',
      swatch: ['#2c74a8', '#5fa85c'],
    },
    {
      id: 'night',
      label: '夜の地球',
      subtitle: '街の明かり',
      textureUrl: 'assets/textures/earth_night.png',
      swatch: ['#0a1528', '#ffcf6b'],
      atmosphereColor: '#4e7ec2',
      sideColor: 0x263142,
      gridColor: 0x7398c2,
    },
    {
      id: 'antique',
      label: '古地図',
      subtitle: '歴史探検航路',
      textureUrl: 'assets/textures/earth_antique_voyages.png',
      swatch: ['#dfd2b8', '#241d15'],
      atmosphereColor: '#e2c998',
      sideColor: 0xdccaa6,
      gridColor: 0xb89668,
    },
    {
      id: 'atlas',
      label: '地図帳',
      subtitle: 'イラスト海流',
      textureUrl: 'assets/textures/earth_atlas.png',
      swatch: ['#34a8d4', '#6ec464'],
      atmosphereColor: '#7de2f5',
      sideColor: 0xf4f2eb,
      gridColor: 0xa4e2f8,
    },
    {
      id: 'thermohaline',
      label: '熱塩循環',
      subtitle: '表層・深層海流',
      textureUrl: 'assets/textures/earth_thermohaline6_1.png',
      swatch: ['#ef6f48', '#526070'],
      atmosphereColor: '#6ec6f5',
      sideColor: 0x243246,
      gridColor: 0x8cc8ef,
    },
    {
      id: 'iceage',
      label: '氷河期',
      subtitle: '最終氷期・陸橋',
      textureUrl: 'assets/textures/earth_iceage.png',
      swatch: ['#e6f2fc', '#245880'],
      atmosphereColor: '#a8d8f8',
      sideColor: 0xeaf2f8,
      gridColor: 0x9cd4f5,
    },
    {
      id: 'icefree',
      label: '氷解後',
      subtitle: '海面+65m・無氷極地',
      textureUrl: 'assets/textures/earth_icefree.png',
      swatch: ['#2d7fb8', '#5e8c47'],
      atmosphereColor: '#74c6f5',
      sideColor: 0xe6f0e8,
      gridColor: 0x8cc8ef,
    },
    {
      id: 'geoid',
      label: 'ジオイド',
      subtitle: '重力・立体地形',
      textureUrl: 'assets/textures/earth_geoid_v7_1.png',
      swatch: ['#243ca8', '#d97646'],
      atmosphereColor: '#7de2f5',
      sideColor: 0xf4f2eb,
      gridColor: 0xa4e2f8,
      filterLabels: { all: 'すべて', land: '高重力', ocean: '低重力', polar: '極' },
      badgeLabels: { land: '高', ocean: '低', polar: '極' },
    },
    {
      id: 'telecom',
      label: '通信網',
      subtitle: '光ケーブル・古電信網',
      textureUrl: 'assets/textures/earth_comm_network_v2.png',
      swatch: ['#0e2f51', '#458a82'],
      atmosphereColor: '#5da6d4',
      sideColor: 0x1d2d3f,
      gridColor: 0x7abce0,
    },
    {
      id: 'coastline_test',
      label: '精密海岸線（テスト）',
      subtitle: 'WGS84基準ベース',
      textureUrl: 'assets/textures/earth_coastline_test.png',
      swatch: ['#1a4e7a', '#b8bec2'],
      atmosphereColor: '#76c8ec',
      sideColor: 0x273a4e,
      gridColor: 0x8ad4f0,
      hidden: true,
    },
  ],
  moon: [
    {
      id: 'standard',
      label: '標準',
      subtitle: 'クレーター',
      textureUrl: 'assets/textures/moon_albedo.png',
      swatch: ['#7a8594', '#d8dde6'],
    },
    {
      id: 'terraformed',
      label: 'テラフォーム',
      subtitle: '地球地図風',
      textureUrl: 'assets/textures/moon_terraformed.png',
      swatch: ['#1f7db4', '#589e46'],
      atmosphereColor: '#8cd7ff',
      sideColor: 0xf0f2ec,
      gridColor: 0x99d8f5,
      filterLabels: { all: 'すべて', land: '陸', ocean: '海', polar: '極冠' },
      badgeLabels: { land: '陸', ocean: '海', polar: '極' },
    },
    {
      id: 'elevation',
      label: '標高マップ',
      subtitle: 'LOLA風',
      textureUrl: 'assets/textures/moon_elevation.png',
      swatch: ['#244eb8', '#e66c38'],
      atmosphereColor: '#a8c4f0',
      sideColor: 0xe2e4ec,
      gridColor: 0xa8c8f0,
      filterLabels: { all: 'すべて', land: '高地', ocean: '低地', polar: '極' },
      badgeLabels: { land: '高', ocean: '低', polar: '極' },
    },
  ],
  mars: [
    {
      id: 'standard',
      label: '標準',
      subtitle: '赤い惑星',
      textureUrl: 'assets/textures/mars_albedo.png',
      swatch: ['#924432', '#df8c5c'],
    },
    {
      id: 'terraformed',
      label: 'テラフォーム',
      subtitle: '青い火星',
      textureUrl: 'assets/textures/mars_terraformed.png',
      swatch: ['#2474b0', '#58b46e'],
      atmosphereColor: '#7cc8f0',
      sideColor: 0xe6ece8,
      gridColor: 0x8cd0ec,
      filterLabels: { all: 'すべて', land: '陸', ocean: '海', polar: '極冠' },
      badgeLabels: { land: '陸', ocean: '海', polar: '極' },
    },
    {
      id: 'elevation',
      label: '標高マップ',
      subtitle: 'MOLA風',
      textureUrl: 'assets/textures/mars_elevation.png',
      swatch: ['#2c58b8', '#e46c44'],
      atmosphereColor: '#a8c4f0',
      sideColor: 0xe4e0da,
      gridColor: 0xa8c8f0,
      filterLabels: { all: 'すべて', land: '高地', ocean: '低地', polar: '極' },
      badgeLabels: { land: '高', ocean: '低', polar: '極' },
    },
  ],
  celestial: [
    {
      id: 'standard',
      label: '星座図',
      subtitle: '星座線あり',
      textureUrl: 'assets/textures/celestial_albedo.png',
      swatch: ['#162244', '#a8c2ff'],
    },
    {
      id: 'starfield',
      label: '実視星空',
      subtitle: '等級・星色再現',
      textureUrl: 'assets/textures/celestial_starfield.png',
      swatch: ['#091024', '#ffd088'],
      atmosphereColor: '#8ba8f5',
      sideColor: 0x263252,
      gridColor: 0xa4bcff,
    },
  ],
  animal: [
    {
      id: 'duck',
      label: 'ラバーダック',
      subtitle: 'あひると水しぶき',
      textureUrl: 'assets/textures/animal_duck.png',
      swatch: ['#ffd634', '#ff7a1f'],
      atmosphereColor: '#9ce2ff',
      sideColor: 0xfff4c8,
      gridColor: 0x88d4f8,
    },
    {
      id: 'panda',
      label: 'パンダ',
      subtitle: '白黒と笹の葉',
      textureUrl: 'assets/textures/animal_panda.png',
      swatch: ['#f5f1e6', '#262932'],
      atmosphereColor: '#b8e8c8',
      sideColor: 0xf6f2e8,
      gridColor: 0x8cdba8,
    },
    {
      id: 'calico',
      label: '三毛猫',
      subtitle: '鈴と三毛模様',
      textureUrl: 'assets/textures/animal_calico.png',
      swatch: ['#ec903e', '#2a2830'],
      atmosphereColor: '#ffd4a6',
      sideColor: 0xf8f3ea,
      gridColor: 0xf5b076,
    },
    {
      id: 'pony',
      label: 'ポニー',
      subtitle: 'たてがみとブチ模様',
      textureUrl: 'assets/textures/animal_pony.png',
      swatch: ['#d8aa82', '#74523e'],
      atmosphereColor: '#f3d8b8',
      sideColor: 0xf7efe4,
      gridColor: 0xe6be96,
    },
  ],
};

export function isValidVariation(theme: GlobeTheme, v: unknown): v is GlobeVariation {
  if (typeof v !== 'string') return false;
  const list = GLOBE_VARIATIONS[theme];
  return Array.isArray(list) && list.some((item) => item.id === v);
}

export function isThermohalineVariation(v: unknown): boolean {
  return v === 'thermohaline';
}

export function normalizeVariation(theme: GlobeTheme, v: unknown): GlobeVariation {
  let migrated = v;
  if (theme === 'earth' && (v === 'topo' || v === 'coastline_test')) {
    migrated = 'standard';
  } else if (theme === 'earth' && v === 'antique2') {
    migrated = 'antique';
  } else if (
    theme === 'earth' &&
    typeof v === 'string' &&
    v.startsWith('thermohaline') &&
    !isValidVariation(theme, v)
  ) {
    migrated = 'thermohaline';
  } else if (
    theme === 'earth' &&
    typeof v === 'string' &&
    v.startsWith('geoid') &&
    !isValidVariation(theme, v)
  ) {
    migrated = 'geoid';
  } else if (
    theme === 'earth' &&
    typeof v === 'string' &&
    (v.startsWith('telecom') || v.startsWith('comm_network')) &&
    !isValidVariation(theme, v)
  ) {
    migrated = 'telecom';
  } else if (theme === 'moon' && (v === 'terraformed2' || v === 'terraformed3')) {
    migrated = 'terraformed';
  }
  const list = GLOBE_VARIATIONS[theme];
  if (Array.isArray(list)) {
    const matched = list.find((item) => item.id === migrated && !item.hidden);
    if (matched) return matched.id;
    const firstVisible = list.find((item) => !item.hidden);
    if (firstVisible) return firstVisible.id;
  }
  return GLOBE_VARIATIONS[theme]?.[0]?.id ?? 'standard';
}

export function getGlobeVariationMeta(
  theme: GlobeTheme,
  variation: GlobeVariation = 'standard',
): GlobeVariationMeta {
  const list = GLOBE_VARIATIONS[theme] ?? GLOBE_VARIATIONS.earth;
  const normalized = normalizeVariation(theme, variation);
  return list.find((v) => v.id === normalized) ?? list[0];
}

export function getResolvedGlobeStyle(
  theme: GlobeTheme,
  variation: GlobeVariation = 'standard',
): ResolvedGlobeStyle {
  const base = GLOBE_THEMES[theme] ?? GLOBE_THEMES.earth;
  const vari = getGlobeVariationMeta(theme, variation);
  return {
    theme: base.id,
    variation: vari.id,
    themeLabel: base.label,
    variationLabel: vari.label,
    textureUrl: vari.textureUrl,
    atmosphereColor: vari.atmosphereColor ?? base.atmosphereColor,
    sideColor: vari.sideColor ?? base.sideColor,
    gridColor: vari.gridColor ?? base.gridColor,
    startRotationY: base.startRotationY,
    filterLabels: vari.filterLabels ?? base.filterLabels,
    badgeLabels: vari.badgeLabels ?? base.badgeLabels,
  };
}

/**
 * Convert unit direction (nx, ny, nz) to equirectangular UV (u in [0,1], v in [0,1]).
 * Convention: +Y = North Pole (v=1), +Z = Prime Meridian lon 0 (u=0.5), +X = 90°E (u=0.75).
 * Three.js Texture has flipY = true by default, so v = 1 maps to top row (y = 0) of the image.
 */
export function dirToEquirectUV(nx: number, ny: number, nz: number): [number, number] {
  const latRad = Math.asin(Math.max(-1, Math.min(1, ny)));
  const lonRad = Math.atan2(nx, nz);
  const u = lonRad / (Math.PI * 2) + 0.5;
  const v = latRad / Math.PI + 0.5;
  return [u, v];
}

function classifyThemePixel(
  r: number,
  g: number,
  b: number,
  latDeg: number,
  theme: GlobeTheme,
  variation: GlobeVariation = 'standard',
): { isLand: boolean; isPolar: boolean; elevation: number } {
  const absLat = Math.abs(latDeg);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  if (theme === 'moon') {
    if (variation === 'terraformed') {
      const isIceCap = absLat > 62 && lum > 195 && Math.abs(r - b) < 32;
      const isPolar = absLat > 68 || isIceCap;
      const isOcean =
        !isIceCap &&
        b > r + 14 &&
        (b > g - 12 || (g > r + 18 && b > r + 28));
      if (isOcean) return { isLand: false, isPolar, elevation: 0 };
      const elev = isIceCap ? 0.34 : Math.min(0.75, 0.22 + (r / 255) * 0.42);
      return { isLand: true, isPolar, elevation: elev };
    }
    if (variation === 'elevation') {
      const isPolar = absLat > 68;
      const isBasin = b > r + 16 && b > 105;
      const elev = isBasin ? 0.05 : Math.min(0.72, 0.22 + (r / 255) * 0.48);
      return { isLand: !isBasin, isPolar, elevation: elev };
    }
    const isPolar = absLat > 68;
    const isHighland = lum > 138;
    const elev = isHighland ? Math.min(0.62, 0.16 + ((lum - 138) / 117) * 0.46) : 0.03;
    return { isLand: isHighland, isPolar, elevation: elev };
  }

  if (theme === 'mars') {
    if (variation === 'terraformed') {
      const isIceCap = absLat > 62 && lum > 195 && Math.abs(r - b) < 30;
      const isPolar = absLat > 68 || isIceCap;
      const isOcean = !isIceCap && b > r + 14 && b > g - 12;
      if (isOcean) return { isLand: false, isPolar, elevation: 0 };
      const elev = isIceCap ? 0.34 : Math.min(0.75, 0.22 + (r / 255) * 0.42);
      return { isLand: true, isPolar, elevation: elev };
    }
    if (variation === 'elevation') {
      const isPolar = absLat > 68;
      const isBasin = b > r + 16 && b > 105;
      const elev = isBasin ? 0.05 : Math.min(0.72, 0.22 + (r / 255) * 0.48);
      return { isLand: !isBasin, isPolar, elevation: elev };
    }
    const isIceCap = absLat > 62 && lum > 165;
    const isPolar = absLat > 68 || isIceCap;
    const isBrightTerrain = !isIceCap && (lum > 112 || r > 142);
    const elev = isIceCap
      ? 0.3
      : isBrightTerrain
        ? Math.min(0.7, 0.2 + ((lum - 95) / 150) * 0.45)
        : 0.05;
    return { isLand: isBrightTerrain || isIceCap, isPolar, elevation: elev };
  }

  if (theme === 'celestial') {
    const isPolar = absLat > 68;
    if (variation === 'antique') {
      // Darker Milky Way wash and gilded constellation ink against cream parchment
      const isNebula = lum < 176;
      return { isLand: isNebula, isPolar, elevation: 0 };
    }
    const isNebula = lum > 62 || r + g + b > 188;
    return { isLand: isNebula, isPolar, elevation: 0 };
  }

  if (theme === 'animal') {
    const isPolar = absLat > 66;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const sat = maxC - minC;
    if (variation === 'duck') {
      const isWaterOrBubble = b > r + 15 && b > 105;
      const isBeak = r > 205 && g < 165;
      const isDarkFeature = lum < 175;
      const isMarking = isWaterOrBubble || isBeak || isDarkFeature;
      return { isLand: isMarking, isPolar, elevation: isMarking ? 0.25 : 0.05 };
    }
    if (variation === 'pony') {
      // Dark brown mane/forelock/tail/hooves/eyes/spots (lum < 155) or cream snout (lum > 205)
      const isMarking = lum < 155 || lum > 205;
      return { isLand: isMarking, isPolar, elevation: isMarking ? 0.25 : 0.05 };
    }
    const isMarking = lum < 195 || sat > 38;
    return { isLand: isMarking, isPolar, elevation: isMarking ? 0.25 : 0.05 };
  }

  // Earth variations
  if (isThermohalineVariation(variation)) {
    const isPolar = absLat > 66;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const sat = maxC - minC;
    // Light neutral-gray continents (RGB ~188-206) separated cleanly from darker/cooler gray deep currents
    const isGrayLand = sat < 18 && lum >= 175 && lum <= 215;
    return {
      isLand: isGrayLand,
      isPolar,
      elevation: isGrayLand ? 0.28 : 0,
    };
  }

  if (variation === 'night') {
    const isPolar = absLat > 66;
    // Ocean is deep navy (low r, b noticeably higher than r); land is warmer charcoal or bright golden city lights
    const isCityLight = r > 36 || (r > b + 6 && lum > 22);
    const isDarkLand = !isCityLight && r >= 13 && b - r < 20;
    const isLand = isCityLight || isDarkLand;
    const elev = isCityLight ? 0.42 : isLand ? 0.22 : 0;
    return { isLand, isPolar, elevation: elev };
  }

  if (variation === 'antique') {
    const isPolar = absLat > 66;
    // Ocean parchment is lighter & higher blue/green than sepia-tinted continents
    const isOcean = lum > 179 && b > 134 && r - b < 68;
    if (isOcean) {
      return { isLand: false, isPolar: absLat > 68, elevation: 0 };
    }
    const elev = Math.min(0.65, 0.24 + Math.max(0, (175 - lum) / 160) * 0.42);
    return { isLand: true, isPolar, elevation: elev };
  }

  if (isGeoidVariation(theme, variation)) {
    const isPolar = absLat > 66;
    // Positive anomalies are warm (red/orange: r significantly higher than g and b),
    // negative anomalies are royal/indigo blue on the Atlas base.
    // Keep artificial elevation at 0 so the true 3D geoid radius function defines surface relief cleanly.
    const isPositiveAnomaly = r > g + 14 && r > b + 14;
    return { isLand: isPositiveAnomaly, isPolar, elevation: 0 };
  }

  if (variation === 'telecom' || variation === 'coastline_test') {
    const isPolar = absLat > 66;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const sat = maxC - minC;
    // Calm neutral gray continents vs atlas/midnight-navy oceans
    const isGrayLand =
      variation === 'telecom'
        ? sat < 30 && lum >= 92 && lum <= 165
        : sat < 30 && lum >= 135 && lum <= 240;
    return {
      isLand: isGrayLand,
      isPolar,
      elevation: isGrayLand ? 0.24 : 0,
    };
  }

  // Standard, Topographic, and Illustrated Atlas Earth
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  const sat = maxC - minC;

  const isSnow = r > 175 && g > 185 && b > 195 && sat < 48;
  const isOcean =
    !isSnow &&
    b > r + 14 &&
    (b > g - 12 || (g > r + 18 && b > r + 28));

  if (isOcean) {
    return {
      isLand: false,
      isPolar: absLat > 68,
      elevation: 0,
    };
  }

  const isPolar = absLat > 65 || (isSnow && absLat > 58);
  let elevation = 0.28;
  if (isPolar) {
    elevation = 0.36;
  } else if (isSnow) {
    elevation = 0.92;
  } else {
    const lumNorm = lum / 255;
    const aridity = Math.max(0, (r - g) / 100);
    elevation = Math.min(0.78, 0.24 + lumNorm * 0.28 + aridity * 0.22);
  }

  return {
    isLand: true,
    isPolar,
    elevation,
  };
}

function createSamplerFromPixels(
  width: number,
  height: number,
  pixels: Uint8ClampedArray,
  theme: GlobeTheme,
  variation: GlobeVariation,
): EarthMapSampler {
  const sampleRgbAtUV = (u: number, v: number): [number, number, number] => {
    const uWrap = ((u % 1) + 1) % 1;
    const vClamp = v < 0 ? 0 : v > 1 ? 1 : v;

    const fx = uWrap * width - 0.5;
    const fy = (1 - vClamp) * (height - 1);

    const x0 = ((Math.floor(fx) % width) + width) % width;
    const x1 = (x0 + 1) % width;
    const y0 = Math.max(0, Math.min(height - 1, Math.floor(fy)));
    const y1 = Math.max(0, Math.min(height - 1, y0 + 1));

    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const itx = 1 - tx;
    const ity = 1 - ty;

    const i00 = (y0 * width + x0) * 4;
    const i10 = (y0 * width + x1) * 4;
    const i01 = (y1 * width + x0) * 4;
    const i11 = (y1 * width + x1) * 4;

    const w00 = itx * ity;
    const w10 = tx * ity;
    const w01 = itx * ty;
    const w11 = tx * ty;

    const r = pixels[i00] * w00 + pixels[i10] * w10 + pixels[i01] * w01 + pixels[i11] * w11;
    const g =
      pixels[i00 + 1] * w00 +
      pixels[i10 + 1] * w10 +
      pixels[i01 + 1] * w01 +
      pixels[i11 + 1] * w11;
    const b =
      pixels[i00 + 2] * w00 +
      pixels[i10 + 2] * w10 +
      pixels[i01 + 2] * w01 +
      pixels[i11 + 2] * w11;

    return [Math.round(r), Math.round(g), Math.round(b)];
  };

  const sampleAtDir = (nx: number, ny: number, nz: number): EarthSample => {
    const latRad = Math.asin(Math.max(-1, Math.min(1, ny)));
    const lonRad = Math.atan2(nx, nz);
    const u = lonRad / (Math.PI * 2) + 0.5;
    const v = latRad / Math.PI + 0.5;
    const latDeg = (latRad * 180) / Math.PI;

    const [r, g, b] = sampleRgbAtUV(u, v);
    if (isGeoidVariation(theme, variation)) {
      const h = getGeoidHeightNormalized(nx, ny, nz);
      return {
        isLand: h >= 0,
        isPolar: Math.abs(latDeg) > 66,
        elevation: 0,
        r,
        g,
        b,
      };
    }
    const cls = classifyThemePixel(r, g, b, latDeg, theme, variation);
    return {
      isLand: cls.isLand,
      isPolar: cls.isPolar,
      elevation: cls.elevation,
      r,
      g,
      b,
    };
  };

  return { width, height, pixels, sampleRgbAtUV, sampleAtDir };
}

/**
 * Derive a pair of full-resolution mipmapped versions of the high-res map for the base globe core:
 * - coreLowTexture: soft low-contrast atmospheric/muted guide
 * - coreHighTexture: enhanced regional contrast guide
 * Matching the source resolution of puzzle pieces ensures 0% blur has identical sharpness,
 * while the core fragment shader samples multi-tap mipmap LOD for smooth real-time blur (0%..100%).
 */
function buildBlurredCoreTextures(
  sourceCanvas: HTMLCanvasElement,
  maxAnisotropy: number,
  theme: GlobeTheme,
  variation: GlobeVariation,
): { coreLowTexture: THREE.CanvasTexture; coreHighTexture: THREE.CanvasTexture } {
  const coreW = sourceCanvas.width;
  const coreH = sourceCanvas.height;
  const lowCanvas = document.createElement('canvas');
  lowCanvas.width = coreW;
  lowCanvas.height = coreH;
  const lowCtx = lowCanvas.getContext('2d')!;
  lowCtx.drawImage(sourceCanvas, 0, 0, coreW, coreH);

  const lowImgData = lowCtx.getImageData(0, 0, coreW, coreH);
  const src = lowImgData.data;

  const landMask = new Float32Array(coreW * coreH);
  const landTmp = new Float32Array(coreW * coreH);
  for (let y = 0; y < coreH; y++) {
    const latDeg = (0.5 - (y + 0.5) / coreH) * 180;
    const rowOffset = y * coreW;
    for (let x = 0; x < coreW; x++) {
      const idx = (rowOffset + x) * 4;
      const cls = classifyThemePixel(src[idx], src[idx + 1], src[idx + 2], latDeg, theme, variation);
      landMask[rowOffset + x] = cls.isLand ? 1 : 0;
    }
  }

  // 1px separable feather on landMask (horizontal wrap in X, clamped in Y)
  for (let y = 0; y < coreH; y++) {
    const rowOffset = y * coreW;
    for (let x = 0; x < coreW; x++) {
      const xm = (x - 1 + coreW) % coreW;
      const xp = (x + 1) % coreW;
      landTmp[rowOffset + x] =
        (landMask[rowOffset + xm] + landMask[rowOffset + x] * 2 + landMask[rowOffset + xp]) * 0.25;
    }
  }
  for (let y = 0; y < coreH; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y + 1 < coreH ? y + 1 : coreH - 1;
    const rowOffset = y * coreW;
    for (let x = 0; x < coreW; x++) {
      landMask[rowOffset + x] =
        (landTmp[ym * coreW + x] + landTmp[rowOffset + x] * 2 + landTmp[yp * coreW + x]) * 0.25;
    }
  }

  const highCanvas = document.createElement('canvas');
  highCanvas.width = coreW;
  highCanvas.height = coreH;
  const highCtx = highCanvas.getContext('2d')!;
  const highImgData = highCtx.createImageData(coreW, coreH);
  const highData = highImgData.data;

  const isNightEarth = theme === 'earth' && variation === 'night';
  const isThermohaline = theme === 'earth' && isThermohalineVariation(variation);
  const isGeoid = isGeoidVariation(theme, variation);
  const isAntiqueStyle = variation === 'antique';

  for (let p = 0; p < coreW * coreH; p++) {
    const i = p * 4;
    const r = src[i];
    const g = src[i + 1];
    const b = src[i + 2];
    const land = landMask[p];

    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    // Low-contrast base
    if (isNightEarth) {
      // Keep night Earth deep midnight while softly dimming city lights
      src[i] = Math.round(r * 0.56 + 10);
      src[i + 1] = Math.round(g * 0.56 + 14);
      src[i + 2] = Math.round(b * 0.62 + 22);
      src[i + 3] = 255;
    } else if (isThermohaline) {
      // Softly dim abyssal sea and conveyor belt currents so placed pieces pop clearly
      const desatR = r * 0.78 + lum * 0.22;
      const desatG = g * 0.78 + lum * 0.22;
      const desatB = b * 0.78 + lum * 0.22;
      src[i] = Math.round(desatR * 0.62 + 12);
      src[i + 1] = Math.round(desatG * 0.62 + 18);
      src[i + 2] = Math.round(desatB * 0.66 + 28);
      src[i + 3] = 255;
    } else if (isGeoid) {
      // Softly muted scientific slate-tinted gravity field so placed pieces pop cleanly
      const desatR = r * 0.72 + lum * 0.28;
      const desatG = g * 0.72 + lum * 0.28;
      const desatB = b * 0.72 + lum * 0.28;
      src[i] = Math.round(desatR * 0.64 + 28 * 0.36);
      src[i + 1] = Math.round(desatG * 0.64 + 38 * 0.36);
      src[i + 2] = Math.round(desatB * 0.68 + 56 * 0.36);
      src[i + 3] = 255;
    } else if (isAntiqueStyle) {
      // Warm muted parchment tone for antique/retro styles
      const desatR = r * 0.76 + lum * 0.24;
      const desatG = g * 0.76 + lum * 0.24;
      const desatB = b * 0.76 + lum * 0.24;
      src[i] = Math.round(desatR * 0.74 + 168 * 0.26);
      src[i + 1] = Math.round(desatG * 0.74 + 150 * 0.26);
      src[i + 2] = Math.round(desatB * 0.74 + 122 * 0.26);
      src[i + 3] = 255;
    } else if (theme === 'animal') {
      // Soft pastel veil that keeps animal markings legible as a gentle guide
      const desatR = r * 0.72 + lum * 0.28;
      const desatG = g * 0.72 + lum * 0.28;
      const desatB = b * 0.72 + lum * 0.28;
      src[i] = Math.round(desatR * 0.68 + 148 * 0.32);
      src[i + 1] = Math.round(desatG * 0.68 + 152 * 0.32);
      src[i + 2] = Math.round(desatB * 0.68 + 162 * 0.32);
      src[i + 3] = 255;
    } else {
      const desatR = r * 0.72 + lum * 0.28;
      const desatG = g * 0.72 + lum * 0.28;
      const desatB = b * 0.72 + lum * 0.28;
      src[i] = Math.round(desatR * 0.68 + 30 * 0.32);
      src[i + 1] = Math.round(desatG * 0.68 + 48 * 0.32);
      src[i + 2] = Math.round(desatB * 0.68 + 70 * 0.32);
      src[i + 3] = 255;
    }

    // High-contrast base
    const satBoost = theme === 'celestial' || isNightEarth || isThermohaline ? 1.24 : 1.14;
    const satR = lum + (r - lum) * satBoost;
    const satG = lum + (g - lum) * satBoost;
    const satB = lum + (b - lum) * satBoost;

    let outR: number;
    let outG: number;
    let outB: number;

    if (isNightEarth) {
      // Enhance city lights glow & subtle dark continent separation
      outR = satR * (0.95 + 0.35 * land) + 8 * land;
      outG = satG * (0.95 + 0.30 * land) + 9 * land;
      outB = satB * (0.95 + 0.20 * land) + 12 * land;
    } else if (isThermohaline) {
      // Keep neutral slate continents crisp while boosting warm/cold ocean currents
      const oceanSc = 1.04;
      const landSc = 0.96;
      outR = satR * oceanSc * (1 - land) + (r * landSc + 6) * land;
      outG = satG * oceanSc * (1 - land) + (g * landSc + 7) * land;
      outB = satB * oceanSc * (1 - land) + (b * landSc + 9) * land;
    } else if (isGeoid) {
      // Preserve true gravity anomaly color scale cleanly without earth land/ocean tinting
      outR = satR * 0.96;
      outG = satG * 0.96;
      outB = satB * 0.96;
    } else if (isAntiqueStyle) {
      const sc = 0.94 + 0.12 * (1 - land);
      outR = satR * sc + (1 - land) * 10 - land * 8;
      outG = satG * sc + (1 - land) * 8 - land * 10;
      outB = satB * sc + (1 - land) * 6 - land * 10;
    } else if (theme === 'animal') {
      const sc = 0.96 + 0.06 * land;
      outR = satR * sc;
      outG = satG * sc;
      outB = satB * sc;
    } else if (
      theme === 'earth' ||
      ((theme === 'mars' || theme === 'moon') && variation === 'terraformed')
    ) {
      const oceanR = satR * 0.68 + 12;
      const oceanG = satG * 0.84 + 24;
      const oceanB = satB * 0.94 + 40;
      const snowWeight = Math.max(0, Math.min(1, (lum - 165) / 55));
      const landR = satR * 0.96 + 16 * (1 - snowWeight);
      const landG = satG * 1.0 + 20 * (1 - snowWeight);
      const landB = satB * 0.88 + 6 * (1 - snowWeight);
      outR = oceanR * (1 - land) + landR * land;
      outG = oceanG * (1 - land) + landG * land;
      outB = oceanB * (1 - land) + landB * land;
    } else if (theme === 'celestial') {
      const darkScale = 0.78;
      const brightScale = 1.24;
      const sc = darkScale * (1 - land) + brightScale * land;
      outR = satR * sc + 10 * land;
      outG = satG * sc + 12 * land;
      outB = satB * sc + 18 * land;
    } else {
      const darkScale = 0.78;
      const brightScale = 1.1;
      const sc = darkScale * (1 - land) + brightScale * land;
      outR = satR * sc + 10 * land;
      outG = satG * sc + 10 * land;
      outB = satB * sc + 10 * land;
    }

    const maxOut = isNightEarth ? 248 : theme === 'animal' ? 244 : 228;
    highData[i] = Math.max(0, Math.min(maxOut, Math.round(outR)));
    highData[i + 1] = Math.max(0, Math.min(maxOut, Math.round(outG)));
    highData[i + 2] = Math.max(0, Math.min(isNightEarth ? 238 : theme === 'animal' ? 244 : 234, Math.round(outB)));
    highData[i + 3] = 255;
  }

  lowCtx.putImageData(lowImgData, 0, 0);
  highCtx.putImageData(highImgData, 0, 0);

  const makeCoreTex = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    tex.needsUpdate = true;
    return tex;
  };

  return {
    coreLowTexture: makeCoreTex(lowCanvas),
    coreHighTexture: makeCoreTex(highCanvas),
  };
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function createFallbackCanvas(theme: GlobeTheme): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  if (theme === 'moon') {
    ctx.fillStyle = '#adb5c0';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#687385';
    ctx.beginPath();
    ctx.arc(210, 120, 52, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'mars') {
    ctx.fillStyle = '#c86e4b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#7e3f2d';
    ctx.fillRect(140, 112, 220, 26);
    ctx.fillStyle = '#f2f0ec';
    ctx.fillRect(0, 0, 512, 18);
    ctx.fillRect(0, 238, 512, 18);
  } else if (theme === 'celestial') {
    ctx.fillStyle = '#151c3a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#4e68a8';
    ctx.fillRect(0, 96, 512, 64);
  } else if (theme === 'animal') {
    ctx.fillStyle = '#f5f1e6';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#252830';
    ctx.beginPath();
    ctx.arc(224, 116, 20, 0, Math.PI * 2);
    ctx.arc(288, 116, 20, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#2d6ea3';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#5fa86b';
    ctx.beginPath();
    ctx.ellipse(256, 128, 70, 55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

/**
 * Load the high-resolution equirectangular texture for the selected globe theme & variation,
 * configure crisp anisotropic mipmapped filtering, and build the matching
 * blueprint core textures and high-res pixel sampler.
 */
export async function loadEarthTextures(
  maxAnisotropy: number,
  theme: GlobeTheme = 'earth',
  variation: GlobeVariation = 'standard',
): Promise<EarthTextures> {
  const style = getResolvedGlobeStyle(theme, variation);
  let sourceCanvas: HTMLCanvasElement;

  try {
    const img = await loadImageElement(style.textureUrl);
    sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = img.naturalWidth || 2048;
    sourceCanvas.height = img.naturalHeight || 1024;
    const ctx = sourceCanvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, sourceCanvas.width, sourceCanvas.height);
  } catch {
    sourceCanvas = createFallbackCanvas(style.theme);
  }

  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d')!;
  const pixels = ctx.getImageData(0, 0, width, height).data;

  const albedoTexture = new THREE.CanvasTexture(sourceCanvas);
  albedoTexture.colorSpace = THREE.SRGBColorSpace;
  albedoTexture.wrapS = THREE.RepeatWrapping;
  albedoTexture.wrapT = THREE.ClampToEdgeWrapping;
  albedoTexture.generateMipmaps = true;
  albedoTexture.minFilter = THREE.LinearMipmapLinearFilter;
  albedoTexture.magFilter = THREE.LinearFilter;
  albedoTexture.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  albedoTexture.needsUpdate = true;

  const sampler = createSamplerFromPixels(width, height, pixels, style.theme, style.variation);
  const { coreLowTexture, coreHighTexture } = buildBlurredCoreTextures(
    sourceCanvas,
    maxAnisotropy,
    style.theme,
    style.variation,
  );

  return {
    theme: style.theme,
    variation: style.variation,
    albedoTexture,
    coreLowTexture,
    coreHighTexture,
    sampler,
  };
}

/**
 * GPU-accelerated equirectangular-to-cubemap baker using 4x4 isotropic tangent-plane
 * supersampling on the unit sphere so North/South poles have zero pinching, seam, or
 * longitude-compression noise, with full hardware trilinear cubemap mipmaps.
 */
export class EquirectCubemapBaker {
  private bakeScene: THREE.Scene;
  private bakeMat: THREE.ShaderMaterial;
  private bakeGeo: THREE.BoxGeometry;

  constructor() {
    this.bakeScene = new THREE.Scene();
    this.bakeGeo = new THREE.BoxGeometry(4, 4, 4);
    this.bakeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tEquirect: { value: null as THREE.Texture | null },
        uFaceSize: { value: 512.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tEquirect;
        uniform float uFaceSize;
        varying vec3 vDir;

        const float PI = 3.14159265359;
        const float TWO_PI = 6.28318530718;

        vec2 dirToEquirectUV(vec3 d) {
          float lat = asin(clamp(d.y, -1.0, 1.0));
          float lon = atan(d.x, d.z);
          return vec2(lon / TWO_PI + 0.5, lat / PI + 0.5);
        }

        vec3 linearToSrgb(vec3 c) {
          vec3 lo = c * 12.92;
          vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
          return mix(lo, hi, step(vec3(0.0031308), c));
        }

        void main() {
          vec3 dir = normalize(vDir);
          vec3 refAxis = abs(dir.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
          vec3 t1 = normalize(cross(refAxis, dir));
          vec3 t2 = normalize(cross(dir, t1));

          // Isotropic spherical texel footprint (~1.55 / faceSize radians)
          float stepRad = 1.55 / uFaceSize;

          vec3 sum = vec3(0.0);
          for (int iy = 0; iy < 4; iy++) {
            float oy = (float(iy) - 1.5) * 0.42 * stepRad;
            for (int ix = 0; ix < 4; ix++) {
              float ox = (float(ix) - 1.5) * 0.42 * stepRad;
              vec3 sDir = normalize(dir + t1 * ox + t2 * oy);
              vec2 uv = dirToEquirectUV(sDir);
              sum += textureLod(tEquirect, uv, 0.0).rgb;
            }
          }

          vec3 linearCol = sum * (1.0 / 16.0);
          gl_FragColor = vec4(linearToSrgb(clamp(linearCol, 0.0, 1.0)), 1.0);
        }
      `,
    });

    const bakeMesh = new THREE.Mesh(this.bakeGeo, this.bakeMat);
    bakeMesh.frustumCulled = false;
    this.bakeScene.add(bakeMesh);
  }

  private bakeSingle(
    renderer: THREE.WebGLRenderer,
    sourceTexture: THREE.Texture,
    faceSize: number,
    maxAnisotropy: number,
  ): THREE.WebGLCubeRenderTarget {
    const rt = new THREE.WebGLCubeRenderTarget(faceSize, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      anisotropy: Math.min(8, Math.max(1, maxAnisotropy)),
    });

    const prevToneMapping = renderer.toneMapping;
    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    const prevScissorTest = renderer.getScissorTest();

    sourceTexture.needsUpdate = true;
    renderer.initTexture(sourceTexture);

    renderer.toneMapping = THREE.NoToneMapping;
    renderer.autoClear = true;
    renderer.setScissorTest(false);
    this.bakeMat.uniforms.tEquirect.value = sourceTexture;
    this.bakeMat.uniforms.uFaceSize.value = faceSize;

    const cubeCam = new THREE.CubeCamera(0.1, 10, rt);
    cubeCam.update(renderer, this.bakeScene);

    renderer.toneMapping = prevToneMapping;
    renderer.autoClear = prevAutoClear;
    renderer.setScissorTest(prevScissorTest);
    renderer.setRenderTarget(prevTarget);
    this.bakeMat.uniforms.tEquirect.value = null;
    renderer.initTexture(rt.texture);

    return rt;
  }

  bakeThemeSet(
    renderer: THREE.WebGLRenderer,
    textures: EarthTextures,
    maxAnisotropy: number,
  ): BakedCubemapSet {
    return {
      albedoTarget: this.bakeSingle(renderer, textures.albedoTexture, 512, maxAnisotropy),
      coreLowTarget: this.bakeSingle(renderer, textures.coreLowTexture, 512, maxAnisotropy),
      coreHighTarget: this.bakeSingle(renderer, textures.coreHighTexture, 512, maxAnisotropy),
    };
  }

  dispose(): void {
    this.bakeGeo.dispose();
    this.bakeMat.dispose();
  }
}
