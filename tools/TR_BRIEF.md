# Задание: казахская и английская версии страниц toolo

toolo — бесплатный рабочий портал Казахстана (https://toolo-kz.pages.dev). Сайт трёхъязычный: русская версия — /slug, казахская — /kk/slug, английская — /en/slug. Твоя задача — полноценно перевести выданные страницы на казахский и английский. Это публичный сайт: качество перевода должно быть как у профессионального редактора, не машинное.

## Файлы
- Исходник: /home/claude/art/tr/ru/<slug>.json — поля `title` (title страницы), `desc` (meta description), `wrap` (HTML содержимого страницы; блок инструмента заменён меткой `<!--TOOL-->`), `ld` (разметка schema.org, может быть null).
- Ты пишешь: /home/claude/art/tr/kk/<slug>.json и /home/claude/art/tr/en/<slug>.json — та же структура и те же ключи (`slug`, `title`, `desc`, `wrap`, `ld`).
- Удобно писать переводы Python-скриптом /home/claude/art/tr_<группа>.py (json.dump с ensure_ascii=False) или прямо инструментом Write (валидный JSON!).
- Сборка и проверка: `cd /home/claude/art && python3 tr.py build kk <slug> && python3 tr.py build en <slug>` — создаёт /home/claude/toolo/public/kk/<slug>/index.html и /en/…

## Правила HTML
- Переводи ТОЛЬКО видимый текст и атрибуты `title`, `alt`, `aria-label`. Теги, классы, id, атрибуты `href` (оставь русские адреса как есть — сборщик сам добавит /kk/ или /en/), таблицы, структуру — не меняй. Метка `<!--TOOL-->` должна остаться ровно одна там же, где была.
- Хлебные крошки, бейджи, подписи, FAQ (`<details><summary>`), блок «Другие инструменты», подвал — тоже переводи.
- `ld`: переводи только текстовые значения (`name`, `headline`, `description`, `text` вопросов/ответов, названия в хлебных крошках). Не трогай `@type`, `@context`, адреса, даты, `price`, `priceCurrency`. Поле `inLanguage` поставь `kk` или `en`.
- `title` ≤ 70 символов, `desc` 110–170 символов. Это для поисковой выдачи: включи главный запрос на этом языке (как реально ищут: «PDF сығу онлайн», «compress PDF online»).

## Язык
**Қазақша**: литературный современный казахский, как на egov.kz и в официальных документах РК, без кальки с русского. Кириллица. Официальные термины:
ИИН — ЖСН (жеке сәйкестендіру нөмірі), БИН — БСН, НДС — ҚҚС (қосылған құн салығы), ИПН — ЖТС (жеке табыс салығы), МРП — АЕК (айлық есептік көрсеткіш), МЗП — ең төменгі жалақы (ЕТЖ), ОПВ — МЗЖ (міндетті зейнетақы жарналары), ВОСМС/ОСМС — МӘМС (міндетті әлеуметтік медициналық сақтандыру), СО — әлеуметтік аударымдар, СН — әлеуметтік салық, КГД — Мемлекеттік кірістер комитеті (МКК), Нацбанк — Қазақстан Республикасының Ұлттық Банкі, ЦОН — ХҚКО (Халыққа қызмет көрсету орталығы), ЭЦП — ЭЦҚ (электрондық цифрлық қолтаңба), ИП — ЖК (жеке кәсіпкер), ТОО — ЖШС, Налоговый кодекс — Салық кодексі, Трудовой кодекс — Еңбек кодексі, Казпочта — «Қазпошта» АҚ, КТЖ — «Қазақстан темір жолы» (ҚТЖ), ДУМК — ҚМДБ (Қазақстан мұсылмандары діни басқармасы), намаз — намаз, дәрет, ракағат, құбыла, ораза, Құрбан айт, Ораза айт, зекет; тенге — теңге, ₸ оставь. Законы называй их официальными казахскими названиями (ҚР «Дербес деректер және оларды қорғау туралы» Заңы и т.д.). Даты: «2026 жылғы 16 желтоқсан». Названия инструментов toolo переводи естественно («PDF біріктіру», «Жалақы калькуляторы»).
**English**: clear, natural international English for expats, foreign businesses and Kazakhstanis who read English. Keep local terms with a short explanation on first mention: IIN (individual identification number), BIN, VAT, MCI (monthly calculation index, МРП), minimum wage, individual income tax (IIT), mandatory pension contributions (OPV), compulsory social health insurance (OSMS/VOSMS), State Revenue Committee (SRC), National Bank of Kazakhstan, Public Service Centre (PSC/TsON), EDS (electronic digital signature), sole proprietor (IP), LLP (TOO), egov.kz, Kazpost, KTZ (Kazakhstan Temir Zholy), SAMK (Spiritual Administration of Muslims of Kazakhstan). Tenge/₸ as is. Dates: "16 December 2026".
- Числа, суммы, формулы, примеры — не меняй значения. Разделители: в kk как в ru («1 234,5»), в en — «1,234.5».
- Названия внешних сервисов, сайтов, брендов не переводи.
- Если в русском тексте упомянуты особенности русского языка (например, склонение ФИО по русским падежам, «сумма прописью» на русском) — переводи смысл, сохраняя, что инструмент работает с русским/казахским; не выдумывай новых функций.
- Не добавляй и не убирай факты. Не используй эмодзи.

## Проверка (обязательно)
1. JSON валиден, ключи на месте, `<!--TOOL-->` ровно один (если был в ru).
2. `python3 tr.py build kk <slug>` и `build en <slug>` проходят без ошибок.
3. В браузере страницы открываются без ошибок JS:
```
cd /tmp/t && python3 - <<'PY'
import asyncio,sys
sys.path.insert(0,'/tmp/t'); from harness import *
SL=['kk/slug1','en/slug1']
async def main():
    serve()
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx,pg,errs=await new_page(b)
        for s in SL:
            await pg.goto('http://127.0.0.1:8765/'+s+'/'); await pg.wait_for_timeout(900)
            print(s,'|',await pg.title(),'|',(await pg.inner_text('h1'))[:60])
        print('errs',errs); await b.close()
asyncio.run(main())
PY
```
4. Перечитай казахский текст ещё раз как редактор: грамматика, падежи, согласование, единая терминология.

## Ограничения
Не делай git commit/push. Не меняй никакие файлы, кроме tr/kk/*.json, tr/en/*.json своих страниц, своего скрипта и результата сборки public/kk/<slug>/ и public/en/<slug>/ своих страниц. Не пользуйся remote-browser.

## Отчёт
Коротко: какие страницы готовы на обоих языках; какие термины вызвали сомнения.
