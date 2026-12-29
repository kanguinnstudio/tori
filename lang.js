/* Changing the language keeps you where you were: the section, and how far into it. */
(function () {
  var K = 'tori-place', a = document.querySelector('.lang'), S = function () { return [].slice.call(document.querySelectorAll('main>section')); };
  function nav() { return document.querySelector('.nav').offsetHeight; }
  if (a) a.addEventListener('click', function () {
    try { localStorage.setItem('tori-lang', a.getAttribute('hreflang'));
      var y = scrollY + nav(), l = S(), i = l.length - 1; while (i > 0 && l[i].offsetTop > y) i--;
      if (i > 0 || y > 200) sessionStorage.setItem(K, JSON.stringify([i, (y - l[i].offsetTop) / l[i].offsetHeight])); } catch (e) {}
  });
  try { var p = JSON.parse(sessionStorage.getItem(K)); sessionStorage.removeItem(K); if (!p) return; history.scrollRestoration = 'manual';
    var go = function () { var e = S()[p[0]]; if (e) scrollTo({ top: e.offsetTop + p[1] * e.offsetHeight - nav(), behavior: 'instant' }); };
    go(); addEventListener('load', go); if (document.fonts) document.fonts.ready.then(go); addEventListener('pageshow', function () { history.scrollRestoration = 'auto'; }); } catch (e) {}
})();
