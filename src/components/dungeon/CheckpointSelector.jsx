// チェックポイント選択：地面から建つ塔の形で、到達済みのチェックポイントから出発階を選ぶ（初回は1階のみ）
// 上ほど深い階。どの階も同じ大きさ
// 塔にてっぺんは無い。まだ行っていない階も、薄れながら画面の上まで続いて見せる（.tower-beyond。飾りなので押せない）
// 階が増えて画面に入りきらなくなった時だけ、行ける階の所が縦に動く（まだ行っていない所と土台、画面全体は動かさない）
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ELEMENTS } from '../../data/elements.js'
import { DUNGEON_CONFIG } from '../../data/dungeonConfig.js'
import { floorToZoneElement } from '../../systems/dungeonState.js'

const BEYOND_FLOORS = 20 // まだ行っていない階の数字を、いくつ上まで書くか（大きなPCの画面でも足りる数。はみ出した分は見えない）

export default function CheckpointSelector({ checkpoints, selected, onSelect }) {
  const floorsRef = useRef(null)
  const [more, setMore] = useState({ up: false, down: false }) // 塔の中が、上・下にまだ続いているか

  const updateMore = useCallback(() => {
    const el = floorsRef.current
    if (!el) return
    const up = el.scrollTop > 4
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 4
    setMore((prev) => (prev.up === up && prev.down === down ? prev : { up, down }))
  }, [])

  // 画面を開いた時は、いつも塔の一番上（一番深い階）から見せる
  useLayoutEffect(() => {
    if (floorsRef.current) floorsRef.current.scrollTop = 0
  }, [])

  // 選んでいる階が枠の外にある時は、見える位置まで送る（端が切れている階を押した時など。開いた時は一番上が選ばれているので動かない）
  useEffect(() => {
    const el = floorsRef.current
    const btn = el?.querySelector('.tower-floor.selected')
    if (!el || !btn) return
    const top = btn.offsetTop - el.offsetTop
    if (top < el.scrollTop) el.scrollTop = top
    else if (top + btn.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = top + btn.offsetHeight - el.clientHeight
    updateMore()
  }, [selected, checkpoints.length, updateMore])

  // 画面の大きさが変わった時（向きを変えた・アドレスバーが出入りした）
  useEffect(() => {
    window.addEventListener('resize', updateMore)
    return () => window.removeEventListener('resize', updateMore)
  }, [updateMore])

  const deepest = Math.max(...checkpoints)

  return (
    <div className="tower-scene">
      <div className="tower" role="group" aria-label="出発チェックポイント">
        <div className={`tower-beyond${more.up ? ' scrolled' : ''}`} aria-hidden="true">
          <div className="tower-beyond-wall">
            {Array.from({ length: BEYOND_FLOORS }, (_, i) => <span key={i}>{deepest + (i + 1) * DUNGEON_CONFIG.blockSize}階</span>)}
          </div>
          <i /><i /><i /><i />{/* 雲 */}
        </div>
        <div className="tower-window">
          <div className="tower-floors" ref={floorsRef} onScroll={updateMore}>
            {[...checkpoints].reverse().map((floor) => {
              const elem = ELEMENTS[floorToZoneElement(floor)]
              return (
                <button
                  key={floor}
                  className={`tower-floor ${selected === floor ? 'selected' : ''}`}
                  aria-pressed={selected === floor}
                  aria-label={`${floor}階、${elem.name}`}
                  onClick={() => onSelect(floor)}
                >
                  <span className="tower-floor-icon">{elem.icon}</span>
                  <span>{floor}階</span>
                </button>
              )
            })}
          </div>
          {more.up && <span className="tower-more up" aria-hidden="true">▲</span>}
          {more.down && <span className="tower-more down" aria-hidden="true">▼</span>}
        </div>
        <div className="tower-base">
          {/* 扉。出発する時に左右へ開く（SetupScreen が .departing を付ける） */}
          <div className="tower-door"><i className="tower-door-left" /><i className="tower-door-right" /></div>
        </div>
      </div>
    </div>
  )
}
