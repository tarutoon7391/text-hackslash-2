// 敵144種の名簿（これから描く種族も含む計画の表）
// ゲーム本体はこのファイルを読まない。ゲームに出るのは src/data/species/ に種族と絵を足した分だけ
// 検査（npm run check:sprites）が、src/data/species/ の種族とこの名簿が食い違っていないかを見る
// 読みやすい表は docs/enemy-art/roster.md（npm run roster で作り直す）
//
// 並び：属性6つ × 3周 × 8種（雑魚6・エリート1・ボス1）
// 枠（slot）：a＝ブロックの1・2階目／b＝3階目／c＝4階目。各枠に候補が2種（a1・a2 など）で、どちらかが出る
//             elite＝3・4階目でたまに雑魚の代わりに出る／boss＝5階目
// ※抽選とエリートは2026-12-27にゲームに入れた（src/systems/enemyGenerator.js）。エリートの出る確率は dungeonConfig.js の spawn.eliteChance
//
// 1行の並び：[枠, id, 名前, 系統, ステータスの型, 立ち方, 見た目のひとこと]
//   id：見た目のキーも兼ねる。既存20種の id は仲間の保存データが使っているので変えない
//   系統：src/data/enemySpecies.js の SPECIES_FAMILIES
//   ステータスの型：下の STAT_TYPES。2026-12-27にゲームに入れた（倍率は src/data/dungeonConfig.js の statTypes）
//                   種族データ（src/data/species/）の statType と同じでないと検査で止まる
//   立ち方：ground＝地面に立つ（絵の下端を揃える）／float＝浮いている（下端は自由）

// ステータスの型（名前とひとこと。実際の倍率は src/data/dungeonConfig.js の statTypes で、どれも仮値）
export const STAT_TYPES = {
  balance: { name: 'バランス', note: '差なし' },
  tank: { name: '硬い', note: 'DEF・HP高め、ATK・SPD低め' },
  swift: { name: '素早い', note: 'SPD高め・HP低め' },
  power: { name: '力', note: 'ATK高め、HP・DEF低め' },
  bulky: { name: 'タフ', note: 'HP高め・ATK低め' },
}

export const STANCES = { ground: '地面に立つ', float: '浮いている' }

// 枠→ブロック内の階（エリートは3・4階目に、たまに雑魚の代わりに出る）
export const SLOT_FLOORS = { a: [1, 2], b: [3], c: [4], elite: [3, 4], boss: [5] }
export const SLOT_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'elite', 'boss']
export const ZONE_ORDER = ['fire', 'water', 'thunder', 'earth', 'light', 'dark']
export const CYCLE_COUNT = 3
export const CYCLE_THEMES = {
  1: '素朴なもの（小動物・スライム・魚）',
  2: '人型・ゴーレム・機械',
  3: '竜・霊・異形',
}

const RAW = {
  fire: {
    1: [
      ['a1', 'ember', 'ヒノコ', 'spirit', 'balance', 'ground', '顔のある小さな炎'],
      ['a2', 'cinderMouse', 'ヒダネネズミ', 'beast', 'swift', 'ground', 'しっぽの先に火がともった小ネズミ'],
      ['b1', 'fireBat', 'フレイムバット', 'beast', 'swift', 'float', '翼を広げた赤いコウモリ'],
      ['b2', 'flareMoth', 'ホムラガ', 'insect', 'swift', 'float', '燃える羽を広げた蛾'],
      ['c1', 'magmaLizard', 'マグマトカゲ', 'reptile', 'power', 'ground', '舌を垂らした正面顔のトカゲ'],
      ['c2', 'volcanoTurtle', 'カザンガメ', 'reptile', 'tank', 'ground', '甲羅が小さな火山になっている亀'],
      ['elite', 'flameFox', 'ホムラギツネ', 'beast', 'swift', 'ground', '炎の尾が2本ある狐'],
      ['boss', 'flameDjinn', '炎の魔人', 'humanoid', 'power', 'float', '冠をかぶり腕を広げた魔人'],
    ],
    2: [
      ['a1', 'lanternImp', 'ランタンインプ', 'humanoid', 'swift', 'ground', '提灯を下げた小鬼'],
      ['a2', 'kilnPot', 'かまどつぼ', 'golem', 'tank', 'ground', '口から火を噴く足つきの壺'],
      ['b1', 'forgeDwarf', 'フォージドワーフ', 'humanoid', 'power', 'ground', '槌をかついだ鍛冶の小人'],
      ['b2', 'boilerBot', 'ボイラーロボ', 'machine', 'tank', 'ground', '煙突から蒸気を吐く丸い釜のロボ'],
      ['c1', 'flameFencer', 'フレイムフェンサー', 'humanoid', 'swift', 'ground', '炎の細剣を構えた剣士'],
      ['c2', 'lavaGolem', 'ようがんゴーレム', 'golem', 'bulky', 'ground', 'ひび割れから溶岩が光る岩人形'],
      ['elite', 'blazeKnight', 'ブレイズナイト', 'humanoid', 'power', 'ground', '燃えるマントの重装騎士'],
      ['boss', 'furnaceColossus', '溶鉱炉の巨兵', 'machine', 'tank', 'ground', '胸の炉が赤く開いた鉄の巨人'],
    ],
    3: [
      ['a1', 'onibi', 'オニビ', 'spirit', 'swift', 'float', 'ゆらめく鬼火に鋭い目'],
      ['a2', 'ashWraith', 'ハイカブリ', 'spirit', 'balance', 'float', '灰のぼろ布をかぶった霊'],
      ['b1', 'fireDrakeling', 'コドレイク', 'dragon', 'power', 'ground', '座って小さな翼を広げた子竜'],
      ['b2', 'flameWheel', 'かえんぐるま', 'aberration', 'swift', 'ground', '顔のついた燃える車輪'],
      ['c1', 'salamander', 'サラマンダー', 'reptile', 'bulky', 'ground', '背中が燃えている大トカゲ'],
      ['c2', 'magmaMaw', 'マグマあぎと', 'aberration', 'power', 'ground', '溶岩だまりから開いた大口'],
      ['elite', 'phoenix', 'フェニックス', 'bird', 'swift', 'float', '炎の翼と長い尾羽の鳥'],
      ['boss', 'crimsonDragon', '紅蓮竜', 'dragon', 'power', 'ground', '翼を広げて火を吐く竜'],
    ],
  },
  water: {
    1: [
      ['a1', 'puddleEye', 'ミズタマ', 'slime', 'balance', 'ground', '大きな一つ目のしずく'],
      ['a2', 'bubbleSprite', 'あわぼうず', 'spirit', 'swift', 'float', '泡がくっついた丸い精'],
      ['b1', 'aquaFish', 'アクアフィッシュ', 'fish', 'swift', 'float', '横向きの魚'],
      ['b2', 'spikePuffer', 'トゲフグ', 'fish', 'tank', 'float', 'ふくらんだトゲだらけのフグ'],
      ['c1', 'shellCrab', 'シェルクラブ', 'fish', 'tank', 'ground', 'はさみを上げたカニ'],
      ['c2', 'dewFrog', 'しずくガエル', 'reptile', 'bulky', 'ground', '頭にしずくを乗せたカエル'],
      ['elite', 'hornDolphin', 'ツノイルカ', 'fish', 'swift', 'float', '一本角のイルカ'],
      ['boss', 'seaSerpent', '大海蛇', 'reptile', 'power', 'ground', 'とぐろを巻いた海蛇'],
    ],
    2: [
      ['a1', 'kappaKid', 'カッパこぞう', 'humanoid', 'swift', 'ground', '皿と甲羅の小さな河童'],
      ['a2', 'pumpBot', 'ポンプロボ', 'machine', 'bulky', 'ground', '手押しポンプの形をした水を吐くロボ'],
      ['b1', 'merman', 'マーマン', 'humanoid', 'power', 'ground', '三つ又の槍を持った魚人'],
      ['b2', 'divingHelm', 'せんすいヘルム', 'machine', 'tank', 'ground', '丸窓のついた古い潜水服'],
      ['c1', 'floeGolem', 'ひょうかいゴーレム', 'golem', 'tank', 'ground', '氷のかたまりを積んだ人形'],
      ['c2', 'snowGuard', 'ゆきだるま兵', 'golem', 'bulky', 'ground', 'バケツの帽子をかぶった雪だるま'],
      ['elite', 'tidePirate', 'うしおの海賊', 'humanoid', 'power', 'ground', '曲刀と眼帯の海賊'],
      ['boss', 'iceQueen', '氷の女王', 'humanoid', 'balance', 'ground', '氷の冠と広がるドレス'],
    ],
    3: [
      ['a1', 'dropGhost', 'しずくの霊', 'spirit', 'balance', 'float', 'しずく形の半透明の霊'],
      ['a2', 'seaSlug', 'ウミウシもどき', 'aberration', 'bulky', 'ground', '触角とひだ飾りのある軟体'],
      ['b1', 'seaDragonet', 'シードラゴン', 'dragon', 'swift', 'float', 'タツノオトシゴ形の小竜'],
      ['b2', 'abyssAngler', 'ちょうちんアンコウ', 'aberration', 'power', 'float', '光る提灯と大きな牙'],
      ['c1', 'siren', 'セイレーン', 'spirit', 'swift', 'float', '歌う半霊の人魚'],
      ['c2', 'krakenArm', 'クラーケンの腕', 'aberration', 'power', 'ground', '水面から突き出た吸盤の触手'],
      ['elite', 'mizuchi', 'ミズチ', 'dragon', 'swift', 'float', '角のある細長い水竜'],
      ['boss', 'leviathan', 'リヴァイアサン', 'dragon', 'bulky', 'ground', '大波をまとった巨大な海竜'],
    ],
  },
  thunder: {
    1: [
      ['a1', 'stormCloud', 'ビリビリ雲', 'spirit', 'balance', 'float', '稲妻を落とす灰色の雲'],
      ['a2', 'staticFluff', 'パチパチ毛玉', 'beast', 'swift', 'ground', '毛が逆立った丸い毛玉'],
      ['b1', 'thunderBird', 'サンダーバード', 'bird', 'swift', 'float', '翼を広げた正面向きの鳥'],
      ['b2', 'elecCatfish', 'でんきナマズ', 'fish', 'bulky', 'ground', '稲妻形のヒゲのナマズ'],
      ['c1', 'elecWolf', 'エレキウルフ', 'beast', 'power', 'ground', '耳の立った狼の正面顔'],
      ['c2', 'boltFirefly', 'イナズマホタル', 'insect', 'swift', 'float', 'お尻が稲妻色に光るホタル'],
      ['elite', 'thunderLynx', 'いかずちヤマネコ', 'beast', 'swift', 'ground', 'ギザギザの尾の山猫'],
      ['boss', 'thunderGolem', '雷神ゴーレム', 'golem', 'tank', 'ground', '頭に角が2本ある四角いゴーレム'],
    ],
    2: [
      ['a1', 'plugImp', 'プラグこぞう', 'machine', 'swift', 'ground', 'コンセントのプラグ頭の小人'],
      ['a2', 'bulbHead', 'でんきゅう頭', 'humanoid', 'balance', 'ground', '電球の頭が光る人型'],
      ['b1', 'coilSentry', 'コイル番兵', 'machine', 'tank', 'ground', 'コイルの塔に足が生えた番兵'],
      ['b2', 'drumOgre', 'たいこ鬼', 'humanoid', 'power', 'ground', '太鼓を背負った小鬼'],
      ['c1', 'antennaBot', 'アンテナロボ', 'machine', 'swift', 'ground', '頭のアンテナから火花が出るロボ'],
      ['c2', 'boltLancer', 'いなずま槍兵', 'humanoid', 'power', 'ground', '稲妻形の槍を構えた兵士'],
      ['elite', 'stormSamurai', 'らいめい侍', 'humanoid', 'power', 'ground', '刀に稲妻をまとわせた侍'],
      ['boss', 'thunderShogun', '雷鳴の大将軍', 'machine', 'tank', 'ground', '大きな兜と発電機の鎧'],
    ],
    3: [
      ['a1', 'plasmaOrb', 'プラズマ球', 'spirit', 'swift', 'float', '中で稲妻が走る球'],
      ['a2', 'sparkGhost', 'スパークゴースト', 'spirit', 'balance', 'float', '火花を散らす霊'],
      ['b1', 'boltWyvern', 'サンダーワイバーン', 'dragon', 'swift', 'float', '稲妻形の翼の飛竜'],
      ['b2', 'noiseBlob', 'ノイズのかたまり', 'aberration', 'bulky', 'ground', '砂嵐のようにざらついたもや'],
      ['c1', 'nue', 'ヌエ', 'aberration', 'power', 'ground', '猿の顔・虎の体・蛇の尾'],
      ['c2', 'boltCentipede', 'いなずまムカデ', 'insect', 'swift', 'ground', 'ジグザグに体を曲げたムカデ'],
      ['elite', 'kirin', '麒麟', 'dragon', 'swift', 'ground', 'たてがみが稲妻の一角の霊獣'],
      ['boss', 'thunderDragon', '轟雷竜', 'dragon', 'power', 'float', '雷雲から体を出した竜'],
    ],
  },
  earth: {
    1: [
      ['a1', 'mudBlob', 'どろんこ', 'slime', 'bulky', 'ground', '垂れた泥のかたまり'],
      ['a2', 'pebble', 'いしころ', 'golem', 'tank', 'ground', '目のついた丸い石'],
      ['b1', 'rockTurtle', 'ロックタートル', 'reptile', 'tank', 'ground', '岩の甲羅の亀'],
      ['b2', 'mushroomKid', 'キノコぼうや', 'plant', 'balance', 'ground', '大きな傘のキノコ'],
      ['c1', 'drillMole', 'モールドリル', 'beast', 'power', 'ground', '鼻先がドリルのモグラ'],
      ['c2', 'prickCactus', 'トゲサボテン', 'plant', 'tank', 'ground', '腕を上げたサボテン'],
      ['elite', 'boulderBoar', 'イワイノシシ', 'beast', 'power', 'ground', '岩の牙のイノシシ'],
      ['boss', 'stoneGiant', '岩石巨人', 'golem', 'bulky', 'ground', '腕の太い岩の巨人'],
    ],
    2: [
      ['a1', 'haniwa', 'はにわ兵', 'golem', 'balance', 'ground', '丸い目と口のはにわ'],
      ['a2', 'pickMiner', 'つるはし坑夫', 'humanoid', 'power', 'ground', 'ヘルメットとつるはしの小人'],
      ['b1', 'clayGolem', 'クレイゴーレム', 'golem', 'bulky', 'ground', '粘土を盛った人形'],
      ['b2', 'cartBot', 'トロッコロボ', 'machine', 'swift', 'ground', '車輪で走るトロッコ'],
      ['c1', 'drillTank', 'ドリルタンク', 'machine', 'power', 'ground', 'キャタピラに大きなドリル'],
      ['c2', 'dogu', 'どぐう', 'golem', 'tank', 'ground', '大きな目の土偶'],
      ['elite', 'earthShaman', '大地の祈祷師', 'humanoid', 'balance', 'ground', '仮面と杖の祈祷師'],
      ['boss', 'ruinColossus', '遺跡の守護像', 'golem', 'tank', 'ground', '苔むした石像の巨人'],
    ],
    3: [
      ['a1', 'dustDevil', 'スナボコリ', 'spirit', 'swift', 'float', '小さな砂のつむじ風'],
      ['a2', 'rootCrawler', 'ねっこ這い', 'plant', 'balance', 'ground', '根を足にして歩く切り株'],
      ['b1', 'sandWorm', 'サンドワーム', 'aberration', 'bulky', 'ground', '地面から出た輪の口の大ミミズ'],
      ['b2', 'boneLizard', 'ほねトカゲ', 'reptile', 'swift', 'ground', '化石の骨だけのトカゲ'],
      ['c1', 'earthDrake', 'アースドレイク', 'dragon', 'tank', 'ground', '翼のない岩うろこの竜'],
      ['c2', 'mandrake', 'マンドラゴラ', 'plant', 'power', 'ground', '叫ぶ顔の根っこ'],
      ['elite', 'basilisk', 'バジリスク', 'reptile', 'power', 'ground', 'とさかのある大蛇'],
      ['boss', 'elderEarthDragon', '岩鱗の地竜王', 'dragon', 'tank', 'ground', '背に岩山を背負った竜'],
    ],
  },
  light: {
    1: [
      ['a1', 'wisp', 'ひかりのたま', 'spirit', 'balance', 'float', '光の粒をまとった玉'],
      ['a2', 'sunCat', 'ひだまりネコ', 'beast', 'swift', 'ground', 'しっぽの先が光る猫'],
      ['b1', 'holyRabbit', 'ホーリーラビット', 'beast', 'swift', 'ground', '長い耳のウサギ'],
      ['b2', 'starBit', 'ほしくず', 'spirit', 'swift', 'float', '顔のある小さな星'],
      ['c1', 'crystalKnight', 'クリスタルナイト', 'humanoid', 'tank', 'ground', '灰色の鎧の騎士'],
      ['c2', 'glowButterfly', 'ひかりチョウ', 'insect', 'swift', 'float', '光る羽のチョウ'],
      ['elite', 'unicorn', 'ユニコーン', 'beast', 'swift', 'ground', '一本角の白馬'],
      ['boss', 'lightAngel', '光の天使', 'spirit', 'balance', 'float', '光輪と翼の天使'],
    ],
    2: [
      ['a1', 'candleKid', 'キャンドルこぞう', 'humanoid', 'balance', 'ground', '頭に火がともったろうそくの子'],
      ['a2', 'mirrorGuard', 'かがみの盾兵', 'humanoid', 'tank', 'ground', '大きな鏡の盾を構えた兵'],
      ['b1', 'glassSentinel', 'ステンドグラス兵', 'golem', 'balance', 'ground', '色ガラスを組んだ人形'],
      ['b2', 'lighthouseBot', 'とうだいロボ', 'machine', 'tank', 'ground', '頭の灯りが回る灯台形のロボ'],
      ['c1', 'bellRinger', 'ベルリンガー', 'humanoid', 'power', 'ground', '大きな鐘を振る修道服'],
      ['c2', 'prismGolem', 'プリズムゴーレム', 'golem', 'tank', 'ground', '三角の結晶を積んだ人形'],
      ['elite', 'paladin', 'パラディン', 'humanoid', 'tank', 'ground', '盾と槌を持った聖騎士'],
      ['boss', 'sunEngine', '日輪の機神', 'machine', 'bulky', 'ground', '背中に歯車の光輪を背負った機械'],
    ],
    3: [
      ['a1', 'sunbeamSpirit', 'こもれびの精', 'spirit', 'swift', 'float', '光の筋をまとった小さな精'],
      ['a2', 'wingedEye', 'はねのある目', 'aberration', 'balance', 'float', '翼の生えた一つ目'],
      ['b1', 'whiteDrake', 'ホワイトドレイク', 'dragon', 'power', 'ground', '首の長い白い子竜'],
      ['b2', 'valkyrie', 'ヴァルキリー', 'humanoid', 'swift', 'float', '羽根兜と槍の戦乙女'],
      ['c1', 'pegasus', 'ペガサス', 'beast', 'swift', 'float', '翼のある白馬'],
      ['c2', 'seraphShard', 'セラフのかけら', 'aberration', 'tank', 'float', '6枚の羽が生えた結晶'],
      ['elite', 'griffin', 'グリフォン', 'beast', 'power', 'ground', '鷲の頭と獅子の体'],
      ['boss', 'dawnDragon', '暁の聖竜', 'dragon', 'balance', 'float', '光輪を背にした竜'],
    ],
  },
  dark: {
    1: [
      ['a1', 'shadeBall', 'ヤミダマ', 'slime', 'balance', 'ground', '目だけ光る黒い玉'],
      ['a2', 'nightCrow', 'ヨナキガラス', 'bird', 'swift', 'float', '赤い目のカラス'],
      ['b1', 'shadowCat', 'かげネコ', 'beast', 'swift', 'ground', '背中を丸めた黒猫'],
      ['b2', 'venomSpider', 'ドクグモ', 'insect', 'power', 'ground', '足を広げた毒グモ'],
      ['c1', 'sheetGhost', 'おばけ布', 'spirit', 'balance', 'float', '布をかぶったおばけ'],
      ['c2', 'boneHound', 'ホネイヌ', 'beast', 'power', 'ground', '骨だけの犬'],
      ['elite', 'blackGoat', 'くろヤギ', 'beast', 'power', 'ground', '曲がった角の黒山羊'],
      ['boss', 'eclipseOwl', '月喰いフクロウ', 'bird', 'balance', 'float', '三日月を背にした大フクロウ'],
    ],
    2: [
      ['a1', 'skeleton', 'ガイコツ兵', 'humanoid', 'balance', 'ground', '剣と盾の骸骨'],
      ['a2', 'pumpkinHead', 'カボチャ頭', 'plant', 'power', 'ground', '笑うカボチャ頭のかかし'],
      ['b1', 'darkMage', 'くろまどうし', 'humanoid', 'swift', 'ground', 'とんがり帽子とローブ'],
      ['b2', 'cursedArmor', 'のろいの鎧', 'golem', 'tank', 'ground', '中身のない鎧'],
      ['c1', 'shadowNinja', 'かげ忍者', 'humanoid', 'swift', 'ground', '低く構えた忍者'],
      ['c2', 'marionette', 'あやつり人形', 'machine', 'balance', 'float', '糸で吊られた人形'],
      ['elite', 'reaper', 'しにがみ', 'spirit', 'power', 'float', '大鎌を持ったローブ'],
      ['boss', 'vampireCount', '吸血鬼伯爵', 'humanoid', 'balance', 'ground', 'マントを広げた吸血鬼'],
    ],
    3: [
      ['a1', 'grudgeMist', '怨念のもや', 'spirit', 'balance', 'float', '顔が浮かぶ黒いもや'],
      ['a2', 'shadowHand', 'かげの手', 'aberration', 'power', 'ground', '地面の影から伸びる手'],
      ['b1', 'darkDrake', 'ダークドレイク', 'dragon', 'power', 'ground', '翼で体を包んだ黒い子竜'],
      ['b2', 'mimic', 'ひとくい箱', 'aberration', 'bulky', 'ground', '牙の生えた宝箱'],
      ['c1', 'nightmare', 'ナイトメア', 'beast', 'swift', 'ground', '炎のたてがみの黒馬'],
      ['c2', 'hundredEyes', '百目', 'aberration', 'bulky', 'ground', '目だらけのかたまり'],
      ['elite', 'dullahan', 'デュラハン', 'humanoid', 'power', 'ground', '首を抱えた首なし騎士'],
      ['boss', 'abyssDragon', '常闇の冥竜', 'dragon', 'power', 'ground', '闇から首を出した三つ目の竜'],
    ],
  },
}

// 2026-11までに描いた既存20種（絵と id を変えない。ボス5体は24×24に描き直す予定）
export const LEGACY_SPECIES_IDS = [
  'ember', 'fireBat', 'magmaLizard', 'flameDjinn',
  'puddleEye', 'aquaFish', 'shellCrab', 'seaSerpent',
  'stormCloud', 'thunderBird', 'elecWolf', 'thunderGolem',
  'mudBlob', 'rockTurtle', 'drillMole', 'stoneGiant',
  'wisp', 'holyRabbit', 'crystalKnight', 'lightAngel',
]

function tierOfSlot(slot) {
  if (slot === 'elite') return 'elite'
  if (slot === 'boss') return 'boss'
  return 'grunt'
}

// 使いやすい形に直した名簿（144件）
export const ROSTER = ZONE_ORDER.flatMap((element, zoneIndex) =>
  Object.entries(RAW[element]).flatMap(([cycleText, rows]) => {
    const cycle = Number(cycleText)
    // このブロックの最初の階（1周＝30階）
    const firstFloor = (cycle - 1) * ZONE_ORDER.length * 5 + zoneIndex * 5 + 1
    return rows.map(([slot, id, name, family, statType, stance, look]) => {
      const tier = tierOfSlot(slot)
      const slotKey = tier === 'grunt' ? slot[0] : slot
      return {
        id, name, element, cycle, slot, tier, family, statType, stance, look,
        floorsInBlock: SLOT_FLOORS[slotKey],
        floors: SLOT_FLOORS[slotKey].map((n) => firstFloor + n - 1),
        legacy: LEGACY_SPECIES_IDS.includes(id),
      }
    })
  }))

export const ROSTER_BY_ID = Object.fromEntries(ROSTER.map((entry) => [entry.id, entry]))
