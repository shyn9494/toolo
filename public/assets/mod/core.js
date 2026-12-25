/* toolo — ядро модулей разделов. Общие помощники для хаба и отдельных страниц. */
window.TM = window.TM || {};
(function (T) {
  'use strict';
  if (T._core) return; T._core = true;

  T.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  T.q = (s, el = document) => el.querySelector(s);
  T.qa = (s, el = document) => [...el.querySelectorAll(s)];
  T.num = (n, d = 2) => (isFinite(n) ? Number(n).toLocaleString('ru-RU', { maximumFractionDigits: d }) : '—');
  T.bytes = b => (b < 1024 ? b + ' Б' : b < 1048576 ? Math.round(b / 1024) + ' КБ' : (b / 1048576).toFixed(2) + ' МБ');
  T.sleep = ms => new Promise(r => setTimeout(r, ms));

  // --- загрузка библиотек по требованию (один раз) ---
  const loading = {};
  T.load = src => loading[src] || (loading[src] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = res;
    s.onerror = () => { delete loading[src]; rej(new Error('Не удалось загрузить компонент. Проверьте интернет и попробуйте ещё раз.')); };
    document.head.appendChild(s);
  }));
  T.LIB = {
    pdfjs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    pdfjsWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    pdflib: 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
    jszip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
    xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
    pptx: 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
    tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
    mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
    leaflet: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
    leafletCss: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
  };
  T.css = href => {
    if (document.querySelector(`link[href^="${href}"]`)) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l);
  };
  T.pdfjs = async () => {
    await T.load(T.LIB.pdfjs);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = T.LIB.pdfjsWorker;
    return window.pdfjsLib;
  };
  T.pdflib = async () => { await T.load(T.LIB.pdflib); return window.PDFLib; };
  T.zip = async () => { await T.load(T.LIB.jszip); return window.JSZip; };

  // --- сеть ---
  T.json = async (url, ms = 12000, opts = {}) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(url, Object.assign({ signal: c.signal }, opts));
      clearTimeout(t);
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { clearTimeout(t); return null; }
  };
  T.fetchText = async (url, ms = 12000) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try { const r = await fetch(url, { signal: c.signal }); clearTimeout(t); return r.ok ? await r.text() : null; }
    catch (e) { clearTimeout(t); return null; }
  };

  // --- файлы ---
  T.download = (blob, name) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
  };
  T.baseName = name => String(name || 'file').replace(/\.[^.]+$/, '');
  T.copy = async (text, btn) => {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e2) {} ta.remove();
    }
    if (btn) { const o = btn.textContent; btn.textContent = o.trim().length <= 2 ? '✓' : 'Скопировано ✓'; setTimeout(() => (btn.textContent = o), 1400); }
  };

  // --- интерфейс ---
  // Вкладки раздела. list: [{id, t, ico}]. Активная вкладка попадает в адрес (#раздел/вкладка).
  T.tabs = (root, list, onPick, start, sec) => {
    root.insertAdjacentHTML('beforeend', `<div class="tm-tabs" role="tablist">${list.map(x => `<button type="button" role="tab" data-id="${x.id}">${x.ico ? `<span class="tm-ti">${x.ico}</span>` : ''}${x.t}</button>`).join('')}</div><div class="tm-pane"></div>`);
    const pane = root.lastElementChild, bar = pane.previousElementSibling;
    const pick = id => {
      bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
      pane.innerHTML = '';
      try { onPick(id, pane); } catch (e) { pane.innerHTML = `<div class="tm-msg bad">Ошибка: ${T.esc(e.message)}</div>`; console.error(e); }
      if (sec) { try { history.replaceState(null, '', location.pathname + location.search + '#' + sec + '/' + id); } catch (e) {} }
    };
    bar.onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.id); };
    pick(start && list.some(x => x.id === start) ? start : list[0].id);
    return pick;
  };

  // Зона загрузки файлов: перетаскивание или выбор.
  T.drop = (el, o) => {
    const id = 'f' + Math.random().toString(36).slice(2);
    el.innerHTML = `<label class="tm-drop" for="${id}">
      <span class="tm-drop-ico">⇪</span>
      <b>${o.label || 'Перетащите файл сюда'}</b>
      <span class="tm-drop-sub">или <u>выберите на устройстве</u>${o.hint ? ' · ' + o.hint : ''}</span>
      <input id="${id}" type="file" ${o.multiple ? 'multiple' : ''} accept="${o.accept || ''}" hidden>
    </label>`;
    const lab = el.firstElementChild, inp = lab.querySelector('input');
    const take = files => { files = [...files]; if (o.accept) files = files.filter(f => T.accepts(f, o.accept)); if (files.length) o.onFiles(o.multiple ? files : [files[0]]); };
    inp.onchange = () => { take(inp.files); inp.value = ''; };
    ['dragenter', 'dragover'].forEach(ev => lab.addEventListener(ev, e => { e.preventDefault(); lab.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => lab.addEventListener(ev, e => { e.preventDefault(); lab.classList.remove('over'); }));
    lab.addEventListener('drop', e => take(e.dataTransfer.files));
    return inp;
  };
  T.accepts = (f, accept) => accept.split(',').map(s => s.trim().toLowerCase()).some(a =>
    a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a);

  // Мини-экран: отдельное окно поверх всех окон и программ (Chrome, Edge, Opera на компьютере).
  T.pipOk = () => 'documentPictureInPicture' in window && !(navigator.userAgentData && navigator.userAgentData.mobile);
  T.pip = async (w = 480, h = 300) => {
    if (!T.pipOk()) return null;
    const win = await window.documentPictureInPicture.requestWindow({ width: w, height: h });
    // переносим оформление сайта, чтобы окно выглядело так же
    document.querySelectorAll('link[rel="stylesheet"], style').forEach(n => win.document.head.appendChild(n.cloneNode(true)));
    win.document.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || '');
    win.document.body.style.cssText = 'margin:0;background:var(--bg,#fff);color:var(--ink,#0f2433);font-family:inherit;overflow:auto';
    return win;
  };
  T.pipNote = () => ({ ru: 'Мини-экран работает в Chrome, Edge и Opera на компьютере.', kk: 'Шағын экран компьютердегі Chrome, Edge және Opera браузерлерінде жұмыс істейді.', en: 'The mini screen works in Chrome, Edge and Opera on a computer.' })[window.TOOLO_LANG || 'ru'];
  T.msg = (el, html, type = '') => { el.innerHTML = `<div class="tm-msg ${type}">${html}</div>`; };
  T.progress = (el, text, p) => {
    el.innerHTML = `<div class="tm-msg"><div class="tm-prog-t">${T.esc(text)}</div>${p != null ? `<div class="tm-prog"><i style="width:${Math.max(3, Math.min(100, p))}%"></i></div>` : '<div class="tm-spin"></div>'}</div>`;
  };
  T.fail = (el, e) => { console.error(e); T.msg(el, '⚠️ ' + T.esc(e && e.message ? e.message : String(e)), 'bad'); };

  // --- Word (.docx) своими руками: блоки [{type:'h1'|'h2'|'p'|'li'|'pb', text}] ---
  T.docx = async blocks => {
    const JSZip = await T.zip();
    const x = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
    const NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const body = blocks.map(b => {
      if (b.type === 'pb') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      const st = b.type === 'h1' ? 'Heading1' : b.type === 'h2' ? 'Heading2' : null;
      const text = b.type === 'li' ? '• ' + b.text : b.text;
      const runs = String(text).split('\n').map((ln, i) => (i ? '<w:r><w:br/></w:r>' : '') + `<w:r><w:t xml:space="preserve">${x(ln)}</w:t></w:r>`).join('');
      return `<w:p>${st ? `<w:pPr><w:pStyle w:val="${st}"/></w:pPr>` : b.type === 'li' ? '<w:pPr><w:ind w:left="357"/></w:pPr>' : ''}${runs}</w:p>`;
    }).join('');
    const zip = new JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    zip.file('word/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${NS}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="ru-RU"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style></w:styles>`);
    zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${NS}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  };

  // Текст из .docx (для сравнения документов и т.п.)
  T.docxText = async file => {
    const JSZip = await T.zip();
    const z = await JSZip.loadAsync(await file.arrayBuffer());
    const xml = await z.file('word/document.xml').async('string');
    return xml.replace(/<w:tab\/>/g, '\t').replace(/<\/w:p>/g, '\n').replace(/<w:br[^>]*\/>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  };
})(window.TM);
