/* ---------- the owner's app: three buttons that are always on top (admin, maker, buyer) ----------
   Maker and buyer show the screens the way those people see them. It is a preview only: nothing can be saved, sent or signed out while it is on.
   The maker is a made-up example, so no real maker's details are opened for editing. Only the owner, in the installed app, gets the buttons. */
let PV = 'admin', PVS = null;
const PV_ID = '00000000-0000-4000-8000-000000000001', PV_NOTE = 'זו תצוגה בלבד. שום דבר לא נשמר';
//@@live
const pvAllowed = () => PV !== 'admin' || (isOwner() && isStandalone());
//@@beta
const pvAllowed = () => PV !== 'admin' || (isOwner() && (isStandalone() || IS_BETA)) || (IS_BETA && !!window.__bzBeta && !!__bzBeta.liveEmail && __bzBeta.liveEmail === String(CONFIG.ADMIN_EMAIL || '').trim().toLowerCase());
//@@end
/* every request the site sends goes through here: in a preview only reading is let through (and the login renewing itself) */
const pvFetch = (u, o = {}) => {
  const method = String(o.method || (u && u.method) || 'GET').toUpperCase(), url = String((u && u.url) || u);
  if (PV !== 'admin' && method !== 'GET' && method !== 'HEAD' && !/\/auth\/v1\/token/.test(url)) { toast(PV_NOTE); return Promise.resolve(new Response(JSON.stringify({ message: 'preview only', error: 'preview only' }), { status: 403, headers: { 'content-type': 'application/json' } })); }
  return fetch(u, o);
};
const PV_BLOCKED = ['signin', 'signupbuyer', 'regbuyer', 'signout', 'radlogin', 'radlogout'];
function pvSample() {
  const real = REAL.list.find(m => m.id !== PV_ID && m.portrait && m.photos.length) || {};   /* real public photos stand in for the example's pictures */
  const base = { id: PV_ID, name: 'יוצר לדוגמה', city: 'קריית שמונה', craft: 'leather', crafts: ['leather'], story: 'זה דף לדוגמה, כדי לראות איך נראה אזור היוצר.', photos: real.photos || [], portrait: real.portrait || '', socials: ['https://instagram.com/example'], workshops: true, workshopInfo: packWS({ n: 'סדנת עור למתחילים', w: 'קריית שמונה', p: '250 ₪ לאדם', l: 'שלוש שעות', g: 'עד 6', a: 'למתחילים', m: 'זו סדנה לדוגמה.' }), theme: 'stone' };
  const soon = (n, h) => { const d = new Date(Date.now() + n * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${h}`; }, pics = real.photos || [];
  const ws = (i, v, ph, d) => ({ i, ...Object.fromEntries(WS_PARTS.map(([k]) => [k, v[k] || ''])), ph, d });
  base.wsl = [ws('a', { n: 'סדנת עור למתחילים', w: 'קריית שמונה', p: '250 ₪ לאדם', l: 'שלוש שעות', g: 'עד 6', a: 'מתחילים, מגיל 14', m: 'זו סדנה לדוגמה. כל אחד גוזר, תופר ומסיים ארנק קטן. החומרים והכלים כלולים.' }, pics.slice(0, 6), [soon(9, '18:00'), soon(16, '18:00'), soon(37, '10:00')]),
    ws('b', { n: 'חגורה בזוג', w: 'קריית שמונה', p: '400 ₪ לזוג', l: 'שעתיים' }, pics.slice(6, 8), [soon(12, '17:00')]), ws('c', { n: 'סדנה לקבוצות', w: 'מגיעים אליכם', g: 'עד 15' }, [], [])];
  return { mine: { ...base, hasWsPhotos: true, hasWsList: true, other: '', phonePublic: true, emailPublic: false, phone: '0500000000', hasSocials: true, hasWorkshops: true, status: 'approved' }, shown: { ...base, craftOther: '', contact: contactPhone('0500000000'), email: null } };
}
const PV_TOKEN = '00000000-0000-4000-8000-000000000002';
/* the signed-in example buyer: one request that already got an offer, two favourite makers and two liked photos. All of it lives in memory only */
function pvBuyer() {
  AD.session = { user: { id: 'preview-buyer', email: 'buyer@example.com' } };
  Object.assign(AU, { uid: 'preview-buyer', st: 'ready', probe: 'ok' }); AU.my.st = 'ready';
  const now = new Date().toISOString(), some = REAL.list.filter(m => m.photos.length).slice(0, 2);
  MYREQ = [{ token: PV_TOKEN, title: 'בקשה לדוגמה: ארנק מעור', createdAt: now }];
  RQ[PV_TOKEN] = { st: 'ok', at: Date.now(), data: normReq({ title: 'בקשה לדוגמה: ארנק מעור', text: 'ככה נראית בקשה של קונה.', crafts: ['leather'], status: 'routed', created_at: now, routes: [{ maker_id: PV_ID, maker_name: 'יוצר לדוגמה', maker_city: 'קריית שמונה', maker_craft: 'leather', route_status: 'offered', offer_note: 'הצעה לדוגמה: ארנק בתפירת יד, מוכן תוך שבועיים.', offer_price_ils: 220 }] }) };
  Object.assign(FAV, { uid: 'preview-buyer', st: 'ready', ids: new Set(some.map(m => m.id)) });
  Object.assign(LKS, { uid: 'preview-buyer', st: 'ready', set: new Set(some.map(m => plKey(m.id, m.photos[0]))) });
}
/* the example maker's creations. They live in memory only: nothing is uploaded or saved, and closing the app clears them */
let PV_MINE = null, PV_SEQ = 0, PV_NAMED = false;
const pvPhoto = url => { const path = `preview/p-${++PV_SEQ}.jpg`; PV_URL.set(path, url); return path; };
function pvListings(photos) {
  if (!PV_MINE && photos.length) PV_MINE = [normMine({ id: 'preview-listing', title: 'יצירה לדוגמה: ארנק מעור', description: 'ככה נראית יצירה אחרי ששומרים אותה.', price_ils: 220, photos: [pvPhoto(photoURL(photos[0]))], availability: 'available', status: 'approved' })];
  return PV_MINE || [];
}
function pvSaveListing(id, vals) {
  const photos = LP.map(x => { if (x.existing) return x.path; x.existing = true; x.path = pvPhoto(x.url); return x.path; });   /* marked as existing, so clearing the form keeps the picture */
  const old = (PV_MINE || []).find(x => x.id === id);
  const row = normMine({ id: id || `preview-listing-${++PV_SEQ}`, title: vals.title, description: vals.desc, price_ils: vals.price, photos, availability: old && old.sold ? 'sold' : 'available', status: 'approved' });
  PV_MINE = old ? PV_MINE.map(x => x.id === id ? row : x) : [row, ...(PV_MINE || [])];
  clearListingForm(false); AU.my.list = PV_MINE; AU.my.st = 'ready'; ME.tab = 'listings';
  S.stack = [{ s: 'home' }, { s: 'mine' }, { s: 'memaker' }].concat(id ? [] : [{ s: 'lthanks' }]); replaceH(); render(true);
  toast('תצוגה בלבד: נשמר רק על המסך שלך');
}
function pvRestore() {
  if (PV === 'admin') return;
  if (LF.active) clearListingForm(false);
  LKC.st = 'idle'; PST.st = 'idle';
  PV = 'admin';
  if (PVS) { AD.session = PVS.session; AU = PVS.au; MYREQ = PVS.myreq; Object.assign(FAV, PVS.fav); Object.assign(LKS, PVS.lks); delete RQ[PV_TOKEN]; PVS = null; }
  REAL.list = REAL.list.filter(m => m.id !== PV_ID);
}
function pvSwitch(to) {
  if (!pvAllowed() || !['admin', 'maker', 'buyer', 'guest'].includes(to)) return;
  if (!document.getElementById('sheet').hidden) hideSheet();
  pvRestore();
  const clean = location.pathname + location.search;
  if (to === 'admin') { S.stack = [{ s: 'radmin' }]; BH = 0; replaceH(clean + '#admin'); render(true); window.scrollTo(0, 0); if (isOwner() && !AD.loaded) adminLoad(); return; }
  PVS = { session: AD.session, au: AU, myreq: MYREQ, fav: { uid: FAV.uid, st: FAV.st, ids: FAV.ids }, lks: { uid: LKS.uid, st: LKS.st, set: LKS.set } }; PV = to; AU = freshAU();
  MYREQ = [];   /* the owner's own requests on this phone are not part of any preview */
  if (to === 'guest') { AD.session = null; Object.assign(FAV, { uid: '', st: 'idle', ids: new Set() }); Object.assign(LKS, { uid: '', st: 'idle', set: new Set() }); S.stack = [{ s: 'home' }]; BH = 1; }
  else if (to === 'buyer') { pvBuyer(); S.stack = [{ s: 'home' }]; BH = 1; }
  else {
    const x = pvSample(); REAL.list = REAL.list.concat([x.shown]);
    AD.session = { user: { id: 'preview', email: 'maker@example.com' } };
    Object.assign(AU, { uid: 'preview', st: 'ready', probe: 'ok', rows: [x.mine], maker: x.mine });
    AU.inbox.st = 'ready'; AU.inbox.list = [normIb({ route_id: 'preview-route', request_id: 'preview-request', route_status: 'sent', title: 'בקשה לדוגמה: ארנק מעור', crafts: ['leather'], text: 'ככה נראית בקשה שמגיעה ליוצר.', contact: 'buyer@example.com', routed_at: new Date().toISOString(), created_at: new Date().toISOString(), request_status: 'new' })];
    AU.my.st = 'ready'; AU.my.list = pvListings(x.shown.photos);
    const works = myPosts(x.mine);
    Object.assign(LKC, { st: 'ready', mid: PV_ID, n: Object.fromEntries(works.map((w, i) => [w, Math.max(0, 12 - i * 3)])) });
    Object.assign(PST, { st: 'ready', mid: PV_ID, n: Object.fromEntries(works.map((w, i) => [w, { open: Math.max(3, 64 - i * 13), profile: Math.max(1, 15 - i * 4), contact: Math.max(0, 4 - i) }])) });
    if (works[0] && !PV_NAMED) { PV_NAMED = true; CAP.set(plKey(PV_ID, works[0]), 'שם לדוגמה: ארנק בתפירת יד'); }
    S.stack = [{ s: 'home' }, { s: 'mine' }, { s: 'memaker' }]; BH = 1;
  }
  replaceH(clean); render(true); window.scrollTo(0, 0);
}
const PV_FOLD_KEY = 'behazmana.pvfold';
let PV_FOLD = (() => { try { return localStorage.getItem(PV_FOLD_KEY) === '1'; } catch (e) { return false; } })();
function pvFold() {
  PV_FOLD = !PV_FOLD;
  try { localStorage.setItem(PV_FOLD_KEY, PV_FOLD ? '1' : '0'); } catch (e) { /* remembered only until the page is closed */ }
  pvBar();
  const bar = document.getElementById('pvbar'); if (!bar) return;
  bar.classList.remove('pvanim'); void bar.offsetWidth; bar.classList.add('pvanim'); setTimeout(() => bar.classList.remove('pvanim'), 300);
  const b = bar.querySelector('.pvfold'); if (b) b.focus({ preventScroll: true });
}
function pvBar() {
  const on = pvAllowed(); let bar = document.getElementById('pvbar');
  document.body.classList.toggle('pv', on);
  document.body.classList.toggle('pv-admin', on && PV === 'admin' && cur().s === 'radmin');
  if (!on) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'pvbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'איך להציג את האפליקציה'); const view = document.getElementById('view'); view.parentNode.insertBefore(bar, view); }
  const dock = document.getElementById('bdock-panel'); if (dock && bar.parentNode !== dock) dock.append(bar);
  const folded = PV_FOLD && !dock;   /* the dock in the beta always shows the whole bar */
  const pvBtn = (k, l, cls = '') => `<button type="button" ${cls ? `class="${cls}"` : ''} data-act="pvmode" data-v="${k}" aria-pressed="${PV === k}">${l}</button>`;
  const names = { admin: 'ניהול', maker: 'יוצר', buyer: 'קונה', guest: 'קונה לא רשום' }, label = folded ? 'פתיחת פס התצוגה' : 'כיווץ פס התצוגה';
  const fold = `<button type="button" class="pvfold" data-act="pvfold" aria-expanded="${!folded}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${folded ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'}"/></svg></button>`;
  bar.classList.toggle('folded', folded);
  bar.innerHTML = folded ? `<span class="pvnote">${PV === 'admin' ? names.admin : `תצוגה בלבד: ${names[PV]}`}</span>` + fold
    : pvBtn('admin', names.admin) + pvBtn('maker', names.maker) + pvBtn('buyer', names.buyer) + fold + (PV === 'admin' ? '' : '<span class="pvnote">תצוגה בלבד</span>') + pvBtn('guest', names.guest, 'pvsub');
  document.documentElement.style.setProperty('--pv-h', bar.offsetHeight + 'px');
}

/* the login link brings tokens in the address bar: when the library cannot read them, they must not stay there */
const stripTokens = () => { if (/(^|[#&])(access_token|refresh_token)=/.test(location.hash)) replaceH(location.pathname + location.search); };
function loadBackend() {
  if (!CFG_ON) { stripTokens(); return; }
  const s = document.createElement('script');
  s.src = SUPA_JS; s.integrity = 'sha384-GFr3yTh5lJznCbZfpTtXnwboFsxqtTQoeTZCRHhE0579KrRmlCzen5AA8ohaB5ug'; s.crossOrigin = 'anonymous'; s.async = true;
  const fail = () => { stripTokens(); SB = null; AD.failed = true; REAL.failed = true; redrawAdmin(); realChanged(); shopChanged(); };
  s.onerror = fail;
  s.onload = () => {
    try { SB = window.supabase.createClient(CONFIG.SUPABASE_URL.trim(), CONFIG.SUPABASE_ANON_KEY.trim(), { global: { fetch: pvFetch } }); } catch (e) { return fail(); }
    setTimeout(plDraw, 0);
    if (PENDING_LOGIN) setTimeout(runLogin, 0);
    SB.auth.onAuthStateChange((ev, session) => setTimeout(() => {
      if (PV !== 'admin') { if (session && PVS) { PVS.session = session; return; } pvRestore(); }
      const was = AD.session; AD.session = session; ownerIn(); if (!session) { AD.loaded = false; resetMe(); try { localStorage.removeItem('behazmana.owner'); } catch (e) { /* ignore */ } } else if (!was || !was.user || was.user.id !== session.user.id) loadMe();
      if (ev === 'SIGNED_IN' && session && wantsMe() && cur().s !== 'radmin') { if (SI.rv) clearWantsMe(); else if (rvWant()) rvResume(rvWant()); else { clearWantsMe(); showMe(); } }
      if (cur().s === 'radmin') { if (isOwner() && !AD.loaded) adminLoad(); else render(); } else meRedraw();
      paintGoogle(); chCheck();
    }, 0));
    SB.auth.getSession().then(({ data }) => { AD.session = data && data.session; ownerIn(); if (AD.session) loadMe(); siBack();
      if (AD.session && G_BACK && G_BACK.to === 'me' && rvWant()) setTimeout(() => rvResume(rvWant()), 0);   /* back from Google: on to the review that waited */
      if (meUrl() || inboxUrl()) replaceH(location.pathname + location.search); else if (adminUrl() && location.hash !== '#admin') replaceH(location.pathname + '#admin');
      if (cur().s === 'radmin') { if (isOwner() && !AD.loaded) adminLoad(); else render(); } else meRedraw(); googleFill(); setTimeout(nameAsk, 400); });
    googleProbe();
    loadReal(); loadShop('all');
    if (cur().s === 'radmin') render();
  };
  document.head.appendChild(s);
}
const HOME_REVIEWS = false;   // "מה אומרים הלקוחות" on the home page: hidden for now (Yoav, 25.12). true brings it back
const LR = { list: [] };
async function loadLatestReviews() {
  if (!HOME_REVIEWS) return;
  const r = await dbq(s => s.from('public_reviews').select('id,maker_id,name,stars,body,created_at').neq('body', '').order('created_at', { ascending: false }).limit(3));
  if (r.error || !Array.isArray(r.data)) return;
  LR.list = r.data.map(x => ({ id: String(x.id), maker: String(x.maker_id), name: cleanText(x.name, 60), stars: Math.min(5, Math.max(1, (+x.stars) | 0)), body: cleanBlock(x.body, 300) }));
  if (cur().s === 'home') render();
}
function latestReviewsHTML() {
  if (!HOME_REVIEWS) return '';
  const rows = LR.list.map(x => ({ x, m: REAL.list.find(y => y.id === x.maker) })).filter(o => o.m);
  if (!rows.length) return '';
  return `<section aria-labelledby="h-lr"><div class="sec-head"><h2 class="sec-title" id="h-lr">מה אומרים הלקוחות</h2></div><div style="display:flex;flex-direction:column;gap:12px">${rows.map(({ x, m }) => `<article class="panel"><p class="rstory">${esc(x.body)}</p><p class="small muted" style="margin-top:6px">${esc(x.name)}, ${x.stars} מתוך 5, על <button type="button" class="link" data-act="rmaker" data-v="${esc(m.id)}">${esc(m.name)}</button></p></article>`).join('')}</div></section>`;
}
async function loadThumbs() {
  try {
    const r = await dbAll(x => x.from('public_photo_thumbs').select('photo,thumb').order('photo'));
    if (!r.error && Array.isArray(r.data)) r.data.forEach(x => { if (okPath(x.photo) && okPath(x.thumb)) THUMB.set(x.photo, x.thumb); });
  } catch (e) { /* without the list the full photos are shown, as before */ }
}
/* what the last visit loaded (public data only), per database, so home and the works feed show at once while the fresh copy is on its way */
const REAL_KEY = 'behazmana.real.' + CONFIG.SUPABASE_URL.trim().replace(/^https:\/\//, '').split('.')[0], COLS_KEY = REAL_KEY + '.cols';
function realSave(data, ws) {
  if (!Array.isArray(data) || !data.length) return;
  const v = { at: Date.now(), data, ws: Array.isArray(ws) ? ws : [], th: [...THUMB] };
  try { const j = JSON.stringify(v); if (j.length < 1500000) localStorage.setItem(REAL_KEY, j); } catch (e) { /* full or private mode: the next visit just waits for the network */ }
}
function realFromCache() {
  if (!CFG_ON || REAL.loaded) return;
  const v = lsGet(REAL_KEY, x => !!x && Array.isArray(x.data) && x.data.length > 0 && Date.now() - x.at < 14 * 86400000, null); if (!v) return;
  loadReal(v);
}
async function loadReal(cached) {
  try {
    if (cached && Array.isArray(cached.th)) cached.th.forEach(x => { if (Array.isArray(x) && okPath(x[0]) && okPath(x[1])) THUMB.set(x[0], x[1]); });
    const thumbs = cached ? null : loadThumbs();
    /* the view may be missing its newer columns (the database update not applied yet): ask for all, then without contact_email, then without craft_other, then without contact_phone */
    const BASE = 'id,name,city,craft,story,photos,portrait', q = cols => SB.from('public_makers').select(cols);
    /* the database gives at most 1000 rows in one answer: ask page after page, so that no maker silently disappears */
    const every = async cols => {
      const all = [];
      for (let from = 0; ; from += 1000) {
        const r = await q(cols).order('id').range(from, from + 999);
        if (r.error || !Array.isArray(r.data)) return r;
        all.push(...r.data);
        if (r.data.length < 1000) return { data: all, error: null };
      }
    };
    const wsp = cached ? Promise.resolve({ data: cached.ws }) : every('id,workshop_photos,workshops').then(r => r.error ? every('id,workshop_photos') : r).catch(() => ({}));   /* asked on its own: until add-workshop-photos.sql is run this one fails and nothing else changes */
//@@live
    const ladder = [',contact_phone,craft_other,contact_email,crafts,reviews_url,theme,socials,gives_workshops,workshop_info,address', ',contact_phone,craft_other,contact_email,crafts,reviews_url,theme,socials,gives_workshops,workshop_info', ',contact_phone,craft_other,contact_email,crafts,reviews_url,theme,socials', ',contact_phone,craft_other,contact_email,crafts,reviews_url,theme', ',contact_phone,craft_other,contact_email,crafts,reviews_url', ',contact_phone,craft_other,contact_email,crafts', ',contact_phone,craft_other,contact_email', ',contact_phone,craft_other', ',contact_phone', ''];
//@@beta
    const ladder = [',contact_phone,craft_other,contact_email,crafts,reviews_url,theme,socials,gives_workshops,workshop_info,address,addr_lat,addr_lon', ',contact_phone,craft_other,contact_email,crafts,reviews_url,theme,socials,gives_workshops,workshop_info,address', ',contact_phone,craft_other,contact_email,crafts,reviews_url,theme,socials,gives_workshops,workshop_info', ',contact_phone,craft_other,contact_email,crafts,reviews_url,theme,socials', ',contact_phone,craft_other,contact_email,crafts,reviews_url,theme', ',contact_phone,craft_other,contact_email,crafts,reviews_url', ',contact_phone,craft_other,contact_email,crafts', ',contact_phone,craft_other,contact_email', ',contact_phone,craft_other', ',contact_phone', ''];
//@@end
    let data = null, error = null, used = '';
    const kept = lsGet(COLS_KEY, x => typeof x === 'string' && ladder.includes(x), null);   /* the columns that worked last time are asked first: a missing column then costs no extra round on every visit */
    if (cached) data = cached.data;
    else for (const extra of kept !== null ? [kept, ...ladder.filter(x => x !== kept)] : ladder) {
      ({ data, error } = await every(BASE + extra)); used = extra;
      if (!error || /failed to fetch|networkerror|network request failed|load failed/i.test(String(error.message || ''))) break;   /* a missing column is worth another try; no network is not */
    }
    if (!cached && !error && Array.isArray(data)) {
      lsSet(COLS_KEY, used);
      if (used !== ladder[0]) Promise.resolve(q(BASE + ladder[0]).limit(1)).then(r => { if (r && !r.error) { try { localStorage.removeItem(COLS_KEY); } catch (e) { /* ignore */ } loadReal(); } }, () => {});   /* a database update added the columns since: ask for all of them from now on */
    }
    if (error || !Array.isArray(data)) throw error || new Error('no data');
    REAL.address = !!data.length && 'address' in data[0];
//@@beta
    REAL.addrGeo = !!data.length && 'addr_lat' in data[0];
    if (!data.length) REAL.addrGeo = !(await q('addr_lat').limit(1)).error;
//@@end
    if (!data.length) REAL.address = !(await q('address').limit(1)).error;
    if (REAL.address) document.querySelectorAll('.addrfield[hidden]').forEach(x => { x.hidden = false; });   /* add-address.sql was run: the sign-up form asks for it */
    REAL.socials = !!data.length && 'socials' in data[0];
    if (!data.length) REAL.socials = !(await q('socials').limit(1)).error;
    if (REAL.socials) document.querySelectorAll('.socfields[hidden]').forEach(x => { x.hidden = false; });   /* a form that is already open gets the fields without losing what was typed */
    if (thumbs) await thumbs;
    REAL.workshops = !!data.length && 'gives_workshops' in data[0];
    if (!data.length) REAL.workshops = !(await q('gives_workshops').limit(1)).error;
    if (REAL.workshops) document.querySelectorAll('.wsfields[hidden]:not(.wsjoin), .joinoffer[hidden]').forEach(x => { x.hidden = false; });
//@@live
    REAL.list = data.filter(m => m && m.id && m.name).map(m => ({ id: String(m.id), name: String(m.name), city: String(m.city || ''), craft: String(m.craft || ''), story: String(m.story || ''), portrait: okPath(m.portrait) ? String(m.portrait) : '', photos: Array.isArray(m.photos) ? m.photos.map(String).filter(okPath) : [], contact: contactPhone(m.contact_phone), email: contactEmail(m.contact_email), address: cleanText(m.address, 120), socials: cleanSocials(m.socials), workshops: !!m.gives_workshops, wsOnly: !!m.gives_workshops && isWsOnly(cleanBlock(m.workshop_info, 600)), workshopInfo: cleanBlock(m.workshop_info, 600), theme: THEMES[m.theme] ? m.theme : 'stone', craftOther: cleanOther(m.craft_other), crafts: (Array.isArray(m.crafts) ? m.crafts.map(String).filter(c => hasCraft(c) || c === 'other') : []).slice(0, 6) }))
//@@beta
    REAL.list = data.filter(m => m && m.id && m.name).map(m => ({ id: String(m.id), name: String(m.name), city: String(m.city || ''), craft: String(m.craft || ''), story: String(m.story || ''), portrait: okPath(m.portrait) ? String(m.portrait) : '', photos: Array.isArray(m.photos) ? m.photos.map(String).filter(okPath) : [], contact: contactPhone(m.contact_phone) || __bzBeta.contact(m.contact_email), email: contactEmail(m.contact_email), address: cleanText(m.address, 120), geo: geoOf(m.addr_lat, m.addr_lon), socials: cleanSocials(m.socials), workshops: !!m.gives_workshops, wsOnly: !!m.gives_workshops && isWsOnly(cleanBlock(m.workshop_info, 600)), workshopInfo: cleanBlock(m.workshop_info, 600), theme: THEMES[m.theme] ? m.theme : 'stone', craftOther: cleanOther(m.craft_other), crafts: (Array.isArray(m.crafts) ? m.crafts.map(String).filter(c => hasCraft(c) || c === 'other') : []).slice(0, 6) }))
//@@end
      .sort(byMix);
    const wr = await wsp, WSP = new Map((Array.isArray(wr.data) ? wr.data : []).map(r => [String(r.id), r]));
    REAL.list.forEach(m => { const r = WSP.get(m.id); m.wsPhotos = wsList(r ? r.workshop_photos : m.wsPhotos); if (r) m.wsl = wsClean(r.workshops); });
    if (!cached) { await setTestAside(); loadTags(); }
    REAL.loaded = true;
    if (!cached) { realSave(data.filter(m => !(REAL.test || []).some(t => m && t.id === String(m.id))), wr.data); loadPopularity(); }
  } catch (e) { if (!cached) REAL.failed = true; }
  realChanged(); if (cur().s === 'shop') render();   /* a feed restored by a reload was drawn before the makers came */
  if (REAL.loaded && !cached) { loadLatestReviews(); loadCaptions(); openPhotoLink(); }
}
/* a test profile (is_test) takes no part in anything: not in lists, the feed, matching or examples. The database already hides it from
   everyone else; for the owner and for that profile itself it is moved aside here. Only the owner can open it, by the link in the admin screen */
async function setTestAside() {
  REAL.test = [];
  try {
    const { data } = await SB.auth.getSession(); if (!data || !data.session) return;
    const r = await SB.from('makers').select('id').eq('is_test', true); if (r.error || !Array.isArray(r.data)) return;
    const ids = new Set(r.data.map(x => String(x.id)));
    REAL.test = REAL.list.filter(m => ids.has(m.id)); REAL.list = REAL.list.filter(m => !ids.has(m.id));
  } catch (e) { /* nothing to move */ }
}
const makerById = id => REAL.list.find(x => x.id === id) || (isOwner() && PV === 'admin' ? (REAL.test || []).find(x => x.id === id) : undefined);
const realState = () => !CFG_ON ? 'ready' : REAL.loaded ? 'ready' : REAL.failed || AD.failed ? 'failed' : 'loading';
/* A maker's phone, only when the maker chose to show it (public_makers.contact_phone). It comes from the database, so it is checked here:
   only digits with an optional leading +, spaces, dashes, dots or brackets pass, and links are built from the digits alone, never from the raw text. */
function contactPhone(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s || s.length > 30 || !/^\+?[0-9\s\-().]+$/.test(s)) return null;
  let d = s.replace(/\D/g, ''); const plus = s[0] === '+' || d.startsWith('00'); if (d.startsWith('00')) d = d.slice(2);
  let e = '';
  if (plus || d.startsWith('972')) {
    if (d.startsWith('972')) { const rest = d.slice(3).replace(/^0/, ''); if (/^[1-9]\d{7,9}$/.test(rest)) e = '972' + rest; }
    else if (plus && /^[1-9]\d{7,14}$/.test(d)) e = d;
  } else if (d.startsWith('0')) { const rest = d.slice(1); if (/^[1-9]\d{7,9}$/.test(rest)) e = '972' + rest; }
  else if (/^5\d{8}$/.test(d)) e = '972' + d;
  return e ? { tel: 'tel:+' + e, wa: 'https://wa.me/' + e } : null;
}
/* A maker's email, only when the maker chose to show it (public_makers.contact_email). It comes from the database, so it must pass the signup regex
   AND a strict allow-list (letters, digits and . _ + - only), so nothing in it can add a mailto parameter or break out of the attribute. */
const SAFE_MAIL = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
function contactEmail(raw) { if (raw == null) return null; const s = String(raw).trim(); return s.length <= 120 && EMAIL_RE.test(s) && SAFE_MAIL.test(s) ? s : null; }
const mailHref = m => `mailto:${m.email}?subject=${encodeURIComponent('הפרופיל שלך בבהזמנה')}`;
const firstName = m => String(m.name).trim().split(/\s+/)[0].slice(0, 40);
const waHref = m => `${m.contact.wa}?text=${encodeURIComponent(`היי ${firstName(m)}, ראיתי את הפרופיל שלך בבהזמנה. אשמח לדבר על יצירה.`)}`;
const OUT = 'target="_blank" rel="noopener noreferrer"';
const WA_MARK = UI.wa;
const WA_GROUP = 'https://chat.whatsapp.com/HIJI8yQNGhZCVlAQZLomob';   /* the makers' group: shown in the maker's area and in the opened note */
/* The waving slip is painted on a canvas, one canvas dot for each dot of the screen and by the processor, so its edges stay smooth on
   phones whose graphics chip draws moving outlines roughly. Once a visit in each place it waves, hops and points at the link
   (springs, so nothing stops between poses); after that it only blinks. With reduced motion it simply points. */
const SLIP_AT = {}, SLIP_WAIT = .7, SLIP_LEN = 3;
const slipPose = (() => {
  const P0 = 1.42, { sin, cos, exp, PI, sqrt } = Math;
  const sm = x => { const u = Math.min(1, Math.max(0, x)); return u * u * u * (u * (u * 6 - 15) + 10); };
  const bump = (t, a, b) => t > a && t < b ? sin(PI * (t - a) / (b - a)) ** 2 : 0;
  const spring = (t, t0, w, z) => { const u = t - t0, d = w * sqrt(1 - z * z); return u <= 0 ? 0 : 1 - exp(-z * w * u) * (cos(d * u) + z * w / d * sin(d * u)); };
  const wave = t => t < 0 ? 0 : (1 - sm((t - 1.12) / .42)) * sm(t / .3) * sin(2 * PI * 2.3 * t);
  return (t, point) => {
    const p = spring(t, P0, 10.5, .68), q = spring(t, P0 + .02, 11, .6), l = spring(t, P0, 8, .75), k = spring(t, P0 - .06, 10, .8);
    const sy = 1 - .045 * bump(t, 1.14, 1.56) + .03 * bump(t, 1.46, 1.8) - .03 * bump(t, 1.8, 2.15);
    return { arm: point * p + 14 * (1 - p) + 15 * wave(t) - 9 * bump(t, 1.2, 1.62) + 5 * sin(4 * PI * (t - 2.05)) * bump(t, 2.05, 2.95),
      hop: -9 * bump(t, 1.44, 1.94), sx: 2 - sy, sy, lean: -1.8 * sm(t / .4) * (1 - l) - 1.2 * wave(t - .06) + 3 * l, lx: 3 * k, ly: -k,
      ex: 1 + .12 * q, ey: 1 + .3 * q, smile: 1 - sm((t - P0 - .03) / .1), wow: sm((t - P0) / .08), wx: .8 + .2 * q, wy: .14 + .86 * q,
      palm: 1 - sm((t - P0 - .08) / .04), fist: sm((t - P0) / .07), fs: .75 + .25 * spring(t, P0, 14, .7) };
  };
})();
/* two single blinks, then two in a row; again every seven seconds */
const SLIP_BLINKS = [1, 3, 5.4, 5.8], slipLid = t => { if (t < 0) return 1; const u = t % 7.1, b = SLIP_BLINKS.find(x => u >= x && u < x + .26); return b === undefined ? 1 : 1 - .92 * Math.sin(Math.PI * (u - b) / .26) ** 2; };
const slipDraw = (() => {
  let P;
  const paths = () => P || (P = Object.fromEntries(Object.entries({
    legs: 'M67 146v23q0 3-3 3h-6M99 146v23q0 3 3 3h6', left: 'M46 98C32 102 23 113 22 128', arm: 'M119 98C137 95 151 78 154.5 52', thumb: 'M151 51Q143 48 141 40',
    fist: 'M0-18h2a8.500 8.500 0 0 1 8.500 8.500v4a8.500 8.500 0 0 1-8.500 8.500h-2a8.500 8.500 0 0 1-8.500-8.500v-4a8.500 8.500 0 0 1 8.500-8.500z', finger: 'M-4.5-8V-28', folds: 'M2.5-12h4.500M2.5-7h4',
    body: 'M53 20h59l3 15 14 2q1 1 1 3v107c0 5.500-3.500 9-8.500 9C115.500 156 115 149.500 109 149.500S103 156 97 156 91 149.500 85 149.500 79 156 73 156 67 149.500 61 149.500 54.500 156 48.500 156c-5 0-8.500-3.500-8.500-9V33q0-13 13-13z',
    fold: 'M111 20q2.500 .2 4 1.700l13.300 13.300q1.700 1.700 1.700 4l-1-1.500H119q-6.500 0-6.500-6.500V21z', sew: 'M49 132V38q0-9 9-9h45M121 48v84',
    smile: 'M76 91C80 96.500 88 96.500 92 91', mouth: 'M78 89h12c2.800 0 4.200 1.600 4 4.500C93.500 102 90 109 84 109s-9.500-7-10-15.500c-.2-2.900 1.200-4.500 4-4.500z', tongue: 'M77.200 104C78.800 107 81 109 84 109s5.200-2 6.800-5c-3.600-4-10-4-13.600 0z'
  }).map(([k, d]) => [k, new Path2D(d)])));
  return (c, s, lid, limb) => {
    const p = paths(), rad = Math.PI / 180;
    const line = (k, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.stroke(p[k]); }, fill = (k, color) => { c.fillStyle = color; c.fill(p[k]); };
    const oval = (x, y, rx, ry, color, turn = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn * rad, 0, 7); c.fill(); };
    const around = (x, y, f) => { c.translate(x, y); f(); c.translate(-x, -y); }, group = (a, f) => { if (a <= 0) return; c.save(); c.globalAlpha *= a; f(); c.restore(); };
    c.lineCap = c.lineJoin = 'round';
    c.save();
    c.translate(0, s.hop); around(84, 172, () => c.scale(s.sx, s.sy));
    line('legs', limb, 7);
    around(84, 160, () => c.rotate(s.lean * rad));
    line('left', limb, 7); oval(22, 132, 8.5, 10, limb);
    group(1, () => {
      around(121, 98, () => c.rotate(s.arm * rad)); line('arm', limb, 7);
      group(s.palm, () => { oval(155.5, 43, 9.8, 13, limb, 14); line('thumb', limb, 7.5); });
      group(s.fist, () => { c.translate(152, 60); c.rotate(14 * rad); c.scale(s.fs, s.fs); fill('fist', limb); line('finger', limb, 8); line('folds', '#1040c3', 1.6); });
    });
    fill('body', '#1040c3'); fill('fold', '#9db3f2');
    group(.75, () => { c.lineCap = 'round'; c.setLineDash([6, 6]); line('sew', '#fbfaf6', 2.2); });
    c.translate(s.lx, s.ly);
    for (const x of [-15, 15]) oval(84 + x * s.ex, 78, 4.6 * s.ex, 6 * s.ey * lid, '#fbfaf6');
    group(s.smile, () => line('smile', '#fbfaf6', 3.6));
    group(s.wow, () => { around(84, 92, () => c.scale(s.wx, s.wy)); fill('mouth', '#101c4d'); fill('tongue', '#f2a48f'); });
    group(.85, () => { oval(59, 91, 6, 3.8, '#f2a48f'); oval(109, 91, 6, 3.8, '#f2a48f'); });
    c.restore();
  };
})();
if (window.customElements && !customElements.get('slip-man')) customElements.define('slip-man', class extends HTMLElement {
  connectedCallback() {
    const k = this.dataset.at || 'card', now = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.t0 = SLIP_AT[k] = SLIP_AT[k] || now;
    this.innerHTML = '<canvas></canvas>';
    const cv = this.firstChild, w = this.clientWidth || 134, dpr = window.devicePixelRatio || 1, z = dpr * w / 180;
    cv.width = Math.round(212 * z); cv.height = Math.round(200 * z);   /* the drawing is 180 by 186; the canvas leaves room around it for the swinging arm and the hop */
    /* the canvas sits exactly on the screen's dots: a fraction off, and the browser would blur or roughen it */
    const box = this.getBoundingClientRect(), snap = v => Math.round(v * dpr) / dpr;
    Object.assign(cv.style, { width: cv.width / dpr + 'px', height: cv.height / dpr + 'px', left: snap(box.left - 16 * w / 180) - box.left + 'px', top: snap(box.top + scrollY - 10 * w / 180) - box.top - scrollY + 'px' });
    const c = cv.getContext('2d', { willReadFrequently: true }); if (!c) return;   /* willReadFrequently: painted by the processor, whose edges are finer than a phone's graphics chip */
    const limb = getComputedStyle(this).getPropertyValue('--limb').trim() || '#1b3685', point = +this.dataset.point || 103, flip = this.hasAttribute('data-flip');
    let last = '';
    const paint = t => { const m = Math.min(t, SLIP_LEN), lid = slipLid(t - 2.4) * (t < .62 || t > .88 ? 1 : 1 - .92 * Math.sin(Math.PI * (t - .62) / .26) ** 2), sig = m + '|' + lid; if (sig === last) return; last = sig;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      if (flip) c.setTransform(-z, 0, 0, z, 196 * z, 10 * z); else c.setTransform(z, 0, 0, z, 16 * z, 10 * z);
      slipDraw(c, slipPose(m, point), lid, limb); };
    if (still) { paint(1e4 * 5); return; }
    const tick = n => { paint(Math.max(0, (n - this.t0) / 1000 - SLIP_WAIT)); this.raf = requestAnimationFrame(tick); };
    paint(Math.max(0, (now - this.t0) / 1000 - SLIP_WAIT)); this.raf = requestAnimationFrame(tick);
  }
  disconnectedCallback() { cancelAnimationFrame(this.raf); }
});
const slipman = k => `<slip-man class="slipman" data-at="${k}"${k === 'row' ? ' data-point="88" data-flip' : ''} aria-hidden="true"></slip-man>`;
const waCard = () => `<section class="wi wi-card" aria-labelledby="h-wa"><div class="wi-tx"><h2 id="h-wa">אל תדאגו, יש קבוצת וואטסאפ.</h2><p>שם נעדכן מה חדש באתר, מה אפשר לעשות בו ומתי פותחים לקונים.</p></div>${slipman('card')}<a class="btn" href="${WA_GROUP}" ${OUT}>${svg(WA_MARK)}<span>להצטרף לקבוצת היוצרים</span></a></section>`;
const waRow = () => `<a class="wi wi-row" href="${WA_GROUP}" ${OUT}>${slipman('row')}<span><b>בואו לקבוצת היוצרים</b><span class="small">עדכונים על האתר ומה אפשר לעשות בו</span><span class="small go">להצטרף בוואטסאפ</span></span></a>`;
//@@live
let PENDING_LOGIN = null;
(function () { const m = /^#login=([^&]{3,120})&code=(\d{4,10})$/.exec(location.hash); if (m) { try { PENDING_LOGIN = { email: decodeURIComponent(m[1]).trim().toLowerCase(), code: m[2] }; } catch (e) { PENDING_LOGIN = null; } try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* the address stays as it is */ } } })();
//@@beta
let PENDING_LOGIN = null, PENDING_COPY = '';
/* the two buttons in the code mail: #login= signs in, #copy= only shows the code with a big copy button (a mail cannot copy by itself) and does not use it up */
function readMailLink() { const c = /^#copy=(\d{4,10})$/.exec(location.hash); if (c) { PENDING_COPY = c[1]; try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* the address stays as it is */ } }
  const m = /^#login=([^&]{3,120})&code=(\d{4,10})$/.exec(location.hash); if (m) { try { PENDING_LOGIN = { email: decodeURIComponent(m[1]).trim().toLowerCase(), code: m[2] }; } catch (e) { PENDING_LOGIN = null; } try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* the address stays as it is */ } } }
readMailLink();
function showCopy() {
  const c = PENDING_COPY; PENDING_COPY = ''; if (!c) return;
  openSheet(`<div class="sheet-body"><h2 class="sec-title">הקוד שלכם</h2><p id="mc-code" dir="ltr" style="font-size:34px;letter-spacing:4px;font-weight:700;text-align:center;user-select:all;-webkit-user-select:all">${esc(c)}</p><button type="button" class="btn block" data-act="mailcopy" data-v="${esc(c)}">העתקת הקוד</button><p class="small muted">אחרי ההעתקה חזרו למסך שבו ביקשתם את הקוד, והדביקו אותו שם.</p></div>`, 'הקוד שלכם');
}
//@@end
/* a maker's social pages. Typed as a link, or just a user name for Instagram, TikTok and Facebook. Only https links are kept. */
const SOC_FIELDS = [['ig', 'אינסטגרם', 'שם משתמש או קישור'], ['tt', 'טיקטוק', 'שם משתמש או קישור'], ['fb', 'פייסבוק', 'קישור לעמוד'], ['web', 'אתר או רשת אחרת', 'קישור']];
const SOC_HOSTS = { ig: ['instagram.com'], tt: ['tiktok.com'], fb: ['facebook.com', 'fb.com', 'fb.me'] };
const socKind = u => { try { const h = new URL(u).hostname.toLowerCase(); return Object.keys(SOC_HOSTS).find(k => SOC_HOSTS[k].some(d => h === d || h.endsWith('.' + d))) || 'web'; } catch (e) { return 'web'; } };
const socName = k => k === 'web' ? 'אתר' : SOC_FIELDS.find(f => f[0] === k)[1];
const socURL = u => { const ok = okUrl(u); if (!ok) return ''; const x = new URL(ok); return !x.username && !x.password && x.hostname.includes('.') ? ok : ''; };
function normSocial(kind, raw) {   /* '' for an empty field, null for something that is not a link or a user name */
  const t = String(raw || '').trim(); if (!t) return '';
  if (/^https?:\/\//i.test(t)) return socURL(t.replace(/^https?:\/\//i, 'https://')) || null;
  if (/^(www\.|m\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\//i.test(t) || /^www\./i.test(t) || (kind === 'web' && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(t))) return socURL('https://' + t) || null;
  const h = t.replace(/^@/, '');
  if (!/^[A-Za-z0-9._-]{2,50}$/.test(h)) return null;
  return kind === 'ig' ? `https://instagram.com/${h}` : kind === 'tt' ? `https://www.tiktok.com/@${h}` : kind === 'fb' ? `https://facebook.com/${h}` : null;
}
const readSocials = fd => { const links = [], bad = []; SOC_FIELDS.forEach(([k]) => { const u = normSocial(k, fd.get('soc_' + k)); if (u === null) bad.push(k); else if (u && !links.includes(u)) links.push(u); }); return { links, bad: bad[0] || '' }; };
const cleanSocials = a => (Array.isArray(a) ? a.map(socURL).filter(Boolean) : []).slice(0, 4);
function socFields(pre, list, show) {
  const val = {}; (list || []).forEach(u => { const k = socKind(u), slot = !val[k] ? k : !val.web ? 'web' : SOC_FIELDS.map(f => f[0]).find(x => !val[x]); if (slot) val[slot] = u; });
  return `<fieldset class="field socfields" ${show ? '' : 'hidden'}><legend class="lbl">הרשתות שלכם <span class="m">(לא חובה)</span></legend><span class="hint">כדי שלקוחות יוכלו לראות עוד מהעבודות שלכם. הקישורים יופיעו בדף שלכם.</span>${SOC_FIELDS.map(([k, label, ph]) => `<label class="socrow" for="${pre}-soc-${k}"><span>${label}</span><input class="input" id="${pre}-soc-${k}" name="soc_${k}" type="text" dir="auto" maxlength="280" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${ph}" value="${esc(val[k] || '')}"></label>`).join('')}</fieldset>`;
}
const profileButtons = m => {
  const btn = (href, label, icon, cls = '', out = true) => `<a class="pc-btn ${cls}" href="${esc(href)}" ${out ? OUT : ''} aria-label="${esc(label)}">${svg(icon)}</a>`;
  const reach = [m.contact ? btn(waHref(m), 'שליחת הודעה בוואטסאפ', UI.wa, 'main') + btn(m.contact.tel, 'התקשרות בטלפון', UI.phone, '', false) : '', m.email ? btn(mailHref(m), 'שליחת מייל', UI.mail, '', false) : ''].join('');
  const nets = (m.socials || []).map(u => { const k = socKind(u); return btn(u, `${socName(k)} של ${m.name}`, UI['s_' + k]); }).join('');
  return reach || nets ? `<div class="pcontact">${reach ? `<div class="pc-row">${reach}</div>` : ''}${nets ? `<div class="pc-row nets">${nets}</div>` : ''}</div>` : '';
};
/* workshops: a maker may say they give them, with a few words about them */
const WS_WORDS = 'סדנה סדנאות סדנת חוג שיעור לימוד קורס workshop';
/* each detail has its own field. They are saved together in the one workshop_info column; text written before the fields existed shows as "more details" */
const WS_PARTS = [['n', 'מה לומדים בסדנה', 'למשל: קדרות למתחילים', 60], ['w', 'איפה', 'כתובת, עיר או אזור', 80], ['p', 'מחיר', 'למשל: 220 ₪ לאדם', 40], ['l', 'כמה זמן', 'למשל: מפגש אחד של שלוש שעות', 40], ['g', 'מספר משתתפים', 'למשל: עד 6', 40], ['a', 'למי זה מתאים', 'למשל: למתחילים, מגיל 12', 60], ['m', 'עוד פרטים', 'למשל: מה כלול במחיר, באילו ימים ומה להביא', 200]];
const WS_MAX = 600;
const WS_PHOTOS = 8;
const wsList = a => (Array.isArray(a) ? a.map(String).filter(okPath) : []).slice(0, WS_PHOTOS);
const WS_OPEN = new Set(), WS_SEEN = new Set();   /* a redraw (data arriving) must not close what the visitor opened */
document.addEventListener('toggle', e => { const d = e.target; if (d && d.classList && d.classList.contains('wsdrop')) d.open ? WS_OPEN.add(d.dataset.m) : WS_OPEN.delete(d.dataset.m); WS_SEEN.add(d.dataset.m); }, true);
function parseWS(info) {
  const t = String(info || '').trim();
  if (t.charAt(0) === '{') { try { const o = JSON.parse(t); if (o && typeof o === 'object' && WS_PARTS.some(([k]) => typeof o[k] === 'string')) return { ...Object.fromEntries(WS_PARTS.map(([k]) => [k, typeof o[k] !== 'string' ? '' : k === 'm' ? cleanBlock(o[k], WS_MAX) : cleanText(o[k], 100)])), o: o.o === '1' ? '1' : '' }; } catch (e) { /* plain text */ } }
  return { ...Object.fromEntries(WS_PARTS.map(([k]) => [k, k === 'm' ? cleanBlock(t, WS_MAX) : ''])), o: '' };
}
/* a maker who gives only workshops is marked inside workshop_info with a hidden key o:"1" (no database change). It is never shown as a row */
const isWsOnly = info => parseWS(info).o === '1';
const wsOnlyOf = m => !!(m && m.workshops && isWsOnly(m.workshopInfo));
const packWS = v => { const f = WS_PARTS.filter(([k]) => v[k]), only = v.o === '1'; return !f.length && !only ? '' : f.length === 1 && f[0][0] === 'm' && v.m.charAt(0) !== '{' && !only ? v.m : JSON.stringify({ ...Object.fromEntries(f.map(([k]) => [k, v[k]])), ...(only ? { o: '1' } : {}) }); };
const wsPlain = info => { const v = parseWS(info); return WS_PARTS.map(([k]) => v[k]).filter(Boolean).join(' '); };
const wsLines = info => { const v = parseWS(info); return WS_PARTS.filter(([k]) => v[k]).map(([k, label]) => `${label}: ${v[k]}`).join(String.fromCharCode(10)); };
function wsFields(pre, m, show, extra = '', join = false) {
  const v = parseWS(m.workshopInfo);
  const one = ([k, label, ph, max]) => `<label class="wsrow" for="${pre}-ws-${k}"><span>${label}</span>${k === 'm' ? `<textarea class="input" id="${pre}-ws-${k}" name="ws_${k}" rows="3" maxlength="${Math.max(max, v[k].length)}" placeholder="${ph}">${esc(v[k])}</textarea>` : `<input class="input" id="${pre}-ws-${k}" name="ws_${k}" type="text" maxlength="${max}" autocomplete="off" placeholder="${ph}" value="${esc(v[k])}">`}</label>`;
  if (join) return `<fieldset class="field wsfields wsjoin" id="j-wsf" hidden><legend class="lbl">על הסדנה ${STAR}</legend><div class="wsmore"><span class="hint" id="j-ws-h">ממלאים מה שרלוונטי. שדה ריק לא יופיע בדף. את תמונות הסדנה אפשר להוסיף אחר כך באזור האישי.</span>${WS_PARTS.map(one).join('')}</div></fieldset>`;
  return `<fieldset class="field wsfields" ${show ? '' : 'hidden'}><legend class="lbl">סדנאות <span class="m">(לא חובה)</span></legend><label class="opt"><input type="checkbox" name="gives_workshops" ${m.workshops ? 'checked' : ''}><span class="grow">יש לי סדנה</span></label><div class="wsmore"><span class="hint">ממלאים מה שרלוונטי. שדה ריק לא יופיע בדף.</span>${WS_PARTS.map(one).join('')}<label class="opt"><input type="checkbox" name="ws_only" ${isWsOnly(m.workshopInfo) ? 'checked' : ''}><span class="grow">רק סדנאות, בלי עבודות בהזמנה</span></label>${extra}</div></fieldset>`;
}
const readWorkshops = (fd, only = !!fd.get('ws_only'), force = false) => { const on = force || !!fd.get('gives_workshops'); const v = Object.fromEntries(WS_PARTS.map(([k]) => { const raw = String(fd.get('ws_' + k) || ''); return [k, k === 'm' ? cleanBlock(raw, WS_MAX) : cleanText(raw, 100)]; })); v.o = on && only ? '1' : ''; return { gives_workshops: on, workshop_info: on ? packWS(v) : '' }; };
const wsHasNum = v => /\d/.test(String(v || ''));
const WS_PRICE_NOTE = 'במחיר צריך להיות מספר, למשל 220 לאדם.';
/* a price that was written in the one-workshop forms must have a number too */
const wsBadPrice = fd => !!cleanText(fd.get('ws_p'), 100) && !wsHasNum(fd.get('ws_p'));
const wsTooLong = (fd, only, force) => readWorkshops(fd, only, force).workshop_info.length > WS_MAX;
const WS_LONG_NOTE = 'פרטי הסדנה ארוכים מדי. קצרו קצת את "עוד פרטים".';
/* several workshops for one maker (makers.workshops). Each: i its id, the details of WS_PARTS, ph photos, d dates ("2027-01-07T18:00", or without an hour).
   A maker who has not saved the list yet has the one workshop from workshop_info */
const WS_LIST = 8, WS_DATES = 12, WS_ABOUT = 600, WS_DATE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d(-([01]\d|2[0-3]):[0-5]\d)?)?$/;
const wsId = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');
const wsDateOk = x => { const [k, ...off] = x.split('!'), [a, b, more] = k.split('/'); if (off.length && (!b || off.some(o => o.length !== 10 || !WS_DATE.test(o)))) return false; return WS_DATE.test(a) && more === undefined && (b === undefined || (b.length === 10 && WS_DATE.test(b) && b >= a.slice(0, 10))); };
const wsDates = a => [...new Set((Array.isArray(a) ? a : []).map(String).filter(wsDateOk))].sort().slice(0, WS_DATES);
function wsClean(raw) {
  if (!Array.isArray(raw)) return null;
  const ids = new Set();
  return raw.filter(x => x && typeof x === 'object').slice(0, WS_LIST).map(x => {
    let i = /^[a-z0-9]{1,12}$/.test(String(x.i)) ? String(x.i) : wsId(); while (ids.has(i)) i = wsId(); ids.add(i);
    return { i, ...Object.fromEntries(WS_PARTS.map(([k]) => [k, typeof x[k] !== 'string' ? '' : k === 'm' ? cleanBlock(x[k], WS_ABOUT) : cleanText(x[k], 100)])), ph: wsList(x.ph), d: wsDates(x.d) }; });
}
function wsAll(m) {
  if (Array.isArray(m.wsl)) return m.wsl;
  const v = parseWS(m.workshopInfo), ph = wsList(m.wsPhotos);
  return WS_PARTS.some(([k]) => v[k]) || ph.length ? [{ i: 'a', ...Object.fromEntries(WS_PARTS.map(([k]) => [k, v[k]])), ph, d: [] }] : [];
}
const wsWords = m => wsAll(m).map(w => WS_PARTS.map(([k]) => w[k]).filter(Boolean).join(' ')).join(' ');
const wsName = w => w.n || 'סדנה';
/* what the older columns get: the first workshop, short enough for their limit */
function wsOld(list, only) {
  const w = list[0], v = { ...Object.fromEntries(WS_PARTS.map(([k]) => [k, w ? w[k] : ''])), o: only ? '1' : '' };
  while (packWS(v).length > WS_MAX && v.m) v.m = Array.from(v.m).slice(0, -20).join('').trim();
  return { workshop_info: packWS(v), workshop_photos: w ? w.ph : [] };
}
const wsWhen = d => new Date(d.length > 10 ? d.slice(0, 16) : d + 'T23:59');
const wsYmd = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
/* every single day of one entry that did not pass yet: one for a plain date, one a week for a date that comes back */
const wsDays = (d, all) => { const [k, ...off] = d.split('!'), [a, b] = k.split('/'), out = [], x = new Date(a.slice(0, 10) + 'T12:00'), now = new Date(); for (let i = 0; i < 60; i++) { const y = wsYmd(x); if (i && (!b || y > b)) break; const v = y + a.slice(10); if (wsWhen(v) > now && (all === true || !off.includes(y))) out.push(v); x.setDate(x.getDate() + 7); } return out; };
const wsAllDays = w => [...new Set(w.d.flatMap(d => wsDays(d)))].sort();
/* the entries that still have a day ahead, the nearest first. What passed is not shown any more */
const wsNext = w => w.d.map(d => [d, wsDays(d)[0]]).filter(x => x[1]).sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0).map(x => x[0]);
const WS_DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'], WS_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const WS_EVERY = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];
const wsOff = d => { const off = d.split('!').slice(1); return off.length ? wsDays(d, true).filter(v => off.includes(v.slice(0, 10))) : []; };
const wsDateHe = d => { const [a, b] = d.split('!')[0].split('/'); if (b) { const s = wsWhen(a), e = wsWhen(b), dm = x => `${x.getDate()}.${x.getMonth() + 1}${x - Date.now() > 15e9 ? '.' + x.getFullYear() : ''}`; return `כל ${WS_EVERY[s.getDay()]}${a.length > 10 ? ', ' + a.slice(11) : ''}, ${s - Date.now() > 6048e5 ? `מ־${dm(s)} ` : ''}עד ${dm(e)}${wsOff(d).length ? `, חוץ מ־${wsOff(d).map(v => dm(wsWhen(v))).join(', ')}` : ''}`; } const x = wsWhen(d); return `${WS_DAYS[x.getDay()]} ${x.getDate()}.${x.getMonth() + 1}${d.length > 10 ? ', ' + d.slice(11) : ''}`; };
/* the short row says only the town. The whole address is on the workshop's page */
function wsTown(m, w) {
  const t = w.w.trim(); if (!t) return '';
  const known = new Set([...CITY_N.flatMap(c => [c.n, ...c.n.split('-').slice(0, 1)]).map(cityKey), cityKey(m.city)].filter(Boolean)), parts = t.split(/[,;|\/\n]|\s[-–]\s/).map(x => x.trim()).filter(Boolean).reverse();
  const hit = parts.find(x => known.has(cityKey(x))); if (hit) return hit.replace(/\.$/, '');
  if (parts.length < 2 && !/\d/.test(t)) return t;   /* "קיבוץ כרמיה", "מגיעים אליכם" */
  for (const x of parts) { const v = x.replace(/[.\s]+$/, '').split(/\s+/); for (let i = 1; i < v.length; i++) { const end = v.slice(i).join(' '); if (known.has(cityKey(end))) return end; } }
  return m.city || parts.find(x => !/\d/.test(x)) || '';
}
const wsPrice = w => !w.p ? 'מחיר בפנייה' : /^\d[\d,.]*(\s*[-–]\s*\d[\d,.]*)?(\s+ל\D*)?$/.test(w.p) ? w.p.replace(/^[\d,.]+(\s*[-–]\s*[\d,.]+)?/, '$& ₪') : w.p;
const wsRow = (m, w, act = 'workshop', extra = '') => {
  const meta = [wsPrice(w), wsTown(m, w), w.l].filter(Boolean).join(' · '), n = w.ph.length;
  return `<button type="button" class="wsitem" data-act="${act}" data-v="${esc(m.id)}" data-k="${esc(w.i)}"><b>${esc(wsName(w))}</b>${svg(UI.back)}${meta ? `<span class="mt">${esc(meta)}</span>` : ''}${extra}${n ? `<span class="ph">${w.ph.slice(0, 4).map((p, i) => `<span><img ${smAttrs(p)} alt="" loading="lazy" decoding="async">${i === 3 && n > 4 ? `<i>+${n - 3}</i>` : ''}</span>`).join('')}</span>` : ''}</button>`; };
const wsAskText = (m, w) => w ? `היי ${firstName(m)}, ראיתי בבהזמנה את הסדנה ״${wsName(w)}״. אשמח לשמוע פרטים.` : `היי ${firstName(m)}, ראיתי בבהזמנה שיש לך סדנאות. אשמח לשמוע פרטים.`;
const wsAskHref = (m, w) => m.contact ? `${m.contact.wa}?text=${encodeURIComponent(wsAskText(m, w))}` : m.email ? `mailto:${m.email}?subject=${encodeURIComponent(w ? `הסדנה ״${wsName(w)}״` : 'הסדנאות שלך')}&body=${encodeURIComponent(wsAskText(m, w))}` : '';
function workshopSection(m) {
  if (!m.workshops) return '';
  const list = wsAll(m), href = wsAskHref(m);
  const body = list.length ? `<div class="wslist">${list.map(w => wsRow(m, w)).join('')}</div>`
    : `<p class="muted">${esc(m.name)}: יש סדנאות. אפשר לשאול על הפרטים.</p>${href ? `<a class="btn ghost block" href="${esc(href)}" ${OUT}>לשאול על סדנה</a>` : ''}`;
  return `<details class="wsdrop" data-m="${esc(m.id)}"${WS_OPEN.has(String(m.id)) || (m.wsOnly && !WS_SEEN.has(String(m.id))) ? ' open' : ''}><summary>סדנאות</summary><div class="wsbody">${body}</div></details>`;
}
/* a workshop's own address: #workshop=<maker>.<workshop> */
const WSL_RE = /^#workshop=([0-9a-fA-F-]{36})\.([a-z0-9]{1,12})$/;
const wsUrl = () => { const x = WSL_RE.exec(location.hash); return x ? { s: 'workshop', id: x[1], w: x[2] } : null; };
const wsLink = (id, w) => location.origin + location.pathname + '#workshop=' + id + '.' + w;
const wsOf = c => { const m = c.s === 'workshop' ? makerById(c.id) : null, w = m && m.workshops ? wsAll(m).find(x => x.i === c.w) : null; return w ? { m, w } : null; };
/* the dates on a month page, in a sheet */
const WC = { d: [], y: 0, m: 0 };
const wcAt = d => { const x = wsWhen(d); return x.getFullYear() * 12 + x.getMonth(); };
function wcHTML() {
  const at = WC.y * 12 + WC.m, first = new Date(WC.y, WC.m, 1).getDay(), days = new Date(WC.y, WC.m + 1, 0).getDate(), t = new Date(), day0 = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  const mine = WC.d.filter(d => wcAt(d) === at), on = new Set(mine.map(d => +d.slice(8, 10)));
  const step = (v, off, label, cls = '') => `<button type="button" class="round ${cls}" data-act="wcstep" data-v="${v}" aria-label="${label}" ${off ? 'disabled' : ''}>${svg(UI.back)}</button>`;
  let g = WS_DAYS.map(x => `<span class="wd">${x}</span>`).join('') + '<span></span>'.repeat(first);
  for (let i = 1; i <= days; i++) { const x = new Date(WC.y, WC.m, i); g += `<span class="${on.has(i) ? 'on' : x < day0 ? 'past' : ''}${+x === +day0 ? ' now' : ''}">${i}</span>`; }
  return `<div class="wcal-h">${step(-1, at <= wcAt(WC.d[0]), 'החודש הקודם')}<h3 aria-live="polite">${WS_MONTHS[WC.m]} ${WC.y}</h3>${step(1, at >= wcAt(WC.d[WC.d.length - 1]), 'החודש הבא', 'fwd')}</div>
    <div class="wcal-g" aria-hidden="true">${g}</div>${mine.length ? `<ul class="wsdates">${mine.map(d => `<li>${wsDateHe(d)}</li>`).join('')}</ul>` : '<p class="muted" style="margin:0">אין מועדים בחודש הזה.</p>'}`;
}
document.addEventListener('scroll', e => { const g = e.target; if (!g || !g.classList || !g.classList.contains('wgal')) return; const n = g.parentNode.querySelector('.wgal-n b'); if (n) { const one = g.firstElementChild.offsetWidth + 4, end = Math.abs(g.scrollLeft) + g.clientWidth >= g.scrollWidth - 4; n.textContent = end ? g.children.length : Math.round(Math.abs(g.scrollLeft) / one) + 1; } }, true);
const okUrl = u => { u = String(u || '').trim(); if (!/^https:\/\/[^\s]{4,280}$/.test(u)) return ''; try { return new URL(u).protocol === 'https:' ? u : ''; } catch (e) { return ''; } };
const contactActs = m => m.contact || m.email ? `<span class="macts">${m.contact ? `<a class="cbtn wa" href="${esc(waHref(m))}" ${OUT} aria-label="${esc(`שליחת וואטסאפ ל${firstName(m)}`)}">${svg(UI.wa)}</a><a class="cbtn" href="${esc(m.contact.tel)}" aria-label="${esc(`התקשרות אל ${firstName(m)}`)}">${svg(UI.phone)}</a>` : ''}${m.email ? `<a class="cbtn" href="${esc(mailHref(m))}" aria-label="${esc(`שליחת מייל ל${firstName(m)}`)}">${svg(UI.mail)}</a>` : ''}</span>` : '';
/* favourite makers: a signed-in buyer marks makers with a heart; a signed-out tap opens the buyer sign-up sheet */
const FAV = { ids: new Set(), uid: '', st: 'idle', busy: new Set() };
const favOn = id => FAV.ids.has(String(id));
const favBtn = m => `<button type="button" class="cbtn fav" data-act="fav" data-v="${esc(m.id)}" aria-pressed="${favOn(m.id)}" aria-label="${esc(favOn(m.id) ? `הסרת ${firstName(m)} מהמועדפים` : `הוספת ${firstName(m)} למועדפים`)}">${svg(UI.heart)}</button>`;
const favLink = m => `<button type="button" class="quiet fav" data-act="fav" data-v="${esc(m.id)}" aria-pressed="${favOn(m.id)}">${svg(UI.heart)}<span>${favOn(m.id) ? 'במועדפים' : 'להוסיף למועדפים'}</span></button>`;
const cardActs = m => `<span class="macts">${favBtn(m)}${contactActs(m).replace(/^<span class="macts">|<\/span>$/g, '')}</span>`;
const realAv = m => `<span class="av">${m.portrait || m.photos[0] ? rImg(m.portrait || m.photos[0]) : `<span class="ini">${esc(initials(m.name))}</span>`}</span>`;
const wsTag = m => m.workshops ? `<span class="wstag">${m.wsOnly ? 'רק סדנאות' : 'גם סדנאות'}</span>` : '';
const realRow = (m, h = esc, extra = '') => `<div class="mrow"><button type="button" class="mmain" data-act="rmaker" data-v="${esc(m.id)}">${realAv(m)}<span class="info"><span class="nm">${h(m.name)}</span><span class="small muted">${h(craftsLine(m))}${m.city ? ` · ${h(m.city)}` : ''}</span>${wsTag(m)}${extra || (m.story ? `<span class="small clamp">${esc(m.story)}</span>` : '')}</span></button>${cardActs(m)}</div>`;
const makerCard = m => { const pic = m.portrait || m.photos[0];
  return `<div class="mcard"><button type="button" class="mopen" data-act="rmaker" data-v="${esc(m.id)}"><span class="mpic">${pic ? rImg(pic, '') : `<span class="ini" aria-hidden="true">${esc(initials(m.name))}</span>`}</span><span class="mcap">${wsTag(m)}<span class="nm">${esc(m.name)}</span><span class="sub">${esc(craftsLine(m))}${m.city ? ` · ${esc(m.city)}` : ''}</span></span></button>${favBtn(m)}</div>`; };
const makerGrid = list => `<div class="mgrid">${list.map(makerCard).join('')}</div>`;
const emptyMakers = () => `<div class="s-empty"><p class="say">עוד אין כאן יוצרים, האתר חדש.</p>${AU.maker ? '' : JOINED ? '<p class="small muted">אחרי האישור הפרופיל יופיע כאן.</p>'
  : `<p class="small muted">יוצרים? ספרו לנו על העבודה. אחרי האישור הפרופיל יופיע כאן.</p>
  <button type="button" class="btn" data-act="join">להצטרף כיוצרים</button>`}</div>`;
/* the makers' order is mixed, not alphabetical, so everyone gets a turn at the top. Each maker holds a random place; going to the home page or the makers page deals new places.
   Going back keeps them, so the list is where you left it */
let MIX = new Map();
const mixAt = id => { if (!MIX.has(id)) MIX.set(id, Math.random()); return MIX.get(id); };
const byMix = (a, b) => mixAt(a.id) - mixAt(b.id);
function remix() { MIX = new Map(); REAL.list.sort(byMix); }
function makersBlock(list, limit) {
  const st = realState();
  if (st === 'loading') return '<p class="muted ldp" role="status">טוענים את היוצרים</p>';
  if (st === 'failed') return '<p class="note">הרשימה לא נטענה. נסו לרענן את הדף.</p>';
  if (!REAL.list.length) return emptyMakers();
  const shown = limit ? list.slice(0, limit) : list;
  return `${makerGrid(shown)}${limit && list.length > limit ? `<button type="button" class="link" data-act="tab" data-v="makers">לכל היוצרים</button>` : ''}`;
}

