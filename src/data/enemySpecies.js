// 敵の種族データの入口（種族と絵は属性ごとのファイル src/data/species/ に分けてある）
// ブロック内の出かた：1・2階目＝同じ敵／3階目・4階目＝それぞれ別の敵／5階目＝ボス
// 種族の id は見た目（ドット絵）のキーも兼ねる
// ステータスは今のところ種族で変えていない（階層で決まる。enemyGenerator.js）
// 今ゲームに出るのは1周目（cycle: 1）の種族だけ（2周目は絵と種族データだけ先に入れてある）。種族がいない階は、従来の汎用の敵（◯の魔獣／◯の守護者）が出る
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

// zone：そのブロックの属性。species：そのブロックに出る1周目の種族
export const ENEMY_SPECIES_BY_BLOCK = Object.entries(SPECIES_BY_ZONE).map(([zone, list]) => ({
  zone,
  species: list.filter((sp) => sp.cycle === 1 && sp.tier !== 'elite'),
}))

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
