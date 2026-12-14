// toolo — свой счётчик посещений. Без cookie и без хранения IP: считаем просмотры по дням и страницам,
// уникальных посетителей — по солёному хэшу, который меняется каждый день.
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|pingdom|curl|wget|python|axios|httpclient|facebookexternalhit|vkshare|telegrambot|whatsapp/i;
let ready = false;
async function schema(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS hits (day TEXT, path TEXT, src TEXT, country TEXT, city TEXT, dev TEXT, n INTEGER DEFAULT 0, PRIMARY KEY (day, path, src, country, city, dev))'),
    db.prepare('CREATE TABLE IF NOT EXISTS visitors (day TEXT, h TEXT, PRIMARY KEY (day, h))')
  ]);
  ready = true;
}
function source(ref, host) {
  if (!ref) return 'Прямой заход';
  let h = '';
  try { h = new URL(ref).hostname.replace(/^www\.|^m\./, ''); } catch (e) { return 'Прямой заход'; }
  if (!h || h === host) return 'Прямой заход';
  const map = [[/google\./, 'Google'], [/yandex\.|ya\.ru/, 'Яндекс'], [/bing\./, 'Bing'], [/duckduckgo/, 'DuckDuckGo'], [/mail\.ru/, 'Mail.ru'],
    [/instagram/, 'Instagram'], [/facebook|fb\./, 'Facebook'], [/t\.me|telegram/, 'Telegram'], [/whatsapp|wa\.me/, 'WhatsApp'], [/vk\.com|vk\.ru/, 'ВКонтакте'],
    [/youtube|youtu\.be/, 'YouTube'], [/tiktok/, 'TikTok'], [/threads/, 'Threads'], [/chatgpt|openai|perplexity|claude\.ai|gemini/, 'ИИ-ассистенты']];
  for (const [re, n] of map) if (re.test(h)) return n;
  return h.slice(0, 60);
}
function device(ua) {
  const os = /iphone|ipad|ipod/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android' : /windows/i.test(ua) ? 'Windows' : /mac os/i.test(ua) ? 'Mac' : /linux/i.test(ua) ? 'Linux' : 'Другое';
  const kind = /ipad|tablet/i.test(ua) ? 'Планшет' : /mobi|iphone|android/i.test(ua) ? 'Телефон' : 'Компьютер';
  return kind + ' · ' + os;
}
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
}
export async function onRequestPost({ request, env }) {
  const ok = new Response(null, { status: 204 });
  const db = env.STATS;
  if (!db || typeof db.prepare !== 'function') return ok;
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return ok;
  let body = {};
  try { body = JSON.parse(await request.text() || '{}'); } catch (e) { return ok; }
  const url = new URL(request.url);
  let path = String(body.p || '/').split('?')[0].slice(0, 120);
  if (!/^\/[\w\-./#а-яё]*$/i.test(path)) path = '/';
  const cf = request.cf || {};
  const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10); // день по времени Казахстана
  const src = body.r === undefined ? 'Внутри сайта' : source(String(body.r || ''), url.hostname);
  const ip = request.headers.get('cf-connecting-ip') || '';
  const h = await sha(day + '|' + ip + '|' + ua + '|' + (env.STATS_SALT || 'toolo-salt'));
  try {
    await schema(db);
    await db.batch([
      db.prepare('INSERT INTO hits (day, path, src, country, city, dev, n) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1) ON CONFLICT (day, path, src, country, city, dev) DO UPDATE SET n = n + 1')
        .bind(day, path, src, cf.country || '—', (cf.city || '—').slice(0, 60), device(ua)),
      db.prepare('INSERT OR IGNORE INTO visitors (day, h) VALUES (?1, ?2)').bind(day, h)
    ]);
  } catch (e) { /* счётчик никогда не ломает сайт */ }
  return ok;
}
export async function onRequestGet() { return new Response('POST only', { status: 405 }); }
