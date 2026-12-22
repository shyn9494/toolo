// Cloudflare Pages Function — прокси к открытым данным data.egov.kz
//
// GET /api/egov?ds=<набор>&source=<json>[&v=<версия>|latest][&meta=1]
//   ds     — только наборы из ALLOWED (чтобы ключ не использовали для чужих запросов)
//   v      — версия набора; по умолчанию "latest": прокси сам находит свежую выгрузку
//   meta=1 — ответ в виде { version, updated, title, description, owner, fields:[{key,label}], items:[...] }
//
// Ключ хранится в переменной окружения EGOV_API_KEY (Settings → Variables and secrets)
// и во фронтенд не попадает. Условия портала: ≤ 40 запросов в минуту, данные без изменений,
// ссылка на data.egov.kz — поэтому ответы кешируются на краю Cloudflare.

const EGOV = 'https://data.egov.kz';
const ALLOWED = new Set([
  'kato', 'oked', 'okd', 'oked_2019',  // классификаторы КАТО и ОКЭД (проверка наличия)
  'oblystar_men_kalalar_boiynsha_2', // операторы техосмотра (проверка)
  'gbd_ul',                          // юрлица, филиалы, представительства (Минюст)
  'darmensiz_boryshkerlerdin_tizi3', // несостоятельные должники / банкроты (КГД)
  '01102016_zhylgy_kezenine_tuy',    // долги по таможенным платежам и налогам > 4 мес. (КГД)
  'gosudarstvenniy_reestr_lekarst',  // госреестр лекарственных средств
  'advokattar_tizimi14',             // список адвокатов
  'areketsiz_dep_tanylgandardan_s',  // бездействующие налогоплательщики (КГД)
  'tirkeu_zharamsyz_dep_tanylgan_',  // регистрация признана недействительной (КГД)
  'zandy_meken-zhaiy_boiynsha_zho',  // отсутствуют по юридическому адресу (КГД)
  '01102016_zhylgy_zhagdaiga_sa',    // налоговые должники: ИП, нотариусы, ЧСИ, адвокаты > 10 МРП (КГД)
  '01102016_zhylgy_zhagdaiga_sa1'    // налоговые должники: юрлица > 150 МРП (КГД)
]);
const MAX_SIZE = 50;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=300'
};
// Ошибки не кэшируем, чтобы временный сбой портала не «залипал» на 5 минут.
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: (status === 200 && !obj.error) ? CORS : { ...CORS, 'Cache-Control': 'no-store' }
});

export async function onRequestOptions() {
  return new Response(null, { headers: CORS });
}

// Актуальные версии на 09.12.2026 — опора, если страницу портала прочитать не удалось.
// Функция всё равно проверяет, не вышла ли выгрузка новее (v+1, v+2, ...).
const KNOWN = {
  gbd_ul: 1,
  darmensiz_boryshkerlerdin_tizi3: 154,
  '01102016_zhylgy_kezenine_tuy': 69,
  gosudarstvenniy_reestr_lekarst: 73,
  advokattar_tizimi14: 15,
  areketsiz_dep_tanylgandardan_s: 93,
  tirkeu_zharamsyz_dep_tanylgan_: 85,
  'zandy_meken-zhaiy_boiynsha_zho': 122,
  '01102016_zhylgy_zhagdaiga_sa': 53,
  '01102016_zhylgy_zhagdaiga_sa1': 91
};
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Accept': 'text/html,application/json;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ru-RU,ru;q=0.9'
};

// Подписи полей из паспортов наборов (getmeta) — на случай, если паспорт недоступен.
const FALLBACK_FIELDS = {
  gbd_ul: [['bin','БИН'],['nameru','Наименование'],['namekz','Атауы (каз.)'],['director','Руководитель'],['statusru','Статус'],['datereg','Дата регистрации'],['okedru','Основной вид деятельности (ОКЭД)'],['addressru','Юридический адрес'],['addresskz','Мекенжайы (каз.)'],['okedkz','Қызмет түрі (каз.)'],['statuskz','Мәртебесі (каз.)'],['id','ID записи']],
  darmensiz_boryshkerlerdin_tizi3: [['номер/нөмірі','Номер'],['2','РНН/БИН'],['3','БИН/БСН'],['4','Наименование банкрота'],['5','Борышкердің атауы'],['6','Область'],['7','Аймақ'],['8','Дата решения суда о признании должника банкротом'],['9','Дата вступления решения суда в законную силу'],['10','Вид деятельности'],['11','Қызмет түрі'],['12','Ф.И.О. руководителя'],['13','Басшының аты, тегі'],['14','Наименование (Ф.И.О.) учредителей'],['15','Құрылтайшының атауы']],
  '01102016_zhylgy_kezenine_tuy': [['id','№ п/п'],['name1','Наименование плательщика'],['labelru','ИИН/БИН'],['name2','Ф.И.О. руководителя'],['name','Наименование ДГД'],['keden','Общая сумма задолженности по таможенным платежам, налогам и пеням (тенге)']]
};

async function versionExists(ds, n) {
  try {
    const r = await fetch(`${EGOV}/datasets/getmeta?index=${encodeURIComponent(ds)}&version=v${n}`, {
      headers: BROWSER_HEADERS, cf: { cacheTtl: 21600, cacheEverything: true }
    });
    if (!r.ok) return false;
    const j = await r.json();
    return !!(j && j.fields && Object.keys(j.fields).length);
  } catch (e) { return false; }
}

// Наборы, у которых новые выгрузки на портале пустые: берём последнюю полную.
// Реестр лекарств: v61–v73 опубликованы без записей, полный реестр — v60.
const PINNED = { gosudarstvenniy_reestr_lekarst: 'v60' };

// Портал местами даёт технические подписи (или ошибочные) — показываем понятные.
const LABEL_FIX = {
  gosudarstvenniy_reestr_lekarst: {
    number: 'Регистрационный номер', tradename: 'Торговое наименование', 'сountry': 'Страна',
    registrationdate: 'Дата регистрации', term: 'Срок действия регистрации', id: 'Тип',
    type: 'Лекарственная форма', manufacturer: 'Производитель'
  },
  advokattar_tizimi14: { 'datavstupleniyavкоllegiyu': 'Дата вступления в коллегию адвокатов' }
};

// Найденную версию храним в кэше Cloudflare 6 часов, чтобы не опрашивать портал на каждый запрос.
async function resolveLatest(ds) {
  if (PINNED[ds]) return PINNED[ds];
  const ck = new Request(`https://toolo-cache.local/egov-version/${encodeURIComponent(ds)}`);
  try { const hit = await caches.default.match(ck); if (hit) return await hit.text(); } catch (e) {}
  const v = await findLatest(ds);
  if (v) { try { await caches.default.put(ck, new Response(v, { headers: { 'Cache-Control': 'max-age=21600' } })); } catch (e) {} }
  return v;
}

async function findLatest(ds) {
  let best = KNOWN[ds] || 0;
  // 1) номер версии со страницы набора (".../api/v4/<ds>/v154?apiKey=...")
  try {
    const r = await fetch(`${EGOV}/datasets/view?index=${encodeURIComponent(ds)}`, {
      headers: BROWSER_HEADERS, cf: { cacheTtl: 21600, cacheEverything: true }
    });
    if (r.ok) {
      const m = (await r.text()).match(new RegExp('/api/v4/' + ds + '/v(\\d+)'));
      if (m) best = Math.max(best, parseInt(m[1], 10));
    }
  } catch (e) { /* страница недоступна — остаёмся на известной версии */ }
  // 2) не вышла ли новая выгрузка после известной версии
  for (let i = 0; i < 3 && best > 1; i++) {
    if (await versionExists(ds, best + 1)) best += 1; else break;
  }
  return best ? 'v' + best : null;
}

async function getMeta(ds, v) {
  const r = await fetch(`${EGOV}/datasets/getmeta?index=${encodeURIComponent(ds)}&version=${encodeURIComponent(v)}`, {
    headers: BROWSER_HEADERS, cf: { cacheTtl: 21600, cacheEverything: true }
  });
  if (!r.ok) return null;
  try { return await r.json(); } catch (e) { return null; }
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const ds = url.searchParams.get('ds') || '';
  let v = url.searchParams.get('v') || 'latest';
  const wantMeta = url.searchParams.get('meta') === '1';
  const key = env.EGOV_API_KEY;

  if (!ALLOWED.has(ds)) return json({ error: 'not_allowed', message: 'Этот набор данных не подключён к toolo' }, 400);
  if (!key) return json({ error: 'no_key', message: 'API-ключ egov не настроен. Добавь переменную EGOV_API_KEY в Settings → Variables and secrets и сделай новый деплой.' });
  if (!/^(latest|v\d+)$/.test(v)) return json({ error: 'bad_version', message: 'Неверная версия набора' }, 400);

  let source;
  try { source = JSON.parse(url.searchParams.get('source') || '{"size":20}'); }
  catch (e) { return json({ error: 'bad_source', message: 'Неверный запрос' }, 400); }
  if (typeof source !== 'object' || source === null) source = {};
  source.size = Math.min(Math.max(parseInt(source.size, 10) || 20, 1), MAX_SIZE);

  try {
    if (v === 'latest') {
      v = await resolveLatest(ds);
      if (!v) return json({ error: 'no_version', message: 'Не удалось определить актуальную версию набора на data.egov.kz' }, 502);
    }
    const api = `${EGOV}/api/v4/${ds}/${v}?apiKey=${encodeURIComponent(key)}&source=${encodeURIComponent(JSON.stringify(source))}`;
    const [dataRes, meta] = await Promise.all([
      fetch(api, { headers: { Accept: 'application/json' }, cf: { cacheTtl: 300, cacheEverything: true } }),
      wantMeta ? getMeta(ds, v) : Promise.resolve(null)
    ]);
    const text = await dataRes.text();
    let data;
    try { data = JSON.parse(text); } catch (e) { return json({ error: 'bad_response', message: 'Портал вернул неожиданный ответ' }, 502); }

    if (!Array.isArray(data)) {
      // egov отдаёт ошибки объектом: {"error":"...","status":"404"}
      return json({ error: 'egov_error', message: String(data.error || 'ошибка портала'), version: v }, dataRes.ok ? 502 : dataRes.status);
    }
    if (!wantMeta) return json(data);

    const fields = meta && meta.fields
      ? Object.entries(meta.fields)
          .map(([k, f]) => ({ key: k, label: (f.labelRu || k).trim(), order: f.orderNumber || 0 }))
          .sort((a, b) => a.order - b.order)
          .map(({ key, label }) => ({ key, label }))
      : (FALLBACK_FIELDS[ds] || []).map(([key, label]) => ({ key, label }));
    const fix = LABEL_FIX[ds] || {};
    fields.forEach(f => { if (fix[f.key]) f.label = fix[f.key]; });
    return json({
      version: v,
      updated: meta ? meta.modifiedDate : null,
      title: meta ? (meta.nameRu || '').trim() : null,
      description: meta ? (meta.descriptionRu || '').trim() : null,
      owner: meta && meta.owner ? (meta.owner.fullnameRu || '').trim() : null,
      fields,
      items: data
    });
  } catch (e) {
    return json({ error: 'fetch_failed', message: String(e) }, 502);
  }
}
