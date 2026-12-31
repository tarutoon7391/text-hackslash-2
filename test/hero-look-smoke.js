// 付けている装備を主人公の後ろ姿に映す所のスモークテスト：node test/hero-look-smoke.js で実行
// 1. 素手の後ろ姿・腕を下ろした後ろ姿のデータ（24×24、使える文字だけ、今の絵から武器や腕だけが消えている）
// 2. 装備なし・絵が無い装備（無属性の初期装備）の時の見え方
// 3. 武器の持たせ方：剣・大剣は斜めに背中（柄が上）、杖は手に持って床につく、弓・双剣は背中（双剣は柄が上）、魔導書は右に浮かす
//    （全部の職業 × その職業が持てる武器 × 属性 × レア度 × 3つの絵）
// 4. 鎧の絵を上半身に着せること（頭・手・武器は鎧の上）、服の色が変わること、アクセの宝石がレア度と属性で色と光が変わること
// 5. 階の演出に渡す四角形（重なりなし・色が正しい・装備なしなら今までと同じ絵）
import { JOB_BACK_BARE_SPRITES, JOB_BACK_CLOTH, JOB_BACK_COLORS, JOB_BACK_FREE_SPRITES, JOB_BACK_HANDS, JOB_BACK_SPRITES, JOB_BACK_WEAR } from '../src/data/jobBacks.js'
import { JOBS, JOB_IDS } from '../src/data/jobs.js'
import { ELEMENT_IDS } from '../src/data/elements.js'
import { RARITIES } from '../src/data/rarities.js'
import { WEAPON_TYPE_IDS } from '../src/data/weaponTypes.js'
import { EQUIP_ICONS, EQUIP_ICON_LOOKS, EQUIP_ICON_RARITIES, equipIconPalette, getEquipIcon } from '../src/data/equipIcons.js'
import { createStarterEquipment } from '../src/data/starterEquipment.js'
import { buildSpriteRuns } from '../src/data/enemySprites.js'
import { HERO_SIZE, HILT_UP, WEAPON_CARRY, buildHeroLook, cellsToRuns, equippedGear } from '../src/systems/heroLook.js'
import { buildSceneParty } from '../src/systems/floorScenes.js'

let passCount = 0
let failCount = 0
function check(label, cond, detail = '') {
  if (cond) { passCount++; console.log(`  ✅ ${label}`) } else { failCount++; console.log(`  ❌ ${label} ${detail}`) }
}
const item = (slot, element, rarity, look, extra = {}) => ({ id: `t-${slot}-${element}-${rarity}-${look}`, slot, element, rarity, look, name: '見本', ...extra })
const weaponOf = (weaponType, element = 'fire', rarity = 'epic', look = 0) => item('weapon', element, rarity, look, { weaponType })
const colorsOf = (cells) => new Set(cells.map((c) => c.color))
const keysOf = (cells) => new Set(cells.map((c) => `${c.x},${c.y}`))
const HEX = /^#[0-9a-f]{6}$/i
const count = (rows) => rows.join('').replace(/\./g, '').length
const validRows = (set) => JOB_IDS.every((id) => set[id]?.length === HERO_SIZE && set[id].every((r) => r.length === HERO_SIZE && [...r].every((c) => c === '.' || JOB_BACK_COLORS[c])))

console.log('--- 1. 素手の後ろ姿のデータ ---')
check('全部の職業に、素手の絵・腕を下ろした絵・手の位置・服の色がある', JOB_IDS.every((id) => JOB_BACK_BARE_SPRITES[id] && JOB_BACK_FREE_SPRITES[id] && JOB_BACK_HANDS[id] && JOB_BACK_CLOTH[id]))
check('素手の絵と腕を下ろした絵は 24×24 で、使える文字だけ', validRows(JOB_BACK_BARE_SPRITES) && validRows(JOB_BACK_FREE_SPRITES))
check('素手の絵は、今の絵よりマスが少ない（闘士はもともと素手なので同じ）', JOB_IDS.every((id) => (id === 'brawler' ? count(JOB_BACK_BARE_SPRITES[id]) === count(JOB_BACK_SPRITES[id]) : count(JOB_BACK_BARE_SPRITES[id]) < count(JOB_BACK_SPRITES[id]))))
check('腕を下ろした絵は、素手の絵と同じか、それよりマスが少ない', JOB_IDS.every((id) => count(JOB_BACK_FREE_SPRITES[id]) <= count(JOB_BACK_BARE_SPRITES[id])) && ['mage', 'hunter', 'cleric'].every((id) => count(JOB_BACK_FREE_SPRITES[id]) < count(JOB_BACK_BARE_SPRITES[id])))
check('手の位置は絵の中で、そこに体がある', JOB_IDS.every((id) => { const h = JOB_BACK_HANDS[id]; return JOB_BACK_BARE_SPRITES[id][h.y][h.x] !== '.' && [1, -1].includes(h.side) }))
check('服の色の文字は、その職業の絵で使われている', JOB_IDS.every((id) => JOB_BACK_CLOTH[id].every((ch) => JOB_BACK_SPRITES[id].join('').includes(ch))))
check('武器の種類は全部、持たせ方が決まっている', WEAPON_TYPE_IDS.every((id) => ['slant', 'floor', 'back', 'float'].includes(WEAPON_CARRY[id])))

console.log('--- 2. 装備なし・絵が無い装備 ---')
const plain = (jobId, set = JOB_BACK_SPRITES) => buildSpriteRuns(set[jobId]).map((r) => ({ x: r.x, y: r.y, width: r.width, color: JOB_BACK_COLORS[r.ch] }))
const sameRuns = (a, b) => JSON.stringify(a) === JSON.stringify(b)
check('装備を渡さなければ、今までと同じ絵', JOB_IDS.every((id) => sameRuns(cellsToRuns(buildHeroLook({ jobId: id }).cells), plain(id)) && buildHeroLook({ jobId: id }).floats.length === 0))
check('知らない職業は剣士の絵', sameRuns(cellsToRuns(buildHeroLook({ jobId: 'none' }).cells), plain('swordsman')))
const starters = createStarterEquipment()
const byId = Object.fromEntries(starters.map((it) => [it.id, it]))
for (const id of JOB_IDS) {
  const starter = starters.find((it) => it.slot === 'weapon' && it.weaponType === JOBS[id].defaultWeaponType)
  const gear = equippedGear({ weapon: starter?.id, armor: starters.find((it) => it.slot === 'armor')?.id, accessory1: null, accessory2: null }, byId)
  const look = buildHeroLook({ jobId: id, gear })
  check(`${JOBS[id].name}：無属性の初期装備は、今までと同じ絵（描き込みの武器のまま）`, Boolean(starter) && sameRuns(cellsToRuns(look.cells), plain(id)) && look.floats.length === 0 && !Object.values(look.shows).some(Boolean))
}
const empty = equippedGear({}, {})
check('何も付けていない時は、腕を下ろした素手の絵', JOB_IDS.every((id) => sameRuns(cellsToRuns(buildHeroLook({ jobId: id, gear: empty }).cells), plain(id, JOB_BACK_FREE_SPRITES))))
check('持ち物に無いIDの枠は、付けていない扱い', equippedGear({ weapon: 'gone' }, {}).weapon === null)

console.log('--- 3. 武器の持たせ方 ---')
const bad = []
let combos = 0
for (const id of JOB_IDS) {
  const free = buildHeroLook({ jobId: id, gear: empty }).cells
  const freeKeys = keysOf(free)
  const feet = Math.max(...free.map((c) => c.y))
  for (const weaponType of WEAPON_TYPE_IDS) {
    const usual = JOBS[id].equipableWeaponTypes.includes(weaponType)
    for (const element of ELEMENT_IDS) for (const rarity of EQUIP_ICON_RARITIES) for (let look = 0; look < EQUIP_ICON_LOOKS; look++) {
      combos++
      const weapon = weaponOf(weaponType, element, rarity, look)
      const tag = `${id}/${weaponType}/${element}/${rarity}/${look}`
      const iconCells = getEquipIcon(weapon).rows.join('').replace(/\./g, '').length
      const made = buildHeroLook({ jobId: id, gear: { ...empty, weapon } })
      const carry = WEAPON_CARRY[weaponType]
      if (!made.shows.weapon || made.carry !== carry) { bad.push(`${tag}: 武器が映らない`); continue }
      const all = [...made.cells, ...made.floats]
      const xs = all.map((c) => c.x), ys = all.map((c) => c.y)
      if (Math.min(...xs) < (usual ? -8 : -16) || Math.max(...xs) > HERO_SIZE + 16 || Math.min(...ys) < -10) bad.push(`${tag}: はみ出しすぎ`)
      if (Math.max(...ys) > feet) bad.push(`${tag}: 足もとより下に出る`)
      if (all.some((c) => !HEX.test(c.color))) bad.push(`${tag}: 色`)
      const top = cellsToRuns(made.cells)
      const covered = (x, y) => top.some((r) => r.y === y && x >= r.x && x < r.x + r.width)
      if (carry === 'float') {
        // 魔導書：体には重ならず、体の右側に浮く。腕は伸ばさない（体は、腕を下ろした絵そのまま）
        if (made.floats.length !== iconCells) bad.push(`${tag}: 魔導書のマスの数`)
        if (made.floats.some((c) => freeKeys.has(`${c.x},${c.y}`))) bad.push(`${tag}: 魔導書が体に重なる`)
        if (Math.min(...made.floats.map((c) => c.x)) < HERO_SIZE / 2) bad.push(`${tag}: 魔導書が右に無い`)
        if (!sameRuns(top, cellsToRuns(free))) bad.push(`${tag}: 体が腕を下ろした絵でない`)
      } else if (carry === 'floor') {
        // 杖：一番下が足もとの行にあって、頭は体の上のほうまで届く
        const staff = made.cells.slice(count(JOB_BACK_BARE_SPRITES[id])) // 体のマスのあとに、杖のマスが続く
        const sy = staff.map((c) => c.y)
        if (Math.max(...sy) !== feet) bad.push(`${tag}: 杖が床についていない（${Math.max(...sy)}）`)
        if (Math.min(...sy) > 4) bad.push(`${tag}: 杖が短い（${Math.min(...sy)}）`)
        if (made.floats.length) bad.push(`${tag}: 杖が浮いている`)
      } else {
        // 背負う：体の上に重なっていて、腕は下ろしている。頭の一番上は隠れない
        const added = made.cells.slice(free.length)
        if (!added.some((c) => freeKeys.has(`${c.x},${c.y}`))) bad.push(`${tag}: 背中に重なっていない`)
        if (added.length < iconCells) bad.push(`${tag}: 武器のマスが足りない`)
        const headRow = Math.min(...free.map((c) => c.y))
        if (!free.some((c) => c.y === headRow && covered(c.x, c.y) && top.some((r) => r.y === headRow && c.x >= r.x && c.x < r.x + r.width && r.color === c.color))) bad.push(`${tag}: 頭が隠れる`)
      }
    }
  }
}
check(`職業 × 武器の全部の組み合わせ（${combos}通り）で、決めた持たせ方で映る`, bad.length === 0, `${bad.length}件：${bad.slice(0, 6).join(' / ')}`)
// 剣・大剣は、背負った時に必ず斜め（一番上の行の真ん中が、一番下の行の真ん中より右に3マス以上）
const flat = []
for (const [weaponType, id] of [['sword', 'swordsman'], ['greatsword', 'swordsman']]) {
  const free = buildHeroLook({ jobId: id, gear: empty }).cells
  for (const element of ELEMENT_IDS) for (const rarity of EQUIP_ICON_RARITIES) for (let look = 0; look < EQUIP_ICON_LOOKS; look++) {
    const made = buildHeroLook({ jobId: id, gear: { ...empty, weapon: weaponOf(weaponType, element, rarity, look) } })
    const blade = made.cells.slice(free.length)
    const ys = blade.map((c) => c.y)
    const third = (Math.max(...ys) - Math.min(...ys) + 1) / 3
    const mid = (part) => part.reduce((s, c) => s + c.x, 0) / part.length
    const rowMid = (y) => { const row = blade.filter((c) => c.y === y); return row.length ? mid(row) : null }
    // 上の3分の1の重心が下の3分の1の重心より右に2マス以上か、柄が下から6行で右に2マス以上進んでいるか、切っ先が柄の端より右に3マス以上
    const whole = mid(blade.filter((c) => c.y < Math.min(...ys) + third)) - mid(blade.filter((c) => c.y > Math.max(...ys) - third))
    const grip = (rowMid(Math.max(...ys) - 6) ?? -99) - rowMid(Math.max(...ys) - 1)
    const ends = rowMid(Math.min(...ys)) - rowMid(Math.max(...ys)) // 切っ先の行と、柄の端の行
    if (whole < 2 && grip < 2 && ends < 3) flat.push(`${weaponType}/${element}/${rarity}/${look}`)
  }
}
check('剣と大剣は、背負った時に斜めになっている（まっすぐ立った絵も傾ける）', flat.length === 0, `${flat.length}件：${flat.slice(0, 8).join(' / ')}`)
// 剣・大剣・双剣は、絵の上下左右を返して背負う（柄が上）。弓は絵のまま
const turned = (weaponType, jobId, flip) => {
  const weapon = weaponOf(weaponType, 'fire', 'epic', 1)
  const free = buildHeroLook({ jobId, gear: empty }).cells
  const added = buildHeroLook({ jobId, gear: { ...empty, weapon } }).cells.slice(free.length)
  const shown = added.slice(added.length - getEquipIcon(weapon).rows.join('').replace(/\./g, '').length) // うしろが武器のマス（前は輪郭）
  const palette = getEquipIcon(weapon).palette
  const raw = []
  getEquipIcon(weapon).rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') raw.push({ x: flip ? -x : x, y: flip ? -y : y, color: palette[ch] }) }))
  const norm = (cells) => { const x0 = Math.min(...cells.map((c) => c.x)), y0 = Math.min(...cells.map((c) => c.y)); return JSON.stringify(cells.map((c) => `${c.x - x0},${c.y - y0},${c.color}`).sort()) }
  return norm(shown) === norm(raw)
}
check('斜めの絵の剣（火8）と双剣は、絵の上下左右を返した形で背負う（柄が上）', turned('sword', 'swordsman', true) && turned('dualblades', 'hunter', true) && !turned('sword', 'swordsman', false))
check('弓は絵のまま背負う', turned('bow', 'hunter', false))
check('柄を上にする武器は、剣・大剣・双剣', JSON.stringify([...HILT_UP].sort()) === JSON.stringify(['dualblades', 'greatsword', 'sword']))
const two = [0, 1, 2].map((look) => JSON.stringify(buildHeroLook({ jobId: 'swordsman', gear: { ...empty, weapon: weaponOf('sword', 'fire', 'epic', look) } }).cells))
check('同じ種類・属性・レア度でも、絵が違えば見え方も違う', new Set(two).size === 3)
check('杖を持つ時だけ腕を前に出す（ほかは腕を下ろす）', buildHeroLook({ jobId: 'mage', gear: { ...empty, weapon: weaponOf('staff') } }).cells.length > count(JOB_BACK_BARE_SPRITES.mage) && sameRuns(cellsToRuns(buildHeroLook({ jobId: 'mage', gear: { ...empty, weapon: weaponOf('tome') } }).cells), plain('mage', JOB_BACK_FREE_SPRITES)))

console.log('--- 4. 鎧とアクセ ---')
for (const id of JOB_IDS) {
  const [light, shade] = JOB_BACK_CLOTH[id]
  const look = buildHeroLook({ jobId: id, gear: { ...empty, armor: item('armor', 'water', 'legendary', 0) } })
  const p = equipIconPalette('water')
  const colors = colorsOf(look.cells)
  check(`${JOBS[id].name}：鎧を付けると、服が鎧の属性の色になる`, look.shows.armor && colors.has(p.m) && !colors.has(JOB_BACK_COLORS[light]) && !colors.has(JOB_BACK_COLORS[shade]))
}
// 一番上に見えている色（マス → 色）
const topOf = (cells) => { const m = new Map(); for (const c of cells) m.set(`${c.x},${c.y}`, c.color); return m }
const armorOf = (element, index) => item('armor', element, EQUIP_ICON_RARITIES[Math.floor(index / EQUIP_ICON_LOOKS)], index % EQUIP_ICON_LOOKS)
const armors = ELEMENT_IDS.flatMap((el) => EQUIP_ICONS.armor[el].map((_, i) => armorOf(el, i)))
check('全部の職業に、鎧を着せる所が決まっている', JOB_IDS.every((id) => { const w = JOB_BACK_WEAR[id]; return w && Number.isInteger(w.bottom) && w.bottom >= 15 && w.bottom < HERO_SIZE && w.keep.length > 0 }))
for (const id of JOB_IDS) {
  const nude = topOf(buildHeroLook({ jobId: id, gear: empty }).cells)
  const headBottom = JOB_BACK_WEAR[id].keep[0].rect[3]
  const seen = new Set()
  const wrong = []
  for (const armor of armors) {
    const look = buildHeroLook({ jobId: id, gear: { ...empty, armor } })
    const top = topOf(look.cells)
    const icon = getEquipIcon(armor)
    const iconColors = new Set(icon.rows.join('').replace(/\./g, '').split('').map((ch) => icon.palette[ch]))
    const shown = [...top.values()].filter((c) => iconColors.has(c)).length
    const inside = look.cells.every((c) => c.x >= 0 && c.y >= 0 && c.x < HERO_SIZE && c.y < HERO_SIZE)
    // 頭（keep の最初の四角）は、鎧を着ても同じ色のまま（服の色の文字は属性の色に変わるので、その分は比べない）
    const cloth = JOB_BACK_CLOTH[id].map((ch) => JOB_BACK_COLORS[ch])
    const head = [...nude].every(([k, color]) => Number(k.split(',')[1]) > headBottom || cloth.includes(color) || top.get(k) === color)
    // 足もと（一番下の行）は変わらない
    const feet = [...nude].every(([k, color]) => Number(k.split(',')[1]) < HERO_SIZE - 2 || cloth.includes(color) || top.get(k) === color)
    if (!look.shows.armor || shown < 20 || !inside || !head || !feet) wrong.push(`${armor.element}${armors.indexOf(armor) % 15 + 1}(${shown},${inside},${head},${feet})`)
    seen.add(JSON.stringify([...top].sort()))
  }
  check(`${JOBS[id].name}：鎧90個とも、絵が上半身に見えて、頭と足もとはそのまま、24×24 からはみ出さない`, wrong.length === 0, wrong.slice(0, 6).join(' '))
  check(`${JOBS[id].name}：鎧90個で、見え方が90通りとも違う`, seen.size === armors.length, `${seen.size}通り`)
}
check('鎧の絵は体の真ん中、下の端は腰の行', JOB_IDS.every((id) => { const a = armorOf('earth', 4); const icon = getEquipIcon(a); const p = icon.palette; const only = new Set(['g', 'G'].map((ch) => p[ch])); const xs = [], ys = []; for (const [k, color] of topOf(buildHeroLook({ jobId: id, gear: { ...empty, armor: a } }).cells)) if (only.has(color)) { const [x, y] = k.split(',').map(Number); xs.push(x); ys.push(y) } return xs.length > 0 && Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 11.5) <= 2.5 && Math.max(...ys) <= JOB_BACK_WEAR[id].bottom }))
{
  const armor = armorOf('water', 6)
  const sword = weaponOf('sword', 'fire', 'epic', 1)
  const withArmor = buildHeroLook({ jobId: 'swordsman', gear: { ...empty, weapon: sword, armor } })
  const noArmor = buildHeroLook({ jobId: 'swordsman', gear: { ...empty, weapon: sword } })
  const n = count(JOB_BACK_FREE_SPRITES.swordsman)
  const blade = noArmor.cells.slice(-(noArmor.cells.length - n)).filter((c) => !c.color.startsWith(JOB_BACK_COLORS.o)) // 輪郭を除いた剣のマス
  const top = topOf(withArmor.cells)
  check('背負った剣は、鎧の上に重なる', blade.length > 20 && blade.every((c) => top.get(`${c.x},${c.y}`) === topOf(noArmor.cells).get(`${c.x},${c.y}`)))
  const staff = buildHeroLook({ jobId: 'mage', gear: { ...empty, weapon: weaponOf('staff', 'thunder', 'epic', 0), armor } })
  const hand = JOB_BACK_HANDS.mage
  check('杖を持つ手は、鎧を着ても杖の上', [JOB_BACK_COLORS.h, JOB_BACK_COLORS.H].includes(topOf(staff.cells).get(`${hand.x},${hand.y}`)) && staff.carry === 'floor')
  // 絵が無い武器（初期装備）と絵がある鎧：描き込みの武器と、前に出した腕は、鎧の上に出る
  const baked = JOB_IDS.every((id) => {
    const starter = starters.find((it) => it.slot === 'weapon' && it.weaponType === JOBS[id].defaultWeaponType)
    const look = buildHeroLook({ jobId: id, gear: { ...empty, weapon: starter, armor } })
    const t = topOf(look.cells)
    const cloth = JOB_BACK_CLOTH[id]
    return look.shows.armor && !look.shows.weapon && JOB_BACK_SPRITES[id].every((row, y) => [...row].every((ch, x) => ch === '.' || ch === JOB_BACK_FREE_SPRITES[id][y][x] || cloth.includes(ch) || t.get(`${x},${y}`) === JOB_BACK_COLORS[ch]))
  })
  check('初期装備の武器と絵のある鎧：描き込みの武器と前に出した腕は、鎧の上に出る', baked)
  const starterArmor = starters.find((it) => it.slot === 'armor')
  check('絵が無い鎧（初期装備）は、着せない', JOB_IDS.every((id) => { const look = buildHeroLook({ jobId: id, gear: { ...empty, armor: starterArmor } }); return !look.shows.armor && sameRuns(cellsToRuns(look.cells), plain(id, JOB_BACK_FREE_SPRITES)) }))
}
const ring = item('accessory', 'light', 'epic', 0)
const amulet = item('accessory', 'thunder', 'rare', 1, { name: '見本のお守り' })
const both = buildHeroLook({ jobId: 'swordsman', gear: { ...empty, accessory1: ring, accessory2: amulet } })
const one = buildHeroLook({ jobId: 'swordsman', gear: { ...empty, accessory2: amulet } })
check('アクセ2つで宝石が2つ、1つなら1つ', both.floats.length > one.floats.length && one.floats.length > 0 && both.shows.accessory1 && both.shows.accessory2 && !one.shows.accessory1)
check('宝石は、アクセの属性の色', colorsOf(both.floats).has(equipIconPalette('light').m) && colorsOf(both.floats).has(equipIconPalette('thunder').m))
const gemOf = (rarity, element = 'fire') => buildHeroLook({ jobId: 'swordsman', gear: { ...empty, accessory1: item('accessory', element, rarity, 0) } }).floats
const sizes = EQUIP_ICON_RARITIES.map((r) => gemOf(r).length)
check('レア度が上がるほど、宝石の光のマスが増える（コモンは光なし）', sizes.every((n, i) => i === 0 || n > sizes[i - 1]) && gemOf('common').every((c) => c.alpha == null), sizes.join(','))
check('光はレア度の色', EQUIP_ICON_RARITIES.slice(1).every((r) => gemOf(r).some((c) => c.color === RARITIES[r].color && c.alpha > 0 && c.alpha < 1)))
check('同じレア度でも、属性が違えば宝石の色が違う', JSON.stringify(gemOf('epic', 'fire')) !== JSON.stringify(gemOf('epic', 'water')))
check('宝石と光は体に重ならず、体の左側にある', JOB_IDS.every((id) => { const l = buildHeroLook({ jobId: id, gear: { ...empty, accessory1: item('accessory', 'dark', 'unique', 0), accessory2: item('accessory', 'light', 'unique', 1) } }); const body = keysOf(l.cells); return l.floats.every((g) => !body.has(`${g.x},${g.y}`) && g.x < HERO_SIZE / 2) }))
check('宝石と光のマスは重ならない', (() => { const f = buildHeroLook({ jobId: 'mage', gear: { weapon: weaponOf('tome'), armor: null, accessory1: item('accessory', 'dark', 'unique', 0), accessory2: item('accessory', 'light', 'unique', 1) } }).floats; return keysOf(f).size === f.length })())

console.log('--- 5. 階の演出に渡す四角形 ---')
check('装備を渡さない時の演出の主人公は、今までと同じ', JOB_IDS.every((id) => sameRuns(buildSceneParty({ jobId: id }).hero.runs, plain(id))))
const full = { weapon: weaponOf('sword', 'fire', 'unique', 2), armor: item('armor', 'dark', 'rare', 1), accessory1: ring, accessory2: amulet }
const party = buildSceneParty({ jobId: 'swordsman', gear: full, partner: { sprite: 'beast', element: 'fire' } })
const cover = new Set()
let overlap = false
for (const r of party.hero.runs) for (let x = r.x; x < r.x + r.width; x++) { const k = `${x},${r.y}`; if (cover.has(k)) overlap = true; cover.add(k) }
check('四角形は重ならず、色は6けたの色、幅は1以上、濃さは0〜1', !overlap && party.hero.runs.every((r) => HEX.test(r.color) && r.width >= 1 && Number.isInteger(r.x) && Number.isInteger(r.y) && (r.alpha == null || (r.alpha > 0 && r.alpha < 1))))
check('演出の主人公に、武器も宝石も入っている', party.hero.runs.some((r) => r.alpha != null) && party.hero.runs.length > plain('swordsman').length)
check('装備を付けると、演出の主人公の絵が変わる（仲間の絵は変わらない）', !sameRuns(party.hero.runs, plain('swordsman')) && sameRuns(party.partner.runs, buildSceneParty({ jobId: 'swordsman', partner: { sprite: 'beast', element: 'fire' } }).partner.runs))
check('主人公の大きさは 24 のまま（足もとの位置が変わらない）', party.hero.size === HERO_SIZE)

console.log(`\n${failCount === 0 ? '✅ 全部通った' : '❌ 失敗あり'}：${passCount} 件成功 / ${failCount} 件失敗`)
process.exit(failCount === 0 ? 0 : 1)
