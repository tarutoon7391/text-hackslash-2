// ランキングのスモークテスト：node test/ranking-smoke.js で実行（外部パッケージは使わない）
// 1. セーブから記録を取り出す（古いセーブ・おかしな値）
// 2. API（保存→ランキングに出る・ゲストも見られる・出してはいけないものが出ない）
// 3. ランキングができる前に保存した人の分を作る
// 4. プロフィール（見せる項目・自己紹介・公開ID）
import crypto from 'node:crypto'
import http from 'node:http'
import { backfillRecords, createApiHandler } from '../server/api.js'
import { SESSION_COOKIE, isPublicId } from '../server/auth.js'
import { createMemoryStore } from '../server/memoryStore.js'
import { MAX_RANKED_FLOOR, RANKING_CACHE_MS, RANKING_LIMIT } from '../src/data/rankingConfig.js'
import { COMMENT_MAX } from '../src/data/profileConfig.js'
import { SKILLS_NORMAL } from '../src/data/skills_normal.js'
import { createStarterEquipment } from '../src/data/starterEquipment.js'
import { EQUIP_SLOTS } from '../src/systems/equipmentState.js'
import { generateLoot } from '../src/systems/lootSystem.js'
import { buildPlayerStats } from '../src/systems/playerStats.js'
import { PROFILE_SLOTS, cleanComment, cleanProfile, commentOrDefault, profileFromSave } from '../src/systems/profileData.js'
import { createSeededRng } from '../src/systems/weaponGenerator.js'
import { deepestFloorOf, rankingIcon, recordFromSave, topJobOf } from '../src/systems/rankingRecord.js'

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

console.log('====== 1. セーブから記録を取り出す ======')
check('到達階：記録があればその階', deepestFloorOf({ deepestFloor: 8, checkpoints: [1, 6] }) === 8)
check('到達階：記録が無い古いセーブは、一番深いチェックポイント', deepestFloorOf({ checkpoints: [1, 6, 11] }) === 11 && deepestFloorOf({}) === 1 && deepestFloorOf() === 1)
check('到達階：チェックポイントの方が深ければそちら', deepestFloorOf({ deepestFloor: 5, checkpoints: [1, 6] }) === 6)
check('到達階：チェックポイントとつじつまの合わない深い階は、行けるはずの階（ボスの階）まで', deepestFloorOf({ deepestFloor: 500, checkpoints: [1, 6] }) === 10)
check('到達階：おかしな値は数えない',
  ['50', 7.5, -3, 0, NaN, Infinity, null, {}, [9]].every((v) => deepestFloorOf({ deepestFloor: v, checkpoints: [1] }) === 1)
  && deepestFloorOf({ checkpoints: [1, 7, '16', MAX_RANKED_FLOOR + 2, 1e12, null] }) === 1 && deepestFloorOf({ checkpoints: 'x' }) === 1)
check('最大レベル：一番高い職業が選ばれる', JSON.stringify(topJobOf({ swordsman: { level: 4, exp: 0 }, mage: { level: 12, exp: 3 } })) === '{"level":12,"jobId":"mage"}')
check('最大レベル：同じレベルなら経験値が多い職業', topJobOf({ swordsman: { level: 4, exp: 1 }, hunter: { level: 4, exp: 9 } }).jobId === 'hunter')
check('最大レベル：知らない職業・おかしな値は数えない。上限をこえた値は上限まで',
  topJobOf({ cheater: { level: 50, exp: 0 }, mage: { level: 'x' }, cleric: null }).level === 1 && topJobOf(null).level === 1 && topJobOf({ mage: { level: 9999, exp: 0 } }).level === 99)
check('アイコン：ゲームに無い絵・属性・色違いは通さない',
  JSON.stringify(rankingIcon({ sprite: 'constructor', element: 'toString', variant: '__proto__', name: '<b>', isBoss: 'yes' })) === '{"sprite":null,"element":null,"variant":null,"isBoss":false}'
  && rankingIcon({ sprite: 'ember', element: 'fire', variant: 'rare' }).sprite === 'ember' && rankingIcon('x') === null)
check('記録：空のセーブでも落ちない', (({ floor, level, jobId, icon, profile }) => floor === 1 && level === 1 && jobId === null && icon === null && profile.comment === '' && Object.values(profile.equipment).every((v) => v === null))(recordFromSave(null)))

console.log('\n====== 2. API ======')
let clock = 1_700_000_000_000
const store = createMemoryStore({ now: () => clock })
const errors = []
let current = store
const handler = createApiHandler({ getStore: () => current, now: () => clock, log: { error: (...a) => errors.push(a) } })
const server = http.createServer(handler)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const call = async (method, path, body, cookie) => {
  const res = await fetch(base + path, {
    method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body && JSON.stringify(body),
  })
  const text = await res.text()
  return { status: res.status, text, body: text ? JSON.parse(text) : null, cookie: (res.headers.getSetCookie()[0] || '').split(';')[0] }
}
const register = async (name) => (await call('POST', '/register', { name, password: 'password123', secretQuestion: 'pet', secretAnswer: 'ぽち' })).cookie
const save = (cookie, baseRev, data) => call('PUT', '/save', { baseRev, data }, cookie)

let res = await call('GET', '/ranking')
check('誰もいない時は空の一覧', res.status === 200 && res.body.boards.floor.top.length === 0 && res.body.boards.level.top.length === 0 && res.body.boards.floor.me === null)
const a = await register('あおい')
const b = await register('みどり')
res = await call('GET', '/ranking', undefined, a)
check('登録しただけ（セーブがまだ無い）なら、のらない', res.body.boards.floor.top.length === 0 && res.body.boards.floor.me === null)
await save(a, 0, { checkpoints: [1, 6], deepestFloor: 8, jobLevels: { mage: { level: 9, exp: 0 } }, profileIcon: { sprite: 'ember', element: 'fire', variant: null, name: 'ヒミツ' } })
clock += 1000
await save(b, 0, { checkpoints: [1, 6, 11], jobLevels: { swordsman: { level: 7, exp: 0 } }, items: [{ id: 'secret-item' }] })
res = await call('GET', '/ranking', undefined, a)
const { floor, level } = res.body.boards
check('保存するとすぐのる。最高到達階は深い順', floor.top.map((r) => `${r.rank}${r.name}${r.value}`).join() === '1みどり11,2あおい8')
check('最大レベルは別の順番で、職業も分かる', level.top.map((r) => `${r.rank}${r.name}${r.value}${r.jobId}`).join() === '1あおい9mage,2みどり7swordsman')
check('自分の行に印が付き、自分の順位も返る', floor.top[1].me === true && !('me' in floor.top[0]) && floor.me.rank === 2 && level.me.rank === 1)
check('外に出すのは公開ID・順位・名前・数字・職業・アイコンだけ',
  floor.top.every((r) => Object.keys(r).every((k) => ['id', 'rank', 'name', 'value', 'jobId', 'icon', 'me'].includes(k))) && !/scrypt|password|secret|ヒミツ|userId|nameKey/.test(res.text))
res = await call('GET', '/ranking')
check('ログインしていなくても見られる（自分の印は付かない）', res.status === 200 && res.body.boards.floor.top.length === 2 && !res.text.includes('"me":true') && res.body.boards.floor.me === null)
res = await call('GET', '/ranking', undefined, `${SESSION_COOKIE}=detarame`)
check('でたらめなログインの印でも、見るだけならできる', res.status === 200 && res.body.boards.floor.me === null)
await save(a, 1, { checkpoints: [1, 6, 11], deepestFloor: 13, jobLevels: { mage: { level: 9, exp: 5 } } })
res = await call('GET', '/ranking')
check('記録が伸びたら、おぼえていた一覧を捨てて並び直す', res.body.boards.floor.top[0].name === 'あおい' && res.body.boards.floor.top[0].value === 13)
await save(b, 0, { checkpoints: [1, 6, 11, 16, 21] })
res = await call('GET', '/ranking')
check('断られた保存（版違い）は、ランキングに影響しない', res.body.boards.floor.top.find((r) => r.name === 'みどり').value === 11)

// 一覧をおぼえておく：続けて見ても、保管庫には1回しか聞かない
let asked = 0
current = { ...store, listRanking: (...args) => { asked++; return store.listRanking(...args) } }
clock += RANKING_CACHE_MS + 1
await call('GET', '/ranking')
await call('GET', '/ranking')
check('続けて見ても、一覧は作り直さない', asked === 2, `実際: ${asked}`) // 2種類で1回ずつ
clock += RANKING_CACHE_MS + 1
await call('GET', '/ranking')
check('時間がたてば作り直す', asked === 4)
current = { ...store, putRecord: async () => { throw new Error('こわれた') } }
res = await save(b, 1, { checkpoints: [1, 6, 11, 16] })
check('ランキングの記録に失敗しても、セーブは保存できる（ログには残す）', res.status === 200 && res.body.rev === 2 && errors.length === 1)
current = null
check('保管庫が無い時は「準備中」（503）', (await call('GET', '/ranking')).status === 503)
current = store
server.close()

console.log('\n====== 3. ランキングができる前に保存した人 ======')
{
  const old = createMemoryStore()
  const total = 120
  for (let i = 0; i < total; i++) {
    const u = await old.createUser({ name: `u${i}`, nameKey: `u${i}`, passwordHash: 'h' })
    await old.putSave(u.id, 0, { checkpoints: [1, 6], jobLevels: { hunter: { level: i + 1, exp: 0 } } })
  }
  check('全員ぶんの記録ができる（50人ずつに分けても取りこぼさない）', (await backfillRecords(old)) === total && (await old.listRanking('level', 1000)).length === total)
  check('2回目は何もしない', (await backfillRecords(old)) === 0)
  check('上位だけに絞っても、下の人の順位が分かる', (await old.listRanking('level', RANKING_LIMIT)).length === RANKING_LIMIT && (await old.getRank('level', 1)).rank === total)
}

console.log('\n====== 4. プロフィール ======')
{
  const items = [
    { id: 'w', slot: 'weapon', name: '火の剣', weaponType: 'sword', rarity: 'epic', element: 'fire', atk: 20, plus: 3, plusExp: 5, floor: 9, skills: [{ skillId: SKILLS_NORMAL.find((s) => s.weaponType === 'sword').id, plus: 1 }], enchants: [{ enchantId: 'atkPct', name: '<b>ATK</b>', kind: 'x', value: 10 }] },
    { id: 'a', slot: 'armor', name: '水の鎧', icon: '🛡️', rarity: 'rare', element: 'water', def: 5, hp: 12, skills: [], enchants: [] },
    { id: 'bag', slot: 'accessory', name: 'かばんの中身', rarity: 'rare', element: 'dark', hp: 1, mp: 1 },
  ]
  const data = {
    items, equipSlots: { weapon: 'w', armor: 'a', accessory1: null, accessory2: 'ない物' }, jobId: 'swordsman', checkpoints: [1, 6], deepestFloor: 9,
    jobLevels: { swordsman: { level: 5, exp: 0 }, mage: { level: 12, exp: 0 } }, profileComment: '  火の\n剣士です  ',
  }
  const p = profileFromSave(data)
  check('今の職業・全職業のレベル・付けている装備・自己紹介が出る',
    p.jobId === 'swordsman' && p.levels.mage === 12 && p.levels.hunter === 1 && p.equipment.weapon.name === '火の剣' && p.equipment.weapon.plus === 3 && p.equipment.armor.def === 5 && p.equipment.accessory1 === null && p.comment === '火の 剣士です')
  check('付けていない持ち物は出ない', !JSON.stringify(p).includes('かばん'))
  const slots = Object.fromEntries(Object.keys(PROFILE_SLOTS).map((k) => [k, k]))
  check('ステータスが、装備画面・戦闘と同じ計算の数字になる',
    JSON.stringify(buildPlayerStats({ jobId: 'swordsman', level: 5, slots, itemsById: p.equipment }))
    === JSON.stringify(buildPlayerStats({ jobId: 'swordsman', level: 5, slots: data.equipSlots, itemsById: Object.fromEntries(items.map((it) => [it.id, it])) })))
  check('整え直しても変わらない（控える時と描く時の2回通しても同じ）', JSON.stringify(cleanProfile(p)) === JSON.stringify(p))
  check('スロットの名前と部位は、装備画面の決まりと同じ', EQUIP_SLOTS.every((s) => PROFILE_SLOTS[s.key] === s.accepts) && EQUIP_SLOTS.length === Object.keys(PROFILE_SLOTS).length)
  const rng = createSeededRng(7)
  const drops = [...createStarterEquipment(), ...Array.from({ length: 600 }, (_, i) => generateLoot({ floor: i % 90 + 1, grade: ['grunt', 'elite', 'boss'][i % 3], rng }))]
  const bad = drops.filter((it) => {
    const key = { weapon: 'weapon', armor: 'armor', accessory: 'accessory1' }[it.slot]
    const c = cleanProfile({ equipment: { [key]: it } }).equipment[key]
    return !c || c.name !== it.name || c.rarity !== it.rarity || (it.icon && c.icon !== it.icon) || ['atk', 'def', 'hp', 'mp'].some((k) => c[k] !== it[k])
      || c.skills.length !== it.skills.length || c.enchants.length !== it.enchants.length || c.enchants.some((e, i) => e.value !== it.enchants[i].value)
  })
  check('初期装備と、ふつうに落ちる装備600個は、名前も中身も変わらずに出る', bad.length === 0, JSON.stringify(bad[0]))
  const evil = cleanProfile({
    jobId: 'constructor', levels: { mage: 1e9, hunter: 'x' }, comment: { a: 1 },
    equipment: { weapon: { slot: 'weapon', name: '見てはいけない文', weaponType: 'sword', rarity: '__proto__', element: 'toString', atk: 1e99, plus: -5, skills: [{ skillId: 'constructor' }, null], enchants: [{ enchantId: 'valueOf', value: 1 }] }, armor: { slot: 'weapon', weaponType: 'sword' }, accessory1: 'x' },
  })
  check('でたらめなセーブでも、ゲームにある物・決まった形だけになる（装備の名前に文を仕込めない）',
    evil.jobId === 'swordsman' && evil.levels.mage === 99 && evil.levels.hunter === 1 && evil.equipment.weapon.name === '剣' && evil.equipment.weapon.rarity === 'common' && evil.equipment.weapon.element === null
    && evil.equipment.weapon.atk === 999999 && evil.equipment.weapon.plus === 0 && evil.equipment.weapon.skills.length === 0 && evil.equipment.weapon.enchants.length === 0 && evil.equipment.armor === null && evil.equipment.accessory1 === null && evil.comment === '')

  check('自己紹介：長すぎる分は切る（絵文字も1文字と数えて、途中で切れない）', cleanComment('あ'.repeat(80)).length === COMMENT_MAX && Array.from(cleanComment('😀'.repeat(80))).length === COMMENT_MAX)
  check('自己紹介：改行・見えない文字・向きを変える文字は取り、重ねすぎた記号は減らす', cleanComment('a\n\u0000b\u202Ec\u200Bd') === 'a bcd' && Array.from(cleanComment(`x${'\u0336'.repeat(40)}`)).length === 3)
  check('自己紹介：濁点やタグの文字はそのまま文字として残る', cleanComment('がんばる <b>!') === 'がんばる <b>!')
  check('自己紹介：書いていない・空白だけ・昔のセーブは「よろしくお願いします！」', [undefined, '', '   ', '\u200B', null, 5].every((v) => commentOrDefault(v) === 'よろしくお願いします！') && commentOrDefault('やあ') === 'やあ')

  const pstore = createMemoryStore()
  const handlerP = createApiHandler({ getStore: () => pstore, adminNameKeys: () => new Set(['あおい']) })
  const serverP = http.createServer(handlerP)
  await new Promise((resolve) => serverP.listen(0, '127.0.0.1', resolve))
  const baseP = `http://127.0.0.1:${serverP.address().port}`
  const json = { 'Content-Type': 'application/json' }
  let r = await fetch(`${baseP}/register`, { method: 'POST', headers: json, body: JSON.stringify({ name: 'あおい', password: 'password123', secretQuestion: 'pet', secretAnswer: 'ぽち' }) })
  const cookieP = r.headers.getSetCookie()[0].split(';')[0]
  const publicId = (await pstore.findUserByNameKey('あおい')).publicId
  check('セーブがまだ無い人のプロフィールは 404', (await fetch(`${baseP}/profile?id=${publicId}`)).status === 404)
  await fetch(`${baseP}/save`, { method: 'PUT', headers: { ...json, Cookie: cookieP }, body: JSON.stringify({ baseRev: 0, data }) })
  const row = (await (await fetch(`${baseP}/ranking`)).json()).boards.floor.top[0]
  check('ランキングの行に付いている公開IDは、連番ではない', row.id === publicId && isPublicId(row.id))
  r = await fetch(`${baseP}/profile?id=${row.id}`)
  const text = await r.text()
  const got = JSON.parse(text)
  check('その公開IDで、ログインしていなくてもプロフィールが見られる', r.status === 200 && got.name === 'あおい' && got.floor === 9 && got.profile.comment === '火の 剣士です')
  check('プロフィールに、セーブ全体・パスワード・秘密の質問・運営かどうかは入っていない',
    Object.keys(got).sort().join() === 'floor,icon,id,name,profile' && Object.keys(got.profile).sort().join() === 'comment,equipment,jobId,levels' && !/かばん|scrypt|password|secret|admin|nameKey|"userId"/.test(text))
  const own = await (await fetch(`${baseP}/profile?id=${row.id}`, { headers: { Cookie: cookieP } })).json()
  const mineRow = (await (await fetch(`${baseP}/ranking`, { headers: { Cookie: cookieP } })).json()).boards.level.me
  check('自分のプロフィールだけ、自分の印が付く。自分の順位にも公開IDが付く', own.me === true && !('me' in got) && mineRow.id === publicId)
  const statuses = await Promise.all(['', '?id=1', '?id=あおい', '?name=あおい', `?id=${crypto.randomUUID()}`, "?id=' OR 1=1"].map(async (q) => (await fetch(`${baseP}/profile${q}`)).status))
  check('名前・連番・でたらめなIDでは引けない（404）', statuses.every((s) => s === 404), statuses.join())
  serverP.close()
}

console.log('\n====== 結果 ======')
console.log(`✅ ${passCount} / ❌ ${failCount}`)
if (failCount > 0) process.exit(1)
console.log('ランキングスモークテスト全通過！')
