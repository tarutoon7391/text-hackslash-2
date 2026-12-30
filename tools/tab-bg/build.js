// 装備・図鑑・辞典タブの背景の絵（SVG）を作る：node tools/tab-bg/build.js → src/assets/tabs/*.svg
// ドット絵。1ドットは画面の2px。横にくり返す絵は、左右の端がつながるように描く
// 昼の色で描いて、夜は同じ形のまま色だけ暗く青くする（名前の終わりが -day なら昼）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/assets/tabs')
const DOT = 2
const NIGHT = [0.42, 0.45, 0.64]

// いつ作っても同じ絵になる乱数
function rng(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}
const pick = (r, list) => list[Math.floor(r() * list.length)]
const int = (r, a, b) => a + Math.floor(r() * (b - a))
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const hex = (v) => `#${v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`
const shade = (c, k) => hex(rgb(c).map((v) => v * k))
const nightOf = (c) => {
  const v = rgb(c)
  const g = (v[0] + v[1] + v[2]) / 3
  return hex(v.map((x, i) => (x * 0.8 + g * 0.2) * NIGHT[i]))
}

// ドットの紙。wrap＝右にはみ出した分を左に描く（横にくり返す絵）
function canvas(w, h, wrap = false) {
  const px = new Array(w * h).fill(null)
  const dot = (x, y, c) => {
    const xx = wrap ? ((x % w) + w) % w : x
    if (xx >= 0 && xx < w && y >= 0 && y < h) px[y * w + xx] = c
  }
  const box = (x, y, bw, bh, c) => {
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) dot(x + i, y + j, c)
  }
  // 多角形の中をぬる（ドットのまん中が中に入っていたらぬる）
  const poly = (pts, c) => {
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
        let inside = false
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [ax, ay] = pts[i]
          const [bx, by] = pts[j]
          if (ay > y + 0.5 !== by > y + 0.5 && x + 0.5 < ((bx - ax) * (y + 0.5 - ay)) / (by - ay) + ax) inside = !inside
        }
        if (inside) dot(x, y, c)
      }
    }
  }
  return { w, h, px, box, poly }
}

function write(name, { w, h, px }, color) {
  // 同じ色の続きを四角にまとめる（横に伸ばしてから、同じ幅のまま下に伸ばす）
  const byColor = new Map()
  const done = new Array(w * h).fill(false)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = (i, j) => (done[j * w + i] ? null : px[j * w + i])
      const c = at(x, y)
      if (!c) continue
      let n = 1
      while (x + n < w && at(x + n, y) === c) n++
      let m = 1
      const same = (j) => { for (let i = 0; i < n; i++) if (at(x + i, j) !== c) return false; return true }
      while (y + m < h && same(y + m)) m++
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) done[(y + j) * w + x + i] = true
      byColor.set(color(c), `${byColor.get(color(c)) || ''}M${x} ${y}h${n}v${m}h-${n}z`)
    }
  }
  const body = [...byColor].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('')
  fs.writeFileSync(path.join(OUT, name), `<svg xmlns="http://www.w3.org/2000/svg" width="${w * DOT}" height="${h * DOT}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${body}</svg>\n`)
}
// 昼と夜の2枚。light＝夜でも自分で光っている絵（色をかえない）
function save(name, c, light = false) {
  write(`${name}-day.svg`, c, (v) => v)
  write(`${name}.svg`, c, light ? (v) => v : nightOf)
}

fs.mkdirSync(OUT, { recursive: true })

// ===== 装備：野営地 =====
// 遠くの山・森・草地（横196でくり返す）
{
  const W = 196
  const c = canvas(W, 140, true)
  const r = rng(6)
  for (const o of [0, W]) c.poly([[o, 62], [o, 30], [o + 30, 6], [o + 58, 30], [o + 90, 0], [o + 130, 36], [o + 160, 10], [o + 196, 30], [o + 196, 62]], '#2f5a70')
  for (let i = 0; i < 14; i++) {
    const x = i * 14 + 3
    const h = 50 + ((i * 11) % 18)
    for (let k = 0; k < 4; k++) {
      const y = 74 - k * h * 0.2
      const half = h * 0.34 * (1 - k * 0.2)
      c.poly([[x - half, y], [x + half, y], [x, y - h * 0.36]], shade('#2a6048', 1 + k * 0.08))
    }
  }
  c.box(0, 71, W, 69, '#4a7a3c')
  for (let i = 0; i < 130; i++) c.box(int(r, 0, W), int(r, 74, 139), 4, 1, pick(r, ['#5a8e48', '#3e6a34']))
  save('camp-land', c)
}
// テント
{
  const c = canvas(68, 62)
  c.box(33, 0, 2, 8, '#7a5030')
  c.poly([[0, 62], [34, 6], [68, 62]], '#d8b070')
  c.poly([[34, 6], [68, 62], [50, 62]], '#b08850')
  c.poly([[24, 62], [34, 22], [44, 62]], '#4a3020')
  save('camp-tent', c)
}
// たき火（夜もそのままの色で光る）
{
  const c = canvas(26, 20)
  c.box(0, 16, 26, 4, '#6a4628')
  c.box(6, 13, 14, 4, '#8a5c34')
  c.box(9, 6, 9, 9, '#e85a20')
  c.box(10, 2, 6, 12, '#f88a28')
  c.box(12, 0, 3, 4, '#f88a28')
  c.box(12, 8, 3, 7, '#ffe070')
  save('camp-fire', c, true)
}
// 丸太に立てかけた剣と盾
{
  const c = canvas(51, 36)
  c.box(0, 26, 46, 8, '#7a5030')
  c.box(0, 26, 46, 1, '#93663e')
  c.box(42, 26, 8, 8, '#c89860')
  c.box(45, 29, 2, 2, '#8a5c34')
  c.box(12, 0, 3, 2, '#d8a838') // 剣（切っ先が下）
  c.box(12, 2, 2, 6, '#5a3420')
  c.box(9, 8, 9, 2, '#d8a838')
  c.box(11, 10, 5, 16, '#c8d4e4')
  c.box(13, 10, 1, 16, '#ffffff')
  c.box(12, 26, 3, 2, '#c8d4e4')
  c.poly([[22, 2], [40, 2], [40, 15], [31, 27], [22, 15]], '#d8c070') // 盾
  c.poly([[24, 4], [38, 4], [38, 14], [31, 24], [24, 14]], '#a83838')
  c.box(30, 6, 2, 13, '#f0e0a0')
  c.box(27, 10, 8, 2, '#f0e0a0')
  save('camp-gear', c)
}

// ===== 図鑑：標本箱 =====
// 緑の布（48×37でくり返す）
{
  const c = canvas(48, 37, true)
  const r = rng(15)
  c.box(0, 0, 48, 37, '#2f7a5c')
  for (let i = 0; i < 40; i++) c.box(int(r, 0, 48), int(r, 0, 37), 2, 1, pick(r, ['#2b7256', '#338262']))
  c.box(2, 8, 1, 1, '#58a888')
  save('case-felt', c)
}
// 木の仕切り（横62でくり返す。金のびょう付き）
{
  const c = canvas(62, 7, true)
  c.box(0, 0, 62, 6, '#8a5a32')
  c.box(0, 0, 62, 1, '#b07c4a')
  c.box(0, 6, 62, 1, '#4a2e18')
  c.box(30, 2, 3, 3, '#e8c860')
  save('case-bar', c)
}

// ===== 辞典：本だな =====
// 3段ぶん（横240・縦102でくり返す）
{
  const W = 240
  const c = canvas(W, 102)
  const r = rng(21)
  const covers = ['#a83a3a', '#2f62a8', '#3f8a52', '#c8923a', '#7a4a9a', '#2f8a94']
  for (let row = 0; row < 3; row++) {
    const y = row * 34
    c.box(0, y, W, 29, '#3a2414')
    let x = 1
    while (x < W - 3) {
      const w = Math.min(pick(r, [4, 5, 6, 7, 8]), W - 1 - x)
      const h = int(r, 18, 26)
      const col = pick(r, covers)
      const band = pick(r, [null, '#e0c060', '#e8e0c8'])
      const top = y + 29 - h
      c.box(x, top, w, h, col)
      c.box(x, top, 1, h, shade(col, 1.25))
      c.box(x + w - 1, top, 1, h, shade(col, 0.7))
      if (band) { c.box(x + 1, top + 3, w - 2, 1, band); c.box(x + 1, top + h - 5, w - 2, 1, band) }
      x += w + (r() < 0.07 ? 4 : 0)
    }
    c.box(0, y + 29, W, 5, '#6e4626')
    c.box(0, y + 29, W, 1, '#955e33')
    c.box(0, y + 33, W, 1, '#422a17')
  }
  save('shelf', c)
}
console.log(fs.readdirSync(OUT).map((f) => `${f} ${fs.statSync(path.join(OUT, f)).size}`).join('\n'))
