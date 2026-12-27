// 名簿（roster.js）を読みやすい表にして docs/enemy-art/roster.md に書き出す：npm run roster
// roster.md は手で直さない（直すのは roster.js。そのあとこのコマンドで作り直す）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ELEMENTS } from '../../src/data/elements.js'
import { ENEMY_SPRITES } from '../../src/data/enemySprites.js'
import { SPECIES_FAMILIES, SPECIES_TIERS } from '../../src/data/enemySpecies.js'
import { ROSTER, ZONE_ORDER, CYCLE_COUNT, CYCLE_THEMES, STAT_TYPES, STANCES } from './roster.js'
import { rosterProgress } from './lib/collect.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SLOT_LABEL = { elite: 'エリート', boss: 'ボス' }

function artStatus(entry) {
  const rows = ENEMY_SPRITES[entry.id]
  if (!rows) return 'これから'
  if (entry.tier === 'boss' && rows.length === 16) return 'あり（16×16。24×24に描き直す）'
  return 'あり'
}

// 属性1つ・1周ぶんの表（Markdown）。Claude Doc に貼る時にも使う
export function rosterTable(element, cycle) {
  const rows = ROSTER.filter((e) => e.element === element && e.cycle === cycle)
  const lines = ['| 枠 | 名前 | 階 | 系統 | 型 | 見た目のひとこと | 絵 |', '| --- | --- | --- | --- | --- | --- | --- |']
  for (const e of rows) {
    const floors = e.floors.length > 1 ? `${e.floors[0]}・${e.floors[e.floors.length - 1]}` : `${e.floors[0]}`
    const stance = e.stance === 'float' ? '（浮いている）' : ''
    lines.push(`| ${SLOT_LABEL[e.slot] || e.slot} | ${e.name} | ${floors} | ${SPECIES_FAMILIES[e.family]} | ${STAT_TYPES[e.statType].name} | ${e.look}${stance} | ${artStatus(e)} |`)
  }
  return lines.join('\n')
}

export function buildRosterMarkdown() {
  const p = rosterProgress()
  const out = []
  out.push('# 敵144種の名簿')
  out.push('')
  out.push('このファイルは `tools/enemy-art/roster.js` から `npm run roster` で作っている。直す時は roster.js を直して作り直す。')
  out.push('')
  out.push(`名簿 ${p.total}種のうち、絵があるのは ${p.drawn}種（うちボス ${p.bossAt16}体は16×16のまま）。これから描く絵は ${p.remaining}枚。`)
  out.push('')
  out.push('- 枠 a・b・c は雑魚。a はブロックの1・2階目、b は3階目、c は4階目に出る。各枠に2種いて、戦うたびにどちらかが同じ確率で出る')
  out.push('- エリートは3・4階目でたまに雑魚の代わりに出る（確率は src/data/dungeonConfig.js の spawn.eliteChance）')
  out.push(`- 型：${Object.values(STAT_TYPES).map((t) => `${t.name}＝${t.note}`).join('／')}。同じ階・同じ格でも型で強さの出方が変わる（倍率は src/data/dungeonConfig.js の statTypes）`)
  out.push(`- 立ち方：${STANCES.ground}絵は下端を揃える。${STANCES.float}絵は表の「見た目」に（浮いている）と書いてある`)
  out.push('')
  for (const element of ZONE_ORDER) {
    out.push(`## ${ELEMENTS[element].name}`)
    out.push('')
    for (let cycle = 1; cycle <= CYCLE_COUNT; cycle++) {
      const first = ROSTER.find((e) => e.element === element && e.cycle === cycle).floors[0]
      out.push(`### ${ELEMENTS[element].name}・${cycle}周目（${first}〜${first + 4}階）：${CYCLE_THEMES[cycle]}`)
      out.push('')
      out.push(rosterTable(element, cycle))
      out.push('')
    }
  }
  out.push('## id の一覧')
  out.push('')
  out.push('id は絵のキーも兼ねる。既存20種の id は仲間の保存データが使っているので変えない。')
  out.push('')
  out.push('| 名前 | id | 属性 | 周 | 格 |')
  out.push('| --- | --- | --- | --- | --- |')
  for (const e of ROSTER) out.push(`| ${e.name} | \`${e.id}\` | ${ELEMENTS[e.element].name} | ${e.cycle} | ${SPECIES_TIERS[e.tier]} |`)
  out.push('')
  return out.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = path.join(ROOT, 'docs/enemy-art/roster.md')
  fs.writeFileSync(file, buildRosterMarkdown())
  console.log(`書き出した：${path.relative(ROOT, file)}`)
}
