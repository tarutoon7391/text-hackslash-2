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
    register: (name, password, secretQuestion, secretAnswer) => call('POST', '/register', { name, password, secretQuestion, secretAnswer }),
    // 秘密の質問を設定・変更する（ログイン中。今のパスワードが要る）
    setSecret: (password, secretQuestion, secretAnswer) => call('POST', '/secret', { password, secretQuestion, secretAnswer }),
    // パスワードを忘れた時：質問を見る → 答えか再設定コードで新しいパスワードにする
    recoverQuestion: (name) => call('POST', '/recover/question', { name }),
    recover: ({ name, password, answer, code }) => call('POST', '/recover', { name, password, ...(code ? { code } : { answer }) }),
    // 運営：再設定コードを出す
    adminResetCode: (name) => call('POST', '/admin/reset-code', { name }),
    login: (name, password) => call('POST', '/login', { name, password }),
    logout: () => call('POST', '/logout'),
    getSave: () => call('GET', '/save'),
    ranking: () => call('GET', '/ranking'),
    // 人を指すのは公開ID（ランキングの行などに付いている id）。ログインの名前では探せない
    profile: (id) => call('GET', `/profile?id=${encodeURIComponent(id)}`),
    putSave: (baseRev, data, options) => call('PUT', '/save', { baseRev, data }, options),
    // フレンド：一覧と自分のフレンドコード／コードで登録／申請・受ける・断る・取り消す・やめる（相手は公開IDで指す）
    friends: () => call('GET', '/friends'),
    friendByCode: (code) => call('POST', '/friends/code', { code }),
    friendRequest: (id) => call('POST', '/friends/request', { id }),
    friendAccept: (id) => call('POST', '/friends/accept', { id }),
    friendDecline: (id) => call('POST', '/friends/decline', { id }),
    friendCancel: (id) => call('POST', '/friends/cancel', { id }),
    friendRemove: (id) => call('POST', '/friends/remove', { id }),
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
  secret_required: '秘密の質問を選ぼう',
  answer_required: '秘密の質問の答えを入れよう',
  answer_too_long: '答えは40文字までにしよう',
  bad_answer: '答えが違うか、秘密の質問が設定されていない。分からない時は運営に連絡して、再設定コードをもらおう',
  bad_code: '再設定コードが違うか、期限が切れている',
  bad_password: '今のパスワードが違う',
  forbidden: 'この操作は運営のアカウントだけができる',
  no_such_user: 'その名前のアカウントは見つからなかった',
  device_full: 'この端末にセーブを書きこめなかった（空き容量が足りないかもしれない）',
  no_such_code: 'そのフレンドコードの人は見つからなかった。もう一度確かめよう',
  friend_self: '自分はフレンドにできない',
  already_friends: 'もうフレンドになっている',
  friends_full: 'フレンドがいっぱい。だれかとフレンドをやめると空きができる',
  friends_full_other: '相手のフレンドがいっぱいだった',
  requests_full: '返事待ちの申請が多すぎる。返事を待つか、取り消してから申請しよう',
  requests_full_other: '相手に届いている申請が多すぎて、今は申請できない',
  no_request: 'その申請はもう無い（取り消されたかもしれない）',
}

export function accountErrorText(code) {
  return ACCOUNT_ERROR_TEXT[code] || 'うまくいかなかった。少し時間をおいてもう一度'
}
