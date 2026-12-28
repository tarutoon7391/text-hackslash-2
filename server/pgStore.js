// PostgreSQL の保管庫（本番用）。memoryStore.js と同じ関数をそろえている
// - 表は起動時に「無ければ作る」。あとから列を足す時も、ここに「無ければ足す」を書き足す
// - セーブは端末のセーブ（キーごとの値）をまとめて1つのJSON文字列として置く（中身には手を加えない）。
//   形の補正は今まで通りゲーム側が読みこむ時に行う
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
`

const ms = (value) => (value == null ? null : new Date(value).getTime())
const toUser = (row) => row && {
  id: Number(row.id), name: row.name, nameKey: row.name_key, passwordHash: row.password_hash,
  secretQuestion: row.secret_question ?? null, secretAnswerHash: row.secret_answer_hash ?? null,
  resetCodeHash: row.reset_code_hash ?? null, resetCodeExpiresAt: ms(row.reset_code_expires_at),
  createdAt: new Date(row.created_at).getTime(),
}
// あとから書き変えられるユーザーの項目 → 列名（ここに無いものは updateUser で変えられない）
const USER_COLUMNS = {
  passwordHash: 'password_hash', secretQuestion: 'secret_question', secretAnswerHash: 'secret_answer_hash',
  resetCodeHash: 'reset_code_hash', resetCodeExpiresAt: 'reset_code_expires_at',
}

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
  }
}
