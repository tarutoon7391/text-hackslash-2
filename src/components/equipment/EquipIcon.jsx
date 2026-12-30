// 装備のアイコン。落ちる装備は種類・属性・レア度ごとのドット絵（src/data/equipIcons.js）、
// 絵が無い装備（無属性の初期装備）は今までどおり武器種・部位の絵文字アイコンを出す
import { getEquipIcon, EQUIP_ICON_SIZE } from '../../data/equipIcons.js'
import { WEAPON_TYPES } from '../../data/weaponTypes.js'
import { iconizeText } from '../../pixel-jsx/iconize.js'

// 絵文字アイコン（文字列）。ログなど文字で出す所と、絵が無い装備で使う
export const itemIcon = (item) => (item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon)

// 絵（文字グリッド）→ 四角形のリスト。同じ色が横に続く部分は1つにまとめる。結果は絵ごとに使い回す
const rectCache = new Map()
function getRects(icon) {
  const key = `${icon.kind}/${icon.element}/${icon.index}`
  if (rectCache.has(key)) return rectCache.get(key)
  const rects = []
  icon.rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      if (ch !== '.') rects.push({ x, y, w: end - x, fill: icon.palette[ch] })
      x = end
    }
  })
  rectCache.set(key, rects)
  return rects
}

// size：1辺の大きさ（'1em' なら文字と同じ高さ）。16マスなので 32px だと1マス=2pxで一番きれいに出る
export default function EquipIcon({ item, size = '1em' }) {
  const icon = getEquipIcon(item)
  // 絵が無い装備：今までの絵文字アイコン。部品が文字列をそのまま返すと自動の差し替え（src/pixel-jsx）を通らないので、ここで差し替える
  if (!icon) return iconizeText(itemIcon(item))
  return (
    <svg
      className="pixel-icon"
      viewBox={`0 0 ${EQUIP_ICON_SIZE} ${EQUIP_ICON_SIZE}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      data-emoji={itemIcon(item)}
      data-equip={`${icon.kind}-${icon.element}-${icon.index + 1}`}
    >
      {getRects(icon).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />)}
    </svg>
  )
}
