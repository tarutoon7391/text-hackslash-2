# ホーム画面アイコンを作る（public/ にPNGを書き出す）
# 使い方（リポジトリの直下で。Python の Pillow が要る）：
#   node tools/home-icon/export.mjs > /tmp/home-icon.json && python3 tools/home-icon/make.py /tmp/home-icon.json public
# 絵：黒地＋走査線（ゲームのターミナル風の見た目）の上に、ヒノコのドット絵をそのまま大きく置く
# 大きさごとに「1マス＝整数ピクセル」で描くので、縮小でぼやけない
import json, sys
from PIL import Image, ImageDraw, ImageFilter

art = json.load(open(sys.argv[1])); out = sys.argv[2]
BG = (10, 10, 10)           # styles.css の --bg と同じ
LINE = (13, 17, 14)         # 走査線（ほんの少し明るい）
FRAME = (12, 107, 38)       # 四隅のカギ形（styles.css の --line と同じ暗い緑）

def hexc(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

# size：1辺のピクセル数／cell：ドット絵1マスのピクセル数／frame：四隅のカギ形を描くか
def make(size, cell, frame=True):
    k = size / 1024  # 1024pxの時の寸法を基準に、ほかの大きさへ合わせる
    img = Image.new('RGB', (size, size), BG); d = ImageDraw.Draw(img)
    band = max(1, round(8 * k))
    for y in range(0, size, band * 2):
        d.rectangle([0, y, size, y + band - 1], fill=LINE)
    # 絵の後ろのぼんやりした光（属性の色）
    glow = hexc(art['glow'])
    g = Image.new('L', (size, size), 0); r = size * 0.36
    ImageDraw.Draw(g).ellipse([size / 2 - r, size / 2 - r, size / 2 + r, size / 2 + r], fill=60)
    img = Image.composite(Image.new('RGB', (size, size), glow), img, g.filter(ImageFilter.GaussianBlur(110 * k)))
    if frame:
        d = ImageDraw.Draw(img); inset = round(112 * k); arm = round(96 * k); t = max(1, round(16 * k))
        for x0, dx in ((inset, 1), (size - inset, -1)):
            for y0, dy in ((inset, 1), (size - inset, -1)):
                for w, h in ((arm, t), (t, arm)):
                    xs = sorted((x0, x0 + dx * w)); ys = sorted((y0, y0 + dy * h))
                    d.rectangle([xs[0], ys[0], xs[1] - 1, ys[1] - 1], fill=FRAME)
    # ドット絵（まわりに薄い光の縁）
    grid = art['grid']; n = len(grid); o = (size - n * cell) // 2
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0)); ld = ImageDraw.Draw(layer)
    for y, row in enumerate(grid):
        for x, c in enumerate(row):
            if c: ld.rectangle([o + x * cell, o + y * cell, o + (x + 1) * cell - 1, o + (y + 1) * cell - 1], fill=hexc(c) + (255,))
    halo = Image.new('RGBA', (size, size), glow + (0,))
    halo.putalpha(layer.split()[3].filter(ImageFilter.GaussianBlur(cell * 0.6)).point(lambda v: int(v * 0.55)))
    img.paste(halo, (0, 0), halo); img.paste(layer, (0, 0), layer)
    return img

# iPhone用（角は端末が丸める。透明にしない）
make(180, 8).save(f'{out}/apple-touch-icon.png')
# Android・そのほか
make(192, 8).save(f'{out}/icon-192.png')
make(512, 22).save(f'{out}/icon-512.png')
# Androidの「形を端末が切り抜く」アイコン用：絵を真ん中8割の円に収める（カギ形は切れるので描かない）
make(512, 18, frame=False).save(f'{out}/icon-maskable-512.png')
