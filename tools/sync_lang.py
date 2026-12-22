"""Пересобирает все готовые переводы, ставит hreflang/переключатель и обновляет список страниц в словарях."""
import os, re, json, sys
sys.path.insert(0, '/home/claude/art'); import tr
P = '/home/claude/toolo/public/'
ok = {l: [] for l in tr.LANGS}
for f in sorted(os.listdir(tr.TR + 'ru')):
    s = f[:-5]
    for l in tr.LANGS:
        if os.path.exists(tr.TR + f'{l}/{s}.json'):
            tr.build(l, s); ok[l].append(s)
tr.links()
# список страниц берём из готовых public/<lang>/<slug>/, а не из tr/<lang>/*.json:
# в свежем клоне tr/ пустой, и список иначе обнулится
for l in tr.LANGS:
    ok[l] = sorted(d for d in os.listdir(P + l) if os.path.isfile(P + f'{l}/{d}/index.html'))
for l in tr.LANGS:
    p = P + f'assets/i18n/{l}.js'; t = open(p).read()
    t = re.sub(r'window\.TOOLO_PAGES = .*;', 'window.TOOLO_PAGES = ' + json.dumps(ok[l]) + ';', t)
    open(p, 'w').write(t)
print({l: len(v) for l, v in ok.items()}, 'переведённых страниц')
