/* toolo — блок «Сайт для вашего бизнеса» от Daiyn Studio после оглавления статьи.
   Карточки — живые мини-сцены: ключ крутит гайку, губка стирает пыль, саморез выходит из шины, лампочка загорается.
   Сцены играют сами по очереди, а по касанию или наведению — сразу; после сцены карточка зовёт на сайт студии. */
(function () {
  'use strict';
  if (document.getElementById('tl-promo')) return;
  var toc = document.querySelector('nav.toc');
  if (!toc) return;
  var L = /^\/(kk|en)\//.test(location.pathname) ? location.pathname.slice(1, 3) : 'ru';
  var T = {
    ru: { ad: 'Реклама', h: 'Нужен сайт для бизнеса?', p: 'Daiyn Studio делает сайты для СТО, моек, шиномонтажа и мастеров в Астане. Готово за день.', b: 'Посмотреть дизайны →', d: 'Такой сайт — за день →', t: 'Нажмите',
      c: [['Поверните ключ', 'Автосервис'], ['Сотрите пыль', 'Автомойка'], ['Вытащите саморез', 'Шиномонтаж'], ['Вкрутите лампочку', 'Мастер'], ['Поднимите машину', 'Автосервис'], ['Коснитесь капли', 'Автомойка'], ['Прокатите шину', 'Шиномонтаж'], ['Закройте кран', 'Мастер']] },
    kk: { ad: 'Жарнама', h: 'Бизнеске сайт керек пе?', p: 'Daiyn Studio Астанадағы СТО, жуу орындары, шина жөндеу және шеберлер үшін сайт жасайды. Бір күнде дайын.', b: 'Дизайндарды көру →', d: 'Мұндай сайт — бір күнде →', t: 'Басыңыз',
      c: [['Кілтті бұраңыз', 'Автосервис'], ['Шаңды сүртіңіз', 'Көлік жуу'], ['Бұранданы суырыңыз', 'Шина жөндеу'], ['Шамды бұраңыз', 'Шебер'], ['Көлікті көтеріңіз', 'Автосервис'], ['Тамшыны түртіңіз', 'Көлік жуу'], ['Шинаны домалатыңыз', 'Шина жөндеу'], ['Кранды жабыңыз', 'Шебер']] },
    en: { ad: 'Ad', h: 'Need a website for your business?', p: 'Daiyn Studio builds websites for car services, car washes, tyre shops and craftsmen in Astana. Ready in a day.', b: 'See the designs →', d: 'A site like this in a day →', t: 'Tap',
      c: [['Turn the key', 'Car service'], ['Wipe the dust', 'Car wash'], ['Pull the screw', 'Tyre shop'], ['Screw in the bulb', 'Handyman'], ['Lift the car', 'Car service'], ['Touch the drop', 'Car wash'], ['Roll the tyre', 'Tyre shop'], ['Close the tap', 'Handyman']] }
  }[L];
  var URL_ = 'https://daiyn-studio.pages.dev/';
  var BG = ['#0f2a3a,#1d5b78', '#1b3b2f,#2f7a5c', '#2b2140,#5a3d8a', '#3a2a10,#8a6220', '#14303f,#2b6f8f', '#10313a,#1f7a86', '#2a2a2a,#5c5c5c', '#3a1d1d,#8a3a3a'];
  var G = '#f2b705', W = '#ffffff', S = 'rgba(255,255,255,.55)';
  var car = function (cl) { return '<g class="' + cl + '"><path d="M38 60 l8-14 c2-3 4-4 8-4 h30 c4 0 6 1 9 4 l12 14 h6 c3 0 5 2 5 5 v6 h-86 v-6 c0-3 3-5 6-5z" fill="' + W + '" opacity=".92"/><path d="M54 46 h12 v12 h-20z M70 46 h14 l9 12 h-23z" fill="#9fd3e6"/><circle cx="56" cy="72" r="7" fill="#1b2a33" stroke="' + W + '" stroke-width="2"/><circle cx="104" cy="72" r="7" fill="#1b2a33" stroke="' + W + '" stroke-width="2"/></g>'; };
  // Восемь сцен на своём SVG: ничего не подгружается
  var SC = [
    // 0 ключ и гайка
    '<polygon class="s-nut" points="80,30 96,39 96,57 80,66 64,57 64,39" fill="#cfd8dc" stroke="' + W + '" stroke-width="2"/><circle cx="80" cy="48" r="7" fill="#1d5b78"/>' +
      '<g class="s-wr"><path d="M80 48 L134 20" stroke="' + G + '" stroke-width="9" stroke-linecap="round"/><path d="M68 40 a14 14 0 1 0 22 -2 l-6 6 -6-2 -2-6z" fill="' + G + '"/></g><g class="s-ok" opacity="0"><circle cx="128" cy="68" r="10" fill="#22c55e"/><path d="M123 68 l4 4 7-8" stroke="#fff" stroke-width="3" fill="none"/></g>',
    // 1 пыль на машине и губка
    car('') + '<rect class="s-dust" x="30" y="38" width="100" height="42" fill="#8a7a5a" opacity=".85"/><g class="s-sp"><rect x="-14" y="-9" width="28" height="18" rx="5" fill="' + G + '"/><circle cx="-6" cy="-12" r="3" fill="#fff" opacity=".8"/><circle cx="4" cy="-14" r="2" fill="#fff" opacity=".8"/></g><g class="s-ok" opacity="0"><path d="M118 32 l3 7 7 3 -7 3 -3 7 -3-7 -7-3 7-3z" fill="#fff"/></g>',
    // 2 шина и саморез
    '<g class="s-ty"><circle cx="80" cy="50" r="30" fill="#1b1b1b" stroke="#444" stroke-width="6"/><circle cx="80" cy="50" r="13" fill="#9aa5ab"/><circle cx="80" cy="50" r="4" fill="#555"/></g><g class="s-sc"><path d="M104 32 l14 -10" stroke="#cfd8dc" stroke-width="4" stroke-linecap="round"/><circle cx="119" cy="21" r="4" fill="#cfd8dc"/></g><g class="s-air" opacity="0" stroke="' + S + '" stroke-width="2" stroke-linecap="round"><path d="M114 40 l12 -4"/><path d="M116 48 l12 0"/></g>',
    // 3 лампочка
    '<rect x="72" y="8" width="16" height="6" fill="#9aa5ab"/><g class="s-bl"><path d="M80 66 c-14 0-22-10-22-22 c0-12 10-20 22-20 s22 8 22 20 c0 12-8 22-22 22z" class="s-gl" fill="#d6dde1"/><rect x="72" y="14" width="16" height="10" rx="2" fill="#b0bcc2"/><path d="M74 46 l6 8 6-8" stroke="#8a6220" stroke-width="2" fill="none"/></g><g class="s-ray" opacity="0" stroke="' + G + '" stroke-width="3" stroke-linecap="round"><path d="M46 44 h-10"/><path d="M114 44 h10"/><path d="M54 22 l-7-7"/><path d="M106 22 l7-7"/><path d="M80 76 v8"/></g>',
    // 4 подъёмник
    '<rect x="20" y="82" width="120" height="4" fill="' + S + '"/><g class="s-lift"><rect x="34" y="72" width="92" height="4" fill="' + G + '"/>' + car('') + '</g><rect class="s-post" x="76" y="76" width="8" height="8" fill="' + G + '"/>',
    // 5 капля
    car('s-car5') + '<path class="s-drop" d="M80 8 c6 9 9 13 9 17 a9 9 0 0 1 -18 0 c0-4 3-8 9-17z" fill="#7dd3fc"/><circle class="s-ring" cx="80" cy="44" r="4" fill="none" stroke="#7dd3fc" stroke-width="2" opacity="0"/><g class="s-ok" opacity="0"><path d="M120 30 l3 7 7 3 -7 3 -3 7 -3-7 -7-3 7-3z" fill="#fff"/><path d="M42 36 l2 4 4 2 -4 2 -2 4 -2-4 -4-2 4-2z" fill="#fff"/></g>',
    // 6 шина катится
    '<rect x="10" y="80" width="140" height="3" fill="' + S + '"/><g class="s-roll"><g class="s-spin"><circle cx="0" cy="0" r="20" fill="#1b1b1b" stroke="#444" stroke-width="5"/><circle cx="0" cy="0" r="8" fill="#9aa5ab"/><path d="M0 -20 v6 M0 20 v-6 M-20 0 h6 M20 0 h-6" stroke="#666" stroke-width="3"/></g></g>',
    // 7 кран
    '<rect x="40" y="26" width="56" height="12" rx="4" fill="#cfd8dc"/><rect x="84" y="38" width="12" height="16" rx="3" fill="#cfd8dc"/><g class="s-hd"><rect x="58" y="12" width="22" height="6" rx="3" fill="' + G + '"/><rect x="66" y="16" width="6" height="12" fill="' + G + '"/></g><path class="s-dr" d="M90 58 c3 5 5 7 5 9 a5 5 0 0 1 -10 0 c0-2 2-4 5-9z" fill="#7dd3fc"/><g class="s-ok" opacity="0"><circle cx="122" cy="66" r="10" fill="#22c55e"/><path d="M117 66 l4 4 7-8" stroke="#fff" stroke-width="3" fill="none"/></g>'
  ];
  var css = '#tl-promo{position:relative;margin:18px 0;border:1px solid var(--line,#dbe4ea);border-radius:18px;background:var(--panel,#fff);overflow:hidden;font-family:inherit}' +
    '#tl-promo .pr-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:4px 16px 6px}' +
    '#tl-promo .pr-top b{font-size:16px;color:var(--ink,#0f2433)}#tl-promo .pr-top p{flex:1 1 260px;margin:0;font-size:13.5px;color:var(--muted,#5b6b78)}' +
    '#tl-promo .pr-ad{display:block;padding:10px 16px 0;font-size:11px;color:var(--muted,#8595ad);letter-spacing:.03em}' +
    '#tl-promo .pr-go{display:inline-block;padding:8px 14px;border-radius:999px;background:var(--gold,#e8b23a);color:#1d1600;font-weight:800;font-size:13.5px;text-decoration:none;white-space:nowrap}' +
    '#tl-promo .pr-rail{display:flex;gap:10px;padding:8px 16px 14px;overflow-x:auto;scrollbar-width:none;cursor:grab;touch-action:pan-x}' +
    '#tl-promo .pr-rail::-webkit-scrollbar{display:none}#tl-promo .pr-rail.drag{cursor:grabbing}' +
    '#tl-promo .pr-c{flex:none;width:184px;height:150px;border-radius:14px;color:#fff;padding:0;display:flex;flex-direction:column;text-decoration:none;position:relative;overflow:hidden;transition:transform .25s ease,box-shadow .25s ease;user-select:none;-webkit-tap-highlight-color:transparent}' +
    '#tl-promo .pr-c:hover,#tl-promo .pr-c.play{transform:translateY(-3px);box-shadow:0 10px 24px rgba(0,0,0,.2)}' +
    '#tl-promo .pr-c svg{display:block;width:100%;height:92px;flex:none}' +
    '#tl-promo .pr-c .tx{padding:4px 12px 10px}#tl-promo .pr-c b{font-size:13px;line-height:1.2;display:block}#tl-promo .pr-c span{font-size:11px;opacity:.75;display:block;margin-top:2px}' +
    '#tl-promo .pr-c em{position:absolute;left:8px;right:8px;bottom:8px;padding:7px 8px;border-radius:9px;background:' + G + ';color:#1d1600;font-weight:800;font-size:12px;line-height:1.25;font-style:normal;text-align:center;opacity:0;transform:translateY(8px);transition:opacity .3s,transform .3s}' +
    '#tl-promo .pr-c.done em{opacity:1;transform:none}' +
    '#tl-promo .pr-c .hint{position:absolute;top:8px;right:8px;font-size:10px;font-weight:800;padding:2px 7px;border-radius:99px;background:rgba(255,255,255,.18);transition:opacity .2s}#tl-promo .pr-c.play .hint,#tl-promo .pr-c.done .hint{opacity:0}' +
    '#tl-promo svg *{transform-box:fill-box}' +
    // 0 ключ
    '#tl-promo .s-wr,#tl-promo .s-nut{transform-origin:80px 48px;transform-box:view-box}#tl-promo .play .s-wr{animation:prw 1.6s ease-in-out}#tl-promo .play .s-nut{animation:prn 1.6s ease-in-out}' +
    '@keyframes prw{0%,100%{transform:rotate(0)}25%{transform:rotate(-70deg)}40%{transform:rotate(-10deg)}65%{transform:rotate(-80deg)}80%{transform:rotate(-10deg)}}' +
    '@keyframes prn{0%{transform:rotate(0)}25%,40%{transform:rotate(-70deg)}65%,100%{transform:rotate(-140deg)}}' +
    '#tl-promo .done .s-ok{opacity:1;transition:opacity .3s}' +
    // 1 губка и пыль
    '#tl-promo .s-sp{transform:translate(30px,50px)}#tl-promo .play .s-sp{animation:prsp 1.6s ease-in-out forwards}' +
    '@keyframes prsp{0%{transform:translate(30px,48px)}25%{transform:translate(130px,52px)}50%{transform:translate(40px,62px)}75%{transform:translate(130px,70px)}100%{transform:translate(150px,40px);opacity:0}}' +
    '#tl-promo .s-dust{transform-origin:left}#tl-promo .play .s-dust{animation:prd 1.5s ease-in forwards}#tl-promo .done .s-dust,#tl-promo .done .s-sp{opacity:0}' +
    '@keyframes prd{to{opacity:0;clip-path:inset(0 0 0 100%)}}' +
    // 2 саморез и шина
    '#tl-promo .play .s-sc{animation:prsc 1.4s ease-in forwards}@keyframes prsc{0%{transform:none}50%{transform:translate(10px,-8px) rotate(30deg)}100%{transform:translate(26px,60px) rotate(160deg);opacity:0}}' +
    '#tl-promo .s-ty{transform-origin:center}#tl-promo .play .s-ty{animation:prty 1.4s ease-out}@keyframes prty{0%,40%{transform:scale(.92,.86)}70%{transform:scale(1.05)}100%{transform:none}}' +
    '#tl-promo .play .s-air{animation:prair .7s .3s 2}@keyframes prair{0%,100%{opacity:0}50%{opacity:1}}#tl-promo .done .s-sc{opacity:0}' +
    // 3 лампочка
    '#tl-promo .s-bl{transform:translateY(14px)}#tl-promo .play .s-bl{animation:prbl 1s ease-out forwards}@keyframes prbl{0%{transform:translateY(14px) rotate(0)}30%{transform:translateY(9px) rotate(-8deg)}60%{transform:translateY(4px) rotate(8deg)}100%{transform:none}}' +
    '#tl-promo .done .s-bl{transform:none}#tl-promo .done .s-gl{fill:#ffe27a;filter:drop-shadow(0 0 10px #f2b705)}#tl-promo .done .s-ray{opacity:1;transition:opacity .3s}' +
    // 4 подъёмник
    '#tl-promo .play .s-lift,#tl-promo .done .s-lift{transform:translateY(-28px);transition:transform 1.2s cubic-bezier(.3,.7,.3,1)}#tl-promo .s-post{transform-origin:bottom}#tl-promo .play .s-post,#tl-promo .done .s-post{transform:scaleY(4.5);transition:transform 1.2s cubic-bezier(.3,.7,.3,1)}' +
    '#tl-promo .s-lift,#tl-promo .s-post{transition:transform .6s}' +
    // 5 капля
    '#tl-promo .play .s-drop{animation:prdr .8s ease-in forwards}@keyframes prdr{0%{transform:none}80%{transform:translateY(22px);opacity:1}100%{transform:translateY(24px) scale(1.4,.3);opacity:0}}' +
    '#tl-promo .play .s-ring{animation:prrg .7s .65s ease-out forwards;transform-origin:center}@keyframes prrg{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(6)}}' +
    '#tl-promo .done .s-drop{opacity:0}#tl-promo .done .s-car5{filter:drop-shadow(0 0 6px rgba(255,255,255,.7))}' +
    // 6 шина катится
    '#tl-promo .s-roll{transform:translate(30px,58px);transform-box:view-box}#tl-promo .s-spin{transform-box:view-box;transform-origin:0 0}#tl-promo .play .s-roll{animation:prro 1.5s ease-in-out forwards}#tl-promo .play .s-spin{animation:prsn 1.5s ease-in-out forwards}#tl-promo .done .s-roll{transform:translate(128px,58px)}' +
    '@keyframes prro{to{transform:translate(128px,58px)}}@keyframes prsn{to{transform:rotate(280deg)}}' +
    // 7 кран
    '#tl-promo .s-hd{transform-origin:69px 22px;transform-box:view-box}#tl-promo .play .s-hd,#tl-promo .done .s-hd{transform:rotate(90deg);transition:transform .8s ease-in-out}#tl-promo .s-dr{animation:prdrip 1.2s ease-in infinite}#tl-promo .play .s-dr,#tl-promo .done .s-dr{animation:none;opacity:0;transition:opacity .4s .5s}' +
    '@keyframes prdrip{0%{transform:none;opacity:1}80%{transform:translateY(16px);opacity:1}100%{transform:translateY(18px);opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){#tl-promo *{animation:none!important;transition:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('aside'); box.id = 'tl-promo'; box.setAttribute('aria-label', T.h); box.setAttribute('data-notr', '');
  var cards = T.c.concat(T.c).map(function (c, i) {
    var k = i % T.c.length;
    return '<a class="pr-c" data-k="' + k + '" href="' + URL_ + '" target="_blank" rel="noopener" style="background:linear-gradient(135deg,' + BG[k] + ')" tabindex="' + (i < T.c.length ? 0 : -1) + '"' + (i >= T.c.length ? ' aria-hidden="true"' : '') + '>' +
      '<svg viewBox="0 0 160 92" aria-hidden="true">' + SC[k] + '</svg><i class="hint">' + T.t + '</i><div class="tx"><b>' + c[0] + '</b><span>' + c[1] + '</span></div><em>' + T.d + '</em></a>';
  }).join('');
  box.innerHTML = '<span class="pr-ad">' + T.ad + ' · Daiyn Studio</span><div class="pr-top"><b>' + T.h + '</b><p>' + T.p + '</p><a class="pr-go" href="' + URL_ + '" target="_blank" rel="noopener">' + T.b + '</a></div><div class="pr-rail">' + cards + '</div>';
  toc.parentNode.insertBefore(box, toc.nextSibling);

  var rail = box.querySelector('.pr-rail');
  // сцена: играет ~1,6 с, затем карточка показывает приглашение; через 5 с возвращается в исходное
  function play(c) {
    if (!c || c.classList.contains('play')) return;
    clearTimeout(c._t1); clearTimeout(c._t2);
    c.classList.remove('done'); void c.offsetWidth; c.classList.add('play');
    c._t1 = setTimeout(function () { c.classList.remove('play'); c.classList.add('done'); }, 1650);
    c._t2 = setTimeout(function () { c.classList.remove('done'); }, 6500);
  }
  rail.addEventListener('mouseover', function (e) { var c = e.target.closest('.pr-c'); if (c && !c.contains(e.relatedTarget)) play(c); });
  // касание: первое касание играет сцену, второе (когда видно приглашение) открывает сайт
  rail.addEventListener('click', function (e) {
    var c = e.target.closest('.pr-c'); if (!c) return;
    if (moved) { e.preventDefault(); moved = false; return; }
    if (!c.classList.contains('done')) { e.preventDefault(); play(c); }
  }, true);
  // перетаскивание мышью (на телефоне лента листается пальцем сама)
  var down = false, sx = 0, sl = 0, moved = false;
  rail.addEventListener('mousedown', function (e) { down = true; moved = false; sx = e.pageX; sl = rail.scrollLeft; rail.classList.add('drag'); e.preventDefault(); });
  window.addEventListener('mouseup', function () { down = false; rail.classList.remove('drag'); });
  rail.addEventListener('mousemove', function (e) { if (!down) return; var d = e.pageX - sx; if (Math.abs(d) > 4) moved = true; rail.scrollLeft = sl - d; });
  // лента едет сама, пока её не трогают; по кругу без скачка
  var paused = false, last = 0, pos = 0, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  ['mouseenter', 'touchstart', 'focusin'].forEach(function (ev) { rail.addEventListener(ev, function () { paused = true; }, { passive: true }); });
  ['mouseleave', 'touchend', 'focusout'].forEach(function (ev) { rail.addEventListener(ev, function () { setTimeout(function () { paused = false; }, 2500); }, { passive: true }); });
  // сами по очереди играем сцену у карточки, которая сейчас ближе к центру ленты
  setInterval(function () {
    if (paused || reduce || document.visibilityState !== 'visible') return;
    var r = rail.getBoundingClientRect(), mid = r.left + r.width / 2, best = null, bd = 1e9;
    rail.querySelectorAll('.pr-c').forEach(function (c) { var b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < bd && b.right > r.left && b.left < r.right) { bd = d; best = c; } });
    play(best);
  }, 2600);
  function tick(t) {
    if (!reduce && !paused && !down && document.visibilityState === 'visible') {
      var dt = last ? Math.min(t - last, 50) : 16;
      if (Math.abs(rail.scrollLeft - pos) > 2) pos = rail.scrollLeft; // человек листал сам — продолжаем с его места
      pos += dt * 0.025;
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
