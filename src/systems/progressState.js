// 成長の状態管理：職業レベル・経験値／重ねて持つ素材（強化の欠片・スキルの書）の所持数
// 欠片と書は、画面ではボックスの中のアイテムとして並ぶ（src/systems/materials.js）。セーブの形は今までと同じ（種類ごとの個数）
// 純関数（必要経験値・経験値加算）はスモークテスト・シミュレーションからも使うためフックと分離
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { JOB_IDS } from '../data/jobs.js'
import { usePersistentState } from './saveStorage.js'

// ===== 職業レベル（純関数） =====

// そのレベルから次のレベルまでに必要な経験値
export function expToNextLevel(level) {
  const { expBase, expPow } = PROGRESSION_CONFIG.level
  return Math.round(expBase * Math.pow(level, expPow))
}

// 経験値を加算した結果を返す（{level, exp}。上限レベルでは経験値は貯まらない）
export function applyJobExp({ level, exp }, amount) {
  const max = PROGRESSION_CONFIG.level.max
  let lv = level
  let rest = exp + amount
  while (lv < max && rest >= expToNextLevel(lv)) {
    rest -= expToNextLevel(lv)
    lv++
  }
  if (lv >= max) rest = 0
  return { level: lv, exp: rest }
}

// 次のレベルまでの進み具合。percent（ゲージ用）は 0〜99 の整数（切り捨て。上がる前に 100% と出さない）、上限レベルは 100
// remaining（数字用）は、次のレベルまでにあと必要な経験値。上がるまでは必ず1以上、上限レベルは 0
export function expProgress({ level, exp }) {
  if (level >= PROGRESSION_CONFIG.level.max) return { percent: 100, remaining: 0, isMax: true }
  const need = expToNextLevel(level)
  return {
    percent: Math.min(99, Math.max(0, Math.floor((exp / need) * 100))),
    remaining: Math.max(1, need - exp),
    isMax: false,
  }
}

// 敵を倒した時の経験値（階層が深いほど多い）
// grade：敵の格（'grunt' | 'elite' | 'boss'）。省略した時は boss（true/false）で雑魚かボスかを決める
export function enemyExpFor({ floor, boss = false, grade = null, variant = null }) {
  const { perFloor, variantMult = {}, ...baseByGrade } = PROGRESSION_CONFIG.enemyExp
  const base = baseByGrade[grade] ?? (boss ? baseByGrade.boss : baseByGrade.grunt)
  // 色違いの雑魚（上位種・レア個体）は倍率を掛ける
  return Math.round(base * (1 + floor * perFloor) * (variantMult[variant] ?? 1))
}

// ===== 欠片（純関数） =====

// 階層→欠片のランク（5階ブロックごとに1上がる。1〜5階=1、6〜10階=2…）
export function shardTierForFloor(floor) {
  return Math.ceil(floor / DUNGEON_CONFIG.blockSize)
}

// ===== state =====

const defaultJobLevels = () => Object.fromEntries(JOB_IDS.map((id) => [id, { level: 1, exp: 0 }]))

// 旧セーブ互換：職業が増えていたらLv1で補う／壊れた値は既定値に戻す
function migrateJobLevels(saved) {
  const out = defaultJobLevels()
  for (const id of JOB_IDS) {
    const s = saved?.[id]
    if (s && Number.isFinite(s.level) && Number.isFinite(s.exp)) {
      out[id] = { level: Math.max(1, Math.floor(s.level)), exp: Math.max(0, Math.floor(s.exp)) }
    }
  }
  return out
}

// 重ねて持つ素材（欠片・書）のセーブを読む：{種類: 個数}。壊れた値・0以下は捨てる。形は昔のセーブと同じ
export function migrateShards(saved) {
  const out = {}
  for (const [tier, count] of Object.entries(saved || {})) {
    if (Number.isFinite(count) && count > 0) out[tier] = Math.floor(count)
  }
  return out
}

export function useProgressState() {
  const [jobLevels, setJobLevels] = usePersistentState('jobLevels', defaultJobLevels(), migrateJobLevels)
  const [shards, setShards] = usePersistentState('shards', {}, migrateShards) // {ランク: 個数}
  const [books, setBooks] = usePersistentState('skillBooks', {}, migrateShards) // {スキルID: 冊数}（形が欠片と同じなので補正も共用）

  // 経験値を加算する。戻り値は {before, after}（レベルアップ表示用）
  const gainExp = (jobId, amount) => {
    const before = jobLevels[jobId] || { level: 1, exp: 0 }
    const after = applyJobExp(before, amount)
    setJobLevels((prev) => ({ ...prev, [jobId]: applyJobExp(prev[jobId] || { level: 1, exp: 0 }, amount) }))
    return { before, after }
  }

  const addShards = (tier, count) =>
    setShards((prev) => ({ ...prev, [tier]: (prev[tier] || 0) + count }))

  // 欠片を消費する（used = {ランク: 個数}）
  const spendShards = (used) =>
    setShards((prev) => {
      const next = { ...prev }
      for (const [tier, count] of Object.entries(used)) {
        next[tier] = Math.max(0, (next[tier] || 0) - count)
        if (next[tier] === 0) delete next[tier]
      }
      return next
    })

  // スキルの書：{スキルID: 冊数}
  const addBook = (skillId) => setBooks((prev) => ({ ...prev, [skillId]: (prev[skillId] || 0) + 1 }))
  // スキルの書を消費する（used = {スキルID: 冊数}）
  const spendBooks = (used) =>
    setBooks((prev) => {
      const next = { ...prev }
      for (const [skillId, count] of Object.entries(used)) {
        next[skillId] = Math.max(0, (next[skillId] || 0) - count)
        if (next[skillId] === 0) delete next[skillId]
      }
      return next
    })

  return { jobLevels, shards, books, gainExp, addShards, spendShards, addBook, spendBooks }
}
