"""Обновляет статичную копию каталога на главной (для поисковиков и без JS) из assets/catalog.js.
Запуск: python3 tools/prerender_hub.py"""
import subprocess, re, os
P = os.path.join(os.path.dirname(__file__), '..', 'public')
html = subprocess.run(['node', '-e', "global.window={};const s=require('fs').readFileSync(process.argv[1],'utf8');eval(s.replace(/^const /gm,'var ')+';process.stdout.write(tooloCatalogHTML())')", os.path.join(P, 'assets/catalog.js')], capture_output=True, text=True, check=True).stdout
p = os.path.join(P, 'index.html'); s = open(p, encoding='utf-8').read()
f = s.find('<footer class="foot">')
a = s.find('<section class="tt-group"'); b = s.rfind('</section>', 0, f) + len('</section>')
assert 0 < a < b < f
s = s[:a] + html + s[b:]
open(p, 'w', encoding='utf-8').write(s)
print('каталог на главной обновлён:', html.count('tt-card'), 'карточек')
