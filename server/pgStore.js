// PostgreSQL の保管庫（本番用）。memoryStore.js と同じ関数をそろえている
// - 表は起動時に「無ければ作る」。あとから列を足す時も、ここに「無ければ足す」を書き足す
// - セーブは端末のセーブ（キーごとの値）をまとめて1つのJSON文字列として置く（中身には手を加えない）。
//   形の補正は今まで通りゲーム側が読みこむ時に行う
// - public_id は、画面やAPIで「この人」を指すためのID（連番の id やログインの名前の代わりに外へ出す）。
//   データベースが自動で付けるので、前からいる人にも付く
// - フレンド（th2_friends）は2人で1行（小さいIDを user_a に入れる）。返事待ちの申請は th2_friend_requests。
//   フレンドコード（th2_users.friend_code）は、初めてフレンドの画面を開いた時に付ける
// - ランキングの記録（th2_records）は、セーブから取り出した最高到達階・最大レベルと、人に見せるプロフィールの控え。
//   ランキングを出すたびに全員のセーブを開かなくて済むように、保存のたびに書きかえる
import { isPublicId } from './auth.js'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS th2_users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE th2_users ADD COLUMN IF NOT EXISTS secret_question TEXT;
ALTER TABLE th2_users ADD COLUMN IF NOT EXISTS secret_answer_hash TEXT;
ALTER TABLE th2_users ADD COLUMN IF NOT EXISTS reset_code_hash TEXT;
ALTER TABLE th2_users ADD COLUMN IF NOT EXISTS reset_code_expires_at TIMESTAMPTZ;
ALTER TABLE th2_users ADD COLUMN IF NOT EXISTS public_id UUID NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS th2_users_public_id_idx ON th2_users (public_id);
CREATE TABLE IF NOT EXISTS th2_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES th2_users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS th2_sessions_expires_idx ON th2_sessions (expires_at);
CREATE TABLE IF NOT EXISTS th2_saves (
  user_id BIGINT PRIMARY KEY REFERENCES th2_users(id) ON DELETE CASCADE,
  rev INTEGER NOT NULL,
  data TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS th2_records (
  user_id BIGINT PRIMARY KEY REFERENCES th2_users(id) ON DELETE CASCADE,
  save_rev INTEGER NOT NULL,
  floor INTEGER NOT NULL,
  floor_at TIMESTAMPTZ NOT NULL,
  level INTEGER NOT NULL,
  level_at TIMESTAMPTZ NOT NULL,
  job_id TEXT,
  icon TEXT,
  profile TEXT
);
ALTER TABLE th2_users ADD COLUMN IF NOT EXISTS friend_code TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS th2_users_friend_code_idx ON th2_users (friend_code);
CREATE TABLE IF NOT EXISTS th2_friends (
  user_a BIGINT NOT NULL REFERENCES th2_users(id) ON DELETE CASCADE,
  user_b BIGINT NOT NULL REFERENCES th2_users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_a, user_b),
  CHECK (user_a < user_b)
);
CREATE INDEX IF NOT EXISTS th2_friends_b_idx ON th2_friends (user_b);
CREATE TABLE IF NOT EXISTS th2_friend_requests (
  from_id BIGINT NOT NULL REFERENCES th2_users(id) ON DELETE CASCADE,
  to_id BIGINT NOT NULL REFERENCES th2_users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (from_id, to_id),
  CHECK (from_id <> to_id)
);
CREATE INDEX IF NOT EXISTS th2_friend_requests_to_idx ON th2_friend_requests (to_id);
`

const ms = (value) => (value == null ? null : new Date(value).getTime())
const toUser = (row) => row && {
  id: Number(row.id), publicId: row.public_id, name: row.name, nameKey: row.name_key, passwordHash: row.password_hash,
  secretQuestion: row.secret_question ?? null, secretAnswerHash: row.secret_answer_hash ?? null,
  resetCodeHash: row.reset_code_hash ?? null, resetCodeExpiresAt: ms(row.reset_code_expires_at), friendCode: row.friend_code ?? null,
  createdAt: new Date(row.created_at).getTime(),
}
// あとから書き変えられるユーザーの項目 → 列名（ここに無いものは updateUser で変えられない）
const USER_COLUMNS = {
  passwordHash: 'password_hash', secretQuestion: 'secret_question', secretAnswerHash: 'secret_answer_hash',
  resetCodeHash: 'reset_code_hash', resetCodeExpiresAt: 'reset_code_expires_at',
}

// ランキングの種類 → 数字の列と、達成した時刻の列（SQLに入れる列名はここにあるものだけ）
const RECORD_COLUMNS = { floor: { col: 'floor', at: 'floor_at' }, level: { col: 'level', at: 'level_at' } }

// pool は pg の Pool（query(text, params) があれば何でもよい）
export function createPgStore(pool) {
  const q = (text, params) => pool.query(text, params)

  return {
    async init() {
      await q(SCHEMA)
    },
    async close() {
      await pool.end?.()
    },

    async createUser({ name, nameKey, passwordHash, secretQuestion = null, secretAnswerHash = null }) {
      const { rows } = await q(
        `INSERT INTO th2_users (name, name_key, password_hash, secret_question, secret_answer_hash)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (name_key) DO NOTHING RETURNING *`,
        [name, nameKey, passwordHash, secretQuestion, secretAnswerHash],
      )
      return toUser(rows[0]) || null
    },
    async updateUser(id, patch) {
      const sets = []
      const params = [id]
      for (const [field, column] of Object.entries(USER_COLUMNS)) {
        if (!(field in patch)) continue
        const value = field === 'resetCodeExpiresAt' && patch[field] != null ? new Date(patch[field]) : patch[field]
        params.push(value)
        sets.push(`${column} = $${params.length}`)
      }
      if (sets.length === 0) return this.findUserById(id)
      const { rows } = await q(`UPDATE th2_users SET ${sets.join(', ')} WHERE id = $1 RETURNING *`, params)
      return toUser(rows[0]) || null
    },
    async deleteSessionsForUser(userId) {
      await q('DELETE FROM th2_sessions WHERE user_id = $1', [userId])
    },
    async findUserByNameKey(nameKey) {
      const { rows } = await q('SELECT * FROM th2_users WHERE name_key = $1', [nameKey])
      return toUser(rows[0]) || null
    },
    async findUserById(id) {
      const { rows } = await q('SELECT * FROM th2_users WHERE id = $1', [id])
      return toUser(rows[0]) || null
    },

    // 外に出してよいID（publicId）で探す
    async findUserByPublicId(publicId) {
      if (!isPublicId(publicId)) return null
      const { rows } = await q('SELECT * FROM th2_users WHERE public_id = $1', [publicId])
      return toUser(rows[0]) || null
    },

    async createSession({ tokenHash, userId, expiresAt }) {
      await q('INSERT INTO th2_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [tokenHash, userId, new Date(expiresAt)])
    },
    async findSession(tokenHash) {
      const { rows } = await q('SELECT user_id, expires_at FROM th2_sessions WHERE token_hash = $1 AND expires_at > now()', [tokenHash])
      return rows[0] ? { userId: Number(rows[0].user_id), expiresAt: ms(rows[0].expires_at) } : null
    },
    async extendSession(tokenHash, expiresAt) {
      await q('UPDATE th2_sessions SET expires_at = $2 WHERE token_hash = $1', [tokenHash, new Date(expiresAt)])
    },
    async deleteSession(tokenHash) {
      await q('DELETE FROM th2_sessions WHERE token_hash = $1', [tokenHash])
    },
    async deleteExpiredSessions() {
      await q('DELETE FROM th2_sessions WHERE expires_at <= now()')
    },

    async getSaveInfo(userId) {
      const { rows } = await q('SELECT rev, updated_at FROM th2_saves WHERE user_id = $1', [userId])
      return rows[0] ? { rev: rows[0].rev, updatedAt: ms(rows[0].updated_at) } : null
    },
    async getSave(userId) {
      const { rows } = await q('SELECT rev, updated_at, data FROM th2_saves WHERE user_id = $1', [userId])
      return rows[0] ? { rev: rows[0].rev, updatedAt: ms(rows[0].updated_at), data: JSON.parse(rows[0].data) } : null
    },
    // 版が合う時だけ書きこむ。1つのSQLで「確かめて書く」ので、2台が同時に書いても片方だけが通る
    async putSave(userId, baseRev, data) {
      const json = JSON.stringify(data)
      const base = baseRev || 0
      const { rows } = base === 0
        ? await q(
          'INSERT INTO th2_saves (user_id, rev, data) VALUES ($1, 1, $2) ON CONFLICT (user_id) DO NOTHING RETURNING rev, updated_at',
          [userId, json],
        )
        : await q(
          'UPDATE th2_saves SET rev = rev + 1, data = $3, updated_at = now() WHERE user_id = $1 AND rev = $2 RETURNING rev, updated_at',
          [userId, base, json],
        )
      if (rows[0]) return { ok: true, rev: rows[0].rev, updatedAt: ms(rows[0].updated_at) }
      const current = await this.getSaveInfo(userId)
      return { ok: false, rev: current ? current.rev : 0, updatedAt: current ? current.updatedAt : null }
    },

    // ===== ランキングの記録 =====
    // record：{ floor, level, jobId, icon, profile }／saveRev：どの版のセーブから取り出したか（古い版の記録で上書きしない）
    // 達成した時刻（floor_at・level_at）は、数字が変わった時だけ新しくする
    async putRecord(userId, saveRev, record, at = Date.now()) {
      await q(
        `INSERT INTO th2_records AS r (user_id, save_rev, floor, floor_at, level, level_at, job_id, icon, profile)
         VALUES ($1, $2, $3, $4, $5, $4, $6, $7, $8)
         ON CONFLICT (user_id) DO UPDATE SET
           save_rev = EXCLUDED.save_rev,
           floor_at = CASE WHEN r.floor = EXCLUDED.floor THEN r.floor_at ELSE EXCLUDED.floor_at END,
           floor = EXCLUDED.floor,
           level_at = CASE WHEN r.level = EXCLUDED.level THEN r.level_at ELSE EXCLUDED.level_at END,
           level = EXCLUDED.level, job_id = EXCLUDED.job_id, icon = EXCLUDED.icon, profile = EXCLUDED.profile
         WHERE r.save_rev < EXCLUDED.save_rev`,
        [userId, saveRev, record.floor, new Date(at), record.level, record.jobId, record.icon ? JSON.stringify(record.icon) : null,
          record.profile ? JSON.stringify(record.profile) : null],
      )
    },
    // セーブはあるのに記録がまだ無い人（この表ができる前に保存した人）
    async listSavesWithoutRecord(limit = 50) {
      const { rows } = await q(
        `SELECT s.user_id, s.rev, s.updated_at, s.data FROM th2_saves s
         LEFT JOIN th2_records r ON r.user_id = s.user_id WHERE r.user_id IS NULL ORDER BY s.user_id LIMIT $1`,
        [limit],
      )
      return rows.map((row) => ({ userId: Number(row.user_id), rev: row.rev, updatedAt: ms(row.updated_at), data: JSON.parse(row.data) }))
    },
    // 上位の人（board：'floor' か 'level'）。同じ数字は同じ順位で、先に達成した人が上に並ぶ
    async listRanking(board, limit) {
      const { col, at } = RECORD_COLUMNS[board]
      const { rows } = await q(
        `SELECT r.user_id, u.public_id, u.name, r.${col} AS value, r.job_id, r.icon, RANK() OVER (ORDER BY r.${col} DESC) AS rank
         FROM th2_records r JOIN th2_users u ON u.id = r.user_id
         ORDER BY r.${col} DESC, r.${at} ASC, r.user_id ASC LIMIT $1`,
        [limit],
      )
      return rows.map((row) => ({
        userId: Number(row.user_id), id: row.public_id, rank: Number(row.rank), name: row.name, value: row.value,
        jobId: row.job_id ?? null, icon: row.icon ? JSON.parse(row.icon) : null,
      }))
    },
    // 1人ぶんの順位（まだ記録が無ければ null）
    async getRank(board, userId) {
      const { col } = RECORD_COLUMNS[board]
      const { rows } = await q(
        `SELECT me.${col} AS value, me.job_id, u.public_id, (SELECT count(*) FROM th2_records o WHERE o.${col} > me.${col}) + 1 AS rank
         FROM th2_records me JOIN th2_users u ON u.id = me.user_id WHERE me.user_id = $1`,
        [userId],
      )
      return rows[0] ? { id: rows[0].public_id, rank: Number(rows[0].rank), value: rows[0].value, jobId: rows[0].job_id ?? null } : null
    },
    // ほかの人に見せるプロフィールの控え（まだ記録が無ければ null）
    async getProfile(userId) {
      const { rows } = await q('SELECT floor, icon, profile FROM th2_records WHERE user_id = $1', [userId])
      const row = rows[0]
      return row ? { floor: row.floor, icon: row.icon ? JSON.parse(row.icon) : null, profile: row.profile ? JSON.parse(row.profile) : null } : null
    },

    // ===== フレンド =====
    // フレンドコードを返す。まだ無ければ付ける（makeCode：新しいコードを作る関数。ほかの人と重なったら作り直す）
    async ensureFriendCode(userId, makeCode) {
      for (let i = 0; i < 8; i++) {
        const { rows } = await q('SELECT friend_code FROM th2_users WHERE id = $1', [userId])
        if (!rows[0]) return null
        if (rows[0].friend_code) return rows[0].friend_code
        try {
          const set = await q('UPDATE th2_users SET friend_code = $2 WHERE id = $1 AND friend_code IS NULL RETURNING friend_code', [userId, makeCode()])
          if (set.rows[0]) return set.rows[0].friend_code
        } catch (err) {
          if (err?.code !== '23505') throw err // 23505＝ほかの人と重なった。作り直す
        }
      }
      throw new Error('friend code could not be assigned')
    },
    async findUserByFriendCode(code) {
      const { rows } = await q('SELECT * FROM th2_users WHERE friend_code = $1', [code])
      return toUser(rows[0]) || null
    },
    async areFriends(a, b) {
      const { rows } = await q('SELECT 1 FROM th2_friends WHERE user_a = $1 AND user_b = $2', a < b ? [a, b] : [b, a])
      return rows.length > 0
    },
    // フレンドにする（2人の間の申請は、どちら向きも片づける）。戻り値：新しくフレンドになったか
    async addFriend(a, b, at = Date.now()) {
      await q('DELETE FROM th2_friend_requests WHERE (from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1)', [a, b])
      if (a === b) return false
      const { rows } = await q(
        'INSERT INTO th2_friends (user_a, user_b, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING user_a',
        [...(a < b ? [a, b] : [b, a]), new Date(at)],
      )
      return rows.length > 0
    },
    async removeFriend(a, b) {
      const { rows } = await q('DELETE FROM th2_friends WHERE user_a = $1 AND user_b = $2 RETURNING user_a', a < b ? [a, b] : [b, a])
      return rows.length > 0
    },
    // フレンドの相手（新しくなった順）
    async listFriendIds(userId) {
      const { rows } = await q(
        `SELECT CASE WHEN user_a = $1 THEN user_b ELSE user_a END AS other, created_at FROM th2_friends
         WHERE user_a = $1 OR user_b = $1 ORDER BY created_at DESC, other ASC`,
        [userId],
      )
      return rows.map((row) => ({ userId: Number(row.other), at: ms(row.created_at) }))
    },
    async hasRequest(from, to) {
      const { rows } = await q('SELECT 1 FROM th2_friend_requests WHERE from_id = $1 AND to_id = $2', [from, to])
      return rows.length > 0
    },
    async addRequest(from, to, at = Date.now()) {
      if (from === to) return false
      const { rows } = await q(
        'INSERT INTO th2_friend_requests (from_id, to_id, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING from_id',
        [from, to, new Date(at)],
      )
      return rows.length > 0
    },
    async removeRequest(from, to) {
      const { rows } = await q('DELETE FROM th2_friend_requests WHERE from_id = $1 AND to_id = $2 RETURNING from_id', [from, to])
      return rows.length > 0
    },
    // 返事待ちの申請（届いた分・送った分。どちらも新しい順）
    async listRequestIds(userId) {
      const { rows } = await q(
        'SELECT from_id, to_id, created_at FROM th2_friend_requests WHERE from_id = $1 OR to_id = $1 ORDER BY created_at DESC, from_id ASC, to_id ASC',
        [userId],
      )
      const incoming = []
      const outgoing = []
      for (const row of rows) {
        if (Number(row.to_id) === userId) incoming.push({ userId: Number(row.from_id), at: ms(row.created_at) })
        else outgoing.push({ userId: Number(row.to_id), at: ms(row.created_at) })
      }
      return { incoming, outgoing }
    },
    // 一覧に出す1人ぶんの控え（名前・公開ID・到達階・最大レベル・アイコン）。セーブがまだ無い人は数字が null
    async getCards(userIds) {
      if (userIds.length === 0) return []
      const { rows } = await q(
        `SELECT u.id, u.public_id, u.name, r.floor, r.level, r.job_id, r.icon FROM th2_users u
         LEFT JOIN th2_records r ON r.user_id = u.id WHERE u.id = ANY($1::bigint[])`,
        [userIds],
      )
      return rows.map((row) => ({
        userId: Number(row.id), id: row.public_id, name: row.name, floor: row.floor ?? null, level: row.level ?? null,
        jobId: row.job_id ?? null, icon: row.icon ? JSON.parse(row.icon) : null,
      }))
    },
  }
}
