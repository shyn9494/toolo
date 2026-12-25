/* toolo — фото и презентации: сжать, изменить размер, сменить формат, фото на документы,
   фото в PowerPoint, презентация из текста. Всё в браузере, файлы не уходят с устройства. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const LG = () => window.TOOLO_LANG || 'ru';
  const L = o => o[LG()] || o.ru;
  const g = (b, s) => b.querySelector(s);
  const HEIC = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
  const ACC = 'image/*,.heic,.heif';
  const W = {
    drop: { ru: 'Перетащите фото сюда', kk: 'Суретті осында сүйреңіз', en: 'Drop photos here' },
    hint: { ru: 'JPG, PNG, WEBP, HEIC · можно несколько', kk: 'JPG, PNG, WEBP, HEIC · бірнешеуін таңдауға болады', en: 'JPG, PNG, WEBP, HEIC · several at once' },
    one: { ru: 'JPG, PNG, WEBP, HEIC', kk: 'JPG, PNG, WEBP, HEIC', en: 'JPG, PNG, WEBP, HEIC' },
    priv: { ru: 'Фото обрабатываются прямо в браузере и никуда не отправляются.', kk: 'Суреттер браузердің өзінде өңделеді, ешқайда жіберілмейді.', en: 'Photos are processed in your browser and never uploaded.' },
    work: { ru: 'Обрабатываю', kk: 'Өңделуде', en: 'Processing' },
    all: { ru: 'Скачать всё (ZIP)', kk: 'Барлығын жүктеу (ZIP)', en: 'Download all (ZIP)' },
    dl: { ru: 'Скачать', kk: 'Жүктеу', en: 'Download' },
    again: { ru: 'Другие фото', kk: 'Басқа суреттер', en: 'Other photos' },
    total: { ru: 'Итого', kk: 'Барлығы', en: 'Total' },
    fmt: { ru: 'Формат', kk: 'Формат', en: 'Format' },
    keep: { ru: 'Как был', kk: 'Бұрынғыдай', en: 'Same as source' },
    q: { ru: 'Качество', kk: 'Сапа', en: 'Quality' },
    bad: { ru: 'Не удалось открыть файл. Если это HEIC с iPhone, попробуйте ещё раз или пришлите как JPG.', kk: 'Файлды ашу мүмкін болмады. iPhone-дағы HEIC болса, қайталап көріңіз немесе JPG ретінде жіберіңіз.', en: 'Could not open the file. If it is an iPhone HEIC, try again or export it as JPG.' }
  };
  const w = k => L(W[k]);

  // ---------- общее: чтение, кодирование, выдача ----------
  const isHeic = f => /\.(heic|heif)$/i.test(f.name) || /heic|heif/i.test(f.type);
  async function decode(file) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) {
      if (!isHeic(file)) {
        const url = URL.createObjectURL(file);
        try { const im = new Image(); im.src = url; await im.decode(); return im; } catch (e2) { throw new Error(w('bad')); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
      }
      await T.load(HEIC);
      const out = await window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.95 });
      return createImageBitmap(Array.isArray(out) ? out[0] : out);
    }
  }
  const dims = im => [im.width || im.naturalWidth, im.height || im.naturalHeight];
  function canvas(im, cw, ch, bg) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(cw)); c.height = Math.max(1, Math.round(ch));
    const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
    x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c;
  }
  // Плавное уменьшение в несколько шагов — меньше «лесенки» на сильном сжатии.
  function scaled(im, cw, ch, bg) {
    let [sw, sh] = dims(im), src = im;
    while (sw / 2 > cw && sh / 2 > ch) { sw = Math.round(sw / 2); sh = Math.round(sh / 2); src = canvas(src, sw, sh); }
    return canvas(src, cw, ch, bg);
  }
  const blobOf = (c, type, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('encode')), type, q));
  const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const extOf = f => { const m = /\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.exec(f.name); const e = m ? m[1].toLowerCase() : 'jpg'; return e === 'jpeg' ? 'jpg' : ['heic', 'heif', 'gif', 'bmp'].includes(e) ? 'jpg' : e; };
  const outName = (f, ext, tag) => T.baseName(f.name) + (tag ? '_' + tag : '') + '.' + ext;
  function box(pane, title, lead) {
    pane.innerHTML = `<div class="tm-box"><h3>${title}</h3><p class="tm-lead">${lead}</p><div data-opt></div><div data-in style="margin-top:12px"></div><div data-out></div><div class="tm-note">🔒 ${w('priv')}</div></div>`;
    return { opt: g(pane, '[data-opt]'), inp: g(pane, '[data-in]'), out: g(pane, '[data-out]') };
  }
  function results(out, items, reset) {
    const before = items.reduce((s, i) => s + i.src.size, 0), after = items.reduce((s, i) => s + i.blob.size, 0);
    out.innerHTML = `<div class="tm-res" style="display:grid;gap:8px;margin-top:12px">${items.map((it, i) => `<div style="display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:8px">
      <img src="${it.url}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px;flex:none">
      <div style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-notr>${esc(it.name)}</b>
      <span class="tm-note" style="margin:0">${it.w}×${it.h} px · ${T.bytes(it.src.size)} → <b>${T.bytes(it.blob.size)}</b>${it.src.size ? ` (${Math.round((it.blob.size / it.src.size - 1) * 100)}%)` : ''}</span></div>
      <button type="button" class="tm-btn sm" data-i="${i}">${w('dl')}</button></div>`).join('')}</div>
      <div class="tm-btns">${items.length > 1 ? `<button type="button" class="tm-btn" data-zip>${w('all')}</button>` : ''}<button type="button" class="tm-btn alt" data-re>${w('again')}</button></div>
      ${items.length > 1 ? `<div class="tm-note">${w('total')}: ${T.bytes(before)} → ${T.bytes(after)}</div>` : ''}`;
    out.onclick = async e => {
      const b = e.target.closest('[data-i]'); if (b) { const it = items[+b.dataset.i]; return T.download(it.blob, it.name); }
      if (e.target.closest('[data-zip]')) { const Z = await T.zip(), z = new Z(), used = {}; items.forEach(it => { let n = it.name; while (used[n]) n = n.replace(/(\.\w+)$/, '_1$1'); used[n] = 1; z.file(n, it.blob); }); T.download(await z.generateAsync({ type: 'blob' }), 'toolo-photos.zip'); }
      if (e.target.closest('[data-re]')) reset();
    };
  }
  // Пакетная обработка: fn(file) → {blob, w, h, name}
  function batch(z, fn) {
    const start = () => {
      z.out.innerHTML = ''; z.inp.style.display = '';
      T.drop(z.inp, { label: w('drop'), hint: w('hint'), accept: ACC, multiple: true, onFiles: async files => {
        z.inp.style.display = 'none'; const items = [];
        try {
          for (let i = 0; i < files.length; i++) {
            T.progress(z.out, `${w('work')} ${i + 1} / ${files.length}…`, (i / files.length) * 100);
            const r = await fn(files[i]); r.src = files[i]; r.url = URL.createObjectURL(r.blob); items.push(r);
          }
          results(z.out, items, start);
        } catch (e) { T.fail(z.out, e); z.inp.style.display = ''; }
      } });
    };
    start();
  }
  const sel = (k, label, opts, val) => `<div><label class="tm-f" for="im-${k}">${label}</label><select id="im-${k}" data-o="${k}">${opts.map(([v, t]) => `<option value="${v}"${v == val ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  const num = (k, label, val, ph) => `<div><label class="tm-f" for="im-${k}">${label}</label><input id="im-${k}" data-o="${k}" type="number" inputmode="numeric" min="0" value="${val}" placeholder="${ph || ''}"></div>`;
  const opt = (root, k) => { const e = g(root, `[data-o="${k}"]`); return e ? (e.type === 'checkbox' ? e.checked : e.value) : null; };
  const range = (k, label, val, min, max) => `<div><label class="tm-f" for="im-${k}">${label}: <b data-v="${k}">${val}</b></label><input id="im-${k}" data-o="${k}" type="range" min="${min}" max="${max}" value="${val}" oninput="this.previousElementSibling.querySelector('b').textContent=this.value"></div>`;

  const TOOL = {};

  // ---------- 1. Сжать фото ----------
  TOOL.compress = pane => {
    const z = box(pane, L({ ru: 'Сжать фото', kk: 'Суретті сығу', en: 'Compress photos' }), L({ ru: 'Уменьшите вес фото для eGov, почты, мессенджеров и сайтов. Можно задать предел, например «не больше 1 МБ».', kk: 'eGov, пошта, мессенджер және сайттар үшін сурет көлемін азайтыңыз. Шекті қоюға болады, мысалы «1 МБ-тан аспасын».', en: 'Make photos lighter for eGov, email, messengers and websites. You can set a limit such as “no more than 1 MB”.' }));
    z.opt.innerHTML = `<div class="tm-row">${sel('limit', L({ ru: 'Не больше', kk: 'Аспасын', en: 'No more than' }), [['0', L({ ru: 'Без предела', kk: 'Шектеусіз', en: 'No limit' })], ['100', '100 КБ'], ['200', '200 КБ'], ['500', '500 КБ'], ['1024', '1 МБ'], ['2048', '2 МБ'], ['5120', '5 МБ']], '0')}
      ${sel('side', L({ ru: 'Длинная сторона', kk: 'Ұзын жағы', en: 'Longest side' }), [['0', L({ ru: 'Как есть', kk: 'Сол күйі', en: 'Keep' })], ['3840', '3840 px'], ['2560', '2560 px'], ['1920', '1920 px'], ['1280', '1280 px'], ['1024', '1024 px'], ['800', '800 px']], '1920')}
      ${sel('fmt', w('fmt'), [['jpg', 'JPG'], ['webp', 'WEBP']], 'jpg')}
      ${range('q', w('q') + ' (%)', 75, 20, 95)}</div>`;
    batch(z, async f => {
      const im = await decode(f); let [iw, ih] = dims(im);
      const side = +opt(z.opt, 'side'), lim = +opt(z.opt, 'limit') * 1024, fmt = opt(z.opt, 'fmt'), mime = MIME[fmt];
      let k = side && Math.max(iw, ih) > side ? side / Math.max(iw, ih) : 1;
      let c = scaled(im, iw * k, ih * k, fmt === 'jpg' ? '#fff' : null), q = +opt(z.opt, 'q') / 100, b = await blobOf(c, mime, q);
      if (lim && b.size > lim) {
        for (let tries = 0; tries < 8 && b.size > lim; tries++) {
          let lo = 0.3, hi = q, best = null;
          for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2, t = await blobOf(c, mime, m); if (t.size <= lim) { best = t; lo = m; } else hi = m; }
          if (best) { b = best; break; }
          k *= 0.8; c = scaled(im, iw * k, ih * k, fmt === 'jpg' ? '#fff' : null); b = await blobOf(c, mime, q);
        }
      }
      return { blob: b, w: c.width, h: c.height, name: outName(f, fmt) };
    });
  };

  // ---------- 2. Изменить размер ----------
  TOOL.resize = pane => {
    const z = box(pane, L({ ru: 'Изменить размер фото', kk: 'Сурет өлшемін өзгерту', en: 'Resize photos' }), L({ ru: 'Задайте ширину, высоту или процент. Пропорции сохраняются, если не снять галочку.', kk: 'Ені, биіктігін немесе пайызын көрсетіңіз. Белгіні алмасаңыз, пропорция сақталады.', en: 'Set the width, height or a percentage. Proportions are kept unless you untick the box.' }));
    z.opt.innerHTML = `<div class="tm-chips" data-mode style="margin-bottom:6px"><button type="button" data-m="px" class="on">${L({ ru: 'В пикселях', kk: 'Пиксельмен', en: 'Pixels' })}</button><button type="button" data-m="pc">${L({ ru: 'В процентах', kk: 'Пайызбен', en: 'Percent' })}</button></div>
      <div class="tm-row" data-px>${num('w', L({ ru: 'Ширина, px', kk: 'Ені, px', en: 'Width, px' }), '1280')}${num('h', L({ ru: 'Высота, px', kk: 'Биіктігі, px', en: 'Height, px' }), '', L({ ru: 'авто', kk: 'авто', en: 'auto' }))}</div>
      <div class="tm-row" data-pc hidden>${num('pc', L({ ru: 'Процент от исходного', kk: 'Бастапқыдан пайыз', en: 'Percent of original' }), '50')}</div>
      <label class="tm-chk"><input type="checkbox" data-o="ratio" checked> ${L({ ru: 'Сохранять пропорции', kk: 'Пропорцияны сақтау', en: 'Keep proportions' })}</label>
      <div class="tm-row">${sel('fmt', w('fmt'), [['keep', w('keep')], ['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WEBP']], 'keep')}</div>`;
    let mode = 'px';
    g(z.opt, '[data-mode]').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; T.qa('[data-m]', z.opt).forEach(x => x.classList.toggle('on', x === b)); g(z.opt, '[data-px]').hidden = mode !== 'px'; g(z.opt, '[data-pc]').hidden = mode !== 'pc'; };
    batch(z, async f => {
      const im = await decode(f), [iw, ih] = dims(im); let cw, ch;
      if (mode === 'pc') { const p = Math.max(1, Math.min(400, +opt(z.opt, 'pc') || 100)) / 100; cw = iw * p; ch = ih * p; }
      else {
        const tw = +opt(z.opt, 'w') || 0, th = +opt(z.opt, 'h') || 0, keep = opt(z.opt, 'ratio');
        if (!tw && !th) { cw = iw; ch = ih; }
        else if (!keep) { cw = tw || iw; ch = th || ih; }
        else { const k = Math.min(tw ? tw / iw : Infinity, th ? th / ih : Infinity); cw = iw * k; ch = ih * k; }
      }
      if (cw * ch > 6e7) throw new Error(L({ ru: 'Слишком большой размер: до 60 мегапикселей.', kk: 'Өлшемі тым үлкен: 60 мегапиксельге дейін.', en: 'Too large: up to 60 megapixels.' }));
      const fmt = opt(z.opt, 'fmt') === 'keep' ? extOf(f) : opt(z.opt, 'fmt');
      const c = cw < iw ? scaled(im, cw, ch, fmt === 'jpg' ? '#fff' : null) : canvas(im, cw, ch, fmt === 'jpg' ? '#fff' : null);
      return { blob: await blobOf(c, MIME[fmt], 0.9), w: c.width, h: c.height, name: outName(f, fmt, c.width + 'x' + c.height) };
    });
  };

  // ---------- 3. Сменить формат ----------
  TOOL.convert = pane => {
    const z = box(pane, L({ ru: 'Конвертер фото: HEIC, JPG, PNG, WEBP', kk: 'Сурет түрлендіргіш: HEIC, JPG, PNG, WEBP', en: 'Photo converter: HEIC, JPG, PNG, WEBP' }), L({ ru: 'Фото с iPhone (HEIC) в JPG, WEBP в JPG, PNG в JPG и обратно. Прозрачный фон в JPG станет белым.', kk: 'iPhone суреттерін (HEIC) JPG-ге, WEBP-ті JPG-ге, PNG-ді JPG-ге және керісінше. JPG-де мөлдір фон ақ болады.', en: 'iPhone photos (HEIC) to JPG, WEBP to JPG, PNG to JPG and back. Transparent areas turn white in JPG.' }));
    z.opt.innerHTML = `<div class="tm-row">${sel('fmt', L({ ru: 'Сохранить как', kk: 'Былай сақтау', en: 'Save as' }), [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WEBP']], 'jpg')}${range('q', w('q') + ' (%)', 90, 40, 100)}</div>`;
    batch(z, async f => {
      const im = await decode(f), [iw, ih] = dims(im), fmt = opt(z.opt, 'fmt');
      const c = canvas(im, iw, ih, fmt === 'jpg' ? '#fff' : null);
      return { blob: await blobOf(c, MIME[fmt], +opt(z.opt, 'q') / 100), w: iw, h: ih, name: outName(f, fmt) };
    });
  };

  // ---------- 4. Фото на документы ----------
  const SIZES = [
    { id: '3x4', w: 30, h: 40, t: { ru: '3×4 см — документы, работа, учёба', kk: '3×4 см — құжаттар, жұмыс, оқу', en: '3×4 cm — documents, work, study' } },
    { id: '35x45', w: 35, h: 45, t: { ru: '3,5×4,5 см — виза, паспорт многих стран', kk: '3,5×4,5 см — виза, көп елдердің төлқұжаты', en: '3.5×4.5 cm — visas, many passports' } },
    { id: 'us', w: 51, h: 51, t: { ru: '5×5 см (2×2 дюйма) — виза США', kk: '5×5 см (2×2 дюйм) — АҚШ визасы', en: '5×5 cm (2×2 in) — US visa' } },
    { id: '4x6', w: 40, h: 60, t: { ru: '4×6 см — личное дело, военкомат', kk: '4×6 см — жеке іс, әскери комиссариат', en: '4×6 cm — personal files, military' } },
    { id: '9x12', w: 90, h: 120, t: { ru: '9×12 см — портрет, доска почёта', kk: '9×12 см — портрет', en: '9×12 cm — portrait' } }
  ];
  TOOL.doc = pane => {
    pane.innerHTML = `<div class="tm-box"><h3>${L({ ru: 'Фото на документы', kk: 'Құжатқа сурет', en: 'ID photo maker' })}</h3>
      <p class="tm-lead">${L({ ru: 'Обрежьте фото под нужный размер и получите лист А4 для печати с несколькими копиями и линиями отреза.', kk: 'Суретті қажетті өлшемге қиып, бірнеше данасы мен кесу сызықтары бар А4 парағын алыңыз.', en: 'Crop a photo to the size you need and get an A4 sheet with several copies and cut lines.' })}</p>
      <div class="tm-row">${sel('sz', L({ ru: 'Размер', kk: 'Өлшем', en: 'Size' }), SIZES.map(s => [s.id, L(s.t)]), '3x4')}${sel('n', L({ ru: 'Копий на листе', kk: 'Парақтағы даналар', en: 'Copies per sheet' }), [['0', L({ ru: 'Сколько поместится', kk: 'Сыйғанынша', en: 'As many as fit' })], ['2', '2'], ['4', '4'], ['6', '6'], ['8', '8']], '0')}</div>
      <div data-in style="margin-top:12px"></div><div data-ed hidden>
        <div style="position:relative;max-width:340px;margin:12px auto 0;touch-action:none;user-select:none" data-st>
          <canvas data-cv style="width:100%;display:block;border-radius:10px;background:#e5e7eb;cursor:grab"></canvas>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><ellipse cx="50" cy="44" rx="23" ry="30" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="2 2"/><line x1="0" y1="14" x2="100" y2="14" stroke="#fff" stroke-width=".3" stroke-dasharray="1.5 1.5"/></svg>
        </div>
        <div class="tm-note" style="text-align:center">${L({ ru: 'Двигайте фото пальцем или мышью. Лицо — внутри овала, макушка — у верхней линии.', kk: 'Суретті саусақпен не тінтуірмен жылжытыңыз. Бет — сопақ ішінде, төбесі — жоғарғы сызықта.', en: 'Drag the photo. Keep the face inside the oval and the top of the head near the upper line.' })}</div>
        ${range('zm', L({ ru: 'Масштаб', kk: 'Масштаб', en: 'Zoom' }), 100, 100, 400)}${range('rt', L({ ru: 'Наклон, °', kk: 'Еңкіш, °', en: 'Tilt, °' }), 0, -15, 15)}
        <label class="tm-chk"><input type="checkbox" data-o="bw"> ${L({ ru: 'Чёрно-белое', kk: 'Ақ-қара', en: 'Black and white' })}</label>
        <div class="tm-btns"><button type="button" class="tm-btn" data-a4>${L({ ru: 'Лист А4 (PDF)', kk: 'А4 парағы (PDF)', en: 'A4 sheet (PDF)' })}</button><button type="button" class="tm-btn alt" data-a4j>${L({ ru: 'Лист А4 (JPG)', kk: 'А4 парағы (JPG)', en: 'A4 sheet (JPG)' })}</button><button type="button" class="tm-btn alt" data-one>${L({ ru: 'Одно фото (JPG)', kk: 'Бір сурет (JPG)', en: 'Single photo (JPG)' })}</button><button type="button" class="tm-btn alt" data-re>${w('again')}</button></div>
        <div class="tm-note">${L({ ru: 'Печатайте в масштабе 100% («Фактический размер»), иначе размер изменится. Требования к фото (фон, очки, улыбка) уточняйте там, куда сдаёте.', kk: '100% масштабта («Нақты өлшем») басып шығарыңыз, әйтпесе өлшем өзгереді. Суретке қойылатын талаптарды (фон, көзілдірік) тапсыратын жерден нақтылаңыз.', en: 'Print at 100% (“Actual size”) or the size will change. Check the photo rules (background, glasses) with whoever you submit it to.' })}</div>
      </div><div data-out></div><div class="tm-note">🔒 ${w('priv')}</div></div>`;
    const inp = g(pane, '[data-in]'), ed = g(pane, '[data-ed]'), cv = g(pane, '[data-cv]'), out = g(pane, '[data-out]');
    let im = null, iw = 0, ih = 0, ox = 0, oy = 0;
    const size = () => SIZES.find(s => s.id === opt(pane, 'sz'));
    // Кадр: пропорции размера, рисуем фото с масштабом и сдвигом. Возвращает канвас нужного размера в пикселях.
    function render(target, pw) {
      const s = size(), ph = pw * s.h / s.w, x = target.getContext('2d');
      target.width = Math.round(pw); target.height = Math.round(ph);
      const zm = +opt(pane, 'zm') / 100, rt = +opt(pane, 'rt') * Math.PI / 180;
      const base = Math.max(pw / iw, ph / ih) * zm;
      x.fillStyle = '#fff'; x.fillRect(0, 0, pw, ph);
      x.save(); x.translate(pw / 2 + ox * pw, ph / 2 + oy * ph); x.rotate(rt); x.scale(base, base);
      if (opt(pane, 'bw')) x.filter = 'grayscale(1)';
      x.imageSmoothingQuality = 'high'; x.drawImage(im, -iw / 2, -ih / 2); x.restore();
      return target;
    }
    const draw = () => im && render(cv, 680);
    const mm2px = (mm, dpi = 300) => Math.round(mm / 25.4 * dpi);
    function sheet() {
      const s = size(), A4 = [mm2px(210), mm2px(297)], gap = mm2px(3), mar = mm2px(8);
      const one = render(document.createElement('canvas'), mm2px(s.w));
      const pw = one.width, ph = one.height;
      const cols = Math.max(1, Math.floor((A4[0] - 2 * mar + gap) / (pw + gap))), rows = Math.max(1, Math.floor((A4[1] - 2 * mar + gap) / (ph + gap)));
      let n = +opt(pane, 'n') || cols * rows; n = Math.min(n, cols * rows);
      const c = document.createElement('canvas'); c.width = A4[0]; c.height = A4[1]; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#9ca3af'; x.lineWidth = 2;
      for (let i = 0; i < n; i++) {
        const cx = mar + (i % cols) * (pw + gap), cy = mar + Math.floor(i / cols) * (ph + gap);
        x.drawImage(one, cx, cy); x.setLineDash([12, 10]); x.strokeRect(cx - 1, cy - 1, pw + 2, ph + 2); x.setLineDash([]);
      }
      x.fillStyle = '#9ca3af'; x.font = '28px sans-serif'; x.fillText(`${s.w / 10}×${s.h / 10} cm · toolo-kz.pages.dev`, mar, A4[1] - mar / 2);
      return { c, one };
    }
    const start = () => { ed.hidden = true; out.innerHTML = ''; inp.style.display = ''; T.drop(inp, { label: w('drop'), hint: w('one'), accept: ACC, onFiles: async ([f]) => { try { T.progress(out, w('work') + '…', 30); im = await decode(f); [iw, ih] = dims(im); ox = oy = 0; out.innerHTML = ''; inp.style.display = 'none'; ed.hidden = false; g(pane, '[data-o="zm"]').value = 100; g(pane, '[data-o="rt"]').value = 0; T.qa('[data-v]', pane).forEach(b => { b.textContent = g(pane, `[data-o="${b.dataset.v}"]`).value; }); draw(); } catch (e) { T.fail(out, e); } } }); };
    pane.addEventListener('input', e => { if (e.target.dataset.o) draw(); });
    pane.addEventListener('change', e => { if (e.target.dataset.o) draw(); });
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ox, oy }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', e => { if (!drag) return; const r = cv.getBoundingClientRect(); ox = drag.ox + (e.clientX - drag.x) / r.width; oy = drag.oy + (e.clientY - drag.y) / r.height; draw(); });
    const up = () => { drag = null; cv.style.cursor = 'grab'; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    pane.addEventListener('click', async e => {
      try {
        if (e.target.closest('[data-re]')) return start();
        if (e.target.closest('[data-one]')) { const s = size(); const c = render(document.createElement('canvas'), mm2px(s.w, 600)); return T.download(await blobOf(c, 'image/jpeg', 0.95), `photo_${s.id}.jpg`); }
        if (e.target.closest('[data-a4j]')) return T.download(await blobOf(sheet().c, 'image/jpeg', 0.95), `photo_${size().id}_A4.jpg`);
        if (e.target.closest('[data-a4]')) {
          T.progress(out, w('work') + '…', 50);
          const P = await T.pdflib(), doc = await P.PDFDocument.create(), pg = doc.addPage([595.28, 841.89]);
          const jpg = await doc.embedJpg(await (await blobOf(sheet().c, 'image/jpeg', 0.95)).arrayBuffer());
          pg.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
          out.innerHTML = ''; return T.download(new Blob([await doc.save()], { type: 'application/pdf' }), `photo_${size().id}_A4.pdf`);
        }
      } catch (er) { T.fail(out, er); }
    });
    start();
  };

  // ---------- 5. Фото в PowerPoint ----------
  const SLIDE = { '16x9': [13.333, 7.5, 'LAYOUT_WIDE'], '4x3': [10, 7.5, 'LAYOUT_4x3'] };
  TOOL.topptx = pane => {
    const z = box(pane, L({ ru: 'Фото в PowerPoint', kk: 'Суреттерді PowerPoint-ке', en: 'Photos to PowerPoint' }), L({ ru: 'Каждое фото станет отдельным слайдом. Удобно для фотоотчёта, портфолио или показа на экране.', kk: 'Әр сурет жеке слайд болады. Фотоесеп, портфолио немесе экранда көрсету үшін ыңғайлы.', en: 'Each photo becomes its own slide. Handy for photo reports, portfolios or showing on a screen.' }));
    z.opt.innerHTML = `<div class="tm-row">${sel('ar', L({ ru: 'Формат слайда', kk: 'Слайд форматы', en: 'Slide shape' }), [['16x9', '16:9'], ['4x3', '4:3']], '16x9')}${sel('fit', L({ ru: 'Как разместить', kk: 'Қалай орналастыру', en: 'Placement' }), [['fit', L({ ru: 'Целиком, с полями', kk: 'Толық, жиектерімен', en: 'Whole, with margins' })], ['fill', L({ ru: 'На весь слайд', kk: 'Бүкіл слайдқа', en: 'Fill the slide' })]], 'fit')}
      ${sel('bg', L({ ru: 'Фон', kk: 'Фон', en: 'Background' }), [['FFFFFF', L({ ru: 'Белый', kk: 'Ақ', en: 'White' })], ['111827', L({ ru: 'Тёмный', kk: 'Қара', en: 'Dark' })]], 'FFFFFF')}</div>
      <label class="tm-chk"><input type="checkbox" data-o="cap"> ${L({ ru: 'Подписать слайды именем файла', kk: 'Слайдтарға файл атауын жазу', en: 'Caption slides with the file name' })}</label>`;
    const start = () => {
      z.out.innerHTML = ''; z.inp.style.display = '';
      T.drop(z.inp, { label: w('drop'), hint: w('hint'), accept: ACC, multiple: true, onFiles: async files => {
        z.inp.style.display = 'none';
        try {
          await T.load(T.LIB.pptx); const [SW, SH, lay] = SLIDE[opt(z.opt, 'ar')], fill = opt(z.opt, 'fit') === 'fill', bg = opt(z.opt, 'bg'), cap = opt(z.opt, 'cap');
          const p = new window.PptxGenJS(); p.layout = lay;
          files.sort((a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true }));
          for (let i = 0; i < files.length; i++) {
            T.progress(z.out, `${w('work')} ${i + 1} / ${files.length}…`, (i / files.length) * 100);
            const im = await decode(files[i]); let [iw, ih] = dims(im); const k = Math.min(1, 2400 / Math.max(iw, ih));
            const c = scaled(im, iw * k, ih * k, '#fff'); const data = c.toDataURL('image/jpeg', 0.85);
            const s = p.addSlide(); s.background = { color: bg };
            const m = fill ? 0 : 0.35, capH = cap ? 0.5 : 0, aw = SW - 2 * m, ah = SH - 2 * m - capH;
            const sc = fill ? Math.max(SW / c.width, SH / c.height) : Math.min(aw / c.width, ah / c.height);
            const dw = c.width * sc, dh = c.height * sc;
            if (fill) s.addImage({ data, x: 0, y: 0, w: SW, h: SH, sizing: { type: 'cover', w: SW, h: SH } });
            else s.addImage({ data, x: (SW - dw) / 2, y: m + (ah - dh) / 2, w: dw, h: dh });
            if (cap) s.addText(T.baseName(files[i].name), { x: 0.3, y: SH - 0.6, w: SW - 0.6, h: 0.45, fontSize: 14, color: bg === 'FFFFFF' ? '374151' : 'E5E7EB', align: 'center', fontFace: 'Arial' });
          }
          T.progress(z.out, w('work') + '…', 95);
          const blob = await p.write({ outputType: 'blob' });
          z.out.innerHTML = `<div class="tm-msg ok">${L({ ru: 'Готово', kk: 'Дайын', en: 'Done' })}: ${files.length} ${L({ ru: 'слайдов', kk: 'слайд', en: 'slides' })} · ${T.bytes(blob.size)}</div><div class="tm-btns"><button type="button" class="tm-btn" data-d>${w('dl')} .pptx</button><button type="button" class="tm-btn alt" data-re>${w('again')}</button></div>`;
          z.out.onclick = e => { if (e.target.closest('[data-d]')) T.download(blob, 'toolo-photos.pptx'); if (e.target.closest('[data-re]')) start(); };
          T.download(blob, 'toolo-photos.pptx');
        } catch (e) { T.fail(z.out, e); z.inp.style.display = ''; }
      } });
    };
    start();
  };

  // ---------- 6. Презентация из текста ----------
  const THEMES = {
    light: { t: { ru: 'Светлая', kk: 'Ашық', en: 'Light' }, bg: 'FFFFFF', fg: '111827', ac: '1D4ED8', mu: '4B5563' },
    dark: { t: { ru: 'Тёмная', kk: 'Қараңғы', en: 'Dark' }, bg: '0F172A', fg: 'F8FAFC', ac: '38BDF8', mu: 'CBD5E1' },
    steppe: { t: { ru: 'Степь', kk: 'Дала', en: 'Steppe' }, bg: '00AFCA', fg: 'FFFFFF', ac: 'FEC50C', mu: 'E0F7FB' },
    warm: { t: { ru: 'Тёплая', kk: 'Жылы', en: 'Warm' }, bg: 'FFF7ED', fg: '431407', ac: 'C2410C', mu: '7C2D12' }
  };
  const SAMPLE = { ru: '# Итоги 2026 года\nОтдел продаж · январь 2027\n\n# Главное\n- Выручка выросла на 18%\n- Открыли филиал в Шымкенте\n- 120 новых клиентов\n\n# Планы на 2027\n- Запустить онлайн-заказы\n- Обучить команду\n- Выйти на рынок Узбекистана\n\n# Спасибо!\nВопросы?', kk: '# 2026 жылдың қорытындысы\nСату бөлімі · 2027 жылғы қаңтар\n\n# Басты нәтижелер\n- Түсім 18%-ға өсті\n- Шымкентте филиал аштық\n- 120 жаңа клиент\n\n# 2027 жылғы жоспар\n- Онлайн тапсырыстарды іске қосу\n- Команданы оқыту\n\n# Рақмет!\nСұрақтар?', en: '# 2026 results\nSales team · January 2027\n\n# Highlights\n- Revenue up 18%\n- New branch in Shymkent\n- 120 new clients\n\n# Plans for 2027\n- Launch online orders\n- Train the team\n\n# Thank you!\nQuestions?' };
  function parse(src) {
    const slides = []; let cur = null;
    String(src).split(/\r?\n/).forEach(raw => {
      const l = raw.trim(); if (!l) return;
      if (/^#\s*/.test(l)) { cur = { title: l.replace(/^#+\s*/, ''), items: [] }; slides.push(cur); return; }
      if (!cur) { cur = { title: '', items: [] }; slides.push(cur); }
      cur.items.push(/^[-•*]\s+/.test(l) ? { b: 1, t: l.replace(/^[-•*]\s+/, '') } : { t: l });
    });
    return slides.slice(0, 60);
  }
  TOOL.slides = pane => {
    pane.innerHTML = `<div class="tm-box"><h3>${L({ ru: 'Презентация из текста', kk: 'Мәтіннен презентация', en: 'Presentation from text' })}</h3>
      <p class="tm-lead">${L({ ru: 'Напишите план: строка с «#» — заголовок нового слайда, «-» — пункт списка. Получите готовый файл PowerPoint.', kk: 'Жоспар жазыңыз: «#» белгісі бар жол — жаңа слайд тақырыбы, «-» — тізім тармағы. Дайын PowerPoint файлын аласыз.', en: 'Write an outline: a line starting with “#” is a new slide title, “-” is a bullet. Get a ready PowerPoint file.' })}</p>
      <label class="tm-f" for="im-src">${L({ ru: 'Текст презентации', kk: 'Презентация мәтіні', en: 'Presentation text' })}</label><textarea id="im-src" data-src rows="12" style="font-family:ui-monospace,monospace;font-size:14px">${esc(L(SAMPLE))}</textarea>
      <div class="tm-row">${sel('th', L({ ru: 'Оформление', kk: 'Безендіру', en: 'Theme' }), Object.entries(THEMES).map(([k, v]) => [k, L(v.t)]), 'light')}${sel('ar', L({ ru: 'Формат слайда', kk: 'Слайд форматы', en: 'Slide shape' }), [['16x9', '16:9'], ['4x3', '4:3']], '16x9')}</div>
      <div class="tm-btns"><button type="button" class="tm-btn" data-go>${w('dl')} .pptx</button></div>
      <div data-out></div><div class="tm-f" style="font-weight:700;color:var(--ink);margin-top:14px">${L({ ru: 'Слайды', kk: 'Слайдтар', en: 'Slides' })}</div>
      <div data-pv style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px"></div><div class="tm-note">🔒 ${w('priv')}</div></div>`;
    const src = g(pane, '[data-src]'), pv = g(pane, '[data-pv]'), out = g(pane, '[data-out]');
    const draw = () => {
      const th = THEMES[opt(pane, 'th')], ar = opt(pane, 'ar') === '4x3' ? '4/3' : '16/9';
      pv.innerHTML = parse(src.value).map((s, i) => `<div data-notr style="aspect-ratio:${ar};background:#${th.bg};color:#${th.fg};border:1px solid var(--line);border-radius:10px;padding:8% 7%;overflow:hidden;font:11px/1.35 Arial,sans-serif;display:flex;flex-direction:column;${i === 0 ? 'justify-content:center;text-align:center' : ''}">
        <div style="font-weight:700;font-size:${i === 0 ? 17 : 14}px;color:#${i === 0 ? th.fg : th.ac};margin-bottom:6px">${esc(s.title)}</div>
        ${i === 0 ? '' : `<div style="height:2px;width:30%;background:#${th.ac};margin-bottom:6px"></div>`}
        ${s.items.map(it => `<div style="color:#${i === 0 ? th.mu : th.fg};margin:2px 0">${it.b ? `<span style="color:#${th.ac}">■</span> ` : ''}${esc(it.t)}</div>`).join('')}</div>`).join('');
    };
    pane.addEventListener('input', draw); pane.addEventListener('change', draw);
    g(pane, '[data-go]').onclick = async () => {
      try {
        const sl = parse(src.value); if (!sl.length) return T.msg(out, L({ ru: 'Добавьте хотя бы один заголовок со знаком #.', kk: '# белгісімен кемінде бір тақырып қосыңыз.', en: 'Add at least one title starting with #.' }), 'bad');
        T.progress(out, w('work') + '…', 40); await T.load(T.LIB.pptx);
        const th = THEMES[opt(pane, 'th')], [SW, SH, lay] = SLIDE[opt(pane, 'ar')], p = new window.PptxGenJS(); p.layout = lay;
        sl.forEach((s, i) => {
          const d = p.addSlide(); d.background = { color: th.bg };
          if (i === 0) {
            d.addText(s.title, { x: 0.7, y: SH * 0.3, w: SW - 1.4, h: 1.4, fontSize: 40, bold: true, color: th.fg, align: 'center', fontFace: 'Arial' });
            d.addShape(p.ShapeType.rect, { x: SW / 2 - 0.8, y: SH * 0.3 + 1.5, w: 1.6, h: 0.06, fill: { color: th.ac }, line: { color: th.ac } });
            if (s.items.length) d.addText(s.items.map(x => x.t).join('\n'), { x: 0.7, y: SH * 0.3 + 1.7, w: SW - 1.4, h: 1.4, fontSize: 20, color: th.mu, align: 'center', fontFace: 'Arial' });
          } else {
            d.addText(s.title, { x: 0.6, y: 0.4, w: SW - 1.2, h: 0.9, fontSize: 30, bold: true, color: th.ac, fontFace: 'Arial' });
            d.addShape(p.ShapeType.rect, { x: 0.6, y: 1.3, w: 2.2, h: 0.05, fill: { color: th.ac }, line: { color: th.ac } });
            if (s.items.length) d.addText(s.items.map(it => ({ text: it.t, options: it.b ? { bullet: { code: '25A0' }, breakLine: true } : { breakLine: true } })), { x: 0.6, y: 1.6, w: SW - 1.2, h: SH - 2.2, fontSize: 22, color: th.fg, valign: 'top', paraSpaceAfter: 8, fontFace: 'Arial' });
            d.addText(String(i + 1), { x: SW - 1, y: SH - 0.55, w: 0.6, h: 0.35, fontSize: 11, color: th.mu, align: 'right' });
          }
        });
        const blob = await p.write({ outputType: 'blob' }); out.innerHTML = `<div class="tm-msg ok">${L({ ru: 'Готово', kk: 'Дайын', en: 'Done' })}: ${sl.length} ${L({ ru: 'слайдов', kk: 'слайд', en: 'slides' })}.</div>`;
        T.download(blob, (sl[0].title || 'presentation').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 50) + '.pptx');
      } catch (e) { T.fail(out, e); }
    };
    draw();
  };

  T.IMG_TOOLS = TOOL;
  T.img = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = ''; const pane = document.createElement('div'); c.appendChild(pane);
    (TOOL[opts.only] || TOOL.compress)(pane);
  };
})(window.TM);
