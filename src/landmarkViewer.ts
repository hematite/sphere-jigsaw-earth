import { t as getI18n, toggleLanguage, type Language } from './i18n';
import { getAllLandmarkDatasets, type GlobeLandmark, type LandmarkDatasetInfo } from './landmarks';
import { getLocalizedLandmark } from './landmarksEn';
import { getLandmarkLink } from './landmarkLinks';

interface DatasetOverviewMeta {
  title: Record<Language, string>;
  themeLabel: Record<Language, string>;
  summary: Record<Language, string>;
  editorialPolicy: Record<Language, string>;
}

const DATASET_META: Record<string, DatasetOverviewMeta> = {
  'earth:standard': {
    title: {
      ja: '地球：標準・地図帳',
      en: 'Earth: Standard & Atlas',
      fr: 'Terre : Standard & Atlas',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: '衛星写真ベースの標準地球・地図帳バリエーションに収録された世界各地の主要地形・海溝・山脈・諸島・海峡のランドマーク集です。',
      en: 'Major landforms, ocean trenches, mountain ranges, archipelagos, and straits featured on the Standard satellite and Atlas Earth globes.',
      fr: 'Grands reliefs, fosses océaniques, chaînes montagneuses, archipels et détroits présents sur les globes Terre Standard et Atlas.',
    },
    editorialPolicy: {
      ja: 'パズルピースを配置した際に「視覚的な目印」として位置を特定しやすい特徴（海岸線の形・海溝の濃紺・砂漠や山脈の色彩）を中心に解説を構成しています。',
      en: 'Descriptions highlight visual landmarks—coastline silhouettes, deep trench colors, deserts, and mountain belts—to help players orient pieces on the sphere.',
      fr: 'Les fiches mettent en avant des repères visuels (contours côtiers, teintes des fosses, déserts et chaînes) pour faciliter le repérage sur la sphère.',
    },
  },
  'earth:night': {
    title: {
      ja: '地球：夜の地球',
      en: 'Earth: Night Earth',
      fr: 'Terre : Terre de nuit',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: '夜間衛星光（VIIRS Black Marble）から浮かび上がる世界の大都市圏、沿岸の光ベルト、ナイル川やシベリア鉄道沿いの光の筋などを解説します。',
      en: 'Explore metropolitan light belts, river corridors like the Nile, transcontinental rail threads, and fishing-fleet glows visible from orbit at night.',
      fr: 'Découvrez les ceintures lumineuses urbaines, le ruban du Nil, les axes ferroviaires et les lueurs nocturnes observés depuis l’orbite.',
    },
    editorialPolicy: {
      ja: '昼間の地形ではなく「光の分布パターン・密度・暗闇との対比」を手がかりに世界各地を読み解く構成になっています。',
      en: 'Focuses on urban light patterns, intensity contrasts, and dark regions (deserts, rainforests, oceans) rather than daytime terrain.',
      fr: 'Met l’accent sur les motifs lumineux urbains, les contrastes de densité et les zones sombres plutôt que sur le relief diurne.',
    },
  },
  'earth:antique': {
    title: {
      ja: '地球：古地図（探検航海）',
      en: 'Earth: Antique Voyages',
      fr: 'Terre : Carte ancienne',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: 'ポリネシア拡散、ヴァイキング、鄭和、コロンブス、マゼラン、クック、ビーグル号、チャレンジャー号、極地探検など全13本の歴史的航路の要衝を収録しています。',
      en: 'Key waypoints and ports across 13 historic voyages—from Polynesian voyaging, Zheng He, and Magellan to Cook, HMS Beagle, Challenger, and polar expeditions.',
      fr: 'Étapes clés de 13 grands voyages historiques : Polynésie, Zheng He, Magellan, Cook, HMS Beagle, Challenger et expéditions polaires.',
    },
    editorialPolicy: {
      ja: '古地図上の黒インク航路（実線・破線・点線）の結節点と1対1で対応し、各航海の時代背景と地理的意義を簡潔に紹介しています。',
      en: 'Each entry pairs directly with route junctions on the parchment globe, summarizing historical context and navigational significance.',
      fr: 'Chaque entrée correspond aux nœuds des routes tracées sur le parchemin, résumant leur contexte historique et maritime.',
    },
  },
  'earth:thermohaline': {
    title: {
      ja: '地球：熱塩循環',
      en: 'Earth: Thermohaline',
      fr: 'Terre : Circulation thermohaline',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: '表層暖流と深層寒流が約1,000〜2,000年かけて全海洋を巡る「グローバル・コンベアベルト」の沈み込み海域・湧昇域・主要海流を解説します。',
      en: 'Covers the global ocean conveyor belt: deep-water formation zones, upwelling regions, warm surface currents, and cold abyssal flows.',
      fr: 'Présente le tapis roulant océanique mondial : zones de plongée d’eaux profondes, remontées, courants chauds de surface et courants froids abyssaux.',
    },
    editorialPolicy: {
      ja: '赤〜橙の表層暖流と濃青の深層寒流の交差・分岐ポイントを中心に、気候調整メカニズムと海洋物理学的な役割を解説しています。',
      en: 'Focuses on crossings and bifurcations between warm red/orange surface streams and cold deep blue currents, explaining their climate impact.',
      fr: 'Met en lumière les croisements entre courants chauds de surface et courants froids profonds, ainsi que leur rôle climatique.',
    },
  },
  'earth:iceage': {
    title: {
      ja: '地球：氷河期（最終氷期）',
      en: 'Earth: Ice Age (LGM)',
      fr: 'Terre : Âge glaciaire',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: '約2万年前の最終氷期最盛期（海面約-120m）に現れたベーリング陸橋・スンダランド・サフル大陸・ドッガーランドや巨大氷床を解説します。',
      en: 'Features exposed Ice Age land bridges (Beringia, Sundaland, Sahul, Doggerland) and massive continental ice sheets from the Last Glacial Maximum (~20,000 years ago).',
      fr: 'Décrit les ponts terrestres du dernier maximum glaciaire (Béringie, Sundaland, Sahul, Doggerland) et les immenses calottes glaciaires.',
    },
    editorialPolicy: {
      ja: '現代の海岸線との違いや、人類・動物相の移動ルートになった陸橋地形に注目して解説を構成しています。',
      en: 'Highlights differences from modern coastlines and how lowered sea levels opened prehistoric migration corridors.',
      fr: 'Souligne les différences avec les côtes actuelles et le rôle des terres émergées dans les migrations préhistoriques.',
    },
  },
  'earth:icefree': {
    title: {
      ja: '地球：氷解後（+65m）',
      en: 'Earth: Ice-Free (+65m)',
      fr: 'Terre : Sans glace (+65 m)',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: '全氷床が融解し海面が約+65m上昇した仮想地球。水没する低地平野・内海化地域と、氷床の下から現れるグリーンランド・南極の岩盤地形を収録しています。',
      en: 'A hypothetical ice-free Earth with +65 m sea level rise, highlighting submerged coastal plains, new inland seas, and ice-free Antarctic and Greenland bedrock.',
      fr: 'Une Terre hypothétique sans glace (+65 m) montrant les plaines submergées, les nouvelles mers intérieures et le socle rocheux polaire mis à nu.',
    },
    editorialPolicy: {
      ja: '標高0〜65mの水没域と、氷床除去後に露出する未知の多島海・内海地形の対比をわかりやすく整理しています。',
      en: 'Contrasts inundated lowlands (0–65 m elevation) with newly revealed polar archipelagos and interior basins.',
      fr: 'Met en contraste les basses terres inondées et les archipels ou bassins intérieurs révélés sous les glaces.',
    },
  },
  'earth:geoid': {
    title: {
      ja: '地球：ジオイド（重力・立体地形）',
      en: 'Earth: 3D Geoid',
      fr: 'Terre : Géoïde 3D',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: 'インド洋の巨大低重力異常や西太平洋の高重力異常、回転楕円体の赤道膨らみ、エベレストとチンボラソ山の距離逆転など重力と形状の科学を解説します。',
      en: 'Explores major gravity anomalies (Indian Ocean Geoid Low, West Pacific High), equatorial bulge, and why Mount Chimborazo is farther from Earth’s center than Everest.',
      fr: 'Explore les grandes anomalies de gravité (creux de l’océan Indien, bosse du Pacifique Ouest), le renflement équatorial et le relief 3D.',
    },
    editorialPolicy: {
      ja: 'ジオイド（重力異常）4,000倍・扁平率40倍・陸上標高80倍の立体モデルとカラーマップの凹凸に対応させ、地球内部の質量分布と重力の関係を解説しています。',
      en: 'Aligned with the 4,000× gravity anomaly, 40× oblateness, and 80× topography 3D deformation, linking surface bulges and lows to mantle mass distribution.',
      fr: 'Associé au modèle 3D (gravité ×4 000, aplatissement ×40, relief ×80), expliquant le lien entre répartition des masses internes et gravité.',
    },
  },
  'earth:telecom': {
    title: {
      ja: '地球：通信網（光ケーブル・古電信網）',
      en: 'Earth: Comm Network',
      fr: 'Terre : Réseau de comm.',
    },
    themeLabel: { ja: '地球', en: 'Earth', fr: 'Terre' },
    summary: {
      ja: '1794年のシャップ式をはじめ欧州各地へ広がった腕木通信網と1850〜1851年ドーバー海峡海底ケーブル、19〜20世紀初頭の国際海底電信網、現代の光ファイバー網まで31拠点を収録しています。',
      en: '31 historic and modern communication hubs—from Europe’s optical semaphore networks (France, Britain, Prussia, Sweden, Russia) and the 1850–1851 Dover Strait cable to 19th-century global telegraph trunks and modern optical fiber corridors.',
      fr: '31 nœuds historiques et modernes : réseaux optiques européens (France, Grande-Bretagne, Prusse, Suède, Russie), câble du pas de Calais (1850–1851), grands câbles du XIXe siècle et dorsales optiques contemporaines.',
    },
    editorialPolicy: {
      ja: 'WGS84補正済み海岸線の上に、シアン発光線の現代光ファイバー網とセピア線の近代以前電信網を2層で重ね、通信史の連続性とチョークポイントを解説しています。',
      en: 'Layers glowing cyan modern fiber networks beneath sepia historic telegraph trunks on a WGS84-rectified coastline, highlighting historical continuity and chokepoints.',
      fr: 'Superpose les câbles télégraphiques anciens (sépia) aux fibres optiques modernes (cyan) sur un fond côtier rectifié WGS84, soulignant continuité historique et points de passage.',
    },
  },
  'moon:standard': {
    title: {
      ja: '月面（標準・標高）',
      en: 'Moon (Standard & Elevation)',
      fr: 'Lune (Standard & Relief)',
    },
    themeLabel: { ja: '月面', en: 'Moon', fr: 'Lune' },
    summary: {
      ja: '静かの海・嵐の大洋などの月海、ティコ・コペルニクスなどの光条クレーター、裏側の南極エイトケン盆地など月面の主要地形を収録しています。',
      en: 'Iconic lunar maria (Tranquillity, Procellarum), bright ray craters (Tycho, Copernicus), and far-side basins like South Pole–Aitken.',
      fr: 'Mers lunaires emblématiques, cratères à rayons brillants (Tycho, Copernic) et grands bassins de la face cachée.',
    },
    editorialPolicy: {
      ja: '標準月面の明暗コントラストとLOLA風標高マップの高低差、アポロ着陸地点などの探査史を組み合わせて解説しています。',
      en: 'Combines dark-mare vs. bright-highland visual cues, LOLA elevation relief, and Apollo/robotic lunar exploration history.',
      fr: 'Allie repères visuels (mers sombres, hauts plateaux, relief LOLA) et histoire de l’exploration lunaire.',
    },
  },
  'moon:terraformed': {
    title: {
      ja: '月面：テラフォーム',
      en: 'Moon: Terraformed',
      fr: 'Lune : Terraformée',
    },
    themeLabel: { ja: '月面', en: 'Moon', fr: 'Lune' },
    summary: {
      ja: '月面の低地（月海・巨大盆地）に水を湛え、高地に緑と極冠が広がった仮想テラフォーム月の海と大陸を解説します。',
      en: 'Imagines the lunar maria and deep basins filled with oceans, turning lunar highlands into green continents and polar ice caps.',
      fr: 'Imagine les mers et bassins lunaires remplis d’océans, transformant les hauts plateaux en continents verdoyants.',
    },
    editorialPolicy: {
      ja: '実際の月面標高（LOLA DEM）に基づき、どのクレーターや月海が海・内海・島になるかを解説しています。',
      en: 'Grounded in real lunar elevation (LOLA DEM), showing which craters and maria become oceans, inland seas, or islands.',
      fr: 'Basé sur l’altimétrie lunaire réelle, indiquant quels cratères et bassins deviennent mers, lacs ou îles.',
    },
  },
  'mars:standard': {
    title: {
      ja: '火星（標準・標高）',
      en: 'Mars (Standard & Elevation)',
      fr: 'Mars (Standard & Relief)',
    },
    themeLabel: { ja: '火星', en: 'Mars', fr: 'Mars' },
    summary: {
      ja: '太陽系最大の火山オリンポス山、マリネリス峡谷、タルシス三山、ヘラス盆地、両極冠など火星の代表的な地形・探査着陸地を収録しています。',
      en: 'Olympus Mons, Valles Marineris, Tharsis volcanoes, Hellas Basin, polar ice caps, and landmark Mars rover landing sites.',
      fr: 'Olympus Mons, Valles Marineris, volcans de Tharsis, bassin d’Hellas, calottes polaires et sites d’atterrissage des rovers.',
    },
    editorialPolicy: {
      ja: '標準火星の明暗模様とMOLA準拠の標高マップの高低差（北半球低地・南半球高地・巨大火山・衝突盆地）を組み合わせて解説しています。',
      en: 'Combines classic Mars albedo features with true MOLA elevation relief (northern lowlands, southern highlands, giant volcanoes, and impact basins).',
      fr: 'Allie les contrastes d’albédo classiques au relief altimétrique MOLA (plaines nord, hautes terres sud, volcans géants et bassins).',
    },
  },
  'mars:terraformed': {
    title: {
      ja: '火星：テラフォーム',
      en: 'Mars: Terraformed',
      fr: 'Mars : Terraformée',
    },
    themeLabel: { ja: '火星', en: 'Mars', fr: 'Mars' },
    summary: {
      ja: 'MOLA標高基準（海面 -1.85 km）と気候・植生モデルに基づき、北半球のボレアリス大洋やヘラス・アルギュレ内海、冠雪火山と緑の大陸を解説します。',
      en: 'Explores the Borealis Ocean, Hellas & Argyre inland seas, snow-capped shield volcanoes, and climate-driven biomes modeled from MOLA topography (-1.85 km sea level).',
      fr: 'Explore l’océan Boréal, les mers d’Hellas et d’Argyre, les volcans enneigés et les biomes climatiques modélisés sur la topographie MOLA (niveau marin -1,85 km).',
    },
    editorialPolicy: {
      ja: 'MOLA実測標高に基づく水没判定・大陸棚・高度減率による冠雪・海洋性保湿や雨陰効果・古典的「〜の海」の海盆化など、テラフォーム化処理の知見を交えて解説しています。',
      en: 'Incorporates terraforming insights—MOLA sea-level flooding, continental shelves, lapse-rate snowlines, maritime moisture vs. rain shadows, and flooded classical Martian maria.',
      fr: 'Intègre les principes de terraformation : submersion MOLA, plateaux continentaux, neiges d’altitude, humidité maritime ou ombres pluviométriques et mers martiennes classiques.',
    },
  },
  'celestial:standard': {
    title: {
      ja: '天球：星座図',
      en: 'Celestial: Constellations',
      fr: 'Céleste : Constellations',
    },
    themeLabel: { ja: '天球', en: 'Celestial', fr: 'Céleste' },
    summary: {
      ja: 'オリオン座・おおぐま座・さそり座・みなみじゅうじ座など全天の主要星座と天の川、1等星の位置を解説します。',
      en: 'Major constellations across both hemispheres—Orion, Ursa Major, Scorpius, Crux—along with the Milky Way and first-magnitude stars.',
      fr: 'Principales constellations des deux hémisphères (Orion, Grande Ourse, Scorpion, Croix du Sud), Voie lactée et étoiles brillantes.',
    },
    editorialPolicy: {
      ja: '星座線の形と明るい恒星の並びを目印に、季節の星空や天球上の位置関係を直感的に学べる構成です。',
      en: 'Uses constellation line shapes and bright star patterns to help locate seasonal skies around the celestial sphere.',
      fr: 'S’appuie sur le tracé des constellations et les étoiles brillantes pour se repérer sur la sphère céleste.',
    },
  },
  'celestial:starfield': {
    title: {
      ja: '天球：実視星空',
      en: 'Celestial: Real Sky',
      fr: 'Céleste : Ciel réel',
    },
    themeLabel: { ja: '天球', en: 'Celestial', fr: 'Céleste' },
    summary: {
      ja: '星座線のないリアルな星空（視等級・スペクトル星色）で、シリウス・ベテルギウス・リゲル・大マゼラン雲などの名天体をたどる解説集です。',
      en: 'Constellation-free stargazing guide focusing on true star colors, apparent magnitudes, bright stars, and deep-sky marvels like the Magellanic Clouds.',
      fr: 'Guide du ciel réel sans tracés : couleurs spectrales des étoiles, magnitudes apparentes et merveilles comme les Nuages de Magellan.',
    },
    editorialPolicy: {
      ja: '青白・白・黄・橙赤の星色コントラストや天の川の濃淡など、実際の夜空観察に役立つ特徴を中心に解説しています。',
      en: 'Emphasizes spectral color contrasts (blue-white to orange-red) and Milky Way bands just as seen under dark skies.',
      fr: 'Met l’accent sur les contrastes de couleurs spectrales et les nuages de la Voie lactée tels qu’observés à l’œil nu.',
    },
  },
};

const VIEWER_TEXT = {
  ja: {
    entryButton: 'ランドマーク図鑑',
    title: 'ランドマークデータビューア',
    close: '閉じる',
    sourcesHeading: 'データソース',
    landmarksHeading: 'ランドマーク一覧',
    overviewLabel: '概要（構成方針・特徴）',
    overviewBadge: '概要',
    searchPlaceholder: 'ランドマークを検索...',
    emptySearch: '一致するランドマークが見つかりません',
    itemsCount: (n: number) => `${n}件`,
    totalStats: (sources: number, total: number) => `${sources}データソース・全${total}件`,
    tabSources: 'データソース',
    tabList: '一覧',
    tabDetail: '解説',
    backToList: '一覧へ戻る',
    backToSources: 'データソースへ',
    policyHeading: '解説の構成方針・特徴',
    browseFirst: '最初のランドマークを見る →',
    coordLabel: '座標',
    sourceLabel: 'データソース',
    openWiki: 'Wikipediaで詳しく見る',
    openSearch: 'Googleで検索する',
    prev: '← 前へ',
    next: '次へ →',
  },
  en: {
    entryButton: 'Landmark Viewer',
    title: 'Landmark Data Viewer',
    close: 'Close',
    sourcesHeading: 'Data Sources',
    landmarksHeading: 'Landmarks',
    overviewLabel: 'Overview & Editorial Notes',
    overviewBadge: 'Overview',
    searchPlaceholder: 'Filter landmarks...',
    emptySearch: 'No matching landmarks found',
    itemsCount: (n: number) => `${n}`,
    totalStats: (sources: number, total: number) => `${sources} datasets · ${total} entries`,
    tabSources: 'Sources',
    tabList: 'List',
    tabDetail: 'Detail',
    backToList: 'Back to List',
    backToSources: 'Back to Sources',
    policyHeading: 'Editorial Focus & Highlights',
    browseFirst: 'View first landmark →',
    coordLabel: 'Coordinates',
    sourceLabel: 'Dataset',
    openWiki: 'Read on Wikipedia',
    openSearch: 'Search on Google',
    prev: '← Prev',
    next: 'Next →',
  },
  fr: {
    entryButton: 'Atlas des repères',
    title: 'Visionneuse de repères',
    close: 'Fermer',
    sourcesHeading: 'Sources de données',
    landmarksHeading: 'Repères',
    overviewLabel: 'Aperçu et ligne éditoriale',
    overviewBadge: 'Aperçu',
    searchPlaceholder: 'Filtrer les repères...',
    emptySearch: 'Aucun repère correspondant',
    itemsCount: (n: number) => `${n}`,
    totalStats: (sources: number, total: number) => `${sources} sources · ${total} fiches`,
    tabSources: 'Sources',
    tabList: 'Liste',
    tabDetail: 'Fiche',
    backToList: 'Retour à la liste',
    backToSources: 'Retour aux sources',
    policyHeading: 'Approche et caractéristiques',
    browseFirst: 'Voir le premier repère →',
    coordLabel: 'Coordonnées',
    sourceLabel: 'Source',
    openWiki: 'Lire sur Wikipédia',
    openSearch: 'Rechercher sur Google',
    prev: '← Préc.',
    next: 'Suiv. →',
  },
} as const;

type MobileTab = 'sources' | 'list' | 'detail';

function formatCoord(lat: number, lon: number, isCelestial: boolean): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  if (isCelestial) {
    const decSign = lat >= 0 ? '+' : '−';
    const raHours = (((lon + 360) % 360) / 15).toFixed(1);
    return `RA ${raHours}h · Dec ${decSign}${Math.abs(lat).toFixed(1)}°`;
  }
  return `${Math.abs(lat).toFixed(2)}°${latDir}, ${Math.abs(lon).toFixed(2)}°${lonDir}`;
}

function getEquirectMapUrl(ds: LandmarkDatasetInfo): string {
  if (ds.theme === 'earth') return 'assets/textures/earth_coastline_test.png';
  if (ds.theme === 'moon') {
    if (ds.variation === 'terraformed') return 'assets/textures/moon_terraformed.png';
    if (ds.variation === 'elevation') return 'assets/textures/moon_elevation.png';
    return 'assets/textures/moon_albedo.png';
  }
  if (ds.theme === 'mars') return 'assets/textures/mars_albedo.png';
  if (ds.theme === 'celestial') {
    return ds.variation === 'starfield'
      ? 'assets/textures/celestial_starfield.png'
      : 'assets/textures/celestial_albedo.png';
  }
  return 'assets/textures/earth_coastline_test.png';
}

function latLonToPercent(lat: number, lon: number): { left: number; top: number } {
  const normLon = ((((lon + 180) % 360) + 360) % 360);
  const left = (normLon / 360) * 100;
  const top = Math.max(0, Math.min(100, ((90 - lat) / 180) * 100));
  return { left, top };
}

function getMapCaption(ds: LandmarkDatasetInfo, lang: Language): string {
  if (ds.theme === 'celestial') {
    if (lang === 'en') return 'Equirectangular Sky Map (RA / Dec)';
    if (lang === 'fr') return 'Carte céleste équirectangulaire (AD / Déc.)';
    return '全天星図（正距円筒図法・赤経/赤緯）';
  }
  if (ds.theme === 'moon') {
    if (lang === 'en') return 'Lunar Equirectangular Map';
    if (lang === 'fr') return 'Carte lunaire équirectangulaire';
    return '月面全体図（正距円筒図法）';
  }
  if (ds.theme === 'mars') {
    if (lang === 'en') return 'Martian Equirectangular Map';
    if (lang === 'fr') return 'Carte martienne équirectangulaire';
    return '火星全体図（正距円筒図法）';
  }
  if (lang === 'en') return 'World Map (Equirectangular · WGS84)';
  if (lang === 'fr') return 'Carte du monde (Équirectangulaire · WGS84)';
  return '世界地図（正距円筒図法・WGS84）';
}

export class LandmarkViewerController {
  private readonly datasets: readonly LandmarkDatasetInfo[];
  private lang: Language = 'ja';
  private selectedDatasetId: string;
  /** null means "Overview" item at the top of the middle list; otherwise 0-based index into dataset.landmarks */
  private selectedIndex: number | null = null;
  private searchQuery = '';
  private mobileTab: MobileTab = 'sources';
  private isOpen = false;

  private readonly overlayEl: HTMLElement;
  private readonly entryBtn: HTMLButtonElement;
  private readonly entryBtnLabelEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly statsEl: HTMLElement;
  private readonly langBtn: HTMLButtonElement;
  private readonly langCodeEl: HTMLElement;
  private readonly closeBtn: HTMLButtonElement;
  private readonly sourcesHeadingEl: HTMLElement;
  private readonly sourcesListEl: HTMLElement;
  private readonly landmarksHeadingEl: HTMLElement;
  private readonly searchInputEl: HTMLInputElement;
  private readonly landmarksListEl: HTMLElement;
  private readonly detailPaneEl: HTMLElement;
  private readonly mobileTabBtns: HTMLButtonElement[];
  private readonly getPreferredDatasetId?: () => string | undefined;

  constructor(
    initialLang: Language = 'ja',
    getPreferredDatasetId?: () => string | undefined,
  ) {
    this.lang = initialLang;
    this.getPreferredDatasetId = getPreferredDatasetId;
    this.datasets = getAllLandmarkDatasets();
    this.selectedDatasetId = this.datasets[0]?.id ?? 'earth:standard';

    this.overlayEl = document.getElementById('landmark-viewer-overlay') as HTMLElement;
    this.entryBtn = document.getElementById('btn-open-landmark-viewer') as HTMLButtonElement;
    this.entryBtnLabelEl = document.getElementById('landmark-viewer-entry-label') as HTMLElement;
    this.titleEl = document.getElementById('lv-title') as HTMLElement;
    this.statsEl = document.getElementById('lv-stats') as HTMLElement;
    this.langBtn = document.getElementById('lv-lang-btn') as HTMLButtonElement;
    this.langCodeEl = document.getElementById('lv-lang-code') as HTMLElement;
    this.closeBtn = document.getElementById('lv-close-btn') as HTMLButtonElement;
    this.sourcesHeadingEl = document.getElementById('lv-sources-heading') as HTMLElement;
    this.sourcesListEl = document.getElementById('lv-sources-list') as HTMLElement;
    this.landmarksHeadingEl = document.getElementById('lv-landmarks-heading') as HTMLElement;
    this.searchInputEl = document.getElementById('lv-search-input') as HTMLInputElement;
    this.landmarksListEl = document.getElementById('lv-landmarks-list') as HTMLElement;
    this.detailPaneEl = document.getElementById('lv-detail-pane') as HTMLElement;
    this.mobileTabBtns = Array.from(
      this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-lv-tab]'),
    );

    this.bindEvents();
    this.applyLanguage(this.lang);
  }

  private bindEvents(): void {
    this.entryBtn?.addEventListener('click', () => {
      this.open(this.getPreferredDatasetId?.());
    });
    this.langBtn?.addEventListener('click', () => {
      toggleLanguage();
    });
    this.closeBtn?.addEventListener('click', () => this.close());
    this.overlayEl?.addEventListener('click', (e) => {
      if (e.target === this.overlayEl) this.close();
    });
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });

    this.searchInputEl?.addEventListener('input', () => {
      this.searchQuery = this.searchInputEl.value.trim().toLowerCase();
      this.renderLandmarksList();
    });

    this.mobileTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.lvTab as MobileTab | undefined;
        if (tab) this.setMobileTab(tab);
      });
    });
  }

  public setLanguage(lang: Language): void {
    this.lang = lang;
    this.applyLanguage(lang);
  }

  public open(preferredDatasetId?: string): void {
    if (preferredDatasetId && this.datasets.some((d) => d.id === preferredDatasetId)) {
      if (this.selectedDatasetId !== preferredDatasetId) {
        this.selectedDatasetId = preferredDatasetId;
        this.selectedIndex = null;
        this.searchQuery = '';
        if (this.searchInputEl) this.searchInputEl.value = '';
      } else {
        this.selectedIndex = null;
      }
    }
    this.isOpen = true;
    this.overlayEl.classList.remove('hidden');
    this.setMobileTab('list');
    this.renderAll();
    this.sourcesListEl
      ?.querySelector<HTMLElement>('.lv-source-item.active')
      ?.scrollIntoView({ block: 'nearest' });
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.overlayEl.classList.add('hidden');
  }

  private getCurrentDataset(): LandmarkDatasetInfo {
    return this.datasets.find((d) => d.id === this.selectedDatasetId) ?? this.datasets[0];
  }

  private setMobileTab(tab: MobileTab): void {
    this.mobileTab = tab;
    this.overlayEl.dataset.mobileTab = tab;
    this.mobileTabBtns.forEach((btn) => {
      const active = btn.dataset.lvTab === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  private applyLanguage(lang: Language): void {
    const t = VIEWER_TEXT[lang];
    const s = getI18n(lang);
    if (this.entryBtnLabelEl) this.entryBtnLabelEl.textContent = t.entryButton;
    if (this.entryBtn) this.entryBtn.setAttribute('aria-label', t.entryButton);
    if (this.titleEl) this.titleEl.textContent = t.title;
    if (this.closeBtn) this.closeBtn.textContent = `✕ ${t.close}`;
    if (this.langBtn) {
      this.langBtn.title = s.langToggleTitle;
      this.langBtn.setAttribute('aria-label', s.langToggleAria);
      this.langBtn.querySelectorAll<HTMLElement>('[data-lang-flag]').forEach((el) => {
        el.classList.toggle('active', el.dataset.langFlag === lang);
      });
    }
    if (this.langCodeEl) {
      this.langCodeEl.textContent = lang.toUpperCase();
    }
    if (this.sourcesHeadingEl) this.sourcesHeadingEl.textContent = t.sourcesHeading;
    if (this.landmarksHeadingEl) this.landmarksHeadingEl.textContent = t.landmarksHeading;
    if (this.searchInputEl) this.searchInputEl.placeholder = t.searchPlaceholder;

    const totalLandmarks = this.datasets.reduce((sum, d) => sum + d.landmarks.length, 0);
    if (this.statsEl) {
      this.statsEl.textContent = t.totalStats(this.datasets.length, totalLandmarks);
    }

    this.mobileTabBtns.forEach((btn) => {
      const tab = btn.dataset.lvTab as MobileTab | undefined;
      if (tab === 'sources') btn.textContent = t.tabSources;
      else if (tab === 'list') btn.textContent = t.tabList;
      else if (tab === 'detail') btn.textContent = t.tabDetail;
    });

    if (this.isOpen) {
      this.renderAll();
    }
  }

  private renderAll(): void {
    this.renderSourcesList();
    this.renderLandmarksList();
    this.renderDetailPane();
  }

  private renderSourcesList(): void {
    const t = VIEWER_TEXT[this.lang];
    this.sourcesListEl.innerHTML = '';

    for (const ds of this.datasets) {
      const meta = DATASET_META[ds.id];
      const title = meta?.title[this.lang] ?? ds.id;
      const themeTag = meta?.themeLabel[this.lang] ?? ds.theme;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lv-source-item' + (ds.id === this.selectedDatasetId ? ' active' : '');
      btn.dataset.datasetId = ds.id;
      btn.innerHTML = `
        <span class="lv-source-main">
          <span class="lv-source-theme">${themeTag}</span>
          <span class="lv-source-title">${this.escapeHtml(title)}</span>
        </span>
        <span class="lv-source-count">${t.itemsCount(ds.landmarks.length)}</span>
      `;
      btn.addEventListener('click', () => {
        this.selectedDatasetId = ds.id;
        this.selectedIndex = null;
        this.searchQuery = '';
        if (this.searchInputEl) this.searchInputEl.value = '';
        this.renderAll();
        this.setMobileTab('list');
      });
      this.sourcesListEl.appendChild(btn);
    }
  }

  private renderLandmarksList(): void {
    const ds = this.getCurrentDataset();
    const t = VIEWER_TEXT[this.lang];
    this.landmarksListEl.innerHTML = '';

    // Always place "Overview" item at the very top when search is empty
    if (!this.searchQuery) {
      const ovBtn = document.createElement('button');
      ovBtn.type = 'button';
      ovBtn.className = 'lv-landmark-item lv-overview-item' + (this.selectedIndex === null ? ' active' : '');
      ovBtn.innerHTML = `
        <span class="lv-overview-badge">${t.overviewBadge}</span>
        <span class="lv-landmark-name">${this.escapeHtml(t.overviewLabel)}</span>
      `;
      ovBtn.addEventListener('click', () => {
        this.selectedIndex = null;
        this.renderLandmarksList();
        this.renderDetailPane();
        this.setMobileTab('detail');
      });
      this.landmarksListEl.appendChild(ovBtn);
    }

    let matchCount = 0;
    const isCelestial = ds.theme === 'celestial';
    ds.landmarks.forEach((lm, idx) => {
      const loc = getLocalizedLandmark(lm, this.lang, ds.variation);
      if (this.searchQuery) {
        const hay = `${loc.name} ${loc.desc} ${lm.name}`.toLowerCase();
        if (!hay.includes(this.searchQuery)) return;
      }
      matchCount++;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lv-landmark-item' + (this.selectedIndex === idx ? ' active' : '');
      btn.innerHTML = `
        <span class="lv-landmark-top">
          <span class="lv-landmark-num">#${idx + 1}</span>
          <span class="lv-landmark-coord">${formatCoord(lm.lat, lm.lon, isCelestial)}</span>
        </span>
        <span class="lv-landmark-name">${this.escapeHtml(loc.name)}</span>
      `;
      btn.addEventListener('click', () => {
        this.selectedIndex = idx;
        this.renderLandmarksList();
        this.renderDetailPane();
        this.setMobileTab('detail');
      });
      this.landmarksListEl.appendChild(btn);
    });

    if (this.searchQuery && matchCount === 0) {
      const empty = document.createElement('div');
      empty.className = 'lv-empty';
      empty.textContent = t.emptySearch;
      this.landmarksListEl.appendChild(empty);
    }
  }

  private renderMapHtml(ds: LandmarkDatasetInfo, selectedIndex: number | null): string {
    const mapUrl = getEquirectMapUrl(ds);
    const caption = getMapCaption(ds, this.lang);
    const isCelestial = ds.theme === 'celestial';
    const selectedLm = selectedIndex !== null ? ds.landmarks[selectedIndex] : undefined;

    const dotsHtml = ds.landmarks
      .map((item, idx) => {
        if (idx === selectedIndex) return '';
        const pos = latLonToPercent(item.lat, item.lon);
        const loc = getLocalizedLandmark(item, this.lang, ds.variation);
        const cls = selectedIndex === null ? 'lv-map-dot lv-map-dot-overview' : 'lv-map-dot';
        return `<button type="button" class="${cls}" data-lv-map-idx="${idx}" style="left:${pos.left.toFixed(3)}%;top:${pos.top.toFixed(3)}%" title="${this.escapeAttr(loc.name)}" aria-label="${this.escapeAttr(loc.name)}"></button>`;
      })
      .join('');

    let selectedOverlayHtml = '';
    let coordBadge = '';
    if (selectedLm) {
      const pos = latLonToPercent(selectedLm.lat, selectedLm.lon);
      const coordStr = formatCoord(selectedLm.lat, selectedLm.lon, isCelestial);
      coordBadge = `<span class="lv-map-coord">${this.escapeHtml(coordStr)}</span>`;
      selectedOverlayHtml = `
        <span class="lv-map-cross-h" style="top:${pos.top.toFixed(3)}%"></span>
        <span class="lv-map-cross-v" style="left:${pos.left.toFixed(3)}%"></span>
        <span class="lv-map-pin" style="left:${pos.left.toFixed(3)}%;top:${pos.top.toFixed(3)}%" aria-hidden="true">
          <span class="lv-map-pin-pulse"></span>
          <span class="lv-map-pin-core"></span>
        </span>
      `;
    }

    return `
      <div class="lv-map-card">
        <div class="lv-map-stage">
          <img class="lv-map-img" src="${this.escapeAttr(mapUrl)}" alt="${this.escapeAttr(caption)}" />
          ${dotsHtml}
          ${selectedOverlayHtml}
        </div>
        <div class="lv-map-footer">
          <span class="lv-map-caption">${this.escapeHtml(caption)}</span>
          ${coordBadge}
        </div>
      </div>
    `;
  }

  private bindMapDotClicks(): void {
    this.detailPaneEl.querySelectorAll<HTMLButtonElement>('[data-lv-map-idx]').forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.dataset.lvMapIdx);
        if (Number.isInteger(idx) && idx >= 0) {
          this.selectedIndex = idx;
          this.renderLandmarksList();
          this.renderDetailPane();
        }
      });
    });
  }

  private renderDetailPane(): void {
    const ds = this.getCurrentDataset();
    const meta = DATASET_META[ds.id];
    const t = VIEWER_TEXT[this.lang];
    const dsTitle = meta?.title[this.lang] ?? ds.id;
    const themeTag = meta?.themeLabel[this.lang] ?? ds.theme;

    if (this.selectedIndex === null) {
      this.detailPaneEl.innerHTML = `
        <div class="lv-detail-inner">
          <button type="button" class="lv-mobile-back" id="lv-back-to-list">← ${t.backToList}</button>
          <div class="lv-detail-badges">
            <span class="lv-badge lv-badge-accent">${t.overviewBadge}</span>
            <span class="lv-badge">${this.escapeHtml(themeTag)}</span>
            <span class="lv-badge">${t.itemsCount(ds.landmarks.length)}</span>
          </div>
          <h2 class="lv-detail-title">${this.escapeHtml(dsTitle)}</h2>
          ${this.renderMapHtml(ds, null)}
          <p class="lv-detail-desc">${this.escapeHtml(meta?.summary[this.lang] ?? '')}</p>
          <div class="lv-policy-box">
            <div class="lv-policy-heading">${this.escapeHtml(t.policyHeading)}</div>
            <p class="lv-policy-body">${this.escapeHtml(meta?.editorialPolicy[this.lang] ?? '')}</p>
          </div>
          ${
            ds.landmarks.length > 0
              ? `<button type="button" class="lv-primary-action" id="lv-jump-first">${this.escapeHtml(t.browseFirst)}</button>`
              : ''
          }
        </div>
      `;
      this.bindMapDotClicks();
      this.detailPaneEl.querySelector('#lv-back-to-list')?.addEventListener('click', () => {
        this.setMobileTab('list');
      });
      this.detailPaneEl.querySelector('#lv-jump-first')?.addEventListener('click', () => {
        this.selectedIndex = 0;
        this.renderLandmarksList();
        this.renderDetailPane();
      });
      return;
    }

    const lm: GlobeLandmark | undefined = ds.landmarks[this.selectedIndex];
    if (!lm) return;

    const loc = getLocalizedLandmark(lm, this.lang, ds.variation);
    const link = getLandmarkLink(lm, this.lang);
    const isCelestial = ds.theme === 'celestial';
    const coordStr = formatCoord(lm.lat, lm.lon, isCelestial);
    const hasPrev = this.selectedIndex > 0;
    const hasNext = this.selectedIndex < ds.landmarks.length - 1;
    const linkText = link.kind === 'wikipedia' ? t.openWiki : t.openSearch;

    this.detailPaneEl.innerHTML = `
      <div class="lv-detail-inner">
        <button type="button" class="lv-mobile-back" id="lv-back-to-list">← ${t.backToList}</button>
        <div class="lv-detail-badges">
          <span class="lv-badge lv-badge-accent">#${this.selectedIndex + 1} / ${ds.landmarks.length}</span>
          <span class="lv-badge">${this.escapeHtml(dsTitle)}</span>
        </div>
        <h2 class="lv-detail-title">${this.escapeHtml(loc.name)}</h2>
        ${this.renderMapHtml(ds, this.selectedIndex)}
        <div class="lv-meta-grid">
          <div class="lv-meta-card">
            <span class="lv-meta-label">${this.escapeHtml(t.coordLabel)}</span>
            <span class="lv-meta-value">${this.escapeHtml(coordStr)}</span>
          </div>
          <div class="lv-meta-card">
            <span class="lv-meta-label">${this.escapeHtml(t.sourceLabel)}</span>
            <span class="lv-meta-value">${this.escapeHtml(dsTitle)}</span>
          </div>
        </div>
        <p class="lv-detail-desc">${this.escapeHtml(loc.desc)}</p>
        <div class="lv-detail-links">
          <a class="lv-ext-link" href="${this.escapeAttr(link.url)}" target="_blank" rel="noopener noreferrer">
            <span>${this.escapeHtml(linkText)}</span>
            <span class="lv-ext-sub">${this.escapeHtml(link.label)} ↗</span>
          </a>
        </div>
        <div class="lv-nav-row">
          <button type="button" class="lv-nav-btn" id="lv-prev-btn" ${hasPrev ? '' : 'disabled'}>${this.escapeHtml(t.prev)}</button>
          <button type="button" class="lv-nav-btn" id="lv-next-btn" ${hasNext ? '' : 'disabled'}>${this.escapeHtml(t.next)}</button>
        </div>
      </div>
    `;

    this.bindMapDotClicks();
    this.detailPaneEl.querySelector('#lv-back-to-list')?.addEventListener('click', () => {
      this.setMobileTab('list');
    });
    this.detailPaneEl.querySelector('#lv-prev-btn')?.addEventListener('click', () => {
      if (this.selectedIndex !== null && this.selectedIndex > 0) {
        this.selectedIndex--;
        this.renderLandmarksList();
        this.renderDetailPane();
      }
    });
    this.detailPaneEl.querySelector('#lv-next-btn')?.addEventListener('click', () => {
      if (this.selectedIndex !== null && this.selectedIndex < ds.landmarks.length - 1) {
        this.selectedIndex++;
        this.renderLandmarksList();
        this.renderDetailPane();
      }
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private escapeAttr(str: string): string {
    return this.escapeHtml(str).replace(/'/g, '&#39;');
  }
}
