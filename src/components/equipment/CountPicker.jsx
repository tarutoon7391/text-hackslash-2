// 個数を選ぶ小さなポップアップ（重ねて持てる素材を選んだ時に出る）
// −／＋・つまみ・早見ボタンで個数を決めて「決定」。外をタッチするか「やめる」で、何も変えずに閉じる
import { useState } from 'react'
import { clampUse } from '../../systems/materials.js'
import { materialIcon } from './MaterialCell.jsx'

// material：選んだ素材（materials.js の重なり）／value：今選んでいる個数
// notes：上に出す説明の行／preview(個数)：その個数にした時どうなるかの1行
// quick：早見ボタン [{label, value}]／onConfirm(個数)／onClose
export default function CountPicker({ material, value = 0, notes = [], preview = () => '', quick = [], onConfirm, onClose }) {
  const max = material.count
  const [n, setN] = useState(() => clampUse(max, value > 0 ? value : 1))
  const set = (next) => setN(clampUse(max, next))
  return (
    <div className="popup-overlay count-overlay" onClick={(ev) => { if (ev.target === ev.currentTarget) onClose() }}>
      <div className={`count-pop elem-${material.element || 'none'}`} role="dialog" aria-modal="true" aria-label={`${material.name}の個数`}>
        <div className="count-title">{materialIcon(material)} {material.kind === 'book' ? `${'★'.repeat(material.skill.star)} ` : ''}{material.name}</div>
        {notes.filter(Boolean).map((line, i) => <div key={i} className="count-note">{line}</div>)}
        <div className="count-row">
          <button className="shard-btn" aria-label="1つ減らす" disabled={n <= 0} onClick={() => set(n - 1)}>−</button>
          <span className="count-num"><b>{n}</b><small>／{max}{material.unit}</small></span>
          <button className="shard-btn" aria-label="1つ増やす" disabled={n >= max} onClick={() => set(n + 1)}>＋</button>
        </div>
        {max > 1 && (
          <input
            className="count-range" type="range" min="0" max={max} step="1" value={n}
            aria-label="個数" onChange={(ev) => set(Number(ev.target.value))}
          />
        )}
        {quick.length > 0 && (
          <div className="count-quick">
            {quick.map((q) => (
              <button key={q.label} className={`filter-chip ${n === q.value ? 'selected' : ''}`} onClick={() => set(q.value)}>{q.label}</button>
            ))}
          </div>
        )}
        <div className="count-preview">{preview(n)}</div>
        <div className="compare-actions">
          <button className="equip-action-btn change" onClick={() => onConfirm(n)}>
            {n > 0 ? `${n}${material.unit}使う` : value > 0 ? '使わない' : '決定'}
          </button>
          <button className="equip-action-btn compare-remove" onClick={onClose}>やめる</button>
        </div>
      </div>
    </div>
  )
}
