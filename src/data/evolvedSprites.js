// 仲間モンスターの進化した見た目（第2形態・第3形態）
// 絵は属性ごとのファイル（src/data/species/evolved/）。キーは種族の id（＝元の絵のキー）なので、仲間の保存データのキーはそのまま使える
// ボスは仲間にならないので、進化した絵は無い（雑魚108種＋エリート18種＝126種）
// 進化の条件・ステータス・技はまだ無い。ここにあるのは絵だけ
import { EVOLVED as FIRE } from './species/evolved/fire.js'
import { EVOLVED as WATER } from './species/evolved/water.js'
import { EVOLVED as THUNDER } from './species/evolved/thunder.js'
import { EVOLVED as EARTH } from './species/evolved/earth.js'
import { EVOLVED as LIGHT } from './species/evolved/light.js'
import { EVOLVED as DARK } from './species/evolved/dark.js'

export const EVOLVED_SPRITES = { ...FIRE, ...WATER, ...THUNDER, ...EARTH, ...LIGHT, ...DARK }

// 形態ごとの1辺のマス数（第1形態＝元の絵）
export const FORM_GRID = { 1: 16, 2: 18, 3: 20 }
export const MAX_FORM = 3

// 進化した絵を返す。第1形態・絵が無い種族（ボス・汎用の敵）・知らない形態は null → 元の絵を使う
export function getEvolvedSprite(spriteKey, form) {
  const entry = Object.hasOwn(EVOLVED_SPRITES, spriteKey ?? '') ? EVOLVED_SPRITES[spriteKey] : null
  const rows = entry?.[form]
  return Array.isArray(rows) ? rows : null
}

// 進化した絵だけで使う副色（元の種族に副色が無い種族用）。無ければ null
export function getEvolvedAccent(spriteKey) {
  return Object.hasOwn(EVOLVED_SPRITES, spriteKey ?? '') ? EVOLVED_SPRITES[spriteKey].accent || null : null
}
