# يجمع صور render.js في ملفات الموقع: python3 _src/pack.py <مجلد الصور>
import sys
from PIL import Image, ImageDraw, ImageFilter
S, O, INK = sys.argv[1], 'images/', (21, 17, 10, 255)
def op(n, w=5):
    """الصورة مع حد أسود سميك حول شكلها الخارجي"""
    i = Image.open(f'{S}/{n}.png').convert('RGBA')
    if not w: return i
    a = i.getchannel('A').point(lambda v: 255 if v > 90 else 0)
    for _ in range(w): a = a.filter(ImageFilter.MaxFilter(3)) if _ % 2 else a.filter(ImageFilter.GaussianBlur(1)).point(lambda v: 255 if v > 12 else 0)
    o = Image.new('RGBA', i.size, INK); a = a.filter(ImageFilter.GaussianBlur(2)).point(lambda v: max(0, min(255, int((v - 100) * 4.6)))); o.putalpha(a); o.alpha_composite(i); return o
def flame(w, h):
    """لهب مسطّح بثلاثة ألوان"""
    k = 4; im = Image.new('RGBA', (w * k, h * k)); d = ImageDraw.Draw(im)
    def tongue(cx, r, l, c):
        p = []
        for j in range(61):
            t = j / 60; y = t * l; p.append((r * (1 - t) ** .55 * (.78 + .55 * min(1, t * 4) ** .6), y))
        d.polygon([(cx + x, y) for x, y in p] + [(cx - x, y) for x, y in reversed(p)], fill=c)
    W, H, b = w * k / 2, h * k, w * k * .05
    def layer(g, col, f):
        for dx, r, l in ((-.66, .3, .56), (.66, .3, .5), (-.3, .4, .78), (.34, .4, .72), (0, .56, .97)): tongue(W + dx * W * f, W * r * f + g, H * l * f + g * 1.6, col)
    layer(b, INK, .92); layer(0, (233, 180, 76, 255), .92); tongue(W, W * .4, H * .5, (255, 255, 255, 255))
    return im.resize((w, h), Image.LANCZOS)
W, H, N = 480, 800, 31
flame(166, 480).save(O + 'flame.webp', quality=90, method=6)
a = Image.new('RGBA', (W * 8, H * 4))
for i in range(N): a.paste(op('f%02d' % i), (i % 8 * W, i // 8 * H))
a.save(O + 'rocket-sheet.webp', quality=74, alpha_quality=85, method=6)
a.resize((W * 4, H * 2), Image.LANCZOS).save(O + 'rocket-sheet-s.webp', quality=76, alpha_quality=85, method=6)
op('f15').save(O + 'rocket-one.webp', quality=86, method=6)
f = op('fly', 6); b = f.getbbox(); t = Image.new('RGBA', f.size); fl = flame(118, 330); t.paste(fl, ((b[0] + b[2]) // 2 - 59, b[3] - 42)); t.alpha_composite(f); f = t; b = f.getbbox()
f.crop((b[0] - 10, b[1] - 6, b[2] + 10, b[3] + 4)).save(O + 'rocket-fly.webp', quality=86, method=6)
p = op('pad'); print('pad', p.getbbox(), 'fly', b); p.crop((204, 292, 1056, 1336)).save(O + 'pad.webp', quality=86, method=6)
for i in range(1, 7):
    s = f.crop((0, 172, 1003, 1175)).resize((900, 900), Image.LANCZOS) if i == 4 else op('stage-%d' % i, {2: 1, 3: 2}.get(i, 5))
    s.save(O + 'stage-%d.webp' % i, quality=82, method=6)
p = op('svc-pad', 6); p.crop(p.getbbox()).save(O + 'rocket-pad.webp', quality=86, method=6); print('svc', p.getbbox())
p = op('svc-orbit'); p.crop(p.getbbox()).save(O + 'rocket-orbit.webp', quality=86, method=6); print('orbit', p.getbbox())
