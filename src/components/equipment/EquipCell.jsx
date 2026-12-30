// 装備の小さなマス（横4つで並べる）。枠の色＝レア度、数字の色＝属性
// handlers を渡すと押せるマス（button）になる。渡さなければ見るだけのマス
import { RARITIES } from '../../data/rarities.js'
import { WEAPON_TYPES } from '../../data/weaponTypes.js'

export const itemIcon = (item) => (item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon)
export const displayName = (item) => `${item.name}${item.plus > 0 ? ` +${item.plus}` : ''}`

// stat＝下に出す数字、mark＝左上の印（markKind='other' で控えめな色）、blocked＝薄くする、label＝読み上げの頭に付ける言葉
export default function EquipCell({ item, stat, mark = null, markKind = null, picked = false, blocked = false, equipped = false, label = '', handlers = null }) {
  const Tag = handlers ? 'button' : 'div'
  return (
    <Tag
      className={`equip-cell elem-${item.element || 'none'}${picked ? ' picked' : ''}${blocked ? ' blocked' : ''}`}
      style={{ '--rarity': RARITIES[item.rarity].color }}
      aria-label={`${label}${displayName(item)}（${RARITIES[item.rarity].name}${equipped ? '・装備中' : ''}）`}
      aria-pressed={(handlers && picked) || undefined}
      {...handlers}
    >
      {mark && <span className={`equip-cell-mark${markKind ? ` ${markKind}` : ''}`}>{mark}</span>}
      {item.plus > 0 && <span className="equip-cell-plus">+{item.plus}</span>}
      <span className="equip-cell-icon">{itemIcon(item)}</span>
      <span className="equip-cell-stat">{stat}</span>
    </Tag>
  )
}
