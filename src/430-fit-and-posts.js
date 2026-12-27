/* ---------- the makers who fit a request: sort and filter by fit, distance and reviews ---------- */
const MT = { crafts: [], city: '', sort: 'fit', dist: 0, stars: 0, only: true, open: false };
const RATE = { loaded: false, map: {} };
async function loadRatings() {
  if (!SB || RATE.loaded) return;
  const r = await dbAll(s => s.from('public_reviews').select('maker_id,stars').order('id'));
  if (r.error || !Array.isArray(r.data)) return;
  const m = {}; r.data.forEach(x => { const k = String(x.maker_id), v = Math.min(5, Math.max(1, (+x.stars) | 0)); (m[k] || (m[k] = { sum: 0, n: 0 })); m[k].sum += v; m[k].n++; });
  Object.values(m).forEach(x => { x.avg = x.sum / x.n; }); RATE.map = m; RATE.loaded = true; drawMatch(); drawPick();
}
const fmtAvg = v => v.toFixed(1).replace('.0', '');
/* ----- who people turn to: one number per maker (requests that reached them and contact taps), never shown: it only weighs a little when a buyer chooses.
   Until add-popularity.sql is run there is no such view, and nothing of this counts or is sent ----- */
const POP = { st: '', on: false, map: {} };
async function loadPopularity() {
  if (!SB || POP.st) return;
  POP.st = 'busy';
  const r = await dbAll(s => s.from('public_maker_popularity').select('maker_id,n,is_new').order('maker_id'));
  if (r.error || !Array.isArray(r.data)) { POP.st = r.gone ? 'off' : ''; return; }
  POP.map = {}; r.data.forEach(x => { POP.map[String(x.maker_id)] = { n: Math.max(0, +x.n || 0), fresh: !!x.is_new }; });
  POP.st = 'ready'; POP.on = true;
  drawPick();
}
/* a tap on WhatsApp, phone or mail of a maker: once a day per maker on this device. The owner, the maker and a preview are not counted */
function trackContact(mid) {
  if (!POP.on || !SB || PV !== 'admin' || isOwner() || !mid || (AU.maker && AU.maker.id === mid)) return;
  const day = new Date().toISOString().slice(0, 10);
  let seen; try { seen = JSON.parse(localStorage.getItem('behazmana.reached') || '{}'); } catch (e) { seen = {}; }
  if (seen.day !== day || !Array.isArray(seen.ids)) seen = { day, ids: [] };
  if (seen.ids.includes(mid)) return;
  seen.ids.push(mid); try { localStorage.setItem('behazmana.reached', JSON.stringify(seen)); } catch (e) { /* counted once more at most */ }
  try { SB.rpc('track_maker_contact', { p_maker: mid }).then(() => {}, () => {}); } catch (e) { /* a count is never worth an error */ }
}
let REACH_ID = '';
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a || !/^(tel:|mailto:|https:\/\/(wa\.me|api\.whatsapp\.com)\/)/.test(a.getAttribute('href') || '')) return;
  const c = cur();
  if (a.closest('.reach')) trackContact(REACH_ID);
  else if (DPO && a.closest('.dp') && a.matches('[data-write]')) { const x = DPO.list[DPO.at]; if (x) trackContact(x.m.id); }
  else if ((c.s === 'rmaker' && a.closest('#view')) || (c.s === 'workshop' && a.closest('#askbar'))) trackContact(c.id);
}, true);
function matchList() {
  const bp = MT.city ? cityPoint(MT.city) : null, want = MT.crafts;
  let rows = REAL.list.map(m => {
    const cr = mcrafts(m), fit = want.length ? want.filter(c => cr.includes(c)).length / want.length : 1, mp = cityPoint(m.city), km = bp && mp ? kmBetween(bp, mp) : null, rt = RATE.map[m.id] || null;
    return { m, fit, km, rt };
  });
  if (MT.only && want.length) rows = rows.filter(x => x.fit > 0);
  if (MT.dist && bp) rows = rows.filter(x => x.km === null || x.km <= MT.dist);
  if (MT.stars) rows = rows.filter(x => x.rt && x.rt.avg >= MT.stars);
  const nl = (a, b) => (a === null ? 1e9 : a) - (b === null ? 1e9 : b), byRt = (a, b) => (b.rt ? b.rt.avg : -1) - (a.rt ? a.rt.avg : -1) || (b.rt ? b.rt.n : 0) - (a.rt ? a.rt.n : 0), byName = (a, b) => a.m.name.localeCompare(b.m.name, 'he');
  rows.sort(MT.sort === 'near' ? (a, b) => nl(a.km, b.km) || byRt(a, b) : MT.sort === 'rating' ? (a, b) => byRt(a, b) || nl(a.km, b.km) : MT.sort === 'name' ? byName : (a, b) => b.fit - a.fit || nl(a.km, b.km) || byRt(a, b));
  return rows;
}
function matchResults() {
  const st = realState();
  if (st === 'loading') return '<p class="muted ldp" role="status">טוענים את היוצרים</p>';
  if (st === 'failed') return '<p class="note">הרשימה לא נטענה. נסו לרענן את הדף.</p>';
  if (!REAL.list.length) return emptyMakers();
  const rows = matchList(), bp = MT.city ? cityPoint(MT.city) : null;
  const hint = MT.city && !bp ? '<p class="small muted">לא זיהינו את העיר. בחרו מהרשימה.</p>' : !MT.city && (MT.sort === 'near' || MT.dist) ? '<p class="small muted">כתבו עיר, לחישוב מרחק.</p>' : '';
  if (!rows.length) return `${hint}<p class="empty">אין התאמה לסינון.</p>`;
  const list = rows.map(({ m, fit, km, rt }) => {
    const parts = [MT.crafts.length ? (fit === 1 ? 'מתאים לבקשה' : fit > 0 ? 'מתאים לחלק מהתחומים' : '') : '', km !== null ? `כ־${km} ק״מ ממך` : '', rt ? `${fmtAvg(rt.avg)} מתוך 5 (${rt.n})` : ''].filter(Boolean);
    return realRow(m, esc, parts.length ? `<span class="small">${esc(parts.join(' · '))}</span>` : '');
  }).join('');
  return `${hint}<div class="mlist">${list}</div>`;
}
function drawMatch() {
  const el = document.getElementById('mt-results'); if (!el) return;
  el.innerHTML = matchResults();
  const fb = document.getElementById('mt-btn'); if (fb) fb.innerHTML = mtLabel();
  const c = document.getElementById('mt-count'); if (c) { const n = REAL.loaded ? matchList().length : 0; c.textContent = REAL.loaded && !n ? 'אין יוצרים שמתאימים' : ''; }
}
const mtOn = () => (MT.crafts.length ? 1 : 0) + (MT.city ? 1 : 0) + (MT.sort !== 'fit' ? 1 : 0) + (MT.dist ? 1 : 0) + (MT.stars ? 1 : 0);
const mtLabel = () => `סינון${mtOn() ? ` <span class="cnt" aria-label="${mtOn()} פעילים">${mtOn()}</span>` : ''}`;
SCREENS.match = () => `${head('יוצרים שמתאימים לכם')}
  <div class="stack tight g">
    <button type="button" class="btn small ghost mt-btn" id="mt-btn" data-act="mtfilter" aria-expanded="${!!MT.open}" aria-controls="mt-panel">${mtLabel()}</button>
    <div id="mt-panel" class="mt-panel" ${MT.open ? '' : 'hidden'}>
    <fieldset class="field"><legend class="lbl">תחום</legend><div class="filters" style="flex-wrap:wrap;overflow:visible" role="group" aria-label="תחום הבקשה">${Object.entries(CRAFTS).map(([k, v]) => `<button type="button" data-act="mtcraft" data-v="${k}" aria-pressed="${MT.crafts.includes(k)}">${v}</button>`).join('')}</div>
      <label class="opt"><input type="checkbox" data-mt="only" ${MT.only ? 'checked' : ''}><span class="grow">רק יוצרים בתחומים שבחרתי</span></label></fieldset>
    <div class="field"><label for="mt-city">עיר מגורים</label><input class="input" id="mt-city" data-mt="city" data-city maxlength="60" autocomplete="off" value="${esc(MT.city)}"></div>
    <div class="field"><label for="mt-sort">סדר</label><select class="input" id="mt-sort" data-mt="sort">${[['fit', 'התאמה לבקשה'], ['near', 'הכי קרוב אליי'], ['rating', 'דירוג גבוה'], ['name', 'לפי שם']].map(([k, l]) => `<option value="${k}" ${MT.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="mt-dist">מרחק</label><select class="input" id="mt-dist" data-mt="dist">${[[0, 'לא משנה'], [25, 'עד 25 ק״מ'], [50, 'עד 50 ק״מ'], [100, 'עד 100 ק״מ']].map(([k, l]) => `<option value="${k}" ${MT.dist === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="mt-stars">דירוג</label><select class="input" id="mt-stars" data-mt="stars">${[[0, 'לא משנה'], [4, '4 ומעלה'], [4.5, '4.5 ומעלה']].map(([k, l]) => `<option value="${k}" ${MT.stars === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <button type="button" class="btn small mt-done" data-act="mtfilter">להציג את היוצרים</button>
    </div>
    <p class="small muted" id="mt-count" role="status" aria-live="polite">${REAL.loaded && !matchList().length ? 'אין יוצרים שמתאימים' : ''}</p>
    <div id="mt-results">${matchResults()}</div>
    <button class="btn block" data-act="tab" data-v="post">לכתוב בקשה</button>
  </div>`;
document.addEventListener('change', e => {
  const t = e.target, k = t && t.dataset && t.dataset.mt; if (!k) return;
  if (k === 'only') MT.only = t.checked; else if (k === 'city') MT.city = String(t.value || '').trim().slice(0, 60); else if (k === 'sort') MT.sort = ['fit', 'near', 'rating', 'name'].includes(t.value) ? t.value : 'fit'; else if (k === 'dist') MT.dist = +t.value || 0; else if (k === 'stars') MT.stars = +t.value || 0;
  drawMatch();
});
SCREENS.sent = ({ demo, tr, ns, em, to }) => `${head('<span class="sr">הבקשה</span>')}
    <div class="stack g"><div class="thanks zig"><span class="stamp">${demo ? 'הדגמה' : 'התקבל'}</span><h2 class="display">${demo ? 'זו הייתה הדגמה.' : WAITING() ? 'נרשמתם. תודה.' : to ? (to.ok ? 'הבקשה נשלחה.' : 'הבקשה נשמרה.') : 'תודה, קיבלנו.'}</h2>
      <p>${demo ? 'שום דבר לא נשלח ולא נשמר.' : (WAITING() ? 'שמרנו את מה שכתבתם. נחזור אליכם כשנמצא יוצר.' : to && to.ok ? 'היא מחכה ליוצרים שבחרתם באזור שלהם.' : to ? '' : 'שמרנו את הבקשה.')}</p>${pickSentHTML(to)}
      ${demo || WAITING() ? '' : ns ? '<p class="small muted">הבקשה לא נשמרה במכשיר, ולכן לא תופיע ברשימה שלכם.</p>' : tr ? '<p class="small muted">שמרנו אותה במכשיר, ושם תראו מה קרה איתה.</p><button class="btn" data-act="toreqs">הבקשות שלי</button>' : '<button class="btn" data-act="tab" data-v="mine">הבקשות שלי</button>'}${REAL.list.length && !to ? '<button class="btn ghost" data-act="matchsent">לראות יוצרים שמתאימים לבקשה</button>' : ''}<button class="btn ${WAITING() ? '' : 'ghost'}" data-act="tab" data-v="home">חזרה לדף הבית</button></div>
      ${!demo && em && CFG_ON && !AD.session ? `<section class="panel"><h2 class="sec-title">רוצים לשמור את הבקשות בחשבון?</h2><p class="small muted" style="margin:6px 0 10px">לא חובה. נשלח קוד אל <span dir="ltr">${esc(em)}</span>, ובכל מכשיר תראו את הבקשות.</p><button type="button" class="btn ghost" data-act="buyeracct" data-v="${esc(em)}">שליחת קוד</button></section>` : ''}</div>`;

const meNote = t => `<p class="note" role="note">${t}</p>`;
const joinCard = () => canJoin() ? '<button class="entry" data-act="join"><span class="t">יוצרים? אפשר להצטרף</span><span class="small muted">ספרו לנו על העבודות</span></button>' : '';
const gearBtn = () => `<button type="button" class="round" data-act="settings" aria-label="הגדרות">${svg(UI.gear)}</button>`;
const signoutBtn = () => AD.session ? `<button type="button" class="link sm" data-act="signout">התנתקות</button>` : '';
function reviewsPanel(m) {
  if (!RV[m.id]) setTimeout(() => loadReviews(m.id), 0);
  const rv = RV[m.id], n = rv && rv.st === 'ready' ? rv.list.length : -1;
  return `<p class="small muted" style="margin:8px 0">${n === 0 ? 'עוד אין ביקורות. שלחו ללקוחות את הקישור או הקוד.' : n > 0 ? `יש לכם ${plural(n, 'ביקורת אחת', 'ביקורות')}. אפשר לבקש עוד.` : 'לקוחות יכולים להשאיר לכם ביקורת בדף שלכם.'}</p>`;
}
/* hearts on the maker's photos: one line that opens on tap (while the posts tab, which shows them too, is switched off) */
function likesLine(mk) {
  if (CONFIG.POSTS || !CFG_ON) return '';
  if (LKC.st === 'idle' || LKC.mid !== mk.id) setTimeout(loadLikeCounts, 0);
  const works = mk.portrait ? mk.photos : mk.photos.slice(1);
  if (LKC.st !== 'ready' || LKC.mid !== mk.id || !works.length) return '';
  const total = works.reduce((t, p) => t + (LKC.n[p] || 0), 0);
  if (!total) return '<p class="small muted">עוד אין לבבות על התמונות שלכם.</p>';
  return `<details class="likeline"><summary>${plural(total, 'לב אחד על התמונות שלכם', 'לבבות על התמונות שלכם')}</summary><div class="strip" style="grid-template-columns:repeat(3,1fr)">${works.map((p, i) => `<div>${rImg(p, `עבודה ${i + 1}`)}<p class="small" style="margin-top:4px">${LKC.n[p] || 0} אהבו</p></div>`).join('')}</div></details>`;
}
const profileHTML = () => { const m = AU.maker, face = m.portrait || m.photos[0], ok = m.status === 'approved';
  return `<div class="panel"><div class="face-row">${face ? `<span class="av">${rImg(face, '')}</span>` : `<span class="av"><span class="ini">${esc(initials(m.name))}</span></span>`}<div><b>${esc(m.name)}</b><div class="small muted">${esc(craftsLine(m))}${m.city ? ` · ${esc(m.city)}` : ''}</div></div></div>
    <dl class="specs"><div><dt>הטלפון באתר</dt><dd>${m.phonePublic ? 'מוצג' : 'לא מוצג'}</dd></div><div><dt>המייל באתר</dt><dd>${m.emailPublic ? 'מוצג' : 'לא מוצג'}</dd></div></dl>
    ${m.story ? `<p class="small rstory">${esc(m.story)}</p>` : ''}
    ${ok ? reviewsPanel(m) : ''}
    <div class="bgrid${ok ? ' withshare' : ''}"><button type="button" class="btn${ok ? '' : ' wide'}" data-act="editprofile">עריכת הפרופיל</button>${ok ? `<button type="button" class="shico" data-act="rvkit" data-v="${esc(m.id)}" aria-label="קוד לשיתוף">${svg(UI.share)}</button>` : ''}</div>
    <p class="small muted">לעזרה כתבו לנו.</p><div class="links-col">${mailLink('שינוי פרטים בפרופיל בבהזמנה')}</div></div>${capsLine(m)}${likesLine(m)}`; };
/* the 'אני' tab: a choice page (buyer / maker) for an approved maker; everyone else has only the buyer page, so it opens directly.
   The two pages never share buttons. favoritesHTML() (favourite makers) is added by another change; it is called from the buyer page if it exists. */
const aboutTail = () => `<section class="panel" aria-labelledby="h-about"><h2 class="sec-title" id="h-about">כתבו לנו</h2>${chWays()}${legalLinks()}</section>`;
const favSpot = () => { try { return typeof favoritesHTML === 'function' ? favoritesHTML() : ''; } catch (e) { return ''; } };
/* the personal page: a header with the person, then cards with an icon each (requests, favourite makers, liked photos) */
const meIc = p => `<span class="mic">${svg(p)}</span>`;
const meCard = (ic, title, n, body, id) => `<section class="mecard" aria-labelledby="${id}"><div class="mecard-h">${meIc(ic)}<h2 class="sec-title" id="${id}">${title}</h2>${n ? `<span class="small muted">${n}</span>` : ''}</div>${body}</section>`;
const meEntry = (ic, title, sub, act, v) => `<button type="button" class="entry ic" data-act="${act}" data-v="${v}">${meIc(ic)}<span class="tx"><span class="t">${title}</span><span class="small muted">${sub}</span></span><span class="fwd" aria-hidden="true">${svg(UI.back)}</span></button>`;
function meHead(mode) {
  const em = AD.session && AD.session.user && AD.session.user.email ? String(AD.session.user.email) : '';
  const nm = mode === 'maker' && AU.maker ? firstOf(AU.maker.name) : firstOf(myName() || (AU.rows[0] || {}).name || '') || (em ? em.split('@')[0] : '');
  if (!AD.session) return `<section class="mehead guest"><span class="meav">${svg(UI.user)}</span><div class="mewho"><p class="mehi">שלום, עוד לא נכנסתם</p>${signinOK() ? '<div class="me-acts"><button type="button" class="btn small" data-act="signin">כניסה</button><button type="button" class="btn small paper" data-act="signup">הרשמה</button></div>' : ''}</div></section>`;
  return `<section class="mehead"><span class="meav">${svg(UI.user)}</span><div class="mewho"><p class="mehi">היי${nm ? ' <span dir="auto">' + esc(nm) + '</span>' : ''}</p><p class="small">${em ? `מחוברים כ־<span dir="ltr">${esc(em)}</span>` : 'מחוברים'}</p></div>${signoutBtn()}</section>`;
}
function buyerPageHTML(title) {
  const mode = meMode();
  const joined = JOINED && !AU.maker ? `<section class="panel" aria-labelledby="h-joined"><h2 class="sr" id="h-joined">ההרשמה שלכם</h2><p>נרשמתם. אחרי האישור הפרופיל יופיע באתר.</p>${AD.session ? '' : signinOK() ? '<p class="small muted">אישרנו אתכם? היכנסו עם מייל ההרשמה.</p><button type="button" class="btn" data-act="signin">כניסה</button>' : ''}</section>` : joinCard();
  const adminHint = isOwner() ? '<button type="button" class="link sm" data-act="toadmin">למסך הניהול</button>' : '';
  if (mode === 'loading') return `${head(title, gearBtn())}<div class="stack g">${meHead(mode)}<p class="muted ldp" role="status">טוענים</p></div>`;
  const note = mode === 'pending' ? meNote('ההרשמה בבדיקה. אחרי האישור כאן יופיעו הבקשות.')
    : mode === 'rejected' ? meNote('ההרשמה הקודמת לא אושרה. אפשר לכתוב לנו.')
    : mode === 'failed' ? '<div class="note" role="note">לא הצלחנו לבדוק את הכניסה. <button type="button" class="link sm" data-act="meretry">לנסות שוב</button></div>' : '';
  const showJoin = mode !== 'pending' && mode !== 'maker';
  /* a signed-in buyer sees no warning. A maker who signed in with another email finds the explanation behind this small line */
  const mail = AD.session && AD.session.user && AD.session.user.email ? String(AD.session.user.email) : '';
  const wrongMail = mode === 'nonmaker' && !isOwner() ? `<details class="wrongmail"><summary>יוצרים ולא רואים את הדף שלכם?</summary><p class="small muted">היכנסו עם המייל שאיתו נרשמתם כיוצרים${mail ? `. עכשיו אתם מחוברים עם <span dir="ltr">${esc(mail)}</span>` : ''}. הדף יופיע אחרי שנאשר את ההרשמה.</p></details>` : '';
  const nNew = mode === 'maker' ? AU.inbox.list.filter(x => x.rs === 'sent' && x.rstatus !== 'closed').length : 0;
  const makerBtn = mode === 'maker' ? `<button type="button" class="mecta" data-act="go" data-v="memaker">${meIc(UI.pencil)}<span class="tx"><span class="t">אני כיוצר</span><span class="small">${CONFIG.SELLING ? 'בקשות, יצירות ופרופיל' : 'בקשות ופרופיל'}</span></span>${nNew ? `<span class="cnt" aria-label="${nNew} חדשות">${nNew}</span>` : ''}<span class="fwd" aria-hidden="true">${svg(UI.back)}</span></button>` : '';
  const reqCard = meCard(UI.mail, 'הבקשות שלי', MYREQ.length, `${myReqsList()}${MYREQ.length ? '<button class="btn block" style="margin-top:12px" data-act="tab" data-v="post">לכתוב בקשה חדשה</button>' : ''}`, 'h-mine');
  return `${head(title, gearBtn())}
    <div class="stack tight g">
      ${meHead(mode)}
      ${chNews()}
      ${makerBtn}
      ${mode === 'maker' ? inviteCard() : ''}
      ${note}
      ${mode === 'pending' || (JOINED && !AU.maker && mode !== 'rejected') ? waRow() : ''}
      ${reqCard}
      ${favSpot()}
      ${likedSpot()}
//@@beta
      ${colSpot()}
//@@end
      ${showJoin ? joined : ''}
      ${wrongMail}
      ${adminHint}
      ${aboutTail()}
    </div>`;
}
/* a small invitation for makers to pass the site on: one share button. It opens the phone's own share sheet; where there is none it copies the message with the join link */
const inviteCard = () => `<section class="invite" aria-labelledby="h-invite"><div class="invite-t"><h2 class="invite-h" id="h-invite">שתפו את המתנה של בהזמנה</h2></div><button type="button" class="shico invite-share" data-act="invitesend" aria-label="שיתוף קישור להצטרפות כיוצרים">${svg(UI.share)}</button></section>`;
function copyInvite() {
  const t = inviteText(), done = () => toast('הקישור הועתק. אפשר להדביק ולשלוח'), fail = () => toast('ההעתקה לא הצליחה, נסו שוב');
  const old = () => { const i = document.createElement('textarea'); i.value = t; i.style.position = 'fixed'; i.style.opacity = '0'; document.body.appendChild(i); i.select(); try { if (document.execCommand('copy')) done(); else fail(); } catch (e) { fail(); } i.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, old); else old();
}
/* hearts on a maker's own photos: only their own rows can be read (database policy), so this counts, with no names */
const LKC = { st: 'idle', n: {}, mid: '' };
async function loadLikeCounts() {
  const mk = AU.maker; if (!SB || !mk) return;
  LKC.st = 'loading'; LKC.mid = mk.id;
  const r = await dbAll(s => s.from('photo_likes').select('photo').eq('maker_id', mk.id).order('photo').order('user_id'));
  if (!AU.maker || AU.maker.id !== mk.id) return;
  if (r.error || !Array.isArray(r.data)) { LKC.st = 'failed'; return; }
  LKC.n = {}; r.data.forEach(x => { const k = String(x.photo); LKC.n[k] = (LKC.n[k] || 0) + 1; }); LKC.st = 'ready';
  if (cur().s === 'memaker' || cur().s === 'mine') render();
}
/* ---------- my posts: each photo in the feed, its short name, and what it led to ---------- */
const CAP = new Map();   /* the short names, by maker and photo */
const NOTE = new Map();  /* the short descriptions */
const capOf = (mid, photo) => (CONFIG.CAPTIONS && CAP.get(plKey(mid, photo))) || '';
const noteOf = (mid, photo) => (capOf(mid, photo) && NOTE.get(plKey(mid, photo))) || '';
const postsOn = () => !!REAL.posts || PV !== 'admin';
async function loadCaptions() {
  REAL.posts = false;
  if (!CONFIG.CAPTIONS && !CONFIG.POSTS) return;
  const read = cols => dbAll(x => x.from('public_photo_posts').select(cols).order('maker_id').order('photo'));
  let r = await read('maker_id,photo,caption,note'); const notes = !r.error;
  if (r.error) r = await read('maker_id,photo,caption');   /* the description column is not in the database yet: names only */
  const ok = !r.error && Array.isArray(r.data);
  REAL.caps = ok; REAL.notes = ok && notes; REAL.posts = CONFIG.POSTS && ok;   /* REAL.posts also switches the anonymous counting on */
  if (!ok) return;
//@@live
  r.data.forEach(x => { const c = cleanText(x.caption, 60), n = cleanText(x.note, 200); if (c) CAP.set(plKey(x.maker_id, x.photo), c); if (n) NOTE.set(plKey(x.maker_id, x.photo), n); });
  realChanged(); if (cur().s === 'liked' || cur().s === 'memaker') render();
//@@beta
  r.data.forEach(x => { const c = cleanText(x.caption, 60), n = cleanBlock(x.note, NOTE_MAX); if (c) CAP.set(plKey(x.maker_id, x.photo), c); if (n) NOTE.set(plKey(x.maker_id, x.photo), n); });
  realChanged(); if (['liked', 'coll', 'colls', 'memaker'].includes(cur().s)) render();
//@@end
}
/* words that a picture model saw in a photo (tools/robot.gs writes them). Until supabase/add-photo-tags.sql is run the read fails quietly and search works as before */
const TAGS = new Map(Object.entries(window.PHOTO_WORDS || {}));   /* photo-words.js; words added by the robot join them */
async function loadTags() {
  if (!CONFIG.AUTO_TAGS || !SB) return;
  const r = await dbAll(x => x.from('public_photo_tags').select('photo,tags').order('photo'));
  if (r.error || !Array.isArray(r.data)) return;
  r.data.forEach(x => { const k = String(x.photo), base = (window.PHOTO_WORDS || {})[k] || ''; TAGS.set(k, `${base} ${cleanText(x.tags, 200)}`.trim()); }); realChanged();
}
const PST = { st: 'idle', mid: '', n: {} };
async function loadPostStats() {
  const mk = AU.maker; if (!SB || !mk) return;
  PST.st = 'loading'; PST.mid = mk.id;
  const r = await dbq(x => x.rpc('my_photo_stats'));
  if (!AU.maker || AU.maker.id !== mk.id) return;
  if (r.error || !Array.isArray(r.data)) PST.st = 'failed';
  else { PST.n = {}; r.data.forEach(x => { const k = String(x.photo); (PST.n[k] || (PST.n[k] = {}))[String(x.kind)] = +x.n || 0; }); PST.st = 'ready'; }
  if (cur().s === 'memaker') render();
}
/* counting, with no names: once per photo and kind in one visit. The maker's own taps, the owner's and a preview are not counted */
const COUNTED = new Set();
function trackPost(mid, photo, kind) {
  if (!REAL.posts || !SB || PV !== 'admin' || isOwner() || !mid || !photo || (AU.maker && AU.maker.id === mid)) return;
  const k = kind + plKey(mid, photo); if (COUNTED.has(k)) return; COUNTED.add(k);
  try { SB.rpc('track_photo', { p_maker: mid, p_photo: photo, p_kind: kind }).then(() => {}, () => {}); } catch (e) { /* a count is never worth an error */ }
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
  if (DPO && !DPO.story && a.closest('.dp') && a.matches('[data-write]')) { const x = DPO.list[DPO.at]; if (x) trackPost(x.m.id, x.p, 'contact'); return; }
  const c = cur(); if (c.s === 'rmaker' && c.from && a.closest('#view') && a.matches('.pcontact .pc-row:not(.nets) a, a[data-write], a[href*="wa.me"]')) trackPost(c.id, c.from, 'contact');
}, true);
const myPosts = mk => mk.portrait ? mk.photos : mk.photos.slice(1);
function postsHTML() {
  const mk = AU.maker, works = myPosts(mk), on = postsOn();
  if (!works.length) return '<div class="s-empty"><p class="say">עוד אין פוסטים.</p><p class="small muted">כל תמונה מהעבודות היא פוסט בפיד.</p><button type="button" class="btn" data-act="editprofile">להוסיף תמונות</button></div>';
  if (CFG_ON && (LKC.st === 'idle' || LKC.mid !== mk.id)) setTimeout(loadLikeCounts, 0);
  if (on && (PST.st === 'idle' || PST.mid !== mk.id)) setTimeout(loadPostStats, 0);
  const likes = p => LKC.st === 'ready' && LKC.mid === mk.id ? LKC.n[p] || 0 : '-';
  const got = (p, kind) => PST.st === 'ready' && PST.mid === mk.id ? (PST.n[p] || {})[kind] || 0 : '-';
  const cols = [['לבבות', likes]].concat(on ? [['פתיחות', p => got(p, 'open')], ['לפרופיל', p => got(p, 'profile')], ['פניות', p => got(p, 'contact')]] : []);
  const total = f => works.reduce((t, p) => { const v = f(p); return t === '-' || v === '-' ? '-' : t + v; }, 0);
  const note = on ? '<p class="small muted"><b>לפרופיל:</b> כמה נכנסו לדף שלכם מהפוסט. <b>פניות:</b> כמה לחצו אחר כך על וואטסאפ, טלפון או מייל. הספירה היא בלי שמות.</p>' : '<p class="small muted">בקרוב: שם לכל פוסט, וכמה נכנסו ופנו אליכם ממנו.</p>';
  return `<div class="pst-sum">${cols.map(([l, f]) => `<div><b>${total(f)}</b><span>${l}</span></div>`).join('')}</div>${note}${works.map((p, i) => { const c = capOf(mk.id, p);
    return `<article class="pst">${rImg(p, `פוסט ${i + 1}`)}<div class="pst-body">${on ? `<p class="pst-name${c ? '' : ' none'}">${c ? esc(c) : 'עוד אין שם'}</p>` : ''}<div class="pst-nums">${cols.map(([l, f]) => `<div><b>${f(p)}</b><span>${l}</span></div>`).join('')}</div>${on ? `<button type="button" class="link sm" data-act="capedit" data-v="${i}" aria-label="${c ? 'שינוי' : 'הוספת'} שם לפוסט ${i + 1}">${c ? 'שינוי השם' : 'הוספת שם'}</button>` : ''}</div></article>`; }).join('')}`;
}
//@@live
/* material and use are kept at the start of the description, so the public can read them too and no database change is needed */
const USES = ['לשימוש', 'לנוי', 'לשימוש ולנוי'];
function noteParts(n) {
  const parts = String(n || '').split(' · '); let mat = '', use = '';
  if (parts[0] && parts[0].startsWith('חומר: ')) mat = parts.shift().slice(6);
  if (USES.includes(parts[0])) use = parts.shift();
  return { mat, use, text: parts.join(' · ') };
}
const noteJoin = (mat, use, text) => [mat ? 'חומר: ' + mat : '', use, text].filter(Boolean).join(' · ').slice(0, 200);
//@@end
function capSheet(i) {
  const mk = AU.maker, photo = mk && myPosts(mk)[i]; if (!photo) return;
//@@live
  const c = capOf(mk.id, photo), n = noteOf(mk.id, photo), withNote = REAL.notes || PV !== 'admin', np = noteParts(n);
  openSheet(`<form class="sheet-body" data-form="caption" data-v="${i}" novalidate><h2 class="sec-title">${withNote ? 'כמה מילים על התמונה' : 'שם לתמונה'}</h2><div class="cap-photo">${rImg(photo, 'העבודה')}</div><div class="field"><label for="cap-text">מה זה?</label><input class="input" id="cap-text" name="caption" maxlength="60" autocomplete="off" placeholder="למשל: ארנק עור בתפירת יד" value="${esc(c)}"></div>${withNote ? `<div class="field"><label for="cap-mat">מאיזה חומר? <span class="m">(לא חובה)</span></label><input class="input" id="cap-mat" maxlength="40" autocomplete="off" placeholder="למשל: עץ אלון" value="${esc(np.mat)}"></div><fieldset class="field cap-use"><legend class="lbl">לשימוש או לנוי? <span class="m">(לא חובה)</span></legend>${USES.map(u => `<label><input type="radio" name="use" value="${u}" ${np.use === u ? 'checked' : ''}><span>${u === USES[2] ? 'גם וגם' : u}</span></label>`).join('')}</fieldset><div class="field"><label for="cap-note">עוד כמה מילים <span class="m">(לא חובה)</span></label><textarea class="input" id="cap-note" name="note" rows="3" maxlength="140" placeholder="צבע, גודל, למי זה מתאים">${esc(np.text)}</textarea></div>` : ''}<p class="form-err" id="cap-err" role="alert" hidden></p><button class="btn block" type="submit">שמירה</button></form>`, 'כמה מילים על התמונה');
//@@beta
  const c = capOf(mk.id, photo), n = noteOf(mk.id, photo), withNote = REAL.notes || PV !== 'admin';
  openSheet(`<form class="sheet-body" data-form="caption" data-v="${i}" novalidate><div class="cap-photo">${rImg(photo, 'העבודה')}</div><div class="field"><label class="cap-h" for="cap-text">שם היצירה</label><input class="input" id="cap-text" name="caption" maxlength="60" autocomplete="off" value="${esc(c)}"></div>${withNote ? `<div class="field"><label class="cap-h" for="cap-note">תיאור</label><textarea class="input" id="cap-note" name="note" rows="5" maxlength="${NOTE_MAX}">${esc(n)}</textarea></div>` : ''}<p class="form-err" id="cap-err" role="alert" hidden></p><button class="btn block" type="submit">שמירה</button></form>`, 'שם היצירה ותיאור');
//@@end
}
async function saveCaption(f) {
  const mk = AU.maker, photo = mk && myPosts(mk)[+f.dataset.v]; if (!photo) return;
//@@live
  const noteEl = f.querySelector('#cap-note'), text = cleanText(f.querySelector('#cap-text').value, 60), used = f.querySelector('[name="use"]:checked'), note = noteEl ? noteJoin(cleanText(f.querySelector('#cap-mat').value, 40), used ? used.value : '', cleanText(noteEl.value, 140)) : '', err = f.querySelector('#cap-err'), btn = f.querySelector('button[type="submit"]');
  if (!text && note) { err.textContent = 'כתבו גם מה זה.'; err.hidden = false; f.querySelector('#cap-text').focus(); return; }
//@@beta
  const noteEl = f.querySelector('#cap-note'), text = cleanText(f.querySelector('#cap-text').value, 60), err = f.querySelector('#cap-err'), btn = f.querySelector('button[type="submit"]');
  const note = noteEl ? cleanBlock(noteEl.value, NOTE_MAX) : '';
  if (!text && note) { err.textContent = 'כתבו גם את שם היצירה.'; err.hidden = false; f.querySelector('#cap-text').focus(); return; }
//@@end
  if (PV === 'admin') {
    if (!SB) { err.textContent = 'אין חיבור כרגע. נסו שוב.'; err.hidden = false; return; }
    btn.disabled = true;
    const row = { maker_id: mk.id, photo, caption: text, updated_at: new Date().toISOString(), ...(noteEl ? { note: note || null } : {}) };
    const r = await dbq(x => text ? x.from('photo_posts').upsert(row, { onConflict: 'maker_id,photo' }) : x.from('photo_posts').delete().eq('maker_id', mk.id).eq('photo', photo));
    if (r.error) { err.textContent = friendly(r.error) || 'השמירה לא הצליחה. נסו שוב.'; err.hidden = false; btn.disabled = false; return; }
  }
  const k = plKey(mk.id, photo);
  if (text) CAP.set(k, text); else CAP.delete(k);
  if (note) NOTE.set(k, note); else NOTE.delete(k);
  closeSheet(true); setTimeout(() => { render(); toast(PV === 'admin' ? 'נשמר' : 'תצוגה בלבד: נשמר רק על המסך שלך'); }, 60);
}
/* in the maker's profile tab: every work photo with its name, one tap to write */
let CAPOPEN = false;
function capsLine(mk) {
  if (!CONFIG.CAPTIONS || CONFIG.POSTS || (PV === 'admin' && (!REAL.caps || mk.status !== 'approved'))) return '';
  const works = myPosts(mk); if (!works.length) return '';
  const bare = works.filter(p => !capOf(mk.id, p)).length;
//@@live
  return `<details class="likeline" id="capline"${CAPOPEN ? ' open' : ''}><summary>כמה מילים על התמונות${bare ? ` (${bare} בלי תיאור)` : ''}</summary><p class="capwhy">ככה מוצאים אתכם בחיפוש.</p><div class="capgrid">${works.map((p, i) => { const c = capOf(mk.id, p);
    return `<button type="button" class="capt${c ? ' has' : ''}" data-act="capedit" data-v="${i}">${rImg(p, `עבודה ${i + 1}`)}<span class="capl"><span class="capx">${c ? esc(c) : 'להוסיף תיאור'}</span>${svg(c ? UI.pencil : UI.plus)}${c ? '<span class="sr">, לשנות את התיאור</span>' : ''}</span></button>`; }).join('')}</div></details>`;
//@@beta
  return `<details class="likeline" id="capline"${CAPOPEN ? ' open' : ''}><summary>כמה מילים על התמונות${bare ? ` (${bare} בלי שם)` : ''}</summary><p class="capwhy">ככה מוצאים אתכם בחיפוש.</p><div class="capgrid">${works.map((p, i) => { const c = capOf(mk.id, p);
    return `<button type="button" class="capt${c ? ' has' : ''}" data-act="capedit" data-v="${i}">${rImg(p, `עבודה ${i + 1}`)}<span class="capl"><span class="capx">${c ? esc(c) : 'להוסיף שם'}</span>${svg(c ? UI.pencil : UI.plus)}${c ? '<span class="sr">, לשנות את השם והתיאור</span>' : ''}</span></button>`; }).join('')}</div></details>`;
//@@end
}
document.addEventListener('toggle', e => { if (e.target.id === 'capline') CAPOPEN = e.target.open; }, true);
/* the maker's own photos and workshops, two folded lines under the tabs. A workshop opens its page, the same one the buyers see */
function mineDrops(mk) {
  const drop = (k, title, n, body) => `<details class="wsdrop" data-m="mine-${k}"${WS_OPEN.has('mine-' + k) ? ' open' : ''}><summary><span>${title}${n ? ` <span class="small muted">${n}</span>` : ''}</span></summary><div class="wsbody">${body}</div></details>`;
  const pics = myPosts(mk).filter(okPath);
  return drop('ph', 'התמונות שלי', pics.length, pics.length ? `<div class="wsgrid">${pics.map((p, i) => zoomBtn(mk, p, rImg(p, `עבודה ${i + 1}`))).join('')}</div>` : '<p class="muted">עוד אין תמונות של העבודות.</p><button type="button" class="btn ghost block" data-act="editprofile">להוסיף תמונות</button>')
    + (mk.hasWsList || mk.hasWorkshops ? meEntry(UI.cal, 'הסדנאות שלי', wsAll(mk).length ? plural(wsAll(mk).length, 'סדנה אחת', 'סדנאות') : 'עוד אין סדנאות', 'go', 'myws') : '');
}
/* the maker's workshops, one big card each. A card opens the page the buyers see */
function myWsCard(mk, w) {
  const act = mk.workshops ? 'workshop' : mk.hasWsList ? 'wsedit' : 'editprofile', next = wsNext(w)[0], meta = [wsPrice(w), wsTown(mk, w), w.l].filter(Boolean).join(' · ');
  return `<button type="button" class="myws" data-act="${act}" data-v="${esc(mk.id)}" data-k="${esc(w.i)}">${w.ph.length ? `<span class="cover"><img ${smAttrs(w.ph[0])} alt="" loading="lazy" decoding="async">${w.ph.length > 1 ? `<i>${plural(w.ph.length, 'תמונה אחת', 'תמונות')}</i>` : ''}</span>` : ''}<span class="tx"><b>${esc(wsName(w))}</b>${meta ? `<span>${esc(meta)}</span>` : ''}${next ? `<span class="nx">${svg(UI.cal)}${wsDateHe(next)}</span>` : ''}</span></button>`;
}
SCREENS.myws = () => {
  const mk = meMode() === 'maker' ? AU.maker : null; if (!mk) return buyerPageHTML('אני');
  const list = wsAll(mk), add = !mk.hasWsList ? `<button type="button" class="btn block" data-act="editprofile">${list.length ? 'עריכת הסדנה' : 'הוספת סדנה'}</button>` : list.length < WS_LIST ? '<button type="button" class="btn block" data-act="wsedit" data-k="">הוספת סדנה</button>' : `<p class="muted">אפשר עד ${WS_LIST} סדנאות.</p>`;
  return `${head('הסדנאות שלי')}<div class="stack g mywsp">${!list.length ? '<p class="muted">עוד אין סדנאות בדף שלכם.</p>' : mk.workshops ? '' : '<p class="muted">הסדנאות לא מוצגות עכשיו בדף שלכם. אפשר להחזיר אותן בעריכת הפרופיל.</p>'}${list.map(w => myWsCard(mk, w)).join('')}${add}</div>`;
};
const TAG_ICON = '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.5" cy="8.5" r="1.3"/>';
function makerPageHTML() {
  const nNew = AU.inbox.list.filter(x => x.rs === 'sent' && x.rstatus !== 'closed').length;
  const tabs = [['inbox', 'בקשות', nNew, UI.mail], ...(CONFIG.POSTS ? [['posts', 'פוסטים', 0, UI.grid]] : []), ...(CONFIG.SELLING ? [['listings', 'יצירות', 0, TAG_ICON]] : []), ['profile', 'פרופיל', 0, UI.user]];
  if (!tabs.some(t => t[0] === ME.tab)) ME.tab = 'inbox';
  const body = ME.tab === 'listings' ? myListingsHTML() : ME.tab === 'profile' ? profileHTML() : ME.tab === 'posts' ? postsHTML() : inboxHTML();
  /* the greeting, and right under it the tabs and the requests: nothing else comes between them */
  return `${head('אני כיוצר', gearBtn())}<div class="stack tight g">
      <div class="row wrap mk-hi" style="justify-content:space-between"><p><b>היי ${esc(firstOf(AU.maker.name))}</b> <span class="small muted">מחוברים כיוצרים</span></p>${signoutBtn()}</div>
      <div class="mtabs" role="tablist" aria-label="האזור שלכם כיוצרים">${tabs.map(([k, l, n, ic]) => `<button type="button" role="tab" id="mt-${k}" aria-selected="${ME.tab === k}" aria-controls="mp" data-act="mtab" data-v="${k}">${svg(ic)}<span>${l}</span>${n ? ` <span class="cnt" aria-label="${n} חדשות">${n}</span>` : ''}</button>`).join('')}</div>
      <div id="mp" role="tabpanel" aria-labelledby="mt-${ME.tab}" class="mp">${body}</div>
      ${mineDrops(AU.maker)}
      ${waRow()}
      ${meEntry(UI.user, 'אני', 'הבקשות והמועדפים שלי', 'tab', 'mine')}
      ${isOwner() ? '<button type="button" class="link sm" data-act="toadmin">למסך הניהול</button>' : ''}
    </div>`;
}
SCREENS.mine = () => buyerPageHTML('אני');
SCREENS.mebuyer = () => buyerPageHTML('אני');
SCREENS.memaker = () => meMode() === 'maker' ? makerPageHTML() : buyerPageHTML('אני');

