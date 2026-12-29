// 塔の前に立つ後ろ姿：今の職業と、連れている仲間（いなければ職業だけが真ん中に立つ）
// 出発する時は、親の .setup に .departing が付いて、2人とも扉の中へ歩いていく（styles.css）
import { useMemo } from 'react'
import { JOB_BACK_COLORS, JOB_BACK_SPRITES } from '../../data/jobBacks.js'
import { buildSpriteRuns } from '../../data/enemySprites.js'
import PixelSprite from '../battle/PixelSprite.jsx'

function JobBack({ jobId }) {
  const runs = useMemo(() => buildSpriteRuns(JOB_BACK_SPRITES[jobId] || JOB_BACK_SPRITES.swordsman), [jobId])
  return (
    <svg className="job-back" viewBox="0 0 24 24" width={48} height={48} shapeRendering="crispEdges">
      {runs.map((r) => <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.width} height={1} fill={JOB_BACK_COLORS[r.ch]} />)}
    </svg>
  )
}

export default function LobbyParty({ jobId, partner = null }) {
  return (
    <div className={`lobby-party${partner ? ' with-partner' : ''}`} aria-hidden="true">
      <span className="lobby-member hero"><JobBack jobId={jobId} /></span>
      {partner && (
        <span className="lobby-member partner">
          <PixelSprite enemyDef={{ sprite: partner.sprite, isBoss: partner.isBoss, variant: partner.variant }} element={partner.element} size={48} back />
        </span>
      )}
    </div>
  )
}
