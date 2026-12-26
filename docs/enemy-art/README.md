# 敵のドット絵：仕様と作業の流れ

敵を144種まで増やすための土台。絵の書き方（仕様）・絵のルール・自動検査・見本シート・名簿がここにまとまっている。

| 物 | 場所 | 作り直すコマンド |
| --- | --- | --- |
| 種族と絵（ゲームが読む） | `src/data/species/`（属性ごと＋`bosses.js`） | 手で書く |
| 絵の色・大きさの仕組み | `src/data/enemySprites.js`、`src/components/battle/PixelSprite.jsx` | — |
| 名簿144種（計画の表） | `tools/enemy-art/roster.js` → `docs/enemy-art/roster.md` | `npm run roster` |
| 絵のルール | `docs/enemy-art/RULES.md` | — |
| 自動検査 | `tools/enemy-art/check.js` | `npm run check:sprites` |
| 見本シート（全体図） | `docs/enemy-art/overview.svg` | `npm run sheet` |
| 見本シート（検品用） | `docs/enemy-art/review.svg` | `npm run sheet:review` |
| ルールの例外 | `tools/enemy-art/exceptions.js` | 手で書く |
| 仕様の見本（下描き2枚） | `tools/enemy-art/samples.js` | 手で書く |
| テスト | `test/enemy-art-smoke.js` | `npm run smoke:enemy-art` |

`tools/` と `docs/` はゲームに入らない。ゲームが読むのは `src/` だけ。

## 絵の仕様

絵は文字のグリッドで書く。1文字が1マス。画像ファイルは使わない。

### 大きさ

| 格 | 大きさ | 戦闘画面での表示 | 置き場所 |
| --- | --- | --- | --- |
| 雑魚・エリート | 16×16 | 128px（1マス8px） | 属性ごとのファイル（`fire.js` など）の `SPRITES` |
| ボス | 24×24 | 168px（1マス7px） | `bosses.js` の `BOSS_SPRITES` |

大きさは絵の行数から自動で読む。既存ボス5体（炎の魔人・大海蛇・雷神ゴーレム・岩石巨人・光の天使）は2026-12-26に24×24へ描き直して `bosses.js` に置いた（id はそのまま。前の16×16は git の履歴にある）。

### 使える文字

| 文字 | 色 |
| --- | --- |
| `.` | 透明 |
| `o` `m` `d` `l` | 属性色の系統：輪郭（濃色）・本体・本体の影・ハイライト |
| `M` `D` `L` | 副色の系統：副色・副色の影・副色のハイライト |
| `w` `k` `r` `y` `g` | 固定色：白・黒・赤・黄・灰 |

- 属性色は属性から自動で決まる。色で属性が分かるように、体の主な色は小文字の系統で塗る
- 副色は種族ごとに1色。種族の定義に `accent: '#rrggbb'` と書くと、`M` `D` `L` がその色の濃淡になる
- 副色を決めずに `M` `D` `L` を使うと検査で止まる

### 色違い（まだゲームには出していない）

絵は同じで色だけ変える仕組み。`buildSpritePalette(属性色, { accent, variant })` の `variant` に `elder`（上位種・暗い体色）か `rare`（レア個体・金色）を渡す。色は仮。レア個体の金色は雷・光の属性色とほぼ同じに見えるので、実際に入れる時に色を決め直す。

### 種族の定義

属性ごとのファイルの `SPECIES` に1行足す。

```js
{ id: 'volcanoTurtle', name: 'カザンガメ', cycle: 1, tier: 'grunt', floors: [4], family: 'reptile', accent: '#8a7868' },
```

- `id`：絵のキーも兼ねる。名簿（roster.js）の id と同じにする。**一度出した id は変えない**（仲間の保存データが絵をこのキーで覚えていて、変えると汎用の魔獣の絵になる）
- `cycle`：何周目に出るか（1周＝30階）
- `tier`：`grunt`（雑魚）／`elite`（エリート）／`boss`（ボス）
- `floors`：5階ブロックの中で何階目に出るか。枠 a＝`[1, 2]`、b＝`[3]`、c＝`[4]`、エリート＝`[3, 4]`、ボス＝`[5]`
- `family`：系統（`src/data/enemySpecies.js` の `SPECIES_FAMILIES`）
- `accent`：副色（使う時だけ）

名前・属性・周・格・系統・階は名簿と同じでないと検査で止まる。名簿のほうを変えたい時は roster.js を先に直す。

### 今のゲームの動き

- 1周目48種の絵がそろった（2026-12-26）。ボス6体はすべて24×24。ゲームに出るのは各枠の1番目とボスだけ：1〜25階は既存20種のまま、26〜30階は闇の4種（ヤミダマ・かげネコ・おばけ布・月喰いフクロウ）。31階以降は今までどおり汎用の敵
- 1周目の残り24種（各枠の2番目とエリート）は絵と種族データだけあり、抽選とエリートの仕組みが入るまでゲームには出ない
- 2周目・3周目の種族、枠ごとの抽選、エリートは、データの形と名簿だけ用意してある。`enemyGenerator.js` はまだ対応していないので、種族ファイルに2種目の候補やエリートを足しても、ゲームに出るのは各枠の1番目だけ
- ステータスの型（硬い・素早い など）も名簿に案として書いてあるだけ

## 絵を1枚足す流れ

1. 名簿で、描く種族の id・格・立ち方・見た目のひとことを確かめる
2. RULES.md を読んで、属性ファイル（ボスは `bosses.js`）に絵を書く。1行を1文字ずつ、16行×16文字（ボスは24行×24文字）
3. 属性ファイルの `SPECIES` に種族を足す
4. `npm run check:sprites` を通す。わざとルールを破る所は `exceptions.js` に理由つきで書く
5. `npm run sheet:review -- --element fire --cycle 1` などで検品シートを作り、**画像を自分の目で見る**。シルエットの段で他の敵と見分けがつくかを確かめる
6. `npm run sheet` と `npm run roster` で全体図と名簿の表を作り直す

1枚だけ詳しく見る時は `node tools/enemy-art/check.js --only volcanoTurtle`（マスの座標つきで指摘が出る）。

## 検査のコマンド

```
npm run check:sprites              エラーがあれば止まる
npm run check:sprites -- --strict  警告でも止まる（束を出す前はこちら）
npm run check:sprites -- --all     既存の絵の参考表示と例外も全部出す
npm run smoke:enemy-art            仕様・既存の絵・検査のルール・名簿のテスト
```

指摘は3段階。

- **エラー**：直すまで止める（大きさ・文字・副色の指定・はぐれドット・輪郭・接地・ほぼ同じ絵・データと名簿の食い違い）
- **警告**：目で確かめる（1マス幅の縞・点の多さ・塗りの面積・光の向き・似ているシルエット）
- **参考**：2026-11までに描いた既存の絵と、理由つきの例外。止めない

既存の雑魚15種と汎用2枚は見た目を変えない方針なので、絵のルールは参考表示だけにしてある（既存ボス5体は24×24に描き直したので、新しい絵と同じ基準で検査する）。

## 見本シート

- 全体図（`overview.svg`）：名簿144種を属性×周で並べた進み具合の図。絵がある所だけ絵が出る
- 検品用（`review.svg`）：ゲームと同じ大きさ・同じ背景色で並べ、シルエット、小さい表示（仲間一覧56px・戦闘中20px）、検査結果を付ける

```
npm run sheet:review                                   今ある絵ぜんぶ＋仕様の見本
npm run sheet:review -- --element fire --cycle 1       火の1周目だけ
npm run sheet:review -- --tier boss --cycle 1          1周目のボスだけ
npm run sheet:review -- --ids ember,fireBat --variants その種族だけ・色違いつき
```

SVGはブラウザかGitHubでそのまま開ける。
