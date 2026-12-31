// 戦闘に勝った時に、戦闘画面のテキストで伝える内容を作る（純関数）
// 前は勝つたびに別の結果画面を出していたが、邪魔なのでやめて、戦闘のテキストにそのまま流すことにした
// - 毎回出るのは「経験値」「欠片」の2行だけ。ほか（レベルアップ・装備・スキルの書・図鑑・仲間）は、起きた時だけ1行ずつ足す
// - 残りHPは戦闘画面のパネルに出ているので書かない。拾った装備の細かい中身は「装備」タブで見る
// 1行の形：{ text, kind, color? }（kind は styles.css の .log-◯◯。color は文字色を決め打ちしたい時だけ）
import { RARITIES } from '../data/rarities.js'
import { WEAPON_TYPES } from '../data/weaponTypes.js'
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { DUNGEON_CONFIG } from '../data/dungeonConfig.js'
import { getElementLabel } from '../data/elements.js'
import { ALL_SKILLS_BY_ID } from '../data/skills_elemental.js'
import { equipName } from '../data/equipIcons.js'

// 拾った装備のひとこと（上がるステータスと、スキル・エンチャントの数）
function itemSummary(item) {
  const parts = []
  if (item.slot === 'weapon') parts.push(`ATK+${item.atk}`)
  if (item.slot === 'armor') parts.push(`DEF+${item.def}`, `HP+${item.hp}`)
  if (item.slot === 'accessory') parts.push(`HP+${item.hp}`, `MP+${item.mp}`)
  if (item.skills?.length) parts.push(`スキル${item.skills.length}`)
  if (item.enchants?.length) parts.push(`エンチャント${item.enchants.length}`)
  return parts.join('・')
}

// 勝った時に流す行を順番に作る（「◯◯を倒した！勝利！」は戦闘エンジンが先に書いている）
//   ally：連れている仲間の経験値結果 {name, levelBefore, levelAfter}（いなければ null）
//   checkpoint：新しく出発できるようになった階（ボスを初めて倒した時だけ）
//   joinOffer：起き上がって仲間になりたそうにしているモンスター（いなければ null）／boxFull：仲間が満員か
export function buildWinLines({
  jobName, exp, levelBefore, levelAfter, ally = null, shards = null, item = null, book = null,
  variant = null, bestiaryNew = null, checkpoint = null, joinOffer = null, boxFull = false,
}) {
  const lines = []
  const add = (text, kind = 'system', color) => lines.push(color ? { text, kind, color } : { text, kind })

  const variantDef = DUNGEON_CONFIG.variants[variant]
  if (variantDef) add(`${variantDef.tag}だったので、経験値とドロップが多い！`, 'loot')

  add(`${jobName}${ally ? ` と ${ally.name}` : ''} は経験値を ${exp} 手に入れた`)
  if (levelAfter > levelBefore) add(`⬆ ${jobName} は Lv${levelAfter} に上がった！`, 'loot')
  if (ally && ally.levelAfter > ally.levelBefore) add(`⬆ ${ally.name} は Lv${ally.levelAfter} に上がった！`, 'loot')

  if (shards) add(`🔷 ${PROGRESSION_CONFIG.material.shardName}（ランク${shards.tier}）を ${shards.count}個 拾った`)
  const skill = ALL_SKILLS_BY_ID[book]
  if (skill) add(`📜 ${skill.name}の書（${'★'.repeat(skill.star)}・${getElementLabel(skill.element)}）を拾った！`, 'loot')
  if (item) {
    const icon = item.slot === 'weapon' ? WEAPON_TYPES[item.weaponType].icon : item.icon
    const rarity = RARITIES[item.rarity]
    add(`${icon} ${equipName(item)}（${rarity.name}）を拾った！ ${itemSummary(item)}`, 'loot', rarity.color)
  }
  if (checkpoint) add(`🏰 次から ${checkpoint}階 からも出発できるようになった！`, 'loot')
  if (bestiaryNew) add(`📕 ${bestiaryNew.name} を図鑑に登録した！`)

  if (joinOffer) {
    const tag = DUNGEON_CONFIG.variants[joinOffer.variant]?.tag
    add(`なんと ${tag ? `${tag}の ` : ''}${joinOffer.name} が起き上がり、仲間になりたそうにこちらを見ている！`, 'join')
    if (boxFull) {
      add('でも仲間が満員で連れていけない…（拠点の「仲間」で別れると空きができる）', 'join')
    } else {
      const st = joinOffer.stats
      add(`HP${st.hp}／ATK${st.atk}／DEF${st.def}／SPD${st.spd}`, 'join')
    }
  }
  return lines
}

// 「仲間にする／見送る」の返事のあとに流す1行
export function joinAnswerLine(name, accept) {
  return { text: accept ? `🤝 ${name} が仲間になった！` : `${name} は寂しそうに去っていった…`, kind: 'join' }
}
