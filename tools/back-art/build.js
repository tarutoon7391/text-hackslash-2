// 塔の前に立たせる後ろ姿を作る：node tools/back-art/build.js
//   仲間モンスター → src/data/species/backs.js ／ 職業 → src/data/jobBacks.js
// 正面の絵を描き直した時・種族を足した時は、もう一度これを動かす
import fs from 'node:fs'
import { ALL_SPECIES } from '../../src/data/enemySpecies.js'
import { ENEMY_SPRITES } from '../../src/data/enemySprites.js'
import { makeBack } from './auto.js'
import { HAND, OPS } from './draw.js'
import { JOB_BACKS, JOB_BACK_ARM, JOB_BACK_CLOTH, JOB_BACK_HANDS, JOB_BACK_WEAPON, JOB_BACK_WEAR, JOB_COLORS } from './jobs.js'

// 絵のまわりに輪郭（o）を付ける
function outline(g) {
  const body = g.map((r) => r.map((c) => c !== '.' && c !== 'o'))
  return g.map((r, y) => r.map((c, x) => (c === '.' && (body[y - 1]?.[x] || body[y + 1]?.[x] || body[y][x - 1] || body[y][x + 1]) ? 'o' : c)).join(''))
}

function fromHand(half) {
  const g = Array.from({ length: 16 }, () => Array(16).fill('.'))
  half.forEach((row, i) => {
    const r = row === '' ? '.'.repeat(16) : row.length === 8 ? row + [...row].reverse().join('') : row
    if (r.length !== 16) throw new Error(`行の長さ：${row}`)
    g[i + 1] = [...r]
  })
  return outline(g)
}

function fromFront(rows, { paint = [], ...opts } = {}) {
  const g = makeBack(rows, opts).map((r) => [...r])
  for (const [x, y, x2, y2, ch] of paint) {
    for (let b = y; b <= y2; b++) for (let a = x; a <= x2; a++) if (ch === '.' || !'.o'.includes(g[b][a])) g[b][a] = ch
  }
  return g.map((r) => r.join(''))
}

const out = {}
for (const { id, tier } of ALL_SPECIES) {
  if (tier === 'boss') continue // ボスは仲間にならない
  out[id] = HAND[id] ? fromHand(HAND[id]) : fromFront(ENEMY_SPRITES[id], OPS[id])
}
// 種族が決まる前からいる汎用の絵（古いセーブの仲間が使っている）
for (const [id, rows] of Object.entries(ENEMY_SPRITES)) if (!out[id] && rows.length < 24) out[id] = fromFront(rows, OPS[id])

const list = (o) => Object.entries(o).map(([id, rows]) => `  ${id}: [\n${rows.map((r) => `    '${r}',`).join('\n')}\n  ],`).join('\n')
fs.writeFileSync(new URL('../../src/data/species/backs.js', import.meta.url), `// 仲間モンスターの後ろ姿（塔の前に立つ時の絵）。tools/back-art/build.js が作るので、ここは直接直さない
export const BACK_SPRITES = {
${list(out)}
}
`)

const drawJob = (rects) => {
  const g = Array.from({ length: 24 }, () => Array(24).fill('.'))
  for (const [x, y, w, h, c] of rects) for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) g[b][a] = c
  return outline(g)
}
const jobs = Object.fromEntries(Object.entries(JOB_BACKS).map(([id, rects]) => [id, drawJob(rects)]))
// 素手の後ろ姿：描き込みの武器（JOB_BACK_WEAPON）の四角だけ抜いて描く。付けている武器の絵を持たせる時に使う
const same = (a, b) => a.every((v, i) => v === b[i])
const without = (id, ...lists) => {
  const rects = JOB_BACKS[id]
  const drop = lists.flatMap((list) => list[id] || [])
  for (const w of drop) if (!rects.some((r) => same(r, w))) throw new Error(`${id}：抜く四角 ${JSON.stringify(w)} が絵の中に無い`)
  return drawJob(rects.filter((r) => !drop.some((w) => same(r, w))))
}
const bare = Object.fromEntries(Object.keys(JOB_BACKS).map((id) => [id, without(id, JOB_BACK_WEAPON)]))
// 腕を下ろした後ろ姿：武器と、前に出した腕を抜いて描く。武器を背中に背負う時・横に浮かす時に使う
const free = Object.fromEntries(Object.keys(JOB_BACKS).map((id) => [id, without(id, JOB_BACK_WEAPON, JOB_BACK_ARM)]))
fs.writeFileSync(new URL('../../src/data/jobBacks.js', import.meta.url), `// 職業の後ろ姿（塔の前に立つ時の絵）。tools/back-art/build.js が作るので、ここは直接直さない（もとは tools/back-art/jobs.js）
export const JOB_BACK_COLORS = ${JSON.stringify(JOB_COLORS)}

export const JOB_BACK_SPRITES = {
${list(jobs)}
}

// 素手の後ろ姿（描き込みの武器を抜いた絵）。付けている武器の絵を持たせる時に使う（src/systems/heroLook.js）
export const JOB_BACK_BARE_SPRITES = {
${list(bare)}
}

// 腕を下ろした後ろ姿（武器と、前に出した腕を抜いた絵）。武器を背中に背負う時・横に浮かす時に使う
export const JOB_BACK_FREE_SPRITES = {
${list(free)}
}

// 武器を持つ手：x, y＝柄を合わせるマス／side＝武器が体のどちら側に出るか（1＝右、-1＝左）
export const JOB_BACK_HANDS = ${JSON.stringify(JOB_BACK_HANDS)}

// 服の色の文字 [明るい方, 影]：鎧を付けると、ここが鎧の属性の色になる
export const JOB_BACK_CLOTH = ${JSON.stringify(JOB_BACK_CLOTH)}

// 鎧を着せる所：bottom＝鎧の絵の下の端を合わせる行／keep＝鎧の上に描き直すマス（rect＝[左, 上, 右, 下] の中、chars＝その文字のマス）
export const JOB_BACK_WEAR = ${JSON.stringify(JOB_BACK_WEAR)}
`)
console.log(`モンスター ${Object.keys(out).length}・職業 ${Object.keys(jobs).length}`)
