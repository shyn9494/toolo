/* toolo — обратный калькулятор кредита: реальная ставка (ГЭСВ) по платежу, сумме и сроку.
   Для кредитов наличными и рассрочки в магазине. Всё считается в браузере. */
(function (T) {
  'use strict';
  const LG = () => window.TOOLO_LANG || 'ru';
  const L = o => o[LG()] || o.ru;
  const g = (b, s) => b.querySelector(s);
  // Предельные ГЭСВ (АРРФР и Нацбанк, совместное постановление; проверено 26.12.2026)
  const CAP = { unsec: 46, sec: 35, mort: 25, mfo: 46 };
  const num = v => +String(v || '').replace(/\s/g, '').replace(',', '.') || 0;
  const money = n => Math.round(n).toLocaleString('ru-RU') + ' ₸';
  const pct = n => (Math.round(n * 10) / 10).toLocaleString('ru-RU') + '%';
  // месячная ставка r, при которой n равных платежей pay гасят сумму net: net = pay·(1−(1+r)^−n)/r
  function rate(net, pay, n) {
    if (!(net > 0 && pay > 0 && n > 0)) return NaN;
    if (pay * n <= net + 0.5) return 0;
    const f = r => pay * (1 - Math.pow(1 + r, -n)) / r - net;
    let lo = 1e-9, hi = 1;
    while (f(hi) > 0 && hi < 50) hi *= 2;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  T.loan = function (c) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = `<div class="tm-box"><h3 style="margin-top:0">${L({ ru: 'Реальная ставка по кредиту', kk: 'Несиенің нақты мөлшерлемесі', en: 'Real loan rate' })}</h3>
      <p class="tm-lead">${L({ ru: 'Знаете платёж и срок, но не знаете процент? Введите цифры из приложения банка — посчитаем реальную годовую ставку и переплату.', kk: 'Төлем мен мерзімді білесіз, бірақ пайызын білмейсіз бе? Банк қосымшасындағы сандарды енгізіңіз — нақты жылдық мөлшерлеме мен артық төлемді есептейміз.', en: 'Know the payment and term but not the rate? Enter the numbers from your banking app and get the real annual rate and overpayment.' })}</p>
      <div class="tm-chips" data-m><button type="button" data-v="cash" class="on">${L({ ru: 'Кредит наличными', kk: 'Қолма-қол несие', en: 'Cash loan' })}</button><button type="button" data-v="shop">${L({ ru: 'Рассрочка или кредит на товар', kk: 'Бөліп төлеу не тауарға несие', en: 'Instalments for a purchase' })}</button></div>
      <div data-cash><div class="tm-row">
        <div><label class="tm-f" for="ln-s">${L({ ru: 'Сумма кредита, ₸', kk: 'Несие сомасы, ₸', en: 'Loan amount, ₸' })}</label><input id="ln-s" data-k="s" inputmode="decimal" value="1 000 000"></div>
        <div><label class="tm-f" for="ln-f">${L({ ru: 'Комиссии и страховка, удержанные сразу, ₸', kk: 'Бірден ұсталған комиссия мен сақтандыру, ₸', en: 'Upfront fees and insurance, ₸' })}</label><input id="ln-f" data-k="f" inputmode="decimal" value="0"></div>
      </div></div>
      <div data-shop hidden><div class="tm-row">
        <div><label class="tm-f" for="ln-c">${L({ ru: 'Цена при оплате сразу, ₸', kk: 'Бірден төлегендегі баға, ₸', en: 'Price if paid at once, ₸' })}</label><input id="ln-c" data-k="c" inputmode="decimal" value="300 000"></div>
        <div><label class="tm-f" for="ln-dp">${L({ ru: 'Первый взнос, ₸', kk: 'Алғашқы жарна, ₸', en: 'Down payment, ₸' })}</label><input id="ln-dp" data-k="dp" inputmode="decimal" value="0"></div>
      </div><p class="tm-note">${L({ ru: 'Цену «сразу» узнайте у продавца или на сайте магазина без рассрочки: разница с ценой в рассрочку — это скрытый процент.', kk: '«Бірден» бағасын сатушыдан не дүкен сайтынан біліңіз: бөліп төлеу бағасымен айырмашылық — жасырын пайыз.', en: 'Ask the shop for the pay-at-once price: the difference from the instalment price is a hidden interest.' })}</p></div>
      <div class="tm-row">
        <div><label class="tm-f" for="ln-p">${L({ ru: 'Ежемесячный платёж, ₸', kk: 'Ай сайынғы төлем, ₸', en: 'Monthly payment, ₸' })}</label><input id="ln-p" data-k="p" inputmode="decimal" value="58 000"></div>
        <div><label class="tm-f" for="ln-n">${L({ ru: 'Срок, месяцев', kk: 'Мерзімі, ай', en: 'Term, months' })}</label><input id="ln-n" data-k="n" inputmode="numeric" value="24"></div>
        <div><label class="tm-f" for="ln-t">${L({ ru: 'Вид займа', kk: 'Қарыз түрі', en: 'Loan type' })}</label><select id="ln-t" data-k="t">
          <option value="unsec">${L({ ru: 'Беззалоговый (предел 46%)', kk: 'Кепілсіз (шегі 46%)', en: 'Unsecured (cap 46%)' })}</option>
          <option value="sec">${L({ ru: 'С залогом (предел 35%)', kk: 'Кепілмен (шегі 35%)', en: 'Secured (cap 35%)' })}</option>
          <option value="mort">${L({ ru: 'Ипотека (предел 25%)', kk: 'Ипотека (шегі 25%)', en: 'Mortgage (cap 25%)' })}</option>
          <option value="mfo">${L({ ru: 'Микрокредит МФО (предел 46%)', kk: 'МҚҰ микронесиесі (шегі 46%)', en: 'Microloan (cap 46%)' })}</option></select></div>
      </div>
      <div data-out style="margin-top:14px"></div>
      <p class="tm-note">${L({ ru: 'Расчёт приблизительный: для равных ежемесячных платежей, без учёта точных дат. Точная ГЭСВ указана в договоре и графике платежей — банк обязан её показать. Предельные ставки: совместное постановление АРРФР и Нацбанка РК, проверено 26.12.2026.', kk: 'Есеп шамамен: тең ай сайынғы төлемдер үшін, нақты күндерсіз. Нақты ЖТСМ шартта және төлем кестесінде көрсетіледі — банк оны көрсетуге міндетті. Шекті мөлшерлемелер: ҚНРДА мен ҚР Ұлттық банкінің бірлескен қаулысы, 26.12.2026 тексерілді.', en: 'An estimate for equal monthly payments, ignoring exact dates. The exact effective rate (GESV) is in your contract and schedule — the bank must show it. Caps: joint resolution of the ARDFM and the National Bank, checked 26.12.2026.' })}</p></div>`;
    const box = c.firstElementChild; let mode = 'cash';
    const v = k => g(box, `[data-k="${k}"]`).value;
    function calc() {
      const n = Math.round(num(v('n'))), pay = num(v('p')), out = g(box, '[data-out]');
      let net, label;
      if (mode === 'cash') { net = num(v('s')) - num(v('f')); label = L({ ru: 'на руки', kk: 'қолға', en: 'received' }); }
      else { net = num(v('c')) - num(v('dp')); label = L({ ru: 'фактически в долг', kk: 'іс жүзінде қарызға', en: 'actually borrowed' }); }
      const r = rate(net, pay, n);
      if (!isFinite(r)) { out.innerHTML = `<div class="tm-msg">${L({ ru: 'Заполните сумму, платёж и срок.', kk: 'Соманы, төлемді және мерзімді толтырыңыз.', en: 'Enter the amount, payment and term.' })}</div>`; return; }
      const total = pay * n, over = total - net, eff = (Math.pow(1 + r, 12) - 1) * 100, nom = r * 12 * 100, cap = CAP[v('t')];
      if (r === 0) { out.innerHTML = `<div class="tm-msg ok">✅ ${L({ ru: 'Переплаты нет: вы вернёте не больше, чем получили. Это настоящая беспроцентная рассрочка.', kk: 'Артық төлем жоқ: алғаныңыздан артық қайтармайсыз. Бұл нағыз пайызсыз бөліп төлеу.', en: 'No overpayment: you repay no more than you got. A genuine interest-free plan.' })}</div>`; return; }
      const bad = eff > cap + 0.05;
      out.innerHTML = `<div class="tm-kv">
        <div><span class="k">${L({ ru: 'Реальная годовая ставка (ГЭСВ)', kk: 'Нақты жылдық мөлшерлеме (ЖТСМ)', en: 'Real annual rate (effective)' })}</span><b class="v" style="display:block;font-size:24px;color:${bad ? '#d93025' : eff > 30 ? '#b45309' : 'var(--ink)'}">≈ ${pct(eff)}</b></div>
        <div><span class="k">${L({ ru: 'Номинальная ставка', kk: 'Номиналды мөлшерлеме', en: 'Nominal rate' })}</span><b class="v" style="display:block">≈ ${pct(nom)}</b></div>
        <div><span class="k">${L({ ru: 'Сумма', kk: 'Сома', en: 'Amount' })} ${label}</span><b class="v" style="display:block">${money(net)}</b></div>
        <div><span class="k">${L({ ru: 'Всего выплатите', kk: 'Барлығы төлейсіз', en: 'Total to repay' })}</span><b class="v" style="display:block">${money(total)}</b></div>
        <div><span class="k">${L({ ru: 'Переплата', kk: 'Артық төлем', en: 'Overpayment' })}</span><b class="v" style="display:block">${money(over)} (${pct(over / net * 100)})</b></div></div>
        <div class="tm-msg ${bad ? 'bad' : ''}" style="margin-top:10px">${bad ? '⚠️ ' + L({ ru: `Ставка выше предела ${cap}% для этого вида займа. Проверьте график платежей и ГЭСВ в договоре: возможно, в платёж включены страховка или услуги. Вопрос можно задать банку или направить жалобу в АРРФР.`, kk: `Мөлшерлеме осы қарыз түрі үшін ${cap}% шегінен жоғары. Төлем кестесі мен шарттағы ЖТСМ-ді тексеріңіз: төлемге сақтандыру не қызметтер қосылған болуы мүмкін. Банктен сұрауға не ҚНРДА-ға шағым жіберуге болады.`, en: `The rate is above the ${cap}% cap for this loan type. Check the schedule and the effective rate in your contract: insurance or services may be included. Ask the bank or file a complaint with the ARDFM.` }) : L({ ru: `В пределах лимита ${cap}% для этого вида займа.`, kk: `Осы қарыз түрі үшін ${cap}% шегінде.`, en: `Within the ${cap}% cap for this loan type.` })}</div>`;
    }
    box.addEventListener('input', calc); box.addEventListener('change', calc);
    g(box, '[data-m]').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; mode = b.dataset.v; T.qa('[data-v]', box).forEach(x => x.classList.toggle('on', x === b)); g(box, '[data-cash]').hidden = mode !== 'cash'; g(box, '[data-shop]').hidden = mode !== 'shop'; if (mode === 'shop') { g(box, '[data-k="p"]').value = '14 000'; g(box, '[data-k="n"]').value = '24'; } else { g(box, '[data-k="p"]').value = '58 000'; } calc(); };
    calc();
  };
})(window.TM);
