// ランキングの設定（サーバーと画面の両方から使う）
export const RANKING_LIMIT = 50 // 一覧に出すのは上位何人までか（自分の順位は、これより下でも別に出す）
export const RANKING_CACHE_MS = 30_000 // サーバーが一覧を覚えておく時間（誰かの記録が変わったらすぐ作り直す）
export const MAX_RANKED_FLOOR = 9999 // これより深い階の値は、おかしなデータとして数えない

// 並び：画面の切り替えの順
export const RANKING_BOARDS = {
  floor: { id: 'floor', label: '最高到達階' },
  level: { id: 'level', label: '最大レベル' },
}
export const RANKING_BOARD_IDS = Object.keys(RANKING_BOARDS)
