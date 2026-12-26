// toolo — партнёрские данные Travelpayouts.
// GET /api/tp?a=prices&o=NQZ&d=ALA&m=2027-01[&day=2027-01-05][&direct=1] — найденные цены на билеты (Data API Авиасейлс)
// GET /api/tp?a=cal&o=NQZ&d=ALA&m=2027-01 — самая низкая цена на каждый день месяца
// GET /api/tp?a=go&b=ostrovok[&u=<адрес на сайте бренда>] — переход к партнёру по партнёрской ссылке с маркировкой
// Ключ API лежит только в секрете Cloudflare TP_TOKEN. Без ключа цены не отдаются, а переходы ведут на готовые ссылки брендов.
const MARKER = '830124', TRS = 625373;
const HDR = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8' };
const json = (o, ttl = 0, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...HDR, 'Cache-Control': ttl && status === 200 ? `public, max-age=${ttl}` : 'no-store' } });

// Бренды: домены, на которые можно вести, и готовые партнёрские ссылки на главную (созданы в кабинете, с маркировкой).
const BRANDS = {
  aviasales: { hosts: ['aviasales.kz', 'aviasales.ru', 'aviasales.com'], home: 'https://aviasales.tpk.lv/DtUrps4m?erid=2Vtzqv4CEJt' },
  ostrovok: { hosts: ['ostrovok.ru'], home: 'https://ostrovok.tpk.lv/X1ouXOaK?erid=2Vtzqv8eC9v' },
  gettransfer: { hosts: ['gettransfer.com'], home: 'https://gettransfer.tpk.lv/NhmEwSaI?erid=2VtzqvWt1P6' },
  kiwitaxi: { hosts: ['kiwitaxi.ru', 'kiwitaxi.com'], home: 'https://kiwitaxi.tpk.lv/bv2tl3Cc?erid=2VtzqvMz5h2' },
  yesim: { hosts: ['yesim.app'], home: 'https://yesim.tpk.lv/K1y8kQXB?erid=2VtzqvSS3Y4' },
  airalo: { hosts: ['airalo.com'], home: 'https://airalo.tpk.lv/47mrPc9j?erid=2VtzqvbKyE8' },
  drimsim: { hosts: ['drimsim.com'], home: 'https://drimsim.tpk.lv/NfPT3Hmd?erid=2VtzqvZqywn' },
  getrentacar: { hosts: ['getrentacar.com'], home: 'https://getrentacar.tpk.lv/nmh0MU3U?erid=2VtzqvYMzfS' },
  localrent: { hosts: ['localrent.com'], home: 'https://localrent.tpk.lv/7iQ9Am6B?erid=2VtzqvPU4yN' },
  sputnik8: { hosts: ['sputnik8.com'], home: 'https://sputnik8.tpk.lv/WOvPzuav?erid=2VtzqvBcAic' },
  tripster: { hosts: ['experience.tripster.ru', 'tripster.ru'], home: 'https://tripster.tpk.lv/GPoAqlu5?erid=2VtzqvA8BSG' },
  airhelp: { hosts: ['airhelp.com'], home: 'https://airhelp.tpk.lv/XP4vtUdU?erid=2Vtzqvx5oAx' },
  compensair: { hosts: ['compensair.com'], home: 'https://compensair.tpk.lv/6fPcc26m?erid=2VtzqvkDtvC' },
  radicalstorage: { hosts: ['radicalstorage.com'], home: 'https://radicalstorage.tpk.lv/bMQiWt6i?erid=2Vtzqw2Xm1z' }
};

const IATA = /^[A-Z]{3}$/;
async function data(path, token) {
  const r = await fetch('https://api.travelpayouts.com' + path + '&token=' + encodeURIComponent(token), { headers: { 'Accept-Encoding': 'gzip' }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (j && j.success === false) throw new Error(String(j.error || 'api error'));
  return j;
}
const deeplink = (link, tag) => link ? 'https://www.aviasales.kz' + link + (link.includes('?') ? '&' : '?') + 'marker=' + MARKER + '.' + tag : '';
const ticket = t => ({
  price: t.price, airline: t.airline, flight: t.flight_number, at: t.departure_at, back: t.return_at || null,
  transfers: t.transfers ?? null, dur: t.duration_to || t.duration || null, from: t.origin_airport || t.origin, to: t.destination_airport || t.destination,
  url: deeplink(t.link, 'prices')
});

async function prices(u, token) {
  const o = (u.searchParams.get('o') || '').toUpperCase(), d = (u.searchParams.get('d') || '').toUpperCase();
  const m = u.searchParams.get('day') || u.searchParams.get('m') || '';
  if (!IATA.test(o) || !IATA.test(d) || !/^\d{4}-\d{2}(-\d{2})?$/.test(m)) return json({ error: 'bad_params' }, 0, 400);
  const direct = u.searchParams.get('direct') === '1';
  const j = await data(`/aviasales/v3/prices_for_dates?origin=${o}&destination=${d}&departure_at=${m}&one_way=true&direct=${direct}&sorting=price&unique=false&limit=30&page=1&currency=kzt`, token);
  return json({ currency: 'KZT', list: (j.data || []).map(ticket) }, 3600);
}
async function cal(u, token) {
  const o = (u.searchParams.get('o') || '').toUpperCase(), d = (u.searchParams.get('d') || '').toUpperCase(), m = u.searchParams.get('m') || '';
  if (!IATA.test(o) || !IATA.test(d) || !/^\d{4}-\d{2}$/.test(m)) return json({ error: 'bad_params' }, 0, 400);
  const j = await data(`/aviasales/v3/grouped_prices?origin=${o}&destination=${d}&departure_at=${m}&group_by=departure_at&currency=kzt`, token);
  const days = {};
  Object.entries(j.data || {}).forEach(([k, t]) => { days[k] = ticket(t); });
  return json({ currency: 'KZT', days }, 3600 * 3);
}

async function partnerUrl(url, token, sub) {
  const r = await fetch('https://api.travelpayouts.com/links/v1/create', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Access-Token': token },
    body: JSON.stringify({ trs: TRS, marker: Number(MARKER), shorten: true, links: [{ url, sub_id: sub || 'toolo' }] }), signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(), l = j && j.result && j.result.links && j.result.links[0];
  if (!l || l.code !== 'success' || !l.partner_url) throw new Error((l && l.message) || 'link failed');
  return l.partner_url;
}
async function go(u, env, waitUntil) {
  const b = BRANDS[u.searchParams.get('b')];
  if (!b) return json({ error: 'unknown_brand' }, 0, 400);
  let target = '';
  try {
    const t = new URL(u.searchParams.get('u') || '');
    if (t.protocol === 'https:' && b.hosts.some(h => t.hostname === h || t.hostname.endsWith('.' + h))) target = t.toString();
  } catch (e) { /* только главная бренда */ }
  const back = url => new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer-when-downgrade' } });
  if (!target || !env.TP_TOKEN) return back(b.home);
  // одна и та же ссылка создаётся один раз и потом берётся из кэша Cloudflare
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const key = new Request('https://toolo-cache.internal/tp-link?u=' + encodeURIComponent(target));
  try {
    if (cache) { const hit = await cache.match(key); if (hit) return back(await hit.text()); }
    const p = await partnerUrl(target, env.TP_TOKEN, (u.searchParams.get('s') || 'toolo').replace(/[^\w-]/g, '').slice(0, 40));
    if (cache) { const put = cache.put(key, new Response(p, { headers: { 'Cache-Control': 'public, max-age=2592000' } })); if (waitUntil) waitUntil(put); }
    return back(p);
  } catch (e) { return back(b.home); }
}

export async function onRequestGet({ request, env, waitUntil }) {
  const u = new URL(request.url), a = u.searchParams.get('a');
  if (a === 'go') return go(u, env, waitUntil);
  if (a !== 'prices' && a !== 'cal') return json({ error: 'unknown_action' }, 0, 400);
  if (!env.TP_TOKEN) return json({ error: 'no_token' }, 60, 200);
  const cache = typeof caches !== 'undefined' ? caches.default : null, key = new Request(u.toString());
  if (cache) { try { const hit = await cache.match(key); if (hit) return hit; } catch (e) { /* без кэша */ } }
  try {
    const res = a === 'prices' ? await prices(u, env.TP_TOKEN) : await cal(u, env.TP_TOKEN);
    if (cache && res.status === 200) { const put = cache.put(key, res.clone()); if (waitUntil) waitUntil(put); }
    return res;
  } catch (e) { return json({ error: 'upstream', message: String(e.message || e).slice(0, 120) }, 0, 502); }
}
