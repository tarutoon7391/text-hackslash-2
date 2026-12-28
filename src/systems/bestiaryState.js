// 図鑑の記録：出会った・倒した・仲間にしたを種族IDごとに数える
// - 載る種族と総数は種族データ（enemySpecies.js の ENEMY_SPECIES_BY_BLOCK）から自動で作る。種族を足せば図鑑も増える
// - 記録は { 種族ID: { seen, defeated, recruited } }（どれも回数）。端末内（localStorage）に自動保存する
// - 種族がいない敵（91階以降の汎用の敵）は図鑑に載らないので、記録もしない
// - 図鑑が無かった頃のセーブ：記録は空から始まる。今いる仲間だけは「仲間にした」として登録する（syncBestiaryFromMonsters）
// 純関数（記録の更新・集計）はテストから使うためフックと分けてある
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { ENEMY_SPECIES_BY_BLOCK, SPECIES_BY_ID } from '../data/enemySpecies.js'
import { usePersistentState } from './saveStorage.js'

// ===== 図鑑に載る種族（種族データから自動で作る） =====

// 5階ブロックごとの一覧。並びは出る階の順（雑魚→エリート→ボス）
// 各種族に no（図鑑の通し番号）・element（属性）・floorNumbers（出る階）を付けておく
export const BESTIARY_BLOCKS = (() => {
  const size = DUNGEON_CONFIG.blockSize
  let no = 0
  return ENEMY_SPECIES_BY_BLOCK.map((block, index) => {
    const floorFrom = index * size + 1
    const grunts = block.species.filter((sp) => sp.tier !== 'boss')
    const bosses = block.species.filter((sp) => sp.tier === 'boss')
    const ordered = [...grunts, ...(block.elite ? [block.elite] : []), ...bosses]
    return {
      index,
      zone: block.zone,
      cycle: block.cycle,
      floorFrom,
      floorTo: floorFrom + size - 1,
      species: ordered.map((sp) => ({
        ...sp,
        no: ++no,
        element: block.zone,
        floorFrom,
        floorTo: floorFrom + size - 1,
        floorNumbers: sp.floors.map((f) => floorFrom + f - 1),
      })),
    }
  })
})()

// 図鑑に載る全種族（通し番号の順）。総数はこの長さ
export const BESTIARY_SPECIES = BESTIARY_BLOCKS.flatMap((b) => b.species)
export const BESTIARY_TOTAL = BESTIARY_SPECIES.length
const LISTED_IDS = new Set(BESTIARY_SPECIES.map((sp) => sp.id))

// その種族が仲間になることがあるか（仲間になる確率が0の格＝今はボスは、仲間の数に数えない）
export function canRecruitSpecies(species) {
  return (PROGRESSION_CONFIG.join[`${species?.tier}Chance`] ?? 0) > 0
}

// ===== 記録（純関数） =====

const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)

// 1種族ぶんの記録を整える。足りない項目は0で補い、つじつまを合わせる（仲間にした≦倒した≦出会った）
function normalizeEntry(raw) {
  const recruited = count(raw?.recruited)
  const defeated = Math.max(count(raw?.defeated), recruited)
  const seen = Math.max(count(raw?.seen), defeated)
  return { seen, defeated, recruited }
}

// 敵データ（generateEnemy の戻り値や仲間のデータ）から種族IDを割り出す。種族がいなければ null
// 種族IDが無い古い形のデータは、絵のキー名から補う（種族の id は絵のキーも兼ねている）
export function speciesIdOf(def) {
  if (typeof def?.speciesId === 'string' && SPECIES_BY_ID[def.speciesId]) return def.speciesId
  if (typeof def?.sprite === 'string' && SPECIES_BY_ID[def.sprite]) return def.sprite
  return null
}

// その種族の記録（無ければ全部0）
export function getBestiaryEntry(entries, speciesId) {
  return normalizeEntry(entries?.[speciesId])
}

// 図鑑での状態：'unseen'（まだ出会っていない）｜'seen'（出会った）｜'defeated'（倒した）｜'recruited'（仲間にした）
export function bestiaryStatus(entry) {
  if (!entry || entry.seen <= 0) return 'unseen'
  if (entry.recruited > 0) return 'recruited'
  if (entry.defeated > 0) return 'defeated'
  return 'seen'
}

function bump(entries, speciesId, key) {
  if (typeof speciesId !== 'string' || !SPECIES_BY_ID[speciesId]) return entries
  const cur = getBestiaryEntry(entries, speciesId)
  return { ...entries, [speciesId]: normalizeEntry({ ...cur, [key]: cur[key] + 1 }) }
}

// 出会った（戦闘が始まった時に1回）
export const recordSeen = (entries, speciesId) => bump(entries, speciesId, 'seen')
// 倒した（戦闘に勝った時に1回）
export const recordDefeated = (entries, speciesId) => bump(entries, speciesId, 'defeated')
// 仲間にした（勝ったあとに「仲間にする」を選んだ時に1回）
export const recordRecruited = (entries, speciesId) => bump(entries, speciesId, 'recruited')

// 今いる仲間を図鑑に反映する（図鑑が無かった頃に仲間にした分の穴埋め）
// 「仲間にした」が0の種族だけ1にする。何も変わらなければ同じオブジェクトを返す
export function syncBestiaryFromMonsters(entries, monsters) {
  let next = entries
  for (const m of Array.isArray(monsters) ? monsters : []) {
    const id = speciesIdOf(m)
    if (!id || getBestiaryEntry(next, id).recruited > 0) continue
    next = { ...next, [id]: normalizeEntry({ ...getBestiaryEntry(next, id), recruited: 1 }) }
  }
  return next
}

// 旧セーブ互換：壊れた値は捨て、足りない項目は0で補う
// 今の種族データに無いIDの記録も消さずに残す（集計には入らない）
export function migrateBestiary(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  const out = {}
  for (const [id, raw] of Object.entries(saved)) {
    if (!raw || typeof raw !== 'object') continue
    const entry = normalizeEntry(raw)
    if (entry.seen > 0) out[id] = entry
  }
  return out
}

// 集計：出会った・倒した・仲間にした種族の数（図鑑に載っている種族だけ数える）
// species を渡すと、その範囲（属性ごと・ブロックごとなど）だけ数える
export function summarizeBestiary(entries, species = BESTIARY_SPECIES) {
  const sum = { total: 0, seen: 0, defeated: 0, recruited: 0, recruitable: 0 }
  for (const sp of species) {
    if (!LISTED_IDS.has(sp.id)) continue
    const e = getBestiaryEntry(entries, sp.id)
    sum.total++
    if (canRecruitSpecies(sp)) sum.recruitable++
    if (e.seen > 0) sum.seen++
    if (e.defeated > 0) sum.defeated++
    if (e.recruited > 0) sum.recruited++
  }
  return sum
}

// ===== state =====

export function useBestiaryState() {
  const [entries, setEntries] = usePersistentState('bestiary', {}, migrateBestiary)
  return {
    entries,
    markSeen: (speciesId) => setEntries((prev) => recordSeen(prev, speciesId)),
    markDefeated: (speciesId) => setEntries((prev) => recordDefeated(prev, speciesId)),
    markRecruited: (speciesId) => setEntries((prev) => recordRecruited(prev, speciesId)),
    syncFromMonsters: (monsters) => setEntries((prev) => syncBestiaryFromMonsters(prev, monsters)),
  }
}
