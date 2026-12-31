// ダンジョンタブの塔まわりの絵（SVG）を作る：node tools/tower-art/build.js → src/assets/tower/*.svg
// 絵はぜんぶ四角の集まり（ドット絵）。同じ絵をくり返して並べるので、左右の端がつながるように描く
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/assets/tower')

// いつ作っても同じ絵になる乱数
function rng(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}
// 昼の色（夜の色 → 昼の色）。形は同じで色だけかえて、名前に -day が付いた絵を作る
const DAY = {
  // 石の壁・土台・道
  '#3d4359': '#8f93a2', '#434a61': '#979baa', '#494f68': '#a0a4b2', '#3f4660': '#9296a6', '#474c60': '#9c9eac', '#171b2a': '#555b70',
  '#5a6078': '#a9adbb', '#8a91a8': '#d6d9e2',
  '#4b516a': '#9599a8', '#525972': '#a0a4b3', '#474d65': '#8f93a3', '#4f566e': '#9a9eae', '#7c839b': '#cfd3de',
  '#4d546b': '#a8a69e', '#565d75': '#b6b4ab', '#454b61': '#9a988f', '#767d95': '#d0cec6',
  // 草と土
  '#2c5a48': '#6cba4e', '#356a54': '#7cc858', '#24493c': '#4a9238', '#4a8468': '#a2e070', '#1f4036': '#57a342', '#295244': '#5fac48', '#193229': '#4a9238',
  '#1c2a30': '#8a6a44', '#26373e': '#9c7c54', '#141f24': '#6e5234', '#33454c': '#b09068',
  // 遠くの山
  '#0e1838': '#86bcd8', '#121f42': '#62a588',
  // 塔にかかる雲
  '#6575ae': '#ffffff', '#3e4e86': '#f2f9ff', '#2c3a6c': '#cfe6f6',
  // 草むらの花
  '#7a86a8': '#ffffff', '#8a7a4a': '#ffe28a',
}

const pick = (r, list) => list[Math.floor(r() * list.length)]

function save(name, w, h, rects, day = false) {
  if (day) save(name.replace('.svg', '-day.svg'), w, h, rects.map(([x, y, rw, rh, c]) => {
    if (!DAY[c] && c !== '#1a0f0a') throw new Error(`昼の色が決まっていない: ${name} ${c}`)
    return [x, y, rw, rh, DAY[c] || c]
  }))
  // 同じ色の四角は1つの path にまとめる（ファイルを小さくする）
  const byColor = new Map()
  for (const [x, y, rw, rh, c] of rects) {
    if (rw <= 0 || rh <= 0) continue
    byColor.set(c, `${byColor.get(c) || ''}M${x} ${y}h${rw}v${rh}h-${rw}z`)
  }
  const body = [...byColor].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('')
  fs.writeFileSync(path.join(OUT, name), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${body}</svg>\n`)
}

const STONE = ['#3d4359', '#434a61', '#494f68', '#3f4660', '#474c60']
const JOINT = '#171b2a'

// 石を積む（w×h、1段の高さ ch、石の幅 bw）
function bricks(w, h, ch, bw, seed, colors = STONE, x0 = 0, y0 = 0) {
  const r = rng(seed)
  const out = [[x0, y0, w, h, JOINT]]
  for (let row = 0; row * ch < h; row++) {
    const shift = row % 2 ? bw / 2 : 0
    const cols = Math.ceil(w / bw)
    const tone = Array.from({ length: cols }, () => pick(r, colors))
    for (let i = 0; i <= cols; i++) {
      const a = Math.max(0, i * bw - shift)
      const b = Math.min(w, (i + 1) * bw - shift - 2)
      if (b > a) out.push([x0 + a, y0 + row * ch, b - a, ch - 2, tone[i % cols]])
    }
  }
  return out
}

// 壁（1階ぶん＝高さ64。横は120でくり返す）
save('wall.svg', 120, 64, bricks(120, 64, 16, 30, 7), true)

// 土台：塔より横に張り出した大きな石の段と、入口の扉。一番下の段ほど広い
{
  const W = 312
  const big = ['#4b516a', '#525972', '#474d65', '#4f566e']
  const steps = [[21, 0, 270, 40], [12, 26, 288, 18], [0, 44, 312, 20]]
  const out = []
  steps.forEach(([x, y, w, h], i) => {
    out.push(...bricks(w, h, i === 0 ? 14 : h, i === 0 ? 30 : 48, 21 + i, big, x, y))
    if (i) out.push([x, y, w, 3, '#7c839b'])
  })
  // 扉のわく（石のアーチ）→ 奥の暗がり → 木の扉
  const cx = W / 2
  const arch = (r, top, c) => {
    for (let y = top; y < 64; y += 2) {
      const d = Math.max(0, top + r - y)
      const half = Math.floor(Math.sqrt(Math.max(0, r * r - d * d)) / 2) * 2
      out.push([cx - half, y, half * 2, 2, c])
    }
  }
  arch(30, 4, '#7c839b')
  arch(24, 10, '#1a0f0a')
  save('base.svg', W, 64, out, true)
}

// 扉（出発する時に開く。左右2枚と、開いた時に見える中）。土台の入口にぴったり重なる 44×52
{
  const archRows = (r, c, from, to) => { // 半径 r のアーチのうち、横 from〜to の部分
    const out = []
    for (let y = 0; y < 52; y += 2) {
      const d = Math.max(0, r - y)
      const half = Math.floor(Math.sqrt(Math.max(0, r * r - d * d)) / 2) * 2
      const a = Math.max(from, 22 - half)
      const b = Math.min(to, 22 + half)
      if (b > a) out.push([a - from, y, b - a, 2, c])
    }
    return out
  }
  const clip = (rects, w) => rects.filter(([x, , rw]) => x >= 0 && x + rw <= w)
  const leaf = (from, planks, handle) => [
    ...archRows(22, '#5a3820', from, from + 22),
    ...planks.map((x) => [x, 8, 1, 44, '#3c2414']),
    [from ? 0 : 21, 0, 1, 52, '#1a0f0a'], [0, 22, 22, 3, '#2a2c38'], [0, 40, 22, 3, '#2a2c38'], [handle, 30, 3, 5, '#d8a84a'],
  ]
  save('door-left.svg', 22, 52, clip(leaf(0, [8, 15], 16), 22))
  save('door-right.svg', 22, 52, clip(leaf(22, [6, 13], 3), 22))
  // 中：ランプの明かりがもれる廊下と、奥へのぼる石の段
  const inside = archRows(22, '#2a1a14', 0, 44)
  for (const [y, half, c] of [[14, 13, '#4a2a18'], [20, 14, '#6a3c1c'], [26, 14, '#8a5222']]) inside.push([22 - half, y, half * 2, 52 - y, c])
  for (const [y, half, c, top] of [[34, 10, '#4a4152', '#8a7468'], [39, 13, '#514858', '#9a8070'], [44, 17, '#5a5062', '#aa8e78'], [49, 21, '#645a6c', '#ba9c80']]) {
    inside.push([22 - half, y, half * 2, 52 - y, c], [22 - half, y, half * 2, 1, top])
  }
  save('doorway.svg', 44, 52, inside)
}

// 土台の手前に生えた草と小石（土台と地面のさかい目を隠して、地面に埋まって見せる）
{
  const r = rng(5)
  const W = 336
  const out = []
  for (let x = 0; x < W; x += 4) {
    if (x > 134 && x < 200) continue // 扉の前はあけておく
    const h = pick(r, [2, 4, 4, 6, 8, 10])
    out.push([x, 14 - h, 4, h, pick(r, ['#2c5a48', '#356a54', '#24493c'])])
    if (h > 6) out.push([x, 14 - h, 2, 3, '#4a8468'])
  }
  for (const [x, w, h] of [[4, 18, 8], [22, 10, 5], [306, 20, 9], [294, 10, 5], [112, 12, 5], [212, 14, 6]]) {
    out.push([x, 14 - h, w, h, '#4d546b'], [x + 2, 14 - h, w - 4, 2, '#767d95'])
  }
  save('tufts.svg', W, 14, out, true)
}

// 地面：上が草、下が土（240でくり返す）
{
  const r = rng(11)
  const W = 240
  const out = [[0, 6, W, 114, '#1c2a30'], [0, 6, W, 34, '#1f4036']]
  for (let x = 0; x < W; x += 6) {
    out.push([x, pick(r, [0, 2, 2, 4]), 6, 8, '#2c5a48'])
    out.push([x, 38, 6, pick(r, [2, 4, 8, 10]), '#1f4036'])
  }
  for (let i = 0; i < 46; i++) out.push([Math.floor(r() * 39) * 6, 10 + Math.floor(r() * 13) * 2, 6, 2, pick(r, ['#2c5a48', '#295244', '#193229'])])
  for (let i = 0; i < 26; i++) out.push([Math.floor(r() * 38) * 6, 54 + Math.floor(r() * 30) * 2, pick(r, [6, 8, 12]), pick(r, [2, 4]), pick(r, ['#26373e', '#141f24', '#33454c'])])
  save('ground.svg', W, 120, out, true)
}

// 仲間の画面の草むら（240×120 をたてにも横にもくり返す）と、草むらの奥のふち、足もとの草
{
  const r = rng(21)
  const W = 240
  const H = 120
  const out = [[0, 0, W, H, '#1f4036']]
  for (let i = 0; i < 70; i++) out.push([Math.floor(r() * 39) * 6, Math.floor(r() * 59) * 2, 6, 2, pick(r, ['#295244', '#295244', '#193229'])])
  // 葉が3本の草。はしで切れないように、少し内がわに置く
  for (let i = 0; i < 15; i++) {
    const x = 4 + Math.floor(r() * 55) * 4
    const y = 8 + Math.floor(r() * 26) * 4
    const c = pick(r, ['#2c5a48', '#356a54'])
    out.push([x, y, 2, 6, c], [x + 4, y - 4, 2, 10, c], [x + 8, y, 2, 6, c], [x + 4, y - 4, 2, 2, '#4a8468'])
  }
  for (const [x, y, c] of [[34, 26, '#7a86a8'], [168, 14, '#8a7a4a'], [98, 70, '#7a86a8'], [214, 88, '#7a86a8'], [20, 98, '#8a7a4a']]) {
    out.push([x, y - 2, 2, 6, c], [x - 2, y, 6, 2, c], [x, y + 4, 2, 4, '#2c5a48'])
  }
  save('meadow.svg', W, H, out, true)

  const edge = []
  for (let x = 0; x < W; x += 4) {
    const h = pick(r, [4, 6, 6, 8, 10])
    edge.push([x, 12 - h, 4, h, pick(r, ['#1f4036', '#2c5a48'])])
  }
  save('meadow-edge.svg', W, 12, edge, true)

  const tuft = []
  for (let x = 0; x < 64; x += 4) {
    const h = pick(r, [4, 6, 8, 10])
    tuft.push([x, 12 - h, 4, h, pick(r, ['#2c5a48', '#356a54'])])
    if (h > 6) tuft.push([x, 12 - h, 2, 2, '#4a8468'])
  }
  save('meadow-tuft.svg', 64, 12, tuft, true)
}

// 扉から出発ボタンへ続く石の道（下ほど広い）
{
  const r = rng(3)
  const out = []
  for (let y = 0; y < 64; y += 8) {
    const half = 24 + y * 0.55
    const n = 4
    const step = (half * 2) / n
    for (let i = -1; i <= n; i++) {
      const a = Math.max(60 - half, 60 - half + i * step + (y % 16 ? step / 2 : 0))
      const b = Math.min(60 + half, 60 - half + (i + 1) * step + (y % 16 ? step / 2 : 0) - 2)
      if (b > a) out.push([Math.round(a), y, Math.round(b - a), 6, pick(r, ['#4d546b', '#565d75', '#454b61'])])
    }
  }
  save('path.svg', 120, 64, out, true)
}

// 遠くの山（480でくり返す）
{
  const out = []
  for (const [seed, base, amp, c] of [[2, 58, 34, '#0e1838'], [9, 30, 20, '#121f42']]) {
    const r = rng(seed)
    const p = [r() * 6, r() * 6]
    for (let x = 0; x < 480; x += 6) {
      const t = (x / 480) * Math.PI * 2
      const h = Math.round((base + amp * (0.6 * Math.sin(t * 3 + p[0]) + 0.4 * Math.sin(t * 7 + p[1]))) / 6) * 6
      out.push([x, 100 - h, 6, h, c])
    }
  }
  save('hills.svg', 480, 100, out, true)
}

// 星（240でくり返す）
{
  const r = rng(13)
  save('stars.svg', 240, 240, Array.from({ length: 26 }, () => {
    const z = pick(r, [1, 1, 2, 2])
    return [Math.floor(r() * 236), Math.floor(r() * 236), z, z, pick(r, ['#ffffff', '#c8d8ff', '#8a9ac8'])]
  }))
}

// 昼の空の雲（240でくり返す）。1つの雲は、横長の四角を3段重ねた形
{
  const cloud = (x, y, k) => [
    [x + 4 * k, y, 6 * k, 2 * k, '#ffffff'], [x + 2 * k, y + 2 * k, 13 * k, 2 * k, '#ffffff'], [x, y + 4 * k, 18 * k, 2 * k, '#f2f9ff'], [x + 2 * k, y + 6 * k, 14 * k, k, '#cfe6f6'],
  ]
  save('clouds.svg', 240, 240, [...cloud(18, 34, 4), ...cloud(142, 104, 3), ...cloud(56, 178, 3), ...cloud(168, 206, 2)])
}

// 塔にかかる大きな雲（ダンジョンタブ）。丸を並べて、下を平らに切った形
for (const [name, w, h, circles] of [
  ['cloud-big.svg', 208, 68, [[8, 13, 5], [16, 10, 7], [26, 8, 8], [37, 11, 7], [45, 13, 5], [20, 14, 6], [32, 14, 6]]],
  ['cloud-small.svg', 140, 56, [[6, 11, 4], [14, 8, 6], [23, 10, 6], [30, 12, 4]]],
]) {
  const D = 4 // 1ドットの大きさ
  const out = []
  for (let x = 0; x < w / D; x++) {
    let top = -1
    let end = -1
    for (let y = 0; y < h / D; y++) {
      if (!circles.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r)) continue
      if (top < 0) top = y
      end = y + 1
    }
    if (top < 0) continue
    const edge = Math.min(2, end - top)
    out.push([x * D, top * D, D, (end - top) * D, '#3e4e86'], [x * D, top * D, D, edge * D, '#6575ae'], [x * D, (end - edge) * D, D, edge * D, '#2c3a6c'])
  }
  save(name, w, h, out, true)
}

// 太陽
{
  const out = []
  const disc = (r, c) => { for (let y = -r; y < r; y += 2) { const half = Math.floor(Math.sqrt(r * r - (y + 1) ** 2) / 2) * 2; out.push([24 - half, 24 + y, half * 2, 2, c]) } }
  disc(22, '#ffe27a'); disc(18, '#fff3b8'); disc(12, '#fffbe6')
  save('sun.svg', 48, 48, out)
}

// 塔の中の窓（昼。外の空が見える。夜はここがランプになる）
{
  const out = []
  const arch = (x, y, w, h, c) => { for (const [i, cut] of [[0, 6], [2, 4], [4, 2]]) out.push([x + cut, y + i, w - cut * 2, 2, c]); out.push([x, y + 6, w, h - 6, c]) }
  arch(0, 0, 28, 44, '#cfd3de'); arch(4, 4, 20, 36, '#8fd0f6')
  out.push([4, 28, 20, 12, '#c8ecfc'], [6, 20, 10, 3, '#ffffff'], [4, 23, 14, 3, '#ffffff'], [13, 4, 2, 36, '#6a7088'], [4, 20, 20, 2, '#6a7088'], [0, 40, 28, 4, '#a9adbb'])
  save('window.svg', 28, 44, out)
}

// ランプ（選んだ階の両わき）
save('torch.svg', 14, 30, [
  [5, 16, 4, 14, '#6a3f1e'], [3, 15, 8, 3, '#8a8f9e'],
  [3, 6, 8, 9, '#ff7a1a'], [5, 2, 4, 4, '#ff7a1a'], [6, 0, 2, 2, '#ff7a1a'], [5, 8, 4, 7, '#ffd23c'], [6, 5, 2, 3, '#ffd23c'], [6, 11, 2, 4, '#fff6c0'],
])
console.log(fs.readdirSync(OUT).map((f) => `${f} ${fs.statSync(path.join(OUT, f)).size}`).join('\n'))
