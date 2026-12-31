# يجمع صور render.js في ملفات الموقع: python3 _src/pack.py <مجلد الصور>
import sys
from PIL import Image
S, O = sys.argv[1], 'images/'
op = lambda n: Image.open(f'{S}/{n}.png').convert('RGBA')
W, H, N = 480, 800, 31
a = Image.new('RGBA', (W * 8, H * 4))
for i in range(N): a.paste(op('f%02d' % i), (i % 8 * W, i // 8 * H))
a.save(O + 'rocket-sheet.webp', quality=78, alpha_quality=85, method=6)
a.resize((W * 4, H * 2), Image.LANCZOS).save(O + 'rocket-sheet-s.webp', quality=78, alpha_quality=85, method=6)
op('f15').save(O + 'rocket-one.webp', quality=84, method=6)
f = op('fly'); b = f.getbbox()
f.crop((b[0] - 10, b[1] - 6, b[2] + 10, b[3])).save(O + 'rocket-fly.webp', quality=84, method=6)
p = op('pad'); print('pad', p.getbbox()); p.crop(p.getbbox()).save(O + 'pad.webp', quality=84, method=6)
for i in range(1, 7):
    s = f.crop((0, 172, 1003, 1175)).resize((900, 900), Image.LANCZOS) if i == 4 else op('stage-%d' % i)
    s.save(O + 'stage-%d.webp' % i, quality=80, method=6)
