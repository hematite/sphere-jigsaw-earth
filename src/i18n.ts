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

export type Language = 'ja' | 'en' | 'fr';

const LANGUAGE_ORDER: readonly Language[] = ['ja', 'en', 'fr'];
const LANG_STORAGE_KEY = 'spherical_jigsaw_earth_lang';

function readStoredLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'en' || raw === 'fr' || raw === 'ja') return raw;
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
  if (lang !== 'ja' && lang !== 'en' && lang !== 'fr') return currentLanguage;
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
  const idx = LANGUAGE_ORDER.indexOf(currentLanguage);
  return setLanguage(LANGUAGE_ORDER[(idx + 1) % LANGUAGE_ORDER.length]);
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
  document.title =
    lang === 'en'
      ? 'Spherical Jigsaw Puzzle'
      : lang === 'fr'
        ? 'Puzzle Sphérique'
        : '球面ジグソーパズル';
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
      badge: 'テーマ・地球',
      title: '非球面ジオイド＆重力異常マップ',
      body: 'インド洋の深い凹みと西太平洋・アイスランドの膨らみを3D形状と重力異常カラー・くっきりした海岸線で再現した「ジオイド」を遊べます。',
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
      title: '正四面体分割',
      body: '最もシンプルな正多面体ベース。気軽に遊べる12ピースから細かい分割まで、独特の3回対称な曲面分割が楽しめます。',
    },
    {
      badge: '分割手法',
      title: '菱形三十面体分割',
      body: '30枚の黄金菱形で球面を覆う美しい分割手法。30ピースから細かな菱形グリッドまで心地よく噛み合います。',
    },
    {
      badge: '分割手法',
      title: '正八面体＆立方体（双対多面体）',
      body: '正八面体と立方体は双対関係にあり、同じピース数で幾何学的に同一の分割になります。カードの「i」アイコンで詳細を確認できます。',
    },
    {
      badge: '分割手法',
      title: 'C60フラーレン分割',
      body: 'サッカーボール状の五角形と六角形をベースにした特殊分割。歯ごたえのある多角形ベースの球面パズルを楽しめます。',
    },
    {
      badge: '分割手法',
      title: '正二十面体分割',
      body: '球面に最も均一に近い20面体ベースの分割。60ピースから緻密な細分割まで均一な形状を楽しめます。',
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
      badge: '自動保存',
      title: 'パズル進行の自動保存',
      body: 'はめたピース・経過時間・ピース形状は自動で保存されます。いつでもタイトルの「つづきから再開」から途中再開できます。',
    },
    {
      badge: '自動保存',
      title: '設定オプションの自動保存',
      body: 'テーマ・バリエーション・分割手法・ピース数・BGM/SE設定・言語は自動保存されます。回転モードと下絵スライダーは再読込時に初期値へ戻ります。',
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
      badge: 'Earth Theme',
      title: 'Non-Spherical Geoid & Gravity Map',
      body: 'Explore Earth’s sculpted 3D Geoid—featuring the Indian Ocean Gravity Low, West Pacific bulge, bold coastlines, and gravity anomaly colors.',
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
      title: 'Tetrahedron Split',
      body: 'Built on the simplest Platonic solid—enjoy a breezy 12-piece warm-up up to intricate meshes with 3-fold spherical symmetry.',
    },
    {
      badge: 'Subdivision',
      title: 'Rhombic Triacontahedron',
      body: '30 golden rhombic faces tiling the sphere—offering uniquely balanced rhombic puzzles from 30 pieces to fine grids.',
    },
    {
      badge: 'Subdivision',
      title: 'Octahedron & Cube Dual Polyhedra',
      body: 'Octahedron and Cube are dual polyhedra, creating identical meshes at matching counts. Tap the "i" badge to learn why!',
    },
    {
      badge: 'Subdivision',
      title: 'C60 Fullerene Split',
      body: 'A soccer-ball pentagon-and-hexagon topology offering uniquely shaped, challenging polyhedral puzzles.',
    },
    {
      badge: 'Subdivision',
      title: 'Icosahedron Split',
      body: 'Near-uniform 20-face spherical subdivision scaling from 60 pieces to finely detailed spherical grids.',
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
      badge: 'Auto-Save',
      title: 'Puzzle Progress Auto-Save',
      body: 'Placed pieces, elapsed time, and piece shapes are saved automatically so you can resume anytime from "Continue Saved Puzzle".',
    },
    {
      badge: 'Auto-Save',
      title: 'Options Auto-Save',
      body: 'Theme, variation, split method, piece count, BGM/SE settings, and language are saved automatically, while rotation mode and visual sliders reset to defaults on reload.',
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
  fr: [
    {
      badge: 'Thème Terre',
      title: 'Variante Terre de nuit',
      body: 'Reconstituez la Terre nocturne en vous guidant grâce aux lueurs dorées des villes à travers les continents.',
    },
    {
      badge: 'Thème Terre',
      title: 'Styles Carte ancienne & Atlas',
      body: 'Suivez les grandes traversées historiques tracées à l’encre noire sur parchemin, ou explorez les courants marins illustrés de l’Atlas.',
    },
    {
      badge: 'Thème Terre',
      title: 'Circulation thermohaline',
      body: 'Suivez le grand tapis roulant océanique — courants chauds corail en surface et flux froids cyan en profondeur — sur des continents gris.',
    },
    {
      badge: 'Thème Terre',
      title: 'Géoïde 3D & Anomalies de gravité',
      body: 'Découvrez le Géoïde non sphérique de la Terre : creux de l’océan Indien, bosse du Pacifique Ouest, côtes marquées et carte gravimétrique.',
    },
    {
      badge: 'Thème Lune',
      title: 'Lune terraformée façon Terre',
      body: 'Au-delà des cratères classiques, explorez une Lune terraformée aux mers bleues, côtes turquoise et hauts plateaux verdoyants.',
    },
    {
      badge: 'Thème Mars',
      title: 'Mars bleue terraformée & Relief',
      body: 'Passez des canyons rouges classiques à une Mars bleue terraformée ou à une carte d’altitude inspirée des données MOLA.',
    },
    {
      badge: 'Thème Voûte céleste',
      title: 'Constellations & Ciel réel',
      body: 'Assemblez le ciel avec les lignes de constellations, ou relevez le défi du Ciel réel aux magnitudes et couleurs stellaires fidèles.',
    },
    {
      badge: 'Thème Animaux',
      title: 'Puzzles d’animaux tout ronds',
      body: 'Trois sphères adorables : Canard en plastique, Panda et Chat tricolore ! Repérez yeux, oreilles, clochette et motifs.',
    },
    {
      badge: 'Subdivision',
      title: 'Subdivision Tétraèdre',
      body: 'Basé sur le plus simple solide de Platon : d’un échauffement détente à 12 pièces jusqu’aux maillages fins à symétrie d’ordre 3.',
    },
    {
      badge: 'Subdivision',
      title: 'Triacontaèdre rhombique',
      body: '30 losanges d’or pavant la sphère pour des puzzles équilibrés, de 30 pièces jusqu’aux grilles losangées très fines.',
    },
    {
      badge: 'Subdivision',
      title: 'Octaèdre & Cube (polyèdres duaux)',
      body: 'L’octaèdre et le cube sont duaux et produisent le même maillage à nombre de pièces égal. Touchez l’icône « i » pour en savoir plus !',
    },
    {
      badge: 'Subdivision',
      title: 'Découpage Fullerène C60',
      body: 'Une topologie ballon de football à pentagones et hexagones offrant des puzzles polyédriques originaux et exigeants.',
    },
    {
      badge: 'Subdivision',
      title: 'Subdivision Icosaèdre',
      body: 'Subdivision quasi uniforme à 20 faces, allant de 60 pièces jusqu’aux défis sphériques très détaillés.',
    },
    {
      badge: 'Modes de jeu',
      title: 'Détente vs Contre-la-montre',
      body: 'Assemblez à votre rythme en mode Détente, ou battez vos propres records en mode Contre-la-montre.',
    },
    {
      badge: 'Aides',
      title: 'Indices lumineux & Voir réponse',
      body: 'Avec Indice ON, la pièce brille près de sa cible. Utilisez « Voir réponse » pour orienter la caméra vers l’emplacement exact.',
    },
    {
      badge: 'Astuces',
      title: 'Rotation libre ou Polaire',
      body: 'Basculez entre Rotation libre (par-dessus les pôles) et Polaire (Nord toujours en haut) depuis la barre ou le menu.',
    },
    {
      badge: 'Affichage',
      title: 'Curseurs du fond de globe',
      body: 'Ouvrez « Régler » en bas à droite en partie pour ajuster en temps réel le contraste, le flou et la saturation du globe.',
    },
    {
      badge: 'Audio',
      title: '11 musiques BGM & Volume',
      body: 'Choisissez parmi 11 pistes — Café, Jazz, Cosmos, Nature, Actu et Météo — et réglez le volume à tout moment.',
    },
    {
      badge: 'Sauvegarde',
      title: 'Sauvegarde auto de la partie',
      body: 'Les pièces placées, le temps écoulé et la forme des pièces sont sauvegardés automatiquement pour reprendre à tout moment via « Reprendre la partie sauvegardée ».',
    },
    {
      badge: 'Sauvegarde',
      title: 'Sauvegarde auto des options',
      body: 'Le thème, la variante, la subdivision, le nombre de pièces, l’audio BGM/SE et la langue sont sauvegardés ; le mode de rotation et les curseurs visuels reviennent par défaut au rechargement.',
    },
    {
      badge: 'À propos',
      title: 'Création & Lien du jeu',
      body: 'Ce jeu a été créé sur Pillowfort. Accédez à la page du jeu ici :',
      linkUrl: 'https://labs.google.com/pillowfort/game/94b00933-5276-44d6-86c4-ed7019abe6a0',
      linkLabel: 'https://labs.google.com/pillowfort/game/94b00933-5276-44d6-86c4-ed7019abe6a0',
    },
    {
      badge: 'Avertissement',
      title: 'Cartes, textes & traductions',
      body: 'La plupart des cartes, textes et traductions ont été générés tels quels par Pillowfort et Gemini ; leur exactitude n’est pas garantie.',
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
  fr: {
    cafe: { label: 'Café Bossa Nova', shortLabel: 'Café' },
    jazz: { label: 'Jazz Doux', shortLabel: 'Jazz' },
    cosmos: { label: 'Ambiance Étoilée', shortLabel: 'Cosmos' },
    cosmos2: { label: 'Cosmos 2 : Orbite Calme', shortLabel: 'Cosmos 2' },
    cosmos3: { label: 'Cosmos 3 : Cristal Stellaire', shortLabel: 'Cosmos 3' },
    cosmos4: { label: 'Cosmos 4 : Dérive Nébuleuse', shortLabel: 'Cosmos 4' },
    nature1: { label: 'Nature 1 : Ruisseau Forestier', shortLabel: 'Nature 1' },
    nature2: { label: 'Nature 2 : Torrent de Canyon', shortLabel: 'Nature 2' },
    nature3: { label: 'Nature 3 : Chants d’Oiseaux', shortLabel: 'Nature 3' },
    news: { label: 'Actu Fusion', shortLabel: 'Actu' },
    weather: { label: 'Météo Light Fusion', shortLabel: 'Météo' },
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
  fr: {
    earth: {
      label: 'Terre',
      subtitle: 'Terres & Mers',
      filterLabels: { all: 'Tout', land: 'Terre', ocean: 'Mer', polar: 'Pôles' },
      badgeLabels: { land: 'Terre', ocean: 'Mer', polar: 'Pôle' },
    },
    moon: {
      label: 'Lune',
      subtitle: 'Cratères',
      filterLabels: { all: 'Tout', land: 'Monts', ocean: 'Mers', polar: 'Pôles' },
      badgeLabels: { land: 'Mont', ocean: 'Mer', polar: 'Pôle' },
    },
    mars: {
      label: 'Mars',
      subtitle: 'Canyons',
      filterLabels: { all: 'Tout', land: 'Monts', ocean: 'Sombre', polar: 'Calottes' },
      badgeLabels: { land: 'Mont', ocean: 'Somb', polar: 'Pôle' },
    },
    celestial: {
      label: 'Céleste',
      subtitle: 'Carte du ciel',
      filterLabels: { all: 'Tout', land: 'Nébuleuse', ocean: 'Espace', polar: 'Pôles' },
      badgeLabels: { land: 'Étoile', ocean: 'Ciel', polar: 'Pôle' },
    },
    animal: {
      label: 'Animaux',
      subtitle: 'Amis ronds',
      filterLabels: { all: 'Tout', land: 'Motif', ocean: 'Fond', polar: 'Pôles' },
      badgeLabels: { land: 'Motif', ocean: 'Corps', polar: 'Pôle' },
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
const TERRAFORM_FILTERS_FR: Record<TrayFilter, string> = { all: 'Tout', land: 'Terre', ocean: 'Mer', polar: 'Calottes' };
const TERRAFORM_BADGES_FR: Record<PieceCategory, string> = { land: 'Terre', ocean: 'Mer', polar: 'Pôle' };

const GEOID_FILTERS_JA: Record<TrayFilter, string> = { all: 'すべて', land: '高重力', ocean: '低重力', polar: '極' };
const GEOID_BADGES_JA: Record<PieceCategory, string> = { land: '高', ocean: '低', polar: '極' };
const GEOID_FILTERS_EN: Record<TrayFilter, string> = { all: 'All', land: 'High', ocean: 'Low', polar: 'Polar' };
const GEOID_BADGES_EN: Record<PieceCategory, string> = { land: 'High', ocean: 'Low', polar: 'Pol' };
const GEOID_FILTERS_FR: Record<TrayFilter, string> = { all: 'Tout', land: 'Positif', ocean: 'Négatif', polar: 'Pôles' };
const GEOID_BADGES_FR: Record<PieceCategory, string> = { land: 'Haut', ocean: 'Bas', polar: 'Pôle' };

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
      geoid: {
        label: 'ジオイド',
        subtitle: '重力異常・非球面',
        filterLabels: GEOID_FILTERS_JA,
        badgeLabels: GEOID_BADGES_JA,
      },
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
      geoid: {
        label: 'Geoid',
        subtitle: 'Gravity Anomaly · 3D',
        filterLabels: GEOID_FILTERS_EN,
        badgeLabels: GEOID_BADGES_EN,
      },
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
  fr: {
    earth: {
      standard: { label: 'Standard', subtitle: 'Satellite' },
      night: { label: 'Terre de nuit', subtitle: 'Lumières urbaines' },
      antique: { label: 'Ancienne', subtitle: 'Routes historiques' },
      atlas: { label: 'Atlas', subtitle: 'Courants marins' },
      thermohaline: { label: 'Thermohaline', subtitle: 'Courants profonds' },
      iceage: { label: 'Âge glaciaire', subtitle: 'Dernier glaciaire' },
      icefree: { label: 'Sans glace', subtitle: 'Mer +65 m · Sans pôles' },
      geoid: {
        label: 'Géoïde',
        subtitle: 'Anomalie de gravité',
        filterLabels: GEOID_FILTERS_FR,
        badgeLabels: GEOID_BADGES_FR,
      },
    },
    moon: {
      standard: { label: 'Standard', subtitle: 'Cratères' },
      terraformed: {
        label: 'Terraformée',
        subtitle: 'Style terrestre',
        filterLabels: TERRAFORM_FILTERS_FR,
        badgeLabels: TERRAFORM_BADGES_FR,
      },
    },
    mars: {
      standard: { label: 'Standard', subtitle: 'Planète rouge' },
      terraformed: {
        label: 'Terraformée',
        subtitle: 'Mars bleue',
        filterLabels: TERRAFORM_FILTERS_FR,
        badgeLabels: TERRAFORM_BADGES_FR,
      },
      elevation: { label: 'Relief', subtitle: 'Style MOLA' },
    },
    celestial: {
      standard: { label: 'Constellations', subtitle: 'Lignes stellaires' },
      starfield: { label: 'Ciel réel', subtitle: 'Couleurs vraies' },
    },
    animal: {
      duck: { label: 'Canard', subtitle: 'Éclaboussures' },
      panda: { label: 'Panda', subtitle: 'Bambou' },
      calico: { label: 'Chat tricolore', subtitle: 'Clochette & taches' },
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
  fr: {
    octahedron: { label: 'Octaèdre', subtitle: '8 faces × 3' },
    cube: { label: 'Cube', subtitle: 'Grille 6 faces' },
    tetrahedron: { label: 'Tétraèdre', subtitle: '4 faces × 3' },
    triacontahedron: { label: 'Rhombique 30', subtitle: '30 losanges' },
    icosahedron: { label: 'Icosaèdre', subtitle: '20 faces × 3' },
    fullerene: { label: 'Fullerène C60', subtitle: 'Pent + Hex' },
  },
};

const POLYHEDRON_BASE_QUAD_COUNTS: Record<SubdivisionMethod, number> = {
  octahedron: 24,
  cube: 6,
  tetrahedron: 12,
  triacontahedron: 30,
  icosahedron: 60,
  fullerene: 180,
};

/**
 * Number of base-quad edges along one polyhedron face edge:
 * - Quad-face polyhedra (cube, rhombic triacontahedron): 1 base-quad edge per face edge.
 * - Triangular / pentagonal / hexagonal-face polyhedra (octahedron, tetrahedron, icosahedron,
 *   C60 fullerene): each face edge is split at its midpoint into 2 base-quad edges.
 */
const POLYHEDRON_EDGE_QUAD_FACTOR: Record<SubdivisionMethod, number> = {
  octahedron: 2,
  cube: 1,
  tetrahedron: 2,
  triacontahedron: 1,
  icosahedron: 2,
  fullerene: 2,
};

/**
 * Returns the localized pieces-per-edge label for a piece count button/dropdown item.
 * e.g., Octahedron 96 pcs -> "4分割/辺" / "4 per edge" / "4 par arête"
 */
export function getPerFaceSplitLabel(
  method: SubdivisionMethod,
  count: PieceCount,
  lang: Language = currentLanguage,
): string {
  const baseQuads = POLYHEDRON_BASE_QUAD_COUNTS[method] ?? 24;
  const subdivisions = Math.max(1, Math.round(Math.sqrt(count / baseQuads)));
  const edgePieces = subdivisions * (POLYHEDRON_EDGE_QUAD_FACTOR[method] ?? 1);
  if (lang === 'ja') return `${edgePieces}分割/辺`;
  if (lang === 'fr') return `${edgePieces} par arête`;
  return `${edgePieces} per edge`;
}

export function getLocalizedSubdivisionDualInfo(
  method: SubdivisionMethod,
  lang: Language = currentLanguage,
): string | null {
  if (lang === 'fr') {
    switch (method) {
      case 'octahedron':
        return 'Polyèdre dual : Cube. Géométriquement identique au Cube dans ce jeu pour tous les nombres de pièces communs — diviser chaque face de l’octaèdre en 3 quadrilatères produit exactement le même maillage sphérique de 24 quadrilatères qu’un découpage 2×2 par face du cube.';
      case 'cube':
        return 'Polyèdre dual : Octaèdre. Géométriquement identique à l’Octaèdre dans ce jeu pour tous les nombres de pièces communs — un découpage 2×2 par face du cube produit exactement le même maillage sphérique de 24 quadrilatères que la division de chaque face de l’octaèdre en 3 quadrilatères.';
      case 'tetrahedron':
        return 'Polyèdre dual : Tétraèdre (auto-dual). Avec 4 sommets et 4 faces, échanger faces et sommets redonne un tétraèdre régulier — le seul solide de Platon auto-dual.';
      case 'triacontahedron':
        return 'Polyèdre dual : Icosidodécaèdre (solide d’Archimède). Solide de Catalan composé de 30 losanges d’or — relier les centres de ses faces forme l’icosidodécaèdre à 20 triangles et 12 pentagones.';
      case 'icosahedron':
        return 'Polyèdre dual : Dodécaèdre régulier. Diviser chaque face de l’icosaèdre en 3 quadrilatères (60 au total) produit exactement le même maillage sphérique que diviser chacun des 12 pentagones du dodécaèdre en 5 quadrilatères.';
      case 'fullerene':
        return 'Polyèdre dual : Pentakidodécaèdre (dual de l’icosaèdre tronqué). Cette forme de ballon de football compte 12 pentagones et 20 hexagones ; son dual est un solide de Catalan à 60 triangles isocèles.';
    }
  }
  if (lang === 'en') {
    switch (method) {
      case 'octahedron':
        return 'Dual polyhedron: Cube. Geometrically identical to Cube in this game at all matching piece counts—splitting each octahedron face into 3 quads produces the exact same 24-quad spherical mesh as a 2×2 split per cube face.';
      case 'cube':
        return 'Dual polyhedron: Octahedron. Geometrically identical to Octahedron in this game at all matching piece counts—a 2×2 split per cube face produces the exact same 24-quad spherical mesh as splitting each octahedron face into 3 quads.';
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
      return '双対多面体：立方体（正六面体）。このゲーム内の「立方体」と全ピース数で幾何学的に同一の分割になります。正八面体の各面3分割（24四角形）と立方体の各面2×2分割が完全に一致します。';
    case 'cube':
      return '双対多面体：正八面体。このゲーム内の「正八面体」と全ピース数で幾何学的に同一の分割になります。立方体の各面2×2分割と正八面体の各面3分割（24四角形）が完全に一致します。';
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
  fr: {
    octahedron: { left: 'Octaèdre', right: 'Cube' },
    cube: { left: 'Cube', right: 'Octaèdre' },
    tetrahedron: { left: 'Tétraèdre', right: 'Tétraèdre (Auto-dual)' },
    triacontahedron: { left: 'Rhombique 30', right: 'Icosidodécaèdre' },
    icosahedron: { left: 'Icosaèdre', right: 'Dodécaèdre' },
    fullerene: { left: 'Fullerène C60', right: 'Pentakidodécaèdre' },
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

  if (lang === 'fr') {
    if (method === 'octahedron') {
      return `Géométriquement identique au Cube ${count} pcs (${4 * k * k} / face). L’octaèdre et le cube étant des polyèdres duaux, diviser chaque face de l’octaèdre en 3 quadrilatères (24 au total) produit exactement le même maillage sphérique qu’un découpage 2×2 par face du cube.`;
    }
    return `Géométriquement identique à l’Octaèdre ${count} pcs (${3 * k * k} / face). Le cube et l’octaèdre étant des polyèdres duaux, un découpage 2×2 par face du cube produit exactement le même maillage sphérique de 24 quadrilatères que la division de chaque face de l’octaèdre en 3 quadrilatères.`;
  }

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
  pauseLandmarkLabel: string;
  pauseLandmarkAll: string;
  pauseLandmarkSingle: string;
  pauseLandmarkOff: string;
  pauseLandmarkFontLabel: string;
  pauseLandmarkFontSmall: string;
  pauseLandmarkFontMedium: string;
  pauseLandmarkFontLarge: string;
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
    pauseLanguageLabel: '言語 / Language / Langue',
    pauseRotationLabel: '回転操作モード',
    pauseRotationFree: '自由回転',
    pauseRotationOrbit: '極固定（北が上）',
    pauseRotationDescFree: '両極を越えて全方向へ自由に回転（Shift/右ドラッグ・Q/E・二本指ひねりで傾き調整）',
    pauseRotationDescOrbit: '北極を上にした安定操作（北極・南極付近で上下回転が止まります）',
    pauseLevelNorth: '北を上へ戻す',
    pauseHintLabel: 'ヒント表示',
    pauseLandmarkLabel: 'ランドマーク解説',
    pauseLandmarkAll: 'すべて表示',
    pauseLandmarkSingle: '1つに制限',
    pauseLandmarkOff: '出さない',
    pauseLandmarkFontLabel: '解説の文字サイズ',
    pauseLandmarkFontSmall: '小',
    pauseLandmarkFontMedium: '中',
    pauseLandmarkFontLarge: '大',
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
    langToggleTitle: '言語を切り替え (日本語 / English / Français)',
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
    pauseLanguageLabel: 'Language / 言語 / Langue',
    pauseRotationLabel: 'Rotation Mode',
    pauseRotationFree: 'Free Rotation',
    pauseRotationOrbit: 'Polar-Locked (North Up)',
    pauseRotationDescFree: 'Rotate freely over both poles (Shift/Right-drag, Q/E, or two-finger twist to roll)',
    pauseRotationDescOrbit: 'Keeps North Pole upright (vertical rotation stops near the poles)',
    pauseLevelNorth: 'Align North Up',
    pauseHintLabel: 'Hints',
    pauseLandmarkLabel: 'Landmark Info',
    pauseLandmarkAll: 'All',
    pauseLandmarkSingle: 'Limit to 1',
    pauseLandmarkOff: 'OFF',
    pauseLandmarkFontLabel: 'Info Text Size',
    pauseLandmarkFontSmall: 'Small',
    pauseLandmarkFontMedium: 'Medium',
    pauseLandmarkFontLarge: 'Large',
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
    langToggleTitle: 'Switch Language (日本語 / English / Français)',
    langToggleAria: 'Switch Language',
    resumeSavedTitle: 'Continue Saved Puzzle',
    resumeSavedMeta: (themeLabel, variationLabel, placed, total, timeStr) => {
      const pct = total > 0 ? Math.floor((placed / total) * 100) : 0;
      return `${themeLabel} (${variationLabel}) · ${placed}/${total} (${pct}%) · ${timeStr}`;
    },
  },
  fr: {
    gameTitle: 'Puzzle Sphérique',
    gameSubtitle: 'Un puzzle 3D sur sphère découpée en quadrilatères courbes. Emboîtez chaque pièce sur le globe.',
    sectionTheme: 'Thème',
    sectionVariation: () => 'Variante',
    sectionSubdivision: 'Subdivision',
    sectionPieceCount: () => 'Pièces',
    pieceCountText: (count) => `${count} pcs`,
    sectionOptions: 'Options',
    sectionGameMode: 'Mode de jeu',
    modeRelax: 'Détente',
    modeTimeAttack: 'Contre-la-montre',
    sectionHint: 'Indices',
    hintOnShort: 'ON',
    hintOffShort: 'OFF',
    titleHintOn: 'Indices : ON',
    titleHintOff: 'Indices : OFF',
    bestTimePreview: (themeLabel, count, timeStr) => `${themeLabel} ${count} pcs Record : ${timeStr}`,
    startLoading: 'Préparation du globe...',
    startReady: 'Commencer',
    titleTipsAria: 'Fonctionnalités et astuces',
    tipPinAria: 'Épingler l’astuce',
    tipPinTitle: 'Épingler',
    tipUnpinTitle: 'Détacher',
    tipClickMore: 'Cliquer pour une autre astuce',
    infoBadgeAria: 'Info polyèdre dual',
    infoTooltipCloseTitle: 'Toucher pour fermer',
    infoTooltipCloseText: 'Toucher pour fermer ×',
    pieceDropdownAria: 'Choisir un nombre de pièces avancé',
    otherVariationsLabel: 'Autres',
    otherVariationsSub: (count) => `${count} styles`,
    otherVariationsDropdownAria: 'Choisir une autre variante de la Terre',
    otherSubdivisionsLabel: 'Autres',
    otherSubdivisionsSub: (count) => `${count} méthodes`,
    otherSubdivisionsDropdownAria: 'Choisir une autre méthode de subdivision',
    hudProgress: 'Progrès',
    hudTimer: 'Temps',
    hudRotationTitle: 'Changer le mode de rotation du globe',
    hudRotationFree: 'Rotation : Libre',
    hudRotationOrbit: 'Rotation : Polaire',
    hudLevelNorth: 'Nord en haut',
    hudLevelNorthTitle: 'Aligner le pôle Nord vers le haut',
    hudFocus: 'Voir réponse',
    hudFocusTitle: 'Orienter la caméra vers l’emplacement exact de la pièce sélectionnée',
    hudHintOn: 'Indice ON',
    hudHintOff: 'Indice OFF',
    hudBgmAria: 'Choisir la musique',
    hudBgmTitle: 'Choisir la musique',
    hudBgmOffOption: 'BGM : OFF',
    hudBgmOptionPrefix: 'BGM : ',
    hudBgmVolTitle: 'Régler le volume BGM',
    hudBgmVolAria: 'Volume BGM',
    hudSeOn: 'SE ON',
    hudSeOff: 'SE OFF',
    hudMenu: 'Menu',
    hudToastCloseTitle: 'Cliquer pour fermer',
    hudAdjustBtn: '⚙ Régler',
    hudAdjustTitle: 'Régler le contraste, le flou et la saturation du globe',
    hudAdjustDialogAria: 'Réglages d’apparence du globe',
    sliderContrast: 'Contraste',
    sliderContrastAria: 'Contraste du globe de base',
    sliderBlur: 'Flou',
    sliderBlurAria: 'Flou du globe de base',
    sliderSaturation: 'Saturation',
    sliderSaturationAria: 'Saturation du globe de base',
    controlHintFreeCoarse: '1 doigt : rotation libre · 2 doigts : zoom/inclinaison · Glisser une pièce',
    controlHintFreeFine: 'Glisser/Flèches : tourner · Clic droit/Maj+Glisser ou Q/E : incliner · Molette : zoom',
    controlHintOrbitCoarse: 'Glisser pour tourner (Nord en haut) · Glisser une pièce sur le globe',
    controlHintOrbitFine: 'Glisser/Flèches : tourner (Nord en haut) · Molette : zoom · Glisser une pièce',
    trayAria: 'Plateau de pièces',
    trayTitle: 'Pièces',
    trayRemaining: (n) => `Reste ${n}`,
    trayComplete: 'Terminé !',
    trayZoom: '🔍 Zoom',
    trayZoomed: '🔍 Agrandi',
    trayZoomTitle: 'Agrandir les vignettes de pièces',
    trayEmpty: 'Aucune pièce correspondante',
    trayPieceAria: (num) => `Pièce ${num}`,
    completeHeading: (themeLabel) => `${themeLabel} terminé !`,
    completeNewBest: 'Nouveau record personnel !',
    completeStatTheme: 'Thème',
    completeStatSubdivision: 'Subdivision',
    completeStatPieces: 'Pièces',
    completeStatMode: 'Mode',
    completeStatTime: 'Temps final',
    completePlayAgain: 'Rejouer',
    completeChangeSettings: 'Changer les réglages',
    pauseHeading: 'Menu',
    pauseLanguageLabel: 'Langue / Language / 言語',
    pauseRotationLabel: 'Mode de rotation',
    pauseRotationFree: 'Rotation libre',
    pauseRotationOrbit: 'Polaire (Nord en haut)',
    pauseRotationDescFree: 'Tournez librement par-dessus les pôles (Maj/Clic droit, Q/E ou rotation à deux doigts)',
    pauseRotationDescOrbit: 'Garde le pôle Nord en haut (la rotation verticale s’arrête près des pôles)',
    pauseLevelNorth: 'Remettre le Nord en haut',
    pauseHintLabel: 'Indices',
    pauseLandmarkLabel: 'Infos repères',
    pauseLandmarkAll: 'Tout',
    pauseLandmarkSingle: '1 max',
    pauseLandmarkOff: 'OFF',
    pauseLandmarkFontLabel: 'Taille du texte',
    pauseLandmarkFontSmall: 'Petit',
    pauseLandmarkFontMedium: 'Moyen',
    pauseLandmarkFontLarge: 'Grand',
    pauseUnderlayLabel: 'Apparence du fond de globe',
    pauseBgmLabel: 'BGM',
    pauseBgmOffOption: 'OFF (Muet)',
    pauseBgmVolumeLabel: 'Volume BGM',
    pauseSeOn: 'Effets sonores (SE) : ON',
    pauseSeOff: 'Effets sonores (SE) : OFF',
    pauseResume: 'Reprendre le puzzle',
    pauseFocus: 'Voir la réponse (orienter la caméra)',
    pauseRestart: 'Recommencer',
    pauseBackTitle: 'Retour à l’accueil',
    toastBgmSelected: (label) => `♪ BGM : ${label}`,
    toastBgmOff: 'Musique BGM coupée',
    toastRotationFree: 'Rotation : Libre (rotation libre par-dessus les pôles)',
    toastRotationOrbit: 'Rotation : Polaire (Nord toujours en haut)',
    toastHintOn: 'Indices activés',
    toastHintOff: 'Indices désactivés',
    toastSeOn: 'Effets sonores activés',
    toastSeOff: 'Effets sonores désactivés',
    toastFocusHighlight: 'Zone correcte illuminée sur le globe',
    langToggleTitle: 'Changer de langue (日本語 / English / Français)',
    langToggleAria: 'Changer de langue',
    resumeSavedTitle: 'Reprendre la partie sauvegardée',
    resumeSavedMeta: (themeLabel, variationLabel, placed, total, timeStr) => {
      const pct = total > 0 ? Math.floor((placed / total) * 100) : 0;
      return `${themeLabel} (${variationLabel}) · ${placed}/${total} (${pct}%) · ${timeStr}`;
    },
  },
};

export function t(lang: Language = currentLanguage): UiStrings {
  return UI_STRINGS[lang];
}
