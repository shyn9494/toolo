/* toolo — Текст и язык. Склонение ФИО (рус/каз), сумма и дата прописью (рус/каз), транслитерация,
   округление, счётчик, переводчик, орфография, синонимы, даты и рабочие дни. Свои алгоритмы. */
(function (T) {
  'use strict';
  const esc = T.esc;
  const TOOLS = [
    { id: 'decl', t: 'Склонение ФИО', ico: '🔠' },
    { id: 'sum', t: 'Сумма прописью', ico: '💬' },
    { id: 'date', t: 'Дата прописью', ico: '📅' },
    { id: 'translit', t: 'Кириллица ↔ латиница', ico: '🔤' },
    { id: 'translate', t: 'Переводчик', ico: '🌐' },
    { id: 'spell', t: 'Орфография', ico: '✔️' },
    { id: 'syn', t: 'Синонимы и антонимы', ico: '🔁' },
    { id: 'round', t: 'Округление', ico: '🔢' },
    { id: 'count', t: 'Счётчик и регистр', ico: '🧮' },
    { id: 'days', t: 'Даты и рабочие дни', ico: '🗓️' }
  ];

  function box(pane, title, lead, inner) {
    const b = document.createElement('div'); b.className = 'tm-box';
    b.innerHTML = `<h3>${title}</h3>${lead ? `<p class="tm-lead">${lead}</p>` : ''}${inner || ''}`;
    pane.appendChild(b); return b;
  }
  const g = (b, s) => b.querySelector(s);
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  // =================== ЧИСЛА ПРОПИСЬЮ ===================
  const RU = {
    ones: ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'],
    onesF: ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'],
    teens: ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'],
    tens: ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'],
    hund: ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'],
    scales: [null, ['тысяча', 'тысячи', 'тысяч', 1], ['миллион', 'миллиона', 'миллионов', 0], ['миллиард', 'миллиарда', 'миллиардов', 0], ['триллион', 'триллиона', 'триллионов', 0]]
  };
  const plural = (n, f) => { n = Math.abs(n) % 100; if (n >= 11 && n <= 19) return f[2]; n %= 10; return n === 1 ? f[0] : n >= 2 && n <= 4 ? f[1] : f[2]; };
  function ruTriple(n, fem) {
    const o = [], h = Math.floor(n / 100), r = n % 100;
    if (h) o.push(RU.hund[h]);
    if (r >= 10 && r < 20) o.push(RU.teens[r - 10]);
    else { const t = Math.floor(r / 10), u = r % 10; if (t) o.push(RU.tens[t]); if (u) o.push((fem ? RU.onesF : RU.ones)[u]); }
    return o;
  }
  function ruWords(n, fem = false) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'ноль';
    const parts = []; let s = 0;
    while (n > 0) {
      const tr = n % 1000;
      if (tr) {
        const sc = RU.scales[s];
        const w = ruTriple(tr, s === 0 ? fem : sc && sc[3] === 1);
        if (sc) w.push(plural(tr, sc));
        parts.unshift(w.join(' '));
      }
      n = Math.floor(n / 1000); s++;
    }
    return parts.join(' ');
  }
  const KZ = {
    ones: ['', 'бір', 'екі', 'үш', 'төрт', 'бес', 'алты', 'жеті', 'сегіз', 'тоғыз'],
    tens: ['', 'он', 'жиырма', 'отыз', 'қырық', 'елу', 'алпыс', 'жетпіс', 'сексен', 'тоқсан'],
    scales: ['', 'мың', 'миллион', 'миллиард', 'триллион']
  };
  function kzTriple(n) {
    const o = [], h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
    if (h) o.push(KZ.ones[h] + ' жүз');
    if (t) o.push(KZ.tens[t]);
    if (u) o.push(KZ.ones[u]);
    return o.join(' ');
  }
  function kzWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'нөл';
    const parts = []; let s = 0;
    while (n > 0) { const tr = n % 1000; if (tr) parts.unshift(kzTriple(tr) + (s ? ' ' + KZ.scales[s] : '')); n = Math.floor(n / 1000); s++; }
    return parts.join(' ');
  }
  // Казахские порядковые: -ыншы/-інші (после согласной), -ншы/-нші (после гласной)
  const KZ_VOW = 'аәеиоөұүыіуэюяё';
  const kzSoft = w => { let amb = null; for (let i = w.length - 1; i >= 0; i--) { const c = w[i].toLowerCase(); if ('әөүіеэ'.includes(c)) return true; if ('аоұыяё'.includes(c)) return false; if (!amb && 'иую'.includes(c)) amb = c; } return amb === 'и'; };
  function kzOrdinal(n) {
    const w = kzWords(n);
    if (/жиырма$/.test(w)) return w + 'сыншы';
    if (/қырық$/.test(w)) return w.slice(0, -5) + 'қырқыншы';
    const soft = kzSoft(w), last = w.slice(-1);
    return w + ('аәеиоөұүыіэюяё'.includes(last) ? (soft ? 'нші' : 'ншы') : (soft ? 'інші' : 'ыншы'));
  }
  // Русские порядковые (м.р. / ср.р., им. и род. падежи)
  const ORD = {
    1: 'перв', 2: 'втор', 3: 'трет', 4: 'четвёрт', 5: 'пят', 6: 'шест', 7: 'седьм', 8: 'восьм', 9: 'девят', 10: 'десят',
    11: 'одиннадцат', 12: 'двенадцат', 13: 'тринадцат', 14: 'четырнадцат', 15: 'пятнадцат', 16: 'шестнадцат', 17: 'семнадцат', 18: 'восемнадцат', 19: 'девятнадцат',
    20: 'двадцат', 30: 'тридцат', 40: 'сороков', 50: 'пятидесят', 60: 'шестидесят', 70: 'семидесят', 80: 'восьмидесят', 90: 'девяност',
    100: 'сот', 200: 'двухсот', 300: 'трёхсот', 400: 'четырёхсот', 500: 'пятисот', 600: 'шестисот', 700: 'семисот', 800: 'восьмисот', 900: 'девятисот'
  };
  const ORD_THOUS = { 1: 'тысячн', 2: 'двухтысячн', 3: 'трёхтысячн' };
  function ordEnd(stem, form) { // form: 'm' им.м, 'n' им.ср, 'g' род.
    if (stem === 'трет') return { m: 'третий', n: 'третье', g: 'третьего' }[form];
    const hard = /(втор|шест|седьм|восьм|сороков)$/.test(stem);
    if (form === 'g') return stem + 'ого';
    if (form === 'n') return stem + 'ое';
    return stem + (hard ? 'ой' : 'ый');
  }
  function ruOrdinal(n, form) {
    if (n % 1000 === 0 && n >= 1000 && n < 4000) return ordEnd(ORD_THOUS[n / 1000], form);
    let rest = n % 100 === 0 ? n % 1000 : n % 100 < 20 ? n % 100 : n % 10 === 0 ? n % 100 : n % 10;
    const head = n - rest;
    return ((head ? ruWords(head) + ' ' : '') + ordEnd(ORD[rest], form)).trim();
  }

  // =================== СКЛОНЕНИЕ ФИО (рус.) ===================
  const CASES_RU = [['Именительный', 'кто?'], ['Родительный', 'кого?'], ['Дательный', 'кому?'], ['Винительный', 'кого?'], ['Творительный', 'кем?'], ['Предложный', 'о ком?']];
  const sib = c => 'жшчщц'.includes(c), gkh = c => 'гкхжшчщ'.includes(c);
  const matchCase = (src, out) => (src === src.toUpperCase() && src.length > 1 ? out.toUpperCase() : src[0] === src[0].toUpperCase() ? cap(out) : out);
  function declA(w, c) { // слово на -а/-я (жен. тип)
    const st = w.slice(0, -1), last = w.slice(-1).toLowerCase(), pre = st.slice(-1).toLowerCase();
    if (/ия$/i.test(w)) return [w, st + 'и', st + 'и', st + 'ю', st + 'ей', st + 'и'][c];
    if (last === 'я') return [w, st + 'и', st + 'е', st + 'ю', st + (/ь$/i.test(st) ? 'ёй' : 'ей'), st + 'е'][c];
    return [w, st + (gkh(pre) ? 'и' : 'ы'), st + 'е', st + 'у', st + (sib(pre) ? 'ей' : 'ой'), st + 'е'][c];
  }
  function declHard(w, c) { // согласная (муж.)
    const last = w.slice(-1).toLowerCase();
    if (last === 'й') { const st = w.slice(0, -1); if (/ий$/i.test(w)) { const s2 = w.slice(0, -2); return [w, s2 + 'ия', s2 + 'ию', s2 + 'ия', s2 + 'ием', s2 + 'ии'][c]; } return [w, st + 'я', st + 'ю', st + 'я', st + 'ем', st + 'е'][c]; }
    if (last === 'ь') { const st = w.slice(0, -1); return [w, st + 'я', st + 'ю', st + 'я', st + 'ем', st + 'е'][c]; }
    return [w, w + 'а', w + 'у', w + 'а', w + (sib(last) ? 'ем' : 'ом'), w + 'е'][c];
  }
  function ruSurname(w, male, c) {
    if (!c) return w;
    const lw = w.toLowerCase();
    if (/(о|е|э|и|ы|у|ю|ых|их|ко|аго|яго)$/.test(lw) && !/(ов|ев|ёв|ин|ын)$/.test(lw)) return w;
    if (male) {
      if (/(ский|цкий|ской|цкой|ый|ой)$/.test(lw)) { const st = w.slice(0, -2), soft = /(ский|цкий|кий|гий|хий)$/.test(lw); return [w, st + 'ого', st + 'ому', st + 'ого', st + (soft || /ой$/.test(lw) && gkh(st.slice(-1).toLowerCase()) ? 'им' : 'ым'), st + 'ом'][c]; }
      if (/(ов|ев|ёв|ин|ын)$/.test(lw)) return [w, w + 'а', w + 'у', w + 'а', w + 'ым', w + 'е'][c];
      if (/[ая]$/.test(lw)) return declA(w, c);
      if (/[бвгджзйклмнпрстфхцчшщь]$/.test(lw)) return declHard(w, c);
      return w;
    }
    if (/(ская|цкая|ая)$/.test(lw)) { const st = w.slice(0, -2); return [w, st + 'ой', st + 'ой', st + 'ую', st + 'ой', st + 'ой'][c]; }
    if (/(ова|ева|ёва|ина|ына)$/.test(lw)) { const st = w.slice(0, -1); return [w, st + 'ой', st + 'ой', st + 'у', st + 'ой', st + 'ой'][c]; }
    if (/[ая]$/.test(lw)) return declA(w, c);
    return w; // женские фамилии на согласную не склоняются
  }
  const FLEET = { 'лев': 'льв', 'павел': 'павл' };
  function ruName(w, male, c) {
    if (!c) return w;
    const lw = w.toLowerCase();
    if (male && FLEET[lw]) return matchCase(w, declHard(FLEET[lw], c).replace(/^льв$|^павл$/, lw));
    if (/[ая]$/.test(lw)) return declA(w, c);
    if (male) return /[бвгджзйклмнпрстфхцчшщь]$/.test(lw) ? declHard(w, c) : w;
    if (/ь$/.test(lw)) { const st = w.slice(0, -1); return [w, st + 'и', st + 'и', w, st + 'ью', st + 'и'][c]; }
    return w; // Айгерим, Гульнур — не склоняются
  }
  function ruPatr(w, male, c) {
    if (!c) return w;
    const lw = w.toLowerCase();
    if (/(ұлы|улы|оглы|қызы|кызы|кызы)$/.test(lw)) return w;
    if (/ич$/.test(lw)) return [w, w + 'а', w + 'у', w + 'а', w + 'ем', w + 'е'][c];
    if (/на$/.test(lw)) { const st = w.slice(0, -1); return [w, st + 'ы', st + 'е', st + 'у', st + 'ой', st + 'е'][c]; }
    return w;
  }
  const ruFemName = n => /[ая]$/i.test(n) && !/^(никита|илья|кузьма|фома|лука|савва|данила|гаврила|мустафа|муса|иса|али)$/i.test(n);
  const KZ_FEM = /(гүл|гуль|гул|сұлу|сулу|ерке|мөлдір|молдир|айым|ұлым|улым|шолпан|жанар|гаухар|асель|әсел|әсем|асем|анель|жұлдыз|жулдыз|жібек|жибек|айгерим|қарлығаш|карлыгаш|балжан|аружан|гүлнар|гульнар|томирис|айнұр|айнур|гүлнұр|гульнур|меруерт|ақмарал|акмарал|айсұлу|інжу|инжу|раушан|бибігүл|алтын|нұрай|нурай|айжан|аяжан|салтанат)$/i;
  function guessGender(parts) {
    const p = parts[2] || '', n = parts[1] || '', s = parts[0] || '';
    if (/(вич|ұлы|улы|оглы)$/i.test(p)) return 'm';
    if (/(вна|чна|шна|қызы|кызы)$/i.test(p)) return 'f';
    if (/(ова|ева|ёва|ина|ына|ская|цкая)$/i.test(s)) return 'f';
    if (/(ов|ев|ёв|ин|ын|ский|цкий)$/i.test(s)) return 'm';
    if (n) return ruFemName(n) || KZ_FEM.test(n) ? 'f' : 'm';
    return 'm';
  }
  function declineRu(fio, gender, order) {
    const parts = fio.trim().split(/\s+/);
    let [s, n, p] = order === 'nfs' ? [parts[2] || '', parts[0] || '', parts[1] || ''] : order === 'nps' ? [parts[2] || '', parts[0] || '', parts[1] || ''] : [parts[0] || '', parts[1] || '', parts[2] || ''];
    if (order === 'nps') [n, p] = [parts[0] || '', parts[1] || ''];
    if (order === 'nf') [s, n, p] = [parts[1] || '', parts[0] || '', ''];
    const male = (gender === 'auto' ? guessGender([s, n, p]) : gender) === 'm';
    const dec = (fn, w, c) => w.split('-').map(x => matchCase(x, fn(x, male, c))).join('-');
    return CASES_RU.map((_, c) => {
      const S = s ? dec(ruSurname, s, c) : '', N = n ? dec(ruName, n, c) : '', P = p ? dec(ruPatr, p, c) : '';
      return (order === 'sfp' ? [S, N, P] : order === 'nf' ? [N, S] : [N, P, S]).filter(Boolean).join(' ');
    }).concat([male ? 'm' : 'f']);
  }

  // =================== СКЛОНЕНИЕ (каз.) — по сингармонизму ===================
  const CASES_KZ = [['Атау', 'кім? не?'], ['Ілік', 'кімнің? ненің?'], ['Барыс', 'кімге? неге?'], ['Табыс', 'кімді? нені?'], ['Жатыс', 'кімде? неде?'], ['Шығыс', 'кімнен? неден?'], ['Көмектес', 'кіммен? немен?']];
  function kzForms(word) {
    const w = word.trim(); if (!w) return [];
    if (/(ұлы|улы|қызы|кызы)$/i.test(w)) { const s3 = kzSoft(w); return [w, w + (s3 ? 'нің' : 'ның'), w + (s3 ? 'не' : 'на'), w + 'н', w + (s3 ? 'нде' : 'нда'), w + (s3 ? 'нен' : 'нан'), w + 'мен']; }
    const root = w.replace(/(ев|ева|ов|ова|ёв|ёва|ин|ина|ский|ская)$/i, ''), last = w.slice(-1).toLowerCase(), soft = kzSoft(/[аәеоөұүыіиуэяё]/i.test(root) ? root : w);
    const vowel = 'аәеиоөұүыіэюяё'.includes(last);
    const nasal = 'мнң'.includes(last), sonor = 'лрйуз'.includes(last) || last === 'ж' || last === 'у';
    const lrj = 'лрйу'.includes(last), zj = 'зж'.includes(last);
    const vs = (h, s) => (soft ? s : h);
    let il, bar, tab, jat, shy, kom;
    if (vowel) { il = vs('ның', 'нің'); bar = vs('ға', 'ге'); tab = vs('ны', 'ні'); jat = vs('да', 'де'); shy = vs('дан', 'ден'); kom = 'мен'; }
    else if (nasal) { il = vs('ның', 'нің'); bar = vs('ға', 'ге'); tab = vs('ды', 'ді'); jat = vs('да', 'де'); shy = vs('нан', 'нен'); kom = 'мен'; }
    else if (lrj || zj || sonor) { il = vs('дың', 'дің'); bar = vs('ға', 'ге'); tab = vs('ды', 'ді'); jat = vs('да', 'де'); shy = vs('дан', 'ден'); kom = zj ? 'бен' : 'мен'; }
    else { il = vs('тың', 'тің'); bar = vs('қа', 'ке'); tab = vs('ты', 'ті'); jat = vs('та', 'те'); shy = vs('тан', 'тен'); kom = 'пен'; }
    if (!vowel && !nasal && !lrj && !zj && 'кгқ'.includes(last)) bar = soft ? 'ке' : 'қа';
    const up = w === w.toUpperCase() && w.length > 1;
    return [w, il, bar, tab, jat, shy, kom].map((e, i) => i ? w + (up ? e.toUpperCase() : e) : w);
  }
  function declineKz(phrase) {
    const words = phrase.trim().split(/\s+/); if (!words[0]) return [];
    const head = words.slice(0, -1).join(' '), forms = kzForms(words[words.length - 1]);
    return forms.map(f => (head ? head + ' ' : '') + f);
  }

  // =================== ТРАНСЛИТЕРАЦИЯ ===================
  const LAT2021 = { 'а': 'a', 'ә': 'ä', 'б': 'b', 'в': 'v', 'г': 'g', 'ғ': 'ğ', 'д': 'd', 'е': 'e', 'ё': 'io', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'i', 'к': 'k', 'қ': 'q', 'л': 'l', 'м': 'm', 'н': 'n', 'ң': 'ñ', 'о': 'o', 'ө': 'ö', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ұ': 'ū', 'ү': 'ü', 'ф': 'f', 'х': 'h', 'һ': 'h', 'ц': 's', 'ч': 'ş', 'ш': 'ş', 'щ': 'ş', 'ъ': '', 'ы': 'y', 'і': 'ı', 'ь': '', 'э': 'e', 'ю': 'iu', 'я': 'ia' };
  const UP2021 = { 'i': 'İ', 'ı': 'I' };
  const PASS = { 'а': 'a', 'ә': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'ғ': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'i', 'к': 'k', 'қ': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'ң': 'n', 'о': 'o', 'ө': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ұ': 'u', 'ү': 'u', 'ф': 'f', 'х': 'kh', 'һ': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'і': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya' };
  function translit(text, map, mode) {
    const arr = [...text], isUp = c => c !== c.toLowerCase(), isL = c => c && c.toLowerCase() !== c.toUpperCase();
    const up = s => (mode === 'lat' ? s.toLocaleUpperCase('tr') : s.toUpperCase());
    let out = '';
    arr.forEach((ch, i) => {
      const l = ch.toLowerCase(); let m = map[l];
      if (m === undefined) { out += ch; return; }
      if (mode === 'pass' && l === 'е') { const p = (arr[i - 1] || ' ').toLowerCase(); if (!/[а-яёәғқңөұүһі]/.test(p) || 'аәеёиоөуұүыіэюяъь'.includes(p)) m = 'ye'; }
      if (mode === 'pass' && l === 'ё') m = 'yo';
      if (!isUp(ch) || !m) { out += m; return; }
      const wordUp = (isL(arr[i + 1]) && isUp(arr[i + 1])) || (isL(arr[i - 1]) && isUp(arr[i - 1]));
      out += wordUp ? up(m) : up(m[0]) + m.slice(1);
    });
    return out;
  }
  const BACK = [['ia', 'я'], ['iu', 'ю'], ['io', 'ё'], ['ä', 'ә'], ['ğ', 'ғ'], ['ñ', 'ң'], ['ö', 'ө'], ['ū', 'ұ'], ['ü', 'ү'], ['ş', 'ш'], ['ı', 'і'], ['i', 'и'], ['j', 'ж'], ['q', 'қ'], ['y', 'ы'], ['h', 'х'], ['a', 'а'], ['b', 'б'], ['v', 'в'], ['g', 'г'], ['d', 'д'], ['e', 'е'], ['z', 'з'], ['k', 'к'], ['l', 'л'], ['m', 'м'], ['n', 'н'], ['o', 'о'], ['p', 'п'], ['r', 'р'], ['s', 'с'], ['t', 'т'], ['u', 'у'], ['f', 'ф'], ['w', 'у'], ['c', 'ц'], ['x', 'кс']];
  function latToCyr(text) {
    let out = '', i = 0;
    while (i < text.length) {
      const two = text.substr(i, 2), one = text[i];
      const lo2 = two.toLocaleLowerCase('tr'), lo1 = one === 'I' ? 'ı' : one === 'İ' ? 'i' : one.toLowerCase();
      let hit = BACK.find(([l]) => l.length === 2 && l === lo2);
      if (hit) { out += one !== one.toLowerCase() ? cap(hit[1]) : hit[1]; i += 2; continue; }
      hit = BACK.find(([l]) => l === lo1);
      if (hit) { out += one !== lo1 && one !== one.toLowerCase() ? hit[1].toUpperCase() : hit[1]; i++; continue; }
      out += one; i++;
    }
    // «и» в казахском перед гласной после согласной чаще «й»: Aİgerim → Айгерим
    return out.replace(/([аәеоөұүыіуэ])и(?=[^аәеоөұүыіуэяюё\s]|$)/gi, (m, v) => v + 'й');
  }

  // =================== ИНСТРУМЕНТЫ ===================
  const TOOL = {};

  TOOL.decl = pane => {
    const b = box(pane, 'Склонение ФИО по падежам', 'Для доверенностей, приказов, заявлений и писем. Русский — по правилам русской грамматики, казахский — по закону сингармонизма.',
      `<div class="tm-chips" data-lang><button type="button" data-l="ru" class="on">Русский</button><button type="button" data-l="kz">Қазақша</button></div>
      <div class="tm-row"><div style="grid-column:span 2"><label class="tm-f">ФИО</label><input data-fio value="Ахметов Ерлан Серикович" placeholder="Фамилия Имя Отчество"></div>
      <div data-ruopt><label class="tm-f">Пол</label><select data-g><option value="auto">Определить автоматически</option><option value="m">Мужской</option><option value="f">Женский</option></select></div>
      <div data-ruopt><label class="tm-f">Порядок слов</label><select data-o><option value="sfp">Фамилия Имя Отчество</option><option value="nps">Имя Отчество Фамилия</option><option value="nf">Имя Фамилия</option></select></div></div>
      <div data-out></div>`);
    let lang = 'ru';
    const run = () => {
      const fio = g(b, '[data-fio]').value.trim(), out = g(b, '[data-out]');
      if (!fio) { out.innerHTML = ''; return; }
      if (lang === 'ru') {
        const r = declineRu(fio, g(b, '[data-g]').value, g(b, '[data-o]').value), sex = r.pop();
        out.innerHTML = `<table class="tm-tbl"><tr><th>Падеж</th><th>Вопрос</th><th>Форма</th><th></th></tr>${r.map((f, i) => `<tr><td>${CASES_RU[i][0]}</td><td class="tm-up" style="color:var(--muted)">${CASES_RU[i][1]}</td><td><b>${esc(f)}</b></td><td><button type="button" class="tm-btn alt sm" data-cp="${esc(f)}" title="Копировать" aria-label="Копировать">📋</button></td></tr>`).join('')}</table>
          <div class="tm-note">Пол: ${sex === 'm' ? 'мужской' : 'женский'}${g(b, '[data-g]').value === 'auto' ? ' (определён по отчеству/фамилии — при ошибке выберите вручную)' : ''}. Казахские отчества на -ұлы/-қызы и женские имена на согласную (Айгерим, Гульнур) по правилам не склоняются.</div>`;
      } else {
        const r = declineKz(fio);
        out.innerHTML = `<table class="tm-tbl"><tr><th>Септік</th><th>Сұрақ</th><th>Форма</th><th></th></tr>${r.map((f, i) => `<tr><td>${CASES_KZ[i][0]}</td><td style="color:var(--muted)">${CASES_KZ[i][1]}</td><td><b>${esc(f)}</b></td><td><button type="button" class="tm-btn alt sm" data-cp="${esc(f)}" title="Көшіру" aria-label="Көшіру">📋</button></td></tr>`).join('')}</table>
          <div class="tm-note">Жалғау соңғы сөзге жалғанады (мысалы: «Асанов Бекке»). Жуан/жіңішке сөз соңғы дауысты бойынша анықталады.</div>`;
      }
    };
    b.addEventListener('input', run); b.addEventListener('change', run);
    b.addEventListener('click', e => { const c = e.target.closest('[data-cp]'); if (c) T.copy(c.dataset.cp, c); const l = e.target.closest('[data-l]'); if (l) { lang = l.dataset.l; T.qa('[data-l]', b).forEach(x => x.classList.toggle('on', x === l)); T.qa('[data-ruopt]', b).forEach(x => (x.style.display = lang === 'ru' ? '' : 'none')); run(); } });
    run();
  };

  TOOL.sum = pane => {
    const b = box(pane, 'Сумма прописью', 'Для счетов, актов, договоров и платёжек — на русском и казахском.',
      `<div class="tm-row"><div><label class="tm-f">Сумма</label><input data-v value="1250000.50" inputmode="decimal"></div>
      <div><label class="tm-f">Валюта</label><select data-c><option value="kzt">Тенге</option><option value="usd">Доллары США</option><option value="eur">Евро</option><option value="rub">Рубли</option><option value="none">Без валюты (число)</option></select></div>
      <div><label class="tm-f">Копейки/тиыны</label><select data-k><option value="digits">Цифрами (50 тиын)</option><option value="words">Словами</option><option value="none">Не показывать</option></select></div>
      <div><label class="tm-f">Формат</label><select data-f><option value="plain">Только прописью</option><option value="doc">1 250 000,50 (Один миллион…)</option></select></div></div>
      <label class="tm-chk"><input type="checkbox" data-u> ВСЁ ЗАГЛАВНЫМИ</label><div data-out></div>`);
    const CUR = {
      kzt: { ru: [['тенге', 'тенге', 'тенге', 0], ['тиын', 'тиын', 'тиын', 0]], kz: ['теңге', 'тиын'] },
      usd: { ru: [['доллар США', 'доллара США', 'долларов США', 0], ['цент', 'цента', 'центов', 0]], kz: ['АҚШ доллары', 'цент'] },
      eur: { ru: [['евро', 'евро', 'евро', 0], ['евроцент', 'евроцента', 'евроцентов', 0]], kz: ['еуро', 'евроцент'] },
      rub: { ru: [['рубль', 'рубля', 'рублей', 0], ['копейка', 'копейки', 'копеек', 1]], kz: ['рубль', 'тиын'] }
    };
    const run = () => {
      const raw = g(b, '[data-v]').value.replace(/\s/g, '').replace(',', '.');
      const out = g(b, '[data-out]');
      if (!/^-?\d+(\.\d{0,2})?$/.test(raw)) { out.innerHTML = '<div class="tm-msg bad">Введите число, например 1250000,50</div>'; return; }
      const neg = raw.startsWith('-'), [ip, fp = ''] = raw.replace('-', '').split('.');
      const n = parseInt(ip, 10), k = parseInt((fp + '00').slice(0, 2), 10);
      if (n > 999999999999999) { out.innerHTML = '<div class="tm-msg bad">Слишком большое число.</div>'; return; }
      const c = g(b, '[data-c]').value, kmode = g(b, '[data-k]').value, doc = g(b, '[data-f]').value === 'doc', up = g(b, '[data-u]').checked;
      const digits = n.toLocaleString('ru-RU') + ',' + String(k).padStart(2, '0');
      let ru, kz;
      if (c === 'none') { ru = ruWords(n); kz = kzWords(n); if (k) { ru += ' целых ' + ruWords(k, true) + ' ' + plural(k, ['сотая', 'сотых', 'сотых']); kz += ' бүтін жүзден ' + kzWords(k); } }
      else {
        const C = CUR[c], cw = C.ru[0], kw = C.ru[1];
        ru = `${ruWords(n, cw[3] === 1)} ${plural(n, cw)}`; kz = `${kzWords(n)} ${C.kz[0]}`;
        if (kmode === 'digits') { ru += ` ${String(k).padStart(2, '0')} ${plural(k, kw)}`; kz += ` ${String(k).padStart(2, '0')} ${C.kz[1]}`; }
        if (kmode === 'words') { ru += ` ${ruWords(k, kw[3] === 1)} ${plural(k, kw)}`; kz += ` ${kzWords(k)} ${C.kz[1]}`; }
      }
      if (neg) { ru = 'минус ' + ru; kz = 'минус ' + kz; }
      ru = cap(ru); kz = cap(kz);
      if (doc && c !== 'none') {
        const C = CUR[c], cwf = plural(n, C.ru[0]);
        const rn = cap(ruWords(n, C.ru[0][3] === 1)), kn = cap(kzWords(n));
        ru = `${neg ? '-' : ''}${n.toLocaleString('ru-RU')} (${rn}) ${cwf}` + (kmode !== 'none' ? ` ${String(k).padStart(2, '0')} ${plural(k, C.ru[1])}` : '');
        kz = `${neg ? '-' : ''}${n.toLocaleString('ru-RU')} (${kn}) ${C.kz[0]}` + (kmode !== 'none' ? ` ${String(k).padStart(2, '0')} ${C.kz[1]}` : '');
      }
      if (up) { ru = ru.toUpperCase(); kz = kz.toUpperCase(); }
      out.innerHTML = [['🇷🇺 По-русски', ru], ['🇰🇿 Қазақша', kz]].map(([t, v]) => `<div class="tm-msg"><div class="tm-f" style="margin:0 0 4px">${t}</div><b style="font-size:16px">${esc(v)}</b><div class="tm-btns" style="margin-top:8px"><button type="button" class="tm-btn alt sm" data-cp="${esc(v)}">Копировать</button></div></div>`).join('') + `<div class="tm-note">Цифрами: ${digits}</div>`;
    };
    b.addEventListener('input', run); b.addEventListener('change', run);
    b.addEventListener('click', e => { const c = e.target.closest('[data-cp]'); if (c) T.copy(c.dataset.cp, c); });
    run();
  };

  const MON_RU_G = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MON_KZ = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
  const WD_RU = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const WD_KZ = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];
  TOOL.date = pane => {
    const today = ymd(new Date());
    const b = box(pane, 'Дата прописью', 'Готовые варианты для договоров, протоколов и официальных писем — на русском и казахском.',
      `<div class="tm-row"><div><label class="tm-f">Дата</label><input type="date" data-d value="${today}"></div></div><div data-out></div>`);
    const run = () => {
      const v = g(b, '[data-d]').value, out = g(b, '[data-out]'); if (!v) { out.innerHTML = ''; return; }
      const [y, m, d] = v.split('-').map(Number), wd = new Date(y, m - 1, d).getDay();
      const rows = [
        ['Обычная', `${d} ${MON_RU_G[m - 1]} ${y} года`],
        ['Для договора', `«${String(d).padStart(2, '0')}» ${MON_RU_G[m - 1]} ${y} г.`],
        ['Полностью словами', cap(`${ruOrdinal(d, 'n')} ${MON_RU_G[m - 1]} ${ruOrdinal(y, 'g')} года`)],
        ['Родительный («от …»)', `${ruOrdinal(d, 'g')} ${MON_RU_G[m - 1]} ${ruOrdinal(y, 'g')} года`],
        ['С днём недели', `${d} ${MON_RU_G[m - 1]} ${y} г., ${WD_RU[wd]}`],
        ['Цифрами', `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`],
        ['Қазақша', `${y} жылғы ${d} ${MON_KZ[m - 1]}`],
        ['Қазақша (шартқа)', `${y} жылғы «${String(d).padStart(2, '0')}» ${MON_KZ[m - 1]}`],
        ['Қазақша сөзбен', cap(`${kzOrdinal(y)} жылғы ${kzOrdinal(d)} ${MON_KZ[m - 1]}`)],
        ['Апта күнімен', `${y} жылғы ${d} ${MON_KZ[m - 1]}, ${WD_KZ[wd]}`],
        ['ISO', v]
      ];
      out.innerHTML = `<table class="tm-tbl">${rows.map(([k, val]) => `<tr><td style="color:var(--muted);width:34%">${k}</td><td><b>${esc(val)}</b></td><td style="width:1%"><button type="button" class="tm-btn alt sm" data-cp="${esc(val)}" title="Копировать" aria-label="Копировать">📋</button></td></tr>`).join('')}</table>`;
    };
    b.addEventListener('input', run); b.addEventListener('click', e => { const c = e.target.closest('[data-cp]'); if (c) T.copy(c.dataset.cp, c); });
    run();
  };

  TOOL.translit = pane => {
    const b = box(pane, 'Кириллица ↔ латиница', 'Казахская латиница (алфавит 2021 года), транслит для паспорта и виз, а также обратный перевод с латиницы.',
      `<div class="tm-row"><div><label class="tm-f">Направление</label><select data-m>
        <option value="lat">Кириллица → казахская латиница 2021 (Ä, Ğ, Q, Ñ, Ö, Ū, Ü, Ş)</option>
        <option value="pass">Кириллица → латиница как в паспорте / для визы</option>
        <option value="back">Казахская латиница → кириллица</option></select></div></div>
      <label class="tm-f">Текст</label><textarea data-in>Ахметов Ерлан. Қазақстан Республикасы, Астана қаласы.</textarea>
      <div class="tm-out" data-out></div><div class="tm-btns"><button type="button" class="tm-btn alt sm" data-cp>Копировать результат</button></div>
      <div class="tm-note" data-note></div>`);
    const NOTES = {
      lat: 'Алфавит по проекту Указа 2021 года: Ә→Ä, Ғ→Ğ, Қ→Q, Ң→Ñ, Ө→Ö, Ұ→Ū, Ү→Ü, Ш→Ş, Ж→J, І→I (ı), И/Й→İ (i), Ы→Y. Буквы Ц, Ч, Щ, Ё, Ю, Я в казахской латинице заменяются сочетаниями.',
      pass: 'Правила, близкие к паспортным (ICAO): Ж→ZH, Х→KH, Ц→TS, Ч→CH, Ш→SH, Щ→SHCH, Ю→YU, Я→YA, казахские Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, І пишутся как A, G, K, N, O, U, U, I; Е в начале слова и после гласной → YE. Сверяйте с написанием в вашем удостоверении.',
      back: 'Перевод с казахской латиницы 2021 года обратно в кириллицу.'
    };
    const run = () => {
      const m = g(b, '[data-m]').value, s = g(b, '[data-in]').value;
      g(b, '[data-out]').textContent = m === 'back' ? latToCyr(s) : translit(s, m === 'lat' ? LAT2021 : PASS, m);
      g(b, '[data-note]').textContent = NOTES[m];
    };
    b.addEventListener('input', run); b.addEventListener('change', run);
    g(b, '[data-cp]').onclick = e => T.copy(g(b, '[data-out]').textContent, e.target);
    run();
  };

  const LANGS = [['auto', 'Определить язык'], ['ru', 'Русский'], ['kk', 'Казахский'], ['en', 'Английский'], ['tr', 'Турецкий'], ['zh-CN', 'Китайский'], ['de', 'Немецкий'], ['fr', 'Французский'], ['ar', 'Арабский'], ['uz', 'Узбекский'], ['ky', 'Киргизский'], ['ko', 'Корейский'], ['es', 'Испанский'], ['it', 'Итальянский']];
  async function translateText(text, sl, tl) {
    const chunks = []; let cur = '';
    text.split(/(?<=[.!?\n])/).forEach(p => { if ((cur + p).length > 1500) { if (cur) chunks.push(cur); cur = p; } else cur += p; });
    if (cur) chunks.push(cur);
    let out = '', detected = '';
    for (const c of chunks) {
      const d = await T.json(`https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=${sl}&tl=${tl}&q=${encodeURIComponent(c)}`, 15000);
      if (d && Array.isArray(d[0])) { out += d[0].map(x => x[0]).join(''); detected = detected || d[2]; continue; }
      const m = await T.json(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(c.slice(0, 480))}&langpair=${sl === 'auto' ? 'ru' : sl}|${tl}`, 15000);
      if (m && m.responseData && m.responseData.translatedText) { out += m.responseData.translatedText; continue; }
      throw new Error('Сервис перевода сейчас не отвечает. Попробуйте через минуту.');
    }
    return { out, detected };
  }
  TOOL.translate = pane => {
    const opts = (sel, skipAuto) => LANGS.filter(l => !(skipAuto && l[0] === 'auto')).map(l => `<option value="${l[0]}" ${l[0] === sel ? 'selected' : ''}>${l[1]}</option>`).join('');
    const b = box(pane, 'Переводчик', 'Русский, казахский, английский и ещё 10 языков. Машинный перевод — для официальных документов проверяйте текст.',
      `<div class="tm-row"><div><label class="tm-f">С языка</label><select data-sl>${opts('auto')}</select></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn alt" data-swap style="width:100%">⇄ Поменять</button></div><div><label class="tm-f">На язык</label><select data-tl>${opts('kk', true)}</select></div></div>
      <label class="tm-f">Текст</label><textarea data-in placeholder="Введите текст для перевода">Добрый день! Прошу рассмотреть заявление и предоставить ответ в установленный срок.</textarea>
      <div class="tm-btns"><button type="button" class="tm-btn" data-go>Перевести</button></div><div data-out></div>`);
    const go = async () => {
      const text = g(b, '[data-in]').value.trim(), out = g(b, '[data-out]'); if (!text) return;
      T.progress(out, 'Перевожу…');
      try {
        const r = await translateText(text, g(b, '[data-sl]').value, g(b, '[data-tl]').value);
        const det = r.detected && g(b, '[data-sl]').value === 'auto' ? (LANGS.find(l => l[0] === r.detected) || [0, r.detected])[1] : '';
        out.innerHTML = `<div class="tm-out" data-res></div><div class="tm-btns"><button type="button" class="tm-btn alt sm" data-cp>Копировать</button></div>${det ? `<div class="tm-note">Исходный язык: ${esc(det)}</div>` : ''}`;
        g(out, '[data-res]').textContent = r.out; g(out, '[data-cp]').onclick = e => T.copy(r.out, e.target);
      } catch (e) { T.fail(out, e); }
    };
    g(b, '[data-go]').onclick = go;
    g(b, '[data-swap]').onclick = () => { const s = g(b, '[data-sl]'), t = g(b, '[data-tl]'); if (s.value === 'auto') s.value = 'ru'; [s.value, t.value] = [t.value, s.value]; const res = b.querySelector('[data-res]'); if (res) { g(b, '[data-in]').value = res.textContent; go(); } };
  };

  TOOL.spell = pane => {
    const b = box(pane, 'Проверка орфографии и пунктуации', 'Найдёт опечатки, ошибки и лишние пробелы. Нажмите на подсказку, чтобы исправить.',
      `<div class="tm-row"><div><label class="tm-f">Язык</label><select data-l><option value="ru-RU">Русский</option><option value="en-US">Английский</option><option value="uk-UA">Украинский</option><option value="de-DE">Немецкий</option><option value="auto">Определить автоматически</option></select></div></div>
      <label class="tm-f">Текст</label><textarea data-in>Прошу предоставить мне ежегодный оплачиваемый отпуск с 15 января по 28 января 2027 года.Заранее благадарю за понимание .</textarea>
      <div class="tm-btns"><button type="button" class="tm-btn" data-go>Проверить</button></div><div data-out></div>
      <div class="tm-note">Проверка работает через открытый сервис LanguageTool. Казахский язык пока не поддерживается ни одним бесплатным сервисом.</div>`);
    const go = async () => {
      const ta = g(b, '[data-in]'), text = ta.value, out = g(b, '[data-out]'); if (!text.trim()) return;
      T.progress(out, 'Проверяю…');
      try {
        const body = new URLSearchParams({ text, language: g(b, '[data-l]').value });
        const c = new AbortController(); setTimeout(() => c.abort(), 20000);
        const r = await fetch('https://api.languagetool.org/v2/check', { method: 'POST', body, signal: c.signal });
        if (!r.ok) throw new Error('Сервис проверки перегружен. Попробуйте через минуту.');
        const d = await r.json(), ms = d.matches || [];
        if (!ms.length) { T.msg(out, '✅ Ошибок не найдено.', 'ok'); return; }
        let html = '', pos = 0;
        ms.forEach((m, i) => { html += esc(text.slice(pos, m.offset)) + `<mark data-i="${i}" title="${esc(m.message)}" style="background:rgba(220,38,38,.15);border-bottom:2px solid var(--bad);cursor:pointer;color:inherit">${esc(text.substr(m.offset, m.length)) || '␣'}</mark>`; pos = m.offset + m.length; });
        html += esc(text.slice(pos));
        out.innerHTML = `<div class="tm-msg warn">Найдено замечаний: ${ms.length}</div><div class="tm-out">${html}</div><div>${ms.map((m, i) => `<div class="tm-msg" style="margin-top:8px"><b>${esc(text.substr(m.offset, m.length) || 'пробел')}</b> — ${esc(m.message)}${m.replacements && m.replacements.length ? `<div class="tm-chips">${m.replacements.slice(0, 5).map(rp => `<button type="button" data-fix="${i}" data-v="${esc(rp.value)}">${esc(rp.value) || '(удалить)'}</button>`).join('')}</div>` : ''}</div>`).join('')}</div>`;
        out.onclick = e => {
          const f = e.target.closest('[data-fix]'); if (!f) return;
          const m = ms[+f.dataset.fix]; ta.value = text.slice(0, m.offset) + f.dataset.v + text.slice(m.offset + m.length); go();
        };
      } catch (e) { T.fail(out, e.name === 'AbortError' ? new Error('Сервис проверки не ответил. Попробуйте ещё раз.') : e); }
    };
    g(b, '[data-go]').onclick = go;
  };

  async function wikiSynAnt(word) {
    const url = w => `https://ru.wiktionary.org/w/api.php?action=parse&format=json&origin=*&prop=wikitext&redirects=1&page=${encodeURIComponent(w)}`;
    let d = await T.json(url(word), 12000);
    if ((!d || d.error) && word !== word.toLowerCase()) d = await T.json(url(word.toLowerCase()), 12000);
    if (!d || d.error || !d.parse) return null;
    const wt = d.parse.wikitext['*'] || '';
    const ru = wt.split(/\n=\s*\{\{-([a-z-]+)-\}\}\s*=\n/);
    let text = wt;
    const iru = ru.indexOf('ru'); if (iru >= 0) text = ru[iru + 1] || wt;
    const grab = name => {
      const res = new Set(), re = new RegExp('====\\s*' + name + '\\s*====([\\s\\S]*?)(?=\\n===|$)', 'g'); let m;
      while ((m = re.exec(text))) (m[1].match(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g) || []).forEach(x => { const w = x.replace(/^\[\[|\]\]$/g, '').split('|')[0].split('#')[0].trim(); if (w && w.toLowerCase() !== word.toLowerCase() && !/:/.test(w)) res.add(w); });
      return [...res];
    };
    return { syn: grab('Синонимы'), ant: grab('Антонимы'), hyper: grab('Гиперонимы'), title: d.parse.title };
  }
  TOOL.syn = pane => {
    const b = box(pane, 'Синонимы и антонимы', 'Подберите замену слову в тексте. Русские слова — по словарю Викисловаря, английские — по словарю Datamuse.',
      `<div class="tm-row"><div><label class="tm-f">Слово (в начальной форме)</label><input data-w value="быстрый"></div><div><label class="tm-f">Язык</label><select data-l><option value="ru">Русский</option><option value="en">Английский</option></select></div><div style="display:flex;align-items:end"><button type="button" class="tm-btn" data-go style="width:100%">Найти</button></div></div><div data-out></div>`);
    const chips = (arr, cls) => arr.length ? `<div class="tm-chips">${arr.map(w => `<button type="button" data-word="${esc(w)}" class="${cls || ''}">${esc(w)}</button>`).join('')}</div>` : '<div class="tm-note">Не найдено.</div>';
    const go = async () => {
      const w = g(b, '[data-w]').value.trim(), out = g(b, '[data-out]'); if (!w) return;
      T.progress(out, 'Ищу в словаре…');
      try {
        let syn = [], ant = [], hyper = [];
        if (g(b, '[data-l]').value === 'en') {
          const [s, a] = await Promise.all([T.json('https://api.datamuse.com/words?max=40&rel_syn=' + encodeURIComponent(w)), T.json('https://api.datamuse.com/words?max=20&rel_ant=' + encodeURIComponent(w))]);
          if (!s && !a) throw new Error('Словарь сейчас не отвечает.');
          syn = (s || []).map(x => x.word); ant = (a || []).map(x => x.word);
        } else {
          const r = await wikiSynAnt(w);
          if (!r) { T.msg(out, `Слово «${esc(w)}» не найдено в словаре. Проверьте написание и введите его в начальной форме (именительный падеж, неопределённая форма глагола).`, 'warn'); return; }
          ({ syn, ant, hyper } = r);
        }
        out.innerHTML = `<div class="tm-f">Синонимы (${syn.length})</div>${chips(syn)}<div class="tm-f" style="margin-top:14px">Антонимы (${ant.length})</div>${chips(ant)}${hyper.length ? `<div class="tm-f" style="margin-top:14px">Более общие понятия</div>${chips(hyper)}` : ''}<div class="tm-note">Нажмите на слово, чтобы найти синонимы к нему.</div>`;
      } catch (e) { T.fail(out, e); }
    };
    g(b, '[data-go]').onclick = go;
    g(b, '[data-w]').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    b.addEventListener('click', e => { const x = e.target.closest('[data-word]'); if (x) { g(b, '[data-w]').value = x.dataset.word; go(); } });
  };

  TOOL.round = pane => {
    const b = box(pane, 'Округление чисел', 'Математическое, вверх, вниз и банковское округление — для одного числа или целого столбца.',
      `<label class="tm-f">Числа (каждое с новой строки — можно вставить столбец из Excel)</label><textarea data-in>1234,5678
2,5
3,5
-7,455
150000,49</textarea>
      <div class="tm-row"><div><label class="tm-f">Точность</label><select data-p><option value="2">До сотых (0,01)</option><option value="1">До десятых (0,1)</option><option value="0" selected>До целых</option><option value="-1">До десятков</option><option value="-2">До сотен</option><option value="-3">До тысяч</option><option value="3">До тысячных (0,001)</option></select></div>
      <div><label class="tm-f">Способ</label><select data-m><option value="half">Математическое (0,5 → вверх)</option><option value="bank">Банковское (0,5 → к чётному)</option><option value="up">Всегда вверх</option><option value="down">Всегда вниз</option><option value="trunc">Отбросить дробную часть</option></select></div></div>
      <div data-out></div>`);
    const rnd = (x, p, m) => {
      const f = Math.pow(10, p), v = x * f, eps = 1e-9;
      let r;
      if (m === 'up') r = Math.ceil(v - eps);
      else if (m === 'down') r = Math.floor(v + eps);
      else if (m === 'trunc') r = Math.trunc(v + (v < 0 ? -eps : eps) * 0);
      else if (m === 'bank') { const fl = Math.floor(v), d = v - fl; r = Math.abs(d - 0.5) < eps ? (fl % 2 === 0 ? fl : fl + 1) : Math.round(v); }
      else r = Math.sign(v) * Math.round(Math.abs(v) + eps);
      return r / f;
    };
    const run = () => {
      const p = +g(b, '[data-p]').value, m = g(b, '[data-m]').value;
      const rows = g(b, '[data-in]').value.split('\n').map(s => s.trim()).filter(Boolean).map(s => {
        const x = parseFloat(s.replace(/[\s ]/g, '').replace(',', '.'));
        return [s, isFinite(x) ? rnd(x, p, m) : null];
      });
      const fmt = v => v == null ? '—' : v.toLocaleString('ru-RU', { minimumFractionDigits: Math.max(0, p), maximumFractionDigits: Math.max(0, p) });
      const col = rows.map(r => r[1] == null ? '' : String(r[1]).replace('.', ',')).join('\n');
      g(b, '[data-out]').innerHTML = `<table class="tm-tbl"><tr><th>Было</th><th class="r">Стало</th></tr>${rows.map(r => `<tr><td>${esc(r[0])}</td><td class="r"><b>${fmt(r[1])}</b></td></tr>`).join('')}</table><div class="tm-btns"><button type="button" class="tm-btn alt sm" data-cp>Копировать столбец для Excel</button></div>`;
      g(b, '[data-cp]').onclick = e => T.copy(col, e.target);
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  TOOL.count = pane => {
    const b = box(pane, 'Счётчик символов и смена регистра', 'Посчитайте символы для SMS, постов и анкет, поменяйте регистр и уберите лишние пробелы.',
      `<textarea data-in style="min-height:150px" placeholder="Вставьте текст">Вставьте сюда текст — счётчик обновится сразу.</textarea><div class="tm-kv" data-st></div>
      <div class="tm-btns"><button type="button" class="tm-btn alt sm" data-a="up">ВСЕ ЗАГЛАВНЫЕ</button><button type="button" class="tm-btn alt sm" data-a="low">все строчные</button><button type="button" class="tm-btn alt sm" data-a="title">Каждое Слово С Заглавной</button><button type="button" class="tm-btn alt sm" data-a="sent">Как в предложении</button><button type="button" class="tm-btn alt sm" data-a="inv">иНВЕРСИЯ</button><button type="button" class="tm-btn alt sm" data-a="sp">Убрать лишние пробелы</button><button type="button" class="tm-btn alt sm" data-a="yo">ё → е</button><button type="button" class="tm-btn alt sm" data-a="cp">Копировать</button></div>`);
    const ta = g(b, '[data-in]');
    const st = () => {
      const t = ta.value, words = (t.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;
      const kv = [['Символов', t.length], ['Без пробелов', t.replace(/\s/g, '').length], ['Слов', words], ['Предложений', (t.match(/[^.!?…]+[.!?…]+/g) || (t.trim() ? [t] : [])).length], ['Абзацев', t.split(/\n\s*\n/).filter(x => x.trim()).length], ['Чтение', Math.max(1, Math.round(words / 180)) + ' мин'], ['SMS (кириллица)', Math.ceil(t.length / (t.length > 70 ? 67 : 70)) || 0]];
      g(b, '[data-st]').innerHTML = kv.map(([k, v]) => `<div><div class="k">${k}</div><div class="v">${typeof v === 'number' ? v.toLocaleString('ru-RU') : v}</div></div>`).join('');
    };
    ta.addEventListener('input', st);
    b.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (!a) return; let t = ta.value;
      const f = { up: s => s.toUpperCase(), low: s => s.toLowerCase(), title: s => s.toLowerCase().replace(/(^|[\s«"(\-])(\p{L})/gu, (m, p, c) => p + c.toUpperCase()), sent: s => s.toLowerCase().replace(/(^\s*|[.!?…]\s+)(\p{L})/gu, (m, p, c) => p + c.toUpperCase()), inv: s => [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''), sp: s => s.replace(/[ \t ]+/g, ' ').replace(/ ([,.!?;:)»])/g, '$1').replace(/([«(]) /g, '$1').replace(/ *\n */g, '\n').trim(), yo: s => s.replace(/ё/g, 'е').replace(/Ё/g, 'Е') }[a.dataset.a];
      if (a.dataset.a === 'cp') return T.copy(t, a);
      ta.value = f(t); st();
    });
    st();
  };

  // ---- Праздники РК: фиксированные + первый день Курбан айта; перенос, если праздник в выходной ----
  const KURBAN = { 2024: '2024-06-16', 2025: '2025-06-06', 2026: '2026-05-27', 2027: '2027-05-16', 2028: '2028-05-05', 2029: '2029-04-24', 2030: '2030-04-13' };
  const FIXED = [['01-01', 'Новый год'], ['01-02', 'Новый год'], ['01-07', 'Православное Рождество', 1], ['03-08', 'Международный женский день'], ['03-21', 'Наурыз мейрамы'], ['03-22', 'Наурыз мейрамы'], ['03-23', 'Наурыз мейрамы'], ['05-01', 'День единства народа Казахстана'], ['05-07', 'День защитника Отечества'], ['05-09', 'День Победы'], ['07-06', 'День Столицы'], ['10-25', 'День Республики'], ['12-16', 'День Независимости']];
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  T.kzHolidays = year => {
    const map = new Map(), add = (k, v) => map.set(k, map.has(k) ? map.get(k) + '; ' + v : v);
    const shifts = [];
    // День Конституции: до 2025 г. — 30 августа; новая Конституция (референдум 15.03.2026) — 15 марта с 2027 г.; в 2026 г. праздника нет
    const fx = FIXED.concat(year <= 2025 ? [['08-30', 'День Конституции']] : year >= 2027 ? [['03-15', 'День Конституции']] : []);
    fx.forEach(([md, name, noShift]) => {
      const k = `${year}-${md}`; add(k, name);
      const d = new Date(year, +md.slice(0, 2) - 1, +md.slice(3));
      if (!noShift && (d.getDay() === 0 || d.getDay() === 6)) shifts.push(name);
    });
    if (KURBAN[year]) add(KURBAN[year], 'Курбан айт (1-й день)');
    // перенос: на ближайшие рабочие дни после праздничного блока
    const isOff = d => d.getDay() === 0 || d.getDay() === 6 || map.has(ymd(d));
    fx.forEach(([md, name, noShift]) => {
      const d = new Date(year, +md.slice(0, 2) - 1, +md.slice(3));
      if (noShift || !(d.getDay() === 0 || d.getDay() === 6)) return;
      const x = new Date(d); while (isOff(x)) x.setDate(x.getDate() + 1);
      add(ymd(x), 'Перенос: ' + name);
    });
    return map;
  };
  TOOL.days = pane => {
    const t = new Date(), iso = ymd(t), plus = new Date(t.getTime() + 30 * 864e5);
    const b = box(pane, 'Даты, рабочие дни и возраст', 'Сколько календарных и рабочих дней между датами (с праздниками Казахстана), прибавить дни к дате, точный возраст.',
      `<div class="tm-row"><div><label class="tm-f">С даты</label><input type="date" data-a value="${iso}"></div><div><label class="tm-f">По дату</label><input type="date" data-b value="${ymd(plus)}"></div><div><label class="tm-f">Неделя</label><select data-w><option value="5">Пятидневка</option><option value="6">Шестидневка</option></select></div></div>
      <label class="tm-chk"><input type="checkbox" data-inc checked> Включать обе даты</label><div data-r1></div>
      <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><div class="tm-row"><div><label class="tm-f">Дата</label><input type="date" data-c value="${iso}"></div><div><label class="tm-f">Прибавить (дней, можно минус)</label><input type="number" data-n value="10"></div><div><label class="tm-f">Считать</label><select data-k><option value="cal">Календарные дни</option><option value="work">Рабочие дни</option></select></div></div><div data-r2></div>
      <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><div class="tm-row"><div><label class="tm-f">Дата рождения</label><input type="date" data-bd value="1995-06-15"></div></div><div data-r3></div>
      <div class="tm-note">Праздники: Новый год, 7 января, 8 марта, Наурыз, 1, 7 и 9 мая, 6 июля, 15 марта — День Конституции (с 2027 г.; до 2025 г. — 30 августа), 25 октября, 16 декабря и первый день Курбан айта. Если праздник выпадает на выходной, отдых переносится на следующий рабочий день (кроме Рождества и Курбан айта). Дополнительные переносы по постановлению Правительства сверяйте на egov.kz.</div>`);
    const work = (d, six) => { const w = d.getDay(); if (w === 0 || (!six && w === 6)) return false; return !T.kzHolidays(d.getFullYear()).has(ymd(d)); };
    const run = () => {
      const a = g(b, '[data-a]').valueAsDate, bb = g(b, '[data-b]').valueAsDate, six = g(b, '[data-w]').value === '6';
      if (a && bb) {
        let [x, y] = a <= bb ? [a, bb] : [bb, a]; x = new Date(x.getFullYear(), x.getMonth(), x.getDate()); y = new Date(y.getFullYear(), y.getMonth(), y.getDate());
        const inc = g(b, '[data-inc]').checked; let cal = 0, wd = 0, hol = []; const d = new Date(x);
        if (!inc) d.setDate(d.getDate() + 1);
        while (d <= y) { cal++; if (work(d, six)) wd++; const h = T.kzHolidays(d.getFullYear()).get(ymd(d)); if (h) hol.push(`${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')} — ${h}`); d.setDate(d.getDate() + 1); if (cal > 40000) break; }
        g(b, '[data-r1]').innerHTML = `<div class="tm-kv"><div><div class="k">Календарных дней</div><div class="v">${cal.toLocaleString('ru-RU')}</div></div><div><div class="k">Рабочих дней</div><div class="v">${wd.toLocaleString('ru-RU')}</div></div><div><div class="k">Выходных и праздников</div><div class="v">${(cal - wd).toLocaleString('ru-RU')}</div></div><div><div class="k">Недель</div><div class="v">${(cal / 7).toFixed(1).replace('.', ',')}</div></div></div>${hol.length && hol.length < 40 ? `<div class="tm-note">Праздники в периоде: ${hol.map(esc).join(' · ')}</div>` : ''}`;
      }
      const c = g(b, '[data-c]').valueAsDate, n = parseInt(g(b, '[data-n]').value, 10) || 0;
      if (c) {
        const d = new Date(c.getFullYear(), c.getMonth(), c.getDate());
        if (g(b, '[data-k]').value === 'cal') d.setDate(d.getDate() + n);
        else { let left = Math.abs(n); const step = n < 0 ? -1 : 1; while (left > 0) { d.setDate(d.getDate() + step); if (work(d, six)) left--; } }
        g(b, '[data-r2]').innerHTML = `<div class="tm-msg"><b style="font-size:18px">${d.getDate()} ${MON_RU_G[d.getMonth()]} ${d.getFullYear()} г.</b> · ${WD_RU[d.getDay()]}</div>`;
      }
      const bd = g(b, '[data-bd]').valueAsDate;
      if (bd) {
        const now = new Date(); let y = now.getFullYear() - bd.getFullYear(), m = now.getMonth() - bd.getMonth(), dd = now.getDate() - bd.getDate();
        if (dd < 0) { m--; dd += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; }
        const days = Math.floor((now - bd) / 864e5), next = new Date(now.getFullYear(), bd.getMonth(), bd.getDate()); if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next.setFullYear(next.getFullYear() + 1);
        const till = Math.round((next - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
        g(b, '[data-r3]').innerHTML = `<div class="tm-kv"><div><div class="k">Возраст</div><div class="v">${y} ${plural(y, ['год', 'года', 'лет'])}</div><div class="d">${m} мес. ${dd} дн.</div></div><div><div class="k">Прожито дней</div><div class="v">${days.toLocaleString('ru-RU')}</div></div><div><div class="k">До дня рождения</div><div class="v">${till === 0 ? '🎉 сегодня' : till + ' дн.'}</div></div><div><div class="k">Родился в</div><div class="v" style="font-size:16px">${WD_RU[bd.getDay()]}</div></div></div>`;
      }
    };
    b.addEventListener('input', run); b.addEventListener('change', run); run();
  };

  // экспорт для других модулей и страниц
  Object.assign(T, { ruWords, kzWords, ruOrdinal, kzOrdinal, declineRu, declineKz, translitLat: s => translit(s, LAT2021, 'lat'), translitPass: s => translit(s, PASS, 'pass') });

  T.text = function (c, sub, opts = {}) {
    T.css('/assets/mod/mod.css');
    c.innerHTML = opts.bare ? '' : '<h1 class="ttl">Текст и язык</h1><p class="sub">Склонение, суммы и даты прописью на русском и казахском, переводчик, орфография и другие инструменты</p>';
    const wrap = document.createElement('div'); c.appendChild(wrap);
    if (opts.only) { const p = document.createElement('div'); wrap.appendChild(p); TOOL[opts.only](p); return; }
    T.tabs(wrap, TOOLS, (id, pane) => TOOL[id](pane), sub, opts.noHash ? null : 'text');
  };
})(window.TM);
