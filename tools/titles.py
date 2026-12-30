"""Draws the site's display titles as inline SVG, with every Arabic dot (نقطة)
as its own <circle> so the dots can be animated separately from the letters.

Usage:  pip install uharfbuzz fonttools brotli && python3 tools/titles.py
Edit TITLES, run, commit _includes/titles/*.html.
Use in a page:  <h1>{% include titles/home.html %}</h1>
"""
import io, os
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.areaPen import AreaPen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TITLES = {
    'home': 'كل نظام يبدأ من نقطة',
    'services': 'الحرف والنقطة',
    'work': 'مشاريع خرجت من الورق',
    'next': 'النقطة التالية عندك',
    'software': 'مهندس برمجيات',
    'ai': 'مهندس ذكاء اصطناعي',
    'about': 'أنا النذير',
    'projects': 'المشاريع',
    'contact': 'احكِ لي فكرتك',
    'blog': 'المدونة',
    'notfound': 'نقطة خارج السطر',
    'mudif': 'نظام مضيف',
    'almadar': 'نظام المدار',
    'sijilpro': 'سجل برو',
    'spectrababy': 'متجر سبكترا',
    'adyar': 'أديار',
    'asasmakeen': 'أساس مكين',
    'shurfat': 'شرفات',
    'rulva': 'رولفا',
}
font = TTFont(f'{ROOT}/assets/fonts/alexandria-arabic-wght-normal.woff2')
font = instancer.instantiateVariableFont(font, {'wght': 800})
font.flavor = None
buf = io.BytesIO(); font.save(buf)
hbfont = hb.Font(hb.Face(buf.getvalue()))
glyphs, order, upm = font.getGlyphSet(), font.getGlyphOrder(), font['head'].unitsPerEm
TOP, BOTTOM = round(upm * 1.12), round(-upm * .42)


def contours(name, dx, dy):
    rec = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(rec)
    cur = []
    for op, args in rec.value:
        cur.append((op, args))
        if op in ('closePath', 'endPath'):
            yield cur
            cur = []


def measure(c):
    b, a = BoundsPen(None), AreaPen()
    for op, args in c:
        getattr(b, op)(*args); getattr(a, op)(*args)
    return b.bounds, a.value


def word(text, n):
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
    hb.shape(hbfont, b)
    x, rasm, dots = 0, [], []
    for info, pos in zip(b.glyph_infos, b.glyph_positions):
        for c in contours(order[info.codepoint], 0, 0):
            (x0, y0, x1, y1), area = measure(c)
            w, h = x1 - x0, y1 - y0
            ox, oy = x + pos.x_offset, pos.y_offset
            round_ = abs(w / h - 1) < .12 and abs(abs(area) / (w * h) - .785) < .045
            if round_ and .09 * upm < w < .24 * upm and area < 0:
                dots.append((ox + (x0 + x1) / 2, -(oy + (y0 + y1) / 2), (w + h) / 4))
            else:
                p = SVGPathPen(None, ntos=lambda v: str(round(v)))
                t = TransformPen(p, (1, 0, 0, -1, ox, -oy))
                for op, args in c:
                    getattr(t, op)(*args)
                rasm.append(p.getCommands())
        x += pos.x_advance
    dots.sort(key=lambda d: -d[0])  # right to left, the way it is read
    out = f'<svg class="w" viewBox="0 {-TOP} {x} {TOP - BOTTOM}" style="--ar:{x / (TOP - BOTTOM):.4f}">'
    out += f'<path d="{"".join(rasm)}"/>'
    for cx, cy, r in dots:
        out += f'<circle class="nq" style="--i:{n}" cx="{cx:.0f}" cy="{cy:.0f}" r="{r:.0f}"/>'
        n += 1
    return out + '</svg>', n


os.makedirs(f'{ROOT}/_includes/titles', exist_ok=True)
for key, text in TITLES.items():
    n, parts = 0, []
    for w in text.split():
        svg, n = word(w, n)
        parts.append(svg)
    html = f'<span class="vh">{text}</span><span class="dotted" aria-hidden="true">{"".join(parts)}</span>'
    open(f'{ROOT}/_includes/titles/{key}.html', 'w').write(html)
    print(key, n, 'dots,', len(html), 'bytes')
