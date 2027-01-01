import type { Language } from './i18n';
import type { GlobeLandmark } from './landmarks';
import { getLocalizedLandmark } from './landmarksEn';

export interface LandmarkLinkInfo {
  url: string;
  kind: 'wikipedia' | 'search';
  label: string;
}

interface WikiArticles {
  ja?: string;
  en?: string;
  fr?: string;
}

/**
 * Curated direct Wikipedia article titles per language, keyed by the canonical Japanese landmark name.
 * Entries without a reliable direct article title for a given language automatically fall back to a
 * localized Google Search URL so users never hit missing/404 pages.
 */
const WIKI_BY_JA_NAME: Record<string, WikiArticles> = {
  // ================= EARTH_LANDMARKS (71) =================
  '日本列島・日本海溝': {
    ja: '日本列島',
    en: 'Japanese archipelago',
    fr: 'Archipel japonais',
  },
  '台湾・琉球弧': {
    ja: '琉球諸島',
    en: 'Ryukyu Islands',
    fr: 'Îles Ryūkyū',
  },
  '朝鮮半島・黄海': {
    ja: '朝鮮半島',
    en: 'Korean Peninsula',
    fr: 'Péninsule de Corée',
  },
  'サハリン・オホーツク海': {
    ja: 'オホーツク海',
    en: 'Sea of Okhotsk',
    fr: "Mer d'Okhotsk",
  },
  'カムチャツカ半島・千島海溝': {
    ja: 'カムチャツカ半島',
    en: 'Kamchatka Peninsula',
    fr: 'Péninsule du Kamtchatka',
  },
  'マリアナ海溝': {
    ja: 'マリアナ海溝',
    en: 'Mariana Trench',
    fr: 'Fosse des Mariannes',
  },
  'フィリピン諸島・フィリピン海溝': {
    ja: 'フィリピン海溝',
    en: 'Philippine Trench',
    fr: 'Fosse des Philippines',
  },
  'インドシナ半島・タイ湾': {
    ja: 'インドシナ半島',
    en: 'Mainland Southeast Asia',
    fr: 'Péninsule indochinoise',
  },
  'マレー半島・スマトラ島': {
    ja: 'マレー半島',
    en: 'Malay Peninsula',
    fr: 'Péninsule Malaise',
  },
  'ボルネオ島・スラウェシ島': {
    ja: 'ボルネオ島',
    en: 'Borneo',
    fr: 'Bornéo',
  },
  'ジャワ島・スンダ海溝': {
    ja: 'ジャワ海溝',
    en: 'Sunda Trench',
    fr: 'Fosse de Java',
  },
  'ニューギニア島': {
    ja: 'ニューギニア島',
    en: 'New Guinea',
    fr: 'Nouvelle-Guinée',
  },
  'ヒマラヤ山脈・チベット高原': {
    ja: 'ヒマラヤ山脈',
    en: 'Himalayas',
    fr: 'Himalaya',
  },
  'バイカル湖': {
    ja: 'バイカル湖',
    en: 'Lake Baikal',
    fr: 'Lac Baïkal',
  },
  'ゴビ砂漠': {
    ja: 'ゴビ砂漠',
    en: 'Gobi Desert',
    fr: 'Désert de Gobi',
  },
  'タイミル半島・シベリア北岸': {
    ja: 'タイミル半島',
    en: 'Taymyr Peninsula',
    fr: 'Péninsule de Taïmyr',
  },
  'インド半島・ベンガル湾': {
    ja: 'ベンガル湾',
    en: 'Bay of Bengal',
    fr: 'Golfe du Bengale',
  },
  'スリランカ島・アラビア海': {
    ja: 'スリランカ',
    en: 'Sri Lanka',
    fr: 'Sri Lanka',
  },
  'アラビア半島・紅海': {
    ja: 'アラビア半島',
    en: 'Arabian Peninsula',
    fr: 'Péninsule Arabique',
  },
  'ペルシャ湾・ホルムズ海峡': {
    ja: 'ペルシャ湾',
    en: 'Persian Gulf',
    fr: 'Golfe Persique',
  },
  'カスピ海': {
    ja: 'カスピ海',
    en: 'Caspian Sea',
    fr: 'Mer Caspienne',
  },
  '黒海・アナトリア半島': {
    ja: '黒海',
    en: 'Black Sea',
    fr: 'Mer Noire',
  },
  'アデン湾・ソコトラ島': {
    ja: 'アデン湾',
    en: 'Gulf of Aden',
    fr: "Golfe d'Aden",
  },
  'タクラマカン砂漠・パミール高原': {
    ja: 'タクラマカン砂漠',
    en: 'Taklamakan Desert',
    fr: 'Désert du Taklamakan',
  },
  'グレートバリアリーフ': {
    ja: 'グレート・バリア・リーフ',
    en: 'Great Barrier Reef',
    fr: 'Grande Barrière de corail',
  },
  'オーストラリア大陸・ウルル': {
    ja: 'オーストラリア大陸',
    en: 'Australia (continent)',
    fr: 'Australie',
  },
  'タスマニア島・バス海峡': {
    ja: 'タスマニア島',
    en: 'Tasmania',
    fr: 'Tasmanie',
  },
  'ニュージーランド・ケルマデック海溝': {
    ja: 'ニュージーランド',
    en: 'New Zealand',
    fr: 'Nouvelle-Zélande',
  },
  'トンガ海溝': {
    ja: 'トンガ海溝',
    en: 'Tonga Trench',
    fr: 'Fosse des Tonga',
  },
  'ハワイ諸島・天皇海山列': {
    ja: 'ハワイ-天皇海山列',
    en: 'Hawaiian–Emperor seamount chain',
    fr: "Chaîne sous-marine Hawaï-Empereur",
  },
  '東太平洋海膨': {
    ja: '東太平洋海膨',
    en: 'East Pacific Rise',
    fr: 'Dorsale est-pacifique',
  },
  'ガラパゴス諸島': {
    ja: 'ガラパゴス諸島',
    en: 'Galápagos Islands',
    fr: 'Îles Galápagos',
  },
  'アリューシャン海溝': {
    ja: 'アリューシャン海溝',
    en: 'Aleutian Trench',
    fr: 'Fosse des Aléoutiennes',
  },
  'ベーリング海峡・チュクチ半島': {
    ja: 'ベーリング海峡',
    en: 'Bering Strait',
    fr: 'Détroit de Béring',
  },
  'アラスカ湾・アラスカ半島': {
    ja: 'アラスカ湾',
    en: 'Gulf of Alaska',
    fr: "Golfe d'Alaska",
  },
  'ハドソン湾': {
    ja: 'ハドソン湾',
    en: 'Hudson Bay',
    fr: "Baie d'Hudson",
  },
  'カナダ北極諸島・バフィン島': {
    ja: 'カナダ北極諸島',
    en: 'Canadian Arctic Archipelago',
    fr: 'Archipel arctique canadien',
  },
  'グリーンランド氷床': {
    ja: 'グリーンランド氷床',
    en: 'Greenland ice sheet',
    fr: 'Inlandsis du Groenland',
  },
  '北米五大湖': {
    ja: '五大湖',
    en: 'Great Lakes',
    fr: 'Grands Lacs (Amérique du Nord)',
  },
  'ロッキー山脈': {
    ja: 'ロッキー山脈',
    en: 'Rocky Mountains',
    fr: 'Montagnes Rocheuses',
  },
  'バハ・カリフォルニア半島': {
    ja: 'バハ・カリフォルニア半島',
    en: 'Baja California Peninsula',
    fr: 'Péninsule de Basse-Californie',
  },
  'フロリダ半島': {
    ja: 'フロリダ半島',
    en: 'Florida',
    fr: 'Floride',
  },
  'ユカタン半島・メキシコ湾': {
    ja: 'ユカタン半島',
    en: 'Yucatán Peninsula',
    fr: 'Péninsule du Yucatán',
  },
  'カリブ海・大アンティル諸島': {
    ja: 'カリブ海',
    en: 'Caribbean Sea',
    fr: 'Mer des Caraïbes',
  },
  'パナマ地峡': {
    ja: 'パナマ地峡',
    en: 'Isthmus of Panama',
    fr: 'Isthme de Panama',
  },
  'プエルトリコ海溝': {
    ja: 'プエルトリコ海溝',
    en: 'Puerto Rico Trench',
    fr: 'Fosse de Porto Rico',
  },
  'アマゾン川河口': {
    ja: 'アマゾン川',
    en: 'Amazon River',
    fr: 'Amazone (fleuve)',
  },
  'ブラジル高原・南米東端': {
    ja: 'ブラジル高原',
    en: 'Brazilian Highlands',
    fr: 'Plateau brésilien',
  },
  'アンデス山脈・ペルー・チリ海溝': {
    ja: 'アンデス山脈',
    en: 'Andes',
    fr: 'Cordillère des Andes',
  },
  'パタゴニア・南米南端': {
    ja: 'パタゴニア',
    en: 'Patagonia',
    fr: 'Patagonie',
  },
  'ホーン岬・ドレーク海峡': {
    ja: 'ドレーク海峡',
    en: 'Drake Passage',
    fr: 'Passage de Drake',
  },
  'アイスランド・大西洋中央海嶺': {
    ja: 'アイスランド',
    en: 'Iceland',
    fr: 'Islande',
  },
  '大西洋中央海嶺（北部）': {
    ja: '大西洋中央海嶺',
    en: 'Mid-Atlantic Ridge',
    fr: 'Dorsale médio-atlantique',
  },
  '大西洋中央海嶺（南部）': {
    ja: '大西洋中央海嶺',
    en: 'Mid-Atlantic Ridge',
    fr: 'Dorsale médio-atlantique',
  },
  'ブリテン諸島・北海': {
    ja: 'ブリテン諸島',
    en: 'British Isles',
    fr: 'Îles Britanniques',
  },
  'スカンジナビア半島・バルト海': {
    ja: 'スカンディナヴィア半島',
    en: 'Scandinavian Peninsula',
    fr: 'Péninsule Scandinave',
  },
  'イベリア半島・ジブラルタル海峡': {
    ja: 'イベリア半島',
    en: 'Iberian Peninsula',
    fr: 'Péninsule Ibérique',
  },
  'イタリア半島・アドリア海': {
    ja: 'イタリア半島',
    en: 'Italian Peninsula',
    fr: 'Péninsule italienne',
  },
  'アルプス山脈・地中海': {
    ja: 'アルプス山脈',
    en: 'Alps',
    fr: 'Alpes',
  },
  'ギリシャ・エーゲ海': {
    ja: 'エーゲ海',
    en: 'Aegean Sea',
    fr: 'Mer Égée',
  },
  'サハラ砂漠': {
    ja: 'サハラ砂漠',
    en: 'Sahara',
    fr: 'Sahara',
  },
  'ナイル川デルタ・スエズ地峡': {
    ja: 'ナイル川デルタ',
    en: 'Nile Delta',
    fr: 'Delta du Nil',
  },
  'ギニア湾': {
    ja: 'ギニア湾',
    en: 'Gulf of Guinea',
    fr: 'Golfe de Guinée',
  },
  'ソマリア半島（アフリカの角）': {
    ja: 'アフリカの角',
    en: 'Horn of Africa',
    fr: "Corne de l'Afrique",
  },
  '東アフリカ大地溝帯・ヴィクトリア湖': {
    ja: '東アフリカ大地溝帯',
    en: 'East African Rift',
    fr: 'Vallée du Grand Rift',
  },
  '喜望峰・アガラス岬': {
    ja: '喜望峰',
    en: 'Cape of Good Hope',
    fr: 'Cap de Bonne-Espérance',
  },
  'マダガスカル島・モザンビーク海峡': {
    ja: 'マダガスカル',
    en: 'Madagascar',
    fr: 'Madagascar',
  },
  '中央インド洋海嶺': {
    ja: '中央インド洋海嶺',
    en: 'Central Indian Ridge',
    fr: 'Dorsale centrale indienne',
  },
  '南極半島': {
    ja: '南極半島',
    en: 'Antarctic Peninsula',
    fr: 'Péninsule Antarctique',
  },
  'ロス棚氷・エレバス山': {
    ja: 'ロス棚氷',
    en: 'Ross Ice Shelf',
    fr: 'Barrière de Ross',
  },
  '北極海・ロモノソフ海嶺': {
    ja: 'ロモノソフ海嶺',
    en: 'Lomonosov Ridge',
    fr: 'Dorsale de Lomonossov',
  },

  // ================= MOON_LANDMARKS (32) =================
  '静かの海': {
    ja: '静かの海',
    en: 'Mare Tranquillitatis',
    fr: 'Mer de la Tranquillité',
  },
  '嵐の大洋': {
    ja: '嵐の大洋',
    en: 'Oceanus Procellarum',
    fr: 'Océan des Tempêtes',
  },
  'ティコ・クレーター': {
    ja: 'ティコ (クレーター)',
    en: 'Tycho (lunar crater)',
    fr: 'Tycho (cratère)',
  },
  'コペルニクス・クレーター': {
    ja: 'コペルニクス (クレーター)',
    en: 'Copernicus (lunar crater)',
    fr: 'Copernic (cratère)',
  },
  '雨の海・アペニン山脈': {
    ja: '雨の海',
    en: 'Mare Imbrium',
    fr: 'Mer des Pluies',
  },
  '晴れの海': {
    ja: '晴れの海',
    en: 'Mare Serenitatis',
    fr: 'Mer de la Sérénité',
  },
  '危機の海': {
    ja: '危機の海',
    en: 'Mare Crisium',
    fr: 'Mer des Crises',
  },
  'オリエンタレ盆地': {
    ja: '東の海',
    en: 'Mare Orientale',
    fr: 'Mer Orientale',
  },
  '南極エイトケン盆地': {
    ja: '南極エイトケン盆地',
    en: 'South Pole–Aitken basin',
    fr: 'Bassin Pôle Sud-Aitken',
  },
  'モスクワの海': {
    ja: 'モスクワの海',
    en: 'Mare Moscoviense',
    fr: 'Mer de Moscou',
  },
  'ケプラー・クレーター': {
    ja: 'ケプラー (クレーター)',
    en: 'Kepler (lunar crater)',
    fr: 'Kepler (cratère lunaire)',
  },
  'クラヴィウス・クレーター': {
    ja: 'クラヴィウス (クレーター)',
    en: 'Clavius (crater)',
    fr: 'Clavius (cratère)',
  },
  '豊かの海': {
    ja: '豊かの海',
    en: 'Mare Fecunditatis',
    fr: 'Mer de la Fécondité',
  },
  '神酒の海': {
    ja: '神酒の海',
    en: 'Mare Nectaris',
    fr: 'Mer du Nectar',
  },
  '雲の海': {
    ja: '雲の海',
    en: 'Mare Nubium',
    fr: 'Mer des Nuées',
  },
  '湿りの海': {
    ja: '湿りの海',
    en: 'Mare Humorum',
    fr: 'Mer des Humeurs',
  },
  '氷の海': {
    ja: '氷の海',
    en: 'Mare Frigoris',
    fr: 'Mer du Froid',
  },
  '虹の入江': {
    ja: '虹の入江',
    en: 'Sinus Iridum',
    fr: 'Sinus Iridum',
  },
  'プラトー・クレーター': {
    ja: 'プラトー (クレーター)',
    en: 'Plato (crater)',
    fr: 'Platon (cratère)',
  },
  'アリスタルコス・クレーター': {
    ja: 'アリスタルコス (クレーター)',
    en: 'Aristarchus (crater)',
    fr: 'Aristarque (cratère)',
  },
  'グリマルディ・クレーター': {
    ja: 'グリマルディ (クレーター)',
    en: 'Grimaldi (crater)',
    fr: 'Grimaldi (cratère)',
  },
  'ジオルダーノ・ブルーノ': {
    ja: 'ジョルダーノ・ブルーノ (クレーター)',
    en: 'Giordano Bruno (crater)',
    fr: 'Giordano Bruno (cratère)',
  },
  'ツィオルコフスキー': {
    ja: 'ツィオルコフスキー (クレーター)',
    en: 'Tsiolkovskiy (crater)',
    fr: 'Tsiolkovski (cratère)',
  },
  'アポロ盆地': {
    en: 'Apollo (crater)',
    fr: 'Apollo (cratère)',
  },
  'ヘルツシュプルング盆地': {
    en: 'Hertzsprung (crater)',
    fr: 'Hertzsprung (cratère)',
  },
  'コロリョフ・クレーター': {
    en: 'Korolev (lunar crater)',
    fr: 'Korolev (cratère lunaire)',
  },
  'メンデレーエフ・クレーター': {
    en: 'Mendeleev (crater)',
    fr: 'Mendeleïev (cratère)',
  },
  'テオフィルス・クレーター': {
    ja: 'テオフィルス (クレーター)',
    en: 'Theophilus (crater)',
    fr: 'Théophile (cratère)',
  },
  'アルキメデス・クレーター': {
    ja: 'アルキメデス (クレーター)',
    en: 'Archimedes (crater)',
    fr: 'Archimède (cratère)',
  },
  'ポシドニウス・クレーター': {
    ja: 'ポシドニウス (クレーター)',
    en: 'Posidonius (crater)',
    fr: 'Posidonius (cratère)',
  },
  'ペタヴィウス・クレーター': {
    ja: 'ペタヴィウス (クレーター)',
    en: 'Petavius (crater)',
    fr: 'Petavius (cratère)',
  },
  'シュレーディンガー盆地': {
    en: 'Schrödinger (crater)',
    fr: 'Schrödinger (cratère)',
  },

  // ================= MARS_LANDMARKS (32) =================
  'オリンポス山': {
    ja: 'オリンポス山 (火星)',
    en: 'Olympus Mons',
    fr: 'Olympus Mons',
  },
  'マリネリス峡谷': {
    ja: 'マリネリス峡谷',
    en: 'Valles Marineris',
    fr: 'Valles Marineris',
  },
  'タルシス三山': {
    ja: 'タルシス三山',
    en: 'Tharsis Montes',
    fr: 'Tharsis Montes',
  },
  'アルバ・モンス': {
    ja: 'アルバ・モンス',
    en: 'Alba Mons',
    fr: 'Alba Mons',
  },
  'ヘラス盆地': {
    ja: 'ヘラス平原',
    en: 'Hellas Planitia',
    fr: 'Hellas Planitia',
  },
  'シルチス大台地': {
    ja: '大シルチス',
    en: 'Syrtis Major Planum',
    fr: 'Syrtis Major Planum',
  },
  'エリシウム山': {
    ja: 'エリシウム山',
    en: 'Elysium Mons',
    fr: 'Elysium Mons',
  },
  'ゲール・クレーター': {
    ja: 'ゲール (クレーター)',
    en: 'Gale (crater)',
    fr: 'Gale (cratère)',
  },
  'ジェゼロ・クレーター': {
    ja: 'ジェゼロ (クレーター)',
    en: 'Jezero (crater)',
    fr: 'Jezero (cratère)',
  },
  '北極冠（プラヌム・ボレウム）': {
    ja: '火星の極冠',
    en: 'Planum Boreum',
    fr: 'Planum Boreum',
  },
  '南極冠（プラヌム・アウストラレ）': {
    ja: '火星の極冠',
    en: 'Planum Australe',
    fr: 'Planum Australe',
  },
  'アルギュレ盆地': {
    ja: 'アルギュレ平原',
    en: 'Argyre Planitia',
    fr: 'Argyre Planitia',
  },
  'ユートピア平原': {
    ja: 'ユートピア平原',
    en: 'Utopia Planitia',
    fr: 'Utopia Planitia',
  },
  'アキダリア平原': {
    ja: 'アキダリア平原',
    en: 'Acidalia Planitia',
    fr: 'Acidalia Planitia',
  },
  'クリュセ平原': {
    ja: 'クリュセ平原',
    en: 'Chryse Planitia',
    fr: 'Chryse Planitia',
  },
  'イシディス平原': {
    ja: 'イシディス平原',
    en: 'Isidis Planitia',
    fr: 'Isidis Planitia',
  },
  'アマゾニス平原': {
    ja: 'アマゾニス平原',
    en: 'Amazonis Planitia',
    fr: 'Amazonis Planitia',
  },
  'アラビア大陸': {
    ja: 'アラビア大陸 (火星)',
    en: 'Arabia Terra',
    fr: 'Arabia Terra',
  },
  'ノクティス・ラビリントゥス': {
    ja: 'ノクティス迷宮',
    en: 'Noctis Labyrinthus',
    fr: 'Noctis Labyrinthus',
  },
  'ソリス・プランム': {
    en: 'Solis Planum',
    fr: 'Solis Planum',
  },
  'マルガリティフェル大陸': {
    en: 'Margaritifer Terra',
    fr: 'Margaritifer Terra',
  },
  'サバ大陸': {
    en: 'Terra Sabaea',
    fr: 'Terra Sabaea',
  },
  'キンメリア大陸': {
    en: 'Terra Cimmeria',
    fr: 'Terra Cimmeria',
  },
  'シレヌム大陸': {
    en: 'Terra Sirenum',
    fr: 'Terra Sirenum',
  },
  'カセイ渓谷': {
    ja: 'カセイ谷',
    en: 'Kasei Valles',
    fr: 'Kasei Valles',
  },
  'テンペ大陸': {
    en: 'Tempe Terra',
    fr: 'Tempe Terra',
  },
  'メドゥサエ・フォッサエ': {
    en: 'Medusae Fossae Formation',
    fr: 'Medusae Fossae',
  },
  'アルカディア平原': {
    ja: 'アルカディア平原',
    en: 'Arcadia Planitia',
    fr: 'Arcadia Planitia',
  },
  'ヴァスティタス・ボレアリス': {
    ja: 'ヴァスティタス・ボレアリス',
    en: 'Vastitas Borealis',
    fr: 'Vastitas Borealis',
  },
  'スキャパレリ・クレーター': {
    ja: 'スキアパレッリ (火星のクレーター)',
    en: 'Schiaparelli (Martian crater)',
    fr: 'Schiaparelli (cratère martien)',
  },
  'ホイヘンス・クレーター': {
    en: 'Huygens (crater)',
    fr: 'Huygens (cratère)',
  },
  'マレ・アウストラレ': {
    en: 'Mare Australe (Mars)',
    fr: 'Mare Australe',
  },

  // ================= CELESTIAL_LANDMARKS (32) =================
  'オリオン座・オリオン大星雲': {
    ja: 'オリオン座',
    en: 'Orion (constellation)',
    fr: 'Orion (constellation)',
  },
  'おおいぬ座・シリウス': {
    ja: 'おおいぬ座',
    en: 'Canis Major',
    fr: 'Grand Chien',
  },
  'おうし座・プレアデス星団': {
    ja: 'おうし座',
    en: 'Taurus (constellation)',
    fr: 'Taureau (constellation)',
  },
  'カシオペヤ座': {
    ja: 'カシオペヤ座',
    en: 'Cassiopeia (constellation)',
    fr: 'Cassiopée (constellation)',
  },
  'ペルセウス座': {
    ja: 'ペルセウス座',
    en: 'Perseus (constellation)',
    fr: 'Persée (constellation)',
  },
  'ぎょしゃ座・カペラ': {
    ja: 'ぎょしゃ座',
    en: 'Auriga (constellation)',
    fr: 'Cocher (constellation)',
  },
  'ふたご座': {
    ja: 'ふたご座',
    en: 'Gemini (constellation)',
    fr: 'Gémeaux (constellation)',
  },
  '北極星・こぐま座': {
    ja: 'こぐま座',
    en: 'Ursa Minor',
    fr: 'Petite Ourse',
  },
  '北斗七星・おおぐま座': {
    ja: 'おおぐま座',
    en: 'Ursa Major',
    fr: 'Grande Ourse',
  },
  'しし座・レグルス': {
    ja: 'しし座',
    en: 'Leo (constellation)',
    fr: 'Lion (constellation)',
  },
  'おとめ座・スピカ': {
    ja: 'おとめ座',
    en: 'Virgo (constellation)',
    fr: 'Vierge (constellation)',
  },
  'うしかい座・アークトゥルス': {
    ja: 'うしかい座',
    en: 'Boötes',
    fr: 'Bouvier (constellation)',
  },
  'はくちょう座・夏の大三角': {
    ja: 'はくちょう座',
    en: 'Cygnus (constellation)',
    fr: 'Cygne (constellation)',
  },
  'こと座・ベガ': {
    ja: 'こと座',
    en: 'Lyra',
    fr: 'Lyre (constellation)',
  },
  'わし座・アルタイル': {
    ja: 'わし座',
    en: 'Aquila (constellation)',
    fr: 'Aigle (constellation)',
  },
  'さそり座・アンタレス': {
    ja: 'さそり座',
    en: 'Scorpius',
    fr: 'Scorpion (constellation)',
  },
  'いて座・銀河中心方向': {
    ja: 'いて座',
    en: 'Sagittarius (constellation)',
    fr: 'Sagittaire (constellation)',
  },
  '南十字星（みなみじゅうじ座）': {
    ja: 'みなみじゅうじ座',
    en: 'Crux',
    fr: 'Croix du Sud',
  },
  'ケンタウルス座': {
    ja: 'ケンタウルス座',
    en: 'Centaurus',
    fr: 'Centaure (constellation)',
  },
  'りゅうこつ座・カノープス': {
    ja: 'りゅうこつ座',
    en: 'Carina (constellation)',
    fr: 'Carène (constellation)',
  },
  'ペガスス座（秋の四辺形）': {
    ja: 'ペガスス座',
    en: 'Pegasus (constellation)',
    fr: 'Pégase (constellation)',
  },
  'アンドロメダ座・アンドロメダ銀河': {
    ja: 'アンドロメダ銀河',
    en: 'Andromeda Galaxy',
    fr: "Galaxie d'Andromède",
  },
  'りゅう座': {
    ja: 'りゅう座',
    en: 'Draco (constellation)',
    fr: 'Dragon (constellation)',
  },
  'ヘルクレス座': {
    ja: 'ヘルクレス座',
    en: 'Hercules (constellation)',
    fr: 'Hercule (constellation)',
  },
  'へびつかい座': {
    ja: 'へびつかい座',
    en: 'Ophiuchus',
    fr: 'Ophiuchus',
  },
  'うみへび座': {
    ja: 'うみへび座',
    en: 'Hydra (constellation)',
    fr: 'Hydre (constellation)',
  },
  'エリダヌス座': {
    ja: 'エリダヌス座',
    en: 'Eridanus (constellation)',
    fr: 'Éridan (constellation)',
  },
  'くじら座': {
    ja: 'くじら座',
    en: 'Cetus',
    fr: 'Baleine (constellation)',
  },
  'みずがめ座': {
    ja: 'みずがめ座',
    en: 'Aquarius (constellation)',
    fr: 'Verseau (constellation)',
  },
  'やぎ座': {
    ja: 'やぎ座',
    en: 'Capricornus',
    fr: 'Capricorne (constellation)',
  },
  'かんむり座': {
    ja: 'かんむり座',
    en: 'Corona Borealis',
    fr: 'Couronne boréale',
  },
  'みなみのさんかく座・大マゼラン雲': {
    ja: '大マゼラン雲',
    en: 'Large Magellanic Cloud',
    fr: 'Grand Nuage de Magellan',
  },

  // ================= CELESTIAL_STARFIELD_LANDMARKS (28) =================
  'オリオンの三ツ星と赤・青の1等星': {
    ja: 'オリオン座',
    en: "Orion's Belt",
    fr: "Ceinture d'Orion",
  },
  'シリウスを探す（三ツ星を南東へ延長）': {
    ja: 'シリウス',
    en: 'Sirius',
    fr: 'Sirius',
  },
  'アルデバランを探す（三ツ星を北西へ延長）': {
    ja: 'アルデバラン',
    en: 'Aldebaran',
    fr: 'Aldébaran',
  },
  'プレアデス星団（すばる）': {
    ja: 'プレアデス星団',
    en: 'Pleiades',
    fr: 'Pléiades (astronomie)',
  },
  '冬の大三角（ベテルギウス・シリウス・プロキオン）': {
    ja: '冬の大三角',
    en: 'Winter Triangle',
    fr: "Triangle d'hiver",
  },
  'カペラと五角形の星列（オリオンの真北）': {
    ja: 'カペラ (恒星)',
    en: 'Capella',
    fr: 'Capella (étoile)',
  },
  'カストルとポルックス（双子の一対）': {
    ja: 'ふたご座',
    en: 'Gemini (constellation)',
    fr: 'Gémeaux (constellation)',
  },
  '北斗七星から北極星を探す': {
    ja: '北斗七星',
    en: 'Big Dipper',
    fr: 'Grande Casserole',
  },
  '北極星（ポラリス）の見つけ方': {
    ja: 'ポラリス (恒星)',
    en: 'Polaris',
    fr: 'Alpha Ursae Minoris',
  },
  'カシオペヤのW字から北極星を探す': {
    ja: 'カシオペヤ座',
    en: 'Cassiopeia (constellation)',
    fr: 'Cassiopée (constellation)',
  },
  '春の大曲線（北斗七星の柄を延ばす）': {
    ja: '春の大曲線',
  },
  'アークトゥルス（春の北天の橙色0等星）': {
    ja: 'アークトゥルス',
    en: 'Arcturus',
    fr: 'Arcturus',
  },
  'スピカと春の大三角': {
    ja: 'スピカ',
    en: 'Spica',
    fr: 'Spica',
  },
  'レグルスと獅子の大鎌（北斗の底から南へ）': {
    ja: 'レグルス',
    en: 'Regulus',
    fr: 'Régulus',
  },
  '夏の大三角・ベガ（天の川西岸の0等星）': {
    ja: 'ベガ',
    en: 'Vega',
    fr: 'Véga',
  },
  '夏の大三角・デネブと北十字': {
    ja: 'デネブ',
    en: 'Deneb',
    fr: 'Deneb',
  },
  '夏の大三角・アルタイル（両脇の伴星）': {
    ja: 'アルタイル',
    en: 'Altair',
    fr: 'Altaïr',
  },
  'アンタレスとさそりのS字星列': {
    ja: 'アンタレス',
    en: 'Antares',
    fr: 'Antarès',
  },
  '銀河中心域と南斗六星': {
    ja: '銀河中心',
    en: 'Galactic Center',
    fr: 'Centre galactique',
  },
  'かんむり座のU字（ベガとアークトゥルスの間）': {
    ja: 'かんむり座',
    en: 'Corona Borealis',
    fr: 'Couronne boréale',
  },
  'へびつかい座の大きな五角形': {
    ja: 'へびつかい座',
    en: 'Ophiuchus',
    fr: 'Ophiuchus',
  },
  'ペガススの大四辺形（秋の四辺形）': {
    ja: 'ペガススの大四辺形',
    en: 'Pegasus (constellation)',
    fr: 'Carré de Pégase',
  },
  'フォーマルハウト（秋の南天のひとつ星）': {
    ja: 'フォーマルハウト',
    en: 'Fomalhaut',
    fr: 'Fomalhaut',
  },
  'アンドロメダ銀河を探す（カシオペヤの矢印）': {
    ja: 'アンドロメダ銀河',
    en: 'Andromeda Galaxy',
    fr: "Galaxie d'Andromède",
  },
  'みなみじゅうじ座（南十字と天の南極）': {
    ja: 'みなみじゅうじ座',
    en: 'Crux',
    fr: 'Croix du Sud',
  },
  'ケンタウルス座α・β（南十字の指極星）': {
    ja: 'ケンタウルス座アルファ星',
    en: 'Alpha Centauri',
    fr: 'Alpha Centauri',
  },
  'カノープス（シリウスの真南の灯台）': {
    ja: 'カノープス',
    en: 'Canopus',
    fr: 'Canopus (étoile)',
  },
  'アケルナルと大マゼラン雲': {
    ja: 'アケルナル',
    en: 'Achernar',
    fr: 'Achernar',
  },

  // ================= MOON_TERRAFORMED_LANDMARKS (26) =================
  '嵐の大洋（西の青い大海洋）': {
    ja: '嵐の大洋',
    en: 'Oceanus Procellarum',
    fr: 'Océan des Tempêtes',
  },
  '雨の海と緑のアペニン山脈': {
    ja: '雨の海',
    en: 'Mare Imbrium',
    fr: 'Mer des Pluies',
  },
  '晴れの海（正円の青い内海）': {
    ja: '晴れの海',
    en: 'Mare Serenitatis',
    fr: 'Mer de la Sérénité',
  },
  '静かの海（東の青い多島海）': {
    ja: '静かの海',
    en: 'Mare Tranquillitatis',
    fr: 'Mer de la Tranquillité',
  },
  '危機の海（孤立した丸い青い湖）': {
    ja: '危機の海',
    en: 'Mare Crisium',
    fr: 'Mer des Crises',
  },
  'コペルニクス環状島': {
    ja: 'コペルニクス (クレーター)',
    en: 'Copernicus (lunar crater)',
    fr: 'Copernic (cratère)',
  },
  'ティコ雪嶺クレーター': {
    ja: 'ティコ (クレーター)',
    en: 'Tycho (lunar crater)',
    fr: 'Tycho (cratère)',
  },
  '豊かの海（東の入り組んだ内海）': {
    ja: '豊かの海',
    en: 'Mare Fecunditatis',
    fr: 'Mer de la Fécondité',
  },
  '神酒の海（南東の丸い入海）': {
    ja: '神酒の海',
    en: 'Mare Nectaris',
    fr: 'Mer du Nectar',
  },
  '雲の海（南西の青い海域）': {
    ja: '雲の海',
    en: 'Mare Nubium',
    fr: 'Mer des Nuées',
  },
  '湿りの海（南西の円形湾）': {
    ja: '湿りの海',
    en: 'Mare Humorum',
    fr: 'Mer des Humeurs',
  },
  '氷の海（北岸の細長い海峡帯）': {
    ja: '氷の海',
    en: 'Mare Frigoris',
    fr: 'Mer du Froid',
  },
  '虹の入江（北西の半円湾）': {
    ja: '虹の入江',
    en: 'Sinus Iridum',
    fr: 'Sinus Iridum',
  },
  'プラトー火口湖': {
    ja: 'プラトー (クレーター)',
    en: 'Plato (crater)',
    fr: 'Platon (cratère)',
  },
  'アリスタルコス白嶺': {
    ja: 'アリスタルコス (クレーター)',
    en: 'Aristarchus (crater)',
    fr: 'Aristarque (cratère)',
  },
  'グリマルディ湖': {
    ja: 'グリマルディ (クレーター)',
    en: 'Grimaldi (crater)',
    fr: 'Grimaldi (cratère)',
  },
  'クラヴィウス緑の盆地': {
    ja: 'クラヴィウス (クレーター)',
    en: 'Clavius (crater)',
    fr: 'Clavius (cratère)',
  },
  'オリエンタレ環状海盆': {
    ja: '東の海',
    en: 'Mare Orientale',
    fr: 'Mer Orientale',
  },
  '南極エイトケン緑の湖水盆地': {
    ja: '南極エイトケン盆地',
    en: 'South Pole–Aitken basin',
    fr: 'Bassin Pôle Sud-Aitken',
  },
  'モスクワの海（裏側の青い円形湖）': {
    ja: 'モスクワの海',
    en: 'Mare Moscoviense',
    fr: 'Mer de Moscou',
  },
  'ジオルダーノ・ブルーノ白条山': {
    ja: 'ジョルダーノ・ブルーノ (クレーター)',
    en: 'Giordano Bruno (crater)',
    fr: 'Giordano Bruno (cratère)',
  },
  'ツィオルコフスキー中央島湖': {
    ja: 'ツィオルコフスキー (クレーター)',
    en: 'Tsiolkovskiy (crater)',
    fr: 'Tsiolkovski (cratère)',
  },
  'アポロ湖盆': {
    en: 'Apollo (crater)',
    fr: 'Apollo (cratère)',
  },
  'ペタヴィウス渓谷クレーター': {
    ja: 'ペタヴィウス (クレーター)',
    en: 'Petavius (crater)',
    fr: 'Petavius (cratère)',
  },
  '縁の海（高地に留まる「縁の海」）': {
    ja: '縁の海',
    en: 'Mare Marginis',
    fr: 'Mer Marginale',
  },

  // ================= MARS_TERRAFORMED_LANDMARKS (34) =================
  'オリンポス山（冠雪の巨大火山島）': {
    ja: 'オリンポス山 (火星)',
    en: 'Olympus Mons',
    fr: 'Olympus Mons',
  },
  'マリネリス峡谷（深海フィヨルド海峡）': {
    ja: 'マリネリス峡谷',
    en: 'Valles Marineris',
    fr: 'Valles Marineris',
  },
  'タルシス三山（雪を戴く三連火山列）': {
    ja: 'タルシス三山',
    en: 'Tharsis Montes',
    fr: 'Tharsis Montes',
  },
  'アルバ・モンス（北へ張り出す緩傾斜半島）': {
    ja: 'アルバ・モンス',
    en: 'Alba Mons',
    fr: 'Alba Mons',
  },
  'ヘラス海（南半球最大の深海内海）': {
    ja: 'ヘラス平原',
    en: 'Hellas Planitia',
    fr: 'Hellas Planitia',
  },
  'シルチス大台地（暗色玄武岩の緑の岬）': {
    ja: '大シルチス',
    en: 'Syrtis Major Planum',
    fr: 'Syrtis Major Planum',
  },
  'エリシウム山（東洋の冠雪火山半島）': {
    ja: 'エリシウム山',
    en: 'Elysium Mons',
    fr: 'Elysium Mons',
  },
  'ゲール・クレーター（中央島を抱く沿岸湖）': {
    ja: 'ゲール (クレーター)',
    en: 'Gale (crater)',
    fr: 'Gale (cratère)',
  },
  'ジェゼロ・クレーター（イシディス西岸の入江）': {
    ja: 'ジェゼロ (クレーター)',
    en: 'Jezero (crater)',
    fr: 'Jezero (cratère)',
  },
  '北極冠（プラヌム・ボレウム氷海）': {
    ja: '火星の極冠',
    en: 'Planum Boreum',
    fr: 'Planum Boreum',
  },
  '南極冠（プラヌム・アウストラレ氷床）': {
    ja: '火星の極冠',
    en: 'Planum Australe',
    fr: 'Planum Australe',
  },
  'アルギュレ海（南西の円形内海）': {
    ja: 'アルギュレ平原',
    en: 'Argyre Planitia',
    fr: 'Argyre Planitia',
  },
  'ユートピア海盆（東ボレアリス深海）': {
    ja: 'ユートピア平原',
    en: 'Utopia Planitia',
    fr: 'Utopia Planitia',
  },
  'アキダリア海盆（北中央の広大な深海）': {
    ja: 'アキダリア平原',
    en: 'Acidalia Planitia',
    fr: 'Acidalia Planitia',
  },
  'クリュセ湾（流出谷が注ぐ浅海湾）': {
    ja: 'クリュセ平原',
    en: 'Chryse Planitia',
    fr: 'Chryse Planitia',
  },
  'イシディス湾（シルチス東の円形海湾）': {
    ja: 'イシディス平原',
    en: 'Isidis Planitia',
    fr: 'Isidis Planitia',
  },
  'アマゾニス浅海（オリンポス西の海域）': {
    ja: 'アマゾニス平原',
    en: 'Amazonis Planitia',
    fr: 'Amazonis Planitia',
  },
  'アラビア大陸（内陸乾燥帯を抱く大半島）': {
    ja: 'アラビア大陸 (火星)',
    en: 'Arabia Terra',
    fr: 'Arabia Terra',
  },
  'ノクティス・ラビリントゥス（峡谷源流の迷宮高地）': {
    ja: 'ノクティス迷宮',
    en: 'Noctis Labyrinthus',
    fr: 'Noctis Labyrinthus',
  },
  'ソリス・プランム（タルシス南の乾燥高台）': {
    en: 'Solis Planum',
    fr: 'Solis Planum',
  },
  'マルガリティフェル大陸（河川網が潤す緑の陸橋）': {
    en: 'Margaritifer Terra',
    fr: 'Margaritifer Terra',
  },
  'サバ大陸（赤道南の緑とサバンナの帯）': {
    en: 'Terra Sabaea',
    fr: 'Terra Sabaea',
  },
  'キンメリア大陸（海にならなかった「キンメリアの海」）': {
    en: 'Terra Cimmeria',
    fr: 'Terra Cimmeria',
  },
  'シレヌム大陸（海にならなかった「シレヌム海」）': {
    en: 'Terra Sirenum',
    fr: 'Terra Sirenum',
  },
  'エリュトゥラー海（海にならなかった「紅海」高地）': {
    en: 'Mare Erythraeum',
    fr: 'Mare Erythraeum',
  },
  'ティレニア海（海にならなかった高地台地）': {
    en: 'Mare Tyrrhenum',
    fr: 'Mare Tyrrhenum',
  },
  'カセイ渓谷（北東へ曲がる大河口峡谷）': {
    ja: 'カセイ谷',
    en: 'Kasei Valles',
    fr: 'Kasei Valles',
  },
  'テンペ大陸（アキダリア西の緑の半島）': {
    en: 'Tempe Terra',
    fr: 'Tempe Terra',
  },
  'メドゥサエ・フォッサエ（赤道西端の多島海）': {
    en: 'Medusae Fossae Formation',
    fr: 'Medusae Fossae',
  },
  'アルカディア海（西ボレアリス外洋）': {
    ja: 'アルカディア平原',
    en: 'Arcadia Planitia',
    fr: 'Arcadia Planitia',
  },
  'ヴァスティタス・ボレアリス（北半球のボレアリス大洋）': {
    ja: 'ヴァスティタス・ボレアリス',
    en: 'Vastitas Borealis',
    fr: 'Vastitas Borealis',
  },
  'スキャパレリ・クレーター（アラビア南縁の環状盆地）': {
    ja: 'スキアパレッリ (火星のクレーター)',
    en: 'Schiaparelli (Martian crater)',
    fr: 'Schiaparelli (cratère martien)',
  },
  'ホイヘンス・クレーター（ヘラス北西の高地環状地形）': {
    en: 'Huygens (crater)',
    fr: 'Huygens (cratère)',
  },
  'マレ・アウストラレ（海にならなかった「南の海」）': {
    en: 'Mare Australe (Mars)',
    fr: 'Mare Australe',
  },

  // ================= EARTH_THERMOHALINE_LANDMARKS (selected direct articles) =================
  'グリーンランド海（深層水の沈み込み域）': {
    ja: 'グリーンランド海',
    en: 'Greenland Sea',
    fr: 'Mer du Groenland',
  },
  'ラブラドル海（北大西洋の沈み込み域）': {
    ja: 'ラブラドル海',
    en: 'Labrador Sea',
    fr: 'Mer du Labrador',
  },
  'ウェッデル海（南極底層水の沈み込み域）': {
    ja: 'ウェッデル海',
    en: 'Weddell Sea',
    fr: 'Mer de Weddell',
  },
  'メキシコ湾流（ガルフストリーム）': {
    ja: 'メキシコ湾流',
    en: 'Gulf Stream',
    fr: 'Gulf Stream',
  },
  '北大西洋海流・ノルウェー海流': {
    ja: '北大西洋海流',
    en: 'North Atlantic Current',
    fr: 'Dérive nord-atlantique',
  },
  '喜望峰・アガラス海流': {
    ja: 'アガラス海流',
    en: 'Agulhas Current',
    fr: 'Courant des Aiguilles',
  },
  'インドネシア通過流（熱塩の要所）': {
    en: 'Indonesian Throughflow',
  },
  '黒潮・北西太平洋の暖流帯': {
    ja: '黒潮',
    en: 'Kuroshio Current',
    fr: 'Kuroshio',
  },
  '北大西洋深層水（西岸境界流）': {
    ja: '北大西洋深層水',
    en: 'North Atlantic Deep Water',
    fr: "Eau profonde nord-atlantique",
  },
  'ドレーク海峡（南極周回流の狭窄部）': {
    ja: 'ドレーク海峡',
    en: 'Drake Passage',
    fr: 'Passage de Drake',
  },
  '南極周回流（大西洋・アフリカ南沖）': {
    ja: '南極環流',
    en: 'Antarctic Circumpolar Current',
    fr: 'Courant circumpolaire antarctique',
  },
  '南極周回流（インド洋分岐点）': {
    ja: '南極環流',
    en: 'Antarctic Circumpolar Current',
    fr: 'Courant circumpolaire antarctique',
  },
  '南極周回流（オーストラリア・NZ南沖）': {
    ja: '南極環流',
    en: 'Antarctic Circumpolar Current',
    fr: 'Courant circumpolaire antarctique',
  },

  // ================= EARTH_ANTIQUE_LANDMARKS (26) =================
  'タヒチ（ポリネシア拡散・クック探検の拠点）': {
    ja: 'タヒチ',
    en: 'Tahiti',
    fr: 'Tahiti',
  },
  'ハワイ諸島（ポリネシア北端・クック第3回航海）': {
    ja: 'ハワイ諸島',
    en: 'Hawaiian Islands',
    fr: 'Archipel d’Hawaï',
  },
  'イースター島（ポリネシア・トライアングル東端）': {
    ja: 'イースター島',
    en: 'Easter Island',
    fr: 'Île de Pâques',
  },
  'アオテアロア・ニュージーランド（ポリネシア南西端）': {
    ja: 'アオテアロア',
    en: 'Aotearoa',
    fr: 'Aotearoa',
  },
  'アイスランド・グリーンランド（ヴァイキング北大西洋航路）': {
    ja: 'ノース人によるアメリカ大陸の植民地化',
    en: 'Norse colonization of North America',
    fr: 'Colonisation viking des Amériques',
  },
  'ヴィンランド・ニューファンドランド島（ヴァイキング到達点）': {
    ja: 'ヴィンランド',
    en: 'Vinland',
    fr: 'Vinland',
  },
  'カナダ北極諸島（北西航路）': {
    ja: '北西航路',
    en: 'Northwest Passage',
    fr: 'Passage du Nord-Ouest',
  },
  'チェリュスキン岬（北東航路・ヴェガ号）': {
    ja: '北東航路',
    en: 'Northeast Passage',
    fr: 'Passage du Nord-Est',
  },
  'ベーリング海峡（北極両航路とクック航路の合流点）': {
    ja: 'ベーリング海峡',
    en: 'Bering Strait',
    fr: 'Détroit de Béring',
  },
  '福建・南シナ海（鄭和の大航海・起点）': {
    ja: '鄭和',
    en: 'Zheng He',
    fr: 'Zheng He',
  },
  'マラッカ海峡・スリランカ沖（鄭和の宝船航路）': {
    ja: 'マラッカ海峡',
    en: 'Strait of Malacca',
    fr: 'Détroit de Malacca',
  },
  'カリカット・ホルムズ海峡（鄭和＆ガマ交差域）': {
    ja: 'ヴァスコ・ダ・ガマ',
    en: 'Vasco da Gama',
    fr: 'Vasco de Gama',
  },
  'マリンディ・モザンビーク海峡（東アフリカ航路）': {
    ja: 'マリンディ',
    en: 'Malindi',
    fr: 'Malindi',
  },
  'リスボン・セビリア（大西洋探検の出帆拠点）': {
    ja: '大航海時代',
    en: 'Age of Discovery',
    fr: 'Grandes découvertes',
  },
  'サン・サルバドル島（コロンブス大西洋横断）': {
    ja: 'サン・サルバドル島',
    en: 'San Salvador Island',
    fr: 'San Salvador (Bahamas)',
  },
  '喜望峰（大西洋・インド洋の航路結節点）': {
    ja: '喜望峰',
    en: 'Cape of Good Hope',
    fr: 'Cap de Bonne-Espérance',
  },
  'マゼラン海峡（世界初周航の突破口）': {
    ja: 'マゼラン海峡',
    en: 'Strait of Magellan',
    fr: 'Détroit de Magellan',
  },
  'セブ島・モルッカ諸島（マゼラン艦隊の太平洋横断終点）': {
    ja: 'フェルディナンド・マゼラン',
    en: 'Ferdinand Magellan',
    fr: 'Fernand de Magellan',
  },
  'ボタニー湾・トレス海峡（クックの豪州東岸探検）': {
    ja: 'ボタニー湾',
    en: 'Botany Bay',
    fr: 'Botany Bay',
  },
  'アラスカ湾・北東太平洋（クック第3回航海）': {
    ja: 'ジェームズ・クック',
    en: 'James Cook',
    fr: 'James Cook',
  },
  'ガラパゴス諸島（ビーグル号・ダーウィンの航海）': {
    ja: 'ビーグル号',
    en: 'Second voyage of HMS Beagle',
    fr: 'Second voyage du HMS Beagle',
  },
  'マリアナ海溝・チャレンジャー海淵（チャレンジャー号）': {
    ja: 'チャレンジャー海淵',
    en: 'Challenger Deep',
    fr: 'Challenger Deep',
  },
  '横浜・北太平洋横断（チャレンジャー号の調査航路）': {
    ja: 'チャレンジャー号探検航海',
    en: 'Challenger expedition',
    fr: 'Expédition du Challenger',
  },
  'ケルゲレン諸島・南氷洋（チャレンジャー号の南極圏調査）': {
    ja: 'ケルゲレン諸島',
    en: 'Kerguelen Islands',
    fr: 'Îles Kerguelen',
  },
  'クジラ湾・ロス海（アムンゼン南極探検航路）': {
    ja: 'アムンセンの南極点遠征',
    en: "Amundsen's South Pole expedition",
    fr: 'Expédition Amundsen',
  },
  'ウェッデル海・サウスジョージア島（シャクルトン生還航路）': {
    ja: '帝国南極横断探検隊',
    en: 'Imperial Trans-Antarctic Expedition',
    fr: 'Expédition Endurance',
  },

  // ================= EARTH_ICEAGE_LANDMARKS (selected direct articles) =================
  'ローレンタイド氷床（北米大陸）': {
    ja: 'ローレンタイド氷床',
    en: 'Laurentide Ice Sheet',
    fr: 'Inlandsis laurentidien',
  },
  'コルディレラ氷床（北米西岸）': {
    en: 'Cordilleran Ice Sheet',
    fr: 'Inlandsis de la Cordillère',
  },
  '氷河湖アガシー・ミズーラ予定域（北米氷床南縁）': {
    ja: 'アガシー湖',
    en: 'Lake Agassiz',
    fr: 'Lac Agassiz',
  },
  'ベーリンジア陸橋（シベリア〜アラスカ）': {
    ja: 'ベーリンジア',
    en: 'Beringia',
    fr: 'Béringie',
  },
  'フェノスカンジア氷床（北欧・バルト海）': {
    en: 'Fennoscandian Ice Sheet',
    fr: 'Inlandsis fennoscandien',
  },
  'ドッガーランド（北海陸橋・ブリテン諸島）': {
    ja: 'ドッガーランド',
    en: 'Doggerland',
    fr: 'Doggerland',
  },
  'スンダランド（東南アジア大陸棚）': {
    ja: 'スンダランド',
    en: 'Sundaland',
    fr: 'Sondaland',
  },
  'サフル大陸（オーストラリア〜ニューギニア）': {
    ja: 'サフル大陸',
    en: 'Sahul',
    fr: 'Sahul',
  },
  'ユーラシア・マンモスステップ': {
    en: 'Mammoth steppe',
    fr: 'Steppe à mammouths',
  },
  'グランドバンクスと北米大西洋陸棚': {
    ja: 'グランドバンク',
    en: 'Grand Banks of Newfoundland',
    fr: 'Grands Bancs de Terre-Neuve',
  },
  'パタゴニア氷床・フォークランド大陸棚': {
    en: 'Patagonian Ice Sheet',
    fr: 'Calotte glaciaire de Patagonie',
  },
  'グリーンランド氷床・北大西洋海氷帯': {
    ja: 'グリーンランド氷床',
    en: 'Greenland ice sheet',
    fr: 'Inlandsis du Groenland',
  },
  '拡大した南極氷床・南極海氷リング': {
    ja: '南極氷床',
    en: 'Antarctic ice sheet',
    fr: "Inlandsis de l'Antarctique",
  },

  // ================= EARTH_NIGHT_LANDMARKS (selected direct articles) =================
  '東京〜大阪の光の帯（太平洋ベルト）': {
    ja: '太平洋ベルト',
    en: 'Taiheiyō Belt',
    fr: 'Mégalopole japonaise',
  },
  '朝鮮半島の明暗境界（38度線）': {
    ja: '38度線',
    en: '38th parallel north',
    fr: '38e parallèle nord',
  },
  'シベリア鉄道沿いの光の点列': {
    ja: 'シベリア鉄道',
    en: 'Trans-Siberian Railway',
    fr: 'Transsibérien',
  },
  'アメリカ東海岸メガロポリス': {
    ja: 'メガロポリス',
    en: 'Northeast megalopolis',
    fr: 'BosWash',
  },
  '北米五大湖の黒いシルエット': {
    ja: '五大湖',
    en: 'Great Lakes',
    fr: 'Grands Lacs (Amérique du Nord)',
  },

  // ================= EARTH_ICEFREE_LANDMARKS (selected direct articles) =================
  'オーストラリア中央内海（エア湖盆地）': {
    ja: 'エア湖',
    en: 'Lake Eyre',
    fr: 'Lac Eyre',
  },

  // ================= EARTH_GEOID_LANDMARKS (selected direct articles) =================
  'インド洋ジオイド低異常（IOGL）': {
    en: 'Indian Ocean Geoid Low',
  },
  'ハドソン湾・氷河後隆起低異常': {
    ja: '氷河性アイソスタシー',
    en: 'Post-glacial rebound',
    fr: 'Rebond post-glaciaire',
  },
  'ケルゲレン海台高重力帯': {
    ja: 'ケルゲレン海台',
    en: 'Kerguelen Plateau',
    fr: 'Plateau de Kerguelen',
  },
  'スマトラ・ジャワ海溝ジオイド急変帯': {
    ja: 'ジャワ海溝',
    en: 'Sunda Trench',
    fr: 'Fosse de Java',
  },
  'アリューシャン弧高重力帯': {
    ja: 'アリューシャン海溝',
    en: 'Aleutian Trench',
    fr: 'Fosse des Aléoutiennes',
  },
  '赤道膨らみと極扁平（回転楕円体）': {
    ja: '赤道傾斜',
    en: 'Equatorial bulge',
    fr: 'Renflement équatorial',
  },
  'チンボラソ山（地球中心からの最遠点）': {
    ja: 'チンボラソ',
    en: 'Chimborazo',
    fr: 'Chimborazo',
  },
  'ヒマラヤ山脈・エベレスト（海抜最高峰）': {
    ja: 'エベレスト',
    en: 'Mount Everest',
    fr: 'Everest',
  },
  '東南極氷床（極扁平と氷の台地）': {
    ja: '東南極氷床',
    en: 'East Antarctic Ice Sheet',
    fr: 'Inlandsis de l’Antarctique oriental',
  },
};

function buildWikipediaUrl(lang: Language, articleTitle: string): string {
  const normalized = articleTitle.trim().replace(/ /g, '_');
  return `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(normalized)}`;
}

function buildGoogleSearchUrl(lang: Language, query: string): string {
  const cleaned = query.replace(/[〜～]/g, ' ').replace(/\s+/g, ' ').trim();
  return `https://www.google.com/search?q=${encodeURIComponent(cleaned)}&hl=${lang}`;
}

/**
 * Resolve the external reference link for a landmark in the requested language.
 * Returns a direct localized Wikipedia article URL when reliably mapped,
 * otherwise falls back to a localized Google Search URL.
 */
export function getLandmarkLink(
  landmark: GlobeLandmark,
  lang: Language,
): LandmarkLinkInfo {
  const wikiTitle = WIKI_BY_JA_NAME[landmark.name]?.[lang];
  if (wikiTitle) {
    return {
      url: buildWikipediaUrl(lang, wikiTitle),
      kind: 'wikipedia',
      label: wikiTitle,
    };
  }
  const localized = getLocalizedLandmark(landmark, lang);
  return {
    url: buildGoogleSearchUrl(lang, localized.name),
    kind: 'search',
    label: localized.name,
  };
}
