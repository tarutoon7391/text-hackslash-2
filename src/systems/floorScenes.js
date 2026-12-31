// 階の演出（ダンジョンに入った時・次の階へ進む時）の絵。前にあった「◯◯属性ゾーン／進む」の画面のかわりに出す
// ここは「0〜1の進み具合 t から、四角形を塗るだけ」の純関数。画面への表示と時間の管理は components/dungeon/FloorScene.jsx
//   paint.rect(x, y, w, h, 色, 濃さ)：塗る
//   s：{ t, w, h, enter（入る時か）, floor, color（属性の色）, day（昼か）, hero, partner（後ろ姿の四角形の並び。いなければ null） }
// 1マス＝画面の3pxくらいの粗いドットで描く（ほかのドット絵とそろえる）
import { ELEMENT_COLORS } from '../data/colorPalette.js'
import { buildSpritePalette, buildSpriteRuns, getBackSprite, getSpriteAccent, resolveSpriteKey } from '../data/enemySprites.js'
import { isBossFloor } from './dungeonState.js'
import { buildHeroLook, cellsToRuns, HERO_SIZE } from './heroLook.js'

const NIGHT = { stone: ['#494f68', '#434a61', '#3d4359'], gap: '#1c2136', dark: '#05060a', lift: '#6a4428', edge: '#6a748e', flame: '#ffb04a', sky: '#0c1434', room: '#232a44', roomLit: '#5a5668', boss: '#5c1a24', bossLit: '#a02c30', bossEdge: '#ff5a4a' }
const DAY = { stone: ['#8790a8', '#7f88a1', '#768099'], gap: '#4c5878', dark: '#0c1c38', lift: '#9a6838', edge: '#a0abc4', flame: '#ffd06a', sky: '#5aa4dc', room: '#47587c', roomLit: '#a59c94', boss: '#8e2c34', bossLit: '#cc4038', bossEdge: '#ff8a70' }

// ===== 小さい道具 =====
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const part = (t, a, b) => clamp((t - a) / (b - a)) // t が a〜b のどこか（0〜1）
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
const frac = (v) => v - Math.floor(v)
const hash = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453)
const channels = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
function mix(c1, c2, k) {
  const a = channels(c1)
  const b = channels(c2)
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join('')}`
}

function bricks(p, pal, x0, y0, w, h, shade) {
  p.rect(x0, y0, w, h, mix(pal.gap, pal.dark, shade))
  const tones = pal.stone.map((c) => mix(c, pal.dark, shade))
  for (let row = 0; row * 8 < h; row++) {
    const top = row * 8
    const bottom = Math.min(h, top + 7)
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

function sprite(p, runs, x, y) {
  for (const r of runs) p.rect(Math.round(x) + r.x, Math.round(y) + r.y, r.width, 1, r.color, r.alpha ?? 1) // alpha：アクセの宝石の光など、半透明のマス
}

// 後ろ姿の2人（足もとの中心が x, y）
function party(p, s, x, y) {
  p.rect(Math.round(x) - (s.partner ? 21 : 9), Math.round(y) - 1, s.partner ? 42 : 18, 2, '#000000', 0.35)
  if (s.partner) sprite(p, s.partner.runs, x + 13 - s.partner.size / 2, y - s.partner.size)
  sprite(p, s.hero.runs, x - (s.partner ? 23 : 12), y - 24)
}

// 始まりと終わりは黒から・黒へ
function fadeEnds(p, s, from) {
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

// ===== 横から見た塔を、昇降機で上の階へ。ボスの階は部屋が赤い =====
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
    bricks(p, pal, cx - half - 6, y - R + 1, half * 2 + 12, R + 3, 0.12)
    const boss = isBossFloor(f)
    p.rect(cx - half, y - R + 5, half * 2, R - 5, boss ? mix(pal.boss, pal.bossLit, lit) : mix(pal.room, pal.roomLit, lit))
    p.rect(cx - half, y - R + 5, half * 2, 2, '#000000', 0.3)
    p.rect(cx - half, y, half * 2, 2, boss ? pal.bossEdge : pal.edge)
    number(p, f, cx - half + 5, y - R + 11, boss ? '#ffd8c8' : here ? mix('#8a93a8', s.color, lightOn) : '#9aa4bc')
    if (lit > 0) torch(p, pal, cx + half - 10, y - 24, 6 * Math.max(0.5, lit), frac(t * 9 + f * 0.4) > 0.5)
    // 上の階の暗がりで光る目
    if (here && frac(t * 5) < 0.86) for (const ex of [0, 6]) p.rect(cx + half - 26 + ex, y - 15, 2, 2, boss ? '#ffe08a' : s.color, 0.35 + 0.65 * lightOn)
    // 昇降機の通り道
    p.rect(cx - 23, y - R + 5, 46, R - 3, '#000000', 0.25)
  }
  const ground = yOf(1) + 3 // 1階の下は地面
  p.rect(cx - 21, 0, 1, h, pal.edge, 0.6)
  p.rect(cx + 20, 0, 1, h, pal.edge, 0.6)
  if (ground < h) {
    p.rect(0, ground, w, h - ground, s.day ? '#8a6a44' : '#1c2a30')
    p.rect(0, ground, w, 4, s.day ? '#6aa03c' : '#2c4438')
  }
  const feet = yOf(riders)
  p.rect(cx - 23, feet, 46, 3, pal.lift)
  p.rect(cx - 23, feet, 46, 1, pal.edge)
  party(p, s, cx, feet)
  fadeEnds(p, s, 0.88)
}

// 演出の長さ（ミリ秒）。enter：ダンジョンに入った時／next：次の階へ進む時
export const FLOOR_SCENE_MS = { enter: 2400, next: 1700 }

export function drawFloorScene(paint, s) {
  tower(paint, s, s.day ? DAY : NIGHT)
}

// 演出に出す2人の後ろ姿（塔の前に立つ絵と同じ物）
// gear：付けている装備 {weapon, armor, accessory1, accessory2}。主人公の絵に映る（systems/heroLook.js）。武器やアクセは 24×24 の枠の外にはみ出す
export function buildSceneParty({ jobId, partner = null, gear = null }) {
  const color = (runs, palette) => runs.map((r) => ({ x: r.x, y: r.y, width: r.width, color: palette[r.ch] }))
  const look = buildHeroLook({ jobId, gear })
  const hero = { size: HERO_SIZE, runs: cellsToRuns([...look.cells, ...look.floats]) }
  if (!partner) return { hero, partner: null }
  const key = resolveSpriteKey({ sprite: partner.sprite, isBoss: partner.isBoss })
  const rows = getBackSprite(key)
  const palette = buildSpritePalette(ELEMENT_COLORS[partner.element] || ELEMENT_COLORS.none, { accent: getSpriteAccent(key), variant: partner.variant || null })
  return { hero, partner: { size: rows.length, runs: color(buildSpriteRuns(rows), palette) } }
}
