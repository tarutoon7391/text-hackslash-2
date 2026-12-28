// 進化した絵で、わざとルールを外している所（検査は tools/enemy-art/lib/evolved.js）
//   outline：輪郭なしで外周に置いてよい文字（炎・光・稲妻など）／detached：本体から離して置いてよいマスの数／singles：1マスの点が多くてもよい
export const EVOLVED_EXCEPTIONS = {
  cinderMouse: { outline: 'yr' }, // ヒダネネズミ
  fireBat: { outline: 'y' }, // フレイムバット
  magmaLizard: { outline: 'r' }, // マグマトカゲ
  volcanoTurtle: { outline: 'yr', detached: 2 }, // カザンガメ
  flameFox: { outline: 'yr' }, // ホムラギツネ
  lanternImp: { outline: 'yr' }, // ランタンインプ
  kilnPot: { outline: 'yr' }, // かまどつぼ
  bubbleSprite: { outline: 'l', detached: 6 }, // あわぼうず
  spikePuffer: { singles: true }, // トゲフグ
  hornDolphin: { outline: 'w' }, // ツノイルカ
  pumpBot: { outline: 'lw' }, // ポンプロボ
  stormCloud: { outline: 'ml' }, // ビリビリ雲
  staticFluff: { outline: 'l' }, // パチパチ毛玉
  elecCatfish: { outline: 'w' }, // でんきナマズ
  boltFirefly: { outline: 'gl' }, // イナズマホタル
  thunderLynx: { outline: 'l' }, // いかずちヤマネコ
  plugImp: { outline: 'y' }, // プラグこぞう
  bulbHead: { outline: 'y' }, // でんきゅう頭
  coilSentry: { outline: 'w' }, // コイル番兵
  antennaBot: { outline: 'w' }, // アンテナロボ
  boltLancer: { outline: 'w' }, // いなずま槍兵
  stormSamurai: { outline: 'w' }, // らいめい侍
  plasmaOrb: { outline: 'l' }, // プラズマ球
  boltWyvern: { outline: 'w' }, // サンダーワイバーン
  kirin: { outline: 'l' }, // 麒麟
  prickCactus: { outline: 'r' }, // トゲサボテン
  drillTank: { outline: 'y' }, // ドリルタンク
  earthShaman: { outline: 'y' }, // 大地の祈祷師
  wisp: { outline: 'l', detached: 8 }, // ひかりのたま
  sunCat: { outline: 'y' }, // ひだまりネコ
  holyRabbit: { outline: 'y' }, // ホーリーラビット
  unicorn: { outline: 'yw' }, // ユニコーン
  lighthouseBot: { outline: 'y', detached: 4 }, // とうだいロボ
  sunbeamSpirit: { outline: 'y', detached: 24 }, // こもれびの精
  wingedEye: { outline: 'y' }, // はねのある目
  nightCrow: { outline: 'g' }, // ヨナキガラス
  shadowCat: { outline: 'ML' }, // かげネコ
  venomSpider: { outline: 'y' }, // ドクグモ
  shadowNinja: { outline: 'g' }, // かげ忍者
  marionette: { outline: 'g' }, // あやつり人形
}
