/* toolo — счётчик посещений: без cookie, отправляет только адрес страницы, источник перехода и ширину экрана. */
(function () {
  'use strict';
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
    var go = function () { if (!document.querySelector('nav.toc') && !document.getElementById('tl-promo-slot')) return; var sc = document.createElement('script'); sc.src = '/assets/promo.js?v=4'; sc.async = true; document.head.appendChild(sc); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  })();
  try { if (!/^\/(admin|statistika)(\/|$)/.test(location.pathname)) { var hm = 'open'; try { hm = localStorage.getItem('toolo_nav') || 'open'; } catch (e) {} var H = document.documentElement; if (matchMedia('(min-width: 1180px)').matches) H.classList.add('tn-on'); if (hm === 'mini') H.classList.add('tn-mini'); } } catch (e) {}
  try { var nv = document.createElement('script'); nv.src = '/assets/nav.js?v=2'; document.head.appendChild(nv); } catch (e) {}
  if (navigator.webdriver) return;
  var first = true;
  window.tooloHit = function (path) {
    try {
      var d = { p: path || location.pathname };
      if (first) { d.r = document.referrer || ''; first = false; }
      var s = JSON.stringify(d);
      if (navigator.sendBeacon) navigator.sendBeacon('/api/hit', new Blob([s], { type: 'application/json' }));
      else fetch('/api/hit', { method: 'POST', body: s, keepalive: true });
    } catch (e) {}
  };
  if (!window.TOOLO_HUB) window.tooloHit();
  try { var sc = document.createElement('script'); sc.src = '/assets/idea.js?v=1'; sc.defer = true; document.head.appendChild(sc); } catch (e) {}
  try { var sh = document.createElement('script'); sh.src = '/assets/share.js?v=2'; sh.defer = true; document.head.appendChild(sh); } catch (e) {}
})();
