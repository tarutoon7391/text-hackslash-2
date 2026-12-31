// ほかの人のプロフィール（今はランキングでアイコンや名前を押すと開く。自分のものも同じ見え方で確かめられる）
// - どの画面からでも、公開ID（id）を渡せば開ける。App が今の画面の上に重ねて出し、閉じると元の画面に戻る
//   （あとでフレンド一覧やフレンドコードからも、同じように開くため）
// - 出すもの：アイコン・名前・自己紹介・最高到達階・5つの職業のレベル・今の職業のステータス・今の装備
// - ステータスは、装備画面や戦闘と同じ計算（装備込み）
// - 見えるのは、その人のセーブが最後にアカウントへ保存された時点のもの
// - ほかの人のプロフィールには、フレンドのボタンが出る（申請する／申請中・取り消す／届いた申請を受ける・断る／フレンドをやめる）
import { useEffect, useState } from 'react'
import { accountErrorText, createAccountApi } from '../systems/accountApi.js'
import { JOBS, JOB_IDS } from '../data/jobs.js'
import { RARITIES } from '../data/rarities.js'
import { getElementDef } from '../data/elements.js'
import { EQUIP_SLOTS } from '../systems/equipmentState.js'
import { buildPlayerStats, getItemStats } from '../systems/playerStats.js'
import { cleanProfile, commentOrDefault } from '../systems/profileData.js'
import { rankingIcon } from '../systems/rankingRecord.js'
import { equipName } from '../data/equipIcons.js'
import EnchantChipList from '../components/common/EnchantChipList.jsx'
import EquipIcon from '../components/equipment/EquipIcon.jsx'
import ProfileIcon from '../components/common/ProfileIcon.jsx'
import SkillChipList from '../components/common/SkillChipList.jsx'

function statLine(item, level) {
  const st = getItemStats(item, level)
  if (item.slot === 'weapon') return `ATK+${st.atk}`
  if (item.slot === 'armor') return `DEF+${st.def}・HP+${st.hp}`
  return `HP+${st.hp}・MP+${st.mp}`
}

function EquipCard({ label, item, level, onOpenDictionary }) {
  if (!item) return <div className="profile-equip empty"><span className="equip-slot-label">{label}</span> なし</div>
  const rarity = RARITIES[item.rarity]
  return (
    <div className="profile-equip">
      <div className="equip-slot-label">{label}</div>
      <div className="weapon-head">
        <span><EquipIcon item={item} size="1.5em" /> {equipName(item)}{item.plus > 0 ? ` +${item.plus}` : ''}</span>
        <span className="weapon-rarity" style={{ color: rarity.color }}>{rarity.name}</span>
      </div>
      <div className="weapon-meta">{getElementDef(item.element).icon} {statLine(item, level)}</div>
      {item.skills.length > 0 && <SkillChipList skills={item.skills} onOpenDictionary={onOpenDictionary} />}
      {item.enchants.length > 0 && <EnchantChipList enchants={item.enchants} />}
    </div>
  )
}

// 見た目だけ（通信はしない。描画テストからも使う）
//   status：loading | ready | error | missing／data：サーバーの答え（{ id, name, floor, icon, profile }）
//   actions：自己紹介の下に置くボタン（自分のプロフィールなら編集、あとでほかの人にはフレンド登録などを置く場所。無ければ何も出さない）
export function ProfileView({ status, data = null, actions = null, onBack, onRetry, onOpenDictionary }) {
  const profile = data ? cleanProfile(data.profile) : null
  const level = profile ? profile.levels[profile.jobId] : 1
  // 装備はスロット名をそのまま目印にして、装備画面と同じ計算に渡す
  const stats = profile && buildPlayerStats({
    jobId: profile.jobId, level, itemsById: profile.equipment, slots: Object.fromEntries(EQUIP_SLOTS.map((s) => [s.key, s.key])),
  })
  return (
    <div className="equip-screen profile-view">
      <div className="equip-header">
        <button className="dict-back" onClick={onBack}>← 戻る</button>
        <span className="dict-title">プロフィール</span>
      </div>
      <div className="equip-body">
        {status === 'loading' && <div className="ranking-note">読みこみ中…</div>}
        {status === 'missing' && <div className="ranking-note">プロフィールが見つからなかった</div>}
        {status === 'error' && (
          <div className="ranking-note">
            プロフィールを読みこめなかった
            <button type="button" className="select-btn" onClick={onRetry}>もう一度</button>
          </div>
        )}
        {status === 'ready' && profile && (
          <>
            <div className="profile-head">
              <ProfileIcon icon={rankingIcon(data.icon)} name={data.name} size={64} />
              <div className="profile-head-text">
                <div className="account-name">{data.name}</div>
                <div className="account-sub">最高到達階 <b>{data.floor}</b>階</div>
              </div>
            </div>
            <p className="profile-comment">{commentOrDefault(profile.comment)}</p>
            {actions && <div className="profile-actions">{actions}</div>}

            <h2 className="section-label">職業レベル</h2>
            <div className="profile-jobs">
              {JOB_IDS.map((id) => (
                <div key={id} className={`profile-job ${id === profile.jobId ? 'current' : ''}`}>
                  <span className="profile-job-icon">{JOBS[id].icon}</span>
                  <span>{JOBS[id].name}</span>
                  <b>Lv{profile.levels[id]}</b>
                </div>
              ))}
            </div>

            <h2 className="section-label">ステータス（{JOBS[profile.jobId].name}・装備込み）</h2>
            <div className="profile-stats">
              {[['HP', stats.hp], ['MP', stats.mp], ['ATK', stats.atk], ['DEF', stats.def], ['SPD', stats.spd], ['会心', `${stats.crit}%`]].map(([label, value]) => (
                <div key={label} className="profile-stat"><span>{label}</span><b>{value}</b></div>
              ))}
            </div>

            <h2 className="section-label">装備</h2>
            {EQUIP_SLOTS.map((slot) => (
              <EquipCard key={slot.key} label={slot.name} item={profile.equipment[slot.key]} level={level} onOpenDictionary={onOpenDictionary} />
            ))}
          </>
        )}
      </div>
    </div>
  )
}

const api = createAccountApi()

// フレンドのボタン（見た目だけ。描画テストからも使う）
//   relation：相手との間がら（'none'｜'outgoing'＝申請中｜'incoming'＝申請が届いている｜'friend'）。ログインしていない時は null
//   busy：通信中／error：直近のエラーコード
export function FriendAction({ relation, name, busy = false, error = null, onRequest, onAccept, onDecline, onCancel, onRemove }) {
  const [confirming, setConfirming] = useState(false) // 「フレンドをやめる」の確認中
  if (!relation) return <div className="friend-action"><div className="account-sub">登録・ログインするとフレンド申請できる</div></div>
  return (
    <div className="friend-action">
      {relation === 'none' && (
        <button type="button" className="select-btn friend-main" disabled={busy} onClick={onRequest}>{busy ? '通信中…' : '👥 フレンド申請する'}</button>
      )}
      {relation === 'outgoing' && (
        <>
          <div className="friend-state">申請中（{name} の返事待ち）</div>
          <button type="button" className="select-btn cancel" disabled={busy} onClick={onCancel}>申請を取り消す</button>
        </>
      )}
      {relation === 'incoming' && (
        <>
          <div className="friend-state">{name} からフレンド申請が届いている</div>
          <div className="friend-action-row">
            <button type="button" className="select-btn cancel" disabled={busy} onClick={onDecline}>断る</button>
            <button type="button" className="select-btn friend-main" disabled={busy} onClick={onAccept}>フレンドになる</button>
          </div>
        </>
      )}
      {relation === 'friend' && !confirming && (
        <>
          <div className="friend-state">👥 フレンド</div>
          <button type="button" className="select-btn cancel" disabled={busy} onClick={() => setConfirming(true)}>フレンドをやめる</button>
        </>
      )}
      {relation === 'friend' && confirming && (
        <>
          <div className="account-sub">{name} とフレンドをやめる？ 相手の一覧からも消える。</div>
          <div className="friend-action-row">
            <button type="button" className="select-btn cancel" disabled={busy} onClick={() => setConfirming(false)}>やめない</button>
            <button type="button" className="select-btn cancel" disabled={busy} onClick={() => { setConfirming(false); onRemove?.() }}>フレンドをやめる</button>
          </div>
        </>
      )}
      {error && <div className="account-error" role="alert">{accountErrorText(error)}</div>}
    </div>
  )
}

// 公開IDのプロフィールを取ってきて出す（別の人を開く時は、呼ぶ側で key を変えて作り直す）
// onEdit：自分のプロフィールの時だけ出る「変える」ボタンを押した時（アカウント画面へ）
// onFriendsChanged：ここでフレンドや申請が変わった時（うしろのフレンド画面に取り直してもらう）
export default function ProfileScreen({ id, onEdit = null, onFriendsChanged = null, ...props }) {
  const [state, setState] = useState({ status: 'loading', data: null })
  const [attempt, setAttempt] = useState(0)
  const [friend, setFriend] = useState({ busy: false, error: null })
  useEffect(() => {
    let alive = true
    api.profile(id).then((res) => {
      if (!alive) return
      if (res.ok && res.body?.profile) setState({ status: 'ready', data: res.body })
      else setState({ status: res.status === 404 ? 'missing' : 'error', data: null })
    })
    return () => {
      alive = false
    }
  }, [id, attempt])
  const retry = () => {
    setState({ status: 'loading', data: null })
    setAttempt((n) => n + 1)
  }
  // フレンドの操作：通信して、うまくいけば間がらを書きかえる（next：次の間がら。サーバーの答えから決める時は関数）
  const friendAct = async (call, next) => {
    if (friend.busy) return
    setFriend({ busy: true, error: null })
    const res = await call(id)
    if (res.ok) {
      const relation = typeof next === 'function' ? next(res) : next
      setState((prev) => (prev.data ? { ...prev, data: { ...prev.data, relation } } : prev))
      setFriend({ busy: false, error: null })
    } else {
      setFriend({ busy: false, error: res.body?.error || 'network' })
      // 相手の側で先に変わっていた（もうフレンド・申請が取り消された など）：今の間がらを取り直す
      if (res.status === 404 || res.status === 409) setAttempt((n) => n + 1)
    }
    onFriendsChanged?.()
  }
  const data = state.data
  const actions = data?.me
    ? (onEdit ? <button type="button" className="select-btn" onClick={onEdit}>自己紹介・アイコンを変える</button> : null)
    : data ? (
      <FriendAction
        relation={data.relation || null} name={data.name} busy={friend.busy} error={friend.error}
        onRequest={() => friendAct(api.friendRequest, (res) => (res.body?.status === 'friends' ? 'friend' : 'outgoing'))}
        onAccept={() => friendAct(api.friendAccept, 'friend')}
        onDecline={() => friendAct(api.friendDecline, 'none')}
        onCancel={() => friendAct(api.friendCancel, 'none')}
        onRemove={() => friendAct(api.friendRemove, 'none')}
      />
    ) : null
  return <ProfileView {...props} {...state} actions={actions} onRetry={retry} />
}
