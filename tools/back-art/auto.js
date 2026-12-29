// 正面の絵から後ろ姿を作る：左右を入れかえて、顔（目・口）を体の色でうめる
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]]

export function makeBack(rows, { keep = '', drop = '', fill = null, mirror = true, belly = true } = {}) {
  const n = rows.length
  const g = rows.map((r) => (mirror ? [...r].reverse() : [...r]))
  const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? '.' : g[y][x])
  const comps = (test) => {
    const seen = new Set(), out = []
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (seen.has(y * n + x) || !test(at(x, y))) continue
      const ch = at(x, y), list = [[x, y]]
      seen.add(y * n + x)
      for (let i = 0; i < list.length; i++) for (const [dx, dy] of N4) {
        const a = list[i][0] + dx, b = list[i][1] + dy
        if (at(a, b) === ch && !seen.has(b * n + a)) { seen.add(b * n + a); list.push([a, b]) }
      }
      out.push({ ch, list })
    }
    return out
  }
  const holes = new Set()
  const add = (list) => list.forEach(([x, y]) => holes.add(y * n + x))
  const touches = (list, test) => list.some(([x, y]) => N8.some(([dx, dy]) => test(at(x + dx, y + dy), x + dx, y + dy)))
  for (const c of comps((ch) => ch !== '.')) {
    if (keep.includes(c.ch)) continue
    if (drop.includes(c.ch)) add(c.list)
    else if (c.ch === 'k' || c.ch === 'r') add(c.list)
    else if ('wyl'.includes(c.ch) && c.list.length <= 6 && touches(c.list, (ch) => ch === 'k')) add(c.list)
    else if (c.ch === 'w' && c.list.length <= 2 && !touches(c.list, (ch) => ch === '.')) add(c.list)
    else if (c.ch === 'o' && c.list.length <= 6 && !touches(c.list, (ch) => ch === '.')) add(c.list)
    else if (belly && c.ch === 'l' && c.list.length >= 4 && c.list.length < 30 && c.list.some(([x, y]) => y > n / 2 && Math.abs(x - n / 2 + 0.5) < 1.6)) add(c.list)
  }
  if (fill) { for (const id of holes) g[Math.floor(id / n)][id % n] = fill; holes.clear() }
  while (holes.size) {
    const next = []
    for (const id of holes) {
      const x = id % n, y = Math.floor(id / n), count = {}
      for (const [dx, dy] of N8) {
        const ch = at(x + dx, y + dy)
        if (holes.has((y + dy) * n + x + dx) || ch === '.' || ch === 'o') continue
        count[ch] = (count[ch] || 0) + ('ld'.includes(ch) ? 0.5 : 1)
      }
      const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0]
      if (best) next.push([x, y, best[0], id])
    }
    if (!next.length) { for (const id of holes) g[Math.floor(id / n)][id % n] = 'm'; break }
    for (const [x, y, ch, id] of next) { g[y][x] = ch; holes.delete(id) }
  }
  return g.map((r) => r.join(''))
}
