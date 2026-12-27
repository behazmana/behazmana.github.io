/* ---------- the owner's screen: listings, requests with routing ---------- */
const RT_ADMIN = { sent: 'נשלחה', seen: 'נראתה', thinking: 'חושב על זה', offered: 'הצעה', declined: 'לא מתאים' };
const mkOf = x => Array.isArray(x.makers) ? x.makers[0] || {} : x.makers || {};
const adPhotos = (l) => (l.photos || []).filter(okPath).length ? `<div class="strip" style="grid-template-columns:repeat(3,1fr)">${l.photos.filter(okPath).map((p, i) => `<a href="${esc(photoURL(p, LB))}" target="_blank" rel="noopener" aria-label="תמונה ${i + 1} של ${esc(cleanText(l.title, 80))}, בגודל מלא">${rImg(p, '', LB)}</a>`).join('')}</div>` : '<p class="small muted">אין תמונות.</p>';
const adListing = (l, kind) => { const mk = mkOf(l); return `<article class="panel"><h3 class="sub-title" style="margin:0">${esc(cleanText(l.title, 80))}</h3>
    <p class="small muted">${esc(cleanText(mk.name, 80) || 'יוצר')}${mk.city ? ` · ${esc(cleanText(mk.city, 60))}` : ''} · ${esc(dateHe(l.created_at))} · ${priceHTML(intOrNull(l.price_ils))}${l.availability === 'sold' ? ' · נמכרה' : ''}</p>
    ${l.description ? `<p class="small rstory">${esc(cleanBlock(l.description, 1500))}</p>` : ''}${adPhotos(l)}
    <div class="row wrap">${kind === 'pending' ? `<button class="btn small" data-act="lpapprove" data-v="${esc(l.id)}">אישור</button><button class="btn small danger" data-act="lpreject" data-v="${esc(l.id)}">דחייה</button><button class="btn small ghost" data-act="lphide" data-v="${esc(l.id)}">הסתרה</button>`
      : `<button class="btn small ghost" data-act="lphide" data-v="${esc(l.id)}">הסתרה</button><button class="btn small danger" data-act="lsremove" data-v="${esc(l.id)}">הסרה</button>`}</div></article>`; };
const routesOf = r => AD.routes[r.id] || [];
/* a row from the owner's own queries: the same workshop reading as on the public list */
const admW = m => ({ workshops: !!m.gives_workshops, workshopInfo: String(m.workshop_info || '') });
const mkName = id => { const m = AD.approved.find(x => x.id === id); return m ? cleanText(m.name, 80) || 'יוצר' : 'יוצר'; };
function notifyFor(r) {
  const ids = new Set(routesOf(r).map(x => x.maker_id)), rows = AD.approved.filter(m => ids.has(m.id));
  const mails = [...new Set(rows.map(m => String(m.email || '').trim()).filter(okMail))];
  const body = ['שלום,', '', 'הגיעה אליכם בקשה חדשה בבהזמנה, והיא מחכה לכם באזור האישי שלכם.', '', `הבקשה: ${oneLine(r.title, 100)}`, '', `כדי לראות אותה ולענות, היכנסו ל־${location.origin + location.pathname}, בחרו ״אני״ ואז ״כניסה ליוצרים״ עם המייל הזה.`, '', 'תודה,', 'בהזמנה'].join('\n');
  const base = `subject=${encodeURIComponent('בקשה חדשה מחכה לכם בבהזמנה')}&body=${encodeURIComponent(body)}`, href = `mailto:?bcc=${mails.map(encodeURIComponent).join(',')}&${base}`;
  return { mails, href, tooLong: href.length > MAILTO_MAX, bare: `mailto:?${base}` };
}
/* a request from a maker's personal page says so in its first line. The buyer agreed to share it with that maker and with us only, so it is never offered to others */
const directSlug = r => { const m = /^בקשה ישירה מהדף האישי: ([a-z0-9-]+)(\n|$)/.exec(String((r && r.text) || '')); return m ? m[1] : ''; };
const whenHe = s => { const d = new Date(s); return isNaN(d) ? '' : `${d.toLocaleDateString('he-IL')} בשעה ${d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`; };
const reqRow = r => { const mt = mailtoFor(r), ro = AD.ro, rs = routesOf(r), nt = ro ? notifyFor(r) : null, direct = directSlug(r);
  if (direct) mt.mails = [];   /* no ready email to other makers */
  const auto = PICK.st === 'on';   /* buyers send to makers themselves: the owner only sees what happened */
  if (auto) mt.mails = [];
  return `<article class="panel" id="rq-${esc(r.id)}">
          <span class="tags">${(r.crafts || []).map(c => `<span class="tag">${esc(craftName(c))}</span>`).join('')}</span>
          <h3 class="sub-title" style="margin:0">${esc(r.title)}</h3>
          ${r.text ? `<p class="small rstory">${esc(refText(r.text))}</p>${refPic(r.text)}` : ''}
          <dl class="specs"><div><dt>עד מתי</dt><dd>${esc(r.due || 'גמיש')}</dd></div><div><dt>פרטי קשר (פרטיים)</dt><dd dir="auto">${esc(r.contact)}</dd></div></dl>
          ${factsHTML(r.due ? { ...r, due_date: '' } : r)}
          ${direct ? '<p class="small note" role="note">בקשה ישירה מהדף האישי של היוצר שבכותרת. מי ששלח הסכים שהפרטים יעברו אליו ולבהזמנה בלבד.</p>' : ''}
          <p class="small muted">נשלחה ב־${esc(whenHe(r.created_at))}${direct || auto ? '' : ` · ${mt.mails.length ? plural(mt.mails.length, 'יוצר מאושר אחד עם מייל בתחום', 'יוצרים מאושרים עם מייל בתחום') : 'עוד אין יוצרים מאושרים עם מייל בתחום הזה'}${mt.noMail ? ` · ${mt.noMail} בלי מייל תקין` : ''}`}</p>
          ${ro ? `<div class="row wrap">${[['routes_offered', 'הצעות', 'go'], ['routes_thinking', 'חושבים', ''], ['routes_seen', 'ראו', ''], ['routes_sent', 'עוד לא ראו', ''], ['routes_declined', 'לא מתאים', 'dim']].filter(([k]) => +r[k] > 0).map(([k, l, c]) => stChip(`${l}: ${r[k]}`, c)).join('') || `<span class="small muted">${auto ? 'לא נשלחה ליוצרים' : 'עוד לא הועברה ליוצרים'}</span>`}</div>
          ${rs.length ? `<ul class="route-list">${rs.map(x => `<li class="route"><div class="route-top"><b>${esc(mkName(x.maker_id))}</b>${stChip(RT_ADMIN[x.status] || x.status, x.status === 'offered' ? 'go' : x.status === 'declined' ? 'dim' : '')}</div>${x.status === 'offered' ? `<p class="small">${esc(cleanBlock(x.offer_note, 500))} · ${priceHTML(intOrNull(x.offer_price_ils))}</p>` : ''}</li>`).join('')}</ul>` : ''}` : ''}
          ${mt.mails.length ? '<p class="small muted">כדאי לקרוא את הבקשה לפני ששולחים אותה הלאה.</p>' : ''}
          <div class="row wrap">${ro && !auto ? `<button class="btn small" data-act="rroutesopen" data-v="${esc(r.id)}">להעביר ליוצרים</button>` : ''}<button type="button" class="btn small ghost" data-act="adclose" data-v="${esc(r.id)}">לסגור את הבקשה</button>${ro && !auto && nt.mails.length && !nt.tooLong ? `<a class="btn small ghost" href="${esc(nt.href)}">מייל לכל מי שהועברה אליו</a>` : ''}${ro && !auto && nt.mails.length && nt.tooLong ? `<button class="btn small ghost" data-act="copynotify" data-v="${esc(r.id)}">העתקת ${nt.mails.length} המיילים</button><a class="btn small ghost" href="${esc(nt.bare)}">מייל בלי נמענים</a>` : ''}
          ${mt.mails.length && !mt.tooLong ? `<a class="btn small ghost" href="${esc(mt.href)}">מייל ליוצרים מתאימים</a>` : ''}${mt.mails.length && mt.tooLong ? `<button class="btn small ghost" data-act="copymails" data-v="${esc(r.id)}">העתקת ${mt.mails.length} המיילים</button><a class="btn small ghost" href="${esc(mt.bare)}">פתיחת מייל בלי נמענים</a>` : ''}${ro ? '' : `<button class="btn small ghost" data-act="rroute" data-v="${esc(r.id)}">סימון כהועברה</button>`}</div></article>`; };
let DEFER_INSTALL = null;
const ownerDevice = () => { try { return localStorage.getItem('behazmana.owner') === '1'; } catch (e) { return false; } };
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
/* the admin app can be installed only once the owner is signed in on the admin screen: before that the page carries the public manifest, and an install event is left to the browser and ignored here */
function ensureAdminManifest() {
  try { localStorage.setItem('behazmana.owner', '1'); } catch (e) { /* private mode */ }
  if (window.BZ_ADMIN_MF) return; window.BZ_ADMIN_MF = true;
//@@live
  const mf = document.getElementById('mf'); if (mf) mf.href = 'admin.webmanifest';
//@@beta
  const mf = document.getElementById('mf'); if (mf) mf.href = 'manifest.webmanifest';
//@@end
  const ic = document.querySelector('link[rel=apple-touch-icon]'); if (ic) ic.href = '{{UP}}admin-apple-touch-icon.png';
  const ti = document.querySelector('meta[name=apple-mobile-web-app-title]'); if (ti) ti.content = 'ניהול';
}
window.addEventListener('beforeinstallprompt', e => { if (!adminUrl() || !window.BZ_ADMIN_MF) return; e.preventDefault(); DEFER_INSTALL = e; redrawAdmin(); });
const installCard = () => { if (!isOwner()) return ''; ensureAdminManifest(); return isStandalone() ? '' : `<section class="panel" aria-labelledby="a-app"><h2 class="sec-title" id="a-app">אפליקציה לניהול</h2><p class="small muted" style="margin:6px 0 8px">אפשר להתקין את מסך הניהול כאפליקציה בטלפון, עם סמל משלה. היא נפתחת ישר לכאן ונשארת מחוברת.</p>${DEFER_INSTALL ? '<button type="button" class="btn" data-act="installadmin">התקנה</button>' : '<p class="small">בתפריט של הדפדפן (שלוש נקודות) בחרו ״התקנת האפליקציה״ או ״הוספה למסך הבית״.</p>'}</section>`; };
/* the owner's tool: a small copy for every older photo of an approved maker. It only adds files: the photos themselves stay as they are */
const TH = { st: 'idle', todo: [], done: 0, failed: 0, total: 0, saved: 0, running: false, auto: false };
const THUMB_SHORT = 760, THUMB_LONG = 1440, THUMB_Q = .82;
async function thumbsCheck() {
  if (!SB || !isOwner() || TH.running) return;
  TH.st = 'loading';
  const have = await dbAll(x => x.from('photo_thumbs').select('photo,thumb').order('photo'));
  if (have.error) { TH.st = have.gone ? 'gone' : 'failed'; thumbsDraw(); return; }   /* gone: the database update was not run yet */
  const mk = await dbAll(x => x.from('makers').select('photos,portrait').eq('status', 'approved').order('id'));
  if (mk.error || !Array.isArray(mk.data)) { TH.st = 'failed'; thumbsDraw(); return; }
  const done = new Map(have.data.map(x => [String(x.photo), String(x.thumb)]));
  /* finished: a newer upload (-3v), a photo whose small copy has the tiny one beside it (-sm), or a photo that is itself already about tiny */
  const light = p => { const z = sizeOf(p); return !!z && Math.min(z[0], z[1]) <= XS_SHORT * 1.25; };
  TH.rows = done;
  TH.todo = [...new Set(mk.data.flatMap(m => [...(m.photos || []), m.portrait]).filter(okPath))].filter(p => !/-3v\.jpg$/.test(p) && !/-sm\.jpg$/.test(done.get(p) || '') && !(done.get(p) === p && light(p)) && !thLight().has(p));
  TH.st = 'ready'; thumbsDraw();
  if (TH.todo.length && !TH.auto) { TH.auto = true; thumbsRun(); }   /* once per visit, by itself: the button stays for a retry */
}
function thumbsBody() {
  if (TH.st === 'gone') return '<p class="small muted">הכלי יעבוד אחרי העדכון למסד הנתונים.</p>';
  if (TH.st === 'failed') return '<p class="small">לא הצלחנו לבדוק את התמונות.</p><button type="button" class="btn small ghost" data-act="thcheck">לנסות שוב</button>';
  if (TH.st !== 'ready') return '<p class="small muted" role="status">בודקים את התמונות</p>';
  if (TH.running) return `<p role="status"><b>${TH.done + TH.failed} מתוך ${TH.total}</b></p><progress max="${TH.total}" value="${TH.done + TH.failed}" style="width:100%"></progress><p class="small muted">משאירים את המסך פתוח עד שזה מסתיים.</p>`;
  const sum = TH.total ? `<p class="small" role="status">נוצרו עותקים ל־${TH.done} תמונות.${TH.saved > 0 ? ` הדף הראשי והפיד קלים עכשיו ב־${(TH.saved / 1048576).toFixed(1)} מגה.` : ''}${TH.failed ? ` ${TH.failed} לא הצליחו, אפשר ללחוץ שוב.` : ''}</p>` : '';
  return TH.todo.length ? `${sum}<p class="small">${plural(TH.todo.length, 'תמונה אחת בלי עותק זעיר', 'תמונות בלי עותק זעיר')}. העותקים עושים את הדף הראשי ואת הפיד מהירים יותר, והתמונות המקוריות לא משתנות.</p><button type="button" class="btn" data-act="thrun">ליצור עותקים קטנים</button>`
    : `${sum}<p class="small muted">לכל התמונות יש עותק זעיר.</p>`;
}
const thumbsPanel = () => { if (TH.st === 'idle') setTimeout(thumbsCheck, 0); return `<section class="panel" aria-labelledby="a-th"><h2 class="sec-title" id="a-th">מהירות הפיד</h2><div id="th-body" style="display:flex;flex-direction:column;gap:10px;margin-top:8px">${thumbsBody()}</div></section>`; };
function thumbsDraw() { const el = document.getElementById('th-body'); if (el) el.innerHTML = thumbsBody(); }
/* one photo: the tiny copy is made from the small copy when there is one (a light download), otherwise from the photo itself, together with a small copy.
   Files go up first and the list row is written last, so a visitor never gets a name that is not there yet. Returns the KB saved for one view of a tile */
const thLight = () => TH.light || (TH.light = new Set(lsGet('behazmana.thlight', Array.isArray, [])));
const copyOf = async (img, W, H, short, long, q) => { const k = Math.min(1, short / Math.min(W, H), long / Math.max(W, H)), c = scaledCanvas(img, W, H, Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))), b = await jpegOf(c, q); c.width = c.height = 0; if (!b) throw new Error('canvas'); return b; };
async function thumbOne(photo) {
  const row = TH.rows && TH.rows.get(photo), dir = photo.split('/')[0], up = (p, b) => photoStore(BUCKET).upload(p, b, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  const src = row && row !== photo ? row : /-2v\.jpg$/.test(photo) ? photo.slice(0, -7) + '-sm.jpg' : photo;
  const res = await fetch(photoURL(src) + '?thumb=1'); if (!res.ok) throw new Error('fetch ' + res.status);
  const blob = await res.blob(), img = await decodeImg(blob), W = img.naturalWidth, H = img.naturalHeight;
  let tiny = await copyOf(img, W, H, XS_SHORT, XS_LONG, XS_Q); if (tiny.size >= blob.size * .8) tiny = null;
  let thumb;
  if (src === photo && !tiny) thumb = photo;   /* a photo that is already about tiny stays as its own copy */
  else if (/-sm\.jpg$/.test(src)) {   /* a newer upload: the tiny copy goes beside its small one */
    const r = await up(src.slice(0, -7) + '-xs.jpg', tiny || blob); if (r.error && !isTaken(r.error)) throw r.error;
    thumb = src;
  } else {   /* a small copy made earlier by this tool, or none yet: a new pair */
    const base = `${dir}/${PHOTOS_URL ? 'r2-' : ''}th-${newToken().slice(0, 13)}`;
    let small = blob;
    if (src === photo) { small = await copyOf(img, W, H, THUMB_SHORT, THUMB_LONG, THUMB_Q); if (small.size >= blob.size * .8) small = blob; }
    const a = await up(base + '-xs.jpg', tiny || small); if (a.error) throw a.error;
    const b = await up(base + '-sm.jpg', small); if (b.error) throw b.error;
    thumb = base + '-sm.jpg';
  }
  const r = await dbq(x => x.from('photo_thumbs').upsert({ photo, thumb }, { onConflict: 'photo' }));
  if (r.error) throw r.error;
  if (thumb === photo) { const l = thLight(); l.add(photo); lsSet('behazmana.thlight', [...l].slice(-2000)); }   /* remembered on this device, so it is not downloaded again on the next visit */
  if (row && row !== photo && row !== thumb && /\/(?:r2-)?th-[^/]+\.jpg$/.test(row)) photoStore(BUCKET).remove([row]).catch(() => {});   /* the tool's older copy, replaced by the new pair */
  THUMB.set(photo, thumb); if (TH.rows) TH.rows.set(photo, thumb);
  return tiny ? Math.max(0, blob.size - tiny.size) : 0;
}
async function thumbsRun() {
  if (TH.running || !SB || !isOwner() || PV !== 'admin' || !TH.todo.length) return;
  const list = TH.todo.slice(); Object.assign(TH, { running: true, done: 0, failed: 0, saved: 0, total: list.length }); thumbsDraw();
  let inRow = 0;
  for (const photo of list) {
    try { TH.saved += await thumbOne(photo); TH.done++; inRow = 0; TH.todo = TH.todo.filter(p => p !== photo); }
    catch (e) { console.warn('thumb failed', photo, errCode(e)); TH.failed++; if (++inRow >= 5) break; }   /* five in a row: something is wrong, stop here */
    thumbsDraw();
  }
  TH.running = false; thumbsDraw(); briefDraw();
}
/* the daily brief: worked out from what the admin screen already loaded. Rows stay closed until tapped. No buyer phone or email in it */
const BR_OPEN = new Set();
const brTitle = t => oneLine(String(t || '').replace(/[^\s@]+@[^\s@]+/g, '').replace(/\+?\d[\d\s-]{6,}\d/g, ''), 60).trim() || 'בקשה';
const brItem = (go, text, sub = '') => `<li><button type="button" class="br-item" data-act="brgo" data-v="${esc(go)}"><span>${esc(text)}</span>${sub ? `<span class="small muted">${esc(sub)}</span>` : ''}</button></li>`;
const brFold = (key, label, items) => items.length ? `<details class="br-fold" data-br="${key}" ${BR_OPEN.has(key) ? 'open' : ''}><summary><span>${label}</span><b>${items.length}</b></summary><ul>${items.join('')}</ul></details>` : '';
const brJump = (go, label, n) => n ? `<button type="button" class="br-jump" data-act="brgo" data-v="${esc(go)}"><span>${label}</span><b>${n}</b></button>` : '';
function briefHTML() {
  const now = Date.now(), day = 86400000, age = s => now - new Date(s).getTime(), today = new Date(); today.setHours(0, 0, 0, 0);
  const waiting = AD.makers.map(m => brItem('mk-' + m.id, cleanText(m.name, 60), [craftsLine(m), cleanText(m.city, 40)].filter(Boolean).join(' · ')));
  const quiet = !AD.ro ? [] : AD.requests.filter(r => !directSlug(r) && age(r.created_at) > 2 * day && !routesOf(r).some(x => ['thinking', 'offered', 'declined'].includes(x.status)) && !(+r.routes_offered || +r.routes_thinking || +r.routes_declined));
  const fresh = AD.requests.filter(r => age(r.created_at) <= day).map(r => brItem('rq-' + r.id, brTitle(r.title), (r.crafts || []).map(craftName).join(', ')));
  const offers = [].concat(...AD.requests.map(r => routesOf(r).filter(x => x.status === 'offered').map(x => brItem('rq-' + r.id, brTitle(r.title), mkName(x.maker_id)))));
  const dated = AD.requests.filter(r => { if (!r.due_date) return false; const d = (new Date(r.due_date + 'T00:00') - today) / day; return d >= 0 && d <= 14; });
  const reviews = (AD.rv || []).filter(x => age(x.created_at) <= day).length;
  const lt = limitRows().sort((a, b) => b.pct - a.pct)[0], pct = Math.floor(lt ? lt.pct : AD.storage ? AD.storage.used * 100 / AD.storage.lim : 0);
  const needs = brSys() + brJump('a-ms', 'הודעות שמחכות לתשובה', acWait()) + brFold('mk', 'יוצרים שמחכים לאישור', waiting)
    + (quiet.length ? `<div class="br-quiet"><p>בקשות בלי תשובה מיוצר יותר מיומיים</p><ul>${quiet.map(r => brItem('rq-' + r.id, brTitle(r.title), `${Math.floor(age(r.created_at) / day)} ימים`)).join('')}</ul></div>` : '')
    + (pct >= 60 ? `<button type="button" class="br-jump" data-act="brgo" data-v="a-storage"><span>${lt ? esc(lt.name) : 'המקום לתמונות מתמלא'}</span><b>${pct}%</b></button>` : '');
  const rest = brFold('new', 'בקשות חדשות ביממה האחרונה', fresh) + brFold('off', 'הצעות מיוצרים', offers)
    + brJump(dated.length ? 'rq-' + dated[0].id : '', 'בקשות עם תאריך ב־14 הימים הקרובים', dated.length) + brJump('a-rv', 'ביקורות חדשות ביממה האחרונה', reviews);
  return `<section class="panel brief" aria-labelledby="a-br"><h2 class="sec-title" id="a-br">הבריף של היום</h2>
    ${needs ? `<h3 class="br-head">מה דורש אתכם</h3>${needs}` : ''}${rest ? `<h3 class="br-head">מה קרה</h3>${rest}` : ''}
    ${needs || rest ? (AD.moreR || AD.moreM ? '<p class="small muted">לפי מה שנטען למסך. יש עוד בהמשך.</p>' : '') : '<p class="muted">אין חדש היום, ואין מה שמחכה לכם.</p>'}</section>`;
}
/* what the two automatic checks found (database check, small copies). Empty when all is well, so nothing shows */
function brSys() {
  let out = '';
  if (SC.st === 'ok' && SC.data) {
    const miss = SC_FILES.filter(([, , need]) => need.some(x => !scHas(SC.data, x))).length, noKey = SC.data.robot_key !== true && !IS_BETA;
    if (miss) out += `<button type="button" class="br-jump" data-act="brgo" data-v="a-sc"><span>עדכונים למסד הנתונים שעוד לא רצו</span><b>${miss}</b></button>`;
    else if (noKey) out += '<button type="button" class="br-jump" data-act="brgo" data-v="a-sc"><span>לסקריפט העוזר אין מפתח</span><b>!</b></button>';
  } else if (SC.st === 'nohelper') out += '<button type="button" class="br-jump" data-act="brgo" data-v="a-sc"><span>בדיקת מסד הנתונים צריכה קובץ אחד</span><b>!</b></button>';
  if (!TH.running && TH.failed && TH.todo.length) out += `<button type="button" class="br-jump" data-act="brgo" data-v="a-th"><span>תמונות שלא נוצר להן עותק קטן</span><b>${TH.todo.length}</b></button>`;
  return out;
}
/* the brief is drawn again when an automatic check finishes, without touching the rest of the screen */
function briefDraw() { const el = document.querySelector('section.panel.brief'); if (el) el.outerHTML = briefHTML(); }
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.br) { if (d.open) BR_OPEN.add(d.dataset.br); else BR_OPEN.delete(d.dataset.br); } }, true);
/* ---------- the database check (owner only): which add-*.sql files are active. Only reads: public.setup_check() (supabase/add-setup-check.sql)
   answers with the names the database has, and they are compared here with what each file makes. Keep this list in step with supabase/ ---------- */
const SC_FILES = [
  ['add-socials.sql', 'קישורים לרשתות, ו״יש לי סדנה״', ['col:makers.socials', 'col:makers.gives_workshops', 'col:makers.workshop_info', 'col:public_makers.socials', 'col:public_makers.workshop_info', 'col:my_maker.workshop_info']],
  ['add-workshop-photos.sql', 'תמונות מהסדנה', ['col:makers.workshop_photos', 'col:public_makers.workshop_photos', 'col:my_maker.workshop_photos']],
//@@live
  ['add-address.sql', 'כתובת של יוצר', ['col:makers.address', 'col:public_makers.address', 'col:my_maker.address']],
//@@beta
  ['add-address.sql', 'כתובת של יוצר', ['col:makers.address', 'col:public_makers.address', 'col:my_maker.address', 'col:makers.addr_lat', 'col:public_makers.addr_lat']],
//@@end
  ['add-workshops-list.sql', 'כמה סדנאות ליוצר, עם תמונות ומועדים', ['col:makers.workshops', 'col:public_makers.workshops', 'col:my_maker.workshops']],
//@@beta
  ['add-collections.sql', 'אוספים של תמונות שמורות, ותמונות להשראה בבקשה', ['rel:saved_collections', 'pol:saved_collections.saved_collections_own', 'fn:photos_saved_with']],
  ['add-saved-walk.sql', '״עוד כמו זה״ לפי מה שאנשים שומרים יחד', ['rel:saved_pairs', 'fn:refresh_saved_pairs', 'fn:photos_saved_walk']],
//@@end
  ['add-thumbs.sql', 'עותקים קטנים של התמונות (פיד מהיר)', ['rel:photo_thumbs', 'rel:public_photo_thumbs', 'pol:photo_thumbs.photo_thumbs_owner']],
  ['add-posts.sql', 'שמות לתמונות בפיד, וספירת צפיות', ['rel:photo_posts', 'rel:photo_stats', 'rel:public_photo_posts', 'fn:is_maker_photo', 'fn:track_photo', 'fn:my_photo_stats', 'pol:photo_posts.photo_posts_maker_read', 'pol:photo_posts.photo_posts_maker_add', 'pol:photo_posts.photo_posts_maker_edit', 'pol:photo_posts.photo_posts_remove']],
  ['add-photo-notes.sql', 'תיאור קצר ליד תמונה', ['col:photo_posts.note', 'col:public_photo_posts.note']],
//@@beta
  ['add-signup-photo-words.sql', 'פרטים על כל עבודה כבר בהרשמה', ['col:makers.photo_words', 'trg:makers.makers_words_tr']],
//@@end
  ['add-photo-tags.sql', 'מילות חיפוש לתמונות', ['rel:photo_tags', 'rel:public_photo_tags', 'pol:photo_tags.photo_tags_owner']],
  ['add-robot.sql', 'הסקריפט העוזר (מיילים ליוצרים, מילות חיפוש)', ['rel:robot_settings', 'rel:route_mail', 'rel:photo_tag_tries', 'fn:set_robot_key', 'fn:robot_check', 'fn:robot_take_mail', 'fn:robot_mail_done', 'fn:robot_take_photos', 'fn:robot_save_tags', 'fn:robot_release_photo']],
  ['add-messages.sql', 'הודעות אליך בתוך האתר, ותשובות ממסך הניהול', ['rel:contact_threads', 'rel:contact_messages', 'fn:contact_send', 'fn:contact_read', 'fn:contact_admin_list', 'fn:contact_admin_send', 'fn:robot_take_contact_mail']],
  ['add-maker-mails.sql', 'מיילים ליוצרים על אישור ועל דחייה', ['rel:maker_mail', 'trg:makers.makers_approved_mail_tr', 'fn:reject_maker', 'fn:robot_take_maker_mail', 'fn:robot_maker_mail_done', 'fn:robot_maker_mail_stuck']],
  ['add-health-check.sql', 'בדיקות לילה, התראה על קוד שלא נשלח, וגיבוי שבועי', ['rel:code_failures', 'rel:robot_seen', 'fn:code_failed', 'fn:robot_watch', 'fn:robot_health', 'fn:robot_try_request', 'fn:robot_tables', 'fn:robot_backup']],
  ['add-buyer-routing.sql', 'הקונה שולח בקשה ישר ליוצרים שבחר', ['fn:send_request']],
  ['add-popularity.sql', 'הסדר ״הכי פנו אליהם״', ['rel:maker_contacts', 'fn:track_maker_contact', 'rel:public_maker_popularity']],
  ['add-push.sql', 'התראות לטלפון שלך', ['ext:pg_net', 'rel:push_subscriptions', 'rel:push_keys', 'rel:push_config', 'fn:push_send', 'fn:push_test', 'fn:push_new_maker', 'fn:push_new_request', 'fn:push_new_review', 'fn:push_storage', 'trg:makers.makers_push', 'trg:requests.requests_push', 'trg:reviews.reviews_push', 'trg:storage_alerts.storage_alerts_push', 'pol:push_subscriptions.owner manages own devices']],
  ['add-review-photos.sql', 'תמונות בביקורות, וביקורות רק ממי שרשום', ['col:reviews.photos', 'col:reviews.user_id', 'col:public_reviews.photos']],
  ['add-bot-guard.sql', 'הגנה מהצפת ביקורות', ['fn:throttle_reviews', 'trg:reviews.reviews_throttle']],
//@@beta
  ['add-photo-store.sql', 'אחסון נוסף לתמונות חדשות (Cloudflare)', ['rel:photo_files', 'rel:photo_views', 'fn:photo_put_ok', 'fn:photo_views_add']],
//@@end
  ['add-limits.sql', 'לוח ״כמה נשאר בחינם״', ['fn:limits_usage']],
//@@live
  ['add-photo-store.sql', 'אחסון נוסף לתמונות חדשות (Cloudflare)', ['rel:photo_files', 'rel:photo_views', 'fn:photo_put_ok', 'fn:photo_views_add']],
//@@end
  ['add-upload-guard.sql', 'הגנה על העלאת תמונות, ואזהרת מקום שסופרת הכול', ['fn:upload_ok', 'fn:storage_elsewhere_bytes']],
  ['add-verified-signup.sql', 'הרשמה רק עם קוד מהמייל', ['pol:makers.verified email adds a pending maker', 'nopol:makers.anon adds a pending maker', 'noanon:makers']]
];
const SC_KIND = { col: 'עמודה', rel: 'טבלה', fn: 'פעולה', trg: 'טריגר', pol: 'כלל גישה', ext: 'הרחבה', nopol: 'כלל ישן שעדיין קיים', noanon: 'מי שלא נכנס עם קוד עדיין יכול להירשם' };
const SC = { st: 'idle', data: null, at: 0 };
function scHas(d, item) {
  const i = item.indexOf(':'), k = item.slice(0, i), v = item.slice(i + 1), list = x => Array.isArray(d[x]) ? d[x] : [];
  if (k === 'nopol') return !list('pol').includes(v);
  if (k === 'noanon') return d.anon_insert_makers === false;
  return list(k).includes(v);
}
async function scRun() {
  if (SC.st === 'busy') return;
  SC.st = 'busy'; scDraw();
  const r = await dbq(s => s.rpc('setup_check'));
  if (!r.error && r.data && typeof r.data === 'object') { SC.st = 'ok'; SC.data = r.data; SC.at = Date.now(); }
  else if (r.error && (errCode(r.error) === 'PGRST202' || /could not find the function/i.test(String(r.error.message || '')))) SC.st = 'nohelper';
  else if (r.error && errCode(r.error) === '42501') SC.st = 'denied';
  else SC.st = 'failed';
  scDraw(); briefDraw();
}
const scLink = f => `<a class="link sm" href="https://github.com/behazmana/behazmana.github.io/blob/main/supabase/${esc(f)}" ${OUT}><bdi dir="ltr">${esc(f)}</bdi></a>`;
function scBody() {
  if (SC.st === 'idle') return '<p class="small muted">בודק אילו מקבצי העדכון (add-…sql) כבר רצו במסד הנתונים. רק קורא, לא משנה כלום.</p><button type="button" class="btn" data-act="sccheck">לבדוק</button>';
  if (SC.st === 'busy') return '<p class="muted" role="status">בודקים...</p>';
  if (SC.st === 'nohelper') return `<p class="note" role="note">כדי שהבדיקה תעבוד, צריך להריץ פעם אחת את הקובץ ${scLink('add-setup-check.sql')} באתר של Supabase, במסך SQL Editor. הוא רק קורא, ולא משנה שום דבר במסד.</p><button type="button" class="btn ghost" data-act="sccheck">לבדוק שוב</button>`;
  if (SC.st === 'denied') return '<p class="form-err" role="alert">המסד ענה שהבדיקה רק לבעלים. צאו והיכנסו שוב עם המייל של הבעלים.</p>';
  if (SC.st === 'failed') return '<p class="form-err" role="alert">הבדיקה לא הצליחה. בדקו שיש אינטרנט ונסו שוב.</p><button type="button" class="btn ghost" data-act="sccheck">לבדוק שוב</button>';
  const d = SC.data;
  const rows = SC_FILES.map(([f, title, need]) => {
    const miss = need.filter(x => !scHas(d, x)), st = !miss.length ? 'ok' : miss.length === need.length ? 'no' : 'part';
    const icon = { ok: '✅', no: '❌', part: '⚠️' }[st], word = { ok: 'פעיל', no: 'חסר', part: 'חלקי' }[st];
    const notes = [];
    if (f === 'add-robot.sql' && st === 'ok' && d.robot_key !== true) notes.push('הקובץ רץ, אבל עוד לא הוגדר המפתח של הסקריפט העוזר.');
    if (f === 'add-push.sql' && st === 'ok') notes.push('את החלק שבשרת (Edge Function בשם push) אי אפשר לבדוק מכאן. הכפתור ״שליחת בדיקה״ בהתראות בודק אותו.');
    const more = st === 'ok' ? '' : `<p class="small">${st === 'no' ? 'להריץ את הקובץ' : 'כדאי להריץ שוב את הקובץ'} ${scLink(f)} באתר של Supabase, במסך SQL Editor.${st === 'part' ? ' מה שחסר:' : ''}</p>${st === 'part' ? `<ul class="sc-miss">${miss.map(x => { const i = x.indexOf(':'); const k = x.slice(0, i); return `<li class="small muted">${SC_KIND[k]}${k === 'noanon' ? '' : `: <bdi dir="ltr">${esc(x.slice(i + 1))}</bdi>`}</li>`; }).join('')}</ul>` : ''}`;
    return { st, html: `<li class="sc-row sc-${st}"><div class="sc-line"><span aria-hidden="true">${icon}</span><span class="grow"><b>${esc(title)}</b><span class="small muted sc-file" dir="ltr">${esc(f)}</span></span><span class="small">${word}</span></div>${more}${notes.map(n => `<p class="small muted">${esc(n)}</p>`).join('')}</li>` };
  });
  const ok = rows.filter(x => x.st === 'ok').length;
  const when = new Date(SC.at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  return `<p role="status"><b>${ok === rows.length ? `כל ${rows.length} העדכונים פעילים.` : `${ok} מתוך ${rows.length} עדכונים פעילים.`}</b> <span class="small muted">נבדק ב־${when}</span></p>
    ${ok === rows.length ? '' : '<p class="small muted">מריצים את מה שחסר לפי הסדר כאן, מלמעלה למטה, ואז בודקים שוב.</p>'}
    <ul class="sc-list">${rows.map(x => x.html).join('')}</ul>
    <p class="small muted">הבדיקה לא כוללת את הבסיס (schema.sql), שהאתר לא היה עובד בלעדיו.</p>
    <button type="button" class="btn ghost" data-act="sccheck">לבדוק שוב</button>`;
}
const setupPanel = () => { if (SC.st === 'idle' && isOwner()) setTimeout(scRun, 0); return setupPanelHTML(); };   /* checks by itself when the admin screen opens; it only reads */
const setupPanelHTML = () => `<section class="panel" aria-labelledby="a-sc"><h2 class="sec-title" id="a-sc">בדיקת מסד הנתונים</h2><div id="sc-body" style="display:flex;flex-direction:column;gap:10px;margin-top:8px">${scBody()}</div></section>`;
function scDraw() { const el = document.getElementById('sc-body'); if (el) el.innerHTML = scBody(); }
function adminBody() {
  const gapList = 'display:flex;flex-direction:column;gap:12px';
  return `<div class="adm-bar"><p class="muted">${plural(AD.makers.length, 'יוצר אחד ממתין', 'יוצרים ממתינים', 'אין יוצרים ממתינים')}${AD.moreM ? ' ויש עוד' : ''} · ${plural(AD.requests.length, 'בקשה פתוחה אחת', 'בקשות פתוחות', 'אין בקשות פתוחות')}${AD.moreR ? ' ויש עוד' : ''}${AD.lst === 'ok' && AD.lpend.length ? ` · ${plural(AD.lpend.length, 'יצירה אחת ממתינה', 'יצירות ממתינות')}` : ''}</p><span class="row"><button class="chip" data-act="radrefresh">רענון</button><button class="chip" data-act="radlogout">יציאה</button></span></div>
      ${AD.err ? `<p class="form-err" role="alert">${esc(AD.err)}</p>` : ''}
      ${briefHTML()}
      ${acPanel()}
      ${window.BZPush ? BZPush.card(SB, CONFIG.SUPABASE_URL) : ''}
      ${limitsPanel()}
      ${(REAL.test || []).map(m => `<button type="button" class="link sm" data-act="rmaker" data-v="${esc(m.id)}">פרופיל הבדיקה שלכם (רק אתם רואים)</button>`).join('')}
      ${IS_BETA ? '' : '<a class="btn ghost block" href="beta/#home">לפתוח את הבטא</a>'}
      ${installCard()}
      ${thumbsPanel()}
      ${setupPanel()}
      <section aria-labelledby="a-mk"><div class="sec-head"><h2 class="sec-title" id="a-mk">יוצרים שמחכים לאישור</h2></div>
        <p class="small muted" style="margin-bottom:12px">בודקים שהעבודות באמת שלהם לפני שמאשרים. החדשות למעלה.</p>
        <div style="${gapList}">${AD.makers.map(m => `<article class="panel" id="mk-${esc(m.id)}">
          <div class="face-row">${m.portrait ? `<a class="av" href="${esc(photoURL(m.portrait))}" target="_blank" rel="noopener" aria-label="התמונה של ${esc(m.name)}, בגודל מלא">${rImg(m.portrait)}</a>` : `<span class="av"><span class="ini">${esc(initials(m.name))}</span></span>`}<div><b>${esc(m.name)}</b>${wsOnlyOf(admW(m)) ? ' <span class="wstag">רק סדנאות</span>' : ''}<div class="small muted">${esc(craftsLine(m))} · ${esc(m.city)} · ${esc(dateHe(m.created_at))}</div>${m.portrait ? '' : '<div class="small muted">בלי תמונה אישית</div>'}</div></div>
          <dl class="specs">${m.email ? `<div><dt>מייל</dt><dd dir="ltr">${esc(m.email)}</dd></div>` : ''}${m.phone ? `<div><dt>טלפון</dt><dd dir="ltr">${esc(m.phone)}</dd></div><div><dt>הטלפון באתר</dt><dd>${m.phone_public ? 'יוצג' : 'לא יוצג'}</dd></div>` : ''}${m.email ? `<div><dt>המייל באתר</dt><dd>${m.email_public ? 'יוצג' : 'לא יוצג'}</dd></div>` : ''}</dl>
          ${m.story ? `<p class="small rstory">${esc(m.story)}</p>` : ''}
          ${m.gives_workshops ? `<p class="small rstory"><b>סדנאות:</b> ${m.workshop_info ? '<br>' + esc(wsLines(m.workshop_info)) : 'בלי פרטים'}</p>` : ''}
          ${cleanSocials(m.socials).map(u => `<p class="small"><a class="link" href="${esc(u)}" ${OUT}>${socName(socKind(u))}: <bdi dir="ltr">${esc(u.replace('https://', ''))}</bdi></a></p>`).join('')}
          ${(m.photos || []).length ? `<div class="strip" style="grid-template-columns:repeat(3,1fr)">${m.photos.map((p, i) => `<a href="${esc(photoURL(p))}" target="_blank" rel="noopener" aria-label="עבודה ${i + 1} של ${esc(m.name)}, בגודל מלא">${rImg(p, `עבודה של ${m.name}`)}</a>`).join('')}</div>` : '<p class="small muted">לא הועלו תמונות.</p>'}
          <div class="row"><button class="btn small" data-act="radapprove" data-v="${esc(m.id)}">אישור</button><button class="btn small danger" data-act="radreject" data-v="${esc(m.id)}">דחייה</button></div></article>`).join('') || '<p class="empty">אין הרשמות שמחכות.</p>'}
          ${AD.moreM ? `<button class="btn ghost block" data-act="radmore" data-v="m" ${AD.loading ? 'disabled' : ''}>עוד הרשמות</button>` : ''}</div></section>
      ${AD.lst === 'gone' ? '' : `<section aria-labelledby="a-lp" ${AD.lpend.length || AD.lst === 'failed' ? '' : 'hidden'}><div class="sec-head"><h2 class="sec-title" id="a-lp">יצירות שמחכות לאישור</h2></div>
        ${AD.lst === 'failed' ? '<p class="form-err" role="alert">היצירות לא נטענו. לחצו על ״רענון״.</p>' : `<div style="${gapList}">${AD.lpend.map(l => adListing(l, 'pending')).join('') || '<p class="empty">אין יצירות שמחכות.</p>'}${AD.moreLP ? `<button class="btn ghost block" data-act="radmore" data-v="lp" ${AD.loading ? 'disabled' : ''}>עוד יצירות</button>` : ''}</div>`}</section>
      ${AD.lst === 'ok' ? `<section aria-labelledby="a-la"><div class="sec-head"><h2 class="sec-title" id="a-la">יצירות שמוצגות</h2></div><div style="${gapList}">${AD.lappr.map(l => adListing(l, 'approved')).join('') || '<p class="empty">אין יצירות מוצגות.</p>'}${AD.moreLA ? `<button class="btn ghost block" data-act="radmore" data-v="la" ${AD.loading ? 'disabled' : ''}>עוד יצירות</button>` : ''}</div></section>` : ''}`}
      <section aria-labelledby="a-rv"><div class="sec-head"><h2 class="sec-title" id="a-rv">ביקורות אחרונות</h2></div>
        <p class="small muted" style="margin-bottom:12px">ביקורת נכתבת על יוצר, לא על יצירה מסוימת. רק מי שנרשם עם מייל יכול לכתוב, והיא עולה מיד. השם הוא מה שהכותב הקליד.</p>
        <div style="${gapList}">${AD.rv.map(x => `<article class="panel"><b><a class="link" href="${esc(location.pathname)}#maker=${esc(x.maker_id)}" target="_blank" rel="noopener">${esc(cleanText((x.makers && x.makers.name) || '', 80)) || 'יוצר'}</a></b>${AD.rvN && AD.rvN[x.maker_id] ? ` <span class="small muted">${rvCount(AD.rvN[x.maker_id])}</span>` : ''}
          <p class="small muted" style="margin-top:4px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">${rvStars((+x.stars) | 0)}<span>נכתב בשם: ${esc(cleanText(x.name, 60))}</span></p><p class="small muted">${esc(rvWhen(x.created_at))}</p><p class="rstory" style="margin-top:6px">${esc(cleanBlock(x.body, 800))}</p>${x.photos.length ? `${rvPics(x.photos)}
          <div class="row" style="margin:8px 0"><button class="btn small ghost" data-act="radrvphno" data-v="${esc(x.id)}">הסרת התמונות</button></div>` : ''}<div class="row"><button class="btn small danger" data-act="radrvno" data-v="${esc(x.id)}">הסרה מהאתר</button></div></article>`).join('') || '<p class="empty">עוד אין ביקורות.</p>'}</div></section>
      <section aria-labelledby="a-rq"><div class="sec-head"><h2 class="sec-title" id="a-rq">${AD.ro ? 'בקשות פתוחות' : 'בקשות חדשות'}</h2></div>
        <div style="${gapList}">${AD.requests.map(reqRow).join('') || '<p class="empty">אין בקשות פתוחות.</p>'}
          ${AD.moreR ? `<button class="btn ghost block" data-act="radmore" data-v="r" ${AD.loading ? 'disabled' : ''}>עוד בקשות</button>` : ''}</div></section>`;
}
async function loadRoutes(ids) {
  const list = ids || AD.requests.map(r => r.id); if (!list.length) return;
  for (let i = 0; i < list.length; i += 40) {
    const chunk = list.slice(i, i + 40);
    const r = await dbq(s => s.from('request_routes').select('id,request_id,maker_id,status,seen_at,offer_note,offer_price_ils,created_at,updated_at').in('request_id', chunk).order('created_at'));
    if (r.error || !Array.isArray(r.data)) continue;
    chunk.forEach(id => { AD.routes[id] = []; }); r.data.forEach(x => { (AD.routes[x.request_id] || (AD.routes[x.request_id] = [])).push(x); });
  }
}
const MATCH_N = 4, MATCH_MIN = 3;
