"""Переводы координатора: собирает tr/<lang>/<slug>.json из исходников tr_me/<lang>/<slug>.html.
Формат исходника: 1-я строка — title, 2-я — desc, затем строка '=====', далее wrap.
ld строится из русского ld: переводятся только тексты (крошки, имя приложения, заголовок,
описание, автор, FAQ — берутся из переведённого wrap)."""
import json, re, html, sys, copy, os

ART = '/home/claude/art/'
SLUGS = []
AUTHOR = {'kk': 'toolo редакциясы', 'en': 'toolo editorial team'}


def strip(x):
    return html.unescape(re.sub(r'<[^>]+>', '', x)).strip()


def make_ld(ru_ld, t, lang):
    if ru_ld is None:
        return None
    ld = copy.deepcopy(ru_ld)
    w = t['wrap']
    crumb = re.search(r'<nav class="crumb">(.*?)</nav>', w, re.S).group(1)
    links = [strip(a) for a in re.findall(r'<a [^>]*>(.*?)</a>', crumb)]
    last = strip(crumb.split('</a>')[-1]).lstrip('/ ').strip()
    h1 = strip(re.search(r'<h1>(.*?)</h1>', w, re.S).group(1))
    faq = [(strip(q), strip(a)) for q, a in re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', w, re.S)]
    for g in ld['@graph']:
        ty = g['@type']
        if 'inLanguage' in g:
            g['inLanguage'] = lang
        if ty == 'BreadcrumbList':
            items = g['itemListElement']
            for it in items[1:-1]:
                it['name'] = links[it['position'] - 1]
            items[-1]['name'] = last
        elif ty == 'WebApplication':
            g['name'] = h1
        elif ty == 'Article':
            g['headline'] = t['title']
            g['description'] = t['desc']
            g['author']['name'] = AUTHOR[lang]
        elif ty == 'FAQPage':
            assert len(faq) == len(g['mainEntity']), 'FAQ count'
            for q, (qq, aa) in zip(g['mainEntity'], faq):
                q['name'] = qq
                q['acceptedAnswer']['text'] = aa
        else:
            raise ValueError('unknown ld type ' + ty)
    return ld


def one(lang, slug):
    src = open(ART + f'tr_me/{lang}/{slug}.html', encoding='utf-8').read()
    title, desc, sep, wrap = src.split('\n', 3)
    assert sep.strip() == '=====', slug
    ru = json.load(open(ART + f'tr/ru/{slug}.json', encoding='utf-8'))
    t = {'slug': slug, 'title': title.strip(), 'desc': desc.strip(), 'wrap': wrap.rstrip('\n')}
    t['ld'] = make_ld(ru['ld'], t, lang)
    assert t['wrap'].count('<!--TOOL-->') == ru['wrap'].count('<!--TOOL-->'), 'TOOL mark'
    # структура: те же теги в том же порядке
    tags = lambda h: re.findall(r'<(/?[a-z0-9]+)', h)
    assert tags(t['wrap']) == tags(ru['wrap']), f'{lang}/{slug}: структура тегов отличается'
    hrefs = lambda h: re.findall(r'href="([^"]*)"', h)
    assert hrefs(t['wrap']) == hrefs(ru['wrap']), f'{lang}/{slug}: ссылки отличаются'
    json.dump(t, open(ART + f'tr/{lang}/{slug}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    cyr = len(re.findall(r'[а-яё]', strip(t['wrap']), re.I)) if lang == 'en' else 0
    print(f'{lang}/{slug}: title {len(t["title"])}, desc {len(t["desc"])}' + (f', cyr {cyr}' if lang == 'en' else ''))


# --- старые страницы: разметка строится обобщённо ---
SECT = {'kk': {'Текст': 'Мәтін және тіл', 'Госреестры': 'Мемлекеттік тізілімдер', 'Ислам': 'Ислам', 'Финансы': 'Қаржы', 'Все инструменты': 'Барлық құралдар'},
        'en': {'Текст': 'Text & language', 'Госреестры': 'State registers', 'Ислам': 'Islam', 'Финансы': 'Finance', 'Все инструменты': 'All tools'}}


def make_ld2(ru_ld, t, lang):
    if ru_ld is None:
        return None
    ld = copy.deepcopy(ru_ld)
    w = t['wrap']
    h1 = strip(re.search(r'<h1>(.*?)</h1>', w, re.S).group(1))
    faq = [(strip(q), strip(a)) for q, a in re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', w, re.S)]
    for g in ld.get('@graph', [ld]):
        ty = g['@type']
        if 'inLanguage' in g:
            g['inLanguage'] = lang
        if ty == 'BreadcrumbList':
            items = g['itemListElement']
            for it in items[1:-1]:
                it['name'] = SECT[lang].get(it['name'], it['name'])
            items[-1]['name'] = SECT[lang].get(items[-1]['name'], h1)
        elif ty in ('WebApplication', 'SoftwareApplication'):
            g['name'] = h1
        elif ty == 'Article':
            g['headline'] = t['title']
            if 'description' in g:
                g['description'] = t['desc']
            g['author']['name'] = AUTHOR[lang]
        elif ty == 'FAQPage':
            assert len(faq) == len(g['mainEntity']), 'FAQ count'
            for q, (qq, aa) in zip(g['mainEntity'], faq):
                q['name'] = qq
                q['acceptedAnswer']['text'] = aa
    return ld


make_ld = lambda ru_ld, t, lang: make_ld2(ru_ld, t, lang)


if __name__ == '__main__':
    langs = [a for a in sys.argv[1:] if a in ('kk', 'en')] or ['kk', 'en']
    slugs = [a for a in sys.argv[1:] if a not in ('kk', 'en')] or SLUGS
    for l in langs:
        for s in slugs:
            if os.path.exists(ART + f'tr_me/{l}/{s}.html'):
                one(l, s)

