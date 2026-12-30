// ホーム画面アイコンのスモークテスト：node test/home-icon-smoke.js で実行
// 1. index.html がアイコン・マニフェスト・短い名前を指している
// 2. 指している画像が public/ にあって、大きさが合っている（正方形のPNG・透明なし）
// 3. マニフェストの中身（名前・色・アイコン）
// ※public/ の中身はビルドで dist/ の直下にコピーされ、server.js がそのまま配る

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(root, p))

let passCount = 0
let failCount = 0

function check(label, cond, detail = '') {
  if (cond) {
    passCount++
    console.log(`  ✅ ${label}`)
  } else {
    failCount++
    console.log(`  ❌ ${label} ${detail}`)
  }
}

// PNGの先頭（IHDR）から幅・高さ・色の種類を読む。colorType 2＝RGB（透明なし）
function pngInfo(file) {
  const full = path.join(root, 'public', file)
  if (!fs.existsSync(full)) return null
  const buf = fs.readFileSync(full)
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  if (!isPng) return null
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colorType: buf[25] }
}

// ============================================================
console.log('====== 1. index.html の指定 ======')
const html = read('index.html').toString('utf8')
const touchHref = html.match(/<link rel="apple-touch-icon" href="\/([^"]+)"/)?.[1]
const manifestHref = html.match(/<link rel="manifest" href="\/([^"]+)"/)?.[1]
const shortTitle = html.match(/<meta name="apple-mobile-web-app-title" content="([^"]+)"/)?.[1]
check('iPhone用のアイコンを指している', !!touchHref)
check('マニフェストを指している', !!manifestHref)
check('ホーム画面用の短い名前がある（全角6文字以内）', !!shortTitle && [...shortTitle].length <= 6, `実際: ${shortTitle}`)

// ============================================================
console.log('====== 2. 画像 ======')
const touch = touchHref ? pngInfo(touchHref) : null
check('iPhone用のアイコンは180×180のPNG', touch?.width === 180 && touch?.height === 180, JSON.stringify(touch))
check('iPhone用のアイコンに透明が無い（透明だと端末が黒く塗る）', touch?.colorType === 2, JSON.stringify(touch))

// ============================================================
console.log('====== 3. マニフェスト ======')
let manifest = null
try {
  manifest = JSON.parse(read(`public/${manifestHref}`).toString('utf8'))
} catch (e) {
  check('マニフェストがJSONとして読める', false, String(e))
}
if (manifest) {
  check('名前と短い名前がある', !!manifest.name && !!manifest.short_name)
  check('短い名前は index.html と同じ', manifest.short_name === shortTitle, `${manifest.short_name} / ${shortTitle}`)
  const themeColor = html.match(/<meta name="theme-color" content="([^"]+)"/)?.[1]
  check('色は index.html の theme-color と同じ', manifest.theme_color === themeColor && manifest.background_color === themeColor)
  check('開き方（display）は指定しない（今の開き方を変えない）', manifest.display === undefined)
  const icons = manifest.icons || []
  check('アイコンは192と512がある', ['192x192', '512x512'].every((s) => icons.some((ic) => ic.sizes === s && ic.purpose === 'any')))
  check('切り抜き用（maskable）のアイコンがある', icons.some((ic) => ic.purpose === 'maskable'))
  for (const ic of icons) {
    const info = pngInfo(ic.src.replace(/^\//, ''))
    const [w, h] = ic.sizes.split('x').map(Number)
    check(`${ic.src} がある・大きさが ${ic.sizes}`, info?.width === w && info?.height === h, JSON.stringify(info))
  }
}

// ============================================================
console.log('====== 4. ホーム画面から開いた時の一番上（iOS 26 以降のぼかしよけ） ======')
{
  const css = read('src/styles.css').toString('utf8')
  const bar = css.match(/\.home-app #top-edge \{([^}]*)\}/)?.[1] || ''
  const others = [...css.replace(bar, '').matchAll(/z-index: (\d+)/g)].map((m) => Number(m[1]))
  check('ステータスバーを透けさせる指定（black-translucent）を使っていない', !/content="black-translucent"/.test(html))
  check('帯は最初からHTMLにあり、#root の外にある', /<div id="top-edge"[^>]*><\/div>\s*<div id="root">/.test(html))
  check('帯は固定・横いっぱい・不透明', /position: fixed/.test(bar) && /top: 0/.test(bar) && /left: 0/.test(bar) && /right: 0/.test(bar) && /background-color: #[0-9a-f]{6};/.test(bar) && !/gradient|backdrop|opacity/.test(bar))
  check('帯の高さは10pxより大きい', Number(css.match(/--top-edge: max\(env\(safe-area-inset-top\), (\d+)px\)/)?.[1]) > 10)
  check('帯はほかの何よりも手前', others.length > 0 && others.every((z) => Number(bar.match(/z-index: (\d+)/)?.[1]) > z))
  check('画面全体の横線（走査線）は無い', !/body::after|repeating-linear-gradient/.test(css))
  check('中身は帯のぶん下げる', /\.home-app #root \{ padding-top: var\(--top-edge\); \}/.test(css))
  check('ふだん（ブラウザ・Android）は帯を出さない', /#top-edge \{ display: none; \}/.test(css) && html.includes('navigator.standalone === true'))
}

// ============================================================
console.log('====== 5. ホーム画面から開いた時だけ、拡大縮小を止める ======')
{
  const css = read('src/styles.css').toString('utf8')
  const script = html.match(/<script>\s*(if \(window\.navigator\.standalone[\s\S]*?)<\/script>/)?.[1] || ''
  // index.html の script を、ホーム画面から開いた時とブラウザの時の両方で動かしてみる
  const open = (standalone) => {
    const before = html.match(/<meta name="viewport" content="([^"]*)"/)[1]
    const page = { viewport: before, before, classes: [], handlers: {} }
    const document = {
      documentElement: { classList: { add: (c) => page.classes.push(c) } },
      querySelector: (q) => (q === 'meta[name="viewport"]' ? { setAttribute: (_, v) => { page.viewport = v } } : null),
      addEventListener: (name, fn, opt) => { page.handlers[name] = { fn, opt } },
    }
    new Function('window', 'document', script)({ navigator: { standalone } }, document)
    return page
  }
  const home = open(true)
  const web = open(undefined)
  check('ホーム画面：viewport で拡大縮小を止め、safe-area の指定は残る',
    /maximum-scale=1\.0/.test(home.viewport) && /user-scalable=no/.test(home.viewport) && /viewport-fit=cover/.test(home.viewport) && /width=device-width/.test(home.viewport))
  check('ホーム画面：つまむ動きを取り消す', ['gesturestart', 'gesturechange', 'gestureend'].every((n) => {
    let stopped = false
    home.handlers[n]?.fn({ preventDefault: () => { stopped = true } })
    return stopped && home.handlers[n].opt.passive === false
  }))
  check('ホーム画面：指でのスクロールは残す', /html\.home-app, html\.home-app \* \{ touch-action: pan-x pan-y; \}/.test(css))
  check('ブラウザ：何も変えない', web.viewport === web.before && !/user-scalable|maximum-scale/.test(web.before) && web.classes.length === 0 && Object.keys(web.handlers).length === 0)
}

console.log(`\n結果: ${passCount} 件成功 / ${failCount} 件失敗`)
if (failCount > 0) process.exit(1)
