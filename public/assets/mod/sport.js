/* toolo — Спорт: счета матчей топ-лиг, турнирные таблицы, новости футбола. */
(function (T) {
  'use strict';
  const esc = T.esc;
  // турниры по странам; первая кнопка страны открывает её главную лигу
  const GR = [
    ['eng', 'Англия', [['eng.1', 'АПЛ'], ['eng.2', 'Чемпионшип'], ['eng.3', 'Лига 1'], ['eng.fa', 'Кубок Англии'], ['eng.league_cup', 'Кубок Лиги']]],
    ['esp', 'Испания', [['esp.1', 'Ла Лига'], ['esp.2', 'Сегунда'], ['esp.copa_del_rey', 'Кубок Короля'], ['esp.super_cup', 'Суперкубок']]],
    ['ger', 'Германия', [['ger.1', 'Бундеслига'], ['ger.2', 'Бундеслига 2'], ['ger.dfb_pokal', 'Кубок Германии']]],
    ['ita', 'Италия', [['ita.1', 'Серия А'], ['ita.2', 'Серия B'], ['ita.coppa_italia', 'Кубок Италии'], ['ita.super_cup', 'Суперкубок']]],
    ['fra', 'Франция', [['fra.1', 'Лига 1'], ['fra.2', 'Лига 2'], ['fra.coupe_de_france', 'Кубок Франции']]],
    ['uefa', 'Еврокубки', [['uefa.champions', 'Лига чемпионов'], ['uefa.europa', 'Лига Европы'], ['uefa.europa.conf', 'Лига конференций'], ['uefa.super_cup', 'Суперкубок УЕФА']]],
    ['oth', 'Другие страны', [['ned.1', 'Нидерланды'], ['por.1', 'Португалия'], ['tur.1', 'Турция'], ['rus.1', 'Россия'], ['sco.1', 'Шотландия'], ['bel.1', 'Бельгия'], ['ksa.1', 'Саудовская Аравия'], ['usa.1', 'MLS (США)'], ['bra.1', 'Бразилия'], ['arg.1', 'Аргентина']]],
    ['nat', 'Сборные', [['fifa.worldq.uefa', 'Отбор ЧМ (Европа)'], ['uefa.nations', 'Лига наций'], ['fifa.world', 'Чемпионат мира'], ['uefa.euro', 'Чемпионат Европы'], ['fifa.friendly', 'Товарищеские'], ['fifa.cwc', 'Клубный ЧМ']]]
  ];
  const LG = GR.flatMap(x => x[2]);
  const TOOLS = [
    { id: 'scores', t: 'Матчи и счёт', ico: '⚽' },
    { id: 'table', t: 'Турнирные таблицы', ico: '📊' },
    { id: 'news', t: 'Новости футбола', ico: '📰' },
    { id: 'video', t: 'Видео и эфиры', ico: '📺' }
  ];
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  let league = (() => { try { return localStorage.getItem('toolo_league') || 'eng.1'; } catch (e) { return 'eng.1'; } })();
  if (!LG.some(x => x[0] === league)) league = 'eng.1';
  const setLeague = l => { league = l; try { localStorage.setItem('toolo_league', l); } catch (e) {} };
  const grpOf = l => (GR.find(x => x[2].some(y => y[0] === l)) || GR[0]);
  const chipsIn = () => { const gr = grpOf(league); return `<div class="tm-chips" data-grp>${GR.map(x => `<button type="button" data-l="${x[2][0][0]}" class="${x === gr ? 'on' : ''}">${x[1]}</button>`).join('')}</div><div class="tm-chips" style="margin-top:6px" data-lg>${gr[2].map(([id, n]) => `<button type="button" data-l="${id}" class="${id === league ? 'on' : ''}">${n}</button>`).join('')}</div>`; };
  const chips = () => `<div data-lgw>${chipsIn()}</div>`;
  const ymd = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const logo = u => u ? `<img src="${esc(u)}" alt="" loading="lazy" style="width:22px;height:22px;object-fit:contain;flex:none">` : '<span style="width:22px;flex:none"></span>';
  const css = () => {
    if (document.getElementById('tm-sport-css')) return;
    const s = document.createElement('style'); s.id = 'tm-sport-css';
    s.textContent = `.sp-m{display:grid;grid-template-columns:64px 1fr auto;gap:10px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line)}
      .sp-m:last-child{border-bottom:0}.sp-t{display:flex;align-items:center;gap:8px;line-height:1.5}.sp-t.w{font-weight:700}
      .sp-s{font-weight:800;font-size:17px;text-align:right;line-height:1.5}.sp-time{font-size:13px;color:var(--muted);text-align:center}
      .sp-live{color:#dc2626;font-weight:700}.sp-g{grid-column:2/4;font-size:12px;color:var(--muted);margin-top:-4px}
      .sp-day{font-weight:700;margin:14px 0 4px;font-size:14px;color:var(--muted);text-transform:capitalize}
      .sp-nav{display:flex;gap:8px;align-items:center;margin:8px 0}.sp-nav b{flex:1;text-align:center}`;
    document.head.appendChild(s);
  };

  const TOOL = {};
  TOOL.scores = pane => {
    css();
    const b = box(pane, 'Матчи и результаты', 'Счёт в реальном времени, авторы голов и расписание. Время — по часам вашего устройства.', chips() + `<div class="tm-btns" style="margin:6px 0;align-items:center"><button type="button" class="tm-btn alt sm" data-pip>⧉ Мини-табло</button><span data-pipn style="font-size:13px;color:var(--muted)">Счёт в маленьком окне поверх всех программ, обновляется сам.</span></div><div class="sp-nav"><button class="tm-btn alt sm" data-prev type="button">←</button><b data-lbl></b><button class="tm-btn alt sm" data-next type="button">→</button></div><div data-out></div><div class="tm-note">Данные: ESPN. Счёт обновляется каждую минуту, пока вкладка открыта.</div>`);
    let day = null, cal = [], timer = null, pw = null;
    const label = () => {
      if (!day) return 'Текущий тур';
      const d = new Date(day.slice(0, 4), +day.slice(4, 6) - 1, day.slice(6, 8));
      const t = ymd(new Date()), y = ymd(new Date(Date.now() - 864e5)), m = ymd(new Date(Date.now() + 864e5));
      return (day === t ? 'Сегодня, ' : day === y ? 'Вчера, ' : day === m ? 'Завтра, ' : '') + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' });
    };
    const load = async quiet => {
      g(b, '[data-lbl]').textContent = label();
      if (!quiet) g(b, '[data-out]').innerHTML = '<div class="tm-msg"><span class="tm-spin"></span> Загружаю матчи…</div>';
      const d = await T.json(`/api/data?s=scores&l=${league}${day ? '&d=' + day : ''}`, 15000);
      if (!d || !d.events) { g(b, '[data-out]').innerHTML = '<div class="tm-msg bad">Не удалось получить матчи. Попробуйте позже.</div>'; return; }
      cal = d.calendar || cal;
      if (!d.events.length) { g(b, '[data-out]').innerHTML = '<div class="tm-msg">В этот день матчей нет. Листайте стрелками — ближайшие игровые дни.</div>'; return; }
      let last = '', live = false;
      g(b, '[data-out]').innerHTML = d.events.sort((a, b) => a.date.localeCompare(b.date)).map(e => {
        const dt = new Date(e.date), dk = dt.toDateString();
        const head = dk !== last ? `<div class="sp-day">${dt.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</div>` : ''; last = dk;
        const pre = e.state === 'pre', inp = e.state === 'in'; if (inp) live = true;
        const tm = pre ? dt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : inp ? `<span class="sp-live">● ${esc(e.clock || '')}</span>` : (e.detail === 'FT' ? 'Завершён' : esc(e.detail || ''));
        const sc = s => pre ? '' : esc(s.score ?? '');
        const side = t => e.goals.filter(x => x.team === t.id).map(x => `${esc(x.who || '')} ${esc(x.min || '')}${x.pen ? ' (пен.)' : ''}${x.og ? ' (автогол)' : ''}`).concat(e.reds.filter(x => x.team === t.id).map(x => `🟥 ${esc(x.who || '')} ${esc(x.min || '')}`)).join(', ');
        const gh = side(e.home), ga = side(e.away);
        const gl = gh || ga ? `⚽ ${gh ? `<b>${esc(e.home.name)}:</b> ${gh}` : ''}${gh && ga ? ' · ' : ''}${ga ? `<b>${esc(e.away.name)}:</b> ${ga}` : ''}` : '', rd = '';
        return head + `<div class="sp-m"><div class="sp-time">${tm}</div><div><div class="sp-t ${e.home.win ? 'w' : ''}">${logo(e.home.logo)}${esc(e.home.name)}</div><div class="sp-t ${e.away.win ? 'w' : ''}">${logo(e.away.logo)}${esc(e.away.name)}</div></div><div class="sp-s"><div>${sc(e.home)}</div><div>${sc(e.away)}</div></div>${gl || rd ? `<div class="sp-g">${gl}${rd}</div>` : ''}</div>`;
      }).join('');
      mirror();
      clearTimeout(timer);
      if (live || !day || (pw && !pw.closed)) timer = setTimeout(() => { if (document.body.contains(b)) load(true); }, 60000);
    };
    const mirror = () => {
      if (!pw || pw.closed) return;
      const name = (LG.find(x => x[0] === league) || [, ''])[1];
      pw.document.body.innerHTML = `<div style="padding:10px 12px;font-size:14px"><div style="display:flex;justify-content:space-between;gap:8px;font-weight:700;margin-bottom:4px"><span>⚽ ${esc(name)}</span><span style="color:var(--muted);font-weight:400">${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</span></div>${g(b, '[data-out]').innerHTML}</div>`;
    };
    const pipOpen = async () => {
      const n = g(b, '[data-pipn]');
      if (!T.pipOk()) { n.textContent = T.pipNote(); return; }
      try { pw = await T.pip(380, 460); } catch (er) { n.textContent = 'Браузер не открыл мини-табло: ' + er.message; return; }
      if (!pw) return;
      pw.document.title = 'toolo — счёт матчей';
      pw.addEventListener('pagehide', () => { pw = null; });
      mirror(); clearTimeout(timer); timer = setTimeout(() => { if (document.body.contains(b)) load(true); }, 60000);
    };
    const step = dir => {
      const cur = day || ymd(new Date());
      const iso = cur.slice(0, 4) + '-' + cur.slice(4, 6) + '-' + cur.slice(6, 8);
      const list = cal.length ? cal : [];
      let next = dir > 0 ? list.find(x => x > iso) : [...list].reverse().find(x => x < iso);
      if (!next) { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + dir); next = d.toISOString().slice(0, 10); }
      day = next.replace(/-/g, ''); load();
    };
    g(b, '[data-pip]').onclick = pipOpen;
    g(b, '[data-prev]').onclick = () => step(-1); g(b, '[data-next]').onclick = () => step(1);
    b.addEventListener('click', e => { const c = e.target.closest('[data-l]'); if (!c) return; setLeague(c.dataset.l); g(b, '[data-lgw]').innerHTML = chipsIn(); day = null; cal = []; load(); });
    load();
  };

  TOOL.table = pane => {
    css();
    const b = box(pane, 'Турнирные таблицы', '', chips() + '<div data-out></div><div class="tm-note">И — игры, В/Н/П — победы, ничьи, поражения, Р — разница мячей. Данные: ESPN.</div>');
    const load = async () => {
      g(b, '[data-out]').innerHTML = '<div class="tm-msg"><span class="tm-spin"></span> Загружаю таблицу…</div>';
      const d = await T.json(`/api/data?s=table&l=${league}`, 15000);
      if (!d || !d.groups) { const cup = /cup|copa|pokal|coppa|coupe|fa$|super|friendly/.test(league); g(b, '[data-out]').innerHTML = `<div class="tm-msg${cup ? '' : ' bad'}">${cup ? 'В кубках турнирной таблицы нет — игры идут на вылет. Расписание и счёт смотрите во вкладке «Матчи и счёт».' : 'Таблица сейчас недоступна. Попробуйте позже.'}</div>`; return; }
      g(b, '[data-out]').innerHTML = d.groups.map(gr => `${d.groups.length > 1 ? `<div class="sp-day">${esc(gr.name)}</div>` : ''}<div style="overflow-x:auto"><table class="tm-tbl"><tr><th>#</th><th>Команда</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>Мячи</th><th>Р</th><th>О</th></tr>${gr.rows.map(r => `<tr title="${esc(r.note || '')}"><td style="${r.color ? `border-left:3px solid ${esc(r.color)}` : ''}">${esc(r.rank)}</td><td><span class="sp-t">${logo(r.logo)}${esc(r.team)}</span></td><td>${esc(r.gp)}</td><td>${esc(r.w)}</td><td>${esc(r.d)}</td><td>${esc(r.l)}</td><td style="white-space:nowrap">${esc(r.gf)}:${esc(r.ga)}</td><td>${esc(r.gd)}</td><td><b>${esc(r.pts)}</b></td></tr>`).join('')}</table></div>`).join('');
    };
    b.addEventListener('click', e => { const c = e.target.closest('[data-l]'); if (!c) return; setLeague(c.dataset.l); g(b, '[data-lgw]').innerHTML = chipsIn(); load(); });
    load();
  };

  TOOL.news = pane => {
    const b = box(pane, 'Новости футбола', '', '<input data-q placeholder="Поиск по заголовкам: Кайрат, Реал, сборная…" style="margin-bottom:10px"><div data-out><div class="tm-msg"><span class="tm-spin"></span> Загружаю ленту…</div></div>');
    let list = [];
    const draw = () => {
      const q = g(b, '[data-q]').value.trim().toLowerCase();
      const f = list.filter(x => !q || x.title.toLowerCase().includes(q)).slice(0, 50);
      g(b, '[data-out]').innerHTML = f.length ? '<div class="tm-links">' + f.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener"><b>${esc(x.title)}</b><span>${esc(x.source)}${x.date ? ' · ' + new Date(x.date).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</span></a>`).join('') + '</div>' : '<div class="tm-msg">Ничего не найдено.</div>';
    };
    (async () => {
      const d = await T.json('/api/data?s=sportnews', 15000);
      if (!d || !d.list) { g(b, '[data-out]').innerHTML = '<div class="tm-msg bad">Лента временно недоступна.</div>'; return; }
      list = d.list; draw();
    })();
    g(b, '[data-q]').addEventListener('input', draw);
  };

  TOOL.video = async pane => {
    pane.innerHTML = '<div class="tm-msg"><span class="tm-spin"></span> Загружаю…</div>';
    try { await T.load('/assets/mod/info.js'); pane.innerHTML = ''; T.info(pane, null, { bare: true, only: 'tv', noHash: true, cat: 'sport' }); }
    catch (e) { pane.innerHTML = '<div class="tm-msg bad">Не удалось загрузить. Обновите страницу.</div>'; }
  };

  T.sport = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Спорт</h1><p class="sub">Счета матчей АПЛ, Лиги чемпионов, Лиги Европы, Ла Лиги, Серии А и других лиг, таблицы и новости</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'sport');
  };
})(window.TM);
