// 敵のドット絵の自動検査：npm run check:sprites
// 見るもの：絵の形式（大きさ・文字）／絵のルール（docs/enemy-art/RULES.md）／種族データと名簿の食い違い
// 使い方：
//   node tools/enemy-art/check.js            エラーがあれば終了コード1
//   node tools/enemy-art/check.js --strict   警告も止める（量産の束を出す前はこちら）
//   node tools/enemy-art/check.js --all      既存の絵の参考表示と例外も全部出す
//   node tools/enemy-art/check.js --only id  その絵だけ詳しく出す
import { analyzeSprite } from './lib/analyze.js'
import { checkSprite, checkSimilarity } from './lib/rules.js'
import { collectGameSprites, collectSampleSprites, checkRoster, checkGameData, checkIdleFrames, idleProgress, rosterProgress } from './lib/collect.js'

// 検査をまとめて実行する（テストからも呼ぶ）
export function runCheck() {
  const game = collectGameSprites()
  const samples = collectSampleSprites()
  const findings = [
    ...checkRoster(),
    ...checkGameData(),
    ...checkIdleFrames(),
    ...[...game, ...samples].flatMap((s) => checkSprite(s)),
    // 似すぎ：ゲームの絵どうし、見本とゲームの絵
    ...checkSimilarity(game),
    ...samples.flatMap((s) => checkSimilarity([s, ...game.filter((g) => !s.key.endsWith(`:${g.key}`))]).filter((f) => f.key.startsWith(s.key))),
  ]
  return { game, samples, findings, progress: rosterProgress(), idle: idleProgress() }
}

const MARK = { error: '✖', warn: '⚠', note: '・' }

function main() {
  const args = process.argv.slice(2)
  const strict = args.includes('--strict')
  const showAll = args.includes('--all')
  const onlyIndex = args.indexOf('--only')
  const only = onlyIndex >= 0 ? args[onlyIndex + 1] : null

  const { game, samples, findings, progress, idle } = runCheck()
  const count = (level) => findings.filter((f) => f.level === level).length
  const sizeCount = (n) => game.filter((s) => s.rows.length === n).length

  console.log('====== 敵のドット絵の検査 ======')
  console.log(`ゲームの絵 ${game.length}枚（16×16：${sizeCount(16)}枚／24×24：${sizeCount(24)}枚）＋仕様の見本 ${samples.length}枚`)
  console.log(`名簿 ${progress.total}種のうち絵あり ${progress.drawn}種（うちボス16×16のまま ${progress.bossAt16}体）。これから描く絵は ${progress.remaining}枚`)
  console.log(`待機アニメ（2コマ目）${idle.total}体。今ゲームで動いている物 ${idle.active}体${idle.stale.length ? `／1コマ目が描き直されて止まっている物：${idle.stale.join('、')}` : ''}`)
  console.log(`✖ エラー ${count('error')}件／⚠ 警告 ${count('warn')}件／・参考（既存の絵・例外） ${count('note')}件`)

  if (only) {
    const sprite = [...game, ...samples].find((s) => s.key === only || s.key === `見本:${only}`)
    if (!sprite) {
      console.log(`\n「${only}」という絵はない`)
      process.exit(1)
    }
    const a = analyzeSprite(sprite.rows)
    console.log(`\n[${sprite.key}] ${sprite.name}`)
    console.log(sprite.rows.map((r, i) => `  ${String(i + 1).padStart(2)} ${r}`).join('\n'))
    console.log(`  大きさ ${a.size}×${a.size}／絵の外形 ${a.bbox.width}×${a.bbox.height}マス／塗り ${Math.round(a.fillRatio * 100)}%／下端 ${a.bottomRow + 1}行目／1マスだけの点 ${a.singles.length}個`)
    const mine = findings.filter((f) => f.key === sprite.key || f.key.split('/').includes(sprite.key))
    console.log(mine.length ? mine.map((f) => `  ${MARK[f.level]} ${f.rule}：${f.message}`).join('\n') : '  指摘なし')
    process.exit(mine.some((f) => f.level === 'error') ? 1 : 0)
  }

  const shown = findings.filter((f) => showAll || f.level !== 'note')
  if (shown.length) {
    console.log('')
    for (const f of shown) console.log(`${MARK[f.level]} [${f.key}] ${f.rule}：${f.message}`)
  }
  if (!showAll && count('note')) console.log('\n（参考の中身は --all で表示）')

  const failed = count('error') > 0 || (strict && count('warn') > 0)
  console.log(failed ? '\n結果：NG（上の指摘を直す）' : '\n結果：OK')
  process.exit(failed ? 1 : 0)
}

// 直接実行された時だけ結果を表示する（テストから import した時は何もしない）
if (import.meta.url === `file://${process.argv[1]}`) main()
