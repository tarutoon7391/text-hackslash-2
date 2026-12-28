// 進化した絵（第2形態18×18・第3形態20×20）の検査。ルールは元の絵と同じ（docs/enemy-art/RULES.md）で、大きさだけ違う
import { ENEMY_SPRITES, SPRITE_KEYS, getSpriteAccent } from '../../../src/data/enemySprites.js'
import { EVOLVED_SPRITES, FORM_GRID, MAX_FORM, getEvolvedAccent } from '../../../src/data/evolvedSprites.js'
import { ALL_SPECIES, SPECIES_BY_ID } from '../../../src/data/enemySpecies.js'
import { ROSTER_BY_ID } from '../roster.js'
import { EVOLVED_EXCEPTIONS } from '../evolvedExceptions.js'
import { analyzeSprite, silhouetteSimilarity } from './analyze.js'
import { RULE_LIMITS } from './rules.js'

export const EVOLVED_FORMS = Array.from({ length: MAX_FORM - 1 }, (_, i) => i + 2)

// 1枚を検査する。戻り値：[{ key, level: 'error'|'warn', message }]
export function checkEvolvedSprite({ id, form, rows, stance = 'ground', accent = null, exception = {} }) {
  const key = `${id}#${form}`
  const out = []
  const add = (level, message) => out.push({ key, level, message })
  const n = FORM_GRID[form]
  if (!Array.isArray(rows) || rows.length !== n || rows.some((r) => typeof r !== 'string' || r.length !== n)) {
    add('error', `第${form}形態は${n}×${n}で描く`)
    return out
  }
  const a = analyzeSprite(rows)
  const badChars = Object.keys(a.chars).filter((ch) => !(ch in SPRITE_KEYS))
  if (badChars.length) add('error', `使えない文字がある：${badChars.join(' ')}`)
  if (a.opaque === 0) {
    add('error', '全部透明')
    return out
  }
  if (a.usesAccent && !accent) add('error', '副色の文字（M/D/L）を使っているが、副色が決まっていない')
  const gaps = a.outlineGaps.filter((g) => !(exception.outline || '').includes(g.ch))
  if (gaps.length) add('error', `外周に輪郭がないマスが${gaps.length}個`)
  if (a.detached.length > (exception.detached || 0)) add('error', `本体から離れたマスが${a.detached.length}個`)
  if (stance === 'ground' && a.bottomRow !== n - RULE_LIMITS.bottomRowFromEnd) add('error', `地面に立つ絵は下端を${n - 1}行目に揃える（今は${a.bottomRow + 1}行目）`)
  if (a.singles.length / a.opaque > RULE_LIMITS.singlesMax && !exception.singles) add('warn', `1マスだけの点が多い（${a.singles.length}個）`)
  if (a.fillRatio < RULE_LIMITS.fillMin || a.fillRatio > RULE_LIMITS.fillMax) add('warn', `塗りの面積が${Math.round(a.fillRatio * 100)}%`)
  return out
}

// 全部の進化した絵を検査する
export function checkAllEvolved() {
  const findings = []
  const list = []
  for (const sp of ALL_SPECIES) {
    if (sp.tier === 'boss') continue
    if (!EVOLVED_SPRITES[sp.id]) findings.push({ key: sp.id, level: 'error', message: '進化した絵が無い' })
  }
  for (const [id, entry] of Object.entries(EVOLVED_SPRITES)) {
    const sp = SPECIES_BY_ID[id]
    if (!sp || sp.tier === 'boss') findings.push({ key: id, level: 'error', message: '仲間にならない種族・知らない種族の絵がある' })
    for (const form of EVOLVED_FORMS) {
      const rows = entry[form]
      findings.push(...checkEvolvedSprite({
        id, form, rows,
        stance: ROSTER_BY_ID[id]?.stance,
        accent: getSpriteAccent(id) || getEvolvedAccent(id),
        exception: EVOLVED_EXCEPTIONS[id],
      }))
      if (Array.isArray(rows)) list.push({ key: `${id}#${form}`, rows })
    }
  }
  for (const id of Object.keys(EVOLVED_EXCEPTIONS)) {
    if (!EVOLVED_SPRITES[id]) findings.push({ key: id, level: 'error', message: '例外に、絵の無い種族が書いてある' })
  }
  // 似すぎ：同じ大きさの絵どうし（形態ごと）
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (list[i].rows.length !== list[j].rows.length) continue
      const score = silhouetteSimilarity(list[i].rows, list[j].rows)
      if (score === null || score < RULE_LIMITS.similarWarn) continue
      findings.push({ key: `${list[i].key}/${list[j].key}`, level: score >= RULE_LIMITS.similarError ? 'error' : 'warn', message: `シルエットが似ている（重なり${Math.round(score * 100)}%）` })
    }
  }
  return { findings, count: list.length, species: Object.keys(EVOLVED_SPRITES).length, base: Object.keys(ENEMY_SPRITES).length }
}
