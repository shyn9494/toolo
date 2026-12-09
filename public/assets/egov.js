// Общий модуль госреестров toolo (data.egov.kz через /api/egov)
// Данные показываются без изменений, со ссылкой на источник, версией и датой обновления.

// Только отображение: даты в виде ДД.ММ.ГГГГ (сами данные портала не меняются).
function tFmtVal(f, v) {
  if (v == null) return v;
  const s = String(v).trim(), lbl = (f.label || '').toLowerCase();
  // «5/5/2026 12:00:00 AM» → 05.05.2026
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(\s+\d{1,2}:\d{2}:\d{2}\s*[AP]M)?$/i);
  if (m) return m[2].padStart(2, '0') + '.' + m[1].padStart(2, '0') + '.' + m[3];
  // «1997-12-04» / «1997-12-04+06:00» → 04.12.1997
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})([T+ ].*)?$/);
  if (m) return m[3] + '.' + m[2] + '.' + m[1];
  // дата как число Excel (36236) в поле «дата …»
  if (/^\d{5}$/.test(s) && lbl.includes('дата')) {
    const n = +s;
    if (n > 10000 && n < 60000) {
      const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
      return String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
    }
  }
  // сумма в тенге
  if (/^-?\d{4,}(\.\d+)?$/.test(s) && lbl.includes('тенге')) {
    return Number(s).toLocaleString('ru-RU') + ' ₸';
  }
  return v;
}

function tEsc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Портал data.egov.kz иногда долго отвечает на первый запрос — ждём дольше и пробуем ещё раз.
async function tgetJSON(url, ms = 25000, tries = 2) {
  for (let i = 0; i < tries; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(url, { signal: c.signal });
      clearTimeout(t);
      const j = await r.json();
      if (j && j.error === 'fetch_failed' && i < tries - 1) continue;
      return j;
    } catch (e) { clearTimeout(t); }
  }
  return null;
}

function tFmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function tSourceNote(data, ds) {
  const link = `<a href="https://data.egov.kz/datasets/view?index=${encodeURIComponent(ds)}" target="_blank" rel="noopener">data.egov.kz</a>`;
  if (!data || !data.version) return `<div class="note">Источник: ${link}.</div>`;
  const parts = [`Источник: ${link}`];
  if (data.title) parts.push(`«${tEsc(data.title)}»`);
  if (data.owner) parts.push(tEsc(data.owner));
  parts.push(`версия ${tEsc(data.version)}`);
  if (data.updated) parts.push(`обновлено ${tFmtDate(data.updated)}`);
  return `<div class="note">${parts.join(' · ')}.</div>`;
}

function tRenderEgov(data, box, opts) {
  opts = opts || {};
  const ds = opts.ds || '';
  if (data === null) { box.innerHTML = '<div class="res bad">Сервер не ответил. Проверьте интернет и попробуйте ещё раз.</div>'; return; }
  if (data.error === 'no_key') { box.innerHTML = '<div class="res bad">Реестр временно не подключён.</div>'; return; }
  if (data.error) {
    box.innerHTML = '<div class="res bad">Портал data.egov.kz сейчас не ответил (' + tEsc(data.message || data.error) + '). Попробуйте позже.</div>' + tSourceNote(null, ds);
    return;
  }
  const items = Array.isArray(data) ? data : (data.items || []);
  if (!items.length) {
    box.innerHTML = '<div class="res' + (opts.emptyGood ? ' ok' : '') + '">' + (opts.empty || 'Ничего не найдено.') + '</div>' + tSourceNote(data, ds);
    return;
  }
  // Подписи полей из паспорта набора + любые поля, которых нет в паспорте (ничего не скрываем)
  const known = (data.fields || []).slice();
  const knownKeys = new Set(known.map(f => f.key));
  items.forEach(o => Object.keys(o).forEach(k => { if (!knownKeys.has(k)) { knownKeys.add(k); known.push({ key: k, label: k }); } }));

  const max = opts.max || 10;
  const cards = items.slice(0, max).map(o => {
    const rows = known
      .filter(f => o[f.key] != null && String(o[f.key]).trim() !== '')
      .map(f => `<tr><td class="lbl">${tEsc(f.label)}</td><td><b>${tEsc(tFmtVal(f, o[f.key]))}</b></td></tr>`)
      .join('');
    return `<div class="rec"><table>${rows}</table></div>`;
  }).join('');
  const more = items.length > max ? `<div class="note">Показаны первые ${max} из ${items.length}. Уточните запрос.</div>` : '';
  const head = `<div class="res ${opts.foundBad ? 'bad' : 'ok'}" style="margin-bottom:6px">${opts.foundBad ? '⚠️ ' : ''}Найдено записей: ${items.length}${items.length >= 50 ? '+' : ''}</div>`;
  box.innerHTML = head + cards + more + tSourceNote(data, ds);
}

// Поиск: если задан opts.field и запрос подходит под opts.fieldTest — точный поиск по полю,
// иначе полнотекстовый поиск по всем полям набора.
async function tEgovSearch(ds, v, query, box, opts) {
  opts = Object.assign({ ds }, opts || {});
  const q = String(query || '').trim();
  if (!q) return;
  box.innerHTML = '<div class="res">Запрос к реестру data.egov.kz…</div>';
  let match;
  if (opts.field && (!opts.fieldTest || opts.fieldTest.test(q))) match = { [opts.field]: q.replace(/\s+/g, '') };
  else if (opts.textField) match = { [opts.textField]: q };
  else match = { _all: q };
  const source = { size: opts.size || 20, query: { match } };
  const url = '/api/egov?ds=' + encodeURIComponent(ds) + '&v=' + encodeURIComponent(v || 'latest') + '&meta=1&source=' + encodeURIComponent(JSON.stringify(source));
  const d = await tgetJSON(url);
  tRenderEgov(d, box, opts);
}
