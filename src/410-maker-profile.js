/* ---------- screens added to the site ---------- */
Object.assign(SCREENS, {
//@@beta
  auth: ({ m }) => { if (m === 'in' || m === 'buyer') SI.buyer = m === 'buyer'; return `<header class="top g au-top">${S.stack.length > 1 && !gated() ? `<button class="round" data-act="back" aria-label="חזרה">${svg(UI.back)}</button>` : ''}<h1 class="sr">כניסה והרשמה</h1><span class="blogo blogo-word au-logo" aria-hidden="true"></span></header><div class="authpage"><div class="au-photo"><img src="../img/h/shop-880.jpg" srcset="../img/h/shop-480.jpg 480w, ../img/h/shop-880.jpg 880w" sizes="(max-width: 440px) 100vw, 440px" alt="" decoding="async"></div><div class="au-slip" id="si-body">${authBody(m)}</div></div>`; },
//@@end
  shop: () => { const crafts = SHOP_CR;
    return `${head('יצירות', `<button type="button" class="round" data-act="discshuffle" aria-label="ערבוב התמונות">${svg(SHUFFLE_ICON)}</button>`)}
    <div class="stack tight g">
      ${discoverHTML()}${shopHas() ? '<div class="sec-head"><h2 class="sec-title">יצירות למכירה</h2></div>' : ''}
      ${crafts.size > 1 && shopState('all') === 'ready' ? `<div class="filters bleed" role="group" aria-label="סינון לפי תחום">${[['all', 'הכל'], ...Object.entries(CRAFTS).filter(([k]) => crafts.has(k)), ...(crafts.has('other') ? [['other', 'אחר']] : [])].map(([k, v]) => `<button type="button" data-act="scraft" data-v="${k}" aria-pressed="${S.scraft === k}">${v}</button>`).join('')}</div>` : ''}
      ${shopHas() ? shopBody() : ''}
    </div>`; },
  listing: p => listingScreen(p),
  myreqs: () => `${head('הבקשות שלי')}<div class="stack tight g">${myReqsList()}${MYREQ.length ? '<button class="btn block" data-act="tab" data-v="post">לכתוב בקשה חדשה</button>' : ''}</div>`,
  myreq: p => myReqScreen(p),
  editreq: p => editScreen(p),
  lform: p => lForm(p),
  lthanks: () => `${head('<span class="sr">היצירה</span>')}<div class="stack g"><div class="thanks zig"><span class="stamp">התקבל</span><h2 class="display">תודה.</h2><p>${PV === 'admin' ? 'היצירה פורסמה ומוצגת עכשיו באתר.' : 'ככה זה נראה ליוצר. זו תצוגה בלבד: היצירה לא פורסמה, ואף אחד אחר לא רואה אותה.'}</p><button class="btn" data-act="mtab" data-v="listings">ליצירות שלי</button><button class="btn ghost" data-act="mladd">להוסיף עוד יצירה</button></div></div>`
});
SCREENS.post = ({ title = '', hint, like = '' } = {}) => `${head('בקשה חדשה')}
    <div class="stack tight g">
      ${CFG_ON ? '' : '<p class="note" role="note">מצב הדגמה: לא נשלח ולא נשמר דבר.</p>'}
      ${postForm({ title, hint, like })}
    </div>`;
/* ---------- editing my own profile ---------- */
const EP = { m: null, works: [], ws: [], portrait: '', portraitUrl: '', faceWas: null, busy: false };
const epImg = (x, alt) => `<img ${x.url ? `src="${esc(x.url)}"` : smAttrs(x.path)} alt="${esc(alt)}" loading="lazy" decoding="async">`;
const CROP_ICON = '<path d="M7 2v15h15"/><path d="M2 7h15v15"/>';
/* cropping as in a phone's gallery: the whole photo, with a frame on it whose sides and corners are pulled. The frame starts where the photo itself is (bars around it stay outside).
   o = { src, box, done, back }: src = always the photo from before any crop, box = the frame of the last crop ([left, top, right, bottom] as parts of the whole),
   done(photo, box) keeps the crop, back() returns to the photo as it was (only when it was cropped before) */
const CR = { img: null, box: null, drag: null, o: null };
const CROP_ALL = [0, 0, 1, 1], cropWhole = b => b.every((v, i) => Math.abs(v - CROP_ALL[i]) < .003);
function openCrop(o) {
  Object.assign(CR, { img: null, box: null, drag: null, o });
  const src = o.blob ? URL.createObjectURL(o.blob) : o.src, own = /^(blob|data):/.test(src);
  openSheet(`<div class="sheet-body crop"><h2 class="sr">חיתוך תמונה</h2><div class="crop-stage" id="crop-stage"><p class="ldp" role="status">טוענים את התמונה</p></div><p class="form-err" id="crop-err" role="alert" hidden></p><button type="button" class="link crop-back" data-act="cropback" id="crop-back" hidden>חזרה למקור</button><div class="row"><button type="button" class="btn ghost block" data-act="closesheet">ביטול</button><button type="button" class="btn block" data-act="cropsave" id="crop-save" disabled>אישור</button></div></div>`, 'חיתוך תמונה');
  const img = new Image(); if (!own) img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (o.blob) URL.revokeObjectURL(src); const st = document.getElementById('crop-stage'); if (!st || CR.o !== o) return;
    let b = o.box; if (!b) { try { b = findBars(img, img.naturalWidth, img.naturalHeight); } catch (e) { b = null; } }
    CR.img = img; CR.box = [...(b || CROP_ALL)]; img.style.display = ''; img.alt = ''; img.draggable = false;
    st.innerHTML = `<div class="crop-pic" id="crop-pic"><div class="crop-box" id="crop-box">${[['tl', 'השמאלית העליונה'], ['tr', 'הימנית העליונה'], ['bl', 'השמאלית התחתונה'], ['br', 'הימנית התחתונה']].map(([k, l]) => `<button type="button" class="crop-c ${k}" data-c="${k}" aria-label="הפינה ${l}. מזיזים עם החצים"></button>`).join('')}<i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i></div></div>`;
    st.firstChild.prepend(img); cropLayout(); document.getElementById('crop-save').disabled = false;
  };
  /* it waits in the page, hidden, so that a photo that has moved is looked for in its other places like every photo on the site (they change img.src) */
  let tried = '';
  img.onerror = () => { if (img.src !== tried) { tried = img.src; return; } const e = document.getElementById('crop-err'); if (e && CR.o === o) { e.textContent = 'לא הצלחנו לטעון את התמונה.'; e.hidden = false; } };
  img.style.display = 'none'; const wait = document.getElementById('crop-stage'); if (wait) wait.append(img);
  tried = img.src = own ? src : src + '?crop=1';   /* a fresh copy: one saved on the phone for plain viewing may not be allowed to be redrawn */
}
function cropLayout() {
  const f = document.getElementById('crop-pic'), img = CR.img; if (!f || !img) return;
  const st = f.parentNode, cs = getComputedStyle(st), maxW = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), k = Math.min(maxW / img.naturalWidth, innerHeight * .56 / img.naturalHeight);
  f.style.width = img.naturalWidth * k + 'px'; f.style.height = img.naturalHeight * k + 'px'; cropDraw();
}
function cropDraw() {
  const el = document.getElementById('crop-box'), back = document.getElementById('crop-back'); if (!el) return; const [l, t, r, b] = CR.box;
  Object.assign(el.style, { left: l * 100 + '%', top: t * 100 + '%', width: (r - l) * 100 + '%', height: (b - t) * 100 + '%' }); back.hidden = cropWhole(CR.box);
}
/* which = the sides that move (l t r b), or all four to move the whole frame. dx, dy = parts of the photo, from the frame as it was in from */
function cropPull(which, from, dx, dy, minX, minY) {
  let [l, t, r, b] = from; const lim = (v, a, z) => Math.min(z, Math.max(a, v));
  if (which === 'ltrb') { dx = lim(dx, -l, 1 - r); dy = lim(dy, -t, 1 - b); CR.box = [l + dx, t + dy, r + dx, b + dy]; }
  else {
    if (which.includes('l')) l = lim(l + dx, 0, Math.max(0, r - minX)); if (which.includes('r')) r = lim(r + dx, Math.min(1, l + minX), 1);
    if (which.includes('t')) t = lim(t + dy, 0, Math.max(0, b - minY)); if (which.includes('b')) b = lim(b + dy, Math.min(1, t + minY), 1);
    CR.box = [l, t, r, b];
  }
  cropDraw();
}
document.addEventListener('pointerdown', e => {
  const st = CR.img && !CR.drag && e.target.closest && e.target.closest('#crop-stage'), f = st && document.getElementById('crop-pic'); if (!f) return;
  const p = f.getBoundingClientRect(), B = CR.box, x = e.clientX - p.left, y = e.clientY - p.top, L = B[0] * p.width, T = B[1] * p.height, R = B[2] * p.width, M = B[3] * p.height, out = 26, inX = Math.min(26, (R - L) / 3), inY = Math.min(26, (M - T) / 3);
  if (x < L - out || x > R + out || y < T - out || y > M + out) return;   /* away from the frame nothing moves */
  const w = (x < L + inX ? 'l' : x > R - inX ? 'r' : '') + (y < T + inY ? 't' : y > M - inY ? 'b' : '') || 'ltrb';   /* a finger near a side takes the side, near a corner both, inside the whole frame */
  e.preventDefault(); CR.drag = { id: e.pointerId, w, x: e.clientX, y: e.clientY, from: [...B], pw: p.width, ph: p.height };
});
document.addEventListener('pointermove', e => { const d = CR.drag; if (d && d.id === e.pointerId && document.getElementById('crop-box')) cropPull(d.w, d.from, (e.clientX - d.x) / d.pw, (e.clientY - d.y) / d.ph, 44 / d.pw, 44 / d.ph); });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, e => { if (CR.drag && CR.drag.id === e.pointerId) CR.drag = null; }));
document.addEventListener('keydown', e => {
  const c = e.target.dataset && e.target.dataset.c, d = c && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !CR.img) return;
  e.preventDefault(); const p = document.getElementById('crop-pic').getBoundingClientRect(); cropPull(c, [...CR.box], d[0] * .01, d[1] * .01, 44 / p.width, 44 / p.height);
});
window.addEventListener('resize', () => { if (CR.img) cropLayout(); });
async function cropSave() {
  const { img, box, o } = CR, btn = document.getElementById('crop-save'), err = document.getElementById('crop-err'); if (!img || !o || btn.disabled) return;
  const close = () => { CR.img = CR.o = CR.drag = null; closeSheet(true); };
  if (cropWhole(box)) { close(); if (o.back) o.back(); return; }   /* the frame is around everything: the photo as it was */
  if (o.box && box.every((v, i) => Math.abs(v - o.box[i]) < .0005)) { close(); return; }   /* nothing moved since the last crop */
  const W = img.naturalWidth, H = img.naturalHeight, x = Math.ceil(box[0] * W), y = Math.ceil(box[1] * H), sw = Math.max(1, Math.floor(box[2] * W) - x), sh = Math.max(1, Math.floor(box[3] * H) - y), out = Math.min(1, 2400 / Math.max(sw, sh)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * out)); c.height = Math.max(1, Math.round(sh * out)); btn.disabled = true;
  let ok = false;
  try { c.getContext('2d').drawImage(img, x, y, sw, sh, 0, 0, c.width, c.height); const blob = await jpegOf(c, .95), r = blob ? await preparePhoto(new File([blob], 'crop.jpg', { type: 'image/jpeg' })) : null; ok = r && r.photo ? await o.done(r.photo, [...box]) : false; } catch (e) { ok = false; }
  if (CR.o !== o) return;
  if (!ok) { if (err) { err.textContent = 'החיתוך לא נשמר. נסו שוב.'; err.hidden = false; } btn.disabled = false; return; }
  close();
}
const PHOTO_TIP = 'טיפ לתמונה טובה: אור טבעי, עבודה אחת במרכז, רקע נקי, ובלי טקסט או מודעות על התמונה.';
const storyHint = (id, v) => `<ul class="sthint" aria-label="מה כדאי לכתוב"><li><b>חומרים:</b> עם אילו חומרים אתם עובדים</li><li><b>התמחות:</b> במה אתם מתמחים</li><li><b>עבודות:</b> אילו עבודות אתם עושים בדרך כלל</li><li><b>מה אתם מציעים:</b> למשל הזמנה אישית, מתנות, תיקונים</li><li><b>ניסיון:</b> כמה שנים אתם בתחום ומה למדתם</li></ul><span class="hint"><b>כדאי לפרט:</b> ככה ימצאו אתכם בקלות בחיפוש, ויהיה קל יותר לחבר אתכם לקונים שמתאימים לכם.</span><span class="hint sthint-c" id="${id}" data-story-count>${storyCue(v)}</span>`;
const storyCue = v => { const n = Array.from(String(v || '').trim()).length; return n >= 200 ? `${n} מתוך 1000. זה כבר סיפור מלא.` : n ? `${n} מתוך 1000. עוד קצת ויהיה לכם סיפור מלא.` : 'עוד לא כתבתם כלום. התחילו ממה שאתם מכינים.'; };
const epWorksHTML = () => EP.works.map((x, i) => `<div class="art" data-i="${i}">${epImg(x, 'עבודה ' + (i + 1))}<button type="button" class="rm cr" data-act="epcrop" data-v="${i}" aria-label="חיתוך תמונה ${i + 1}">${svg(CROP_ICON)}</button><button type="button" class="rm" data-act="epwrm" data-v="${i}" aria-label="הסרת תמונה ${i + 1}">${svg(UI.close)}</button>${i ? `<button type="button" class="sr" tabindex="-1" data-act="epfirst" data-v="${i}">להציג את תמונה ${i + 1} ראשונה</button>` : ''}</div>`).join('') + (EP.works.length < MAX_PHOTOS ? '<button type="button" class="add-photo" data-act="epwpick" aria-label="הוספת תמונה">+</button>' : '');
const epWsHTML = () => EP.ws.map((x, i) => `<div class="art">${epImg(x, 'תמונה מהסדנה ' + (i + 1))}<button type="button" class="rm cr" data-act="epwscrop" data-v="${i}" aria-label="חיתוך תמונה ${i + 1} מהסדנה">${svg(CROP_ICON)}</button><button type="button" class="rm" data-act="epwsrm" data-v="${i}" aria-label="הסרת תמונה ${i + 1} מהסדנה">${svg(UI.close)}</button></div>`).join('') + (EP.ws.length < WS_PHOTOS ? '<button type="button" class="add-photo" data-act="epwsadd" aria-label="הוספת תמונה מהסדנה">+</button>' : '');
const epWsField = () => `<div class="wsrow"><span>תמונות מהסדנה</span><div class="epfeed" id="ep-wsphotos">${epWsHTML()}</div><input type="file" id="ep-wsfile" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="בחירת תמונות מהסדנה"><span class="hint">עד ${WS_PHOTOS} תמונות. הן מופיעות רק בחלק הסדנאות בדף שלכם.</span><span class="hint" id="ep-wsmsg" role="status" aria-live="polite"></span></div>`;
function drawEPWs() { const a = document.getElementById('ep-wsphotos'); if (a) a.innerHTML = epWsHTML(); }
async function epWsUpload(files) {
  const msg = () => document.getElementById('ep-wsmsg'), notes = [], list = EP.ws; EP.busy = true;
  for (const f of files) {
    if (list.length >= WS_PHOTOS) { notes.push(`אפשר עד ${WS_PHOTOS} תמונות.`); break; }
    const r = await preparePhoto(f); if (r.note) notes.push(r.note); if (!r.photo) continue;
    if (msg()) msg().textContent = 'מעלים תמונה...';
    const { error, path } = PV !== 'admin' ? { path: pvPhoto(URL.createObjectURL(r.photo.blob)) } : await uploadPhoto(BUCKET, `${AU.maker.id}/w-${Math.random().toString(36).slice(2, 9)}${sizeTag(r.photo)}`, r.photo);
    if (error) { notes.push(`${r.photo.name} לא עלתה. נסו שוב.`); continue; }
    list.push({ path, url: URL.createObjectURL(r.photo.blob) }); drawEPWs();
  }
  EP.busy = false; drawEPWs(); if (msg()) msg().textContent = [...new Set(notes)].join(' ');
}
document.addEventListener('change', e => {
  const t = e.target; if (!t || t.id !== 'ep-wsfile') return;
  const files = [...t.files]; t.value = ''; if (files.length && AU.maker && SB) epWsUpload(files);
});
const epPortraitHTML = () => EP.portrait ? `<div class="art">${epImg({ url: EP.portraitUrl, path: EP.portrait }, 'התמונה שלכם')}<button type="button" class="rm" data-act="epprm" aria-label="הסרת התמונה שלכם">${svg(UI.close)}</button><button type="button" class="rm cr" data-act="epfcrop" aria-label="חיתוך התמונה שלכם">${svg(CROP_ICON)}</button></div><button type="button" class="chip" data-act="eppick">החלפת תמונה</button>` : '<button type="button" class="add-photo" data-act="eppick" aria-label="הוספת תמונה שלכם">+</button>';
function drawEP() { if (EPD) epDragEnd(false); const a = document.getElementById('ep-works'), b = document.getElementById('ep-portrait'), c = document.getElementById('ep-count'); if (a) a.innerHTML = epWorksHTML(); if (b) b.innerHTML = epPortraitHTML(); if (c) c.textContent = `${EP.works.length} מתוך ${MAX_PHOTOS} תמונות`; }
/* dragging a photo to a new place. With a finger: hold it for a moment first, so an ordinary swipe still scrolls the page. With a mouse: just drag */
let EPD = null, EPP = null;
const epTiles = grid => [...grid.querySelectorAll('.art')];
function epDragPlace() {
  const d = EPD; d.el.style.transform = '';
  const r = d.el.getBoundingClientRect();
  d.el.style.transform = `translate(${d.x - d.dx - r.left}px, ${d.y - d.dy - r.top}px) scale(1.04)`;
}
function epDragOver() {
  const d = EPD; d.el.style.transform = '';
  const all = epTiles(d.grid), over = all.find(t => { if (t === d.el) return false; const r = t.getBoundingClientRect(); return d.x >= r.left && d.x <= r.right && d.y >= r.top && d.y <= r.bottom; });
  if (over) d.grid.insertBefore(d.el, all.indexOf(over) > all.indexOf(d.el) ? over.nextSibling : over);
  epDragPlace();
}
function epDragStart(el, x, y) {
  const r = el.getBoundingClientRect();
  EPD = { el, grid: el.parentNode, x, y, dx: x - r.left, dy: y - r.top, raf: 0 };
  el.classList.add('dragging'); try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* ignore */ }
  const tick = () => {   /* near the top or bottom edge the page scrolls along */
    if (!EPD) return; if (!EPD.el.isConnected) { EPD = null; return; }
    const step = EPD.y < 90 ? -8 : EPD.y > innerHeight - 90 ? 8 : 0;
    if (step) { window.scrollBy(0, step); epDragOver(); }
    EPD.raf = requestAnimationFrame(tick);
  };
  EPD.raf = requestAnimationFrame(tick); epDragPlace();
}
function epDragMove(x, y) { if (!EPD) return; EPD.x = x; EPD.y = y; epDragOver(); }
function epDragEnd(keep) {
  const d = EPD; if (!d) return; EPD = null; cancelAnimationFrame(d.raf);
  d.el.classList.remove('dragging'); d.el.style.transform = '';
  const order = epTiles(d.grid).map(t => +t.dataset.i);
  if (keep && order.length === EP.works.length) EP.works = order.map(i => EP.works[i]);
  drawEP();
}
const epDrop = () => { if (EPP) { clearTimeout(EPP.t); EPP = null; } };
const epTileAt = t => t && t.closest && !t.closest('button') ? t.closest('#ep-works .art') : null;
document.addEventListener('touchstart', e => {
  if (e.touches.length > 1) { epDrop(); epDragEnd(false); return; }
  const el = epTileAt(e.target); if (!el || EP.works.length < 2) return;
  const q = e.touches[0]; epDrop(); EPP = { el, x: q.clientX, y: q.clientY };
  EPP.t = setTimeout(() => { const w = EPP; EPP = null; if (w && w.el.isConnected) epDragStart(w.el, w.x, w.y); }, 280);
}, { passive: true });
document.addEventListener('touchmove', e => {
  const q = e.touches[0]; if (!q) return;
  if (EPD) { if (e.cancelable) e.preventDefault(); epDragMove(q.clientX, q.clientY); }
  else if (EPP && Math.hypot(q.clientX - EPP.x, q.clientY - EPP.y) > 8) epDrop();
}, { passive: false });
document.addEventListener('touchend', () => { epDrop(); epDragEnd(true); });
document.addEventListener('touchcancel', () => { epDrop(); epDragEnd(false); });
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; const el = epTileAt(e.target); if (el && EP.works.length > 1) { e.preventDefault(); EPP = { el, x: e.clientX, y: e.clientY, mouse: true }; } });
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  if (EPD) epDragMove(e.clientX, e.clientY);
  else if (EPP && EPP.mouse && Math.hypot(e.clientX - EPP.x, e.clientY - EPP.y) > 6) { const w = EPP; EPP = null; epDragStart(w.el, w.x, w.y); epDragMove(e.clientX, e.clientY); }
});
document.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { epDrop(); epDragEnd(true); } });
['contextmenu', 'dragstart'].forEach(n => document.addEventListener(n, e => { if (e.target && e.target.closest && e.target.closest('#ep-works')) e.preventDefault(); }));
/* the colour list: the sample next to the button follows the choice, and a tap on a colour closes the list */
function epColors(open) { const list = document.getElementById('ep-swatches'), b = document.querySelector('[data-act="epcolors"]'); if (!list || !b) return; list.hidden = !open; b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'לסגור' : 'עוד צבעים'; }
document.addEventListener('change', e => { const t = e.target; if (!t || t.name !== 'theme') return; const th = THEMES[themeKey(t.value)], sw = document.getElementById('ep-cursw'), nm = document.getElementById('ep-curname'); if (sw) { sw.style.background = th.b; sw.style.color = th.t; } if (nm) nm.textContent = th.l; });
document.addEventListener('click', e => { if (e.detail > 0 && e.target.closest && e.target.closest('#ep-swatches .swatch')) setTimeout(() => epColors(false), 180); });
async function epUpload(files, asPortrait) {
  const msg = document.getElementById('ep-msg'), notes = [];
  for (const f of files) {
    if (!asPortrait && EP.works.length >= MAX_PHOTOS) { notes.push(`אפשר עד ${MAX_PHOTOS} תמונות.`); break; }
    const r = await preparePhoto(f); if (r.note) notes.push(r.note); if (!r.photo) continue;
    if (msg) msg.textContent = 'מעלים תמונה...';
    const { error, path } = await uploadPhoto(BUCKET, `${AU.maker.id}/e-${Math.random().toString(36).slice(2, 9)}${sizeTag(r.photo)}`, r.photo);
    if (error) { notes.push(`${r.photo.name} לא עלתה. נסו שוב.`); continue; }
    const url = URL.createObjectURL(r.photo.blob);
    if (asPortrait) { EP.portrait = path; EP.portraitUrl = url; } else EP.works.push({ path, url });
  }
  drawEP(); if (msg) msg.textContent = [...new Set(notes)].join(' ');
}
document.addEventListener('change', e => {
  const t = e.target; if (!t || (t.id !== 'ep-file' && t.id !== 'ep-pfile')) return;
  const files = [...t.files]; t.value = ''; if (files.length && AU.maker && SB) epUpload(t.id === 'ep-pfile' ? files.slice(0, 1) : files, t.id === 'ep-pfile');
});
SCREENS.workshop = c => {
  const x = wsOf(c), m = makerById(c.id);
  if (!x) return `${head('סדנה')}<div class="stack g">${!m && realState() === 'loading' ? '<p class="muted ldp" role="status">טוענים...</p>' : `<p class="empty">הסדנה הזאת כבר לא באתר.</p>${m ? `<button type="button" class="btn ghost" data-act="rmaker" data-v="${esc(m.id)}">לדף של ${esc(m.name)}</button>` : ''}`}</div>`;
  const { w } = x, n = w.ph.length, dates = wsNext(w), more = wsAll(m).filter(o => o.i !== w.i), facts = ['p', 'l', 'g', 'a'].filter(k => k === 'p' || w[k]), label = Object.fromEntries(WS_PARTS.map(([k, l]) => [k, l]));
  const fact = (k, wide) => `<div${wide ? ' class="wide"' : ''}><dt>${label[k]}</dt><dd>${esc(k !== 'p' ? w[k] : w.p ? wsPrice(w) : 'בפנייה')}</dd></div>`;
  return `${head(`<span class="sr">${esc(wsName(w))}</span>`)}
    ${n ? `<div class="wgal-box"><div class="wgal">${w.ph.map((p, i) => `<button type="button" data-act="wszoom" data-v="${esc(m.id)}" data-w="${esc(w.i)}" data-k="${i}" aria-label="${esc(`הגדלת תמונה ${i + 1} מהסדנה`)}"><img ${smAttrs(p)} alt="${esc(`תמונה ${i + 1} מהסדנה ${wsName(w)}`)}" ${i ? 'loading="lazy"' : ''} decoding="async"></button>`).join('')}</div>${n > 1 ? `<span class="wgal-n" aria-hidden="true"><b>1</b> מתוך ${n}</span>` : ''}</div>` : ''}
    <div class="stack g wspage">
      <div><h2 class="wt">${esc(wsName(w))}</h2><button type="button" class="wsby" data-act="wsmaker" data-v="${esc(m.id)}">${realAv(m)}<span>אצל <b>${esc(m.name)}</b>${craftsLine(m) ? `, ${esc(craftsLine(m))}` : ''}</span></button></div>
      ${facts.length || w.w ? `<dl class="wsfacts">${facts.map((k, i) => fact(k, facts.length % 2 && i === facts.length - 1)).join('')}${w.w ? fact('w', true) : ''}</dl>` : ''}
      ${dates.length ? `<section><div class="wsdh"><h3>מועדים קרובים</h3><button type="button" class="round" data-act="wscal" data-v="${esc(m.id)}" data-k="${esc(w.i)}" aria-label="המועדים בלוח שנה" aria-haspopup="dialog">${svg(UI.cal)}</button></div><ul class="wsdates">${dates.map(d => `<li>${wsDateHe(d)}</li>`).join('')}</ul></section>` : ''}
      ${w.m ? `<section><h3>על הסדנה</h3><p class="rstory">${esc(w.m)}</p></section>` : ''}
      ${more.length ? `<section><h3>עוד סדנאות אצל ${esc(firstName(m))}</h3><div class="wslist alone">${more.map(o => wsRow(m, { ...o, ph: [] })).join('')}</div></section>` : ''}
    </div>`;
};
/* a maker's own workshops: the list inside the profile form, and a screen for one workshop. That screen saves by itself */
const WE = { i: '', d: [], v: {}, ph: [], on: false };
const epWsList = m => `<fieldset class="field wsfields"><legend class="lbl">סדנאות <span class="m">(לא חובה)</span></legend><label class="opt"><input type="checkbox" name="gives_workshops" ${m.workshops ? 'checked' : ''}><span class="grow">יש לי סדנאות</span></label><div class="wsmore">${wsAll(m).length ? `<div class="wslist alone">${wsAll(m).map(w => wsRow(m, w, 'wsedit')).join('')}</div>` : ''}${wsAll(m).length < WS_LIST ? `<button type="button" class="btn ghost block" id="ep-wsnew" data-act="wsedit" data-k="">הוספת סדנה</button>` : `<span class="hint">אפשר עד ${WS_LIST} סדנאות.</span>`}<label class="opt"><input type="checkbox" name="ws_only" ${isWsOnly(m.workshopInfo) ? 'checked' : ''}><span class="grow">רק סדנאות, בלי עבודות בהזמנה</span></label></div></fieldset>`;
const weDates = () => { const l = wsNext(WE); return l.length ? `<ul class="wsdates">${l.map(d => `<li><span class="grow">${wsDateHe(d)}</span>${d.includes('/') ? `<button type="button" class="link" data-act="wsoff" data-v="${d}" aria-haspopup="dialog" aria-label="ביטול שבוע: ${wsDateHe(d)}">ביטול שבוע</button>` : ''}<button type="button" class="link" data-act="wsdrm" data-v="${d}" aria-label="הסרת המועד ${wsDateHe(d)}">הסרה</button></li>`).join('')}</ul>` : ''; };
const WS_REP = [[1, 'חודש'], [2, 'חודשיים'], [3, '3 חודשים'], [6, 'חצי שנה'], [12, 'שנה']];
/* the first day and how many months -> the last day it happens */
const weLast = (day, n) => { const x = new Date(day + 'T12:00'), at = x.getDate(), end = new Date(x.getFullYear(), x.getMonth() + n, 1, 12); end.setDate(Math.min(at, new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate())); let last = day; for (x.setDate(at + 7); x < end; x.setDate(x.getDate() + 7)) last = wsYmd(x); return last; };
SCREENS.wsedit = () => {
  const m = AU.maker, was = WE.on && m ? wsAll(m).find(x => x.i === WE.i) || {} : null;
  if (!was) return `${head('סדנה')}<div class="stack g"><p class="empty">חזרו לעריכת הפרופיל ובחרו סדנה.</p></div>`;
  const w = { ...was, ...WE.v }, max = Object.fromEntries(WS_PARTS.map(p => [p[0], p[3]])), label = Object.fromEntries(WS_PARTS);
  const box = (k, more = '') => `<input class="input" id="we-${k}" name="${k}" maxlength="${Math.max(max[k], (w[k] || '').length)}" autocomplete="off" enterkeyhint="next" value="${esc(w[k] || '')}" ${more}>`;
  return `${head(WE.i ? 'עריכת סדנה' : 'סדנה חדשה')}<div class="stack tight g"><form class="f" data-form="wsedit" novalidate>
    <div class="field"><label for="we-n">שם הסדנה ${STAR}</label>${box('n', 'aria-required="true" aria-describedby="we-nh"')}<span class="hint" id="we-nh">חובה: שם ומחיר. את השאר אפשר להשלים אחר כך.</span></div>
    <div class="field"><span class="lbl">תמונות</span><div class="epfeed" id="ep-wsphotos">${epWsHTML()}</div><input type="file" id="ep-wsfile" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="בחירת תמונות מהסדנה"><span class="hint" id="ep-wsmsg" role="status" aria-live="polite"></span></div>
    <div class="field"><span class="lbl">פרטים</span><div class="werows">${['p', 'l', 'w', 'g', 'a'].map(k => `<label for="we-${k}"><span>${label[k]}${k === 'p' ? ' ' + STAR : ''}</span>${box(k, k === 'p' ? 'aria-required="true"' : '')}</label>`).join('')}</div></div>
    <div class="field"><span class="lbl">מועדים</span><div id="we-dates">${weDates()}</div><button type="button" class="btn ghost block" id="we-add" data-act="wsdadd" aria-haspopup="dialog">בחירת תאריכים</button></div>
    <div class="field"><label for="we-m">על הסדנה</label><textarea class="input" id="we-m" name="m" rows="4" maxlength="${WS_ABOUT}" aria-describedby="we-mh">${esc(w.m || '')}</textarea><span class="hint" id="we-mh">מה עושים בסדנה, מה כלול במחיר ומה להביא.</span></div>
    <p class="form-err" id="we-err" role="alert" hidden></p>
    <button class="btn block" type="submit">שמירת הסדנה</button>
    ${WE.i || WE.back ? `<div class="we-more">${WE.back ? '<button type="button" class="link" data-act="wsfresh">ביטול השינויים</button>' : ''}${WE.i ? '<button type="button" class="link" data-act="wsdel">מחיקת הסדנה</button>' : ''}</div>` : ''}</form></div>`;
};
/* what was typed is kept while the site is open, so leaving the page by mistake loses nothing */
document.addEventListener('input', e => { const t = e.target; if (t && t.name && t.form && t.form.dataset.form === 'wsedit') WE.v[t.name] = t.value; });
const weTouched = () => WE.on && (Object.keys(WE.v).length > 0 || JSON.stringify([WE.d, WE.ph.map(x => x.path)]) !== WE.was);
function weStart(i) {
  const w = AU.maker && wsAll(AU.maker).find(x => x.i === i), d = w ? [...w.d] : [], ph = w ? w.ph.map(p => ({ path: p })) : [];
  Object.assign(WE, { on: true, i: w ? w.i : '', m: AU.maker.id, v: {}, d, ph, back: false, was: JSON.stringify([d, ph.map(x => x.path)]) });
}
/* picking dates in a sheet: single days (as many as you like), or one weekday that comes back */
const WP = { wk: false, y: 0, m: 0, on: new Set(), n: 1, t: '', e: '', auto: true, dur: 0, say: '' };
/* how many minutes "כמה זמן" says: "3 שעות", "שעתיים", "שעה וחצי", "90 דקות". 0 when it does not say */
function wsMinutes(text) {
  const s = String(text || '').replace(/(\d),(\d)/g, '$1.$2').trim(), W = { שתי: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9, עשר: 10 };
  if (/\d\s*[-–]\s*\d+(\.\d+)?\s*(שעות|דק)/.test(s)) return 0;
  if (/^\d(\.\d+)?$/.test(s)) return Math.round(+s * 60);
  const part = x => !x ? 0 : /רבע/.test(x) ? 15 : 30, n = s.match(/(\d+(?:\.\d+)?|שתי|שלוש|ארבע|חמש|שש|שבע|שמונה|תשע|עשר)(\s+ו(?:חצי|רבע))?\s+שעות(\s+ו(?:חצי|רבע))?/);
  let h = 0, m = n ? Math.round((W[n[1]] || +n[1]) * 60) + part(n[2]) + part(n[3]) : 0;
  if (!m) { const two = s.match(/שעתיים(\s+ו(?:חצי|רבע))?/), one = s.match(/(^|[^א-ת])[כובהל]?(חצי |רבע )?שעה(?![א-ת])(\s+ו(?:חצי|רבע))?/);
    if (two) m = 120 + part(two[1]); else if (one) m = one[2] ? part(one[2]) : 60 + part(one[3]); }
  const d = s.match(/(\d+)\s*דק/); if (d) m += +d[1];
  return m < 24 * 60 ? m : 0;
}
const wsEnd = (t, min) => { if (!t || !min) return ''; const x = +t.slice(0, 2) * 60 + +t.slice(3) + min; return x < 24 * 60 ? `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` : ''; };
const wpList = () => { const l = [...WP.on].sort(), t = WP.t ? 'T' + WP.t + (WP.e && WP.e > WP.t ? '-' + WP.e : '') : ''; return WP.wk ? l.slice(0, 1).map(d => `${d}${t}/${weLast(d, WP.n)}`) : l.map(d => d + t); };
function wpHTML() {
  const now = new Date(), day0 = wsYmd(now), first = new Date(WP.y, WP.m, 1).getDay(), days = new Date(WP.y, WP.m + 1, 0).getDate(), l = wpList(), at = WP.y * 12 + WP.m, from = now.getFullYear() * 12 + now.getMonth();
  const rep = new Set(WP.wk && l.length ? wsDays(l[0]).map(d => d.slice(0, 10)) : []), had = new Set(wsAllDays(WE).map(d => d.slice(0, 10)));
  const step = (v, off, name, cls = '') => `<button type="button" class="round ${cls}" data-act="wpstep" data-v="${v}" aria-label="${name}" ${off ? 'disabled' : ''}>${svg(UI.back)}</button>`;
  let g = WS_DAYS.map(x => `<span class="wd" aria-hidden="true">${x}</span>`).join('') + '<span></span>'.repeat(first);
  for (let i = 1; i <= days; i++) { const d = wsYmd(new Date(WP.y, WP.m, i)), on = WP.on.has(d); g += `<button type="button" data-act="wpday" data-v="${d}" aria-pressed="${on}" aria-label="${WS_EVERY[wsWhen(d).getDay()]}, ${i} ב${WS_MONTHS[WP.m]}${had.has(d) ? ', כבר נבחר' : ''}" class="${on ? 'on' : rep.has(d) ? 'rep' : ''}${had.has(d) ? ' had' : ''}${d === day0 ? ' now' : ''}" ${d < day0 ? 'disabled' : ''}>${i}</button>`; }
  const n = WP.on.size, sum = WP.say || (!n ? (WP.wk ? 'בחרו את היום הראשון.' : 'אפשר לבחור כמה תאריכים.') : WP.wk ? `${wsDateHe(l[0])}. ${plural(wsDays(l[0]).length, 'מועד אחד', 'מועדים')}.` : l.length > 4 ? plural(n, 'תאריך אחד', 'תאריכים') : l.map(d => wsDateHe(d.slice(0, 10))).join(' · '));
  return `<div class="two"><button type="button" data-act="wpmode" data-v="" aria-pressed="${!WP.wk}">תאריכים</button><button type="button" data-act="wpmode" data-v="1" aria-pressed="${WP.wk}">כל שבוע</button></div>
    <div><div class="wcal-h">${step(-1, at <= from, 'החודש הקודם')}<h3 aria-live="polite">${WS_MONTHS[WP.m]} ${WP.y}</h3>${step(1, at >= from + 18, 'החודש הבא', 'fwd')}</div><div class="wcal-g">${g}</div></div>
    ${WP.wk ? `<div class="field"><span class="lbl">למשך</span><div class="chips">${WS_REP.map(([k, t]) => `<button type="button" class="chip" data-act="wpmon" data-v="${k}" aria-pressed="${WP.n === k}">${t}</button>`).join('')}</div></div>` : ''}
    <div class="wp-times"><label for="wp-t">שעת התחלה<input class="input" type="time" id="wp-t" value="${WP.t}"></label><label for="wp-e">שעת סוף<input class="input" type="time" id="wp-e" value="${WP.e}"></label></div>
    <p class="wp-sum" role="status" aria-live="polite">${sum}</p>
    <button type="button" class="btn block" data-act="wpadd">${n > 1 && !WP.wk ? `הוספת ${n} תאריכים` : 'הוספה'}</button>`;
}
function wpDraw(sel) { const b = document.getElementById('wp'); if (!b) return; b.innerHTML = wpHTML(); const x = sel && (b.querySelector(sel + ':not(:disabled)') || b.querySelector('.wcal-h .round:not(:disabled)')); if (x) x.focus({ preventScroll: true }); }
document.addEventListener('input', e => { const id = e.target && e.target.id; if (id !== 'wp-t' && id !== 'wp-e') return; const v = /^\d\d:\d\d/.test(e.target.value) ? e.target.value.slice(0, 5) : '';
  if (id === 'wp-t') { WP.t = v; if (WP.auto) { WP.e = wsEnd(v, WP.dur); const x = document.getElementById('wp-e'); if (x) x.value = WP.e; } } else { WP.e = v; WP.auto = !v; }
  WP.say = ''; if (WP.wk && WP.on.size) { const p = document.querySelector('#wp .wp-sum'), d = wpList()[0]; if (p) p.textContent = `${wsDateHe(d)}. ${plural(wsDays(d).length, 'מועד אחד', 'מועדים')}.`; } });
/* the days of a weekly date, each with a button that cancels it or brings it back */
const weOffHTML = d => `<h2 class="sec-title">ביטול שבוע</h2><p class="small muted">${wsDateHe(d.split('!')[0])}. השינוי יופיע באתר אחרי שמירת הסדנה.</p><ul class="wsdates">${wsDays(d, true).map(v => { const y = v.slice(0, 10), off = d.split('!').includes(y); return `<li><span class="grow">${off ? `<s class="muted">${wsDateHe(v)}</s> <span class="small">מבוטל</span>` : wsDateHe(v)}</span><button type="button" class="link" data-act="wsofft" data-v="${y}" aria-label="${off ? 'החזרת' : 'ביטול'} המועד ${wsDateHe(v)}">${off ? 'להחזיר' : 'לבטל'}</button></li>`; }).join('')}</ul>`;
document.addEventListener('input', e => { if (!e.target || (e.target.id !== 'we-n' && e.target.id !== 'we-p')) return; e.target.removeAttribute('aria-invalid'); const x = document.getElementById('we-err'); if (x) x.hidden = true; });
/* saves the whole list, and shows it at once wherever this maker appears */
async function wsStore(list, on) {
  const m = AU.maker, only = isWsOnly(m.workshopInfo), old = wsOld(list, only), row = { workshops: list, gives_workshops: on, ...old };
  if (PV === 'admin') { const r = await dbq(s => s.from('makers').update(row).eq('id', m.id).select('id')); if (r.error || !Array.isArray(r.data) || !r.data.length) return friendly(r.error || {}) || 'השמירה לא הצליחה. נסו שוב.'; }
  [AU.maker, EP.m, REAL.list.find(x => x.id === m.id)].forEach(x => { if (x) Object.assign(x, { wsl: list, workshops: on, workshopInfo: old.workshop_info, wsPhotos: old.workshop_photos }); });
  if (EP.draft) EP.draft.forEach(d => { if (d[0] === 'gives_workshops') d[2] = on; });
  return '';
}
async function saveWorkshop(f) {
  const fd = new FormData(f), err = f.querySelector('#we-err'), btn = f.querySelector('button[type="submit"]'), n = cleanText(fd.get('n'), 100), bad = (t, el) => { err.textContent = t; err.hidden = false; if (el) el.focus(); };
  err.hidden = true; if (btn.disabled) return;
  if (!n) { f.querySelector('#we-n').setAttribute('aria-invalid', 'true'); return bad('כתבו את שם הסדנה.', f.querySelector('#we-n')); }
  f.querySelector('#we-n').removeAttribute('aria-invalid');
  const price = f.querySelector('#we-p'); if (!wsHasNum(price.value)) { price.setAttribute('aria-invalid', 'true'); return bad(price.value.trim() ? WS_PRICE_NOTE : 'כתבו כמה הסדנה עולה, למשל 220.', price); }
  price.removeAttribute('aria-invalid');
  if (EP.busy) return bad('תמונה עוד עולה. חכו רגע ושמרו שוב.');
  const w = { i: WE.i || wsId(), ...Object.fromEntries(WS_PARTS.map(([k]) => [k, k === 'm' ? cleanBlock(fd.get(k), WS_ABOUT) : cleanText(fd.get(k), 100)])), ph: EP.ws.map(x => x.path).slice(0, WS_PHOTOS), d: wsNext(WE) };
  const all = wsAll(AU.maker), list = WE.i ? all.map(x => x.i === WE.i ? w : x) : [...all, w];
  btn.disabled = true; btn.textContent = 'שומרים...';
  const e = await wsStore(list, true);
  if (e) { btn.disabled = false; btn.textContent = 'שמירת הסדנה'; return bad(e); }
  WE.on = false; toast(PV === 'admin' ? 'הסדנה נשמרה' : 'תצוגה בלבד: נשמר רק על המסך שלך'); if (cur().s === 'wsedit') back();
}
SCREENS.editprofile = () => {
  const m = EP.m || AU.maker; if (!m) return `${head('עריכת הפרופיל')}<div class="stack g"><p class="empty">אין פרופיל לערוך.</p></div>`;
  const set = new Set(m.crafts && m.crafts.length ? m.crafts : [m.craft]), tile = (k, v) => `<label class="tile"><input type="checkbox" name="crafts" value="${k}" id="ep-c-${k}" ${set.has(k) ? 'checked' : ''}><span class="face">${svg(UI['c_' + k])}<span class="tl">${v}</span>${svg(UI.tick).replace('<svg ', '<svg class="tick" ')}</span></label>`;
  const seeIt = AU.maker && AU.maker.status === 'approved' ? `<button type="button" class="btn small ghost ep-see" data-act="epsee" data-v="${esc(AU.maker.id)}">איך הפרופיל נראה באתר</button>` : '';
  return `${head('עריכת הפרופיל')}<div class="stack tight g">
    ${seeIt}
    <form class="f" data-form="editprofile" novalidate>
      <div class="field"><label for="ep-name">שם</label><input class="input" id="ep-name" name="name" maxlength="80" value="${esc(m.name)}" aria-required="true"></div>
      <div class="field"><label for="ep-city">עיר מגורים</label><input class="input" id="ep-city" name="city" data-city maxlength="60" value="${esc(m.city)}" aria-required="true"></div>
//@@live
      ${m.hasAddress ? `<div class="field"><label for="ep-addr">כתובת</label><input class="input" id="ep-addr" name="address" maxlength="120" autocomplete="street-address" value="${esc(m.address)}" aria-describedby="ep-addr-h"><span class="hint" id="ep-addr-h">זה יעזור לקונים למצוא אתכם. הכתובת תופיע בעמוד שלכם.</span></div>` : ''}
//@@beta
      ${m.hasAddress ? `<div class="field"><label for="ep-addr">כתובת</label><input class="input" id="ep-addr" name="address" maxlength="120" autocomplete="street-address" value="${esc(m.address)}" aria-describedby="ep-addr-h"><span class="hint" id="ep-addr-h">זה יעזור לקונים למצוא אתכם. הכתובת תופיע בעמוד שלכם, והתמונה שלכם תעמוד לידה במפת היוצרים (לא בדיוק על הבית).</span></div>` : ''}
//@@end
      <fieldset class="field"><legend class="lbl">תחום <span class="m">(אפשר לבחור כמה)</span></legend><div class="tiles">${Object.entries(CRAFTS).map(([k, v]) => tile(k, v)).join('')}${tile('other', 'אחר')}</div>
        <input class="input" id="ep-other" name="craft_other" maxlength="40" placeholder="איזה תחום?" value="${esc(m.other || '')}"></fieldset>
      <div class="field"><label for="ep-story">הסיפור שלכם</label><textarea class="input" id="ep-story" name="story" rows="5" maxlength="1000" aria-describedby="ep-story-c">${esc(m.story || '')}</textarea>${storyHint('ep-story-c', m.story)}</div>
      <div class="field"><label for="ep-phone">טלפון</label><input class="input" id="ep-phone" name="phone" type="tel" dir="ltr" maxlength="30" autocomplete="tel" value="${esc(m.phone || '')}"></div>
      <label class="opt"><input type="checkbox" name="phone_public" ${m.phonePublic ? 'checked' : ''}><span class="grow">להציג את הטלפון באתר (וואטסאפ והתקשרות)</span></label>
      <label class="opt"><input type="checkbox" name="email_public" ${m.emailPublic ? 'checked' : ''}><span class="grow">להציג את המייל באתר</span></label>
      ${socFields('ep', m.socials, m.hasSocials)}
      ${m.hasWsList ? epWsList(m) : wsFields('ep', m, m.hasWorkshops, m.hasWsPhotos ? epWsField() : '')}
      <fieldset class="field"><legend class="lbl">צבע הדף שלכם</legend><div class="colorrow">${(t => `<span class="sw" id="ep-cursw" aria-hidden="true" style="background:${t.b};color:${t.t}"><b>${esc(m.name || 'אב')}</b></span><span class="grow" id="ep-curname">${t.l}</span>`)(themeOf(m))}<button type="button" class="chip" data-act="epcolors" aria-expanded="false" aria-controls="ep-swatches">עוד צבעים</button></div><div class="swatches" id="ep-swatches" hidden>${Object.entries(THEMES).map(([k, t]) => `<label class="swatch"><input type="radio" name="theme" value="${k}" ${themeKey(m.theme) === k ? 'checked' : ''}><span class="sw" style="background:${t.b};color:${t.t}"><b>${esc(m.name || 'אב')}</b><span class="sr">${t.l}</span></span><span class="swl">${t.l}</span></label>`).join('')}</div><span class="hint">הצבע מופיע בכותרת הדף שלכם וברשימת היוצרים.</span></fieldset>
      <div class="field"><span class="lbl">התמונה שלכם</span><div class="pt-row"><div class="photos" id="ep-portrait">${epPortraitHTML()}</div></div><input type="file" id="ep-pfile" accept="image/jpeg,image/png,image/webp" hidden aria-label="בחירת תמונה שלכם"></div>
      <div class="field"><span class="lbl">תמונות מהעבודות</span><span class="hint">גוררים כדי לשנות את הסדר.</span><div class="epfeed" id="ep-works">${epWorksHTML()}</div><input type="file" id="ep-file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="בחירת תמונות"><span class="hint">${PHOTO_TIP}</span><span class="hint" id="ep-count">${EP.works.length} מתוך ${MAX_PHOTOS} תמונות</span><span class="hint" id="ep-msg" role="status" aria-live="polite"></span></div>
      <p class="form-err" id="ep-err" role="alert" hidden></p>
      <button class="btn block" type="submit">שמירת השינויים</button>
    </form></div>`;
};
const epFields = f => [...f.elements].filter(x => x.name && x.type !== 'file');
const epTick = x => x.type === 'checkbox' || x.type === 'radio';
function epKeep() { const f = document.querySelector('form[data-form="editprofile"]'); EP.draft = f ? epFields(f).map(x => [x.name, x.value, epTick(x) ? x.checked : null]) : null; }
function epRestore() {
  const f = document.querySelector('form[data-form="editprofile"]'), d = EP.draft; if (!f || !d) return;
  const all = epFields(f);
  d.forEach(([n, v, on]) => { const x = all.find(e => e.name === n && (on === null || e.value === v)); if (!x) return; if (on === null) x.value = v; else x.checked = on; });
  const sw = f.querySelector('input[name="theme"]:checked'), now = f.querySelector('#ep-cursw'), t = sw && THEMES[sw.value];
  if (t && now) { now.style.background = t.b; now.style.color = t.t; f.querySelector('#ep-curname').textContent = t.l; }
}
const epPhotosBad = fd => !EP.portrait ? ['ep-portrait', 'הוסיפו תמונה שלכם.'] : !EP.works.length && !(AU.maker.hasWorkshops && fd.get('gives_workshops') && fd.get('ws_only')) ? ['ep-works', 'השאירו לפחות תמונה אחת של העבודות.'] : null;
async function saveProfile(f) {
  const fd = new FormData(f), err = f.querySelector('#ep-err'), btn = f.querySelector('button[type="submit"]'), v = k => String(fd.get(k) || '').trim();
  const name = v('name'), city = v('city'), story = String(fd.get('story') || '').replace(/\r\n?/g, '\n').trim(), phone = v('phone');
  const picked = [...new Set(fd.getAll('crafts').map(String))].filter(c => hasCraft(c) || c === 'other'), other = picked.includes('other') ? cleanOther(fd.get('craft_other')) : '';
  const soc = readSocials(fd);
  const bad = !name ? ['ep-name', 'כתבו שם.'] : !city ? ['ep-city', 'כתבו עיר.'] : !picked.length ? ['ep-c-wood', 'בחרו תחום.']
    : picked.includes('other') && Array.from(other).length < 2 ? ['ep-other', 'כתבו איזה תחום.']
    : Array.from(story).length > 1000 ? ['ep-story', 'הסיפור ארוך מדי (עד 1000 תווים).']
    : phone && !(phoneOK(phone) && contactPhone(phone)) ? ['ep-phone', 'הטלפון לא נראה נכון. כתבו מספר ישראלי רגיל, למשל 050-1234567.']
    : AU.maker.hasSocials && soc.bad ? [`ep-soc-${soc.bad}`, `${socName(soc.bad)}: כתבו קישור מלא, או שם משתמש.`]
    : AU.maker.hasWsList ? (fd.get('gives_workshops') && fd.get('ws_only') && !wsAll(AU.maker).length ? ['ep-wsnew', 'הוסיפו סדנה אחת לפחות.'] : epPhotosBad(fd))
    : AU.maker.hasWorkshops && fd.get('gives_workshops') && !String(fd.get('ws_n') || '').trim() && fd.get('ws_only') ? ['ep-ws-n', 'כתבו מה לומדים בסדנה.'] : AU.maker.hasWorkshops && fd.get('gives_workshops') && wsBadPrice(fd) ? ['ep-ws-p', WS_PRICE_NOTE] : AU.maker.hasWorkshops && wsTooLong(fd) ? ['ep-ws-m', WS_LONG_NOTE]
    : epPhotosBad(fd);
  f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  if (bad) { const el = f.querySelector('#' + bad[0]) || f.querySelector('#' + bad[0].replace('ep-portrait', 'ep-pfile')); if (el && el.classList.contains('input')) el.setAttribute('aria-invalid', 'true'); err.textContent = bad[1]; err.hidden = false; if (el && el.focus) el.focus(); return; }
  err.hidden = true; btn.disabled = true; btn.textContent = 'שומרים...';
  const theme = themeKey(fd.get('theme'));
  const payload = { theme, name, city, crafts: picked, craft_other: picked.includes('other') ? other : null, story, phone: phone || null, phone_public: !!phone && !!fd.get('phone_public'), email_public: !!fd.get('email_public'), portrait: EP.portrait, photos: EP.works.map(x => x.path) };
  if (AU.maker.hasAddress) payload.address = v('address').slice(0, 120);
//@@beta
  if (AU.maker.hasGeo && (payload.address !== AU.maker.address || city !== AU.maker.city || !AU.maker.geo)) Object.assign(payload, payload.address ? await addrGeoCols(payload.address, city) : { addr_lat: null, addr_lon: null });   /* the address moved: find its place on the map again */
//@@end
  if (AU.maker.hasSocials) payload.socials = soc.links;
  if (AU.maker.hasWsList) { const on = !!fd.get('gives_workshops'), l = wsAll(AU.maker); Object.assign(payload, { gives_workshops: on, workshops: l }, on ? wsOld(l, !!fd.get('ws_only')) : { workshop_info: '', workshop_photos: [] }); }
  else if (AU.maker.hasWorkshops) Object.assign(payload, readWorkshops(fd));
  if (AU.maker.hasWsPhotos && !AU.maker.hasWsList) payload.workshop_photos = payload.gives_workshops ? EP.ws.map(x => x.path) : [];
  const added = EP.works.some(x => !(AU.maker.photos || []).includes(x.path));
  let r = await dbq(s => s.from('makers').update(payload).eq('id', AU.maker.id));
  if (r.error && /theme/i.test(String(r.error.message || ''))) { delete payload.theme; r = await dbq(s => s.from('makers').update(payload).eq('id', AU.maker.id)); }   /* the colour column is not there yet: save the rest */
  if (r.error) { err.textContent = errCode(r.error) === '23505' ? 'הטלפון הזה כבר רשום אצל יוצר אחר.' : (friendly(r.error) || 'השמירה לא הצליחה. נסו שוב.'); err.hidden = false; btn.disabled = false; btn.textContent = 'שמירת השינויים'; return; }
  const ask = added && CONFIG.CAPTIONS && REAL.caps;
  if (ask) { ME.tab = 'profile'; CAPOPEN = true; }
  REAL.loaded = false; REAL.failed = false; loadReal(); loadMe(true); toast(ask ? 'נשמר. כתבו כמה מילים על התמונות החדשות.' : 'נשמר'); back();
}
/* ---------- tidy button grids (the profile, the settings) ---------- */
(function () { const st = document.createElement('style'); st.id = 'bgrid-css'; st.textContent = `.bgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0}
.bgrid .btn{width:100%;min-height:54px;padding:10px 12px;line-height:1.2;text-align:center}
.bgrid .wide{grid-column:1/-1}
.qr-sheet{gap:10px}
.qr-box{width:min(190px,28vh,100%);margin:0 auto;border:1px solid var(--tone);line-height:0}
.qr-box svg{width:100%;height:auto}
.qr-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.qr-acts.row3{grid-template-columns:repeat(auto-fit,minmax(88px,1fr))}
.qr-acts .qr-tile{width:100%;min-width:0;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:8px 6px;font-size:14px;line-height:1.2;text-align:center}
.qr-acts .qr-tile svg{width:22px;height:22px;flex:none;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.qr-acts .qr-tile.go{background:var(--stamp);color:var(--on-dark)}
.qr-note{margin:0}
.g-auth{display:flex;flex-direction:column;gap:8px}
.g-auth[hidden]{display:none}
.g-list{display:flex;flex-direction:column;gap:8px}
.g-btn{display:flex;align-items:center;justify-content:center;gap:10px}
.g-btn .g-mark{width:20px;height:20px;flex:none;stroke:none}
.g-or{text-align:center;margin:0}
.lims ul{list-style:none;margin:8px 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:28px 32px}
.lim{display:flex;flex-direction:column;gap:6px;min-width:0}
.lim-t,.lim-n{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.lim-p{white-space:nowrap;font-weight:700}.lim-p svg{width:18px;height:18px;vertical-align:-4px;margin-inline-end:4px;fill:none;stroke:currentColor;stroke-width:2}
.lim-n{font-size:var(--fs-1);color:var(--muted);font-variant-numeric:tabular-nums}.lim-n b{color:var(--ink);font-size:var(--fs-2)}
.lim p{margin:0}
/* a workshop ruler: a mark every 5%, a long one every 25% */
.lim-r{position:relative;height:30px;background:var(--tone);overflow:hidden;border-radius:4px}
.lim-r i{position:absolute;inset-block:0;inset-inline-start:0;background:var(--olive-soft)}
.lim-r::after{content:"";position:absolute;inset:0;--m:color-mix(in srgb,var(--muted) 60%,var(--tone));background:repeating-linear-gradient(to left,transparent 0 calc(25% - 1px),var(--m) calc(25% - 1px) 25%) bottom/100% 14px no-repeat,repeating-linear-gradient(to left,transparent 0 calc(5% - 1px),var(--m) calc(5% - 1px) 5%) bottom/100% 7px no-repeat}
.lim-r u{position:absolute;inset-block:0;width:3px;margin-inline-start:-1px;background:var(--clay-text);z-index:1}
.lim.hot .lim-r i{background:var(--clay)}.lim.hot .lim-p{color:var(--clay-text)}
@media (forced-colors:active){.lim-r{border:1px solid}.lim-r i{background:Highlight;forced-color-adjust:none}}
.brief{display:flex;flex-direction:column;gap:2px}
.br-head{margin:12px 0 2px;font:700 13px var(--body);color:var(--muted)}
.br-fold summary,.br-jump{min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;width:100%;padding:6px 0;border:0;border-bottom:1px solid var(--tone);background:none;color:var(--ink);font:inherit;text-align:start}
.br-fold summary::-webkit-details-marker{display:none}
.br-fold summary b::after{content:"+";display:inline-block;width:20px;text-align:end;font-weight:400}
.br-fold[open] summary b::after{content:"−"}
.sc-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.sc-row{padding:10px 0;border-bottom:1px solid var(--tone);display:flex;flex-direction:column;gap:4px}
.sc-line{display:flex;align-items:center;gap:10px}
.sc-line .grow{flex:1;min-width:0}
.sc-no .sc-line>.small,.sc-part .sc-line>.small{font-weight:700}
.sc-miss{margin:0;padding-inline-start:18px}
.sc-file{display:block;text-align:right;white-space:nowrap}
.brief ul{list-style:none;margin:0;padding:0}
.br-item{width:100%;min-height:44px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;padding:6px 12px;border:0;background:none;color:var(--ink);font:inherit;text-align:start}
.br-quiet p{margin:10px 0 0}
.br-quiet{border-bottom:1px solid var(--tone)}
.brief .br-item span{overflow-wrap:anywhere}
.adm-bar~section [id^="rq-"],.adm-bar~section [id^="mk-"]{scroll-margin-top:70px}
.ep-see{align-self:flex-start}
.likeline{background:var(--paper);padding:0 16px}
.likeline summary{min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;font-weight:700}
.likeline summary::after{content:"+";font-size:22px;font-weight:400}
.likeline summary::-webkit-details-marker{display:none}
.likeline[open] summary::after{content:"−"}
.likeline .strip{padding-bottom:14px}
.mt-btn{align-self:flex-start;min-width:112px}
.mt-btn .cnt{background:var(--stamp);color:var(--on-dark);min-width:22px;padding:0 6px;display:inline-block;line-height:22px}
.mt-panel{display:flex;flex-direction:column;gap:18px;padding:0 0 6px}
.mt-panel[hidden]{display:none}
.mt-done{align-self:flex-start}
.swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:10px 8px}
.swatches[hidden]{display:none}
.colorrow{display:flex;align-items:center;gap:10px}
.colorrow .sw{flex:none;width:72px;height:48px;display:grid;place-items:center;overflow:hidden;font-family:var(--display);font-size:var(--fs-2);line-height:1;text-align:center;padding:4px}
.colorrow .grow{flex:1}
.swatch{position:relative;display:flex;flex-direction:column;gap:4px;cursor:pointer}
.swatch input{position:absolute;opacity:0;inset:0}
.swatch .sw{display:grid;place-items:center;min-height:52px;font-family:var(--display);font-size:var(--fs-2);padding:4px;text-align:center;line-height:1;overflow:hidden}
.swatch .swl{font-size:var(--fs-1);text-align:center}
.swatch input:checked ~ .sw{outline:3px solid var(--stamp);outline-offset:2px}
.swatch input:focus-visible ~ .sw{outline:3px solid var(--ink);outline-offset:2px}
.sthint{margin:4px 0 2px;padding:0;list-style:none;display:grid;gap:2px;font-size:var(--fs-1);line-height:1.4}
.sthint li::before{content:"– "}`; document.head.appendChild(st); })();
/* ---------- messages to the owner, inside the site (supabase/add-messages.sql) ----------
   Anyone can write. Signed in: the conversation belongs to the account. Not signed in: a secret code kept on this device opens it.
   The owner answers in the admin screen. Where the database has no such functions yet, only the email address is offered. */
(() => { const st = document.createElement('style'); st.textContent = `
.ch-list{display:flex;flex-direction:column;gap:10px;list-style:none;margin:0;padding:0}
.ch-b{max-width:82%;padding:11px 14px;border-radius:12px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.ch-b .ch-t{display:block;font-size:var(--fs-1);margin-top:4px;color:var(--muted)}
.ch-b.mine{align-self:flex-start;background:var(--stamp);color:var(--on-dark)}.ch-b.mine .ch-t{color:#dfe3ef}
.ch-b.theirs{align-self:flex-end;background:var(--paper)}
.ch-form{display:flex;gap:8px;align-items:flex-end}.ch-form .input{flex:1;min-width:0;min-height:52px;height:52px;resize:none;max-height:180px}.ch-form .btn{flex:none}
.ch-row{display:flex;align-items:center;gap:12px;width:100%;border:0;background:var(--paper);color:var(--ink);padding:14px 16px;text-align:start;font:inherit}
.ch-row .tx{flex:1;min-width:0}.ch-row b,.ch-row .small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-n{flex:none;background:var(--stamp);color:var(--on-dark);min-width:24px;line-height:24px;padding:0 7px;text-align:center;font-size:var(--fs-1);font-weight:700;border-radius:12px}
.ch-rows{display:flex;flex-direction:column;gap:6px}
.nav button .ch-dot{position:absolute;top:8px;inset-inline-start:calc(50% + 8px);width:10px;height:10px;border-radius:50%;background:var(--stamp)}
.nav button:has(.ch-dot){position:relative}`; document.head.appendChild(st); })();
const CH_KEY = 'behazmana.chat', CH_MAX = 2000;
const CH = { st: 'idle', d: null, draft: '', mail: '', busy: false, err: '', ask: 0 }, AC = { id: '', st: 'idle', d: null, draft: '', busy: false, err: '' };
const chTok = () => lsGet(CH_KEY, x => typeof x === 'string' && UUID_RE.test(x), '');
const chTokSet = t => { CH.tok = t; try { if (t) localStorage.setItem(CH_KEY, JSON.stringify(t)); else localStorage.removeItem(CH_KEY); } catch (e) { /* private mode: kept for this visit only */ } };
const chToken = () => CH.tok || chTok();
const chReset = () => { Object.assign(CH, { st: 'idle', d: null, err: '', busy: false }); CH.ask++; };
const chMsgs = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object').map(x => ({ us: !!x.us, body: cleanBlock(x.body, CH_MAX), at: String(x.at || '') }));
const chWhen = s => { const d = new Date(s); if (isNaN(d)) return ''; const t = d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); return `${d.toDateString() === new Date().toDateString() ? 'היום' : d.toLocaleDateString('he-IL')}, ${t}`; };
/* the owner's preview of the buyer and the maker shows an example conversation, in memory only */
let CH_PVSEEN = false;
const chData = () => PV === 'admin' ? CH.d : PV === 'guest' ? null : { unread: CH_PVSEEN ? 0 : 1, email: 'example@example.com', messages: [{ us: false, body: 'הודעה לדוגמה: איך מחליפים תמונה בפרופיל?', at: new Date(Date.now() - 7200000).toISOString() }, { us: true, body: 'תשובה לדוגמה: נכנסים להגדרות, ואז לעריכת הפרופיל.', at: new Date(Date.now() - 3600000).toISOString() }] };
const chUnread = () => { const d = chData(); return d ? d.unread : 0; };
function chTake(d) {
  if (!d || typeof d !== 'object') { CH.d = null; return; }
  CH.d = { unread: +d.unread || 0, email: cleanText(d.email, 120), messages: chMsgs(d.messages) };
  if (d.mine) chTokSet('');   /* the account holds it now, so nothing is left on a shared device after signing out */
}
const chOpen = () => cur().s === 'chat' && !document.hidden;
async function chCheck() {
  if (PV !== 'admin' || !SB || isOwner() || CH.busy || CH.st === 'gone') return;
  const t = chToken(); if (!t && !AD.session) { if (CH.d) { CH.d = null; chPaint(); } return; }
  const n = ++CH.ask, was = JSON.stringify(CH.d), st = CH.st, seen = chOpen();
  const r = await dbq(s => s.rpc('contact_read', { p_token: t || null, p_seen: seen }));
  if (n !== CH.ask || PV !== 'admin') return;   /* a newer question or a sent message already answered */
  if (r.gone) CH.st = 'gone'; else if (r.error) { if (CH.st !== 'ok') CH.st = 'failed'; } else { CH.st = 'ok'; chTake(r.data); if (CH.d && seen) CH.d.unread = 0; }
  if (was !== JSON.stringify(CH.d) || st !== CH.st) chPaint();
}
/* repaint without taking the words or the keyboard away from someone who is writing */
function chPaint() {
  drawNav(document.body.classList.contains('no-nav'), navOn());
  if (cur().s === 'chat') { const l = document.getElementById('ch-list'), d = chData(); if (l && d) { l.innerHTML = chBubbles(d.messages, false); chEnd(); } else render(); }
  else meRedraw();
}
const chBubbles = (list, admin, seen) => { let last = -1; if (admin) list.forEach((x, i) => { if (x.us) last = i; });
  return list.map((x, i) => { const mine = admin ? x.us : !x.us;
    return `<li class="ch-b ${mine ? 'mine' : 'theirs'}"><span class="sr">${mine ? 'אתם' : admin ? 'מי שכתב' : 'בהזמנה'}: </span><span dir="auto">${esc(x.body)}</span><span class="ch-t">${esc(chWhen(x.at))}${i === last && seen && new Date(seen) > new Date(x.at) ? ' · נקרא' : ''}</span></li>`; }).join(''); };
const chEnd = () => { const f = document.querySelector('.ch-form'); if (f) f.scrollIntoView({ block: 'end' }); };
const chComposer = (kind, o) => `${o.err ? `<p class="form-err" role="alert">${esc(o.err)}</p>` : ''}<form class="ch-form" data-form="${kind}" novalidate><textarea class="input" name="body" data-ch="${kind}" maxlength="${CH_MAX}" aria-label="ההודעה">${esc(o.draft)}</textarea><button type="submit" class="btn" ${o.busy ? 'disabled' : ''}>${o.busy ? 'שולחים' : 'שליחה'}</button></form>`;
const chMailNote = em => IS_BETA ? 'בבטא לא נשלח מייל. התשובה תופיע כאן.' : em ? `כשנענה, נשלח מייל ל־<bdi dir="ltr">${esc(em)}</bdi>.` : 'התשובה תופיע כאן.';
SCREENS.chat = () => {
  const d = chData(), wrap = x => `${head(d ? 'השיחה איתנו' : 'כתבו לנו')}<div class="stack tight g">${x}</div>`;
  if (PV === 'admin' && isOwner()) return wrap('<section class="panel"><p>כאן אנשים כותבים לך. ההודעות שלהם מחכות במסך הניהול.</p><button type="button" class="btn" data-act="toadmin">למסך הניהול</button></section>');
  if (!CFG_ON || CH.st === 'gone' || AD.failed) return wrap(`<section class="panel"><p>אפשר לכתוב לנו במייל:</p><div class="links-col">${mailLink('שלום מבהזמנה')}</div></section>`);
  if (d) return wrap(`<ol class="ch-list" id="ch-list" role="log" aria-live="polite">${chBubbles(d.messages, false)}</ol>${chComposer('chat', CH)}<p class="small muted">${chMailNote(d.email)}</p>`);
  if (PV === 'admin' && (chToken() || AD.session) && CH.st === 'idle') return wrap('<p class="muted ldp" role="status">טוענים</p>');
  if (CH.st === 'failed' && (chToken() || AD.session)) return wrap('<section class="panel"><p>לא הצלחנו לטעון את השיחה.</p><button type="button" class="btn" data-act="chretry">לנסות שוב</button></section>');
  return wrap(`<form class="panel" data-form="chat" novalidate><p>שאלה, רעיון או משהו שלא עובד? כתבו לנו, ונענה לכם כאן.</p>
      <div class="field"><label for="ch-body">ההודעה</label><textarea class="input" id="ch-body" name="body" data-ch="chat" rows="5" maxlength="${CH_MAX}" aria-required="true">${esc(CH.draft)}</textarea></div>
      ${AD.session ? '' : `<div class="field"><label for="ch-mail">המייל שלכם</label><input class="input" id="ch-mail" name="email" type="email" inputmode="email" autocomplete="email" dir="ltr" maxlength="120" data-ch="mail" aria-required="true" value="${esc(CH.mail)}"><span class="hint">${IS_BETA ? 'באתר עצמו נשלח מייל כשיש תשובה. בבטא לא.' : 'נשלח לכם מייל כשתהיה תשובה.'}</span></div>`}
      ${CH.err ? `<p class="form-err" role="alert">${esc(CH.err)}</p>` : ''}
      <button type="submit" class="btn" ${CH.busy ? 'disabled' : ''}>${CH.busy ? 'שולחים' : 'שליחה'}</button></form>
    ${AD.session || !signinOK() ? '' : '<p class="small muted">כתבתם לנו מתוך חשבון? <button type="button" class="link sm" data-act="signin">היכנסו</button> כדי לראות את השיחה.</p>'}`);
};
async function chSend(f) {
  if (CH.busy) return;
  const fd = new FormData(f), body = cleanBlock(fd.get('body'), CH_MAX), fresh = !chData() && !AD.session;
  CH.draft = String(fd.get('body') || ''); if (fresh) CH.mail = String(fd.get('email') || '').trim();
  const bad = (why, sel) => { CH.err = why; render(); const el = document.querySelector(sel); if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } };
  if (!body) return bad('כתבו את ההודעה.', '[data-ch="chat"]');
  if (fresh && !okMail(CH.mail)) return bad(CH.mail ? 'המייל לא נראה נכון. בדקו שוב.' : 'כתבו מייל, כדי שנוכל לענות לכם.', '#ch-mail');
  if (PV !== 'admin') { toast(PV_NOTE); return; }
  CH.busy = true; CH.err = ''; CH.ask++; const b = f.querySelector('[type=submit]'); if (b) { b.disabled = true; b.textContent = 'שולחים'; }
  let t = chToken(); if (!t) { t = newToken(); chTokSet(t); }   /* saved first, so a lost answer from the network does not lose the conversation */
  const ask = () => dbq(s => s.rpc('contact_send', { p_token: t, p_body: body, p_email: fresh ? CH.mail : null }));
  let r = await ask();
  if (r.error && errCode(r.error) === '23505') { t = newToken(); chTokSet(t); r = await ask(); }
  CH.busy = false;
  if (r.gone) CH.st = 'gone';
  else if (r.error) CH.err = /bad email/i.test(String(r.error.message || '')) ? (AD.session ? 'ההודעה לא נשלחה. נסו שוב.' : 'המייל לא נראה נכון. בדקו שוב.') : friendly(r.error) || 'ההודעה לא נשלחה. נסו שוב.';
  else { CH.st = 'ok'; chTake(r.data); if (CH.d) CH.d.unread = 0; CH.draft = ''; toast('ההודעה נשלחה'); }
  if (cur().s === 'chat') { render(); chEnd(); }
}
/* the way in: settings, the "me" screen and the foot of the home page */
const chBtn = () => `<button type="button" class="btn ghost" data-act="chat">${chData() ? 'לשיחה איתנו' : 'לכתוב לנו'}</button>`;
const chWays = () => CFG_ON && CH.st !== 'gone' ? `${chBtn()}<p class="small muted">אפשר גם במייל:</p><div class="links-col">${mailLink('שלום מבהזמנה')}</div>` : `<div class="links-col">${mailLink('שלום מבהזמנה')}</div>`;
const chNews = () => { const d = chData(); if (!d || !d.unread) return ''; const l = d.messages.filter(x => x.us).pop(); return `<button type="button" class="ch-row" data-act="chat"><span class="tx"><b>ענינו לכם</b><span class="small muted">${esc(l ? oneLine(l.body, 80) : '')}</span></span><span class="ch-n" aria-label="${d.unread} חדשות">${d.unread}</span></button>`; };
/* #chat, and #chat=<code> from the mail of someone without an account */
const chatUrl = () => /^#chat(=[0-9a-f-]{36})?$/.test(location.hash);
function openChat() { PRE.open = false;   /* they came to read an answer: the opening note stays folded */ const t = location.hash.slice(6); if (UUID_RE.test(t)) { chTokSet(t); chReset(); } S.stack = [{ s: 'home' }, { s: 'mine' }, { s: 'chat' }]; BH = 1; }

/* ---- the owner's side ---- */
async function acList() {
  const r = await dbq(s => s.rpc('contact_admin_list'));
  AD.msgsErr = !!r.error && !r.gone;
  if (!r.error) AD.msgs = (Array.isArray(r.data) ? r.data : []).map(x => ({ id: String(x.id), email: cleanText(x.email, 120), member: !!x.member, closed: !!x.closed, at: String(x.last_at || ''), unread: +x.unread || 0, last: oneLine(x.last_body, 90), us: !!x.last_us, maker: x.maker_id ? { id: String(x.maker_id), name: cleanText(x.maker_name, 60), ok: x.maker_status === 'approved' } : null }));
  redrawAdmin();
}
const acWho = x => x.maker ? x.maker.name : x.email || 'בלי מייל';
const acRow = x => `<button type="button" class="ch-row" data-act="achat" data-v="${esc(x.id)}"><span class="tx"><b><bdi>${esc(acWho(x))}</bdi>${x.maker ? ' · יוצר/ת' : ''}</b><span class="small muted">${x.us ? 'עניתם: ' : ''}${esc(x.last)}</span><span class="small muted">${esc(chWhen(x.at))}</span></span>${x.unread ? `<span class="ch-n" aria-label="${x.unread} חדשות">${x.unread}</span>` : ''}</button>`;
const acWait = () => (AD.msgs || []).filter(x => !x.closed && !x.us).length;
function acPanel() {
  if (!AD.msgs) return AD.msgsErr ? '<p class="form-err" role="alert">ההודעות לא נטענו. לחצו על ״רענון״.</p>' : '';
  const open = AD.msgs.filter(x => !x.closed), done = AD.msgs.filter(x => x.closed);
  return `<section aria-labelledby="a-ms"><div class="sec-head"><h2 class="sec-title" id="a-ms">הודעות</h2></div><div class="ch-rows">${open.map(acRow).join('') || '<p class="empty">אין הודעות פתוחות.</p>'}</div>${done.length ? `<details class="br-fold" data-br="ms" ${BR_OPEN.has('ms') ? 'open' : ''}><summary><span>טופלו</span><b>${done.length}</b></summary><div class="ch-rows">${done.map(acRow).join('')}</div></details>` : ''}</section>`;
}
async function acLoad() {
  const id = AC.id; if (!id || AC.busy || !isOwner()) return;
  const r = await dbq(s => s.rpc('contact_admin_read', { p_thread: id }));
  if (AC.id !== id || AC.busy) return;
  if (r.error) { if (AC.st !== 'ok') { AC.st = 'failed'; acPaint(); } return; }
  acTake(r.data); acPaint();
}
function acTake(d) { AC.st = d ? 'ok' : 'none'; AC.d = d ? { seen: String(d.seen || ''), closed: !!d.closed, messages: chMsgs(d.messages) } : null; const x = (AD.msgs || []).find(y => y.id === AC.id); if (x && AC.d) { const l = AC.d.messages[AC.d.messages.length - 1]; x.unread = 0; x.closed = AC.d.closed; if (l) { x.last = oneLine(l.body, 90); x.us = l.us; x.at = l.at; } } }
function acPaint() { if (cur().s !== 'achat') return; const l = document.getElementById('ac-list'); if (l && AC.d) { const h = chBubbles(AC.d.messages, true, AC.d.seen); if (l.dataset.n !== String(AC.d.messages.length)) { l.innerHTML = h; l.dataset.n = AC.d.messages.length; chEnd(); } else l.innerHTML = h; } else { render(); chEnd(); } }
SCREENS.achat = c => {
  if (!isOwner()) return `${head('הודעות')}<div class="stack g"><p class="empty">המסך הזה לבעלים.</p></div>`;
  const x = (AD.msgs || []).find(y => y.id === c.id), t = x ? `<bdi>${esc(acWho(x))}</bdi>` : 'הודעה';
  const who = x ? `<p class="small muted">${x.maker && x.email ? `<bdi dir="ltr">${esc(x.email)}</bdi> · ` : ''}${x.maker ? (x.maker.ok ? `<button type="button" class="link sm" data-act="rmaker" data-v="${esc(x.maker.id)}">לפרופיל</button>` : 'יוצר/ת, עוד לא באתר') : x.member ? 'מחוברים לחשבון' : 'כתבו בלי חשבון, אז לא בטוח שהמייל באמת שלהם'}</p>` : '';
  const body = AC.st === 'ok' && AC.id === c.id ? `<ol class="ch-list" id="ac-list" data-n="${AC.d.messages.length}">${chBubbles(AC.d.messages, true, AC.d.seen)}</ol>${chComposer('achat', AC)}<div class="row wrap"><button type="button" class="btn small ghost" data-act="acclose">${AC.d.closed ? 'לפתוח מחדש' : 'טופל, לסגור'}</button><button type="button" class="btn small ghost" data-act="acdel">מחיקת השיחה</button></div>`
    : AC.st === 'none' ? '<p class="empty">השיחה נמחקה.</p>' : AC.st === 'failed' ? '<p class="form-err" role="alert">השיחה לא נטענה.</p><button type="button" class="btn" data-act="acretry">לנסות שוב</button>' : '<p class="muted ldp" role="status">טוענים</p>';
  return `${head(t)}<div class="stack tight g">${who}${body}</div>`;
};
async function acSend(f) {
  if (AC.busy) return; const body = cleanBlock(new FormData(f).get('body'), CH_MAX); if (!body) { f.querySelector('textarea').focus(); return; }
  AC.draft = body; AC.err = ''; AC.busy = true; const id = AC.id, b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'שולחים';
  const r = await dbq(s => s.rpc('contact_admin_send', { p_thread: id, p_body: body })); AC.busy = false;
  if (AC.id !== id) return;
  if (r.error) AC.err = isOff(r.error) ? 'אין חיבור כרגע. נסו שוב.' : 'התשובה לא נשלחה. נסו שוב.'; else { AC.draft = ''; acTake(r.data); toast('התשובה נשלחה'); }
  if (cur().s === 'achat') { render(); chEnd(); }
}
document.addEventListener('input', e => { const k = e.target && e.target.dataset && e.target.dataset.ch; if (!k) return; if (k === 'mail') CH.mail = e.target.value; else { (k === 'chat' ? CH : AC).draft = e.target.value; if (e.target.closest('.ch-form')) { e.target.style.height = '52px'; e.target.style.height = Math.min(180, Math.max(52, e.target.scrollHeight)) + 'px'; } } });
setInterval(() => { if (document.hidden) return; if (cur().s === 'chat' && CH.d) chCheck(); else if (cur().s === 'achat' && AC.st === 'ok') acLoad(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { chCheck(); if (cur().s === 'achat') acLoad(); } });

/* ---------- settings ---------- */
SCREENS.settings = () => {
  const em = AD.session && AD.session.user && AD.session.user.email, mk = meMode() === 'maker';
  return `${head('הגדרות')}<div class="stack g">
    <section class="panel"><h2 class="sec-title">החשבון</h2>
      ${em ? `<p style="margin-top:6px">מחוברים כ־<span dir="ltr">${esc(em)}</span></p>${mk ? '' : `<p style="margin-top:6px">${myName() ? `השם שלכם: <bdi>${esc(myName())}</bdi> ` : ''}<button type="button" class="link sm" data-act="myname">${myName() ? 'שינוי' : 'הוספת שם'}</button></p>`}<button type="button" class="btn ghost" style="margin-top:10px" data-act="signout">התנתקות</button>` : `<p class="muted" style="margin-top:6px">עוד לא נכנסתם.</p>${signinOK() ? '<button type="button" class="btn" data-act="signin">כניסה</button>' : ''}`}</section>
    ${mk ? `<section class="panel"><h2 class="sec-title">הפרופיל שלי</h2><div class="bgrid" style="margin-top:8px"><button type="button" class="btn${AU.maker.status === 'approved' ? '' : ' wide'}" data-act="editprofile">עריכת הפרופיל</button>${AU.maker.status === 'approved' ? `<button type="button" class="btn ghost" data-act="rvkit" data-v="${esc(AU.maker.id)}">קוד ודף להדפסה</button>` : ''}</div></section>` : ''}
    ${MYREQ.length || MINE.length ? `<section class="panel"><h2 class="sec-title">בקשות ששלחתם מכאן</h2><p class="small muted" style="margin:6px 0 10px">רשימת הבקשות נשמרת בדפדפן הזה. בטלפון או במחשב משותף אפשר למחוק אותה. הבקשות עצמן נשארות אצלנו.</p><button type="button" class="btn small ghost" data-act="clearreqs">מחיקת הרשימה מכאן</button></section>` : ''}
    <section class="panel"><h2 class="sec-title">פרטיות</h2>${legalLinks()}<p class="small muted" style="margin:8px 0">למחיקת פרטים כתבו לנו.</p><div class="links-col">${mailLink('בקשה למחיקת פרטים מבהזמנה')}</div></section>
    <section class="panel"><h2 class="sec-title">יצירת קשר</h2><p class="muted" style="margin:6px 0">שאלה, רעיון או משהו שלא עובד? כתבו לנו.</p>${chWays()}</section>
  </div>`;
};

