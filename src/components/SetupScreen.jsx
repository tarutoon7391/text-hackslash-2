// ダンジョンタブ（拠点）：出発するチェックポイントを選んでダンジョンへ出発する
// ここに出すのは3つだけ：
//   - 一番上の帯（ユーザー名・今の職業とレベル・次のレベルまでの経験値）。押すとアカウント画面へ
//   - 塔（出発チェックポイント）。地面から建っていて、解放した階のぶんだけ上へ高くなる
//   - 塔の前に立つ後ろ姿（今の職業と、連れている仲間）
//   - 出発ボタン（塔の扉から続く道の先）。押すと扉が開いて、2人が中へ入ってから出発する（DEPART_MS。途中でタップすると飛ばせる）
// 職業の選択と装備の付け替えは「装備」タブ、仲間の入れ替えは「仲間」タブで行う
// 初めて遊ぶ時（まだ何も装備したことがない）だけ、ここで最初の職業を選ぶ（選ぶと初期装備が自動で付く）
// 1画面に収める（スクロールなし）。階が増えて入りきらない時だけ、塔の中が縦に動く（てっぺんと土台は動かない）
// ランキングの入口は、いったん外してある（画面と記録はそのまま。App の screen 'ranking' を開けば出る）
import { useEffect, useMemo, useRef, useState } from 'react'
import { JOBS } from '../data/jobs.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { equippedGear } from '../systems/heroLook.js'
import JobPicker from './common/JobPicker.jsx'
import PlayerBar from './common/PlayerBar.jsx'
import CheckpointSelector from './dungeon/CheckpointSelector.jsx'
import LobbyParty from './dungeon/LobbyParty.jsx'

// 扉が開き始めてから、中に入って画面が暗くなるまでの長さ（styles.css の .departing の動きに合わせる）
const DEPART_MS = 1700

export default function SetupScreen({ onDepart, checkpoints, items, equipment, jobId, jobLevels = {}, onSelectJob, account = null, profileIcon = null, onOpenAccount, partner = null }) {
  const [startFloor, setStartFloor] = useState(checkpoints[checkpoints.length - 1]) // 既定は最深チェックポイント

  const job = JOBS[jobId]
  const itemsById = useMemo(() => Object.fromEntries(items.map((it) => [it.id, it])), [items])
  const jobProgress = jobLevels[jobId] || { level: 1, exp: 0 }
  const weapon = itemsById[equipment.slots.weapon] || null
  // 塔の前に立つ後ろ姿に映す、付けている装備
  const gear = useMemo(() => equippedGear(equipment.slots, itemsById), [equipment.slots, itemsById])
  // 装備後に職業を変えて、装備中の武器が使えない組み合わせになった場合は出発を止める
  const jobBlocked = Boolean(weapon) && !job.equipableWeaponTypes.includes(weapon.weaponType)
  // 初めて遊ぶ時（まだ何も装備したことがない）は、ここで最初の職業を選んでもらう
  const firstTime = !equipment.hasEquippedBefore

  // 出発の演出。終わったら（またはタップで飛ばしたら）1回だけ本当に出発する。画面を閉じた時は出発しない
  const [departing, setDeparting] = useState(false)
  const timerRef = useRef(null)
  useEffect(() => () => clearTimeout(timerRef.current), [])
  const finish = () => {
    if (timerRef.current == null) return
    clearTimeout(timerRef.current)
    timerRef.current = null
    onDepart({ startFloor })
  }
  const depart = () => {
    if (departing) return
    // 端末の設定で「動きを減らす」にしている人には、演出を出さずに出発する
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onDepart({ startFloor })
      return
    }
    setDeparting(true)
    timerRef.current = setTimeout(finish, DEPART_MS)
  }

  return (
    <div className={`setup${firstTime ? ' first-time' : ''}${departing ? ' departing' : ''}`}>
      {/* スマホでは上から順に並ぶだけ。PCでは、このまとまりが塔の左上に重なる */}
      <div className="setup-side">
        <PlayerBar account={account} icon={profileIcon} jobId={jobId} jobProgress={jobProgress} onOpenAccount={onOpenAccount} />

        {firstTime && (
          <>
            <h2 className="section-label">最初の職業を選ぼう</h2>
            <JobPicker jobId={jobId} jobLevels={jobLevels} onSelectJob={onSelectJob} />
            <div className="equip-hint lobby-first-hint">選ぶと初期装備が自動で装備される。職業はあとから「装備」タブでいつでも変えられる</div>
          </>
        )}
      </div>

      <CheckpointSelector checkpoints={checkpoints} selected={startFloor} onSelect={setStartFloor} />

      <div className="lobby-depart">
        <LobbyParty jobId={jobId} partner={partner} gear={gear} />
        <button
          className="start-btn"
          disabled={!weapon || jobBlocked}
          onClick={depart}
        >
          🏰 {startFloor}階から出発！
        </button>
        {/* 出発できない時の案内：初回は上で職業を選ぶ、転職後は装備タブへ誘導 */}
        {!weapon && firstTime && (
          <div className="depart-note">⚠️ 職業を選ぶと初期装備が自動で装備される</div>
        )}
        {!weapon && !firstTime && (
          <div className="depart-note">⚠️ 武器が未装備。下の「装備」タブから装備しよう</div>
        )}
        {jobBlocked && (
          <div className="depart-note">
            🚫 {job.name}は{WEAPON_TYPES[weapon.weaponType].name}を装備できない。武器を変更しよう
          </div>
        )}
      </div>
      {departing && <button className="depart-veil" aria-label="演出を飛ばす" onClick={finish} />}
    </div>
  )
}
