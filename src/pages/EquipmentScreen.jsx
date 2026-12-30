// 装備管理画面（GDD 11番・12番）
// 拠点から開き、職業の選択・所持している全装備の確認・4スロットへの付け替え・合成（+値の強化と
// スキル/エンチャントの引き継ぎ）を行う
// 職業はここで選ぶ（ダンジョンタブは出発に関わる最低限だけにしてある。初めて遊ぶ時の最初の1回だけはダンジョンタブで選ぶ）
// 付け替えの流れ：4スロットをタップ → 付けている物の詳細 → 「武器変更」→ 全画面の一覧から選ぶ
// （全画面の一覧には、今の職業でそのスロットに装備できる物だけを出す。ほかの職業用の物は最初の画面の「持っている装備」にある）
// 一覧はスクロール可（本質的に一覧性が必要な部分＝GDD 3番の例外）
// 一覧は横4つの小さなマス（種類の絵・レア度の枠色・+値・主なステータスだけ）。マスをタップすると、下に情報のパネルが出る
// スキル/エンチャントの表示は共通チップコンポーネントを再利用する
import { useEffect, useMemo, useRef, useState } from 'react'
import { JOBS } from '../data/jobs.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { getElementDef, getElementLabel } from '../data/elements.js'
import { RARITIES } from '../data/rarities.js'
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { ALL_SKILLS_BY_ID } from '../data/skills_elemental.js'
import { EQUIP_SLOTS, EQUIP_SLOTS_BY_KEY, listEquippableItems } from '../systems/equipmentState.js'
import { buildPlayerStats, getItemStats } from '../systems/playerStats.js'
import { fuse, skillSlotCount, enchantSlotCount, expToNextPlus } from '../systems/fusionSystem.js'
import { previewSkillBook, applySkillBook } from '../systems/skillBook.js'
import { FILTER_STATS, filterAndSortItems, formatStatGain } from '../systems/equipmentFilter.js'
import SkillChipList from '../components/common/SkillChipList.jsx'
import EnchantChipList from '../components/common/EnchantChipList.jsx'
import FusionScreen from '../components/equipment/FusionScreen.jsx'
import JobPicker, { jobWeaponNames } from '../components/common/JobPicker.jsx'
import { expToNextLevel } from '../systems/progressState.js'

const TAB_DEFS = [
  { key: 'weapon', label: '武器' },
  { key: 'armor', label: '防具' },
  { key: 'accessory', label: 'アクセ' },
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
  initialTab = null, // 最初から開いておく一覧（ふだんは閉じておく）
  initialPickedId = null, // 最初から情報のパネルに出しておく装備（同上。描画テスト用）
}) {
  const [tab, setTab] = useState(initialTab) // 開いている一覧の種別（null=閉じている）
  const [pickedId, setPickedId] = useState(initialPickedId)    // 下の一覧でタップしたマスの装備（情報のパネルに出す）
  const [pickerPickedId, setPickerPickedId] = useState(null)   // 全画面一覧のほうでタップしたマスの装備
  const tabsRef = useRef(null)
  const bodyRef = useRef(null)
  const [filterStat, setFilterStat] = useState(null)  // 絞り込むステータス（null=すべて表示・入手順）
  const [sortOrder, setSortOrder] = useState('desc')  // 'desc'=大きい順 | 'asc'=小さい順
  const [detailItemId, setDetailItemId] = useState(null)
  const [detailSlotKey, setDetailSlotKey] = useState(null)     // スロットから詳細を開いた時の、そのスロット
  const [pickerSlotKey, setPickerSlotKey] = useState(null)     // 付け替えの全画面一覧を開いているスロット
  const [pickerFilter, setPickerFilter] = useState(null)       // 全画面一覧のほうの絞り込み・並び（下の一覧とは別に持つ）
  const [pickerOrder, setPickerOrder] = useState('desc')
  const [pickerDetailId, setPickerDetailId] = useState(null)   // 全画面一覧から詳細を開いている装備のID
  const [fusionBaseId, setFusionBaseId] = useState(null)       // 合成画面を開いているベース装備のID
  const [replacingBook, setReplacingBook] = useState(null)     // 入れ替える枠を選んでいる途中のスキルの書（スキルID）
  const [toast, setToast] = useState(null)                     // {msg, isError}
  const toastTimer = useRef(null)

  const job = JOBS[jobId]
  const itemsById = useMemo(() => Object.fromEntries(items.map((it) => [it.id, it])), [items])
  // 表示するステータスは戦闘で使われる値そのもの（職業レベル・装備・+値・エンチャント込み）
  const totalStats = buildPlayerStats({ jobId, level: jobLevel, slots: equipment.slots, itemsById })
  const tabItems = items.filter((it) => it.slot === tab)
  // 絞り込み・並べ替え：上がるステータスを選ぶと、そのステータスが上がる装備だけを上がり幅順に並べる
  const visibleItems = filterAndSortItems(tabItems, { statKey: filterStat, order: sortOrder })
  const pickedItem = tab ? visibleItems.find((it) => it.id === pickedId) : null
  const detailItem = detailItemId ? itemsById[detailItemId] : null
  const pickerSlot = pickerSlotKey ? EQUIP_SLOTS_BY_KEY[pickerSlotKey] : null
  const pickerDetail = pickerDetailId ? itemsById[pickerDetailId] : null
  const fusionBase = fusionBaseId ? itemsById[fusionBaseId] : null

  const showToast = (msg, isError = false) => {
    setToast({ msg, isError })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2400)
  }

  // ===== 装備の付け替え =====

  const equipTo = (slotKey, item) => {
    const error = equipment.equip({ jobId, slotKey, item })
    if (error) showToast(`🚫 ${error}`, true)
    else showToast(`${item.name}を装備した`)
    return !error
  }

  // 全画面一覧から選んで付けた：最初の画面に戻る（4スロットとステータスの変化がすぐ見える）
  const equipFromPicker = (slotKey, item) => {
    if (!equipTo(slotKey, item)) return
    closePicker()
    closeDetail()
  }

  // ===== 詳細ビューの開閉 =====

  const openDetail = (itemId, slotKey = null) => { setDetailItemId(itemId); setDetailSlotKey(slotKey) }
  const closeDetail = () => { setDetailItemId(null); setDetailSlotKey(null); setReplacingBook(null) }

  // ===== 下の一覧の開閉 =====
  // 閉じている時・別の種別を押した時は開く。開いている種別をもう一度押すと閉じる
  const toggleTab = (key) => {
    const next = tab === key ? null : key
    setTab(next)
    setPickedId(null)
    // 一覧は画面の下のほうで開くので、見出しを上まで寄せて中身が見えるようにする
    // （scrollIntoView は外側のページまで動かすことがあるので、この画面の中だけを動かす）
    if (next && !tab) {
      requestAnimationFrame(() => {
        const tabs = tabsRef.current
        const body = bodyRef.current
        if (tabs && body) body.scrollTop += tabs.getBoundingClientRect().top - body.getBoundingClientRect().top - 8
      })
    }
  }

  // ===== 付け替えの全画面一覧の開閉 =====

  const openPicker = (slotKey) => {
    setPickerSlotKey(slotKey)
    setPickerFilter(null)
    setPickerOrder('desc')
    setPickerPickedId(null)
    setReplacingBook(null)
  }
  const closePickerDetail = () => { setPickerDetailId(null); setReplacingBook(null) }
  const closePicker = () => { setPickerSlotKey(null); setPickerPickedId(null); closePickerDetail() }

  // 情報のパネルが出ると一覧の見える所が縮むので、選んだマスが隠れていたら見える所まで動かす
  useEffect(() => {
    const cell = document.querySelector(pickerSlotKey ? '.equip-picker .equip-cell.picked' : '.equip-body .equip-cell.picked')
    const box = cell?.closest('.equip-picker-list, .equip-body')
    if (!box) return
    const c = cell.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    if (c.bottom > b.bottom - 6) box.scrollTop += c.bottom - b.bottom + 6
    else if (c.top < b.top + 6) box.scrollTop += c.top - b.top - 6
  }, [pickedId, pickerPickedId, pickerSlotKey])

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
  const fusionCandidates = fusionBase
    ? items.filter((it) => it.slot === fusionBase.slot && it.id !== fusionBase.id && !equipment.equippedSlotOf(it.id))
    : []

  const doFusion = ({ parents, shardsUsed, keepSkillKeys, keepEnchantKeys }) => {
    const result = fuse({ base: fusionBase, parents, shardsUsed, keepSkillKeys, keepEnchantKeys })
    if (result.error) {
      showToast(`🚫 ${result.error}`, true)
      return
    }
    onUpdateItem(result.item)
    if (result.removedIds.length > 0) onRemoveItems(result.removedIds)
    onSpendShards(shardsUsed)
    setFusionBaseId(null)
    const before = fusionBase.plus || 0
    // スキルの+値が上がっていたら一緒に知らせる（おまけ要素）
    const skillUpText = result.skillUps
      .map((up) => `✨ ${ALL_SKILLS_BY_ID[up.skillId]?.name || 'スキル'} +${up.from}→+${up.to}`)
      .join(' ')
    const mainText = result.item.plus > before
      ? `合成成功！ +${before} → +${result.item.plus}`
      : `合成した（合成経験値 +${result.gainedExp}）`
    showToast(skillUpText ? `${mainText} ／ ${skillUpText}` : mainText)
  }

  // +値つきの表示名／+値の効果込みのステータス文字列
  const displayName = (item) => `${item.name}${item.plus > 0 ? ` +${item.plus}` : ''}`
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

  // 横4つの小さなマスの一覧。枠の色＝レア度、数字の色＝属性、E＝装備中、薄い＝今の職業では装備できない
  const renderGrid = (list, { statKey, pickId, setPickId }) => (
    <div className="equip-grid">
      {list.map((item) => {
        const equipped = Boolean(equipment.equippedSlotOf(item.id))
        const blocked = item.slot === 'weapon' && !job.equipableWeaponTypes.includes(item.weaponType)
        return (
          <button
            key={item.id}
            className={`equip-cell elem-${item.element || 'none'}${pickId === item.id ? ' picked' : ''}${blocked ? ' blocked' : ''}`}
            style={{ '--rarity': RARITIES[item.rarity].color }}
            aria-label={`${displayName(item)}（${RARITIES[item.rarity].name}${equipped ? '・装備中' : ''}）`}
            aria-pressed={pickId === item.id}
            onClick={() => setPickId(pickId === item.id ? null : item.id)}
          >
            {equipped && <span className="equip-cell-mark">E</span>}
            {item.plus > 0 && <span className="equip-cell-plus">+{item.plus}</span>}
            <span className="equip-cell-icon">{item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon}</span>
            <span className="equip-cell-stat">{cellStat(item, statKey)}</span>
          </button>
        )
      })}
    </div>
  )

  // マスをタップした時に下へ出る情報のパネル（ここから装備・合成・くわしい画面へ）
  // slotDef を渡すと付け替えの全画面一覧用（ボタンはそのスロットだけ。詳細も全画面一覧の上に開く）
  const renderItemPanel = (item, { statKey, slotDef = null, onClose }) => {
    const rarity = RARITIES[item.rarity]
    const elem = getElementDef(item.element) // 初期装備はelement=null（無属性）
    const equippedSlot = equipment.equippedSlotOf(item.id)
    return (
      <div key={item.id} className="equip-info" style={{ borderColor: rarity.color }}>
        <div className="weapon-head">
          <span>
            {item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon} {displayName(item)}
            {equippedSlot && (
              <span className="equip-badge">装備中：{EQUIP_SLOTS.find((s) => s.key === equippedSlot).name}</span>
            )}
          </span>
          <span className="equip-info-side">
            <span className="weapon-rarity" style={{ color: rarity.color }}>{rarity.name}</span>
            <button className="equip-info-close" aria-label="情報を閉じる" onClick={onClose}>×</button>
          </span>
        </div>
        {/* 絞り込み中は、並べ替えの基準になっている上がり幅を目立たせて出す */}
        {statKey && formatStatGain(item, statKey) && (
          <div className="sort-key-badge">{formatStatGain(item, statKey)}</div>
        )}
        <div className="weapon-meta">
          {elem.icon}{getElementLabel(item.element)} ／ {statLine(item)}
          {item.floor != null && ` ／ ${item.floor}階産`}
        </div>
        {/* スキル/エンチャントは共通チップで表示（タップで詳細ポップアップ） */}
        {item.slot === 'weapon' && <SkillChipList skills={item.skills} onOpenDictionary={onOpenDictionary} />}
        <EnchantChipList enchants={item.enchants} />
        {renderQuickEquip(item, slotDef)}
      </div>
    )
  }

  // 情報のパネル内のボタン（詳細を開かずに装備／外す・合成ができる）
  const renderQuickEquip = (item, pickSlot = null) => {
    const equippedSlot = equipment.equippedSlotOf(item.id)
    const slotDefs = pickSlot ? [pickSlot] : EQUIP_SLOTS.filter((s) => s.accepts === item.slot)
    const jobBlocked =
      item.slot === 'weapon' && !job.equipableWeaponTypes.includes(item.weaponType)
    const fusionBtn = (
      <>
        <button className="quick-equip-btn fusion" onClick={() => setFusionBaseId(item.id)}>
          ⚒ 合成
        </button>
        <button
          className="quick-equip-btn detail"
          onClick={() => (pickSlot ? setPickerDetailId(item.id) : openDetail(item.id))}
        >
          詳細
        </button>
      </>
    )
    if (jobBlocked) {
      return (
        <>
          <div className="equip-block-note">🚫 {job.name}は{WEAPON_TYPES[item.weaponType].name}を装備できない</div>
          <div className="quick-equip">{fusionBtn}</div>
        </>
      )
    }
    return (
      <div className="quick-equip">
        {slotDefs.map((slotDef) =>
          equippedSlot === slotDef.key ? (
            <button
              key={slotDef.key}
              className="quick-equip-btn equipped"
              onClick={() => { equipment.unequip(slotDef.key); showToast(`${slotDef.name}を外した`) }}
            >
              外す
            </button>
          ) : (
            <button
              key={slotDef.key}
              className="quick-equip-btn"
              onClick={() => (pickSlot ? equipFromPicker(slotDef.key, item) : equipTo(slotDef.key, item))}
            >
              {/* 全画面一覧で、もう片方のアクセ枠に付けている物を選ぶと、そこから移ってくる */}
              {pickSlot && equippedSlot ? `${slotDef.name}へ移す` : slotDefs.length > 1 ? `${slotDef.name}に装備` : '装備する'}
            </button>
          )
        )}
        {fusionBtn}
      </div>
    )
  }

  // 詳細ビュー内の装備ボタン行（部位ごとに対応するスロットへ）
  const renderEquipButtons = (item, pickSlot = null) => {
    const equippedSlot = equipment.equippedSlotOf(item.id)
    const slotDefs = pickSlot ? [pickSlot] : EQUIP_SLOTS.filter((s) => s.accepts === item.slot)
    // 付け替えの全画面一覧を開くボタン（スロットから開いた時か、装備中の物の時だけ）
    const changeSlot = pickSlot ? null : EQUIP_SLOTS_BY_KEY[detailSlotKey || equippedSlot]
    // 武器の職業制限（GDD 8番）：装備不可の武器種はボタンを無効化して理由を表示する
    const jobBlocked =
      item.slot === 'weapon' && !job.equipableWeaponTypes.includes(item.weaponType)
    return (
      <div className="equip-actions">
        {changeSlot && (
          <button className="equip-action-btn change" onClick={() => openPicker(changeSlot.key)}>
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
              onClick={() => (pickSlot ? equipFromPicker(slotDef.key, item) : equipTo(slotDef.key, item))}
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

  // 詳細ビュー（全画面オーバーレイ）：装備の中身の確認・付け替え・合成への入口
  // pickSlot：付け替えの全画面一覧から開いた時の、付け替え先のスロット
  const renderDetail = (item, pickSlot = null) => {
    const rarity = RARITIES[item.rarity]
    const elem = getElementDef(item.element) // 初期装備はelement=null（無属性）
    const plus = item.plus || 0
    const capped = plus > jobLevel

    return (
      <div className={`equip-detail${pickSlot ? ' over-picker' : ''}`}>
        <div className="equip-header">
          <button className="dict-back" onClick={pickSlot ? closePickerDetail : closeDetail}>{pickSlot || !detailSlotKey ? '← 一覧' : '← 装備'}</button>
          <span className="dict-title">アイテム詳細</span>
        </div>
        <div className="equip-detail-body">
          <div className="loot-card" style={{ borderColor: rarity.color }}>
            <div className="loot-head">
              <span className="loot-name">
                {item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon} {displayName(item)}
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
          </div>

          {renderEquipButtons(item, pickSlot)}
          <button className="equip-action-btn fusion" onClick={() => setFusionBaseId(item.id)}>
            ⚒ この装備をベースに合成する
          </button>

          {item.slot === 'weapon' && (
            <>
              <h2 className="section-label">スキル（{(item.skills || []).length}/{skillSlotCount(item)}枠）</h2>
              <SkillChipList skills={item.skills} onOpenDictionary={onOpenDictionary} />

              {/* スキルの書を使う：同じスキルなら+値チャンス／空き枠があれば覚える／埋まっていれば入れ替え */}
              <h2 className="section-label">スキルの書を使う</h2>
              {bookList.length === 0 ? (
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
              {replacingBook && ALL_SKILLS_BY_ID[replacingBook] && (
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
          <div className="equip-hint">
            スキル・エンチャントは合成で他の装備から引き継げる（{PROGRESSION_CONFIG.material.shardName}だけの合成なら+値だけ上がる）
          </div>
        </div>
      </div>
    )
  }

  // 絞り込み・並べ替え：上がるステータスを選ぶ → そのステータスの昇順/降順で並ぶ（下の一覧と全画面一覧で共通）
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

  // 付け替えの全画面一覧：今の職業でこのスロットに装備できる物だけを並べる（動くのは一覧の中だけ）
  const renderPicker = (slotDef) => {
    const candidates = listEquippableItems({ jobId, slotKey: slotDef.key, items, equippedId: equipment.slots[slotDef.key] })
    const shown = filterAndSortItems(candidates, { statKey: pickerFilter, order: pickerOrder })
    const picked = shown.find((it) => it.id === pickerPickedId)
    const kind = TAB_DEFS.find((t) => t.key === slotDef.accepts).label
    const hasOthers = items.some((it) => it.slot === slotDef.accepts) // 持ってはいるが、この職業では使えない
    return (
      <div className="equip-detail equip-picker">
        <div className="equip-header">
          <button className="dict-back" onClick={closePicker}>← 戻る</button>
          <span className="dict-title">{slotDef.name}変更</span>
          <span className="equip-picker-count">{candidates.length}個</span>
        </div>
        {candidates.length > 0 && (
          <div className="equip-picker-filter">
            {renderFilter({ statKey: pickerFilter, setStatKey: setPickerFilter, order: pickerOrder, setOrder: setPickerOrder })}
          </div>
        )}
        <div className="equip-picker-list">
          {candidates.length === 0 ? (
            <div className="equip-picker-empty">
              <div>{slotDef.accepts === 'weapon' ? `${job.name}が装備できる武器を持っていない` : `${kind}をまだ持っていない`}</div>
              <div className="equip-hint">
                {slotDef.accepts === 'weapon' && `使えるのは${jobWeaponNames(job)}。`}
                敵がたまに落とす
                {hasOthers && '（ほかの職業用の武器は、最初の画面の「持っている装備」にある）'}
              </div>
            </div>
          ) : shown.length === 0 ? (
            <div className="equip-hint">
              {FILTER_STATS.find((st) => st.key === pickerFilter).label}が上がる{kind}は持っていない
            </div>
          ) : (
            renderGrid(shown, { statKey: pickerFilter, pickId: pickerPickedId, setPickId: setPickerPickedId })
          )}
        </div>
        {picked && renderItemPanel(picked, { statKey: pickerFilter, slotDef, onClose: () => setPickerPickedId(null) })}
      </div>
    )
  }

  return (
    <div className="equip-screen">
      <div className="equip-header">
        <span className="dict-title">🎒 装備・アイテム</span>
      </div>

      <div className="equip-body" ref={bodyRef}>
        {/* PCの広い画面では、この下の2つのまとまりを左右に並べる（スマホでは上から順に続く） */}
        <div className="equip-side">
        {/* 職業を選ぶ（転職しても防具・アクセはそのまま。今の武器がその職業で使えない時だけ、武器が外れる） */}
        {jobLevels && onSelectJob && (
          <>
            <h2 className="section-label equip-job-label">職業</h2>
            <JobPicker jobId={jobId} jobLevels={jobLevels} onSelectJob={onSelectJob} compact />
            <div className="equip-hint">
              {job.name}が使える武器：{jobWeaponNames(job)}。職業を変えても防具とアクセはそのまま
            </div>
            {!equipment.slots.weapon && equipment.hasEquippedBefore && (
              <div className="depart-note equip-job-note">⚠️ 武器が未装備。下の「武器」の枠を押して、{job.name}が使える武器を選ぼう</div>
            )}
          </>
        )}

        {/* 現在の4スロット（タップで装備中アイテムの詳細へ。空なら付ける物を選ぶ全画面一覧へ） */}
        <div className="equip-slots">
          {EQUIP_SLOTS.map((slotDef) => {
            const item = itemsById[equipment.slots[slotDef.key]]
            return (
              <button
                key={slotDef.key}
                className={`equip-slot ${item ? 'filled' : ''}`}
                onClick={() => (item ? openDetail(item.id, slotDef.key) : openPicker(slotDef.key))}
              >
                <span className="equip-slot-label">{slotDef.name}</span>
                <span className="equip-slot-item">
                  {item
                    ? `${item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon} ${displayName(item)}`
                    : 'なし'}
                </span>
              </button>
            )
          })}
        </div>

        {/* 装備込みのステータス合計（職業ベース＋装備＋エンチャント） */}
        <div className="stat-row equip-stat-row">
          <span className="equip-stat-owner job-exp-line">
            <span>{job.icon} {job.name} Lv{jobLevel}（装備込み）</span>
            {jobLevels && <span className="job-exp">次のLvまで {Math.max(0, expToNextLevel(jobLevel) - (jobLevels[jobId]?.exp || 0))}</span>}
          </span>
          HP{totalStats.hp}／MP{totalStats.mp}／ATK{totalStats.atk}／DEF{totalStats.def}／SPD{totalStats.spd}／会心{totalStats.crit}%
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
            <div className="equip-hint">「武器」の枠を押して詳細を開くと、スキルの書を使える</div>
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
                renderGrid(visibleItems, { statKey: filterStat, pickId: pickedId, setPickId: setPickedId })
              )}
            </div>
          </>
        )}
        </div>
      </div>

      {/* 下の一覧でタップしたマスの情報 */}
      {pickedItem && renderItemPanel(pickedItem, { statKey: filterStat, onClose: () => setPickedId(null) })}

      {/* アイテム詳細（全画面オーバーレイ） */}
      {detailItem && renderDetail(detailItem)}

      {/* 付け替えの全画面一覧（詳細の上に重ねる）と、そこから開いた詳細 */}
      {pickerSlot && renderPicker(pickerSlot)}
      {pickerSlot && pickerDetail && renderDetail(pickerDetail, pickerSlot)}

      {/* 合成画面（全画面オーバーレイ。詳細より上に重ねる） */}
      {fusionBase && (
        <FusionScreen
          key={fusionBase.id}
          base={fusionBase}
          candidates={fusionCandidates}
          shards={shards}
          jobLevel={jobLevel}
          onConfirm={doFusion}
          onCancel={() => setFusionBaseId(null)}
        />
      )}

      {toast && (
        <div className={`toast ${toast.isError ? 'toast-error' : ''}`}>{toast.msg}</div>
      )}
    </div>
  )
}
