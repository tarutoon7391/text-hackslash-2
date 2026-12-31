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
//
//   GET  /ranking                    → 200 {boards:{floor, level}}（登録していない人も見られる。ログイン中なら自分の順位も付く）
//   GET  /profile?id=公開ID          → 200 {id, name, floor, icon, profile}（自分なら me: true も）／404（ランキングにのっている人だけ。登録していない人も見られる）
//
// フレンド（どれもログインが要る。人を指すのは公開ID。フレンドコードは自分にだけ見える）：
//   GET  /friends                    → 200 {code, max, friends:[…], incoming:[…], outgoing:[…]}（1人ぶんは {id, name, floor, level, jobId, icon}）
//   POST /friends/code    {code}     → 200 {friend}（相手のフレンドコードを入れると、その場でフレンドになる）
//   POST /friends/request {id}       → 200 {status:'requested'|'friends'}（申請。相手からも申請が来ていたら、その場でフレンド）
//   POST /friends/accept  {id}       → 200 {status:'friends'}（届いた申請を受ける）
//   POST /friends/decline {id}       → 204（届いた申請を断る）
//   POST /friends/cancel  {id}       → 204（送った申請を取り消す）
//   POST /friends/remove  {id}       → 204（フレンドをやめる）
//   GET  /profile にも、ログイン中なら relation（'friend'|'incoming'|'outgoing'|'none'）が付く
//
// パスワードを忘れた時の救済：
//   POST /register には secretQuestion（質問のID）と secretAnswer（答え）も要る
//   POST /secret   {password, secretQuestion, secretAnswer} → 200 {user}（ログイン中に質問を設定・変更。今のパスワードが要る）
//   POST /recover/question {name}                          → 200 {question}（その名前の人が選んだ質問のID）
//   POST /recover  {name, password, answer}                → 200 {user, save}（答えが合えば新しいパスワードにして入り直す）
//   POST /recover  {name, password, code}                  → 同上（運営が出した再設定コードを使う）
//   POST /admin/reset-code {name}                          → 200 {name, code, expiresAt}（運営だけ。24時間・1回きりのコード）
import crypto from 'node:crypto'
import {
  RESET_CODE_TTL_MS, SESSION_COOKIE, SESSION_RENEW_MS, SESSION_TTL_MS, clearSessionCookie, dummyVerify, hashAnswer, hashPassword,
  hashResetCode, hashToken, isFriendCode, isPublicId, nameKeyOf, newFriendCode, newResetCode, newSessionToken, normalizeFriendCode, normalizeName,
  readCookie, sessionCookie, validateAnswer, validateName, validatePassword, verifyAnswer, verifyPassword,
} from './auth.js'
import { createRateLimiter } from './rateLimit.js'
import { SECRET_QUESTION_IDS } from '../src/data/secretQuestions.js'
import { RANKING_BOARD_IDS, RANKING_CACHE_MS, RANKING_LIMIT } from '../src/data/rankingConfig.js'
import { FRIEND_MAX, FRIEND_REQUEST_MAX, formatFriendCode } from '../src/data/friendConfig.js'
import { recordFromSave } from '../src/systems/rankingRecord.js'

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

// ランキングの記録がまだ無い人の分を、保管してあるセーブから作る（ランキングができる前に保存した人のため。起動時に1回）
// 戻り値：作った人数
export async function backfillRecords(store) {
  let done = 0
  for (;;) {
    const saves = await store.listSavesWithoutRecord()
    if (saves.length === 0) return done
    for (const save of saves) {
      await store.putRecord(save.userId, save.rev, recordFromSave(save.data), save.updatedAt)
      done++
    }
  }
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
// adminNameKeys：運営のアカウント名（nameKeyOf でそろえたもの）の Set を返す関数。空なら運営の機能は誰も使えない
// fakeSeed：名前が無い時に返す「にせの質問」を決めるための、外に出さない文字列（名前があるかどうかを質問の出かたで探られないように）
export function createApiHandler({
  getStore, now = () => Date.now(), log = console, adminNameKeys = () => new Set(), fakeSeed = crypto.randomBytes(16).toString('hex'),
} = {}) {
  // ログインの失敗：同じ相手＋同じ名前で15分に8回まで／同じ相手から15分に40回まで
  const loginByName = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000, now })
  const loginByIp = createRateLimiter({ max: 40, windowMs: 15 * 60 * 1000, now })
  // 新規登録：同じ相手から1時間に10回まで
  const registerByIp = createRateLimiter({ max: 10, windowMs: 60 * 60 * 1000, now })

  // パスワードの再設定（答え・コードの間違い）：答えは当てずっぽうが効きやすいので、名前ごとに1時間5回まで（相手を問わず）
  const recoverByName = createRateLimiter({ max: 5, windowMs: 60 * 60 * 1000, now })
  const recoverByIp = createRateLimiter({ max: 20, windowMs: 15 * 60 * 1000, now })
  // 質問を見るだけの回数（名前を片っぱしから試されないように）
  const questionByIp = createRateLimiter({ max: 30, windowMs: 15 * 60 * 1000, now })
  // ログイン中の「今のパスワード」の間違い
  const passwordByUser = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000, now })

  // フレンドコードの入れ間違い：同じ人が15分に10回まで（片っぱしから試して当てられないように）
  const friendCodeByUser = createRateLimiter({ max: 10, windowMs: 15 * 60 * 1000, now })
  // フレンド申請：同じ人が1時間に30回まで（出しては取り消して、をくり返されないように）
  const friendRequestByUser = createRateLimiter({ max: 30, windowMs: 60 * 60 * 1000, now })

  const isAdmin = (user) => adminNameKeys().has(user.nameKey)
  const publicUser = (user) => ({
    name: user.name,
    hasSecret: Boolean(user.secretQuestion && user.secretAnswerHash),
    secretQuestion: user.secretQuestion || null,
    ...(isAdmin(user) ? { admin: true } : {}),
  })
  const isQuestionId = (id) => typeof id === 'string' && SECRET_QUESTION_IDS.includes(id)
  // 名前が無い・質問を設定していない時に返す質問（同じ名前にはいつも同じものを返す）
  const fakeQuestionFor = (nameKey) => {
    const digest = crypto.createHmac('sha256', String(fakeSeed)).update(nameKey).digest()
    return SECRET_QUESTION_IDS[digest[0] % SECRET_QUESTION_IDS.length]
  }

  // ログインしていなくても使えるAPI用：ログイン中ならその印、いなければ null（エラーにしない）
  async function optionalSession(store, req) {
    const token = readCookie(req.headers.cookie, SESSION_COOKIE)
    return token ? store.findSession(hashToken(token)) : null
  }

  // ランキングの上位（みんなに同じものを返すので、少しの間おぼえておく。記録が変わったら捨てる）
  let rankingCache = null // { at, boards }
  let rankingVersion = 0
  const forgetRanking = () => {
    rankingCache = null
    rankingVersion++
  }
  async function topRanking(store) {
    if (rankingCache && now() - rankingCache.at < RANKING_CACHE_MS) return rankingCache.boards
    const version = rankingVersion
    const boards = {}
    for (const board of RANKING_BOARD_IDS) boards[board] = await store.listRanking(board, RANKING_LIMIT)
    if (version === rankingVersion) rankingCache = { at: now(), boards } // 作っている間に記録が変わっていたら、おぼえない
    return boards
  }

  // ===== フレンドの部品 =====
  // [{userId, at}] → 画面に出す1人ぶん（並びはそのまま）。外に出すのは公開ID・名前・数字・職業・アイコンだけ
  async function friendCards(store, entries) {
    const byId = new Map((await store.getCards(entries.map((e) => e.userId))).map((card) => [card.userId, card]))
    return entries.filter((e) => byId.has(e.userId)).map((e) => {
      const { userId, ...card } = byId.get(e.userId)
      return card
    })
  }
  // 本文の id（公開ID）の人を探す。いない時・自分の時はエラー
  async function friendTarget(store, user, id) {
    const target = isPublicId(id) ? await store.findUserByPublicId(id) : null
    if (!target) throw new HttpError(404, 'no_such_user')
    if (target.id === user.id) throw new HttpError(400, 'friend_self')
    return target
  }
  // 2人をフレンドにする（どちらかが上限なら断る）
  async function becomeFriends(store, user, target) {
    if ((await store.listFriendIds(user.id)).length >= FRIEND_MAX) throw new HttpError(409, 'friends_full')
    if ((await store.listFriendIds(target.id)).length >= FRIEND_MAX) throw new HttpError(409, 'friends_full_other')
    await store.addFriend(user.id, target.id, now())
  }
  // 自分から見た相手との間がら
  async function relationOf(store, userId, targetId) {
    if (await store.areFriends(userId, targetId)) return 'friend'
    if (await store.hasRequest(targetId, userId)) return 'incoming'
    if (await store.hasRequest(userId, targetId)) return 'outgoing'
    return 'none'
  }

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
      if (!isQuestionId(body.secretQuestion)) throw new HttpError(400, 'secret_required')
      const answerError = validateAnswer(body.secretAnswer)
      if (answerError) throw new HttpError(400, answerError)
      const name = normalizeName(body.name)
      const passwordHash = await hashPassword(body.password)
      const secretAnswerHash = await hashAnswer(body.secretAnswer)
      const user = await store.createUser({ name, nameKey: nameKeyOf(name), passwordHash, secretQuestion: body.secretQuestion, secretAnswerHash })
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

    // ログイン中に秘密の質問を設定・変更する（開きっぱなしの端末を触った人に変えられないよう、今のパスワードを確かめる）
    'POST /secret': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const body = await readJson(req)
      const limitKey = `u${user.id}`
      if (passwordByUser.isBlocked(limitKey)) throw new HttpError(429, 'too_many_attempts')
      if (!isQuestionId(body.secretQuestion)) throw new HttpError(400, 'secret_required')
      const answerError = validateAnswer(body.secretAnswer)
      if (answerError) throw new HttpError(400, answerError)
      if (!(await verifyPassword(body.password, user.passwordHash))) {
        passwordByUser.hit(limitKey)
        throw new HttpError(401, 'bad_password')
      }
      passwordByUser.reset(limitKey)
      const updated = await store.updateUser(user.id, { secretQuestion: body.secretQuestion, secretAnswerHash: await hashAnswer(body.secretAnswer) })
      send(res, 200, { user: publicUser(updated) })
    },

    // パスワードを忘れた人に、その人が選んだ質問を見せる
    'POST /recover/question': async (store, req, res) => {
      const ip = clientIp(req)
      if (questionByIp.isBlocked(ip)) throw new HttpError(429, 'too_many_attempts')
      questionByIp.hit(ip)
      const body = await readJson(req)
      const nameKey = nameKeyOf(body.name)
      if (!nameKey) throw new HttpError(400, 'name_too_short')
      const user = await store.findUserByNameKey(nameKey)
      const question = user && user.secretQuestion && user.secretAnswerHash ? user.secretQuestion : fakeQuestionFor(nameKey)
      send(res, 200, { question })
    },

    // 秘密の質問の答え、または運営が出した再設定コードで、新しいパスワードにする
    'POST /recover': async (store, req, res) => {
      const ip = clientIp(req)
      const body = await readJson(req)
      const nameKey = nameKeyOf(body.name)
      const useCode = typeof body.code === 'string' && body.code.length > 0
      const failCode = useCode ? 'bad_code' : 'bad_answer'
      const passwordError = validatePassword(body.password)
      if (passwordError) throw new HttpError(400, passwordError)
      if (recoverByIp.isBlocked(ip) || recoverByName.isBlocked(nameKey)) throw new HttpError(429, 'too_many_attempts')
      const user = nameKey ? await store.findUserByNameKey(nameKey) : null
      let ok = false
      if (useCode) {
        const stored = user?.resetCodeHash
        const given = hashResetCode(body.code)
        ok = Boolean(stored) && user.resetCodeExpiresAt > now() && stored.length === given.length
          && crypto.timingSafeEqual(Buffer.from(stored), Buffer.from(given))
      } else if (user?.secretQuestion && user.secretAnswerHash) {
        ok = await verifyAnswer(body.answer, user.secretAnswerHash)
      } else {
        await dummyVerify(body.answer) // 名前が無い・質問が未設定でも同じくらい時間をかける
      }
      if (!ok) {
        recoverByIp.hit(ip)
        recoverByName.hit(nameKey)
        throw new HttpError(401, failCode)
      }
      recoverByName.reset(nameKey)
      // 新しいパスワードにして、コードは使い切り、前のログインの印は全部消す（知らない端末が入ったままにならないように）
      const updated = await store.updateUser(user.id, { passwordHash: await hashPassword(body.password), resetCodeHash: null, resetCodeExpiresAt: null })
      await store.deleteSessionsForUser(user.id)
      await startSession(store, req, res, updated, 200)
    },

    // 運営：パスワードを忘れた人のために再設定コードを出す（出し直すと前のコードは使えなくなる）
    'POST /admin/reset-code': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      if (!isAdmin(user)) throw new HttpError(403, 'forbidden')
      const body = await readJson(req)
      const target = await store.findUserByNameKey(nameKeyOf(body.name))
      if (!target) throw new HttpError(404, 'no_such_user')
      const code = newResetCode()
      const expiresAt = now() + RESET_CODE_TTL_MS
      await store.updateUser(target.id, { resetCodeHash: hashResetCode(code), resetCodeExpiresAt: expiresAt })
      log.log?.('[account-api] 再設定コードを出した:', target.name, '（出した人:', user.name, '）')
      send(res, 200, { name: target.name, code, expiresAt })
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
      // ランキングの記録を書きかえる。ここでつまずいても、セーブは保存できているのでそのまま成功を返す
      try {
        await store.putRecord(user.id, result.rev, recordFromSave(body.data))
        forgetRanking()
      } catch (err) {
        log.error?.('[account-api] ランキングの記録を書けなかった:', err?.message || err)
      }
      send(res, 200, { rev: result.rev, updatedAt: result.updatedAt })
    },

    // ランキング：外に出すのは、公開ID・順位・名前・数字・職業・アイコンだけ（データベースの連番は出さない）
    'GET /ranking': async (store, req, res) => {
      const session = await optionalSession(store, req)
      const top = await topRanking(store)
      const boards = {}
      for (const board of RANKING_BOARD_IDS) {
        boards[board] = {
          top: top[board].map(({ userId, ...row }) => (session && userId === session.userId ? { ...row, me: true } : row)),
          me: session ? await store.getRank(board, session.userId) : null, // 自分の行と同じく、公開IDも付いている
        }
      }
      send(res, 200, { boards })
    },

    // プロフィール：保存の時に取り出しておいた「見せる項目」だけを返す（セーブ・秘密の質問・運営かどうかは出さない）
    'GET /profile': async (store, req, res) => {
      const query = new URLSearchParams(String(req.url).split('?')[1] || '')
      const user = await store.findUserByPublicId(query.get('id'))
      const found = user ? await store.getProfile(user.id) : null
      if (!found) throw new HttpError(404, 'no_profile')
      const session = await optionalSession(store, req)
      const me = session?.userId === user.id
      // ログイン中の人には、相手との間がら（フレンドか・申請中か）も返す。プロフィールのボタンの出し分けに使う
      const relation = session && !me ? { relation: await relationOf(store, session.userId, user.id) } : {}
      send(res, 200, { id: user.publicId, name: user.name, floor: found.floor, icon: found.icon, profile: found.profile, ...(me ? { me: true } : {}), ...relation })
    },

    // フレンドの一覧・届いた申請・送った申請と、自分のフレンドコード
    'GET /friends': async (store, req, res) => {
      const { user, renewCookie } = await requireUser(store, req, res)
      const code = await store.ensureFriendCode(user.id, newFriendCode)
      const reqs = await store.listRequestIds(user.id)
      send(res, 200, {
        code: formatFriendCode(code), max: FRIEND_MAX,
        friends: await friendCards(store, await store.listFriendIds(user.id)),
        incoming: await friendCards(store, reqs.incoming),
        outgoing: await friendCards(store, reqs.outgoing),
      }, renewCookie ? { 'Set-Cookie': renewCookie } : {})
    },

    // 相手のフレンドコードを入れて登録する（コードは本人が教えた物なので、返事を待たずにその場でフレンドになる）
    'POST /friends/code': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const body = await readJson(req)
      const limitKey = `u${user.id}`
      if (friendCodeByUser.isBlocked(limitKey)) throw new HttpError(429, 'too_many_attempts')
      const code = normalizeFriendCode(body.code)
      const target = isFriendCode(code) ? await store.findUserByFriendCode(code) : null
      if (!target) {
        friendCodeByUser.hit(limitKey)
        throw new HttpError(404, 'no_such_code')
      }
      if (target.id === user.id) throw new HttpError(400, 'friend_self')
      if (await store.areFriends(user.id, target.id)) throw new HttpError(409, 'already_friends')
      await becomeFriends(store, user, target)
      const [friend] = await friendCards(store, [{ userId: target.id }])
      send(res, 200, { friend })
    },

    // 申請する（ランキングのプロフィールなどから）。相手からも申請が来ていたら、その場でフレンドになる
    'POST /friends/request': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const body = await readJson(req)
      const target = await friendTarget(store, user, body.id)
      if (await store.areFriends(user.id, target.id)) throw new HttpError(409, 'already_friends')
      if (await store.hasRequest(target.id, user.id)) {
        await becomeFriends(store, user, target)
        return send(res, 200, { status: 'friends' })
      }
      if (await store.hasRequest(user.id, target.id)) return send(res, 200, { status: 'requested' }) // もう申請してある
      const limitKey = `u${user.id}`
      if (friendRequestByUser.isBlocked(limitKey)) throw new HttpError(429, 'too_many_attempts')
      if ((await store.listFriendIds(user.id)).length >= FRIEND_MAX) throw new HttpError(409, 'friends_full')
      if ((await store.listRequestIds(user.id)).outgoing.length >= FRIEND_REQUEST_MAX) throw new HttpError(409, 'requests_full')
      if ((await store.listRequestIds(target.id)).incoming.length >= FRIEND_REQUEST_MAX) throw new HttpError(409, 'requests_full_other')
      await store.addRequest(user.id, target.id, now())
      friendRequestByUser.hit(limitKey)
      send(res, 200, { status: 'requested' })
    },

    // 届いた申請を受ける
    'POST /friends/accept': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const body = await readJson(req)
      const target = await friendTarget(store, user, body.id)
      if (await store.areFriends(user.id, target.id)) return send(res, 200, { status: 'friends' })
      if (!(await store.hasRequest(target.id, user.id))) throw new HttpError(404, 'no_request')
      await becomeFriends(store, user, target)
      send(res, 200, { status: 'friends' })
    },

    // 届いた申請を断る／送った申請を取り消す／フレンドをやめる（もう無くても同じ答えを返す）
    'POST /friends/decline': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const target = await friendTarget(store, user, (await readJson(req)).id)
      await store.removeRequest(target.id, user.id)
      send(res, 204, null)
    },
    'POST /friends/cancel': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const target = await friendTarget(store, user, (await readJson(req)).id)
      await store.removeRequest(user.id, target.id)
      send(res, 204, null)
    },
    'POST /friends/remove': async (store, req, res) => {
      const { user } = await requireUser(store, req, res)
      const target = await friendTarget(store, user, (await readJson(req)).id)
      await store.removeFriend(user.id, target.id)
      send(res, 204, null)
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
