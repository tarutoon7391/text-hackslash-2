// 図鑑画面：1〜90階に出る種族を、出る階の順（5階ブロックごと）に並べる
// - まだ出会っていない種族は影と「？？？」。出会うと絵と名前、倒すと型と系統が分かる
// - 属性は文字で書かず、名前と見出しの色で表す（絞り込みのボタンも属性のアイコンだけ）
// - 載る種族と総数は種族データから自動で決まる（systems/bestiaryState.js）
// 一覧性が必要な画面なのでスクロール可（スクロール最小主義の例外）
import { useState } from 'react'
import { ELEMENTS, ELEMENT_IDS } from '../data/elements.js'
import { ELEMENT_COLORS } from '../data/colorPalette.js'
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { SPECIES_FAMILIES, SPECIES_TIERS } from '../data/enemySpecies.js'
import { ENEMY_SPRITES, buildSpriteRuns, getSpriteSize } from '../data/enemySprites.js'
import {
  BESTIARY_BLOCKS, BESTIARY_SPECIES, bestiaryStatus, canRecruitSpecies, getBestiaryEntry, summarizeBestiary,
} from '../systems/bestiaryState.js'
import PixelSprite from '../components/battle/PixelSprite.jsx'

// まだ出会っていない種族の影（形だけを1色で描く。色や模様は出会うまで見せない）
function Silhouette({ spriteKey, size }) {
  const rows = ENEMY_SPRITES[spriteKey]
  if (!rows) return null
  const grid = getSpriteSize(rows)
  return (
    <svg className="pixel-sprite bestiary-silhouette" viewBox={`0 0 ${grid} ${grid}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
      {buildSpriteRuns(rows).map((run) => (
        <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.width} height={1} />
      ))}
    </svg>
  )
}

function SpeciesSprite({ species, hidden, size }) {
  if (hidden) return <Silhouette spriteKey={species.id} size={size} />
  return <PixelSprite enemyDef={{ isBoss: species.tier === 'boss', sprite: species.id }} element={species.element} size={size} />
}

const noLabel = (no) => `No.${String(no).padStart(3, '0')}`
const floorRange = (from, to) => `${from}〜${to}階`

// 詳細ポップアップ（マスをタップで開く）
function SpeciesDetail({ species, entry, onClose }) {
  const status = bestiaryStatus(entry)
  const unseen = status === 'unseen'
  const known = status === 'defeated' || status === 'recruited' // 倒すと型と系統が分かる
  const color = ELEMENT_COLORS[species.element] || ELEMENT_COLORS.none
  const statType = DUNGEON_CONFIG.statTypes[species.statType] || DUNGEON_CONFIG.statTypes.balance
  const recruitable = canRecruitSpecies(species)
  return (
    <div className="popup-overlay" onClick={onClose}>
      <div className="skill-popup bestiary-popup" style={{ '--elem-color': color }} onClick={(ev) => ev.stopPropagation()}>
        <div className="bestiary-popup-head">
          <div className="bestiary-popup-sprite">
            <SpeciesSprite species={species} hidden={unseen} size={96} />
          </div>
          <div className="bestiary-popup-title">
            <div className="bestiary-no">{noLabel(species.no)}</div>
            <div className="popup-name" style={{ color: unseen ? undefined : color }}>{unseen ? '？？？' : species.name}</div>
            <div className="bestiary-tags">
              {species.tier !== 'grunt' && <span className="enemy-tier-tag elite">{SPECIES_TIERS[species.tier]}</span>}
              {known && statType.tag && <span className="enemy-tier-tag stat-type">{statType.tag}</span>}
            </div>
          </div>
        </div>
        <div className="bestiary-rows">
          <div className="bestiary-row">
            <span>出る階</span>
            <b>
              {unseen
                ? `${floorRange(species.floorFrom, species.floorTo)}のどこか`
                : species.floorNumbers.map((f) => `${f}階`).join('・')}
            </b>
          </div>
          <div className="bestiary-row">
            <span>系統</span>
            <b>{known ? SPECIES_FAMILIES[species.family] || '？' : '倒すと分かる'}</b>
          </div>
          <div className="bestiary-row">
            <span>強さの型</span>
            <b>{known ? `${statType.name}（${statType.note}）` : '倒すと分かる'}</b>
          </div>
        </div>
        <div className="bestiary-counts">
          <div className={`bestiary-count ${entry.seen > 0 ? 'on' : ''}`}>
            <span>出会った</span><b>{entry.seen}</b>
          </div>
          <div className={`bestiary-count ${entry.defeated > 0 ? 'on' : ''}`}>
            <span>⚔ 倒した</span><b>{entry.defeated}</b>
          </div>
          <div className={`bestiary-count ${entry.recruited > 0 ? 'on' : ''}`}>
            <span>🤝 仲間にした</span><b>{recruitable ? entry.recruited : '—'}</b>
          </div>
        </div>
        {!recruitable && <div className="equip-hint bestiary-note">{SPECIES_TIERS[species.tier]}は仲間にならない</div>}
        <button className="back-btn" onClick={onClose}>閉じる</button>
      </div>
    </div>
  )
}

export default function BestiaryScreen({ entries = {}, onBack }) {
  const [filter, setFilter] = useState('all') // 'all' か属性ID
  const [openId, setOpenId] = useState(null)   // 詳細を開いている種族ID
  const total = summarizeBestiary(entries)
  const blocks = BESTIARY_BLOCKS.filter((b) => filter === 'all' || b.zone === filter)
  const open = openId ? BESTIARY_SPECIES.find((sp) => sp.id === openId) : null
  const percent = total.total > 0 ? Math.round((total.defeated / total.total) * 100) : 0

  return (
    <div className="equip-screen">
      <div className="equip-header">
        <button className="dict-back" onClick={onBack}>← 拠点</button>
        <span className="dict-title">📕 図鑑（{total.defeated}/{total.total}）</span>
      </div>
      <div className="equip-body">
        <div className="bestiary-summary">
          <div className="bestiary-bar"><div className="bestiary-bar-fill" style={{ width: `${percent}%` }} /></div>
          <div className="bestiary-summary-row">
            <span>出会った <b>{total.seen}</b>/{total.total}</span>
            <span>⚔ 倒した <b>{total.defeated}</b>/{total.total}</span>
            <span>🤝 仲間 <b>{total.recruited}</b>/{total.recruitable}</span>
          </div>
        </div>

        {/* 絞り込み：全部／属性ごと（属性はアイコンと色だけで表す） */}
        <div className="bestiary-filters">
          <button className={`bestiary-filter ${filter === 'all' ? 'selected' : ''}`} onClick={() => setFilter('all')}>
            全部
          </button>
          {ELEMENT_IDS.map((id) => {
            const sum = summarizeBestiary(entries, BESTIARY_SPECIES.filter((sp) => sp.element === id))
            return (
              <button
                key={id}
                className={`bestiary-filter ${filter === id ? 'selected' : ''}`}
                style={{ '--elem-color': ELEMENT_COLORS[id] }}
                onClick={() => setFilter(id)}
              >
                <span className="bestiary-filter-icon">{ELEMENTS[id].icon}</span>
                <span className="bestiary-filter-count">{sum.defeated}/{sum.total}</span>
              </button>
            )
          })}
        </div>

        {blocks.map((block) => {
          const sum = summarizeBestiary(entries, block.species)
          const color = ELEMENT_COLORS[block.zone]
          return (
            <section key={block.index} className="bestiary-block" style={{ '--elem-color': color }}>
              <h3 className="bestiary-block-title">
                <span>{floorRange(block.floorFrom, block.floorTo)}</span>
                <span className="bestiary-block-count">{sum.defeated}/{sum.total}</span>
              </h3>
              <div className="bestiary-grid">
                {block.species.map((sp) => {
                  const entry = getBestiaryEntry(entries, sp.id)
                  const status = bestiaryStatus(entry)
                  const unseen = status === 'unseen'
                  return (
                    <button key={sp.id} className={`bestiary-cell ${status} tier-${sp.tier}`} onClick={() => setOpenId(sp.id)}>
                      <span className="bestiary-cell-no">{String(sp.no).padStart(3, '0')}</span>
                      {sp.tier !== 'grunt' && <span className="bestiary-cell-tier">{SPECIES_TIERS[sp.tier]}</span>}
                      <span className="bestiary-cell-sprite"><SpeciesSprite species={sp} hidden={unseen} size={48} /></span>
                      <span className="bestiary-cell-name">{unseen ? '？？？' : sp.name}</span>
                      <span className="bestiary-cell-marks">
                        {entry.defeated > 0 && <span className="bestiary-mark">⚔</span>}
                        {entry.recruited > 0 && <span className="bestiary-mark">🤝</span>}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
        <div className="equip-hint">
          敵と戦うと図鑑に載る。倒すと型と系統が分かる。{BESTIARY_BLOCKS[BESTIARY_BLOCKS.length - 1].floorTo + 1}階より先の敵は図鑑に載らない
        </div>
      </div>
      {open && <SpeciesDetail species={open} entry={getBestiaryEntry(entries, open.id)} onClose={() => setOpenId(null)} />}
    </div>
  )
}
