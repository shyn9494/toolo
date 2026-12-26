/* toolo — Проверки: ИИН/БИН, Казпочта, госуслуги и справки, самолёты и табло, IMEI, телефон, e-mail. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const TOOLS = [
    { id: 'iin', t: 'ИИН / БИН', ico: '🆔' },
    { id: 'post', t: 'Казпочта', ico: '📦' },
    { id: 'gov', t: 'Госуслуги', ico: '🏛️' },
    { id: 'spravki', t: 'Справки eGov', ico: '📑' },
    { id: 'air', t: 'Самолёты и табло', ico: '✈️' },
    { id: 'imei', t: 'IMEI', ico: '📱' },
    { id: 'phone', t: 'Телефон и e-mail', ico: '☎️' }
  ];
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  const links = arr => `<div class="tm-links">${arr.map(([u, t, d, k]) => `<a href="${u}" target="_blank" rel="noopener">${k ? `<i>${k}</i>` : ''}<b>${t} ↗</b><span>${d}</span></a>`).join('')}</div>`;

  // ---- ИИН / БИН ----
  function checksum(d) {
    let s = 0; for (let i = 0; i < 11; i++) s += d[i] * (i + 1);
    let c = s % 11;
    if (c === 10) { s = 0; for (let i = 0; i < 11; i++) s += d[i] * (((i + 2) % 11) + 1); c = s % 11; if (c === 10) return -1; }
    return c;
  }
  T.checkIIN = v => {
    v = String(v).replace(/\D/g, '');
    if (v.length !== 12) return { ok: false, msg: 'Нужно ровно 12 цифр' };
    const d = [...v].map(Number), cs = checksum(d);
    const r = { v, csOk: cs !== -1 && cs === d[11], cs };
    if (d[4] >= 4) { // БИН
      const mm = +v.slice(2, 4);
      r.kind = 'БИН';
      r.rows = [
        ['Тип номера', 'БИН — юридическое лицо или ИП(С)'],
        ['Регистрация', mm >= 1 && mm <= 12 ? `${['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'][mm - 1]} ${+v.slice(0, 2) > 50 ? 19 : 20}${v.slice(0, 2)} г.` : 'месяц указан неверно'],
        ['Вид', { 4: 'Юридическое лицо — резидент', 5: 'Юридическое лицо — нерезидент', 6: 'ИП в форме совместного предпринимательства' }[d[4]] || '—'],
        ['Подразделение', { 0: 'Головное подразделение', 1: 'Филиал', 2: 'Представительство', 3: 'Крестьянское (фермерское) хозяйство' }[d[5]] || '—'],
        ['Порядковый номер', v.slice(6, 11)]
      ];
      r.ok = r.csOk && mm >= 1 && mm <= 12;
    } else { // ИИН
      const c = d[6], yy = +v.slice(0, 2), mm = +v.slice(2, 4), dd = +v.slice(4, 6);
      const cent = { 1: 1800, 2: 1800, 3: 1900, 4: 1900, 5: 2000, 6: 2000 }[c];
      const y = cent ? cent + yy : null, bd = y ? new Date(y, mm - 1, dd) : null;
      const dateOk = bd && bd.getMonth() === mm - 1 && bd.getDate() === dd;
      r.kind = 'ИИН';
      const now = new Date(); let age = null;
      if (dateOk) { age = now.getFullYear() - y; if (now < new Date(now.getFullYear(), mm - 1, dd)) age--; }
      r.rows = [
        ['Тип номера', 'ИИН — физическое лицо'],
        ['Дата рождения', dateOk ? `${String(dd).padStart(2, '0')}.${String(mm).padStart(2, '0')}.${y}` : 'дата в номере некорректна'],
        ['Возраст', age != null ? age + ' ' + (age % 10 === 1 && age % 100 !== 11 ? 'год' : [2, 3, 4].includes(age % 10) && ![12, 13, 14].includes(age % 100) ? 'года' : 'лет') : '—'],
        ['Пол', cent ? (c % 2 ? 'мужской' : 'женский') : '— (7-я цифра 0: номер выдан иностранцу или до 2007 г. по особым правилам)'],
        ['Век рождения', cent ? `${cent / 100 + 1}-й век (7-я цифра ${c})` : '—']
      ];
      r.ok = r.csOk && dateOk;
    }
    return r;
  };
  const TOOL = {};
  TOOL.iin = pane => {
    const b = box(pane, 'Проверка и расшифровка ИИН / БИН', 'Проверяет контрольную цифру и показывает, что зашифровано в номере.',
      `<div class="tm-row"><div><label class="tm-f">ИИН или БИН (12 цифр)</label><input data-v inputmode="numeric" maxlength="15" placeholder="000000000000"></div></div><div data-out></div>`);
    const run = () => {
      const v = g(b, '[data-v]').value.replace(/\D/g, ''), out = g(b, '[data-out]');
      if (v.length < 12) { out.innerHTML = v ? `<div class="tm-note">Введено ${v.length} из 12 цифр</div>` : ''; return; }
      const r = T.checkIIN(v);
      out.innerHTML = `<div class="tm-msg ${r.ok ? 'ok' : 'bad'}">${r.ok ? `✅ ${r.kind} корректен — контрольная цифра сходится.` : `❌ ${r.kind} с ошибкой: ${!r.csOk ? (r.cs === -1 ? 'номер не может существовать (контрольная цифра не вычисляется)' : `контрольная цифра должна быть ${r.cs}, а указана ${v[11]}`) : 'неверная дата в номере'}.`}</div>
        <table class="tm-tbl">${r.rows.map(([k, x]) => `<tr><td style="color:var(--muted);width:40%">${k}</td><td><b>${esc(x)}</b></td></tr>`).join('')}</table>
        ${r.kind === 'БИН' ? `<div class="tm-btns"><a class="tm-btn" href="/proverka-kompanii-po-bin?q=${v}">🏢 Данные компании</a><a class="tm-btn alt" href="/proverka-dolgov?q=${v}">⚖️ Проверить долги</a></div>` : `<div class="tm-btns"><a class="tm-btn alt" href="/proverka-dolgov?q=${v}">⚖️ Проверить долги и банкротство</a></div>`}
        <div class="tm-note">Проверка контрольной цифры не подтверждает, что номер выдан конкретному человеку или компании.</div>`;
    };
    g(b, '[data-v]').addEventListener('input', run);
  };

  // ---- Казпочта ----
  const flat = (o, depth = 0) => { // собрать все строки событий из любого формата
    const ev = [];
    const walk = (x, ctx) => {
      if (Array.isArray(x)) { x.forEach(y => walk(y, ctx)); return; }
      if (x && typeof x === 'object') {
        const c = Object.assign({}, ctx);
        ['date', 'time', 'city', 'name', 'zip', 'dep_name', 'activity_name', 'status'].forEach(k => { if (typeof x[k] === 'string') c[k] = x[k]; });
        if (Array.isArray(x.status) && typeof x.status[0] === 'string') c.status = x.status.join(', ');
        const kids = Object.values(x).filter(v => v && typeof v === 'object');
        if (!kids.length || (c.status && (c.time || c.date))) ev.push(c);
        else kids.forEach(k => walk(k, c));
      }
    };
    walk(o, {});
    return ev.filter(e => e.status || e.name || e.activity_name);
  };
  TOOL.post = pane => {
    const b = box(pane, 'Отследить посылку Казпочты', 'Введите трек-номер — покажем статус из системы Казпочты. Международные посылки появляются после прибытия в Казахстан.',
      `<div class="tm-row"><div><label class="tm-f">Трек-номер</label><input data-t placeholder="Например: RR123456789KZ" style="text-transform:uppercase"></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-go style="width:100%">Отследить</button></div></div><div data-out></div>`);
    const go = async () => {
      const t = g(b, '[data-t]').value.toUpperCase().replace(/\s/g, ''), out = g(b, '[data-out]');
      if (!/^[A-Z0-9]{8,20}$/.test(t)) { T.msg(out, 'Трек-номер — 8–20 латинских букв и цифр, например RR123456789KZ.', 'bad'); return; }
      T.progress(out, 'Запрашиваю Казпочту…');
      const d = await T.json('/api/data?s=post&t=' + t, 15000);
      const ext = `<div class="tm-btns"><a class="tm-btn alt sm" href="https://post.kz/services/postal/${t}" target="_blank" rel="noopener">Открыть на post.kz ↗</a><a class="tm-btn alt sm" href="https://t.17track.net/ru#nums=${t}" target="_blank" rel="noopener">17TRACK (за рубежом) ↗</a></div>`;
      if (!d || d.error) { out.innerHTML = `<div class="tm-msg warn">Сервис Казпочты сейчас не ответил. Проверьте на официальном сайте:</div>${ext}`; return; }
      const info = d.info || {}, err = info.error || (d.events && d.events.error);
      const ev = flat(d.events || {});
      const sum = ['status', 'last_status', 'origin', 'destination', 'from', 'to', 'weight', 'category'].map(k => info[k] && typeof info[k] !== 'object' ? [k, info[k]] : null).filter(Boolean);
      if (err && !ev.length) { out.innerHTML = `<div class="tm-msg warn">${esc(err)}</div>${ext}`; return; }
      out.innerHTML = `${sum.length ? `<table class="tm-tbl">${sum.map(([k, v]) => `<tr><td style="color:var(--muted)">${{ status: 'Статус', last_status: 'Последний статус', origin: 'Откуда', destination: 'Куда', from: 'Откуда', to: 'Куда', weight: 'Вес', category: 'Категория' }[k]}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table>` : ''}
        ${ev.length ? `<table class="tm-tbl"><tr><th>Дата и время</th><th>Событие</th><th>Где</th></tr>${ev.map(e => `<tr><td>${esc([e.date, e.time].filter(Boolean).join(' '))}</td><td><b>${esc(e.status || e.activity_name || e.name)}</b></td><td>${esc([e.city, e.dep_name || (e.status ? e.name : ''), e.zip].filter(Boolean).join(', '))}</td></tr>`).join('')}</table>` : '<div class="tm-msg">Событий пока нет.</div>'}${ext}`;
    };
    g(b, '[data-go]').onclick = go;
    g(b, '[data-t]').addEventListener('keydown', e => e.key === 'Enter' && go());
  };

  TOOL.jana = pane => {
    const LG = window.TOOLO_LANG || 'ru', LOC = ({ en: 'en-GB', kk: 'kk-KZ' })[LG] || 'ru-RU';
    const L = ({
      ru: { t: 'Отследить посылку Jana Post и Pinduoduo', l: 'Введите трек-номер: скопируем его и откроем официальное отслеживание. Ниже можно посчитать, когда ждать посылку.', tr: 'Трек-номер', ph: 'Номер из Pinduoduo', go: 'Скопировать и открыть Jana Post', bad: 'Трек-номер — 6–30 латинских букв и цифр.', cp: 'Номер {n} скопирован. Вставьте его в поле поиска на сайте Jana Post. Если посылка ещё не в Алматы, её статус есть только в приложении Pinduoduo.', kp: 'Казпочта ↗', w: 'Когда придёт посылка', d: 'Дата заказа', s: 'Служба доставки', jp: 'Jana Post (8–14 дней)', kz: 'Казпочта (11–20 рабочих дней)', calc: 'Посчитать', exp: 'Ожидаемая доставка: <b>{a} — {b}</b>. Прошло дней: <b>{p}</b>.', e1: 'Посылка, скорее всего, ещё в пути из Китая. До сортировочного центра в Алматы следите за ней в приложении Pinduoduo.', e2: 'Посылка должна прийти в эти дни. Проверьте трек-номер в приложении Jana Post или на сайте и уведомления о пункте выдачи.', e3: 'Срок прошёл. В сезон распродаж задержки бывают. Проверьте трек-номер, адрес пункта выдачи и напишите в поддержку Pinduoduo или Jana Post.', fut: 'Дата заказа не может быть в будущем.', note: 'Сроки ориентировочные, по данным служб доставки. В праздники и распродажи они растут.' },
      kk: { t: 'Jana Post және Pinduoduo сәлемдемесін бақылау', l: 'Трек-нөмірді енгізіңіз: оны көшіріп, ресми бақылау бетін ашамыз. Төменде сәлемдеменің қашан келетінін есептеуге болады.', tr: 'Трек-нөмір', ph: 'Pinduoduo нөмірі', go: 'Көшіріп, Jana Post ашу', bad: 'Трек-нөмір — 6–30 латын әрпі мен сан.', cp: '{n} нөмірі көшірілді. Оны Jana Post сайтындағы іздеу жолына қойыңыз. Сәлемдеме әлі Алматыға жетпесе, мәртебесі тек Pinduoduo қосымшасында көрінеді.', kp: 'Қазпошта ↗', w: 'Сәлемдеме қашан келеді', d: 'Тапсырыс күні', s: 'Жеткізу қызметі', jp: 'Jana Post (8–14 күн)', kz: 'Қазпошта (11–20 жұмыс күні)', calc: 'Есептеу', exp: 'Күтілетін жеткізу: <b>{a} — {b}</b>. Өткен күн: <b>{p}</b>.', e1: 'Сәлемдеме әлі Қытайдан жолда болуы мүмкін. Алматыдағы сұрыптау орталығына дейін оны Pinduoduo қосымшасынан қадағалаңыз.', e2: 'Сәлемдеме осы күндері келуі керек. Трек-нөмірді Jana Post қосымшасынан немесе сайтынан және беру пункті туралы хабарламаларды тексеріңіз.', e3: 'Мерзім өтті. Жеңілдіктер маусымында кідіріс болады. Трек-нөмірді, беру пунктінің мекенжайын тексеріп, Pinduoduo немесе Jana Post қолдау қызметіне жазыңыз.', fut: 'Тапсырыс күні болашақта болмайды.', note: 'Мерзімдер жеткізу қызметтерінің деректері бойынша шамамен алынған. Мерекелер мен жеңілдіктер кезінде ұзарады.' },
      en: { t: 'Track a Jana Post or Pinduoduo parcel', l: 'Enter the tracking number: we copy it and open the official tracking. Below you can work out when to expect the parcel.', tr: 'Tracking number', ph: 'Number from Pinduoduo', go: 'Copy and open Jana Post', bad: 'A tracking number is 6–30 Latin letters and digits.', cp: 'Number {n} copied. Paste it into the search box on the Jana Post site. If the parcel has not reached Almaty yet, its status is only in the Pinduoduo app.', kp: 'Kazpost ↗', w: 'When will the parcel arrive', d: 'Order date', s: 'Delivery service', jp: 'Jana Post (8–14 days)', kz: 'Kazpost (11–20 working days)', calc: 'Calculate', exp: 'Expected delivery: <b>{a} — {b}</b>. Days passed: <b>{p}</b>.', e1: 'The parcel is most likely still on its way from China. Until it reaches the Almaty sorting centre, follow it in the Pinduoduo app.', e2: 'The parcel should arrive on these days. Check the tracking number in the Jana Post app or site and watch for pickup point notices.', e3: 'The window has passed. Delays happen in sale seasons. Check the tracking number and the pickup point address, then contact Pinduoduo or Jana Post support.', fut: 'The order date cannot be in the future.', note: 'Times are approximate, based on the delivery services. They grow during holidays and sales.' }
    })[LG] || null;
    const S = L || {};
    const b = box(pane, S.t, S.l,
      `<div class="tm-row"><div><label class="tm-f">${S.tr}</label><input data-t placeholder="${S.ph}" style="text-transform:uppercase"></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-go style="width:100%">${S.go}</button></div></div><div data-out></div>`);
    const go = async () => {
      const t = g(b, '[data-t]').value.toUpperCase().replace(/\s/g, ''), out = g(b, '[data-out]');
      if (!/^[A-Z0-9-]{6,30}$/.test(t)) { T.msg(out, S.bad, 'bad'); return; }
      window.open('https://janapost.com/' + (LG === 'en' ? 'en' : 'ru') + '/home', '_blank', 'noopener');
      try { await navigator.clipboard.writeText(t); } catch (e) {}
      out.innerHTML = `<div class="tm-msg ok">${esc(S.cp.replace('{n}', t))}</div><div class="tm-btns"><a class="tm-btn alt sm" href="https://janapost.com/${LG === 'en' ? 'en' : 'ru'}/home" target="_blank" rel="noopener">Jana Post ↗</a><a class="tm-btn alt sm" href="https://post.kz/services/postal/${t}" target="_blank" rel="noopener">${S.kp}</a><a class="tm-btn alt sm" href="https://t.17track.net/${LG === 'en' ? 'en' : 'ru'}#nums=${t}" target="_blank" rel="noopener">17TRACK ↗</a></div>`;
    };
    g(b, '[data-go]').onclick = go;
    g(b, '[data-t]').addEventListener('keydown', e => e.key === 'Enter' && go());
    const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
    const c = box(pane, S.w, '',
      `<div class="tm-row"><div><label class="tm-f">${S.d}</label><input type="date" data-d value="${today}" max="${today}"></div><div><label class="tm-f">${S.s}</label><select data-s><option value="jp">${S.jp}</option><option value="kz">${S.kz}</option></select></div></div><button type="button" class="tm-btn" data-c>${S.calc}</button><div data-r></div><p class="tm-lead" style="margin-top:10px">${S.note}</p>`);
    c.style.marginTop = '18px';
    const addDays = (d, n, work) => { const x = new Date(d); let k = 0; while (k < n) { x.setDate(x.getDate() + 1); if (!work || (x.getDay() % 6)) k++; } return x; };
    const calc = () => {
      const v = g(c, '[data-d]').value, r = g(c, '[data-r]');
      if (!v) return;
      const d0 = new Date(v + 'T00:00:00'), now = new Date(today + 'T00:00:00');
      if (d0 > now) { T.msg(r, S.fut, 'bad'); return; }
      const kz = g(c, '[data-s]').value === 'kz';
      const a = addDays(d0, kz ? 11 : 8, kz), z = addDays(d0, kz ? 20 : 14, kz);
      const p = Math.round((now - d0) / 864e5);
      const f = x => x.toLocaleDateString(LOC, { day: 'numeric', month: 'long' });
      const st = now < a ? ['', S.e1] : now <= z ? ['ok', S.e2] : ['warn', S.e3];
      r.innerHTML = `<div class="tm-msg ${st[0]}">${S.exp.replace('{a}', f(a)).replace('{b}', f(z)).replace('{p}', p)}<br>${st[1]}</div>`;
    };
    g(c, '[data-c]').onclick = calc;
    calc();
  };

  /* ---------- Проверка контрагента: все реестры КГД и юрлиц одним запросом ---------- */
  TOOL.kontr = pane => {
    const LG = window.TOOLO_LANG || 'ru';
    const S = ({
      ru: { t: 'Проверка контрагента по БИН или ИИН', l: 'Одним запросом проверяем компанию или ИП по 8 официальным реестрам data.egov.kz: от статуса регистрации до лжепредприятий и налоговых долгов.', ph: '12 цифр БИН или ИИН', go: 'Проверить', bad: 'Введите 12 цифр БИН или ИИН.', wait: 'Проверяем реестры…', sum: 'Итог проверки', ok: 'Не найден ни в одном списке риска. Это хороший знак, но не гарантия: проверьте и договор, и полномочия подписанта.', risk: 'Найден в списках риска: {n}. Перед сделкой разберитесь, в чём причина.', err: 'Часть реестров не ответила — повторите проверку позже.', found: 'есть', none: 'нет', fail: 'нет ответа', reg: 'Регистрация (Минюст)' ,
        L: { gbd_ul: 'Юрлицо в реестре Минюста', darmensiz_boryshkerlerdin_tizi3: 'Банкроты и несостоятельные должники', '01102016_zhylgy_kezenine_tuy': 'Долги по таможенным платежам', '01102016_zhylgy_zhagdaiga_sa': 'Налоговый долг ИП, нотариуса, ЧСИ, адвоката (> 10 МРП)', '01102016_zhylgy_zhagdaiga_sa1': 'Налоговый долг юрлица (> 150 МРП)', areketsiz_dep_tanylgandardan_s: 'Бездействующие налогоплательщики', tirkeu_zharamsyz_dep_tanylgan_: 'Регистрация признана недействительной', 'zandy_meken-zhaiy_boiynsha_zho': 'Нет по юридическому адресу' } },
      kk: { t: 'Контрагентті БСН немесе ЖСН бойынша тексеру', l: 'Бір сұраумен компанияны немесе ЖК-ны data.egov.kz-тің 8 ресми тізілімі бойынша тексереміз: тіркеу мәртебесінен жалған кәсіпорындар мен салық берешегіне дейін.', ph: 'БСН немесе ЖСН 12 цифры', go: 'Тексеру', bad: 'БСН немесе ЖСН-нің 12 цифрын енгізіңіз.', wait: 'Тізілімдерді тексеріп жатырмыз…', sum: 'Тексеру қорытындысы', ok: 'Бірде-бір тәуекел тізімінде табылмады. Бұл жақсы белгі, бірақ кепілдік емес: шартты да, қол қоюшының өкілеттігін де тексеріңіз.', risk: 'Тәуекел тізімдерінде табылды: {n}. Мәміле алдында себебін анықтаңыз.', err: 'Кейбір тізілімдер жауап бермеді — кейінірек қайта тексеріңіз.', found: 'бар', none: 'жоқ', fail: 'жауап жоқ', reg: 'Тіркеу (Әділет министрлігі)',
        L: { gbd_ul: 'Әділет министрлігінің тізіліміндегі заңды тұлға', darmensiz_boryshkerlerdin_tizi3: 'Банкроттар және дәрменсіз борышкерлер', '01102016_zhylgy_kezenine_tuy': 'Кедендік төлемдер бойынша берешек', '01102016_zhylgy_zhagdaiga_sa': 'ЖК, нотариус, ЖСО, адвокаттың салық берешегі (> 10 АЕК)', '01102016_zhylgy_zhagdaiga_sa1': 'Заңды тұлғаның салық берешегі (> 150 АЕК)', areketsiz_dep_tanylgandardan_s: 'Әрекетсіз салық төлеушілер', tirkeu_zharamsyz_dep_tanylgan_: 'Тіркеуі жарамсыз деп танылғандар', 'zandy_meken-zhaiy_boiynsha_zho': 'Заңды мекенжайы бойынша жоқ' } },
      en: { t: 'Counterparty check by BIN or IIN', l: 'One request checks a company or sole trader against 8 official data.egov.kz registers: from registration status to sham companies and tax debts.', ph: '12-digit BIN or IIN', go: 'Check', bad: 'Enter the 12 digits of a BIN or IIN.', wait: 'Checking the registers…', sum: 'Check result', ok: 'Not found in any risk list. A good sign, but not a guarantee: check the contract and the signatory’s authority too.', risk: 'Found in risk lists: {n}. Find out why before the deal.', err: 'Some registers did not respond — repeat the check later.', found: 'yes', none: 'no', fail: 'no response', reg: 'Registration (Ministry of Justice)',
        L: { gbd_ul: 'Legal entity in the Ministry of Justice register', darmensiz_boryshkerlerdin_tizi3: 'Bankrupt and insolvent debtors', '01102016_zhylgy_kezenine_tuy': 'Customs payment debts', '01102016_zhylgy_zhagdaiga_sa': 'Tax debt of a sole trader, notary, bailiff, lawyer (> 10 MCI)', '01102016_zhylgy_zhagdaiga_sa1': 'Tax debt of a legal entity (> 150 MCI)', areketsiz_dep_tanylgandardan_s: 'Inactive taxpayers', tirkeu_zharamsyz_dep_tanylgan_: 'Registration declared invalid', 'zandy_meken-zhaiy_boiynsha_zho': 'Absent at the legal address' } }
    })[LG] || null;
    const RISK = ['darmensiz_boryshkerlerdin_tizi3', 'tirkeu_zharamsyz_dep_tanylgan_', 'areketsiz_dep_tanylgandardan_s', 'zandy_meken-zhaiy_boiynsha_zho', '01102016_zhylgy_zhagdaiga_sa1', '01102016_zhylgy_zhagdaiga_sa', '01102016_zhylgy_kezenine_tuy'];
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div style="flex:3"><input data-q inputmode="numeric" maxlength="14" placeholder="${S.ph}"></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-go style="width:100%">${S.go}</button></div></div><div data-sum></div><div data-list></div>`);
    const run = async () => {
      const q = g(b, '[data-q]').value.replace(/\D/g, ''), sum = g(b, '[data-sum]'), list = g(b, '[data-list]');
      if (q.length !== 12) { T.msg(sum, S.bad, 'bad'); list.innerHTML = ''; return; }
      try { history.replaceState(null, '', '?q=' + q); } catch (e) {}
      if (typeof tgetJSON !== 'function') await T.load('/assets/egov.js');
      const all = ['gbd_ul'].concat(RISK);
      T.msg(sum, S.wait);
      list.innerHTML = all.map(ds => `<details class="tm-acc" data-ds="${ds}" style="border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:8px 0"><summary style="cursor:pointer;display:flex;justify-content:space-between;gap:10px"><b>${S.L[ds]}</b><span data-st>…</span></summary><div data-body style="margin-top:8px"></div></details>`).join('');
      const res = await Promise.all(all.map(async ds => {
        const el = list.querySelector(`[data-ds="${ds}"]`), st = g(el, '[data-st]'), body = g(el, '[data-body]');
        const src = { size: 20, query: { match: ds === 'gbd_ul' ? { bin: q } : { _all: q } } };
        const d = await tgetJSON('/api/egov?ds=' + encodeURIComponent(ds) + '&v=latest&meta=1&source=' + encodeURIComponent(JSON.stringify(src)));
        const items = d && !d.error ? (Array.isArray(d) ? d : d.items || []) : null;
        const hit = items ? items.filter(r => JSON.stringify(r).includes(q)) : null;
        const risky = ds !== 'gbd_ul';
        if (hit === null) { st.innerHTML = `<span style="color:var(--muted)">${S.fail}</span>`; }
        else if (hit.length) { st.innerHTML = risky ? `<b style="color:var(--bad,#b91c1c)">⚠️ ${S.found}</b>` : `<b style="color:var(--ok,#15803d)">✓ ${S.found}</b>`; if (risky) el.open = true; }
        else st.innerHTML = risky ? `<span style="color:var(--ok,#15803d)">✓ ${S.none}</span>` : `<span style="color:var(--muted)">${S.none}</span>`;
        if (d) { const dd = Array.isArray(d) ? hit : Object.assign({}, d, { items: hit || [] }); tRenderEgov(dd, body, { ds, empty: '—' }); }
        return { ds, n: hit === null ? -1 : hit.length };
      }));
      const bad = res.filter(r => r.ds !== 'gbd_ul' && r.n > 0).length, err = res.some(r => r.n < 0);
      sum.innerHTML = `<div class="tm-msg ${bad ? 'bad' : err ? 'warn' : 'ok'}"><b>${S.sum}:</b> ${bad ? S.risk.replace('{n}', bad) : S.ok}${err ? '<br>' + S.err : ''}</div>`;
    };
    g(b, '[data-go]').onclick = run;
    g(b, '[data-q]').addEventListener('keydown', e => e.key === 'Enter' && run());
    const q0 = new URLSearchParams(location.search).get('q');
    if (q0) { g(b, '[data-q]').value = q0.slice(0, 14); run(); }
  };

  /* ---------- Универсальное отслеживание посылок ---------- */
  TOOL.track = pane => {
    const LG = window.TOOLO_LANG || 'ru', lp = LG === 'en' ? 'en' : 'ru';
    const S = ({
      ru: { t: 'Отследить посылку по трек-номеру', l: 'Вставьте номер — определим службу доставки и откроем официальное отслеживание. Работает для Казпочты, Jana Post, CDEK, DHL, AliExpress (Cainiao), UPS, FedEx и международных отправлений.', ph: 'Трек-номер', go: 'Найти', bad: 'Трек-номер — 6–40 латинских букв и цифр.', best: 'Скорее всего, это:', all: 'Все службы', cp: 'Номер скопирован.', why: { upu: 'международный почтовый номер (формат XX123456789XX)', kz: 'отправление Казпочты', cn: 'посылка из Китая', cainiao: 'номер Cainiao / AliExpress', d10: '10 цифр — так выглядят номера CDEK и DHL Express', ups: 'номер UPS', fedex: 'номер FedEx' }, jana: 'Jana Post (номер скопируется, вставьте в поиск)' },
      kk: { t: 'Сәлемдемені трек-нөмір бойынша бақылау', l: 'Нөмірді қойыңыз — жеткізу қызметін анықтап, ресми бақылауды ашамыз. Қазпошта, Jana Post, CDEK, DHL, AliExpress (Cainiao), UPS, FedEx және халықаралық жөнелтілімдер үшін жұмыс істейді.', ph: 'Трек-нөмір', go: 'Табу', bad: 'Трек-нөмір — 6–40 латын әрпі мен цифр.', best: 'Бұл, сірә:', all: 'Барлық қызметтер', cp: 'Нөмір көшірілді.', why: { upu: 'халықаралық пошта нөмірі (XX123456789XX пішімі)', kz: 'Қазпошта жөнелтілімі', cn: 'Қытайдан келген сәлемдеме', cainiao: 'Cainiao / AliExpress нөмірі', d10: '10 цифр — CDEK және DHL Express нөмірлері осындай', ups: 'UPS нөмірі', fedex: 'FedEx нөмірі' }, jana: 'Jana Post (нөмір көшіріледі, іздеуге қойыңыз)' },
      en: { t: 'Track a parcel by tracking number', l: 'Paste the number: we identify the carrier and open the official tracking. Works for Kazpost, Jana Post, CDEK, DHL, AliExpress (Cainiao), UPS, FedEx and international mail.', ph: 'Tracking number', go: 'Find', bad: 'A tracking number is 6–40 Latin letters and digits.', best: 'Most likely:', all: 'All carriers', cp: 'Number copied.', why: { upu: 'an international postal number (XX123456789XX format)', kz: 'a Kazpost item', cn: 'a parcel from China', cainiao: 'a Cainiao / AliExpress number', d10: '10 digits — CDEK and DHL Express numbers look like this', ups: 'a UPS number', fedex: 'a FedEx number' }, jana: 'Jana Post (the number is copied, paste it into search)' }
    })[LG];
    const C = {
      kazpost: [({ ru: 'Казпочта', kk: 'Қазпошта', en: 'Kazpost' })[LG] || 'Kazpost', t => `https://post.kz/services/postal/${t}`],
      jana: [S.jana, () => `https://janapost.com/${lp}/home`],
      cdek: ['CDEK', t => `https://www.cdek.kz/ru/tracking?order_id=${t}`],
      dhl: ['DHL', t => `https://www.dhl.com/kz-${lp}/home/tracking.html?submit=1&tracking-id=${t}`],
      cainiao: ['Cainiao (AliExpress, Taobao)', t => `https://global.cainiao.com/newDetail.htm?mailNoList=${t}`],
      ups: ['UPS', t => `https://www.ups.com/track?tracknum=${t}`],
      fedex: ['FedEx', t => `https://www.fedex.com/fedextrack/?trknbr=${t}`],
      t17: ['17TRACK', t => `https://t.17track.net/${lp}#nums=${t}`]
    };
    const guess = t => {
      if (/^[A-Z]{2}\d{9}KZ$/.test(t)) return [['kazpost', 't17'], 'kz'];
      if (/^[A-Z]{2}\d{9}CN$/.test(t)) return [['kazpost', 'cainiao', 't17'], 'cn'];
      if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(t)) return [['kazpost', 't17'], 'upu'];
      if (/^(LP|AEO|CAINIAO|LB|LT|UT|YT|ZY)[A-Z0-9]{6,}$/.test(t)) return [['cainiao', 'jana', 't17'], 'cainiao'];
      if (/^1Z[0-9A-Z]{16}$/.test(t)) return [['ups'], 'ups'];
      if (/^\d{10}$/.test(t)) return [['cdek', 'dhl'], 'd10'];
      if (/^(\d{12}|\d{15}|\d{20})$/.test(t)) return [['fedex', 't17'], 'fedex'];
      return [['jana', 't17'], null];
    };
    const b = box(pane, S.t, S.l, `<div class="tm-row"><div style="flex:3"><input data-t placeholder="${S.ph}" style="text-transform:uppercase"></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-go style="width:100%">${S.go}</button></div></div><div data-out></div>`);
    const link = (k, t, main) => `<a class="tm-btn ${main ? '' : 'alt'} sm" data-c="${k}" href="${C[k][1](encodeURIComponent(t))}" target="_blank" rel="noopener">${C[k][0]} ↗</a>`;
    const go = () => {
      const t = g(b, '[data-t]').value.toUpperCase().replace(/[\s-]/g, ''), out = g(b, '[data-out]');
      if (!/^[A-Z0-9]{6,40}$/.test(t)) { T.msg(out, S.bad, 'bad'); return; }
      try { navigator.clipboard.writeText(t).catch(() => {}); } catch (e) {}
      const [best, why] = guess(t);
      out.innerHTML = `<div class="tm-msg ok">${S.cp} ${why ? `${S.best} <b>${S.why[why]}</b>.` : ''}</div><div class="tm-btns">${best.map(k => link(k, t, true)).join('')}</div><h4 style="margin:12px 0 6px">${S.all}</h4><div class="tm-btns">${Object.keys(C).filter(k => !best.includes(k)).map(k => link(k, t)).join('')}</div>`;
    };
    g(b, '[data-go]').onclick = go;
    g(b, '[data-t]').addEventListener('keydown', e => e.key === 'Enter' && go());
    const q0 = new URLSearchParams(location.search).get('t'); if (q0) { g(b, '[data-t]').value = q0.slice(0, 40); go(); }
  };

  TOOL.gov = pane => {
    box(pane, 'Госуслуги и официальные сервисы', 'Прямые ссылки на государственные порталы для проверок, справок и записи.', links([
      ['https://egov.kz', 'eGov — электронное правительство', 'Справки, документы, запись в ЦОН и госуслуги онлайн', 'egov.kz'],
      ['https://gov4c.kz/ru/', 'Правительство для граждан (ЦОН)', 'Адреса ЦОНов, услуги, недвижимость и автомобили', 'gov4c.kz'],
      ['https://portal.kgd.gov.kz/pages/info-services/info-absence-tax-debt', 'Налоговая задолженность', 'Сведения об отсутствии (наличии) налогового долга по ИИН/БИН', 'КГД'],
      ['https://knp.kgd.gov.kz/', 'Кабинет налогоплательщика (КНП ИСНА)', 'Налоговые формы, уведомления, лицевой счёт', 'КГД'],
      ['https://aisoip.adilet.gov.kz', 'Долги у судебных исполнителей', 'Единый реестр должников: кредиты, алименты, штрафы', 'Минюст'],
      ['https://stat.gov.kz/ru/juridical/', 'Поиск юрлиц и ИП', 'Статистический регистр: ОКЭД, адрес, руководитель', 'stat.gov.kz'],
      ['https://otbasybank.kz', 'Отбасы банк', 'Очередь на жильё, депозиты, жилищные программы', 'otbasybank.kz'],
      ['https://post.kz', 'Казпочта', 'Отслеживание посылок, переводы, коммунальные платежи', 'post.kz'],
      ['https://adilet.zan.kz', 'Әділет — законы РК', 'Официальные тексты кодексов, законов и приказов', 'Минюст'],
      ['https://data.egov.kz', 'Открытые данные', 'Госреестры и наборы данных — на них работают проверки toolo', 'data.egov.kz']
    ]));
  };
  TOOL.spravki = pane => {
    box(pane, 'Справки eGov', 'Самые нужные справки — оформляются онлайн с ЭЦП или через SMS-пароль, бесплатно.', links([
      ['https://www.gov.kz/services/3009?lang=ru', 'Справка о судимости', 'Наличие или отсутствие судимости — для работы и визы', 'eGov'],
      ['https://www.gov.kz/services/3752', 'Справка из психиатрии (ЦПЗ)', 'Сведения из центра психического здоровья', 'eGov'],
      ['https://www.gov.kz/services/4030', 'Справка из наркологии (ЦПЗ)', 'Для водительских прав, работы, оружия', 'eGov'],
      ['https://www.gov.kz/services/3867', 'Административные правонарушения', 'Сведения о привлечении к административной ответственности', 'eGov'],
      ['https://www.gov.kz/services/4965?lang=ru', 'Коррупционные преступления', 'Справка об отсутствии коррупционных правонарушений', 'eGov'],
      ['https://portal.kgd.gov.kz/pages/info-services/info-absence-tax-debt', 'Об отсутствии налоговой задолженности', 'Для тендеров, кредитов и выезда за рубеж', 'КГД']
    ]) + '<div class="tm-note">Ссылки ведут на официальный портал gov.kz. Для получения справки понадобится вход через ЭЦП, eGov QR или SMS-пароль.</div>');
  };

  // ---- самолёты ----
  const AIRPORTS = [['NQZ', 'Астана'], ['ALA', 'Алматы'], ['CIT', 'Шымкент'], ['GUW', 'Атырау'], ['SCO', 'Актау'], ['AKX', 'Актобе'], ['KGF', 'Караганда'], ['UKK', 'Усть-Каменогорск'], ['PWQ', 'Павлодар'], ['PLX', 'Семей'], ['KSN', 'Костанай'], ['URA', 'Уральск'], ['KZO', 'Кызылорда'], ['DMB', 'Тараз'], ['HSA', 'Туркестан'], ['KOV', 'Кокшетау'], ['TDK', 'Талдыкорган']];
  TOOL.air = pane => {
    const b = box(pane, 'Самолёты над Казахстаном', 'Борта в воздухе по данным ADS-B-приёмников. Нажмите на самолёт, чтобы увидеть рейс, высоту и скорость.',
      `<div class="tm-row"><div style="flex:3"><label class="tm-f">Найти рейс</label><input data-fq placeholder="Например: KC851 или KZR851" autocomplete="off"></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-fs style="width:100%">Найти</button></div></div><div data-fo></div>
      <div class="tm-btns"><button type="button" class="tm-btn alt sm" data-r>⟳ Обновить карту</button><span class="tm-note" data-st style="margin:6px 0 0"></span></div><div class="tm-map" data-map></div><div data-list></div>
      <div class="tm-note">Карта строится по открытым приёмникам ADS-B, которые ставят любители. Над Казахстаном их пока мало, поэтому видны не все самолёты. Полная картина со спутниковыми данными — на <a href="https://www.flightradar24.com/48.2,67.5/5" target="_blank" rel="noopener">Flightradar24 ↗</a>.</div>`);
    const tb = box(pane, 'Табло аэропортов Казахстана', 'Вылеты и прилёты в реальном времени — откроются на Flightradar24.',
      `<table class="tm-tbl"><tr><th>Аэропорт</th><th>Код</th><th></th></tr>${AIRPORTS.map(([c, n]) => `<tr><td><b>${n}</b></td><td>${c}</td><td style="text-align:right;white-space:nowrap"><a class="tm-btn alt sm" target="_blank" rel="noopener" href="https://www.flightradar24.com/data/airports/${c.toLowerCase()}/departures">Вылеты ↗</a> <a class="tm-btn alt sm" target="_blank" rel="noopener" href="https://www.flightradar24.com/data/airports/${c.toLowerCase()}/arrivals">Прилёты ↗</a></td></tr>`).join('')}</table>`);
    let map, layer;
    const load = async () => {
      const st = g(b, '[data-st]'); st.textContent = 'Загружаю…';
      try {
        T.css(T.LIB.leafletCss); await T.load(T.LIB.leaflet);
        if (!map) {
          map = L.map(g(b, '[data-map]'), { scrollWheelZoom: false }).setView([48.2, 67.5], 4);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 12, attribution: '© OpenStreetMap' }).addTo(map);
          layer = L.layerGroup().addTo(map);
        }
        let d = await T.json('/api/data?s=air', 25000);
        if (!d || d.error) {
          const r = await Promise.allSettled([[51.16, 71.47], [43.24, 76.9], [47.1, 51.9]].map(([a, o]) => T.json(`https://api.adsb.lol/v2/point/${a}/${o}/250`, 12000)));
          const m = new Map(); r.forEach(x => x.value && x.value.ac && x.value.ac.forEach(a => a.lat != null && m.set(a.hex, { id: a.hex, cs: (a.flight || '').trim(), lat: a.lat, lon: a.lon, alt: typeof a.alt_baro === 'number' ? Math.round(a.alt_baro * 0.3048) : null, spd: a.gs != null ? Math.round(a.gs * 1.852) : null, hdg: a.track || 0 })));
          d = { planes: [...m.values()], source: 'adsb.lol' };
        }
        layer.clearLayers();
        const P = (d.planes || []).filter(p => !p.gnd);
        P.forEach(p => {
          const icon = L.divIcon({ className: '', html: `<div style="transform:rotate(${p.hdg || 0}deg);font-size:18px;line-height:18px;color:#1d4ed8;text-shadow:0 0 3px #fff">✈</div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
          L.marker([p.lat, p.lon], { icon }).bindPopup(`<b>${esc(p.cs || p.id)}</b><br>Высота: ${p.alt != null ? p.alt.toLocaleString('ru-RU') + ' м' : '—'}<br>Скорость: ${p.spd != null ? p.spd + ' км/ч' : '—'}${p.from ? '<br>' + esc(p.from) : ''}${p.cs ? `<br><a target="_blank" rel="noopener" href="https://www.flightradar24.com/data/flights/${encodeURIComponent(p.cs.toLowerCase())}">Рейс на Flightradar24 ↗</a>` : ''}`).addTo(layer);
        });
        st.textContent = P.length ? `В воздухе: ${P.length} бортов · ${d.source || ''} · ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : 'Сейчас в зоне покрытия приёмников нет бортов (ночью и над малонаселёнными районами покрытие ADS-B в Казахстане слабое).';
        g(b, '[data-list]').innerHTML = P.length ? `<table class="tm-tbl"><tr><th>Рейс</th><th class="r">Высота, м</th><th class="r">Скорость, км/ч</th></tr>${P.filter(p => p.cs).slice(0, 25).map(p => `<tr><td><b>${esc(p.cs)}</b></td><td class="r">${p.alt != null ? p.alt.toLocaleString('ru-RU') : '—'}</td><td class="r">${p.spd ?? '—'}</td></tr>`).join('')}</table>` : `<div class="tm-btns"><a class="tm-btn alt" target="_blank" rel="noopener" href="https://www.flightradar24.com/48.5,67.5/5">Открыть карту Flightradar24 ↗</a></div>`;
      } catch (e) { st.textContent = 'Не удалось загрузить данные: ' + e.message; }
    };
    let fMark = null;
    const find = async () => {
      const q = g(b, '[data-fq]').value.trim(), o = g(b, '[data-fo]');
      if (q.replace(/[^A-Za-z0-9]/g, '').length < 3) { o.innerHTML = '<div class="tm-msg">Введите номер рейса: две буквы авиакомпании и цифры, например KC851.</div>'; return; }
      const k = encodeURIComponent(q.replace(/[^A-Za-z0-9]/g, '').toLowerCase());
      const links = `<div class="tm-btns"><a class="tm-btn alt sm" target="_blank" rel="noopener" href="https://www.flightradar24.com/data/flights/${k}">Flightradar24 ↗</a><a class="tm-btn alt sm" target="_blank" rel="noopener" href="https://www.flightaware.com/live/flight/${k.toUpperCase()}">FlightAware ↗</a></div>`;
      o.innerHTML = '<div class="tm-msg"><span class="tm-spin"></span> Ищу рейс…</div>';
      const d = await T.json('/api/data?s=flight&q=' + encodeURIComponent(q), 20000);
      if (d && d.found) {
        o.innerHTML = `<div class="tm-msg ok">✈ <b>${esc(d.callsign)}</b>${d.type ? ' · ' + esc(d.type) : ''}${d.reg ? ' · борт ' + esc(d.reg) : ''} — ${d.gnd ? 'на земле' : `в воздухе, высота ${d.alt != null ? d.alt.toLocaleString('ru-RU') + ' м' : '—'}, скорость ${d.spd != null ? d.spd + ' км/ч' : '—'}`}. Показан на карте.</div>` + links;
        if (map) { if (fMark) fMark.remove(); fMark = L.marker([d.lat, d.lon], { icon: L.divIcon({ className: '', html: `<div style="transform:rotate(${d.hdg || 0}deg);font-size:26px;line-height:26px;color:#dc2626;text-shadow:0 0 4px #fff">✈</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(map).bindPopup(`<b>${esc(d.callsign)}</b>`).openPopup(); map.setView([d.lat, d.lon], 6); }
      } else {
        o.innerHTML = `<div class="tm-msg">Рейс сейчас не виден открытым приёмникам: он ещё не вылетел, уже сел или летит там, где приёмников нет. Расписание и полный трек — по ссылкам:</div>` + links;
      }
    };
    g(b, '[data-fs]').onclick = find;
    g(b, '[data-fq]').addEventListener('keydown', e => { if (e.key === 'Enter') find(); });
    g(b, '[data-r]').onclick = load;
    load();
  };

  // ---- IMEI ----
  TOOL.imei = pane => {
    const b = box(pane, 'Проверка IMEI', 'Проверяет номер по алгоритму Луна и показывает код модели (TAC). IMEI можно узнать, набрав *#06#.',
      `<div class="tm-row"><div><label class="tm-f">IMEI (15 цифр)</label><input data-v inputmode="numeric" maxlength="17" placeholder="35 000000 000000 0"></div></div><div data-out></div>`);
    g(b, '[data-v]').addEventListener('input', () => {
      const v = g(b, '[data-v]').value.replace(/\D/g, ''), out = g(b, '[data-out]');
      if (v.length < 15) { out.innerHTML = v ? `<div class="tm-note">Введено ${v.length} из 15 цифр</div>` : ''; return; }
      const d = [...v.slice(0, 15)].map(Number); let s = 0;
      for (let i = 0; i < 14; i++) { let x = d[i]; if (i % 2) { x *= 2; if (x > 9) x -= 9; } s += x; }
      const c = (10 - s % 10) % 10, ok = c === d[14];
      out.innerHTML = `<div class="tm-msg ${ok ? 'ok' : 'bad'}">${ok ? '✅ IMEI корректен по контрольной цифре.' : `❌ Контрольная цифра должна быть ${c}, а указана ${d[14]}.`}</div>
        <table class="tm-tbl"><tr><td style="color:var(--muted)">TAC (модель устройства)</td><td><b>${v.slice(0, 8)}</b></td></tr><tr><td style="color:var(--muted)">Серийный номер</td><td><b>${v.slice(8, 14)}</b></td></tr><tr><td style="color:var(--muted)">Контрольная цифра</td><td><b>${v[14]}</b></td></tr></table>
        <div class="tm-btns"><a class="tm-btn alt sm" target="_blank" rel="noopener" href="https://www.imei.info/?imei=${v.slice(0, 15)}">Модель по IMEI (imei.info) ↗</a></div>
        <div class="tm-note">В Казахстане телефон должен быть зарегистрирован в базе IMEI оператора, иначе связь отключат. Регистрация — через eGov или ЦОН.</div>`;
    });
  };

  TOOL.phone = pane => {
    const b = box(pane, 'Телефон и e-mail', 'Проверка формата номера Казахстана и адреса почты.',
      `<div class="tm-row"><div><label class="tm-f">Номер телефона</label><input data-p inputmode="tel" placeholder="+7 701 123 45 67"></div><div><label class="tm-f">E-mail</label><input data-m inputmode="email" placeholder="name@mail.kz"></div></div><div data-out></div>`);
    const OPS = { 700: 'Altel / Tele2', 701: 'Kcell / activ', 702: 'Kcell / activ', 705: 'Beeline', 706: 'Beeline', 707: 'Tele2 / Altel', 708: 'Altel / Tele2', 747: 'Tele2 / Altel', 771: 'Beeline', 775: 'Kcell / activ', 776: 'Beeline', 777: 'Beeline', 778: 'Kcell / activ' };
    const run = () => {
      const p = g(b, '[data-p]').value.replace(/\D/g, ''), m = g(b, '[data-m]').value.trim(); const o = [];
      if (p) {
        const n = p.length === 11 && /^[78]/.test(p) ? p.slice(1) : p.length === 10 ? p : null;
        if (n && /^7(0\d|47|5\d|6\d|7\d)\d{7}$/.test(n)) o.push(`<div class="tm-msg ok">✅ Мобильный номер Казахстана: <b>+7 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8)}</b><br>Код ${n.slice(0, 3)}: ${OPS[n.slice(0, 3)] || 'оператор не определён'} (номер мог быть перенесён к другому оператору)</div><div class="tm-btns"><a class="tm-btn alt sm" href="https://wa.me/7${n}" target="_blank" rel="noopener">Написать в WhatsApp ↗</a><a class="tm-btn alt sm" href="tel:+7${n}">Позвонить</a></div>`);
        else if (n && /^7[12]\d{8}$/.test(n)) o.push(`<div class="tm-msg ok">✅ Городской номер Казахстана: <b>+7 ${n.slice(0, 4)} ${n.slice(4)}</b><br>Код города входит в первые цифры: например, 7172 — Астана, 727 — Алматы.</div><div class="tm-btns"><a class="tm-btn alt sm" href="tel:+7${n}">Позвонить</a></div>`);
        else if (n && /^[3489]\d{9}$/.test(n)) o.push('<div class="tm-msg">ℹ️ Код +7, но номер не казахстанский: такие номера относятся к России.</div>');
        else o.push('<div class="tm-msg bad">❌ Не похоже на номер Казахстана: нужно 11 цифр, например +7 701 123 45 67.</div>');
      }
      if (m) {
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m), typo = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'mail.r': 'mail.ru', 'yandex.r': 'yandex.ru', 'inbox.r': 'inbox.ru' }[m.split('@')[1]];
        o.push(ok ? `<div class="tm-msg ok">✅ Формат адреса корректный.${typo ? ` Возможно, вы имели в виду @${typo}?` : ''}</div>` : '<div class="tm-msg bad">❌ Неверный формат адреса.</div>');
      }
      g(b, '[data-out]').innerHTML = o.join('');
    };
    b.addEventListener('input', run);
  };

  T.checks = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Проверки и статусы</h1><p class="sub">ИИН/БИН, посылки Казпочты, справки eGov, самолёты над Казахстаном и другое</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'checks');
  };
})(window.TM);
