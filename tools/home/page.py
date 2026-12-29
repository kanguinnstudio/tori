# Writes ../index.html and ../ar.html. Run: python3 build/build.py
import os,json,html,random
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.dirname(HERE)
START=".627.349.79.6.4..241329857632.5.71691.9.627536571392849...256.72.6971.45.7.3.692."
SOLVED="562713498798654312413298576324587169189462753657139284941825637236971845875346921"
ORDER=[76,31,57,29,39,37,56,61,64,74,11,16,55,69,72,0,8,13,15,80,4] # every one a single at its turn
def peers(i): return [j for j in range(81) if j!=i and (j//9==i//9 or j%9==i%9 or (j//27==i//27 and j%9//3==i%9//3))]
NOTES={i:[d for d in range(1,10) if str(d) not in {START[j] for j in peers(i)}] for i in range(81) if START[i]=='.'}
# proof that the cascade in the story is true
c={i:set(v) for i,v in NOTES.items()}; c[74].discard(8); c[76].discard(8)
for i in ORDER:
    assert c[i]=={int(SOLVED[i])},i
    for j in peers(i):
        if j in c: c[j].discard(int(SOLVED[i]))

def lines():
    o='<path class="thin" d="'+''.join(f'M{k*100} 0V900M0 {k*100}H900' for k in (1,2,4,5,7,8))+'"/>'
    return o+'<path class="thick" d="M300 0V900M600 0V900M0 300H900M0 600H900"/>'
def teach_board():
    o='<svg class="bd" viewBox="0 0 900 900" aria-hidden="true"><rect class="white" width="900" height="900"/>'
    o+='<rect class="hl hc1" width="100" height="900"/><rect class="hl hc9" x="800" width="100" height="900"/>'
    o+='<rect class="hl hr1" width="900" height="100"/><rect class="hl hr9" y="800" width="900" height="100"/>'
    o+=''.join(f'<rect class="wv" x="{i%9*100}" y="{i//9*100}" width="100" height="100" style="--w:{i//9+i%9}"/>' for i in range(81))
    o+=lines()
    o+='<path class="xl x1" pathLength="1" d="M50 50L850 850"/><path class="xl x2" pathLength="1" d="M850 50L50 850"/>'
    for i in range(81):
        x,y=i%9*100,i//9*100
        if START[i]!='.': o+=f'<text class="g" x="{x+50}" y="{y+72}" style="--w:{i//9+i%9}">{START[i]}</text>'
        else:
            o+=f'<g class="nt{" big" if i in (0,8,72,80) else " big hit8" if i in (74,76) else ""}" data-c="{i}">'
            for d in NOTES[i]:
                k=' n8' if d==8 else ''
                if d==8 and i in (74,76): k+=' out'
                if d==8 and i in (0,8,72,80): k+=' corner'
                o+=f'<text class="n{k}" x="{x+22+(d-1)%3*28}" y="{y+31+(d-1)//3*28}">{d}</text>'
            o+=f'</g><text class="a" data-a="{i}" x="{x+50}" y="{y+72}" style="--w:{i//9+i%9}">{SOLVED[i]}</text>'
    for x,y,n in ((0,0,1),(800,0,2),(0,800,3),(800,800,4)): o+=f'<rect class="ring r{n}" x="{x+7}" y="{y+7}" width="86" height="86"/>'
    o+='<rect class="ring target" x="407" y="807" width="86" height="86"/>'
    return o+'</svg>'
def deco(seed,keep):
    r=random.Random(seed); m=list(range(1,10)); r.shuffle(m)
    g=[[m[int(SOLVED[a*9+b])-1] for b in range(9)] for a in range(9)]
    if seed%2: g=[list(x) for x in zip(*g)]
    if seed>2: g=g[3:6]+g[6:9]+g[0:3]
    cells=list(range(81)); r.shuffle(cells); giv=set(cells[:keep]); rest=cells[keep:]
    o='<svg class="bd" viewBox="0 0 900 900" aria-hidden="true"><rect class="white" width="900" height="900"/>'+lines()
    for i in giv: o+=f'<text class="g" x="{i%9*100+50}" y="{i//9*100+72}">{g[i//9][i%9]}</text>'
    for i in rest: o+=f'<text class="a" x="{i%9*100+50}" y="{i//9*100+72}">{g[i//9][i%9]}</text>'
    return o+'</svg>'
def icon(k):
    f=lambda x,y,c='f':f'<rect class="{c}" x="{x*20+4}" y="{y*20+4}" width="12" height="12"/>'
    grid='<path class="l" d="M20 0V60M40 0V60M0 20H60M0 40H60M0 0H60V60H0Z"/>'
    A=[(x,y) for y in range(3) for x in range(3)]
    b={0:''.join(f(x,y) for x,y in A if (x,y)!=(1,1))+f(1,1,'o'),
       1:'<path class="k" d="M0 10H60M0 50H60M10 0V60"/>'+f(2,1,'o'),
       2:f(0,1)+f(1,1)+'<path class="k" d="M44 30H76M68 22L76 30L68 38"/>',
       3:f(0,1,'o')+f(1,1,'o'),
       4:f(0,0,'d')+f(1,0,'d')+f(2,0,'d')+f(0,1,'o')+f(1,1,'d')+f(2,1,'o')+f(0,2,'d')+f(1,2,'d')+f(2,2,'d'),
       5:f(0,0,'o')+f(1,1,'o')+f(2,2,'o'),
       6:'<path class="k" d="M10 10L50 50M50 10L10 50"/>'+f(0,0,'o')+f(2,0,'o')+f(0,2,'o')+f(2,2,'o'),
       7:'<path class="k" d="M10 10H50M10 10V50"/>'+f(0,0,'o')+f(2,0)+f(0,2),
       8:''.join(f(x,y,'o' if (x+y)%2 else 'f') for x,y in A),
       9:''.join(f(x,y,'o') for x,y in A)}[k]
    return f'<svg class="tic" viewBox="-2 -2 82 64" aria-hidden="true">{grid}{b}</svg>'

# All words live in strings.json (id -> en, ar, where). Edit them there, then run this file.
STR=json.load(open(os.path.join(HERE,'strings.json'),encoding='utf-8'))
def lang(l):
    raw=lambda i:STR[i][l]; t=lambda i:html.escape(STR[i][l],quote=True)
    seq=lambda f,n:[t(f.format(k)) for k in range(1,n+1)]
    steps=['first_flight', 'hidden_singles', 'pointing', 'naked_pairs', 'hidden_pairs', 'triples', 'x_wing', 'xy_wing', 'mixed_medium', 'mixed_hard']
    m={k:raw('game.'+k) for k in ('q','dup','done','tori','full','note','notes','key','solved')}; m['ok']=[raw(f'game.right_{k}') for k in (1,2,3)]
    ar=l=='ar'
    return dict(lang=l,dir='rtl' if ar else 'ltr',other='/' if ar else '/ar/',otherlang='en' if ar else 'ar',othername=t('nav.other_language'),
     font='readex' if ar else 'onest',hl=l,base='https://torisudoku.com/',p='ar/' if ar else '',name=t('brand.name'),title=t('meta.title'),desc=t('meta.description'),
     skip=t('nav.skip'),home=t('nav.home'),get=t('nav.get'),h1=t('hero.title'),lead=t('hero.lead'),iphone=t('hero.iphone'),badge=t('badge.alt'),q=t('game.q'),digits=t('hero.keys_label'),
     msgs=html.escape(json.dumps(m,ensure_ascii=False),quote=True),t_h=seq('teach.{}_title',6),t_p=seq('teach.{}_text',6),steps=seq('teach.bar_{}',3),boardlabel=t('teach.board_label'),cell=t('teach.cell_label'),
     d_h=seq('day.{}_title',5),d_p=seq('day.{}_text',5),d_p2=t('day.5_text2'),lv=[t('day.'+k) for k in ('easy','medium','hard')],days=t('day.streak'),wk=[t('week.'+k) for k in ('sun','mon','tue','wed','thu','fri','sat')],
     l_h=t('library.title'),l_p=t('library.text'),st=[(t('library.'+k),t(f'library.{k}_text')) for k in steps],s_h=t('more.title'),
     **{f:tuple(t(f'more.{k}_{x}') for x in ('title','text','label')) for f,k in (('f1','one_hand'),('f2','light_dark'),('f3','expert'),('f4','widget'))},
     pb=t('play.button'),pt=t('play.title'),pp=t('play.text'),pu='/play/ar/' if ar else '/play/',m_a=t('more.normal'),m_b=t('more.onehand'),appname=t('home.app'),ap=t('store.apple'),ap2=t('store.soon'),ad_h=t('ad.title'),ad_p=t('ad.text'),e_h=t('end.title'),e_p=t('end.devices'),e_q=t('end.account'),
     foot=dict(follow=t('footer.follow'),write=t('footer.write'),data=t('footer.data'),priv=t('footer.privacy'),dele=t('footer.delete')))
EN,AR=lang('en'),lang('ar')

def badge(L,cls='',lazy=True):
    # Google's official badge (its clear space is kept by the layout). Served from here so visitors never contact Google just by reading.
    u=f'https://play.google.com/store/apps/details?id=com.torisudoku.app&amp;referrer=utm_source%3Dtorisudoku.com&amp;hl={L["hl"]}'
    return f'<a class="badge {cls}" href="{u}"><img src="/img/badge.png" width="564" height="168" alt="{L["badge"]}"{" loading=lazy" if lazy else ""}></a>',u
def still(p,cls=''): return f'<img class="still {cls}" src="/img/tori-{p}.svg" width="240" height="216" alt="" loading="lazy">'
def perch(i,cls=''): return f'<i class="perch {cls}" id="{i}"></i>'
FL='<path d="M13 1.5L18.5 8.5L19.5 14.5L16.5 21H7.5L4.5 15.5L6 10L8.5 13L9.5 6.5ZM12.44 10.28L14.86 13.36L15.30 16L13.98 18.86L10.02 18.86L8.70 16.44L9.36 14.02L10.46 15.34L10.90 12.48Z" fill-rule="evenodd"/>'
FEATHER='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4L9.6 6.4L7.2 16.8L17.6 14.4Z"/><path class="q" d="M3.5 20.5L20 4"/></svg>'
WING='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V12L12 4H20L16 8H20L14 14H18L12 20Z"/></svg>'
def app(d): return f'<div><i><svg viewBox="0 0 24 24"><path d="{d}"/></svg></i><span></span></div>'
APPS=app('M4 7H20V18H4ZM4 7L12 13L20 7')+app('M12 4A8 8 0 1 0 12.01 4M12 8V12L15 14')
APPS2=app('M5 9H8L10 6H14L16 9H19V18H5ZM12 11A2.6 2.6 0 1 0 12.01 11')+app('M5 12L12 5L19 12V19H5Z')+app('M8 18V7L18 5V16M8 18A2 2 0 1 1 7.9 18M18 16A2 2 0 1 1 17.9 16')+app('M5 5H19V15H12L8 19V15H5Z')+app('M6 5H18V19H6ZM9 9H15M9 13H13')
def phone():
    thin='<path class="pl" d="'+''.join(f'M{40+k*20} 0V180M40 {k*20}H220' for k in range(1,9) if k%3)+'"/>'
    k=''.join(f'<text x="{58+n%5*36}" y="{366+n//5*42}">{n+1}</text>' for n in range(9))
    d=''.join(f'<text class="sm" x="{50+i%9*20}" y="{15+i//9*20}">{START[i]}</text>' for i in range(81) if START[i]!='.')
    bulb='<path class="pbulb" transform="translate(50 20) scale(1.15)" d="M7 3h10v9l-3 4h-4l-3-4zM10 19h4M10.5 22h3"/>'
    return f'''<svg class="phone" viewBox="10 0 240 456" aria-hidden="true"><rect class="ph" x="16" y="6" width="228" height="444" rx="26"/><rect class="notch" x="112" y="18" width="36" height="8"/>
<g transform="translate(0 42)"><g class="board"><rect class="pw nof" x="40" width="180" height="180"/>{thin}{d}<path class="pk" d="M100 0V180M160 0V180M40 60H220M40 120H220"/><rect class="pf" x="40" width="180" height="180"/></g>
<g class="hint" transform="translate(0 0)"><g class="hin"><rect class="ph2" x="40" y="192" width="180" height="76"/><g transform="translate(0 192)">{bulb}<path class="pt" d="M96 26H204M96 42H190M96 58H160"/></g></g></g></g>
<g class="pad"><rect class="pw nof" x="40" y="336" width="180" height="84"/><path class="pl" d="M76 336V420M112 336V420M148 336V420M184 336V420M40 378H220"/>{k}<rect class="pf" x="40" y="336" width="180" height="84"/></g></svg>'''
def tablet():
    def side(c,x):
        o=f'<g class="{c}"><rect class="tb" width="640" height="400" rx="9"/>'
        o+='<g transform="translate(32 32) scale(.3733)"><rect class="tc nof" width="900" height="900"/>'+lines()
        o+=''.join(f'<text class="{"tg" if START[i]!="." else "ta"}" x="{i%9*100+50}" y="{i//9*100+72}">{SOLVED[i]}</text>' for i in range(81))+'<rect class="tfr" width="900" height="900"/></g>'
        o+='<g transform="translate(400 176)"><rect class="tc nof" width="208" height="192"/><path class="tl" d="M69.3 0V192M138.6 0V192M0 64H208M0 128H208"/>'+''.join(f'<text class="tk" x="{35+n%3*69.3}" y="{43+n//3*64}">{n+1}</text>' for n in range(9))+'<rect class="tfr tfp" width="208" height="192"/></g>'
        o+='<rect class="to" x="400" y="32" width="208" height="120"/><path class="tm" d="M420 62H560M420 86H588M420 110H520"/>'
        return o+'</g>'
    return f'<svg class="tab" viewBox="-14 -14 668 428" aria-hidden="true"><rect class="tf" x="-12" y="-12" width="664" height="424" rx="20"/>{side("lite",0)}{side("dark",0)}<rect class="tw" x="-4" y="0" width="8" height="400"/></svg>'

WEB=[(39,'4'),(13,'5'),(57,'8')] # the cells the drawn keyboard fills, in order: empty in START, right in SOLVED
def laptop():
    assert all(START[i]=='.' and SOLVED[i]==d for i,d in WEB)
    W={i:n for n,(i,d) in enumerate(WEB)}; K={d:n for n,(i,d) in enumerate(WEB)}
    o='<svg class="lap" viewBox="0 0 760 474" aria-hidden="true"><path class="lb" d="M10 390H750V398A16 16 0 0 1 734 414H26A16 16 0 0 1 10 398Z"/><rect class="lf" x="70" y="4" width="620" height="388" rx="20"/><g class="lite" transform="translate(84 18)"><rect class="tb" width="592" height="374" rx="8"/>'
    o+='<g transform="translate(24 22) scale(.3667)"><rect class="tc nof" width="900" height="900"/>'+''.join(f'<rect class="lc" style="--n:{n}" x="{i%9*100}" y="{i//9*100}" width="100" height="100"/>' for i,n in W.items())+lines()
    for i in range(81):
        if START[i]!='.' or i in W: o+=f'<text class="{"tg" if START[i]!="." else "ln"}"{f' style="--n:{W[i]}"' if i in W else ""} x="{i%9*100+50}" y="{i//9*100+72}">{SOLVED[i]}</text>'
    o+='<rect class="tfr" width="900" height="900"/></g><g transform="translate(378 160)"><rect class="tc nof" width="190" height="192"/><path class="tl" d="M63.3 0V192M126.6 0V192M0 64H190M0 128H190"/>'+''.join(f'<text class="tk" x="{32+n%3*63.3}" y="{43+n//3*64}">{n+1}</text>' for n in range(9))+'<rect class="tfr tfp" width="190" height="192"/></g>'
    o+='<rect class="to" x="378" y="22" width="190" height="114"/><path class="tm" d="M398 54H530M398 79H546M398 104H490"/></g>'
    return o+''.join(f'<g class="kc{" kp" if str(d) in K else ""}"{f' style="--n:{K[str(d)]}"' if str(d) in K else ""}><rect x="{113+(d-1)*60}" y="428" width="50" height="42" rx="7"/><text x="{138+(d-1)*60}" y="457">{d}</text></g>' for d in range(1,10))+'</svg>'

V='17'
def header(L,u,top='#top',other=None):
    other=other or L['other']
    return f'''<header class="nav">
<a class="logo" href="{top}" aria-label="{L['home']}"><img src="/img/mark.svg" width="40" height="40" alt=""><span>{L['name']}</span></a>
<nav><a class="lang" href="{other}" lang="{L['otherlang']}" hreflang="{L['otherlang']}">{L['othername']}</a><a class="get" href="{L['pu']}">{L['pb']}</a></nav>
</header>'''
def footer(L):
    F=L['foot']
    return f'''<footer>
<div class="fl"><img src="/img/mark-onink.svg" width="44" height="44" alt=""><span>{L['name']}</span></div>
<div><h4>{F['follow']}</h4><a href="https://x.com/torisudoku">X</a><a href="https://www.instagram.com/torisudoku/">Instagram</a><a href="https://www.tiktok.com/@torisudoku">TikTok</a></div>
<div><h4>{F['write']}</h4><a href="mailto:hello@torisudoku.com" dir="ltr">hello@torisudoku.com</a></div>
<div><h4>{F['data']}</h4><a href="{L['base']}{L['p']}privacy/">{F['priv']}</a><a href="{L['base']}{L['p']}delete-account/">{F['dele']}</a></div>
<p>© 2026 {L['name']}</p>
</footer>'''
def jump(L):
    # an Arabic phone that lands on / goes to /ar/, unless its owner picked a language here
    return '' if L['lang']=='ar' else '<script>try{var q=location.search.match(/[?&]lang=(ar|en)/),s=localStorage.getItem("tori-lang"),l=q?q[1]:s||(/^ar/i.test((navigator.languages||[navigator.language||""])[0]||"")?"ar":"en");if(l==="ar")location.replace("/ar/")}catch(e){}</script>\n'
def seo(L):
    B=L['base']; u=B+L['p']; o=f"{B}img/og-{L['lang']}.png?v={V}"
    ld={"@context":"https://schema.org","@type":"MobileApplication","name":STR['brand.name'][L['lang']],"url":u,"description":STR['meta.description'][L['lang']],"inLanguage":["en","ar"],"operatingSystem":"Android","applicationCategory":"GameApplication","installUrl":"https://play.google.com/store/apps/details?id=com.torisudoku.app","image":B+"store/icon-512.png","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}
    return f'''<link rel="canonical" href="{u}">
<link rel="alternate" hreflang="en" href="{B}">
<link rel="alternate" hreflang="ar" href="{B}ar/">
<link rel="alternate" hreflang="x-default" href="{B}">
<meta property="og:type" content="website">
<meta property="og:url" content="{u}">
<meta property="og:site_name" content="{L['name']}">
<meta property="og:title" content="{L['title']}">
<meta property="og:description" content="{L['desc']}">
<meta property="og:image" content="{o}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@torisudoku">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>
'''
def page(L):
    b1,u=badge(L,lazy=False); b2,_=badge(L)
    boxc=[5,6,2,'',9,8,4,1,3]
    cells=''.join(f'<span class="c{" gap" if v=="" else ""}">{v}</span>' for v in boxc)
    keys=''.join(f'<button type="button" class="key" data-d="{d}">{d}</button>' for d in (4,7,1))
    empt=''.join(f'<button type="button" class="hit" tabindex="{0 if n==0 else -1}" data-c="{i}" style="--x:{i%9};--y:{i//9}" aria-label="{L["cell"].format(r=i//9+1,c=i%9+1)}"></button>' for n,i in enumerate(NOTES))
    tcaps=''.join(f'<div class="cap" data-i="{i}"><h{2 if i==0 else 3}>{h}</h{2 if i==0 else 3}><p>{p}</p></div>' for i,(h,p) in enumerate(zip(L['t_h'],L['t_p'])))
    dcaps=''.join(f'<div class="cap" data-i="{i}"><h{2 if i==0 else 3}>{h}</h{2 if i==0 else 3}><p>{p}</p></div>' for i,(h,p) in enumerate(zip(L['d_h'],L['d_p'])))
    craft=f'<span class="craft" aria-hidden="true"><i class="fe f1">{FEATHER}</i><i class="fe f2">{FEATHER}</i><i class="fe f3">{FEATHER}</i><i class="wi">{WING}</i></span>'
    assert dcaps.endswith('</p></div>'); dcaps=dcaps[:-6].rsplit('<p>',1); dcaps=dcaps[0]+'<div class="capp"><p class="p1">'+dcaps[1]+'<p class="p2">'+L['d_p2']+'</p></div>'+craft+'</div>'
    tow=''.join(f'<div class="tower t{i}">{perch("pt%d"%i)}<div class="db">{deco(i+1,(42,32,26)[i])}</div><div class="pillar"><b>{L["lv"][i]}</b></div></div>' for i in range(3))
    week=''.join(f'<li class="d{i} {"miss" if i==3 else "full" if i in (1,5,6) else ""}"><i></i><span>{w}</span></li>' for i,w in enumerate(L['wk']))
    cols=''.join(f'<li class="col c{i%5}" style="--i:{i}"><div class="in">{icon(i)}<h3>{a}</h3><p>{b}</p><span class="sq" aria-hidden="true">{"".join(f"<i style=--n:{n}></i>" for n in range(20))}</span></div></li>' for i,(a,b) in enumerate(L['st']))
    lp=''.join(f'<i class="perch lp" id="pl{i}" style="--i:{i}"></i>' for i in range(10))
    paint=''.join(f'<button type="button" class="pc" data-k="{k}" aria-label="{L["f3"][2]} {n+1}">{t}</button>' for n,(k,t) in enumerate([(4,'7'),(6,'<small>3 5</small>'),(0,'<small>3 5</small>'),(8,'<small>2 9</small>'),(4,'8'),(2,'1'),(0,'5'),(6,'<small>2 6</small>'),(8,'<small>6 9</small>')]))
    F=L['foot']; f=L['font']
    return f'''<!doctype html>
<html lang="{L['lang']}" dir="{L['dir']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{jump(L)}<title>{L['title']}</title>
<meta name="description" content="{L['desc']}">
{seo(L)}<meta name="theme-color" content="#F4F3EF"><meta name="color-scheme" content="light">
<link rel="apple-touch-icon" href="/store/icon-512.png">
<link rel="icon" href="/img/mark.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/{f}-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v={V}">
<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches){{document.documentElement.className='live';setTimeout(function(){{if(!window.toriUp)document.documentElement.className=''}},4000)}}</script>
</head>
<body>
<a class="skip" href="#main">{L['skip']}</a>
{header(L,u)}
<main id="main">

<section class="hero" id="top">
<div class="say"><h1>{L['h1']}</h1><p>{L['lead']}</p><a class="go" href="{L['pu']}">{L['pb']}</a><div class="dl">{b1}<span class="apple"><small>{L['ap2']}</small><b dir="ltr">{L['ap']}</b></span></div></div>
<div class="set">
<div class="game" data-msgs="{L['msgs']}">
{still('stand','s-hero')}
<div class="box" dir="ltr"><i class="lip"></i><i class="shade"></i>{perch('ph')}{perch('pg')}<div class="cells">{cells}</div></div>
<div class="play"><p class="line" role="status">{L['q']}</p>
<div class="keys" dir="ltr" role="group" aria-label="{L['digits']}">{keys}</div></div>
</div>
</div>
</section>

<section class="teach" id="teach"><div class="pin">
<div class="caps"><ol class="bars" aria-hidden="true">{''.join(f'<li>{s}</li>' for s in L['steps'])}</ol><div class="stack">{tcaps}</div><p class="peek" role="status"></p></div>
<div class="bw" dir="ltr">{still('xwing-onink','s-teach')}{perch('pa')}{perch('pb')}{perch('pc')}{perch('px1','free')}{perch('px2','free')}{perch('p9')}
{teach_board()}<div class="hits" role="group" aria-label="{L['boardlabel']}">{empt}</div></div>
</div></section>

<section class="day" id="day"><div class="pin">
<i class="night"></i><svg class="sun" viewBox="0 0 100 100" aria-hidden="true"><path d="M33 33H67V67H33ZM46.75 9H53.25V24H46.75ZM46.75 76H53.25V91H46.75ZM9 46.75H24V53.25H9ZM76 46.75H91V53.25H76Z"/><path transform="rotate(45 50 50)" d="M46.75 2H53.25V17H46.75ZM46.75 83H53.25V98H46.75ZM2 46.75H17V53.25H2ZM83 46.75H98V53.25H83Z"/></svg>
<div class="world"><div class="pane sky">{still('stand','s-day')}<div class="towers">{tow}</div></div>
<div class="pane camp"><div class="fire"><div class="seat">{still('sit-onink','s-camp')}</div><svg class="flame" viewBox="4.5 1.5 15 19.5" aria-hidden="true"><g>{FL}</g></svg><div class="num" dir="ltr"><span class="old">23</span><span class="new" data-n="24">24</span></div></div></div></div>
{perch('pf')}
<div class="ground"><div class="gin"><p class="streak">{L['days']}</p><ul class="week" aria-hidden="true">{week}</ul></div></div>
<div class="caps stack">{dcaps}</div>
</div></section>

<section class="lib" id="library"><div class="pin">
<div class="lh"><h2>{L['l_h']}</h2><p>{L['l_p']}</p></div>
<div class="clip"><ol class="move">{cols}</ol></div>
<div class="move ghost">{lp}</div>
</div></section>

<section class="small" id="more">
<div class="sh"><h2>{L['s_h']}</h2></div>
<div class="tiles">
<article class="tile web">{perch('ps0')}<div class="tx"><h3>{L['pt']}</h3><p>{L['pp']}</p><a class="go" href="{L['pu']}">{L['pb']}</a></div><div class="lapw">{laptop()}</div></article>
<article class="tile one">{perch('ps1')}<div class="tx"><h3>{L['f1'][0]}</h3><p>{L['f1'][1]}</p></div><button type="button" class="art" aria-label="{L['f1'][2]}" aria-pressed="false">{phone()}<span class="modes" aria-hidden="true"><b>{L['m_a']}</b><b>{L['m_b']}</b></span></button></article>
<article class="tile lux">{perch('ps2')}<div class="tx"><h3>{L['f2'][0]}</h3><p>{L['f2'][1]}</p></div><button type="button" class="art" aria-label="{L['f2'][2]}" aria-pressed="false">{tablet()}</button></article>
<article class="tile exp"><div class="tx"><h3>{L['f3'][0]}</h3><p>{L['f3'][1]}</p></div><div class="paint" dir="ltr">{paint}</div></article>
<article class="tile wid">{perch('ps3')}<div class="tx"><h3>{L['f4'][0]}</h3><p>{L['f4'][1]}</p></div><div class="home"><div class="hbar" aria-hidden="true"><span>9:41</span><i></i></div><img class="wimg" src="/img/widget-{L['lang']}.webp" width="752" height="760" loading="lazy" alt="{L['f4'][2]}"><div class="apps" aria-hidden="true">{APPS}<div class="ours"><i><img src="/img/mark.svg" width="60" height="60" alt=""></i><span>{L['appname']}</span></div>{APPS2}</div></div></article>
</div>
<div class="naprow"><div class="naps">{perch('pnap')}{still('sleepy','s-nap')}<h3>{L['ad_h']}</h3><p>{L['ad_p']}</p></div></div>
</section>

<section class="end" id="get">
<h2>{L['e_h']}</h2>
<div class="land">{perch('pe')}{still('cheer','s-end')}<div class="frame"><a class="go" href="{L['pu']}">{L['pb']}</a>{b2}<span class="apple"><small>{L['ap2']}</small><b dir="ltr">{L['ap']}</b></span></div></div>
<div class="floor"><p>{L['e_p']}</p><p>{L['e_q']}</p></div>
</section>
</main>
{footer(L)}
<script src="/tori.js?v={V}" defer></script>
<script src="/lang.js?v={V}"></script>
</body>
</html>
'''
