// 敵データ生成システム
// 階層とゾーン属性から、その階の敵（雑魚／エリート／ボス）を生成する
// 生成する敵定義は enemies.js のENEMIES と同じ形（battleEngineのcreateBattleにそのまま渡せる）
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { ELEMENTS } from '../data/elements.js'
import { floorToZoneElement, isBossFloor } from './dungeonState.js'
import { getSpawnTableForFloor, SPECIES_TIERS } from '../data/enemySpecies.js'

let enemySeq = 1

// その階に出る種族を抽選で決める（種族がいない階は null）
// 1. エリートが出る階（ブロックの3・4階目）なら、spawn.eliteChance の確率でエリート
// 2. そうでなければ、その枠の候補（2種）から同じ確率で1種
// ボスの階は候補が1種なので、乱数を使わずそのボスが出る
export function rollSpeciesForFloor(floor, rng = Math.random) {
  const table = getSpawnTableForFloor(floor, DUNGEON_CONFIG.blockSize)
  if (!table) return null
  if (table.elite && rng() < DUNGEON_CONFIG.spawn.eliteChance) return table.elite
  const { candidates } = table
  if (candidates.length === 1) return candidates[0]
  return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))]
}

// 敵の格（'grunt' | 'elite' | 'boss'）。ドロップ・経験値・仲間になる確率はこの格で決まる
// 古い形の敵データ（tier が無い）は isBoss から決める
export function enemyTier(enemyDef) {
  if (enemyDef?.tier && SPECIES_TIERS[enemyDef.tier]) return enemyDef.tier
  return enemyDef?.isBoss ? 'boss' : 'grunt'
}

export function generateEnemy({ floor, rng = Math.random }) {
  const zone = floorToZoneElement(floor)
  const boss = isBossFloor(floor)
  const elemDef = ELEMENTS[zone]
  const species = rollSpeciesForFloor(floor, rng)
  // 格：ボスの階はボス。それ以外は、抽選でエリートが出た時だけエリート
  const tier = boss ? 'boss' : species?.tier === 'elite' ? 'elite' : 'grunt'
  const cfg = DUNGEON_CONFIG.enemy[tier]

  // TODO: 階層倍率は仮式「ベース×(1 + 階層×0.05)」。正確な対応表は実装後調整
  const mult = 1 + floor * cfg.growthPerFloor
  const stats = {}
  for (const [key, base] of Object.entries(cfg.base)) {
    stats[key] = Math.round(base * mult)
  }

  // 敵の属性はゾーンのテーマ属性に合わせる（弱点属性が分かりやすいように）
  return {
    id: `dungeon_enemy_${enemySeq++}`,
    // 種族が決まっている階（1〜90階）はその名前と見た目。未定義の階は汎用の敵
    name: species ? species.name : boss ? `${elemDef.name}の守護者` : `${elemDef.name}の魔獣`,
    speciesId: species ? species.id : null,
    sprite: species ? species.id : null,
    icon: DUNGEON_CONFIG.enemyIcons[boss ? 'boss' : 'grunt'][zone],
    element: zone,
    stats,
    ailmentResists: {},
    // TODO: 今後の拡張ポイント。現状ダンジョンの敵はスキルを持たず通常攻撃のみ
    // （skillsを空にするとbattleEngineの敵AIが常に通常攻撃を選ぶ）。
    // 将来はゾーン属性の属性スキルや弱体効果スキルを持たせてGDDのシナジーを出す
    skills: [],
    description: `${floor}階の${SPECIES_TIERS[tier]}`,
    tier,
    isBoss: boss,
    floor,
  }
}
