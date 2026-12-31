// 装備管理・抽出・移植のスモークテスト：node test/equipment-smoke.js で実行
// 1. 職業の武器種制限チェック（checkEquip）
// 2. 装備込みステータス合算（calcTotalStats。青天井%乗算＋会心率の100%上限）
// 3. 移植バリデーション（渋カーブ組の同種重複＝GDD 10.3／スキル重複）
// 4. 移植の適用（上書き・空き枠追加・元アイテム非破壊）
// 5. 初期装備（データ構造・性能・通常ドロップと同じ扱いで装備/移植できること）
// 6. 職業選択時の装備遷移（初回自動装備／転職時の武器互換性チェック）

import { checkEquip, calcTotalStats, applyJobChangeToSlots } from '../src/systems/equipmentState.js'
import {
  validateEnchantTransplant,
  validateSkillTransplant,
  applySkillTransplant,
  applyEnchantTransplant,
} from '../src/systems/extractInventoryState.js'
import { buildPlayerStats, computeStats, getEffectivePlus, getItemStats } from '../src/systems/playerStats.js'
import {
  fuse, addPlusExp, expToNextPlus, totalInvestedExp, shardExp, equipMaterialExp,
  buildSkillPool, buildEnchantPool, skillInheritBlockReason, skillPlusChance, countSkillDuplicates, validateBookUse,
} from '../src/systems/fusionSystem.js'
import { listMaterials, clampUse, shardsForNextPlus } from '../src/systems/materials.js'
import { getSkillMpCost } from '../src/systems/battleEngine.js'
import { generateSkillBook, previewSkillBook, applySkillBook } from '../src/systems/skillBook.js'
import { ALL_SKILLS_BY_ID } from '../src/data/skills_elemental.js'
import { SKILLS_NORMAL } from '../src/data/skills_normal.js'
import { SKILLS_ELEMENTAL } from '../src/data/skills_elemental.js'
import { applyJobExp, expToNextLevel, enemyExpFor, shardTierForFloor, migrateShards } from '../src/systems/progressState.js'
import { migrateItems } from '../src/systems/inventoryState.js'
import { createBattle, beginRound, stepBattle } from '../src/systems/battleEngine.js'
import { generateEnemy, rollSpeciesForFloor, rollVariant, variantOf, enemyTier, calcEnemyStats, calcEnemyMp, statTypeOf } from '../src/systems/enemyGenerator.js'
import {
  createMonsterFromEnemy, migrateMonsters, calcMonsterStats, buildAllyForBattle, applyMonsterExp, MONSTER_BOX_MAX,
  rollJoin, speciesIdFromSprite,
} from '../src/systems/monsterState.js'
import {
  ENEMY_SPECIES_BY_BLOCK, SPECIES_SPRITES, ALL_SPECIES, SPECIES_BY_ID, getSpeciesForFloor, getSpawnTableForFloor,
} from '../src/data/enemySpecies.js'
import { ENEMY_SPRITES, SPRITE_VARIANTS, resolveSpriteKey, buildSpritePalette, buildSparkles, getVariantGlow } from '../src/data/enemySprites.js'
import { ELEMENT_COLORS } from '../src/data/colorPalette.js'
import { DUNGEON_CONFIG } from '../src/data/dungeonConfig.js'
import { getElementMultiplier, ELEMENT_IDS } from '../src/data/elements.js'
import { resolveEffectKind, EFFECTS, getEffectFrames, FX_GRID } from '../src/data/attackEffects.js'
import { generateDrops } from '../src/systems/lootSystem.js'
import { createSeededRng } from '../src/systems/weaponGenerator.js'
import { PROGRESSION_CONFIG } from '../src/data/progressionConfig.js'
import { filterAndSortItems, getStatGain, formatStatGain } from '../src/systems/equipmentFilter.js'
import { JOBS, JOB_IDS, calcJobStats } from '../src/data/jobs.js'
import { createStarterEquipment } from '../src/data/starterEquipment.js'
import { RARITIES } from '../src/data/rarities.js'
import { ARMOR_TEMPLATE } from '../src/data/itemTemplates.js'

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
console.log('====== 1. 職業の武器種制限（GDD 8番） ======')
{
  const sword = { id: 'w1', slot: 'weapon', weaponType: 'sword' }
  const bow = { id: 'w2', slot: 'weapon', weaponType: 'bow' }
  const armor = { id: 'a1', slot: 'armor' }
  check('剣士は剣を装備できる', checkEquip({ jobId: 'swordsman', slotKey: 'weapon', item: sword }) === null)
  check('剣士は弓を装備できない', checkEquip({ jobId: 'swordsman', slotKey: 'weapon', item: bow }) !== null)
  check('狩人は弓を装備できる', checkEquip({ jobId: 'hunter', slotKey: 'weapon', item: bow }) === null)
  check('防具は武器スロットに入らない', checkEquip({ jobId: 'swordsman', slotKey: 'weapon', item: armor }) !== null)
  check('防具は防具スロットに入る', checkEquip({ jobId: 'swordsman', slotKey: 'armor', item: armor }) === null)
  check('アクセは両スロットに入る',
    checkEquip({ jobId: 'swordsman', slotKey: 'accessory1', item: { slot: 'accessory' } }) === null &&
    checkEquip({ jobId: 'swordsman', slotKey: 'accessory2', item: { slot: 'accessory' } }) === null)
}

// ============================================================
console.log('\n====== 2. 装備込みステータス合算 ======')
{
  // 剣士：MPのみ傾向low（40×0.8=32）、他はmid＝基準値そのまま（HP100/ATK20/DEF12/SPD10/会心10）
  const baseStats = calcJobStats('swordsman')
  const itemsById = {
    w1: { id: 'w1', slot: 'weapon', atk: 20, enchants: [{ enchantId: 'atkPct', name: 'ATK+%', kind: 'unlimited', value: 10 }] },
    a1: { id: 'a1', slot: 'armor', def: 5, hp: 10, enchants: [{ enchantId: 'hpPct', name: 'HP+%', kind: 'unlimited', value: 50 }] },
    c1: { id: 'c1', slot: 'accessory', hp: 3, mp: 4, enchants: [{ enchantId: 'critRatePct', name: '会心率+%', kind: 'capped', value: 95 }] },
  }
  const slots = { weapon: 'w1', armor: 'a1', accessory1: 'c1', accessory2: null }
  const total = calcTotalStats({ baseStats, slots, itemsById })
  check('ATK=(20+20)×1.10=44', total.atk === 44, `実際: ${total.atk}`)
  check('HP=(100+10+3)×1.50=170', total.hp === 170, `実際: ${total.hp}`)
  check('MP=32+4=36', total.mp === 36, `実際: ${total.mp}`)
  check('DEF=12+5=17', total.def === 17, `実際: ${total.def}`)
  check('SPD=10（装備なし）', total.spd === 10, `実際: ${total.spd}`)
  check('会心率は100%で頭打ち（10+95→100）', total.crit === 100, `実際: ${total.crit}`)
  // 空スロットだけの場合はベース値そのまま
  const bare = calcTotalStats({ baseStats, slots: { weapon: null, armor: null, accessory1: null, accessory2: null }, itemsById })
  check('未装備ならベース値そのまま', bare.hp === 100 && bare.atk === 20 && bare.crit === 10)
}

// ============================================================
console.log('\n====== 3. 移植バリデーション（GDD 10.3） ======')
{
  const item = {
    id: 'w1',
    slot: 'weapon',
    skills: [{ skillId: 'slash', plus: 0 }, { skillId: 'guard', plus: 1 }],
    enchants: [
      { enchantId: 'critRatePct', name: '会心率+%', kind: 'capped', value: 2 },
      { enchantId: 'atkPct', name: 'ATK+%', kind: 'unlimited', value: 5 },
    ],
  }
  const cappedDup = { enchantId: 'critRatePct', name: '会心率+%', kind: 'capped', value: 3 }
  const unlimitedDup = { enchantId: 'atkPct', name: 'ATK+%', kind: 'unlimited', value: 8 }

  check('渋カーブ組の同種重複は弾く（別枠に既存）',
    validateEnchantTransplant({ item, targetIndex: 2, entry: cappedDup }) !== null)
  check('渋カーブ組でも同じ枠への上書きは通る（同種1個のまま）',
    validateEnchantTransplant({ item, targetIndex: 0, entry: cappedDup }) === null)
  check('青天井組は移植で同種を重ねられる（単純加算）',
    validateEnchantTransplant({ item, targetIndex: 2, entry: unlimitedDup }) === null)

  check('同一スキルの重複移植は弾く',
    validateSkillTransplant({ item, targetIndex: 2, entry: { skillId: 'slash', plus: 2 } }) !== null)
  check('同じ枠へのスキル上書きは通る',
    validateSkillTransplant({ item, targetIndex: 0, entry: { skillId: 'slash', plus: 2 } }) === null)
  check('別スキルの移植は通る',
    validateSkillTransplant({ item, targetIndex: 0, entry: { skillId: 'thrust', plus: 0 } }) === null)
}

// ============================================================
console.log('\n====== 4. 移植の適用 ======')
{
  const item = {
    id: 'w1',
    slot: 'weapon',
    skills: [{ skillId: 'slash', plus: 0 }],
    enchants: [{ enchantId: 'atkPct', name: 'ATK+%', kind: 'unlimited', value: 5 }],
  }

  // 既存枠への上書き：元のスキルは消滅して置き換わる
  const overwritten = applySkillTransplant({ item, targetIndex: 0, entry: { extractId: 'ext_1', skillId: 'thrust', plus: 2 } })
  check('スキル上書き：枠0が置き換わる', overwritten.skills[0].skillId === 'thrust' && overwritten.skills[0].plus === 2)
  check('スキル上書き：枠数は増えない', overwritten.skills.length === 1)
  check('元アイテムは変更されない（イミュータブル）', item.skills[0].skillId === 'slash')

  // 空き枠への追加
  const appended = applySkillTransplant({ item, targetIndex: 2, entry: { extractId: 'ext_2', skillId: 'guard', plus: 0 } })
  check('スキル空き枠：末尾に追加される', appended.skills.length === 2 && appended.skills[1].skillId === 'guard')

  // エンチャント：+値・数値を保持したまま移植され、extractIdは持ち込まれない
  const enchanted = applyEnchantTransplant({
    item,
    targetIndex: 1,
    entry: { extractId: 'ext_3', enchantId: 'atkPct', name: 'ATK+%', kind: 'unlimited', value: 8 },
  })
  check('エンチャント空き枠：数値を保持して追加', enchanted.enchants[1].value === 8)
  check('青天井組の重ね積み：同種2個が並ぶ',
    enchanted.enchants.filter((e) => e.enchantId === 'atkPct').length === 2)
  check('移植後のエンチャントにextractIdが残らない', !('extractId' in enchanted.enchants[1]))
}

// ============================================================
console.log('\n====== 5. 初期装備（スターター一式） ======')
{
  const starters = createStarterEquipment()
  const weapons = starters.filter((s) => s.slot === 'weapon')
  check('武器6種＋防具1の計7個', starters.length === 7 && weapons.length === 6,
    `実際: ${starters.length}個（武器${weapons.length}）`)
  check('武器6種が全て揃う', new Set(weapons.map((s) => s.weaponType)).size === 6)
  check('IDが一意', new Set(starters.map((s) => s.id)).size === starters.length)
  check('全てコモン', starters.every((s) => s.rarity === 'common'))
  check('全て無属性（element=null）', starters.every((s) => s.element === null))
  check('武器は全てスキル1個（+0）持ち',
    weapons.every((s) => s.skills.length === 1 && s.skills[0].skillId && s.skills[0].plus === 0))
  check('エンチャントなし', starters.every((s) => (s.enchants || []).length === 0))
  // 性能はコモンドロップのレンジ下限より明確に低い（周回モチベーション維持）
  const armor = starters.find((s) => s.slot === 'armor')
  check('武器ATKはコモンドロップ未満', weapons.every((s) => s.atk < RARITIES.common.baseAtkRange[0]),
    `実際: ${weapons.map((s) => s.atk).join(',')}`)
  check('防具HPはコモンドロップ未満', armor.hp < ARMOR_TEMPLATE.hpRange.common[0], `実際: ${armor.hp}`)

  // 通常ドロップと同じ扱いで装備できる
  const sword = weapons.find((s) => s.weaponType === 'sword')
  check('剣士が初期剣を装備できる',
    checkEquip({ jobId: 'swordsman', slotKey: 'weapon', item: sword }) === null)
  check('初期防具を装備できる',
    checkEquip({ jobId: 'swordsman', slotKey: 'armor', item: armor }) === null)

  // 通常ドロップと同じ扱いで移植できる（スキル枠1に上書き移植）
  const bowSkill = weapons.find((s) => s.weaponType === 'bow').skills[0]
  const entry = { extractId: 'ext_starter_test', skillId: bowSkill.skillId, plus: 0 }
  check('初期武器へのスキル移植バリデーション通過',
    validateSkillTransplant({ item: sword, targetIndex: 0, entry }) === null)
  const transplanted = applySkillTransplant({ item: sword, targetIndex: 0, entry })
  check('初期武器へスキル移植できる', transplanted.skills[0].skillId === bowSkill.skillId)

  // 毎回新しいオブジェクトが返る（移植等で定義側が汚れない）
  const fresh = createStarterEquipment().find((s) => s.weaponType === 'sword')
  check('createStarterEquipmentは毎回新規オブジェクトを返す',
    fresh !== sword && fresh.skills[0].skillId === sword.skills[0].skillId &&
    fresh.skills[0].skillId !== bowSkill.skillId)
}

// ============================================================
console.log('\n====== 6. 職業選択時の装備遷移（フェーズ3パート3） ======')
{
  // 全職業にdefaultWeaponTypeがあり、必ず自分の装備可能リストに含まれる（データ整合性）
  check('全職業のdefaultWeaponTypeが装備可能リスト内にある',
    JOB_IDS.every((id) => JOBS[id].equipableWeaponTypes.includes(JOBS[id].defaultWeaponType)))

  const items = createStarterEquipment()
  const empty = { weapon: null, armor: null, accessory1: null, accessory2: null }

  // --- 初回：職業デフォルトの初期武器＋初期防具が自動装備される ---
  const first = applyJobChangeToSlots({ slots: empty, jobId: 'swordsman', items, hasEquippedBefore: false })
  check('初回（剣士）：初期剣が武器スロットに入る', first.slots.weapon === 'starter_sword')
  check('初回（剣士）：初期防具が防具スロットに入る', first.slots.armor === 'starter_armor')
  check('初回：完了後にフラグがtrueになる', first.hasEquippedBefore === true)

  const firstMage = applyJobChangeToSlots({ slots: empty, jobId: 'mage', items, hasEquippedBefore: false })
  check('初回（魔導士）：デフォルトの杖が入る', firstMage.slots.weapon === 'starter_staff')
  const firstBrawler = applyJobChangeToSlots({ slots: empty, jobId: 'brawler', items, hasEquippedBefore: false })
  check('初回（闘士）：デフォルトの大剣が入る', firstBrawler.slots.weapon === 'starter_greatsword')

  // --- 転職：防具・アクセは一切変更されない ---
  // 剣を装備した剣士がアクセ2枠も埋めた状態を想定
  const geared = { weapon: 'starter_sword', armor: 'starter_armor', accessory1: 'acc_a', accessory2: 'acc_b' }
  const gearedItems = [
    ...items,
    { id: 'acc_a', slot: 'accessory', weaponType: null },
    { id: 'acc_b', slot: 'accessory', weaponType: null },
  ]

  // 互換あり：剣士→聖職者（聖職者は剣を装備できる）→ 武器もそのまま
  const toCleric = applyJobChangeToSlots({ slots: geared, jobId: 'cleric', items: gearedItems, hasEquippedBefore: true })
  check('転職（互換あり）：武器はそのまま維持', toCleric.slots.weapon === 'starter_sword')
  check('転職（互換あり）：防具・アクセも維持',
    toCleric.slots.armor === 'starter_armor' && toCleric.slots.accessory1 === 'acc_a' && toCleric.slots.accessory2 === 'acc_b')

  // 互換なし：剣士→魔導士（剣は装備不可）→ 武器スロットだけ空になる
  const toMage = applyJobChangeToSlots({ slots: geared, jobId: 'mage', items: gearedItems, hasEquippedBefore: true })
  check('転職（互換なし）：武器スロットだけ空になる', toMage.slots.weapon === null)
  check('転職（互換なし）：防具・アクセは一切変更されない',
    toMage.slots.armor === 'starter_armor' && toMage.slots.accessory1 === 'acc_a' && toMage.slots.accessory2 === 'acc_b')
  check('転職ではフラグが変化しない', toMage.hasEquippedBefore === true)

  // 武器が空のまま更に転職しても、スターター武器等への自動再装備はされない
  const again = applyJobChangeToSlots({ slots: toMage.slots, jobId: 'hunter', items: gearedItems, hasEquippedBefore: true })
  check('転職（武器空のまま）：自動再装備されない', again.slots.weapon === null)
  check('転職（武器空のまま）：防具・アクセは維持',
    again.slots.armor === 'starter_armor' && again.slots.accessory1 === 'acc_a' && again.slots.accessory2 === 'acc_b')
}

// ============================================================
// 7. 装備一覧の絞り込み・並べ替え
// ============================================================
console.log('\n【7】装備一覧の絞り込み・並べ替え')
{
  const list = [
    { id: 'a', slot: 'armor', def: 5, hp: 10, enchants: [] },
    { id: 'b', slot: 'armor', def: 9, hp: 4, enchants: [{ enchantId: 'hpPct', value: 6 }] },
    { id: 'c', slot: 'armor', def: 5, hp: 0, enchants: [{ enchantId: 'defPct', value: 8 }] },
    { id: 'd', slot: 'armor', def: 0, hp: 0, enchants: [{ enchantId: 'spdPct', value: 3 }] },
  ]
  const ids = (arr) => arr.map((it) => it.id).join('')
  check('指定なしは元の並びのまま全件', ids(filterAndSortItems(list, {})) === 'abcd')
  check('DEF降順：固定値が高い順、同値は%で比べる', ids(filterAndSortItems(list, { statKey: 'def', order: 'desc' })) === 'bca')
  check('DEF昇順：降順の逆', ids(filterAndSortItems(list, { statKey: 'def', order: 'asc' })) === 'acb')
  check('HPで絞り込み：HPが上がらない装備は出ない', ids(filterAndSortItems(list, { statKey: 'hp', order: 'desc' })) === 'ab')
  check('SPD：エンチャントのみで上がる装備も対象', ids(filterAndSortItems(list, { statKey: 'spd', order: 'desc' })) === 'd')
  check('該当なしは空', filterAndSortItems(list, { statKey: 'mp' }).length === 0)
  check('元の配列を書き換えない', ids(list) === 'abcd')
  const gain = getStatGain(list[1], 'hp')
  check('上がり幅：固定値と%を別々に持つ', gain.flat === 4 && gain.pct === 6)
  check('上がり幅の表示テキスト', formatStatGain(list[1], 'hp') === 'HP+4・+6%' && formatStatGain(list[3], 'hp') === null)
}

// ============================================================
// 8. 職業レベル・実ステータス（戦闘に渡す値）
// ============================================================
console.log('\n【8】職業レベル・実ステータス')
{
  const lv1 = calcJobStats('swordsman', 1)
  const lv10 = calcJobStats('swordsman', 10)
  check('レベル省略時はLv1と同じ', JSON.stringify(calcJobStats('swordsman')) === JSON.stringify(lv1))
  check('レベルが上がるとHP/ATK/DEFが伸びる', lv10.hp > lv1.hp && lv10.atk > lv1.atk && lv10.def > lv1.def)
  check('会心率はレベルで伸びない', lv10.crit === lv1.crit)

  check('必要経験値はレベルが上がるほど増える', expToNextLevel(5) > expToNextLevel(1))
  const leveled = applyJobExp({ level: 1, exp: 0 }, expToNextLevel(1) + expToNextLevel(2) + 3)
  check('経験値で複数レベル上がり、余りが残る', leveled.level === 3 && leveled.exp === 3)
  check('上限レベルでは経験値が貯まらない',
    applyJobExp({ level: PROGRESSION_CONFIG.level.max, exp: 0 }, 999999).exp === 0)
  check('敵の経験値：深い階・ボスほど多い',
    enemyExpFor({ floor: 10, boss: false }) > enemyExpFor({ floor: 1, boss: false }) &&
    enemyExpFor({ floor: 5, boss: true }) > enemyExpFor({ floor: 5, boss: false }))
  check('敵の経験値：格で渡しても同じ（雑魚＜エリート＜ボス）',
    enemyExpFor({ floor: 4, grade: 'grunt' }) === enemyExpFor({ floor: 4, boss: false }) &&
    enemyExpFor({ floor: 5, grade: 'boss' }) === enemyExpFor({ floor: 5, boss: true }) &&
    enemyExpFor({ floor: 4, grade: 'grunt' }) < enemyExpFor({ floor: 4, grade: 'elite' }) &&
    enemyExpFor({ floor: 4, grade: 'elite' }) < enemyExpFor({ floor: 4, grade: 'boss' }))
  check('欠片ランク：5階ごとに1上がる', shardTierForFloor(1) === 1 && shardTierForFloor(5) === 1 && shardTierForFloor(6) === 2)

  const sword = { id: 'w', slot: 'weapon', weaponType: 'greatsword', atk: 10, plus: 5, plusExp: 0, skills: [], enchants: [{ enchantId: 'atkPct', value: 10 }, { enchantId: 'critDamagePct', value: 20 }] }
  const armor = { id: 'a', slot: 'armor', def: 10, hp: 20, plus: 0, enchants: [{ enchantId: 'damageCutPct', value: 5 }, { enchantId: 'evasionPct', value: 3 }] }
  const itemsById = { w: sword, a: armor }
  const slots = { weapon: 'w', armor: 'a', accessory1: null, accessory2: null }

  check('+値の効果は職業レベルが上限', getEffectivePlus(sword, 2) === 2 && getEffectivePlus(sword, 99) === 5)
  const eff = PROGRESSION_CONFIG.plus.effectPerPlus
  check('+値で装備の基礎値が伸びる', getItemStats(sword, 99).atk === Math.round(10 * (1 + 5 * eff)))
  check('レベルが低いと+値の効果が頭打ち', getItemStats(sword, 2).atk === Math.round(10 * (1 + 2 * eff)))

  const st = buildPlayerStats({ jobId: 'swordsman', level: 99, slots, itemsById })
  const job = calcJobStats('swordsman', 99)
  const expectAtk = Math.round((job.atk + getItemStats(sword, 99).atk) * 1.25 * 1.1)
  check('ATK＝(職業＋武器)×武器種補正×エンチャント%', st.atk === expectAtk, `(実際: ${st.atk} 期待: ${expectAtk})`)
  check('防具のDEF・HPが乗る', st.def === job.def + 10 && st.hp === job.hp + 20)
  check('武器種補正でSPDが変わる（大剣0.8倍）', st.spd === Math.round(job.spd * 0.8))
  check('追加ステータス（被ダメ軽減・回避・会心ダメージ）が出る',
    st.damageCut === 5 && st.evasion === 3 && st.critDamagePct === 20)

  // 戦闘に渡すと実際にその値で戦う
  const battle = createBattle({
    jobId: 'swordsman', weapon: sword, enemyId: 'goblin', seed: 1,
    playerStats: buildPlayerStats({ jobId: 'swordsman', level: 1, slots, itemsById }),
  })
  const lv1Stats = buildPlayerStats({ jobId: 'swordsman', level: 1, slots, itemsById })
  check('戦闘のHP/DEF/ATKが装備込みの値になる',
    battle.player.stats.maxHp === lv1Stats.hp && battle.player.stats.hp === lv1Stats.hp &&
    battle.player.stats.def === lv1Stats.def && battle.player.stats.atk === lv1Stats.atk)
  check('戦闘に追加ステータスが渡る', battle.player.stats.damageCut === 5 && battle.player.stats.critDamagePct === 20)
  // HPの持ち越し
  const carried = createBattle({ jobId: 'swordsman', weapon: sword, enemyId: 'goblin', seed: 1, playerStats: lv1Stats, startHp: 37 })
  check('startHpを渡すと残りHPから始まる（最大HPはそのまま）',
    carried.player.stats.hp === 37 && carried.player.stats.maxHp === lv1Stats.hp)
  check('startHpは最大HPを超えない・最低1',
    createBattle({ jobId: 'swordsman', weapon: sword, enemyId: 'goblin', seed: 1, playerStats: lv1Stats, startHp: 99999 }).player.stats.hp === lv1Stats.hp &&
    createBattle({ jobId: 'swordsman', weapon: sword, enemyId: 'goblin', seed: 1, playerStats: lv1Stats, startHp: 0 }).player.stats.hp === 1)
  check('startHp省略時は満タンで始まる', battle.player.stats.hp === battle.player.stats.maxHp)
  const plain = createBattle({ jobId: 'swordsman', weapon: sword, enemyId: 'goblin', seed: 1 })
  check('playerStats省略時は従来通り（防具が乗らない）', plain.player.stats.def === calcJobStats('swordsman').def)
}

// ============================================================
// 9. 合成（+値・素材・引き継ぎ）
// ============================================================
console.log('\n【9】合成')
{
  check('+値が高いほど次の+1が重い', expToNextPlus(5) > expToNextPlus(1) && expToNextPlus(1) > expToNextPlus(0))
  const up = addPlusExp({ plus: 0, plusExp: 0 }, expToNextPlus(0) + expToNextPlus(1) + 4)
  check('合成経験値で+値が上がり、余りが残る', up.plus === 2 && up.plusExp === 4)
  check('貯めた合成経験値の合計', totalInvestedExp({ plus: 2, plusExp: 4 }) === expToNextPlus(0) + expToNextPlus(1) + 4)
  check('深い階の欠片ほど経験値が多い', shardExp(3) > shardExp(1))
  check('装備の素材価値：レア度・産出階で増える',
    equipMaterialExp({ rarity: 'epic', floor: 1 }) > equipMaterialExp({ rarity: 'common', floor: 1 }) &&
    equipMaterialExp({ rarity: 'rare', floor: 20 }) > equipMaterialExp({ rarity: 'rare', floor: 1 }))
  check('育てた装備を素材にすると経験値の一部が引き継がれる',
    equipMaterialExp({ rarity: 'common', floor: 1, plus: 3, plusExp: 0 }) > equipMaterialExp({ rarity: 'common', floor: 1 }))

  const base = { id: 'b', slot: 'weapon', weaponType: 'sword', rarity: 'rare', name: 'ベース', atk: 12, plus: 0, plusExp: 0,
    skills: [{ skillId: 'S_A', plus: 0 }], enchants: [{ enchantId: 'atkPct', name: 'ATK+%', kind: 'unlimited', value: 5 }] }
  const parent = { id: 'p', slot: 'weapon', weaponType: 'bow', rarity: 'epic', name: '親', atk: 20, floor: 5, plus: 0, plusExp: 0,
    skills: [{ skillId: 'S_B', plus: 1 }, { skillId: 'S_C', plus: 0 }],
    enchants: [{ enchantId: 'critRatePct', name: '会心率+%', kind: 'capped', value: 2 }, { enchantId: 'atkPct', name: 'ATK+%', kind: 'unlimited', value: 7 }] }

  // 欠片だけ：+値だけ上がり、中身はそのまま
  const r1 = fuse({ base, shardsUsed: { 1: 3 } })
  check('欠片だけの合成：経験値が入る', r1.gainedExp === shardExp(1) * 3 && !r1.error)
  check('欠片だけの合成：スキル・エンチャントは変わらない',
    r1.item.skills.length === 1 && r1.item.skills[0].skillId === 'S_A' && r1.item.enchants.length === 1 && r1.removedIds.length === 0)

  // 親から引き継ぎ：レア=スキル2枠・エンチャント1枠
  const sp = buildSkillPool(base, [parent]); const ep = buildEnchantPool(base, [parent])
  check('候補リスト：ベース＋親の全スキル/エンチャント', sp.length === 3 && ep.length === 3 && sp[0].fromBase && !sp[1].fromBase)
  const r2 = fuse({ base, parents: [parent], keepSkillKeys: ['b:s0', 'p:s0'], keepEnchantKeys: ['p:e1'] })
  check('親からスキルを引き継げる（+値つき）',
    !r2.error && r2.item.skills.length === 2 && r2.item.skills[1].skillId === 'S_B' && r2.item.skills[1].plus === 1)
  check('エンチャントを親のものに入れ替えられる', r2.item.enchants.length === 1 && r2.item.enchants[0].value === 7)
  check('親は消える対象になる', r2.removedIds.length === 1 && r2.removedIds[0] === 'p')
  check('親の素材価値ぶん合成経験値が入る', r2.gainedExp === equipMaterialExp(parent))
  check('ベースの基礎値・レア度・IDは変わらない', r2.item.id === 'b' && r2.item.atk === 12 && r2.item.rarity === 'rare')
  check('元のベースを書き換えない', base.skills.length === 1 && base.plus === 0)

  check('枠数オーバーは弾く', Boolean(fuse({ base, parents: [parent], keepSkillKeys: ['b:s0', 'p:s0', 'p:s1'] }).error))
  check('エンチャント枠オーバーは弾く', Boolean(fuse({ base, parents: [parent], keepEnchantKeys: ['b:e0', 'p:e0'] }).error))
  const dupParent = { ...parent, id: 'q', skills: [{ skillId: 'S_A', plus: 2 }] }
  check('同じスキルの重複は弾く', Boolean(fuse({ base, parents: [dupParent], keepSkillKeys: ['b:s0', 'q:s0'] }).error))
  check('違う部位は親にできない', Boolean(fuse({ base, parents: [{ id: 'x', slot: 'armor', rarity: 'common' }] }).error))
  check('ベース自身は親にできない', Boolean(fuse({ base, parents: [base] }).error))
  check('素材なしは弾く', Boolean(fuse({ base }).error))
  check('引き継ぎ指定なしならベースの現状維持', fuse({ base, parents: [parent] }).item.skills.length === 1)

  // スキルは武器種ごとの管理：他の武器種用は引き継げない（属性スキルは武器種を問わない）
  {
    const swordSkills = SKILLS_NORMAL.filter((sk) => sk.weaponType === 'sword')
    const bowSkill = SKILLS_NORMAL.find((sk) => sk.weaponType === 'bow')
    const fireSkill = SKILLS_ELEMENTAL.find((sk) => sk.element === 'fire')
    const swordBase = { id: 'sb', slot: 'weapon', weaponType: 'sword', rarity: 'epic', name: '剣', atk: 20, skills: [{ skillId: swordSkills[0].id, plus: 0 }], enchants: [] }
    const bowParent = { id: 'bp', slot: 'weapon', weaponType: 'bow', rarity: 'rare', floor: 2, name: '弓', atk: 14,
      skills: [{ skillId: bowSkill.id, plus: 0 }, { skillId: fireSkill.id, plus: 0 }], enchants: [] }
    const swordParent = { id: 'sp', slot: 'weapon', weaponType: 'sword', rarity: 'rare', floor: 2, name: '剣2', atk: 14, skills: [{ skillId: swordSkills[1].id, plus: 0 }], enchants: [] }

    check('他の武器種用スキルは引き継ぎ不可と判定される', Boolean(skillInheritBlockReason(swordBase, bowSkill.id)))
    check('同じ武器種用スキル・属性スキルは引き継げる',
      skillInheritBlockReason(swordBase, swordSkills[1].id) === null && skillInheritBlockReason(swordBase, fireSkill.id) === null)
    const pool = buildSkillPool(swordBase, [bowParent])
    check('候補リストに引き継ぎ不可の印が付く', Boolean(pool[1].blocked) && pool[2].blocked === null && pool[0].blocked === null)
    check('他の武器種用スキルを選んだ合成は弾く',
      Boolean(fuse({ base: swordBase, parents: [bowParent], keepSkillKeys: ['sb:s0', 'bp:s0'] }).error))
    const okElem = fuse({ base: swordBase, parents: [bowParent], keepSkillKeys: ['sb:s0', 'bp:s1'] })
    check('別の武器種の親からでも属性スキルは引き継げる', !okElem.error && okElem.item.skills[1].skillId === fireSkill.id)
    const okSame = fuse({ base: swordBase, parents: [swordParent], keepSkillKeys: ['sb:s0', 'sp:s0'] })
    check('同じ武器種の親からは引き継げる', !okSame.error && okSame.item.skills.length === 2)
    check('武器種違いの親でも+値の素材にはなる', !fuse({ base: swordBase, parents: [bowParent] }).error)
    // 制限を入れる前に付いた他武器種スキルは、そのまま残せる（勝手に消えない）
    const legacy = { ...swordBase, skills: [{ skillId: bowSkill.id, plus: 0 }] }
    check('ベースが元から持つ他武器種スキルは残せる', !fuse({ base: legacy, shardsUsed: { 1: 1 } }).error)
  }

  // 防具：スキルは持たない
  const armorBase = { id: 'ab', slot: 'armor', rarity: 'epic', def: 8, hp: 20, skills: [], enchants: [] }
  const armorParent = { id: 'ap', slot: 'armor', rarity: 'rare', floor: 3, def: 5, hp: 12, skills: [],
    enchants: [{ enchantId: 'hpPct', name: 'HP+%', kind: 'unlimited', value: 6 }] }
  const r3 = fuse({ base: armorBase, parents: [armorParent], keepEnchantKeys: ['ap:e0'] })
  check('防具同士でエンチャントを引き継げる', !r3.error && r3.item.enchants[0].enchantId === 'hpPct' && r3.item.skills.length === 0)

  // ドロップ：素材メイン
  const rng = createSeededRng(77)
  let equipG = 0, equipB = 0; const N = 2000; const ids = new Set()
  for (let i = 0; i < N; i++) {
    const g = generateDrops({ floor: 3, grade: 'grunt', rng }); if (g.item) { equipG++; ids.add(g.item.id) }
    const b = generateDrops({ floor: 5, grade: 'boss', rng }); if (b.item) { equipB++; ids.add(b.item.id) }
    if (i === 0) check('欠片は必ず落ちる（ランクは階層で決まる）', g.shards.count >= 2 && g.shards.tier === 1 && generateDrops({ floor: 6, grade: 'grunt', rng }).shards.tier === 2)
  }
  check('雑魚の装備ドロップはたまに（約15%）', equipG / N > 0.1 && equipG / N < 0.2, `(実際: ${(equipG / N * 100).toFixed(1)}%)`)
  check('ボスは装備確定', equipB === N)
  check('ドロップ装備のIDが重複しない', ids.size === equipG + equipB)

  // 旧セーブ互換
  const migrated = migrateItems([{ id: 'old', slot: 'weapon', weaponType: 'sword', atk: 5 }, null, { nope: 1 }])
  check('旧セーブの装備に+値などの新項目が補われる',
    migrated.length === 1 && migrated[0].plus === 0 && migrated[0].plusExp === 0 && Array.isArray(migrated[0].enchants) && Array.isArray(migrated[0].skills))
  check('セーブが壊れていても落ちない', migrateItems('broken').length === 0)
}

// ============================================================
// 10. 仲間にする（戦闘中の勧誘）
// ============================================================
console.log('\n【10】倒すと起き上がって仲間になる')
{
  const weapon = { id: 'w', slot: 'weapon', weaponType: 'sword', element: null, atk: 10, skills: [], enchants: [] }
  const cfg = PROGRESSION_CONFIG.join
  // 敵は「候補の2番目・色違いなし」に固定する（色違いのレア個体は仲間になる確率が違うので、ここでは出さない）
  const mk = (floor, seed) => createBattle({ jobId: 'swordsman', weapon, enemyDef: generateEnemy({ floor, rng: () => 0.5 }), seed })
  const runRound = (b, action) => { beginRound(b, action); let g = 0; while (b.phase === 'acting' && g++ < 50) stepBattle(b) }

  const grunt = mk(2, 1)
  const boss = mk(5, 1)
  check('雑魚は乱数が確率未満なら起き上がる', rollJoin(grunt.enemy, () => cfg.gruntChance - 0.001) === true)
  check('雑魚でも乱数が確率以上なら起き上がらない', rollJoin(grunt.enemy, () => cfg.gruntChance) === false)
  check('ボスは絶対に起き上がらない', rollJoin(boss.enemy, () => 0) === false)
  // エリート（3階で、エリートの抽選に当たった敵）
  const elite = createBattle({ jobId: 'swordsman', weapon, enemyDef: generateEnemy({ floor: 3, rng: () => 0 }), seed: 1 })
  check('エリートは雑魚より低い確率で起き上がる（設定どおり）',
    elite.enemy.enemyDef.tier === 'elite' && cfg.eliteChance > 0 && cfg.eliteChance < cfg.gruntChance &&
    rollJoin(elite.enemy, () => cfg.eliteChance - 0.0001) === true && rollJoin(elite.enemy, () => cfg.eliteChance) === false)
  check('格の無い古い形の敵データは、今までどおり雑魚かボスかで判定する',
    rollJoin({ enemyDef: { isBoss: false } }, () => cfg.gruntChance - 0.001) === true && rollJoin({ enemyDef: { isBoss: true } }, () => 0) === false)
  let hits = 0
  let seedv = 12345
  const rng = () => { seedv = (seedv * 1664525 + 1013904223) % 4294967296; return seedv / 4294967296 }
  for (let i = 0; i < 20000; i++) if (rollJoin(grunt.enemy, rng)) hits++
  check('起き上がる率が設定どおり', Math.abs(hits / 20000 - cfg.gruntChance) < 0.01, `(実際: ${(hits / 200).toFixed(1)}% 設定: ${cfg.gruntChance * 100}%)`)

  // 実際に倒した敵から仲間データを作る
  let success = null
  for (let seed = 1; seed <= 50 && !success; seed++) {
    const b = mk(2, seed)
    let g = 0
    while (!b.result && g++ < 200) runRound(b, { type: 'normalAttack' })
    if (b.result === 'win') success = b
  }
  check('倒して勝った戦闘がある', Boolean(success) && success.enemy.stats.hp <= 0)

  // 仲間データ
  const mon = createMonsterFromEnemy(success.enemy, { now: 1000, rand: () => 0.5 })
  check('仲間データに名前・属性・階・本来のステータスが入る',
    mon.name === success.enemy.name && mon.element === success.enemy.element && mon.floor === 2 &&
    mon.stats.hp === success.enemy.stats.maxHp && mon.isBoss === false && typeof mon.id === 'string')
  const migrated = migrateMonsters([{ id: 'm1', name: '古い仲間' }, null, { name: 'IDなし' }])
  check('旧セーブの仲間データも読める（不足項目を補完）',
    migrated.length === 1 && migrated[0].stats.hp === 0 && migrated[0].element === null && migrated[0].isBoss === false)

  // 型（2026-12 追加）：仲間にした敵は、その時の型込みのステータスをそのまま持つ。すでにいる仲間の値は読み込みで変えない
  {
    const tankDef = generateEnemy({ floor: 4, rng: () => 0.9 }) // 4階の2番目＝カザンガメ（硬い）
    const tb = createBattle({ jobId: 'swordsman', weapon: createStarterEquipment()[0], enemyDef: tankDef, seed: 1 })
    const tm = createMonsterFromEnemy(tb.enemy, { now: 2000, rand: () => 0.5 })
    check('硬い敵を仲間にすると、硬いステータスのまま仲間になる',
      tankDef.statType === 'tank' && tm.speciesId === 'volcanoTurtle' && tm.stats.hp === tankDef.stats.hp && tm.stats.def === tankDef.stats.def && tm.stats.atk === tankDef.stats.atk && tm.stats.spd === tankDef.stats.spd)
  }

  // 種族ID（2026-12 追加）。絵は今までどおり sprite のキーで覚え、種族IDは別に持つ
  check('新しく仲間にした敵には種族IDが入る（絵のキーと同じ）',
    mon.speciesId === success.enemy.enemyDef.speciesId && mon.speciesId === mon.sprite && Boolean(SPECIES_BY_ID[mon.speciesId]))
  // 2026-12-26 までのセーブの形（speciesId なし）。絵のキーは既存20種・1〜3周目の種族・汎用（null）のどれか
  const oldSave = [
    { id: 'a', name: 'ヒノコ', element: 'fire', floor: 1, isBoss: false, sprite: 'ember', stats: { hp: 64, atk: 7, def: 6, spd: 9 }, level: 3, exp: 12, recruitedAt: 5 },
    { id: 'b', name: '闇の魔獣', element: 'dark', floor: 27, isBoss: false, sprite: null, stats: { hp: 173, atk: 20, def: 17, spd: 23 }, level: 1, exp: 0, recruitedAt: 6 },
    { id: 'c', name: 'ランタンインプ', element: 'fire', floor: 31, isBoss: false, sprite: 'lanternImp', stats: { hp: 190, atk: 22, def: 19, spd: 25 }, level: 2, exp: 1, recruitedAt: 7 },
    { id: 'd', name: 'なぞの敵', element: 'water', floor: 8, isBoss: false, sprite: 'noSuchSprite', stats: { hp: 1, atk: 1, def: 1, spd: 1 }, level: 1, exp: 0, recruitedAt: 8 },
  ]
  const loaded = migrateMonsters(JSON.parse(JSON.stringify(oldSave)))
  check('旧セーブ：種族IDが絵のキー名から補われる（汎用の敵・知らないキーは null）',
    loaded.map((m) => m.speciesId).join(',') === 'ember,,lanternImp,')
  check('旧セーブ：種族IDと色違い以外は1つも変わらない（名前・絵のキー・ステータス・レベル・経験値）',
    loaded.every((m, i) => { const { speciesId, variant, ...rest } = m; return JSON.stringify(rest) === JSON.stringify(oldSave[i]) }))
  check('旧セーブ：色違いの項目が無い仲間は、普通の個体（null）になる', loaded.every((m) => m.variant === null))
  check('旧セーブ：絵は今までと同じ物が出る（知らないキーと汎用の敵は魔獣の絵）',
    loaded.map((m) => resolveSpriteKey({ isBoss: m.isBoss, sprite: m.sprite })).join(',') === 'ember,beast,lanternImp,beast')
  check('旧セーブ：読み直しても同じ結果（2回かけても変わらない）',
    JSON.stringify(migrateMonsters(loaded)) === JSON.stringify(loaded))
  check('旧セーブ：型を入れても、すでにいる仲間のステータスは書き換えない（硬い種族も力の種族も保存した値のまま）',
    (() => {
      const before = [
        { id: 't', name: 'カザンガメ', element: 'fire', floor: 4, isBoss: false, sprite: 'volcanoTurtle', speciesId: 'volcanoTurtle', stats: { hp: 77, atk: 9, def: 8, spd: 10 }, level: 4, exp: 3, recruitedAt: 9 },
        { id: 'p', name: 'マグマトカゲ', element: 'fire', floor: 4, isBoss: false, sprite: 'magmaLizard', stats: { hp: 77, atk: 9, def: 8, spd: 10 }, level: 1, exp: 0, recruitedAt: 10 },
      ]
      const after = migrateMonsters(JSON.parse(JSON.stringify(before)))
      return after.every((m, i) => JSON.stringify(m.stats) === JSON.stringify(before[i].stats) && JSON.stringify(calcMonsterStats(m)) === JSON.stringify(calcMonsterStats(before[i])))
    })())
  check('旧セーブ：戦闘に出せて、ステータスも前と同じ',
    loaded.every((m, i) => JSON.stringify(calcMonsterStats(m)) === JSON.stringify(calcMonsterStats(oldSave[i])) && buildAllyForBattle(m).sprite === oldSave[i].sprite))
  check('壊れた種族IDは絵のキーから直す', migrateMonsters([{ id: 'e', name: 'x', sprite: 'fireBat', speciesId: 'zzz' }])[0].speciesId === 'fireBat' &&
    migrateMonsters([{ id: 'e', name: 'x', sprite: null, speciesId: 123 }])[0].speciesId === null)
  check('絵のキー→種族ID：全144種で同じ文字列、汎用の絵は null',
    ALL_SPECIES.length === 144 && ALL_SPECIES.every((sp) => speciesIdFromSprite(sp.id) === sp.id) &&
    speciesIdFromSprite('beast') === null && speciesIdFromSprite('guardian') === null && speciesIdFromSprite(null) === null)
}

// ============================================================
// 11. 敵の種族と出かた（枠ごとの抽選・エリート）
// ============================================================
console.log('\n【11】敵の種族と出かた（抽選・エリート）')
{
  // 乱数の決め打ち：エリートの抽選（eliteChance 未満で当たり）→ 候補の抽選（0.5未満で1番目）の順に使う
  const FIRST = () => 0.2   // エリートに外れて、候補の1番目
  const SECOND = () => 0.9  // エリートに外れて、候補の2番目
  const ELITE = () => 0     // エリートが出る階ではエリート（出ない階では候補の1番目）
  const eliteChance = DUNGEON_CONFIG.spawn.eliteChance
  const run = (rng, from = 1, to = 90) => { const out = []; for (let f = from; f <= to; f++) out.push(generateEnemy({ floor: f, rng })); return out }

  // --- 各枠の1番目だけを引くと、抽選を入れる前（2026-12-26 まで）と同じ並びになる ---
  const first = run(FIRST)
  const names = (list, from) => [0, 1, 2, 3, 4].map((i) => list[from - 1 + i].name)
  let patternOk = true
  for (let blk = 0; blk < 18; blk++) {
    const n = names(first, blk * 5 + 1)
    if (!(n[0] === n[1] && new Set(n).size === 4)) patternOk = false
  }
  check('1番目だけ引くと：各ブロックで1・2階目が同じ敵、3〜5階目は別々（計4種類）', patternOk)
  check('1番目だけ引くと：25階までで既存の20種類', new Set(first.slice(0, 25).map((e) => e.name)).size === 20)
  check('1番目だけ引くと：1〜5階はヒノコ・ヒノコ・フレイムバット・マグマトカゲ・炎の魔人', names(first, 1).join(',') === 'ヒノコ,ヒノコ,フレイムバット,マグマトカゲ,炎の魔人')
  check('1番目だけ引くと：getSpeciesForFloor（その階の代表）と同じ敵', first.every((e) => e.speciesId === getSpeciesForFloor(e.floor).id))
  check('5階ごとの最後はボス', first.filter((e) => e.isBoss).map((e) => e.floor).join(',') === Array.from({ length: 18 }, (_, i) => (i + 1) * 5).join(','))
  check('種族の属性がゾーンの属性と一致',
    ENEMY_SPECIES_BY_BLOCK.every((b, i) => b.zone === DUNGEON_CONFIG.zoneRotation[i % DUNGEON_CONFIG.zoneRotation.length]) && first.every((e, i) => e.element === ENEMY_SPECIES_BY_BLOCK[Math.floor(i / 5)].zone))

  // --- 各枠の2番目 ---
  const second = run(SECOND)
  check('2番目を引くと：1〜5階はヒダネネズミ・ヒダネネズミ・ホムラガ・カザンガメ・炎の魔人', names(second, 1).join(',') === 'ヒダネネズミ,ヒダネネズミ,ホムラガ,カザンガメ,炎の魔人')
  check('2番目を引くと：雑魚の階は全部、1番目と違う敵（ボスは同じ）',
    second.every((e, i) => (e.isBoss ? e.speciesId === first[i].speciesId : e.speciesId !== first[i].speciesId)))
  check('2番目を引いても、同じ型どうしならステータスは1番目と同じ（違うのは型のぶんだけ）',
    second.every((e, i) => e.statType !== first[i].statType || JSON.stringify(e.stats) === JSON.stringify(first[i].stats)) &&
    second.some((e, i) => !e.isBoss && e.statType === first[i].statType) && second.some((e, i) => e.statType !== first[i].statType))

  // --- エリート ---
  const elite = run(ELITE)
  const eliteFloors = elite.filter((e) => e.tier === 'elite').map((e) => e.floor)
  check('エリートが出るのは各ブロックの3・4階目だけ（1〜90階で36の階）',
    eliteFloors.length === 36 && eliteFloors.every((f) => [3, 4].includes(((f - 1) % 5) + 1)))
  check('エリートは種族の格もエリート、ボスではない', elite.filter((e) => e.tier === 'elite').every((e) => SPECIES_BY_ID[e.speciesId].tier === 'elite' && e.isBoss === false))
  check('3・4階はホムラギツネ、33・34階はブレイズナイト、88・89階はデュラハン',
    [3, 4, 33, 34, 88, 89].map((f) => elite[f - 1].name).join(',') === 'ホムラギツネ,ホムラギツネ,ブレイズナイト,ブレイズナイト,デュラハン,デュラハン')
  check('エリートの当たり外れの境目が設定どおり',
    generateEnemy({ floor: 3, rng: () => eliteChance - 0.0001 }).tier === 'elite' && generateEnemy({ floor: 3, rng: () => eliteChance }).tier === 'grunt')
  check('1・2階目とボスの階には、乱数が何でもエリートは出ない',
    [1, 2, 5, 6, 7, 10, 31, 32, 35, 90].every((f) => elite[f - 1].tier !== 'elite'))
  // 比べる相手は「同じ階・同じ型の雑魚」（型が違うと、型のぶんの差が混ざるため）
  const cmp = (f) => ({ g: calcEnemyStats({ floor: f, tier: 'grunt', statType: elite[f - 1].statType }), e: elite[f - 1].stats })
  check('エリートは同じ階・同じ型の雑魚より強い（HP・ATK・DEF が上、SPDは同じ以上）',
    eliteFloors.every((f) => { const { g, e } = cmp(f); return e.hp > g.hp && e.atk > g.atk && e.def > g.def && e.spd >= g.spd }))
  check('エリートのHPは同じ階・同じ型の雑魚の約1.5倍', eliteFloors.every((f) => { const { g, e } = cmp(f); return Math.abs(e.hp / g.hp - 1.5) < 0.03 }))
  check('エリートはそのブロックのボスより弱い（HP・ATK・DEF すべて下）',
    eliteFloors.every((f) => { const b = first[Math.ceil(f / 5) * 5 - 1].stats; const e = elite[f - 1].stats; return e.hp < b.hp && e.atk < b.atk && e.def < b.def }))
  check('エリートの絵は16×16（雑魚と同じ大きさ）で、絵がある',
    elite.filter((e) => e.tier === 'elite').every((e) => { const rows = ENEMY_SPRITES[resolveSpriteKey(e)]; return rows === SPECIES_SPRITES[e.speciesId] && rows.length === 16 }))

  // --- 全員が出る ---
  const seen = new Set([...first, ...second, ...elite].map((e) => e.speciesId))
  check('1番目・2番目・エリートを合わせると、144種ぜんぶが出る', seen.size === 144 && ALL_SPECIES.every((sp) => seen.has(sp.id)))
  check('各階の表：雑魚の階は候補2種、ボスの階は1種。3・4階目だけエリートがいる',
    Array.from({ length: 90 }, (_, i) => i + 1).every((f) => {
      const t = getSpawnTableForFloor(f); const inBlock = ((f - 1) % 5) + 1
      return t.candidates.length === (inBlock === 5 ? 1 : 2) && Boolean(t.elite) === (inBlock === 3 || inBlock === 4)
    }))
  check('全種族に見た目がある（雑魚・エリート16x16、ボス24x24）',
    [...first, ...second, ...elite].every((e) => { const rows = ENEMY_SPRITES[resolveSpriteKey(e)]; const size = e.isBoss ? 24 : 16; return rows === SPECIES_SPRITES[e.speciesId] && rows.length === size && rows.every((r) => r.length === size) }))

  // --- 本物の乱数で回した時の割合 ---
  const rng = createSeededRng(20261227)
  const tally = {}
  const N = 20000
  for (let i = 0; i < N; i++) for (const f of [1, 3, 4, 5]) { const sp = rollSpeciesForFloor(f, rng); tally[`${f}:${sp.id}`] = (tally[`${f}:${sp.id}`] || 0) + 1 }
  const rate = (key) => (tally[key] || 0) / N
  check('1階：ヒノコとヒダネネズミが半々', Math.abs(rate('1:ember') - 0.5) < 0.02 && Math.abs(rate('1:cinderMouse') - 0.5) < 0.02, `(${(rate('1:ember') * 100).toFixed(1)}% / ${(rate('1:cinderMouse') * 100).toFixed(1)}%)`)
  check('3階：エリートが設定の確率で出て、残りを2種で半々',
    Math.abs(rate('3:flameFox') - eliteChance) < 0.01 && Math.abs(rate('3:fireBat') - (1 - eliteChance) / 2) < 0.02 && Math.abs(rate('3:flareMoth') - (1 - eliteChance) / 2) < 0.02,
    `(エリート${(rate('3:flameFox') * 100).toFixed(1)}% / ${(rate('3:fireBat') * 100).toFixed(1)}% / ${(rate('3:flareMoth') * 100).toFixed(1)}%)`)
  check('4階：同じくエリートが設定の確率', Math.abs(rate('4:flameFox') - eliteChance) < 0.01)
  check('5階：必ずボス（炎の魔人）', rate('5:flameDjinn') === 1)
  check('ボスの階と91階以降は乱数を使わない', (() => { let n = 0; const count = () => { n++; return 0.5 }; generateEnemy({ floor: 5, rng: count }); generateEnemy({ floor: 91, rng: count }); return n === 0 })())

  // --- 個別の階（周ごと） ---
  const darkFirst = first[25]
  check('26階は闇の種族（1番目はヤミダマ、2番目はヨナキガラス）',
    darkFirst.speciesId === 'shadeBall' && darkFirst.name === 'ヤミダマ' && resolveSpriteKey(darkFirst) === 'shadeBall' && second[25].name === 'ヨナキガラス')
  const round2First = first[30]
  check('31階は火の2周目（1番目はランタンインプ、2番目はかまどつぼ）',
    round2First.speciesId === 'lanternImp' && round2First.element === 'fire' && resolveSpriteKey(round2First) === 'lanternImp' && second[30].name === 'かまどつぼ')
  const round2Boss = first[59]
  check('60階は闇の2周目のボス（吸血鬼伯爵・24x24）',
    round2Boss.isBoss && round2Boss.tier === 'boss' && round2Boss.speciesId === 'vampireCount' && ENEMY_SPRITES[resolveSpriteKey(round2Boss)].length === 24)
  const round3First = first[60]
  check('61階は火の3周目（1番目はオニビ、2番目はハイカブリ）',
    round3First.speciesId === 'onibi' && round3First.element === 'fire' && resolveSpriteKey(round3First) === 'onibi' && second[60].name === 'ハイカブリ')
  const round3Boss = first[89]
  check('90階は闇の3周目のボス（常闇の冥竜・24x24）',
    round3Boss.isBoss && round3Boss.speciesId === 'abyssDragon' && ENEMY_SPRITES[resolveSpriteKey(round3Boss)].length === 24)
  const beyond = generateEnemy({ floor: 91, rng: ELITE })
  const beyond93 = generateEnemy({ floor: 93, rng: ELITE })
  check('91階以降は汎用の敵のまま（抽選もエリートも無い）',
    getSpeciesForFloor(91) === null && getSpawnTableForFloor(93) === null && beyond.speciesId === null && beyond.name.includes('魔獣') && resolveSpriteKey(beyond) === 'beast' &&
    beyond93.tier === 'grunt' && beyond93.speciesId === null)
  check('同じ種族なら階が深いほど強い（1階と2階で伸びる）', first[1].stats.hp > first[0].stats.hp)
  check('型が「バランス」の敵は、型を入れる前と同じ強さ（1階ヒノコ HP64/ATK7、5階ボスの基準 HP155/ATK17）',
    first[0].statType === 'balance' && first[0].stats.hp === 64 && first[0].stats.atk === 7 &&
    calcEnemyStats({ floor: 5, tier: 'boss' }).hp === 155 && calcEnemyStats({ floor: 5, tier: 'boss' }).atk === 17)

  // --- 種族ごとのステータスの型（2026-12 追加）---
  const TYPES = DUNGEON_CONFIG.statTypes
  const all3 = [...first, ...second, ...elite]
  check('型は5つ（バランス・硬い・素早い・力・タフ）で、全144種にどれかが付いている',
    Object.keys(TYPES).join(',') === 'balance,tank,swift,power,bulky' && ALL_SPECIES.every((sp) => Boolean(TYPES[sp.statType])) &&
    Object.keys(TYPES).every((id) => ALL_SPECIES.some((sp) => sp.statType === id)))
  check('倍率は ±30% まで。掛ける項目は HP・ATK・DEF・SPD だけ',
    Object.values(TYPES).every((t) => Object.entries(t.mult).every(([k, v]) => ['hp', 'atk', 'def', 'spd'].includes(k) && v >= 0.7 - 1e-9 && v <= 1.3 + 1e-9)))
  check('バランスは倍率なし。ほかの型は、上がる項目と下がる項目の両方がある',
    Object.keys(TYPES.balance.mult).length === 0 &&
    ['tank', 'swift', 'power', 'bulky'].every((id) => Object.values(TYPES[id].mult).some((v) => v > 1) && Object.values(TYPES[id].mult).some((v) => v < 1)))
  // MPだけは種族スキル用に別の計算で入る（calcEnemyMp）。ほかの項目は「階×格×型」のまま
  const noMp = (stats) => { const { mp, ...rest } = stats; return rest }
  check('出てくる敵のステータスは「階×格×型」の計算どおりで、敵データに型が入っている（MPは種族スキル用の別計算）',
    all3.every((e) => e.statType === SPECIES_BY_ID[e.speciesId].statType && JSON.stringify(noMp(e.stats)) === JSON.stringify(noMp(calcEnemyStats({ floor: e.floor, tier: e.tier, statType: e.statType }))) &&
      e.stats.mp === calcEnemyMp({ tier: e.tier, skills: e.skills })))
  const oldFormula = (floor, tier) => { const c = DUNGEON_CONFIG.enemy[tier]; return Object.fromEntries(Object.entries(c.base).map(([k, b]) => [k, Math.round(b * (1 + floor * c.growthPerFloor))])) }
  check('バランスの敵は1〜90階のどの階・どの格でも、型を入れる前の式と同じ値',
    all3.filter((e) => e.statType === 'balance').length > 30 &&
    all3.filter((e) => e.statType === 'balance').every((e) => JSON.stringify(noMp(e.stats)) === JSON.stringify(noMp(oldFormula(e.floor, e.tier)))))
  const base4 = calcEnemyStats({ floor: 4, tier: 'grunt' })
  const turtle = second[3] // 4階の2番目＝カザンガメ（硬い）
  check('硬い（4階カザンガメ）：同じ階のバランスよりHP・DEFが高く、ATK・SPDが低い',
    turtle.name === 'カザンガメ' && turtle.statType === 'tank' && turtle.stats.hp > base4.hp && turtle.stats.def > base4.def && turtle.stats.atk < base4.atk && turtle.stats.spd < base4.spd)
  const lizard = first[3] // 4階の1番目＝マグマトカゲ（力）
  check('力（4階マグマトカゲ）：ATKが高く、HP・DEFが低い',
    lizard.name === 'マグマトカゲ' && lizard.statType === 'power' && lizard.stats.atk > base4.atk && lizard.stats.hp < base4.hp && lizard.stats.def < base4.def && lizard.stats.spd === base4.spd)
  const base3 = calcEnemyStats({ floor: 3, tier: 'grunt' })
  const bat = first[2] // 3階の1番目＝フレイムバット（素早い）
  check('素早い（3階フレイムバット）：SPDが高く、HPが低い。ATK・DEFは同じ',
    bat.name === 'フレイムバット' && bat.statType === 'swift' && bat.stats.spd > base3.spd && bat.stats.hp < base3.hp && bat.stats.atk === base3.atk && bat.stats.def === base3.def)
  const frog = second[8] // 9階の2番目＝しずくガエル（タフ）
  const base9 = calcEnemyStats({ floor: 9, tier: 'grunt' })
  check('タフ（9階しずくガエル）：HPが高く、ATKが低い。DEF・SPDは同じ',
    frog.name === 'しずくガエル' && frog.statType === 'bulky' && frog.stats.hp > base9.hp && frog.stats.atk < base9.atk && frog.stats.def === base9.def && frog.stats.spd === base9.spd)
  check('ボスにも型が付く（5階 炎の魔人＝力：基準よりATKが高くHPが低い）',
    first[4].statType === 'power' && first[4].stats.atk > 17 && first[4].stats.hp < 155)
  check('91階以降の汎用の敵はバランス（型を入れる前と同じ強さ）',
    beyond.statType === 'balance' && JSON.stringify(beyond.stats) === JSON.stringify(oldFormula(91, 'grunt')) &&
    JSON.stringify(generateEnemy({ floor: 95 }).stats) === JSON.stringify(oldFormula(95, 'boss')))
  check('型が書いていない種族・知らない型は、バランスとして扱う',
    statTypeOf(null) === 'balance' && statTypeOf({}) === 'balance' && statTypeOf({ statType: 'zzz' }) === 'balance' && statTypeOf({ statType: 'tank' }) === 'tank' &&
    JSON.stringify(calcEnemyStats({ floor: 7, tier: 'grunt', statType: 'zzz' })) === JSON.stringify(oldFormula(7, 'grunt')))
  // ブロックごとの偏り：雑魚の階（1〜4階目）に出る敵の、出やすさで重みを付けた倍率の平均
  const blockAvg = (blk, key) => {
    let sum = 0; let w = 0
    for (let i = 1; i <= 4; i++) {
      const t = getSpawnTableForFloor(blk * 5 + i)
      const parts = t.candidates.map((sp) => [sp, (t.elite ? 1 - eliteChance : 1) / t.candidates.length])
      if (t.elite) parts.push([t.elite, eliteChance])
      for (const [sp, p] of parts) { sum += p * (TYPES[sp.statType].mult[key] ?? 1); w += p }
    }
    return sum / w
  }
  check('どのブロックも、道中の敵の倍率の平均が偏りすぎていない（HP・ATK・DEFとも0.85〜1.15倍）',
    Array.from({ length: 18 }, (_, b) => b).every((b) => ['hp', 'atk', 'def'].every((k) => { const v = blockAvg(b, k); return v >= 0.85 && v <= 1.15 })))
  check('敵データの格：雑魚／エリート／ボス', enemyTier(first[0]) === 'grunt' && enemyTier(elite[2]) === 'elite' && enemyTier(first[4]) === 'boss' &&
    enemyTier({ isBoss: true }) === 'boss' && enemyTier({}) === 'grunt' && enemyTier({ tier: 'zzz', isBoss: false }) === 'grunt')

  // --- エリートのドロップ ---
  const drng = createSeededRng(555)
  const rar = { grunt: {}, elite: {}, boss: {} }
  let equip = { grunt: 0, elite: 0, boss: 0 }
  let shardSum = { grunt: 0, elite: 0, boss: 0 }
  const M = 4000
  for (let i = 0; i < M; i++) for (const grade of ['grunt', 'elite', 'boss']) {
    const d = generateDrops({ floor: 4, grade, rng: drng })
    shardSum[grade] += d.shards.count
    if (d.item) { equip[grade]++; rar[grade][d.item.rarity] = (rar[grade][d.item.rarity] || 0) + 1 }
  }
  check('エリートの装備ドロップ率は雑魚とボスの間（設定どおり）',
    equip.grunt < equip.elite && equip.elite < equip.boss && Math.abs(equip.elite / M - DUNGEON_CONFIG.drops.elite.equipChance) < 0.03, `(${(equip.elite / M * 100).toFixed(1)}%)`)
  check('エリートの装備はレア〜エピック中心・低確率レジェンダリー（コモンとユニークは出ない）',
    !rar.elite.common && !rar.elite.unique && (rar.elite.rare || 0) + (rar.elite.epic || 0) > (rar.elite.legendary || 0) * 8 && (rar.elite.legendary || 0) > 0, JSON.stringify(rar.elite))
  check('エリートの欠片は雑魚より多く、ボスより少ない', shardSum.grunt < shardSum.elite && shardSum.elite < shardSum.boss)
  check('エリートの書もその階の敵の属性', (() => { for (let i = 0; i < 3000; i++) { const d = generateDrops({ floor: 8, grade: 'elite', rng: drng }); if (d.book && ALL_SKILLS_BY_ID[d.book].element !== 'water') return false } return true })())
}

// ============================================================
// 12. 仲間と一緒に戦う
// ============================================================
console.log('\n【12】仲間と一緒に戦う')
{
  const weapon = { id: 'w', slot: 'weapon', weaponType: 'sword', element: null, atk: 10, skills: [], enchants: [] }
  const monster = { id: 'm', name: 'ヒノコ', element: 'fire', floor: 1, isBoss: false, sprite: 'ember', stats: { hp: 64, atk: 7, def: 6, spd: 9 }, level: 1, exp: 0 }
  const runRound = (b, action) => { const order = []; beginRound(b, action); let g = 0; while (b.phase === 'acting' && g++ < 50) { const r = stepBattle(b); if (r.actorId) order.push(r.actorId) } return order }
  const mk = (seed, opts = {}) => createBattle({ jobId: 'swordsman', weapon, enemyDef: generateEnemy({ floor: opts.floor || 1 }), seed, ally: opts.noAlly ? null : buildAllyForBattle(opts.monster || monster, opts.startHp ?? null) })

  check('仲間の上限は10体', MONSTER_BOX_MAX === 10 && PROGRESSION_CONFIG.monster.partySize === 1)
  const lv5 = calcMonsterStats({ ...monster, level: 5 })
  check('仲間はレベルで強くなる', lv5.hp > 64 && lv5.atk > 7 && calcMonsterStats(monster).hp === 64)
  const grown = applyMonsterExp(monster, expToNextLevel(1) + 2)
  check('仲間に経験値が入りレベルが上がる', grown.level === 2 && grown.exp === 2 && monster.level === 1)
  check('旧セーブの仲間にレベルが補われる', migrateMonsters([{ id: 'x', name: '古い' }])[0].level === 1)

  const b = mk(5)
  check('仲間が戦闘に参加する（HP満タン）', b.ally && b.ally.stats.hp === 64 && b.ally.stats.maxHp === 64 && b.ally.name === '仲間のヒノコ')
  check('持ち越しHPで参加できる', mk(5, { startHp: 20 }).ally.stats.hp === 20)
  check('仲間なしの戦闘は今まで通り', mk(5, { noAlly: true }).ally === undefined)

  const enemyHp0 = b.enemy.stats.hp
  const order = runRound(b, { type: 'normalAttack' })
  check('1ラウンドに プレイヤー・仲間・敵 が1回ずつ行動する', order.slice().sort().join(',') === 'ally,enemy,player', `(実際: ${order.join(',')})`)
  check('仲間が自動で攻撃する', b.log.some((l) => l.text.startsWith('仲間のヒノコ の')) && b.enemy.stats.hp < enemyHp0)

  // 敵の狙い：仲間とプレイヤーの両方が狙われる（割合は設定値あたり）
  let hitAlly = 0, hitPlayer = 0
  for (let seed = 1; seed <= 400; seed++) {
    const t = mk(seed * 7)
    const before = { p: t.player.stats.hp, a: t.ally.stats.hp }
    runRound(t, { type: 'normalAttack' })
    if (t.ally.stats.hp < before.a) hitAlly++
    if (t.player.stats.hp < before.p) hitPlayer++
  }
  const rate = hitAlly / (hitAlly + hitPlayer)
  check('敵は仲間も狙う（約4割）', Math.abs(rate - PROGRESSION_CONFIG.monster.enemyTargetsAllyRate) < 0.08, `(実際: ${(rate * 100).toFixed(1)}%)`)

  // 仲間が倒れても戦闘は続く／プレイヤーが倒れたら敗北
  const weak = mk(3, { startHp: 1, floor: 5 })
  let guard = 0
  while (weak.ally.stats.hp > 0 && !weak.result && guard++ < 60) runRound(weak, { type: 'normalAttack' })
  check('仲間が倒れても戦闘は続く', weak.ally.stats.hp === 0 && weak.result !== 'lose' && weak.log.some((l) => l.text.includes('仲間のヒノコ は倒れてしまった')))
  const after = runRound(weak, { type: 'normalAttack' })
  check('倒れた仲間は行動しない', !after.includes('ally'))
  check('仲間が倒れた後、敵は必ずプレイヤーを狙う', weak.ally.stats.hp === 0)
  const lose = mk(9, { floor: 25, monster: { ...monster, stats: { hp: 99999, atk: 1, def: 6, spd: 9 } } })
  lose.player.stats.hp = 1
  guard = 0
  while (!lose.result && guard++ < 200) runRound(lose, { type: 'normalAttack' })
  check('プレイヤーが倒れたら、仲間が生きていても敗北', lose.result === 'lose' && lose.ally.stats.hp > 0)

  // 仲間がいると勝ちやすくなる（同じ条件で5階ボスに100戦）
  const winRate = (withAlly) => {
    let wins = 0
    for (let seed = 1; seed <= 100; seed++) {
      const t = mk(seed * 31, { floor: 5, noAlly: !withAlly, monster: { ...monster, level: 4 } })
      let g = 0
      while (!t.result && g++ < 200) runRound(t, { type: 'normalAttack' })
      if (t.result === 'win') wins++
    }
    return wins
  }
  const solo = winRate(false), duo = winRate(true)
  check('仲間がいるほうが勝率が高い', duo > solo, `(ソロ${solo}% → 仲間あり${duo}%)`)
  console.log(`    参考：5階ボス（初期Lv1・武器ATK10・通常攻撃のみ）勝率 ソロ${solo}% → 仲間ヒノコLv4あり${duo}%`)
}

// ============================================================
// 13. モンスターの攻撃は本体の属性攻撃／攻撃演出
// ============================================================
console.log('\n【13】モンスターの属性攻撃・攻撃演出')
{
  const fireEnemy = () => generateEnemy({ floor: 1 }) // 1階は火の敵
  const weakToFire = ELEMENT_IDS.find((el) => getElementMultiplier('fire', el) > 1)
  const resistsFire = ELEMENT_IDS.find((el) => getElementMultiplier('fire', el) < 1)
  const sword = (element) => ({ id: 'w', slot: 'weapon', weaponType: 'sword', element, atk: 10, skills: [], enchants: [] })
  const runRound = (b, action) => { beginRound(b, action); let g = 0; while (b.phase === 'acting' && g++ < 50) stepBattle(b) }
  // 敵の攻撃イベントを1つ拾う（外れることがあるので当たるまでシードを変える）
  const enemyHit = (weaponElement) => {
    for (let seed = 1; seed < 60; seed++) {
      const b = createBattle({ jobId: 'swordsman', weapon: sword(weaponElement), enemyDef: fireEnemy(), seed })
      runRound(b, { type: 'normalAttack' })
      const ev = b.uiEvents.find((e) => e.type === 'damage' && e.source === 'enemy')
      if (ev) return { ev, log: b.log.map((l) => l.text).join('|') }
    }
    return null
  }
  const neutral = enemyHit(null), weak = enemyHit(weakToFire), resist = enemyHit(resistsFire)
  check('敵の攻撃は本体の属性（火の敵なら火の攻撃）', neutral.ev.element === 'fire' && weak.ev.element === 'fire')
  check('こちらが無属性なら相性は等倍', neutral.ev.elemMult === 1)
  check('こちらの属性が弱点なら敵の攻撃が痛くなる', weak.ev.elemMult > 1 && weak.log.includes('弱点！'))
  check('こちらの属性が耐性なら敵の攻撃が軽くなる', resist.ev.elemMult < 1 && resist.log.includes('耐性…'))

  // 平均ダメージでも確かめる（弱点 > 等倍 > 耐性）
  const avgEnemyDmg = (weaponElement) => {
    let total = 0, n = 0
    for (let seed = 1; seed <= 200; seed++) {
      const b = createBattle({ jobId: 'swordsman', weapon: sword(weaponElement), enemyDef: fireEnemy(), seed })
      runRound(b, { type: 'normalAttack' })
      for (const e of b.uiEvents) if (e.type === 'damage' && e.source === 'enemy') { total += e.amount; n++ }
    }
    return total / n
  }
  const dW = avgEnemyDmg(weakToFire), dN = avgEnemyDmg(null), dR = avgEnemyDmg(resistsFire)
  check('敵から受ける平均ダメージ：弱点 > 等倍 > 耐性', dW > dN && dN > dR, `(${dW.toFixed(1)} / ${dN.toFixed(1)} / ${dR.toFixed(1)})`)

  // プレイヤーの通常攻撃は無属性のまま
  const pb = createBattle({ jobId: 'swordsman', weapon: sword(weakToFire), enemyDef: fireEnemy(), seed: 3 })
  runRound(pb, { type: 'normalAttack' })
  const pEv = pb.uiEvents.find((e) => e.type === 'damage' && e.source === 'player')
  check('プレイヤーの通常攻撃は無属性のまま', !pEv || (pEv.element === null && pEv.elemMult === 1))

  // 仲間の攻撃も本体の属性
  const waterMon = { id: 'm', name: 'ミズタマ', element: 'water', floor: 6, isBoss: false, sprite: 'puddleEye', stats: { hp: 80, atk: 9, def: 7, spd: 30 }, level: 1, exp: 0 }
  let allyEv = null
  for (let seed = 1; seed < 40 && !allyEv; seed++) {
    const ab = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: fireEnemy(), seed, ally: buildAllyForBattle(waterMon) })
    runRound(ab, { type: 'normalAttack' })
    allyEv = ab.uiEvents.find((e) => e.type === 'damage' && e.source === 'ally')
  }
  check('仲間の攻撃は本体の属性（水の仲間なら水の攻撃）で、相性が乗る',
    allyEv.element === 'water' && allyEv.elemMult === getElementMultiplier('water', 'fire'))

  // 攻撃演出の出し分け
  check('演出：剣の通常攻撃は斬撃', resolveEffectKind({ source: 'player', weaponType: 'sword' }) === 'slash')
  check('演出：属性スキルはその属性', resolveEffectKind({ source: 'player', weaponType: 'sword', skillElement: 'thunder' }) === 'thunder')
  check('演出：仲間の攻撃は本体の属性', resolveEffectKind({ source: 'ally', element: 'water' }) === 'water')
  check('演出：属性のない仲間は爪', resolveEffectKind({ source: 'ally', element: null }) === 'claw')
  check('演出：種族の動きが無い敵の攻撃は本体の属性（種族の動きは test/species-traits-smoke.js）', resolveEffectKind({ source: 'enemy', element: 'fire' }) === 'fire')
  check('演出：属性のない敵は爪', resolveEffectKind({ source: 'enemy', element: null }) === 'claw')
  check('演出：知らない武器種は汎用の打撃', resolveEffectKind({ source: 'player', weaponType: 'spear' }) === 'impact')
  check('演出：全種類のコマが作れて、マスの範囲に収まる',
    Object.keys(EFFECTS).every((k) => { const f = getEffectFrames(k); return f.length >= 5 && f.some((fr) => fr.length > 0) && f.every((fr) => fr.every((px) => px.x >= 0 && px.y >= 0 && px.x < FX_GRID && px.y < FX_GRID)) }))
}

// ============================================================
// 14. 合成でスキルに+値が付く（おまけ要素）
// ============================================================
console.log('\n【14】スキルの+値')
{
  const cfg = PROGRESSION_CONFIG.skillPlus
  const sw = SKILLS_NORMAL.filter((sk) => sk.weaponType === 'sword')
  const A = sw[0].id, B = sw[1].id
  const mkW = (id, skills, rarity = 'epic') => ({ id, slot: 'weapon', weaponType: 'sword', rarity, name: id, atk: 10, floor: 1, skills, enchants: [] })
  const base = mkW('b', [{ skillId: A, plus: 0 }])
  const same = mkW('p1', [{ skillId: A, plus: 0 }])
  const same2 = mkW('p2', [{ skillId: A, plus: 0 }])
  const other = mkW('p3', [{ skillId: B, plus: 0 }])
  const always = () => 0, never = () => 0.999999

  check('+値が高いほど上がる確率が下がる',
    skillPlusChance(0) === cfg.baseChance && skillPlusChance(1) < skillPlusChance(0) && skillPlusChance(3) < skillPlusChance(2))
  check('どんどん下がる（+3で最初の4分の1以下）', skillPlusChance(3) < skillPlusChance(0) / 4)
  check('上限に達したら上がらない', skillPlusChance(cfg.max) === 0)

  const up = fuse({ base, parents: [same], rng: always })
  check('同じスキルを持つ親を合成すると+値が付くことがある',
    !up.error && up.item.skills[0].plus === 1 && up.skillUps.length === 1 && up.skillUps[0].from === 0 && up.skillUps[0].to === 1 && up.skillRolls === 1)
  const miss = fuse({ base, parents: [same], rng: never })
  check('外れたら+値は付かない（合成そのものは成功）', !miss.error && miss.item.skills[0].plus === 0 && miss.skillUps.length === 0 && miss.skillRolls === 1)
  check('同じスキルが無ければ抽選しない', fuse({ base, parents: [other], rng: always }).skillRolls === 0)
  check('欠片だけの合成では抽選しない', fuse({ base, shardsUsed: { 1: 2 }, rng: always }).skillRolls === 0)
  const two = fuse({ base, parents: [same, same2], rng: always })
  check('同じスキルの親が2つなら2回抽選（最大+2）', two.skillRolls === 2 && two.item.skills[0].plus === 2)
  // 親の方を残した時は、消えるベース側のスキルが抽選の素になる
  const keepParent = fuse({ base, parents: [mkW('p4', [{ skillId: A, plus: 2 }])], keepSkillKeys: ['p4:s0'], rng: always })
  check('親の+値つきスキルを残しても抽選される（+2→+3）', keepParent.item.skills[0].plus === 3 && keepParent.skillUps[0].from === 2)
  const capped = fuse({ base: mkW('c', [{ skillId: A, plus: cfg.max }]), parents: [same], rng: always })
  check('上限のスキルは抽選しない', capped.skillRolls === 0 && capped.item.skills[0].plus === cfg.max)
  check('元のベースを書き換えない', base.skills[0].plus === 0)

  // 実際の確率（+0のスキルに2000回）
  let hits = 0, seed = 12345
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
  for (let i = 0; i < 2000; i++) if (fuse({ base, parents: [same], rng: rnd }).skillUps.length) hits++
  check('+0→+1は設定どおりの確率（約25%）', Math.abs(hits / 2000 - cfg.baseChance) < 0.03, `(実際: ${(hits / 20).toFixed(1)}%)`)

  const pool = buildSkillPool(base, [same, other])
  check('同じスキルの個数を数えられる（表示用）', countSkillDuplicates(pool, [pool[0]])[pool[0].key] === 1 && countSkillDuplicates(pool, [pool[2]])[pool[2].key] === 0)

  // +値の効果はおまけ程度（威力+3%・消費MPは少し減る）
  const mpSkill = SKILLS_NORMAL.find((sk) => sk.mp >= 10) || sw[0]
  check('+値で消費MPが少しだけ減る（+5でも1割以内）',
    getSkillMpCost({ skillId: mpSkill.id, plus: 5 }) <= getSkillMpCost({ skillId: mpSkill.id, plus: 0 }) &&
    getSkillMpCost({ skillId: mpSkill.id, plus: 5 }) >= Math.floor(mpSkill.mp * 0.9))
}

// ============================================================
// 15. スキルの書
// ============================================================
console.log('\n【15】スキルの書')
{
  const rng = createSeededRng(2024)
  // 中身：敵の属性のスキルだけ。★はレア度の抽選に従う
  const stars = { grunt: {}, boss: {} }
  let elementOk = true
  for (let i = 0; i < 3000; i++) {
    for (const grade of ['grunt', 'boss']) {
      const el = ELEMENT_IDS[i % ELEMENT_IDS.length]
      const sk = ALL_SKILLS_BY_ID[generateSkillBook({ element: el, grade, rng })]
      if (!sk || sk.element !== el) elementOk = false
      stars[grade][sk.star] = (stars[grade][sk.star] || 0) + 1
    }
  }
  check('書の中身は必ず敵と同じ属性のスキル', elementOk)
  const avg = (o) => Object.entries(o).reduce((a, [k, v]) => a + Number(k) * v, 0) / 3000
  check('雑魚の書は★1が中心', (stars.grunt[1] || 0) / 3000 > 0.6, `(★1: ${((stars.grunt[1] || 0) / 30).toFixed(0)}%)`)
  check('ボスの書のほうが★が高い（装備と同じレア度表）', avg(stars.boss) > avg(stars.grunt), `(平均★ 雑魚${avg(stars.grunt).toFixed(2)} / ボス${avg(stars.boss).toFixed(2)})`)
  check('ボスの書からは★3以上も出る', (stars.boss[3] || 0) + (stars.boss[4] || 0) > 0)
  check('属性スキルを持たない属性は書が出ない', generateSkillBook({ element: 'none', grade: 'grunt', rng }) === null)

  // ドロップ率：装備より低い・ボスでも確定ではない
  let bookG = 0, bookB = 0, equipG = 0, zoneOk = true
  const N = 4000
  for (let i = 0; i < N; i++) {
    const g = generateDrops({ floor: 3, grade: 'grunt', rng }); if (g.book) { bookG++; if (ALL_SKILLS_BY_ID[g.book].element !== 'fire') zoneOk = false } if (g.item) equipG++
    const b = generateDrops({ floor: 10, grade: 'boss', rng }); if (b.book) { bookB++; if (ALL_SKILLS_BY_ID[b.book].element !== 'water') zoneOk = false }
  }
  check('雑魚の書ドロップは装備より低い（約6%）', bookG < equipG && Math.abs(bookG / N - DUNGEON_CONFIG.drops.grunt.bookChance) < 0.02, `(書${(bookG / N * 100).toFixed(1)}% / 装備${(equipG / N * 100).toFixed(1)}%)`)
  check('ボスでも書は確定ではない（約12%）', bookB < N * 0.2 && bookB > 0, `(${(bookB / N * 100).toFixed(1)}%)`)
  check('落ちる書はその階の敵の属性（3階=火、10階=水）', zoneOk)

  // 使う
  const fire = SKILLS_ELEMENTAL.filter((sk) => sk.element === 'fire')
  const mkW = (rarity, skills) => ({ id: 'w', slot: 'weapon', weaponType: 'bow', rarity, name: '弓', atk: 10, skills, enchants: [] })
  const free = mkW('epic', [{ skillId: fire[0].id, plus: 0 }])
  check('空き枠があれば「覚える」', previewSkillBook(free, fire[1].id).kind === 'add')
  const added = applySkillBook({ weapon: free, skillId: fire[1].id })
  check('書を使うとスキルを覚える（武器種は問わない）', !added.error && added.kind === 'add' && added.item.skills.length === 2 && added.item.skills[1].skillId === fire[1].id)
  check('元の武器を書き換えない', free.skills.length === 1)

  const full = mkW('common', [{ skillId: fire[0].id, plus: 2 }])
  check('枠が埋まっていれば「入れ替える」', previewSkillBook(full, fire[1].id).kind === 'replace')
  check('入れ替える枠を選ばないと使えない', Boolean(applySkillBook({ weapon: full, skillId: fire[1].id }).error))
  const replaced = applySkillBook({ weapon: full, skillId: fire[1].id, replaceIndex: 0 })
  check('選んだ枠のスキルと入れ替わる（+値は0から）', !replaced.error && replaced.item.skills.length === 1 && replaced.item.skills[0].skillId === fire[1].id && replaced.item.skills[0].plus === 0)

  const pv = previewSkillBook(full, fire[0].id)
  check('同じスキルの書は+値チャンスになる（+値が高いほど低い）', pv.kind === 'plus' && pv.chance === skillPlusChance(2))
  const hit = applySkillBook({ weapon: full, skillId: fire[0].id, rng: () => 0 })
  const miss = applySkillBook({ weapon: full, skillId: fire[0].id, rng: () => 0.9999 })
  check('当たれば+1、外れても書は使った扱い', hit.plusUp.to === 3 && hit.item.skills[0].plus === 3 && !miss.error && miss.plusUp === null && miss.item.skills[0].plus === 2)
  check('上限まで育ったスキルの書は使えない',
    previewSkillBook(mkW('common', [{ skillId: fire[0].id, plus: PROGRESSION_CONFIG.skillPlus.max }]), fire[0].id).kind === 'blocked')
  check('武器以外には使えない', Boolean(applySkillBook({ weapon: { id: 'a', slot: 'armor', rarity: 'rare' }, skillId: fire[0].id }).error))
  check('スキル枠のない武器（ユニーク）には使えない', previewSkillBook(mkW('unique', []), fire[0].id).kind === 'blocked')
}

// ============================================================
// 16. よけられた攻撃では状態異常などが付かない
// ============================================================
console.log('\n【16】よけられたら状態異常が付かない')
{
  const all = [...SKILLS_NORMAL, ...SKILLS_ELEMENTAL]
  const runRound = (b, action) => { beginRound(b, action); let g = 0; while (b.phase === 'acting' && g++ < 50) stepBattle(b) }
  // 相手に効果をかける攻撃スキルを種類ごとに集める
  const withEffect = (pred) => all.filter((sk) => sk.attack && sk.effects.some(pred))
  const ailmentSkills = withEffect((e) => e.type === 'ailment' || e.type === 'randomAilment')
  const debuffSkills = withEffect((e) => e.type === 'statMod' && e.target === 'enemy')
  check('検証対象：状態異常つき攻撃スキルが複数ある', ailmentSkills.length >= 20, `(${ailmentSkills.length}個)`)

  // 敵の回避を100%にして必ずよけさせる／0にして必ず当てる（命中判定だけ変えて、あとは同じ条件）
  const trial = (skill, evasion, seed) => {
    const weapon = { id: 'w', slot: 'weapon', weaponType: skill.weaponType || 'sword', element: skill.element || null, atk: 10, skills: [{ skillId: skill.id, plus: 0 }], enchants: [] }
    const b = createBattle({ jobId: 'swordsman', weapon, enemyDef: generateEnemy({ floor: 30 }), seed })
    b.player.stats.mp = 999; b.player.stats.maxMp = 999
    b.enemy.stats.evasion = evasion
    b.enemy.stats.hp = 99999; b.enemy.stats.maxHp = 99999
    beginRound(b, { type: 'skill', skillRef: weapon.skills[0] })
    // プレイヤーの行動だけ進める（敵の行動で状況が変わらないよう、プレイヤーが動いたら止める）
    let g = 0, acted = false
    while (b.phase === 'acting' && g++ < 10 && !acted) { const r = stepBattle(b); if (r.actorId === 'player') acted = true }
    const dodged = b.log.some((l) => l.text.includes('は攻撃をかわした'))
    const hit = b.uiEvents.some((e) => e.type === 'damage' && e.target === 'enemy')
    return { ailments: b.enemy.ailments.length, debuffs: b.enemy.mods.filter((m) => m.amount < 0).length, dodged, hit }
  }

  let missAilments = 0, missTrials = 0, hitAilments = 0, hitTrials = 0
  for (const skill of ailmentSkills) {
    for (let seed = 1; seed <= 40; seed++) {
      const m = trial(skill, 100, seed)
      if (m.dodged && !m.hit) { missTrials++; missAilments += m.ailments }
      const h = trial(skill, 0, seed)
      if (h.hit) { hitTrials++; hitAilments += h.ailments > 0 ? 1 : 0 }
    }
  }
  check('全部よけられた時は状態異常が1つも付かない', missTrials > 500 && missAilments === 0, `(${missTrials}回よけられて付与${missAilments}回)`)
  check('当たった時は今まで通り状態異常が付く', hitAilments > hitTrials * 0.1, `(${hitTrials}回当たって付与${hitAilments}回)`)

  let missDebuffs = 0, missD = 0, hitDebuffs = 0
  for (const skill of debuffSkills) {
    for (let seed = 1; seed <= 20; seed++) {
      const m = trial(skill, 100, seed)
      if (m.dodged && !m.hit) { missD++; missDebuffs += m.debuffs }
      if (trial(skill, 0, seed).debuffs > 0) hitDebuffs++
    }
  }
  check('全部よけられた時は弱体（デバフ）も付かない', missD > 100 && missDebuffs === 0, `(${missD}回よけられて付与${missDebuffs}回)`)
  check('当たった時は弱体が付く', hitDebuffs > 0)

  // 攻撃を伴わない補助スキル（自分へのバフなど）は影響を受けない
  const selfBuff = all.find((sk) => !sk.attack && sk.effects.some((e) => e.type === 'statMod' && e.target === 'self'))
  const sb = (() => {
    const weapon = { id: 'w', slot: 'weapon', weaponType: selfBuff.weaponType || 'sword', element: null, atk: 10, skills: [{ skillId: selfBuff.id, plus: 0 }], enchants: [] }
    const b = createBattle({ jobId: 'swordsman', weapon, enemyDef: generateEnemy({ floor: 1 }), seed: 5 })
    b.player.stats.mp = 999; b.enemy.stats.evasion = 100
    runRound(b, { type: 'skill', skillRef: weapon.skills[0] })
    return b.player.mods.length
  })()
  check('自分にかける補助スキルは今まで通り効く', sb > 0)
}

// ============================================================
console.log('\n【17】色違い（上位種・レア個体）')
{
  const V = DUNGEON_CONFIG.variants
  const rareC = V.rare.chance
  const elderC = V.elder.chance
  const elderFrom = V.elder.fromFloor
  // 乱数を順番に返す（足りなくなったら最後の値を返し続ける）
  const seq = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)] }
  // 雑魚の階（エリートが出ない1・2階目）の乱数は「候補の抽選 → 色違いの抽選」の順
  const gen = (floor, variantRoll) => generateEnemy({ floor, rng: seq(0.2, variantRoll) })

  check('色違いは2つ（レア個体・上位種）。出かたの設定と色の設定でキーと名前がそろっている',
    Object.keys(V).join(',') === 'rare,elder' && Object.keys(V).every((id) => SPRITE_VARIANTS[id] && SPRITE_VARIANTS[id].name === V[id].name))
  check('確率の合計は1未満で、上位種は最初のブロックより後から出る', rareC > 0 && elderC > 0 && rareC + elderC < 1 && elderFrom === 6 && V.rare.fromFloor === 1)

  // --- 抽選 ---
  const normal1 = gen(1, 0.99)
  const rare1 = gen(1, 0)
  check('外れた時は普通の個体（variant は null）で、色違いを入れる前と同じ強さ',
    normal1.variant === null && JSON.stringify({ ...normal1.stats, mp: 0 }) === JSON.stringify({ ...calcEnemyStats({ floor: 1, tier: 'grunt', statType: normal1.statType }), mp: 0 }) &&
    normal1.stats.mp === calcEnemyMp({ tier: 'grunt', skills: normal1.skills }))
  check('レア個体の当たり外れの境目が設定どおり', gen(1, rareC - 0.0001).variant === 'rare' && gen(1, rareC).variant !== 'rare')
  check(`上位種の当たり外れの境目が設定どおり（${elderFrom}階から）`,
    gen(elderFrom, rareC).variant === 'elder' && gen(elderFrom, rareC + elderC - 0.0001).variant === 'elder' && gen(elderFrom, rareC + elderC).variant === null)
  check(`上位種は${elderFrom - 1}階までは出ない（当たっても普通の個体。レア個体は1階から出る）`,
    [1, 2, 3, 4].every((f) => generateEnemy({ floor: f, rng: seq(0.5, 0.2, rareC + 0.001) }).variant === null) && rare1.variant === 'rare')
  check('レア個体：名前・種族・絵のキー・型・格・ステータスは普通の個体と同じ（違うのは variant だけ）',
    (() => { const { id: _a, variant: _b, ...r } = rare1; const { id: _c, variant: _d, ...n } = normal1; return JSON.stringify(r) === JSON.stringify(n) })() &&
    rare1.name === 'ヒノコ' && rare1.sprite === 'ember' && resolveSpriteKey(rare1) === 'ember')

  // --- 上位種の強さ ---
  const elder7 = gen(7, rareC)
  const normal7 = gen(7, 0.99)
  const eliteStats7 = calcEnemyStats({ floor: 7, tier: 'elite', statType: elder7.statType })
  const bossStats10 = calcEnemyStats({ floor: 10, tier: 'boss' })
  check('上位種：名前・種族・絵のキーは普通の個体と同じ', elder7.variant === 'elder' && elder7.name === normal7.name && elder7.speciesId === normal7.speciesId && elder7.sprite === normal7.sprite && elder7.tier === 'grunt' && elder7.isBoss === false)
  check('上位種は同じ階・同じ種族の普通の個体より強い（HP約1.25倍、ATK・DEFが上、SPDは同じ）',
    Math.abs(elder7.stats.hp / normal7.stats.hp - V.elder.mult.hp) < 0.02 && elder7.stats.atk > normal7.stats.atk && elder7.stats.def > normal7.stats.def && elder7.stats.spd === normal7.stats.spd,
    `(HP ${normal7.stats.hp}→${elder7.stats.hp} / ATK ${normal7.stats.atk}→${elder7.stats.atk} / DEF ${normal7.stats.def}→${elder7.stats.def})`)
  check('上位種は同じ階・同じ型のエリートより HP が少なく、ブロックのボスより弱い',
    elder7.stats.hp < eliteStats7.hp && elder7.stats.hp < bossStats10.hp && elder7.stats.atk < bossStats10.atk && elder7.stats.def < bossStats10.def)
  check('calcEnemyStats：色違いを渡さない時・知らない色違いの時は今までと同じ値',
    JSON.stringify(calcEnemyStats({ floor: 40, tier: 'grunt', statType: 'tank' })) === JSON.stringify(calcEnemyStats({ floor: 40, tier: 'grunt', statType: 'tank', variant: null })) &&
    JSON.stringify(calcEnemyStats({ floor: 40, tier: 'grunt', statType: 'tank' })) === JSON.stringify(calcEnemyStats({ floor: 40, tier: 'grunt', statType: 'tank', variant: 'nothing' })))

  // --- 色違いにならない敵 ---
  const always = () => 0 // どの抽選も「当たり」になる乱数
  check('エリートは色違いにならない（3階で全部当たりの乱数＝エリートの普通の個体）',
    (() => { const e = generateEnemy({ floor: 3, rng: always }); return e.tier === 'elite' && e.variant === null })())
  check('ボスと91階以降の汎用の敵は色違いにならない',
    [5, 30, 90, 91, 93, 95].every((f) => generateEnemy({ floor: f, rng: always }).variant === null))
  check('色違いの抽選は、雑魚の時だけ乱数を1回使う（エリート・ボス・種族がいない敵では使わない）',
    (() => {
      let n = 0; const count = () => { n++; return 0.5 }
      const sp = getSpeciesForFloor(1)
      rollVariant({ floor: 1, tier: 'grunt', species: sp }, count); const grunt = n
      rollVariant({ floor: 3, tier: 'elite', species: sp }, count); rollVariant({ floor: 5, tier: 'boss', species: sp }, count); rollVariant({ floor: 91, tier: 'grunt', species: null }, count)
      return grunt === 1 && n === 1
    })())
  check('variantOf：知らない値・項目なし・継承した名前（toString など）は普通の個体',
    variantOf({ variant: 'rare' }) === 'rare' && variantOf({ variant: 'elder' }) === 'elder' && variantOf({}) === null && variantOf(null) === null &&
    variantOf({ variant: 'gold' }) === null && variantOf({ variant: 'toString' }) === null && variantOf({ variant: 3 }) === null)

  // --- 本物の乱数で回した時の割合 ---
  {
    const rng = createSeededRng(20261228)
    const N = 20000
    const tally = { 1: {}, 7: {}, 8: {} }
    for (let i = 0; i < N; i++) for (const f of [1, 7, 8]) { const e = generateEnemy({ floor: f, rng }); const k = e.tier === 'elite' ? 'elite' : e.variant || 'normal'; tally[f][k] = (tally[f][k] || 0) + 1 }
    const rate = (f, k) => (tally[f][k] || 0) / N
    check('1階：レア個体が設定の確率で出て、上位種は出ない', Math.abs(rate(1, 'rare') - rareC) < 0.005 && rate(1, 'elder') === 0, `(レア個体${(rate(1, 'rare') * 100).toFixed(2)}%)`)
    check('7階：レア個体と上位種が設定の確率で出る', Math.abs(rate(7, 'rare') - rareC) < 0.005 && Math.abs(rate(7, 'elder') - elderC) < 0.008,
      `(レア個体${(rate(7, 'rare') * 100).toFixed(2)}% / 上位種${(rate(7, 'elder') * 100).toFixed(2)}%)`)
    check('8階（エリートが出る階）：エリートの確率は変わらず、色違いはエリート以外から出る',
      Math.abs(rate(8, 'elite') - DUNGEON_CONFIG.spawn.eliteChance) < 0.01 && Math.abs(rate(8, 'elder') - (1 - DUNGEON_CONFIG.spawn.eliteChance) * elderC) < 0.008,
      `(エリート${(rate(8, 'elite') * 100).toFixed(1)}% / 上位種${(rate(8, 'elder') * 100).toFixed(2)}%)`)
  }

  // --- 経験値 ---
  const expMult = PROGRESSION_CONFIG.enemyExp.variantMult
  check('経験値：レア個体は雑魚の3倍、上位種は1.5倍。色違いでなければ今までと同じ',
    enemyExpFor({ floor: 12, grade: 'grunt', variant: 'rare' }) === Math.round(PROGRESSION_CONFIG.enemyExp.grunt * (1 + 12 * PROGRESSION_CONFIG.enemyExp.perFloor) * expMult.rare) &&
    expMult.rare === 3 && expMult.elder === 1.5 &&
    enemyExpFor({ floor: 12, grade: 'grunt', variant: 'elder' }) > enemyExpFor({ floor: 12, grade: 'grunt' }) &&
    enemyExpFor({ floor: 12, grade: 'grunt', variant: null }) === enemyExpFor({ floor: 12, grade: 'grunt' }) &&
    enemyExpFor({ floor: 12, grade: 'boss' }) === Math.round(PROGRESSION_CONFIG.enemyExp.boss * (1 + 12 * PROGRESSION_CONFIG.enemyExp.perFloor)))

  // --- ドロップ ---
  {
    const drng = createSeededRng(909)
    const N = 3000
    let rareEquip = 0, rareCommon = 0, rareShardOk = true, elderEquip = 0, elderShardOk = true, gruntEquip = 0
    for (let i = 0; i < N; i++) {
      const r = generateDrops({ floor: 7, grade: 'grunt', variant: 'rare', rng: drng })
      if (r.item) { rareEquip++; if (r.item.rarity === 'common') rareCommon++ }
      if (r.shards.count < V.rare.drops.shards[0] || r.shards.count > V.rare.drops.shards[1] || r.shards.tier !== 2) rareShardOk = false
      const e = generateDrops({ floor: 7, grade: 'grunt', variant: 'elder', rng: drng })
      if (e.item) elderEquip++
      if (e.shards.count < V.elder.drops.shards[0] || e.shards.count > V.elder.drops.shards[1]) elderShardOk = false
      if (generateDrops({ floor: 7, grade: 'grunt', rng: drng }).item) gruntEquip++
    }
    check('レア個体：装備が必ず落ちて、コモンは出ない（エリートと同じレア度の表）。欠片は6〜8個', rareEquip === N && rareCommon === 0 && rareShardOk)
    check('上位種：装備は雑魚の約2倍（30%）落ちる。欠片は3〜4個', Math.abs(elderEquip / N - V.elder.drops.equipChance) < 0.03 && elderShardOk, `(${(elderEquip / N * 100).toFixed(1)}%)`)
    check('普通の雑魚のドロップは今までどおり（装備15%）', Math.abs(gruntEquip / N - DUNGEON_CONFIG.drops.grunt.equipChance) < 0.03, `(${(gruntEquip / N * 100).toFixed(1)}%)`)
    const a = createSeededRng(4242); const b = createSeededRng(4242)
    const strip = (d) => JSON.stringify({ ...d, item: d.item && { ...d.item, id: null } })
    check('色違いを渡さない時のドロップは、色違いを入れる前と同じ引き方（同じ乱数なら同じ結果）',
      Array.from({ length: 200 }, () => strip(generateDrops({ floor: 14, grade: 'grunt', rng: a })) === strip(generateDrops({ floor: 14, grade: 'grunt', variant: null, rng: b }))).every(Boolean))
  }

  // --- 仲間 ---
  {
    const weapon = createStarterEquipment()[0]
    const rareBattle = createBattle({ jobId: 'swordsman', weapon, enemyDef: gen(7, 0), seed: 1 })
    const elderBattle = createBattle({ jobId: 'swordsman', weapon, enemyDef: gen(7, rareC), seed: 1 })
    const normalBattle = createBattle({ jobId: 'swordsman', weapon, enemyDef: gen(7, 0.99), seed: 1 })
    const joinRate = (battle, seed) => { const rng = createSeededRng(seed); let hits = 0; for (let i = 0; i < 20000; i++) if (rollJoin(battle.enemy, rng)) hits++; return hits / 20000 }
    const jc = PROGRESSION_CONFIG.join
    check('仲間になる確率：レア個体は25%、上位種と普通の個体は雑魚と同じ',
      Math.abs(joinRate(rareBattle, 1) - jc.variantChance.rare) < 0.015 && jc.variantChance.rare === 0.25 &&
      Math.abs(joinRate(elderBattle, 2) - jc.gruntChance) < 0.012 && Math.abs(joinRate(normalBattle, 3) - jc.gruntChance) < 0.012)
    const rareMon = createMonsterFromEnemy(rareBattle.enemy, { now: 3000, rand: () => 0.5 })
    const elderMon = createMonsterFromEnemy(elderBattle.enemy, { now: 3001, rand: () => 0.5 })
    const normalMon = createMonsterFromEnemy(normalBattle.enemy, { now: 3002, rand: () => 0.5 })
    check('色違いの敵は、その色のまま仲間になる（絵のキーと種族IDは普通の個体と同じ）',
      rareMon.variant === 'rare' && elderMon.variant === 'elder' && normalMon.variant === null &&
      rareMon.sprite === normalMon.sprite && rareMon.speciesId === normalMon.speciesId && elderMon.sprite === normalMon.sprite && rareMon.name === normalMon.name)
    check('上位種の仲間は、上位種の強さのまま仲間になる。レア個体の仲間は普通の個体と同じ強さ',
      elderMon.stats.hp === elderBattle.enemy.stats.maxHp && elderMon.stats.hp > normalMon.stats.hp && JSON.stringify(rareMon.stats) === JSON.stringify(normalMon.stats))
    check('戦闘に出す時も色違いが伝わる', buildAllyForBattle(rareMon).variant === 'rare' && buildAllyForBattle(elderMon).variant === 'elder' && buildAllyForBattle(normalMon).variant === null)
    const saved = JSON.parse(JSON.stringify([rareMon, elderMon, normalMon, { ...normalMon, id: 'x', variant: 'gold' }]))
    const back = migrateMonsters(saved)
    check('セーブを読み直しても色違いは残る（知らない値は普通の個体に戻す。2回読んでも同じ）',
      back.map((m) => m.variant).join(',') === 'rare,elder,,' && JSON.stringify(migrateMonsters(back)) === JSON.stringify(back) &&
      JSON.stringify(back[0]) === JSON.stringify(rareMon) && JSON.stringify(back[1].stats) === JSON.stringify(elderMon.stats))
  }

  // --- 色 ---
  {
    const zones = Object.keys(ELEMENT_COLORS)
    const pal = (zone, variant) => buildSpritePalette(ELEMENT_COLORS[zone], { accent: '#808080', variant })
    check('どの属性でも、色違いは体色・影・輪郭・副色が普通の個体と違う',
      zones.every((z) => ['rare', 'elder'].every((v) => ['o', 'm', 'd', 'M', 'D'].every((k) => pal(z, v)[k] !== pal(z, null)[k]))))
    check('レア個体は属性に関係なく同じ金色。白・黒・赤は変えない',
      new Set(zones.map((z) => JSON.stringify(pal(z, 'rare')))).size === 1 && ['w', 'k', 'r'].every((k) => pal('fire', 'rare')[k] === pal('fire', null)[k]))
    check('上位種は属性ごとに色が違う（属性が色で分かるまま）', new Set(zones.map((z) => pal(z, 'elder').m)).size === zones.length)
    check('色違いにはまわりの光の色がある（普通の個体には無い）', Boolean(getVariantGlow('rare')) && Boolean(getVariantGlow('elder')) && getVariantGlow(null) === null && getVariantGlow('nothing') === null)
    check('きらめきはレア個体だけ。144種ぜんぶ、絵の中に3つ収まる',
      ALL_SPECIES.every((sp) => {
        const rows = ENEMY_SPRITES[sp.id]; const n = rows.length
        const s = buildSparkles(rows, 'rare')
        return s.length === 3 && s.every((p) => p.cells.every(([dx, dy]) => p.x + dx >= 0 && p.x + dx < n && p.y + dy >= 0 && p.y + dy < n)) &&
          buildSparkles(rows, 'elder').length === 0 && buildSparkles(rows, null).length === 0
      }))
  }
}

// ============================================================
console.log('\n====== 付け替えの全画面一覧に出す装備 ======')
{
  const { listEquippableItems } = await import('../src/systems/equipmentState.js')
  const { JOBS: ALL_JOBS } = await import('../src/data/jobs.js')
  const { WEAPON_TYPES: ALL_TYPES } = await import('../src/data/weaponTypes.js')
  const bag = [
    ...Object.keys(ALL_TYPES).map((wt) => ({ id: `w-${wt}`, slot: 'weapon', weaponType: wt })),
    { id: 'a1', slot: 'armor' }, { id: 'c1', slot: 'accessory' }, { id: 'c2', slot: 'accessory' },
  ]
  const ids = (args) => listEquippableItems({ items: bag, ...args }).map((it) => it.id)
  check('剣士の武器の一覧に杖は出ない', !ids({ jobId: 'swordsman', slotKey: 'weapon' }).includes('w-staff') && Boolean(ALL_TYPES.staff))
  check('どの職業でも、武器の一覧はその職業が装備できる武器種と一致する',
    Object.keys(ALL_JOBS).every((jobId) => JSON.stringify(ids({ jobId, slotKey: 'weapon' }).sort()) === JSON.stringify(ALL_JOBS[jobId].equipableWeaponTypes.map((wt) => `w-${wt}`).sort())))
  check('防具・アクセは部位が合う物だけ（職業では減らない）',
    ids({ jobId: 'mage', slotKey: 'armor' }).join() === 'a1' && ids({ jobId: 'mage', slotKey: 'accessory2' }).join() === 'c1,c2')
  check('今付けている物が先頭に出る', ids({ jobId: 'mage', slotKey: 'accessory2', equippedId: 'c2' }).join() === 'c2,c1')
  check('持っていなければ空', listEquippableItems({ jobId: 'mage', slotKey: 'weapon', items: [] }).length === 0)
}

// ============================================================
console.log('\n====== 職業ごとの装備の記憶 ======')
{
  const {
    switchJobSlots, resolveSlots, migrateEquipByJob, migrateEquipSets, setsOf, saveEquipSet, deleteEquipSet,
    isSetWorn, findItemUsage, EQUIP_SET_MAX, applyJobChangeToSlots: firstOrOld,
  } = await import('../src/systems/equipmentState.js')
  const { validateSaveData } = await import('../server/api.js')
  const { profileFromSave } = await import('../src/systems/profileData.js')
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const bag = [
    ...createStarterEquipment(),
    { id: 'armor_b', slot: 'armor', weaponType: null },
    { id: 'acc_a', slot: 'accessory', weaponType: null },
    { id: 'acc_b', slot: 'accessory', weaponType: null },
    { id: 'acc_c', slot: 'accessory', weaponType: null },
  ]
  const sword = { weapon: 'starter_sword', armor: 'starter_armor', accessory1: 'acc_a', accessory2: 'acc_b' }

  // --- 古いセーブ（記憶なし）：今までと同じ動きから始まる ---
  check('古いセーブ：記憶もセットも空から始まる', same(migrateEquipByJob(undefined), {}) && same(migrateEquipSets(undefined), {}))
  const toMage = switchJobSlots({ slots: sword, byJob: {}, prevJobId: 'swordsman', jobId: 'mage', items: bag })
  const oldWay = firstOrOld({ slots: sword, jobId: 'mage', items: bag, hasEquippedBefore: true })
  check('初めてなる職業：今までの転職と同じ結果（防具・アクセはそのまま、使えない武器だけ空）',
    same(toMage.slots, oldWay.slots) && toMage.slots.weapon === null && toMage.slots.armor === 'starter_armor')
  const toCleric = switchJobSlots({ slots: sword, byJob: {}, prevJobId: 'swordsman', jobId: 'cleric', items: bag })
  check('初めてなる職業：使える武器はそのまま引き継ぐ（剣士→聖職者の剣）', same(toCleric.slots, sword))
  check('前の職業の装備をしまう', same(toMage.byJob, { swordsman: sword }))
  check('元のデータは書き換えない', same(sword, { weapon: 'starter_sword', armor: 'starter_armor', accessory1: 'acc_a', accessory2: 'acc_b' }))

  // --- 行って戻る：それぞれの職業の装備に戻る ---
  const mageGear = { ...toMage.slots, weapon: 'starter_staff', armor: 'armor_b', accessory2: null } // 魔導士で杖と別の防具にして、アクセ2を外した
  const back = switchJobSlots({ slots: mageGear, byJob: toMage.byJob, prevJobId: 'mage', jobId: 'swordsman', items: bag })
  check('剣士に戻すと、剣士の時の装備に戻る（武器も防具もアクセも）', same(back.slots, sword))
  check('今の職業の分は記憶から外し、魔導士の分をしまう', same(back.byJob, { mage: mageGear }))
  const again = switchJobSlots({ slots: back.slots, byJob: back.byJob, prevJobId: 'swordsman', jobId: 'mage', items: bag })
  check('もう一度魔導士にすると、魔導士の時の装備に戻る', same(again.slots, mageGear))
  check('外しておいた枠は、戻っても空のまま（剣士のアクセを引き継がない）', again.slots.accessory2 === null)
  const third = switchJobSlots({ slots: again.slots, byJob: again.byJob, prevJobId: 'mage', jobId: 'hunter', items: bag })
  check('3つ目の職業に変えても、前の2つの記憶は残る',
    same(third.byJob, { swordsman: sword, mage: mageGear }) && third.slots.weapon === null && third.slots.armor === 'armor_b')
  const noop = switchJobSlots({ slots: sword, byJob: back.byJob, prevJobId: 'swordsman', jobId: 'swordsman', items: bag })
  check('同じ職業を選び直しても何も変わらない', noop.slots === sword && noop.byJob === back.byJob)

  // --- 覚えていた物が無くなっていた時（合成の親にした等） ---
  const lost = bag.filter((it) => it.id !== 'armor_b' && it.id !== 'starter_staff')
  const afterLoss = switchJobSlots({ slots: sword, byJob: { mage: mageGear }, prevJobId: 'swordsman', jobId: 'mage', items: lost })
  check('無くなった防具の枠は、今着ている防具を引き継ぐ', afterLoss.slots.armor === 'starter_armor')
  check('無くなった武器の枠は、今の武器が使えなければ空', afterLoss.slots.weapon === null)
  check('残っている物と、空で覚えた枠はそのまま', afterLoss.slots.accessory1 === 'acc_a' && afterLoss.slots.accessory2 === null)
  const dup = resolveSlots({ wanted: { weapon: null, armor: null, accessory1: 'gone', accessory2: 'acc_a' }, fallback: sword, jobId: 'swordsman', items: bag })
  check('同じアクセが2つの枠に入らない（引き継ぐ物が、覚えている枠ともうかぶる時は空）', dup.slots.accessory1 === null && dup.slots.accessory2 === 'acc_a')
  check('無くなっていた枠を知らせる', same(dup.missing, ['accessory1']))
  const badWeapon = resolveSlots({ wanted: { ...sword, weapon: 'starter_bow' }, fallback: { ...sword, weapon: 'starter_greatsword' }, jobId: 'swordsman', items: bag })
  check('その職業で使えない武器を覚えていても付けない（今の武器を引き継ぐ）', badWeapon.slots.weapon === 'starter_greatsword')

  // --- セーブの形 ---
  check('壊れた記憶：知らない職業・変な値は捨てて、スロットの形に揃える',
    same(migrateEquipByJob({ mage: { weapon: 'x', armor: 5, extra: 'y' }, ninja: sword, hunter: 'oops' }),
      { mage: { weapon: 'x', armor: null, accessory1: null, accessory2: null } }))
  const save = { jobId: 'mage', equipSlots: mageGear, equipByJob: { swordsman: sword }, equipSets: { mage: [{ slots: mageGear }, null, null, null, null] }, items: bag }
  check('アカウントに置けるセーブの形（新しいキー名が通る）', validateSaveData(save))
  check('プロフィールに出るのは、今の職業が着ている装備（今までと同じ equipSlots）',
    profileFromSave(save).jobId === 'mage' && profileFromSave(save).equipment.weapon?.weaponType === 'staff')

  console.log('\n====== 装備のセット（職業ごとに5つ） ======')
  check('セットは職業ごとに5つ', EQUIP_SET_MAX === 5 && setsOf({}, 'mage').length === 5 && setsOf({}, 'mage').every((x) => x === null))
  let sets = {}
  sets = saveEquipSet({ sets, jobId: 'swordsman', index: 0, slots: sword })
  sets = saveEquipSet({ sets, jobId: 'swordsman', index: 4, slots: { ...sword, accessory2: null } })
  sets = saveEquipSet({ sets, jobId: 'mage', index: 2, slots: mageGear })
  check('登録できる（1つ目と5つ目）', same(setsOf(sets, 'swordsman')[0], { slots: sword }) && setsOf(sets, 'swordsman')[4].slots.accessory2 === null)
  check('登録していない番号は空き', setsOf(sets, 'swordsman').slice(1, 4).every((x) => x === null))
  check('職業ごとに別（剣士のセットは魔導士には出ない）', setsOf(sets, 'mage')[0] === null && same(setsOf(sets, 'mage')[2], { slots: mageGear }) && setsOf(sets, 'hunter').every((x) => x === null))
  check('6つ目は登録できない・変な番号も無視', saveEquipSet({ sets, jobId: 'swordsman', index: 5, slots: sword }) === sets
    && saveEquipSet({ sets, jobId: 'swordsman', index: -1, slots: sword }) === sets && saveEquipSet({ sets, jobId: 'ninja', index: 0, slots: sword }) === sets)
  const over = saveEquipSet({ sets, jobId: 'swordsman', index: 0, slots: { ...sword, weapon: 'starter_greatsword' } })
  check('同じ番号に登録すると上書き（ほかの番号はそのまま）', setsOf(over, 'swordsman')[0].slots.weapon === 'starter_greatsword' && same(setsOf(over, 'swordsman')[4], setsOf(sets, 'swordsman')[4]))
  check('登録したあとで装備を変えても、セットは変わらない（写しを持つ）', (() => {
    const live = { ...sword }
    const s2 = saveEquipSet({ sets: {}, jobId: 'swordsman', index: 1, slots: live })
    live.weapon = null
    return setsOf(s2, 'swordsman')[1].slots.weapon === 'starter_sword'
  })())
  const removed = deleteEquipSet({ sets, jobId: 'swordsman', index: 0 })
  check('消せる（ほかのセットとほかの職業は残る）', setsOf(removed, 'swordsman')[0] === null && setsOf(removed, 'swordsman')[4] !== null && setsOf(removed, 'mage')[2] !== null)
  check('空きを消しても何も起きない', deleteEquipSet({ sets, jobId: 'swordsman', index: 1 }) === sets && deleteEquipSet({ sets, jobId: 'hunter', index: 0 }) === sets)
  check('最後の1つを消すと、その職業の欄ごと無くなる', same(deleteEquipSet({ sets: removed, jobId: 'swordsman', index: 4 }), { mage: sets.mage }))

  // 着替える
  const worn = { weapon: 'starter_greatsword', armor: 'armor_b', accessory1: 'acc_c', accessory2: null }
  const change = resolveSlots({ wanted: setsOf(sets, 'swordsman')[0].slots, fallback: worn, jobId: 'swordsman', items: bag })
  check('着替えると、登録した装備そのままになる', same(change.slots, sword) && change.missing.length === 0)
  const change5 = resolveSlots({ wanted: setsOf(sets, 'swordsman')[4].slots, fallback: worn, jobId: 'swordsman', items: bag })
  check('空で登録した枠は、着替えると空になる', change5.slots.accessory2 === null && change5.slots.accessory1 === 'acc_a')
  const fewer = bag.filter((it) => it.id !== 'acc_a')
  const partial = resolveSlots({ wanted: sword, fallback: worn, jobId: 'swordsman', items: fewer })
  check('登録した物が無くなっていたら、その枠だけ今の装備のまま（ほかは着替える）',
    partial.slots.accessory1 === 'acc_c' && partial.slots.weapon === 'starter_sword' && partial.slots.accessory2 === 'acc_b' && same(partial.missing, ['accessory1']))
  check('今の装備と同じセットが分かる', isSetWorn({ set: { slots: sword }, slots: sword, items: bag }) && !isSetWorn({ set: { slots: sword }, slots: worn, items: bag }))
  check('空の枠どうしも同じと数える／空きのセットは同じにならない',
    isSetWorn({ set: { slots: { ...sword, accessory2: null } }, slots: { ...sword, accessory2: null }, items: bag }) && !isSetWorn({ set: null, slots: sword, items: bag }))
  check('無くなった物を指しているセットは、同じとは数えない', !isSetWorn({ set: { slots: sword }, slots: sword, items: fewer }))

  // セーブの形
  const loaded = migrateEquipSets({ swordsman: [{ slots: sword }, 'bad', { name: 'x' }], mage: 'oops', ninja: [{ slots: sword }], hunter: [null, null] })
  check('壊れたセット：5つの並びに揃え、変な値は空きにする',
    Object.keys(loaded).join() === 'swordsman' && loaded.swordsman.length === 5 && same(loaded.swordsman[0], { slots: sword }) && loaded.swordsman.slice(1).every((x) => x === null))
  check('セットは読み直しても同じ（2回かけても変わらない）', same(migrateEquipSets(migrateEquipSets(sets)), migrateEquipSets(sets)) && same(migrateEquipSets(sets), sets))
  const many = migrateEquipSets({ swordsman: Array.from({ length: 9 }, () => ({ slots: sword })) })
  check('6つ以上あっても5つまで', many.swordsman.length === 5)

  // 使っている所
  const usage = findItemUsage({ itemId: 'starter_armor', byJob: { swordsman: sword, mage: mageGear }, sets, currentJobId: 'mage' })
  check('その装備を使っている所が分かる（ほかの職業の装備・セット）',
    same(usage, [{ type: 'job', jobId: 'swordsman' }, { type: 'set', jobId: 'swordsman', index: 0 }, { type: 'set', jobId: 'swordsman', index: 4 }]))
  check('今の職業の分は数えない', findItemUsage({ itemId: 'armor_b', byJob: { mage: mageGear }, sets: {}, currentJobId: 'mage' }).length === 0)
  check('どこでも使っていなければ空', findItemUsage({ itemId: 'acc_c', byJob: { swordsman: sword }, sets, currentJobId: 'mage' }).length === 0 && findItemUsage({ itemId: null }).length === 0)
}

console.log('\n====== ボックスの素材（重ねて持つ）と、スキルの書の合成 ======')
{
  const fire = SKILLS_ELEMENTAL.filter((sk) => sk.element === 'fire')
  const water = SKILLS_ELEMENTAL.filter((sk) => sk.element === 'water')
  const F1 = fire.find((sk) => sk.star === 1), F2 = fire.find((sk) => sk.star === 2), W3 = water.find((sk) => sk.star === 3)
  const always = () => 0, never = () => 0.9999
  const cfg = PROGRESSION_CONFIG.skillPlus

  // --- ボックスに並べる素材 ---
  const oldShards = { 1: 5, 3: 12 }, oldBooks = { [F1.id]: 2, [W3.id]: 1, [F2.id]: 4 }
  const mats = listMaterials({ shards: oldShards, books: oldBooks })
  check('昔のセーブの形（{ランク: 個数}・{スキルID: 冊数}）が、そのままボックスの素材になる',
    mats.length === 5 && mats.filter((m) => m.kind === 'shard').length === 2 && mats.filter((m) => m.kind === 'book').length === 3)
  check('個数はそのまま引き継ぐ', mats.find((m) => m.key === 'shard:3').count === 12 && mats.find((m) => m.key === `book:${F1.id}`).count === 2)
  check('並び：欠片（ランクの低い順）→ 書（★の高い順）',
    mats.map((m) => m.key).join() === ['shard:1', 'shard:3', `book:${W3.id}`, `book:${F2.id}`, `book:${F1.id}`].join())
  check('欠片：名前と1個あたりの合成経験値', mats[1].name === `${PROGRESSION_CONFIG.material.shardName} ランク3` && mats[1].exp === shardExp(3) && mats[1].unit === '個')
  check('書：名前・属性・単位', mats[4].name === `${F1.name}の書` && mats[4].element === 'fire' && mats[4].unit === '冊' && mats[4].label === F1.name)
  check('0個・知らないスキルの書は並ばない',
    listMaterials({ shards: { 1: 0, 2: 3 }, books: { no_such_skill: 2, [F1.id]: 0 } }).map((m) => m.key).join() === 'shard:2')
  check('何も持っていなければ空', listMaterials({}).length === 0 && listMaterials({ shards: {}, books: {} }).length === 0)
  check('種類を絞れる（防具の合成では書を出さない）', listMaterials({ shards: oldShards, books: oldBooks, kinds: ['shard'] }).every((m) => m.kind === 'shard'))
  check('セーブの読み込みは今までと同じ形のまま（壊れた値だけ捨てる）',
    JSON.stringify(migrateShards({ 1: 5, 3: 12.9, 4: 0, 5: 'x', 6: -2 })) === JSON.stringify({ 1: 5, 3: 12 }) && JSON.stringify(migrateShards(null)) === '{}'
    && JSON.stringify(migrateShards(oldBooks)) === JSON.stringify(oldBooks))
  check('使う個数は 0〜持っている数に収まる', clampUse(5, 9) === 5 && clampUse(5, -1) === 0 && clampUse(5, 2.7) === 2 && clampUse(5, NaN) === 0 && clampUse(undefined, 3) === 0)
  const plain = { id: 'n', slot: 'armor', rarity: 'common', def: 5, plus: 0, plusExp: 0 }
  const need = shardsForNextPlus({ item: plain, tier: 1, have: 99 })
  check('次の+1に届く欠片の個数が分かる', need === Math.ceil(expToNextPlus(0) / shardExp(1)) && addPlusExp(plain, shardExp(1) * need).plus === 1 && addPlusExp(plain, shardExp(1) * (need - 1)).plus === 0)
  check('ほかに選んだ素材の分は差し引く／足りなければ null',
    shardsForNextPlus({ item: plain, tier: 1, have: 99, otherExp: expToNextPlus(0) - 1 }) === 1
    && shardsForNextPlus({ item: plain, tier: 1, have: 99, otherExp: expToNextPlus(0) }) === Math.ceil(expToNextPlus(1) / shardExp(1))
    && shardsForNextPlus({ item: plain, tier: 1, have: need - 1 }) === null)

  // --- スキルの書を合成の素材にする ---
  const mkW = (rarity, skills, id = 'w') => ({ id, slot: 'weapon', weaponType: 'bow', rarity, name: '弓', atk: 10, plus: 0, plusExp: 0, skills, enchants: [] })
  const free = mkW('epic', [{ skillId: F1.id, plus: 0 }]) // エピック＝3枠
  const pool = buildSkillPool(free, [], { [F2.id]: 3 })
  check('書は候補リストに1種類1つで入る（冊数つき）', pool.length === 2 && pool[1].key === `book:${F2.id}` && pool[1].fromBook && pool[1].count === 3 && !pool[1].fromBase && pool[1].blocked === null)
  check('0冊・知らない書は候補に入らない／武器でなければ入らない',
    buildSkillPool(free, [], { [F2.id]: 0, no_such: 2 }).length === 1 && buildSkillPool({ ...plain, skills: [] }, [], { [F2.id]: 1 }).length === 0)

  const learn = fuse({ base: free, booksUsed: { [F2.id]: 1 }, keepSkillKeys: ['w:s0', `book:${F2.id}`], rng: always })
  check('書だけの合成：空き枠に覚える（+値は0から。合成経験値は入らない）',
    !learn.error && learn.item.skills.length === 2 && learn.item.skills[1].skillId === F2.id && learn.item.skills[1].plus === 0
    && learn.gainedExp === 0 && learn.item.plus === 0 && learn.skillRolls === 0 && learn.learned.join() === F2.id && learn.removedIds.length === 0)
  check('元の武器を書き換えない', free.skills.length === 1)
  const learn3 = fuse({ base: free, booksUsed: { [F2.id]: 3 }, keepSkillKeys: ['w:s0', `book:${F2.id}`], rng: always })
  check('同じ書を3冊：1冊で覚えて、残り2冊で+値の抽選を2回', learn3.skillRolls === 2 && learn3.item.skills[1].plus === 2 && learn3.skillUps[0].to === 2)
  const grow = fuse({ base: mkW('common', [{ skillId: F1.id, plus: 2 }]), booksUsed: { [F1.id]: 2 }, rng: always })
  check('もう持っているスキルの書：冊数ぶん+値の抽選（+2→+4）', !grow.error && grow.skillRolls === 2 && grow.item.skills[0].plus === 4 && grow.learned.length === 0)
  const growMiss = fuse({ base: mkW('common', [{ skillId: F1.id, plus: 2 }]), booksUsed: { [F1.id]: 2 }, rng: never })
  check('外れても合成は成功（書は使った扱い）', !growMiss.error && growMiss.skillRolls === 2 && growMiss.item.skills[0].plus === 2 && growMiss.skillUps.length === 0)
  check('抽選の確率は合成のおまけと同じ式',
    countSkillDuplicates(buildSkillPool(free, [], { [F1.id]: 4 }), [buildSkillPool(free, [], { [F1.id]: 4 })[0]])['w:s0'] === 4 && skillPlusChance(2) === cfg.baseChance * Math.pow(cfg.decay, 2))

  const full = mkW('common', [{ skillId: F1.id, plus: 1 }]) // コモン＝1枠
  check('枠がいっぱいで書のスキルを残していない → 止める（書を無駄にしない）',
    Boolean(fuse({ base: full, booksUsed: { [F2.id]: 1 } }).error) && Boolean(validateBookUse(full, { [F2.id]: 1 }, buildSkillPool(full, []))))
  const swap = fuse({ base: full, booksUsed: { [F2.id]: 1 }, keepSkillKeys: [`book:${F2.id}`] })
  check('枠がいっぱいでも、元のスキルを外して書のスキルを残せば入れ替わる', !swap.error && swap.item.skills.length === 1 && swap.item.skills[0].skillId === F2.id && swap.item.skills[0].plus === 0)
  check('枠より多くは残せない', Boolean(fuse({ base: full, booksUsed: { [F2.id]: 1 }, keepSkillKeys: ['w:s0', `book:${F2.id}`] }).error))
  check('上限まで育ったスキルの書は使えない',
    Boolean(fuse({ base: mkW('common', [{ skillId: F1.id, plus: cfg.max }]), booksUsed: { [F1.id]: 1 } }).error))
  check('武器以外には書を使えない', Boolean(fuse({ base: plain, shardsUsed: { 1: 1 }, booksUsed: { [F1.id]: 1 } }).error))
  check('スキル枠のない武器（ユニーク）には書を使えない', Boolean(fuse({ base: mkW('unique', []), booksUsed: { [F1.id]: 1 }, keepSkillKeys: [`book:${F1.id}`] }).error))
  check('何も選ばなければ今までどおり止める', fuse({ base: free }).error === '素材を選んでいない' && fuse({ base: free, booksUsed: { [F1.id]: 0 } }).error === '素材を選んでいない')
  check('書を使わない合成は今までと同じ結果（書の引数なしでも動く）',
    !fuse({ base: free, shardsUsed: { 1: 3 } }).error && fuse({ base: free, shardsUsed: { 1: 3 } }).gainedExp === shardExp(1) * 3 && validateBookUse(free, {}, []) === null)

  // 欠片・親・書をまとめて使う
  const parent = mkW('rare', [{ skillId: F2.id, plus: 1 }], 'p')
  const mix = fuse({ base: free, parents: [parent], shardsUsed: { 2: 4 }, booksUsed: { [F2.id]: 1, [W3.id]: 1 }, keepSkillKeys: ['w:s0', 'p:s0', `book:${W3.id}`], rng: always })
  check('欠片・親・書をまとめて合成できる',
    !mix.error && mix.gainedExp === shardExp(2) * 4 + equipMaterialExp(parent) && mix.removedIds.join() === 'p'
    && mix.item.skills.map((x) => x.skillId).join() === [F1.id, F2.id, W3.id].join()
    && mix.item.skills[1].plus === 2 && mix.skillRolls === 1 && mix.learned.join() === W3.id)
}

// ============================================================
console.log('\n============================================')
console.log(`結果: ✅ ${passCount} / ❌ ${failCount}`)
if (failCount > 0) process.exit(1)
console.log('装備管理・抽出・移植スモークテスト全通過！')
