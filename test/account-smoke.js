// アカウント（登録・ログイン・セーブの同期）のスモークテスト：node test/account-smoke.js で実行
// 外部パッケージは使わない（Node標準の http と fetch だけ）。保管庫はメモリ版
// 1. 名前・パスワードの決まりとハッシュ
// 2. 保管庫の決まりごと（メモリ版。TEST_DATABASE_URL があれば PostgreSQL 版にも同じテストを流す）
// 3. API（登録・ログイン・ログアウト・セーブ・断るべきもの）
// 4. セーブのまとめ方と「どちらを使うか」の判定
// 5. 端末2台での通しの動き（登録→別の端末でログイン→食い違い→選択）
// 6. 古いセーブとの互換（アカウント経由でも、足りない項目は既定値で補われる）
// 7. パスワードを忘れた時（秘密の質問・運営の再設定コード）
import http from 'node:http'
import {
  SESSION_COOKIE, SESSION_TTL_MS, hashPassword, hashToken, isPublicId, nameKeyOf, newResetCode, normalizeAnswer, normalizeName, normalizeResetCode,
  readCookie, sessionCookie, validateAnswer, validateName, validatePassword, verifyPassword,
} from '../server/auth.js'
import { SECRET_QUESTIONS, SECRET_QUESTION_IDS } from '../src/data/secretQuestions.js'
import { MAX_BODY_BYTES, createApiHandler, validateSaveData } from '../server/api.js'
import { createMemoryStore } from '../server/memoryStore.js'
import { createPgStore } from '../server/pgStore.js'
import { createRateLimiter } from '../server/rateLimit.js'
import { createAccountApi, accountErrorText } from '../src/systems/accountApi.js'
import { ACCOUNT_META_KEY, createAccountController } from '../src/systems/accountSync.js'
import { applySaveToStorage, collectLocalSave, decideSync, hasProgress, saveHash, stableStringify, summarizeSave } from '../src/systems/cloudSave.js'
import { SAVE_PREFIX } from '../src/systems/saveStorage.js'
import { migrateItems } from '../src/systems/inventoryState.js'
import { migrateMonsters } from '../src/systems/monsterState.js'
import { migrateBestiary } from '../src/systems/bestiaryState.js'
import { createStarterEquipment } from '../src/data/starterEquipment.js'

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

// ---------- テスト用の道具 ----------
// localStorage の代わり
class FakeStorage {
  constructor() { this.map = new Map() }
  get length() { return this.map.size }
  key(i) { return [...this.map.keys()][i] ?? null }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null }
  setItem(k, v) { this.map.set(k, String(v)) }
  removeItem(k) { this.map.delete(k) }
}
const putSaveKey = (storage, name, value) => storage.setItem(SAVE_PREFIX + name, JSON.stringify(value))

// 手で進めるタイマー
function createTimers() {
  let nextId = 1
  const pending = new Map()
  return {
    setTimer: (fn) => { const id = nextId++; pending.set(id, fn); return id },
    clearTimer: (id) => pending.delete(id),
    count: () => pending.size,
    async runAll() {
      const fns = [...pending.values()]
      pending.clear()
      for (const fn of fns) await fn()
    },
  }
}

// APIをテスト用のhttpサーバーに載せる
function startServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (!req.url.startsWith('/api')) { res.writeHead(404); res.end(); return }
      req.url = req.url.slice(4) || '/' // express の app.use('/api', …) と同じく、先頭を外して渡す
      handler(req, res)
    })
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}/api` }))
  })
}

// Cookieを覚えるfetch（端末1台ぶんのブラウザ役）
function createBrowser() {
  let cookie = null
  const fetchImpl = async (url, options = {}) => {
    const headers = { ...(options.headers || {}) }
    if (cookie) headers.Cookie = cookie
    const { keepalive, credentials, ...rest } = options
    const res = await fetch(url, { ...rest, headers })
    for (const line of res.headers.getSetCookie?.() || []) {
      const value = readCookie(line.split(';')[0], SESSION_COOKIE)
      cookie = value ? `${SESSION_COOKIE}=${value}` : null
      if (/Max-Age=0/.test(line)) cookie = null
    }
    return res
  }
  return { fetchImpl, getCookie: () => cookie, setCookie: (c) => { cookie = c }, lastSetCookie: null }
}

// 端末1台（ストレージ＋ブラウザ＋進行役）
function createDevice(base, { canReload = () => true } = {}) {
  const storage = new FakeStorage()
  const browser = createBrowser()
  const timers = createTimers()
  const device = { storage, browser, timers, reloads: 0, frozen: 0 }
  device.boot = () => {
    device.controller = createAccountController({
      api: createAccountApi({ fetchImpl: browser.fetchImpl, base }),
      storage, reload: () => { device.reloads++ }, freeze: () => { device.frozen++ }, canReload,
      setTimer: timers.setTimer, clearTimer: timers.clearTimer,
    })
    return device.controller
  }
  // 起動して、起動直後の「数えない時間」を過ぎたところまで進める
  device.start = async () => {
    device.boot()
    await device.controller.start()
    await timers.runAll()
  }
  // 遊んでセーブが変わった、のまね
  device.play = (name, value) => {
    putSaveKey(storage, name, value)
    device.controller.notifyLocalWrite()
  }
  device.state = () => device.controller.getState()
  device.meta = () => JSON.parse(storage.getItem(ACCOUNT_META_KEY))
  return device
}

const raw = (base, method, path, body, headers = {}) => fetch(base + path, {
  method,
  headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
  body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
})

// 登録の時に付ける秘密の質問と答え（今までのテスト用の決まった値）
const SECRET = { secretQuestion: 'pet', secretAnswer: 'ポチ' }

// 新しく開いただけの端末のセーブ（初期装備が配られただけ）
const freshSave = () => ({ jobId: 'swordsman', items: createStarterEquipment(), checkpoints: [1], jobLevels: { swordsman: { level: 1, exp: 0 } }, shards: {}, monsters: [] })
// 遊んだ跡のあるセーブ
const playedSave = (floor = 11, level = 7) => ({
  ...freshSave(), checkpoints: [1, 6, floor].filter((f, i, a) => a.indexOf(f) === i), jobLevels: { swordsman: { level, exp: 12 } }, shards: { 1: 5 },
})
const fill = (storage, save) => { for (const [k, v] of Object.entries(save)) putSaveKey(storage, k, v) }

// ============================================================
console.log('====== 1. 名前・パスワードの決まりとハッシュ ======')
check('名前：2〜12文字はOK（日本語・英数・_-）', ['トーン', 'ab', 'たると_7391', 'A-b', '勇者123456789012'.slice(0, 12)].every((n) => validateName(n) === null))
check('名前：1文字は短すぎ', validateName('あ') === 'name_too_short')
check('名前：13文字は長すぎ', validateName('あいうえおかきくけこさしす') === 'name_too_long')
check('名前：空白・記号・絵文字は不可', ['a b', 'a@b', '<b>', 'ab🙂', 'a\nb'].every((n) => validateName(n) === 'name_bad_chars'))
check('名前：文字列でないものは不可', validateName(null) === 'name_too_short' && validateName({}) === 'name_too_short')
check('名前：前後の空白は取る・全角英数はそろえる', normalizeName('  Ｔｏｎｅ１ ') === 'Tone1')
check('名前：大文字小文字は同じ名前として扱う', nameKeyOf('Tone') === nameKeyOf('tONE'))
check('パスワード：8文字以上', validatePassword('1234567') === 'password_too_short' && validatePassword('12345678') === null)
check('パスワード：72文字まで', validatePassword('a'.repeat(72)) === null && validatePassword('a'.repeat(73)) === 'password_too_long')
check('パスワード：文字列でないものは不可', validatePassword(12345678) === 'password_too_short')
{
  const hash = await hashPassword('correct horse')
  check('ハッシュにパスワードそのものは入っていない', !hash.includes('correct') && hash.startsWith('scrypt$'))
  check('同じパスワードでも毎回違うハッシュになる（塩つき）', hash !== (await hashPassword('correct horse')))
  check('正しいパスワードは通る', await verifyPassword('correct horse', hash))
  check('違うパスワードは通らない', !(await verifyPassword('correct horsf', hash)))
  check('壊れたハッシュは通らない', !(await verifyPassword('x', 'scrypt$0$0$0$$')) && !(await verifyPassword('x', 'plain')) && !(await verifyPassword('x', null)))
}
check('Cookie：HttpOnly・SameSite=Lax・Path=/ が付く', ['HttpOnly', 'SameSite=Lax', 'Path=/'].every((a) => sessionCookie('abc').includes(a)))
check('Cookie：httpsの時だけ Secure', sessionCookie('abc', { secure: true }).includes('Secure') && !sessionCookie('abc').includes('Secure'))
check('Cookie：読み出せる', readCookie(`x=1; ${SESSION_COOKIE}=tok; y=2`, SESSION_COOKIE) === 'tok' && readCookie('x=1', SESSION_COOKIE) === null)
{
  let t = 0
  const limiter = createRateLimiter({ max: 3, windowMs: 1000, now: () => t })
  limiter.hit('a'); limiter.hit('a')
  check('回数制限：上限までは止めない', !limiter.isBlocked('a'))
  limiter.hit('a')
  check('回数制限：上限で止める（ほかの相手は止めない）', limiter.isBlocked('a') && !limiter.isBlocked('b'))
  t = 1001
  check('回数制限：時間がたてば解ける', !limiter.isBlocked('a'))
}

// ============================================================
// 保管庫の決まりごと（メモリ版と PostgreSQL 版で同じ結果になること）
async function storeContract(label, store, suffix) {
  const key = `contract_${suffix}`
  const user = await store.createUser({ name: `Contract_${suffix}`, nameKey: key, passwordHash: 'h' })
  check(`${label}：ユーザーを作れる`, user && Number.isInteger(user.id) && user.name === `Contract_${suffix}`)
  check(`${label}：同じ名前は2人作れない`, (await store.createUser({ name: 'x', nameKey: key, passwordHash: 'h' })) === null)
  check(`${label}：名前で探せる／無ければ null`, (await store.findUserByNameKey(key))?.id === user.id && (await store.findUserByNameKey(`${key}_none`)) === null)
  check(`${label}：公開IDが付いて、それで探せる（形の違うIDは null）`,
    isPublicId(user.publicId) && (await store.findUserByPublicId(user.publicId))?.id === user.id && (await store.findUserByPublicId('1')) === null && (await store.findUserByPublicId(null)) === null)
  check(`${label}：IDで探せる`, (await store.findUserById(user.id))?.passwordHash === 'h')
  const tokenHash = hashToken(`tok_${suffix}`)
  await store.createSession({ tokenHash, userId: user.id, expiresAt: Date.now() + 60_000 })
  check(`${label}：ログインの印を探せる`, (await store.findSession(tokenHash))?.userId === user.id)
  await store.extendSession(tokenHash, Date.now() + 120_000)
  check(`${label}：期限を延ばせる`, (await store.findSession(tokenHash)).expiresAt > Date.now() + 100_000)
  const expired = hashToken(`old_${suffix}`)
  await store.createSession({ tokenHash: expired, userId: user.id, expiresAt: Date.now() - 1000 })
  check(`${label}：期限切れの印は無いものとして扱う`, (await store.findSession(expired)) === null)
  await store.deleteExpiredSessions()
  await store.deleteSession(tokenHash)
  check(`${label}：印を消せる`, (await store.findSession(tokenHash)) === null)
  check(`${label}：作った時は秘密の質問も再設定コードも空`, user.secretQuestion === null && user.secretAnswerHash === null && user.resetCodeHash === null && user.resetCodeExpiresAt === null)
  const withSecret = await store.createUser({ name: `Secret_${suffix}`, nameKey: `secret_${suffix}`, passwordHash: 'h', secretQuestion: 'pet', secretAnswerHash: 'ah' })
  check(`${label}：秘密の質問つきで作れる`, withSecret.secretQuestion === 'pet' && (await store.findUserById(withSecret.id)).secretAnswerHash === 'ah')
  const expires = Date.now() + 3600_000
  const patched = await store.updateUser(withSecret.id, { passwordHash: 'h2', resetCodeHash: 'rc', resetCodeExpiresAt: expires, name: '書き変え不可', id: 999 })
  check(`${label}：決まった項目だけ書き変えられる（名前やIDは変わらない）`,
    patched.passwordHash === 'h2' && patched.resetCodeHash === 'rc' && Math.abs(patched.resetCodeExpiresAt - expires) < 5 && patched.name === `Secret_${suffix}` && patched.id === withSecret.id && patched.secretQuestion === 'pet')
  const cleared = await store.updateUser(withSecret.id, { resetCodeHash: null, resetCodeExpiresAt: null })
  check(`${label}：再設定コードを消せる・ほかの人は変わらない`, cleared.resetCodeHash === null && cleared.resetCodeExpiresAt === null && cleared.passwordHash === 'h2' && (await store.findUserById(user.id)).passwordHash === 'h')
  check(`${label}：いない人の書き変えは null`, (await store.updateUser(987654321, { passwordHash: 'x' })) === null)
  await store.createSession({ tokenHash: hashToken(`s1_${suffix}`), userId: withSecret.id, expiresAt: Date.now() + 60_000 })
  await store.createSession({ tokenHash: hashToken(`s2_${suffix}`), userId: withSecret.id, expiresAt: Date.now() + 60_000 })
  await store.createSession({ tokenHash: hashToken(`s3_${suffix}`), userId: user.id, expiresAt: Date.now() + 60_000 })
  await store.deleteSessionsForUser(withSecret.id)
  check(`${label}：その人のログインの印だけをまとめて消せる`,
    (await store.findSession(hashToken(`s1_${suffix}`))) === null && (await store.findSession(hashToken(`s2_${suffix}`))) === null && (await store.findSession(hashToken(`s3_${suffix}`)))?.userId === user.id)
  check(`${label}：セーブが無い時は null`, (await store.getSave(user.id)) === null && (await store.getSaveInfo(user.id)) === null)
  const data = { items: [{ id: 'a', n: 1.5, s: '日本語"\\' }], checkpoints: [1, 6], z: null, nested: { b: 1, a: [true, false] } }
  const first = await store.putSave(user.id, 0, data)
  check(`${label}：最初の保存は版1`, first.ok && first.rev === 1)
  check(`${label}：読むと同じ中身が返る`, stableStringify((await store.getSave(user.id)).data) === stableStringify(data))
  check(`${label}：「まだ無いはず」で2回目を書くと断られる`, (await store.putSave(user.id, 0, { a: 1 })).ok === false)
  const second = await store.putSave(user.id, 1, { a: 2 })
  check(`${label}：版が合えば上書きできて版が進む`, second.ok && second.rev === 2 && (await store.getSave(user.id)).data.a === 2)
  const stale = await store.putSave(user.id, 1, { a: 3 })
  check(`${label}：古い版を前提にした保存は断られ、今の版が返る`, stale.ok === false && stale.rev === 2 && (await store.getSave(user.id)).data.a === 2)
  const both = await Promise.all([store.putSave(user.id, 2, { a: 'x' }), store.putSave(user.id, 2, { a: 'y' })])
  check(`${label}：同時に2つ書いても通るのは片方だけ`, both.filter((r) => r.ok).length === 1 && (await store.getSaveInfo(user.id)).rev === 3)

  // ランキングの記録（ほかの人の記録があっても通るよう、このテストの2人だけを見る）
  const HIGH = 900_000_000
  const rec = (floor, level, over = {}) => ({ floor: HIGH + floor, level: HIGH + level, jobId: 'mage', icon: null, ...over })
  const mine = async (board) => (await store.listRanking(board, 1000)).filter((r) => r.userId === user.id || r.userId === withSecret.id)
  check(`${label}：記録の無い人のセーブが見つかる`, (await store.listSavesWithoutRecord(1000)).some((s) => s.userId === user.id && s.rev === 3 && s.data.a !== undefined))
  check(`${label}：記録が無ければ順位は null`, (await store.getRank('floor', user.id)) === null)
  await store.putRecord(user.id, 3, rec(7, 5, { icon: { sprite: 'ember', element: 'fire', variant: null, isBoss: false } }), 1000)
  await store.putRecord(withSecret.id, 1, rec(9, 5), 2000)
  let floors = await mine('floor')
  check(`${label}：最高到達階の深い順に並ぶ（名前・職業・アイコンつき）`,
    floors.map((r) => r.value - HIGH).join() === '9,7' && floors.map((r) => r.rank).join() === '1,2' && floors[1].name === user.name && floors[1].icon.sprite === 'ember' && floors[0].icon === null && floors[0].jobId === 'mage')
  let levels = await mine('level')
  check(`${label}：同じレベルは同じ順位で、先に達成した人が上`, levels.map((r) => r.rank).join() === '1,1' && levels[0].userId === user.id)
  check(`${label}：1人ぶんの順位は一覧と同じ`, (await store.getRank('floor', user.id)).rank === 2 && (await store.getRank('level', withSecret.id)).rank === 1)
  await store.putRecord(user.id, 2, rec(99, 99), 3000)
  check(`${label}：古い版のセーブの記録では上書きしない`, (await store.getRank('floor', user.id)).value === HIGH + 7)
  await store.putRecord(user.id, 4, rec(9, 5, { profile: { comment: 'やあ' } }), 4000)
  floors = await mine('floor')
  levels = await mine('level')
  check(`${label}：達成した時刻は、数字が変わった方だけ新しくなる`, floors[0].userId === withSecret.id && floors[1].rank === 1 && levels[0].userId === user.id)
  check(`${label}：ランキングの行に公開IDが付く`, floors[0].id === withSecret.publicId)
  check(`${label}：プロフィールの控えが読める／無ければ null`, (await store.getProfile(user.id)).profile.comment === 'やあ' && (await store.getProfile(user.id)).floor === HIGH + 9 && (await store.getProfile(987654321)) === null)
  check(`${label}：人数を絞れる`, (await store.listRanking('floor', 1)).length === 1)
  check(`${label}：記録ができたら「記録の無い人」から外れる`, !(await store.listSavesWithoutRecord(1000)).some((s) => s.userId === user.id))
}

console.log('\n====== 2. 保管庫の決まりごと ======')
await storeContract('メモリ', createMemoryStore(), 'mem')
if (process.env.TEST_DATABASE_URL) {
  const { default: pg } = await import('pg')
  const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 3 })
  const pgStore = createPgStore(pool)
  await pgStore.init()
  await pgStore.init() // 2回流しても壊れない（表は「無ければ作る」）
  const suffix = `t${Date.now()}`
  await storeContract('PostgreSQL', pgStore, suffix)
  await pool.query('DELETE FROM th2_users WHERE name_key = ANY($1)', [[`contract_${suffix}`, `secret_${suffix}`]]) // テストで作った分だけ消す
  await pgStore.close()
} else {
  console.log('  （PostgreSQL 版は TEST_DATABASE_URL が無いので流していない）')
}

// ============================================================
console.log('\n====== 3. API ======')
{
  let clock = 1_700_000_000_000
  const store = createMemoryStore({ now: () => clock })
  let available = true
  const errors = []
  const handler = createApiHandler({ getStore: () => (available ? store : null), now: () => clock, log: { error: (...a) => errors.push(a) } })
  const { server, base } = await startServer(handler)
  const jsonOf = async (res) => (res.headers.get('content-type')?.includes('json') ? res.json() : null)

  // --- 登録 ---
  let res = await raw(base, 'POST', '/register', { name: 'トーン', password: 'password123', ...SECRET })
  let body = await jsonOf(res)
  const setCookie = res.headers.getSetCookie()[0] || ''
  const cookie = setCookie.split(';')[0]
  check('登録できる（201・名前が返る・セーブはまだ無い）', res.status === 201 && body.user.name === 'トーン' && body.save === null)
  check('登録するとログインの印（Cookie）が付く', setCookie.startsWith(`${SESSION_COOKIE}=`) && setCookie.includes('HttpOnly') && !setCookie.includes('Secure'))
  check('応答にパスワードやハッシュは入っていない', !JSON.stringify(body).includes('password') && !JSON.stringify(body).includes('scrypt'))
  check('保管庫にパスワードそのものは無い', !(await store.findUserByNameKey(nameKeyOf('トーン'))).passwordHash.includes('password123'))
  res = await raw(base, 'POST', '/register', { name: 'Proxy', password: 'password123', ...SECRET }, { 'X-Forwarded-Proto': 'https' })
  check('httpsで来た時は Cookie に Secure が付く', (res.headers.getSetCookie()[0] || '').includes('Secure'))
  res = await raw(base, 'POST', '/register', { name: 'ﾄｰﾝ', password: 'password123', ...SECRET })
  check('同じ名前（半角カナ違い）は登録できない（409）', res.status === 409 && (await jsonOf(res)).error === 'name_taken')
  res = await raw(base, 'POST', '/register', { name: 'PROXY', password: 'password123', ...SECRET })
  check('同じ名前（大文字小文字違い）は登録できない', res.status === 409)
  res = await raw(base, 'POST', '/register', { name: 'a', password: 'password123', ...SECRET })
  check('短い名前は断る（400）', res.status === 400 && (await jsonOf(res)).error === 'name_too_short')
  res = await raw(base, 'POST', '/register', { name: 'okname', password: 'short', ...SECRET })
  check('短いパスワードは断る（400）', res.status === 400 && (await jsonOf(res)).error === 'password_too_short')
  res = await raw(base, 'POST', '/register', { name: 'okname', ...SECRET })
  check('パスワード無しは断る', res.status === 400)

  // --- ログイン ---
  res = await raw(base, 'POST', '/login', { name: 'トーン', password: 'password123' })
  body = await jsonOf(res)
  check('ログインできる', res.status === 200 && body.user.name === 'トーン' && res.headers.getSetCookie().length === 1)
  res = await raw(base, 'POST', '/login', { name: 'トーン', password: 'wrong-password' })
  const wrongPw = await jsonOf(res)
  res = await raw(base, 'POST', '/login', { name: 'だれもいない', password: 'password123' })
  const noUser = await jsonOf(res)
  check('パスワード違いも、名前が無いのも、同じ答え（401 bad_credentials）', res.status === 401 && wrongPw.error === 'bad_credentials' && noUser.error === 'bad_credentials')
  res = await raw(base, 'POST', '/login', { name: { $ne: null }, password: ['x'] })
  check('変な形の入力でも落ちずに 401', res.status === 401)

  // --- ログイン中の確認 ---
  res = await raw(base, 'GET', '/me', undefined, { Cookie: cookie })
  check('/me：ログイン中なら名前が返る', res.status === 200 && (await jsonOf(res)).user.name === 'トーン')
  res = await raw(base, 'GET', '/me')
  check('/me：印が無ければ 401', res.status === 401)
  res = await raw(base, 'GET', '/me', undefined, { Cookie: `${SESSION_COOKIE}=detarame-token` })
  check('/me：でたらめな印は 401 で、Cookie を消す指示が付く', res.status === 401 && /Max-Age=0/.test(res.headers.getSetCookie()[0] || ''))

  // --- セーブ ---
  res = await raw(base, 'GET', '/save', undefined, { Cookie: cookie })
  check('セーブがまだ無い時は 404', res.status === 404)
  res = await raw(base, 'PUT', '/save', { baseRev: 0, data: { checkpoints: [1, 6] } })
  check('ログインしていないと保存できない（401）', res.status === 401)
  res = await raw(base, 'PUT', '/save', { baseRev: 0, data: { checkpoints: [1, 6] } }, { Cookie: cookie })
  body = await jsonOf(res)
  check('保存できる（版1）', res.status === 200 && body.rev === 1 && Number.isFinite(body.updatedAt))
  res = await raw(base, 'GET', '/save', undefined, { Cookie: cookie })
  body = await jsonOf(res)
  check('読むと同じ中身が返る', res.status === 200 && body.rev === 1 && body.data.checkpoints.join() === '1,6')
  res = await raw(base, 'GET', '/me', undefined, { Cookie: cookie })
  check('/me にセーブの版が出る', (await jsonOf(res)).save.rev === 1)
  res = await raw(base, 'PUT', '/save', { baseRev: 0, data: { checkpoints: [1] } }, { Cookie: cookie })
  body = await jsonOf(res)
  check('古い版を前提にした保存は 409 で、今の版が返る', res.status === 409 && body.error === 'conflict' && body.rev === 1)
  res = await raw(base, 'PUT', '/save', { baseRev: 1, data: { checkpoints: [1, 6, 11] } }, { Cookie: cookie })
  check('版が合えば上書きできる（版2）', res.status === 200 && (await jsonOf(res)).rev === 2)
  for (const bad of [null, [], 'text', {}, { 'bad key!': 1 }, { '../x': 1 }]) {
    res = await raw(base, 'PUT', '/save', { baseRev: 2, data: bad }, { Cookie: cookie })
    if (res.status !== 400) check(`形のおかしいセーブは断る：${JSON.stringify(bad)}`, false, `実際: ${res.status}`)
  }
  check('形のおかしいセーブは断る（入れ物でない・空・キー名が変）', validateSaveData({ a: 1 }) && !validateSaveData({}) && !validateSaveData([1]) && !validateSaveData({ 'a b': 1 }))
  res = await raw(base, 'PUT', '/save', { baseRev: -1, data: { a: 1 } }, { Cookie: cookie })
  check('版の値がおかしい保存は断る', res.status === 400)
  // ほかの人のセーブは見えない
  res = await raw(base, 'POST', '/login', { name: 'Proxy', password: 'password123' })
  const otherCookie = res.headers.getSetCookie()[0].split(';')[0]
  res = await raw(base, 'GET', '/save', undefined, { Cookie: otherCookie })
  check('ほかの人のセーブは読めない（自分の分は無いので 404）', res.status === 404)
  res = await raw(base, 'PUT', '/save', { baseRev: 0, data: { mine: true } }, { Cookie: otherCookie })
  res = await raw(base, 'GET', '/save', undefined, { Cookie: cookie })
  check('ほかの人が保存しても自分のセーブは変わらない', (await jsonOf(res)).data.checkpoints.join() === '1,6,11')

  // --- 断るべきもの ---
  res = await raw(base, 'POST', '/login', 'name=a&password=b', { 'Content-Type': 'application/x-www-form-urlencoded' })
  check('JSON以外の書きこみは断る（415）', res.status === 415)
  res = await raw(base, 'POST', '/login', '{こわれたJSON')
  check('壊れたJSONは断る（400）', res.status === 400)
  res = await raw(base, 'POST', '/login', '[1,2]')
  check('入れ物でないJSONは断る（400）', res.status === 400)
  res = await raw(base, 'POST', '/login', { name: 'トーン', password: 'password123' }, { Origin: 'https://evil.example' })
  check('よそのサイトからの書きこみは断る（403）', res.status === 403 && res.headers.getSetCookie().length === 0)
  res = await raw(base, 'POST', '/login', { name: 'トーン', password: 'password123' }, { Origin: base.replace('/api', '') })
  check('同じサイトからの書きこみは通る', res.status === 200)
  res = await raw(base, 'PUT', '/save', { baseRev: 2, data: { big: 'x'.repeat(MAX_BODY_BYTES) } }, { Cookie: cookie }).catch(() => ({ status: 413 }))
  check('大きすぎるセーブは断る（413）', res.status === 413)
  res = await raw(base, 'GET', '/nothing')
  check('知らない道は 404', res.status === 404)
  res = await raw(base, 'DELETE', '/save', undefined, { Cookie: cookie })
  check('用意していない操作は 404', res.status === 404)

  // --- 期限 ---
  clock += 31 * 24 * 60 * 60 * 1000
  res = await raw(base, 'GET', '/me', undefined, { Cookie: cookie })
  check('31日後に開くと、ログインの期限が延びる（Cookie が付け直される）', res.status === 200 && res.headers.getSetCookie().length === 1)
  clock += 80 * 24 * 60 * 60 * 1000
  res = await raw(base, 'GET', '/me', undefined, { Cookie: cookie })
  check('延びたので、さらに80日後もログインしたまま', res.status === 200)
  clock += SESSION_TTL_MS + 1000
  res = await raw(base, 'GET', '/me', undefined, { Cookie: cookie })
  check('90日あけると期限切れ（401）', res.status === 401)

  // --- ログアウト ---
  res = await raw(base, 'POST', '/login', { name: 'トーン', password: 'password123' })
  const c2 = res.headers.getSetCookie()[0].split(';')[0]
  res = await raw(base, 'POST', '/logout', undefined, { Cookie: c2 })
  check('ログアウトできる（204・Cookie を消す指示）', res.status === 204 && /Max-Age=0/.test(res.headers.getSetCookie()[0] || ''))
  res = await raw(base, 'GET', '/me', undefined, { Cookie: c2 })
  check('ログアウト後は、古い印を持っていても 401', res.status === 401)

  // --- 回数制限 ---
  let last = null
  for (let i = 0; i < 9; i++) last = await raw(base, 'POST', '/login', { name: 'トーン', password: `wrong-${i}` })
  check('同じ名前で失敗が続くと止まる（429）', last.status === 429)
  res = await raw(base, 'POST', '/login', { name: 'トーン', password: 'password123' })
  check('止まっている間は正しいパスワードでも入れない', res.status === 429)
  res = await raw(base, 'POST', '/login', { name: 'Proxy', password: 'password123' })
  check('ほかの名前は止まらない', res.status === 200)
  clock += 16 * 60 * 1000
  res = await raw(base, 'POST', '/login', { name: 'トーン', password: 'password123' })
  check('15分たてばまた入れる', res.status === 200)
  for (let i = 0; i < 12; i++) last = await raw(base, 'POST', '/register', { name: `bulk${i}`, password: 'password123', ...SECRET })
  check('登録の連打も止まる（429）', last.status === 429)

  // --- 保管庫が無い・不調 ---
  available = false
  res = await raw(base, 'GET', '/me', undefined, { Cookie: cookie })
  check('保管庫が無い時は「準備中」（503）', res.status === 503 && (await jsonOf(res)).error === 'accounts_unavailable')
  res = await raw(base, 'POST', '/register', { name: 'later', password: 'password123', ...SECRET })
  check('準備中は登録も 503', res.status === 503)
  available = true
  const realFind = store.findSession
  store.findSession = async () => { throw new Error('db down: secret-connection-string') }
  res = await raw(base, 'GET', '/me', undefined, { Cookie: cookie })
  body = await jsonOf(res)
  check('保管庫の不調は 500 で、中身は外に出さない', res.status === 500 && body.error === 'server_error' && !JSON.stringify(body).includes('secret') && errors.length === 1)
  store.findSession = realFind
  server.close()
}

// ============================================================
console.log('\n====== 4. セーブのまとめ方と判定 ======')
{
  const storage = new FakeStorage()
  fill(storage, playedSave())
  storage.setItem('other-app', 'x')
  storage.setItem(ACCOUNT_META_KEY, '{"name":"a"}')
  storage.setItem(`${SAVE_PREFIX}broken`, '{こわれ')
  const collected = collectLocalSave(storage)
  check('端末のセーブだけを集める（ほかのキー・覚え書き・壊れた値は入らない）',
    Object.keys(collected).sort().join() === 'checkpoints,items,jobId,jobLevels,monsters,shards')
  const target = new FakeStorage()
  target.setItem('other-app', 'keep')
  putSaveKey(target, 'bestiary', { old: 1 })
  applySaveToStorage(target, collected)
  check('書き戻すと同じ中身になる', saveHash(collectLocalSave(target)) === saveHash(collected))
  check('書き戻す時、前のセーブは残らない・ほかのキーは消さない', target.getItem(`${SAVE_PREFIX}bestiary`) === null && target.getItem('other-app') === 'keep')
  {
    // 途中で書けなくなった時は元に戻す
    const small = new FakeStorage()
    fill(small, playedSave(6, 3))
    small.setItem('other-app', 'keep')
    const before = saveHash(collectLocalSave(small))
    const realSet = small.setItem.bind(small)
    let writes = 0
    small.setItem = (k, v) => { if (k.startsWith(SAVE_PREFIX) && ++writes === 3) throw new Error('QuotaExceededError'); realSet(k, v) }
    let threw = false
    try { applySaveToStorage(small, playedSave(21, 9)) } catch { threw = true }
    small.setItem = realSet
    check('書き戻しの途中で端末に書けなくなったら、元のセーブに戻す（半端に残さない）',
      threw && saveHash(collectLocalSave(small)) === before && small.getItem('other-app') === 'keep')
  }
  check('指紋：キーの並び順が違っても同じ', saveHash({ a: 1, b: [1, { x: 1, y: 2 }] }) === saveHash({ b: [1, { y: 2, x: 1 }], a: 1 }))
  check('指紋：中身が違えば違う', saveHash({ a: 1 }) !== saveHash({ a: 2 }) && saveHash({ a: [1, 2] }) !== saveHash({ a: [2, 1] }))
  const s = summarizeSave(playedSave(16, 9))
  check('要約：到達チェックポイント・職業レベル・装備の数', s.deepestFloor === 16 && s.topJobLevel === 9 && s.itemCount === createStarterEquipment().length && s.monsterCount === 0)
  check('要約：空や壊れた形でも落ちない', summarizeSave(null).deepestFloor === 1 && summarizeSave({ checkpoints: 'x', jobLevels: 3, items: {} }).itemCount === 0)
  check('開いただけの端末は「遊んだ跡なし」', !hasProgress(freshSave()) && !hasProgress({}))
  check('遊んだ端末は「跡あり」（階・レベル・経験値・欠片・仲間・図鑑のどれか）',
    hasProgress(playedSave()) && hasProgress({ jobLevels: { mage: { level: 1, exp: 3 } } }) && hasProgress({ shards: { 2: 1 } })
    && hasProgress({ monsters: [{}] }) && hasProgress({ bestiary: { ember: { seen: 2, defeated: 1, recruited: 0 } } }))
  const d = (serverRev, meta, localHasProgress = true) => decideSync({ serverRev, meta, localHasProgress })
  check('判定：初めて・アカウントが空 → 端末のセーブを置く', d(0, null) === 'upload' && d(null, null, false) === 'upload')
  check('判定：初めて・端末が新品 → アカウントのセーブを読む', d(3, null, false) === 'download')
  check('判定：初めて・両方に進み具合 → 選んでもらう', d(3, null, true) === 'conflict')
  check('判定：前回から変化なし → 何もしない', d(3, { rev: 3, dirty: false }) === 'none')
  check('判定：この端末だけ進めた → 保存', d(3, { rev: 3, dirty: true }) === 'upload')
  check('判定：別の端末だけ進めた → 読みこむ', d(5, { rev: 3, dirty: false }) === 'download')
  check('判定：両方で進めた → 選んでもらう', d(5, { rev: 3, dirty: true }) === 'conflict')
  check('判定：アカウント側が空になっていた → 端末のものを置き直す', d(0, { rev: 3, dirty: false }) === 'upload')
  check('エラーの文：知らないコードでも文が出る', accountErrorText('name_taken').includes('使われている') && accountErrorText('???').length > 0)
}

// ============================================================
console.log('\n====== 5. 端末2台での通しの動き ======')
{
  const store = createMemoryStore()
  let available = true
  const handler = createApiHandler({ getStore: () => (available ? store : null), log: { error() {} } })
  const { server, base } = await startServer(handler)

  // --- 端末A：遊んだあとで登録 ---
  const A = createDevice(base)
  fill(A.storage, playedSave(11, 7))
  await A.start()
  check('A：起動するとゲスト', A.state().status === 'guest')
  let result = await A.controller.register('たると', 'short', 'pet', 'ポチ')
  check('A：短いパスワードは登録できず、理由が分かる', !result.ok && A.state().error === 'password_too_short' && A.state().status === 'guest')
  result = await A.controller.register('たると', 'password123', 'pet', 'ポチ')
  check('A：登録できて、今のセーブがアカウントに保存される', result.ok && A.state().status === 'loggedIn' && A.state().name === 'たると' && A.state().sync === 'saved')
  check('A：端末のセーブはそのまま・開き直しもしない', A.reloads === 0 && summarizeSave(collectLocalSave(A.storage)).deepestFloor === 11)
  check('A：覚え書きは 版1・変更なし', A.meta().rev === 1 && A.meta().dirty === false && A.meta().name === 'たると')
  check('A：端末にパスワードは残っていない', ![...A.storage.map.values()].some((v) => v.includes('password123')))

  // --- 端末B：新品でログイン → アカウントのセーブで始まる ---
  const B = createDevice(base)
  fill(B.storage, freshSave())
  await B.start()
  result = await B.controller.login('たると', 'wrong-password')
  check('B：パスワード違いは入れない', !result.ok && B.state().error === 'bad_credentials')
  result = await B.controller.login('たると', 'password123')
  check('B：新品の端末でログインすると、アカウントのセーブを読みこんで開き直す', result.ok && B.reloads === 1 && B.frozen === 1)
  check('B：端末のセーブがAと同じ中身になった', saveHash(collectLocalSave(B.storage)) === saveHash(collectLocalSave(A.storage)))
  await B.start() // 開き直し後
  check('B：開き直したあともログインしたまま・変更なし', B.state().status === 'loggedIn' && B.state().sync === 'saved' && B.reloads === 1)

  // --- Aで遊ぶ → 自動保存 → Bが読みこむ ---
  A.play('checkpoints', [1, 6, 11, 16])
  check('A：遊ぶと「変更あり」と覚える・すぐには送らず少し待つ', A.meta().dirty === true && A.timers.count() === 1 && A.meta().rev === 1)
  A.play('shards', { 1: 9 })
  check('A：続けて変わっても、待っている保存は1つ', A.timers.count() === 1)
  await A.timers.runAll()
  check('A：待ったあと保存されて 版2・変更なしに戻る', A.meta().rev === 2 && A.meta().dirty === false && A.state().sync === 'saved')
  await B.start()
  check('B：次に開くと、Aで進めた分を読みこむ（自分に未保存の変更が無いので聞かれない）',
    B.reloads === 2 && summarizeSave(collectLocalSave(B.storage)).deepestFloor === 16 && B.meta().rev === 2)
  await B.start()

  // --- 両方で進めた → 選んでもらう ---
  B.play('checkpoints', [1, 6, 11, 16, 21])
  await B.timers.runAll() // Bが先に保存（版3）
  check('B：Bで進めて保存（版3）', B.meta().rev === 3)
  A.play('jobLevels', { swordsman: { level: 12, exp: 0 } })
  await A.timers.runAll() // Aは版2を前提に保存しようとして断られる
  check('A：別の端末が先に保存していたら上書きせず、選ぶ画面になる', A.state().sync === 'conflict' && A.state().conflict.server.deepestFloor === 21 && A.state().conflict.local.topJobLevel === 12)
  check('A：アカウント側はBのセーブのまま', (await store.getSave(1)).data.checkpoints.join() === '1,6,11,16,21')
  A.play('shards', { 1: 20 })
  check('A：選ぶまでは自動保存を止める（端末の中には保存され続ける）', A.timers.count() === 0 && A.meta().dirty === true)
  A.controller.hideConflict()
  check('A：「あとで決める」で画面を閉じられる', A.state().conflictHidden === true && A.state().sync === 'conflict')
  await A.start() // 開き直しても
  check('A：次に開いた時も、勝手に上書きせずもう一度聞く', A.state().sync === 'conflict' && A.state().conflictHidden === false && A.reloads === 0)
  await A.controller.resolveConflict('local')
  check('A：「この端末のセーブ」を選ぶと、アカウントが上書きされる（版4）', A.state().sync === 'saved' && A.meta().rev === 4 && (await store.getSave(1)).data.jobLevels.swordsman.level === 12)

  B.play('monsters', [{ id: 'm1' }])
  await B.timers.runAll()
  check('B：今度はBが食い違う', B.state().sync === 'conflict')
  await B.controller.resolveConflict('server')
  check('B：「アカウントのセーブ」を選ぶと、端末が入れ替わって開き直す', B.reloads === 3 && collectLocalSave(B.storage).jobLevels.swordsman.level === 12 && collectLocalSave(B.storage).monsters.length === 0)
  check('B：覚え書きは 版4・変更なし', B.meta().rev === 4 && B.meta().dirty === false)

  // --- 探索中は勝手に開き直さない ---
  let inDungeon = true
  const C = createDevice(base, { canReload: () => !inDungeon })
  C.browser.setCookie(A.browser.getCookie())
  fill(C.storage, collectLocalSave(B.storage))
  C.storage.setItem(ACCOUNT_META_KEY, JSON.stringify({ name: 'たると', rev: 3, dirty: false })) // 版3のまま置いていかれた端末
  await C.start()
  // 中身が同じなら選ぶまでもなく合わせる（Bの入れ替え後と同じ中身なので）
  check('C：探索中は開き直さない（中身が同じなら黙って合わせる）', C.reloads === 0 && C.state().sync === 'saved' && C.meta().rev === 4)
  A.play('checkpoints', [1, 6, 11, 16, 21, 26])
  await A.timers.runAll() // 版5
  C.controller.stop()
  await C.start()
  check('C：探索中に別の端末のセーブが進んでいたら、開き直さずに選ぶ画面を用意する', C.reloads === 0 && C.state().sync === 'conflict')
  inDungeon = false
  await C.controller.resolveConflict('server')
  check('C：拠点で「アカウントのセーブ」を選ぶと読みこむ', C.reloads === 1 && C.meta().rev === 5)

  // --- 起動直後の自動の書き直しは「変更」に数えない ---
  const D = createDevice(base)
  D.browser.setCookie(A.browser.getCookie())
  fill(D.storage, collectLocalSave(A.storage))
  D.storage.setItem(ACCOUNT_META_KEY, JSON.stringify({ name: 'たると', rev: 5, dirty: false }))
  D.boot()
  const starting = D.controller.start()
  D.play('items', migrateItems(collectLocalSave(D.storage).items)) // 起動直後の補正のまね（数えない時間のうち）
  await starting
  check('D：起動直後の補正の書き直しは「変更あり」にしない', D.meta().dirty === false && D.state().sync === 'saved')
  await D.timers.runAll()
  D.play('shards', { 1: 30 })
  check('D：そのあと遊んだ分は「変更あり」', D.meta().dirty === true)
  await D.timers.runAll()
  check('D：保存されて版6', D.meta().rev === 6)

  // --- ログアウト ---
  A.controller.stop()
  await A.start() // Aは版5のまま・変更なし → Dの版6を読みこむ
  await A.start()
  A.play('shards', { 1: 31 })
  const reloadsBeforeLogout = A.reloads
  result = await A.controller.logout()
  check('A：ログアウトの前に未保存ぶんを保存する', result.ok && (await store.getSave(1)).data.shards[1] === 31)
  check('A：ログアウトするとゲストに戻る・端末のセーブは残る・覚え書きは消える', A.state().status === 'guest' && collectLocalSave(A.storage).shards[1] === 31 && A.storage.getItem(ACCOUNT_META_KEY) === null)
  check('A：ログアウト後は印が無い', A.browser.getCookie() === null)
  A.play('shards', { 1: 32 })
  check('A：ゲストの間は保存しに行かない', A.timers.count() === 0)
  putSaveKey(A.storage, 'shards', { 1: 31 }) // 元に戻す
  result = await A.controller.login('たると', 'password123')
  check('A：中身が同じままログインし直しても、選ぶ画面は出ない・開き直しもしない', result.ok && A.state().sync === 'saved' && A.reloads === reloadsBeforeLogout, `sync=${A.state().sync} reloads=${A.reloads}`)

  // --- 別のアカウントで同じ端末にログイン ---
  await A.controller.logout()
  result = await A.controller.register('たると', 'password123', 'pet', 'ポチ')
  check('A：同じ名前では登録できず、理由が分かる', !result.ok && A.state().error === 'name_taken')
  result = await A.controller.register('べつじん', 'password456', 'pet', 'ポチ')
  check('A：別の名前で登録すると、今の端末のセーブがその人のセーブになる', result.ok && A.meta().name === 'べつじん' && A.meta().rev === 1)
  await A.controller.logout()
  A.play('checkpoints', [1])
  putSaveKey(A.storage, 'jobLevels', { swordsman: { level: 2, exp: 0 } })
  result = await A.controller.login('たると', 'password123')
  check('A：違うセーブを持ったまま別のアカウントに入ると、選ぶ画面になる', result.ok && A.state().sync === 'conflict')
  await A.controller.resolveConflict('server')

  // --- ログインが切れた／通信できない／準備中 ---
  const E = createDevice(base)
  fill(E.storage, freshSave())
  await E.start()
  await E.controller.login('たると', 'password123')
  await E.start()
  await raw(base, 'POST', '/logout', undefined, { Cookie: E.browser.getCookie() }) // サーバー側だけ切る
  E.play('shards', { 1: 99 })
  await E.timers.runAll()
  check('E：ログインが切れていたらゲストに戻り、理由が分かる', E.state().status === 'guest' && E.state().error === 'not_logged_in')
  check('E：端末のセーブは残り、「変更あり」も覚えたまま', collectLocalSave(E.storage).shards[1] === 99 && E.meta().dirty === true)
  E.play('shards', { 1: 100 })
  result = await E.controller.login('たると', 'password123')
  check('E：切れている間に遊んだ分は、入り直した時に保存される（ほかの端末が進めていなければ）',
    result.ok && E.state().sync === 'saved' && E.reloads === 1 && (await store.getSave(1)).data.shards[1] === 100, `sync=${E.state().sync}`)
  // もう一度切って、その間にほかの端末（B）が進めた場合
  await raw(base, 'POST', '/logout', undefined, { Cookie: E.browser.getCookie() })
  E.play('shards', { 1: 101 })
  await E.timers.runAll()
  B.controller.stop()
  await B.start()
  await B.start()
  B.play('shards', { 1: 555 })
  await B.timers.runAll()
  result = await E.controller.login('たると', 'password123')
  check('E：切れている間に自分もほかの端末も進めていたら、黙って上書きせず選ぶ画面になる',
    result.ok && E.state().sync === 'conflict' && (await store.getSave(1)).data.shards[1] === 555, `sync=${E.state().sync}`)

  available = false
  const F = createDevice(base)
  await F.start()
  check('F：サーバーが準備中なら「使えない」になるだけ（ゲームは端末内セーブで動く）', F.state().status === 'unavailable' && F.state().error === null)
  const G = createDevice('http://127.0.0.1:1/api') // つながらない宛先
  G.boot()
  await G.controller.start()
  check('G：通信できない時も落ちない・あとでやり直す予定が入る', G.state().status === 'unavailable' && G.state().error === 'network' && G.timers.count() >= 1)
  available = true

  // 端末に書けない時は、読みこみを取りやめて開き直さない
  const Full = createDevice(base)
  fill(Full.storage, freshSave())
  await Full.start()
  const fullSet = Full.storage.setItem.bind(Full.storage)
  let fullWrites = 0
  Full.storage.setItem = (k, v) => { if (k.startsWith(SAVE_PREFIX) && ++fullWrites === 2) throw new Error('QuotaExceededError'); fullSet(k, v) }
  const beforeFull = saveHash(collectLocalSave(Full.storage))
  await Full.controller.login('たると', 'password123')
  Full.storage.setItem = fullSet
  check('Full：端末に書きこめない時は、読みこみをやめて元のセーブのまま・開き直さない',
    Full.reloads === 0 && Full.state().sync === 'error' && Full.state().error === 'device_full' && saveHash(collectLocalSave(Full.storage)) === beforeFull)

  // 通信できない間の保存は、やり直しの予定に回る
  const H = createDevice(base)
  fill(H.storage, freshSave())
  await H.start()
  await H.controller.register('オフライン', 'password123', 'pet', 'ポチ')
  available = false
  H.play('shards', { 1: 1 })
  await H.timers.runAll()
  check('H：保存できなかったら「保存できていない」になり、やり直しの予定が入る', H.state().sync === 'error' && H.timers.count() === 1 && H.meta().dirty === true)
  available = true
  await H.timers.runAll()
  check('H：やり直しで保存される', H.state().sync === 'saved' && H.meta().dirty === false && (await store.getSave((await store.findUserByNameKey(nameKeyOf('オフライン'))).id)).data.shards[1] === 1)

  server.close()
}

// ============================================================
console.log('\n====== 6. 古いセーブとの互換 ======')
{
  const store = createMemoryStore()
  const { server, base } = await startServer(createApiHandler({ getStore: () => store, log: { error() {} } }))
  // 昔の形のセーブ（+値・合成経験値・エンチャント配列・種族ID・図鑑が無い頃）を持った端末で登録する
  const oldSave = {
    jobId: 'swordsman',
    items: [{ id: 'old-1', slot: 'weapon', name: 'むかしの剣', weaponType: 'sword', rarity: 'common', atk: 5, skills: [] }],
    monsters: [{ id: 'mon-1', name: 'ヒノコ', sprite: 'ember', element: 'fire', level: 3 }],
    checkpoints: [1, 6],
    jobLevels: { swordsman: { level: 4, exp: 10 } },
  }
  const Old = createDevice(base)
  fill(Old.storage, oldSave)
  await Old.start()
  await Old.controller.register('むかしの人', 'password123', 'pet', 'ポチ')
  check('古い形のセーブも、そのままアカウントに保存できる', stableStringify((await store.getSave(1)).data) === stableStringify(oldSave))
  const New = createDevice(base)
  fill(New.storage, freshSave())
  await New.start()
  await New.controller.login('むかしの人', 'password123')
  const loaded = collectLocalSave(New.storage)
  check('別の端末に読みこんでも中身は同じ（サーバーは形に手を加えない）', stableStringify(loaded) === stableStringify(oldSave))
  const items = migrateItems(loaded.items)
  check('読みこんだあと、装備の足りない項目は既定値で補われる（今までの補正がそのまま効く）',
    items.length === 1 && items[0].id === 'old-1' && items[0].plus === 0 && Array.isArray(items[0].enchants))
  const monsters = migrateMonsters(loaded.monsters)
  check('仲間も今までの補正で読める', monsters.length === 1 && monsters[0].id === 'mon-1')
  check('図鑑が無かった頃のセーブは、空の図鑑から始まる', Object.keys(migrateBestiary(loaded.bestiary)).length === 0)
  check('登録しない人（ゲスト）の端末には、覚え書きも何も増えない', (() => {
    const guest = new FakeStorage()
    fill(guest, oldSave)
    return guest.getItem(ACCOUNT_META_KEY) === null && Object.keys(collectLocalSave(guest)).length === 5
  })())
  server.close()
}

// ============================================================
console.log('\n====== 7. パスワードを忘れた時（秘密の質問・再設定コード） ======')
{
  check('答えのそろえ方：全角半角・大文字小文字・空白・カタカナひらがなの違いは無視', normalizeAnswer('  ポ チ　ﾀﾛｳ ABC ') === 'ぽちたろうabc')
  check('答え：空は不可・40文字まで', validateAnswer('   ') === 'answer_required' && validateAnswer(null) === 'answer_required' && validateAnswer('あ') === null && validateAnswer('あ'.repeat(41)) === 'answer_too_long')
  const sample = newResetCode()
  check('再設定コード：5文字-5文字で、見間違えやすい文字（0・O・1・I）を使わない', /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(sample) && sample !== newResetCode())
  check('再設定コード：小文字・ハイフン無し・全角で打っても同じ', normalizeResetCode('abcde fghjk') === 'ABCDEFGHJK' && normalizeResetCode('ＡＢＣＤＥ－ＦＧＨＪＫ') === 'ABCDEFGHJK')
  check('質問の一覧：6種類で、IDは英数字', SECRET_QUESTION_IDS.length === 6 && SECRET_QUESTION_IDS.every((id) => /^[a-z]+$/.test(id) && SECRET_QUESTIONS[id].endsWith('？')))

  let clock = 1_800_000_000_000
  const store = createMemoryStore({ now: () => clock })
  const logs = []
  const handler = createApiHandler({
    getStore: () => store, now: () => clock, log: { error() {}, log: (...a) => logs.push(a.join(' ')) },
    adminNameKeys: () => new Set([nameKeyOf('うんえい')]), fakeSeed: 'test-seed',
  })
  const { server, base } = await startServer(handler)
  const jsonOf = async (res) => (res.headers.get('content-type')?.includes('json') ? res.json() : null)
  const cookieOf = (res) => (res.headers.getSetCookie()[0] || '').split(';')[0]

  // --- 登録の時に質問と答えが要る ---
  let res = await raw(base, 'POST', '/register', { name: 'プレイヤー', password: 'password123' })
  check('秘密の質問なしでは登録できない（400）', res.status === 400 && (await jsonOf(res)).error === 'secret_required')
  res = await raw(base, 'POST', '/register', { name: 'プレイヤー', password: 'password123', secretQuestion: 'じぶんで書いた質問', secretAnswer: 'x' })
  check('一覧に無い質問では登録できない', res.status === 400 && (await jsonOf(res)).error === 'secret_required')
  res = await raw(base, 'POST', '/register', { name: 'プレイヤー', password: 'password123', secretQuestion: 'pet', secretAnswer: '  ' })
  check('答えが空では登録できない', res.status === 400 && (await jsonOf(res)).error === 'answer_required')
  res = await raw(base, 'POST', '/register', { name: 'プレイヤー', password: 'password123', secretQuestion: 'game', secretAnswer: 'ドラゴン クエスト' })
  let body = await jsonOf(res)
  const playerCookie = cookieOf(res)
  check('質問と答えつきで登録できる・設定済みと返る', res.status === 201 && body.user.hasSecret === true && body.user.secretQuestion === 'game' && body.user.admin === undefined)
  const playerRow = await store.findUserByNameKey(nameKeyOf('プレイヤー'))
  check('答えそのものは保存しない（ハッシュだけ）・応答にも出ない', playerRow.secretAnswerHash.startsWith('scrypt$') && !playerRow.secretAnswerHash.includes('どらごん') && !JSON.stringify(body).includes('ドラゴン'))
  await raw(base, 'PUT', '/save', { baseRev: 0, data: { checkpoints: [1, 6] } }, { Cookie: playerCookie })

  // --- 質問を見る ---
  res = await raw(base, 'POST', '/recover/question', { name: 'プレイヤー' })
  check('名前を入れると、その人が選んだ質問が返る', res.status === 200 && (await jsonOf(res)).question === 'game')
  res = await raw(base, 'POST', '/recover/question', { name: 'だれもいない' })
  const fake1 = (await jsonOf(res)).question
  res = await raw(base, 'POST', '/recover/question', { name: 'だれもいない' })
  check('いない名前でも質問が返る（いるかどうかを見分けられない）・同じ名前にはいつも同じ質問', res.status === 200 && SECRET_QUESTION_IDS.includes(fake1) && (await jsonOf(res)).question === fake1)
  res = await raw(base, 'POST', '/recover/question', { name: '' })
  check('名前が空なら断る', res.status === 400)

  // --- 答えで再設定 ---
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: 'ファイナルファンタジー', password: 'newpassword1' })
  check('答えが違うと再設定できない（401）', res.status === 401 && (await jsonOf(res)).error === 'bad_answer' && res.headers.getSetCookie().length === 0)
  res = await raw(base, 'POST', '/recover', { name: 'だれもいない', answer: 'ドラゴンクエスト', password: 'newpassword1' })
  check('いない名前も同じ答え（401 bad_answer）', res.status === 401 && (await jsonOf(res)).error === 'bad_answer')
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: 'ドラゴンクエスト', password: 'short' })
  check('新しいパスワードが短いと断る（答えが合っていても）', res.status === 400 && (await jsonOf(res)).error === 'password_too_short')
  res = await raw(base, 'POST', '/login', { name: 'プレイヤー', password: 'password123' })
  check('再設定に失敗しても、元のパスワードはそのまま使える', res.status === 200)
  const otherDeviceCookie = cookieOf(res)
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: ' どらごんくえすと ', password: 'newpassword1' })
  body = await jsonOf(res)
  const recoveredCookie = cookieOf(res)
  check('答えが合えば（ひらがなで打っても）新しいパスワードになって、そのままログインする', res.status === 200 && body.user.name === 'プレイヤー' && body.save.rev === 1 && recoveredCookie.startsWith(SESSION_COOKIE))
  res = await raw(base, 'POST', '/login', { name: 'プレイヤー', password: 'password123' })
  check('古いパスワードではもう入れない', res.status === 401)
  res = await raw(base, 'POST', '/login', { name: 'プレイヤー', password: 'newpassword1' })
  check('新しいパスワードで入れる', res.status === 200)
  res = await raw(base, 'GET', '/me', undefined, { Cookie: otherDeviceCookie })
  const oldOut = res.status
  res = await raw(base, 'GET', '/me', undefined, { Cookie: playerCookie })
  check('再設定すると、前からログインしていた端末は全部ログアウトになる', oldOut === 401 && res.status === 401)
  res = await raw(base, 'GET', '/save', undefined, { Cookie: recoveredCookie })
  check('セーブはそのまま残っている', res.status === 200 && (await jsonOf(res)).data.checkpoints.join() === '1,6')

  // --- 当てずっぽうは止める ---
  let last = null
  for (let i = 0; i < 6; i++) last = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: `あてずっぽう${i}`, password: 'newpassword2' })
  check('答えの間違いが続くと止まる（名前ごとに1時間5回）', last.status === 429)
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: 'ドラゴンクエスト', password: 'newpassword2' }, { 'X-Forwarded-For': '203.0.113.9' })
  check('止まっている間は、正しい答えでも通らない', res.status === 429)
  clock += 61 * 60 * 1000
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: 'ドラゴンクエスト', password: 'newpassword2' })
  check('1時間たてば、正しい答えでまた再設定できる', res.status === 200)
  const playerCookie2 = cookieOf(res)

  // --- ログイン中に質問を変える ---
  res = await raw(base, 'POST', '/secret', { password: 'newpassword2', secretQuestion: 'town', secretAnswer: '北九州' })
  check('ログインしていないと質問は変えられない', res.status === 401)
  res = await raw(base, 'POST', '/secret', { password: 'wrong-password', secretQuestion: 'town', secretAnswer: '北九州' }, { Cookie: playerCookie2 })
  check('今のパスワードが違うと質問は変えられない', res.status === 401 && (await jsonOf(res)).error === 'bad_password')
  res = await raw(base, 'POST', '/secret', { password: 'newpassword2', secretQuestion: 'town', secretAnswer: '北九州' }, { Cookie: playerCookie2 })
  body = await jsonOf(res)
  check('今のパスワードが合えば質問と答えを変えられる', res.status === 200 && body.user.secretQuestion === 'town' && body.user.hasSecret)
  res = await raw(base, 'GET', '/me', undefined, { Cookie: playerCookie2 })
  check('/me に質問の設定状況が出る', (await jsonOf(res)).user.secretQuestion === 'town')
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: 'ドラゴンクエスト', password: 'newpassword3' })
  check('変えたあとは、前の答えでは再設定できない', res.status === 401)
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', answer: '北九州', password: 'newpassword3' })
  check('新しい答えなら再設定できる', res.status === 200)

  // --- 質問を設定していない人（この機能の前に登録した人） ---
  const legacy = await store.createUser({ name: 'むかし', nameKey: nameKeyOf('むかし'), passwordHash: await hashPassword('password123') })
  res = await raw(base, 'POST', '/login', { name: 'むかし', password: 'password123' })
  body = await jsonOf(res)
  const legacyCookie = cookieOf(res)
  check('質問なしで登録済みの人も、今まで通りログインできる（未設定と返る）', res.status === 200 && body.user.hasSecret === false && body.user.secretQuestion === null)
  res = await raw(base, 'POST', '/recover/question', { name: 'むかし' })
  const legacyQuestion = (await jsonOf(res)).question
  res = await raw(base, 'POST', '/recover', { name: 'むかし', answer: 'なんでも', password: 'newpassword1' })
  check('質問が未設定の人は、答えでは再設定できない（質問は出るが通らない）', SECRET_QUESTION_IDS.includes(legacyQuestion) && res.status === 401)
  res = await raw(base, 'POST', '/secret', { password: 'password123', secretQuestion: 'food', secretAnswer: 'カレー' }, { Cookie: legacyCookie })
  check('ログイン中にあとから質問を設定できる', res.status === 200 && (await jsonOf(res)).user.hasSecret === true)

  // --- 運営の再設定コード ---
  res = await raw(base, 'POST', '/register', { name: 'うんえい', password: 'adminpassword', ...SECRET })
  body = await jsonOf(res)
  const adminCookie = cookieOf(res)
  check('運営の名前のアカウントは、運営と返る', res.status === 201 && body.user.admin === true)
  res = await raw(base, 'POST', '/admin/reset-code', { name: 'むかし' })
  check('ログインしていないとコードは出せない', res.status === 401)
  res = await raw(base, 'POST', '/admin/reset-code', { name: 'むかし' }, { Cookie: legacyCookie })
  check('運営でない人はコードを出せない（403）', res.status === 403 && (await jsonOf(res)).error === 'forbidden')
  res = await raw(base, 'POST', '/admin/reset-code', { name: 'だれもいない' }, { Cookie: adminCookie })
  check('いない名前にはコードを出せない（404）', res.status === 404 && (await jsonOf(res)).error === 'no_such_user')
  res = await raw(base, 'POST', '/admin/reset-code', { name: 'むかし' }, { Cookie: adminCookie, Origin: 'https://evil.example' })
  check('よそのサイトからはコードを出せない', res.status === 403)
  res = await raw(base, 'POST', '/admin/reset-code', { name: ' むかし ' }, { Cookie: adminCookie })
  body = await jsonOf(res)
  const firstCode = body.code
  check('運営はコードを出せる（24時間の期限つき）', res.status === 200 && body.name === 'むかし' && /^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(firstCode) && body.expiresAt === clock + 24 * 60 * 60 * 1000)
  check('コードそのものは保存しない（ハッシュだけ）・誰が出したかはログに残る', !JSON.stringify(await store.findUserByNameKey(nameKeyOf('むかし'))).includes(firstCode) && logs.some((l) => l.includes('むかし') && l.includes('うんえい')) && !logs.some((l) => l.includes(firstCode)))
  res = await raw(base, 'POST', '/admin/reset-code', { name: 'むかし' }, { Cookie: adminCookie })
  const secondCode = (await jsonOf(res)).code
  res = await raw(base, 'POST', '/recover', { name: 'むかし', code: firstCode, password: 'newpassword1' })
  check('出し直すと、前のコードは使えない', res.status === 401 && (await jsonOf(res)).error === 'bad_code')
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', code: secondCode, password: 'newpassword9' })
  check('ほかの人のコードでは再設定できない', res.status === 401)
  res = await raw(base, 'POST', '/recover', { name: 'むかし', code: secondCode.toLowerCase().replace('-', ' '), password: 'newpassword1' })
  body = await jsonOf(res)
  check('正しいコードなら（小文字・ハイフン無しでも）新しいパスワードになってログインする', res.status === 200 && body.user.name === 'むかし')
  res = await raw(base, 'POST', '/recover', { name: 'むかし', code: secondCode, password: 'newpassword2' })
  check('コードは1回きり', res.status === 401)
  res = await raw(base, 'GET', '/me', undefined, { Cookie: legacyCookie })
  check('コードで再設定した時も、前の端末はログアウトになる', res.status === 401)
  res = await raw(base, 'POST', '/login', { name: 'むかし', password: 'newpassword1' })
  check('新しいパスワードで入れる・秘密の質問はそのまま', res.status === 200 && (await jsonOf(res)).user.secretQuestion === 'food')
  res = await raw(base, 'POST', '/admin/reset-code', { name: 'プレイヤー' }, { Cookie: adminCookie })
  const expiring = (await jsonOf(res)).code
  clock += 24 * 60 * 60 * 1000 + 1000
  res = await raw(base, 'POST', '/recover', { name: 'プレイヤー', code: expiring, password: 'newpassword9' })
  check('24時間を過ぎたコードは使えない', res.status === 401 && (await jsonOf(res)).error === 'bad_code')

  // --- 進行役（ゲーム側）を通した動き ---
  const P = createDevice(base)
  fill(P.storage, playedSave(11, 5))
  await P.start()
  let result = await P.controller.register('しんじん', 'password123', '', '')
  check('P：質問を選ばないと登録できず、理由が分かる', !result.ok && P.state().error === 'secret_required')
  result = await P.controller.register('しんじん', 'password123', 'nickname', 'しんちゃん')
  check('P：質問つきで登録できて、設定済みになる', result.ok && P.state().hasSecret && P.state().secretQuestion === 'nickname' && P.state().admin === false && P.meta().rev === 1)
  const Q = createDevice(base) // パスワードを忘れた人の、新しい端末
  fill(Q.storage, freshSave())
  await Q.start()
  const asked = await Q.controller.recoverQuestion('しんじん')
  check('Q：名前から質問を取ってこれる', asked.ok && asked.question === 'nickname')
  result = await Q.controller.recover({ name: 'しんじん', answer: 'ちがう', password: 'brandnew123' })
  check('Q：答えが違うとゲストのまま・理由が分かる', !result.ok && Q.state().status === 'guest' && Q.state().error === 'bad_answer')
  result = await Q.controller.recover({ name: 'しんじん', answer: 'シンチャン', password: 'brandnew123' })
  check('Q：答えが合うとログイン中になり、アカウントのセーブを読みこむ', result.ok && Q.state().status === 'loggedIn' && Q.reloads === 1 && summarizeSave(collectLocalSave(Q.storage)).deepestFloor === 11)
  P.play('shards', { 1: 3 })
  await P.timers.runAll()
  check('P：再設定された側の端末はログアウトになる（端末のセーブと「変更あり」は残る）', P.state().status === 'guest' && P.state().error === 'not_logged_in' && collectLocalSave(P.storage).shards[1] === 3 && P.meta().dirty === true)
  await Q.start()
  result = await Q.controller.setSecret('wrong-password', 'pet', 'たま')
  check('Q：今のパスワードが違うと質問を変えられない', !result.ok && result.error === 'bad_password' && Q.state().secretQuestion === 'nickname')
  result = await Q.controller.setSecret('brandnew123', 'pet', 'たま')
  check('Q：質問を変えられて、画面の状態も変わる', result.ok && Q.state().secretQuestion === 'pet' && Q.state().status === 'loggedIn')
  result = await Q.controller.adminResetCode('しんじん')
  check('Q：運営でない人はコードを出せない', !result.ok && result.error === 'forbidden')
  const Admin = createDevice(base)
  Admin.browser.setCookie(adminCookie)
  fill(Admin.storage, freshSave())
  await Admin.start()
  check('運営：ログイン中の状態に運営の印が付く', Admin.state().status === 'loggedIn' && Admin.state().admin === true)
  result = await Admin.controller.adminResetCode('しんじん')
  check('運営：コードを出せる', result.ok && result.name === 'しんじん' && /^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(result.code))
  const R = createDevice(base)
  fill(R.storage, freshSave())
  await R.start()
  const viaCode = await R.controller.recover({ name: 'しんじん', code: result.code, password: 'viacode123' })
  check('R：運営のコードで新しいパスワードにしてログインできる', viaCode.ok && R.state().status === 'loggedIn' && R.state().name === 'しんじん')
  check('エラーの文：救済まわりも日本語の文が出る', ['secret_required', 'answer_required', 'bad_answer', 'bad_code', 'bad_password', 'forbidden', 'no_such_user'].every((c) => accountErrorText(c) !== accountErrorText('???')))
  server.close()
}

console.log(`\n結果: ${passCount} 件成功 / ${failCount} 件失敗`)
process.exit(failCount > 0 ? 1 : 0)
