import type { Language } from './i18n';
import type { GlobeLandmark } from './landmarks';
import type { GlobeVariation } from './types';
import { LANDMARK_FR_PART1 } from './landmarksFrPart1';
import { LANDMARK_FR_PART2 } from './landmarksFrPart2';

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
    desc: 'The largest dark-gray expanse filling the western near side; unlike Mars’s highland “seas,” LOLA confirms it is genuinely a low basalt basin dotted with bright ray craters.',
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
    desc: 'A bullseye-like multi-ring basin on the western limb; though named “Eastern Sea,” LOLA shows only its small dark center is low while its outer rings tower kilometers high as mountains.',
  },
  '南極エイトケン盆地': {
    name: 'South Pole–Aitken Basin',
    desc: 'A vast far-side depression—never called a “Mare” and far brighter than near-side maria in standard view, yet LOLA reveals it is the deepest, largest lowland on the Moon (~-8.5 km).',
  },
  'モスクワの海': {
    name: 'Sea of Moscow (Mare Moscoviense)',
    desc: 'A rare, sharply defined dark circular plain in the bright northern far-side highlands—one of the few spots where thick far-side crust drops to genuinely low LOLA elevation.',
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
    desc: 'A blazingly bright white pinpoint with pale rays inside dark Oceanus Procellarum; LOLA shows it sits atop an elevated plateau rising ~2 km above the surrounding low mare.',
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
    desc: 'A huge double-ringed basin on the northeastern rim of South Pole–Aitken; only thin arcs look dark in standard view, yet LOLA shows its floor sits deeply depressed.',
  },
  'ヘルツシュプルング盆地': {
    name: 'Hertzsprung Basin',
    desc: 'A vast double-ring impact basin near the western far-side equator; despite its size, the thick far-side crust keeps its LOLA elevation well above the lunar datum.',
  },
  'コロリョフ・クレーター': {
    name: 'Korolev Crater',
    desc: 'A large double-rimmed crater in the bright western far-side highlands; though it looks like a deep bowl, LOLA places its floor high above the lunar datum atop the farside crest.',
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
    desc: 'A strikingly bright oval basin amid dark southern highlands—deceptively bright with dust, yet MOLA reveals it is Mars’s deepest depression (~-8 km).',
  },
  'シルチス大台地': {
    name: 'Syrtis Major Planum',
    desc: 'A bold dark purplish-brown triangular wedge north of Hellas; early observers mistook it for a sea (“Hourglass Sea”), yet MOLA proves it is an elevated volcanic shield.',
  },
  'エリシウム山': {
    name: 'Elysium Mons',
    desc: 'A rounded volcanic rise in the bright orange eastern plains; though dust makes surrounding Elysium Planitia look desert-bright, MOLA shows it sits in the low northern plains.',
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
    desc: 'A bright, rounded southern basin encircled by crater rims; though dust and frost make it glow brightly, MOLA shows it drops ~5 km deep below the surrounding highlands.',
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
    desc: 'A bright orange fan-shaped plain opening north from Valles Marineris into dark Acidalia; despite its bright dust, MOLA shows it is a deep lowland (-3.5 to -4 km).',
  },
  'イシディス平原': {
    name: 'Isidis Planitia',
    desc: 'A bright circular basin right beside dark Syrtis Major—reversing their visual contrast, MOLA shows dark Syrtis is highland while bright Isidis is a deep lowland (~-3.8 km).',
  },
  'アマゾニス平原': {
    name: 'Amazonis Planitia',
    desc: 'A remarkably flat, bright orange desert west of Olympus Mons; bright dust hides the fact that MOLA places it among Mars’s lowest northern lowlands (-3.5 to -4 km).',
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
    desc: 'An intricate zone of dark patches and outflow channels east of Valles Marineris; dark basalt to its south was classically named “Mare Erythraeum,” yet MOLA proves it is highland.',
  },
  'サバ大陸': {
    name: 'Terra Sabaea',
    desc: 'A dark purplish-brown basalt belt extending west from Syrtis Major; though dark albedo once led observers to imagine a sea, MOLA confirms it is elevated southern highland.',
  },
  'キンメリア大陸': {
    name: 'Terra Cimmeria',
    desc: 'A heavily cratered dark highland band across the eastern southern hemisphere; classically dubbed “Mare Cimmerium” for its dark basalt, yet MOLA reveals high terrain (+1 to +3 km).',
  },
  'シレヌム大陸': {
    name: 'Terra Sirenum',
    desc: 'A dark highland belt southwest of Tharsis; its dark northern margin was classically named “Mare Sirenum,” contradicting MOLA data showing +1 to +3 km highland elevation.',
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
    desc: 'A sharp-rimmed crater in dark highlands northwest of bright Hellas; like dark “Mare Tyrrhenum” northeast of Hellas, its dark basalt belies its high MOLA elevation.',
  },
  'マレ・アウストラレ': {
    name: 'Mare Australe',
    desc: 'A dark, densely cratered polar highland ring around the South Polar Cap; despite its classical name meaning “Southern Sea,” MOLA shows it is elevated highland terrain.',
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

  // ================= MOON_TERRAFORMED_LANDMARKS (27) =================
  '嵐の大洋（西の青い大海洋）': {
    name: 'Ocean of Storms (Western Blue Ocean)',
    desc: 'The Moon’s largest deep-blue ocean; unlike Mars’s highland “seas,” LOLA confirms lunar maria are genuinely low basalt basins that flood naturally into lush-shored oceans.',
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
    desc: 'Though classically named “Eastern Sea” (Mare Orientale), LOLA elevation floods only its compact central core while its colossal concentric rings tower as green-and-ochre mountains.',
  },
  '南極エイトケン緑の湖水盆地': {
    name: 'South Pole–Aitken Inland Ocean',
    desc: 'Never called a “Mare” and pale in standard imagery, yet LOLA’s deepest lunar basin (~-8.5 km) floods into an immense deep-blue far-side ocean framed by lush green shores.',
  },
  'モスクワの海（裏側の青い円形湖）': {
    name: 'Sea of Moscow (Far-Side Blue Lake)',
    desc: 'One of the rare genuinely low LOLA basins on the thick far-side crust, living up to its “Mare” name as a solitary green-rimmed circular blue sea amid ochre highlands.',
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
    desc: 'Not named a “Mare,” yet its low LOLA floor inside South Pole–Aitken floods naturally into a crescent-shaped blue sea nestled between double mountain rings.',
  },
  'ペタヴィウス渓谷クレーター': {
    name: 'Petavius Valley Crater',
    desc: 'A large circular crater south of the blue Sea of Fertility featuring green rims and a central peak in ochre highlands.',
  },
  '縁の海（高地に留まる「縁の海」）': {
    name: 'Mare Marginis (Unflooded “Border Sea”)',
    desc: 'Named “Sea of the Edge” on the eastern limb, yet its LOLA elevation sits slightly above the -1.45 km sea level—remaining verdant coastal highland overlooking deep Mare Smythii.',
  },
  '北極氷冠（北の氷雪地帯）': {
    name: 'North Polar Ice Cap',
    desc: 'A pristine white ice cap covering the lunar North Pole, meeting green tundra and the blue Sea of Cold.',
  },
  '南極氷冠（南の氷雪地帯）': {
    name: 'South Polar Ice Cap',
    desc: 'A gleaming white ice sheet crowning the South Pole beside the green Aitken Basin and glacial blue lakes.',
  },

  // ================= MARS_TERRAFORMED_LANDMARKS (34) =================
  'オリンポス山（冠雪の巨大火山島）': {
    name: 'Olympus Mons (Snow-Capped Mega-Volcano)',
    desc: 'A colossal basaltic shield rising sheer from the northwestern Borealis Ocean; extreme lapse-rate cooling above +21 km MOLA elevation crowns its caldera in eternal snow.',
  },
  'マリネリス峡谷（深海フィヨルド海峡）': {
    name: 'Valles Marineris (Deep-Sea Fjord)',
    desc: 'At a -1.85 km MOLA sea level, ocean water floods this tectonic rift across Tharsis; sheer canyon walls leave almost no shelf, dropping straight into a navy fjord opening to Chryse Gulf.',
  },
  'タルシス三山（雪を戴く三連火山列）': {
    name: 'Tharsis Montes (Snow-Crowned Volcanic Chain)',
    desc: 'Three giant shield volcanoes aligned diagonally across the Tharsis Rise; their 14–18 km summits pierce the lapse-rate snowline above arid terracotta-and-basalt flanks.',
  },
  'アルバ・モンス（北へ張り出す緩傾斜半島）': {
    name: 'Alba Mons (Broad Northern Peninsula)',
    desc: 'A vast, gently sloping volcanic dome jutting north from Tharsis into the Borealis Ocean as a green peninsula fringed by broad turquoise continental shelves.',
  },
  'ヘラス海（南半球最大の深海内海）': {
    name: 'Hellas Sea (Deepest Southern Inland Sea)',
    desc: 'Dust-bright in standard view yet Mars’s deepest MOLA basin (~-8 km), Hellas floods into an immense navy inland sea whose lake-effect moisture nurtures a lush emerald shore.',
  },
  'シルチス大台地（暗色玄武岩の緑の岬）': {
    name: 'Syrtis Major (Verdant Basalt Promontory)',
    desc: 'Mistaken by early astronomers for an “Hourglass Sea” due to dark basalt, true MOLA data shows an elevated shield that stays dry land—greened by moisture from Isidis Gulf.',
  },
  'エリシウム山（東洋の冠雪火山半島）': {
    name: 'Elysium Mons (Snow-Capped Eastern Peninsula)',
    desc: 'The volcanic centerpiece of the Elysium Rise jutting into the eastern Borealis Ocean; maritime humidity cloaks its lower slopes in deep forest while its high peak bears rock and snow.',
  },
  'ゲール・クレーター（中央島を抱く沿岸湖）': {
    name: 'Gale Crater (Coastal Lake & Central Island)',
    desc: 'A preserved landmark crater along the hemispheric dichotomy boundary whose floor floods into a circular coastal lake with Mount Sharp rising as a central island.',
  },
  'ジェゼロ・クレーター（イシディス西岸の入江）': {
    name: 'Jezero Crater (Isidis Western Cove)',
    desc: 'An ancient river-delta crater on the western shore of Isidis Gulf; post-terraforming sea level connects it to the bay, creating a fertile green coastal inlet.',
  },
  '北極冠（プラヌム・ボレウム氷海）': {
    name: 'Planum Boreum (North Polar Ice Cap)',
    desc: 'A white polar ice cap sculpted with 3D spherical noise boundaries crowning the northern Borealis Ocean, contrasting crisply against the deep-blue polar sea.',
  },
  '南極冠（プラヌム・アウストラレ氷床）': {
    name: 'Planum Australe (South Polar Ice Sheet)',
    desc: 'An expansive white ice sheet atop the elevated southern polar plateau; high altitude and high latitude combine to extend ice further equatorward into subpolar tundra.',
  },
  'アルギュレ海（南西の円形内海）': {
    name: 'Argyre Sea (Southwestern Circular Inland Sea)',
    desc: 'Bright in standard albedo yet ~5 km deep in MOLA, Argyre floods into a striking circular inland sea—a green highland oasis contrasting with unflooded “Mare Erythraeum” to its north.',
  },
  'ユートピア海盆（東ボレアリス深海）': {
    name: 'Utopia Basin (Eastern Borealis Abyss)',
    desc: 'The vast eastern northern lowland floods into a deep cobalt-to-navy abyssal basin of the Borealis Ocean, where subtle shaded bathymetry textures the seafloor.',
  },
  'アキダリア海盆（北中央の広大な深海）': {
    name: 'Acidalia Basin (Central Northern Abyss)',
    desc: 'Lying at -4 to -5 km MOLA elevation northeast of Valles Marineris, this broad depression becomes the deep oceanic heart linking Chryse Gulf to the polar sea.',
  },
  'クリュセ湾（流出谷が注ぐ浅海湾）': {
    name: 'Chryse Gulf (Shallow Outflow Bay)',
    desc: 'A sweeping embayment receiving Valles Marineris, Kasei, and Ares outflow channels; gentle seafloor slopes produce wide, glowing turquoise continental shelves.',
  },
  'イシディス湾（シルチス東の円形海湾）': {
    name: 'Isidis Gulf (Circular Eastern Bay)',
    desc: 'A circular impact basin opening northeast into Utopia Sea, filling with turquoise-to-cobalt water and carving a crisp coastline beside Syrtis Major.',
  },
  'アマゾニス浅海（オリンポス西の海域）': {
    name: 'Amazonis Sea (Western Shallow Shelf)',
    desc: 'Bright orange desert in standard view yet deeply low in MOLA, these flat plains flood into the western Borealis Ocean with broad turquoise shelves bordering Medusae Fossae.',
  },
  'アラビア大陸（内陸乾燥帯を抱く大半島）': {
    name: 'Arabia Continent (Semi-Arid Heartland)',
    desc: 'A broad northern-hemisphere peninsula where maritime coasts grow lush and green while subtropical aridity preserves Martian ochre-and-terracotta plateaus inland.',
  },
  'ノクティス・ラビリントゥス（峡谷源流の迷宮高地）': {
    name: 'Noctis Labyrinthus (Rift Headwaters Plateau)',
    desc: 'A high-elevation maze of intersecting fractures at the western head of Valles Marineris; well above sea level, it forms dramatic headwater canyons dropping into the eastern fjord.',
  },
  'ソリス・プランム（タルシス南の乾燥高台）': {
    name: 'Solis Planum (Rain-Shadow Highland)',
    desc: 'A broad +4 to +6 km volcanic plateau south of Valles Marineris; Tharsis rain-shadow aridity and high altitude turn it into ochre steppe, terracotta desert, and exposed highland rock.',
  },
  'マルガリティフェル大陸（河川網が潤す緑の陸橋）': {
    name: 'Margaritifer Terra (Riparian Corridor)',
    desc: 'Crossed by meandering Ares and Uzboi–Ladon–Morava rivers; because “Mare Erythraeum” to its south is actually highland in MOLA, unbroken land bridges greened by river valleys stretch south.',
  },
  'サバ大陸（赤道南の緑とサバンナの帯）': {
    name: 'Terra Sabaea (Equatorial Savanna Belt)',
    desc: 'Equatorial highlands stretching west from Syrtis Major; far from both northern and southern seas, its interior transitions smoothly from green woodland to warm savanna.',
  },
  'キンメリア大陸（海にならなかった「キンメリアの海」）': {
    name: 'Terra Cimmeria (The “Sea” That Stayed Highland)',
    desc: 'Early astronomers mistook this dark basalt belt for an ocean (“Mare Cimmerium”), yet MOLA proves it sits +1 to +3 km high—staying green-and-ochre highlands even when terraformed.',
  },
  'シレヌム大陸（海にならなかった「シレヌム海」）': {
    name: 'Terra Sirenum (The “Sirenum Sea” Paradox)',
    desc: 'Classically dubbed “Mare Sirenum” for its dark albedo, this southwestern zone is actually elevated highland in MOLA data—never flooding into a sea, but remaining ochre plateau and steppe.',
  },
  'エリュトゥラー海（海にならなかった「紅海」高地）': {
    name: 'Mare Erythraeum (The Unflooded “Red Sea” Plateau)',
    desc: 'Southeast of Valles Marineris, dark basalt led early observers to name this the “Erythraean Sea”; true MOLA elevation proves it is high land, turning into a river-crossed green-and-ochre plateau.',
  },
  'ティレニア海（海にならなかった高地台地）': {
    name: 'Mare Tyrrhenum (The Highland “Tyrrhenian Sea”)',
    desc: 'Northeast of the Hellas Sea lies dark basalt classically named “Mare Tyrrhenum,” yet MOLA altimetry places it high above sea level—remaining verdant-and-terracotta highland after terraforming.',
  },
  'カセイ渓谷（北東へ曲がる大河口峡谷）': {
    name: 'Kasei Valles (Great Meandering Estuary)',
    desc: 'The massive curved outflow canyon northeast of Tharsis becomes a 3D domain-warped meandering river and estuary, carving a vivid green riparian ribbon into Chryse Gulf.',
  },
  'テンペ大陸（アキダリア西の緑の半島）': {
    name: 'Tempe Terra (Lush Western Peninsula)',
    desc: 'A fractured highland peninsula jutting into the Acidalia Basin; surrounded on three sides by the Borealis Ocean, maritime warmth cloaks it in rich temperate and boreal forests.',
  },
  'メドゥサエ・フォッサエ（赤道西端の多島海）': {
    name: 'Medusae Fossae (Equatorial Archipelago)',
    desc: 'Equatorial ridges straddling the -1.85 km shoreline undergo multi-octave 3D fractal coastal erosion, breaking into narrow green peninsulas and chains of coastal islands.',
  },
  'アルカディア海（西ボレアリス外洋）': {
    name: 'Arcadia Sea (Western Borealis Open Ocean)',
    desc: 'Smooth northwestern lowlands flood seamlessly across the ±180° meridian into Utopia Sea, completing a continuous global ocean belt around the northern hemisphere.',
  },
  'ヴァスティタス・ボレアリス（北半球のボレアリス大洋）': {
    name: 'Vastitas Borealis (Global Northern Ocean)',
    desc: 'Driven by Mars’s hemispheric crustal dichotomy, this vast circumpolar lowland floods into the Borealis Ocean—covering ~36% of the planet and encircling the North Polar Cap.',
  },
  'スキャパレリ・クレーター（アラビア南縁の環状盆地）': {
    name: 'Schiaparelli Crater (Preserved Highland Ring)',
    desc: 'Deliberately retained while fine crater noise is smoothed during terraforming, this 460 km ring stands out in crisp hillshade along Arabia’s southern savanna margin.',
  },
  'ホイヘンス・クレーター（ヘラス北西の高地環状地形）': {
    name: 'Huygens Crater (Highland Ring Northwest of Hellas)',
    desc: 'A preserved 450 km landmark crater northwest of the Hellas Sea, where inland-sea moisture and nearby watersheds paint its rim and floor in temperate green and ochre.',
  },
  'マレ・アウストラレ（海にならなかった「南の海」）': {
    name: 'Mare Australe (The “Southern Sea” That Isn’t)',
    desc: 'Named “Southern Sea” for its dark albedo in classical charts, MOLA reveals a high polar plateau; even after terraforming, no sea forms here—only subpolar tundra north of the South Polar Ice Sheet.',
  },

  // ================= EARTH_THERMOHALINE_LANDMARKS (26) =================
  'グリーンランド海（深層水の沈み込み域）': {
    name: 'Greenland Sea (Deep-Water Downwelling)',
    desc: 'In the deep-blue sea east of gray Greenland, bright white surface lines cool and hairpin into a dark-gray parallel deep ribbon—where chilled, saline Atlantic water sinks as North Atlantic Deep Water (NADW) to drive the AMOC.',
  },
  'ラブラドル海（北大西洋の沈み込み域）': {
    name: 'Labrador Sea (North Atlantic Downwelling)',
    desc: 'Between gray southwestern Greenland and Canada, a dark-gray parallel deep branch emerges from the deep-blue basin to join the southward trunk; intense winter cooling triggers deep convection that reinforces NADW.',
  },
  'ウェッデル海（南極底層水の沈み込み域）': {
    name: 'Weddell Sea (Antarctic Bottom Water Sink)',
    desc: 'From the deep-blue bay east of the gray Antarctic Peninsula, a dark-gray parallel deep ribbon extends northeast into the circumpolar belt—brine rejection during sea-ice formation creates ultra-dense Antarctic Bottom Water (AABW).',
  },
  '北太平洋湧昇域（アラスカ湾沖）': {
    name: 'North Pacific Upwelling (Off Gulf of Alaska)',
    desc: 'In cool blue-to-cyan water south of gray Alaska, the dark-gray deep ribbon rising from the Date Line turns into a sweeping clockwise bright white surface arc—marking where millennia-old deep water upwells and warms.',
  },
  '北部インド洋湧昇域（アラビア海）': {
    name: 'Northern Indian Ocean Upwelling (Arabian Sea)',
    desc: 'Over vivid crimson water between gray Arabia and India, the northward dark-gray deep ribbon makes a tight hairpin U-turn into bright white surface streamlines—cold abyssal water upwells, warms, and returns toward Africa.',
  },
  'ベンガル湾・東部インド洋暖水域': {
    name: 'Bay of Bengal & Eastern Indian Warm Pool',
    desc: 'A vivid crimson warm sea east of gray India and Sri Lanka with no deep-current bands; heavy monsoon rains and river runoff cap the surface with warm, low-salinity water that suppresses sinking and feeds westward return flows.',
  },
  '東部赤道太平洋湧昇域（ペルー沖冷舌）': {
    name: 'Eastern Equatorial Pacific Cold Tongue',
    desc: 'Directly west of gray South America on the equator, a cool cyan-blue cold tongue contrasts with the crimson equatorial belt and westward white arrows beside it—trade-wind upwelling lifts cool water that warms as it flows west.',
  },
  'メキシコ湾流（ガルフストリーム）': {
    name: 'Gulf Stream (Warm Western Boundary)',
    desc: 'Hugging gray North America’s east coast over vivid crimson water, bright white surface streamlines surge northeast beside and above the southward dark-gray deep ribbon—the warm upper limb carrying tropical heat and salt in the AMOC.',
  },
  '北大西洋海流・ノルウェー海流': {
    name: 'North Atlantic & Norwegian Current',
    desc: 'Between gray Iceland and Britain, bright white surface streamlines sweep northeast as ocean color cools from amber-orange to cyan and deep blue—releasing heat that warms Europe while densifying salty water for polar sinking.',
  },
  'カリブ海・メキシコ湾暖水プール': {
    name: 'Caribbean & Gulf of Mexico Warm Pool',
    desc: 'An intense crimson sea enclosed by gray Central America and Caribbean islands, launching the bright white streamlines off Florida—strong tropical sun and evaporation concentrate heat and salinity to power the Gulf Stream.',
  },
  '南大西洋の表層暖流（北西縦断ルート）': {
    name: 'South Atlantic Warm Surface Return',
    desc: 'A diagonal orange-red warm corridor with bright white parallel streamlines and northwestward arrows slicing between gray Africa and South America—carrying warm, salty Indian Ocean return water across the equator into the North Atlantic.',
  },
  '喜望峰・アガラス海流': {
    name: 'Cape of Good Hope & Agulhas Current',
    desc: 'Tracing the warm orange-yellow rim tightly around gray Africa’s southern tip, bright white streamlines curve into the South Atlantic—Agulhas leakage injects warm, salty Indian Ocean eddies vital for sustaining the AMOC.',
  },
  'インド洋の表層暖流（マダガスカル沖）': {
    name: 'Indian Ocean Warm Return (Off Madagascar)',
    desc: 'Just southeast of gray Madagascar over vivid crimson water, bright white parallel streamlines sweep southwest beside the northward dark-gray deep trunk—gathering Indonesian Throughflow and Arabian Sea return waters toward Africa.',
  },
  'インドネシア通過流（熱塩の要所）': {
    name: 'Indonesian Throughflow (Indo-Pacific Gate)',
    desc: 'Intense crimson water with westward white arrows threading between gray Indonesia and northwestern Australia—the sole low-latitude gateway transferring vast volumes of warm Pacific water into the Indian Ocean return limb.',
  },
  '黒潮・北西太平洋の暖流帯': {
    name: 'Kuroshio & NW Pacific Warm Belt',
    desc: 'East of gray Japan, vivid crimson-to-orange water with subtle white curved streamlines pushes northeast against the cool blue subpolar Pacific—exporting tropical heat, though lower Pacific salinity prevents deep-water sinking.',
  },
  '北太平洋の表層暖流（大回り環流）': {
    name: 'North Pacific Surface Gyre Return',
    desc: 'Off western North America, a broad bright white 5-line arc sweeps south and southwest across the cyan-to-orange gradient—carrying upwelled North Pacific water into the warming subtropical gyre bound for the western Pacific.',
  },
  '中央太平洋の表層・深層クロス海域': {
    name: 'Central Pacific Over–Under Crossing',
    desc: 'Near Hawaii over warm orange-red water, bright white surface lines glide west-southwest above the northward dark-gray deep trunk near the Date Line—highlighting the two-layer vertical conveyor of warm return over cold abyssal flow.',
  },
  '北大西洋深層水（西岸境界流）': {
    name: 'North Atlantic Deep Water (Western Boundary)',
    desc: 'East of Florida and the Bahamas over crimson-orange water, a bold dark-gray 5-line ribbon with southeastward arrows traces the Deep Western Boundary Current carrying newly sunk NADW southward 2–4 km beneath the Gulf Stream.',
  },
  '大西洋赤道域の立体交差（表層×深層）': {
    name: 'Equatorial Atlantic Overturning Crossing',
    desc: 'Off gray northeastern Brazil over warm red-orange water, the northwestward bright white surface band crosses cleanly over the southeastward dark-gray deep band—showcasing warm northward upper flow over cold southward deep return.',
  },
  '南大西洋深層流（ブラジル沖南下ルート）': {
    name: 'South Atlantic Deep Southward Trunk',
    desc: 'East of gray southern Brazil across cool blue-cyan water, a crisp vertical dark-gray 5-line ribbon with southward arrows plunges straight toward Antarctica—conveying North Atlantic Deep Water into the Southern Ocean.',
  },
  'ドレーク海峡（南極周回流の狭窄部）': {
    name: 'Drake Passage (Circumpolar Chokepoint)',
    desc: 'Squeezed between the gray tip of South America and the Antarctic Peninsula in deep-blue polar water, the dark-gray 5-line band shoots east—the narrowest gateway of the wind-driven Antarctic Circumpolar Current (ACC).',
  },
  '南極周回流（大西洋・アフリカ南沖）': {
    name: 'Antarctic Circumpolar Current (South Atlantic)',
    desc: 'In deep-blue water south of gray Africa, the horizontal eastward dark-gray 5-line band merges Atlantic deep flow with the Weddell Sea branch—acting as the global mixer that blends NADW and AABW for all ocean basins.',
  },
  '南極周回流（インド洋分岐点）': {
    name: 'Antarctic Circumpolar Current (Indian Fork)',
    desc: 'In the deep-blue Southern Ocean southeast of Africa, a dark-gray 5-line branch peels sharply northeast off the eastward circumpolar ring—topography steers cold Circumpolar Deep Water northward into the abyssal Indian Ocean.',
  },
  '南極周回流（オーストラリア・NZ南沖）': {
    name: 'Antarctic Circumpolar Current (Southern Ocean)',
    desc: 'South of gray Australia and New Zealand in deep-blue water, the straight eastward dark-gray 5-line band carries blended deep water—augmented by dense Antarctic bottom water—steadily onward into the South Pacific.',
  },
  'インド洋の深層流・表層流クロス海域': {
    name: 'Indian Ocean Deep–Surface Crossing',
    desc: 'East of gray Madagascar over vivid crimson water, the northward dark-gray deep ribbon passes directly beneath the southwestward bright white surface streamlines—illustrating cold abyssal inflow under warm surface return.',
  },
  '南太平洋の深層北上流（ニュージーランド東沖）': {
    name: 'South Pacific Deep Northward Trunk',
    desc: 'East of gray New Zealand across the blue-to-yellow transition, a bold dark-gray 5-line band with northward arrows climbs toward the Date Line—flowing as a deep western boundary current along the Tonga–Kermadec Trench.',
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

  // ================= EARTH_ICEAGE_LANDMARKS (28) =================
  'ローレンタイド氷床（北米大陸）': {
    name: 'Laurentide Ice Sheet (North America)',
    desc: 'A colossal sculpted white dome blanketing Hudson Bay, Canada, and the Great Lakes—3–4 km thick, depressing Earth’s crust and driving much of the Last Glacial Maximum’s ~120 m sea-level drop.',
  },
  'コルディレラ氷床（北米西岸）': {
    name: 'Cordilleran Ice Sheet (Western North America)',
    desc: 'A bright white mountain ice dome spanning British Columbia and southern Alaska; the seam where it met the Laurentide Ice Sheet later opened into the ice-free corridor for early human migration.',
  },
  '氷河湖アガシー・ミズーラ予定域（北米氷床南縁）': {
    name: 'Laurentide Southern Margin (Proglacial Lakes)',
    desc: 'Across central North America, the crisp white ice edge meets green plains—where meltwater later impounded giant Lakes Agassiz and Missoula, whose outburst floods reshaped the continent and disrupted climate.',
  },
  'ベーリンジア陸橋（シベリア〜アラスカ）': {
    name: 'Beringia Land Bridge (Siberia–Alaska)',
    desc: 'Exposed green-tan tundra bridging Eurasia and North America with thin blue modern coastlines traced inside—an ice-free glacial steppe crossed by Ice Age wildlife and early peoples.',
  },
  'フェノスカンジア氷床（北欧・バルト海）': {
    name: 'Fennoscandian Ice Sheet (Northern Europe)',
    desc: 'A thick white glacial dome covering Scandinavia, the Baltic basin, and northern Britain; depressed beneath its weight, Scandinavia’s crust is still rebounding upward by millimeters each year.',
  },
  'バレンツ・カラ氷床（北極圏ユーラシア）': {
    name: 'Barents–Kara Ice Sheet (Eurasian Arctic)',
    desc: 'A vast white marine-based ice sheet extending across Eurasia’s shallow Arctic shelves, damming northward-flowing Siberian rivers and impounding huge ice-dammed lakes inland.',
  },
  'ドッガーランド（北海陸橋・ブリテン諸島）': {
    name: 'Doggerland (North Sea Land Bridge)',
    desc: 'Green exposed plains uniting Britain with mainland Europe, with the modern coastline outlined in thin blue across the dry North Sea—a rich prehistoric lowland later drowned by rising seas.',
  },
  'アルプス氷冠（中央ヨーロッパ）': {
    name: 'Alpine Ice Cap (Central Europe)',
    desc: 'A crisp white oval ice cap crowning the Alps amid Central Europe’s green highlands—an independent mountain glacial network that carved deep U-shaped valleys and moraines.',
  },
  'アドリア海大平原（イタリア〜バルカン陸化）': {
    name: 'Exposed Adriatic Plain (Italy–Balkans)',
    desc: 'The entire northern Adriatic appears as green exposed land east of Italy with thin blue modern coasts inside—an extended Po River plain linking the Italian Peninsula closely to the Balkans.',
  },
  '黒海（淡水湖化・ボスポラス遮断）': {
    name: 'Black Sea Freshwater Lake',
    desc: 'Shrunken behind a broad exposed green-tan northwestern shelf and cut off from the Mediterranean at the Bosphorus, the Ice Age Black Sea stood as a vast isolated freshwater lake.',
  },
  '紅海（バブ・エル・マンデブ狭窄）': {
    name: 'Narrowed Red Sea & Bab el-Mandeb',
    desc: 'Flanked by exposed tan shelves between Arabia and East Africa, the Red Sea pinches to a hairline southern strait—turning hyper-saline while serving as a key coastal corridor out of Africa.',
  },
  'ペルシャ湾乾燥渓谷（メソポタミア延長）': {
    name: 'Exposed Persian Gulf Valley',
    desc: 'Completely dry tan lowlands between Arabia and Iran traced by thin blue modern coasts, where the Tigris and Euphrates flowed all the way to the Strait of Hormuz.',
  },
  'スリランカ陸橋（インド南部大陸棚）': {
    name: 'India–Sri Lanka Land Bridge',
    desc: 'At India’s southern tip, exposed green shelf completely fuses Sri Lanka to the mainland across the dry Palk Strait, allowing South Asian flora and fauna to cross freely.',
  },
  'スンダランド（東南アジア大陸棚）': {
    name: 'Sundaland (Southeast Asian Shelf)',
    desc: 'Exposed green equatorial plains uniting the Malay Peninsula, Sumatra, Java, and Borneo with thin blue modern coasts inside—a vast subcontinent drained by giant paleo-river systems.',
  },
  'サフル大陸（オーストラリア〜ニューギニア）': {
    name: 'Sahul Continent (Australia–New Guinea)',
    desc: 'Dry green-tan plains across the Arafura Sea and Torres Strait fuse Australia and New Guinea into one southern landmass, still separated from Sundaland by the deep Wallace Line straits.',
  },
  'バス海峡陸橋（タスマニア接続）': {
    name: 'Bassian Plain (Tasmania Land Bridge)',
    desc: 'A broad exposed green shelf at Sahul’s southeastern corner linking Tasmania directly to mainland Australia before post-glacial sea-level rise isolated the island.',
  },
  'ニュージーランド統一陸塊・南アルプス氷河': {
    name: 'Unified New Zealand & Southern Alps Glaciers',
    desc: 'In the southwest Pacific, the dry Cook Strait fuses North and South Islands into one green landmass crowned by a bright white glacial spine along the Southern Alps.',
  },
  '黄海・東シナ海大平原': {
    name: 'Yellow & East China Sea Plain',
    desc: 'Broad green lowlands completely replace the shallow seas between China and Korea, pushing East Asia’s shoreline far past the thin blue modern outline toward the Okinawa Trough.',
  },
  '日本列島の陸化・乾いた瀬戸内海': {
    name: 'Japanese Archipelago & Dry Seto Inland Sea',
    desc: 'Honshu, Shikoku, and Kyushu merge into a single green landmass as the Seto Inland Sea dries and the Tsushima Strait narrows to a thin blue slit—a key Ice Age migration frontier.',
  },
  '宗谷・間宮陸橋（北海道〜大陸）': {
    name: 'Sakhalin–Hokkaido Land Bridge',
    desc: 'Exposed green land bridges join Hokkaido and Sakhalin to Siberia, leaving the Sea of Japan nearly enclosed and prone to strong stratification and low-oxygen deep waters.',
  },
  '東シベリア・ラプテフ陸棚（北極沿岸の陸化）': {
    name: 'East Siberian & Laptev Exposed Shelf',
    desc: 'A vast green-tan shelf juts hundreds of kilometers north of Siberia past the thin blue modern shoreline, linking the New Siberian Islands into the Arctic Mammoth Steppe.',
  },
  'チベット・ヒマラヤ氷河域': {
    name: 'Tibetan & Himalayan Glaciers',
    desc: 'An elongated bright white glacial belt across high-altitude Central Asia—expanded mountain ice fields linked to glacial cooling and a weakened Asian summer monsoon.',
  },
  'ユーラシア・マンモスステップ': {
    name: 'Eurasian Mammoth Steppe',
    desc: 'An immense ice-free expanse of green-tan terrain across Siberia—cold, dry, productive grasslands that supported woolly mammoths, steppe bison, and Ice Age hunters.',
  },
  'フロリダ・ユカタン大陸棚の拡大': {
    name: 'Expanded Florida & Yucatán Shelves',
    desc: 'Broad exposed green shelves double the width of Florida and bulge north of Yucatán past their thin blue modern outlines, shrinking the Gulf of Mexico across dry carbonate banks.',
  },
  'グランドバンクスと北米大西洋陸棚': {
    name: 'Exposed Grand Banks & Atlantic Shelf',
    desc: 'Southeast of the white Laurentide Ice Sheet off Newfoundland, a wide green exposed shelf extends far into the North Atlantic—turning today’s prime fishing banks into coastal tundra.',
  },
  'パタゴニア氷床・フォークランド大陸棚': {
    name: 'Patagonian Ice Sheet & Falkland Shelf',
    desc: 'A slender white glacial ribbon down the southern Andes paired with a vastly widened tan-green Atlantic shelf reaching toward the Falkland Islands—the Southern Hemisphere’s largest mid-latitude ice sheet.',
  },
  'グリーンランド氷床・北大西洋海氷帯': {
    name: 'Greenland Ice Sheet & North Atlantic Sea Ice',
    desc: 'A thickened white Greenland Ice Sheet bordered by wispy white pack ice across the dark-blue North Atlantic—reflecting sunlight and amplifying glacial cooling.',
  },
  '拡大した南極氷床・南極海氷リング': {
    name: 'Expanded Antarctic Ice Sheet & Sea Ice Ring',
    desc: 'An enlarged bright white Antarctic Ice Sheet extending to the shelf edge, ringed completely by fractured white Southern Ocean sea ice that locked up massive global water volume.',
  },

  // ================= EARTH_ICEFREE_LANDMARKS (24) =================
  '氷解したグリーンランド内海': {
    name: 'Ice-Free Greenland & Central Sea',
    desc: 'Stripped of white ice, Greenland exposes green-brown coastal highlands encircling a vivid blue oval inland sea—seawater flooding the bedrock basin depressed below sea level by former ice weight.',
  },
  '緑と岩肌の東南極大陸': {
    name: 'Green & Rocky East Antarctica',
    desc: 'With Earth’s largest ice sheet gone, East Antarctica reveals mossy green coastal plains and rocky ranges—melting this ice sheet alone accounts for over 50 m of global sea-level rise.',
  },
  '西南極多島海（アーキペラゴ）': {
    name: 'West Antarctic Archipelago',
    desc: 'Deep blue seas carve across West Antarctica, turning the Antarctic Peninsula and Marie Byrd Land into a slender green-brown island chain because most of its bedrock lies below sea level.',
  },
  '拡大したハドソン湾と北極多島海': {
    name: 'Expanded Hudson Bay & Ice-Free Arctic',
    desc: 'Bright blue seawater swells Hudson Bay far across northern Canada’s flat lowlands, while the Canadian Arctic islands sit surrounded by completely ice-free open ocean.',
  },
  '水没したフロリダとミシシッピ内海': {
    name: 'Submerged Florida & Mississippi Embayment',
    desc: 'A +65 m sea-level rise completely erases Florida and drives a wide bright-blue gulf from the Gulf of Mexico deep up the low-lying Mississippi River valley.',
  },
  '米大西洋岸低地の水没（チェサピーク〜カロライナ）': {
    name: 'Submerged U.S. Atlantic Coastal Plain',
    desc: 'A wide turquoise-blue coastal shelf eats inland along eastern North America from New York and Washington through the Carolinas, pushing the Atlantic shoreline back toward the Appalachian foothills.',
  },
  'オリノコ川デルタ水没低地（南米北東岸）': {
    name: 'Flooded Orinoco Delta & Venezuelan Lowlands',
    desc: 'Just north of the Amazon Inland Sea on South America’s northeastern shoulder, bright blue Atlantic waters flood deep into the flat Orinoco Delta and eastern Llanos.',
  },
  'アマゾン内海（南米低地）': {
    name: 'Amazon Inland Sea',
    desc: 'A huge east–west blue inland sea slices deep into South America’s green rainforest—Atlantic seawater surging thousands of kilometers up the ultra-flat Amazon Basin.',
  },
  'ラプラタ湾・パラナ内海': {
    name: 'Río de la Plata & Paraná Gulf',
    desc: 'A sharp blue wedge cuts northward into southeastern South America, submerging Buenos Aires, Uruguay, and the broad low-lying Paraná–Pampas plains.',
  },
  '水没した北欧・北海沿岸低地': {
    name: 'Flooded Northern European Plain',
    desc: 'Bright blue waters expand the North and Baltic Seas across the Netherlands, Denmark, London, and the northern German–Polish lowlands, dramatically reshaping northern Europe.',
  },
  'ポー川流域・アドリア海拡大（北イタリア）': {
    name: 'Flooded Po Valley & Expanded Adriatic',
    desc: 'At the northern end of Italy, the blue Adriatic stretches northwest across the flat Po River plain toward the Alps, submerging Venice and narrowing the Italian Peninsula.',
  },
  'ナイルデルタ水没湾（エジプト北岸）': {
    name: 'Submerged Nile Delta Bay (Lower Egypt)',
    desc: 'A crisp blue V-shaped bay bites southward from the Mediterranean into the tan Sahara edge, completely submerging Alexandria, Cairo, and the low-lying Nile Delta.',
  },
  '西アフリカ沿岸低地の水没（セネガル〜モーリタニア）': {
    name: 'Submerged West African Coastal Lowlands',
    desc: 'Along Africa’s westernmost bulge, turquoise shallow seas encroach inland across the flat coastal plains of Senegal, The Gambia, and Mauritania.',
  },
  '黒海・カスピ海・アラル大内海': {
    name: 'Merged Black–Caspian–Aral Sea',
    desc: 'Across western Central Eurasia’s dry plains, rising Mediterranean waters spill over to link the Black, Caspian, and Aral basins into one vast blue inland sea.',
  },
  'メソポタミア内海（ペルシャ湾拡大）': {
    name: 'Flooded Mesopotamia & Persian Gulf',
    desc: 'The blue Persian Gulf extends far northwest between Arabia and Iran into the tan Tigris–Euphrates floodplain, submerging Basra and the lowlands around Baghdad.',
  },
  '西シベリア内海（オビ湾拡大）': {
    name: 'West Siberian Inland Gulf',
    desc: 'A broad rounded dark-blue gulf drives southward from the Kara Sea deep into northern Eurasia’s green lowlands, flooding much of the vast, flat Ob River basin.',
  },
  'インダス川デルタ水没湾（アラビア海北岸）': {
    name: 'Flooded Indus River Basin',
    desc: 'From the northern Arabian Sea, a slender blue gulf pushes northward into tan Pakistan, submerging Karachi and the low-lying Indus floodplain.',
  },
  '水没したバングラデシュ・ガンジスデルタ': {
    name: 'Submerged Bangladesh & Ganges Delta',
    desc: 'A rounded blue bulge of the Bay of Bengal reaches almost to the Himalayan foothills, drowning nearly all of Bangladesh and the vast Ganges–Brahmaputra delta.',
  },
  'メコン・チャオプラヤ水没低地': {
    name: 'Flooded Mekong & Chao Phraya Deltas',
    desc: 'Bright turquoise waters carve deeply into southern Indochina, submerging Bangkok’s Chao Phraya plain, Cambodia, and Vietnam’s Mekong Delta until only narrow highland ridges remain.',
  },
  '華北平原内海と山東島': {
    name: 'Flooded North China Plain & Shandong Island',
    desc: 'Expanding blue waters from the Yellow Sea flood eastern China’s vast plains around Beijing and Shanghai, isolating the green highlands of Shandong as a standalone island.',
  },
  '関東平野・日本列島の沿岸水没': {
    name: 'Submerged Kanto Plain & Japanese Coasts',
    desc: 'Rimmed by bright turquoise shallows, Japan’s major coastal plains—including Tokyo’s Kanto, Nobi, and Osaka basins—submerge, leaving slender mountainous islands.',
  },
  'スンダ列島・ボルネオ低地の水没': {
    name: 'Submerged Sumatra & Borneo Lowlands',
    desc: 'Widened turquoise seas across equatorial Southeast Asia drown the flat peatlands of eastern Sumatra, southern Borneo, and northern Java, leaving only narrow green volcanic spines.',
  },
  'ニューギニア南部・カーペンタリア湾の拡大': {
    name: 'Flooded Southern New Guinea & Carpentaria',
    desc: 'Bright blue shallows widen between northern Australia and New Guinea as rising seas flood New Guinea’s flat Fly River lowlands and expand the Gulf of Carpentaria.',
  },
  'オーストラリア中央内海（エア湖盆地）': {
    name: 'Central Australian Inland Sea (Lake Eyre)',
    desc: 'In arid rust-orange Australia, seawater spills from the Southern Ocean into the below-sea-level Lake Eyre Basin and lower Murray plains, forming a vivid blue inland sea.',
  },

  // ================= EARTH_GEOID_LANDMARKS (24) =================
  'インド洋ジオイド低異常（IOGL）': {
    name: 'Indian Ocean Geoid Low (IOGL)',
    desc: 'Earth’s deepest gravity depression (~−106 m), plunging into a deep indigo basin just south of Sri Lanka—linked to ancient subducted Tethys slabs and buoyant lower-mantle plumes.',
  },
  '西太平洋・ニューギニア高重力帯': {
    name: 'West Pacific & New Guinea Geoid High',
    desc: 'Earth’s tallest geoid bulge (~+85 m), glowing vivid red over New Guinea and Melanesia where dense subducted Pacific slabs concentrate mass beneath the western Pacific.',
  },
  '北大西洋・アイスランド高重力帯': {
    name: 'North Atlantic & Iceland Geoid High',
    desc: 'A broad crimson-orange swell (~+68 m) spanning Iceland, Britain, and the North Atlantic, shaped by the Mid-Atlantic Ridge and dynamic mantle structure beneath the Iceland hotspot.',
  },
  'アンデス山脈・南米西岸高重力帯': {
    name: 'Andes & Western South America Geoid High',
    desc: 'An elongated orange-red ridge (~+46 m) tracing South America’s Pacific coast, driven by Nazca plate subduction and the massive crustal root of the Andes.',
  },
  'ロス海・西南極ジオイド低異常': {
    name: 'Ross Sea & West Antarctica Geoid Low',
    desc: 'A deep blue depression (~−62 m) over the Ross Sea and Marie Byrd Land, reflecting West Antarctica’s thin rifted crust, warm upper mantle, and ice-sheet history.',
  },
  'ハドソン湾・氷河後隆起低異常': {
    name: 'Hudson Bay Post-Glacial Gravity Low',
    desc: 'A prominent blue gravity trough (~−46 m) centered on Canada’s Hudson Bay—a lingering imprint of the massive Laurentide Ice Sheet, from which the crust is still rebounding.',
  },
  '西大西洋・プエルトリコ海溝低異常': {
    name: 'Western Atlantic & Puerto Rico Low',
    desc: 'A sharp deep-blue basin (~−50 m) northeast of the Caribbean near Bermuda and the Puerto Rico Trench, combining trench tectonics with regional mantle density deficits.',
  },
  '東太平洋・バハ沖低重力帯': {
    name: 'Eastern Pacific Geoid Low (Off Baja)',
    desc: 'A broad rounded blue depression (~−38 m) in the eastern Pacific west of Mexico, where hot, low-density upper mantle beneath the East Pacific Rise pulls the geoid inward.',
  },
  '日本・マリアナ沈み込み高重力帯': {
    name: 'Japan & Mariana Subduction Geoid High',
    desc: 'An orange-red northern wing (~+40 m) stretching from Japan along the Izu–Bonin and Mariana arcs, where cold, dense Pacific lithosphere sinks deep into the mantle.',
  },
  '中央アジア・シベリア低重力帯': {
    name: 'Central Asia & Siberia Geoid Low',
    desc: 'A wide cyan-to-blue continental gravity trough (~−45 m) across southern Siberia and Kazakhstan, extending northward from the Indian Ocean Geoid Low.',
  },
  '南大西洋・クローゼ高重力帯': {
    name: 'South Atlantic & Crozet Geoid High',
    desc: 'A wide golden-orange swell (~+38 m) south of Africa across the Southwest Indian Ridge, tied to deep-mantle superplume buoyancy beneath southern Africa.',
  },
  '西欧・地中海高重力帯': {
    name: 'Western Europe & Mediterranean Geoid High',
    desc: 'A warm yellow-orange positive anomaly (~+35 m) across Western Europe and the western Mediterranean, reflecting Alpine collision and Mediterranean slab remnants.',
  },
  'ケルゲレン海台高重力帯': {
    name: 'Kerguelen Plateau Geoid High',
    desc: 'A distinct golden-orange rise (~+34 m) in the southern Indian Ocean above the Kerguelen Large Igneous Province—a thick basaltic plateau forged by hotspot volcanism.',
  },
  'ウェッデル海・南極縁辺低重力帯': {
    name: 'Weddell Sea & Antarctic Margin Low',
    desc: 'A cool blue gravity trough (~−35 m) along the Weddell Sea east of the Antarctic Peninsula, forming part of the negative geoid belt ringing Antarctica.',
  },
  '中央インド洋・チャゴス低重力域': {
    name: 'Central Indian Ocean & Chagos Gravity Trough',
    desc: 'The broad deep-blue basin extending south from the Indian Ocean Geoid Low across the Chagos–Laccadive Ridge, depressing sea level across the heart of the Indian Ocean.',
  },
  '東南極氷床（極扁平と氷の台地）': {
    name: 'East Antarctic Ice Sheet (Polar Flattening & Ice Dome)',
    desc: 'A massive ~3,800 m-high ice dome covering East Antarctica. Even where Earth’s rotation flattens the poles inward, this thick ice sheet raises a broad plateau above the surrounding Antarctic geoid lows.',
  },
  'スマトラ・ジャワ海溝ジオイド急変帯': {
    name: 'Sumatra–Java Trench Geoid Gradient',
    desc: 'One of Earth’s steepest geoid slopes, surging from the deep-blue Indian Ocean trough up into the crimson West Pacific bulge along the Sunda subduction zone.',
  },
  '大西洋中央海嶺・アゾレス高重力帯': {
    name: 'Mid-Atlantic Ridge & Azores Geoid High',
    desc: 'A golden-orange swell (~+26 m) around the Azores in the North Atlantic, buoyed by the Mid-Atlantic triple junction and the Azores hotspot plume.',
  },
  'チンボラソ山（地球中心からの最遠点）': {
    name: 'Mount Chimborazo (Farthest Peak from Earth’s Center)',
    desc: 'A 6,263 m Ecuadorian Andes volcano near the equator. Because Earth’s equatorial bulge (~21 km) and regional geoid high lift it outward, its summit sits ~2.1 km farther from Earth’s center than Mount Everest at true scale.',
  },
  '南東太平洋・ベリングスハウゼン低重力帯': {
    name: 'Southeast Pacific & Bellingshausen Low',
    desc: 'A cool blue gravity depression (~−30 m) in the Southeast Pacific off southern South America, linking smoothly into the circum-Antarctic negative geoid belt.',
  },
  '南太平洋・ポリネシア高重力帯': {
    name: 'South Pacific & Polynesia Geoid High',
    desc: 'A broad yellow-orange swell (~+26 m) across French Polynesia, driven by deep mantle upwelling associated with the South Pacific Superswell.',
  },
  'アリューシャン弧高重力帯': {
    name: 'Aleutian Arc Geoid High',
    desc: 'An elongated yellow-orange ridge (~+22 m) tracing the Aleutian Islands in the North Pacific, aligned with Pacific Plate subduction beneath North America.',
  },
  'ヒマラヤ山脈・エベレスト（海抜最高峰）': {
    name: 'Himalayas & Mount Everest (Highest Above Sea Level)',
    desc: 'Rising 8,848 m above the geoid sea-level surface along the India–Eurasia collision zone. Although closer to Earth’s center than Chimborazo at true scale, it forms the tallest mountain peak on the 3D geoid model.',
  },
  '赤道膨らみと極扁平（回転楕円体）': {
    name: 'Equatorial Bulge & Polar Flattening',
    desc: 'Earth’s rotation bulges the equator outward by ~21 km relative to the poles; the 3D Geoid layers regional gravity undulations atop this oblate spheroid.',
  },
  // ================= EARTH_TELECOM_LANDMARKS (20) =================
  'シャップ式腕木通信網（パリ中枢）': {
    name: 'Chappe Optical Semaphore Network (Paris Hub)',
    desc: 'The world’s first long-distance optical telegraph network, launched in France in 1794. Spanning ~5,000 km from Paris to Lille, Strasbourg, Lyon, Marseille, Bordeaux, and Brest, it extended toward Brussels, Amsterdam, Venice, and Madrid and inspired semaphore networks across Europe.',
  },
  '大西洋横断海底電信ケーブル（バレンティア島）': {
    name: 'Transatlantic Telegraph Cable (Valentia Island)',
    desc: 'European landing point of the historic 1858 and permanent 1866 transatlantic telegraph cables. Laid by SS Great Eastern, it slashed Europe–America message times from ten days by steamship to mere minutes.',
  },
  'ハーツ・コンテント陸揚げ局（大西洋電信・北米端）': {
    name: 'Heart’s Content Cable Station (Newfoundland)',
    desc: 'North American terminus of the 1866 transatlantic telegraph cable, linking onward via Halifax to New York and heralding the dawn of instant intercontinental communication.',
  },
  'ポースカーノ海底ケーブル局（オール・レッド・ライン起点）': {
    name: 'Porthcurno Telegraph Station (All-Red Line Hub)',
    desc: 'A Cornish cove that served as the beating heart of the British Empire’s "All-Red Line" submarine telegraph network, radiating sepia-marked cables to Lisbon, Gibraltar, Suez, India, Singapore, and Australia.',
  },
  'ジブラルタル〜マルタ〜スエズ海底通信回廊': {
    name: 'Gibraltar–Malta–Suez Submarine Corridor',
    desc: 'The vital Mediterranean highway for Europe–Asia cables from 19th-century imperial telegraph lines to modern SEA-ME-WE fiber trunks, bundling numerous cyan optical routes through Marseille, Palermo, and Alexandria.',
  },
  '紅海・ジブチ海底光ファイバーチョークポイント': {
    name: 'Red Sea & Djibouti Fiber Chokepoint',
    desc: 'One of the world’s most critical submarine cable chokepoints through the Bab el-Mandeb Strait, where the historic Suez–Aden telegraph line meets today’s ultra-dense cyan Europe–Asia optical fiber bundles.',
  },
  'インド・ヨーロッパ電信線（ベルリン〜テヘラン〜カラチ）': {
    name: 'Indo-European Telegraph Line (1870)',
    desc: 'An 11,000 km overland telegraph completed by Siemens in 1870, connecting London via Berlin, Warsaw, Odessa, Tbilisi, and Tehran to Karachi and Calcutta—delivering telegrams in under 30 minutes.',
  },
  'ムンバイ・チェンナイ海底ケーブル陸揚げ拠点': {
    name: 'Mumbai & Chennai Submarine Cable Hubs',
    desc: 'South Asia’s premier submarine fiber landing gateways, tying Arabian Sea links from Europe and the Middle East to Bay of Bengal routes toward Southeast Asia and Australia via Indian terrestrial backbones.',
  },
  'シンガポール・マラッカ海峡光ファイバー結節点': {
    name: 'Singapore & Malacca Strait Fiber Hub',
    desc: 'Asia’s foremost submarine cable crossroads linking the Indian Ocean, South China Sea, and Java Sea. Following 1870s imperial telegraph lines, dozens of modern international fiber cables converge here.',
  },
  'オーストラリア大陸縦断電信線（ダーウィン〜アデレード）': {
    name: 'Australian Overland Telegraph Line (1872)',
    desc: 'Completed in 1872 across 3,200 km of Outback desert, this overland line connected Adelaide to the Java Sea submarine cable at Darwin, linking Australian cities with London in just hours.',
  },
  'シベリア横断電信線（モスクワ〜イルクーツク〜ウラジオストク）': {
    name: 'Trans-Siberian Telegraph Line (1871)',
    desc: 'Completed in 1871 across northern Eurasia, this long-distance overland telegraph stretched from St. Petersburg and Moscow across the Urals and Siberia to Vladivostok, uniting Europe with East Asia.',
  },
  '長崎・大北電信会社海底ケーブル（日本初の国際電信）': {
    name: 'Nagasaki Great Northern Telegraph Cable (1871)',
    desc: 'Japan’s first international submarine telegraph cables, landed in Nagasaki from Vladivostok and Shanghai in 1871 by the Danish Great Northern Telegraph Company, plugging Meiji Japan into the global telegraph web.',
  },
  '房総・志摩 太平洋横断光ファイバー陸揚げ拠点': {
    name: 'Chiba & Shima Trans-Pacific Fiber Hubs',
    desc: 'Japan’s primary Pacific submarine cable landing zones at Chikura and Shima, where high-capacity trans-Pacific fiber trunks to North America intersect major Asian cables from Hong Kong, Taiwan, and Singapore.',
  },
  'グアム・ミッドウェー 太平洋海底ケーブル中継点': {
    name: 'Guam & Midway Trans-Pacific Relay Hubs',
    desc: 'Strategic Pacific island relay hubs first linked by the 1903 Commercial Pacific telegraph cable and still serving today as major intersections for optical fiber linking Japan, Southeast Asia, Australia, and the US.',
  },
  'ハワイ・ファニング島 歴史的太平洋横断電信網': {
    name: 'Hawaii & Fanning Island Historic Pacific Cables',
    desc: 'Completed in 1902–1903, both the US Commercial Pacific Cable (San Francisco–Hawaii–Manila) and the British All-Red Pacific Cable (Canada–Fanning Island–Fiji–Australia) finally closed the global telegraph loop.',
  },
  '北米大陸横断電信線（ニューヨーク〜サンフランシスコ）': {
    name: 'First Transcontinental Telegraph (1861)',
    desc: 'Built by Western Union in 1861 via Omaha and Salt Lake City to join New York and San Francisco, this coast-to-coast telegraph immediately rendered the legendary Pony Express obsolete.',
  },
  '大西洋光ファイバー幹線（ニューヨーク〜欧州）': {
    name: 'North Atlantic Optical Fiber Trunk',
    desc: 'The world’s highest-capacity subsea corridor, carrying ultra-low-latency fiber cables such as MAREA and TAT systems between the US East Coast (New York, Virginia Beach) and the UK, France, and Spain.',
  },
  'フォルタレザ南大西洋海底ケーブルハブ': {
    name: 'Fortaleza South Atlantic Cable Hub',
    desc: 'Northeastern Brazil’s major submarine cable nexus—a key point since the 1874 South Atlantic telegraph cable and now home to modern direct fiber routes to Europe (EllaLink) and Africa (SACS).',
  },
  'アフリカ周回海底光ファイバー網（2Africa・喜望峰）': {
    name: 'Circum-African Fiber Ring (2Africa & Cape Town)',
    desc: 'A ~45,000 km modern subsea fiber ring encircling Africa from Europe via West Africa, the Cape of Good Hope, East Africa, and the Red Sea, adding high-capacity resilience across both oceans.',
  },
  'シドニー〜オークランド〜北米 南太平洋光ケーブル網': {
    name: 'South Pacific Fiber Corridor (Southern Cross)',
    desc: 'High-capacity optical cables linking Australia and New Zealand to the US West Coast via Fiji and Hawaii—tracing the same island-hopping Pacific stepping stones pioneered by the 1902 All-Red telegraph cable.',
  },
  'イースタン・エクステンション南方電信網（シンガポール〜香港〜上海）': {
    name: 'Eastern Extension Southern Cable (Singapore–Hong Kong–Shanghai)',
    desc: 'Opened in 1871 by the British Eastern Extension Company via Saigon and Fuzhou, and linked to Manila in 1880, this southern submarine trunk united India and Europe directly with China and Japan.',
  },
  '東アジア海底電信網（長崎〜釜山〜京城・琉球〜台湾）': {
    name: 'East Asian Submarine Telegraph Web (Korea, Ryukyu & Taiwan)',
    desc: 'Spanning the 1884 Nagasaki–Busan–Seoul link, the 1887–1897 Ryukyu–Taipei–Fuzhou cables, and the 1906 Tokyo–Bonin–Guam Pacific line, these routes tightly connected Meiji Japan with East Asia and the Pacific.',
  },
  '大西洋オール・レッド線（カーボベルデ〜セントヘレナ〜ケープタウン）': {
    name: 'Atlantic All-Red Line (Cape Verde–St. Helena–Cape Town)',
    desc: 'Laid in 1899–1901 from Lisbon and Cape Verde via Ascension and St. Helena to Cape Town, complementing the West African coastal cable to give the British Empire an independent South Atlantic route.',
  },
  '東アフリカ・インド洋オール・レッド電信網（アデン〜ザンジバル〜モーリシャス〜パース）': {
    name: 'East Africa & Indian Ocean All-Red Telegraph Network',
    desc: 'Combining the 1879 Aden–Zanzibar–Mozambique–Durban–Cape Town coastal line with the 1901 Durban–Mauritius–Cocos Islands–Perth trans-Indian Ocean cable, linking Southern Africa directly with Australia.',
  },
  'アンデス横断電信線・南米太平洋沿岸ケーブル': {
    name: 'Trans-Andean Telegraph & South American Pacific Cable',
    desc: 'The 1872 overland line across the Andes from Buenos Aires to Valparaíso joined the 1875–1882 Pacific coastal cables via Lima, Guayaquil, and Panama to the Gulf of Mexico and North America.',
  },
  'カリブ海・中米海底電信網（ハバナ〜キングストン〜パナマ）': {
    name: 'Caribbean & Central American Submarine Telegraph (1867–1874)',
    desc: 'Starting with the 1867 Key West–Havana cable, this early Caribbean web fanned out from Kingston, Jamaica to Panama, Puerto Rico, Trinidad, and northeastern Brazil (Belém–Recife).',
  },
  'ドーバー海峡海底電信ケーブル（カレー〜ドーバー・1850〜1851年）': {
    name: 'Dover Strait Submarine Telegraph Cable (Calais–Dover, 1850–1851)',
    desc: 'The world’s first practical international submarine telegraph cable—first laid in 1850 and permanently armored in 1851—linking Calais and Dover to connect Paris–Lille directly with London.',
  },
  '英国海軍腕木通信網（ロンドン〜ポーツマス・プリマス・ディール）': {
    name: 'British Admiralty Optical Telegraph (Portsmouth, Plymouth & Deal)',
    desc: 'Operated from 1796 to 1847, the Royal Navy’s shutter and semaphore chains linked London with Portsmouth, Plymouth, and Deal/Dover, flashing fleet orders across southern England in minutes.',
  },
  'プロイセン王立腕木通信線（ベルリン〜マクデブルク〜ケルン〜コブレンツ）': {
    name: 'Prussian Optical Telegraph (Berlin–Magdeburg–Cologne–Koblenz)',
    desc: 'Running 550 km across 62 stations from 1832 to 1849, Prussia’s optical semaphore line connected Berlin and Potsdam via Magdeburg to the Rhineland hubs of Cologne and Koblenz.',
  },
  'スウェーデン光学腕木通信網（ストックホルム〜イェーヴレ・カルスクルーナ・ヨーテボリ）': {
    name: 'Swedish Edelcrantz Optical Telegraph Network (1794–1881)',
    desc: 'Pioneered by Abraham Edelcrantz in 1794, Sweden’s coastal and archipelago shutter-telegraph chains radiated from Stockholm to Gävle, the naval base of Karlskrona, and Gothenburg until 1881.',
  },
  'ロシア帝国腕木通信線（サンクトペテルブルク〜クロンシュタット・ワルシャワ）': {
    name: 'Russian Imperial Optical Telegraph (St. Petersburg–Kronstadt & Warsaw)',
    desc: 'Following the 1833 St. Petersburg–Kronstadt naval fortress line, the 1,200 km, 149-station St. Petersburg–Warsaw semaphore line (1839) stood as the world’s longest single optical telegraph route.',
  },
};

export function getLocalizedLandmark(
  lm: GlobeLandmark,
  lang: Language,
  _variation?: GlobeVariation,
): LocalizedLandmarkText {
  if (lang === 'en') {
    const en = LANDMARK_EN_BY_JA_NAME[lm.name];
    if (en) return en;
  } else if (lang === 'fr') {
    const fr = LANDMARK_FR_PART1[lm.name] ?? LANDMARK_FR_PART2[lm.name];
    if (fr) return fr;
  }
  return { name: lm.name, desc: lm.desc };
}
