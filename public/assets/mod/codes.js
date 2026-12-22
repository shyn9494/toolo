/* toolo — справочники кодов: ОКЭД (виды деятельности) и КАТО (населённые пункты). Данные — официальные классификаторы Бюро национальной статистики. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const LG = () => window.TOOLO_LANG || 'ru';
  const pick = o => o[LG()] || o.ru;
  const TOOL = {};
  const DATA = { oked: '/assets/data/oked-v1.json', kato: '/assets/data/kato-v1.json' };
  const cache = {};
  const load = k => cache[k] || (cache[k] = fetch(DATA[k]).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }));
  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[«»"().,;:–—-]/g, ' ').replace(/\s+/g, ' ').trim();
  const g = (b, s) => b.querySelector(s);
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const hl = (s, words) => { let h = esc(s); words.forEach(w => { if (w.length > 1) h = h.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); }); return h; };
  const MAX = 60;

  const C = pick({
    ru: { find: 'Найти', copy: 'Копировать', none: 'Ничего не найдено. Попробуйте другое слово или первые цифры кода.', load: 'Загружаем справочник…', more: 'Показаны первые {n}. Уточните запрос.', found: 'Найдено: {n}', code: 'Код', name: 'Наименование', back: '← Назад', all: 'Все разделы', in: 'Входит в', sub: 'Подробнее' },
    kk: { find: 'Іздеу', copy: 'Көшіру', none: 'Ештеңе табылмады. Басқа сөзді немесе кодтың алғашқы цифрларын енгізіп көріңіз.', load: 'Анықтамалық жүктелуде…', more: 'Алғашқы {n} көрсетілді. Сұрауды нақтылаңыз.', found: 'Табылды: {n}', code: 'Код', name: 'Атауы', back: '← Артқа', all: 'Барлық бөлімдер', in: 'Құрамында', sub: 'Толығырақ' },
    en: { find: 'Search', copy: 'Copy', none: 'Nothing found. Try another word or the first digits of the code.', load: 'Loading the classifier…', more: 'Showing the first {n}. Refine your query.', found: 'Found: {n}', code: 'Code', name: 'Name', back: '← Back', all: 'All sections', in: 'Part of', sub: 'Open' }
  });
  // названия есть только на русском и казахском
  const nm = r => LG() === 'kk' ? (r[2] || r[1]) : (r[1] || r[2]);
  const alt = r => LG() === 'kk' ? r[1] : r[2];

  function table(rows, words, fmt, extra) {
    return `<div data-notr><table class="tm-tbl"><thead><tr><th>${C.code}</th><th>${C.name}</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td style="white-space:nowrap"><b>${esc(fmt(r[0]))}</b></td><td>${hl(nm(r), words)}${alt(r) && alt(r) !== nm(r) ? `<div class="tm-lead" style="margin:2px 0 0">${hl(alt(r), words)}</div>` : ''}${extra ? extra(r) : ''}</td><td class="r" style="white-space:nowrap"><button type="button" class="tm-btn sm alt" data-cp="${esc(r[0])}" title="${C.copy}">⧉</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  const wire = (out, onOpen) => out.addEventListener('click', e => {
    const c = e.target.closest('[data-cp]'); if (c) { T.copy(c.dataset.cp, c); return; }
    const o = e.target.closest('[data-open]'); if (o && onOpen) { e.preventDefault(); onOpen(o.dataset.open); }
  });

  // разговорные слова → как это названо в классификаторе
  const SYN = { 'кафе': ['деятельность ресторан', 'ресторан', 'питани'], 'кофейн': ['деятельность ресторан', 'ресторан'], 'столов': ['питани'], 'фастфуд': ['деятельность ресторан', 'ресторан'], 'грузоперевоз': ['грузового автомобильного', 'грузов'], 'перевоз': ['транспорт', 'перевоз'], 'тасымал': ['жүк автомобиль', 'көлігі', 'тасымал'],
    'автосервис': ['ремонт автомоб'], 'сто': ['ремонт автомоб'], 'шиномонтаж': ['ремонт автомоб'], 'автомойк': ['ремонт автомоб'], 'мойк': ['ремонт автомоб'], 'көлік': ['автомобиль', 'көлік'],
    'маникюр': ['салон'], 'косметолог': ['салон'], 'барбер': ['парикмахер'], 'репетитор': ['образован'], 'курсы': ['образован'], 'обучен': ['образован'], 'оқыту': ['білім'],
    'магазин': ['розничная торговля', 'магазин'], 'бутик': ['розничн'], 'дүкен': ['бөлшек'], 'айти': ['программ'], 'сайт': ['программ', 'веб'], 'клининг': ['уборк'], 'юрист': ['прав'], 'юрид': ['прав'],
    'риэлт': ['недвижим'], 'хостел': ['проживани'], 'пекарн': ['хлеб'], 'сварк': ['металл'], 'вывоз мусор': ['отход'], 'мусор': ['отход'], 'фитнес': ['спорт'], 'стройк': ['строительств'] };
  const stem = w => w.length >= 6 ? w.slice(0, w.length - 2) : w;
  // 0 — не подходит; больше — точнее
  function hit(t, w) {
    const st = stem(w); let sc = 0;
    if (t.includes(st)) sc = 3 + (t.includes(' ' + st) || t.startsWith(st) ? 1 : 0);
    for (const k in SYN) if (w.startsWith(k)) SYN[k].forEach((a, i) => { if (t.includes(a)) sc = Math.max(sc, 5 - i); else if (a.split(' ').every(x => t.includes(x))) sc = Math.max(sc, 2 - i * 0.5); });
    return sc;
  }
  function search(rows, q, codeKey, syn) {
    const raw = q.replace(/[\s.]/g, '');
    if (/^\d+$/.test(raw)) return rows.filter(r => codeKey(r).startsWith(raw));
    const words = norm(q).split(' ').filter(Boolean);
    if (!words.length) return [];
    const tx = r => r._t || (r._t = norm(r[1] + ' ' + r[2]));
    if (!syn) return rows.filter(r => words.every(w => tx(r).includes(w)));
    const phrase = new RegExp(words.map(w => stem(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\S*').join(' '));
    const res = [];
    for (const r of rows) {
      const t = tx(r); let sc = 0, ok = true;
      for (const w of words) { const h = hit(t, w); if (!h) { ok = false; break; } sc += h; }
      if (!ok) continue;
      if (words.length > 1 && phrase.test(t)) sc += 6;
      sc += r[0].length === 5 ? 1 : r[0].length === 4 ? 0.5 : 0;
      sc -= r[1].length / 400 + (/придорожн/.test(t) && !/придорож/.test(q) ? 1.5 : 0);
      res.push([sc, r]);
    }
    return res.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }

  // ---- ОКЭД ----
  const SEC = [['A', 1, 3], ['B', 5, 9], ['C', 10, 33], ['D', 35, 35], ['E', 36, 39], ['F', 41, 43], ['G', 45, 47], ['H', 49, 53], ['I', 55, 56], ['J', 58, 63], ['K', 64, 66], ['L', 68, 68], ['M', 69, 75], ['N', 77, 82], ['O', 84, 84], ['P', 85, 85], ['Q', 86, 88], ['R', 90, 93], ['S', 94, 96], ['T', 97, 98], ['U', 99, 99]];
  const secOf = code => { const d = +code.slice(0, 2); const s = SEC.find(([, a, b]) => d >= a && d <= b); return s ? s[0] : ''; };
  const fOked = c => /^[A-Z]$/.test(c) ? c : c.length <= 2 ? c : c.length === 3 ? c.slice(0, 2) + '.' + c[2] : c.slice(0, 2) + '.' + c.slice(2, 4) + (c.length === 5 ? '.' + c[4] : '');

  TOOL.oked = function (pane) {
    const S = pick({
      ru: { t: 'Поиск кода ОКЭД', l: 'Введите вид деятельности словами («кафе», «грузоперевозки», «ремонт авто») или первые цифры кода. Справочник ОКЭД НК РК 03-2019 с изменениями.', ph: 'Например: ремонт автомобилей или 45.20' },
      kk: { t: 'ЭҚЖЖ кодын іздеу', l: 'Қызмет түрін сөзбен («кафе», «такси», «автомобиль жөндеу») немесе кодтың алғашқы цифрларын енгізіңіз. ЭҚЖЖ ҚР ҰЖ 03-2019 анықтамалығы, өзгерістерімен.', ph: 'Мысалы: көлік жөндеу немесе 45.20' },
      en: { t: 'OKED code lookup', l: 'Type the activity in Russian or Kazakh («кафе», «ремонт авто») or the first digits of the code. Kazakhstan classifier OKED NK RK 03-2019 with amendments; names are in Russian and Kazakh only.', ph: 'E.g. ремонт автомобилей or 45.20' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div style="flex:3"><input data-q placeholder="${esc(S.ph)}" autocomplete="off"></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-go style="width:100%">${C.find}</button></div></div><div data-out></div>`);
    const out = g(b, '[data-out]'), inp = g(b, '[data-q]');
    let rows = null, byCode = {};
    const path = code => {
      const p = []; const s = secOf(code); if (s && byCode[s]) p.push(byCode[s]);
      for (const n of [2, 3, 4]) if (code.length > n && byCode[code.slice(0, n)]) p.push(byCode[code.slice(0, n)]);
      return p.length ? `<div class="tm-lead" style="margin:4px 0 0;font-size:12.5px">${C.in}: ${p.map(r => `<a href="#" data-open="${esc(r[0])}">${esc(fOked(r[0]))}</a>`).join(' › ')}</div>` : '';
    };
    const kids = code => /^[A-Z]$/.test(code) ? rows.filter(r => r[0].length === 2 && secOf(r[0]) === code) : rows.filter(r => r[0].length === code.length + 1 && r[0].startsWith(code));
    const sub = r => r[0].length < 5 ? ` <a href="#" data-open="${esc(r[0])}" style="font-size:12.5px">${C.sub} →</a>` : '';
    const browse = code => {
      if (!code) { out.innerHTML = `<p class="tm-lead" style="margin-top:12px"><b>${C.all}</b></p>` + table(rows.filter(r => /^[A-Z]$/.test(r[0])), [], fOked, sub); return; }
      const me = byCode[code]; const list = kids(code);
      out.innerHTML = `<div class="tm-chips"><button type="button" data-open="">${C.back}</button></div>` + (me ? table([me], [], fOked, r => path(r[0])) : '') + (list.length ? table(list, [], fOked, sub) : '');
    };
    const run = () => {
      const q = inp.value.trim();
      if (!q) return browse('');
      const words = norm(q).split(' ');
      const res = search(rows, q, r => r[0], true).filter(r => !/^[A-Z]$/.test(r[0]) || !/^\d/.test(q));
      if (!res.length) { out.innerHTML = `<div class="tm-msg">${C.none}</div>`; return; }
      out.innerHTML = `<p class="tm-lead" style="margin-top:12px">${C.found.replace('{n}', res.length)}${res.length > MAX ? ' · ' + C.more.replace('{n}', MAX) : ''}</p>` + table(res.slice(0, MAX), words.map(stem), fOked, r => path(r[0]) + sub(r));
    };
    wire(out, code => { inp.value = ''; browse(code); });
    T.msg(out, C.load);
    load('oked').then(d => { rows = d; d.forEach(r => (byCode[r[0]] = r)); const q0 = new URLSearchParams(location.search).get('q'); if (q0) inp.value = q0; run(); }).catch(e => T.fail(out, e));
    let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => rows && run(), 250); });
    g(b, '[data-go]').onclick = () => rows && run();
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && rows) run(); });
  };

  // ---- КАТО ----
  const fKato = c => c;
  TOOL.kato = function (pane) {
    const S = pick({
      ru: { t: 'Поиск кода КАТО', l: 'Введите название города, района или села либо первые цифры кода. Классификатор административно-территориальных объектов НК РК 11-2025.', ph: 'Например: Косшы или 711' },
      kk: { t: 'ӘАОЖ (КАТО) кодын іздеу', l: 'Қаланың, ауданның немесе ауылдың атауын не кодтың алғашқы цифрларын енгізіңіз. Әкімшілік-аумақтық объектілер жіктеуіші ҚР ҰЖ 11-2025.', ph: 'Мысалы: Қосшы немесе 711' },
      en: { t: 'KATO code lookup', l: 'Type the name of a city, district or village in Russian or Kazakh, or the first digits of the code. Kazakhstan territorial classifier NK RK 11-2025.', ph: 'E.g. Косшы or 711' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div style="flex:3"><input data-q placeholder="${esc(S.ph)}" autocomplete="off"></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-go style="width:100%">${C.find}</button></div></div><div data-out></div>`);
    const out = g(b, '[data-out]'), inp = g(b, '[data-q]');
    let rows = null, byCode = {};
    const anc = c => [c.slice(0, 2) + '0000000', c.slice(0, 4) + '00000', c.slice(0, 6) + '000'].filter((x, i, a) => x !== c && a.indexOf(x) === i && byCode[x]);
    const path = c => { const p = anc(c); return p.length ? `<div class="tm-lead" style="margin:4px 0 0;font-size:12.5px">${C.in}: ${p.map(x => `<a href="#" data-open="${x}">${esc(nm(byCode[x]))}</a>`).join(' › ')}</div>` : ''; };
    const kids = c => {
      const lvl = c.slice(2) === '0000000' ? 2 : c.slice(4) === '00000' ? 4 : c.slice(6) === '000' ? 6 : 9;
      if (lvl === 9) return [];
      const pre = c.slice(0, lvl);
      return rows.filter(r => r[0] !== c && r[0].startsWith(pre) && anc(r[0]).slice(-1)[0] === c);
    };
    const sub = r => kids(r[0]).length ? ` <a href="#" data-open="${r[0]}" style="font-size:12.5px">${C.sub} →</a>` : '';
    const top = () => rows.filter(r => r[0].slice(2) === '0000000');
    const browse = code => {
      if (!code) { out.innerHTML = `<p class="tm-lead" style="margin-top:12px"><b>${C.all}</b></p>` + table(top(), [], fKato, sub); return; }
      const me = byCode[code]; const list = kids(code);
      out.innerHTML = `<div class="tm-chips"><button type="button" data-open="">${C.back}</button></div>` + (me ? table([me], [], fKato, r => path(r[0])) : '') + (list.length ? table(list.slice(0, 300), [], fKato, sub) : '');
    };
    const run = () => {
      const q = inp.value.trim();
      if (!q) return browse('');
      const words = norm(q).split(' ');
      const res = search(rows, q, r => r[0]);
      if (!res.length) { out.innerHTML = `<div class="tm-msg">${C.none}</div>`; return; }
      out.innerHTML = `<p class="tm-lead" style="margin-top:12px">${C.found.replace('{n}', res.length)}${res.length > MAX ? ' · ' + C.more.replace('{n}', MAX) : ''}</p>` + table(res.slice(0, MAX), words, fKato, r => path(r[0]) + sub(r));
    };
    wire(out, code => { inp.value = ''; browse(code); });
    T.msg(out, C.load);
    load('kato').then(d => { rows = d; d.forEach(r => (byCode[r[0]] = r)); const q0 = new URLSearchParams(location.search).get('q'); if (q0) inp.value = q0; run(); }).catch(e => T.fail(out, e));
    let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => rows && run(), 300); });
    g(b, '[data-go]').onclick = () => rows && run();
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && rows) run(); });
  };

  T.codes = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = '';
    const p = document.createElement('div'); c.appendChild(p);
    (TOOL[opts.only] || TOOL.oked)(p);
  };
})(window.TM);
