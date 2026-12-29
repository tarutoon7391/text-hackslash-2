// アカウントのアイコン（アカウント画面・ランキング・プロフィールに出る丸いアイコン）
// - 最初は名前の最初の1文字（ゲストは「ゲ」）
// - 仲間にしたことのあるモンスターをアイコンに選べる。色違い（上位種・レア個体）は、その色を仲間にしたことがあれば選べる
// - 選んだアイコンと「選べるようになった色違い」は端末内セーブに入る（ログイン中はアカウントにも保存される）
// - 普通の色は図鑑の「仲間にした」から分かるので、ここで覚えるのは色違いと、種族がいない汎用の敵だけ
// 純関数はテストから使うためフックと分けてある
import { ELEMENT_COLORS } from '../data/colorPalette.js'
import { SPECIES_BY_ID } from '../data/enemySpecies.js'
import { usePersistentState } from './saveStorage.js'
import { variantOf } from './enemyGenerator.js'
import { BESTIARY_SPECIES, getBestiaryEntry } from './bestiaryState.js'

export const GUEST_LETTER = 'ゲ' // ゲストの「ゲ」
const VARIANT_ORDER = [null, 'elder', 'rare']

// 文字アイコンに出す1文字（名前の最初の1文字。英字は大文字にする。名前が無ければゲスト）
export function iconLetter(name) {
  const first = Array.from(typeof name === 'string' ? name.trim() : '')[0]
  return first ? first.toUpperCase() : GUEST_LETTER
}

const elementOf = (v) => (typeof v === 'string' && v !== 'none' && ELEMENT_COLORS[v] ? v : null)

// アイコン1つぶんのデータを整える（形がおかしければ null）
// sprite：絵のキー（種族の id と同じ。汎用の敵は null）／element：色のもとになる属性／variant：色違い
export function normalizeIcon(raw) {
  if (!raw || typeof raw !== 'object') return null
  const sprite = typeof raw.sprite === 'string' && raw.sprite ? raw.sprite : null
  const species = sprite ? SPECIES_BY_ID[sprite] : null
  return {
    sprite,
    element: elementOf(raw.element),
    variant: variantOf(raw),
    isBoss: Boolean(raw.isBoss),
    name: typeof raw.name === 'string' && raw.name ? raw.name.slice(0, 24) : species?.name || 'モンスター',
  }
}

// 同じアイコンかどうかを見分ける合言葉（絵・属性・色違い）
export function iconKey(icon) {
  if (!icon) return 'letter'
  return `${icon.sprite || (icon.isBoss ? '#boss' : '#beast')}|${icon.element || ''}|${icon.variant || ''}`
}

// 仲間のデータ（または仲間になりたそうな敵）から、アイコンのデータを作る
export function iconFromMonster(monster) {
  if (!monster || typeof monster !== 'object') return null
  return normalizeIcon({ sprite: monster.sprite, element: monster.element, variant: monster.variant, isBoss: monster.isBoss, name: monster.name })
}

// 普通の色の種族は図鑑から分かるので、覚えておく必要があるのは色違いと汎用の敵だけ
const needsRecord = (icon) => Boolean(icon) && (icon.variant != null || !SPECIES_BY_ID[icon.sprite])

// 選べるアイコンを1つ足す（もうあれば同じ配列を返す）
export function addIconUnlock(unlocks, icon) {
  const item = normalizeIcon(icon)
  if (!needsRecord(item)) return unlocks
  const key = iconKey(item)
  return unlocks.some((u) => iconKey(u) === key) ? unlocks : [...unlocks, item]
}

// 今いる仲間ぶんを足す（この機能が無かった頃に仲間にした色違いの穴埋め）。何も変わらなければ同じ配列を返す
export function syncIconUnlocksFromMonsters(unlocks, monsters) {
  let next = unlocks
  for (const m of Array.isArray(monsters) ? monsters : []) next = addIconUnlock(next, iconFromMonster(m))
  return next
}

// 旧セーブ互換：選んだアイコン（無い・壊れている時は null＝文字アイコン）
export function migrateProfileIcon(saved) {
  return normalizeIcon(saved)
}

// 旧セーブ互換：選べるようになったアイコンの一覧（壊れた値は捨て、重複はまとめる）
export function migrateIconUnlocks(saved) {
  if (!Array.isArray(saved)) return []
  let out = []
  for (const raw of saved) out = addIconUnlock(out, raw)
  return out
}

// 選べるアイコンの一覧を作る（文字アイコンは含めない。画面側で先頭に足す）
// 並び：図鑑の番号順。同じ種族は 普通の色 → 上位種 → レア個体。最後に汎用の敵
//   entries：図鑑の記録／unlocks：覚えてある色違いなど／monsters：今いる仲間（まだ覚えていなくても選べるように）
export function buildIconOptions({ entries = {}, unlocks = [], monsters = [] } = {}) {
  const extra = syncIconUnlocksFromMonsters(migrateIconUnlocks(unlocks), monsters)
  const bySprite = new Map()
  for (const u of extra) {
    if (!bySprite.has(u.sprite)) bySprite.set(u.sprite, [])
    bySprite.get(u.sprite).push(u)
  }
  const out = []
  for (const sp of BESTIARY_SPECIES) {
    const variants = bySprite.get(sp.id) || []
    const inBox = monsters.some((m) => m && m.sprite === sp.id)
    if (getBestiaryEntry(entries, sp.id).recruited <= 0 && variants.length === 0 && !inBox) continue
    for (const variant of VARIANT_ORDER) {
      if (variant != null && !variants.some((u) => u.variant === variant)) continue
      out.push({ sprite: sp.id, element: sp.element, variant, isBoss: sp.tier === 'boss', name: sp.name })
    }
  }
  // 種族がいない敵（91階以降の汎用の敵・古いセーブの仲間）
  for (const u of extra) if (!SPECIES_BY_ID[u.sprite]) out.push(u)
  return out
}

// ===== state =====

export function useProfileIcon() {
  const [icon, setIcon] = usePersistentState('profileIcon', null, migrateProfileIcon)
  const [unlocks, setUnlocks] = usePersistentState('iconUnlocks', [], migrateIconUnlocks)
  return {
    icon,
    unlocks,
    // アイコンを選ぶ（null＝文字アイコンに戻す）
    selectIcon: (next) => setIcon(next ? normalizeIcon(next) : null),
    // 仲間にした時に呼ぶ（色違いなら、その色のアイコンが選べるようになる）
    unlockFromMonster: (monster) => setUnlocks((prev) => addIconUnlock(prev, iconFromMonster(monster))),
    syncFromMonsters: (monsters) => setUnlocks((prev) => syncIconUnlocksFromMonsters(prev, monsters)),
  }
}
