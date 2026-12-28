// ダンジョンタブ（拠点ロビー）：出発するチェックポイントを選んでダンジョンへ出発する
// ここに出すのはダンジョンに関わる最低限だけ：
//   - 出発の準備（今の職業・武器・ステータスと、連れていく仲間）を2行で。タップでそれぞれのタブへ
//   - 出発チェックポイントと出発ボタン
// 職業の選択と装備の付け替えは「装備」タブ、仲間の入れ替えは「仲間」タブで行う
// 初めて遊ぶ時（まだ何も装備したことがない）だけ、ここで最初の職業を選ぶ（選ぶと初期装備が自動で付く）
// 1画面に収める（スクロールなし）。チェックポイントが増えて入りきらない時だけ、チェックポイントの枠の中が動く
// 右上にアカウントのアイコン（登録・ログイン・アイコン選びの入口）、左上にランキングの入口（どちらも見出しの行の中なので、場所は増えない）
import { useMemo, useState } from 'react'
import { JOBS } from '../data/jobs.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { buildPlayerStats } from '../systems/playerStats.js'
import PixelSprite from './battle/PixelSprite.jsx'
import ProfileIcon from './common/ProfileIcon.jsx'
import JobPicker from './common/JobPicker.jsx'
import CheckpointSelector from './dungeon/CheckpointSelector.jsx'

// 右上のアカウントのアイコンの読み上げ用の説明（見た目には出ない）
function accountIconLabel(account) {
  if (account.status !== 'loggedIn') return 'アカウント（ゲスト。登録・ログインはここから）'
  if (account.sync === 'conflict') return `アカウント：${account.name}（セーブを選んでいない）`
  if (account.sync === 'error') return `アカウント：${account.name}（保存できていない）`
  return `アカウント：${account.name}`
}

export default function SetupScreen({ onDepart, checkpoints, items, equipment, jobId, jobLevels = {}, partyMonster = null, onOpenMonsters, onSelectJob, onOpenEquipment, account = null, onOpenAccount, onOpenRanking, profileIcon = null }) {
  const [startFloor, setStartFloor] = useState(checkpoints[checkpoints.length - 1]) // 既定は最深チェックポイント

  const job = JOBS[jobId]
  const itemsById = useMemo(() => Object.fromEntries(items.map((it) => [it.id, it])), [items])
  const jobProgress = jobLevels[jobId] || { level: 1, exp: 0 }
  // 表示するステータスは戦闘で使われる値そのもの（職業レベル・装備・+値・エンチャント込み）
  const stats = buildPlayerStats({ jobId, level: jobProgress.level, slots: equipment.slots, itemsById })
  const weapon = itemsById[equipment.slots.weapon] || null
  // 装備後に職業を変えて、装備中の武器が使えない組み合わせになった場合は出発を止める
  const jobBlocked = Boolean(weapon) && !job.equipableWeaponTypes.includes(weapon.weaponType)
  // 初めて遊ぶ時（まだ何も装備したことがない）は、ここで最初の職業を選んでもらう
  const firstTime = !equipment.hasEquippedBefore

  return (
    <div className="setup">
      {/* 見出しの行：まん中にタイトル、左上にランキング、右上にアカウントのアイコン */}
      <div className="setup-head">
        <h1 className="setup-title">⚔️ text-hackslash-2</h1>
        <p className="setup-sub">拠点ロビー</p>
        {/* 使える時だけ出す（準備中・確認中は出さない）。保存できていない時・セーブを選んでいない時は赤い印が付く */}
        {account && (account.status === 'guest' || account.status === 'loggedIn') && (
          <button className="ranking-btn" onClick={onOpenRanking} aria-label="ランキング">🏆</button>
        )}
        {account && (account.status === 'guest' || account.status === 'loggedIn') && (
          <button className="account-icon-btn" onClick={onOpenAccount} aria-label={accountIconLabel(account)}>
            <ProfileIcon icon={profileIcon} name={account.status === 'loggedIn' ? account.name : null} size={40} />
            {account.status === 'loggedIn' && (account.sync === 'error' || account.sync === 'conflict') && (
              <span className="account-icon-badge">!</span>
            )}
          </button>
        )}
      </div>

      {firstTime ? (
        <>
          <h2 className="section-label">最初の職業を選ぼう</h2>
          <JobPicker jobId={jobId} jobLevels={jobLevels} onSelectJob={onSelectJob} />
          <div className="equip-hint lobby-first-hint">選ぶと初期装備が自動で装備される。職業はあとから「装備」タブでいつでも変えられる</div>
        </>
      ) : (
        <>
          <h2 className="section-label">出発の準備</h2>
          <div className="lobby-ready">
            {/* 今の職業・武器・ステータス。タップで装備タブへ（職業の変更・付け替え・合成） */}
            <button className="lobby-ready-row" onClick={onOpenEquipment}>
              <span className="lobby-ready-main">
                <span className="lobby-ready-title">
                  {job.icon} {job.name} Lv{jobProgress.level}
                  <span className="lobby-ready-weapon">
                    {weapon ? `${WEAPON_TYPES[weapon.weaponType].icon} ${weapon.name}${weapon.plus > 0 ? ` +${weapon.plus}` : ''}` : '武器なし'}
                  </span>
                </span>
                <span className="party-sub">HP{stats.hp}／MP{stats.mp}／ATK{stats.atk}／DEF{stats.def}／SPD{stats.spd}</span>
              </span>
              <span className="lobby-ready-go">職業・装備 →</span>
            </button>
            {/* 連れていく仲間。タップで仲間タブへ */}
            <button className="lobby-ready-row" onClick={onOpenMonsters}>
              {partyMonster && (
                <PixelSprite enemyDef={{ isBoss: partyMonster.isBoss, sprite: partyMonster.sprite, variant: partyMonster.variant }} element={partyMonster.element} size={32} />
              )}
              <span className="lobby-ready-main">
                <span className="lobby-ready-title">
                  {partyMonster ? `${partyMonster.name} Lv${partyMonster.level}` : '🤝 連れていく仲間：なし'}
                </span>
              </span>
              <span className="lobby-ready-go">仲間 →</span>
            </button>
          </div>
        </>
      )}

      <h2 className="section-label">出発チェックポイント</h2>
      <CheckpointSelector checkpoints={checkpoints} selected={startFloor} onSelect={setStartFloor} />

      <div className="lobby-depart">
        <button
          className="start-btn"
          disabled={!weapon || jobBlocked}
          onClick={() => onDepart({ startFloor })}
        >
          🏰 {startFloor}階から出発！
        </button>
        {/* 出発できない時の案内：初回は上で職業を選ぶ、転職後は装備タブへ誘導 */}
        {!weapon && firstTime && (
          <div className="depart-note">⚠️ 職業を選ぶと初期装備が自動で装備される</div>
        )}
        {!weapon && !firstTime && (
          <div className="depart-note">⚠️ 武器が未装備。上の「職業・装備」か下の「装備」タブから装備しよう</div>
        )}
        {jobBlocked && (
          <div className="depart-note">
            🚫 {job.name}は{WEAPON_TYPES[weapon.weaponType].name}を装備できない。武器を変更しよう
          </div>
        )}
      </div>
    </div>
  )
}
