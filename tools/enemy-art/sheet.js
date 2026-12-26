// 敵のドット絵の見本シートを作る：npm run sheet
// ゲームと同じ色の作り方（enemySprites.js）で、黒背景のSVGに並べる。ブラウザやGitHubでそのまま開ける
// 使い方：
//   node tools/enemy-art/sheet.js                 全体図（名簿144種の進み具合。半分の大きさ）→ docs/enemy-art/overview.svg
//   node tools/enemy-art/sheet.js --review        検品用（ゲームと同じ大きさ＋シルエット＋小さい表示）→ docs/enemy-art/review.svg
//     --element fire   その属性だけ ／ --cycle 1   その周だけ ／ --tier boss   その格だけ ／ --ids a,b   その種族だけ
//     --samples        仕様の見本（samples.js）も並べる ／ --variants   色違いも並べる
//     --per-row 8      検品用で1段に並べる枚数（既定6。1属性・1周の8種を1段にする時は8）
//     --out path       書き出し先を変える
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ELEMENT_COLORS } from '../../src/data/colorPalette.js'
import { ELEMENTS } from '../../src/data/elements.js'
import { ENEMY_SPRITES, SPRITE_VARIANTS, buildSpritePalette, buildSpriteRuns } from '../../src/data/enemySprites.js'
import { SPECIES_BY_ID, SPECIES_FAMILIES, SPECIES_TIERS } from '../../src/data/enemySpecies.js'
import { ROSTER, ZONE_ORDER, CYCLE_COUNT, CYCLE_THEMES, SLOT_ORDER } from './roster.js'
import { runCheck } from './check.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const BG = '#0a0a0a'       // ゲームの背景色（styles.css の --bg）
const TEXT = '#00ff41'     // ゲームの文字色
const MUTED = '#00b32d'
const DIM = '#1d3a24'
const SILHOUETTE = '#e8ecf4'
const FONT = "'Courier New', Courier, 'Osaka-Mono', 'MS Gothic', monospace"
// 戦闘画面での表示サイズ（styles.css と PixelSprite.jsx）
const GAME_PX = { grunt: 128, elite: 128, boss: 168 }

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// 絵1枚をSVGの部品にする（x,y は左上、px は表示サイズ）
function spriteSvg(rows, palette, x, y, px, { silhouette = false } = {}) {
  const cell = px / rows.length
  // 色ごとに1本のパスにまとめる（ファイルを小さくするため）
  const byColor = new Map()
  for (const r of buildSpriteRuns(rows)) {
    const fill = silhouette ? SILHOUETTE : palette[r.ch]
    byColor.set(fill, `${byColor.get(fill) || ''}M${r.x} ${r.y}h${r.width}v1h-${r.width}z`)
  }
  const paths = [...byColor].map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('')
  return `<g transform="translate(${x} ${y}) scale(${cell})" shape-rendering="crispEdges">${paths}</g>`
}

function text(x, y, str, { size = 12, fill = TEXT, anchor = 'start', weight = 'normal' } = {}) {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${esc(str)}</text>`
}

function wrapSvg(width, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}">\n` +
    `<rect width="${width}" height="${height}" fill="${BG}"/>\n${body}\n</svg>\n`
}

function paletteFor(element, accent, variant = null) {
  return buildSpritePalette(ELEMENT_COLORS[element] || ELEMENT_COLORS.none, { accent, variant })
}

// ===== 全体図：名簿144種を属性×周で並べ、絵がある所だけ絵を出す =====
function buildOverview() {
  const cellW = 104
  const cellH = 118
  const left = 64
  const top = 64
  const blockH = cellH * CYCLE_COUNT + 44
  const width = left + cellW * SLOT_ORDER.length + 16
  const height = top + blockH * ZONE_ORDER.length + 8
  const drawn = ROSTER.filter((e) => ENEMY_SPRITES[e.id])
  const parts = []
  parts.push(text(16, 26, `敵の名簿 ${ROSTER.length}種：絵あり ${drawn.length}種／これから ${ROSTER.length - drawn.length}種`, { size: 16, weight: 'bold' }))
  parts.push(text(16, 46, '枠 a・b・c は雑魚（各枠2種のどちらかが出る）。暗い枠はまだ絵がない種族。ボスは24×24に描き直す予定', { size: 11, fill: MUTED }))
  ZONE_ORDER.forEach((element, zi) => {
    const by = top + zi * blockH
    parts.push(text(16, by + 14, `${ELEMENTS[element].name}`, { size: 16, fill: ELEMENT_COLORS[element], weight: 'bold' }))
    SLOT_ORDER.forEach((slot, si) => {
      const label = slot === 'elite' ? 'エリート' : slot === 'boss' ? 'ボス' : `枠${slot}`
      parts.push(text(left + si * cellW + cellW / 2, by + 14, label, { size: 11, fill: MUTED, anchor: 'middle' }))
    })
    for (let cycle = 1; cycle <= CYCLE_COUNT; cycle++) {
      const cy = by + 22 + (cycle - 1) * cellH
      const firstFloor = (cycle - 1) * 30 + zi * 5 + 1
      parts.push(text(16, cy + 40, `${cycle}周目`, { size: 11, fill: MUTED }))
      parts.push(text(16, cy + 56, `${firstFloor}〜${firstFloor + 4}階`, { size: 10, fill: MUTED }))
      SLOT_ORDER.forEach((slot, si) => {
        const entry = ROSTER.find((e) => e.element === element && e.cycle === cycle && e.slot === slot)
        const cx = left + si * cellW
        const rows = ENEMY_SPRITES[entry.id]
        const box = 84
        const bx = cx + (cellW - box) / 2
        if (rows) {
          const px = rows.length === 24 ? 84 : entry.tier === 'boss' ? 84 : 64
          parts.push(spriteSvg(rows, paletteFor(element, SPECIES_BY_ID[entry.id]?.accent), cx + (cellW - px) / 2, cy + box - px, px))
        } else {
          parts.push(`<rect x="${bx + 10}" y="${cy + 20}" width="${box - 20}" height="${box - 20}" fill="none" stroke="${DIM}" stroke-dasharray="4 4"/>`)
        }
        parts.push(text(cx + cellW / 2, cy + box + 14, entry.name, { size: entry.name.length > 8 ? 9 : 11, fill: rows ? TEXT : MUTED, anchor: 'middle' }))
        if (rows && entry.tier === 'boss' && rows.length === 16) parts.push(text(cx + cellW / 2, cy + box + 26, '16×16のまま', { size: 9, fill: MUTED, anchor: 'middle' }))
      })
    }
  })
  return wrapSvg(width, height, parts.join('\n'))
}

// ===== 検品用：ゲームと同じ大きさ＋シルエット＋小さい表示 =====
function buildReview(items, { title, variants = false, perRow = 6 }) {
  const { findings } = runCheck()
  const cellW = 200
  const spriteH = 176
  const cellH = spriteH + 92 + 74 + (variants ? 84 : 0)
  const top = 78
  const rowsCount = Math.ceil(items.length / perRow)
  const width = 24 + cellW * Math.min(perRow, Math.max(items.length, 1)) + 8
  const height = top + cellH * rowsCount + 8
  const parts = []
  parts.push(text(16, 26, title, { size: 16, weight: 'bold' }))
  parts.push(text(16, 46, '上：ゲームと同じ大きさ（雑魚128px・ボス168px）／中：シルエットと、仲間一覧・戦闘中の小さい表示（56px・20px）', { size: 11, fill: MUTED }))
  parts.push(text(16, 62, '下：自動検査の結果（×エラー △警告 ・参考）。直したい絵は名前で伝える', { size: 11, fill: MUTED }))
  items.forEach((item, index) => {
    const cx = 24 + (index % perRow) * cellW
    const cy = top + Math.floor(index / perRow) * cellH
    const palette = paletteFor(item.element, item.accent)
    const px = GAME_PX[item.tier] || 128
    // ゲームと同じ大きさ（下端を揃えて置く）
    parts.push(spriteSvg(item.rows, palette, cx + (cellW - 8 - px) / 2, cy + spriteH - 8 - px, px))
    // シルエットと小さい表示
    const sy = cy + spriteH
    const half = px / 2
    parts.push(spriteSvg(item.rows, palette, cx + 8, sy + 84 - half, half, { silhouette: true }))
    parts.push(spriteSvg(item.rows, palette, cx + 104, sy + 84 - 56, 56))
    parts.push(spriteSvg(item.rows, palette, cx + 168, sy + 84 - 20, 20))
    let ty = sy + 92
    if (variants) {
      Object.keys(SPRITE_VARIANTS).forEach((variant, vi) => {
        parts.push(spriteSvg(item.rows, paletteFor(item.element, item.accent, variant), cx + 8 + vi * 72, ty + 4, 64))
        parts.push(text(cx + 8 + vi * 72 + 32, ty + 80, SPRITE_VARIANTS[variant].name, { size: 9, fill: MUTED, anchor: 'middle' }))
      })
      ty += 84
    }
    // 名前と検査結果
    const mine = findings.filter((f) => f.key === item.key || f.key.split('/').includes(item.key))
    const n = (level) => mine.filter((f) => f.level === level).length
    const status = n('error') || n('warn') ? `×${n('error')} △${n('warn')}` : n('note') ? `OK（参考${n('note')}）` : 'OK'
    parts.push(text(cx + 8, ty + 14, item.name, { size: item.name.length > 13 ? 10 : 13, weight: 'bold', fill: ELEMENT_COLORS[item.element] || TEXT }))
    parts.push(text(cx + 8, ty + 30, `${item.key.replace('見本:', '')}・${item.rows.length}×${item.rows.length}`, { size: 10, fill: MUTED }))
    parts.push(text(cx + 8, ty + 44, `${SPECIES_TIERS[item.tier]}${item.family ? `・${SPECIES_FAMILIES[item.family]}` : ''}${item.sample ? '・見本' : ''}`, { size: 10, fill: MUTED }))
    parts.push(text(cx + 8, ty + 58, `検査：${status}`, { size: 10, fill: n('error') ? '#ff3355' : n('warn') ? '#ffdd00' : MUTED }))
  })
  return wrapSvg(width, height, parts.join('\n'))
}

function main() {
  const args = process.argv.slice(2)
  const opt = (name) => {
    const i = args.indexOf(`--${name}`)
    return i >= 0 ? args[i + 1] : null
  }
  const has = (name) => args.includes(`--${name}`)
  const review = has('review')
  let svg
  if (!review) {
    svg = buildOverview()
  } else {
    const { game, samples } = runCheck()
    const ids = opt('ids') ? opt('ids').split(',') : null
    const order = new Map(ROSTER.map((e, i) => [e.id, i]))
    let items = game
      .filter((s) => !s.generic || has('generic'))
      .map((s) => ({ ...s, cycle: SPECIES_BY_ID[s.key]?.cycle || null, family: SPECIES_BY_ID[s.key]?.family || null }))
      .filter((s) => !opt('element') || s.element === opt('element'))
      .filter((s) => !opt('cycle') || s.cycle === Number(opt('cycle')))
      .filter((s) => !opt('tier') || s.tier === opt('tier'))
      .filter((s) => !ids || ids.includes(s.key))
      .sort((a, b) => (order.get(a.key) ?? 999) - (order.get(b.key) ?? 999))
    if (has('samples-only')) items = []
    if (has('samples') || has('samples-only')) {
      items = [...items, ...samples.map((s) => ({ ...s, family: ROSTER.find((e) => `見本:${e.id}` === s.key)?.family || null }))]
    }
    const scope = [opt('element') && ELEMENTS[opt('element')]?.name, opt('cycle') && `${opt('cycle')}周目（${CYCLE_THEMES[opt('cycle')]}）`, opt('tier') && SPECIES_TIERS[opt('tier')]].filter(Boolean).join('・')
    svg = buildReview(items, { title: `敵のドット絵 検品シート${scope ? `：${scope}` : ''}（${items.length}枚）`, variants: has('variants'), perRow: Number(opt('per-row')) || 6 })
  }
  const out = path.resolve(ROOT, opt('out') || (review ? 'docs/enemy-art/review.svg' : 'docs/enemy-art/overview.svg'))
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, svg)
  console.log(`書き出した：${path.relative(ROOT, out)}`)
}

main()
