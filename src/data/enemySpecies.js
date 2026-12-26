// 敵の種族データの入口（種族と絵は属性ごとのファイル src/data/species/ に分けてある）
// ブロック内の出かた：1・2階目＝同じ敵／3階目・4階目＝それぞれ別の敵／5階目＝ボス
// 種族の id は見た目（ドット絵）のキーも兼ねる
// ステータスは今のところ種族で変えていない（階層で決まる。enemyGenerator.js）
// 今ゲームに出るのは1・2周目（1〜60階）の、各枠の1番目とボス。種族がいない階（61階以降）は、従来の汎用の敵（◯の魔獣／◯の守護者）が出る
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

// 格：雑魚／エリート／ボス（エリートはまだゲームに出していない）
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

// 何周目までの種族をゲームに出すか（1周＝6属性×5階＝30階）。3周目の絵はそろっている。3にすると61〜90階に3周目が出る
export const PLAYABLE_CYCLES = 2

// 5階ブロックごとの種族（1周目の火→…→闇、2周目の火→…の順）
// zone：そのブロックの属性。cycle：何周目か。species：そのブロックに出る種族（エリートはまだ出さない）
// 各枠（1・2階目／3階目／4階目）に候補が2種いる時は、ファイルで先に書いた1番目だけが出る（抽選はまだ無い）
export const ENEMY_SPECIES_BY_BLOCK = Array.from({ length: PLAYABLE_CYCLES }, (_, i) => i + 1).flatMap((cycle) =>
  Object.entries(SPECIES_BY_ZONE).map(([zone, list]) => ({
    zone,
    cycle,
    species: list.filter((sp) => sp.cycle === cycle && sp.tier !== 'elite'),
  })))

// 階層→種族（未定義の階はnull）
export function getSpeciesForFloor(floor, blockSize = 5) {
  const block = ENEMY_SPECIES_BY_BLOCK[Math.floor((floor - 1) / blockSize)]
  if (!block) return null
  const inBlock = ((floor - 1) % blockSize) + 1
  return block.species.find((sp) => sp.floors.includes(inBlock)) || null
}

// ===== 見た目 =====
// 文字の意味は enemySprites.js の SPRITE_KEYS を参照
export const SPECIES_SPRITES = Object.assign({}, ...Object.values(SPRITE_SOURCES))
