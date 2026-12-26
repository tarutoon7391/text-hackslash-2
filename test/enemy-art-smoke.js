// 敵のドット絵まわりのスモークテスト：node test/enemy-art-smoke.js で実行（React不要）
// 1. 絵の仕様（大きさ2種・副色・色違い）
// 2. 既存20種のキーと絵が変わっていないこと（仲間の保存データが絵をキーで覚えている）
// 3. 自動検査のルールが効くこと（わざと悪い絵を渡して、止まるかを見る）
// 4. 名簿144種の数と整合
// 5. 今のデータと仕様の見本が検査を通ること
import crypto from 'node:crypto'
import {
  ENEMY_SPRITES, SPRITE_KEYS, SPRITE_SIZE, BOSS_SPRITE_SIZE, SPRITE_VARIANTS, DEFAULT_ACCENT,
  buildSpritePalette, buildSpriteRuns, getSpriteSize, getSpriteAccent, resolveSpriteKey,
} from '../src/data/enemySprites.js'
import {
  ALL_SPECIES, SPECIES_BY_ID, SPECIES_BY_ZONE, ENEMY_SPECIES_BY_BLOCK, SPRITE_SOURCES, getSpeciesForFloor, getSpawnTableForFloor,
} from '../src/data/enemySpecies.js'
import { DUNGEON_CONFIG } from '../src/data/dungeonConfig.js'
import { ELEMENT_COLORS } from '../src/data/colorPalette.js'
import { ROSTER, ROSTER_BY_ID, LEGACY_SPECIES_IDS, ZONE_ORDER, SLOT_ORDER } from '../tools/enemy-art/roster.js'
import { SAMPLE_SPRITES } from '../tools/enemy-art/samples.js'
import { checkSprite, checkSimilarity } from '../tools/enemy-art/lib/rules.js'
import { analyzeSprite } from '../tools/enemy-art/lib/analyze.js'
import { rosterProgress } from '../tools/enemy-art/lib/collect.js'
import { runCheck } from '../tools/enemy-art/check.js'

// 既存の雑魚15種＋汎用2枚の絵の指紋。テスト2で使う（既存ボス5体は2026-12-26に24×24へ描き直したので含めない）
const LEGACY_FINGERPRINT = 'feca73b056691e2a'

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
console.log('====== 1. 絵の仕様 ======')
{
  check('大きさは16（雑魚・エリート）と24（ボス）', SPRITE_SIZE === 16 && BOSS_SPRITE_SIZE === 24)
  check('使える文字は13種（透明＋属性色4＋副色3＋固定5）', Object.keys(SPRITE_KEYS).join('') === '.omdlMDLwkryg')

  const base = buildSpritePalette(ELEMENT_COLORS.fire)
  check('今までの9色は変わらない（火）',
    base.o === '#61221c' && base.m === '#ff5a4a' && base.d === '#ad3d32' && base.l === '#ffada5' &&
    base.y === '#ffdd00' && base.g === '#b8c0cc' && base.w === '#ffffff' && base.k === '#0a0a0a' && base.r === '#ff3355',
    JSON.stringify(base))
  check('副色を決めていない時の M は既定の灰色', base.M === DEFAULT_ACCENT)

  const withAccent = buildSpritePalette(ELEMENT_COLORS.fire, { accent: '#808080' })
  check('副色を渡すと M/D/L がその色の濃淡になる',
    withAccent.M === '#808080' && withAccent.D === '#575757' && withAccent.L === '#c0c0c0', JSON.stringify(withAccent))
  check('副色を渡しても属性色の系統は変わらない', withAccent.m === base.m && withAccent.o === base.o)

  for (const variant of Object.keys(SPRITE_VARIANTS)) {
    const p = buildSpritePalette(ELEMENT_COLORS.fire, { accent: '#808080', variant })
    check(`色違い（${SPRITE_VARIANTS[variant].name}）は体色が変わり、固定色は変わらない`, p.m !== base.m && p.w === base.w && p.k === base.k)
  }
  check('知らない色違いの名前は無視して通常色', buildSpritePalette(ELEMENT_COLORS.fire, { variant: 'nothing' }).m === base.m)

  const boss = SAMPLE_SPRITES.find((s) => s.rows.length === 24)
  check('24×24の絵の大きさを行数から読める', getSpriteSize(boss.rows) === 24 && getSpriteSize(ENEMY_SPRITES.ember) === 16)
  const runs = buildSpriteRuns(['..oo', 'ommo', 'o..o', '....'])
  check('横に続く同じ色を1つにまとめる（透明は含めない）',
    runs.length === 6 && runs[0].x === 2 && runs[0].width === 2 && runs[2].ch === 'm' && runs[2].width === 2, JSON.stringify(runs))
  const cells = (rows) => buildSpriteRuns(rows).reduce((n, r) => n + r.width, 0)
  check('まとめたマスの合計＝不透明マスの数（全部の絵）',
    Object.values(ENEMY_SPRITES).every((rows) => cells(rows) === analyzeSprite(rows).opaque))
  check('絵のキーが無い・知らない時は汎用の絵にフォールバック',
    resolveSpriteKey({ sprite: null }) === 'beast' && resolveSpriteKey({ sprite: 'noSuchKey', isBoss: true }) === 'guardian')
  check('副色を決めていない種族の副色は null', getSpriteAccent('ember') === null && getSpriteAccent('noSuchKey') === null)
}

// ============================================================
console.log('\n====== 2. 既存20種 ======')
{
  check('既存20種のキーが全部残っている', LEGACY_SPECIES_IDS.length === 20 && LEGACY_SPECIES_IDS.every((id) => ENEMY_SPRITES[id] && SPECIES_BY_ID[id]))
  check('汎用の絵（beast／guardian）が残っている', Boolean(ENEMY_SPRITES.beast && ENEMY_SPRITES.guardian))
  // 絵を1マスでも変えるとここが変わる
  const legacyGrunts = LEGACY_SPECIES_IDS.filter((id) => SPECIES_BY_ID[id].tier !== 'boss')
  const fingerprint = crypto.createHash('sha256')
    .update(JSON.stringify([...legacyGrunts, 'beast', 'guardian'].map((id) => [id, ENEMY_SPRITES[id]])))
    .digest('hex').slice(0, 16)
  check('既存の雑魚15種＋汎用2枚の絵が1マスも変わっていない', legacyGrunts.length === 15 && fingerprint === LEGACY_FINGERPRINT, `今の値：${fingerprint}`)
  check('既存ボス5体は24×24に描き直してある（id はそのまま）',
    LEGACY_SPECIES_IDS.filter((id) => SPECIES_BY_ID[id].tier === 'boss').every((id) => ENEMY_SPRITES[id].length === 24))
  check('属性ファイルの並びが zoneRotation と同じ', Object.keys(SPECIES_BY_ZONE).join(',') === DUNGEON_CONFIG.zoneRotation.join(','))
  check('ブロックの属性が zoneRotation と一致（2・3周目も同じ並び）', ENEMY_SPECIES_BY_BLOCK.length === 18 && ENEMY_SPECIES_BY_BLOCK.every((b, i) => b.zone === DUNGEON_CONFIG.zoneRotation[i % 6] && b.cycle === Math.floor(i / 6) + 1))
  const names = []
  for (let floor = 1; floor <= 25; floor++) names.push(getSpeciesForFloor(floor)?.name)
  check('1〜25階は今までと同じ20種（1・2階目が同じ敵）',
    new Set(names).size === 20 && names[0] === 'ヒノコ' && names[1] === 'ヒノコ' && names[4] === '炎の魔人' && names[24] === '光の天使')
  check('26〜30階は闇の1周目（ヤミダマ・かげネコ・おばけ布・月喰いフクロウ）',
    [26, 27, 28, 29, 30].map((f) => getSpeciesForFloor(f)?.name).join(',') === 'ヤミダマ,ヤミダマ,かげネコ,おばけ布,月喰いフクロウ')
  check('31〜35階は火の2周目（ランタンインプ・フォージドワーフ・フレイムフェンサー・溶鉱炉の巨兵）',
    [31, 32, 33, 34, 35].map((f) => getSpeciesForFloor(f)?.name).join(',') === 'ランタンインプ,ランタンインプ,フォージドワーフ,フレイムフェンサー,溶鉱炉の巨兵')
  const round2 = Array.from({ length: 30 }, (_, i) => getSpeciesForFloor(31 + i))
  check('31〜60階は2周目の24種（各枠の1番目とボス。属性は階のゾーンと同じ）',
    round2.every((sp, i) => sp && sp.cycle === 2 && sp.tier !== 'elite' && SPECIES_BY_ID[sp.id].element === DUNGEON_CONFIG.zoneRotation[Math.floor(i / 5)]) &&
    new Set(round2.map((sp) => sp.id)).size === 24 && round2.filter((sp) => sp.tier === 'boss').length === 6)
  check('2周目のボスは5階ごと（35・40・45・50・55・60階）で、絵は24×24',
    [35, 40, 45, 50, 55, 60].every((f) => { const sp = getSpeciesForFloor(f); return sp.tier === 'boss' && ENEMY_SPRITES[sp.id].length === 24 }))
  check('2周目の各枠の2番目とエリートは、その階の代表ではない（抽選で出る）',
    ROSTER.filter((e) => e.cycle === 2 && (e.slot.endsWith('2') || e.tier === 'elite')).every((e) => !round2.some((sp) => sp.id === e.id)))
  check('61〜65階は火の3周目（オニビ・コドレイク・サラマンダー・紅蓮竜）',
    [61, 62, 63, 64, 65].map((f) => getSpeciesForFloor(f)?.name).join(',') === 'オニビ,オニビ,コドレイク,サラマンダー,紅蓮竜')
  const round3 = Array.from({ length: 30 }, (_, i) => getSpeciesForFloor(61 + i))
  check('61〜90階は3周目の24種（各枠の1番目とボス。属性は階のゾーンと同じ）',
    round3.every((sp, i) => sp && sp.cycle === 3 && sp.tier !== 'elite' && SPECIES_BY_ID[sp.id].element === DUNGEON_CONFIG.zoneRotation[Math.floor(i / 5)]) &&
    new Set(round3.map((sp) => sp.id)).size === 24 && round3.filter((sp) => sp.tier === 'boss').length === 6)
  check('3周目のボスは5階ごと（65・70・75・80・85・90階）で、絵は24×24',
    [65, 70, 75, 80, 85, 90].every((f) => { const sp = getSpeciesForFloor(f); return sp.tier === 'boss' && ENEMY_SPRITES[sp.id].length === 24 }))
  check('3周目の各枠の2番目とエリートは、その階の代表ではない（抽選で出る）',
    ROSTER.filter((e) => e.cycle === 3 && (e.slot.endsWith('2') || e.tier === 'elite')).every((e) => !round3.some((sp) => sp.id === e.id)))
  // 出かたの表（抽選の元）が名簿の枠と同じ：a1・a2＝1・2階目、b1・b2＝3階目、c1・c2＝4階目、エリート＝3・4階目、ボス＝5階目
  const tableOk = ENEMY_SPECIES_BY_BLOCK.every((block, bi) => {
    const inRoster = (slots) => ROSTER.filter((e) => e.element === block.zone && e.cycle === block.cycle && slots.includes(e.slot)).map((e) => e.id).join(',')
    const at = (inBlock) => getSpawnTableForFloor(bi * 5 + inBlock)
    const ids = (t) => t.candidates.map((sp) => sp.id).join(',')
    return ids(at(1)) === inRoster(['a1', 'a2']) && ids(at(2)) === inRoster(['a1', 'a2']) && ids(at(3)) === inRoster(['b1', 'b2']) &&
      ids(at(4)) === inRoster(['c1', 'c2']) && ids(at(5)) === inRoster(['boss']) &&
      at(1).elite === null && at(2).elite === null && at(5).elite === null &&
      at(3).elite.id === inRoster(['elite']) && at(4).elite.id === inRoster(['elite'])
  })
  check('出かたの表が名簿の枠どおり（18ブロックとも：候補2種・エリート1種・ボス1種）', tableOk)
  const reachable = new Set(Array.from({ length: 90 }, (_, i) => getSpawnTableForFloor(i + 1)).flatMap((t) => [...t.candidates, t.elite].filter(Boolean).map((sp) => sp.id)))
  check('出かたの表に144種ぜんぶが載っている（出ない種族がいない）', reachable.size === 144 && ROSTER.every((e) => reachable.has(e.id)))
  check('どのブロックもエリートは1種', ENEMY_SPECIES_BY_BLOCK.every((b) => b.elite && b.elite.tier === 'elite' && b.species.every((sp) => sp.tier !== 'elite')))
  check('91階以降は種族なし（汎用の敵）', getSpeciesForFloor(91) === null && getSpeciesForFloor(120) === null)
  check('同じキーの絵が2つのファイルにない',
    Object.values(SPRITE_SOURCES).reduce((n, s) => n + Object.keys(s).length, 0) === new Set(Object.values(SPRITE_SOURCES).flatMap((s) => Object.keys(s))).size)
  check('全種族に cycle・tier・family・floors がある',
    ALL_SPECIES.every((sp) => sp.cycle >= 1 && sp.tier && sp.family && Array.isArray(sp.floors)))
}

// ============================================================
console.log('\n====== 3. 自動検査のルール ======')
{
  // ルールを全部守った16×16の絵（地面に立つ・下端は15行目）
  const good = [
    '................',
    '................',
    '....oooooooo....',
    '...ommmmmmmmo...',
    '..omlmmmmmmmmo..',
    '..ommmmmmmmmmo..',
    '..omwkmmmmwkmo..',
    '..ommmmmmmmmmo..',
    '..ommmmrrmmmmo..',
    '..ommmmmmmmmdo..',
    '..ommmmmmmmddo..',
    '..ommmmmmmmddo..',
    '...ommmmmmddo...',
    '...ommmmmmddo...',
    '....oooooooo....',
    '................',
  ]
  const edit = (rows, y, x, text) => rows.map((r, i) => (i === y ? r.slice(0, x) + text + r.slice(x + text.length) : r))
  const rulesOf = (sprite, level) => checkSprite({ key: 't', tier: 'grunt', stance: 'ground', ...sprite }).filter((f) => !level || f.level === level).map((f) => f.rule)

  check('ルールを守った絵は指摘なし', rulesOf({ rows: good }).length === 0, rulesOf({ rows: good }).join(','))
  check('行数が違うとエラー', rulesOf({ rows: good.slice(0, 15) }, 'error').includes('大きさ'))
  check('行の長さが違うとエラー', rulesOf({ rows: edit(good, 0, 0, '.').map((r, i) => (i === 0 ? `${r}.` : r)) }, 'error').includes('大きさ'))
  check('雑魚を24×24で描くとエラー', rulesOf({ rows: SAMPLE_SPRITES.find((s) => s.rows.length === 24).rows, accent: '#4a3d5c' }, 'error').includes('大きさ'))
  check('ボスを16×16で描くとエラー', rulesOf({ rows: good, tier: 'boss' }, 'error').includes('大きさ'))
  check('既存のボスの16×16は止めない（参考）', rulesOf({ rows: good, tier: 'boss', legacy: true }, 'error').length === 0)
  check('使えない文字はエラー', rulesOf({ rows: edit(good, 5, 5, 'x') }, 'error').includes('文字'))
  check('副色なしで M を使うとエラー', rulesOf({ rows: edit(good, 5, 5, 'M') }, 'error').includes('副色'))
  check('副色ありで M を使うのは通る', rulesOf({ rows: edit(good, 5, 5, 'MM'), accent: '#808080' }, 'error').length === 0)
  check('副色の書き方が違うとエラー', rulesOf({ rows: edit(good, 5, 5, 'MM'), accent: 'gray' }, 'error').includes('副色'))
  check('副色を決めたのに使っていないと警告', rulesOf({ rows: good, accent: '#808080' }, 'warn').includes('副色'))
  check('本体から離れたマスはエラー', rulesOf({ rows: edit(good, 0, 0, 'o') }, 'error').includes('はぐれドット'))
  check('外周に輪郭がないとエラー', rulesOf({ rows: edit(good, 2, 6, 'mm') }, 'error').includes('輪郭'))
  check('下端がずれているとエラー（地面に立つ絵）', rulesOf({ rows: ['................', ...good.slice(0, 15)] }, 'error').includes('接地'))
  check('浮いている絵は下端を見ない', rulesOf({ rows: ['................', ...good.slice(0, 15)], stance: 'float' }).length === 0)
  check('1マス幅の縞は警告', rulesOf({ rows: edit(good, 7, 4, 'dmdmdm') }, 'warn').includes('縞'))
  check('縦の縞も見つける', analyzeSprite(edit(edit(edit(edit(good, 4, 8, 'd'), 6, 8, 'd'), 8, 8, 'd'), 10, 8, 'd')).stripes.some((s) => s.dir === 'v'))
  // 体の中を市松模様にする（どのマスも同じ色の隣がいない）
  const dotted = good.map((r, y) => (y >= 4 && y <= 11 ? r.slice(0, 4) + [...r.slice(4, 11)].map((_, i) => ((i + y) % 2 ? 'd' : 'm')).join('') + r.slice(11) : r))
  check('1マスだけの点が多いと警告', rulesOf({ rows: dotted }, 'warn').includes('点の多さ'))
  const tiny = good.map((r, y) => (y >= 10 && y <= 14 ? '.....' + good[y - 8 + (y === 14 ? 8 : 0)].slice(5, 11).replace(/[^o.]/g, 'm') + '.....' : '................'))
  check('小さすぎる絵は警告', rulesOf({ rows: tiny }, 'warn').some((r) => r === '塗りの面積' || r === '絵の大きさ'))
  check('光が右下から当たっていると警告', rulesOf({ rows: edit(good.map((r) => r.replace(/l/g, 'm').replace(/d/g, 'l')), 4, 4, 'dd') }, 'warn').includes('光の向き'))
  check('例外に理由がないとエラー', rulesOf({ rows: good, exception: { bottom: true } }, 'error').includes('例外'))
  check('理由つきの例外は参考表示になる',
    rulesOf({ rows: edit(good, 0, 0, 'o'), exception: { reason: 'テスト', detached: 1 } }, 'error').length === 0)
  check('既存の絵はルール違反でも止めない（参考）', rulesOf({ rows: edit(good, 0, 0, 'o'), legacy: true }, 'error').length === 0)

  const a = { key: 'a', rows: good }
  const same = checkSimilarity([a, { key: 'b', rows: good }])
  check('まったく同じ絵はエラー', same.length === 1 && same[0].level === 'error')
  const near = checkSimilarity([a, { key: 'b', rows: edit(good, 2, 4, '.') }])
  check('シルエットがほぼ同じ絵はエラー', near.length === 1 && near[0].level === 'error')
  check('大きさが違う絵どうしは比べない', checkSimilarity([a, { key: 'c', rows: SAMPLE_SPRITES.find((s) => s.rows.length === 24).rows }]).length === 0)
}

// ============================================================
console.log('\n====== 4. 名簿144種 ======')
{
  check('名簿は144種', ROSTER.length === 144)
  check('属性ごとに24種', ZONE_ORDER.every((el) => ROSTER.filter((e) => e.element === el).length === 24))
  check('1属性・1周ごとに8種（雑魚6・エリート1・ボス1）',
    ZONE_ORDER.every((el) => [1, 2, 3].every((c) => ROSTER.filter((e) => e.element === el && e.cycle === c).map((e) => e.slot).join(',') === SLOT_ORDER.join(','))))
  check('id と名前に重複がない', new Set(ROSTER.map((e) => e.id)).size === 144 && new Set(ROSTER.map((e) => e.name)).size === 144)
  check('雑魚108・エリート18・ボス18',
    ['grunt', 'elite', 'boss'].map((t) => ROSTER.filter((e) => e.tier === t).length).join(',') === '108,18,18')
  check('既存20種は名簿でも1周目の同じ場所にいる',
    LEGACY_SPECIES_IDS.every((id) => { const e = ROSTER_BY_ID[id]; const sp = SPECIES_BY_ID[id]; return e && e.cycle === 1 && e.name === sp.name && e.element === sp.element && e.floorsInBlock.join(',') === sp.floors.join(',') }))
  check('階の割り当て：火1周目は1〜5階、闇3周目は86〜90階',
    ROSTER_BY_ID.ember.floors.join(',') === '1,2' && ROSTER_BY_ID.flameDjinn.floors.join(',') === '5' && ROSTER_BY_ID.abyssDragon.floors.join(',') === '90' && ROSTER_BY_ID.lanternImp.floors.join(',') === '31,32')
  const p = rosterProgress()
  check('144種ぜんぶに絵がある。これから描く絵は0枚', p.drawn === 144 && p.bossAt16 === 0 && p.remaining === 0, JSON.stringify(p))
  const cycle2 = ROSTER.filter((e) => e.cycle === 2)
  check('2周目48種：全員に絵があり、雑魚・エリートは16×16、ボス6体は24×24',
    cycle2.length === 48 && cycle2.every((e) => (ENEMY_SPRITES[e.id] || []).length === (e.tier === 'boss' ? 24 : 16)) && cycle2.filter((e) => e.tier === 'boss').length === 6)
  const cycle3 = ROSTER.filter((e) => e.cycle === 3)
  check('3周目48種：全員に絵があり、雑魚・エリートは16×16、ボス6体は24×24',
    cycle3.length === 48 && cycle3.every((e) => (ENEMY_SPRITES[e.id] || []).length === (e.tier === 'boss' ? 24 : 16)) && cycle3.filter((e) => e.tier === 'boss').length === 6)
  check('3周目の種族データは名簿と同じ（名前・属性・格・系統）',
    cycle3.every((e) => { const sp = SPECIES_BY_ID[e.id]; return sp && sp.cycle === 3 && sp.name === e.name && sp.element === e.element && sp.tier === e.tier && sp.family === e.family }))
}

// ============================================================
console.log('\n====== 5. 今のデータと見本が検査を通る ======')
{
  const { findings, game, samples } = runCheck()
  const errors = findings.filter((f) => f.level === 'error')
  const warns = findings.filter((f) => f.level === 'warn')
  check('エラーなし', errors.length === 0, errors.map((f) => `[${f.key}] ${f.message}`).join(' / '))
  check('警告なし', warns.length === 0, warns.map((f) => `[${f.key}] ${f.message}`).join(' / '))
  check('ゲームの絵146枚（144種＋汎用2枚）・見本2枚を見ている', game.length === 146 && samples.length === 2)
  check('見本2枚は指摘が1つもない（新しい絵と同じ基準）', findings.filter((f) => f.key.includes('見本:')).length === 0)
  check('見本は副色を使っている', samples.every((s) => analyzeSprite(s.rows).usesAccent && s.accent))
}

console.log('\n====== 結果 ======')
console.log(`✅ ${passCount}件成功 / ❌ ${failCount}件失敗`)
if (failCount > 0) process.exit(1)
