// 敵のドット絵データ
// 1文字=1ドット。色は属性色から自動で作るので、同じ形でも属性ごとに色違いになる
// 大きさは2種類：雑魚・エリート＝16×16／ボス＝24×24（絵の行数から自動で読む）
// 新しい敵を足すときは、属性ごとのファイル（src/data/species/）に種族と絵を足す。
//   書き方は docs/enemy-art/README.md、絵のルールは docs/enemy-art/RULES.md、検査は npm run check:sprites
import { SPECIES_SPRITES, SPECIES_BY_ID } from './enemySpecies.js'
import { BOSS_IDLE_FRAMES } from './species/bossIdle.js'
import { BACK_SPRITES } from './species/backs.js'

export const SPRITE_SIZE = 16      // 雑魚・エリートの1辺のマス数
export const BOSS_SPRITE_SIZE = 24 // ボスの1辺のマス数
export const SPRITE_SIZES = [SPRITE_SIZE, BOSS_SPRITE_SIZE]

// 絵に使える文字（これ以外は検査で止まる）
// 小文字 o/m/d/l＝属性色の系統。大文字 M/D/L＝副色の系統（種族ごとに accent で1色決める）
export const SPRITE_KEYS = {
  '.': '透明',
  o: '輪郭（属性色の濃色）',
  m: '本体（属性色）',
  d: '本体の影',
  l: 'ハイライト（属性色の明色）',
  M: '副色',
  D: '副色の影',
  L: '副色のハイライト',
  w: '白（目・牙）',
  k: '黒（瞳・濃い輪郭）',
  r: '赤（口の中・コア）',
  y: '黄',
  g: '灰',
}

// 副色を決めていない種族が M/D/L を使った時の色（検査では副色なしで M/D/L を使うと止まる）
export const DEFAULT_ACCENT = '#b8c0cc'

// 色違い（絵は同じで色だけ変える）。ゲームでの出かた・強さは dungeonConfig.js の variants（キーは同じ）
// base：属性色→体色／accent：副色→副色
// colors：パレットの一部を決め打ちで差し替える（無ければ体色・副色から自動で作る）
// glow：絵のまわりのぼんやりした光の色（黒い背景でも輪郭が沈まないようにする）
// sparkle：true なら、絵の上できらめき（白い十字）が点滅する
export const SPRITE_VARIANTS = {
  // 上位種：暗い体色。黒ではなく濃い紺に寄せて、どの属性でも「同じ種族の暗い版」に見えるようにする
  elder: {
    name: '上位種',
    base: (c) => blend(c, '#1c1436', 0.58),
    accent: (c) => blend(c, '#1c1436', 0.45),
    colors: { g: '#767e8e' }, // 固定色の灰（雲・金属・石）も少し暗くする
    glow: '#c0304a',
  },
  // レア個体：全身が金色。体色＝金、副色＝濃い金（銅色）の2色にして、副色で体を塗っている種族も金色に見えるようにする
  // 雷・光は元の体色が黄色〜クリーム色で金色と近いので、影を橙・ハイライトを白にして金属っぽくし、きらめきも足して見分ける
  rare: {
    name: 'レア個体',
    base: () => '#ffc21a',
    accent: () => '#d9861c',
    colors: {
      o: '#5e3600', d: '#d98c00', l: '#fff7d0',
      D: '#a85e0c', L: '#ffc46a',
      y: '#fff3c0', // 固定色の黄は金色の体に埋もれるので、クリーム色にずらす
      g: '#ffe08a', // 固定色の灰（雲・金属・石）は淡い金にする
    },
    glow: '#ffd94a',
    sparkle: true,
  },
}

export const ENEMY_SPRITES = {
  // 種族ごとの見た目（src/data/species/ の各ファイル）
  ...SPECIES_SPRITES,
  // 雑魚：角のある魔獣（正面向き）
  beast: [
    '..o..........o..',
    '.olo........olo.',
    '.omlo.oooo.olmo.',
    '..omoommmmoomo..',
    '..ommllmmmmmmo..',
    '.omlmmmmmmmmmmo.',
    '.omwwwmmmmwwwmo.',
    '.omwkkmmmmkkwmo.',
    '.ommmmmmmmmmmmo.',
    '.ommoooooooommo.',
    '.ommowrwrwrommo.',
    '.ommmoooooommmo.',
    '..ommmmmmmmmmo..',
    '..omoommmmoomo..',
    '.ommo.oooo.ommo.',
    '.ooo........ooo.',
  ],
  // ボス：兜をかぶった守護者（胸にコア）
  guardian: [
    '...o..oooo..o...',
    '..olooollloolo..',
    '..omommmmmmomo..',
    '...ommmmmmmmo...',
    '...okkwmmwkko...',
    '...ommmmmmmmo...',
    '.oooommmmmmoooo.',
    'olmmooooooooommo',
    'ommmomlmmmmommmo',
    'ommmommrrmmommmo',
    'oommommrrmmommoo',
    '.omoommmmmmoomo.',
    '.ooo.ommmmo.ooo.',
    '....ommoommo....',
    '...ommo..ommo...',
    '...oooo..oooo...',
  ],
}

// 16進カラーを白/黒に寄せる（t: 0〜1）
function mix(hex, target, t) {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  const out = ch.map((c) => Math.round(c + (target - c) * t))
  return `#${out.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

// 16進カラー2色を混ぜる（t: 0＝a のまま、1＝b）
function blend(a, b, t) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const out = [16, 8, 0].map((sh) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * t))
  return `#${out.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

// 属性色（本体色）からドット絵用のパレットを作る
// accent：種族の副色（M/D/L の色）／variant：色違い（SPRITE_VARIANTS のキー）
export function buildSpritePalette(baseColor, { accent = null, variant = null } = {}) {
  const v = SPRITE_VARIANTS[variant] || null
  const base = v ? v.base(baseColor) : baseColor
  const sub = v ? v.accent(accent || DEFAULT_ACCENT) : accent || DEFAULT_ACCENT
  return {
    o: mix(base, 0, 0.62),
    m: base,
    d: mix(base, 0, 0.32), // 本体の影
    l: mix(base, 255, 0.5),
    M: sub,
    D: mix(sub, 0, 0.32), // 副色の影
    L: mix(sub, 255, 0.5),
    y: '#ffdd00', // 黄（属性に関係なく固定）
    g: '#b8c0cc', // 灰（属性に関係なく固定）
    w: '#ffffff',
    k: '#0a0a0a',
    r: '#ff3355',
    // 色違いが決め打ちで差し替える色
    ...(v?.colors || {}),
  }
}

// 色違いのまわりの光の色（無ければ null）
export function getVariantGlow(variant) {
  return SPRITE_VARIANTS[variant]?.glow || null
}

// きらめき（レア個体用）を置く場所を絵から決める。戻り値：[{ x, y, cells: [[dx, dy, 濃さ]] }]（x,y は中心のマス）
// 絵の右上・左の中ほど・右下あたりに1つずつ。色違いでない時や、きらめきの無い色違いは空
export function buildSparkles(rows, variant) {
  if (!SPRITE_VARIANTS[variant]?.sparkle) return []
  const n = rows.length
  let minX = n, maxX = -1, minY = n, maxY = -1
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '.') continue
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  })
  if (maxX < 0) return []
  const clamp = (v) => Math.max(1, Math.min(n - 2, v))
  const big = [[0, 0, 1], [-1, 0, 0.75], [1, 0, 0.75], [0, -1, 0.75], [0, 1, 0.75]]
  const small = [[0, 0, 1]]
  const midY = Math.round((minY + maxY) / 2)
  return [
    { x: clamp(maxX - 1), y: clamp(minY + 1), cells: big },
    { x: clamp(minX + 1), y: clamp(midY), cells: small },
    { x: clamp(maxX - 2), y: clamp(maxY - 2), cells: small },
  ]
}

// 絵の1辺のマス数（16 か 24）
export function getSpriteSize(rows) {
  return rows.length
}

// 絵のキーから、その種族の副色を返す（決めていなければ null）
export function getSpriteAccent(spriteKey) {
  return SPECIES_BY_ID[spriteKey]?.accent || null
}

// 絵を「横に続く同じ色のかたまり」に分ける（描画用。透明は含めない）
// 戻り値：[{ x, y, width, ch }]
export function buildSpriteRuns(rows) {
  const runs = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      if (ch !== '.') runs.push({ x, y, width: end - x, ch })
      x = end
    }
  })
  return runs
}

// 敵定義から使うドット絵キーを決める（sprite指定が無ければボス/雑魚で出し分け）
export function resolveSpriteKey(enemyDef) {
  if (enemyDef?.sprite && ENEMY_SPRITES[enemyDef.sprite]) return enemyDef.sprite
  return enemyDef?.isBoss ? 'guardian' : 'beast'
}

// 後ろ姿の絵（塔の前に立つ時）。まだ用意していない絵は、正面の絵をそのまま使う
export function getBackSprite(spriteKey) {
  return BACK_SPRITES[spriteKey] || ENEMY_SPRITES[spriteKey]
}

// ===== 待機アニメ（2コマ目） =====
// 絵の中身から作る短い合言葉（FNV-1a）。2コマ目が「どの絵をもとに描いたか」を覚えておくのに使う
export function spriteHash(rows) {
  let h = 0x811c9dc5
  for (const ch of rows.join('\n')) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

// 待機アニメの2コマ目（絵の全部の行）を返す。無ければ null
// 2コマ目は「1コマ目から変わる行だけ」を持っている（src/data/species/bossIdle.js）
// 1コマ目の絵があとから描き直されていたら（合言葉が合わなければ）、ずれた絵を出さないよう null を返す
//   → その敵は今までどおり上下にゆれるだけになる。検査（npm run check:sprites）が知らせる
export function getIdleFrame(spriteKey) {
  const idle = BOSS_IDLE_FRAMES[spriteKey]
  const rows = ENEMY_SPRITES[spriteKey]
  if (!idle || !rows || idle.base !== spriteHash(rows)) return null
  return rows.map((row, y) => idle.rows[y] ?? row)
}
