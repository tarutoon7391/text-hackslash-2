// セーブの中身から、ランキングにのせる記録（最高到達階・最大レベル・アイコン・プロフィール）を取り出す
// - サーバー（保存を受け取った時）と画面（ゲストの自分の記録）の両方で使う。React なしの純関数だけ
// - セーブはブラウザから送られてくるので、値はここで必ず整える（おかしな値・あり得ない組み合わせは丸める）
//   それでも、つじつまの合う数字に書きかえられたセーブは見分けられない
import { ELEMENT_COLORS } from '../data/colorPalette.js'
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { ENEMY_SPRITES } from '../data/enemySprites.js'
import { JOB_IDS } from '../data/jobs.js'
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { MAX_RANKED_FLOOR } from '../data/rankingConfig.js'
import { profileFromSave } from './profileData.js'

const isFloor = (f) => Number.isInteger(f) && f >= 1 && f <= MAX_RANKED_FLOOR

// 一番深いチェックポイント（1階・6階・11階…。それ以外の数字は数えない）
function topCheckpoint(checkpoints) {
  const list = Array.isArray(checkpoints) ? checkpoints : []
  return list.reduce((top, f) => (isFloor(f) && (f - 1) % DUNGEON_CONFIG.blockSize === 0 && f > top ? f : top), 1)
}

// 最高到達階。階の記録（deepestFloor）が無かった頃のセーブは、一番深いチェックポイントで代わりにする
// ボスを倒すと次のチェックポイントが必ず解放されるので、到達階は「一番深いチェックポイント〜そのブロックのボスの階」に必ず入る
export function deepestFloorOf({ deepestFloor, checkpoints } = {}) {
  const top = topCheckpoint(checkpoints)
  if (!isFloor(deepestFloor)) return top
  return Math.min(Math.max(deepestFloor, top), top + DUNGEON_CONFIG.blockSize - 1)
}

// 最大レベル：5つの職業のうち一番高いレベルと、その職業（同じレベルなら経験値が多いほう）
export function topJobOf(jobLevels) {
  let best = { level: 1, jobId: null, exp: 0 }
  for (const id of JOB_IDS) {
    const s = jobLevels?.[id]
    if (!s || !Number.isFinite(s.level)) continue
    const level = Math.min(PROGRESSION_CONFIG.level.max, Math.max(1, Math.floor(s.level)))
    const exp = Number.isFinite(s.exp) ? s.exp : 0
    if (level > best.level || (level === best.level && exp > best.exp)) best = { level, jobId: id, exp }
  }
  return { level: best.level, jobId: best.jobId }
}

// アイコン（選んだモンスター）。ゲームにある絵・属性・色違いだけを通す
// ほかの人の画面にも描かれるものなので、でたらめな値で画面が壊れないよう、保存を受け取る時と描く時の両方で通す
const known = (table, key) => (typeof key === 'string' && Object.hasOwn(table, key) ? key : null)
export function rankingIcon(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    sprite: known(ENEMY_SPRITES, raw.sprite), element: known(ELEMENT_COLORS, raw.element),
    variant: known(DUNGEON_CONFIG.variants, raw.variant), isBoss: raw.isBoss === true,
  }
}

// セーブ（{ キー名: 値 }）→ ランキングの記録
export function recordFromSave(data) {
  const d = data && typeof data === 'object' ? data : {}
  const { level, jobId } = topJobOf(d.jobLevels)
  return { floor: deepestFloorOf(d), level, jobId, icon: rankingIcon(d.profileIcon), profile: profileFromSave(d) }
}
