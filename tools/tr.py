"""Казахская и английская версии страниц toolo.

python3 tr.py extract <slug>...   → /home/claude/art/tr/ru/<slug>.json (что переводить)
python3 tr.py build <lang> <slug>... → /home/claude/toolo/public/<lang>/<slug>/index.html из tr/<lang>/<slug>.json
python3 tr.py links               → ставит hreflang и переключатель языка на все версии страниц, где перевод есть

Формат JSON: {"title": ..., "desc": ..., "wrap": "<html содержимого страницы, где блок инструмента заменён на <!--TOOL-->>", "ld": <разметка schema.org>}
"""
import json, os, re, sys, html

PUB = '/home/claude/toolo/public/'
TR = '/home/claude/art/tr/'
SITE = 'https://toolo-kz.pages.dev'
LANGS = ('kk', 'en')
LOCALE = {'ru': 'ru_RU', 'kk': 'kk_KZ', 'en': 'en_US'}
UI = {  # общие надписи шапки и подвала
    'kk': {'рабочий портал Казахстана': 'Қазақстанның жұмыс порталы', 'Главная': 'Басты бет', 'Все инструменты': 'Барлық құралдар',
           'Все права защищены.': 'Барлық құқықтар қорғалған.', 'О проекте': 'Жоба туралы', 'Политика конфиденциальности': 'Құпиялық саясаты',
           'Условия использования': 'Пайдалану шарттары', 'Загрузка…': 'Жүктелуде…', 'Разработка —': 'Әзірлеген —'},
    'en': {'рабочий портал Казахстана': 'Kazakhstan work portal', 'Главная': 'Home', 'Все инструменты': 'All tools',
           'Все права защищены.': 'All rights reserved.', 'О проекте': 'About', 'Политика конфиденциальности': 'Privacy policy',
           'Условия использования': 'Terms of use', 'Загрузка…': 'Loading…', 'Разработка —': 'Built by'},
}
LABEL = {'ru': 'RU', 'kk': 'ҚАЗ', 'en': 'EN'}


def _wrap_span(s):
    """Границы <div class="wrap">…</div> (до <script> внизу страницы)."""
    a = s.index('<div class="wrap"')
    a = s.index('>', a) + 1
    end_body = s.index('</body>')
    # последний </div> перед первым скриптом после wrap
    first_script = s.find('<script', a)
    lim = first_script if first_script != -1 and first_script < end_body else end_body
    b = s.rindex('</div>', a, lim)
    return a, b


def _tool_span(w):
    """Блок инструмента внутри wrap: <div class="tool" ...>…</div> с учётом вложенности."""
    m = re.search(r'<div class="tool"[^>]*>', w)
    if not m:
        return None
    i, depth = m.end(), 1
    for t in re.finditer(r'<(/?)div\b[^>]*>', w[i:]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return m.start(), i + t.end()
    raise ValueError('незакрытый блок инструмента')


def extract(slug):
    s = open(PUB + slug + '/index.html', encoding='utf-8').read()
    a, b = _wrap_span(s)
    w = s[a:b]
    ts = _tool_span(w)
    if ts:
        w = w[:ts[0]] + '<!--TOOL-->' + w[ts[1]:]
    m = re.search(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', s, re.S)
    d = {'slug': slug,
         'title': html.unescape(re.search(r'<title>(.*?)</title>', s, re.S).group(1)),
         'desc': html.unescape(re.search(r'<meta name="description" content="(.*?)"', s, re.S).group(1)),
         'wrap': w.strip('\n'),
         'ld': json.loads(m.group(1)) if m else None}
    os.makedirs(TR + 'ru', exist_ok=True)
    json.dump(d, open(TR + f'ru/{slug}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return d


def _prefix_links(h, lang):
    def fix(m):
        u = m.group(2)
        if u.startswith('/assets') or u.startswith('//') or u.startswith('/api') or u.startswith(f'/{lang}/') or u == f'/{lang}':
            return m.group(0)
        return f'{m.group(1)}/{lang}{u}"'
    return re.sub(r'(href=")(/[^"]*)"', fix, h)


def _header_ui(s, lang):
    for ru, t in UI[lang].items():
        s = s.replace('>' + ru + '<', '>' + t + '<').replace('<small>' + ru, '<small>' + t).replace(ru + '</small>', t + '</small>')
    return s


def avail(slug):
    return ['ru'] + [l for l in LANGS if os.path.exists(PUB + f'{l}/{slug}/index.html')]


def switcher(slug, cur):
    path = '' if slug == '' else slug + '/'
    out = []
    for l in avail(slug):
        u = (f'/{path}' if l == 'ru' else f'/{l}/{path}').replace('//', '/') or '/'
        cls = ' class="on" aria-current="true"' if l == cur else ''
        out.append(f'<a href="{u}" hreflang="{l}" lang="{l}"{cls}>{LABEL[l]}</a>')
    return '<span class="lng">' + ''.join(out) + '</span>'


def alternates(slug):
    p = slug + ('/' if slug else '')
    r = f'<link rel="alternate" hreflang="ru" href="{SITE}/{p}">\n'
    for l in (avail(slug)[1:] if slug else LANGS):
        r += f'<link rel="alternate" hreflang="{l}" href="{SITE}/{l}/{p}">\n'
    return r + f'<link rel="alternate" hreflang="x-default" href="{SITE}/{p}">\n'


SECMAP = {'kk': {'Документы (PDF)': 'Құжаттар (PDF)', 'Документы': 'Құжаттар', 'Калькуляторы': 'Калькуляторлар', 'Проверки и статусы': 'Тексерулер мен мәртебелер'}, 'en': {'Документы (PDF)': 'Documents (PDF)', 'Документы': 'Documents', 'Калькуляторы': 'Calculators', 'Проверки и статусы': 'Checks and statuses'}}


def build(lang, slug):
    src = open(PUB + slug + '/index.html', encoding='utf-8').read()
    t = json.load(open(TR + f'{lang}/{slug}.json', encoding='utf-8'))
    ru = json.load(open(TR + f'ru/{slug}.json', encoding='utf-8'))
    s = src
    a, b = _wrap_span(s)
    tool = ''
    ts = _tool_span(s[a:b])
    if ts:
        tool = s[a:b][ts[0]:ts[1]]
    w = t['wrap']
    assert ('<!--TOOL-->' in w) == bool(tool), f'{lang}/{slug}: метка <!--TOOL--> потеряна'
    w = _prefix_links(w, lang).replace('<!--TOOL-->', tool)
    s = s[:a] + '\n' + w + '\n' + s[b:]
    e = lambda x: html.escape(x, quote=True)
    s = re.sub(r'<html lang="[^"]*"', f'<html lang="{lang}"', s, count=1)
    s = re.sub(r'<title>.*?</title>', lambda m: f'<title>{e(t["title"])}</title>', s, count=1, flags=re.S)
    for attr in ('name="description"', 'property="og:description"'):
        s = re.sub(rf'<meta {attr} content="[^"]*"', lambda m: f'<meta {attr} content="{e(t["desc"])}"', s)
    s = re.sub(r'<meta property="og:title" content="[^"]*"', lambda m: f'<meta property="og:title" content="{e(t["title"])}"', s)
    s = s.replace(f'{SITE}/{slug}"', f'{SITE}/{lang}/{slug}/"').replace(f'{SITE}/{slug}/"', f'{SITE}/{lang}/{slug}/"')
    s = re.sub(r'<meta property="og:locale" content="[^"]*"', f'<meta property="og:locale" content="{LOCALE[lang]}"', s)
    if t.get('ld') is not None:
        ld = json.dumps(t['ld'], ensure_ascii=False).replace(f'{SITE}/{slug}"', f'{SITE}/{lang}/{slug}/"')
        ld = re.sub(r'"inLanguage": "ru"', f'"inLanguage": "{lang}"', ld)
        ld = re.sub(r'("position": 2, "name": ")([^"]*)(")', lambda x: x.group(1) + SECMAP.get(lang, {}).get(x.group(2), x.group(2)) + x.group(3), ld)
        s = re.sub(r'(<script type="application/ld\+json">\s*).*?(\s*</script>)', lambda m: m.group(1) + ld + m.group(2), s, count=1, flags=re.S)
    # шапка: ссылки на версию языка, надписи
    hs, he = s.index('<header'), s.index('</header>')
    s = s[:hs] + _header_ui(_prefix_links(s[hs:he], lang), lang) + s[he:]
    s = _header_ui(s, lang) if False else s
    os.makedirs(PUB + f'{lang}/{slug}', exist_ok=True)
    open(PUB + f'{lang}/{slug}/index.html', 'w', encoding='utf-8').write(s)
    return len(w)


def links():
    """hreflang + переключатель языка на каждую страницу, у которой есть обе версии."""
    done = []
    for slug in sorted(os.listdir(TR + 'ru')):
        slug = slug[:-5]
        langs = avail(slug)
        if len(langs) < 2:
            continue
        for l, p in [('ru', PUB + f'{slug}/index.html')] + [(l, PUB + f'{l}/{slug}/index.html') for l in langs[1:]]:
            s = open(p, encoding='utf-8').read()
            s = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n', '', s)
            s = s.replace('<link rel="canonical"', alternates(slug) + '<link rel="canonical"', 1)
            s = re.sub(r'<span class="lng">.*?</span></span>|<span class="lng">(?:<a [^>]*>[^<]*</a>)+</span>', '', s)
            s = s.replace('</nav></header>', switcher(slug, l) + '</nav></header>', 1)
            if '/assets/i18n.js' not in s:  # версия в ссылке: ?v=2
                s = s.replace('<script src="/assets/hit.js?v=12"', '<script src="/assets/i18n.js?v=20"></script>\n<script src="/assets/hit.js?v=12"', 1)
            open(p, 'w', encoding='utf-8').write(s)
        done.append(slug)
    return done


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'extract':
        for sl in sys.argv[2:]:
            d = extract(sl); print(sl, len(d['wrap']), 'симв.')
    elif cmd == 'build':
        for sl in sys.argv[3:]:
            print(sys.argv[2], sl, build(sys.argv[2], sl))
    elif cmd == 'links':
        print(len(links()), 'страниц связано')


HUB_META = {
    'kk': ('toolo — Қазақстанның калькуляторлары, тексерулері мен анықтамалықтары 2026',
           'Жалақы, ҚҚС және несие калькуляторлары, БСН бойынша компанияны тексеру, валюта бағамы, PDF құралдары — бәрі тегін, тіркелусіз, 2026 жылғы ережелер бойынша.'),
    'en': ('toolo — Kazakhstan calculators, checks and reference tools 2026',
           'Free salary, VAT and loan calculators, company checks by BIN, exchange rates and PDF tools for Kazakhstan — up to date with 2026 rules, no sign-up.'),
}


def hub(lang, static_html=None):
    """Главная на казахском/английском: копия хаба с языком из адреса, своими мета-тегами и hreflang."""
    s = open(PUB + 'index.html', encoding='utf-8').read()
    title, desc = HUB_META[lang]
    e = lambda x: html.escape(x, quote=True)
    s = re.sub(r'<html lang="[^"]*"', f'<html lang="{lang}"', s, count=1)
    s = re.sub(r'<title>.*?</title>', f'<title>{e(title)}</title>', s, count=1, flags=re.S)
    for attr in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
        s = re.sub(rf'<meta {attr} content="[^"]*"', lambda m: f'<meta {attr} content="{e(desc)}"', s)
    for attr in ('property="og:title"', 'name="twitter:title"'):
        s = re.sub(rf'<meta {attr} content="[^"]*"', lambda m: f'<meta {attr} content="{e(title)}"', s)
    s = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{SITE}/{lang}/">', s, count=1)
    s = re.sub(r'<meta property="og:url" content="[^"]*"', f'<meta property="og:url" content="{SITE}/{lang}/"', s, count=1)
    s = re.sub(r'<meta property="og:locale" content="[^"]*"', f'<meta property="og:locale" content="{LOCALE[lang]}"', s, count=1)
    s = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n', '', s)
    s = re.sub(r'(<link rel="canonical")', alternates('') + r'\1', s, count=1)
    if static_html is not None:
        s = re.sub(r'(<div class="wrap" id="content">).*?(</div>\n  <footer class="foot">)', lambda m: m.group(1) + static_html + m.group(2), s, count=1, flags=re.S)
    os.makedirs(PUB + lang, exist_ok=True)
    open(PUB + f'{lang}/index.html', 'w', encoding='utf-8').write(s)


def hub_ru_alternates():
    p = PUB + 'index.html'
    s = open(p, encoding='utf-8').read()
    s = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n', '', s)
    s = re.sub(r'(<link rel="canonical")', alternates('') + r'\1', s, count=1)
    open(p, 'w', encoding='utf-8').write(s)
