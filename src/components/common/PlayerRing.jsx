// ダンジョンタブの丸枠：アカウントのアイコンと同じもの（選んだモンスターの絵か、名前の最初の1文字）と、今の職業のレベル
// 絵と枠の色はアイコン（ProfileIcon.jsx）と同じ。下にレベルの札が重なるので、中身は少し上に寄せる
import { ELEMENT_COLORS } from '../../data/colorPalette.js'
import { getVariantGlow } from '../../data/enemySprites.js'
import { iconLetter } from '../../systems/profileIcon.js'
import PixelSprite from '../battle/PixelSprite.jsx'

export default function PlayerRing({ icon = null, name = null, level }) {
  const color = icon ? getVariantGlow(icon.variant) || ELEMENT_COLORS[icon.element] || ELEMENT_COLORS.none : undefined
  return (
    <span className={`player-ring ${icon ? 'monster' : 'letter'}`} style={color ? { borderColor: color } : undefined}>
      {icon
        ? <PixelSprite enemyDef={{ isBoss: icon.isBoss, sprite: icon.sprite, variant: icon.variant }} element={icon.element} size={44} />
        : <span className="player-ring-letter">{iconLetter(name)}</span>}
      <span className="player-ring-level">Lv{level}</span>
    </span>
  )
}
