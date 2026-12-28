// ランキング画面：最高到達階と最大レベルを、アカウントを登録した人どうしでくらべる
// - 入口は拠点の左上のトロフィー。上のボタンで2つのランキングを切り替える
// - のるのは登録した人だけ（ゲストのセーブは端末の中だけにあるので、サーバーからは分からない）。見るだけなら誰でもできる
// - 最大レベル＝5つの職業のうち、一番高いレベル（その職業のアイコンも出す）
// - 行（アイコン・名前）を押すと、その人のプロフィール（ProfileScreen.jsx）が重なって開く（閉じると、見ていた一覧の場所にそのまま戻る）
// - 自分の記録は一覧の上にいつも出す。画面全体は動かさず、一覧の枠の中だけが縦に動く
import { useEffect, useState } from 'react'
import { createAccountApi } from '../systems/accountApi.js'
import { rankingIcon, topJobOf } from '../systems/rankingRecord.js'
import { RANKING_BOARDS, RANKING_BOARD_IDS, RANKING_LIMIT } from '../data/rankingConfig.js'
import { JOBS } from '../data/jobs.js'
import ProfileIcon from '../components/common/ProfileIcon.jsx'

const api = createAccountApi()

function RankingValue({ board, value, jobId }) {
  if (board === 'floor') return <span className="ranking-value"><b>{value}</b>階</span>
  return (
    <span className="ranking-value">
      {JOBS[jobId] && <span className="ranking-job">{JOBS[jobId].icon} {JOBS[jobId].name}</span>}
      Lv<b>{value}</b>
    </span>
  )
}

// 1人ぶんの行。アイコンだけだと小さくて押しにくいので、行のどこを押してもプロフィールが開く
function RankingRow({ board, row, onOpenProfile }) {
  return (
    <li>
      <button
        type="button" className={`ranking-row ${row.me ? 'me' : ''} ${row.rank <= 3 ? `top-${row.rank}` : ''}`}
        aria-label={`${row.rank}位 ${row.name} のプロフィール`} onClick={() => onOpenProfile(row.id)}
      >
        <span className="ranking-rank">{row.rank}</span>
        <ProfileIcon icon={rankingIcon(row.icon)} name={row.name} size={32} />
        <span className="ranking-name">{row.name}</span>
        <RankingValue board={board} value={row.value} jobId={row.jobId} />
      </button>
    </li>
  )
}

// 見た目だけ（通信はしない。描画テストからも使う）
//   status：loading | ready | error／boards：サーバーの答え（{ floor: { top, me }, level: { top, me } }）
export function RankingView({ status, boards = null, account, deepestFloor = 1, jobLevels = {}, profileIcon = null, initialBoard = 'floor', onBack, onRetry, onOpenAccount, onOpenProfile }) {
  const [board, setBoard] = useState(initialBoard)
  const loggedIn = account?.status === 'loggedIn'
  const current = boards?.[board]
  const rows = current?.top || []
  // 自分の記録：順位が付いていればサーバーの数字（一覧と同じもの）、まだならこの端末の数字
  const ranked = loggedIn ? current?.me : null
  const MineBox = ranked ? 'button' : 'div' // 順位が付いていれば、押すと自分のプロフィールが開く
  const localJob = topJobOf(jobLevels)
  const mine = ranked || (board === 'floor'
    ? { value: deepestFloor, jobId: null }
    : { value: localJob.level, jobId: localJob.jobId })

  return (
    <div className="equip-screen">
      <div className="equip-header">
        <button className="dict-back" onClick={onBack}>← 拠点</button>
        <span className="dict-title">🏆 ランキング</span>
      </div>
      <div className="ranking-body">
        <div className="equip-tabs ranking-tabs">
          {RANKING_BOARD_IDS.map((id) => (
            <button key={id} type="button" className={`equip-tab ${board === id ? 'selected' : ''}`} aria-pressed={board === id} onClick={() => setBoard(id)}>
              {RANKING_BOARDS[id].label}
            </button>
          ))}
        </div>

        <MineBox className="ranking-mine" {...(ranked ? { type: 'button', 'aria-label': '自分のプロフィール', onClick: () => onOpenProfile(ranked.id) } : {})}>
          <ProfileIcon icon={profileIcon} name={loggedIn ? account.name : null} size={40} />
          <div className="ranking-mine-text">
            <span className="ranking-mine-label">自分の記録</span>
            <span className="ranking-mine-rank">{ranked ? `${ranked.rank}位` : loggedIn ? '順位はまだ無い' : 'ゲスト（順位なし）'}</span>
          </div>
          <RankingValue board={board} value={mine.value} jobId={mine.jobId} />
        </MineBox>
        {!loggedIn && (
          <button type="button" className="select-btn ranking-join" onClick={onOpenAccount}>登録・ログインするとランキングにのる</button>
        )}

        {status === 'loading' && <div className="ranking-note">読みこみ中…</div>}
        {status === 'error' && (
          <div className="ranking-note">
            ランキングを読みこめなかった
            <button type="button" className="select-btn" onClick={onRetry}>もう一度</button>
          </div>
        )}
        {status === 'ready' && rows.length === 0 && <div className="ranking-note">まだ誰ものっていない</div>}
        {status === 'ready' && rows.length > 0 && (
          <ol className="ranking-list" key={board}>
            {rows.map((row) => <RankingRow key={row.id} board={board} row={row} onOpenProfile={onOpenProfile} />)}
            {rows.length >= RANKING_LIMIT && <li className="ranking-more">{RANKING_LIMIT}位まで表示</li>}
          </ol>
        )}
      </div>
    </div>
  )
}

export default function RankingScreen({ account, ...props }) {
  const [state, setState] = useState({ status: 'loading', boards: null })
  const [attempt, setAttempt] = useState(0)

  // 開いた時と、自分のセーブがアカウントに保存された時に取り直す（取り直している間は前の一覧を出したまま）
  useEffect(() => {
    let alive = true
    api.ranking().then((res) => {
      if (!alive) return
      if (res.ok && res.body?.boards) setState({ status: 'ready', boards: res.body.boards })
      else setState((prev) => (prev.boards ? prev : { status: 'error', boards: null }))
    })
    return () => {
      alive = false
    }
  }, [attempt, account?.status, account?.savedAt])

  const retry = () => {
    setState({ status: 'loading', boards: null })
    setAttempt((n) => n + 1)
  }
  return <RankingView {...props} {...state} account={account} onRetry={retry} />
}
