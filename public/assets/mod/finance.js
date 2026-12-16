/* toolo — Финансы и рынки: официальные курсы Нацбанка, конвертер, KASE, металлы, нефть и топливо, топ-30 крипто, мировые индексы. */
(function (T) {
  'use strict';
  const esc = T.esc, num = T.num;
  const TOOLS = [
    { id: 'rates', t: 'Курсы валют', ico: '💱' },
    { id: 'convert', t: 'Конвертер', ico: '🔄' },
    { id: 'metals', t: 'Металлы', ico: '🥇' },
    { id: 'fuel', t: 'Нефть и топливо', ico: '⛽' },
    { id: 'crypto', t: 'Топ-30 крипто', ico: '₿' },
    { id: 'markets', t: 'KASE и мировые рынки', ico: '📈' }
  ];
  const CUR = {
    USD: ['🇺🇸', 'Доллар США'], EUR: ['🇪🇺', 'Евро'], RUB: ['🇷🇺', 'Российский рубль'], CNY: ['🇨🇳', 'Китайский юань'], GBP: ['🇬🇧', 'Фунт стерлингов'], KGS: ['🇰🇬', 'Киргизский сом'], UZS: ['🇺🇿', 'Узбекский сум'], TRY: ['🇹🇷', 'Турецкая лира'], AED: ['🇦🇪', 'Дирхам ОАЭ'], JPY: ['🇯🇵', 'Японская иена'], CHF: ['🇨🇭', 'Швейцарский франк'], KRW: ['🇰🇷', 'Южнокорейская вона'],
    AUD: ['🇦🇺', 'Австралийский доллар'], AZN: ['🇦🇿', 'Азербайджанский манат'], AMD: ['🇦🇲', 'Армянский драм'], BYN: ['🇧🇾', 'Белорусский рубль'], BRL: ['🇧🇷', 'Бразильский реал'], HUF: ['🇭🇺', 'Венгерский форинт'], VND: ['🇻🇳', 'Вьетнамский донг'], HKD: ['🇭🇰', 'Гонконгский доллар'], GEL: ['🇬🇪', 'Грузинский лари'], DKK: ['🇩🇰', 'Датская крона'], EGP: ['🇪🇬', 'Египетский фунт'], ILS: ['🇮🇱', 'Израильский шекель'], INR: ['🇮🇳', 'Индийская рупия'], IDR: ['🇮🇩', 'Индонезийская рупия'], IRR: ['🇮🇷', 'Иранский риал'], CAD: ['🇨🇦', 'Канадский доллар'], QAR: ['🇶🇦', 'Катарский риал'], KWD: ['🇰🇼', 'Кувейтский динар'], MYR: ['🇲🇾', 'Малайзийский ринггит'], MXN: ['🇲🇽', 'Мексиканское песо'], MDL: ['🇲🇩', 'Молдавский лей'], MNT: ['🇲🇳', 'Монгольский тугрик'], NOK: ['🇳🇴', 'Норвежская крона'], OMR: ['🇴🇲', 'Оманский риал'], PKR: ['🇵🇰', 'Пакистанская рупия'], PLN: ['🇵🇱', 'Польский злотый'], SAR: ['🇸🇦', 'Саудовский риял'], RON: ['🇷🇴', 'Румынский лей'], XDR: ['🌐', 'СДР (МВФ)'], SGD: ['🇸🇬', 'Сингапурский доллар'], TJS: ['🇹🇯', 'Таджикский сомони'], THB: ['🇹🇭', 'Тайский бат'], UAH: ['🇺🇦', 'Украинская гривна'], CZK: ['🇨🇿', 'Чешская крона'], SEK: ['🇸🇪', 'Шведская крона'], ZAR: ['🇿🇦', 'Южноафриканский рэнд'], KZT: ['🇰🇿', 'Казахстанский тенге']
  };
  const TOP = ['USD', 'EUR', 'RUB', 'CNY', 'GBP', 'KGS', 'UZS', 'TRY', 'AED', 'JPY', 'CHF', 'KRW'];
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  const chg = (v, d = 2) => v == null || !isFinite(v) ? '<span style="color:var(--muted)">—</span>' : `<span class="${v > 0 ? 'tm-up' : v < 0 ? 'tm-down' : ''}">${v > 0 ? '▲ +' : v < 0 ? '▼ ' : ''}${num(v, d)}${typeof d === 'number' ? '' : ''}</span>`;

  let NBK = null, NBKp = null;
  const nbk = () => NBKp || (NBKp = (async () => {
    const d = await T.json('/api/data?s=nbk', 15000);
    if (d && d.rates) { NBK = d; d.map = {}; d.rates.forEach(r => (d.map[r.code] = r.rate / r.quant)); d.map.KZT = 1; return d; }
    // запасной источник (если Нацбанк недоступен)
    const f = await T.json('https://open.er-api.com/v6/latest/USD', 12000);
    if (!f || !f.rates) { NBKp = null; throw new Error('Курсы временно недоступны'); }
    const kzt = f.rates.KZT, map = { KZT: 1 };
    Object.keys(CUR).forEach(c => { if (f.rates[c]) map[c] = kzt / f.rates[c]; });
    NBK = { date: new Date().toLocaleDateString('ru-RU'), source: 'open.er-api.com (рыночный, Нацбанк недоступен)', map, rates: Object.keys(map).filter(c => c !== 'KZT').map(c => ({ code: c, rate: map[c], quant: 1, change: 0 })) };
    return NBK;
  })());
  T.nbkRates = nbk;
  let QT = {};
  const quotes = async list => { const d = await T.json('/api/data?s=quotes&list=' + encodeURIComponent(list), 20000); if (!d || !d.quotes) throw new Error('Котировки временно недоступны'); d.quotes.forEach(q => (QT[q.sym] = q)); return d; };

  const TOOL = {};
  TOOL.rates = pane => {
    const b = box(pane, 'Официальные курсы валют Нацбанка РК', 'Курс к тенге на сегодня. Курсы в обменниках и банках отличаются — ниже для сравнения биржевой курс KASE.',
      `<div class="tm-row"><div><label class="tm-f">Поиск валюты</label><input data-q placeholder="доллар, юань, AED…"></div></div><div data-kase></div><div data-out><div class="tm-spin"></div></div>`);
    let all = [];
    const draw = () => {
      const q = g(b, '[data-q]').value.trim().toLowerCase();
      const rows = all.filter(r => !q || r.code.toLowerCase().includes(q) || (CUR[r.code] || ['', ''])[1].toLowerCase().includes(q));
      g(b, '[data-out]').innerHTML = `<table class="tm-tbl"><tr><th>Валюта</th><th class="r">Курс, ₸</th><th class="r">Изм.</th></tr>${rows.map(r => `<tr><td>${(CUR[r.code] || ['💱'])[0]} <b>${r.code}</b> <span style="color:var(--muted)">${(CUR[r.code] || ['', r.code])[1]}${r.quant > 1 ? ` · за ${r.quant}` : ''}</span></td><td class="r"><b>${num(r.rate, 2)}</b></td><td class="r">${r.change ? chg(r.change) : '<span style="color:var(--muted)">—</span>'}</td></tr>`).join('')}</table><div class="tm-note">Источник: ${esc(NBK.source)}, курс на ${esc(NBK.date)}. Нацбанк устанавливает курс по итогам торгов на KASE предыдущего рабочего дня.</div>`;
    };
    nbk().then(d => {
      all = d.rates.slice().sort((a, b) => (TOP.indexOf(a.code) + 1 || 99) - (TOP.indexOf(b.code) + 1 || 99) || a.code.localeCompare(b.code));
      draw();
    }).catch(e => T.fail(g(b, '[data-out]'), e));
    g(b, '[data-q]').addEventListener('input', draw);
    T.json('/api/data?s=kase', 15000).then(k => {
      if (!k || k.error) return;
      g(b, '[data-kase]').innerHTML = `<div class="tm-kv">${[['usd', 'USD/KZT'], ['eur', 'EUR/KZT'], ['rub', 'RUB/KZT'], ['cny', 'CNY/KZT']].filter(([x]) => k[x]).map(([x, n]) => `<div><div class="k">${n} · биржа KASE</div><div class="v">${num(k[x].value, 2)}</div><div class="d">${chg(k[x].change)}% · ${esc(k[x].time)}</div></div>`).join('')}</div>`;
    });
  };

  TOOL.convert = pane => {
    const opts = sel => Object.keys(CUR).map(c => `<option value="${c}" ${c === sel ? 'selected' : ''}>${CUR[c][0]} ${c} — ${CUR[c][1]}</option>`).join('');
    const b = box(pane, 'Конвертер валют', 'По официальному курсу Нацбанка РК на сегодня.',
      `<div class="tm-row"><div><label class="tm-f">Сумма</label><input data-a value="100" inputmode="decimal"></div><div><label class="tm-f">Из</label><select data-f>${opts('USD')}</select></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn alt" data-sw style="width:100%">⇄</button></div><div><label class="tm-f">В</label><select data-t>${opts('KZT')}</select></div></div><div data-out><div class="tm-spin"></div></div>`);
    const run = async () => {
      try {
        const d = await nbk(), a = parseFloat(g(b, '[data-a]').value.replace(/\s/g, '').replace(',', '.')) || 0, f = g(b, '[data-f]').value, t = g(b, '[data-t]').value;
        if (!d.map[f] || !d.map[t]) throw new Error('Нет курса для выбранной валюты');
        const r = a * d.map[f] / d.map[t], one = d.map[f] / d.map[t];
        g(b, '[data-out]').innerHTML = `<div class="tm-msg"><div style="font-size:26px;font-weight:800;letter-spacing:-.5px">${num(r, r < 1 ? 6 : 2)} ${t}</div><div style="color:var(--muted)">${num(a, 2)} ${f} · 1 ${f} = ${num(one, one < 1 ? 6 : 4)} ${t} · 1 ${t} = ${num(1 / one, 1 / one < 1 ? 6 : 4)} ${f}</div></div><div class="tm-note">Курс Нацбанка на ${esc(d.date)}. В обменных пунктах будет спред (разница между покупкой и продажей).</div>`;
      } catch (e) { T.fail(g(b, '[data-out]'), e); }
    };
    b.addEventListener('input', run); b.addEventListener('change', run);
    g(b, '[data-sw]').onclick = () => { const f = g(b, '[data-f]'), t = g(b, '[data-t]'); [f.value, t.value] = [t.value, f.value]; run(); };
    run();
  };

  TOOL.metals = pane => {
    const b = box(pane, 'Драгоценные и цветные металлы', 'Мировые биржевые цены, пересчитанные в тенге по курсу Нацбанка. Это ориентир — цены скупки и продажи в банках отличаются.',
      `<div data-out><div class="tm-spin"></div></div><div class="tm-row" style="margin-top:14px"><div><label class="tm-f">Калькулятор: металл</label><select data-m><option value="GC=F">Золото 999,9</option><option value="GC=F|0.585">Золото 585</option><option value="GC=F|0.75">Золото 750</option><option value="SI=F">Серебро 999</option><option value="PL=F">Платина</option><option value="PA=F">Палладий</option></select></div><div><label class="tm-f">Вес, грамм</label><input data-w value="10" inputmode="decimal"></div></div><div data-calc></div>`);
    const OZ = 31.1034768;
    (async () => {
      try {
        const [d, q] = await Promise.all([nbk(), quotes('GC=F,SI=F,PL=F,PA=F,HG=F')]);
        const usd = d.map.USD;
        const rows = [['GC=F', 'Золото', '🥇'], ['SI=F', 'Серебро', '🥈'], ['PL=F', 'Платина', '⚪'], ['PA=F', 'Палладий', '⚫'], ['HG=F', 'Медь (за фунт)', '🟤']].filter(([s]) => QT[s]);
        g(b, '[data-out]').innerHTML = `<div class="tm-kv">${rows.slice(0, 4).map(([s, n, i]) => `<div><div class="k">${i} ${n} · 1 грамм</div><div class="v">${num(QT[s].price / OZ * usd, 0)} ₸</div><div class="d">$${num(QT[s].price, 2)} за унцию · ${chg(QT[s].change)}%</div></div>`).join('')}</div>
          <table class="tm-tbl"><tr><th>Металл</th><th class="r">$ / унция</th><th class="r">₸ / грамм</th><th class="r">₸ / кг</th></tr>${rows.map(([s, n]) => s === 'HG=F' ? `<tr><td>${n}</td><td class="r">$${num(QT[s].price, 3)} / фунт</td><td class="r">—</td><td class="r">${num(QT[s].price / 0.45359237 * usd, 0)}</td></tr>` : `<tr><td>${n}</td><td class="r">${num(QT[s].price, 2)}</td><td class="r"><b>${num(QT[s].price / OZ * usd, 0)}</b></td><td class="r">${num(QT[s].price / OZ * 1000 * usd, 0)}</td></tr>`).join('')}</table>
          <div class="tm-note">Фьючерсы COMEX/NYMEX (${esc(q.source)}). Курс USD Нацбанка: ${num(usd, 2)} ₸.</div>`;
        calc();
      } catch (e) { T.fail(g(b, '[data-out]'), e); }
    })();
    const calc = () => {
      const [s, k] = g(b, '[data-m]').value.split('|'), w = parseFloat(g(b, '[data-w]').value.replace(',', '.')) || 0;
      if (!QT[s] || !NBK) return;
      const v = QT[s].price / OZ * (k ? +k : 1) * w * NBK.map.USD;
      g(b, '[data-calc]').innerHTML = `<div class="tm-msg"><b style="font-size:20px">${num(v, 0)} ₸</b> — стоимость металла по бирже (без учёта работы ювелира и наценки)</div>`;
    };
    b.addEventListener('input', calc); b.addEventListener('change', calc);
  };

  // Средние цены по РК — Бюро национальной статистики (обновляйте раз в месяц)
  const FUEL = { date: 'ноябрь 2026', src: 'Бюро национальной статистики АСПиР РК', p: { 'АИ-92': 255, 'АИ-95': 316, 'АИ-98': 340, 'Дизельное (летнее)': 357 } };
  TOOL.fuel = pane => {
    const b = box(pane, 'Нефть и топливо', 'Мировые цены на нефть и газ, средние цены на бензин в Казахстане и калькулятор расходов на поездку.', `<div data-oil><div class="tm-spin"></div></div>`);
    (async () => {
      try {
        await quotes('BZ=F,CL=F,NG=F');
        const usd = (await nbk()).map.USD;
        g(b, '[data-oil]').innerHTML = `<div class="tm-kv">${[['BZ=F', 'Нефть Brent', 'баррель'], ['CL=F', 'Нефть WTI', 'баррель'], ['NG=F', 'Природный газ', 'MMBtu']].filter(([s]) => QT[s]).map(([s, n, u]) => `<div><div class="k">${n}</div><div class="v">$${num(QT[s].price, 2)}</div><div class="d">за ${u} · ${chg(QT[s].change)}% · ≈${num(QT[s].price * usd, 0)} ₸</div></div>`).join('')}</div><div class="tm-note">Казахстанская нефть CPC Blend и Kazakh Light торгуются со скидкой или надбавкой к Brent.</div>`;
      } catch (e) { T.fail(g(b, '[data-oil]'), e); }
    })();
    const fb = box(pane, 'Цены на бензин в Казахстане', `Средние розничные цены по стране за ${FUEL.date}.`,
      `<div class="tm-kv">${Object.entries(FUEL.p).map(([k, v]) => `<div><div class="k">${k}</div><div class="v">${v} ₸</div><div class="d">за литр</div></div>`).join('')}</div>
      <div class="tm-note">Источник: ${FUEL.src}. На конкретных АЗС цены отличаются в пределах ±5–15 ₸, а дизель зимой дороже.</div>
      <h3 style="margin-top:18px">Расход топлива на поездку</h3>
      <div class="tm-row"><div><label class="tm-f">Расстояние, км</label><input data-km value="500" inputmode="decimal"></div><div><label class="tm-f">Расход, л/100 км</label><input data-c value="8" inputmode="decimal"></div><div><label class="tm-f">Топливо</label><select data-f>${Object.entries(FUEL.p).map(([k, v]) => `<option value="${v}">${k} — ${v} ₸</option>`).join('')}<option value="custom">Своя цена…</option></select></div><div data-cp style="display:none"><label class="tm-f">Цена за литр, ₸</label><input data-p value="255" inputmode="decimal"></div><div><label class="tm-f">Пассажиров (делим)</label><input data-n value="1" type="number" min="1"></div></div>
      <label class="tm-chk"><input type="checkbox" data-rt> Туда и обратно</label><div data-out></div>`);
    const calc = () => {
      const f = g(fb, '[data-f]').value; g(fb, '[data-cp]').style.display = f === 'custom' ? '' : 'none';
      const km = (parseFloat(g(fb, '[data-km]').value.replace(',', '.')) || 0) * (g(fb, '[data-rt]').checked ? 2 : 1);
      const c = parseFloat(g(fb, '[data-c]').value.replace(',', '.')) || 0, p = f === 'custom' ? parseFloat(g(fb, '[data-p]').value.replace(',', '.')) || 0 : +f, n = Math.max(1, +g(fb, '[data-n]').value || 1);
      const l = km * c / 100, cost = l * p;
      g(fb, '[data-out]').innerHTML = `<div class="tm-kv"><div><div class="k">Стоимость поездки</div><div class="v">${num(cost, 0)} ₸</div></div><div><div class="k">Топлива нужно</div><div class="v">${num(l, 1)} л</div></div>${n > 1 ? `<div><div class="k">С каждого из ${n}</div><div class="v">${num(cost / n, 0)} ₸</div></div>` : ''}<div><div class="k">Цена 1 км</div><div class="v">${num(c * p / 100, 1)} ₸</div></div></div>`;
    };
    fb.addEventListener('input', calc); fb.addEventListener('change', calc); calc();
  };

  TOOL.crypto = pane => {
    const b = box(pane, 'Топ-30 криптовалют', 'Цены в долларах и тенге, изменение за сутки и рыночная капитализация.', `<div data-out><div class="tm-spin"></div></div>`);
    (async () => {
      try {
        const usd = (await nbk().catch(() => ({ map: { USD: 0 } }))).map.USD;
        let rows = null, src = 'CoinGecko';
        const cg = await T.json('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=30&page=1&price_change_percentage=24h', 15000);
        if (Array.isArray(cg) && cg.length) rows = cg.map(c => ({ n: c.name, s: c.symbol.toUpperCase(), img: c.image, p: c.current_price, ch: c.price_change_percentage_24h, cap: c.market_cap }));
        else {
          const cp = await T.json('https://api.coinpaprika.com/v1/tickers?limit=30', 15000); src = 'CoinPaprika';
          if (Array.isArray(cp)) rows = cp.slice(0, 30).map(c => ({ n: c.name, s: c.symbol, p: c.quotes.USD.price, ch: c.quotes.USD.percent_change_24h, cap: c.quotes.USD.market_cap }));
        }
        if (!rows) throw new Error('Данные криптобирж временно недоступны, попробуйте через минуту.');
        const cap = v => v >= 1e12 ? num(v / 1e12, 2) + ' трлн' : v >= 1e9 ? num(v / 1e9, 1) + ' млрд' : num(v / 1e6, 0) + ' млн';
        g(b, '[data-out]').innerHTML = `<div style="overflow-x:auto"><table class="tm-tbl"><tr><th>#</th><th>Монета</th><th class="r">Цена, $</th>${usd ? '<th class="r">Цена, ₸</th>' : ''}<th class="r">24 ч</th><th class="r">Капитализация, $</th></tr>${rows.map((c, i) => `<tr><td>${i + 1}</td><td>${c.img ? `<img src="${esc(c.img)}" alt="" width="18" height="18" style="vertical-align:-4px;border-radius:50%"> ` : ''}<b>${esc(c.s)}</b> <span style="color:var(--muted)">${esc(c.n)}</span></td><td class="r">${num(c.p, c.p < 1 ? 6 : 2)}</td>${usd ? `<td class="r">${num(c.p * usd, c.p * usd < 10 ? 4 : 0)}</td>` : ''}<td class="r">${chg(c.ch)}%</td><td class="r">${cap(c.cap)}</td></tr>`).join('')}</table></div><div class="tm-note">Источник: ${src}. Криптовалюты не являются законным средством платежа в РК; с 1 мая 2026 г. операции с ними разрешены только через биржи и обменники с лицензией Нацбанка РК или МФЦА.</div>`;
      } catch (e) { T.fail(g(b, '[data-out]'), e); }
    })();
  };

  TOOL.markets = pane => {
    const b = box(pane, 'KASE и мировые рынки', 'Индекс Казахстанской фондовой биржи и главные мировые индексы.', `<div data-k><div class="tm-spin"></div></div><div data-w><div class="tm-spin"></div></div>`);
    T.json('/api/data?s=kase', 15000).then(k => {
      g(b, '[data-k]').innerHTML = k && k.index ? `<div class="tm-kv"><div><div class="k">🇰🇿 Индекс KASE</div><div class="v">${num(k.index.value, 2)}</div><div class="d">${chg(k.index.change)}% · ${esc(k.index.time)}</div></div>${k.usd ? `<div><div class="k">USD/KZT на бирже</div><div class="v">${num(k.usd.value, 2)}</div><div class="d">${chg(k.usd.change)}% · ${esc(k.usd.time)}</div></div>` : ''}</div><div class="tm-btns"><a class="tm-btn alt sm" target="_blank" rel="noopener" href="https://kase.kz/ru/">Все котировки на kase.kz ↗</a></div>` : '<div class="tm-msg warn">KASE сейчас не ответила.</div>';
    });
    quotes('^GSPC,^IXIC,^DJI,^GDAXI,^FTSE,^N225,000001.SS,^HSI,DX-Y.NYB,BZ=F,GC=F,BTC-USD').then(d => {
      g(b, '[data-w]').innerHTML = `<table class="tm-tbl"><tr><th>Индекс / актив</th><th class="r">Значение</th><th class="r">Изм.</th></tr>${d.quotes.map(q => `<tr><td><b>${esc(q.name)}</b></td><td class="r">${num(q.price, 2)}${q.cur && q.cur !== 'USD' && !/^\^|\.SS|DX-Y/.test(q.sym) ? ' ' + q.cur : ''}</td><td class="r">${chg(q.change)}%</td></tr>`).join('')}</table><div class="tm-note">${esc(d.source)}. Изменение — к закрытию предыдущей сессии.</div>`;
    }).catch(e => T.fail(g(b, '[data-w]'), e));
  };

  T.finance = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Финансы и рынки</h1><p class="sub">Официальные курсы Нацбанка, KASE, металлы, нефть, топливо и криптовалюты</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'finance');
  };
})(window.TM);
