// 仲間モンスターの管理
// - 倒したあと起き上がって仲間になったモンスターを最大10体まで持てる
// - そのうち1体を「連れていく仲間」に選ぶと、戦闘でプレイヤーと一緒に戦う（自動で通常攻撃）
// - 連れていった仲間は経験値をもらってレベルが上がる
// 端末内（localStorage）に自動保存する
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { usePersistentState } from './saveStorage.js'
import { applyJobExp } from './progressState.js'
import { enemyTier, variantOf } from './enemyGenerator.js'
import { SPECIES_BY_ID } from '../data/enemySpecies.js'

export const MONSTER_BOX_MAX = PROGRESSION_CONFIG.monster.maxBox

// 倒した敵が起き上がって仲間になりたそうにするかの判定（戦闘に勝った時に1回だけ呼ぶ）
// 確率は敵の格で決まる（雑魚／エリート／ボス）。ボスは仲間にならない。rng は 0〜1 の乱数関数
// 色違いの雑魚は、join.variantChance に書いてあればその確率（レア個体は仲間になりやすい）
export function rollJoin(enemy, rng = Math.random) {
  const { gruntChance, eliteChance, bossChance, variantChance = {} } = PROGRESSION_CONFIG.join
  const byTier = { grunt: gruntChance, elite: eliteChance, boss: bossChance }[enemyTier(enemy?.enemyDef)] ?? 0
  const chance = variantChance[variantOf(enemy?.enemyDef)] ?? byTier
  return chance > 0 && rng() < chance
}

// 絵のキー名から種族IDを割り出す（種族の id は絵のキーも兼ねているので、同じ文字列）
// 種族の絵でない時（汎用の絵・絵なし・知らないキー）は null
export function speciesIdFromSprite(sprite) {
  return typeof sprite === 'string' && SPECIES_BY_ID[sprite] ? sprite : null
}

// 戦闘中の敵（battle.enemy）から、仲間として保存する情報を作る（純関数）
// 戦闘で減ったHPではなく、その敵の本来のステータス（最大HP）を記録する
export function createMonsterFromEnemy(enemy, { now = Date.now(), rand = Math.random } = {}) {
  const def = enemy.enemyDef || {}
  return {
    id: `mon_${now.toString(36)}_${Math.floor(rand() * 1e9).toString(36)}`,
    name: enemy.name,
    element: enemy.element || null,
    floor: def.floor ?? null,
    isBoss: Boolean(def.isBoss),
    // 種族ID（汎用の敵は null）。絵は今までどおり sprite のキーで覚える
    speciesId: def.speciesId ?? speciesIdFromSprite(def.sprite),
    sprite: def.sprite || null,
    // 色違い（'rare' | 'elder' | null）。色違いの敵は、その色のまま仲間になる
    variant: variantOf(def),
    // 仲間にした時点のステータス（レベル1の基礎値として使う）
    stats: {
      hp: enemy.stats.maxHp,
      atk: enemy.stats.atk,
      def: enemy.stats.def,
      spd: enemy.stats.spd,
    },
    level: 1,
    exp: 0,
    recruitedAt: now,
  }
}

// 仲間の今のステータス（基礎値×レベル成長）。戦闘に出す時と一覧表示の両方で使う（純関数）
export function calcMonsterStats(monster) {
  const growth = PROGRESSION_CONFIG.monster.growthPerLevel
  const lv = monster.level || 1
  const out = {}
  for (const key of ['hp', 'atk', 'def', 'spd']) {
    out[key] = Math.round((monster.stats[key] || 0) * (1 + (lv - 1) * (growth[key] || 0)))
  }
  out.crit = PROGRESSION_CONFIG.monster.crit
  return out
}

// 戦闘エンジンに渡す仲間データを作る（startHp：探索中の残りHP。nullなら満タン）
export function buildAllyForBattle(monster, startHp = null) {
  return {
    monsterId: monster.id,
    name: monster.name,
    element: monster.element,
    sprite: monster.sprite,
    // 種族ID（攻撃の動きを出し分ける用）。古いセーブで無い時は絵のキー名から補う
    speciesId: monster.speciesId ?? speciesIdFromSprite(monster.sprite),
    variant: variantOf(monster),
    isBoss: monster.isBoss,
    stats: calcMonsterStats(monster),
    startHp,
  }
}

// 仲間に経験値を加える（レベルの上がり方は職業レベルと同じ式）
export function applyMonsterExp(monster, amount) {
  const next = applyJobExp({ level: monster.level || 1, exp: monster.exp || 0 }, amount)
  return { ...monster, level: next.level, exp: next.exp }
}

// 旧セーブ互換：足りない項目を既定値で補い、壊れたデータは捨てる
export function migrateMonsters(saved) {
  if (!Array.isArray(saved)) return []
  return saved
    .filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string')
    .map((m) => ({
      ...m,
      element: m.element ?? null,
      floor: Number.isFinite(m.floor) ? m.floor : null,
      isBoss: Boolean(m.isBoss),
      sprite: m.sprite ?? null,
      // 種族IDが無い古いセーブは、絵のキー名から補う（絵のキーそのものは変えない）
      speciesId: typeof m.speciesId === 'string' && SPECIES_BY_ID[m.speciesId] ? m.speciesId : speciesIdFromSprite(m.sprite),
      // 色違いが無い古いセーブ・知らない値は、普通の個体（null）
      variant: variantOf(m),
      stats: { hp: 0, atk: 0, def: 0, spd: 0, ...(m.stats || {}) },
      level: Number.isFinite(m.level) && m.level >= 1 ? Math.floor(m.level) : 1,
      exp: Number.isFinite(m.exp) && m.exp >= 0 ? Math.floor(m.exp) : 0,
      recruitedAt: Number.isFinite(m.recruitedAt) ? m.recruitedAt : 0,
    }))
}

export function useMonsterState() {
  const [monsters, setMonsters] = usePersistentState('monsters', [], migrateMonsters)
  // 連れていく仲間のID（1体まで。nullなら誰も連れていかない）
  const [partyId, setPartyId] = usePersistentState('partyMonsterId', null, (v) => (typeof v === 'string' ? v : null))

  const isFull = monsters.length >= MONSTER_BOX_MAX
  // 連れていく仲間（一覧から消えていたらnull扱い）
  const partyMonster = monsters.find((m) => m.id === partyId) || null

  // 新しい仲間を先頭に追加する（満員なら追加しない。戻り値で成否を返す）
  const addMonster = (monster) => {
    if (monsters.length >= MONSTER_BOX_MAX) return false
    setMonsters((prev) => (prev.length >= MONSTER_BOX_MAX ? prev : [monster, ...prev]))
    return true
  }
  // 仲間と別れる（一覧から消す。連れていく仲間だったら外す）
  const releaseMonster = (monsterId) => {
    setMonsters((prev) => prev.filter((m) => m.id !== monsterId))
    setPartyId((prev) => (prev === monsterId ? null : prev))
  }
  // 連れていく仲間を選ぶ／外す（同じ仲間をもう一度選ぶと外れる）
  const toggleParty = (monsterId) => setPartyId((prev) => (prev === monsterId ? null : monsterId))
  // 仲間に経験値を入れる。戻り値は {before, after}（レベルアップ表示用）
  const gainExp = (monsterId, amount) => {
    const before = monsters.find((m) => m.id === monsterId)
    if (!before) return null
    const after = applyMonsterExp(before, amount)
    setMonsters((prev) => prev.map((m) => (m.id === monsterId ? applyMonsterExp(m, amount) : m)))
    return { before, after }
  }

  return { monsters, partyId, partyMonster, isFull, addMonster, releaseMonster, toggleParty, gainExp }
}
