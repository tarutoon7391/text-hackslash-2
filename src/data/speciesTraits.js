// 種族ごとの「攻撃の動き・スキル・状態異常耐性」
// 種族と絵は src/data/species/ にあり、ここは戦い方だけをまとめた表（id は種族の id と同じ）
//
// fx：通常攻撃の動き（かみつき・ひっかき など）。演出の絵は attackEffects.js の EFFECTS、色は本体の属性の色
//     スキルを使った時は、今までどおり属性の演出（火柱・水柱 など）が出る
// skills：使うスキル（1〜2個）。本体の属性のスキルだけ（skills_elemental.js）。「モンスターの攻撃は本体の属性の攻撃のみ」の決まり
//     割りふりの目安（仮）：雑魚＝1周目★1を1個／2周目★1と★2／3周目★2を2個
//                           エリート＝★1と★2／★2を2個／★2と★3　　ボス＝★2を2個／★2と★3／★3と★2
//     光は★2に攻撃スキルが無いので、攻撃は「煌めきの一撃」「聖別」、ほかは守りのスキル（浄化の波は状態異常の時だけ使う）
//     使う頻度とMPは dungeonConfig.js の enemySkills
// resists：状態異常耐性を種族ごとに上書きしたい時だけ書く（書かなければ dungeonConfig.js の ailmentResists の決まりで決まる）
//
// 種族を足した時はここにも1行足す（足し忘れるとテスト test/enemy-art-smoke.js で止まる）
import { DUNGEON_CONFIG } from './dungeonConfig.js'
import { STATUS_EFFECTS, STATUS_EFFECT_IDS } from './statusEffects.js'
import { getElementMultiplier, WEAKNESS_MULT } from './elements.js'

export const SPECIES_TRAITS = {
  // 火 1周目
  ember:            { fx: 'spit', skills: ['fire_1_1'] }, // ヒノコ
  cinderMouse:      { fx: 'bite', skills: ['fire_1_1'] }, // ヒダネネズミ
  fireBat:          { fx: 'bite', skills: ['fire_1_1'] }, // フレイムバット
  flareMoth:        { fx: 'gust', skills: ['fire_1_1'] }, // ホムラガ
  magmaLizard:      { fx: 'whip', skills: ['fire_1_2'] }, // マグマトカゲ
  volcanoTurtle:    { fx: 'shot', skills: ['fire_1_1'] }, // カザンガメ
  flameFox:         { fx: 'claw', skills: ['fire_1_2', 'fire_2_1'] }, // ホムラギツネ
  flameDjinn:       { fx: 'punch', skills: ['fire_2_1', 'fire_2_2'] }, // 炎の魔人
  // 火 2周目
  lanternImp:       { fx: 'smash', skills: ['fire_1_1', 'fire_2_1'] }, // ランタンインプ
  kilnPot:          { fx: 'spit', skills: ['fire_1_1', 'fire_2_1'] }, // かまどつぼ
  forgeDwarf:       { fx: 'smash', skills: ['fire_1_2', 'fire_2_2'] }, // フォージドワーフ
  boilerBot:        { fx: 'tackle', skills: ['fire_1_1', 'fire_2_1'] }, // ボイラーロボ
  flameFencer:      { fx: 'thrust', skills: ['fire_1_1', 'fire_2_1'] }, // フレイムフェンサー
  lavaGolem:        { fx: 'punch', skills: ['fire_1_1', 'fire_2_2'] }, // ようがんゴーレム
  blazeKnight:      { fx: 'slash', skills: ['fire_2_1', 'fire_2_2'] }, // ブレイズナイト
  furnaceColossus:  { fx: 'stomp', skills: ['fire_2_1', 'fire_3_2'] }, // 溶鉱炉の巨兵
  // 火 3周目
  onibi:            { fx: 'haunt', skills: ['fire_2_1', 'fire_2_2'] }, // オニビ
  ashWraith:        { fx: 'haunt', skills: ['fire_2_1', 'fire_2_2'] }, // ハイカブリ
  fireDrakeling:    { fx: 'breath', skills: ['fire_2_1', 'fire_2_2'] }, // コドレイク
  flameWheel:       { fx: 'spin', skills: ['fire_2_1', 'fire_2_2'] }, // かえんぐるま
  salamander:       { fx: 'tail', skills: ['fire_2_1', 'fire_2_2'] }, // サラマンダー
  magmaMaw:         { fx: 'bite', skills: ['fire_2_1', 'fire_2_2'] }, // マグマあぎと
  phoenix:          { fx: 'gust', skills: ['fire_2_1', 'fire_3_2'] }, // フェニックス
  crimsonDragon:    { fx: 'breath', skills: ['fire_3_1', 'fire_2_2'] }, // 紅蓮竜
  // 水 1周目
  puddleEye:        { fx: 'tackle', skills: ['water_1_1'] }, // ミズタマ
  bubbleSprite:     { fx: 'spit', skills: ['water_1_1'] }, // あわぼうず
  aquaFish:         { fx: 'tail', skills: ['water_1_1'] }, // アクアフィッシュ
  spikePuffer:      { fx: 'sting', skills: ['water_1_1'] }, // トゲフグ
  shellCrab:        { fx: 'bite', skills: ['water_1_1'] }, // シェルクラブ
  dewFrog:          { fx: 'whip', skills: ['water_1_1'] }, // しずくガエル
  hornDolphin:      { fx: 'thrust', skills: ['water_1_2', 'water_2_1'] }, // ツノイルカ
  seaSerpent:       { fx: 'bite', skills: ['water_2_1', 'water_2_2'] }, // 大海蛇
  // 水 2周目
  kappaKid:         { fx: 'punch', skills: ['water_1_1', 'water_2_1'] }, // カッパこぞう
  pumpBot:          { fx: 'spit', skills: ['water_1_1', 'water_2_2'] }, // ポンプロボ
  merman:           { fx: 'thrust', skills: ['water_1_2', 'water_2_2'] }, // マーマン
  divingHelm:       { fx: 'punch', skills: ['water_1_1', 'water_2_1'] }, // せんすいヘルム
  floeGolem:        { fx: 'smash', skills: ['water_1_1', 'water_2_1'] }, // ひょうかいゴーレム
  snowGuard:        { fx: 'shot', skills: ['water_1_1', 'water_2_2'] }, // ゆきだるま兵
  tidePirate:       { fx: 'slash', skills: ['water_2_1', 'water_2_2'] }, // うしおの海賊
  iceQueen:         { fx: 'beam', skills: ['water_2_1', 'water_3_2'] }, // 氷の女王
  // 水 3周目
  dropGhost:        { fx: 'haunt', skills: ['water_2_1', 'water_2_2'] }, // しずくの霊
  seaSlug:          { fx: 'spit', skills: ['water_2_1', 'water_2_2'] }, // ウミウシもどき
  seaDragonet:      { fx: 'spit', skills: ['water_2_1', 'water_2_2'] }, // シードラゴン
  abyssAngler:      { fx: 'bite', skills: ['water_2_1', 'water_2_2'] }, // ちょうちんアンコウ
  siren:            { fx: 'sonic', skills: ['water_2_1', 'water_2_2'] }, // セイレーン
  krakenArm:        { fx: 'whip', skills: ['water_2_1', 'water_2_2'] }, // クラーケンの腕
  mizuchi:          { fx: 'breath', skills: ['water_2_1', 'water_3_2'] }, // ミズチ
  leviathan:        { fx: 'tail', skills: ['water_3_1', 'water_2_2'] }, // リヴァイアサン
  // 雷 1周目
  stormCloud:       { fx: 'zap', skills: ['thunder_1_1'] }, // ビリビリ雲
  staticFluff:      { fx: 'tackle', skills: ['thunder_1_1'] }, // パチパチ毛玉
  thunderBird:      { fx: 'peck', skills: ['thunder_1_1'] }, // サンダーバード
  elecCatfish:      { fx: 'whip', skills: ['thunder_1_1'] }, // でんきナマズ
  elecWolf:         { fx: 'bite', skills: ['thunder_1_2'] }, // エレキウルフ
  boltFirefly:      { fx: 'zap', skills: ['thunder_1_1'] }, // イナズマホタル
  thunderLynx:      { fx: 'claw', skills: ['thunder_1_2', 'thunder_2_1'] }, // いかずちヤマネコ
  thunderGolem:     { fx: 'punch', skills: ['thunder_2_1', 'thunder_2_2'] }, // 雷神ゴーレム
  // 雷 2周目
  plugImp:          { fx: 'sting', skills: ['thunder_1_1', 'thunder_2_1'] }, // プラグこぞう
  bulbHead:         { fx: 'beam', skills: ['thunder_1_1', 'thunder_2_2'] }, // でんきゅう頭
  coilSentry:       { fx: 'stomp', skills: ['thunder_1_1', 'thunder_2_1'] }, // コイル番兵
  drumOgre:         { fx: 'sonic', skills: ['thunder_1_2', 'thunder_2_2'] }, // たいこ鬼
  antennaBot:       { fx: 'zap', skills: ['thunder_1_1', 'thunder_2_1'] }, // アンテナロボ
  boltLancer:       { fx: 'thrust', skills: ['thunder_1_2', 'thunder_2_2'] }, // いなずま槍兵
  stormSamurai:     { fx: 'slash', skills: ['thunder_2_1', 'thunder_2_2'] }, // らいめい侍
  thunderShogun:    { fx: 'smash', skills: ['thunder_2_1', 'thunder_3_2'] }, // 雷鳴の大将軍
  // 雷 3周目
  plasmaOrb:        { fx: 'zap', skills: ['thunder_2_1', 'thunder_2_2'] }, // プラズマ球
  sparkGhost:       { fx: 'haunt', skills: ['thunder_2_1', 'thunder_2_2'] }, // スパークゴースト
  boltWyvern:       { fx: 'gust', skills: ['thunder_2_1', 'thunder_2_2'] }, // サンダーワイバーン
  noiseBlob:        { fx: 'sonic', skills: ['thunder_2_1', 'thunder_2_2'] }, // ノイズのかたまり
  nue:              { fx: 'claw', skills: ['thunder_2_1', 'thunder_2_2'] }, // ヌエ
  boltCentipede:    { fx: 'bite', skills: ['thunder_2_1', 'thunder_2_2'] }, // いなずまムカデ
  kirin:            { fx: 'thrust', skills: ['thunder_2_1', 'thunder_3_2'] }, // 麒麟
  thunderDragon:    { fx: 'breath', skills: ['thunder_3_1', 'thunder_2_2'] }, // 轟雷竜
  // 土 1周目
  mudBlob:          { fx: 'spit', skills: ['earth_1_1'] }, // どろんこ
  pebble:           { fx: 'tackle', skills: ['earth_1_1'] }, // いしころ
  rockTurtle:       { fx: 'bite', skills: ['earth_1_1'] }, // ロックタートル
  mushroomKid:      { fx: 'spit', skills: ['earth_1_1'] }, // キノコぼうや
  drillMole:        { fx: 'spin', skills: ['earth_1_2'] }, // モールドリル
  prickCactus:      { fx: 'sting', skills: ['earth_1_1'] }, // トゲサボテン
  boulderBoar:      { fx: 'tackle', skills: ['earth_1_2', 'earth_2_1'] }, // イワイノシシ
  stoneGiant:       { fx: 'smash', skills: ['earth_2_1', 'earth_2_2'] }, // 岩石巨人
  // 土 2周目
  haniwa:           { fx: 'punch', skills: ['earth_1_1', 'earth_2_2'] }, // はにわ兵
  pickMiner:        { fx: 'smash', skills: ['earth_1_2', 'earth_2_2'] }, // つるはし坑夫
  clayGolem:        { fx: 'punch', skills: ['earth_1_1', 'earth_2_2'] }, // クレイゴーレム
  cartBot:          { fx: 'tackle', skills: ['earth_1_1', 'earth_2_1'] }, // トロッコロボ
  drillTank:        { fx: 'spin', skills: ['earth_1_2', 'earth_2_2'] }, // ドリルタンク
  dogu:             { fx: 'beam', skills: ['earth_1_1', 'earth_2_1'] }, // どぐう
  earthShaman:      { fx: 'gaze', skills: ['earth_2_1', 'earth_2_2'] }, // 大地の祈祷師
  ruinColossus:     { fx: 'stomp', skills: ['earth_2_1', 'earth_3_2'] }, // 遺跡の守護像
  // 土 3周目
  dustDevil:        { fx: 'gust', skills: ['earth_2_1', 'earth_2_2'] }, // スナボコリ
  rootCrawler:      { fx: 'whip', skills: ['earth_2_1', 'earth_2_2'] }, // ねっこ這い
  sandWorm:         { fx: 'bite', skills: ['earth_2_1', 'earth_2_2'] }, // サンドワーム
  boneLizard:       { fx: 'tail', skills: ['earth_2_1', 'earth_2_2'] }, // ほねトカゲ
  earthDrake:       { fx: 'tail', skills: ['earth_2_1', 'earth_2_2'] }, // アースドレイク
  mandrake:         { fx: 'sonic', skills: ['earth_2_1', 'earth_2_2'] }, // マンドラゴラ
  basilisk:         { fx: 'gaze', skills: ['earth_2_1', 'earth_3_2'] }, // バジリスク
  elderEarthDragon: { fx: 'stomp', skills: ['earth_3_1', 'earth_2_2'] }, // 岩鱗の地竜王
  // 光 1周目
  wisp:             { fx: 'tackle', skills: ['light_1_1'] }, // ひかりのたま
  sunCat:           { fx: 'claw', skills: ['light_1_1'] }, // ひだまりネコ
  holyRabbit:       { fx: 'tackle', skills: ['light_1_1'] }, // ホーリーラビット
  starBit:          { fx: 'shot', skills: ['light_1_1'] }, // ほしくず
  crystalKnight:    { fx: 'slash', skills: ['light_1_1'] }, // クリスタルナイト
  glowButterfly:    { fx: 'gust', skills: ['light_1_1'] }, // ひかりチョウ
  unicorn:          { fx: 'thrust', skills: ['light_1_1', 'light_2_1'] }, // ユニコーン
  lightAngel:       { fx: 'beam', skills: ['light_1_1', 'light_2_2'] }, // 光の天使
  // 光 2周目
  candleKid:        { fx: 'spit', skills: ['light_1_1', 'light_2_1'] }, // キャンドルこぞう
  mirrorGuard:      { fx: 'tackle', skills: ['light_1_1', 'light_2_2'] }, // かがみの盾兵
  glassSentinel:    { fx: 'sting', skills: ['light_1_1', 'light_2_1'] }, // ステンドグラス兵
  lighthouseBot:    { fx: 'beam', skills: ['light_1_1', 'light_2_2'] }, // とうだいロボ
  bellRinger:       { fx: 'sonic', skills: ['light_1_1', 'light_2_1'] }, // ベルリンガー
  prismGolem:       { fx: 'punch', skills: ['light_1_1', 'light_2_2'] }, // プリズムゴーレム
  paladin:          { fx: 'smash', skills: ['light_1_1', 'light_2_2'] }, // パラディン
  sunEngine:        { fx: 'spin', skills: ['light_3_1', 'light_2_2'] }, // 日輪の機神
  // 光 3周目
  sunbeamSpirit:    { fx: 'haunt', skills: ['light_1_1', 'light_2_1'] }, // こもれびの精
  wingedEye:        { fx: 'gaze', skills: ['light_1_1', 'light_2_1'] }, // はねのある目
  whiteDrake:       { fx: 'breath', skills: ['light_1_1', 'light_2_1'] }, // ホワイトドレイク
  valkyrie:         { fx: 'thrust', skills: ['light_1_1', 'light_2_1'] }, // ヴァルキリー
  pegasus:          { fx: 'stomp', skills: ['light_1_1', 'light_2_1'] }, // ペガサス
  seraphShard:      { fx: 'shot', skills: ['light_1_1', 'light_2_2'] }, // セラフのかけら
  griffin:          { fx: 'claw', skills: ['light_3_1', 'light_2_1'] }, // グリフォン
  dawnDragon:       { fx: 'breath', skills: ['light_3_1', 'light_3_2'] }, // 暁の聖竜
  // 闇 1周目
  shadeBall:        { fx: 'tackle', skills: ['dark_1_1'] }, // ヤミダマ
  nightCrow:        { fx: 'peck', skills: ['dark_1_1'] }, // ヨナキガラス
  shadowCat:        { fx: 'claw', skills: ['dark_1_1'] }, // かげネコ
  venomSpider:      { fx: 'bite', skills: ['dark_1_2'] }, // ドクグモ
  sheetGhost:       { fx: 'haunt', skills: ['dark_1_1'] }, // おばけ布
  boneHound:        { fx: 'bite', skills: ['dark_1_2'] }, // ホネイヌ
  blackGoat:        { fx: 'tackle', skills: ['dark_1_2', 'dark_2_1'] }, // くろヤギ
  eclipseOwl:       { fx: 'claw', skills: ['dark_2_1', 'dark_2_2'] }, // 月喰いフクロウ
  // 闇 2周目
  skeleton:         { fx: 'slash', skills: ['dark_1_1', 'dark_2_2'] }, // ガイコツ兵
  pumpkinHead:      { fx: 'punch', skills: ['dark_1_2', 'dark_2_2'] }, // カボチャ頭
  darkMage:         { fx: 'shot', skills: ['dark_1_1', 'dark_2_1'] }, // くろまどうし
  cursedArmor:      { fx: 'punch', skills: ['dark_1_1', 'dark_2_1'] }, // のろいの鎧
  shadowNinja:      { fx: 'sting', skills: ['dark_1_1', 'dark_2_1'] }, // かげ忍者
  marionette:       { fx: 'whip', skills: ['dark_1_1', 'dark_2_2'] }, // あやつり人形
  reaper:           { fx: 'scythe', skills: ['dark_2_1', 'dark_2_2'] }, // しにがみ
  vampireCount:     { fx: 'bite', skills: ['dark_2_1', 'dark_3_2'] }, // 吸血鬼伯爵
  // 闇 3周目
  grudgeMist:       { fx: 'haunt', skills: ['dark_2_1', 'dark_2_2'] }, // 怨念のもや
  shadowHand:       { fx: 'claw', skills: ['dark_2_1', 'dark_2_2'] }, // かげの手
  darkDrake:        { fx: 'bite', skills: ['dark_2_1', 'dark_2_2'] }, // ダークドレイク
  mimic:            { fx: 'bite', skills: ['dark_2_1', 'dark_2_2'] }, // ひとくい箱
  nightmare:        { fx: 'stomp', skills: ['dark_2_1', 'dark_2_2'] }, // ナイトメア
  hundredEyes:      { fx: 'gaze', skills: ['dark_2_1', 'dark_2_2'] }, // 百目
  dullahan:         { fx: 'slash', skills: ['dark_2_1', 'dark_3_2'] }, // デュラハン
  abyssDragon:      { fx: 'breath', skills: ['dark_3_1', 'dark_2_2'] }, // 常闇の冥竜
}

// 攻撃の動きの名前（一覧や説明に出す時用）
export const SPECIES_FX_NAMES = {
  bite: 'かみつき', claw: 'ひっかき', peck: 'ついばみ', tail: 'しっぽ打ち', tackle: 'たいあたり', sting: '針', spit: '吐きかけ',
  punch: 'なぐる', smash: '叩きつけ', slash: '斬る', thrust: '突き', beam: '光線', breath: 'ブレス', stomp: '踏みつけ',
  gust: 'はばたき', whip: 'むち', spin: '回転', gaze: 'にらみ', shot: '弾', haunt: 'まとわりつく', scythe: '大鎌', sonic: '音波', zap: '放電',
}

// 種族の攻撃の動き（決めていない種族・種族がいない敵は null → 属性の演出になる）
export function getSpeciesFx(speciesId) {
  return SPECIES_TRAITS[speciesId]?.fx || null
}

// 種族のスキル（決めていない種族は空 → 通常攻撃だけ）
export function getSpeciesSkills(speciesId) {
  return SPECIES_TRAITS[speciesId]?.skills || []
}

// その状態異常を持つ属性（火傷→火 など）
const AILMENT_ELEMENT = Object.fromEntries(STATUS_EFFECT_IDS.map((id) => [id, STATUS_EFFECTS[id].element]))

// 種族の状態異常耐性（0＝耐性なし〜1＝効かない）。純関数
// 決まり（数値は dungeonConfig.js の ailmentResists）：
//   1. 自分の属性の状態異常に強い（火の敵は火傷に強い）。格が上がるほど強く、ボスには効かない
//   2. 光は自分の状態異常が無いので、代わりに全部の状態異常に少し強い
//   3. 系統ごとの耐性（ゴーレムと機械は混乱に強い など）
//   4. ボスは凍結に強い
//   ただし、弱点の属性の状態異常（火の敵に対する凍結 など）には 2〜4 の耐性を付けない（弱点を突く武器の持ち味を消さないため）
//   種族の表に resists があれば、その項目だけ上書きする
export function getSpeciesAilmentResists(species) {
  if (!species) return {}
  const cfg = DUNGEON_CONFIG.ailmentResists
  const tier = cfg.ownElement[species.tier] != null ? species.tier : 'grunt'
  const out = {}
  const raise = (ailment, value) => { if (value > (out[ailment] || 0)) out[ailment] = Math.min(1, value) }
  for (const ailment of STATUS_EFFECT_IDS) {
    const el = AILMENT_ELEMENT[ailment]
    if (el === species.element) { raise(ailment, cfg.ownElement[tier]); continue }
    // 弱点の属性の状態異常には、上乗せの耐性を付けない
    if (getElementMultiplier(el, species.element) >= WEAKNESS_MULT) continue
    if (species.element === 'light') raise(ailment, cfg.lightAll[tier])
    raise(ailment, cfg.family[species.family]?.[ailment] || 0)
    if (species.tier === 'boss') raise(ailment, cfg.boss[ailment] || 0)
  }
  return { ...out, ...(SPECIES_TRAITS[species.id]?.resists || {}) }
}
