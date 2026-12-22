/* toolo — расчёты для Казахстана: МРП и МЗП, пошлина на посылки, счёт на оплату и акт выполненных работ. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const LG = () => window.TOOLO_LANG || 'ru';
  const LOC = () => ({ en: 'en-GB', kk: 'kk-KZ' })[LG()] || 'ru-RU';
  const pick = o => o[LG()] || o.ru;
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  const n0 = (v, d = 0) => Number(v).toLocaleString(LOC(), { minimumFractionDigits: d, maximumFractionDigits: d });
  const val = el => parseFloat(String(el.value).replace(/\s/g, '').replace(',', '.'));
  const TOOL = {};

  /* ---------- МРП, МЗП и показатели ---------- */
  const Y = {
    2027: { mrp: 4693, mzp: 110000, pm: 55173, minpen: 74919, minbase: 38622, soc: 4325 },
    2026: { mrp: 4325, mzp: 85000, pm: 50851, minpen: 69049, minbase: 35596, soc: 4325 }
  };
  TOOL.mrp = pane => {
    const S = pick({
      ru: { t: 'МРП, МЗП и другие показатели', l: 'Официальные значения по закону о республиканском бюджете. Новые действуют с 1 января 2027 года.', ind: 'Показатель', mrp: 'МРП — месячный расчётный показатель', soc: 'Расчётный показатель для отдельных пособий', mzp: 'МЗП — минимальная зарплата', pm: 'Прожиточный минимум', minpen: 'Минимальная пенсия', minbase: 'Минимальная базовая пенсия', c: 'Пересчитать МРП в тенге', y: 'Год', n: 'Количество МРП', k: 'Или сумма в тенге', r1: '{n} МРП в {y} году = <b>{s} ₸</b>', r2: '{s} ₸ = <b>{n} МРП</b> в {y} году', pre: 'Частые суммы:', p30: 'вычет ИПН', fine: 'штраф' },
      kk: { t: 'АЕК, ЕТЖ және басқа көрсеткіштер', l: 'Республикалық бюджет туралы заң бойынша ресми мәндер. Жаңалары 2027 жылғы 1 қаңтардан қолданылады.', ind: 'Көрсеткіш', mrp: 'АЕК — айлық есептік көрсеткіш', soc: 'Жекелеген жәрдемақыларға арналған есептік көрсеткіш', mzp: 'ЕТЖ — ең төмен жалақы', pm: 'Ең төмен күнкөріс деңгейі', minpen: 'Ең төмен зейнетақы', minbase: 'Ең төмен базалық зейнетақы', c: 'АЕК-ті теңгеге аудару', y: 'Жыл', n: 'АЕК саны', k: 'Немесе теңгедегі сома', r1: '{y} жылы {n} АЕК = <b>{s} ₸</b>', r2: '{s} ₸ = {y} жылы <b>{n} АЕК</b>', pre: 'Жиі сомалар:', p30: 'ЖТС шегерімі', fine: 'айыппұл' },
      en: { t: 'MCI, minimum wage and other indicators', l: 'Official values under the national budget law. The new ones apply from 1 January 2027.', ind: 'Indicator', mrp: 'MCI (MRP) — monthly calculation index', soc: 'Calculation index for certain benefits', mzp: 'Minimum wage (MZP)', pm: 'Subsistence minimum', minpen: 'Minimum pension', minbase: 'Minimum basic pension', c: 'Convert MCI to tenge', y: 'Year', n: 'Number of MCI', k: 'Or an amount in tenge', r1: '{n} MCI in {y} = <b>{s} ₸</b>', r2: '{s} ₸ = <b>{n} MCI</b> in {y}', pre: 'Common amounts:', p30: 'income tax deduction', fine: 'fine' }
    });
    const rows = ['mrp', 'soc', 'mzp', 'pm', 'minpen', 'minbase'];
    box(pane, S.t, S.l, `<table class="tm-tbl"><tr><th>${S.ind}</th><th class="r">2027</th><th class="r">2026</th></tr>${rows.map(k => `<tr><td>${S[k]}</td><td class="r"><b>${n0(Y[2027][k])} ₸</b></td><td class="r" style="color:var(--muted)">${n0(Y[2026][k])} ₸</td></tr>`).join('')}</table>`);
    const b = box(pane, S.c, '', `<div class="tm-row"><div><label class="tm-f">${S.y}</label><select data-y><option>2027</option><option>2026</option></select></div><div><label class="tm-f">${S.n}</label><input data-n inputmode="decimal" value="10"></div><div><label class="tm-f">${S.k}</label><input data-k inputmode="decimal" placeholder="50 000"></div></div>
      <div class="tm-btns" style="margin-top:8px"><span style="color:var(--muted);font-size:14px;align-self:center">${S.pre}</span>${[[1, ''], [5, S.fine], [10, S.fine], [30, S.p30], [100, '']].map(([n, t]) => `<button type="button" class="tm-btn alt sm" data-p="${n}">${n} ${t}</button>`).join('')}</div><div data-r></div>`);
    b.style.marginTop = '18px';
    const run = from => {
      const y = g(b, '[data-y]').value, m = Y[y].mrp, r = g(b, '[data-r]');
      if (from === 'k') {
        const k = val(g(b, '[data-k]'));
        if (!(k > 0)) { r.innerHTML = ''; return; }
        g(b, '[data-n]').value = '';
        r.innerHTML = `<div class="tm-msg ok">${S.r2.replace('{s}', n0(k)).replace('{n}', n0(k / m, 2)).replace('{y}', y)}</div>`;
      } else {
        const n = val(g(b, '[data-n]'));
        if (!(n > 0)) { r.innerHTML = ''; return; }
        g(b, '[data-k]').value = '';
        r.innerHTML = `<div class="tm-msg ok">${S.r1.replace('{n}', n0(n, n % 1 ? 2 : 0)).replace('{s}', n0(n * m, n * m % 1 ? 2 : 0)).replace('{y}', y)}</div>`;
      }
    };
    let last = 'n';
    g(b, '[data-n]').oninput = () => run(last = 'n');
    g(b, '[data-k]').oninput = () => run(last = 'k');
    g(b, '[data-y]').onchange = () => run(last);
    b.querySelectorAll('[data-p]').forEach(x => (x.onclick = () => { g(b, '[data-n]').value = x.dataset.p; run(last = 'n'); }));
    run('n');
  };

  /* ---------- Пошлина и НДС на посылки ---------- */
  TOOL.parcel = pane => {
    const S = pick({
      ru: { t: 'Калькулятор пошлины и НДС на посылку', l: 'Для заказов из-за пределов ЕАЭС: Pinduoduo, Temu, AliExpress, Taobao и других. Курс — официальный, Нацбанка РК.', v: 'Стоимость заказа', cur: 'Валюта', w: 'Вес, кг', r: 'Правила', r27: 'С 1 января 2027', r26: 'До 31 декабря 2026', calc: 'Посчитать', rate: 'Курс евро, ₸', free: 'Платить не нужно: заказ {e} € — не больше 200 €{k}.', freek: ' и не тяжелее 31 кг', duty: 'Пошлина', vat: 'НДС 16%', one: 'Единый платёж 15%', tot: 'Итого к оплате', eur: 'Стоимость в евро', why27: 'Пошлина — 5% от всей стоимости, но не меньше 1 € за кг; НДС — 16% от стоимости вместе с пошлиной.', why26: '15% от превышения 200 €, но не меньше 2 € за каждый кг сверх 31 кг.', nb: 'Расчёт ориентировочный. Точную сумму покажет магазин или служба доставки при оформлении.', bad: 'Введите стоимость больше нуля.', nr: 'Курс Нацбанка не загрузился — введите курс евро вручную.' },
      kk: { t: 'Сәлемдемеге баж және ҚҚС калькуляторы', l: 'ЕАЭО-дан тыс тапсырыстар үшін: Pinduoduo, Temu, AliExpress, Taobao және басқалар. Бағам — ҚР Ұлттық Банкінің ресми бағамы.', v: 'Тапсырыс құны', cur: 'Валюта', w: 'Салмағы, кг', r: 'Ережелер', r27: '2027 жылғы 1 қаңтардан', r26: '2026 жылғы 31 желтоқсанға дейін', calc: 'Есептеу', rate: 'Еуро бағамы, ₸', free: 'Төлеудің қажеті жоқ: тапсырыс {e} € — 200 €-дан аспайды{k}.', freek: ' және 31 кг-нан ауыр емес', duty: 'Баж', vat: 'ҚҚС 16%', one: '15% бірыңғай төлем', tot: 'Барлығы төлеуге', eur: 'Еуромен құны', why27: 'Баж — бүкіл құнның 5%-ы, бірақ әр кг үшін 1 €-дан кем емес; ҚҚС — баж қосылған құнның 16%-ы.', why26: '200 €-дан асқан бөліктің 15%-ы, бірақ 31 кг-нан асқан әр кг үшін 2 €-дан кем емес.', nb: 'Есеп шамамен алынған. Нақты соманы дүкен немесе жеткізу қызметі рәсімдеу кезінде көрсетеді.', bad: 'Нөлден үлкен құн енгізіңіз.', nr: 'Ұлттық Банк бағамы жүктелмеді — еуро бағамын қолмен енгізіңіз.' },
      en: { t: 'Customs duty and VAT calculator for parcels', l: 'For orders from outside the EAEU: Pinduoduo, Temu, AliExpress, Taobao and others. The rate is the official National Bank of Kazakhstan rate.', v: 'Order value', cur: 'Currency', w: 'Weight, kg', r: 'Rules', r27: 'From 1 January 2027', r26: 'Until 31 December 2026', calc: 'Calculate', rate: 'Euro rate, ₸', free: 'Nothing to pay: the order is {e} €, not over 200 €{k}.', freek: ' and not over 31 kg', duty: 'Duty', vat: 'VAT 16%', one: 'Single 15% payment', tot: 'Total to pay', eur: 'Value in euro', why27: 'Duty is 5% of the full value, but at least 1 € per kg; VAT is 16% of the value plus duty.', why26: '15% of the amount above 200 €, but at least 2 € for each kg above 31 kg.', nb: 'The result is approximate. The shop or delivery service shows the exact amount at checkout.', bad: 'Enter a value above zero.', nr: 'The National Bank rate did not load — enter the euro rate by hand.' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.v}</label><input data-v inputmode="decimal" value="250"></div><div><label class="tm-f">${S.cur}</label><select data-c><option>EUR</option><option>USD</option><option>CNY</option><option>KZT</option></select></div><div><label class="tm-f">${S.w}</label><input data-w inputmode="decimal" value="2"></div></div>
      <div class="tm-row"><div><label class="tm-f">${S.r}</label><select data-r><option value="27">${S.r27}</option><option value="26">${S.r26}</option></select></div><div><label class="tm-f">${S.rate}</label><input data-e inputmode="decimal" placeholder="…"></div></div>
      <button type="button" class="tm-btn" data-go>${S.calc}</button><div data-o></div><p class="tm-lead" style="margin-top:10px">${S.nb}</p>`);
    let rates = null;
    if (new Date() < new Date('2027-01-01T00:00:00+05:00')) g(b, '[data-r]').value = '26';
    const calc = () => {
      const o = g(b, '[data-o]'), v = val(g(b, '[data-v]')), kg = Math.max(0, val(g(b, '[data-w]')) || 0), cur = g(b, '[data-c]').value;
      const eurK = val(g(b, '[data-e]'));
      if (!(v > 0)) { T.msg(o, S.bad, 'bad'); return; }
      if (!(eurK > 0)) { T.msg(o, S.nr, 'warn'); return; }
      const toK = cur === 'KZT' ? 1 : cur === 'EUR' ? eurK : rates && rates[cur];
      if (!toK) { T.msg(o, S.nr, 'warn'); return; }
      const eur = v * toK / eurK, k = x => x * eurK;
      const line = (a, bb, strong) => `<tr><td>${a}</td><td class="r">${strong ? '<b>' : ''}${n0(bb, 2)} € · ${n0(k(bb))} ₸${strong ? '</b>' : ''}</td></tr>`;
      let html;
      if (g(b, '[data-r]').value === '27') {
        if (eur <= 200) html = `<div class="tm-msg ok">${S.free.replace('{e}', n0(eur, 2)).replace('{k}', '')}</div>`;
        else {
          const duty = Math.max(eur * 0.05, kg * 1), vat = (eur + duty) * 0.16;
          html = `<table class="tm-tbl">${line(S.eur, eur)}${line(S.duty, duty)}${line(S.vat, vat)}${line(S.tot, duty + vat, true)}</table><p class="tm-lead">${S.why27}</p>`;
        }
      } else {
        const ex = Math.max(0, eur - 200), exk = Math.max(0, kg - 31);
        if (!ex && !exk) html = `<div class="tm-msg ok">${S.free.replace('{e}', n0(eur, 2)).replace('{k}', S.freek)}</div>`;
        else { const p = Math.max(ex * 0.15, exk * 2); html = `<table class="tm-tbl">${line(S.eur, eur)}${line(S.one, p, true)}</table><p class="tm-lead">${S.why26}</p>`; }
      }
      o.innerHTML = html;
    };
    g(b, '[data-go]').onclick = calc;
    ['[data-v]', '[data-w]', '[data-e]'].forEach(s => g(b, s).addEventListener('keydown', e => e.key === 'Enter' && calc()));
    ['[data-c]', '[data-r]'].forEach(s => (g(b, s).onchange = calc));
    T.json('/api/data?s=nbk', 15000).then(d => {
      if (d && d.rates) { rates = {}; d.rates.forEach(r => (rates[r.code] = r.rate / r.quant)); if (rates.EUR && !g(b, '[data-e]').value) g(b, '[data-e]').value = String(Math.round(rates.EUR * 100) / 100); }
      calc();
    }).catch(() => calc());
  };

  /* ---------- Счёт на оплату и акт ---------- */
  const W1 = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const W10 = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  const W100 = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
  const plural = (n, f) => { n = Math.abs(n) % 100; const d = n % 10; return n > 10 && n < 20 ? f[2] : d === 1 ? f[0] : d > 1 && d < 5 ? f[1] : f[2]; };
  const tri = (n, fem) => { const w = [W100[Math.floor(n / 100)]], r = n % 100; if (r < 20) w.push(fem && r === 1 ? 'одна' : fem && r === 2 ? 'две' : W1[r]); else { w.push(W10[Math.floor(r / 10)]); const d = r % 10; w.push(fem && d === 1 ? 'одна' : fem && d === 2 ? 'две' : W1[d]); } return w.filter(Boolean).join(' '); };
  const words = x => {
    const c = Math.round(x * 100), n = Math.floor(c / 100), t = c % 100;
    if (!n) return 'ноль тенге ' + String(t).padStart(2, '0') + ' тиын';
    const G = [[1e9, ['миллиард', 'миллиарда', 'миллиардов'], 0], [1e6, ['миллион', 'миллиона', 'миллионов'], 0], [1e3, ['тысяча', 'тысячи', 'тысяч'], 1]];
    let r = n; const out = [];
    G.forEach(([d, f, fem]) => { const q = Math.floor(r / d); if (q) { out.push(tri(q, fem), plural(q, f)); r %= d; } });
    if (r) out.push(tri(r, 0));
    const s = out.join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1) + ' тенге ' + String(t).padStart(2, '0') + ' тиын';
  };
  const KEY = 'toolo_invoice_v1';
  TOOL.invoice = pane => {
    const S = pick({
      ru: { t: 'Счёт на оплату и акт выполненных работ', l: 'Заполните данные — получите документы, готовые к печати и сохранению в PDF. Данные остаются только в вашем браузере.', sup: 'Исполнитель (поставщик)', cli: 'Заказчик (покупатель)', nm: 'Наименование (ИП или ТОО)', bin: 'ИИН/БИН', adr: 'Адрес', bank: 'Банк', iik: 'ИИК (IBAN)', bik: 'БИК', kbe: 'Кбе', knp: 'КНП', dog: 'Договор (номер и дата)', num: 'Номер документа', dt: 'Дата', it: 'Работы, услуги или товары', nm2: 'Наименование', q: 'Кол-во', u: 'Ед.', p: 'Цена, ₸', add: '+ Строка', vat: 'НДС', v0: 'Без НДС', v16: 'В том числе НДС 16%', boss: 'Руководитель (ФИО)', inv: 'Счёт на оплату (PDF)', act: 'Акт выполненных работ (PDF)', tot: 'Итого', tip: 'Откроется окно печати: выберите «Сохранить как PDF».', pop: 'Браузер заблокировал окно. Разрешите всплывающие окна для toolo.', doc: 'Документы составляются на русском языке.' },
      kk: { t: 'Төлем шоты және орындалған жұмыстар актісі', l: 'Деректерді толтырыңыз — басып шығаруға және PDF-ке сақтауға дайын құжаттар аласыз. Деректер тек браузеріңізде қалады.', sup: 'Орындаушы (жеткізуші)', cli: 'Тапсырыс беруші (сатып алушы)', nm: 'Атауы (ЖК немесе ЖШС)', bin: 'ЖСН/БСН', adr: 'Мекенжайы', bank: 'Банк', iik: 'ЖСК (IBAN)', bik: 'БСК', kbe: 'Кбе', knp: 'ТМК', dog: 'Шарт (нөмірі мен күні)', num: 'Құжат нөмірі', dt: 'Күні', it: 'Жұмыстар, қызметтер немесе тауарлар', nm2: 'Атауы', q: 'Саны', u: 'Өлш.', p: 'Бағасы, ₸', add: '+ Жол', vat: 'ҚҚС', v0: 'ҚҚС-сыз', v16: 'Оның ішінде ҚҚС 16%', boss: 'Басшы (аты-жөні)', inv: 'Төлем шоты (PDF)', act: 'Орындалған жұмыстар актісі (PDF)', tot: 'Барлығы', tip: 'Басып шығару терезесі ашылады: «PDF ретінде сақтау» таңдаңыз.', pop: 'Браузер терезені бұғаттады. toolo үшін қалқымалы терезелерге рұқсат беріңіз.', doc: 'Құжаттар орыс тілінде жасалады.' },
      en: { t: 'Invoice and certificate of completed work', l: 'Fill in the details to get documents ready to print and save as PDF. The data stays only in your browser.', sup: 'Contractor (supplier)', cli: 'Customer (buyer)', nm: 'Name (sole trader or LLP)', bin: 'IIN/BIN', adr: 'Address', bank: 'Bank', iik: 'IIK (IBAN)', bik: 'BIC', kbe: 'Kbe', knp: 'KNP', dog: 'Contract (number and date)', num: 'Document number', dt: 'Date', it: 'Work, services or goods', nm2: 'Description', q: 'Qty', u: 'Unit', p: 'Price, ₸', add: '+ Row', vat: 'VAT', v0: 'No VAT', v16: 'Including VAT 16%', boss: 'Director (full name)', inv: 'Invoice (PDF)', act: 'Certificate of completed work (PDF)', tot: 'Total', tip: 'A print window opens: choose “Save as PDF”.', pop: 'The browser blocked the window. Allow pop-ups for toolo.', doc: 'The documents are produced in Russian, as used in Kazakhstan paperwork.' }
    });
    const F = (k, lab, ph = '') => `<div><label class="tm-f">${lab}</label><input data-f="${k}" placeholder="${ph}"></div>`;
    const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
    const b = box(pane, S.t, S.l + (LG() !== 'ru' ? ' ' + S.doc : ''), `
      <h4 style="margin:14px 0 6px">${S.sup}</h4>
      <div class="tm-row">${F('sn', S.nm, 'ИП Иванов И.И.')}${F('sb', S.bin, '123456789012')}</div>
      <div class="tm-row">${F('sa', S.adr)}${F('sh', S.boss)}</div>
      <div class="tm-row">${F('bank', S.bank, 'АО «…»')}${F('iik', S.iik, 'KZ…')}</div>
      <div class="tm-row">${F('bik', S.bik)}${F('kbe', S.kbe, '19')}${F('knp', S.knp, '859')}</div>
      <h4 style="margin:14px 0 6px">${S.cli}</h4>
      <div class="tm-row">${F('cn', S.nm, 'ТОО «…»')}${F('cb', S.bin)}</div>
      <div class="tm-row">${F('ca', S.adr)}${F('dog', S.dog)}</div>
      <div class="tm-row"><div><label class="tm-f">${S.num}</label><input data-f="no" value="1"></div><div><label class="tm-f">${S.dt}</label><input type="date" data-f="dt" value="${today}"></div><div><label class="tm-f">${S.vat}</label><select data-f="vat"><option value="0">${S.v0}</option><option value="16">${S.v16}</option></select></div></div>
      <h4 style="margin:14px 0 6px">${S.it}</h4>
      <div data-items></div><button type="button" class="tm-btn alt sm" data-add>${S.add}</button>
      <div data-sum style="margin:10px 0;font-weight:700"></div>
      <div class="tm-btns"><button type="button" class="tm-btn" data-doc="inv">${S.inv}</button><button type="button" class="tm-btn alt" data-doc="act">${S.act}</button></div>
      <div data-o></div><p class="tm-lead" style="margin-top:8px">${S.tip}</p>`);
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
    b.querySelectorAll('[data-f]').forEach(el => { const k = el.dataset.f; if (saved[k] != null && k !== 'dt' && k !== 'no') el.value = saved[k]; });
    const items = g(b, '[data-items]');
    const row = (it = {}) => {
      const d = document.createElement('div'); d.className = 'tm-row'; d.dataset.it = '1';
      d.innerHTML = `<div style="flex:3"><input data-n placeholder="${S.nm2}" value="${esc(it.n || '')}"></div><div><input data-q inputmode="decimal" placeholder="${S.q}" value="${esc(it.q || '1')}"></div><div><input data-u placeholder="${S.u}" value="${esc(it.u || 'услуга')}"></div><div><input data-p inputmode="decimal" placeholder="${S.p}" value="${esc(it.p || '')}"></div>`;
      items.appendChild(d); d.querySelectorAll('input').forEach(i => (i.oninput = sum));
    };
    const list = () => [...items.querySelectorAll('[data-it]')].map(d => ({ n: g(d, '[data-n]').value.trim(), q: val(g(d, '[data-q]')) || 0, u: g(d, '[data-u]').value.trim(), p: val(g(d, '[data-p]')) || 0 })).filter(x => x.n && x.q > 0);
    const sum = () => { const t = list().reduce((a, x) => a + x.q * x.p, 0); g(b, '[data-sum]').textContent = `${S.tot}: ${n0(t, 2)} ₸`; return t; };
    (saved.items && saved.items.length ? saved.items : [{}]).forEach(row);
    g(b, '[data-add]').onclick = () => row();
    sum();
    const data = () => { const o = {}; b.querySelectorAll('[data-f]').forEach(el => (o[el.dataset.f] = el.value.trim())); o.items = list(); return o; };
    const dru = s => { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
    const E = s => esc(s || '');
    const page = (title, body) => `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>${E(title)}</title><style>
      @page{size:A4;margin:14mm}body{font:12px/1.4 Arial,sans-serif;color:#000;margin:0}h1{font-size:16px;margin:14px 0 10px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:4px 6px;vertical-align:top}th{background:#f2f2f2}.n{text-align:right;white-space:nowrap}.no td{border:0;padding:2px 0}.warn{border:1px solid #000;padding:6px;font-size:11px;margin-bottom:10px}.sig{margin-top:28px;display:flex;gap:40px}.sig div{flex:1}.line{border-bottom:1px solid #000;height:22px;margin:4px 0}.small{font-size:10px;color:#333}@media print{.bar{display:none}}.bar{padding:10px;background:#eef;margin-bottom:10px;font-family:sans-serif}
      </style></head><body><div class="bar">Нажмите Ctrl+P (или «Поделиться → Печать» на телефоне) и выберите «Сохранить как PDF».</div>${body}<script>setTimeout(function(){print()},400)<\/script></body></html>`;
    const itemsTable = (o, act) => {
      const t = o.items.reduce((a, x) => a + x.q * x.p, 0);
      const vat = o.vat === '16' ? t * 16 / 116 : 0;
      const head = act ? '<tr><th>№</th><th>Наименование работ (услуг)</th><th>Дата выполнения</th><th>Ед. изм.</th><th>Кол-во</th><th>Цена за ед., ₸</th><th>Стоимость, ₸</th></tr>' : '<tr><th>№</th><th>Наименование</th><th>Кол-во</th><th>Ед.</th><th>Цена, ₸</th><th>Сумма, ₸</th></tr>';
      const rows = o.items.map((x, i) => act ? `<tr><td>${i + 1}</td><td>${E(x.n)}</td><td>${dru(o.dt)}</td><td>${E(x.u)}</td><td class="n">${n0(x.q, x.q % 1 ? 2 : 0)}</td><td class="n">${n0(x.p, 2)}</td><td class="n">${n0(x.q * x.p, 2)}</td></tr>` : `<tr><td>${i + 1}</td><td>${E(x.n)}</td><td class="n">${n0(x.q, x.q % 1 ? 2 : 0)}</td><td>${E(x.u)}</td><td class="n">${n0(x.p, 2)}</td><td class="n">${n0(x.q * x.p, 2)}</td></tr>`).join('');
      const span = act ? 6 : 5;
      return { t, html: `<table>${head}${rows}<tr><td colspan="${span}" class="n"><b>Итого:</b></td><td class="n"><b>${n0(t, 2)}</b></td></tr><tr><td colspan="${span}" class="n">${vat ? 'В том числе НДС 16%:' : 'Без НДС'}</td><td class="n">${vat ? n0(vat, 2) : '—'}</td></tr></table>
        <p>Всего наименований ${o.items.length}, на сумму ${n0(t, 2)} ₸.<br><b>${act ? 'Сумма прописью' : 'Всего к оплате'}: ${words(t)}</b></p>` };
    };
    const open = kind => {
      const o = data(), out = g(b, '[data-o]');
      try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, o, { no: '', dt: '' }))); } catch (e) {}
      if (!o.items.length || !o.sn) { T.msg(out, LG() === 'en' ? 'Fill in the contractor name and at least one row.' : LG() === 'kk' ? 'Орындаушы атауын және кемінде бір жолды толтырыңыз.' : 'Заполните наименование исполнителя и хотя бы одну строку.', 'bad'); return; }
      const w = window.open('', '_blank');
      if (!w) { T.msg(out, S.pop, 'warn'); return; }
      out.innerHTML = '';
      const tb = itemsTable(o, kind === 'act');
      let html;
      if (kind === 'inv') {
        html = page(`Счет на оплату № ${o.no || ''}`, `<div class="warn">Внимание! Оплата данного счета означает согласие с условиями поставки товара (оказания услуг). Обязательно указывайте номер счета в назначении платежа.</div>
          <table><tr><td style="width:55%"><b>Бенефициар:</b><br>${E(o.sn)}<br>ИИН/БИН: ${E(o.sb)}</td><td><b>ИИК</b><br>${E(o.iik)}</td><td><b>Кбе</b><br>${E(o.kbe)}</td></tr>
          <tr><td><b>Банк бенефициара:</b><br>${E(o.bank)}</td><td><b>БИК</b><br>${E(o.bik)}</td><td><b>Код назначения платежа</b><br>${E(o.knp)}</td></tr></table>
          <h1>Счет на оплату № ${E(o.no)} от ${dru(o.dt)}</h1>
          <table class="no"><tr><td style="width:120px">Поставщик:</td><td><b>${E(o.sn)}</b>, ИИН/БИН ${E(o.sb)}${o.sa ? ', ' + E(o.sa) : ''}</td></tr>
          <tr><td>Покупатель:</td><td><b>${E(o.cn)}</b>${o.cb ? ', ИИН/БИН ' + E(o.cb) : ''}${o.ca ? ', ' + E(o.ca) : ''}</td></tr>${o.dog ? `<tr><td>Договор:</td><td>${E(o.dog)}</td></tr>` : ''}</table><br>
          ${tb.html}<div class="sig"><div>Исполнитель<div class="line"></div><span class="small">${o.sh ? E(o.sh) + ' · ' : ''}подпись · М.П. (при наличии)</span></div></div>`);
      } else {
        html = page(`Акт выполненных работ № ${o.no || ''}`, `<p class="small" style="text-align:right">По образцу формы Р-1</p>
          <table class="no"><tr><td style="width:150px">Заказчик:</td><td><b>${E(o.cn)}</b>${o.cb ? ', ИИН/БИН ' + E(o.cb) : ''}${o.ca ? ', ' + E(o.ca) : ''}</td></tr>
          <tr><td>Исполнитель:</td><td><b>${E(o.sn)}</b>, ИИН/БИН ${E(o.sb)}${o.sa ? ', ' + E(o.sa) : ''}</td></tr>
          <tr><td>Договор:</td><td>${E(o.dog) || '—'}</td></tr></table>
          <h1 style="text-align:center">АКТ ВЫПОЛНЕННЫХ РАБОТ (ОКАЗАННЫХ УСЛУГ)<br>№ ${E(o.no)} от ${dru(o.dt)}</h1>
          ${tb.html}<p>Работы (услуги) выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам не имеет.</p>
          <div class="sig"><div><b>Сдал (Исполнитель)</b><div class="line"></div><span class="small">${o.sh ? E(o.sh) + ' · ' : ''}подпись · М.П. (при наличии)</span></div><div><b>Принял (Заказчик)</b><div class="line"></div><span class="small">ФИО · подпись · М.П. (при наличии)</span></div></div>`);
      }
      w.document.open(); w.document.write(html); w.document.close();
    };
    b.querySelectorAll('[data-doc]').forEach(x => (x.onclick = () => open(x.dataset.doc)));
  };

  /* ---------- общие: праздники РК, рабочие дни ---------- */
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const KURB = { 2025: '2025-06-06', 2026: '2026-05-27', 2027: '2027-05-16', 2028: '2028-05-05' };
  const FIX = ['01-01', '01-02', '!01-07', '03-08', '03-21', '03-22', '03-23', '05-01', '05-07', '05-09', '07-06', '10-25', '12-16'];
  const HC = {};
  const hol = y => {
    if (HC[y]) return HC[y];
    const s = new Set(), fx = FIX.concat(y <= 2025 ? ['08-30'] : y >= 2027 ? ['03-15'] : []);
    fx.forEach(m => s.add(`${y}-${m.replace('!', '')}`));
    if (KURB[y]) s.add(KURB[y]);
    const off = d => d.getDay() % 6 === 0 || s.has(ymd(d));
    fx.forEach(m => { if (m[0] === '!') return; const d = new Date(y, +m.slice(0, 2) - 1, +m.slice(3)); if (d.getDay() % 6) return; const x = new Date(d); while (off(x)) x.setDate(x.getDate() + 1); s.add(ymd(x)); });
    return (HC[y] = s);
  };
  const isWork = d => d.getDay() % 6 !== 0 && !hol(d.getFullYear()).has(ymd(d));
  const IDX = { 2026: { mrp: 4325, mzp: 85000, soc: 4325, opvr: 0.035 }, 2027: { mrp: 4693, mzp: 110000, soc: 4325, opvr: 0.045 } };
  const YDEF = Date.now() >= Date.parse('2027-01-01T00:00:00+05:00') ? '2027' : '2026';
  const ySel = lab => `<div><label class="tm-f">${lab}</label><select data-y><option value="2027"${YDEF === '2027' ? ' selected' : ''}>2027</option><option value="2026"${YDEF === '2026' ? ' selected' : ''}>2026</option></select></div>`;
  const tbl = rows => `<table class="tm-tbl">${rows.map(([a, b, s]) => `<tr><td>${s ? '<b>' + a + '</b>' : a}</td><td class="r">${s ? '<b>' + b + '</b>' : b}</td></tr>`).join('')}</table>`;
  const tg = x => n0(Math.round(x)) + ' ₸';

  /* ---------- ЕНТ ---------- */
  TOOL.ent = pane => {
    const S = pick({
      ru: { t: 'Калькулятор баллов ЕНТ', l: 'Введите баллы по каждому предмету — посчитаем сумму из 140 и проверим пороги для поступления.', h: 'История Казахстана', m: 'Математическая грамотность', r: 'Грамотность чтения', p1: 'Профильный предмет 1', p2: 'Профильный предмет 2', of: 'из', tot: 'Итого', fail: 'Не набран минимум по предмету «{s}»: нужно не меньше {n}. С таким результатом участвовать в конкурсе нельзя.', th: 'Пороговые баллы', ok: 'проходит', no: 'не хватает {n}', g: ['Вузы (кроме национальных)', 'Национальные вузы', 'Здравоохранение', 'Педагогические науки', 'Право', 'Сельское хозяйство и ветеринария'], nb: 'Пороги 2026 года по приказу Миннауки. Проходной балл на грант по конкретной специальности обычно выше порога: смотрите итоги конкурса прошлых лет.' },
      kk: { t: 'ҰБТ балдарының калькуляторы', l: 'Әр пән бойынша балды енгізіңіз — 140-тан жалпы соманы есептеп, түсуге арналған шектерді тексереміз.', h: 'Қазақстан тарихы', m: 'Математикалық сауаттылық', r: 'Оқу сауаттылығы', p1: '1-бейіндік пән', p2: '2-бейіндік пән', of: '/', tot: 'Барлығы', fail: '«{s}» пәні бойынша ең төменгі балл жиналмады: кемінде {n} керек. Мұндай нәтижемен конкурсқа қатысуға болмайды.', th: 'Шекті балдар', ok: 'өтеді', no: '{n} жетпейді', g: ['ЖОО (ұлттықтан басқа)', 'Ұлттық ЖОО', 'Денсаулық сақтау', 'Педагогикалық ғылымдар', 'Құқық', 'Ауыл шаруашылығы және ветеринария'], nb: 'Ғылым министрлігінің бұйрығы бойынша 2026 жылғы шектер. Нақты мамандық бойынша грантқа өту балы әдетте шектен жоғары: өткен жылдардағы конкурс қорытындысын қараңыз.' },
      en: { t: 'UNT (ENT) score calculator', l: 'Enter the score for each subject: we add up the total out of 140 and check the admission thresholds.', h: 'History of Kazakhstan', m: 'Mathematical literacy', r: 'Reading literacy', p1: 'Profile subject 1', p2: 'Profile subject 2', of: 'of', tot: 'Total', fail: 'The minimum for “{s}” is not met: you need at least {n}. With this result you cannot take part in the competition.', th: 'Threshold scores', ok: 'passes', no: '{n} short', g: ['Universities (except national)', 'National universities', 'Healthcare', 'Education (teaching)', 'Law', 'Agriculture and veterinary'], nb: '2026 thresholds set by the Ministry of Science. The grant score for a specific programme is usually higher than the threshold: check past competition results.' }
    });
    const SUB = [['h', 20, 5], ['m', 10, 3], ['r', 10, 3], ['p1', 50, 5], ['p2', 50, 5]];
    const TH = [50, 65, 70, 75, 75, 50];
    const b = box(pane, S.t, S.l, `<div class="tm-row" style="flex-wrap:wrap">${SUB.map(([k, mx]) => `<div style="min-width:140px"><label class="tm-f">${S[k]} (${S.of} ${mx})</label><input data-s="${k}" type="number" min="0" max="${mx}" inputmode="numeric" value="${Math.round(mx * 0.6)}"></div>`).join('')}</div><div data-o></div>`);
    const run = () => {
      let tot = 0, bad = null;
      SUB.forEach(([k, mx, mn]) => { const el = g(b, `[data-s="${k}"]`); let v = Math.round(val(el)); if (!(v >= 0)) v = 0; if (v > mx) { v = mx; el.value = mx; } tot += v; if (!bad && v < mn) bad = [S[k], mn]; });
      const rows = S.g.map((t, i) => `<tr><td>${t}</td><td class="r">${TH[i]}</td><td class="r">${!bad && tot >= TH[i] ? `<b style="color:var(--ok,#15803d)">✓ ${S.ok}</b>` : `<span style="color:var(--bad,#b91c1c)">${bad ? '—' : S.no.replace('{n}', TH[i] - tot)}</span>`}</td></tr>`).join('');
      g(b, '[data-o]').innerHTML = `<div class="tm-msg ${bad ? 'bad' : 'ok'}" style="font-size:18px">${S.tot}: <b>${tot}</b> / 140</div>${bad ? `<div class="tm-msg bad">${S.fail.replace('{s}', bad[0]).replace('{n}', bad[1])}</div>` : ''}<h4 style="margin:14px 0 6px">${S.th}</h4><table class="tm-tbl">${rows}</table><p class="tm-lead">${S.nb}</p>`;
    };
    b.querySelectorAll('[data-s]').forEach(x => (x.oninput = run));
    run();
  };

  /* ---------- Налог ИП на упрощёнке (910) ---------- */
  TOOL.ip910 = pane => {
    const S = pick({
      ru: { t: 'Налог ИП на упрощёнке (форма 910)', l: 'Налог за полугодие и обязательные платежи ИП за себя по новому Налоговому кодексу.', y: 'Год', inc: 'Доход за полугодие, ₸', rate: 'Ставка налога', base: 'Базовая 4%', loc: 'по решению маслихата', dec: 'Доход для соцплатежей за себя в месяц, ₸', tax: 'Налог за полугодие (ИПН)', soc: 'Платежи за себя в месяц', opv: 'ОПВ 10%', opvr: 'ОПВР', so: 'СО 5%', vos: 'ВОСМС 5% от 1,4 МЗП', soc6: 'Платежи за себя за 6 месяцев', all: 'Всего за полугодие', lim: 'Годовой предел дохода для режима — 600 000 МРП = {s}.', over: 'Доход за полугодие уже больше половины годового предела: проверьте, не превысите ли вы предел за год.', min: 'Доход для соцплатежей не может быть меньше 1 МЗП ({s}) — посчитали от минимума.', nb: 'Налог платится раз в полугодие, декларация 910.00 — до 15 августа и 15 февраля. Соцплатежи за себя — ежемесячно до 25-го числа. Ставку в вашем регионе уточните в акимате.' },
      kk: { t: 'Оңайлатылған режимдегі ЖК салығы (910 нысан)', l: 'Жаңа Салық кодексі бойынша жарты жылдық салық және ЖК-ның өзі үшін міндетті төлемдері.', y: 'Жыл', inc: 'Жарты жылдағы табыс, ₸', rate: 'Салық мөлшерлемесі', base: 'Базалық 4%', loc: 'мәслихат шешімімен', dec: 'Өзі үшін әлеуметтік төлемдерге арналған айлық табыс, ₸', tax: 'Жарты жылдық салық (ЖТС)', soc: 'Өзі үшін айлық төлемдер', opv: 'МЗЖ 10%', opvr: 'ЖМЗЖ', so: 'ӘА 5%', vos: 'МӘМСҚ жарнасы, 1,4 ЕТЖ-дан 5%', soc6: '6 айдағы өзі үшін төлемдер', all: 'Жарты жылда барлығы', lim: 'Режим үшін жылдық табыс шегі — 600 000 АЕК = {s}.', over: 'Жарты жылдық табыс жылдық шектің жартысынан асты: жыл бойы шектен асып кетпейтініңізді тексеріңіз.', min: 'Әлеуметтік төлемдерге арналған табыс 1 ЕТЖ-дан ({s}) кем болмайды — ең төменгі мөлшерден есептедік.', nb: 'Салық жарты жылда бір рет төленеді, 910.00 декларациясы — 15 тамыз және 15 ақпанға дейін. Өзі үшін әлеуметтік төлемдер — ай сайын 25-не дейін. Өңіріңіздегі мөлшерлемені әкімдіктен нақтылаңыз.' },
      en: { t: 'Sole trader tax on the simplified regime (form 910)', l: 'The half-year tax and a sole trader’s mandatory payments for themselves under the new Tax Code.', y: 'Year', inc: 'Income for the half-year, ₸', rate: 'Tax rate', base: 'Basic 4%', loc: 'set by the local council', dec: 'Monthly income declared for own social payments, ₸', tax: 'Half-year tax (IIT)', soc: 'Own payments per month', opv: 'OPV 10%', opvr: 'OPVR', so: 'Social contributions 5%', vos: 'VOSMS 5% of 1.4 minimum wages', soc6: 'Own payments for 6 months', all: 'Total for the half-year', lim: 'The annual income limit for the regime is 600,000 MCI = {s}.', over: 'Half-year income is already above half of the annual limit: check that you will not exceed it for the year.', min: 'Income for social payments cannot be below 1 minimum wage ({s}), so the minimum was used.', nb: 'The tax is paid once per half-year; the 910.00 return is due by 15 August and 15 February. Own social payments are monthly, by the 25th. Check the rate for your region with the local akimat.' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row">${ySel(S.y)}<div><label class="tm-f">${S.inc}</label><input data-i inputmode="decimal" value="6000000"></div></div>
      <div class="tm-row"><div><label class="tm-f">${S.rate}</label><select data-r><option value="4">${S.base}</option>${[2, 3, 5, 6].map(r => `<option value="${r}">${r}% — ${S.loc}</option>`).join('')}</select></div><div><label class="tm-f">${S.dec}</label><input data-d inputmode="decimal" placeholder="1 МЗП"></div></div><div data-o></div><p class="tm-lead">${S.nb}</p>`);
    const run = () => {
      const P = IDX[g(b, '[data-y]').value], inc = Math.max(0, val(g(b, '[data-i]')) || 0), r = +g(b, '[data-r]').value / 100;
      let dec = val(g(b, '[data-d]')), note = '';
      if (!(dec >= P.mzp)) { if (dec > 0) note = `<div class="tm-msg warn">${S.min.replace('{s}', tg(P.mzp))}</div>`; dec = P.mzp; }
      dec = Math.min(dec, 50 * P.mzp);
      const tax = inc * r, opv = dec * 0.10, opvr = dec * P.opvr, so = Math.min(dec, 7 * P.mzp) * 0.05, vos = 1.4 * P.mzp * 0.05, soc = opv + opvr + so + vos;
      const lim = 600000 * P.mrp;
      g(b, '[data-o]').innerHTML = note + tbl([[S.tax + ` ${n0(r * 100)}%`, tg(tax), 1]]) + `<h4 style="margin:12px 0 6px">${S.soc}</h4>` + tbl([[S.opv, tg(opv)], [`${S.opvr} ${n0(P.opvr * 100, 1)}%`, tg(opvr)], [S.so, tg(so)], [S.vos, tg(vos)], [S.soc, tg(soc), 1]]) + tbl([[S.soc6, tg(soc * 6)], [S.all, tg(tax + soc * 6), 1]]) + `<p class="tm-lead">${S.lim.replace('{s}', tg(lim))}</p>` + (inc > lim / 2 ? `<div class="tm-msg warn">${S.over}</div>` : '');
    };
    b.querySelectorAll('input,select').forEach(x => (x.oninput = x.onchange = run));
    run();
  };

  /* ---------- Отпускные и больничный ---------- */
  TOOL.otpusk = pane => {
    const S = pick({
      ru: { t: 'Калькулятор отпускных и больничного', l: 'По правилам Трудового кодекса РК: средний дневной заработок за 12 месяцев, оплачиваются рабочие дни. Праздники учитываются.', k: 'Что считаем', ov: 'Отпускные', sk: 'Больничный', sal: 'Зарплата за 12 месяцев до начала, ₸', salh: 'Сумма всех начислений: оклад, премии, надбавки', wd: 'Отработано рабочих дней за эти 12 месяцев', wdh: 'Посчитали по календарю для пятидневки — исправьте, если были больничные или отпуск', st: 'Дата начала', dd: 'Календарных дней', avg: 'Средний дневной заработок', wv: 'Рабочих дней в периоде', gross: 'Начислено', net: 'Примерно на руки', netn: '«На руки» — без учёта базового вычета 30 МРП: обычно он уже применён к зарплате за месяц.', cap: 'Работодатель платит больничный не больше 25 МРП в месяц ({s}). Срезано в месяцах: {m}.', nb: 'Отпуск — 24 календарных дня и больше. Выходные и праздники внутри отпуска не оплачиваются, но и не входят в рабочие дни.', bad: 'Введите зарплату и число дней больше нуля.' },
      kk: { t: 'Демалыс ақысы мен еңбекке жарамсыздық төлемінің калькуляторы', l: 'ҚР Еңбек кодексінің ережелері бойынша: 12 айдағы орташа күндік табыс, жұмыс күндері төленеді. Мерекелер ескеріледі.', k: 'Не есептейміз', ov: 'Демалыс ақысы', sk: 'Еңбекке жарамсыздық', sal: 'Басталғанға дейінгі 12 айдағы жалақы, ₸', salh: 'Барлық есептеулердің сомасы: айлықақы, сыйлықақы, үстемеақы', wd: 'Осы 12 айда жұмыс істелген күндер', wdh: 'Бес күндік апта үшін күнтізбе бойынша есептедік — ауырған немесе демалыс күндері болса, түзетіңіз', st: 'Басталу күні', dd: 'Күнтізбелік күндер', avg: 'Орташа күндік табыс', wv: 'Кезеңдегі жұмыс күндері', gross: 'Есептелді', net: 'Қолға шамамен', netn: '«Қолға» — 30 АЕК базалық шегерімсіз: ол әдетте айлық жалақыға қолданылған.', cap: 'Жұмыс беруші еңбекке жарамсыздық төлемін айына 25 АЕК-тен ({s}) аспайтындай төлейді. Шектелген айлар: {m}.', nb: 'Демалыс — 24 күнтізбелік күн және одан көп. Демалыс ішіндегі демалыс және мереке күндері төленбейді.', bad: 'Нөлден үлкен жалақы мен күн санын енгізіңіз.' },
      en: { t: 'Vacation pay and sick pay calculator', l: 'Under the Kazakhstan Labour Code: average daily earnings over 12 months, working days are paid. Public holidays are taken into account.', k: 'Calculate', ov: 'Vacation pay', sk: 'Sick pay', sal: 'Earnings for the 12 months before the start, ₸', salh: 'All accruals: salary, bonuses, allowances', wd: 'Working days worked in those 12 months', wdh: 'Counted from the calendar for a five-day week — correct it if there was sick leave or vacation', st: 'Start date', dd: 'Calendar days', avg: 'Average daily earnings', wv: 'Working days in the period', gross: 'Accrued', net: 'Approximate take-home', netn: 'Take-home is shown without the 30 MCI basic deduction: it is usually already applied to the monthly salary.', cap: 'The employer pays sick leave up to 25 MCI per month ({s}). Capped in months: {m}.', nb: 'Annual leave is 24 calendar days or more. Weekends and holidays inside the leave are not paid and are not working days.', bad: 'Enter earnings and a number of days above zero.' }
    });
    const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.k}</label><select data-k><option value="v">${S.ov}</option><option value="s">${S.sk}</option></select></div><div><label class="tm-f">${S.st}</label><input type="date" data-st value="${today}"></div><div><label class="tm-f">${S.dd}</label><input data-dd type="number" inputmode="numeric" value="24"></div></div>
      <div class="tm-row"><div><label class="tm-f">${S.sal}</label><input data-sal inputmode="decimal" value="3600000"><p class="tm-lead" style="margin:4px 0 0;font-size:12px">${S.salh}</p></div><div><label class="tm-f">${S.wd}</label><input data-wd type="number" inputmode="numeric"><p class="tm-lead" style="margin:4px 0 0;font-size:12px">${S.wdh}</p></div></div><div data-o></div><p class="tm-lead">${S.nb}</p>`);
    let auto = true;
    const autoWd = () => { const st = new Date(g(b, '[data-st]').value + 'T00:00:00'); if (isNaN(st)) return; const a = new Date(st); a.setFullYear(a.getFullYear() - 1); let n = 0; for (const d = new Date(a); d < st; d.setDate(d.getDate() + 1)) if (isWork(d)) n++; g(b, '[data-wd]').value = n; };
    const run = () => {
      if (auto) autoWd();
      const o = g(b, '[data-o]'), sal = val(g(b, '[data-sal]')), wd = val(g(b, '[data-wd]')), dd = Math.round(val(g(b, '[data-dd]'))), st = new Date(g(b, '[data-st]').value + 'T00:00:00');
      if (!(sal > 0 && wd > 0 && dd > 0) || isNaN(st)) { T.msg(o, S.bad, 'bad'); return; }
      const avg = sal / wd, months = {};
      let w = 0;
      for (let i = 0; i < dd; i++) { const d = new Date(st); d.setDate(d.getDate() + i); if (isWork(d)) { w++; const k = ymd(d).slice(0, 7); months[k] = (months[k] || 0) + 1; } }
      let gross = avg * w, capNote = '';
      if (g(b, '[data-k]').value === 's') {
        let sum = 0; const cut = [];
        Object.entries(months).forEach(([k, n]) => { const P = IDX[k.slice(0, 4)] || IDX[2027], cap = 25 * P.mrp, v = avg * n; if (v > cap) cut.push(k); sum += Math.min(v, cap); });
        gross = sum;
        const P = IDX[ymd(st).slice(0, 4)] || IDX[2027];
        capNote = `<p class="tm-lead">${S.cap.replace('{s}', tg(25 * P.mrp)).replace('{m}', cut.length ? cut.join(', ') : '—')}</p>`;
      }
      const opv = gross * 0.1, vos = gross * 0.02, ipn = (gross - opv - vos) * 0.1;
      o.innerHTML = tbl([[S.avg, n0(avg, 2) + ' ₸'], [S.wv, String(w)], [S.gross, tg(gross), 1], [S.net, tg(gross - opv - vos - ipn)]]) + `<p class="tm-lead">${S.netn}</p>` + capNote;
    };
    g(b, '[data-wd]').oninput = () => { auto = false; run(); };
    g(b, '[data-k]').onchange = () => { const s = g(b, '[data-k]').value === 's'; g(b, '[data-dd]').value = s ? 10 : 24; run(); };
    ['[data-st]', '[data-dd]', '[data-sal]'].forEach(s => (g(b, s).oninput = () => { if (s === '[data-st]') auto = true; run(); }));
    run();
  };

  /* ---------- Декретные ---------- */
  TOOL.dekret = pane => {
    const S = pick({
      ru: { t: 'Калькулятор декретных', l: 'Выплаты из ГФСС по беременности и родам и по уходу за ребёнком до 1,5 лет, а также пособие при рождении. Считается от дохода, с которого платились социальные отчисления.', y: 'Год выплаты', inc12: 'Средний доход в месяц за последние 12 месяцев, ₸', inc24: 'Средний доход в месяц за последние 24 месяца, ₸', type: 'Роды', n: 'Обычные — 126 дней', c: 'Осложнённые или двойня — 140 дней', ch: 'Какой по счёту ребёнок', br: 'По беременности и родам (единоразово)', care: 'По уходу до 1,5 лет (в месяц)', care18: 'Всего за 18 месяцев', birth: 'Пособие при рождении (единоразово)', opv: 'за вычетом ОПВ 10%', cap: 'Доход для расчёта ограничен 7 МЗП: {s} в месяц.', minc: 'Выплата по уходу не может быть меньше пособия для неработающих: {s}.', nb: 'Расчёт ориентировочный. Точную сумму назначит ГФСС по данным о ваших социальных отчислениях. Пособия из бюджета считаются по отдельному расчётному показателю 4 325 ₸.' },
      kk: { t: 'Декрет төлемдерінің калькуляторы', l: 'МӘСҚ-тан жүктілік пен босануға және бала 1,5 жасқа толғанға дейін күтімге арналған төлемдер, сондай-ақ туу бойынша жәрдемақы. Әлеуметтік аударымдар төленген табыстан есептеледі.', y: 'Төлем жылы', inc12: 'Соңғы 12 айдағы орташа айлық табыс, ₸', inc24: 'Соңғы 24 айдағы орташа айлық табыс, ₸', type: 'Босану', n: 'Қалыпты — 126 күн', c: 'Асқынған немесе егіз — 140 күн', ch: 'Нешінші бала', br: 'Жүктілік пен босану бойынша (бір рет)', care: '1,5 жасқа дейін күтім бойынша (айына)', care18: '18 айда барлығы', birth: 'Туу бойынша жәрдемақы (бір рет)', opv: 'МЗЖ 10% шегерілгеннен кейін', cap: 'Есепке алынатын табыс 7 ЕТЖ-мен шектеледі: айына {s}.', minc: 'Күтім бойынша төлем жұмыс істемейтіндерге арналған жәрдемақыдан кем болмайды: {s}.', nb: 'Есеп шамамен алынған. Нақты соманы МӘСҚ әлеуметтік аударымдарыңыз туралы деректер бойынша тағайындайды. Бюджеттен төленетін жәрдемақылар 4 325 ₸ жеке есептік көрсеткішпен есептеледі.' },
      en: { t: 'Maternity pay calculator', l: 'Payments from the State Social Insurance Fund for pregnancy and childbirth and for childcare up to 1.5 years, plus the birth allowance. Based on income on which social contributions were paid.', y: 'Year of payment', inc12: 'Average monthly income over the last 12 months, ₸', inc24: 'Average monthly income over the last 24 months, ₸', type: 'Childbirth', n: 'Normal — 126 days', c: 'Complicated or twins — 140 days', ch: 'Which child', br: 'Pregnancy and childbirth (one-off)', care: 'Childcare up to 1.5 years (monthly)', care18: 'Total over 18 months', birth: 'Birth allowance (one-off)', opv: 'after 10% OPV', cap: 'Income for the calculation is capped at 7 minimum wages: {s} a month.', minc: 'The childcare payment cannot be below the allowance for non-working parents: {s}.', nb: 'The result is approximate. The State Social Insurance Fund sets the exact amount from your social contribution records. Budget allowances use the separate calculation index of 4,325 ₸.' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row">${ySel(S.y)}<div><label class="tm-f">${S.type}</label><select data-t><option value="126">${S.n}</option><option value="140">${S.c}</option></select></div><div><label class="tm-f">${S.ch}</label><select data-c><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4+</option></select></div></div>
      <div class="tm-row"><div><label class="tm-f">${S.inc12}</label><input data-a inputmode="decimal" value="350000"></div><div><label class="tm-f">${S.inc24}</label><input data-b inputmode="decimal" value="330000"></div></div><div data-o></div><p class="tm-lead">${S.nb}</p>`);
    const run = () => {
      const P = IDX[g(b, '[data-y]').value], cap = 7 * P.mzp, days = +g(b, '[data-t]').value, ch = +g(b, '[data-c]').value;
      const a = Math.min(Math.max(0, val(g(b, '[data-a]')) || 0), cap), bb = Math.min(Math.max(0, val(g(b, '[data-b]')) || 0), cap);
      const br = a * days / 30 * 0.9;
      const minCare = [5.76, 6.81, 7.85, 8.9][ch - 1] * P.soc;
      let care = bb * 0.4 * 0.9, low = false;
      if (care < minCare) { care = minCare; low = true; }
      const birth = (ch >= 4 ? 63 : 38) * P.soc;
      g(b, '[data-o]').innerHTML = tbl([[`${S.br} <span style="color:var(--muted);font-size:12px">${S.opv}</span>`, tg(br), 1], [`${S.care} <span style="color:var(--muted);font-size:12px">${S.opv}</span>`, tg(care), 1], [S.care18, tg(care * 18)], [S.birth, tg(birth)]]) + `<p class="tm-lead">${S.cap.replace('{s}', tg(cap))}${low ? ' ' + S.minc.replace('{s}', tg(minCare)) : ''}</p>`;
    };
    b.querySelectorAll('input,select').forEach(x => (x.oninput = x.onchange = run));
    run();
  };

  T.kz = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = '';
    const p = document.createElement('div'); c.appendChild(p);
    (TOOL[opts.only] || TOOL.mrp)(p);
  };
  T.kzWords = words;
})(window.TM);
