"""Builds the home page in English (/) and Arabic (/ar/) from one template, so the two never drift.
python3 tools/build.py            writes index.html, ar/index.html, sitemap.xml
Words: the ones already approved in the app and the store wherever they exist (docs/copy in the app repo)."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = '12'
PLAY = 'https://play.google.com/store/apps/details?id=com.torisudoku.app&amp;referrer=utm_source%3Dtorisudoku.com'
EN = dict(
  lang='en', dir='ltr', url='https://torisudoku.com/', other='/ar/', otherName='العربية', otherLang='ar', legal='',
  name='Tori Sudoku', title='Tori Sudoku · Sudoku that teaches you',
  desc='Sudoku that teaches you while you play. Hints that show where and why, three new puzzles a day, a Library of 200 puzzles, no ads. On Google Play.',
  h1='Sudoku that teaches you.', lead='Stuck? Tori shows you where to look, and why. Three new puzzles a day, lessons step by step, no ads.',
  get='Get it on Google Play', getS='Google Play', ios='iPhone: coming soon', heroAlt='An X-Wing drawn on the board, with Tori’s hint under it',
  demoH='Try a hint', demoP='A real puzzle. First where to look, then why, then the digit.', board='A Sudoku puzzle', steps='Hint steps', seg=['Where', 'Why', 'Place'], tech='Naked Single',
  s=['Stuck on this board? Ask for a hint.', 'Look at this cell: only one digit fits.', 'Its row, column and box already hold 1, 2, 3, 4, 6, 7, 8 and 9. Only 5 is left.', '5 goes here. Next time you’ll spot it yourself.'],
  b=['Hint', 'Why?', 'Show me', 'Start again'],
  points=[
    ('today', 'Three puzzles a day', 'Easy, Medium and Hard, new every day. Whenever you like.', 'The Today screen: the day’s three puzzles and the week’s streak'),
    ('hint', 'Hints that explain why', 'Tori shows where to look, then why, and gives the digit only if you ask. Hints get shorter as you learn.', 'A hint: the row, column and box are shaded and the card explains the step'),
    ('library', 'Learn step by step', 'A Library of 200 puzzles, one technique at a time, from the first steps to the hardest.', 'The Library: puzzles climbing from one stage to the next'),
    ('streak', 'Watch your streak grow', 'One puzzle a day keeps it going. Missed a day? A wing covers it.', 'The streak screen: 23 days in a row and two wings')],
  tabH='Big on a tablet', tabP='The board, the hint and the keypad side by side. Upright too.', tabAlt='Tori on a tablet on its side: the board beside the hint and the keypad',
  moreH='Made to play every day',
  more=[('A gentle nudge on mistakes', 'First that one is off, then where.'), ('One hand', 'The board and the keypad come down to your thumb.'), ('Expert mode', 'Hints only name the technique and where it is.'),
        ('Widgets', 'Your streak and today’s puzzles on your home screen.'), ('No account needed', 'Sign in with Google only if you want your progress on another phone.'), ('Light and dark', 'In English and Arabic.')],
  endH='Today’s puzzle is waiting.', endP='On Android phones and tablets. iPhone is coming soon.',
  follow='Follow Tori', contact='Write to us', data='Your data', privacy='Privacy', delete='Delete your account', copy='© 2026 Tori Sudoku')
AR = dict(
  lang='ar', dir='rtl', url='https://torisudoku.com/ar/', other='/', otherName='English', otherLang='en', legal='',
  name='توري سودوكو', title='توري سودوكو · سودوكو يعلمك وأنت تلعب',
  desc='سودوكو يعلمك وأنت تلعب. تلميحات تشرح لك ليش، 3 ألغاز جديدة كل يوم، مكتبة فيها 200 لغز، وبدون إعلانات. على Google Play.',
  h1='سودوكو يعلمك وأنت تلعب.', lead='علقت؟ توري يوريك وين تطالع، وليش. 3 ألغاز جديدة كل يوم، ودروس خطوة خطوة، وبدون إعلانات.',
  get='حمّله من Google Play', getS='Google Play', ios='آيفون: قريباً', heroAlt='تقنية مرسومة على اللوحة، وتحتها تلميح توري',
  demoH='جرّب تلميح', demoP='لغز حقيقي. أول شي وين تطالع، وبعدين ليش، وبعدين الرقم.', board='لغز سودوكو', steps='خطوات التلميح', seg=['وين', 'ليش', 'الرقم'], tech='رقم وحيد',
  s=['علقت في هاللوحة؟ اطلب تلميح.', 'شوف هذي الخانة: ما يركب فيها إلا رقم واحد.', 'صفّها وعمودها ومربعها فيها 1 و2 و3 و4 و6 و7 و8 و9. ما بقى إلا 5.', 'هنا 5. والمرة الجاية تلقاها بنفسك.'],
  b=['تلميح', 'ليش؟', 'ورّني', 'من جديد'],
  points=[
    ('today', '3 ألغاز كل يوم', 'سهل ومتوسط وصعب، جديدة كل يوم. العبها على راحتك.', 'شاشة «اليوم»: ألغاز اليوم الثلاثة وسلسلة الأسبوع'),
    ('hint', 'تلميحات تشرح لك ليش', 'توري يقول لك وين تطالع، وبعدين ليش، وما يعطيك الرقم إلا إذا طلبته. والتلميحات تقصر كل ما تعلّمت.', 'تلميح: الصف والعمود والمربع مظلّلة، والبطاقة تشرح الخطوة'),
    ('library', 'تعلّم خطوة خطوة', 'مكتبة فيها 200 لغز، تقنية وحدة كل مرة، من أول الطريق لين أصعب التقنيات.', 'المكتبة: الألغاز تطلع من مرحلة للي بعدها'),
    ('streak', 'سلسلتك تكبر يوم بيوم', 'لغز واحد في اليوم يكفي. فاتك يوم؟ الجناح يغطيه.', 'شاشة السلسلة: 23 يوم ورا بعض وجناحين')],
  tabH='وعلى التابلت', tabP='اللوحة والتلميح والأرقام جنب بعض، وبالطول بعد.', tabAlt='توري على تابلت بالعرض: اللوحة وجنبها التلميح والأرقام',
  moreH='مسوّى للعب كل يوم',
  more=[('غلطت؟ توري يقول لك بهدوء', 'يقول لك أول إن فيه غلط، وبعدها وين.'), ('العب بيد وحدة', 'اللوحة والأرقام تنزل قريب من إبهامك.'), ('وضع الخبير', 'التلميح يقول اسم التقنية ومكانها بس.'),
        ('أدوات الشاشة الرئيسية', 'سلسلتك وألغاز اليوم قدامك.'), ('بدون حساب', 'سجّل دخولك بقوقل بس إذا تبي تقدّمك في جوال ثاني.'), ('فاتح وداكن', 'بالعربي والإنجليزي.')],
  endH='لغز اليوم ينتظرك.', endP='على جوالات وتابلتات أندرويد. والآيفون قريباً.',
  follow='تابع توري', contact='راسلنا', data='بياناتك', privacy='الخصوصية', delete='حذف حسابك', copy='© 2026 توري سودوكو')

def btn(d, short=False, cls=''):
    return f'<a class="btn {cls}" href="{PLAY}&amp;hl={d["lang"]}"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 1l11 7-11 7z" fill="currentColor"/></svg><span>{d["getS" if short else "get"]}</span></a>'
def foot(d):
    p = '' if d['lang'] == 'en' else 'ar/'
    return f'''<footer class="wrap"><div class="foot">
  <div class="fb"><a class="brand" href="/{p}"><img src="/img/mark.svg" alt="" width="33" height="33"><span>{d["name"]}</span></a></div>
  <div><h4>{d["follow"]}</h4><p><a href="https://x.com/torisudoku">X</a><br><a href="https://www.instagram.com/torisudoku/">Instagram</a></p></div>
  <div><h4>{d["contact"]}</h4><p><a href="mailto:hello@torisudoku.com">hello@torisudoku.com</a></p></div>
  <div><h4>{d["data"]}</h4><p><a href="/{p}privacy/">{d["privacy"]}</a><br><a href="/{p}delete-account/">{d["delete"]}</a></p></div>
  <p class="copy mute">{d["copy"]}</p>
</div></footer>'''
def shot(d, k, alt, lazy=True):
    return f'<img src="/img/shot-{k}-{d["lang"]}.webp?v={V}" width="620" height="1344" alt="{alt}"{" loading=lazy" if lazy else " fetchpriority=high"}>'
def page(d):
    ld = {"@context": "https://schema.org", "@type": "MobileApplication", "name": d['name'], "url": d['url'], "description": d['desc'], "inLanguage": ["en", "ar"], "operatingSystem": "Android",
          "applicationCategory": "GameApplication", "installUrl": "https://play.google.com/store/apps/details?id=com.torisudoku.app", "image": "https://torisudoku.com/store/icon-512.png", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}}
    # an Arabic phone that lands on / goes to /ar/ once, unless he picked a language himself
    jump = '''<script>try{var q=location.search.match(/[?&]lang=(ar|en)/),s=localStorage.getItem("tori-lang"),l=q?q[1]:s||(/^ar/i.test((navigator.languages||[navigator.language||""])[0]||"")?"ar":"en");if(l==="ar")location.replace("/ar/")}catch(e){}</script>''' if d['lang'] == 'en' else ''
    pts = '\n'.join(f'''  <li class="point snap"><figure class="shot">{shot(d, k, alt)}</figure><div class="pt"><h2>{h}</h2><p>{p}</p></div></li>''' for k, h, p, alt in d['points'])
    more = '\n'.join(f'    <li class="snap"><h3>{h}</h3><p>{p}</p></li>' for h, p in d['more'])
    return f'''<!doctype html>
<html lang="{d["lang"]}" dir="{d["dir"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{jump}
<title>{d["title"]}</title>
<meta name="description" content="{d["desc"]}">
<link rel="canonical" href="{d["url"]}">
<link rel="alternate" hreflang="en" href="https://torisudoku.com/">
<link rel="alternate" hreflang="ar" href="https://torisudoku.com/ar/">
<link rel="alternate" hreflang="x-default" href="https://torisudoku.com/">
<meta property="og:type" content="website">
<meta property="og:url" content="{d["url"]}">
<meta property="og:site_name" content="{d["name"]}">
<meta property="og:title" content="{d["title"]}">
<meta property="og:description" content="{d["desc"]}">
<meta property="og:image" content="https://torisudoku.com/img/og-{d["lang"]}.png?v={V}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@torisudoku">
<meta name="theme-color" content="#F4F3EF">
<meta name="color-scheme" content="light">
<link rel="icon" href="/img/mark.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/store/icon-512.png">
<link rel="preload" href="/fonts/{"onest" if d["lang"] == "en" else "readex"}-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v={V}">
<noscript><style>.demo-sec{{display:none}}</style></noscript>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<header class="wrap nav">
  <a class="brand" href="/{"" if d["lang"] == "en" else "ar/"}"><img src="/img/mark.svg" alt="" width="33" height="33"><span>{d["name"]}</span></a>
  <nav class="navlinks" aria-label="{"Main" if d["lang"] == "en" else "الرئيسية"}">
    <a class="langbtn" id="lang" href="{d["other"]}" lang="{d["otherLang"]}" hreflang="{d["otherLang"]}">{d["otherName"]}</a>
    {btn(d, True, "btn-line hide-s")}
  </nav>
</header>
<main>
<section class="wrap hero">
  <div class="hero-t snap">
    <h1>{d["h1"]}</h1>
    <p class="lead">{d["lead"]}</p>
    {btn(d, False, "btn-big")}
    <p class="soon"><i aria-hidden="true"></i>{d["ios"]}</p>
  </div>
  <div class="hero-p"><img class="tori" src="/img/tori-wave.svg" width="120" height="108" alt=""><figure class="shot">{shot(d, "hero", d["heroAlt"], False)}</figure></div>
</section>

<section class="wrap demo-sec" aria-labelledby="demo-h">
  <div class="head snap"><h2 id="demo-h">{d["demoH"]}</h2><p>{d["demoP"]}</p></div>
  <div class="demo">
    <div class="board" id="board" role="img" aria-label="{d["board"]}"></div>
    <div class="panel">
      <img class="tori" id="hintBird" src="/img/tori-point.svg" width="120" height="108" alt="">
      <div class="seg" role="group" aria-label="{d["steps"]}">{"".join(f'<button type="button" data-go="{i+1}">{x}</button>' for i, x in enumerate(d["seg"]))}</div>
      <p class="tech">{d["tech"]}</p>
      <div class="say" aria-live="polite"><p id="say">{d["s"][0]}</p></div>
      <button class="btn btn-line" type="button" id="next">{d["b"][0]}</button>
    </div>
  </div>
</section>

<ol class="wrap points">
{pts}
</ol>

<section class="wrap tab" aria-labelledby="tab-h">
  <div class="head snap"><h2 id="tab-h">{d["tabH"]}</h2><p>{d["tabP"]}</p></div>
  <figure class="shot wide"><img src="/img/tablet-{d["lang"]}.webp?v={V}" width="1400" height="875" alt="{d["tabAlt"]}" loading="lazy"></figure>
</section>

<section class="wrap more" aria-labelledby="more-h">
  <div class="head snap"><h2 id="more-h">{d["moreH"]}</h2></div>
  <ul class="cells">
{more}
  </ul>
</section>

<section class="wrap end">
  <div class="endbox snap"><img class="tori" src="/img/tori-happy.svg" width="120" height="108" alt="" loading="lazy">
    <div><h2>{d["endH"]}</h2><p>{d["endP"]}</p></div>{btn(d, False, "btn-big")}</div>
</section>
</main>
{foot(d)}
<script>
(function(){{
var S={json.dumps(d["s"], ensure_ascii=False)},B={json.dumps(d["b"], ensure_ascii=False)};
function $(s){{return document.querySelector(s)}}
function q(s){{return Array.prototype.slice.call(document.querySelectorAll(s))}}
$("#lang").addEventListener("click",function(){{try{{localStorage.setItem("tori-lang","{d["otherLang"]}")}}catch(e){{}}}});
/* everything sits on the paper: a block is always a whole number of squares tall, like the app */
function snap(){{
  var u=parseFloat(getComputedStyle($(".nav")).height)/4,els=q(".snap");
  var sh=q(".shot");els.forEach(function(e){{e.style.minHeight=""}});sh.forEach(function(e){{e.style.height=""}});
  sh.map(function(e){{return Math.round(e.getBoundingClientRect().height/u)*u}}).forEach(function(h,i){{sh[i].style.height=h+"px"}});
    var hs=els.map(function(e){{return Math.ceil(e.getBoundingClientRect().height/u-.02)*u}});
  els.forEach(function(e,i){{e.style.minHeight=hs[i]+"px"}});
}}
snap();addEventListener("resize",snap);addEventListener("load",snap);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(snap);
/* hint demo: a real puzzle, target row 5 column 5, answer 5 (Naked Single). The board never mirrors. */
var G="530070000600195000098000060800060003400803001700020006060000280000419005000080079";
var board=$("#board"),cells=[];
for(var i=0;i<81;i++){{var c=document.createElement("span");c.className="c";c.textContent=G[i]==="0"?"":G[i];board.appendChild(c);cells.push(c)}}
var unit=[];for(var k=0;k<9;k++){{unit.push(36+k,k*9+4)}}
for(var r=3;r<6;r++)for(var cc=3;cc<6;cc++)unit.push(r*9+cc);
var step=0,say=$("#say"),next=$("#next"),bird=$("#hintBird");
var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function render(anim){{
  unit.forEach(function(i){{cells[i].classList.toggle("shade",step===2&&i!==40)}});
  var t=cells[40];t.classList.toggle("mark",step===1||step===2);t.classList.toggle("placed",step===3);t.textContent=step===3?"5":"";
  say.textContent=S[step];next.textContent=B[step];
  bird.src=step===3?"/img/tori-happy.svg":"/img/tori-point.svg";
  q(".seg button").forEach(function(b){{b.setAttribute("aria-pressed",+b.getAttribute("data-go")===step?"true":"false")}});
  if(anim&&!reduce&&say.animate){{say.animate([{{opacity:0,transform:"translateY(4px)"}},{{opacity:1,transform:"none"}}],{{duration:200,easing:"cubic-bezier(.2,0,0,1)"}})}}
}}
next.addEventListener("click",function(){{step=step===3?0:step+1;render(true)}});
q(".seg button").forEach(function(b){{b.addEventListener("click",function(){{step=+b.getAttribute("data-go");render(true)}})}});
render(false);
}})();
</script>
</body>
</html>
'''
def head(d, title, robots=''):
    return f'''<!doctype html>
<html lang="{d["lang"]}" dir="{d["dir"]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · {d["name"]}</title>{robots}<meta name="theme-color" content="#F4F3EF"><meta name="color-scheme" content="light"><link rel="icon" href="/img/mark.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css?v={V}"></head><body>
'''
def nav(d, other):
    return f'''<header class="wrap nav">
  <a class="brand" href="/{"" if d["lang"] == "en" else "ar/"}"><img src="/img/mark.svg" alt="" width="33" height="33"><span>{d["name"]}</span></a>
  <nav class="navlinks" aria-label="{"Main" if d["lang"] == "en" else "الرئيسية"}"><a class="langbtn" href="{other}" lang="{d["otherLang"]}" hreflang="{d["otherLang"]}">{d["otherName"]}</a>{btn(d, True, "btn-line hide-s")}</nav>
</header>
'''
def legal(name, tEN, tAR):
    """privacy/ and delete-account/ hold both languages (Google Play links there); /ar/… is the Arabic half on its own"""
    f = f'{R}/{name}/index.html'; s = open(f).read()
    m = s[s.index('<main'):s.index('</main>') + 7]
    a = m[m.index('<div dir="rtl"'):]; a = a[a.index('>') + 1:a.rindex('</div>')].replace(f'../delete-account/#ar', '../delete-account/')
    open(f, 'w').write(head(EN, tEN) + nav(EN, f'/ar/{name}/') + m + '\n' + foot(EN) + '\n</body></html>\n')
    os.makedirs(f'{R}/ar/{name}', exist_ok=True)
    open(f'{R}/ar/{name}/index.html', 'w').write(head(AR, tAR) + nav(AR, f'/{name}/') + '<main class="wrap doc">' + a + '</main>\n' + foot(AR) + '\n</body></html>\n')
def missing():
    return head(EN, 'Page not found', '<meta name="robots" content="noindex">') + nav(EN, '/ar/') + f'''<main class="wrap doc"><h1>This page isn’t here.</h1><p><a href="/">Go to the home page</a></p><hr><div dir="rtl" lang="ar"><h1>هالصفحة مو موجودة.</h1><p><a href="/ar/">روح للصفحة الرئيسية</a></p></div></main>
''' + foot(EN) + '\n</body></html>\n'
if __name__ == '__main__':
    os.makedirs(R + '/ar', exist_ok=True)
    open(R + '/index.html', 'w').write(page(EN)); open(R + '/ar/index.html', 'w').write(page(AR)); open(R + '/404.html', 'w').write(missing())
    legal('privacy', 'Privacy policy', 'سياسة الخصوصية'); legal('delete-account', 'Delete your account', 'حذف حسابك')
    open(R + '/sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>https://torisudoku.com/{p}</loc></url>\n' for p in ('', 'ar/', 'privacy/', 'ar/privacy/', 'delete-account/', 'ar/delete-account/')) + '</urlset>\n')
    open(R + '/robots.txt', 'w').write('User-agent: *\nAllow: /\nSitemap: https://torisudoku.com/sitemap.xml\n')
    print('ok')
