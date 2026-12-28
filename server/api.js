// アカウントのAPI（登録・ログイン・ログアウト・セーブの保管）
// - Node標準のリクエスト/レスポンスだけで動く（express にも、テストの http サーバーにもそのまま載る）
// - 保管庫（store）は memoryStore.js か pgStore.js。まだ用意できていない時は「準備中」（503）を返し、ゲーム自体は今まで通り遊べる
//
//   POST /register {name, password}  → 201 {user, save:null}
//   POST /login    {name, password}  → 200 {user, save:{rev, updatedAt}|null}
//   POST /logout                     → 204
//   GET  /me                         → 200 {user, save:{rev, updatedAt}|null}／401
//   GET  /save                       → 200 {rev, updatedAt, data}／404
//   PUT  /save     {baseRev, data}   → 200 {rev, updatedAt}／409（別の端末が先に保存していた）
import {
  SESSION_COOKIE, SESSION_RENEW_MS, SESSION_TTL_MS, clearSessionCookie, dummyVerify, hashPassword, hashToken, nameKeyOf,
  newSessionToken, normalizeName, readCookie, sessionCookie, validateName, validatePassword, verifyPassword,
} from './auth.js'
import { createRateLimiter } from './rateLimit.js'

export const MAX_BODY_BYTES = 2 * 1024 * 1024 // セーブ1つの上限（2MB）
const SAVE_KEY_PATTERN = /^[A-Za-z0-9_-]{1,40}$/
const MAX_SAVE_KEYS = 64

class HttpError extends Error {
  constructor(status, code, extra = {}) {
    super(code)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

function send(res, status, body, headers = {}) {
  const payload = body == null ? '' : JSON.stringify(body)
  res.writeHead(status, {
    ...(body == null ? {} : { 'Content-Type': 'application/json; charset=utf-8' }),
    'Cache-Control': 'no-store',
    ...headers,
  })
  res.end(payload)
}

// 本文（JSON）を読む。大きすぎる・JSONでない時はエラー
function readJson(req) {
  return new Promise((resolve, reject) => {
    const type = String(req.headers['content-type'] || '')
    if (!type.toLowerCase().startsWith('application/json')) return reject(new HttpError(415, 'json_required'))
    const chunks = []
    let size = 0
    let failed = false
    req.on('data', (chunk) => {
      if (failed) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        failed = true
        reject(new HttpError(413, 'too_large'))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (failed) return
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
        resolve(parsed)
      } catch {
        reject(new HttpError(400, 'bad_json'))
      }
    })
    req.on('error', () => reject(new HttpError(400, 'bad_request')))
  })
}

// セーブの形の検査：{ キー名: 値 } の入れ物であること（値の中身には立ち入らない）
export function validateSaveData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  const keys = Object.keys(data)
  if (keys.length === 0 || keys.length > MAX_SAVE_KEYS) return false
  return keys.every((k) => SAVE_KEY_PATTERN.test(k) && data[k] !== undefined)
}

// よそのサイトのページから送られた書きこみは断る（Originが付いている時だけ調べる）
function sameOrigin(req) {
  const origin = req.headers.origin
  if (!origin) return true
  try {
    return new URL(origin).host === req.headers.host
  } catch {
    return false
  }
}

const isSecure = (req) => req.secure === true || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https'
const clientIp = (req) => req.ip || req.socket?.remoteAddress || 'unknown'

// getStore：今使える保管庫を返す関数（まだ無ければ null）
export function createApiHandler({ getStore, now = () => Date.now(), log = console } = {}) {
  // ログインの失敗：同じ相手＋同じ名前で15分に8回まで／同じ相手から15分に40回まで
  const loginByName = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000, now })
  const loginByIp = createRateLimiter({ max: 40, windowMs: 15 * 60 * 1000, now })
  // 新規登録：同じ相手から1時間に10回まで
  const registerByIp = createRateLimiter({ max: 10, windowMs: 60 * 60 * 1000, now })

  const publicUser = (user) => ({ name: user.name })

  async function startSession(store, req, res, user, status) {
    const token = newSessionToken()
    await store.createSession({ tokenHash: hashToken(token), userId: user.id, expiresAt: now() + SESSION_TTL_MS })
    const save = await store.getSaveInfo(user.id)
    send(res, status, { user: publicUser(user), save }, { 'Set-Cookie': sessionCookie(token, { secure: isSecure(req) }) })
  }

  // ログイン中の人を調べる。いなければ 401
  async function requireUser(store, req, res) {
    const token = readCookie(req.headers.cookie, SESSION_COOKIE)
    const tokenHash = token ? hashToken(token) : null
    const session = tokenHash ? await store.findSession(tokenHash) : null
    const user = session ? await store.findUserById(session.userId) : null
    if (!user) throw new HttpError(401, 'not_logged_in', token ? { headers: { 'Set-Cookie': clearSessionCookie({ secure: isSecure(req) }) } } : {})
    // 期限が近づいてきたら延ばす（遊び続けている限りログインしたままでいられる）
    let renewCookie = null
    if (session.expiresAt - now() < SESSION_TTL_MS - SESSION_RENEW_MS) {
      await store.extendSession(tokenHash, now() + SESSION_TTL_MS)
      renewCookie = sessionCookie(token, { secure: isSecure(req) })
    }
    return { user, tokenHash, renewCookie }
  }

  const routes = {
    'POST /register': async (store, req, res) => {
      const ip = clientIp(req)
      if (registerByIp.isBlocked(ip)) throw new HttpError(429, 'too_many_attempts')
      const body = await readJson(req)
      const nameError = validateName(body.name)
      if (nameError) throw new HttpError(400, nameError)
      const passwordError = validatePassword(body.password)
      if (passwordError) throw new HttpError(400, passwordError)
      const name = normalizeName(body.name)
      const passwordHash = await hashPassword(body.password)
      const user = await store.createUser({ name, nameKey: nameKeyOf(name), passwordHash })
      if (!user) throw new HttpError(409, 'name_taken')
      registerByIp.hit(ip)
      await startSession(store, req, res, user, 201)
    },

    'POST /login': async (store, req, res) => {
      const ip = clientIp(req)
      const body = await readJson(req)
      const nameKey = nameKeyOf(body.name)
      const limitKey = `${ip}|${nameKey}`
      if (loginByIp.isBlocked(ip) || loginByName.isBlocked(limitKey)) throw new HttpError(429, 'too_many_attempts')
      const user = nameKey ? await store.findUserByNameKey(nameKey) : null
      const ok = user ? await verifyPassword(body.password, user.passwordHash) : await dummyVerify(body.password)
      if (!ok) {
        loginByIp.hit(ip)
        loginByName.hit(limitKey)
        // 名前が無いのか、パスワードが違うのかは教えない
        throw new HttpError(401, 'bad_credentials')
      }
      loginByName.reset(limitKey)
      await startSession(store, req, res, user, 200)
    },

    'POST /logout': async (store, req, res) => {
      const token = readCookie(req.headers.cookie, SESSION_COOKIE)
      if (token) await store.deleteSession(hashToken(token))
      send(res, 204, null, { 'Set-Cookie': clearSessionCookie({ secure: isSecure(req) }) })
    },

    'GET /me': async (store, req, res) => {
      const { user, renewCookie } = await requireUser(store, req, res)
      const save = await store.getSaveInfo(user.id)
      send(res, 200, { user: publicUser(user), save }, renewCookie ? { 'Set-Cookie': renewCookie } : {})
    },

    'GET /save': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const save = await store.getSave(user.id)
      if (!save) throw new HttpError(404, 'no_save')
      send(res, 200, save)
    },

    'PUT /save': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const body = await readJson(req)
      if (!validateSaveData(body.data)) throw new HttpError(400, 'bad_save')
      const baseRev = body.baseRev == null ? 0 : body.baseRev
      if (!Number.isInteger(baseRev) || baseRev < 0) throw new HttpError(400, 'bad_save')
      const result = await store.putSave(user.id, baseRev, body.data)
      if (!result.ok) throw new HttpError(409, 'conflict', { body: { rev: result.rev, updatedAt: result.updatedAt } })
      send(res, 200, { rev: result.rev, updatedAt: result.updatedAt })
    },
  }

  return async function apiHandler(req, res) {
    const path = String(req.url || '').split('?')[0].replace(/\/+$/, '') || '/'
    const route = routes[`${req.method} ${path}`]
    try {
      if (!route) throw new HttpError(404, 'not_found')
      if (req.method !== 'GET' && !sameOrigin(req)) throw new HttpError(403, 'bad_origin')
      const store = getStore?.()
      if (!store) throw new HttpError(503, 'accounts_unavailable')
      await route(store, req, res)
    } catch (err) {
      if (res.headersSent) {
        res.end()
        return
      }
      if (err instanceof HttpError) {
        send(res, err.status, { error: err.code, ...(err.extra.body || {}) }, err.extra.headers || {})
        return
      }
      // 保管庫の不調など。中身は外に出さず、ログにだけ残す
      log.error?.('[account-api]', req.method, path, err?.message || err)
      send(res, 500, { error: 'server_error' })
    }
  }
}
