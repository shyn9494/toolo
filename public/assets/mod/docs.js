/* toolo — Документы: PDF-инструменты. Всё обрабатывается в браузере, файлы никуда не отправляются. */
(function (T) {
  'use strict';
  const esc = T.esc;

  const TOOLS = [
    { id: 'merge', t: 'Объединить', ico: '🧩' },
    { id: 'img2pdf', t: 'Фото → PDF', ico: '🖼️' },
    { id: 'split', t: 'Разделить', ico: '✂️' },
    { id: 'order', t: 'Страницы и поворот', ico: '🔀' },
    { id: 'compress', t: 'Сжать', ico: '🗜️' },
    { id: 'sign', t: 'Подпись, печать, знак', ico: '✍️' },
    { id: 'tojpg', t: 'PDF → JPG', ico: '🏞️' },
    { id: 'word', t: 'PDF → Word', ico: '📝' },
    { id: 'excel', t: 'PDF → Excel', ico: '📊' },
    { id: 'ppt', t: 'PDF → PowerPoint', ico: '📽️' },
    { id: 'md', t: 'PDF → текст', ico: '📄' },
    { id: 'ocr', t: 'Распознать скан (OCR)', ico: '🔍' },
    { id: 'compare', t: 'Сравнить документы', ico: '⚖️' },
    { id: 'topdf', t: 'Word / текст → PDF', ico: '🖨️' },
    { id: 'xl2pdf', t: 'Excel → PDF', ico: '📗' },
    { id: 'crop', t: 'Обрезать поля', ico: '📐' },
    { id: 'addtext', t: 'Текст на PDF', ico: '🔤' },
    { id: 'images', t: 'Извлечь картинки', ico: '🖼' }
  ];
  T.DOC_TOOLS = TOOLS;

  // ---------- общие помощники ----------
  function box(pane, title, lead) {
    const b = document.createElement('div');
    b.className = 'tm-box';
    b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}<div class="z-in"></div><div class="z-opt"></div><div class="z-act"></div><div class="z-out"></div>`;
    pane.appendChild(b);
    const g = s => b.querySelector(s);
    return { b, inp: g('.z-in'), opt: g('.z-opt'), act: g('.z-act'), out: g('.z-out') };
  }
  const privacy = '<div class="tm-note">🔒 Файлы обрабатываются прямо в вашем браузере и никуда не загружаются.</div>';

  async function openPdf(file) {
    const lib = await T.pdfjs();
    const data = new Uint8Array(await file.arrayBuffer());
    try { return await lib.getDocument({ data }).promise; }
    catch (e) {
      if (e && e.name === 'PasswordException') throw new Error('PDF защищён паролем. Снимите пароль и попробуйте снова.');
      throw new Error('Не удалось прочитать PDF — файл повреждён или это не PDF.');
    }
  }
  async function loadDoc(file) {
    const L = await T.pdflib();
    try { return await L.PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true }); }
    catch (e) { throw new Error('Не удалось открыть «' + file.name + '» — файл повреждён или это не PDF.'); }
  }
  async function renderPage(pdf, n, scale) {
    const page = await pdf.getPage(n);
    const vp = page.getViewport({ scale });
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(vp.width)); cv.height = Math.max(1, Math.round(vp.height));
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const w1 = page.getViewport({ scale: 1 });
    page.cleanup();
    return { canvas: cv, vp, wPt: w1.width, hPt: w1.height };
  }
  const toBlob = (cv, type = 'image/jpeg', q = 0.9) => new Promise(r => cv.toBlob(r, type, q));
  const pdfBlob = bytes => new Blob([bytes], { type: 'application/pdf' });
  function parseRanges(str, max) {
    const out = [];
    for (const part of String(str).split(/[,;]/)) {
      const p = part.trim(); if (!p) continue;
      const m = p.match(/^(\d+)?\s*[-–]\s*(\d+)?$/);
      if (m && (m[1] || m[2])) {
        let a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : max;
        if (a > b) [a, b] = [b, a];
        for (let i = a; i <= b; i++) if (i >= 1 && i <= max) out.push(i - 1);
      } else if (/^\d+$/.test(p)) {
        const i = +p; if (i < 1 || i > max) throw new Error(`Страницы ${i} нет — в документе ${max} стр.`);
        out.push(i - 1);
      } else throw new Error('Не понял «' + p + '». Пример: 1-3, 5, 8-');
    }
    return out;
  }
  // Картинка → холст с учётом поворота из EXIF (фото с телефона не «лягут на бок»).
  async function imageCanvas(file, maxSide = 3000) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) {
      bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Не удалось открыть картинку «' + file.name + '». Поддерживаются JPG, PNG, WEBP.')); im.src = URL.createObjectURL(file); });
    }
    const w = bmp.width, h = bmp.height, k = Math.min(1, maxSide / Math.max(w, h));
    const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
    return cv;
  }
  async function addImagePage(doc, file, mode) {
    const cv = await imageCanvas(file);
    const bytes = new Uint8Array(await (await toBlob(cv, 'image/jpeg', 0.9)).arrayBuffer());
    const img = await doc.embedJpg(bytes);
    if (mode === 'a4') {
      const land = cv.width > cv.height;
      const W = land ? 841.89 : 595.28, H = land ? 595.28 : 841.89, m = 28;
      const k = Math.min((W - 2 * m) / cv.width, (H - 2 * m) / cv.height);
      const w = cv.width * k, h = cv.height * k;
      doc.addPage([W, H]).drawImage(img, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
    } else {
      const k = 0.75; // пиксели → пункты (96 dpi)
      doc.addPage([cv.width * k, cv.height * k]).drawImage(img, { x: 0, y: 0, width: cv.width * k, height: cv.height * k });
    }
  }
  // Список файлов с порядком.
  function fileList(el, files, onChange) {
    const draw = () => {
      el.innerHTML = files.length ? `<ul class="tm-files">${files.map((f, i) => `<li><span>${/pdf$/i.test(f.name) ? '📕' : '🖼️'}</span><span class="n">${esc(f.name)}</span><span class="s">${T.bytes(f.size)}</span>
        <button type="button" data-a="up" data-i="${i}" title="Выше" ${i ? '' : 'disabled'}>↑</button><button type="button" data-a="dn" data-i="${i}" title="Ниже" ${i < files.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-a="rm" data-i="${i}" title="Убрать">✕</button></li>`).join('')}</ul>` : '';
      onChange && onChange();
    };
    el.onclick = e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const i = +b.dataset.i;
      if (b.dataset.a === 'up' && i) [files[i - 1], files[i]] = [files[i], files[i - 1]];
      if (b.dataset.a === 'dn' && i < files.length - 1) [files[i + 1], files[i]] = [files[i], files[i + 1]];
      if (b.dataset.a === 'rm') files.splice(i, 1);
      draw();
    };
    draw();
    return draw;
  }
  function doneMsg(el, text, blob, name, extraHTML = '') {
    T.msg(el, `✅ ${text}<div class="tm-btns"><button type="button" class="tm-btn" data-dl>⬇ Скачать ${esc(name)}</button></div>${extraHTML}`, 'ok');
    el.querySelector('[data-dl]').onclick = () => T.download(blob, name);
    T.download(blob, name);
  }
  function singleFile(z, accept, label, onFile) {
    T.drop(z.inp, { accept, label, onFiles: fs => onFile(fs[0]) });
  }
  function fileBadge(z, f, extra = '') {
    z.inp.insertAdjacentHTML('beforeend', `<div class="tm-note" data-badge>📎 <b>${esc(f.name)}</b> · ${T.bytes(f.size)}${extra}</div>`);
  }
  function clearBadge(z) { z.inp.querySelectorAll('[data-badge]').forEach(x => x.remove()); }

  // ---------- текстовый слой PDF ----------
  async function pageLines(page) {
    const tc = await page.getTextContent();
    const items = tc.items.filter(i => typeof i.str === 'string' && i.str.length).map(i => ({
      s: i.str, x: i.transform[4], y: i.transform[5],
      h: Math.abs(i.transform[3]) || Math.hypot(i.transform[2], i.transform[3]) || i.height || 10, w: i.width || 0
    }));
    items.sort((a, b) => (b.y - a.y) || (a.x - b.x));
    const lines = [];
    for (const it of items) {
      const L = lines[lines.length - 1];
      if (L && Math.abs(L.y - it.y) <= Math.max(2, Math.min(L.h, it.h) * 0.5)) L.items.push(it);
      else lines.push({ y: it.y, h: it.h, items: [it] });
    }
    for (const L of lines) {
      L.items.sort((a, b) => a.x - b.x);
      let t = '', end = null;
      for (const it of L.items) {
        if (end !== null && it.x - end > L.h * 0.22 && !/\s$/.test(t) && !/^\s/.test(it.s)) t += ' ';
        t += it.s; end = it.x + it.w;
      }
      L.text = t.replace(/\s+/g, ' ').trim();
      L.x = L.items[0].x;
      L.h = Math.max(...L.items.map(i => i.h));
    }
    return lines.filter(L => L.text);
  }
  async function pdfStructure(pdf, prog) {
    const pages = []; const hs = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const lines = await pageLines(page);
      pages.push(lines);
      lines.forEach(L => { for (let k = 0; k < Math.min(L.text.length, 400); k += 15) hs.push(L.h); });
      page.cleanup(); prog && prog(n, pdf.numPages);
    }
    hs.sort((a, b) => a - b);
    const body = hs.length ? hs[Math.floor(hs.length / 2)] : 10;
    const blocks = [];
    const bul = /^([•●▪◦·∙\-–—*])\s+/, num = /^(\d{1,3}[.)]|[a-zа-я]\))\s+/i;
    pages.forEach((lines, pi) => {
      if (pi) blocks.push({ type: 'pb' });
      let cur = null, prev = null;
      for (const L of lines) {
        const h1 = L.h >= body * 1.55 && L.text.length < 120;
        const h2 = !h1 && L.h >= body * 1.18 && L.text.length < 160;
        const isBul = bul.test(L.text), isNum = num.test(L.text);
        const gap = prev ? prev.y - L.y : 0;
        const bigGap = prev && gap > Math.max(L.h, prev.h) * 1.7;
        if (h1 || h2) {
          const t = h1 ? 'h1' : 'h2';
          if (cur && cur.type === t && !bigGap) cur.text += ' ' + L.text;
          else { cur = { type: t, text: L.text }; blocks.push(cur); }
        } else if (isBul || isNum) {
          cur = { type: 'li', num: isNum, text: isBul ? L.text.replace(bul, '') : L.text, x0: L.x }; blocks.push(cur);
        } else if (cur && cur.type === 'li' && !bigGap && L.x > cur.x0 + 2) {
          cur.text += ' ' + L.text;
        } else if (!cur || cur.type !== 'p' || bigGap || (prev && L.x - prev.x > body * 1.2)) {
          cur = { type: 'p', text: L.text }; blocks.push(cur);
        } else {
          cur.text = /[а-яёәғқңөұүһіa-z]-$/i.test(cur.text) ? cur.text.slice(0, -1) + L.text : cur.text + ' ' + L.text;
        }
        prev = L;
      }
    });
    return { blocks, pages, empty: hs.length === 0 };
  }
  function toMarkdown(blocks) {
    return blocks.map(b => b.type === 'pb' ? '\n---\n' : b.type === 'h1' ? '# ' + b.text : b.type === 'h2' ? '## ' + b.text :
      b.type === 'li' ? (b.num ? b.text : '- ' + b.text) : b.text).join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  function toPlain(blocks) {
    return blocks.map(b => b.type === 'pb' ? '' : b.type === 'li' && !b.num ? '• ' + b.text : b.text).join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  const scanHint = (el, pick) => {
    T.msg(el, '⚠️ В этом PDF нет текстового слоя — скорее всего, это скан или фото. Чтобы получить текст, распознайте его: <div class="tm-btns"><button type="button" class="tm-btn" data-ocr>🔍 Распознать текст (OCR)</button></div>', 'warn');
    el.querySelector('[data-ocr]').onclick = () => pick && pick('ocr');
  };

  // ---------- инструменты ----------
  const TOOL = {};

  function mergeTool(pane, imagesOnly) {
    const z = box(pane, imagesOnly ? 'Фото и сканы → один PDF' : 'Объединить PDF и картинки',
      imagesOnly ? 'Добавьте фото документов (JPG, PNG, WEBP) — получится аккуратный PDF. Поворот фото с телефона учитывается.' : 'Добавьте PDF-файлы и фото, расставьте по порядку — получится один PDF.');
    const files = [];
    const listEl = document.createElement('div');
    T.drop(z.inp, {
      accept: imagesOnly ? 'image/*' : '.pdf,application/pdf,image/*', multiple: true,
      label: imagesOnly ? 'Перетащите фото сюда' : 'Перетащите PDF и фото сюда', hint: 'можно несколько',
      onFiles: fs => { files.push(...fs); draw(); }
    });
    z.inp.appendChild(listEl);
    z.opt.innerHTML = `<div class="tm-row"><div><label class="tm-f">Размер страниц для фото</label><select data-mode>
      <option value="a4" ${imagesOnly ? 'selected' : ''}>A4 с полями (для печати)</option><option value="fit" ${imagesOnly ? '' : 'selected'}>По размеру фото</option></select></div></div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>${imagesOnly ? 'Собрать PDF' : 'Объединить'}</button></div>${privacy}`;
    const go = z.act.querySelector('[data-go]');
    const draw = fileList(listEl, files, () => { go.disabled = imagesOnly ? !files.length : files.length < 1; });
    go.onclick = async () => {
      try {
        const L = await T.pdflib();
        const doc = await L.PDFDocument.create();
        const mode = z.opt.querySelector('[data-mode]').value;
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          T.progress(z.out, `Обрабатываю ${i + 1} из ${files.length}: ${f.name}`, (i / files.length) * 100);
          if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
            const src = await loadDoc(f);
            (await doc.copyPages(src, src.getPageIndices())).forEach(p => doc.addPage(p));
          } else await addImagePage(doc, f, mode);
        }
        T.progress(z.out, 'Сохраняю…');
        const blob = pdfBlob(await doc.save({ useObjectStreams: true }));
        doneMsg(z.out, `Готово: ${doc.getPageCount()} стр., ${T.bytes(blob.size)}.`, blob, imagesOnly ? 'toolo-foto.pdf' : 'toolo-obedinennyy.pdf');
      } catch (e) { T.fail(z.out, e); }
    };
  };
  TOOL.merge = pane => mergeTool(pane, false);
  TOOL.img2pdf = pane => mergeTool(pane, true);

  TOOL.split = pane => {
    const z = box(pane, 'Разделить PDF и извлечь страницы', 'Сохраните нужные страницы отдельным файлом или разбейте документ на части.');
    let file = null, doc = null;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', async f => {
      try {
        clearBadge(z); T.progress(z.out, 'Открываю…');
        doc = await loadDoc(f); file = f; z.out.innerHTML = '';
        fileBadge(z, f, ` · <b>${doc.getPageCount()}</b> стр.`); z.act.querySelector('[data-go]').disabled = false;
      } catch (e) { T.fail(z.out, e); }
    });
    z.opt.innerHTML = `<div class="tm-row">
      <div><label class="tm-f">Что сделать</label><select data-mode>
        <option value="range">Извлечь страницы в один PDF</option>
        <option value="each">Каждую страницу — отдельным PDF</option>
        <option value="chunk">Разбить на части по N страниц</option>
        <option value="remove">Удалить страницы</option></select></div>
      <div data-r><label class="tm-f">Страницы</label><input data-range placeholder="например: 1-3, 5, 8-"></div>
      <div data-c style="display:none"><label class="tm-f">Страниц в части</label><input data-n type="number" min="1" value="5"></div></div>`;
    const mode = z.opt.querySelector('[data-mode]');
    mode.onchange = () => {
      z.opt.querySelector('[data-r]').style.display = ['range', 'remove'].includes(mode.value) ? '' : 'none';
      z.opt.querySelector('[data-c]').style.display = mode.value === 'chunk' ? '' : 'none';
    };
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Выполнить</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const L = await T.pdflib(), N = doc.getPageCount(), base = T.baseName(file.name);
        const make = async idx => { const d = await L.PDFDocument.create(); (await d.copyPages(doc, idx)).forEach(p => d.addPage(p)); return d.save({ useObjectStreams: true }); };
        const m = mode.value;
        if (m === 'range' || m === 'remove') {
          let idx = parseRanges(z.opt.querySelector('[data-range]').value, N);
          if (!idx.length) throw new Error('Укажите страницы, например: 1-3, 5');
          if (m === 'remove') { const del = new Set(idx); idx = [...Array(N).keys()].filter(i => !del.has(i)); if (!idx.length) throw new Error('Нельзя удалить все страницы.'); }
          const blob = pdfBlob(await make(idx));
          doneMsg(z.out, `Готово: ${idx.length} стр.`, blob, `${base}-${m === 'remove' ? 'bez-stranic' : 'stranicy'}.pdf`);
        } else {
          const n = m === 'each' ? 1 : Math.max(1, +z.opt.querySelector('[data-n]').value || 1);
          const JSZip = await T.zip(); const zip = new JSZip(); let k = 0;
          for (let s = 0; s < N; s += n) {
            const idx = [...Array(Math.min(n, N - s)).keys()].map(i => i + s);
            T.progress(z.out, `Часть ${++k}…`, (s / N) * 100);
            zip.file(`${base}-${n === 1 ? 'str-' + (s + 1) : 'chast-' + k + '_str-' + (s + 1) + '-' + (s + idx.length)}.pdf`, await make(idx));
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          doneMsg(z.out, `Готово: ${k} файл(ов) в архиве.`, blob, `${base}-razdeleno.zip`);
        }
      } catch (e) { T.fail(z.out, e); }
    };
  };

  TOOL.order = pane => {
    const z = box(pane, 'Порядок, поворот и удаление страниц', 'Перетаскивайте страницы мышкой, поворачивайте и удаляйте, затем сохраните.');
    let file, pdf, doc, arr = [];
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', async f => {
      try {
        clearBadge(z); T.progress(z.out, 'Строю миниатюры…');
        [pdf, doc] = await Promise.all([openPdf(f), loadDoc(f)]); file = f;
        if (pdf.numPages > 300) throw new Error('Слишком много страниц для редактора (больше 300). Разделите документ на части.');
        arr = [...Array(pdf.numPages).keys()].map(i => ({ i, rot: 0, cv: null }));
        for (const o of arr) {
          const pg = await pdf.getPage(o.i + 1); const vp1 = pg.getViewport({ scale: 1 });
          const r = await renderPage(pdf, o.i + 1, 110 / vp1.width); o.cv = r.canvas;
          if (o.i % 10 === 0) T.progress(z.out, `Строю миниатюры… ${o.i + 1}/${pdf.numPages}`, (o.i / pdf.numPages) * 100);
        }
        z.out.innerHTML = ''; fileBadge(z, f, ` · ${pdf.numPages} стр.`);
        z.act.querySelector('[data-go]').disabled = false; draw();
      } catch (e) { T.fail(z.out, e); }
    });
    z.opt.innerHTML = '<div class="tm-thumbs" data-th></div>';
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Сохранить PDF</button><button type="button" class="tm-btn alt" data-rev>Обратный порядок</button><button type="button" class="tm-btn alt" data-rotall>Повернуть все ⟳</button></div>${privacy}`;
    const th = z.opt.querySelector('[data-th]');
    let dragI = null;
    function draw() {
      th.innerHTML = '';
      arr.forEach((o, k) => {
        const d = document.createElement('div'); d.className = 'tm-th'; d.draggable = true; d.dataset.k = k;
        const cv = o.cv; cv.style.transform = `rotate(${o.rot}deg)`;
        d.appendChild(cv);
        d.insertAdjacentHTML('beforeend', `<div class="pn">стр. ${o.i + 1}</div><div class="ops"><button type="button" data-a="l" title="Влево">◀</button><button type="button" data-a="r" title="Повернуть">⟳</button><button type="button" data-a="x" title="Удалить">✕</button><button type="button" data-a="n" title="Вправо">▶</button></div>`);
        th.appendChild(d);
      });
    }
    th.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const k = +b.closest('.tm-th').dataset.k, a = b.dataset.a;
      if (a === 'r') arr[k].rot = (arr[k].rot + 90) % 360;
      if (a === 'x') { if (arr.length === 1) return; arr.splice(k, 1); }
      if (a === 'l' && k) [arr[k - 1], arr[k]] = [arr[k], arr[k - 1]];
      if (a === 'n' && k < arr.length - 1) [arr[k + 1], arr[k]] = [arr[k], arr[k + 1]];
      draw();
    });
    th.addEventListener('dragstart', e => { const t = e.target.closest('.tm-th'); if (!t) return; dragI = +t.dataset.k; t.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
    th.addEventListener('dragover', e => { e.preventDefault(); const t = e.target.closest('.tm-th'); th.querySelectorAll('.over').forEach(x => x.classList.remove('over')); t && t.classList.add('over'); });
    th.addEventListener('drop', e => {
      e.preventDefault(); const t = e.target.closest('.tm-th'); if (!t || dragI === null) return;
      const to = +t.dataset.k; const [o] = arr.splice(dragI, 1); arr.splice(to, 0, o); dragI = null; draw();
    });
    th.addEventListener('dragend', () => { dragI = null; th.querySelectorAll('.drag,.over').forEach(x => x.classList.remove('drag', 'over')); });
    z.act.querySelector('[data-rev]').onclick = () => { arr.reverse(); draw(); };
    z.act.querySelector('[data-rotall]').onclick = () => { arr.forEach(o => (o.rot = (o.rot + 90) % 360)); draw(); };
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const L = await T.pdflib();
        const d = await L.PDFDocument.create();
        const pages = await d.copyPages(doc, arr.map(o => o.i));
        pages.forEach((p, k) => { if (arr[k].rot) p.setRotation(L.degrees((p.getRotation().angle + arr[k].rot) % 360)); d.addPage(p); });
        const blob = pdfBlob(await d.save({ useObjectStreams: true }));
        doneMsg(z.out, `Готово: ${arr.length} стр.`, blob, T.baseName(file.name) + '-izmenen.pdf');
      } catch (e) { T.fail(z.out, e); }
    };
  };

  TOOL.compress = pane => {
    const z = box(pane, 'Сжать PDF', 'Уменьшите размер файла для отправки по почте, в WhatsApp или на портал госуслуг.');
    let file;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', f => { clearBadge(z); file = f; fileBadge(z, f); z.act.querySelector('[data-go]').disabled = false; z.out.innerHTML = ''; });
    z.opt.innerHTML = `<div class="tm-row"><div><label class="tm-f">Степень сжатия</label><select data-q>
      <option value="lossless">Без потерь — текст остаётся текстом</option>
      <option value="150|0.72" selected>Рекомендуемое — 150 dpi, хорошее качество</option>
      <option value="110|0.6">Сильное — 110 dpi, для почты и мессенджеров</option>
      <option value="80|0.5">Максимальное — 80 dpi, самый маленький файл</option></select></div></div>
      <div class="tm-note">При «рекомендуемом» и сильнее страницы сохраняются как изображения: файл сильно уменьшается, но текст нельзя будет выделить. Для сканов это лучший вариант.</div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Сжать</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const q = z.opt.querySelector('[data-q]').value, L = await T.pdflib();
        let bytes;
        if (q === 'lossless') {
          T.progress(z.out, 'Оптимизирую структуру…');
          const d = await loadDoc(file);
          d.setProducer('toolo'); d.setCreator('toolo');
          bytes = await d.save({ useObjectStreams: true });
        } else {
          const [dpi, qual] = q.split('|').map(Number);
          const pdf = await openPdf(file), d = await L.PDFDocument.create();
          for (let n = 1; n <= pdf.numPages; n++) {
            T.progress(z.out, `Страница ${n} из ${pdf.numPages}`, ((n - 1) / pdf.numPages) * 100);
            const r = await renderPage(pdf, n, dpi / 72);
            const img = await d.embedJpg(new Uint8Array(await (await toBlob(r.canvas, 'image/jpeg', qual)).arrayBuffer()));
            d.addPage([r.wPt, r.hPt]).drawImage(img, { x: 0, y: 0, width: r.wPt, height: r.hPt });
            r.canvas.width = r.canvas.height = 1;
          }
          bytes = await d.save({ useObjectStreams: true });
        }
        const before = file.size, after = bytes.length;
        if (after >= before) {
          T.msg(z.out, `ℹ️ Файл уже хорошо сжат: после обработки получилось ${T.bytes(after)} — не меньше исходных ${T.bytes(before)}. Попробуйте более сильную степень сжатия.`, 'warn');
          return;
        }
        const pct = Math.round((1 - after / before) * 100);
        doneMsg(z.out, `Было ${T.bytes(before)} → стало <b>${T.bytes(after)}</b> (−${pct}%).`, pdfBlob(bytes), T.baseName(file.name) + '-szhatyy.pdf');
      } catch (e) { T.fail(z.out, e); }
    };
  };

  // Текст → прозрачная PNG-картинка (поддерживает казахские буквы и любые шрифты).
  function textImage(text, px, color, bold = true) {
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const font = `${bold ? '700 ' : ''}${px}px Manrope, Arial, sans-serif`;
    ctx.font = font;
    const lines = String(text).split('\n');
    const w = Math.ceil(Math.max(...lines.map(l => ctx.measureText(l).width))) + px, lh = Math.ceil(px * 1.25);
    cv.width = Math.max(1, w); cv.height = lh * lines.length + Math.ceil(px * 0.3);
    ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    lines.forEach((l, i) => ctx.fillText(l, cv.width / 2, i * lh + px * 0.1));
    return cv;
  }
  function trimCanvas(cv) {
    const ctx = cv.getContext('2d'), { width: w, height: h } = cv, d = ctx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  function removeWhite(cv) {
    const ctx = cv.getContext('2d'), im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const m = Math.min(d[i], d[i + 1], d[i + 2]);
      if (m > 235) d[i + 3] = 0; else if (m > 190) d[i + 3] = Math.round(d[i + 3] * (235 - m) / 45);
    }
    ctx.putImageData(im, 0, 0); return cv;
  }
  async function pngBytes(cv) { return new Uint8Array(await (await toBlob(cv, 'image/png')).arrayBuffer()); }
  // Нарисовать картинку с центром в (cx, cy) и поворотом deg (pdf-lib вращает вокруг левого нижнего угла).
  function drawCentered(page, img, cx, cy, w, h, deg, L, opacity = 1) {
    const t = deg * Math.PI / 180;
    const x = cx - (w / 2 * Math.cos(t) - h / 2 * Math.sin(t)), y = cy - (w / 2 * Math.sin(t) + h / 2 * Math.cos(t));
    page.drawImage(img, { x, y, width: w, height: h, rotate: L.degrees(deg), opacity });
  }

  TOOL.sign = (pane, _p, m0) => {
    const z = box(pane, 'Подпись, печать, водяной знак, нумерация', 'Поставьте подпись или печать в нужное место, добавьте водяной знак или пронумеруйте страницы.');
    let file, pdf;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', async f => {
      try { clearBadge(z); pdf = await openPdf(f); file = f; fileBadge(z, f, ` · ${pdf.numPages} стр.`); z.out.innerHTML = ''; showMode(); }
      catch (e) { T.fail(z.out, e); }
    });
    z.opt.innerHTML = `<div class="tm-chips" data-modes><button type="button" data-m="sig" class="on">✍️ Подпись или печать</button><button type="button" data-m="wm">💧 Водяной знак</button><button type="button" data-m="num">#️⃣ Нумерация страниц</button></div><div data-body></div>`;
    let mode = m0 || 'sig';
    if (m0) z.opt.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x.dataset.m === m0));
    z.opt.querySelector('[data-modes]').onclick = e => {
      const b = e.target.closest('button[data-m]'); if (!b) return;
      mode = b.dataset.m; z.opt.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); showMode();
    };
    z.act.innerHTML = `${privacy}`;
    const body = () => z.opt.querySelector('[data-body]');

    let sigCv = null, place = { rx: 0.75, ry: 0.85 }, prevPage = 1;
    function showMode() {
      const B = body(); z.out.innerHTML = '';
      if (mode === 'sig') {
        B.innerHTML = `<div class="tm-chips" data-src><button type="button" data-s="draw" class="on">Нарисовать</button><button type="button" data-s="file">Загрузить картинку (PNG/JPG)</button></div>
          <div data-draw><canvas class="tm-pad" data-pad></canvas><div class="tm-btns"><button type="button" class="tm-btn alt sm" data-clear>Очистить</button><label class="tm-chk">Цвет <input type="color" data-col value="#1a3a8f"></label></div></div>
          <div data-file style="display:none"><div data-fz></div><label class="tm-chk"><input type="checkbox" data-white checked> Убрать белый фон</label></div>
          <div class="tm-row"><div><label class="tm-f">На какие страницы</label><select data-pages><option value="last">Последняя</option><option value="first">Первая</option><option value="all">Все страницы</option><option value="custom">Указать…</option></select></div>
          <div data-cust style="display:none"><label class="tm-f">Страницы</label><input data-crange placeholder="1, 3-4"></div>
          <div><label class="tm-f">Размер: <b data-szv>22</b>% ширины страницы</label><input type="range" min="6" max="60" value="22" data-sz></div></div>
          <div class="tm-note">Нажмите на странице ниже — туда встанет подпись.</div><div data-stage></div>
          <div class="tm-btns"><button type="button" class="tm-btn" data-apply>Поставить и скачать</button></div>`;
        setupSig(B);
      } else if (mode === 'wm') {
        B.innerHTML = `<div class="tm-row"><div><label class="tm-f">Текст знака</label><input data-t value="КОПИЯ"></div>
          <div><label class="tm-f">Расположение</label><select data-pos><option value="diag">По диагонали в центре</option><option value="center">По центру горизонтально</option><option value="tile">Сеткой по всей странице</option><option value="bottom">Внизу страницы</option></select></div></div>
          <div class="tm-row"><div><label class="tm-f">Размер шрифта</label><input type="range" min="12" max="140" value="72" data-fs></div>
          <div><label class="tm-f">Прозрачность</label><input type="range" min="5" max="90" value="22" data-op></div>
          <div><label class="tm-f">Цвет</label><input type="color" data-c value="#c81e1e" style="height:42px;padding:4px"></div></div>
          <div class="tm-btns"><button type="button" class="tm-btn" data-apply>Добавить знак и скачать</button></div>`;
        B.querySelector('[data-apply]').onclick = () => applyWM(B);
      } else {
        B.innerHTML = `<div class="tm-row"><div><label class="tm-f">Формат</label><select data-f><option value="{n}">1</option><option value="{n} / {N}">1 / 12</option><option value="Страница {n} из {N}">Страница 1 из 12</option><option value="{n}-бет">1-бет</option><option value="- {n} -">- 1 -</option></select></div>
          <div><label class="tm-f">Где</label><select data-p><option value="bc">Внизу по центру</option><option value="br">Внизу справа</option><option value="bl">Внизу слева</option><option value="tc">Вверху по центру</option><option value="tr">Вверху справа</option></select></div>
          <div><label class="tm-f">Начать с номера</label><input type="number" data-s value="1"></div>
          <div><label class="tm-f">Пропустить первые страниц</label><input type="number" data-k value="0" min="0"></div></div>
          <div class="tm-btns"><button type="button" class="tm-btn" data-apply>Пронумеровать и скачать</button></div>`;
        B.querySelector('[data-apply]').onclick = () => applyNum(B);
      }
    }
    function setupSig(B) {
      const pad = B.querySelector('[data-pad]'), dpr = Math.max(1, window.devicePixelRatio || 1);
      const fit = () => { const r = pad.getBoundingClientRect(); pad.width = Math.round(r.width * dpr); pad.height = Math.round(r.height * dpr); };
      requestAnimationFrame(fit);
      const ctx = () => pad.getContext('2d'); let drawing = false, last = null;
      const pt = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
      pad.onpointerdown = e => { drawing = true; last = pt(e); pad.setPointerCapture(e.pointerId); };
      pad.onpointermove = e => {
        if (!drawing) return; const p = pt(e), c = ctx();
        c.strokeStyle = B.querySelector('[data-col]').value; c.lineWidth = 2.6 * dpr; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(last[0], last[1]); c.lineTo(p[0], p[1]); c.stroke(); last = p;
      };
      pad.onpointerup = pad.onpointercancel = () => { if (drawing) { drawing = false; sigCv = trimCanvas(pad); markPreview(); } };
      B.querySelector('[data-clear]').onclick = () => { ctx().clearRect(0, 0, pad.width, pad.height); sigCv = null; markPreview(); };
      B.querySelector('[data-src]').onclick = e => {
        const b = e.target.closest('button[data-s]'); if (!b) return;
        B.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b));
        B.querySelector('[data-draw]').style.display = b.dataset.s === 'draw' ? '' : 'none';
        B.querySelector('[data-file]').style.display = b.dataset.s === 'file' ? '' : 'none';
      };
      let rawImg = null;
      const fromFile = async () => { if (!rawImg) return; let cv = await imageCanvas(rawImg, 1400); if (B.querySelector('[data-white]').checked) cv = removeWhite(cv); sigCv = trimCanvas(cv) || cv; markPreview(); };
      T.drop(B.querySelector('[data-fz]'), { accept: 'image/*', label: 'Картинка подписи или печати', hint: 'лучше PNG без фона', onFiles: fs => { rawImg = fs[0]; fromFile(); } });
      B.querySelector('[data-white]').onchange = fromFile;
      const pages = B.querySelector('[data-pages]');
      pages.onchange = () => { B.querySelector('[data-cust]').style.display = pages.value === 'custom' ? '' : 'none'; prevPage = pages.value === 'first' ? 1 : pdf ? pdf.numPages : 1; renderStage(); };
      const sz = B.querySelector('[data-sz]'); sz.oninput = () => { B.querySelector('[data-szv]').textContent = sz.value; markPreview(); };
      B.querySelector('[data-apply]').onclick = () => applySig(B);
      prevPage = pdf ? pdf.numPages : 1; renderStage();
    }
    async function renderStage() {
      const st = body().querySelector('[data-stage]'); if (!st) return;
      if (!pdf) { st.innerHTML = '<div class="tm-note">Сначала добавьте PDF.</div>'; return; }
      const pg = await pdf.getPage(prevPage), w1 = pg.getViewport({ scale: 1 }).width;
      const r = await renderPage(pdf, prevPage, Math.min(2, 680 / w1));
      st.innerHTML = '<div class="tm-stage"></div>';
      const s = st.firstElementChild; s.appendChild(r.canvas);
      s.onclick = e => { const rc = r.canvas.getBoundingClientRect(); place = { rx: (e.clientX - rc.left) / rc.width, ry: (e.clientY - rc.top) / rc.height }; markPreview(); };
      markPreview();
    }
    function markPreview() {
      const s = body().querySelector('.tm-stage'); if (!s) return;
      s.querySelectorAll('img.mark').forEach(x => x.remove());
      if (!sigCv) return;
      const cv = s.querySelector('canvas'), w = cv.getBoundingClientRect().width * (+body().querySelector('[data-sz]').value / 100);
      const im = document.createElement('img'); im.className = 'mark'; im.src = sigCv.toDataURL('image/png');
      im.style.width = w + 'px'; im.style.left = place.rx * 100 + '%'; im.style.top = place.ry * 100 + '%';
      s.appendChild(im);
    }
    function targetPages(B, N) {
      const v = B.querySelector('[data-pages]').value;
      if (v === 'all') return [...Array(N).keys()];
      if (v === 'first') return [0];
      if (v === 'last') return [N - 1];
      return parseRanges(B.querySelector('[data-crange]').value, N);
    }
    async function applySig(B) {
      try {
        if (!pdf) throw new Error('Сначала добавьте PDF.');
        if (!sigCv) throw new Error('Нарисуйте подпись или загрузите картинку подписи/печати.');
        const L = await T.pdflib(), d = await loadDoc(file), img = await d.embedPng(await pngBytes(sigCv));
        const pagesL = d.getPages(), idx = targetPages(B, pagesL.length), pct = +B.querySelector('[data-sz]').value / 100;
        for (const i of idx) {
          const p = await pdf.getPage(i + 1), vp = p.getViewport({ scale: 1 });
          const [cx, cy] = vp.convertToPdfPoint(place.rx * vp.width, place.ry * vp.height);
          const w = vp.width * pct, h = w * sigCv.height / sigCv.width;
          const rot = pagesL[i].getRotation().angle % 360;
          drawCentered(pagesL[i], img, cx, cy, w, h, -rot, L);
        }
        doneMsg(z.out, `Готово: подпись на ${idx.length} стр.`, pdfBlob(await d.save({ useObjectStreams: true })), T.baseName(file.name) + '-podpisan.pdf');
      } catch (e) { T.fail(z.out, e); }
    }
    async function applyWM(B) {
      try {
        if (!file) throw new Error('Сначала добавьте PDF.');
        const L = await T.pdflib(), d = await loadDoc(file);
        const txt = B.querySelector('[data-t]').value.trim(); if (!txt) throw new Error('Введите текст водяного знака.');
        const fs = +B.querySelector('[data-fs]').value, op = +B.querySelector('[data-op]').value / 100, pos = B.querySelector('[data-pos]').value;
        const cv = textImage(txt, fs * 3, B.querySelector('[data-c]').value), img = await d.embedPng(await pngBytes(cv));
        const w = cv.width / 3, h = cv.height / 3;
        for (const p of d.getPages()) {
          const { width: W, height: H } = p.getSize(), r = p.getRotation().angle % 360;
          if (pos === 'tile') {
            for (let y = h; y < H + h; y += h * 3) for (let x = w / 2; x < W + w; x += w * 1.5) drawCentered(p, img, x, y, w, h, 30 - r, L, op);
          } else if (pos === 'bottom') drawCentered(p, img, W / 2, h, w, h, -r, L, op);
          else drawCentered(p, img, W / 2, H / 2, w, h, (pos === 'diag' ? Math.atan2(H, W) * 180 / Math.PI : 0) - r, L, op);
        }
        doneMsg(z.out, 'Водяной знак добавлен.', pdfBlob(await d.save({ useObjectStreams: true })), T.baseName(file.name) + '-znak.pdf');
      } catch (e) { T.fail(z.out, e); }
    }
    async function applyNum(B) {
      try {
        if (!file) throw new Error('Сначала добавьте PDF.');
        const L = await T.pdflib(), d = await loadDoc(file), pages = d.getPages();
        const f = B.querySelector('[data-f]').value, pos = B.querySelector('[data-p]').value, start = +B.querySelector('[data-s]').value || 1, skip = Math.max(0, +B.querySelector('[data-k]').value || 0);
        const total = pages.length - skip + start - 1;
        for (let i = skip; i < pages.length; i++) {
          const n = i - skip + start, cv = textImage(f.replace('{n}', n).replace('{N}', total), 33, '#222', false);
          const img = await d.embedPng(await pngBytes(cv)), w = cv.width / 3, h = cv.height / 3;
          const p = pages[i], { width: W, height: H } = p.getSize(), m = 26;
          const x = pos.endsWith('c') ? W / 2 : pos.endsWith('r') ? W - m - w / 2 : m + w / 2, y = pos[0] === 'b' ? m : H - m;
          drawCentered(p, img, x, y, w, h, -(p.getRotation().angle % 360), L);
        }
        doneMsg(z.out, 'Страницы пронумерованы.', pdfBlob(await d.save({ useObjectStreams: true })), T.baseName(file.name) + '-nomera.pdf');
      } catch (e) { T.fail(z.out, e); }
    }
    showMode();
  };

  TOOL.tojpg = pane => {
    const z = box(pane, 'PDF → JPG / PNG', 'Каждая страница станет картинкой. Несколько страниц — архивом ZIP.');
    let file, pdf;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', async f => {
      try { clearBadge(z); pdf = await openPdf(f); file = f; fileBadge(z, f, ` · ${pdf.numPages} стр.`); z.act.querySelector('[data-go]').disabled = false; z.out.innerHTML = ''; } catch (e) { T.fail(z.out, e); }
    });
    z.opt.innerHTML = `<div class="tm-row"><div><label class="tm-f">Качество</label><select data-dpi><option value="100">Экран — 100 dpi</option><option value="150" selected>Стандарт — 150 dpi</option><option value="220">Высокое — 220 dpi</option><option value="300">Печать — 300 dpi</option></select></div>
      <div><label class="tm-f">Формат</label><select data-fmt><option value="jpg">JPG</option><option value="png">PNG</option></select></div>
      <div><label class="tm-f">Страницы (пусто — все)</label><input data-r placeholder="1-3, 5"></div></div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Конвертировать</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const dpi = +z.opt.querySelector('[data-dpi]').value, png = z.opt.querySelector('[data-fmt]').value === 'png';
        const rv = z.opt.querySelector('[data-r]').value.trim();
        const idx = rv ? parseRanges(rv, pdf.numPages) : [...Array(pdf.numPages).keys()];
        const base = T.baseName(file.name), ext = png ? 'png' : 'jpg', blobs = [];
        for (let k = 0; k < idx.length; k++) {
          T.progress(z.out, `Страница ${idx[k] + 1}`, (k / idx.length) * 100);
          const r = await renderPage(pdf, idx[k] + 1, dpi / 72);
          blobs.push([`${base}-${idx[k] + 1}.${ext}`, await toBlob(r.canvas, png ? 'image/png' : 'image/jpeg', 0.9)]);
          r.canvas.width = r.canvas.height = 1;
        }
        if (blobs.length === 1) return doneMsg(z.out, 'Готово.', blobs[0][1], blobs[0][0]);
        const JSZip = await T.zip(), zip = new JSZip(); blobs.forEach(([n, b]) => zip.file(n, b));
        doneMsg(z.out, `Готово: ${blobs.length} картинок.`, await zip.generateAsync({ type: 'blob' }), base + '-' + ext + '.zip');
      } catch (e) { T.fail(z.out, e); }
    };
  };

  function textTool(pane, kind, pick) {
    const cfg = {
      word: ['PDF → Word (.docx)', 'Текст, заголовки, абзацы и списки переносятся в редактируемый документ Word.'],
      md: ['PDF → текст / Markdown', 'Извлеките текст: обычным текстом или в Markdown с заголовками и списками.'],
      excel: ['PDF → Excel (.xlsx)', 'Таблицы и выписки из PDF раскладываются по строкам и столбцам. Числа сохраняются числами.']
    }[kind];
    const z = box(pane, cfg[0], cfg[1]);
    let file;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', f => { clearBadge(z); file = f; fileBadge(z, f); z.act.querySelector('[data-go]').disabled = false; z.out.innerHTML = ''; });
    if (kind === 'excel') z.opt.innerHTML = `<label class="tm-chk"><input type="checkbox" data-one> Всё на один лист (иначе — лист на каждую страницу)</label>`;
    if (kind === 'md') z.opt.innerHTML = `<div class="tm-row"><div><label class="tm-f">Формат</label><select data-f><option value="md">Markdown (.md)</option><option value="txt">Обычный текст (.txt)</option></select></div></div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Конвертировать</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const pdf = await openPdf(file), base = T.baseName(file.name);
        const st = await pdfStructure(pdf, (n, N) => T.progress(z.out, `Читаю страницу ${n} из ${N}`, (n / N) * 100));
        if (st.empty) return scanHint(z.out, pick);
        if (kind === 'word') {
          const blob = await T.docx(st.blocks.map(b => (b.type === 'li' && b.num ? { type: 'p', text: b.text } : b)));
          doneMsg(z.out, `Готово: ${pdf.numPages} стр. перенесено в Word.`, blob, base + '.docx', '<div class="tm-note">Сложная вёрстка (колонки, таблицы, рисунки) переносится как текст. Для таблиц лучше подойдёт «PDF → Excel».</div>');
        } else if (kind === 'md') {
          const md = z.opt.querySelector('[data-f]').value === 'md', text = md ? toMarkdown(st.blocks) : toPlain(st.blocks);
          const blob = new Blob([text], { type: md ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8' });
          T.msg(z.out, `✅ Готово: ${text.length.toLocaleString('ru-RU')} символов.<div class="tm-btns"><button type="button" class="tm-btn" data-dl>⬇ Скачать .${md ? 'md' : 'txt'}</button><button type="button" class="tm-btn alt" data-cp>Копировать</button></div><div class="tm-out"></div>`, 'ok');
          z.out.querySelector('.tm-out').textContent = text.slice(0, 20000) + (text.length > 20000 ? '\n…' : '');
          z.out.querySelector('[data-dl]').onclick = () => T.download(blob, base + (md ? '.md' : '.txt'));
          z.out.querySelector('[data-cp]').onclick = e => T.copy(text, e.target);
        } else {
          await T.load(T.LIB.xlsx);
          const wb = XLSX.utils.book_new(), one = z.opt.querySelector('[data-one]').checked, all = [];
          st.pages.forEach((lines, i) => {
            const rows = pageTable(lines);
            if (one) { if (all.length) all.push([]); all.push(...rows); }
            else if (rows.length) XLSX.utils.book_append_sheet(wb, sheet(rows), 'Стр ' + (i + 1));
          });
          if (one) XLSX.utils.book_append_sheet(wb, sheet(all), 'Данные');
          const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
          doneMsg(z.out, 'Готово: таблица собрана.', new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), base + '.xlsx');
        }
      } catch (e) { T.fail(z.out, e); }
    };
  }
  function sheet(rows) {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const widths = []; rows.forEach(r => r.forEach((v, i) => { widths[i] = Math.min(60, Math.max(widths[i] || 6, String(v).length + 2)); }));
    ws['!cols'] = widths.map(w => ({ wch: w }));
    return ws;
  }
  function cellValue(s) {
    s = s.trim();
    const t = s.replace(/[\s  ]/g, '');
    if (/^-?\d{1,15}([.,]\d+)?$/.test(t) && !(/^0\d/.test(t) && !/[.,]/.test(t)) && t.replace(/\D/g, '').length <= 15) {
      const n = parseFloat(t.replace(',', '.'));
      if (isFinite(n)) return n;
    }
    return s;
  }
  function pageTable(lines) {
    const xs = [];
    lines.forEach(L => {
      L.cells = []; let cell = null;
      L.items.forEach(it => {
        if (!it.s.trim()) return;
        if (cell && it.x - cell.end < L.h * 0.5) { cell.t += (it.x - cell.end > L.h * 0.15 ? ' ' : '') + it.s; cell.end = it.x + it.w; }
        else { cell = { x: it.x, end: it.x + it.w, t: it.s }; L.cells.push(cell); }
      });
      L.cells.forEach(c => xs.push(c.x));
    });
    xs.sort((a, b) => a - b);
    const cols = [];
    xs.forEach(x => { const c = cols[cols.length - 1]; if (c && x - c.max <= 10) c.max = x; else cols.push({ min: x, max: x }); });
    const rows = lines.map(L => {
      const row = new Array(cols.length).fill('');
      L.cells.forEach(c => {
        let k = cols.findIndex(col => c.x >= col.min - 1 && c.x <= col.max + 1); if (k < 0) k = 0;
        row[k] = row[k] ? row[k] + ' ' + c.t.trim() : c.t.trim();
      });
      return row;
    });
    const used = cols.map((_, i) => rows.some(r => r[i] !== ''));
    return rows.map(r => r.filter((_, i) => used[i]).map(cellValue));
  }

  TOOL.ppt = pane => {
    const z = box(pane, 'PDF → PowerPoint (.pptx)', 'Каждая страница станет слайдом — удобно показать PDF на проекторе или добавить в презентацию.');
    let file;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', f => { clearBadge(z); file = f; fileBadge(z, f); z.act.querySelector('[data-go]').disabled = false; z.out.innerHTML = ''; });
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Конвертировать</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const pdf = await openPdf(file); T.progress(z.out, 'Загружаю модуль презентаций…'); await T.load(T.LIB.pptx);
        const p = new PptxGenJS(), first = (await pdf.getPage(1)).getViewport({ scale: 1 });
        p.defineLayout({ name: 'PDF', width: first.width / 72, height: first.height / 72 }); p.layout = 'PDF';
        for (let n = 1; n <= pdf.numPages; n++) {
          T.progress(z.out, `Слайд ${n} из ${pdf.numPages}`, (n / pdf.numPages) * 100);
          const r = await renderPage(pdf, n, 150 / 72);
          const W = first.width / 72, H = first.height / 72, k = Math.min(W / (r.wPt / 72), H / (r.hPt / 72));
          const w = r.wPt / 72 * k, h = r.hPt / 72 * k;
          p.addSlide().addImage({ data: r.canvas.toDataURL('image/jpeg', 0.88), x: (W - w) / 2, y: (H - h) / 2, w, h });
          r.canvas.width = r.canvas.height = 1;
        }
        const blob = await p.write({ outputType: 'blob' });
        doneMsg(z.out, `Готово: ${pdf.numPages} слайдов.`, blob, T.baseName(file.name) + '.pptx');
      } catch (e) { T.fail(z.out, e); }
    };
  };

  TOOL.ocr = pane => {
    const z = box(pane, 'Распознать текст со скана или фото (OCR)', 'Достаньте текст из сканов, фото документов и PDF без текстового слоя. Русский, казахский и английский.');
    let files = [];
    T.drop(z.inp, { accept: '.pdf,application/pdf,image/*', multiple: true, label: 'Перетащите скан, фото или PDF', hint: 'JPG, PNG, PDF', onFiles: fs => { files = fs; z.inp.querySelectorAll('[data-badge]').forEach(x => x.remove()); fs.forEach(f => fileBadge(z, f)); z.act.querySelector('[data-go]').disabled = false; z.out.innerHTML = ''; } });
    z.opt.innerHTML = `<div class="tm-row"><div><label class="tm-f">Язык документа</label><select data-l><option value="rus+eng">Русский + английский</option><option value="kaz+rus">Казахский + русский</option><option value="eng">Английский</option></select></div>
      <div><label class="tm-f">Страницы PDF (пусто — все, макс. 30)</label><input data-r placeholder="1-5"></div></div>
      <div class="tm-note">При первом запуске загружаются словари распознавания (~10–20 МБ), дальше работает быстрее.</div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Распознать</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      let worker;
      try {
        T.progress(z.out, 'Загружаю модуль распознавания…');
        await T.load(T.LIB.tesseract);
        const langs = z.opt.querySelector('[data-l]').value.split('+');
        let stage = 'Подготовка';
        worker = await Tesseract.createWorker(langs, 1, { logger: m => { if (m.status === 'recognizing text') T.progress(z.out, stage, m.progress * 100); else if (/loading|initializ/.test(m.status)) T.progress(z.out, 'Загружаю словари: ' + (m.progress ? Math.round(m.progress * 100) + '%' : '…')); } });
        const imgs = [];
        for (const f of files) {
          if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
            const pdf = await openPdf(f), rv = z.opt.querySelector('[data-r]').value.trim();
            const idx = (rv ? parseRanges(rv, pdf.numPages) : [...Array(pdf.numPages).keys()]).slice(0, 30);
            for (const i of idx) imgs.push([`${f.name}, стр. ${i + 1}`, async () => (await renderPage(pdf, i + 1, 2.2)).canvas]);
          } else imgs.push([f.name, () => imageCanvas(f, 3500)]);
        }
        const parts = [];
        for (let k = 0; k < imgs.length; k++) {
          stage = `Распознаю ${k + 1} из ${imgs.length}: ${imgs[k][0]}`; T.progress(z.out, stage, 0);
          const cv = await imgs[k][1]();
          const { data } = await worker.recognize(cv);
          parts.push(data.text.trim()); cv.width = cv.height = 1;
        }
        const text = parts.join('\n\n— — —\n\n').replace(/\n{3,}/g, '\n\n');
        if (!text.trim()) throw new Error('Текст не найден. Проверьте, что фото чёткое и выбран правильный язык.');
        T.msg(z.out, `✅ Распознано ${text.length.toLocaleString('ru-RU')} символов. Проверьте текст — OCR может ошибаться в отдельных буквах.<div class="tm-btns"><button type="button" class="tm-btn" data-cp>Копировать</button><button type="button" class="tm-btn alt" data-w>⬇ Word</button><button type="button" class="tm-btn alt" data-t>⬇ .txt</button></div><textarea class="tm-out" style="width:100%;min-height:260px" data-txt></textarea>`, 'ok');
        const ta = z.out.querySelector('[data-txt]'); ta.value = text;
        z.out.querySelector('[data-cp]').onclick = e => T.copy(ta.value, e.target);
        z.out.querySelector('[data-t]').onclick = () => T.download(new Blob([ta.value], { type: 'text/plain;charset=utf-8' }), 'raspoznano.txt');
        z.out.querySelector('[data-w]').onclick = async () => T.download(await T.docx(ta.value.split(/\n{2,}/).map(t => ({ type: 'p', text: t.trim() })).filter(b => b.text)), 'raspoznano.docx');
      } catch (e) { T.fail(z.out, e); }
      finally { if (worker) worker.terminate(); }
    };
  };

  // ---------- сравнение ----------
  async function anyText(f) {
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
      const st = await pdfStructure(await openPdf(f));
      if (st.empty) throw new Error(`«${f.name}» — скан без текста. Сначала распознайте его (OCR).`);
      return st.pages.map(ls => ls.map(L => L.text).join('\n')).join('\n');
    }
    if (/\.docx$/i.test(f.name)) return T.docxText(f);
    return f.text();
  }
  function lcsOps(a, b, eq) {
    const n = a.length, m = b.length;
    if ((n + 1) * (m + 1) > 9e6) throw new Error('Документы слишком большие для сравнения в браузере. Сравните по частям.');
    const W = m + 1, dp = new Uint32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      dp[i * W + j] = eq(a[i], b[j]) ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    const ops = []; let i = 0, j = 0;
    while (i < n && j < m) {
      if (eq(a[i], b[j])) { ops.push(['=', a[i], b[j]]); i++; j++; }
      else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) ops.push(['-', a[i++]]);
      else ops.push(['+', b[j++]]);
    }
    while (i < n) ops.push(['-', a[i++]]);
    while (j < m) ops.push(['+', b[j++]]);
    return ops;
  }
  function wordDiff(x, y) {
    const a = x.split(/(\s+)/), b = y.split(/(\s+)/);
    if (a.length * b.length > 250000) return `<del>${esc(x)}</del> <ins>${esc(y)}</ins>`;
    return lcsOps(a, b, (p, q) => p === q).map(o => o[0] === '=' ? esc(o[1]) : o[0] === '-' ? `<del>${esc(o[1])}</del>` : `<ins>${esc(o[1])}</ins>`).join('');
  }
  TOOL.compare = pane => {
    const z = box(pane, 'Сравнить два документа', 'Найдите, что изменилось между версиями договора, приказа или отчёта. PDF, Word (.docx) или текст.');
    const F = {};
    z.inp.innerHTML = `<div class="tm-row" style="align-items:start"><div><label class="tm-f">Исходная версия (было)</label><div data-a></div></div><div><label class="tm-f">Новая версия (стало)</label><div data-b></div></div></div>`;
    ['a', 'b'].forEach(k => T.drop(z.inp.querySelector(`[data-${k}]`), { accept: '.pdf,.docx,.txt,.md,application/pdf,text/plain', label: k === 'a' ? 'Файл «было»' : 'Файл «стало»', onFiles: fs => {
      F[k] = fs[0]; const el = z.inp.querySelector(`[data-${k}]`); el.querySelector('.tm-drop b').textContent = '📎 ' + fs[0].name;
      z.act.querySelector('[data-go]').disabled = !(F.a && F.b);
    } }));
    z.opt.innerHTML = `<label class="tm-chk"><input type="checkbox" data-case> Не учитывать регистр букв</label><label class="tm-chk"><input type="checkbox" data-only checked> Показывать только изменения</label>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>Сравнить</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        T.progress(z.out, 'Читаю документы…');
        const norm = s => s.replace(/\r/g, '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
        const [ta, tb] = await Promise.all([anyText(F.a), anyText(F.b)]);
        const A = norm(ta), B = norm(tb), ci = z.opt.querySelector('[data-case]').checked;
        T.progress(z.out, 'Сравниваю…'); await T.sleep(30);
        const ops = lcsOps(A, B, ci ? (x, y) => x.toLowerCase() === y.toLowerCase() : (x, y) => x === y);
        let add = 0, del = 0, chg = 0; const rows = [];
        for (let k = 0; k < ops.length; k++) {
          const o = ops[k];
          if (o[0] === '=') { rows.push(['=', esc(o[1])]); continue; }
          const dels = [], adds = [];
          while (k < ops.length && ops[k][0] !== '=') { (ops[k][0] === '-' ? dels : adds).push(ops[k][1]); k++; }
          k--;
          // сопоставляем изменённые строки по похожести слов, а не по порядку
          const words = t => new Set(t.toLowerCase().split(/\s+/).filter(Boolean));
          const sim = (x, y) => { const A = words(x), B = words(y); let c = 0; A.forEach(w => B.has(w) && c++); return c / Math.max(1, Math.max(A.size, B.size)); };
          const pairs = []; let lastJ = -1;
          dels.forEach((d, di) => {
            let best = -1, bs = 0.34;
            for (let j = lastJ + 1; j < adds.length; j++) { const v = sim(d, adds[j]); if (v > bs) { bs = v; best = j; } }
            if (best >= 0) { pairs.push([di, best]); lastJ = best; }
          });
          let dI = 0, aI = 0;
          const flush = (dTo, aTo) => { while (dI < dTo) { rows.push(['d', esc(dels[dI++])]); del++; } while (aI < aTo) { rows.push(['a', esc(adds[aI++])]); add++; } };
          pairs.forEach(([di, aj]) => { flush(di, aj); rows.push(['m', wordDiff(dels[di], adds[aj])]); chg++; dI = di + 1; aI = aj + 1; });
          flush(dels.length, adds.length);
        }
        const only = z.opt.querySelector('[data-only]').checked;
        let html = '', skipped = 0;
        rows.forEach((r, i) => {
          const near = rows.slice(Math.max(0, i - 2), i + 3).some(x => x[0] !== '=');
          if (r[0] === '=' && only && !near) { skipped++; return; }
          if (skipped) { html += `<div class="g">… без изменений: ${skipped} стр. …</div>`; skipped = 0; }
          html += `<div class="${r[0] === 'a' ? 'a' : r[0] === 'd' ? 'd' : r[0] === 'm' ? 'm' : ''}">${r[0] === 'a' ? '+ ' : r[0] === 'd' ? '− ' : r[0] === 'm' ? '~ ' : '  '}${r[1]}</div>`;
        });
        if (skipped) html += `<div class="g">… без изменений: ${skipped} стр. …</div>`;
        const same = !add && !del && !chg;
        z.out.innerHTML = `<div class="tm-kv"><div><div class="k">Изменено строк</div><div class="v">${chg}</div></div><div><div class="k">Добавлено</div><div class="v tm-up">+${add}</div></div><div><div class="k">Удалено</div><div class="v tm-down">−${del}</div></div><div><div class="k">Строк было / стало</div><div class="v">${A.length} / ${B.length}</div></div></div>
          ${same ? '<div class="tm-msg ok">✅ Текст документов совпадает.</div>' : `<div class="tm-diff">${html}</div><div class="tm-note">Зелёным — добавлено, красным зачёркнуто — удалено. В изменённых строках отмечены отдельные слова.</div>`}`;
      } catch (e) { T.fail(z.out, e); }
    };
  };

  TOOL.topdf = pane => {
    const z = box(pane, 'Word, текст или HTML → PDF', 'Загрузите .docx, .txt или .html либо вставьте текст — откроется печать, выберите «Сохранить как PDF».');
    let file = null;
    singleFile(z, '.docx,.txt,.md,.html,.htm', 'Перетащите .docx, .txt или .html', f => { clearBadge(z); file = f; fileBadge(z, f); });
    z.opt.innerHTML = `<label class="tm-f">…или вставьте текст</label><textarea data-t placeholder="Текст документа"></textarea>
      <div class="tm-row"><div><label class="tm-f">Шрифт</label><select data-font><option value="'Times New Roman',serif">Times New Roman</option><option value="Arial,sans-serif">Arial</option><option value="Calibri,Carlito,sans-serif">Calibri</option></select></div>
      <div><label class="tm-f">Размер</label><select data-sz><option>12</option><option>14</option><option>11</option><option>10</option></select></div></div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go>Создать PDF</button></div><div class="tm-note">Word-файлы переводятся с сохранением заголовков, списков, таблиц и картинок. Сложная вёрстка может немного отличаться.</div>`;
    z.act.querySelector('[data-go]').onclick = async () => {
      const w = window.open('', '_blank');
      try {
        if (!w) throw new Error('Браузер заблокировал окно печати. Разрешите всплывающие окна для этого сайта.');
        w.document.write('<p style="font-family:sans-serif">Готовлю документ…</p>');
        let html, title = 'Документ';
        if (file) {
          title = T.baseName(file.name);
          if (/\.docx$/i.test(file.name)) { await T.load(T.LIB.mammoth); html = (await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })).value; }
          else if (/\.html?$/i.test(file.name)) html = await file.text();
          else html = (await file.text()).split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
        } else {
          const t = z.opt.querySelector('[data-t]').value.trim(); if (!t) throw new Error('Загрузите файл или вставьте текст.');
          html = t.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
        }
        const font = z.opt.querySelector('[data-font]').value, sz = z.opt.querySelector('[data-sz]').value;
        w.document.open();
        w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4;margin:20mm 15mm 20mm 25mm}body{font-family:${font};font-size:${sz}pt;line-height:1.4;color:#000}p{margin:0 0 8pt;text-align:justify}img{max-width:100%}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:3pt 5pt}h1{font-size:1.5em}h2{font-size:1.25em}</style></head><body>${html}<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>`);
        w.document.close();
        T.msg(z.out, '✅ Открылось окно печати. Выберите принтер «Сохранить как PDF» (на телефоне — «Поделиться → Печать → увеличить и сохранить»).', 'ok');
      } catch (e) { if (w) w.close(); T.fail(z.out, e); }
    };
  };

  TOOL.word = (pane, pick) => textTool(pane, 'word', pick);
  TOOL.md = (pane, pick) => textTool(pane, 'md', pick);
  TOOL.excel = (pane, pick) => textTool(pane, 'excel', pick);

  // ---------- новые инструменты (тексты на трёх языках) ----------
  const LG = () => window.TOOLO_LANG || 'ru', P = o => o[LG()] || o.ru;
  const MM = 72 / 25.4;
  async function stagePreview(st, pdf, n) {
    const pg = await pdf.getPage(n), w1 = pg.getViewport({ scale: 1 }).width;
    const r = await renderPage(pdf, n, Math.min(2, 680 / w1));
    st.innerHTML = '<div class="tm-stage"></div>'; st.firstElementChild.appendChild(r.canvas);
    return { s: st.firstElementChild, cv: r.canvas, wPt: r.wPt, hPt: r.hPt };
  }

  TOOL.crop = pane => {
    const S = P({
      ru: { t: 'Обрезать поля PDF', l: 'Срежьте лишние поля, чёрные края скана или колонтитулы. Задайте отступы в миллиметрах — рамка на превью покажет, что останется.', top: 'Сверху, мм', bot: 'Снизу, мм', left: 'Слева, мм', right: 'Справа, мм', pg: 'Страницы (пусто — все)', go: 'Обрезать и скачать', big: 'Отступы больше размера страницы.', ok: 'Готово: обрезано страниц — {n}.', note: 'Обрезка скрывает поля, но не удаляет содержимое из файла. Чтобы его не было совсем, после обрезки сохраните PDF как картинки.' },
      kk: { t: 'PDF шеттерін кесу', l: 'Артық шеттерді, сканның қара жиектерін немесе колонтитулдарды кесіп тастаңыз. Шегіністі миллиметрмен беріңіз — алдын ала көрудегі жақтау не қалатынын көрсетеді.', top: 'Жоғарыдан, мм', bot: 'Төменнен, мм', left: 'Сол жақтан, мм', right: 'Оң жақтан, мм', pg: 'Беттер (бос — барлығы)', go: 'Кесіп, жүктеп алу', big: 'Шегініс бет өлшемінен үлкен.', ok: 'Дайын: кесілген беттер — {n}.', note: 'Кесу шеттерді жасырады, бірақ мазмұнды файлдан өшірмейді. Мүлдем болмауы үшін кескеннен кейін PDF-ті сурет ретінде сақтаңыз.' },
      en: { t: 'Crop PDF margins', l: 'Cut off extra margins, dark scan edges or headers. Set the margins in millimetres — the frame on the preview shows what will remain.', top: 'Top, mm', bot: 'Bottom, mm', left: 'Left, mm', right: 'Right, mm', pg: 'Pages (empty — all)', go: 'Crop and download', big: 'The margins are larger than the page.', ok: 'Done: pages cropped — {n}.', note: 'Cropping hides the margins but does not remove the content from the file. To remove it completely, save the cropped PDF as images.' }
    });
    const z = box(pane, S.t, S.l); let file, pdf, prev;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', async f => {
      try { clearBadge(z); pdf = await openPdf(f); file = f; fileBadge(z, f, ` · ${pdf.numPages} стр.`); z.out.innerHTML = ''; z.act.querySelector('[data-go]').disabled = false; prev = await stagePreview(z.opt.querySelector('[data-st]'), pdf, 1); frame(); }
      catch (e) { T.fail(z.out, e); }
    });
    const inp = (k, v) => `<div><label class="tm-f">${S[k]}</label><input type="number" min="0" step="1" value="${v}" data-${k}></div>`;
    z.opt.innerHTML = `<div class="tm-row">${inp('top', 10)}${inp('bot', 10)}${inp('left', 10)}${inp('right', 10)}</div><div class="tm-row"><div><label class="tm-f">${S.pg}</label><input data-r placeholder="1-3, 5"></div></div><div data-st></div>`;
    const val = k => Math.max(0, +z.opt.querySelector('[data-' + k + ']').value || 0) * MM;
    function frame() {
      if (!prev) return; prev.s.querySelectorAll('.cropf').forEach(x => x.remove());
      const d = document.createElement('div'); d.className = 'cropf';
      d.style.cssText = `position:absolute;pointer-events:none;border:2px solid var(--accent);box-shadow:0 0 0 2000px rgba(0,0,0,.35);left:${val('left') / prev.wPt * 100}%;right:${val('right') / prev.wPt * 100}%;top:${val('top') / prev.hPt * 100}%;bottom:${val('bot') / prev.hPt * 100}%`;
      prev.s.appendChild(d);
    }
    z.opt.addEventListener('input', frame);
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>${S.go}</button></div><div class="tm-note">${S.note}</div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const d = await loadDoc(file), pages = d.getPages(), rv = z.opt.querySelector('[data-r]').value.trim();
        const idx = rv ? parseRanges(rv, pages.length) : [...pages.keys()];
        const [t, b, l, r] = ['top', 'bot', 'left', 'right'].map(val);
        for (const i of idx) {
          const p = pages[i], box0 = p.getCropBox(), rot = ((p.getRotation().angle % 360) + 360) % 360;
          // поля задаются как на экране — переводим в систему страницы с учётом поворота
          const m = { 0: [l, b, r, t], 90: [b, r, t, l], 180: [r, t, l, b], 270: [t, l, b, r] }[rot] || [l, b, r, t];
          const w = box0.width - m[0] - m[2], h = box0.height - m[1] - m[3];
          if (w < 10 || h < 10) throw new Error(S.big);
          p.setCropBox(box0.x + m[0], box0.y + m[1], w, h);
        }
        doneMsg(z.out, S.ok.replace('{n}', idx.length), pdfBlob(await d.save({ useObjectStreams: true })), T.baseName(file.name) + '-obrezan.pdf');
      } catch (e) { T.fail(z.out, e); }
    };
  };

  TOOL.addtext = pane => {
    const S = P({
      ru: { t: 'Добавить текст в PDF', l: 'Впишите текст, дату или номер в готовый PDF: введите текст и нажмите на нужное место страницы. Можно добавить несколько надписей на разные страницы.', tx: 'Текст', ph: 'Например: Иванов И. И., 22.12.2026', fs: 'Размер, пт', c: 'Цвет', b: 'Жирный', pg: 'Страница', hint: 'Нажмите на страницу, чтобы поставить текст.', undo: 'Убрать последнюю', go: 'Сохранить PDF', none: 'Сначала поставьте хотя бы одну надпись.', emp: 'Введите текст.', ok: 'Готово: надписей — {n}.', cnt: 'Надписей: {n}' },
      kk: { t: 'PDF-ке мәтін қосу', l: 'Дайын PDF-ке мәтін, күн немесе нөмір жазыңыз: мәтінді енгізіп, беттің керекті жерін басыңыз. Әр бетке бірнеше жазба қосуға болады.', tx: 'Мәтін', ph: 'Мысалы: Иванов И. И., 22.12.2026', fs: 'Өлшемі, пт', c: 'Түсі', b: 'Қалың', pg: 'Бет', hint: 'Мәтінді қою үшін бетті басыңыз.', undo: 'Соңғысын алып тастау', go: 'PDF сақтау', none: 'Алдымен кемінде бір жазба қойыңыз.', emp: 'Мәтін енгізіңіз.', ok: 'Дайын: жазбалар — {n}.', cnt: 'Жазбалар: {n}' },
      en: { t: 'Add text to a PDF', l: 'Type text, a date or a number into a finished PDF: enter the text and tap the spot on the page. You can add several labels on different pages.', tx: 'Text', ph: 'For example: J. Smith, 22.12.2026', fs: 'Size, pt', c: 'Colour', b: 'Bold', pg: 'Page', hint: 'Tap the page to place the text.', undo: 'Remove the last one', go: 'Save PDF', none: 'Place at least one label first.', emp: 'Enter the text.', ok: 'Done: labels — {n}.', cnt: 'Labels: {n}' }
    });
    const z = box(pane, S.t, S.l); let file, pdf, prev, page = 1; const items = [];
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', async f => {
      try { clearBadge(z); pdf = await openPdf(f); file = f; items.length = 0; fileBadge(z, f, ` · ${pdf.numPages} стр.`); z.out.innerHTML = ''; const n = z.opt.querySelector('[data-pg]'); n.max = pdf.numPages; n.value = page = 1; await show(); }
      catch (e) { T.fail(z.out, e); }
    });
    z.opt.innerHTML = `<label class="tm-f">${S.tx}</label><textarea data-t rows="2" placeholder="${S.ph}"></textarea>
      <div class="tm-row"><div><label class="tm-f">${S.fs}</label><input type="number" data-fs min="5" max="72" value="12"></div><div><label class="tm-f">${S.c}</label><input type="color" data-c value="#0b2a8a"></div><div><label class="tm-f">${S.pg}</label><input type="number" data-pg min="1" value="1"></div><div style="display:flex;align-items:end"><label class="tm-f"><input type="checkbox" data-b> ${S.b}</label></div></div>
      <div class="tm-note">${S.hint} <span data-cnt></span></div><div data-st></div>`;
    const q = s => z.opt.querySelector(s);
    q('[data-pg]').onchange = () => { page = Math.min(Math.max(1, +q('[data-pg]').value || 1), pdf ? pdf.numPages : 1); q('[data-pg]').value = page; show(); };
    async function show() {
      if (!pdf) return; prev = await stagePreview(q('[data-st]'), pdf, page);
      prev.s.onclick = e => {
        const txt = q('[data-t]').value.trim(); if (!txt) { T.msg(z.out, S.emp, 'bad'); return; }
        const rc = prev.cv.getBoundingClientRect(), fs = Math.min(72, Math.max(5, +q('[data-fs]').value || 12));
        items.push({ page, rx: (e.clientX - rc.left) / rc.width, ry: (e.clientY - rc.top) / rc.height, cv: textImage(txt, fs * 3, q('[data-c]').value, q('[data-b]').checked) });
        z.out.innerHTML = ''; marks();
      };
      marks();
    }
    function marks() {
      q('[data-cnt]').textContent = items.length ? S.cnt.replace('{n}', items.length) : '';
      if (!prev) return; prev.s.querySelectorAll('img.mark').forEach(x => x.remove());
      for (const it of items.filter(i => i.page === page)) {
        const im = document.createElement('img'); im.className = 'mark'; im.src = it.cv.toDataURL('image/png');
        im.style.width = (it.cv.width / 3) / prev.wPt * 100 + '%'; im.style.left = it.rx * 100 + '%'; im.style.top = it.ry * 100 + '%'; prev.s.appendChild(im);
      }
    }
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go>${S.go}</button><button type="button" class="tm-btn alt" data-undo>${S.undo}</button></div>${privacy}`;
    z.act.querySelector('[data-undo]').onclick = () => { items.pop(); marks(); };
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        if (!items.length) throw new Error(S.none);
        const L = await T.pdflib(), d = await loadDoc(file), pages = d.getPages();
        for (const it of items) {
          const p = await pdf.getPage(it.page), vp = p.getViewport({ scale: 1 });
          const [cx, cy] = vp.convertToPdfPoint(it.rx * vp.width, it.ry * vp.height);
          const img = await d.embedPng(await pngBytes(it.cv)), pg = pages[it.page - 1];
          drawCentered(pg, img, cx, cy, it.cv.width / 3, it.cv.height / 3, -(pg.getRotation().angle % 360), L);
        }
        doneMsg(z.out, S.ok.replace('{n}', items.length), pdfBlob(await d.save({ useObjectStreams: true })), T.baseName(file.name) + '-s-tekstom.pdf');
      } catch (e) { T.fail(z.out, e); }
    };
  };

  TOOL.images = pane => {
    const S = P({
      ru: { t: 'Извлечь картинки из PDF', l: 'Сохраните все фото, логотипы и сканы из PDF в исходном размере — архивом ZIP.', min: 'Не меньше, пикселей', fmt: 'Формат', pg: 'Страницы (пусто — все)', go: 'Извлечь картинки', p: 'Страница {n}', none: 'Картинок в этом PDF не нашлось. Если это скан или текст без картинок, сохраните страницы целиком через «PDF → JPG».', ok: 'Готово: картинок — {n}.' },
      kk: { t: 'PDF-тен суреттерді шығару', l: 'PDF ішіндегі барлық фото, логотип және скандарды бастапқы өлшемінде ZIP мұрағатымен сақтаңыз.', min: 'Кемінде, пиксель', fmt: 'Пішім', pg: 'Беттер (бос — барлығы)', go: 'Суреттерді шығару', p: '{n}-бет', none: 'Бұл PDF-те сурет табылмады. Егер бұл скан немесе суретсіз мәтін болса, беттерді «PDF → JPG» арқылы толық сақтаңыз.', ok: 'Дайын: суреттер — {n}.' },
      en: { t: 'Extract images from a PDF', l: 'Save every photo, logo and scan inside a PDF at its original size, as a ZIP archive.', min: 'At least, pixels', fmt: 'Format', pg: 'Pages (empty — all)', go: 'Extract images', p: 'Page {n}', none: 'No images were found in this PDF. If it is a scan or text without pictures, save whole pages with “PDF → JPG”.', ok: 'Done: images — {n}.' }
    });
    const z = box(pane, S.t, S.l); let file, pdf;
    singleFile(z, '.pdf,application/pdf', 'Перетащите PDF сюда', async f => {
      try { clearBadge(z); pdf = await openPdf(f); file = f; fileBadge(z, f, ` · ${pdf.numPages} стр.`); z.out.innerHTML = ''; z.act.querySelector('[data-go]').disabled = false; } catch (e) { T.fail(z.out, e); }
    });
    z.opt.innerHTML = `<div class="tm-row"><div><label class="tm-f">${S.min}</label><select data-min><option value="32">32</option><option value="100" selected>100</option><option value="300">300</option></select></div><div><label class="tm-f">${S.fmt}</label><select data-fmt><option value="png">PNG</option><option value="jpg">JPG</option></select></div><div><label class="tm-f">${S.pg}</label><input data-r placeholder="1-3, 5"></div></div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go disabled>${S.go}</button></div>${privacy}`;
    const getObj = (page, name) => new Promise(res => {
      const store = name.startsWith('g_') ? page.commonObjs : page.objs, tm = setTimeout(() => res(null), 4000);
      try { store.get(name, o => { clearTimeout(tm); res(o); }); } catch (e) { clearTimeout(tm); res(null); }
    });
    function toCanvas(o) {
      const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
      if (o.bitmap) { cv.width = o.bitmap.width; cv.height = o.bitmap.height; ctx.drawImage(o.bitmap, 0, 0); return cv; }
      if (!o.data || !o.width) return null;
      cv.width = o.width; cv.height = o.height; const im = ctx.createImageData(o.width, o.height), d = im.data, s = o.data, n = o.width * o.height;
      if (o.kind === 3) d.set(s.subarray(0, n * 4));
      else if (o.kind === 2) for (let i = 0, j = 0; i < n; i++, j += 3) { d[i * 4] = s[j]; d[i * 4 + 1] = s[j + 1]; d[i * 4 + 2] = s[j + 2]; d[i * 4 + 3] = 255; }
      else if (o.kind === 1) { const rb = (o.width + 7) >> 3; for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) { const v = (s[y * rb + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0, k = (y * o.width + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; } }
      else return null;
      ctx.putImageData(im, 0, 0); return cv;
    }
    z.act.querySelector('[data-go]').onclick = async () => {
      try {
        const lib = await T.pdfjs(), OPS = lib.OPS, min = +z.opt.querySelector('[data-min]').value, png = z.opt.querySelector('[data-fmt]').value === 'png';
        const rv = z.opt.querySelector('[data-r]').value.trim(), idx = rv ? parseRanges(rv, pdf.numPages) : [...Array(pdf.numPages).keys()];
        const JSZip = await T.zip(), zip = new JSZip(), seen = new Set(), base = T.baseName(file.name); let k = 0;
        for (let j = 0; j < idx.length; j++) {
          T.progress(z.out, S.p.replace('{n}', idx[j] + 1), (j / idx.length) * 100);
          const page = await pdf.getPage(idx[j] + 1), ol = await page.getOperatorList();
          for (let i = 0; i < ol.fnArray.length; i++) {
            const fn = ol.fnArray[i]; let o = null;
            if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) { const nm = ol.argsArray[i][0]; if (seen.has(nm)) continue; seen.add(nm); o = await getObj(page, nm); }
            else if (fn === OPS.paintInlineImageXObject) o = ol.argsArray[i][0];
            if (!o) continue;
            const w = o.bitmap ? o.bitmap.width : o.width, h = o.bitmap ? o.bitmap.height : o.height;
            if (!w || Math.max(w, h) < min) continue;
            const cv = toCanvas(o); if (!cv) continue;
            if (!png) { const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; const x = c2.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(cv, 0, 0); zip.file(`${base}-str${idx[j] + 1}-${++k}.jpg`, await toBlob(c2, 'image/jpeg', 0.92)); }
            else zip.file(`${base}-str${idx[j] + 1}-${++k}.png`, await toBlob(cv, 'image/png'));
          }
          page.cleanup();
        }
        if (!k) { T.msg(z.out, S.none, 'bad'); return; }
        doneMsg(z.out, S.ok.replace('{n}', k), await zip.generateAsync({ type: 'blob' }), base + '-kartinki.zip');
      } catch (e) { T.fail(z.out, e); }
    };
  };

  TOOL.xl2pdf = pane => {
    const S = P({
      ru: { t: 'Excel → PDF', l: 'Загрузите .xlsx, .xls или .csv — таблица откроется в окне печати, выберите «Сохранить как PDF».', drop: 'Перетащите Excel-файл сюда', sh: 'Лист', all: 'Все листы', or: 'Ориентация', p: 'Книжная', ls: 'Альбомная', fs: 'Размер шрифта', go: 'Создать PDF', ok: 'Открылось окно печати. Выберите принтер «Сохранить как PDF».', pop: 'Браузер заблокировал окно печати. Разрешите всплывающие окна для этого сайта.', first: 'Сначала загрузите файл.', prep: 'Готовлю таблицу…' },
      kk: { t: 'Excel → PDF', l: '.xlsx, .xls немесе .csv жүктеңіз — кесте басып шығару терезесінде ашылады, «PDF ретінде сақтау» таңдаңыз.', drop: 'Excel файлын осында сүйреңіз', sh: 'Парақ', all: 'Барлық парақтар', or: 'Бағдар', p: 'Кітаптық', ls: 'Альбомдық', fs: 'Қаріп өлшемі', go: 'PDF жасау', ok: 'Басып шығару терезесі ашылды. «PDF ретінде сақтау» принтерін таңдаңыз.', pop: 'Браузер басып шығару терезесін бұғаттады. Бұл сайт үшін қалқымалы терезелерге рұқсат беріңіз.', first: 'Алдымен файлды жүктеңіз.', prep: 'Кестені дайындап жатырмын…' },
      en: { t: 'Excel → PDF', l: 'Upload an .xlsx, .xls or .csv file — the table opens in the print window, choose “Save as PDF”.', drop: 'Drop an Excel file here', sh: 'Sheet', all: 'All sheets', or: 'Orientation', p: 'Portrait', ls: 'Landscape', fs: 'Font size', go: 'Create PDF', ok: 'The print window has opened. Choose the “Save as PDF” printer.', pop: 'The browser blocked the print window. Allow pop-ups for this site.', first: 'Upload a file first.', prep: 'Preparing the table…' }
    });
    const z = box(pane, S.t, S.l); let wb = null, name = '';
    T.drop(z.inp, { accept: '.xlsx,.xls,.csv,.ods', label: S.drop, onFiles: async fs => {
      try { clearBadge(z); await T.load(T.LIB.xlsx); wb = XLSX.read(await fs[0].arrayBuffer(), { type: 'array', cellDates: true }); name = T.baseName(fs[0].name); fileBadge(z, fs[0], ` · ${wb.SheetNames.length}`);
        z.opt.querySelector('[data-sh]').innerHTML = `<option value="*">${S.all}</option>` + wb.SheetNames.map((n, i) => `<option value="${i}" ${i ? '' : 'selected'}>${esc(n)}</option>`).join(''); z.out.innerHTML = ''; }
      catch (e) { T.fail(z.out, e); }
    } });
    z.opt.innerHTML = `<div class="tm-row"><div><label class="tm-f">${S.sh}</label><select data-sh></select></div><div><label class="tm-f">${S.or}</label><select data-or><option value="landscape">${S.ls}</option><option value="portrait">${S.p}</option></select></div><div><label class="tm-f">${S.fs}</label><select data-fs><option>9</option><option>8</option><option>10</option><option>11</option><option>7</option></select></div></div>`;
    z.act.innerHTML = `<div class="tm-btns"><button type="button" class="tm-btn" data-go>${S.go}</button></div>${privacy}`;
    z.act.querySelector('[data-go]').onclick = () => {
      if (!wb) { T.msg(z.out, S.first, 'bad'); return; }
      const w = window.open('', '_blank'); if (!w) { T.msg(z.out, S.pop, 'bad'); return; }
      const v = z.opt.querySelector('[data-sh]').value, list = v === '*' ? wb.SheetNames : [wb.SheetNames[+v]];
      const html = list.map((n, i) => `${list.length > 1 ? `<h2>${esc(n)}</h2>` : ''}${XLSX.utils.sheet_to_html(wb.Sheets[n], { header: '', footer: '' })}`).join('<div style="page-break-after:always"></div>');
      w.document.open();
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(name)}</title><style>@page{size:A4 ${z.opt.querySelector('[data-or]').value};margin:10mm}body{font-family:Arial,sans-serif;font-size:${z.opt.querySelector('[data-fs]').value}pt;color:#000}table{border-collapse:collapse}td,th{border:1px solid #777;padding:2pt 4pt;vertical-align:top}h2{font-size:12pt;margin:0 0 6pt}tr{page-break-inside:avoid}</style></head><body>${html}<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>`);
      w.document.close(); T.msg(z.out, S.ok, 'ok');
    };
  };

  TOOL.wm = pane => TOOL.sign(pane, null, 'wm');
  TOOL.num = pane => TOOL.sign(pane, null, 'num');
  TOOL.delpages = pane => { TOOL.split(pane); const m = pane.querySelector('[data-mode]'); m.value = 'remove'; m.onchange(); };

  // ---------- вход ----------
  T.docs = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Документы</h1><p class="sub">18 инструментов для PDF прямо в браузере — файлы не покидают ваше устройство</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const pane = document.createElement('div'); wrap.appendChild(pane); TOOL[opts.only](pane, id => (location.href = '/#docs/' + id)); return; }
    let pick;
    pick = T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane, p => pick(p)), sub, opts.noHash ? null : 'docs');
  };
})(window.TM);
