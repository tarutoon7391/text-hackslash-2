// 昼と夜の切り替えのテスト：node test/sky-smoke.js
import fs from 'node:fs'
import vm from 'node:vm'

let pass = 0
let fail = 0
const check = (name, ok, detail = '') => {
  if (ok) pass++
  else fail++
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${ok || !detail ? '' : ` — ${detail}`}`)
}
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const html = read('index.html')
const css = read('src/styles.css')

// index.html のスクリプトを、にせの時計で動かす
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('data-sky'))
function open(hour, search = '') {
  const clock = { hour }
  const attrs = {}
  const meta = { content: '#060a1c' }
  const run = { timers: [], events: {} }
  class FakeDate { getHours() { return clock.hour } }
  const on = (type, fn) => { run.events[type] = fn }
  vm.runInNewContext(script, {
    Date: FakeDate,
    location: { search },
    setInterval: (fn, ms) => run.timers.push({ fn, ms }),
    window: { addEventListener: on },
    document: {
      addEventListener: on,
      documentElement: { getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v } },
      querySelector: () => ({ setAttribute: (k, v) => { meta[k] = v } }),
    },
  })
  return { clock, meta, run, sky: () => attrs['data-sky'] }
}

console.log('====== 1. 時計で切り替わる ======')
const want = (h) => (h >= 6 && h < 18 ? 'day' : 'night')
const wrong = Array.from({ length: 24 }, (_, h) => h).filter((h) => open(h).sky() !== want(h))
check('0時〜23時の全部で、6時〜17時台が昼・ほかが夜', wrong.length === 0, `違う時刻: ${wrong}`)
{
  const g = open(17)
  g.clock.hour = 18
  g.run.timers.forEach((t) => t.fn())
  check('開いたまま18時になると夜になる', g.sky() === 'night' && g.meta.content === '#060a1c')
  g.clock.hour = 6
  g.run.events.visibilitychange()
  check('ほかのアプリから戻った時にも時計を見る', g.sky() === 'day' && g.meta.content === '#2f74b8')
  check('時計を見る間かくは1分以内', g.run.timers.length === 1 && g.run.timers[0].ms <= 60000)
}
check('?sky=day / ?sky=night で固定できる', open(0, '?sky=day').sky() === 'day' && open(12, '?a=1&sky=night').sky() === 'night')
check('ほかの値は無視して時計に合わせる', open(12, '?sky=evening').sky() === 'day')
check('ゲーム本体より先に印を付ける', html.indexOf('data-sky') < html.indexOf('/src/main.jsx'))

console.log('====== 2. 昼と夜の色がそろっている ======')
const block = (start) => { const i = css.indexOf(`\n${start} {`); return css.slice(i, css.indexOf('\n}\n', i)) }
const names = (b) => new Set([...b.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]))
const night = names(block(':root'))
const day = names(block("html[data-sky='day']"))
const missing = [...night].filter((n) => !day.has(n))
check(`夜の色 ${night.size} 個の全部に、昼の色がある`, night.size > 30 && missing.length === 0, missing.join(' '))
check('昼だけにある色は無い', [...day].every((n) => night.has(n)))
const used = new Set([...css.matchAll(/var\((--(?:img-)?[a-z0-9-]+)/g)].map((m) => m[1]))
check('決めた色はどれも使っている', [...night].every((n) => used.has(n)), [...night].filter((n) => !used.has(n)).join(' '))
const value = (b, n) => b.match(new RegExp(`${n}: (#[0-9a-f]{6})`))?.[1]
const top = { night: value(block(':root'), '--bg'), day: value(block("html[data-sky='day']"), '--bg') }
check('一番上の色が、空・iPhoneの帯・index.html でそろっている',
  html.includes(`day: '${top.day}', night: '${top.night}'`) && html.includes(`name="theme-color" content="${top.night}"`)
  && css.includes(`#top-edge { background-color: ${top.day}; }`) && /\.home-app #top-edge \{[^}]*background-color: #060a1c;/.test(css))
for (const b of [block(':root'), block("html[data-sky='day']")]) {
  const lost = [...b.matchAll(/url\('\.\/(assets\/[^']+)'\)/g)].map((m) => m[1]).filter((f) => !fs.existsSync(new URL(`../src/${f}`, import.meta.url)))
  check('使っている絵がぜんぶある', lost.length === 0, lost.join(' '))
}

// タブごとの背景（装備＝camp、図鑑＝case、辞典＝shelf）：iPhoneの帯の色も、その背景の一番上の色にする
for (const [label, b, head] of [['夜', block(':root'), '.home-app'], ['昼', block("html[data-sky='day']"), ".home-app[data-sky='day']"]]) {
  const off = ['camp', 'case', 'shelf'].filter((n) => {
    const rule = css.split('\n').find((l) => l.startsWith(`${head}:has(.scene-${n})`))
    return !rule || !rule.includes('#top-edge') || rule.match(/background-color: (#[0-9a-f]{6});/)?.[1] !== value(b, `--${n}-top`)
  })
  check(`${label}：タブごとの背景で、帯の色がそろっている`, off.length === 0, off.join(' '))
}
for (const [page, name] of [['EquipmentScreen', 'camp'], ['BestiaryScreen', 'case'], ['GlossaryDictionary', 'shelf']]) check(`${page} に背景 ${name} が付いている`, read(`src/pages/${page}.jsx`).includes(`scene-${name}`))

console.log('====== 3. 文字の読みやすさ（コントラスト） ======')
const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
for (const [label, b] of [['夜', block(':root')], ['昼', block("html[data-sky='day']")]]) {
  const low = []
  for (const bg of ['--panel', '--panel2', '--inset', '--nav', '--button', '--bg']) {
    for (const fg of ['--text', ...(bg === '--button' || bg === '--bg' ? [] : ['--muted'])]) {
      const c = contrast(value(b, fg), value(b, bg))
      if (c < 4.5) low.push(`${fg}/${bg}=${c.toFixed(1)}`)
    }
  }
  // 野営地の空の上には文字が直接のる
  const sky = b.match(/--camp:[\s\S]*?linear-gradient\((#[^)]*)\);/)[1].match(/#[0-9a-f]{6}/g)
  for (const bg of [...sky, ...['--camp-top', '--case-top', '--shelf-top'].map((n) => value(b, n))]) {
    const c = contrast(value(b, '--text'), bg)
    if (c < 4.5) low.push(`--text/${bg}=${c.toFixed(1)}`)
  }
  check(`${label}：文字と地の差が 4.5 以上`, low.length === 0, low.join(' '))
}

console.log(`\n結果: ${pass} 件成功 / ${fail} 件失敗`)
if (fail > 0) process.exit(1)
