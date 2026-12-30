// 階の演出（ダンジョンに入った時・次の階へ進む時）の絵。前にあった「◯◯属性ゾーン／進む」の画面のかわりに出す
// ここは「0〜1の進み具合 t から、四角形を塗るだけ」の純関数。画面への表示と時間の管理は components/dungeon/FloorScene.jsx
//   paint.rect(x, y, w, h, 色, 濃さ)：塗る／paint.clear(x, y, w, h)：穴をあける（うしろの戦闘画面が見える）
//   s：{ t, w, h, enter（入る時か）, floor, color（属性の色）, day（昼か）, hero, partner（後ろ姿の四角形の並び。いなければ null） }
// 1マス＝画面の3pxくらいの粗いドットで描く（ほかのドット絵とそろえる）
import { ELEMENT_COLORS } from '../data/colorPalette.js'
import { JOB_BACK_COLORS, JOB_BACK_SPRITES } from '../data/jobBacks.js'
import { buildSpritePalette, buildSpriteRuns, getBackSprite, getSpriteAccent, resolveSpriteKey } from '../data/enemySprites.js'

const NIGHT = { stone: ['#494f68', '#434a61', '#3d4359'], gap: '#1c2136', dark: '#05060a', wood: ['#6a4428', '#5c3a22'], woodEdge: '#3a2416', iron: '#3a4258', ironHi: '#6a748e', flame: '#ffb04a', sky: '#0c1434', room: '#232a44', roomLit: '#5a5668' }
const DAY = { stone: ['#8790a8', '#7f88a1', '#768099'], gap: '#4c5878', dark: '#0c1c38', wood: ['#9a6838', '#8a5a32'], woodEdge: '#5a3a20', iron: '#5c6682', ironHi: '#a0abc4', flame: '#ffd06a', sky: '#5aa4dc', room: '#47587c', roomLit: '#a59c94' }

// ===== 小さい道具 =====
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const part = (t, a, b) => clamp((t - a) / (b - a)) // t が a〜b のどこか（0〜1）
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
const easeOut = (t) => 1 - (1 - t) ** 3
const frac = (v) => v - Math.floor(v)
const hash = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453)
const channels = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
function mix(c1, c2, k) {
  const a = channels(c1)
  const b = channels(c2)
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join('')}`
}

function bricks(p, pal, x0, y0, w, h, scroll, shade) {
  p.rect(x0, y0, w, h, mix(pal.gap, pal.dark, shade))
  const tones = pal.stone.map((c) => mix(c, pal.dark, shade))
  const first = Math.floor(-scroll / 8) - 1
  for (let row = first; row * 8 + scroll < h; row++) {
    const top = Math.max(0, Math.round(row * 8 + scroll))
    const bottom = Math.min(h, Math.round(row * 8 + scroll) + 7)
    if (bottom <= top) continue
    for (let i = -1; i * 15 < w; i++) {
      const left = Math.max(0, i * 15 + (row & 1 ? 7 : 0))
      const right = Math.min(w, i * 15 + (row & 1 ? 7 : 0) + 14)
      if (right > left) p.rect(x0 + left, y0 + top, right - left, bottom - top, tones[Math.floor(hash(i, row) * 3)])
    }
  }
}

function disc(p, cx, cy, r, color, alpha) {
  for (let y = -Math.floor(r); y <= r; y++) {
    const half = Math.round(Math.sqrt(r * r - y * y))
    if (half > 0) p.rect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1, color, alpha)
  }
}

function torch(p, pal, x, y, size, flicker) {
  disc(p, x, y, size * 3.4, pal.flame, 0.1)
  disc(p, x, y, size * 2, pal.flame, 0.16)
  const s = Math.max(1, Math.round(size / 3))
  const px = Math.round(x)
  const py = Math.round(y)
  p.rect(px - s, py + s, s * 2, s * 3, '#6a4428')
  p.rect(px - s, py - s, s * 2, s * 2, '#ff8a2a')
  p.rect(px - Math.ceil(s / 2), py - s * (flicker ? 2 : 1), s, s * 2, '#ffe08a')
}

function sprite(p, runs, x, y, dim = 0, dark = '#000000') {
  for (const r of runs) p.rect(Math.round(x) + r.x, Math.round(y) + r.y, r.width, 1, dim ? mix(r.color, dark, dim) : r.color)
}

// 後ろ姿の2人（足もとの中心が x, y）。walk：歩きの上下ゆれ
function party(p, s, x, y, walk, dim = 0) {
  const bob = (n) => (walk ? Math.round(Math.abs(Math.sin(s.t * walk + n)) * -2) : 0)
  p.rect(Math.round(x) - (s.partner ? 21 : 9), Math.round(y) - 1, s.partner ? 42 : 18, 2, '#000000', 0.35)
  if (s.partner) sprite(p, s.partner.runs, x + 13 - s.partner.size / 2, y - s.partner.size + bob(1.3), dim)
  sprite(p, s.hero.runs, x - (s.partner ? 23 : 12), y - 24 + bob(0), dim)
}

const fadeEnds = (p, s, from = 0.86) => {
  const a = Math.max(1 - part(s.t, 0, 0.1), part(s.t, from, 0.98))
  if (a > 0) p.rect(0, 0, s.w, s.h, '#000000', a)
}

// 数字（3×5）
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111']
function number(p, value, x, y, color, k = 2) {
  String(value).split('').forEach((ch, i) => {
    ;[...DIGITS[+ch]].forEach((bit, n) => { if (bit === '1') p.rect(x + (i * 4 + (n % 3)) * k, y + Math.floor(n / 3) * k, k, k, color) })
  })
}

// ===== 1 階段：2人の後ろ姿が、石の階段をのぼって上の扉へ入る =====
function stairs(p, s, pal) {
  const { t, w, h } = s
  const cx = w / 2
  const steps = s.enter ? 9 : 6
  const move = ease(part(t, 0.02, 0.95)) * steps
  const y0 = h * (s.enter ? 0.24 : 0.12)
  const yb = h * (s.enter ? 0.76 : 0.92)
  const yOf = (d) => y0 + (yb - y0) / (1 + 0.24 * Math.max(d, -1.8))
  const halfOf = (d) => (Math.min(w, 170) * 0.42) / (1 + 0.24 * Math.max(d, -1.8))
  bricks(p, pal, 0, 0, w, h, move * 11, 0.35)
  for (let i = -1; i < h / 80 + 1; i++) {
    const y = i * 80 + ((move * 11) % 80) + 20
    torch(p, pal, cx - Math.min(w * 0.42, 100), y, 8, frac(t * 9) > 0.5)
    torch(p, pal, cx + Math.min(w * 0.42, 100), y, 8, frac(t * 9 + 0.5) > 0.5)
  }
  // のぼり切った所の入口（近づくほど大きい）
  const dd = steps + 1.6 - move
  const dw = halfOf(dd) * 0.95
  const base = Math.round(yOf(dd))
  const height = Math.round(dw * 2.5)
  p.rect(Math.round(cx - dw - 3), base - height - 3, Math.round(dw * 2 + 6), height + 3, pal.ironHi)
  p.rect(Math.round(cx - dw), base - height, Math.round(dw * 2), height, pal.dark)
  for (let i = 1; i <= 3; i++) p.rect(Math.round(cx - dw + dw * 0.22 * i), Math.round(base - height + height * 0.13 * i), Math.round(dw * 2 - dw * 0.44 * i), Math.round(height - height * 0.13 * i), mix(s.color, '#ffffff', i === 3 ? 0.45 : 0), 0.2 + 0.32 * part(t, 0.2, 0.9))
  // 階段（奥から手前へ。段の上の面は明るく、前の面は暗く）
  const f = frac(move)
  for (let k = 12; k >= -2; k--) {
    const far = k + 1 - f
    const near = k - f
    if (far > dd) continue
    const top = Math.round(yOf(far))
    const bottom = k === -2 ? h : Math.round(yOf(near))
    if (bottom <= top) continue
    const half = halfOf(near)
    const shade = clamp(near * 0.055, 0, 0.6)
    const tread = Math.max(1, Math.round((bottom - top) * 0.45))
    p.rect(Math.round(cx - half), top, Math.round(half * 2), bottom - top, mix(pal.stone[2], pal.dark, 0.35 + shade * 0.8))
    p.rect(Math.round(cx - half), top, Math.round(half * 2), tread, mix(pal.stone[0], '#ffffff', 0.12 - shade * 0.1))
    p.rect(Math.round(cx - half), top, Math.max(2, Math.round(half * 0.09)), bottom - top, pal.gap)
    p.rect(Math.round(cx + half) - Math.max(2, Math.round(half * 0.09)), top, Math.max(2, Math.round(half * 0.09)), bottom - top, pal.gap)
  }
  party(p, s, cx, yb + 2 - part(t, 0.8, 1) * 10, 3.14 * steps, part(t, 0.8, 1) * 0.5)
  fadeEnds(p, s)
}

// ===== 2 通路：自分の目線で、石の通路を奥へ進む =====
function corridor(p, s, pal) {
  const { t, w, h } = s
  const kx = Math.min(w, 170) * 0.5
  const ky = Math.min(w, 170) * (s.enter ? 0.62 : 0.4)
  const cx = w / 2
  const length = s.enter ? 7 : 4.5
  const cam = ease(part(t, 0, 1)) * length
  const cy = Math.round(h * 0.45 + Math.abs(Math.sin(cam * 3.14)) * 1.6)
  const shadeOf = (z) => clamp(z / 6.5) * 0.95 + (z < 0.7 ? 0.05 : 0)
  // 床と天井（1行ずつ）
  for (let y = 0; y < h; y++) {
    const dy = Math.abs(y + 0.5 - cy)
    const z = ky / Math.max(dy, 0.5)
    const u = z + cam
    const half = Math.min(w / 2, kx / z)
    const floor = y > cy
    const line = frac(u) < 0.05 * z
    const tone = floor ? pal.stone[Math.floor(u) % 2 ? 0 : 1] : pal.stone[2]
    p.rect(Math.floor(cx - half), y, Math.ceil(half * 2), 1, mix(line ? pal.gap : tone, pal.dark, clamp(shadeOf(z) + (floor ? 0.12 : 0.4))))
  }
  // 床石の縦の目地（奥の1点に集まる）
  for (const side of [-1, 1]) for (const lane of [0.17, 0.52]) {
    for (let y = cy + 6; y < h; y++) p.rect(Math.round(cx + side * lane * kx * ((y - cy) / ky)), y, 1, 1, pal.gap, 0.75)
  }
  // 左右の壁（1列ずつ。石の目地も奥行きに合わせて細くなる）
  for (let x = 0; x < w; x++) {
    const dx = Math.abs(x + 0.5 - cx)
    const z = kx / Math.max(dx, 0.5)
    if (z > 12) continue
    const u = z + cam
    const half = ky / z
    const shade = shadeOf(z)
    const rows = 8
    for (let r = 0; r < rows; r++) {
      const y1 = Math.round(cy - half + (half * 2 * r) / rows)
      const y2 = Math.round(cy - half + (half * 2 * (r + 1)) / rows)
      if (y2 <= 0 || y1 >= h || y2 <= y1) continue
      const uu = u * 1.6 + (r & 1) * 0.5
      const joint = frac(uu) < 0.06 * z
      p.rect(x, y1, 1, y2 - y1, mix(joint ? pal.gap : pal.stone[Math.floor(hash(Math.floor(uu), r) * 3)], pal.dark, shade))
      if (y2 - y1 > 3) p.rect(x, y2 - 1, 1, 1, mix(pal.gap, pal.dark, shade))
    }
  }
  // 突き当たりの入口（属性の色がもれる）
  const zp = length + 0.75 - cam
  const gate = (k) => [Math.round(cx - (kx / zp) * k), Math.round(cy - (ky / zp) * k), Math.round((kx / zp) * 2 * k), Math.round((ky / zp) * (1 + k))]
  p.rect(...gate(1), mix(pal.gap, pal.dark, 0.4))
  p.rect(...gate(0.82), pal.dark)
  p.rect(...gate(0.66), s.color, 0.28)
  p.rect(...gate(0.44), s.color, 0.38)
  p.rect(...gate(0.24), mix(s.color, '#ffffff', 0.45), 0.6)
  // 通りすぎる明かり
  for (let i = Math.ceil(cam + 8); i >= 0; i--) {
    const z = i * 1.5 + 1 - cam
    if (z < 0.55 || z > Math.min(8, zp)) continue
    for (const side of [-1, 1]) torch(p, pal, cx + (side * kx * 0.97) / z, cy - (ky * 0.3) / z, 11 / z, frac(t * 9 + i * 0.3) > 0.5)
  }
  fadeEnds(p, s, 0.84)
}

// ===== 3 大扉：属性の石が光って、左右に開くと戦う場所 =====
function doors(p, s, pal) {
  const { t, w, h } = s
  const half = Math.ceil(w / 2)
  const shut = s.enter ? 1 : easeOut(part(t, 0, 0.2))
  const open = ease(part(t, s.enter ? 0.5 : 0.52, 1))
  const gap = Math.round(half * (1 - shut + open))
  const lit = part(t, s.enter ? 0.12 : 0.24, s.enter ? 0.4 : 0.44)
  const shake = part(t, 0.4, 0.52) > 0 && open === 0 ? (frac(t * 40) > 0.5 ? 1 : 0) : 0
  const cy = Math.round(h * 0.5)
  if (gap > 0) p.clear(half - gap, 0, gap * 2, h)
  if (open > 0 && open < 1) { // すき間からもれる光
    p.rect(half - gap, 0, gap * 2, h, s.color, 0.55 * (1 - open))
    p.rect(half - gap, 0, Math.min(3, gap), h, '#ffffff', 0.6 * (1 - open))
    p.rect(half + gap - Math.min(3, gap), 0, Math.min(3, gap), h, '#ffffff', 0.6 * (1 - open))
  }
  const R = 17
  for (const side of [-1, 1]) {
    // px：この扉の、まん中側から外へ数えた位置を画面の x にする
    const box = (from, y, width, height, color, alpha) => {
      const x = side < 0 ? half - gap - from - width : half + gap + from
      p.rect(x + shake * side, y, width, height, color, alpha)
    }
    const width = half - gap + 1
    if (width <= 0) continue
    for (let i = 0; i * 9 < width; i++) {
      box(i * 9, 0, 9, h, pal.wood[i % 2])
      box(i * 9 + 8, 0, 1, h, pal.woodEdge)
      for (let n = 0; n < h / 23; n++) box(i * 9 + 2 + Math.floor(hash(i, n) * 4), n * 23 + Math.floor(hash(n, i) * 14), 1, 7, pal.woodEdge, 0.5)
    }
    box(0, 0, 3, h, pal.iron)
    box(0, 0, 1, h, open || lit > 0.6 ? mix(pal.ironHi, s.color, lit) : pal.gap)
    for (const by of (h > 180 ? [0.1, 0.3, 0.7, 0.9] : [0.14, 0.86])) {
      const y = Math.round(h * by) - 4
      box(0, y, width, 9, pal.iron)
      box(0, y, width, 1, pal.ironHi)
      for (let i = 0; i * 12 < width; i++) box(i * 12 + 6, y + 3, 3, 3, pal.ironHi)
    }
    // まん中の丸い金具と、属性の石（扉が開くと半分に割れる）
    for (let y = -R; y <= R; y++) {
      const r = Math.round(Math.sqrt(R * R - y * y))
      if (r > 0) { box(0, cy + y, r, 1, pal.iron); box(Math.max(0, r - 2), cy + y, 2, 1, pal.ironHi) }
      const gem = 11 - Math.abs(y)
      if (gem > 0) { box(0, cy + y, gem, 1, mix(mix(s.color, '#000000', 0.72), s.color, lit)); if (lit > 0.5 && y < 0 && gem > 4) box(gem - 4, cy + y, 2, 1, '#ffffff', 0.7) }
    }
  }
  if (lit > 0 && open < 0.6) { disc(p, half, cy, 26 + lit * 8, s.color, 0.12 * lit); disc(p, half, cy, 44 + lit * 14, s.color, 0.1 * lit) }
  if (s.enter && t < 0.1) p.rect(0, 0, w, h, '#000000', 1 - t / 0.1)
}

// ===== 4 塔の断面：横から見た塔を、昇降機で上の階へ =====
function tower(p, s, pal) {
  const { t, w, h } = s
  const R = 42 // 1階ぶんの高さ
  const cx = Math.round(w / 2)
  const half = Math.min(52, Math.floor(w * 0.42))
  const go = ease(part(t, 0.08, 0.72))
  const span = s.enter ? 5 : 1
  const down = s.enter && s.floor <= span // 低い階から入る時は、上から見下ろしてくる
  const camera = down ? s.floor + span * (1 - go) : s.floor - span * (1 - go)
  const riders = down ? s.floor : camera
  const mid = Math.round(h * 0.56)
  const yOf = (f) => Math.round(mid + (camera - f) * R) // f階の床の高さ
  p.rect(0, 0, w, h, pal.sky)
  for (let i = 0; i < 26; i++) { // 空（夜は星、昼は雲）
    const x = Math.floor(hash(i, 1) * w)
    const y = Math.floor(((hash(i, 2) * h * 1.4 + camera * 9) % (h * 1.1)))
    if (s.day) { if (i < 7) { p.rect(x - 8, y, 18, 3, '#ffffff', 0.8); p.rect(x - 3, y - 3, 9, 3, '#ffffff', 0.8) } } else p.rect(x, y, 1, 1, '#e8eef6', 0.7)
  }
  const lightOn = part(t, 0.7, 0.84)
  for (let f = Math.floor(camera - mid / R - 3); f <= camera + mid / R + 2; f++) {
    if (f < 1) continue
    const y = yOf(f)
    const here = f === s.floor
    const lit = here ? lightOn : f < s.floor ? 0.55 : 0
    bricks(p, pal, cx - half - 6, y - R + 1, half * 2 + 12, R + 3, 0, 0.12)
    p.rect(cx - half, y - R + 5, half * 2, R - 5, mix(pal.room, pal.roomLit, lit))
    p.rect(cx - half, y - R + 5, half * 2, 2, '#000000', 0.3)
    p.rect(cx - half, y, half * 2, 2, pal.ironHi)
    number(p, f, cx - half + 5, y - R + 11, here ? mix('#8a93a8', s.color, lightOn) : '#9aa4bc')
    if (lit > 0) torch(p, pal, cx + half - 10, y - 24, 6 * Math.max(0.5, lit), frac(t * 9 + f * 0.4) > 0.5)
    // 上の階の暗がりで光る目
    if (here && frac(t * 5) < 0.86) for (const ex of [0, 6]) p.rect(cx + half - 26 + ex, y - 15, 2, 2, s.color, 0.35 + 0.65 * lightOn)
    // 昇降機の通り道
    p.rect(cx - 23, y - R + 5, 46, R - 3, '#000000', 0.25)
  }
  const ground = yOf(1) + 3 // 1階の下は地面
  p.rect(cx - 21, 0, 1, h, pal.ironHi, 0.6)
  p.rect(cx + 20, 0, 1, h, pal.ironHi, 0.6)
  if (ground < h) {
    p.rect(0, ground, w, h - ground, s.day ? '#8a6a44' : '#1c2a30')
    p.rect(0, ground, w, 4, s.day ? '#6aa03c' : '#2c4438')
  }
  const feet = yOf(riders)
  p.rect(cx - 23, feet, 46, 3, pal.wood[0])
  p.rect(cx - 23, feet, 46, 1, pal.ironHi)
  party(p, s, cx, feet, 0)
  fadeEnds(p, s, 0.88)
}

// ===== 5 魔法陣：足もとの陣から光が立ちのぼって、戦う場所へ飛ぶ =====
function circle(p, s, pal) {
  const { t, w, h } = s
  const cx = Math.round(w / 2)
  const ground = Math.round(h * (s.enter ? 0.64 : 0.8))
  const wallH = Math.round(h * (s.enter ? 0.5 : 0.56))
  const melt = part(t, 0.74, 1) // ドットがほどけて、うしろが見えてくる
  bricks(p, pal, 0, 0, w, wallH, 0, 0.4)
  p.rect(0, wallH, w, h - wallH, mix(pal.stone[2], pal.dark, 0.45))
  p.rect(0, wallH, w, 2, mix(pal.stone[0], pal.dark, 0.2))
  for (let i = 1; i < 7; i++) p.rect(0, wallH + i * i * 3, w, 1, pal.gap, 0.7)
  const draw = easeOut(part(t, 0.04, 0.32))
  const spin = t * 7
  const rx = Math.min(44, w * 0.38)
  const ry = rx * 0.32
  disc(p, cx, ground, rx * 0.9 * draw, s.color, 0.08)
  const ring = (r, dots, dir, gapEvery) => {
    for (let i = 0; i < dots * draw; i++) {
      if (gapEvery && i % gapEvery === 0) continue
      const a = (i / dots) * Math.PI * 2 + spin * dir
      p.rect(Math.round(cx + Math.cos(a) * rx * r), Math.round(ground + Math.sin(a) * ry * r), 2, 1, i % 5 ? s.color : '#ffffff')
    }
  }
  ring(1, 90, 0.35, 0); ring(0.86, 60, -0.5, 4); ring(0.5, 36, 0.8, 3)
  const beam = part(t, 0.3, 0.64)
  if (beam > 0) { // うしろ側の光
    const height = Math.round(ground * easeOut(beam))
    p.rect(Math.round(cx - rx), ground - height, Math.round(rx * 2), height, s.color, 0.22 * beam)
    p.rect(Math.round(cx - rx * 0.6), ground - height, Math.round(rx * 1.2), height, s.color, 0.25 * beam)
  }
  if (beam < 1) party(p, s, cx, ground + 3 - Math.round(easeOut(beam) * 10), 0)
  if (beam > 0) {
    p.rect(Math.round(cx - rx * 0.6), 0, Math.round(rx * 1.2), ground + 3, mix(s.color, '#ffffff', 0.5), beam * beam * 0.9)
    for (let i = 0; i < 26; i++) {
      const y = ground - ((t * 260 * (0.5 + hash(i, 5)) + hash(i, 6) * ground) % ground)
      p.rect(Math.round(cx + (hash(i, 7) - 0.5) * rx * 2.2), Math.round(y), 1, 3 + Math.floor(hash(i, 8) * 5), '#ffffff', 0.8 * beam)
    }
  }
  const flash = part(t, 0.58, 0.74)
  if (flash > 0) p.rect(0, 0, w, h, mix(s.color, '#ffffff', 0.55), flash)
  if (melt > 0) {
    const size = 5
    for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) if (hash(x, y) < melt * 1.05) p.clear(x, y, size, size)
  }
  if (s.enter && t < 0.08) p.rect(0, 0, w, h, '#000000', 1 - t / 0.08)
}

// 演出の種類。ms：[入る時の長さ, 次の階へ進む時の長さ]
export const FLOOR_SCENES = {
  stairs: { name: '階段をのぼる', ms: [2200, 1500], draw: stairs },
  corridor: { name: '通路を奥へ進む', ms: [2200, 1500], draw: corridor },
  doors: { name: '大扉が開く', ms: [2000, 1500], draw: doors },
  tower: { name: '塔を昇降機で上がる', ms: [2400, 1700], draw: tower },
  circle: { name: '魔法陣で飛ぶ', ms: [2200, 1600], draw: circle },
}
// 使う演出（enter：ダンジョンに入った時／next：次の階へ進む時）
export const FLOOR_SCENE_PICK = { enter: 'stairs', next: 'stairs' }

export function drawFloorScene(name, paint, s) {
  FLOOR_SCENES[name].draw(paint, s, s.day ? DAY : NIGHT)
}

// 演出に出す2人の後ろ姿（塔の前に立つ絵と同じ物）
export function buildSceneParty({ jobId, partner = null }) {
  const color = (runs, palette) => runs.map((r) => ({ x: r.x, y: r.y, width: r.width, color: palette[r.ch] }))
  const hero = { size: 24, runs: color(buildSpriteRuns(JOB_BACK_SPRITES[jobId] || JOB_BACK_SPRITES.swordsman), JOB_BACK_COLORS) }
  if (!partner) return { hero, partner: null }
  const key = resolveSpriteKey({ sprite: partner.sprite, isBoss: partner.isBoss })
  const rows = getBackSprite(key)
  const palette = buildSpritePalette(ELEMENT_COLORS[partner.element] || ELEMENT_COLORS.none, { accent: getSpriteAccent(key), variant: partner.variant || null })
  return { hero, partner: { size: rows.length, runs: color(buildSpriteRuns(rows), palette) } }
}
