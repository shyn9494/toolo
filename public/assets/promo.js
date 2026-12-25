/* toolo — реклама Daiyn Studio после оглавления статьи, в стиле сайта студии: тёмная стена, подсветка цветом дизайна,
   «вывеска» со снимком живого сайта и кнопкой «Нажмите и попробуйте». Широкий и низкий баннер.
   Список дизайнов берётся с сайта студии (designs.js), при сбое — короткий запасной список. */
(function () {
  'use strict';
  function mount() {
  var toc = document.querySelector('nav.toc'), slot = document.getElementById('tl-promo-slot');
  if (document.getElementById('tl-promo') || (!toc && !slot)) return;
  var L = /^\/(kk|en)\//.test(location.pathname) ? location.pathname.slice(1, 3) : 'ru';
  var ORIGIN = 'https://daiyn-studio.pages.dev';
  var T = {
    ru: { ad: 'Реклама', h: 'Сайт, который хочется потрогать', p: 'Настоящий сайт с вашим названием за день. Крутите, трите, катайте — точно такой откроется у клиента.', tap: 'Нажмите и попробуйте', all: 'Все дизайны →',
      k: { sto: 'Автосервис', tire: 'Шиномонтаж', wash: 'Автомойка', master: 'Мастер' } },
    kk: { ad: 'Жарнама', h: 'Ұстап көргің келетін сайт', p: 'Сіздің атауыңызбен шынайы сайт бір күнде. Бұраңыз, сүртіңіз, домалатыңыз — клиентіңізде дәл осындай ашылады.', tap: 'Басып, байқап көріңіз', all: 'Барлық дизайн →',
      k: { sto: 'Автосервис', tire: 'Шиномонтаж', wash: 'Автожуу', master: 'Шебер' } },
    en: { ad: 'Ad', h: 'A website people want to touch', p: 'A real website with your name in a day. Turn, wipe, roll — your clients get exactly this.', tap: 'Tap and try it', all: 'All designs →',
      k: { sto: 'Car service', tire: 'Tyre shop', wash: 'Car wash', master: 'Handyman' } }
  }[L];
  var lg = L === 'kk' ? 'kk' : 'ru';
  var FALLBACK = [
    { k: 'tablo', n: ['sto'], ru: 'Табло', kk: 'Құралдар тақтасы', v: ['Поверните ключ', 'Кілтті бұраңыз'], hue: '#a9f2cd', img: '/assets/tablo.jpg' },
    { k: 'podem', n: ['sto'], ru: 'Подъёмник', kk: 'Көтергіш', v: ['Поднимите машину', 'Көлікті көтеріңіз'], hue: '#ffd21f', img: '/assets/podem.jpg' },
    { k: 'samorez', n: ['tire'], ru: 'Саморез', kk: 'Бұранда', v: ['Вытащите саморез', 'Бұранданы суырыңыз'], hue: '#ff8b3d', img: '/assets/samorez.jpg' },
    { k: 'sled', n: ['tire'], ru: 'След', kk: 'Із', v: ['Прокатите шину', 'Шинаны домалатыңыз'], hue: '#c9e0f6', img: '/assets/sled.jpg' },
    { k: 'pomoy', n: ['wash'], ru: 'Помой меня', kk: 'Мені жу', v: ['Сотрите пыль', 'Шаңды сүртіңіз'], hue: '#e6cf98', img: '/assets/pomoy.jpg' },
    { k: 'kaplya', n: ['wash'], ru: 'Капля', kk: 'Тамшы', v: ['Коснитесь капли', 'Тамшыны түртіңіз'], hue: '#83b6ff', img: '/assets/kaplya.jpg' },
    { k: 'lampa', n: ['master'], ru: 'Лампа', kk: 'Шам', v: ['Вкрутите лампочку', 'Шамды бұраңыз'], hue: '#ffcf70', img: '/assets/lampa.jpg' },
    { k: 'kran', n: ['master'], ru: 'Кран', kk: 'Кран', v: ['Закройте кран', 'Кранды жабыңыз'], hue: '#7cc4ff', img: '/assets/kran.jpg' }
  ];
  var css = '#tl-promo{--h:#ffc814;position:relative;margin:20px 0;border-radius:18px;overflow:hidden;color:#fff;font-family:inherit;isolation:isolate;' +
      'background:repeating-linear-gradient(90deg,#0004 0 2px,#fff0 2px 6px,#ffffff0b 6px 9px,#0000 9px 54px),linear-gradient(#2b3036,#1b1f24 55%,#101317)}' +
    '#tl-promo::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 46% 80% at 50% 0,color-mix(in srgb,var(--h) 42%,#0000),#0000 72%);pointer-events:none}' +
    '#tl-promo .dp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr) minmax(0,.9fr);gap:18px;align-items:center;padding:16px 18px}' +
    '#tl-promo .dp-ad{display:block;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#ffffff8c;font-weight:700}' +
    '#tl-promo .dp-logo{display:block;font-weight:900;font-size:17px;letter-spacing:-.04em;margin-top:6px}' +
    '#tl-promo h3{margin:6px 0 4px;font-size:21px;line-height:1.1;font-weight:900;letter-spacing:-.03em;color:#fff}' +
    '#tl-promo p{margin:0;font-size:13px;line-height:1.45;color:#dfe3e7}' +
    '#tl-promo .dp-ks{display:flex;flex-wrap:wrap;gap:2px 16px;margin-top:10px}' +
    '#tl-promo .dp-ks button{all:unset;cursor:pointer;font-size:14px;font-weight:500;opacity:.7;padding:6px 0}#tl-promo .dp-ks [aria-pressed=true]{opacity:1;font-weight:800;box-shadow:inset 0 -3px var(--h)}' +
    '#tl-promo .dp-box{position:relative;padding:7px;border-radius:5px;background:linear-gradient(#a7afb7,#4d555d 8%,#2c3238 50%,#5f6870 94%,#22272c);box-shadow:0 16px 30px #000a,0 0 70px color-mix(in srgb,var(--h) 50%,#0000);transition:box-shadow .5s}' +
    '#tl-promo .dp-sc{position:relative;display:block;aspect-ratio:3/2;overflow:hidden;border-radius:2px;background:#0c0d0f;text-decoration:none}' +
    '#tl-promo .dp-sc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .45s,transform .6s}' +
    '#tl-promo .dp-sc img.old{opacity:0}#tl-promo .dp-sc:hover img{transform:scale(1.03)}' +
    '#tl-promo .dp-sc::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(104deg,#fff0 30%,#ffffff26 31% 43%,#fff0 44%)}' +
    '#tl-promo .dp-tp{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:2;background:#fff;color:#000;font-weight:800;font-size:13px;padding:8px 14px;border-radius:6px;box-shadow:0 8px 24px #0009;white-space:nowrap;animation:dpbb 1.8s ease-in-out infinite}' +
    '@keyframes dpbb{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,-5px)}}' +
    '#tl-promo .dp-ds{display:grid;border-top:1px solid #ffffff3d}' +
    '#tl-promo .dp-ds button{all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid #ffffff3d;font-size:13px;line-height:1.25}' +
    '#tl-promo .dp-ds img{width:52px;height:34px;object-fit:cover;border-radius:3px;flex:none;opacity:.75}' +
    '#tl-promo .dp-ds b{display:block;font-size:13.5px}#tl-promo .dp-ds span span{color:#ffffffa6;font-size:12px}' +
    '#tl-promo .dp-ds [aria-pressed=true] img{opacity:1;box-shadow:0 0 0 2px var(--h)}#tl-promo .dp-ds [aria-pressed=true] b{color:var(--h)}' +
    '#tl-promo .dp-all{display:inline-block;margin-top:8px;font-size:13px;font-weight:800;color:#fff;text-decoration:none;box-shadow:inset 0 -2px var(--h)}' +
    '@media (max-width:760px){#tl-promo .dp{grid-template-columns:1fr;gap:10px;padding:14px}#tl-promo h3{font-size:18px}#tl-promo p{display:none}#tl-promo .dp-ks{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-top:6px}#tl-promo .dp-ks button{white-space:nowrap}#tl-promo .dp-ds img{height:44px}#tl-promo .dp-ds{grid-auto-flow:column;grid-auto-columns:46%;overflow-x:auto;border:0;gap:8px;scrollbar-width:none}#tl-promo .dp-ds button{border:0;flex-direction:column;align-items:flex-start;gap:4px}#tl-promo .dp-ds img{width:100%;height:56px}}' +
    '@media (prefers-reduced-motion:reduce){#tl-promo *{animation:none!important;transition:none!important}}';
  if (!document.getElementById('tl-promo-css')) { var st = document.createElement('style'); st.id = 'tl-promo-css'; st.textContent = css; document.head.appendChild(st); }
  var box = document.createElement('div'); box.id = 'tl-promo'; box.setAttribute('role', 'complementary'); box.setAttribute('aria-label', 'Daiyn Studio'); box.setAttribute('data-notr', '');
  box.innerHTML = '<div class="dp"><div><span class="dp-ad">' + T.ad + ' · Daiyn Studio</span><span class="dp-logo">Daiyn Studio</span><h3>' + T.h + '</h3><p>' + T.p + '</p><div class="dp-ks" role="group"></div></div>' +
    '<div class="dp-box"><a class="dp-sc" target="_blank" rel="noopener"><span class="dp-tp">' + T.tap + '</span></a></div>' +
    '<div><div class="dp-ds"></div><a class="dp-all" href="' + ORIGIN + '/" target="_blank" rel="noopener">' + T.all + '</a></div></div>';
  if (slot) slot.appendChild(box); else toc.parentNode.insertBefore(box, toc.nextSibling);

  var D = [], kind = 'master', cur = null, timer = null, touched = false;
  var ks = box.querySelector('.dp-ks'), ds = box.querySelector('.dp-ds'), sc = box.querySelector('.dp-sc');
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var list = function () { return D.filter(function (d) { return d.n.indexOf(kind) >= 0 && d.k !== 'plain'; }).slice(0, 4); };
  function show(d) {
    if (!d) return; cur = d;
    box.style.setProperty('--h', d.hue || '#ffc814');
    sc.href = ORIGIN + '/try?s=' + encodeURIComponent(d.k) + '&g=' + kind + '&l=' + lg;
    sc.setAttribute('aria-label', (d[lg] || d.ru) + ' — ' + T.tap);
    var old = sc.querySelector('img'), im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = ORIGIN + d.img;
    im.className = 'old'; sc.insertBefore(im, sc.firstChild);
    im.onload = function () { im.className = ''; if (old) { old.className = 'old'; setTimeout(function () { old.remove(); }, 500); } };
    ds.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === d.k)); });
  }
  function drawKind() {
    ks.innerHTML = Object.keys(T.k).map(function (k) { return '<button type="button" data-kd="' + k + '" aria-pressed="' + (k === kind) + '">' + T.k[k] + '</button>'; }).join('');
    ds.innerHTML = list().map(function (d) { return '<button type="button" data-k="' + esc(d.k) + '"><img src="' + ORIGIN + esc(d.img) + '" alt="" loading="lazy"><span><b>' + esc(d[lg] || d.ru) + '</b><span>' + esc(d.v[lg === 'kk' ? 1 : 0]) + '</span></span></button>'; }).join('');
    show(list()[0]);
  }
  ks.onclick = function (e) { var b = e.target.closest('[data-kd]'); if (!b) return; touched = true; kind = b.dataset.kd; drawKind(); };
  ds.onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; touched = true; show(D.find(function (d) { return d.k === b.dataset.k; })); };
  // по кругу: дизайны внутри вида, потом следующий вид — пока человек ничего не трогал
  function auto() {
    clearInterval(timer);
    timer = setInterval(function () {
      if (touched || document.visibilityState !== 'visible') return;
      var l = list(), i = l.indexOf(cur);
      if (i < l.length - 1) return show(l[i + 1]);
      var K = Object.keys(T.k); kind = K[(K.indexOf(kind) + 1) % K.length]; drawKind();
    }, 3800);
  }
  var started = false;
  function start(arr) { if (started) return; started = true; D = (arr && arr.length ? arr : FALLBACK).filter(function (d) { return d && d.k && d.img && d.n; }); drawKind(); auto(); }
  // список дизайнов с сайта студии загружаем, только когда баннер рядом
  function load() {
    var s = document.createElement('script'); s.src = ORIGIN + '/designs.js'; s.async = true;
    var fin = function () { start(window.DESIGNS); };
    s.onload = fin; s.onerror = fin; setTimeout(fin, 4000); document.head.appendChild(s);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '300px' }); io.observe(box);
  } else load();
  }
  window.tooloPromo = mount;
  mount();
})();
