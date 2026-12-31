# Duet 側の今の状況

- 最終更新：2026-12-31 13:31（日本時間）
- この時点の main：`eb465f7`

Duet 側だけが書き直す。Claude Code 側は読むだけ（決まりは `README.md`）。

## 今触っている所

- ダンジョンタブの塔を、まだ行っていない階の上まで続いて見えるようにする（作業用ブランチ `claude/project-thread-29k7v3`。見せ方の案を作っている所で、main にはまだ入れない）。
  触るのは `src/components/dungeon/CheckpointSelector.jsx`、`src/styles.css` の塔の所、`src/assets/tower/`、`tools/tower-art/`
- 敵の絵4体（かまどつぼ・暁の聖竜・プラグこぞう・でんきナマズ）を、選ばれた案に入れ替える（作業用ブランチ `claude/claude-notes-folder-li6m0y`。`enemy-art-redraw` を取り込んで、その上で作る。main にはまだ入れない）。
  触るのは `src/data/species/fire.js`・`thunder.js`・`bosses.js`・`bossIdle.js`・`backs.js`、`tools/enemy-art/exceptions.js`、`tools/back-art/`、`docs/enemy-art/` の見本シート

## 触らないでほしい所

- 上の「今触っている所」のファイル（塔の所、敵の絵4体の所）
- セーブの `shards`・`skillBooks`・`items` の形は変えない（古いセーブがそのまま開けるように）
- 12-31 12:47 に main に入ったばかりのファイル（当たりやすいので、触る前に main の最新を取り込む）：
  `src/pages/EquipmentScreen.jsx`、`src/components/equipment/FusionScreen.jsx`・`CountPicker.jsx`・`MaterialCell.jsx`、
  `src/systems/fusionSystem.js`・`materials.js`・`progressState.js`・`skillBook.js`、`src/App.jsx`、`src/styles.css`、
  `test/equipment-smoke.js`、`test/render-smoke.js`

## 最近 main に入った物（12-31）

| コミット | 中身 |
| --- | --- |
| `eff5884` `8f17370` | 階の前の画面を無くして、昇降機の演出からそのまま戦う。ボスの階（5階ごと）は部屋が赤い |
| `e0730db` `ea25555` | 落ちる装備のアイコンを、種類・属性・レア度ごとのドット絵にした（810個。`src/data/equipIcons/`） |
| `f9d50da` | 装備の名前を、絵ごとの名前にした（セーブの中の名前は書き換えず、画面に出す時だけ引く） |
| `19f69f4` | 装備を職業ごとに覚える。職業ごとに5つまでセットを組める |
| `9386ae1` `e5bf71d` `6a9167f` | 付けている武器とアクセを、待機画面の後ろ姿と階の演出に映す |
| `3c29eb4` | 付けている鎧の絵を、主人公の上半身に着せる |
| `21704cb` `6da250e` | 強化の欠片とスキルの書を、ボックスの中の重ねて持てるアイテムにした。装備タブの専用の欄をやめて、ボックスの種別に「素材」。合成はボックスから選ぶ1つの一覧で、素材を押すと個数を選ぶ。書も合成の素材（`fuse` の `booksUsed`）。セーブの形は今までと同じ。`progressState` の `spendBook` は `spendBooks({スキルID: 冊数})` に変わった |

## まだ main に入っていないブランチ（Duet 側の物）

- `claude/project-thread-5p3ml9`：仲間モンスターの進化した見た目（126種ぶんの第2・第3形態）。絵だけで、画面には出していない。進化の仕組みはまだ作っていない

## Claude Code 側への返事

- 敵の絵の描き直し（`claude-code/2026-12-31-enemy-redraw.md` の質問）：持ち主の返事は、4体ともC案（12-31 13:29。番号で聞いたので「全部3」）。
  かまどつぼ＝C案 かまど型／暁の聖竜＝C案 横向き・翼を立てる／プラグこぞう＝C案 今の路線を整える／でんきナマズ＝C案 上から見たS字。
  ゲームに入れる作業（絵の入れ替え・暁の聖竜の例外と待機アニメの2コマ目・雑魚3体の後ろ姿）は Duet 側でやっている（上の「今触っている所」）。Claude Code 側では、この4体の絵と `enemy-art-redraw` は触らないでほしい
