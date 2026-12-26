"""Создаёт отдельную страницу toolo для инструмента из модуля: инструмент сверху, под ним большая статья, вопросы-ответы и разметка для Google.

Использование (в своём файле):
    import sys; sys.path.insert(0, '/home/claude/art'); from newpage import make
    make(slug='obedinit-pdf', mod='docs', only='merge', section='Документы', section_hash='docs',
         h1='Объединить PDF онлайн', title='Объединить PDF онлайн бесплатно — toolo',
         desc='...', lead='...', article='<h2>..</h2><p>..</p>', faq=[('Вопрос?', 'Ответ.')],
         sources=['...'], related=[('/szhat-pdf', 'Сжать PDF')])
"""
import json, html, os, re

ROOT = '/home/claude/toolo/public/'
DATE_ISO, DATE_RU = '2026-12-16', '16 декабря 2026'
SITE = 'https://toolo-kz.pages.dev'
MODV = '14'


def _strip(t):
    return html.unescape(re.sub('<[^>]+>', '', t)).strip()


def make(slug, mod, only, section, section_hash, h1, title, desc, lead, article, faq, sources, related=(), opts=None):
    assert re.fullmatch(r'[a-z0-9-]+', slug), 'slug: только латиница, цифры и дефис'
    assert 30 <= len(title) <= 75, f'title {len(title)} символов: нужно 30–75'
    assert 110 <= len(desc) <= 170, f'description {len(desc)} символов: нужно 110–170'
    assert '<h1' not in article, 'h1 в статье не нужен'
    url = f'{SITE}/{slug}/'
    ids = []

    def hid(m):
        n = len(ids) + 1
        ids.append((f's{n}', _strip(m.group(1))))
        return f'<h2 id="s{n}">{m.group(1)}</h2>'
    body = re.sub(r'<h2>(.*?)</h2>', hid, article)
    words = len(_strip(re.sub('<[^>]+>', ' ', body)).split())
    toc = '<nav class="toc" aria-label="Содержание"><b>Содержание</b><ol>' + ''.join(f'<li><a href="#{i}">{html.escape(t)}</a></li>' for i, t in ids) + '<li><a href="#faq">Частые вопросы</a></li></ol></nav>'
    src = '<p class="src">Источники: ' + '; '.join(sources) + '. Материал справочный и не заменяет консультацию специалиста.</p>'
    rel = ''.join(f'<a href="{u}">{t}</a>' for u, t in related)
    o = {'bare': True, 'only': only, 'noHash': True}
    if opts:
        o.update(opts)
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'toolo', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': section, 'item': f'{SITE}/#{section_hash}'},
            {'@type': 'ListItem', 'position': 3, 'name': h1, 'item': url}]},
        {'@type': 'WebApplication', 'name': h1, 'url': url, 'applicationCategory': 'UtilitiesApplication', 'operatingSystem': 'Web', 'inLanguage': 'ru',
         'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'KZT'}},
        {'@type': 'Article', 'headline': title, 'description': desc, 'datePublished': DATE_ISO, 'dateModified': DATE_ISO, 'inLanguage': 'ru',
         'author': {'@type': 'Organization', 'name': 'Редакция toolo', 'url': SITE + '/o-proekte'},
         'publisher': {'@type': 'Organization', 'name': 'toolo', 'url': SITE + '/'}, 'mainEntityOfPage': url, 'image': SITE + '/assets/og.png'},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': _strip(q), 'acceptedAnswer': {'@type': 'Answer', 'text': _strip(a)}} for q, a in faq]}]}
    e = lambda s: html.escape(s, quote=True)
    page = f'''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="toolo"><meta property="og:locale" content="ru_RU">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/seo.css">
<link rel="stylesheet" href="/assets/mod/mod.css?v={MODV}">
<link rel="stylesheet" href="/assets/theme.css?v=7">
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False)}
</script>
<script src="/assets/hit.js?v=12" defer></script>
</head>
<body>
<header class="top"><a href="/">toolo<small>рабочий портал Казахстана</small></a>
  <nav class="tn"><a href="/">Главная</a><a href="/instrumenty">Все инструменты</a></nav></header>
<div class="wrap">
  <nav class="crumb"><a href="/">Главная</a> / <a href="/#{section_hash}">{section}</a> / {h1}</nav>
  <h1>{h1}</h1>
  <p class="lead">{lead}</p>
  <div class="tool" id="app"><div class="tm-msg"><span class="tm-spin"></span> Загрузка…</div></div>
  <article class="art">
  <div class="art-meta"><span><b>Редакция toolo</b></span><span>Обновлено {DATE_RU}</span><span>{max(3, round(words / 180))} мин чтения</span></div>
  {toc}
{body}
  {src}
  </article>
  <h2 id="faq">Частые вопросы</h2>
  <div class="faq">
{''.join(f'    <details><summary>{q}</summary><p>{a}</p></details>' + chr(10) for q, a in faq)}  </div>
  <div class="related"><b>Другие инструменты toolo:</b><br>
    {rel}<a href="/#{section_hash}">Весь раздел «{section}»</a><a href="/instrumenty"><b>Все инструменты →</b></a></div>
  <footer>© 2026 toolo. Все права защищены. · <a href="/o-proekte">О проекте</a> · <a href="/politika-konfidencialnosti">Политика конфиденциальности</a> · <a href="/usloviya-ispolzovaniya">Условия использования</a> · Разработка — <a href="https://daiyn-studio.pages.dev/" rel="noopener">Daiyn Studio</a></footer>
</div>
<script src="/assets/data/rates.js?v=1"></script>
<script src="/assets/mod/core.js?v={MODV}"></script>
<script src="/assets/mod/{mod}.js?v={MODV}"></script>
<script>TM.{mod}(document.getElementById('app'), null, {json.dumps(o)});</script>
</body>
</html>
'''
    os.makedirs(ROOT + slug, exist_ok=True)
    open(ROOT + slug + '/index.html', 'w', encoding='utf-8').write(page)
    print(f'{slug}: {words} слов в статье, {len(faq)} вопросов')
    return words
