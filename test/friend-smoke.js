// フレンドのスモークテスト：node test/friend-smoke.js で実行（外部パッケージは使わない。画面の確認だけ vite を使う）
// 1. フレンドコードの部品
// 2. 保管庫の決まりごと（メモリ。TEST_DATABASE_URL があれば PostgreSQL も）
// 3. API（コードで登録・申請・受ける・断る・取り消す・やめる・上限・回数の制限・外に出してはいけない物）
// 4. 画面（フレンド画面・プロフィールのボタン・アカウント画面の入口）
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApiHandler } from '../server/api.js'
import { isFriendCode, isPublicId, newFriendCode, normalizeFriendCode } from '../server/auth.js'
import { createMemoryStore } from '../server/memoryStore.js'
import { createPgStore } from '../server/pgStore.js'
import { FRIEND_CODE_LENGTH, FRIEND_MAX, FRIEND_REQUEST_MAX, formatFriendCode } from '../src/data/friendConfig.js'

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

console.log('====== 1. フレンドコードの部品 ======')
{
  const codes = Array.from({ length: 300 }, () => newFriendCode())
  check('コードは決まった長さで、見間違えやすい文字（0・O・1・I）を使わない',
    codes.every((c) => c.length === FRIEND_CODE_LENGTH && /^[A-HJ-NP-Z2-9]+$/.test(c) && isFriendCode(c)))
  check('コードは毎回ちがう', new Set(codes).size === codes.length)
  check('入力のゆれ（小文字・ハイフン・空白・全角）をそろえる', normalizeFriendCode(' ａbcd-ｅfgh\n') === 'ABCDEFGH' && normalizeFriendCode('abcd efgh') === 'ABCDEFGH')
  check('文字列でない物・長すぎる物でも落ちない', normalizeFriendCode(null) === '' && normalizeFriendCode({}) === '' && normalizeFriendCode('A'.repeat(100000)).length <= 64)
  check('形の合わないコードは、コードとして扱わない', !isFriendCode('ABCD') && !isFriendCode('ABCD0FGH') && !isFriendCode('ABCDEFGHJ') && !isFriendCode(null) && !isFriendCode(12345678))
  check('画面に出す形は4文字ずつ', formatFriendCode('ABCDEFGH') === 'ABCD-EFGH' && formatFriendCode('ABC') === '' && formatFriendCode(null) === '')
}

// 保管庫の決まりごと（メモリ版と PostgreSQL 版で同じ動きをすること）
async function storeContract(label, store, suffix) {
  const mk = (n) => store.createUser({ name: `f${n}_${suffix}`, nameKey: `f${n}_${suffix}`, passwordHash: 'x' })
  const [a, b, c] = [await mk('a'), await mk('b'), await mk('c')]
  check(`${label}：できたばかりの人にフレンドコードは無い`, a.friendCode == null && (await store.findUserByNameKey(a.nameKey)).friendCode == null)
  const codeA = await store.ensureFriendCode(a.id, () => `AAAA${suffix}`.slice(0, 40))
  check(`${label}：コードを付けて、次からは同じ物が返る`, codeA === `AAAA${suffix}` && (await store.ensureFriendCode(a.id, () => 'ZZZZ')) === codeA)
  // ほかの人と重なったら作り直す
  let n = 0
  const codeB = await store.ensureFriendCode(b.id, () => (n++ === 0 ? codeA : `BBBB${suffix}`))
  check(`${label}：ほかの人と同じコードは付かない（作り直す）`, codeB === `BBBB${suffix}` && n === 2)
  check(`${label}：コードで人を探せる／無いコード・空のコードでは誰も出ない`,
    (await store.findUserByFriendCode(codeA)).id === a.id && (await store.findUserByFriendCode(`NONE${suffix}`)) === null && (await store.findUserByFriendCode(null)) === null)
  check(`${label}：いない人にはコードを付けない`, (await store.ensureFriendCode(999_999_999, () => 'X')) === null)

  check(`${label}：申請を出せる／同じ申請は2回出せない／自分には出せない`,
    (await store.addRequest(a.id, b.id, 1000)) === true && (await store.addRequest(a.id, b.id, 2000)) === false && (await store.addRequest(a.id, a.id, 1000)) === false)
  await store.addRequest(c.id, b.id, 3000)
  const reqB = await store.listRequestIds(b.id)
  check(`${label}：届いた申請は新しい順／送った申請と分かれている`,
    reqB.incoming.map((r) => r.userId).join() === `${c.id},${a.id}` && reqB.outgoing.length === 0 && (await store.listRequestIds(a.id)).outgoing[0].userId === b.id && reqB.incoming[1].at === 1000)
  check(`${label}：申請の向きを見分ける`, (await store.hasRequest(a.id, b.id)) && !(await store.hasRequest(b.id, a.id)))
  check(`${label}：フレンドにすると、2人の間の申請は片づく`,
    (await store.addFriend(b.id, a.id, 5000)) === true && (await store.areFriends(a.id, b.id)) && (await store.areFriends(b.id, a.id)) && !(await store.hasRequest(a.id, b.id)))
  check(`${label}：同じ2人を2回フレンドにしても1組のまま／自分とはフレンドにならない`,
    (await store.addFriend(a.id, b.id, 6000)) === false && (await store.listFriendIds(a.id)).length === 1 && (await store.addFriend(a.id, a.id, 1)) === false && !(await store.areFriends(a.id, a.id)))
  await store.addFriend(b.id, c.id, 7000)
  const friendsB = await store.listFriendIds(b.id)
  check(`${label}：フレンドは新しくなった順で、どちら側からも見える`,
    friendsB.map((f) => f.userId).join() === `${c.id},${a.id}` && friendsB[1].at === 5000 && (await store.listFriendIds(c.id))[0].userId === b.id)
  const cards = await store.getCards([a.id, b.id, 999_999_999])
  check(`${label}：一覧の控え：いる人だけ返り、セーブが無い人の数字は null`,
    cards.length === 2 && cards.every((card) => isPublicId(card.id) && card.floor === null && card.level === null && card.icon === null) && cards.find((card) => card.userId === a.id).name === a.name)
  await store.putSave(a.id, 0, { jobId: 'mage' })
  await store.putRecord(a.id, 1, { floor: 12, level: 7, jobId: 'mage', icon: { sprite: 'ember', element: 'fire', variant: null, isBoss: false }, profile: null }, 1000)
  const cardA = (await store.getCards([a.id]))[0]
  check(`${label}：一覧の控え：記録がある人は到達階・レベル・職業・アイコンが付く`, cardA.floor === 12 && cardA.level === 7 && cardA.jobId === 'mage' && cardA.icon.sprite === 'ember')
  check(`${label}：空の一覧を渡しても落ちない`, (await store.getCards([])).length === 0)
  check(`${label}：申請を消せる（無ければ false）`, (await store.removeRequest(a.id, c.id)) === false && (await store.addRequest(a.id, c.id, 1)) && (await store.removeRequest(a.id, c.id)) === true)
  check(`${label}：フレンドをやめられる（どちら側からでも。無ければ false）`,
    (await store.removeFriend(a.id, b.id)) === true && !(await store.areFriends(b.id, a.id)) && (await store.removeFriend(a.id, b.id)) === false && (await store.areFriends(b.id, c.id)))
  return [a, b, c]
}

console.log('\n====== 2. 保管庫の決まりごと ======')
await storeContract('メモリ', createMemoryStore(), 'mem')
if (process.env.TEST_DATABASE_URL) {
  const { default: pg } = await import('pg')
  const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 3 })
  const pgStore = createPgStore(pool)
  await pgStore.init()
  await pgStore.init() // 2回流しても壊れない（表は「無ければ作る」）
  const suffix = `t${Date.now().toString(36)}`
  const made = await storeContract('PostgreSQL', pgStore, suffix)
  await pool.query('DELETE FROM th2_users WHERE id = ANY($1::bigint[])', [made.map((u) => u.id)]) // テストで作った分だけ消す
  const left = await pool.query('SELECT count(*)::int AS n FROM th2_friends WHERE user_a = ANY($1::bigint[]) OR user_b = ANY($1::bigint[])', [made.map((u) => u.id)])
  check('PostgreSQL：人を消すと、その人のフレンドの行も消える', left.rows[0].n === 0)
  await pgStore.close()
} else {
  console.log('  （PostgreSQL 版は TEST_DATABASE_URL が無いので流していない）')
}

console.log('\n====== 3. API ======')
let clock = 1_700_000_000_000
const store = createMemoryStore({ now: () => clock })
const errors = []
const handler = createApiHandler({ getStore: () => store, now: () => clock, log: { error: (...a) => errors.push(a) } })
const server = http.createServer(handler)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const call = async (method, urlPath, body, cookie, headers = {}) => {
  const res = await fetch(base + urlPath, {
    method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body && JSON.stringify(body),
  })
  const text = await res.text()
  return { status: res.status, text, body: text ? JSON.parse(text) : null }
}
const register = async (name) => {
  clock += 61 * 60 * 1000 // 新規登録の回数の制限（同じ相手から1時間に10回）に当たらないように時計を進める
  const res = await fetch(`${base}/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, password: 'password123', secretQuestion: 'pet', secretAnswer: 'ぽち' }),
  })
  return (res.headers.getSetCookie()[0] || '').split(';')[0]
}
const saveOf = (floor, level) => ({ jobId: 'swordsman', deepestFloor: floor, checkpoints: [1, floor - ((floor - 1) % 5)], jobLevels: { swordsman: { level, exp: 0 } }, profileComment: 'よろしく' })
const publicIdOf = async (cookie) => (await call('GET', '/ranking', null, cookie)).body.boards.floor.me.id

const taro = await register('たろう')
const hana = await register('はな')
const jiro = await register('じろう')
await call('PUT', '/save', { baseRev: 0, data: saveOf(12, 9) }, taro)
await call('PUT', '/save', { baseRev: 0, data: saveOf(7, 4) }, hana)
await call('PUT', '/save', { baseRev: 0, data: saveOf(3, 2) }, jiro)
const [taroId, hanaId, jiroId] = [await publicIdOf(taro), await publicIdOf(hana), await publicIdOf(jiro)]

let r = await call('GET', '/friends')
check('ログインしていないと使えない（一覧）', r.status === 401 && r.body.error === 'not_logged_in')
check('ログインしていないと使えない（登録・申請・受ける・断る・取り消す・やめる）',
  (await Promise.all(['code', 'request', 'accept', 'decline', 'cancel', 'remove'].map((p) => call('POST', `/friends/${p}`, { id: taroId, code: 'ABCDEFGH' })))).every((x) => x.status === 401))

r = await call('GET', '/friends', null, taro)
const taroCode = r.body.code
check('一覧：最初は空で、自分のフレンドコードと上限が返る',
  r.status === 200 && /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(taroCode) && r.body.max === FRIEND_MAX && r.body.friends.length === 0 && r.body.incoming.length === 0 && r.body.outgoing.length === 0)
check('一覧：フレンドコードは何度開いても同じ', (await call('GET', '/friends', null, taro)).body.code === taroCode)
const hanaCode = (await call('GET', '/friends', null, hana)).body.code
check('フレンドコードは人ごとにちがう', hanaCode !== taroCode)

// --- コードで登録 ---
r = await call('POST', '/friends/code', { code: taroCode }, taro)
check('コード：自分のコードは登録できない', r.status === 400 && r.body.error === 'friend_self')
r = await call('POST', '/friends/code', { code: 'ZZZZ-ZZZZ' }, hana)
check('コード：無いコードは 404', r.status === 404 && r.body.error === 'no_such_code')
check('コード：形の合わない物・文字列でない物も 404（落ちない）',
  (await Promise.all([{ code: '' }, { code: 123 }, { code: null }, {}, { code: "' OR 1=1 --" }, { code: ['x'] }].map((b) => call('POST', '/friends/code', b, hana)))).every((x) => x.status === 404))
r = await call('POST', '/friends/code', { code: ` ${taroCode.toLowerCase().replace('-', ' ')} ` }, hana)
check('コード：小文字・空白まじりでも登録できて、その場でフレンドになる', r.status === 200 && r.body.friend.name === 'たろう' && r.body.friend.id === taroId && r.body.friend.floor === 12 && r.body.friend.level === 9)
const listTaro = (await call('GET', '/friends', null, taro)).body
const listHana = (await call('GET', '/friends', null, hana)).body
check('コード：登録した側にも、された側にも、相手がフレンドとして出る',
  listTaro.friends.length === 1 && listTaro.friends[0].name === 'はな' && listTaro.friends[0].id === hanaId && listHana.friends[0].name === 'たろう' && listHana.friends[0].jobId === 'swordsman')
r = await call('POST', '/friends/code', { code: taroCode }, hana)
check('コード：もうフレンドの人は 409', r.status === 409 && r.body.error === 'already_friends')
check('外に出すのは 公開ID・名前・到達階・レベル・職業・アイコン だけ',
  JSON.stringify(Object.keys(listTaro.friends[0]).sort()) === '["floor","icon","id","jobId","level","name"]' && isPublicId(listTaro.friends[0].id)
  && !/password|secret|nameKey|userId|friendCode|scrypt/i.test(JSON.stringify(listTaro)) && !JSON.stringify(listTaro).includes(hanaCode.replace('-', '')))

// --- 申請 ---
r = await call('POST', '/friends/request', { id: jiroId }, jiro)
check('申請：自分には申請できない', r.status === 400 && r.body.error === 'friend_self')
check('申請：いない人・形の合わないIDは 404',
  (await Promise.all([{ id: '00000000-0000-4000-8000-000000000000' }, { id: 'じろう' }, { id: 5 }, {}, { id: null }].map((b) => call('POST', '/friends/request', b, taro)))).every((x) => x.status === 404 && x.body.error === 'no_such_user'))
r = await call('POST', '/friends/request', { id: hanaId }, taro)
check('申請：もうフレンドの人には 409', r.status === 409 && r.body.error === 'already_friends')
r = await call('POST', '/friends/request', { id: jiroId }, taro)
check('申請：出せる', r.status === 200 && r.body.status === 'requested')
r = await call('POST', '/friends/request', { id: jiroId }, taro)
check('申請：同じ人に2回出しても1つのまま', r.status === 200 && r.body.status === 'requested' && (await call('GET', '/friends', null, jiro)).body.incoming.length === 1)
check('申請：送った側は「送った申請」、届いた側は「届いた申請」に出る（まだフレンドではない）',
  (await call('GET', '/friends', null, taro)).body.outgoing[0].name === 'じろう' && (await call('GET', '/friends', null, jiro)).body.incoming[0].name === 'たろう' && (await call('GET', '/friends', null, jiro)).body.friends.length === 0)
check('プロフィール：相手との間がらが付く（申請中・届いている・フレンド・まだ何もない）',
  (await call('GET', `/profile?id=${jiroId}`, null, taro)).body.relation === 'outgoing' && (await call('GET', `/profile?id=${taroId}`, null, jiro)).body.relation === 'incoming'
  && (await call('GET', `/profile?id=${hanaId}`, null, taro)).body.relation === 'friend' && (await call('GET', `/profile?id=${hanaId}`, null, jiro)).body.relation === 'none')
check('プロフィール：ログインしていない人・自分のプロフィールには、間がらを付けない',
  !('relation' in (await call('GET', `/profile?id=${jiroId}`)).body) && !('relation' in (await call('GET', `/profile?id=${taroId}`, null, taro)).body) && (await call('GET', `/profile?id=${taroId}`, null, taro)).body.me === true)
r = await call('POST', '/friends/accept', { id: jiroId }, taro)
check('受ける：自分が送った申請を、自分で受けることはできない', r.status === 404 && r.body.error === 'no_request')
r = await call('POST', '/friends/accept', { id: hanaId }, jiro)
check('受ける：届いていない申請は 404', r.status === 404 && r.body.error === 'no_request')

// --- 取り消す・断る ---
r = await call('POST', '/friends/cancel', { id: jiroId }, taro)
check('取り消す：送った申請が消える（もう一度押しても同じ答え）',
  r.status === 204 && (await call('GET', '/friends', null, jiro)).body.incoming.length === 0 && (await call('POST', '/friends/cancel', { id: jiroId }, taro)).status === 204)
await call('POST', '/friends/request', { id: jiroId }, taro)
r = await call('POST', '/friends/decline', { id: taroId }, jiro)
check('断る：届いた申請が消えて、フレンドにはならない',
  r.status === 204 && (await call('GET', '/friends', null, taro)).body.outgoing.length === 0 && (await call('GET', '/friends', null, jiro)).body.friends.length === 0)
check('断る：相手の送った申請を、他人が消すことはできない',
  (await call('POST', '/friends/request', { id: jiroId }, taro)).status === 200 && (await call('POST', '/friends/decline', { id: taroId }, hana)).status === 204 && (await call('GET', '/friends', null, jiro)).body.incoming.length === 1)

// --- 受ける ---
clock += 1000 // 先にフレンドになった「はな」より後の時刻にする（並びの確認のため）
r = await call('POST', '/friends/accept', { id: taroId }, jiro)
check('受ける：届いた申請を受けるとフレンドになり、申請は消える',
  r.status === 200 && r.body.status === 'friends' && (await call('GET', '/friends', null, jiro)).body.friends[0].name === 'たろう'
  && (await call('GET', '/friends', null, jiro)).body.incoming.length === 0 && (await call('GET', '/friends', null, taro)).body.outgoing.length === 0)
check('受ける：もうフレンドなら、もう一度押しても同じ答え', (await call('POST', '/friends/accept', { id: taroId }, jiro)).body.status === 'friends')
check('一覧：フレンドは新しくなった順', (await call('GET', '/friends', null, taro)).body.friends.map((f) => f.name).join() === 'じろう,はな')

// --- おたがいに申請 ---
await call('POST', '/friends/request', { id: jiroId }, hana)
r = await call('POST', '/friends/request', { id: hanaId }, jiro)
check('申請：相手からも申請が来ていたら、その場でフレンドになる',
  r.status === 200 && r.body.status === 'friends' && (await call('GET', '/friends', null, hana)).body.friends.some((f) => f.name === 'じろう') && (await call('GET', '/friends', null, hana)).body.outgoing.length === 0)

// --- やめる ---
r = await call('POST', '/friends/remove', { id: hanaId }, jiro)
check('やめる：どちらの一覧からも消える（もう一度押しても同じ答え）',
  r.status === 204 && !(await call('GET', '/friends', null, hana)).body.friends.some((f) => f.name === 'じろう') && !(await call('GET', '/friends', null, jiro)).body.friends.some((f) => f.name === 'はな')
  && (await call('POST', '/friends/remove', { id: hanaId }, jiro)).status === 204)
check('やめる：ほかの2人のフレンドは、他人からは消せない',
  (await call('POST', '/friends/remove', { id: taroId }, hana)).status === 204 && (await call('GET', '/friends', null, jiro)).body.friends.some((f) => f.name === 'たろう'))
check('やめたあとの間がらは「まだ何もない」に戻る', (await call('GET', `/profile?id=${taroId}`, null, hana)).body.relation === 'none')

// --- よそのサイトからの書きこみ ---
r = await call('POST', '/friends/request', { id: hanaId }, jiro, { Origin: 'https://evil.example' })
check('よそのサイトのページから送られた申請は断る', r.status === 403 && r.body.error === 'bad_origin')
r = await fetch(`${base}/friends/request`, { method: 'POST', headers: { Cookie: jiro, 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: hanaId }) })
check('JSON でない本文は受け付けない', r.status === 415)

// --- セーブがまだ無い人 ---
const newbie = await register('しんじん')
const newbieCode = (await call('GET', '/friends', null, newbie)).body.code
r = await call('POST', '/friends/code', { code: newbieCode }, hana)
check('セーブがまだ無い人ともフレンドになれる（数字は null、名前は出る）', r.status === 200 && r.body.friend.name === 'しんじん' && r.body.friend.floor === null && r.body.friend.icon === null)

// --- 回数の制限 ---
{
  const spammer = await register('いたずら')
  const results = []
  for (let i = 0; i < 12; i++) results.push((await call('POST', '/friends/code', { code: 'ZZZZ-ZZZ2' }, spammer)).status)
  check('コードの入れ間違いは15分に10回まで（片っぱしから当てられない）', results.slice(0, 10).every((s) => s === 404) && results[10] === 429 && results[11] === 429)
  check('止められている間は、正しいコードも通らない', (await call('POST', '/friends/code', { code: taroCode }, spammer)).status === 429)
  clock += 16 * 60 * 1000
  check('時間がたてば、また使える', (await call('POST', '/friends/code', { code: taroCode }, spammer)).status === 200)
  check('ほかの人の回数には影響しない', (await call('POST', '/friends/code', { code: 'ZZZZ-ZZZ2' }, hana)).status === 404)
}

// --- 上限 ---
{
  // 保管庫に直接人を足して、上限の所だけ確かめる（1人ずつ登録すると、パスワードの計算で時間がかかるため）
  const mk = (n) => store.createUser({ name: `もぶ${n}`, nameKey: `もぶ${n}`, passwordHash: 'x' })
  const star = await register('にんきもの')
  const starUser = await store.findUserByNameKey('にんきもの')
  const starCode = (await call('GET', '/friends', null, star)).body.code
  await call('PUT', '/save', { baseRev: 0, data: saveOf(2, 1) }, star)
  const starId = await publicIdOf(star)
  const mobs = []
  for (let i = 0; i < FRIEND_MAX + FRIEND_REQUEST_MAX; i++) mobs.push(await mk(i))
  for (let i = 0; i < FRIEND_REQUEST_MAX; i++) await store.addRequest(mobs[FRIEND_MAX + i].id, starUser.id, clock)
  r = await call('POST', '/friends/request', { id: starId }, hana)
  check(`届いている申請が上限（${FRIEND_REQUEST_MAX}件）の人には、申請できない`, r.status === 409 && r.body.error === 'requests_full_other')
  for (let i = 0; i < FRIEND_MAX; i++) await store.addFriend(starUser.id, mobs[i].id, clock)
  check(`一覧：上限（${FRIEND_MAX}人）まで全部返る`, (await call('GET', '/friends', null, star)).body.friends.length === FRIEND_MAX)
  r = await call('POST', '/friends/code', { code: starCode }, hana)
  check('相手のフレンドがいっぱいなら、コードでも登録できない', r.status === 409 && r.body.error === 'friends_full_other' && !(await store.areFriends(starUser.id, (await store.findUserByNameKey('はな')).id)))
  r = await call('POST', '/friends/request', { id: hanaId }, star)
  check('自分のフレンドがいっぱいなら、申請できない', r.status === 409 && r.body.error === 'friends_full')
  const waiting = await store.findUserByPublicId((await call('GET', '/friends', null, star)).body.incoming[0].id)
  r = await call('POST', '/friends/accept', { id: waiting.publicId }, star)
  check('自分のフレンドがいっぱいなら、届いた申請も受けられない（申請は残る）', r.status === 409 && r.body.error === 'friends_full' && (await store.hasRequest(waiting.id, starUser.id)))

  // 送った申請の上限
  const sender = await register('もうしこみ')
  const senderUser = await store.findUserByNameKey('もうしこみ')
  for (let i = 0; i < FRIEND_REQUEST_MAX; i++) await store.addRequest(senderUser.id, mobs[i].id, clock)
  r = await call('POST', '/friends/request', { id: hanaId }, sender)
  check(`返事待ちの申請が上限（${FRIEND_REQUEST_MAX}件）なら、新しく申請できない`, r.status === 409 && r.body.error === 'requests_full')
}

// --- 申請の回数 ---
{
  const eager = await register('せっかち')
  const results = []
  for (let i = 0; i < 31; i++) {
    results.push((await call('POST', '/friends/request', { id: hanaId }, eager)).status)
    await call('POST', '/friends/cancel', { id: hanaId }, eager)
  }
  check('申請は1時間に30回まで（出しては取り消して、をくり返せない）', results.slice(0, 30).every((s) => s === 200) && results[30] === 429)
}

check('ここまでで、サーバーの中のエラーは出ていない', errors.length === 0, JSON.stringify(errors))

// 保管庫がまだ無い時
{
  const handler2 = createApiHandler({ getStore: () => null })
  const server2 = http.createServer(handler2)
  await new Promise((resolve) => server2.listen(0, '127.0.0.1', resolve))
  const res = await fetch(`http://127.0.0.1:${server2.address().port}/friends`)
  check('保管庫がまだ無い時は「準備中」（503）', res.status === 503)
  server2.close()
}
server.close()

console.log('\n====== 4. 画面 ======')
{
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const { createServer } = await import('vite')
  const React = (await import('react')).default
  const { renderToString } = await import('react-dom/server')
  const vite = await createServer({ root, server: { middlewareMode: true }, logLevel: 'error' })
  const render = (element) => renderToString(element).replace(/<!--.*?-->/g, '').replace(/<svg class="pixel-icon"[^>]*data-emoji="([^"]*)"[^>]*>.*?<\/svg>/g, '$1')
  try {
    const { FriendView, FriendEntry } = await vite.ssrLoadModule('/src/pages/FriendScreen.jsx')
    const { ProfileView, FriendAction } = await vite.ssrLoadModule('/src/pages/ProfileScreen.jsx')
    const { default: AccountScreen } = await vite.ssrLoadModule('/src/pages/AccountScreen.jsx')
    const noop = () => {}
    const acct = (over = {}) => ({ status: 'loggedIn', name: 'トーン', sync: 'saved', hasSecret: true, secretQuestion: 'pet', controller: {}, ...over })
    const card = (name, over = {}) => ({ id: `11111111-1111-4111-8111-${String(name.length).padStart(12, '0')}`, name, floor: 12, level: 9, jobId: 'mage', icon: null, ...over })
    const data = {
      code: 'ABCD-EFGH', max: 50,
      friends: [card('たろう'), card('しんじん', { floor: null, level: null, jobId: null }), card('れあ', { icon: { sprite: 'ember', element: 'fire', variant: 'rare', isBoss: false } })],
      incoming: [card('はな')], outgoing: [card('じろうさん')],
    }
    const view = (over = {}) => render(React.createElement(FriendView, {
      status: 'ready', data, account: acct(), onBack: noop, onRetry: noop, onOpenProfile: noop, onOpenRanking: noop, onOpenAccount: noop,
      onSubmitCode: noop, onAccept: noop, onDecline: noop, onCancel: noop, ...over,
    }))
    const html = view()
    check('フレンド画面：自分のフレンドコードが出る', html.includes('ABCD-EFGH') && html.includes('自分のフレンドコード'))
    check('フレンド画面：コードを入れる欄と登録ボタンがある', /<input[^>]*name="friend-code"/.test(html) && html.includes('登録する'))
    check('フレンド画面：フレンドの人数と上限が出る', html.includes('3 / 50'))
    check('フレンド画面：フレンドの名前・到達階・レベルが出て、押すとプロフィールが開くボタンになっている',
      /<button[^>]*class="ranking-row friend-row"[^>]*aria-label="たろう のプロフィール"/.test(html) && html.includes('<b>12</b>階') && html.includes('Lv<b>9</b>'))
    check('フレンド画面：セーブがまだ無いフレンドは、数字の代わりに「まだ記録なし」', html.includes('しんじん') && html.includes('まだ記録なし'))
    check('フレンド画面：モンスターのアイコンも出る', html.includes('profile-icon monster variant-rare'))
    check('フレンド画面：届いた申請に「フレンドになる」「断る」がある', html.includes('届いた申請') && html.includes('はな') && html.includes('フレンドになる') && html.includes('断る'))
    check('フレンド画面：送った申請に「取り消す」がある', html.includes('返事待ち') && html.includes('じろうさん') && html.includes('取り消す'))
    check('フレンド画面：ランキングから探す入口がある', html.includes('ランキングから探す'))
    const empty = view({ data: { code: 'ABCD-EFGH', max: 50, friends: [], incoming: [], outgoing: [] } })
    check('フレンド画面：誰もいない時は案内が出て、申請の見出しは出ない', empty.includes('まだフレンドがいない') && !empty.includes('届いた申請') && !empty.includes('返事待ち'))
    const guest = view({ account: acct({ status: 'guest', name: null }), data: null })
    check('フレンド画面：ゲストには登録への案内だけ出す（コードの欄は出さない）', guest.includes('登録・ログインするとフレンドを作れる') && !guest.includes('friend-code') && !guest.includes('ABCD-EFGH'))
    check('フレンド画面：読みこみ中・失敗の表示', view({ status: 'loading', data: null }).includes('読みこみ中') && view({ status: 'error', data: null }).includes('読みこめなかった'))
    check('フレンド画面：エラーとお知らせが出る',
      view({ error: 'no_such_code' }).includes('そのフレンドコードの人は見つからなかった') && view({ notice: 'たろう とフレンドになった！' }).includes('たろう とフレンドになった！'))
    check('フレンド画面：でたらめな値が来ても、画面は壊れない', (() => {
      try {
        const odd = view({ data: { code: null, max: 'x', friends: [{ id: 5, name: null, floor: 'a', level: {}, jobId: 'constructor', icon: { sprite: '__proto__', element: 'x' } }, null, 'x'], incoming: 'x', outgoing: null } })
        return odd.includes('フレンド')
      } catch (err) {
        console.log(err)
        return false
      }
    })())
    check('フレンド画面：名前に入れたタグは、文字のまま出る', !view({ data: { ...data, friends: [card('<img src=x onerror=alert(1)>')] } }).includes('<img src=x'))

    // プロフィールのボタン
    const action = (relation, over = {}) => render(React.createElement(FriendAction, { relation, name: 'たろう', onRequest: noop, onAccept: noop, onDecline: noop, onCancel: noop, onRemove: noop, ...over }))
    check('プロフィール：まだ何もない相手には「フレンド申請する」', action('none').includes('フレンド申請する'))
    check('プロフィール：申請中の相手には「申請中」と「取り消す」', action('outgoing').includes('申請中') && action('outgoing').includes('取り消す') && !action('outgoing').includes('フレンド申請する'))
    check('プロフィール：申請が届いている相手には「フレンドになる」「断る」', action('incoming').includes('フレンドになる') && action('incoming').includes('断る'))
    check('プロフィール：フレンドには「フレンド」の印と「やめる」', action('friend').includes('フレンド') && action('friend').includes('フレンドをやめる') && !action('friend').includes('フレンド申請する'))
    check('プロフィール：ログインしていない人には、申請ボタンの代わりに案内', action(null).includes('登録・ログインするとフレンド申請できる') && !action(null).includes('<button'))
    check('プロフィール：通信中は押せない', /<button[^>]*disabled/.test(action('none', { busy: true })))
    check('プロフィール：エラーが出る', action('none', { error: 'friends_full' }).includes('フレンドがいっぱい'))
    const profData = { id: card('たろう').id, name: 'たろう', floor: 12, icon: null, profile: { jobId: 'mage', levels: {}, equipment: {}, comment: '' } }
    const prof = render(React.createElement(ProfileView, { status: 'ready', data: profData, onBack: noop, onRetry: noop, actions: React.createElement(FriendAction, { relation: 'none', name: 'たろう', onRequest: noop }) }))
    check('プロフィール：自己紹介の下にボタンが入る', prof.includes('profile-actions') && prof.includes('フレンド申請する') && prof.indexOf('profile-comment') < prof.indexOf('フレンド申請する'))

    // アカウント画面の入口
    const accountHtml = (over, props = {}) => render(React.createElement(AccountScreen, { account: acct(over), onBack: noop, ...props }))
    check('アカウント画面：ログイン中は「フレンド」の入口が出る', accountHtml({}, { onOpenFriends: noop }).includes('friend-entry') && accountHtml({}, { onOpenFriends: noop }).includes('フレンド'))
    check('アカウント画面：入口を渡さなければ出ない（今までの画面のまま）／ゲストには出ない',
      !accountHtml({}).includes('friend-entry') && !accountHtml({ status: 'guest', name: null }, { onOpenFriends: noop }).includes('friend-entry'))
    check('入口：届いた申請の数が付く（0件なら付かない）',
      render(React.createElement(FriendEntry, { onOpen: noop, incoming: 2 })).includes('申請 2件') && !render(React.createElement(FriendEntry, { onOpen: noop, incoming: 0 })).includes('申請'))
  } catch (err) {
    failCount++
    console.log('  ❌ 画面の確認で例外:', err)
  } finally {
    await vite.close()
  }
}

console.log(`\n結果: ${passCount} 件成功 / ${failCount} 件失敗`)
if (failCount > 0) process.exit(1)
