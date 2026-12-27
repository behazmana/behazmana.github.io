"""Builds the beta copy of the site: beta/index.html + beta/manifest.webmanifest, from index.html.
WARNING: new features are written straight into beta/index.html, so a full build from index.html THROWS THEM AWAY.
A full build therefore refuses to replace an existing beta. To refresh the guard / database of the beta use --reguard.
Only when the owner wants the beta reset to the live page:   python tools/make-beta.py --replace-beta
The beta works for real against its OWN database, the Supabase project "behazmana-beta" (BETA_URL below),
which holds a copy of the live site's public data. tools/beta-guard.js refuses every request to the live database.
  python tools/make-beta.py --reguard   puts the current guard and the beta database into the existing beta/index.html
                                       (for a beta built by another thread from a page that is not index.html)."""
import datetime
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BETA = ROOT / 'beta'
BETA_URL = 'https://synktaichklzhrwugneo.supabase.co'          # the beta's own database (project behazmana-beta)
BETA_KEY = 'sb_publishable_i1iIjmrPceFAf-TQL6iAmg_D1KtyKw6'    # public, like the live site's key
# the beta's Cloudflare Worker for new photos (photo-store/worker.js), for example 'https://photos-beta.NAME.workers.dev'. Empty = not in use, photos go to Supabase
BETA_PHOTOS = 'https://photos-beta.behazmana1.workers.dev'
# the bucket's own public address (R2 > the bucket > Settings > Public Development URL), used only when the Worker does not answer. Empty = none
BETA_PHOTOS_SPARE = ''
# the live site's Worker: a photo of a live maker is shown from there (the beta's Worker sends the browser to it)
LIVE_PHOTOS = 'https://photos.behazmana1.workers.dev'


def die(why):
    sys.exit('make-beta stopped: ' + why)


unknown = [a for a in sys.argv[1:] if a not in ('--reguard', '--replace-beta')]
if unknown:
    die('unknown option: ' + ' '.join(unknown))
REGUARD = '--reguard' in sys.argv
if not REGUARD and (BETA / 'index.html').exists() and '--replace-beta' not in sys.argv:
    die('beta/index.html already exists, and a full build would replace it with a copy of the live page.\n'
        '  Work that exists only in the beta would be lost. Nothing was changed.\n'
        '  To put the current guard and beta database into the existing beta:  python tools/make-beta.py --reguard\n'
        '  To really reset the beta to the live page (ask Yoav first):         python tools/make-beta.py --replace-beta')
html = ((BETA if REGUARD else ROOT) / 'index.html').read_text(encoding='utf-8')
guard = (ROOT / 'tools' / 'beta-guard.js').read_text(encoding='utf-8')

LIVE_URL = 'https://ierrrodoriperjrmfbun.supabase.co'
m = re.search(r"SUPABASE_URL:\s*'(https://[^']+)'", html)
if not m:
    die('SUPABASE_URL was not found in CONFIG')
if m.group(1).strip() not in (LIVE_URL, BETA_URL):
    die('CONFIG points at a database that is neither the live one nor the beta one: ' + m.group(1))
guard = guard.replace('__LIVE_URL__', LIVE_URL).replace('__BETA_URL__', BETA_URL)
if '</script' in guard.lower():
    die('the guard would close its own script tag')

def sub(pattern, repl, text, what, need=True):
    out, n = re.subn(pattern, repl, text)
    if need and not n:
        die('could not find ' + what)
    return out


# --- the beta's own database, never the live one
# (CONFIG and the page's Content-Security-Policy both: the browser itself then refuses the live database too)
html = html.replace(LIVE_URL.split('//')[1], BETA_URL.split('//')[1])
# pictures only (never data) may still come from the live site: makers added there after the copy show their photos at once
LIVE_IMG = ' ' + LIVE_URL + '/storage/v1/object/public/ ' + LIVE_URL + '/storage/v1/render/image/public/'
html = html.replace(LIVE_IMG.replace(LIVE_URL, BETA_URL), '')   # a beta that already had it (--reguard)
html = sub(r'(img-src [^;"]*)', lambda m: m.group(1) + LIVE_IMG, html, 'img-src in the Content-Security-Policy')
html = sub(r"SUPABASE_ANON_KEY:\s*'[^']*'", "SUPABASE_ANON_KEY: '" + BETA_KEY + "'", html, 'SUPABASE_ANON_KEY in CONFIG')


def no_live(page):
    rest = page.replace(guard, '').replace(LIVE_IMG, '')
    if LIVE_URL in rest or LIVE_URL.split('//')[1].split('.')[0] in rest:
        die('the live database address is still in the page')


STAMP = datetime.datetime.now().strftime('%d.%m %H:%M')

# --- parts of the admin screen that are only in the beta for now (each a file of its own, so any rebuild keeps them)
BETA_SCRIPTS = ['admin-taste.js']


def photo_store(page):
    # the addresses of the extra photo storage: in CONFIG, and in the Content-Security-Policy (pictures from both, uploads only to the Worker)
    for name, now, rules in (('PHOTOS_URL', BETA_PHOTOS, ('img-src', 'connect-src')), ('PHOTOS_SPARE', BETA_PHOTOS_SPARE, ('img-src',))):
        if now and not re.fullmatch(r'https://[a-z0-9.-]+', now):
            die(name + ' must be https://name with no slash at the end')
        was = re.search(name + r": '([^']*)'", page)
        if not was:
            if now:
                die(name + ' was not found in CONFIG')
            continue
        page = page.replace(was.group(0), name + ": '" + now + "'", 1)
        for rule in rules:
            if was.group(1):
                page = re.sub('(' + rule + ' [^;"]*?) ' + re.escape(was.group(1)) + '(?=[ ;"])', r'\1', page, count=1)
            if now:
                page = re.sub('(' + rule + ' [^;"]*)', lambda m: m.group(1) + ' ' + now, page, count=1)
    page = page.replace(' ' + LIVE_PHOTOS, '')   # pictures only: out of every rule, and into img-src alone
    return re.sub(r'(img-src [^;"]*)', lambda m: m.group(1) + ' ' + LIVE_PHOTOS, page, count=1)


def beta_only(page):
    page = photo_store(page)
    # in the beta the owner's view bar (ניהול / יוצר / קונה / קונה לא רשום) shows in the phone's browser too, not only in the installed app
    page = re.sub(r"const pvAllowed = \(\) => PV !== 'admin' \|\| [^\n]*;", "const pvAllowed = () => PV !== 'admin' || (isOwner() && isStandalone());", page, count=1)
    page = page.replace('const pvAllowed = () => PV !== \'admin\' || (isOwner() && isStandalone());',
                        'const pvAllowed = () => PV !== \'admin\' || (isOwner() && (isStandalone() || IS_BETA)) || (IS_BETA && !!window.__bzBeta && !!__bzBeta.liveEmail && __bzBeta.liveEmail === String(CONFIG.ADMIN_EMAIL || \'\').trim().toLowerCase());')
    # copied makers have no phone in the beta: a practice contact keeps the WhatsApp and phone icons where the live site has them (see beta-guard.js)
    for field, row in (('contact', 'm'), ('phone', 'r')):
        was = f'{field}: contactPhone({row}.contact_phone), email: contactEmail({row}.contact_email)'
        now = f'{field}: contactPhone({row}.contact_phone) || __bzBeta.contact({row}.contact_email), email: contactEmail({row}.contact_email)'
        if now not in page and not (was in page):
            die('could not find where the page reads a phone: ' + was)
        # the requests screen reads "phone" the same way, but there a missing phone means the maker declined: only the first place (works for sale)
        if now not in page:
            page = page.replace(was, now, 1)
    # one admin screen, the live one (Yoav 22.12): every way to the admin in the beta leads there, except a #admin-preview link (see beta-guard.js)
    hook = "function render(scroll) {\n"
    go_live = "  if (cur().s === 'radmin' && !(window.__bzBeta && __bzBeta.adminPreview)) { location.replace('../#admin'); return; }   /* beta: the admin is on the live site */\n"
    if go_live not in page:
        if hook not in page:
            die('could not find render() to send the admin to the live site')
        page = page.replace(hook, hook + go_live, 1)
    return add_beta_scripts(page)


def add_beta_scripts(page):
    for f in BETA_SCRIPTS:
        tag = '<script src="../' + f + '" defer></script>'
        if tag not in page and '<script src="' + f + '"' not in page:
            if '</body>' not in page:
                die('</body> was not found')
            page = page.replace('</body>', tag + '\n</body>', 1)
    return page


if REGUARD:
    # a beta that is already built: swap only the guard and the bar's words, nothing else
    html, n = re.subn(r'(<meta name="robots" content="noindex, nofollow">\n<script>)[\s\S]*?(</script>)', lambda m: m.group(1) + guard + m.group(2), html, count=1)
    if not n:
        die('the guard was not found in beta/index.html')
    html = sub(r'בטא מ־[0-9.: ]+, שום דבר לא נשמר\. חזרה לניהול|בטא מ־[0-9.: ]+, נשמר רק בבטא\. חזרה לניהול', 'בטא מ־' + STAMP + ', נשמר רק בבטא. חזרה לניהול', html, 'the beta bar of the site')
    html = beta_only(html)
    no_live(html)
    (BETA / 'index.html').write_text(html, encoding='utf-8', newline='\n')
    print('put the current guard and the beta database into beta/index.html')
    sys.exit(0)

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
html = sub(r'אתם בבטא\. חזרה לניהול', 'בטא מ־' + STAMP + ', נשמר רק בבטא. חזרה לניהול', html, 'the beta bar of the site')

# --- own manifest and name (the admin manifest is never used here)
html = html.replace('admin.webmanifest', 'manifest.webmanifest')
html = sub(r'(<meta name="apple-mobile-web-app-title" content=")[^"]*(")', r'\1בהזמנה בטא\2', html, 'the app title', need=False)

# --- files of the site are one folder up
html = sub(r'''(["'`(]|,\s|\s)(img/|logo/)(?=[\w$])''', r'\1../\2', html, 'the picture paths')
html = sub(r'''(["'])(favicon\.svg|photo-sizes\.js|photo-words\.js|photo-prints\.json|map-israel\.js|apple-touch-icon\.png|admin-apple-touch-icon\.png)(?=["'])''', r'\1../\2', html, 'the file paths')
if (BETA / 'photo-words.js').exists():     # newer photo words, not on the live site yet: when they are published, move the file up and delete the beta's copy
    html = html.replace('"../photo-words.js"', '"photo-words.js"')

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
                 'description': 'הבטא של בהזמנה. מה שנשמר כאן נשמר רק בבטא.', 'theme_color': '#1f2619'})
for icon in manifest['icons']:
    icon['src'] = '../' + icon['src']

html = beta_only(html)
no_live(html)
BETA.mkdir(exist_ok=True)
(BETA / 'index.html').write_text(html, encoding='utf-8', newline='\n')
(BETA / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
print('built beta/index.html and beta/manifest.webmanifest')
