"""Builds the two sites from ONE source (src/):  index.html (live) and beta/index.html.
    python tools/build.py            build both
    python tools/build.py --check    fail if index.html or beta/index.html are not exactly what src/ builds
Edit only the files in src/. index.html and beta/index.html are results: what is typed into them by hand is lost.

src/ files are joined in the order of their names (they are pieces of one page, not separate modules).
A part that differs between the two sites is marked with whole lines:
    //@@live          (only in the live site, optional)
    //@@beta          (only in the beta, optional)
    //@@end
To publish a beta feature to the live site: remove its markers and keep the wanted lines.
Inside a line: {{UP}} is "../" in the beta and nothing in live; {{DB}} and {{DB_KEY}} come from src/config.json;
{{GUARD}} is tools/beta-guard.js (it keeps the beta away from the live database)."""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
OUT = {'live': ROOT / 'index.html', 'beta': ROOT / 'beta' / 'index.html'}


def die(why):
    sys.exit('build stopped: ' + why)


def read(path):
    return path.read_bytes().decode('utf-8')


def build(site, config, guard):
    out, only = [], None
    for f in sorted(SRC.iterdir()):
        if f.suffix not in ('.html', '.css', '.js'):
            continue
        for n, line in enumerate(re.findall(r'[^\n]*\n|[^\n]+$', read(f)), 1):
            if line.startswith('//@@'):
                word = line[4:].strip()
                if word == 'end' and only:
                    only = None
                elif word == 'live' and only is None:
                    only = 'live'
                elif word == 'beta' and only in (None, 'live'):
                    only = 'beta'
                else:
                    die(f'{f.name}:{n}: marker out of place: {line.strip()}')
            elif only in (None, site):
                out.append(line)
        if only:
            die(f'{f.name}: a //@@ part is not closed with //@@end')
    page = ''.join(out)
    for name, value in config[site].items():
        page = page.replace('{{%s}}' % name, value)
    page = page.replace('{{UP}}', '../' if site == 'beta' else '')
    left = set(re.findall(r'\{\{[A-Z_]+\}\}', page)) - {'{{GUARD}}'}
    if left:
        die('unknown words in {{ }}: ' + ', '.join(sorted(left)))
    return page.replace('{{GUARD}}', guard)


# the ways out of the beta that its guard cannot catch by itself. The two known ones: leaving a frame, and the admin that is on the live site
KNOWN_EXITS = ("window.top.location.href = window.location.href", "location.replace('../#admin')")
EXIT = r"location\.(?:assign|replace)\(|location(?:\.href)?\s*=(?!=)|signInWithOAuth\(|serviceWorker\.register\(|src=\"push\.js\"|<form[^>]*\saction="


def beta_exits(page):
    for known in KNOWN_EXITS:
        page = page.replace(known, '')
    return [page[max(0, m.start() - 40):m.end() + 40].replace('\n', ' ') for m in re.finditer(EXIT, page)]


def main():
    if sys.argv[1:] not in ([], ['--check']):
        die('the only option is --check')
    config = json.loads(read(SRC / 'config.json'))
    live_url, beta_url = 'https://' + config['live']['DB'], 'https://' + config['beta']['DB']
    guard = read(ROOT / 'tools' / 'beta-guard.js').replace('__LIVE_URL__', live_url).replace('__BETA_URL__', beta_url)
    if '</script' in guard.lower():
        die('the guard would close its own script tag')
    pages = {site: build(site, config, guard) for site in OUT}
    # safety: the beta may reach the live database only inside the guard, and for pictures
    pictures = ' ' + live_url + '/storage/v1/object/public/ ' + live_url + '/storage/v1/render/image/public/'
    if guard not in pages['beta']:
        die('the beta was built without its guard')
    if config['live']['DB'].split('.')[0] in pages['beta'].replace(guard, '').replace(pictures, ''):
        die('the live database address is in the beta')
    exits = beta_exits(pages['beta'].replace(guard, ''))
    if exits:
        die('the beta can leave the page or sign in without its guard. In a //@@beta part use window.__bzBeta.go / .oauth:\n  ' + '\n  '.join(exits))
    if config['beta']['DB'].split('.')[0] in pages['live']:
        die('the beta database address is in the live site')
    stale = [str(p.relative_to(ROOT)) for site, p in OUT.items() if not p.exists() or read(p) != pages[site]]
    if '--check' in sys.argv:
        if stale:
            die(', '.join(stale) + ' is not what src/ builds. Change src/ and run: python tools/build.py')
        print('index.html and beta/index.html match src/')
        return
    for site, p in OUT.items():
        p.write_bytes(pages[site].encode('utf-8'))
    print('built. changed: ' + (', '.join(stale) or 'nothing'))


main()
