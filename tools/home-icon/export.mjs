// ホーム画面アイコン用：ヒノコ（最初の敵）のドット絵を、色つきのマス目にしてJSONで出す
// 絵と色はゲームのデータそのまま（描き直したらアイコンも作り直せる）。使い方は make.py の先頭を参照
import { ENEMY_SPRITES, buildSpritePalette, getSpriteAccent } from '../../src/data/enemySprites.js'
import { SPECIES_BY_ID } from '../../src/data/enemySpecies.js'
import { ELEMENT_COLORS } from '../../src/data/colorPalette.js'

// アイコンにする種族（変える時はここだけ）
export const ICON_SPECIES_ID = 'ember'

const sp = SPECIES_BY_ID[ICON_SPECIES_ID]
const palette = buildSpritePalette(ELEMENT_COLORS[sp.element], { accent: getSpriteAccent(ICON_SPECIES_ID) })
const grid = ENEMY_SPRITES[ICON_SPECIES_ID].map((row) => [...row].map((ch) => (ch === '.' ? null : palette[ch] || null)))
console.log(JSON.stringify({ id: ICON_SPECIES_ID, name: sp.name, glow: ELEMENT_COLORS[sp.element], grid }))
