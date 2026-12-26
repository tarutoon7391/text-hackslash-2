// ドット絵スプライト：文字グリッドをSVGの四角形で描く（画像ファイル不要・拡大してもくっきり）
// 絵の大きさ（16×16／24×24）は絵のデータから読む。副色は種族データから、色違いは variant で指定する
import { ELEMENT_COLORS } from '../../data/colorPalette.js'
import {
  ENEMY_SPRITES, buildSpritePalette, buildSpriteRuns, getSpriteAccent, getSpriteSize, resolveSpriteKey,
} from '../../data/enemySprites.js'

export default function PixelSprite({ enemyDef, element, size = 128, variant = null }) {
  const spriteKey = resolveSpriteKey(enemyDef)
  const rows = ENEMY_SPRITES[spriteKey]
  const grid = getSpriteSize(rows)
  const palette = buildSpritePalette(ELEMENT_COLORS[element] || ELEMENT_COLORS.none, {
    accent: getSpriteAccent(spriteKey),
    variant: variant || enemyDef?.variant || null,
  })
  // 同じ色が横に続く部分は1つの四角形にまとめる
  const rects = buildSpriteRuns(rows).map((run) => (
    <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.width} height={1} fill={palette[run.ch]} />
  ))
  return (
    <svg
      className="pixel-sprite"
      viewBox={`0 0 ${grid} ${grid}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects}
    </svg>
  )
}
