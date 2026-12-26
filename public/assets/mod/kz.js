/* toolo — расчёты для Казахстана: МРП и МЗП, пошлина на посылки, счёт на оплату и акт выполненных работ. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const LG = () => window.TOOLO_LANG || 'ru';
  const LOC = () => ({ en: 'en-GB', kk: 'kk-KZ' })[LG()] || 'ru-RU';
  const pick = o => o[LG()] || o.ru;
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  const n0 = (v, d = 0) => Number(v).toLocaleString(LG() === 'en' ? 'en-GB' : 'ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
  const KKM = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'], KKD = ['жс', 'дс', 'сс', 'ср', 'бс', 'жм', 'сб'];
  const fdate = (d, o) => {
    if (LG() !== 'kk') return d.toLocaleDateString(LOC(), o);
    if (o.year && !o.day) return `${d.getFullYear()} ж. ${KKM[d.getMonth()]}`;
    return `${o.weekday ? KKD[d.getDay()] + ', ' : ''}${d.getDate()} ${o.month === 'short' ? KKM[d.getMonth()].slice(0, 3) : KKM[d.getMonth()]}${o.year ? ' ' + d.getFullYear() : ''}`;
  };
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
    box(pane, S.t, S.l, `<table class="tm-tbl"><tr><th>${S.ind}</th><th class="r">${YLIST[0]}</th><th class="r">${YLIST[1]}</th></tr>${rows.map(k => `<tr><td>${S[k]}</td><td class="r"><b>${n0(Y[YLIST[0]][k])} ₸</b></td><td class="r" style="color:var(--muted)">${n0(Y[YLIST[1]][k])} ₸</td></tr>`).join('')}</table>`);
    const b = box(pane, S.c, '', `<div class="tm-row"><div><label class="tm-f">${S.y}</label><select data-y>${yOpts()}</select></div><div><label class="tm-f">${S.n}</label><input data-n inputmode="decimal" value="10"></div><div><label class="tm-f">${S.k}</label><input data-k inputmode="decimal" placeholder="50 000"></div></div>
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
        if (eur <= cv('parcelEur', 200)) html = `<div class="tm-msg ok">${S.free.replace('{e}', n0(eur, 2)).replace('{k}', '')}</div>`;
        else {
          const duty = Math.max(eur * cv('parcelDuty', 5) / 100, kg * cv('parcelDutyKg', 1)), vat = (eur + duty) * cv('vat', 16) / 100;
          html = `<table class="tm-tbl">${line(S.eur, eur)}${line(S.duty, duty)}${line(S.vat, vat)}${line(S.tot, duty + vat, true)}</table><p class="tm-lead">${S.why27}</p>`;
        }
      } else {
        const ex = Math.max(0, eur - cv('parcelEur', 200)), exk = Math.max(0, kg - cv('parcelKg', 31));
        if (!ex && !exk) html = `<div class="tm-msg ok">${S.free.replace('{e}', n0(eur, 2)).replace('{k}', S.freek)}</div>`;
        else { const p = Math.max(ex * cv('parcelOld', 15) / 100, exk * cv('parcelOldKg', 2)); html = `<table class="tm-tbl">${line(S.eur, eur)}${line(S.one, p, true)}</table><p class="tm-lead">${S.why26}</p>`; }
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

  const KU = ['', 'бір', 'екі', 'үш', 'төрт', 'бес', 'алты', 'жеті', 'сегіз', 'тоғыз'], KT = ['', 'он', 'жиырма', 'отыз', 'қырық', 'елу', 'алпыс', 'жетпіс', 'сексен', 'тоқсан'];
  const kTri = n => { const h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), u = n % 10, o = []; if (h) o.push((h > 1 ? KU[h] + ' ' : '') + 'жүз'); if (t) o.push(KT[t]); if (u) o.push(KU[u]); return o.join(' '); };
  const wordsKk = x => {
    const c = Math.round(x * 100), n = Math.floor(c / 100), t = String(c % 100).padStart(2, '0');
    if (!n) return 'Нөл теңге ' + t + ' тиын';
    const out = []; let r = n;
    [[1e9, 'миллиард'], [1e6, 'миллион'], [1e3, 'мың']].forEach(([d, w]) => { const q = Math.floor(r / d); if (q) { out.push(kTri(q) + ' ' + w); r %= d; } });
    if (r) out.push(kTri(r));
    const s = out.join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1) + ' теңге ' + t + ' тиын';
  };
  const DOCT = {
    ru: { bar: 'Нажмите Ctrl+P (или «Поделиться → Печать» на телефоне) и выберите «Сохранить как PDF».', hA: ['№', 'Наименование работ (услуг)', 'Дата выполнения', 'Ед. изм.', 'Кол-во', 'Цена за ед., ₸', 'Стоимость, ₸'], hI: ['№', 'Наименование', 'Кол-во', 'Ед.', 'Цена, ₸', 'Сумма, ₸'], itog: 'Итого:', vat: 'В том числе НДС 16%:', novat: 'Без НДС', all: (n, s) => `Всего наименований ${n}, на сумму ${s} ₸.`, wA: 'Сумма прописью', wI: 'Всего к оплате', invT: 'Счет на оплату', from: 'от', warn: 'Внимание! Оплата данного счета означает согласие с условиями поставки товара (оказания услуг). Обязательно указывайте номер счета в назначении платежа.', ben: 'Бенефициар', bin: 'ИИН/БИН', iik: 'ИИК', kbe: 'Кбе', bbank: 'Банк бенефициара', bik: 'БИК', knp: 'Код назначения платежа', sup: 'Поставщик', cli: 'Покупатель', dog: 'Договор', ex: 'Исполнитель', sig: 'подпись · М.П. (при наличии)', fio: 'ФИО', actT: 'Акт выполненных работ', r1: 'По образцу формы Р-1', cust: 'Заказчик', actH: 'АКТ ВЫПОЛНЕННЫХ РАБОТ (ОКАЗАННЫХ УСЛУГ)', done: 'Работы (услуги) выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам не имеет.', gave: 'Сдал (Исполнитель)', took: 'Принял (Заказчик)', words: v => words(v),
      poT: 'ПЛАТЕЖНОЕ ПОРУЧЕНИЕ', snd: 'Отправитель денег', kod: 'Код', sbank: 'Банк-отправитель', sum: 'Сумма', vd: 'Дата валютирования', knp2: 'КНП', sw: 'Сумма прописью', kbk: 'КБК', pur: 'Назначение платежа', boss: 'Руководитель', acc: 'Главный бухгалтер', sig2: 'подпись', mp: 'М.П. (при наличии)', bankm: 'Отметки банка' },
    kk: { bar: 'Ctrl+P басыңыз (телефонда «Бөлісу → Басып шығару») және «PDF ретінде сақтау» таңдаңыз.', hA: ['№', 'Жұмыстардың (қызметтердің) атауы', 'Орындалған күні', 'Өлш. бірл.', 'Саны', 'Бірлік бағасы, ₸', 'Құны, ₸'], hI: ['№', 'Атауы', 'Саны', 'Өлш.', 'Бағасы, ₸', 'Сомасы, ₸'], itog: 'Барлығы:', vat: 'Оның ішінде ҚҚС 16%:', novat: 'ҚҚС-сыз', all: (n, s) => `Барлығы ${n} атау, ${s} ₸ сомаға.`, wA: 'Сома жазбаша', wI: 'Төлеуге барлығы', invT: 'Төлем шоты', from: 'күні', warn: 'Назар аударыңыз! Осы шотты төлеу тауарды жеткізу (қызмет көрсету) шарттарымен келісуді білдіреді. Төлем мақсатында шот нөмірін міндетті түрде көрсетіңіз.', ben: 'Бенефициар', bin: 'ЖСН/БСН', iik: 'ЖСК', kbe: 'Кбе', bbank: 'Бенефициардың банкі', bik: 'БСК', knp: 'Төлем мақсатының коды', sup: 'Жеткізуші', cli: 'Сатып алушы', dog: 'Шарт', ex: 'Орындаушы', sig: 'қолы · М.О. (бар болса)', fio: 'Аты-жөні', actT: 'Орындалған жұмыстар актісі', r1: 'Р-1 нысанының үлгісі бойынша', cust: 'Тапсырыс беруші', actH: 'ОРЫНДАЛҒАН ЖҰМЫСТАР (КӨРСЕТІЛГЕН ҚЫЗМЕТТЕР) АКТІСІ', done: 'Жұмыстар (қызметтер) толық көлемде және мерзімінде орындалды. Тапсырыс берушінің көлемі, сапасы және мерзімі бойынша наразылығы жоқ.', gave: 'Тапсырды (Орындаушы)', took: 'Қабылдады (Тапсырыс беруші)', words: v => wordsKk(v),
      poT: 'ТӨЛЕМ ТАПСЫРМАСЫ', snd: 'Ақша жіберуші', kod: 'Код', sbank: 'Жіберуші банк', sum: 'Сома', vd: 'Валюталау күні', knp2: 'ТМК', sw: 'Сома жазбаша', kbk: 'БСЖ', pur: 'Төлемнің мақсаты', boss: 'Басшы', acc: 'Бас бухгалтер', sig2: 'қолы', mp: 'М.О. (бар болса)', bankm: 'Банк белгілері' }
  };
  const dlSel = () => `<div><label class="tm-f">${pick({ ru: 'Язык документа', kk: 'Құжат тілі', en: 'Document language' })}</label><select data-f="dl"><option value="ru" ${LG() !== 'kk' ? 'selected' : ''}>Русский</option><option value="kk" ${LG() === 'kk' ? 'selected' : ''}>Қазақша</option></select></div>`;
  const KEY = 'toolo_invoice_v1';
  TOOL.invoice = pane => {
    const S = pick({
      ru: { t: 'Счёт на оплату и акт выполненных работ', l: 'Заполните данные — получите документы, готовые к печати и сохранению в PDF. Данные остаются только в вашем браузере.', sup: 'Исполнитель (поставщик)', cli: 'Заказчик (покупатель)', nm: 'Наименование (ИП или ТОО)', bin: 'ИИН/БИН', adr: 'Адрес', bank: 'Банк', iik: 'ИИК (IBAN)', bik: 'БИК', kbe: 'Кбе', knp: 'КНП', dog: 'Договор (номер и дата)', num: 'Номер документа', dt: 'Дата', it: 'Работы, услуги или товары', nm2: 'Наименование', q: 'Кол-во', u: 'Ед.', p: 'Цена, ₸', add: '+ Строка', vat: 'НДС', v0: 'Без НДС', v16: 'В том числе НДС 16%', boss: 'Руководитель (ФИО)', inv: 'Счёт на оплату (PDF)', act: 'Акт выполненных работ (PDF)', tot: 'Итого', tip: 'Откроется окно печати: выберите «Сохранить как PDF».', pop: 'Браузер заблокировал окно. Разрешите всплывающие окна для toolo.', doc: 'Документы составляются на русском языке.' },
      kk: { t: 'Төлем шоты және орындалған жұмыстар актісі', l: 'Деректерді толтырыңыз — басып шығаруға және PDF-ке сақтауға дайын құжаттар аласыз. Деректер тек браузеріңізде қалады.', sup: 'Орындаушы (жеткізуші)', cli: 'Тапсырыс беруші (сатып алушы)', nm: 'Атауы (ЖК немесе ЖШС)', bin: 'ЖСН/БСН', adr: 'Мекенжайы', bank: 'Банк', iik: 'ЖСК (IBAN)', bik: 'БСК', kbe: 'Кбе', knp: 'ТМК', dog: 'Шарт (нөмірі мен күні)', num: 'Құжат нөмірі', dt: 'Күні', it: 'Жұмыстар, қызметтер немесе тауарлар', nm2: 'Атауы', q: 'Саны', u: 'Өлш.', p: 'Бағасы, ₸', add: '+ Жол', vat: 'ҚҚС', v0: 'ҚҚС-сыз', v16: 'Оның ішінде ҚҚС 16%', boss: 'Басшы (аты-жөні)', inv: 'Төлем шоты (PDF)', act: 'Орындалған жұмыстар актісі (PDF)', tot: 'Барлығы', tip: 'Басып шығару терезесі ашылады: «PDF ретінде сақтау» таңдаңыз.', pop: 'Браузер терезені бұғаттады. toolo үшін қалқымалы терезелерге рұқсат беріңіз.', doc: 'Құжаттар орыс тілінде жасалады.' },
      en: { t: 'Invoice and certificate of completed work', l: 'Fill in the details to get documents ready to print and save as PDF. The data stays only in your browser.', sup: 'Contractor (supplier)', cli: 'Customer (buyer)', nm: 'Name (sole trader or LLP)', bin: 'IIN/BIN', adr: 'Address', bank: 'Bank', iik: 'IIK (IBAN)', bik: 'BIC', kbe: 'Kbe', knp: 'KNP', dog: 'Contract (number and date)', num: 'Document number', dt: 'Date', it: 'Work, services or goods', nm2: 'Description', q: 'Qty', u: 'Unit', p: 'Price, ₸', add: '+ Row', vat: 'VAT', v0: 'No VAT', v16: 'Including VAT 16%', boss: 'Director (full name)', inv: 'Invoice (PDF)', act: 'Certificate of completed work (PDF)', tot: 'Total', tip: 'A print window opens: choose “Save as PDF”.', pop: 'The browser blocked the window. Allow pop-ups for toolo.', doc: 'The documents are produced in Russian, as used in Kazakhstan paperwork.' }
    });
    const F = (k, lab, ph = '') => `<div><label class="tm-f">${lab}</label><input data-f="${k}" placeholder="${ph}"></div>`;
    const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
    const b = box(pane, S.t, S.l, `
      <h4 style="margin:14px 0 6px">${S.sup}</h4>
      <div class="tm-row">${F('sn', S.nm, 'ИП Иванов И.И.')}${F('sb', S.bin, '123456789012')}</div>
      <div class="tm-row">${F('sa', S.adr)}${F('sh', S.boss)}</div>
      <div class="tm-row">${F('bank', S.bank, 'АО «…»')}${F('iik', S.iik, 'KZ…')}</div>
      <div class="tm-row">${F('bik', S.bik)}${F('kbe', S.kbe, '19')}${F('knp', S.knp, '859')}</div>
      <h4 style="margin:14px 0 6px">${S.cli}</h4>
      <div class="tm-row">${F('cn', S.nm, 'ТОО «…»')}${F('cb', S.bin)}</div>
      <div class="tm-row">${F('ca', S.adr)}${F('dog', S.dog)}</div>
      <div class="tm-row"><div><label class="tm-f">${S.num}</label><input data-f="no" value="1"></div><div><label class="tm-f">${S.dt}</label><input type="date" data-f="dt" value="${today}"></div><div><label class="tm-f">${S.vat}</label><select data-f="vat"><option value="0">${S.v0}</option><option value="16">${S.v16}</option></select></div>${dlSel()}</div>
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
      d.innerHTML = `<div style="flex:3"><input data-n placeholder="${S.nm2}" value="${esc(it.n || '')}"></div><div><input data-q inputmode="decimal" placeholder="${S.q}" value="${esc(it.q || '1')}"></div><div><input data-u placeholder="${S.u}" value="${esc(it.u || (LG() === 'kk' ? 'қызмет' : 'услуга'))}"></div><div><input data-p inputmode="decimal" placeholder="${S.p}" value="${esc(it.p || '')}"></div>`;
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
    const page = (title, body, D) => `<!DOCTYPE html><html lang="${D === DOCT.kk ? 'kk' : 'ru'}"><head><meta charset="utf-8"><title>${E(title)}</title><style>
      @page{size:A4;margin:14mm}body{font:12px/1.4 Arial,sans-serif;color:#000;margin:0}h1{font-size:16px;margin:14px 0 10px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:4px 6px;vertical-align:top}th{background:#f2f2f2}.n{text-align:right;white-space:nowrap}.no td{border:0;padding:2px 0}.warn{border:1px solid #000;padding:6px;font-size:11px;margin-bottom:10px}.sig{margin-top:28px;display:flex;gap:40px}.sig div{flex:1}.line{border-bottom:1px solid #000;height:22px;margin:4px 0}.small{font-size:10px;color:#333}@media print{.bar{display:none}}.bar{padding:10px;background:#eef;margin-bottom:10px;font-family:sans-serif}
      </style></head><body><div class="bar">${D.bar}</div>${body}<script>setTimeout(function(){print()},400)<\/script></body></html>`;
    const nr = (v, d = 0) => Number(v).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
    const itemsTable = (o, act, D) => {
      const t = o.items.reduce((a, x) => a + x.q * x.p, 0);
      const vat = o.vat === '16' ? t * 16 / 116 : 0;
      const head = '<tr>' + (act ? D.hA : D.hI).map(x => `<th>${x}</th>`).join('') + '</tr>';
      const rows = o.items.map((x, i) => act ? `<tr><td>${i + 1}</td><td>${E(x.n)}</td><td>${dru(o.dt)}</td><td>${E(x.u)}</td><td class="n">${nr(x.q, x.q % 1 ? 2 : 0)}</td><td class="n">${nr(x.p, 2)}</td><td class="n">${nr(x.q * x.p, 2)}</td></tr>` : `<tr><td>${i + 1}</td><td>${E(x.n)}</td><td class="n">${nr(x.q, x.q % 1 ? 2 : 0)}</td><td>${E(x.u)}</td><td class="n">${nr(x.p, 2)}</td><td class="n">${nr(x.q * x.p, 2)}</td></tr>`).join('');
      const span = act ? 6 : 5;
      return { t, html: `<table>${head}${rows}<tr><td colspan="${span}" class="n"><b>${D.itog}</b></td><td class="n"><b>${nr(t, 2)}</b></td></tr><tr><td colspan="${span}" class="n">${vat ? D.vat : D.novat}</td><td class="n">${vat ? nr(vat, 2) : '—'}</td></tr></table>
        <p>${D.all(o.items.length, nr(t, 2))}<br><b>${act ? D.wA : D.wI}: ${D.words(t)}</b></p>` };
    };
    const open = kind => {
      const o = data(), out = g(b, '[data-o]');
      try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, o, { no: '', dt: '' }))); } catch (e) {}
      if (!o.items.length || !o.sn) { T.msg(out, LG() === 'en' ? 'Fill in the contractor name and at least one row.' : LG() === 'kk' ? 'Орындаушы атауын және кемінде бір жолды толтырыңыз.' : 'Заполните наименование исполнителя и хотя бы одну строку.', 'bad'); return; }
      const w = window.open('', '_blank');
      if (!w) { T.msg(out, S.pop, 'warn'); return; }
      out.innerHTML = '';
      const D = DOCT[o.dl] || DOCT.ru, tb = itemsTable(o, kind === 'act', D);
      let html;
      if (kind === 'inv') {
        html = page(`${D.invT} № ${o.no || ''}`, `<div class="warn">${D.warn}</div>
          <table><tr><td style="width:55%"><b>${D.ben}:</b><br>${E(o.sn)}<br>${D.bin}: ${E(o.sb)}</td><td><b>${D.iik}</b><br>${E(o.iik)}</td><td><b>${D.kbe}</b><br>${E(o.kbe)}</td></tr>
          <tr><td><b>${D.bbank}:</b><br>${E(o.bank)}</td><td><b>${D.bik}</b><br>${E(o.bik)}</td><td><b>${D.knp}</b><br>${E(o.knp)}</td></tr></table>
          <h1>${D === DOCT.kk ? `${dru(o.dt)} № ${E(o.no)} ${D.invT.toLowerCase()}` : `${D.invT} № ${E(o.no)} ${D.from} ${dru(o.dt)}`}</h1>
          <table class="no"><tr><td style="width:120px">${D.sup}:</td><td><b>${E(o.sn)}</b>, ${D.bin} ${E(o.sb)}${o.sa ? ', ' + E(o.sa) : ''}</td></tr>
          <tr><td>${D.cli}:</td><td><b>${E(o.cn)}</b>${o.cb ? ', ' + D.bin + ' ' + E(o.cb) : ''}${o.ca ? ', ' + E(o.ca) : ''}</td></tr>${o.dog ? `<tr><td>${D.dog}:</td><td>${E(o.dog)}</td></tr>` : ''}</table><br>
          ${tb.html}<div class="sig"><div>${D.ex}<div class="line"></div><span class="small">${o.sh ? E(o.sh) + ' · ' : ''}${D.sig}</span></div></div>`, D);
      } else {
        html = page(`${D.actT} № ${o.no || ''}`, `<p class="small" style="text-align:right">${D.r1}</p>
          <table class="no"><tr><td style="width:150px">${D.cust}:</td><td><b>${E(o.cn)}</b>${o.cb ? ', ' + D.bin + ' ' + E(o.cb) : ''}${o.ca ? ', ' + E(o.ca) : ''}</td></tr>
          <tr><td>${D.ex}:</td><td><b>${E(o.sn)}</b>, ${D.bin} ${E(o.sb)}${o.sa ? ', ' + E(o.sa) : ''}</td></tr>
          <tr><td>${D.dog}:</td><td>${E(o.dog) || '—'}</td></tr></table>
          <h1 style="text-align:center">${D.actH}<br>${D === DOCT.kk ? `${dru(o.dt)} № ${E(o.no)}` : `№ ${E(o.no)} ${D.from} ${dru(o.dt)}`}</h1>
          ${tb.html}<p>${D.done}</p>
          <div class="sig"><div><b>${D.gave}</b><div class="line"></div><span class="small">${o.sh ? E(o.sh) + ' · ' : ''}${D.sig}</span></div><div><b>${D.took}</b><div class="line"></div><span class="small">${D.fio} · ${D.sig}</span></div></div>`, D);
      }
      w.document.open(); w.document.write(html); w.document.close();
    };
    b.querySelectorAll('[data-doc]').forEach(x => (x.onclick = () => open(x.dataset.doc)));
  };

  /* ---------- общие: праздники РК, рабочие дни ---------- */
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const KURB = { 2025: '2025-06-06', 2026: '2026-05-27', 2027: '2027-05-16', 2028: '2028-05-05' };
  try { const IS = window.TOOLO_RATES && window.TOOLO_RATES.islam; if (IS) Object.entries(IS).forEach(([y, v]) => { if (v && v.kurban) KURB[y] = v.kurban; }); } catch (e) {}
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
  // показатели берём из общего файла /assets/data/rates.js (правится через админку); значения выше — запасные
  const RT = window.TOOLO_RATES;
  // ставки и лимиты из админки (раздел «Налоги» и др.); если поля нет — запасное значение
  const RC = (RT && RT.c) || {};
  const cv = (k, d) => (typeof RC[k] === 'number' && isFinite(RC[k]) ? RC[k] : d);
  if (RT && RT.years) Object.entries(RT.years).forEach(([y, v]) => {
    Y[y] = { mrp: v.mrp, mzp: v.mzp, pm: v.pm, minpen: v.minpen, minbase: v.minbase, soc: v.soc };
    IDX[y] = { mrp: v.mrp, mzp: v.mzp, soc: v.soc, opvr: v.opvr / 100 };
  });
  const YDEF = RT && RT.cur ? RT.cur() : (Date.now() >= Date.parse('2027-01-01T00:00:00+05:00') ? '2027' : '2026');
  const YLIST = RT && RT.list ? RT.list() : ['2027', '2026'];
  const yOpts = () => YLIST.map(y => `<option value="${y}"${y === YDEF ? ' selected' : ''}>${y}</option>`).join('');
  const ySel = lab => `<div><label class="tm-f">${lab}</label><select data-y>${yOpts()}</select></div>`;
  const tbl = rows => `<table class="tm-tbl">${rows.map(([a, b, s]) => `<tr><td>${s ? '<b>' + a + '</b>' : a}</td><td class="r">${s ? '<b>' + b + '</b>' : b}</td></tr>`).join('')}</table>`;
  const tg = x => n0(Math.round(x)) + ' ₸';

  /* ---------- Штрафы: скидка 50% и где проверить ---------- */
  TOOL.fines = pane => {
    const S = pick({
      ru: { t: 'Скидка 50% на штраф: до какого дня', l: 'Административный штраф, в том числе за ПДД, можно оплатить в половинном размере в течение 7 суток. Выходные и праздники в этот срок не входят.', d: 'Дата получения SMS 1414, письма или протокола', a: 'Сумма штрафа', u: 'В чём сумма', ut: 'в тенге', um: 'в МРП (2027: 4 693 ₸)', last: 'Оплатить со скидкой можно по <b>{d}</b> включительно', pay: 'Со скидкой: <b>{h} ₸</b> вместо {f} ₸', left: 'Осталось рабочих дней: {n}', gone: 'Срок скидки прошёл {d}: теперь нужно платить полную сумму.', fut: 'Дата не может быть в будущем.', w: 'Скидка не действует, если вы обжалуете штраф, а также когда наказание — не только штраф (лишение прав, арест и т.п.).', h2: 'Где проверить штрафы и долги', c: [['Qamqor — штрафы по ИИН', 'По ИИН и номеру удостоверения, без ЭЦП. Сервис Генеральной прокуратуры.', 'https://qamqor.gov.kz/'], ['eGov — штрафы и протоколы', 'Вход по ЭЦП или одноразовому паролю. Можно оплатить онлайн.', 'https://egov.kz/cms/ru/articles/fee_payment'], ['Kaspi.kz — штрафы ПДД', 'В приложении: Платежи → Штрафы. Поиск по ИИН, госномеру авто или БИН.', 'https://guide.kaspi.kz/client/ru/pay/services/services_fine_taxes/q914'], ['Налоговая задолженность', 'Комитет госдоходов, по ИИН или БИН.', 'https://portal.kgd.gov.kz/pages/info-services/info-absence-tax-debt'], ['Долги у судоисполнителей', 'Реестр должников: алименты, кредиты, коммунальные долги, взыскания.', '/proverka-dolgov'], ['Запрет на выезд за границу', 'Госуслуга на gov.kz, нужна ЭЦП или одноразовый пароль.', 'https://www.gov.kz/services/3187?lang=ru']], go: 'Открыть', nb: 'Срок скидки по камерам считается с даты SMS с номера 1414 или заказного письма, по протоколу — со дня его вручения. Праздники учтены по производственному календарю.' },
      kk: { t: 'Айыппұлға 50% жеңілдік: қай күнге дейін', l: 'Әкімшілік айыппұлды, оның ішінде ЖҚЕ бойынша, 7 тәулік ішінде жартылай мөлшерде төлеуге болады. Демалыс және мереке күндері бұл мерзімге кірмейді.', d: '1414 SMS, хат немесе хаттама алынған күн', a: 'Айыппұл сомасы', u: 'Сома немен', ut: 'теңгемен', um: 'АЕК-пен (2027: 4 693 ₸)', last: 'Жеңілдікпен <b>{d}</b> қоса алғанда төлеуге болады', pay: 'Жеңілдікпен: {f} ₸ орнына <b>{h} ₸</b>', left: 'Қалған жұмыс күндері: {n}', gone: 'Жеңілдік мерзімі {d} аяқталды: енді толық соманы төлеу керек.', fut: 'Күн болашақта болмайды.', w: 'Айыппұлға шағымдансаңыз, сондай-ақ жаза тек айыппұл болмаса (құқықтан айыру, қамау және т.б.) жеңілдік қолданылмайды.', h2: 'Айыппұлдар мен қарызды қайдан тексеруге болады', c: [['Qamqor — ЖСН бойынша айыппұлдар', 'ЖСН және куәлік нөмірі бойынша, ЭЦҚ-сыз. Бас прокуратураның сервисі.', 'https://qamqor.gov.kz/'], ['eGov — айыппұлдар мен хаттамалар', 'ЭЦҚ немесе бір реттік құпиясөзбен кіру. Онлайн төлеуге болады.', 'https://egov.kz/cms/kk/articles/fee_payment'], ['Kaspi.kz — ЖҚЕ айыппұлдары', 'Қосымшада: Төлемдер → Айыппұлдар. ЖСН, көлік нөмірі немесе БСН бойынша.', 'https://guide.kaspi.kz/client/ru/pay/services/services_fine_taxes/q914'], ['Салық берешегі', 'Мемлекеттік кірістер комитеті, ЖСН немесе БСН бойынша.', 'https://portal.kgd.gov.kz/pages/info-services/info-absence-tax-debt'], ['Сот орындаушыларындағы қарыздар', 'Борышкерлер тізілімі: алимент, несие, коммуналдық қарыз, өндіріп алу.', '/proverka-dolgov'], ['Шетелге шығуға тыйым', 'gov.kz-тегі мемлекеттік қызмет, ЭЦҚ немесе бір реттік құпиясөз керек.', 'https://www.gov.kz/services/3187?lang=kk']], go: 'Ашу', nb: 'Камера тіркеген айыппұлда мерзім 1414 нөмірінен келген SMS немесе тапсырыс хат күнінен, хаттама бойынша — ол табыс етілген күннен есептеледі. Мерекелер өндірістік күнтізбе бойынша ескерілді.' },
      en: { t: '50% fine discount: last day to pay', l: 'An administrative fine, including a traffic fine, can be paid at half the amount within 7 days. Weekends and public holidays do not count.', d: 'Date of the 1414 SMS, letter or report', a: 'Fine amount', u: 'Amount in', ut: 'tenge', um: 'MCI (2027: 4,693 ₸)', last: 'You can pay with the discount until <b>{d}</b> inclusive', pay: 'With the discount: <b>{h} ₸</b> instead of {f} ₸', left: 'Working days left: {n}', gone: 'The discount ended on {d}: the full amount is now due.', fut: 'The date cannot be in the future.', w: 'The discount does not apply if you appeal the fine, or when the penalty is more than a fine (licence suspension, arrest, etc.).', h2: 'Where to check fines and debts', c: [['Qamqor — fines by IIN', 'By IIN and ID card number, no digital signature needed. Prosecutor General’s service.', 'https://qamqor.gov.kz/'], ['eGov — fines and reports', 'Sign in with a digital signature or one-time password. You can pay online.', 'https://egov.kz/cms/en/articles/fee_payment'], ['Kaspi.kz — traffic fines', 'In the app: Payments → Fines. Search by IIN, plate number or BIN.', 'https://guide.kaspi.kz/client/ru/pay/services/services_fine_taxes/q914'], ['Tax debt', 'State Revenue Committee, by IIN or BIN.', 'https://portal.kgd.gov.kz/pages/info-services/info-absence-tax-debt'], ['Debts with bailiffs', 'Register of debtors: alimony, loans, utility debts, enforcement.', '/proverka-dolgov'], ['Travel ban', 'Public service on gov.kz, needs a digital signature or one-time password.', 'https://www.gov.kz/services/3187?lang=en']], go: 'Open', nb: 'For camera-recorded fines the period runs from the 1414 SMS or the registered letter; for a report, from the day it was handed over. Holidays follow the working calendar.' }
    });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.d}</label><input type="date" data-d value="${ymd(today)}" max="${ymd(today)}"></div><div><label class="tm-f">${S.a}</label><input type="number" data-a min="0" inputmode="decimal" value="10"></div><div><label class="tm-f">${S.u}</label><select data-u><option value="m">${S.um}</option><option value="t">${S.ut}</option></select></div></div><div data-o></div><p class="tm-lead">${S.w}</p>`);
    const run = () => {
      const o = g(b, '[data-o]'), d0 = new Date(g(b, '[data-d]').value + 'T00:00:00');
      if (isNaN(d0)) { o.innerHTML = ''; return; }
      if (d0 > today) { o.innerHTML = `<div class="tm-msg bad">${S.fut}</div>`; return; }
      const end = new Date(d0); let n = 0; while (n < 7) { end.setDate(end.getDate() + 1); if (isWork(end)) n++; }
      let a = val(g(b, '[data-a]')); if (!(a > 0)) a = 0;
      const full = g(b, '[data-u]').value === 'm' ? a * IDX[2027].mrp : a;
      const fd = fdate(end, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'short' });
      let left = 0; for (const x = new Date(today); x <= end; x.setDate(x.getDate() + 1)) if (isWork(x)) left++;
      o.innerHTML = end < today ? `<div class="tm-msg bad">${S.gone.replace('{d}', fd)}</div>` : `<div class="tm-msg ok" style="font-size:17px">${S.last.replace('{d}', fd)}</div>${full ? `<div class="tm-msg">${S.pay.replace('{h}', n0(full / 2)).replace('{f}', n0(full))}</div>` : ''}<div class="tm-msg">${S.left.replace('{n}', left)}</div>`;
    };
    b.querySelectorAll('input,select').forEach(x => (x.oninput = x.onchange = run));
    run();
    const c = box(pane, S.h2, '', `<div class="tm-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px">${S.c.map(([t, d, u]) => `<a class="tm-card" href="${u}"${u[0] === '/' ? '' : ' target="_blank" rel="noopener"'} style="display:block;padding:12px;border:1px solid var(--line,#e5e7eb);border-radius:12px;text-decoration:none;color:inherit"><b>${t}</b><br><span class="tm-lead" style="display:block;margin:4px 0 6px">${d}</span><span style="color:var(--acc,#1d4ed8)">${S.go} ${u[0] === '/' ? '→' : '↗'}</span></a>`).join('')}</div><p class="tm-lead">${S.nb}</p>`);
  };

  /* ---------- ЕНТ ---------- */
  TOOL.ent = pane => {
    const S = pick({
      ru: { t: 'Калькулятор баллов ЕНТ', l: 'Введите баллы по каждому предмету — посчитаем сумму из 140 и проверим пороги для поступления.', h: 'История Казахстана', m: 'Математическая грамотность', r: 'Грамотность чтения', p1: 'Профильный предмет 1', p2: 'Профильный предмет 2', of: 'из', tot: 'Итого', fail: 'Не набран минимум по предмету «{s}»: нужно не меньше {n}. С таким результатом участвовать в конкурсе нельзя.', th: 'Пороговые баллы', ok: 'проходит', no: 'не хватает {n}', g: ['Вузы (кроме национальных)', 'Национальные вузы', 'Здравоохранение', 'Педагогические науки', 'Право', 'Сельское хозяйство и ветеринария'], nb: 'Пороги 2026 года по приказу Миннауки. Проходной балл на грант по конкретной специальности обычно выше порога: смотрите итоги конкурса прошлых лет.' },
      kk: { t: 'ҰБТ балдарының калькуляторы', l: 'Әр пән бойынша балды енгізіңіз — 140-тан жалпы соманы есептеп, түсуге арналған шектерді тексереміз.', h: 'Қазақстан тарихы', m: 'Математикалық сауаттылық', r: 'Оқу сауаттылығы', p1: '1-бейіндік пән', p2: '2-бейіндік пән', of: '/', tot: 'Барлығы', fail: '«{s}» пәні бойынша ең төменгі балл жиналмады: кемінде {n} керек. Мұндай нәтижемен конкурсқа қатысуға болмайды.', th: 'Шекті балдар', ok: 'өтеді', no: '{n} жетпейді', g: ['ЖОО (ұлттықтан басқа)', 'Ұлттық ЖОО', 'Денсаулық сақтау', 'Педагогикалық ғылымдар', 'Құқық', 'Ауыл шаруашылығы және ветеринария'], nb: 'Ғылым министрлігінің бұйрығы бойынша 2026 жылғы шектер. Нақты мамандық бойынша грантқа өту балы әдетте шектен жоғары: өткен жылдардағы конкурс қорытындысын қараңыз.' },
      en: { t: 'UNT (ENT) score calculator', l: 'Enter the score for each subject: we add up the total out of 140 and check the admission thresholds.', h: 'History of Kazakhstan', m: 'Mathematical literacy', r: 'Reading literacy', p1: 'Profile subject 1', p2: 'Profile subject 2', of: 'of', tot: 'Total', fail: 'The minimum for “{s}” is not met: you need at least {n}. With this result you cannot take part in the competition.', th: 'Threshold scores', ok: 'passes', no: '{n} short', g: ['Universities (except national)', 'National universities', 'Healthcare', 'Education (teaching)', 'Law', 'Agriculture and veterinary'], nb: '2026 thresholds set by the Ministry of Science. The grant score for a specific programme is usually higher than the threshold: check past competition results.' }
    });
    const SUB = [['h', 20, 5], ['m', 10, 3], ['r', 10, 3], ['p1', 50, 5], ['p2', 50, 5]];
    const EN = (window.TOOLO_RATES && window.TOOLO_RATES.ent) || {};
    const TH = Array.isArray(EN.th) && EN.th.length === 6 ? EN.th : [50, 65, 70, 75, 75, 50];
    const GR = [[135, 'Международные отношения и дипломатия', 'Халықаралық қатынастар және дипломатия', 'International relations and diplomacy'], [132, 'Переводческое дело', 'Аударма ісі', 'Translation'], [131, 'Подготовка учителей иностранного языка', 'Шетел тілі мұғалімдерін даярлау', 'Foreign language teacher training'], [128, 'Финансы, экономика, банковское и страховое дело', 'Қаржы, экономика, банк және сақтандыру ісі', 'Finance, economics, banking and insurance'], [128, 'Спорт', 'Спорт', 'Sport'], [128, 'Востоковедение', 'Шығыстану', 'Oriental studies'], [127, 'Подготовка учителей казахского языка и литературы', 'Қазақ тілі мен әдебиеті мұғалімдерін даярлау', 'Kazakh language and literature teacher training'], [127, 'Религия и теология', 'Дін және теология', 'Religion and theology'], [127, 'Журналистика и репортёрское дело', 'Журналистика және репортерлік іс', 'Journalism and reporting'], [126, 'Подготовка учителей физической культуры', 'Дене шынықтыру мұғалімдерін даярлау', 'Physical education teacher training'], [126, 'Политология', 'Саясаттану', 'Political science'], [126, 'Аудит и налогообложение', 'Аудит және салық салу', 'Audit and taxation'], [126, 'Право', 'Құқық', 'Law'], [126, 'Туризм', 'Туризм', 'Tourism'], [125, 'Мода, дизайн', 'Сән, дизайн', 'Fashion and design'], [125, 'Тюркология', 'Түркітану', 'Turkic studies'], [125, 'Менеджмент и управление', 'Менеджмент және басқару', 'Management'], [125, 'Связь с общественностью', 'Қоғаммен байланыс', 'Public relations'], [124, 'Аудиовизуальные средства и медиапроизводство', 'Аудиовизуалды құралдар және медиа өндіріс', 'Audiovisual media and production'], [124, 'Филология', 'Филология', 'Philology'], [123, 'Подготовка учителей начальной военной подготовки', 'Алғашқы әскери дайындық мұғалімдерін даярлау', 'Basic military training teacher training'], [123, 'Театральное искусство', 'Театр өнері', 'Theatre arts'], [123, 'Хореография', 'Хореография', 'Choreography'], [122, 'Подготовка учителей художественного труда и черчения', 'Көркем еңбек және сызу мұғалімдерін даярлау', 'Art, crafts and drawing teacher training'], [122, 'Культурология', 'Мәдениеттану', 'Cultural studies'], [122, 'Архитектура', 'Сәулет', 'Architecture'], [122, 'Государственный аудит', 'Мемлекеттік аудит', 'State audit'], [121, 'Подготовка учителей музыки', 'Музыка мұғалімдерін даярлау', 'Music teacher training'], [121, 'Исполнительское искусство', 'Орындаушылық өнер', 'Performing arts'], [121, 'Досуг', 'Бос уақыт', 'Leisure']];
    const GR2 = Array.isArray(EN.gr) && EN.gr.length ? EN.gr : null;
    if (GR2) GR.splice(0, GR.length, ...GR2.slice().sort((a, b) => b[0] - a[0]));
    const GS = pick({ ru: { h: 'Шанс на грант', sel: 'Группа программ', oth: 'Другая группа (IT, медицина, инженерия и др.)', min: 'Самый низкий балл, с которым дали грант в 2026: <b>{n}</b>', hi: 'Хорошие шансы: ваш балл выше прошлогоднего минимума на {d}.', mid: 'Шанс есть: до прошлогоднего минимума не хватает {d}. Конкурс каждый год немного меняется.', lo: 'Шансы малы: до прошлогоднего минимума не хватает {d}. Попробуйте пересдать ЕНТ или рассмотрите соседние группы.', othT: 'В остальных 74 группах из 104 минимальный балл гранта в 2026 году был 120 или ниже. Точные цифры по своей группе смотрите в списке Миннауки.', nb: 'Данные общего конкурса на очное обучение 2026 года (список Миннауки от 7 августа 2026): самый низкий балл среди получивших грант. Сельская квота и отдельные госзаказы не учтены. Это ориентир, а не гарантия.', ent: 'Январское ЕНТ 2027: заявления до 30 декабря 18:00, тестирование с 10 января по 10 февраля. Бесплатное пробное ЕНТ — на сайте НЦТ.', pr: 'Пробное ЕНТ' },
      kk: { h: 'Грантқа мүмкіндік', sel: 'Білім беру бағдарламаларының тобы', oth: 'Басқа топ (IT, медицина, инженерия және т.б.)', min: '2026 жылы грант берілген ең төменгі балл: <b>{n}</b>', hi: 'Мүмкіндігіңіз жоғары: балыңыз өткен жылғы минимумнан {d} балға жоғары.', mid: 'Мүмкіндік бар: өткен жылғы минимумға {d} балл жетпейді. Конкурс жыл сайын сәл өзгереді.', lo: 'Мүмкіндік аз: өткен жылғы минимумға {d} балл жетпейді. ҰБТ-ны қайта тапсырып көріңіз немесе көрші топтарды қарастырыңыз.', othT: '104 топтың қалған 74-інде 2026 жылы гранттың ең төменгі балы 120 немесе одан төмен болды. Өз тобыңыздың нақты санын Ғылым министрлігінің тізімінен қараңыз.', nb: '2026 жылғы күндізгі оқуға жалпы конкурс деректері (Ғылым министрлігінің 2026 жылғы 7 тамыздағы тізімі): грант алғандардың ең төменгі балы. Ауыл квотасы мен жекелеген мемлекеттік тапсырыстар есепке алынбаған. Бұл кепілдік емес, бағдар.', ent: '2027 жылғы қаңтар ҰБТ: өтініштер 30 желтоқсан 18:00-ге дейін, тестілеу 10 қаңтардан 10 ақпанға дейін. Тегін сынақ ҰБТ — ҰТО сайтында.', pr: 'Сынақ ҰБТ' },
      en: { h: 'Grant chances', sel: 'Programme group', oth: 'Another group (IT, medicine, engineering, etc.)', min: 'Lowest score that won a grant in 2026: <b>{n}</b>', hi: 'Good chances: your score is {d} above last year’s minimum.', mid: 'There is a chance: you are {d} short of last year’s minimum. The competition shifts a little every year.', lo: 'Low chances: you are {d} short of last year’s minimum. Consider retaking the UNT or a neighbouring group.', othT: 'In the other 74 of the 104 groups, the lowest grant score in 2026 was 120 or below. Check your group’s exact figure in the Ministry of Science list.', nb: 'General competition, full-time study, 2026 (Ministry of Science list of 7 August 2026): the lowest score among grant winners. The rural quota and some state orders are not included. A guide, not a guarantee.', ent: 'January UNT 2027: applications until 30 December, 18:00; testing from 10 January to 10 February. Free practice UNT on the National Testing Centre website.', pr: 'Practice UNT' } });
    const LI = LG() === 'kk' ? 2 : LG() === 'en' ? 3 : 1;
    if (EN.dates && EN.dates[LG()]) GS.ent = esc(EN.dates[LG()]);
    if (EN.year) { const yy = String(EN.year); ['min', 'othT', 'nb'].forEach(k => { GS[k] = GS[k].replace(/2026/g, yy); }); }
    GS.othT = GS.othT.replace('74', String(Math.max(0, 104 - GR.length))).replace('104', '104');
    const b = box(pane, S.t, S.l, `<div class="tm-row" style="flex-wrap:wrap">${SUB.map(([k, mx]) => `<div style="min-width:140px"><label class="tm-f">${S[k]} (${S.of} ${mx})</label><input data-s="${k}" type="number" min="0" max="${mx}" inputmode="numeric" value="${Math.round(mx * 0.6)}"></div>`).join('')}</div><div data-o></div><h4 style="margin:16px 0 6px">${GS.h}</h4><div class="tm-row"><div style="flex:1;min-width:220px"><label class="tm-f">${GS.sel}</label><select data-gr><option value="-1">${GS.oth}</option>${GR.map((x, i) => `<option value="${i}">${x[LI]} — ${x[0]}</option>`).join('')}</select></div></div><div data-gro></div><p class="tm-lead">${GS.nb}</p><div class="tm-msg">${GS.ent} <a href="https://prob-ent.testcenter.kz/" target="_blank" rel="noopener">${GS.pr} →</a></div>`);
    const run = () => {
      let tot = 0, bad = null;
      SUB.forEach(([k, mx, mn]) => { const el = g(b, `[data-s="${k}"]`); let v = Math.round(val(el)); if (!(v >= 0)) v = 0; if (v > mx) { v = mx; el.value = mx; } tot += v; if (!bad && v < mn) bad = [S[k], mn]; });
      const rows = S.g.map((t, i) => `<tr><td>${t}</td><td class="r">${TH[i]}</td><td class="r">${!bad && tot >= TH[i] ? `<b style="color:var(--ok,#15803d)">✓ ${S.ok}</b>` : `<span style="color:var(--bad,#b91c1c)">${bad ? '—' : S.no.replace('{n}', TH[i] - tot)}</span>`}</td></tr>`).join('');
      g(b, '[data-o]').innerHTML = `<div class="tm-msg ${bad ? 'bad' : 'ok'}" style="font-size:18px">${S.tot}: <b>${tot}</b> / 140</div>${bad ? `<div class="tm-msg bad">${S.fail.replace('{s}', bad[0]).replace('{n}', bad[1])}</div>` : ''}<h4 style="margin:14px 0 6px">${S.th}</h4><table class="tm-tbl">${rows}</table><p class="tm-lead">${S.nb}</p>`;
      const gi = +g(b, '[data-gr]').value, go = g(b, '[data-gro]');
      if (gi < 0) go.innerHTML = `<div class="tm-msg">${GS.othT}</div>`;
      else { const mn = GR[gi][0], d = tot - mn; go.innerHTML = `<div class="tm-msg">${GS.min.replace('{n}', mn)}</div><div class="tm-msg ${bad ? 'bad' : d >= 0 ? 'ok' : d >= -5 ? '' : 'bad'}">${bad ? S.fail.replace('{s}', bad[0]).replace('{n}', bad[1]) : d >= 0 ? GS.hi.replace('{d}', d) : d >= -5 ? GS.mid.replace('{d}', -d) : GS.lo.replace('{d}', -d)}</div>`; }
    };
    g(b, '[data-gr]').onchange = run;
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
    for (const key of Object.keys(S)) if (typeof S[key] === 'string') S[key] = S[key].replace(/(ОПВ|МЗЖ|OPV) 10%/, `$1 ${cv('opv', 10)}%`).replace(/(СО|ӘА|Social contributions) 5%/, `$1 ${cv('so', 5)}%`).replace(/5% (от|of) 1,4/, `${cv('vosmsIp', 5)}% $1 ${String(cv('vosmsIpBase', 1.4)).replace('.', ',')}`).replace(/1,4 ЕТЖ-дан 5%/, `${String(cv('vosmsIpBase', 1.4)).replace('.', ',')} ЕТЖ-дан ${cv('vosmsIp', 5)}%`).replace(/Базовая 4%|Базалық 4%|Base 4%/, m => m.replace('4', cv('ip910', 4)));
    const b = box(pane, S.t, S.l, `<div class="tm-row">${ySel(S.y)}<div><label class="tm-f">${S.inc}</label><input data-i inputmode="decimal" value="6000000"></div></div>
      <div class="tm-row"><div><label class="tm-f">${S.rate}</label><select data-r><option value="${cv('ip910', 4)}">${S.base}</option>${[2, 3, 5, 6].filter(r => r !== cv('ip910', 4)).map(r => `<option value="${r}">${r}% — ${S.loc}</option>`).join('')}</select></div><div><label class="tm-f">${S.dec}</label><input data-d inputmode="decimal" placeholder="1 МЗП"></div></div><div data-o></div><p class="tm-lead">${S.nb}</p>`);
    const run = () => {
      const P = IDX[g(b, '[data-y]').value], inc = Math.max(0, val(g(b, '[data-i]')) || 0), r = +g(b, '[data-r]').value / 100;
      let dec = val(g(b, '[data-d]')), note = '';
      if (!(dec >= P.mzp)) { if (dec > 0) note = `<div class="tm-msg warn">${S.min.replace('{s}', tg(P.mzp))}</div>`; dec = P.mzp; }
      dec = Math.min(dec, cv('opvMax', 50) * P.mzp);
      const tax = inc * r, opv = dec * cv('opv', 10) / 100, opvr = dec * P.opvr, so = Math.min(dec, cv('soMax', 7) * P.mzp) * cv('so', 5) / 100, vos = cv('vosmsIpBase', 1.4) * P.mzp * cv('vosmsIp', 5) / 100, soc = opv + opvr + so + vos;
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
      const opv = gross * cv('opv', 10) / 100, vos = gross * cv('vosms', 2) / 100, ipn = (gross - opv - vos) * cv('ipn', 10) / 100;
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
      const P = IDX[g(b, '[data-y]').value], cap = cv('decCap', 7) * P.mzp, days = +g(b, '[data-t]').value, ch = +g(b, '[data-c]').value;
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

  /* ---------- QR-код: свой кодировщик (байтовый режим, уровень коррекции M, версии 1–15) ---------- */
  const QRV = [null,
    [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44],
    [30, 1, 50, 4, 51], [22, 6, 36, 2, 37], [22, 8, 37, 1, 38], [24, 4, 40, 5, 41], [24, 5, 41, 5, 42]];
  const QRA = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
  const GX = new Array(512), GL = new Array(256);
  (() => { let x = 1; for (let i = 0; i < 255; i++) { GX[i] = x; GL[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) GX[i] = GX[i - 255]; })();
  const gmul = (a, b) => (a && b ? GX[GL[a] + GL[b]] : 0);
  const rsGen = n => { let p = [1]; for (let i = 0; i < n; i++) { const q = new Array(p.length + 1).fill(0); p.forEach((c, j) => { q[j] ^= c; q[j + 1] ^= gmul(c, GX[i]); }); p = q; } return p; };
  const rsEnc = (data, n) => { const g = rsGen(n), r = data.concat(new Array(n).fill(0)); for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) for (let j = 0; j < g.length; j++) r[i + j] ^= gmul(g[j], c); } return r.slice(data.length); };
  const bch = (v, poly, bits) => { let r = v << bits; const top = 31 - Math.clz32(poly); while (31 - Math.clz32(r) >= top && r) r ^= poly << (31 - Math.clz32(r) - top); return (v << bits) | r; };
  T.qrMatrix = text => {
    const bytes = [...new TextEncoder().encode(text)];
    let ver = 1;
    for (; ver <= 15; ver++) { const [, b1, d1, b2, d2] = QRV[ver]; if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= (b1 * d1 + b2 * d2) * 8) break; }
    if (ver > 15) return null;
    const [ec, b1, d1, b2, d2] = QRV[ver], cap = b1 * d1 + b2 * d2;
    const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const dat = []; for (let i = 0; i < bits.length; i += 8) dat.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; dat.length < cap; p++) dat.push(p % 2 ? 0x11 : 0xec);
    const blocks = []; let k = 0;
    for (let i = 0; i < b1 + b2; i++) { const n = i < b1 ? d1 : d2; const d = dat.slice(k, k + n); k += n; blocks.push([d, rsEnc(d, ec)]); }
    const seq = []; const mx = Math.max(d1, d2);
    for (let i = 0; i < mx; i++) blocks.forEach(([d]) => i < d.length && seq.push(d[i]));
    for (let i = 0; i < ec; i++) blocks.forEach(([, e]) => seq.push(e[i]));
    const N = ver * 4 + 17, M = [...Array(N)].map(() => new Array(N).fill(null));
    const fn = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = v ? 3 : 2; };
    const finder = (r, c) => { for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) fn(r + i, c + j, i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4))); };
    finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
    for (let i = 8; i < N - 8; i++) { fn(6, i, i % 2 === 0); fn(i, 6, i % 2 === 0); }
    const A = QRA[ver];
    const L = A.length - 1;
    A.forEach((r, ri) => A.forEach((c, ci) => { if ((ri === 0 && ci === 0) || (ri === 0 && ci === L) || (ri === L && ci === 0)) return; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) fn(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1); }));
    for (let i = 0; i < 9; i++) { if (M[8][i] === null) M[8][i] = 2; if (M[i][8] === null) M[i][8] = 2; }
    for (let i = 0; i < 8; i++) { M[8][N - 1 - i] = 2; M[N - 1 - i][8] = 2; }
    fn(N - 8, 8, 1);
    if (ver >= 7) { const v = bch(ver, 0x1f25, 12); for (let i = 0; i < 18; i++) { const bit = (v >> i) & 1, a = Math.floor(i / 3), b = N - 11 + (i % 3); fn(a, b, bit); fn(b, a, bit); } }
    const dbits = []; seq.forEach(b => { for (let i = 7; i >= 0; i--) dbits.push((b >> i) & 1); });
    let bi = 0;
    for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let t = 0; t < N; t++) { const up = ((N - 1 - c) >> 1) % 2 === 0, r = up ? N - 1 - t : t; for (let d = 0; d < 2; d++) { const cc = c - d; if (M[r][cc] === null) M[r][cc] = bi < dbits.length ? dbits[bi++] : 0; } } }
    const MASKS = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0, (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
    const build = m => {
      const R = M.map((row, r) => row.map((v, c) => (v === 2 || v === 3 ? v - 2 : v ^ (MASKS[m](r, c) ? 1 : 0))));
      const f = bch((0 << 3) | m, 0x537, 10) ^ 0x5412;
      const fb = i => (f >> i) & 1;
      for (let i = 0; i < 6; i++) R[i][8] = fb(i);
      R[7][8] = fb(6); R[8][8] = fb(7); R[8][7] = fb(8);
      for (let i = 9; i < 15; i++) R[8][14 - i] = fb(i);
      for (let i = 0; i < 8; i++) R[8][N - 1 - i] = fb(i);
      for (let i = 8; i < 15; i++) R[N - 15 + i][8] = fb(i);
      R[N - 8][8] = 1;
      return R;
    };
    const penalty = R => {
      let p = 0;
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) { let run = 1; for (let j = 1; j < N; j++) { const a = pass ? R[j][i] : R[i][j], b = pass ? R[j - 1][i] : R[i][j - 1]; if (a === b) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const v = R[i][j]; if (v === R[i + 1][j] && v === R[i][j + 1] && v === R[i + 1][j + 1]) p += 3; }
      const pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = pat.slice().reverse();
      for (let i = 0; i < N; i++) for (let j = 0; j <= N - 11; j++) for (const P of [pat, pat2]) { let h = true, v = true; for (let k = 0; k < 11; k++) { if (R[i][j + k] !== P[k]) h = false; if (R[j + k][i] !== P[k]) v = false; } if (h) p += 40; if (v) p += 40; }
      let dark = 0; R.forEach(row => row.forEach(v => (dark += v)));
      p += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
      return p;
    };
    let best = null, bp = Infinity;
    for (let m = 0; m < 8; m++) { const R = build(m), p = penalty(R); if (p < bp) { bp = p; best = R; } }
    return best;
  };
  const qrSvg = (R, px = 8, fg = '#000', bg = '#fff') => { const N = R.length, q = 4, S = (N + q * 2); let d = ''; R.forEach((row, r) => row.forEach((v, c) => { if (v) d += `M${c + q} ${r + q}h1v1h-1z`; })); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S * px}" height="${S * px}" shape-rendering="crispEdges"><rect width="${S}" height="${S}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`; };
  T.qrSvg = qrSvg;

  /* ---------- Генератор QR-кода ---------- */
  TOOL.qr = pane => {
    const S = pick({
      ru: { t: 'Генератор QR-кода', l: 'Ссылка, текст, Wi-Fi, телефон, WhatsApp или визитка — QR-код создаётся прямо в браузере, без отправки данных.', k: 'Что закодировать', u: 'Ссылка', tx: 'Текст', wf: 'Wi-Fi', ph: 'Телефон', wa: 'WhatsApp', vc: 'Визитка', url: 'Адрес сайта', txt: 'Текст', ssid: 'Имя сети (SSID)', pw: 'Пароль', enc: 'Защита', open: 'Без пароля', tel: 'Номер телефона', msg: 'Сообщение (необязательно)', nm: 'Имя и фамилия', org: 'Компания', mail: 'E-mail', col: 'Цвет', png: 'Скачать PNG', svg: 'Скачать SVG', long: 'Слишком много текста для одного QR-кода — сократите.', empty: 'Заполните поле, чтобы получить QR-код.' },
      kk: { t: 'QR-код генераторы', l: 'Сілтеме, мәтін, Wi-Fi, телефон, WhatsApp немесе визитка — QR-код деректерді жібермей, тікелей браузерде жасалады.', k: 'Не кодтау керек', u: 'Сілтеме', tx: 'Мәтін', wf: 'Wi-Fi', ph: 'Телефон', wa: 'WhatsApp', vc: 'Визитка', url: 'Сайт мекенжайы', txt: 'Мәтін', ssid: 'Желі атауы (SSID)', pw: 'Құпиясөз', enc: 'Қорғау', open: 'Құпиясөзсіз', tel: 'Телефон нөмірі', msg: 'Хабарлама (міндетті емес)', nm: 'Аты-жөні', org: 'Компания', mail: 'E-mail', col: 'Түсі', png: 'PNG жүктеу', svg: 'SVG жүктеу', long: 'Бір QR-код үшін мәтін тым көп — қысқартыңыз.', empty: 'QR-код алу үшін жолды толтырыңыз.' },
      en: { t: 'QR code generator', l: 'A link, text, Wi-Fi, phone, WhatsApp or business card — the QR code is made right in the browser, no data is sent.', k: 'What to encode', u: 'Link', tx: 'Text', wf: 'Wi-Fi', ph: 'Phone', wa: 'WhatsApp', vc: 'Business card', url: 'Website address', txt: 'Text', ssid: 'Network name (SSID)', pw: 'Password', enc: 'Security', open: 'No password', tel: 'Phone number', msg: 'Message (optional)', nm: 'Full name', org: 'Company', mail: 'E-mail', col: 'Colour', png: 'Download PNG', svg: 'Download SVG', long: 'Too much text for one QR code — shorten it.', empty: 'Fill in the field to get a QR code.' }
    });
    const F = { u: [['a', S.url, 'https://']], tx: [['a', S.txt, '']], wf: [['a', S.ssid, ''], ['b', S.pw, '']], ph: [['a', S.tel, '+7 7']], wa: [['a', S.tel, '+7 7'], ['b', S.msg, '']], vc: [['a', S.nm, ''], ['b', S.tel, '+7 7'], ['c', S.mail, ''], ['d', S.org, '']] };
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.k}</label><select data-k>${Object.keys(F).map(k => `<option value="${k}">${S[k]}</option>`).join('')}</select></div><div><label class="tm-f">${S.col}</label><input type="color" data-col value="#0b1220" style="height:44px;padding:4px"></div></div><div data-f></div><div data-o style="text-align:center;margin-top:12px"></div>`);
    const esc2 = s => s.replace(/([\\;,:"])/g, '\\$1');
    const fields = () => { const k = g(b, '[data-k]').value; g(b, '[data-f]').innerHTML = F[k].map(([n, lab, ph]) => `<label class="tm-f">${lab}</label>${k === 'tx' ? `<textarea data-v="${n}" rows="3"></textarea>` : `<input data-v="${n}" placeholder="${ph}">`}`).join('') + (k === 'wf' ? `<label class="tm-f">${S.enc}</label><select data-v="e"><option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option><option value="nopass">${S.open}</option></select>` : ''); g(b, '[data-f]').querySelectorAll('[data-v]').forEach(x => (x.oninput = x.onchange = run)); run(); };
    const v = n => { const el = g(b, `[data-v="${n}"]`); return el ? el.value.trim() : ''; };
    const text = () => {
      const k = g(b, '[data-k]').value, dig = s => s.replace(/[^\d+]/g, '');
      if (k === 'u') return v('a') && v('a') !== 'https://' ? (/^[a-z]+:/i.test(v('a')) ? v('a') : 'https://' + v('a')) : '';
      if (k === 'tx') return v('a');
      if (k === 'wf') return v('a') ? `WIFI:T:${v('e')};S:${esc2(v('a'))};${v('e') === 'nopass' ? '' : 'P:' + esc2(v('b')) + ';'};` : '';
      if (k === 'ph') return dig(v('a')).length > 4 ? 'tel:' + dig(v('a')) : '';
      if (k === 'wa') return dig(v('a')).length > 4 ? 'https://wa.me/' + dig(v('a')).replace('+', '') + (v('b') ? '?text=' + encodeURIComponent(v('b')) : '') : '';
      if (k === 'vc') return v('a') ? `BEGIN:VCARD\nVERSION:3.0\nFN:${v('a')}\n${v('b') ? 'TEL:' + dig(v('b')) + '\n' : ''}${v('c') ? 'EMAIL:' + v('c') + '\n' : ''}${v('d') ? 'ORG:' + v('d') + '\n' : ''}END:VCARD` : '';
      return '';
    };
    let svg = '';
    const run = () => {
      const o = g(b, '[data-o]'), t = text();
      if (!t) { o.innerHTML = `<p class="tm-lead">${S.empty}</p>`; return; }
      const R = T.qrMatrix(t);
      if (!R) { T.msg(o, S.long, 'bad'); return; }
      svg = qrSvg(R, 8, g(b, '[data-col]').value);
      o.innerHTML = `<div style="display:inline-block;max-width:280px;width:100%">${svg.replace(/width="\d+" height="\d+"/, 'width="100%" height="auto"')}</div><div class="tm-btns" style="justify-content:center"><button type="button" class="tm-btn" data-png>${S.png}</button><button type="button" class="tm-btn alt" data-svg>${S.svg}</button></div>`;
      g(o, '[data-svg]').onclick = () => dl(new Blob([svg], { type: 'image/svg+xml' }), 'qr-toolo.svg');
      g(o, '[data-png]').onclick = () => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(img, 0, 0, 1024, 1024); c.toBlob(bl => dl(bl, 'qr-toolo.png')); }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };
    };
    const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
    g(b, '[data-k]').onchange = fields; g(b, '[data-col]').oninput = run;
    fields();
  };

  /* ---------- Проверка VIN ---------- */
  const WMI = { JT: 'Toyota', JTH: 'Lexus', JTJ: 'Lexus', JN: 'Nissan', JHM: 'Honda', JMB: 'Mitsubishi', JF: 'Subaru', JM: 'Mazda', KMH: 'Hyundai', KNA: 'Kia', KNE: 'Kia', KND: 'Kia', KL: 'Chevrolet / Daewoo', LS5: 'Changan', LGW: 'Haval / Great Wall', LVV: 'Chery', L6T: 'Geely', LB3: 'Geely', LJ1: 'JAC', LRW: 'Tesla (Китай)', LSV: 'Volkswagen (Китай)', LFV: 'FAW-Volkswagen', LVS: 'Ford (Китай)', XTA: 'Lada', XW8: 'Volkswagen (Россия)', Z94: 'Hyundai / Kia (Россия)', X4X: 'BMW (Россия)', XUU: 'Chevrolet (Россия)', Y6D: 'ЗАЗ', WVW: 'Volkswagen', WV1: 'Volkswagen', WV2: 'Volkswagen', WBA: 'BMW', WBS: 'BMW M', WDB: 'Mercedes-Benz', WDD: 'Mercedes-Benz', W1K: 'Mercedes-Benz', W1N: 'Mercedes-Benz', WAU: 'Audi', WP0: 'Porsche', WF0: 'Ford (Германия)', W0L: 'Opel', TMB: 'Škoda', VF1: 'Renault', VF3: 'Peugeot', VF7: 'Citroën', VSS: 'SEAT', ZFA: 'Fiat', SAL: 'Land Rover', SAJ: 'Jaguar', YV1: 'Volvo', '1FA': 'Ford', '1HG': 'Honda (США)', '19X': 'Honda (США)', '2HG': 'Honda (Канада)', '3VW': 'Volkswagen (Мексика)', 'MR0': 'Toyota (Таиланд)', 'MAL': 'Hyundai (Индия)', 'NMT': 'Toyota (Турция)', 'XWE': 'Kia (Россия)', 'X7L': 'Renault (Россия)', 'Y4F': 'Ford (Беларусь)', 'VR3': 'Peugeot', '1FM': 'Ford', '1G1': 'Chevrolet', '1GN': 'Chevrolet', '2T1': 'Toyota (Канада)', '4T1': 'Toyota (США)', '5YJ': 'Tesla', '5XY': 'Kia (США)', '5NP': 'Hyundai (США)', '7SA': 'Tesla' };
  const REG = c => /[A-H]/.test(c) ? 'Африка' : /[J-R]/.test(c) ? 'Азия' : /[S-Z]/.test(c) ? 'Европа' : /[1-5]/.test(c) ? 'Северная Америка' : /[67]/.test(c) ? 'Океания' : /[89]/.test(c) ? 'Южная Америка' : '—';
  const CTRY = { J: 'Япония', K: 'Южная Корея', L: 'Китай', M: 'Индия / Таиланд', S: 'Великобритания', T: 'Чехия / Швейцария', V: 'Франция / Испания', W: 'Германия', X: 'Россия / СНГ', Y: 'Швеция / Финляндия', Z: 'Италия', 1: 'США', 4: 'США', 5: 'США', 2: 'Канада', 3: 'Мексика' };
  const GEO = {
    en: { 'Африка': 'Africa', 'Азия': 'Asia', 'Европа': 'Europe', 'Северная Америка': 'North America', 'Океания': 'Oceania', 'Южная Америка': 'South America', 'Япония': 'Japan', 'Южная Корея': 'South Korea', 'Китай': 'China', 'Индия / Таиланд': 'India / Thailand', 'Великобритания': 'United Kingdom', 'Чехия / Швейцария': 'Czechia / Switzerland', 'Франция / Испания': 'France / Spain', 'Германия': 'Germany', 'Россия / СНГ': 'Russia / CIS', 'Швеция / Финляндия': 'Sweden / Finland', 'Италия': 'Italy', 'США': 'USA', 'Канада': 'Canada', 'Мексика': 'Mexico', 'Россия': 'Russia', 'ЗАЗ': 'ZAZ', 'Таиланд': 'Thailand', 'Индия': 'India', 'Турция': 'Turkey', 'Беларусь': 'Belarus' },
    kk: { 'Африка': 'Африка', 'Азия': 'Азия', 'Европа': 'Еуропа', 'Северная Америка': 'Солтүстік Америка', 'Океания': 'Мұхиттық аймақ', 'Южная Америка': 'Оңтүстік Америка', 'Япония': 'Жапония', 'Южная Корея': 'Оңтүстік Корея', 'Китай': 'Қытай', 'Индия / Таиланд': 'Үндістан / Таиланд', 'Великобритания': 'Ұлыбритания', 'Чехия / Швейцария': 'Чехия / Швейцария', 'Франция / Испания': 'Франция / Испания', 'Германия': 'Германия', 'Россия / СНГ': 'Ресей / ТМД', 'Швеция / Финляндия': 'Швеция / Финляндия', 'Италия': 'Италия', 'США': 'АҚШ', 'Канада': 'Канада', 'Мексика': 'Мексика', 'Россия': 'Ресей', 'ЗАЗ': 'ЗАЗ', 'Таиланд': 'Таиланд', 'Индия': 'Үндістан', 'Турция': 'Түркия', 'Беларусь': 'Беларусь' }
  };
  const geo = s => { const m = GEO[LG()]; return m ? s.replace(/[А-ЯЁа-яё][А-ЯЁа-яё /]*[А-ЯЁа-яё]|ЗАЗ/g, w => m[w] || w) : s; };
  TOOL.vin = pane => {
    const S = pick({
      ru: { t: 'Проверка и расшифровка VIN', l: 'Введите 17 символов VIN — проверим формат и контрольную цифру и расшифруем страну, марку и год выпуска.', ph: 'Например: JTDBR32E720123456', bad: 'VIN — ровно 17 символов: латинские буквы и цифры, без I, O и Q.', ok: 'Формат VIN правильный.', ck: 'Контрольная цифра (9-й символ)', ckok: 'совпадает', ckno: 'не совпадает: должна быть {c}. Для машин из Северной Америки это признак ошибки или подделки; у европейских и азиатских машин контрольная цифра часто не используется.', reg: 'Регион', ctry: 'Страна', mk: 'Производитель', yr: 'Модельный год', unk: 'нет в нашем списке', plant: 'Завод (11-й символ)', ser: 'Серийный номер', off: 'Официальные проверки', fines: 'Штрафы и сведения о машине — на egov.kz по госномеру или ИИН', pledge: 'Залог — реестр залогов движимого имущества', nb: 'Расшифровка по открытому стандарту ISO 3779. Историю ДТП и пробега по VIN бесплатно и официально в Казахстане не узнать — проверяйте машину на СТО.' },
      kk: { t: 'VIN тексеру және таратып оқу', l: '17 таңбалы VIN енгізіңіз — пішімі мен бақылау цифрын тексеріп, елін, маркасын және шығарылған жылын анықтаймыз.', ph: 'Мысалы: JTDBR32E720123456', bad: 'VIN — дәл 17 таңба: латын әріптері мен цифрлар, I, O және Q жоқ.', ok: 'VIN пішімі дұрыс.', ck: 'Бақылау цифры (9-таңба)', ckok: 'сәйкес келеді', ckno: 'сәйкес келмейді: {c} болуы керек. Солтүстік Америкадан келген көліктер үшін бұл қате немесе жалғандық белгісі; еуропалық және азиялық көліктерде бақылау цифры жиі қолданылмайды.', reg: 'Өңір', ctry: 'Ел', mk: 'Өндіруші', yr: 'Модель жылы', unk: 'біздің тізімде жоқ', plant: 'Зауыт (11-таңба)', ser: 'Сериялық нөмір', off: 'Ресми тексерулер', fines: 'Айыппұлдар мен көлік туралы мәліметтер — egov.kz-те мемлекеттік нөмір немесе ЖСН бойынша', pledge: 'Кепіл — жылжымалы мүлік кепілінің тізілімі', nb: 'ISO 3779 ашық стандарты бойынша таратып оқу. Қазақстанда VIN бойынша жол-көлік оқиғалары мен жүріс тарихын тегін әрі ресми білу мүмкін емес — көлікті СТО-да тексеріңіз.' },
      en: { t: 'VIN check and decoder', l: 'Enter the 17-character VIN: we check the format and the check digit and decode the country, make and model year.', ph: 'For example: JTDBR32E720123456', bad: 'A VIN is exactly 17 characters: Latin letters and digits, without I, O and Q.', ok: 'The VIN format is correct.', ck: 'Check digit (9th character)', ckok: 'matches', ckno: 'does not match: it should be {c}. For North American cars this signals an error or a forgery; European and Asian cars often do not use the check digit.', reg: 'Region', ctry: 'Country', mk: 'Manufacturer', yr: 'Model year', unk: 'not in our list', plant: 'Plant (11th character)', ser: 'Serial number', off: 'Official checks', fines: 'Fines and vehicle data — on egov.kz by plate number or IIN', pledge: 'Pledges — the movable property pledge register', nb: 'Decoded under the open ISO 3779 standard. In Kazakhstan there is no free official way to get accident and mileage history by VIN — have the car checked at a service station.' }
    });
    const b = box(pane, S.t, S.l, `<input data-v placeholder="${S.ph}" maxlength="20" style="text-transform:uppercase;letter-spacing:1px"><div data-o></div>`);
    const TV = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 }, WT = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
    const YC = 'ABCDEFGHJKLMNPRSTVWXY123456789';
    const run = () => {
      const o = g(b, '[data-o]'), s = g(b, '[data-v]').value.toUpperCase().replace(/[\s-]/g, '');
      if (!s) { o.innerHTML = ''; return; }
      if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(s)) { T.msg(o, S.bad, 'bad'); return; }
      const sum = [...s].reduce((a, c, i) => a + (/\d/.test(c) ? +c : TV[c]) * WT[i], 0), cd = sum % 11 === 10 ? 'X' : String(sum % 11);
      const mk = WMI[s.slice(0, 3)] || WMI[s.slice(0, 2)] || S.unk;
      const yi = YC.indexOf(s[9]);
      const yrs = yi < 0 ? '—' : [1980 + yi, 2010 + yi].filter(y => y <= new Date().getFullYear() + 1).join(' / ');
      o.innerHTML = `<div class="tm-msg ok">${S.ok}</div>` + tbl([[S.reg, geo(REG(s[0]))], [S.ctry, geo(CTRY[s[0]] || '—')], [S.mk, esc(geo(mk))], [S.yr, yrs], [S.plant, s[10]], [S.ser, s.slice(11)], [S.ck, s[8] === cd ? '✓ ' + S.ckok : '⚠️ ' + S.ckno.replace('{c}', cd)]]) +
        `<h4 style="margin:12px 0 6px">${S.off}</h4><div class="tm-btns"><a class="tm-btn alt sm" href="https://egov.kz/cms/ru" target="_blank" rel="noopener">${S.fines} ↗</a><a class="tm-btn alt sm" href="https://www.gov.kz/" target="_blank" rel="noopener">${S.pledge} ↗</a></div><p class="tm-lead">${S.nb}</p>`;
    };
    g(b, '[data-v]').oninput = run;
  };

  /* ---------- Налог на транспорт, утильсбор и регистрация ---------- */
  TOOL.auto = pane => {
    const S = pick({
      ru: { mrpL: 'МРП', t: 'Налог на транспорт и платежи за авто', l: 'Налог на легковой автомобиль за год, утильсбор и сбор за первичную регистрацию. По МРП выбранного года.', y: 'Год', vol: 'Объём двигателя, см³', el: 'Электромобиль', age: 'Возраст машины, лет', tax: 'Налог на транспорт за год', coef: 'с учётом возраста × {k}', util: 'Утилизационный сбор (если машину ввозят впервые)', reg: 'Сбор за первичную регистрацию в РК (ввезённая машина)', cust: 'Сбор за таможенное оформление (при ввозе из-за ЕАЭС)', when: 'Налог за год платится до 1 апреля следующего года.', nb: 'Ставки — по Налоговому кодексу и правилам утилизационного платежа; таможенную пошлину при ввозе из-за ЕАЭС калькулятор не считает. Льготы (инвалидность, многодетность и др.) уменьшают налог — уточните на egov.kz.' },
      kk: { mrpL: 'АЕК', t: 'Көлік салығы және авто төлемдері', l: 'Жеңіл автокөлікке жылдық салық, кәдеге жарату алымы және алғашқы тіркеу алымы. Таңдалған жылдың АЕК-і бойынша.', y: 'Жыл', vol: 'Қозғалтқыш көлемі, см³', el: 'Электромобиль', age: 'Көліктің жасы, жыл', tax: 'Жылдық көлік салығы', coef: 'жасын ескере отырып × {k}', util: 'Кәдеге жарату алымы (көлік алғаш әкелінсе)', reg: 'ҚР-да алғашқы тіркеу алымы (әкелінген көлік)', cust: 'Кедендік ресімдеу алымы (ЕАЭО-дан тыс әкелгенде)', when: 'Жылдық салық келесі жылдың 1 сәуіріне дейін төленеді.', nb: 'Мөлшерлемелер Салық кодексі мен кәдеге жарату төлемі ережелері бойынша; ЕАЭО-дан тыс әкелу кезіндегі кедендік бажды калькулятор есептемейді. Жеңілдіктер салықты азайтады — egov.kz-тен нақтылаңыз.' },
      en: { mrpL: 'MCI', t: 'Vehicle tax and car fees', l: 'Annual tax on a passenger car, the recycling fee and the first registration fee, at the MCI of the selected year.', y: 'Year', vol: 'Engine size, cm³', el: 'Electric car', age: 'Car age, years', tax: 'Vehicle tax for the year', coef: 'age-adjusted × {k}', util: 'Recycling fee (if the car is imported for the first time)', reg: 'First registration fee in Kazakhstan (imported car)', cust: 'Customs clearance fee (import from outside the EAEU)', when: 'The annual tax is paid by 1 April of the following year.', nb: 'Rates follow the Tax Code and the recycling fee rules; customs duty on imports from outside the EAEU is not calculated. Benefits (disability, large families, etc.) reduce the tax — check on egov.kz.' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row">${ySel(S.y)}<div><label class="tm-f">${S.vol}</label><input data-v type="number" inputmode="numeric" value="1600"></div><div><label class="tm-f">${S.age}</label><input data-a type="number" inputmode="numeric" value="5"></div></div><label class="tm-chk"><input type="checkbox" data-e> ${S.el}</label><div data-o></div><p class="tm-lead">${S.nb}</p>`);
    const run = () => {
      const P = IDX[g(b, '[data-y]').value], v = Math.max(0, val(g(b, '[data-v]')) || 0), age = Math.max(0, val(g(b, '[data-a]')) || 0), el = g(b, '[data-e]').checked;
      const m = el ? 0 : v <= 1100 ? 1 : v <= 1500 ? 2 : v <= 2000 ? 3 : v <= 2500 ? 6 : v <= 3000 ? 9 : v <= 4000 ? 15 : 117;
      const k = age > 20 ? 0.5 : age >= 10 ? 0.7 : 1;
      const tax = m * P.mrp * k;
      const uc = el ? 0 : v <= 1000 ? 1.5 : v <= 2000 ? 3.5 : v <= 3000 ? 5 : 11.5;
      const reg = (age < 2 ? 0.25 : age < 3 ? 50 : 500) * P.mrp;
      g(b, '[data-o]').innerHTML = tbl([[`${S.tax} — ${m} ${S.mrpL}${k < 1 ? ' ' + S.coef.replace('{k}', k) : ''}`, tg(tax), 1], [`${S.util} — 50 ${S.mrpL} × ${n0(uc, 1)}`, tg(50 * P.mrp * uc)], [S.reg, tg(reg)], [S.cust + ' — 6 ' + S.mrpL, tg(6 * P.mrp)]]) + `<p class="tm-lead">${S.when}</p>`;
    };
    b.querySelectorAll('input,select').forEach(x => (x.oninput = x.onchange = run));
    run();
  };

  /* ---------- Алименты ---------- */
  TOOL.alim = pane => {
    const S = pick({
      ru: { t: 'Калькулятор алиментов', l: 'По Кодексу РК о браке и семье: доля от дохода или твёрдая сумма в МРП.', inc: 'Доход плательщика в месяц после налогов, ₸', ch: 'Детей', mode: 'Как назначены', share: 'Доля от дохода', fix: 'Твёрдая сумма', mrp: 'Сумма в МРП в месяц', y: 'Год', res: 'Алименты в месяц', per: 'на одного ребёнка', yr: 'за год', left: 'Остаётся плательщику', nb: 'Суд может уменьшить или увеличить долю с учётом положения сторон. Алименты удерживаются из дохода после ИПН и ОПВ. Долг по алиментам взыскивают судебные исполнители.' },
      kk: { t: 'Алимент калькуляторы', l: 'ҚР Неке және отбасы туралы кодексі бойынша: табыстан үлес немесе АЕК-пен тұрақты сома.', inc: 'Төлеушінің салықтан кейінгі айлық табысы, ₸', ch: 'Балалар', mode: 'Қалай тағайындалған', share: 'Табыстан үлес', fix: 'Тұрақты сома', mrp: 'Айына АЕК-пен сома', y: 'Жыл', res: 'Айына алимент', per: 'бір балаға', yr: 'жылына', left: 'Төлеушіде қалады', nb: 'Сот тараптардың жағдайын ескеріп, үлесті азайтуы немесе көбейтуі мүмкін. Алимент ЖТС пен МЗЖ-дан кейінгі табыстан ұсталады. Алимент бойынша берешекті сот орындаушылары өндіреді.' },
      en: { t: 'Child support (alimony) calculator', l: 'Under the Kazakhstan Marriage and Family Code: a share of income or a fixed amount in MCI.', inc: 'Payer’s monthly income after tax, ₸', ch: 'Children', mode: 'How it is set', share: 'Share of income', fix: 'Fixed amount', mrp: 'Amount in MCI per month', y: 'Year', res: 'Child support per month', per: 'per child', yr: 'per year', left: 'Left to the payer', nb: 'A court may reduce or increase the share depending on the parties’ circumstances. Support is deducted from income after income tax and OPV. Arrears are collected by bailiffs.' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.mode}</label><select data-m><option value="s">${S.share}</option><option value="f">${S.fix}</option></select></div><div><label class="tm-f">${S.ch}</label><select data-c><option>1</option><option>2</option><option value="3">3+</option></select></div></div>
      <div class="tm-row" data-ps><div><label class="tm-f">${S.inc}</label><input data-i inputmode="decimal" value="300000"></div></div><div class="tm-row" data-pf style="display:none">${ySel(S.y)}<div><label class="tm-f">${S.mrp}</label><input data-k inputmode="decimal" value="10"></div></div><div data-o></div><p class="tm-lead">${S.nb}</p>`);
    const run = () => {
      const fix = g(b, '[data-m]').value === 'f', c = +g(b, '[data-c]').value;
      g(b, '[data-ps]').style.display = fix ? 'none' : ''; g(b, '[data-pf]').style.display = fix ? '' : 'none';
      let a, rows;
      if (fix) { a = (val(g(b, '[data-k]')) || 0) * IDX[g(b, '[data-y]').value].mrp; rows = [[S.res, tg(a), 1], [S.yr, tg(a * 12)]]; }
      else { const inc = Math.max(0, val(g(b, '[data-i]')) || 0), f = c === 1 ? 1 / 4 : c === 2 ? 1 / 3 : 1 / 2; a = inc * f; rows = [[`${S.res} (${c === 1 ? '1/4' : c === 2 ? '1/3' : '1/2'})`, tg(a), 1], [S.per, tg(a / c)], [S.yr, tg(a * 12)], [S.left, tg(inc - a)]]; }
      g(b, '[data-o]').innerHTML = tbl(rows);
    };
    b.querySelectorAll('input,select').forEach(x => (x.oninput = x.onchange = run));
    run();
  };

  /* ---------- Календарь бухгалтера ---------- */
  TOOL.buhcal = pane => {
    const S = pick({
      ru: { t: 'Календарь бухгалтера', l: 'Ближайшие сроки сдачи отчётов и уплаты налогов. Если срок выпадает на выходной или праздник, он переносится на следующий рабочий день.', who: 'Кто вы', all: 'Все', ip910: 'ИП на упрощёнке (910)', our: 'ИП и ТОО на общем режиме', emp: 'Работодатель', fiz: 'Физлицо', n: 'Сколько показать', soon: 'через {d} дн.', today: 'сегодня', moved: 'перенесено с {d}', nb: 'Основные сроки по Налоговому кодексу РК. Специальные формы (акцизы, недропользование и др.) не включены — сверяйтесь с календарём Минфина.',
        E: { sal: 'Уплата ИПН, СН, ОПВ, ОПВР, СО, ВОСМС и ООСМС за {m}', q200: 'Форма 200.00 (ИПН и СН) за {q} квартал', q300: 'Форма 300.00 (НДС) за {q} квартал', p300: 'Уплата НДС за {q} квартал', s910: 'Форма 910.00 за {h} полугодие', p910: 'Уплата налога по 910.00 за {h} полугодие', own: 'Платежи ИП за себя (ОПВ, ОПВР, СО, ВОСМС) за {m}', k100: 'Форма 100.00 (КПН) за прошлый год', i220: 'Форма 220.00 (ИПН ИП на общем режиме) за прошлый год', tr: 'Налог на транспорт физлиц за прошлый год', prop: 'Налоги на имущество, землю и транспорт физлиц (по уведомлению)' } },
      kk: { t: 'Бухгалтер күнтізбесі', l: 'Есеп тапсыру мен салық төлеудің жақын мерзімдері. Мерзім демалыс немесе мереке күніне түссе, келесі жұмыс күніне ауысады.', who: 'Сіз кімсіз', all: 'Барлығы', ip910: 'Оңайлатылған режимдегі ЖК (910)', our: 'Жалпы режимдегі ЖК мен ЖШС', emp: 'Жұмыс беруші', fiz: 'Жеке тұлға', n: 'Қаншасын көрсету', soon: '{d} күннен кейін', today: 'бүгін', moved: '{d} күнінен ауыстырылды', nb: 'ҚР Салық кодексі бойынша негізгі мерзімдер. Арнайы нысандар (акциз, жер қойнауын пайдалану және т.б.) енгізілмеген — Қаржы министрлігінің күнтізбесімен салыстырыңыз.',
        E: { sal: '{m} үшін ЖТС, ӘС, МЗЖ, ЖМЗЖ, ӘА, МӘМСҚ жарналары мен аударымдарын төлеу', q200: '{q}-тоқсанға 200.00 нысаны (ЖТС және ӘС)', q300: '{q}-тоқсанға 300.00 нысаны (ҚҚС)', p300: '{q}-тоқсанға ҚҚС төлеу', s910: '{h}-жартыжылдыққа 910.00 нысаны', p910: '{h}-жартыжылдыққа 910.00 бойынша салық төлеу', own: '{m} үшін ЖК-ның өзі үшін төлемдері (МЗЖ, ЖМЗЖ, ӘА, МӘМСҚ)', k100: 'Өткен жылға 100.00 нысаны (КТС)', i220: 'Өткен жылға 220.00 нысаны (жалпы режимдегі ЖК-ның ЖТС)', tr: 'Өткен жылға жеке тұлғалардың көлік салығы', prop: 'Жеке тұлғалардың мүлік, жер және көлік салықтары (хабарлама бойынша)' } },
      en: { t: 'Accountant’s calendar', l: 'Upcoming filing and tax payment deadlines. If a deadline falls on a weekend or public holiday, it moves to the next working day.', who: 'Who you are', all: 'All', ip910: 'Sole trader, simplified regime (910)', our: 'Sole trader or LLP, general regime', emp: 'Employer', fiz: 'Individual', n: 'How many to show', soon: 'in {d} days', today: 'today', moved: 'moved from {d}', nb: 'Main deadlines under the Kazakhstan Tax Code. Special forms (excise, subsoil use, etc.) are not included — check against the Ministry of Finance calendar.',
        E: { sal: 'Pay IIT, social tax, OPV, OPVR, social contributions, VOSMS and OOSMS for {m}', q200: 'Form 200.00 (IIT and social tax) for Q{q}', q300: 'Form 300.00 (VAT) for Q{q}', p300: 'Pay VAT for Q{q}', s910: 'Form 910.00 for half-year {h}', p910: 'Pay the 910.00 tax for half-year {h}', own: 'Sole trader’s own payments (OPV, OPVR, social contributions, VOSMS) for {m}', k100: 'Form 100.00 (corporate income tax) for last year', i220: 'Form 220.00 (IIT of a sole trader on the general regime) for last year', tr: 'Vehicle tax for individuals for last year', prop: 'Property, land and vehicle taxes for individuals (by notice)' } }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.who}</label><select data-w><option value="all">${S.all}</option><option value="ip910">${S.ip910}</option><option value="our">${S.our}</option><option value="emp">${S.emp}</option><option value="fiz">${S.fiz}</option></select></div><div><label class="tm-f">${S.n}</label><select data-n><option>8</option><option>15</option><option>30</option></select></div></div><div data-o></div><p class="tm-lead">${S.nb}</p>`);
    const mon = (y, m) => fdate(new Date(y, m, 1), { month: 'long', year: 'numeric' });
    const events = (y) => {
      const E = S.E, out = [], add = (m, d, key, who, rep = {}) => { let t = E[key]; Object.entries(rep).forEach(([k, v]) => (t = t.replace('{' + k + '}', v))); out.push({ d: new Date(y, m, d), t, who }); };
      for (let m = 0; m < 12; m++) { add(m, 25, 'sal', ['emp', 'our'], { m: mon(y, m - 1) }); add(m, 25, 'own', ['ip910', 'our'], { m: mon(y, m - 1) }); }
      [[1, 4], [4, 1], [7, 2], [10, 3]].forEach(([m, q]) => { add(m, 15, 'q200', ['emp', 'our'], { q }); add(m, 15, 'q300', ['our'], { q }); add(m, 25, 'p300', ['our'], { q }); });
      add(1, 15, 's910', ['ip910'], { h: 2 }); add(7, 15, 's910', ['ip910'], { h: 1 }); add(1, 25, 'p910', ['ip910'], { h: 2 }); add(7, 25, 'p910', ['ip910'], { h: 1 });
      add(2, 31, 'k100', ['our']); add(2, 31, 'i220', ['our']); add(3, 1, 'tr', ['fiz']); add(9, 1, 'prop', ['fiz']);
      return out;
    };
    const shift = d => { const x = new Date(d); while (!isWork(x)) x.setDate(x.getDate() + 1); return x; };
    const run = () => {
      const w = g(b, '[data-w]').value, n = +g(b, '[data-n]').value, now = new Date(Date.now() + 5 * 3600e3), t0 = new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      const list = events(t0.getFullYear()).concat(events(t0.getFullYear() + 1)).map(e => ({ ...e, s: shift(e.d) })).filter(e => e.s >= t0 && (w === 'all' || e.who.includes(w))).sort((a, c) => a.s - c.s).slice(0, n);
      const f = d => fdate(d, { day: 'numeric', month: 'long', weekday: 'short' });
      g(b, '[data-o]').innerHTML = `<table class="tm-tbl">${list.map(e => { const dd = Math.round((e.s - t0) / 864e5); return `<tr><td style="white-space:nowrap"><b>${f(e.s)}</b><div style="color:var(--muted);font-size:12px">${dd ? S.soon.replace('{d}', dd) : S.today}${+e.s !== +e.d ? ' · ' + S.moved.replace('{d}', fdate(e.d, { day: 'numeric', month: 'short' })) : ''}</div></td><td>${e.t}</td></tr>`; }).join('')}</table>`;
    };
    b.querySelectorAll('select').forEach(x => (x.onchange = run));
    run();
  };

  const plY = n => LG() === 'ru' ? (n % 10 === 1 && n % 100 !== 11 ? 'год' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'года' : 'лет') : LG() === 'en' ? (n === 1 ? 'year' : 'years') : 'жыл';
  const plM = n => LG() === 'en' ? (n === 1 ? 'month' : 'months') : LG() === 'kk' ? 'ай' : 'мес.';
  const plD = n => LG() === 'en' ? (n === 1 ? 'day' : 'days') : LG() === 'kk' ? 'күн' : 'дн.';
  /* ---------- Командировочные и суточные ---------- */
  TOOL.komand = pane => {
    const S = pick({
      ru: { t: 'Калькулятор командировочных и суточных', l: 'Сколько суточных выплатить и какая часть не облагается ИПН и соцплатежами: 6 МРП в день по Казахстану и 8 МРП за рубежом, за первые 40 дней командировки.', from: 'Дата выезда', to: 'Дата возвращения', w: 'Куда', kz: 'По Казахстану', ab: 'За рубеж', rate: 'Суточные в день по приказу, ₸', ex: 'Проезд и проживание по документам, ₸', go: 'Рассчитать', days: 'Дней в командировке', norm: 'Необлагаемая норма в день', tot: 'Суточные всего', free: 'Не облагается', tax: 'Облагается ИПН и соцплатежами', exp: 'Проезд и проживание (не доход работника)', sum: 'Итого к выплате', over: 'Дни сверх 40-го: суточные за них облагаются полностью.', bad: 'Дата возвращения раньше даты выезда.', note: 'Норма считается от МРП на 1 января года выезда. Дни выезда и возвращения входят в командировку. Размер суточных устанавливает работодатель; калькулятор показывает налоговую часть.' },
      kk: { t: 'Іссапар және тәуліктік ақы калькуляторы', l: 'Қанша тәуліктік ақы төлеу керек және оның қай бөлігіне ЖТС пен әлеуметтік төлемдер салынбайды: іссапардың алғашқы 40 күніне Қазақстан бойынша күніне 6 АЕК, шетелге 8 АЕК.', from: 'Кету күні', to: 'Оралу күні', w: 'Қайда', kz: 'Қазақстан бойынша', ab: 'Шетелге', rate: 'Бұйрық бойынша күнделікті тәуліктік ақы, ₸', ex: 'Құжаттар бойынша жол мен тұру, ₸', go: 'Есептеу', days: 'Іссапар күндері', norm: 'Күнделікті салық салынбайтын норма', tot: 'Тәуліктік ақы барлығы', free: 'Салық салынбайды', tax: 'ЖТС пен әлеуметтік төлемдер салынады', exp: 'Жол мен тұру (қызметкердің табысы емес)', sum: 'Төлеуге барлығы', over: '40-шы күннен кейінгі күндер: олардың тәуліктік ақысына толық салық салынады.', bad: 'Оралу күні кету күнінен ерте.', note: 'Норма кету жылының 1 қаңтарындағы АЕК бойынша есептеледі. Кету және оралу күндері іссапарға кіреді. Тәуліктік ақы мөлшерін жұмыс беруші белгілейді; калькулятор салықтық бөлігін көрсетеді.' },
      en: { t: 'Business trip and per diem calculator', l: 'How much per diem to pay and which part is free of income tax and social payments: 6 MCI a day within Kazakhstan and 8 MCI abroad, for the first 40 days of a trip.', from: 'Departure date', to: 'Return date', w: 'Destination', kz: 'Within Kazakhstan', ab: 'Abroad', rate: 'Per diem a day under the order, ₸', ex: 'Travel and lodging with receipts, ₸', go: 'Calculate', days: 'Days on the trip', norm: 'Tax-free limit per day', tot: 'Per diem in total', free: 'Tax-free', tax: 'Subject to income tax and social payments', exp: 'Travel and lodging (not employee income)', sum: 'Total to pay', over: 'Days after the 40th: per diem for them is fully taxable.', bad: 'The return date is before the departure date.', note: 'The limit uses the MCI on 1 January of the departure year. The departure and return days count as trip days. The employer sets the per diem amount; the calculator shows the tax part.' }
    });
    const t0 = new Date(), iso = d => d.toISOString().slice(0, 10), t1 = new Date(t0); t1.setDate(t1.getDate() + 3);
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.from}</label><input type="date" data-a value="${iso(t0)}"></div><div><label class="tm-f">${S.to}</label><input type="date" data-b value="${iso(t1)}"></div><div><label class="tm-f">${S.w}</label><select data-w><option value="6">${S.kz}</option><option value="8">${S.ab}</option></select></div></div>
      <div class="tm-row"><div><label class="tm-f">${S.rate}</label><input data-r inputmode="decimal" value="30 000"></div><div><label class="tm-f">${S.ex}</label><input data-e inputmode="decimal" placeholder="0"></div></div><div data-out></div><div class="tm-note">${S.note}</div>`);
    const run = () => {
      const out = g(b, '[data-out]'), a = new Date(g(b, '[data-a]').value + 'T00:00:00'), z = new Date(g(b, '[data-b]').value + 'T00:00:00');
      if (isNaN(a) || isNaN(z)) { out.innerHTML = ''; return; }
      if (z < a) { T.msg(out, S.bad, 'bad'); return; }
      const days = Math.round((z - a) / 864e5) + 1, y = a.getFullYear(), mrp = (IDX[y] || IDX[y > 2027 ? 2027 : 2026]).mrp, norm = +g(b, '[data-w]').value * mrp;
      const rate = Math.max(0, val(g(b, '[data-r]')) || 0), ex = Math.max(0, val(g(b, '[data-e]')) || 0), tot = rate * days, free = Math.min(rate, norm) * Math.min(days, 40), tax = tot - free;
      const row = (l, v, bold) => `<tr><td>${l}</td><td class="r">${bold ? '<b>' : ''}${n0(v)} ₸${bold ? '</b>' : ''}</td></tr>`;
      out.innerHTML = `<table class="tm-tbl" style="margin-top:10px"><tr><td>${S.days}</td><td class="r"><b>${days}</b></td></tr>${row(S.norm + ` (${g(b, '[data-w]').value} × ${n0(mrp)})`, norm)}${row(S.tot, tot)}${row(S.free, free)}${row(S.tax, tax, tax > 0)}${ex ? row(S.exp, ex) : ''}${row(S.sum, tot + ex, true)}</table>${days > 40 ? `<div class="tm-msg warn">${S.over}</div>` : ''}`;
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  /* ---------- Трудовой стаж ---------- */
  TOOL.stazh = pane => {
    const S = pick({
      ru: { t: 'Калькулятор трудового стажа', l: 'Добавьте периоды работы — посчитаем общий стаж в годах, месяцах и днях. Пересекающиеся периоды считаются один раз.', from: 'С', to: 'По', add: '+ Добавить период', now: 'по сегодня', tot: 'Общий стаж', y: 'лет', m: 'мес.', d: 'дн.', days: 'Всего календарных дней', ov: 'Периоды пересекаются — общие дни посчитаны один раз.', note: 'Стаж считается по календарным дням включительно, затем переводится в годы и месяцы. Для пенсии и пособий учитываются периоды, за которые были пенсионные взносы, — проверьте выписку ЕНПФ.' },
      kk: { t: 'Еңбек өтілі калькуляторы', l: 'Жұмыс кезеңдерін қосыңыз — жалпы өтілді жыл, ай және күнмен есептейміз. Қиылысатын кезеңдер бір рет саналады.', from: 'Бастап', to: 'Дейін', add: '+ Кезең қосу', now: 'бүгінге дейін', tot: 'Жалпы өтіл', y: 'жыл', m: 'ай', d: 'күн', days: 'Барлық күнтізбелік күн', ov: 'Кезеңдер қиылысады — ортақ күндер бір рет саналды.', note: 'Өтіл күнтізбелік күндермен қоса есептеліп, жыл мен айға аударылады. Зейнетақы мен жәрдемақы үшін зейнетақы жарналары төленген кезеңдер ескеріледі — БЖЗҚ үзіндісін тексеріңіз.' },
      en: { t: 'Length of service calculator', l: 'Add your periods of work — we count the total service in years, months and days. Overlapping periods are counted once.', from: 'From', to: 'To', add: '+ Add a period', now: 'to today', tot: 'Total service', y: 'years', m: 'months', d: 'days', days: 'Calendar days in total', ov: 'The periods overlap — shared days were counted once.', note: 'Service is counted in calendar days inclusive and then converted into years and months. Pensions and benefits use the periods with pension contributions — check your UAPF statement.' }
    });
    const b = box(pane, S.t, S.l, `<div data-rows></div><div class="tm-btns"><button type="button" class="tm-btn alt sm" data-add>${S.add}</button></div><div data-out></div><div class="tm-note">${S.note}</div>`);
    const today = new Date().toISOString().slice(0, 10);
    const addRow = (a = '', z = '') => { const r = document.createElement('div'); r.className = 'tm-row'; r.innerHTML = `<div><label class="tm-f">${S.from}</label><input type="date" data-a value="${a}"></div><div><label class="tm-f">${S.to}</label><input type="date" data-b value="${z}"></div><div style="display:flex;align-items:end;gap:6px"><button type="button" class="tm-btn alt sm" data-now>${S.now}</button><button type="button" class="tm-btn alt sm" data-x>✕</button></div>`; g(b, '[data-rows]').appendChild(r); };
    addRow('2015-09-01', '2019-06-30'); addRow('2019-08-01', today);
    const run = () => {
      const ps = [...b.querySelectorAll('[data-rows] .tm-row')].map(r => [new Date(g(r, '[data-a]').value + 'T00:00:00'), new Date(g(r, '[data-b]').value + 'T00:00:00')]).filter(([a, z]) => !isNaN(a) && !isNaN(z) && z >= a).sort((p, q) => p[0] - q[0]);
      const out = g(b, '[data-out]'); if (!ps.length) { out.innerHTML = ''; return; }
      const m = []; let ov = false;
      for (const [a, z] of ps) { const l = m[m.length - 1]; if (l && a <= new Date(+l[1] + 864e5)) { if (a <= l[1]) ov = true; if (z > l[1]) l[1] = z; } else m.push([new Date(a), new Date(z)]); }
      let Y = 0, M = 0, D = 0, days = 0;
      for (const [a, z] of m) {
        days += Math.round((z - a) / 864e5) + 1;
        const e = new Date(z); e.setDate(e.getDate() + 1);
        let y = e.getFullYear() - a.getFullYear(), mo = e.getMonth() - a.getMonth(), d = e.getDate() - a.getDate();
        if (d < 0) { mo--; d += new Date(e.getFullYear(), e.getMonth(), 0).getDate(); }
        if (mo < 0) { y--; mo += 12; }
        Y += y; M += mo; D += d;
      }
      M += Math.floor(D / 30); D %= 30; Y += Math.floor(M / 12); M %= 12;
      out.innerHTML = `<div class="tm-msg ok" style="margin-top:10px">${S.tot}: <b>${Y} ${plY(Y)} ${M} ${plM(M)} ${D} ${plD(D)}</b><br>${S.days}: ${n0(days)}</div>${ov ? `<div class="tm-note">${S.ov}</div>` : ''}`;
    };
    b.addEventListener('click', e => {
      if (e.target.closest('[data-add]')) { addRow(); run(); }
      const x = e.target.closest('[data-x]'); if (x) { x.closest('.tm-row').remove(); run(); }
      const n = e.target.closest('[data-now]'); if (n) { g(n.closest('.tm-row'), '[data-b]').value = today; run(); }
    });
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  /* ---------- Пенсионный возраст ---------- */
  TOOL.pension = pane => {
    const S = pick({
      ru: { t: 'Калькулятор пенсионного возраста', l: 'Когда можно выйти на пенсию по возрасту: мужчины — в 63 года, женщины — в 61 год до 2027 года, затем возраст растёт на полгода в год до 63 лет в 2031 году.', bd: 'Дата рождения', sx: 'Пол', m: 'Мужчина', f: 'Женщина', res: 'Выход на пенсию по возрасту: <b>{d}</b> — в {a}', left: 'Осталось: {y} {mo}', done: 'Пенсионный возраст уже наступил.', y: 'лет', mo: 'мес.', tbl: 'Пенсионный возраст женщин по годам', yr: 'Год', age: 'Возраст', note: 'Расчёт по Социальному кодексу РК. Досрочный выход (многодетным матерям, на вредных работах и т. д.) не учитывается — уточняйте в ЕНПФ или центре обслуживания населения.' },
      kk: { t: 'Зейнет жасы калькуляторы', l: 'Жасы бойынша зейнетке қашан шығуға болады: ерлер — 63 жаста, әйелдер — 2027 жылға дейін 61 жаста, содан кейін жас жылына жарты жылдан өсіп, 2031 жылы 63 жасқа жетеді.', bd: 'Туған күні', sx: 'Жынысы', m: 'Ер', f: 'Әйел', res: 'Жасы бойынша зейнетке шығу: <b>{d}</b> — {a}', left: 'Қалды: {y} {mo}', done: 'Зейнет жасы басталды.', y: 'жыл', mo: 'ай', tbl: 'Әйелдердің зейнет жасы жылдар бойынша', yr: 'Жыл', age: 'Жас', note: 'ҚР Әлеуметтік кодексі бойынша есеп. Мерзімінен бұрын шығу (көп балалы аналар, зиянды жұмыстар және т. б.) ескерілмейді — БЖЗҚ немесе ХҚКО-дан нақтылаңыз.' },
      en: { t: 'Retirement age calculator', l: 'When you can retire by age: men at 63, women at 61 until 2027, after which the age rises by half a year each year to 63 in 2031.', bd: 'Date of birth', sx: 'Sex', m: 'Man', f: 'Woman', res: 'Retirement by age: <b>{d}</b> — at {a}', left: 'Left: {y} {mo}', done: 'Retirement age has already been reached.', y: 'years', mo: 'months', tbl: 'Women’s retirement age by year', yr: 'Year', age: 'Age', note: 'Based on the Social Code of Kazakhstan. Early retirement (mothers of many children, hazardous work, etc.) is not included — check with the UAPF or a public service centre.' }
    });
    const W = { 2027: 732, 2028: 738, 2029: 744, 2030: 750 }; // месяцы
    const need = (sex, y) => sex === 'm' ? 756 : y <= 2027 ? 732 : (W[y] || 756);
    const ageL = mm => { const y = Math.floor(mm / 12), m = mm % 12; return `${y} ${plY(y)}${m ? ' ' + m + ' ' + plM(m) : ''}`; };
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.bd}</label><input type="date" data-bd value="1966-05-15"></div><div><label class="tm-f">${S.sx}</label><select data-sx><option value="f">${S.f}</option><option value="m">${S.m}</option></select></div></div><div data-out></div>
      <h4 style="margin:14px 0 6px">${S.tbl}</h4><table class="tm-tbl"><tr><th>${S.yr}</th><th class="r">${S.age}</th></tr>${[2026, 2027, 2028, 2029, 2030, 2031].map(y => `<tr><td>${y}</td><td class="r">${ageL(need('f', y))}</td></tr>`).join('')}</table><div class="tm-note">${S.note}</div>`);
    const run = () => {
      const out = g(b, '[data-out]'), bd = new Date(g(b, '[data-bd]').value + 'T00:00:00'), sx = g(b, '[data-sx]').value;
      if (isNaN(bd)) { out.innerHTML = ''; return; }
      let d = null, a = 0;
      for (let k = 600; k <= 760; k++) { const t = new Date(bd); t.setMonth(t.getMonth() + k); if (k >= need(sx, t.getFullYear())) { d = t; a = k; break; } }
      const now = new Date(), left = (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth() - (d.getDate() < now.getDate() ? 1 : 0);
      out.innerHTML = `<div class="tm-msg ok" style="margin-top:10px">${S.res.replace('{d}', fdate(d, { day: 'numeric', month: 'long', year: 'numeric' })).replace('{a}', ageL(a))}<br>${d <= now ? S.done : S.left.replace('{y}', Math.floor(left / 12) + ' ' + plY(Math.floor(left / 12))).replace('{mo}', (left % 12) + ' ' + plM(left % 12))}</div>`;
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  /* ---------- GPA ---------- */
  TOOL.gpa = pane => {
    const S = pick({
      ru: { t: 'Калькулятор GPA', l: 'Средний балл GPA по кредитной системе вузов Казахстана: введите баллы (0–100) и кредиты по предметам.', subj: 'Предмет', sc: 'Балл (0–100)', cr: 'Кредиты', add: '+ Добавить предмет', res: 'GPA: <b>{g}</b> · средний балл {s} · кредитов {c}', scale: 'Шкала оценок', lt: 'Буква', pt: 'Баллы GPA', pr: 'Проценты', note: 'Шкала по правилам организации учебного процесса по кредитной технологии. В отдельных вузах шкала может немного отличаться — сверяйтесь с академической политикой своего вуза.' },
      kk: { t: 'GPA калькуляторы', l: 'Қазақстан ЖОО-ларының кредиттік жүйесі бойынша GPA орташа балы: пәндер бойынша баллдар (0–100) мен кредиттерді енгізіңіз.', subj: 'Пән', sc: 'Балл (0–100)', cr: 'Кредит', add: '+ Пән қосу', res: 'GPA: <b>{g}</b> · орташа балл {s} · кредит {c}', scale: 'Бағалау шкаласы', lt: 'Әріп', pt: 'GPA балы', pr: 'Пайыз', note: 'Шкала кредиттік технология бойынша оқу процесін ұйымдастыру қағидалары бойынша. Кейбір ЖОО-ларда шкала сәл өзгеше болуы мүмкін — өз ЖОО-ңыздың академиялық саясатын қараңыз.' },
      en: { t: 'GPA calculator', l: 'Grade point average under the credit system of Kazakhstan’s universities: enter the scores (0–100) and credits for each subject.', subj: 'Subject', sc: 'Score (0–100)', cr: 'Credits', add: '+ Add a subject', res: 'GPA: <b>{g}</b> · average score {s} · credits {c}', scale: 'Grading scale', lt: 'Letter', pt: 'GPA points', pr: 'Per cent', note: 'The scale follows the rules for organising studies under the credit technology. Some universities use a slightly different scale — check your university’s academic policy.' }
    });
    const SC = [[95, 'A', 4], [90, 'A-', 3.67], [85, 'B+', 3.33], [80, 'B', 3], [75, 'B-', 2.67], [70, 'C+', 2.33], [65, 'C', 2], [60, 'C-', 1.67], [55, 'D+', 1.33], [50, 'D', 1], [0, 'F', 0]];
    const gr = s => SC.find(x => s >= x[0]);
    const b = box(pane, S.t, S.l, `<div data-rows></div><div class="tm-btns"><button type="button" class="tm-btn alt sm" data-add>${S.add}</button></div><div data-out></div>
      <h4 style="margin:14px 0 6px">${S.scale}</h4><table class="tm-tbl"><tr><th>${S.lt}</th><th class="r">${S.pt}</th><th class="r">${S.pr}</th></tr>${SC.map((x, i) => `<tr><td>${x[1]}</td><td class="r">${x[2].toFixed(2)}</td><td class="r">${x[0]}–${i ? SC[i - 1][0] - 1 : 100}</td></tr>`).join('')}</table><div class="tm-note">${S.note}</div>`);
    const addRow = (n = '', s = '', c = 5) => { const r = document.createElement('div'); r.className = 'tm-row'; r.innerHTML = `<div style="flex:2"><label class="tm-f">${S.subj}</label><input data-n value="${esc(n)}"></div><div><label class="tm-f">${S.sc}</label><input data-s type="number" min="0" max="100" value="${s}"></div><div><label class="tm-f">${S.cr}</label><input data-c type="number" min="0" step="1" value="${c}"></div><div style="display:flex;align-items:end;gap:6px"><span data-l style="min-width:34px;font-weight:700"></span><button type="button" class="tm-btn alt sm" data-x>✕</button></div>`; g(b, '[data-rows]').appendChild(r); };
    [[92, 5], [84, 5], [77, 3]].forEach(([s, c], i) => addRow(`${S.subj} ${i + 1}`, s, c));
    const run = () => {
      let P = 0, C = 0, SS = 0;
      b.querySelectorAll('[data-rows] .tm-row').forEach(r => {
        const s = parseFloat(g(r, '[data-s]').value), c = parseFloat(g(r, '[data-c]').value), l = g(r, '[data-l]');
        if (isNaN(s) || !(c > 0) || s < 0 || s > 100) { l.textContent = ''; return; }
        const x = gr(s); l.textContent = x[1]; P += x[2] * c; SS += s * c; C += c;
      });
      g(b, '[data-out]').innerHTML = C ? `<div class="tm-msg ok" style="margin-top:10px">${S.res.replace('{g}', (P / C).toFixed(2)).replace('{s}', n0(SS / C, 1)).replace('{c}', n0(C))}</div>` : '';
    };
    b.addEventListener('click', e => { if (e.target.closest('[data-add]')) { addRow(); run(); } const x = e.target.closest('[data-x]'); if (x) { x.closest('.tm-row').remove(); run(); } });
    b.addEventListener('input', run); run();
  };

  /* ---------- Платёжное поручение ---------- */
  TOOL.payorder = pane => {
    const S = pick({
      ru: { t: 'Платёжное поручение', l: 'Заполните реквизиты — получите платёжное поручение, готовое к печати и сохранению в PDF. Подходит для оплаты поставщику и налогов в бюджет. Данные остаются только в вашем браузере.', snd: 'Отправитель денег', ben: 'Бенефициар (получатель)', nm: 'Наименование или ФИО', bin: 'ИИН/БИН', iik: 'ИИК (IBAN)', bank: 'Банк', bik: 'БИК', kod: 'Код', kbe: 'Кбе', num: 'Номер', dt: 'Дата', vd: 'Дата валютирования', sum: 'Сумма, ₸', knp: 'КНП', kbk: 'КБК (для платежей в бюджет)', pur: 'Назначение платежа', boss: 'Руководитель', acc: 'Главный бухгалтер', go: 'Создать платёжку (PDF)', tip: 'Откроется окно печати: выберите «Сохранить как PDF».', pop: 'Браузер заблокировал окно. Разрешите всплывающие окна для toolo.', need: 'Заполните отправителя, бенефициара, сумму и назначение платежа.', badI: 'ИИК {x} не проходит проверку — проверьте цифры.', badB: 'ИИН/БИН {x} должен состоять из 12 цифр.', doc: 'Документ составляется на русском языке.', ref: 'Коды КНП и КБК — в справочнике', refL: 'КНП и КБК' },
      kk: { t: 'Төлем тапсырмасы', l: 'Деректемелерді толтырыңыз — басып шығаруға және PDF-ке сақтауға дайын төлем тапсырмасын аласыз. Жеткізушіге төлеуге және бюджетке салық төлеуге жарайды. Деректер тек браузеріңізде қалады.', snd: 'Ақша жіберуші', ben: 'Бенефициар (алушы)', nm: 'Атауы немесе аты-жөні', bin: 'ЖСН/БСН', iik: 'ЖСК (IBAN)', bank: 'Банк', bik: 'БСК', kod: 'Код', kbe: 'Кбе', num: 'Нөмірі', dt: 'Күні', vd: 'Валюталау күні', sum: 'Сома, ₸', knp: 'ТМК', kbk: 'БСЖ (бюджетке төлемдер үшін)', pur: 'Төлемнің мақсаты', boss: 'Басшы', acc: 'Бас бухгалтер', go: 'Төлем тапсырмасын жасау (PDF)', tip: 'Басып шығару терезесі ашылады: «PDF ретінде сақтау» таңдаңыз.', pop: 'Браузер терезені бұғаттады. toolo үшін қалқымалы терезелерге рұқсат беріңіз.', need: 'Жіберушіні, бенефициарды, соманы және төлем мақсатын толтырыңыз.', badI: '{x} ЖСК тексеруден өтпейді — цифрларды тексеріңіз.', badB: '{x} ЖСН/БСН 12 цифрдан тұруы керек.', doc: 'Құжат орыс тілінде жасалады.', ref: 'ТМК және БСЖ кодтары — анықтамалықта', refL: 'ТМК және БСЖ' },
      en: { t: 'Payment order', l: 'Fill in the bank details to get a payment order ready to print and save as PDF. It works for paying a supplier and for tax payments to the budget. The data stays only in your browser.', snd: 'Payer', ben: 'Beneficiary (recipient)', nm: 'Name or full name', bin: 'IIN/BIN', iik: 'IIK (IBAN)', bank: 'Bank', bik: 'BIC', kod: 'Code', kbe: 'Kbe', num: 'Number', dt: 'Date', vd: 'Value date', sum: 'Amount, ₸', knp: 'KNP', kbk: 'KBK (for budget payments)', pur: 'Purpose of payment', boss: 'Director', acc: 'Chief accountant', go: 'Create the payment order (PDF)', tip: 'The print window opens: choose “Save as PDF”.', pop: 'The browser blocked the window. Allow pop-ups for toolo.', need: 'Fill in the payer, the beneficiary, the amount and the purpose of payment.', badI: 'IIK {x} fails the check — check the digits.', badB: 'IIN/BIN {x} must have 12 digits.', doc: 'The document is drawn up in Russian.', ref: 'KNP and KBK codes are in the reference', refL: 'KNP and KBK' }
    });
    const KEY2 = 'toolo_payorder_v1', today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
    const F = (k, lab, ph = '', extra = '') => `<div${extra}><label class="tm-f">${lab}</label><input data-f="${k}" placeholder="${ph}"></div>`;
    const ref = (window.tooloPath ? window.tooloPath('/spravochnik-knp-kbk') : '/spravochnik-knp-kbk');
    const b = box(pane, S.t, S.l, `
      <div class="tm-row"><div><label class="tm-f">${S.num}</label><input data-f="no" value="1"></div><div><label class="tm-f">${S.dt}</label><input type="date" data-f="dt" value="${today}"></div><div><label class="tm-f">${S.vd}</label><input type="date" data-f="vd" value="${today}"></div>${dlSel()}</div>
      <h4 style="margin:14px 0 6px">${S.snd}</h4>
      <div class="tm-row">${F('sn', S.nm, 'ТОО «…»', ' style="flex:2"')}${F('sb', S.bin, '123456789012')}</div>
      <div class="tm-row">${F('si', S.iik, 'KZ…', ' style="flex:2"')}${F('sk', S.kod, '17')}</div>
      <div class="tm-row">${F('sbank', S.bank, 'АО «…»', ' style="flex:2"')}${F('sbik', S.bik)}</div>
      <h4 style="margin:14px 0 6px">${S.ben}</h4>
      <div class="tm-row">${F('bn', S.nm, 'ИП … / УГД по …', ' style="flex:2"')}${F('bb', S.bin)}</div>
      <div class="tm-row">${F('bi', S.iik, 'KZ…', ' style="flex:2"')}${F('bk', S.kbe, '19')}</div>
      <div class="tm-row">${F('bbank', S.bank, '', ' style="flex:2"')}${F('bbik', S.bik)}</div>
      <h4 style="margin:14px 0 6px">${S.pur}</h4>
      <div class="tm-row"><div><label class="tm-f">${S.sum}</label><input data-f="sum" inputmode="decimal" placeholder="100 000"></div>${F('knp', S.knp, '710')}${F('kbk', S.kbk, '101201')}</div>
      <label class="tm-f">${S.pur}</label><textarea data-f="pur" rows="2" placeholder="Оплата по счёту № 15 от 20.12.2026, в т. ч. НДС 16%"></textarea>
      <div class="tm-row">${F('boss', S.boss)}${F('acc', S.acc)}</div>
      <div class="tm-note">${S.ref}: <a href="${ref}">${S.refL}</a></div>
      <div class="tm-btns"><button type="button" class="tm-btn" data-go>${S.go}</button></div><div data-o></div><p class="tm-lead" style="margin-top:8px">${S.tip}</p>`);
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY2) || '{}'); } catch (e) {}
    b.querySelectorAll('[data-f]').forEach(el => { const k = el.dataset.f; if (saved[k] != null && !['dt', 'vd', 'no', 'sum', 'pur'].includes(k)) el.value = saved[k]; });
    const ibanOk = s => { s = s.replace(/\s/g, '').toUpperCase(); if (!/^KZ\d{2}[A-Z0-9]{16}$/.test(s)) return false; const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, c => c.charCodeAt(0) - 55); let m = 0; for (const ch of r) m = (m * 10 + +ch) % 97; return m === 1; };
    const E = s => esc(s || ''), dru = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
    g(b, '[data-go]').onclick = () => {
      const o = {}; b.querySelectorAll('[data-f]').forEach(el => (o[el.dataset.f] = el.value.trim()));
      const out = g(b, '[data-o]'), sum = val({ value: o.sum });
      try { localStorage.setItem(KEY2, JSON.stringify(o)); } catch (e) {}
      if (!o.sn || !o.bn || !(sum > 0) || !o.pur) { T.msg(out, S.need, 'bad'); return; }
      const warn = [];
      for (const k of ['si', 'bi']) if (o[k] && !ibanOk(o[k])) warn.push(S.badI.replace('{x}', E(o[k])));
      for (const k of ['sb', 'bb']) if (o[k] && !/^\d{12}$/.test(o[k])) warn.push(S.badB.replace('{x}', E(o[k])));
      const w = window.open('', '_blank');
      if (!w) { T.msg(out, S.pop, 'warn'); return; }
      out.innerHTML = warn.length ? `<div class="tm-msg warn">${warn.join('<br>')}</div>` : '';
      const D = DOCT[o.dl] || DOCT.ru, cell = (l, v, st = '') => `<td${st}><span class="l">${l}</span><br><b>${v || '&nbsp;'}</b></td>`;
      const html = `<!DOCTYPE html><html lang="${o.dl === 'kk' ? 'kk' : 'ru'}"><head><meta charset="utf-8"><title>${D.poT} № ${E(o.no)}</title><style>
        @page{size:A4;margin:14mm}body{font:12px/1.35 Arial,sans-serif;color:#000;margin:0}h1{font-size:15px;margin:6px 0 10px;text-align:center}table{border-collapse:collapse;width:100%;margin-bottom:-1px}td{border:1px solid #000;padding:4px 6px;vertical-align:top}.l{font-size:10px;color:#333}.sig td{border:0;padding:16px 6px 2px}.line{border-bottom:1px solid #000;height:18px}.bar{background:#fff7d6;padding:8px;font:13px Arial;margin-bottom:10px}@media print{.bar{display:none}}
        </style></head><body><div class="bar">${D.bar}</div>
        <h1>${D.poT} № ${E(o.no)}<br><span style="font-weight:400;font-size:12px">${o.dl === 'kk' ? dru(o.dt) + ' ' + D.from : D.from + ' ' + dru(o.dt)}</span></h1>
        <table><tr>${cell(D.snd, E(o.sn), ' style="width:50%"')}${cell(D.iik, E(o.si))}${cell(D.kod, E(o.sk), ' style="width:60px"')}</tr>
        <tr>${cell(D.bin, E(o.sb))}${cell(D.sbank, E(o.sbank))}${cell(D.bik, E(o.sbik))}</tr>
        <tr>${cell(D.ben, E(o.bn))}${cell(D.iik, E(o.bi))}${cell(D.kbe, E(o.bk))}</tr>
        <tr>${cell(D.bin, E(o.bb))}${cell(D.bbank, E(o.bbank))}${cell(D.bik, E(o.bbik))}</tr></table>
        <table><tr>${cell(D.sum, sum.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₸', ' style="width:50%"')}${cell(D.vd, dru(o.vd))}${cell(D.knp2, E(o.knp), ' style="width:60px"')}</tr>
        <tr>${cell(D.sw, D.words(sum), ' colspan="2"')}${cell(D.kbk, E(o.kbk))}</tr>
        <tr>${cell(D.pur, E(o.pur).replace(/\n/g, '<br>'), ' colspan="3"')}</tr></table>
        <table class="sig"><tr><td style="width:50%">${D.boss}<div class="line"></div><span class="l">${E(o.boss)} · ${D.sig2}</span></td><td>${D.acc}<div class="line"></div><span class="l">${E(o.acc)} · ${D.sig2}</span></td></tr>
        <tr><td>${D.mp}</td><td>${D.bankm}<div class="line"></div></td></tr></table>
        <script>setTimeout(function(){print()},400)<\/script></body></html>`;
      w.document.open(); w.document.write(html); w.document.close();
    };
  };

  /* ---------- Производственный календарь ---------- */
  TOOL.prodcal = pane => {
    const S = pick({
      ru: { t: 'Производственный календарь', l: 'Рабочие, выходные и праздничные дни Казахстана с переносами, норма рабочего времени по месяцам и кварталам.', y: 'Год', wk: 'Рабочая неделя', w40: '40 часов (пятидневка)', w36: '36 часов', w24: '24 часа', m: 'Месяц', wd: 'Рабочих', off: 'Выходных и праздничных', h: 'Норма часов', q: 'квартал', tot: 'Год', hol: 'Праздники и переносы', lg: 'Праздник', lo: 'Выходной', note: 'Если праздник выпадает на субботу или воскресенье, выходным становится следующий рабочий день. Рождество (7 января) и первый день Курбан айта не переносятся. Дата Курбан айта может сдвинуться на день по решению ДУМК.', MS: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'], D: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], tr: 'перенос' },
      kk: { t: 'Өндірістік күнтізбе', l: 'Қазақстанның жұмыс, демалыс және мереке күндері ауыстырулармен, айлар мен тоқсандар бойынша жұмыс уақытының нормасы.', y: 'Жыл', wk: 'Жұмыс аптасы', w40: '40 сағат (бес күндік)', w36: '36 сағат', w24: '24 сағат', m: 'Ай', wd: 'Жұмыс күні', off: 'Демалыс және мереке', h: 'Сағат нормасы', q: 'тоқсан', tot: 'Жыл', hol: 'Мерекелер мен ауыстырулар', lg: 'Мереке', lo: 'Демалыс', note: 'Мереке сенбі немесе жексенбіге түссе, келесі жұмыс күні демалыс болады. Рождество (7 қаңтар) және Құрбан айттың бірінші күні ауыстырылмайды. Құрбан айт күні ҚМДБ шешімімен бір күнге жылжуы мүмкін.', MS: ['Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым', 'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан'], D: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'], tr: 'ауыстыру' },
      en: { t: 'Working calendar', l: 'Working days, weekends and public holidays in Kazakhstan with day-off transfers, and working-time norms by month and quarter.', y: 'Year', wk: 'Working week', w40: '40 hours (five-day)', w36: '36 hours', w24: '24 hours', m: 'Month', wd: 'Working', off: 'Weekends and holidays', h: 'Hours norm', q: 'quarter', tot: 'Year', hol: 'Holidays and transfers', lg: 'Holiday', lo: 'Day off', note: 'If a holiday falls on a Saturday or Sunday, the next working day becomes a day off. Orthodox Christmas (7 January) and the first day of Kurban Ait are not moved. The Kurban Ait date may shift by a day by decision of the Muslim Spiritual Administration.', MS: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], D: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], tr: 'transfer' }
    });
    const NM = pick({
      ru: { '01-01': 'Новый год', '01-02': 'Новый год', '01-07': 'Рождество Христово', '03-08': 'Международный женский день', '03-15': 'День Конституции', '03-21': 'Наурыз мейрамы', '03-22': 'Наурыз мейрамы', '03-23': 'Наурыз мейрамы', '05-01': 'Праздник единства народа Казахстана', '05-07': 'День защитника Отечества', '05-09': 'День Победы', '07-06': 'День Столицы', '08-30': 'День Конституции', '10-25': 'День Республики', '12-16': 'День Независимости', kb: 'Курбан айт' },
      kk: { '01-01': 'Жаңа жыл', '01-02': 'Жаңа жыл', '01-07': 'Православиелік Рождество', '03-08': 'Халықаралық әйелдер күні', '03-15': 'Конституция күні', '03-21': 'Наурыз мейрамы', '03-22': 'Наурыз мейрамы', '03-23': 'Наурыз мейрамы', '05-01': 'Қазақстан халқының бірлігі мерекесі', '05-07': 'Отан қорғаушы күні', '05-09': 'Жеңіс күні', '07-06': 'Астана күні', '08-30': 'Конституция күні', '10-25': 'Республика күні', '12-16': 'Тәуелсіздік күні', kb: 'Құрбан айт' },
      en: { '01-01': 'New Year', '01-02': 'New Year', '01-07': 'Orthodox Christmas', '03-08': 'International Women’s Day', '03-15': 'Constitution Day', '03-21': 'Nauryz', '03-22': 'Nauryz', '03-23': 'Nauryz', '05-01': 'Unity Day of the People of Kazakhstan', '05-07': 'Defender of the Fatherland Day', '05-09': 'Victory Day', '07-06': 'Capital Day', '08-30': 'Constitution Day', '10-25': 'Republic Day', '12-16': 'Independence Day', kb: 'Kurban Ait' }
    });
    const cy = new Date().getFullYear(), years = [2026, 2027].concat(cy > 2027 ? [cy] : []);
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.y}</label><select data-y>${years.map(y => `<option ${y === Math.max(2027, Math.min(cy, 2027)) ? 'selected' : ''}>${y}</option>`).join('')}</select></div><div><label class="tm-f">${S.wk}</label><select data-w><option value="8">${S.w40}</option><option value="7.2">${S.w36}</option><option value="4.8">${S.w24}</option></select></div></div><div data-out></div><div class="tm-note">${S.note}</div>`);
    const run = () => {
      const y = +g(b, '[data-y]').value, hpd = +g(b, '[data-w]').value, H = hol(y);
      const isHolName = d => { const k = ymd(d).slice(5); if (KURB[y] === ymd(d)) return NM.kb; return NM[k] && H.has(ymd(d)) && (k !== '08-30' || y <= 2025) && (k !== '03-15' || y >= 2027) ? NM[k] : null; };
      const rows = [], cal = [], list = [];
      let TW = 0, TO = 0, qw = 0, qo = 0;
      for (let m = 0; m < 12; m++) {
        let w = 0, o = 0; const n = new Date(y, m + 1, 0).getDate(), first = (new Date(y, m, 1).getDay() + 6) % 7;
        let cells = '<tr>' + '<td></td>'.repeat(first);
        for (let d = 1; d <= n; d++) {
          const dt = new Date(y, m, d), work = isWork(dt), nm = isHolName(dt), tr = !work && !nm && dt.getDay() % 6 !== 0;
          work ? w++ : o++;
          if (nm) list.push([dt, nm]); else if (tr) list.push([dt, S.lo + ' (' + S.tr + ')']);
          const st = work ? '' : nm || tr ? 'background:#fde2e2;color:#b91c1c;font-weight:700' : 'color:#dc2626';
          cells += `<td style="text-align:center;padding:2px;${st}" ${nm ? `title="${esc(nm)}"` : ''}>${d}</td>`;
          if ((first + d) % 7 === 0 && d < n) cells += '</tr><tr>';
        }
        cal.push(`<div style="min-width:200px;flex:1"><b>${S.MS[m]}</b><table style="width:100%;font-size:13px;border-collapse:collapse"><tr>${S.D.map((x, i) => `<th style="font-weight:600;color:${i > 4 ? '#dc2626' : 'var(--muted)'}">${x}</th>`).join('')}</tr>${cells}</tr></table></div>`);
        TW += w; TO += o; qw += w; qo += o;
        rows.push(`<tr><td>${S.MS[m]}</td><td class="r">${w}</td><td class="r">${o}</td><td class="r">${n0(w * hpd, hpd % 1 ? 1 : 0)}</td></tr>`);
        if (m % 3 === 2) { rows.push(`<tr style="background:var(--soft,#f3f6f8)"><td><b>${(m + 1) / 3} ${S.q}</b></td><td class="r"><b>${qw}</b></td><td class="r"><b>${qo}</b></td><td class="r"><b>${n0(qw * hpd, hpd % 1 ? 1 : 0)}</b></td></tr>`); qw = qo = 0; }
      }
      rows.push(`<tr><td><b>${S.tot} ${y}</b></td><td class="r"><b>${TW}</b></td><td class="r"><b>${TO}</b></td><td class="r"><b>${n0(TW * hpd, hpd % 1 ? 1 : 0)}</b></td></tr>`);
      g(b, '[data-out]').innerHTML = `<table class="tm-tbl" style="margin-top:10px"><tr><th>${S.m}</th><th class="r">${S.wd}</th><th class="r">${S.off}</th><th class="r">${S.h}</th></tr>${rows.join('')}</table>
        <h4 style="margin:16px 0 6px">${S.hol}</h4><table class="tm-tbl">${list.map(([d, nm]) => `<tr><td>${fdate(d, { day: 'numeric', month: 'long', weekday: 'short' })}</td><td>${esc(nm)}</td></tr>`).join('')}</table>
        <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:16px">${cal.join('')}</div>`;
    };
    b.addEventListener('change', run); run();
  };

  /* ---------- Взносы ИП за себя ---------- */
  TOOL.ipself = pane => {
    const S = pick({
      ru: { t: 'Взносы ИП за себя', l: 'Сколько ИП платит за себя каждый месяц: ОПВ, ОПВР, СО и ВОСМС. Минимум считается от 1 МЗП, можно указать свой заявленный доход.', y: 'Год', inc: 'Заявленный доход в месяц, ₸', min: 'по минимуму (1 МЗП)', p: 'Платёж', base: 'База', rate: 'Ставка', m: 'В месяц', yr: 'За год', tot: 'Итого', opv: 'ОПВ — пенсионные взносы', opvr: 'ОПВР — работодателя в свою пользу', so: 'СО — социальные отчисления', vosms: 'ВОСМС — медстраховка', knp: 'КНП', note: 'База ОПВ и ОПВР — заявленный доход от 1 до 50 МЗП, база СО — от 1 до 7 МЗП, ВОСМС — 5% от 1,4 МЗП. Платить нужно до 25 числа следующего месяца.', mzp: 'МЗП' },
      kk: { t: 'ЖК-ның өзі үшін жарналары', l: 'ЖК өзі үшін ай сайын не төлейді: МЗЖ, ЖМЗЖ, ӘА және МӘМСҚ жарналары. Ең азы 1 ЕТЖ-дан есептеледі, өз мәлімделген табысыңызды көрсетуге болады.', y: 'Жыл', inc: 'Айлық мәлімделген табыс, ₸', min: 'ең аз (1 ЕТЖ)', p: 'Төлем', base: 'База', rate: 'Мөлшерлеме', m: 'Айына', yr: 'Жылына', tot: 'Барлығы', opv: 'МЗЖ — зейнетақы жарналары', opvr: 'ЖМЗЖ — жұмыс берушінің өз пайдасына', so: 'ӘА — әлеуметтік аударымдар', vosms: 'МӘМСҚ жарналары', knp: 'ТМК', note: 'МЗЖ мен ЖМЗЖ базасы — 1-ден 50 ЕТЖ-ға дейінгі мәлімделген табыс, ӘА базасы — 1-ден 7 ЕТЖ-ға дейін, МӘМСҚ — 1,4 ЕТЖ-ның 5%. Келесі айдың 25-іне дейін төлеу керек.', mzp: 'ЕТЖ' },
      en: { t: 'Sole trader contributions for oneself', l: 'What a sole trader pays for themselves each month: OPV, OPVR, SO and VOSMS. The minimum uses 1 minimum wage; you can enter your own declared income.', y: 'Year', inc: 'Declared monthly income, ₸', min: 'minimum (1 minimum wage)', p: 'Payment', base: 'Base', rate: 'Rate', m: 'Per month', yr: 'Per year', tot: 'Total', opv: 'OPV — pension contributions', opvr: 'OPVR — employer pension contributions for oneself', so: 'SO — social contributions', vosms: 'VOSMS — health insurance', knp: 'KNP', note: 'The OPV and OPVR base is declared income from 1 to 50 minimum wages, the SO base is 1 to 7 minimum wages, VOSMS is 5% of 1.4 minimum wages. Pay by the 25th of the following month.', mzp: 'min. wage' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.y}</label><select data-y>${yOpts()}</select></div><div><label class="tm-f">${S.inc}</label><input data-i inputmode="decimal" placeholder="${S.min}"></div></div><div data-out></div><div class="tm-note">${S.note}</div>`);
    const run = () => {
      const I = IDX[g(b, '[data-y]').value], mzp = I.mzp, inc = val(g(b, '[data-i]')) || mzp;
      const cl = (x, lo, hi) => Math.min(Math.max(x, lo * mzp), hi * mzp);
      const R = [[S.opv, cl(inc, 1, cv('opvMax', 50)), cv('opv', 10) / 100, '010'], [S.opvr, cl(inc, 1, cv('opvMax', 50)), I.opvr, ''], [S.so, cl(inc, 1, cv('soMax', 7)), cv('so', 5) / 100, '012'], [S.vosms, cv('vosmsIpBase', 1.4) * mzp, cv('vosmsIp', 5) / 100, '122']];
      let t = 0;
      const rows = R.map(([n, base, r, k]) => { const v = Math.round(base * r); t += v; return `<tr><td>${n}${k ? `<br><span style="color:var(--muted);font-size:13px">${S.knp} ${k}</span>` : ''}</td><td class="r">${n0(base)} ₸</td><td class="r">${n0(r * 100, r * 100 % 1 ? 1 : 0)}%</td><td class="r"><b>${n0(v)} ₸</b></td><td class="r">${n0(v * 12)} ₸</td></tr>`; }).join('');
      g(b, '[data-out]').innerHTML = `<table class="tm-tbl" style="margin-top:10px"><tr><th>${S.p}</th><th class="r">${S.base}</th><th class="r">${S.rate}</th><th class="r">${S.m}</th><th class="r">${S.yr}</th></tr>${rows}<tr><td><b>${S.tot}</b></td><td></td><td></td><td class="r"><b>${n0(t)} ₸</b></td><td class="r"><b>${n0(t * 12)} ₸</b></td></tr></table><div class="tm-note">${S.mzp} ${g(b, '[data-y]').value}: ${n0(mzp)} ₸</div>`;
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  /* ---------- Пеня ---------- */
  TOOL.penya = pane => {
    const S = pick({
      ru: { t: 'Калькулятор пени', l: 'Пеня за просрочку налогов и соцплатежей — 1,25 базовой ставки Нацбанка за каждый день. Также можно посчитать неустойку по договору.', k: 'Что считаем', tx: 'Пеня по налогам и платежам в бюджет', ct: 'Неустойка по договору', sum: 'Сумма долга, ₸', from: 'Срок уплаты был', to: 'Дата оплаты', br: 'Базовая ставка НБ РК, %', cr: 'Неустойка, % в день', cap: 'Не больше, % от долга (0 — без предела)', days: 'Дней просрочки', rate: 'Ставка пени в день', res: 'Пеня', tot: 'Долг вместе с пеней', bad: 'Дата оплаты должна быть позже срока уплаты.', note: 'Пеня начисляется со дня, следующего за сроком уплаты, по день оплаты включительно. Если базовая ставка за период менялась, посчитайте каждый отрезок отдельно по своей ставке. Базовая ставка с конца октября 2026 года — 15,75%.', ntc: 'Размер неустойки задаёт договор. Суд может уменьшить явно завышенную неустойку.' },
      kk: { t: 'Өсімпұл калькуляторы', l: 'Салықтар мен әлеуметтік төлемдерді кешіктіргені үшін өсімпұл — әр күнге Ұлттық банктің базалық мөлшерлемесінің 1,25 еселенген мөлшері. Шарт бойынша тұрақсыздық айыбын да есептеуге болады.', k: 'Нені есептейміз', tx: 'Салықтар мен бюджетке төлемдер бойынша өсімпұл', ct: 'Шарт бойынша тұрақсыздық айыбы', sum: 'Берешек сомасы, ₸', from: 'Төлеу мерзімі', to: 'Төлеген күн', br: 'ҚР ҰБ базалық мөлшерлемесі, %', cr: 'Тұрақсыздық айыбы, күніне %', cap: 'Берешектің %-нан аспайды (0 — шексіз)', days: 'Кешіктірілген күн', rate: 'Күнделікті өсімпұл мөлшерлемесі', res: 'Өсімпұл', tot: 'Берешек өсімпұлмен бірге', bad: 'Төлеген күн төлеу мерзімінен кейін болуы керек.', note: 'Өсімпұл төлеу мерзімінен кейінгі күннен бастап төлеген күнді қоса алғанда есептеледі. Кезең ішінде базалық мөлшерлеме өзгерсе, әр бөлікті өз мөлшерлемесімен бөлек есептеңіз. 2026 жылғы қазанның соңынан базалық мөлшерлеме — 15,75%.', ntc: 'Тұрақсыздық айыбының мөлшерін шарт белгілейді. Сот тым жоғары айыпты азайта алады.' },
      en: { t: 'Late payment penalty calculator', l: 'The penalty for late taxes and social payments is 1.25 times the National Bank base rate for each day. You can also work out a contractual penalty.', k: 'What to calculate', tx: 'Penalty on taxes and budget payments', ct: 'Contractual penalty', sum: 'Amount owed, ₸', from: 'Payment was due', to: 'Payment date', br: 'NBK base rate, %', cr: 'Penalty, % per day', cap: 'No more than, % of the debt (0 — no cap)', days: 'Days overdue', rate: 'Daily penalty rate', res: 'Penalty', tot: 'Debt with penalty', bad: 'The payment date must be after the due date.', note: 'The penalty accrues from the day after the due date up to and including the payment date. If the base rate changed during the period, calculate each part separately at its own rate. The base rate since late October 2026 is 15.75%.', ntc: 'The contract sets the penalty amount. A court may reduce a clearly excessive penalty.' }
    });
    const t0 = new Date(Date.now() + 5 * 3600e3), iso = d => d.toISOString().slice(0, 10), a0 = new Date(t0); a0.setDate(a0.getDate() - 30);
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div><label class="tm-f">${S.k}</label><select data-k><option value="t">${S.tx}</option><option value="c">${S.ct}</option></select></div><div><label class="tm-f">${S.sum}</label><input data-s inputmode="decimal" value="100 000"></div></div>
      <div class="tm-row"><div><label class="tm-f">${S.from}</label><input type="date" data-a value="${iso(a0)}"></div><div><label class="tm-f">${S.to}</label><input type="date" data-b value="${iso(t0)}"></div></div>
      <div class="tm-row" data-rt><div><label class="tm-f">${S.br}</label><input data-br inputmode="decimal" value="${String((window.TOOLO_RATES && window.TOOLO_RATES.baseRate) || 15.75).replace('.', ',')}"></div></div>
      <div class="tm-row" data-rc style="display:none"><div><label class="tm-f">${S.cr}</label><input data-cr inputmode="decimal" value="0,1"></div><div><label class="tm-f">${S.cap}</label><input data-cap inputmode="decimal" value="10"></div></div><div data-out></div><div class="tm-note" data-n></div>`);
    const run = () => {
      const c = g(b, '[data-k]').value === 'c', out = g(b, '[data-out]');
      g(b, '[data-rt]').style.display = c ? 'none' : ''; g(b, '[data-rc]').style.display = c ? '' : 'none'; g(b, '[data-n]').textContent = c ? S.ntc : S.note;
      const s = val(g(b, '[data-s]')) || 0, a = new Date(g(b, '[data-a]').value + 'T00:00:00'), z = new Date(g(b, '[data-b]').value + 'T00:00:00');
      if (isNaN(a) || isNaN(z) || !(s > 0)) { out.innerHTML = ''; return; }
      if (z <= a) { T.msg(out, S.bad, 'bad'); return; }
      const days = Math.round((z - a) / 864e5);
      const r = c ? (val(g(b, '[data-cr]')) || 0) / 100 : (val(g(b, '[data-br]')) || 0) * cv('penK', 1.25) / 100 / 365;
      let p = s * r * days; const cap = val(g(b, '[data-cap]')) || 0; if (c && cap > 0) p = Math.min(p, s * cap / 100);
      const row = (l, v) => `<tr><td>${l}</td><td class="r">${v}</td></tr>`;
      out.innerHTML = `<table class="tm-tbl" style="margin-top:10px">${row(S.days, '<b>' + days + '</b>')}${row(S.rate, n0(r * 100, 5) + '%')}${row(S.res, '<b>' + n0(p, 2) + ' ₸</b>')}${row(S.tot, n0(s + p, 2) + ' ₸')}</table>`;
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  /* ---------- Подборки инструментов ---------- */
  const SETS = {
    buh: ['/kalkulyator-zarplaty', '/kalkulyator-nds', '/kalkulyator-otpusknyh', '/kalkulyator-dekretnyh', '/komandirovochnye-sutochnye', '/proizvodstvennyy-kalendar-2027', '/kalendar-buhgaltera', '/kalkulyator-peni', '/platezhnoe-poruchenie', '/schet-na-oplatu-i-akt', '/spravochnik-knp-kbk', '/proverka-kontragenta', '/sverka-excel', '/summa-propisyu', '/mrp-i-mzp-2027', '/kalkulyator-stazha'],
    ip: ['/nalog-ip-910', '/vznosy-ip-za-sebya', '/schet-na-oplatu-i-akt', '/platezhnoe-poruchenie', '/proverka-kontragenta', '/proverka-kompanii-po-bin', '/kalkulyator-nds', '/kalendar-buhgaltera', '/kalkulyator-peni', '/mrp-i-mzp-2027', '/generator-qr-koda', '/kalkulyator-poshliny-na-posylki', '/nalog-na-transport', '/kreditnyy-kalkulyator'],
    stud: ['/kalkulyator-ent', '/kalkulyator-gpa', '/podschet-slov', '/proverka-orfografii', '/perevodchik-kazakhskiy', '/transliteraciya', '/sinonimy-antonimy', '/word-v-pdf', '/obedinit-pdf', '/foto-v-pdf', '/raspoznat-tekst-ocr', '/generator-prezentaciy-ii', '/ii-chat', '/kalkulyator-vozrasta']
  };
  TOOL.picks = async (pane, opts = {}) => {
    pane.innerHTML = '<div class="tm-msg"><span class="tm-spin"></span></div>';
    const has = () => typeof TOOLO_TOOLS !== 'undefined';
    if (!has()) { try { await T.load('/assets/catalog.js'); } catch (e) {} }
    const all = has() ? TOOLO_TOOLS : [], tr = window.tooloT || (s => s), lp = window.tooloPath || (s => s);
    const list = (SETS[opts.set] || []).map(u => all.find(x => x.url === u)).filter(Boolean);
    pane.innerHTML = `<div class="tm-links">${list.map(x => `<a href="${lp(x.url)}"><i>${x.ico || '•'}</i><b>${esc(tr(x.t))}</b><span>${esc(tr(x.d))}</span></a>`).join('')}</div>`;
  };

  T.kz = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = '';
    const p = document.createElement('div'); c.appendChild(p);
    (TOOL[opts.only] || TOOL.mrp)(p, opts);
  };
  T.kzWords = words;
})(window.TM);
