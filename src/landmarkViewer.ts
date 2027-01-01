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

interface DatasetColumnSpec {
  label: Record<Language, string>;
  text: Record<Language, string>;
}

interface DatasetColumnCard {
  title: Record<Language, string>;
  body?: Record<Language, string>;
  specs?: DatasetColumnSpec[];
}

interface DatasetColumnSection {
  heading: Record<Language, string>;
  items: DatasetColumnCard[];
}

interface DatasetColumn {
  id: string;
  listTitle: Record<Language, string>;
  title: Record<Language, string>;
  era: Record<Language, string>;
  lead: Record<Language, string>;
  sections: DatasetColumnSection[];
  takeawayHeading: Record<Language, string>;
  takeawayBody: Record<Language, string>;
}

const SPEC_LABELS = {
  cable: { ja: 'ケーブル本体', en: 'Cable', fr: 'Câble' },
  signal: { ja: '信号・パルス', en: 'Signal / Pulse', fr: 'Signal / Impulsion' },
  io: { ja: '入出力装置', en: 'I/O Devices', fr: 'Terminaux E/S' },
} as const;

const DATASET_COLUMNS: Record<string, DatasetColumn[]> = {
  'earth:telecom': [
    {
      id: 'submarine-telegraph-history',
      listTitle: {
        ja: '近代の電信海底ケーブル敷設と世界の変化',
        en: 'Submarine Telegraph Cables & How They Changed the World',
        fr: 'Les câbles télégraphiques sous-marins et leur impact mondial',
      },
      title: {
        ja: '近代の電信海底ケーブル敷設：それを支えた技術・産業と実現された世界',
        en: 'Laying Modern Submarine Telegraph Cables: Essential Technologies & Global Impact',
        fr: 'La pose des câbles télégraphiques sous-marins : technologies clés et monde connecté',
      },
      era: {
        ja: '19世紀〜20世紀初頭',
        en: '19th – Early 20th Century',
        fr: 'XIXe – début XXe siècle',
      },
      lead: {
        ja: '1850〜1851年のドーバー海峡横断に始まり、1866年の大西洋横断、そして地球を一周する国際海底電信網の完成は、19世紀最大級の技術的挑戦であると同時に、列強による帝国主義的競争と国家戦略の産物でもありました。深海数千メートルの高水圧と海水に耐え、微弱な電気信号を大陸間へ届けるためには、複数の先端技術・重工業・国家資本と植民地網の結集が不可欠でした。',
        en: 'Beginning with the 1850–1851 Dover Strait crossing, the 1866 transatlantic success, and the eventual encirclement of the globe, submarine telegraphy was both one of the greatest engineering feats of the 19th century and a centerpiece of Great Power imperial rivalry. Delivering faint electrical pulses across thousands of kilometers of abyssal ocean floor demanded a convergence of new materials, heavy industry, physics, state subsidies, and colonial relay networks.',
        fr: 'De la traversée du pas de Calais (1850–1851) au câble transatlantique de 1866 puis au réseau mondial, la télégraphie sous-marine fut autant l’un des plus grands défis techniques du XIXe siècle qu’un instrument majeur de la rivalité impériale entre grandes puissances. Faire transiter des impulsions sur des milliers de kilomètres par grands fonds exigea la convergence de matériaux nouveaux, d’industries lourdes, de physique, de subventions étatiques et de relais coloniaux.',
      },
      sections: [
        {
          heading: {
            ja: '1. 敷設を実現するのに重要〜必須だった技術・産業',
            en: '1. Essential Technologies & Industries Behind Cable Laying',
            fr: '1. Technologies et industries indispensables à la pose',
          },
          items: [
            {
              title: {
                ja: 'ガタパーチャ（天然樹脂絶縁体）と東南アジアの採取・押出成形産業',
                en: 'Gutta-Percha Insulation & Tropical Extraction / Extrusion Industry',
                fr: 'L’isolation en gutta-percha et l’industrie d’extraction et d’extrusion',
              },
              body: {
                ja: '海底ケーブル実用化の絶対条件となったのが、マレー半島など東南アジア原産の樹木から採れる天然ラテックス「ガタパーチャ」です。通常のゴムと異なり海水中で劣化せず、深海の低温・高水圧下でむしろ硬化して高い絶縁性を維持しました。熱で軟化させて銅線に継ぎ目なく被覆する押出成形機と、英領マラヤやシンガポールを拠点とする膨大な採取・精製網が海底電信の生命線となりました。',
                en: 'The single most indispensable material was gutta-percha, a natural latex harvested from Palaquium trees in Southeast Asia. Unlike ordinary rubber, it resisted saltwater decay and actually grew firmer and more insulating under cold, high-pressure abyssal conditions. Seamless hot-extrusion machinery to coat copper cores—backed by massive colonial harvesting and refining networks centered on British Malaya and Singapore—made undersea cables viable.',
                fr: 'Matériau absolument vital, la gutta-percha est un latex naturel récolté en Asie du Sud-Est. Contrairement au caoutchouc ordinaire, elle résiste à l’eau de mer et durcit sous le froid et la pression abyssale tout en conservant un excellent pouvoir isolant. Son extrusion à chaud sans joint autour du cuivre et la filière coloniale d’approvisionnement centrée sur la Malaisie britannique et Singapour furent décisives.',
              },
            },
            {
              title: {
                ja: '亜鉛メッキ鉄線・鋼線の外装と製鉄・撚線（製綱）工業',
                en: 'Galvanized Iron/Steel Wire Armoring & Heavy Metallurgy',
                fr: 'Armature en fils de fer/acier galvanisé et industrie métallurgique',
              },
              body: {
                ja: '絶縁被覆した銅芯線だけでは、自重による張力や潮流、岩礁、漁網、船の錨ですぐに断線してしまいます。芯線の周囲にタール漬けの麻（ジュート）の緩衝層を巻き、さらにその外側を亜鉛メッキ鉄線や高張力鋼線で螺旋状に鎧装する技術が必要でした。均一な長尺鋼線を大量生産する近代製鉄業と、鉱山用ワイヤーロープ製造から発展した大型撚線工場がこれを支えました。',
                en: 'An insulated copper core alone would snap under its own weight during deep-sea payout or be severed by anchors, trawls, and rocky seabeds. Engineers wrapped the core in tarred hemp/jute bedding and helically armored it with galvanized iron or high-tensile steel wires. This relied on modern steelmaking and giant wire-rope stranding factories adapted from mining industries.',
                fr: 'Un conducteur isolé nu céderait sous son propre poids ou serait tranché par les ancres, chaluts et récifs. Il fallait l’envelopper de chanvre goudronné puis l’armer en hélice de fils de fer galvanisé ou d’acier à haute résistance, ce qui mobilisa la sidérurgie moderne et de grandes corderies métalliques issues de l’industrie minière.',
              },
            },
            {
              title: {
                ja: '超大型ケーブル敷設船と蒸気推進・張力制御技術',
                en: 'Giant Cable-Laying Steamships & Tension-Control Seamanship',
                fr: 'Navires câbliers géants, propulsion à vapeur et contrôle de tension',
              },
              body: {
                ja: '大西洋横断ケーブルは全長約4,000km・総重量数千トンに達し、通常の船舶では1隻に積み切れませんでした。初期の2隻分担方式は荒天で破断を招きましたが、当時世界最大の鉄製蒸気船「グレート・イースタン号（SS Great Eastern）」を改造投入したことで一括連続敷設に成功。船内の巨大水槽タンク、一定張力を保つ制動ドラム、断線ケーブルを水深数千mから引き上げる深海グラップリング回収技術が確立されました。',
                en: 'A transatlantic cable spanned ~4,000 km and weighed thousands of tons—far beyond ordinary ships. Early two-ship attempts snapped in storms, until the colossal iron steamship SS Great Eastern was converted to carry and lay the entire span continuously. Giant watertight cable tanks, precision payout braking drums, and deep-sea grappling hooks to recover broken lines from miles down became standard.',
                fr: 'Un câble transatlantique mesurait environ 4 000 km pour plusieurs milliers de tonnes. Après l’échec des poses à deux navires, la conversion du géant à vapeur SS Great Eastern permit une pose continue d’un seul tenant. Cuves d’eau géantes, tambours de freinage à tension constante et grappins de relevage par grands fonds devinrent des savoir-faire clés.',
              },
            },
            {
              title: {
                ja: '超高感度受信機と電磁気学（鏡検流計・サイフォンレコーダー）',
                en: 'Ultra-Sensitive Receivers & Electromagnetism (Mirror Galvanometer & Siphon Recorder)',
                fr: 'Récepteurs ultrasensibles et électromagnétisme (galvanomètre à miroir et siphon)',
              },
              body: {
                ja: '海水に囲まれた長距離海底ケーブルは巨大なコンデンサ（静電容量）として働き、パルス信号が著しく鈍り減衰します。1858年ケーブルは高電圧を無理にかけて絶縁破壊で数週間で故障しました。物理学者ウィリアム・トムソン（後のケルヴィン卿）は伝送法則を理論化し、ごく微小な電流を鏡の反射光で増幅して読み取る「鏡検流計」と、紙テープにインク波形を自動記録する「サイフォンレコーダー」を発明。さらに高純度銅導体の品質管理を導入し、実用的な通信速度を実現しました。',
                en: 'Surrounded by conductive seawater, a long submarine cable acts as a massive capacitor that smears and attenuates electrical pulses—forcing high voltage through the 1858 cable burned out its insulation within weeks. Physicist William Thomson (Lord Kelvin) formulated submarine transmission theory and invented the mirror galvanometer (amplifying tiny currents with a beam of light) and the siphon recorder (inking waveforms onto paper tape), while enforcing high-purity copper standards.',
                fr: 'Entouré d’eau de mer conductrice, un long câble agit comme un immense condensateur qui étale et affaiblit les signaux : les hautes tensions détruisirent le câble de 1858 en quelques semaines. Le physicien William Thomson (Lord Kelvin) établit la théorie de propagation, inventa le galvanomètre à miroir et l’enregistreur à siphon, et imposa le contrôle de pureté du cuivre conducteur.',
              },
            },
            {
              title: {
                ja: '深海測深・海底地形調査と近代海洋学の勃興',
                en: 'Deep-Sea Sounding, Seafloor Surveying & the Birth of Oceanography',
                fr: 'Sondages abyssaux, cartographie des fonds et essor de l’océanographie',
              },
              body: {
                ja: '海底の急崖や海山にケーブルが宙吊りになると、潮流の振動で摩耗・破断してしまいます。そのため敷設前に水深と底質を精密に測る大規模な測深調査が行われ、北大西洋の比較的平坦な「テレグラフ海台（Telegraph Plateau）」などが発見されました。底泥採取や深海測深器の開発は、チャレンジャー号探検をはじめとする近代海洋学・海底地形学の発展を直接牽引しました。',
                en: 'If a cable hung suspended across submarine cliffs or seamounts, currents would chafe and snap it. Extensive pre-lay depth and sediment surveys were therefore essential, revealing features such as the North Atlantic’s “Telegraph Plateau.” The resulting sounding winches and bottom samplers directly spurred modern oceanography and seafloor cartography.',
                fr: 'Suspendu au-dessus d’une falaise ou d’un mont sous-marin, un câble s’use et rompt sous l’effet des courants. De vastes campagnes de sondage précédèrent donc chaque pose, révélant par exemple le « plateau du Télégraphe » dans l’Atlantique Nord et stimulant directement la naissance de l’océanographie moderne.',
              },
            },
          ],
        },
        {
          heading: {
            ja: '2. 海底電信網によって実現されたものごと',
            en: '2. What the Submarine Telegraph Network Realized',
            fr: '2. Ce que le réseau télégraphique sous-marin a rendu possible',
          },
          items: [
            {
              title: {
                ja: '国際通信社の確立と「世界同時ニュース」の誕生',
                en: 'Global Wire Services & Near-Instantaneous World News',
                fr: 'Agences de presse mondiales et actualité quasi instantanée',
              },
              body: {
                ja: 'それまで蒸気船で1〜2週間かかった欧米間の情報伝達が、数分〜数時間へと劇的に短縮されました。ロイター（Reuters）などの国際通信社が世界各地に特派員網と電信契約を張り巡らせ、戦争・政変・災害・スポーツなどのニュースが翌日の新聞に世界同時で載る近代メディア空間が誕生しました。',
                en: 'Message transit between Europe and North America shrank from one or two weeks by steamship to mere minutes or hours. International wire services such as Reuters built global correspondent networks over these cables, creating the modern media world where wars, elections, and disasters appeared in newspapers across continents the very next morning.',
                fr: 'Le délai entre l’Europe et l’Amérique du Nord passa d’une ou deux semaines par paquebot à quelques minutes ou heures. Des agences internationales comme Reuters bâtirent un réseau mondial de correspondants, donnant naissance à une actualité planétaire publiée presque simultanément d’un continent à l’autre.',
              },
            },
            {
              title: {
                ja: '国際金融・商品市場の同期とグローバル経済の一体化',
                en: 'Synchronized Global Financial & Commodity Markets',
                fr: 'Synchronisation des marchés financiers et de matières premières',
              },
              body: {
                ja: 'ロンドン・ニューヨーク・パリ・ボンベイ・上海などの証券取引所や商品市場の相場が同日中に共有されるようになりました。綿花・穀物・金銀の地域間価格差が急速に縮小し、国際為替決済、先物取引、多国籍商社や銀行によるグローバルな資本移動が飛躍的に拡大しました。',
                en: 'Stock, currency, and commodity prices in London, New York, Paris, Bombay, and Shanghai began moving in sync within the same day. Regional price spreads for cotton, grain, and bullion narrowed dramatically, accelerating international foreign exchange, futures trading, and integrated global capital flows.',
                fr: 'Les cours des bourses et matières premières à Londres, New York, Paris, Bombay ou Shanghai se synchronisèrent dans la journée. Les écarts de prix du coton, des céréales ou des métaux diminuèrent fortement, accélérant les changes internationaux, les marchés à terme et la finance mondiale.',
              },
            },
            {
              title: {
                ja: '列強の帝国主義・軍事統治と陸揚げ権・チョークポイントの争奪',
                en: 'Great Power Imperialism, Military Control & the Scramble for Choke Points',
                fr: 'Impérialisme des grandes puissances, contrôle militaire et points stratégiques',
              },
              body: {
                ja: '海底電信網は19世紀後半〜20世紀初頭の帝国主義と列強競争の神経網そのものでした。本国政府と在外公館・植民地総督・海軍艦隊の連絡が数ヶ月から数時間へ短縮され、遠隔地の統治・派兵・外交交渉が本国主導で即座に行えるようになりました。大英帝国は世界の海底ケーブルの大半を掌握し、ジブラルタル・マルタ・アデン・スエズ・シンガポール・ファニング島など自国領のみを結ぶ「オール・レッド・ライン（All Red Line）」を完成させました。これに対抗してフランスは北アフリカやインドシナ・大西洋へ、ドイツはアゾレス諸島経由の対米線や太平洋のヤップ島中継網へ、アメリカはハワイ・グアム・フィリピンを結ぶ太平洋横断線へと独自網の建設を急ぎ、中継島の領有や陸揚げ権をめぐる熾烈な競争が展開されました。戦時には敵国ケーブルの切断や検閲が決定的な武器となり、第一次世界大戦開戦直後（1914年）には英国がドイツの国際海底ケーブルを即座に切断し、情報戦の主導権を握りました。',
                en: 'Submarine telegraph cables formed the nervous system of late 19th- and early 20th-century imperialism and Great Power rivalry. Cutting transit between capitals, colonial governors, and naval squadrons from months to hours enabled rapid centralized administration, troop deployments, and crisis diplomacy. Britain controlled the majority of global mileage and completed the “All Red Line,” landing solely on British territories such as Gibraltar, Malta, Aden, Suez, Singapore, and Fanning Island. Seeking independence from British censorship and monopolies, France built lines to North Africa, Indochina, and across the Atlantic; Germany laid routes via the Azores to North America and established a Pacific hub on Yap Island; and the United States pushed a trans-Pacific cable through Hawaii, Midway, Guam, and the Philippines. Relay islands and landing rights became prized imperial assets—and in wartime, cable-cutting was decisive, exemplified by Britain severing Germany’s overseas cables at the very outbreak of World War I in 1914.',
                fr: 'Les câbles sous-marins constituèrent le système nerveux de l’impérialisme et de la rivalité entre grandes puissances de la fin du XIXe et du début du XXe siècle. En réduisant les liaisons entre métropoles, gouverneurs coloniaux et escadres navales de plusieurs mois à quelques heures, ils permirent un commandement centralisé et rapide. L’Empire britannique contrôlait la majeure partie du réseau mondial et acheva l’« All Red Line », reliant exclusivement ses possessions (Gibraltar, Malte, Aden, Suez, Singapour, île Fanning). Pour échapper au monopole et à la censure britanniques, la France posa ses propres câbles vers l’Afrique du Nord, l’Indochine et l’Atlantique ; l’Allemagne créa des liaisons via les Açores et un nœud pacifique à Yap ; les États-Unis tirèrent le câble transpacifique par Hawaï, Midway, Guam et les Philippines. Îles relais et droits d’atterrissement firent l’objet d’une âpre compétition, et dès le déclenchement de la Première Guerre mondiale en 1914, le Royaume-Uni coupa les câbles allemands pour s’assurer la maîtrise de l’information.',
              },
            },
            {
              title: {
                ja: '高精度な経度決定と世界標準時・時刻同期の確立',
                en: 'Precision Longitude Determination & Global Timekeeping',
                fr: 'Détermination précise des longitudes et temps universel',
              },
              body: {
                ja: 'かつて海洋や遠隔地の経度測量はクロノメーター（精密時計）の輸送に頼り誤差が避けられませんでしたが、海底電信で各地の天文台同士が時刻信号を直接やり取りできるようになり、経度決定精度が飛躍的に向上しました。これが精密な海図作成や、グリニッジ標準時（GMT）を基準とした国際時刻同期・タイムゾーン制度の普及を後押ししました。',
                en: 'Previously, measuring longitude across oceans relied on transporting marine chronometers, which drifted over long voyages. Exchanging telegraphic time signals directly between observatories dramatically improved longitude accuracy—refining nautical charts and underpinning global time zones anchored to Greenwich Mean Time (GMT).',
                fr: 'Auparavant dépendante du transport de chronomètres sujets aux dérives, la mesure des longitudes gagna une précision spectaculaire grâce à l’échange direct de signaux horaires entre observatoires par câble, perfectionnant les cartes marines et favorisant l’adoption du temps universel (GMT).',
              },
            },
            {
              title: {
                ja: '国際気象観測網・暴風警報と地球規模の科学協力',
                en: 'International Weather Networks, Storm Warnings & Global Science',
                fr: 'Réseaux météorologiques internationaux et coopération scientifique',
              },
              body: {
                ja: '各地の港湾や観測所から気圧・風向・気温データを電信で即時集約できるようになったことで、広域天気図の作成と船舶への暴風警報の発令が実用化されました。さらに地震・津波や地磁気観測の迅速な国際共有など、地球を一つのシステムとして同時観測する近代地球科学の基盤が整いました。',
                en: 'Collecting barometric pressure, wind, and temperature readings from distant ports in real time enabled synoptic weather maps and timely storm warnings for shipping. Combined with rapid sharing of seismic and geomagnetic observations, submarine cables laid the groundwork for planetary-scale Earth science.',
                fr: 'La collecte en temps réel des relevés de pression, de vent et de température dans les ports permit les premières cartes météorologiques synoptiques et les avis de tempête pour la navigation, jetant les bases d’une observation scientifique simultanée à l’échelle du globe.',
              },
            },
          ],
        },
      ],
      takeawayHeading: {
        ja: '現代の光ファイバー網との連続性',
        en: 'Continuity with Today’s Optical Fiber Network',
        fr: 'Continuité avec la fibre optique contemporaine',
      },
      takeawayBody: {
        ja: '19世紀に測深・開拓された安全な陸揚げ地と海底ルート（大西洋横断回廊、地中海〜スエズ〜紅海〜インド洋回廊、マラッカ海峡など）は、現在も世界のインターネット通信の99%近くを担う海底光ファイバー網の幹線・チョークポイントとしてほぼそのまま受け継がれています。',
        en: 'The safe landing sites and seafloor corridors surveyed in the 19th century—the North Atlantic trunk, the Mediterranean–Suez–Red Sea–Indian Ocean corridor, and the Strait of Malacca—remain the very same backbones and chokepoints carrying nearly 99% of today’s intercontinental internet traffic via fiber-optic cables.',
        fr: 'Les sites d’atterrissement et corridors sous-marins explorés au XIXe siècle — dorsale nord-atlantique, axe Méditerranée–Suez–mer Rouge–océan Indien, détroit de Malacca — demeurent aujourd’hui les mêmes artères stratégiques qui acheminent près de 99 % du trafic Internet intercontinental par fibre optique.',
      },
    },
    {
      id: 'submarine-cable-tech-timeline',
      listTitle: {
        ja: '海底ケーブル・信号パルス・入出力装置の技術革新史',
        en: 'Evolution of Submarine Cables, Signals & Terminal Devices',
        fr: 'Chronologie technique : câbles, signaux et terminaux sous-marins',
      },
      title: {
        ja: '海底通信の技術革新年表：ケーブル本体・信号パルス・入出力装置の進化',
        en: 'Submarine Communications Timeline: Cables, Signal Pulses & Terminal Devices',
        fr: 'Histoire technique des câbles sous-marins : câbles, impulsions et équipements',
      },
      era: {
        ja: '1850年代〜現代',
        en: '1850s – Present',
        fr: 'Années 1850 – Aujourd’hui',
      },
      lead: {
        ja: '海底通信の伝送速度は、1858年の「1分間に数文字」から、現代の「1秒間に数百テラビット（文字にして数十兆文字相当）」へと1億倍以上に飛躍しました。この進化は「ケーブル本体の構造」「内部を通る電気・光パルスの仕様」「陸揚げ局の入出力・中継装置」の三者が噛み合って進んできた歴史です。',
        en: 'Submarine transmission capacity has surged more than a hundred-million-fold—from a few characters per minute in 1858 to hundreds of terabits per second today. This leap unfolded through tightly coupled breakthroughs across three layers: the physical cable, the electrical or optical pulses traveling inside it, and the input/output and repeater hardware at both ends.',
        fr: 'La capacité des liaisons sous-marines a été multipliée par plus de cent millions, passant de quelques caractères par minute en 1858 à des centaines de térabits par seconde aujourd’hui. Cette révolution repose sur l’évolution conjointe de trois éléments : le câble lui-même, les impulsions électriques ou lumineuses qui y circulent, et les équipements d’émission, réception et répéteurs.',
      },
      sections: [
        {
          heading: {
            ja: '時代別タイムライン：ケーブル・信号・入出力装置の変遷',
            en: 'Chronological Timeline: Cable, Signal & Terminal Innovations',
            fr: 'Chronologie : évolution des câbles, signaux et terminaux',
          },
          items: [
            {
              title: {
                ja: '① 1850年代：初期海底電信（ドーバー海峡〜1858年大西洋ケーブル）',
                en: '1. 1850s: Early Submarine Telegraphy (Dover Strait to 1858 Transatlantic)',
                fr: '1. Années 1850 : débuts de la télégraphie sous-marine (pas de Calais – 1858)',
              },
              body: {
                ja: '陸上電信の延長として始まった黎明期。長距離海底では海水との間に生じる巨大な静電容量（RC遅延）が信号波形を大きく鈍らせることが判明し、1858年大西洋ケーブルは強引な高電圧印加でわずか数週間で絶縁破壊に至りました。',
                en: 'Born as an extension of land telegraphy, early deep-sea lines soon hit the physics of submarine capacitance (RC delay), which smeared pulses across long distances. Attempting to force signals through the 1858 transatlantic cable with high voltage destroyed its insulation within weeks.',
                fr: 'Conçus comme un prolongement du télégraphe terrestre, les premiers câbles longs se heurtèrent à la capacité électrique (retard RC) qui étalait les impulsions. Les hautes tensions appliquées en 1858 détruisirent l’isolant en quelques semaines.',
              },
              specs: [
                {
                  label: SPEC_LABELS.cable,
                  text: {
                    ja: '単線または細い撚り銅線＋ガタパーチャ絶縁＋タール麻緩衝層＋亜鉛メッキ鉄線外装。',
                    en: 'Single or thin stranded copper core + gutta-percha insulation + tarred hemp bedding + galvanized iron wire armor.',
                    fr: 'Conducteur en cuivre fin + isolant gutta-percha + matelas de chanvre goudronné + armature en fils de fer galvanisé.',
                  },
                },
                {
                  label: SPEC_LABELS.signal,
                  text: {
                    ja: '単純な直流オン・オフによるモールス符号や針振れパルス。長距離では波形が尾を引いて判別困難となり、1語の送信に数分を要した。',
                    en: 'Simple DC on/off Morse or needle pulses; severe capacitive smearing slowed 1858 transatlantic traffic to minutes per word.',
                    fr: 'Simples impulsions continues marche/arrêt (Morse ou aiguille) ; l’étalement capacitif réduisait le débit à plusieurs minutes par mot.',
                  },
                },
                {
                  label: SPEC_LABELS.io,
                  text: {
                    ja: '手打ち電鍵（モールスキー）、誘導コイル式高圧送信機、電磁石式印字機・針電信機。',
                    en: 'Manual Morse keys, high-voltage induction coils, and electromagnetic embossers or needle telegraphs.',
                    fr: 'Manipulateurs Morse manuels, bobines d’induction haute tension, récepteurs à aiguille ou imprimeurs électromagnétiques.',
                  },
                },
              ],
            },
            {
              title: {
                ja: '② 1860〜1890年代：高感度受信と二重・自動高速電信の全盛期',
                en: '2. 1860s–1890s: Sensitive Receivers, Duplexing & Automated High-Speed Telegraphy',
                fr: '2. Années 1860–1890 : réception ultrasensible, duplex et transmission automatique',
              },
              body: {
                ja: 'ウィリアム・トムソン（ケルヴィン卿）の伝送理論と高感度受信機により、低電圧のまま安定した長距離交信が実現。さらに1本のケーブルで同時双方向通信を行う二重化（Duplex）と紙テープ自動送信が実用化され、世界電信網が完成しました。',
                en: 'William Thomson’s (Lord Kelvin) transmission theory and ultra-sensitive receivers enabled reliable low-voltage communication. Duplex bridge circuits (simultaneous two-way traffic on one wire) and punched-tape transmitters turned submarine cables into high-throughput global arteries.',
                fr: 'La théorie de William Thomson (Lord Kelvin) et ses récepteurs ultrasensibles permirent des liaisons fiables à basse tension. Le duplex (bidirectionnel simultané sur un seul conducteur) et les bandes perforées automatiques démultiplièrent le trafic mondial.',
              },
              specs: [
                {
                  label: SPEC_LABELS.cable,
                  text: {
                    ja: '高純度銅の太い撚り線導体＋多層ガタパーチャ被覆＋深海用軽量鋼線／浅海用重装甲鋼線の使い分け。',
                    en: 'High-purity stranded copper core + multi-layer gutta-percha + light high-tensile deep-sea armor vs. heavy coastal armor.',
                    fr: 'Âme en cuivre haute pureté + gutta-percha multicouche + armature légère en grands fonds et lourde près des côtes.',
                  },
                },
                {
                  label: SPEC_LABELS.signal,
                  text: {
                    ja: '微弱な正負両極（バイポーラ）直流パルス（右振れ＝短点、左振れ＝長点）。直後に逆極性の補正パルスを打つ「カーブ送信」で残留電荷を打ち消し、ブリッジ回路による二重通信（Duplex）で容量を倍増。',
                    en: 'Low-voltage bipolar DC pulses (positive = dot, negative = dash) with “curb sending” (brief opposite-polarity shaping pulses to clear residual charge) plus Muirhead artificial-line duplexing.',
                    fr: 'Impulsions bipolaires basse tension (positif = point, négatif = trait), « curb sending » pour annuler la charge résiduelle et duplex par ligne artificielle de Muirhead.',
                  },
                },
                {
                  label: SPEC_LABELS.io,
                  text: {
                    ja: 'トムソンの鏡検流計（光点読み取り）とサイフォンレコーダー（紙テープへのインク波形自動記録）、さん孔紙テープを用いた自動高速送信機。',
                    en: 'Thomson’s mirror galvanometer (light-spot readout) and siphon recorder (continuous ink waveform on paper tape), paired with punched-tape automatic transmitters.',
                    fr: 'Galvanomètre à miroir (lecture par spot lumineux), enregistreur à siphon (tracé à l’encre sur bande papier) et émetteurs automatiques à bande perforée.',
                  },
                },
              ],
            },
            {
              title: {
                ja: '③ 1900〜1920年代：装荷ケーブル（クラルップ／パーマロイ）と多重印刷電信',
                en: '3. 1900s–1920s: Inductively Loaded Cables (Krarup & Permalloy) & Multiplex Teleprinters',
                fr: '3. Années 1900–1920 : câbles chargés (Krarup / permalloy) et téléimprimeurs multiplexés',
              },
              body: {
                ja: 'オリヴァー・ヘヴィサイドの無歪条件に基づき、ケーブル全体にインダクタンスを連続付加する「装荷ケーブル」が登場。1924年のパーマロイ装荷大西洋ケーブルでは伝送速度が一挙に5〜8倍へ跳ね上がり、電信技術の到達点を迎えました。',
                en: 'Applying Oliver Heaviside’s distortionless-line principle, engineers continuously wrapped conductors with magnetic alloys to add inductance. The 1924 permalloy-loaded transatlantic cable boosted speeds five- to eight-fold, marking the zenith of pure telegraphy.',
                fr: 'En appliquant les équations d’Oliver Heaviside, l’enroulement continu d’alliages magnétiques ajouta une inductance qui corrigea la distorsion. Le câble transatlantique au permalloy de 1924 multiplia le débit par 5 à 8.',
              },
              specs: [
                {
                  label: SPEC_LABELS.cable,
                  text: {
                    ja: '銅導体に鉄線を密巻きするクラルップ装荷、および高透磁率ニッケル鉄合金テープを巻くパーマロイ装荷ケーブル（のちに合成絶縁体パラガッタも導入）。',
                    en: 'Copper core continuously wound with iron wire (Krarup loading) or high-permeability nickel-iron Permalloy tape (later paired with synthetic paragutta insulation).',
                    fr: 'Conducteur en cuivre entouré de fil de fer (charge Krarup) ou de ruban en permalloy haute perméabilité, puis isolant synthétique paragutta.',
                  },
                },
                {
                  label: SPEC_LABELS.signal,
                  text: {
                    ja: '波形歪みが大幅に減った高速パルス列と、1本の回線を時間刻みで複数チャンネルに分割する時分割多重（TDM：4〜8重電信）。',
                    en: 'Sharp, low-distortion high-speed pulse trains supporting multi-channel Time-Division Multiplexing (TDM, 4–8 simultaneous telegraph channels).',
                    fr: 'Trains d’impulsions rapides à faible distorsion permettant le multiplexage temporel (TDM : 4 à 8 voies télégraphiques simultanées).',
                  },
                },
                {
                  label: SPEC_LABELS.io,
                  text: {
                    ja: '5単位コード（ボードー符号）の印刷電信機（テレタイプ／テレプリンター）と、中継局で鈍った波形を綺麗な矩形パルスへ整形し直す自動再生中継器。',
                    en: '5-bit Baudot-code teleprinters (teletypewriters) and synchronous regenerative repeaters that reshaped attenuated waveforms at relay stations.',
                    fr: 'Téléimprimeurs à code Baudot 5 bits (télétypes) et répéteurs régénérateurs synchrones reformant des impulsions nettes aux stations relais.',
                  },
                },
              ],
            },
            {
              title: {
                ja: '④ 1950〜1970年代：海底同軸電話ケーブルと水中増幅中継器（TAT-1〜TAT-6）',
                en: '4. 1950s–1970s: Coaxial Telephone Cables & Submerged Repeaters (TAT-1 to TAT-6)',
                fr: '4. Années 1950–1970 : câbles coaxiaux téléphoniques et répéteurs immergés (TAT-1 à TAT-6)',
              },
              body: {
                ja: '音声通話に必要な高周波は海底で急激に減衰するため、数十kmごとに海底へ増幅器を沈める発想へ大転換。1956年開通の「TAT-1」が大西洋初の海底電話ケーブルとなり、大陸間の肉声通話と初期データ通信時代を切り拓きました。',
                en: 'High-frequency voice signals attenuate rapidly underwater, forcing a paradigm shift: sealing active amplifiers inside pressure housings along the seabed every few dozen kilometers. Opened in 1956, TAT-1 became the first transatlantic telephone cable, ushering in clear intercontinental voice calls.',
                fr: 'Les fréquences vocales s’atténuant très vite sous l’eau, il fallut immerger des amplificateurs étanches tous les quelques dizaines de kilomètres. Mis en service en 1956, TAT-1 fut le premier câble téléphonique transatlantique.',
              },
              specs: [
                {
                  label: SPEC_LABELS.cable,
                  text: {
                    ja: '絶縁体がガタパーチャからポリエチレンへ完全移行した同軸ケーブル構造（中心銅導体＋ポリエチレン＋外部銅戻り導体）。深海部では中心鋼線内蔵の無外装軽量ケーブル（Lightweight Cable）も登場。',
                    en: 'Polyethylene-insulated coaxial cable (center copper conductor + polyethylene dielectric + outer copper return), later adopting center-strength-member armorless lightweight deep-sea designs.',
                    fr: 'Câble coaxial isolé au polyéthylène (âme centrale + diélectrique + conducteur externe de retour), puis câbles légers sans armature externe pour les grands fonds.',
                  },
                },
                {
                  label: SPEC_LABELS.signal,
                  text: {
                    ja: '直流パルスから高周波アナログ搬送波へ転換。周波数分割多重（FDM）で多数の音声帯域を並べて伝送（TAT-1の36回線から1970年代TAT-6の4,000回線へ拡大）。',
                    en: 'High-frequency analog carrier waves using Frequency-Division Multiplexing (FDM), scaling from 36 simultaneous voice circuits on TAT-1 (1956) to 4,000 circuits on TAT-6 (1976).',
                    fr: 'Ondes porteuses analogiques haute fréquence en multiplexage fréquentiel (FDM), passant de 36 voies vocales sur TAT-1 (1956) à 4 000 sur TAT-6 (1976).',
                  },
                },
                {
                  label: SPEC_LABELS.io,
                  text: {
                    ja: '20年以上無故障動作する長寿命真空管（のちにトランジスタ）内蔵の耐圧水中中継器、陸揚げ局の高電圧直流給電装置（PFE）、多重搬送端局装置・国際電話交換機。',
                    en: '20-year-life vacuum-tube (later transistorized) submerged repeaters, shore-based high-voltage Power Feed Equipment (PFE), FDM channel banks, and international telephone exchanges.',
                    fr: 'Répéteurs immergés à tubes à vide longue durée (puis transistors), équipements d’alimentation haute tension (PFE) à terre, multiplexeurs FDM et centraux téléphoniques.',
                  },
                },
              ],
            },
            {
              title: {
                ja: '⑤ 1988年〜現代：海底光ファイバー網とEDFA・高密度WDM（TAT-8〜現代）',
                en: '5. 1988–Present: Optical Fiber Cables, EDFA & Dense WDM (TAT-8 to Modern Era)',
                fr: '5. 1988 – Aujourd’hui : fibre optique, EDFA et multiplexage DWDM (TAT-8 à nos jours)',
              },
              body: {
                ja: '1988年の「TAT-8」で電気から光への大転換が実現。1990年代以降は電気変換なしで光を直接増幅するEDFAと、異なる色のレーザー光を1本の極細ガラス繊維に多重化するDWDM・デジタルコヒーレント技術により、現代のグローバルインターネットを支える超大容量インフラへ進化しました。',
                en: 'TAT-8 (1988) marked the leap from electricity to light. From the 1990s onward, all-optical Erbium-Doped Fiber Amplifiers (EDFAs), Dense Wavelength-Division Multiplexing (DWDM), and digital coherent modulation transformed hair-thin glass strands into the multi-hundred-terabit backbone of the modern internet.',
                fr: 'En 1988, TAT-8 marqua le passage de l’électricité à la lumière. Depuis les années 1990, les amplificateurs optiques EDFA, le multiplexage en longueur d’onde dense (DWDM) et la modulation cohérente numérique font de quelques fibres de verre la colonne vertébrale multi-térabit d’Internet.',
              },
              specs: [
                {
                  label: SPEC_LABELS.cable,
                  text: {
                    ja: '極細の石英ガラス製シングルモード光ファイバー（最大16〜24ペア）＋耐圧・給電用銅管＋ポリエチレン高圧絶縁＋浅海部鋼線外装。深海部は直径約17〜21mmと意外なほど細い。',
                    en: 'Hair-thin silica single-mode optical fibers (up to 16–24 pairs) inside a pressure-resistant copper power tube and polyethylene jacket—deep-sea sections are only ~17–21 mm thick.',
                    fr: 'Fibres optiques monomodes en silice (jusqu’à 16–24 paires) dans un tube de cuivre conducteur d’énergie et gaine polyéthylène ; en grands fonds, le câble ne mesure que ~17–21 mm de diamètre.',
                  },
                },
                {
                  label: SPEC_LABELS.signal,
                  text: {
                    ja: '赤外レーザー光パルス（波長1.55µm帯）。1本の繊維に100波以上の異なる波長を同時に通す高密度波長分割多重（DWDM）と多値位相・振幅変調（デジタルコヒーレントQAM）により、1ケーブルで200〜500 Tbps級を実現。',
                    en: 'Infrared laser pulses (~1.55 µm band) combining 100+ wavelengths per fiber via Dense Wavelength-Division Multiplexing (DWDM) and digital coherent QAM modulation, reaching 200–500 Tbps per cable.',
                    fr: 'Impulsions laser infrarouges (bande 1,55 µm) combinant plus de 100 longueurs d’onde par fibre (DWDM) et modulation cohérente numérique QAM, atteignant 200 à 500 Tbit/s par câble.',
                  },
                },
                {
                  label: SPEC_LABELS.io,
                  text: {
                    ja: '半導体レーザー送信器・高速光変調器・DSP内蔵コヒーレント光受信器（SLTE）、光信号を電気に戻さず直接増幅するEDFA光中継器、海底分岐装置（BU）と光波長切替装置（ROADM）。',
                    en: 'Submarine Line Terminal Equipment (SLTE) with laser transmitters and DSP coherent receivers, all-optical Erbium-Doped Fiber Amplifiers (EDFA), submerged Branching Units (BU), and ROADM optical switches.',
                    fr: 'Terminaux SLTE à lasers et récepteurs cohérents à DSP, amplificateurs tout-optiques à fibre dopée à l’erbium (EDFA), unités de dérivation sous-marines (BU) et commutateurs optiques ROADM.',
                  },
                },
              ],
            },
          ],
        },
      ],
      takeawayHeading: {
        ja: '170年の進化を貫く共通点',
        en: 'A 170-Year Thread of Continuity',
        fr: 'Un fil conducteur sur 170 ans',
      },
      takeawayBody: {
        ja: '銅線から石英ガラスへ、手打ちモールスからコヒーレント光通信へと中身は劇的に刷新されましたが、「高水圧と海水からの絶縁・保護」「陸からの電力供給や精密な張力制御による敷設・回収」「わずかな信号損失を抑え抜く物理限界への挑戦」という海底通信の本質は1850年代から現代まで一貫しています。',
        en: 'Although copper gave way to silica glass and manual Morse keys evolved into coherent laser DSPs, the core challenges of submarine engineering—insulating against abyssal pressure and seawater, precision laying and deep-sea repair, and pushing signal detection to physical limits—remain remarkably continuous from the 1850s to today.',
        fr: 'Si le cuivre a cédé la place à la silice et le manipulateur Morse aux lasers cohérents à DSP, les défis fondamentaux — étanchéité abyssale, pose et réparation en grands fonds, quête des limites physiques du signal — restent remarquablement constants des années 1850 à nos jours.',
      },
    },
  ],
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
    columnBadge: 'コラム',
    readColumn: 'コラムを読む →',
    backToOverview: '← 概要へ戻る',
    prevColumn: '← 前のコラムへ',
    nextColumn: '次のコラムへ →',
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
    columnBadge: 'Column',
    readColumn: 'Read Column →',
    backToOverview: '← Back to Overview',
    prevColumn: '← Previous Column',
    nextColumn: 'Next Column →',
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
    columnBadge: 'Chronique',
    readColumn: 'Lire la chronique →',
    backToOverview: '← Retour à l’aperçu',
    prevColumn: '← Chronique préc.',
    nextColumn: 'Chronique suiv. →',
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
type ViewerSelection =
  | { kind: 'overview' }
  | { kind: 'column'; id: string }
  | { kind: 'landmark'; index: number };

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
  private selection: ViewerSelection = { kind: 'overview' };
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
        this.selection = { kind: 'overview' };
        this.searchQuery = '';
        if (this.searchInputEl) this.searchInputEl.value = '';
      } else {
        this.selection = { kind: 'overview' };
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

  private getDatasetColumns(datasetId: string): DatasetColumn[] {
    return DATASET_COLUMNS[datasetId] ?? [];
  }

  private columnMatchesQuery(col: DatasetColumn, query: string): boolean {
    const parts: string[] = [
      col.listTitle[this.lang],
      col.title[this.lang],
      col.lead[this.lang],
      col.takeawayHeading[this.lang],
      col.takeawayBody[this.lang],
      col.listTitle.ja,
    ];
    for (const sec of col.sections) {
      parts.push(sec.heading[this.lang]);
      for (const item of sec.items) {
        parts.push(item.title[this.lang]);
        if (item.body) parts.push(item.body[this.lang]);
        if (item.specs) {
          for (const sp of item.specs) {
            parts.push(sp.label[this.lang], sp.text[this.lang]);
          }
        }
      }
    }
    return parts.join(' ').toLowerCase().includes(query);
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
        this.selection = { kind: 'overview' };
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
    const columns = this.getDatasetColumns(ds.id);
    const t = VIEWER_TEXT[this.lang];
    this.landmarksListEl.innerHTML = '';

    let matchCount = 0;

    // Always place "Overview" item at the very top when search is empty
    if (!this.searchQuery) {
      const ovBtn = document.createElement('button');
      ovBtn.type = 'button';
      ovBtn.className =
        'lv-landmark-item lv-overview-item' + (this.selection.kind === 'overview' ? ' active' : '');
      ovBtn.innerHTML = `
        <span class="lv-overview-badge">${t.overviewBadge}</span>
        <span class="lv-landmark-name">${this.escapeHtml(t.overviewLabel)}</span>
      `;
      ovBtn.addEventListener('click', () => {
        this.selection = { kind: 'overview' };
        this.renderLandmarksList();
        this.renderDetailPane();
        this.setMobileTab('detail');
      });
      this.landmarksListEl.appendChild(ovBtn);
    }

    // Place dataset column entries right after Overview (or include in search matches)
    columns.forEach((col, colIdx) => {
      if (this.searchQuery && !this.columnMatchesQuery(col, this.searchQuery)) {
        return;
      }
      if (this.searchQuery) matchCount++;
      const isActive = this.selection.kind === 'column' && this.selection.id === col.id;
      const badgeText = columns.length > 1 ? `${t.columnBadge} ${colIdx + 1}` : t.columnBadge;
      const colBtn = document.createElement('button');
      colBtn.type = 'button';
      colBtn.className = 'lv-landmark-item lv-column-item' + (isActive ? ' active' : '');
      colBtn.dataset.lvColumnId = col.id;
      colBtn.innerHTML = `
        <span class="lv-column-badge">${this.escapeHtml(badgeText)}</span>
        <span class="lv-landmark-name">${this.escapeHtml(col.listTitle[this.lang])}</span>
      `;
      colBtn.addEventListener('click', () => {
        this.selection = { kind: 'column', id: col.id };
        this.renderLandmarksList();
        this.renderDetailPane();
        this.setMobileTab('detail');
      });
      this.landmarksListEl.appendChild(colBtn);
    });

    const isCelestial = ds.theme === 'celestial';
    ds.landmarks.forEach((lm, idx) => {
      const loc = getLocalizedLandmark(lm, this.lang, ds.variation);
      if (this.searchQuery) {
        const hay = `${loc.name} ${loc.desc} ${lm.name}`.toLowerCase();
        if (!hay.includes(this.searchQuery)) return;
      }
      matchCount++;
      const isActive = this.selection.kind === 'landmark' && this.selection.index === idx;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lv-landmark-item' + (isActive ? ' active' : '');
      btn.innerHTML = `
        <span class="lv-landmark-top">
          <span class="lv-landmark-num">#${idx + 1}</span>
          <span class="lv-landmark-coord">${formatCoord(lm.lat, lm.lon, isCelestial)}</span>
        </span>
        <span class="lv-landmark-name">${this.escapeHtml(loc.name)}</span>
      `;
      btn.addEventListener('click', () => {
        this.selection = { kind: 'landmark', index: idx };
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
          this.selection = { kind: 'landmark', index: idx };
          this.renderLandmarksList();
          this.renderDetailPane();
        }
      });
    });
  }

  private renderDetailPane(): void {
    const ds = this.getCurrentDataset();
    const meta = DATASET_META[ds.id];
    const columns = this.getDatasetColumns(ds.id);
    const t = VIEWER_TEXT[this.lang];
    const dsTitle = meta?.title[this.lang] ?? ds.id;
    const themeTag = meta?.themeLabel[this.lang] ?? ds.theme;

    if (this.selection.kind === 'overview') {
      const firstColumn = columns[0];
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
          <div class="lv-action-row">
            ${
              firstColumn
                ? `<button type="button" class="lv-secondary-action" id="lv-jump-column">${this.escapeHtml(t.readColumn)}</button>`
                : ''
            }
            ${
              ds.landmarks.length > 0
                ? `<button type="button" class="lv-primary-action" id="lv-jump-first">${this.escapeHtml(t.browseFirst)}</button>`
                : ''
            }
          </div>
        </div>
      `;
      this.detailPaneEl.scrollTop = 0;
      this.bindMapDotClicks();
      this.detailPaneEl.querySelector('#lv-back-to-list')?.addEventListener('click', () => {
        this.setMobileTab('list');
      });
      this.detailPaneEl.querySelector('#lv-jump-column')?.addEventListener('click', () => {
        if (!firstColumn) return;
        this.selection = { kind: 'column', id: firstColumn.id };
        this.renderLandmarksList();
        this.renderDetailPane();
      });
      this.detailPaneEl.querySelector('#lv-jump-first')?.addEventListener('click', () => {
        this.selection = { kind: 'landmark', index: 0 };
        this.renderLandmarksList();
        this.renderDetailPane();
      });
      return;
    }

    if (this.selection.kind === 'column') {
      const columnId = this.selection.id;
      const foundIdx = columns.findIndex((c) => c.id === columnId);
      const colIdx = foundIdx >= 0 ? foundIdx : 0;
      const col = columns[colIdx];
      if (!col) {
        this.selection = { kind: 'overview' };
        this.renderDetailPane();
        return;
      }

      const prevCol = colIdx > 0 ? columns[colIdx - 1] : undefined;
      const nextCol = colIdx < columns.length - 1 ? columns[colIdx + 1] : undefined;
      const colBadgeText =
        columns.length > 1 ? `${t.columnBadge} ${colIdx + 1} / ${columns.length}` : t.columnBadge;

      const sectionsHtml = col.sections
        .map((sec) => {
          const cardsHtml = sec.items
            .map((item) => {
              const bodyHtml = item.body
                ? `<p class="lv-column-card-body">${this.escapeHtml(item.body[this.lang])}</p>`
                : '';
              const specsHtml =
                item.specs && item.specs.length > 0
                  ? `<div class="lv-spec-list">${item.specs
                      .map(
                        (sp) => `
                      <div class="lv-spec-row">
                        <span class="lv-spec-label">${this.escapeHtml(sp.label[this.lang])}</span>
                        <span class="lv-spec-text">${this.escapeHtml(sp.text[this.lang])}</span>
                      </div>`,
                      )
                      .join('')}</div>`
                  : '';
              return `
              <article class="lv-column-card">
                <h4 class="lv-column-card-title">${this.escapeHtml(item.title[this.lang])}</h4>
                ${bodyHtml}
                ${specsHtml}
              </article>
            `;
            })
            .join('');
          return `
            <section class="lv-column-section">
              <h3 class="lv-column-section-title">${this.escapeHtml(sec.heading[this.lang])}</h3>
              <div class="lv-column-cards">${cardsHtml}</div>
            </section>
          `;
        })
        .join('');

      const leftNavLabel = prevCol ? t.prevColumn : t.backToOverview;
      const rightNavHtml = nextCol
        ? `<button type="button" class="lv-nav-btn" id="lv-col-next">${this.escapeHtml(t.nextColumn)}</button>`
        : ds.landmarks.length > 0
          ? `<button type="button" class="lv-nav-btn" id="lv-col-first">${this.escapeHtml(t.browseFirst)}</button>`
          : '';

      this.detailPaneEl.innerHTML = `
        <div class="lv-detail-inner">
          <button type="button" class="lv-mobile-back" id="lv-back-to-list">← ${t.backToList}</button>
          <div class="lv-detail-badges">
            <span class="lv-badge lv-badge-column">${this.escapeHtml(colBadgeText)}</span>
            <span class="lv-badge">${this.escapeHtml(dsTitle)}</span>
            <span class="lv-badge">${this.escapeHtml(col.era[this.lang])}</span>
          </div>
          <h2 class="lv-detail-title">${this.escapeHtml(col.title[this.lang])}</h2>
          <p class="lv-detail-desc">${this.escapeHtml(col.lead[this.lang])}</p>
          ${sectionsHtml}
          <div class="lv-policy-box">
            <div class="lv-policy-heading">${this.escapeHtml(col.takeawayHeading[this.lang])}</div>
            <p class="lv-policy-body">${this.escapeHtml(col.takeawayBody[this.lang])}</p>
          </div>
          <div class="lv-nav-row">
            <button type="button" class="lv-nav-btn" id="lv-col-prev">${this.escapeHtml(leftNavLabel)}</button>
            ${rightNavHtml}
          </div>
        </div>
      `;
      this.detailPaneEl.scrollTop = 0;
      this.detailPaneEl.querySelector('#lv-back-to-list')?.addEventListener('click', () => {
        this.setMobileTab('list');
      });
      this.detailPaneEl.querySelector('#lv-col-prev')?.addEventListener('click', () => {
        this.selection = prevCol ? { kind: 'column', id: prevCol.id } : { kind: 'overview' };
        this.renderLandmarksList();
        this.renderDetailPane();
      });
      this.detailPaneEl.querySelector('#lv-col-next')?.addEventListener('click', () => {
        if (!nextCol) return;
        this.selection = { kind: 'column', id: nextCol.id };
        this.renderLandmarksList();
        this.renderDetailPane();
      });
      this.detailPaneEl.querySelector('#lv-col-first')?.addEventListener('click', () => {
        this.selection = { kind: 'landmark', index: 0 };
        this.renderLandmarksList();
        this.renderDetailPane();
      });
      return;
    }

    const currentIdx = this.selection.index;
    const lm: GlobeLandmark | undefined = ds.landmarks[currentIdx];
    if (!lm) return;

    const loc = getLocalizedLandmark(lm, this.lang, ds.variation);
    const link = getLandmarkLink(lm, this.lang);
    const isCelestial = ds.theme === 'celestial';
    const coordStr = formatCoord(lm.lat, lm.lon, isCelestial);
    const hasPrev = currentIdx > 0;
    const hasNext = currentIdx < ds.landmarks.length - 1;
    const linkText = link.kind === 'wikipedia' ? t.openWiki : t.openSearch;

    this.detailPaneEl.innerHTML = `
      <div class="lv-detail-inner">
        <button type="button" class="lv-mobile-back" id="lv-back-to-list">← ${t.backToList}</button>
        <div class="lv-detail-badges">
          <span class="lv-badge lv-badge-accent">#${currentIdx + 1} / ${ds.landmarks.length}</span>
          <span class="lv-badge">${this.escapeHtml(dsTitle)}</span>
        </div>
        <h2 class="lv-detail-title">${this.escapeHtml(loc.name)}</h2>
        ${this.renderMapHtml(ds, currentIdx)}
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
    this.detailPaneEl.scrollTop = 0;

    this.bindMapDotClicks();
    this.detailPaneEl.querySelector('#lv-back-to-list')?.addEventListener('click', () => {
      this.setMobileTab('list');
    });
    this.detailPaneEl.querySelector('#lv-prev-btn')?.addEventListener('click', () => {
      if (this.selection.kind === 'landmark' && this.selection.index > 0) {
        this.selection = { kind: 'landmark', index: this.selection.index - 1 };
        this.renderLandmarksList();
        this.renderDetailPane();
      }
    });
    this.detailPaneEl.querySelector('#lv-next-btn')?.addEventListener('click', () => {
      if (this.selection.kind === 'landmark' && this.selection.index < ds.landmarks.length - 1) {
        this.selection = { kind: 'landmark', index: this.selection.index + 1 };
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
