"""Обновляет public/assets/data/esim.json из открытого фида Airalo (https://www.airalo.com/products.xml).
Берём только локальные пакеты стран из списка на странице eSIM: дни, ГБ (-1 = безлимит), цена в USD, оператор для ссылки."""
import json, re, sys, urllib.request, datetime
import xml.etree.ElementTree as ET

SLUGS = ['turkey', 'united-arab-emirates', 'georgia', 'egypt', 'thailand', 'china', 'south-korea', 'japan', 'vietnam', 'uzbekistan', 'kyrgyzstan',
         'azerbaijan', 'armenia', 'india', 'malaysia', 'indonesia', 'maldives', 'qatar', 'saudi-arabia', 'germany', 'italy', 'spain', 'france',
         'czech-republic', 'united-kingdom', 'united-states', 'montenegro', 'serbia']
G = '{http://base.google.com/ns/1.0}'
OUT = 'public/assets/data/esim.json'

req = urllib.request.Request('https://www.airalo.com/products.xml', headers={'User-Agent': 'toolo-kz.pages.dev feed updater'})
root = ET.fromstring(urllib.request.urlopen(req, timeout=120).read())
c = {}
for it in root.iter('item'):
    mpn = (it.findtext(G + 'mpn') or '').strip()
    m = re.fullmatch(r'airalo-esim-([a-z0-9-]+)-(\d+)days?-((\d+(?:\.\d+)?)gb|unlimited)', mpn)
    if not m or m.group(1) not in SLUGS:
        continue
    slug, days, vol = m.group(1), int(m.group(2)), m.group(3)
    link = (it.findtext(G + 'link') or '').strip()
    path = re.sub(r'^https://www\.airalo\.com(/ru)?', '', link).split('?')[0]
    pm = re.fullmatch('/' + re.escape(slug) + r'-esim/(.+)-' + str(days) + r'days?-' + re.escape(vol), path)
    if not pm:
        continue
    price = (it.findtext(G + 'sale_price') or '').strip() or (it.findtext(G + 'price') or '').strip()
    try:
        price = float(price.split()[0])
    except ValueError:
        continue
    gb = -1 if vol == 'unlimited' else float(m.group(4))
    gb = int(gb) if gb == int(gb) else gb
    o = c.setdefault(slug, {'op': pm.group(1), 'p': []})
    row = [days, gb, price] + ([] if pm.group(1) == o['op'] else [pm.group(1)])
    o['p'].append(row)
for o in c.values():
    o['p'].sort(key=lambda r: (r[0], r[1]))
if len(c) < 20:
    sys.exit(f'Слишком мало стран в фиде: {len(c)} — файл не трогаю')
old = json.load(open(OUT, encoding='utf-8')) if __import__('os').path.exists(OUT) else {}
if old.get('c') == c:
    print('без изменений'); sys.exit(0)
json.dump({'updated': datetime.date.today().isoformat(), 'src': 'Airalo', 'c': c}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('обновлено:', len(c), 'стран')
