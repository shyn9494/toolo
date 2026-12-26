/* toolo — шаблоны документов для Казахстана: заявления, приказы, договоры, таблицы Excel.
   Человек заполняет поля, видит документ сразу и скачивает Word или Excel. Всё делается в браузере. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const LG = () => window.TOOLO_LANG || 'ru';
  const pick = o => o[LG()] || o.ru;
  const g = (b, s) => b.querySelector(s);
  const KEY = 'toolo_tpl_vals';
  const C = pick({
    ru: { t: 'Шаблоны документов', l: 'Выберите шаблон, заполните поля — документ собирается на глазах. Скачайте Word или Excel и при необходимости поправьте.', q: 'Поиск: заявление на отпуск, договор аренды, табель…', all: 'Все', found: 'Шаблонов', none: 'Ничего не нашлось. Попробуйте другое слово.', open: 'Заполнить', back: '← Все шаблоны', fill: 'Заполните поля', prev: 'Как будет выглядеть', word: 'Скачать Word', excel: 'Скачать Excel', print: 'Печать или PDF', clear: 'Очистить поля', saved: 'Поля запоминаются в этом браузере, чтобы не вводить заново.', disc: 'Шаблоны — для ознакомления и удобства. Это не юридическая консультация: toolo не несёт ответственности за последствия их использования. Перед подписанием проверьте текст под свою ситуацию и действующие нормы, а для сложных сделок обратитесь к юристу или нотариусу.', load: 'Загружаем шаблоны…', ex: 'Excel', wd: 'Word' },
    kk: { t: 'Құжат үлгілері', l: 'Үлгіні таңдап, өрістерді толтырыңыз — құжат бірден жиналады. Word не Excel түрінде жүктеп алыңыз.', q: 'Іздеу: демалыс өтініші, жалға алу шарты, табель…', all: 'Барлығы', found: 'Үлгілер', none: 'Ештеңе табылмады. Басқа сөзбен іздеп көріңіз.', open: 'Толтыру', back: '← Барлық үлгілер', fill: 'Өрістерді толтырыңыз', prev: 'Құжат көрінісі', word: 'Word жүктеу', excel: 'Excel жүктеу', print: 'Басып шығару немесе PDF', clear: 'Өрістерді тазалау', saved: 'Өрістер осы браузерде есте сақталады.', disc: 'Үлгілер танысу және ыңғайлылық үшін берілген. Бұл заң кеңесі емес: toolo оларды пайдалану салдары үшін жауап бермейді. Қол қоймас бұрын мәтінді өз жағдайыңызға және қолданыстағы нормаларға сай тексеріңіз, күрделі мәмілелер үшін заңгерге немесе нотариусқа жүгініңіз.', load: 'Үлгілер жүктелуде…', ex: 'Excel', wd: 'Word' },
    en: { t: 'Document templates', l: 'Pick a template and fill in the fields — the document builds as you type. Download it as Word or Excel. Templates are in Russian and Kazakh, as used in Kazakhstan.', q: 'Search (in Russian): отпуск, договор аренды, табель…', all: 'All', found: 'Templates', none: 'Nothing found. Try another word.', open: 'Fill in', back: '← All templates', fill: 'Fill in the fields', prev: 'Preview', word: 'Download Word', excel: 'Download Excel', print: 'Print or PDF', clear: 'Clear fields', saved: 'Fields are remembered in this browser.', disc: 'Templates are provided for reference and convenience. This is not legal advice: toolo is not responsible for the consequences of using them. Before signing, check the text against your situation and current rules, and see a lawyer or notary for complex deals.', load: 'Loading templates…', ex: 'Excel', wd: 'Word' }
  });
  const CATS = { hr: { ru: 'Кадры', kk: 'Кадрлар', en: 'HR' }, buh: { ru: 'Бухгалтерия и ИП', kk: 'Бухгалтерия және ЖК', en: 'Accounting' }, dog: { ru: 'Договоры', kk: 'Шарттар', en: 'Contracts' }, life: { ru: 'Личные', kk: 'Жеке', en: 'Personal' }, office: { ru: 'Офис', kk: 'Кеңсе', en: 'Office' }, kk: { ru: 'На казахском', kk: 'Қазақша', en: 'In Kazakh' } };
  // пары «русский — казахский» приходят из данных: поле alt
  const PAIR = {}, RU_OF = {};
  let DATA = null;
  const load = () => DATA ? Promise.resolve(DATA) : fetch('/assets/data/templates-v1.json?v=2').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(d => { d.list.forEach(t => { if (t.alt) { if (t.lang === 'kk') RU_OF[t.id] = t.alt; else PAIR[t.id] = t.alt; } }); return (DATA = d); });
  const vals = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const keep = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const fillStr = (s, v, blank) => String(s).replace(/\{\{(\w+)\}\}/g, (m, k) => (v[k] && String(v[k]).trim()) || (blank ? '__________' : ''));

  // ---------- предпросмотр Word-шаблона ----------
  const previewDoc = (tp, v) => tp.body.map(line => {
    const t = fillStr(line.slice(/^[>^*\-~]/.test(line) ? 1 : 0), v, true);
    if (line === '') return '<p style="margin:0;height:1em"></p>';
    if (line[0] === '>') return `<p style="margin:0;text-align:right">${esc(t)}</p>`;
    if (line[0] === '^') return `<p style="margin:4px 0;text-align:center;font-weight:700">${esc(t)}</p>`;
    if (line[0] === '*') return `<p style="margin:10px 0 2px;font-weight:700">${esc(t)}</p>`;
    if (line[0] === '-') return `<p style="margin:2px 0 2px 24px;text-indent:-14px">– ${esc(t)}</p>`;
    if (line[0] === '~') { const [a, b] = t.split('|'); return `<p style="margin:6px 0;display:flex;justify-content:space-between;gap:16px"><span>${esc(a || '')}</span><span>${esc(b || '')}</span></p>`; }
    return `<p style="margin:2px 0;text-indent:36px;text-align:justify">${esc(t)}</p>`;
  }).join('');
  const previewXls = (tp, v) => `<div style="overflow-x:auto"><table class="tm-tbl" style="font-size:12.5px">${tp.rows.slice(0, 22).map((r, i) => `<tr>${(r.length ? r : ['']).map(c => { const s = typeof c === 'string' ? fillStr(c, v, true) : c; const f = typeof s === 'string' && s[0] === '='; return `<td${i === 0 ? ' style="font-weight:700"' : ''}>${f ? '<span style="color:var(--muted)">ƒ</span>' : esc(String(s))}</td>`; }).join('')}</tr>`).join('')}</table></div>${tp.rows.length > 22 ? '<div class="tm-note">…</div>' : ''}`;

  // ---------- сборка .docx (свой минимальный Office Open XML) ----------
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const run = (t, b) => `<w:r><w:rPr>${b ? '<w:b/>' : ''}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  function docxXml(tp, v) {
    const ps = tp.body.map(line => {
      const t = fillStr(line.slice(/^[>^*\-~]/.test(line) ? 1 : 0), v, true);
      if (line === '') return '<w:p/>';
      if (line[0] === '>') return `<w:p><w:pPr><w:jc w:val="right"/><w:spacing w:after="0"/></w:pPr>${run(t)}</w:p>`;
      if (line[0] === '^') return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="60"/></w:pPr>${run(t, 1)}</w:p>`;
      if (line[0] === '*') return `<w:p><w:pPr><w:spacing w:before="160" w:after="40"/></w:pPr>${run(t, 1)}</w:p>`;
      if (line[0] === '-') return `<w:p><w:pPr><w:ind w:left="567" w:hanging="283"/><w:jc w:val="both"/><w:spacing w:after="40"/></w:pPr>${run('– ' + t)}</w:p>`;
      if (line[0] === '~') { const [a, b] = t.split('|'); return `<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="9355"/></w:tabs><w:spacing w:before="120"/></w:pPr>${run(a || '')}<w:r><w:tab/></w:r>${run(b || '')}</w:p>`; }
      return `<w:p><w:pPr><w:ind w:firstLine="709"/><w:jc w:val="both"/><w:spacing w:after="60"/></w:pPr>${run(t)}</w:p>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${ps}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  }
  async function makeDocx(tp, v) {
    await T.load(T.LIB.jszip);
    const z = new JSZip();
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    z.file('word/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="ru-RU"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>');
    z.file('word/document.xml', docxXml(tp, v));
    return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  async function makeXlsx(tp, v) {
    await T.load(T.LIB.xlsx);
    const aoa = tp.rows.map(r => r.map(c => {
      if (typeof c !== 'string') return { t: 'n', v: c };
      const s = fillStr(c, v, false);
      if (s[0] === '=') return { t: 'n', f: s.slice(1) };
      if (/^\d+([.,]\d+)?$/.test(s.trim()) && /\{\{/.test(c)) return { t: 'n', v: +s.replace(',', '.') };
      return { t: 's', v: s };
    }));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = (tp.cols || []).map(w => ({ wch: w }));
    const last = Math.max(1, (tp.cols || []).length) - 1;
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: last } }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, (tp.sheet || 'Лист1').slice(0, 31));
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const fname = (tp, ext) => tp.t.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) + ext;

  // ---------- экраны ----------
  function list(pane, d, st) {
    const show = tp => (LG() === 'kk' && PAIR[tp.id] && d.list.find(x => x.id === PAIR[tp.id])) || tp;
    const cats = d.cats.map(c => c[0]).filter(c => c !== 'kk');
    pane.innerHTML = `<div class="tm-box"><div class="tm-msg" style="font-size:13.5px;margin-top:0">⚖️ ${C.disc}</div>
      <label class="tm-f" for="tpl-q" style="margin-top:12px">${C.q.split(':')[0]}</label><input id="tpl-q" data-q placeholder="${esc(C.q)}" value="${esc(st.q || '')}" autocomplete="off">
      <div class="tm-chips" data-c style="margin-top:10px">${['all'].concat(cats).map(c => `<button type="button" data-cat="${c}" class="${(st.cat || 'all') === c ? 'on' : ''}">${c === 'all' ? C.all : esc(pick(CATS[c] || { ru: c }))}</button>`).join('')}</div>
      <div data-l style="margin-top:12px"></div></div>`;
    const draw = () => {
      const q = norm(st.q).split(/\s+/).filter(Boolean);
      const items = d.list.filter(tp => !RU_OF[tp.id] && (!st.cat || st.cat === 'all' || tp.cat === st.cat) && q.every(w => norm(tp.t + ' ' + tp.d + ' ' + tp.tags + ' ' + (PAIR[tp.id] ? (d.list.find(x => x.id === PAIR[tp.id]) || {}).t + ' ' : '') + (CATS[tp.cat] ? CATS[tp.cat].ru : '')).includes(w)));
      g(pane, '[data-l]').innerHTML = items.length ? `<div class="tm-note" style="margin:0 0 8px">${C.found}: ${items.length}</div><div class="tm-links" data-notr>${items.map(tp => `<a href="#" data-id="${tp.id}"><i>${tp.kind === 'xlsx' ? C.ex : C.wd}</i><b>${esc(show(tp).t)}</b><span>${esc(show(tp).d)}</span></a>`).join('')}</div>` : `<div class="tm-msg">${C.none}</div>`;
    };
    let tm; g(pane, '[data-q]').addEventListener('input', e => { st.q = e.target.value; clearTimeout(tm); tm = setTimeout(draw, 150); });
    pane.onclick = e => {
      const c = e.target.closest('[data-cat]'); if (c) { st.cat = c.dataset.cat; T.qa('[data-cat]', pane).forEach(x => x.classList.toggle('on', x === c)); draw(); return; }
      const a = e.target.closest('[data-id]'); if (a) { e.preventDefault(); st.open = a.dataset.id; st.picked = false; edit(pane, d, st); try { history.replaceState(null, '', '?t=' + st.open); } catch (er) {} pane.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
    draw();
  }
  function edit(pane, d, st) {
    if (LG() === 'kk' && PAIR[st.open] && !st.picked) { st.open = PAIR[st.open]; }
    st.picked = true;
    const tp = d.list.find(x => x.id === st.open); if (!tp) { st.open = null; return list(pane, d, st); }
    const v = vals();
    pane.innerHTML = `<div class="tm-box"><div class="tm-btns" style="margin-top:0"><button type="button" class="tm-btn alt sm" data-back>${C.back}</button></div>
      ${(PAIR[tp.id] || RU_OF[tp.id]) ? `<div class="tm-chips" data-lng style="margin-top:12px"><span style="font-size:13px;font-weight:700;color:var(--muted);align-self:center;margin-right:4px">${{ ru: 'Язык документа', kk: 'Құжат тілі', en: 'Document language' }[LG()] || 'Язык документа'}:</span><button type="button" data-to="${RU_OF[tp.id] || tp.id}" class="${RU_OF[tp.id] ? '' : 'on'}">Русский</button><button type="button" data-to="${PAIR[tp.id] || tp.id}" class="${RU_OF[tp.id] ? 'on' : ''}">Қазақша</button></div>` : ''}
      <h3 style="margin-top:10px" data-notr>${esc(tp.t)}</h3><p class="tm-lead" data-notr>${esc(tp.d)}</p>
      <div class="tm-row" style="align-items:flex-start;flex-wrap:wrap">
        <div style="flex:1 1 280px;min-width:0"><div class="tm-f" style="font-weight:700;color:var(--ink)">${C.fill}</div>
          ${tp.fields.map(f => `<label class="tm-f" for="tf-${f.k}" data-notr>${esc(f.l)}</label>${/text|why|exp|skills|what$/.test(f.k) && (f.ph || '').length > 40 ? `<textarea id="tf-${f.k}" data-k="${f.k}" rows="3" placeholder="${esc(f.ph)}" data-notr>${esc(v[f.k] || '')}</textarea>` : `<input id="tf-${f.k}" data-k="${f.k}" placeholder="${esc(f.ph)}" value="${esc(v[f.k] || '')}" data-notr>`}`).join('')}
          <div class="tm-note">${C.saved}</div></div>
        <div style="flex:1.4 1 340px;min-width:0"><div class="tm-f" style="font-weight:700;color:var(--ink)">${C.prev}</div>
          <div data-pv data-notr style="background:#fff;color:#111;border:1px solid var(--line);border-radius:12px;padding:28px 30px;font:15px/1.55 'Times New Roman',Times,serif;min-height:260px;box-shadow:0 6px 20px rgba(0,0,0,.06)"></div></div>
      </div>
      <div class="tm-btns">${tp.kind === 'xlsx' ? `<button type="button" class="tm-btn" data-x>${C.excel}</button>` : `<button type="button" class="tm-btn" data-w>${C.word}</button><button type="button" class="tm-btn alt" data-p>${C.print}</button>`}<button type="button" class="tm-btn alt" data-clr>${C.clear}</button></div>
      <div data-out></div>
      <div class="tm-note" style="margin-top:12px">⚖️ ${C.disc}</div></div>`;
    const cur = () => { const o = Object.assign({}, vals()); T.qa('[data-k]', pane).forEach(i => { o[i.dataset.k] = i.value; }); return o; };
    const draw = () => { const o = cur(); g(pane, '[data-pv]').innerHTML = tp.kind === 'xlsx' ? previewXls(tp, o) : previewDoc(tp, o); };
    pane.oninput = e => { if (e.target.dataset.k) { const all = vals(); all[e.target.dataset.k] = e.target.value; keep(all); draw(); } };
    pane.onclick = async e => {
      const lt = e.target.closest('[data-to]'); if (lt && lt.dataset.to !== tp.id) { st.open = lt.dataset.to; try { history.replaceState(null, '', '?t=' + st.open); } catch (er) {} return edit(pane, d, st); }
      if (e.target.closest('[data-back]')) { st.open = null; try { history.replaceState(null, '', location.pathname); } catch (er) {} return list(pane, d, st); }
      const out = g(pane, '[data-out]');
      try {
        if (e.target.closest('[data-w]')) { T.msg(out, '…'); T.download(await makeDocx(tp, cur()), fname(tp, '.docx')); out.innerHTML = ''; }
        if (e.target.closest('[data-x]')) { T.msg(out, '…'); T.download(await makeXlsx(tp, cur()), fname(tp, '.xlsx')); out.innerHTML = ''; }
        if (e.target.closest('[data-p]')) {
          const w = window.open('', '_blank'); if (!w) return T.msg(out, 'Разрешите всплывающие окна для печати.', 'bad');
          w.document.write(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${esc(tp.t)}</title><style>@page{size:A4;margin:20mm 15mm 20mm 30mm}body{font:14pt/1.5 'Times New Roman',Times,serif;color:#000}</style></head><body>${previewDoc(tp, cur())}<script>setTimeout(()=>print(),300)<\/script></body></html>`); w.document.close();
        }
        if (e.target.closest('[data-clr]')) { const all = vals(); tp.fields.forEach(f => { delete all[f.k]; }); keep(all); T.qa('[data-k]', pane).forEach(i => { i.value = ''; }); draw(); }
      } catch (er) { T.fail(out, er); }
    };
    draw();
  }

  T.tpl = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = '';
    const pane = document.createElement('div'); c.appendChild(pane);
    T.msg(pane, C.load);
    const st = { q: '', cat: opts.cat || 'all', open: new URLSearchParams(location.search).get('t') };
    load().then(d => st.open ? edit(pane, d, st) : list(pane, d, st)).catch(e => T.fail(pane, e));
  };
})(window.TM);
