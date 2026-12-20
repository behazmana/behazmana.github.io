"""Builds the practice-mode copy of the site: beta/index.html + beta/manifest.webmanifest, from index.html.
Run again after every change:   python tools/make-beta.py
Stops with an error, and writes nothing, if the page changed in a way that could let the beta send or save."""
import datetime
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BETA = ROOT / 'beta'


def die(why):
    sys.exit('make-beta stopped: ' + why)


html = (ROOT / 'index.html').read_text(encoding='utf-8')
guard = (ROOT / 'tools' / 'beta-guard.js').read_text(encoding='utf-8')

m = re.search(r"SUPABASE_URL:\s*'(https://[^']+)'", html)
if not m:
    die('SUPABASE_URL was not found in CONFIG')
guard = guard.replace('__SUPABASE_URL__', m.group(1).strip())
if '</script' in guard.lower():
    die('the guard would close its own script tag')


def sub(pattern, repl, text, what, need=True):
    out, n = re.subn(pattern, repl, text)
    if need and not n:
        die('could not find ' + what)
    return out


# --- ways out of the page that the guard cannot catch by itself
html = sub(r'SB\.auth\.signInWithOAuth\(', 'window.__bzBeta.oauth(', html, 'the Google sign-in call', need=False)
html = sub(r'(?<!top\.)(?<!\w)location\.href\s*=\s*x\.href', 'window.__bzBeta.go(x.href)', html, 'the hand-off to WhatsApp or mail', need=False)
left = [x for x in re.findall(r'[^\n]{0,40}(?:location\.(?:assign|replace)\(|location\.href\s*=(?!=))[^\n]{0,40}', html) if 'window.top.location.href' not in x]
if left:
    die('a new way of leaving the page appeared, check it first:\n  ' + '\n  '.join(left))
if re.search(r'<form[^>]*\saction=', html):
    die('a form with an action appeared')

# --- no notifications and no service worker
html = sub(r'<script src="push\.js"></script>\n?', '', html, 'the push.js tag', need=False)

# --- links that people share or print keep pointing at the real site
html = sub(r'\$\{location\.origin\}\$\{location\.pathname\}#', '${window.__bzBeta.live}#', html, 'the share links')
html = sub(r"location\.host \+ location\.pathname\.replace\(/\\/\$/, ''\)", "'behazmana.github.io'", html, 'the printed address', need=False)

# --- the site already puts a way-back bar on top under /beta/: it also says that this is practice (one place only)
html = sub(r'אתם בבטא\. חזרה לניהול', 'בטא מ־' + datetime.datetime.now().strftime('%d.%m %H:%M') + ', שום דבר לא נשמר. חזרה לניהול', html, 'the beta bar of the site')

# --- own manifest and name (the admin manifest is never used here)
html = html.replace('admin.webmanifest', 'manifest.webmanifest')
html = sub(r'(<meta name="apple-mobile-web-app-title" content=")[^"]*(")', r'\1בהזמנה בטא\2', html, 'the app title', need=False)

# --- files of the site are one folder up
html = sub(r'''(["'`(]|,\s|\s)(img/|logo/)(?=[\w$])''', r'\1../\2', html, 'the picture paths')
html = sub(r'''(["'])(favicon\.svg|photo-sizes\.js|photo-words\.js|map-israel\.js|apple-touch-icon\.png|admin-apple-touch-icon\.png)(?=["'])''', r'\1../\2', html, 'the file paths')

# --- never indexed, and the guard before any other script
STYLE = '''<style id="bz-beta-style">
#bz-beta-say { position: fixed; z-index: 201; left: 16px; right: 16px; top: calc(env(safe-area-inset-top, 0px) + 8px); margin-inline: auto; max-width: 400px; background: #1f2619; color: #ece8de; padding: 10px 14px; font: 14px/1.4 'Miriam Libre', sans-serif; text-align: center; direction: rtl; opacity: 0; pointer-events: none; }
#bz-beta-say.on { opacity: 1; }
@media print { #bz-beta-say, .beta-back { display: none !important; } }
</style>'''
head = '<meta charset="utf-8">'
if html.count(head) < 1 or html.find(head) > html.find('<script'):
    die('the <meta charset> line must come before the first script')
html = html.replace(head, head + '\n<meta name="robots" content="noindex, nofollow">\n<script>' + guard + '</script>', 1)
# an app left open never loads again by itself: on coming back to it, load the newer beta if there is one
FRESH = """<script id="bz-beta-fresh">
(function () {
  var seen = '', ask = function () { return fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok ? r.headers.get('last-modified') || '' : ''; }, function () { return ''; }); };
  var shown = Date.parse(document.lastModified);
  function look() { if (document.visibilityState !== 'visible') return; ask().then(function (now) { if (!now) return; if (!(seen ? now !== seen : Date.parse(now) - shown > 2000)) { seen = now; return; } if (sessionStorage.getItem('fresh') === now) return; sessionStorage.setItem('fresh', now); location.reload(); }); }
  document.addEventListener('visibilitychange', look); window.addEventListener('pageshow', look);
})();
</script>"""
html = html.replace('</head>', STYLE + '\n' + FRESH + '\n</head>', 1)

manifest = json.loads((ROOT / 'manifest.webmanifest').read_text(encoding='utf-8'))
manifest.update({'id': '/beta/', 'name': 'בהזמנה בטא', 'short_name': 'בטא', 'start_url': './', 'scope': './',
                 'description': 'מצב תרגול. שום דבר לא נשמר.', 'theme_color': '#1f2619'})
for icon in manifest['icons']:
    icon['src'] = '../' + icon['src']

BETA.mkdir(exist_ok=True)
(BETA / 'index.html').write_text(html, encoding='utf-8', newline='\n')
(BETA / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
print('built beta/index.html and beta/manifest.webmanifest')
