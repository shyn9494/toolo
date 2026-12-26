/* toolo — левая панель разделов на всех страницах.
   Компьютер: панель слева, сворачивается до иконок (выбор запоминается). Телефон и планшет: кнопка «Разделы» и выезжающее меню.
   Разделы и инструменты берутся из /assets/catalog.js, надписи переводит i18n.js. */
(function () {
  'use strict';
  var P = location.pathname;
  if (/^\/(admin|statistika)(\/|$)/.test(P) || window.TOOLO_NONAV) return;
  var D = document, H = D.documentElement, KEY = 'toolo_nav', WIDE = '(min-width: 1180px)';
  var mode = 'open'; try { mode = localStorage.getItem(KEY) || 'open'; } catch (e) {}
  var mq = window.matchMedia(WIDE);
  var setMode = function (m) { mode = m; H.classList.toggle('tn-on', mq.matches); H.classList.toggle('tn-mini', mode === 'mini'); try { localStorage.setItem(KEY, m); } catch (e) {} };
  // место под панель сразу, до загрузки — без прыжка вёрстки
  H.classList.toggle('tn-on', mq.matches); H.classList.toggle('tn-mini', mode === 'mini');

  var css = '#tn button,#tn-btn{margin:0;width:auto;min-height:0;box-shadow:none;text-transform:none;letter-spacing:normal;line-height:1.2}#tn input{margin:0;min-height:0}' +
    'html.tn-on .hub .burger,.hub aside#side,.hub #tn-btn{display:none!important}' +
    '#tn{position:fixed;top:0;left:0;bottom:0;width:272px;z-index:45;background:var(--panel,#fff);border-right:1px solid var(--line,#e2ebf0);display:flex;flex-direction:column;font-family:inherit;color:var(--ink,#0f2430);transition:transform .22s,width .18s}' +
    'html:not(.tn-on) #tn{transform:translateX(-105%);box-shadow:0 20px 60px rgba(16,33,43,.28);width:300px;max-width:86vw}html:not(.tn-on) #tn.open{transform:none}' +
    '#tn-bd{position:fixed;inset:0;background:rgba(16,33,43,.38);z-index:44;display:none}#tn.open+#tn-bd{display:block}html.tn-on #tn-bd{display:none!important}' +
    '#tn .tn-top{display:flex;align-items:center;gap:8px;padding:12px 12px 8px}' +
    '#tn .tn-logo{display:flex;align-items:center;gap:9px;font-weight:800;font-size:13px;letter-spacing:.06em;text-transform:uppercase;padding-left:6px;color:var(--ink,#0f2430);text-decoration:none;flex:1;min-width:0}#tn .tn-logo i{width:30px;height:30px;flex:none;background:url(/icon.svg) center/contain no-repeat}' +
    '#tn .tn-x{width:34px;height:34px;flex:none;border-radius:10px;border:1px solid var(--line,#e2ebf0);background:transparent;color:var(--muted,#5b7482);cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center}' +
    '#tn .tn-q{margin:2px 12px 8px;position:relative}#tn .tn-q input{width:100%;box-sizing:border-box;border:1px solid var(--line,#d6e2e8);border-radius:11px;padding:9px 10px 9px 32px;font:600 14px inherit;font-family:inherit;background:var(--bg,#f5f9fb);color:var(--ink,#0f2430)}' +
    '#tn .tn-q svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);opacity:.55}' +
    '#tn .tn-list{flex:1;overflow-y:auto;padding:2px 8px 10px;overscroll-behavior:contain;scrollbar-width:thin}' +
    '#tn .tn-g{display:flex;align-items:center;gap:10px;width:100%;padding:7px 8px;border:0;border-radius:12px;background:transparent;color:inherit;font:700 14px inherit;font-family:inherit;text-align:left;cursor:pointer;text-decoration:none}' +
    '#tn .tn-g:hover{background:color-mix(in srgb,var(--gc,#00648a) 8%,transparent)}#tn .tn-g.on{background:color-mix(in srgb,var(--gc,#00648a) 11%,transparent)}' +
    '#tn .tn-i{width:32px;height:32px;flex:none;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:16px;background:color-mix(in srgb,var(--gc,#00648a) 15%,transparent)}' +
    '#tn .tn-t{flex:1;min-width:0;line-height:1.22;font-size:13.5px}#tn .tn-c{font-size:11.5px;font-weight:700;color:var(--muted,#5b7482);background:color-mix(in srgb,var(--line,#e2ebf0) 60%,transparent);border-radius:99px;padding:1px 7px}' +
    '#tn .tn-ch{font-size:10px;color:var(--muted,#5b7482);transition:transform .15s}#tn .tn-g[aria-expanded=true] .tn-ch{transform:rotate(90deg)}' +
    '#tn .tn-sub{display:none;padding:2px 0 8px}#tn .tn-sub.open{display:block}' +
    '#tn .tn-sub a{display:flex;gap:8px;align-items:center;padding:5px 8px 5px 14px;margin-left:24px;border-left:2px solid color-mix(in srgb,var(--gc,#00648a) 25%,transparent);font-size:13.5px;font-weight:600;color:var(--ink,#33505f);text-decoration:none;line-height:1.3}' +
    '#tn .tn-sub a:hover{color:var(--gc,#00648a)}#tn .tn-sub a.cur{color:var(--gc,#00648a);border-left-color:var(--gc,#00648a);font-weight:800;background:color-mix(in srgb,var(--gc,#00648a) 7%,transparent);border-radius:0 8px 8px 0}' +
    '#tn .tn-sub a span{font-size:14px;width:18px;text-align:center;flex:none}#tn .tn-sh{margin:8px 0 2px 40px;font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--gc,#b45309)}' +
    '#tn .tn-sub .tn-all{color:var(--gc,#00648a);font-weight:800}' +
    '#tn .tn-foot{border-top:1px solid var(--line,#e2ebf0);padding:10px 14px 12px;font-size:12.5px;color:var(--muted,#5b7482)}#tn .tn-foot a{font-weight:800;color:var(--accent,#00648a);text-decoration:none}' +
    '#tn .tn-kv{display:flex;justify-content:space-between;margin-top:5px}#tn .tn-kv b{color:var(--ink,#0f2430)}' +
    'html.tn-mini #tn{width:68px}html.tn-mini #tn .tn-t,html.tn-mini #tn .tn-c,html.tn-mini #tn .tn-ch,html.tn-mini #tn .tn-q,html.tn-mini #tn .tn-sub,html.tn-mini #tn .tn-foot,html.tn-mini #tn .tn-logo b{display:none}' +
    'html.tn-mini #tn .tn-top{flex-direction:column}html.tn-mini #tn .tn-g{justify-content:center;padding:6px 0}html.tn-mini #tn .tn-x{transform:rotate(180deg)}' +
    'html:not(.tn-on) body{padding-bottom:72px}#tn-btn{position:fixed;left:12px;bottom:14px;z-index:43;display:flex;align-items:center;gap:7px;padding:11px 15px;border-radius:999px;border:0;background:#00648a;color:#fff;font:800 14px inherit;font-family:inherit;box-shadow:0 8px 24px rgba(0,60,90,.3);cursor:pointer}html.tn-on #tn-btn{display:none}' +
    '@media print{#tn,#tn-btn,#tn-bd{display:none!important}html.tn-on body{padding-left:0!important}}';

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var bare = P.replace(/^\/(kk|en)(\/|$)/, '/').replace(/\/index\.html$/, '/').replace(/\/$/, '') || '/';
  var IS_HUB = bare === '/';

  function build() {
    if (D.getElementById('tn')) return;
    var st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);
    var nav = D.createElement('nav'); nav.id = 'tn'; nav.setAttribute('aria-label', 'Разделы');
    nav.innerHTML = '<div class="tn-top"><span class="tn-logo"><b>Разделы</b></span><button type="button" class="tn-x" data-x title="Свернуть панель" aria-label="Свернуть панель">«</button></div>' +
      '<div class="tn-q"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Найти инструмент…" aria-label="Найти инструмент"></div>' +
      '<div class="tn-list"><a class="tn-g' + (IS_HUB ? ' on' : '') + '" href="/" style="--gc:#00648a"><span class="tn-i">🏠</span><span class="tn-t">Главная</span></a><div data-g></div></div>' +
      '<div class="tn-foot" data-f><a href="/instrumenty">Все инструменты →</a></div>';
    var bd = D.createElement('div'); bd.id = 'tn-bd';
    var btn = D.createElement('button'); btn.id = 'tn-btn'; btn.type = 'button'; btn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Разделы</span>';
    D.body.appendChild(nav); D.body.appendChild(bd); D.body.appendChild(btn);
    var close = function () { nav.classList.remove('open'); };
    btn.onclick = function () { nav.classList.add('open'); var i = nav.querySelector('.tn-q input'); if (i && matchMedia('(pointer:fine)').matches) i.focus(); };
    bd.onclick = close;
    window.tooloNav = { open: btn.onclick, close: close };
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    nav.querySelector('[data-x]').onclick = function () {
      if (!mq.matches) return close();
      setMode(mode === 'mini' ? 'open' : 'mini');
      this.title = mode === 'mini' ? 'Развернуть панель' : 'Свернуть панель';
    };
    (mq.addEventListener ? mq.addEventListener('change', function () { setMode(mode); close(); }) : mq.addListener(function () { setMode(mode); }));
    if (!mq.matches) nav.querySelector('[data-x]').textContent = '✕';
    mq.addEventListener && mq.addEventListener('change', function () { nav.querySelector('[data-x]').textContent = mq.matches ? '«' : '✕'; });
    // установка сайта как приложения: Android/компьютер — системное окно, iPhone — подсказка
    var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!standalone) {
      var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      var f = nav.querySelector('[data-f]');
      f.insertAdjacentHTML('afterbegin', '<button type="button" data-inst style="all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;padding:9px 10px;margin:0 0 10px;border-radius:11px;background:color-mix(in srgb,#00afca 14%,transparent);color:var(--ink,#0f2430);font-weight:800;font-size:13.5px">📲 <span>Установить приложение</span></button><div data-ih hidden style="font-size:12.5px;line-height:1.45;margin:-4px 0 10px;color:var(--ink,#0f2430)"></div>');
      var deferred = null;
      window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
      window.addEventListener('appinstalled', function () { var b = f.querySelector('[data-inst]'); if (b) b.remove(); });
      f.querySelector('[data-inst]').onclick = function () {
        var h = f.querySelector('[data-ih]');
        if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; }); return; }
        h.hidden = !h.hidden;
        var lg = (P.match(/^\/(kk|en)(\/|$)/) || [])[1] || 'ru', TX = { ru: ['На iPhone: откройте сайт в Safari, нажмите <b>«Поделиться»</b> ⬆️ внизу экрана и выберите <b>«На экран Домой»</b>.', 'Откройте меню браузера ⋮ и выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.'], kk: ['iPhone-да: сайтты Safari-де ашып, экранның төменгі жағындағы <b>«Бөлісу»</b> ⬆️ батырмасын басып, <b>«Басты экранға»</b> таңдаңыз.', 'Браузер мәзірін ⋮ ашып, <b>«Қосымшаны орнату»</b> не <b>«Басты экранға қосу»</b> таңдаңыз.'], en: ['On iPhone: open the site in Safari, tap <b>Share</b> ⬆️ at the bottom and choose <b>Add to Home Screen</b>.', 'Open the browser menu ⋮ and choose <b>Install app</b> or <b>Add to Home screen</b>.'] }[lg];
        h.setAttribute('data-notr', ''); h.innerHTML = ios ? TX[0] : TX[1];
      };
    }
    var R = window.TOOLO_RATES, y = R && R.cur && R.years && R.years[R.cur()];
    if (y) nav.querySelector('[data-f]').insertAdjacentHTML('afterbegin', '<div class="tn-kv"><span>МРП ' + R.cur() + '</span><b>' + y.mrp.toLocaleString('ru-RU') + ' ₸</b></div><div class="tn-kv" style="margin-bottom:8px"><span>МЗП ' + R.cur() + '</span><b>' + y.mzp.toLocaleString('ru-RU') + ' ₸</b></div>');
    if (typeof TOOLO_TOOLS !== 'undefined') fill(nav); else { var s = D.createElement('script'); s.src = '/assets/catalog.js?v=3'; s.onload = function () { fill(nav); }; D.head.appendChild(s); }
  }

  function fill(nav) {
    var G = typeof TOOLO_GROUPS !== 'undefined' ? TOOLO_GROUPS : [], TT = typeof TOOLO_TOOLS !== 'undefined' ? TOOLO_TOOLS : [];
    var curTool = TT.find(function (x) { return x.url === bare; });
    var h = G.map(function (g) {
      var items = TT.filter(function (x) { return x.g === g.id; });
      var open = curTool && curTool.g === g.id;
      var row = function (x) { return '<a href="' + x.url + '"' + (x === curTool ? ' class="cur" aria-current="page"' : '') + ' data-k="' + esc((x.t + ' ' + x.d + ' ' + (x.k || '')).toLowerCase()) + '"><span>' + x.ico + '</span>' + esc(x.t) + '</a>'; };
      var body = g.sub ? g.sub.map(function (s) { var it = items.filter(function (x) { return (x.s || 'other') === s[0]; }); return it.length ? '<div class="tn-sh">' + esc(s[1]) + '</div>' + it.map(row).join('') : ''; }).join('') : items.map(row).join('');
      return '<div style="--gc:' + g.color + '"><button type="button" class="tn-g' + (open ? ' on' : '') + '" aria-expanded="' + !!open + '" data-g="' + g.id + '" title="' + esc(g.t) + '"><span class="tn-i">' + g.ico + '</span><span class="tn-t">' + esc(g.t) + '</span><span class="tn-c">' + items.length + '</span><span class="tn-ch">▶</span></button>' +
        '<div class="tn-sub' + (open ? ' open' : '') + '">' + body + '<a class="tn-all" href="/instrumenty#' + g.id + '"><span>→</span>Весь раздел</a></div></div>';
    }).join('');
    var box = nav.querySelector('[data-g]'); box.innerHTML = h;
    box.onclick = function (e) {
      var b = e.target.closest('button[data-g]'); if (!b) return;
      if (D.documentElement.classList.contains('tn-mini')) { setMode('open'); }
      var sub = b.nextElementSibling, was = b.getAttribute('aria-expanded') === 'true';
      box.querySelectorAll('button[data-g]').forEach(function (x) { if (x !== b) { x.setAttribute('aria-expanded', 'false'); x.nextElementSibling.classList.remove('open'); } });
      b.setAttribute('aria-expanded', String(!was)); sub.classList.toggle('open', !was);
    };
    var cur = box.querySelector('a.cur'); if (cur) setTimeout(function () { cur.scrollIntoView({ block: 'center' }); }, 50);
    var q = nav.querySelector('.tn-q input');
    q.oninput = function () {
      var v = q.value.trim().toLowerCase();
      box.querySelectorAll(':scope > div').forEach(function (gd) {
        var n = 0; gd.querySelectorAll('.tn-sub a[data-k]').forEach(function (a) { var ok = !v || a.dataset.k.indexOf(v) >= 0; a.style.display = ok ? '' : 'none'; if (ok) n++; });
        gd.querySelectorAll('.tn-sh').forEach(function (s) { var el = s.nextElementSibling, any = false; while (el && !el.classList.contains('tn-sh') && !el.classList.contains('tn-all')) { if (el.style.display !== 'none') any = true; el = el.nextElementSibling; } s.style.display = any ? '' : 'none'; });
        gd.style.display = !v || n ? '' : 'none';
        var b = gd.querySelector('button'); if (v) { b.setAttribute('aria-expanded', String(!!n)); gd.querySelector('.tn-sub').classList.toggle('open', !!n); }
      });
    };
    q.onkeydown = function (e) { if (e.key === 'Enter' && q.value.trim()) location.href = (window.tooloPath ? tooloPath('/instrumenty') : '/instrumenty') + '?q=' + encodeURIComponent(q.value.trim()); };
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', build); else build();
})();
