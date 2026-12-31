# يجمع صور render.js في ملفات الموقع: python3 _src/pack.py <مجلد الصور>
import sys
from PIL import Image
S, O = sys.argv[1], 'images/'
op = lambda n: Image.open(f'{S}/{n}.png').convert('RGBA')
a = Image.new('RGBA', (288 * 5, 480 * 5))
for i in range(25): a.paste(op('f%02d' % i), (i % 5 * 288, i // 5 * 480))
a.save(O + 'rocket-sheet.webp', quality=80, alpha_quality=85, method=6)
op('f12').save(O + 'rocket-one.webp', quality=84, method=6)
f = op('fly'); b = f.getbbox(); print('fly', b)
f.crop((b[0] - 10, b[1] - 6, b[2] + 10, b[3])).save(O + 'rocket-fly.webp', quality=84, method=6)
p = op('pad'); print('pad', p.getbbox()); p.crop(p.getbbox()).save(O + 'pad.webp', quality=84, method=6)
for i in range(1, 7):
    s = f.crop((0, 130, 760, 890)) if i == 4 else op('stage-%d' % i)
    s.resize((600, 600), Image.LANCZOS).save(O + 'stage-%d.webp' % i, quality=82, method=6)
