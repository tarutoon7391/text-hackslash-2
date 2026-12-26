// ドット絵（文字グリッド）を数える・測るための関数。検査（check.js）と見本シート（sheet.js）が使う
// ゲーム本体はここを読まない

export const TRANSPARENT = '.'
// 輪郭として数える文字（外周はこのどちらかで囲む）
export const OUTLINE_CHARS = ['o', 'k']

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]]

// 範囲の外は透明として読む
export function cellAt(rows, x, y) {
  if (y < 0 || y >= rows.length) return TRANSPARENT
  const row = rows[y]
  if (x < 0 || x >= row.length) return TRANSPARENT
  return row[x]
}

export function isOpaque(rows, x, y) {
  return cellAt(rows, x, y) !== TRANSPARENT
}

// 不透明なマスを「つながったかたまり」に分ける（斜めもつながりに数える）
export function findComponents(rows) {
  const size = rows.length
  const seen = new Set()
  const components = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (!isOpaque(rows, x, y) || seen.has(`${x},${y}`)) continue
      const cells = []
      const stack = [[x, y]]
      seen.add(`${x},${y}`)
      while (stack.length) {
        const [cx, cy] = stack.pop()
        cells.push({ x: cx, y: cy })
        for (const [dx, dy] of N8) {
          const nx = cx + dx
          const ny = cy + dy
          if (isOpaque(rows, nx, ny) && !seen.has(`${nx},${ny}`)) {
            seen.add(`${nx},${ny}`)
            stack.push([nx, ny])
          }
        }
      }
      components.push(cells)
    }
  }
  return components.sort((a, b) => b.length - a.length)
}

// 外周（透明か枠の外に上下左右で触れているマス）のうち、輪郭の文字でないもの
export function findOutlineGaps(rows) {
  const gaps = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      if (ch === TRANSPARENT || OUTLINE_CHARS.includes(ch)) continue
      if (N4.some(([dx, dy]) => !isOpaque(rows, x + dx, y + dy))) gaps.push({ x, y, ch })
    }
  })
  return gaps
}

// 1マス幅の縞：1マスずつ2色が交互に4マス以上続く並び（例 mdmd）。横と縦の両方を見る
export function findStripes(rows, minLength = 4) {
  const size = rows.length
  const found = []
  const scan = (get, dir) => {
    for (let line = 0; line < size; line++) {
      let start = 0
      while (start < size) {
        const a = get(line, start)
        const b = get(line, start + 1)
        if (a === TRANSPARENT || b === TRANSPARENT || a === b || start + 1 >= size) { start++; continue }
        let end = start + 2
        while (end < size && get(line, end) === (((end - start) % 2 === 0) ? a : b)) end++
        if (end - start >= minLength) {
          found.push(dir === 'h' ? { x: start, y: line, dir, length: end - start } : { x: line, y: start, dir, length: end - start })
          start = end
        } else start++
      }
    }
  }
  scan((line, i) => cellAt(rows, i, line), 'h')
  scan((line, i) => cellAt(rows, line, i), 'v')
  return found
}

// 同じ色の隣（上下左右）がいない1マスだけの点。目や光の粒では普通に出るので、数で見る
export function findSingles(rows) {
  const singles = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      if (ch === TRANSPARENT) continue
      if (!N4.some(([dx, dy]) => cellAt(rows, x + dx, y + dy) === ch)) singles.push({ x, y, ch })
    }
  })
  return singles
}

// 光の向き：明るい色（l/L）の重心が、影（d/D）の重心より左上にあるか
// 両方を2マス以上使っている絵だけ判定する。戻り値 null は判定なし
export function lightDirection(rows) {
  const sum = { light: { x: 0, y: 0, n: 0 }, shade: { x: 0, y: 0, n: 0 } }
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      const key = ch === 'l' || ch === 'L' ? 'light' : ch === 'd' || ch === 'D' ? 'shade' : null
      if (!key) continue
      sum[key].x += x
      sum[key].y += y
      sum[key].n++
    }
  })
  if (sum.light.n < 2 || sum.shade.n < 2) return null
  const dx = sum.shade.x / sum.shade.n - sum.light.x / sum.light.n
  const dy = sum.shade.y / sum.shade.n - sum.light.y / sum.light.n
  // 影が光より右下にあるほど大きい。左上からの光なら正になる
  return { dx, dy, score: dx + dy }
}

// 絵1枚ぶんの集計
export function analyzeSprite(rows) {
  const size = rows.length
  const chars = {}
  let opaque = 0
  let x0 = Infinity
  let x1 = -Infinity
  let y0 = Infinity
  let y1 = -Infinity
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      chars[ch] = (chars[ch] || 0) + 1
      if (ch === TRANSPARENT) continue
      opaque++
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  })
  const components = findComponents(rows)
  const main = components[0] || []
  return {
    size,
    rowLengths: rows.map((r) => r.length),
    chars,
    opaque,
    fillRatio: size ? opaque / (size * size) : 0,
    bbox: opaque ? { x0, y0, x1, y1, width: x1 - x0 + 1, height: y1 - y0 + 1 } : null,
    bottomRow: opaque ? y1 : null,
    components,
    // 本体（一番大きいかたまり）から離れているマス
    detached: components.slice(1).flat(),
    mainSize: main.length,
    outlineGaps: findOutlineGaps(rows),
    stripes: findStripes(rows),
    singles: findSingles(rows),
    light: lightDirection(rows),
    usesAccent: ['M', 'D', 'L'].some((ch) => chars[ch]),
  }
}

// シルエット（不透明かどうかだけ）の重なり具合。1に近いほど似ている
// 大きさが違う絵どうしは比べない（null）
export function silhouetteSimilarity(rowsA, rowsB) {
  if (rowsA.length !== rowsB.length) return null
  let best = 0
  // 1マスずらした位置も試す（置き場所だけ違う絵を見つけるため）
  for (let sy = -1; sy <= 1; sy++) {
    for (let sx = -1; sx <= 1; sx++) {
      let both = 0
      let either = 0
      for (let y = 0; y < rowsA.length; y++) {
        for (let x = 0; x < rowsA.length; x++) {
          const a = isOpaque(rowsA, x, y)
          const b = isOpaque(rowsB, x + sx, y + sy)
          if (a && b) both++
          if (a || b) either++
        }
      }
      if (either && both / either > best) best = both / either
    }
  }
  return best
}
