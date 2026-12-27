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

### 色違い（上位種・レア個体）

絵は同じで色だけ変える仕組み。絵のデータ（`src/data/species/`）には手を入れず、描く時（`PixelSprite.jsx`）に色を差し替える。`buildSpritePalette(属性色, { accent, variant })` の `variant` に `elder`（上位種）か `rare`（レア個体）を渡す。色の定義は `src/data/enemySprites.js` の `SPRITE_VARIANTS`。色は仮。

- 上位種（`elder`）：体色と副色を濃い紺に寄せた暗い色。属性ごとに色は違う。まわりに暗い赤の光（黒い背景で輪郭が沈まないように）
- レア個体（`rare`）：属性に関係なく全身が金色（体色＝金、副色＝濃い金、固定色の黄＝クリーム色、灰＝淡い金）。まわりに金色の光と、きらめき（白い十字が点滅。表示が48px以上の時だけ）
- 雷・光は元の体色が黄色〜クリーム色なので、レア個体との色の差が小さい。影の橙色・きらめき・名前の前の札で見分ける

ゲームでの出かた・強さ・ドロップは `src/data/dungeonConfig.js` の `variants`、経験値と仲間になる確率は `src/data/progressionConfig.js`（どれも仮値）。なるのは種族がいる階（1〜90階）の雑魚だけで、エリート・ボス・91階以降の汎用の敵はならない。敵データと仲間のデータに `variant`（`'rare'`／`'elder'`／`null`）が入り、色違いの敵はその色のまま仲間になる。`variant` が無い古いセーブは普通の個体として読む。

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
- `statType`：ステータスの型（`balance`／`tank`／`swift`／`power`／`bulky`）
- `accent`：副色（使う時だけ）

名前・属性・周・格・系統・型・階は名簿と同じでないと検査で止まる。名簿のほうを変えたい時は roster.js を先に直す。

### 今のゲームの動き

- 名簿144種ぜんぶに絵があり、1〜90階で144種ぜんぶが出る（2026-12-27 に抽選とエリートを入れた）。ボス18体は24×24
- **枠ごとの抽選**：雑魚の階（ブロックの1〜4階目）は、その枠の候補2種から同じ確率で1種が出る。枠は a＝1・2階目／b＝3階目／c＝4階目。1階と2階は別々に抽選するので、違う敵が出ることもある
- **エリート**：ブロックの3・4階目で、15%の確率で雑魚の代わりに出る（1ブロックに1種）。同じ階の雑魚に比べて HP1.5倍・ATKとDEFは約1.15倍。装備が2回に1回くらい落ち（レア〜エピック中心）、経験値は雑魚の2.5倍、仲間になる確率は1%。戦闘画面では名前の前に「エリート」の札が出る
- ボスの階（5階目）は今までどおり、その属性・その周のボスが必ず出る
- 数値の置き場所：出る確率と強さ・ドロップは `src/data/dungeonConfig.js`（`spawn.eliteChance`、`enemy.elite`、`dropRates.elite`、`drops.elite`）、経験値と仲間になる確率は `src/data/progressionConfig.js`（`enemyExp.elite`、`join.eliteChance`）。どれも仮値
- 抽選のコード：その階の候補は `src/data/enemySpecies.js` の `getSpawnTableForFloor`、実際に引くのは `src/systems/enemyGenerator.js` の `rollSpeciesForFloor`
- 何周目までゲームに出すかは `src/data/enemySpecies.js` の `PLAYABLE_CYCLES`（今は3。名簿が3周目までなので、これがいちばん上）。91階以降は今までどおり汎用の敵（抽選もエリートも無い）
- 仲間の保存データには種族ID（`speciesId`）も入る。絵は今までどおり `sprite` のキーで覚えていて、種族IDが無い古いセーブは読み込む時に絵のキー名から補う
- **ステータスの型**（2026-12-27 に入れた）：敵の強さは「階」×「格」×「種族の型」で決まる。型は5つで、倍率はどれも仮値
  - バランス：差なし（型を入れる前と同じ強さ）
  - 硬い：HP×1.1・DEF×1.3・ATK×0.9・SPD×0.8
  - 素早い：SPD×1.3・HP×0.8
  - 力：ATK×1.25・HP×0.8・DEF×0.8
  - タフ：HP×1.3・ATK×0.8
  - どの型も「強い所がある代わりに弱い所がある」形で、1戦で受けるダメージが大きく変わらないようにしてある。雑魚・エリート・ボスに同じ倍率が掛かる
  - 戦闘画面では、バランス以外の敵の名前の前に小さな札（硬い／素早い／怪力／タフ）が出る
  - 倍率の置き場所は `src/data/dungeonConfig.js` の `statTypes`、種族がどの型かは `src/data/species/` の `statType`、計算は `src/systems/enemyGenerator.js` の `calcEnemyStats`
  - 91階以降の汎用の敵はバランス。仲間は、仲間にした時のステータスをそのまま持つ（すでにいる仲間の値は変わらない）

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
