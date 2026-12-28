// ロビー（拠点）画面：職業と出発チェックポイントを選んでダンジョンへ出発する
// 装備の入手・変更はインベントリ（装備管理画面）経由のみ。ここでは
// 現在装備中の内容を最小限（名前・レア度）だけ表示し、タップで装備画面へ飛ばす
// 出発時の武器は装備スロット（武器）に入っているものを使う
// 職業は装備管理画面と共有するため親（App）が状態を持つ
import { useMemo, useState } from 'react'
import { JOBS, JOB_IDS } from '../data/jobs.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { RARITIES } from '../data/rarities.js'
import { EQUIP_SLOTS } from '../systems/equipmentState.js'
import { buildPlayerStats } from '../systems/playerStats.js'
import { expToNextLevel } from '../systems/progressState.js'
import PixelSprite from './battle/PixelSprite.jsx'
import CheckpointSelector from './dungeon/CheckpointSelector.jsx'

// ロビーのアカウント行に出す短い保存状況
function accountRowNote(account) {
  if (account.sync === 'saving') return '保存中…'
  if (account.sync === 'loading') return '読みこみ中…'
  if (account.sync === 'conflict') return 'セーブを選んでいない'
  if (account.sync === 'error') return '保存できていない'
  if (account.sync === 'saved') return '保存済み'
  return ''
}

export default function SetupScreen({ onDepart, checkpoints, items, equipment, jobId, jobLevels = {}, partyMonster = null, onOpenMonsters, onSelectJob, onOpenEquipment, account = null, onOpenAccount }) {
  const [startFloor, setStartFloor] = useState(checkpoints[checkpoints.length - 1]) // 既定は最深チェックポイント

  const job = JOBS[jobId]
  const itemsById = useMemo(() => Object.fromEntries(items.map((it) => [it.id, it])), [items])
  const jobProgress = jobLevels[jobId] || { level: 1, exp: 0 }
  // 表示するステータスは戦闘で使われる値そのもの（職業レベル・装備・+値・エンチャント込み）
  const stats = buildPlayerStats({ jobId, level: jobProgress.level, slots: equipment.slots, itemsById })
  const weapon = itemsById[equipment.slots.weapon] || null
  // 装備後に職業を変えて、装備中の武器が使えない組み合わせになった場合は出発を止める
  const jobBlocked = Boolean(weapon) && !job.equipableWeaponTypes.includes(weapon.weaponType)

  return (
    <div className="setup">
      <h1 className="setup-title">⚔️ text-hackslash-2</h1>
      <p className="setup-sub">拠点ロビー</p>

      {/* アカウント：登録・ログインの入口。使える時だけ出す（準備中・確認中は出さない） */}
      {account && (account.status === 'guest' || account.status === 'loggedIn') && (
        <button className="account-row" onClick={onOpenAccount}>
          {account.status === 'loggedIn' ? (
            <>
              <span className="account-row-main">アカウント：{account.name}</span>
              <span className={`party-sub ${account.sync === 'error' || account.sync === 'conflict' ? 'account-warn' : ''}`}>{accountRowNote(account)}</span>
            </>
          ) : (
            <>
              <span className="account-row-main">アカウント：ゲスト</span>
              <span className="party-sub">登録すると、ほかの端末でも続きから遊べる</span>
            </>
          )}
        </button>
      )}

      <h2 className="section-label">職業</h2>
      <div className="job-grid">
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
              <span className="job-weapons">
                {j.equipableWeaponTypes.map((wt) => WEAPON_TYPES[wt].name).join('・')}
              </span>
            </button>
          )
        })}
      </div>
      <div className="stat-row">
        <div className="job-exp-line">
          {job.icon} {job.name} Lv{jobProgress.level}
          <span className="job-exp">次のLvまで {Math.max(0, expToNextLevel(jobProgress.level) - jobProgress.exp)}</span>
        </div>
        HP{stats.hp}／MP{stats.mp}／ATK{stats.atk}／DEF{stats.def}／SPD{stats.spd}／会心{stats.crit}%（装備込み）
      </div>

      {/* 現在装備中の簡易表示（名前・レア度のみ）。タップで装備管理画面へ */}
      <h2 className="section-label">現在の装備</h2>
      <div className="lobby-equip-grid">
        {EQUIP_SLOTS.map((slotDef) => {
          const item = itemsById[equipment.slots[slotDef.key]]
          const rarity = item ? RARITIES[item.rarity] : null
          return (
            <button
              key={slotDef.key}
              className={`lobby-equip-slot ${item ? 'filled' : ''}`}
              onClick={onOpenEquipment}
            >
              <span className="equip-slot-label">{slotDef.name}</span>
              <span className="equip-slot-item">
                {item
                  ? `${item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon} ${item.name}${item.plus > 0 ? ` +${item.plus}` : ''}`
                  : 'なし'}
              </span>
              {item && <span className="lobby-equip-rarity" style={{ color: rarity.color }}>{rarity.name}</span>}
            </button>
          )
        })}
      </div>
      <div className="equip-hint">タップで装備画面へ。付け替え・合成はそこから行う</div>

      <h2 className="section-label">連れていく仲間</h2>
      <button className="party-row" onClick={onOpenMonsters}>
        {partyMonster ? (
          <>
            <PixelSprite enemyDef={{ isBoss: partyMonster.isBoss, sprite: partyMonster.sprite, variant: partyMonster.variant }} element={partyMonster.element} size={36} />
            <span>
              {partyMonster.name} Lv{partyMonster.level}
              <br />
              <span className="party-sub">戦闘で一緒に戦う（自動で攻撃）。タップで変更</span>
            </span>
          </>
        ) : (
          <span>
            🤝 なし
            <br />
            <span className="party-sub">タップで仲間の一覧へ。1体まで連れていける</span>
          </span>
        )}
      </button>

      <h2 className="section-label">出発チェックポイント</h2>
      <CheckpointSelector checkpoints={checkpoints} selected={startFloor} onSelect={setStartFloor} />

      <button
        className="start-btn"
        disabled={!weapon || jobBlocked}
        onClick={() => onDepart({ startFloor })}
      >
        🏰 {startFloor}階から出発！
      </button>
      {/* 未装備時の案内：初回は職業タップで自動装備、転職後は装備画面へ誘導 */}
      {!weapon && !equipment.hasEquippedBefore && (
        <div className="depart-note">⚠️ 職業を選ぶと初期装備が自動で装備される</div>
      )}
      {!weapon && equipment.hasEquippedBefore && (
        <div className="depart-note">⚠️ 武器が未装備。「現在の装備」か下の「装備」タブから装備しよう</div>
      )}
      {jobBlocked && (
        <div className="depart-note">
          🚫 {job.name}は{WEAPON_TYPES[weapon.weaponType].name}を装備できない。武器を変更しよう
        </div>
      )}
    </div>
  )
}
