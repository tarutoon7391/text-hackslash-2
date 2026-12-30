// 塔の前に立つ後ろ姿：今の職業と、連れている仲間（いなければ職業だけが真ん中に立つ）
// 職業の後ろ姿には、付けている装備が映る（武器を持つ・服が鎧の属性の色・アクセが宝石で浮かぶ。組み立ては systems/heroLook.js）
// 出発する時は、親の .setup に .departing が付いて、2人とも扉の中へ歩いていく（styles.css）
import { useMemo } from 'react'
import { buildHeroLook, cellsToRuns, HERO_SIZE } from '../../systems/heroLook.js'
import PixelSprite from '../battle/PixelSprite.jsx'

const toRects = (runs) => runs.map((r) => <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.width} height={1} fill={r.color} />)

// gear：付けている装備 {weapon, armor, accessory1, accessory2}。武器やアクセは 24×24 の枠の外にはみ出して描く
function JobBack({ jobId, gear }) {
  const look = useMemo(() => {
    const { cells, gems, shows } = buildHeroLook({ jobId, gear })
    return { body: cellsToRuns(cells), gems: cellsToRuns(gems), shows }
  }, [jobId, gear])
  const worn = Object.keys(look.shows).filter((key) => look.shows[key]).join(' ')
  return (
    <svg className="job-back" viewBox={`0 0 ${HERO_SIZE} ${HERO_SIZE}`} width={48} height={48} shapeRendering="crispEdges" data-gear={worn || undefined}>
      {toRects(look.body)}
      {look.gems.length > 0 && <g className="job-back-gems">{toRects(look.gems)}</g>}
    </svg>
  )
}

export default function LobbyParty({ jobId, partner = null, gear = null }) {
  return (
    <div className={`lobby-party${partner ? ' with-partner' : ''}`} aria-hidden="true">
      <span className="lobby-member hero"><JobBack jobId={jobId} gear={gear} /></span>
      {partner && (
        <span className="lobby-member partner">
          <PixelSprite enemyDef={{ sprite: partner.sprite, isBoss: partner.isBoss, variant: partner.variant }} element={partner.element} size={48} back />
        </span>
      )}
    </div>
  )
}
