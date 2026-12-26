/* toolo — счётчик посещений: без cookie, отправляет только адрес страницы, источник перехода и ширину экрана. */
(function () {
  'use strict';
  // основной адрес сайта — toolokz.com: со старого адреса и с www переводим туда же, на ту же страницу
  if (location.hostname === 'toolo-kz.pages.dev' || location.hostname === 'www.toolokz.com') { location.replace('https://toolokz.com' + location.pathname + location.search + location.hash); return; }
  try { var nh = /[?&]nohit=([01])/.exec(location.search); if (nh) { if (nh[1] === '1') localStorage.setItem('toolo_nohit', '1'); else localStorage.removeItem('toolo_nohit'); } } catch (e) {}
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('/sw.js'); } catch (e) {} }
  // объявление из админки — только на главных страницах, только текстом
  try {
    var R = window.TOOLO_RATES, L = /^\/(kk|en)\//.test(location.pathname) ? location.pathname.slice(1, 3) : 'ru';
    var txt = R && R.notice && R.notice[L];
    if (txt && /^\/((kk|en)\/)?$/.test(location.pathname)) {
      var show = function () {
        var m = document.querySelector('main'); if (!m || document.getElementById('tl-notice')) return;
        var n = document.createElement('div'); n.id = 'tl-notice'; n.setAttribute('role', 'status');
        n.style.cssText = 'max-width:1200px;margin:12px auto 0;padding:10px 16px;border-radius:12px;background:#fff7e0;border:1px solid #e8b23a;color:#3b2f0b;font-weight:600;font-size:14.5px';
        n.textContent = txt; m.insertBefore(n, m.firstChild);
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
    }
  } catch (e) {}
  // блок Daiyn Studio после оглавления статьи
  (function () {
    var go = function () { try { var RR = window.TOOLO_RATES; if (RR && RR.ads && RR.ads.promo === false) return; } catch (e) {} if (!document.querySelector('nav.toc') && !document.getElementById('tl-promo-slot')) return; var sc = document.createElement('script'); sc.src = '/assets/promo.js?v=4'; sc.async = true; document.head.appendChild(sc); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  })();
  try { if (!/^\/(admin|statistika)(\/|$)/.test(location.pathname)) { var hm = 'open'; try { hm = localStorage.getItem('toolo_nav') || 'open'; } catch (e) {} var H = document.documentElement; if (matchMedia('(min-width: 1180px)').matches) H.classList.add('tn-on'); if (hm === 'mini') H.classList.add('tn-mini'); } } catch (e) {}
  try { var nv = document.createElement('script'); nv.src = '/assets/nav.js?v=6'; document.head.appendChild(nv); } catch (e) {}
  if (navigator.webdriver) return;
  // Просмотры копятся в браузере и уходят пачкой: первый просмотр за визит — сразу, остальные по 4 штуки
  // или через 10 минут. Так счётчик тратит в разы меньше запросов к бесплатному лимиту Cloudflare.
  var first = true;
  function send(d) {
    var s = JSON.stringify(d);
    if (navigator.sendBeacon && navigator.sendBeacon('/api/hit', new Blob([s], { type: 'application/json' }))) return;
    fetch('/api/hit', { method: 'POST', body: s, keepalive: true }).catch(function () {});
  }
  // «Не считать меня»: ?nohit=1 в адресе ставит метку в этом браузере, ?nohit=0 снимает
  var noHit = function () { try { return localStorage.getItem('toolo_nohit') === '1' || /^\/(admin|statistika)(\/|$)/.test(location.pathname); } catch (e) { return false; } };
  window.tooloHit = function (path) {
    if (noHit()) return;
    try {
      var p = path || location.pathname, now = Date.now(), q = [], ss = null;
      try { q = JSON.parse(localStorage.getItem('toolo_hq') || '[]'); if (!Array.isArray(q)) q = []; } catch (e) { q = []; }
      try { ss = sessionStorage.getItem('toolo_hs'); sessionStorage.setItem('toolo_hs', '1'); } catch (e) {}
      q.push({ p: p, t: now });
      var d = { q: q.slice(-20) };
      if (first && !ss) { d.r = document.referrer || ''; }
      var flush = (first && !ss) || q.length >= 4 || now - q[0].t > 600000;
      first = false;
      if (flush) { send(d); q = []; }
      try { localStorage.setItem('toolo_hq', JSON.stringify(q.slice(-20))); } catch (e) { if (!flush) send(d); }
    } catch (e) {}
  };
  if (!window.TOOLO_HUB) window.tooloHit();
  try { var sc = document.createElement('script'); sc.src = '/assets/idea.js?v=1'; sc.defer = true; document.head.appendChild(sc); } catch (e) {}
  try { var sh = document.createElement('script'); sh.src = '/assets/share.js?v=2'; sh.defer = true; document.head.appendChild(sh); } catch (e) {}
})();
