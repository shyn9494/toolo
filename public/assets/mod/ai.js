/* toolo — ИИ: чат (бесплатная онлайн-модель или своя LM Studio), картинка по тексту, презентация по тексту. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const TOOLS = [
    { id: 'chat', t: 'ИИ-чат', ico: '💬' },
    { id: 'image', t: 'Текст в картинку', ico: '🎨' },
    { id: 'slides', t: 'Текст в презентацию', ico: '📽️' }
  ];
  const box = (pane, title, lead, inner) => { const b = document.createElement('div'); b.className = 'tm-box'; b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`; pane.appendChild(b); return b; };
  const g = (b, s) => b.querySelector(s);
  const ONLINE = 'https://text.pollinations.ai/openai';
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

  async function ask(messages, opt = {}) {
    const mode = opt.mode || 'online';
    const url = mode === 'local' ? opt.url : ONLINE;
    const body = { model: mode === 'local' ? (opt.model || 'local-model') : 'openai', messages, temperature: opt.temp ?? 0.7, stream: false };
    const c = new AbortController(), t = setTimeout(() => c.abort(), opt.ms || 90000);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: c.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const m = d.choices && d.choices[0] && d.choices[0].message;
      if (!m || !m.content) throw new Error('пустой ответ');
      return m.content.trim();
    } catch (e) { clearTimeout(t); throw e; }
  }
  // Простая и безопасная разметка ответа: абзацы, списки, **жирный**, `код`.
  function md(s) {
    const lines = esc(s).split('\n'); let out = '', list = false, code = false;
    for (let l of lines) {
      if (/^```/.test(l)) { out += code ? '</pre>' : '<pre style="background:var(--bg);padding:10px;border-radius:8px;overflow:auto;font-size:13px">'; code = !code; continue; }
      if (code) { out += l + '\n'; continue; }
      l = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
      const li = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
      if (li) { if (!list) { out += '<ul style="margin:4px 0;padding-left:20px">'; list = true; } out += `<li>${li[1]}</li>`; continue; }
      if (list) { out += '</ul>'; list = false; }
      const h = l.match(/^#{1,4}\s+(.*)/);
      out += h ? `<div style="font-weight:800;margin:8px 0 2px">${h[1]}</div>` : (l.trim() ? `<div style="margin:3px 0">${l}</div>` : '');
    }
    return out + (list ? '</ul>' : '') + (code ? '</pre>' : '');
  }

  const TOOL = {};
  TOOL.chat = pane => {
    const b = box(pane, 'ИИ-чат', 'Задайте вопрос — ответ на русском, казахском или английском. Онлайн-модель бесплатна и работает без регистрации.', `
      <div class="tm-chips" data-mode><button type="button" data-m="online">🌐 Онлайн (бесплатно)</button><button type="button" data-m="local">🖥️ Моя LM Studio</button></div>
      <div data-local style="display:none;margin-top:10px"><div class="tm-row"><div><label class="tm-f">Адрес LM Studio</label><input data-url></div><div><label class="tm-f">Модель</label><input data-model></div></div>
        <div class="tm-note">LM Studio → Developer → Start Server, включите «Enable CORS». Браузер разрешает обращение с https-сайта к http://localhost только в Chrome/Edge; если не подключается — откройте toolo локально.</div></div>
      <div data-log style="margin-top:12px;display:flex;flex-direction:column;gap:10px"></div>
      <label class="tm-f">Сообщение</label><textarea data-msg rows="3" placeholder="Например: составь служебную записку о переносе отпуска"></textarea>
      <div class="tm-btns"><button class="tm-btn" data-send type="button">Отправить</button><button class="tm-btn alt" data-clear type="button">Новый диалог</button></div>
      <div class="tm-chips" data-ex style="margin-top:12px">${['Объясни простыми словами, что такое ИПН', 'Напиши заявление на отпуск', 'Переведи на казахский: Добрый день, коллеги', 'Составь план презентации о продукте'].map(x => `<button type="button">${x}</button>`).join('')}</div>
      <div class="tm-note">Ответы ИИ могут содержать ошибки — проверяйте важное. Не вводите паспортные данные, пароли и номера карт.</div>`);
    let mode = store('toolo_ai_mode') || 'online', hist = [];
    g(b, '[data-url]').value = store('toolo_ai_url') || 'http://127.0.0.1:1234/v1/chat/completions';
    g(b, '[data-model]').value = store('toolo_ai_model') || 'local-model';
    const setMode = m => { mode = m; store('toolo_ai_mode', m); T.qa('[data-m]', b).forEach(x => x.classList.toggle('on', x.dataset.m === m)); g(b, '[data-local]').style.display = m === 'local' ? '' : 'none'; };
    setMode(mode);
    const bubble = (who, html) => { const d = document.createElement('div'); d.style.cssText = `padding:10px 12px;border-radius:12px;max-width:92%;line-height:1.55;${who === 'me' ? 'align-self:flex-end;background:var(--accent);color:#fff' : 'align-self:flex-start;background:var(--bg);border:1px solid var(--line)'}`; d.innerHTML = html; g(b, '[data-log]').appendChild(d); return d; };
    const send = async () => {
      const msg = g(b, '[data-msg]').value.trim(); if (!msg) return;
      g(b, '[data-msg]').value = ''; bubble('me', esc(msg).replace(/\n/g, '<br>'));
      hist.push({ role: 'user', content: msg });
      const out = bubble('ai', '<span class="tm-spin"></span> Думаю…'), btn = g(b, '[data-send]'); btn.disabled = true;
      store('toolo_ai_url', g(b, '[data-url]').value); store('toolo_ai_model', g(b, '[data-model]').value);
      try {
        const sys = { role: 'system', content: 'Ты — помощник портала toolo для жителей Казахстана. Отвечай кратко и по делу, на языке вопроса. Суммы — в тенге, законы — Республики Казахстан. Справка на 2026 год (используй её, не путай термины): ИПН — индивидуальный подоходный налог 10% (15% с годового дохода свыше 8500 МРП), базовый вычет 30 МРП; ИИН — 12-значный индивидуальный идентификационный номер физлица; БИН — бизнес-идентификационный номер юрлица; ОПВ — обязательные пенсионные взносы 10%; ОПВР — 3,5% за счёт работодателя; СО — социальные отчисления 5%; ВОСМС — 2% с работника; СН — социальный налог 6%; НДС — 16%; КПН — 20%; МРП — 4325 тенге; МЗП — 85 000 тенге. Если не уверен — так и скажи и посоветуй проверить на kgd.gov.kz или egov.kz.' };
        const ans = await ask([sys, ...hist.slice(-12)], { mode, url: g(b, '[data-url]').value, model: g(b, '[data-model]').value });
        hist.push({ role: 'assistant', content: ans });
        out.innerHTML = md(ans) + `<div style="margin-top:6px"><button class="tm-btn alt sm" type="button" data-cp>Копировать</button></div>`;
        g(out, '[data-cp]').onclick = () => T.copy(ans);
      } catch (e) {
        hist.pop();
        out.innerHTML = mode === 'local'
          ? '<span style="color:var(--bad)">Не удалось подключиться к LM Studio. Проверьте, что сервер запущен, CORS включён и адрес верный.</span>'
          : '<span style="color:var(--bad)">Онлайн-модель сейчас перегружена. Повторите через минуту.</span>';
      }
      btn.disabled = false;
    };
    g(b, '[data-send]').onclick = send;
    g(b, '[data-msg]').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); });
    g(b, '[data-clear]').onclick = () => { hist = []; g(b, '[data-log]').innerHTML = ''; };
    b.addEventListener('click', e => {
      const m = e.target.closest('[data-m]'); if (m) setMode(m.dataset.m);
      const ex = e.target.closest('[data-ex] button'); if (ex) { g(b, '[data-msg]').value = ex.textContent; send(); }
    });
  };

  TOOL.image = pane => {
    const STY = [['', 'Без стиля'], ['photorealistic, high detail, natural light', 'Фото'], ['digital illustration, vibrant colors', 'Иллюстрация'], ['minimalist flat vector art, clean shapes', 'Минимализм'], ['3d render, soft lighting, octane', '3D'], ['watercolor painting', 'Акварель'], ['anime style', 'Аниме']];
    const SZ = [['1024x1024', 'Квадрат 1:1'], ['1280x720', 'Широкий 16:9'], ['720x1280', 'Вертикальный 9:16 (сторис)'], ['1024x768', '4:3']];
    const b = box(pane, 'Текст в картинку', 'Опишите, что нарисовать. Описание на русском или казахском переводится на английский автоматически — так результат точнее.', `
      <label class="tm-f">Описание</label><textarea data-p rows="3" placeholder="Например: вечерняя Астана, Байтерек в огнях, снег"></textarea>
      <div class="tm-row"><div><label class="tm-f">Стиль</label><select data-s>${STY.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></div>
        <div><label class="tm-f">Размер</label><select data-z>${SZ.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></div>
        <div><label class="tm-f">Вариантов</label><select data-n><option selected>1</option><option>2</option><option>3</option></select></div></div>
      <button class="tm-btn" data-go type="button">Нарисовать</button><div data-st></div>
      <div data-out style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:12px"></div>
      <div class="tm-note">Картинки создаёт бесплатный генератор Pollinations: одна картинка примерно в 45 секунд. Не используйте изображения реальных людей и чужие логотипы.</div>`);
    const toEn = async t => {
      if (!/[а-яёәғқңөұүһі]/i.test(t)) return t;
      try { const d = await T.json('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=' + encodeURIComponent(t), 8000); return d[0].map(x => x[0]).join(''); }
      catch (e) { return t; }
    };
    g(b, '[data-go]').onclick = async () => {
      const p = g(b, '[data-p]').value.trim(); if (!p) { g(b, '[data-st]').innerHTML = '<div class="tm-msg warn">Напишите описание.</div>'; return; }
      const btn = g(b, '[data-go]'); btn.disabled = true;
      g(b, '[data-st]').innerHTML = '<div class="tm-msg"><span class="tm-spin"></span> Рисую… обычно 10–40 секунд.</div>';
      const en = (await toEn(p)) + (g(b, '[data-s]').value ? ', ' + g(b, '[data-s]').value : '');
      const [w, h] = g(b, '[data-z]').value.split('x'), n = +g(b, '[data-n]').value, out = g(b, '[data-out]');
      out.innerHTML = ''; let done = 0, bad = 0;
      // Бесплатный генератор даёт одну картинку в ~45 секунд на пользователя — рисуем по очереди.
      const GAP = 46000, last = +(store('toolo_img_last') || 0);
      const loadOne = i => new Promise(res => {
        const seed = Math.floor(Math.random() * 1e9);
        const src = `https://image.pollinations.ai/prompt/${encodeURIComponent(en)}?width=${w}&height=${h}&seed=${seed}&nologo=true&referrer=toolo-kz.pages.dev`;
        const cell = document.createElement('div'); cell.style.cssText = 'background:var(--bg);border:1px solid var(--line);border-radius:12px;overflow:hidden;min-height:160px;display:flex;align-items:center;justify-content:center';
        cell.innerHTML = '<span class="tm-spin"></span>'; out.appendChild(cell);
        let tries = 0;
        const tryLoad = () => {
          const img = new Image(); img.alt = p; img.style.cssText = 'width:100%;display:block;cursor:pointer';
          img.onload = () => { store('toolo_img_last', String(Date.now())); cell.innerHTML = ''; cell.appendChild(img); img.onclick = async () => { try { const r = await fetch(img.src); T.download(await r.blob(), 'toolo-' + seed + '.jpg'); } catch (e) { window.open(img.src, '_blank'); } }; done++; res(); };
          img.onerror = () => { if (++tries < 3) setTimeout(tryLoad, 8000); else { cell.innerHTML = '<span style="color:var(--muted);font-size:13px;padding:10px">не получилось</span>'; bad++; res(); } };
          img.src = src + (tries ? '&r=' + tries : '');
        };
        tryLoad();
      });
      const wait = async ms => {
        for (let left = Math.ceil(ms / 1000); left > 0; left--) { g(b, '[data-st]').innerHTML = `<div class="tm-msg"><span class="tm-spin"></span> Бесплатный генератор рисует одну картинку в 45 секунд. Следующая через ${left} с…</div>`; await T.sleep(1000); }
      };
      if (Date.now() - last < GAP) await wait(GAP - (Date.now() - last));
      for (let i = 0; i < n; i++) {
        if (i) await wait(GAP);
        g(b, '[data-st]').innerHTML = `<div class="tm-msg"><span class="tm-spin"></span> Рисую${n > 1 ? ` ${i + 1} из ${n}` : ''}… обычно 10–40 секунд.</div>`;
        await loadOne(i);
        if (!document.body.contains(b)) return;
      }
      btn.disabled = false;
      g(b, '[data-st]').innerHTML = bad === n ? '<div class="tm-msg bad">Генератор сейчас перегружен. Повторите через минуту.</div>' : bad ? `<div class="tm-msg warn">Готово ${done} из ${n}.</div>` : '<div class="tm-msg ok">Готово. Нажмите на картинку, чтобы скачать.</div>';
    };
  };

  TOOL.slides = pane => {
    const THEMES = { blue: ['1E3A8A', 'FFFFFF', '2563EB', 'EFF6FF'], green: ['065F46', 'FFFFFF', '059669', 'ECFDF5'], dark: ['111827', 'F9FAFB', 'F59E0B', '1F2937'], steppe: ['0E7490', 'FFFFFF', 'D97706', 'FFFBEB'] };
    const b = box(pane, 'Текст в презентацию', 'Напишите тему — ИИ составит план, или вставьте свой текст. Получится файл PowerPoint (.pptx), который открывается в PowerPoint, Google Slides и Keynote.', `
      <div class="tm-row"><div style="flex:2"><label class="tm-f">Тема</label><input data-topic placeholder="Например: Итоги работы отдела за 2026 год"></div><div><label class="tm-f">Слайдов</label><select data-cnt><option>5</option><option selected>7</option><option>10</option></select></div></div>
      <button class="tm-btn alt" data-plan type="button">✨ Составить план с ИИ</button><div data-st></div>
      <label class="tm-f">Текст слайдов</label>
      <textarea data-txt rows="12" placeholder="# Заголовок презентации&#10;Подзаголовок&#10;&#10;## Первый слайд&#10;- пункт&#10;- пункт&#10;&#10;## Второй слайд&#10;- пункт"></textarea>
      <div class="tm-note"># — титульный слайд, ## — новый слайд, строки с «-» — пункты, остальные строки — обычный текст.</div>
      <div class="tm-row"><div><label class="tm-f">Оформление</label><select data-th><option value="blue">Синее деловое</option><option value="green">Зелёное</option><option value="steppe">Степь (бирюза и золото)</option><option value="dark">Тёмное</option></select></div>
        <div><label class="tm-f">Имя файла</label><input data-fn value="Презентация"></div></div>
      <button class="tm-btn" data-make type="button">Скачать .pptx</button><div data-out></div>`);
    const st = h => g(b, '[data-st]').innerHTML = h;
    g(b, '[data-plan]').onclick = async () => {
      const topic = g(b, '[data-topic]').value.trim(); if (!topic) { st('<div class="tm-msg warn">Напишите тему.</div>'); return; }
      const n = g(b, '[data-cnt]').value; st('<div class="tm-msg"><span class="tm-spin"></span> Составляю план…</div>');
      try {
        let ans = await ask([{ role: 'system', content: 'Ты составляешь текст для слайдов. Отвечай ТОЛЬКО разметкой: первая строка "# Название", вторая — подзаголовок, далее слайды "## Заголовок" и 3–5 коротких пунктов "- ...". Без вступлений, без нумерации слайдов, без markdown-выделений.' }, { role: 'user', content: `Тема: ${topic}. Слайдов: ${n}. Язык — язык темы.` }], { temp: 0.5 });
        ans = ans.replace(/\*\*/g, '').replace(/^```\w*|```$/gm, '').trim();
        g(b, '[data-txt]').value = ans; g(b, '[data-fn]').value = topic.slice(0, 60); st('<div class="tm-msg ok">План готов — поправьте текст при желании и скачайте.</div>');
      } catch (e) { st('<div class="tm-msg bad">ИИ сейчас перегружен. Повторите через минуту или напишите текст сами.</div>'); }
    };
    const parse = txt => {
      const slides = []; let cur = null, title = null;
      txt.split('\n').forEach(raw => {
        const l = raw.trim(); if (!l) return;
        if (/^#\s/.test(l) && !title) { title = { t: l.slice(2).trim(), sub: '' }; cur = null; return; }
        if (/^##+\s/.test(l)) { cur = { t: l.replace(/^#+\s*/, ''), items: [] }; slides.push(cur); return; }
        const it = l.match(/^(?:[-*•]|\d+[.)])\s+(.*)/);
        if (!cur && title && !title.sub && !it) { title.sub = l; return; }
        if (!cur) { cur = { t: '', items: [] }; slides.push(cur); }
        cur.items.push({ text: it ? it[1] : l, bullet: !!it });
      });
      return { title, slides };
    };
    g(b, '[data-make]').onclick = async () => {
      const { title, slides } = parse(g(b, '[data-txt]').value);
      if (!title && !slides.length) { g(b, '[data-out]').innerHTML = '<div class="tm-msg warn">Добавьте текст слайдов.</div>'; return; }
      g(b, '[data-out]').innerHTML = '<div class="tm-msg"><span class="tm-spin"></span> Собираю файл…</div>';
      try {
        await T.load(T.LIB.pptx);
        const [bg, fg, acc, light] = THEMES[g(b, '[data-th]').value], dark = g(b, '[data-th]').value === 'dark';
        const P = new window.PptxGenJS(); P.layout = 'LAYOUT_WIDE';
        const F = 'Arial';
        if (title) {
          const s = P.addSlide(); s.background = { color: bg };
          s.addShape(P.ShapeType.rect, { x: 0.8, y: 3.55, w: 1.6, h: 0.08, fill: { color: acc }, line: { color: acc } });
          s.addText(title.t, { x: 0.8, y: 1.6, w: 11.7, h: 1.9, fontFace: F, fontSize: 40, bold: true, color: fg, valign: 'bottom' });
          if (title.sub) s.addText(title.sub, { x: 0.8, y: 3.85, w: 11.7, h: 1, fontFace: F, fontSize: 20, color: fg, transparency: 15 });
        }
        slides.forEach((sl, i) => {
          const s = P.addSlide(); s.background = { color: dark ? bg : 'FFFFFF' };
          s.addShape(P.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.12, fill: { color: acc }, line: { color: acc } });
          if (sl.t) s.addText(sl.t, { x: 0.7, y: 0.45, w: 11.9, h: 1, fontFace: F, fontSize: 28, bold: true, color: dark ? fg : bg });
          const items = sl.items.map(it => ({ text: it.text, options: it.bullet ? { bullet: { indent: 18 }, paraSpaceAfter: 10 } : { paraSpaceAfter: 10 } }));
          if (items.length) s.addText(items, { x: 0.8, y: 1.6, w: 11.7, h: 5.2, fontFace: F, fontSize: items.length > 6 ? 16 : 20, color: dark ? fg : '1F2937', valign: 'top' });
          s.addText(String(i + 1 + (title ? 1 : 0)), { x: 12.2, y: 6.95, w: 0.8, h: 0.4, fontFace: F, fontSize: 11, color: '9CA3AF', align: 'right' });
          if (!dark) s.addShape(P.ShapeType.rect, { x: 0.7, y: 1.4, w: 0.9, h: 0.05, fill: { color: acc }, line: { color: acc } });
        });
        const name = (g(b, '[data-fn]').value.trim() || 'Презентация').replace(/[\\/:*?"<>|]/g, '') + '.pptx';
        const blob = await P.write({ outputType: 'blob' });
        T.download(blob, name);
        g(b, '[data-out]').innerHTML = `<div class="tm-msg ok">Готово: ${esc(name)} — ${(title ? 1 : 0) + slides.length} слайдов.</div>`;
      } catch (e) { console.error(e); g(b, '[data-out]').innerHTML = '<div class="tm-msg bad">Не удалось собрать файл. Обновите страницу и попробуйте снова.</div>'; }
    };
  };

  T.ai = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">ИИ-помощник</h1><p class="sub">Бесплатный ИИ-чат, картинки и презентации по описанию</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'ai');
  };
})(window.TM);
