// Общий модуль госреестров toolo (data.egov.kz через /api/egov)
// Данные показываются без изменений, со ссылкой на источник, версией и датой обновления.

function tEsc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function tgetJSON(url, ms = 15000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal });
    clearTimeout(t);
    return await r.json();
  } catch (e) { clearTimeout(t); return null; }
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
      .map(f => `<tr><td class="lbl">${tEsc(f.label)}</td><td><b>${tEsc(o[f.key])}</b></td></tr>`)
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
