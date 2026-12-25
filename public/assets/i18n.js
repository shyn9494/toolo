/* toolo — язык интерфейса: русский (исходный), қазақша, English.
   Словарь переводит надписи интерфейса на лету; всё, чего нет в словаре, остаётся на русском. */
(function () {
  'use strict';
  const LANGS = ['ru', 'kk', 'en'], LABEL = { ru: 'RU', kk: 'ҚАЗ', en: 'EN' };
  // язык: из адреса (/kk/…, /en/…); на главной — из сохранённого выбора; остальные страницы без префикса — русские
  const PATH_LANG = (location.pathname.match(/^\/(kk|en)(\/|$)/) || [])[1];
  let lang = PATH_LANG || 'ru';
  const IS_HUB = location.pathname === '/' || location.pathname === '/index.html' || /^\/(kk|en)\/?$/.test(location.pathname);
  if (!PATH_LANG && IS_HUB) {
    let saved = 'ru'; try { saved = localStorage.getItem('toolo_lang') || 'ru'; } catch (e) {}
    if (saved === 'kk' || saved === 'en') { location.replace('/' + saved + '/' + location.search + location.hash); }
  }
  if (!LANGS.includes(lang)) lang = 'ru';
  // большой словарь интерфейса инструментов — отдельным файлом
  if (lang !== 'ru' && document.readyState === 'loading') document.write('<script src="/assets/i18n/' + lang + '.js?v=10"><\/script>');

  // [русский, қазақша, English]
  const D = [
    // меню и шапка
    ['Главная', 'Басты бет', 'Home'], ['Калькуляторы', 'Калькуляторлар', 'Calculators'], ['Проверки и статусы', 'Тексерулер мен мәртебелер', 'Checks & status'],
    ['Госреестры', 'Мемлекеттік тізілімдер', 'Government registries'], ['Справочники', 'Анықтамалықтар', 'Reference'], ['Текст и язык', 'Мәтін және тіл', 'Text & language'],
    ['Финансы и рынки', 'Қаржы және нарықтар', 'Finance & markets'], ['Ислам', 'Ислам', 'Islam'], ['Документы (PDF)', 'Құжаттар (PDF)', 'Documents (PDF)'],
    ['Инфо-панель', 'Ақпарат тақтасы', 'Info panel'], ['ИИ-инструменты', 'ЖИ құралдары', 'AI tools'], ['Путешествия', 'Саяхат', 'Travel'], ['Спорт', 'Спорт', 'Sports'],
    ['Все инструменты', 'Барлық құралдар', 'All tools'], ['Рабочий портал Казахстана', 'Қазақстанның жұмыс порталы', 'Kazakhstan work portal'],
    ['© 2026 toolo · собрано бесплатно', '© 2026 toolo · тегін', '© 2026 toolo · free'], ['Поиск по инструментам…', 'Құралдарды іздеу…', 'Search tools…'],
    ['Тема', 'Көрініс', 'Theme'], ['Загрузка раздела…', 'Бөлім жүктелуде…', 'Loading section…'],
    // главная
    ['Единый рабочий портал Казахстана: калькуляторы, проверки, госреестры и справочники — быстро, бесплатно и по актуальным данным 2026 года.',
      'Қазақстанның бірыңғай жұмыс порталы: калькуляторлар, тексерулер, мемлекеттік тізілімдер мен анықтамалықтар — жылдам, тегін және 2026 жылғы өзекті деректер бойынша.',
      'Kazakhstan’s all-in-one work portal: calculators, checks, government registries and reference data — fast, free and up to date for 2026.'],
    ['Быстрый доступ', 'Жылдам қол жеткізу', 'Quick access'], ['🧮 Калькулятор ЗП 2026', '🧮 Жалақы калькуляторы 2026', '🧮 Salary calculator 2026'],
    ['🏛️ Компания по БИН', '🏛️ БСН бойынша компания', '🏛️ Company by BIN'], ['✅ Проверка ИИН/БИН', '✅ ЖСН/БСН тексеру', '✅ IIN/BIN check'],
    ['🔤 Сумма прописью', '🔤 Соманы жазбаша', '🔤 Amount in words'], ['🕌 Намаз и кибла', '🕌 Намаз және құбыла', '🕌 Prayer times & Qibla'],
    ['Все инструменты по разделам', 'Бөлімдер бойынша барлық құралдар', 'All tools by section'], ['Открыть каталог →', 'Каталогты ашу →', 'Open catalog →'],
    ['тенге · Нацбанк', 'теңге · Ұлттық банк', 'tenge · National Bank'], ['тенге', 'теңге', 'tenge'], ['Золото, 1 г', 'Алтын, 1 г', 'Gold, 1 g'], ['тенге, биржа', 'теңге, биржа', 'tenge, exchange'],
    ['Погода · Астана', 'Ауа райы · Астана', 'Weather · Astana'], ['сейчас', 'қазір', 'now'], ['МРП / МЗП 2026', 'АЕК / ЕТЖ 2026', 'MCI / min. wage 2026'],
    // заголовки разделов
    ['Проценты, зарплата, кредиты, налоги — всё считается прямо в браузере', 'Пайыздар, жалақы, несиелер, салықтар — бәрі браузерде есептеледі', 'Percentages, salary, loans, taxes — all calculated right in your browser'],
    ['КНП, КБК, банки, базовые показатели и шаблоны', 'ТМК, БЖК, банктер, базалық көрсеткіштер және үлгілер', 'Payment codes (KNP), budget codes (KBK), banks, key indicators and templates'],
    ['ИИ-помощник', 'ЖИ-көмекші', 'AI assistant'], ['Бесплатный ИИ-чат, картинки и презентации по описанию', 'Тегін ЖИ-чат, сипаттама бойынша суреттер мен презентациялар', 'Free AI chat, images and presentations from a description'],
    ['Официальные курсы Нацбанка, KASE, металлы, нефть, топливо и криптовалюты', 'Ұлттық банктің ресми бағамдары, KASE, металдар, мұнай, отын және криптовалюталар', 'Official National Bank rates, KASE, metals, oil, fuel and crypto'],
    ['Счета матчей АПЛ, Лиги чемпионов, Лиги Европы, Ла Лиги, Серии А и других лиг, таблицы и новости', 'АПЛ, Чемпиондар лигасы, Еуропа лигасы, Ла Лига, А сериясы және басқа лигалардың есептері, кестелер мен жаңалықтар', 'Scores from the Premier League, Champions League, Europa League, La Liga, Serie A and more, tables and news'],
    ['Авиабилеты, отели, поезда, безвизовые страны и конвертер валют', 'Әуе билеттері, қонақүйлер, пойыздар, визасыз елдер және валюта айырбастау', 'Flights, hotels, trains, visa-free countries and currency converter'],
    ['Документы', 'Құжаттар', 'Documents'], ['14 инструментов для PDF прямо в браузере — файлы не покидают ваше устройство', 'Браузердегі PDF-ке арналған 14 құрал — файлдар құрылғыңыздан шықпайды', '14 PDF tools right in your browser — files never leave your device'],
    ['Погода, новости, тренды, мировое время и ТВ онлайн', 'Ауа райы, жаңалықтар, трендтер, әлем уақыты және онлайн ТВ', 'Weather, news, trends, world clock and live TV'],
    ['Время намаза, кибла, праздники, пособие по намазу и закят', 'Намаз уақыты, құбыла, мейрамдар, намаз оқу нұсқаулығы және зекет', 'Prayer times, Qibla, holidays, prayer guide and zakat'],
    ['ИИН/БИН, посылки Казпочты, справки eGov, самолёты над Казахстаном и другое', 'ЖСН/БСН, Қазпошта сәлемдемелері, eGov анықтамалары, Қазақстан үстіндегі ұшақтар және т.б.', 'IIN/BIN, Kazpost parcels, eGov certificates, planes over Kazakhstan and more'],
    ['Склонение, суммы и даты прописью на русском и казахском, переводчик, орфография и другие инструменты', 'Септеу, орыс және қазақ тілдерінде соманы мен күнді жазбаша жазу, аудармашы, емле және басқа құралдар', 'Name declension, amounts and dates in words in Russian and Kazakh, translator, spelling and more'],
    // вкладки разделов
    ['ИИ-чат', 'ЖИ-чат', 'AI chat'], ['Текст в картинку', 'Мәтіннен сурет', 'Text to image'], ['Текст в презентацию', 'Мәтіннен презентация', 'Text to slides'],
    ['ИИН / БИН', 'ЖСН / БСН', 'IIN / BIN'], ['Казпочта', 'Қазпошта', 'Kazpost'], ['Госуслуги', 'Мемлекеттік қызметтер', 'Public services'], ['Справки eGov', 'eGov анықтамалары', 'eGov certificates'],
    ['Самолёты и табло', 'Ұшақтар мен табло', 'Flights & boards'], ['Телефон и e-mail', 'Телефон және e-mail', 'Phone & e-mail'],
    ['Курсы валют', 'Валюта бағамдары', 'Exchange rates'], ['Конвертер', 'Айырбастау', 'Converter'], ['Металлы', 'Металдар', 'Metals'], ['Нефть и топливо', 'Мұнай және отын', 'Oil & fuel'],
    ['Топ-30 крипто', 'Топ-30 крипто', 'Top 30 crypto'], ['KASE и мировые рынки', 'KASE және әлемдік нарықтар', 'KASE & world markets'],
    ['Намаз и кибла', 'Намаз және құбыла', 'Prayer & Qibla'], ['Праздники', 'Мейрамдар', 'Holidays'], ['Пособие по намазу', 'Намаз нұсқаулығы', 'Prayer guide'], ['Закят', 'Зекет', 'Zakat'],
    ['Объединить', 'Біріктіру', 'Merge'], ['Фото → PDF', 'Фото → PDF', 'Photo → PDF'], ['Разделить', 'Бөлу', 'Split'], ['Страницы и поворот', 'Беттер және бұру', 'Pages & rotation'], ['Сжать', 'Сығу', 'Compress'],
    ['Подпись, печать, знак', 'Қолтаңба, мөр, белгі', 'Sign, stamp, watermark'], ['PDF → текст', 'PDF → мәтін', 'PDF → text'], ['Распознать скан (OCR)', 'Сканды тану (OCR)', 'Scan recognition (OCR)'],
    ['Сравнить документы', 'Құжаттарды салыстыру', 'Compare documents'], ['Word / текст → PDF', 'Word / мәтін → PDF', 'Word / text → PDF'],
    ['Склонение ФИО', 'ТАӘ септеу', 'Name declension'], ['Сумма прописью', 'Соманы жазбаша', 'Amount in words'], ['Дата прописью', 'Күнді жазбаша', 'Date in words'],
    ['Кириллица ↔ латиница', 'Кирилл ↔ латын', 'Cyrillic ↔ Latin'], ['Переводчик', 'Аудармашы', 'Translator'], ['Орфография', 'Емле', 'Spelling'], ['Синонимы и антонимы', 'Синонимдер мен антонимдер', 'Synonyms & antonyms'],
    ['Округление', 'Дөңгелектеу', 'Rounding'], ['Счётчик и регистр', 'Санауыш және регистр', 'Counter & case'], ['Даты и рабочие дни', 'Күндер және жұмыс күндері', 'Dates & working days'],
    ['Погода', 'Ауа райы', 'Weather'], ['Новости', 'Жаңалықтар', 'News'], ['Что ищут в Казахстане', 'Қазақстанда не іздейді', 'Trending in Kazakhstan'], ['Мировое время', 'Әлем уақыты', 'World clock'],
    ['ТВ онлайн', 'Онлайн ТВ', 'Live TV'], ['Полезные ресурсы', 'Пайдалы ресурстар', 'Useful links'],
    ['Матчи и счёт', 'Матчтар мен есеп', 'Matches & scores'], ['Турнирные таблицы', 'Турнир кестелері', 'League tables'], ['Новости футбола', 'Футбол жаңалықтары', 'Football news'],
    ['Авиабилеты', 'Әуе билеттері', 'Flights'], ['Отели', 'Қонақүйлер', 'Hotels'], ['Поезда и автобусы', 'Пойыздар мен автобустар', 'Trains & buses'], ['Безвизовые страны', 'Визасыз елдер', 'Visa-free countries'],
    ['Конвертер валют', 'Валюта айырбастау', 'Currency converter'],
    ['Зарплата', 'Жалақы', 'Salary'], ['Кредит', 'Несие', 'Loan'], ['Ипотека', 'Ипотека', 'Mortgage'], ['Вклад', 'Салым', 'Deposit'], ['НДС', 'ҚҚС', 'VAT'], ['ИМТ', 'ДСИ', 'BMI'],
    ['Калории', 'Калориялар', 'Calories'], ['Показатели 2026', '2026 көрсеткіштері', '2026 indicators'], ['Налоговые ставки', 'Салық мөлшерлемелері', 'Tax rates'], ['История по годам', 'Жылдар бойынша тарих', 'History by year'],
    ['КНП', 'ТМК', 'KNP'], ['КБК', 'БЖК', 'KBK'], ['Банки (BIC)', 'Банктер (BIC)', 'Banks (BIC)'], ['Шаблоны', 'Үлгілер', 'Templates'],
    // каталог
    ['Зарплата, налоги и документы', 'Жалақы, салықтар және құжаттар', 'Salary, taxes & documents'], ['Кредиты, вклады и валюта', 'Несиелер, салымдар және валюта', 'Loans, deposits & currency'],
    ['Проверки и госреестры', 'Тексерулер және мемтізілімдер', 'Checks & registries'], ['Здоровье', 'Денсаулық', 'Health'], ['Текст и даты', 'Мәтін және күндер', 'Text & dates'], ['Путешествия и спорт', 'Саяхат және спорт', 'Travel & sports'], ['Исламские праздники', 'Исламдық мейрамдар', 'Islamic holidays'], ['Калькулятор закята', 'Зекет калькуляторы', 'Zakat calculator'], ['Результаты футбольных матчей', 'Футбол матчтарының нәтижелері', 'Football results'],
    ['Калькулятор зарплаты', 'Жалақы калькуляторы', 'Salary calculator'], ['Калькулятор НДС', 'ҚҚС калькуляторы', 'VAT calculator'], ['Справочник КНП, КБК и БИК', 'ТМК, БЖК және БСК анықтамалығы', 'KNP, KBK & BIC reference'],
    ['Кредитный калькулятор', 'Несие калькуляторы', 'Loan calculator'], ['Ипотечный калькулятор', 'Ипотека калькуляторы', 'Mortgage calculator'], ['Калькулятор вклада', 'Салым калькуляторы', 'Deposit calculator'],
    ['Компания по БИН', 'БСН бойынша компания', 'Company by BIN'], ['Проверка долгов', 'Қарызды тексеру', 'Debt check'], ['Реестр банкротов', 'Банкроттар тізілімі', 'Bankruptcy registry'],
    ['Таможенные должники', 'Кеден борышкерлері', 'Customs debtors'], ['Список адвокатов', 'Адвокаттар тізімі', 'Lawyers list'], ['Проверка ИИН/БИН', 'ЖСН/БСН тексеру', 'IIN/BIN check'],
    ['Проверка IMEI', 'IMEI тексеру', 'IMEI check'], ['Реестр лекарств', 'Дәрілер тізілімі', 'Drug registry'], ['Медорганизации рядом', 'Жақын медұйымдар', 'Clinics nearby'],
    ['Калькулятор ИМТ', 'ДСИ калькуляторы', 'BMI calculator'], ['Калории и БЖУ', 'Калория және АМК', 'Calories & macros'], ['Время намаза', 'Намаз уақыты', 'Prayer times'],
    ['Направление киблы', 'Құбыла бағыты', 'Qibla direction'], ['Транслитерация', 'Транслитерация', 'Transliteration'], ['Калькулятор возраста', 'Жас калькуляторы', 'Age calculator'],
    // частые кнопки и подписи
    ['Скачать', 'Жүктеу', 'Download'], ['Копировать', 'Көшіру', 'Copy'], ['Отправить', 'Жіберу', 'Send'], ['Проверить', 'Тексеру', 'Check'], ['Найти билеты', 'Билеттерді табу', 'Find tickets'],
    ['Найти отели', 'Қонақүйлерді табу', 'Find hotels'], ['Нарисовать', 'Салу', 'Draw'], ['Скачать .pptx', '.pptx жүктеу', 'Download .pptx'], ['Новый диалог', 'Жаңа диалог', 'New chat'],
    ['Рассчитать', 'Есептеу', 'Calculate'], ['Город', 'Қала', 'City'], ['Сумма', 'Сома', 'Amount'], ['Откуда', 'Қайдан', 'From'], ['Куда', 'Қайда', 'To'], ['Туда', 'Бару', 'Departure'],
    ['Сообщение', 'Хабарлама', 'Message'], ['Описание', 'Сипаттама', 'Description'], ['Стиль', 'Стиль', 'Style'], ['Размер', 'Өлшем', 'Size'], ['Тема презентации', 'Презентация тақырыбы', 'Presentation topic']
  ];
  const col = lang === 'kk' ? 1 : 2, MAP = new Map(), TPL = [];
  if (lang !== 'ru') D.forEach(r => MAP.set(r[0], r[col]));
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function loadDict() {
    const X = window.TOOLO_DICT || {};
    Object.keys(X).forEach(k => {
      if (/\{\d\}/.test(k)) { // шаблон с подстановками: «Найдено {0} записей»
        const parts = k.split(/\{(\d)\}/), idx = [];
        let re = '^';
        parts.forEach((p, i) => { if (i % 2) { re += '(.+?)'; idx.push(+p); } else re += esc(p); });
        TPL.push([new RegExp(re + '$'), X[k], idx]);
      } else MAP.set(k, X[k]);
    });
  }
  function look(k) {
    if (MAP.has(k)) return MAP.get(k);
    for (const [re, out, idx] of TPL) { const m = k.match(re); if (m) return out.replace(/\{(\d)\}/g, (_, n) => { const x = m[idx.indexOf(+n) + 1]; const t = x && x !== k && /[А-Яа-яЁё]/.test(x) ? look(x) : null; return t != null ? t : x; }); }
    const e = k.match(/^([^\p{L}\p{N}«"(]+?)\s*(\p{L}[\s\S]*)$/u); // префикс-эмодзи: «💼 Зарплата…»
    if (e) { const v = look(e[2]); if (v != null) return e[1] + ' ' + v; }
    return null;
  }

  function trText(n) {
    const raw = n.nodeValue, k = raw.trim();
    if (!k || !/[А-Яа-яЁё]/.test(k)) return;
    const v = look(k); if (v == null || v === k) return;
    const p = n.parentNode; // у <option> без value значением служит текст — сохраняем исходный, чтобы не сломать логику
    if (p && p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.textContent);
    n.nodeValue = raw.replace(k, v);
  }
  function trAttr(el) {
    ['placeholder', 'title', 'aria-label', 'alt'].forEach(a => {
      const v = el.getAttribute && el.getAttribute(a); if (!v) return;
      const t = look(v.trim()); if (t != null && t !== v.trim()) el.setAttribute(a, t);
    });
    if (el.tagName === 'A' && lang !== 'ru' && !el.hasAttribute('hreflang')) { // внутренние ссылки ведут на версию страницы этого языка, если она есть
      const h = el.getAttribute('href'), P = window.TOOLO_PAGES || [];
      const m = h && h.match(/^\/([a-z0-9-]*)\/?(#.*)?$/);
      if (m && (m[1] === '' || P.includes(m[1]))) el.setAttribute('href', '/' + lang + '/' + (m[1] ? m[1] + '/' : '') + (m[2] || ''));
    }
    if ((el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit')) && el.value) { const t = look(el.value.trim()); if (t) el.value = t; }
  }
  function tr(node) {
    if (lang === 'ru') return;
    if (node.nodeType === 3) return trText(node);
    if (node.nodeType !== 1 || node.tagName === 'SCRIPT' || node.tagName === 'STYLE' || node.tagName === 'TEXTAREA') return;
    if (node.closest && node.closest('[data-notr]')) return;
    trAttr(node);
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => (n.nodeType === 1 && (n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'TEXTAREA' || n.hasAttribute('data-notr'))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n = w.nextNode();
    while (n) { if (n.nodeType === 3) trText(n); else trAttr(n); n = w.nextNode(); }
  }

  window.TOOLO_LANG = lang;
  window.tooloT = s => { const v = look(s); return v == null ? s : v; };
  window.tooloPath = p => lang === 'ru' ? p : '/' + lang + (p.startsWith('/') ? p : '/' + p);
  window.tooloSetLang = l => {
    try { localStorage.setItem('toolo_lang', l); } catch (e) {}
    const bare = location.pathname.replace(/^\/(kk|en)(\/|$)/, '/');
    location.href = (l === 'ru' ? bare : '/' + l + bare) + location.search + location.hash;
  };
  window.tooloNextLang = () => window.tooloSetLang(LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]);
  window.tooloLangLabel = () => LABEL[lang];

  document.documentElement.lang = lang;
  if (lang === 'ru') return;
  const start = () => {
    loadDict();
    tr(document.title ? (document.title = (look(document.title) || document.title), document.body) : document.body);
    new MutationObserver(ms => ms.forEach(m => {
      if (m.type === 'characterData') tr(m.target);
      else if (m.type === 'attributes') trAttr(m.target);
      else m.addedNodes.forEach(tr);
    })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'href'] });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
