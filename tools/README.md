# Служебные скрипты toolo (не публикуются на сайте)

Cloudflare Pages отдаёт только `public/`, эта папка на сайт не попадает.

Скрипты рассчитаны на раскладку:
- `/home/claude/toolo` — клон репозитория;
- `/home/claude/art` — рабочая папка (скопировать туда содержимое `tools/`).

```
git clone https://github.com/shyn9494/toolo /home/claude/toolo
mkdir -p /home/claude/art && cp -r /home/claude/toolo/tools/* /home/claude/art/
cd /home/claude/art
python3 tr.py extract <slug>      # RU-страница → tr/ru/<slug>.json
python3 tr_me.py kk <slug>        # tr_me/kk/<slug>.html → public/kk/<slug>/
python3 sync_lang.py              # пересобрать языковые версии, переключатели, TOOLO_PAGES
python3 sitemap.py                # пересобрать public/sitemap.xml
```

Формат `tr_me/<lang>/<slug>.html`: строка 1 — title, строка 2 — description, строка 3 — `=====`, дальше тело страницы с `<!--TOOL-->` на месте инструмента. Теги и ссылки должны совпадать с RU-версией один в один — `tr_me.py` это проверяет.

Состояние на 20.12.2026: RU — все страницы; KK — все 91; EN — все 91 страница (исходники переводов — tools/tr_me/en/).

## IndexNow (Bing, Яндекс и др.)
Ключ — `public/<ключ>.txt`. После каждого коммита в `public/` GitHub Action `.github/workflows/indexnow.yml` ждёт 3 минуты выкладку и отправляет изменённые страницы (`python3 tools/indexnow.py diff`). Все адреса разом: Actions → IndexNow → Run workflow (mode `all`).

## Предложения посетителей
Блок «Не нашли нужный инструмент?» (`public/assets/idea.js`) подключается из `hit.js` на всех страницах, кроме /statistika. Отправка — `functions/api/idea.js`: таблица `ideas` в той же базе STATS, сохраняются только текст, страница и язык; ловушка для ботов и не больше 5 предложений в день с одного устройства. Смотреть — на /statistika, блок «Предложения посетителей».
