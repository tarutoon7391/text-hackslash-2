// 描き直しの案（redraw-candidates.js）を、今の絵と並べた見本シートにする：node tools/enemy-art/redraw-sheet.js
// - ゲームと同じ色の作り方（enemySprites.js）で描く。案は、ゲームに入っている絵と同じ自動検査（lib/rules.js）にかける
// - 書き出し先：docs/enemy-art/redraw/<id>.svg（1体ぶん）と all.svg（4体まとめ）
// - 検査でエラーがあれば、終了コード1で止まる
// ゲーム本体はここを読まない（案を選んでゲームの絵に入れるまで、見た目は何も変わらない）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ELEMENT_COLORS } from '../../src/data/colorPalette.js'
import { ENEMY_SPRITES, buildSpritePalette, buildSpriteRuns } from '../../src/data/enemySprites.js'
import { SPECIES_BY_ID } from '../../src/data/enemySpecies.js'
import { ROSTER_BY_ID } from './roster.js'
import { SPRITE_EXCEPTIONS } from './exceptions.js'
import { checkSprite, RULE_LIMITS } from './lib/rules.js'
import { silhouetteSimilarity } from './lib/analyze.js'
import { REDRAW_CANDIDATES } from './redraw-candidates.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = path.join(ROOT, 'docs/enemy-art/redraw')
const BG = '#0a1026' // ゲームの枠の地（styles.css の --panel）
const TEXT = '#e8eef6'
const MUTED = '#a0aed0'
const LINE = '#3a4668'
const FONT = "'Noto Sans CJK JP', 'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', sans-serif"
const GAME_PX = { grunt: 128, elite: 128, boss: 168 }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function spriteSvg(rows, palette, x, y, px, silhouette = false) {
  const cell = px / rows.length
  const byColor = new Map()
  for (const r of buildSpriteRuns(rows)) {
    const fill = silhouette ? '#e8ecf4' : palette[r.ch]
    byColor.set(fill, `${byColor.get(fill) || ''}M${r.x} ${r.y}h${r.width}v1h-${r.width}z`)
  }
  return `<g transform="translate(${x} ${y}) scale(${cell})" shape-rendering="crispEdges">${[...byColor].map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('')}</g>`
}
const text = (x, y, str, { size = 14, fill = TEXT, anchor = 'start', weight = 'normal' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${esc(str)}</text>`

// 案を検査する（その種族の格・立ち方・副色・例外で）。ほかの種族の絵とのシルエットの似すぎも見る
function inspect(id, option) {
  const species = SPECIES_BY_ID[id]
  const exception = option.exception || SPRITE_EXCEPTIONS[id] || null
  const issues = checkSprite({
    key: `${id}/${option.label}`, rows: option.rows, tier: species.tier, stance: ROSTER_BY_ID[id].stance,
    accent: option.accent ?? species.accent ?? null, exception,
  })
  for (const [key, rows] of Object.entries(ENEMY_SPRITES)) {
    if (key === id) continue
    const score = silhouetteSimilarity(option.rows, rows)
    if (score != null && score >= RULE_LIMITS.similarWarn) {
      issues.push({ level: score >= RULE_LIMITS.similarError ? 'error' : 'warn', rule: '似すぎ', message: `${key} とシルエットが似ている（重なり${Math.round(score * 100)}%）` })
    }
  }
  return issues
}

// 1体ぶん：今の絵＋案を横に並べる。上＝ゲームと同じ大きさ／下＝シルエット・仲間一覧の大きさ（56px）・色違い（雑魚だけ）
function panel(id, entry) {
  const species = SPECIES_BY_ID[id]
  const px = GAME_PX[species.tier]
  const colW = px + 56
  const options = [{ label: '今の絵', note: '', rows: ENEMY_SPRITES[id], current: true }, ...entry.options]
  const width = 24 + options.length * colW
  const variants = species.tier === 'grunt' ? ['elder', 'rare'] : []
  const smallY = 64 + px + 26
  const height = smallY + 64 + 44
  const parts = [`<rect width="${width}" height="${height}" fill="${BG}"/>`, text(16, 30, `${species.name}`, { size: 20, weight: 'bold' }), text(16 + species.name.length * 21 + 10, 30, entry.look, { size: 13, fill: MUTED })]
  options.forEach((opt, i) => {
    const x = 16 + i * colW
    const accent = opt.accent ?? species.accent ?? null
    const palette = buildSpritePalette(ELEMENT_COLORS[species.element], { accent })
    parts.push(`<rect x="${x - 4}" y="44" width="${colW - 12}" height="${height - 52}" fill="none" stroke="${opt.current ? LINE : '#6a7cb0'}"/>`)
    parts.push(text(x + 4, 64, opt.label, { size: 15, weight: 'bold', fill: opt.current ? MUTED : '#ffd98a' }))
    parts.push(spriteSvg(opt.rows, palette, x + (colW - 12 - px) / 2 - 4, 76, px))
    let sx = x + 2
    parts.push(spriteSvg(opt.rows, palette, sx, smallY, 56, true)); sx += 60
    parts.push(spriteSvg(opt.rows, palette, sx, smallY, 56)); sx += 60
    for (const v of variants) {
      if (sx + 28 > x + colW - 12) break
      parts.push(spriteSvg(opt.rows, buildSpritePalette(ELEMENT_COLORS[species.element], { accent, variant: v }), sx, smallY + 28, 28)); sx += 30
    }
    // ひとことは「。」で2行に分ける（枠からはみ出さないように）
    ;(opt.note || '').split('。').filter(Boolean).slice(0, 2).forEach((line, n) => parts.push(text(x + 4, height - 30 + n * 16, line, { size: 11, fill: MUTED })))
  })
  return { width, height, body: parts.join('\n') }
}
const wrap = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${FONT}">\n${body}\n</svg>\n`

fs.mkdirSync(OUT, { recursive: true })
let errors = 0
const panels = []
for (const [id, entry] of Object.entries(REDRAW_CANDIDATES)) {
  if (!SPECIES_BY_ID[id] || !ENEMY_SPRITES[id]) throw new Error(`知らない種族の id：${id}（今あるキー名のまま描き直す決まり）`)
  console.log(`\n■ ${SPECIES_BY_ID[id].name}（${id}）`)
  for (const opt of entry.options) {
    const issues = inspect(id, opt)
    const bad = issues.filter((i) => i.level === 'error')
    const warn = issues.filter((i) => i.level === 'warn')
    errors += bad.length
    console.log(`  ${opt.label}：${bad.length ? `エラー${bad.length}` : 'エラーなし'}・警告${warn.length}・例外つき${issues.filter((i) => i.level === 'note').length}`)
    for (const i of [...bad, ...warn]) console.log(`    ${i.level === 'error' ? '×' : '△'} ${i.rule}：${i.message}`)
  }
  const p = panel(id, entry)
  fs.writeFileSync(path.join(OUT, `${id}.svg`), wrap(p.width, p.height, p.body))
  panels.push(p)
}
const W = Math.max(...panels.map((p) => p.width))
let y = 0
const all = panels.map((p) => { const g = `<g transform="translate(0 ${y})">${p.body}</g>`; y += p.height + 8; return g })
fs.writeFileSync(path.join(OUT, 'all.svg'), wrap(W, y - 8, `<rect width="${W}" height="${y}" fill="#060a1c"/>\n${all.join('\n')}`))
console.log(`\n書き出した：docs/enemy-art/redraw/（${panels.length}体＋all.svg）`)
if (errors > 0) {
  console.log(`エラーが${errors}個ある`)
  process.exit(1)
}
