// 装備アイコン（16×16 のドット絵）。落ちる装備は「種類 × 属性 × レア度」ごとに絵が3つずつある
// - 絵のデータは src/data/equipIcons/<種類>.js（種類9つ × 属性6つ × 15個 = 810個）
// - 15個の並びはレア度ごとに3つずつ：コモン×3、レア×3、エピック×3、レジェンダリー×3、ユニーク×3
// - 3つのうちどれになるかは、装備の id から決める（同じ装備はいつも同じ絵。セーブの形は変えない）
// - 無属性の初期装備には絵が無い（getEquipIcon が null を返すので、画面は今までの絵文字アイコンを出す）
// - 絵には1つずつ名前がある（src/data/equipIcons/names.js）。画面に出す装備の名前は equipName で引く
//   セーブに入っている名前（「土の剣」など）は今までのまま。古いセーブの装備も、絵と同じ決め方で新しい名前になる
// React なしの純関数だけ（テストやサーバーからも読める）
import { ELEMENT_COLORS } from './colorPalette.js'
import { ELEMENT_IDS } from './elements.js'
import sword from './equipIcons/sword.js'
import greatsword from './equipIcons/greatsword.js'
import staff from './equipIcons/staff.js'
import tome from './equipIcons/tome.js'
import bow from './equipIcons/bow.js'
import dualblades from './equipIcons/dualblades.js'
import armor from './equipIcons/armor.js'
import ring from './equipIcons/ring.js'
import amulet from './equipIcons/amulet.js'
import EQUIP_ICON_NAMES from './equipIcons/names.js'

export const EQUIP_ICON_SIZE = 16 // 1辺のマス数
export const EQUIP_ICON_LOOKS = 3 // 同じ種類・属性・レア度の中の絵の数
export const EQUIP_ICON_RARITIES = ['common', 'rare', 'epic', 'legendary', 'unique'] // 絵の並び順

// 種類 → 絵のデータ。武器は武器種のID（weaponTypes.js）と同じキー
export const EQUIP_ICONS = { sword, greatsword, staff, tome, bow, dualblades, armor, ring, amulet }
export const EQUIP_ICON_KINDS = Object.keys(EQUIP_ICONS)
export { EQUIP_ICON_NAMES }

// 絵に使える文字（これ以外はテストで止まる）。l/m/d/o は属性色から自動で作る
export const EQUIP_ICON_KEYS = {
  '.': '透明',
  l: '属性色の明るい色', m: '属性色（本体）', d: '属性色の影', o: '属性色の濃い輪郭',
  w: '白', s: '明るい銀', S: '銀', z: '暗い銀', y: '金', Y: '暗い金', n: '木・革', N: '暗い木',
  r: '赤', R: '濃い赤', c: '水色', b: '深い青', i: '氷', g: '緑', G: '濃い緑', p: '紫', v: '濃い紫',
  e: '橙', t: '石', T: '暗い石', k: 'ほぼ黒（地になじむ穴）',
}

const FIXED_COLORS = {
  k: '#141826', w: '#ffffff', s: '#dfe6ee', S: '#98a2b0', z: '#586070', y: '#ffd24a', Y: '#b07c10',
  n: '#c98f4a', N: '#7a5226', r: '#ff5566', c: '#7ce0ff', g: '#5fcf8a', p: '#a06bff',
  e: '#ff9a3c', b: '#2a6aa8', i: '#c8f0ff', v: '#6a48b0', G: '#2b7350', t: '#9a8c7c', T: '#5e5248', R: '#99222a',
}

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t)

// 属性 → その属性の色の一式（結果は使い回す）
const paletteCache = {}
export function equipIconPalette(element) {
  if (paletteCache[element]) return paletteCache[element]
  const base = toRgb(ELEMENT_COLORS[element] || ELEMENT_COLORS.none)
  paletteCache[element] = {
    ...FIXED_COLORS,
    l: toHex(mix(base, [255, 255, 255], 0.5)),
    m: toHex(base),
    d: toHex(mix(base, [10, 10, 40], 0.38)),
    o: toHex(mix(base, [8, 8, 28], 0.72)),
  }
  return paletteCache[element]
}

// 装備 → 絵の種類。アクセサリーは名前（〇〇の指輪／〇〇のお守り）で分ける
export function equipIconKind(item) {
  if (!item) return null
  if (item.slot === 'weapon') return Object.hasOwn(EQUIP_ICONS, item.weaponType) ? item.weaponType : null
  if (item.slot === 'armor') return 'armor'
  if (item.slot === 'accessory') return typeof item.name === 'string' && item.name.endsWith('お守り') ? 'amulet' : 'ring'
  return null
}

// 装備 → 3つのうちどの絵か（0〜2）。id から決めるので、同じ装備はいつも同じ絵になる
// look：id を持たない写し（プロフィールに控えた装備など）が、元の装備と同じ絵を出すための控え
export function equipIconLook(item) {
  if (Number.isInteger(item?.look) && item.look >= 0 && item.look < EQUIP_ICON_LOOKS) return item.look
  const id = typeof item?.id === 'string' ? item.id : ''
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) % EQUIP_ICON_LOOKS
}

// 装備 → { kind, element, index, name, rows, palette }。絵が無い装備（無属性の初期装備など）は null
export function getEquipIcon(item) {
  const kind = equipIconKind(item)
  if (!kind || !ELEMENT_IDS.includes(item.element)) return null
  const tier = EQUIP_ICON_RARITIES.indexOf(item.rarity)
  if (tier < 0) return null
  const index = tier * EQUIP_ICON_LOOKS + equipIconLook(item)
  const rows = EQUIP_ICONS[kind][item.element]?.[index]
  if (!rows) return null
  const name = EQUIP_ICON_NAMES[kind]?.[item.element]?.[index] || null
  return { kind, element: item.element, index, name, rows, palette: equipIconPalette(item.element) }
}

// 装備 → 画面に出す名前。絵がある装備はその絵の名前、無い装備（初期装備など）はセーブに入っている名前
// item.name は書き換えない（アクセサリーの種類分けとプロフィールの名前の確認が、今までの名前を見ているため）
export function equipName(item) {
  if (!item) return ''
  return getEquipIcon(item)?.name || (typeof item.name === 'string' ? item.name : '')
}
