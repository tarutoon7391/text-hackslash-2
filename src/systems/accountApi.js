// アカウントAPIの呼び出し（同じサイトの /api へ）
// 戻り値は必ず { ok, status, body }。通信できない時は status 0、APIが無い・準備中の時は status 503 にそろえる
export function createAccountApi({ fetchImpl = (...args) => fetch(...args), base = '/api' } = {}) {
  async function call(method, path, body, { keepalive = false } = {}) {
    let res
    try {
      res = await fetchImpl(base + path, {
        method,
        credentials: 'same-origin',
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        keepalive,
      })
    } catch {
      return { ok: false, status: 0, body: { error: 'network' } }
    }
    if (res.status === 204) return { ok: true, status: 204, body: null }
    const type = res.headers.get('content-type') || ''
    if (!type.includes('application/json')) {
      // JSONが返ってこない＝APIが載っていないサーバー（開発サーバーなど）。準備中として扱う
      return { ok: false, status: 503, body: { error: 'accounts_unavailable' } }
    }
    let parsed = null
    try {
      parsed = await res.json()
    } catch {
      return { ok: false, status: 503, body: { error: 'accounts_unavailable' } }
    }
    return { ok: res.ok, status: res.status, body: parsed }
  }

  return {
    me: () => call('GET', '/me'),
    register: (name, password) => call('POST', '/register', { name, password }),
    login: (name, password) => call('POST', '/login', { name, password }),
    logout: () => call('POST', '/logout'),
    getSave: () => call('GET', '/save'),
    putSave: (baseRev, data, options) => call('PUT', '/save', { baseRev, data }, options),
  }
}

// エラーコード → 画面に出す文
export const ACCOUNT_ERROR_TEXT = {
  name_too_short: '名前は2文字以上にしよう',
  name_too_long: '名前は12文字までにしよう',
  name_bad_chars: '名前に使えるのは文字・数字・「_」「-」だけ（空白や記号は使えない）',
  password_too_short: 'パスワードは8文字以上にしよう',
  password_too_long: 'パスワードは72文字までにしよう',
  password_mismatch: '確認用のパスワードが合っていない',
  name_taken: 'その名前はもう使われている。別の名前にしよう',
  bad_credentials: '名前かパスワードが違う',
  too_many_attempts: '回数が多すぎる。少し時間をおいてから試そう',
  too_large: 'セーブが大きすぎて保存できなかった',
  network: '通信できなかった。電波を確かめてもう一度',
  accounts_unavailable: 'アカウント機能は準備中',
  not_logged_in: 'ログインが切れた。もう一度ログインしよう',
  device_full: 'この端末にセーブを書きこめなかった（空き容量が足りないかもしれない）',
}

export function accountErrorText(code) {
  return ACCOUNT_ERROR_TEXT[code] || 'うまくいかなかった。少し時間をおいてもう一度'
}
