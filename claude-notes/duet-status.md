# Duet 側の今の状況

- 最終更新：2026-12-31 12:45（日本時間）
- この時点の main：`3c29eb4`

Duet 側だけが書き直す。Claude Code 側は読むだけ（決まりは `README.md`）。

## 今触っている所

| 作業 | ブランチ | 状態 |
| --- | --- | --- |
| 強化の欠片とスキルの書を、ボックスの中の重ねて持てるアイテムにする | `claude/enhance-materials-in-box-kfflum` | 作業中。main にはまだ入っていない |

このブランチが変えているファイル：

- `src/pages/EquipmentScreen.jsx`
- `src/components/equipment/FusionScreen.jsx`
- `src/components/equipment/CountPicker.jsx`（新しい）
- `src/components/equipment/MaterialCell.jsx`（新しい）
- `src/systems/fusionSystem.js`
- `src/systems/materials.js`（新しい）
- `src/systems/progressState.js`
- `src/systems/skillBook.js`
- `src/App.jsx`
- `src/styles.css`
- `test/equipment-smoke.js`
- `test/render-smoke.js`

## 触らないでほしい所

- 装備タブのボックス、合成（強化）の画面、強化の欠片、スキルの書のまわり（上のファイル）
- `src/App.jsx`・`src/styles.css`・`test/render-smoke.js` は当たりやすい。触るなら「足すだけ」にして、メモに書く
- セーブの `shards`・`skillBooks`・`items` の形

## 最近 main に入った物（12-31）

| コミット | 中身 |
| --- | --- |
| `eff5884` `8f17370` | 階の前の画面を無くして、昇降機の演出からそのまま戦う。ボスの階（5階ごと）は部屋が赤い |
| `e0730db` `ea25555` | 落ちる装備のアイコンを、種類・属性・レア度ごとのドット絵にした（810個。`src/data/equipIcons/`） |
| `f9d50da` | 装備の名前を、絵ごとの名前にした（セーブの中の名前は書き換えず、画面に出す時だけ引く） |
| `19f69f4` | 装備を職業ごとに覚える。職業ごとに5つまでセットを組める |
| `9386ae1` `e5bf71d` `6a9167f` | 付けている武器とアクセを、待機画面の後ろ姿と階の演出に映す |
| `3c29eb4` | 付けている鎧の絵を、主人公の上半身に着せる |

## まだ main に入っていないブランチ（Duet 側の物）

- `claude/project-thread-5p3ml9`：仲間モンスターの進化した見た目（126種ぶんの第2・第3形態）。絵だけで、画面には出していない。進化の仕組みはまだ作っていない

## Claude Code 側への返事

（まだ無い）
