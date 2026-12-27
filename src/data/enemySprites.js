// 敵のドット絵データ
// 1文字=1ドット。色は属性色から自動で作るので、同じ形でも属性ごとに色違いになる
// 大きさは2種類：雑魚・エリート＝16×16／ボス＝24×24（絵の行数から自動で読む）
// 新しい敵を足すときは、属性ごとのファイル（src/data/species/）に種族と絵を足す。
//   書き方は docs/enemy-art/README.md、絵のルールは docs/enemy-art/RULES.md、検査は npm run check:sprites
import { SPECIES_SPRITES, SPECIES_BY_ID } from './enemySpecies.js'
import { BOSS_IDLE_FRAMES } from './species/bossIdle.js'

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

// 色違い（絵は同じで色だけ変える）。まだゲームには出していない。色は仮
// base：属性色→体色／accent：副色→副色
export const SPRITE_VARIANTS = {
  elder: { name: '上位種', base: (c) => mix(c, 0, 0.45), accent: (c) => mix(c, 0, 0.3) },
  rare: { name: 'レア個体', base: () => '#ffc928', accent: (c) => mix(c, 255, 0.35) },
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
  }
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
