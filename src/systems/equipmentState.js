// 装備スロット状態管理（GDD 12番）
// プレイヤーの4スロット（武器1／防具1／アクセサリー2）をReact stateで管理する
// スロットにはアイテムIDのみ持ち、実体はinventoryStateの配列から引く
// （移植でアイテムが書き換わっても参照切れしないようにするため）
// 装備は職業ごとに覚えている：職業を変えると、前の職業の装備をしまって、その職業で最後に着ていた装備に戻る
// セット：職業ごとに5つまで、装備の組み合わせを登録しておいて、いつでも着替えられる
// セーブの形：
//   equipSlots  今の職業が着ている装備（今までと同じキー・同じ形。プロフィールやランキングはここを見る）
//   equipByJob  ほかの職業が最後に着ていた装備 {職業ID: スロット}（今の職業の分は equipSlots にあるので持たない）
//   equipSets   セット {職業ID: [5つ。登録済みは {slots}、空きは null]}
// 古いセーブには equipByJob・equipSets が無い＝どの職業もまだ覚えていない扱いになり、今までと同じ動きから始まる
import { usePersistentState } from './saveStorage.js'
import { JOBS } from '../data/jobs.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { STARTER_ARMOR_ID, starterWeaponIdFor } from '../data/starterEquipment.js'
import { computeStats } from './playerStats.js'

// 4スロットの定義（key=スロット識別子、accepts=受け入れる部位）
export const EQUIP_SLOTS = [
  { key: 'weapon', name: '武器', accepts: 'weapon' },
  { key: 'armor', name: '防具', accepts: 'armor' },
  { key: 'accessory1', name: 'アクセ1', accepts: 'accessory' },
  { key: 'accessory2', name: 'アクセ2', accepts: 'accessory' },
]

export const EQUIP_SLOTS_BY_KEY = Object.fromEntries(EQUIP_SLOTS.map((s) => [s.key, s]))

// 装備可否チェック（GDD 8番：職業ごとの装備可能武器種）
// 装備できないときはエラーメッセージ文字列、装備できるときはnullを返す
export function checkEquip({ jobId, slotKey, item }) {
  const slotDef = EQUIP_SLOTS_BY_KEY[slotKey]
  if (!slotDef || item.slot !== slotDef.accepts) return 'この部位には装備できない'
  if (slotKey === 'weapon') {
    const job = JOBS[jobId]
    if (!job.equipableWeaponTypes.includes(item.weaponType)) {
      return `${job.name}は${WEAPON_TYPES[item.weaponType].name}を装備できない`
    }
  }
  return null
}

// そのスロットに、今の職業で装備できる物だけを返す（付け替えの全画面一覧用。剣士なら杖は出てこない）
// 並びは渡された順（入手順）のまま。今そのスロットに付けている物があれば先頭に出す
export function listEquippableItems({ jobId, slotKey, items, equippedId = null }) {
  const list = items.filter((item) => checkEquip({ jobId, slotKey, item }) === null)
  return [...list.filter((it) => it.id === equippedId), ...list.filter((it) => it.id !== equippedId)]
}

// 装備込みのステータス合計を計算する（GDD 7番の6種：HP/MP/ATK/DEF/SPD/会心率）
// 計算の本体はplayerStats.jsのcomputeStats（戦闘と同じ式）。こちらは基礎値を直接渡す版で、
// 武器種補正なし・+値の上限なしの素の合算を返す（スモークテスト・検証用）
// 画面表示と戦闘にはbuildPlayerStats（職業レベル・武器種補正込み）を使うこと
export function calcTotalStats({ baseStats, slots, itemsById }) {
  const equippedItems = EQUIP_SLOTS.map(({ key }) => itemsById[slots[key]]).filter(Boolean)
  const { hp, mp, atk, def, spd, crit } = computeStats({ baseStats, equippedItems })
  return { hp, mp, atk, def, spd, crit }
}

// 職業選択時のスロット遷移（フェーズ3パート3。純関数＝スモークテスト対象）
// - 初回（hasEquippedBefore=false＝まだ一度も装備したことがない）：
//   その職業のdefaultWeaponTypeに一致する初期武器＋初期防具を自動装備し、フラグを立てる
// - 2回目以降（転職）：防具・アクセサリー2枠には一切触れない。
//   武器のみ互換性チェックし、新しい職業で装備不可なら空にする
//   （スターター武器等への自動差し替えはしない。選び直しはEquipmentScreenから）
// 戻り値は { slots, hasEquippedBefore } の新しい状態
export function applyJobChangeToSlots({ slots, jobId, items, hasEquippedBefore }) {
  const job = JOBS[jobId]

  if (!hasEquippedBefore) {
    // 本当の初回：職業デフォルトの初期武器＋初期防具を自動装備
    // （初期装備は通常ドロップと同じデータ構造でインベントリに入っている前提。
    //   万一見つからない場合はそのスロットに触らない）
    const weapon = items.find((it) => it.id === starterWeaponIdFor(job.defaultWeaponType))
    const armor = items.find((it) => it.id === STARTER_ARMOR_ID)
    return {
      slots: {
        ...slots,
        weapon: weapon ? weapon.id : slots.weapon,
        armor: armor ? armor.id : slots.armor,
      },
      hasEquippedBefore: true,
    }
  }

  // 転職：武器の互換性チェックのみ
  if (!slots.weapon) return { slots, hasEquippedBefore }
  const current = items.find((it) => it.id === slots.weapon)
  const compatible = Boolean(current) && job.equipableWeaponTypes.includes(current.weaponType)
  return {
    slots: compatible ? slots : { ...slots, weapon: null },
    hasEquippedBefore,
  }
}

const EMPTY_SLOTS = { weapon: null, armor: null, accessory1: null, accessory2: null }

// ===== 職業ごとの記憶とセット（純関数＝スモークテスト対象） =====

export const EQUIP_SET_MAX = 5 // 職業ごとに組めるセットの数

// スロットの形に揃える（知らないキーは捨て、IDでない値は空にする）
function cleanSlots(saved) {
  const out = { ...EMPTY_SLOTS }
  for (const { key } of EQUIP_SLOTS) {
    if (typeof saved?.[key] === 'string') out[key] = saved[key]
  }
  return out
}

// 旧セーブ互換：無ければ空（＝どの職業もまだ覚えていない）。今ある職業の分だけを、スロットの形に揃えて通す
export function migrateEquipByJob(saved) {
  const out = {}
  for (const id of Object.keys(JOBS)) {
    if (saved?.[id] && typeof saved[id] === 'object') out[id] = cleanSlots(saved[id])
  }
  return out
}

// 旧セーブ互換：無ければ空。職業ごとに必ず5つの並びにする（登録済みは {slots}、空きは null）
export function migrateEquipSets(saved) {
  const out = {}
  for (const id of Object.keys(JOBS)) {
    const list = Array.isArray(saved?.[id]) ? saved[id] : []
    const sets = Array.from({ length: EQUIP_SET_MAX }, (_, i) =>
      (list[i] && typeof list[i] === 'object' && list[i].slots && typeof list[i].slots === 'object' ? { slots: cleanSlots(list[i].slots) } : null))
    if (sets.some(Boolean)) out[id] = sets
  }
  return out
}

// その職業のセット5つ（1つも登録していなければ全部 null）
export function setsOf(sets, jobId) {
  return sets?.[jobId] || Array.from({ length: EQUIP_SET_MAX }, () => null)
}

// 覚えている装備（職業の記憶・セット）を、今持っている物に合わせて実際のスロットにする
//   wanted：覚えているスロット（覚えていなければ null）／fallback：今着ているスロット
// - 覚えている物を今も持っていて、その職業で装備できる → それを付ける
// - 空のまま覚えている枠 → 空のまま
// - 覚えていた物がもう無い（合成の親にした等）・その職業をまだ覚えていない
//     → 今着ている物を同じ枠に引き継ぐ（その職業で使えない武器は引き継がず、空にする）
// - 同じ物が2つの枠に入らないようにする（アクセ1と2）
// 戻り値：{ slots, missing（覚えていた物が無くなっていた枠のkey） }
export function resolveSlots({ wanted = null, fallback, jobId, items }) {
  const byId = new Map(items.map((it) => [it.id, it]))
  const usable = (slotKey, id) => byId.has(id) && checkEquip({ jobId, slotKey, item: byId.get(id) }) === null
  const slots = { ...EMPTY_SLOTS }
  const used = new Set()
  const inherit = [] // 今着ている物を引き継ぐ枠
  const missing = []
  for (const { key } of EQUIP_SLOTS) {
    const id = wanted ? wanted[key] : undefined
    if (id === null) continue // 空のまま覚えている
    if (id !== undefined && usable(key, id) && !used.has(id)) {
      slots[key] = id
      used.add(id)
      continue
    }
    if (id !== undefined) missing.push(key)
    inherit.push(key)
  }
  // 覚えている物を先に全部入れてから引き継ぐ（覚えている物と同じ物を、別の枠に二重に入れないため）
  for (const key of inherit) {
    const id = fallback?.[key]
    if (id && usable(key, id) && !used.has(id)) {
      slots[key] = id
      used.add(id)
    }
  }
  return { slots, missing }
}

// 職業を変えた時のスロットの移り変わり（2回目以降。初回の自動装備は applyJobChangeToSlots）
// 前の職業の装備をしまって、次の職業が最後に着ていた装備に戻す
// 次の職業をまだ覚えていない時（初めてなる職業・古いセーブ）は今までと同じ：
//   防具・アクセはそのまま引き継ぎ、武器はその職業で使える時だけ引き継ぐ（使えなければ空）
export function switchJobSlots({ slots, byJob = {}, prevJobId, jobId, items }) {
  if (prevJobId === jobId) return { slots, byJob }
  const next = resolveSlots({ wanted: byJob[jobId] || null, fallback: slots, jobId, items }).slots
  const nextByJob = { ...byJob }
  if (JOBS[prevJobId]) nextByJob[prevJobId] = cleanSlots(slots)
  delete nextByJob[jobId] // 今の職業の分は equipSlots が持つ
  return { slots: next, byJob: nextByJob }
}

// 今の装備をセットに登録した新しい sets を返す（同じ番号に登録済みなら上書き）
export function saveEquipSet({ sets, jobId, index, slots }) {
  if (!JOBS[jobId] || !Number.isInteger(index) || index < 0 || index >= EQUIP_SET_MAX) return sets
  const list = [...setsOf(sets, jobId)]
  list[index] = { slots: cleanSlots(slots) }
  return { ...sets, [jobId]: list }
}

// セットを消した新しい sets を返す
export function deleteEquipSet({ sets, jobId, index }) {
  if (!sets?.[jobId]?.[index]) return sets
  const list = [...sets[jobId]]
  list[index] = null
  const next = { ...sets }
  if (list.some(Boolean)) next[jobId] = list
  else delete next[jobId]
  return next
}

// セットが今の装備と同じか（今持っていない物を指している枠は、同じとは数えない）
export function isSetWorn({ set, slots, items }) {
  if (!set) return false
  const ids = new Set(items.map((it) => it.id))
  return EQUIP_SLOTS.every(({ key }) => {
    const id = set.slots[key]
    return id === null ? !slots[key] : ids.has(id) && slots[key] === id
  })
}

// その装備を使っている所（今の職業が着ている分は除く）：ほかの職業が着ている／どれかのセットに入っている
// 合成の親にして消す前に見せる用。戻り値：[{ type: 'job', jobId } | { type: 'set', jobId, index }]
export function findItemUsage({ itemId, byJob = {}, sets = {}, currentJobId = null }) {
  const out = []
  if (!itemId) return out
  const has = (slots) => EQUIP_SLOTS.some(({ key }) => slots?.[key] === itemId)
  for (const jobId of Object.keys(JOBS)) {
    if (jobId !== currentJobId && has(byJob[jobId])) out.push({ type: 'job', jobId })
  }
  for (const jobId of Object.keys(JOBS)) {
    (sets[jobId] || []).forEach((set, index) => {
      if (set && has(set.slots)) out.push({ type: 'set', jobId, index })
    })
  }
  return out
}

export function useEquipmentState() {
  // 旧セーブ互換：スロットが増減していても4スロットの形に揃える
  const [slots, setSlots] = usePersistentState('equipSlots', EMPTY_SLOTS, (saved) => ({ ...EMPTY_SLOTS, ...(saved || {}) }))
  // 初回装備フラグ：一度でも装備（手動装備 or 初回自動装備）したらtrue
  // falseのうちに職業を選ぶと初期装備の自動装備が走る（applyJobChangeToSlots）
  const [hasEquippedBefore, setHasEquippedBefore] = usePersistentState('hasEquippedBefore', false, Boolean)
  // ほかの職業が最後に着ていた装備／職業ごとのセット（どちらも古いセーブには無い＝空から始まる）
  const [byJob, setByJob] = usePersistentState('equipByJob', {}, migrateEquipByJob)
  const [sets, setSets] = usePersistentState('equipSets', {}, migrateEquipSets)

  // 装備する。武器種制限に違反する場合はエラーメッセージを返して何もしない
  // 同じアイテムが別スロットに装備済みなら外してから付け替える（アクセ1⇔2の移動用）
  const equip = ({ jobId, slotKey, item }) => {
    const error = checkEquip({ jobId, slotKey, item })
    if (error) return error
    // 手動で装備した時点で「初回」は終わり（以降の職業選択で自動装備に上書きされない）
    setHasEquippedBefore(true)
    setSlots((prev) => {
      const next = { ...prev }
      for (const key of Object.keys(next)) {
        if (next[key] === item.id) next[key] = null
      }
      next[slotKey] = item.id
      return next
    })
    return null
  }

  // スロットを空にする
  const unequip = (slotKey) => {
    setSlots((prev) => ({ ...prev, [slotKey]: null }))
  }

  // 指定アイテムを全スロットから外す（アイテムが消えるとき用）
  const clearItem = (itemId) => {
    setSlots((prev) => {
      const next = { ...prev }
      for (const key of Object.keys(next)) {
        if (next[key] === itemId) next[key] = null
      }
      return next
    })
  }

  // アイテムが装備されているスロットkeyを返す（未装備ならnull）
  const equippedSlotOf = (itemId) => {
    if (!itemId) return null
    for (const { key } of EQUIP_SLOTS) {
      if (slots[key] === itemId) return key
    }
    return null
  }

  // 職業選択時の処理（初回＝初期装備の自動装備／転職＝前の職業の装備をしまって、その職業の装備に戻す）
  // 実ロジックは純関数（applyJobChangeToSlots・switchJobSlots）に委譲する
  // prevJobId：変える前の職業
  const applyJobChange = ({ prevJobId, jobId, items }) => {
    if (!hasEquippedBefore) {
      const next = applyJobChangeToSlots({ slots, jobId, items, hasEquippedBefore })
      setSlots(next.slots)
      setHasEquippedBefore(next.hasEquippedBefore)
      return
    }
    const next = switchJobSlots({ slots, byJob, prevJobId, jobId, items })
    setSlots(next.slots)
    setByJob(next.byJob)
  }

  // ===== セット =====

  // 今の装備を、その職業のセット（index＝0〜4）に登録する
  const saveSet = ({ jobId, index }) => setSets((prev) => saveEquipSet({ sets: prev, jobId, index, slots }))

  const deleteSet = ({ jobId, index }) => setSets((prev) => deleteEquipSet({ sets: prev, jobId, index }))

  // セットに着替える。戻り値：{ missing }（登録した物が無くなっていて、今の装備のままにした枠）。セットが無ければ null
  const applySet = ({ jobId, index, items }) => {
    const set = sets[jobId]?.[index]
    if (!set) return null
    const next = resolveSlots({ wanted: set.slots, fallback: slots, jobId, items })
    setHasEquippedBefore(true)
    setSlots(next.slots)
    return { missing: next.missing }
  }

  // その装備を使っている所（ほかの職業の装備・セット）
  const usageOf = (itemId, currentJobId) => findItemUsage({ itemId, byJob, sets, currentJobId })

  return {
    slots, hasEquippedBefore, byJob, sets,
    equip, unequip, clearItem, equippedSlotOf, applyJobChange, saveSet, deleteSet, applySet, usageOf,
  }
}
