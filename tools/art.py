"""Generates the site's art from the brand source (docs/brand/build in the private app repo), so the site never
keeps a hand-drawn copy: Tori (Cut cell, grey wing) as SVG, fonts as small subsets, the app screenshots as WebP.
Run: python3 tools/art.py /path/to/sudoku-app  (needs fontTools + brotli, Pillow, git)."""
import os, subprocess, sys, io

APP = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/sudoku-app'
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, f'{APP}/docs/brand/build')
import tori2 as T  # noqa: E402

IMG = f'{SITE}/img'
os.makedirs(IMG, exist_ok=True)

# Tori: one file per pose used on the site (light palette; the site is light only)
for name in ('wave', 'point', 'happy'):
    s = T.draw(name, 'light', 120)
    s = s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
    s = s.replace(' style="display:block;flex:none;overflow:visible"', ' overflow="visible"')
    open(f'{IMG}/tori-{name}.svg', 'w').write(s + '\n')

# fonts: Onest (Latin) and Readex Pro (Arabic, plus Latin for mixed lines), 400 / 600 / 700
FONT = f'{APP}/app/src/main/res/font'
if not os.path.isdir(FONT):
    FONT = '/home/claude/revamp-wt/app/src/main/res/font'
LAT = 'U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-203A,U+20AC,U+2190-2193,U+2212,U+00D7,U+2026'
ARB = LAT + ',U+0600-06FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F,U+061C'
os.makedirs(f'{SITE}/fonts', exist_ok=True)
for src, out, uni in (('onest_400.ttf', 'onest-400', LAT), ('onest_600.ttf', 'onest-600', LAT), ('onest_700.ttf', 'onest-700', LAT),
                      ('readex_regular.ttf', 'readex-400', ARB), ('readex_semibold.ttf', 'readex-600', ARB), ('readex_bold.ttf', 'readex-700', ARB)):
    subprocess.run(['pyftsubset', f'{FONT}/{src}', f'--unicodes={uni}', '--flavor=woff2', '--layout-features=*',
                    f'--output-file={SITE}/fonts/{out}.woff2'], check=True)

# app screenshots, 0.9.7 (build 450172732, branch app-builds of kanguinnstudio/sudoku-app), EN + AR
from PIL import Image  # noqa: E402
SHOTS = {'hint': '04-hint-2', 'today': '01-today', 'library': '07b-climb'}
for key, f in SHOTS.items():
    for lang, d in (('en', 'phone'), ('ar', 'phone-ar')):
        png = subprocess.run(['git', '-C', APP, 'show', f'origin/app-builds:shots/{d}/{f}.png'], check=True, capture_output=True).stdout
        im = Image.open(io.BytesIO(png)).convert('RGB')
        im = im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS)
        im.save(f'{IMG}/shot-{key}-{lang}.webp', quality=86, method=6)
print('ok')
