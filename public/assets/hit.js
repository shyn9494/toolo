/* toolo — счётчик посещений: без cookie, отправляет только адрес страницы, источник перехода и ширину экрана. */
(function () {
  'use strict';
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('/sw.js'); } catch (e) {} }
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
  try { var sh = document.createElement('script'); sh.src = '/assets/share.js?v=1'; sh.defer = true; document.head.appendChild(sh); } catch (e) {}
})();
