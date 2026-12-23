"""A "print" of how every work photo looks (shape, colours, style), for "עוד כמו זה": photo-prints.json in the root of the site.
Two photos that look alike have prints that are close to each other. The site reads the file only when someone opens a photo.

  python tools/photo-prints.py           makes prints for photos that have none, and drops the prints of photos that are gone
  python tools/photo-prints.py --check   only says how many photos are waiting (needs nothing installed)

Runs by itself in .github/workflows/photo-prints.yml. The photos are read from the public list of the live site and stay on GitHub's
machine: no outside AI service is asked. The model is CLIP ViT-B/16+ 240 (open_clip, LAION-400M, MIT license).
A print is 128 numbers of one byte. They are the model's 640 numbers, cut down along the directions in which our photos differ most
(tools/photo-prints-basis.npz). When the site has twice as many photos as that was measured on, everything is made again."""
import base64
import concurrent.futures
import hashlib
import io
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'photo-prints.json'
BASIS = ROOT / 'tools' / 'photo-prints-basis.npz'
WEIGHTS = pathlib.Path(os.environ.get('PRINT_WEIGHTS', '/tmp/photo-prints/model.pt'))
WEIGHTS_URL = 'https://github.com/mlfoundations/open_clip/releases/download/v0.2-weights/vit_b_16_plus_240-laion400m_e32-699c4b84.pt'
WEIGHTS_SHA = '699c4b843885d82733517f36f0911d7e1b360bcc1314dda81d8c56c76fe9524d'
SB_URL = 'https://ierrrodoriperjrmfbun.supabase.co'
SB_KEY = 'sb_publishable_Vdh0fFHScU2-vwiyqXCpPw_tVX00CJG'   # public: the same key the site itself uses
PHOTOS_URL = 'https://photos.behazmana1.workers.dev'
DIMS = 128


def get(url, headers=None):
    for wait in (0, 3, 10):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'photo-prints', **(headers or {})}), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            err = e
            if e.code < 500 and e.code != 429:
                break
        except OSError as e:
            err = e
            if 'Tunnel' in str(e):   # a proxy that does not let us reach this address
                break
    raise err


def rows(view, cols):
    out = []
    while True:   # the database gives at most 1000 rows at a time
        page = json.loads(get(f'{SB_URL}/rest/v1/{view}?select={cols}&order={cols.split(",")[0]}&limit=1000&offset={len(out)}', {'apikey': SB_KEY}))
        out += page
        if len(page) < 1000:
            return out


def picture(paths):
    """The first of these copies that can be read: the small one, then the photo itself; from the photo store, then from Supabase."""
    from PIL import Image, ImageOps
    for p in paths:
        name = '/maker-photos/' + urllib.parse.quote(p)
        for base in (PHOTOS_URL, SB_URL + '/storage/v1/object/public'):
            try:
                return ImageOps.exif_transpose(Image.open(io.BytesIO(get(base + name)))).convert('RGB')
            except Exception:   # one bad file must not stop the others
                pass
    print('could not read', paths[-1])
    return None


def model():
    import open_clip
    if not WEIGHTS.exists():
        WEIGHTS.parent.mkdir(parents=True, exist_ok=True)
        part = WEIGHTS.with_suffix('.part')
        urllib.request.urlretrieve(WEIGHTS_URL, part)
        part.rename(WEIGHTS)
    with open(WEIGHTS, 'rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != WEIGHTS_SHA:
            sys.exit('the model file is not the one we expect')
    net, _, prepare = open_clip.create_model_and_transforms('ViT-B-16-plus-240', pretrained=str(WEIGHTS))
    return net.eval(), prepare


def looks(photos, thumbs):
    """photo -> the model's 640 numbers, length 1"""
    import torch
    net, prepare = model()
    out = {}
    pool = concurrent.futures.ThreadPoolExecutor(8)
    for at in range(0, len(photos), 16):
        part = photos[at:at + 16]
        some = [(p, prepare(im)) for p, im in zip(part, pool.map(lambda p: picture([thumbs[p], p] if p in thumbs else [p]), part)) if im]
        if not some:
            continue
        with torch.no_grad():
            v = net.encode_image(torch.stack([x for _, x in some]))
            v = (v / v.norm(dim=1, keepdim=True)).numpy()
        out.update((p, x) for (p, _), x in zip(some, v))
        print(f'{at + len(part)} of {len(photos)}', flush=True)
    return out


def main():
    photos = sorted({p for m in rows('public_makers', 'id,photos') for p in m['photos'] or []})
    if not photos:
        sys.exit('the list of photos came back empty: nothing is changed')
    old = json.loads(OUT.read_text('utf-8')) if OUT.exists() else {'measured': 0, 'prints': {}}
    again = len(photos) >= 2 * old['measured']
    have = {} if again else {p: x for p, x in old['prints'].items() if p in set(photos)}
    todo = [p for p in photos if p not in have]
    print(f'{len(photos)} photos, {len(todo)} waiting, {len(old["prints"]) - len(have) if not again else 0} gone')
    if '--check' in sys.argv:
        if os.environ.get('GITHUB_OUTPUT'):
            with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
                f.write(f'work={"yes" if todo or len(have) != len(old["prints"]) else "no"}\n')
        return

    import numpy as np
    if todo:
        found = looks(todo, {r['photo']: r['thumb'] for r in rows('public_photo_thumbs', 'photo,thumb')})
        if again:
            if len(found) < .9 * len(photos):
                sys.exit('too many photos could not be read: nothing is changed')
            all_ = np.stack(list(found.values()))
            mean = all_.mean(0)
            axes = np.linalg.svd(all_ - mean, full_matrices=False)[2][:DIMS]
            np.savez_compressed(BASIS, mean=mean.astype('float16'), axes=axes.astype('float16'))
        basis = np.load(BASIS)
        today = time.strftime('%Y-%m-%d', time.gmtime())
        for p, v in found.items():
            v = (v - basis['mean'].astype('float32')) @ basis['axes'].astype('float32').T
            # as whole numbers from -127 to 127. The second value is the day the photo was first seen: a new photo gets a place of its own
            code = base64.b64encode(np.round(v / np.abs(v).max() * 127).astype('int8').tobytes()).decode()
            have[p] = [code, old['prints'][p][1] if p in old['prints'] else today if old['prints'] else '']
    lines = ',\n'.join(f'{json.dumps(p)}:{json.dumps(have[p], separators=(",", ":"))}' for p in sorted(have))
    OUT.write_text('{"measured":%d,"prints":{\n%s\n}}\n' % (len(photos) if again else old['measured'], lines), 'utf-8', newline='\n')
    print(len(have), 'prints written')


main()
