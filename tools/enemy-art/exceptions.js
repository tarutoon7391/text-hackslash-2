// 絵のルールの例外（わざと破っている箇所）を絵ごとに書く場所
// 例外は必ず reason（なぜ破るのか）を書く。検査の結果に「例外」として毎回表示される
//
// 書けるもの：
//   outline: 'yl'      … 輪郭なしで外周に置いてよい文字（炎の先・光の粒など）
//   detached: 12       … 本体から離して置いてよいマスの数（光の粒など）
//   bottom: true       … 地面に立つ絵だが、下端を揃えなくてよい
//   stripes: true      … 1マス幅の縞を使ってよい（歯・模様など）
//   singles: true      … 1マスだけの点が多くてもよい
//   fill: true         … 塗りの面積・大きさの目安から外れてよい
//   light: true        … 光の向きの目安から外れてよい
//   similar: ['id']    … この絵とは似ていてよい
//
// 例：
//   wispLantern: { reason: '提灯の光をわざと離している', detached: 4, outline: 'y' },

export const SPRITE_EXCEPTIONS = {}

// 2026-11までに描いた絵（既存20種＋汎用2枚）。見た目を変えない方針なので、絵のルールは「参考」として表示するだけ
// （大きさ・文字などの形式は検査する。ボス5体の16×16は24×24に描き直す予定なので止めない）
export const GENERIC_SPRITES = {
  beast: { tier: 'grunt', name: '汎用の魔獣' },
  guardian: { tier: 'boss', name: '汎用の守護者' },
}
