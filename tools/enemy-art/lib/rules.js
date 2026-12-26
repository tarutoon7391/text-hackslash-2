// 絵のルールを機械で見る部分。ルールの文章は docs/enemy-art/RULES.md
import { SPRITE_KEYS } from '../../../src/data/enemySprites.js'
import { analyzeSprite, silhouetteSimilarity } from './analyze.js'

// しきい値（既存20枚を測って決めた目安。変える時は RULES.md も直す）
export const RULE_LIMITS = {
  sizeByTier: { grunt: 16, elite: 16, boss: 24 },
  // 地面に立つ絵の下端：下から2行目（最下行は空ける）
  bottomRowFromEnd: 2,
  // 塗りの面積（不透明なマス÷全マス）
  fillMin: 0.4,
  fillMax: 0.8,
  // 絵の外形：長い辺・短い辺がマスの何割以上を使うか
  longSideMin: 0.8,
  shortSideMin: 0.6,
  // 1マスだけの点が不透明マスに占める割合の上限
  singlesMax: 0.15,
  // シルエットの似すぎ（重なり具合）
  similarWarn: 0.9,
  similarError: 0.97,
}

const cellsText = (cells, limit = 6) => {
  const list = cells.slice(0, limit).map((c) => `(${c.x + 1},${c.y + 1})`).join(' ')
  return cells.length > limit ? `${list} ほか${cells.length - limit}マス` : list
}

// 絵1枚を検査する
// sprite：{ key, rows, tier, stance, accent, legacy, exception }
// 戻り値：[{ level: 'error'|'warn'|'note', rule, message }]
//   error＝直すまで止める／warn＝目で確かめる／note＝既存の絵や例外の参考表示
export function checkSprite(sprite) {
  const { key, rows, tier = 'grunt', stance = 'ground', accent = null, legacy = false } = sprite
  const ex = sprite.exception || {}
  const out = []
  const add = (level, rule, message) => out.push({ key, level, rule, message })
  // 絵のルール（形式以外）：既存の絵は参考表示、例外つきは例外として表示
  const art = (level, rule, message, excepted = false) => {
    if (legacy) add('note', rule, `${message}［既存の絵］`)
    else if (excepted) add('note', rule, `${message}［例外：${ex.reason || '理由なし'}］`)
    else add(level, rule, message)
  }

  // ---- 形式 ----
  if (!Array.isArray(rows) || rows.length === 0) {
    add('error', '大きさ', '絵のデータがない')
    return out
  }
  const size = rows.length
  const want = RULE_LIMITS.sizeByTier[tier]
  if (size !== want) {
    if (sprite.generic && size === 16) add('note', '大きさ', '汎用の絵は16×16のまま使う［既存の絵］')
    else if (legacy && tier === 'boss' && size === 16) add('note', '大きさ', 'ボスだが16×16のまま（24×24に描き直す予定）［既存の絵］')
    else add('error', '大きさ', `${tier === 'boss' ? 'ボス' : '雑魚・エリート'}は${want}×${want}で描く（今は${size}行）`)
  }
  const badRows = rows.map((r, i) => [r, i]).filter(([r]) => typeof r !== 'string' || r.length !== size)
  if (badRows.length) {
    add('error', '大きさ', `行の長さが${size}文字でない：${badRows.map(([r, i]) => `${i + 1}行目(${r.length}文字)`).join(' ')}`)
    return out
  }
  const a = analyzeSprite(rows)
  const badChars = Object.keys(a.chars).filter((ch) => !(ch in SPRITE_KEYS))
  if (badChars.length) add('error', '文字', `使えない文字がある：${badChars.map((c) => `'${c}'`).join(' ')}`)
  if (a.opaque === 0) {
    add('error', '大きさ', '全部透明')
    return out
  }
  if (a.usesAccent && !accent) add('error', '副色', '副色の文字（M/D/L）を使っているが、種族に accent（副色）が決まっていない')
  if (!a.usesAccent && accent) add('warn', '副色', '種族に accent（副色）があるが、絵で M/D/L を使っていない')
  if (accent && !/^#[0-9a-fA-F]{6}$/.test(accent)) add('error', '副色', `accent は #rrggbb で書く（今は ${accent}）`)
  if (ex && Object.keys(ex).length && !ex.reason) add('error', '例外', '例外には reason（理由）を書く')

  // ---- 絵のルール ----
  // はぐれドット：本体から離れたマス
  const allowedDetached = ex.detached || 0
  if (a.detached.length > allowedDetached) {
    art('error', 'はぐれドット', `本体から離れたマスが${a.detached.length}個：${cellsText(a.detached)}`)
  } else if (a.detached.length) {
    art('note', 'はぐれドット', `本体から離れたマスが${a.detached.length}個`, true)
  }
  // 輪郭：外周は o か k
  const freeChars = ex.outline || ''
  const gaps = a.outlineGaps.filter((g) => !freeChars.includes(g.ch))
  if (gaps.length) art('error', '輪郭', `外周に輪郭（o か k）がないマスが${gaps.length}個：${cellsText(gaps)}`)
  if (a.outlineGaps.length > gaps.length) {
    art('note', '輪郭', `輪郭なしの外周が${a.outlineGaps.length - gaps.length}個（'${freeChars}'）`, true)
  }
  // 接地：地面に立つ絵は下端を揃える
  if (stance === 'ground') {
    const wantBottom = size - RULE_LIMITS.bottomRowFromEnd
    if (a.bottomRow !== wantBottom) {
      art('error', '接地', `地面に立つ絵は下端を${wantBottom + 1}行目に揃える（今は${a.bottomRow + 1}行目）`, Boolean(ex.bottom))
    }
  }
  // 1マス幅の縞
  if (a.stripes.length) {
    art('warn', '縞', `1マス幅の縞が${a.stripes.length}か所：${cellsText(a.stripes)}`, Boolean(ex.stripes))
  }
  // 1マスだけの点
  const singlesRatio = a.singles.length / a.opaque
  if (singlesRatio > RULE_LIMITS.singlesMax) {
    art('warn', '点の多さ', `1マスだけの点が多い（${a.singles.length}個・${Math.round(singlesRatio * 100)}%。目安は${Math.round(RULE_LIMITS.singlesMax * 100)}%まで）`, Boolean(ex.singles))
  }
  // 大きさの目安
  const long = Math.max(a.bbox.width, a.bbox.height) / size
  const short = Math.min(a.bbox.width, a.bbox.height) / size
  if (a.fillRatio < RULE_LIMITS.fillMin || a.fillRatio > RULE_LIMITS.fillMax) {
    art('warn', '塗りの面積', `塗りの面積が${Math.round(a.fillRatio * 100)}%（目安は${Math.round(RULE_LIMITS.fillMin * 100)}〜${Math.round(RULE_LIMITS.fillMax * 100)}%）`, Boolean(ex.fill))
  }
  if (long < RULE_LIMITS.longSideMin || short < RULE_LIMITS.shortSideMin) {
    art('warn', '絵の大きさ', `絵が小さい（${a.bbox.width}×${a.bbox.height}マス。目安は長い辺${Math.ceil(size * RULE_LIMITS.longSideMin)}マス以上・短い辺${Math.ceil(size * RULE_LIMITS.shortSideMin)}マス以上）`, Boolean(ex.fill))
  }
  // 光の向き
  if (a.light && a.light.score < 0) {
    art('warn', '光の向き', '明るい色（l/L）が影（d/D）より右下に寄っている。光は左上から当てる', Boolean(ex.light))
  }
  return out
}

// 絵どうしの似すぎを見る
// sprites：checkSprite と同じ形の配列
export function checkSimilarity(sprites) {
  const out = []
  for (let i = 0; i < sprites.length; i++) {
    for (let j = i + 1; j < sprites.length; j++) {
      const a = sprites[i]
      const b = sprites[j]
      const score = silhouetteSimilarity(a.rows, b.rows)
      if (score === null || score < RULE_LIMITS.similarWarn) continue
      const same = a.rows.join('\n') === b.rows.join('\n')
      const excepted = (a.exception?.similar || []).includes(b.key) || (b.exception?.similar || []).includes(a.key)
      const bothLegacy = a.legacy && b.legacy
      const message = same
        ? `${a.key} と ${b.key} の絵がまったく同じ`
        : `${a.key} と ${b.key} のシルエットが似ている（重なり${Math.round(score * 100)}%）`
      const level = bothLegacy || excepted ? 'note' : same || score >= RULE_LIMITS.similarError ? 'error' : 'warn'
      out.push({ key: `${a.key}/${b.key}`, level, rule: '似すぎ', message: bothLegacy ? `${message}［既存の絵］` : excepted ? `${message}［例外］` : message })
    }
  }
  return out
}
