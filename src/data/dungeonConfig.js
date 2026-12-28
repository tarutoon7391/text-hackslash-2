// ダンジョン関連の定数（GDD 14番）
// ハードコーディング禁止のため、階層・敵・ドロップの数値はすべてここに集約する
// 「TODO」付きの数値はすべて仮値（実装後調整）

export const DUNGEON_CONFIG = {
  // チェックポイント制：5階ごとのブロック（1・6・11…がチェックポイント）
  blockSize: 5,

  // 属性ゾーンテーマ：5階ブロックごとに6属性を巡回（30階で一周し以降も継続）
  zoneRotation: ['fire', 'water', 'thunder', 'earth', 'light', 'dark'],

  // 敵の出かた（種族がいる階＝1〜90階）
  // 雑魚の階は、その枠の候補（2種）から同じ確率で1種が出る
  // eliteChance：エリートが出る階（ブロックの3・4階目）で、雑魚の代わりにエリートが出る確率（仮値・実装後調整）
  spawn: {
    eliteChance: 0.15,
  },

  // 敵のベースステータスと階層成長（実装後調整）
  // 階層倍率の式：ベース×(1 + 階層×growthPerFloor)
  // 2026-11 通しプレイのシミュレーション（剣士40人・初期装備から）で調整。
  // 前提：HPは階をまたいで持ち越し（ロビーに戻ると全回復）。雑魚4戦ぶんの消耗を抱えてボスに挑む形になるので、
  //   持ち越しなしの頃より雑魚・ボスとも弱めにしてある
  // 目安：5階ボスは3回目の挑戦あたり（通算15戦前後・Lv4・武器+3）、以降のボスは2〜4回の挑戦で越えられる
  enemy: {
    grunt: {
      base: { hp: 60, mp: 0, atk: 7, def: 6, spd: 8, crit: 5 },
      growthPerFloor: 0.07,
    },
    // エリート：雑魚とボスの間（仮値・実装後調整）。同じ階の雑魚に比べて HP1.5倍・ATKとDEFは約1.15倍・SPDと会心は同じ
    // 「一撃は少し重いくらいで、倒すのに時間がかかる敵」。階ごとの伸びは雑魚と同じなので、どの階でもこの比率のまま
    // 2026-12 簡易シミュレーション（剣士・初期装備・Lv4・武器+3で1〜5階）：エリートに会った回は、ボス前のHPが約8ポイント（最大HP比）減る
    elite: {
      base: { hp: 90, mp: 0, atk: 8, def: 7, spd: 8, crit: 5 },
      growthPerFloor: 0.07,
    },
    boss: {
      base: { hp: 100, mp: 0, atk: 11, def: 10, spd: 10, crit: 8 },
      growthPerFloor: 0.11,
    },
  },

  // 種族ごとのステータスの型（仮値・実装後調整）。同じ階・同じ格でも、種族の型で強さの出方が変わる
  // mult：その階・その格のステータスに掛ける倍率（書いていない項目は1倍）。上げ幅・下げ幅は±30%まで
  // どの型も「強い所がある代わりに弱い所がある」形にして、戦いの重さ（倒すまでに受けるダメージ）が大きく変わらないようにしてある
  // 種族がどの型かは src/data/species/ の statType。型が無い敵（91階以降の汎用の敵など）は balance
  // 2026-12-28：型の名前（硬い・素早い など）は画面に出さないことにした（戦闘の札・図鑑の札と行を消した）。強さの差そのものは残している
  //   name・tag・note は、名簿（docs/enemy-art/roster.md）と検査で使う
  // tag：戦闘画面で名前の前に出す短い札（balance は出さない）
  // 2026-12 シミュレーション（剣士・狩人・魔導士、初期装備から1〜90階）：
  //   1戦で失うHPは、差なしの時に比べて 硬い0.94〜1.05倍／素早い0.83〜1.14倍／力0.95〜1.11倍／タフ0.97〜1.06倍
  //   ブロックを1回で抜けられる割合は、どのブロックも差なしの時の±6ポイント以内
  //   素早い型は10階あたりまでは先手を取るぶん重く、それより先は軽い（深い階は敵のSPDが伸びて、どの型でも敵が先に動くため）
  statTypes: {
    balance: { name: 'バランス', tag: null, note: '差なし', mult: {} },
    tank: { name: '硬い', tag: '硬い', note: '守りが固くて遅い。一撃は軽め', mult: { hp: 1.1, def: 1.3, atk: 0.9, spd: 0.8 } },
    swift: { name: '素早い', tag: '素早い', note: '先に動くが打たれ弱い', mult: { spd: 1.3, hp: 0.8 } },
    power: { name: '力', tag: '怪力', note: '一撃が重いが守りが薄い', mult: { atk: 1.25, hp: 0.8, def: 0.8 } },
    bulky: { name: 'タフ', tag: 'タフ', note: 'HPが多いが一撃は軽い', mult: { hp: 1.3, atk: 0.8 } },
  },

  // 色違い（仮値・実装後調整）。絵は同じで色だけ違う個体。色は enemySprites.js の SPRITE_VARIANTS（キーは同じ）
  // なるのは種族がいる階（1〜90階）の雑魚だけ。エリート・ボス・91階以降の汎用の敵は色違いにならない
  // 抽選は雑魚1体ごとに1回。書いた順に確率を積んで判定する（レア個体2%、上位種6%なら、0〜2%がレア個体・2〜8%が上位種）
  // chance：出る確率／fromFloor：この階から出る（それより前の階では、当たっても普通の個体になる）
  // mult：同じ階・同じ型の雑魚のステータスに掛ける倍率（書いていない項目は1倍）
  // drops：勝った時のドロップ（雑魚の drops を上書きする項目だけ書く）／dropGrade：装備と書のレア度をどの格の表で引くか
  // 経験値の倍率と仲間になる確率は progressionConfig.js（enemyExp.variantMult、join.variantChance）
  // tag：戦闘画面や仲間の一覧で名前の前に出す短い札
  variants: {
    // レア個体：金色。強さは普通の個体と同じで、倒した時の見返りが大きい（装備が必ず落ちる・経験値3倍）。仲間になりやすい
    rare: {
      name: 'レア個体', tag: 'レア個体', note: '金色。強さは同じで、見返りが大きい',
      chance: 0.02, fromFloor: 1,
      mult: {},
      drops: { equipChance: 1, bookChance: 0.2, shards: [6, 8] },
      dropGrade: 'elite',
    },
    // 上位種：暗い体色。同じ種族の少し強い個体（HP1.25倍・ATKとDEFが1.1倍）。エリートよりは弱い
    // 最初のブロック（1〜5階）には出さない：5階のボスは3回目の挑戦あたりで越える想定なので、道中をこれ以上重くしないため
    elder: {
      name: '上位種', tag: '上位種', note: '暗い体色。同じ種族の少し強い個体',
      chance: 0.06, fromFloor: 6,
      mult: { hp: 1.25, atk: 1.1, def: 1.1 },
      drops: { equipChance: 0.3, bookChance: 0.08, shards: [3, 4] },
      dropGrade: 'grunt',
    },
  },

  // 種族スキルの使い方（仮値・実装後調整）。どの種族がどのスキルを持つかは src/data/speciesTraits.js
  // useRate：自分の番でスキルを使う確率（MPが足りる時だけ。外れたら通常攻撃）
  // casts：1戦で使える回数の目安。敵のMP＝持っているスキルのうち一番重い消費MP×casts
  // 種族がいない敵（91階以降の汎用の敵）はスキルを持たない
  enemySkills: {
    useRate: { grunt: 0.3, elite: 0.4, boss: 0.4 },
    casts: { grunt: 1, elite: 2, boss: 2 },
    // スキルで増えるダメージの釣り合い：スキルを持つ敵は、通常攻撃を少し弱める（計算は enemyGenerator.js の calcEnemyBasicPower）
    // turns：1戦の敵の行動回数の目安（格ごと）／ailment：状態異常を付けるスキルの重さの上乗せ／min：通常攻撃の倍率の下限
    balance: {
      turns: { grunt: 4, elite: 5, boss: 8 },
      ailment: 0.15,
      min: 0.7,
    },
  },

  // 種族の状態異常耐性の決まり（仮値・実装後調整）。0＝耐性なし〜1＝効かない。組み立ては speciesTraits.js の getSpeciesAilmentResists
  // ownElement：自分の属性の状態異常（火の敵なら火傷）への耐性。格ごと
  // lightAll：光の敵は自分の状態異常が無いので、代わりに全部の状態異常に少し強い（弱点の闇＝呪いは除く）
  // family：系統ごとの耐性／boss：ボスに共通の耐性
  // 弱点の属性の状態異常（火の敵に対する凍結 など）には、lightAll・family・boss の耐性は付かない
  ailmentResists: {
    ownElement: { grunt: 0.5, elite: 0.75, boss: 1 },
    lightAll: { grunt: 0.2, elite: 0.3, boss: 0.4 },
    family: {
      golem: { confusion: 0.5 },
      machine: { confusion: 0.5, curse: 0.5 },
      plant: { confusion: 0.5 },
      aberration: { confusion: 0.5 },
      spirit: { curse: 0.5 },
      dragon: { burn: 0.3, freeze: 0.3, shock: 0.3 },
    },
    boss: { freeze: 0.5 },
  },

  // 敵の見た目（ゾーン属性ごと）
  enemyIcons: {
    grunt: { fire: '🦊', water: '🐟', thunder: '🦅', earth: '🐗', light: '🦄', dark: '🦇' },
    boss: { fire: '🐲', water: '🐙', thunder: '🦖', earth: '🗿', light: '👼', dark: '😈' },
  },

  // ドロップのレア度抽選（GDD 12番。TODO: 確率は仮値・実装後調整）
  // 雑魚=コモン〜レア中心・低確率エピック／エリート=レア〜エピック中心・低確率レジェンダリー
  // ／ボス=エピック〜レジェンダリー確定・極低確率ユニーク
  dropRates: {
    grunt: { common: 0.55, rare: 0.35, epic: 0.1, legendary: 0, unique: 0 },
    elite: { common: 0, rare: 0.55, epic: 0.4, legendary: 0.05, unique: 0 },
    boss: { common: 0, rare: 0, epic: 0.65, legendary: 0.32, unique: 0.03 },
  },

  // 勝利時に何が落ちるか（TODO: 仮値・実装後調整）
  // equipChance：装備が落ちる確率／shards：欠片の個数レンジ（必ず落ちる）
  // 雑魚は素材メイン（装備はたまに）、エリートは2回に1回くらい装備、ボスは装備確定
  // bookChance：スキルの書が落ちる確率（装備より低め。ボスでも確定では落ちない）
  drops: {
    grunt: { equipChance: 0.15, bookChance: 0.06, shards: [2, 3] },
    elite: { equipChance: 0.5, bookChance: 0.1, shards: [4, 5] },
    boss: { equipChance: 1, bookChance: 0.12, shards: [6, 8] },
  },

  // ドロップ部位の重み（TODO: 仮値）
  slotWeights: { weapon: 0.5, armor: 0.3, accessory: 0.2 },

  // 装備属性の抽選重み：ゾーン属性が出やすい（他属性は1。TODO: 仮値）
  zoneElementWeight: 4,
}
