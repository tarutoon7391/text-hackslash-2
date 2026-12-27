// 敵データ生成システム
// 階層とゾーン属性から、その階の敵（雑魚／エリート／ボス）を生成する
// 強さは「階」×「格（雑魚／エリート／ボス）」×「種族の型（硬い・素早い など）」×「色違い（上位種だけ少し強い）」で決まる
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

// 種族のステータスの型（'balance' | 'tank' | 'swift' | 'power' | 'bulky'）
// 型が書いていない種族・知らない型・種族がいない敵（汎用の敵）は balance（＝差なし）
export function statTypeOf(species) {
  const id = species?.statType
  return id && DUNGEON_CONFIG.statTypes[id] ? id : 'balance'
}

// 色違いの抽選（'rare' | 'elder' | null）。なるのは種族がいる階の雑魚だけ（エリート・ボス・汎用の敵は乱数も使わない）
// 乱数は1回だけ引く。dungeonConfig.js の variants に書いた順に確率を積んで判定する
// fromFloor より前の階では、当たっても普通の個体になる
export function rollVariant({ floor, tier, species }, rng = Math.random) {
  if (!species || tier !== 'grunt') return null
  const r = rng()
  let acc = 0
  for (const [id, v] of Object.entries(DUNGEON_CONFIG.variants)) {
    acc += v.chance
    if (r < acc) return floor >= (v.fromFloor || 1) ? id : null
  }
  return null
}

// 敵データ・仲間データの色違い（'rare' | 'elder' | null）。知らない値・古いデータ（項目が無い）は null＝普通の個体
export function variantOf(def) {
  const id = def?.variant
  return typeof id === 'string' && Object.hasOwn(DUNGEON_CONFIG.variants, id) ? id : null
}

// その階・その格・その型の敵のステータス（純関数。シミュレーションやテストからも使う）
// ベース×階層倍率×型の倍率×色違いの倍率。倍率が無い項目は1倍
export function calcEnemyStats({ floor, tier = 'grunt', statType = 'balance', variant = null }) {
  const cfg = DUNGEON_CONFIG.enemy[tier]
  const typeMult = DUNGEON_CONFIG.statTypes[statType]?.mult || {}
  const variantMult = DUNGEON_CONFIG.variants[variant]?.mult || {}
  // TODO: 階層倍率は仮式「ベース×(1 + 階層×growthPerFloor)」。正確な対応表は実装後調整
  const mult = 1 + floor * cfg.growthPerFloor
  const stats = {}
  for (const [key, base] of Object.entries(cfg.base)) {
    stats[key] = Math.round(base * mult * (typeMult[key] ?? 1) * (variantMult[key] ?? 1))
  }
  return stats
}

export function generateEnemy({ floor, rng = Math.random }) {
  const zone = floorToZoneElement(floor)
  const boss = isBossFloor(floor)
  const elemDef = ELEMENTS[zone]
  const species = rollSpeciesForFloor(floor, rng)
  // 格：ボスの階はボス。それ以外は、抽選でエリートが出た時だけエリート
  const tier = boss ? 'boss' : species?.tier === 'elite' ? 'elite' : 'grunt'
  // 型：種族ごとの強さの出方（硬い・素早い など）。種族がいない階は balance
  const statType = statTypeOf(species)
  // 色違い：雑魚がたまに上位種（暗い体色・少し強い）やレア個体（金色・見返りが大きい）になる
  const variant = rollVariant({ floor, tier, species }, rng)
  const stats = calcEnemyStats({ floor, tier, statType, variant })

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
    statType,
    variant,
    isBoss: boss,
    floor,
  }
}
