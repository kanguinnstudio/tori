"""python3 tools/check.py [port]: photographs the link pictures and checks every page (needs the site served on that port)."""
import re, sys, os
from playwright.sync_api import sync_playwright
P = sys.argv[1] if len(sys.argv) > 1 else '8140'; U = f'http://127.0.0.1:{P}'; R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['/', '/ar/', '/privacy/', '/ar/privacy/', '/delete-account/', '/ar/delete-account/', '/404.html']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for l, u in (('en', '/'), ('ar', '/ar/')):
        q = b.new_page(viewport=dict(width=1200, height=630), locale='en-US'); q.goto(U + u); q.add_style_tag(content='.nav{display:none!important}:root{--nav:0px!important}.hero{height:630px!important;min-height:0!important}.og{position:absolute;top:44px;inset-inline-start:var(--pad);display:flex;align-items:center;gap:8px;font-weight:700;font-size:30px}.og img{width:60px;background:#F4F3EF}.og{gap:14px!important}'); q.evaluate("document.querySelector('.say').style.position='relative';document.querySelector('.say').insertAdjacentHTML('beforeend','<div class=og><img src=/img/mark.svg><span>'+document.querySelector('.logo span').textContent+'</span></div>')"); q.wait_for_timeout(1800); q.screenshot(path=f'{R}/img/og-{l}.png'); q.close()
    for loc in ('en-US', 'ar-SA'):
        c = b.new_context(locale=loc); q = c.new_page(); q.goto(U + '/'); q.wait_for_timeout(600); print(loc, 'lands on', q.url); 
        if loc == 'ar-SA': q.click('.lang'); q.wait_for_timeout(600); print('  picks English ->', q.url); q.goto(U + '/'); q.wait_for_timeout(400); print('  comes back ->', q.url)
        c.close()
    links = set()
    for u in PAGES:
        for w, h in ((390, 844), (820, 1100), (1280, 800)):
            q = b.new_page(viewport=dict(width=w, height=h), locale='en-US'); bad = []
            q.on('pageerror', lambda e: bad.append(str(e))); q.on('response', lambda r: r.status >= 400 and bad.append(f'{r.status} {r.url}')); q.on('request', lambda r: U not in r.url and not r.url.startswith('data:') and bad.append('outside ' + r.url))
            q.goto(U + u); q.wait_for_timeout(500); o = q.evaluate('document.documentElement.scrollWidth-innerWidth'); print(u, w, 'sideways', o, bad)
            links |= set(q.evaluate('[...document.querySelectorAll("a[href]")].map(a=>a.href)'))
            if len(u) > 4: q.screenshot(path=f'/tmp/ts/s{u.replace("/", "_")}{w}.png', full_page=False)
            q.close()
    for l in sorted(links): print(l)
