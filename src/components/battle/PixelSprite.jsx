// ドット絵スプライト：文字グリッドをSVGの四角形で描く（画像ファイル不要・拡大してもくっきり）
// 絵の大きさ（16×16／24×24）は絵のデータから読む。副色は種族データから、色違いは variant で指定する
// 色違い（上位種・レア個体）は、絵のデータはそのままで、ここで色・まわりの光・きらめきを足す
import { ELEMENT_COLORS } from '../../data/colorPalette.js'
import {
  ENEMY_SPRITES, buildSparkles, buildSpritePalette, buildSpriteRuns, getIdleFrame, getSpriteAccent, getSpriteSize, getVariantGlow, resolveSpriteKey,
} from '../../data/enemySprites.js'
import { FORM_GRID, getEvolvedAccent, getEvolvedSprite } from '../../data/evolvedSprites.js'

// きらめきを出す最小の表示サイズ（小さいアイコンでは出さない。白い点がごみに見えるため）
const SPARKLE_MIN_SIZE = 48

// idle：待機アニメを動かすか（戦闘画面の敵だけ true）。2コマ目がある絵（今はボス）は、2コマを交互に出す
// form：進化の形態（1＝元の絵／2・3＝進化した絵）。1マスの大きさは変えないので、進化した絵はマスが増えたぶん少し大きく出る
export default function PixelSprite({ enemyDef, element, size: baseSize = 128, variant = null, idle = false, form = null }) {
  const spriteKey = resolveSpriteKey(enemyDef)
  const evolvedRows = getEvolvedSprite(spriteKey, form ?? enemyDef?.form ?? 1)
  const rows = evolvedRows || ENEMY_SPRITES[spriteKey]
  const grid = getSpriteSize(rows)
  const size = evolvedRows ? Math.round((baseSize * grid) / FORM_GRID[1]) : baseSize
  const variantId = variant || enemyDef?.variant || null
  const palette = buildSpritePalette(ELEMENT_COLORS[element] || ELEMENT_COLORS.none, {
    accent: getSpriteAccent(spriteKey) || (evolvedRows ? getEvolvedAccent(spriteKey) : null),
    variant: variantId,
  })
  // 同じ色が横に続く部分は1つの四角形にまとめる
  const toRects = (frameRows) => buildSpriteRuns(frameRows).map((run) => (
    <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.width} height={1} fill={palette[run.ch]} />
  ))
  const rects = toRects(rows)
  // 待機アニメの2コマ目（無い絵・1コマ目が描き直されて合わなくなった絵は null → 1コマだけ）
  const idleRows = idle && !evolvedRows ? getIdleFrame(spriteKey) : null
  // 色違いのまわりの光（黒い背景でも輪郭が沈まないように、いつもの影の代わりに色つきの光にする）
  const glow = getVariantGlow(variantId)
  // きらめき（レア個体だけ）：白い十字と点が、ずれたタイミングで点滅する
  const sparkles = size >= SPARKLE_MIN_SIZE ? buildSparkles(rows, variantId) : []
  return (
    <svg
      className={`pixel-sprite${glow ? ' variant' : ''}${idleRows ? ' idle-anim' : ''}`}
      viewBox={`0 0 ${grid} ${grid}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={glow ? { filter: `drop-shadow(0 0 ${size >= SPARKLE_MIN_SIZE ? 6 : 2}px ${glow})` } : undefined}
    >
      {/* 2コマある時は両方描いておき、CSSで交互に見せる（styles.css の idleFrameA / idleFrameB） */}
      {idleRows ? (
        <>
          <g className="idle-a">{rects}</g>
          <g className="idle-b">{toRects(idleRows)}</g>
        </>
      ) : rects}
      {sparkles.map((sp, i) => (
        <g key={`sparkle-${i}`} className="sprite-sparkle" style={{ animationDelay: `${i * 0.45}s` }}>
          {sp.cells.map(([dx, dy, alpha]) => (
            <rect key={`${dx}-${dy}`} x={sp.x + dx} y={sp.y + dy} width={1} height={1} fill="#ffffff" opacity={alpha} />
          ))}
        </g>
      ))}
    </svg>
  )
}
