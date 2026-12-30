// 仲間モンスターの画面：塔の外の草むらに、自分の仲間が並んで立っている（最大10体）
// - 仲間をタップすると、くわしい強さと「連れていく」「別れる」が、中央からふくらんで出る。外をタッチすると閉じる
// - 1体だけ「連れていく」に選べて、その仲間は戦闘でプレイヤーと一緒に戦う（自動で通常攻撃）
// - 説明の文は、仲間がまだいない時だけ出す
import { useEffect, useRef, useState } from 'react'
import { getElementDef } from '../data/elements.js'
import { ELEMENT_COLORS } from '../data/colorPalette.js'
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { MONSTER_BOX_MAX, calcMonsterStats } from '../systems/monsterState.js'
import { expToNextLevel } from '../systems/progressState.js'
import PixelSprite from '../components/battle/PixelSprite.jsx'

// 仲間がまだいない時に、草むらに1匹だけ立っているモンスター（しずくガエル）
const WILD = { sprite: 'dewFrog', element: 'water' }

// 草むらでの並び方。4体までは大きめに2体ずつ、5体からは3体と2体を交互に（奥の列から順に）
export function fieldRows(monsters) {
  const pattern = monsters.length <= 4 ? [2] : [3, 2]
  const rows = []
  for (let i = 0, r = 0; i < monsters.length; r++) {
    const n = pattern[r % pattern.length]
    rows.push(monsters.slice(i, i + n))
    i += n
  }
  return rows
}

// 色違いの札（上位種・レア個体。普通の個体は null）
const variantTagOf = (m) => DUNGEON_CONFIG.variants[m.variant]?.tag || null

function Sprite({ monster, size }) {
  return <PixelSprite enemyDef={{ isBoss: monster.isBoss, sprite: monster.sprite, variant: monster.variant }} element={monster.element} size={size} />
}

function MonsterDetail({ monster: m, inParty, onToggleParty, onRelease, onClose }) {
  const [releasing, setReleasing] = useState(false) // 「別れる」の確認中か
  const downOutside = useRef(false) // 外を押し始めた時だけ、離した時に閉じる
  useEffect(() => {
    const onKey = (ev) => { if (ev.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const elem = getElementDef(m.element)
  const st = calcMonsterStats(m)
  const tag = variantTagOf(m)
  return (
    <div
      className="equip-pop-overlay"
      onPointerDown={(ev) => { downOutside.current = ev.target === ev.currentTarget }}
      onClick={(ev) => { if (ev.target === ev.currentTarget && downOutside.current) onClose() }}
    >
      <div className="equip-pop monster-pop" role="dialog" aria-modal="true" aria-label={`${m.name}の詳細`}>
        <div className="monster-pop-sprite"><Sprite monster={m} size={120} /></div>
        <div className="monster-pop-name">
          {tag && <span className={`enemy-tier-tag variant-${m.variant}`}>{tag}</span>}
          {elem.icon}{m.name} <span className="monster-level">Lv{m.level}</span>
          {inParty && <span className="equip-badge">同行中</span>}
        </div>
        <div className="monster-pop-meta">
          次のLvまで あと {Math.max(0, expToNextLevel(m.level) - m.exp)} EXP{m.floor != null && ` ／ ${m.floor}階で仲間に`}
        </div>
        <div className="monster-stats">
          {[['HP', st.hp], ['ATK', st.atk], ['DEF', st.def], ['SPD', st.spd]].map(([label, value]) => (
            <div key={label} className="monster-stat"><span>{label}</span><b>{value}</b></div>
          ))}
        </div>
        {releasing ? (
          <>
            <div className="monster-pop-ask">本当に別れる？ もう戻ってこない</div>
            <div className="monster-pop-actions">
              <button className="equip-action-btn" onClick={() => setReleasing(false)}>やめる</button>
              <button className="equip-action-btn release-yes" onClick={() => { onRelease(m.id); onClose() }}>別れる</button>
            </div>
          </>
        ) : (
          <div className="monster-pop-actions">
            <button className={`equip-action-btn ${inParty ? 'equipped' : 'change'}`} onClick={() => onToggleParty(m.id)}>
              {inParty ? '外す' : '連れていく'}
            </button>
            <button className="equip-action-btn monster-release" onClick={() => setReleasing(true)}>別れる</button>
          </div>
        )}
      </div>
    </div>
  )
}

// initialOpenId：最初から詳細を開いておく仲間（描画テスト用）
export default function MonsterScreen({ monsters, partyId = null, onToggleParty, onRelease, initialOpenId = null }) {
  const [openId, setOpenId] = useState(initialOpenId)
  const open = monsters.find((m) => m.id === openId) || null
  const empty = monsters.length === 0
  const size = monsters.length <= 1 ? 160 : monsters.length <= 4 ? 120 : monsters.length <= 7 ? 88 : 80
  let index = 0

  return (
    <div className="equip-screen">
      <div className="equip-header">
        <span className="dict-title">🤝 仲間モンスター（{monsters.length}/{MONSTER_BOX_MAX}）</span>
        {monsters.length >= MONSTER_BOX_MAX && <span className="monster-full">満員</span>}
      </div>
      <div className={`equip-body meadow${empty ? ' empty' : ''}${monsters.length > 7 ? ' crowded' : ''}`}>
        <div className="meadow-sky">
          {empty && (
            <>
              <div className="meadow-title">まだ仲間がいない</div>
              <div className="meadow-text">敵を倒すと、たまに<br />仲間になってくれる</div>
            </>
          )}
        </div>
        <div className="meadow-field">
          {empty && (
            <div className="meadow-row">
              <div className="meadow-monster" aria-hidden="true">
                <span className="meadow-sprite"><Sprite monster={WILD} size={160} /></span>
              </div>
            </div>
          )}
          {fieldRows(monsters).map((row) => (
            <div key={row[0].id} className="meadow-row">
              {row.map((m) => {
                const inParty = m.id === partyId
                const tag = variantTagOf(m)
                return (
                  <button
                    key={m.id}
                    className={`meadow-monster${inParty ? ' in-party' : ''}`}
                    style={{ '--elem-color': ELEMENT_COLORS[m.element] || ELEMENT_COLORS.none, '--hop': `${((index++ * 7) % 10) * -0.3}s` }}
                    onClick={() => setOpenId(m.id)}
                  >
                    <span className="meadow-tags">
                      {inParty && <span className="equip-badge">同行中</span>}
                      {tag && <span className={`enemy-tier-tag variant-${m.variant}`}>{tag}</span>}
                    </span>
                    <span className="meadow-sprite"><Sprite monster={m} size={size} /></span>
                    <span className="meadow-name">{m.name}</span>
                    <span className="meadow-level">Lv{m.level}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      {open && (
        <MonsterDetail
          key={open.id}
          monster={open}
          inParty={open.id === partyId}
          onToggleParty={onToggleParty}
          onRelease={onRelease}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  )
}
