/* ---------- before the opening: the floating note. It opens on every new visit; closing it is remembered only until the visit ends ---------- */
const PL_KEY = 'behazmana.prelaunch.visit';
/* an installed app is rarely closed, it only goes to the back: coming back after more than a few minutes counts as a new entry */
const PL_LEFT = PL_KEY + '.left', PL_AWAY = 5 * 60000;
const plLongAway = () => { try { const t = +sessionStorage.getItem(PL_LEFT) || 0; return t > 0 && Date.now() - t > PL_AWAY; } catch (e) { return false; } };
/* the owner's device: once closed, the card stays closed there for good, and opens only from a tap on the strip */
const PL_MINE = PL_KEY + '.owner';
const plMineShut = () => { try { return ownerDevice() && localStorage.getItem(PL_MINE) === 'closed'; } catch (e) { return false; } };
const PRE = { open: (() => { if (plMineShut()) return false; try { return sessionStorage.getItem(PL_KEY) !== 'closed' || plLongAway(); } catch (e) { return true; } })(), sig: '' };
const plLeft = () => { try { sessionStorage.setItem(PL_LEFT, String(Date.now())); } catch (e) { /* private mode */ } };
const plBack = () => { if (!PRE.open && plLongAway() && !plMineShut()) { PRE.open = true; try { sessionStorage.removeItem(PL_KEY); } catch (e) { /* private mode */ } plDraw(); } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') plLeft(); else plBack(); });
window.addEventListener('pagehide', plLeft);
window.addEventListener('pageshow', e => { if (e.persisted) plBack(); });
//@@live
const PL_OFF = ['radmin'];   /* the owner's screen. The printable page and open sheets are handled in the styles */
//@@beta
const PL_OFF = ['radmin', 'auth', 'join'];   /* the owner's screen. The printable page and open sheets are handled in the styles */
//@@end
const plSave = () => { try { PRE.open ? sessionStorage.removeItem(PL_KEY) : sessionStorage.setItem(PL_KEY, 'closed'); if (ownerDevice() && !PRE.open) localStorage.setItem(PL_MINE, 'closed'); } catch (e) { /* private mode: it just opens again */ } };
const plOpen = () => PRE.open;
function plHTML() {
  const pages = [[CONFIG.SOCIAL.instagram, 'אינסטגרם', 'באינסטגרם', UI.s_ig], [CONFIG.SOCIAL.facebook, 'פייסבוק', 'בפייסבוק', UI.s_fb]].filter(x => /^https:\/\//.test(x[0] || ''));
  const nets = pages.map(([url, name, at, icon]) => `<a class="pl-btn" href="${esc(url)}" ${OUT}>${svg(icon)}<span>${pages.length > 1 ? 'לעקוב אחרינו ' + at : 'לעקוב אחרינו ' + at}</span></a>`).join('');
  const strip = open => `<button type="button" class="pl-strip" data-pl="open" aria-expanded="${open}"${open ? ' tabindex="-1" aria-hidden="true"' : ''}>עוד תופרים את הקצוות</button>`;
  return plOpen() ? strip(true) + `<div class="pl-wrap"><div class="pl-card"><div class="pl-head"><h2>איזה כיף שבאתם</h2><button type="button" class="pl-x" data-pl="close" aria-label="לסגור את ההודעה">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div>
    <p>לקונים עוד לא פתחנו, אבל ממש בא לנו. מכירים ידיים טובות? שלחו להן, וככה נפתח מהר יותר.</p>
    <div class="pl-btns">${JOINED || AU.maker || cur().s === 'join' || cur().s === 'joined' ? '' : `<button type="button" class="pl-btn" data-act="join">${svg(UI.user)}<span>יוצרים? בואו להירשם</span></button>`}
      <a class="pl-btn" href="${WA_GROUP}" ${OUT}>${svg(WA_MARK)}<span>לקבוצת וואטסאפ ליוצרים</span></a>
      ${nets}</div></div></div>` : strip(false);
}
function plDraw() {
  const el = document.getElementById('prelaunch'); if (!el) return;
  if (PRE.scr !== cur().s) { PRE.scr = cur().s; document.body.classList.remove('pl-typed'); if (cur().s === 'join') PRE.open = false; }
  const show = !!CONFIG.PRELAUNCH && !PL_OFF.includes(cur().s);
  el.hidden = !show; el.classList.toggle('strip', show); el.classList.toggle('open', show && plOpen()); document.body.classList.toggle('pl-striped', show); document.body.classList.toggle('pl-carded', show && plOpen()); flowGo();
  if (!show) return;
  const html = plHTML(); if (html === PRE.sig) return;
  el.innerHTML = PRE.sig = html;
}
function preToggle(open, now) {
  const el = document.getElementById('prelaunch');
  if (!open && PRE.open && !now && !el.classList.contains('closing') && !matchMedia('(prefers-reduced-motion: reduce)').matches) { el.classList.add('closing'); setTimeout(() => { el.classList.remove('closing'); preToggle(false, true); }, 170); return; }
  PRE.open = open; plSave(); plDraw(); const b = document.querySelector(open ? '#prelaunch .pl-x' : '#prelaunch .pl-strip'); if (b) b.focus({ preventScroll: true }); }
document.getElementById('prelaunch').addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (!b) return; preToggle(b.dataset.pl === 'open'); });
document.getElementById('prelaunch').addEventListener('keydown', e => { if (e.key === 'Escape' && PRE.open) preToggle(false); });
/* someone who started filling in the page is not met by the card again on that screen: leaving a field must not bring it back under the finger */
document.getElementById('view').addEventListener('focusin', e => { if (e.target.matches('input, textarea, select')) document.body.classList.add('pl-typed'); });
function paint(scroll, top) {
  if (WAITING() && !WAIT_OK.includes(cur().s)) { S.stack = [{ s: 'wait' }]; BH = 0; replaceH(); }
  const c = cur(), view = document.getElementById('view');
  view.innerHTML = SCREENS[c.s](c);
  screenHooks(c);
  document.documentElement.classList.toggle('mapon', c.s === 'map');
//@@live
  const noNav = c.s === 'map' || c.s === 'mpage' || c.s === 'join' || c.s === 'joined' || WAITING() || c.s === 'achat' || (c.s === 'radmin' && pvAllowed());
//@@beta
  const noNav = c.s === 'map' || c.s === 'mpage' || c.s === 'auth' || c.s === 'join' || c.s === 'joined' || WAITING() || c.s === 'achat' || (c.s === 'radmin' && pvAllowed());
//@@end
  document.body.classList.toggle('no-nav', noNav);
  document.body.classList.toggle('mp', c.s === 'mpage');
  mpTitle(c);
//@@live
  document.body.classList.toggle('gallery', c.s === 'shop' || c.s === 'liked');
//@@beta
  document.body.classList.toggle('gallery', c.s === 'shop' || c.s === 'liked' || c.s === 'coll');
//@@end
  drawNav(noNav, navOn());
  drawAskBar(c);
  plDraw();
  if (scroll) { window.scrollTo(0, top || 0); STRIP_Y = window.scrollY; stripsAway(false); if (BOOTED && !(c.s === 'search' && c.focus)) view.focus({ preventScroll: true }); }
  if (c.s === 'search' && c.focus) { delete c.focus; const i = document.getElementById('sq'); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); } }
  motionFor(c);
  revealCards(view);
}
/* fwd / back: fade plus a small slide in the reading direction; fade: gated join, thank-you, replaced screens; tab: switching tabs */
function render(scroll) {
//@@beta
  if (cur().s === 'radmin' && !(window.__bzBeta && __bzBeta.adminPreview)) { location.replace('../#admin'); return; }   /* beta: the admin is on the live site */
//@@end
  if (PV !== 'admin' && cur().s === 'radmin') pvRestore();
//@@beta
  mkGate();
  if (cur().s === 'auth' && cur().m !== 'ask' && AD.session) { S.stack = [{ s: 'home' }]; BH = 1; replaceH(); }   /* the back button, after signing in: nothing to do there any more */
//@@end
  pvBar();
  const key = JSON.stringify(S.stack), c = cur(), on = navOn();
  const changed = !!scroll && BOOTED && !!RENDERED && key !== RENDERED;
  let dir = '';
  if (changed) dir = c.s === 'joined' || c.s === 'sent' || c.s === 'mpage' || (c.s === 'join' && c.gate) ? 'fade' : on !== PON ? 'tab' : S.stack.length > PL ? 'fwd' : S.stack.length < PL ? 'back' : 'fade';
  if (RENDERED) SCROLLS[RENDERED] = window.scrollY;
  const top = dir === 'back' || (dir === 'tab' && ['home', 'shop', 'makers', 'mine'].includes(c.s)) ? SCROLLS[key] : 0;
  RENDERED = key; PL = S.stack.length; PON = on;
  if (!dir || RM.matches || document.hidden) { paint(scroll, top); return; }
  if (dir !== 'tab' && document.startViewTransition) {
    root.dataset.vt = dir;
    const t = document.startViewTransition(() => paint(scroll, top));
    t.ready.catch(() => { /* a newer navigation skipped this transition: not an error */ });
    t.finished.catch(() => { }).finally(() => { delete root.dataset.vt; });
    return;
  }
  paint(scroll, top);
  const view = document.getElementById('view'), x = dir === 'fwd' ? -24 : dir === 'back' ? 24 : 0;
  if (view.animate) view.animate(x ? [{ opacity: .4, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'translateX(0)' }] : [{ opacity: .4 }, { opacity: 1 }],
    { duration: x ? 260 : 200, easing: 'cubic-bezier(.16, 1, .3, 1)' });
}

/* makers fade-rise 8px once as they come into view, 40 ms apart (at most 6 per batch). They are visible unless this code hides them,
   and if the observer never answers they are shown after a moment. Search results are not animated (they change as you type). */
const SEEN = new Set();
let IO = null;
function revealCards(view) {
  if (IO) { IO.disconnect(); IO = null; }
  if (RM.matches || !('IntersectionObserver' in window)) return;
  const idOf = r => { const b = r.querySelector('[data-v]'); return b ? b.dataset.v : ''; };
  const rows = [...view.querySelectorAll('.mrow')].filter(r => !SEEN.has(idOf(r)));
  if (!rows.length) return;
  let answered = false;
  const show = (r, i) => { SEEN.add(idOf(r)); r.style.transitionDelay = `${Math.min(i, 5) * 40}ms`; r.classList.remove('rv'); setTimeout(() => { r.style.transitionDelay = ''; }, 800); };
  try {
    IO = new IntersectionObserver(es => {
      answered = true;
      es.filter(e => e.isIntersecting).sort((a, b) => (a.target.compareDocumentPosition(b.target) & 4 ? -1 : 1)).forEach((e, i) => { IO.unobserve(e.target); show(e.target, i); });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    rows.forEach(r => { r.classList.add('rv'); IO.observe(r); });
    setTimeout(() => { if (!answered) rows.forEach(r => r.classList.remove('rv')); }, 1200);
  } catch (e) { rows.forEach(r => r.classList.remove('rv')); }
}

const ACT = {
  sccheck: () => scRun(), thrun: () => thumbsRun(), thcheck: () => thumbsCheck(),
  pvmode: v => { if (IS_BETA && v === 'admin') { document.querySelector('.beta-back').click(); return; } if (v !== 'admin' && toBeta('pv', v)) return; pvSwitch(v); },
  pvfold: () => pvFold(),
  reach: v => { const m = makerById(v); if (!m) return; REACH_ID = m.id;
    const row = (href, label, icon, out) => `<a class="btn ghost block" href="${esc(href)}" ${out ? OUT : ''}>${svg(icon)}<span>${label}</span></a>`;
    openSheet(`<div class="sheet-body"><h2 class="sec-title">צור קשר עם ${esc(firstName(m))}</h2><div class="reach">${m.contact ? row(waHref(m), 'וואטסאפ', UI.wa, true) + row(m.contact.tel, 'שיחת טלפון', UI.phone) : ''}${m.email ? row(mailHref(m), 'מייל', UI.mail) : ''}</div></div>`, 'צור קשר'); },
  wszoom: (v, t) => { const m = makerById(v) || (AU.maker && AU.maker.id === v ? AU.maker : null); const w = m && wsAll(m).find(x => x.i === t.dataset.w); if (w) openViewer(m, +t.dataset.k || 0, w.ph); },
  workshop: (v, t) => go('workshop', { id: v, w: t.dataset.k }),
  wsmaker: v => { const p = S.stack[S.stack.length - 2]; if (p && p.s === 'rmaker' && p.id === v) back(); else go('rmaker', { id: v }); },
  wscal: (v, t) => { const x = wsOf({ s: 'workshop', id: v, w: t.dataset.k }); WC.d = x ? wsAllDays(x.w) : []; if (!WC.d.length) return; const f = wsWhen(WC.d[0]); WC.y = f.getFullYear(); WC.m = f.getMonth(); openSheet(`<div class="sheet-body"><h2 class="sec-title">${esc(wsName(x.w))}</h2><div class="wcal" id="wcal">${wcHTML()}</div></div>`, 'המועדים בלוח שנה'); },
  wcstep: v => { const x = new Date(WC.y, WC.m + +v, 1), box = document.getElementById('wcal'); WC.y = x.getFullYear(); WC.m = x.getMonth(); if (!box) return; box.innerHTML = wcHTML(); const b = box.querySelector(`[data-v="${v}"]:not(:disabled)`) || box.querySelector('.round:not(:disabled)'); if (b) b.focus({ preventScroll: true }); },
  wsshare: async (v, t) => { const x = wsOf({ s: 'workshop', id: v, w: t.dataset.k }); if (!x) return; const url = wsLink(v, x.w.i);
    try { if (navigator.share) await navigator.share({ title: `${wsName(x.w)}, אצל ${x.m.name}`, url }); else { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } } catch (e) { /* the person closed the share sheet */ } },
  wsedit: (v, t) => { const m = AU.maker, i = t.dataset.k || ''; if (!m) return; epKeep(); const keep = weTouched() && WE.i === i && WE.m === m.id; if (keep) WE.back = true; else weStart(i); EP.ws = WE.ph; EP.busy = false; go('wsedit'); if (keep) toast('חזרנו למה שהתחלתם'); },
  wsfresh: () => { weStart(WE.i); EP.ws = WE.ph; render(); toast('השינויים בוטלו'); },
  wsoff: v => { if (!WE.d.includes(v)) return; WE.off = v; openSheet(`<div class="sheet-body" id="we-off">${weOffHTML(v)}</div>`, 'ביטול שבוע'); },
  wsofft: y => { const i = WE.d.indexOf(WE.off), box = document.getElementById('we-off'); if (i < 0 || !box) return; const [k, ...off] = WE.off.split('!'), l = off.includes(y) ? off.filter(x => x !== y) : [...off, y].sort();
    WE.off = [k, ...l].join('!'); WE.d = WE.d.map((x, j) => j === i ? WE.off : x); box.innerHTML = weOffHTML(WE.off); const b = box.querySelector(`[data-v="${y}"]`); if (b) b.focus({ preventScroll: true }); const h = document.getElementById('we-dates'); if (h) h.innerHTML = weDates(); },
  wsdadd: () => { if (wsNext(WE).length >= WS_DATES) { toast(`אפשר עד ${WS_DATES} שורות של מועדים.`); return; } const n = new Date(), l = wsNext(WE), last = l.length ? l[l.length - 1].split('!')[0].split('/')[0] : '', t = last.slice(11, 16), box = document.getElementById('we-l'), dur = wsMinutes(box && box.value), e = last.slice(17, 22) || wsEnd(t, dur); Object.assign(WP, { wk: false, y: n.getFullYear(), m: n.getMonth(), on: new Set(), n: 1, t, e, auto: !e || e === wsEnd(t, dur), dur, say: '' }); openSheet(`<div class="sheet-body"><h2 class="sec-title">מתי הסדנה?</h2><div class="wp" id="wp">${wpHTML()}</div></div>`, 'בחירת תאריכים'); },
  wpmode: v => { WP.wk = !!v; WP.say = ''; if (WP.wk) WP.on = new Set([...WP.on].sort().slice(0, 1)); wpDraw(`[data-act="wpmode"][data-v="${v}"]`); },
  wpstep: v => { const x = new Date(WP.y, WP.m + +v, 1); WP.y = x.getFullYear(); WP.m = x.getMonth(); wpDraw(`[data-act="wpstep"][data-v="${v}"]`); },
  wpday: v => { WP.say = ''; const had = WP.on.has(v); if (WP.wk) WP.on = new Set(had ? [] : [v]); else if (had) WP.on.delete(v); else WP.on.add(v); wpDraw(`[data-act="wpday"][data-v="${v}"]`); },
  wpmon: v => { WP.n = +v; wpDraw(`[data-act="wpmon"][data-v="${v}"]`); },
  wpadd: () => { const l = wpList(), say = t => { WP.say = t; wpDraw('[data-act="wpadd"]'); }, now = new Date(), have = wsNext(WE); if (!l.length) return say(WP.wk ? 'עוד לא נבחר יום. לחצו על יום בלוח.' : 'עוד לא נבחר תאריך. לחצו על יום בלוח.');
    if (WP.e && !WP.t) return say('כתבו גם את שעת ההתחלה.'); if (WP.e && WP.e <= WP.t) return say('שעת הסוף צריכה להיות אחרי שעת ההתחלה.');
    if (l.some(d => wsWhen(d.split('/')[0]) <= now)) return say('השעה הזאת כבר עברה היום. שנו את השעה או את היום.');
    const add = l.filter(d => !have.some(x => x.split('!')[0] === d)); if (have.length + add.length > WS_DATES) return say(`אפשר עד ${WS_DATES} שורות של מועדים. נשאר מקום ל־${WS_DATES - have.length}.`);
    WE.d = wsDates([...have, ...add]); const b = document.getElementById('we-dates'); if (b) b.innerHTML = weDates(); closeSheet(); },
  wsdrm: v => { WE.d = WE.d.filter(x => x !== v); const b = document.getElementById('we-dates'); if (b) b.innerHTML = weDates(); const i = document.getElementById('we-add'); if (i) i.focus({ preventScroll: true }); },
  wsdel: () => openSheet(confirmSheet('למחוק את הסדנה?', 'היא תרד מהדף שלכם, עם התמונות והמועדים שלה.', 'wsdelyes', '1', 'כן, למחוק'), 'מחיקת הסדנה'),
  wsdelyes: async (v, t) => { if (t) t.disabled = true; const list = wsAll(AU.maker).filter(x => x.i !== WE.i), e = await wsStore(list, AU.maker.workshops && list.length > 0); if (e) { if (t) t.disabled = false; toast(e); return; } WE.on = false; const p = S.stack[S.stack.length - 2]; closeSheetThen(() => { if (p && p.s === 'workshop' && p.w === WE.i && HN > 1) history.go(-2); else back(); toast('הסדנה נמחקה'); }); },
  pzoom: (v, t) => { const m = makerById(v), el = t || document.activeElement; if (m) openViewer(m, +(el && el.dataset.k) || 0); },
  vstep: v => viewerStep(+v),
  back, tab: v => { if (!toBeta('tab', v)) tab(v); },
  rmaker: (v, t) => { const from = (DPO && t && t.dataset.post) || '', to = from ? { id: v, from } : { id: v }; if (from) trackPost(v, from, 'profile'); if (DPO) { dpClose(true); setTimeout(() => go('rmaker', to), 80); } else go('rmaker', to); },
  share: v => { const m = makerById(v) || (AU.maker && AU.maker.id === v ? AU.maker : null); if (m) { openSheet(shareSheet(m), 'שיתוף הפרופיל'); qrPrepare(makerLink(m.id)); } },
  invitesend: () => {
    if (!navigator.share) { copyInvite(); return; }
    const failed = e => { if (!e || e.name !== 'AbortError') copyInvite(); };   /* closing the share sheet is not a failure */
    try { const p = navigator.share({ title: 'בהזמנה', text: INVITE_MSG, url: inviteLink() }); if (p && p.catch) p.catch(failed); } catch (e) { failed(e); }
  },
  sharecopy: v => { const u = makerLink(v), done = () => toast('הקישור הועתק'), show = () => { const i = document.getElementById('share-url'); if (i) { i.hidden = false; i.select(); } toast('סמנו והעתיקו את הקישור'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, show); else show(); },
  qrsend: v => qrSend(makerById(v) || AU.maker, v),
  shareqr: v => { const m = REAL.list.find(x => x.id === v) || AU.maker; qrDownload(makerLink(v), `behazmana-${(m && m.name ? m.name : 'maker').replace(/[^\w\u0590-\u05ff-]+/g, '-').slice(0, 30)}.png`); },
  join: () => { clearPhotos(); go('join'); },
  seesite: () => { S.stack = [{ s: 'home' }]; HN = 0; BH = 1; replaceH(location.pathname + location.search); render(true); },
  /* search opens fresh (empty, with the keyboard up); coming back to it keeps the words and the results */
//@@live
  search: () => { S.sq = ''; if (shopOf('all').st === 'idle') loadShop('all'); go('search', { focus: true }); searchSweep(); },
  sqclear: () => { const i = document.getElementById('sq'); clearTimeout(sqT); S.sq = ''; if (i) { i.value = ''; i.focus({ preventScroll: true }); } document.querySelector('.sq-clear').hidden = true; runSearch(); },
//@@beta
  search: () => { S.sq = ''; S.sqd = null; S.sqc = ''; S.sqt = null; if (shopOf('all').st === 'idle') loadShop('all'); go('search', { focus: true }); searchSweep(); },
  sqcraft: v => { S.sqd = null; S.sqc = v; runSearch(); window.scrollTo(0, 0); const x = document.querySelector('.sq-on .sq-x'); if (x) x.focus({ preventScroll: true }); },
  sqcoff: () => { S.sqd = null; S.sqc = ''; runSearch(); const i = document.getElementById('sq'); if (i) i.focus({ preventScroll: true }); },
  sqtry: v => sqSet(v),
  sqrecent: v => { const q = sqRecent()[+v]; if (q) sqSet(q); },
  sqforget: v => { const a = sqRecent(); a.splice(+v, 1); sqKeep(a); runSearch(); const b = document.querySelectorAll('.sq-rec .sq-x')[Math.min(+v, a.length - 1)] || document.getElementById('sq'); if (b) b.focus({ preventScroll: true }); },
  sqrclear: () => { sqKeep([]); runSearch(); const i = document.getElementById('sq'); if (i) i.focus({ preventScroll: true }); },
  sqclear: () => { const i = document.getElementById('sq'); clearTimeout(sqT); S.sqd = null; S.sq = ''; if (i) { i.value = ''; i.focus({ preventScroll: true }); } document.querySelector('.sq-clear').hidden = true; runSearch(); },
//@@end
  joinclear: () => { jdDrop(); clearPhotos(); S.stack = S.stack.map(x => ({ ...x })); render(true); const i = document.getElementById('j-name'); if (i) i.focus(); },
//@@live
  draftclear: () => { clearTimeout(PD_T); const f = document.querySelector('#view form[data-form="post"]'); if (f) f.dataset.form = 'sent'; pdDrop(); PICK.ids.clear(); PICK.more = false; PICK.fold = false; PICK.q = ''; PICK.done = ''; S.stack[S.stack.length - 1] = { s: 'post' }; replaceH(); render(true); window.scrollTo(0, 0); },
//@@beta
  draftclear: () => { clearTimeout(PD_T); RF.post = []; const f = document.querySelector('#view form[data-form="post"]'); if (f) f.dataset.form = 'sent'; pdDrop(); PICK.ids.clear(); PICK.more = false; PICK.fold = false; PICK.q = ''; PICK.done = ''; S.stack[S.stack.length - 1] = { s: 'post' }; replaceH(); render(true); window.scrollTo(0, 0); },
//@@end
  askfor: () => { const q = S.sq.trim(); go('post', { title: q.slice(0, 120), hint: craftOf(q) }); },
  ask: (v, t) => { const m = t && t.dataset.m; if (m && REAL.list.some(x => x.id === m && !x.wsOnly)) PICK.ids = new Set([m]); go('post', { hint: Object.prototype.hasOwnProperty.call(CRAFTS, v) ? v : undefined }); },
  pickfold: () => { PICK.fold = !PICK.fold; drawPick(); },
  pickpeek: v => { const f = document.querySelector('#view form[data-form="post"]'), x = f && pickState(f), m = REAL.list.find(y => y.id === v); if (x && m) openSheet(peekHTML(m, x), m.name); },
  peekbig: (v, t) => { const b = t.closest('button'), on = b.getAttribute('aria-pressed') !== 'true', img = b.querySelector('img'); b.setAttribute('aria-pressed', String(on)); if (on && img.dataset.full) { img.src = img.dataset.full; img.removeAttribute('data-full'); } if (on) b.scrollIntoView({ block: 'nearest' }); },
  peekpick: v => { const f = document.querySelector('#view form[data-form="post"]'), x = f && pickState(f); if (!x) return; const on = new Set(x.chosen.map(r => r.m.id)); if (on.has(v)) on.delete(v); else if (on.size < PICK_MAX) on.add(v); PICK.ids = on; PICK.done = x.sig; closeSheet(); drawPick(); },
  pickmore: () => { PICK.more = !PICK.more; drawPick(); },
  pickretry: async () => { const c = cur(), x = c.s === 'sent' && c.to; if (!x || x.ok || !x.token) return; const r = await dbq(s => s.rpc('send_request', { p_token: x.token, p_makers: x.ids })); if (!r.error && Number(r.data) > 0) { x.ok = true; replaceH(); render(); toast('הבקשה נשלחה'); } else toast('לא נשלח. נסו שוב בעוד כמה דקות'); },
  mcraft: v => { S.mcraft = v; render(); },
  closesheet: () => closeSheet(),
  jvresend: () => jvSend(),
//@@beta
  mailcopy: v => { const done = () => toast('הקוד הועתק'), hand = () => { const c = document.getElementById('mc-code'), r = document.createRange(); if (!c) return; r.selectNodeContents(c); const g = getSelection(); g.removeAllRanges(); g.addRange(r); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* by hand */ } if (ok) done(); else toast('הקוד מסומן. לחצו עליו לחיצה ארוכה והעתיקו'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, hand); else hand(); },
  emfix: (v, t) => { const i = document.getElementById(v); if (!i) return; i.value = t.dataset.s; EM.n++; emNote(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); i.focus({ preventScroll: true }); },
//@@end
  google: v => googleStart(v),
  brgo: v => { const el = v && document.getElementById(v); if (!el) return; el.scrollIntoView({ block: 'start', behavior: RM.matches ? 'auto' : 'smooth' }); el.tabIndex = -1; el.focus({ preventScroll: true }); },
  privacy: () => openSheet(privacySheet(), 'מה אנחנו עושים עם הפרטים שלכם'),
  terms: () => openSheet(termsSheet(), 'תנאי השימוש'),
  vision: () => openSheet(visionSheet(), 'מי אנחנו'),
  jppick: () => { const i = document.getElementById('j-pfile'); if (i) i.click(); },
  jprm: () => { if (JP.portrait) URL.revokeObjectURL(JP.portrait.url); delete JP.portrait; drawPortrait(); const b = document.getElementById('j-portrait'); if (b) b.focus(); },
  jpick: () => { const i = document.getElementById('j-file'); if (i) i.click(); },
  jrm: v => { const p = JP.splice(+v, 1)[0]; if (p) URL.revokeObjectURL(p.url); drawPhotos(); const m = document.getElementById('j-pmsg'); if (m) m.textContent = JP.length ? photoCount() : ''; const b = document.querySelector('#photos .add-photo'); if (b) b.focus(); },
  radlogin: async () => { if (!SB || AD.busy) return; AD.busy = true; AD.msg = ''; redrawAdmin();
    const { error, left } = await askCode(CONFIG.ADMIN_EMAIL.trim(), { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname + '?admin=1' });
    if (left) { AD.busy = false; redrawAdmin(); return; }
    if (error) codeFail(error);
    AD.busy = false; AD.msgErr = !!error; AD.codeSent = !error; AD.msg = error ? (isOff(error) ? NO_NET : botErr(error) ? BOT_MSG : String(error.status || error.code || '') === '429' || /rate.?limit|too many/i.test(String(error.message || '')) ? 'נשלחו כבר כמה מיילים בשעה האחרונה. אפשר לנסות שוב בעוד כשעה, ובקשה אחת בלבד.' : (CONFIG.CODE_LOGIN ? 'הקוד לא נשלח. נסו שוב בעוד דקה.' : 'הקישור לא נשלח. נסו שוב בעוד דקה.')) : (CONFIG.CODE_LOGIN ? 'שלחנו קוד בן 8 ספרות למייל.' : 'שלחנו קישור כניסה למייל. פותחים אותו במכשיר הזה.'); redrawAdmin(); if (!error) setTimeout(() => { const c = document.getElementById('ad-code'); if (c) c.focus(); }, 50); },
  radlogout: async () => { if (SB) await SB.auth.signOut(); AD.session = null; AD.loaded = false; AD.makers = []; AD.requests = []; AD.approved = []; AD.msg = ''; redrawAdmin(); },
  radrefresh: () => { AD.loaded = false; adminLoad(); },
  radmore: v => adminLoad(v === 'm' ? 'm' : 'r'),
  radapprove: async v => { const m = AD.makers.find(x => x.id === v); if (!m) return;
    const { data, error } = await SB.from('makers').update({ status: 'approved' }).eq('id', v).select('id');
    if (error || !data || !data.length) { toast('האישור לא נשמר, נסו שוב'); return; }
    AD.makers = AD.makers.filter(x => x.id !== v); AD.approved.push({ id: v, craft: m.craft, crafts: m.crafts, craft_other: m.craft_other, email: m.email, gives_workshops: m.gives_workshops, workshop_info: m.workshop_info }); redrawAdmin(); toast(`ההרשמה של ${m.name} אושרה, והפרופיל יופיע באתר`); },
  radreject: v => { const m = AD.makers.find(x => x.id === v); if (m) openSheet(radRejectSheet(m), `דחיית ההרשמה של ${m.name}`); },
  copymails: async v => { const r = AD.requests.find(x => x.id === v); if (!r) return; const list = mailtoFor(r).mails.join(', ');
    try { await navigator.clipboard.writeText(list); toast('רשימת המיילים הועתקה. אפשר להדביק אותה בשדה ״עותק מוסתר״'); } catch (e) { toast('ההעתקה לא הצליחה, נסו שוב'); } },
  rroute: async v => { const { data, error } = await SB.from('requests').update({ status: 'routed' }).eq('id', v).select('id');
    if (error || !data || !data.length) { toast('השמירה לא הצליחה, נסו שוב'); return; }
    AD.requests = AD.requests.filter(x => x.id !== v); redrawAdmin(); toast('סימנו שהבקשה הועברה'); }
};
/* ---------- actions added to the site ---------- */
//@@live
const resetMe = () => { chReset(); AU = freshAU(); ME.tab = 'inbox'; loadLocalHearts(); favPaint(); };
//@@beta
const resetMe = () => { chReset(); AU = freshAU(); ME.tab = 'inbox'; loadLocalHearts(); loadLocalCols(); favPaint(); };
//@@end
const confirmSheet = (title, text, yes, v, yesLabel) => `<div class="sheet-body"><h2 class="sec-title">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<div class="row"><button type="button" class="btn ghost block" data-act="closesheet">ביטול</button><button type="button" class="btn block warnbtn" data-act="${yes}" data-v="${esc(v)}">${esc(yesLabel)}</button></div></div>`;
async function rejectListing(f, id) {
  const note = f.querySelector('#lr-note').value.trim(), err = f.querySelector('#lr-err'), l = AD.lpend.find(x => x.id === id);
  if (!note) { err.textContent = 'כתבו הערה קצרה לפני הדחייה.'; err.hidden = false; f.querySelector('#lr-note').focus(); return; }
  const r = await dbq(s => s.from('listings').update({ status: 'rejected', admin_note: note.slice(0, 300) }).eq('id', id).select('id'));
  if (r.error || !r.data || !r.data.length) { err.textContent = r.error ? friendly(r.error) : 'היצירה לא נמצאה.'; err.hidden = false; return; }
  AD.lpend = AD.lpend.filter(x => x.id !== id); closeSheet(true); redrawAdmin(); toast(`היצירה ${l ? '״' + cleanText(l.title, 40) + '״ ' : ''}נדחתה, וההערה נשמרה`);
}
async function rvSet(id, status) {
  const x = AD.rv.find(y => y.id === id); if (!x) return;
  const r = await dbq(s => s.from('reviews').update({ status }).eq('id', id).select('id'));
  if (r.error || !r.data || !r.data.length) { toast('השמירה לא הצליחה, נסו שוב'); return; }
  AD.rv = AD.rv.filter(y => y.id !== id); if (AD.rvN && AD.rvN[x.maker_id]) AD.rvN[x.maker_id]--; delete RV[x.maker_id]; redrawAdmin(); toast('הביקורת הוסרה');
}
const adFind = id => AD.lpend.find(x => x.id === id) || AD.lappr.find(x => x.id === id);
const adDrop = id => { AD.lpend = AD.lpend.filter(x => x.id !== id); AD.lappr = AD.lappr.filter(x => x.id !== id); };
Object.assign(ACT, {
  mtcraft: v => { const i = MT.crafts.indexOf(v); if (i < 0) MT.crafts.push(v); else MT.crafts.splice(i, 1); const b = document.querySelector(`[data-act="mtcraft"][data-v="${v}"]`); if (b) b.setAttribute('aria-pressed', String(i < 0)); drawMatch(); },
  mtfilter: () => {
    const p = document.getElementById('mt-panel'), b = document.getElementById('mt-btn'); if (!p || !b) return;
    MT.open = p.hidden; p.hidden = !MT.open; b.setAttribute('aria-expanded', String(MT.open)); if (!MT.open) { b.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  },
  matchsent: () => { MT.open = false; MT.only = true; MT.sort = 'fit'; MT.dist = 0; MT.stars = 0; go('match'); loadRatings(); },
  settings: () => go('settings'),
  chat: () => { CH.err = ''; go('chat'); }, chretry: () => { CH.st = 'idle'; render(); chCheck(); },
  achat: v => { if (AC.id !== v) AC.draft = ''; Object.assign(AC, { id: v, st: 'loading', d: null, err: '', busy: false }); go('achat', { id: v }); acLoad(); },
  acretry: () => { AC.st = 'loading'; render(); acLoad(); },
  acclose: async (v, t) => { const to = !(AC.d && AC.d.closed); if (t) t.disabled = true; const r = await dbq(s => s.rpc('contact_admin_close', { p_thread: AC.id, p_closed: to })); if (r.error) { if (t) t.disabled = false; toast('לא הצליח. נסו שוב.'); return; } const x = (AD.msgs || []).find(y => y.id === AC.id); if (x) x.closed = to; if (AC.d) AC.d.closed = to; toast(to ? 'השיחה נסגרה' : 'השיחה פתוחה'); if (to) back(); else render(); },
  acdel: () => openSheet(confirmSheet('למחוק את השיחה?', 'היא תימחק אצלכם וגם אצל מי שכתב. אי אפשר להחזיר.', 'acdelyes', '1', 'כן, למחוק'), 'מחיקת השיחה'),
  acdelyes: async (v, t) => { if (t) t.disabled = true; const id = AC.id, r = await dbq(s => s.rpc('contact_admin_delete', { p_thread: id })); if (r.error) { if (t) t.disabled = false; toast('לא נמחקה. נסו שוב.'); return; } AD.msgs = (AD.msgs || []).filter(x => x.id !== id); closeSheetThen(() => { back(); toast('השיחה נמחקה'); }); },
  installadmin: () => { const d = DEFER_INSTALL; if (d && d.prompt) { d.prompt(); DEFER_INSTALL = null; } },
  clearreqs: () => openSheet(confirmSheet('למחוק את הרשימה?', 'הבקשות נשארות אצלנו, אבל כאן כבר לא תוכלו לראות מה קרה איתן.', 'clearreqsyes', '1', 'כן, למחוק'), 'מחיקת הרשימה'),
  clearreqsyes: () => { MYREQ = []; saveMyReq(); MINE = []; if (PV === 'admin') lsSet(MINE_KEY, MINE); closeSheet(true); render(); toast('הרשימה נמחקה'); },
  discshuffle: () => { DISC = null; FEED.shown = PAGE_OF; render(); window.scrollTo(0, 0); },
  fcraft: v => feedPick(v), farea: v => feedSet({ area: v }), fsheet: () => openSheet(feedSheet(), 'סינון'), feedclear: () => feedSet({ crafts: [], ws: false, area: '' }), feedall: () => feedSet({ crafts: [], ws: false, area: '', q: '' }), feedmore: () => feedGrow(FEED.shown + PAGE_OF),
  epsee: v => { epKeep(); go('rmaker', { id: v }); },
  editprofile: () => { const m = AU.maker; if (!m) return; EP.draft = null; EP.m = m; EP.works = m.photos.map(p => ({ path: p })); EP.ws = (m.wsPhotos || []).map(p => ({ path: p })); EP.portrait = m.portrait || ''; EP.portraitUrl = ''; EP.faceWas = null; go('editprofile'); },
  eppick: () => { const i = document.getElementById('ep-pfile'); if (i) i.click(); },
  epwpick: () => { const i = document.getElementById('ep-file'); if (i) i.click(); },
  epprm: () => { EP.portrait = ''; EP.portraitUrl = ''; drawEP(); },
  cropsave: () => cropSave(), cropback: () => { CR.box = [...CROP_ALL]; cropDraw(); document.getElementById('crop-save').focus({ preventScroll: true }); },
  jcrop: v => {   /* v = the place in the list, or p for the person's own photo. orig = the photo before the first crop */
    const me = v === 'p', x = me ? JP.portrait : JP[+v]; if (!x) return;
//@@live
    const put = n => { const i = me ? 0 : JP.indexOf(x); if (me ? JP.portrait !== x : i < 0) return false; URL.revokeObjectURL(x.url); n.url = URL.createObjectURL(n.blob); if (me) { JP.portrait = n; drawPortrait(); } else { JP[i] = n; drawPhotos(); } return true; };
//@@beta
    const put = n => { if (!me) Object.assign(n, { cap: x.cap, note: x.note }); const i = me ? 0 : JP.indexOf(x); if (me ? JP.portrait !== x : i < 0) return false; URL.revokeObjectURL(x.url); n.url = URL.createObjectURL(n.blob); if (me) { JP.portrait = n; drawPortrait(); } else { JP[i] = n; drawPhotos(); } return true; };
//@@end
    const { url, path, smBase, xsBase, ...now } = x;
    openCrop({ blob: (x.orig || x).blob, box: x.box, done: (photo, box) => put({ ...photo, name: x.name, orig: x.orig || now, box }), back: x.orig ? () => put({ ...x.orig }) : null }); },
  epcrop: v => { const x = EP.works[+v]; if (!x) return; const o = x.orig || x; openCrop({ src: o.url || photoURL(o.path), box: x.box, done: async (photo, box) => {
    if (!SB || !AU.maker) return false;
    const { error, path } = await uploadPhoto(BUCKET, `${AU.maker.id}/c-${Math.random().toString(36).slice(2, 9)}${sizeTag(photo)}`, photo);
    const i = EP.works.indexOf(x); if (error || i < 0) return false;
    EP.works[i] = { path, url: URL.createObjectURL(photo.blob), orig: o, box }; setTimeout(drawEP, 60); return true; }, back: x.orig ? () => { const i = EP.works.indexOf(x); if (i >= 0) { EP.works[i] = o; drawEP(); } } : null }); },
  epcolors: () => { const l = document.getElementById('ep-swatches'); if (l) epColors(l.hidden); },
  epfirst: v => { const i = +v; if (i > 0 && i < EP.works.length) { const [x] = EP.works.splice(i, 1); EP.works.unshift(x); drawEP(); } },
  epwrm: v => { EP.works.splice(+v, 1); drawEP(); },
  epwsadd: () => { const i = document.getElementById('ep-wsfile'); if (i) i.click(); },
  epwsrm: v => { EP.ws.splice(+v, 1); drawEPWs(); },
  epwscrop: v => { const x = EP.ws[+v]; if (!x) return; const o = x.orig || x; openCrop({ src: o.url || photoURL(o.path), box: x.box, done: async (photo, box) => {
    if (!SB || !AU.maker) return false;
    const { error, path } = await uploadPhoto(BUCKET, `${AU.maker.id}/w-${Math.random().toString(36).slice(2, 9)}${sizeTag(photo)}`, photo);
    const i = EP.ws.indexOf(x); if (error || i < 0) return false;
    EP.ws[i] = { path, url: URL.createObjectURL(photo.blob), orig: o, box }; setTimeout(drawEPWs, 60); return true; }, back: x.orig ? () => { const i = EP.ws.indexOf(x); if (i >= 0) { EP.ws[i] = o; drawEPWs(); } } : null }); },
  epfcrop: () => {   /* the person's own photo. EP.faceWas = { path: the cropped one, orig: the one before it, box: the frame } */
    const path = EP.portrait, was = EP.faceWas && EP.faceWas.path === path ? EP.faceWas : null, o = was ? was.orig : { path, url: EP.portraitUrl }; if (!path) return;
    const put = (p, u, w) => { if (EP.portrait !== path) return false; EP.portrait = p; EP.portraitUrl = u; EP.faceWas = w; setTimeout(drawEP, 60); return true; };
    openCrop({ src: o.url || photoURL(o.path), box: was && was.box, done: async (photo, box) => {
      if (!SB || !AU.maker) return false;
      const r = await uploadPhoto(BUCKET, `${AU.maker.id}/c-${Math.random().toString(36).slice(2, 9)}${sizeTag(photo)}`, photo);
      return r.error ? false : put(r.path, URL.createObjectURL(photo.blob), { path: r.path, orig: o, box }); }, back: was ? () => put(o.path, o.url, null) : null }); },
  rvkit: v => { const m = (AU.maker && AU.maker.id === v) ? AU.maker : REAL.list.find(x => x.id === v); if (m) { openSheet(reviewKitSheet(m), 'קוד לשיתוף'); qrPrepare(makerLink(m.id)); } },
  rvflyer: v => { const m = (AU.maker && AU.maker.id === v) ? AU.maker : REAL.list.find(x => x.id === v); if (m) showFlyer(m); },
  flclose: () => flClose(),
  fltab: v => { FL.tab = FL_TOOLS.some(x => x[0] === v) ? v : 'design'; flPanel(); flFit(); },
  flpic: v => { const p = flPool(FL.m)[+v]; if (!p) return; const on = FL.ph ? flPics(FL.m) : [], i = on.indexOf(p); if (i < 0 && on.length >= FL_PICS) { flNote(`אפשר עד ${FL_PICS} תמונות בדף. הסירו אחת כדי להוסיף.`); return; } if (i < 0) on.push(p); else on.splice(i, 1); FL.pics = on; FL.ph = true; flSave(); drawFlyer(); },
  flvar: v => { FL.v = v; flSave(); drawFlyer(); },
  flsize: v => { FL.size = v === 'a5' ? 'a5' : 'a4'; flSave(); drawFlyer(); },
  flpos: v => { FL.pos = ['top', 'mid'].includes(v) ? v : 'bot'; if (FL.cur.line) flPut('line', { ...flState('line'), x: 0, y: 0 }); flSave(); drawFlyer(); },
  flopt: v => { if (['ph', 'cap', 'city', 'tel'].includes(v)) FL[v] = !FL[v]; flSave(); drawFlyer(); },
  flshow: v => { if (!FL_NAMES[v] || v === 'qr') return; flPut(v, { ...flState(v), h: !flState(v).h }); flSave(); drawFlyer(); },
  flreset: () => { delete FL.lay[flKey()]; flSave(); drawFlyer(); flNote('הדף חזר לסידור המקורי.'); },
  fldone: () => { flSelect(''); const t = document.querySelector('#flyer .fl-tab[aria-selected="true"]'); if (t) t.focus({ preventScroll: true }); },
  flscale: v => { if (FL.sel && flScale(FL.sel, Math.round((FL.cur[FL.sel].s + (v === '-1' ? -.08 : .08)) * 100) / 100)) { flSave(); flPanel(true); } },
  fledit: () => { FL.edit = true; flPanel(); flFit(); const i = document.querySelector('#flyer .fl-in'); if (i) i.focus({ preventScroll: true }); },
  flhide: v => { if (v === 'qr') return; flPut(v, { ...flState(v), h: true }); flSave(); FL.sel = ''; FL.tab = 'parts'; drawFlyer(); flNote('הוסתר. אפשר להחזיר כאן למטה.'); },
  flback: v => { flPut(v, { x: 0, y: 0, s: 1, h: false }); flSave(); drawFlyer(); },
  flprint: () => { const st = document.getElementById('fl-page-size') || Object.assign(document.createElement('style'), { id: 'fl-page-size' }); st.textContent = `@page{size:${FL.size === 'a5' ? 'A5' : 'A4'};margin:0}`; document.head.appendChild(st); document.documentElement.classList.toggle('fl-a5', FL.size === 'a5'); document.documentElement.classList.add('fl-printing'); setTimeout(() => window.print(), 100); },
  rvwrite: async v => {
    const m = REAL.list.find(x => x.id === v); if (!m) return;
    const go = RV_GO === v, d = await rvKept(v); RV_GO = '';
    rvPhReset(); if (d) RVF = (d.photos || []).map(x => ({ blob: x.blob, url: URL.createObjectURL(x.blob) }));
    openSheet(reviewSheet(m), 'ביקורת');
    const f = document.querySelector('#sheet form[data-form="review"]'); if (!d || !f) return;
    if (d.name) f.elements.name.value = d.name;
    f.elements.body.value = d.body; const st = f.querySelector(`input[name="stars"][value="${d.stars}"]`); if (st) st.checked = true;
    if (!go) return;
    if (RVF.length && RV_PH === null) { delete RV[v]; await loadReviews(v); }   /* back on a fresh page: first learn that this database keeps photos */
    if (f.isConnected) submitReview(f, v);   /* they already pressed publish, before signing in */
  },
  rvup: () => openRegister(),
//@@live
  rvphadd: (v, b) => { const m = document.getElementById('rv-phmenu'); if (!m) return; m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden); },
  rvcam: () => { const i = document.getElementById('rv-cam'); if (i) i.click(); },
//@@end
  rvgal: () => { const i = document.getElementById('rv-gal'); if (i) i.click(); },
  rvphrm: v => { const x = RVF.splice(+v, 1)[0]; if (x) { try { URL.revokeObjectURL(x.url); } catch (e) { /* gone */ } } rvPhDraw(); },
  radrvok: v => rvSet(v, 'approved'),
  radrvno: v => openSheet(confirmSheet('להסיר את הביקורת מהאתר?', 'היא תיעלם מהדף של היוצר.', 'radrvnoyes', v, 'כן, להסיר'), 'הסרת ביקורת'),
  radrvnoyes: v => { closeSheet(true); rvSet(v, 'rejected'); },
  go: v => go(v),
  listing: v => go('listing', { id: v }),
  lretry: v => { delete LFETCH[v]; fetchListing(v); render(); },
  shopmore: () => { loadShop(S.scraft, true); render(); },
  shopretry: () => { SHOP.gone = false; const sh = shopOf(S.scraft); sh.st = 'idle'; loadShop(S.scraft); render(); },
  scraft: v => { S.scraft = v; if (shopOf(v).st === 'idle') loadShop(v); render(); const b = document.querySelector(`.filters [data-v="${v}"]`); if (b) b.focus({ preventScroll: true }); },
//@@live
  signin: () => { rvWantClear(); SI.buyer = false; SI.sent = 0; SI.err = ''; SI.busy = false; clearInterval(SI.t); SI.t = 0; openSheet(signinSheet(), 'כניסה'); const i = document.getElementById('si-email'); if (i) i.focus({ preventScroll: true }); },
//@@beta
  signin: () => { rvWantClear(); authGo('in'); },
//@@end
  signup: () => { rvWantClear(); openRegister(); },
  signupbuyer: () => { rvWantClear(); openSignup(); },
//@@beta
  iammaker: () => { mkSet('maker'); mkGo(); },
  iambuyer: () => { mkSet('buyer'); if (cur().s === 'auth') back(); if (G_BACK) setTimeout(nameAsk, 500); },
  mkbuyer: () => { mkSet('buyer'); ACT.seesite(); toast('אפשר להצטרף כיוצרים בכל זמן, מהדף ״אני״'); },
  mkout: async () => { await ACT.signout(); ACT.seesite(); },
//@@end
  regbuyer: () => openSignup(),
//@@live
  regmaker: () => { rvWantClear(); closeSheet(true); setTimeout(() => ACT.join(), 60); },
//@@beta
  regmaker: () => { rvWantClear(); if (document.getElementById('sheet').hidden) ACT.join(); else closeSheetThen(() => ACT.join()); },
//@@end
  myname: () => { openSheet(nameSheet(false), 'איך לקרוא לכם?'); const i = document.getElementById('mn-name'); if (i) i.focus({ preventScroll: true }); },
//@@live
  regback: () => { SI.buyer = false; SI.sent = 0; SI.err = ''; SI.busy = false; drawSignin(true); const i = document.getElementById('si-email'); if (i) i.focus({ preventScroll: true }); },
  sitoggle: () => { if (!SI.buyer) return openRegister(); SI.buyer = false; SI.err = ''; drawSignin(true); const i = document.getElementById('si-email'); if (i) i.focus({ preventScroll: true }); },
//@@beta
  authwho: () => { const p = S.stack[S.stack.length - 2]; if (p && p.s === 'auth' && p.m === 'who') ACT.back(); else authGo('who', true); },
  sichange: () => { siDrop(); clearInterval(SI.t); SI.t = 0; Object.assign(SI, { sent: 0, err: '', busy: false }); drawSignin(); const i = document.getElementById('si-email'); if (i) { i.focus({ preventScroll: true }); i.select(); } },
  regback: () => { if (!SI.rv) return authGo('in', true); SI.buyer = false; SI.sent = 0; SI.err = ''; SI.busy = false; drawSignin(true); const i = document.getElementById('si-email'); if (i) i.focus({ preventScroll: true }); },
  sitoggle: () => { if (!SI.buyer) return openRegister(); if (!SI.rv) return authGo('in', true); SI.buyer = false; SI.err = ''; drawSignin(true); const i = document.getElementById('si-email'); if (i) i.focus({ preventScroll: true }); },
//@@end
  fav: v => favToggle(v),
  dphoto: v => dpOpen(v), dstory: v => dqOpen(v), dpclose: () => dpClose(),
  dpmore: () => dpMore(), dpmoreclose: () => { const b = DPO && DPO.el.querySelector('#dp-more'); if (b) b.hidden = true; }, dpjump: v => dpJump(v),
//@@live
  wantlike: () => { const x = DPO && DPO.list[DPO.at]; if (!x) return; PICK.ids = new Set([x.m.id]); const to = { title: `משהו בסגנון העבודה של ${x.m.name}`.slice(0, 120), hint: mcrafts(x.m).find(hasCraft), like: x.p }; dpClose(true); setTimeout(() => go('post', to), 80); },
  unlike: () => { const c = document.querySelector('.likeref'); if (c) c.remove(); },
  sharephoto: async () => { const x = DPO && DPO.list[DPO.at]; if (!x) return; const url = `${location.origin}${location.pathname}#photo=${x.p}`;
//@@beta
  refrm: (v, t) => { const f = t.closest('form'), L = rfOf(f), x = L[+v]; if (!x) return; if (x.url) URL.revokeObjectURL(x.url); L.splice(+v, 1); drawRefs(f); pdSoon(f); const b = f.querySelector('[data-act="refdev"]'); if (b) b.focus({ preventScroll: true }); },
  refdev: (v, t) => { const f = t.closest('form'), i = f && f.querySelector('#p-reffile'); if (i) i.click(); },
  refcoll: (v, t) => refPickOpen(t.closest('form')),
  refsel: (v, t) => refPickToggle(v, t),
  refadd: () => refPickDone(),
  psave: () => { const x = DPO && DPO.list[DPO.at]; if (x) saveSheet(plKey(x.m.id, x.p)); },
  colput: v => colPut(v),
  colnew: () => saveSheet(null),
  opencoll: v => go('coll', { id: v }),
  colrename: v => colRenameSheet(v),
  coldel: v => colDelSheet(v),
  coldelok: v => colDel(v),
  sharephoto: async () => { const x = DPO && DPO.list[DPO.at]; if (!x) return; const url = `${window.__bzBeta.live}#photo=${x.p}`;
//@@end
    try { if (navigator.share) await navigator.share({ title: `עבודה של ${x.m.name} בבהזמנה`, url }); else { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } } catch (e) { /* the person closed the share sheet */ } },
  dpinfo: (v, b) => { const p = b.closest('.dopen').querySelector('.dinfo'); p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); },
  plike: v => plToggle(v),
//@@live
  buyeracct: v => { SI.sent = 0; SI.err = ''; SI.busy = false; SI.email = v; clearInterval(SI.t); SI.t = 0; openSheet(signinSheet(), 'כניסה'); sendLink(v); },
//@@beta
  buyeracct: v => { rvWantClear(); authGo('in'); SI.email = v; sendLink(v); },
//@@end
  siresend: () => { if (Date.now() - SI.sent >= RESEND_MS) sendLink(SI.email); },
  signout: async () => { try { if (SB) await SB.auth.signOut(); } catch (e) { /* the local session goes either way */ } AD.session = null; AD.loaded = false; resetMe(); if (cur().s === 'mebuyer' || cur().s === 'memaker') tab('mine'); else render(); toast('התנתקתם'); },
  meretry: () => loadMe(true),
  toadmin: () => { location.hash = '#admin'; },
  capedit: v => capSheet(+v),
  mtab: v => { ME.tab = v; if (v === 'posts' && PV === 'admin') { LKC.st = 'idle'; PST.st = 'idle'; } if (v === 'listings' && AU.my.st === 'idle') loadMyListings(); if (v === 'inbox' && AU.inbox.st === 'idle') loadInbox(); if (cur().s === 'lthanks') { S.stack = [{ s: 'home' }, { s: 'mine' }, { s: 'memaker' }]; replaceH(); } /* from the thank-you page the button goes to the list */ render();const b = document.getElementById('mt-' + v); if (b) b.focus({ preventScroll: true }); },
  ibopen: v => { const ib = AU.inbox, it = ib.list.find(x => x.route === v); if (!it) return; ib.open = ib.open === v ? '' : v; it.err = '';
    if (ib.open && it.rs === 'sent' && it.rstatus !== 'closed' && !ib.seenSet.has(v)) { ib.seenSet.add(v); patchRoute(it, { status: 'seen' }, 'sent').then(r => { if (r.ok) meRedraw(); }); }
    meRedraw(); const b = document.querySelector(`.rq-head[data-v="${CSS.escape(v)}"]`); if (b) b.focus({ preventScroll: true }); },
  ibthink: v => routeAct(v, { status: 'thinking' }),
  iboffer: v => { const it = AU.inbox.list.find(x => x.route === v); if (it) openSheet(offerSheet(it), 'להציע'); },
  ibdecline: v => openSheet(confirmSheet('לסמן שזה לא מתאים?', 'אפשר להציע גם אחר כך.', 'ibdeclineyes', v, 'כן, לא מתאים'), 'לסמן שזה לא מתאים'),
  ibdeclineyes: v => { closeSheet(true); routeAct(v, { status: 'declined' }); },
  ibretry: () => loadInbox(), ibmore: () => { loadInbox(true); meRedraw(); },
  mladd: () => { clearListingForm(true); LF.active = true; go('lform', {}); },
  mledit: v => { const l = AU.my.list.find(x => x.id === v); if (!l) return; clearListingForm(true); LF.active = true; l.photos.forEach(p => LP.push({ existing: true, path: p, url: photoURL(p, LB), name: '', type: '' })); go('lform', { id: v }); },
  mlsold: async v => { const l = AU.my.list.find(x => x.id === v); if (!l) return;
    if (PV !== 'admin') { l.sold = !l.sold; meRedraw(); toast('תצוגה בלבד: השינוי רק על המסך שלך'); return; }
    const r = await dbq(s => s.from('listings').update({ availability: l.sold ? 'available' : 'sold' }).eq('id', v).select('id'));
    if (r.error) toast(friendly(r.error)); else if (!r.data || !r.data.length) toast('היצירה לא נמצאה'); else { l.sold = !l.sold; meRedraw(); toast(l.sold ? 'סימנו שהיצירה נמכרה' : 'היצירה זמינה שוב'); } },
  mldel: v => { const l = AU.my.list.find(x => x.id === v); if (l) openSheet(confirmSheet(`למחוק את ״${cleanText(l.title, 40)}״?`, 'היצירה והתמונות שלה יימחקו. אי אפשר להחזיר.', 'mldelyes', v, 'כן, למחוק'), 'מחיקת יצירה'); },
  mldelyes: async v => { const l = AU.my.list.find(x => x.id === v); if (!l) return; closeSheet(true);
    if (PV !== 'admin') { PV_MINE = (PV_MINE || []).filter(x => x.id !== v); AU.my.list = PV_MINE; meRedraw(); toast('תצוגה בלבד: נמחק רק מהמסך שלך'); return; }
    const r = await dbq(s => s.from('listings').delete().eq('id', v).select('id'));
    if (r.error) { toast(friendly(r.error)); return; }
    if (!r.data || !r.data.length) { toast('היצירה לא נמצאה'); } else { toast('היצירה נמחקה'); if (l.photos.length && SB) { try { SB.storage.from(LB).remove(bothFiles(l.photos)).catch(() => {}); } catch (e) { /* orphans only */ } } }
    AU.my.list = AU.my.list.filter(x => x.id !== v); meRedraw(); },
  mlretry: () => loadMyListings(), mlmore: () => { loadMyListings(true); meRedraw(); },
  lfconfirm: () => { closeSheet(true); const f = document.querySelector('form[data-form="listing"]'); if (f && LF.pending) saveListing(f, LF.pending); },
  lpick: () => { const i = document.getElementById('l-file'); if (i) i.click(); },
  lrm: v => { const p = LP.splice(+v, 1)[0]; if (p && !p.existing) URL.revokeObjectURL(p.url); drawLP(); const m = document.getElementById('l-pmsg'); if (m) m.textContent = photoCount(LP, MAX_LP); const b = document.querySelector('#l-photos .add-photo'); if (b) b.focus(); },
  myreq: v => { const o = RQ[v]; if (o) o.saved = false; go('myreq', { token: v }); loadReq(v); },
  rqrefresh: () => { const t = cur().token; if (t) loadReq(t); },
  rqremove: v => { MYREQ = MYREQ.filter(x => x.token !== v); saveMyReq(); delete RQ[v]; back(); toast('הבקשה הוסרה מהרשימה'); },
  rqclose: () => openSheet(confirmSheet('לסגור את הבקשה?', 'יוצרים לא יוכלו להשיב, ופרטי הקשר שלכם יוסתרו מהם. אי אפשר לפתוח שוב.', 'rqcloseyes', cur().token, 'כן, לסגור'), 'לסגור את הבקשה'),
  rqcloseyes: async v => { closeSheet(true);
    const r = await dbq(s => s.rpc('close_request', { p_token: v }));
    if (r.gone) toast('המעקב עוד לא פעיל'); else if (r.error) toast(friendly(r.error, 'status')); else if (r.data === true) { toast('הבקשה נסגרה'); loadReq(v); } else toast('הבקשה לא נמצאה'); },
  rqedit: async () => { const t = cur().token; if (!t) return;
    const r = await dbq(s => s.rpc('request_for_edit', { p_token: t }));
    if (r.gone) { EDIT.st = 'gone'; reqRedraw(); toast('העריכה עוד לא פעילה'); return; }
    if (r.error) { toast(friendly(r.error, 'edit')); return; }
    const d = r.data; if (!d || typeof d !== 'object') { toast('הבקשה לא נמצאה'); return; }
    if (d.closed) { toast('הבקשה נסגרה, אי אפשר לערוך אותה'); loadReq(t); return; }
//@@live
    EDIT.st = 'ok'; EDIT.data = { token: t, title: cleanText(d.title, 120), crafts: (Array.isArray(d.crafts) ? d.crafts : []).map(c => String(c).slice(0, 30)), text: cleanBlock(d.text, 2000), due: cleanText(d.due, 80), contact: String(d.contact || '').slice(0, 120) };
//@@beta
    EDIT.st = 'ok'; EDIT.data = { token: t, title: cleanText(d.title, 120), crafts: (Array.isArray(d.crafts) ? d.crafts : []).map(c => String(c).slice(0, 30)), text: cleanBlock(d.text, TEXT_MAX), due: cleanText(d.due, 80), contact: String(d.contact || '').slice(0, 120) };
//@@end
    go('editreq', { token: t }); },
  toreqs: () => { tab('mine'); go('myreqs'); },
  adclose: v => { const r = AD.requests.find(x => x.id === v); if (r) openSheet(confirmSheet('לסגור את הבקשה?', `״${oneLine(r.title, 80)}״ תרד מהרשימה, יוצרים לא יוכלו להשיב ופרטי הקשר יוסתרו מהם. אי אפשר לפתוח שוב מהאתר.`, 'adcloseyes', v, 'כן, לסגור'), 'לסגור את הבקשה'); },
  adcloseyes: async v => { closeSheet(true);
    const r = await dbq(s => s.from('requests').update({ status: 'closed' }).eq('id', v).select('id'));
    if (r.error || !r.data || !r.data.length) { toast(r.error ? friendly(r.error) : 'הבקשה לא נמצאה'); return; }
    AD.requests = AD.requests.filter(x => x.id !== v); redrawAdmin(); toast('הבקשה נסגרה'); },
  rroutesopen: async v => { const r = AD.requests.find(x => x.id === v); if (!r) return; if (AD.mlistSt !== 'done') await loadApprovedListings(); openSheet(routeSheet(r), 'להעביר ליוצרים'); },
  copynotify: async v => { const r = AD.requests.find(x => x.id === v); if (!r) return; const list = notifyFor(r).mails.join(', ');
    try { await navigator.clipboard.writeText(list); toast('רשימת המיילים הועתקה. אפשר להדביק אותה בשדה ״עותק מוסתר״'); } catch (e) { toast('ההעתקה לא הצליחה, נסו שוב'); } },
  lpapprove: async v => { const l = adFind(v); if (!l) return; const r = await dbq(s => s.from('listings').update({ status: 'approved' }).eq('id', v).select('id'));
    if (r.error || !r.data || !r.data.length) { toast(r.error ? friendly(r.error) : 'היצירה לא נמצאה'); return; } adDrop(v); AD.lappr.unshift({ ...l, status: 'approved' }); redrawAdmin(); toast('היצירה אושרה ותופיע באתר'); },
  lpreject: v => { const l = adFind(v); if (l) openSheet(lReject(l), 'דחיית יצירה'); },
  lphide: async v => { const l = adFind(v); if (!l) return; const r = await dbq(s => s.from('listings').update({ status: 'hidden' }).eq('id', v).select('id'));
    if (r.error || !r.data || !r.data.length) { toast(r.error ? friendly(r.error) : 'היצירה לא נמצאה'); return; } adDrop(v); redrawAdmin(); toast('היצירה הוסתרה'); },
  lsremove: v => { const l = adFind(v); if (l) openSheet(confirmSheet(`להסיר את ״${cleanText(l.title, 40)}״?`, 'היצירה והתמונות שלה יימחקו. אי אפשר להחזיר.', 'lsremoveyes', v, 'כן, להסיר'), 'הסרת יצירה'); },
  lsremoveyes: async v => { const l = adFind(v); if (!l) return; closeSheet(true);
    const r = await dbq(s => s.from('listings').delete().eq('id', v).select('id'));
    if (r.error || !r.data || !r.data.length) { toast(r.error ? friendly(r.error) : 'היצירה לא נמצאה'); return; }
    const ph = (l.photos || []).filter(okPath); if (ph.length && SB) { try { SB.storage.from(LB).remove(bothFiles(ph)).catch(() => {}); } catch (e) { /* orphans only */ } }
    adDrop(v); redrawAdmin(); toast('היצירה הוסרה'); }
});
ACT.radrvphno = async v => {
  const x = AD.rv.find(y => y.id === v); if (!x) return;
  const gone = x.photos.slice(), r = await dbq(s => s.from('reviews').update({ photos: [] }).eq('id', v).select('id'));
  if (r.error || !r.data || !r.data.length) { toast('השמירה לא הצליחה, נסו שוב'); return; }
  if (SB && gone.length) photoStore(RVB).remove(gone).catch(() => {});   /* the files too; if that fails they stay hidden anyway */
  x.photos = []; delete RV[x.maker_id]; redrawAdmin(); toast('התמונות הוסרו');
};
//@@beta
ACT.wkmore = (v, b) => { const d = b.previousElementSibling, open = d.classList.toggle('open'); b.setAttribute('aria-expanded', open); b.textContent = open ? 'לסגור' : 'לקרוא עוד'; if (!open) d.scrollTop = 0; window.dispatchEvent(new Event('resize')); };
//@@end
ACT.rvmore = (v, b) => { const sl = b.closest('.rv-slip'); if (!sl) return; const open = sl.classList.toggle('open'); b.setAttribute('aria-expanded', open); b.textContent = open ? 'פחות' : 'להמשך'; };
ACT.radmore = v => adminLoad(['m', 'r', 'lp', 'la'].includes(v) ? v : 'r');
ACT.radlogout = async () => { if (SB) await SB.auth.signOut(); AD.session = null; AD.loaded = false; AD.makers = []; AD.requests = []; AD.approved = []; AD.lpend = []; AD.lappr = []; AD.routes = {}; AD.msg = ''; resetMe(); redrawAdmin(); };
ACT.radapprove = async v => { const m = AD.makers.find(x => x.id === v); if (!m) return;
  const { data, error } = await SB.from('makers').update({ status: 'approved' }).eq('id', v).select('id');
  if (error && errCode(error) === '23505') { toast('כבר יש יוצר מאושר עם אותו מייל או טלפון'); return; }
  if (error || !data || !data.length) { toast('האישור לא נשמר, נסו שוב'); return; }
  AD.makers = AD.makers.filter(x => x.id !== v); AD.approved.push({ id: v, name: m.name, city: m.city, craft: m.craft, crafts: m.crafts, craft_other: m.craft_other, email: m.email, gives_workshops: m.gives_workshops, workshop_info: m.workshop_info }); redrawAdmin(); toast(`ההרשמה של ${m.name} אושרה, והפרופיל יופיע באתר`); };

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || !ACT[t.dataset.act]) return;
  e.preventDefault(); if (PV !== 'admin' && PV_BLOCKED.includes(t.dataset.act)) { toast(PV_NOTE); return; }
  ACT[t.dataset.act](t.dataset.v, t);
});
document.addEventListener('input', e => {
  if (e.target.id === 'j-story' || e.target.id === 'ep-story') { const c = document.getElementById(e.target.id + '-c'); if (c) c.textContent = storyCue(e.target.value); return; }
  if (e.target.classList && e.target.classList.contains('fl-in')) { flInput(e.target); return; }
  if (e.target.id === 'rr-mail') { const b = document.getElementById('rr-go'); if (b) b.textContent = e.target.value.trim() ? RR_SEND : RR_QUIET; return; }
  if (e.target.id === 'l-desc') { const c = document.getElementById('l-count'); if (c) c.textContent = `${Array.from(e.target.value).length} מתוך 1500`; return; }
//@@live
  if (e.target.id === 'sq') { const c = document.querySelector('.sq-clear'); if (c) c.hidden = !e.target.value; clearTimeout(sqT); const val = e.target.value; sqT = setTimeout(() => { S.sq = val; runSearch(); }, 120); }
//@@beta
  if (e.target.id === 'sq') { const c = document.querySelector('.sq-clear'); if (c) c.hidden = !e.target.value; clearTimeout(sqT); const val = e.target.value; sqT = setTimeout(() => { if (val.trim()) S.sqd = val; else { S.sqd = null; S.sq = ''; } runSearch(); }, 90); }
//@@end
});
/* joining: ticking "other" shows a text field for the maker's own craft and focus goes into it; unticking hides and clears it */
function syncOther(box) {
  const w = document.getElementById('j-other-f'), i = document.getElementById('j-other'), live = document.getElementById('j-other-live'), on = box.checked;
  if (!w || !i || on === !w.hidden) return;
  w.hidden = !on;
  if (on) i.focus(); else { i.value = ''; i.removeAttribute('aria-invalid'); if (live) live.textContent = ''; }
}
/* joining: what the maker offers changes the form. Workshops show their own fields; workshops alone make the works photos optional */
function syncOffer(f) {
  const o = f.querySelector('#j-off-o'), w = f.querySelector('#j-off-w'); if (!o || !w) return;
  const only = w.checked && !o.checked, set = (id, on) => { const el = f.querySelector('#' + id); if (el) el.hidden = !on; };
  set('j-wsf', w.checked); set('j-ph-req', !only); set('j-ph-opt', only); set('j-ph-ws', only);
  const l = f.querySelector('#j-craft-l'); if (l) l.textContent = only ? 'תחום הסדנה' : 'תחום';
  const ph = f.querySelector('#j-ph-l'); if (ph) ph.setAttribute('aria-required', only ? 'false' : 'true');
}
document.addEventListener('change', e => {
  if (e.target.id === 'j-off-o' || e.target.id === 'j-off-w') { syncOffer(e.target.form); return; }
  if (e.target.id === 'j-pfile') { addPortrait(e.target.files[0]).then(() => { e.target.value = ''; }); return; }
  if (e.target.id === 'j-file') { addPhotos([...e.target.files]).then(() => { e.target.value = ''; }); return; }
  if (e.target.id === 'jc-other') { syncOther(e.target); return; }
  if (e.target.id === 'mp-nodate') { const d = document.getElementById('mp-date'); if (d) { if (e.target.checked) { d.value = ''; d.removeAttribute('aria-invalid'); } d.disabled = e.target.checked; } return; }
  if (e.target.id === 'l-file') { addPhotos([...e.target.files], LP, MAX_LP, 'l-pmsg', drawLP).then(() => { e.target.value = ''; }); return; }
  if (e.target.id === 'l-onreq') { const p = document.getElementById('l-price'); p.disabled = e.target.checked; if (e.target.checked) { p.value = ''; p.removeAttribute('aria-invalid'); } return; }
//@@live
  if (e.target.id === 'rv-cam' || e.target.id === 'rv-gal') { const files = [...e.target.files]; e.target.value = ''; if (files.length) rvAddFiles(files); return; }
//@@beta
  if (e.target.id === 'rv-gal') { const files = [...e.target.files]; e.target.value = ''; if (files.length) rvAddFiles(files); return; }
  if (e.target.id === 'p-reffile') { const f = e.target.closest('form'), files = [...e.target.files]; e.target.value = ''; if (f && files.length) refAddFiles(f, files); return; }
//@@end
  if (e.target.id === 'pc-other') { const o = document.getElementById('p-other'); o.hidden = !e.target.checked; if (e.target.checked) o.focus(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, kind = f.dataset.form;
//@@live
  if (kind === 'search') { clearTimeout(sqT); S.sq = String(new FormData(f).get('q') || ''); runSearch(); f.querySelector('input').blur(); return; }
//@@beta
  if (kind === 'search') { clearTimeout(sqT); S.sqd = null; S.sq = String(new FormData(f).get('q') || ''); sqRemember(sqEff().q); runSearch(); f.querySelector('input').blur(); return; }
//@@end
  if (kind === 'post') { submitPost(f); return; }
  if (kind === 'chat') { chSend(f); return; }
  if (kind === 'achat') { acSend(f); return; }
  if (kind === 'mpage') { submitMp(f); return; }
//@@beta
  if (kind === 'colnew') { colNew(f); return; }
  if (kind === 'colrename') { colRename(f); return; }
//@@end
  if (kind === 'editreq') { submitEdit(f); return; }
  if (kind === 'signin') { const em = String(new FormData(f).get('email') || '').trim(), er = f.querySelector('#si-err'), i = f.querySelector('#si-email'), nm = f.querySelector('#si-name');
//@@live
    if (nm) { SI.name = nm.value.trim().slice(0, 60); if (!SI.name) { SI.email = em; er.textContent = 'כתבו את השם שלכם.'; er.hidden = false; nm.setAttribute('aria-invalid', 'true'); nm.focus(); return; } nm.removeAttribute('aria-invalid'); }
    if (!em || !EMAIL_RE.test(em)) { SI.email = em; er.textContent = em ? 'המייל לא נראה נכון. בדקו שוב.' : 'כתבו את המייל שלכם.'; er.hidden = false; i.setAttribute('aria-invalid', 'true'); i.focus(); return; }
//@@beta
    if (nm) { SI.name = nm.value.trim().slice(0, 60); if (!SI.name) { SI.email = em; er.textContent = 'כתבו את השם שלכם.'; er.hidden = false; nm.closest('.field').after(er); nm.setAttribute('aria-invalid', 'true'); nm.focus(); aboveKeys(nm, er); return; } nm.removeAttribute('aria-invalid'); }
    if (!em || !EMAIL_RE.test(em)) { SI.email = em; er.textContent = em ? 'המייל לא נראה נכון. בדקו שוב.' : 'כתבו את המייל שלכם.'; er.hidden = false; i.closest('.field').after(er); i.setAttribute('aria-invalid', 'true'); i.focus(); aboveKeys(i, er); return; }
//@@end
    sendLink(em); return; }
  if (kind === 'myname') { saveMyName(f); return; }
  if (kind === 'jcode') { jvSubmit(String(new FormData(f).get('code') || '').replace(/\D/g, '')); return; }
  if (kind === 'sicode') { const code = String(new FormData(f).get('code') || '').replace(/\D/g, ''), er = f.querySelector('#si-err'), i = f.querySelector('#si-code');
//@@live
    if (code.length < 6) { er.textContent = 'כתבו את הקוד מהמייל.'; er.hidden = false; i.setAttribute('aria-invalid', 'true'); i.focus(); return; }
//@@beta
    if (code.length < 6) { er.textContent = 'כתבו את הקוד מהמייל.'; er.hidden = false; i.setAttribute('aria-invalid', 'true'); i.focus(); aboveKeys(i, er); return; }
//@@end
    SI.busy = true; SI.err = ''; drawSignin();
    verifyCode(SI.email, code).then(({ error }) => { SI.busy = false;
      if (error) { SI.err = codeErr(error); drawSignin(); const c = document.getElementById('si-code'); if (c) c.focus(); return; }
//@@live
      SI.err = ''; siDrop(); toast('נכנסתם'); if (SI.buyer) keepName(SI.name); const rv = SI.rv; if (rv) closeSheetThen(() => rvResume(rv)); else closeSheet(true); });
//@@beta
      SI.err = ''; siDrop(); toast('נכנסתם'); if (SI.buyer) keepName(SI.name); const rv = SI.rv; if (rv) closeSheetThen(() => rvResume(rv)); else { closeSheet(true); setTimeout(() => { if (cur().s === 'auth' && cur().m !== 'ask') showMe(); }, 60); if (!SI.buyer) setTimeout(whoAsk, 400); } });
//@@end
    return; }
  if (kind === 'radcode') { const code = String(new FormData(f).get('code') || '').replace(/\D/g, '');
    if (code.length < 6) { AD.msg = 'כתבו את הקוד מהמייל.'; AD.msgErr = true; redrawAdmin(); return; }
    AD.busy = true; AD.msg = ''; redrawAdmin();
    verifyCode(CONFIG.ADMIN_EMAIL.trim(), code).then(({ error }) => { AD.busy = false; if (error) { AD.msgErr = true; AD.msg = codeErr(error); } else { AD.msg = ''; AD.codeSent = false; } redrawAdmin(); });
    return; }
  if (kind === 'editprofile') { saveProfile(f); return; }
  if (kind === 'wsedit') { saveWorkshop(f); return; }
  if (kind === 'review') { submitReview(f, f.dataset.v); return; }
  if (kind === 'offer') { submitOffer(f, f.dataset.v); return; }
  if (kind === 'listing') { submitListing(f); return; }
  if (kind === 'caption') { saveCaption(f); return; }
  if (kind === 'rroutes') { submitRoutes(f, f.dataset.v); return; }
  if (kind === 'lreject') { rejectListing(f, f.dataset.v); return; }
  if (kind === 'join') { submitJoin(f); return; }
  if (kind === 'rreject') { rejectMaker(f, f.dataset.v); return; }
});

