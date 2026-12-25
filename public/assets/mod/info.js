/* toolo — Инфо-панель: погода по городам, мировое время, новости, популярные запросы, ТВ онлайн, полезные ресурсы. */
(function (T) {
  'use strict';
  const esc = T.esc, num = T.num;
  const TOOLS = [
    { id: 'weather', t: 'Погода', ico: '🌤️' },
    { id: 'news', t: 'Новости', ico: '📰' },
    { id: 'trends', t: 'Что ищут в Казахстане', ico: '🔥' },
    { id: 'clock', t: 'Мировое время', ico: '🕒' },
    { id: 'tv', t: 'ТВ онлайн', ico: '📺' },
    { id: 'links', t: 'Полезные ресурсы', ico: '🔗' }
  ];
  const CITIES = { 'Астана': [51.1605, 71.4704], 'Алматы': [43.2389, 76.8897], 'Шымкент': [42.3417, 69.5901], 'Караганда': [49.806, 73.0858], 'Актобе': [50.2797, 57.2072], 'Тараз': [42.9, 71.3667], 'Павлодар': [52.2873, 76.9674], 'Усть-Каменогорск': [49.9489, 82.6279], 'Семей': [50.4111, 80.2275], 'Атырау': [47.0945, 51.9238], 'Костанай': [53.2144, 63.6246], 'Кызылорда': [44.8488, 65.4823], 'Уральск': [51.2333, 51.3667], 'Петропавловск': [54.8667, 69.15], 'Актау': [43.65, 51.1667], 'Туркестан': [43.2973, 68.2517], 'Кокшетау': [53.2833, 69.3833], 'Талдыкорган': [45.0156, 78.3739], 'Конаев': [43.8667, 77.0667], 'Жезказган': [47.7833, 67.7667] };
  const WMO = { 0: ['☀️', 'Ясно'], 1: ['🌤️', 'Преимущественно ясно'], 2: ['⛅', 'Переменная облачность'], 3: ['☁️', 'Пасмурно'], 45: ['🌫️', 'Туман'], 48: ['🌫️', 'Изморозь'], 51: ['🌦️', 'Слабая морось'], 53: ['🌦️', 'Морось'], 55: ['🌧️', 'Сильная морось'], 56: ['🌧️', 'Ледяная морось'], 57: ['🌧️', 'Ледяная морось'], 61: ['🌦️', 'Небольшой дождь'], 63: ['🌧️', 'Дождь'], 65: ['🌧️', 'Сильный дождь'], 66: ['🌧️', 'Ледяной дождь'], 67: ['🌧️', 'Ледяной дождь'], 71: ['🌨️', 'Небольшой снег'], 73: ['🌨️', 'Снег'], 75: ['❄️', 'Сильный снег'], 77: ['🌨️', 'Снежная крупа'], 80: ['🌦️', 'Ливень'], 81: ['🌧️', 'Ливни'], 82: ['⛈️', 'Сильный ливень'], 85: ['🌨️', 'Снегопад'], 86: ['❄️', 'Сильный снегопад'], 95: ['⛈️', 'Гроза'], 96: ['⛈️', 'Гроза с градом'], 99: ['⛈️', 'Гроза с сильным градом'] };
  const W = c => WMO[c] || ['🌡️', '—'];
  const DIR = d => ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'][Math.round(((d % 360) / 45)) % 8];
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  const ago = d => { const m = Math.round((Date.now() - new Date(d)) / 60000); return isNaN(m) ? '' : m < 60 ? m + ' мин назад' : m < 1440 ? Math.round(m / 60) + ' ч назад' : new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); };

  const TOOL = {};
  TOOL.weather = pane => {
    let city = (() => { try { return localStorage.getItem('toolo_city') || 'Астана'; } catch (e) { return 'Астана'; } })();
    const b = box(pane, 'Погода', 'Сейчас, по часам и на неделю — для любого города.',
      `<div class="tm-row"><div><label class="tm-f">Найти город (любой в мире)</label><input data-q placeholder="Например: Балхаш, Бишкек, Дубай"></div><div style="display:flex;align-items:end;gap:8px"><button type="button" class="tm-btn" data-s>Найти</button><button type="button" class="tm-btn alt" data-geo>📍 Где я</button></div></div>
      <div class="tm-chips" data-c>${Object.keys(CITIES).map(c => `<button type="button" data-city="${c}">${c}</button>`).join('')}</div><div data-out><div class="tm-spin"></div></div>`);
    const show = async (name, lat, lon) => {
      const out = g(b, '[data-out]'); T.progress(out, 'Загружаю прогноз…');
      T.qa('[data-city]', b).forEach(x => x.classList.toggle('on', x.dataset.city === name));
      try { localStorage.setItem('toolo_city', name); } catch (e) {}
      const d = await T.json(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,surface_pressure,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset,wind_speed_10m_max&timezone=auto&forecast_days=7&wind_speed_unit=ms`, 15000);
      if (!d || !d.current) {
        const f = await T.json(`/api/data?s=weather&lat=${lat}&lon=${lon}`, 12000);
        if (f && isFinite(f.temp)) { out.innerHTML = `<div class="tm-msg"><div style="font-size:15px;color:var(--muted)">${esc(name)} · сейчас</div><div style="font-size:40px;font-weight:800">${Math.round(f.temp)}°</div><div>Ветер ${num(f.wind, 1)} м/с · влажность ${Math.round(f.hum)}%</div></div><div class="tm-note">Подробный прогноз сейчас недоступен — показана текущая погода (${esc(f.source)}). Обновите страницу позже.</div>`; return; }
        T.msg(out, 'Сервис погоды сейчас не ответил. Попробуйте через минуту.', 'bad'); return;
      }
      const c = d.current, [ic, tx] = W(c.weather_code);
      const nowI = d.hourly.time.findIndex(t => t >= c.time.slice(0, 13));
      const hrs = d.hourly.time.slice(Math.max(0, nowI), Math.max(0, nowI) + 24).map((t, i) => [t, d.hourly.temperature_2m[nowI + i], d.hourly.weather_code[nowI + i], d.hourly.precipitation_probability[nowI + i]]);
      out.innerHTML = `<div class="tm-msg" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="font-size:52px;line-height:1">${ic}</div><div><div style="font-size:15px;color:var(--muted)">${esc(name)} · сейчас</div><div style="font-size:40px;font-weight:800;letter-spacing:-1px">${Math.round(c.temperature_2m)}°</div><div>${tx}, ощущается как ${Math.round(c.apparent_temperature)}°</div></div>
        <div class="tm-kv" style="flex:1;margin:0"><div><div class="k">Ветер</div><div class="v">${num(c.wind_speed_10m, 1)} м/с</div><div class="d">${DIR(c.wind_direction_10m)}</div></div><div><div class="k">Влажность</div><div class="v">${c.relative_humidity_2m}%</div></div><div><div class="k">Давление</div><div class="v">${Math.round(c.surface_pressure * 0.750062)}</div><div class="d">мм рт. ст.</div></div><div><div class="k">Восход / закат</div><div class="v" style="font-size:16px">${d.daily.sunrise[0].slice(11)} / ${d.daily.sunset[0].slice(11)}</div></div></div></div>
        <div style="display:flex;gap:8px;overflow-x:auto;padding:12px 0 4px">${hrs.map(([t, v, w, p]) => `<div style="flex:none;text-align:center;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:8px 10px;min-width:58px"><div style="font-size:12px;color:var(--muted)">${t.slice(11, 13)}:00</div><div style="font-size:20px">${W(w)[0]}</div><div style="font-weight:700">${Math.round(v)}°</div>${p ? `<div style="font-size:11px;color:var(--accent)">💧${p}%</div>` : ''}</div>`).join('')}</div>
        <table class="tm-tbl">${d.daily.time.map((t, i) => { const dt = new Date(t + 'T12:00'); return `<tr><td style="width:34%"><b>${i ? dt.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Сегодня'}</b></td><td>${W(d.daily.weather_code[i])[0]} ${W(d.daily.weather_code[i])[1]}</td><td class="r"><b>${Math.round(d.daily.temperature_2m_max[i])}°</b> <span style="color:var(--muted)">${Math.round(d.daily.temperature_2m_min[i])}°</span></td><td class="r" style="color:var(--muted)">${d.daily.precipitation_sum[i] ? '💧' + num(d.daily.precipitation_sum[i], 1) + ' мм' : ''}</td></tr>`; }).join('')}</table>
        <div class="tm-note">Данные: Open-Meteo (модели метеослужб). Время — местное для города.</div>`;
    };
    const search = async () => {
      const q = g(b, '[data-q]').value.trim(); if (!q) return;
      const r = await T.json(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=ru&format=json`, 12000);
      const p = r && r.results && r.results[0];
      if (!p) { T.msg(g(b, '[data-out]'), 'Город не найден. Проверьте написание.', 'bad'); return; }
      show(p.name + (p.country_code !== 'KZ' && p.country ? ', ' + p.country : ''), p.latitude, p.longitude);
    };
    b.addEventListener('click', e => { const c = e.target.closest('[data-city]'); if (c) show(c.dataset.city, ...CITIES[c.dataset.city]); });
    g(b, '[data-s]').onclick = search; g(b, '[data-q]').addEventListener('keydown', e => e.key === 'Enter' && search());
    g(b, '[data-geo]').onclick = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => show('Моё местоположение', p.coords.latitude.toFixed(3), p.coords.longitude.toFixed(3)), () => T.msg(g(b, '[data-out]'), 'Нет доступа к геолокации — разрешите его в браузере или выберите город.', 'warn')) : 0;
    const known = CITIES[city]; known ? show(city, ...known) : show('Астана', ...CITIES['Астана']);
  };

  TOOL.news = pane => {
    const b = box(pane, 'Новости Казахстана', 'Свежие публикации ведущих казахстанских изданий в одной ленте.',
      `<div class="tm-row"><div><label class="tm-f">Поиск по заголовкам</label><input data-f placeholder="Например: налог, тенге, Астана"></div></div><div class="tm-chips" data-c></div><div data-out><div class="tm-spin"></div></div>`);
    let all = [], src = 'Все';
    const draw = () => {
      const f = g(b, '[data-f]').value.trim().toLowerCase();
      const rows = all.filter(n => (src === 'Все' || n.source === src) && (!f || n.title.toLowerCase().includes(f)));
      g(b, '[data-out]').innerHTML = rows.length ? rows.slice(0, 40).map(n => `<div style="padding:11px 0;border-bottom:1px solid var(--line)"><a href="${esc(n.url)}" target="_blank" rel="noopener" style="font-weight:600;color:var(--ink);text-decoration:none;font-size:15px">${esc(n.title)}</a><div style="font-size:12.5px;color:var(--muted);margin-top:2px">${esc(n.source)} · ${ago(n.date)}</div></div>`).join('') + '<div class="tm-note">Заголовки из RSS-лент изданий, ссылки ведут на их сайты.</div>' : '<div class="tm-msg">Ничего не найдено — измените запрос.</div>';
    };
    T.json('/api/data?s=news', 15000).then(d => {
      if (!d || !d.list) { T.msg(g(b, '[data-out]'), 'Новости сейчас не загрузились. Попробуйте позже.', 'warn'); return; }
      all = d.list;
      g(b, '[data-c]').innerHTML = ['Все', ...d.feeds].map(x => `<button type="button" data-s="${esc(x)}" class="${x === 'Все' ? 'on' : ''}">${esc(x)}</button>`).join('');
      draw();
    });
    g(b, '[data-f]').addEventListener('input', draw);
    b.addEventListener('click', e => { const c = e.target.closest('[data-s]'); if (c) { src = c.dataset.s; T.qa('[data-s]', b).forEach(x => x.classList.toggle('on', x === c)); draw(); } });
  };

  TOOL.trends = pane => {
    const b = box(pane, 'Что сейчас ищут в Казахстане', 'Популярные поисковые запросы за последние сутки по данным Google Trends.', '<div data-out><div class="tm-spin"></div></div>');
    T.json('/api/data?s=trends', 15000).then(d => {
      const out = g(b, '[data-out]');
      if (!d || !d.list || !d.list.length) { T.msg(out, 'Тренды сейчас недоступны. Попробуйте позже.', 'warn'); return; }
      out.innerHTML = d.list.map((t, i) => `<div style="display:flex;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)"><div style="font-size:20px;font-weight:800;color:var(--accent);min-width:28px">${i + 1}</div><div style="flex:1"><a href="https://www.google.com/search?q=${encodeURIComponent(t.title)}" target="_blank" rel="noopener" style="font-weight:700;color:var(--ink);text-decoration:none;font-size:15.5px">${esc(t.title)}</a> <span style="font-size:12px;color:var(--muted)">${esc(t.traffic)} запросов · ${ago(t.date)}</span>${t.news.map(n => `<div style="font-size:13px;margin-top:3px"><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a> <span style="color:var(--muted)">— ${esc(n.source)}</span></div>`).join('')}</div></div>`).join('');
    });
  };

  TOOL.clock = pane => {
    const Z = [['Казахстан', 'Asia/Aqtobe'], ['Москва', 'Europe/Moscow'], ['Ташкент', 'Asia/Tashkent'], ['Бишкек', 'Asia/Bishkek'], ['Стамбул', 'Europe/Istanbul'], ['Дубай', 'Asia/Dubai'], ['Мекка', 'Asia/Riyadh'], ['Пекин', 'Asia/Shanghai'], ['Сеул', 'Asia/Seoul'], ['Токио', 'Asia/Tokyo'], ['Лондон', 'Europe/London'], ['Берлин / Париж', 'Europe/Berlin'], ['Нью-Йорк', 'America/New_York'], ['Лос-Анджелес', 'America/Los_Angeles'], ['Сидней', 'Australia/Sydney']];
    const b = box(pane, 'Мировое время', 'Весь Казахстан с 1 марта 2024 года живёт в одном часовом поясе — UTC+5.',
      `<div class="tm-kv" data-k></div><h3 style="margin-top:18px">Перевести время</h3><div class="tm-row"><div><label class="tm-f">Время в Казахстане</label><input type="time" data-t value="09:00"></div></div><div data-conv></div>`);
    const tick = () => {
      if (!b.isConnected) return clearInterval(iv);
      g(b, '[data-k]').innerHTML = Z.map(([n, z]) => { const d = new Date(); const t = d.toLocaleTimeString('ru-RU', { timeZone: z, hour: '2-digit', minute: '2-digit', second: '2-digit' }); const dd = d.toLocaleDateString('ru-RU', { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' }); return `<div><div class="k">${n}</div><div class="v" style="font-variant-numeric:tabular-nums">${t}</div><div class="d">${dd}</div></div>`; }).join('');
    };
    const conv = () => {
      const [h, m] = (g(b, '[data-t]').value || '09:00').split(':').map(Number);
      const base = new Date(); base.setUTCHours(h - 5, m, 0, 0);
      g(b, '[data-conv]').innerHTML = `<table class="tm-tbl">${Z.slice(1).map(([n, z]) => `<tr><td>${n}</td><td class="r"><b>${base.toLocaleTimeString('ru-RU', { timeZone: z, hour: '2-digit', minute: '2-digit' })}</b> <span style="color:var(--muted)">${base.toLocaleDateString('ru-RU', { timeZone: z, weekday: 'short' })}</span></td></tr>`).join('')}</table>`;
    };
    const iv = setInterval(tick, 1000); tick();
    g(b, '[data-t]').addEventListener('input', conv); conv();
  };

  // Официальные YouTube-каналы телеканалов: если идёт эфир — показываем его, иначе свежие видео канала.
  const TVCH = [
    ['24kz', '24KZ (Хабар 24)', 'Новости Казахстана 24/7', 'news', 'https://24.kz/ru/live-24-kz'],
    ['qazaqstan', 'Qazaqstan', 'Национальный канал', 'news', 'https://qazaqstan.tv/live'],
    ['atameken', 'Atameken Business', 'Деловые новости и экономика', 'news', 'https://inbusiness.kz/ru/tv'],
    ['kanal31', '31 канал', 'Новости и программы', 'news', 'https://31.kz/kz/live'],
    ['khabar', 'Хабар', 'Республиканский канал', 'news', 'https://khabar.kz/kk/ba-darlama/onlajn-k-rsetilim'],
    ['astanatv', 'Телеканал «Астана»', 'Новости и программы столицы', 'news', 'https://astanatv.kz/ru/live'],
    ['almatytv', 'Almaty TV', 'Новости и программы Алматы', 'news', 'https://almaty.tv/ru/broadcasting'],
    ['euronews', 'Euronews', 'Мировые новости на русском', 'world', 'https://ru.euronews.com/live'],
    ['dw', 'DW', 'Мировые новости на русском', 'world'],
    ['qazsport', 'Qazsport', 'Спорт: обзоры, голы, трансляции', 'sport', 'https://qazsporttv.kz/kz/live'],
    ['kazakhfilm', 'Казахфильм', 'Казахстанское кино', 'kino'],
    ['eltv', 'El Arna', 'Сериалы и шоу', 'kino', 'https://elarna.kz/ru/onlajn-translyatsiya'],
    ['jibekjoly', 'Jibek Joly', 'Сериалы и развлечения', 'kino', 'https://jjtv.kz/ru/live'],
    ['balapan', 'Балапан', 'Детский канал', 'kids', 'https://balapan.tv/live']
  ];
  const TVCAT = [['all', 'Все'], ['sport', '⚽ Спорт'], ['news', '📰 Новости Казахстана'], ['world', '🌍 Мир'], ['kino', '🎬 Кино и сериалы'], ['kids', '🧸 Детям']];
  TOOL.tv = (pane, opts = {}) => {
    const b = box(pane, 'ТВ онлайн', 'Смотрите прямо здесь: официальные эфиры и видео телеканалов с их каналов на YouTube. Если эфир сейчас не идёт — показываются свежие выпуски.', `
      <div data-player style="position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#cbd5e1;font-size:14px">Выберите канал ниже</div>
      <div data-now style="margin:10px 0 4px;font-weight:700"></div>
      <div class="tm-btns" style="margin:6px 0 2px;align-items:center"><button type="button" class="tm-btn alt sm" data-pip>⧉ Мини-экран</button><span data-pipn style="font-size:13px;color:var(--muted)">Видео в маленьком окне поверх всех вкладок и программ — смотрите и работайте.</span></div>
      <div class="tm-chips" data-cat>${TVCAT.map(([id, t]) => `<button type="button" data-k="${id}" class="${id === (opts.cat || 'all') ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div data-list class="tm-links" style="margin-top:12px"></div>
      <div class="tm-note">Видео воспроизводятся плеером YouTube с официальных каналов телеканалов. Некоторые трансляции владелец разрешает смотреть только на YouTube — тогда откройте канал по ссылке.</div>
      <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">Если YouTube заблокирован</summary><p class="tm-note">Откройте эфир на официальном сайте телеканала — он работает без YouTube. Некоторые трансляции доступны только из Казахстана.</p><div class="tm-links">${TVCH.filter(c => c[4]).map(([id, t, d, k, u]) => `<a href="${u}" target="_blank" rel="noopener"><i>LIVE ↗</i><b>${esc(t)}</b><span>${esc(d)}</span></a>`).join('')}</div></details>`);
    let st = {}, cat = opts.cat || 'all', cur = null, pw = null;
    const play = id => {
      const ch = TVCH.find(x => x[0] === id), s = st[id] || {};
      if (!ch) return; cur = id;
      const src = s.live ? `https://www.youtube-nocookie.com/embed/${s.live}?autoplay=1&rel=0` : s.channel ? `https://www.youtube-nocookie.com/embed/videoseries?list=UU${s.channel.slice(2)}&rel=0` : null;
      const pl = g(b, '[data-player]');
      if (pw && !pw.closed) {
        // мини-экран открыт — переключаем канал в нём
        if (src) { const f = pw.document.querySelector('iframe'); if (f) f.src = src; pw.document.title = ch[1]; }
        pl.innerHTML = `<div style="text-align:center;padding:20px">▶ ${esc(ch[1])} — в мини-экране<br><button type="button" class="tm-btn sm" data-back style="margin-top:10px">Вернуть сюда</button></div>`;
        g(b, '[data-now]').innerHTML = `<b>${esc(ch[1])}</b>`;
        T.qa('[data-ch]', b).forEach(x => x.style.borderColor = x.dataset.ch === id ? 'var(--accent)' : '');
        return;
      }
      const site = ch[4] ? `<a href="${ch[4]}" target="_blank" rel="noopener">эфир на сайте канала ↗</a>` : '';
      pl.innerHTML = src ? `<iframe src="${src}" title="${esc(ch[1])}" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : ch[4] ? `<div style="text-align:center;padding:20px"><p style="margin:0 0 12px">Этот канал показывает эфир только на своём сайте.</p><a class="tm-btn" href="${ch[4]}" target="_blank" rel="noopener">Смотреть на сайте канала ↗</a></div>` : 'Канал временно недоступен';
      g(b, '[data-now]').innerHTML = `${s.live ? '<span style="color:#dc2626">● Прямой эфир</span>' : s.channel ? '▶ Свежие видео' : '● LIVE'} · <b>${esc(ch[1])}</b> · ${s.channel ? `<a href="https://www.youtube.com/channel/${s.channel}" target="_blank" rel="noopener">канал на YouTube ↗</a>` : ''}${site ? (s.channel ? ' · ' : '') + site : ''}`;
      T.qa('[data-ch]', b).forEach(x => x.style.borderColor = x.dataset.ch === id ? 'var(--accent)' : '');
      try { localStorage.setItem('toolo_tv', id); } catch (e) {}
      if (innerWidth < 700) pl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const draw = () => {
      const list = TVCH.filter(c => cat === 'all' || c[3] === cat);
      g(b, '[data-list]').innerHTML = list.map(([id, t, d]) => { const s = st[id] || {}; return `<a href="#" data-ch="${id}"><i>${s.live ? '<span style="color:#dc2626">● эфир</span>' : s.channel ? 'видео' : 'LIVE ↗'}</i><b>${esc(t)}</b><span>${esc(d)}</span></a>`; }).join('');
      T.qa('[data-ch]', b).forEach(x => x.style.borderColor = x.dataset.ch === cur ? 'var(--accent)' : '');
    };
    const pipOpen = async () => {
      const n = g(b, '[data-pipn]');
      if (!T.pipOk()) { n.textContent = T.pipNote(); return; }
      const s = st[cur] || {}, src = s.live ? `https://www.youtube-nocookie.com/embed/${s.live}?autoplay=1&rel=0` : s.channel ? `https://www.youtube-nocookie.com/embed/videoseries?list=UU${s.channel.slice(2)}&rel=0` : null;
      if (!src) { n.textContent = 'Этот канал показывает эфир только на своём сайте — мини-экран для него недоступен.'; return; }
      try { pw = await T.pip(560, 315); } catch (er) { n.textContent = 'Браузер не открыл мини-экран: ' + er.message; return; }
      if (!pw) return;
      const ch = TVCH.find(x => x[0] === cur);
      pw.document.title = ch ? ch[1] : 'toolo ТВ';
      pw.document.body.style.background = '#000';
      pw.document.body.innerHTML = `<iframe src="${src}" style="position:fixed;inset:0;width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      pw.addEventListener('pagehide', () => { pw = null; if (document.body.contains(b)) play(cur); });
      play(cur);
    };
    b.addEventListener('click', e => {
      if (e.target.closest('[data-pip]')) { pipOpen(); return; }
      if (e.target.closest('[data-back]')) { if (pw) pw.close(); pw = null; play(cur); return; }
      const c = e.target.closest('[data-ch]'); if (c) { e.preventDefault(); play(c.dataset.ch); return; }
      const k = e.target.closest('[data-k]'); if (k) { cat = k.dataset.k; T.qa('[data-k]', b).forEach(x => x.classList.toggle('on', x === k)); draw(); }
    });
    draw();
    (async () => {
      const d = await T.json('/api/data?s=tv', 20000);
      if (d && d.channels) st = d.channels;
      draw();
      let first = null; try { first = localStorage.getItem('toolo_tv'); } catch (e) {}
      play(opts.cat ? (TVCH.find(c => c[3] === opts.cat) || TVCH[0])[0] : st[first] ? first : (TVCH.find(c => (st[c[0]] || {}).live) || TVCH[0])[0]);
    })();
  };

  TOOL.links = pane => {
    const L = [
      ['Государство', [['https://egov.kz', 'eGov', 'Госуслуги онлайн'], ['https://adilet.zan.kz', 'Әділет', 'Законодательство РК'], ['https://www.gov.kz', 'Gov.kz', 'Сайты госорганов'], ['https://kgd.gov.kz', 'КГД', 'Налоги'], ['https://stat.gov.kz', 'Бюро нацстатистики', 'Статистика и регистр юрлиц'], ['https://data.egov.kz', 'Открытые данные', 'Госреестры']]],
      ['Финансы', [['https://nationalbank.kz', 'Нацбанк РК', 'Курсы, ставка, статистика'], ['https://kase.kz', 'KASE', 'Фондовая биржа'], ['https://www.enpf.kz', 'ЕНПФ', 'Пенсионные накопления'], ['https://otbasybank.kz', 'Отбасы банк', 'Жилищные депозиты'], ['https://fgd.kz', 'КФГД', 'Гарантирование депозитов']]],
      ['Работа и бизнес', [['https://www.enbek.kz', 'Enbek.kz', 'Вакансии и трудовые договоры'], ['https://goszakup.gov.kz', 'Госзакупки', 'Тендеры'], ['https://online.zakon.kz', 'Zakon.kz', 'Законы с комментариями'], ['https://atameken.kz', 'Атамекен', 'Палата предпринимателей']]],
      ['Повседневное', [['https://post.kz', 'Казпочта', 'Посылки и платежи'], ['https://www.railways.kz', 'КТЖ', 'ЖД билеты'], ['https://2gis.kz', '2ГИС', 'Карты и организации'], ['https://www.gismeteo.kz', 'Gismeteo', 'Погода']]]
    ];
    const b = box(pane, 'Полезные ресурсы', 'Официальные и проверенные сайты, которые нужны в работе и в жизни.');
    L.forEach(([h, a]) => b.insertAdjacentHTML('beforeend', `<div class="tm-f" style="margin-top:14px;font-weight:700;color:var(--ink)">${h}</div><div class="tm-links">${a.map(([u, t, d]) => `<a href="${u}" target="_blank" rel="noopener"><b>${t} ↗</b><span>${d}</span></a>`).join('')}</div>`));
  };

  T.info = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Инфо-панель</h1><p class="sub">Погода, новости, тренды, мировое время и ТВ онлайн</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p, opts); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'info');
  };
})(window.TM);
