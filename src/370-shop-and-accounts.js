/* ---------- shop, accounts, tracking ----------
   Everything new goes through dbq(): one helper, one pattern. A view or function that does not exist yet (the database update not applied)
   answers "gone" and the screen shows a friendly empty state; the network being down answers "off" and the screen offers a retry. Nothing here can blank an existing screen. */
const LB = 'listing-photos';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const BAD_CHARS = new RegExp('[\x00-\x08\x0b-\x1f\x7f-\x9f' + [0x2028, 0x2029, 0x200b].map(c => String.fromCharCode(c)).join('') + '-' + String.fromCharCode(0x200f) + String.fromCharCode(0x202a) + '-' + String.fromCharCode(0x202e) + String.fromCharCode(0x2066) + '-' + String.fromCharCode(0x2069) + String.fromCharCode(0xfeff) + ']', 'g');
const cleanText = (s, n = 200) => Array.from(String(s == null ? '' : s).replace(BAD_CHARS, ' ').replace(/\s+/g, ' ').trim()).slice(0, n).join('').trim();
const cleanBlock = (s, n = 2000) => Array.from(String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(BAD_CHARS, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()).slice(0, n).join('');
const NF = new Intl.NumberFormat('he-IL');
const priceText = p => p === null ? 'מחיר בפנייה' : p === 0 ? 'חינם' : '₪' + NF.format(p);
const priceHTML = p => p === null || p === 0 ? esc(priceText(p)) : `<bdi dir="ltr">${esc(priceText(p))}</bdi>`;
const intOrNull = v => v === null || v === undefined || v === '' ? null : Number.isInteger(+v) && +v >= 0 && +v <= 999999999 ? +v : null;
const isGone = e => { if (!e) return false; const c = String(e.code || ''), st = String(e.status || e.statusCode || ''), m = String(e.message || '');
  return /^(42P01|PGRST205|PGRST202|42883)$/.test(c) || st === '404' || (/could not find the (table|function)|schema cache|relation .* does not exist|function .* does not exist/i.test(m) && !/column/i.test(m)); };
const NO_NET = 'אין חיבור לשרת כרגע. נסו שוב, או עברו לרשת אחרת.';
const isOff = e => !!e && (!navigator.onLine || /failed to fetch|networkerror|network request failed|load failed/i.test(String(e.message || '')));
/* a list that grows: the database gives at most 1,000 rows an answer and says nothing about the rest, so it is read page by page.
   The order must be unique, or rows could repeat or be missed between pages. A page that fails is asked once more; if it fails again the answer is an error */
async function dbAll(run, max = 20000) {
  const out = [], PG = 1000;
  for (let from = 0; from < max; from += PG) {
    const page = () => dbq(s => run(s).range(from, from + PG - 1));
    let r = await page(); if (r.error && !r.gone && from) r = await page();
    if (r.error) return r;
    const d = Array.isArray(r.data) ? r.data : []; out.push(...d); if (d.length < PG) break;
  }
  return { data: out, error: null };
}
async function dbq(run) {
  if (!SB) return { data: null, error: { message: 'no client' }, off: true };
  try { const r = await run(SB); if (r && r.error) return { data: null, error: r.error, gone: isGone(r.error), off: isOff(r.error) }; return { data: r ? r.data : null, error: null }; }
  catch (e) { return { data: null, error: e, off: true }; }
}
/* plain Hebrew for what the database says (the codes and constraint names are in the two client specs) */
function friendly(e, kind = '') {
  if (!e) return '';
  const c = errCode(e), m = String(e.message || '') + ' ' + String(e.details || '');
  if (isOff(e)) return 'אין חיבור כרגע. נסו שוב.';
  if (/own review/.test(m)) return 'אי אפשר לכתוב ביקורת על עצמכם.';
  if (/already reviewed/.test(m)) return 'כבר כתבתם על היוצר הזה בחודש האחרון.';
  if (c === 'P0001' || /busy, try again/i.test(m)) return kind === 'status' ? 'יש עומס כרגע, נסו שוב בעוד דקה.' : 'יש עומס כרגע, נסו שוב בעוד כמה דקות.';
  if (c === '22023') {
    if (/bad status change/i.test(m)) return 'אי אפשר לעבור לסטטוס הזה. רעננו ונסו שוב.';
    if (/offer note required/i.test(m)) return 'כתבו הערה קצרה להצעה.';
    if (/request closed/i.test(m)) return kind === 'edit' ? 'הבקשה נסגרה, אי אפשר לערוך אותה.' : 'מי שביקש סגר את הבקשה.';
    if (/bad craft|too many crafts/i.test(m)) return 'אחד התחומים לא נראה נכון. בחרו שוב מהרשימה.';
    if (/bad title/i.test(m)) return 'כתבו מה תרצו שיכינו בשבילכם, עד 120 תווים.';
    if (/text too long/i.test(m)) return 'הפרטים ארוכים מדי. קצרו קצת.';
    if (/due too long/i.test(m)) return 'השדה ״עד מתי״ ארוך מדי. קצרו קצת.';
    if (/bad contact/i.test(m)) return 'המייל או הטלפון לא נראים נכון. בדקו שוב.';
    if (/maker not approved/i.test(m)) return 'היוצר הזה עדיין לא מאושר.';
    if (/request not open/i.test(m)) return 'הבקשה סגורה או לא קיימת.';
  }
  if (c === '23514') {
    if (/listings_title_ck/.test(m)) return 'הכותרת צריכה להיות בין 2 ל־80 תווים.';
    if (/listings_desc_ck/.test(m)) return 'התיאור ארוך מדי (עד 1500 תווים).';
    if (/listings_price_ck/.test(m)) return 'כתבו את המחיר כמספר שלם.';
    if (/listings_photos_ck/.test(m)) return 'צריך בין תמונה אחת ל־10 תמונות.';
    if (/makers_photos_ck/.test(m)) return 'אפשר עד 50 תמונות בפרופיל.';
    if (/request_routes_note_ck/.test(m)) return 'ההערה ארוכה מדי (עד 500 תווים).';
    if (/request_routes_price_ck/.test(m)) return 'כתבו את המחיר כמספר שלם.';
    if (/requests_token_ck/.test(m)) return 'הפעולה לא הושלמה. רעננו את הדף ונסו שוב.';
  }
  if (c === '23505') {
    if (/request_routes_uq/.test(m)) return 'כבר נשלח ליוצר הזה.';
    return 'כבר יש יוצר מאושר עם אותו מייל או טלפון.';
  }
  if (c === '23503') return 'הפעולה לא הושלמה. רעננו את הדף ונסו שוב.';
  if (c === '42501' || /^40[13]$/.test(c) || /row-level security|permission denied|not allowed/i.test(m)) return /new row violates row-level/i.test(m) ? 'החשבון הזה עדיין לא מאושר כיוצר.' : 'אין לך הרשאה לפעולה הזו. התחברו שוב ונסו שוב.';
  return 'לא הצלחנו, נסו שוב.';
}
function storageErr(e) {
  const c = errCode(e), m = String((e && e.message) || '');
  if (isOff(e)) return 'אין חיבור כרגע.';
  if (c === '413' || /exceeded the maximum|too large/i.test(m)) return 'התמונה גדולה מדי.';
  if (c === '415' || /mime type|not supported/i.test(m)) return 'אפשר להעלות רק JPG, PNG או WEBP.';
  if (/bucket not found/i.test(m) || (c === '404' && /bucket/i.test(m))) return 'העלאת תמונות עדיין לא זמינה.';
  if (c === '403' || /row-level security/i.test(m)) return 'אין אפשרות להעלות את התמונה.';
  return 'התמונה לא עלתה.';
}
const stChip = (t, k = '') => `<span class="st${k ? ' ' + k : ''}">${esc(t)}</span>`;
const craftTags = list => `<span class="tags">${(list || []).map(c => `<span class="tag">${esc(craftText(c, ''))}</span>`).join('')}</span>`;
const firstOf = n => cleanText(n, 40).split(' ')[0] || '';
const canJoin = () => !JOINED && !AU.maker;
const newToken = () => {
  try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* older browsers */ }
  try { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; } catch (e) { /* last resort */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
};

/* ---- the shop (public_listings): 24 per page, sold pieces stay in the grid, muted, after the available ones of each loaded page ---- */
const LCOLS = 'id,title,description,price_ils,photos,availability,created_at,maker_id,maker_name,maker_city,maker_craft,maker_craft_other,maker_portrait,contact_phone,contact_email';
const LPAGE = 24;
const SHOP = { gone: false };
const LST = new Map(), LFETCH = {};
const shopOf = c => SHOP[c] || (SHOP[c] = { list: [], page: 0, more: false, st: 'idle', busy: false });
const SHOP_CR = new Set();
function normListing(r) {
  if (!r || !r.id) return null;
  return { id: String(r.id), title: cleanText(r.title, 80) || 'ללא כותרת', desc: cleanBlock(r.description, 1500), price: intOrNull(r.price_ils), photos: (Array.isArray(r.photos) ? r.photos : []).map(String).filter(okPath).slice(0, 10), sold: r.availability === 'sold',
    created: String(r.created_at || ''), makerId: String(r.maker_id || ''), mname: cleanText(r.maker_name, 80), mcity: cleanText(r.maker_city, 60), mcraft: String(r.maker_craft || '').slice(0, 20), mother: cleanOther(r.maker_craft_other), mportrait: okPath(r.maker_portrait) ? String(r.maker_portrait) : '',
//@@live
    phone: contactPhone(r.contact_phone), email: contactEmail(r.contact_email) };
//@@beta
    phone: contactPhone(r.contact_phone) || __bzBeta.contact(r.contact_email), email: contactEmail(r.contact_email) };
//@@end
}
const shopState = c => { const sh = shopOf(c); return !CFG_ON ? 'ready' : SHOP.gone ? 'gone' : sh.st === 'idle' ? (AD.failed ? 'failed' : 'loading') : sh.st; };
function shopChanged() { const s = cur().s; if (s === 'shop' || s === 'home' || s === 'listing') render(); else if (s === 'search') runSearch(); }
async function loadShop(craft = 'all', more = false) {
  if (!CFG_ON || !SB || SHOP.gone) return;
  const sh = shopOf(craft); if (sh.busy || (more && !sh.more)) return;
  sh.busy = true; if (!more) { sh.st = 'loading'; sh.err = ''; }
  const page = more ? sh.page + 1 : 0;
  const r = await dbq(s => { let q = s.from('public_listings').select(LCOLS).order('created_at', { ascending: false }).order('id', { ascending: false }); if (craft !== 'all') q = q.eq('maker_craft', craft); return q.range(page * LPAGE, page * LPAGE + LPAGE - 1); });
  sh.busy = false;
  if (r.gone) { SHOP.gone = true; sh.st = 'gone'; }
  else if (r.error || !Array.isArray(r.data)) { if (more) sh.err = 'failed'; else sh.st = 'failed'; }
  else {
    const rows = r.data.map(normListing).filter(Boolean); rows.forEach(l => { LST.set(l.id, l); if (craft === 'all') SHOP_CR.add(l.mcraft); });
    const seen = new Set(sh.list.map(l => l.id)), add = rows.filter(l => !seen.has(l.id)).sort((a, b) => a.sold - b.sold);
    sh.list = more ? sh.list.concat(add) : add; sh.page = page; sh.more = r.data.length === LPAGE; sh.st = 'ready'; sh.err = '';
    sh.focus = more && add[0] ? add[0].id : '';
  }
  shopChanged();
  searchSweep(craft);
  if (sh.focus) { const b = document.querySelector(`.lcard[data-v="${CSS.escape(sh.focus)}"]`); if (b) b.focus({ preventScroll: true }); sh.focus = ''; }
}
/* the search looks through every creation, not only the first page: while the search screen is open, the rest of the pages load quietly one after another (up to a limit) */
function searchSweep(craft = 'all') { const sh = shopOf('all'); if (craft === 'all' && sh.more && !sh.busy && !sh.err && sh.page < 40 && !SHOP.gone && cur().s === 'search') loadShop('all', true); }
const searchSweeping = () => { const sh = shopOf('all'); return CFG_ON && !SHOP.gone && (sh.st === 'loading' || (sh.st === 'ready' && sh.more && !sh.err && sh.page < 40) || (sh.st === 'idle' && !AD.failed)); };
async function fetchListing(id) {
  if (LFETCH[id] === 'loading' || !SB) return; LFETCH[id] = 'loading';
  const r = await dbq(s => s.from('public_listings').select(LCOLS).eq('id', id).limit(1));
  if (r.gone) SHOP.gone = true;
  const l = !r.error && Array.isArray(r.data) && r.data.length ? normListing(r.data[0]) : null;
  if (l) LST.set(l.id, l); LFETCH[id] = l ? 'ok' : r.error ? 'failed' : 'missing'; if (cur().s === 'listing' && cur().id === id) render();
}
const lcard = (l, h = esc) => `<button type="button" class="lcard${l.sold ? ' sold' : ''}" data-act="listing" data-v="${esc(l.id)}"><span class="lph">${l.photos[0] ? rImg(l.photos[0], '', LB) : '<span class="art"></span>'}${l.sold ? '<span class="st badge">נמכר</span>' : ''}</span><span class="lt">${h(l.title)}</span><span class="small lp">${priceHTML(l.price)}</span><span class="small muted">${h(l.mname)}</span></button>`;
const lskel = n => `<div class="lgrid" role="status" aria-label="טוענים את היצירות">${Array.from({ length: n }, () => '<div class="lcard sk" aria-hidden="true"><span class="lph"><span class="art"></span></span><span class="lt">&nbsp;</span><span class="small">&nbsp;</span></div>').join('')}</div>`;
const askMore = '<div class="askline"><button type="button" class="link" data-act="tab" data-v="post">לא מצאתם? כתבו בקשה</button></div>';
const emptyShop = () => `<div class="s-empty"><p class="say">עוד אין כאן יצירות.</p><p class="small muted">יוצרים מאושרים יציגו כאן יצירות.</p>${canJoin() ? '<button type="button" class="btn" data-act="join">להצטרף כיוצרים</button>' : ''}</div>`;
function shopBody() {
  const c = S.scraft, sh = shopOf(c), st = shopState(c);
  if (st === 'loading') return lskel(4);
  if (st === 'gone') return '<div class="s-empty"><p class="say">היצירות יעלו בקרוב.</p><button type="button" class="btn" data-act="tab" data-v="post">לכתוב בקשה</button></div>';
  if (st === 'failed') return '<div class="s-empty"><p class="say">היצירות לא נטענו.</p><p class="small muted">בדקו את החיבור ונסו שוב.</p><button type="button" class="btn" data-act="shopretry">לנסות שוב</button></div>';
  if (!sh.list.length) return c === 'all' ? emptyShop() : `<p class="empty">עוד אין יצירות בתחום הזה.</p>${askMore}`;
  return `<div class="lgrid">${sh.list.map(l => lcard(l)).join('')}</div>${sh.err ? '<p class="note" role="alert">לא הצלחנו לטעון עוד. נסו שוב.</p>' : ''}${sh.more ? `<button type="button" class="btn ghost block" data-act="shopmore" ${sh.busy ? 'disabled' : ''}>${sh.busy ? 'טוענים' : 'עוד'}</button>` : ''}${askMore}`;
}
function homeStrip() {
  if (!CFG_ON || SHOP.gone) return '';
  const ls = shopOf('all').list.filter(l => !l.sold).slice(0, 6); if (!ls.length) return '';
  return `<section aria-labelledby="h-new"><div class="sec-head"><h2 class="sec-title" id="h-new">יצירות חדשות</h2><button type="button" class="link" data-act="tab" data-v="shop">לכל היצירות</button></div><div class="hstrip">${ls.map(l => lcard(l)).join('')}</div></section>`;
}
function searchListings(q) {
  const terms = parseQuery(q); if (!terms.length || SHOP.gone) return [];
  return shopOf('all').list.map(l => ({ l, ts: termScores(terms, [[l.title, 3], [l.mname, 2], [craftText(l.mcraft, l.mother) + ' ' + (CRAFT_WORDS[l.mcraft] || ''), 2], [l.mcity, 1], [l.desc, 1]]) }))
    .filter(x => x.ts.strong.every(Boolean)).sort((a, b) => b.ts.reduce((p, n) => p + n, 0) - a.ts.reduce((p, n) => p + n, 0)).map(x => x.l);
}
const waListing = l => `${l.phone.wa}?text=${encodeURIComponent(`היי ${firstOf(l.mname)}, ראיתי את ״${l.title}״ בבהזמנה. אפשר לשמוע עוד?`)}`;
const mailListing = l => `mailto:${l.email}?subject=${encodeURIComponent('לגבי ״' + l.title + '״ בבהזמנה')}`;
function listingScreen({ id }) {
  const l = LST.get(id);
  if (!l) return `${head('<span class="sr">יצירה</span>')}<div class="stack g">${LFETCH[id] === 'missing' || SHOP.gone ? '<p class="empty">לא מצאנו את היצירה הזו. ייתכן שהיא כבר לא מוצגת.</p>' : LFETCH[id] === 'failed' ? '<div class="s-empty"><p>היצירה לא נטענה. בדקו את החיבור.</p><button type="button" class="btn" data-act="lretry" data-v="' + esc(id) + '">לנסות שוב</button></div>' : '<p class="muted ldp" role="status">טוענים</p>'}</div>`;
  const m = REAL.list.find(x => x.id === l.makerId);
  const av = l.mportrait ? `<span class="av">${rImg(l.mportrait, '')}</span>` : `<span class="av"><span class="ini">${esc(initials(l.mname))}</span></span>`;
  const contact = l.sold ? `<div class="askline"><p>היצירה הזו נמכרה.</p><button type="button" class="link" data-act="tab" data-v="post">אפשר לבקש יצירה דומה</button></div>`
    : l.phone || l.email ? `<div class="contact">${l.phone ? `<a class="cbtn2 wa" href="${esc(waListing(l))}" ${OUT} aria-label="שליחת הודעה בוואטסאפ">${svg(UI.wa)}</a><a class="cbtn2" href="${esc(l.phone.tel)}" aria-label="התקשרות בטלפון">${svg(UI.phone)}</a>` : ''}${l.email ? `<a class="cbtn2" href="${esc(mailListing(l))}" aria-label="שליחת מייל">${svg(UI.mail)}</a>` : ''}</div>`
    : `<div class="askline"><button type="button" class="link" data-act="tab" data-v="post">כתבו בקשה</button></div>`;
  return `${head(`<span class="sr">${esc(l.title)}</span>`)}
    ${l.photos.length ? `<div class="pwrap"><div class="pscroll" id="pscroll" tabindex="0" role="group" aria-label="${esc(`תמונות של ${l.title}`)}">${l.photos.map((p, i) => `<div class="slide">${rImg(p, `${l.title}, ${i + 1}`, LB, true)}</div>`).join('')}</div>${l.photos.length > 1 ? `<span class="pcount" id="pcount" dir="ltr" aria-hidden="true">1 / ${l.photos.length}</span>` : ''}</div>` : ''}
    <div class="stack tight g">
      <div class="ltop"><h2 class="display l-title">${esc(l.title)}</h2><p class="l-price">${priceHTML(l.price)}${l.sold ? ` ${stChip('נמכר', 'badge-inline')}` : ''}</p></div>
      ${l.desc ? `<p class="rstory">${esc(l.desc)}</p>` : ''}
      <div class="panel"><div class="face-row">${av}<div><b>${esc(l.mname)}</b><div class="small muted">${esc(craftText(l.mcraft, l.mother))}${l.mcity ? ` · ${esc(l.mcity)}` : ''}</div></div></div>
        ${m ? `<button type="button" class="link" data-act="rmaker" data-v="${esc(m.id)}">לפרופיל של ${esc(firstOf(l.mname))}</button>` : ''}</div>
      ${contact}
      <p class="note">את המחיר ואת המסירה מסכמים ישירות עם מי שיצר את היצירה.</p>
    </div>`;
}
document.addEventListener('scroll', e => { const t = e.target; if (t && t.id === 'pscroll') { const c = document.getElementById('pcount'); if (c) { const n = t.children.length, w = t.clientWidth || 1; c.textContent = `${Math.min(n, Math.round(Math.abs(t.scrollLeft) / w) + 1)} / ${n}`; } } }, true);

/* ---- who is signed in: the database decides (my_maker); the screen only follows. Cosmetic: RLS is the security ---- */
const MCOLS = 'id,name,city,craft,crafts,craft_other,story,photos,portrait,phone_public,email_public,status,created_at';
const freshAU = () => ({ st: 'none', uid: '', rows: [], maker: null, probe: '', inbox: { list: [], st: 'idle', more: false, busy: false, open: '', seenSet: new Set() }, my: { list: [], st: 'idle', more: false, busy: false } });
let AU = freshAU();
const ME = { tab: 'inbox' };
const ME_SCREENS = ['mine', 'mebuyer', 'memaker', 'myws'];
const meRedraw = () => { if (ME_SCREENS.includes(cur().s)) render(); };
const WANTS_KEY = 'behazmana.wantsMe';
const wantsMe = () => { try { const t = +localStorage.getItem(WANTS_KEY); return !!t && Date.now() - t < 3600000; } catch (e) { return false; } };
const setWantsMe = () => { try { localStorage.setItem(WANTS_KEY, String(Date.now())); } catch (e) { /* ignore */ } };
const clearWantsMe = () => { try { localStorage.removeItem(WANTS_KEY); } catch (e) { /* ignore */ } };
const meUrl = () => /(^|#)me([&#]|$)/.test(location.hash) || ((/access_token=/.test(location.hash)) && wantsMe());
/* #inbox, the link in the "new request" mail: straight to the maker's inbox, also after signing in on the way */
const inboxUrl = () => location.hash === '#inbox';
let INBOX_LINK = false;
function openInbox() { INBOX_LINK = true; ME.tab = 'inbox'; S.stack = [{ s: 'home' }, { s: 'mine' }, { s: 'memaker' }]; BH = 1; }
function meMode() {
  if (!CFG_ON || !AD.session) return 'visitor';
  if (AU.st === 'loading' || AU.st === 'none') return 'loading';
  if (AU.st === 'gone') return 'visitor';
  if (AU.st === 'failed') return 'failed';
  if (AU.maker) return 'maker';
  const pend = AU.rows.some(r => r.status === 'pending'), rej = AU.rows.some(r => r.status === 'rejected');
  return pend ? 'pending' : rej ? 'rejected' : 'nonmaker';
}
async function loadAccountRequests() {
  if (!SB || !AD.session) return;
  const r = await dbq(s => s.from('my_requests').select('token,title,created_at').order('created_at', { ascending: false }).limit(50));
  if (PV !== 'admin') return;
  if (r.gone || r.error || !Array.isArray(r.data) || !r.data.length) return;
  const have = new Set(MYREQ.map(x => x.token)); let add = 0;
  r.data.forEach(x => { const t = String(x.token || '').toLowerCase(); if (UUID_RE.test(t) && !have.has(t)) { MYREQ.push({ token: t, title: cleanText(x.title, 120), createdAt: String(x.created_at || '') }); have.add(t); add++; } });
  if (add) { MYREQ.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))); MYREQ = MYREQ.slice(0, 50); saveMyReq(); meRedraw(); }
}
/* favourites: loaded for the signed-in person, added and removed one at a time (the row is theirs: user_id = their id) */
async function loadFavs() {
  const uid = AD.session && AD.session.user ? String(AD.session.user.id || '') : '';
  if (!SB || !uid) return;
  if (FAV.uid !== uid) { FAV.ids = new Set(); FAV.uid = uid; }
  FAV.st = 'loading';
  const r = await dbq(s => s.from('favorites').select('maker_id').order('created_at', { ascending: false }).limit(500));
  if (!AD.session || String(AD.session.user.id) !== uid) return;
  if (r.error || !Array.isArray(r.data)) { FAV.st = r.gone ? 'gone' : 'failed'; return; }
  FAV.ids = new Set(r.data.map(x => String(x.maker_id))); FAV.st = 'ready';
  await moveHearts(uid, LOCAL_FAVS, FAV.ids, 'favorites', k => ({ maker_id: k }));
  favPaint(); if (cur().s === 'mine') meRedraw();
}
const LOCAL_LIKES = 'behazmana.localLikes', LOCAL_FAVS = 'behazmana.localFavs';
const lsList = k => lsGet(k, Array.isArray, []).filter(x => typeof x === 'string').slice(0, 500);
function loadLocalHearts() { LKS.set = new Set(lsList(LOCAL_LIKES)); LKS.uid = ''; FAV.ids = new Set(lsList(LOCAL_FAVS)); FAV.uid = ''; FAV.st = 'idle'; }
/* a heart with no account: only on this phone (a preview keeps it in memory) */
function localHeart(set, key, storeKey) {
  const first = !set.size && !set.has(key);
  if (set.has(key)) set.delete(key); else set.add(key);
  if (PV === 'admin') lsSet(storeKey, [...set].slice(-500));
  if (first && set.size) toast('נשמר בטלפון הזה');
}
function localHint(asHTML) {
  const n = !AD.session && signinOK() ? LKS.set.size : 0;
  const html = n >= 3 ? `<p class="lhint" id="lhint">שמרתם ${n} תמונות בטלפון הזה. <button type="button" class="link sm" data-act="signupbuyer">להרשמה, כדי לשמור אותן בכל מכשיר</button></p>` : '<span id="lhint" hidden></span>';
  if (asHTML) return html;
  const el = document.getElementById('lhint'); if (el) el.outerHTML = html;
  return '';
}
/* after signing up, what was saved on the phone moves into the account. Whatever could not be saved stays on the phone for next time */
async function moveHearts(uid, storeKey, set, table, rowOf) {
  const local = lsList(storeKey); if (!local.length || PV !== 'admin') return;
  const left = [];
  for (const key of local) {
    if (set.has(key)) continue;
    const r = await dbq(x => x.from(table).insert({ user_id: uid, ...rowOf(key) }));
    if (!r.error || String(r.error.code) === '23505') set.add(key); else if (String(r.error.code) !== '23503') left.push(key);
    if (!AD.session || String(AD.session.user.id) !== uid) return;
  }
  lsSet(storeKey, left);
}
function favPaint(id) {
  document.querySelectorAll(id ? `[data-act="fav"][data-v="${CSS.escape(String(id))}"]` : '[data-act="fav"]').forEach(b => {
    const m = REAL.list.find(x => x.id === b.dataset.v), on = favOn(b.dataset.v), nm = m ? firstName(m) : '';
    b.setAttribute('aria-pressed', String(on));
    if (b.classList.contains('cbtn')) b.setAttribute('aria-label', on ? `הסרת ${nm} מהמועדפים` : `הוספת ${nm} למועדפים`);
    else { const sp = b.querySelector('span'); if (sp) sp.textContent = on ? 'במועדפים' : 'להוסיף למועדפים'; }
  });
}
async function favToggle(id) {
  if (!AD.session) { localHeart(FAV.ids, String(id), LOCAL_FAVS); favPaint(String(id)); if (cur().s === 'mine') meRedraw(); return; }
  if (!SB) return;
  if (PV !== 'admin') { toast(PV_NOTE); return; }
  id = String(id); if (FAV.busy.has(id)) return; FAV.busy.add(id);
  const uid = String(AD.session.user.id), was = favOn(id);
  if (was) FAV.ids.delete(id); else FAV.ids.add(id);
  favPaint(id);
  const r = await dbq(s => was ? s.from('favorites').delete().eq('user_id', uid).eq('maker_id', id) : s.from('favorites').insert({ user_id: uid, maker_id: id }));
  FAV.busy.delete(id);
  if (r.error && !(String(r.error.code) === '23505' && !was)) {
    if (was) FAV.ids.add(id); else FAV.ids.delete(id);
    favPaint(id); toast('לא הצלחנו לשמור. נסו שוב.'); return;
  }
  if (cur().s === 'mine') meRedraw();
}
function favBody() {
  const list = REAL.list.filter(m => favOn(m.id));
  return list.length ? makerGrid(list)
    : FAV.st === 'loading' ? '<p class="muted ldp" role="status">טוענים</p>'
    : FAV.st === 'failed' || FAV.st === 'gone' ? '<p class="note">המועדפים לא נטענו.</p>'
    : '<div class="s-empty"><p>עוד אין מועדפים. לחצו על הלב ליד יוצר.</p><button type="button" class="btn small" data-act="tab" data-v="makers">ליוצרים</button></div>';
}
function favoritesHTML() {
  if (!AD.session && !FAV.ids.size) return '';
  const n = REAL.list.filter(m => favOn(m.id)).length;
  return meCard(UI.heart, 'יוצרים מועדפים', n, favBody(), 'h-fav');
}
//@@beta
/* ---------- someone who signed in as a maker: the site opens for them only after their page is filled in and sent (details, their own picture, pictures of works) ----------
   What the person chose is kept in their account (bz_role), so another phone or a reload does not get around it, and on this device until the account answers.
   'maker': has not sent yet. 'sent', 'buyer': nothing to ask. If the database does not answer nobody is locked. The owner and the previews never are */
const MK_KEY = 'behazmana.role';
const mkRole = () => { const u = AD.session && AD.session.user; if (!u) return ''; const o = lsGet(MK_KEY, x => !!x && x.uid === String(u.id), null); return o ? String(o.role) : String((u.user_metadata || {}).bz_role || ''); };
async function mkSet(role) {
  const u = AD.session && AD.session.user; if (!u || !SB || PV !== 'admin' || isOwner() || mkRole() === role) return;
  const uid = String(u.id); lsSet(MK_KEY, { uid, role }); u.user_metadata = { ...(u.user_metadata || {}), bz_role: role };
  try { const { error } = await SB.auth.updateUser({ data: { bz_role: role } }); if (!error && mkRole() === role) localStorage.removeItem(MK_KEY); } catch (e) { /* this device remembers it */ }
}
const mkLocked = () => CFG_ON && PV === 'admin' && !!AD.session && !isOwner() && mkRole() === 'maker' && AU.st === 'ready' && !AU.rows.length;
const MK_OK = ['joined', 'radmin'];
/* called before every drawing: wherever they were going, they get the form. What was already typed and picked stays */
function mkGate() {
  if (!mkLocked() || MK_OK.includes(cur().s) || (gated() && cur().lock)) return;
  const f = jdForm(); if (f) { f.dataset.typed = '1'; jdSave(f); }
  S.stack = [{ s: 'join', gate: 1, lock: 1 }]; BH = 0; replaceH(location.pathname + location.search); if (HN < 1) { HN = 0; pushH(); }
}
/* the same, when nothing else is about to be drawn */
function mkGo() {
  if (!mkLocked() || MK_OK.includes(cur().s) || (gated() && cur().lock)) return;
  if (document.getElementById('sheet').hidden) render(true); else closeSheetThen(() => render(true));
}
const mkFill = () => { const u = AD.session && AD.session.user, put = (id, v) => { const i = document.getElementById(id); if (i && !i.value && v) i.value = String(v).slice(0, i.maxLength > 0 ? i.maxLength : 120); }; if (u) { put('j-name', myName()); put('j-email', u.email); } };
/* a new account that came in without saying who they are (Google at the top of the sign-up, or a code from "כניסה"): asked once */
function whoAsk(n = 0) {
  const u = AD.session && AD.session.user; if (u && (isOwner() || mkRole())) return;
  if (PV !== 'admin' || rvWant() || SI.rv || RV_GO) return;
  if (!u || AU.st === 'loading' || AU.st === 'none' || !document.getElementById('sheet').hidden) { if (n < 20) setTimeout(() => whoAsk(n + 1), 300); return; }
  const first = Date.parse(u.email_confirmed_at || u.created_at), last = Date.parse(u.last_sign_in_at);   /* the very first sign-in (both times are the server's) */
  if (AU.st !== 'ready' || AU.rows.length || !(Math.abs(last - first) < 120000) || cur().s === 'join' || cur().s === 'joined' || cur().s === 'radmin') return;
  authGo('ask');
}
//@@end
async function loadMe(force) {
  const uid = AD.session && AD.session.user ? String(AD.session.user.id || '') : '';
  if (!SB || !uid) return;
  if (!force && AU.uid === uid && (AU.st === 'loading' || AU.st === 'ready')) return;
  if (AU.uid !== uid) AU = freshAU();
//@@live
  AU.uid = uid; AU.st = 'loading'; meRedraw(); loadAccountRequests(); loadFavs(); loadPhotoLikes();
  let r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme,socials,gives_workshops,workshop_info,workshop_photos,address,workshops').order('created_at', { ascending: false }));
//@@beta
  AU.uid = uid; AU.st = 'loading'; meRedraw(); loadAccountRequests(); loadFavs(); loadPhotoLikes(); loadCols();
  let r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme,socials,gives_workshops,workshop_info,workshop_photos,address,addr_lat,addr_lon,workshops').order('created_at', { ascending: false }));
  if (r.error && !r.off) r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme,socials,gives_workshops,workshop_info,workshop_photos,address,addr_lat,addr_lon').order('created_at', { ascending: false }));
//@@end
  if (r.error && !r.off) r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme,socials,gives_workshops,workshop_info,workshop_photos,address').order('created_at', { ascending: false }));
  if (r.error && !r.off) r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme,socials,gives_workshops,workshop_info,workshop_photos').order('created_at', { ascending: false }));
  if (r.error && !r.off) r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme,socials,gives_workshops,workshop_info').order('created_at', { ascending: false }));
  if (r.error && !r.off) r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme,socials').order('created_at', { ascending: false }));
  if (r.error && !r.off) r = await dbq(s => s.from('my_maker').select(MCOLS + ',phone,reviews_url,theme').order('created_at', { ascending: false }));
  if (r.error && !r.off) r = await dbq(s => s.from('my_maker').select(MCOLS).order('created_at', { ascending: false }));
  if (!AD.session || String(AD.session.user.id) !== uid) return;
  if (r.gone) { AU.st = 'gone'; AU.probe = 'gone'; }
  else if (r.error || !Array.isArray(r.data)) AU.st = 'failed';
  else {
//@@live
    AU.rows = r.data.filter(x => x && x.id).map(x => ({ id: String(x.id), name: cleanText(x.name, 80), city: cleanText(x.city, 60), craft: String(x.craft || ''), crafts: Array.isArray(x.crafts) ? x.crafts.map(String).slice(0, 6) : [], other: cleanOther(x.craft_other), story: cleanBlock(x.story, 1000), photos: Array.isArray(x.photos) ? x.photos.map(String).filter(okPath) : [], portrait: okPath(x.portrait) ? String(x.portrait) : '', phonePublic: !!x.phone_public, emailPublic: !!x.email_public, phone: String(x.phone || ''), hasAddress: 'address' in x, address: cleanText(x.address, 120), hasSocials: 'socials' in x, socials: cleanSocials(x.socials), hasWorkshops: 'gives_workshops' in x, workshops: !!x.gives_workshops, wsOnly: !!x.gives_workshops && isWsOnly(cleanBlock(x.workshop_info, 600)), workshopInfo: cleanBlock(x.workshop_info, 600), hasWsPhotos: 'workshop_photos' in x, wsPhotos: wsList(x.workshop_photos), hasWsList: 'workshops' in x, wsl: wsClean(x.workshops), theme: THEMES[x.theme] ? x.theme : 'stone', status: String(x.status || '') }));
//@@beta
    AU.rows = r.data.filter(x => x && x.id).map(x => ({ id: String(x.id), name: cleanText(x.name, 80), city: cleanText(x.city, 60), craft: String(x.craft || ''), crafts: Array.isArray(x.crafts) ? x.crafts.map(String).slice(0, 6) : [], other: cleanOther(x.craft_other), story: cleanBlock(x.story, 1000), photos: Array.isArray(x.photos) ? x.photos.map(String).filter(okPath) : [], portrait: okPath(x.portrait) ? String(x.portrait) : '', phonePublic: !!x.phone_public, emailPublic: !!x.email_public, phone: String(x.phone || ''), hasAddress: 'address' in x, address: cleanText(x.address, 120), hasGeo: 'addr_lat' in x, geo: geoOf(x.addr_lat, x.addr_lon), hasSocials: 'socials' in x, socials: cleanSocials(x.socials), hasWorkshops: 'gives_workshops' in x, workshops: !!x.gives_workshops, wsOnly: !!x.gives_workshops && isWsOnly(cleanBlock(x.workshop_info, 600)), workshopInfo: cleanBlock(x.workshop_info, 600), hasWsPhotos: 'workshop_photos' in x, wsPhotos: wsList(x.workshop_photos), hasWsList: 'workshops' in x, wsl: wsClean(x.workshops), theme: THEMES[x.theme] ? x.theme : 'stone', status: String(x.status || '') }));
//@@end
    AU.maker = AU.rows.find(x => x.status === 'approved') || null; AU.st = 'ready';
    if (AU.maker) { if (ME_SCREENS.includes(cur().s)) { S.stack = S.stack.map(x => ({ ...x })); } loadInbox(); }
  }
//@@live
  meRedraw();
//@@beta
  if (mkLocked()) mkGo(); else meRedraw();
//@@end
}
/* is the maker login there at all? Asked once, without signing in: a missing view answers 404, a present one answers 401 */
async function probeMe() {
  if (!CFG_ON || !SB || AU.probe || AD.session) return;
  AU.probe = 'busy'; const r = await dbq(s => s.from('my_maker').select('id').limit(1)); AU.probe = r.gone ? 'gone' : 'ok'; if (r.gone) meRedraw();
}
const signinOK = () => CFG_ON && AU.probe !== 'gone';
/* sign up and sign in, side by side. Nothing once signed in */
/* home masthead, top right: one small "כניסה" link (its sheet links on to sign-up), only for someone not signed in */
const mastAuth = () => AD.session ? '' : signinOK() ? '<button type="button" class="link mast-auth" data-act="signin">כניסה</button>' : canJoin() ? '<button type="button" class="link mast-auth" data-act="signup">הרשמה</button>' : '';
const authPair = () => { if (AD.session) return ''; const up = canJoin() || signinOK(); return up || signinOK() ? `<div class="authpair">${up ? '<button type="button" class="btn ghost" data-act="signup">הרשמה</button>' : ''}${signinOK() ? '<button type="button" class="btn ghost" data-act="signin">כניסה</button>' : ''}</div>` : ''; };

/* ---- the maker's inbox (my_inbox) ---- */
const IBCOLS = 'route_id,request_id,route_status,seen_at,offer_note,offer_price_ils,routed_at,title,crafts,text,due,contact,created_at,request_status';
const IBNEW = 'city,delivery,occasion,due_date';
const IBPAGE = 20;
//@@live
const normIb = r => ({ route: String(r.route_id), rid: String(r.request_id || ''), rs: String(r.route_status || 'sent'), offerNote: r.offer_note == null ? '' : cleanBlock(r.offer_note, 500), offerPrice: intOrNull(r.offer_price_ils), routedAt: String(r.routed_at || ''), title: cleanText(r.title, 120), crafts: Array.isArray(r.crafts) ? r.crafts.map(c => String(c).slice(0, 30)) : [], text: cleanBlock(r.text, 2000), due: cleanText(r.due, 80), contact: r.contact == null ? '' : String(r.contact).slice(0, 120), created: String(r.created_at || ''), rstatus: String(r.request_status || ''), edited: r.edited_at ? String(r.edited_at) : '', city: r.city || '', delivery: Array.isArray(r.delivery) ? r.delivery : [], occasion: r.occasion || '', due_date: r.due_date || '', err: '' });
//@@beta
const normIb = r => ({ route: String(r.route_id), rid: String(r.request_id || ''), rs: String(r.route_status || 'sent'), offerNote: r.offer_note == null ? '' : cleanBlock(r.offer_note, 500), offerPrice: intOrNull(r.offer_price_ils), routedAt: String(r.routed_at || ''), title: cleanText(r.title, 120), crafts: Array.isArray(r.crafts) ? r.crafts.map(c => String(c).slice(0, 30)) : [], text: cleanBlock(r.text, TEXT_MAX), due: cleanText(r.due, 80), contact: r.contact == null ? '' : String(r.contact).slice(0, 120), created: String(r.created_at || ''), rstatus: String(r.request_status || ''), edited: r.edited_at ? String(r.edited_at) : '', city: r.city || '', delivery: Array.isArray(r.delivery) ? r.delivery : [], occasion: r.occasion || '', due_date: r.due_date || '', err: '' });
//@@end
async function loadInbox(more) {
  const ib = AU.inbox; if (!SB || !AU.maker || ib.busy) return;
  ib.busy = true; if (!more && !ib.list.length) ib.st = 'loading'; ib.err = ''; meRedraw();
  const from = more ? ib.list.length : 0, q = cols => s => s.from('my_inbox').select(cols).order('routed_at', { ascending: false }).range(from, from + IBPAGE - 1);
  let r = await dbq(q(IBCOLS + ',edited_at,' + IBNEW));
  if (r.error && !r.gone && !r.off) r = await dbq(q(IBCOLS + ',edited_at'));
  if (r.error && !r.gone && !r.off) r = await dbq(q(IBCOLS));   /* edited_at arrives with the newest database update */
  ib.busy = false;
  if (r.gone) ib.st = 'gone';
  else if (r.error || !Array.isArray(r.data)) { if (more) ib.err = 'failed'; else ib.st = 'failed'; }
  else { const rows = r.data.filter(x => x && x.route_id).map(normIb); ib.list = more ? ib.list.concat(rows) : rows; ib.more = r.data.length === IBPAGE; ib.st = 'ready'; }
  meRedraw();
}
function buyerContact(c, title) {
  const raw = String(c || '').trim(); if (!raw) return '';
  const em = contactEmail(raw);
  if (em) return `<div class="contact"><a class="cbtn2" href="${esc(`mailto:${em}?subject=${encodeURIComponent('לגבי הבקשה שלך בבהזמנה: ' + oneLine(title, 80))}`)}" aria-label="שליחת מייל">${svg(UI.mail)}</a></div><p class="small muted"><bdi dir="ltr">${esc(em)}</bdi></p>`;
  const ph = contactPhone(raw);
  if (ph) return `<div class="contact"><a class="cbtn2 wa" href="${esc(`${ph.wa}?text=${encodeURIComponent(`היי, קיבלתי את הבקשה שלך בבהזמנה: ״${oneLine(title, 80)}״. אפשר לדבר על זה?`)}`)}" ${OUT} aria-label="שליחת הודעה בוואטסאפ">${svg(UI.wa)}</a><a class="cbtn2" href="${esc(ph.tel)}" aria-label="התקשרות בטלפון">${svg(UI.phone)}</a></div><p class="small muted"><bdi dir="ltr">${esc(oneLine(raw, 40))}</bdi></p>`;
  return `<p class="note">פרטי הקשר: <span dir="auto">${esc(oneLine(raw, 120))}</span></p>`;
}
const RT_MAKER = { sent: 'חדשה', seen: 'נקראה', thinking: 'בבדיקה', offered: 'הצעתם', declined: 'לא מתאים' };
function inboxCard(it) {
  const open = AU.inbox.open === it.route, closed = it.rstatus === 'closed', rid = esc(it.route);
  const acts = closed ? '<p class="note">הבקשה נסגרה. אפשר לראות, לא להשיב.</p>' : `<div class="row wrap">
      ${it.rs !== 'thinking' && it.rs !== 'offered' ? `<button type="button" class="btn small ghost" data-act="ibthink" data-v="${rid}">אני חושב על זה</button>` : ''}
      ${it.rs === 'offered' ? `<button type="button" class="btn small ghost" data-act="ibthink" data-v="${rid}">אני חושב על זה</button>` : ''}
      <button type="button" class="btn small" data-act="iboffer" data-v="${rid}">${it.rs === 'offered' ? 'לערוך את ההצעה' : 'להציע'}</button>
      ${it.rs !== 'declined' ? `<button type="button" class="btn small ghost" data-act="ibdecline" data-v="${rid}">לא מתאים</button>` : ''}</div>`;
  return `<article class="rq${open ? ' open' : ''}${closed ? ' closed' : ''}"><button type="button" class="rq-head" data-act="ibopen" data-v="${rid}" aria-expanded="${open}">
      <span class="rq-t">${esc(it.title)}</span>
      <span class="row wrap">${stChip(closed ? 'נסגרה' : RT_MAKER[it.rs] || it.rs, closed ? '' : it.rs === 'sent' ? 'new' : it.rs === 'offered' ? 'go' : it.rs === 'declined' ? 'dim' : '')}${it.edited ? stChip(`הבקשה עודכנה ב־${dateHe(it.edited)}`, 'edit') : ''}${craftTags(it.crafts)}</span>
      <span class="small muted">${POST_NAME.test(it.text) ? `מאת ${esc(POST_NAME.exec(it.text)[1])} · ` : ''}${it.due ? `עד מתי: ${esc(it.due)} · ` : ''}הגיעה אליכם ב־${esc(dateHe(it.routedAt))}</span></button>
    ${open ? `<div class="rq-body">${refText(it.text.replace(POST_NAME, '')) ? `<p class="rstory">${esc(refText(it.text.replace(POST_NAME, '')))}</p>` : ''}${refPic(it.text)}${factsHTML(it.due ? { ...it, due_date: '' } : it)}
      ${it.rs === 'offered' ? `<div class="note"><b>ההצעה שלכם:</b> ${esc(it.offerNote)}<br>${priceHTML(it.offerPrice)}</div>` : ''}
      ${closed ? '' : `<div><span class="lbl">פרטי הקשר של מי שביקש</span>${buyerContact(it.contact, it.title)}</div>`}
      ${acts}<p class="form-err" role="alert" ${it.err ? '' : 'hidden'}>${esc(it.err)}</p></div>` : ''}</article>`;
}
function inboxHTML() {
  const ib = AU.inbox;
  if (ib.st === 'loading' || ib.st === 'idle') return '<p class="muted ldp" role="status">טוענים את הבקשות</p>';
  if (ib.st === 'gone') return '<div class="s-empty"><p>תיבת הבקשות תיפתח בקרוב.</p></div>';
  if (ib.st === 'failed') return '<div class="s-empty"><p>הבקשות לא נטענו.</p><button type="button" class="btn" data-act="ibretry">לנסות שוב</button></div>';
  if (!ib.list.length) return '<div class="s-empty"><p class="say">עוד לא הגיעו בקשות.</p><p class="small muted">בקשות שישלחו אליכם יופיעו כאן.</p></div>';
  return `<div class="rq-list">${ib.list.map(inboxCard).join('')}</div>${ib.err ? '<p class="note" role="alert">לא הצלחנו לטעון עוד. נסו שוב.</p>' : ''}${ib.more ? `<button type="button" class="btn ghost block" data-act="ibmore" ${ib.busy ? 'disabled' : ''}>עוד</button>` : ''}`;
}
async function patchRoute(it, payload, cond) {
  const r = await dbq(s => { let q = s.from('request_routes').update(payload).eq('id', it.route); if (cond) q = q.eq('status', cond); return q.select(); });
  if (r.error) return { err: friendly(r.error, 'route') };
  if (!r.data || !r.data.length) return { none: true, err: 'הבקשה לא נמצאה.' };
  const row = r.data[0]; it.rs = String(row.status || it.rs); it.offerNote = row.offer_note == null ? '' : cleanBlock(row.offer_note, 500); it.offerPrice = intOrNull(row.offer_price_ils); return { ok: true };
}
async function routeAct(id, payload, done) {
  const it = AU.inbox.list.find(x => x.route === id); if (!it) return;
  it.err = ''; const r = await patchRoute(it, payload);
  if (r.err) { it.err = r.err; meRedraw(); return r; }
  if (done) done(); meRedraw(); return r;
}
const offerSheet = it => `<form class="sheet-body" data-form="offer" data-v="${esc(it.route)}" novalidate>
    <div><h2 class="sec-title">${it.rs === 'offered' ? 'עריכת ההצעה' : 'להציע'}</h2><p class="small muted" style="margin-top:4px">${esc(it.title)}</p></div>
    <div class="field"><label for="of-note">הערה למי שביקש</label><textarea class="input" id="of-note" name="note" rows="4" maxlength="500" aria-describedby="of-h" aria-required="true">${esc(it.offerNote)}</textarea><span class="hint" id="of-h">למשל: מה תכינו, מאיזה חומר וכמה זמן זה ייקח. עד 500 תווים.</span></div>
    <div class="field"><label for="of-price">מחיר בשקלים <span class="m">(לא חובה)</span></label><input class="input" id="of-price" name="price" inputmode="numeric" dir="ltr" maxlength="9" autocomplete="off" value="${it.offerPrice === null ? '' : it.offerPrice}"><span class="hint">מספר שלם. בלי מחיר, יופיע ״מחיר בפנייה״.</span></div>
    <p class="form-err" id="of-err" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn ghost block" data-act="closesheet">ביטול</button><button type="submit" class="btn block">שליחת ההצעה</button></div></form>`;
async function submitOffer(f, id) {
  const it = AU.inbox.list.find(x => x.route === id), err = f.querySelector('#of-err'); if (!it) return;
  const note = f.querySelector('#of-note').value.trim(), pr = f.querySelector('#of-price').value.replace(/[,\s]/g, '');
  f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  const bad = !note ? ['of-note', 'כתבו הערה קצרה להצעה.'] : Array.from(note).length > 500 ? ['of-note', 'ההערה ארוכה מדי (עד 500 תווים).'] : pr !== '' && (!/^\d{1,9}$/.test(pr)) ? ['of-price', 'כתבו את המחיר כמספר שלם.'] : null;
  if (bad) { const el = f.querySelector('#' + bad[0]); el.setAttribute('aria-invalid', 'true'); err.textContent = bad[1]; err.hidden = false; el.focus(); return; }
  const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
  const r = await patchRoute(it, { status: 'offered', offer_note: note, offer_price_ils: pr === '' ? null : +pr });
  if (r.err) { err.textContent = r.err; err.hidden = false; btn.disabled = false; return; }
  it.err = ''; closeSheet(true); meRedraw(); toast('ההצעה נשלחה');
}

/* ---- the maker's pieces (listings) ---- */
const MLCOLS = 'id,title,description,price_ils,photos,availability,status,admin_note,created_at';
const LS_LABEL = { pending: 'ממתין לאישור', approved: 'מוצג באתר', rejected: 'לא אושר', hidden: 'מוסתר' };
const normMine = r => ({ id: String(r.id), title: cleanText(r.title, 80), desc: cleanBlock(r.description, 1500), price: intOrNull(r.price_ils), photos: (Array.isArray(r.photos) ? r.photos : []).map(String).filter(okPath), sold: r.availability === 'sold', status: String(r.status || 'pending'), note: cleanText(r.admin_note, 300) });
async function loadMyListings(more) {
  const my = AU.my; if (!SB || !AU.maker || my.busy) return;
  my.busy = true; if (!more && !my.list.length) my.st = 'loading'; my.err = ''; meRedraw();
  const from = more ? my.list.length : 0;
  const r = await dbq(s => s.from('listings').select(MLCOLS).eq('maker_id', AU.maker.id).order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, from + LPAGE - 1));
  my.busy = false;
  if (r.gone) my.st = 'gone'; else if (r.error || !Array.isArray(r.data)) { if (more) my.err = 'failed'; else my.st = 'failed'; }
  else { const rows = r.data.filter(x => x && x.id).map(normMine); my.list = more ? my.list.concat(rows) : rows; my.more = r.data.length === LPAGE; my.st = 'ready'; }
  meRedraw();
}
const myCard = l => `<article class="mine-l${l.sold ? ' sold' : ''}"><div class="mine-l-top"><span class="av sq">${l.photos[0] ? rImg(l.photos[0], '', LB) : '<span class="ini">·</span>'}</span>
    <div class="mine-l-info"><b class="lt">${esc(l.title)}</b><span class="small">${priceHTML(l.price)}</span><span class="row wrap">${stChip(LS_LABEL[l.status] || l.status, l.status === 'approved' ? 'go' : l.status === 'rejected' ? 'warn' : l.status === 'hidden' ? 'dim' : '')}${l.sold ? stChip('נמכרה', 'dim') : ''}</span></div></div>
    ${l.status === 'rejected' && l.note ? `<p class="note">מה שכתבנו: ${esc(l.note)}</p>` : ''}
    <div class="row wrap"><button type="button" class="btn small ghost" data-act="mlsold" data-v="${esc(l.id)}">${l.sold ? 'סמנו כזמינה שוב' : 'סמנו כנמכרה'}</button><button type="button" class="btn small ghost" data-act="mledit" data-v="${esc(l.id)}">עריכה</button><button type="button" class="btn small ghost" data-act="mldel" data-v="${esc(l.id)}">מחיקה</button></div></article>`;
function myListingsHTML() {
  const my = AU.my;
  const add = '<button type="button" class="btn block" data-act="mladd">להוסיף יצירה</button>';
  if (my.st === 'idle' || my.st === 'loading') return '<p class="muted ldp" role="status">טוענים את היצירות</p>';
  if (my.st === 'gone') return '<div class="s-empty"><p>היצירות יעלו בקרוב.</p></div>';
  if (my.st === 'failed') return '<div class="s-empty"><p>היצירות לא נטענו.</p><button type="button" class="btn" data-act="mlretry">לנסות שוב</button></div>';
  return `${add}${my.list.length ? `<div class="rq-list">${my.list.map(myCard).join('')}</div>` : '<div class="s-empty"><p class="say">עוד לא הוספתם יצירות.</p><p class="small muted">היצירה תופיע באתר מיד.</p></div>'}${my.err ? '<p class="note" role="alert">לא הצלחנו לטעון עוד. נסו שוב.</p>' : ''}${my.more ? `<button type="button" class="btn ghost block" data-act="mlmore" ${my.busy ? 'disabled' : ''}>עוד</button>` : ''}`;
}
/* the add / edit form. Photos use the same helpers as the join form (preparePhoto, photosHTML, addPhotos): up to 10, as they are, up to 10 MB each. */
const LP = [];                                    // photos of the listing form: { blob, type, name, url, path } (path = already in the bucket)
const LF = { id: '', batch: '', n: 0, active: false, saved: false, pending: null, busy: false };
const MAX_LP = 7;
function clearListingForm(dropUploaded) {
  const orphans = dropUploaded && !LF.saved ? bothFiles(LP.filter(p => p.path && p.fresh).map(p => p.path)).concat(LP.filter(p => !p.path && p.smBase).map(p => `${p.smBase}-sm.jpg`)) : [];
  LP.forEach(p => { if (!p.existing) URL.revokeObjectURL(p.url); }); LP.length = 0;
  Object.assign(LF, { id: '', batch: '', n: 0, active: false, saved: false, pending: null, busy: false });
  if (orphans.length && SB) { try { SB.storage.from(LB).remove(orphans).catch(() => {}); } catch (e) { /* only leaves orphan files */ } }
}
const lPhotosHTML = () => photosHTML(LP, MAX_LP, 'l', 'תמונה של היצירה');
const drawLP = () => { const b = document.getElementById('l-photos'); if (b) b.innerHTML = lPhotosHTML(); };
const lForm = ({ id }) => {
  const ed = !!id, cur0 = ed ? AU.my.list.find(x => x.id === id) : null;
  if (!CONFIG.SELLING) return `${head('יצירה')}<div class="stack g"><p class="empty">אי אפשר להעלות יצירה למכירה כרגע.</p></div>`;
  if (!AU.maker) return `${head('יצירה')}<div class="stack g"><div class="s-empty"><p>הדף הזה למי שנכנס כיוצר.</p><button type="button" class="btn" data-act="tab" data-v="mine">לאזור שלי</button></div></div>`;
  if (ed && !cur0) return `${head('עריכת יצירה')}<div class="stack g"><p class="empty">לא מצאנו את היצירה. חזרו לרשימה ונסו שוב.</p></div>`;
  const v = cur0 || { title: '', desc: '', price: null };
  return `${head(ed ? 'עריכת יצירה' : 'יצירה חדשה')}
  <div class="stack tight g">
    ${ed ? '<p class="note" role="note">השינויים יופיעו באתר מיד.</p>' : '<p class="muted">היצירה תופיע באתר מיד.</p>'}
    <form class="f" data-form="listing" data-v="${esc(id || '')}" novalidate>
      <div class="field"><label for="l-title">שם היצירה</label><input class="input" id="l-title" name="title" maxlength="80" autocomplete="off" aria-required="true" value="${esc(v.title)}"><span class="hint">שם קצר וברור.</span></div>
      <div class="field"><label for="l-desc">תיאור <span class="m">(לא חובה)</span></label><textarea class="input" id="l-desc" name="description" rows="5" maxlength="1500" aria-describedby="l-count">${esc(v.desc)}</textarea><span class="hint" id="l-count">${Array.from(v.desc).length} מתוך 1500</span></div>
      <div class="field"><label for="l-price">מחיר בשקלים</label><input class="input" id="l-price" name="price" inputmode="numeric" dir="ltr" maxlength="9" autocomplete="off" value="${v.price === null || v.price === undefined ? '' : v.price}" ${ed && v.price === null ? 'disabled' : ''} aria-describedby="l-price-h"><span class="hint" id="l-price-h">מספר שלם. המחיר מוצג באתר כמו שכתבתם.</span>
        <label class="opt"><input type="checkbox" id="l-onreq" name="onreq" ${ed && v.price === null ? 'checked' : ''}><span class="grow">מחיר בפנייה</span></label></div>
      <div class="field"><span class="lbl" id="l-ph-l">תמונות ${STAR}<span class="sr">, חובה</span></span><div class="photos" id="l-photos" role="group" aria-labelledby="l-ph-l">${lPhotosHTML()}</div>
        <input type="file" id="l-file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="בחירת תמונות של היצירה">
        <span class="hint" id="l-pmsg" role="status" aria-live="polite">${photoCount(LP, MAX_LP)}</span></div>
      <p class="form-err" id="l-err" role="alert" hidden></p>
      <button class="btn block" type="submit">${ed ? 'שמירת השינויים' : 'פרסום היצירה'}</button>
    </form></div>`;
};
async function submitListing(f) {
  const id = f.dataset.v, err = f.querySelector('#l-err'), mk = AU.maker; if (!mk || LF.busy) return;
  const title = f.querySelector('#l-title').value.trim(), desc = f.querySelector('#l-desc').value.replace(/\r\n?/g, '\n').trim(), onreq = f.querySelector('#l-onreq').checked, pr = f.querySelector('#l-price').value.replace(/[,\s]/g, '');
  f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  const bad = Array.from(title).length < 2 ? ['l-title', 'הכותרת צריכה להיות בין 2 ל־80 תווים.'] : Array.from(desc).length > 1500 ? ['l-desc', 'התיאור ארוך מדי (עד 1500 תווים).']
    : !onreq && pr === '' ? ['l-price', 'כתבו מחיר בשקלים, או סמנו ״מחיר בפנייה״.'] : !onreq && !/^\d{1,9}$/.test(pr) ? ['l-price', 'כתבו את המחיר כמספר שלם.']
    : !LP.length ? ['l-pick', 'הוסיפו לפחות תמונה אחת.'] : LP.length > MAX_LP ? ['l-pick', `אפשר עד ${MAX_LP} תמונות.`] : null;
  if (bad) { const el = f.querySelector('#' + bad[0]) || f.querySelector('.add-photo'); if (el && el.classList.contains('input')) el.setAttribute('aria-invalid', 'true'); err.textContent = bad[1]; err.hidden = false; if (el) el.focus(); return; }
  err.hidden = true;
  const vals = { title, desc, price: onreq ? null : +pr };
  if (id) {
    const old = AU.my.list.find(x => x.id === id); if (!old) return;
    const same = old.title === title && old.desc === desc && old.price === vals.price && LP.length === old.photos.length && LP.every((p, i) => p.existing && p.path === old.photos[i]);
    if (same) { err.textContent = 'לא שיניתם כלום.'; err.hidden = false; return; }
    LF.pending = vals; openSheet(`<div class="sheet-body"><h2 class="sec-title">לשמור את השינויים?</h2><p>השינויים יופיעו באתר מיד.</p><div class="row"><button type="button" class="btn ghost block" data-act="closesheet">ביטול</button><button type="button" class="btn block" data-act="lfconfirm">כן, לשמור</button></div></div>`, 'לשמור את השינויים?'); return;
  }
  await saveListing(f, vals);
}
async function saveListing(f, vals) {
  if (!CONFIG.SELLING) return;
  const id = f.dataset.v, err = f.querySelector('#l-err'), btn = f.querySelector('button[type="submit"]'), mk = AU.maker;
  if (PV !== 'admin') { pvSaveListing(id, vals); return; }
  if (!SB) { err.textContent = 'אין חיבור כרגע. נסו שוב.'; err.hidden = false; return; }
  LF.busy = true; btn.disabled = true; btn.textContent = 'שולחים...'; err.hidden = true;
  let stage = '';
  try {
    LF.batch = LF.batch || newToken();
    for (let i = 0; i < LP.length; i++) {
      const p = LP[i]; if (p.path) continue;   /* already in the bucket (an earlier try, or an old photo): not uploaded again */
      stage = `תמונה ${i + 1} מתוך ${LP.length} (${p.name}) לא עלתה. `; btn.textContent = `מעלים תמונה ${i + 1} מתוך ${LP.length}`;
      /* a fresh name for every upload (a counter, not the place in the list), and a new batch after ten or when a name is taken, so a retry never hits "already exists" */
      let path = '', error = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        let base = p.smBase;
        if (!base) { if (LF.n >= 10) { LF.batch = newToken(); LF.n = 0; } base = `${mk.id}/${LF.batch}-${LF.n++}`; }
        ({ error, path } = await uploadPhoto(LB, base, p));
        if (isTaken(error)) { delete p.smBase; LF.batch = newToken(); LF.n = 0; continue; }
        break;
      }
      if (error) { const ex = new Error(storageErr(error)); ex.storage = true; throw ex; }
      p.path = path; p.fresh = true;
    }
    stage = ''; btn.textContent = 'שומרים...';
    const photos = LP.map(p => p.path);
    if (id) {
      const old = AU.my.list.find(x => x.id === id), patch = {};
      if (old.title !== vals.title) patch.title = vals.title; if (old.desc !== vals.desc) patch.description = vals.desc; if (old.price !== vals.price) patch.price_ils = vals.price;
      if (photos.length !== old.photos.length || photos.some((p, i) => p !== old.photos[i])) patch.photos = photos;
      const { data, error } = await SB.from('listings').update(patch).eq('id', id).select('id');
      if (error) throw error;
      if (!data || data.length !== 1) { const ex = new Error('היצירה לא נמצאה.'); ex.plain = true; throw ex; }
      const gone = old.photos.filter(p => !photos.includes(p)); if (gone.length) { try { SB.storage.from(LB).remove(bothFiles(gone)).catch(() => {}); } catch (e) { /* orphans only */ } }
    } else {
      const { data, error } = await SB.from('listings').insert({ maker_id: mk.id, title: vals.title, description: vals.desc, price_ils: vals.price, photos, availability: 'available' }).select('id');
      if (error) throw error;
      if (!data || !data.length) { const ex = new Error('לא הצלחנו לשמור, נסו שוב.'); ex.plain = true; throw ex; }
    }
  } catch (e) {
    console.warn('listing failed', errCode(e), e); LF.busy = false;
    const msg = e && (e.storage || e.plain) ? e.message : friendly(e);
    showErr(err, id ? 'השינויים לא נשמרו. מה שמילאתם עדיין כאן.' : 'היצירה לא נשלחה. מה שמילאתם עדיין כאן.', stage + msg);
    btn.disabled = false; btn.textContent = id ? 'שמירת השינויים' : 'פרסום היצירה'; return;
  }
  LF.saved = true; LF.busy = false; clearListingForm(false); AU.my.st = 'idle'; AU.my.list = []; ME.tab = 'listings'; loadMyListings();
  if (id) { S.stack = [{ s: 'home' }, { s: 'mine' }, { s: 'memaker' }]; replaceH(); render(true); toast('השינויים נשמרו. היצירה תופיע שוב באתר אחרי שנאשר אותה שוב.'); }
  else { S.stack = [{ s: 'home' }, { s: 'mine' }, { s: 'memaker' }, { s: 'lthanks' }]; replaceH(); render(true); }
}

/* ---- the buyer: requests sent from this device, and what became of them ---- */
const MYREQ_KEY = 'behazmana.myRequests';
let MYREQ = lsGet(MYREQ_KEY, Array.isArray, []).filter(x => x && typeof x.token === 'string' && UUID_RE.test(x.token.toLowerCase()) && typeof x.title === 'string').map(x => ({ token: x.token.toLowerCase(), title: x.title.slice(0, 120), createdAt: String(x.createdAt || '').slice(0, 40) })).slice(0, 50);
const saveMyReq = () => PV !== 'admin' || lsSet(MYREQ_KEY, MYREQ);
const RQ = {}, EDIT = { st: 'unknown', data: null };
const REQ_LABEL = { new: 'עוד לא נשלחה ליוצרים', routed: 'נשלחה ליוצרים', closed: 'נסגרה' };
const RT_BUYER = { sent: 'עוד לא ראה', seen: 'ראה', thinking: 'חושב על זה', offered: 'הציע', declined: 'לא מתאים' };
const reqRedraw = () => { if (cur().s === 'myreq') render(); };
function normReq(d) {
  const routes = (Array.isArray(d.routes) ? d.routes : []).filter(r => r && typeof r === 'object').map(r => ({ id: String(r.maker_id || ''), name: cleanText(r.maker_name, 80), city: cleanText(r.maker_city, 60), craft: String(r.maker_craft || '').slice(0, 20), other: cleanOther(r.maker_craft_other), portrait: okPath(r.maker_portrait) ? String(r.maker_portrait) : '',
    rs: ['sent', 'seen', 'thinking', 'offered', 'declined'].includes(r.route_status) ? r.route_status : 'sent', note: r.offer_note == null ? '' : cleanBlock(r.offer_note, 500), price: intOrNull(r.offer_price_ils), phone: contactPhone(r.contact_phone), email: contactEmail(r.contact_email) }));
//@@live
  return { title: cleanText(d.title, 120), text: cleanBlock(d.text, 2000), crafts: (Array.isArray(d.crafts) ? d.crafts : []).map(c => String(c).slice(0, 30)), due: cleanText(d.due, 80), status: ['new', 'routed', 'closed'].includes(d.status) ? d.status : 'new', created: String(d.created_at || ''), closed: !!d.closed || d.status === 'closed', routes };
//@@beta
  return { title: cleanText(d.title, 120), text: cleanBlock(d.text, TEXT_MAX), crafts: (Array.isArray(d.crafts) ? d.crafts : []).map(c => String(c).slice(0, 30)), due: cleanText(d.due, 80), status: ['new', 'routed', 'closed'].includes(d.status) ? d.status : 'new', created: String(d.created_at || ''), closed: !!d.closed || d.status === 'closed', routes };
//@@end
}
async function loadReq(token) {
  if (PV !== 'admin') return;
  const o = RQ[token] || (RQ[token] = { st: 'loading' }); if (o.busy) return;
  if (!CFG_ON) { o.st = 'gone'; reqRedraw(); return; }
  if (!SB) { o.st = AD.failed ? 'failed' : 'loading'; reqRedraw(); return; }
  o.busy = true; if (!o.data) o.st = 'loading'; o.err = '';
  const r = await dbq(s => s.rpc('request_status', { p_token: token }));
  o.busy = false;
  if (r.gone) o.st = 'gone';
  else if (r.error) { const m = friendly(r.error, 'status'); if (o.data) { o.st = 'ok'; o.err = m; } else { o.st = /עומס/.test(m) ? 'busy' : 'failed'; o.err = m; } }
  else if (r.data === null || r.data === undefined) { o.st = 'unknown'; o.data = null; }
  else if (typeof r.data !== 'object') { o.st = 'failed'; }
  else { o.st = 'ok'; o.data = normReq(r.data); o.at = Date.now(); if (EDIT.st === 'unknown' && !o.data.closed) probeEdit(token); }
  reqRedraw();
}
/* does the edit function exist? Asked once with a real token (no cost): a missing function hides the pencil */
async function probeEdit(token) {
  EDIT.st = 'busy'; const r = await dbq(s => s.rpc('request_for_edit', { p_token: token }));
  EDIT.st = r.gone ? 'gone' : r.error ? 'unknown' : 'ok'; if (r.gone) reqRedraw();
}
const agoText = at => { const n = Math.floor((Date.now() - at) / 60000); return n < 1 ? 'עודכן לפני רגע' : n === 1 ? 'עודכן לפני דקה' : `עודכן לפני ${n} דקות`; };
function myReqsList() {
  const legacy = MINE.filter(x => !MYREQ.some(y => y.title === x.t));
  if (!MYREQ.length && !legacy.length) return `<div class="s-empty"><p>עוד לא שלחתם בקשות מהמכשיר הזה.</p><button class="btn" data-act="tab" data-v="post">לכתוב בקשה</button></div>`;
  return `<ul class="sent-list">${MYREQ.map(x => `<li><button type="button" class="entry" data-act="myreq" data-v="${esc(x.token)}"><span class="t">${esc(x.title)}</span><span class="small muted">נשלחה ב־${esc(dateHe(x.createdAt))}</span></button></li>`).join('')}${legacy.map(x => `<li class="plain"><span class="t">${esc(x.t)}</span><span class="small muted">נשלחה ב־${esc(dateHe(x.d))}</span></li>`).join('')}</ul>
    <p class="small muted" style="margin-top:10px">הרשימה נשמרת רק במכשיר הזה. ניקוי נתוני הדפדפן יסתיר אותה.</p>`;
}
const pencilBtn = () => `<button type="button" class="round" data-act="rqedit" aria-label="עריכת הבקשה">${svg(UI.pencil)}</button>`;
function myReqScreen({ token }) {
  const loc = MYREQ.find(x => x.token === token), o = RQ[token] || { st: 'loading' }, d = o.data;
  if (!loc) return `${head('הבקשה שלי')}<div class="stack g"><p class="empty">הבקשה הזו לא שמורה במכשיר הזה.</p></div>`;
  const closed = !!(d && d.closed), canEdit = d && !closed && EDIT.st !== 'gone';
  const oth = d ? POST_OTHER.exec(d.text) : null, bodyText = d ? refText(d.text.replace(POST_NAME, '').replace(POST_OTHER, '').trim()) : '';
  const title = d ? d.title : loc.title;
  let state;
  if (o.st === 'loading') state = '<p class="muted ldp" role="status">טוענים את מצב הבקשה</p>';
  else if (o.st === 'gone') state = '<p class="note" role="note">המעקב עוד לא פעיל. הבקשה נשמרה אצלנו, ונעדכן כשהמעקב יתחיל.</p>';
  else if (o.st === 'unknown') state = `<div class="panel"><p><b>הבקשה לא נמצאה יותר.</b></p><p class="small muted">אפשר שהיא נמחקה. אם אתם רוצים, נסירו אותה מהרשימה במכשיר הזה.</p><button type="button" class="btn ghost" data-act="rqremove" data-v="${esc(token)}">הסרה מהרשימה</button></div>`;
  else if (o.st === 'failed' || o.st === 'busy') state = `<div class="panel"><p>${esc(o.err || 'לא הצלחנו לטעון את מצב הבקשה.')}</p><button type="button" class="btn" data-act="rqrefresh">לנסות שוב</button></div>`;
  else state = '';
  const routes = d ? (d.routes.length ? d.routes.map(r => {
    const m = REAL.list.find(x => x.id === r.id), av = r.portrait ? `<span class="av">${rImg(r.portrait, '')}</span>` : `<span class="av"><span class="ini">${esc(initials(r.name))}</span></span>`;
    const who = `${av}<span class="info"><span class="nm">${esc(r.name)}</span><span class="small muted">${esc(craftText(r.craft, r.other))}${r.city ? ` · ${esc(r.city)}` : ''}</span></span>`;
    return `<li class="route ${r.rs}"><div class="route-top">${m ? `<button type="button" class="mmain" data-act="rmaker" data-v="${esc(m.id)}">${who}</button>` : `<span class="mmain">${who}</span>`}${stChip(RT_BUYER[r.rs], r.rs === 'offered' ? 'go' : r.rs === 'declined' ? 'dim' : r.rs === 'sent' ? '' : 'seen')}</div>
      ${r.rs === 'offered' ? `<div class="note"><b>ההצעה:</b> ${esc(r.note)}<br>${priceHTML(r.price)}</div>` : ''}
      ${closed && r.rs === 'offered' && m ? `<div class="row"><button type="button" class="btn small ghost" data-act="rvwrite" data-v="${esc(m.id)}">איך היה? ספרו על ${esc(firstOf(r.name))}</button></div>` : ''}
      ${r.rs !== 'declined' && (r.phone || r.email) ? `<div class="contact">${r.phone ? `<a class="cbtn2 wa" href="${esc(`${r.phone.wa}?text=${encodeURIComponent(`היי ${firstOf(r.name)}, כתבתי בבהזמנה בקשה: ״${oneLine(title, 80)}״. אשמח לדבר.`)}`)}" ${OUT} aria-label="שליחת הודעה בוואטסאפ">${svg(UI.wa)}</a><a class="cbtn2" href="${esc(r.phone.tel)}" aria-label="התקשרות בטלפון">${svg(UI.phone)}</a>` : ''}${r.email ? `<a class="cbtn2" href="${esc(`mailto:${r.email}?subject=${encodeURIComponent('הבקשה שלי בבהזמנה: ' + oneLine(title, 80))}`)}" aria-label="שליחת מייל">${svg(UI.mail)}</a>` : ''}</div>` : ''}</li>`; }).join('') : '') : '';
  return `${head('הבקשה שלי', canEdit ? pencilBtn() : '')}
  <div class="stack tight g">
    ${o.saved ? '<p class="form-ok" role="status"><b>נשמר.</b> היוצרים יראו את העדכון.</p>' : ''}
    <div class="order zig"><span class="stamp">${esc(d ? REQ_LABEL[d.status] : 'הבקשה')}</span><h2 class="sub-title">${esc(title)}</h2>
      ${d ? `${bodyText ? `<p class="rstory">${esc(bodyText)}</p>` : ''}${refPic(d.text)}<dl class="specs"><div><dt>תחום</dt><dd>${esc(d.crafts.map(c => c === 'other' && oth ? `אחר: ${cleanText(oth[1], 60)}` : craftText(c, '')).join(', ') || '-')}</dd></div><div><dt>עד מתי</dt><dd>${esc(d.due || 'גמיש')}</dd></div><div><dt>נשלחה</dt><dd>${esc(dateHe(d.created || loc.createdAt))}</dd></div></dl>` : `<dl class="specs"><div><dt>נשלחה</dt><dd>${esc(dateHe(loc.createdAt))}</dd></div></dl>`}</div>
    ${state}
    ${d ? `<section aria-labelledby="h-routes"><div class="sec-head"><h2 class="sec-title small" id="h-routes" style="margin:0">ליוצרים שהבקשה הגיעה אליהם</h2></div>
      ${d.routes.length ? `<ul class="route-list">${routes}</ul>` : `<p class="muted">${closed ? 'הבקשה נסגרה.' : 'עוד לא נשלחה ליוצרים.'}</p>`}</section>
      <div class="row wrap"><button type="button" class="chip" data-act="rqrefresh" ${o.busy ? 'disabled' : ''}>רענון</button><span class="small muted" role="status">${o.err ? esc(o.err) : o.at ? agoText(o.at) : ''}</span></div>
      ${closed ? '' : '<p class="small muted">סגרתם עם יוצר, או שהבקשה כבר לא רלוונטית?</p><button type="button" class="btn ghost block" data-act="rqclose">לסגור את הבקשה</button>'}` : (o.st === 'gone' || o.st === 'unknown') ? '' : ''}
  </div>`;
}
/* an open request refreshes when its screen opens, when the tab becomes visible again, and once a minute while it is visible */
function rqAuto() { const c = cur(); if (c.s !== 'myreq' || document.visibilityState !== 'visible') return; const o = RQ[c.token]; if (o && o.data && o.data.closed) return; if (MYREQ.some(x => x.token === c.token)) loadReq(c.token); }
document.addEventListener('visibilitychange', rqAuto);
setInterval(() => { const c = cur(); if (c.s === 'myreq' && document.visibilityState === 'visible') { const o = RQ[c.token]; if (o && o.st === 'ok' && !(o.data && o.data.closed)) loadReq(c.token); } }, 60000);
/* edit */
const POST_OTHER = /(?:^|\n)תחום נוסף: ([^\n]*)$/;
const POST_NAME = /^מאת: ([^\r\n]*)(?:\r?\n|$)/;
const editScreen = ({ token }) => {
  const e = EDIT.data;
  if (!e || e.token !== token) return `${head('עריכת הבקשה')}<div class="stack g"><div class="s-empty"><p>לא הצלחנו לפתוח את העריכה.</p><button type="button" class="btn" data-act="back">חזרה</button></div></div>`;
  return `${head('עריכת הבקשה')}<div class="stack tight g">${postForm({ edit: true, token, vals: e })}</div>`;
};
async function submitEdit(f) {
  const d = Object.fromEntries(new FormData(f)), token = f.dataset.v, err = f.querySelector('#p-err'), btn = f.querySelector('button[type="submit"]');
//@@live
  const v = readPost(f); if (v.bad) { showBad(f, v.bad); return; }
//@@beta
  let v = readPost(f); if (v.bad) { showBad(f, v.bad); return; }
//@@end
  err.hidden = true; btn.disabled = true; btn.textContent = 'שומרים...';
//@@beta
  try { await refUpload(f, btn); } catch (e) { showErr(err, 'התמונות להשראה לא עלו. מה שכתבתם עדיין כאן.', sendWhy(e)); btn.disabled = false; btn.textContent = 'שמירת השינויים'; return; }
  btn.textContent = 'שומרים...'; v = readPost(f);
//@@end
  const r = await dbq(s => s.rpc('update_request', { p_token: token, p_title: v.title, p_crafts: v.crafts, p_text: v.text, p_due: v.due, p_contact: v.contact }));
  const fail = m => { showErr(err, 'השינויים לא נשמרו. מה שכתבתם עדיין כאן.', m); btn.disabled = false; btn.textContent = 'שמירת השינויים'; };
  if (r.gone) { EDIT.st = 'gone'; return fail('העריכה עוד לא פעילה.'); }
  if (r.error) return fail(friendly(r.error, 'edit'));
  if (r.data !== true) return fail('הבקשה לא נמצאה.');
  const loc = MYREQ.find(x => x.token === token); if (loc) { loc.title = v.title.slice(0, 120); saveMyReq(); }
//@@live
  const o = RQ[token] || (RQ[token] = { st: 'loading' }); o.saved = true; EDIT.data = null;
//@@beta
  const o = RQ[token] || (RQ[token] = { st: 'loading' }); o.saved = true; EDIT.data = null; RF.tok = '';
//@@end
  back(); loadReq(token); toast('נשמר');
}

