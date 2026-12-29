// ダンジョンタブの一番上の帯：ユーザー名／今の職業とレベル／次のレベルまでの経験値のゲージ
// 帯そのものが、アカウント画面（登録・ログイン・ログアウト・自己紹介・運営の欄）への入口になっている。
// 使えない時（準備中・確認中）は、押せないただの表示にする
import { JOBS } from '../../data/jobs.js'
import { expProgress } from '../../systems/progressState.js'

// 名前の所に出す文字
export function playerName(account) {
  if (account?.status === 'loggedIn') return account.name
  if (account?.status === 'checking') return '…' // ログイン中かどうかを確かめている間（一瞬）
  if (account?.status === 'unavailable') return 'オフライン' // 通信できない時。ログイン中の人に「ゲスト」と出して、アカウントが消えたと思わせない
  return 'ゲスト'
}

// 名前の横に赤い字で出す注意（保存できていない・セーブを選んでいない時だけ）
function warningOf(account) {
  if (account?.status !== 'loggedIn') return null
  if (account.sync === 'conflict') return 'セーブを選んでいない'
  if (account.sync === 'error') return '保存できていない'
  return null
}

export default function PlayerBar({ account = null, jobId, jobProgress, onOpenAccount }) {
  const job = JOBS[jobId]
  const { percent, isMax } = expProgress(jobProgress)
  const warning = warningOf(account)
  const body = (
    <>
      <span className="player-bar-row">
        <span className="player-bar-name">{playerName(account)}</span>
        {warning && <span className="player-bar-warning">{warning}</span>}
        <span className="player-bar-job">{job.icon} {job.name} <b>Lv{jobProgress.level}</b></span>
      </span>
      <span className="player-bar-row">
        <span className="player-bar-exp-label">EXP</span>
        <span className="player-bar-gauge"><span className="player-bar-fill" style={{ width: `${percent}%` }} /></span>
        <span className="player-bar-percent">{isMax ? 'MAX' : `${percent}%`}</span>
      </span>
    </>
  )
  const canOpen = account && (account.status === 'guest' || account.status === 'loggedIn')
  if (!canOpen) return <div className="player-bar">{body}</div>
  const label = `${playerName(account)}、${job.name} レベル${jobProgress.level}、${isMax ? '最大レベル' : `次のレベルまで${percent}パーセント`}${warning ? `、${warning}` : ''}。アカウントを開く`
  return <button className="player-bar" onClick={onOpenAccount} aria-label={label}>{body}</button>
}
