"""IndexNow: сообщает Bing, Яндексу и другим поисковикам о новых и изменённых страницах.

Запуск из корня репозитория:
  python3 tools/indexnow.py all    # все адреса из public/sitemap.xml
  python3 tools/indexnow.py diff   # страницы, изменённые последним коммитом (по умолчанию)

Ключ — файл public/<ключ>.txt (публичный по правилам IndexNow, не секрет).
"""
import glob, json, os, re, subprocess, sys, urllib.request

SITE = 'https://toolo-kz.pages.dev'
HOST = 'toolo-kz.pages.dev'
ENDPOINT = 'https://api.indexnow.org/indexnow'
SKIP = ('statistika', 'assets', 'api')


def key():
    for f in glob.glob('public/*.txt'):
        k = os.path.basename(f)[:-4]
        if re.fullmatch(r'[0-9a-f]{32}', k) and open(f).read().strip() == k:
            return k
    sys.exit('нет файла ключа public/<ключ>.txt')


def all_urls():
    return re.findall(r'<loc>([^<]+)</loc>', open('public/sitemap.xml', encoding='utf-8').read())


def diff_urls():
    out = subprocess.run(['git', 'diff', '--name-only', 'HEAD~1', 'HEAD', '--', 'public/'],
                         capture_output=True, text=True).stdout.split()
    urls = []
    for f in out:
        if not f.endswith('index.html') or not os.path.exists(f):
            continue
        path = f[len('public/'):-len('index.html')]
        if path.split('/')[0] in SKIP or path.startswith(tuple(l + '/' + s for l in ('kk', 'en') for s in SKIP)):
            continue
        urls.append(SITE + '/' + path)
    return urls


def send(urls, k):
    for i in range(0, len(urls), 10000):
        body = json.dumps({'host': HOST, 'key': k, 'keyLocation': f'{SITE}/{k}.txt',
                           'urlList': urls[i:i + 10000]}).encode()
        req = urllib.request.Request(ENDPOINT, body, {'Content-Type': 'application/json; charset=utf-8'})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                print('IndexNow:', r.status, len(urls[i:i + 10000]), 'адресов')
        except urllib.error.HTTPError as e:
            print('IndexNow ошибка:', e.code, e.read()[:300])
            if e.code not in (200, 202):
                sys.exit(1)


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'diff'
    urls = all_urls() if mode == 'all' else diff_urls()
    if not urls:
        print('нечего отправлять')
    else:
        send(urls, key())
