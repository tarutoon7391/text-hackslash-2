// 装備管理画面（GDD 11番・12番）
// 拠点から開き、職業の選択・所持している全装備の確認・4スロットへの付け替え・合成（+値の強化と
// スキル/エンチャントの引き継ぎ）を行う
// 職業はここで選ぶ（ダンジョンタブは出発に関わる最低限だけにしてある。初めて遊ぶ時の最初の1回だけはダンジョンタブで選ぶ）
// 並び：職業 → ステータス → 今の装備4つ → セット → 合成素材 → スキルの書 → 持っている装備
//   今の装備の4つだけは、スクロールしても画面の上に残る（職業とステータスは引っ込む）
// 装備は職業ごとに覚えている（職業を変えると、その職業で最後に着ていた装備に戻る）
// セット：今の職業で5つまで。番号を押すと、中身と「着替える」「今の装備を登録」が中央に出る
// 詳しい中身は画面を切り替えず、中央からふくらむポップアップで出す（外をタッチすると、いちばん上の1枚だけ閉じる）
//   持っている装備をタップ → その装備の詳細
//   今の装備をタップ       → 今と変更後の比較。下の一覧を短く押すと右に入り、長押しするとその装備の詳細が重なる
//   セットの番号をタップ   → そのセットの中身と、着替えた時のステータスの変化
//   （比較の一覧には、今の職業でそのスロットに装備できる物だけを出す。ほかの職業用の物は「持っている装備」にある）
// 一覧はスクロール可（本質的に一覧性が必要な部分＝GDD 3番の例外）
// 一覧は横4つの小さなマス（種類の絵・レア度の枠色・+値・主なステータスだけ）。今の装備も同じマスで出す
// スキル/エンチャントの表示は共通チップコンポーネントを再利用する
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { JOBS } from '../data/jobs.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { getElementDef, getElementLabel } from '../data/elements.js'
import { RARITIES } from '../data/rarities.js'
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { ALL_SKILLS_BY_ID } from '../data/skills_elemental.js'
import { EQUIP_SLOTS, EQUIP_SLOTS_BY_KEY, listEquippableItems, setsOf, isSetWorn, resolveSlots } from '../systems/equipmentState.js'
import { buildPlayerStats, getItemStats } from '../systems/playerStats.js'
import { fuse, skillSlotCount, enchantSlotCount, expToNextPlus } from '../systems/fusionSystem.js'
import { previewSkillBook, applySkillBook } from '../systems/skillBook.js'
import { FILTER_STATS, filterAndSortItems, formatStatGain } from '../systems/equipmentFilter.js'
import SkillChipList from '../components/common/SkillChipList.jsx'
import EnchantChipList from '../components/common/EnchantChipList.jsx'
import FusionScreen from '../components/equipment/FusionScreen.jsx'
import EquipCell, { displayName } from '../components/equipment/EquipCell.jsx'
import { equipName } from '../data/equipIcons.js'
import EquipIcon from '../components/equipment/EquipIcon.jsx'
import JobPicker, { jobWeaponNames } from '../components/common/JobPicker.jsx'
import { expToNextLevel } from '../systems/progressState.js'

const TAB_DEFS = [
  { key: 'weapon', label: '武器' },
  { key: 'armor', label: '防具' },
  { key: 'accessory', label: 'アクセ' },
]

const LONG_PRESS_MS = 450  // これだけ押し続けたら長押し
const LONG_PRESS_MOVE = 10 // 指がこれより動いたら（スクロールなど）長押しにしない（px）

// 比較の表に並べるステータス
const COMPARE_STATS = [
  { key: 'atk', label: 'ATK' },
  { key: 'def', label: 'DEF' },
  { key: 'hp', label: 'HP' },
  { key: 'mp', label: 'MP' },
  { key: 'spd', label: 'SPD' },
  { key: 'crit', label: '会心', unit: '%' },
]

export default function EquipmentScreen({
  jobId,
  jobLevel = 1,
  jobLevels = null, // 全職業のレベル（職業を選ぶ欄に出す）。渡さなければ職業の欄は出さない
  onSelectJob = null,
  items,
  equipment,
  shards = {},
  onSpendShards,
  books = {},
  onSpendBook,
  onRemoveItems,
  onUpdateItem,
  onOpenDictionary,
  dictionaryOpen = false, // 上に用語辞典を開いている間は、下のタブを押せるようにポップアップをしまう
  initialTab = null, // 最初から開いておく一覧（ふだんは閉じておく）
  initialPopups = [], // 最初から開いておくポップアップ（同上。描画テスト用）
}) {
  const [tab, setTab] = useState(initialTab) // 開いている一覧の種別（null=閉じている）
  // 開いているポップアップ（後ろにあるほど手前に重なる。閉じる時は一番手前の1枚だけ）
  //   { type: 'detail', itemId, slotKey }  装備の詳細。slotKey は比較から開いた時の、付け替え先のスロット
  //                                        view を付けると見るだけ（合成から開いた時。付け替えなどのボタンを出さない）
  //   { type: 'fusion', itemId }           itemId をベースにした合成
  //   { type: 'compare', slotKey, nextId } 今の装備と変更後の比較。nextId は右に入れた装備
  //   { type: 'set', index }               今の職業のセット（index＝0〜4）の中身と、着替え・登録・消す
  const [popups, setPopups] = useState(initialPopups)
  const tabsRef = useRef(null)
  const bodyRef = useRef(null)
  const [filterStat, setFilterStat] = useState(null)  // 絞り込むステータス（null=すべて表示・入手順）
  const [sortOrder, setSortOrder] = useState('desc')  // 'desc'=大きい順 | 'asc'=小さい順
  const [compareFilter, setCompareFilter] = useState(null)     // 比較の一覧のほうの絞り込み・並び（下の一覧とは別に持つ）
  const [compareOrder, setCompareOrder] = useState('desc')
  const [replacingBook, setReplacingBook] = useState(null)     // 入れ替える枠を選んでいる途中のスキルの書（スキルID）
  const [setConfirm, setSetConfirm] = useState(null)           // セットの「上書き」「消す」の確かめ中（'save' | 'delete' | null）
  const [toast, setToast] = useState(null)                     // {msg, isError}
  const toastTimer = useRef(null)
  const press = useRef({ timer: null, x: 0, y: 0, fired: false }) // 長押しの途中の状態
  const downOutside = useRef(false)                            // ポップアップの外を押し始めたか

  const job = JOBS[jobId]
  const itemsById = useMemo(() => Object.fromEntries(items.map((it) => [it.id, it])), [items])
  // 表示するステータスは戦闘で使われる値そのもの（職業レベル・装備・+値・エンチャント込み）
  const totalStats = buildPlayerStats({ jobId, level: jobLevel, slots: equipment.slots, itemsById })
  const tabItems = items.filter((it) => it.slot === tab)
  const jobSets = setsOf(equipment.sets, jobId) // 今の職業のセット5つ（空きは null）
  // その装備を使っている所（今の職業が着ている分は除く）：ほかの職業の装備・セット
  const usageOf = (itemId) => (equipment.usageOf ? equipment.usageOf(itemId, jobId) : [])
  const usageText = (usage) => [
    ...usage.filter((u) => u.type === 'job').map((u) => `${JOBS[u.jobId].name}の装備`),
    ...usage.filter((u) => u.type === 'set').map((u) => `${JOBS[u.jobId].name}のセット${u.index + 1}`),
  ].join('・')
  // マスに付ける印（他＝ほかの職業が着ている、S＝セットに入っている。どこでも使っていなければ null）
  const usageMark = (itemId) => {
    const usage = usageOf(itemId)
    return usage.some((u) => u.type === 'job') ? '他' : usage.length > 0 ? 'S' : null
  }
  // 絞り込み・並べ替え：上がるステータスを選ぶと、そのステータスが上がる装備だけを上がり幅順に並べる
  const visibleItems = filterAndSortItems(tabItems, { statKey: filterStat, order: sortOrder })

  const showToast = (msg, isError = false) => {
    setToast({ msg, isError })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2400)
  }

  // ===== 装備の付け替え =====

  const equipTo = (slotKey, item) => {
    const error = equipment.equip({ jobId, slotKey, item })
    if (error) showToast(`🚫 ${error}`, true)
    else showToast(`${equipName(item)}を装備した`)
    return !error
  }

  // 比較から選んで付けた：ポップアップを全部閉じる（今の装備とステータスの変化がすぐ見える）
  const equipFromCompare = (slotKey, item) => {
    if (equipTo(slotKey, item)) closeAll()
  }

  // ===== ポップアップの開閉 =====

  const openDetail = (itemId, slotKey = null, view = false) => {
    setReplacingBook(null)
    setPopups((list) => [...list, { type: 'detail', itemId, slotKey, view }])
  }
  const openFusion = (itemId) => {
    setReplacingBook(null)
    setPopups((list) => [...list, { type: 'fusion', itemId }])
  }
  const openCompare = (slotKey) => {
    setCompareFilter(null)
    setCompareOrder('desc')
    setPopups((list) => [...list, { type: 'compare', slotKey, nextId: null }])
  }
  const openSet = (index) => {
    setSetConfirm(null)
    setPopups((list) => [...list, { type: 'set', index }])
  }
  // 比較の右に入れる装備を変える（同じ物をもう一度押すと空に戻る）
  const chooseNext = (itemId) =>
    setPopups((list) => list.map((pop, i) => (i === list.length - 1 ? { ...pop, nextId: pop.nextId === itemId ? null : itemId } : pop)))
  const closeTop = () => { setReplacingBook(null); setSetConfirm(null); setPopups((list) => list.slice(0, -1)) }
  const closeAll = () => { setReplacingBook(null); setSetConfirm(null); setPopups([]) }

  // ===== セット =====

  // セットに着替える（登録した物が無くなっていた枠は、今の装備のままになる）
  const wearSet = (index) => {
    const result = equipment.applySet({ jobId, index, items })
    if (!result) return
    closeAll()
    showToast(result.missing.length > 0
      ? `セット${index + 1}に着替えた（無くなった装備の枠は今のまま）`
      : `セット${index + 1}に着替えた`)
  }
  // 今の装備をセットに登録する（登録済みの番号なら上書き）
  const registerSet = (index) => {
    equipment.saveSet({ jobId, index })
    setSetConfirm(null)
    showToast(`今の装備をセット${index + 1}に登録した`)
  }
  const removeSet = (index) => {
    equipment.deleteSet({ jobId, index })
    closeAll()
    showToast(`セット${index + 1}を消した`)
  }

  // PCのキーボード：Escでも一番手前の1枚を閉じる
  useEffect(() => {
    if (popups.length === 0 || dictionaryOpen) return undefined
    const onKey = (ev) => {
      // スキルの説明などが上に出ている間は、そちらを先に閉じてもらう
      if (ev.key === 'Escape' && !document.querySelector('.equip-pop .popup-overlay, .equip-pop .gloss-overlay')) closeTop()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [popups.length, dictionaryOpen])

  useEffect(() => () => clearTimeout(press.current.timer), [])

  // ===== 長押し =====
  // 押したまま動かさずにいたら onLong。指が動いた時（スクロール）と、先に離した時は何もしない
  // 長押しのあとに届くクリックは、短く押した扱いにしない
  const longPress = (onLong, onShort) => ({
    onPointerDown: (ev) => {
      if (ev.button > 0) return
      const state = press.current
      clearTimeout(state.timer)
      Object.assign(state, { x: ev.clientX, y: ev.clientY, fired: false })
      state.timer = setTimeout(() => { state.fired = true; onLong() }, LONG_PRESS_MS)
    },
    onPointerMove: (ev) => {
      const { timer, x, y } = press.current
      if (Math.hypot(ev.clientX - x, ev.clientY - y) > LONG_PRESS_MOVE) clearTimeout(timer)
    },
    onPointerUp: () => clearTimeout(press.current.timer),
    onPointerLeave: () => clearTimeout(press.current.timer),
    onPointerCancel: () => clearTimeout(press.current.timer),
    onContextMenu: (ev) => ev.preventDefault(), // スマホの長押しメニューを出さない
    onClick: () => {
      if (press.current.fired) { press.current.fired = false; return }
      onShort()
    },
  })

  // ===== 下の一覧の開閉 =====
  // 閉じている時・別の種別を押した時は開く。開いている種別をもう一度押すと閉じる
  const toggleTab = (key) => {
    const next = tab === key ? null : key
    setTab(next)
    // 一覧は画面の下のほうで開くので、見出しを上まで寄せて中身が見えるようにする
    // （scrollIntoView は外側のページまで動かすことがあるので、この画面の中だけを動かす）
    if (next && !tab) {
      requestAnimationFrame(() => {
        const tabs = tabsRef.current
        const body = bodyRef.current
        if (!tabs || !body) return
        // 上に残っている「今の装備」の下に見出しが来るようにする（PCでは左の列にあるので関係ない）
        const box = tabs.getBoundingClientRect()
        const pinned = body.querySelector('.equip-pinned')?.getBoundingClientRect()
        const covered = pinned && pinned.right > box.left ? pinned.height : 0
        body.scrollTop += box.top - body.getBoundingClientRect().top - covered - 8
      })
    }
  }

  // ===== スキルの書 =====
  // 持っている書の一覧（★の高い順→名前順）
  const bookList = Object.keys(books)
    .filter((id) => books[id] > 0 && ALL_SKILLS_BY_ID[id])
    .map((id) => ({ skill: ALL_SKILLS_BY_ID[id], count: books[id] }))
    .sort((a, b) => b.skill.star - a.skill.star || a.skill.name.localeCompare(b.skill.name, 'ja'))

  // 書を武器に使う（replaceIndex：枠が埋まっている時に入れ替える枠）
  const useBook = (weapon, skillId, replaceIndex = null) => {
    const result = applySkillBook({ weapon, skillId, replaceIndex })
    if (result.error) {
      showToast(`🚫 ${result.error}`, true)
      return
    }
    onUpdateItem(result.item)
    onSpendBook(skillId)
    setReplacingBook(null)
    const name = ALL_SKILLS_BY_ID[skillId].name
    if (result.kind === 'plus') {
      showToast(result.plusUp ? `✨ ${name} +${result.plusUp.from}→+${result.plusUp.to}` : `${name}の書を使ったが、+値は上がらなかった`, !result.plusUp)
    } else {
      showToast(result.kind === 'add' ? `${name} を覚えた` : `${name} に入れ替えた`)
    }
  }

  // ===== 合成 =====
  // 親にできるのは「同じ部位・ベース以外・装備中でない」装備
  const fusionCandidatesOf = (base) =>
    items.filter((it) => it.slot === base.slot && it.id !== base.id && !equipment.equippedSlotOf(it.id))

  const doFusion = (base, { parents, shardsUsed, keepSkillKeys, keepEnchantKeys }) => {
    const result = fuse({ base, parents, shardsUsed, keepSkillKeys, keepEnchantKeys })
    if (result.error) {
      showToast(`🚫 ${result.error}`, true)
      return
    }
    onUpdateItem(result.item)
    if (result.removedIds.length > 0) onRemoveItems(result.removedIds)
    onSpendShards(shardsUsed)
    // 合成のポップアップを閉じる（素材にして無くなった装備の詳細も）
    setPopups((list) => list.filter((pop) => pop.type !== 'fusion' && !result.removedIds.includes(pop.itemId)))
    const before = base.plus || 0
    // スキルの+値が上がっていたら一緒に知らせる（おまけ要素）
    const skillUpText = result.skillUps
      .map((up) => `✨ ${ALL_SKILLS_BY_ID[up.skillId]?.name || 'スキル'} +${up.from}→+${up.to}`)
      .join(' ')
    const mainText = result.item.plus > before
      ? `合成成功！ +${before} → +${result.item.plus}`
      : `合成した（合成経験値 +${result.gainedExp}）`
    showToast(skillUpText ? `${mainText} ／ ${skillUpText}` : mainText)
  }

  // +値の効果込みのステータス文字列
  const statLine = (item) => {
    const st = getItemStats(item, jobLevel)
    if (item.slot === 'weapon') return `${WEAPON_TYPES[item.weaponType].name} ／ ATK+${st.atk}`
    if (item.slot === 'armor') return `DEF+${st.def}・HP+${st.hp}`
    return `HP+${st.hp}・MP+${st.mp}`
  }

  // ===== 描画部品 =====

  // 一覧のマスに出す数字（絞り込み中はそのステータスの上がり幅、ふだんは部位ごとの主なステータス）
  const cellStat = (item, statKey) => {
    const gain = statKey && formatStatGain(item, statKey)
    if (gain) return gain
    const st = getItemStats(item, jobLevel)
    if (item.slot === 'weapon') return `ATK${st.atk}`
    if (item.slot === 'armor') return `DEF${st.def}`
    return `HP${st.hp}`
  }

  // 装備のマス。枠の色＝レア度、数字の色＝属性、E＝装備中、薄い＝今の職業では装備できない
  // 装備中でない物には、ほかで使っていれば小さい印を付ける（他＝ほかの職業が着ている、S＝セットに入っている）
  const renderCell = (item, { statKey = null, picked = false, label = '', handlers }) => {
    const equipped = Boolean(equipment.equippedSlotOf(item.id))
    const mark = equipped ? 'E' : usageMark(item.id)
    return (
      <EquipCell
        key={item.id}
        item={item}
        stat={cellStat(item, statKey)}
        mark={mark}
        markKind={mark && !equipped ? 'other' : null}
        equipped={equipped}
        picked={picked}
        blocked={item.slot === 'weapon' && !job.equipableWeaponTypes.includes(item.weaponType)}
        label={label}
        handlers={handlers}
      />
    )
  }

  // 詳細ビュー内の装備ボタン行（部位ごとに対応するスロットへ）
  const renderEquipButtons = (item, pickSlot = null) => {
    const equippedSlot = equipment.equippedSlotOf(item.id)
    const slotDefs = pickSlot ? [pickSlot] : EQUIP_SLOTS.filter((s) => s.accepts === item.slot)
    // 今と変更後の比較を開くボタン（装備中の物の時だけ。比較から開いた詳細には出さない）
    const changeSlot = pickSlot ? null : EQUIP_SLOTS_BY_KEY[equippedSlot]
    // 武器の職業制限（GDD 8番）：装備不可の武器種はボタンを無効化して理由を表示する
    const jobBlocked =
      item.slot === 'weapon' && !job.equipableWeaponTypes.includes(item.weaponType)
    return (
      <div className="equip-actions">
        {changeSlot && (
          <button className="equip-action-btn change" onClick={() => openCompare(changeSlot.key)}>
            {changeSlot.name}変更
          </button>
        )}
        {slotDefs.map((slotDef) =>
          equippedSlot === slotDef.key ? (
            <button
              key={slotDef.key}
              className="equip-action-btn equipped"
              onClick={() => { equipment.unequip(slotDef.key); showToast(`${slotDef.name}を外した`) }}
            >
              ✅ {slotDef.name}装備中（タップで外す）
            </button>
          ) : (
            <button
              key={slotDef.key}
              className="equip-action-btn"
              disabled={jobBlocked}
              onClick={() => (pickSlot ? equipFromCompare(slotDef.key, item) : equipTo(slotDef.key, item))}
            >
              {slotDef.name}に装備する
            </button>
          )
        )}
        {jobBlocked && (
          <div className="equip-block-note">
            🚫 {job.name}は{WEAPON_TYPES[item.weaponType].name}を装備できない
          </div>
        )}
      </div>
    )
  }

  // 装備の詳細（ポップアップの中身）：装備の中身の確認・付け替え・合成への入口
  // pickSlot：比較から開いた時の、付け替え先のスロット。view：見るだけ
  const renderDetail = (item, pickSlot = null, view = false) => {
    const rarity = RARITIES[item.rarity]
    const elem = getElementDef(item.element) // 初期装備はelement=null（無属性）
    const plus = item.plus || 0
    const capped = plus > jobLevel

    return (
      <>
          <div className="loot-card" style={{ borderColor: rarity.color }}>
            <div className="loot-head">
              <span className="loot-name">
                <EquipIcon item={item} size="1.5em" /> {displayName(item)}
              </span>
              <span className="loot-rarity" style={{ color: rarity.color }}>{rarity.name}</span>
            </div>
            <div className="loot-meta">
              {elem.icon}{getElementLabel(item.element)} ／ {statLine(item)}
              {item.floor != null && ` ／ ${item.floor}階産`}
            </div>
            <div className="loot-meta">
              +値 {plus}（次の+1まで合成経験値 {expToNextPlus(plus) - (item.plusExp || 0)}）
            </div>
            {capped && (
              <div className="depart-note fusion-cap-note">
                ⚠️ {job.name}はLv{jobLevel}なので、効果が出ているのは +{jobLevel} ぶんまで
              </div>
            )}
            {usageOf(item.id).length > 0 && (
              <div className="loot-meta equip-usage">ほかで使っている所：{usageText(usageOf(item.id))}</div>
            )}
          </div>

          {!view && (
            <>
              {renderEquipButtons(item, pickSlot)}
              <button className="equip-action-btn fusion" onClick={() => openFusion(item.id)}>
                ⚒ この装備をベースに合成する
              </button>
            </>
          )}

          {item.slot === 'weapon' && (
            <>
              <h2 className="section-label">スキル（{(item.skills || []).length}/{skillSlotCount(item)}枠）</h2>
              <SkillChipList skills={item.skills} onOpenDictionary={view ? null : onOpenDictionary} />

              {/* スキルの書を使う：同じスキルなら+値チャンス／空き枠があれば覚える／埋まっていれば入れ替え */}
              {!view && <h2 className="section-label">スキルの書を使う</h2>}
              {view ? null : bookList.length === 0 ? (
                <div className="equip-hint">スキルの書を持っていない。敵がたまに落とす（その敵の属性のスキル）</div>
              ) : (
                bookList.map(({ skill, count }) => {
                  const pv = previewSkillBook(item, skill.id)
                  const label = pv.kind === 'plus' ? `+1チャンス ${Math.round(pv.chance * 100)}%`
                    : pv.kind === 'add' ? '覚える'
                    : pv.kind === 'replace' ? '入れ替える'
                    : '使えない'
                  return (
                    <div key={skill.id} className="book-row">
                      <div className="book-info">
                        <span className={`book-name elem-${skill.element}`}>📜 {'★'.repeat(skill.star)} {skill.name} ×{count}</span>
                        <span className="book-desc">{pv.kind === 'blocked' ? pv.reason : skill.desc}</span>
                      </div>
                      <button
                        className="quick-equip-btn book-use-btn"
                        disabled={pv.kind === 'blocked'}
                        onClick={() => (pv.kind === 'replace' ? setReplacingBook(skill.id) : useBook(item, skill.id))}
                      >
                        {label}
                      </button>
                    </div>
                  )
                })
              )}
              {!view && replacingBook && ALL_SKILLS_BY_ID[replacingBook] && (
                <div className="book-replace">
                  <div className="depart-note">
                    「{ALL_SKILLS_BY_ID[replacingBook].name}」と入れ替えるスキルを選ぶ（選んだスキルは消える）
                  </div>
                  {(item.skills || []).map((ref, index) => (
                    <button key={index} className="use-btn danger" onClick={() => useBook(item, replacingBook, index)}>
                      {ALL_SKILLS_BY_ID[ref.skillId]?.name}{ref.plus > 0 ? `(+${ref.plus})` : ''} を消して入れ替える
                    </button>
                  ))}
                  <button className="back-btn" onClick={() => setReplacingBook(null)}>やめる</button>
                </div>
              )}
            </>
          )}
          <h2 className="section-label">エンチャント（{(item.enchants || []).length}/{enchantSlotCount(item)}枠）</h2>
          {enchantSlotCount(item) === 0 ? (
            <div className="equip-hint">このレア度にはエンチャント枠がない</div>
          ) : (
            <EnchantChipList enchants={item.enchants} />
          )}
          {!view && (
            <div className="equip-hint">
              スキル・エンチャントは合成で他の装備から引き継げる（{PROGRESSION_CONFIG.material.shardName}だけの合成なら+値だけ上がる）
            </div>
          )}
      </>
    )
  }

  // 絞り込み・並べ替え：上がるステータスを選ぶ → そのステータスの昇順/降順で並ぶ（下の一覧と比較の一覧で共通）
  const renderFilter = ({ statKey, setStatKey, order, setOrder }) => (
    <div className="equip-filter">
      <div className="equip-filter-stats">
        <button className={`filter-chip ${statKey === null ? 'selected' : ''}`} onClick={() => setStatKey(null)}>
          すべて
        </button>
        {FILTER_STATS.map((st) => (
          <button
            key={st.key}
            className={`filter-chip ${statKey === st.key ? 'selected' : ''}`}
            onClick={() => setStatKey(statKey === st.key ? null : st.key)}
          >
            {st.label}
          </button>
        ))}
      </div>
      {/* 並び順はステータスを選んだ時だけ効くので、その時だけ出す */}
      {statKey !== null && (
        <button className="sort-order-btn" onClick={() => setOrder(order === 'desc' ? 'asc' : 'desc')}>
          {order === 'desc' ? '▼ 降順（高い順）' : '▲ 昇順（低い順）'}
        </button>
      )}
    </div>
  )

  // 比較の左右の1つぶん（マス・名前・その装備だけの性能）。空なら点線のマス
  const renderCompareSide = (item, { slotDef, emptyText, label }) => (
    <div className="compare-side">
      {item ? (
        <>
          {renderCell(item, { label, handlers: { onClick: () => openDetail(item.id, slotDef.key) } })}
          <span className="compare-name" style={{ color: RARITIES[item.rarity].color }}>{displayName(item)}</span>
          <span className="compare-meta">{getElementDef(item.element).icon}{statLine(item)}</span>
          <span className="compare-meta">
            {item.slot === 'weapon' && `スキル${(item.skills || []).length}・`}エンチャント{(item.enchants || []).length}
          </span>
        </>
      ) : (
        <>
          <div className="equip-cell empty" />
          <span className="compare-meta">{emptyText}</span>
        </>
      )}
    </div>
  )

  // 今の装備と変更後の比較（ポップアップの中身）：上半分が比較、下半分が付けられる装備の一覧
  // 数字は装備込みの自分のステータス（戦闘で使う値）。武器種の補正やエンチャントの%も入る
  const renderCompare = ({ slotKey, nextId }) => {
    const slotDef = EQUIP_SLOTS_BY_KEY[slotKey]
    const current = itemsById[equipment.slots[slotKey]]
    const equippable = listEquippableItems({ jobId, slotKey, items })
    const candidates = equippable.filter((it) => it.id !== current?.id)
    const next = candidates.find((it) => it.id === nextId)
    const shown = filterAndSortItems(candidates, { statKey: compareFilter, order: compareOrder })
    const kind = TAB_DEFS.find((t) => t.key === slotDef.accepts).label
    const hasOthers = items.some((it) => it.slot === slotDef.accepts && !equippable.includes(it)) // 持ってはいるが、この職業では使えない
    // もう片方のアクセ枠に付けている物を選んだ時は、そこから移ってくる
    const movedFrom = next && equipment.equippedSlotOf(next.id)
    const nextStats = next && buildPlayerStats({
      jobId,
      level: jobLevel,
      slots: { ...equipment.slots, ...(movedFrom ? { [movedFrom]: null } : {}), [slotKey]: next.id },
      itemsById,
    })
    return (
      <>
        <div className="compare-title">{slotDef.name}の変更</div>
        <div className="compare-items">
          {renderCompareSide(current, { slotDef, emptyText: '何も付けていない', label: '今：' })}
          <span className="compare-arrow" aria-label="から">→</span>
          {renderCompareSide(next, { slotDef, emptyText: '下から選ぶ', label: '変更後：' })}
        </div>
        <div className="compare-table">
          {COMPARE_STATS.map(({ key, label, unit = '' }) => {
            const diff = nextStats ? nextStats[key] - totalStats[key] : 0
            return (
              <div key={key} className="compare-row">
                <span className="compare-label">{label}</span>
                <span>{totalStats[key]}{unit}</span>
                <span className="compare-to">→</span>
                {nextStats ? <b>{nextStats[key]}{unit}</b> : <span className="compare-none">－</span>}
                <span className={`compare-diff${diff > 0 ? ' up' : diff < 0 ? ' down' : ''}`}>
                  {diff > 0 ? `+${diff}` : diff < 0 ? `−${-diff}` : nextStats ? '±0' : ''}
                </span>
              </div>
            )
          })}
        </div>
        <div className="compare-actions">
          <button className="equip-action-btn change" disabled={!next} onClick={() => equipFromCompare(slotKey, next)}>
            {movedFrom ? `${slotDef.name}へ移す` : '装備する'}
          </button>
          {current && (
            <button
              className="equip-action-btn compare-remove"
              onClick={() => { equipment.unequip(slotKey); showToast(`${slotDef.name}を外した`) }}
            >
              外す
            </button>
          )}
        </div>
        {candidates.length > 0 && (
          <>
            {renderFilter({ statKey: compareFilter, setStatKey: setCompareFilter, order: compareOrder, setOrder: setCompareOrder })}
            <div className="compare-hint">短く押すと比較、長押しで詳細</div>
          </>
        )}
        <div className="compare-list">
          {candidates.length === 0 ? (
            <div className="equip-hint">
              {current
                ? `付け替えられる${kind}をほかに持っていない。`
                : slotDef.accepts === 'weapon' ? `${job.name}が装備できる武器を持っていない。` : `${kind}をまだ持っていない。`}
              {slotDef.accepts === 'weapon' && `使えるのは${jobWeaponNames(job)}。`}
              敵がたまに落とす
              {hasOthers && '（ほかの職業用の武器は「持っている装備」にある）'}
            </div>
          ) : shown.length === 0 ? (
            <div className="equip-hint">
              {FILTER_STATS.find((st) => st.key === compareFilter).label}が上がる{kind}は、ほかに持っていない
            </div>
          ) : (
            <div className="equip-grid">
              {shown.map((item) => renderCell(item, {
                statKey: compareFilter,
                picked: item.id === nextId,
                handlers: longPress(() => openDetail(item.id, slotKey), () => chooseNext(item.id)),
              }))}
            </div>
          )}
        </div>
      </>
    )
  }

  // セット（ポップアップの中身）：中身の4つ、着替えた時のステータスの変化、着替える・登録・消す
  // 空きの番号なら、今の装備をそのまま登録できる
  const renderSet = ({ index }) => {
    const set = jobSets[index]
    const title = <div className="compare-title">{job.name}のセット{index + 1}</div>
    // 4つのマス（slots の中身を並べる。持っていない物・空の枠は点線のマス）
    const cells = (slots) => (
      <div className="equip-grid set-grid">
        {EQUIP_SLOTS.map((slotDef) => {
          const item = itemsById[slots[slotDef.key]]
          return item ? (
            <Fragment key={slotDef.key}>
              {renderCell(item, { label: `${slotDef.name}：`, handlers: { onClick: () => openDetail(item.id, null, true) } })}
            </Fragment>
          ) : (
            <div key={slotDef.key} className={`equip-cell empty${slots[slotDef.key] ? ' lost' : ''}`} aria-label={`${slotDef.name}：${slots[slotDef.key] ? '無くなった' : 'なし'}`}>
              {slots[slotDef.key] ? '✕' : slotDef.name}
            </div>
          )
        })}
      </div>
    )
    if (!set) {
      return (
        <>
          {title}
          <div className="set-note">まだ登録していない。今の装備をこの番号に登録できる</div>
          {cells(equipment.slots)}
          <div className="compare-actions">
            <button className="equip-action-btn change" onClick={() => registerSet(index)}>今の装備を登録する</button>
          </div>
        </>
      )
    }
    const worn = isSetWorn({ set, slots: equipment.slots, items })
    // 着替えたあとの装備（登録した物が無くなっていた枠は、今の装備のまま）
    const after = resolveSlots({ wanted: set.slots, fallback: equipment.slots, jobId, items })
    const afterStats = buildPlayerStats({ jobId, level: jobLevel, slots: after.slots, itemsById })
    return (
      <>
        {title}
        {cells(set.slots)}
        {after.missing.length > 0 && (
          <div className="depart-note">⚠️ 登録した装備が{after.missing.length}つ無くなっている（✕の枠）。着替えても、その枠は今の装備のまま</div>
        )}
        <div className="compare-table">
          {COMPARE_STATS.map(({ key, label, unit = '' }) => {
            const diff = afterStats[key] - totalStats[key]
            return (
              <div key={key} className="compare-row">
                <span className="compare-label">{label}</span>
                <span>{totalStats[key]}{unit}</span>
                <span className="compare-to">→</span>
                <b>{afterStats[key]}{unit}</b>
                <span className={`compare-diff${diff > 0 ? ' up' : diff < 0 ? ' down' : ''}`}>
                  {diff > 0 ? `+${diff}` : diff < 0 ? `−${-diff}` : '±0'}
                </span>
              </div>
            )
          })}
        </div>
        {setConfirm && (
          <div className="depart-note">
            {setConfirm === 'save' ? `セット${index + 1}の中身を、今の装備に入れ替える` : `セット${index + 1}を消す（装備そのものは無くならない）`}
          </div>
        )}
        {!setConfirm ? (
          <>
            <div className="compare-actions">
              <button className="equip-action-btn change" disabled={worn} onClick={() => wearSet(index)}>
                {worn ? '今この装備' : 'このセットに着替える'}
              </button>
            </div>
            <div className="compare-actions">
              <button className="equip-action-btn" disabled={worn} onClick={() => setSetConfirm('save')}>今の装備で上書き</button>
              <button className="equip-action-btn compare-remove" onClick={() => setSetConfirm('delete')}>消す</button>
            </div>
          </>
        ) : (
          <div className="compare-actions">
            <button
              className={`equip-action-btn ${setConfirm === 'delete' ? 'fusion-run' : 'change'}`}
              onClick={() => (setConfirm === 'save' ? registerSet(index) : removeSet(index))}
            >
              {setConfirm === 'save' ? '上書きする' : '消す'}
            </button>
            <button className="equip-action-btn compare-remove" onClick={() => setSetConfirm(null)}>やめる</button>
          </div>
        )}
      </>
    )
  }

  // ポップアップ1枚。中央からふくらんで出て、外をタッチするとその1枚だけ閉じる
  // （外を押し始めて外で離した時だけ。長押しで開いた直後に指を離しても閉じない）
  const renderPopup = (pop, index) => {
    const item = pop.itemId ? itemsById[pop.itemId] : null
    if (pop.type !== 'compare' && pop.type !== 'set' && !item) return null // もう持っていない装備
    const name = {
      detail: () => `${displayName(item)}の詳細`, fusion: () => `${displayName(item)}の合成`,
      compare: () => `${EQUIP_SLOTS_BY_KEY[pop.slotKey].name}の変更`, set: () => `${job.name}のセット${pop.index + 1}`,
    }[pop.type]()
    return (
      <div
        key={index}
        className="equip-pop-overlay"
        onPointerDown={(ev) => { downOutside.current = ev.target === ev.currentTarget }}
        onClick={(ev) => {
          if (ev.target === ev.currentTarget && downOutside.current) closeTop()
          downOutside.current = false
        }}
      >
        <div
          className={`equip-pop ${pop.type}${pop.type === 'fusion' ? ' compare' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label={name}
          style={item ? { borderColor: RARITIES[item.rarity].color } : undefined}
        >
          {pop.type === 'detail' && renderDetail(item, pop.slotKey ? EQUIP_SLOTS_BY_KEY[pop.slotKey] : null, pop.view)}
          {pop.type === 'compare' && renderCompare(pop)}
          {pop.type === 'set' && renderSet(pop)}
          {pop.type === 'fusion' && (
            <FusionScreen
              base={item}
              candidates={fusionCandidatesOf(item)}
              shards={shards}
              jobLevel={jobLevel}
              onConfirm={(choice) => doFusion(item, choice)}
              onOpenDetail={(id) => openDetail(id, null, true)}
              longPress={longPress}
              usedText={(id) => usageText(usageOf(id))}
              usedMark={usageMark}
            />
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="equip-screen scene-camp">
      <div className="equip-header">
        <span className="dict-title">🎒 装備・アイテム</span>
      </div>

      <div className="equip-body equip-home" ref={bodyRef}>
        {/* PCの広い画面では、この下の2つのまとまりを左右に並べる（スマホでは上から順に続く） */}
        <div className="equip-side">
        {/* 職業を選ぶ（装備は職業ごとに覚えている。初めてなる職業は防具・アクセを引き継ぎ、今の武器が使えない時だけ武器が空になる） */}
        {jobLevels && onSelectJob && (
          <>
            <h2 className="section-label equip-job-label">職業</h2>
            <JobPicker jobId={jobId} jobLevels={jobLevels} onSelectJob={onSelectJob} compact />
            <div className="equip-hint">
              {job.name}が使える武器：{jobWeaponNames(job)}。装備は職業ごとに覚えていて、職業を変えるとその職業の装備に戻る
            </div>
            {!equipment.slots.weapon && equipment.hasEquippedBefore && (
              <div className="depart-note equip-job-note">⚠️ 武器が未装備。下の「武器」の枠を押して、{job.name}が使える武器を選ぼう</div>
            )}
          </>
        )}

        {/* 装備込みのステータス合計（職業ベース＋装備＋エンチャント） */}
        <div className="stat-row equip-stat-row">
          <span className="equip-stat-owner job-exp-line">
            <span>{job.icon} {job.name} Lv{jobLevel}（装備込み）</span>
            {jobLevels && <span className="job-exp">次のLvまで {Math.max(0, expToNextLevel(jobLevel) - (jobLevels[jobId]?.exp || 0))}</span>}
          </span>
          HP{totalStats.hp}／MP{totalStats.mp}／ATK{totalStats.atk}／DEF{totalStats.def}／SPD{totalStats.spd}／会心{totalStats.crit}%
        </div>

        {/* 今の装備の4つ。スクロールしても上に残る。タップで今と変更後の比較が開く */}
        <div className="equip-pinned">
          <div className="equip-grid">
            {EQUIP_SLOTS.map((slotDef) => {
              const item = itemsById[equipment.slots[slotDef.key]]
              const handlers = { onClick: () => openCompare(slotDef.key) }
              return item ? (
                <Fragment key={slotDef.key}>{renderCell(item, { label: `${slotDef.name}：`, handlers })}</Fragment>
              ) : (
                <button key={slotDef.key} className="equip-cell empty" aria-label={`${slotDef.name}：なし`} {...handlers}>
                  {slotDef.name}
                </button>
              )
            })}
          </div>
        </div>

        {/* セット：今の職業で5つまで。番号を押すと、中身と着替え・登録が中央に出る */}
        <div className="equip-sets" role="group" aria-label={`${job.name}のセット`}>
          <span className="equip-sets-label">セット</span>
          {jobSets.map((set, index) => {
            const worn = isSetWorn({ set, slots: equipment.slots, items })
            const weapon = set && itemsById[set.slots.weapon]
            return (
              <button
                key={index}
                className={`equip-set-chip${set ? ' filled' : ''}${worn ? ' worn' : ''}`}
                aria-label={`セット${index + 1}：${worn ? '今の装備' : set ? '登録済み' : '空き'}`}
                onClick={() => openSet(index)}
              >
                <span className="equip-set-num">{index + 1}</span>
                {set ? <span className="equip-set-icon">{weapon ? <EquipIcon item={weapon} /> : '－'}</span> : <span className="equip-set-plus">＋</span>}
              </button>
            )
          })}
        </div>
        </div>
        <div className="equip-side">
        {/* 合成素材（欠片）の所持数 */}
        <h2 className="section-label">合成素材</h2>
        {Object.keys(shards).length === 0 ? (
          <div className="equip-hint">{PROGRESSION_CONFIG.material.shardName}をまだ持っていない。敵を倒すと手に入る</div>
        ) : (
          <div className="chip-list">
            {Object.keys(shards).map(Number).sort((x, y) => x - y).map((tier) => (
              <span key={tier} className="skill-chip shard-chip">🔷 ランク{tier} ×{shards[tier]}</span>
            ))}
          </div>
        )}

        {/* スキルの書の所持数（使うのは武器の詳細画面から） */}
        <h2 className="section-label">スキルの書</h2>
        {bookList.length === 0 ? (
          <div className="equip-hint">まだ持っていない。敵がたまに落とす</div>
        ) : (
          <>
            <div className="chip-list">
              {bookList.map(({ skill, count }) => (
                <span key={skill.id} className={`skill-chip elem-${skill.element}`}>📜 {'★'.repeat(skill.star)} {skill.name} ×{count}</span>
              ))}
            </div>
            <div className="equip-hint">武器の詳細を開くと、スキルの書を使える</div>
          </>
        )}

        {/* 種別タブ＋所持アイテム一覧（最初は閉じていて、種別をタップすると開く） */}
        <h2 className="section-label">持っている装備</h2>
        <div className="equip-tabs owned-tabs" ref={tabsRef}>
          {TAB_DEFS.map((t) => (
            <button
              key={t.key}
              className={`equip-tab ${tab === t.key ? 'selected' : ''}`}
              aria-expanded={tab === t.key}
              onClick={() => toggleTab(t.key)}
            >
              {t.label}（{items.filter((it) => it.slot === t.key).length}） {tab === t.key ? '▲' : '▼'}
            </button>
          ))}
        </div>
        {tab && (
          <>
            {renderFilter({ statKey: filterStat, setStatKey: setFilterStat, order: sortOrder, setOrder: setSortOrder })}
            <div className="equip-list">
              {tabItems.length === 0 ? (
                <div className="equip-hint">
                  {TAB_DEFS.find((t) => t.key === tab).label}をまだ持っていない。ダンジョンでドロップを集めよう
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="equip-hint">
                  {FILTER_STATS.find((st) => st.key === filterStat).label}が上がる{TAB_DEFS.find((t) => t.key === tab).label}は持っていない
                </div>
              ) : (
                <div className="equip-grid">
                  {visibleItems.map((item) => renderCell(item, { statKey: filterStat, handlers: { onClick: () => openDetail(item.id) } }))}
                </div>
              )}
            </div>
          </>
        )}
        </div>
      </div>

      {/* 装備の詳細・比較・合成のポップアップ（用語辞典を開いている間はしまっておき、戻ると続きが出る） */}
      {!dictionaryOpen && popups.map(renderPopup)}

      {toast && (
        <div className={`toast ${toast.isError ? 'toast-error' : ''}`}>{toast.msg}</div>
      )}
    </div>
  )
}
