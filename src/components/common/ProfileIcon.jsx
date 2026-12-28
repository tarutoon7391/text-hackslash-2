// アカウントのアイコン（丸い枠の中に、名前の最初の1文字か、選んだモンスターのドット絵）
// icon：選んだモンスター（systems/profileIcon.js の形。null なら文字アイコン）
// name：アカウントの名前（ゲストは null → 「ゲ」）
// 枠の色：文字＝シアン／モンスター＝その属性の色／上位種＝暗い赤／レア個体＝金
import { ELEMENT_COLORS } from '../../data/colorPalette.js'
import { getVariantGlow } from '../../data/enemySprites.js'
import { iconLetter } from '../../systems/profileIcon.js'
import PixelSprite from '../battle/PixelSprite.jsx'

export default function ProfileIcon({ icon = null, name = null, size = 40 }) {
  const box = { width: size, height: size }
  if (!icon) {
    return (
      <span className="profile-icon letter" style={{ ...box, fontSize: Math.round(size * 0.5) }}>
        {iconLetter(name)}
      </span>
    )
  }
  const color = getVariantGlow(icon.variant) || ELEMENT_COLORS[icon.element] || ELEMENT_COLORS.none
  return (
    <span className={`profile-icon monster${icon.variant ? ` variant-${icon.variant}` : ''}`} style={{ ...box, borderColor: color }}>
      <PixelSprite enemyDef={{ isBoss: icon.isBoss, sprite: icon.sprite, variant: icon.variant }} element={icon.element} size={Math.round(size * 0.74)} />
    </span>
  )
}
