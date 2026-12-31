// 合成システム（純関数。React非依存＝スモークテスト対象）
// ベース装備に「欠片」「他の装備（親）」「スキルの書」を合成して強くする。
// 親にした装備のスキル／エンチャントは、ベースの枠に入る範囲で好きなだけ選んで引き継げる。
// ただしスキルは武器種ごとの管理：他の武器種用のスキルは引き継げない（属性スキルは武器種を問わない）。
// スキルの書（武器だけ）：書のスキルを「残すスキル」に入れると覚える。
//   同じスキルをもう持っている時と2冊目からは、1冊ごとにそのスキルの+値が上がるチャンス（親の同じスキルと同じ抽選）。
// 親にした装備・使った欠片・使った書は消える。
//
// +値の仕組み：
//   - 合成で「合成経験値」が貯まり、一定量ごとに+1される。+値が高いほど次の+1が重くなる
//   - +値は装備に残り続ける。ただし実際に効果が出るのは「今の職業レベル」まで（playerStats.js側で判定）
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { RARITIES } from '../data/rarities.js'
import { ENCHANT_RULES } from '../data/itemTemplates.js'
import { ALL_SKILLS_BY_ID } from '../data/skills_elemental.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { equipName } from '../data/equipIcons.js'

// ===== +値と合成経験値 =====

// +n → +(n+1) に必要な合成経験値
export function expToNextPlus(plus) {
  const { expBase, expPow } = PROGRESSION_CONFIG.plus
  return Math.round(expBase * Math.pow(plus + 1, expPow))
}

// その装備がこれまでに取り込んだ合成経験値の合計
export function totalInvestedExp(item) {
  let total = item.plusExp || 0
  for (let n = 0; n < (item.plus || 0); n++) total += expToNextPlus(n)
  return total
}

// 合成経験値を加えた結果の {plus, plusExp} を返す
export function addPlusExp(item, exp) {
  const max = PROGRESSION_CONFIG.plus.max
  let plus = item.plus || 0
  let rest = (item.plusExp || 0) + exp
  while (plus < max && rest >= expToNextPlus(plus)) {
    rest -= expToNextPlus(plus)
    plus++
  }
  if (plus >= max) rest = 0
  return { plus, plusExp: rest }
}

// ===== 素材の価値 =====

// 欠片1個あたりの合成経験値（ランクが高い＝深い階の欠片ほど多い）
export function shardExp(tier) {
  return PROGRESSION_CONFIG.material.shardExpBase * Number(tier)
}

// 装備を素材（親）にした時の合成経験値
// ＝レア度の基礎値 ×(1 + 産出階×補正) ＋ その装備が貯めていた合成経験値の一部
export function equipMaterialExp(item) {
  const { equipExpByRarity, floorBonus, investedRefundRate } = PROGRESSION_CONFIG.material
  const base = (equipExpByRarity[item.rarity] || 0) * (1 + (item.floor || 0) * floorBonus)
  return Math.round(base + totalInvestedExp(item) * investedRefundRate)
}

// ===== 枠数 =====

export function skillSlotCount(item) {
  if (item.slot !== 'weapon') return 0
  // 枠数はレア度依存（合成でも増えない）。既に枠数より多く持っている場合は実数を尊重する
  return Math.max(RARITIES[item.rarity]?.skillSlots ?? 0, (item.skills || []).length)
}

export function enchantSlotCount(item) {
  return Math.max(ENCHANT_RULES.slotsByRarity[item.rarity] ?? 0, (item.enchants || []).length)
}

// ===== スキルの武器種制限 =====
// スキルは武器種ごとに管理する：無属性スキル（剣用・弓用…）は同じ武器種の武器にしか引き継げない。
// 属性スキル（火・水…）は武器種を持たないので、どの武器種にも引き継げる。
// 引き継げない時は理由の文字列、引き継げる時はnullを返す
export function skillInheritBlockReason(base, skillId) {
  const skill = ALL_SKILLS_BY_ID[skillId]
  if (!skill || !skill.weaponType || skill.weaponType === base.weaponType) return null
  return `${WEAPON_TYPES[skill.weaponType]?.name || '別の武器種'}用のスキルは${WEAPON_TYPES[base.weaponType]?.name || 'この武器'}に引き継げない`
}

// ===== 引き継ぎ候補 =====
// ベースと親が持っているスキル／エンチャントを1つの候補リストにまとめる
// key＝「どの装備の何番目か」。fromBase＝ベースが元から持っているもの

// books：素材にするスキルの書 {スキルID: 冊数}。書は1種類につき候補1つ（count＝冊数）で、武器がベースの時だけ入る
export function buildSkillPool(base, parents, books = {}) {
  const pool = []
  for (const src of [base, ...parents]) {
    ;(src.skills || []).forEach((ref, i) => {
      const fromBase = src.id === base.id
      pool.push({
        key: `${src.id}:s${i}`, fromBase, sourceName: equipName(src), skillId: ref.skillId, plus: ref.plus || 0,
        // 親のスキルが武器種違いで引き継げない場合の理由（ベースが元から持っているものは対象外）
        blocked: fromBase ? null : skillInheritBlockReason(base, ref.skillId),
      })
    })
  }
  if (base.slot === 'weapon') {
    for (const [skillId, count] of Object.entries(books || {})) {
      if (!(count > 0) || !ALL_SKILLS_BY_ID[skillId]) continue
      pool.push({
        key: `book:${skillId}`, fromBase: false, fromBook: true, sourceName: 'スキルの書', skillId, plus: 0, count,
        blocked: skillInheritBlockReason(base, skillId),
      })
    }
  }
  return pool
}

export function buildEnchantPool(base, parents) {
  const pool = []
  for (const src of [base, ...parents]) {
    ;(src.enchants || []).forEach((en, i) => {
      pool.push({
        key: `${src.id}:e${i}`, fromBase: src.id === base.id, sourceName: equipName(src),
        enchantId: en.enchantId, name: en.name, kind: en.kind, value: en.value,
      })
    })
  }
  return pool
}

// 選んだスキルの組み合わせが有効か（エラーメッセージ or null）
export function validateSkillSelection(base, selected) {
  // 武器種が違うスキルは親から引き継げない（ベースが元から持っているものはそのまま残せる）
  for (const entry of selected) {
    if (entry.fromBase) continue
    const reason = skillInheritBlockReason(base, entry.skillId)
    if (reason) return reason
  }
  if (selected.length > skillSlotCount(base)) return `スキルは${skillSlotCount(base)}枠まで`
  const ids = selected.map((s) => s.skillId)
  if (new Set(ids).size !== ids.length) return '同じスキルは1つの武器に1個まで'
  return null
}

// 選んだエンチャントの組み合わせが有効か（エラーメッセージ or null）
// GDD 10.3：上限100%系（渋カーブ組）は1装備に同種1個まで。青天井組は同種を複数積める
export function validateEnchantSelection(base, selected) {
  if (selected.length > enchantSlotCount(base)) return `エンチャントは${enchantSlotCount(base)}枠まで`
  const capped = selected.filter((e) => e.kind === 'capped').map((e) => e.enchantId)
  if (new Set(capped).size !== capped.length) return '上限100%系の同じエンチャントは1個まで'
  return null
}

// ===== スキルの+値（合成のおまけ） =====
// 残すスキルと同じスキルを、素材として消える側（親装備。親の方を残すならベース）も持っていると、
// 1個につき1回抽選して、当たればそのスキルの+値が1上がる。
// +値が高いほど当たりにくい（確率 = baseChance × decay^今の+値）

// 今の+値から+1に上がる確率（0〜1）。上限に達していたら0
export function skillPlusChance(plus) {
  const { baseChance, decay, max } = PROGRESSION_CONFIG.skillPlus
  if (plus >= max) return 0
  return baseChance * Math.pow(decay, plus)
}

// 残すスキルごとの「同じスキルが素材側に何個あるか」を数える（合成画面の表示と実行の両方で使う）
// スキルの書は冊数ぶん数える（書のスキルを残す時は、覚えるのに使う1冊を引いた残り）
// 戻り値：{ [残すスキルのkey]: 個数 }
export function countSkillDuplicates(skillPool, selected) {
  const out = {}
  for (const s of selected) {
    out[s.key] = skillPool.reduce((sum, e) => {
      if (e.skillId !== s.skillId) return sum
      const n = e.count || 1
      return sum + (e.key === s.key ? n - 1 : n)
    }, 0)
  }
  return out
}

// ===== スキルの書を素材にする時の確認 =====
// 使っても何も起きない書（消えるだけ）は止める。エラーメッセージ or null
//   booksUsed：{スキルID: 冊数}／selected：合成後に残すスキル（候補リストの要素）
export function validateBookUse(base, booksUsed, selected) {
  const used = Object.entries(booksUsed || {}).filter(([, n]) => n > 0)
  if (used.length === 0) return null
  if (base.slot !== 'weapon') return 'スキルの書は武器にしか使えない'
  for (const [skillId] of used) {
    const skill = ALL_SKILLS_BY_ID[skillId]
    if (!skill) return '中身の分からない書は使えない'
    const kept = selected.find((s) => s.skillId === skillId)
    if (!kept) return `「${skill.name}」の書を使うなら、残すスキルに「${skill.name}」を入れる`
    // 書で覚えるのではなく、元から持っているスキルを育てる時：もう上限なら書は消えるだけになる
    if (!kept.fromBook && skillPlusChance(kept.plus || 0) <= 0) return `「${skill.name}」はもう上限まで育っている`
  }
  return null
}

// ===== 合成の実行 =====
// base：ベース装備／parents：親にする装備（消える）／shardsUsed：{ランク: 個数}／booksUsed：{スキルID: 冊数}
// keepSkillKeys／keepEnchantKeys：合成後に残すものの候補key（省略時はベースの現状維持）
// rng：スキルの+値の抽選に使う乱数（テスト用に差し替え可）
// 戻り値：{ error } または { item（合成後のベース）, gainedExp, removedIds（消える親のID）,
//           skillUps（+値が上がったスキル [{skillId, from, to}]）, skillRolls（抽選した回数）,
//           learned（書で新しく覚えたスキルのID） }
export function fuse({ base, parents = [], shardsUsed = {}, booksUsed = {}, keepSkillKeys = null, keepEnchantKeys = null, rng = Math.random }) {
  if (parents.some((p) => p.id === base.id)) return { error: 'ベース自身は素材にできない' }
  if (parents.some((p) => p.slot !== base.slot)) return { error: '同じ部位の装備しか親にできない' }
  if (new Set(parents.map((p) => p.id)).size !== parents.length) return { error: '同じ装備を2回選んでいる' }

  let gainedExp = 0
  for (const [tier, count] of Object.entries(shardsUsed)) gainedExp += shardExp(tier) * count
  for (const p of parents) gainedExp += equipMaterialExp(p)
  const bookCount = Object.values(booksUsed || {}).reduce((sum, n) => sum + (n > 0 ? n : 0), 0)
  if (gainedExp <= 0 && parents.length === 0 && bookCount === 0) return { error: '素材を選んでいない' }

  const skillPool = buildSkillPool(base, parents, booksUsed)
  const enchantPool = buildEnchantPool(base, parents)
  const pick = (pool, keys) =>
    keys == null ? pool.filter((e) => e.fromBase) : keys.map((k) => pool.find((e) => e.key === k)).filter(Boolean)
  const skills = pick(skillPool, keepSkillKeys)
  const enchants = pick(enchantPool, keepEnchantKeys)

  const error = validateSkillSelection(base, skills) || validateEnchantSelection(base, enchants) || validateBookUse(base, booksUsed, skills)
  if (error) return { error }

  // スキルの+値の抽選：同じスキルが素材側に1個あるごとに1回。当たるたびに次は当たりにくくなる
  const dupCounts = countSkillDuplicates(skillPool, skills)
  const skillUps = []
  let skillRolls = 0
  const finalSkills = skills.map((s) => {
    let plus = s.plus || 0
    for (let i = 0; i < dupCounts[s.key]; i++) {
      const chance = skillPlusChance(plus)
      if (chance <= 0) break
      skillRolls++
      if (rng() < chance) plus++
    }
    if (plus > (s.plus || 0)) skillUps.push({ skillId: s.skillId, from: s.plus || 0, to: plus })
    return { skillId: s.skillId, plus }
  })

  const item = {
    ...base,
    ...addPlusExp(base, gainedExp),
    skills: base.slot === 'weapon' ? finalSkills : (base.skills || []),
    enchants: enchants.map((e) => ({ enchantId: e.enchantId, name: e.name, kind: e.kind, value: e.value })),
  }
  const learned = skills.filter((s) => s.fromBook).map((s) => s.skillId)
  return { item, gainedExp, removedIds: parents.map((p) => p.id), skillUps, skillRolls, learned }
}
