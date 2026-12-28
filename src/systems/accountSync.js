// アカウントとセーブの同期の進行役（React なし。Nodeのテストでもそのまま動く）
// - ログインしていなくても、ゲームは今まで通り端末内セーブで遊べる（ゲスト）
// - ログイン中は、端末のセーブが変わるたびに少し待ってからアカウントへ保存する
// - 別の端末で進めたセーブがある時は、勝手に上書きしない：
//     この端末に未保存の変更が無ければ → アカウントのセーブを読みこむ
//     この端末にも変更があれば       → どちらを使うか本人に選んでもらう
// 端末側の覚え書き（meta）：{ name, rev, dirty }
//   rev＝最後に合わせた時のアカウント側の版、dirty＝それ以降この端末で遊んで変わったか
import { applySaveToStorage, collectLocalSave, decideSync, hasProgress, saveHash, summarizeSave } from './cloudSave.js'

export const ACCOUNT_META_KEY = 'th2-account-v1' // セーブ本体（th2-save-v1:〜）とは別の場所に置く
export const UPLOAD_DELAY_MS = 2500 // 変更があってから保存するまでの待ち
export const RETRY_MS = 30_000 // 通信できなかった時のやり直し間隔
export const TRACK_DELAY_MS = 500 // 起動直後の自動の書き直し（古いセーブの補正・初期装備の配布）は「遊んで変わった」に数えない
export const RECHECK_MS = 60_000 // 画面に戻ってきた時、これ以上あいていたらアカウント側を見直す

const INITIAL = {
  status: 'checking', // checking | unavailable | guest | loggedIn
  name: null,
  hasSecret: false, // 秘密の質問を設定してあるか
  secretQuestion: null, // 選んである質問のID
  admin: false, // 運営のアカウントか（再設定コードを出せる）
  sync: 'idle', // idle | saving | saved | error | loading | conflict
  savedAt: null, // アカウント側の最終保存時刻（ミリ秒）
  error: null, // 直近のエラーコード
  busy: false, // 登録・ログイン・ログアウトの通信中
  conflict: null, // { local, server, serverUpdatedAt, serverRev }
  conflictHidden: false, // 「あとで決める」を押した
}

export function createAccountController({
  api, storage, reload, freeze = () => {}, canReload = () => true,
  setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id), now = () => Date.now(),
}) {
  let state = { ...INITIAL }
  const listeners = new Set()
  let started = false
  let tracking = false
  let writeCount = 0 // 端末のセーブが書き変わった回数（保存中に変わったかを見分ける）
  let uploading = false
  let uploadTimer = null
  let retryTimer = null
  let trackTimer = null
  let lastCheckAt = 0

  const set = (patch) => {
    state = { ...state, ...patch }
    for (const fn of listeners) fn()
  }

  // ----- 端末側の覚え書き -----
  const readMeta = () => {
    try {
      const meta = JSON.parse(storage.getItem(ACCOUNT_META_KEY))
      return meta && typeof meta.name === 'string' ? meta : null
    } catch {
      return null
    }
  }
  const writeMeta = (meta) => {
    try {
      if (meta) storage.setItem(ACCOUNT_META_KEY, JSON.stringify(meta))
      else storage.removeItem(ACCOUNT_META_KEY)
    } catch {
      // 書けなくてもゲームは止めない
    }
  }
  // 今ログインしている名前の覚え書きだけを使う（別の人が同じ端末でログインしたら、初めて合わせる扱い）
  const metaFor = (name) => {
    const meta = readMeta()
    return meta && meta.name === name ? meta : null
  }

  // サーバーが返すユーザー情報 → 状態の項目
  const userFields = (user) => ({
    name: user.name, hasSecret: Boolean(user.hasSecret), secretQuestion: user.secretQuestion || null, admin: Boolean(user.admin),
  })
  const NO_USER = { name: null, hasSecret: false, secretQuestion: null, admin: false }

  const cancelUploadTimer = () => {
    if (uploadTimer != null) clearTimer(uploadTimer)
    uploadTimer = null
  }
  const scheduleUpload = (ms = UPLOAD_DELAY_MS) => {
    cancelUploadTimer()
    uploadTimer = setTimer(() => {
      uploadTimer = null
      return uploadNow()
    }, ms)
  }
  const scheduleRetry = (fn) => {
    if (retryTimer != null) clearTimer(retryTimer)
    retryTimer = setTimer(() => {
      retryTimer = null
      return fn()
    }, RETRY_MS)
  }

  const becomeGuest = (error = null) => {
    cancelUploadTimer()
    set({ status: 'guest', ...NO_USER, sync: 'idle', savedAt: null, conflict: null, conflictHidden: false, busy: false, error })
  }

  // ----- 端末 → アカウント -----
  // baseRev：アカウント側がこの版のはず、という前提（違っていたらサーバーが断る）
  async function upload(baseRev) {
    if (uploading) return
    uploading = true
    cancelUploadTimer()
    set({ sync: 'saving', error: null })
    const name = state.name
    const data = collectLocalSave(storage)
    const countAtSnapshot = writeCount
    const res = await api.putSave(baseRev || 0, data)
    uploading = false
    if (state.status !== 'loggedIn' || state.name !== name) return // 通信中にログアウトした
    if (res.ok) {
      const dirty = writeCount !== countAtSnapshot // 送っている間にまた変わった
      writeMeta({ name, rev: res.body.rev, dirty })
      set({ sync: 'saved', savedAt: res.body.updatedAt ?? now(), conflict: null, conflictHidden: false })
      if (dirty) scheduleUpload()
    } else if (res.status === 409) {
      await openConflict()
    } else if (res.status === 401) {
      becomeGuest('not_logged_in')
    } else if (res.status === 413) {
      set({ sync: 'error', error: 'too_large' })
    } else {
      set({ sync: 'error', error: res.body?.error === 'accounts_unavailable' ? 'accounts_unavailable' : 'network' })
      scheduleRetry(uploadNow)
    }
  }

  // 覚え書きの版を前提に保存する（遊んでいる途中の自動保存）
  function uploadNow() {
    if (state.status !== 'loggedIn' || state.sync === 'conflict' || state.sync === 'loading') return Promise.resolve()
    const meta = metaFor(state.name)
    return upload(meta?.rev ?? 0)
  }

  // ----- アカウント → 端末（書き戻して画面を開き直す） -----
  async function download() {
    set({ sync: 'loading', error: null })
    const name = state.name
    const res = await api.getSave()
    if (state.status !== 'loggedIn' || state.name !== name) return
    if (res.ok) {
      try {
        applySaveToStorage(storage, res.body.data)
      } catch {
        // 端末に書けなかった（容量超過など）。元のセーブに戻してあるので、開き直さずに知らせるだけ
        set({ sync: 'error', error: 'device_full' })
        return
      }
      writeMeta({ name, rev: res.body.rev, dirty: false })
      if (metaFor(name)?.rev !== res.body.rev) {
        // 覚え書きが書けていないまま開き直すと、次の起動でまた読みこみ→開き直しをくり返してしまう
        set({ sync: 'error', error: 'device_full' })
        return
      }
      freeze() // 開き直すまでの間に、画面に残っている古い値で上書きされないようにする
      reload()
    } else if (res.status === 404) {
      await upload(0)
    } else if (res.status === 401) {
      becomeGuest('not_logged_in')
    } else {
      set({ sync: 'error', error: 'network' })
    }
  }

  // ----- どちらを使うか選んでもらう -----
  async function openConflict() {
    const name = state.name
    const res = await api.getSave()
    if (state.status !== 'loggedIn' || state.name !== name) return
    if (res.status === 404) return upload(0)
    if (res.status === 401) return becomeGuest('not_logged_in')
    if (!res.ok) {
      set({ sync: 'error', error: 'network' })
      return
    }
    const local = collectLocalSave(storage)
    if (saveHash(local) === saveHash(res.body.data)) {
      // 中身が同じなら選ぶまでもない
      writeMeta({ name, rev: res.body.rev, dirty: false })
      set({ sync: 'saved', savedAt: res.body.updatedAt, conflict: null, conflictHidden: false })
      return
    }
    set({
      sync: 'conflict',
      conflict: {
        local: summarizeSave(local), server: summarizeSave(res.body.data),
        serverUpdatedAt: res.body.updatedAt, serverRev: res.body.rev,
      },
    })
  }

  // アカウント側の様子（save＝{rev, updatedAt} か null）を受けて、次にすることを決める
  async function syncCheck(save) {
    lastCheckAt = now()
    const local = collectLocalSave(storage)
    const action = decideSync({ serverRev: save?.rev, meta: metaFor(state.name), localHasProgress: hasProgress(local) })
    if (action === 'upload') await upload(save?.rev || 0)
    else if (action === 'download') await (canReload() ? download() : openConflict()) // 探索中は勝手に開き直さない
    else if (action === 'conflict') await openConflict()
    else set({ sync: 'saved', savedAt: save?.updatedAt ?? null, conflict: null })
  }

  // ログイン状態を確かめる（起動時・画面に戻ってきた時）。同時に2回は走らせない
  let checkInFlight = null
  function check() {
    if (!checkInFlight) {
      checkInFlight = runCheck().finally(() => {
        checkInFlight = null
      })
    }
    return checkInFlight
  }
  async function runCheck() {
    const res = await api.me()
    if (res.ok) {
      set({ status: 'loggedIn', ...userFields(res.body.user), error: null })
      await syncCheck(res.body.save)
    } else if (res.status === 401) {
      becomeGuest()
    } else if (res.status === 503) {
      set({ status: 'unavailable', ...NO_USER, sync: 'idle' })
    } else if (state.status === 'checking' || state.status === 'unavailable') {
      // 通信できない。あとでやり直す（ゲームは端末内セーブでそのまま遊べる）
      set({ status: 'unavailable', ...NO_USER, sync: 'idle', error: 'network' })
      scheduleRetry(check)
    }
  }

  // 登録・ログイン・パスワードの再設定：成功したらログイン中になって、セーブを合わせる
  async function enter(call) {
    if (state.busy) return { ok: false, error: 'busy' }
    set({ busy: true, error: null })
    const res = await call()
    if (!res.ok) {
      const error = res.body?.error || 'network'
      set({ busy: false, error })
      return { ok: false, error }
    }
    set({ status: 'loggedIn', ...userFields(res.body.user), busy: false, error: null, sync: 'idle', conflict: null, conflictHidden: false })
    await syncCheck(res.body.save)
    return { ok: true }
  }

  return {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },

    start() {
      if (started) return
      started = true
      trackTimer = setTimer(() => {
        tracking = true
      }, TRACK_DELAY_MS)
      return check()
    },
    stop() {
      started = false
      tracking = false
      for (const id of [uploadTimer, retryTimer, trackTimer]) if (id != null) clearTimer(id)
      uploadTimer = retryTimer = trackTimer = null
    },

    register: (name, password, secretQuestion, secretAnswer) => enter(() => api.register(name, password, secretQuestion, secretAnswer)),
    login: (name, password) => enter(() => api.login(name, password)),

    // ----- パスワードを忘れた時 -----
    // その名前の人が選んだ秘密の質問（のID）を取ってくる
    async recoverQuestion(name) {
      const res = await api.recoverQuestion(name)
      return res.ok ? { ok: true, question: res.body.question } : { ok: false, error: res.body?.error || 'network' }
    },
    // 答え（answer）か再設定コード（code）で新しいパスワードにして、そのままログインする
    recover: (payload) => enter(() => api.recover(payload)),

    // ログイン中に秘密の質問を設定・変更する（今のパスワードが要る）
    async setSecret(password, secretQuestion, secretAnswer) {
      if (state.status !== 'loggedIn') return { ok: false, error: 'not_logged_in' }
      const res = await api.setSecret(password, secretQuestion, secretAnswer)
      if (!res.ok) {
        if (res.status === 401 && res.body?.error === 'not_logged_in') becomeGuest('not_logged_in')
        return { ok: false, error: res.body?.error || 'network' }
      }
      set(userFields(res.body.user))
      return { ok: true }
    },

    // 運営：再設定コードを出す
    async adminResetCode(name) {
      const res = await api.adminResetCode(name)
      return res.ok ? { ok: true, ...res.body } : { ok: false, error: res.body?.error || 'network' }
    },

    // ログアウト：先に未保存ぶんを保存してから。端末のセーブはそのまま残る（ゲストとして続きから遊べる）
    async logout() {
      if (state.status !== 'loggedIn' || state.busy) return { ok: false }
      set({ busy: true, error: null })
      if (metaFor(state.name)?.dirty && state.sync !== 'conflict') await uploadNow()
      const res = await api.logout()
      if (!res.ok && res.status !== 401) {
        set({ busy: false, error: 'network' })
        return { ok: false, error: 'network' }
      }
      writeMeta(null)
      becomeGuest()
      return { ok: true }
    },

    // 「どっちのセーブ？」の答え：'server'＝アカウントのセーブを使う／'local'＝この端末のセーブを使う
    async resolveConflict(choice) {
      if (state.sync !== 'conflict' || !state.conflict) return
      if (choice === 'server') await download()
      else await upload(state.conflict.serverRev)
    },
    hideConflict() {
      if (state.sync === 'conflict') set({ conflictHidden: true })
    },
    showConflict() {
      if (state.sync === 'conflict') set({ conflictHidden: false })
    },

    // 端末のセーブが書き変わった（saveStorage から呼ばれる）
    notifyLocalWrite() {
      if (!tracking) return
      writeCount++
      const meta = readMeta()
      // ログインが切れている間に遊んだ分も「変わった」と覚えておく（次に合わせる時に、黙って上書きしないため）
      if (meta && !meta.dirty) writeMeta({ ...meta, dirty: true })
      if (state.status !== 'loggedIn' || state.sync === 'conflict' || state.sync === 'loading') return
      scheduleUpload()
    },

    // 画面を離れる時：待っている保存があれば今すぐ送る
    onHidden() {
      if (uploadTimer != null) uploadNow()
    },
    // 画面に戻ってきた時：しばらくあいていたらアカウント側を見直す（別の端末で進めたかもしれない）
    onVisible() {
      if (!started) return
      if (state.status === 'unavailable' && state.error === 'network') return check()
      if (state.status !== 'loggedIn' || uploading || state.sync === 'loading' || state.sync === 'conflict') return
      if (now() - lastCheckAt < RECHECK_MS) return
      return check()
    },
    // 「もう一度試す」
    retry() {
      if (state.status === 'loggedIn') return state.sync === 'conflict' ? openConflict() : check()
      return check()
    },
  }
}
