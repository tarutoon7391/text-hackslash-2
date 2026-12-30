// 階の演出を画面に出す（絵は systems/floorScenes.js の純関数。ここは時間を進めて、粗いドットの canvas に塗るだけ）
// mode：'enter'＝ダンジョンに入った時（画面いっぱい）／'next'＝次の階へ進む時（敵がいる枠の中だけ。HPなどは見えたまま）
// 終わったら（またはタップで飛ばしたら）onDone を1回だけ呼ぶ。ボスの階は、部屋と「ボス階」の文字が赤くなる
import { useLayoutEffect, useMemo, useRef } from 'react'
import { ELEMENTS } from '../../data/elements.js'
import { ELEMENT_COLORS } from '../../data/colorPalette.js'
import { floorInBlock, floorToZoneElement, isBossFloor } from '../../systems/dungeonState.js'
import { FLOOR_SCENE_MS, buildSceneParty, drawFloorScene } from '../../systems/floorScenes.js'

const DOT = 3 // 1マスの大きさ（px）

export default function FloorScene({ mode, floor, jobId, partner = null, gear = null, onDone }) {
  const canvasRef = useRef(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const party = useMemo(() => buildSceneParty({ jobId, partner, gear }), [jobId, partner, gear])
  const element = floorToZoneElement(floor)
  const enter = mode === 'enter'
  const boss = isBossFloor(floor)

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const w = Math.max(60, Math.ceil((canvas.clientWidth || 390) / DOT))
    const h = Math.max(40, Math.ceil((canvas.clientHeight || 780) / DOT))
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext?.('2d')
    const paint = {
      rect(x, y, rw, rh, color, alpha = 1) {
        ctx.globalAlpha = alpha
        ctx.fillStyle = color
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh))
      },
    }
    const ms = FLOOR_SCENE_MS[mode]
    const day = document.documentElement.getAttribute('data-sky') === 'day'
    let start = null
    let frame = 0
    const draw = (t) => {
      if (!ctx) return
      ctx.clearRect(0, 0, w, h)
      drawFloorScene(paint, { t, w, h, enter, floor, color: ELEMENT_COLORS[element], day, ...party })
    }
    const tick = (now) => {
      if (start == null) start = now
      const t = Math.min(1, (now - start) / ms)
      draw(t)
      if (t < 1) frame = requestAnimationFrame(tick)
      else doneRef.current?.()
    }
    draw(0) // 最初の1コマを先に塗って、うしろの戦闘画面が一瞬見えるのを防ぐ
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`floor-scene ${mode}`} role="button" aria-label="演出を飛ばす" onClick={(ev) => { ev.stopPropagation(); doneRef.current?.() }}>
      <canvas ref={canvasRef} />
      <div className="floor-scene-label">
        {(enter || floorInBlock(floor) === 1) && (
          <div className="floor-scene-zone" style={{ color: ELEMENT_COLORS[element] }}>{ELEMENTS[element].icon} {ELEMENTS[element].name}属性ゾーン</div>
        )}
        <div className="floor-scene-floor">{floor}<small>階</small></div>
        {boss && <div className="floor-scene-boss">⚠️ ボス階</div>}
      </div>
    </div>
  )
}
