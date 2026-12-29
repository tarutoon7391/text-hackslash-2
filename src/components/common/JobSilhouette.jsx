// 職業の人かげ（1色のドット絵）。色は文字色（currentColor）
import { JOBS } from '../../data/jobs.js'
import { JOB_SILHOUETTES, SILHOUETTE_SIZE } from '../../data/jobSilhouettes.js'

export default function JobSilhouette({ jobId }) {
  const rects = JOB_SILHOUETTES[jobId]
  if (!rects) return <span className="job-silhouette">{JOBS[jobId]?.icon}</span>
  return (
    <svg className="job-silhouette" viewBox={`0 0 ${SILHOUETTE_SIZE} ${SILHOUETTE_SIZE}`} shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d={rects.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('')} />
    </svg>
  )
}
