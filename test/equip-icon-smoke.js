// 装備アイコンのスモークテスト：node test/equip-icon-smoke.js で実行
// 1. 絵のデータ（種類9つ × 属性6つ × 15個、16×16、使える文字だけ、同じ絵の重複なし）
// 2. 落ちる装備が全部、絵を持つこと（種類・属性・レア度の全部の組み合わせ）
// 3. 同じ装備はいつも同じ絵、3つの絵が全部出ること
// 4. 古いセーブの装備（絵文字の icon を持つだけ）と、無属性の初期装備の扱い
// 5. プロフィールに控えた装備（id なし）が、元の装備と同じ絵を出すこと
// 6. 画面に出す名前（絵ごとの名前）。セーブに入っている名前は書き換えない
import {
  EQUIP_ICONS, EQUIP_ICON_KINDS, EQUIP_ICON_KEYS, EQUIP_ICON_SIZE, EQUIP_ICON_LOOKS, EQUIP_ICON_RARITIES,
  EQUIP_ICON_NAMES, equipIconKind, equipIconLook, equipIconPalette, equipName, getEquipIcon,
} from '../src/data/equipIcons.js'
import { ELEMENT_IDS } from '../src/data/elements.js'
import { RARITIES } from '../src/data/rarities.js'
import { WEAPON_TYPE_IDS } from '../src/data/weaponTypes.js'
import { ACCESSORY_TEMPLATE } from '../src/data/itemTemplates.js'
import { createStarterEquipment } from '../src/data/starterEquipment.js'
import { generateDrops } from '../src/systems/lootSystem.js'
import { createSeededRng } from '../src/systems/weaponGenerator.js'
import { cleanProfile } from '../src/systems/profileData.js'
import { buildWinLines } from '../src/systems/battleReport.js'
import { buildSkillPool } from '../src/systems/fusionSystem.js'

let passCount = 0
let failCount = 0
function check(label, cond, detail = '') {
  if (cond) { passCount++; console.log(`  ✅ ${label}`) } else { failCount++; console.log(`  ❌ ${label} ${detail}`) }
}

console.log('--- 1. 絵のデータ ---')
check('種類は9つ（武器種6つ＋鎧・指輪・お守り）', EQUIP_ICON_KINDS.length === 9 && WEAPON_TYPE_IDS.every((id) => EQUIP_ICON_KINDS.includes(id)))
check('絵の並び順のレア度は rarities.js と同じ5つ', EQUIP_ICON_RARITIES.length === 5 && EQUIP_ICON_RARITIES.every((r) => RARITIES[r]))
const perElement = EQUIP_ICON_RARITIES.length * EQUIP_ICON_LOOKS
const bad = []
const seen = new Map()
let total = 0
for (const kind of EQUIP_ICON_KINDS) {
  for (const element of ELEMENT_IDS) {
    const list = EQUIP_ICONS[kind][element] || []
    if (list.length !== perElement) bad.push(`${kind}/${element}: ${list.length}個`)
    list.forEach((rows, i) => {
      total++
      const tag = `${kind}/${element}/${i + 1}`
      if (rows.length !== EQUIP_ICON_SIZE || rows.some((r) => r.length !== EQUIP_ICON_SIZE)) bad.push(`${tag}: 大きさ`)
      const unknown = [...new Set(rows.join(''))].filter((ch) => !EQUIP_ICON_KEYS[ch])
      if (unknown.length) bad.push(`${tag}: 使えない文字 ${unknown.join('')}`)
      if (rows.join('').replace(/\./g, '').length < 12) bad.push(`${tag}: ほぼ空`)
      const key = `${kind}/${element}/${rows.join('')}`
      if (seen.has(key)) bad.push(`${tag}: ${seen.get(key)} と同じ絵`)
      seen.set(key, tag)
    })
  }
}
check(`絵は全部で ${9 * 6 * perElement} 個`, total === 9 * 6 * perElement, `${total}個`)
check('どの絵も 16×16・使える文字だけ・同じ属性の中で重複なし', bad.length === 0, bad.slice(0, 8).join(' ／ '))
const paletteOk = ELEMENT_IDS.every((el) => {
  const p = equipIconPalette(el)
  return Object.keys(EQUIP_ICON_KEYS).every((ch) => ch === '.' || /^#[0-9a-f]{6}$/.test(p[ch]))
})
check('どの属性でも、使える文字の全部に色がある', paletteOk)

console.log('--- 2. 落ちる装備 ---')
const combos = new Set()
const looks = new Set()
let missing = 0
const rng = createSeededRng(20261231)
for (let n = 0; n < 60000; n++) {
  const grade = n % 3 === 0 ? 'boss' : n % 3 === 1 ? 'elite' : 'grunt'
  const { item } = generateDrops({ floor: 1 + (n % 90), grade, rng })
  if (!item) continue
  const icon = getEquipIcon(item)
  if (!icon) { missing++; continue }
  combos.add(`${icon.kind}/${icon.element}/${item.rarity}`)
  looks.add(`${icon.kind}/${icon.element}/${icon.index}`)
  if (Math.floor(icon.index / EQUIP_ICON_LOOKS) !== EQUIP_ICON_RARITIES.indexOf(item.rarity)) missing++
}
check('落ちた装備は全部、レア度に合った絵を持つ', missing === 0, `${missing}個が絵なし・ずれ`)
check('種類×属性×レア度の270通りが全部落ちて、絵が出た', combos.size === 270, `${combos.size}通り`)
check('3つの絵がかたよらずに使われる（810個のほとんどが出る）', looks.size >= 780, `${looks.size}個`)
check('指輪とお守りは名前で絵を分ける', ACCESSORY_TEMPLATE.names.length === 2
  && equipIconKind({ slot: 'accessory', name: '火の指輪' }) === 'ring' && equipIconKind({ slot: 'accessory', name: '火のお守り' }) === 'amulet')

console.log('--- 3. 同じ装備は同じ絵 ---')
const sample = { id: 'it_abc123_xyz', slot: 'weapon', weaponType: 'sword', name: '火の剣', element: 'fire', rarity: 'epic' }
const first = getEquipIcon(sample)
check('同じ装備は何度引いても同じ絵', getEquipIcon({ ...sample }).index === first.index && getEquipIcon(sample).rows === first.rows)
check('強化（+値）やスキルが変わっても絵は変わらない', getEquipIcon({ ...sample, plus: 9, skills: [{ skillId: 'x', plus: 3 }] }).index === first.index)
const spread = new Set(Array.from({ length: 300 }, (_, i) => equipIconLook({ id: `it_${i.toString(36)}_${(i * 7919).toString(36)}` })))
check('id が違えば3つの絵に分かれる', spread.size === EQUIP_ICON_LOOKS)

console.log('--- 4. 古いセーブ・初期装備 ---')
const oldSave = { id: 'it_old_1', slot: 'armor', name: '水の鎧', icon: '🛡️', weaponType: null, element: 'water', rarity: 'rare', def: 5, hp: 12, skills: [], enchants: [], floor: 7 }
check('古いセーブの装備（絵文字の icon を持つ）にも絵が出る', getEquipIcon(oldSave)?.kind === 'armor' && oldSave.icon === '🛡️')
check('無属性の初期装備は絵なし（今までの絵文字アイコンのまま）', createStarterEquipment().every((it) => getEquipIcon(it) === null))
check('知らない値でも落ちない', getEquipIcon(null) === null && getEquipIcon({}) === null
  && getEquipIcon({ slot: 'weapon', weaponType: 'spear', element: 'fire', rarity: 'rare' }) === null
  && getEquipIcon({ slot: 'armor', element: 'fire', rarity: 'mythic' }) === null)

console.log('--- 5. プロフィールに控えた装備 ---')
const worn = { ...sample, atk: 20, plus: 2, skills: [], enchants: [] }
const profile = cleanProfile({ jobId: 'swordsman', levels: {}, equipment: { weapon: worn }, comment: '' })
const shown = profile.equipment?.weapon
check('控えた装備は id を持たない', shown && !('id' in shown))
check('控えた装備も、元の装備と同じ絵を出す', shown && getEquipIcon(shown)?.index === first.index)
const again = cleanProfile(JSON.parse(JSON.stringify(profile))).equipment?.weapon
check('控えを読み直しても同じ絵のまま', again && getEquipIcon(again)?.index === first.index)
check('おかしな look は通さない', equipIconLook({ look: 7, id: 'a' }) === equipIconLook({ id: 'a' }) && equipIconLook({ look: '1' }) === equipIconLook({}))

console.log('--- 6. 画面に出す名前 ---')
const allNames = []
const badNames = []
for (const kind of EQUIP_ICON_KINDS) {
  for (const element of ELEMENT_IDS) {
    const list = EQUIP_ICON_NAMES[kind]?.[element] || []
    if (list.length !== perElement) badNames.push(`${kind}/${element}: ${list.length}個`)
    list.forEach((name, i) => {
      if (typeof name !== 'string' || !name.trim() || Array.from(name).length > 8) badNames.push(`${kind}/${element}/${i + 1}: ${name}`)
      allNames.push(name)
    })
  }
}
check('名前は絵と同じ810個、空や長すぎる名前なし（8文字まで）', allNames.length === 810 && badNames.length === 0, badNames.slice(0, 5).join('、'))
check('810個の名前に同じ物が無い', new Set(allNames).size === allNames.length)
check('落ちた装備は、その絵の名前で出る', equipName(sample) === EQUIP_ICON_NAMES.sword.fire[first.index] && first.name === equipName(sample))
check('セーブに入っている名前は書き換えない', sample.name === '火の剣')
check('古いセーブの装備も、絵と同じ決め方で新しい名前になる', equipName(oldSave) === EQUIP_ICON_NAMES.armor.water[getEquipIcon(oldSave).index] && oldSave.name === '水の鎧')
check('強化（+値）しても名前は変わらない', equipName({ ...sample, plus: 9 }) === equipName(sample))
check('無属性の初期装備は元の名前のまま', createStarterEquipment().every((it) => equipName(it) === it.name))
const ringItem = { id: 'it_r1', slot: 'accessory', name: '光の指輪', element: 'light', rarity: 'legendary' }
const amuletItem = { ...ringItem, name: '光のお守り' }
check('指輪とお守りは、それぞれの名前の一覧から引く',
  EQUIP_ICON_NAMES.ring.light.includes(equipName(ringItem)) && EQUIP_ICON_NAMES.amulet.light.includes(equipName(amuletItem)))
check('プロフィールに控えた装備も、元の装備と同じ名前で出る', equipName(shown) === equipName(sample) && equipName(again) === equipName(sample))
check('知らない値でも落ちない（名前）', equipName(null) === '' && equipName({}) === '' && equipName({ slot: 'armor', name: 'なぞの鎧', element: 'fire', rarity: 'mythic' }) === 'なぞの鎧')
const lootLine = buildWinLines({ jobName: '剣士', exp: 1, levelBefore: 1, levelAfter: 1, item: { ...sample, skills: [], enchants: [], atk: 20 } }).find((l) => l.text.includes('を拾った'))
check('拾った時のテキストも新しい名前', Boolean(lootLine) && lootLine.text.includes(equipName(sample)) && !lootLine.text.includes('火の剣'), lootLine?.text)
const pool = buildSkillPool({ ...sample, skills: [{ skillId: 'x', plus: 0 }] }, [])
check('合成の「どの装備のスキルか」も新しい名前', pool[0]?.sourceName === equipName(sample))

console.log(`\n結果: ${passCount} passed, ${failCount} failed`)
if (failCount > 0) process.exit(1)
