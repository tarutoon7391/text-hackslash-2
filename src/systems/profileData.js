// セーブの中身から、ほかの人に見せるプロフィール（今の職業・職業レベル・装備・自己紹介）を取り出す
// - ランキングでアイコンを押すと見える。サーバーは、セーブを受け取った時にこれだけを取り出して控える（セーブ全体は外に出さない）
// - セーブはブラウザから送られてくるので、ゲームにある物・決まった形の値だけを通す。
//   自由に書ける文は自己紹介だけ（装備の名前も、ゲームが付ける名前でなければ付け直す）
// - ステータスは控えない。見る時に、戦闘と同じ計算（playerStats.js）で装備とレベルから出す
// React なしの純関数だけ
import { ELEMENTS } from '../data/elements.js'
import { equipIconLook } from '../data/equipIcons.js'
import { ACCESSORY_TEMPLATE, ARMOR_TEMPLATE, ENCHANTS_BY_ID } from '../data/itemTemplates.js'
import { JOBS, JOB_IDS } from '../data/jobs.js'
import { COMMENT_MAX, DEFAULT_COMMENT } from '../data/profileConfig.js'
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { RARITIES } from '../data/rarities.js'
import { ALL_SKILLS_BY_ID } from '../data/skills_elemental.js'
import { createStarterEquipment } from '../data/starterEquipment.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'

const known = (table, key) => (typeof key === 'string' && Object.hasOwn(table, key) ? key : null)
const int = (v, min, max) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : min)
const MAX_CHIPS = 8 // 装備1つに出すスキル・エンチャントの数の上限（ふつうの枠数より多め）
const STAT_CAP = 999_999 // 装備の数字の上限（けたのおかしい値で画面がくずれないように）

// ===== 自己紹介コメント =====

// 文字として出すだけなので、タグなどはそのままの文字で通す（画面は React が必ず文字として描く）
// 改行や見えない文字は取り、重ねすぎた記号は減らし、上限の長さで切る
export function cleanComment(raw) {
  if (typeof raw !== 'string') return ''
  const text = raw.slice(0, 2000).normalize('NFC')
    .replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')
    .replace(/[\u00AD\u115F\u1160\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u206F\u3164\uFEFF\uFFA0]|\p{Cs}/gu, '')
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .replace(/\s+/gu, ' ')
    .trim()
  return Array.from(text).slice(0, COMMENT_MAX).join('').trim()
}
export const commentLength = (text) => Array.from(text).length
export const commentOrDefault = (comment) => cleanComment(comment) || DEFAULT_COMMENT

// ===== 装備 =====

// スロット → 受け入れる部位（equipmentState.js の EQUIP_SLOTS と同じ。サーバーでも使うので React の無いここにも置く）
export const PROFILE_SLOTS = { weapon: 'weapon', armor: 'armor', accessory1: 'accessory', accessory2: 'accessory' }

// ゲームが付ける名前の一覧（初期装備＋「〇〇の△△」）
const baseNames = (slot, weaponType) => (slot === 'weapon' ? [WEAPON_TYPES[weaponType].name] : slot === 'armor' ? [ARMOR_TEMPLATE.name] : ACCESSORY_TEMPLATE.names)
const STARTERS = createStarterEquipment()
function itemName(raw, slot, weaponType) {
  const bases = baseNames(slot, weaponType)
  const names = [
    ...STARTERS.filter((it) => it.slot === slot && it.weaponType === weaponType).map((it) => it.name),
    ...Object.values(ELEMENTS).flatMap((el) => bases.map((base) => `${el.name}の${base}`)),
  ]
  return names.includes(raw) ? raw : bases[0]
}
function itemIcon(slot, name) {
  if (slot === 'accessory') return ACCESSORY_TEMPLATE.icon
  return STARTERS.find((it) => it.slot === slot && it.name === name)?.icon || ARMOR_TEMPLATE.icon
}

// 装備1つを、見せる項目だけにして整える（部位が合わない・無い時は null）
function cleanItem(raw, slot) {
  if (!raw || typeof raw !== 'object' || raw.slot !== slot) return null
  const weaponType = slot === 'weapon' ? known(WEAPON_TYPES, raw.weaponType) : null
  if (slot === 'weapon' && !weaponType) return null
  const rarity = known(RARITIES, raw.rarity) || 'common'
  const name = itemName(raw.name, slot, weaponType)
  const item = {
    slot, name, weaponType, rarity, element: known(ELEMENTS, raw.element),
    plus: int(raw.plus, 0, PROGRESSION_CONFIG.plus.max),
    look: equipIconLook(raw), // アイコンの絵が3つのうちどれか（id は控えないので、これで元の装備と同じ絵を出す）
    skills: [],
    enchants: (Array.isArray(raw.enchants) ? raw.enchants : [])
      .filter((en) => known(ENCHANTS_BY_ID, en?.enchantId))
      .slice(0, MAX_CHIPS)
      .map((en) => {
        const def = ENCHANTS_BY_ID[en.enchantId]
        return { enchantId: def.id, name: def.name, kind: def.kind, value: int(en.value, 0, 9999) }
      }),
  }
  if (slot === 'weapon') {
    item.skills = (Array.isArray(raw.skills) ? raw.skills : [])
      .filter((ref) => known(ALL_SKILLS_BY_ID, ref?.skillId))
      .slice(0, MAX_CHIPS)
      .map((ref) => ({ skillId: ref.skillId, plus: int(ref.plus, 0, 999) }))
  } else {
    item.icon = itemIcon(slot, name)
  }
  for (const key of ['atk', 'def', 'hp', 'mp']) if (Number.isFinite(raw[key])) item[key] = int(raw[key], 0, STAT_CAP)
  return item
}

// ===== プロフィール =====

// 形を整える（サーバーが控える時と、画面が受け取った時の両方で通す）
// levels：{職業ID: レベル}／equipment：{スロット: 装備}／comment：書いていなければ ''
export function cleanProfile(raw) {
  const p = raw && typeof raw === 'object' ? raw : {}
  return {
    jobId: known(JOBS, p.jobId) || JOB_IDS[0],
    levels: Object.fromEntries(JOB_IDS.map((id) => [id, int(p.levels?.[id], 1, PROGRESSION_CONFIG.level.max)])),
    equipment: Object.fromEntries(Object.entries(PROFILE_SLOTS).map(([key, slot]) => [key, cleanItem(p.equipment?.[key], slot)])),
    comment: cleanComment(p.comment),
  }
}

// セーブ（{ キー名: 値 }）→ プロフィール。今の職業と、その職業で今付けている装備を出す
export function profileFromSave(data) {
  const d = data && typeof data === 'object' ? data : {}
  const items = Array.isArray(d.items) ? d.items : []
  const equipped = (id) => (typeof id === 'string' ? items.find((it) => it && it.id === id) : null)
  return cleanProfile({
    jobId: d.jobId,
    levels: Object.fromEntries(JOB_IDS.map((id) => [id, d.jobLevels?.[id]?.level])),
    equipment: Object.fromEntries(Object.keys(PROFILE_SLOTS).map((key) => [key, equipped(d.equipSlots?.[key])])),
    comment: d.profileComment,
  })
}
