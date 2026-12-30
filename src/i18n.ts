import type { BgmTrackId } from './audio';
import type {
  GlobeTheme,
  GlobeVariation,
  PieceCategory,
  PieceCount,
  RotationMode,
  SubdivisionMethod,
  TrayFilter,
} from './types';

export type Language = 'ja' | 'en';

const LANG_STORAGE_KEY = 'spherical_jigsaw_earth_lang';

function readStoredLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'en' || raw === 'ja') return raw;
  } catch {
    // Ignore restricted storage environments
  }
  return 'ja';
}

function writeStoredLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore restricted storage environments
  }
}

let currentLanguage: Language = readStoredLanguage();
const listeners = new Set<(lang: Language) => void>();

export function getLanguage(): Language {
  return currentLanguage;
}

export function setLanguage(lang: Language): Language {
  if (lang !== 'ja' && lang !== 'en') return currentLanguage;
  if (currentLanguage === lang) return currentLanguage;
  currentLanguage = lang;
  writeStoredLanguage(lang);
  applyDocumentLanguage(lang);
  for (const cb of listeners) {
    cb(lang);
  }
  return currentLanguage;
}

export function toggleLanguage(): Language {
  return setLanguage(currentLanguage === 'ja' ? 'en' : 'ja');
}

export function onLanguageChange(cb: (lang: Language) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function applyDocumentLanguage(lang: Language = currentLanguage): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.title = lang === 'en' ? 'Spherical Jigsaw Puzzle' : '球面ジグソーパズル';
}

export interface MenuFeatureTip {
  badge: string;
  title: string;
  body: string;
  linkUrl?: string;
  linkLabel?: string;
}

export const MENU_FEATURE_TIPS_BY_LANG: Record<Language, readonly MenuFeatureTip[]> = {
  ja: [
    {
      badge: 'テーマ・地球',
      title: '夜の地球バリエーション',
      body: '世界各国の都市が放つ黄金の街明かりを手がかりに、夜の地球を組み上げられます。',
    },
    {
      badge: 'テーマ・地球',
      title: '古地図＆地図帳スタイル',
      body: '羊皮紙に歴史上の長距離探検航路を繊細な黒インク線で描いた「古地図」や、海流イラスト入りの「地図帳」を楽しめます。',
    },
    {
      badge: 'テーマ・地球',
      title: '熱塩循環バリエーション',
      body: '赤〜オレンジの表層暖流と青〜シアンの深層寒流が地球を巡るグローバル・コンベアベルトを手がかりに組み立てられます。',
    },
    {
      badge: 'テーマ・月面',
      title: '地球地図風の月「テラフォーム」',
      body: 'クレーターが並ぶ標準月面に加え、月海に青い海と緑の大地・海岸線が広がる地球地図風の「テラフォーム」も遊べます。',
    },
    {
      badge: 'テーマ・火星',
      title: '青い火星「テラフォーム」',
      body: '赤い渓谷と極冠の標準火星に加え、海と緑・大陸棚が広がる地球地図風のテラフォーム版やMOLA風標高マップも遊べます。',
    },
    {
      badge: 'テーマ・天球',
      title: '星座図と実視星空の天球パズル',
      body: '星座線で星々を結ぶ「星座図」と、見かけの等級・星の色（青白〜赤）を忠実に再現した星座線なしの「実視星空」を楽しめます。',
    },
    {
      badge: 'テーマ・どうぶつ',
      title: 'まんまる動物パズル',
      body: 'ラバーダック・パンダ・三毛猫の3種類！目や耳、首輪の鈴、しっぽなどの模様を手がかりに球体を組み上げられます。',
    },
    {
      badge: '分割手法',
      title: '正四面体（12〜432ピース）',
      body: '最もシンプルな正多面体ベース。気軽に遊べる12ピースから432ピースまで、独特の3回対称な曲面分割が楽しめます。',
    },
    {
      badge: '分割手法',
      title: '菱形三十面体（30〜750ピース）',
      body: '30枚の黄金菱形で球面を覆う美しい分割手法。30・120・270・480・750ピースの菱形ピースが心地よく噛み合います。',
    },
    {
      badge: '分割手法',
      title: '正八面体＆立方体（双対多面体）',
      body: '正八面体と立方体は双対関係にあり、同じピース数で幾何学的に同一の分割になります。カードの「i」アイコンで詳細を確認できます。',
    },
    {
      badge: '分割手法',
      title: 'C60フラーレン分割',
      body: 'サッカーボール状の五角形と六角形をベースにした特殊分割。180・720ピースの歯ごたえある構成です。',
    },
    {
      badge: '分割手法',
      title: '正二十面体（最大960ピース）',
      body: '球面に最も均一に近い20面体ベースの分割。60ピースから最大960ピースまで緻密な形状を楽しめます。',
    },
    {
      badge: 'ゲームモード',
      title: 'リラックス vs タイムアタック',
      body: 'マイペースに楽しめるリラックスモードと、最速クリア記録を競うタイムアタックを自由に選べます。',
    },
    {
      badge: 'アシスト機能',
      title: 'ヒント表示＆正解の場所',
      body: 'ヒントONなら正解エリア付近でピースがふわっと光ります。プレイ中は「正解の場所」で正解位置へ直接カメラを向けられます。',
    },
    {
      badge: '操作TIPS',
      title: '自由回転と極固定モード',
      body: 'プレイ中のHUDや一時停止メニューから、両極を越えて回せる「自由回転」と北を上に保つ「極固定」を切り替えられます。',
    },
    {
      badge: '表示TIPS',
      title: '下絵スライダーで難易度調整',
      body: 'プレイ画面右下の「調整」ボタンから、ベース球体のコントラスト・ぼかし・彩度をリアルタイムに調整できます。',
    },
    {
      badge: 'サウンド',
      title: '多彩なBGMと音量調整',
      body: 'カフェ・ジャズ・宇宙・自然・ニュース・天気予報など全11曲のBGMと音量を、プレイ中もいつでも切り替えられます。',
    },
    {
      badge: '制作メモ',
      title: 'このゲームの作り方・公開ページ',
      body: 'このゲームはPillowfort上で制作されました。制作ページ・プレイ用リンクはこちら：',
      linkUrl: 'https://labs.google.com/pillowfort/game/94b00933-5276-44d6-86c4-ed7019abe6a0',
      linkLabel: 'https://labs.google.com/pillowfort/game/94b00933-5276-44d6-86c4-ed7019abe6a0',
    },
    {
      badge: 'ご注意',
      title: 'マップ・テキスト・翻訳について',
      body: 'マップ画像・解説テキスト・翻訳のほとんどはPillowfortとGeminiに任せて制作したそのままであり、正確性は保証しません。',
    },
  ],
  en: [
    {
      badge: 'Earth Theme',
      title: 'Earth at Night Variation',
      body: 'Piece together the night-side Earth using the golden glow of city lights across continents as your guide.',
    },
    {
      badge: 'Earth Theme',
      title: 'Antique & Atlas Styles',
      body: 'Trace historic world voyages drawn in delicate black ink on Antique parchment, or enjoy illustrated ocean currents on Atlas.',
    },
    {
      badge: 'Earth Theme',
      title: 'Thermohaline Circulation',
      body: 'Follow the global ocean conveyor belt—warm coral surface currents and cool cyan deep flows—against crisp gray continents.',
    },
    {
      badge: 'Moon Theme',
      title: 'Earth-Style Terraformed Moon',
      body: 'Beyond classic craters, explore a Terraformed Moon with deep blue seas, turquoise coasts, and lush green highlands.',
    },
    {
      badge: 'Mars Theme',
      title: 'Terraformed Blue Mars & Elevation',
      body: 'Switch from classic red canyons to an Earth-style Terraformed Blue Mars or a MOLA-style elevation color map.',
    },
    {
      badge: 'Celestial Theme',
      title: 'Constellations & Real Sky',
      body: 'Solve with classic constellation lines, or challenge yourself with Real Sky showing true star magnitudes and colors.',
    },
    {
      badge: 'Animals Theme',
      title: 'Round Animal Puzzles',
      body: 'Three adorable spheres—Rubber Duck, Panda, and Calico Cat! Use eyes, ears, bell, and fur patterns as clues.',
    },
    {
      badge: 'Subdivision',
      title: 'Tetrahedron (12–432 pcs)',
      body: 'Built on the simplest Platonic solid—enjoy a breezy 12-piece warm-up up to 432 pieces with 3-fold spherical symmetry.',
    },
    {
      badge: 'Subdivision',
      title: 'Rhombic Triacontahedron (30–750 pcs)',
      body: '30 golden rhombic faces tiling the sphere—offering uniquely balanced 30, 120, 270, 480, and 750-piece puzzles.',
    },
    {
      badge: 'Subdivision',
      title: 'Octahedron & Cube Dual Polyhedra',
      body: 'Octahedron and Cube are dual polyhedra, creating identical meshes at matching counts. Tap the "i" badge to learn why!',
    },
    {
      badge: 'Subdivision',
      title: 'C60 Fullerene Split',
      body: 'A soccer-ball pentagon-and-hexagon topology offering uniquely shaped 180- and 720-piece puzzles.',
    },
    {
      badge: 'Subdivision',
      title: 'Icosahedron (up to 960 pcs)',
      body: 'Near-uniform 20-face spherical subdivision scaling from 60 pieces all the way up to 960 intricate pieces.',
    },
    {
      badge: 'Game Modes',
      title: 'Relax vs. Time Attack',
      body: 'Assemble at your own pace in Relax mode, or race the clock for personal best records in Time Attack.',
    },
    {
      badge: 'Assist Features',
      title: 'Glow Hints & Show Answer',
      body: 'With Hints ON, pieces glow near their target spot. Use Show Answer during play to rotate directly to a piece’s exact spot.',
    },
    {
      badge: 'Control Tips',
      title: 'Free vs. Polar-Locked Rotation',
      body: 'Toggle between Free Rotation (spin over both poles) and Polar-Locked (North always up) from the HUD or Pause menu.',
    },
    {
      badge: 'Visual Tips',
      title: 'Underlay Adjustment Sliders',
      body: 'Open "Adjust" in the bottom-right corner during play to tweak base globe Contrast, Blur, and Saturation in real time.',
    },
    {
      badge: 'Audio',
      title: '11 BGM Tracks & Volume',
      body: 'Choose from 11 tracks—Cafe, Jazz, Cosmos, Nature, News, and Weather—and adjust volume anytime during play.',
    },
    {
      badge: 'About',
      title: 'How It Was Made & Game Link',
      body: 'This game was created on Pillowfort. Visit the game page here:',
      linkUrl: 'https://labs.google.com/pillowfort/game/94b00933-5276-44d6-86c4-ed7019abe6a0',
      linkLabel: 'https://labs.google.com/pillowfort/game/94b00933-5276-44d6-86c4-ed7019abe6a0',
    },
    {
      badge: 'Disclaimer',
      title: 'Maps, Texts & Translations',
      body: 'Most maps, texts, and translations were created as-is by Pillowfort and Gemini; accuracy is not guaranteed.',
    },
  ],
};

export const BGM_TRACK_LABELS: Record<Language, Record<BgmTrackId, { label: string; shortLabel: string }>> = {
  ja: {
    cafe: { label: 'カフェ・ボサノバ', shortLabel: 'カフェ' },
    jazz: { label: 'メロウ・ジャズ', shortLabel: 'ジャズ' },
    cosmos: { label: '星降るアンビエント', shortLabel: '宇宙' },
    cosmos2: { label: '宇宙2・静寂オービット', shortLabel: '宇宙2' },
    cosmos3: { label: '宇宙3・星屑クリスタル', shortLabel: '宇宙3' },
    cosmos4: { label: '宇宙4・星雲ドリフト', shortLabel: '宇宙4' },
    nature1: { label: '自然1・森のせせらぎ', shortLabel: '自然1' },
    nature2: { label: '自然2・渓谷の清流', shortLabel: '自然2' },
    nature3: { label: '自然3・野鳥のさえずり', shortLabel: '自然3' },
    news: { label: 'ニュース・フュージョン', shortLabel: 'ニュース' },
    weather: { label: '天気予報・ライトフュージョン', shortLabel: '天気予報' },
  },
  en: {
    cafe: { label: 'Cafe Bossa Nova', shortLabel: 'Cafe' },
    jazz: { label: 'Mellow Jazz', shortLabel: 'Jazz' },
    cosmos: { label: 'Starlit Ambient', shortLabel: 'Cosmos' },
    cosmos2: { label: 'Cosmos 2: Quiet Orbit', shortLabel: 'Cosmos 2' },
    cosmos3: { label: 'Cosmos 3: Starlight Crystal', shortLabel: 'Cosmos 3' },
    cosmos4: { label: 'Cosmos 4: Nebula Drift', shortLabel: 'Cosmos 4' },
    nature1: { label: 'Nature 1: Forest Stream', shortLabel: 'Nature 1' },
    nature2: { label: 'Nature 2: Canyon Brook', shortLabel: 'Nature 2' },
    nature3: { label: 'Nature 3: Woodland Birds', shortLabel: 'Nature 3' },
    news: { label: 'News Fusion', shortLabel: 'News' },
    weather: { label: 'Weather Light Fusion', shortLabel: 'Weather' },
  },
};

export interface ThemeTextMeta {
  label: string;
  subtitle: string;
  filterLabels: Record<TrayFilter, string>;
  badgeLabels: Record<PieceCategory, string>;
}

export const THEME_TEXTS: Record<Language, Record<GlobeTheme, ThemeTextMeta>> = {
  ja: {
    earth: {
      label: '地球',
      subtitle: '大陸と海',
      filterLabels: { all: 'すべて', land: '陸', ocean: '海', polar: '極' },
      badgeLabels: { land: '陸', ocean: '海', polar: '極' },
    },
    moon: {
      label: '月面',
      subtitle: 'クレーター',
      filterLabels: { all: 'すべて', land: '高地', ocean: '月海', polar: '極' },
      badgeLabels: { land: '高', ocean: '海', polar: '極' },
    },
    mars: {
      label: '火星',
      subtitle: '渓谷と極冠',
      filterLabels: { all: 'すべて', land: '高地', ocean: '暗部', polar: '極冠' },
      badgeLabels: { land: '高', ocean: '暗', polar: '極' },
    },
    celestial: {
      label: '天球',
      subtitle: '星空と星座',
      filterLabels: { all: 'すべて', land: '星雲', ocean: '深空', polar: '極' },
      badgeLabels: { land: '星', ocean: '空', polar: '極' },
    },
    animal: {
      label: 'どうぶつ',
      subtitle: 'まるい仲間',
      filterLabels: { all: 'すべて', land: '模様', ocean: 'ベース', polar: '極' },
      badgeLabels: { land: '模', ocean: '体', polar: '極' },
    },
  },
  en: {
    earth: {
      label: 'Earth',
      subtitle: 'Land & Sea',
      filterLabels: { all: 'All', land: 'Land', ocean: 'Sea', polar: 'Polar' },
      badgeLabels: { land: 'Land', ocean: 'Sea', polar: 'Pol' },
    },
    moon: {
      label: 'Moon',
      subtitle: 'Craters',
      filterLabels: { all: 'All', land: 'High', ocean: 'Maria', polar: 'Polar' },
      badgeLabels: { land: 'High', ocean: 'Mare', polar: 'Pol' },
    },
    mars: {
      label: 'Mars',
      subtitle: 'Canyons',
      filterLabels: { all: 'All', land: 'High', ocean: 'Dark', polar: 'Caps' },
      badgeLabels: { land: 'High', ocean: 'Dark', polar: 'Pol' },
    },
    celestial: {
      label: 'Celestial',
      subtitle: 'Star Map',
      filterLabels: { all: 'All', land: 'Nebula', ocean: 'Space', polar: 'Polar' },
      badgeLabels: { land: 'Star', ocean: 'Sky', polar: 'Pol' },
    },
    animal: {
      label: 'Animals',
      subtitle: 'Round Pals',
      filterLabels: { all: 'All', land: 'Mark', ocean: 'Base', polar: 'Polar' },
      badgeLabels: { land: 'Mark', ocean: 'Body', polar: 'Pol' },
    },
  },
};

export interface VariationTextMeta {
  label: string;
  subtitle: string;
  filterLabels?: Record<TrayFilter, string>;
  badgeLabels?: Record<PieceCategory, string>;
}

const TERRAFORM_FILTERS_JA: Record<TrayFilter, string> = { all: 'すべて', land: '陸', ocean: '海', polar: '極冠' };
const TERRAFORM_BADGES_JA: Record<PieceCategory, string> = { land: '陸', ocean: '海', polar: '極' };
const TERRAFORM_FILTERS_EN: Record<TrayFilter, string> = { all: 'All', land: 'Land', ocean: 'Sea', polar: 'Caps' };
const TERRAFORM_BADGES_EN: Record<PieceCategory, string> = { land: 'Land', ocean: 'Sea', polar: 'Pol' };

export const VARIATION_TEXTS: Record<
  Language,
  Record<GlobeTheme, Partial<Record<GlobeVariation, VariationTextMeta>>>
> = {
  ja: {
    earth: {
      standard: { label: '標準', subtitle: '衛星写真' },
      night: { label: '夜の地球', subtitle: '街の明かり' },
      antique: { label: '古地図', subtitle: '歴史探検航路' },
      atlas: { label: '地図帳', subtitle: 'イラスト海流' },
      thermohaline: { label: '熱塩循環', subtitle: '表層・深層海流' },
      iceage: { label: '氷河期', subtitle: '最終氷期・陸橋' },
      icefree: { label: '氷解後', subtitle: '海面+65m・無氷極地' },
    },
    moon: {
      standard: { label: '標準', subtitle: 'クレーター' },
      terraformed: {
        label: 'テラフォーム',
        subtitle: '地球地図風',
        filterLabels: TERRAFORM_FILTERS_JA,
        badgeLabels: TERRAFORM_BADGES_JA,
      },
    },
    mars: {
      standard: { label: '標準', subtitle: '赤い惑星' },
      terraformed: {
        label: 'テラフォーム',
        subtitle: '青い火星',
        filterLabels: TERRAFORM_FILTERS_JA,
        badgeLabels: TERRAFORM_BADGES_JA,
      },
      elevation: { label: '標高マップ', subtitle: 'MOLA風' },
    },
    celestial: {
      standard: { label: '星座図', subtitle: '星座線あり' },
      starfield: { label: '実視星空', subtitle: '等級・星色再現' },
    },
    animal: {
      duck: { label: 'ラバーダック', subtitle: 'あひると水しぶき' },
      panda: { label: 'パンダ', subtitle: '白黒と笹の葉' },
      calico: { label: '三毛猫', subtitle: '鈴と三毛模様' },
    },
  },
  en: {
    earth: {
      standard: { label: 'Standard', subtitle: 'Satellite' },
      night: { label: 'Night Earth', subtitle: 'City Lights' },
      antique: { label: 'Antique', subtitle: 'Historic Voyages' },
      atlas: { label: 'Atlas', subtitle: 'Ocean Currents' },
      thermohaline: { label: 'Thermohaline', subtitle: 'Ocean Conveyor' },
      iceage: { label: 'Ice Age', subtitle: 'Last Glacial Max' },
      icefree: { label: 'Ice-Free Earth', subtitle: '+65m Sea · No Polar Ice' },
    },
    moon: {
      standard: { label: 'Standard', subtitle: 'Craters' },
      terraformed: {
        label: 'Terraform',
        subtitle: 'Earth-Style',
        filterLabels: TERRAFORM_FILTERS_EN,
        badgeLabels: TERRAFORM_BADGES_EN,
      },
    },
    mars: {
      standard: { label: 'Standard', subtitle: 'Red Planet' },
      terraformed: {
        label: 'Terraform',
        subtitle: 'Blue Mars',
        filterLabels: TERRAFORM_FILTERS_EN,
        badgeLabels: TERRAFORM_BADGES_EN,
      },
      elevation: { label: 'Elevation', subtitle: 'MOLA Style' },
    },
    celestial: {
      standard: { label: 'Constellations', subtitle: 'Star Lines' },
      starfield: { label: 'Real Sky', subtitle: 'True Colors' },
    },
    animal: {
      duck: { label: 'Rubber Duck', subtitle: 'Splash' },
      panda: { label: 'Panda', subtitle: 'Bamboo' },
      calico: { label: 'Calico Cat', subtitle: 'Bell & Spots' },
    },
  },
};

export interface SubdivisionTextMeta {
  label: string;
  subtitle: string;
}

export const SUBDIVISION_TEXTS: Record<Language, Record<SubdivisionMethod, SubdivisionTextMeta>> = {
  ja: {
    octahedron: { label: '正八面体', subtitle: '8面×3四角形' },
    cube: { label: '立方体', subtitle: '6面グリッド' },
    tetrahedron: { label: '正四面体', subtitle: '4面×3四角形' },
    triacontahedron: { label: '菱形三十面体', subtitle: '30面の黄金菱形' },
    icosahedron: { label: '正二十面体', subtitle: '20面×3四角形' },
    fullerene: { label: 'C60フラーレン', subtitle: '五角+六角分割' },
  },
  en: {
    octahedron: { label: 'Octahedron', subtitle: '8 Faces × 3' },
    cube: { label: 'Cube', subtitle: '6-Face Grid' },
    tetrahedron: { label: 'Tetrahedron', subtitle: '4 Faces × 3' },
    triacontahedron: { label: 'Rhombic 30', subtitle: '30 Rhombi' },
    icosahedron: { label: 'Icosahedron', subtitle: '20 Faces × 3' },
    fullerene: { label: 'C60 Fullerene', subtitle: 'Pent + Hex' },
  },
};

const POLYHEDRON_FACE_COUNTS: Record<SubdivisionMethod, number> = {
  octahedron: 8,
  cube: 6,
  tetrahedron: 4,
  triacontahedron: 30,
  icosahedron: 20,
  fullerene: 32,
};

/**
 * Returns the localized per-face division count label for a piece count button/dropdown item.
 * e.g., Octahedron 24 pcs -> "各面 3分割" / "3 / face"
 *       C60 Fullerene 180 pcs -> "五角5・六角6分割" / "5/pent · 6/hex"
 */
export function getPerFaceSplitLabel(
  method: SubdivisionMethod,
  count: PieceCount,
  lang: Language = currentLanguage,
): string {
  if (method === 'fullerene') {
    const mult = Math.max(1, Math.round(count / 180));
    const pent = 5 * mult;
    const hex = 6 * mult;
    return lang === 'en' ? `${pent}/pent · ${hex}/hex` : `五角${pent}・六角${hex}分割`;
  }
  const faces = POLYHEDRON_FACE_COUNTS[method] ?? 8;
  const perFace = Math.max(1, Math.round(count / faces));
  return lang === 'en' ? `${perFace} / face` : `各面 ${perFace}分割`;
}

export function getLocalizedSubdivisionDualInfo(
  method: SubdivisionMethod,
  lang: Language = currentLanguage,
): string | null {
  if (lang === 'en') {
    switch (method) {
      case 'octahedron':
        return 'Dual polyhedron: Cube. Geometrically identical to Cube in this game at all matching piece counts (24–864 pcs)—splitting each octahedron face into 3 quads produces the exact same 24-quad spherical mesh as a 2×2 split per cube face.';
      case 'cube':
        return 'Dual polyhedron: Octahedron. Geometrically identical to Octahedron in this game at all matching piece counts (24–864 pcs)—a 2×2 split per cube face produces the exact same 24-quad spherical mesh as splitting each octahedron face into 3 quads.';
      case 'tetrahedron':
        return 'Dual polyhedron: Tetrahedron (self-dual). With 4 vertices and 4 faces, swapping faces and vertices produces another regular tetrahedron—the only self-dual Platonic solid.';
      case 'triacontahedron':
        return 'Dual polyhedron: Icosidodecahedron (Archimedean solid). A Catalan solid of 30 golden rhombi—connecting its face centers forms the icosidodecahedron with 20 triangles and 12 pentagons.';
      case 'icosahedron':
        return 'Dual polyhedron: Regular Dodecahedron. Splitting each icosahedron face into 3 quads (60 total) produces the exact same spherical mesh as dividing each of the dodecahedron’s 12 pentagons into 5 quads.';
      case 'fullerene':
        return 'Dual polyhedron: Pentakis Dodecahedron (dual of the truncated icosahedron). This soccer-ball shape has 12 pentagons and 20 hexagons; its dual is a Catalan solid with 60 isosceles triangles.';
    }
  }

  switch (method) {
    case 'octahedron':
      return '双対多面体：立方体（正六面体）。このゲーム内の「立方体」と全ピース数（24〜864ピース）で幾何学的に同一の分割になります。正八面体の各面3分割（24四角形）と立方体の各面2×2分割が完全に一致します。';
    case 'cube':
      return '双対多面体：正八面体。このゲーム内の「正八面体」と全ピース数（24〜864ピース）で幾何学的に同一の分割になります。立方体の各面2×2分割と正八面体の各面3分割（24四角形）が完全に一致します。';
    case 'tetrahedron':
      return '双対多面体：正四面体（自己双対）。頂点と面がどちらも4つずつあり、面と頂点を入れ替えても再び同じ正四面体になる唯一のプラトン立体です。';
    case 'triacontahedron':
      return '双対多面体：二十・十二面体（アルキメデスの立体）。30枚の黄金菱形から成るカタランの立体で、各面の中心を結ぶと正三角形20面と正五角形12面を持つ二十・十二面体になります。';
    case 'icosahedron':
      return '双対多面体：正十二面体。正二十面体の各面を3分割した60四角形は、双対である正十二面体の12個の五角形を各5分割した球面メッシュと幾何学的に完全に一致します。';
    case 'fullerene':
      return '双対多面体：五方十二面体（切頂二十面体の双対）。正五角形12面と正六角形20面から成るサッカーボール型（切頂二十面体）で、双対は60枚の二等辺三角形を持つカタランの立体です。';
  }
}

export interface SubdivisionDualFigure {
  imageUrl: string;
  leftLabel: string;
  rightLabel: string;
  alt: string;
}

const SUBDIVISION_DUAL_FIGURE_URLS: Record<SubdivisionMethod, string> = {
  octahedron: 'assets/figures/dual_octahedron.png',
  cube: 'assets/figures/dual_cube.png',
  tetrahedron: 'assets/figures/dual_tetrahedron.png',
  triacontahedron: 'assets/figures/dual_triacontahedron.png',
  icosahedron: 'assets/figures/dual_icosahedron.png',
  fullerene: 'assets/figures/dual_fullerene.png',
};

const SUBDIVISION_DUAL_FIGURE_LABELS: Record<
  Language,
  Record<SubdivisionMethod, { left: string; right: string }>
> = {
  ja: {
    octahedron: { left: '正八面体', right: '立方体' },
    cube: { left: '立方体', right: '正八面体' },
    tetrahedron: { left: '正四面体', right: '正四面体（自己双対）' },
    triacontahedron: { left: '菱形三十面体', right: '二十・十二面体' },
    icosahedron: { left: '正二十面体', right: '正十二面体' },
    fullerene: { left: 'C60フラーレン', right: '五方十二面体' },
  },
  en: {
    octahedron: { left: 'Octahedron', right: 'Cube' },
    cube: { left: 'Cube', right: 'Octahedron' },
    tetrahedron: { left: 'Tetrahedron', right: 'Tetrahedron (Self-dual)' },
    triacontahedron: { left: 'Rhombic 30', right: 'Icosidodecahedron' },
    icosahedron: { left: 'Icosahedron', right: 'Dodecahedron' },
    fullerene: { left: 'C60 Fullerene', right: 'Pentakis Dodecahedron' },
  },
};

export function getLocalizedSubdivisionDualFigure(
  method: SubdivisionMethod,
  lang: Language = currentLanguage,
): SubdivisionDualFigure {
  const labels = SUBDIVISION_DUAL_FIGURE_LABELS[lang][method];
  return {
    imageUrl: SUBDIVISION_DUAL_FIGURE_URLS[method],
    leftLabel: labels.left,
    rightLabel: labels.right,
    alt: `${labels.left} ⇄ ${labels.right}`,
  };
}

export function getLocalizedSubdivisionEquivalenceInfo(
  method: SubdivisionMethod,
  count: PieceCount,
  lang: Language = currentLanguage,
): string | null {
  if (method !== 'octahedron' && method !== 'cube') return null;
  const k = Math.round(Math.sqrt(count / 24));
  if (24 * k * k !== count) return null;

  if (lang === 'en') {
    if (method === 'octahedron') {
      return `Geometrically identical to Cube ${count} pcs (${4 * k * k} / face). Because the octahedron and cube are dual polyhedra, splitting each octahedron face into 3 quads (24 total) produces the exact same spherical mesh as a 2×2 split per cube face.`;
    }
    return `Geometrically identical to Octahedron ${count} pcs (${3 * k * k} / face). Because the cube and octahedron are dual polyhedra, a 2×2 split per cube face produces the exact same 24-quad spherical mesh as splitting each octahedron face into 3 quads.`;
  }

  if (method === 'octahedron') {
    return `「立方体」の${count}ピース（各面 ${4 * k * k}分割）と幾何学的に同一の分割です。正八面体と立方体は双対多面体のため、各面を3分割した24四角形と立方体各面の2×2分割が完全に一致します。`;
  }
  return `「正八面体」の${count}ピース（各面 ${3 * k * k}分割）と幾何学的に同一の分割です。立方体と正八面体は双対多面体のため、立方体各面の2×2分割と正八面体各面の3分割（24四角形）が完全に一致します。`;
}

export function getLocalizedThemeText(theme: GlobeTheme, lang: Language = currentLanguage): ThemeTextMeta {
  return THEME_TEXTS[lang][theme] ?? THEME_TEXTS[lang].earth;
}

export function getLocalizedVariationText(
  theme: GlobeTheme,
  variation: GlobeVariation,
  lang: Language = currentLanguage,
): VariationTextMeta {
  const map = VARIATION_TEXTS[lang][theme] ?? VARIATION_TEXTS[lang].earth;
  return map[variation] ?? Object.values(map)[0] ?? { label: variation, subtitle: '' };
}

export function getLocalizedFilterLabels(
  theme: GlobeTheme,
  variation: GlobeVariation,
  lang: Language = currentLanguage,
): Record<TrayFilter, string> {
  const vari = VARIATION_TEXTS[lang][theme]?.[variation];
  return vari?.filterLabels ?? getLocalizedThemeText(theme, lang).filterLabels;
}

export function getLocalizedBadgeLabels(
  theme: GlobeTheme,
  variation: GlobeVariation,
  lang: Language = currentLanguage,
): Record<PieceCategory, string> {
  const vari = VARIATION_TEXTS[lang][theme]?.[variation];
  return vari?.badgeLabels ?? getLocalizedThemeText(theme, lang).badgeLabels;
}

export interface UiStrings {
  gameTitle: string;
  gameSubtitle: string;
  sectionTheme: string;
  sectionVariation: (themeLabel: string) => string;
  sectionSubdivision: string;
  sectionPieceCount: (methodLabel: string, methodSub: string) => string;
  pieceCountText: (count: number) => string;
  sectionOptions: string;
  sectionGameMode: string;
  modeRelax: string;
  modeTimeAttack: string;
  sectionHint: string;
  hintOnShort: string;
  hintOffShort: string;
  titleHintOn: string;
  titleHintOff: string;
  bestTimePreview: (themeLabel: string, count: number, timeStr: string) => string;
  startLoading: string;
  startReady: string;
  titleTipsAria: string;
  tipPinAria: string;
  tipPinTitle: string;
  tipUnpinTitle: string;
  tipClickMore: string;
  infoBadgeAria: string;
  infoTooltipCloseTitle: string;
  infoTooltipCloseText: string;
  pieceDropdownAria: string;
  otherVariationsLabel: string;
  otherVariationsSub: (count: number) => string;
  otherVariationsDropdownAria: string;
  otherSubdivisionsLabel: string;
  otherSubdivisionsSub: (count: number) => string;
  otherSubdivisionsDropdownAria: string;
  // HUD
  hudProgress: string;
  hudTimer: string;
  hudRotationTitle: string;
  hudRotationFree: string;
  hudRotationOrbit: string;
  hudLevelNorth: string;
  hudLevelNorthTitle: string;
  hudFocus: string;
  hudFocusTitle: string;
  hudHintOn: string;
  hudHintOff: string;
  hudBgmAria: string;
  hudBgmTitle: string;
  hudBgmOffOption: string;
  hudBgmOptionPrefix: string;
  hudBgmVolTitle: string;
  hudBgmVolAria: string;
  hudSeOn: string;
  hudSeOff: string;
  hudMenu: string;
  hudToastCloseTitle: string;
  hudAdjustBtn: string;
  hudAdjustTitle: string;
  hudAdjustDialogAria: string;
  sliderContrast: string;
  sliderContrastAria: string;
  sliderBlur: string;
  sliderBlurAria: string;
  sliderSaturation: string;
  sliderSaturationAria: string;
  // Control hints
  controlHintFreeCoarse: string;
  controlHintFreeFine: string;
  controlHintOrbitCoarse: string;
  controlHintOrbitFine: string;
  // Tray
  trayAria: string;
  trayTitle: string;
  trayRemaining: (n: number) => string;
  trayComplete: string;
  trayZoom: string;
  trayZoomed: string;
  trayZoomTitle: string;
  trayEmpty: string;
  trayPieceAria: (num: number) => string;
  // Completion card
  completeHeading: (themeLabel: string) => string;
  completeNewBest: string;
  completeStatTheme: string;
  completeStatSubdivision: string;
  completeStatPieces: string;
  completeStatMode: string;
  completeStatTime: string;
  completePlayAgain: string;
  completeChangeSettings: string;
  // Pause modal
  pauseHeading: string;
  pauseLanguageLabel: string;
  pauseRotationLabel: string;
  pauseRotationFree: string;
  pauseRotationOrbit: string;
  pauseRotationDescFree: string;
  pauseRotationDescOrbit: string;
  pauseLevelNorth: string;
  pauseHintLabel: string;
  pauseUnderlayLabel: string;
  pauseBgmLabel: string;
  pauseBgmOffOption: string;
  pauseBgmVolumeLabel: string;
  pauseSeOn: string;
  pauseSeOff: string;
  pauseResume: string;
  pauseFocus: string;
  pauseRestart: string;
  pauseBackTitle: string;
  // Toasts
  toastBgmSelected: (label: string) => string;
  toastBgmOff: string;
  toastRotationFree: string;
  toastRotationOrbit: string;
  toastHintOn: string;
  toastHintOff: string;
  toastSeOn: string;
  toastSeOff: string;
  toastFocusHighlight: string;
  // Language toggle
  langToggleTitle: string;
  langToggleAria: string;
  // Resume saved progress
  resumeSavedTitle: string;
  resumeSavedMeta: (
    themeLabel: string,
    variationLabel: string,
    placed: number,
    total: number,
    timeStr: string,
  ) => string;
}

const UI_STRINGS: Record<Language, UiStrings> = {
  ja: {
    gameTitle: '球面ジグソーパズル',
    gameSubtitle: '球面を四辺形に分割した立体ジグソーパズル。曲線ピースを球体へはめ込みましょう。',
    sectionTheme: 'テーマ',
    sectionVariation: () => 'バリエーション',
    sectionSubdivision: '分割手法',
    sectionPieceCount: () => 'ピース数',
    pieceCountText: (count) => `${count}ピース`,
    sectionOptions: 'オプション',
    sectionGameMode: 'ゲームモード',
    modeRelax: 'リラックス',
    modeTimeAttack: 'タイムアタック',
    sectionHint: 'ヒント表示',
    hintOnShort: 'ON',
    hintOffShort: 'OFF',
    titleHintOn: 'ヒント表示：ON',
    titleHintOff: 'ヒント表示：OFF',
    bestTimePreview: (themeLabel, count, timeStr) => `${themeLabel} ${count}ピース 最速記録：${timeStr}`,
    startLoading: '球体を準備中...',
    startReady: 'パズルをはじめる',
    titleTipsAria: 'メニュー機能・ヒント紹介',
    tipPinAria: 'ヒントをピン止め',
    tipPinTitle: 'ピン止め',
    tipUnpinTitle: 'ピン止めを解除',
    tipClickMore: 'クリックでヒントを追加',
    infoBadgeAria: '双対多面体の情報',
    infoTooltipCloseTitle: 'タップで閉じる',
    infoTooltipCloseText: 'タップで閉じる ×',
    pieceDropdownAria: '上級ピース数を選択',
    otherVariationsLabel: 'その他',
    otherVariationsSub: (count) => `${count}種類`,
    otherVariationsDropdownAria: 'その他の地球バリエーションを選択',
    otherSubdivisionsLabel: 'その他',
    otherSubdivisionsSub: (count) => `${count}種類`,
    otherSubdivisionsDropdownAria: 'その他の分割手法を選択',
    hudProgress: '進捗',
    hudTimer: 'タイム',
    hudRotationTitle: '球体の回転操作を切り替え',
    hudRotationFree: '回転：自由',
    hudRotationOrbit: '回転：極固定',
    hudLevelNorth: '北を上へ',
    hudLevelNorthTitle: '北を上に戻す',
    hudFocus: '正解の場所',
    hudFocusTitle: '選択中ピースの正解位置へカメラを向けます',
    hudHintOn: 'ヒント ON',
    hudHintOff: 'ヒント OFF',
    hudBgmAria: 'BGM選択',
    hudBgmTitle: 'BGMを選択',
    hudBgmOffOption: 'BGM：OFF',
    hudBgmOptionPrefix: 'BGM：',
    hudBgmVolTitle: 'BGM音量を調整',
    hudBgmVolAria: 'BGM音量',
    hudSeOn: 'SE ON',
    hudSeOff: 'SE OFF',
    hudMenu: 'メニュー',
    hudToastCloseTitle: 'クリックで閉じる',
    hudAdjustBtn: '⚙ 調整',
    hudAdjustTitle: 'ベース球体のコントラスト・ぼかし・彩度を調整',
    hudAdjustDialogAria: '下絵の見た目調整',
    sliderContrast: 'コントラスト',
    sliderContrastAria: 'ベース球体のコントラスト',
    sliderBlur: 'ぼかし',
    sliderBlurAria: 'ベース球体のぼかし強度',
    sliderSaturation: '彩度',
    sliderSaturationAria: 'ベース球体の彩度',
    controlHintFreeCoarse: '1本指で自由回転 ・ 2本指で拡大/ひねり ・ ピースを球体へドラッグ',
    controlHintFreeFine: 'ドラッグ/矢印キーで自由回転 ・ 右/Shift+ドラッグ・Q/Eで傾き ・ ホイールで拡大縮小',
    controlHintOrbitCoarse: 'ドラッグで回転（北が上） ・ ピースを球体へドラッグして配置',
    controlHintOrbitFine: 'ドラッグ/矢印キーで回転（北が上） ・ ホイールで拡大縮小 ・ ピースを球体へドラッグ',
    trayAria: 'ピーストレイ',
    trayTitle: 'ピース',
    trayRemaining: (n) => `残り ${n}`,
    trayComplete: '完成！',
    trayZoom: '🔍 拡大',
    trayZoomed: '🔍 拡大中',
    trayZoomTitle: 'タイルの拡大表示を切り替え',
    trayEmpty: '該当ピースなし',
    trayPieceAria: (num) => `ピース ${num}`,
    completeHeading: (themeLabel) => `${themeLabel}が完成しました！`,
    completeNewBest: '自己ベスト更新！',
    completeStatTheme: 'テーマ',
    completeStatSubdivision: '分割手法',
    completeStatPieces: 'ピース数',
    completeStatMode: 'モード',
    completeStatTime: 'クリアタイム',
    completePlayAgain: 'もう一度あそぶ',
    completeChangeSettings: '設定をかえる',
    pauseHeading: 'メニュー',
    pauseLanguageLabel: '言語 / Language',
    pauseRotationLabel: '回転操作モード',
    pauseRotationFree: '自由回転',
    pauseRotationOrbit: '極固定（北が上）',
    pauseRotationDescFree: '両極を越えて全方向へ自由に回転（Shift/右ドラッグ・Q/E・二本指ひねりで傾き調整）',
    pauseRotationDescOrbit: '北極を上にした安定操作（北極・南極付近で上下回転が止まります）',
    pauseLevelNorth: '北を上へ戻す',
    pauseHintLabel: 'ヒント表示',
    pauseUnderlayLabel: '下絵の見た目調整',
    pauseBgmLabel: 'BGM',
    pauseBgmOffOption: 'OFF（消音）',
    pauseBgmVolumeLabel: 'BGM音量',
    pauseSeOn: '効果音（SE）：ON',
    pauseSeOff: '効果音（SE）：OFF',
    pauseResume: 'パズルをつづける',
    pauseFocus: '正解の場所をみる（正解位置へ回転）',
    pauseRestart: '最初からやり直す',
    pauseBackTitle: 'タイトルへ戻る',
    toastBgmSelected: (label) => `♪ BGM：${label}`,
    toastBgmOff: 'BGMをオフにしました',
    toastRotationFree: '回転モード：自由回転（極を越えて全方位に回転）',
    toastRotationOrbit: '回転モード：極固定（常に北が上）',
    toastHintOn: 'ヒント表示をオンにしました',
    toastHintOff: 'ヒント表示をオフにしました',
    toastSeOn: 'SEをオンにしました',
    toastSeOff: 'SEをオフにしました',
    toastFocusHighlight: 'ピースの正解エリアが光っています',
    langToggleTitle: '言語を切り替え (日本語 / English)',
    langToggleAria: '言語を切り替え',
    resumeSavedTitle: 'つづきから再開',
    resumeSavedMeta: (themeLabel, variationLabel, placed, total, timeStr) => {
      const pct = total > 0 ? Math.floor((placed / total) * 100) : 0;
      return `${themeLabel}（${variationLabel}） ・ ${placed}/${total} (${pct}%) ・ ${timeStr}`;
    },
  },
  en: {
    gameTitle: 'Spherical Jigsaw Puzzle',
    gameSubtitle: 'A 3D spherical jigsaw puzzle divided into curved quads. Snap pieces onto the globe.',
    sectionTheme: 'Theme',
    sectionVariation: () => 'Variation',
    sectionSubdivision: 'Subdivision',
    sectionPieceCount: () => 'Pieces',
    pieceCountText: (count) => `${count} pcs`,
    sectionOptions: 'Options',
    sectionGameMode: 'Game Mode',
    modeRelax: 'Relax',
    modeTimeAttack: 'Time Attack',
    sectionHint: 'Hints',
    hintOnShort: 'ON',
    hintOffShort: 'OFF',
    titleHintOn: 'Hints: ON',
    titleHintOff: 'Hints: OFF',
    bestTimePreview: (themeLabel, count, timeStr) => `${themeLabel} ${count} pcs Best: ${timeStr}`,
    startLoading: 'Preparing Globe...',
    startReady: 'Start Puzzle',
    titleTipsAria: 'Menu features and tips',
    tipPinAria: 'Pin tip',
    tipPinTitle: 'Pin',
    tipUnpinTitle: 'Unpin',
    tipClickMore: 'Click for another tip',
    infoBadgeAria: 'Dual polyhedron info',
    infoTooltipCloseTitle: 'Tap to close',
    infoTooltipCloseText: 'Tap to close ×',
    pieceDropdownAria: 'Select advanced piece count',
    otherVariationsLabel: 'Other',
    otherVariationsSub: (count) => `${count} styles`,
    otherVariationsDropdownAria: 'Select other Earth variations',
    otherSubdivisionsLabel: 'Other',
    otherSubdivisionsSub: (count) => `${count} methods`,
    otherSubdivisionsDropdownAria: 'Select other subdivision methods',
    hudProgress: 'Progress',
    hudTimer: 'Time',
    hudRotationTitle: 'Toggle globe rotation mode',
    hudRotationFree: 'Rotate: Free',
    hudRotationOrbit: 'Rotate: Polar',
    hudLevelNorth: 'North Up',
    hudLevelNorthTitle: 'Align North Pole up',
    hudFocus: 'Show Answer',
    hudFocusTitle: 'Rotate camera directly to the selected piece’s answer spot',
    hudHintOn: 'Hint ON',
    hudHintOff: 'Hint OFF',
    hudBgmAria: 'Select BGM',
    hudBgmTitle: 'Select BGM',
    hudBgmOffOption: 'BGM: OFF',
    hudBgmOptionPrefix: 'BGM: ',
    hudBgmVolTitle: 'Adjust BGM volume',
    hudBgmVolAria: 'BGM Volume',
    hudSeOn: 'SE ON',
    hudSeOff: 'SE OFF',
    hudMenu: 'Menu',
    hudToastCloseTitle: 'Click to dismiss',
    hudAdjustBtn: '⚙ Adjust',
    hudAdjustTitle: 'Adjust base globe contrast, blur, and saturation',
    hudAdjustDialogAria: 'Base globe appearance settings',
    sliderContrast: 'Contrast',
    sliderContrastAria: 'Base globe contrast',
    sliderBlur: 'Blur',
    sliderBlurAria: 'Base globe blur',
    sliderSaturation: 'Saturation',
    sliderSaturationAria: 'Base globe saturation',
    controlHintFreeCoarse: '1-finger free rotate · 2-finger zoom/twist · Drag piece to globe',
    controlHintFreeFine: 'Drag/Arrows to rotate · Right/Shift+Drag or Q/E to roll · Wheel to zoom',
    controlHintOrbitCoarse: 'Drag to rotate (North up) · Drag piece onto globe',
    controlHintOrbitFine: 'Drag/Arrows to rotate (North up) · Wheel to zoom · Drag piece to globe',
    trayAria: 'Piece Tray',
    trayTitle: 'Pieces',
    trayRemaining: (n) => `${n} left`,
    trayComplete: 'Done!',
    trayZoom: '🔍 Zoom',
    trayZoomed: '🔍 Zoomed',
    trayZoomTitle: 'Toggle larger piece tiles',
    trayEmpty: 'No matching pieces',
    trayPieceAria: (num) => `Piece ${num}`,
    completeHeading: (themeLabel) => `${themeLabel} Complete!`,
    completeNewBest: 'New Personal Best!',
    completeStatTheme: 'Theme',
    completeStatSubdivision: 'Subdivision',
    completeStatPieces: 'Pieces',
    completeStatMode: 'Mode',
    completeStatTime: 'Clear Time',
    completePlayAgain: 'Play Again',
    completeChangeSettings: 'Change Settings',
    pauseHeading: 'Menu',
    pauseLanguageLabel: 'Language / 言語',
    pauseRotationLabel: 'Rotation Mode',
    pauseRotationFree: 'Free Rotation',
    pauseRotationOrbit: 'Polar-Locked (North Up)',
    pauseRotationDescFree: 'Rotate freely over both poles (Shift/Right-drag, Q/E, or two-finger twist to roll)',
    pauseRotationDescOrbit: 'Keeps North Pole upright (vertical rotation stops near the poles)',
    pauseLevelNorth: 'Align North Up',
    pauseHintLabel: 'Hints',
    pauseUnderlayLabel: 'Base Globe Appearance',
    pauseBgmLabel: 'BGM',
    pauseBgmOffOption: 'OFF (Muted)',
    pauseBgmVolumeLabel: 'BGM Volume',
    pauseSeOn: 'Sound Effects (SE): ON',
    pauseSeOff: 'Sound Effects (SE): OFF',
    pauseResume: 'Resume Puzzle',
    pauseFocus: 'Show Answer (Rotate to Spot)',
    pauseRestart: 'Restart Puzzle',
    pauseBackTitle: 'Back to Title',
    toastBgmSelected: (label) => `♪ BGM: ${label}`,
    toastBgmOff: 'BGM turned off',
    toastRotationFree: 'Rotation: Free (spin freely over both poles)',
    toastRotationOrbit: 'Rotation: Polar-Locked (North always up)',
    toastHintOn: 'Hints enabled',
    toastHintOff: 'Hints disabled',
    toastSeOn: 'Sound effects enabled',
    toastSeOff: 'Sound effects disabled',
    toastFocusHighlight: 'Answer spot highlighted on the globe',
    langToggleTitle: 'Switch Language (日本語 / English)',
    langToggleAria: 'Switch Language',
    resumeSavedTitle: 'Continue Saved Puzzle',
    resumeSavedMeta: (themeLabel, variationLabel, placed, total, timeStr) => {
      const pct = total > 0 ? Math.floor((placed / total) * 100) : 0;
      return `${themeLabel} (${variationLabel}) · ${placed}/${total} (${pct}%) · ${timeStr}`;
    },
  },
};

export function t(lang: Language = currentLanguage): UiStrings {
  return UI_STRINGS[lang];
}
