// フレンド画面：自分のフレンドコード・コードで登録・届いた申請・フレンドの一覧・送った申請
// - 入口はアカウント画面の「フレンド」。登録した人だけが使える（ゲストには登録への案内を出す）
// - フレンドになる道は2つ：
//     1. 相手のフレンドコードを入れる（コードは本人が教えた物なので、その場でフレンドになる）
//     2. ランキングからプロフィールを開いて申請する（相手が受けるとフレンドになる）
// - 一覧の行を押すと、その人のプロフィール（ProfileScreen.jsx）が重なって開く。フレンドをやめるのはプロフィールから
// - 画面全体は動かさず、中身の枠だけが縦に動く
import { useEffect, useState } from 'react'
import { accountErrorText, createAccountApi } from '../systems/accountApi.js'
import { rankingIcon } from '../systems/rankingRecord.js'
import { FRIEND_MAX } from '../data/friendConfig.js'
import { JOBS } from '../data/jobs.js'
import ProfileIcon from '../components/common/ProfileIcon.jsx'
import './friends.css'

const api = createAccountApi()

// サーバーの答えを、画面に出せる形にそろえる（おかしな値が来ても画面を壊さない）
const cardList = (list) => (Array.isArray(list) ? list : [])
  .filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && typeof c.name === 'string')
const num = (v) => (Number.isFinite(v) ? v : null)

// 1人ぶんの中身（アイコン・名前・到達階・最大レベル）
function CardBody({ card }) {
  const floor = num(card.floor)
  const level = num(card.level)
  const job = typeof card.jobId === 'string' && Object.hasOwn(JOBS, card.jobId) ? JOBS[card.jobId] : null
  return (
    <>
      <ProfileIcon icon={rankingIcon(card.icon)} name={card.name} size={36} />
      <span className="ranking-name">{card.name}</span>
      {floor == null ? (
        <span className="ranking-value friend-norecord">まだ記録なし</span>
      ) : (
        <span className="ranking-value friend-value">
          <span><b>{floor}</b>階</span>
          {level != null && <span>{job && <span className="ranking-job">{job.icon}</span>}Lv<b>{level}</b></span>}
        </span>
      )}
    </>
  )
}

// アカウント画面に置く入口（incoming：届いている申請の数。分かっていれば付ける）
export function FriendEntry({ onOpen, incoming = 0 }) {
  return (
    <button type="button" className="select-btn friend-entry" onClick={onOpen}>
      <span className="friend-entry-main">👥 フレンド</span>
      {incoming > 0 && <span className="friend-badge">申請 {incoming}件</span>}
      <span className="friend-entry-arrow" aria-hidden="true">▸</span>
    </button>
  )
}

// 入口を出す時に、届いている申請の数を取ってくる版（取れなくても入口はそのまま使える）
export function FriendEntryLive({ onOpen }) {
  const [incoming, setIncoming] = useState(0)
  useEffect(() => {
    let alive = true
    api.friends().then((res) => {
      if (alive && res.ok) setIncoming(cardList(res.body?.incoming).length)
    })
    return () => {
      alive = false
    }
  }, [])
  return <FriendEntry onOpen={onOpen} incoming={incoming} />
}

// 見た目だけ（通信はしない。描画テストからも使う）
//   status：loading | ready | error／data：サーバーの答え（{ code, max, friends, incoming, outgoing }）
//   busy：通信中（ボタンを押せなくする）／error：直近のエラーコード／notice：うまくいった時のひとこと
//   onSubmitCode(code)：コードで登録。うまくいったら true を返す（入力欄を空にする）
export function FriendView({
  status, data = null, account, busy = false, error = null, notice = null,
  onBack, onRetry, onOpenProfile, onOpenRanking, onOpenAccount, onSubmitCode, onAccept, onDecline, onCancel,
}) {
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)
  const loggedIn = account?.status === 'loggedIn'
  const friends = cardList(data?.friends)
  const incoming = cardList(data?.incoming)
  const outgoing = cardList(data?.outgoing)
  const max = num(data?.max) || FRIEND_MAX
  const myCode = typeof data?.code === 'string' ? data.code : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(myCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // コピーできない端末では、コードを長押しして選んでもらう（.friend-code は全部選べるようにしてある）
    }
  }
  const submit = async (ev) => {
    ev.preventDefault()
    if (busy || !code.trim()) return
    if (await onSubmitCode?.(code)) setCode('')
  }

  return (
    <div className="equip-screen friend-screen">
      <div className="equip-header">
        <button className="dict-back" onClick={onBack}>← 戻る</button>
        <span className="dict-title">👥 フレンド</span>
      </div>
      <div className="equip-body">
        {!loggedIn && (
          <>
            <div className="ranking-note">登録・ログインするとフレンドを作れる</div>
            <button type="button" className="select-btn ranking-join" onClick={onOpenAccount}>登録・ログインする</button>
          </>
        )}
        {loggedIn && status === 'loading' && <div className="ranking-note">読みこみ中…</div>}
        {loggedIn && status === 'error' && (
          <div className="ranking-note">
            フレンドを読みこめなかった
            <button type="button" className="select-btn" onClick={onRetry}>もう一度</button>
          </div>
        )}
        {loggedIn && status === 'ready' && (
          <>
            <div className="friend-code-card">
              <div className="friend-code-label">自分のフレンドコード</div>
              <div className="friend-code">{myCode || '----'}</div>
              <div className="friend-code-foot">
                <span className="account-sub">このコードを教えると、相手がフレンドに登録できる</span>
                {myCode && <button type="button" className="friend-copy" onClick={copy}>{copied ? 'コピーした' : 'コピー'}</button>}
              </div>
            </div>

            <form className="friend-code-form" onSubmit={submit}>
              <label className="account-field friend-code-field">
                <span className="account-label">相手のフレンドコードで登録</span>
                <input
                  className="account-input" type="text" name="friend-code" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                  placeholder="ABCD-EFGH" maxLength={16} value={code} onChange={(ev) => setCode(ev.target.value)}
                />
              </label>
              <button type="submit" className="select-btn friend-submit" disabled={busy || !code.trim()}>{busy ? '通信中…' : '登録する'}</button>
            </form>
            {error && <div className="account-error" role="alert">{accountErrorText(error)}</div>}
            {notice && <div className="friend-notice" role="status">{notice}</div>}

            {incoming.length > 0 && (
              <>
                <h2 className="section-label">届いた申請<span className="friend-count">{incoming.length}件</span></h2>
                <ul className="friend-list">
                  {incoming.map((card) => (
                    <li key={card.id} className="friend-request">
                      <button type="button" className="ranking-row friend-row" aria-label={`${card.name} のプロフィール`} onClick={() => onOpenProfile(card.id)}>
                        <CardBody card={card} />
                      </button>
                      <div className="join-actions">
                        <button type="button" className="select-btn cancel" disabled={busy} onClick={() => onDecline(card)}>断る</button>
                        <button type="button" className="select-btn friend-yes" disabled={busy} onClick={() => onAccept(card)}>フレンドになる</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h2 className="section-label">フレンド<span className="friend-count">{friends.length} / {max}</span></h2>
            {friends.length === 0 ? (
              <div className="equip-hint">まだフレンドがいない。上にコードを入れるか、ランキングから気になる人のプロフィールを開いて申請しよう</div>
            ) : (
              <ul className="friend-list">
                {friends.map((card) => (
                  <li key={card.id}>
                    <button type="button" className="ranking-row friend-row" aria-label={`${card.name} のプロフィール`} onClick={() => onOpenProfile(card.id)}>
                      <CardBody card={card} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="select-btn friend-find" onClick={onOpenRanking}>🏆 ランキングから探す</button>

            {outgoing.length > 0 && (
              <>
                <h2 className="section-label">送った申請（返事待ち）<span className="friend-count">{outgoing.length}件</span></h2>
                <ul className="friend-list">
                  {outgoing.map((card) => (
                    <li key={card.id} className="friend-waiting">
                      <button type="button" className="ranking-row friend-row" aria-label={`${card.name} のプロフィール`} onClick={() => onOpenProfile(card.id)}>
                        <CardBody card={card} />
                      </button>
                      <button type="button" className="select-btn cancel friend-cancel" disabled={busy} onClick={() => onCancel(card)}>取り消す</button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// version：ほかの画面（プロフィール）でフレンドが変わった時に増える数。変わったら取り直す
export default function FriendScreen({ account, version = 0, ...props }) {
  const [state, setState] = useState({ status: 'loading', data: null })
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const loggedIn = account?.status === 'loggedIn'

  // 開いた時・何かした後・プロフィールで変わった後に取り直す（取り直している間は前の一覧を出したまま）
  useEffect(() => {
    if (!loggedIn) return undefined
    let alive = true
    api.friends().then((res) => {
      if (!alive) return
      if (res.ok && res.body) setState({ status: 'ready', data: res.body })
      else setState((prev) => (prev.data ? prev : { status: 'error', data: null }))
    })
    return () => {
      alive = false
    }
  }, [loggedIn, attempt, version])

  const reload = () => setAttempt((n) => n + 1)
  const retry = () => {
    setState({ status: 'loading', data: null })
    reload()
  }
  // 1つの操作：通信して、うまくいけばひとこと出し、どちらにしても一覧を取り直す
  const act = async (call, okText) => {
    if (busy) return false
    setBusy(true)
    setError(null)
    setNotice(null)
    const res = await call()
    setBusy(false)
    if (res.ok) setNotice(okText(res))
    else {
      setError(res.body?.error || 'network')
      if (res.status === 401) account?.controller?.retry?.() // ログインが切れていた：アカウントの状態を確かめ直す
    }
    reload()
    return res.ok
  }

  return (
    <FriendView
      {...props} {...state} account={account} busy={busy} error={error} notice={notice} onRetry={retry}
      onSubmitCode={(code) => act(() => api.friendByCode(code), (res) => `${res.body?.friend?.name || '相手'} とフレンドになった！`)}
      onAccept={(card) => act(() => api.friendAccept(card.id), () => `${card.name} とフレンドになった！`)}
      onDecline={(card) => act(() => api.friendDecline(card.id), () => `${card.name} の申請を断った`)}
      onCancel={(card) => act(() => api.friendCancel(card.id), () => `${card.name} への申請を取り消した`)}
    />
  )
}
