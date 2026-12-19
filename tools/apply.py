"""Ставит статью под инструмент на отдельной странице toolo: текст, оглавление, вопросы-ответы и разметку для Google."""
import json, re, sys, html
ROOT = '/home/claude/toolo/public/'
DATE_ISO, DATE_RU = '2026-12-16', '16 декабря 2026'

def apply(slug, title, article, faq, sources):
    p = ROOT + slug + '/index.html'
    s = open(p, encoding='utf-8').read()
    # оглавление из заголовков h2 статьи
    ids = []
    def hid(m):
        n = len(ids) + 1; ids.append((f's{n}', re.sub('<[^>]+>', '', m.group(1))))
        return f'<h2 id="s{n}">{m.group(1)}</h2>'
    body = re.sub(r'<h2>(.*?)</h2>', hid, article)
    toc = '<nav class="toc" aria-label="Содержание"><b>Содержание</b><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in ids) + '<li><a href="#faq">Частые вопросы</a></li></ol></nav>'
    src = '<p class="src">Источники: ' + '; '.join(sources) + '. Материал справочный и не заменяет консультацию бухгалтера или юриста.</p>'
    block = f'''
  <article class="art">
  <div class="art-meta"><span><b>Редакция toolo</b></span><span>Обновлено {DATE_RU}</span><span>{max(3, round(len(re.sub('<[^>]+>', ' ', body).split()) / 180))} мин чтения</span></div>
  {toc}
{body}
  {src}
  </article>

'''
    # область статьи: от первого h2 после блока инструмента до блока вопросов
    if '<h2 id="faq">' not in s:  # у страницы ещё нет блока вопросов — создаём перед «related»/подвалом
        k = s.index('<div class="related"') if '<div class="related"' in s else s.index('<footer')
        k = s.rindex('\n', 0, k) + 1
        s = s[:k] + '  <h2 id="faq">Частые вопросы</h2>\n  <div class="faq">\n  </div>\n' + s[k:]
    if 'application/ld+json' not in s:
        s = s.replace('</head>', '<script type="application/ld+json">\n{"@context": "https://schema.org", "@graph": []}\n</script>\n</head>', 1)
    a = s.index('\n  <article class="art">') if '<article class="art">' in s else s.index('\n  <h2', s.index('class="tool"'))
    b = s.index('  <h2 id="faq">')
    s = s[:a] + block + s[b:]
    fa = s.index('<div class="faq">'); fb = s.index('</div>', fa) + 6
    s = s[:fa] + '<div class="faq">\n' + ''.join(f'    <details><summary>{q}</summary><p>{a_}</p></details>\n' for q, a_ in faq) + '  </div>' + s[fb:]
    # разметка: FAQPage + Article
    m = re.search(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', s, re.S)
    data = json.loads(m.group(1))
    g = data['@graph'] if '@graph' in data else [data]
    g = [x for x in g if x.get('@type') not in ('FAQPage', 'Article')]
    strip = lambda t: html.unescape(re.sub('<[^>]+>', '', t))
    g.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': strip(q), 'acceptedAnswer': {'@type': 'Answer', 'text': strip(a_)}} for q, a_ in faq]})
    g.append({'@type': 'Article', 'headline': title, 'datePublished': DATE_ISO, 'dateModified': DATE_ISO, 'inLanguage': 'ru',
              'author': {'@type': 'Organization', 'name': 'Редакция toolo', 'url': 'https://toolo-kz.pages.dev/'},
              'publisher': {'@type': 'Organization', 'name': 'toolo', 'url': 'https://toolo-kz.pages.dev/'},
              'mainEntityOfPage': f'https://toolo-kz.pages.dev/{slug}'})
    s = s[:m.start(1)] + json.dumps({'@context': 'https://schema.org', '@graph': g}, ensure_ascii=False) + s[m.end(1):]
    open(p, 'w', encoding='utf-8').write(s)
    words = len(re.sub('<[^>]+>', ' ', body).split())
    print(slug, 'ok', words, 'слов в статье')
