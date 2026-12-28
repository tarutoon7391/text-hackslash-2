// 進化した絵のスモークテスト：node test/evolved-art-smoke.js で実行（React不要）
// 1. 126種ぶん、第2・第3形態がそろっている
// 2. 絵のルールを守っている（エラー0。警告は一覧で出すだけ）
// 3. 絵の取り出し（無い時は元の絵に戻る）
// 4. 検査が効くこと（わざと悪い絵を渡して、止まるかを見る）
import { ALL_SPECIES } from '../src/data/enemySpecies.js'
import { ENEMY_SPRITES, buildSpritePalette, buildSparkles, buildSpriteRuns, getSpriteAccent } from '../src/data/enemySprites.js'
import { EVOLVED_SPRITES, FORM_GRID, MAX_FORM, getEvolvedAccent, getEvolvedSprite } from '../src/data/evolvedSprites.js'
import { ELEMENT_COLORS } from '../src/data/colorPalette.js'
import { checkAllEvolved, checkEvolvedSprite } from '../tools/enemy-art/lib/evolved.js'

let passCount = 0
let failCount = 0
function check(label, cond, detail = '') {
  if (cond) { passCount++; console.log(`  ✅ ${label}`) } else { failCount++; console.log(`  ❌ ${label} ${detail}`) }
}

console.log('====== 1. 絵がそろっている ======')
{
  const recruitable = ALL_SPECIES.filter((sp) => sp.tier !== 'boss')
  check('対象はボス以外の126種', recruitable.length === 126)
  check('126種ぜんぶに第2・第3形態がある', recruitable.every((sp) => getEvolvedSprite(sp.id, 2) && getEvolvedSprite(sp.id, 3)))
  check('余計な絵は無い（126種ちょうど）', Object.keys(EVOLVED_SPRITES).length === 126)
  check('大きさは 16 → 18 → 20', MAX_FORM === 3 && FORM_GRID[1] === 16 && FORM_GRID[2] === 18 && FORM_GRID[3] === 20)
}

console.log('\n====== 2. 絵のルール ======')
{
  const { findings, count } = checkAllEvolved()
  const errors = findings.filter((f) => f.level === 'error')
  const warns = findings.filter((f) => f.level === 'warn')
  check('252枚を見ている', count === 252, String(count))
  check('エラーなし', errors.length === 0, errors.map((f) => `[${f.key}] ${f.message}`).join(' / '))
  console.log(`  ・目で見て良しとした注意 ${warns.length}件：${warns.map((f) => `${f.key} ${f.message}`).join('／')}`)
}

console.log('\n====== 3. 絵の取り出し ======')
{
  check('第1形態は null（元の絵を使う）', getEvolvedSprite('ember', 1) === null)
  check('ボス・汎用の敵・知らないキー・キー無しは null', ['flameDjinn', 'beast', 'nothing', 'toString', null, undefined].every((k) => getEvolvedSprite(k, 2) === null))
  check('知らない形態は null', getEvolvedSprite('ember', 4) === null && getEvolvedSprite('ember', 'accent') === null && getEvolvedSprite('ember', undefined) === null)
  check('進化用の副色は、元に副色が無い種族だけ', Object.keys(EVOLVED_SPRITES).every((id) => !getEvolvedAccent(id) || !getSpriteAccent(id)))
  const colored = Object.entries(EVOLVED_SPRITES).every(([id, entry]) => {
    const sp = ALL_SPECIES.find((s) => s.id === id)
    return [null, 'elder', 'rare'].every((variant) => {
      const palette = buildSpritePalette(ELEMENT_COLORS[sp.element], { accent: getSpriteAccent(id) || getEvolvedAccent(id), variant })
      return [2, 3].every((f) => buildSpriteRuns(entry[f]).every((r) => /^#[0-9a-f]{6}$/i.test(palette[r.ch])))
    })
  })
  check('全部の絵に、通常・上位種・レア個体の色が付く', colored)
  check('レア個体のきらめきが絵の中に収まる', Object.values(EVOLVED_SPRITES).every((e) => [2, 3].every((f) => buildSparkles(e[f], 'rare').every((s) => s.x > 0 && s.y > 0 && s.x < FORM_GRID[f] - 1 && s.y < FORM_GRID[f] - 1))))
  check('元の絵は変わっていない（16×16のまま）', Object.keys(EVOLVED_SPRITES).every((id) => ENEMY_SPRITES[id].length === 16))
}

console.log('\n====== 4. 検査が効く ======')
{
  const good = EVOLVED_SPRITES.ember[2]
  const levels = (rows, extra = {}) => checkEvolvedSprite({ id: 'x', form: 2, rows, ...extra }).filter((f) => f.level === 'error').length
  check('良い絵はエラー0', levels(good) === 0)
  check('大きさ違いで止まる', levels(EVOLVED_SPRITES.ember[3]) === 1)
  check('使えない文字で止まる', levels(good.map((r, i) => (i === 9 ? r.replace('y', 'z') : r))) > 0)
  check('輪郭の抜けで止まる', levels(good.map((r, i) => (i === 7 ? r.replace('o', 'm') : r))) > 0)
  check('はぐれドットで止まる', levels(good.map((r, i) => (i === 0 ? `o${r.slice(1)}` : r))) > 0)
  check('副色なしで M を使うと止まる', levels(good.map((r, i) => (i === 7 ? r.replace('m', 'M') : r))) > 0)
}

console.log('\n====== 結果 ======')
console.log(`✅ ${passCount}件成功 / ❌ ${failCount}件失敗`)
if (failCount > 0) process.exit(1)
