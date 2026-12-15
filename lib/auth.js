// toolo — вход по логину и паролю для служебных страниц. Логин и пароль хранятся только в секретах Cloudflare: STATS_USER и STATS_PASS.
function same(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
export function checkAuth(request, env) {
  if (!env.STATS_USER || !env.STATS_PASS) return new Response('Статистика закрыта: в настройках Cloudflare не заданы секреты STATS_USER и STATS_PASS.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const h = request.headers.get('authorization') || '';
  if (h.startsWith('Basic ')) {
    let pair = '';
    try { pair = new TextDecoder().decode(Uint8Array.from(atob(h.slice(6)), c => c.charCodeAt(0))); } catch (e) { pair = ''; }
    const i = pair.indexOf(':');
    if (i > 0 && same(pair.slice(0, i), env.STATS_USER) & same(pair.slice(i + 1), env.STATS_PASS)) return null;
  }
  return new Response('Нужен вход', { status: 401, headers: { 'www-authenticate': 'Basic realm="toolo statistika", charset="UTF-8"', 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
