// ランキングのスモークテスト：node test/ranking-smoke.js で実行（外部パッケージは使わない）
// 1. セーブから記録を取り出す（古いセーブ・おかしな値）
// 2. API（保存→ランキングに出る・ゲストも見られる・出してはいけないものが出ない）
// 3. ランキングができる前に保存した人の分を作る
import http from 'node:http'
import { backfillRecords, createApiHandler } from '../server/api.js'
import { SESSION_COOKIE } from '../server/auth.js'
import { createMemoryStore } from '../server/memoryStore.js'
import { MAX_RANKED_FLOOR, RANKING_CACHE_MS, RANKING_LIMIT } from '../src/data/rankingConfig.js'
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
check('記録：空のセーブでも落ちない', JSON.stringify(recordFromSave(null)) === '{"floor":1,"level":1,"jobId":null,"icon":null}')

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
check('外に出すのは順位・名前・数字・職業・アイコンだけ',
  floor.top.every((r) => Object.keys(r).every((k) => ['rank', 'name', 'value', 'jobId', 'icon', 'me'].includes(k))) && !/scrypt|password|secret|ヒミツ|userId|nameKey/.test(res.text))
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

console.log('\n====== 結果 ======')
console.log(`✅ ${passCount} / ❌ ${failCount}`)
if (failCount > 0) process.exit(1)
console.log('ランキングスモークテスト全通過！')
