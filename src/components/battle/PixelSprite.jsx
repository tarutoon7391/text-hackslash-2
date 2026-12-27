// ドット絵スプライト：文字グリッドをSVGの四角形で描く（画像ファイル不要・拡大してもくっきり）
// 絵の大きさ（16×16／24×24）は絵のデータから読む。副色は種族データから、色違いは variant で指定する
import { ELEMENT_COLORS } from '../../data/colorPalette.js'
import {
  ENEMY_SPRITES, buildSpritePalette, buildSpriteRuns, getIdleFrame, getSpriteAccent, getSpriteSize, resolveSpriteKey,
} from '../../data/enemySprites.js'

// idle：待機アニメを動かすか（戦闘画面の敵だけ true）。2コマ目がある絵（今はボス）は、2コマを交互に出す
export default function PixelSprite({ enemyDef, element, size = 128, variant = null, idle = false }) {
  const spriteKey = resolveSpriteKey(enemyDef)
  const rows = ENEMY_SPRITES[spriteKey]
  const grid = getSpriteSize(rows)
  const palette = buildSpritePalette(ELEMENT_COLORS[element] || ELEMENT_COLORS.none, {
    accent: getSpriteAccent(spriteKey),
    variant: variant || enemyDef?.variant || null,
  })
  // 同じ色が横に続く部分は1つの四角形にまとめる
  const toRects = (frameRows) => buildSpriteRuns(frameRows).map((run) => (
    <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.width} height={1} fill={palette[run.ch]} />
  ))
  const rects = toRects(rows)
  // 待機アニメの2コマ目（無い絵・1コマ目が描き直されて合わなくなった絵は null → 1コマだけ）
  const idleRows = idle ? getIdleFrame(spriteKey) : null
  return (
    <svg
      className={idleRows ? 'pixel-sprite idle-anim' : 'pixel-sprite'}
      viewBox={`0 0 ${grid} ${grid}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* 2コマある時は両方描いておき、CSSで交互に見せる（styles.css の idleFrameA / idleFrameB） */}
      {idleRows ? (
        <>
          <g className="idle-a">{rects}</g>
          <g className="idle-b">{toRects(idleRows)}</g>
        </>
      ) : rects}
    </svg>
  )
}
