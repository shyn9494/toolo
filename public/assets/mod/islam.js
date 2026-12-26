/* toolo — Ислам: намаз и кибла (ядро на главной), праздники, пособие по намазу, закят. */
(function (T) {
  'use strict';
  const esc = T.esc, num = T.num;
  const TOOLS = [
    { id: 'namaz', t: 'Намаз и кибла', ico: '🕌' },
    { id: 'holidays', t: 'Праздники', ico: '🌙' },
    { id: 'guide', t: 'Пособие по намазу', ico: '📖' },
    { id: 'zakat', t: 'Закят', ico: '💚' }
  ];
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);

  // Даты по календарю Умм аль-Кура; официальные даты ДУМК, где они уже объявлены.
  const DUMK = { 2026: { r1: '2026-02-19', qadr: '2026-03-17', eid: '2026-03-20', kurban: '2026-05-27' }, 2027: { r1: '2027-02-08', qadr: '2027-03-06', eid: '2027-03-09', arafa: '2027-05-15', kurban: '2027-05-16' } };
  try { const IS = window.TOOLO_RATES && window.TOOLO_RATES.islam; if (IS) Object.entries(IS).forEach(([y, v]) => { DUMK[y] = Object.assign({}, DUMK[y] || {}, v || {}); }); } catch (e) {}
  const HOL = [
    ['miraj', 7, 27, 'Мирадж түні — Ночь вознесения', 'Ночь чудесного путешествия и вознесения Пророка ﷺ. Ночь накануне даты.'],
    ['baraat', 8, 15, 'Бараат түні — Ночь очищения', 'Ночь прощения и молитв в середине месяца Шаабан. Ночь накануне даты.'],
    ['r1', 9, 1, 'Начало месяца Рамазан', 'Первый день поста. Сухур — до утреннего азана, ауызашар — после вечернего.'],
    ['qadr', 9, 27, 'Қадір түні — Ночь предопределения', 'Ночь ниспослания Корана, «лучше тысячи месяцев». Ночь накануне даты.'],
    ['eid', 10, 1, 'Ораза айт', 'Праздник разговения. До праздничного намаза выплачивается пітір садақа.'],
    ['arafa', 12, 9, 'День Арафа', 'Канун Курбан айта, желательный пост для тех, кто не в хадже.'],
    ['kurban', 12, 10, 'Құрбан айт', 'Праздник жертвоприношения. Первый день — выходной в Казахстане.'],
    ['hijra', 1, 1, 'Хиджра — Новый год по исламскому календарю', 'Начало месяца Мухаррам.'],
    ['ashura', 1, 10, 'Ашура', 'Десятый день Мухаррама, желательный пост.'],
    ['mawlid', 3, 12, 'Мәуліт — день рождения Пророка ﷺ', 'Отмечается в месяц Раби аль-Авваль.']
  ];
  function hijriDates(year) {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric' }), out = [];
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
      const p = Object.fromEntries(f.formatToParts(d).map(x => [x.type, x.value]));
      HOL.forEach(([id, m, day, t, desc]) => { if (+p.month === m && +p.day === day) out.push({ id, date: d.toISOString().slice(0, 10), t, desc }); });
    }
    const off = DUMK[year] || {};
    out.forEach(h => { if (off[h.id]) { h.date = off[h.id]; h.dumk = true; } });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  const fmtD = iso => { const d = new Date(iso + 'T12:00'); return d.toLocaleDateString(({en:'en-GB',kk:'kk-KZ'})[window.TOOLO_LANG]||'ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }); };

  const TOOL = {};
  TOOL.namaz = pane => {
    if (typeof window.renderIslamCore === 'function') {
      const c = document.createElement('div'); pane.appendChild(c); window.renderIslamCore(c);
      c.querySelectorAll('h1.ttl, p.sub').forEach(x => x.remove());
    } else pane.innerHTML = '<div class="tm-box"><a href="/vremya-namaza">Время намаза →</a> · <a href="/napravlenie-kibly">Направление киблы →</a></div>';
  };

  TOOL.holidays = pane => {
    const y = new Date().getFullYear();
    const b = box(pane, 'Исламские праздники', 'Даты по лунному календарю. Духовное управление мусульман Казахстана может уточнить дату на день — по наблюдению луны.',
      `<div class="tm-chips" data-y>${[y - 1, y, y + 1].map(v => `<button type="button" data-yr="${v}" class="${v === y ? 'on' : ''}">${v}</button>`).join('')}</div><div data-out></div>`);
    const draw = yr => {
      const today = new Date().toISOString().slice(0, 10), list = hijriDates(yr);
      const next = list.find(h => h.date >= today);
      g(b, '[data-out]').innerHTML = (next && yr === y ? `<div class="tm-msg ok">Ближайший: <b>${next.t}</b> — ${fmtD(next.date)}, через ${Math.round((new Date(next.date) - new Date(today)) / 864e5)} дн.</div>` : '') +
        `<table class="tm-tbl"><tr><th>Дата</th><th>Событие</th></tr>${list.map(h => `<tr style="${h.date < today && yr === y ? 'opacity:.55' : ''}"><td style="white-space:nowrap"><b>${fmtD(h.date)}</b>${h.dumk ? '<div style="font-size:11px;color:var(--ok)">дата ДУМК</div>' : ''}</td><td><b>${h.t}</b><div style="font-size:13px;color:var(--muted)">${h.desc}</div></td></tr>`).join('')}</table>
        <div class="tm-note">Расчёт по календарю Умм аль-Кура. Отмеченные даты подтверждены календарём ДУМК (muftyat.kz).</div>`;
    };
    b.addEventListener('click', e => { const c = e.target.closest('[data-yr]'); if (c) { T.qa('[data-yr]', b).forEach(x => x.classList.toggle('on', x === c)); draw(+c.dataset.yr); } });
    draw(y);
  };

  TOOL.guide = pane => {
    box(pane, 'Пособие по намазу', 'Краткое пошаговое руководство по ханафитскому мазхабу, которого придерживается ДУМК. Для обучения лучше обратиться к имаму мечети.', `
      <h3 style="margin-top:6px">Количество ракагатов</h3>
      <table class="tm-tbl"><tr><th>Намаз</th><th>Сүннет (до)</th><th>Парыз</th><th>Сүннет (после)</th><th>Уәжіп</th></tr>
      <tr><td><b>Таң (Фаджр)</b></td><td>2</td><td>2</td><td>—</td><td>—</td></tr>
      <tr><td><b>Бесін (Зухр)</b></td><td>4</td><td>4</td><td>2</td><td>—</td></tr>
      <tr><td><b>Екінті (Аср)</b></td><td>4*</td><td>4</td><td>—</td><td>—</td></tr>
      <tr><td><b>Ақшам (Магриб)</b></td><td>—</td><td>3</td><td>2</td><td>—</td></tr>
      <tr><td><b>Құптан (Иша)</b></td><td>4*</td><td>4</td><td>2</td><td>Витр — 3</td></tr>
      <tr><td><b>Жұма</b></td><td>4</td><td>2 (в мечети)</td><td>4</td><td>—</td></tr></table>
      <div class="tm-note">* — желательная (ғайр муақкад) сунна.</div>
      <h3 style="margin-top:18px">Перед намазом — дәрет (омовение)</h3>
      <ol style="line-height:1.7;padding-left:20px;margin:6px 0">
        <li>Намерение (ният) совершить омовение и «Бисмиллаһ».</li><li>Вымыть руки до запястий — 3 раза.</li><li>Прополоскать рот — 3 раза.</li><li>Промыть нос — 3 раза.</li><li>Умыть лицо — от линии волос до подбородка и от уха до уха — 3 раза.</li><li>Вымыть руки до локтей включительно, начиная с правой — 3 раза.</li><li>Протереть влажной рукой голову (масх), уши и шею — 1 раз.</li><li>Вымыть ноги до щиколоток включительно, начиная с правой — 3 раза.</li></ol>
      <h3 style="margin-top:18px">Как совершается двухракагатный намаз</h3>
      <ol style="line-height:1.7;padding-left:20px;margin:6px 0">
        <li><b>Ният</b> — намерение сердцем, какой намаз совершается. Встать лицом к кибле.</li>
        <li><b>Тахрим-такбир</b>: поднять руки к ушам (женщины — к плечам) и сказать «Аллаһу акбар». Руки сложить: правую на левую ниже пупка (женщины — на груди).</li>
        <li><b>Қиям</b> (стояние): про себя читается «Субханака…», «Ағузу…», «Бисмиллаһ…», сура «Аль-Фатиха», затем ещё сура или не менее трёх аятов.</li>
        <li><b>Рукуғ</b> (поясной поклон): «Аллаһу акбар», поклон, трижды «Субхана Раббияль-Азым».</li>
        <li>Выпрямиться: «Сами‘аллаһу лиман хамидаһ», затем «Раббана ляка-ль-хамд».</li>
        <li><b>Сәжде</b> (земной поклон) дважды: «Аллаһу акбар», в каждом — трижды «Субхана Раббияль-А‘ля»; между ними короткое сидение.</li>
        <li>Встать на второй ракагат и повторить пункты 3–6 (без «Субханака»).</li>
        <li><b>Отырыс</b> (сидение): прочитать «Әт-тахият», «Салауат» и дұға.</li>
        <li><b>Сәлем</b>: повернуть голову направо — «Әс-сәләму ‘аләйкум уа рахматуллаһ», затем налево.</li></ol>
      <div class="tm-note">В трёх- и четырёхракагатных намазах после второго ракагата читается только «Әт-тахият», затем встают и продолжают. Подробные тексты дұға и обучение — на <a href="https://www.muftyat.kz" target="_blank" rel="noopener">muftyat.kz</a> и в мечетях вашего города.</div>`);
  };

  TOOL.zakat = pane => {
    const b = box(pane, 'Калькулятор закята', 'Закят — 2,5% от имущества, которое пробыло в собственности лунный год и превышает нисаб (стоимость 85 г золота).',
      `<div class="tm-row"><div><label class="tm-f">Наличные и деньги на счетах, ₸</label><input data-a value="0" inputmode="decimal"></div><div><label class="tm-f">Золото и серебро (по стоимости), ₸</label><input data-b value="0" inputmode="decimal"></div><div><label class="tm-f">Товары для продажи, ₸</label><input data-c value="0" inputmode="decimal"></div><div><label class="tm-f">Долги, которые вам вернут, ₸</label><input data-d value="0" inputmode="decimal"></div><div><label class="tm-f">Ваши долги к оплате, ₸</label><input data-e value="0" inputmode="decimal"></div></div>
      <div data-n></div><div data-out></div>
      <div class="tm-note">Жильё, автомобиль для себя, одежда и вещи обихода закятом не облагаются. Нисаб и размер пітір садақа на год официально объявляет ДУМК — сверяйтесь с muftyat.kz.</div>`);
    let nisab = null;
    const run = () => {
      const v = s => parseFloat(g(b, s).value.replace(/\s/g, '').replace(',', '.')) || 0;
      const total = v('[data-a]') + v('[data-b]') + v('[data-c]') + v('[data-d]') - v('[data-e]');
      if (nisab == null) return;
      g(b, '[data-out]').innerHTML = total >= nisab
        ? `<div class="tm-kv"><div><div class="k">Облагаемое имущество</div><div class="v">${num(total, 0)} ₸</div></div><div><div class="k">Закят к выплате (2,5%)</div><div class="v tm-up">${num(total * 0.025, 0)} ₸</div></div></div>`
        : `<div class="tm-msg">Имущество (${num(Math.max(0, total), 0)} ₸) меньше нисаба — закят не обязателен.</div>`;
    };
    (async () => {
      const [q, r] = await Promise.all([T.json('/api/data?s=quotes&list=GC=F', 15000), T.json('/api/data?s=nbk', 15000)]);
      const gold = q && q.quotes && q.quotes[0], usd = r && r.rates && (r.rates.find(x => x.code === 'USD') || {}).rate;
      if (gold && usd) { nisab = gold.price / 31.1034768 * 85 * usd; g(b, '[data-n]').innerHTML = `<div class="tm-msg">Нисаб сегодня: <b>${num(nisab, 0)} ₸</b> (85 г золота по бирже, $${num(gold.price, 0)}/унция, курс ${num(usd, 2)} ₸)</div>`; }
      else { nisab = null; g(b, '[data-out]').innerHTML = ''; g(b, '[data-n]').innerHTML = '<div class="tm-msg warn">Не удалось получить цену золота — нисаб уточните на muftyat.kz.</div>'; }
      run();
    })();
    b.addEventListener('input', run);
  };

  T.islam = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Ислам</h1><p class="sub">Время намаза, кибла, праздники, пособие по намазу и закят</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'islam');
  };
})(window.TM);
