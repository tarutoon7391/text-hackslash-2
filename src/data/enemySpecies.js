// 敵の種族データの入口（種族と絵は属性ごとのファイル src/data/species/ に分けてある）
// ブロック内の出かた：1・2階目＝同じ敵／3階目・4階目＝それぞれ別の敵／5階目＝ボス
// 種族の id は見た目（ドット絵）のキーも兼ねる
// ステータスは「階」×「格」×「種族の型（statType）」で決まる（enemyGenerator.js。型の倍率は dungeonConfig.js の statTypes）
// 1〜3周目（1〜90階）は、枠ごとに候補2種から抽選で出る。3・4階目はたまにエリートが雑魚の代わりに出る
// 種族がいない階（91階以降）は、従来の汎用の敵（◯の魔獣／◯の守護者）が出る
import { SPECIES as FIRE, SPRITES as FIRE_SPRITES } from './species/fire.js'
import { SPECIES as WATER, SPRITES as WATER_SPRITES } from './species/water.js'
import { SPECIES as THUNDER, SPRITES as THUNDER_SPRITES } from './species/thunder.js'
import { SPECIES as EARTH, SPRITES as EARTH_SPRITES } from './species/earth.js'
import { SPECIES as LIGHT, SPRITES as LIGHT_SPRITES } from './species/light.js'
import { SPECIES as DARK, SPRITES as DARK_SPRITES } from './species/dark.js'
import { BOSS_SPRITES } from './species/bosses.js'

// 属性ごとの種族（並びは dungeonConfig の zoneRotation と同じ）
export const SPECIES_BY_ZONE = { fire: FIRE, water: WATER, thunder: THUNDER, earth: EARTH, light: LIGHT, dark: DARK }

// 絵の置き場所ごとの一覧（検査で「同じキーが2か所にないか」を見るのに使う）
export const SPRITE_SOURCES = {
  fire: FIRE_SPRITES, water: WATER_SPRITES, thunder: THUNDER_SPRITES,
  earth: EARTH_SPRITES, light: LIGHT_SPRITES, dark: DARK_SPRITES, bosses: BOSS_SPRITES,
}

// 格：雑魚／エリート／ボス
export const SPECIES_TIERS = { grunt: '雑魚', elite: 'エリート', boss: 'ボス' }

// 系統（見た目の分類。今は表示にも強さにも使っていない）
export const SPECIES_FAMILIES = {
  slime: 'スライム', beast: '獣', bird: '鳥', fish: '魚・水棲', reptile: '爬虫類', insect: '虫', plant: '植物',
  golem: 'ゴーレム', humanoid: '人型', machine: '機械', spirit: '霊・精霊', dragon: '竜', aberration: '異形',
}

// 全種族（属性の id を element として付けておく）
export const ALL_SPECIES = Object.entries(SPECIES_BY_ZONE).flatMap(([zone, list]) =>
  list.map((sp) => ({ ...sp, element: zone })))

export const SPECIES_BY_ID = Object.fromEntries(ALL_SPECIES.map((sp) => [sp.id, sp]))

// 何周目までの種族をゲームに出すか（1周＝6属性×5階＝30階）。名簿は3周目まで（144種）なので、今は3がいちばん上
export const PLAYABLE_CYCLES = 3

// 5階ブロックごとの種族（1周目の火→…→闇、2周目の火→…の順）
// zone：そのブロックの属性。cycle：何周目か
// species：そのブロックの雑魚とボス（エリート以外）。ファイルに書いた順
// elite：そのブロックのエリート（いなければ null）
export const ENEMY_SPECIES_BY_BLOCK = Array.from({ length: PLAYABLE_CYCLES }, (_, i) => i + 1).flatMap((cycle) =>
  Object.entries(SPECIES_BY_ZONE).map(([zone, list]) => {
    const inCycle = list.filter((sp) => sp.cycle === cycle)
    return {
      zone,
      cycle,
      species: inCycle.filter((sp) => sp.tier !== 'elite'),
      elite: inCycle.find((sp) => sp.tier === 'elite') || null,
    }
  }))

function blockForFloor(floor, blockSize) {
  return ENEMY_SPECIES_BY_BLOCK[Math.floor((floor - 1) / blockSize)] || null
}

// 階層→その階に出る種族の表（未定義の階は null）
// candidates：その階の枠の候補（雑魚の階は2種、ボスの階は1種。ファイルに書いた順）。この中から同じ確率で1種が出る
// elite：その階でたまに雑魚の代わりに出るエリート（出ない階は null）
// 実際の抽選は enemyGenerator.js の rollSpeciesForFloor、エリートの出る確率は dungeonConfig.js の spawn.eliteChance
export function getSpawnTableForFloor(floor, blockSize = 5) {
  const block = blockForFloor(floor, blockSize)
  if (!block) return null
  const inBlock = ((floor - 1) % blockSize) + 1
  const candidates = block.species.filter((sp) => sp.floors.includes(inBlock))
  if (candidates.length === 0) return null
  const elite = block.elite && block.elite.floors.includes(inBlock) ? block.elite : null
  return { candidates, elite }
}

// 階層→その階の枠の1番目の候補（未定義の階は null）。抽選はしない
// 実際に出る敵は抽選で決まる（getSpawnTableForFloor と enemyGenerator.js）。これは一覧やテストで「その階の代表」を見るための物
export function getSpeciesForFloor(floor, blockSize = 5) {
  return getSpawnTableForFloor(floor, blockSize)?.candidates[0] || null
}

// ===== 見た目 =====
// 文字の意味は enemySprites.js の SPRITE_KEYS を参照
export const SPECIES_SPRITES = Object.assign({}, ...Object.values(SPRITE_SOURCES))
