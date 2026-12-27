// 種族スキル・状態異常耐性・種族ごとの攻撃演出・ボスの待機アニメのスモークテスト：node test/species-traits-smoke.js
// （2026-12 追加。敵の強さ・抽選・エリートは test/equipment-smoke.js、絵の検査は test/enemy-art-smoke.js）
import { ALL_SPECIES, SPECIES_BY_ID } from '../src/data/enemySpecies.js'
import {
  SPECIES_TRAITS, SPECIES_FX_NAMES, getSpeciesFx, getSpeciesSkills, getSpeciesAilmentResists,
} from '../src/data/speciesTraits.js'
import { ALL_SKILLS_BY_ID } from '../src/data/skills_elemental.js'
import { EFFECTS, getEffectFrames, resolveEffectKind, FX_GRID } from '../src/data/attackEffects.js'
import { DUNGEON_CONFIG } from '../src/data/dungeonConfig.js'
import { BATTLE_CONFIG } from '../src/data/battleConfig.js'
import { STATUS_EFFECT_IDS } from '../src/data/statusEffects.js'
import { generateEnemy, calcEnemyMp, calcEnemyBasicPower, calcEnemyStats } from '../src/systems/enemyGenerator.js'
import { createBattle, submitPlayerAction, beginRound, stepBattle } from '../src/systems/battleEngine.js'
import { buildAllyForBattle, migrateMonsters } from '../src/systems/monsterState.js'
import { ENEMY_SPRITES, SPRITE_KEYS, getIdleFrame, spriteHash } from '../src/data/enemySprites.js'
import { BOSS_IDLE_FRAMES } from '../src/data/species/bossIdle.js'
import { BOSS_SPRITES } from '../src/data/species/bosses.js'
import { checkIdleFrames, idleProgress } from '../tools/enemy-art/lib/collect.js'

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

const CFG = DUNGEON_CONFIG.enemySkills
const sword = (element = null, skillIds = []) => ({
  id: 'w', slot: 'weapon', weaponType: 'sword', element, atk: 10, skills: skillIds.map((skillId) => ({ skillId, plus: 0 })), enchants: [],
})
// 階ごとの「1番目の候補」「2番目の候補」「エリート」を出す乱数
const FIRST = () => 0.3
const SECOND = () => 0.9
const ELITE = () => 0
const allEnemies = () => {
  const list = []
  for (let floor = 1; floor <= 90; floor++) for (const rng of [FIRST, SECOND, ELITE]) list.push(generateEnemy({ floor, rng }))
  return list
}
const enemySkillLogs = (battle) => battle.log.filter((l) => l.kind === 'action' && l.text.startsWith(battle.enemy.name) && l.text.includes('「'))

// ============================================================
console.log('====== 1. 種族の表（攻撃の動き・スキル） ======')
{
  const ids = ALL_SPECIES.map((sp) => sp.id)
  check('全144種に表の行があり、種族にない行はない',
    ids.length === 144 && ids.every((id) => SPECIES_TRAITS[id]) && Object.keys(SPECIES_TRAITS).every((id) => SPECIES_BY_ID[id]),
    `(表に無い：${ids.filter((id) => !SPECIES_TRAITS[id]).join(',')}／種族に無い：${Object.keys(SPECIES_TRAITS).filter((id) => !SPECIES_BY_ID[id]).join(',')})`)
  check('攻撃の動きは、どれも演出の絵がある',
    ids.every((id) => EFFECTS[getSpeciesFx(id)]), `(${ids.filter((id) => !EFFECTS[getSpeciesFx(id)]).join(',')})`)
  check('攻撃の動きは20種類以上で、全部に名前がある',
    new Set(ids.map(getSpeciesFx)).size >= 20 && ids.every((id) => SPECIES_FX_NAMES[getSpeciesFx(id)]))
  check('スキルは1〜2個で、同じスキルを2つ持たない',
    ALL_SPECIES.every((sp) => { const s = getSpeciesSkills(sp.id); return s.length >= 1 && s.length <= 2 && new Set(s).size === s.length }))
  check('スキルは全部、本体の属性のスキル（モンスターの攻撃は本体の属性のみ）',
    ALL_SPECIES.every((sp) => getSpeciesSkills(sp.id).every((id) => ALL_SKILLS_BY_ID[id]?.element === sp.element)),
    `(${ALL_SPECIES.filter((sp) => !getSpeciesSkills(sp.id).every((id) => ALL_SKILLS_BY_ID[id]?.element === sp.element)).map((sp) => sp.id).join(',')})`)
  check('★4のスキルは使っていない。雑魚は★2まで',
    ALL_SPECIES.every((sp) => getSpeciesSkills(sp.id).every((id) => ALL_SKILLS_BY_ID[id].star <= (sp.tier === 'grunt' ? 2 : 3))))
  check('1周目の雑魚はスキル1個、どの種族も攻撃スキルを1つは持つ',
    ALL_SPECIES.filter((sp) => sp.cycle === 1 && sp.tier === 'grunt').every((sp) => getSpeciesSkills(sp.id).length === 1) &&
    ALL_SPECIES.every((sp) => getSpeciesSkills(sp.id).some((id) => ALL_SKILLS_BY_ID[id].attack)))
  check('表に無い種族・種族がいない敵は、動きなし・スキルなし',
    getSpeciesFx(null) === null && getSpeciesFx('beast') === null && getSpeciesSkills('zzz').length === 0)
}

// ============================================================
console.log('\n====== 2. 敵データ（スキル・MP・通常攻撃の倍率） ======')
{
  const all = allEnemies()
  check('1〜90階の敵は、種族の表どおりのスキルと動きを持つ',
    all.every((e) => JSON.stringify(e.skills) === JSON.stringify(getSpeciesSkills(e.speciesId)) && e.attackFx === getSpeciesFx(e.speciesId)))
  check('MP＝一番重いスキルの消費MP×その格の回数。ほかのステータスは今までどおり',
    all.every((e) => e.stats.mp === Math.max(...e.skills.map((id) => ALL_SKILLS_BY_ID[id].mp)) * CFG.casts[e.tier] && e.stats.mp === calcEnemyMp(e)) &&
    all.every((e) => { const base = calcEnemyStats({ floor: e.floor, tier: e.tier, statType: e.statType }); return ['hp', 'atk', 'def', 'spd', 'crit'].every((k) => e.stats[k] === base[k]) }))
  check('スキルを使う確率は格ごとの設定どおり', all.every((e) => e.skillUseRate === CFG.useRate[e.tier]))
  check('通常攻撃の倍率は 下限〜1 の間で、計算の関数と同じ',
    all.every((e) => e.basicPower >= CFG.balance.min && e.basicPower <= 1 && e.basicPower === calcEnemyBasicPower(e)))
  // 釣り合い：(T−c)×倍率＋c×スキルの重さ が、スキルなしの時の T と同じ（下限に当たった敵は除く）
  const weight = (id) => {
    const s = ALL_SKILLS_BY_ID[id]
    if (!s.attack) return 1
    return s.attack.power * (s.attack.hits || 1) + (s.attack.powerBonuses || []).reduce((a, pb) => a + pb.amount / 2, 0) + (s.effects.some((ef) => ef.type === 'ailment') ? CFG.balance.ailment : 0)
  }
  const budget = (e) => {
    const T = CFG.balance.turns[e.tier]; const c = CFG.casts[e.tier]
    const avg = e.skills.map(weight).reduce((a, b) => a + b, 0) / e.skills.length
    return ((T - c) * e.basicPower + c * avg) / T
  }
  const free = all.filter((e) => e.basicPower > CFG.balance.min && e.basicPower < 1)
  check('通常攻撃を弱めたぶんとスキルで増えるぶんが釣り合っている（1戦の見込みダメージが±2%以内）',
    free.length > 100 && free.every((e) => Math.abs(budget(e) - 1) < 0.02), `(最大のずれ ${Math.max(...free.map((e) => Math.abs(budget(e) - 1))).toFixed(3)})`)
  check('スキルが重い敵ほど通常攻撃は弱い（3周目のボス＜1周目の雑魚）',
    generateEnemy({ floor: 65 }).basicPower < generateEnemy({ floor: 1, rng: FIRST }).basicPower)
  check('敵のスキルには属性一致ボーナスを付けない印が入っている', all.every((e) => e.noMatchBonus === true))
  const beyond = [generateEnemy({ floor: 91, rng: FIRST }), generateEnemy({ floor: 95 })]
  check('91階以降の汎用の敵は今までどおり（スキルなし・MP0・通常攻撃1倍・耐性なし・属性の演出）',
    beyond.every((e) => e.skills.length === 0 && e.stats.mp === 0 && e.basicPower === 1 && e.attackFx === null && Object.keys(e.ailmentResists).length === 0))
  check('スキルなし・回数0なら通常攻撃は1倍',
    calcEnemyBasicPower({ tier: 'grunt', skills: [] }) === 1 && calcEnemyBasicPower({ tier: 'zzz', skills: ['fire_1_1'] }) === 1 && calcEnemyMp({ tier: 'boss', skills: [] }) === 0)
}

// ============================================================
console.log('\n====== 3. 戦闘：敵がスキルを使う ======')
{
  // たくさん戦わせて数える（プレイヤーは通常攻撃だけ。HPを多くして長引かせる）
  const stats = { hp: 99999, mp: 0, atk: 1, def: 10, spd: 1, crit: 0 }
  let fights = 0; let used = 0; let overCast = 0; let wrongElement = 0; let skillFx = 0; let basicFx = 0
  for (const floor of [1, 4, 5, 8, 33, 35, 64, 65, 88, 90]) {
    for (let seed = 1; seed <= 12; seed++) {
      const enemyDef = generateEnemy({ floor, rng: seed % 2 ? FIRST : SECOND })
      const b = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef, playerStats: { ...stats }, seed: floor * 100 + seed })
      for (let t = 0; t < 12 && !b.result; t++) submitPlayerAction(b, { type: 'normalAttack' })
      fights++
      const casts = enemySkillLogs(b).length
      if (casts > 0) used++
      if (casts > Math.floor(enemyDef.stats.mp / Math.min(...enemyDef.skills.map((id) => ALL_SKILLS_BY_ID[id].mp)))) overCast++
      for (const ev of b.uiEvents.filter((e) => e.type === 'damage' && e.source === 'enemy')) {
        if (ev.element !== enemyDef.element) wrongElement++
        if (ev.skillElement) skillFx++; else basicFx++
      }
    }
  }
  check('スキルを持つ敵は、戦闘中に実際にスキルを使う', used > fights * 0.6, `(${fights}戦のうち${used}戦で使用)`)
  check('スキルを使えるのはMPが足りる間だけ（MPが尽きたら通常攻撃）', overCast === 0, `(超えた戦闘 ${overCast})`)
  check('敵の攻撃は、通常攻撃もスキルも本体の属性', wrongElement === 0 && skillFx > 0 && basicFx > 0, `(違う属性 ${wrongElement})`)

  // 使う確率0なら使わない／値を持たない敵（テスト用の固定敵）は既定値で使う
  const never = { ...generateEnemy({ floor: 5 }), skillUseRate: 0 }
  const nb = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: never, playerStats: { ...stats }, seed: 3 })
  for (let t = 0; t < 12; t++) submitPlayerAction(nb, { type: 'normalAttack' })
  check('使う確率が0の敵はスキルを使わない', enemySkillLogs(nb).length === 0)
  const fixed = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyId: 'flameLizard', playerStats: { ...stats }, seed: 3 })
  for (let t = 0; t < 6; t++) submitPlayerAction(fixed, { type: 'normalAttack' })
  check('確率の値を持たない敵（テスト用の固定敵）は、既定の確率で今までどおり使う',
    BATTLE_CONFIG.enemySkillUseRate === 0.7 && enemySkillLogs(fixed).length > 0)

  // 通常攻撃の倍率：同じ乱数で、倍率0.5の敵は1倍の敵の約半分のダメージ
  const basicDmg = (basicPower) => {
    const def = { ...generateEnemy({ floor: 40, rng: FIRST }), skills: [], basicPower }
    for (let seed = 1; seed < 30; seed++) {
      const b = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: def, playerStats: { ...stats }, seed })
      submitPlayerAction(b, { type: 'normalAttack' })
      const ev = b.uiEvents.find((e) => e.type === 'damage' && e.source === 'enemy' && !e.crit)
      if (ev) return ev.amount
    }
    return null
  }
  const full = basicDmg(1); const half = basicDmg(0.5); const none = basicDmg(undefined)
  check('通常攻撃の倍率が効く（0.5倍なら約半分。値が無い敵は1倍）', Math.abs(half / full - 0.5) < 0.03 && none === full, `(${full}→${half}／値なし${none})`)

  // 属性一致ボーナス：印のある敵は付かない。印の無い敵（今までの固定敵）は付く
  const skillDmg = (noMatchBonus) => {
    const def = { ...generateEnemy({ floor: 40, rng: FIRST }), skillUseRate: 1, noMatchBonus }
    for (let seed = 1; seed < 30; seed++) {
      const b = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: def, playerStats: { ...stats }, seed })
      submitPlayerAction(b, { type: 'normalAttack' })
      const ev = b.uiEvents.find((e) => e.type === 'damage' && e.source === 'enemy' && e.skillElement && !e.crit)
      if (ev) return ev.amount
    }
    return null
  }
  const withBonus = skillDmg(false); const without = skillDmg(true)
  check('敵のスキルに属性一致ボーナス（+20%）が付かない', Math.abs(withBonus / without - 1 + -BATTLE_CONFIG.elementMatchPowerBonus) < 0.02, `(付く${withBonus}／付かない${without})`)

  // 守りのスキルは、意味がある時だけ使う
  const healer = { ...generateEnemy({ floor: 21, rng: FIRST }), skills: ['light_2_1'], skillUseRate: 1, stats: { ...generateEnemy({ floor: 21, rng: FIRST }).stats, mp: 99, hp: 99999 } }
  const hb = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: healer, playerStats: { ...stats }, seed: 9 })
  for (let t = 0; t < 4; t++) submitPlayerAction(hb, { type: 'normalAttack' })
  const before = enemySkillLogs(hb).length
  hb.enemy.ailments.push({ id: 'burn', stacks: 1, turns: 9 })
  submitPlayerAction(hb, { type: 'normalAttack' })
  check('「浄化の波」は状態異常の時だけ使う（元気な時は通常攻撃）', before === 0 && enemySkillLogs(hb).length === 1)
  const guard = { ...healer, skills: ['light_2_2'] }
  const gb = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: guard, playerStats: { ...stats }, seed: 9 })
  for (let t = 0; t < 3; t++) submitPlayerAction(gb, { type: 'normalAttack' })
  check('「守護光」は、効果が続いている間は重ねがけしない（3ターンで1回）', enemySkillLogs(gb).length === 1)

  // 古い形の敵データ（新しい項目が無い）でも戦える
  const old = generateEnemy({ floor: 12, rng: FIRST })
  for (const k of ['skillUseRate', 'basicPower', 'noMatchBonus', 'attackFx']) delete old[k]
  old.skills = []; old.ailmentResists = {}
  const ob = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: old, seed: 5 })
  for (let t = 0; t < 30 && !ob.result; t++) submitPlayerAction(ob, { type: 'normalAttack' })
  check('新しい項目が無い敵データでも、今までどおり戦闘が終わる', ob.result === 'win' || ob.result === 'lose')
}

// ============================================================
console.log('\n====== 4. 状態異常耐性 ======')
{
  const R = DUNGEON_CONFIG.ailmentResists
  const res = (id) => getSpeciesAilmentResists(SPECIES_BY_ID[id])
  const own = { fire: 'burn', water: 'freeze', thunder: 'shock', earth: 'confusion', dark: 'curse' }
  check('耐性の値は全部 0〜1', ALL_SPECIES.every((sp) => Object.entries(getSpeciesAilmentResists(sp)).every(([k, v]) => STATUS_EFFECT_IDS.includes(k) && v > 0 && v <= 1)))
  check('自分の属性の状態異常に強い（雑魚0.5／エリート0.75／ボスは効かない）',
    ALL_SPECIES.filter((sp) => own[sp.element]).every((sp) => getSpeciesAilmentResists(sp)[own[sp.element]] === R.ownElement[sp.tier]) &&
    res('ember').burn === 0.5 && res('flameFox').burn === 0.75 && res('flameDjinn').burn === 1)
  // 弱点の属性の状態異常（火←水＝凍結、水←雷＝感電、雷←土＝混乱、土←火＝火傷、光←闇＝呪い）には耐性が付かない
  const counter = { fire: 'freeze', water: 'shock', thunder: 'confusion', earth: 'burn', light: 'curse' }
  check('弱点の属性の状態異常には、どの種族も耐性を持たない（ボス・ゴーレム・機械・竜でも）',
    ALL_SPECIES.filter((sp) => counter[sp.element]).every((sp) => !getSpeciesAilmentResists(sp)[counter[sp.element]]),
    `(${ALL_SPECIES.filter((sp) => counter[sp.element] && getSpeciesAilmentResists(sp)[counter[sp.element]]).map((sp) => sp.id).join(',')})`)
  check('系統の耐性：ゴーレムは混乱に強い（ようがんゴーレム）。ただし雷のゴーレムは混乱が弱点なので付かない（雷神ゴーレム）',
    res('lavaGolem').confusion === 0.5 && !res('thunderGolem').confusion)
  check('系統の耐性：機械は混乱と呪いに強い（ボイラーロボ）、竜は火傷・凍結・感電に少し強い（常闇の冥竜）',
    res('boilerBot').confusion === 0.5 && res('boilerBot').curse === 0.5 && res('abyssDragon').burn === 0.3 && res('abyssDragon').shock === 0.3)
  check('ボスは凍結に強い（火のボスは凍結が弱点なので付かない）',
    res('stoneGiant').freeze === 0.5 && res('eclipseOwl').freeze === 0.5 && !res('flameDjinn').freeze && !res('crimsonDragon').freeze)
  check('光の敵は、呪い以外の全部の状態異常に少し強い',
    ['burn', 'freeze', 'shock', 'confusion'].every((a) => res('wisp')[a] === R.lightAll.grunt) && !res('wisp').curse && res('lightAngel').shock === R.lightAll.boss)
  check('種族がいない敵は耐性なし', Object.keys(getSpeciesAilmentResists(null)).length === 0)
  check('敵データに耐性が入っている', JSON.stringify(generateEnemy({ floor: 5 }).ailmentResists) === JSON.stringify(res('flameDjinn')))

  // 効かない相手：火のボスに火傷は付かず、ログに一言出る
  const boss = generateEnemy({ floor: 5 })
  let burned = 0; let told = 0
  for (let seed = 1; seed <= 15; seed++) {
    const b = createBattle({ jobId: 'swordsman', weapon: sword('fire', ['fire_4_1']), enemyDef: { ...boss, skills: [], stats: { ...boss.stats, hp: 99999 } }, seed })
    b.player.stats.mp = 999; b.player.stats.maxMp = 999
    for (let t = 0; t < 4; t++) submitPlayerAction(b, { type: 'skill', skillRef: b.player.skills[0] })
    if (b.enemy.ailments.some((a) => a.id === 'burn')) burned++
    if (b.log.some((l) => l.text.includes('火傷は効かない'))) told++
  }
  check('火のボスに火傷は付かない。「効かない」と出る', burned === 0 && told === 15, `(付いた${burned}／出た${told})`)
  // 耐性0.5の雑魚には、付くことも付かないこともある（ログは出ない）
  const grunt = generateEnemy({ floor: 1, rng: FIRST })
  let gBurn = 0; let gTold = 0
  for (let seed = 1; seed <= 40; seed++) {
    const b = createBattle({ jobId: 'swordsman', weapon: sword('fire', ['fire_4_1']), enemyDef: { ...grunt, skills: [], stats: { ...grunt.stats, hp: 99999 } }, seed })
    b.player.stats.mp = 999; b.player.stats.maxMp = 999
    submitPlayerAction(b, { type: 'skill', skillRef: b.player.skills[0] })
    if (b.enemy.ailments.some((a) => a.id === 'burn')) gBurn++
    if (b.log.some((l) => l.text.includes('効かない'))) gTold++
  }
  check('耐性0.5の雑魚には、付く時と付かない時がある', gBurn > 3 && gBurn < 37 && gTold === 0, `(40回で${gBurn}回)`)
}

// ============================================================
console.log('\n====== 5. 種族ごとの攻撃演出 ======')
{
  check('演出：敵の通常攻撃は種族の動き（かみつき など）', resolveEffectKind({ source: 'enemy', element: 'fire', speciesFx: 'bite' }) === 'bite')
  check('演出：敵のスキルは属性の演出', resolveEffectKind({ source: 'enemy', element: 'fire', skillElement: 'fire', speciesFx: 'bite' }) === 'fire')
  check('演出：仲間の通常攻撃も種族の動き', resolveEffectKind({ source: 'ally', element: 'water', speciesFx: 'tail' }) === 'tail')
  check('演出：種族の動きが無い敵・知らない動きは、本体の属性の演出（属性も無ければ爪）',
    resolveEffectKind({ source: 'enemy', element: 'fire' }) === 'fire' && resolveEffectKind({ source: 'enemy', element: 'dark', speciesFx: 'zzz' }) === 'dark' &&
    resolveEffectKind({ source: 'enemy', element: null }) === 'claw')
  check('演出：プレイヤーの攻撃は今までどおり（種族の動きは関係しない）',
    resolveEffectKind({ source: 'player', weaponType: 'sword', speciesFx: 'bite' }) === 'slash')
  check('演出は35種類以上。全部のコマが作れて、マスの範囲と色の決まりに収まる',
    Object.keys(EFFECTS).length >= 35 &&
    Object.keys(EFFECTS).every((k) => { const f = getEffectFrames(k); return f.length >= 5 && f.length <= 8 && f.filter((fr) => fr.length > 0).length >= 4 && f.every((fr) => fr.every((px) => px.x >= 0 && px.y >= 0 && px.x < FX_GRID && px.y < FX_GRID && 'wcdy'.includes(px.color))) }))
  // 仲間：種族IDを戦闘に渡す（古いセーブは絵のキー名から補う）
  const mon = { id: 'm', name: 'ミズタマ', element: 'water', floor: 6, isBoss: false, sprite: 'puddleEye', stats: { hp: 80, atk: 9, def: 7, spd: 9 }, level: 1, exp: 0 }
  const oldSave = migrateMonsters([mon])[0]
  check('仲間：古いセーブ（種族IDなし）でも、絵のキー名から種族の動きが決まる',
    buildAllyForBattle(mon).speciesId === 'puddleEye' && buildAllyForBattle(oldSave).speciesId === 'puddleEye' && getSpeciesFx(buildAllyForBattle(mon).speciesId) === 'tackle')
  const generic = buildAllyForBattle({ ...mon, sprite: 'beast' })
  check('仲間：汎用の絵の仲間は種族の動きなし（今までどおり属性の演出）', generic.speciesId === null && getSpeciesFx(generic.speciesId) === null)
  // 敵の通常攻撃のイベントはスキルの属性なし、スキルのイベントは属性つき（演出の出し分けに使う）
  const def = { ...generateEnemy({ floor: 3, rng: FIRST }), skillUseRate: 1 }
  const b = createBattle({ jobId: 'swordsman', weapon: sword(null), enemyDef: def, playerStats: { hp: 99999, mp: 0, atk: 1, def: 10, spd: 1, crit: 0 }, seed: 2 })
  for (let t = 0; t < 6; t++) { beginRound(b, { type: 'normalAttack' }); while (b.phase === 'acting') stepBattle(b) }
  const evs = b.uiEvents.filter((e) => e.type === 'damage' && e.source === 'enemy')
  check('敵のスキルは属性つき、通常攻撃は属性スキルなしのイベントになる（MPが尽きた後は通常攻撃）',
    evs.some((e) => e.skillElement === def.element) && evs.some((e) => e.skillElement === null) && evs.every((e) => e.element === def.element))
}

// ============================================================
console.log('\n====== 6. ボスの待機アニメ（2コマ目） ======')
{
  const bossIds = Object.keys(BOSS_SPRITES)
  check('ボス18体ぜんぶに2コマ目がある', bossIds.length === 18 && bossIds.every((id) => BOSS_IDLE_FRAMES[id]))
  const frames = bossIds.map((id) => [id, getIdleFrame(id)])
  check('2コマ目は1コマ目と同じ大きさ（24×24）で、使える文字だけ',
    frames.every(([, f]) => f && f.length === 24 && f.every((row) => row.length === 24 && [...row].every((ch) => ch in SPRITE_KEYS))))
  const diffCount = (id, f) => f.reduce((n, row, y) => n + [...row].filter((ch, x) => ch !== ENEMY_SPRITES[id][y][x]).length, 0)
  check('2コマ目は1コマ目と少しだけ違う（変わるマスは3〜150）',
    frames.every(([id, f]) => { const n = diffCount(id, f); return n >= 3 && n <= 150 }), `(${frames.map(([id, f]) => `${id}:${diffCount(id, f)}`).join(' ')})`)
  check('元の絵（bosses.js）は書き換えていない：2コマ目は別ファイルで、書いていない行は1コマ目と同じ',
    frames.every(([id, f]) => f.every((row, y) => (y in BOSS_IDLE_FRAMES[id].rows ? row === BOSS_IDLE_FRAMES[id].rows[y] : row === ENEMY_SPRITES[id][y]))))
  check('2コマ目が無い絵（雑魚・汎用の絵・知らないキー）は null', getIdleFrame('ember') === null && getIdleFrame('beast') === null && getIdleFrame('zzz') === null)
  // 1コマ目が描き直された時：合言葉が合わなくなり、2コマ目は出ない（上下のゆれだけに戻る）
  const rows = ENEMY_SPRITES.stoneGiant
  const changed = [...rows]; changed[0] = `o${rows[0].slice(1)}`
  check('絵が1マスでも変わると合言葉が変わる', spriteHash(rows) === BOSS_IDLE_FRAMES.stoneGiant.base && spriteHash(changed) !== spriteHash(rows))
  const keep = BOSS_IDLE_FRAMES.stoneGiant.base
  BOSS_IDLE_FRAMES.stoneGiant.base = spriteHash(changed) // 「別の絵をもとに描いた2コマ目」のふり
  const stale = getIdleFrame('stoneGiant')
  const report = checkIdleFrames()
  const progress = idleProgress()
  BOSS_IDLE_FRAMES.stoneGiant.base = keep
  check('1コマ目が描き直されていたら2コマ目は出さない。検査は止めずに知らせる',
    stale === null && report.length === 1 && report[0].key === 'stoneGiant' && report[0].level === 'note' && progress.stale.join() === 'stoneGiant' && progress.active === 17)
  check('今は18体ぜんぶ動いていて、検査の指摘なし', checkIdleFrames().length === 0 && idleProgress().active === 18 && getIdleFrame('stoneGiant') !== null)
}

console.log('\n====== 結果 ======')
console.log(`✅ ${passCount}件成功 / ❌ ${failCount}件失敗`)
if (failCount > 0) process.exit(1)
