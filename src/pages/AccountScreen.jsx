// アカウント画面：新規登録・ログイン・ログアウトと、セーブの保存状況
// - 登録しなくても今まで通り遊べる（セーブはこの端末の中）。登録すると、ほかの端末でも続きから遊べる
// - 「どっちのセーブ？」の選択は SaveConflictDialog（拠点の画面に重ねて出す）
import { useState } from 'react'
import { accountErrorText } from '../systems/accountApi.js'

const pad = (n) => String(n).padStart(2, '0')
export function formatSavedAt(ms) {
  if (!ms) return ''
  const d = new Date(ms)
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 保存状況の1行
export function syncLabel(account) {
  if (account.sync === 'saving') return 'アカウントに保存中…'
  if (account.sync === 'loading') return 'アカウントのセーブを読みこみ中…'
  if (account.sync === 'conflict') return 'どちらのセーブを使うか、まだ決まっていない'
  if (account.sync === 'error') return `保存できていない（${accountErrorText(account.error)}）`
  if (account.sync === 'saved') return account.savedAt ? `アカウントに保存済み（${formatSavedAt(account.savedAt)}）` : 'アカウントに保存済み'
  return ''
}

function EntryForm({ account }) {
  const [mode, setMode] = useState('register') // register | login
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [localError, setLocalError] = useState(null)
  const isRegister = mode === 'register'

  const switchMode = (next) => {
    setMode(next)
    setLocalError(null)
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (account.busy) return
    setLocalError(null)
    if (isRegister && password !== confirm) {
      setLocalError('password_mismatch')
      return
    }
    const result = isRegister
      ? await account.controller.register(name, password)
      : await account.controller.login(name, password)
    if (result.ok) {
      setPassword('')
      setConfirm('')
    }
  }

  const errorCode = localError || account.error

  return (
    <>
      <div className="equip-tabs account-tabs">
        <button type="button" className={`equip-tab ${isRegister ? 'selected' : ''}`} onClick={() => switchMode('register')}>新規登録</button>
        <button type="button" className={`equip-tab ${!isRegister ? 'selected' : ''}`} onClick={() => switchMode('login')}>ログイン</button>
      </div>
      <form className="account-form" onSubmit={submit}>
        <label className="account-field">
          <span className="account-label">名前{isRegister && '（2〜12文字）'}</span>
          <input
            className="account-input" type="text" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
            maxLength={24} value={name} onChange={(ev) => setName(ev.target.value)} required
          />
        </label>
        <label className="account-field">
          <span className="account-label">パスワード{isRegister && '（8文字以上）'}</span>
          <input
            className="account-input" type="password" name="password" autoComplete={isRegister ? 'new-password' : 'current-password'}
            maxLength={72} value={password} onChange={(ev) => setPassword(ev.target.value)} required
          />
        </label>
        {isRegister && (
          <label className="account-field">
            <span className="account-label">パスワード（確認）</span>
            <input
              className="account-input" type="password" name="password-confirm" autoComplete="new-password"
              maxLength={72} value={confirm} onChange={(ev) => setConfirm(ev.target.value)} required
            />
          </label>
        )}
        {errorCode && <div className="account-error">{accountErrorText(errorCode)}</div>}
        <button type="submit" className="start-btn account-submit" disabled={account.busy}>
          {account.busy ? '通信中…' : isRegister ? 'この内容で登録する' : 'ログインする'}
        </button>
      </form>
      <div className="equip-hint">
        {isRegister ? (
          <>
            登録すると、今のセーブがそのままアカウントに保存されて、ほかの端末でもログインすれば続きから遊べる。
            <br />
            メールの登録は無いので、パスワードを忘れると戻せない。忘れないように控えておこう。
          </>
        ) : (
          <>ログインすると、アカウントのセーブで続きから遊べる。この端末にもセーブがある時は、どちらを使うか選べる。</>
        )}
      </div>
    </>
  )
}

function LoggedIn({ account }) {
  const [confirming, setConfirming] = useState(false)
  const canRetry = account.sync === 'error'
  return (
    <>
      <div className="account-card">
        <div className="account-name">{account.name}</div>
        <div className="account-sub">でログイン中</div>
        <div className={`account-sync ${account.sync === 'error' || account.sync === 'conflict' ? 'warn' : ''}`}>{syncLabel(account)}</div>
        {canRetry && <button type="button" className="select-btn account-retry" onClick={() => account.controller.retry()}>もう一度保存を試す</button>}
        {account.sync === 'conflict' && (
          <button type="button" className="select-btn account-retry" onClick={() => account.controller.showConflict()}>どちらのセーブを使うか選ぶ</button>
        )}
      </div>
      <div className="equip-hint">
        セーブは遊ぶたびに自動でアカウントへ保存される。ほかの端末でも、同じ名前とパスワードでログインすれば続きから遊べる。
      </div>
      {!confirming ? (
        <button type="button" className="select-btn cancel" disabled={account.busy} onClick={() => setConfirming(true)}>ログアウト</button>
      ) : (
        <div className="account-card">
          <div className="account-sub">ログアウトする？ この端末のセーブは残るので、そのまま遊べる。</div>
          <div className="join-actions">
            <button type="button" className="select-btn cancel" disabled={account.busy} onClick={() => setConfirming(false)}>やめる</button>
            <button
              type="button" className="select-btn cancel" disabled={account.busy}
              onClick={async () => {
                await account.controller.logout()
                setConfirming(false)
              }}
            >
              {account.busy ? '通信中…' : 'ログアウトする'}
            </button>
          </div>
          {account.error && <div className="account-error">{accountErrorText(account.error)}</div>}
        </div>
      )}
    </>
  )
}

export default function AccountScreen({ account, onBack }) {
  return (
    <div className="equip-screen">
      <div className="equip-header">
        <button className="dict-back" onClick={onBack}>← 拠点</button>
        <span className="dict-title">アカウント</span>
      </div>
      <div className="equip-body">
        {account.status === 'loggedIn' && <LoggedIn account={account} />}
        {account.status === 'guest' && <EntryForm account={account} />}
        {account.status === 'checking' && <div className="equip-hint">確認中…</div>}
        {account.status === 'unavailable' && (
          <div className="equip-hint">
            {account.error === 'network' ? '通信できないので、アカウントは今は使えない。' : 'アカウント機能は準備中。'}
            セーブはこの端末に保存されているので、そのまま遊べる。
          </div>
        )}
      </div>
    </div>
  )
}

// 「どっちのセーブ？」：アカウントのセーブと、この端末のセーブが食い違っている時に出す
// どちらかを選ぶまで、アカウントへの自動保存は止まっている（端末の中には今まで通り保存される）
function SaveSummary({ title, summary, note }) {
  return (
    <div className="account-save-card">
      <div className="account-save-title">{title}</div>
      <div className="bestiary-rows">
        <div className="bestiary-row"><span>到達チェックポイント</span><span>{summary.deepestFloor}階</span></div>
        <div className="bestiary-row"><span>一番高い職業レベル</span><span>Lv{summary.topJobLevel}</span></div>
        <div className="bestiary-row"><span>装備</span><span>{summary.itemCount}個</span></div>
        <div className="bestiary-row"><span>仲間</span><span>{summary.monsterCount}体</span></div>
        <div className="bestiary-row"><span>図鑑（倒した種族）</span><span>{summary.defeatedSpecies}種</span></div>
      </div>
      {note && <div className="account-sub">{note}</div>}
    </div>
  )
}

export function SaveConflictDialog({ account }) {
  const [pick, setPick] = useState(null) // 確認中の選択：'server' | 'local'
  const { conflict, controller } = account
  if (account.sync !== 'conflict' || !conflict || account.conflictHidden) return null
  return (
    <div className="popup-overlay">
      <div className="skill-popup account-conflict">
        <div className="popup-name">どっちのセーブで続ける？</div>
        <div className="popup-desc">アカウントのセーブと、この端末のセーブの中身が違っている。選ばなかったほうは消える。</div>
        <SaveSummary title="アカウントのセーブ" summary={conflict.server} note={conflict.serverUpdatedAt ? `最後の保存：${formatSavedAt(conflict.serverUpdatedAt)}` : null} />
        <SaveSummary title="この端末のセーブ" summary={conflict.local} />
        {pick == null ? (
          <>
            <button type="button" className="select-btn" onClick={() => setPick('server')}>アカウントのセーブで続ける</button>
            <button type="button" className="select-btn" onClick={() => setPick('local')}>この端末のセーブで続ける</button>
            <button type="button" className="select-btn cancel" onClick={() => controller.hideConflict()}>あとで決める</button>
          </>
        ) : (
          <>
            <div className="account-error">
              {pick === 'server'
                ? 'この端末のセーブを消して、アカウントのセーブに入れ替える。元には戻せない。'
                : 'アカウントのセーブを、この端末のセーブで上書きする。元には戻せない。'}
            </div>
            <div className="join-actions">
              <button type="button" className="select-btn cancel" onClick={() => setPick(null)}>やめる</button>
              <button
                type="button" className="select-btn"
                onClick={() => {
                  const choice = pick
                  setPick(null)
                  controller.resolveConflict(choice)
                }}
              >
                {pick === 'server' ? '入れ替える' : '上書きする'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
