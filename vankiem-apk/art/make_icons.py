# Vẽ icon & màn hình chờ cho bản Android của Vân Kiếm Lục (chạy: python3 art/make_icons.py)
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
RES = os.path.join(HERE, '..', 'android', 'app', 'src', 'main', 'res')
S = 1024
JADE_D, JADE_L = (10, 30, 27), (40, 110, 96)
GOLD = (230, 192, 104)

def radial_bg(w, h, c0, c1, cx=0.5, cy=0.42):
    im = Image.new('RGB', (w, h)); px = im.load(); R = math.hypot(max(cx, 1 - cx) * w, max(cy, 1 - cy) * h)
    for y in range(h):
        for x in range(w):
            k = min(1, math.hypot(x - cx * w, y - cy * h) / R) ** 0.9
            px[x, y] = tuple(int(c1[i] + (c0[i] - c1[i]) * k) for i in range(3))
    return im

def sword_layer(size):
    """Thanh kiếm chéo, mây vàng phía dưới, hào quang — nền trong suốt."""
    L = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    k = size / S
    # hào quang
    glow = Image.new('RGBA', (size, size), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse([size * .2, size * .2, size * .8, size * .8], fill=(160, 240, 225, 90))
    glow = glow.filter(ImageFilter.GaussianBlur(70 * k)); L.alpha_composite(glow)
    d = ImageDraw.Draw(L)
    # mây cuộn (3 cung tròn vàng)
    for cx, cy, r in [(0.36, 0.72, 0.1), (0.52, 0.75, 0.12), (0.67, 0.71, 0.085)]:
        bb = [size * (cx - r), size * (cy - r), size * (cx + r), size * (cy + r)]
        d.arc(bb, 180, 360, fill=GOLD + (255,), width=int(18 * k))
        rr = r * 0.5; d.arc([size * (cx - rr), size * (cy - rr * 1.2), size * (cx + rr), size * (cy + rr * 0.8)], 200, 360, fill=GOLD + (255,), width=int(12 * k))
    d.line([size * .24, size * .72, size * .8, size * .72], fill=GOLD + (255,), width=int(12 * k))
    # kiếm: chéo từ dưới trái lên trên phải
    ang = math.radians(-45)
    def P(u, v):  # u dọc thân kiếm, v ngang
        cx, cy = size * 0.5, size * 0.47
        return (cx + (u * math.cos(ang) - v * math.sin(ang)) * size, cy + (u * math.sin(ang) + v * math.cos(ang)) * size)
    blade = [P(-0.16, -0.035), P(0.3, -0.035), P(0.38, 0), P(0.3, 0.035), P(-0.16, 0.035)]
    d.polygon(blade, fill=(236, 248, 255, 255))
    d.polygon([P(-0.16, 0), P(0.3, 0), P(0.38, 0), P(0.3, 0.035), P(-0.16, 0.035)], fill=(170, 215, 230, 255))
    d.line([P(-0.15, 0), P(0.33, 0)], fill=(120, 190, 210, 255), width=int(5 * k))
    d.polygon([P(-0.2, -0.11), P(-0.16, -0.11), P(-0.16, 0.11), P(-0.2, 0.11)], fill=GOLD + (255,))   # chắn kiếm
    d.polygon([P(-0.36, -0.026), P(-0.2, -0.026), P(-0.2, 0.026), P(-0.36, 0.026)], fill=(34, 52, 58, 255))  # chuôi
    for t in (-0.32, -0.28, -0.24): d.line([P(t, -0.026), P(t, 0.026)], fill=GOLD + (255,), width=int(6 * k))
    x, y = P(-0.385, 0); r = 0.03 * size; d.ellipse([x - r, y - r, x + r, y + r], fill=GOLD + (255,))
    # tua đỏ
    x2, y2 = P(-0.4, 0.0)
    d.line([x2, y2, x2 - 0.02 * size, y2 + 0.12 * size], fill=(217, 70, 59, 255), width=int(14 * k))
    return L

def save(im, path, sz):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.resize((sz, sz), Image.LANCZOS).save(path)

bg = radial_bg(S, S, JADE_D, JADE_L)
sw = sword_layer(S)
full = bg.convert('RGBA'); full.alpha_composite(sw)
# viền vàng mảnh
ImageDraw.Draw(full).rounded_rectangle([20, 20, S - 20, S - 20], radius=210, outline=GOLD + (255,), width=14)
mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S, S], radius=220, fill=255)
square = Image.new('RGBA', (S, S), (0, 0, 0, 0)); square.paste(full, (0, 0), mask)
rmask = Image.new('L', (S, S), 0); ImageDraw.Draw(rmask).ellipse([0, 0, S, S], fill=255)
roundi = Image.new('RGBA', (S, S), (0, 0, 0, 0)); roundi.paste(full, (0, 0), rmask)
# lớp tiền cảnh adaptive: nội dung thu vào vùng an toàn 66%
fg = Image.new('RGBA', (S, S), (0, 0, 0, 0)); small = sw.resize((int(S * 0.7), int(S * 0.7)), Image.LANCZOS)
fg.alpha_composite(small, (int(S * 0.15), int(S * 0.15)))

for dens, ic, fgs in [('mdpi', 48, 108), ('hdpi', 72, 162), ('xhdpi', 96, 216), ('xxhdpi', 144, 324), ('xxxhdpi', 192, 432)]:
    save(square, f'{RES}/mipmap-{dens}/ic_launcher.png', ic)
    save(roundi, f'{RES}/mipmap-{dens}/ic_launcher_round.png', ic)
    save(fg, f'{RES}/mipmap-{dens}/ic_launcher_foreground.png', fgs)
square.resize((512, 512), Image.LANCZOS).save(os.path.join(HERE, 'icon-512.png'))

# màn hình chờ
font = os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf') and '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
def splash(w, h):
    im = radial_bg(w // 4, h // 4, JADE_D, (28, 78, 68), 0.5, 0.45).resize((w, h), Image.BICUBIC).convert('RGBA')
    m = min(w, h); ic = sw.resize((int(m * 0.42), int(m * 0.42)), Image.LANCZOS)
    im.alpha_composite(ic, ((w - ic.width) // 2, int(h * 0.42 - ic.height * 0.62)))
    if font:
        f = ImageFont.truetype(font, int(m * 0.1)); d = ImageDraw.Draw(im); t = 'Vân Kiếm Lục'
        tw = d.textlength(t, font=f); d.text(((w - tw) / 2, h * 0.64), t, font=f, fill=(255, 255, 255))
        f2 = ImageFont.truetype(font, int(m * 0.035)); t2 = 'Một kiếm phá vân, vạn yêu quy phục'
        tw2 = d.textlength(t2, font=f2); d.text(((w - tw2) / 2, h * 0.64 + m * 0.14), t2, font=f2, fill=GOLD)
    return im.convert('RGB')

for name in os.listdir(RES):
    p = os.path.join(RES, name, 'splash.png')
    if os.path.exists(p):
        w, h = Image.open(p).size; splash(w, h).save(p)
splash(1280, 720).save(os.path.join(HERE, 'splash-preview.png'))
print('ok')
