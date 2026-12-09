// Cloudflare Pages Function — прокси к открытым данным data.egov.kz
// Фронтенд зовёт /api/egov?ds=<dataset>&v=<version>&source=<json>
// Ключ хранится в переменной окружения EGOV_API_KEY (Settings → Environment variables),
// во фронтенд он не попадает. Бесплатный ключ генерируется в личном кабинете data.egov.kz.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=300'
};

export async function onRequestOptions() {
  return new Response(null, { headers: CORS });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const ds = url.searchParams.get('ds');
  const v = url.searchParams.get('v') || '';
  const source = url.searchParams.get('source') || '{"size":20}';
  const key = env.EGOV_API_KEY;

  if (!ds) {
    return new Response(JSON.stringify({ error: 'no_dataset', message: 'Не указан набор данных (ds)' }), { status: 400, headers: CORS });
  }
  if (!key) {
    return new Response(JSON.stringify({
      error: 'no_key',
      message: 'API-ключ egov не настроен. Добавь переменную EGOV_API_KEY в Cloudflare Pages → Settings → Variables and Secrets, затем сделай новый деплой.'
    }), { status: 200, headers: CORS });
  }

  const path = v ? `${ds}/${encodeURIComponent(v)}` : ds;
  const api = `https://data.egov.kz/api/v4/${path}?apiKey=${encodeURIComponent(key)}&source=${encodeURIComponent(source)}`;

  try {
    const r = await fetch(api, { headers: { 'Accept': 'application/json' }, cf: { cacheTtl: 300 } });
    const text = await r.text();
    // Пробрасываем ответ как есть (egov отдаёт массив записей или объект ошибки)
    return new Response(text, { status: r.status === 200 ? 200 : r.status, headers: CORS });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'fetch_failed', message: String(e) }), { status: 502, headers: CORS });
  }
}
