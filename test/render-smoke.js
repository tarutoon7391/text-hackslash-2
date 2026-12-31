// 画面レンダリングのスモークテスト：node test/render-smoke.js で実行
// viteのSSR変換を使ってJSXコンポーネントをNode上で読み込み、renderToStringで
// 初期描画がクラッシュしないことを確認する（タップ操作後の分岐は対象外）
// - ロビー（App）
// - 装備管理画面（ドロップ品あり・スロット/タブ/ボックスの素材）
// - 合成画面／勝った時のテキスト（結果画面は無い）

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const server = await createServer({ root, server: { middlewareMode: true }, logLevel: 'error' })

// renderToStringはテキスト区切りに<!-- -->を挟むため、文字列判定の前に除去する
// 絵文字は自作ドット絵アイコン（SVG）に差し替わって出力されるので、判定しやすいよう元の絵文字に戻す
const render = (element) =>
  renderToString(element)
    .replace(/<!--.*?-->/g, '')
    .replace(/<svg class="pixel-icon"[^>]*data-emoji="([^"]*)"[^>]*>.*?<\/svg>/g, '$1')

let passCount = 0
let failCount = 0

function check(label, cond, detail = '') {
  if (cond) {
    passCount++
    console.log(`  ✅ ${label}`)
  } else {
    failCount++
    console.log(`  ❌ ${label} ${detail}`)
  }
}

try {
  // ============================================================
  console.log('====== 1. ロビー（App） ======')
  const { default: App } = await server.ssrLoadModule('/src/App.jsx')
  // SSRではuseEffectが動かないため初期装備は未付与＝インベントリ空・未装備の状態が描画される
  const lobbyHtml = render(React.createElement(App))
  check('ロビーが描画できる', lobbyHtml.includes('player-bar'))
  check('フッターナビが表示される',
    ['ダンジョン', '装備', '仲間', '図鑑', '辞典'].every((label) => lobbyHtml.includes(label)))
  // ダンジョンタブは出発に関わる最低限だけ（職業の一覧と装備スロットは装備タブへ移した）
  check('ダンジョンタブ：チェックポイントと出発ボタンがある', lobbyHtml.includes('出発チェックポイント') && lobbyHtml.includes('1階から出発！'))
  check('ダンジョンタブ：装備スロットの一覧は出さない', !lobbyHtml.includes('現在の装備') && !lobbyHtml.includes('lobby-equip-slot'))
  check('ダンジョンタブ：初めて遊ぶ時だけ、最初の職業を選ぶ欄が出る（使える武器種つき）',
    lobbyHtml.includes('最初の職業を選ぼう') && lobbyHtml.includes('剣・大剣') && !lobbyHtml.includes('出発の準備'))
  check('テスト用サンプル武器の表示が無い', !lobbyHtml.includes('テスト用サンプル'))
  // SSRの初期状態＝未装備・初回フラグfalseなので「職業タップで自動装備」の案内が出る
  check('初回は職業選択で自動装備される案内が出る', lobbyHtml.includes('職業を選ぶと初期装備が自動で装備される'))

  // ============================================================
  console.log('\n====== 2. 装備管理画面 ======')
  const { default: EquipmentScreen } = await server.ssrLoadModule('/src/pages/EquipmentScreen.jsx')
  const { useEquipmentState } = await server.ssrLoadModule('/src/systems/equipmentState.js')
  const { generateLoot } = await server.ssrLoadModule('/src/systems/lootSystem.js')
  const { createSeededRng } = await server.ssrLoadModule('/src/systems/weaponGenerator.js')
  const { createStarterEquipment } = await server.ssrLoadModule('/src/data/starterEquipment.js')

  // シード付きでドロップ品を量産（武器・防具・アクセが混ざる）＋初期装備一式
  const rng = createSeededRng(123)
  const items = []
  for (let floor = 1; floor <= 15; floor++) {
    items.push(generateLoot({ floor, grade: floor % 5 === 0 ? 'boss' : 'grunt', rng }))
  }
  items.push(...createStarterEquipment())
  check('テスト用ドロップに武器がある', items.some((it) => it.slot === 'weapon'))

  // フックはコンポーネント内でしか呼べないため、ラッパー経由で実体を渡す
  function EquipmentWrapper(props) {
    const equipment = useEquipmentState()
    return React.createElement(EquipmentScreen, {
      jobId: 'swordsman',
      jobLevel: 3,
      ...props,
      items,
      equipment,
      shards: { 1: 5, 2: 2 },
      books: { fire_1_1: 2, water_2_1: 1 },
      onSpendShards: () => {},
      onSpendBooks: () => {},
      onRemoveItems: () => {},
      onUpdateItem: () => {},
      onBack: () => {},
      onOpenDictionary: () => {},
    })
  }
  const closedHtml = render(React.createElement(EquipmentWrapper))
  check('ボックスの一覧は最初は閉じている（種別ボタンだけ出る。武器・防具・アクセ・素材の4つ）',
    closedHtml.includes('ボックス') && (closedHtml.match(/aria-expanded="false"/g) || []).length === 4 && !closedHtml.includes('equip-list') && !closedHtml.includes('equip-filter'))
  check('並びは、職業のステータス → 今の装備 → セット → ボックス', ['equip-stat-row', 'equip-pinned', 'equip-sets', 'ボックス'].map((t) => closedHtml.indexOf(t)).every((n, i, a) => n > 0 && (i === 0 || n > a[i - 1])))
  check('強化の欠片とスキルの書の専用の欄は無い（ボックスの「素材」に入っている）',
    !closedHtml.includes('合成素材') && !closedHtml.includes('shard-chip') && !closedHtml.includes('>スキルの書<') && closedHtml.includes('素材（4）'))
  const listCells = (html) => (html.split('class="equip-list"')[1].match(/class="equip-cell /g) || []).length
  const eqHtml = render(React.createElement(EquipmentWrapper, { initialTab: 'weapon' }))
  check('開いた種別だけが開いた印になる', (eqHtml.match(/aria-expanded="true"/g) || []).length === 1 && eqHtml.includes('equip-cell'))
  check('装備管理画面が描画できる', eqHtml.includes('装備・アイテム'))
  check('4スロットが表示される',
    ['武器', '防具', 'アクセ1', 'アクセ2'].every((label) => eqHtml.includes(label)))
  check('ステータス合計が表示される', eqHtml.includes('装備込み') && eqHtml.includes('会心'))
  // 装備アイコン：落ちた装備は種類・属性・レア度ごとのドット絵、無属性の初期装備は今までの絵文字アイコン
  const rawList = renderToString(React.createElement(EquipmentWrapper, { initialTab: 'weapon' })).split('class="equip-list"')[1]
  const dropWeapons = items.filter((it) => it.slot === 'weapon' && it.element)
  check('落ちた武器のマスは、種類・属性ごとのドット絵で出る',
    dropWeapons.length > 0 && dropWeapons.every((it) => rawList.includes(`data-equip="${it.weaponType}-${it.element}-`))
    && (rawList.match(/data-equip="/g) || []).length === dropWeapons.length)
  const { equipName: shownName } = await server.ssrLoadModule('/src/data/equipIcons.js')
  check('落ちた武器は、絵ごとの名前で出る（「火の剣」の形の名前は画面に出ない）',
    dropWeapons.every((it) => rawList.includes(shownName(it)) && shownName(it) !== it.name && !rawList.includes(`${it.name}（`)))
  check('ドット絵は16マスを32pxで出す', /<svg class="pixel-icon" viewBox="0 0 16 16" width="32" height="32"[^>]*data-equip="/.test(rawList))
  check('無属性の初期装備は今までのアイコンのまま', (rawList.match(/<svg class="pixel-icon" viewBox="0 0 12 12"/g) || []).length >= 6)
  check('種別タブが表示される', eqHtml.includes('武器（') && eqHtml.includes('防具（') && eqHtml.includes('アクセ（'))
  // --- ボックスの「素材」：強化の欠片とスキルの書が、重ねたマスで並ぶ ---
  const matHtml = render(React.createElement(EquipmentWrapper, { initialTab: 'material' }))
  const matList = matHtml.split('class="equip-list"')[1]
  check('素材：欠片2種と書2種が、装備と同じマスで並ぶ（絞り込みは出ない）',
    (matList.match(/<button class="equip-cell material /g) || []).length === 4 && !matHtml.includes('equip-filter'))
  check('素材：持っている数とランク・スキルの名前がマスに出る',
    ['×5', 'ランク1', '×2', 'ランク2', '火の粉'].every((t) => matList.includes(t)) && matList.includes('aria-label="強化の欠片 ランク1 5個"') && matList.includes('aria-label="火の粉の書 2冊"'))
  check('素材：並びは欠片（ランクの低い順）→ 書（★の高い順）',
    ['ランク1', 'ランク2', '氷結撃', '火の粉'].map((t) => matList.indexOf(t)).every((n, i, a) => n > 0 && (i === 0 || n > a[i - 1])))
  const shardPop = render(React.createElement(EquipmentWrapper, { initialTab: 'material', initialPopups: [{ type: 'material', key: 'shard:2' }] }))
  check('素材：欠片を押すと説明が出る（持っている数・1個の合成経験値・使い方）',
    ['equip-pop material', '強化の欠片 ランク2', '×2', '合成経験値 +16', 'ボックスからこの欠片を選んで'].every((t) => shardPop.includes(t)))
  const bookPop = render(React.createElement(EquipmentWrapper, { initialTab: 'material', initialPopups: [{ type: 'material', key: 'book:fire_1_1' }] }))
  check('素材：書を押すと説明が出る（覚えるスキル・使い方）',
    ['equip-pop material', '火の粉の書', '覚えるスキル', 'ボックスからこの書を選んで'].every((t) => bookPop.includes(t)))
  check('素材：もう持っていない素材の説明は出さない',
    !render(React.createElement(EquipmentWrapper, { initialPopups: [{ type: 'material', key: 'shard:9' }] })).includes('equip-pop'))
  check('装備の一覧は小さなマスで並び、職業で使えない武器は薄くなる',
    listCells(eqHtml) === items.filter((it) => it.slot === 'weapon').length && eqHtml.includes('equip-grid') && / blocked"/.test(eqHtml) && !eqHtml.includes('equip-pop'))
  const tanned = items.find((it) => it.name === 'なめし革の剣').id
  const detailHtml = render(React.createElement(EquipmentWrapper, { initialPopups: [{ type: 'detail', itemId: tanned, slotKey: null }] }))
  check('装備の詳細がポップアップで出る（名前・属性・ボタン。スキルの書の専用の欄は無い）',
    ['equip-pop detail', '無属性', '武器に装備する', '合成する', 'スキルの書も、合成でボックスから選んで使う', 'コモン'].every((t) => detailHtml.includes(t))
    && !detailHtml.includes('スキルの書を使う') && !detailHtml.includes('book-row') && !detailHtml.includes('dict-back'))
  const compareHtml = render(React.createElement(EquipmentWrapper, { initialPopups: [{ type: 'compare', slotKey: 'weapon', nextId: null }] }))
  check('比較：右は最初は空で、装備するは押せない。剣士が使えない武器は並ばない',
    compareHtml.includes('下から選ぶ') && /compare-actions"><button[^>]*disabled/.test(compareHtml) && !compareHtml.split('compare-list')[1].includes(' blocked') && !compareHtml.includes('compare-diff up'))
  const chosenHtml = render(React.createElement(EquipmentWrapper, { initialPopups: [{ type: 'compare', slotKey: 'weapon', nextId: tanned }] }))
  check('比較：選ぶと右に入り、ATKの差が出る', chosenHtml.includes('変更後：なめし革の剣') && chosenHtml.includes('compare-diff up') && !/compare-actions"><button[^>]*disabled/.test(chosenHtml))
  check('職業レベルが表示される', eqHtml.includes('剣士 Lv3'))
  check('初期装備（無属性）が描画できる', eqHtml.includes('なめし革の剣') && eqHtml.includes('equip-cell elem-none'))

  // --- 職業ごとの装備の記憶とセット ---
  check('セットの番号5つが、今の装備とボックスの間に並ぶ（最初は全部空き）',
    ['equip-pinned', 'equip-sets', 'ボックス'].map((t) => closedHtml.indexOf(t)).every((n, i, a) => n > 0 && (i === 0 || n > a[i - 1]))
    && (closedHtml.match(/class="equip-set-chip"/g) || []).length === 5 && (closedHtml.match(/aria-label="セット\d：空き"/g) || []).length === 5)
  const jobHtml = render(React.createElement(EquipmentWrapper, { jobLevels: { swordsman: { level: 3, exp: 0 } }, onSelectJob: () => {} }))
  check('職業の欄に、装備は職業ごとに覚えていると出る', jobHtml.includes('装備は職業ごとに覚えていて') && !jobHtml.includes('防具とアクセはそのまま'))
  const { findItemUsage } = await server.ssrLoadModule('/src/systems/equipmentState.js')
  const staff = items.find((it) => it.name === '木の杖').id
  const greatsword = items.find((it) => it.name === '木の大剣').id
  const armorId = items.find((it) => it.slot === 'armor' && it.id === 'starter_armor').id
  const none = { weapon: null, armor: null, accessory1: null, accessory2: null }
  const wornSlots = { ...none, weapon: tanned, armor: armorId }
  const savedSets = { swordsman: [{ slots: wornSlots }, { slots: { ...none, weapon: greatsword } }, { slots: { ...none, weapon: 'gone-item', armor: armorId } }, null, null] }
  const savedByJob = { mage: { ...none, weapon: staff, armor: armorId } }
  function SetWrapper(props) {
    const equipment = {
      ...useEquipmentState(), slots: wornSlots, hasEquippedBefore: true, sets: savedSets, byJob: savedByJob,
      equippedSlotOf: (id) => Object.keys(wornSlots).find((k) => wornSlots[k] === id) || null,
      usageOf: (itemId, currentJobId) => findItemUsage({ itemId, byJob: savedByJob, sets: savedSets, currentJobId }),
    }
    return React.createElement(EquipmentScreen, {
      jobId: 'swordsman', jobLevel: 3, ...props, items, equipment, shards: {},
      onSpendShards: () => {}, onRemoveItems: () => {}, onUpdateItem: () => {}, onOpenDictionary: () => {},
    })
  }
  const setsHtml = render(React.createElement(SetWrapper, { initialTab: 'weapon' }))
  check('セットの番号：今着ているセット・登録済み・空きが見分けられる',
    setsHtml.includes('aria-label="セット1：今の装備"') && setsHtml.includes('equip-set-chip filled worn')
    && (setsHtml.match(/aria-label="セット\d：登録済み"/g) || []).length === 2 && (setsHtml.match(/aria-label="セット\d：空き"/g) || []).length === 2)
  check('一覧のマス：ほかの職業が着ている物に「他」、セットだけに入っている物に「S」の印',
    /equip-cell-mark other">他</.test(setsHtml) && /equip-cell-mark other">S</.test(setsHtml))
  const setPop = (index) => render(React.createElement(SetWrapper, { initialPopups: [{ type: 'set', index }] }))
  check('セット（今着ている物）：中身が出て、着替えるは押せない',
    setPop(0).includes('剣士のセット1') && setPop(0).includes('equip-pop set') && /disabled=""[^>]*>今この装備/.test(setPop(0)) && setPop(0).includes('武器：なめし革の剣'))
  check('セット（別の装備）：着替えた時のステータスの差と「このセットに着替える」が出る',
    setPop(1).includes('このセットに着替える') && !/disabled=""[^>]*>このセットに着替える/.test(setPop(1)) && setPop(1).includes('武器：木の大剣')
    && setPop(1).includes('compare-table') && setPop(1).includes('今の装備で上書き') && setPop(1).includes('消す'))
  check('セット（登録した物が無くなっている）：✕の枠と注意が出る', setPop(2).includes('equip-cell empty lost') && setPop(2).includes('無くなっている'))
  check('セット（空き）：今の装備を登録できる', setPop(3).includes('まだ登録していない') && setPop(3).includes('今の装備を登録する') && !setPop(3).includes('着替える'))
  const usedHtml = render(React.createElement(SetWrapper, { initialPopups: [{ type: 'detail', itemId: staff, slotKey: null }] }))
  check('装備の詳細に、ほかで使っている所が出る', usedHtml.includes('ほかで使っている所：魔導士の装備'))
  check('どこでも使っていない装備の詳細には出ない', !detailHtml.includes('ほかで使っている所'))

  // 所持ゼロでも落ちない
  function EmptyWrapper() {
    const equipment = useEquipmentState()
    return React.createElement(EquipmentScreen, {
      jobId: 'mage',
      initialTab: 'weapon',
      items: [],
      equipment,
      onRemoveItems: () => {},
      onUpdateItem: () => {},
      onBack: () => {},
      onOpenDictionary: () => {},
    })
  }
  const emptyHtml = render(React.createElement(EmptyWrapper))
  check('所持ゼロでも描画できる', emptyHtml.includes('ドロップを集めよう'))

  // ============================================================
  console.log('\n====== 3. 合成画面／勝った時のテキスト ======')
  const { default: FusionScreen } = await server.ssrLoadModule('/src/components/equipment/FusionScreen.jsx')
  const { buildWinLines, joinAnswerLine } = await server.ssrLoadModule('/src/systems/battleReport.js')

  const weapons = items.filter((it) => it.slot === 'weapon')
  const base = { ...weapons[0], plus: 2, plusExp: 5 }
  const fusionHtml = render(React.createElement(FusionScreen, {
    base,
    candidates: weapons.slice(1),
    shards: { 1: 5, 3: 1 },
    books: { fire_1_1: 2 },
    jobLevel: 1,
    onConfirm: () => {},
    onCancel: () => {},
  }))
  const fusionList = fusionHtml.split('class="compare-list"')[1]
  check('合成画面が描画できる', fusionHtml.includes('⚒ 合成') && fusionHtml.includes('ボックスから素材を選ぶ'))
  check('ベースの+値が表示される', fusionHtml.includes('+2'))
  check('合成：欠片と書の専用の行は無く、ボックスの1つの一覧に素材と装備が並ぶ（素材が先）',
    !fusionHtml.includes('shard-row') && !fusionHtml.includes('親にする装備（消える）') && (fusionList.match(/class="equip-grid"/g) || []).length === 1
    && (fusionList.match(/<button class="equip-cell material /g) || []).length === 3
    && (fusionList.match(/<button[^>]*class="equip-cell elem-/g) || []).length === weapons.length - 1
    && fusionList.lastIndexOf('equip-cell material') < fusionList.indexOf('class="equip-cell elem-'))
  check('合成：素材のマスに持っている数が出る。まだ何も選んでいない', ['×5', 'ランク1', '×1', 'ランク3', '×2', '火の粉'].every((t) => fusionList.includes(t)) && !fusionList.includes('equip-cell-mark') && !fusionHtml.includes('count-pop'))
  const pickShard = render(React.createElement(FusionScreen, { base, candidates: [], shards: { 1: 5, 3: 1 }, jobLevel: 1, onConfirm: () => {}, initialPicking: 'shard:1' }))
  check('合成：欠片を押すと個数を選ぶポップアップが出る（−＋・つまみ・全部・見込み）',
    ['count-pop', '強化の欠片 ランク1', '／5個', 'type="range"', '全部', '合成経験値 +8', '1個使う'].every((t) => pickShard.includes(t)))
  const pickBook = render(React.createElement(FusionScreen, { base: { ...base, skills: [] , rarity: 'rare' }, candidates: [], shards: {}, books: { fire_1_1: 2 }, jobLevel: 1, onConfirm: () => {}, initialPicking: 'book:fire_1_1' }))
  check('合成：書を押すと冊数を選ぶポップアップが出る（覚える、と出る）',
    ['count-pop', '火の粉の書', '／2冊', '「火の粉」を覚える', '1冊使う'].every((t) => pickBook.includes(t)))
  check('残すスキルの枠が表示される', fusionHtml.includes('残すスキル'))
  check('素材未選択では合成ボタンが押せない', /disabled="">合成する</.test(fusionHtml))

  const armorBase = items.find((it) => it.slot === 'armor')
  const armorFusion = render(React.createElement(FusionScreen, {
    base: armorBase, candidates: [], shards: {}, jobLevel: 1, onConfirm: () => {}, onCancel: () => {},
  }))
  check('防具・素材ゼロでも合成画面が描画できる',
    armorFusion.includes('素材にできる物を持っていない') && !armorFusion.includes('equip-grid') && !armorFusion.includes('残すスキル'))
  const armorWithBooks = render(React.createElement(FusionScreen, {
    base: armorBase, candidates: [], shards: { 1: 2 }, books: { fire_1_1: 2 }, jobLevel: 1, onConfirm: () => {},
  }))
  check('防具の合成では、スキルの書はボックスに並ばない（欠片だけ）',
    (armorWithBooks.match(/class="equip-cell material /g) || []).length === 1 && !armorWithBooks.includes('火の粉'))

  // 画面に出す装備の名前は、絵ごとの名前（セーブに入っている item.name とは別）
  const { equipName } = await server.ssrLoadModule('/src/data/equipIcons.js')
  const texts = (over) => buildWinLines({ jobName: '剣士', exp: 16, levelBefore: 1, levelAfter: 1, shards: { tier: 1, count: 2 }, ...over }).map((l) => l.text)
  check('勝った時のテキスト：ふつうの勝ちは2行だけ（経験値と欠片）',
    texts({}).length === 2 && texts({})[0] === '剣士 は経験値を 16 手に入れた' && texts({})[1].includes('ランク1）を 2個 拾った'))
  const lootWithItem = texts({ item: weapons[0], shards: { tier: 1, count: 7 }, exp: 105, levelBefore: 2, levelAfter: 4 })
  check('勝った時のテキスト：レベルアップと装備は、あった時だけ1行ずつ増える',
    lootWithItem.length === 4 && lootWithItem.some((x) => x.includes('Lv4 に上がった')) && lootWithItem.some((x) => x.includes(equipName(weapons[0])) && x.includes(`ATK+${weapons[0].atk}`)))
  check('勝った時のテキスト：防具・アクセでも作れる', items.filter((it) => it.slot !== 'weapon').every((it) => texts({ item: it })[2].includes(equipName(it)) && !/undefined|NaN/.test(texts({ item: it })[2])))
  const fireBook = (await server.ssrLoadModule('/src/data/skills_elemental.js')).SKILLS_ELEMENTAL.find((sk) => sk.element === 'fire')
  check('勝った時のテキスト：スキルの書・図鑑・色違い', (() => {
    const list = texts({ book: fireBook.id, bestiaryNew: { name: 'ヒノコ' }, variant: 'rare' })
    return list.length === 5 && list[0].includes('レア個体') && list.some((x) => x.includes(`${fireBook.name}の書`)) && list.some((x) => x.includes('ヒノコ を図鑑に登録'))
  })())
  check('勝った時のテキスト：仲間がいれば一緒に書き、レベルアップも出る', (() => {
    const list = texts({ ally: { name: 'ヒノコ', levelBefore: 1, levelAfter: 2 } })
    return list[0] === '剣士 と ヒノコ は経験値を 16 手に入れた' && list[1].includes('ヒノコ は Lv2 に上がった')
  })())

  // ============================================================
  console.log('\n====== 4. 仲間モンスター ======')
  const { default: MonsterScreen } = await server.ssrLoadModule('/src/pages/MonsterScreen.jsx')
  const { default: ActionMenu } = await server.ssrLoadModule('/src/components/battle/ActionMenu.jsx')
  const mon = { id: 'm1', name: '火の魔獣', element: 'fire', floor: 3, isBoss: false, sprite: null, stats: { hp: 73, atk: 8, def: 7, spd: 10 }, level: 1, exp: 0, recruitedAt: 1 }
  const monField = render(React.createElement(MonsterScreen, { monsters: [mon], partyId: 'm1', onToggleParty: () => {}, onRelease: () => {} }))
  const monHtml = render(React.createElement(MonsterScreen, { monsters: [mon], partyId: 'm1', initialOpenId: 'm1', onToggleParty: () => {}, onRelease: () => {} }))
  check('仲間は草むらに名前とレベルだけで並び、くわしい強さはタップするまで出ない', monField.includes('meadow-monster in-party') && monField.includes('火の魔獣') && monField.includes('Lv1') && monField.includes('同行中') && !monField.includes('monster-pop') && !monField.includes('HP'))
  check('仲間がいる時は、説明の文を出さない', !monField.includes('敵を倒すと') && !monField.includes('equip-hint') && !monField.includes('まだ仲間がいない'))
  check('連れていく仲間に「同行中」と出る', monHtml.includes('同行中') && monHtml.includes('外す') && monHtml.includes('Lv1'))
  const fullHtml = render(React.createElement(MonsterScreen, { monsters: Array.from({ length: 10 }, (_, i) => ({ ...mon, id: `m${i}` })), partyId: null, onToggleParty: () => {}, onRelease: () => {}, onBack: () => {} }))
  check('10体で「満員」と出る。10体とも草むらに並ぶ', fullHtml.includes('仲間モンスター（10/10）') && fullHtml.includes('>満員<') && (fullHtml.match(/<button class="meadow-monster/g) || []).length === 10 && (fullHtml.match(/meadow-row/g) || []).length === 4 && !monField.includes('満員'))
  check('仲間一覧が描画できる', monHtml.includes('仲間モンスター（1/10）') && monHtml.includes('火の魔獣') && monHtml.includes('3階で仲間に') && /<span>HP<\/span><b>73<\/b>/.test(monHtml))
  check('仲間ゼロの時だけ、草むらに1匹と大きい説明が出る', (() => {
    const html = render(React.createElement(MonsterScreen, { monsters: [], onRelease: () => {} }))
    return html.includes('まだ仲間がいない') && html.includes('敵を倒すと、たまに') && (html.match(/pixel-sprite/g) || []).length === 1 && !html.includes('<button')
  })())
  const menuHtml = render(React.createElement(ActionMenu, { disabled: false, onAttack() {}, onSkills() {}, onEscape() {} }))
  check('戦闘コマンドは3つ（仲間にするは無い）', (menuHtml.match(/<button/g) || []).length === 3 && !menuHtml.includes('仲間にする'))
  check('勝った時のテキスト：起き上がった敵の名前とステータスが出る', (() => {
    const list = texts({ joinOffer: mon })
    return list.some((x) => x.includes('火の魔獣 が起き上がり、仲間になりたそうにこちらを見ている')) && list.some((x) => x.includes('HP73／ATK8'))
  })())
  check('勝った時のテキスト：仲間が満員なら、連れていけないと伝える', texts({ joinOffer: mon, boxFull: true }).some((x) => x.includes('仲間が満員で連れていけない')))
  check('仲間にする・見送るの返事のテキスト', joinAnswerLine('火の魔獣', true).text.includes('仲間になった') && joinAnswerLine('火の魔獣', false).text.includes('去っていった'))
  // 勝ったあとの戦闘画面
  const { default: WinBattleScreen } = await server.ssrLoadModule('/src/components/BattleScreen.jsx')
  const { createBattle: createWinBattle } = await server.ssrLoadModule('/src/systems/battleEngine.js')
  const { generateEnemy: enemyForWin } = await server.ssrLoadModule('/src/systems/enemyGenerator.js')
  const wonHtml = (win, extra = {}) => {
    const battle = createWinBattle({ jobId: 'swordsman', weapon: weapons.find((w) => w.weaponType === 'sword') || weapons[0], enemyDef: enemyForWin({ floor: 3 }), seed: 1 })
    battle.enemy.stats.hp = 0
    battle.result = 'win'
    battle.phase = 'ended'
    battle.winLogStart = battle.log.length
    battle.log.push({ turn: 1, text: '敵を倒した！勝利！', kind: 'system' }, ...buildWinLines({ jobName: '剣士', exp: 16, levelBefore: 1, levelAfter: 2, shards: { tier: 1, count: 2 }, item: weapons[0], book: fireBook.id, bestiaryNew: { name: 'ヒノコ' }, ...extra }))
    battle.win = win
    return render(React.createElement(WinBattleScreen, { battle, setBattle() {}, floor: 3, onWin() {}, onJoin() {}, onNext() {}, onLobby() {}, onOpenDictionary() {} }))
  }
  const wonDone = wonHtml({ ready: true, joinOffer: null, joinState: null })
  check('勝ったあと：もらった物が全部テキストに出て、ボタンは出ない（自動で次の階へ進む）',
    ['勝利！', '経験値を 16', 'Lv2 に上がった', '欠片', `${fireBook.name}の書`, equipName(weapons[0]), '図鑑に登録'].every((x) => wonDone.includes(x)) && !wonDone.includes('階へ進む') && !wonDone.includes('ロビーに戻る') && (wonDone.match(/<button[^>]*disabled/g) || []).length === 3)
  const wonTyping = wonHtml({ ready: false, joinOffer: null, joinState: null })
  check('勝ったあと：テキストを流している間は、コマンドは押せない', !wonTyping.includes('階へ進む') && (wonTyping.match(/<button[^>]*disabled/g) || []).length === 3)
  const wonOffer = wonHtml({ ready: true, joinOffer: mon, joinState: 'offer' }, { joinOffer: mon })
  check('勝ったあと：起き上がった敵がいれば、先に「仲間にする／見送る」を選ぶ',
    wonOffer.includes('>仲間にする<') && wonOffer.includes('>見送る<') && !wonOffer.includes('階へ進む') && wonOffer.includes('enemy-sprite risen'))
  check('勝ったあと：返事をしたら、返事のボタンは消える', !wonHtml({ ready: true, joinOffer: mon, joinState: 'joined' }).includes('>仲間にする<') && wonHtml({ ready: true, joinOffer: mon, joinState: 'declined' }).includes('enemy-sprite defeated'))

  check('勝った時のテキスト：新しく出発できる階が増えたら伝える', texts({ checkpoint: 6 }).some((x) => x.includes('6階 からも出発できる')) && !texts({}).some((x) => x.includes('出発できる')))

  // 階の演出：戦う前に流れる。演出の間は敵を見せず、コマンドも押せない
  const sceneHtml = (scene, floor = 11) => {
    const battle = createWinBattle({ jobId: 'swordsman', weapon: weapons.find((w) => w.weaponType === 'sword') || weapons[0], enemyDef: enemyForWin({ floor }), seed: 1 })
    return render(React.createElement(WinBattleScreen, { battle, setBattle() {}, floor, scene, jobId: 'swordsman', partner: mon, onWin() {}, onJoin() {}, onNext() {}, onLobby() {}, onOpenDictionary() {} }))
  }
  const entering = sceneHtml('enter')
  check('階の演出：入った時は、階と属性を出して、敵とコマンドはまだ使えない',
    entering.includes('floor-scene enter') && entering.includes('雷属性ゾーン') && entering.includes('enemy-stage play') && !entering.includes('が現れた') && (entering.match(/<button[^>]*disabled/g) || []).length === 3)
  check('階の演出：次の階へ進む時は敵の枠の中だけ。属性は変わる階だけ、ボス階は知らせる',
    sceneHtml('next', 12).includes('floor-scene next') && !sceneHtml('next', 12).includes('属性ゾーン') && sceneHtml('next', 16).includes('属性ゾーン') && sceneHtml('next', 15).includes('ボス階') && !sceneHtml('next', 12).includes('ボス階'))
  check('階の演出：演出なしなら、すぐ戦える', !sceneHtml(null).includes('floor-scene') && sceneHtml(null).includes('が現れた') && !/<button[^>]*disabled/.test(sceneHtml(null)))
  const { FLOOR_SCENE_MS, buildSceneParty, drawFloorScene } = await server.ssrLoadModule('/src/systems/floorScenes.js')
  const sceneProblems = []
  const reds = {}
  for (const [w, h] of [[130, 266], [123, 100], [400, 260]]) for (const enter of [true, false]) for (const day of [true, false]) for (const floor of [1, 3, 4, 11, 12, 120]) for (const t of [0, 0.3, 0.5, 0.8, 1]) {
    const bad = (...v) => { if (!v.every(Number.isFinite)) sceneProblems.push(`${w}x${h} t${t} 数字でない`) }
    drawFloorScene({
      rect(x, y, rw, rh, color, alpha = 1) { bad(x, y, rw, rh, alpha); if (!/^#[0-9a-f]{6}$/i.test(color)) sceneProblems.push(`色 ${color}`); if (['#cc4038', '#a02c30', '#8e2c34', '#5c1a24'].includes(color)) reds[floor] = true },
    }, { t, w, h, enter, floor, day, color: '#ffd94a', ...buildSceneParty({ jobId: 'mage', partner: floor === 3 ? null : mon }) })
  }
  check('階の演出：大きさ・昼夜・階・仲間のありなしで正しく描ける', sceneProblems.length === 0 && FLOOR_SCENE_MS.enter > 0 && FLOOR_SCENE_MS.next > 0, sceneProblems.slice(0, 3).join(' / '))

  check('階の演出：ボスの階（5階ごと）の部屋は赤い', reds[4] && reds[11] && reds[120])

  // ============================================================
  console.log('\n====== 5. 図鑑 ======')
  const { default: BestiaryScreen } = await server.ssrLoadModule('/src/pages/BestiaryScreen.jsx')
  const emptyBook = render(React.createElement(BestiaryScreen, { entries: {}, onBack: () => {} }))
  check('図鑑：記録が無くても描画できる（総数は144）', emptyBook.includes('倒した <b>0</b>/144') && emptyBook.includes('1〜5階') && emptyBook.includes('86〜90階'))
  check('図鑑：出会っていない種族は名前を出さない', !emptyBook.includes('ヒノコ') && (emptyBook.match(/？？？/g) || []).length === 144)
  check('図鑑：出会っていない種族は影で描く（属性色の絵は出さない）',
    (emptyBook.match(/bestiary-silhouette/g) || []).length === 144 && (emptyBook.match(/class="pixel-sprite"/g) || []).length === 0)
  const someBook = render(React.createElement(BestiaryScreen, {
    entries: { ember: { seen: 3, defeated: 2, recruited: 1 }, fireBat: { seen: 1, defeated: 0, recruited: 0 } }, onBack: () => {},
  }))
  check('図鑑：出会った種族は名前と絵が出る', someBook.includes('ヒノコ') && someBook.includes('フレイムバット') && (someBook.match(/？？？/g) || []).length === 142)
  check('図鑑：集計が出る', someBook.includes('倒した <b>1</b>/144') && someBook.includes('仲間 <b>1</b>/126'))
  check('図鑑：一番上の帯は見出しの代わりに集計と絞り込み。一覧はその下', !someBook.includes('dict-title') && someBook.indexOf('bestiary-header') < someBook.indexOf('bestiary-summary') && someBook.indexOf('bestiary-filters') < someBook.indexOf('bestiary-body'))
  check('図鑑：属性は文字で書かない', !/[火水雷土光闇]属性/.test(someBook))
  check('勝った時のテキスト：図鑑に登録は、初めて倒した時だけ出る', !texts({}).some((x) => x.includes('図鑑に登録')) && texts({ bestiaryNew: { name: 'ヒノコ' } }).some((x) => x.includes('ヒノコ を図鑑に登録')))

  // ============================================================
  console.log('\n====== 6. 色違い（上位種・レア個体） ======')
  const { default: PixelSprite } = await server.ssrLoadModule('/src/components/battle/PixelSprite.jsx')
  const { default: BattleScreen } = await server.ssrLoadModule('/src/components/BattleScreen.jsx')
  const { createBattle } = await server.ssrLoadModule('/src/systems/battleEngine.js')
  const { generateEnemy } = await server.ssrLoadModule('/src/systems/enemyGenerator.js')
  const { DUNGEON_CONFIG } = await server.ssrLoadModule('/src/data/dungeonConfig.js')
  const sprite = (variant, size = 128) => render(React.createElement(PixelSprite, { enemyDef: { isBoss: false, sprite: 'ember', variant }, element: 'fire', size }))
  const normalSprite = sprite(null)
  check('普通の個体の絵：きらめきも色つきの光も無い（今までと同じ出力）', !normalSprite.includes('sprite-sparkle') && !normalSprite.includes('drop-shadow') && normalSprite.includes('class="pixel-sprite"'))
  check('レア個体の絵：色が変わり、きらめきと光が付く', sprite('rare').includes('sprite-sparkle') && sprite('rare').includes('drop-shadow') && sprite('rare').includes('#ffc21a') && !normalSprite.includes('#ffc21a'))
  check('上位種の絵：色が変わり、光が付く（きらめきは無い）', sprite('elder').includes('drop-shadow') && !sprite('elder').includes('sprite-sparkle') && sprite('elder') !== normalSprite)
  check('小さいアイコンではきらめきを出さない', !sprite('rare', 20).includes('sprite-sparkle') && sprite('rare', 20).includes('#ffc21a'))
  check('知らない色違いの名前は普通の個体として描く', sprite('gold') === normalSprite)
  // 乱数の順番：候補の抽選 → 色違いの抽選（7階はエリートが出ない階）
  const seqRng = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)] }
  const battleHtml = (variantRoll) => {
    const enemyDef = generateEnemy({ floor: 7, rng: seqRng(0.2, variantRoll) })
    const battle = createBattle({ jobId: 'swordsman', weapon: weapons[0], enemyDef, seed: 1 })
    return render(React.createElement(BattleScreen, { battle, setBattle: () => {}, onExit: () => {}, onOpenDictionary: () => {} }))
  }
  const rareBattle = battleHtml(0)
  const elderBattle = battleHtml(DUNGEON_CONFIG.variants.rare.chance)
  const normalBattle = battleHtml(0.99)
  check('戦闘画面：レア個体は金色の札ときらめきが出る', rareBattle.includes('enemy-tier-tag variant-rare') && rareBattle.includes('>レア個体<') && rareBattle.includes('sprite-sparkle'))
  check('戦闘画面：上位種は札が出る', elderBattle.includes('enemy-tier-tag variant-elder') && elderBattle.includes('>上位種<') && !elderBattle.includes('sprite-sparkle'))
  check('戦闘画面：普通の個体には色違いの札もきらめきも出ない', !normalBattle.includes('variant-rare') && !normalBattle.includes('variant-elder') && !normalBattle.includes('sprite-sparkle'))
  const rareMon = { ...mon, id: 'r1', name: 'ヒノコ', sprite: 'ember', speciesId: 'ember', variant: 'rare' }
  const elderMon = { ...mon, id: 'e1', name: 'ヒノコ', sprite: 'ember', speciesId: 'ember', variant: 'elder' }
  const variantMonHtml = render(React.createElement(MonsterScreen, { monsters: [rareMon, elderMon, mon], partyId: null, onToggleParty: () => {}, onRelease: () => {}, onBack: () => {} }))
  check('仲間一覧：色違いの仲間に札が出て、その色で描かれる',
    variantMonHtml.includes('>レア個体<') && variantMonHtml.includes('>上位種<') && variantMonHtml.includes('#ffc21a') && variantMonHtml.includes('sprite-sparkle'))
  check('仲間一覧：色違いの項目が無い仲間（古いセーブ）は今までどおり', !monHtml.includes('variant-rare') && !monHtml.includes('variant-elder') && !monHtml.includes('sprite-sparkle'))
  const rareLoot = texts({ variant: 'rare', joinOffer: rareMon })
  check('勝った時のテキスト：レア個体を倒したひとことが出て、起き上がった敵もレア個体と分かる', rareLoot[0].includes('レア個体だったので') && rareLoot.some((x) => x.includes('レア個体の ') && x.includes('が起き上がり')))
  check('勝った時のテキスト：普通の敵では、色違いのひとことが出ない', !texts({}).some((x) => x.includes('経験値とドロップが多い')))

  // ============================================================
  console.log('\n====== 7. 戦闘画面（ボスの待機アニメ） ======')
  const testSword = { id: 'w', slot: 'weapon', weaponType: 'sword', element: null, atk: 10, skills: [], enchants: [] }
  const idleBattleHtml = (floor) => render(React.createElement(BattleScreen, {
    battle: createBattle({ jobId: 'swordsman', weapon: testSword, enemyDef: generateEnemy({ floor, rng: () => 0.3 }), seed: 1 }),
    setBattle: () => {}, onExit: () => {}, onOpenDictionary: () => {},
  }))
  const bossHtml = idleBattleHtml(5)
  check('ボス戦：絵が2コマ（1コマ目と2コマ目）で描かれる',
    bossHtml.includes('炎の魔人') && bossHtml.includes('idle-anim') && bossHtml.includes('class="idle-a"') && bossHtml.includes('class="idle-b"'))
  const gruntHtml = idleBattleHtml(1)
  check('雑魚戦：絵は今までどおり1コマ', gruntHtml.includes('ヒノコ') && !gruntHtml.includes('idle-anim') && !gruntHtml.includes('idle-b'))

  // ============================================================
  console.log('\n====== 8. アカウント ======')
  const { default: AccountScreen, SaveConflictDialog } = await server.ssrLoadModule('/src/pages/AccountScreen.jsx')
  const { default: SetupScreen } = await server.ssrLoadModule('/src/components/SetupScreen.jsx')
  const noop = () => {}
  const fakeController = {
    register: noop, login: noop, logout: noop, retry: noop, resolveConflict: noop, hideConflict: noop, showConflict: noop,
    recoverQuestion: noop, recover: noop, setSecret: noop, adminResetCode: noop,
  }
  const acct = (over) => ({ status: 'guest', name: null, hasSecret: false, secretQuestion: null, admin: false, sync: 'idle', savedAt: null, error: null, busy: false, conflict: null, conflictHidden: false, controller: fakeController, ...over })
  const accountHtml = (over) => render(React.createElement(AccountScreen, { account: acct(over), onBack: noop }))
  check('ロビー（App）：確認が済むまでアカウントのアイコンは出さない', !lobbyHtml.includes('account-icon-btn'))
  const guestHtml = accountHtml({})
  check('アカウント：ゲストには新規登録とログインの入力欄が出る',
    guestHtml.includes('新規登録') && guestHtml.includes('ログイン') && guestHtml.includes('type="password"') && /autocomplete="new-password"/i.test(guestHtml))
  check('アカウント：登録の時に秘密の質問を6種類から選べて、答えの欄がある',
    guestHtml.includes('秘密の質問') && (guestHtml.match(/<option value="[a-z]+"/g) || []).length === 6 && guestHtml.includes('初めて飼ったペットの名前は？') && guestHtml.includes('name="secret-answer"'))
  check('アカウント：登録の説明に、忘れた時は秘密の質問で戻れると書いてある', guestHtml.includes('秘密の質問に答えると新しいパスワードにできる'))
  check('アカウント：エラーは日本語の文で出る', accountHtml({ error: 'name_taken' }).includes('その名前はもう使われている'))
  check('アカウント：通信中はボタンが「通信中…」になって押せない', /<button[^>]*disabled[^>]*>通信中…/.test(accountHtml({ busy: true })))
  const inHtml = accountHtml({ status: 'loggedIn', name: 'トーン', sync: 'saved', savedAt: new Date(2026, 11, 28, 9, 5).getTime() })
  check('アカウント：ログイン中は名前と保存状況とログアウトが出る', inHtml.includes('トーン') && inHtml.includes('アカウントに保存済み（12/28 09:05）') && inHtml.includes('ログアウト'))
  check('アカウント：ログイン中は入力欄を出さない', !inHtml.includes('type="password"'))
  check('アカウント：質問が未設定の人には、設定をすすめる', inHtml.includes('まだ設定していない') && inHtml.includes('秘密の質問を設定する'))
  const secretHtml = accountHtml({ status: 'loggedIn', name: 'トーン', sync: 'saved', hasSecret: true, secretQuestion: 'game' })
  check('アカウント：質問が設定済みなら、選んだ質問が出る（答えは出ない）', secretHtml.includes('設定済み：初めて遊んだゲームのタイトルは？') && secretHtml.includes('質問と答えを変える'))
  check('アカウント：運営でない人に、再設定コードの欄は出ない', !secretHtml.includes('再設定コードを出す'))
  check('アカウント：運営には、再設定コードを出す欄が出る', accountHtml({ status: 'loggedIn', name: 'トーン', sync: 'saved', hasSecret: true, secretQuestion: 'game', admin: true }).includes('再設定コードを出す'))
  check('アカウント：保存できていない時は、やり直しのボタンが出る', accountHtml({ status: 'loggedIn', name: 'トーン', sync: 'error', error: 'network' }).includes('もう一度保存を試す'))
  check('アカウント：準備中の時は、そのまま遊べると案内する', accountHtml({ status: 'unavailable' }).includes('アカウント機能は準備中') && accountHtml({ status: 'unavailable' }).includes('そのまま遊べる'))
  const summary = (floor) => ({ deepestFloor: floor, topJobLevel: 7, itemCount: 12, monsterCount: 2, defeatedSpecies: 30 })
  const conflictAccount = acct({ status: 'loggedIn', name: 'トーン', sync: 'conflict', conflict: { local: summary(11), server: summary(21), serverUpdatedAt: Date.now(), serverRev: 3 } })
  const conflictHtml = render(React.createElement(SaveConflictDialog, { account: conflictAccount }))
  check('セーブの選択：両方の要約と3つのボタンが出る',
    conflictHtml.includes('アカウントのセーブ') && conflictHtml.includes('この端末のセーブ') && conflictHtml.includes('21階') && conflictHtml.includes('11階') && conflictHtml.includes('あとで決める'))
  check('セーブの選択：食い違いが無い時・あとで決めた時は出ない',
    render(React.createElement(SaveConflictDialog, { account: acct({ status: 'loggedIn', sync: 'saved' }) })) === ''
    && render(React.createElement(SaveConflictDialog, { account: { ...conflictAccount, conflictHidden: true } })) === '')
  const emptySlots = { weapon: null, armor: null, accessory1: null, accessory2: null }
  const setupProps = (over) => ({
    onDepart: noop, checkpoints: [1], items: [], equipment: { slots: emptySlots, hasEquippedBefore: false }, jobId: 'swordsman', jobLevels: {},
    onOpenMonsters: noop, onSelectJob: noop, onOpenEquipment: noop, onOpenAccount: noop, account: null, ...over,
  })
  const setupWith = (account, over = {}) => render(React.createElement(SetupScreen, setupProps({ account, ...over })))
  const guestSetup = setupWith(acct({}))
  check('ロビー：ゲストは「ゲスト」と出て、帯を押すとアカウントへ行ける', /<button class="player-bar"[^>]*アカウントを開く"/.test(guestSetup) && guestSetup.includes('>ゲスト<'))
  const inSetup = setupWith(acct({ status: 'loggedIn', name: 'トーン', sync: 'saved' }), { jobLevels: { swordsman: { level: 1, exp: 0 } } })
  check('ロビー：ログイン中はユーザー名・職業・レベルが出る', inSetup.includes('>トーン<') && inSetup.includes('剣士') && inSetup.includes('>Lv1<') && !inSetup.includes('player-bar-warning'))
  check('ロビー：タイトル・ランキング・アカウントのアイコン・出発の準備は出さない',
    [guestSetup, inSetup].every((h) => !['text-hackslash-2', '拠点ロビー', 'ranking-btn', 'profile-icon', '出発の準備', '連れていく仲間'].some((t) => h.includes(t))))
  check('ロビー：保存できていない時・セーブを選んでいない時は、名前の横で知らせる',
    setupWith(acct({ status: 'loggedIn', name: 'トーン', sync: 'error', error: 'network' })).includes('>保存できていない<')
    && setupWith(acct({ status: 'loggedIn', name: 'トーン', sync: 'conflict' })).includes('>セーブを選んでいない<'))
  check('ロビー：準備中・確認中は帯を押せない（表示だけ）',
    [acct({ status: 'unavailable' }), acct({ status: 'checking' }), null].every((ac) => /<div class="player-bar"/.test(setupWith(ac))) && setupWith(acct({ status: 'unavailable' })).includes('>オフライン<'))
  const { expProgress, applyJobExp, expToNextLevel: needExp } = await server.ssrLoadModule('/src/systems/progressState.js')
  const gaugeAt = (level, exp) => setupWith(acct({}), { jobLevels: { swordsman: { level, exp } } })
  check('経験値のゲージ：0・半分・上がる直前・最大レベル',
    expProgress({ level: 5, exp: 0 }).percent === 0 && Math.abs(expProgress({ level: 20, exp: needExp(20) / 2 }).percent - 50) <= 1
    && expProgress({ level: 20, exp: needExp(20) - 1 }).percent === 99 && expProgress({ level: 99, exp: 0 }).isMax)
  const at40 = gaugeAt(20, Math.ceil(needExp(20) * 0.4))
  check('経験値：ゲージは割合、数字は次のレベルまでに必要な量。％は出さない。最大レベルは「最大レベル」',
    at40.includes('width:40%') && at40.includes(`>あと ${needExp(20) - Math.ceil(needExp(20) * 0.4)} EXP<`) && !at40.includes('%<')
    && gaugeAt(99, 0).includes('>最大レベル<') && gaugeAt(99, 0).includes('width:100%') && !gaugeAt(99, 0).includes('あと '))
  check('経験値：残りの数は、足した時にちょうど上がる数',
    [[1, 0], [12, 357], [50, 3]].every(([level, exp]) => {
      const { remaining } = expProgress({ level, exp })
      return applyJobExp({ level, exp }, remaining).level === level + 1 && applyJobExp({ level, exp }, remaining - 1).level === level
    }))
  const { JOB_IDS: ALL_JOBS } = await server.ssrLoadModule('/src/data/jobs.js')
  const towerOf = (n) => setupWith(acct({}), { checkpoints: Array.from({ length: n }, (_, i) => 1 + i * 5) })
  const floorsIn = (html) => [...html.matchAll(/class="tower-floor ([a-z]*)"[^>]*aria-label="(\d+)階、/g)].map((m) => [Number(m[2]), m[1]])
  check('塔：上ほど深い階で、最初は一番深い階が選ばれている',
    floorsIn(towerOf(6)).map(([f]) => f).join() === '26,21,16,11,6,1' && floorsIn(towerOf(6)).filter(([, c]) => c === 'selected').map(([f]) => f).join() === '26')
  check('塔：階がいくつでも、まだ行っていない所と土台は1つずつ（1階だけ・20個）',
    [1, 20].every((n) => floorsIn(towerOf(n)).length === n && ['tower-beyond', 'tower-base'].every((c) => towerOf(n).split(`class="${c}"`).length === 2)))
  const beyondOf = (n) => towerOf(n).match(/class="tower-beyond" aria-hidden="true">.*?<\/div>/)?.[0] || ''
  check('塔：まだ行っていない階は、次の階から5階ごとに続く。飾りなので押せない・読み上げない',
    [[1, 6], [6, 31], [20, 101]].every(([n, next]) => {
      const nums = [...beyondOf(n).matchAll(/<span>(\d+)階/g)].map((m) => Number(m[1]))
      return nums.length >= 15 && nums.every((f, i) => f === next + i * 5) && !beyondOf(n).includes('<button')
    }))
  const { SPECIES_BY_ID: ICON_SPECIES } = await server.ssrLoadModule('/src/data/enemySpecies.js')
  const iconOf = (variant) => ({ sprite: 'ember', element: ICON_SPECIES.ember.element, variant, isBoss: false, name: ICON_SPECIES.ember.name })

  // ダンジョンタブの丸枠：アカウントのアイコンと同じもの。選んでいなければ名前の最初の1文字
  const { ELEMENT_COLORS: RING_COLORS } = await server.ssrLoadModule('/src/data/colorPalette.js')
  const { getVariantGlow: ringGlow } = await server.ssrLoadModule('/src/data/enemySprites.js')
  const ringOf = (over, props = {}) => setupWith(acct(over), props).match(/<span class="player-ring .*?<span class="player-ring-level">Lv\d+<\/span>/)?.[0] || ''
  const loggedIn = { status: 'loggedIn', name: 'トーン', sync: 'saved' }
  const letterIn = (html) => html.match(/player-ring-letter">([^<]*)</)?.[1]
  const pathsIn = (html) => (html.match(/<rect [^>]*>/g) || []).join('')
  const { default: IconForRing } = await server.ssrLoadModule('/src/components/common/ProfileIcon.jsx')
  check('丸枠：モンスターのアイコンなら、アカウントのアイコンと同じ絵と枠の色（普通・上位種・レア個体）',
    [null, 'elder', 'rare'].every((v) => {
      const ring = ringOf(loggedIn, { profileIcon: iconOf(v) })
      const account = render(React.createElement(IconForRing, { icon: iconOf(v), name: 'トーン', size: 64 }))
      const color = ringGlow(v) || RING_COLORS[ICON_SPECIES.ember.element]
      return pathsIn(ring).length > 0 && pathsIn(ring).startsWith(pathsIn(account).slice(0, 400)) && ring.includes(color) && account.includes(color) && letterIn(ring) === undefined
    }))
  check('丸枠：アイコンを選んでいなければ名前の最初の1文字（ゲストは「ゲ」）',
    letterIn(ringOf(loggedIn)) === 'ト' && letterIn(ringOf({ ...loggedIn, name: 'aki' })) === 'A' && letterIn(ringOf({})) === 'ゲ' && !ringOf(loggedIn).includes('<svg'))
  check('丸枠：職業を変えてもアイコンは変わらず、職業の名前は帯に出る',
    ['mage', 'hunter'].every((id) => letterIn(ringOf(loggedIn, { jobId: id })) === 'ト') && setupWith(acct(loggedIn), { jobId: 'mage' }).includes('player-bar-job">魔導士<'))

  // ランキング画面
  const { RankingView } = await server.ssrLoadModule('/src/pages/RankingScreen.jsx')
  const rankRow = (rank, name, value, over = {}) => ({ id: `id-${name}`, rank, name, value, jobId: 'mage', icon: null, ...over })
  const rankBoards = {
    floor: { top: [rankRow(1, 'たろう', 42, { icon: { sprite: 'ember', element: 'fire', variant: 'rare', isBoss: false } }), rankRow(2, 'トーン', 23, { me: true })], me: { id: 'id-トーン', rank: 2, value: 23, jobId: 'mage' } },
    level: { top: [rankRow(1, 'トーン', 31, { me: true })], me: { rank: 1, value: 31, jobId: 'mage' } },
  }
  const ranking = (over) => render(React.createElement(RankingView, {
    status: 'ready', boards: rankBoards, account: acct({ status: 'loggedIn', name: 'トーン', sync: 'saved' }), deepestFloor: 23, jobLevels: { mage: { level: 31, exp: 0 } },
    onBack: noop, onRetry: noop, onOpenAccount: noop, onOpenProfile: noop, ...over,
  }))
  const rankFloor = ranking({})
  check('ランキング：最高到達階が並び、自分の行と自分の順位が分かる',
    rankFloor.includes('最高到達階') && rankFloor.includes('最大レベル') && rankFloor.includes('たろう') && rankFloor.includes('<b>42</b>階') && rankFloor.includes('ranking-row me') && rankFloor.includes('2位'))
  check('ランキング：モンスターのアイコンも出る', rankFloor.includes('profile-icon monster variant-rare'))
  const rankLevel = ranking({ initialBoard: 'level' })
  check('ランキング：最大レベルは職業つきで出る', rankLevel.includes('Lv<b>31</b>') && rankLevel.includes('魔導士') && !rankLevel.includes('たろう'))
  const rankGuest = ranking({ account: acct({}), boards: { floor: { top: rankBoards.floor.top.map(({ me, ...r }) => r), me: null }, level: { top: [], me: null } }, deepestFloor: 8 })
  check('ランキング：ゲストも見られて、自分の記録（順位なし）と登録への案内が出る',
    rankGuest.includes('たろう') && rankGuest.includes('<b>8</b>階') && rankGuest.includes('ゲスト（順位なし）') && rankGuest.includes('登録・ログインするとランキングにのる') && !rankGuest.includes('ranking-row me'))
  check('ランキング：でたらめなアイコンの値が来ても、画面は壊れない',
    ranking({ boards: { ...rankBoards, floor: { me: null, top: [rankRow(1, 'わるもの', 9, { icon: { sprite: 'constructor', element: 'toString', variant: '__proto__' }, jobId: 'constructor' })] } } }).includes('わるもの'))
  check('ランキング：読みこみ中・失敗・まだ誰もいない時の表示',
    ranking({ status: 'loading', boards: null }).includes('読みこみ中') && ranking({ status: 'error', boards: null }).includes('もう一度')
    && ranking({ boards: { floor: { top: [], me: null }, level: { top: [], me: null } } }).includes('まだ誰ものっていない'))
  check('ランキング：自分の記録も、順位があれば押せる（ゲストは押せない）', /<button[^>]*class="ranking-mine"/.test(rankFloor) && /<div class="ranking-mine"/.test(rankGuest))
  check('ランキング：行を押すとプロフィールが開くボタンになっている', /<button[^>]*class="ranking-row me[^>]*aria-label="2位 トーン のプロフィール"/.test(rankFloor))

  // プロフィール画面
  const { ProfileView } = await server.ssrLoadModule('/src/pages/ProfileScreen.jsx')
  const { profileFromSave } = await server.ssrLoadModule('/src/systems/profileData.js')
  const { generateLoot: lootForProfile } = await server.ssrLoadModule('/src/systems/lootSystem.js')
  const profRng = createSeededRng(5)
  const profItems = Array.from({ length: 200 }, () => lootForProfile({ floor: 40, grade: 'boss', rng: profRng }))
  const profWeapon = profItems.find((it) => it.slot === 'weapon' && it.weaponType === 'sword' && it.skills.length > 1 && it.enchants.length > 0)
  const profSave = {
    items: [...profItems, ...createStarterEquipment()], jobId: 'swordsman', jobLevels: { swordsman: { level: 21, exp: 0 }, cleric: { level: 4, exp: 0 } },
    equipSlots: { weapon: profWeapon.id, armor: 'starter_armor', accessory1: null, accessory2: null },
  }
  const profile = (save, over = {}) => render(React.createElement(ProfileView, {
    status: 'ready', data: { id: 'x', name: 'たろう', floor: 42, icon: iconOf('rare'), profile: profileFromSave(save) }, onBack: noop, onRetry: noop, onOpenDictionary: noop, ...over,
  }))
  const profHtml = profile(profSave)
  check('プロフィール：名前・到達階・5職業のレベル・ステータス・装備が出る',
    profHtml.includes('たろう') && profHtml.includes('<b>42</b>階') && (profHtml.match(/class="profile-job /g) || []).length === 5 && profHtml.includes('Lv21') && profHtml.includes('剣士・装備込み')
    && profHtml.includes(equipName(profWeapon)) && !profHtml.includes(profWeapon.name) && profHtml.includes('なめし革の胴着') && profHtml.includes('会心') && profHtml.includes('skill-chip') && profHtml.includes('enchant-chip'))
  check('プロフィール：付けていない所は「なし」', (profHtml.match(/profile-equip empty/g) || []).length === 2)
  check('プロフィール：自己紹介を書いていない人は「よろしくお願いします！」', profHtml.includes('>よろしくお願いします！<'))
  check('プロフィール：自己紹介のタグは、動かずに文字のまま出る', (() => {
    const html = profile({ ...profSave, profileComment: '<img src=x onerror=alert(1)>' })
    return html.includes('&lt;img src=x onerror=alert(1)&gt;') && !html.includes('<img')
  })())
  check('プロフィール：空のセーブの人でも、読みこみ中・失敗・見つからない時でも、画面は壊れない',
    profile({}).includes('武器') && profile({}, { status: 'loading', data: null }).includes('読みこみ中') && profile({}, { status: 'error', data: null }).includes('もう一度') && profile({}, { status: 'missing', data: null }).includes('見つからなかった'))
  check('プロフィール：フレンド用のボタンを置く場所は、中身が無い間は何も出ない', !profHtml.includes('profile-actions') && profile(profSave, { actions: 'ここ' }).includes('profile-actions'))
  const commentHtml = accountHtml({ status: 'loggedIn', name: 'トーン', sync: 'saved' })
  const withComment = render(React.createElement(AccountScreen, { account: acct({ status: 'loggedIn', name: 'トーン', sync: 'saved' }), onBack: noop, comment: 'やあ', onSaveComment: noop }))
  check('アカウント：ログイン中は自己紹介を書ける（今の文と文字数・既定の文が分かる）', withComment.includes('自己紹介') && withComment.includes('value="やあ"') && withComment.includes('2/50文字') && withComment.includes('placeholder="よろしくお願いします！"'))
  check('アカウント：ゲストには自己紹介の欄を出さない', !render(React.createElement(AccountScreen, { account: acct({}), onBack: noop, comment: '', onSaveComment: noop })).includes('profile-comment') && !commentHtml.includes('profile-comment'))
  check('アカウント：登録の説明に、ほかの人にも見えるものが書いてある', guestHtml.includes('自己紹介は、ランキングからほかの人にも見える'))

  // ダンジョンタブ（2回目以降）：帯・チェックポイント・出発ボタンだけ
  const { createStarterEquipment: starterForLobby } = await server.ssrLoadModule('/src/data/starterEquipment.js')
  const lobbyItems = starterForLobby()
  const lobbyWeapon = lobbyItems.find((it) => it.slot === 'weapon' && it.weaponType === 'sword')
  const readySetup = setupWith(acct({}), {
    items: lobbyItems, equipment: { slots: { ...emptySlots, weapon: lobbyWeapon.id }, hasEquippedBefore: true }, jobLevels: { swordsman: { level: 4, exp: 0 } },
  })
  check('ダンジョンタブ：帯に今の職業とレベル、その下に塔（チェックポイント）と出発ボタンだけが出る',
    readySetup.includes('剣士') && readySetup.includes('>Lv4<') && !readySetup.includes('section-label') && readySetup.includes('aria-label="出発チェックポイント"') && readySetup.includes('出発！') && !readySetup.includes('出発の準備'))
  check('ダンジョンタブ：2回目以降は、職業の一覧・装備スロット・説明文を出さない',
    !readySetup.includes('job-card') && !readySetup.includes('最初の職業') && !readySetup.includes('現在の装備') && !readySetup.includes('自動で攻撃'))
  check('ダンジョンタブ：武器を外したままだと出発できず、装備タブへ案内する', (() => {
    const html = setupWith(acct({}), { items: lobbyItems, equipment: { slots: emptySlots, hasEquippedBefore: true } })
    return /<button class="start-btn" disabled/.test(html) && html.includes('武器が未装備') && html.includes('下の「装備」タブ')
  })())

  // 装備タブ：職業を選ぶ欄
  const equipJobHtml = render(React.createElement(EquipmentScreen, {
    jobId: 'mage', jobLevel: 2, jobLevels: { mage: { level: 2, exp: 5 }, swordsman: { level: 7, exp: 0 } }, onSelectJob: noop,
    items: lobbyItems, equipment: { slots: emptySlots, hasEquippedBefore: true, equippedSlotOf: () => null },
    onRemoveItems: noop, onUpdateItem: noop, onBack: noop,
  }))
  check('装備タブ：一番上で職業を選べる（5つ・レベルつき・選択中が分かる）',
    (equipJobHtml.match(/class="job-card/g) || []).length === 5 && equipJobHtml.includes('job-card selected') && equipJobHtml.includes('Lv7') && equipJobHtml.includes('job-grid compact'))
  check('装備タブ：選んでいる職業が使える武器と、次のレベルまでの経験値が出る', equipJobHtml.includes('魔導士が使える武器：杖・魔導書') && equipJobHtml.includes('次のLvまで'))
  check('装備タブ：武器が外れている時は知らせる', equipJobHtml.includes('武器が未装備'))

  // 下のタブから開く画面：上に戻るボタンを出さない（下のタブで移動する）。戦闘中の辞典は、下のタブが無いので出す
  const { default: MonstersNoBack } = await server.ssrLoadModule('/src/pages/MonsterScreen.jsx')
  const { default: BestiaryNoBack } = await server.ssrLoadModule('/src/pages/BestiaryScreen.jsx')
  const { default: Dictionary } = await server.ssrLoadModule('/src/pages/GlossaryDictionary.jsx')
  const tabScreens = [equipJobHtml, render(React.createElement(MonstersNoBack, { monsters: [], onToggleParty: noop, onRelease: noop })),
    render(React.createElement(BestiaryNoBack, { entries: {} })), render(React.createElement(Dictionary))]
  check('装備・仲間・図鑑・辞典：上の帯はあって、戻るボタンは無い', tabScreens.every((h) => (h.includes('dict-title') || h.includes('bestiary-header')) && !h.includes('dict-back') && !h.includes('←')))
  check('戦闘中の辞典：戻るボタンがある', render(React.createElement(Dictionary, { onBack: noop })).includes('← もどる'))

  // アカウント画面：アイコンを選ぶ欄
  const iconAccount = (over, props = {}) => render(React.createElement(AccountScreen, { account: acct(over), onBack: noop, onSelectIcon: noop, iconOptions: [], profileIcon: null, ...props }))
  const iconGuest = iconAccount({})
  check('アカウント：アイコンの欄が出る（ゲストでも。最初は文字アイコンが選ばれている）',
    iconGuest.includes('>アイコン<') && iconGuest.includes('名前の最初の1文字') && /class="icon-option selected"[^>]*aria-label="文字のアイコン"|aria-label="文字のアイコン"[^>]*class="icon-option selected"/.test(iconGuest) && iconGuest.includes('仲間にすると'))
  const iconPicked = iconAccount({ status: 'loggedIn', name: 'トーン', sync: 'saved' }, { iconOptions: [iconOf(null), iconOf('elder'), iconOf('rare')], profileIcon: iconOf('rare') })
  check('アカウント：仲間にしたモンスターと色違いが並び、選んでいるものが分かる',
    (iconPicked.match(/class="icon-option/g) || []).length === 4 && (iconPicked.match(/icon-option selected/g) || []).length === 1
    && iconPicked.includes(`aria-label="${ICON_SPECIES.ember.name}（レア個体）"`) && iconPicked.includes(`aria-label="${ICON_SPECIES.ember.name}（上位種）"`) && iconPicked.includes(`>${ICON_SPECIES.ember.name}（レア個体）<`))
  check('アカウント：準備中・確認中はアイコンの欄を出さない', !iconAccount({ status: 'unavailable' }).includes('icon-grid') && !iconAccount({ status: 'checking' }).includes('icon-grid'))
  check('アカウント：アイコンの欄があっても、登録・ログインの欄は今まで通り', iconGuest.includes('新規登録') && iconGuest.includes('type="password"') && iconPicked.includes('ログアウト'))

  // 強さの型（硬い・素早い など）の表示は消した（強さの差は残っている）
  const { generateEnemy: genForTag } = await server.ssrLoadModule('/src/systems/enemyGenerator.js')
  const { createBattle: battleForTag } = await server.ssrLoadModule('/src/systems/battleEngine.js')
  const { default: BattleForTag } = await server.ssrLoadModule('/src/components/BattleScreen.jsx')
  const { default: BestiaryForTag } = await server.ssrLoadModule('/src/pages/BestiaryScreen.jsx')
  const typedDefs = Array.from({ length: 30 }, (_, i) => genForTag({ floor: i + 1 })).filter((d) => d.statType && d.statType !== 'balance')
  const tagBattles = typedDefs.slice(0, 6).map((enemyDef) => render(React.createElement(BattleForTag, {
    battle: battleForTag({ jobId: 'swordsman', weapon: lobbyWeapon, enemyDef, seed: 1 }),
    setBattle: noop, onExit: noop, onOpenDictionary: noop,
  })))
  check('戦闘画面：型のある敵（硬い・素早い など）でも、型の札は出ない',
    typedDefs.length > 0 && tagBattles.every((html) => !html.includes('stat-type') && !/>(硬い|素早い|力|タフ)</.test(html)))
  check('図鑑：型の札と「強さの型」の行は出ない', (() => {
    const html = render(React.createElement(BestiaryForTag, { entries: Object.fromEntries(Object.keys(ICON_SPECIES).map((id) => [id, { seen: 1, defeated: 1, recruited: 0 }])), onBack: noop }))
    return !html.includes('stat-type') && !html.includes('強さの型')
  })())
  check('アカウントの画面に絵文字は使っていない', !/\p{Extended_Pictographic}/u.test(guestHtml + inHtml + conflictHtml))

  console.log('\n■ 塔の前の後ろ姿と、出発の演出')
  const { BACK_SPRITES } = await server.ssrLoadModule('/src/data/species/backs.js')
  const { JOB_BACK_SPRITES, JOB_BACK_COLORS } = await server.ssrLoadModule('/src/data/jobBacks.js')
  const { ALL_SPECIES } = await server.ssrLoadModule('/src/data/enemySpecies.js')
  const { ENEMY_SPRITES, SPRITE_KEYS } = await server.ssrLoadModule('/src/data/enemySprites.js')
  const { JOBS } = await server.ssrLoadModule('/src/data/jobs.js')
  const noBack = ALL_SPECIES.filter((sp) => sp.tier !== 'boss' && !BACK_SPRITES[sp.id]).map((sp) => sp.id)
  check('仲間にできる種族の全部に後ろ姿がある（無ければ node tools/back-art/build.js）', noBack.length === 0, noBack.join(' '))
  const badBack = Object.entries(BACK_SPRITES).filter(([id, rows]) => rows.length !== ENEMY_SPRITES[id]?.length || rows.some((r) => r.length !== rows.length || [...r].some((c) => !SPRITE_KEYS[c])))
  check('後ろ姿の大きさと使っている文字が、正面の絵と同じ決まり', badBack.length === 0, badBack.map(([id]) => id).join(' '))
  check('全部の職業に後ろ姿がある（24×24・決めた色だけ）',
    Object.keys(JOBS).every((id) => JOB_BACK_SPRITES[id]?.length === 24 && JOB_BACK_SPRITES[id].every((r) => r.length === 24 && [...r].every((c) => c === '.' || JOB_BACK_COLORS[c]))))
  const partner = { id: 'm', name: 'ヒノコ', element: 'fire', sprite: 'ember', isBoss: false, variant: null }
  const alone = setupWith({ status: 'guest' })
  const together = setupWith({ status: 'guest' }, { partner })
  check('塔の前：仲間がいない時は職業だけ、いる時は2人', alone.includes('lobby-member hero') && !alone.includes('lobby-member partner') && together.includes('with-partner') && together.includes('lobby-member partner'))
  check('出発を押すまで、演出の幕は出ていない', !together.includes('departing') && !together.includes('depart-veil'))

  console.log('\n■ 付けている装備が、塔の前の後ろ姿に映る')
  const gearItem = (id, slot, element, rarity, extra = {}) => ({ id, slot, element, rarity, name: '見本', ...extra })
  const worn = [
    gearItem('g-sword', 'weapon', 'fire', 'epic', { weaponType: 'sword' }), gearItem('g-staff', 'weapon', 'thunder', 'rare', { weaponType: 'staff' }),
    gearItem('g-bow', 'weapon', 'earth', 'legendary', { weaponType: 'bow' }), gearItem('g-tome', 'weapon', 'light', 'unique', { weaponType: 'tome' }),
    gearItem('g-armor', 'armor', 'water', 'legendary'), gearItem('g-ring', 'accessory', 'light', 'epic'), gearItem('g-amulet', 'accessory', 'dark', 'common', { name: '見本のお守り' }),
    { id: 'g-plain', slot: 'weapon', weaponType: 'sword', element: null, rarity: 'common', name: '剣' },
  ]
  const lobbyWith = (jobId, slots) => setupWith({ status: 'guest' }, { jobId, items: worn, equipment: { slots: { ...emptySlots, ...slots }, hasEquippedBefore: true } })
  const backOf = (html) => html.match(/<svg class="job-back"[^>]*>/)?.[0] || ''
  const full = lobbyWith('swordsman', { weapon: 'g-sword', armor: 'g-armor', accessory1: 'g-ring', accessory2: 'g-amulet' })
  check('剣・鎧・アクセ2つを付けると、4つとも映る（剣は斜めに背負う）', backOf(full).includes('data-gear="weapon armor accessory1 accessory2"') && backOf(full).includes('data-carry="slant"') && full.includes('job-back-floats'))
  check('杖は手に持って床につく、弓は背負う、魔導書は浮かす', backOf(lobbyWith('mage', { weapon: 'g-staff' })).includes('data-carry="floor"') && backOf(lobbyWith('hunter', { weapon: 'g-bow' })).includes('data-carry="back"') && backOf(lobbyWith('mage', { weapon: 'g-tome' })).includes('data-carry="float"'))
  check('アクセの宝石の光は半透明のマスで出る（コモンだけなら光なし）', /fill-opacity="0\.\d+"/.test(full) && !/fill-opacity/.test(lobbyWith('swordsman', { accessory2: 'g-amulet' })))
  const plainLobby = lobbyWith('swordsman', { weapon: 'g-plain' })
  check('無属性の初期装備は、今までと同じ絵（何も映らない）', !backOf(plainLobby).includes('data-gear') && !plainLobby.includes('job-back-floats') && backOf(plainLobby) !== '')
  check('装備で絵が変わる', full !== plainLobby && lobbyWith('mage', { weapon: 'g-staff' }) !== lobbyWith('mage', { weapon: 'g-tome' }))
} finally {
  await server.close()
}

// ============================================================
console.log('\n============================================')
console.log(`結果: ✅ ${passCount} / ❌ ${failCount}`)
if (failCount > 0) process.exit(1)
console.log('画面レンダリングスモークテスト全通過！')
