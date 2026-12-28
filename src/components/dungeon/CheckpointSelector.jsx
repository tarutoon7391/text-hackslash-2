// チェックポイント選択：到達済みチェックポイントから出発階を選ぶ（初回は1階のみ）
// 4列で並べる。増えて枠に入りきらなくなった時だけ、この枠の中が縦に動く（画面全体は動かさない）
import { useEffect, useRef } from 'react'
import { ELEMENTS } from '../../data/elements.js'
import { floorToZoneElement } from '../../systems/dungeonState.js'

export default function CheckpointSelector({ checkpoints, selected, onSelect }) {
  const stripRef = useRef(null)
  // 選んでいるチェックポイント（最初は一番深い階）が枠の外にある時は、見える位置まで送っておく
  useEffect(() => {
    const strip = stripRef.current
    const btn = strip?.querySelector('.cp-btn.selected')
    if (!strip || !btn) return
    const top = btn.offsetTop - strip.offsetTop
    if (top < strip.scrollTop) strip.scrollTop = top
    else if (top + btn.offsetHeight > strip.scrollTop + strip.clientHeight) strip.scrollTop = top + btn.offsetHeight - strip.clientHeight
  }, [selected, checkpoints.length])
  return (
    <div className="cp-grid" ref={stripRef}>
      {checkpoints.map((floor) => {
        const elem = ELEMENTS[floorToZoneElement(floor)]
        return (
          <button
            key={floor}
            className={`cp-btn ${selected === floor ? 'selected' : ''}`}
            onClick={() => onSelect(floor)}
          >
            <span className="cp-floor">{floor}階</span>
            <span className="cp-zone">{elem.icon}{elem.name}</span>
          </button>
        )
      })}
    </div>
  )
}
