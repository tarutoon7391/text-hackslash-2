// Railway用のサーバー
// - ビルド済みのゲーム（dist）を配る
// - /api でアカウント（登録・ログイン・セーブの保管）を受け付ける
//   データベース（環境変数 DATABASE_URL）が無い時、アカウントは「準備中」になるだけで、ゲームは端末内セーブで今まで通り遊べる
import crypto from 'node:crypto'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { backfillRecords, createApiHandler } from './server/api.js'
import { nameKeyOf } from './server/auth.js'
import { createMemoryStore } from './server/memoryStore.js'
import { createPgStore } from './server/pgStore.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3000

// Railwayはプロキシ越しに届くので、相手のIPとhttpsかどうかをプロキシの情報から読む
app.set('trust proxy', 1)

// ===== アカウントの保管庫 =====
// つながるまで null（その間 /api は「準備中」を返す）。つながらなければ30秒ごとにやり直す
let store = null

async function connectStore() {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import('pg')
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 })
    pool.on('error', (err) => console.error('[account] データベース接続のエラー:', err.message))
    const candidate = createPgStore(pool)
    const tryInit = async () => {
      try {
        await candidate.init()
        store = candidate
        console.log('[account] データベースにつながった。アカウント機能は有効')
        // ランキングができる前に保存した人の記録を作る（失敗しても、アカウントとゲームはそのまま使える）
        backfillRecords(candidate)
          .then((count) => count > 0 && console.log(`[account] ランキングの記録を作った: ${count}人`))
          .catch((err) => console.error('[account] ランキングの記録を作れなかった:', err.message))
      } catch (err) {
        console.error('[account] データベースにつながらない。30秒後にやり直す:', err.message)
        setTimeout(tryInit, 30_000).unref()
      }
    }
    await tryInit()
  } else if (process.env.ACCOUNTS_MEMORY === '1') {
    // 手元で試す用：メモリの中だけに置く（サーバーを止めると消える）
    store = createMemoryStore()
    console.log('[account] メモリ保管でアカウント機能を有効にした（お試し用。再起動で消える）')
  } else {
    console.log('[account] DATABASE_URL が無いので、アカウント機能は準備中のまま（ゲームは端末内セーブで動く）')
  }
}
connectStore().catch((err) => console.error('[account] 起動時のエラー:', err.message))

// 期限切れのログイン記録を1時間ごとに掃除する
setInterval(() => {
  store?.deleteExpiredSessions().catch((err) => console.error('[account] 掃除のエラー:', err.message))
}, 60 * 60 * 1000).unref()

// 運営のアカウント名（環境変数 ADMIN_NAMES にカンマ区切り）。ここに書いた名前のアカウントだけ、再設定コードを出せる
// まだ誰も登録していない名前を書くと、その名前で先に登録した人が運営になってしまうので、登録してから書くこと
const adminKeys = new Set(String(process.env.ADMIN_NAMES || '').split(',').map((n) => nameKeyOf(n)).filter(Boolean))
if (adminKeys.size > 0) console.log(`[account] 運営のアカウント: ${adminKeys.size}人`)

app.use('/api', createApiHandler({
  getStore: () => store,
  adminNameKeys: () => adminKeys,
  // 「にせの質問」を決める種。外に出ない値からつくる（再起動しても同じ名前には同じ質問が返る）
  fakeSeed: crypto.createHash('sha256').update(`th2-fake-question:${process.env.DATABASE_URL || ''}`).digest('hex'),
}))

app.use(express.static(path.join(__dirname, 'dist')))

// SPAフォールバック（将来ルーティングを足しても動くように）
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

app.listen(PORT, () => {
  console.log(`text-hackslash-2 起動: http://localhost:${PORT}`)
})
