// 絵のルールの例外（わざと破っている箇所）を絵ごとに書く場所
// 例外は必ず reason（なぜ破るのか）を書く。検査の結果に「例外」として毎回表示される
//
// 書けるもの：
//   outline: 'yl'      … 輪郭なしで外周に置いてよい文字（炎の先・光の粒など）
//   detached: 12       … 本体から離して置いてよいマスの数（光の粒など）
//   bottom: true       … 地面に立つ絵だが、下端を揃えなくてよい
//   stripes: true      … 1マス幅の縞を使ってよい（歯・模様など）
//   singles: true      … 1マスだけの点が多くてもよい
//   fill: true         … 塗りの面積・大きさの目安から外れてよい
//   light: true        … 光の向きの目安から外れてよい
//   similar: ['id']    … この絵とは似ていてよい
//
// 例：
//   wispLantern: { reason: '提灯の光をわざと離している', detached: 4, outline: 'y' },

export const SPRITE_EXCEPTIONS = {
  lightAngel: { reason: '光輪は輪郭なしで光らせる', outline: 'y' },
  dawnDragon: { reason: '光輪は輪郭なしで光らせる', outline: 'y' },
  nightCrow: { reason: 'くちばしは輪郭なしで灰色に見せる', outline: 'g' },
  boneHound: { reason: 'あばら骨を縞で描いている', stripes: true },
  prickCactus: { reason: 'てっぺんの花は輪郭なしで赤く見せる', outline: 'r' },
  cinderMouse: { reason: 'しっぽの火は輪郭なしで光らせる', outline: 'y' },
  flareMoth: { reason: '触角と羽のふちのギザギザは1マスの点で描く', singles: true },
  flameFox: { reason: '尾の先の炎は輪郭なしで光らせる', outline: 'y' },
  sunCat: { reason: 'しっぽの先の光は輪郭なしで光らせる', outline: 'w' },
  unicorn: { reason: '角とたてがみ・尾は輪郭なしで光らせる', outline: 'yw' },
  elecCatfish: { reason: '稲妻形のヒゲは輪郭なしの白い線で描く。背が暗く腹が明るい魚なので、明るい色が下に来る', outline: 'w', light: true },
  boltFirefly: { reason: 'お尻が光る虫なので明るい色が下に来る。薄い羽と光の粒は輪郭なしで見せ、粒は本体から離して置く。触角と粒は1マスの点で描く', light: true, singles: true, outline: 'gl', detached: 2 },
  thunderLynx: { reason: 'ギザギザの尾は輪郭なしで稲妻のように光らせる', outline: 'l' },
  spikePuffer: { reason: '腹が白い魚なので明るい色が下に来る。トゲは1マスの点で描く', light: true, singles: true },
  hornDolphin: { reason: '角は輪郭なしで白く見せる', outline: 'w' },
  bubbleSprite: { reason: '浮かんでいく小さな泡は、輪郭なしで本体から離して置く', outline: 'l', detached: 5 },
  // ---- 2周目（人型・ゴーレム・機械）----
  flameFencer: { reason: '斜めに構えた細剣は1マスの点で描く', singles: true },
  lavaGolem: { reason: '岩の継ぎ目で光る溶岩を1マスの筋で描く', stripes: true },
  kappaKid: { reason: '頭の毛のギザギザと甲羅の模様は1マスで描く。毛を影の色で塗るので、明るい腹が下に来る', stripes: true, light: true },
  pumpBot: { reason: '蛇口から落ちる水は輪郭なしの粒で見せる', outline: 'lw' },
  merman: { reason: '三つ又の槍の歯は1マスおきに並べる', stripes: true },
  plugImp: { reason: '細い腕とコードは1マス幅で描く', stripes: true },
  coilSentry: { reason: 'コイルの巻き線は1マスの縞、火花は輪郭なしで光らせる', outline: 'w', stripes: true },
  antennaBot: { reason: 'アンテナの火花は輪郭なしで光らせる', outline: 'w' },
  boltLancer: { reason: '稲妻形の穂先は輪郭なしで光らせる', outline: 'w' },
  stormSamurai: { reason: '刀の火花は輪郭なしで光らせる', outline: 'w' },
  drillTank: { reason: 'ドリルのらせんは1マスの筋で描く', stripes: true },
  lighthouseBot: { reason: '灯りの光は輪郭なしで光らせる', outline: 'y' },
  marionette: { reason: '吊り糸は輪郭なしの細い線で描く', outline: 'g' },
  sunEngine: { reason: '背中の歯車の歯は1マスおきに並ぶ', stripes: true },
  shadowNinja: { reason: '構えたクナイは輪郭なしの細い線で描く', outline: 'g' },
  // ---- 3周目（竜・霊・異形）----
  flameWheel: { reason: '車輪のスポークは1マス幅で描く', stripes: true },
  crimsonDragon: { reason: '吐く炎は輪郭なしで光らせる', outline: 'yrw' },
  boltWyvern: { reason: '稲妻形の翼のふちはギザギザに欠く。尾の先の稲妻は輪郭なしで光らせる', outline: 'w', stripes: true },
  boneLizard: { reason: '歯とあばら骨は1マスおきに並べる', stripes: true },
  nue: { reason: '猿の顔・虎の体・蛇の尾を1枚に入れるので、マスいっぱいに描く', fill: true },
  sunbeamSpirit: { reason: 'まとっている光の筋は、輪郭なしで本体から離して置く', outline: 'y', detached: 16, singles: true },
}

// 2026-11までに描いた絵（既存の雑魚15種＋汎用2枚）。見た目を変えない方針なので、絵のルールは「参考」として表示するだけ
// （大きさ・文字などの形式は検査する。既存ボス5体は24×24に描き直したので、新しい絵と同じ基準で検査する）
export const GENERIC_SPRITES = {
  beast: { tier: 'grunt', name: '汎用の魔獣' },
  guardian: { tier: 'boss', name: '汎用の守護者' },
}
