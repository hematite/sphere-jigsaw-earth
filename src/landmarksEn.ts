import type { Language } from './i18n';
import type { GlobeLandmark } from './landmarks';

export interface LocalizedLandmarkText {
  name: string;
  desc: string;
}

const LANDMARK_EN_BY_JA_NAME: Record<string, LocalizedLandmarkText> = {
  // ================= EARTH_LANDMARKS (71) =================
  '日本列島・日本海溝': {
    name: 'Japanese Archipelago & Japan Trench',
    desc: 'An arc of green islands off eastern Eurasia in the NW Pacific, flanked to the east by a deep indigo ocean trench.',
  },
  '台湾・琉球弧': {
    name: 'Taiwan & Ryukyu Arc',
    desc: 'A slender chain of islands off eastern Asia southwest of Japan, where shallow turquoise seas plunge into a deep trench.',
  },
  '朝鮮半島・黄海': {
    name: 'Korean Peninsula & Yellow Sea',
    desc: 'A peninsula jutting south from eastern Eurasia west of Japan, bordered on the west by a pale blue shallow sea.',
  },
  'サハリン・オホーツク海': {
    name: 'Sakhalin & Sea of Okhotsk',
    desc: 'A long narrow north–south island north of Japan enclosing a rounded ocean basin to its northeast.',
  },
  'カムチャツカ半島・千島海溝': {
    name: 'Kamchatka Peninsula & Kuril Trench',
    desc: 'A slender peninsula hanging from northeastern Eurasia, traced along its eastern edge by a curved deep-sea trench.',
  },
  'マリアナ海溝': {
    name: 'Mariana Trench',
    desc: 'A sharp, dark crescent-shaped gash in the deep navy waters of the western Pacific—Earth’s deepest ocean trench.',
  },
  'フィリピン諸島・フィリピン海溝': {
    name: 'Philippine Islands & Trench',
    desc: 'A dense inverted triangle of green islands south of Taiwan, bordered on the east by a straight deep ocean trench.',
  },
  'インドシナ半島・タイ湾': {
    name: 'Indochinese Peninsula & Gulf of Thailand',
    desc: 'A broad green peninsula extending south from Southeast Asia with a rounded light-blue gulf carved inside it.',
  },
  'マレー半島・スマトラ島': {
    name: 'Malay Peninsula & Sumatra',
    desc: 'Near the equator at the southern tip of Southeast Asia, a narrow peninsula paired with a long diagonal green island.',
  },
  'ボルネオ島・スラウェシ島': {
    name: 'Borneo & Sulawesi',
    desc: 'Straddling the equator in Southeast Asia: massive rounded Borneo right beside the distinctive K-shaped island of Sulawesi.',
  },
  'ジャワ島・スンダ海溝': {
    name: 'Java & Sunda Trench',
    desc: 'An east–west chain of islands northwest of Australia, rimmed along its southern edge by a dark blue ocean trench.',
  },
  'ニューギニア島': {
    name: 'New Guinea',
    desc: 'Just north of Australia below the equator, a vast bird-shaped green island surrounded by pale turquoise shallows.',
  },
  'ヒマラヤ山脈・チベット高原': {
    name: 'Himalayas & Tibetan Plateau',
    desc: 'North of India in central Asia, a snow-white mountain arc bordering a vast, pale tan high-altitude plateau.',
  },
  'バイカル湖': {
    name: 'Lake Baikal',
    desc: 'A slender blue crescent-shaped rift lake gleaming amid the deep green forests of southern Siberia.',
  },
  'ゴビ砂漠': {
    name: 'Gobi Desert',
    desc: 'A wide ochre arid belt stretching east to west across central Asia between the Tibetan Plateau and Siberia.',
  },
  'タイミル半島・シベリア北岸': {
    name: 'Taymyr Peninsula & Arctic Siberia',
    desc: 'Eurasia’s northernmost tundra peninsula jutting broadly into the Arctic Ocean, ringed by pale blue coastal shelves.',
  },
  'インド半島・ベンガル湾': {
    name: 'Indian Peninsula & Bay of Bengal',
    desc: 'A sharp inverted triangle of land thrusting into the Indian Ocean, paired with a V-shaped blue bay to its east.',
  },
  'スリランカ島・アラビア海': {
    name: 'Sri Lanka & Arabian Sea',
    desc: 'A small green teardrop island nestled just off the southeastern tip of the Indian Peninsula in the northern Indian Ocean.',
  },
  'アラビア半島・紅海': {
    name: 'Arabian Peninsula & Red Sea',
    desc: 'A blocky, sand-colored peninsula east of northern Africa, split cleanly along its western flank by the straight Red Sea.',
  },
  'ペルシャ湾・ホルムズ海峡': {
    name: 'Persian Gulf & Strait of Hormuz',
    desc: 'A wedge-shaped shallow light-blue sea cutting into Middle Eastern deserts northeast of Arabia through a narrow strait.',
  },
  'カスピ海': {
    name: 'Caspian Sea',
    desc: 'East of the Black Sea in arid western Eurasia, the world’s largest inland lake with a slightly S-curved vertical outline.',
  },
  '黒海・アナトリア半島': {
    name: 'Black Sea & Anatolian Peninsula',
    desc: 'A dark horizontal oval inland sea on the border of Europe and the Middle East, paired with the rectangular peninsula to its south.',
  },
  'アデン湾・ソコトラ島': {
    name: 'Gulf of Aden & Socotra',
    desc: 'Between Arabia and the Horn of Africa, a diagonal strait opening east from the Red Sea with a small island offshore.',
  },
  'タクラマカン砂漠・パミール高原': {
    name: 'Taklamakan Desert & Pamir Mountains',
    desc: 'North of the Tibetan Plateau in central Asia, a bright sandy oval basin completely ringed by rugged mountain ranges.',
  },
  'グレートバリアリーフ': {
    name: 'Great Barrier Reef',
    desc: 'A luminous ribbon of pale turquoise coral reefs tracing the northeastern coastline of Australia in the Southern Hemisphere.',
  },
  'オーストラリア大陸・ウルル': {
    name: 'Australia & Uluru',
    desc: 'A rust-red continent southeast of Asia, unmistakable for the broad inward curve of its southern Great Australian Bight.',
  },
  'タスマニア島・バス海峡': {
    name: 'Tasmania & Bass Strait',
    desc: 'A small heart-shaped green island sitting just south of Australia’s southeastern corner across a narrow strait.',
  },
  'ニュージーランド・ケルマデック海溝': {
    name: 'New Zealand & Kermadec Trench',
    desc: 'Two slender diagonal green islands in the South Pacific southeast of Australia, with a deep trench stretching northeast.',
  },
  'トンガ海溝': {
    name: 'Tonga Trench',
    desc: 'Northeast of New Zealand in the South Pacific, a razor-straight dark north–south trench beside bright shallow reefs.',
  },
  'ハワイ諸島・天皇海山列': {
    name: 'Hawaiian Islands & Emperor Seamounts',
    desc: 'Right in the middle of the North Pacific, a dotted chain of volcanic islands and seamounts bending sharply in an elbow shape.',
  },
  '東太平洋海膨': {
    name: 'East Pacific Rise',
    desc: 'A wide, pale-blue underwater mountain ridge winding north to south through the deep Pacific west of South America.',
  },
  'ガラパゴス諸島': {
    name: 'Galápagos Islands',
    desc: 'Right on the equator west of South America, a cluster of small volcanic islands where submarine ridges intersect.',
  },
  'アリューシャン海溝': {
    name: 'Aleutian Trench',
    desc: 'A sweeping island arc curving across the northern rim of the Pacific between Alaska and Kamchatka, backed by a deep trench.',
  },
  'ベーリング海峡・チュクチ半島': {
    name: 'Bering Strait & Chukchi Peninsula',
    desc: 'Where Eurasia and Alaska nearly touch across pale blue shallow seas at the gateway between the Pacific and Arctic oceans.',
  },
  'アラスカ湾・アラスカ半島': {
    name: 'Gulf of Alaska & Alaska Peninsula',
    desc: 'In the northeast corner of the North Pacific, a slender peninsula pointing southwest beside a sweeping rounded gulf.',
  },
  'ハドソン湾': {
    name: 'Hudson Bay',
    desc: 'A huge, unmistakable rounded inland sea carved deeply into northeastern Canada.',
  },
  'カナダ北極諸島・バフィン島': {
    name: 'Canadian Arctic Archipelago & Baffin Island',
    desc: 'West of Greenland in northernmost North America, a dense labyrinth of snow-white islands laced with narrow straits.',
  },
  'グリーンランド氷床': {
    name: 'Greenland Ice Sheet',
    desc: 'A massive, pure-white wedge-shaped island dominating the North Atlantic northeast of North America.',
  },
  '北米五大湖': {
    name: 'The Great Lakes',
    desc: 'South of Hudson Bay in eastern North America, five deep-blue lakes clustered like an open hand across green land.',
  },
  'ロッキー山脈': {
    name: 'Rocky Mountains',
    desc: 'A rugged brown mountain spine running north to south along the western Pacific side of North America.',
  },
  'バハ・カリフォルニア半島': {
    name: 'Baja California Peninsula',
    desc: 'A needle-thin peninsula hanging along North America’s southwest Pacific coast, enclosing a narrow gulf inside.',
  },
  'フロリダ半島': {
    name: 'Florida Peninsula',
    desc: 'A thumb-shaped green peninsula jutting south from southeastern North America into pale turquoise shallows.',
  },
  'ユカタン半島・メキシコ湾': {
    name: 'Yucatán Peninsula & Gulf of Mexico',
    desc: 'A squared green peninsula jutting northward into the rounded Gulf of Mexico from the southwest.',
  },
  'カリブ海・大アンティル諸島': {
    name: 'Caribbean Sea & Greater Antilles',
    desc: 'South of Florida between the Americas, an arc of elongated green islands set in bright turquoise shallows.',
  },
  'パナマ地峡': {
    name: 'Isthmus of Panama',
    desc: 'A slender S-shaped land bridge linking North and South America between the Pacific and Caribbean seas.',
  },
  'プエルトリコ海溝': {
    name: 'Puerto Rico Trench',
    desc: 'A dark, curved abyssal trench slicing along the northeastern outer arc of the Caribbean—the deepest point in the Atlantic.',
  },
  'アマゾン川河口': {
    name: 'Amazon River Mouth',
    desc: 'Right on the equator in northeastern South America, where dense dark-green rainforest opens wide into the Atlantic.',
  },
  'ブラジル高原・南米東端': {
    name: 'Brazilian Highlands & Eastern Bulge',
    desc: 'South America’s bold rounded eastern nose jutting far out into the South Atlantic.',
  },
  'アンデス山脈・ペルー・チリ海溝': {
    name: 'Andes Mountains & Peru–Chile Trench',
    desc: 'A towering brown mountain wall tracing South America’s entire western edge, paired with a deep blue offshore trench.',
  },
  'パタゴニア・南米南端': {
    name: 'Patagonia & Southern Tip',
    desc: 'The tapering brown cone of southern South America flanked to the east by a broad light-blue continental shelf.',
  },
  'ホーン岬・ドレーク海峡': {
    name: 'Cape Horn & Drake Passage',
    desc: 'A deep indigo strait separating South America’s sharp southern tip from the tip of the Antarctic Peninsula.',
  },
  'アイスランド・大西洋中央海嶺': {
    name: 'Iceland & Mid-Atlantic Ridge',
    desc: 'A rounded glacier-crowned island southeast of Greenland sitting directly atop the bright Mid-Atlantic underwater ridge.',
  },
  '大西洋中央海嶺（北部）': {
    name: 'Northern Mid-Atlantic Ridge',
    desc: 'A bright submarine mountain chain snaking in a grand S-curve down the middle of the North Atlantic between Europe and North America.',
  },
  '大西洋中央海嶺（南部）': {
    name: 'Southern Mid-Atlantic Ridge',
    desc: 'A straight spine-like underwater ridge running down the exact center of the South Atlantic between South America and Africa.',
  },
  'ブリテン諸島・北海': {
    name: 'British Isles & North Sea',
    desc: 'Two green islands tucked just off northwestern Europe beside the pale-blue shallows of the North Sea.',
  },
  'スカンジナビア半島・バルト海': {
    name: 'Scandinavian Peninsula & Baltic Sea',
    desc: 'A forked northern European peninsula hanging northeast of the North Sea, cradling the narrow, deeply cut Baltic Sea.',
  },
  'イベリア半島・ジブラルタル海峡': {
    name: 'Iberian Peninsula & Strait of Gibraltar',
    desc: 'Europe’s squared southwestern corner, reaching across a razor-thin strait to almost touch northern Africa.',
  },
  'イタリア半島・アドリア海': {
    name: 'Italian Peninsula & Adriatic Sea',
    desc: 'A slender boot-shaped peninsula extending diagonally into the central Mediterranean with Sicily right at its toe.',
  },
  'アルプス山脈・地中海': {
    name: 'The Alps & Mediterranean Sea',
    desc: 'A snow-white mountain arc crowning the top of the Italian Peninsula above the deep blue Mediterranean.',
  },
  'ギリシャ・エーゲ海': {
    name: 'Greece & Aegean Sea',
    desc: 'A jagged peninsula in southeastern Europe surrounded by an intricate scatter of tiny Mediterranean islands.',
  },
  'サハラ砂漠': {
    name: 'Sahara Desert',
    desc: 'A vast, luminous cream-colored desert belt stretching completely across northern Africa south of the Mediterranean.',
  },
  'ナイル川デルタ・スエズ地峡': {
    name: 'Nile Delta & Isthmus of Suez',
    desc: 'A crisp green fan blooming in northeastern Africa’s desert where the Mediterranean nearly meets the narrow Red Sea.',
  },
  'ギニア湾': {
    name: 'Gulf of Guinea',
    desc: 'The bold right-angle L-shaped indentation along western Africa’s Atlantic coastline near the equator.',
  },
  'ソマリア半島（アフリカの角）': {
    name: 'Horn of Africa (Somali Peninsula)',
    desc: 'A sharp, sand-colored horn jutting eastward into the Indian Ocean just north of the equator.',
  },
  '東アフリカ大地溝帯・ヴィクトリア湖': {
    name: 'East African Rift & Lake Victoria',
    desc: 'Near the equator in eastern Africa, a large rounded lake accompanied by a north–south chain of elongated rift lakes.',
  },
  '喜望峰・アガラス岬': {
    name: 'Cape of Good Hope & Cape Agulhas',
    desc: 'Africa’s rounded southern tip where the Atlantic and Indian oceans meet over pale coastal shallows.',
  },
  'マダガスカル島・モザンビーク海峡': {
    name: 'Madagascar & Mozambique Channel',
    desc: 'A large tilted north–south island off southeastern Africa separated from the mainland by a long narrow channel.',
  },
  '中央インド洋海嶺': {
    name: 'Central Indian Ridge',
    desc: 'A pale-blue underwater mountain system branching in an inverted Y across the deep floor of the Indian Ocean.',
  },
  '南極半島': {
    name: 'Antarctic Peninsula',
    desc: 'A slender pure-white S-curved arm of ice reaching northward from Antarctica toward the tip of South America.',
  },
  'ロス棚氷・エレバス山': {
    name: 'Ross Ice Shelf & Mount Erebus',
    desc: 'A deep, bright-white ice-shelf bay carved into Antarctica facing New Zealand, contrasting sharply with dark polar seas.',
  },
  '北極海・ロモノソフ海嶺': {
    name: 'Arctic Ocean & Lomonosov Ridge',
    desc: 'A straight underwater ridge cutting across the deep Arctic basin near the North Pole, framed by pale-blue shelves.',
  },

  // ================= MOON_LANDMARKS (32) =================
  '静かの海': {
    name: 'Sea of Tranquility (Mare Tranquillitatis)',
    desc: 'An irregular dark-gray mare slightly northeast of the near-side equator, linked by a narrow neck to round Mare Serenitatis.',
  },
  '嵐の大洋': {
    name: 'Ocean of Storms (Oceanus Procellarum)',
    desc: 'The largest dark-gray expanse filling the western near side, dotted around its edges with bright ray craters.',
  },
  'ティコ・クレーター': {
    name: 'Tycho Crater',
    desc: 'An unmistakable southern near-side crater blasting long, crisp white rays across the bright highlands in all directions.',
  },
  'コペルニクス・クレーター': {
    name: 'Copernicus Crater',
    desc: 'A dazzling circular crater on the eastern edge of Oceanus Procellarum spreading flower-like white rays.',
  },
  '雨の海・アペニン山脈': {
    name: 'Sea of Rains & Montes Apenninus',
    desc: 'A huge circular dark mare in the northwestern near side, rimmed along its southeast edge by a bright curving mountain arc.',
  },
  '晴れの海': {
    name: 'Sea of Serenity (Mare Serenitatis)',
    desc: 'A remarkably round dark-gray mare just east of Mare Imbrium in the northeastern near side.',
  },
  '危機の海': {
    name: 'Sea of Crises (Mare Crisium)',
    desc: 'A bold, isolated dark oval mare floating all by itself amid the bright highlands near the eastern limb.',
  },
  'オリエンタレ盆地': {
    name: 'Mare Orientale Basin',
    desc: 'A colossal bullseye-like multi-ring impact basin straddling the western border between the Moon’s near and far sides.',
  },
  '南極エイトケン盆地': {
    name: 'South Pole–Aitken Basin',
    desc: 'A vast, noticeably darker circular depression spanning much of the southern far side amid brighter highlands.',
  },
  'モスクワの海': {
    name: 'Sea of Moscow (Mare Moscoviense)',
    desc: 'A rare, sharply defined dark circular plain standing out against the pale highlands of the northern far side.',
  },
  'ケプラー・クレーター': {
    name: 'Kepler Crater',
    desc: 'A compact, bright ray crater sparkling inside dark Oceanus Procellarum just west of Copernicus.',
  },
  'クラヴィウス・クレーター': {
    name: 'Clavius Crater',
    desc: 'A massive walled plain in the southern highlands south of Tycho, containing a sweeping arc of smaller craters inside.',
  },
  '豊かの海': {
    name: 'Sea of Fertility (Mare Fecunditatis)',
    desc: 'A vertically elongated dark mare with jagged borders adjoining the southeast side of Mare Tranquillitatis.',
  },
  '神酒の海': {
    name: 'Sea of Nectar (Mare Nectaris)',
    desc: 'A compact, rounded dark mare south of Mare Tranquillitatis, bordered on the west by a trio of prominent craters.',
  },
  '雲の海': {
    name: 'Sea of Clouds (Mare Nubium)',
    desc: 'A broad dark plain in the southwestern near side with gentle borders and scattered bright small craters.',
  },
  '湿りの海': {
    name: 'Sea of Moisture (Mare Humorum)',
    desc: 'A neat, compact circular dark mare tucked into the southwestern edge of Oceanus Procellarum.',
  },
  '氷の海': {
    name: 'Sea of Cold (Mare Frigoris)',
    desc: 'A long, slender east–west band of dark mare stretching across the northern near side above Imbrium and Serenitatis.',
  },
  '虹の入江': {
    name: 'Bay of Rainbows (Sinus Iridum)',
    desc: 'A graceful semicircular bay carved into the northwestern rim of Mare Imbrium, framed by curving mountains.',
  },
  'プラトー・クレーター': {
    name: 'Plato Crater',
    desc: 'A strikingly flat, pitch-dark circular crater perched right on the northern rim of Mare Imbrium.',
  },
  'アリスタルコス・クレーター': {
    name: 'Aristarchus Crater',
    desc: 'A blazingly bright white pinpoint with a pale fan of rays shining out from dark northwestern Oceanus Procellarum.',
  },
  'グリマルディ・クレーター': {
    name: 'Grimaldi Crater',
    desc: 'A small, ink-black oval crater standing out crisply near the bright western limb just south of the equator.',
  },
  'ジオルダーノ・ブルーノ': {
    name: 'Giordano Bruno Crater',
    desc: 'A young far-side crater northeast of Mare Crisium firing razor-sharp white rays outward like a bright star.',
  },
  'ツィオルコフスキー': {
    name: 'Tsiolkovskiy Crater',
    desc: 'An unmistakable far-side landmark: a jet-black circular lava floor with a bright white central peak gleaming in the middle.',
  },
  'アポロ盆地': {
    name: 'Apollo Basin',
    desc: 'A huge double-ringed far-side basin on the northeastern rim of South Pole–Aitken, marked by dark curved lava patches.',
  },
  'ヘルツシュプルング盆地': {
    name: 'Hertzsprung Basin',
    desc: 'A vast, softly defined double-ring impact basin near the western far-side equator.',
  },
  'コロリョフ・クレーター': {
    name: 'Korolev Crater',
    desc: 'A large, sharply double-rimmed circular crater in the bright western highlands just south of the far-side equator.',
  },
  'メンデレーエフ・クレーター': {
    name: 'Mendeleev Crater',
    desc: 'A large circular basin north of the far-side equator south of Mare Moscoviense, with a flat floor dotted by small craters.',
  },
  'テオフィルス・クレーター': {
    name: 'Theophilus Crater',
    desc: 'The crisp northernmost ring in a diagonal chain of three giant craters along the northwest rim of Mare Nectaris.',
  },
  'アルキメデス・クレーター': {
    name: 'Archimedes Crater',
    desc: 'A large, smooth, dark-floored circular crater sitting inside the eastern side of Mare Imbrium.',
  },
  'ポシドニウス・クレーター': {
    name: 'Posidonius Crater',
    desc: 'A clean, double-walled circular crater hugging the northeastern edge of round Mare Serenitatis.',
  },
  'ペタヴィウス・クレーター': {
    name: 'Petavius Crater',
    desc: 'A large southeastern crater south of Mare Fecunditatis with a straight rille cutting southwest from its central peak.',
  },
  'シュレーディンガー盆地': {
    name: 'Schrödinger Basin',
    desc: 'A crisp double-ringed basin carved into the bright highlands right beside the Moon’s south pole on the far side.',
  },

  // ================= MARS_LANDMARKS (32) =================
  'オリンポス山': {
    name: 'Olympus Mons',
    desc: 'An isolated colossal shield volcano northwest of Tharsis in the northern hemisphere, ringed by a circular caldera and cliff.',
  },
  'マリネリス峡谷': {
    name: 'Valles Marineris',
    desc: 'A gigantic, dark-brown linear canyon system slicing east to west just south of the equator east of Tharsis.',
  },
  'タルシス三山': {
    name: 'Tharsis Montes',
    desc: 'Three giant circular volcanoes lined up evenly along a neat diagonal southeast of Olympus Mons near the equator.',
  },
  'アルバ・モンス': {
    name: 'Alba Mons',
    desc: 'A vast, pale circular volcanic dome north of Tharsis Montes etched with subtle north–south fault lines.',
  },
  'ヘラス盆地': {
    name: 'Hellas Planitia',
    desc: 'An enormous, strikingly bright oval impact basin shining out from the dark southern highlands of the eastern hemisphere.',
  },
  'シルチス大台地': {
    name: 'Syrtis Major Planum',
    desc: 'A bold dark purplish-brown triangular wedge pointing north just above the equator north of Hellas Basin.',
  },
  'エリシウム山': {
    name: 'Elysium Mons',
    desc: 'A rounded volcanic rise standing out in the bright orange eastern northern plains alongside smaller companion peaks.',
  },
  'ゲール・クレーター': {
    name: 'Gale Crater',
    desc: 'An ancient lakebed crater with a central mound sitting on the light–dark boundary south of Elysium Mons.',
  },
  'ジェゼロ・クレーター': {
    name: 'Jezero Crater',
    desc: 'A rover-explored crater perched right on the boundary between dark Syrtis Major and bright circular Isidis Basin.',
  },
  '北極冠（プラヌム・ボレウム）': {
    name: 'North Polar Cap (Planum Boreum)',
    desc: 'A bright white ice cap crowning the North Pole, carved with unmistakable dark spiral chasms.',
  },
  '南極冠（プラヌム・アウストラレ）': {
    name: 'South Polar Cap (Planum Australe)',
    desc: 'An irregular gleaming white dry-ice cap resting atop the reddish highlands surrounding the South Pole.',
  },
  'アルギュレ盆地': {
    name: 'Argyre Planitia',
    desc: 'A bright, rounded basin southeast of Valles Marineris in the southern hemisphere, encircled by rugged crater rims.',
  },
  'ユートピア平原': {
    name: 'Utopia Planitia',
    desc: 'A vast, smooth, sparsely cratered reddish-brown lowland stretching west of Elysium Mons in the northern hemisphere.',
  },
  'アキダリア平原': {
    name: 'Acidalia Planitia',
    desc: 'A broad dark brown trapezoidal lowland dominating the northern hemisphere northeast of Valles Marineris.',
  },
  'クリュセ平原': {
    name: 'Chryse Planitia',
    desc: 'A fan-shaped orange lowland opening northward from the eastern mouth of Valles Marineris into dark Acidalia.',
  },
  'イシディス平原': {
    name: 'Isidis Planitia',
    desc: 'A bright, cleanly circular basin nestled right against the eastern flank of dark triangular Syrtis Major.',
  },
  'アマゾニス平原': {
    name: 'Amazonis Planitia',
    desc: 'A remarkably flat, featureless, bright orange desert expanse stretching west of Olympus Mons.',
  },
  'アラビア大陸': {
    name: 'Arabia Terra',
    desc: 'A vast, bright ochre highland west of Syrtis Major peppered with crisp circular impact craters.',
  },
  'ノクティス・ラビリントゥス': {
    name: 'Noctis Labyrinthus',
    desc: 'A tangled web of intersecting fractures forming a canyon maze at the western end of Valles Marineris.',
  },
  'ソリス・プランム': {
    name: 'Solis Planum',
    desc: 'A pale plateau ringed by a dark band just south of Valles Marineris—famously known as the “Eye of Mars.”',
  },
  'マルガリティフェル大陸': {
    name: 'Margaritifer Terra',
    desc: 'An intricate zone of dark patches and winding outflow channels just beyond the eastern end of Valles Marineris.',
  },
  'サバ大陸': {
    name: 'Terra Sabaea',
    desc: 'A dark purplish-brown belt extending westward from Syrtis Major just south of the equator.',
  },
  'キンメリア大陸': {
    name: 'Terra Cimmeria',
    desc: 'A heavily cratered dark highland band stretching east to west across the southern hemisphere below Elysium.',
  },
  'シレヌム大陸': {
    name: 'Terra Sirenum',
    desc: 'A dark highland belt southwest of Tharsis lined with dense small craters along its border with brighter plains.',
  },
  'カセイ渓谷': {
    name: 'Kasei Valles',
    desc: 'A massive, sweeping ancient flood canyon curving broadly eastward across the northeastern flank of Tharsis.',
  },
  'テンペ大陸': {
    name: 'Tempe Terra',
    desc: 'A bright orange fractured highland wedge jutting out just west of dark Acidalia Planitia.',
  },
  'メドゥサエ・フォッサエ': {
    name: 'Medusae Fossae',
    desc: 'A pale, undulating dune-like sedimentary belt running east to west along the equator south of Amazonis Planitia.',
  },
  'アルカディア平原': {
    name: 'Arcadia Planitia',
    desc: 'A smooth, lightly cratered, slightly darker reddish-brown northern lowland just north of Amazonis Planitia.',
  },
  'ヴァスティタス・ボレアリス': {
    name: 'Vastitas Borealis',
    desc: 'A dark, flat circumpolar lowland belt encircling the white North Polar Cap across the high northern latitudes.',
  },
  'スキャパレリ・クレーター': {
    name: 'Schiaparelli Crater',
    desc: 'A crisp 460 km circular crater stamped right along the southern rim of bright Arabia Terra near the equator.',
  },
  'ホイヘンス・クレーター': {
    name: 'Huygens Crater',
    desc: 'A large, sharp-rimmed circular crater standing out in the dark highlands northwest of bright Hellas Basin.',
  },
  'マレ・アウストラレ': {
    name: 'Mare Australe',
    desc: 'A dark, densely cratered polar highland ring immediately surrounding the bright white South Polar Cap.',
  },

  // ================= CELESTIAL_LANDMARKS (32) =================
  'オリオン座・オリオン大星雲': {
    name: 'Orion & Orion Nebula',
    desc: 'Along the celestial equator by the Milky Way: a bold hourglass with three diagonal belt stars and a glowing nebula below.',
  },
  'おおいぬ座・シリウス': {
    name: 'Canis Major & Sirius',
    desc: 'Follow Orion’s belt southeast to find Sirius—the brightest blue-white star in the sky—anchored in the Great Dog.',
  },
  'おうし座・プレアデス星団': {
    name: 'Taurus & the Pleiades',
    desc: 'Just north of Orion: a V-shaped cluster of stars accompanied by the sparkling blue jewel box of the Pleiades.',
  },
  'カシオペヤ座': {
    name: 'Cassiopeia',
    desc: 'Five bright stars forming an unmistakable W (or M) right across the northern Milky Way near Polaris.',
  },
  'ペルセウス座': {
    name: 'Perseus',
    desc: 'A long forked human-like constellation tracing the Milky Way just south of Cassiopeia’s W.',
  },
  'ぎょしゃ座・カペラ': {
    name: 'Auriga & Capella',
    desc: 'A neat large pentagon crowned by brilliant golden Capella touching the Milky Way directly north of Orion.',
  },
  'ふたご座': {
    name: 'Gemini',
    desc: 'Two parallel lines of stars forming a tall rectangle just northeast of Orion.',
  },
  '北極星・こぐま座': {
    name: 'Polaris & Ursa Minor',
    desc: 'A small dipper right beside the north celestial pole, tipped by the guiding North Star, Polaris.',
  },
  '北斗七星・おおぐま座': {
    name: 'Big Dipper & Ursa Major',
    desc: 'Across Polaris from Cassiopeia, the iconic seven-star ladle expanding into the full Great Bear.',
  },
  'しし座・レグルス': {
    name: 'Leo & Regulus',
    desc: 'South of the Big Dipper: a backwards question mark (the Sickle) anchored by Regulus and a triangular tail.',
  },
  'おとめ座・スピカ': {
    name: 'Virgo & Spica',
    desc: 'Beside Leo along the celestial equator, a sprawling Y-shaped constellation highlighted by blue-white Spica.',
  },
  'うしかい座・アークトゥルス': {
    name: 'Boötes & Arcturus',
    desc: 'Beyond the Big Dipper’s handle, a tall kite-shaped pentagon anchored by brilliant orange Arcturus.',
  },
  'はくちょう座・夏の大三角': {
    name: 'Cygnus & Summer Triangle',
    desc: 'A grand cross with outstretched wings soaring right down the northern Milky Way beside Lyra.',
  },
  'こと座・ベガ': {
    name: 'Lyra & Vega',
    desc: 'Right beside Cygnus, a tiny neat parallelogram anchored by dazzling blue-white Vega.',
  },
  'わし座・アルタイル': {
    name: 'Aquila & Altair',
    desc: 'Across the Milky Way south of Cygnus, a slender diamond of eagle wings centered on bright Altair.',
  },
  'さそり座・アンタレス': {
    name: 'Scorpius & Antares',
    desc: 'Along the southern Milky Way beside Sagittarius, a sweeping J-shaped fishhook tail led by fiery red Antares.',
  },
  'いて座・銀河中心方向': {
    name: 'Sagittarius & Galactic Center',
    desc: 'A teapot-shaped star pattern nestled right where the southern Milky Way glows brightest at the Galactic Center.',
  },
  '南十字星（みなみじゅうじ座）': {
    name: 'Crux (Southern Cross)',
    desc: 'Four bright stars forming a crisp, compact cross deep within the rich southern Milky Way.',
  },
  'ケンタウルス座': {
    name: 'Centaurus',
    desc: 'A grand constellation wrapping around the Southern Cross, highlighted by a dazzling pair of first-magnitude pointer stars.',
  },
  'りゅうこつ座・カノープス': {
    name: 'Carina & Canopus',
    desc: 'A sweeping keel-shaped arc along the southern Milky Way led by radiant white Canopus.',
  },
  'ペガスス座（秋の四辺形）': {
    name: 'Pegasus (Great Square)',
    desc: 'A clean, spacious square of stars floating in the deep indigo autumn sky away from the Milky Way.',
  },
  'アンドロメダ座・アンドロメダ銀河': {
    name: 'Andromeda & Andromeda Galaxy',
    desc: 'A forked chain of stars extending from Pegasus toward Cassiopeia, beside the faint oval glow of our neighboring galaxy.',
  },
  'りゅう座': {
    name: 'Draco',
    desc: 'A long, winding S-shaped dragon snaking between Ursa Minor and Ursa Major around the north celestial pole.',
  },
  'ヘルクレス座': {
    name: 'Hercules',
    desc: 'Between Lyra and Boötes, a large H-shaped figure built around a central trapezoid keystone.',
  },
  'へびつかい座': {
    name: 'Ophiuchus',
    desc: 'A broad house-like pentagon rising directly above Scorpius across the celestial equator.',
  },
  'うみへび座': {
    name: 'Hydra',
    desc: 'The longest single constellation in the sky, undulating endlessly east to west below Leo and Virgo.',
  },
  'エリダヌス座': {
    name: 'Eridanus',
    desc: 'A long zigzagging celestial river meandering southward from the foot of Orion deep into the southern sky.',
  },
  'くじら座': {
    name: 'Cetus',
    desc: 'A small pentagonal head linked to a wide polygonal body in the dark sky beside Taurus and Eridanus.',
  },
  'みずがめ座': {
    name: 'Aquarius',
    desc: 'South of Pegasus, a Y-shaped water jar pouring streams of faint stars southward.',
  },
  'やぎ座': {
    name: 'Capricornus',
    desc: 'A clean, wide inverted triangle resembling a little boat south of Aquila.',
  },
  'かんむり座': {
    name: 'Corona Borealis',
    desc: 'A charming miniature U-shaped semicircle of stars tucked neatly between Boötes and Hercules.',
  },
  'みなみのさんかく座・大マゼラン雲': {
    name: 'Triangulum Australe & LMC',
    desc: 'A slender southern triangle below Centaurus paired with the faint misty glow of the Large Magellanic Cloud.',
  },

  // ================= EARTH_ANTIQUE_LANDMARKS (29) =================
  'リスボン（ポルトガル航路の起点）': {
    name: 'Lisbon (Portuguese Route Hub)',
    desc: 'On Iberia’s western coast where green dots and solid lines depart—the launchpad of Portugal’s grand South Atlantic route.',
  },
  'セビリア・カディス（スペイン航路の起点）': {
    name: 'Seville & Cádiz (Spanish Route Hub)',
    desc: 'Just southeast of Lisbon west of Gibraltar, where red lines converge for Spain’s silver fleets bound for the Caribbean.',
  },
  'アムステルダム（オランダVOCの本拠）': {
    name: 'Amsterdam (Dutch VOC HQ)',
    desc: 'The orange terminus on the North Sea—home port of the Dutch East India Company sailing via the Cape to Java.',
  },
  'ロンドン（イギリス東インド会社の起点）': {
    name: 'London (British EIC Hub)',
    desc: 'In southeastern Britain where bundles of blue solid and dashed lines meet for both North Atlantic and India routes.',
  },
  'カナリア諸島・ヴェルデ岬沖の航路分岐': {
    name: 'Canary & Cape Verde Junction',
    desc: 'Off northwest Africa where red, green, orange, and blue shipping lanes bundle south before splitting toward the West Indies.',
  },
  '北米東岸・ニューヨーク＆ボストン': {
    name: 'New York & Boston (North America)',
    desc: 'Ports along eastern North America where blue routes angle between London and the Caribbean.',
  },
  'ギニア湾・西アフリカ三角貿易海域': {
    name: 'Gulf of Guinea (Atlantic Routes)',
    desc: 'Inside West Africa’s L-shaped coast where blue dashed lines branch east–west across the central Atlantic.',
  },
  'ブラジル東岸・バイーア（ポルトガル迂回点）': {
    name: 'Bahia, Brazil (Portuguese Turn)',
    desc: 'Where the green Portuguese route grazes South America’s eastern bulge before swinging southeast to catch the westerlies.',
  },
  '喜望峰（三色航路の集束点）': {
    name: 'Cape of Good Hope (Triple-Route Hub)',
    desc: 'Off Africa’s southern tip where green, blue, and orange routes converge at the grand crossroads of the Age of Sail.',
  },
  'モザンビーク海峡（ポルトガル東岸航路）': {
    name: 'Mozambique Channel (Portuguese Route)',
    desc: 'The narrow channel between Africa and Madagascar where the green route climbs north past white ports toward India.',
  },
  'マダガスカル東沖・モーリシャス航路': {
    name: 'East of Madagascar (Mauritius Route)',
    desc: 'Open Indian Ocean waters east of Madagascar where the blue line cuts diagonally northeast from the Cape to India.',
  },
  '吠える40度・ブラウワー航路（南インド洋）': {
    name: 'Roaring Forties (Brouwer Route)',
    desc: 'The straight orange Dutch express highway shooting east along 40°S from the Cape to Australia on fierce westerlies.',
  },
  'ホルムズ海峡（ペルシャ湾への緑破線）': {
    name: 'Strait of Hormuz (Green Spur)',
    desc: 'Where a green dashed branch runs northwest from India into the narrow Persian Gulf—once a Portuguese fortress.',
  },
  'ゴア（インド西岸の交易拠点）': {
    name: 'Goa (Western India Trade Hub)',
    desc: 'On India’s western coast where green and blue lines meet—historic capital of Portuguese India and East–West trade.',
  },
  'セイロン・カルカッタ（ベンガル湾の青航路）': {
    name: 'Ceylon & Calcutta (Bay of Bengal)',
    desc: 'Where the blue British route rounds teardrop Ceylon and heads north into the Bay of Bengal.',
  },
  'マラッカ海峡（東西航路の関門）': {
    name: 'Strait of Malacca (East–West Gate)',
    desc: 'The narrow gap between Malaya and Sumatra where green and blue routes thread side by side toward East Asia.',
  },
  'バタヴィア（オランダVOCのアジア本拠）': {
    name: 'Batavia (Dutch VOC Asian HQ)',
    desc: 'At Java’s western tip where the inbound orange route arrives from the south and dashed return lanes head back to the Cape.',
  },
  'モルッカ諸島（香料諸島）': {
    name: 'Maluku Islands (Spice Islands)',
    desc: 'East of Sulawesi where green dashed and orange solid lines arrive in quest of nutmeg and cloves.',
  },
  'マカオ・広州（中国南岸の貿易港）': {
    name: 'Macau & Canton (South China Ports)',
    desc: 'On the northern South China Sea coast where blue, green, and orange routes meet for silk and porcelain trade.',
  },
  '台湾・ゼーランディア（東シナ海中継点）': {
    name: 'Taiwan / Fort Zeelandia',
    desc: 'The elongated island between China and Japan where orange and green routes pass northeast toward Nagasaki.',
  },
  '長崎・出島（東アジア航路の終着点）': {
    name: 'Nagasaki & Dejima',
    desc: 'On western Kyushu—the easternmost stop of the orange and green lanes, Japan’s sole window to Dutch trade during isolation.',
  },
  'マニラ（太平洋ガレオン航路の西端）': {
    name: 'Manila (Pacific Galleon Terminus)',
    desc: 'On Luzon’s west coast where red solid and dashed lines meet—Spain’s Asian hub linking Mexican silver and Asian goods.',
  },
  '北太平洋・マニラガレオン復路': {
    name: 'North Pacific Galleon Return',
    desc: 'The sweeping red dashed arc crossing the high North Pacific from Japan to Mexico on the Kuroshio and westerlies.',
  },
  '赤道太平洋・マニラガレオン往路': {
    name: 'Equatorial Pacific Galleon Route',
    desc: 'The straight red westbound highway just north of the equator carrying Spanish silver from Mexico to Manila on trade winds.',
  },
  'アカプルコ（メキシコ西岸の銀積出港）': {
    name: 'Acapulco (Silver Port)',
    desc: 'On Mexico’s Pacific coast where red routes converge, linked overland to the Gulf to bridge Pacific and Atlantic trade.',
  },
  'カリブ海・ハバナ＆ベラクルス': {
    name: 'Caribbean: Havana & Veracruz',
    desc: 'A busy crossroads of red and blue lanes across the Gulf and Caribbean where New World silver gathered for Europe.',
  },
  'パナマ地峡（両大洋を結ぶ細い陸橋）': {
    name: 'Isthmus of Panama (Twin-Ocean Link)',
    desc: 'The narrow S-curved neck where Caribbean red solid lines and Pacific red dashed lines meet across a sliver of land.',
  },
  'ペルー沿岸・リマ（南米銀輸送ルート）': {
    name: 'Lima & Peru Coast (Silver Route)',
    desc: 'The red dashed coastal lane running south from Panama along the Andes, shipping silver northward from South America.',
  },
  'マゼラン海峡・ホーン岬（南米最南端）': {
    name: 'Strait of Magellan & Cape Horn',
    desc: 'The perilous southern tip where red dashed routes round South America into the Atlantic—pioneered by Magellan’s fleet.',
  },

  // ================= EARTH_NIGHT_LANDMARKS (28) =================
  '東京〜大阪の光の帯（太平洋ベルト）': {
    name: 'Tokyo–Osaka Light Belt',
    desc: 'A blazing golden ribbon along Honshu’s Pacific coast lighting up the Japanese arc against the dark NW Pacific.',
  },
  '日本海・東シナ海の漁火と光の縁': {
    name: 'Sea of Japan & East China Sea Lights',
    desc: 'Coastal glows and faint scattered fishing-fleet lights outlining the dark seas between Japan and the Asian mainland.',
  },
  '朝鮮半島の明暗境界（38度線）': {
    name: 'Korean Peninsula Light Divide',
    desc: 'One of Earth’s sharpest nocturnal contrasts: a brilliantly lit southern half stopping abruptly at a pitch-dark north.',
  },
  '北京〜上海・中国東部の光の海': {
    name: 'Beijing–Shanghai Sea of Light',
    desc: 'A vast golden glow wrapping around the Yellow Sea before fading abruptly into the dark interior plateaus.',
  },
  '珠江デルタ・台湾の光の輝き': {
    name: 'Pearl River Delta & Taiwan',
    desc: 'A dazzling southern China megacluster facing the glowing vertical strip of Taiwan’s western coast across a dark strait.',
  },
  'マレー半島・バンコク〜シンガポール': {
    name: 'Bangkok to Singapore Light Chain',
    desc: 'From the bright pool of Bangkok at the Gulf of Thailand, a slender trail of lights runs down the Malay Peninsula to Singapore.',
  },
  'ジャワ島の細長い光の帯': {
    name: 'Java’s Golden Ribbon',
    desc: 'A crisp, bright east–west ribbon of golden lights shining brightly amidst the darker surrounding islands of Southeast Asia.',
  },
  'インド・ガンジス川流域の光の網': {
    name: 'India & Ganges Light Web',
    desc: 'A dense golden lattice blanketing the triangular Indian subcontinent, terminating sharply against the pitch-dark Tibetan Plateau.',
  },
  'ペルシャ湾岸の光の弧': {
    name: 'Persian Gulf Arc of Lights',
    desc: 'A radiant golden arc tracing the wedge-shaped Persian Gulf between dark desert sands and dark seas.',
  },
  'トルコ・東地中海（レバント）の光の帯': {
    name: 'Turkey & Eastern Mediterranean',
    desc: 'A bright horizontal cluster between the Black and Mediterranean seas joined by a vertical coastal ribbon along the Levant.',
  },
  'ナイル川沿いの光の線とデルタ': {
    name: 'Nile River & Delta Lights',
    desc: 'An iconic golden thread winding through the pitch-black Sahara before fanning out brilliantly at the Mediterranean.',
  },
  'ヨーロッパの光の絨毯': {
    name: 'European Carpet of Light',
    desc: 'From Britain across Benelux, France, and Germany, one of the world’s brightest unbroken carpets of golden city light.',
  },
  'イタリア半島の長靴の光の輪郭': {
    name: 'Italy’s Illuminated Boot',
    desc: 'A glowing boot-shaped outline projecting into the dark Mediterranean, crowned by the blazing Po Valley across its top.',
  },
  'イベリア半島・マドリードの放射光': {
    name: 'Iberia & Madrid Starburst',
    desc: 'Glowing coasts framing Europe’s squared southwestern corner, with bright circular Madrid shining right in the dark center.',
  },
  'モスクワの放射状の光の環': {
    name: 'Moscow’s Radiant Hub',
    desc: 'A sun-like bright core in the dark Russian interior sending crisp golden rays outward in every direction.',
  },
  'シベリア鉄道沿いの光の点列': {
    name: 'Trans-Siberian Light Trail',
    desc: 'A dotted east–west string of isolated city lights threading across the vast dark expanse of northern Eurasia.',
  },
  'ギニア湾岸・ナイジェリアの光の塊': {
    name: 'Gulf of Guinea & Nigeria Glow',
    desc: 'A concentrated cluster of golden lights tucked inside West Africa’s L-shaped coast just north of the equator.',
  },
  '東アフリカ・ヴィクトリア湖周辺の点光': {
    name: 'East Africa & Lake Victoria',
    desc: 'A stardust-like scatter of fine lights near the equator contrasting with the pitch-dark Congo Basin to the west.',
  },
  '南アフリカ・ヨハネスブルグの光の塊': {
    name: 'Johannesburg & Cape Town',
    desc: 'A bright inland glow in dark southern Africa paired with the coastal beacon of Cape Town at the continent’s tip.',
  },
  'アメリカ東海岸メガロポリス': {
    name: 'U.S. East Coast Megalopolis',
    desc: 'A massive golden corridor running from Boston through New York to Washington along the dark Atlantic edge.',
  },
  '北米五大湖の黒いシルエット': {
    name: 'Great Lakes Dark Silhouettes',
    desc: 'Five crisp black lake shapes cleanly cut out from the surrounding sea of eastern North American city lights.',
  },
  'アメリカ西海岸・カリフォルニアの光の帯': {
    name: 'U.S. West Coast Light Ribbon',
    desc: 'A bright coastal strip from Seattle to San Francisco and Los Angeles wedged between the dark Pacific and the Rockies.',
  },
  'フロリダ半島・カリブ海の光の縁': {
    name: 'Florida & Caribbean Lights',
    desc: 'A glowing outline ringing the thumb-shaped Florida peninsula with tiny island lights scattered across the Caribbean.',
  },
  'メキシコ高原・メキシコシティの光': {
    name: 'Mexico City & Central Highlands',
    desc: 'A brilliant circular glow suspended in the dark mountain highlands of southern North America.',
  },
  'ブラジル南東岸（リオ〜サンパウロ）の光': {
    name: 'Rio–São Paulo Coastal Glow',
    desc: 'South America’s brightest golden cluster hugging the Atlantic curve southeast of the pitch-dark Amazon rainforest.',
  },
  'ラプラタ川・ブエノスアイレスの光': {
    name: 'Río de la Plata & Buenos Aires',
    desc: 'A bright fan-shaped cluster along the southeastern coast marking the divide between Brazil’s lights and dark Patagonia.',
  },
  'アンデス西岸・リマ〜サンティアゴの点列': {
    name: 'Andes West Coast (Lima–Santiago)',
    desc: 'A slender vertical chain of coastal lights from Bogotá and Lima down to Santiago along the dark Pacific edge.',
  },
  'オーストラリア南東岸の光の弧': {
    name: 'Southeast Australia Light Arc',
    desc: 'Brisbane, Sydney, and Melbourne tracing a glowing coastal arc backed by the pitch-dark Outback interior.',
  },

  // ================= CELESTIAL_STARFIELD_LANDMARKS (28) =================
  'オリオンの三ツ星と赤・青の1等星': {
    name: 'Orion’s Belt, Betelgeuse & Rigel',
    desc: 'Three evenly spaced diagonal stars on the celestial equator framed by red-orange Betelgeuse and blue-white Rigel.',
  },
  'シリウスを探す（三ツ星を南東へ延長）': {
    name: 'Finding Sirius (Southeast of Belt)',
    desc: 'Extend Orion’s Belt straight southeast to reach blazing blue-white Sirius (mag −1.5), the brightest star in the night sky.',
  },
  'アルデバランを探す（三ツ星を北西へ延長）': {
    name: 'Finding Aldebaran (Northwest of Belt)',
    desc: 'Extend Orion’s Belt northwest to spot fiery orange Aldebaran tipping the V-shaped Hyades cluster.',
  },
  'プレアデス星団（すばる）': {
    name: 'The Pleiades (Seven Sisters)',
    desc: 'Beyond orange Aldebaran to the northwest, a tight, misty jewel box of tiny blue-white stars shining in dark sky.',
  },
  '冬の大三角（ベテルギウス・シリウス・プロキオン）': {
    name: 'Winter Triangle',
    desc: 'Red-orange Betelgeuse, blue-white Sirius, and yellow-white Procyon forming a crisp equilateral triangle across the faint Milky Way.',
  },
  'カペラと五角形の星列（オリオンの真北）': {
    name: 'Capella & Auriga’s Pentagon',
    desc: 'Follow the Milky Way due north from Orion to bright golden Capella crowning a spacious five-star pentagon.',
  },
  'カストルとポルックス（双子の一対）': {
    name: 'Castor & Pollux (The Twins)',
    desc: 'North of the Winter Triangle, white Castor and warm yellow-orange Pollux glowing side by side as a close pair.',
  },
  '北斗七星から北極星を探す': {
    name: 'Big Dipper Pointer Stars',
    desc: 'Extend the front two stars of the Big Dipper’s bowl five times northward to land directly on Polaris.',
  },
  '北極星（ポラリス）の見つけ方': {
    name: 'Polaris (The North Star)',
    desc: 'A solitary yellow-white 2nd-magnitude beacon at the north celestial pole, halfway between the Big Dipper and Cassiopeia.',
  },
  'カシオペヤのW字から北極星を探す': {
    name: 'Finding Polaris from Cassiopeia',
    desc: 'Five stars forming a W in the northern Milky Way—project through its central star to locate Polaris even when the Dipper is low.',
  },
  '春の大曲線（北斗七星の柄を延ばす）': {
    name: 'Spring Arc to Arcturus & Spica',
    desc: 'Follow the sweeping curve of the Big Dipper’s handle south—arc to orange Arcturus, then speed on to blue-white Spica.',
  },
  'アークトゥルス（春の北天の橙色0等星）': {
    name: 'Arcturus (Orange Spring Beacon)',
    desc: 'A brilliant orange 0-magnitude star dominating the sparse northern spring sky at the base of a kite-like pattern.',
  },
  'スピカと春の大三角': {
    name: 'Spica & the Spring Triangle',
    desc: 'Pure blue-white Spica south of the equator teaming with orange Arcturus and white Denebola to form a huge triangle.',
  },
  'レグルスと獅子の大鎌（北斗の底から南へ）': {
    name: 'Regulus & the Sickle of Leo',
    desc: 'Drop south from the bottom of the Big Dipper’s bowl to spot blue-white Regulus anchoring a backwards question mark.',
  },
  '夏の大三角・ベガ（天の川西岸の0等星）': {
    name: 'Vega (Summer Triangle West)',
    desc: 'Dazzling blue-white 0-magnitude Vega on the western bank of the northern Milky Way, paired with a tiny parallelogram.',
  },
  '夏の大三角・デネブと北十字': {
    name: 'Deneb & the Northern Cross',
    desc: 'Pure white Deneb right inside the Milky Way, heading a sweeping cross of stars linked with Vega and Altair.',
  },
  '夏の大三角・アルタイル（両脇の伴星）': {
    name: 'Altair & Its Flanking Stars',
    desc: 'White 1st-magnitude Altair on the eastern Milky Way bank, instantly recognizable by the two companion stars flanking it in a straight line.',
  },
  'アンタレスとさそりのS字星列': {
    name: 'Antares & Scorpius’s Hook',
    desc: 'Glowing red Antares beside the rich southern Milky Way, framed by a three-star brow and a sweeping fishhook tail.',
  },
  '銀河中心域と南斗六星': {
    name: 'Galactic Center & Milk Dipper',
    desc: 'East of red Antares where the Milky Way swells brightest, hiding a compact six-star dipper inside the cosmic glow.',
  },
  'かんむり座のU字（ベガとアークトゥルスの間）': {
    name: 'Northern Crown (Between Vega & Arcturus)',
    desc: 'Midway between orange Arcturus and blue-white Vega, a delicate U-shaped arc of stars led by 2nd-magnitude Gemma.',
  },
  'へびつかい座の大きな五角形': {
    name: 'Ophiuchus’s Broad Pentagon',
    desc: 'A wide five-sided star ring rising directly north of red Antares along the western edge of the summer Milky Way.',
  },
  'ペガススの大四辺形（秋の四辺形）': {
    name: 'Great Square of Pegasus',
    desc: 'Four 2nd–3rd magnitude stars enclosing a remarkably empty square in the dark northern autumn sky.',
  },
  'フォーマルハウト（秋の南天のひとつ星）': {
    name: 'Fomalhaut (Lonely Autumn Star)',
    desc: 'Follow the western edge of Pegasus’s Square straight south to find bright white Fomalhaut shining alone in dark southern skies.',
  },
  'アンドロメダ銀河を探す（カシオペヤの矢印）': {
    name: 'Spotting the Andromeda Galaxy',
    desc: 'Follow the sharper V of Cassiopeia’s W to a faint, misty oval cloud of starlight just north of Andromeda’s star chain.',
  },
  'みなみじゅうじ座（南十字と天の南極）': {
    name: 'Southern Cross & South Celestial Pole',
    desc: 'Four bright blue-white and orange stars forming a sharp cross in the southern Milky Way; extend its long axis 4.5× south toward the pole.',
  },
  'ケンタウルス座α・β（南十字の指極星）': {
    name: 'Alpha & Beta Centauri (The Pointers)',
    desc: 'A blazing yellow-white and blue-white 1st-magnitude pair just east of Crux, pointing straight toward the Southern Cross.',
  },
  'カノープス（シリウスの真南の灯台）': {
    name: 'Canopus (Southern Lighthouse)',
    desc: 'Far south of Sirius, the second-brightest star in the entire sky shining pure white above the curving stars of Carina.',
  },
  'アケルナルと大マゼラン雲': {
    name: 'Achernar & Large Magellanic Cloud',
    desc: 'Blue-white 1st-magnitude Achernar paired with the misty rounded cloud of the Large Magellanic Cloud near the southern pole.',
  },

  // ================= MOON_TERRAFORMED_LANDMARKS (26) =================
  '嵐の大洋（西の青い大海洋）': {
    name: 'Ocean of Storms (Western Blue Ocean)',
    desc: 'The Moon’s largest deep-blue ocean filling the western near side, framed by lush green coasts and scattered islands.',
  },
  '雨の海と緑のアペニン山脈': {
    name: 'Sea of Rains & Green Apennines',
    desc: 'A vast round blue inland sea in the northwest bordered along its southeast shore by a curving green-and-ochre mountain arc.',
  },
  '晴れの海（正円の青い内海）': {
    name: 'Sea of Serenity (Circular Blue Sea)',
    desc: 'A deep-blue, near-perfectly circular inland sea east of Mare Imbrium, rimmed by smooth emerald coastlines.',
  },
  '静かの海（東の青い多島海）': {
    name: 'Sea of Tranquility (Eastern Archipelago)',
    desc: 'A blue inland sea just northeast of the equator linked by a narrow strait to Serenity, indented with green coves.',
  },
  '危機の海（孤立した丸い青い湖）': {
    name: 'Sea of Crises (Isolated Blue Lake)',
    desc: 'An unmistakable deep-blue oval lake gleaming in isolation amid the ochre highlands near the eastern limb.',
  },
  'コペルニクス環状島': {
    name: 'Copernicus Ring Island',
    desc: 'A dramatic ring-shaped green crater island with radiating mountain ridges rising along the eastern edge of Oceanus Procellarum.',
  },
  'ティコ雪嶺クレーター': {
    name: 'Tycho Snow-Ray Crater',
    desc: 'A striking southern highland peak sending crisp snow-white radiating ridges outward in every direction.',
  },
  '豊かの海（東の入り組んだ内海）': {
    name: 'Sea of Fertility (Eastern Sea)',
    desc: 'A tall blue sea southeast of Tranquility bordered by intricate green peninsulas and scattered coastal islets.',
  },
  '神酒の海（南東の丸い入海）': {
    name: 'Sea of Nectar (Southeastern Bay)',
    desc: 'A compact, rounded blue bay south of Tranquility lined along its western shore by green crater rims.',
  },
  '雲の海（南西の青い海域）': {
    name: 'Sea of Clouds (Southwestern Sea)',
    desc: 'A sweeping blue sea southeast of Oceanus Procellarum dotted with small islands along gentle green shores.',
  },
  '湿りの海（南西の円形湾）': {
    name: 'Sea of Moisture (Circular Gulf)',
    desc: 'A neat, compact circular blue bay tucked into southwestern Oceanus Procellarum, ringed by green hills.',
  },
  '氷の海（北岸の細長い海峡帯）': {
    name: 'Sea of Cold (Northern Strait)',
    desc: 'A long east–west blue strait and green lowland belt separating the northern seas from the white polar ice cap.',
  },
  '虹の入江（北西の半円湾）': {
    name: 'Bay of Rainbows (Semicircular Cove)',
    desc: 'A graceful semicircular blue cove carved into northwestern Mare Imbrium beneath curving green-and-brown mountains.',
  },
  'プラトー火口湖': {
    name: 'Plato Crater Lake',
    desc: 'A neat circular blue caldera lake perched on the green land bridge between Mare Imbrium and Mare Frigoris.',
  },
  'アリスタルコス白嶺': {
    name: 'Aristarchus White Peak',
    desc: 'A bright white highland summit rising from the blue Ocean of Storms with radiating green-and-white ridges.',
  },
  'グリマルディ湖': {
    name: 'Lake Grimaldi',
    desc: 'A small, vivid blue oval lake nestled like a water droplet in the ochre western highlands just south of the equator.',
  },
  'クラヴィウス緑の盆地': {
    name: 'Clavius Green Basin',
    desc: 'A vast circular basin in the southern highlands south of Tycho filled with emerald valleys and an arc of smaller craters.',
  },
  'オリエンタレ環状海盆': {
    name: 'Orientale Concentric Basin',
    desc: 'A colossal bullseye-like basin straddling the western limb, where green valleys and ochre mountain rings alternate.',
  },
  '南極エイトケン緑の湖水盆地': {
    name: 'South Pole–Aitken Lake Basin',
    desc: 'A massive green grassland and lake-studded basin covering the southern far side, contrasting sharply with ochre highlands.',
  },
  'モスクワの海（裏側の青い円形湖）': {
    name: 'Sea of Moscow (Far-Side Blue Lake)',
    desc: 'A solitary green-rimmed circular blue lake standing out unmistakably in the ochre highlands of the northern far side.',
  },
  'ジオルダーノ・ブルーノ白条山': {
    name: 'Giordano Bruno White-Ray Peak',
    desc: 'A bright far-side summit northeast of Mare Crisium radiating crisp snow-white ridges like a star.',
  },
  'ツィオルコフスキー中央島湖': {
    name: 'Tsiolkovskiy Central-Island Lake',
    desc: 'A circular blue crater lake in the southeastern far side crowned by a green-and-brown island mountain right in its center.',
  },
  'アポロ湖盆': {
    name: 'Apollo Lake Basin',
    desc: 'A grand double-ringed basin on the northeastern rim of South Pole–Aitken cradling a crescent-shaped blue lake.',
  },
  'ペタヴィウス渓谷クレーター': {
    name: 'Petavius Valley Crater',
    desc: 'A large circular crater south of the blue Sea of Fertility featuring green rims and a central peak in ochre highlands.',
  },
  '北極氷冠（北の氷雪地帯）': {
    name: 'North Polar Ice Cap',
    desc: 'A pristine white ice cap covering the lunar North Pole, meeting green tundra and the blue Sea of Cold.',
  },
  '南極氷冠（南の氷雪地帯）': {
    name: 'South Polar Ice Cap',
    desc: 'A gleaming white ice sheet crowning the South Pole beside the green Aitken Basin and glacial blue lakes.',
  },

  // ================= EARTH_THERMOHALINE_LANDMARKS (26) =================
  'グリーンランド海（深層水の沈み込み域）': {
    name: 'Greenland Sea (Deep-Water Downwelling)',
    desc: 'Off northeastern Greenland at the Arctic rim, where the cooling magenta surface current spirals down into the abyss to launch the deep conveyor.',
  },
  'ラブラドル海（北大西洋の沈み込み域）': {
    name: 'Labrador Sea (North Atlantic Downwelling)',
    desc: 'Between southwestern Greenland and Canada, where a violet branch plunges into a blue vortex and merges into the southward deep current.',
  },
  'ウェッデル海（南極底層水の沈み込み域）': {
    name: 'Weddell Sea (Antarctic Bottom Water Sink)',
    desc: 'A broad bay east of the Antarctic Peninsula where an icy cyan vortex forms the densest bottom water on Earth.',
  },
  '北太平洋湧昇域（アラスカ湾沖）': {
    name: 'North Pacific Upwelling (Off Gulf of Alaska)',
    desc: 'South of Alaska in the North Pacific, where the northward blue deep current rises in a glowing ring and warms into the orange surface return.',
  },
  '北部インド洋湧昇域（アラビア海）': {
    name: 'Northern Indian Ocean Upwelling (Arabian Sea)',
    desc: 'Between Arabia and India, where the cyan deep branch wells up in a luminous plume and turns back south as a warm orange-red surface stream.',
  },
  'ベンガル湾湧昇域（東部インド洋）': {
    name: 'Bay of Bengal Upwelling (Eastern Indian Ocean)',
    desc: 'East of the Indian Peninsula, where a slender blue deep branch rises to the surface and rejoins the warm Indian Ocean flow.',
  },
  '東部赤道太平洋湧昇域（ガラパゴス沖）': {
    name: 'Eastern Equatorial Pacific Upwelling',
    desc: 'Right on the equator west of South America, where cold blue deep water rises and launches a westward orange equatorial surface current.',
  },
  'メキシコ湾流（ガルフストリーム）': {
    name: 'Gulf Stream (Warm Surface Current)',
    desc: 'A bold crimson-to-orange surface ribbon surging northeast from the Florida Straits along the eastern coast of North America.',
  },
  '北大西洋海流・ノルウェー海流': {
    name: 'North Atlantic & Norwegian Current',
    desc: 'Sweeping between Iceland and Britain toward northern Europe, shifting from bright coral red to cool magenta-violet as it loses heat.',
  },
  'カリブ海・メキシコ湾ループ海流': {
    name: 'Caribbean & Gulf of Mexico Loop',
    desc: 'A vivid red warm ribbon threading past the gray Caribbean islands and making a tight U-turn through the Gulf of Mexico.',
  },
  '南大西洋の表層暖流（北西縦断ルート）': {
    name: 'South Atlantic Warm Surface Return',
    desc: 'A straight diagonal red band slicing northwest from southwestern Africa toward South America, crossing over the blue deep flow.',
  },
  '喜望峰・アガラス海流': {
    name: 'Cape of Good Hope & Agulhas Current',
    desc: 'A bright crimson surface current sweeping tightly around Africa’s gray southern tip, carrying warm Indian Ocean water into the Atlantic.',
  },
  'インド洋の表層暖流（マダガスカル沖）': {
    name: 'Indian Ocean Warm Current (Off Madagascar)',
    desc: 'A bold red surface band gliding west just south of Madagascar, fed by the warm return stream descending from the Arabian Sea.',
  },
  'インドネシア通過流（熱塩の要所）': {
    name: 'Indonesian Throughflow',
    desc: 'Warm orange-to-red Pacific currents threading between the gray islands of Southeast Asia and northwestern Australia into the Indian Ocean.',
  },
  '黒潮・北西太平洋の暖流ループ': {
    name: 'Kuroshio & NW Pacific Warm Loop',
    desc: 'A sweeping orange surface arc curving northeast past the gray Japanese archipelago toward the North Pacific upwelling zone.',
  },
  '北太平洋の表層暖流（大回り環流）': {
    name: 'North Pacific Surface Gyre Return',
    desc: 'A wide amber-orange ribbon sweeping south from the Alaskan upwelling off western North America before curving west across the Pacific.',
  },
  '中央太平洋の表層・深層クロス海域': {
    name: 'Central Pacific Over-Under Crossing',
    desc: 'In the central Pacific near Hawaii, where the westward orange surface stream crosses cleanly above the northward cyan deep branch.',
  },
  '北大西洋深層水（西岸境界流）': {
    name: 'North Atlantic Deep Water (Western Boundary)',
    desc: 'A deep sapphire ribbon flowing south along the western Atlantic seabed, ducking directly beneath the red Gulf Stream.',
  },
  '大西洋赤道域の立体交差（表層×深層）': {
    name: 'Equatorial Atlantic Conveyor Crossing',
    desc: 'Off northeastern Brazil near the equator, where the northwest red surface ribbon passes crisply over the southward blue deep current.',
  },
  '南大西洋深層流・ブラジル沖合流帯': {
    name: 'South Atlantic Deep Flow & Brazil Confluence',
    desc: 'Off eastern South America, where the southward blue-cyan deep conveyor runs alongside a warming surface branch rising from Drake Passage.',
  },
  'ドレーク海峡（南極周回流の狭窄部）': {
    name: 'Drake Passage (Circumpolar Bottleneck)',
    desc: 'The narrow gateway between southern South America and the Antarctic Peninsula where the bright cyan Antarctic Circumpolar Current funnels east.',
  },
  '南極周回流（大西洋・アフリカ南沖）': {
    name: 'Antarctic Circumpolar Current (South Atlantic)',
    desc: 'A massive eastward blue ring encircling Antarctica, uniting North Atlantic Deep Water with newly sunk Weddell Sea bottom water.',
  },
  '南極周回流（インド洋分岐点）': {
    name: 'Antarctic Circumpolar Current (Indian Fork)',
    desc: 'South of the Indian Ocean, where two blue deep-water branches peel northward from the eastward circumpolar ring toward India.',
  },
  '南極周回流（オーストラリア・NZ南沖）': {
    name: 'Antarctic Circumpolar Current (Southern Ocean)',
    desc: 'A luminous cyan band sweeping east below Australia and New Zealand, joined by cold bottom water flowing north from the Ross Sea.',
  },
  'インド洋の深層流・表層流クロス海域': {
    name: 'Indian Ocean Deep–Surface Crossing',
    desc: 'In the central Indian Ocean, where the westward crimson surface conveyor passes squarely above the northward blue deep current.',
  },
  '南太平洋の深層北上流（ニュージーランド東沖）': {
    name: 'South Pacific Deep Northward Trunk',
    desc: 'A long, bright cyan deep-water highway running almost due north along the Date Line east of New Zealand toward the North Pacific.',
  },

  // ================= EARTH_ANTIQUE2_LANDMARKS (26) =================
  'タヒチ（ポリネシア拡散・クック探検の拠点）': {
    name: 'Tahiti (Polynesian & Cook Crossroads)',
    desc: 'Hub of the South Pacific where dotted Polynesian tracks radiate to Hawaii, New Zealand, and Easter Island, intersecting Cook’s and Beagle’s ink routes.',
  },
  'ハワイ諸島（ポリネシア北端・クック第3回航海）': {
    name: 'Hawaii (Polynesian Apex & Cook’s 3rd Voyage)',
    desc: 'Mid-North Pacific waypoint where the northward dotted Polynesian line meets Cook’s long-dashed track heading toward Alaska.',
  },
  'イースター島（ポリネシア・トライアングル東端）': {
    name: 'Easter Island (Polynesian Triangle East)',
    desc: 'A solitary inked port ring in the vast eastern South Pacific marking the easternmost reach of the dotted Polynesian voyaging line from Tahiti.',
  },
  'アオテアロア・ニュージーランド（ポリネシア南西端）': {
    name: 'Aotearoa / New Zealand (SW Pacific Track)',
    desc: 'At the southwestern corner of the Polynesian Triangle, where dotted Polynesian tracks meet Cook’s long-dashed coastal survey lines.',
  },
  'アイスランド・グリーンランド（ヴァイキング北大西洋航路）': {
    name: 'Iceland & Greenland (Viking North Atlantic)',
    desc: 'Short-dashed black ink curves stepping westward from Norway across Iceland to southern Greenland along the medieval Norse sea road.',
  },
  'ヴィンランド・ニューファンドランド島（ヴァイキング到達点）': {
    name: 'Vinland / Newfoundland (Norse Western Limit)',
    desc: 'An inked port ring on northeastern North America where the short-dashed Viking track descending from Greenland reaches the New World.',
  },
  'カナダ北極諸島（北西航路）': {
    name: 'Canadian Arctic (Northwest Passage)',
    desc: 'A fine dot-dash black ink line threading westward through the narrow icy channels of the Canadian Arctic Archipelago.',
  },
  'チェリュスキン岬（北東航路・ヴェガ号）': {
    name: 'Cape Chelyuskin (Northeast Passage)',
    desc: 'Hugging Eurasia’s northernmost cape, a delicate dot-dash ink line tracing the Vega’s pioneering transit along the Siberian Arctic coast.',
  },
  'ベーリング海峡（北極両航路とクック航路の合流点）': {
    name: 'Bering Strait (Arctic & Pacific Junction)',
    desc: 'The narrow gateway between Asia and Alaska where both dot-dash Arctic Passages converge with Cook’s long-dashed North Pacific track.',
  },
  '福建・南シナ海（鄭和の大航海・起点）': {
    name: 'Fujian & South China Sea (Zheng He Origin)',
    desc: 'An inked port ring on China’s southeastern coast launching the dot-dash track of Zheng He’s Treasure Fleet southwest toward Malacca.',
  },
  'マラッカ海峡・スリランカ沖（鄭和の宝船航路）': {
    name: 'Strait of Malacca & Sri Lanka (Treasure Fleet)',
    desc: 'A crisp dot-dash ink line threading the narrow strait between Malaya and Sumatra before sweeping west across the northern Indian Ocean.',
  },
  'カリカット・ホルムズ海峡（鄭和＆ガマ交差域）': {
    name: 'Calicut & Hormuz (Zheng He & da Gama)',
    desc: 'On India’s Malabar Coast, where Zheng He’s dot-dash route (branching to Hormuz and Aden) meets Vasco da Gama’s solid ink line from Africa.',
  },
  'マリンディ・モザンビーク海峡（東アフリカ航路）': {
    name: 'Malindi & Mozambique Channel (East Africa)',
    desc: 'Along Africa’s eastern shore, where Zheng He’s southward dot-dash fleet track links up with da Gama’s solid line rounding the Cape.',
  },
  'リスボン・セビリア（大西洋探検の出帆拠点）': {
    name: 'Lisbon & Seville (Atlantic Departure Hub)',
    desc: 'Twin inked rings on the Iberian coast where fine solid and dashed lines fan outward across the Atlantic—origins of Columbus, da Gama, and Magellan.',
  },
  'サン・サルバドル島（コロンブス大西洋横断）': {
    name: 'San Salvador (Columbus Transatlantic Loop)',
    desc: 'At the northern rim of the Caribbean, where a fine solid ink curve from Spain turns back northeast via the Azores to form a clean Atlantic loop.',
  },
  '喜望峰（大西洋・インド洋の航路結節点）': {
    name: 'Cape of Good Hope (Grand Ocean Junction)',
    desc: 'At Africa’s southern tip, where the solid tracks of da Gama and Magellan converge with the Beagle’s dashed route between two oceans.',
  },
  'マゼラン海峡（世界初周航の突破口）': {
    name: 'Strait of Magellan (First Circumnavigation)',
    desc: 'A crisp solid black line piercing the jagged southern tip of South America before sweeping boldly northwest across the open Pacific.',
  },
  'セブ島・モルッカ諸島（マゼラン艦隊の太平洋横断終点）': {
    name: 'Cebu & Maluku Islands (Magellan’s Crossing)',
    desc: 'Where Magellan’s long diagonal solid Pacific line threads through the Philippines and Spice Islands on its way into the Indian Ocean.',
  },
  'ボタニー湾・トレス海峡（クックの豪州東岸探検）': {
    name: 'Botany Bay & Torres Strait (Cook’s Australia)',
    desc: 'A fine long-dashed ink curve tracing Australia’s entire eastern coast northward before slipping through the strait below New Guinea.',
  },
  'アラスカ湾・北東太平洋（クック第3回航海）': {
    name: 'Gulf of Alaska (Cook’s Third Voyage)',
    desc: 'A sweeping long-dashed curve arching northeast from Hawaii along North America’s rugged coast toward the Bering Strait.',
  },
  'ガラパゴス諸島（ビーグル号・ダーウィンの航海）': {
    name: 'Galápagos Islands (HMS Beagle Voyage)',
    desc: 'Right on the equator off South America, where the Beagle’s short-dashed track pauses at an inked ring before crossing straight to Tahiti.',
  },
  'マリアナ海溝・チャレンジャー海淵（チャレンジャー号）': {
    name: 'Mariana Trench (Challenger Deep)',
    desc: 'An inked circle in the western Pacific along HMS Challenger’s fine dotted scientific track on its passage north toward Yokohama.',
  },
  '横浜・北太平洋横断（チャレンジャー号の調査航路）': {
    name: 'Yokohama & North Pacific (HMS Challenger)',
    desc: 'From an inked port ring on Japan’s east coast, Challenger’s fine dotted track sweeps in a grand arc across the Date Line to Hawaii.',
  },
  'ケルゲレン諸島・南氷洋（チャレンジャー号の南極圏調査）': {
    name: 'Kerguelen & Southern Ocean (HMS Challenger)',
    desc: 'Deep in the southern Indian Ocean, where Challenger’s dotted line dips sharply to the Antarctic rim before turning back toward Australia.',
  },
  'クジラ湾・ロス海（アムンゼン南極探検航路）': {
    name: 'Bay of Whales & Ross Sea (Amundsen’s Fram)',
    desc: 'A bold long-dashed track plunging due south from New Zealand deep into the Ross Sea—the maritime approach to the first South Pole expedition.',
  },
  'ウェッデル海・サウスジョージア島（シャクルトン生還航路）': {
    name: 'Weddell Sea & South Georgia (Shackleton)',
    desc: 'A distinctive long-dashed triangular loop dipping into the icy Weddell Sea and returning via Elephant Island to the port ring at South Georgia.',
  },

  // ================= EARTH_ICEAGE_LANDMARKS (18) =================
  'ローレンタイド氷床（北米大陸）': {
    name: 'Laurentide Ice Sheet (North America)',
    desc: 'The largest ice dome of the Last Glacial Maximum, blanketing Hudson Bay, Canada, and the Great Lakes in kilometers of white ice.',
  },
  'コルディレラ氷床（北米西岸）': {
    name: 'Cordilleran Ice Sheet (Western North America)',
    desc: 'A massive mountain ice sheet spanning British Columbia and southern Alaska, merging eastward into the Laurentide Ice Sheet.',
  },
  'ベーリンジア陸橋（シベリア〜アラスカ）': {
    name: 'Beringia Land Bridge (Siberia–Alaska)',
    desc: 'With sea levels ~120 m lower, the exposed Bering Strait forms a broad ice-free tundra bridge connecting Eurasia and North America.',
  },
  'フェノスカンジア氷床（北欧・バルト海）': {
    name: 'Fennoscandian Ice Sheet (Northern Europe)',
    desc: 'A thick white glacial dome covering Scandinavia, the Baltic basin, and northern Britain across northern Europe.',
  },
  'バレンツ・カラ氷床（北極圏ユーラシア）': {
    name: 'Barents–Kara Ice Sheet (Eurasian Arctic)',
    desc: 'A vast marine-based ice sheet extending across the shallow Arctic shelves north of Eurasia, fused with the Fennoscandian dome.',
  },
  'ドッガーランド（北海陸橋・ブリテン諸島）': {
    name: 'Doggerland (North Sea Land Bridge)',
    desc: 'Exposed by lower glacial sea levels, the dry North Sea and English Channel form a broad plain uniting Britain with mainland Europe.',
  },
  'アルプス氷冠（中央ヨーロッパ）': {
    name: 'Alpine Ice Cap (Central Europe)',
    desc: 'A bright white mountain ice cap crowning the Alps, standing out clearly amid the cool, dry glacial steppe of central Europe.',
  },
  'スンダランド（東南アジア大陸棚）': {
    name: 'Sundaland (Southeast Asian Shelf)',
    desc: 'Lower sea levels unite the Malay Peninsula, Sumatra, Java, and Borneo into one lush, green equatorial subcontinent.',
  },
  'サフル大陸（オーストラリア〜ニューギニア）': {
    name: 'Sahul Continent (Australia–New Guinea)',
    desc: 'With the Arafura Sea and Torres Strait exposed as dry plains, Australia and New Guinea merge into a single vast southern landmass.',
  },
  'バス海峡陸橋（タスマニア接続）': {
    name: 'Bassian Plain (Tasmania Land Bridge)',
    desc: 'A wide exposed shelf at the southeastern tip of Sahul linking Tasmania directly to mainland Australia.',
  },
  '黄海・東シナ海大平原': {
    name: 'Yellow & East China Sea Plain',
    desc: 'The shallow seas between China and Korea lie completely exposed, pushing East Asia’s coastline far out into the Pacific.',
  },
  '宗谷・間宮陸橋（北海道〜大陸）': {
    name: 'Sakhalin–Hokkaido Land Bridge',
    desc: 'Exposed northern straits join Hokkaido and Sakhalin to Siberia, leaving the Sea of Japan nearly enclosed.',
  },
  'ペルシャ湾乾燥渓谷（メソポタミア延長）': {
    name: 'Exposed Persian Gulf Valley',
    desc: 'The entire Persian Gulf is dry land, extending the Tigris–Euphrates river valley between Arabia and the Iranian Plateau.',
  },
  'チベット・ヒマラヤ氷河域': {
    name: 'Tibetan & Himalayan Glaciers',
    desc: 'Expanded high-altitude white ice fields crowning the Himalayas and Tibetan Plateau across arid glacial Central Asia.',
  },
  'パタゴニア氷床・大陸棚': {
    name: 'Patagonian Ice Sheet & Shelf',
    desc: 'A long white glacial ribbon down the southern Andes paired with a vastly widened Atlantic shelf reaching the Falkland Islands.',
  },
  'ユーラシア・マンモスステップ': {
    name: 'Eurasian Mammoth Steppe',
    desc: 'An immense, cold, dry grassland stretching across ice-free Siberia—the signature Ice Age habitat of woolly mammoths.',
  },
  'グリーンランド氷床・北大西洋海氷帯': {
    name: 'Greenland Ice Sheet & North Atlantic Sea Ice',
    desc: 'A thickened Greenland Ice Sheet flanked by a wide fractured fringe of cold glacial sea ice across the North Atlantic.',
  },
  '拡大した南極氷床・海氷縁': {
    name: 'Expanded Antarctic Ice Sheet & Sea Ice',
    desc: 'An enlarged Antarctic Ice Sheet reaching the continental shelf edge, encircled by a broad ring of Southern Ocean pack ice.',
  },
  // ================= EARTH_ICEFREE_LANDMARKS (13) =================
  '氷解したグリーンランド内海': {
    name: 'Ice-Free Greenland & Central Sea',
    desc: 'With its ice sheet completely melted, Greenland reveals green coastal highlands surrounding a vast central inland sea in its depressed bedrock basin.',
  },
  '緑と岩肌の東南極大陸': {
    name: 'Green & Rocky East Antarctica',
    desc: 'Freed from kilometers of glacial ice, East Antarctica emerges as a rugged continent of mossy coastal plains and exposed mountain ranges.',
  },
  '西南極多島海（アーキペラゴ）': {
    name: 'West Antarctic Archipelago',
    desc: 'Because much of West Antarctica’s bedrock lies below sea level, melting its ice transforms Marie Byrd Land and the Peninsula into an island chain.',
  },
  '水没したフロリダとミシシッピ内海': {
    name: 'Submerged Florida & Mississippi Embayment',
    desc: 'A ~65–70 m sea-level rise completely submerges Florida and the U.S. Atlantic–Gulf coastal plain, driving a deep inland sea up the Mississippi valley.',
  },
  'アマゾン内海（南米低地）': {
    name: 'Amazon Inland Sea',
    desc: 'Rising Atlantic waters flood deep into the low-lying Amazon Basin, turning the heart of South America into a vast tropical inland sea.',
  },
  'ラプラタ湾・パラナ内海': {
    name: 'Río de la Plata & Paraná Gulf',
    desc: 'Flooded lowlands across Uruguay, Buenos Aires, and the Paraná valley carve a deep saltwater gulf into southeastern South America.',
  },
  '水没した北欧・北海沿岸低地': {
    name: 'Flooded Northern European Plain',
    desc: 'The Netherlands, Denmark, London, and the northern German and Polish lowlands lie submerged beneath an expanded North and Baltic Sea.',
  },
  '黒海・カスピ海・アラル大内海': {
    name: 'Merged Black–Caspian–Aral Sea',
    desc: 'Rising waters link the Black Sea across the steppe to an expanded Caspian and Aral basin, forming a huge inland sea across western Eurasia.',
  },
  '西シベリア内海（オビ湾拡大）': {
    name: 'West Siberian Inland Gulf',
    desc: 'Arctic waters from the Kara Sea push far southward across the flat Ob lowlands, deeply indenting northern Siberia.',
  },
  '水没したバングラデシュ・ガンジスデルタ': {
    name: 'Submerged Bangladesh & Ganges Delta',
    desc: 'Nearly all of Bangladesh and the low-lying Ganges–Brahmaputra delta disappear beneath an expanded Bay of Bengal.',
  },
  '華北平原内海と山東島': {
    name: 'Flooded North China Plain & Shandong Island',
    desc: 'Eastern China’s vast coastal plains around Beijing and Shanghai are flooded, leaving the highlands of Shandong as a standalone island.',
  },
  'メコン・チャオプラヤ水没低地': {
    name: 'Flooded Mekong & Chao Phraya Deltas',
    desc: 'Lowland river deltas across Bangkok, Cambodia, and southern Vietnam submerge beneath the South China Sea and Gulf of Thailand.',
  },
  'オーストラリア中央内海（エア湖盆地）': {
    name: 'Central Australian Inland Sea (Lake Eyre)',
    desc: 'Seawater spills into the below-sea-level Lake Eyre Basin, creating a vivid blue inland sea in the heart of arid Australia.',
  },
};

export function getLocalizedLandmark(
  lm: GlobeLandmark,
  lang: Language,
): LocalizedLandmarkText {
  if (lang === 'en') {
    const en = LANDMARK_EN_BY_JA_NAME[lm.name];
    if (en) return en;
  }
  return { name: lm.name, desc: lm.desc };
}
