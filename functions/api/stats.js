// toolo — сводная статистика из своего счётчика: только общие цифры, без личных данных. Доступ — по логину и паролю.
import { checkAuth } from '../../lib/auth.js';
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export async function onRequestGet({ request, env }) {
  const deny = checkAuth(request, env);
  if (deny) return deny;
  const db = env.STATS;
  if (!db || typeof db.prepare !== 'function') return J({ error: 'not_connected', message: 'База статистики ещё не подключена к сайту (привязка STATS).' }, 503);
  const u = new URL(request.url);
  const days = Math.min(Math.max(parseInt(u.searchParams.get('days') || '7', 10) || 7, 1), 365);
  const from = new Date(Date.now() + 5 * 3600e3 - (days - 1) * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...a) => db.prepare(sql).bind(...a).all().then(r => r.results || []).catch(() => []);
  const [byDay, vis, pages, src, geo, dev, ideas] = await Promise.all([
    q('SELECT day, SUM(n) AS views FROM hits WHERE day >= ?1 GROUP BY day ORDER BY day', from),
    q('SELECT day, COUNT(*) AS visitors FROM visitors WHERE day >= ?1 GROUP BY day', from),
    q('SELECT path, SUM(n) AS views FROM hits WHERE day >= ?1 GROUP BY path ORDER BY views DESC LIMIT 40', from),
    q("SELECT src, SUM(n) AS views FROM hits WHERE day >= ?1 AND src <> 'Внутри сайта' GROUP BY src ORDER BY views DESC LIMIT 25", from),
    q('SELECT country, city, SUM(n) AS views FROM hits WHERE day >= ?1 GROUP BY country, city ORDER BY views DESC LIMIT 25', from),
    q('SELECT dev, SUM(n) AS views FROM hits WHERE day >= ?1 GROUP BY dev ORDER BY views DESC', from),
    q('SELECT ts, page, lang, text FROM ideas ORDER BY id DESC LIMIT 100')
  ]);
  const vm = Object.fromEntries(vis.map(r => [r.day, r.visitors]));
  const series = byDay.map(r => ({ day: r.day, views: r.views, visitors: vm[r.day] || 0 }));
  return J({
    days, from,
    total: { views: series.reduce((a, r) => a + r.views, 0), visitors: vis.reduce((a, r) => a + r.visitors, 0) },
    series, pages, sources: src, geo, devices: dev, ideas
  });
}
