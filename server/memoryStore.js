// メモリの中だけの保管庫（テスト用・手元で試す用）
// 本番は pgStore.js（PostgreSQL）を使う。どちらも同じ関数をそろえている
// あとから書き変えられるユーザーの項目（pgStore.js と同じ）
export const USER_FIELDS = ['passwordHash', 'secretQuestion', 'secretAnswerHash', 'resetCodeHash', 'resetCodeExpiresAt']

export function createMemoryStore({ now = () => Date.now() } = {}) {
  const users = new Map() // id → {id, name, nameKey, passwordHash, createdAt}
  const byKey = new Map() // nameKey → id
  const sessions = new Map() // tokenHash → {userId, expiresAt}
  const saves = new Map() // userId → {rev, data(JSON文字列), updatedAt}
  let nextId = 1

  return {
    async init() {},
    async close() {},

    // 名前がすでに使われていたら null
    async createUser({ name, nameKey, passwordHash, secretQuestion = null, secretAnswerHash = null }) {
      if (byKey.has(nameKey)) return null
      const user = {
        id: nextId++, name, nameKey, passwordHash, secretQuestion, secretAnswerHash,
        resetCodeHash: null, resetCodeExpiresAt: null, createdAt: now(),
      }
      users.set(user.id, user)
      byKey.set(nameKey, user.id)
      return { ...user }
    },
    async findUserByNameKey(nameKey) {
      const id = byKey.get(nameKey)
      return id ? { ...users.get(id) } : null
    },
    async findUserById(id) {
      const user = users.get(id)
      return user ? { ...user } : null
    },

    // 変えられるのは USER_FIELDS にある項目だけ
    async updateUser(id, patch) {
      const user = users.get(id)
      if (!user) return null
      for (const field of USER_FIELDS) if (field in patch) user[field] = patch[field]
      return { ...user }
    },

    async deleteSessionsForUser(userId) {
      for (const [k, s] of sessions) if (s.userId === userId) sessions.delete(k)
    },

    async createSession({ tokenHash, userId, expiresAt }) {
      sessions.set(tokenHash, { userId, expiresAt })
    },
    // 期限切れは無いものとして扱う
    async findSession(tokenHash) {
      const s = sessions.get(tokenHash)
      if (!s) return null
      if (s.expiresAt <= now()) {
        sessions.delete(tokenHash)
        return null
      }
      return { ...s }
    },
    async extendSession(tokenHash, expiresAt) {
      const s = sessions.get(tokenHash)
      if (s) s.expiresAt = expiresAt
    },
    async deleteSession(tokenHash) {
      sessions.delete(tokenHash)
    },
    async deleteExpiredSessions() {
      for (const [k, s] of sessions) if (s.expiresAt <= now()) sessions.delete(k)
    },

    // セーブの版（rev）と更新時刻だけ
    async getSaveInfo(userId) {
      const s = saves.get(userId)
      return s ? { rev: s.rev, updatedAt: s.updatedAt } : null
    },
    async getSave(userId) {
      const s = saves.get(userId)
      return s ? { rev: s.rev, updatedAt: s.updatedAt, data: JSON.parse(s.data) } : null
    },
    // baseRev が今の版と同じ時だけ書きこむ（別の端末が先に書いていたら conflict）
    // baseRev が null/0 は「まだセーブが無いはず」という意味
    async putSave(userId, baseRev, data) {
      const current = saves.get(userId)
      const currentRev = current ? current.rev : 0
      if ((baseRev || 0) !== currentRev) {
        return { ok: false, rev: currentRev, updatedAt: current ? current.updatedAt : null }
      }
      const next = { rev: currentRev + 1, data: JSON.stringify(data), updatedAt: now() }
      saves.set(userId, next)
      return { ok: true, rev: next.rev, updatedAt: next.updatedAt }
    },
  }
}
