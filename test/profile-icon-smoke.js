// アカウントのアイコンのスモークテスト：node test/profile-icon-smoke.js で実行
// 1. 文字アイコン（名前の最初の1文字）
// 2. 選べるアイコン（仲間にしたことのある種族・色違い・今いる仲間）
// 3. 旧セーブ互換（アイコンが無かった頃のセーブ・壊れた値）

import { ALL_SPECIES } from '../src/data/enemySpecies.js'
import { ENEMY_SPRITES } from '../src/data/enemySprites.js'
import { generateEnemy } from '../src/systems/enemyGenerator.js'
import { createMonsterFromEnemy, migrateMonsters } from '../src/systems/monsterState.js'
import { recordRecruited, syncBestiaryFromMonsters } from '../src/systems/bestiaryState.js'
import { collectLocalSave, applySaveToStorage } from '../src/systems/cloudSave.js'
import { SAVE_PREFIX } from '../src/systems/saveStorage.js'
import {
  GUEST_LETTER, addIconUnlock, buildIconOptions, iconFromMonster, iconKey, iconLetter,
  migrateIconUnlocks, migrateProfileIcon, normalizeIcon, syncIconUnlocksFromMonsters,
} from '../src/systems/profileIcon.js'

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

// 戦闘中の敵の形（battle.enemy）をまねて、仲間のデータを作る
const monsterOf = (floor, over = {}) => {
  const def = { ...generateEnemy({ floor }, () => 0.99), ...over }
  return createMonsterFromEnemy({ name: def.name, element: def.element, enemyDef: def, stats: { maxHp: 10, atk: 1, def: 1, spd: 1 } }, { now: 1, rand: () => 0.5 })
}

console.log('====== 1. 文字アイコン ======')
check('名前の最初の1文字が出る', iconLetter('トーン') === 'ト' && iconLetter('たると') === 'た' && iconLetter('漢字名') === '漢')
check('英字は大文字にする', iconLetter('taruto') === 'T' && iconLetter('Zed') === 'Z')
check('前後の空白は飛ばす', iconLetter('  ねこ') === 'ね')
check('2つで1文字になる文字（絵文字など）も、途中で切れない', iconLetter('😀abc') === '😀')
check('名前が無い（ゲスト）は「ゲ」', iconLetter(null) === GUEST_LETTER && iconLetter('') === GUEST_LETTER && iconLetter(undefined) === 'ゲ')
check('文字アイコンの合言葉は letter', iconKey(null) === 'letter')

console.log('\n====== 2. 選べるアイコン ======')
const normal = monsterOf(1)
const rare = { ...normal, id: 'mon_rare', variant: 'rare' } // 同じ種族のレア個体
const elder = monsterOf(7, { variant: 'elder' })
const generic = monsterOf(95)
check('テストの前提：1階と7階の敵は種族の絵、95階の敵は汎用の絵', Boolean(ENEMY_SPRITES[normal.sprite]) && normal.speciesId != null && elder.speciesId != null && generic.speciesId == null)
check('何も仲間にしていなければ、選べるモンスターは無い', buildIconOptions({}).length === 0 && buildIconOptions().length === 0)

const entries1 = recordRecruited({}, normal.speciesId)
const opts1 = buildIconOptions({ entries: entries1 })
check('仲間にした種族は、普通の色のアイコンが選べる',
  opts1.length === 1 && opts1[0].sprite === normal.sprite && opts1[0].variant === null && opts1[0].element === normal.element && opts1[0].name === normal.name)
check('別れたあと（今いる仲間が空）でも選べる', buildIconOptions({ entries: entries1, monsters: [] }).length === 1)

let unlocks = addIconUnlock([], iconFromMonster(normal))
check('普通の色は覚えない（図鑑の記録から分かるので）', unlocks.length === 0)
unlocks = addIconUnlock(unlocks, iconFromMonster(rare))
check('レア個体を仲間にすると、その色を覚える', unlocks.length === 1 && unlocks[0].variant === 'rare' && unlocks[0].sprite === rare.sprite)
check('同じものは2回覚えない（同じ配列が返る）', addIconUnlock(unlocks, iconFromMonster(rare)) === unlocks)
unlocks = addIconUnlock(unlocks, iconFromMonster(elder))
const entries2 = recordRecruited(recordRecruited(entries1, rare.speciesId), elder.speciesId)
const opts2 = buildIconOptions({ entries: entries2, unlocks })
check('色違いは、仲間にしたことのある色だけ選べる（普通の色→上位種→レア個体の順）',
  opts2.map((o) => `${o.sprite}:${o.variant}`).join(',') === `${normal.sprite}:null,${normal.sprite}:rare,${elder.sprite}:null,${elder.sprite}:elder`,
  opts2.map((o) => `${o.sprite}:${o.variant}`).join(','))
check('レア個体しか仲間にしていない種族でも、普通の色は選べる',
  buildIconOptions({ entries: {}, unlocks: addIconUnlock([], iconFromMonster(rare)) }).map((o) => o.variant).join(',') === ',rare')
check('合言葉は1つずつ違う', new Set(opts2.map(iconKey)).size === opts2.length)

const opts3 = buildIconOptions({ entries: {}, unlocks: [], monsters: [elder, generic] })
check('今いる仲間は、まだ覚えていなくても選べる（色違い・汎用の敵も）',
  opts3.some((o) => o.sprite === elder.sprite && o.variant === 'elder') && opts3.some((o) => o.sprite === generic.sprite && o.element === generic.element && o.name === generic.name))
check('汎用の敵は一覧の最後に並ぶ', opts3[opts3.length - 1].sprite === generic.sprite)
const synced = syncIconUnlocksFromMonsters([], [normal, rare, elder, generic])
check('今いる仲間から覚える：色違いと汎用の敵だけ（普通の色の種族は覚えない）', synced.length === 3 && !synced.some((u) => u.sprite === normal.sprite && u.variant == null))
check('もう覚えていれば何も変わらない（同じ配列が返る）', syncIconUnlocksFromMonsters(synced, [rare, elder, generic]) === synced)
const all = buildIconOptions({ entries: Object.fromEntries(ALL_SPECIES.map((sp) => [sp.id, { seen: 1, defeated: 1, recruited: 1 }])) })
check('全種族を仲間にしていれば、全種族ぶん（144）並ぶ・どれも絵がある', all.length === ALL_SPECIES.length && all.every((o) => ENEMY_SPRITES[o.sprite]))
check('選んだアイコンは、絵のキー・属性・色違いを持つ', (() => {
  const picked = normalizeIcon(opts2[1])
  return picked.sprite === normal.sprite && picked.element === normal.element && picked.variant === 'rare' && iconKey(picked) === iconKey(opts2[1])
})())

console.log('\n====== 3. 旧セーブ互換 ======')
check('アイコンが無かった頃のセーブ：文字アイコンのまま', migrateProfileIcon(undefined) === null && migrateProfileIcon(null) === null)
check('壊れた値は文字アイコンに戻す', migrateProfileIcon('x') === null && migrateProfileIcon(42) === null)
check('知らない色違い・知らない属性は、普通の色・属性なしにする', (() => {
  const icon = migrateProfileIcon({ sprite: normal.sprite, element: 'plasma', variant: 'shiny' })
  return icon.sprite === normal.sprite && icon.element === null && icon.variant === null
})())
check('選べるアイコンの一覧：配列でなければ空・壊れた値は捨てる・重複はまとめる',
  migrateIconUnlocks(null).length === 0 && migrateIconUnlocks({}).length === 0
  && migrateIconUnlocks([null, 'x', iconFromMonster(rare), iconFromMonster(rare), iconFromMonster(normal)]).length === 1)
const oldMonsters = migrateMonsters([{ id: 'mon_old', name: 'ヒノコ', sprite: normal.sprite, element: normal.element, stats: { hp: 5 } }])
check('色違いが入る前の仲間（variant が無い）からも、普通の色のアイコンが作れる', (() => {
  const opts = buildIconOptions({ entries: syncBestiaryFromMonsters({}, oldMonsters), monsters: oldMonsters })
  return opts.length === 1 && opts[0].variant === null && opts[0].sprite === normal.sprite
})())
// アカウントのセーブに一緒に入る（端末のセーブのキーとして集められる・書き戻せる）
const fakeStorage = () => {
  const map = new Map()
  return {
    get length() { return map.size },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}
const st = fakeStorage()
st.setItem(`${SAVE_PREFIX}profileIcon`, JSON.stringify(normalizeIcon(opts2[1])))
st.setItem(`${SAVE_PREFIX}iconUnlocks`, JSON.stringify(unlocks))
const collected = collectLocalSave(st)
const st2 = fakeStorage()
applySaveToStorage(st2, collected)
check('選んだアイコンと選べる色違いは、アカウントのセーブに一緒に入る（別の端末にも付いてくる）',
  collected.profileIcon.variant === 'rare' && collected.iconUnlocks.length === 2
  && iconKey(migrateProfileIcon(JSON.parse(st2.getItem(`${SAVE_PREFIX}profileIcon`)))) === iconKey(opts2[1])
  && migrateIconUnlocks(JSON.parse(st2.getItem(`${SAVE_PREFIX}iconUnlocks`))).length === 2)

console.log(`\n結果: ${passCount} 件成功 / ${failCount} 件失敗`)
process.exit(failCount ? 1 : 0)
