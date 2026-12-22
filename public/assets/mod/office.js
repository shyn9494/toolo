/* toolo — Excel и Word в браузере: сверка таблиц, объединение, разбивка, CSV, дубли, текст и подсчёт слов. Файлы никуда не отправляются. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const LG = () => window.TOOLO_LANG || 'ru';
  const pick = o => o[LG()] || o.ru;
  const n0 = (v, d = 0) => Number(v).toLocaleString(LG() === 'en' ? 'en-GB' : 'ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
  const TOOL = {};
  const C = pick({
    ru: { drop: 'Перетащите файл Excel или CSV', sheet: 'Лист', col: 'Столбец', none: '— нет —', dl: 'Скачать', priv: '🔒 Файлы обрабатываются в вашем браузере и никуда не загружаются.', more: 'Показаны первые {n} строк — все строки в скачанном файле.', first: 'Сначала загрузите файл.', empty: 'Лист пустой.', rows: 'строк', bad: 'Не удалось прочитать файл. Поддерживаются .xlsx, .xls, .ods и .csv.', enc: 'Кодировка CSV', hdr: 'Первая строка — заголовки' },
    kk: { drop: 'Excel немесе CSV файлын сүйреңіз', sheet: 'Парақ', col: 'Баған', none: '— жоқ —', dl: 'Жүктеп алу', priv: '🔒 Файлдар браузеріңізде өңделеді және ешқайда жүктелмейді.', more: 'Алғашқы {n} жол көрсетілді — барлық жол жүктелген файлда.', first: 'Алдымен файлды жүктеңіз.', empty: 'Парақ бос.', rows: 'жол', bad: 'Файлды оқу мүмкін болмады. .xlsx, .xls, .ods және .csv қолдау табады.', enc: 'CSV кодтауы', hdr: 'Бірінші жол — тақырыптар' },
    en: { drop: 'Drop an Excel or CSV file', sheet: 'Sheet', col: 'Column', none: '— none —', dl: 'Download', priv: '🔒 Files are processed in your browser and are not uploaded anywhere.', more: 'Showing the first {n} rows — all rows are in the downloaded file.', first: 'Upload a file first.', empty: 'The sheet is empty.', rows: 'rows', bad: 'Could not read the file. .xlsx, .xls, .ods and .csv are supported.', enc: 'CSV encoding', hdr: 'The first row is headers' }
  });
  const ACC = '.xlsx,.xls,.xlsm,.ods,.csv,.txt';
  function box(pane, title, lead, inner) {
    const b = document.createElement('div'); b.className = 'tm-box';
    b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`;
    pane.appendChild(b); return b;
  }
  const g = (b, s) => b.querySelector(s);
  const X = async () => { await T.load(T.LIB.xlsx); return window.XLSX; };
  async function readWb(file, enc) {
    const XL = await X(), buf = await file.arrayBuffer();
    try {
      if (/\.(csv|txt)$/i.test(file.name)) {
        let text = new TextDecoder(enc || 'utf-8').decode(buf);
        if (!enc && /\uFFFD/.test(text)) text = new TextDecoder('windows-1251').decode(buf);
        return XL.read(text.replace(/^\uFEFF/, ''), { type: 'string', raw: true });
      }
      return XL.read(buf, { type: 'array', cellDates: true });
    } catch (e) { throw new Error(C.bad); }
  }
  const rowsOf = (wb, name, raw) => window.XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', raw: !!raw, dateNF: 'dd.mm.yyyy' }).filter(r => r.some(v => String(v).trim() !== ''));
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
  const colOpts = (hdr, w, withNone) => (withNone ? `<option value="-1">${C.none}</option>` : '') + [...Array(w).keys()].map(i => `<option value="${i}">${colName(i)}${hdr && String(hdr[i] || '').trim() ? ' — ' + esc(String(hdr[i]).slice(0, 40)) : ''}</option>`).join('');
  const width = rows => Math.max(0, ...rows.slice(0, 200).map(r => r.length));
  const num = v => { const s = String(v).replace(/[\s\u00a0]/g, '').replace(',', '.').replace(/[^\d.\-]/g, ''); const n = parseFloat(s); return isFinite(n) ? n : 0; };
  const key = (v, loose) => { let s = String(v == null ? '' : v).trim(); if (loose) s = s.toLowerCase().replace(/\s+/g, ' ').replace(/^0+(?=\d)/, ''); return s; };
  function table(rows, max = 50) {
    if (!rows.length) return '';
    const w = width(rows);
    return `<div data-notr style="overflow:auto;max-height:360px;margin-top:8px"><table class="tm-tbl">${rows.slice(0, max).map((r, i) => `<tr>${[...Array(w).keys()].map(j => i ? `<td>${esc(String(r[j] ?? ''))}</td>` : `<th>${esc(String(r[j] ?? ''))}</th>`).join('')}</tr>`).join('')}</table></div>${rows.length > max ? `<div class="tm-note">${C.more.replace('{n}', max - 1)}</div>` : ''}`;
  }
  function saveWb(sheets, name) {
    const XL = window.XLSX, wb = XL.utils.book_new(), used = new Set();
    for (const [n, rows] of sheets) {
      let s = String(n || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Sheet', k = 1, base = s;
      while (used.has(s.toLowerCase())) s = (base.slice(0, 27) + ' (' + (++k) + ')');
      used.add(s.toLowerCase()); XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows.length ? rows : [['']]), s);
    }
    const out = XL.write(wb, { bookType: 'xlsx', type: 'array', compression: true });
    return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function dlBtn(el, blob, name, extra = '') {
    T.msg(el, `✅ ${extra}<div class="tm-btns"><button type="button" class="tm-btn" data-dl>⬇ ${C.dl} ${esc(name)}</button></div>`, 'ok');
    el.querySelector('[data-dl]').onclick = () => T.download(blob, name);
  }
  // Блок «файл → лист → столбцы»
  function picker(host, label, cols, onReady, raw) {
    const st = { wb: null, rows: [], name: '' };
    host.innerHTML = `<div data-dz></div><div data-ctl style="display:none"><div class="tm-row"><div><label class="tm-f">${C.sheet}</label><select data-sh></select></div>${cols.map(c => `<div><label class="tm-f">${c.l}</label><select data-c="${c.k}"></select></div>`).join('')}</div></div>`;
    const fill = () => {
      st.rows = rowsOf(st.wb, g(host, '[data-sh]').value, raw);
      const w = width(st.rows), hdr = st.rows[0];
      cols.forEach((c, i) => { const s = g(host, `[data-c="${c.k}"]`); s.innerHTML = colOpts(hdr, w, c.none); s.value = c.none ? (c.def != null && c.def < w ? c.def : -1) : Math.min(i, Math.max(0, w - 1)); });
      onReady && onReady(st);
    };
    T.drop(g(host, '[data-dz]'), { accept: ACC, label: label || C.drop, onFiles: async fs => {
      try {
        st.wb = await readWb(fs[0]); st.name = T.baseName(fs[0].name);
        g(host, '[data-sh]').innerHTML = st.wb.SheetNames.map(n => `<option>${esc(n)}</option>`).join('');
        g(host, '[data-ctl]').style.display = ''; g(host, '[data-dz] b').textContent = '📎 ' + fs[0].name;
        fill();
      } catch (e) { T.fail(host.closest('.tm-box').querySelector('[data-out]'), e); }
    } });
    g(host, '[data-sh]').onchange = fill;
    st.col = k => +g(host, `[data-c="${k}"]`).value;
    return st;
  }

  /* ---------- Сверка двух таблиц ---------- */
  TOOL.xlcompare = pane => {
    const S = pick({
      ru: { t: 'Сверка двух таблиц Excel', l: 'Загрузите две таблицы — например, выписку банка и учёт, — выберите столбец-ключ (номер документа, БИН, ИИН) и столбец суммы. Покажем, чего нет в одной из таблиц и где суммы не совпали.', a: 'Таблица 1', b: 'Таблица 2', k: 'Ключ (по нему ищем)', v: 'Сумма или значение', loose: 'Не учитывать регистр, пробелы и ведущие нули', go: 'Сверить', onlyA: 'Есть только в таблице 1', onlyB: 'Есть только в таблице 2', diff: 'Значения отличаются', same: 'Совпали', sum: 'Итого: {a} строк в таблице 1, {b} в таблице 2.', hk: 'Ключ', h1: 'Таблица 1', h2: 'Таблица 2', hd: 'Разница', cnt: 'Повторов', need: 'Загрузите обе таблицы.', file: 'sverka', all: 'Всё совпало: каждая строка есть в обеих таблицах с одинаковыми значениями.' },
      kk: { t: 'Екі Excel кестесін салыстыру', l: 'Екі кестені жүктеңіз — мысалы, банк үзіндісі мен есеп, — кілт бағанын (құжат нөмірі, БСН, ЖСН) және сома бағанын таңдаңыз. Кестелердің бірінде ненің жоқ екенін және сомалар қай жерде сәйкес келмегенін көрсетеміз.', a: '1-кесте', b: '2-кесте', k: 'Кілт (сол бойынша іздейміз)', v: 'Сома немесе мән', loose: 'Регистрді, бос орындарды және алдыңғы нөлдерді ескермеу', go: 'Салыстыру', onlyA: 'Тек 1-кестеде бар', onlyB: 'Тек 2-кестеде бар', diff: 'Мәндер әртүрлі', same: 'Сәйкес келді', sum: 'Барлығы: 1-кестеде {a} жол, 2-кестеде {b}.', hk: 'Кілт', h1: '1-кесте', h2: '2-кесте', hd: 'Айырма', cnt: 'Қайталау', need: 'Екі кестені де жүктеңіз.', file: 'salystyru', all: 'Бәрі сәйкес келді: әр жол екі кестеде де бірдей мәнмен бар.' },
      en: { t: 'Compare two Excel tables', l: 'Upload two tables — for example, a bank statement and your records — choose the key column (document number, BIN, IIN) and the amount column. We show what is missing from either table and where the amounts differ.', a: 'Table 1', b: 'Table 2', k: 'Key (what we match on)', v: 'Amount or value', loose: 'Ignore case, spaces and leading zeros', go: 'Compare', onlyA: 'Only in table 1', onlyB: 'Only in table 2', diff: 'Values differ', same: 'Matched', sum: 'Total: {a} rows in table 1, {b} in table 2.', hk: 'Key', h1: 'Table 1', h2: 'Table 2', hd: 'Difference', cnt: 'Repeats', need: 'Upload both tables.', file: 'comparison', all: 'Everything matches: every row is in both tables with the same values.' }
    });
    const b = box(pane, S.t, S.l, `<div class="tm-row" style="align-items:start"><div><h4>${S.a}</h4><div data-a></div></div><div><h4>${S.b}</h4><div data-b></div></div></div>
      <label class="tm-f" style="margin-top:8px"><input type="checkbox" data-loose checked> ${S.loose}</label>
      <label class="tm-f"><input type="checkbox" data-hdr checked> ${C.hdr}</label>
      <div class="tm-btns"><button type="button" class="tm-btn" data-go>${S.go}</button></div><div class="tm-note">${C.priv}</div><div data-out></div>`);
    const cols = [{ k: 'k', l: S.k }, { k: 'v', l: S.v, none: true, def: 1 }];
    const A = picker(g(b, '[data-a]'), '', cols), B = picker(g(b, '[data-b]'), '', cols);
    g(b, '[data-go]').onclick = async () => {
      const out = g(b, '[data-out]');
      try {
        if (!A.wb || !B.wb) throw new Error(S.need);
        const loose = g(b, '[data-loose]').checked, hdr = g(b, '[data-hdr]').checked;
        const agg = (st) => {
          const k = st.col('k'), v = st.col('v'), m = new Map(), rows = hdr ? st.rows.slice(1) : st.rows;
          for (const r of rows) {
            const kk = key(r[k], loose); if (!kk) continue;
            const o = m.get(kk) || { raw: String(r[k]).trim(), sum: 0, n: 0, txt: '' };
            o.n++; if (v >= 0) { o.sum += num(r[v]); o.txt = String(r[v]).trim(); }
            m.set(kk, o);
          }
          return { m, n: rows.length, hasV: v >= 0 };
        };
        const a = agg(A), c = agg(B), useV = a.hasV && c.hasV;
        const oa = [[S.hk, S.h1, S.cnt]], ob = [[S.hk, S.h2, S.cnt]], df = [[S.hk, S.h1, S.h2, S.hd]], sm = [[S.hk, S.h1, S.h2]];
        for (const [k, o] of a.m) {
          const p = c.m.get(k);
          if (!p) oa.push([o.raw, a.hasV ? o.sum : '', o.n]);
          else if (useV && Math.abs(o.sum - p.sum) > 0.005) df.push([o.raw, o.sum, p.sum, Math.round((o.sum - p.sum) * 100) / 100]);
          else sm.push([o.raw, useV ? o.sum : '', useV ? p.sum : '']);
        }
        for (const [k, o] of c.m) if (!a.m.has(k)) ob.push([o.raw, c.hasV ? o.sum : '', o.n]);
        const blob = saveWb([[S.onlyA, oa], [S.onlyB, ob], [S.diff, df], [S.same, sm]], S.file + '.xlsx');
        const part = (t, rows) => `<h4 style="margin:14px 0 4px">${t}: ${n0(rows.length - 1)}</h4>${rows.length > 1 ? table(rows, 31) : ''}`;
        dlBtn(out, blob, S.file + '.xlsx', S.sum.replace('{a}', n0(a.n)).replace('{b}', n0(c.n)) + (oa.length + ob.length + df.length === 3 ? '<br>' + S.all : ''));
        out.insertAdjacentHTML('beforeend', part(S.onlyA, oa) + part(S.onlyB, ob) + (useV ? part(S.diff, df) : '') + `<h4 style="margin:14px 0 4px">${S.same}: ${n0(sm.length - 1)}</h4>`);
      } catch (e) { T.fail(out, e); }
    };
  };

  /* ---------- Объединение файлов и листов ---------- */
  TOOL.xlmerge = pane => {
    const S = pick({
      ru: { t: 'Объединить файлы Excel', l: 'Соберите несколько файлов или листов в одну таблицу — например, отчёты филиалов за месяц. Столбцы сопоставляются по заголовкам.', drop: 'Перетащите несколько файлов Excel или CSV', m: 'Как объединить', m1: 'Всё в один лист, друг под другом', m2: 'Каждый лист — отдельным листом одной книги', src: 'Добавить столбец с названием файла и листа', go: 'Объединить', ok: 'Готово: {f} файл(ов), {r} строк.', need: 'Добавьте хотя бы два файла или файл с несколькими листами.', srcH: 'Источник', file: 'obedineno' },
      kk: { t: 'Excel файлдарын біріктіру', l: 'Бірнеше файлды немесе парақты бір кестеге жинаңыз — мысалы, филиалдардың айлық есептерін. Бағандар тақырыптары бойынша сәйкестендіріледі.', drop: 'Бірнеше Excel немесе CSV файлын сүйреңіз', m: 'Қалай біріктіру', m1: 'Бәрі бір парақта, бірінің астында бірі', m2: 'Әр парақ — бір кітаптың жеке парағы', src: 'Файл мен парақ атауы бар баған қосу', go: 'Біріктіру', ok: 'Дайын: {f} файл, {r} жол.', need: 'Кемінде екі файл немесе бірнеше парағы бар файл қосыңыз.', srcH: 'Дереккөз', file: 'biriktirildi' },
      en: { t: 'Merge Excel files', l: 'Combine several files or sheets into one table — for example, branch reports for the month. Columns are matched by their headers.', drop: 'Drop several Excel or CSV files', m: 'How to merge', m1: 'Everything on one sheet, one below another', m2: 'Each sheet as a separate sheet of one workbook', src: 'Add a column with the file and sheet name', go: 'Merge', ok: 'Done: {f} file(s), {r} rows.', need: 'Add at least two files or a file with several sheets.', srcH: 'Source', file: 'merged' }
    });
    const b = box(pane, S.t, S.l, `<div data-dz></div><div data-list></div><div class="tm-row"><div><label class="tm-f">${S.m}</label><select data-m><option value="1">${S.m1}</option><option value="2">${S.m2}</option></select></div></div>
      <label class="tm-f"><input type="checkbox" data-src checked> ${S.src}</label><label class="tm-f"><input type="checkbox" data-hdr checked> ${C.hdr}</label>
      <div class="tm-btns"><button type="button" class="tm-btn" data-go>${S.go}</button></div><div class="tm-note">${C.priv}</div><div data-out></div>`);
    const files = [];
    const draw = () => { g(b, '[data-list]').innerHTML = files.length ? `<ul class="tm-files">${files.map((f, i) => `<li><span>📗</span><span class="n">${esc(f.name)}</span><span class="s">${T.bytes(f.size)}</span><button type="button" data-rm="${i}">✕</button></li>`).join('')}</ul>` : ''; };
    g(b, '[data-list]').onclick = e => { const x = e.target.closest('[data-rm]'); if (x) { files.splice(+x.dataset.rm, 1); draw(); } };
    T.drop(g(b, '[data-dz]'), { accept: ACC, multiple: true, label: S.drop, onFiles: fs => { files.push(...fs); draw(); } });
    g(b, '[data-go]').onclick = async () => {
      const out = g(b, '[data-out]');
      try {
        const parts = [];
        for (const f of files) { const wb = await readWb(f); for (const n of wb.SheetNames) { const r = rowsOf(wb, n, true); if (r.length) parts.push({ f: T.baseName(f.name), n, r, multi: wb.SheetNames.length > 1 }); } }
        if (parts.length < 2) throw new Error(S.need);
        const hdr = g(b, '[data-hdr]').checked, src = g(b, '[data-src]').checked, label = p => p.multi ? `${p.f} / ${p.n}` : p.f;
        let blob, total = 0;
        if (g(b, '[data-m]').value === '2') {
          blob = saveWb(parts.map(p => { total += p.r.length - (hdr ? 1 : 0); return [p.multi ? `${p.f.slice(0, 15)}-${p.n}` : p.f, p.r]; }), S.file + '.xlsx');
        } else {
          const H = [], idx = h => { const k = String(h).trim().toLowerCase(); let i = H.findIndex(x => x.toLowerCase() === k); if (i < 0) { H.push(String(h).trim()); i = H.length - 1; } return i; };
          const body = [];
          for (const p of parts) {
            const w = width(p.r), map = hdr ? [...Array(w).keys()].map(j => idx(p.r[0][j] || colName(j))) : [...Array(w).keys()];
            if (!hdr) for (let j = H.length; j < w; j++) H.push(colName(j));
            for (const r of hdr ? p.r.slice(1) : p.r) { const o = []; map.forEach((m, j) => (o[m] = r[j])); if (src) o.unshift(label(p)); body.push(o); }
          }
          total = body.length;
          blob = saveWb([[S.file, [src ? [S.srcH, ...H] : H, ...body.map(r => { const o = [...r]; o.length = H.length + (src ? 1 : 0); return [...o].map(v => v ?? ''); })]]], S.file + '.xlsx');
        }
        dlBtn(out, blob, S.file + '.xlsx', S.ok.replace('{f}', files.length).replace('{r}', n0(total)));
      } catch (e) { T.fail(out, e); }
    };
  };

  /* ---------- Разбить таблицу по столбцу ---------- */
  TOOL.xlsplit = pane => {
    const S = pick({
      ru: { t: 'Разбить таблицу Excel по столбцу', l: 'Разложите одну большую таблицу по значениям столбца — по филиалам, менеджерам, городам или месяцам. Каждое значение станет своим листом или файлом.', c: 'Разбить по столбцу', m: 'Результат', m1: 'Листы одной книги', m2: 'Отдельные файлы в архиве ZIP', go: 'Разбить', ok: 'Готово: {n} частей.', emp: '(пусто)', file: 'razbito' },
      kk: { t: 'Excel кестесін баған бойынша бөлу', l: 'Бір үлкен кестені баған мәндері бойынша бөліңіз — филиалдар, менеджерлер, қалалар немесе айлар бойынша. Әр мән жеке парақ немесе файл болады.', c: 'Баған бойынша бөлу', m: 'Нәтиже', m1: 'Бір кітаптың парақтары', m2: 'ZIP мұрағатындағы жеке файлдар', go: 'Бөлу', ok: 'Дайын: {n} бөлік.', emp: '(бос)', file: 'bolindi' },
      en: { t: 'Split an Excel table by column', l: 'Break one large table up by the values of a column — by branch, manager, city or month. Each value becomes its own sheet or file.', c: 'Split by column', m: 'Result', m1: 'Sheets of one workbook', m2: 'Separate files in a ZIP archive', go: 'Split', ok: 'Done: {n} parts.', emp: '(empty)', file: 'split' }
    });
    const b = box(pane, S.t, S.l, `<div data-p></div><div class="tm-row"><div><label class="tm-f">${S.m}</label><select data-m><option value="1">${S.m1}</option><option value="2">${S.m2}</option></select></div></div>
      <label class="tm-f"><input type="checkbox" data-hdr checked> ${C.hdr}</label><div class="tm-btns"><button type="button" class="tm-btn" data-go>${S.go}</button></div><div class="tm-note">${C.priv}</div><div data-out></div>`);
    const st = picker(g(b, '[data-p]'), '', [{ k: 'c', l: S.c }], null, true);
    g(b, '[data-go]').onclick = async () => {
      const out = g(b, '[data-out]');
      try {
        if (!st.wb) throw new Error(C.first);
        const hdr = g(b, '[data-hdr]').checked, c = st.col('c'), head = hdr ? [st.rows[0]] : [], groups = new Map();
        for (const r of hdr ? st.rows.slice(1) : st.rows) { const k = String(r[c] ?? '').trim() || S.emp; (groups.get(k) || groups.set(k, []).get(k)).push(r); }
        if (!groups.size) throw new Error(C.empty);
        let blob, name;
        if (g(b, '[data-m]').value === '1') { name = `${st.name}-${S.file}.xlsx`; blob = saveWb([...groups].map(([k, r]) => [k, [...head, ...r]]), name); }
        else {
          const JSZip = await T.zip(), zip = new JSZip();
          for (const [k, r] of groups) zip.file(`${String(k).replace(/[\\/:*?"<>|]/g, ' ').slice(0, 60)}.xlsx`, await saveWb([[k, [...head, ...r]]]).arrayBuffer());
          name = `${st.name}-${S.file}.zip`; blob = await zip.generateAsync({ type: 'blob' });
        }
        dlBtn(out, blob, name, S.ok.replace('{n}', groups.size));
        out.insertAdjacentHTML('beforeend', `<div style="margin-top:8px">${[...groups].slice(0, 30).map(([k, r]) => `<span class="tm-chip" style="display:inline-block;margin:2px 4px 2px 0;padding:2px 8px;border:1px solid var(--line);border-radius:12px">${esc(k)} · ${r.length}</span>`).join('')}</div>`);
      } catch (e) { T.fail(out, e); }
    };
  };

  /* ---------- CSV ↔ Excel ---------- */
  TOOL.csv = pane => {
    const S = pick({
      ru: { t: 'CSV ↔ Excel', l: 'Откройте CSV с «кракозябрами» или не тем разделителем и сохраните как Excel — или превратите лист Excel в CSV для загрузки в 1С, банк или маркетплейс.', drop: 'Перетащите CSV или Excel', d: 'Разделитель CSV', auto: 'Определить сам', sc: 'Точка с запятой ;', cm: 'Запятая ,', tb: 'Табуляция', toX: 'Сохранить как Excel (.xlsx)', toC: 'Сохранить как CSV', bom: 'UTF-8 с BOM (для Excel)', u8: 'UTF-8', w1251: 'Windows-1251', out: 'Кодировка CSV на выходе', prev: 'Просмотр', file: 'tablica' },
      kk: { t: 'CSV ↔ Excel', l: '«Түсініксіз әріптері» бар немесе бөлгіші дұрыс емес CSV-ті ашып, Excel ретінде сақтаңыз — немесе Excel парағын 1С, банк немесе маркетплейске жүктеу үшін CSV-ке айналдырыңыз.', drop: 'CSV немесе Excel сүйреңіз', d: 'CSV бөлгіші', auto: 'Өзі анықтасын', sc: 'Нүктелі үтір ;', cm: 'Үтір ,', tb: 'Табуляция', toX: 'Excel (.xlsx) ретінде сақтау', toC: 'CSV ретінде сақтау', bom: 'BOM бар UTF-8 (Excel үшін)', u8: 'UTF-8', w1251: 'Windows-1251', out: 'Шығыс CSV кодтауы', prev: 'Алдын ала көру', file: 'keste' },
      en: { t: 'CSV ↔ Excel', l: 'Open a CSV with garbled letters or the wrong delimiter and save it as Excel — or turn an Excel sheet into a CSV for uploading to 1C, a bank or a marketplace.', drop: 'Drop a CSV or Excel file', d: 'CSV delimiter', auto: 'Detect automatically', sc: 'Semicolon ;', cm: 'Comma ,', tb: 'Tab', toX: 'Save as Excel (.xlsx)', toC: 'Save as CSV', bom: 'UTF-8 with BOM (for Excel)', u8: 'UTF-8', w1251: 'Windows-1251', out: 'Output CSV encoding', prev: 'Preview', file: 'table' }
    });
    const b = box(pane, S.t, S.l, `<div data-dz></div><div class="tm-row"><div><label class="tm-f">${C.enc}</label><select data-enc><option value="">${S.auto}</option><option value="utf-8">UTF-8</option><option value="windows-1251">Windows-1251</option></select></div><div><label class="tm-f">${S.d}</label><select data-d><option value="">${S.auto}</option><option value=";">${S.sc}</option><option value=",">${S.cm}</option><option value="\t">${S.tb}</option></select></div><div><label class="tm-f">${C.sheet}</label><select data-sh></select></div><div><label class="tm-f">${S.out}</label><select data-oe><option value="bom">${S.bom}</option><option value="u8">${S.u8}</option><option value="1251">${S.w1251}</option></select></div></div>
      <div class="tm-btns"><button type="button" class="tm-btn" data-x>${S.toX}</button><button type="button" class="tm-btn alt" data-c>${S.toC}</button></div><div class="tm-note">${C.priv}</div><div data-out></div><div data-pv></div>`);
    let file = null, rows = [], wb = null;
    const delim = text => { const l = text.split(/\r?\n/).slice(0, 20).join('\n'); const c = [';', ',', '\t'].map(d => [d, l.split(d).length]); c.sort((a, z) => z[1] - a[1]); return c[0][0]; };
    function parseCsv(text, d) {
      const out = []; let row = [], cur = '', q = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
        else if (ch === '"') q = true; else if (ch === d) { row.push(cur); cur = ''; }
        else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); out.push(row); row = []; cur = ''; }
        else cur += ch;
      }
      if (cur !== '' || row.length) { row.push(cur); out.push(row); }
      return out.filter(r => r.some(v => v.trim() !== ''));
    }
    async function load() {
      if (!file) return;
      const out = g(b, '[data-out]'); out.innerHTML = '';
      try {
        await X();
        if (/\.(csv|txt)$/i.test(file.name)) {
          const buf = await file.arrayBuffer(), e = g(b, '[data-enc]').value;
          let text = new TextDecoder(e || 'utf-8').decode(buf);
          if (!e && /\uFFFD/.test(text)) text = new TextDecoder('windows-1251').decode(buf);
          text = text.replace(/^\uFEFF/, ''); rows = parseCsv(text, g(b, '[data-d]').value || delim(text)); wb = null;
          g(b, '[data-sh]').innerHTML = '<option>CSV</option>';
        } else {
          wb = await readWb(file); g(b, '[data-sh]').innerHTML = wb.SheetNames.map(n => `<option>${esc(n)}</option>`).join(''); rows = rowsOf(wb, wb.SheetNames[0]);
        }
        g(b, '[data-pv]').innerHTML = `<h4 style="margin:12px 0 0">${S.prev} · ${n0(rows.length)} ${C.rows}</h4>${table(rows, 11)}`;
      } catch (e) { T.fail(out, e); }
    }
    T.drop(g(b, '[data-dz]'), { accept: ACC, label: S.drop, onFiles: fs => { file = fs[0]; g(b, '[data-dz] b').textContent = '📎 ' + file.name; load(); } });
    ['enc', 'd'].forEach(k => (g(b, `[data-${k}]`).onchange = load));
    g(b, '[data-sh]').onchange = () => { if (wb) { rows = rowsOf(wb, g(b, '[data-sh]').value); g(b, '[data-pv]').innerHTML = `<h4 style="margin:12px 0 0">${S.prev} · ${n0(rows.length)} ${C.rows}</h4>${table(rows, 11)}`; } };
    const base = () => file ? T.baseName(file.name) : S.file;
    g(b, '[data-x]').onclick = () => { const out = g(b, '[data-out]'); if (!rows.length) return T.msg(out, C.first, 'bad'); const n = base() + '.xlsx'; const bl = saveWb([[g(b, '[data-sh]').value || 'Sheet1', rows]], n); dlBtn(out, bl, n, `${n0(rows.length)} ${C.rows}`); T.download(bl, n); };
    g(b, '[data-c]').onclick = () => {
      const out = g(b, '[data-out]'); if (!rows.length) return T.msg(out, C.first, 'bad');
      const d = g(b, '[data-d]').value || ';', oe = g(b, '[data-oe]').value;
      const text = rows.map(r => r.map(v => { const s = String(v ?? ''); return /["\n\r]/.test(s) || s.includes(d) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(d)).join('\r\n');
      let bytes;
      if (oe === '1251') { const map = c => { const k = c.charCodeAt(0); if (k < 128) return k; if (k >= 0x410 && k <= 0x44F) return k - 0x350; if (k === 0x401) return 0xA8; if (k === 0x451) return 0xB8; const ex = { 0x2116: 0xB9, 0x2013: 0x96, 0x2014: 0x97, 0xAB: 0xAB, 0xBB: 0xBB, 0xA0: 0xA0 }; return ex[k] || 63; }; bytes = Uint8Array.from([...text].map(map)); }
      else bytes = new TextEncoder().encode((oe === 'bom' ? '\uFEFF' : '') + text);
      const n = base() + '.csv', bl = new Blob([bytes], { type: 'text/csv' }); dlBtn(out, bl, n, `${n0(rows.length)} ${C.rows}`); T.download(bl, n);
    };
  };

  /* ---------- Удалить дубли ---------- */
  TOOL.dedup = pane => {
    const S = pick({
      ru: { t: 'Удалить дубликаты в Excel', l: 'Найдите и уберите повторяющиеся строки: целиком или по выбранным столбцам — например, по ИИН или номеру телефона. Остаётся первая встреченная строка.', by: 'Искать повторы по', all: 'Всей строке', cols: 'Выбранным столбцам', loose: 'Не учитывать регистр и лишние пробелы', res: 'Что сохранить', r1: 'Таблицу без дублей', r2: 'Только повторы — для проверки', go: 'Найти дубли', ok: 'Строк было: {a}. Повторов: <b>{d}</b>. Осталось: {b}.', none: 'Повторов не найдено.', pick: 'Отметьте хотя бы один столбец.', file: 'bez-dubley', file2: 'dubli' },
      kk: { t: 'Excel-дегі қайталанатын жолдарды жою', l: 'Қайталанатын жолдарды тауып, алып тастаңыз: толық немесе таңдалған бағандар бойынша — мысалы, ЖСН немесе телефон нөмірі бойынша. Алғаш кездескен жол қалады.', by: 'Қайталауды іздеу', all: 'Бүкіл жол бойынша', cols: 'Таңдалған бағандар бойынша', loose: 'Регистр мен артық бос орындарды ескермеу', res: 'Нені сақтау', r1: 'Қайталаусыз кесте', r2: 'Тек қайталанғандар — тексеру үшін', go: 'Қайталауды табу', ok: 'Жол болды: {a}. Қайталау: <b>{d}</b>. Қалды: {b}.', none: 'Қайталау табылмады.', pick: 'Кемінде бір бағанды белгілеңіз.', file: 'qaitalausyz', file2: 'qaitalau' },
      en: { t: 'Remove duplicates in Excel', l: 'Find and remove repeated rows: whole rows or by chosen columns — for example, by IIN or phone number. The first row found is kept.', by: 'Look for repeats by', all: 'The whole row', cols: 'Chosen columns', loose: 'Ignore case and extra spaces', res: 'What to save', r1: 'The table without duplicates', r2: 'Only the repeats — for checking', go: 'Find duplicates', ok: 'Rows before: {a}. Repeats: <b>{d}</b>. Left: {b}.', none: 'No repeats found.', pick: 'Tick at least one column.', file: 'no-duplicates', file2: 'duplicates' }
    });
    const b = box(pane, S.t, S.l, `<div data-p></div><div class="tm-row"><div><label class="tm-f">${S.by}</label><select data-by><option value="all">${S.all}</option><option value="cols">${S.cols}</option></select></div><div><label class="tm-f">${S.res}</label><select data-res><option value="1">${S.r1}</option><option value="2">${S.r2}</option></select></div></div>
      <div data-cl style="display:none;margin:6px 0"></div><label class="tm-f"><input type="checkbox" data-loose checked> ${S.loose}</label><label class="tm-f"><input type="checkbox" data-hdr checked> ${C.hdr}</label>
      <div class="tm-btns"><button type="button" class="tm-btn" data-go>${S.go}</button></div><div class="tm-note">${C.priv}</div><div data-out></div>`);
    const st = picker(g(b, '[data-p]'), '', [], s => {
      const w = width(s.rows), h = s.rows[0] || [];
      g(b, '[data-cl]').innerHTML = [...Array(w).keys()].map(i => `<label class="tm-f" style="display:inline-block;margin-right:12px"><input type="checkbox" data-ck="${i}"> ${colName(i)}${String(h[i] || '').trim() ? ' — ' + esc(String(h[i]).slice(0, 30)) : ''}</label>`).join('');
    }, true);
    g(b, '[data-by]').onchange = () => { g(b, '[data-cl]').style.display = g(b, '[data-by]').value === 'cols' ? '' : 'none'; };
    g(b, '[data-go]').onclick = () => {
      const out = g(b, '[data-out]');
      try {
        if (!st.wb) throw new Error(C.first);
        const hdr = g(b, '[data-hdr]').checked, loose = g(b, '[data-loose]').checked, body = hdr ? st.rows.slice(1) : st.rows, head = hdr ? [st.rows[0]] : [];
        let cols = null;
        if (g(b, '[data-by]').value === 'cols') { cols = [...b.querySelectorAll('[data-ck]:checked')].map(x => +x.dataset.ck); if (!cols.length) throw new Error(S.pick); }
        const seen = new Set(), keep = [], dup = [];
        for (const r of body) { const k = (cols || [...Array(r.length).keys()]).map(i => key(r[i], loose)).join('\u0001'); if (seen.has(k)) dup.push(r); else { seen.add(k); keep.push(r); } }
        if (!dup.length) { T.msg(out, '✅ ' + S.none, 'ok'); return; }
        const two = g(b, '[data-res]').value === '2', name = `${st.name}-${two ? S.file2 : S.file}.xlsx`;
        dlBtn(out, saveWb([[st.wb.SheetNames[0], [...head, ...(two ? dup : keep)]]], name), name, S.ok.replace('{a}', n0(body.length)).replace('{d}', n0(dup.length)).replace('{b}', n0(keep.length)));
        out.insertAdjacentHTML('beforeend', table([...head, ...dup], 21));
      } catch (e) { T.fail(out, e); }
    };
  };

  /* ---------- Word: текст и подсчёт ---------- */
  TOOL.wordcount = pane => {
    const S = pick({
      ru: { t: 'Подсчёт слов и текст из Word', l: 'Загрузите .docx или вставьте текст: посчитаем слова, знаки с пробелами и без, абзацы и страницы. Текст из Word можно скачать как .txt.', drop: 'Перетащите .docx или .txt', ph: '…или вставьте текст сюда', w: 'Слов', c: 'Знаков с пробелами', c2: 'Знаков без пробелов', p: 'Абзацев', s: 'Предложений', pg: 'Страниц A4 (≈1 800 знаков)', rd: 'Время чтения', min: 'мин', txt: 'Скачать текст (.txt)', top: 'Частые слова', doc: 'Файлы .doc (старый Word) не читаются — сохраните документ как .docx.' },
      kk: { t: 'Сөз санау және Word-тан мәтін', l: '.docx жүктеңіз немесе мәтінді қойыңыз: сөздерді, бос орынмен және бос орынсыз таңбаларды, абзацтар мен беттерді санаймыз. Word мәтінін .txt ретінде жүктеп алуға болады.', drop: '.docx немесе .txt сүйреңіз', ph: '…немесе мәтінді осында қойыңыз', w: 'Сөз', c: 'Бос орынмен таңба', c2: 'Бос орынсыз таңба', p: 'Абзац', s: 'Сөйлем', pg: 'A4 беттер (≈1 800 таңба)', rd: 'Оқу уақыты', min: 'мин', txt: 'Мәтінді жүктеп алу (.txt)', top: 'Жиі сөздер', doc: '.doc файлдары (ескі Word) оқылмайды — құжатты .docx ретінде сақтаңыз.' },
      en: { t: 'Word count and text from Word', l: 'Upload a .docx or paste text: we count words, characters with and without spaces, paragraphs and pages. The text from Word can be downloaded as .txt.', drop: 'Drop a .docx or .txt file', ph: '…or paste text here', w: 'Words', c: 'Characters with spaces', c2: 'Characters without spaces', p: 'Paragraphs', s: 'Sentences', pg: 'A4 pages (≈1,800 characters)', rd: 'Reading time', min: 'min', txt: 'Download text (.txt)', top: 'Frequent words', doc: '.doc files (old Word) cannot be read — save the document as .docx.' }
    });
    const b = box(pane, S.t, S.l, `<div data-dz></div><textarea data-t rows="6" placeholder="${S.ph}" style="margin-top:8px"></textarea><div data-out></div><div class="tm-note">${C.priv}</div>`);
    let name = 'tekst';
    const stats = () => {
      const t = g(b, '[data-t]').value, out = g(b, '[data-out]');
      if (!t.trim()) { out.innerHTML = ''; return; }
      const words = t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || [], chars = [...t.replace(/\r/g, '')].length, nos = [...t.replace(/\s/g, '')].length;
      const paras = t.split(/\n\s*\n|\n/).filter(x => x.trim()).length, sent = (t.match(/[.!?…]+(\s|$)/g) || []).length || (t.trim() ? 1 : 0);
      const fr = new Map(); words.forEach(w => { const k = w.toLowerCase(); if ([...k].length > 3) fr.set(k, (fr.get(k) || 0) + 1); });
      const top = [...fr].filter(x => x[1] > 1).sort((a, z) => z[1] - a[1]).slice(0, 10);
      const row = (l, v) => `<tr><td>${l}</td><td class="r"><b>${v}</b></td></tr>`;
      out.innerHTML = `<table class="tm-tbl" style="margin-top:10px">${row(S.w, n0(words.length))}${row(S.c, n0(chars))}${row(S.c2, n0(nos))}${row(S.p, n0(paras))}${row(S.s, n0(sent))}${row(S.pg, n0(chars / 1800, 1))}${row(S.rd, '≈ ' + Math.max(1, Math.round(words.length / 180)) + ' ' + S.min)}</table>
        ${top.length ? `<div class="tm-note">${S.top}: ${top.map(([w, n]) => `${esc(w)} (${n})`).join(', ')}</div>` : ''}<div class="tm-btns"><button type="button" class="tm-btn alt" data-dl>⬇ ${S.txt}</button></div>`;
      g(out, '[data-dl]').onclick = () => T.download(new Blob(['\uFEFF' + t], { type: 'text/plain' }), name + '.txt');
    };
    g(b, '[data-t]').addEventListener('input', stats);
    T.drop(g(b, '[data-dz]'), { accept: '.docx,.txt,.md,.doc', label: S.drop, onFiles: async fs => {
      const f = fs[0], out = g(b, '[data-out]');
      try {
        if (/\.doc$/i.test(f.name)) throw new Error(S.doc);
        name = T.baseName(f.name); g(b, '[data-dz] b').textContent = '📎 ' + f.name;
        if (/\.docx$/i.test(f.name)) { await T.load(T.LIB.mammoth); g(b, '[data-t]').value = (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value.replace(/\n{3,}/g, '\n\n').trim(); }
        else g(b, '[data-t]').value = await f.text();
        stats();
      } catch (e) { T.fail(out, e); }
    } });
  };

  T.office = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = '';
    const p = document.createElement('div'); c.appendChild(p);
    (TOOL[opts.only] || TOOL.xlcompare)(p);
  };
})(window.TM);
