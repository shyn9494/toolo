// toolo — общая таблица рекордов игр. Храним только ник, результат и день; IP не храним
// (для защиты от спама — солёный хэш, который меняется каждый день).
const GAMES = {
  // max — потолок правдоподобного результата; low — меньше лучше (время в секундах), min — нижняя граница
  snake: { max: 20000 }, g2048: { max: 400000 }, blocks: { max: 3000000 }, bricks: { max: 300000 }, xonix: { max: 600000 },
  tanks: { max: 1500000 }, batyr: { max: 60000 },
  mines_e: { low: true, min: 2, max: 9999 }, mines_m: { low: true, min: 8, max: 9999 }, mines_h: { low: true, min: 25, max: 9999 },
  klondike1: { low: true, min: 40, max: 99999 }, klondike3: { low: true, min: 40, max: 99999 },
  spider1: { low: true, min: 90, max: 99999 }, spider2: { low: true, min: 120, max: 99999 }, spider4: { low: true, min: 150, max: 99999 }
};
// грубый фильтр ников: мат и оскорбления на русском, казахском и английском
const BAD = /(х[уy][йияеёю]|п[иі][зс]д|(?:^|\s)[её]б[аеуиыо]|бл[яa]д|сук[аи]|муд[аио]|пид[оа]р|шлюх|г[ао]вн|залуп|fuck|shit|bitch|cunt|dick|nigg|ам[ыі]на|қотақ|котак|сігі|жалап)/i;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
let ready = false;
async function schema(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT, name TEXT, v INTEGER, day TEXT, ts INTEGER)'),
    db.prepare('CREATE INDEX IF NOT EXISTS scores_g ON scores (game, v)'),
    db.prepare('CREATE TABLE IF NOT EXISTS score_rl (h TEXT, ts INTEGER)')
  ]);
  ready = true;
}
async function top(db, game) {
  const low = GAMES[game].low, ord = low ? 'ASC' : 'DESC';
  // лучший результат каждого ника, первые 10
  const all = await db.prepare(`SELECT name, ${low ? 'MIN' : 'MAX'}(v) AS v, MIN(day) AS day FROM scores WHERE game = ?1 GROUP BY name ORDER BY v ${ord} LIMIT 10`).bind(game).all();
  const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
  const today = await db.prepare(`SELECT name, ${low ? 'MIN' : 'MAX'}(v) AS v FROM scores WHERE game = ?1 AND day = ?2 GROUP BY name ORDER BY v ${ord} LIMIT 5`).bind(game, day).all();
  return { game, low: !!low, all: all.results || [], today: today.results || [] };
}
export async function onRequestGet({ request, env }) {
  const game = new URL(request.url).searchParams.get('g') || '';
  if (!GAMES[game]) return J({ error: 'unknown game' }, 400);
  if (!env.STATS) return J({ game, all: [], today: [], off: true });
  await schema(env.STATS);
  return J(await top(env.STATS, game));
}
export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('origin') || '', host = new URL(request.url).host;
  if (origin && new URL(origin).host !== host) return J({ error: 'origin' }, 403);
  if (!env.STATS) return J({ error: 'off' }, 503);
  let b; try { b = await request.json(); } catch (e) { return J({ error: 'bad json' }, 400); }
  const game = String(b.g || ''), G = GAMES[game]; if (!G) return J({ error: 'unknown game' }, 400);
  const v = Math.round(Number(b.v)); if (!Number.isFinite(v) || v < (G.min || 1) || v > G.max) return J({ error: 'bad value' }, 400);
  let name = String(b.name || '').normalize('NFC').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (name.length < 2) return J({ error: 'name' }, 400);
  if (BAD.test(name) || BAD.test(name.replace(/[\s_.\-]/g, '').replace(/^[её]б/i, ''))) return J({ error: 'name_bad' }, 400);
  const db = env.STATS; await schema(db);
  // не больше 10 записей в час с одного устройства
  const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), ip = request.headers.get('cf-connecting-ip') || '';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + '|' + day + '|' + (env.STATS_SALT || 'toolo')));
  const h = [...new Uint8Array(buf)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''), now = Date.now();
  const n = await db.prepare('SELECT COUNT(*) AS n FROM score_rl WHERE h = ?1 AND ts > ?2').bind(h, now - 3600e3).first();
  if (n && n.n >= 10) return J({ error: 'rate' }, 429);
  await db.batch([
    db.prepare('INSERT INTO score_rl (h, ts) VALUES (?1, ?2)').bind(h, now),
    db.prepare('DELETE FROM score_rl WHERE ts < ?1').bind(now - 86400e3),
    db.prepare('INSERT INTO scores (game, name, v, day, ts) VALUES (?1, ?2, ?3, ?4, ?5)').bind(game, name, v, day, now)
  ]);
  const t = await top(db, game);
  const better = await db.prepare(`SELECT COUNT(*) AS n FROM (SELECT name, ${G.low ? 'MIN' : 'MAX'}(v) AS v FROM scores WHERE game = ?1 GROUP BY name) WHERE v ${G.low ? '<' : '>'} ?2`).bind(game, v).first();
  t.place = (better ? better.n : 0) + 1;
  return J(t);
}
