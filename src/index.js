// toolo Worker: отдаёт статический сайт из ./public и проксирует egov на /api/egov
const EGOV = 'https://data.egov.kz/api/v4/';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=300'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/egov') {
      if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
      const ds = url.searchParams.get('ds');
      const v = url.searchParams.get('v') || '';
      const source = url.searchParams.get('source') || '{"size":20}';
      const key = env.EGOV_API_KEY;
      if (!ds) return new Response(JSON.stringify({ error: 'no_dataset', message: 'Не указан набор данных' }), { status: 400, headers: CORS });
      if (!key) return new Response(JSON.stringify({ error: 'no_key', message: 'API-ключ egov не настроен. Добавь переменную EGOV_API_KEY в Settings → Variables and Secrets и сделай новый деплой.' }), { status: 200, headers: CORS });
      const path = v ? `${ds}/${encodeURIComponent(v)}` : ds;
      const api = `${EGOV}${path}?apiKey=${encodeURIComponent(key)}&source=${encodeURIComponent(source)}`;
      try {
        const r = await fetch(api, { headers: { 'Accept': 'application/json' } });
        const text = await r.text();
        return new Response(text, { status: r.status, headers: CORS });
      } catch (e) {
        return new Response(JSON.stringify({ error: 'fetch_failed', message: String(e) }), { status: 502, headers: CORS });
      }
    }

    // всё остальное — статические файлы из ./public
    return env.ASSETS.fetch(request);
  }
};
