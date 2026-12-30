// 主人公の後ろ姿を、付けている装備に合わせて組み立てる（塔の前の待機画面と、階の演出で使う）
// - 武器：素手の後ろ姿に、付けている武器のアイコン（src/data/equipIcons.js の 16×16）を持たせる
// - 鎧：服の色が、鎧の属性の色になる
// - アクセ：枠ごとに、属性の色の宝石が体の横に浮かぶ
// 絵が無い装備（無属性の初期装備）は映さない：武器なら、今までどおり職業ごとの描き込みの武器のまま出す
// React なしの純関数だけ（テストや、階の演出の純関数から読める）。座標は後ろ姿（24×24）の左上が 0,0 で、外にはみ出す事がある
import { JOB_BACK_BARE_SPRITES, JOB_BACK_CLOTH, JOB_BACK_COLORS, JOB_BACK_HANDS, JOB_BACK_SPRITES } from '../data/jobBacks.js'
import { equipIconPalette, getEquipIcon } from '../data/equipIcons.js'

export const HERO_SIZE = 24 // 後ろ姿の1辺のマス数

// 絵の真ん中を持つ武器（柄が無い・両手で持つ物）。ほかは、絵の一番下にある柄を持つ
const HELD_AT_CENTER = ['bow', 'dualblades', 'tome']

// 宝石（5×5）。o＝輪郭、l/m/d＝属性の色、w＝光
const GEM = ['.ooo.', 'olwmo', 'ommdo', '.odo.', '..o..']
// 宝石を置く所 [アクセ1, アクセ2]：武器と反対の側。右側（武器が左に出る職業）は仲間が立つので、体に寄せて置く
const GEM_SPOTS = { left: [[-6, 2], [-7, 12]], right: [[23, 1], [22, 9]] }

const cellsOf = (rows, palette, ox = 0, oy = 0) => {
  const out = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') out.push({ x: x + ox, y: y + oy, color: palette[row[x]] })
  })
  return out
}

// 武器の絵のどこを手に合わせるか。upright：まっすぐ立った絵（柄が絵の真ん中の列にある）
export function weaponGrip(item, side = 1) {
  const icon = getEquipIcon(item)
  if (!icon) return null
  if (HELD_AT_CENTER.includes(item.weaponType)) return { x: side > 0 ? 4 : 11, y: 9, upright: false }
  const points = []
  icon.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') points.push([x, y]) })
  const bottom = Math.max(...points.map((p) => p[1]))
  const low = points.filter((p) => p[1] >= bottom - 3 && p[1] <= bottom - 1)
  const use = low.length ? low : points.filter((p) => p[1] >= bottom - 3)
  const x = Math.round(use.reduce((sum, p) => sum + p[0], 0) / use.length)
  return { x, y: bottom - 2, upright: x >= 5 && x <= 10 }
}

// 付けている装備を、枠ごとの品物にする（slots：{weapon, armor, accessory1, accessory2} の品物ID）
export function equippedGear(slots, itemsById) {
  const pick = (key) => (slots?.[key] && itemsById?.[slots[key]]) || null
  return { weapon: pick('weapon'), armor: pick('armor'), accessory1: pick('accessory1'), accessory2: pick('accessory2') }
}

// gear：equippedGear の形。null なら今までどおりの絵（描き込みの武器つき）
// 返す物：{ cells：[{x, y, color}]（うしろから順）, gems：[{x, y, color}]（宝石だけ。待機画面でふわふわ動かす用）, shows：何が映っているか }
export function buildHeroLook({ jobId, gear = null }) {
  const job = JOB_BACK_SPRITES[jobId] ? jobId : 'swordsman'
  const hand = JOB_BACK_HANDS[job]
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
  // 武器の絵がある時と、何も持っていない時は素手の絵。絵が無い武器（初期装備）は、描き込みの武器のまま
  const bare = Boolean(gear) && (Boolean(weaponIcon) || !gear.weapon)
  const body = cellsOf(bare ? JOB_BACK_BARE_SPRITES[job] : JOB_BACK_SPRITES[job], palette)

  let cells = body
  if (weaponIcon) {
    const grip = weaponGrip(gear.weapon, hand.side)
    // まっすぐ立った絵は、手の外側へ2マスずらして体のうしろに描く（頭に重ならないように）。斜めの絵・弓・双剣・魔導書は体の手前
    const ox = hand.x - grip.x + (grip.upright ? 2 * hand.side : 0)
    const weapon = cellsOf(weaponIcon.rows, weaponIcon.palette, ox, hand.y - grip.y)
    // 手は武器の上に描いて、握っているように見せる
    const fingers = body.filter((c) => (c.color === JOB_BACK_COLORS.h || c.color === JOB_BACK_COLORS.H) && Math.abs(c.x - hand.x) <= 2 && Math.abs(c.y - hand.y) <= 2)
    cells = grip.upright ? [...weapon, ...body, ...fingers] : [...body, ...weapon, ...fingers]
    shows.weapon = true
  }

  const gems = []
  ;['accessory1', 'accessory2'].forEach((key, i) => {
    const icon = gear ? getEquipIcon(gear[key]) : null
    if (!icon) return
    const p = equipIconPalette(icon.element)
    const [x, y] = GEM_SPOTS[hand.side > 0 ? 'left' : 'right'][i]
    gems.push(...cellsOf(GEM, { o: p.o, l: p.l, m: p.m, d: p.d, w: '#ffffff' }, x, y))
    shows[key] = true
  })

  return { cells, gems, shows }
}

// マスの並び → 横につながった同じ色をまとめた四角形（{x, y, width, color}）。重なりは、あとのマスが上
export function cellsToRuns(cells) {
  const top = new Map()
  for (const c of cells) top.set(`${c.x},${c.y}`, c)
  const sorted = [...top.values()].sort((a, b) => a.y - b.y || a.x - b.x)
  const runs = []
  for (const c of sorted) {
    const last = runs[runs.length - 1]
    if (last && last.y === c.y && last.color === c.color && last.x + last.width === c.x) last.width++
    else runs.push({ x: c.x, y: c.y, width: 1, color: c.color })
  }
  return runs
}
