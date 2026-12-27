/* ---------- joining as a maker: photos go up sharp, without their hidden details ----------
   Every JPG, PNG or WebP is redrawn as a JPEG (up to 2000px on the long side, quality .82) so camera and location data are removed; it must fit in 10 MB.
   A small copy is made too, for lists and grids.
   Previews are object URLs on small lazy images, so twenty big photos never sit decoded in memory at once. */
const JP = [];                                     // picked photos: { blob, type, name, url, path }
const MAX_PHOTOS = 50, MAX_FILE = 10 * 1024 * 1024, HARD_MAX = 60 * 1024 * 1024, BIG_SIDE = 4096, BIG_Q = .92;
const OKTYPE = /^image\/(jpeg|png|webp)$/;
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const EXT_TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const fileLabel = f => { const n = Array.from(String(f && f.name || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim()).slice(0, 40).join(''); return n ? `״${n}״` : 'התמונה'; };
const typeOf = f => { const t = String(f.type || '').toLowerCase(); if (OKTYPE.test(t)) return t; if (t) return ''; const m = /\.([a-z0-9]+)$/i.exec(f.name || ''); return m && EXT_TYPE[m[1].toLowerCase()] || ''; };
function decodeImg(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('decode')); };
    img.src = url;
  });
}
/* every photo is drawn again on a canvas, so the hidden details in the file (camera model, GPS location) never leave the phone (orientation is applied while drawing).
   A photo is never made bigger than it was. Only if the result would not fit in 10 MB do we lower the quality, and as a last resort the size. */
const FULL_TRIES = [[2000, .82], [2000, .74], [1600, .74]];   /* about half the weight of the earlier 2400 / .92, with no difference to see (measured 22.12) */
/* the small copy: 810px on the short side (a two-column tile on a sharp phone screen needs up to about 620 x 770), and no more than 1440px on the long side */
const SM_SHORT = 810, SM_LONG = 1440, SM_Q = .82;
/* the tiny copy: 480px on the short side is enough for a tile in the works feed even on a sharp phone, and weighs a few dozen KB */
const XS_SHORT = 480, XS_LONG = 900, XS_Q = .75;
/* a sharp way down in size: while the picture is more than twice too big it is halved first, because one big jump looks rough on some phones.
   A step larger than 16 million pixels is skipped, since some phones cannot hold such a canvas */
function scaledCanvas(src, W, H, w, h) {
  const make = (cw, ch, from) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.drawImage(from, 0, 0, cw, ch); return c; };
  let from = src, fw = W, fh = H, step = null;
  while (fw > w * 2 && fh > h * 2) {
    const nw = Math.ceil(fw / 2), nh = Math.ceil(fh / 2); if (nw * nh > 16e6) break;
    const c = make(nw, nh, from); if (step) step.width = step.height = 0; from = step = c; fw = nw; fh = nh;
  }
  const out = make(w, h, from); if (step) step.width = step.height = 0;
  return out;
}
/* empty bars around a photo (a screenshot of a picture instead of the picture itself): finds the photo inside them, or null when it is not sure.
   It runs only after a tap on "חיתוך אוטומטי" in the crop sheet, and nothing is kept before "שמירה". All of it runs on the phone, the photo is sent nowhere.
   A bar = one flat colour (black, gray, white) from side to side. Real walls and backdrops are never that flat. It must end in one straight, sudden line across the picture.
   The clock, a name or small buttons may sit inside the bar. The opposite bar may end softly (a dark shirt at the bottom): there only the flat part is taken */
const BAR = { same: 7, off: 14, row: .97, line: .88, pair: .75, min: .02, gap: .06, keep: .2, narrow: 240, long: 2400 };
function barLines(img, W, H, down) {
  const w = down ? Math.min(W, BAR.narrow) : Math.min(W, BAR.long), h = down ? Math.min(H, BAR.long) : Math.min(H, BAR.narrow), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);   /* no smoothing: the grain of a real photo must stay visible */
  const d = g.getImageData(0, 0, w, h).data; c.width = c.height = 0;
  return { n: down ? h : w, m: down ? w : h, at: down ? (i, j) => (i * w + j) * 4 : (i, j) => (j * w + i) * 4, d };
}
function barSide(L, rev) {
  const { n, m, d } = L, at = (i, j) => L.at(rev ? n - 1 - i : i, j), mid = v => v.sort((a, b) => a - b)[v.length >> 1], C = [0, 1, 2].map(k => { const v = []; for (let i = 1; i < 9; i++) for (let j = 0; j < m; j += 4) v.push(d[at(i, j) + k]); return mid(v); });
  const diff = (i, j) => { const o = at(i, j); return Math.max(Math.abs(d[o] - C[0]), Math.abs(d[o + 1] - C[1]), Math.abs(d[o + 2] - C[2])); };
  const same = i => { let s = 0; for (let j = 0; j < m; j++) if (diff(i, j) <= BAR.same) s++; return s / m; }, off = i => { let s = 0; for (let j = 0; j < m; j++) if (diff(i, j) >= BAR.off) s++; return s / m; };
  let i = 0, end = 0, flat = 0, edge = 0;
  /* the line must reach both sides of the picture (a framed work on a black wall does not), and what follows must be a picture and not a thin rule or the edge of a button */
  const rim = Math.max(3, Math.round(m * .04)), ends = i => { let a = 0, b = 0; for (let j = 0; j < rim; j++) { if (diff(i, j) >= BAR.off) a++; if (diff(i, m - 1 - j) >= BAR.off) b++; } return Math.min(a, b) / rim >= .5; };
  const deep = [2, 3, 6, 10, 16].map(q => Math.max(q > 3 ? 4 : q, Math.round(q * n / 1600))), line = e => e >= n * BAR.min && e + deep[4] < n && ends(e + deep[0]) && ends(e + deep[2]) ? Math.min(...deep.map(q => off(e + q))) : 0;
  for (; i < n && i - end <= n * BAR.gap; i++) {
    const s = same(i);
    if (s >= BAR.row) { if (i === end) flat = flat === end ? i + 1 : flat; end = i + 1; edge = 0; }
    else { if (i === end) { edge = line(end); if (edge >= BAR.line) break; } }
  }
  return { len: end, flat, edge: edge || line(end), C, diff };
}
function barRuns(img, W, H, down) {
  const L = barLines(img, W, H, down), n = L.n, a = barSide(L, false), z = barSide(L, true), min = n * BAR.min;
  if (a.len >= n || !(a.edge >= BAR.line || z.edge >= BAR.line || a.edge >= BAR.pair && z.edge >= BAR.pair)) return null;
  const hard = s => s.edge >= BAR.pair, twin = Math.abs(a.len - z.len) < n * .03;
  /* a soft bar with things inside it, that is not the twin of the bar across: we cannot tell where the photo starts, so nothing is offered */
  if ([a, z].some(s => !hard(s) && !twin && s.len >= min && s.len !== s.flat)) return null;
  const cut = s => s.len < min ? 0 : s.len + 2;   /* 2 more lines: the edge itself is half bar */
  const from = cut(a), to = n - cut(z); if (!from && to === n || to - from < n * BAR.keep) return null;
  /* a scroll bar: a thin line near the side that runs out of the bar and into the photo. That strip goes too */
  let s0 = 0, s1 = 1;
  [[a, from], [z, n - to]].forEach(([s, l]) => {
    if (!l || !hard(s)) return; const m = L.m, on = j => [4, 7, 10].every(q => s.len > q && s.diff(s.len - q, j) >= BAR.off), lim = Math.round(m * .06);
    for (let j = 0; j < lim; j++) { if (on(j)) s0 = Math.max(s0, (j + 2) / m); if (on(m - 1 - j)) s1 = Math.min(s1, 1 - (j + 2) / m); }
  });
  return [from / n, to / n, s0, s1];
}
/* the photo's place as parts of the whole: [left, top, right, bottom] */
function findBars(img, W, H) {
  if (Math.min(W, H) < 200) return null;
  const y = barRuns(img, W, H, true); if (y) return [y[2], y[0], y[3], y[1]];
  const x = barRuns(img, W, H, false); return x ? [x[0], x[2], x[1], x[3]] : null;
}
const jpegOf = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
async function cleanPhoto(file) {
  const img = await decodeImg(file), W = img.naturalWidth, H = img.naturalHeight;
  if (!W || !H || W * H > 150e6) throw new Error('size');
  for (let n = 0; n < FULL_TRIES.length; n++) {
    const [side, q] = FULL_TRIES[n], k = Math.min(1, side / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    let c = null, blob = null;
    try { c = scaledCanvas(img, W, H, w, h); blob = await jpegOf(c, q); } catch (e) { blob = null; }
    if (!blob || blob.size > MAX_FILE) { if (c) c.width = c.height = 0; continue; }   /* a canvas too big for this phone gives no blob: the next, smaller try */
    let small = null, tiny = null;
    const ks = Math.min(1, SM_SHORT / Math.min(w, h), SM_LONG / Math.max(w, h));
    if (ks <= .85) {   /* a photo that is already about this small needs no second copy */
      try {
        const sw = Math.max(1, Math.round(w * ks)), sh = Math.max(1, Math.round(h * ks)), sc = scaledCanvas(c, w, h, sw, sh); small = await jpegOf(sc, SM_Q);
        const kt = Math.min(1, XS_SHORT / Math.min(sw, sh), XS_LONG / Math.max(sw, sh));
        if (kt <= .85) { try { const tc = scaledCanvas(sc, sw, sh, Math.max(1, Math.round(sw * kt)), Math.max(1, Math.round(sh * kt))); tiny = await jpegOf(tc, XS_Q); tc.width = tc.height = 0; } catch (e) { tiny = null; } }
        sc.width = sc.height = 0;
      } catch (e) { small = null; }
      if (small && small.size >= blob.size * .8) small = tiny = null;   /* hardly lighter: not worth the room */
    }
    c.width = c.height = 0;
    return { blob, small, tiny, shrunk: n > 0, w, h };
  }
  throw new Error('still too big');
}
/* { photo } when the file can be used (with a plain-words note when it was made smaller), { note } when it cannot */
async function preparePhoto(f) {
  const nm = fileLabel(f), type = typeOf(f);
  if (!type) return { note: `לא ניתן להוסיף את ${nm}. שמרו את התמונה כ-JPEG או PNG ונסו שוב.` };
  if (f.size > HARD_MAX) return { note: `${nm} גדולה מדי. בחרו תמונה קטנה יותר.` };
  try { const r = await cleanPhoto(f); return { photo: { blob: r.blob, ...(r.small ? { small: r.small } : {}), ...(r.tiny ? { tiny: r.tiny } : {}), type: 'image/jpeg', name: nm, w: r.w, h: r.h }, ...(r.shrunk ? { note: `${nm} כבדה מדי, אז הקטנו אותה קצת כדי שתעלה.` } : {}) }; }
  catch (e) { return { note: `לא הצלחנו לקרוא את ${nm}, ולכן לא הוספנו אותה. שמרו אותה כ-JPEG או PNG ונסו שוב.` }; }
}
function clearPhotos() { JP.forEach(p => URL.revokeObjectURL(p.url)); if (JP.portrait) URL.revokeObjectURL(JP.portrait.url); JP.length = 0; delete JP.portrait; delete JP.folder; }
/* one set of photo helpers for the join form (p = 'j') and the listing form (p = 'l') */
const photosHTML = (L = JP, max = MAX_PHOTOS, p = 'j', label = 'העבודה שהוספתם') => L.map((x, i) => `<div class="art"><img ${x.existing ? smAttrs(x.path, LB) : `src="${esc(x.url)}"`} alt="${label}, ${i + 1}" loading="lazy" decoding="async"><button type="button" class="rm" data-act="${p}rm" data-v="${i}" aria-label="הסרת תמונה ${i + 1}">${svg(UI.close)}</button>${p === 'j' ? `<button type="button" class="rm cr" data-act="jcrop" data-v="${i}" aria-label="חיתוך תמונה ${i + 1}">${svg(CROP_ICON)}</button>` : ''}</div>`).join('')
    + (L.length < max ? `<button type="button" class="add-photo" data-act="${p}pick" id="${p}-pick" aria-label="הוספת תמונה">+</button>` : '');
const portraitHTML = () => JP.portrait
  ? `<div class="art"><img src="${JP.portrait.url}" alt="התמונה שבחרתם" decoding="async"><button type="button" class="rm" data-act="jprm" aria-label="הסרת התמונה שלכם">${svg(UI.close)}</button><button type="button" class="rm cr" data-act="jcrop" data-v="p" aria-label="חיתוך התמונה שלכם">${svg(CROP_ICON)}</button></div><button type="button" class="chip" data-act="jppick">החלפת תמונה</button>`
  : `<button type="button" class="add-photo" data-act="jppick" id="j-portrait" aria-label="הוספת תמונה שלכם">+</button>`;
const photoCount = (L = JP, max = MAX_PHOTOS) => `${L.length} מתוך ${max} תמונות`;
//@@live
function drawPhotos() { const box = document.getElementById('photos'); if (box) { box.innerHTML = photosHTML(); jdPhotos(); } }
//@@beta
/* the works on the sign-up form: beside each picture, the work's name and a description. They live on the picture (cap, note), so they follow it when one is removed */
const NOTE_MAX = 1000;
const jWorksHTML = () => JP.map((x, i) => `<div class="jwork">${photosHTML([x], 0).replace(/data-v="0"/g, `data-v="${i}"`).replace(/, 1"/, `, ${i + 1}"`).replace(/תמונה 1"/g, `תמונה ${i + 1}"`)}
    <div class="jw"><label for="jw-c${i}">שם היצירה</label><input class="input" id="jw-c${i}" data-jw="cap" data-i="${i}" maxlength="60" autocomplete="off" value="${esc(x.cap || '')}"><label for="jw-n${i}">תיאור</label><textarea class="input" id="jw-n${i}" data-jw="note" data-i="${i}" rows="3" maxlength="${NOTE_MAX}">${esc(x.note || '')}</textarea></div></div>`).join('')
  + (JP.length < MAX_PHOTOS ? '<button type="button" class="add-photo" data-act="jpick" id="j-pick" aria-label="הוספת תמונה">+</button>' : '');
document.addEventListener('input', e => { const k = e.target && e.target.dataset && e.target.dataset.jw, x = k && JP[+e.target.dataset.i]; if (x) x[k] = e.target.value; });
/* what is sent: [{ p: path, c: the name, n: the description }] */
const jWords = () => JP.map(x => ({ p: x.path, c: cleanText(x.cap, 60), n: cleanBlock(x.note, NOTE_MAX) })).filter(x => x.c);
const jNoName = () => JP.findIndex(x => !cleanText(x.cap, 60) && cleanBlock(x.note));   /* a description is shown only under a name */
function drawPhotos() { const box = document.getElementById('photos'); if (box) { box.innerHTML = jWorksHTML(); jdPhotos(); } }
//@@end
function drawPortrait() { const box = document.getElementById('portrait'); if (box) { box.innerHTML = portraitHTML(); jdPhotos(); } }
async function addPhotos(files, L = JP, max = MAX_PHOTOS, msgId = 'j-pmsg', draw = drawPhotos) {
  const msg = document.getElementById(msgId), notes = [];
  for (const f of files) {
    if (L.length >= max) { notes.push(`אפשר עד ${max} תמונות. את השאר לא הוספנו.`); break; }
    const r = await preparePhoto(f); if (r.note) notes.push(r.note);
    if (r.photo) L.push({ ...r.photo, url: URL.createObjectURL(r.photo.blob) });
  }
  draw(); if (msg) msg.textContent = [...new Set(notes), L.length || L === LP ? photoCount(L, max) : ''].filter(Boolean).join(' ');
}
async function addPortrait(f) {
  const msg = document.getElementById('j-prmsg'); if (!f) return;
  const r = await preparePhoto(f);
  if (r.photo) { if (JP.portrait) URL.revokeObjectURL(JP.portrait.url); JP.portrait = { ...r.photo, url: URL.createObjectURL(r.photo.blob) }; }   /* a replaced portrait has no path yet, so it uploads again */
  if (msg) msg.textContent = r.note || '';
  drawPortrait(); const b = document.querySelector('#portrait .chip, #portrait .add-photo'); if (b) b.focus();
}
/* the small copy goes up first. The full file's name ends in -2v only when the small copy is really there, so no page asks for a file that does not exist.
   If the small copy cannot go up (for example the database was not updated yet), the photo goes up alone. x.smBase remembers a small copy already up, so a retry reuses it */
const isTaken = e => !!e && (errCode(e) === '409' || /already exists|duplicate/i.test(String(e.message || '')));
async function uploadPhoto(bucket, base, x) {
  if (PV !== 'admin') return { error: null, path: pvPhoto(URL.createObjectURL(x.blob)) };   /* the example screens: the photo stays on this screen only */
  if (PHOTOS_URL && bucket === BUCKET && base.includes('/') && !inR2(base)) {
    const there = base.replace(/\/([^/]+)$/, '/r2-$1');
    if (!x.smBase || x.smBase === there) {
      const r = await uploadPhotoTo(bucket, there, x); if (!r.error || isTaken(r.error)) return r;
      delete x.smBase; delete x.xsBase;   /* it was not taken: from the start, in Supabase */
    }
  }
  return uploadPhotoTo(bucket, base, x);
}
async function uploadPhotoTo(bucket, base, x) {
  const opts = { contentType: x.type, cacheControl: '31536000', upsert: false };
  if (x.small && x.smBase !== base) {
    const r = await photoStore(bucket).upload(`${base}-sm.jpg`, x.small, { ...opts, contentType: 'image/jpeg' });
    if (!r.error) x.smBase = base; else if (isTaken(r.error)) return { error: r.error };
  }
  /* then the tiny copy (work photos only). The name ends in -3v only when both copies are really there */
  if (bucket === BUCKET && x.tiny && x.smBase === base && x.xsBase !== base) {
    const r = await photoStore(bucket).upload(`${base}-xs.jpg`, x.tiny, { ...opts, contentType: 'image/jpeg' });
    if (!r.error || isTaken(r.error)) x.xsBase = base;
  }
  const path = x.smBase === base ? `${base}-${x.xsBase === base ? 3 : 2}v.jpg` : `${base}.${EXT[x.type] || 'jpg'}`;   /* extension from the real type */
  const { error } = await photoStore(bucket).upload(path, x.blob, opts);
  return { error, path };
}
const EMAIL_RE = /^(?!\.|.*\.[.@]|.*\.$)[^\s@\u0590-\u05ff]+@[^\s@,\u0590-\u05ff]+\.[^\s@,\u0590-\u05ff]{2,}$/;
/* a phone or a mail copied from the contacts list, WhatsApp or a document often comes with signs nobody can see (direction marks) or with a long dash.
   It looks right, so it is put right quietly, just before any form reads it */
const tidyContact = s => { const t = String(s).replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/[\u00a0\u2000-\u200a\u202f]/g, ' ').trim(); return t.includes('@') ? t : t.replace(/[\u2010-\u2015\u2212\u05be/]/g, '-'); };
['submit', 'change'].forEach(type => document.addEventListener(type, e => {
  const all = type === 'change' ? [e.target] : e.target.querySelectorAll('input');
  all.forEach(i => { if (i.matches && i.matches('input[type="tel"], input[type="email"], #p-contact')) { const t = tidyContact(i.value); if (t !== i.value) i.value = t; } });
}, true));
//@@beta
/* a second look at an email when the person leaves the field: a likely typo in the address (gmial.com), an address that does not exist or takes no mail, a throwaway inbox.
   Only a quiet note under the field, never a block: whatever is written is sent as it is. Any failure of the check itself (no connection, slow answer) says nothing.
   The DNS question carries only the part after the @, never the whole email */
const EM_KNOWN = ['gmail.com', 'googlemail.com', 'walla.co.il', 'walla.com', 'hotmail.com', 'hotmail.co.il', 'hotmail.co.uk', 'outlook.com', 'outlook.co.il', 'live.com', 'live.co.uk', 'msn.com', 'yahoo.com', 'yahoo.co.il', 'yahoo.co.uk', 'ymail.com', 'rocketmail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'gmx.com', 'gmx.net', 'mail.com', 'email.com', 'proton.me', 'protonmail.com', 'pm.me', 'zoho.com', 'yandex.com', '012.net.il', 'netvision.net.il', 'bezeqint.net', 'zahav.net.il', 'smile.net.il', 'inter.net.il', 'mail.huji.ac.il', 'post.bgu.ac.il', 'mail.tau.ac.il', 'technion.ac.il', 'campus.technion.ac.il', 'tauex.tau.ac.il'];
const EM_TEMP = new Set('mailinator.com guerrillamail.com guerrillamail.net guerrillamail.org guerrillamail.biz guerrillamail.de grr.la sharklasers.com pokemail.net spam4.me 10minutemail.com 10minutemail.net 20minutemail.com minuteinbox.com temp-mail.org temp-mail.io tempmail.com tempmail.net tempmail.dev tempmailo.com tempail.com tempr.email tmpmail.org tmpmail.net yopmail.com yopmail.fr yopmail.net cool.fr.nf jetable.org trashmail.com trashmail.de trash-mail.com wegwerfmail.de einrot.com getnada.com nada.email dispostable.com maildrop.cc throwawaymail.com mintemail.com fakeinbox.com fakemail.net emailfake.com mohmal.com emailondeck.com discard.email moakt.com mailnesia.com mytemp.email burnermail.io spamgourmet.com getairmail.com inboxkitten.com mail.tm mail.gw 1secmail.com 1secmail.org 1secmail.net mailcatch.com mailpoof.com harakirimail.com dropmail.me emailtemporanea.com tempinbox.com spambox.us mailtemp.net luxusmail.org'.split(' '));
const EM_BADEND = /\.(con|cmo|ocm|comm|cpm|vom|xom|om|cm|co)$/;   /* endings that are a slip of .com */
const EM_DNS = new Map();   /* domain -> 'ok' | 'none' | 'nomail', for this visit only */
const EM = { t: 0, n: 0 };
/* how many single changes (a letter added, dropped, swapped with its neighbour or replaced) turn a into b */
function emDist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function emGuess(dom) {
  if (EM_KNOWN.includes(dom)) return '';
  const fixed = dom === 'walla.co' ? 'walla.co.il' : dom.replace(EM_BADEND, '.com').replace(/\.co\.(l|i|ill|ol|li)$/, '.co.il').replace(/\.il\.co$/, '.co.il');
  if (fixed !== dom && EM_KNOWN.includes(fixed)) return fixed;
  let best = '', bd = 9;
  for (const k of EM_KNOWN) { const x = emDist(dom, k); if (x < bd) { bd = x; best = k; } }
  return bd <= (dom.length < 8 ? 1 : 2) ? best : '';
}
async function emLook(dom) {
  if (EM_DNS.has(dom)) return EM_DNS.get(dom);
  const ask = async type => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 4000);
    try { const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(dom)}&type=${type}`, { signal: c.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? await r.json() : null; } finally { clearTimeout(t); }
  };
  let v = '';
  try {
    const mx = await ask('MX');
    if (!mx || typeof mx.Status !== 'number') return '';
    if (mx.Status === 3) v = 'none';
    else if (mx.Status === 0) {
      const ans = (mx.Answer || []).filter(a => a.type === 15).map(a => String(a.data || '').trim());
      if (ans.length) v = ans.every(a => /^0\s+\.?$/.test(a)) ? 'nomail' : 'ok';
      else { const a = await ask('A'); v = a && a.Status === 0 ? ((a.Answer || []).some(x => x.type === 1 || x.type === 5) ? 'ok' : 'nomail') : ''; }
    }
  } catch (e) { return ''; }
  if (v) EM_DNS.set(dom, v);
  return v;
}
const EM_FIELDS = ['j-email', 'si-email', 'p-contact'];
function emNote(inp, html) {
  const f = inp.closest('.field'); if (!f) return;
  let el = f.querySelector('.emchk');
  if (!html) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('span'); el.className = 'hint emchk'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); f.appendChild(el); }
  if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; }   /* the same note stays the same element: a tap on its button is not lost when the field loses focus */
}
async function emCheck(inp) {
  const n = ++EM.n, v = String(inp.value || '').trim();
  if (!v.includes('@') || !EMAIL_RE.test(v)) { emNote(inp, ''); return; }
  const at = v.lastIndexOf('@'), dom = v.slice(at + 1).toLowerCase().replace(/\.+$/, ''), user = v.slice(0, at);
  let guess = emGuess(dom);
  /* the same name with another ending (yahoo.fr, hotmail.de) can be a real address: then only when it has no mail */
  if (guess && guess.split('.')[0] === dom.split('.')[0] && !(EM_BADEND.test(dom) && guess.endsWith('.com')) && !/^(gmail|googlemail|walla|icloud|bezeqint|netvision|zahav)$/.test(dom.split('.')[0])) { const r = await emLook(dom); if (n !== EM.n || !inp.isConnected || String(inp.value || '').trim() !== v) return; if (r === 'ok') guess = ''; }
  if (guess) { const s = `${user}@${guess}`; emNote(inp, `אולי התכוונתם ל־<span dir="ltr">${esc(s)}</span>? <button type="button" class="link sm" data-act="emfix" data-v="${esc(inp.id)}" data-s="${esc(s)}">לתקן</button>`); return; }
  if (EM_TEMP.has(dom)) { emNote(inp, 'זו נראית תיבת מייל זמנית. אם היא תימחק, לא נוכל לחזור אליכם. אפשר להמשיך בכל מקרה.'); return; }
  if (EM_KNOWN.includes(dom)) { emNote(inp, ''); return; }
  const r = await emLook(dom);
  if (n !== EM.n || !inp.isConnected || String(inp.value || '').trim() !== v) return;   /* the field changed meanwhile */
  emNote(inp, r === 'none' ? `לא מצאנו את הכתובת <span dir="ltr">${esc(dom)}</span>. כדאי לבדוק שהמייל כתוב נכון. אפשר להמשיך בכל מקרה.`
    : r === 'nomail' ? `נראה שהכתובת <span dir="ltr">${esc(dom)}</span> לא מקבלת מיילים. כדאי לבדוק שהמייל כתוב נכון. אפשר להמשיך בכל מקרה.` : '');
}
document.addEventListener('focusout', e => { const t = e.target; if (t && EM_FIELDS.includes(t.id)) emCheck(t).catch(() => {}); });
document.addEventListener('input', e => { const t = e.target; if (t && EM_FIELDS.includes(t.id)) { EM.n++; emNote(t, ''); } });
//@@end
const phoneOK = s => /^[0-9+\-\s().]{7,25}$/.test(s) && s.replace(/\D/g, '').length >= 7;
const mailLink = subj => (CONFIG.ADMIN_EMAIL || '').trim() ? `<a class="link" href="mailto:${esc(CONFIG.ADMIN_EMAIL.trim())}?subject=${encodeURIComponent(subj)}" dir="ltr">${esc(CONFIG.ADMIN_EMAIL.trim())}</a>` : 'במייל';
const STAR = '<span aria-hidden="true">*</span>';
/* a kind second line for a send error: the reason, when we can tell it from the Supabase code or message */
function sendWhy(e) {
  const msg = String((e && (e.message || e.error_description || e.error)) || ''), code = String((e && (e.code || e.statusCode || e.status)) || '');
  if (code === 'P0001' || /busy, try again/i.test(msg)) return 'יש עומס כרגע, נסו שוב בעוד כמה דקות.';
  if (!navigator.onLine || /failed to fetch|networkerror|network request failed|load failed|timed? ?out/i.test(msg)) return 'נראה שאין חיבור לאינטרנט. בדקו ונסו שוב.';
  if (code === '413' || /too large|exceed|payload/i.test(msg)) return 'אחת התמונות גדולה מדי (עד 10MB לתמונה).';
  if (/mime|invalid.*type|not supported/i.test(msg)) return 'אחת התמונות בסוג קובץ שאנחנו לא תומכים בו.';
  if (/makers_crafts_ck/.test(msg)) return 'האתר התעדכן בזמן שמילאתם. רעננו את הדף, מלאו שוב ושלחו.';
  if (/makers_story_ck/.test(msg)) return 'הסיפור ארוך מדי (עד 1000 תווים).';
  if (/makers_name_ck/.test(msg)) return 'השם ארוך מדי (עד 80 תווים).';
  if (/makers_city_ck/.test(msg)) return 'שם העיר ארוך מדי (עד 60 תווים).';
  if (/makers_phone_ck/.test(msg)) return 'הטלפון לא נראה נכון (בין 7 ל־30 תווים).';
  if (/makers_email_ck/.test(msg)) return 'המייל לא נראה נכון.';
  if (/makers_craft_other_ck|makers_craft_other_req_ck/.test(msg)) return 'כתבו את התחום ב״אחר״ במילה או שתיים (עד 40 תווים).';
  if (/requests_title_ck/.test(msg)) return 'הכותרת ארוכה מדי (עד 120 תווים).';
//@@live
  if (/requests_text_ck/.test(msg)) return 'התיאור ארוך מדי (עד 2000 תווים).';
//@@beta
  if (/requests_text_ck/.test(msg)) return 'התיאור ארוך מדי. קצרו אותו קצת, או הורידו כמה תמונות.';
//@@end
  if (/requests_contact_ck/.test(msg)) return 'פרטי הקשר לא נראים נכון.';
  if (/^(23514|22001)$/.test(code) || /violates check|too long/i.test(msg)) { const c = /constraint "([^"]+)"/.exec(msg); return 'אחד הפרטים לא התקבל, אבל לא הצלחנו לזהות איזה.' + (c ? ` (קוד לתקלה: ${c[1]})` : '') + ' כתבו לנו במייל עם הקוד הזה ונתקן מיד.'; }
  return 'תקלה אצלנו. נסו שוב עוד מעט.';
}
const errCode = e => e && (e.code || e.statusCode || e.status) ? String(e.code || e.statusCode || e.status) : '';
const showErr = (el, lead, reason) => { el.innerHTML = esc(lead) + (reason ? `<span class="small">${esc(reason)}</span>` : ''); el.hidden = false; el.scrollIntoView({ block: 'nearest' }); };
/* what is missing on the signup form is said right under that field, where the person is looking (the form is long: the note by the button was three screens away) */
function fieldErr(f, el, text) {
  const old = f.querySelector('#j-fe'); if (old) old.remove();
  if (!el) return;
  const box = el.closest('.field, fieldset') || el.parentElement, p = document.createElement('p');
  p.id = 'j-fe'; p.className = 'form-err fld-err'; p.setAttribute('role', 'alert'); p.textContent = text;
  const typing = isTextField(el);
  if (typing && box.offsetHeight > 280) el.after(p); else box.appendChild(p);   /* in a long group of fields: right under the field itself */
  el.focus({ preventScroll: true }); (typing ? el : box).scrollIntoView({ block: 'center', behavior: typing || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  aboveKeys(el, p);
}
/* the focus opens the phone's keyboard a moment later, and it covers the lower half of the screen: once it is up, the field and the note under it are brought into what is left */
let AK_OFF = null;
function aboveKeys(el, note) {
  const vv = window.visualViewport; if (AK_OFF) AK_OFF(); if (!vv || !isTextField(el)) return;
  let t = 0;
  const put = () => {
    if (!note.isConnected || note.hidden || document.activeElement !== el) return off();
    const top = Math.min(el.getBoundingClientRect().top, note.getBoundingClientRect().top), bottom = Math.max(el.getBoundingClientRect().bottom, note.getBoundingClientRect().bottom), from = vv.offsetTop + 12, to = vv.offsetTop + vv.height - 12;
//@@beta
    if (el.closest('.sheet-panel')) { sheetFit(el); if (note.getBoundingClientRect().bottom > to) note.scrollIntoView({ block: 'nearest' }); return; }
//@@end
    if (top < from || bottom > to) window.scrollBy(0, bottom - top > to - from ? bottom - to : (top + bottom) / 2 - (from + to) / 2);
  };
  const soon = () => { clearTimeout(t); t = setTimeout(() => { put(); if (AK_OFF === off) t = setTimeout(put, 450); }, 160); };
  const off = () => { vv.removeEventListener('resize', soon); clearTimeout(t); clearTimeout(end); if (AK_OFF === off) AK_OFF = null; };
  const end = setTimeout(off, 2500); AK_OFF = off;
  vv.addEventListener('resize', soon); t = setTimeout(put, 700);
}
//@@beta
/* on the sign-in page the button is brought above the keyboard together with the field, when both fit */
document.addEventListener('focusin', e => { const f = e.target.closest && e.target.closest('.authpage form'), b = f && f.querySelector('[type="submit"]'), er = f && f.querySelector('.form-err:not([hidden])'); if (b && !er && COARSE.matches && isTextField(e.target)) aboveKeys(e.target, b); });
//@@end
document.addEventListener('input', e => { const p = document.getElementById('j-fe'); if (p && e.target && e.target.closest && p.parentElement.contains(e.target)) p.remove(); });
document.addEventListener('change', e => { const p = document.getElementById('j-fe'); if (p && e.target && e.target.closest && p.parentElement.contains(e.target)) p.remove(); });
/* a signup is sent only by someone who showed that the email is theirs: the same emailed code as sign-in, over the form, so nothing typed or picked is lost */
const JV = { email: '', form: null, sent: 0, err: '', busy: false };
async function joinVerified(email) {
  try {
    const { data } = await SB.auth.getSession(), e = String((data && data.session && data.session.user && data.session.user.email) || '').toLowerCase();
    return !!e && (e === email.toLowerCase() || e === String(CONFIG.ADMIN_EMAIL || '').toLowerCase());
  } catch (x) { return false; }
}
const jvBody = () => `<form class="sheet-body" data-form="jcode" novalidate><div><h2 class="sec-title">אימות המייל</h2><p style="margin-top:6px">${JV.sent ? 'שלחנו קוד בן 8 ספרות אל' : 'שולחים קוד אל'} <span dir="ltr">${esc(JV.email)}</span>. אחרי הקוד ההרשמה נשלחת. מה שמילאתם והתמונות נשארים.</p></div>
  <div class="field"><label for="jv-code">הקוד מהמייל</label><input class="input" id="jv-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="80" dir="ltr" aria-required="true"></div>
  <p class="form-err" id="jv-err" role="alert" ${JV.err ? '' : 'hidden'}>${esc(JV.err)}</p>${JV.err && JV.bot ? botHelp('join') : ''}
  <button type="submit" class="btn block" ${JV.busy ? 'disabled' : ''}>אימות ושליחת ההרשמה</button>
  <button type="button" class="btn ghost block" data-act="jvresend" ${JV.busy ? 'disabled' : ''}>לשלוח קוד חדש</button>
  <p class="small muted">לא הגיע? בדקו בספאם. אם המייל לא נכון, סגרו ותקנו אותו בטופס.</p></form>`;
function jvDraw() { const b = document.getElementById('jv-body'); if (!b) return; const typed = (b.querySelector('#jv-code') || {}).value || ''; b.innerHTML = jvBody(); b.querySelector('#jv-code').value = typed; }
async function jvSend() {
  if (!SB || JV.busy) return;
  const left = Math.ceil((RESEND_MS - (Date.now() - JV.sent)) / 1000);
  if (JV.sent && left > 0) { toast(`אפשר לבקש קוד חדש בעוד ${left} שניות`); return; }
  JV.busy = true; JV.err = ''; JV.bot = false; jvDraw();
  const { error, left: closed } = await askCode(JV.email, { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname + '#join' });
  JV.busy = false;
  if (closed) { jvDraw(); return; }
  if (error) { codeFail(error); JV.bot = botErr(error); JV.err = JV.bot ? BOT_MSG : otpErr(error); } else JV.sent = Date.now();
  jvDraw();
}
function openJoinCode(email, f) {
  if (JV.email !== email) JV.sent = 0;
  Object.assign(JV, { email, form: f, err: '', busy: false }); clearWantsMe();
  openSheet(`<div id="jv-body">${jvBody()}</div>`, 'אימות המייל');
  if (!JV.sent || Date.now() - JV.sent >= RESEND_MS) jvSend();
  joinKeep(f, email);
}
/* kept like the trip to Google (same place, same way back), with the email the code went to. Forgotten once the signup is sent */
async function joinKeep(f, email) {
  try {
    const st = { at: Date.now(), to: 'join', gate: !!cur().gate, code: email, sent: JV.sent || Date.now(), fields: [...new FormData(f)].filter(x => x[0] !== 'hp_site' && typeof x[1] === 'string') };
    lsSet(G_KEY, st);   /* first: the page can be gone in a moment. Without the pictures of this copy, the ones of the kept form are used */
    const pics = await joinPack(); await draftDB('readwrite', s => s.put(pics, 'join'));
  } catch (e) { /* only a help: the page goes on without it */ }
}
function joinForget() { try { const o = JSON.parse(localStorage.getItem(G_KEY) || 'null'); if (o && o.code) localStorage.removeItem(G_KEY); } catch (e) { /* ignore */ } draftDB('readwrite', s => s.delete('join')); jdDrop(); }
async function jvSubmit(code) {
  if (JV.busy) return;
  if (code.length < 6) { JV.err = 'כתבו את הקוד מהמייל.'; jvDraw(); return; }
  JV.busy = true; JV.err = ''; jvDraw();
  const { error } = await verifyCode(JV.email, code);
  JV.busy = false;
  if (error) { JV.err = codeErr(error); jvDraw(); return; }
  const f = JV.form; closeSheet(true);
  setTimeout(() => { if (f && document.contains(f)) submitJoin(f); }, 120);   /* after the sheet is gone from the history */
}
async function submitJoin(f) {
  const d = Object.fromEntries(new FormData(f)), live = CFG_ON && !!SB, err = f.querySelector('#j-err'), btn = f.querySelector('button[type="submit"]');
  const v = k => String(d[k] || '').trim(), name = v('name'), city = v('city'), picked = [...new Set(new FormData(f).getAll('crafts').map(String))].filter(c => hasCraft(c) || c === 'other'), craft = picked.find(c => c !== 'other') || picked[0] || '', other = picked.includes('other') ? cleanOther(d.craft_other) : '', story = String(d.story || '').replace(/\r\n?/g, '\n').trim(), email = v('email'), phone = v('phone');
//@@live
  const done = demo => { const gate = !!cur().gate; if (!demo) joinForget(); if (!demo) { JOINED = true; lsSet(JOINED_KEY, true); PRE.open = false; loadMe(true); } clearPhotos();   /* loadMe: their own page knows about the signup at once, not only after a reload */
//@@beta
  const done = demo => { const gate = !!cur().gate; if (!demo) joinForget(); if (!demo) { JOINED = true; lsSet(JOINED_KEY, true); PRE.open = false; mkSet('sent'); loadMe(true); } clearPhotos();   /* loadMe: their own page knows about the signup at once, not only after a reload */
//@@end
    const th = { s: 'joined', name: name.split(' ')[0], demo, gate }; S.stack = gate ? [th] : [{ s: 'home' }, th]; replaceH(); render(true); };
  if (d.hp_site) { done(false); return; } /* a bot filled the hidden field: look like success, send nothing */
  f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  const soc = readSocials(new FormData(f));
  const offOrders = !REAL.workshops || !!d.offer_orders, offWs = REAL.workshops && !!d.offer_ws, wsOnly = offWs && !offOrders;
  const bad = !offOrders && !offWs ? ['j-off-o', 'בחרו לפחות אחת: עבודות בהזמנה או סדנאות.'] : !name ? ['j-name', 'כתבו שם.'] : !city ? ['j-city', 'כתבו עיר.'] : REAL.address && v('address').length < 3 ? ['j-addr', 'כתבו כתובת: רחוב ומספר, ובמקום בלי רחובות את שם היישוב.'] : !picked.length ? ['jc-wood', 'בחרו תחום.']
    : picked.includes('other') && Array.from(other).length < 2 ? ['j-other', 'כתבו איזה תחום.']
    : !email ? ['j-email', 'כתבו כתובת מייל.'] : !EMAIL_RE.test(email) ? ['j-email', 'המייל לא נראה נכון. בדקו שוב.']
    : !phone ? ['j-phone', 'כתבו מספר טלפון.'] : !phoneOK(phone) ? ['j-phone', 'הטלפון לא נראה נכון. בדקו שוב.']
    : !contactPhone(phone) ? ['j-phone', 'הטלפון יוצג באתר. כתבו מספר ישראלי, למשל 050-1234567.']
    : offWs && !String(d.ws_n || '').trim() ? ['j-ws-n', 'כתבו מה לומדים בסדנה.']
    : !JP.portrait ? ['j-portrait', 'הוסיפו תמונה שלכם.'] : !JP.length && !wsOnly ? ['j-pick', 'הוסיפו תמונת עבודה.']
//@@beta
    : jNoName() >= 0 ? [`jw-c${jNoName()}`, 'כתבו גם את שם היצירה.']
//@@end
    : soc.bad ? [`j-soc-${soc.bad}`, `${socName(soc.bad)}: כתבו קישור מלא, או שם משתמש.`]
    : offWs && wsBadPrice(new FormData(f)) ? ['j-ws-p', WS_PRICE_NOTE]
    : offWs && wsTooLong(new FormData(f), wsOnly, true) ? ['j-ws-m', WS_LONG_NOTE]
    : !d.consent ? ['j-consent', 'סמנו הסכמה לתנאים ולפרטיות.'] : null;
  if (bad) { const el = f.querySelector('#' + bad[0]); if (el.classList.contains('input')) el.setAttribute('aria-invalid', 'true'); err.hidden = true; fieldErr(f, el, bad[1]); return; }
  err.hidden = true; fieldErr(f, null);
  if (CFG_ON && !live) { err.textContent = AD.failed ? 'אין חיבור, וההרשמה לא נשמרה. רעננו ונסו שוב.' : 'החיבור נטען. נסו שוב.'; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); return; }
  if (!live) { done(true); return; }
  if (btn.disabled) return;
  btn.disabled = true;
  if (!(await joinVerified(email))) { btn.disabled = false; openJoinCode(email, f); return; }
  if (!isOwner()) {
    const mine = await dbq(s => s.from('my_maker').select('id').limit(1));
    if (!mine.error && Array.isArray(mine.data) && mine.data.length) { btn.disabled = false; joinForget(); clearPhotos(); showMe(); toast('כבר נרשמתם עם המייל הזה. זה האזור שלכם'); return; }
  }
//@@beta
  mkSet('maker');   /* from here on they are signed in as a maker: leaving before it is sent brings them back to the form */
//@@end
  btn.textContent = 'שולחים...';
  let stage = '';
  try {
    JP.folder = JP.folder || (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
    const jobs = [JP.portrait, ...JP];   /* one at a time, so twenty photos on a phone connection do not time out */
    for (let i = 0; i < jobs.length; i++) {
      if (jobs[i].path) continue; /* already uploaded on an earlier try */
      stage = `${i ? `תמונה ${i + 1} מתוך ${jobs.length}` : 'התמונה שלכם'} (${jobs[i].name}) לא עלתה.`; btn.textContent = `מעלים תמונה ${i + 1} מתוך ${jobs.length}`;
      const base = jobs[i].smBase || `${JP.folder}/${i ? i : 'portrait'}-${Math.random().toString(36).slice(2, 7)}${sizeTag(jobs[i])}`;   /* one folder level */
      const { error, path } = await uploadPhoto(BUCKET, base, jobs[i]);
      if (error) { if (isTaken(error)) delete jobs[i].smBase; throw error; } jobs[i].path = path;
    }
    stage = ''; btn.textContent = 'שומרים את ההרשמה...';
//@@live
    const { error } = await SB.from('makers').insert({ name, city, craft, crafts: picked, ...(picked.includes('other') ? { craft_other: other } : {}), story, email, phone, ...(REAL.address && v('address') ? { address: v('address').slice(0, 120) } : {}), ...(soc.links.length ? { socials: soc.links } : {}), ...(offWs ? readWorkshops(new FormData(f), wsOnly, true) : {}), phone_public: true, email_public: true, portrait: JP.portrait.path, photos: JP.map(p => p.path), status: 'pending' });
//@@beta
    const words = jWords(), row = { name, city, craft, crafts: picked, ...(picked.includes('other') ? { craft_other: other } : {}), story, email, phone, ...(REAL.address && v('address') ? { address: v('address').slice(0, 120) } : {}), ...(REAL.addrGeo && v('address') ? await addrGeoCols(v('address').slice(0, 120), city) : {}), ...(soc.links.length ? { socials: soc.links } : {}), ...(offWs ? readWorkshops(new FormData(f), wsOnly, true) : {}), phone_public: true, email_public: true, portrait: JP.portrait.path, photos: JP.map(p => p.path), status: 'pending', ...(words.length ? { photo_words: words } : {}) };
    let { error } = await SB.from('makers').insert(row);
    if (error && row.photo_words && /photo_words/.test(String(error.message || ''))) { delete row.photo_words; ({ error } = await SB.from('makers').insert(row)); }   /* add-signup-photo-words.sql was not run yet: the sign-up itself is what matters */
//@@end
    if (error) throw error;
  } catch (e) {
    console.error('join failed', errCode(e), e);
    if (errCode(e) === '23505') {   /* the photos are already up and keep their paths: a retry does not upload them again */
      const t = String(e.message || '') + ' ' + String(e.details || ''), em = /makers_email_unique/.test(t), ph = /makers_phone_unique/.test(t), el = f.querySelector(em ? '#j-email' : ph ? '#j-phone' : '#j-name');
      err.textContent = em ? 'המייל הזה כבר רשום אצלנו. אם זו ההרשמה שלכם, אנחנו קוראים אותה ונחזור אליכם.' : ph ? 'המספר הזה כבר רשום אצלנו. אם זו ההרשמה שלכם, אנחנו קוראים אותה ונחזור אליכם.' : 'ההרשמה הזו כבר קיימת אצלנו. אם זו ההרשמה שלכם, אנחנו קוראים אותה ונחזור אליכם.';
      err.hidden = false; if (em || ph) el.setAttribute('aria-invalid', 'true'); err.scrollIntoView({ block: 'nearest' }); el.focus();
      btn.disabled = false; btn.textContent = 'שליחת ההרשמה'; return;
    }
    showErr(err, 'לא נשלח. מה שמילאתם נשאר, נסו שוב.', [stage, sendWhy(e)].filter(Boolean).join(' '));
    btn.disabled = false; btn.textContent = 'שליחת ההרשמה'; return;
  }
  done(false);
}
async function rejectMaker(f, id) {
  const val = q => { const e = f.querySelector(q); return e ? e.value.trim() : ''; };
  const mail = val('#rr-mail'), note = val('#rr-note'), err = f.querySelector('#rr-err'), go = f.querySelector('#rr-go'), m = AD.makers.find(x => x.id === id), name = m ? m.name : 'מי שנרשם';
  const fail = t => { err.textContent = t; err.hidden = false; go.disabled = false; };
  if (go.disabled) return;
  go.disabled = true; err.hidden = true;
  let { data, error } = await dbq(s => s.rpc('reject_maker', { p_id: id, p_mail: mail, p_note: note }));
  if (error && errCode(error) === 'PGRST202') {   /* add-maker-mails.sql was not run yet: a rejection without a mail still works */
    if (mail) { fail('שליחת מיילים עוד לא הופעלה במסד הנתונים, ולכן ההרשמה לא נדחתה. אפשר למחוק את המייל ולדחות בלעדיו.'); return; }
    const r = await dbq(s => s.from('makers').update({ status: 'rejected', admin_note: note || null }).eq('id', id).select('id'));
    error = r.error; data = r.data && r.data.length ? 'quiet' : 'gone';
  }
  if (error) { fail('השמירה לא הצליחה ושום מייל לא נשלח. נסו שוב.'); return; }
  AD.makers = AD.makers.filter(x => x.id !== id); closeSheet(true); redrawAdmin();
  toast(data === 'sent' ? `ההרשמה של ${name} נדחתה. המייל יוצא בדקות הקרובות` : data === 'quiet' ? `ההרשמה של ${name} נדחתה, בלי מייל` : 'ההרשמה הזו כבר לא מחכה לאישור');
}

