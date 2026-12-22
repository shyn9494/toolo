// toolo — «Предложить инструмент»: сохраняет только текст предложения, адрес страницы и язык.
// Без имени, телефона и IP: для защиты от спама — суточный солёный хэш и не больше 5 предложений в день.
let ready = false;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
}
export async function onRequestPost({ request, env }) {
  const db = env.STATS;
  if (!db || typeof db.prepare !== 'function') return J({ error: 'off' }, 503);
  if ((request.headers.get('content-length') | 0) > 4000) return J({ error: 'big' }, 413);
  let b = {};
  try { b = JSON.parse(await request.text() || '{}'); } catch (e) { return J({ error: 'bad' }, 400); }
  if (b.hp) return J({ ok: true }); // поле-ловушка заполнено — бот, молча игнорируем
  const text = String(b.t || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 500);
  if (text.length < 3) return J({ error: 'short' }, 400);
  let page = String(b.p || '/').split('?')[0].slice(0, 120);
  if (!/^\/[\w\-./]*$/.test(page)) page = '/';
  const lang = ['ru', 'kk', 'en'].includes(b.l) ? b.l : 'ru';
  const now = new Date(Date.now() + 5 * 3600e3), day = now.toISOString().slice(0, 10);
  const h = await sha(day + '|' + (request.headers.get('cf-connecting-ip') || '') + '|' + (request.headers.get('user-agent') || '') + '|' + (env.STATS_SALT || 'toolo-salt'));
  try {
    if (!ready) { await db.prepare('CREATE TABLE IF NOT EXISTS ideas (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, page TEXT, lang TEXT, text TEXT, h TEXT)').run(); ready = true; }
    const c = await db.prepare('SELECT COUNT(*) AS n FROM ideas WHERE h = ?1 AND ts >= ?2').bind(h, day).first();
    if (c && c.n >= 5) return J({ error: 'limit' }, 429);
    await db.prepare('INSERT INTO ideas (ts, page, lang, text, h) VALUES (?1, ?2, ?3, ?4, ?5)').bind(now.toISOString().slice(0, 16).replace('T', ' '), page, lang, text, h).run();
  } catch (e) { return J({ error: 'db' }, 500); }
  return J({ ok: true });
}
export async function onRequestGet() { return new Response('POST only', { status: 405 }); }
