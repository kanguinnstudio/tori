"""Builds torisudoku.com: home in English (/) and Arabic (/ar/), the plain pages, 404, sitemap.
python3 tools/build.py      Words: tools/home/strings.json (approved by GPT). Page: tools/home/page.py. Look: style.css. Tori: tori.js."""
import os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, R + '/tools/home')
from page import EN, AR, V, page, header, footer, badge
def seo(name, d):
    """the plain pages: which address is the English one, which the Arabic"""
    B = 'https://torisudoku.com/'; D = {'privacy': {'en': 'What Tori keeps on your phone, what it sends and why. No ads, no tracking.', 'ar': 'وش يبقى في جوالك، ووش يرسله توري، وليش. بدون إعلانات ولا تتبّع.'}, 'delete-account': {'en': 'How to delete your Tori Sudoku account and its data.', 'ar': 'كيف تحذف حسابك في توري سودوكو وبياناته.'}}[name][d['lang']]
    me = B + ('ar/' if d['lang'] == 'ar' else '') + name + '/'
    return f'\n<meta name="description" content="{D}">\n<link rel="canonical" href="{me}"><link rel="alternate" hreflang="en" href="{B}{name}/"><link rel="alternate" hreflang="ar" href="{B}ar/{name}/">'
def shell(d, title, main, other, robots=''):
    home = '/' if d['lang'] == 'en' else '/ar/'
    return f'''<!doctype html>
<html lang="{d["lang"]}" dir="{d["dir"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} · {d["name"]}</title>{robots}
<meta name="theme-color" content="#F4F3EF"><meta name="color-scheme" content="light">
<link rel="icon" href="/img/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css?v={V}">
</head>
<body>
{header(d, badge(d)[1], home, other)}
{main}
{footer(d)}
</body>
</html>
'''
def legal(name, tEN, tAR):
    """privacy/ and delete-account/ hold both languages (Google Play links there); /ar/... is the Arabic half on its own"""
    f = f'{R}/{name}/index.html'; s = open(f).read(); m = s[s.index('<main'):s.index('</main>') + 7].replace('class="wrap doc"', 'class="doc"')
    a = m[m.index('<div dir="rtl"'):]; a = a[a.index('>') + 1:a.rindex('</div>')].replace('../delete-account/#ar', '../delete-account/')
    open(f, 'w').write(shell(EN, tEN, m, f'/ar/{name}/', seo(name, EN)))
    os.makedirs(f'{R}/ar/{name}', exist_ok=True); open(f'{R}/ar/{name}/index.html', 'w').write(shell(AR, tAR, '<main class="doc">' + a + '</main>', f'/{name}/', seo(name, AR)))
MISSING = '''<main class="doc"><h1>This page isn’t here.</h1><p><a href="/">Go to the home page</a></p><hr><div dir="rtl" lang="ar"><h1>هالصفحة مو موجودة.</h1><p><a href="/ar/">روح للصفحة الرئيسية</a></p></div></main>'''
if __name__ == '__main__':
    os.makedirs(R + '/ar', exist_ok=True)
    open(R + '/index.html', 'w').write(page(EN)); open(R + '/ar/index.html', 'w').write(page(AR))
    open(R + '/404.html', 'w').write(shell(EN, 'Page not found', MISSING, '/ar/', '<meta name="robots" content="noindex">'))
    legal('privacy', 'Privacy policy', 'سياسة الخصوصية'); legal('delete-account', 'Delete your account', 'حذف حسابك')
    open(R + '/sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>https://torisudoku.com/{p}</loc></url>\n' for p in ('', 'ar/', 'privacy/', 'ar/privacy/', 'delete-account/', 'ar/delete-account/')) + '</urlset>\n')
    print('ok')
