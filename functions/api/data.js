// toolo — сборщик открытых данных: курсы Нацбанка, KASE, котировки, самолёты, тренды, Казпочта, футбол.
// GET /api/data?s=<источник>. Только из белого списка источников, с кэшированием.
const UA = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Accept-Language': 'ru-RU,ru;q=0.9,en;q=0.8'
};
const HDR = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8' };
const json = (obj, ttl = 0, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { ...HDR, 'Cache-Control': ttl && status === 200 ? `public, max-age=${ttl}` : 'no-store' }
});
async function get(url, ttl, as = 'text', extra = {}, ms = 15000) {
  // ms — сколько ждём источник: зависший сайт не должен держать страницу
  const r = await fetch(url, { headers: { ...UA, ...extra }, cf: { cacheTtl: ttl, cacheEverything: true }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`${new URL(url).host}: HTTP ${r.status}`);
  return as === 'json' ? r.json() : r.text();
}
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : ''; };
const items = xml => xml.split(/<item[\s>]/).slice(1).map(x => x.split('</item>')[0]);
const dec = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// ---------- источники ----------
async function nbk() {
  // Официальный курс Нацбанка: RSS, запасной — архив курсов Нацбанка на дату; третий — рыночный курс open.er-api (помечается как неофициальный).
  const parse = xml => items(xml).map(x => ({
    code: tag(x, 'title') || tag(x, 'fullname'), rate: parseFloat(tag(x, 'description')), quant: parseInt(tag(x, 'quant'), 10) || 1,
    change: parseFloat(tag(x, 'change')) || 0, dir: tag(x, 'index'), date: tag(x, 'pubDate')
  })).filter(r => r.code && /^[A-Z]{3}$/.test(r.code) && isFinite(r.rate));
  try {
    const rates = parse(await get('https://nationalbank.kz/rss/rates_all.xml', 1800));
    if (rates.length) return { date: rates[0].date, source: 'Национальный Банк РК', rates };
  } catch (e) { /* запасной источник */ }
  try {
    const d = new Date(Date.now() + 5 * 3600e3), f = String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
    const rates = parse(await get('https://nationalbank.kz/rss/get_rates.cfm?fdate=' + f, 1800));
    if (rates.length) return { date: f, source: 'Национальный Банк РК', rates };
  } catch (e) { /* третий источник */ }
  const j = await get('https://open.er-api.com/v6/latest/KZT', 1800, 'json');
  if (!j || !j.rates) throw new Error('Курсы временно недоступны');
  const rates = Object.entries(j.rates).filter(([c, v]) => c !== 'KZT' && v > 0).map(([code, v]) => ({ code, rate: Math.round(1 / v * 100) / 100, quant: 1, change: 0 }));
  return { date: j.time_last_update_utc, source: 'Рыночный курс (не официальный курс Нацбанка)', unofficial: true, rates };
}

async function trends() {
  const xml = await get('https://trends.google.com/trending/rss?geo=KZ', 1800);
  const list = items(xml).map(x => ({
    title: dec(tag(x, 'title')), traffic: tag(x, 'ht:approx_traffic'), date: tag(x, 'pubDate'),
    news: (x.match(/<ht:news_item>[\s\S]*?<\/ht:news_item>/g) || []).slice(0, 2).map(n => ({ title: dec(tag(n, 'ht:news_item_title')), url: tag(n, 'ht:news_item_url'), source: tag(n, 'ht:news_item_source') }))
  })).filter(t => t.title);
  return { source: 'Google Trends', list };
}

const SYMBOLS = {
  'BZ=F': 'Нефть Brent', 'CL=F': 'Нефть WTI', 'NG=F': 'Природный газ', 'GC=F': 'Золото', 'SI=F': 'Серебро', 'HG=F': 'Медь', 'PL=F': 'Платина', 'PA=F': 'Палладий',
  '^GSPC': 'S&P 500', '^IXIC': 'NASDAQ', '^DJI': 'Dow Jones', '^GDAXI': 'DAX (Германия)', '^FTSE': 'FTSE 100 (Великобритания)', '^N225': 'Nikkei 225 (Япония)',
  '000001.SS': 'Шанхай Composite', '^HSI': 'Hang Seng (Гонконг)', 'DX-Y.NYB': 'Индекс доллара', 'BTC-USD': 'Bitcoin'
};
async function quote(sym) {
  const d = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=15m`, 600, 'json');
  const m = d && d.chart && d.chart.result && d.chart.result[0] && d.chart.result[0].meta;
  if (!m || !isFinite(m.regularMarketPrice)) throw new Error('нет данных ' + sym);
  const prev = m.previousClose || m.chartPreviousClose;
  return { sym, name: SYMBOLS[sym], price: m.regularMarketPrice, prev, change: prev ? (m.regularMarketPrice / prev - 1) * 100 : null, cur: m.currency, time: m.regularMarketTime ? m.regularMarketTime * 1000 : null };
}
async function quotes(list) {
  const syms = (list || Object.keys(SYMBOLS).join(',')).split(',').filter(s => SYMBOLS[s]).slice(0, 20);
  const res = await Promise.allSettled(syms.map(quote));
  const ok = res.filter(r => r.status === 'fulfilled').map(r => r.value);
  if (!ok.length) throw new Error('Котировки временно недоступны');
  return { source: 'Yahoo Finance (задержка до 15 мин)', quotes: ok };
}

async function kase() {
  const html = await get('https://kase.kz/ru/', 900);
  const txt = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const pick = (label) => {
    const i = txt.indexOf(label); if (i < 0) return null;
    const m = txt.slice(i + label.length, i + label.length + 160).match(/(-?[\d\s]+,\d+)\s*([+\-−]?\s*[\d,]+\s*%)?\s*(\d{1,2}\s+[а-яё]+\.?\s+\d{4},?\s*\d{1,2}:\d{2})?/i);
    if (!m) return null;
    return { value: parseFloat(m[1].replace(/\s/g, '').replace(',', '.')), change: m[2] ? parseFloat(m[2].replace(/\s/g, '').replace('−', '-').replace(',', '.')) : null, time: m[3] || '' };
  };
  const out = { source: 'Казахстанская фондовая биржа (KASE)', index: pick('Индекс KASE'), usd: pick('USDKZT_TOM'), eur: pick('EURKZT_TOM'), rub: pick('RUBKZT_TOM'), cny: pick('CNYKZT_TOM') };
  if (!out.index && !out.usd) throw new Error('KASE: не удалось прочитать страницу');
  return out;
}

async function air(dbg, env) {
  // Самолёты над Казахстаном. Открытые сети приёмников ADS-B: над Казахстаном их мало, поэтому видны не все борта.
  // 1) OpenSky — если в Cloudflare заданы бесплатные ключи OPENSKY_ID и OPENSKY_SECRET (без ключей облачные адреса не пускают);
  // 2) adsb.lol — опрашиваем сеткой точек по всей стране. airplanes.live и adsb.fi облачные адреса не пускают (403).
  const log = [];
  if (env && env.OPENSKY_ID && env.OPENSKY_SECRET) {
    try {
      const tr = await fetch('https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials&client_id=' + encodeURIComponent(env.OPENSKY_ID) + '&client_secret=' + encodeURIComponent(env.OPENSKY_SECRET), signal: AbortSignal.timeout(6000) });
      const tk = (await tr.json()).access_token;
      const d = await get('https://opensky-network.org/api/states/all?lamin=40.5&lomin=46.4&lamax=55.5&lomax=87.4', 120, 'json', { authorization: 'Bearer ' + tk }, 8000);
      if (d && Array.isArray(d.states) && d.states.length) return {
        source: 'OpenSky Network', time: d.time * 1000,
        planes: d.states.filter(s => s[5] != null && s[6] != null).slice(0, 600).map(s => ({ id: s[0], cs: (s[1] || '').trim(), from: s[2], lon: s[5], lat: s[6], alt: s[7] != null ? Math.round(s[7]) : null, spd: s[9] != null ? Math.round(s[9] * 3.6) : null, hdg: s[10] != null ? Math.round(s[10]) : 0, gnd: !!s[8] }))
      };
    } catch (e) { log.push('opensky: ' + e.message); }
  }
  const pts = [];
  for (let la = 41.5; la <= 55; la += 3.4) for (let lo = 48; lo <= 86; lo += 5.2) pts.push([+la.toFixed(2), +lo.toFixed(2)]);
  const res = await Promise.allSettled(pts.map(([la, lo]) => get(`https://api.adsb.lol/v2/point/${la}/${lo}/250`, 120, 'json', {}, 7000)));
  const map = new Map();
  res.forEach(r => { const list = r.status === 'fulfilled' && r.value && (r.value.ac || r.value.aircraft); if (list) list.forEach(a => { if (a.lat != null && !map.has(a.hex)) map.set(a.hex, { id: a.hex, cs: (a.flight || '').trim(), from: a.r || '', lon: a.lon, lat: a.lat, alt: typeof a.alt_baro === 'number' ? Math.round(a.alt_baro * 0.3048) : null, spd: a.gs != null ? Math.round(a.gs * 1.852) : null, hdg: Math.round(a.track || 0), gnd: a.alt_baro === 'ground' }); }); });
  const okN = res.filter(r => r.status === 'fulfilled').length;
  if (dbg) return { log, points: pts.length, res: res.map(r => r.status === 'fulfilled' ? 'ok ' + ((r.value.ac || r.value.aircraft || []).length) : String(r.reason && r.reason.message).slice(0, 80)) };
  if (!okN) throw new Error('Данные о самолётах временно недоступны');
  return { source: 'ADS-B (adsb.lol)', time: Date.now(), planes: [...map.values()].slice(0, 600) };
}

async function flight(q) {
  // Поиск рейса по позывному (ICAO, например KZR851). Код IATA крупных казахстанских авиакомпаний переводим в ICAO.
  q = String(q || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (q.length < 3) throw new Error('Введите номер рейса');
  const IATA = { KC: 'KZR', DV: 'VSV', IQ: 'QAZ', SU: 'AFL', TK: 'THY', PC: 'PGT', HY: 'UZB', FZ: 'FDB', EK: 'UAE', QR: 'QTR', LH: 'DLH', CZ: 'CSN', MU: 'CES', CA: 'CCA', KE: 'KAL', OZ: 'AAR', LO: 'LOT', J2: 'AHY', S7: 'SBI', UT: 'UTA', DP: 'PBD', G9: 'ABY' };
  const m = q.match(/^([A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
  const cands = [...new Set([q, m && IATA[m[1]] ? IATA[m[1]] + m[2] : null].filter(Boolean))];
  for (const c of cands) {
    try {
      const d = await get(`https://api.adsb.lol/v2/callsign/${c}`, 60, 'json', {}, 7000);
      const a = (d && (d.ac || [])).find(x => x.lat != null);
      if (a) return { found: true, q, callsign: (a.flight || c).trim(), reg: a.r || '', type: a.t || '', lat: a.lat, lon: a.lon, alt: typeof a.alt_baro === 'number' ? Math.round(a.alt_baro * 0.3048) : null, spd: a.gs != null ? Math.round(a.gs * 1.852) : null, hdg: Math.round(a.track || 0), gnd: a.alt_baro === 'ground' };
    } catch (e) { /* следующий вариант */ }
  }
  return { found: false, q, tried: cands };
}

async function post(track) {
  if (!/^[A-Z]{2}\d{9}[A-Z]{2}$|^[A-Z0-9]{8,20}$/.test(track)) throw new Error('Неверный трек-номер');
  const h = { Accept: 'application/json', Referer: 'https://post.kz/services/postal/' + track };
  const [info, ev] = await Promise.allSettled([
    get(`https://post.kz/external-api/tracking/api/v2/${track}`, 300, 'json', h),
    get(`https://post.kz/external-api/tracking/api/v2/${track}/events`, 300, 'json', h)
  ]);
  if (info.status !== 'fulfilled' && ev.status !== 'fulfilled') throw new Error('Казпочта не отдала данные');
  return { source: 'АО «Казпочта»', track, info: info.value || null, events: ev.value || null };
}

// Новости — RSS казахстанских изданий (официальные ленты для агрегаторов).
const FEEDS = [
  ['Tengrinews', 'https://tengrinews.kz/news.rss'],
  ['Inform.kz', 'https://www.inform.kz/rss/ru.xml'],
  ['Курсив', 'https://kz.kursiv.media/feed/'],
  ['NUR.KZ', 'https://www.nur.kz/rss/all.rss']
];
async function news(debug) {
  const res = await Promise.allSettled(FEEDS.map(([n, u]) => get(u, 900).then(xml => items(xml).slice(0, 25).map(x => ({ title: dec(tag(x, 'title')), url: dec(tag(x, 'link') || tag(x, 'guid')), source: n, date: tag(x, 'pubDate') || tag(x, 'dc:date') })))));
  const status = FEEDS.map(([n], i) => [n, res[i].status === 'fulfilled' ? res[i].value.length : String(res[i].reason && res[i].reason.message || 'fail')]);
  if (debug) return { status };
  const seen = new Set(), list = [];
  res.forEach(r => r.status === 'fulfilled' && r.value.forEach(it => { const k = it.title.toLowerCase().slice(0, 60); if (it.title && it.url && !seen.has(k)) { seen.add(k); list.push(it); } }));
  list.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  if (!list.length) throw new Error('Ленты новостей недоступны');
  return { source: 'RSS казахстанских СМИ', feeds: status.filter(x => typeof x[1] === 'number' && x[1] > 0).map(x => x[0]), list: list.slice(0, 80) };
}

// Футбол — открытые табло ESPN: счета, статус матча, голы; турнирные таблицы.
const LEAGUES = {"eng.1": "АПЛ", "eng.2": "Чемпионшип", "eng.3": "Лига 1 (Англия)", "eng.fa": "Кубок Англии", "eng.league_cup": "Кубок Лиги", "esp.1": "Ла Лига", "esp.2": "Сегунда", "esp.copa_del_rey": "Кубок Короля", "esp.super_cup": "Суперкубок Испании", "ger.1": "Бундеслига", "ger.2": "Бундеслига 2", "ger.dfb_pokal": "Кубок Германии", "ita.1": "Серия А", "ita.2": "Серия B", "ita.coppa_italia": "Кубок Италии", "ita.super_cup": "Суперкубок Италии", "fra.1": "Лига 1", "fra.2": "Лига 2", "fra.coupe_de_france": "Кубок Франции", "uefa.champions": "Лига чемпионов", "uefa.europa": "Лига Европы", "uefa.europa.conf": "Лига конференций", "uefa.nations": "Лига наций", "uefa.super_cup": "Суперкубок УЕФА", "ned.1": "Нидерланды", "por.1": "Португалия", "tur.1": "Турция", "rus.1": "Россия", "sco.1": "Шотландия", "bel.1": "Бельгия", "ksa.1": "Саудовская Аравия", "usa.1": "MLS (США)", "bra.1": "Бразилия", "arg.1": "Аргентина", "fifa.world": "Чемпионат мира", "uefa.euro": "Чемпионат Европы", "fifa.worldq.uefa": "Отбор ЧМ (Европа)", "fifa.cwc": "Клубный ЧМ", "fifa.friendly": "Товарищеские сборных"};
async function scores(league, dates) {
  if (!LEAGUES[league]) throw new Error('Неизвестная лига');
  const q = /^\d{8}(-\d{8})?$/.test(dates || '') ? `?dates=${dates}&limit=200` : '';
  const d = await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard${q}`, 60, 'json');
  const ev = (d.events || []).map(e => {
    const c = (e.competitions || [])[0] || {}, st = (c.status || e.status || {}), t = st.type || {};
    const side = k => { const x = (c.competitors || []).find(z => z.homeAway === k) || {}; return { name: x.team && (x.team.shortDisplayName || x.team.displayName), logo: x.team && x.team.logo, score: x.score, win: x.winner, id: x.id }; };
    const goals = (c.details || []).filter(g => g.scoringPlay).map(g => ({ min: g.clock && g.clock.displayValue, team: g.team && g.team.id, who: g.athletesInvolved && g.athletesInvolved[0] && g.athletesInvolved[0].shortName, og: g.ownGoal, pen: g.penaltyKick }));
    const reds = (c.details || []).filter(g => g.redCard).map(g => ({ min: g.clock && g.clock.displayValue, team: g.team && g.team.id, who: g.athletesInvolved && g.athletesInvolved[0] && g.athletesInvolved[0].shortName }));
    return { id: e.id, date: e.date, state: t.state, done: t.completed, clock: st.displayClock, detail: t.shortDetail, home: side('home'), away: side('away'), goals, reds, venue: c.venue && c.venue.fullName, note: (c.notes || [])[0] && c.notes[0].headline };
  });
  const L = (d.leagues || [])[0] || {};
  return { source: 'ESPN', league, name: LEAGUES[league], season: L.season && L.season.displayName, calendar: (L.calendar || []).map(x => typeof x === 'string' ? x.slice(0, 10) : null).filter(Boolean), events: ev };
}
async function table(league) {
  if (!LEAGUES[league]) throw new Error('Неизвестная лига');
  const d = await get(`https://site.api.espn.com/apis/v2/sports/soccer/${league}/standings`, 900, 'json');
  const groups = (d.children || [d]).map(g => ({
    name: g.name, rows: ((g.standings && g.standings.entries) || []).map(r => {
      const v = n => { const x = (r.stats || []).find(s => s.name === n || s.type === n); return x ? x.displayValue : ''; };
      return { team: r.team && (r.team.shortDisplayName || r.team.displayName), logo: r.team && r.team.logos && r.team.logos[0] && r.team.logos[0].href, rank: v('rank'), gp: v('gamesPlayed'), w: v('wins'), d: v('ties'), l: v('losses'), gf: v('pointsFor'), ga: v('pointsAgainst'), gd: v('pointDifferential'), pts: v('points'), note: r.note && r.note.description, color: r.note && r.note.color };
    }).sort((a, b) => (+a.rank || 99) - (+b.rank || 99))
  })).filter(g => g.rows.length);
  if (!groups.length) throw new Error('Таблица недоступна');
  return { source: 'ESPN', league, name: LEAGUES[league], groups };
}
const SPORT_FEEDS = [
  ['Championat', 'https://www.championat.com/rss/news/football/'],
  ['Sports.kz', 'https://www.sports.kz/rss']
];
async function sportnews(debug) {
  const res = await Promise.allSettled(SPORT_FEEDS.map(([n, u]) => get(u, 900).then(xml => items(xml).slice(0, 30).map(x => ({ title: dec(tag(x, 'title')), url: dec(tag(x, 'link') || tag(x, 'guid')), source: n, date: tag(x, 'pubDate') })))));
  const status = SPORT_FEEDS.map(([n], i) => [n, res[i].status === 'fulfilled' ? res[i].value.length : String(res[i].reason && res[i].reason.message || 'fail')]);
  if (debug) return { status };
  const seen = new Set(), list = [];
  res.forEach(r => r.status === 'fulfilled' && r.value.forEach(it => { const k = it.title.toLowerCase().slice(0, 60); if (it.title && it.url && !seen.has(k)) { seen.add(k); list.push(it); } }));
  list.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  if (!list.length) throw new Error('Спортивные ленты недоступны');
  return { source: 'RSS спортивных СМИ', list: list.slice(0, 60) };
}

// Погода: MET Norway (api.met.no) — бесплатно и для коммерческих сайтов по лицензии CC BY 4.0, с подписью «Данные: MET Norway».
const MET_UA = { 'User-Agent': 'toolo-kz.pages.dev https://toolo-kz.pages.dev/o-proekte' };
// коды MET Norway → коды WMO, с которыми работают значки на сайте
function wmo(sym) {
  const s = String(sym || '').replace(/_(day|night|polartwilight)$/, '');
  if (!s) return null;
  if (/thunder/.test(s)) return 95;
  if (s === 'clearsky') return 0; if (s === 'fair') return 1; if (s === 'partlycloudy') return 2; if (s === 'cloudy') return 3; if (s === 'fog') return 45;
  const heavy = /^heavy/.test(s), light = /^light/.test(s), show = /showers/.test(s);
  if (/snow/.test(s)) return show ? (heavy ? 86 : 85) : heavy ? 75 : light ? 71 : 73;
  if (/sleet/.test(s)) return heavy ? 67 : 66;
  if (/rain/.test(s)) return show ? (heavy ? 82 : light ? 80 : 81) : heavy ? 65 : light ? 61 : 63;
  return 3;
}
const coords = (lat, lon) => {
  lat = Math.round(parseFloat(lat) * 100) / 100; lon = Math.round(parseFloat(lon) * 100) / 100;
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error('Неверные координаты');
  return [lat, lon];
};
// часовой пояс города: Казахстан — UTC+5, для остальных — по долготе (ориентировочно)
const tzOf = (lat, lon) => (lat > 40 && lat < 56 && lon > 46 && lon < 88) ? 5 : Math.round(lon / 15);
async function metno(lat, lon) {
  const m = await get(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`, 900, 'json', MET_UA);
  const ts = m && m.properties && m.properties.timeseries;
  if (!ts || !ts.length) throw new Error('Погода недоступна');
  return ts;
}
const feels = (t, w) => t <= 10 && w > 1.3 ? Math.round((13.12 + 0.6215 * t - 11.37 * Math.pow(w * 3.6, 0.16) + 0.3965 * t * Math.pow(w * 3.6, 0.16)) * 10) / 10 : t;
async function weather(lat, lon) {
  [lat, lon] = coords(lat, lon);
  const t = (await metno(lat, lon))[0], i = t.data.instant.details, sym = t.data.next_1_hours && t.data.next_1_hours.summary.symbol_code;
  return { source: 'MET Norway', temp: i.air_temperature, wind: i.wind_speed, hum: i.relative_humidity, code: wmo(sym) };
}
async function forecast(lat, lon) {
  [lat, lon] = coords(lat, lon);
  const tz = tzOf(lat, lon), ts = await metno(lat, lon);
  const loc = iso => new Date(Date.parse(iso) + tz * 3600e3).toISOString().slice(0, 16); // местное время города
  const sym = x => (x.next_1_hours || x.next_6_hours || x.next_12_hours || {}).summary;
  const c = ts[0].data.instant.details;
  const cur = { temp: c.air_temperature, feels: feels(c.air_temperature, c.wind_speed), wind: c.wind_speed, dir: c.wind_from_direction, hum: c.relative_humidity,
    pres: c.air_pressure_at_sea_level, code: wmo((sym(ts[0].data) || {}).symbol_code), time: loc(ts[0].time) };
  const hours = ts.filter(x => x.data.next_1_hours).slice(0, 24).map(x => ({ t: loc(x.time), temp: x.data.instant.details.air_temperature, code: wmo(x.data.next_1_hours.summary.symbol_code), mm: x.data.next_1_hours.details.precipitation_amount || 0 }));
  const days = {};
  ts.forEach(x => {
    const l = loc(x.time), d = l.slice(0, 10), h = +l.slice(11, 13), v = x.data.instant.details.air_temperature, D = days[d] || (days[d] = { d, max: -99, min: 99, mm: 0, code: null, ch: 99 });
    D.max = Math.max(D.max, v); D.min = Math.min(D.min, v);
    const p = x.data.next_1_hours || x.data.next_6_hours;
    if (p && p.details) D.mm += x.data.next_1_hours ? p.details.precipitation_amount || 0 : (h % 6 === 0 ? p.details.precipitation_amount || 0 : 0);
    const s6 = x.data.next_6_hours || x.data.next_1_hours;
    if (s6 && Math.abs(h - 12) < D.ch) { D.ch = Math.abs(h - 12); D.code = wmo(s6.summary.symbol_code); }
  });
  const list = Object.values(days).filter(D => D.max > -99).slice(0, 7).map(D => ({ d: D.d, max: D.max, min: D.min, mm: Math.round(D.mm * 10) / 10, code: D.code }));
  let sun = null;
  try {
    const off = (tz >= 0 ? '+' : '-') + String(Math.abs(tz)).padStart(2, '0') + ':00';
    const r = await get(`https://api.met.no/weatherapi/sunrise/3.0/sun?lat=${lat}&lon=${lon}&date=${cur.time.slice(0, 10)}&offset=${off}`, 21600, 'json', MET_UA);
    const p = r && r.properties;
    if (p && p.sunrise && p.sunset) sun = { rise: String(p.sunrise.time).slice(11, 16), set: String(p.sunset.time).slice(11, 16) };
  } catch (e) { /* без восхода */ }
  return { source: 'MET Norway', tz, cur, hours, days: list, sun };
}
// Поиск города: OpenStreetMap Nominatim, ответ хранится в кэше месяц
async function geo(q) {
  q = String(q || '').trim().slice(0, 80);
  if (q.length < 2) throw new Error('Введите город');
  const r = await get(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&limit=1&accept-language=ru&featureType=settlement`, 2592000, 'json', MET_UA);
  const p = r && r[0];
  if (!p) return { found: false };
  const a = String(p.display_name || '').split(',').map(x => x.trim());
  return { found: true, name: p.name || a[0], country: a[a.length - 1] || '', lat: +p.lat, lon: +p.lon, source: '© OpenStreetMap' };
}

// ТВ: официальные YouTube-каналы телеканалов. Находим ID канала и текущий прямой эфир (если идёт).
const TV = {
  '24kz': '/channel/UCnAFKvDuqBGkIfV8Vn0J_CQ', khabar: '/c/KhabarSHOWTV', qazsport: '/user/kazsporttv', atameken: '/c/atamekentv',
  qazaqstan: '/@QazaqstanTV', kanal31: '/@31kanal', kazakhfilm: '/@kazakhfilm', balapan: '/user/balapantv',
  euronews: '/@euronewsru', dw: '/@dwrussian', jibekjoly: '/@JibekJolyTV', eltv: '/@ElArnaTV'
};
async function ytOne(path) {
  const html = await get('https://www.youtube.com' + path + '/live', 600, 'text', { Cookie: 'CONSENT=YES+cb; SOCS=CAI' });
  const ch = (html.match(/"externalId":"(UC[\w-]{22})"/) || html.match(/itemprop="identifier" content="(UC[\w-]{22})"/) || html.match(/"channelId":"(UC[\w-]{22})"/) || [])[1] || null;
  const vid = (html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/) || [])[1] || null;
  const live = !!vid && /"isLiveNow":true|"isLive":true/.test(html);
  const title = ((html.match(/<meta name="title" content="([^"]*)"/) || html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/ - YouTube$/, '');
  return { channel: ch, live: live ? vid : null, title: dec(title) };
}
async function tv(ids) {
  const list = (ids || Object.keys(TV).join(',')).split(',').filter(k => TV[k]).slice(0, 20);
  const res = await Promise.allSettled(list.map(k => ytOne(TV[k])));
  const out = {};
  list.forEach((k, i) => { out[k] = res[i].status === 'fulfilled' ? res[i].value : { error: String(res[i].reason && res[i].reason.message || 'fail') }; });
  return { source: 'YouTube', channels: out };
}

const SOURCES = {
  news: { ttl: 900, run: u => news(u.searchParams.get('debug')) },
  nbk: { ttl: 1800, run: () => nbk() },
  trends: { ttl: 1800, run: () => trends() },
  quotes: { ttl: 600, run: u => quotes(u.searchParams.get('list')) },
  kase: { ttl: 900, run: () => kase() },
  air: { ttl: 120, run: (u, env) => air(u.searchParams.get('debug'), env) },
  flight: { ttl: 60, run: u => flight(u.searchParams.get('q')) },
  scores: { ttl: 60, run: u => scores(u.searchParams.get('l') || 'eng.1', u.searchParams.get('d')) },
  table: { ttl: 900, run: u => table(u.searchParams.get('l') || 'eng.1') },
  sportnews: { ttl: 900, run: u => sportnews(u.searchParams.get('debug')) },
  weather: { ttl: 900, run: u => weather(u.searchParams.get('lat'), u.searchParams.get('lon')) },
  forecast: { ttl: 900, run: u => forecast(u.searchParams.get('lat'), u.searchParams.get('lon')) },
  geo: { ttl: 2592000, run: u => geo(u.searchParams.get('q')) },
  tv: { ttl: 600, run: u => tv(u.searchParams.get('c')) },
  // главная: погода в Астане и курсы одним запросом вместо двух
  home: { ttl: 600, run: async () => { const [w, n] = await Promise.allSettled([weather('51.1605', '71.4704'), nbk()]); return { weather: w.status === 'fulfilled' ? w.value : null, nbk: n.status === 'fulfilled' ? n.value : null }; } },
  post: { ttl: 300, run: u => post((u.searchParams.get('t') || '').toUpperCase().replace(/\s/g, '')) }
};

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const s = SOURCES[url.searchParams.get('s')];
  if (!s) return json({ error: 'unknown_source' }, 0, 400);
  // готовый ответ хранится в кэше Cloudflare: повторный запрос не ходит к источникам и почти не тратит время
  const cache = typeof caches !== 'undefined' && !url.searchParams.get('debug') ? caches.default : null;
  const key = new Request(url.toString(), { method: 'GET' });
  if (cache) { try { const hit = await cache.match(key); if (hit) return hit; } catch (e) { /* без кэша */ } }
  try {
    const res = json(await s.run(url, env), s.ttl);
    if (cache && s.ttl) { try { const put = cache.put(key, res.clone()); if (waitUntil) waitUntil(put); else await put; } catch (e) { /* без кэша */ } }
    return res;
  }
  catch (e) { return json({ error: 'upstream', message: String(e.message || e) }, 0, 502); }
}
export async function onRequestOptions() { return new Response(null, { headers: HDR }); }
