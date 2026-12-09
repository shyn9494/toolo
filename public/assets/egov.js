// Общий модуль для страниц госреестров toolo (работает через /api/egov прокси)
async function tgetJSON(url, ms = 12000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); clearTimeout(t); return await r.json(); }
  catch (e) { clearTimeout(t); return null; }
}
function tRenderEgov(data, box, opts) {
  opts = opts || {};
  if (data === null) { box.innerHTML = '<div class="note">⚠️ Сервер недоступен (в превью внешние запросы заблокированы — на хостинге работает).</div>'; return; }
  if (data.error === 'no_key') { box.innerHTML = '<div class="res bad">Реестр ещё не подключён: администратору сайта нужно добавить API-ключ egov. ' + (data.message || '') + '</div>'; return; }
  if (data.error) { box.innerHTML = '<div class="res bad">Ошибка: ' + (data.message || data.error) + '</div>'; return; }
  const arr = Array.isArray(data) ? data : (data.items || data.response || []);
  if (!arr.length) { box.innerHTML = '<div class="res">' + (opts.empty || 'Ничего не найдено по этому запросу.') + '</div>'; return; }
  const keys = [...new Set(arr.flatMap(o => Object.keys(o)))].slice(0, 8);
  const rows = arr.slice(0, 15).map(o => '<tr>' + keys.map(k => '<td>' + (o[k] == null ? '' : String(o[k])) + '</td>').join('') + '</tr>').join('');
  const head = opts.danger ? '<div class="res bad" style="margin-bottom:8px">⚠️ Найдено записей: ' + arr.length + '</div>'
                           : '<div class="res ok" style="margin-bottom:8px">Найдено записей: ' + arr.length + '</div>';
  box.innerHTML = head + '<div style="overflow:auto"><table><tr>' + keys.map(k => '<th>' + k + '</th>').join('') + '</tr>' + rows + '</table></div>';
}
async function tEgovSearch(ds, v, query, box, opts) {
  opts = opts || {};
  box.innerHTML = '<div class="res">Запрос к реестру…</div>';
  const source = { size: opts.size || 20, query: { match: { _all: query } } };
  const d = await tgetJSON('/api/egov?ds=' + ds + (v ? '&v=' + v : '') + '&source=' + encodeURIComponent(JSON.stringify(source)));
  tRenderEgov(d, box, opts);
}
async function tEgovGeo(ds, v, box, opts) {
  opts = opts || {};
  box.innerHTML = '<div class="res">Определяю координаты…</div>';
  const run = (lat, lon) => {
    const source = { size: 30, query: { filtered: { query: { match_all: {} }, filter: { geo_distance: { distance: (opts.radius || '15km'), geoposition: { lat, lon } } } } }, sort: [{ _geo_distance: { geoposition: { lat, lon }, order: 'asc', unit: 'km' } }] };
    tgetJSON('/api/egov?ds=' + ds + (v ? '&v=' + v : '') + '&source=' + encodeURIComponent(JSON.stringify(source))).then(d => tRenderEgov(d, box, opts));
  };
  if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => run(p.coords.latitude, p.coords.longitude), () => run(51.1605, 71.4704), { timeout: 7000 });
  else run(51.1605, 71.4704);
}
