"""Карта сайта: русские страницы + переведённые версии с hreflang."""
import os, re, sys
sys.path.insert(0, '/home/claude/art'); import tr
P = tr.PUB; S = tr.SITE
pages = ['']  # главная
for d in sorted(os.listdir(P)):
    if d in ('kk', 'en', 'assets', 'statistika', 'admin') or not os.path.exists(P + d + '/index.html'):
        continue
    if 'noindex' in open(P + d + '/index.html', encoding='utf-8').read()[:3000]:
        continue
    pages.append(d)
old = open(P + 'sitemap.xml', encoding='utf-8').read()
lm = {m[0].replace(S, '').strip('/'): m[1] for m in re.findall(r'<loc>([^<]*)</loc><lastmod>([^<]*)</lastmod>', old)}
import subprocess
REPO = os.path.dirname(P.rstrip('/'))
def gitdate(slug):
    f = os.path.join('public', slug, 'index.html') if slug else 'public/index.html'
    try:
        d = subprocess.run(['git', '-C', REPO, 'log', '-1', '--format=%cs', '--', f], capture_output=True, text=True, timeout=10).stdout.strip()
    except Exception:
        d = ''
    return d or lm.get(slug, '2026-12-16')
out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
n = 0
for slug in pages:
    p = slug + '/' if slug else ''
    langs = ['ru', 'kk', 'en'] if slug == '' else tr.avail(slug)
    url = lambda l: f'{S}/{p}' if l == 'ru' else f'{S}/{l}/{p}'
    alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{url(l)}"/>' for l in langs) + (f'<xhtml:link rel="alternate" hreflang="x-default" href="{url("ru")}"/>' if len(langs) > 1 else '')
    for l in langs:
        out.append(f'  <url><loc>{url(l)}</loc><lastmod>{gitdate(slug)}</lastmod>{alt}</url>'); n += 1
out.append('</urlset>')
open(P + 'sitemap.xml', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
# копия под другим именем: Google Search Console кэширует старый статус «Не получено» по прежнему адресу
open(P + 'sitemap-toolo.xml', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(n, 'адресов в карте сайта')
