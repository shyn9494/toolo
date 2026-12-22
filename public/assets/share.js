/* toolo — кнопки «Поделиться»: открывают WhatsApp или Telegram со ссылкой на страницу, ничего не отправляют на сервер. */
(function () {
  'use strict';
  if (/^\/statistika/.test(location.pathname) || document.getElementById('tl-share')) return;
  var lang = (document.documentElement.lang || 'ru').slice(0, 2);
  var L = ({ ru: ['Поделиться', 'Скопировать ссылку', 'Ссылка скопирована'], kk: ['Бөлісу', 'Сілтемені көшіру', 'Сілтеме көшірілді'], en: ['Share', 'Copy link', 'Link copied'] })[lang] || ['Поделиться', 'Скопировать ссылку', 'Ссылка скопирована'];
  function mount() {
    var anchor = document.querySelector('.related') || document.querySelector('footer');
    if (!anchor || !document.querySelector('h1')) return;
    var url = location.origin + location.pathname, title = document.title.replace(/\s*\|\s*toolo\s*$/, '');
    var st = document.createElement('style');
    st.textContent = '#tl-share{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:18px 0 6px}#tl-share b{margin-right:4px}#tl-share a,#tl-share button{font-weight:600;font-size:14px;line-height:1;font-family:inherit;padding:9px 14px;border-radius:999px;border:1px solid var(--line,#e4e9f0);background:var(--panel,#fff);color:var(--ink,#0b1220);text-decoration:none;cursor:pointer}#tl-share a:hover,#tl-share button:hover{border-color:var(--accent,#00648a)}';
    document.head.appendChild(st);
    var box = document.createElement('div'); box.id = 'tl-share';
    var t = encodeURIComponent(title + ' — ' + url), u = encodeURIComponent(url), tt = encodeURIComponent(title);
    box.innerHTML = '<b></b><a target="_blank" rel="noopener" href="https://wa.me/?text=' + t + '">WhatsApp</a><a target="_blank" rel="noopener" href="https://t.me/share/url?url=' + u + '&text=' + tt + '">Telegram</a><button type="button"></button>';
    box.querySelector('b').textContent = L[0];
    var bt = box.querySelector('button'); bt.textContent = L[1];
    bt.onclick = function () {
      var done = function () { bt.textContent = L[2]; setTimeout(function () { bt.textContent = L[1]; }, 2000); };
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      try { navigator.clipboard.writeText(url).then(done, done); } catch (e) { done(); }
    };
    var rel = document.querySelector('.related'), wrap = document.querySelector('.wrap');
    if (rel) rel.parentNode.insertBefore(box, rel);
    else if (wrap) wrap.appendChild(box);
    else anchor.parentNode.insertBefore(box, anchor);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
