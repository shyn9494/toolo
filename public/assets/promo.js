/* toolo — блок «Сайт для вашего бизнеса» от Daiyn Studio после оглавления статьи.
   Лента карточек едет сама, её можно тянуть пальцем или мышью, карточки откликаются на касание. */
(function () {
  'use strict';
  if (document.getElementById('tl-promo')) return;
  var toc = document.querySelector('nav.toc');
  if (!toc) return;
  var L = /^\/(kk|en)\//.test(location.pathname) ? location.pathname.slice(1, 3) : 'ru';
  var T = {
    ru: { ad: 'Реклама', h: 'Нужен сайт для бизнеса?', p: 'Daiyn Studio делает сайты для СТО, моек, шиномонтажа и мастеров в Астане. Готово за день.', b: 'Посмотреть дизайны →',
      c: [['Поверните ключ', 'Автосервис'], ['Сотрите пыль', 'Автомойка'], ['Вытащите саморез', 'Шиномонтаж'], ['Вкрутите лампочку', 'Мастер'], ['Поднимите машину', 'Автосервис'], ['Коснитесь капли', 'Автомойка'], ['Прокатите шину', 'Шиномонтаж'], ['Закройте кран', 'Мастер']] },
    kk: { ad: 'Жарнама', h: 'Бизнеске сайт керек пе?', p: 'Daiyn Studio Астанадағы СТО, жуу орындары, шина жөндеу және шеберлер үшін сайт жасайды. Бір күнде дайын.', b: 'Дизайндарды көру →',
      c: [['Кілтті бұраңыз', 'Автосервис'], ['Шаңды сүртіңіз', 'Көлік жуу'], ['Бұранданы суырыңыз', 'Шина жөндеу'], ['Шамды бұраңыз', 'Шебер'], ['Көлікті көтеріңіз', 'Автосервис'], ['Тамшыны түртіңіз', 'Көлік жуу'], ['Шинаны домалатыңыз', 'Шина жөндеу'], ['Кранды жабыңыз', 'Шебер']] },
    en: { ad: 'Ad', h: 'Need a website for your business?', p: 'Daiyn Studio builds websites for car services, car washes, tyre shops and craftsmen in Astana. Ready in a day.', b: 'See the designs →',
      c: [['Turn the key', 'Car service'], ['Wipe the dust', 'Car wash'], ['Pull the screw', 'Tyre shop'], ['Screw in the bulb', 'Handyman'], ['Lift the car', 'Car service'], ['Touch the drop', 'Car wash'], ['Roll the tyre', 'Tyre shop'], ['Close the tap', 'Handyman']] }
  }[L];
  var URL_ = 'https://daiyn-studio.pages.dev/';
  var ICO = ['🔑', '🫧', '🔩', '💡', '🛠️', '💧', '🛞', '🚰'];
  var BG = ['#0f2a3a,#1d5b78', '#1b3b2f,#2f7a5c', '#2b2140,#5a3d8a', '#3a2a10,#8a6220', '#14303f,#2b6f8f', '#10313a,#1f7a86', '#2a2a2a,#5c5c5c', '#3a1d1d,#8a3a3a'];
  var css = '#tl-promo{position:relative;margin:18px 0;border:1px solid var(--line,#dbe4ea);border-radius:18px;background:var(--panel,#fff);overflow:hidden;font-family:inherit}' +
    '#tl-promo .pr-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:4px 16px 6px}' +
    '#tl-promo .pr-top b{font-size:16px;color:var(--ink,#0f2433)}#tl-promo .pr-top p{flex:1 1 260px;margin:0;font-size:13.5px;color:var(--muted,#5b6b78)}' +
    '#tl-promo .pr-ad{display:block;padding:10px 16px 0;font-size:11px;color:var(--muted,#8595ad);letter-spacing:.03em}' +
    '#tl-promo .pr-go{display:inline-block;padding:8px 14px;border-radius:999px;background:var(--gold,#e8b23a);color:#1d1600;font-weight:800;font-size:13.5px;text-decoration:none;white-space:nowrap}' +
    '#tl-promo .pr-go:hover{filter:brightness(1.05)}' +
    '#tl-promo .pr-rail{display:flex;gap:10px;padding:8px 16px 14px;overflow-x:auto;scrollbar-width:none;cursor:grab;touch-action:pan-x}' +
    '#tl-promo .pr-rail::-webkit-scrollbar{display:none}#tl-promo .pr-rail.drag{cursor:grabbing}' +
    '#tl-promo .pr-c{flex:none;width:156px;height:118px;border-radius:14px;color:#fff;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;text-decoration:none;position:relative;overflow:hidden;transition:transform .25s ease,box-shadow .25s ease;user-select:none}' +
    '#tl-promo .pr-c:hover,#tl-promo .pr-c.on{transform:translateY(-3px) rotate(-1deg);box-shadow:0 10px 24px rgba(0,0,0,.18)}' +
    '#tl-promo .pr-c i{font-style:normal;font-size:24px;transition:transform .4s ease}#tl-promo .pr-c:hover i,#tl-promo .pr-c.on i{transform:scale(1.25) rotate(-12deg)}' +
    '#tl-promo .pr-c b{font-size:13px;line-height:1.2;display:block}#tl-promo .pr-c span{font-size:11px;opacity:.75;display:block;margin-top:2px}' +
    '#tl-promo .pr-c::after{content:"";position:absolute;inset:0;background:radial-gradient(120px 80px at var(--x,50%) var(--y,50%),rgba(255,255,255,.22),transparent 70%);opacity:0;transition:opacity .2s}' +
    '#tl-promo .pr-c:hover::after{opacity:1}' +
    '@media (prefers-reduced-motion:reduce){#tl-promo .pr-c,#tl-promo .pr-c i{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('aside'); box.id = 'tl-promo'; box.setAttribute('aria-label', T.h); box.setAttribute('data-notr', '');
  var cards = T.c.concat(T.c).map(function (c, i) {
    var k = i % T.c.length;
    return '<a class="pr-c" href="' + URL_ + '" target="_blank" rel="noopener" style="background:linear-gradient(135deg,' + BG[k] + ')" tabindex="' + (i < T.c.length ? 0 : -1) + '"><i>' + ICO[k] + '</i><div><b>' + c[0] + '</b><span>' + c[1] + '</span></div></a>';
  }).join('');
  box.innerHTML = '<span class="pr-ad">' + T.ad + ' · Daiyn Studio</span><div class="pr-top"><b>' + T.h + '</b><p>' + T.p + '</p><a class="pr-go" href="' + URL_ + '" target="_blank" rel="noopener">' + T.b + '</a></div><div class="pr-rail">' + cards + '</div>';
  toc.parentNode.insertBefore(box, toc.nextSibling);

  var rail = box.querySelector('.pr-rail');
  // блик за пальцем или мышью
  rail.addEventListener('pointermove', function (e) {
    var c = e.target.closest('.pr-c'); if (!c) return;
    var r = c.getBoundingClientRect(); c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px');
  });
  // перетаскивание мышью (на телефоне лента листается пальцем сама)
  var down = false, sx = 0, sl = 0, moved = false;
  rail.addEventListener('mousedown', function (e) { down = true; moved = false; sx = e.pageX; sl = rail.scrollLeft; rail.classList.add('drag'); });
  window.addEventListener('mouseup', function () { down = false; rail.classList.remove('drag'); });
  rail.addEventListener('mousemove', function (e) { if (!down) return; var d = e.pageX - sx; if (Math.abs(d) > 4) moved = true; rail.scrollLeft = sl - d; });
  rail.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
  // лента едет сама, пока её не трогают; по кругу без скачка
  var paused = false, last = 0, pos = 0, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  ['mouseenter', 'touchstart', 'focusin'].forEach(function (ev) { rail.addEventListener(ev, function () { paused = true; }, { passive: true }); });
  ['mouseleave', 'touchend', 'focusout'].forEach(function (ev) { rail.addEventListener(ev, function () { setTimeout(function () { paused = false; }, 1500); }, { passive: true }); });
  // подсветка карточки по кругу, чтобы было видно, что их можно трогать
  var hi = 0; setInterval(function () { var cs = rail.querySelectorAll('.pr-c'); cs.forEach(function (c) { c.classList.remove('on'); }); if (!paused && cs[hi]) cs[hi].classList.add('on'); hi = (hi + 1) % T.c.length; }, 2200);
  function tick(t) {
    if (!reduce && !paused && !down && document.visibilityState === 'visible') {
      var dt = last ? Math.min(t - last, 50) : 16;
      if (Math.abs(rail.scrollLeft - pos) > 2) pos = rail.scrollLeft; // человек листал сам — продолжаем с его места
      pos += dt * 0.03;
      var half = rail.scrollWidth / 2;
      if (pos >= half) pos -= half;
      rail.scrollLeft = pos;
    }
    last = t; requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    var started = false;
    new IntersectionObserver(function (es) { if (es[0].isIntersecting && !started) { started = true; requestAnimationFrame(tick); } }).observe(box);
  }
})();
