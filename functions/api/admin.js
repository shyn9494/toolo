// toolo — админка: правка показателей (МРП, МЗП и т. д.) и объявлений на сайте.
// Доступ только через Cloudflare Access: проверяем подпись токена, аудиторию и почту администратора.
// Если что-то из настроек не задано — админка закрыта для всех (ничего не открывается «по умолчанию»).
// Сохранение — коммит файла public/assets/data/rates.js в GitHub; сайт пересобирается сам, история правок — в git.
//
// Секреты и переменные в Cloudflare (Pages → Settings → Variables and Secrets):
//   ACCESS_TEAM   — имя команды Cloudflare Zero Trust (из адреса <имя>.cloudflareaccess.com)
//   ACCESS_AUD    — Application Audience (AUD) Tag приложения Access для /admin
//   ADMIN_EMAILS  — почта администратора (несколько — через запятую)
//   GH_TOKEN      — токен GitHub только на репозиторий toolo, право Contents: Read and write
import { checkAuth } from '../../lib/auth.js';
import { CONSTS, ISLAM_KEYS, ENT_DEF, validateExtra } from '../../lib/rates-schema.js';
const REPO = 'shyn9494/toolo', FILE = 'public/assets/data/rates.js', BRANCH = 'main';
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });

// ---------- проверка входа ----------
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
let KEYS = null, KEYS_AT = 0;
async function keys(team) {
  if (KEYS && Date.now() - KEYS_AT < 3600e3) return KEYS;
  const r = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('certs ' + r.status);
  KEYS = (await r.json()).keys || []; KEYS_AT = Date.now();
  return KEYS;
}
function cookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
async function who(request, env) {
  // основной вход: общий логин и пароль служебных страниц (секреты STATS_USER и STATS_PASS)
  if (env.STATS_USER && env.STATS_PASS && !checkAuth(request, env)) return { email: String(env.STATS_USER) };
  const team = (env.ACCESS_TEAM || '').trim(), aud = (env.ACCESS_AUD || '').trim();
  const allow = (env.ADMIN_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  if (!team || !aud || !allow.length) return { err: J({ error: 'disabled', message: 'Админка выключена: в Cloudflare не настроены ACCESS_TEAM, ACCESS_AUD и ADMIN_EMAILS.' }, 503) };
  const tok = request.headers.get('cf-access-jwt-assertion') || cookie(request, 'CF_Authorization');
  const deny = J({ error: 'forbidden', message: 'Нет доступа.' }, 403);
  if (!tok) return { err: deny };
  const parts = tok.split('.');
  if (parts.length !== 3) return { err: deny };
  let head, body;
  try { head = JSON.parse(new TextDecoder().decode(b64u(parts[0]))); body = JSON.parse(new TextDecoder().decode(b64u(parts[1]))); } catch (e) { return { err: deny }; }
  if (head.alg !== 'RS256') return { err: deny };
  let ks; try { ks = await keys(team); } catch (e) { return { err: J({ error: 'certs', message: 'Не удалось проверить вход, попробуйте позже.' }, 503) }; }
  const jwk = ks.find(k => k.kid === head.kid);
  if (!jwk) { KEYS = null; return { err: deny }; }
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  const now = Date.now() / 1000;
  const auds = Array.isArray(body.aud) ? body.aud : [body.aud];
  const email = String(body.email || '').toLowerCase();
  if (!ok || !auds.includes(aud) || !(body.exp > now) || (body.nbf && body.nbf > now + 60) || body.iss !== `https://${team}.cloudflareaccess.com` || !allow.includes(email)) return { err: deny };
  return { email };
}

// ---------- GitHub ----------
async function gh(env, path, init = {}) {
  if (!env.GH_TOKEN) throw new Error('В Cloudflare не задан секрет GH_TOKEN.');
  const r = await fetch('https://api.github.com/repos/' + REPO + path, { ...init, headers: { authorization: 'Bearer ' + env.GH_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'toolo-admin', 'x-github-api-version': '2022-11-28', ...(init.headers || {}) }, signal: AbortSignal.timeout(15000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('GitHub: ' + (d.message || r.status));
  return d;
}
const fromB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const toB64 = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x8000) x += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(x); };
const parse = txt => { const m = txt.match(/\/\*DATA\*\/([\s\S]*?)\/\*END\*\//); if (!m) throw new Error('В файле не найден блок данных.'); return JSON.parse(m[1]); };

// ---------- проверка данных: в файл попадает только то, что прошло проверку ----------
const NUM = { mrp: [1000, 100000, 1], mzp: [10000, 5000000, 1], pm: [1000, 2000000, 1], minpen: [1000, 2000000, 1], minbase: [1000, 2000000, 1], soc: [1000, 100000, 1], opvr: [0, 30, 0] };
const clean = s => String(s == null ? '' : s).replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
function validate(d) {
  if (!d || typeof d !== 'object' || !d.years || typeof d.years !== 'object') throw new Error('Нет данных по годам.');
  const ys = Object.keys(d.years);
  if (!ys.length || ys.length > 8) throw new Error('Годов должно быть от 1 до 8.');
  const out = { updated: new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), years: {}, baseRate: 0, notice: {} };
  for (const y of ys.sort()) {
    if (!/^20\d\d$/.test(y)) throw new Error('Неверный год: ' + y);
    const v = d.years[y] || {}, o = {};
    const from = String(v.from || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || isNaN(Date.parse(from)) || from.slice(0, 4) !== y) throw new Error(`${y}: дата начала должна быть в этом году (ГГГГ-ММ-ДД).`);
    o.from = from;
    for (const [k, [mn, mx, int]] of Object.entries(NUM)) {
      const n = Number(String(v[k]).replace(',', '.').replace(/\s/g, ''));
      if (!isFinite(n) || n < mn || n > mx || (int && n !== Math.round(n))) throw new Error(`${y}: поле «${k}» вне допустимых границ (${mn}–${mx}).`);
      o[k] = n;
    }
    out.years[y] = o;
  }
  const br = Number(String(d.baseRate).replace(',', '.'));
  if (!isFinite(br) || br <= 0 || br > 60) throw new Error('Базовая ставка должна быть от 0 до 60%.');
  out.baseRate = br;
  for (const l of ['ru', 'kk', 'en']) out.notice[l] = clean(d.notice && d.notice[l]);
  validateExtra(d, out);
  return out;
}
const HELPER = `(function (R) {
  // текущий год: последний, чья дата начала уже наступила (по времени Астаны)
  R.cur = function () {
    var now = Date.now(), best = null;
    Object.keys(R.years).sort().forEach(function (y) { if (Date.parse(R.years[y].from + 'T00:00:00+05:00') <= now) best = y; });
    return best || Object.keys(R.years).sort()[0];
  };
  R.list = function () { return Object.keys(R.years).sort().reverse(); };
})(window.TOOLO_RATES);
`;
const build = d => `/* toolo — официальные показатели по годам. Файл правится через админку (/admin), вручную не редактировать.
   Каждый год действует с даты from; калькуляторы сами берут текущий год по дате. */
window.TOOLO_RATES = /*DATA*/${JSON.stringify(d, null, 1)}/*END*/;
${HELPER}`;

// ---------- маршруты ----------
export async function onRequest({ request, env }) {
  const u = new URL(request.url), a = u.searchParams.get('a') || '';
  const w = await who(request, env);
  if (w.err) return w.err;
  try {
    if (request.method === 'GET' && a === 'me') return J({ email: w.email });
    if (request.method === 'GET' && a === 'schema') return J({ consts: CONSTS, islam: ISLAM_KEYS, ent: ENT_DEF });
    if (request.method === 'GET' && a === 'rates') {
      const f = await gh(env, `/contents/${FILE}?ref=${BRANCH}`);
      return J({ sha: f.sha, data: parse(fromB64(f.content)) });
    }
    if (request.method === 'GET' && a === 'history') {
      const list = await gh(env, `/commits?path=${encodeURIComponent(FILE)}&sha=${BRANCH}&per_page=20`);
      return J({ list: list.map(c => ({ sha: c.sha, date: c.commit.author.date, msg: c.commit.message.split('\n')[0] })) });
    }
    if (request.method === 'GET' && a === 'version') {
      const sha = u.searchParams.get('sha') || '';
      if (!/^[0-9a-f]{40}$/.test(sha)) return J({ error: 'bad', message: 'Неверная версия.' }, 400);
      const f = await gh(env, `/contents/${FILE}?ref=${sha}`);
      return J({ data: parse(fromB64(f.content)) });
    }
    if (request.method === 'POST' && a === 'save') {
      if (request.headers.get('origin') !== u.origin || request.headers.get('x-toolo-admin') !== '1') return J({ error: 'forbidden', message: 'Нет доступа.' }, 403);
      const len = +(request.headers.get('content-length') || 0);
      if (len > 60000) return J({ error: 'big', message: 'Слишком большой запрос.' }, 413);
      const body = await request.json().catch(() => null);
      if (!body || !/^[0-9a-f]{40}$/.test(body.sha || '')) return J({ error: 'bad', message: 'Нет версии файла — обновите страницу.' }, 400);
      let data; try { data = validate(body.data); } catch (e) { return J({ error: 'invalid', message: e.message }, 400); }
      const msg = 'Админка: ' + (clean(body.message) || 'обновлены показатели') + ' (' + w.email.replace(/@.*/, '') + ')';
      const r = await gh(env, `/contents/${FILE}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: msg, content: toB64(build(data)), sha: body.sha, branch: BRANCH }) });
      return J({ ok: true, sha: r.content && r.content.sha, commit: r.commit && r.commit.sha, data });
    }
    return J({ error: 'not_found' }, 404);
  } catch (e) {
    const conflict = /does not match|sha/i.test(e.message);
    return J({ error: conflict ? 'conflict' : 'upstream', message: conflict ? 'Файл уже изменён в другом окне — обновите страницу.' : e.message }, conflict ? 409 : 502);
  }
}
