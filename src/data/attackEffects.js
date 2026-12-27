// 攻撃演出（敵のドット絵の上に重ねる、コマ送りのドット絵アニメーション）
// 24x24マスのドットを、1コマずつ切り替えて動かす。絵は1コマずつ手で持たず、
// 「どのコマでどのマスを何色で塗るか」を関数で作っている（種類を増やしやすく、コマ数も変えやすい）
//
// 色のキー：w＝白（芯）／c＝その攻撃の色（属性色や刃の色）／d＝cを暗くした色（残像）／y＝黄（火花・炎の中心）
// 演出を足す時：下のEFFECTSに「コマの配列を返す関数」を1つ足し、resolveEffectKindで出し分けを書く

export const FX_GRID = 24      // 1辺のマス数
export const FX_FRAME_MS = 60  // 1コマの表示時間（ミリ秒）

// ---- 描画の部品（1コマ＝Map「x,y」→色キー） ----
function newFrame() { return new Map() }
function plot(frame, x, y, color) {
  const px = Math.round(x), py = Math.round(y)
  if (px < 0 || py < 0 || px >= FX_GRID || py >= FX_GRID) return
  frame.set(`${px},${py}`, color)
}
function line(frame, x0, y0, x1, y1, color, thick = 1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps
    const y = y0 + ((y1 - y0) * i) / steps
    for (let t = 0; t < thick; t++) plot(frame, x + t, y, color)
  }
}
function ring(frame, cx, cy, r, color, gap = 1) {
  const n = Math.max(8, Math.round(r * 7))
  for (let i = 0; i < n; i += gap) {
    const a = (Math.PI * 2 * i) / n
    plot(frame, cx + Math.cos(a) * r, cy + Math.sin(a) * r, color)
  }
}
function burst(frame, cx, cy, r0, r1, rays, color, offset = 0) {
  for (let i = 0; i < rays; i++) {
    const a = (Math.PI * 2 * i) / rays + offset
    line(frame, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, color)
  }
}
// 2次ベジェ曲線の一部（t0〜t1）を描く。斬撃の弧に使う
function arc(frame, p0, p1, p2, t0, t1, color, thick = 1) {
  const pt = (t) => [
    (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
    (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
  ]
  const n = 40
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n
    const [x, y] = pt(t)
    for (let k = 0; k < thick; k++) { plot(frame, x + k, y, color); plot(frame, x, y + k, color) }
  }
}
// 塗りつぶしの円・四角（種族の攻撃の動きで使う）
function disc(frame, cx, cy, r, color) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 0.5) plot(frame, cx + dx, cy + dy, color)
}
function box(frame, x0, y0, x1, y1, color) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) plot(frame, x, y, color)
}
// 円の一部（a0〜a1ラジアン）。音波や風の弧に使う
function arcRing(frame, cx, cy, r, a0, a1, color) {
  const n = Math.max(6, Math.round(r * (a1 - a0) * 1.5))
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    plot(frame, cx + Math.cos(a) * r, cy + Math.sin(a) * r, color)
  }
}
// 折れ線
function polyline(frame, pts, color, thick = 1) {
  for (let i = 0; i < pts.length - 1; i++) line(frame, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], color, thick)
}
// 毎回同じ並びになる疑似乱数（演出の形を固定するため）
function seeded(seed) {
  let s = seed
  return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
}
const toFrames = (frames) => frames.map((f) => [...f.entries()].map(([key, color]) => {
  const [x, y] = key.split(',').map(Number)
  return { x, y, color }
}))

// ---- 斬撃1本を「進んでいくコマ」に分けて描く共通処理 ----
function slashInto(frame, p0, p1, p2, progress, thick) {
  // progress 0〜1：刃先の位置。刃先は白く太く、通った跡は色つき→暗い色で残る
  const head = Math.min(1, progress)
  const tail = Math.max(0, progress - 0.55)
  if (progress <= 1.3) {
    arc(frame, p0, p1, p2, Math.max(0, tail - 0.25), tail, 'd', 1)
    arc(frame, p0, p1, p2, tail, head, 'c', thick)
    arc(frame, p0, p1, p2, Math.max(tail, head - 0.3), head, 'w', thick)
  } else {
    arc(frame, p0, p1, p2, 0.15, 0.85, 'd', 1) // 最後に細い残像だけ残す
  }
}

// ---- 演出の定義（コマの配列を返す） ----
export const EFFECTS = {
  // 剣：右上から左下へ弧を描いて斬る
  slash() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      slashInto(fr, [21, 2], [17, 17], [2, 21], (f + 1) / 4, 2)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 大剣：真上から叩き割り、地面で衝撃が広がる
  heavySlash() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const bottom = Math.min(20, 4 + f * 6)
      if (f < 4) {
        for (let x = 10; x <= 13; x++) line(fr, x, Math.max(0, bottom - 12), x, bottom, x === 10 || x === 13 ? 'c' : 'w')
      } else {
        line(fr, 11, 2, 11, 20, 'd'); line(fr, 12, 2, 12, 20, 'd')
      }
      if (f >= 3) {
        const spread = (f - 2) * 3
        line(fr, 12 - spread, 21, 12 + spread, 21, f < 5 ? 'w' : 'c')
        line(fr, 12 - spread + 1, 20, 12 - spread - 1, 18 - (f - 3), 'c')
        line(fr, 12 + spread - 1, 20, 12 + spread + 1, 18 - (f - 3), 'c')
        plot(fr, 12 - spread - 1, 16 - (f - 3) * 2, 'y'); plot(fr, 12 + spread + 1, 16 - (f - 3) * 2, 'y')
      }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 双剣：左右から続けて2回斬る（×の字）
  doubleSlash() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      slashInto(fr, [3, 3], [13, 9], [20, 21], (f + 1) / 3, 1)
      if (f >= 2) slashInto(fr, [20, 3], [10, 9], [3, 21], (f - 1) / 3, 1)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 弓：左から矢が飛んできて刺さり、火花が散る
  arrow() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      const tip = Math.min(13, 2 + f * 5)
      line(fr, Math.max(0, tip - 9), 12, tip, 12, f < 3 ? 'w' : 'c')
      plot(fr, tip - 1, 11, 'c'); plot(fr, tip - 1, 13, 'c'); plot(fr, tip - 2, 10, 'c'); plot(fr, tip - 2, 14, 'c')
      if (f < 3) { plot(fr, tip - 9, 11, 'd'); plot(fr, tip - 9, 13, 'd') } // 矢羽
      if (f >= 2) burst(fr, 14, 12, (f - 2) * 2, (f - 2) * 2 + 2, 8, f < 4 ? 'y' : 'd', 0.4)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 杖：中心から魔力の輪が広がる
  magicBurst() {
    const frames = []
    const rnd = seeded(7)
    const sparks = Array.from({ length: 10 }, () => [rnd() * Math.PI * 2, 3 + rnd() * 7])
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      ring(fr, 12, 12, 2 + f * 2, f < 4 ? 'c' : 'd')
      if (f > 0) ring(fr, 12, 12, f * 2 - 1, 'd', 2)
      if (f < 3) { ring(fr, 12, 12, 1, 'w'); plot(fr, 12, 12, 'w') }
      for (const [a, r] of sparks) if (r < 3 + f * 2 && r > f) plot(fr, 12 + Math.cos(a) * r, 12 + Math.sin(a) * r, 'w')
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 魔導書：魔法陣（ひし形と円）が現れて、最後に十字に光る
  rune() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const r = Math.min(9, 3 + f * 2)
      if (f < 5) {
        // ひし形（コマごとに45度ずつ向きを変えて回っているように見せる）
        const off = f % 2 === 0 ? 0 : Math.PI / 4
        for (let i = 0; i < 4; i++) {
          const a0 = off + (Math.PI / 2) * i, a1 = off + (Math.PI / 2) * (i + 1)
          line(fr, 12 + Math.cos(a0) * r, 12 + Math.sin(a0) * r, 12 + Math.cos(a1) * r, 12 + Math.sin(a1) * r, 'c')
        }
        ring(fr, 12, 12, r, 'd', 2)
        plot(fr, 12, 12, 'w')
      }
      if (f >= 4) {
        const len = (f - 3) * 4
        line(fr, 12 - len, 12, 12 + len, 12, f === 6 ? 'd' : 'w'); line(fr, 12, 12 - len, 12, 12 + len, f === 6 ? 'd' : 'w')
      }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 属性を持たない仲間モンスター：3本の爪あと
  claw() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      const len = Math.min(1, (f + 1) / 3)
      for (const dx of [-5, 0, 5]) {
        const x0 = 15 + dx, y0 = 3, x1 = x0 - 8 * len, y1 = y0 + 17 * len
        line(fr, x0, y0, x1, y1, f < 4 ? 'c' : 'd', 2)
        if (f < 3) plot(fr, x1, y1, 'w')
      }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 汎用の打撃：星形の衝撃
  impact() {
    const frames = []
    for (let f = 0; f < 5; f++) {
      const fr = newFrame()
      burst(fr, 12, 12, f * 2, f * 2 + 3, 8, f < 3 ? 'w' : 'd')
      burst(fr, 12, 12, f, f + 2, 8, 'c', Math.PI / 8)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 火：下から炎の柱が立ちのぼる
  fire() {
    const frames = []
    const rnd = seeded(3)
    const cols = Array.from({ length: 14 }, () => rnd())
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const power = [0.35, 0.7, 1, 1, 0.8, 0.5, 0.25][f]
      cols.forEach((seed, i) => {
        const x = 5 + i
        const center = 1 - Math.abs(i - 6.5) / 7
        const h = Math.round((6 + center * 13) * power * (0.75 + 0.25 * Math.sin(seed * 9 + f * 2)))
        for (let k = 0; k < h; k++) {
          const ratio = k / h
          plot(fr, x, 22 - k, ratio < 0.3 && center > 0.5 ? 'w' : ratio < 0.6 ? 'y' : 'c')
        }
      })
      for (let i = 0; i < 4; i++) plot(fr, 6 + ((i * 5 + f * 3) % 12), 20 - f * 3 - i * 2, 'y') // 舞い上がる火の粉
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 水：水柱が上がり、しぶきが飛び散る
  water() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const h = [6, 13, 18, 16, 10, 5, 0][f]
      for (let k = 0; k < h; k++) {
        const w = k < 3 ? 3 : k > h - 3 ? 1 : 2
        for (let dx = -w; dx <= w; dx++) plot(fr, 12 + dx, 22 - k, Math.abs(dx) === w ? 'c' : k % 4 === 0 ? 'w' : 'c')
      }
      if (f >= 2) {
        const t = f - 2
        for (let i = 0; i < 6; i++) {
          const dir = i < 3 ? -1 : 1
          const vx = (1.5 + (i % 3)) * dir
          plot(fr, 12 + vx * (t + 1), 6 - 4 + t * t * 0.9 + (i % 3) * 2, i % 2 ? 'w' : 'c')
        }
      }
      if (f >= 3) line(fr, 12 - (f - 2) * 3, 22, 12 + (f - 2) * 3, 22, 'd')
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 雷：上から稲妻が落ちて、ちらついて消える
  thunder() {
    const zig = [[13, 0], [9, 6], [14, 9], [8, 15], [13, 17], [10, 23]]
    const bolt = (fr, color, thick) => { for (let i = 0; i < zig.length - 1; i++) line(fr, zig[i][0], zig[i][1], zig[i + 1][0], zig[i + 1][1], color, thick) }
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) bolt(fr, 'w', 1)
      if (f === 1) { bolt(fr, 'c', 3); bolt(fr, 'w', 1); line(fr, 14, 9, 19, 12, 'c'); line(fr, 8, 15, 3, 18, 'c') }
      if (f === 3) { bolt(fr, 'w', 2); line(fr, 14, 9, 20, 11, 'w'); line(fr, 8, 15, 2, 19, 'w'); burst(fr, 10, 22, 1, 4, 6, 'y') }
      if (f === 4) { bolt(fr, 'd', 1); burst(fr, 10, 22, 3, 6, 6, 'c') }
      if (f === 5) burst(fr, 10, 22, 6, 8, 6, 'd')
      frames.push(fr) // f===2 は何も描かない（ちらつき）
    }
    return toFrames(frames)
  },
  // 土：地面から岩のトゲが突き出す
  earth() {
    const frames = []
    const spikes = [[6, 9], [12, 16], [18, 11]] // [中心x, 高さ]
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      const grow = [0.3, 0.75, 1, 1, 0.9, 0.6][f]
      for (const [cx, height] of spikes) {
        const h = Math.round(height * grow)
        for (let k = 0; k < h; k++) {
          const w = Math.max(0, Math.round(3 * (1 - k / h)))
          for (let dx = -w; dx <= w; dx++) plot(fr, cx + dx, 22 - k, dx === -w ? 'w' : dx === w ? 'd' : 'c')
        }
      }
      if (f >= 1 && f <= 3) for (let i = 0; i < 6; i++) plot(fr, 3 + i * 4, 21 - f * 4 - (i % 2) * 3, 'd') // 飛び散る石
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 光：十字の光が広がり、放射状にきらめく
  light() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      const len = [3, 7, 11, 11, 8, 4][f]
      const col = f < 4 ? 'w' : 'c'
      line(fr, 12 - len, 12, 12 + len, 12, col); line(fr, 12, 12 - len, 12, 12 + len, col)
      line(fr, 12 - len, 11, 12 + len, 11, 'c'); line(fr, 11, 12 - len, 11, 12 + len, 'c')
      burst(fr, 12, 12, 2, Math.round(len * 0.6), 4, 'y', Math.PI / 4)
      if (f >= 2) ring(fr, 12, 12, 3 + f, 'd', 3)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 闇：外から輪が縮んで集まり、中心で弾ける
  dark() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      if (f < 4) {
        ring(fr, 12, 12, 10 - f * 3, 'c')
        ring(fr, 12, 12, 11 - f * 3, 'd', 2)
        plot(fr, 12, 12, 'w')
      } else {
        const r = (f - 3) * 3
        burst(fr, 12, 12, r - 2, r + 1, 8, f < 6 ? 'c' : 'd', Math.PI / 8)
        ring(fr, 12, 12, r, 'd', 2)
        if (f === 4) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) plot(fr, 12 + dx, 12 + dy, 'w')
      }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // ===== 種族の攻撃の動き（敵・仲間モンスターの通常攻撃。色は本体の属性の色） =====
  // どの種族がどれを使うかは src/data/speciesTraits.js の fx

  // かみつき：上下の牙が閉じて、噛んだ所で火花が散る
  bite() {
    const frames = []
    const gaps = [8, 5, 2, 0, 0, 1]
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      const gap = gaps[f]
      const tooth = f < 4 ? 'w' : f === 4 ? 'c' : 'd'
      const gum = f < 5 ? 'c' : 'd'
      const top = 11 - gap // 上の牙の先
      const bottom = 12 + gap // 下の牙の先
      line(fr, 2, top - 5, 21, top - 5, gum); line(fr, 2, bottom + 5, 21, bottom + 5, gum)
      for (const tx of [4, 9, 14, 19]) for (let k = 0; k < 5; k++) for (let dx = -(k >> 1); dx <= k >> 1; dx++) plot(fr, tx + dx, top - k, tooth)
      for (const tx of [7, 12, 17]) for (let k = 0; k < 5; k++) for (let dx = -(k >> 1); dx <= k >> 1; dx++) plot(fr, tx + dx, bottom + k, tooth)
      if (f === 3) burst(fr, 12, 11.5, 1, 4, 8, 'y', 0.3)
      if (f === 4) burst(fr, 12, 11.5, 4, 7, 8, 'y', 0.3)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // ついばみ：右上からくちばしが2回つつく
  peck() {
    const frames = []
    const tips = [[16, 6], [12, 13], [15, 8], [12, 13], [12, 13], null]
    tips.forEach((tip, f) => {
      const fr = newFrame()
      if (tip && f < 4) {
        const [tx, ty] = tip
        for (let k = 0; k < 9; k++) {
          const w = Math.floor(k / 3)
          for (let dx = -w; dx <= w; dx++) plot(fr, tx + k * 0.6 + dx, ty - k, Math.abs(dx) === w && w > 0 ? 'c' : 'w')
        }
      }
      if (f === 1 || f === 3) burst(fr, 12, 14, 1, 3, 6, 'y', 0.5)
      if (f === 4) { burst(fr, 12, 14, 3, 6, 6, 'c', 0.5); ring(fr, 12, 14, 2, 'w') }
      if (f === 5) burst(fr, 12, 14, 6, 8, 6, 'd', 0.5)
      frames.push(fr)
    })
    return toFrames(frames)
  },
  // しっぽ打ち：左から右へ、下を回って太くなぎ払う
  tail() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      slashInto(fr, [1, 5], [12, 27], [23, 5], (f + 1) / 4, 3)
      if (f >= 3) for (let i = 0; i < 5; i++) plot(fr, 4 + i * 4, 21 - (f - 3) * 2 - (i % 2), 'd') // 舞い上がる砂ぼこり
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // たいあたり：左から体ごと突っ込んで、ぶつかった所で衝撃が広がる
  tackle() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) { disc(fr, 4, 12, 3, 'c') }
      if (f === 1) { for (const y of [8, 12, 16]) line(fr, 0, y, 5, y, 'd'); disc(fr, 9, 12, 4, 'c'); plot(fr, 8, 10, 'w'); plot(fr, 9, 10, 'w') }
      if (f === 2) { for (const y of [9, 15]) line(fr, 2, y, 8, y, 'd'); disc(fr, 13, 12, 5, 'w'); burst(fr, 13, 12, 6, 8, 8, 'y') }
      if (f === 3) { burst(fr, 12, 12, 3, 9, 8, 'w'); ring(fr, 12, 12, 6, 'c') }
      if (f === 4) { burst(fr, 12, 12, 7, 11, 8, 'c'); ring(fr, 12, 12, 9, 'd', 2) }
      if (f === 5) burst(fr, 12, 12, 10, 12, 8, 'd')
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 針：左上から細い針が刺さり、刺さった所から波紋が広がる
  sting() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) line(fr, 1, 1, 5, 5, 'w')
      if (f === 1) { line(fr, 1, 1, 11, 11, 'c'); line(fr, 9, 9, 12, 12, 'w') }
      if (f === 2) { line(fr, 4, 4, 13, 13, 'c'); line(fr, 11, 11, 13, 13, 'w'); ring(fr, 13, 13, 2, 'y') }
      if (f === 3) { line(fr, 8, 8, 13, 13, 'd'); ring(fr, 13, 13, 4, 'c'); plot(fr, 13, 13, 'w'); plot(fr, 13, 16, 'y') }
      if (f === 4) { ring(fr, 13, 13, 6, 'c', 2); plot(fr, 13, 18, 'y'); plot(fr, 13, 19, 'y') }
      if (f === 5) { ring(fr, 13, 13, 8, 'd', 3); plot(fr, 13, 21, 'd') }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 吐きかけ：左上から玉が山なりに飛んできて、はじけてしたたる
  spit() {
    const frames = []
    const path = [[3, 9], [7, 5], [10, 7], [12, 12]]
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f < 4) {
        if (f > 0) disc(fr, path[f - 1][0], path[f - 1][1], 1, 'd')
        disc(fr, path[f][0], path[f][1], f === 3 ? 3 : 2, 'c')
        plot(fr, path[f][0] - 1, path[f][1] - 1, 'w')
      }
      if (f >= 3) {
        const r = 4 + (f - 3) * 3
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8 + 0.4
          plot(fr, 12 + Math.cos(a) * r, 12 + Math.sin(a) * r * 0.8, f < 5 ? 'c' : 'd')
          if (f === 3) plot(fr, 12 + Math.cos(a) * (r - 1), 12 + Math.sin(a) * (r - 1) * 0.8, 'w')
        }
      }
      if (f >= 4) for (const [x, len] of [[9, 3], [12, 5], [15, 2]]) line(fr, x, 14, x, 14 + len + (f - 4) * 2, f === 4 ? 'c' : 'd') // したたり
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // なぐる：こぶしが奥から迫ってきて、当たった所で星が散る
  punch() {
    const frames = []
    const fist = (fr, h) => {
      box(fr, 12 - h, 12 - h + 1, 12 + h - 1, 12 + h - 1, 'c')
      line(fr, 12 - h + 1, 12 - h, 12 + h - 2, 12 - h, 'w') // 上のふち（光）
      if (h >= 4) {
        for (const x of [12 - Math.round(h / 2), 12, 12 + Math.round(h / 2) - 1]) line(fr, x, 12 - h + 1, x, 12, 'd') // 指の境目
        line(fr, 12 - h, 13, 12 + h - 3, 13, 'd') // 親指
      }
    }
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) fist(fr, 2)
      if (f === 1) fist(fr, 4)
      if (f === 2) { fist(fr, 6); burst(fr, 12, 12, 8, 10, 8, 'y', Math.PI / 8) }
      if (f === 3) { burst(fr, 12, 12, 4, 10, 8, 'y'); ring(fr, 12, 12, 3, 'w') }
      if (f === 4) { burst(fr, 12, 12, 8, 11, 8, 'c'); ring(fr, 12, 12, 6, 'd', 2) }
      if (f === 5) burst(fr, 12, 12, 10, 12, 8, 'd')
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 叩きつけ：上から槌が落ちてきて、地面で衝撃が走る
  smash() {
    const frames = []
    const hammer = (fr, top, head, edge) => {
      box(fr, 11, 0, 12, top, 'd') // 柄
      box(fr, 6, top, 17, top + 6, head)
      line(fr, 6, top, 17, top, edge); line(fr, 6, top + 6, 17, top + 6, edge)
    }
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) hammer(fr, 0, 'c', 'w')
      if (f === 1) hammer(fr, 7, 'c', 'w')
      if (f === 2) { hammer(fr, 14, 'w', 'w'); line(fr, 4, 22, 19, 22, 'y') }
      if (f === 3) { hammer(fr, 14, 'c', 'd'); line(fr, 1, 22, 22, 22, 'w'); for (const x of [3, 20]) { plot(fr, x, 19, 'y'); plot(fr, x, 17, 'y') } }
      if (f === 4) { hammer(fr, 14, 'd', 'd'); line(fr, 0, 22, 23, 22, 'c'); for (const [x, y] of [[2, 16], [21, 16], [5, 14], [18, 14]]) plot(fr, x, y, 'c') }
      if (f === 5) { line(fr, 0, 22, 23, 22, 'd'); for (const [x, y] of [[1, 13], [22, 13], [5, 11], [18, 11]]) plot(fr, x, y, 'd') }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 突き：右から一直線に突き抜ける（槍・角・細剣）
  thrust() {
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) { line(fr, 18, 12, 23, 12, 'w'); plot(fr, 19, 11, 'c'); plot(fr, 19, 13, 'c') }
      if (f === 1) { line(fr, 11, 12, 23, 12, 'c'); line(fr, 8, 12, 12, 12, 'w'); for (const [x, y] of [[10, 11], [10, 13], [12, 10], [12, 14]]) plot(fr, x, y, 'w') }
      if (f === 2) { line(fr, 1, 12, 22, 12, 'w'); line(fr, 5, 11, 19, 11, 'c'); line(fr, 5, 13, 19, 13, 'c'); burst(fr, 12, 12, 2, 4, 4, 'y', Math.PI / 4) }
      if (f === 3) { line(fr, 2, 12, 20, 12, 'd'); line(fr, 3, 9, 13, 9, 'c'); line(fr, 9, 15, 20, 15, 'c'); ring(fr, 12, 12, 3, 'w') }
      if (f === 4) { line(fr, 2, 9, 8, 9, 'd'); line(fr, 14, 15, 21, 15, 'd'); ring(fr, 12, 12, 5, 'c') }
      if (f === 5) ring(fr, 12, 12, 7, 'd', 2)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 光線：太い光の帯が横切る
  beam() {
    const frames = []
    const widths = [0, 1, 2, 2, 1, 0]
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      const w = widths[f]
      for (let dy = -w - 1; dy <= w + 1; dy++) line(fr, 0, 12 + dy, 23, 12 + dy, Math.abs(dy) > w ? (f < 4 ? 'c' : 'd') : f < 5 ? 'w' : 'd')
      if (f >= 1 && f <= 4) for (let i = 0; i < 6; i++) plot(fr, (i * 5 + f * 3) % 24, 12 + (i % 2 ? -1 : 1) * (w + 3 + (i % 3)), 'y') // 光の粒
      if (f === 2 || f === 3) ring(fr, 12, 12, 4 + f, 'c', 2)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // ブレス：右上から吐いた息が、広がりながら吹きつける
  breath() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const rnd = seeded(11 + f * 7)
      const reach = Math.min(1, (f + 1) / 3) // どこまで届いているか
      const from = Math.max(0, (f - 3) / 3) // 消えはじめた根元
      for (let t = from; t <= reach; t += 0.035) {
        const cx = 22 - t * 19; const cy = 2 + t * 19
        const w = 1 + t * 7 // 先へ行くほど広がる
        for (let k = -w; k <= w; k += 0.7) {
          if (rnd() > (f >= 5 ? 0.35 : 0.8)) continue // すき間を作ってゆらめかせる
          const edge = Math.abs(k) / w
          plot(fr, cx + k * 0.7, cy + k * 0.7, f >= 5 ? 'd' : edge < 0.3 && t < 0.6 ? 'w' : edge < 0.65 ? 'y' : 'c')
        }
      }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 踏みつけ：上から足が落ちてきて、地面が揺れる
  stomp() {
    const frames = []
    const foot = (fr, top, color) => {
      box(fr, 9, 0, 14, top, 'd') // すね
      box(fr, 7, top, 17, top + 5, color)
      line(fr, 6, top + 5, 18, top + 5, color === 'd' ? 'd' : 'w') // 足の裏
    }
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) foot(fr, 0, 'c')
      if (f === 1) foot(fr, 7, 'c')
      if (f === 2) { foot(fr, 15, 'c'); line(fr, 4, 22, 20, 22, 'y') }
      if (f === 3) { foot(fr, 15, 'c'); line(fr, 1, 22, 23, 22, 'w'); for (const x of [2, 5, 19, 22]) plot(fr, x, 19 - (x % 2) * 2, 'y') }
      if (f === 4) { foot(fr, 15, 'd'); line(fr, 0, 22, 23, 22, 'c'); for (const x of [1, 4, 20, 23]) plot(fr, x, 15 - (x % 2) * 2, 'c') }
      if (f === 5) { line(fr, 0, 22, 23, 22, 'd'); for (const x of [1, 5, 19, 23]) plot(fr, x, 12 - (x % 2) * 2, 'd') }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // はばたき・つむじ風：三日月形の風が3つ、左から右へ流れる
  gust() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      for (let i = 0; i < 3; i++) {
        const x0 = -4 + f * 5 - i * 4
        const cy = 5 + i * 7
        const color = f + 1 > 5 + i * 0.5 ? 'd' : 'c'
        arc(fr, [x0, cy - 4], [x0 + 7, cy], [x0, cy + 4], 0, 1, color, 1)
        arc(fr, [x0 + 1, cy - 2], [x0 + 5, cy], [x0 + 1, cy + 2], 0, 1, color === 'd' ? 'd' : 'w', 1)
        line(fr, x0 - 6, cy, x0 - 2, cy, 'd') // 風の尾
      }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // むち：右上からしなって、先が弾ける（舌・ヒゲ・つる・触手・糸）
  whip() {
    const frames = []
    const shapes = [
      [[22, 2], [20, 14], [14, 9]],
      [[22, 2], [8, 0], [6, 12]],
      [[22, 2], [2, 6], [10, 19]],
      [[22, 2], [4, 8], [11, 19]],
      [[22, 2], [8, 10], [12, 18]],
    ]
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      const sh = shapes[Math.min(f, 4)]
      if (f < 5) {
        arc(fr, sh[0], sh[1], sh[2], 0, 1, f < 3 ? 'c' : 'd', f < 3 ? 2 : 1)
        if (f < 3) arc(fr, sh[0], sh[1], sh[2], 0.8, 1, 'w', 2)
      }
      const [ex, ey] = shapes[2][2]
      if (f === 2) burst(fr, ex, ey, 1, 3, 8, 'y')
      if (f === 3) { burst(fr, ex, ey, 3, 6, 8, 'y'); ring(fr, ex, ey, 2, 'w') }
      if (f === 4) burst(fr, ex, ey, 6, 8, 8, 'c')
      if (f === 5) burst(fr, ex, ey, 8, 10, 8, 'd')
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 回転：歯のついた輪が回りながら削る（車輪・歯車・ドリル）
  spin() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const rot = f * 0.45
      const body = f < 5 ? 'c' : 'd'
      ring(fr, 12, 12, 6, body)
      burst(fr, 12, 12, 6, 9, 6, f < 5 ? 'w' : 'd', rot) // 歯
      burst(fr, 12, 12, 2, 5, 3, body, rot) // スポーク
      ring(fr, 12, 12, 2, f < 5 ? 'w' : 'd')
      if (f >= 1 && f <= 4) for (let i = 0; i < 4; i++) {
        const a = rot * 2 + (Math.PI / 2) * i
        plot(fr, 12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11, 'y') // 火花
      }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // にらみ：大きな目が開いて、視線の波が広がる
  gaze() {
    const frames = []
    const open = [0, 2, 4, 5, 5, 2, 0]
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const h = open[f]
      const lid = f < 5 ? 'c' : 'd'
      arc(fr, [3, 12], [12, 12 - h * 2], [21, 12], 0, 1, lid, 1)
      arc(fr, [3, 12], [12, 12 + h * 2], [21, 12], 0, 1, lid, 1)
      if (h >= 4) { ring(fr, 12, 12, 3, 'w'); disc(fr, 12, 12, 1, f === 3 ? 'y' : 'w') }
      else if (h >= 2) disc(fr, 12, 12, 1, 'w')
      if (f === 3) ring(fr, 12, 12, 8, 'y', 2)
      if (f === 4) ring(fr, 12, 12, 10, 'c', 2)
      if (f === 5) ring(fr, 12, 12, 11, 'd', 3)
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 弾：左から3発、順番に飛んできて当たる
  shot() {
    const frames = []
    const lanes = [7, 12, 17]
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      lanes.forEach((y, i) => {
        const t = f - i
        if (t < 0) return
        const x = 2 + t * 6
        if (x <= 14) {
          box(fr, x, y, x + 1, y + 1, 'w')
          line(fr, x - 3, y, x - 1, y, 'c'); line(fr, x - 3, y + 1, x - 1, y + 1, 'c')
          line(fr, x - 6, y, x - 4, y, 'd')
        } else if (t <= 4) {
          const r = (t - 2) * 2
          burst(fr, 15, y + 0.5, r - 1, r + 1, 6, t === 3 ? 'y' : 'd', 0.3)
        }
      })
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // まとわりつく：火の玉のような物が3つ、渦を巻いて集まる（霊）
  haunt() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const r = Math.max(1.5, 9.5 - f * 1.6)
      if (f < 6) for (let i = 0; i < 3; i++) {
        const base = (Math.PI * 2 * i) / 3 + f * 0.8
        for (let k = 6; k >= 0; k--) {
          const a = base - k * 0.24
          const rr = r + k * 0.5
          const x = 12 + Math.cos(a) * rr; const y = 12 + Math.sin(a) * rr
          if (k === 0) { disc(fr, x, y, 1, 'w') } // 頭
          else if (k <= 3) { box(fr, Math.round(x), Math.round(y), Math.round(x) + 1, Math.round(y) + 1, 'c') } // 太い尾
          else plot(fr, x, y, 'd') // 尾の先
        }
      }
      if (f === 5) { burst(fr, 12, 12, 2, 5, 6, 'y'); disc(fr, 12, 12, 1, 'w') }
      if (f === 6) { burst(fr, 12, 12, 5, 8, 6, 'c'); ring(fr, 12, 12, 9, 'd', 3) }
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 大鎌：右から大きな三日月を描いて刈り取る
  scythe() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      const p = (f + 1) / 4
      if (p <= 1.3) arc(fr, [21, 5], [3, 12], [21, 19], Math.max(0, p - 0.8), Math.min(1, p - 0.2), 'd', 1) // 内側の影
      slashInto(fr, [21, 1], [-7, 12], [21, 23], p, 3)
      if (f === 4) burst(fr, 8, 12, 2, 5, 6, 'y')
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 音波：左から輪の波が3つ、順番に広がる（歌・叫び・太鼓・鐘）
  sonic() {
    const frames = []
    for (let f = 0; f < 7; f++) {
      const fr = newFrame()
      for (let i = 0; i < 3; i++) {
        const r = (f - i) * 4 + 3
        if (r < 3 || r > 24) continue
        arcRing(fr, 0, 12, r, -0.75, 0.75, r > 18 ? 'd' : i === 0 ? 'w' : 'c')
        if (i === 0 && r <= 18) arcRing(fr, 0, 12, r - 1, -0.6, 0.6, 'c')
      }
      if (f >= 2 && f <= 4) for (const [x, y] of [[14, 5], [17, 12], [14, 19]]) plot(fr, x + f, y, 'y')
      frames.push(fr)
    }
    return toFrames(frames)
  },
  // 放電：横に走る小さな稲妻が、ちらつきながら2本
  zap() {
    const a = [[0, 8], [5, 13], [9, 7], [14, 14], [18, 9], [23, 13]]
    const b = [[0, 16], [4, 11], [10, 17], [15, 10], [20, 16], [23, 12]]
    const frames = []
    for (let f = 0; f < 6; f++) {
      const fr = newFrame()
      if (f === 0) polyline(fr, a, 'w')
      if (f === 1) { polyline(fr, a, 'c', 2); polyline(fr, a, 'w'); polyline(fr, b, 'w') }
      if (f === 2) for (const [x, y] of [a[2], a[4], b[1], b[3]]) plot(fr, x, y, 'y') // ちらつき（火花だけ残る）
      if (f === 3) { polyline(fr, b, 'c', 2); polyline(fr, b, 'w'); polyline(fr, a, 'd'); for (const [x, y] of [a[1], a[3], b[2], b[4]]) burst(fr, x, y, 1, 2, 4, 'y') }
      if (f === 4) { polyline(fr, b, 'd'); for (const [x, y] of [a[1], a[3], b[2], b[4]]) burst(fr, x, y, 2, 3, 4, 'c') }
      if (f === 5) for (const [x, y] of [a[1], a[3], b[2], b[4]]) burst(fr, x, y, 3, 4, 4, 'd')
      frames.push(fr)
    }
    return toFrames(frames)
  },
}

// コマは何度呼んでも同じなので、1回作ったら使い回す
const frameCache = {}
export function getEffectFrames(kind) {
  const key = EFFECTS[kind] ? kind : 'impact'
  if (!frameCache[key]) frameCache[key] = EFFECTS[key]()
  return frameCache[key]
}

// 武器種ごとの通常の演出
const WEAPON_EFFECT = {
  sword: 'slash',
  greatsword: 'heavySlash',
  dualblades: 'doubleSlash',
  bow: 'arrow',
  staff: 'magicBurst',
  tome: 'rune',
}

// どの演出を出すか決める
// source：誰の攻撃か（'player' | 'ally' | 'enemy'）／skillElement：属性スキルならその属性／weaponType：プレイヤーの武器種
// element：その攻撃の属性（モンスターの攻撃は本体の属性になる）／speciesFx：その種族の通常攻撃の動き（speciesTraits.js の fx）
// - モンスター（敵・仲間）のスキル → その属性の演出
// - モンスターの通常攻撃 → 種族の動き（かみつき・ひっかき など）。種族の動きが無ければ本体の属性の演出（属性も無ければ爪）
// - プレイヤーの属性スキル（火・水・雷・土・光・闇）→ その属性の演出
// - それ以外（プレイヤーの通常攻撃・無属性スキル）→ 武器種の演出
export function resolveEffectKind({ source, skillElement = null, weaponType = null, element = null, speciesFx = null }) {
  if (source === 'ally' || source === 'enemy') {
    if (skillElement && EFFECTS[skillElement]) return skillElement
    if (speciesFx && EFFECTS[speciesFx]) return speciesFx
    return element && EFFECTS[element] ? element : 'claw'
  }
  if (skillElement && EFFECTS[skillElement]) return skillElement
  return WEAPON_EFFECT[weaponType] || 'impact'
}
