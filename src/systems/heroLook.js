// 主人公の後ろ姿を、付けている装備に合わせて組み立てる（塔の前の待機画面と、階の演出で使う）
// 武器は種類ごとに持たせ方が違う（絵は src/data/equipIcons.js の 16×16）：
//   - 剣・大剣：斜めにして背中に背負う（まっすぐ立った絵は、斜めに傾けてから）。柄が上（右肩の側）、切っ先が下
//   - 杖：手に持って、床についている（斜めの絵はまっすぐに起こし、柄を床まで伸ばす）
//   - 弓・双剣：背中に背負う（弓は絵のまま。双剣は柄が上になるように上下左右を返す）
//   - 魔導書：持たずに、体の右側に浮かせる（腕は伸ばさない）
// 鎧：鎧の絵を、上半身にそのまま重ねて着せる（頭・手・盾・髪・矢筒などは、その上に描き直す）。服の色も、鎧の属性の色になる
//   鎧の絵は正面から見た絵なので、顔のある鎧は背中に顔が出る。背負った武器は鎧の上に重なる
// アクセ：枠ごとに、属性の色の宝石が体の左側に浮かぶ。レア度が高いほど、レア度の色の光が強くなる
// 絵が無い装備（無属性の初期装備）は映さない：武器なら、今までどおり職業ごとの描き込みの武器のまま出す
// React なしの純関数だけ（テストや、階の演出の純関数から読める）。座標は後ろ姿（24×24）の左上が 0,0 で、外にはみ出す事がある
import { JOB_BACK_BARE_SPRITES, JOB_BACK_CLOTH, JOB_BACK_COLORS, JOB_BACK_FREE_SPRITES, JOB_BACK_HANDS, JOB_BACK_SPRITES, JOB_BACK_WEAR } from '../data/jobBacks.js'
import { equipIconPalette, getEquipIcon } from '../data/equipIcons.js'
import { RARITIES } from '../data/rarities.js'

export const HERO_SIZE = 24 // 後ろ姿の1辺のマス数

// 武器の種類 → 持たせ方。slant：斜めに背負う／floor：手に持って床につく／back：絵のまま背負う／float：横に浮かせる
export const WEAPON_CARRY = { sword: 'slant', greatsword: 'slant', staff: 'floor', bow: 'back', dualblades: 'back', tome: 'float' }

// 背負う時に、柄を上にする武器（絵は柄が下なので、上下左右を返す）
export const HILT_UP = ['sword', 'greatsword', 'dualblades']

const BACK_CENTER = [11.5, 11] // 背負う武器の真ん中を合わせる所（背中の真ん中）
const FLOAT_AT = [21, -7] // 浮かせる魔導書の左上
const STAFF_TOP = 1 // 床につく杖の、頭の一番上の行（これより短い杖は、柄を伸ばす）

// 宝石（5×5）。o＝輪郭、l/m/d＝属性の色、w＝光
const GEM = ['.ooo.', 'olwmo', 'ommdo', '.odo.', '..o..']
// 宝石を置く所 [アクセ1, アクセ2]：体の左側（右側には仲間が立つ）
const GEM_SPOTS = [[-7, 1], [-8, 12]]
// レア度ごとの光：halo＝まわりの光の濃さ（内側, 外側）／rays＝十字の光の長さ／stars＝きらめきの数
const GEM_GLOW = {
  common: { halo: [0, 0], rays: 0, stars: 0 },
  rare: { halo: [0.4, 0], rays: 0, stars: 0 },
  epic: { halo: [0.6, 0], rays: 0, stars: 1 },
  legendary: { halo: [0.7, 0.3], rays: 0, stars: 1 },
  unique: { halo: [0.8, 0.4], rays: 2, stars: 2 },
}
const STAR_SPOTS = [[5, -1], [-1, 5]] // きらめきを置く所（宝石の左上から）

const cellsOf = (rows, palette, ox = 0, oy = 0) => {
  const out = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') out.push({ x: x + ox, y: y + oy, color: palette[row[x]] })
  })
  return out
}
const moved = (cells, dx, dy) => cells.map((c) => ({ ...c, x: c.x + dx, y: c.y + dy }))
const boundsOf = (cells) => {
  const xs = cells.map((c) => c.x)
  const ys = cells.map((c) => c.y)
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
const centerOf = (cells, y) => {
  const row = cells.filter((c) => c.y === y)
  return row.length ? row.reduce((sum, c) => sum + c.x, 0) / row.length : null
}

// 武器の絵の傾き：下の端（柄）から上へ1行ごとに、右へ何マス進むか。0 に近ければまっすぐ立った絵、1 に近ければ右上がりの斜めの絵
export function weaponLean(item) {
  const icon = getEquipIcon(item)
  if (!icon) return null
  const cells = cellsOf(icon.rows, icon.palette)
  const { y1 } = boundsOf(cells)
  const low = centerOf(cells, y1 - 1) ?? centerOf(cells, y1)
  const up = centerOf(cells, y1 - 6)
  return up == null ? 0 : (up - low) / 5
}
const isUpright = (lean) => Math.abs(lean) < 0.4
// 絵ぜんたいの傾き：上の3分の1と下の3分の1の、重心の横のずれ ÷ 縦のずれ（曲がった剣など、柄だけでは向きが決まらない絵のため）
function overallLean(cells) {
  const { y0, y1 } = boundsOf(cells)
  const third = (y1 - y0 + 1) / 3
  const mean = (part, key) => part.reduce((sum, c) => sum + c[key], 0) / part.length
  const upper = cells.filter((c) => c.y < y0 + third)
  const lower = cells.filter((c) => c.y > y1 - third)
  return (mean(upper, 'x') - mean(lower, 'x')) / Math.max(1, mean(lower, 'y') - mean(upper, 'y'))
}

// 行ごとに横へずらして、絵を傾ける（k：下の端から1行上がるごとに右へずらすマス数。行の中の並びは崩れない）
function slanted(cells, k) {
  const { y1 } = boundsOf(cells)
  return cells.map((c) => ({ ...c, x: c.x + Math.round((y1 - c.y) * k) }))
}

// まっすぐ立った杖：柄の途中の行をくり返して、頭が STAFF_TOP の高さに来るまで伸ばす（下の端の飾りは残す）
function stretchedStaff(cells, floor) {
  const b = boundsOf(cells)
  const extra = Math.max(0, floor - STAFF_TOP - (b.y1 - b.y0))
  const cut = b.y1 - 2
  const shaft = cells.filter((c) => c.y === cut)
  return [
    ...cells.filter((c) => c.y < cut),
    ...Array.from({ length: extra + 1 }, (_, i) => shaft.map((c) => ({ ...c, y: cut + i }))).flat(),
    ...cells.filter((c) => c.y > cut).map((c) => ({ ...c, y: c.y + extra })),
  ]
}

// 斜めの杖：頭（上のかたまり）は絵のまま残し、斜めの柄だけを、まっすぐな柄に描き直す
// 下から見て、横に3マス以下の行が続く所を柄とみなす。柄が短すぎて分けられない絵は null（呼び出し側で、全体を起こす）
function straightenedStaff(cells, floor) {
  const b = boundsOf(cells)
  const rowOf = (y) => cells.filter((c) => c.y === y).sort((p, q) => p.x - q.x)
  let top = b.y1 + 1 // 柄の一番上の行
  while (top - 1 >= b.y0 && rowOf(top - 1).length > 0 && rowOf(top - 1).length <= 3) top--
  if (b.y1 - top + 1 < 4 || top === b.y0) return null
  const head = cells.filter((c) => c.y < top)
  const joint = Math.round(centerOf(cells, top)) // 頭と柄がつながる所
  // 柄の模様：柄の真ん中あたりの行を、左右の真ん中をそろえてくり返す。一番下の行（石突き）は残す
  const line = (y) => { const row = rowOf(y); const mid = Math.round(centerOf(cells, y)); return row.map((c) => ({ dx: c.x - mid, color: c.color })) }
  const body = line(Math.round((top + b.y1) / 2))
  const tip = line(b.y1)
  const headTop = STAFF_TOP
  const shift = headTop - b.y0
  const out = head.map((c) => ({ ...c, y: c.y + shift }))
  for (let y = top + shift; y <= floor; y++) for (const c of (y === floor ? tip : body)) out.push({ x: joint + c.dx, y, color: c.color })
  return out
}

// 武器のマスの並び（体との重なりは呼び出し側で決める）
function weaponCells(item, icon, job) {
  const carry = WEAPON_CARRY[item.weaponType] || 'back'
  const raw = cellsOf(icon.rows, icon.palette)
  const lean = weaponLean(item)
  if (carry === 'float') return { carry, cells: moved(raw, FLOAT_AT[0], FLOAT_AT[1]) }
  if (carry === 'floor') {
    const hand = JOB_BACK_HANDS[job]
    const floor = boundsOf(cellsOf(JOB_BACK_BARE_SPRITES[job], JOB_BACK_COLORS)).y1
    const cells = isUpright(lean) ? stretchedStaff(raw, floor) : straightenedStaff(raw, floor) || stretchedStaff(slanted(raw, -Math.round(lean * 2) / 2), floor)
    const bottom = boundsOf(cells)
    const shaftX = Math.round(centerOf(cells, bottom.y1 - 1) ?? centerOf(cells, bottom.y1))
    return { carry, cells: moved(cells, hand.x + hand.side - shaftX, floor - bottom.y1) }
  }
  // 背中に背負う
  // 柄がまっすぐ立っている絵か、ぜんたいが右上がりでない絵は、斜めに傾ける
  const leaned = carry === 'slant' && (isUpright(lean) || overallLean(raw) < 0.4) ? slanted(raw, 0.5) : raw
  // 剣・大剣・双剣は上下左右を返して、柄を上（肩の側）、切っ先を下にする。絵のままだと、背中から抜く時に刃の側を握る向きになる
  const cells = HILT_UP.includes(item.weaponType) ? leaned.map((c) => ({ ...c, x: -c.x, y: -c.y })) : leaned
  const b = boundsOf(cells)
  return { carry, cells: moved(cells, Math.round(BACK_CENTER[0] - (b.x0 + b.x1) / 2), Math.round(BACK_CENTER[1] - (b.y0 + b.y1) / 2)) }
}

// 体の上に重なるマスのまわりに、輪郭を1マス付ける（背負った武器が体の色にまぎれないように）
function rimOnBody(weapon, body) {
  const own = new Set(weapon.map((c) => `${c.x},${c.y}`))
  const onBody = new Set(body.map((c) => `${c.x},${c.y}`))
  const rim = new Map()
  for (const c of weapon) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${c.x + dx},${c.y + dy}`
      if (!own.has(key) && onBody.has(key)) rim.set(key, { x: c.x + dx, y: c.y + dy, color: JOB_BACK_COLORS.o })
    }
  }
  return [...rim.values()]
}

// 着ている鎧：鎧の絵を体の真ん中に合わせ、下の端を腰の行に合わせて重ねる
// 返す物：{ worn：鎧のマス, over：その上に描き直す体のマス（頭・手・盾など。描き込みの武器や前に出した腕も、鎧の上に出す） }
function wornArmor(icon, job, rows, palette) {
  const wear = JOB_BACK_WEAR[job]
  const raw = cellsOf(icon.rows, icon.palette)
  const b = boundsOf(raw)
  const worn = moved(raw, Math.round((HERO_SIZE - 1) / 2 - (b.x0 + b.x1) / 2), wear.bottom - b.y1)
  const free = JOB_BACK_FREE_SPRITES[job]
  const kept = (ch, x, y) => rows[y][x] !== free[y][x] || wear.keep.some((k) => (!k.chars || k.chars.includes(ch)) && (!k.rect || (x >= k.rect[0] && y >= k.rect[1] && x <= k.rect[2] && y <= k.rect[3])))
  const over = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.' && kept(row[x], x, y)) over.push({ x, y, color: palette[row[x]] })
  })
  return { worn, over }
}

// アクセ1つぶんの宝石と光
function gemCells(item, icon, x, y) {
  const p = equipIconPalette(icon.element)
  const glow = GEM_GLOW[item.rarity] || GEM_GLOW.common
  const light = RARITIES[item.rarity]?.color || '#ffffff'
  const gem = cellsOf(GEM, { o: p.o, l: p.l, m: p.m, d: p.d, w: '#ffffff' }, x, y)
  const taken = new Set(gem.map((c) => `${c.x},${c.y}`))
  const out = []
  const put = (cx, cy, color, alpha) => {
    const key = `${cx},${cy}`
    if (taken.has(key) || alpha <= 0) return
    taken.add(key)
    out.push(alpha < 1 ? { x: cx, y: cy, color, alpha } : { x: cx, y: cy, color })
  }
  STAR_SPOTS.slice(0, glow.stars).forEach(([dx, dy]) => put(x + dx, y + dy, '#ffffff', 1))
  for (let i = 1; i <= glow.rays; i++) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) put(x + 2 + dx * (2 + i), y + 2 + dy * (2 + i), '#ffffff', 1 - (i - 1) * 0.4)
  glow.halo.forEach((alpha, ring) => {
    // 宝石から ring+1 マス以内の、まだ空いているマス
    const reach = ring + 1
    for (const c of gem) for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (Math.abs(dx) + Math.abs(dy) <= reach) put(c.x + dx, c.y + dy, light, alpha)
  })
  return [...out, ...gem]
}

// 付けている装備を、枠ごとの品物にする（slots：{weapon, armor, accessory1, accessory2} の品物ID）
export function equippedGear(slots, itemsById) {
  const pick = (key) => (slots?.[key] && itemsById?.[slots[key]]) || null
  return { weapon: pick('weapon'), armor: pick('armor'), accessory1: pick('accessory1'), accessory2: pick('accessory2') }
}

// gear：equippedGear の形。null なら今までどおりの絵（描き込みの武器つき）
// 返す物：{ cells：体と武器のマス [{x, y, color}]（うしろから順）, floats：浮いている物（魔導書と宝石。待機画面でふわふわ動かす）のマス [{x, y, color, alpha?}], shows：何が映っているか, carry：武器の持たせ方 }
export function buildHeroLook({ jobId, gear = null }) {
  const job = JOB_BACK_SPRITES[jobId] ? jobId : 'swordsman'
  const palette = { ...JOB_BACK_COLORS }
  const shows = { weapon: false, armor: false, accessory1: false, accessory2: false }

  const armorIcon = gear ? getEquipIcon(gear.armor) : null
  if (armorIcon) {
    const [light, shade] = JOB_BACK_CLOTH[job]
    palette[light] = armorIcon.palette.m
    palette[shade] = armorIcon.palette.d
    shows.armor = true
  }

  const weaponIcon = gear ? getEquipIcon(gear.weapon) : null
  const weapon = weaponIcon ? weaponCells(gear.weapon, weaponIcon, job) : null
  // 体の絵：装備を渡さない時と、絵が無い武器（初期装備）は、描き込みの武器つき。杖は腕を前に出した素手、ほかは腕を下ろした素手
  const rows = !gear || (gear.weapon && !weaponIcon) ? JOB_BACK_SPRITES[job] : weapon?.carry === 'floor' ? JOB_BACK_BARE_SPRITES[job] : JOB_BACK_FREE_SPRITES[job]
  const bare = cellsOf(rows, palette)
  // 鎧を着せた体：鎧の絵が無ければ、体だけ
  const armor = armorIcon ? wornArmor(armorIcon, job, rows, palette) : null
  const body = armor ? [...bare, ...armor.worn, ...armor.over] : bare

  let cells = body
  const floats = []
  if (weapon) {
    shows.weapon = true
    if (weapon.carry === 'float') floats.push(...weapon.cells)
    else if (weapon.carry === 'floor') {
      // 手は杖の上に描いて、握っているように見せる
      const hand = JOB_BACK_HANDS[job]
      const fingers = bare.filter((c) => (c.color === JOB_BACK_COLORS.h || c.color === JOB_BACK_COLORS.H) && Math.abs(c.x - hand.x) <= 2 && Math.abs(c.y - hand.y) <= 2)
      cells = [...body, ...weapon.cells, ...fingers]
    } else cells = [...body, ...rimOnBody(weapon.cells, body), ...weapon.cells]
  }

  ;['accessory1', 'accessory2'].forEach((key, i) => {
    const icon = gear ? getEquipIcon(gear[key]) : null
    if (!icon) return
    floats.push(...gemCells(gear[key], icon, GEM_SPOTS[i][0], GEM_SPOTS[i][1]))
    shows[key] = true
  })

  return { cells, floats, shows, carry: weapon?.carry || null }
}

// マスの並び → 横につながった同じ色をまとめた四角形（{x, y, width, color, alpha?}）。重なりは、あとのマスが上
export function cellsToRuns(cells) {
  const top = new Map()
  for (const c of cells) top.set(`${c.x},${c.y}`, c)
  const sorted = [...top.values()].sort((a, b) => a.y - b.y || a.x - b.x)
  const runs = []
  for (const c of sorted) {
    const last = runs[runs.length - 1]
    const alpha = c.alpha ?? 1
    if (last && last.y === c.y && last.color === c.color && (last.alpha ?? 1) === alpha && last.x + last.width === c.x) last.width++
    else runs.push(alpha < 1 ? { x: c.x, y: c.y, width: 1, color: c.color, alpha } : { x: c.x, y: c.y, width: 1, color: c.color })
  }
  return runs
}
