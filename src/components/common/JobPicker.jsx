// 職業を選ぶカードの並び（装備タブの上と、初めて遊ぶ時のダンジョンタブで使う）
// compact：5つを横1列に詰める（使える武器種の行は出さない。装備タブ用）
import { JOBS, JOB_IDS } from '../../data/jobs.js'
import { WEAPON_TYPES } from '../../data/weaponTypes.js'

// その職業が使える武器種の名前（「剣・大剣」）
export function jobWeaponNames(job) {
  return job.equipableWeaponTypes.map((wt) => WEAPON_TYPES[wt].name).join('・')
}

export default function JobPicker({ jobId, jobLevels = {}, onSelectJob, compact = false }) {
  return (
    <div className={`job-grid${compact ? ' compact' : ''}`}>
      {JOB_IDS.map((id) => {
        const j = JOBS[id]
        return (
          <button
            key={id}
            className={`job-card ${id === jobId ? 'selected' : ''}`}
            onClick={() => onSelectJob(id)}
          >
            <span className="job-icon">{j.icon}</span>
            <span className="job-name">{j.name}</span>
            <span className="job-level">Lv{jobLevels[id]?.level || 1}</span>
            {!compact && <span className="job-weapons">{jobWeaponNames(j)}</span>}
          </button>
        )
      })}
    </div>
  )
}
