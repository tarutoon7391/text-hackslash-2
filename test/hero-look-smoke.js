// 付けている装備を主人公の後ろ姿に映す所のスモークテスト：node test/hero-look-smoke.js で実行
// 1. 素手の後ろ姿のデータ（24×24、使える文字だけ、今の絵から武器だけが消えている）
// 2. 装備なし・絵が無い装備（無属性の初期装備）の時の見え方
// 3. 全部の職業 × その職業が持てる武器 × 属性 × レア度 × 3つの絵で、武器が手の近くに出て、はみ出しすぎないこと
// 4. 鎧で服の色が変わること、アクセで宝石が出ること
// 5. 階の演出に渡す四角形（重なりなし・色が正しい・装備なしなら今までと同じ絵）
import { JOB_BACK_BARE_SPRITES, JOB_BACK_CLOTH, JOB_BACK_COLORS, JOB_BACK_HANDS, JOB_BACK_SPRITES } from '../src/data/jobBacks.js'
import { JOBS, JOB_IDS } from '../src/data/jobs.js'
import { ELEMENT_IDS } from '../src/data/elements.js'
import { EQUIP_ICON_LOOKS, EQUIP_ICON_RARITIES, equipIconPalette, getEquipIcon } from '../src/data/equipIcons.js'
import { createStarterEquipment } from '../src/data/starterEquipment.js'
import { buildSpriteRuns } from '../src/data/enemySprites.js'
import { HERO_SIZE, buildHeroLook, cellsToRuns, equippedGear, weaponGrip } from '../src/systems/heroLook.js'
import { buildSceneParty } from '../src/systems/floorScenes.js'

let passCount = 0
let failCount = 0
function check(label, cond, detail = '') {
  if (cond) { passCount++; console.log(`  ✅ ${label}`) } else { failCount++; console.log(`  ❌ ${label} ${detail}`) }
}
const item = (slot, element, rarity, look, extra = {}) => ({ id: `t-${slot}-${element}-${rarity}-${look}`, slot, element, rarity, look, name: '見本', ...extra })
const weaponOf = (weaponType, element = 'fire', rarity = 'epic', look = 0) => item('weapon', element, rarity, look, { weaponType })
const colorsOf = (cells) => new Set(cells.map((c) => c.color))
const HEX = /^#[0-9a-f]{6}$/i

console.log('--- 1. 素手の後ろ姿のデータ ---')
check('全部の職業に、素手の絵・手の位置・服の色がある', JOB_IDS.every((id) => JOB_BACK_BARE_SPRITES[id] && JOB_BACK_HANDS[id] && JOB_BACK_CLOTH[id]))
check('素手の絵は 24×24 で、使える文字だけ', JOB_IDS.every((id) => JOB_BACK_BARE_SPRITES[id].length === HERO_SIZE && JOB_BACK_BARE_SPRITES[id].every((r) => r.length === HERO_SIZE && [...r].every((c) => c === '.' || JOB_BACK_COLORS[c]))))
const count = (rows) => rows.join('').replace(/\./g, '').length
check('素手の絵は、今の絵よりマスが少ない（闘士はもともと素手なので同じ）', JOB_IDS.every((id) => (id === 'brawler' ? count(JOB_BACK_BARE_SPRITES[id]) === count(JOB_BACK_SPRITES[id]) : count(JOB_BACK_BARE_SPRITES[id]) < count(JOB_BACK_SPRITES[id]))))
check('手の位置は絵の中で、そこに体がある', JOB_IDS.every((id) => { const h = JOB_BACK_HANDS[id]; return JOB_BACK_BARE_SPRITES[id][h.y][h.x] !== '.' && [1, -1].includes(h.side) }))
check('服の色の文字は、その職業の絵で使われている', JOB_IDS.every((id) => JOB_BACK_CLOTH[id].every((ch) => JOB_BACK_SPRITES[id].join('').includes(ch))))

console.log('--- 2. 装備なし・絵が無い装備 ---')
const plain = (jobId, bare = false) => buildSpriteRuns(bare ? JOB_BACK_BARE_SPRITES[jobId] : JOB_BACK_SPRITES[jobId]).map((r) => ({ x: r.x, y: r.y, width: r.width, color: JOB_BACK_COLORS[r.ch] }))
const sameRuns = (a, b) => JSON.stringify(a) === JSON.stringify(b)
check('装備を渡さなければ、今までと同じ絵', JOB_IDS.every((id) => sameRuns(cellsToRuns(buildHeroLook({ jobId: id }).cells), plain(id))))
check('知らない職業は剣士の絵', sameRuns(cellsToRuns(buildHeroLook({ jobId: 'none' }).cells), plain('swordsman')))
const starters = createStarterEquipment()
const byId = Object.fromEntries(starters.map((it) => [it.id, it]))
for (const id of JOB_IDS) {
  const starter = starters.find((it) => it.slot === 'weapon' && it.weaponType === JOBS[id].defaultWeaponType)
  const gear = equippedGear({ weapon: starter?.id, armor: starters.find((it) => it.slot === 'armor')?.id, accessory1: null, accessory2: null }, byId)
  const look = buildHeroLook({ jobId: id, gear })
  check(`${JOBS[id].name}：無属性の初期装備は、今までと同じ絵（描き込みの武器のまま）`, Boolean(starter) && sameRuns(cellsToRuns(look.cells), plain(id)) && look.gems.length === 0 && !Object.values(look.shows).some(Boolean))
}
const empty = equippedGear({}, {})
check('何も付けていない時は素手の絵', JOB_IDS.every((id) => sameRuns(cellsToRuns(buildHeroLook({ jobId: id, gear: empty }).cells), plain(id, true))))
check('持ち物に無いIDの枠は、付けていない扱い', equippedGear({ weapon: 'gone' }, {}).weapon === null)

console.log('--- 3. 武器を持つ ---')
const bad = []
let combos = 0
for (const id of JOB_IDS) {
  const hand = JOB_BACK_HANDS[id]
  const bare = buildHeroLook({ jobId: id, gear: empty }).cells
  for (const weaponType of JOBS[id].equipableWeaponTypes) {
    for (const element of ELEMENT_IDS) for (const rarity of EQUIP_ICON_RARITIES) for (let look = 0; look < EQUIP_ICON_LOOKS; look++) {
      combos++
      const weapon = weaponOf(weaponType, element, rarity, look)
      const tag = `${id}/${weaponType}/${element}/${rarity}/${look}`
      const icon = getEquipIcon(weapon)
      const made = buildHeroLook({ jobId: id, gear: { ...empty, weapon } })
      if (!made.shows.weapon) { bad.push(`${tag}: 武器が映らない`); continue }
      const added = made.cells.length - bare.length
      const iconCells = icon.rows.join('').replace(/\./g, '').length
      if (added < iconCells) bad.push(`${tag}: 武器のマスが足りない`)
      const xs = made.cells.map((c) => c.x), ys = made.cells.map((c) => c.y)
      if (Math.min(...xs) < -16 || Math.max(...xs) > HERO_SIZE + 16 || Math.min(...ys) < -8) bad.push(`${tag}: はみ出しすぎ`)
      if (Math.max(...ys) > HERO_SIZE - 1) bad.push(`${tag}: 足もとより下に出る`)
      if (made.cells.some((c) => !HEX.test(c.color))) bad.push(`${tag}: 色`)
      const grip = weaponGrip(weapon, hand.side)
      if (grip.x < 0 || grip.x > 15 || grip.y < 0 || grip.y > 15) bad.push(`${tag}: 持つ所`)
      // 体が全部は隠れない（重なりをまとめたあと、頭の一番上の行が残っている）
      const top = cellsToRuns(made.cells)
      const headRow = Math.min(...bare.map((c) => c.y))
      if (!top.some((r) => r.y === headRow && bare.some((c) => c.y === headRow && c.x >= r.x && c.x < r.x + r.width && c.color === r.color))) bad.push(`${tag}: 頭が隠れる`)
    }
  }
}
check(`職業が持てる武器の全部の組み合わせ（${combos}通り）で、武器が映って、はみ出しすぎない`, bad.length === 0, bad.slice(0, 6).join(' / '))
const two = [0, 1, 2].map((look) => JSON.stringify(buildHeroLook({ jobId: 'swordsman', gear: { ...empty, weapon: weaponOf('sword', 'fire', 'epic', look) } }).cells))
check('同じ種類・属性・レア度でも、絵が違えば見え方も違う', new Set(two).size === 3)
check('持てない種類の武器を付けていても、落ちずに映る', buildHeroLook({ jobId: 'mage', gear: { ...empty, weapon: weaponOf('greatsword') } }).shows.weapon)

console.log('--- 4. 鎧とアクセ ---')
for (const id of JOB_IDS) {
  const [light, shade] = JOB_BACK_CLOTH[id]
  const armor = item('armor', 'water', 'legendary', 0)
  const look = buildHeroLook({ jobId: id, gear: { ...empty, armor } })
  const p = equipIconPalette('water')
  const colors = colorsOf(look.cells)
  const usesLight = JOB_BACK_BARE_SPRITES[id].join('').includes(light)
  check(`${JOBS[id].name}：鎧を付けると、服が鎧の属性の色になる`, look.shows.armor && (!usesLight || colors.has(p.m)) && !colors.has(JOB_BACK_COLORS[light]) && !colors.has(JOB_BACK_COLORS[shade]) || (JOB_BACK_COLORS[light] === p.m))
}
const ring = item('accessory', 'light', 'epic', 0)
const amulet = item('accessory', 'thunder', 'rare', 1, { name: '見本のお守り' })
const both = buildHeroLook({ jobId: 'swordsman', gear: { ...empty, accessory1: ring, accessory2: amulet } })
const one = buildHeroLook({ jobId: 'swordsman', gear: { ...empty, accessory2: amulet } })
check('アクセ2つで宝石が2つ、1つなら1つ', both.gems.length === one.gems.length * 2 && one.gems.length > 0 && both.shows.accessory1 && both.shows.accessory2 && !one.shows.accessory1)
check('宝石は、アクセの属性の色', colorsOf(both.gems).has(equipIconPalette('light').m) && colorsOf(both.gems).has(equipIconPalette('thunder').m))
check('宝石は体に重ならない', JOB_IDS.every((id) => { const l = buildHeroLook({ jobId: id, gear: { ...empty, accessory1: ring, accessory2: amulet } }); const body = new Set(l.cells.map((c) => `${c.x},${c.y}`)); return l.gems.every((g) => !body.has(`${g.x},${g.y}`)) }))
check('武器が左に出る職業（狩人）は、宝石が右に出る', Math.min(...buildHeroLook({ jobId: 'hunter', gear: { ...empty, accessory1: ring } }).gems.map((g) => g.x)) > HERO_SIZE / 2 && Math.max(...both.gems.map((g) => g.x)) < 0)

console.log('--- 5. 階の演出に渡す四角形 ---')
check('装備を渡さない時の演出の主人公は、今までと同じ', JOB_IDS.every((id) => sameRuns(buildSceneParty({ jobId: id }).hero.runs, plain(id))))
const full = { weapon: weaponOf('sword', 'fire', 'unique', 2), armor: item('armor', 'dark', 'rare', 1), accessory1: ring, accessory2: amulet }
const party = buildSceneParty({ jobId: 'swordsman', gear: full, partner: { sprite: 'beast', element: 'fire' } })
const cover = new Set()
let overlap = false
for (const r of party.hero.runs) for (let x = r.x; x < r.x + r.width; x++) { const k = `${x},${r.y}`; if (cover.has(k)) overlap = true; cover.add(k) }
check('四角形は重ならず、色は6けたの色、幅は1以上', !overlap && party.hero.runs.every((r) => HEX.test(r.color) && r.width >= 1 && Number.isInteger(r.x) && Number.isInteger(r.y)))
check('装備を付けると、演出の主人公の絵が変わる（仲間の絵は変わらない）', !sameRuns(party.hero.runs, plain('swordsman')) && sameRuns(party.partner.runs, buildSceneParty({ jobId: 'swordsman', partner: { sprite: 'beast', element: 'fire' } }).partner.runs))
check('主人公の大きさは 24 のまま（足もとの位置が変わらない）', party.hero.size === HERO_SIZE)

console.log(`\n${failCount === 0 ? '✅ 全部通った' : '❌ 失敗あり'}：${passCount} 件成功 / ${failCount} 件失敗`)
process.exit(failCount === 0 ? 0 : 1)
