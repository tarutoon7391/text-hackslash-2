// 図鑑のスモークテスト：node test/bestiary-smoke.js で実行
// 1. 図鑑に載る種族と総数（種族データから自動で決まる）
// 2. 記録（出会った・倒した・仲間にした）
// 3. 旧セーブ互換（図鑑が無かった頃のセーブ・壊れた値）
// 4. 実際の敵生成とのつながり（1〜90階の敵は全部図鑑に載る／91階以降は載らない）

import { ALL_SPECIES, PLAYABLE_CYCLES, getSpawnTableForFloor } from '../src/data/enemySpecies.js'
import { DUNGEON_CONFIG } from '../src/data/dungeonConfig.js'
import { PIXEL_ICONS, EMOJI_TO_ICON, ICON_SIZE, PALETTE } from '../src/data/pixelIcons.js'
import { generateEnemy } from '../src/systems/enemyGenerator.js'
import { createMonsterFromEnemy, migrateMonsters } from '../src/systems/monsterState.js'
import {
  BESTIARY_BLOCKS, BESTIARY_SPECIES, BESTIARY_TOTAL, bestiaryStatus, canRecruitSpecies, getBestiaryEntry,
  migrateBestiary, recordDefeated, recordRecruited, recordSeen, speciesIdOf, summarizeBestiary, syncBestiaryFromMonsters,
} from '../src/systems/bestiaryState.js'

let passCount = 0
let failCount = 0

function check(label, cond, detail = '') {
  if (cond) {
    passCount++
    console.log(`  ✅ ${label}`)
  } else {
    failCount++
    console.log(`  ❌ ${label} ${detail}`)
  }
}

// ============================================================
console.log('====== 1. 図鑑に載る種族と総数 ======')
const playable = ALL_SPECIES.filter((sp) => sp.cycle <= PLAYABLE_CYCLES)
check(`総数は種族データから数える（${BESTIARY_TOTAL}種）`, BESTIARY_TOTAL === playable.length && BESTIARY_TOTAL === 144, `実際: ${BESTIARY_TOTAL}`)
check('同じ種族が2回載っていない', new Set(BESTIARY_SPECIES.map((sp) => sp.id)).size === BESTIARY_TOTAL)
check('ゲームに出る種族は全部載っている', playable.every((sp) => BESTIARY_SPECIES.some((b) => b.id === sp.id)))
check('通し番号は1から順番', BESTIARY_SPECIES.every((sp, i) => sp.no === i + 1))
check('ブロックは5階ごと・18個（1〜90階）',
  BESTIARY_BLOCKS.length === 18 && BESTIARY_BLOCKS.every((b, i) => b.floorFrom === i * 5 + 1 && b.floorTo === i * 5 + 5))
check('ブロックの属性は階の属性と同じ',
  BESTIARY_BLOCKS.every((b) => b.zone === DUNGEON_CONFIG.zoneRotation[b.index % DUNGEON_CONFIG.zoneRotation.length]))
check('各ブロックは8種で、最後がボス・その前がエリート',
  BESTIARY_BLOCKS.every((b) => b.species.length === 8 && b.species[7].tier === 'boss' && b.species[6].tier === 'elite'))
const ember = BESTIARY_SPECIES.find((sp) => sp.id === 'ember')
check('ヒノコは1・2階、属性は火', ember.floorNumbers.join(',') === '1,2' && ember.element === 'fire')
const furnace = BESTIARY_SPECIES.find((sp) => sp.id === 'furnaceColossus')
check('溶鉱炉の巨兵（2周目の火のボス）は35階', furnace.floorNumbers.join(',') === '35')
check('出る階の表示は、実際にその階の候補に入っている', BESTIARY_SPECIES.every((sp) => sp.floorNumbers.every((f) => {
  const table = getSpawnTableForFloor(f, DUNGEON_CONFIG.blockSize)
  return table && (table.candidates.some((c) => c.id === sp.id) || table.elite?.id === sp.id)
})))
const all = summarizeBestiary({})
check('何も記録が無い時の集計は全部0', all.total === 144 && all.seen === 0 && all.defeated === 0 && all.recruited === 0)
check('仲間にできる数にボスは入らない（144−18＝126）',
  all.recruitable === 126 && !canRecruitSpecies(furnace) && canRecruitSpecies(ember), `実際: ${all.recruitable}`)

// ============================================================
console.log('\n====== 2. 記録 ======')
let book = {}
check('最初は「まだ出会っていない」', bestiaryStatus(getBestiaryEntry(book, 'ember')) === 'unseen')
book = recordSeen(book, 'ember')
check('出会うと「出会った」', bestiaryStatus(getBestiaryEntry(book, 'ember')) === 'seen' && book.ember.seen === 1 && book.ember.defeated === 0)
book = recordDefeated(book, 'ember')
check('倒すと「倒した」', bestiaryStatus(getBestiaryEntry(book, 'ember')) === 'defeated' && book.ember.defeated === 1)
book = recordRecruited(book, 'ember')
check('仲間にすると「仲間にした」', bestiaryStatus(getBestiaryEntry(book, 'ember')) === 'recruited' && book.ember.recruited === 1)
book = recordSeen(recordSeen(book, 'ember'), 'fireBat')
check('回数が積み上がる', book.ember.seen === 2 && book.ember.defeated === 1 && book.fireBat.seen === 1)
const before = book
check('種族がいない敵（null・知らないID）は記録しない',
  recordSeen(book, null) === before && recordDefeated(book, undefined) === before && recordSeen(book, 'noSuchSpecies') === before)
check('記録の更新は元のデータを書き換えない', (() => {
  const frozen = Object.freeze({ ember: Object.freeze({ seen: 1, defeated: 0, recruited: 0 }) })
  const next = recordDefeated(frozen, 'ember')
  return frozen.ember.defeated === 0 && next.ember.defeated === 1
})())
const sum = summarizeBestiary(book)
check('集計：出会った2・倒した1・仲間1', sum.seen === 2 && sum.defeated === 1 && sum.recruited === 1)
const fireSum = summarizeBestiary(book, BESTIARY_SPECIES.filter((sp) => sp.element === 'fire'))
const waterSum = summarizeBestiary(book, BESTIARY_SPECIES.filter((sp) => sp.element === 'water'))
check('集計：属性ごとに数えられる', fireSum.total === 24 && fireSum.seen === 2 && waterSum.total === 24 && waterSum.seen === 0)

// ============================================================
console.log('\n====== 3. 旧セーブ互換 ======')
check('図鑑のセーブが無い・壊れている時は空から始まる',
  [undefined, null, 'x', 3, []].every((v) => Object.keys(migrateBestiary(v)).length === 0))
const migrated = migrateBestiary({
  ember: { seen: 2 },                          // 項目が足りない
  fireBat: { seen: 'x', defeated: 3 },          // 壊れた値
  magmaLizard: { seen: -1, defeated: 0, recruited: 0 }, // 全部0以下
  cinderMouse: null,                            // 中身なし
  futureSpecies: { seen: 4, defeated: 1, recruited: 0 }, // 今の種族データに無いID
})
check('足りない項目は0で補う', migrated.ember.seen === 2 && migrated.ember.defeated === 0 && migrated.ember.recruited === 0)
check('壊れた値は直す（倒した3 → 出会ったも3以上）', migrated.fireBat.seen === 3 && migrated.fireBat.defeated === 3)
check('何も記録が無い種族は入れない', !('magmaLizard' in migrated) && !('cinderMouse' in migrated))
check('今の種族データに無いIDの記録は消さない（集計には入らない）',
  migrated.futureSpecies?.seen === 4 && summarizeBestiary(migrated).seen === 2)
check('読み直しても同じ', JSON.stringify(migrateBestiary(migrated)) === JSON.stringify(migrated))

// 図鑑が無かった頃のセーブ：今いる仲間が「仲間にした」として登録される
const oldAllies = migrateMonsters([
  { id: 'm1', name: 'ヒノコ', element: 'fire', sprite: 'ember', stats: { hp: 10, atk: 1, def: 1, spd: 1 } },           // 種族IDなし（絵のキーから補う）
  { id: 'm2', name: 'フレイムバット', element: 'fire', sprite: 'fireBat', speciesId: 'fireBat', stats: {} },
  { id: 'm3', name: '火の魔獣', element: 'fire', sprite: null, stats: {} },                                               // 汎用の敵
  { id: 'm4', name: 'ヒノコ', element: 'fire', sprite: 'ember', stats: {} },                                              // 同じ種族が2体
])
const synced = syncBestiaryFromMonsters({}, oldAllies)
check('今いる仲間は「仲間にした」になる（出会った・倒したも1）',
  synced.ember?.recruited === 1 && synced.ember.defeated === 1 && synced.ember.seen === 1 && synced.fireBat?.recruited === 1)
check('汎用の敵の仲間は登録しない', Object.keys(synced).length === 2)
check('もう一度かけても変わらない（同じオブジェクトが返る）', syncBestiaryFromMonsters(synced, oldAllies) === synced)
const keep = { ember: { seen: 9, defeated: 7, recruited: 2 } }
check('すでに記録がある種族の回数は変えない', syncBestiaryFromMonsters(keep, oldAllies).ember.recruited === 2 && syncBestiaryFromMonsters(keep, oldAllies).ember.seen === 9)
check('仲間がいない・壊れた値でも落ちない', syncBestiaryFromMonsters(keep, null) === keep && syncBestiaryFromMonsters(keep, []) === keep)

// ============================================================
console.log('\n====== 4. 敵生成とのつながり ======')
let play = {}
let unlisted = 0
for (let floor = 1; floor <= 90; floor++) {
  for (let i = 0; i < 60; i++) {
    const id = speciesIdOf(generateEnemy({ floor }))
    if (!id || !BESTIARY_SPECIES.some((sp) => sp.id === id)) unlisted++
    play = recordDefeated(recordSeen(play, id), id)
  }
}
const playSum = summarizeBestiary(play)
check('1〜90階の敵は全部図鑑に載る種族', unlisted === 0)
check(`1〜90階を何度も回ると全種族が埋まる（${playSum.defeated}/${playSum.total}）`, playSum.defeated === playSum.total)
const deep = generateEnemy({ floor: 91 })
check('91階以降の汎用の敵は記録しない', speciesIdOf(deep) === null && recordSeen(play, speciesIdOf(deep)) === play)
// 仲間にした時の記録：勝ったあとに仲間になる敵のデータから種族IDが取れる
const enemyDef = generateEnemy({ floor: 1, rng: () => 0 })
const recruit = createMonsterFromEnemy({ name: enemyDef.name, element: enemyDef.element, stats: { maxHp: 10, atk: 1, def: 1, spd: 1 }, enemyDef })
check('仲間になる敵のデータから種族IDが取れる', speciesIdOf(recruit) === enemyDef.speciesId && speciesIdOf(recruit) != null)
check('古い形のデータ（種族IDなし・絵のキーだけ）からも取れる', speciesIdOf({ sprite: 'ember' }) === 'ember' && speciesIdOf({ sprite: 'beast' }) === null && speciesIdOf(null) === null)

// 図鑑のアイコン（絵文字ではなく自作のドット絵）
const icon = PIXEL_ICONS[EMOJI_TO_ICON['📕']]
check('図鑑のアイコンが自作のドット絵にある（12×12・使える色だけ）',
  Array.isArray(icon) && icon.length === ICON_SIZE && icon.every((row) => row.length === ICON_SIZE && [...row].every((ch) => ch === '.' || PALETTE[ch])))

// ============================================================
console.log('\n====== 結果 ======')
console.log(`✅ ${passCount}件成功 / ❌ ${failCount}件失敗`)
if (failCount > 0) process.exit(1)
