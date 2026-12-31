// アカウント画面：アイコン選び・新規登録・ログイン・ログアウトと、セーブの保存状況
// - アイコン：最初は名前の最初の1文字。仲間にしたことのあるモンスター（色違いも）から選べる。ゲストでも選べる
// - パスワードを忘れた時：登録の時に選んだ秘密の質問に答えるか、運営が出す再設定コードで、新しいパスワードにできる
// - 登録しなくても今まで通り遊べる（セーブはこの端末の中）。登録すると、ほかの端末でも続きから遊べる
// - 「どっちのセーブ？」の選択は SaveConflictDialog（拠点の画面に重ねて出す）
// - ログイン中は「フレンド」の入口が出る（onOpenFriends を渡した時だけ。フレンド画面は FriendScreen.jsx）
import { useState } from 'react'
import { accountErrorText } from '../systems/accountApi.js'
import { SECRET_QUESTIONS, SECRET_QUESTION_IDS, secretQuestionText } from '../data/secretQuestions.js'
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { COMMENT_MAX, DEFAULT_COMMENT } from '../data/profileConfig.js'
import { cleanComment, commentLength } from '../systems/profileData.js'
import { iconKey } from '../systems/profileIcon.js'
import ProfileIcon from '../components/common/ProfileIcon.jsx'
import { FriendEntryLive } from './FriendScreen.jsx'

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

// 秘密の質問を選ぶ欄と、答えの欄（登録の時と、ログイン中の設定・変更で使う）
function SecretFields({ question, onQuestion, answer, onAnswer }) {
  return (
    <>
      <label className="account-field">
        <span className="account-label">秘密の質問（パスワードを忘れた時に使う）</span>
        <select className="account-input" name="secret-question" value={question} onChange={(ev) => onQuestion(ev.target.value)} required>
          <option value="">質問を選ぶ</option>
          {SECRET_QUESTION_IDS.map((id) => (
            <option key={id} value={id}>{SECRET_QUESTIONS[id]}</option>
          ))}
        </select>
      </label>
      <label className="account-field">
        <span className="account-label">質問の答え</span>
        <input
          className="account-input" type="text" name="secret-answer" autoComplete="off" autoCapitalize="none" spellCheck={false}
          maxLength={40} value={answer} onChange={(ev) => onAnswer(ev.target.value)} required
        />
      </label>
    </>
  )
}

// 新しいパスワードと確認の欄
function NewPasswordFields({ label, password, onPassword, confirm, onConfirm }) {
  return (
    <>
      <label className="account-field">
        <span className="account-label">{label}（8文字以上）</span>
        <input
          className="account-input" type="password" name="password" autoComplete="new-password"
          maxLength={72} value={password} onChange={(ev) => onPassword(ev.target.value)} required
        />
      </label>
      <label className="account-field">
        <span className="account-label">{label}（確認）</span>
        <input
          className="account-input" type="password" name="password-confirm" autoComplete="new-password"
          maxLength={72} value={confirm} onChange={(ev) => onConfirm(ev.target.value)} required
        />
      </label>
    </>
  )
}

function NameField({ label = '名前', name, onName }) {
  return (
    <label className="account-field">
      <span className="account-label">{label}</span>
      <input
        className="account-input" type="text" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
        maxLength={24} value={name} onChange={(ev) => onName(ev.target.value)} required
      />
    </label>
  )
}

// パスワードを忘れた時：名前 → 自分で選んだ秘密の質問に答える（または運営からもらった再設定コード）→ 新しいパスワード
function RecoverForm({ account, onBack }) {
  const [method, setMethod] = useState('answer') // answer＝秘密の質問／code＝再設定コード
  const [name, setName] = useState('')
  const [question, setQuestion] = useState(null) // 質問のID（名前を入れて「質問を見る」を押すと入る）
  const [answer, setAnswer] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [localError, setLocalError] = useState(null)
  const [loading, setLoading] = useState(false)
  const busy = account.busy || loading
  const needQuestion = method === 'answer' && question == null

  const switchMethod = (next) => {
    setMethod(next)
    setLocalError(null)
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (busy) return
    setLocalError(null)
    if (needQuestion) {
      setLoading(true)
      const result = await account.controller.recoverQuestion(name)
      setLoading(false)
      if (result.ok) setQuestion(result.question)
      else setLocalError(result.error)
      return
    }
    if (password !== confirm) {
      setLocalError('password_mismatch')
      return
    }
    await account.controller.recover(method === 'code' ? { name, password, code } : { name, password, answer })
  }

  const errorCode = localError || account.error

  return (
    <>
      <div className="account-card">
        <div className="account-name">パスワードを忘れた時</div>
        <div className="account-sub">登録の時に選んだ秘密の質問に答えると、新しいパスワードにできる。</div>
      </div>
      <div className="equip-tabs account-tabs">
        <button type="button" className={`equip-tab ${method === 'answer' ? 'selected' : ''}`} onClick={() => switchMethod('answer')}>秘密の質問</button>
        <button type="button" className={`equip-tab ${method === 'code' ? 'selected' : ''}`} onClick={() => switchMethod('code')}>再設定コード</button>
      </div>
      <form className="account-form" onSubmit={submit}>
        <NameField
          name={name}
          onName={(value) => {
            setName(value)
            setQuestion(null) // 名前を変えたら質問を取り直す
          }}
        />
        {method === 'answer' && question != null && (
          <label className="account-field">
            <span className="account-label">{secretQuestionText(question) || '秘密の質問'}</span>
            <input
              className="account-input" type="text" name="secret-answer" autoComplete="off" autoCapitalize="none" spellCheck={false}
              maxLength={40} value={answer} onChange={(ev) => setAnswer(ev.target.value)} required
            />
          </label>
        )}
        {method === 'code' && (
          <label className="account-field">
            <span className="account-label">運営からもらった再設定コード</span>
            <input
              className="account-input" type="text" name="reset-code" autoComplete="off" autoCapitalize="characters" spellCheck={false}
              maxLength={16} value={code} onChange={(ev) => setCode(ev.target.value)} required
            />
          </label>
        )}
        {!needQuestion && (
          <NewPasswordFields label="新しいパスワード" password={password} onPassword={setPassword} confirm={confirm} onConfirm={setConfirm} />
        )}
        {errorCode && <div className="account-error">{accountErrorText(errorCode)}</div>}
        <button type="submit" className="start-btn account-submit" disabled={busy}>
          {busy ? '通信中…' : needQuestion ? '秘密の質問を見る' : '新しいパスワードにする'}
        </button>
      </form>
      <div className="equip-hint">
        {method === 'answer'
          ? '答えは、全角と半角・ひらがなとカタカナ・空白の違いは気にしなくていい。答えも分からない時は、運営に連絡して再設定コードをもらおう。'
          : '再設定コードは、運営に連絡するともらえる。出してから24時間・1回だけ使える。'}
      </div>
      <button type="button" className="select-btn cancel" onClick={onBack}>ログインに戻る</button>
    </>
  )
}

function EntryForm({ account }) {
  const [mode, setMode] = useState('register') // register | login | recover
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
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
      ? await account.controller.register(name, password, question, answer)
      : await account.controller.login(name, password)
    if (result.ok) {
      setPassword('')
      setConfirm('')
      setAnswer('')
    }
  }

  if (mode === 'recover') return <RecoverForm account={account} onBack={() => switchMode('login')} />

  const errorCode = localError || account.error

  return (
    <>
      <div className="equip-tabs account-tabs">
        <button type="button" className={`equip-tab ${isRegister ? 'selected' : ''}`} onClick={() => switchMode('register')}>新規登録</button>
        <button type="button" className={`equip-tab ${!isRegister ? 'selected' : ''}`} onClick={() => switchMode('login')}>ログイン</button>
      </div>
      <form className="account-form" onSubmit={submit}>
        <NameField label={isRegister ? '名前（2〜12文字）' : '名前'} name={name} onName={setName} />
        {isRegister ? (
          <>
            <NewPasswordFields label="パスワード" password={password} onPassword={setPassword} confirm={confirm} onConfirm={setConfirm} />
            <SecretFields question={question} onQuestion={setQuestion} answer={answer} onAnswer={setAnswer} />
          </>
        ) : (
          <label className="account-field">
            <span className="account-label">パスワード</span>
            <input
              className="account-input" type="password" name="password" autoComplete="current-password"
              maxLength={72} value={password} onChange={(ev) => setPassword(ev.target.value)} required
            />
          </label>
        )}
        {errorCode && <div className="account-error">{accountErrorText(errorCode)}</div>}
        <button type="submit" className="start-btn account-submit" disabled={account.busy}>
          {account.busy ? '通信中…' : isRegister ? 'この内容で登録する' : 'ログインする'}
        </button>
      </form>
      {!isRegister && (
        <button type="button" className="select-btn cancel account-forgot" onClick={() => switchMode('recover')}>パスワードを忘れた</button>
      )}
      <div className="equip-hint">
        {isRegister ? (
          <>
            登録すると、今のセーブがそのままアカウントに保存されて、ほかの端末でもログインすれば続きから遊べる。
            <br />
            パスワードを忘れた時は、秘密の質問に答えると新しいパスワードにできる。答えは自分だけが分かるものにしよう。
            <br />
            名前・アイコン・レベル・ステータス・装備・自己紹介は、ランキングからほかの人にも見える。
          </>
        ) : (
          <>ログインすると、アカウントのセーブで続きから遊べる。この端末にもセーブがある時は、どちらを使うか選べる。</>
        )}
      </div>
    </>
  )
}

// ログイン中：秘密の質問の設定・変更（今のパスワードが要る）
function SecretSection({ account }) {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState(account.secretQuestion || '')
  const [answer, setAnswer] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (ev) => {
    ev.preventDefault()
    if (busy) return
    setError(null)
    setBusy(true)
    const result = await account.controller.setSecret(password, question, answer)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setAnswer('')
    setPassword('')
    setOpen(false)
    setDone(true)
  }

  return (
    <div className="account-card">
      <div className="account-save-title">秘密の質問</div>
      {account.hasSecret ? (
        <div className="account-sub">設定済み：{secretQuestionText(account.secretQuestion)}{done && '（保存した）'}</div>
      ) : (
        <div className="account-sync warn">まだ設定していない。パスワードを忘れた時に自分で戻れるよう、設定しておこう。</div>
      )}
      {!open ? (
        <button type="button" className="select-btn account-retry" onClick={() => { setOpen(true); setDone(false) }}>
          {account.hasSecret ? '質問と答えを変える' : '秘密の質問を設定する'}
        </button>
      ) : (
        <form className="account-form" onSubmit={submit}>
          <SecretFields question={question} onQuestion={setQuestion} answer={answer} onAnswer={setAnswer} />
          <label className="account-field">
            <span className="account-label">今のパスワード（本人の確認）</span>
            <input
              className="account-input" type="password" name="password" autoComplete="current-password"
              maxLength={72} value={password} onChange={(ev) => setPassword(ev.target.value)} required
            />
          </label>
          {error && <div className="account-error">{accountErrorText(error)}</div>}
          <div className="join-actions">
            <button type="button" className="select-btn cancel" disabled={busy} onClick={() => setOpen(false)}>やめる</button>
            <button type="submit" className="select-btn account-retry" disabled={busy}>{busy ? '通信中…' : '保存する'}</button>
          </div>
        </form>
      )}
    </div>
  )
}

// 運営だけに出る：パスワードを忘れた人のための再設定コードを出す
function AdminSection({ account }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [issued, setIssued] = useState(null) // { name, code, expiresAt }

  const submit = async (ev) => {
    ev.preventDefault()
    if (busy) return
    setError(null)
    setIssued(null)
    setBusy(true)
    const result = await account.controller.adminResetCode(name)
    setBusy(false)
    if (result.ok) setIssued(result)
    else setError(result.error)
  }

  return (
    <div className="account-card">
      <div className="account-save-title">運営：パスワードの再設定コードを出す</div>
      <div className="account-sub">
        パスワードも秘密の質問の答えも分からない人から連絡が来た時に使う。本人かどうかを確かめてから出して、コードを本人に伝える。
      </div>
      <form className="account-form" onSubmit={submit}>
        <label className="account-field">
          <span className="account-label">困っている人のアカウント名</span>
          <input
            className="account-input" type="text" name="target-name" autoComplete="off" autoCapitalize="none" spellCheck={false}
            maxLength={24} value={name} onChange={(ev) => setName(ev.target.value)} required
          />
        </label>
        {error && <div className="account-error">{accountErrorText(error)}</div>}
        <button type="submit" className="select-btn account-retry" disabled={busy}>{busy ? '通信中…' : '再設定コードを出す'}</button>
      </form>
      {issued && (
        <div className="account-save-card">
          <div className="account-sub">{issued.name} の再設定コード</div>
          <div className="account-code">{issued.code}</div>
          <div className="account-sub">
            {formatSavedAt(issued.expiresAt)} まで・1回だけ使える。もう一度出すと、前のコードは使えなくなる。この画面を閉じると、コードはもう見られない。
          </div>
        </div>
      )}
    </div>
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
      <SecretSection account={account} />
      {account.admin && <AdminSection account={account} />}
      {!confirming ? (
        <button type="button" className="select-btn cancel account-logout" disabled={account.busy} onClick={() => setConfirming(true)}>ログアウト</button>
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

// アイコンを選ぶ欄：一番上が今のアイコン、その下に選べるアイコンが並ぶ（先頭は文字アイコン）
// options：選べるモンスターのアイコン（systems/profileIcon.js の buildIconOptions）
function IconSection({ name, icon, options, onSelect }) {
  const currentKey = iconKey(icon)
  const variantName = (variant) => DUNGEON_CONFIG.variants[variant]?.tag || null
  const labelOf = (opt) => (variantName(opt.variant) ? `${opt.name}（${variantName(opt.variant)}）` : opt.name)
  return (
    <div className="account-card">
      <div className="account-save-title">アイコン</div>
      <div className="icon-current">
        <ProfileIcon icon={icon} name={name} size={64} />
        <div className="icon-current-text">
          <div className="account-sync">{icon ? labelOf(icon) : '名前の最初の1文字'}</div>
          <div className="account-sub">ランキングとプロフィールに出る。下から選んで変えられる</div>
        </div>
      </div>
      <div className="icon-grid">
        <button
          type="button" className={`icon-option ${currentKey === 'letter' ? 'selected' : ''}`}
          aria-label="文字のアイコン" aria-pressed={currentKey === 'letter'} onClick={() => onSelect(null)}
        >
          <ProfileIcon icon={null} name={name} size={44} />
        </button>
        {options.map((opt) => {
          const key = iconKey(opt)
          return (
            <button
              key={key} type="button" className={`icon-option ${currentKey === key ? 'selected' : ''}`}
              aria-label={labelOf(opt)} aria-pressed={currentKey === key} onClick={() => onSelect(opt)}
            >
              <ProfileIcon icon={opt} size={44} />
            </button>
          )
        })}
      </div>
      <div className="account-sub">
        {options.length === 0
          ? 'モンスターを仲間にすると、そのモンスターをアイコンに選べるようになる。'
          : '仲間にしたことのあるモンスターを選べる（別れたあとも選べる）。'}
        色違い（上位種・レア個体）は、その色を仲間にすると選べる。
      </div>
    </div>
  )
}

// 自己紹介コメントを書く欄（ログイン中だけ。ランキングから開くプロフィールに出る）
function CommentSection({ comment, onSave }) {
  const [draft, setDraft] = useState(comment)
  const [done, setDone] = useState(false)
  const length = commentLength(draft)
  const tooLong = length > COMMENT_MAX
  const submit = (ev) => {
    ev.preventDefault()
    if (tooLong) return
    onSave(draft)
    setDraft(cleanComment(draft))
    setDone(true)
  }
  return (
    <div className="account-card">
      <div className="account-save-title">自己紹介</div>
      <form className="account-form" onSubmit={submit}>
        <input
          className="account-input" type="text" name="profile-comment" autoComplete="off" aria-label="自己紹介" placeholder={DEFAULT_COMMENT}
          value={draft} onChange={(ev) => { setDraft(ev.target.value); setDone(false) }}
        />
        <div className={`comment-count ${tooLong ? 'over' : ''}`}>{length}/{COMMENT_MAX}文字</div>
        <button type="submit" className="select-btn account-retry" disabled={tooLong || cleanComment(draft) === comment}>
          {done && cleanComment(draft) === comment ? '保存した' : '保存する'}
        </button>
      </form>
      <div className="account-sub">ランキングで自分のアイコンを押した人に見える。何も書かないと「{DEFAULT_COMMENT}」と出る。</div>
    </div>
  )
}

export default function AccountScreen({ account, onBack, profileIcon = null, iconOptions = [], onSelectIcon = null, comment = '', onSaveComment = null, onOpenFriends = null }) {
  const canPickIcon = Boolean(onSelectIcon) && (account.status === 'loggedIn' || account.status === 'guest')
  return (
    <div className="equip-screen">
      <div className="equip-header">
        <button className="dict-back" onClick={onBack}>← 拠点</button>
        <span className="dict-title">アカウント</span>
      </div>
      <div className="equip-body">
        {/* PCの広い画面では、アイコン・自己紹介（左）と、登録・ログイン（右）を並べる */}
        <div className="equip-side">
        {canPickIcon && (
          <IconSection name={account.status === 'loggedIn' ? account.name : null} icon={profileIcon} options={iconOptions} onSelect={onSelectIcon} />
        )}
        {account.status === 'loggedIn' && onSaveComment && <CommentSection comment={comment} onSave={onSaveComment} />}
        </div>
        <div className="equip-side">
        {account.status === 'loggedIn' && onOpenFriends && <FriendEntryLive onOpen={onOpenFriends} />}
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
