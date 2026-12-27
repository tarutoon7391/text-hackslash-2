// ゲームのデータ（src/data/species/）と名簿（roster.js）を集めて、検査と見本シートが使う形にまとめる
import { ENEMY_SPRITES, SPRITE_SIZES, SPRITE_KEYS, spriteHash, getIdleFrame } from '../../../src/data/enemySprites.js'
import { BOSS_IDLE_FRAMES } from '../../../src/data/species/bossIdle.js'
import { ALL_SPECIES, SPRITE_SOURCES, SPECIES_FAMILIES, SPECIES_TIERS } from '../../../src/data/enemySpecies.js'
import { DUNGEON_CONFIG } from '../../../src/data/dungeonConfig.js'
import {
  ROSTER, ROSTER_BY_ID, LEGACY_SPECIES_IDS, STAT_TYPES, STANCES, SLOT_ORDER, ZONE_ORDER, CYCLE_COUNT,
} from '../roster.js'
import { SPRITE_EXCEPTIONS, GENERIC_SPRITES } from '../exceptions.js'
import { SAMPLE_SPRITES } from '../samples.js'

const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

// ゲームに入っている絵を、検査用の形で返す
export function collectGameSprites() {
  return Object.entries(ENEMY_SPRITES).map(([key, rows]) => {
    const species = ALL_SPECIES.find((sp) => sp.id === key) || null
    const entry = ROSTER_BY_ID[key] || null
    const generic = GENERIC_SPRITES[key] || null
    return {
      key,
      rows,
      name: species?.name || generic?.name || key,
      element: species?.element || null,
      tier: species?.tier || generic?.tier || 'grunt',
      stance: entry?.stance || 'ground',
      accent: species?.accent || null,
      // 24×24に描き直した既存ボスは、新しい絵と同じ基準で見る
      legacy: (LEGACY_SPECIES_IDS.includes(key) && rows.length !== 24) || Boolean(generic),
      generic: Boolean(generic),
      exception: SPRITE_EXCEPTIONS[key] || null,
      sample: false,
    }
  })
}

// 仕様の見本（samples.js）を、検査用の形で返す
export function collectSampleSprites() {
  return SAMPLE_SPRITES.map((s) => {
    const entry = ROSTER_BY_ID[s.id] || null
    return {
      key: `見本:${s.id}`,
      rows: s.rows,
      name: `${entry?.name || s.id}（見本）`,
      title: s.title,
      note: s.note,
      element: entry?.element || null,
      tier: entry?.tier || 'grunt',
      stance: entry?.stance || 'ground',
      accent: s.accent || null,
      legacy: false,
      generic: false,
      exception: s.exception || null,
      sample: true,
    }
  })
}

// 名簿そのものの整合（数・重複・書き間違い）
export function checkRoster() {
  const out = []
  const err = (message) => out.push({ key: '名簿', level: 'error', rule: '名簿', message })
  const want = ZONE_ORDER.length * CYCLE_COUNT * SLOT_ORDER.length
  if (ROSTER.length !== want) err(`名簿は${want}種のはずが${ROSTER.length}種`)
  for (const element of ZONE_ORDER) {
    for (let cycle = 1; cycle <= CYCLE_COUNT; cycle++) {
      const slots = ROSTER.filter((e) => e.element === element && e.cycle === cycle).map((e) => e.slot)
      if (!sameList(slots, SLOT_ORDER)) err(`${element} の${cycle}周目の枠が ${SLOT_ORDER.join(',')} の並びでない（今は ${slots.join(',')}）`)
    }
  }
  const seenId = new Map()
  const seenName = new Map()
  for (const e of ROSTER) {
    if (!/^[a-z][A-Za-z0-9]*$/.test(e.id)) err(`id「${e.id}」は英小文字で始まる英数字にする`)
    if (seenId.has(e.id)) err(`id「${e.id}」が重複`)
    if (seenName.has(e.name)) err(`名前「${e.name}」が重複（${seenName.get(e.name)} と ${e.id}）`)
    seenId.set(e.id, true)
    seenName.set(e.name, e.id)
    if (!(e.family in SPECIES_FAMILIES)) err(`${e.id}：系統「${e.family}」は SPECIES_FAMILIES にない`)
    if (!(e.statType in STAT_TYPES)) err(`${e.id}：ステータスの型「${e.statType}」は STAT_TYPES にない`)
    if (!(e.stance in STANCES)) err(`${e.id}：立ち方「${e.stance}」は ground か float`)
    if (!e.look) err(`${e.id}：見た目のひとことが空`)
    if (e.id in GENERIC_SPRITES) err(`${e.id}：汎用の絵と同じキーは使えない`)
  }
  for (const id of LEGACY_SPECIES_IDS) if (!ROSTER_BY_ID[id]) err(`既存の種族「${id}」が名簿にない`)
  // 名簿の型と、ゲームの型（倍率の表）が同じ顔ぶれ・同じ名前か
  const gameTypes = DUNGEON_CONFIG.statTypes
  if (!sameList(Object.keys(STAT_TYPES), Object.keys(gameTypes))) err(`ステータスの型が、名簿（${Object.keys(STAT_TYPES).join(',')}）とゲーム（${Object.keys(gameTypes).join(',')}）で違う`)
  for (const [id, t] of Object.entries(STAT_TYPES)) if (gameTypes[id] && gameTypes[id].name !== t.name) err(`ステータスの型「${id}」の名前が、名簿（${t.name}）とゲーム（${gameTypes[id].name}）で違う`)
  return out
}

// ゲームの種族データと絵・名簿の食い違い
export function checkGameData() {
  const out = []
  const err = (key, message) => out.push({ key, level: 'error', rule: 'データ', message })
  // 同じキーの絵が2つのファイルにある
  const owner = new Map()
  for (const [file, sprites] of Object.entries(SPRITE_SOURCES)) {
    for (const [key, rows] of Object.entries(sprites)) {
      if (owner.has(key)) err(key, `同じキーの絵が ${owner.get(key)}.js と ${file}.js の両方にある`)
      owner.set(key, file)
      if (rows.length === 24 && file !== 'bosses') err(key, `24×24の絵は bosses.js に置く（今は ${file}.js）`)
      if (file === 'bosses' && rows.length !== 24) err(key, 'bosses.js には24×24の絵だけを置く')
    }
  }
  const ids = new Set()
  for (const sp of ALL_SPECIES) {
    if (ids.has(sp.id)) err(sp.id, '種族の id が重複')
    ids.add(sp.id)
    if (!(sp.tier in SPECIES_TIERS)) err(sp.id, `格「${sp.tier}」は grunt / elite / boss のどれか`)
    if (!(sp.family in SPECIES_FAMILIES)) err(sp.id, `系統「${sp.family}」は SPECIES_FAMILIES にない`)
    if (!ENEMY_SPRITES[sp.id]) err(sp.id, '種族に絵がない（絵のキーは種族の id と同じにする）')
    const entry = ROSTER_BY_ID[sp.id]
    if (!entry) {
      err(sp.id, '名簿（tools/enemy-art/roster.js）にない種族')
      continue
    }
    for (const [field, label] of [['name', '名前'], ['element', '属性'], ['cycle', '周'], ['tier', '格'], ['family', '系統'], ['statType', 'ステータスの型']]) {
      if (sp[field] !== entry[field]) err(sp.id, `${label}が名簿と違う（データ：${sp[field]}／名簿：${entry[field]}）`)
    }
    if (!sameList(sp.floors || [], entry.floorsInBlock)) {
      err(sp.id, `出る階（floors）が名簿の枠 ${entry.slot} と違う（データ：${(sp.floors || []).join(',')}／名簿：${entry.floorsInBlock.join(',')}）`)
    }
  }
  for (const key of Object.keys(ENEMY_SPRITES)) {
    if (!ids.has(key) && !(key in GENERIC_SPRITES)) err(key, '絵はあるが種族の定義がない')
    if (!SPRITE_SIZES.includes(ENEMY_SPRITES[key].length)) err(key, `絵の行数は ${SPRITE_SIZES.join(' か ')}`)
  }
  // 仲間の保存データが使っているキーが消えていないか
  for (const id of [...LEGACY_SPECIES_IDS, ...Object.keys(GENERIC_SPRITES)]) {
    if (!ENEMY_SPRITES[id]) err(id, '既存の絵のキーがなくなっている（仲間の保存データがこのキーで絵を覚えている）')
  }
  for (const key of Object.keys(SPRITE_EXCEPTIONS)) {
    if (!ENEMY_SPRITES[key]) err(key, '例外（exceptions.js）に書いてあるが、その絵がない')
  }
  return out
}

// 待機アニメの2コマ目（src/data/species/bossIdle.js）の検査
// 形式の間違い（知らないキー・行番号・長さ・文字）はエラー
// 1コマ目が描き直されて合言葉が合わなくなった物は「参考」で知らせる（ゲームでは2コマ目を出さず、上下にゆれるだけになる）
export function checkIdleFrames() {
  const out = []
  const push = (key, level, message) => out.push({ key, level, rule: '待機アニメ', message })
  for (const [key, idle] of Object.entries(BOSS_IDLE_FRAMES)) {
    const rows = ENEMY_SPRITES[key]
    if (!rows) { push(key, 'error', '2コマ目はあるが、その絵（1コマ目）がない'); continue }
    const now = spriteHash(rows)
    // 1コマ目が描き直された物：2コマ目は古い絵に合わせた物なので、中身の検査はせずに知らせるだけ（描き直した側の検査を止めない）
    if (idle.base !== now) {
      push(key, 'note', `1コマ目が描き直されている。2コマ目は使われず、上下にゆれるだけになる（2コマ目を描き直して base を '${now}' にする）`)
      continue
    }
    const entries = Object.entries(idle.rows || {})
    if (entries.length === 0) push(key, 'error', '2コマ目の行（rows）が空')
    for (const [y, row] of entries) {
      if (!/^\d+$/.test(y) || Number(y) >= rows.length) push(key, 'error', `行番号 ${y} は 0〜${rows.length - 1} にする`)
      else if (row.length !== rows.length) push(key, 'error', `${y}行目の長さが ${row.length}（${rows.length} にする）`)
      else if ([...row].some((ch) => !(ch in SPRITE_KEYS))) push(key, 'error', `${y}行目に使えない文字がある`)
      else if (row === rows[Number(y)]) push(key, 'error', `${y}行目が1コマ目と同じ（変わる行だけを書く）`)
    }
  }
  return out
}

// 待機アニメの進み具合：2コマ目を持っている絵と、そのうち今ゲームで使われている絵
export function idleProgress() {
  const keys = Object.keys(BOSS_IDLE_FRAMES)
  const active = keys.filter((key) => getIdleFrame(key))
  return { total: keys.length, active: active.length, stale: keys.filter((key) => !active.includes(key)) }
}

// 名簿の進み具合
export function rosterProgress() {
  const drawn = ROSTER.filter((e) => ENEMY_SPRITES[e.id])
  const bossAt16 = drawn.filter((e) => e.tier === 'boss' && ENEMY_SPRITES[e.id].length === 16)
  return {
    total: ROSTER.length,
    drawn: drawn.length,
    bossAt16: bossAt16.length,
    // 描く絵の残り：まだ絵がない種族＋16×16のままのボス
    remaining: ROSTER.length - drawn.length + bossAt16.length,
  }
}
