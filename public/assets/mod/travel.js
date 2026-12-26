/* toolo — Путешествия: отели, авиабилеты, поезда, безвизовые страны, конвертер валют. */
(function (T) {
  'use strict';
  const esc = T.esc, num = T.num;
  const TOOLS = [
    { id: 'flights', t: 'Авиабилеты', ico: '✈️' },
    { id: 'hotels', t: 'Отели', ico: '🏨' },
    { id: 'trains', t: 'Поезда и автобусы', ico: '🚆' },
    { id: 'visa', t: 'Безвизовые страны', ico: '🛂' },
    { id: 'money', t: 'Конвертер валют', ico: '💱' },
    { id: 'esim', t: 'eSIM в поездку', ico: '📶' },
    { id: 'transfer', t: 'Трансфер и аэропорт', ico: '🚕' },
    { id: 'rent', t: 'Аренда авто', ico: '🚗' },
    { id: 'tours', t: 'Экскурсии', ico: '🗺️' },
    { id: 'comp', t: 'Компенсация за рейс', ico: '💶' }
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

  // Партнёры Travelpayouts: переход через /api/tp (ссылка с маркировкой), рядом — пометка «Реклама» с рекламодателем.
  const ADV = { aviasales: 'Go Travel Un Limited', ostrovok: 'ООО «Бронирование гостиниц»', gettransfer: 'KG GLOBAL LIMITED', kiwitaxi: 'IT Travel LP',
    yesim: 'Genesis Group AG', airalo: 'Airgsm Pte Ltd', drimsim: 'Drimsim Limited', getrentacar: 'GETRENTACAR, INC.', localrent: 'Renot Software OU',
    sputnik8: 'ООО «Спутник»', tripster: 'TRIPSGO PORTAL L.L.C.', airhelp: 'AirHelp Germany GmbH', compensair: 'Compensair Pte.Ltd.', radicalstorage: 'Lean Team srl' };
  const go = (b, u, sub) => '/api/tp?a=go&b=' + b + (u ? '&u=' + encodeURIComponent(u) : '') + '&s=' + (sub || 'toolo');
  const ad = b => `<span class="tp-adv"><span>Реклама</span>. ${esc(ADV[b])}</span>`;
  // карточки партнёров: [бренд, название, описание, адрес на сайте бренда (необязательно)]
  const adsOn = () => { try { const a = window.TOOLO_RATES && window.TOOLO_RATES.ads; return !(a && a.travel === false); } catch (e) { return true; } };
  const pcards = (list, sub) => !adsOn() ? '' : '<div class="tm-links tp-cards">' + list.map(([b, t, d, u]) => `<a href="${esc(go(b, u, sub))}" target="_blank" rel="sponsored noopener"><b>${t} ↗</b><span>${d}</span>${ad(b)}</a>`).join('') + '</div>';
  T.css && (() => { if (document.getElementById('tp-css')) return; const st = document.createElement('style'); st.id = 'tp-css';
    st.textContent = '.tp-adv{display:block;font-size:11px;opacity:.6;margin-top:4px;font-weight:400}.tp-cal{display:flex;gap:6px;overflow-x:auto;padding:4px 0 10px;scrollbar-width:thin}.tm-box .tp-cal button{flex:0 0 auto;width:auto;min-width:66px;margin:0;box-shadow:none;border:1px solid var(--line)!important;background:var(--bg)!important;color:var(--ink)!important;border-radius:10px;padding:6px 8px;font:inherit;font-size:12px;font-weight:500;cursor:pointer;line-height:1.3}.tm-box .tp-cal button b{display:block;font-size:12.5px}.tm-box .tp-cal button.on{border-color:var(--accent)!important;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 30%,transparent)}.tm-box .tp-cal button.low b{color:var(--ok)}.tp-t{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:12px;margin-top:8px;background:var(--bg)}.tp-t img{width:56px;height:28px;object-fit:contain;background:#fff;border-radius:6px}.tp-t .m{font-size:13px;color:var(--muted)}.tp-t .m b{color:var(--ink);font-size:15px}.tp-t a{white-space:nowrap;background:var(--accent);color:#fff;text-decoration:none;border-radius:10px;padding:9px 12px;font-weight:700;font-size:14px;text-align:center}.tp-t a small{display:block;font-weight:500;font-size:11px;opacity:.85}@media(max-width:560px){.tp-t{grid-template-columns:1fr auto}.tp-t img{display:none}}';
    document.head.appendChild(st); })();
  // ленивый виджет Travelpayouts: скрипт грузится, только когда блок виден
  const widget = (pane, brand, src, minH) => {
    const w = document.createElement('div'); w.className = 'tm-box tp-ad';
    w.innerHTML = `<div style="font-size:12px;opacity:.7;margin:0 0 8px"><span>Реклама</span>. ${esc(ADV[brand])}</div><div data-slot style="min-height:${minH || 200}px"></div>`;
    pane.appendChild(w);
    const run = () => { const sc = document.createElement('script'); sc.async = true; sc.charset = 'utf-8'; sc.src = src.replace('{L}', /^\/en(\/|$)/.test(location.pathname) ? 'en' : 'ru'); w.querySelector('[data-slot]').appendChild(sc); };
    if (!('IntersectionObserver' in window)) return run();
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); run(); } }, { rootMargin: '300px' }); io.observe(w);
  };
  const AL = { KC: 'Air Astana', DV: 'SCAT', FS: 'FlyArystan', IQ: 'Qazaq Air', TK: 'Turkish Airlines', PC: 'Pegasus', FZ: 'flydubai', EK: 'Emirates', QR: 'Qatar Airways',
    G9: 'Air Arabia', HY: 'Uzbekistan Airways', J2: 'AZAL', SU: 'Аэрофлот', S7: 'S7', DP: 'Победа', U6: 'Уральские авиалинии', W6: 'Wizz Air', LH: 'Lufthansa', BT: 'airBaltic', LO: 'LOT',
    A9: 'Georgian Airways', CZ: 'China Southern', CA: 'Air China', MU: 'China Eastern', KE: 'Korean Air', OZ: 'Asiana', TG: 'Thai Airways', XC: 'Corendon', '6E': 'IndiGo', AI: 'Air India', XQ: 'SunExpress', VF: 'AJet', ZF: 'Azur Air', '5W': 'Wizz Air Abu Dhabi', EY: 'Etihad', WY: 'Oman Air', GF: 'Gulf Air', J9: 'Jazeera', KU: 'Kuwait Airways', MS: 'EgyptAir', B2: 'Belavia', QH: 'Air Kyrgyzstan', ZM: 'Air Manas', E5: 'Air Arabia Egypt' };
  const money = n => Math.round(n).toLocaleString('ru-RU') + ' ₸';
  const hm = m => m ? Math.floor(m / 60) + ' ч ' + String(m % 60).padStart(2, '0') + ' мин' : '';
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
        '<div data-prices></div><h4 style="margin:18px 0 6px">Открыть поиск на других сайтах</h4>' +
        links([[av, 'Aviasales', 'сравнение цен всех агентств, в тенге'], [gf, 'Google Flights', 'календарь низких цен'], ['https://www.aviata.kz', 'Aviata', 'казахстанский сервис, оплата Kaspi'], ['https://www.flyarystan.com', 'FlyArystan', 'лоукостер, сайт перевозчика'], ['https://airastana.com', 'Air Astana', 'сайт перевозчика'], ['https://scat.kz', 'SCAT', 'сайт перевозчика']]);
      showPrices(g(b, '[data-prices]'), f, t, d1);
    };
    // цены прямо на toolo: календарь самых дешёвых дней месяца и найденные билеты, покупка — на Авиасейлс
    const showPrices = async (box, f, t, day) => {
      box.innerHTML = '<div class="tm-msg">Ищем цены…</div>';
      const m = day.slice(0, 7), [c, l] = await Promise.all([T.json(`/api/tp?a=cal&o=${f}&d=${t}&m=${m}`, 15000), T.json(`/api/tp?a=prices&o=${f}&d=${t}&day=${day}`, 15000)]);
      if (!c || c.error || !l || l.error) { box.innerHTML = ''; return; }
      const days = Object.keys(c.days || {}).sort(), min = Math.min(...days.map(k => c.days[k].price));
      const draw = (sel, list) => {
        const cal = days.length ? `<div class="tp-cal">${days.map(k => `<button type="button" data-day="${k}" class="${k === sel ? 'on ' : ''}${c.days[k].price === min ? 'low' : ''}">${new Date(k + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', weekday: 'short' })}<b>${money(c.days[k].price)}</b></button>`).join('')}</div>` : '';
        const rows = (list || []).slice(0, 12).map(x => `<div class="tp-t"><img loading="lazy" alt="" src="https://pics.avs.io/112/56/${esc(x.airline)}.png"><div class="m"><b>${money(x.price)}</b> · ${esc(AL[x.airline] || x.airline)} ${esc(x.airline + (x.flight || ''))}<br>${new Date(x.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}, ${esc(String(x.at).slice(11, 16))} · ${x.transfers ? 'пересадок: ' + x.transfers : 'прямой'}${x.dur ? ' · в пути ' + hm(x.dur) : ''}</div><a href="${esc(x.url)}" target="_blank" rel="sponsored noopener">Купить<small>на Авиасейлс</small></a></div>`).join('');
        box.innerHTML = `<h4 style="margin:18px 0 4px">Цены на билеты в одну сторону</h4><p class="tm-note" style="margin:0 0 8px">Самые низкие цены, которые находили путешественники за последние дни. Точную цену и наличие мест увидите при покупке.</p>${cal}${rows || '<div class="tm-msg">На этот день цен пока нет — выберите другой день выше или откройте поиск ниже.</div>'}<p class="tm-note">${ad('aviasales')}</p>`;
        T.qa('[data-day]', box).forEach(bt => bt.onclick = async () => { const d = bt.dataset.day; const r = await T.json(`/api/tp?a=prices&o=${f}&d=${t}&day=${d}`, 15000); draw(d, r && r.list); });
      };
      draw(day, l.list);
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
        links([[bk, 'Booking.com', 'крупнейший выбор, бесплатная отмена'], [gh, 'Google Отели', 'сравнение цен разных сайтов']]) + pcards([['ostrovok', 'Островок', 'отели и апартаменты в 220 странах, цены в рублях', ost]], 'hotels');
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

  // ---------- eSIM для поездок ----------
  const ESIM = [['Турция', 'turkey', 'turkey'], ['ОАЭ', 'united-arab-emirates', 'united-arab-emirates'], ['Грузия', 'georgia', 'georgia'], ['Египет', 'egypt', 'egypt'],
    ['Таиланд', 'thailand', 'thailand'], ['Китай', 'china', 'china'], ['Южная Корея', 'south-korea', 'south-korea'], ['Япония', 'japan', 'japan'], ['Вьетнам', 'vietnam', 'vietnam'],
    ['Узбекистан', 'uzbekistan', 'uzbekistan'], ['Кыргызстан', 'kyrgyzstan', 'kyrgyzstan'], ['Азербайджан', 'azerbaijan', 'azerbaijan'], ['Армения', 'armenia', 'armenia'],
    ['Индия', 'india', 'india'], ['Малайзия', 'malaysia', 'malaysia'], ['Индонезия (Бали)', 'indonesia', 'indonesia'], ['Мальдивы', 'maldives', 'maldives'], ['Катар', 'qatar', 'qatar'],
    ['Саудовская Аравия', 'saudi-arabia', 'saudi-arabia'], ['Германия', 'germany', 'germany'], ['Италия', 'italy', 'italy'], ['Испания', 'spain', 'spain'], ['Франция', 'france', 'france'],
    ['Чехия', 'czech-republic', 'czech-republic'], ['Великобритания', 'united-kingdom', 'united-kingdom'], ['США', 'united-states', 'united-states'], ['Черногория', 'montenegro', 'montenegro'], ['Сербия', 'serbia', 'serbia']];
  TOOL.esim = pane => {
    const b = box(pane, 'Сколько интернета нужно в поездке', 'Выберите страну и как вы пользуетесь телефоном — посчитаем объём пакета и покажем, где купить eSIM.', `
      <div class="tm-row"><div><label class="tm-f">Страна</label><select data-c>${ESIM.map(([n], i) => `<option value="${i}">${n}</option>`).join('')}</select></div>
        <div><label class="tm-f">Дней в поездке</label><input type="number" data-days min="1" max="90" value="7"></div></div>
      <label class="tm-f">Как пользуетесь интернетом</label><select data-u>
        <option value="0.3">Карты, такси, мессенджеры — около 0,3 ГБ в день</option><option value="1" selected>Плюс соцсети и фото — около 1 ГБ в день</option>
        <option value="2.5">Плюс видео и звонки по видео — около 2,5 ГБ в день</option><option value="5">Раздаю интернет на ноутбук — около 5 ГБ в день</option></select>
      <div data-out></div>`);
    // цены пакетов Airalo из их открытого фида (обновляется раз в неделю), курс доллара — Нацбанк
    let FEED = null, USD = 0;
    Promise.all([T.json('/assets/data/esim.json?v=' + new Date().toISOString().slice(0, 10), 12000), T.json('/api/data?s=nbk', 12000)]).then(([f, n]) => {
      FEED = f && f.c ? f : null; const u = n && n.rates && n.rates.find(r => r.code === 'USD'); USD = u ? u.rate / (u.quant || 1) : 0; run();
    });
    const pkgs = (c, days, need) => {
      const o = FEED && FEED.c[c[1]]; if (!o) return '';
      const fit = o.p.filter(r => r[0] >= days).map(r => ({ d: r[0], gb: r[1], usd: r[2], op: r[3] || o.op }));
      if (!fit.length) return '';
      const minD = Math.min(...fit.map(x => x.d)), list = fit.filter(x => x.d === minD || (x.gb < 0 && x.d <= minD + 5)).sort((a, b) => a.usd - b.usd);
      const best = list.filter(x => x.gb < 0 || x.gb >= need).sort((a, b) => a.usd - b.usd)[0];
      const price = x => (USD ? money(x.usd * USD) + ' · ' : '') + '$' + x.usd;
      const url = x => `https://www.airalo.com/${c[1]}-esim/${x.op}-${x.d}days-${x.gb < 0 ? 'unlimited' : x.gb + 'gb'}`;
      return `<h4 style="margin:16px 0 6px">Пакеты Airalo для страны «${esc(c[0])}» на ${minD} дн.</h4>` + list.slice(0, 8).map(x => `<div class="tp-t"${x === best ? ' style="border-color:var(--accent)"' : ''}><div style="font-size:24px">📶</div><div class="m"><b>${x.gb < 0 ? 'Безлимит' : String(x.gb).replace('.', ',') + ' ГБ'}</b> на ${x.d} дн.${x === best ? ' · <b style="color:var(--ok);font-size:13px">подходит вам</b>' : ''}<br>${price(x)}</div><a href="${esc(go('airalo', url(x), 'esim'))}" target="_blank" rel="sponsored noopener">Купить<small>на Airalo</small></a></div>`).join('') +
        `<p class="tm-note">Цены Airalo в долларах${USD ? ', в тенге — по курсу Нацбанка' : ''}, обновляются раз в неделю. ${ad('airalo')}</p>`;
    };
    const run = () => {
      const c = ESIM[+g(b, '[data-c]').value], days = Math.max(1, Math.min(90, +g(b, '[data-days]').value || 1)), per = +g(b, '[data-u]').value;
      const need = days * per * 1.15, pack = [1, 3, 5, 10, 20, 50].find(x => x >= need);
      g(b, '[data-out]').innerHTML = `<div class="tm-msg ok">${esc(c[0])}, ${days} дн.: нужно примерно <b>${need.toFixed(1).replace('.', ',')} ГБ</b> с запасом 15%. ${pack ? `Берите пакет <b>${pack} ГБ</b> на ${days <= 7 ? 7 : days <= 15 ? 15 : 30} дней.` : 'Выгоднее безлимитный пакет.'}</div>` +
        pkgs(c, days, need) + '<h4 style="margin:16px 0 6px">Другие сервисы eSIM</h4>' +
        pcards([['yesim', 'Yesim — ' + c[0], 'пакеты и безлимит, приложение на русском', `https://yesim.app/country/${c[2]}/`],
          ['drimsim', 'Дримсим', 'одна SIM-карта для 200 стран, работает и без eSIM']], 'esim');
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  // ---------- Трансфер и когда выезжать в аэропорт ----------
  TOOL.transfer = pane => {
    const b = box(pane, 'Когда выезжать в аэропорт', 'Время вылета, тип рейса и дорога — посчитаем, во сколько выйти из дома или отеля.', `
      <div class="tm-row"><div><label class="tm-f">Вылет</label><input type="time" data-t value="09:30"></div>
        <div><label class="tm-f">Рейс</label><select data-k><option value="120">Внутренний (по Казахстану)</option><option value="180" selected>Международный</option></select></div>
        <div><label class="tm-f">Дорога до аэропорта, минут</label><input type="number" data-r min="5" max="300" value="40"></div></div>
      <div class="tm-row"><div><label class="tm-f">Багаж</label><select data-bag><option value="0">Только ручная кладь, онлайн-регистрация</option><option value="20" selected>Сдаю багаж</option></select></div>
        <div><label class="tm-f">Запас на пробки</label><select data-j><option value="0">Ночью, дорога свободна</option><option value="20" selected>Обычный день (+20 мин)</option><option value="45">Час пик или праздник (+45 мин)</option></select></div></div>
      <div data-out></div>`);
    const run = () => {
      const [h, m] = (g(b, '[data-t]').value || '09:30').split(':').map(Number), dep = h * 60 + m;
      const before = +g(b, '[data-k]').value - (+g(b, '[data-bag]').value ? 0 : 30), road = +g(b, '[data-r]').value || 0, jam = +g(b, '[data-j]').value;
      const at = dep - before, leave = at - road - jam, f = x => { x = ((x % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
      g(b, '[data-out]').innerHTML = `<div class="tm-msg ok">Будьте в аэропорту к <b>${f(at)}</b>, выезжайте не позже <b>${f(leave)}</b>${leave < 0 ? ' (накануне вечером)' : ''}. Регистрация на международные рейсы обычно закрывается за 40–60 минут до вылета.</div>`;
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
    box(pane, 'Трансфер из аэропорта за границей', 'Машина с водителем встречает с табличкой, цена фиксируется заранее — удобно ночью, с детьми и багажом.',
      pcards([['gettransfer', 'GetTransfer', 'сравните предложения водителей и выберите цену', 'https://gettransfer.com/ru'],
        ['kiwitaxi', 'Kiwitaxi', 'трансферы в 100+ странах, фиксированная цена', 'https://kiwitaxi.ru/'],
        ['radicalstorage', 'Radical Storage', 'камера хранения в городе: оставить чемодан до заселения или до рейса', 'https://radicalstorage.com/']], 'transfer'));
  };

  // ---------- Аренда авто за границей ----------
  TOOL.rent = pane => {
    const b = box(pane, 'Сколько стоит аренда авто на самом деле', 'Кроме суточной цены считаются страховка, топливо и залог. Введите данные — получите полную сумму.', `
      <div class="tm-row"><div><label class="tm-f">Дней</label><input type="number" data-d min="1" value="5"></div>
        <div><label class="tm-f">Цена в сутки, ₸</label><input type="number" data-p min="0" value="15000"></div>
        <div><label class="tm-f">Доп. страховка в сутки, ₸</label><input type="number" data-i min="0" value="5000"></div></div>
      <div class="tm-row"><div><label class="tm-f">Проедете, км</label><input type="number" data-km min="0" value="600"></div>
        <div><label class="tm-f">Расход, л/100 км</label><input type="number" data-l min="1" step="0.1" value="7"></div>
        <div><label class="tm-f">Бензин, ₸ за литр</label><input type="number" data-f min="0" value="650"></div></div>
      <div class="tm-row"><div><label class="tm-f">Залог (блокируется на карте), ₸</label><input type="number" data-z min="0" value="150000"></div></div>
      <div data-out></div>`);
    const v = s => Math.max(0, +g(b, s).value || 0);
    const run = () => {
      const d = Math.max(1, v('[data-d]')), rent = d * v('[data-p]'), ins = d * v('[data-i]'), fuel = v('[data-km]') * v('[data-l]') / 100 * v('[data-f]'), tot = rent + ins + fuel;
      g(b, '[data-out]').innerHTML = `<table class="tm-tbl"><tr><td>Аренда</td><td class="r">${money(rent)}</td></tr><tr><td>Страховка</td><td class="r">${money(ins)}</td></tr><tr><td>Топливо</td><td class="r">${money(fuel)}</td></tr><tr><td><b>Итого</b></td><td class="r"><b>${money(tot)}</b> (${money(tot / d)} в сутки)</td></tr><tr><td>Залог вернут после сдачи машины</td><td class="r">${money(v('[data-z]'))}</td></tr></table>` +
        pcards([['localrent', 'Localrent', 'местные прокатные компании, часто без залога и кредитной карты', 'https://localrent.com/ru/'],
          ['getrentacar', 'GetRentacar', 'аренда от частных владельцев и прокатов по всему миру', 'https://getrentacar.com/']], 'rent');
    };
    b.addEventListener('input', run); run();
  };

  // ---------- Экскурсии ----------
  const TOURS = [['Стамбул', 'Istanbul'], ['Анталья', 'Antalya'], ['Дубай', 'Dubai'], ['Тбилиси', 'Tbilisi'], ['Баку', 'Baku'], ['Ереван', 'Yerevan'], ['Ташкент', 'Tashkent'], ['Самарканд', 'Samarkand'],
    ['Бухара', 'Bukhara'], ['Каир', 'Cairo'], ['Шарм-эль-Шейх', 'Sharm_El_Sheikh'], ['Хургада', 'Hurghada'], ['Пхукет', 'Phuket'], ['Бангкок', 'Bangkok'], ['Бали', 'Bali'], ['Рим', 'Rome'], ['Париж', 'Paris'],
    ['Барселона', 'Barcelona'], ['Прага', 'Prague'], ['Москва', 'Moscow'], ['Санкт-Петербург', 'Saint_Petersburg'], ['Казань', 'Kazan'], ['Пекин', 'Beijing'], ['Сеул', 'Seoul']];
  TOOL.tours = pane => {
    const b = box(pane, 'Экскурсии в городе', 'Выберите город — откроем экскурсии от местных гидов: на русском языке, с отзывами и ценами.', `
      <label class="tm-f">Город</label><select data-c>${TOURS.map(([n], i) => `<option value="${i}">${n}</option>`).join('')}</select><div data-out></div>`);
    const run = () => {
      const c = TOURS[+g(b, '[data-c]').value];
      g(b, '[data-out]').innerHTML = pcards([['tripster', 'Трипстер — ' + c[0], 'авторские экскурсии от местных гидов, отзывы путешественников', `https://experience.tripster.ru/experience/${c[1]}/`],
        ['sputnik8', 'Sputnik8', 'групповые и индивидуальные экскурсии, билеты в музеи', 'https://www.sputnik8.com/']], 'tours');
    };
    g(b, '[data-c]').onchange = run; run();
  };

  // ---------- Компенсация за задержку рейса (правила ЕС 261/2004) ----------
  const APT = [['NQZ', 'Астана', 51.02, 71.47], ['ALA', 'Алматы', 43.35, 77.04], ['CIT', 'Шымкент', 42.36, 69.48], ['SCO', 'Актау', 43.86, 51.09], ['GUW', 'Атырау', 47.12, 51.82],
    ['AKX', 'Актобе', 50.25, 57.21], ['KGF', 'Караганда', 49.67, 73.33], ['UKK', 'Усть-Каменогорск', 50.04, 82.49], ['TAS', 'Ташкент', 41.26, 69.28], ['IST', 'Стамбул', 41.26, 28.74],
    ['AYT', 'Анталья', 36.90, 30.80], ['DXB', 'Дубай', 25.25, 55.36], ['TBS', 'Тбилиси', 41.67, 44.95], ['GYD', 'Баку', 40.47, 50.05], ['EVN', 'Ереван', 40.15, 44.40],
    ['FRA', 'Франкфурт', 50.04, 8.56, 1], ['MUC', 'Мюнхен', 48.35, 11.79, 1], ['BER', 'Берлин', 52.37, 13.50, 1], ['CDG', 'Париж', 49.01, 2.55, 1], ['AMS', 'Амстердам', 52.31, 4.77, 1],
    ['FCO', 'Рим', 41.80, 12.25, 1], ['MXP', 'Милан', 45.63, 8.72, 1], ['BCN', 'Барселона', 41.30, 2.08, 1], ['MAD', 'Мадрид', 40.49, -3.57, 1], ['VIE', 'Вена', 48.11, 16.57, 1],
    ['PRG', 'Прага', 50.10, 14.26, 1], ['WAW', 'Варшава', 52.17, 20.97, 1], ['BUD', 'Будапешт', 47.44, 19.26, 1], ['RIX', 'Рига', 56.92, 23.97, 1], ['VNO', 'Вильнюс', 54.63, 25.29, 1],
    ['HEL', 'Хельсинки', 60.32, 24.96, 1], ['ATH', 'Афины', 37.94, 23.94, 1], ['LCA', 'Ларнака', 34.88, 33.63, 1], ['LIS', 'Лиссабон', 38.77, -9.13, 1], ['ZRH', 'Цюрих', 47.46, 8.55, 1],
    ['LHR', 'Лондон', 51.47, -0.45, 1], ['BKK', 'Бангкок', 13.69, 100.75], ['SSH', 'Шарм-эль-Шейх', 27.98, 34.39], ['ICN', 'Сеул', 37.46, 126.44], ['PEK', 'Пекин', 40.08, 116.58]];
  const dist = (a, b) => { const r = x => x * Math.PI / 180, dl = r(b[2] - a[2]), dg = r(b[3] - a[3]), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[2])) * Math.cos(r(b[2])) * Math.sin(dg / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
  TOOL.comp = pane => {
    const opt = sel => APT.map(([c, n]) => `<option value="${c}" ${c === sel ? 'selected' : ''}>${n} (${c})</option>`).join('');
    const b = box(pane, 'Положена ли компенсация за рейс', 'Проверка по правилам ЕС (Регламент 261/2004): задержка прилёта от 3 часов, отмена рейса или отказ в посадке.', `
      <div class="tm-row"><div><label class="tm-f">Откуда</label><select data-a>${opt('FRA')}</select></div><div><label class="tm-f">Куда</label><select data-b>${opt('NQZ')}</select></div></div>
      <div class="tm-row"><div><label class="tm-f">Что случилось</label><select data-w><option value="delay">Задержка рейса</option><option value="cancel">Отмена менее чем за 14 дней</option><option value="deny">Отказ в посадке (овербукинг)</option></select></div>
        <div><label class="tm-f">Опоздание прилёта, часов</label><input type="number" data-h min="0" step="0.5" value="4"></div></div>
      <label class="tm-chk"><input type="checkbox" data-eu> Авиакомпания из ЕС (Lufthansa, Wizz Air, airBaltic, LOT, KLM, Air France и др.)</label>
      <label class="tm-chk"><input type="checkbox" data-x> Причина — непогода, забастовка диспетчеров или другие чрезвычайные обстоятельства</label>
      <div data-out></div>`);
    const run = () => {
      const A = APT.find(x => x[0] === g(b, '[data-a]').value), B = APT.find(x => x[0] === g(b, '[data-b]').value), w = g(b, '[data-w]').value, h = +g(b, '[data-h]').value || 0;
      const eu = g(b, '[data-eu]').checked, km = Math.round(dist(A, B)), out = g(b, '[data-out]');
      if (A === B) { out.innerHTML = '<div class="tm-msg warn">Выберите разные аэропорты.</div>'; return; }
      const covered = !!A[4] || (!!B[4] && eu);
      const RC = (window.TOOLO_RATES && window.TOOLO_RATES.c) || {}, cv = (k, d) => (typeof RC[k] === 'number' ? RC[k] : d);
      let sum = km <= 1500 ? cv('eu1', 250) : km <= 3500 || (A[4] && B[4]) ? cv('eu2', 400) : cv('eu3', 600);
      let msg;
      if (!covered) msg = `<div class="tm-msg warn">Правила ЕС здесь не действуют: рейс вылетает не из ЕС${B[4] ? ', а авиакомпания не европейская' : ''}. Компенсацию можно требовать по правилам страны вылета или перевозчика — проверьте в сервисах ниже.</div>`;
      else if (g(b, '[data-x]').checked) msg = '<div class="tm-msg warn">При чрезвычайных обстоятельствах денежная компенсация не положена, но авиакомпания обязана дать питание, связь и при необходимости гостиницу.</div>';
      else if (w === 'delay' && h < 3) msg = '<div class="tm-msg warn">Компенсация положена, если вы прилетели с опозданием от 3 часов. При задержке от 2 часов положены питание и связь.</div>';
      else msg = `<div class="tm-msg ok">Расстояние ${km.toLocaleString('ru-RU')} км. Вам может быть положено <b>€${sum} на каждого пассажира</b>, включая детей с билетом.${w !== 'delay' ? ' Если авиакомпания предложила замену с небольшим опозданием, сумму могут уменьшить вдвое.' : ''}</div>`;
      out.innerHTML = msg + pcards([['airhelp', 'AirHelp', 'подадут заявку за вас; платите процент, только если выиграют', 'https://www.airhelp.com/ru/'],
        ['compensair', 'Compensair', 'проверка рейса и требование компенсации без предоплаты', 'https://www.compensair.com/']], 'comp');
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  T.travel = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Путешествия</h1><p class="sub">Авиабилеты, отели, поезда, безвизовые страны и конвертер валют</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); // форма Авиасейлс уводит на их сайт сразу после поиска, поэтому вместо неё — свой поиск с ценами на toolo
      if (opts.only === 'visa') box(p, 'Билеты в безвизовые страны', 'Сравните цены по дням прямо на toolo — на сайт продавца перейдёте только для покупки.', '<a class="tm-btn" href="/deshevye-aviabilety">Найти билеты с ценами</a>');
      if (opts.only === 'hotels') widget(p, 'ostrovok', 'https://tpwdg.com/content?trs=625373&shmarker=830124&locale={L}&logo=false&powered_by=true&campaign_id=459&promo_id=7148', 260);
      if (opts.only === 'comp') widget(p, 'airhelp', 'https://tpwdg.com/content?trs=625373&shmarker=830124&lang={L}&powered_by=true&campaign_id=120&promo_id=8679', 220);
      if (opts.only === 'visa') box(p, 'Связь и трансфер в поездке', 'Интернет без роуминга и машина из аэропорта — две вещи, о которых лучше позаботиться до вылета.',
        pcards([['airalo', 'Airalo', 'eSIM для 200 стран, установка по QR-коду', 'https://www.airalo.com/'], ['yesim', 'Yesim', 'eSIM-пакеты и безлимит, приложение на русском', 'https://yesim.app/'],
          ['drimsim', 'Дримсим', 'одна SIM-карта для поездок по всему миру'], ['gettransfer', 'GetTransfer', 'трансфер из аэропорта по цене, которую выберете сами', 'https://gettransfer.com/ru'],
          ['kiwitaxi', 'Kiwitaxi', 'трансфер с фиксированной ценой, встреча с табличкой', 'https://kiwitaxi.ru/']], 'visa'));
      return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'travel');
  };
})(window.TM);
