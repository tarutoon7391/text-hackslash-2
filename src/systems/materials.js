// ボックスに並ぶ「重ねて持てるアイテム」（純関数。React非依存＝スモークテスト対象）
// 重ねて持てるのは素材だけ：強化の欠片（ランクごと）とスキルの書（スキルごと）。装備は1つずつ別の物
// セーブの形は今までと同じ：shards＝{ランク: 個数}、skillBooks＝{スキルID: 冊数}。ここは並べ方と呼び名だけを決める
import { PROGRESSION_CONFIG } from '../data/progressionConfig.js'
import { ALL_SKILLS_BY_ID } from '../data/skills_elemental.js'
import { shardExp, addPlusExp } from './fusionSystem.js'

// 欠片の重なり1つ
function shardStack(tier, count) {
  return {
    key: `shard:${tier}`, kind: 'shard', id: String(tier), tier: Number(tier), count,
    name: `${PROGRESSION_CONFIG.material.shardName} ランク${tier}`, label: `ランク${tier}`, unit: '個',
    exp: shardExp(tier), element: null,
  }
}

// 書の重なり1つ
function bookStack(skill, count) {
  return {
    key: `book:${skill.id}`, kind: 'book', id: skill.id, skill, count,
    name: `${skill.name}の書`, label: skill.name, unit: '冊',
    element: skill.element || null,
  }
}

// 持っている素材を、ボックスに並べる順で返す：欠片（ランクの低い順）→ 書（★の高い順 → 名前順）
// kinds：出す種類（合成のベースが武器でない時は書を出さない、など）
export function listMaterials({ shards = {}, books = {}, kinds = ['shard', 'book'] }) {
  const out = []
  if (kinds.includes('shard')) {
    for (const tier of Object.keys(shards).map(Number).filter((t) => shards[t] > 0).sort((a, b) => a - b)) {
      out.push(shardStack(tier, shards[tier]))
    }
  }
  if (kinds.includes('book')) {
    const list = Object.keys(books)
      .filter((id) => books[id] > 0 && ALL_SKILLS_BY_ID[id])
      .map((id) => bookStack(ALL_SKILLS_BY_ID[id], books[id]))
      .sort((a, b) => b.skill.star - a.skill.star || a.skill.name.localeCompare(b.skill.name, 'ja'))
    out.push(...list)
  }
  return out
}

// 使う個数を、持っている数の範囲に収める（0〜count の整数）
export function clampUse(count, n) {
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(Math.floor(count || 0), Math.floor(n)))
}

// 次の+1に届くのに必要な欠片の個数（届かない時は null）
//   item：ベース装備／tier：欠片のランク／have：その欠片を持っている数／otherExp：ほかに選んだ素材の合成経験値
export function shardsForNextPlus({ item, tier, have, otherExp = 0 }) {
  const start = addPlusExp(item, otherExp).plus
  for (let n = 1; n <= have; n++) {
    if (addPlusExp(item, otherExp + shardExp(tier) * n).plus > start) return n
  }
  return null
}
