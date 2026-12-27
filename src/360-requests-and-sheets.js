/* ---------- a buyer's request: saved for the owner, who routes it by hand ---------- */
/* ---------- bottom sheets: a close button on top, Escape and the phone's back button close them, Tab stays inside ---------- */
let sheetReturn = null, SHEET_NOW = false, SHEET_THEN = null;
const sheetFocusables = () => [...document.querySelectorAll('#sheet .sheet-panel :is(a[href], button:not([disabled]), input:not([type=hidden]), textarea, select)')].filter(el => el.offsetParent !== null);
/* tap a photo on a maker's page to see it large. It uses the sheet, so the back button, Escape and the X all close it. Swipe or the arrows move between photos */
const viewPhotos = m => [...new Set([m.portrait || m.photos[0], ...(m.portrait ? m.photos : m.photos.slice(1))].filter(okPath))];
const zoomBtn = (m, p, art) => !okPath(p) ? art : `<button type="button" class="zoom" data-act="pzoom" data-v="${esc(m.id)}" data-k="${viewPhotos(m).indexOf(p)}" aria-haspopup="dialog" aria-label="${esc(`הגדלת תמונה ${viewPhotos(m).indexOf(p) + 1} של ${m.name}`)}">${art}</button>`;
let VIEW = null;
/* every finger movement in the viewer is handled here and nowhere else (touch-action: none). When the browser handled some of it (its own scrolling, or page zoom) it fought with ours and the screen jumped.
   One finger swipes between photos, two fingers zoom the photo, one finger moves a zoomed photo, a double tap zooms in and out. Only transforms change, once per frame, so nothing is laid out again */
function viewerGestures(box, track, n, first, onIndex, onDown) {
  const MAX = 4, slides = [...track.children]; let i = first, s = 1, x = 0, y = 0, off = 0, down = 0, g = null, tap = 0, frame = 0, step = 1, size = null;
  const img = () => slides[i].querySelector('img');
  const paint = () => { frame = 0; img().style.transform = s > 1 ? `translate3d(${x}px,${y}px,0) scale(${s})` : down ? `translate3d(0,${down}px,0) scale(${1 - Math.min(.2, down / 1600)})` : ''; track.style.transform = `translate3d(${i * step + off}px,0,0)`; };   /* right to left: the next photo waits on the left */
  const draw = () => { if (!frame) frame = requestAnimationFrame(paint); };
  const now = () => { if (frame) cancelAnimationFrame(frame); paint(); };
  const measure = () => { const r = box.getBoundingClientRect(); step = slides[0].offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0) || 1; size = { w: slides[0].offsetWidth, h: slides[0].offsetHeight, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; };
  /* how far a zoomed photo may move: measured on the picture itself, not on the empty bands around it, so it never slides off the screen */
  const clamp = () => { const el = img(), nw = el.naturalWidth || size.w, nh = el.naturalHeight || size.h, fit = Math.min(size.w / nw, size.h / nh), mx = Math.max(0, (nw * fit * s - size.w) / 2), my = Math.max(0, (nh * fit * s - size.h) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); };
  const glide = on => { const t = on && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'transform .26s cubic-bezier(.22,.8,.3,1)' : 'none'; track.style.transition = t; img().style.transition = t; };
  const unzoom = () => { s = 1; x = 0; y = 0; };
  const go = (k, anim) => { k = Math.max(0, Math.min(n - 1, k)); if (k !== i) { glide(false); unzoom(); img().style.transform = ''; i = k; } off = 0; measure(); glide(anim); now(); onIndex(i); };
  const points = t => t.length > 1 ? { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2, d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1, n: 2 } : { x: t[0].clientX, y: t[0].clientY, d: 0, n: 1 };
  const grab = (t, moved) => { const q = points(t); g = { ...q, s0: s, x0: x, y0: y, kind: q.n === 2 ? 'pinch' : s > 1 ? 'pan' : 'swipe', moved: !!moved, at: performance.now(), dx: 0 }; };
  const zoomTo = (ns, px, py, f) => { s = Math.max(1, Math.min(MAX, ns)); const k = s / f.s0; x = px - size.cx - (f.x - size.cx - f.x0) * k; y = py - size.cy - (f.y - size.cy - f.y0) * k; clamp(); };
  box.addEventListener('touchstart', e => {
    if (e.cancelable && e.touches.length > 1) e.preventDefault();
    measure(); glide(false); if (e.touches.length > 1) off = 0;
    grab(e.touches, g && g.moved || e.touches.length > 1); draw();
  }, { passive: false });
  box.addEventListener('touchmove', e => {
    if (e.cancelable) e.preventDefault();
    if (!g || g.n !== Math.min(2, e.touches.length)) { grab(e.touches, true); return; }
    const q = points(e.touches);
    if (Math.abs(q.x - g.x) > 8 || Math.abs(q.y - g.y) > 8 || g.n === 2) g.moved = true;
    if (g.kind === 'pinch') zoomTo(g.s0 * q.d / g.d, q.x, q.y, g);
    else if (g.kind === 'pan') { x = g.x0 + q.x - g.x; y = g.y0 + q.y - g.y; clamp(); }
    else {
      if (!g.axis && g.moved) g.axis = onDown && q.y - g.y > Math.abs(q.x - g.x) * 1.3 ? 'down' : 'side';
      if (g.axis === 'down') { down = Math.max(0, q.y - g.y); off = 0; } else { g.dx = q.x - g.x; off = (i === 0 && g.dx < 0) || (i === n - 1 && g.dx > 0) ? g.dx * .3 : g.dx; }   /* resists past the first and the last */
    }
    draw();
  }, { passive: false });
  const end = e => {
    if (!g) return;
    if (e.touches.length) { grab(e.touches, true); return; }
    const was = g; g = null;
    if (was.axis === 'down') { if (e.type === 'touchend' && down > 110) { down = 0; onDown(); } else { down = 0; glide(true); now(); } return; }
    if (was.kind === 'swipe' && was.moved) { const fast = Math.abs(was.dx) > 30 && Math.abs(was.dx) / (performance.now() - was.at) > .35; go(i + (Math.abs(was.dx) > step * .22 || fast ? Math.sign(was.dx) : 0), true); return; }
    if (s < 1.08) { glide(true); unzoom(); now(); }
    if (e.type === 'touchend' && !was.moved) {
      if (e.cancelable) e.preventDefault();
      const t = e.changedTouches[0], time = Date.now();
      if (time - tap < 320) { tap = 0; glide(true); if (s > 1) unzoom(); else zoomTo(2.5, t.clientX, t.clientY, { x: t.clientX, y: t.clientY, s0: 1, x0: 0, y0: 0 }); now(); } else tap = time;
    }
  };
  box.addEventListener('touchend', end, { passive: false });
  box.addEventListener('touchcancel', end, { passive: false });
//@@beta
  /* a computer: drag with the mouse, or slide two fingers on the touchpad */
  box.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button || s > 1) return;
    e.preventDefault(); calm(); measure(); glide(false); const x0 = e.clientX, t0 = performance.now();
    const move = q => { const d = q.clientX - x0; off = (i === 0 && d < 0) || (i === n - 1 && d > 0) ? d * .3 : d; draw(); };
    const up = q => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); const d = q.type === 'pointerup' ? q.clientX - x0 : 0, fast = Math.abs(d) > 30 && Math.abs(d) / (performance.now() - t0) > .35; go(i + (Math.abs(d) > step * .22 || fast ? Math.sign(d) : 0), true); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  let wheelAt = 0;
  box.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); const at = performance.now(), quiet = at - wheelAt > 160; wheelAt = at; if (quiet && Math.abs(e.deltaX) > 3) { calm(); go(i + (e.deltaX < 0 ? 1 : -1), true); } }, { passive: false });
  /* the picture moves aside a little by itself, so the edge of the next one is seen, and comes back */
  let peek = null; const calm = () => { if (peek) { peek.cancel(); peek = null; } };
  box.addEventListener('touchstart', () => calm(), { passive: true });
  const hint = () => { if (!track.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return; peek = track.animate([{ translate: '0px' }, { translate: '72px', offset: .4 }, { translate: '72px', offset: .55 }, { translate: '0px' }], { duration: 1300, delay: 550, easing: 'cubic-bezier(.4,0,.2,1)' }); };
//@@end
  go(first, false);
//@@live
  return { step: d => go(i + d, true), resize: () => { unzoom(); go(i, false); } };
//@@beta
  return { hint, step: d => { calm(); go(i + d, true); }, resize: () => { unzoom(); go(i, false); } };
//@@end
}
/* iPhone also zooms the whole page from a pinch that begins outside the photo: not while the viewer is open */
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => { if ((VIEW && document.getElementById('sheet').classList.contains('viewer')) || document.querySelector('.dp.full')) e.preventDefault(); }, { passive: false }));
window.addEventListener('resize', () => { if (VIEW && document.getElementById('sheet').classList.contains('viewer')) VIEW.resize(); if (DPO && DPO.view) DPO.view.resize(); });
//@@beta
document.addEventListener('keydown', e => { if (VIEW && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.querySelector('#sheet.viewer .viewer-scroll')) { e.preventDefault(); VIEW.step(e.key === 'ArrowLeft' ? 1 : -1); } });
const SWIPED_KEY = 'behazmana.swiped';   /* who has already moved between pictures does not need the hint again */
//@@end
function openViewer(m, k, list) {
  const all = list || viewPhotos(m); if (!all.length) return;
  const many = all.length > 1;
//@@live
  openSheet(`<div class="viewer-scroll"><div class="viewer-track">${all.map((p, i) => `<div class="viewer-slide"><img ${zoomAttrs(p)} alt="${esc(`תמונה ${i + 1} של ${m.name}`)}" decoding="async" draggable="false"></div>`).join('')}</div></div>${many ? `<div class="viewer-nav"><button type="button" class="round" data-act="vstep" data-v="-1" aria-label="התמונה הקודמת">${svg(UI.back)}</button><span class="viewer-count" role="status"></span><button type="button" class="round fwd" data-act="vstep" data-v="1" aria-label="התמונה הבאה">${svg(UI.back)}</button></div>` : ''}`, `התמונות של ${m.name}`);
  const root = document.getElementById('sheet'), count = root.querySelector('.viewer-count');
//@@beta
  openSheet(`<div class="viewer-scroll"><div class="viewer-track">${all.map((p, i) => `<div class="viewer-slide"><img ${zoomAttrs(p)} alt="${esc(`תמונה ${i + 1} של ${m.name}`)}" decoding="async" draggable="false"></div>`).join('')}</div></div>${many ? `<div class="viewer-dots" aria-hidden="true">${all.slice(0, 5).map(() => '<i></i>').join('')}</div><span class="sr viewer-count" role="status"></span><button type="button" class="sr" tabindex="-1" data-act="vstep" data-v="-1">התמונה הקודמת</button><button type="button" class="sr" tabindex="-1" data-act="vstep" data-v="1">התמונה הבאה</button>` : ''}`, `התמונות של ${m.name}`);
  const root = document.getElementById('sheet'), count = root.querySelector('.viewer-count'), dots = [...root.querySelectorAll('.viewer-dots i')], first = Math.max(0, Math.min(all.length - 1, k));
  const dot = i => { const a = Math.max(0, Math.min(all.length - 5, i - 2)); dots.forEach((d, j) => { d.className = a + j === i ? 'on' : (j === 0 && a > 0) || (j === 4 && a + 5 < all.length) ? 'end' : ''; }); };
//@@end
  root.classList.add('viewer');
//@@live
  VIEW = viewerGestures(root.querySelector('.viewer-scroll'), root.querySelector('.viewer-track'), all.length, Math.max(0, Math.min(all.length - 1, k)), i => { if (count) count.textContent = `${i + 1} מתוך ${all.length}`; viewerCap(root, m, all[i]); [...root.querySelectorAll('.viewer-slide')].forEach((el, j) => { el.setAttribute('aria-hidden', j === i ? 'false' : 'true'); if (Math.abs(j - i) <= 1) sharpen(el.querySelector('img')); }); });
//@@beta
  VIEW = viewerGestures(root.querySelector('.viewer-scroll'), root.querySelector('.viewer-track'), all.length, first, i => { dot(i); if (i !== first) lsSet(SWIPED_KEY, true); if (count) count.textContent = `${i + 1} מתוך ${all.length}`; viewerCap(root, m, all[i]); [...root.querySelectorAll('.viewer-slide')].forEach((el, j) => { el.setAttribute('aria-hidden', j === i ? 'false' : 'true'); if (Math.abs(j - i) <= 1) sharpen(el.querySelector('img')); }); });
  if (first < all.length - 1 && !lsGet(SWIPED_KEY, v => v === true, false)) VIEW.hint();
//@@end
  const x = root.querySelector('.sheet-head button'); if (x) x.focus({ preventScroll: true });
}
//@@beta
/* a work's words, in the order people know from a shop: name, who made it, description. The description opens in place */
const workHTML = (c, n, by) => `${c ? `<p class="wk-n">${esc(c)}</p>` : ''}${by ? `<p class="wk-by">${by}</p>` : ''}${n ? `<p class="wk-d" dir="auto">${esc(n)}</p><button type="button" class="wk-more" data-act="wkmore" aria-expanded="false" hidden>לקרוא עוד</button>` : ''}`;
function workFit(root) { const d = root.querySelector('.wk-d'), b = root.querySelector('.wk-more'); if (d && b && !d.classList.contains('open')) b.hidden = d.scrollHeight <= d.clientHeight + 2; }
//@@end
function viewerCap(root, m, p) {
  const box = root.querySelector('.sheet-panel'); if (!box) return;
  let el = box.querySelector('.viewer-cap'); if (!el) { el = document.createElement('div'); el.className = 'viewer-cap'; el.setAttribute('aria-live', 'polite'); box.appendChild(el); }
//@@live
  const c = capOf(m.id, p), n = noteOf(m.id, p); el.hidden = !c; el.innerHTML = c ? `<b>${esc(c)}</b>${n ? `<span>${esc(n)}</span>` : ''}` : '';
//@@beta
  if (el.dataset.p === p) return; el.dataset.p = p;   /* a resize comes here too: an opened description stays open */
  const c = capOf(m.id, p), n = noteOf(m.id, p); el.hidden = !c; el.innerHTML = c ? workHTML(c, n) : ''; workFit(el);
//@@end
}
const viewerStep = d => { if (VIEW && document.querySelector('#sheet .viewer-scroll')) VIEW.step(d); };
function openSheet(html, label) {
  const s = document.getElementById('sheet');
  sheetReturn = document.activeElement; s.classList.remove('viewer');
  s.innerHTML = `<div class="sheet-back" data-act="closesheet"></div><div class="sheet-panel" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="sheet-head"><span class="grab" aria-hidden="true"></span><button type="button" class="round" data-act="closesheet" aria-label="סגירה">${svg(UI.close)}</button></div>${html}</div>`;
//@@live
  s.hidden = false; document.body.classList.add('sheet-open');
//@@beta
  s.hidden = false; document.body.classList.add('sheet-open'); if (window.gsap) gsap.globalTimeline.pause();   /* the picture on the page waits */
//@@end
  ['view', 'nav'].forEach(id => { document.getElementById(id).inert = true; }); document.querySelector('.skip').inert = true;
  pushH({ sheet: 1 });
  const h = s.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
function hideSheet() {
  const s = document.getElementById('sheet'); if (s.hidden) return;
  if (s.querySelector('#si-body')) siDrop();   /* the person closed it */
//@@live
  s.hidden = true; s.innerHTML = ''; s.classList.remove('viewer'); document.body.classList.remove('sheet-open');
//@@beta
  s.hidden = true; s.innerHTML = ''; s.classList.remove('viewer'); document.body.classList.remove('sheet-open'); if (window.gsap) gsap.globalTimeline.resume();
//@@end
  ['view', 'nav'].forEach(id => { document.getElementById(id).inert = false; }); document.querySelector('.skip').inert = false;
  if (sheetReturn && document.contains(sheetReturn)) sheetReturn.focus({ preventScroll: true });
}
/* close the sheet, then move on (the move waits until the sheet's own step back in history is done) */
function closeSheetThen(fn) { if (history.state && history.state.sheet) { SHEET_THEN = fn; closeSheet(true); } else { hideSheet(); fn(); } }
function closeSheet(now) {
  if (document.getElementById('sheet').hidden) return;
  if (history.state && history.state.sheet) { SHEET_NOW = !!now; history.back(); } else hideSheet();
}
document.addEventListener('keydown', e => {
  if (document.getElementById('sheet').hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
  if (e.key === 'Tab') { const f = sheetFocusables(); if (!f.length) return; const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); } }
});
const privacySheet = () => `<div class="sheet-body">
  <h2 class="sec-title">מה אנחנו עושים עם הפרטים שלכם</h2>
//@@live
  <div class="field"><span class="lbl">מה נשמר</span><p>בהרשמה כיוצרים: שם, עיר, כתובת, תחום, סיפור, התמונה שלכם, תמונות של העבודות, מייל וטלפון. בבקשה: מה שכתבתם בה, המייל או הטלפון שהשארתם, והסכמה שלכם שהיא תגיע ליוצרים. כשאתם כותבים ביקורת, נשמר אצלנו גם מאיזה חשבון היא נכתבה, ורק אנחנו רואים את זה. בכניסה ליוצרים: כתובת המייל, ששמורה אצל Supabase Authentication, וההתחברות עצמה, שנשמרת בדפדפן שלכם עד שמתנתקים. ביצירה שיוצר מוסיף: כותרת, תיאור, מחיר ותמונות.${GOOG.on.length ? ' אם ממשיכים עם ' + provNames() + ', מתקבלים משם השם, כתובת המייל ותמונת הפרופיל של החשבון, והם נשמרים אצל Supabase Authentication. באתר אנחנו משתמשים רק בשם ובמייל.' : ''}</p></div>
//@@beta
  <div class="field"><span class="lbl">מה נשמר</span><p>בהרשמה כיוצרים: שם, עיר, כתובת (אם כתבתם), תחום, סיפור, התמונה שלכם, תמונות של העבודות ומה שכתבתם עליהן, מייל וטלפון. בבקשה: מה שכתבתם בה, תמונות להשראה שצירפתם, המייל או הטלפון שהשארתם, והסכמה שלכם שהיא תגיע ליוצרים. תמונה שהעליתם מהטלפון נשמרת בלי פרטי המצלמה והמיקום, ונפתחת רק למי שיש לו את הקישור שבבקשה. כשאתם מחוברים: התמונות שאהבתם והאוספים ששמרתם, שרק אתם רואים. כשאתם כותבים ביקורת, נשמר אצלנו גם מאיזה חשבון היא נכתבה, ורק אנחנו רואים את זה. מהתמונות והאוספים האתר סופר, בלי שמות, אילו תמונות אנשים שומרים יחד, כדי להציע עבודות דומות טובות יותר ב״עוד כמו זה״. רק חיבור ששני אנשים או יותר עשו נלקח בחשבון. בכניסה ליוצרים: כתובת המייל, ששמורה אצל Supabase Authentication, וההתחברות עצמה, שנשמרת בדפדפן שלכם עד שמתנתקים. ביצירה שיוצר מוסיף: כותרת, תיאור, מחיר ותמונות.${GOOG.on.length ? ' אם ממשיכים עם ' + provNames() + ', מתקבלים משם השם, כתובת המייל ותמונת הפרופיל של החשבון, והם נשמרים אצל Supabase Authentication. באתר אנחנו משתמשים רק בשם ובמייל.' : ''}</p></div>
//@@end
  ${REAL.posts ? `<div class="field"><span class="lbl">ספירה בפיד</span><p>אנחנו סופרים כמה פעמים פתחו תמונה בפיד, כמה נכנסו ממנה לדף של היוצר וכמה לחצו אחר כך על כפתור פנייה. נשמר רק מספר לכל יום, בלי שם ובלי פרטים על מי שלחץ, והיוצר רואה את המספרים של התמונות שלו.</p></div>` : ''}
  <div class="field"><span class="lbl">למה</span><p>כדי שנוכל לבדוק כל הרשמה ויצירה, להביא כל בקשה ליוצרים שבחרתם, ולתת ליוצרים מקום משלהם באתר. אנחנו לא מוכרים את הפרטים ולא משתמשים בהם לפרסום.</p></div>
//@@live
  <div class="field"><span class="lbl">מי רואה</span><p>אחרי שאישרנו יוצר, אלה מופיעים באתר לכולם: שם, עיר, כתובת (אם נכתבה), תחום, סיפור ותמונות. הטלפון והמייל של יוצר מופיעים באתר גם הם, אחרי האישור שלנו, כדי שקונים יוכלו לפנות אליו. מי שרואה מספר או מייל מוצגים יכול להעתיק אותם. אפשר לבקש מאיתנו בכל זמן להסתיר או להסיר אותם.</p></div>
//@@beta
  <div class="field"><span class="lbl">מי רואה</span><p>אחרי שאישרנו יוצר, אלה מופיעים באתר לכולם: שם, עיר, כתובת (אם נכתבה) והמקום שלה על מפת היוצרים, תחום, סיפור ותמונות. הטלפון והמייל של יוצר מופיעים באתר גם הם, אחרי האישור שלנו, כדי שקונים יוכלו לפנות אליו. מי שרואה מספר או מייל מוצגים יכול להעתיק אותם. אפשר לבקש מאיתנו בכל זמן להסתיר או להסיר אותם.</p></div>
//@@end
  <div class="field"><span class="lbl">יצירות</span><p>כותרת, תיאור, מחיר ותמונות של יצירה מוצגים לכולם, יחד עם שם היוצר והעיר שלו, רק אחרי שאישרנו אותה. היוצר נשאר הבעלים של הזכויות ביצירה ובתמונות. פרטי מיקום ומצלמה שבקובצי התמונה מוסרים בהעלאה.</p></div>
  <div class="field"><span class="lbl">בקשה ומעקב אחריה</span><p>בקשה מגיעה ליוצרים שבחרתם וגלויה גם לנו, יחד עם פרטי הקשר שהשארתם, כפי שכתוב ליד כפתור השליחה. ליוצרים שקיבלו בקשה יש גישה לפרטי הקשר רק כל עוד הבקשה פתוחה. כשסוגרים בקשה, פרטי הקשר נעלמים מהתיבה שלהם והבקשה מסומנת אצלם כסגורה. יוצר שקיבל פרטי קשר רשאי לפנות אליכם, והוא יכול היה להעתיק אותם. כשאנחנו כותבים לכמה יוצרים יחד במייל, הכתובות מוסתרות, ואף אחד מהם לא רואה את המייל של האחרים. בשליחת בקשה המכשיר שלכם יוצר קוד סודי ושומר אותו אצלכם. מי שמחזיק בקוד רואה מה קרה לבקשה, יכול לערוך אותה ולסגור אותה. אם מנקים את נתוני הדפדפן הקוד אובד, ואי אפשר לשחזר אותו מהאתר.</p></div>
  <div class="field"><span class="lbl">הודעות אלינו</span><p>כשאתם כותבים לנו באתר, נשמרים ההודעות, התשובות שלנו והמייל שלכם, כדי שנוכל לענות. רק אתם ואנחנו רואים את השיחה. כשיש תשובה, תיבת הג׳ימייל שלנו (Google) שולחת לכם מייל עם קישור. מי שכתב בלי להיכנס לחשבון מקבל קישור אישי שפותח את השיחה, אז אל תעבירו אותו הלאה. הקוד של השיחה נשמר גם במכשיר שלכם. אפשר לבקש מאיתנו למחוק שיחה בכל זמן.</p></div>
  <div class="field"><span class="lbl">בקשה מדף אישי של יוצר</span><p>בדף כזה נשמרים מה שכתבתם, התאריך, השם, הטלפון וקישור להשראה אם צירפתם. הבקשה והפרטים עוברים אלינו ואל היוצר של אותו דף. הודעת הוואטסאפ או המייל אליו נשלחים מהטלפון שלכם, רק כשאתם לוחצים שם על שליחה.</p></div>
//@@live
  <div class="field"><span class="lbl">איפה זה נשמר, ומי עוזר לנו</span><p>הפרטים נשמרים אצל Supabase, שירות אחסון בענן. השרתים שלו נמצאים בפרנקפורט שבגרמניה, בתוך האיחוד האירופי. התמונות נשמרות אצל Cloudflare, גם הן בתוך האיחוד האירופי, ולכן כתובת ה־IP של מי שצופה בהן מגיעה גם אליה. קישור הכניסה ליוצרים נשלח למייל מהשירות של Supabase. כשאנחנו שולחים בקשה ליוצרים במייל, היא עוברת דרך תיבת הג׳ימייל שלנו (Google). כדי להציג את האתר, הדפדפן שלכם טוען גופנים מ־Google Fonts וספריות קוד מ־cdnjs (Cloudflare) ומ־jsDelivr, ולכן כתובת ה־IP שלכם מגיעה גם אליהם. מפת היוצרים נטענת מ־OpenFreeMap, שירות מפות חינמי שמבוסס על OpenStreetMap, ולכן גם הוא רואה את כתובת ה־IP. ${CONFIG.BOT_KEY ? (CONFIG.BOT_WAIT ? 'אם רובוטים תוקפים את האתר, לפני' : 'לפני') + ' שליחת קוד כניסה Cloudflare בודקת שלא מדובר ברובוט (Turnstile), ולשם כך מקבלת את כתובת ה־IP ופרטים טכניים על הדפדפן. ' : ''}תמונה שהועלתה שמורה בקישור ציבורי שקשה מאוד לנחש, והיא מוצגת באתר רק אחרי שאישרנו.${CONFIG.AUTO_TAGS ? ' תמונות של עבודות נשלחות לשירות Gemini של Google, כדי להוסיף להן מילות חיפוש. בשירות החינמי Google רשאית להשתמש בהן גם לשיפור השירותים שלה.' : ''}</p></div>
//@@beta
  <div class="field"><span class="lbl">איפה זה נשמר, ומי עוזר לנו</span><p>הפרטים נשמרים אצל Supabase, שירות אחסון בענן. השרתים שלו נמצאים בפרנקפורט שבגרמניה, בתוך האיחוד האירופי. התמונות נשמרות אצל Cloudflare, גם הן בתוך האיחוד האירופי, ולכן כתובת ה־IP של מי שצופה בהן מגיעה גם אליה. קישור הכניסה ליוצרים נשלח למייל מהשירות של Supabase. כשאנחנו שולחים בקשה ליוצרים במייל, היא עוברת דרך תיבת הג׳ימייל שלנו (Google). כדי להציג את האתר, הדפדפן שלכם טוען גופנים מ־Google Fonts וספריות קוד מ־cdnjs (Cloudflare) ומ־jsDelivr, ולכן כתובת ה־IP שלכם מגיעה גם אליהם. מפת היוצרים נטענת מ־OpenFreeMap, שירות מפות חינמי שמבוסס על OpenStreetMap, ולכן גם הוא רואה את כתובת ה־IP. ${CONFIG.BOT_KEY ? (CONFIG.BOT_WAIT ? 'אם רובוטים תוקפים את האתר, לפני' : 'לפני') + ' שליחת קוד כניסה Cloudflare בודקת שלא מדובר ברובוט (Turnstile), ולשם כך מקבלת את כתובת ה־IP ופרטים טכניים על הדפדפן. ' : ''}כשיוצר שומר כתובת, הדפדפן שלו שולח את הכתובת ואת שם היישוב, פעם אחת, לשירות Nominatim של OpenStreetMap, כדי למצוא את המקום שלה על המפה. על המפה הנקודה מוזזת בכמה מאות מטרים, כך שהיא מראה את השכונה ולא את הבית. כשכותבים מייל, האתר בודק מול שירות ה־DNS של Google שהכתובת שאחרי ה־@ קיימת. נשלח רק החלק הזה, למשל gmail.com, ולא המייל המלא. תמונה שהועלתה שמורה בקישור ציבורי שקשה מאוד לנחש, והיא מוצגת באתר רק אחרי שאישרנו.${CONFIG.AUTO_TAGS ? ' תמונות של עבודות נשלחות לשירות Gemini של Google, כדי להוסיף להן מילות חיפוש. בשירות החינמי Google רשאית להשתמש בהן גם לשיפור השירותים שלה.' : ''}</p></div>
//@@end
  <div class="field"><span class="lbl">במכשיר שלכם</span><p>בקשה שהתחלתם לכתוב ולא שלחתם, כולל השם ופרטי הקשר, נשמרת במכשיר הזה עד יומיים, כדי שלא תצטרכו לכתוב שוב. ביקורת שלחצתם על פרסומה לפני שנרשמתם, עם התמונות שלה, נשמרת במכשיר הזה עד יום. האתר זוכר במכשיר הזה את הלבבות שסימנתם לפני שנרשמתם, אילו תמונות כבר היו בפיד (כדי לסמן מה חדש), את כותרות הבקשות ששלחתם ואת הקוד הסודי של כל אחת, ואם כבר נרשמתם. מי שנכנס כיוצר נשאר מחובר בדפדפן עד שמתנתק. זה נשמר רק אצלכם, ואפשר למחוק את זה בניקוי נתוני האתר בדפדפן.</p></div>
  <div class="field"><span class="lbl">כמה זמן שומרים, ואיך מבקשים למחוק</span><p>אנחנו שומרים הרשמות, בקשות ויצירות עד שנמחק אותן. כתבו לנו ונמחק את הפרופיל והתמונות שלכם, יצירה, או את הבקשה ששלחתם, בכל זמן. אם שיניתם את דעתכם לגבי הטלפון או המייל שמוצגים באתר, כתבו לנו ונסתיר אותם. נעדכן אתכם כשזה נעשה. פעם בשבוע נשמר גיבוי של הפרטים, בלי התמונות, ב־Google Drive שלנו, למקרה של תקלה. כל גיבוי נמחק אחרי כשמונה שבועות, ואז מה שמחקנו נעלם גם משם.</p><div class="links-col">${mailLink('בקשת מחיקה מבהזמנה')}</div></div>
  <button type="button" class="btn block" data-act="closesheet">הבנתי</button></div>`;
const termsSheet = () => `<div class="sheet-body">
  <h2 class="sec-title">תנאי השימוש</h2>
  <ul class="terms">
    <li>האתר מפגיש בין יוצרים לבין מי שמזמין מהם יצירה. אנחנו לא צד לעסקה ביניהם.</li>
    <li>נכון להיום, את המחיר, הזמנים, המסירה והתשלום מסכמים ישירות מי שמבקש ומי שיוצר.</li>
    <li>היוצרים אחראים לעבודה שלהם, למחירים ולמסירה, ולכך שמותר להם להשתמש בתמונות שהם מעלים.</li>
    <li>בהרשמה אתם מרשים לנו להציג באתר, אחרי שנאשר אתכם, את השם, העיר, התחום, הסיפור והתמונות שלכם.</li>
    <li>את הטלפון והמייל שלכם נציג באתר, עם כפתורי וואטסאפ, שיחה ומייל, אחרי שאישרנו אתכם. אפשר לבקש בכל זמן להסתיר או להסיר אותם. מי שרואה אותם באתר יכול להעתיק אותם.</li>
    <li>יוצר שאושר נכנס לאזור שלו באתר בקישור שנשלח למייל. הוא יכול לראות בקשות שנשלחו אליו, להשיב להן${CONFIG.SELLING ? ', ולהוסיף יצירות' : ''}.</li>
    <li>מי ששולח בקשה מסכים שהיא ופרטי הקשר שלו יגיעו ליוצרים שבחר. יוצר שקיבל בקשה רשאי לפנות למי שכתב אותה. אפשר לערוך ולסגור בקשה בכל זמן.</li>
    <li>יצירה: חייבת להיות עבודה שלכם, עם תיאור ומחיר בשקלים כמו שהם באמת, בלי תוכן לא חוקי או מסוכן. אנחנו יכולים להסתיר או להסיר יצירה בכל זמן, גם אחרי שהיא פורסמה. הזכויות ביצירה ובתמונות נשארות אצלכם.</li>
    <li>נכון להיום, את המחיר והמסירה של יצירה מסכמים ישירות היוצר ומי שמעוניין בה.</li>
    <li>אנחנו יכולים לאשר פרופיל, לדחות אותו או להסיר אותו.</li>
    <li>אסור להעלות תוכן שאינו שלכם, או תוכן פוגעני.</li>
    <li>אפשר לבקש בכל זמן למחוק את הפרופיל, יצירה או בקשה. כתבו לנו.</li>
    <li>הטלפון והמייל שלכם מוצגים באתר אחרי שאישרנו אתכם. אפשר לבקש בכל זמן להסיר אותם. אנחנו שומרים אותם כמתואר במדיניות הפרטיות.</li>
  </ul>
  <div class="links-col">${mailLink('שאלה על תנאי השימוש בבהזמנה')}</div>
  <p class="small muted">זו גרסה ראשונה, והיא עוד עשויה להשתנות.</p>
  <button type="button" class="btn block" data-act="closesheet">הבנתי</button></div>`;

/* the age counts itself from the month and the year; the full birth date is not written here, this file is public */
const yoavAge = (d = new Date()) => Math.floor((d.getFullYear() * 12 + d.getMonth() - (2003 * 12 + 2)) / 12);
/* one photo at a time: a random one on every opening, never the one that was shown last (this device remembers which) */
const YOAV_PHOTOS = ['יואב צוחק, ומאחוריו שדה ובתי עץ', 'יואב בחולצה שחורה, מול בניין צהוב', 'יואב מחייך בכובע, ברחוב של בתי עץ', 'יואב מהגב, ידיים למעלה, מול שדה ירוק', 'יואב ומאיה מחייכים, עם תיקי גב בהרים', 'יואב ומאיה יד ביד, מול הרים ירוקים'];
let yoavLast = -1;
function yoavPhoto() {
  let last = yoavLast;
  try { const n = parseInt(localStorage.getItem('behazmana.yoav'), 10); if (n >= 0 && n < YOAV_PHOTOS.length) last = n; } catch (e) { /* no storage: the variable is enough until the page reloads */ }
  const left = YOAV_PHOTOS.map((_, i) => i).filter(i => i !== last), i = left[Math.floor(Math.random() * left.length)];
  yoavLast = i; try { localStorage.setItem('behazmana.yoav', String(i)); } catch (e) { /* same */ }
  const src = `{{UP}}img/about/yoav-${i + 1}`;
  return `<img src="${src}-880.jpg" srcset="${src}-480.jpg 480w, ${src}-880.jpg 880w" sizes="(max-width: 440px) 100vw, 440px" width="880" height="880" alt="${esc(YOAV_PHOTOS[i])}">`;
}
const visionSheet = () => `<div class="sheet-body vision about">
  <h2 class="sec-title">מי אנחנו</h2>
  <div class="ab-top">${yoavPhoto()}<p class="ab-name">אני יואב</p></div>
  <div class="ab-story">
    <p>בן ${yoavAge()}, גדלתי בקריית טבעון. הדבר הראשון שבניתי היה מרית עץ, במקום הישנה שהייתה לנו בבית. מאז אני אוהב לבנות בעץ ובמתכת.</p>
    <p>את בהזמנה הקמתי כשנמאס לי לראות אומנים שעסוקים בשיווק יותר מאשר באומנות.</p>
    <p>היום אני מטייל בעולם כנווד דיגיטלי עם בת זוגי מאיה.</p></div>
  <div class="ab-why">
    <p>יש חפצים שאי אפשר לקנות מוכנים. ארנק עם האותיות של אבא, שולחן שמתאים בדיוק לפינה שלכם, מתנה לאדם שאתם הכי אוהבים.</p>
    <p>כתבו לנו מה תרצו. אנחנו סורקים כל בקשה ומוצאים את היוצרים שהכי מתאימים, ואתם בוחרים למי מהם לשלוח.</p></div>
  <button type="button" class="btn ghost block" data-act="closesheet">סגירה</button></div>`;

