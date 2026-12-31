// アカウントまわりの部品（名前・パスワードの決まり、パスワードのハッシュ、ログインの合言葉）
// - 外部パッケージは使わない（Node標準の crypto だけ）
// - パスワードそのものは保存しない。scrypt でハッシュにしたものだけを保存する
// - ログイン中の印（セッション）は、ランダムな合言葉をCookieに入れ、DBにはそのハッシュだけを置く
import crypto from 'node:crypto'
import { FRIEND_CODE_LENGTH } from '../src/data/friendConfig.js'

// ===== 名前 =====
export const NAME_MIN = 2
export const NAME_MAX = 12
// 文字（ひらがな・カタカナ・漢字・英字など）と数字、「_」「-」だけ。空白や記号は不可
const NAME_PATTERN = /^[\p{L}\p{N}_-]+$/u

// 表示用の名前（全角英数などをそろえて前後の空白を取る）
export function normalizeName(raw) {
  if (typeof raw !== 'string') return ''
  return raw.normalize('NFKC').trim()
}

// 重複チェック用のキー（大文字・小文字の違いは同じ名前として扱う）
export function nameKeyOf(name) {
  return normalizeName(name).toLowerCase()
}

// 外に出してよいID（プロフィールなどで人を指すためのもの。UUID）の形か
export const isPublicId = (id) => typeof id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)

// 名前の検査。問題なければ null、あれば理由コードを返す
export function validateName(raw) {
  const name = normalizeName(raw)
  const length = [...name].length
  if (length < NAME_MIN) return 'name_too_short'
  if (length > NAME_MAX) return 'name_too_long'
  if (!NAME_PATTERN.test(name)) return 'name_bad_chars'
  return null
}

// ===== パスワード =====
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72

export function validatePassword(raw) {
  if (typeof raw !== 'string') return 'password_too_short'
  const length = [...raw].length
  if (length < PASSWORD_MIN) return 'password_too_short'
  if (length > PASSWORD_MAX) return 'password_too_long'
  return null
}

// scrypt の設定（保存する文字列にも書いておくので、あとで強くしても古いハッシュを照合できる）
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 32 }

function scrypt(password, salt, { N, r, p, keylen }) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, { N, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key)))
  })
}

// 保存用の文字列を作る：scrypt$N$r$p$塩$ハッシュ
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const key = await scrypt(password, salt, SCRYPT)
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$')
}

// 入力されたパスワードが、保存してあるハッシュと合うか
export async function verifyPassword(password, stored) {
  if (typeof password !== 'string' || typeof stored !== 'string') return false
  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [N, r, p] = parts.slice(1, 4).map(Number)
  if (![N, r, p].every((n) => Number.isInteger(n) && n > 0)) return false
  try {
    const salt = Buffer.from(parts[4], 'base64')
    const expected = Buffer.from(parts[5], 'base64')
    const actual = await scrypt(password, salt, { N, r, p, keylen: expected.length })
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
  } catch {
    return false
  }
}

// 名前が無い時にも同じくらい時間をかけるための、照合用のダミー（名前があるかどうかを応答の速さで探られないように）
let dummyHashPromise = null
export function dummyVerify(password) {
  if (!dummyHashPromise) dummyHashPromise = hashPassword('dummy-password-for-timing')
  return dummyHashPromise.then((hash) => verifyPassword(String(password), hash)).then(() => false)
}

// ===== 秘密の質問の答え =====
export const ANSWER_MAX = 40

// 答えは「だいたい同じ」なら通るようにそろえる：全角半角・大文字小文字・空白・カタカナとひらがなの違いは無視
export function normalizeAnswer(raw) {
  if (typeof raw !== 'string') return ''
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
}

export function validateAnswer(raw) {
  const length = [...normalizeAnswer(raw)].length
  if (length < 1) return 'answer_required'
  if (length > ANSWER_MAX) return 'answer_too_long'
  return null
}

// 答えもパスワードと同じやり方でハッシュにする（そのままは保存しない）
export const hashAnswer = (raw) => hashPassword(normalizeAnswer(raw))
export const verifyAnswer = (raw, stored) => verifyPassword(normalizeAnswer(raw), stored)

// ===== 再設定コード（運営が出して、本人に伝える1回きりの合言葉） =====
export const RESET_CODE_TTL_MS = 24 * 60 * 60 * 1000 // 24時間
const RESET_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 見間違えやすい 0/O・1/I は使わない

export function newResetCode() {
  const bytes = crypto.randomBytes(10)
  const chars = [...bytes].map((b) => RESET_ALPHABET[b % RESET_ALPHABET.length])
  return `${chars.slice(0, 5).join('')}-${chars.slice(5).join('')}`
}

// 入力のゆれ（小文字・ハイフンや空白の有無・全角）をそろえる
export function normalizeResetCode(raw) {
  if (typeof raw !== 'string') return ''
  return raw.normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export const hashResetCode = (raw) => hashToken(normalizeResetCode(raw))

// ===== フレンドコード（人に教えて、フレンドに登録してもらうための合言葉） =====
// 再設定コードと同じ文字（見間違えやすい 0/O・1/I は使わない）で8文字。画面では4文字ずつ区切って出す
export function newFriendCode() {
  return [...crypto.randomBytes(FRIEND_CODE_LENGTH)].map((b) => RESET_ALPHABET[b % RESET_ALPHABET.length]).join('')
}

// 入力のゆれ（小文字・ハイフンや空白の有無・全角）をそろえる
export function normalizeFriendCode(raw) {
  if (typeof raw !== 'string') return ''
  return raw.slice(0, 64).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export const isFriendCode = (code) => typeof code === 'string' && code.length === FRIEND_CODE_LENGTH && [...code].every((ch) => RESET_ALPHABET.includes(ch))

// ===== ログイン中の印（セッション） =====
export const SESSION_COOKIE = 'th2_session'
export const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000 // 90日
export const SESSION_RENEW_MS = 30 * 24 * 60 * 60 * 1000 // 残りが60日を切ったら（＝30日たったら）延長する

export function newSessionToken() {
  return crypto.randomBytes(32).toString('base64url')
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

// Cookieヘッダーから1つ取り出す
export function readCookie(header, name) {
  if (typeof header !== 'string') return null
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim() || null
  }
  return null
}

// Set-Cookie の値を作る（JavaScriptから読めない HttpOnly、よそのサイトからは送られない SameSite=Lax）
export function sessionCookie(token, { secure, maxAgeMs = SESSION_TTL_MS } = {}) {
  const attrs = [`${SESSION_COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(maxAgeMs / 1000)}`]
  if (secure) attrs.push('Secure')
  return attrs.join('; ')
}

export function clearSessionCookie({ secure } = {}) {
  return sessionCookie('', { secure, maxAgeMs: 0 })
}
