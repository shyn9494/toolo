/* toolo — Путешествия: отели, авиабилеты, поезда, безвизовые страны, конвертер валют. */
(function (T) {
  'use strict';
  const esc = T.esc, num = T.num;
  const TOOLS = [
    { id: 'flights', t: 'Авиабилеты', ico: '✈️' },
    { id: 'hotels', t: 'Отели', ico: '🏨' },
    { id: 'trains', t: 'Поезда и автобусы', ico: '🚆' },
    { id: 'visa', t: 'Безвизовые страны', ico: '🛂' },
    { id: 'money', t: 'Конвертер валют', ico: '💱' }
  ];
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const AP = [
    ['NQZ', 'Астана'], ['ALA', 'Алматы'], ['CIT', 'Шымкент'], ['SCO', 'Актау'], ['GUW', 'Атырау'], ['AKX', 'Актобе'], ['KGF', 'Караганда'], ['UKK', 'Усть-Каменогорск'], ['PLX', 'Семей'], ['PWQ', 'Павлодар'], ['KSN', 'Костанай'], ['URA', 'Уральск'], ['PPK', 'Петропавловск'], ['KZO', 'Кызылорда'], ['DMB', 'Тараз'], ['TDK', 'Талдыкорган'], ['KOV', 'Кокшетау'], ['BXH', 'Балхаш'], ['HSA', 'Туркестан'],
    ['IST', 'Стамбул'], ['AYT', 'Анталья'], ['DXB', 'Дубай'], ['AUH', 'Абу-Даби'], ['TBS', 'Тбилиси'], ['GYD', 'Баку'], ['EVN', 'Ереван'], ['TAS', 'Ташкент'], ['SKD', 'Самарканд'], ['FRU', 'Бишкек'], ['DYU', 'Душанбе'], ['MOW', 'Москва'], ['LED', 'Санкт-Петербург'], ['URC', 'Урумчи'], ['PEK', 'Пекин'], ['PVG', 'Шанхай'], ['ICN', 'Сеул'], ['BKK', 'Бангкок'], ['HKT', 'Пхукет'], ['PQC', 'Фукуок'], ['NHA', 'Нячанг'], ['DPS', 'Бали'], ['KUL', 'Куала-Лумпур'], ['SIN', 'Сингапур'], ['MLE', 'Мальдивы'], ['SSH', 'Шарм-эль-Шейх'], ['HRG', 'Хургада'], ['DOH', 'Доха'], ['DEL', 'Дели'], ['GOI', 'Гоа'], ['FRA', 'Франкфурт'], ['LHR', 'Лондон'], ['PRG', 'Прага'], ['BCN', 'Барселона'], ['ROM', 'Рим'], ['PAR', 'Париж']
  ];
  const apOpts = sel => AP.map(([c, n]) => `<option value="${c}" ${c === sel ? 'selected' : ''}>${n} (${c})</option>`).join('');
  const links = list => '<div class="tm-links">' + list.map(([u, t, s]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><b>${t} ↗</b><span>${s}</span></a>`).join('') + '</div>';

  // Форма поиска Авиасейлс (партнёрская программа Travelpayouts). Скрипт грузится, только когда блок виден на экране.
  const AVIA = 'https://tpwdg.com/content?currency=kzt&trs=625373&shmarker=830124&show_hotels=true&powered_by=true&locale={L}&searchUrl=www.aviasales.kz%2Fsearch&primary_override=%2300afca&color_button=%2300afca&color_icons=%2300afca&dark=%23262626&light=%23FFFFFF&secondary=%23FFFFFF&special=%23C4C4C4&color_focused=%2300afca&border_radius=12&plain=false&promo_id=7879&campaign_id=100';
  const aviaAd = pane => {
    const w = document.createElement('div'); w.className = 'tm-box tp-ad';
    w.innerHTML = '<div style="font-size:12px;opacity:.7;margin:0 0 8px">Реклама. Go Travel Un Limited · Авиасейлс</div><div data-slot style="min-height:200px"></div>';
    pane.appendChild(w);
    const go = () => { const sc = document.createElement('script'); sc.async = true; sc.charset = 'utf-8'; sc.src = AVIA.replace('{L}', /^\/en(\/|$)/.test(location.pathname) ? 'en' : 'ru'); w.querySelector('[data-slot]').appendChild(sc); };
    if (!('IntersectionObserver' in window)) return go();
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '300px' }); io.observe(w);
  };

  const TOOL = {};
  TOOL.flights = pane => {
    const b = box(pane, 'Поиск авиабилетов', 'Заполните маршрут — откроем поиск сразу с вашими датами на сервисах сравнения цен.', `
      <div class="tm-row"><div><label class="tm-f">Откуда</label><select data-from>${apOpts('NQZ')}</select></div><div><label class="tm-f">Куда</label><select data-to>${apOpts('ALA')}</select></div></div>
      <div class="tm-row"><div><label class="tm-f">Туда</label><input type="date" data-d1 value="${plus(7)}"></div><div><label class="tm-f">Обратно (необязательно)</label><input type="date" data-d2></div>
        <div><label class="tm-f">Пассажиров</label><select data-p>${[1, 2, 3, 4, 5, 6].map(n => `<option>${n}</option>`).join('')}</select></div></div>
      <div class="tm-btns"><button class="tm-btn alt sm" type="button" data-swap>⇄ Поменять местами</button></div>
      <button class="tm-btn" type="button" data-go>Найти билеты</button><div data-out></div>`);
    g(b, '[data-swap]').onclick = () => { const f = g(b, '[data-from]').value; g(b, '[data-from]').value = g(b, '[data-to]').value; g(b, '[data-to]').value = f; };
    g(b, '[data-go]').onclick = () => {
      const f = g(b, '[data-from]').value, t = g(b, '[data-to]').value, d1 = g(b, '[data-d1]').value, d2 = g(b, '[data-d2]').value, p = g(b, '[data-p]').value;
      if (f === t) { g(b, '[data-out]').innerHTML = '<div class="tm-msg warn">Города вылета и прилёта совпадают.</div>'; return; }
      if (!d1) { g(b, '[data-out]').innerHTML = '<div class="tm-msg warn">Укажите дату вылета.</div>'; return; }
      if (d2 && d2 < d1) { g(b, '[data-out]').innerHTML = '<div class="tm-msg warn">Дата возвращения раньше даты вылета.</div>'; return; }
      const dm = s => s.slice(8, 10) + s.slice(5, 7);
      const av = `https://www.aviasales.kz/search/${f}${dm(d1)}${t}${d2 ? dm(d2) : ''}${p}?marker=830124.flights`; // партнёрская ссылка Travelpayouts
      const name = c => (AP.find(x => x[0] === c) || [c, c])[1];
      const gf = `https://www.google.com/travel/flights?hl=ru&curr=KZT&q=${encodeURIComponent(`Flights from ${f} to ${t} on ${d1}${d2 ? ' returning ' + d2 : ''} ${p} adults`)}`;
      g(b, '[data-out]').innerHTML = `<div class="tm-msg ok">${esc(name(f))} → ${esc(name(t))}, ${new Date(d1 + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}${d2 ? ' — ' + new Date(d2 + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : ''}, пассажиров: ${p}</div>` +
        links([[av, 'Aviasales', 'сравнение цен всех агентств, в тенге'], [gf, 'Google Flights', 'календарь низких цен'], ['https://www.aviata.kz', 'Aviata', 'казахстанский сервис, оплата Kaspi'], ['https://www.flyarystan.com', 'FlyArystan', 'лоукостер, сайт перевозчика'], ['https://airastana.com', 'Air Astana', 'сайт перевозчика'], ['https://scat.kz', 'SCAT', 'сайт перевозчика']]);
    };
  };

  TOOL.hotels = pane => {
    const b = box(pane, 'Поиск отелей', 'Город или курорт, даты и гости — откроем поиск с нужными параметрами и ценами в тенге.', `
      <label class="tm-f">Город, курорт или отель</label><input data-city value="Алматы" list="tm-hotel-cities">
      <datalist id="tm-hotel-cities">${['Астана', 'Алматы', 'Шымкент', 'Актау', 'Боровое (Бурабай)', 'Алаколь', 'Туркестан', 'Стамбул', 'Анталья', 'Дубай', 'Тбилиси', 'Батуми', 'Баку', 'Ташкент', 'Бангкок', 'Пхукет', 'Нячанг', 'Бали', 'Шарм-эль-Шейх', 'Хайнань (Санья)'].map(x => `<option value="${x}">`).join('')}</datalist>
      <div class="tm-row"><div><label class="tm-f">Заезд</label><input type="date" data-in value="${plus(7)}"></div><div><label class="tm-f">Выезд</label><input type="date" data-out-d value="${plus(10)}"></div></div>
      <div class="tm-row"><div><label class="tm-f">Взрослых</label><select data-ad>${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === 2 ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div><label class="tm-f">Детей</label><select data-ch>${[0, 1, 2, 3, 4].map(n => `<option>${n}</option>`).join('')}</select></div>
        <div><label class="tm-f">Номеров</label><select data-rm>${[1, 2, 3, 4].map(n => `<option>${n}</option>`).join('')}</select></div></div>
      <div data-ages></div>
      <button class="tm-btn" type="button" data-go>Найти отели</button><div data-res></div>`);
    const ages = () => { const n = +g(b, '[data-ch]').value; g(b, '[data-ages]').innerHTML = n ? `<label class="tm-f">Возраст детей</label><div class="tm-row">${Array.from({ length: n }, (_, i) => `<div><select data-age="${i}">${Array.from({ length: 18 }, (_, a) => `<option ${a === 7 ? 'selected' : ''}>${a}</option>`).join('')}</select></div>`).join('')}</div>` : ''; };
    g(b, '[data-ch]').onchange = ages;
    g(b, '[data-go]').onclick = () => {
      const city = g(b, '[data-city]').value.trim(), ci = g(b, '[data-in]').value, co = g(b, '[data-out-d]').value;
      const out = g(b, '[data-res]');
      if (!city) { out.innerHTML = '<div class="tm-msg warn">Укажите город.</div>'; return; }
      if (!ci || !co || co <= ci) { out.innerHTML = '<div class="tm-msg warn">Дата выезда должна быть позже даты заезда.</div>'; return; }
      const ad = g(b, '[data-ad]').value, ch = +g(b, '[data-ch]').value, rm = g(b, '[data-rm]').value;
      const ag = T.qa('[data-age]', b).map(s => '&age=' + s.value).join('');
      const nights = Math.round((new Date(co) - new Date(ci)) / 864e5);
      const bk = `https://www.booking.com/searchresults.ru.html?ss=${encodeURIComponent(city)}&checkin=${ci}&checkout=${co}&group_adults=${ad}&group_children=${ch}${ag}&no_rooms=${rm}&selected_currency=KZT&lang=ru`;
      const gh = `https://www.google.com/travel/search?hl=ru&curr=KZT&q=${encodeURIComponent('отели ' + city)}&checkin=${ci}&checkout=${co}`;
      const ost = `https://ostrovok.ru/hotel/search/?q=${encodeURIComponent(city)}&dates=${ci.split('-').reverse().join('.')}-${co.split('-').reverse().join('.')}&guests=${ad}`;
      out.innerHTML = `<div class="tm-msg ok">${esc(city)}: ${nights} ${nights % 10 === 1 && nights % 100 !== 11 ? 'ночь' : nights % 10 >= 2 && nights % 10 <= 4 && (nights % 100 < 10 || nights % 100 >= 20) ? 'ночи' : 'ночей'}, взрослых ${ad}${ch ? ', детей ' + ch : ''}, номеров ${rm}</div>` +
        links([[bk, 'Booking.com', 'крупнейший выбор, бесплатная отмена'], [gh, 'Google Отели', 'сравнение цен разных сайтов'], [ost, 'Островок', 'отели и апартаменты']]);
    };
  };

  TOOL.trains = pane => {
    box(pane, 'Поезда по Казахстану', 'Билеты на поезда продаёт АО «Пассажирские перевозки» (КТЖ) — официально и без наценки.', links([
      ['https://bilet.railways.kz', 'bilet.railways.kz', 'официальная продажа билетов КТЖ'],
      ['https://tickets.kz', 'Tickets.kz', 'поезда, автобусы, оплата Kaspi'],
      ['https://www.railways.kz', 'railways.kz', 'расписание, новости, справочная КТЖ'],
      ['https://aviata.kz', 'Aviata', 'ж/д билеты и автобусы']
    ]) + `<h3 style="margin-top:18px">Полезно знать</h3><ul style="line-height:1.7;padding-left:20px;margin:6px 0">
      <li>Для посадки нужен документ, указанный при покупке, — удостоверение личности или паспорт; бумажный билет не обязателен.</li>
      <li>Вернуть билет можно онлайн; чем ближе к отправлению, тем больше удержание.</li>
      <li>Детские тарифы и сроки начала продаж смотрите на bilet.railways.kz при выборе поезда.</li></ul>`);
    box(pane, 'Междугородние автобусы', '', links([['https://tickets.kz', 'Tickets.kz', 'автобусы по Казахстану и в соседние страны']]));
  };

  const VISA = [
    ['🇬🇪 Грузия', 'до 365 дней', ''], ['🇦🇲 Армения', 'до 90 дней', ''],
    ['🇷🇺 Россия', 'до 90 дней в течение года', 'проверьте новые правила электронного въезда'], ['🇰🇬 Кыргызстан', 'до 90 дней', 'регистрация при пребывании более 30 дней'], ['🇺🇿 Узбекистан', 'до 90 дней', 'регистрация при пребывании более 30 дней'], ['🇹🇯 Таджикистан', 'до 90 дней', 'регистрация при пребывании более 30 дней'], ['🇦🇿 Азербайджан', 'до 90 дней', 'регистрация при пребывании более 30 дней'], ['🇧🇾 Беларусь', 'до 90 дней', 'регистрация при пребывании более 30 дней'],
    ['🇹🇷 Турция', 'до 90 дней в течение 180', ''], ['🇲🇳 Монголия', 'до 90 дней', ''], ['🇦🇱 Албания', 'до 90 дней', ''], ['🇲🇩 Молдова', 'до 90 дней', ''], ['🇹🇳 Тунис', 'до 90 дней', ''], ['🇨🇴 Колумбия', 'до 90 дней', ''],
    ['🇦🇪 ОАЭ', 'до 30 дней', ''], ['🇶🇦 Катар', 'до 30 дней', ''], ['🇴🇲 Оман', 'до 30 дней', ''], ['🇨🇳 Китай', 'до 30 дней', ''], ['🇹🇭 Таиланд', 'до 30 дней', 'с 15 сентября 2026 срок сокращён с 60 до 30 дней; заполните карту прибытия TDAC'],
    ['🇻🇳 Вьетнам', 'до 30 дней', ''], ['🇲🇾 Малайзия', 'до 30 дней', 'электронная карта MDAC за 3 дня до прилёта'], ['🇰🇷 Южная Корея', 'до 30 дней', 'обязательно разрешение K-ETA за 72 часа до вылета'], ['🇮🇩 Индонезия', 'до 30 дней', 'по решению МИД Индонезии с июля 2026 — уточняйте перед поездкой'],
    ['🇲🇻 Мальдивы', 'до 30 дней', ''], ['🇸🇨 Сейшелы', 'до 30 дней', ''], ['🇷🇸 Сербия', 'до 30 дней', ''], ['🇲🇪 Черногория', 'до 30 дней', 'сезонно: 1 мая — 1 октября'], ['🇲🇦 Марокко', 'до 30 дней', ''], ['🇦🇷 Аргентина', 'до 30 дней', ''], ['🇧🇷 Бразилия', 'до 30 дней', ''], ['🇵🇭 Филиппины', 'до 30 дней', ''], ['🇪🇨 Эквадор', 'до 30 дней', ''],
    ['🇭🇰 Гонконг', 'до 14 дней', ''], ['🇲🇴 Макао', 'до 14 дней', ''], ['🇮🇷 Иран', 'до 14 дней', '']
  ];
  TOOL.visa = pane => {
    const b = box(pane, 'Безвизовые страны для граждан Казахстана', 'Сроки туристических поездок по данным на конец 2026 года. Правила меняются — перед поездкой проверьте на сайте МИД РК или посольства.', `
      <input data-q placeholder="Найти страну…" style="margin-bottom:10px"><div data-out></div>
      <div class="tm-note">Паспорт должен действовать не менее 6 месяцев с даты въезда. Официальная информация: <a href="https://www.gov.kz/memleket/entities/mfa" target="_blank" rel="noopener">МИД РК на gov.kz</a>.</div>`);
    const draw = () => {
      const q = g(b, '[data-q]').value.trim().toLowerCase(), f = VISA.filter(v => !q || v[0].toLowerCase().includes(q));
      g(b, '[data-out]').innerHTML = f.length ? `<table class="tm-tbl"><tr><th>Страна</th><th class="r">Без визы</th></tr>${f.map(v => `<tr><td><b>${v[0]}</b>${v[2] ? `<div style="font-size:12.5px;color:var(--muted);margin-top:2px">${v[2]}</div>` : ''}</td><td class="r" style="white-space:nowrap">${v[1]}</td></tr>`).join('')}</table>` : '<div class="tm-msg">Страны нет в списке безвизовых — скорее всего, нужна виза. Уточните в посольстве.</div>';
    };
    g(b, '[data-q]').addEventListener('input', draw); draw();
  };

  TOOL.money = pane => {
    const CUR = ['KZT', 'USD', 'EUR', 'RUB', 'CNY', 'TRY', 'AED', 'GBP', 'KRW', 'THB', 'GEL', 'KGS', 'UZS', 'JPY', 'VND', 'MYR', 'IDR', 'AMD', 'AZN', 'BYN', 'INR', 'EGP'];
    const b = box(pane, 'Конвертер валют для поездки', 'По официальному курсу Нацбанка РК. В обменниках и при оплате картой курс отличается на 1–3%.', `
      <div class="tm-row"><div><label class="tm-f">Сумма</label><input data-a value="100" inputmode="decimal"></div><div><label class="tm-f">Из</label><select data-f></select></div><div><label class="tm-f">В</label><select data-t></select></div></div>
      <div data-out><div class="tm-msg"><span class="tm-spin"></span> Загружаю курсы…</div></div>
      <label class="tm-f" style="margin-top:12px">Комиссия банка за конвертацию, %</label><input data-fee value="1.5" inputmode="decimal" style="max-width:140px">`);
    let R = null;
    const run = () => {
      if (!R) return;
      const a = parseFloat(g(b, '[data-a]').value.replace(/\s/g, '').replace(',', '.')) || 0, f = g(b, '[data-f]').value, t = g(b, '[data-t]').value;
      const fee = parseFloat(g(b, '[data-fee]').value.replace(',', '.')) || 0;
      if (!R[f] || !R[t]) { g(b, '[data-out]').innerHTML = '<div class="tm-msg warn">Нацбанк не публикует курс этой валюты.</div>'; return; }
      const v = a * R[f] / R[t];
      g(b, '[data-out]').innerHTML = `<div class="tm-kv"><div><div class="k">По курсу Нацбанка</div><div class="v">${num(v, v < 10 ? 4 : 2)} ${t}</div></div><div><div class="k">С комиссией ${num(fee, 1)}%</div><div class="v">${num(f === 'KZT' ? v * (1 - fee / 100) : v * (1 + (t === 'KZT' ? -fee : fee) / 100), 2)} ${t}</div></div><div><div class="k">1 ${f}</div><div class="v">${num(R[f] / R[t], 4)} ${t}</div></div></div>`;
    };
    (async () => {
      const d = await T.json('/api/data?s=nbk', 15000);
      if (!d || !d.rates) { g(b, '[data-out]').innerHTML = '<div class="tm-msg bad">Курсы недоступны. Попробуйте позже.</div>'; return; }
      R = { KZT: 1 }; d.rates.forEach(r => { R[r.code] = r.rate / (r.quant || 1); });
      const list = CUR.filter(c => R[c]); const opt = list.map(c => `<option>${c}</option>`).join('');
      g(b, '[data-f]').innerHTML = opt; g(b, '[data-t]').innerHTML = opt; g(b, '[data-f]').value = 'USD'; g(b, '[data-t]').value = 'KZT';
      run();
    })();
    b.addEventListener('input', run); b.addEventListener('change', run);
  };

  T.travel = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Путешествия</h1><p class="sub">Авиабилеты, отели, поезда, безвизовые страны и конвертер валют</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); if (opts.only === 'flights' || opts.only === 'visa') aviaAd(p); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'travel');
  };
})(window.TM);
