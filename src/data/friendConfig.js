// フレンドの設定（サーバーと画面の両方から使う）
export const FRIEND_MAX = 50 // フレンドにできる人数の上限
export const FRIEND_REQUEST_MAX = 30 // 返事待ちの申請の上限（送った分・届いた分それぞれ）
export const FRIEND_CODE_LENGTH = 8 // フレンドコードの長さ（文字）

// 画面に出す形（4文字ずつ区切る：ABCD-EFGH）
export const formatFriendCode = (code) => (typeof code === 'string' && code.length === FRIEND_CODE_LENGTH ? `${code.slice(0, 4)}-${code.slice(4)}` : '')
