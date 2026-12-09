// Cloudflare Pages Function — прокси к открытым данным data.egov.kz
//
// GET /api/egov?ds=<набор>&source=<json>[&v=<версия>|latest][&meta=1]
//   ds     — только наборы из ALLOWED (чтобы ключ не использовали для чужих запросов)
//   v      — версия набора; по умолчанию "latest": прокси сам находит свежую выгрузку
//   meta=1 — ответ в виде { version, updated, title, description, owner, fields:[{key,label}], items:[...] }
//
// Ключ хранится в переменной окружения EGOV_API_KEY (Settings → Variables and secrets)
// и во фронтенд не попадает. Условия портала: ≤ 40 запросов в минуту, данные без изменений,
// ссылка на data.egov.kz — поэтому ответы кешируются на краю Cloudflare.

const EGOV = 'https://data.egov.kz';
const ALLOWED = new Set([
  'gbd_ul',                          // юрлица, филиалы, представительства (Минюст)
  'darmensiz_boryshkerlerdin_tizi3', // несостоятельные должники / банкроты (КГД)
  '01102016_zhylgy_kezenine_tuy',    // долги по таможенным платежам и налогам > 4 мес. (КГД)
  'gosudarstvenniy_reestr_lekarst',  // госреестр лекарственных средств
  'advokattar_tizimi14'              // список адвокатов
]);
const MAX_SIZE = 50;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=300'
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: CORS });

export async function onRequestOptions() {
  return new Response(null, { headers: CORS });
}

async function resolveLatest(ds) {
  // Свежая версия указана на странице набора: ".../api/v4/<ds>/v154?apiKey=..."
  const r = await fetch(`${EGOV}/datasets/view?index=${encodeURIComponent(ds)}`, {
    cf: { cacheTtl: 21600, cacheEverything: true }
  });
  if (!r.ok) return null;
  const html = await r.text();
  const m = html.match(new RegExp('/api/v4/' + ds + '/(v\\d+)'));
  return m ? m[1] : null;
}

async function getMeta(ds, v) {
  const r = await fetch(`${EGOV}/datasets/getmeta?index=${encodeURIComponent(ds)}&version=${encodeURIComponent(v)}`, {
    cf: { cacheTtl: 21600, cacheEverything: true }
  });
  if (!r.ok) return null;
  try { return await r.json(); } catch (e) { return null; }
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const ds = url.searchParams.get('ds') || '';
  let v = url.searchParams.get('v') || 'latest';
  const wantMeta = url.searchParams.get('meta') === '1';
  const key = env.EGOV_API_KEY;

  if (!ALLOWED.has(ds)) return json({ error: 'not_allowed', message: 'Этот набор данных не подключён к toolo' }, 400);
  if (!key) return json({ error: 'no_key', message: 'API-ключ egov не настроен. Добавь переменную EGOV_API_KEY в Settings → Variables and secrets и сделай новый деплой.' });
  if (!/^(latest|v\d+)$/.test(v)) return json({ error: 'bad_version', message: 'Неверная версия набора' }, 400);

  let source;
  try { source = JSON.parse(url.searchParams.get('source') || '{"size":20}'); }
  catch (e) { return json({ error: 'bad_source', message: 'Неверный запрос' }, 400); }
  if (typeof source !== 'object' || source === null) source = {};
  source.size = Math.min(Math.max(parseInt(source.size, 10) || 20, 1), MAX_SIZE);

  try {
    if (v === 'latest') {
      v = await resolveLatest(ds);
      if (!v) return json({ error: 'no_version', message: 'Не удалось определить актуальную версию набора на data.egov.kz' }, 502);
    }
    const api = `${EGOV}/api/v4/${ds}/${v}?apiKey=${encodeURIComponent(key)}&source=${encodeURIComponent(JSON.stringify(source))}`;
    const [dataRes, meta] = await Promise.all([
      fetch(api, { headers: { Accept: 'application/json' }, cf: { cacheTtl: 300, cacheEverything: true } }),
      wantMeta ? getMeta(ds, v) : Promise.resolve(null)
    ]);
    const text = await dataRes.text();
    let data;
    try { data = JSON.parse(text); } catch (e) { return json({ error: 'bad_response', message: 'Портал вернул неожиданный ответ' }, 502); }

    if (!Array.isArray(data)) {
      // egov отдаёт ошибки объектом: {"error":"...","status":"404"}
      return json({ error: 'egov_error', message: String(data.error || 'ошибка портала'), version: v }, dataRes.ok ? 502 : dataRes.status);
    }
    if (!wantMeta) return json(data);

    const fields = meta && meta.fields
      ? Object.entries(meta.fields)
          .map(([k, f]) => ({ key: k, label: (f.labelRu || k).trim(), order: f.orderNumber || 0 }))
          .sort((a, b) => a.order - b.order)
          .map(({ key, label }) => ({ key, label }))
      : null;
    return json({
      version: v,
      updated: meta ? meta.modifiedDate : null,
      title: meta ? (meta.nameRu || '').trim() : null,
      description: meta ? (meta.descriptionRu || '').trim() : null,
      owner: meta && meta.owner ? (meta.owner.fullnameRu || '').trim() : null,
      fields,
      items: data
    });
  } catch (e) {
    return json({ error: 'fetch_failed', message: String(e) }, 502);
  }
}
