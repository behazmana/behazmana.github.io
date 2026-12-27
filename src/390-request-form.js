/* ---------- request targeting: lists the buyer picks from, and how they read back ---------- */
const CITIES = [['כרמיה',31.60,34.55],['חשמונאים',31.93,35.02],['עמיקם',32.56,35.02],['באר גנים',31.71,34.60],['תל אביב-יפו',32.08,34.78],['ירושלים',31.77,35.21],['חיפה',32.79,34.99],['ראשון לציון',31.97,34.80],['פתח תקווה',32.09,34.89],['אשדוד',31.80,34.65],['נתניה',32.33,34.86],['באר שבע',31.25,34.79],['בני ברק',32.08,34.83],['חולון',32.01,34.77],['רמת גן',32.07,34.82],['בת ים',32.02,34.75],['אשקלון',31.67,34.57],['רחובות',31.89,34.81],['הרצליה',32.16,34.84],['כפר סבא',32.18,34.91],['חדרה',32.43,34.92],['מודיעין-מכבים-רעות',31.90,35.01],['לוד',31.95,34.90],['רמלה',31.93,34.87],['רעננה',32.18,34.87],['הוד השרון',32.15,34.89],['רמת השרון',32.15,34.84],['גבעתיים',32.07,34.81],['קריית אתא',32.81,35.11],['קריית גת',31.61,34.76],['נהריה',33.00,35.10],['עכו',32.93,35.08],['כרמיאל',32.91,35.30],['טבריה',32.79,35.53],['נצרת',32.70,35.30],['נוף הגליל',32.70,35.33],['עפולה',32.61,35.29],['בית שאן',32.50,35.50],['צפת',32.96,35.50],['קריית שמונה',33.21,35.57],['מעלות-תרשיחא',33.02,35.27],['שדרות',31.52,34.60],['נתיבות',31.42,34.59],['אופקים',31.31,34.62],['דימונה',31.07,35.03],['ערד',31.26,35.21],['אילת',29.56,34.95],['מצפה רמון',30.61,34.80],['קריית ביאליק',32.84,35.08],['קריית מוצקין',32.84,35.07],['קריית ים',32.85,35.07],['טירת כרמל',32.76,34.97],['נשר',32.77,35.04],['יקנעם עילית',32.66,35.10],['זכרון יעקב',32.57,34.95],['פרדס חנה-כרכור',32.47,34.97],['בנימינה',32.52,34.95],['קיסריה',32.50,34.90],['קריית טבעון',32.72,35.13],['מגדל העמק',32.68,35.24],['מעלה אדומים',31.78,35.30],['בית שמש',31.75,34.99],['מבשרת ציון',31.80,35.15],['ביתר עילית',31.69,35.12],['מודיעין עילית',31.94,35.04],['אלעד',32.05,34.95],['ראש העין',32.10,34.96],['יבנה',31.88,34.74],['גדרה',31.81,34.78],['נס ציונה',31.93,34.80],['קריית אונו',32.06,34.86],['אור יהודה',32.03,34.85],['יהוד-מונוסון',32.03,34.89],['גני תקווה',32.06,34.87],['שוהם',32.00,34.95],['כוכב יאיר',32.22,34.99],['קלנסווה',32.28,34.98],['טייבה',32.27,35.01],['טירה',32.23,34.95],['אום אל-פחם',32.52,35.15],['באקה אל-גרביה',32.42,35.04],['סחנין',32.86,35.30],['שפרעם',32.81,35.17],['טמרה',32.85,35.20],['רהט',31.39,34.75],['כפר קאסם',32.11,34.98],['קדימה-צורן',32.28,34.92],['אבן יהודה',32.27,34.88],['כפר יונה',32.32,34.93],['פרדסיה',32.31,34.91],['אור עקיבא',32.51,34.92],['גבעת שמואל',32.08,34.85],['ראש פינה',32.97,35.55],['קצרין',32.99,35.69],['חצור הגלילית',32.98,35.54],['עומר',31.27,34.85],['להבים',31.37,34.82],['מיתר',31.33,34.93],['ירוחם',30.99,34.93],['קריית מלאכי',31.73,34.74],['באר יעקב',31.94,34.84],['מזכרת בתיה',31.85,34.84],['גן יבנה',31.79,34.71],['שלומי',33.07,35.15],['עתלית',32.69,34.94],['דלית אל-כרמל',32.69,35.05],['יפיע',32.69,35.28],['גבעת זאב',31.86,35.17],['אריאל',32.10,35.17],['מעלה אפרים',32.12,35.38]];
const normCity = t => String(t || '').replace(/["'׳״\-–.,()]/g, ' ').replace(/קרית/g, 'קריית').replace(/\s+/g, ' ').trim();
const CITY_N = CITIES.map(([n, la, lo]) => ({ n, k: normCity(n), la, lo }));
/* a city typeahead for every input[data-city]: a list right under the input with the cities that contain what was typed (prefix matches first). The value stays the plain city text. */
const cityKey = t => normCity(String(t || '').replace(/[֑-ׇ]/g, '').toLowerCase()).replace(/\s+/g, '');
const AH = { input: null, list: null, items: [], on: -1 };
function aheadClose() {
  if (AH.list) AH.list.remove();
  if (AH.input) { AH.input.setAttribute('aria-expanded', 'false'); AH.input.removeAttribute('aria-activedescendant'); }
  AH.input = AH.list = null; AH.items = []; AH.on = -1;
}
function aheadMatches(q) {
  const k = cityKey(q); if (!k) return [];
  const pre = [], mid = [];
  CITY_N.forEach(c => { const ck = cityKey(c.n), i = ck.indexOf(k); if (i === 0) pre.push(c.n); else if (i > 0) mid.push(c.n); });
  return pre.concat(mid).slice(0, 12);
}
function aheadOpen(inp) {
  const q = inp.value.trim();
  if (!q) { aheadClose(); return; }
  if (AH.input !== inp) { aheadClose(); AH.input = inp; }
  if (!AH.list) {
    const w = inp.parentElement; w.classList.add('ahead-w');
    AH.list = document.createElement('ul'); AH.list.className = 'ahead'; AH.list.id = 'ahead-list'; AH.list.setAttribute('role', 'listbox'); AH.list.setAttribute('aria-label', 'ערים');
    w.appendChild(AH.list);
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-controls', 'ahead-list');
  }
  AH.items = aheadMatches(q); AH.on = -1;
  AH.list.innerHTML = AH.items.length ? AH.items.map((n, i) => `<li role="option" id="ahead-${i}" aria-selected="false" data-n="${esc(n)}">${esc(n)}</li>`).join('') : '<li class="none" role="presentation">לא מצאנו. אפשר לכתוב את העיר.</li>';
  inp.setAttribute('aria-expanded', 'true'); inp.removeAttribute('aria-activedescendant');
  AH.list.scrollIntoView({ block: 'nearest' });
}
function aheadPick(name) {
  const inp = AH.input; if (!inp) return; inp.value = name;
  inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
  aheadClose();
}
function aheadMove(d) {
  if (!AH.items.length) return;
  AH.on = (AH.on + d + AH.items.length) % AH.items.length;
  [...AH.list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === AH.on)));
  const li = AH.list.children[AH.on]; AH.input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' });
}
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input[data-city]') && e.isTrusted !== false) aheadOpen(e.target); });
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.matches || !t.matches('input[data-city]')) return;
  if (!AH.list || AH.input !== t) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); aheadMove(1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); aheadMove(-1); }
  else if (e.key === 'Enter' && AH.on >= 0) { e.preventDefault(); aheadPick(AH.items[AH.on]); }
  else if (e.key === 'Escape') { e.stopPropagation(); aheadClose(); }
}, true);
document.addEventListener('pointerdown', e => { const li = e.target.closest && e.target.closest('.ahead li[data-n]'); if (li) { e.preventDefault(); aheadPick(li.dataset.n); } else if (AH.input && e.target !== AH.input) aheadClose(); });
document.addEventListener('focusout', e => { if (AH.input && e.target === AH.input) setTimeout(() => { if (AH.input && document.activeElement !== AH.input) aheadClose(); }, 120); });
function cityPoint(name) {
  const q = normCity(name); if (q.length < 3) return null;
  const a = CITY_N.find(c => c.k === q) || CITY_N.find(c => c.k.includes(q) && q.length >= 4) || CITY_N.find(c => q.includes(c.k) && c.k.length >= 4);
  return a ? { la: a.la, lo: a.lo, n: a.n } : null;
}
const kmBetween = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(b.la - a.la), dn = r(b.lo - a.lo), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.la)) * Math.cos(r(b.la)) * Math.sin(dn / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(h))); };
const DELIV = { pickup: 'איסוף אצל היוצר', ship: 'משלוח אליי', brings: 'שהיוצר יגיע אליי' };
const OCC = { gift: 'מתנה', home: 'לבית', wedding: 'לחתונה או לאירוע', business: 'לעסק', memorial: 'להנצחה', kids: 'לילדים', other: 'אחר' };
function reqFacts(o) {
  const f = [], dl = (Array.isArray(o.delivery) ? o.delivery : []).filter(k => DELIV[k]).map(k => DELIV[k]);
  if (o.city) f.push(['עיר', cleanText(o.city, 60)]); if (dl.length) f.push(['קבלה', dl.join(', ')]); if (OCC[o.occasion]) f.push(['למה', OCC[o.occasion]]);
  if (o.due_date && /^\d{4}-\d{2}-\d{2}/.test(String(o.due_date))) f.push(['תאריך יעד', dateHe(String(o.due_date).slice(0, 10))]);
  return f;
}
const factsHTML = o => { const f = reqFacts(o); return f.length ? `<dl class="specs">${f.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''; };
const todayStr = () => new Date().toLocaleDateString('en-CA');

/* the inspiration picture travels as a line with a link inside the request words: people see the picture, not the link */
const REF_LINE = /(?:^|\n)תמונה להשראה: (\S+)/;
//@@live
const refPath = text => { const m = REF_LINE.exec(text || ''); if (!m) return ''; const base = photoURL('a/b').slice(0, -3); if (!m[1].startsWith(base)) return ''; try { const p = decodeURIComponent(m[1].slice(base.length)); return okPath(p) ? p : ''; } catch (e) { return ''; } };
const refText = text => refPath(text) ? text.replace(REF_LINE, '').trim() : text;
const refPic = text => { const p = refPath(text); return p ? `<a class="refpic" href="${esc(photoURL(p))}" ${OUT}>${rImg(p, 'התמונה להשראה')}<span class="small muted">תמונה להשראה</span></a>` : ''; };
//@@beta
const REF_ALL = /(?:^|\n)תמונה להשראה: (\S+)/g, RB = 'request-refs', REF_MAX = 10, TEXT_MAX = 4000;
/* a picture link in a request, back to { b: bucket, p: path }. Only our own two places: the makers' photos, and the pictures buyers add to a request */
const refOf = url => { for (const base of [BUCKET, RB].flatMap(b => [SB_PHOTOS, PHOTOS_URL].filter(Boolean).map(at => `${at}/${b}/`))) { const b = base.split('/').at(-2); if (String(url).startsWith(base)) { try { const p = decodeURIComponent(String(url).slice(base.length)); if (okPath(p)) return { b, p }; } catch (e) { /* not ours */ } } } return null; };
const refList = text => [...String(text || '').matchAll(REF_ALL)].map(m => refOf(m[1])).filter(Boolean).slice(0, REF_MAX);

const refText = text => String(text || '').replace(REF_ALL, (all, u) => refOf(u) ? '' : all).trim();
const refPic = text => { const L = refList(text); return L.length ? `<div class="refpics">${L.map((r, i) => `<a class="refpic" href="${esc(photoURL(r.p, r.b))}" ${OUT} aria-label="${esc('תמונה להשראה ' + (i + 1) + ', בגודל מלא')}">${rImg(r.p, '', r.b)}</a>`).join('')}<span class="small muted">${L.length === 1 ? 'תמונה להשראה' : L.length + ' תמונות להשראה'}</span></div>` : ''; };
//@@end
/* ---------- the request form (new and edit share one layout) ---------- */
let PT = null;                                       // the token of the request being sent: kept across retries so a retry never saves it twice
//@@live
const likeCard = p => okPath(p) ? `<div class="likeref">${rImg(p, 'התמונה שבחרתם')}<p><b>התמונה תצורף לבקשה</b><span class="small muted">כתבו מה לשנות: גודל, צבע, חומר.</span><button type="button" class="link sm" data-act="unlike">להסיר את התמונה</button></p><input type="hidden" name="like" value="${esc(p)}"></div>` : '';
//@@beta
/* the reference pictures of the request being written (post) and of the one being edited: { b, p } is already online, { blob, url } waits on the phone until sending */
const RF = { post: [], edit: [], tok: '' };
const rfOf = f => f && f.dataset.form === 'editreq' ? RF.edit : RF.post;
const refsInner = L => `<div class="refrow">${L.map((x, i) => `<div class="art"><img src="${esc(x.url || photoURL(smallPath(x.p) || x.p, x.b))}" alt="${esc('תמונה להשראה ' + (i + 1))}" decoding="async" draggable="false"><button type="button" class="rm" data-act="refrm" data-v="${i}" aria-label="${esc('הסרת תמונה ' + (i + 1))}">${svg(UI.close)}</button></div>`).join('')}</div>
  ${L.length < REF_MAX ? `<div class="refadd"><button type="button" class="btn ghost small" data-act="refcoll">${svg(UI.bookmark)}מהאוספים שלי</button><button type="button" class="btn ghost small" data-act="refdev">${svg(UI.image)}מהמכשיר</button></div>` : `<p class="small muted">הגעתם ל־${REF_MAX} תמונות.</p>`}`;
const refsBox = L => `<div class="field" id="p-refs"><span class="lbl" id="p-refs-h">תמונות להשראה <span class="m">(לא חובה, עד ${REF_MAX})</span></span>
  <p class="hint">תמונות עוזרות ליוצר להבין מה אתם רוצים. אפשר לבחור מהאוספים שלכם באתר, או מהטלפון.</p>
  <div id="p-refbox">${refsInner(L)}</div><p class="small" id="p-refmsg" role="status"></p>
  <input type="file" id="p-reffile" accept="image/*" multiple hidden></div>`;
function drawRefs(f) { const box = f && f.querySelector('#p-refbox'); if (box) box.innerHTML = refsInner(rfOf(f)); }
/* a picture from the phone: drawn again on a canvas (no camera details or location leave the phone), up to 1600px, as JPEG */
async function refPrep(file) {
  if (!typeOf(file) || file.size > HARD_MAX) return null;
  try {
    const img = await decodeImg(file), W = img.naturalWidth, H = img.naturalHeight; if (!W || !H || W * H > 150e6) return null;
    const k = Math.min(1, 1600 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    const c = scaledCanvas(img, W, H, w, h), blob = await jpegOf(c, .85); c.width = c.height = 0;
    return blob && blob.size < 3e6 ? { blob, url: URL.createObjectURL(blob) } : null;
  } catch (e) { return null; }
}
async function refAddFiles(f, files) {
  const L = rfOf(f), msg = f.querySelector('#p-refmsg'), notes = [];
  if (msg) msg.textContent = 'מכינים את התמונות...';
  for (const file of files) {
    if (L.length >= REF_MAX) { notes.push(`אפשר עד ${REF_MAX} תמונות. את השאר לא הוספנו.`); break; }
    const x = await refPrep(file); if (x) L.push(x); else notes.push(`לא הצלחנו לקרוא את ${fileLabel(file)}. נסו תמונה אחרת.`);
  }
  if (msg) msg.textContent = notes.join(' ');
  drawRefs(f); pdSoon(f);
}
/* before sending: the pictures from the phone go up one at a time, each under a random name that cannot be guessed */
async function refUpload(f, btn) {
  const L = rfOf(f), wait = L.filter(x => x.blob && !x.p);
  for (let i = 0; i < wait.length; i++) {
    btn.textContent = `מעלים תמונה ${i + 1} מתוך ${wait.length}`;
    const p = `r/${crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36)}.jpg`;
    const { error, path } = await uploadOne(RB, p, wait[i].blob);
    if (error) throw error;
    wait[i].b = RB; wait[i].p = path;
  }
}
//@@end
/* ---------- the buyer chooses who gets the request ----------
   Needs the database function send_request (supabase/add-buyer-routing.sql). Until it exists nothing here shows, and a request works as before. */
const PICK_MAX = 5, PICK_SHOW = 5;   /* how many may be chosen, and how many are shown before "more makers" */
const PICK = { st: 'unknown', ids: new Set(), more: false, fold: false, q: '', done: '', run: '', timer: 0 };
function probePick() {
  if (PICK.p) return PICK.p;
  return (PICK.p = askPick().finally(() => { PICK.p = null; }));
}
async function askPick() {
  if (!CFG_ON || WAITING() || PICK.st === 'on') return;
  if (PV !== 'admin') { PICK.st = 'on'; drawPick(); return; }   /* a preview sends nothing, it only shows the screen */
  if (!SB) { setTimeout(() => { if (cur().s === 'post') probePick(); }, 700); return; }
  PICK.st = 'busy';
  const r = await dbq(x => x.rpc('send_request', { p_token: null, p_makers: [] }));   /* with no token it changes nothing and answers 0 */
  PICK.st = !r.error ? 'on' : r.gone ? 'off' : 'unknown'; drawPick(); if (PICK.st === 'on' && isOwner() && AD.loaded) redrawAdmin();
}
/* ----- who fits: the craft decides who may be chosen, what the buyer wrote decides who comes first ----- */
const PICK_HITS = new Map();   /* "word of the request + word of the maker" asked once */
const pickHit = (t, word) => { const k = t.w + ' ' + word; let v = PICK_HITS.get(k); if (v === undefined) { if (PICK_HITS.size > 60000) PICK_HITS.clear(); PICK_HITS.set(k, v = hitStrength(t, word)); } return v; };
/* the meaningful words of a request, each with how much it says: the thing itself most, then the material, then look and finish */
function pickTerms(text) {
  const skip = new Set([...MATCH_STOP, ...'צריכים משהו כזה כזאת שיהיה שתהיה יהיה תהיה בבית שלנו שלהם קצת יותר מתנה למשל בערך אחד אחת שני שתי אותו אותה עבורי'.split(' ').map(finalLetters)]);
  const seen = new Set(), out = [];
  const said = String(text).match(/[\u0591-\u05c7\u05d0-\u05ea׳״'"a-zA-Z0-9]+/g) || [];
  for (let i = 0; i < said.length; i++) {
    let raw = said[i];
    if (said[i + 1] && phraseOf(norm(raw), norm(said[i + 1]))) raw += ' ' + said[++i];
    const t = photoTerms(raw)[0]; if (!t || t.w.length < 2 || skip.has(t.w)) continue;
    const shapes = [...t.alts].filter(x => x.length >= 3); if (seen.has(t.w) || shapes.some(x => seen.has(x))) continue;
    [t.w, ...shapes].forEach(x => seen.add(x));
    const B = bag(raw), is = list => list.some(x => inBag(B, x));
    const ideas = conceptsOf(t.w), kinds = ideas.map(c => c.type), home = conceptsOf('בית')[0];
    const place = ideas.length && ideas.every(c => c === home || c.up.includes(home));
    out.push({ t, w: place ? 1.5 : is(Object.keys(PRODUCT_CRAFT)) || kinds.includes('thing') ? 5 : is(MATERIALS) || kinds.includes('material') ? 4 : is(CUSTOMS) || is(LOOKS) || kinds.includes('look') ? 2 : kinds.includes('occasion') ? 1.5 : 1, label: raw.replace(/^["'׳״]+|["'׳״]+$/g, '') });
    if (out.length === 40) break;
  }
  return out;
}
/* what a maker shows and says: names, descriptions and picture words of their works count most, then their own story, then workshops */
function pickEvidence(m) {
  const set = x => [...new Set(withPhrases(toks(x), true))];
  return [[set(worksOf(m).map(p => `${capOf(m.id, p)} ${noteOf(m.id, p)} ${TAGS.get(p) || ''}`).join(' ')), 1], [set(`${m.story || ''} ${craftsLine(m)}`), .7], [set(m.workshops ? wsWords(m) : ''), .3]];
}
const pickFound = (ev, t) => { let best = 0; for (const [words, tier] of ev) for (const w of words) { const v = pickHit(t, w) * tier; if (v > best) best = v; } return best; };
/* up to three different ideas that made this maker fit, as plain words ("בתנור" is shown as "תנור") */
function pickWhy(hits) {
  const { at } = lexicon(), out = [], ideas = new Set();
  for (const { o, solid } of hits) {
    if (o.w <= 1 || !solid) continue;
    let label = o.label;
    if (!at.has(norm(label)) && /^[הוכלמבש]/.test(label) && at.has(norm(label.slice(1)))) label = label.slice(1);
    const c = conceptsOf(norm(label)), key = c.length ? c[0] : norm(label);
    if (ideas.has(key)) continue;
    ideas.add(key); out.push(label);
    if (out.length === 3) break;
  }
  return out;
}
function pickRows(f) {
  const fd = new FormData(f), want = fd.getAll('crafts').filter(hasCraft), city = String(fd.get('city') || '').trim();
  const other = fd.get('otherOn') ? String(fd.get('other') || '').trim() : '';
  const title = String(fd.get('title') || ''), text = String(fd.get('text') || '');
  const terms = pickTerms(`${title} ${text} ${other}`), otherTerms = pickTerms(other);
  const named = new Set(pickTerms(title).map(o => o.t.w));
  terms.forEach(o => { if (named.has(o.t.w) && o.w > 1.5) o.w *= 2; });
  const byWord = new Map(Object.entries(PRODUCT_CRAFT).map(([k, v]) => [norm(k), v]));
  const implied = new Set([...understand({ title, text }).products.flatMap(p => PRODUCT_CRAFT[p] || []), ...terms.flatMap(o => conceptsOf(o.t.w).flatMap(c => c.words.flatMap(w => byWord.get(w) || [])))]), at = city ? cityPoint(city) : null;
  const list = REAL.list.filter(m => !m.wsOnly && (m.id !== PV_ID || PV !== 'admin')).map((m, i) => ({ m, i, ev: pickEvidence(m) }));
  list.forEach(x => { x.found = terms.map(o => pickFound(x.ev, o.t)); });
  /* a word that few makers answer says more than a word everybody answers */
  const rare = terms.map((o, k) => 1 + Math.log(list.length / Math.max(1, list.filter(x => x.found[k]).length)));
  return list.map(({ m, i, ev, found }) => {
    const cr = mcrafts(m), shared = want.filter(c => cr.includes(c)).length, mp = at && cityPoint(m.city);
    const fit = shared > 0 || otherTerms.some(o => pickFound(ev, o.t) >= STRONG * .7);
    /* an idea that is only related counts for little, and is never given as a reason */
    const hits = terms.map((o, k) => { const solid = found[k] >= STRONG * .7; return { o, solid, v: o.w * rare[k] * found[k] * (solid ? 1 : .3) }; }).filter(h => h.v > 0).sort((a, b) => b.v - a.v);
    /* their works, one by one: the best three count, and so does having many of them */
    const works = worksOf(m).map((p, k) => ({ p, k, v: workScore(m, p, terms.map(o => o.t), terms.map((o, n) => o.w * rare[n])) })).sort((a, b) => b.v - a.v || a.k - b.k);
    const seen = works.filter(w => w.v > 0), deep = seen.slice(0, 3).reduce((a, w) => a + w.v, 0) + Math.min(8, seen.length);
    let sc = shared * 10 + (cr.some(c => implied.has(c)) ? 12 : 0) + hits.reduce((a, h) => a + h.v * 6, 0) + deep * 3;
    if (mp) { const km = kmBetween(at, mp); sc += km <= 30 ? 8 : km <= 100 ? 4 : 0; }
    const rt = RATE.map[m.id] || null;
    if (rt) sc += (rt.avg - 3) * 8 + Math.min(8, rt.n) * 1.5;   /* what buyers wrote: lifts among similar makers, never above one who makes the thing */
    const pop = POP.map[m.id];
    if (pop) sc += Math.max(Math.min(9, Math.log2(1 + pop.n) * 2), pop.fresh ? 6 : 0);   /* small: never above fit, close to what being near is worth */
    return { m, fit, sc, rt, i, why: pickWhy(hits), works: works.map(w => w.p), shown: seen.length };
  }).sort((a, b) => b.fit - a.fit || b.sc - a.sc || a.i - b.i);
}
/* what the buyer has to do before sending: null when choosing is not in play (no database function, makers not loaded) */
function pickState(f) {
  if (PICK.st !== 'on' || !REAL.loaded || !REAL.list.some(m => !m.wsOnly)) return null;
  const rows = pickRows(f), fd = new FormData(f), asked = !!(fd.getAll('crafts').length || (fd.get('otherOn') && String(fd.get('other') || '').trim()));
  const fits = asked ? rows.filter(x => x.fit) : [];
  /* only makers who fit can be chosen. Before a field is picked, a maker already chosen from their page stays */
  const chosen = rows.filter(x => PICK.ids.has(x.m.id) && (!asked || x.fit));
  const written = String(fd.get('text') || '').trim(), ready = asked && fits.length > 0 && written.length > 3;
  const sig = [fd.getAll('crafts').join(), fd.get('otherOn') ? String(fd.get('other') || '').trim() : ''].join('|');   /* a new search is a new field of craft; more words only reorder the list */
  if (ready && matchMedia('(prefers-reduced-motion: reduce)').matches) PICK.done = sig;
  /* the short search is shown once for what was written; after makers are ticked it does not come back */
  const searching = ready && PICK.done !== sig && !(chosen.length && PICK.done);
  return { rows, fits, rest: rows.filter(x => !x.fit), asked, chosen, ready, searching, sig };
}
const pickFace = m => { const face = m.portrait || m.photos[0]; return `<span class="av">${face ? rImg(face, '') : `<span class="ini">${esc(initials(m.name))}</span>`}</span>`; };
const pickStars = rt => rt ? `<span class="small pickrate">★ ${fmtAvg(rt.avg)} · ${rt.n === 1 ? 'ביקורת אחת' : `${rt.n} ביקורות`}</span>` : '';
const pickRow = ({ m, why, works, rt }, can, top) => `<li class="pickm${can ? '' : ' no'}${top ? ' best' : ''}" data-name="${esc(norm(m.name))}"><label><input type="checkbox" ${can ? 'data-pick' : 'disabled data-nofit'}="${esc(m.id)}">${pickFace(m)}<span class="info"><b>${esc(m.name)}</b><span class="small muted">${esc(craftsLine(m))}${m.city ? ` · ${esc(m.city)}` : ''}</span>${pickStars(rt)}${can && why.length ? `<span class="small pickwhy">מתאים לפי: ${esc(why.join(', '))}</span>` : ''}</span></label>
  ${top && works.length ? `<div class="pickshots">${works.slice(0, 3).map(p => `<button type="button" data-act="pickpeek" data-v="${esc(m.id)}" aria-label="${esc('לעבודות של ' + m.name)}">${rImg(p, '')}</button>`).join('')}</div>` : ''}
  <button type="button" class="link sm pickpro" data-act="pickpeek" data-v="${esc(m.id)}">${top ? 'לפרופיל ולכל העבודות' : 'לפרופיל'}</button></li>`;
/* the markup does not depend on what is ticked, so ticking never rebuilds or reorders the list (syncPick does the ticking) */
function pickHTML(x) {
  if (!x) return '';
  const fits = x.asked ? x.fits : x.chosen, others = x.asked ? x.rest : [];
  const best = x.asked ? fits.slice(0, PICK_SHOW) : fits, next = fits.slice(best.length);
  const head = `<legend class="lbl pickhead"><button type="button" class="pickfold" data-act="pickfold" aria-expanded="true"><span>למי לשלוח? ${x.asked && !x.fits.length ? '' : STAR}</span><span class="small muted" id="p-picked" role="status"></span><i aria-hidden="true"></i></button></legend>`;
  if (x.searching) return `${head}<div class="pickbody"><div class="picksearch" role="status"><div class="pickfaces" aria-hidden="true">${x.fits.slice(0, 5).map(r => pickFace(r.m)).join('')}</div>
    <p><span>קוראים את הבקשה שלכם</span><span>עוברים על העבודות</span><span>מוצאים את המתאימים</span></p><i aria-hidden="true"></i></div></div>`;
  return `${head}
    <div class="pickbody">
    ${!x.asked ? '<p class="small muted">בחרו תחום, ונציג את היוצרים שמתאימים.</p>' : !x.fits.length ? '<p class="note">אין כרגע יוצרים שמתאימים לבקשה. אפשר לשלוח, ונחפש לכם.</p>' : `<p class="small muted">אפשר עד ${PICK_MAX} יוצרים. הם יקבלו את הבקשה ואת פרטי הקשר שלכם.${x.ready ? '' : ' כתבו פרטים על היצירה, ונסדר אותם לפי ההתאמה.'}</p>`}
    ${fits.length || others.length ? `<div class="pickbox${x.ready ? ' found' : ''}">${x.ready && best.length ? '<p class="pickgroup">הכי מתאימים לכם</p>' : ''}<ul class="picklist">${best.map(r => pickRow(r, true, x.ready)).join('')}</ul>
      ${next.length || others.length ? `<div class="pickrest">
        <div class="search sq pfind">${svg(UI.search)}<input id="p-find" type="search" maxlength="60" autocomplete="off" aria-label="חיפוש יוצר לפי שם"></div>
        <ul class="picklist picknext">${next.map(r => pickRow(r, true)).join('')}</ul>
        ${others.length ? `<div class="pickothers"><p class="small muted">מתחומים אחרים, לא מתאימים לבקשה הזו</p><ul class="picklist">${others.map(r => pickRow(r, false)).join('')}</ul></div>` : ''}
        <p class="small muted pickno" hidden>לא נמצא יוצר בשם הזה.</p></div>
      <button type="button" class="btn small ghost pickmorebtn" data-act="pickmore"></button>` : ''}</div>` : ''}
    </div>`;
}
function syncPick(box, x) {
  if (!x) return;
  const on = new Set(x.chosen.map(r => r.m.id)), q = PICK.more ? norm(PICK.q) : '', body = box.querySelector('.pickbody'); if (!body) return;
  box.querySelectorAll('[data-pick]').forEach(el => { const is = on.has(el.dataset.pick); el.checked = is; el.disabled = !is && on.size >= PICK_MAX; el.closest('.pickm').classList.toggle('on', is); });
  /* closed: the five, and anyone already chosen from further down. Open: everyone, with search by name */
  const rest = box.querySelector('.pickrest'), others = box.querySelector('.pickothers'), find = box.querySelector('#p-find');
  box.querySelectorAll('.pickm').forEach(li => { li.hidden = q ? !li.dataset.name.includes(q) : !PICK.more && !!li.closest('.picknext') && !li.classList.contains('on'); });
  if (find) find.closest('.pfind').hidden = !PICK.more;
  if (others) others.hidden = !PICK.more || !others.querySelector('.pickm:not([hidden])');
  const head = box.querySelector('.pickgroup'); if (head) head.hidden = !!q;
  const none = box.querySelector('.pickno'); if (none) none.hidden = !q || !!box.querySelector('.pickm:not([hidden])');
  if (rest) rest.hidden = !PICK.more && !rest.querySelector('.picknext .pickm.on');
  const more = box.querySelector('[data-act="pickmore"]'); if (more) { more.textContent = PICK.more ? 'פחות יוצרים' : 'עוד יוצרים'; more.setAttribute('aria-expanded', String(PICK.more)); }
  body.hidden = PICK.fold; box.querySelector('.pickfold').setAttribute('aria-expanded', String(!PICK.fold));
  box.querySelector('#p-picked').textContent = on.size === 1 ? 'נבחר יוצר אחד' : on.size ? `נבחרו ${on.size} יוצרים` : '';
  if (find && find.value !== PICK.q) find.value = PICK.q;
}
let PICK_IO = null;
function pickWait(box, x) {
  if (!x || !x.searching) { clearTimeout(PICK.timer); PICK.run = ''; if (PICK_IO) { PICK_IO.disconnect(); PICK_IO = null; } return; }
  const start = () => { if (PICK.run === x.sig) return; clearTimeout(PICK.timer); PICK.run = x.sig; box.querySelector('.picksearch').classList.add('go'); PICK.timer = setTimeout(() => { PICK.done = x.sig; PICK.run = ''; drawPick(); }, 1900); };
  if (PICK.run === x.sig) { const el = box.querySelector('.picksearch'); if (el) el.classList.add('go'); return; }
  clearTimeout(PICK.timer); PICK.run = '';
  if (PICK_IO) PICK_IO.disconnect();
  if (!('IntersectionObserver' in window)) return start();
  PICK_IO = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) { PICK_IO.disconnect(); PICK_IO = null; start(); } }, { threshold: .6 });
  const el = box.querySelector('.picksearch'); if (el) PICK_IO.observe(el);
}
/* a look at one maker without leaving the request: their words and all their works, the fitting ones first */
function peekHTML(m, x) {
  const row = x.rows.find(r => r.m.id === m.id), on = x.chosen.some(r => r.m.id === m.id), can = !x.asked ? on : row.fit, full = !on && x.chosen.length >= PICK_MAX;
  return `<div class="sheet-body peek"><div class="peekhead">${pickFace(m)}<div><h2 class="sec-title">${esc(m.name)}</h2><p class="small muted">${esc(craftsLine(m))}${m.city ? ` · ${esc(m.city)}` : ''}${m.workshops ? ' · מעבירים גם סדנאות' : ''}</p></div></div>
    <div class="peekworks">${row.works.map(p => `<button type="button" data-act="peekbig" aria-pressed="false" aria-label="${esc(capOf(m.id, p) || 'הגדלת התמונה')}"><img ${smAttrs(p)} alt="" loading="lazy" decoding="async"></button>`).join('')}</div>
    ${m.story ? `<p class="peekstory">${esc(m.story)}</p>` : ''}
    <div class="peekfoot">${can ? `<button type="button" class="btn block" data-act="peekpick" data-v="${esc(m.id)}" ${full ? 'disabled' : ''}>${on ? 'לבטל את הבחירה' : full ? `כבר בחרתם ${PICK_MAX}` : `לבחור את ${esc(m.name)}`}</button>` : '<p class="small muted">לא מתאים לתחום שבחרתם.</p>'}</div></div>`;
}
function drawPick() {
  const f = document.querySelector('#view form[data-form="post"]'), box = f && f.querySelector('#p-pick'); if (!box) return;
  if (SB && PICK.st === 'on' && !RATE.loaded && !PICK.rated) { PICK.rated = true; loadRatings(); }
  const x = pickState(f), html = pickHTML(x);
  if (box.dataset.h !== html) {
    const a = document.activeElement, id = a && box.contains(a) ? a.id : '', pk = a && box.contains(a) ? a.dataset.pick : '', sc = box.querySelector('.pickbox'), at = sc ? sc.scrollTop : 0;
    box.innerHTML = html; box.dataset.h = html;
    const now = box.querySelector('.pickbox'); if (now) now.scrollTop = at;
    const el = id ? box.querySelector('#' + id) : pk ? box.querySelector(`[data-pick="${CSS.escape(pk)}"]`) : null; if (el) el.focus({ preventScroll: true });
  }
  box.hidden = !html;
  syncPick(box, x);
  if (f.dataset.pd) pdSoon(f);
  pickWait(box, x);
  const on = PICK.st === 'on', t = (id, v) => { const el = f.querySelector(id); if (el) el.textContent = v; };
  if (on) { t('#p-agree', 'בשליחה אתם מסכימים שהבקשה ופרטי הקשר שלכם יגיעו ליוצרים שבחרתם ולבהזמנה.'); t('#p-contact-h', 'רק ליוצרים שתבחרו.'); const i = f.parentElement.querySelector('.order-intro'); if (i) i.textContent = 'כמה מילים, ובחרו למי לשלוח.'; }
}
document.addEventListener('change', e => {
  const t = e.target; if (!t || !t.closest || !t.closest('form[data-form="post"]') || t.id === 'p-find') return;
  if (t.dataset.pick) { if (!t.checked) PICK.ids.delete(t.dataset.pick); else { const f = t.closest('form'), x = pickState(f); if (x && x.chosen.length < PICK_MAX) { PICK.ids = new Set(x.chosen.map(r => r.m.id)); PICK.ids.add(t.dataset.pick); } } }
  drawPick();
});
let PICK_T = 0;
document.addEventListener('input', e => {
  const t = e.target; if (!t || !t.closest || !t.closest('form[data-form="post"]')) return;
  if (t.id === 'p-find') { PICK.q = t.value; drawPick(); return; }
  if (t.type === 'checkbox') return;
  clearTimeout(PICK_T); PICK_T = setTimeout(drawPick, 350);   /* the order follows the details while they are written */
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'p-find') { e.preventDefault(); e.target.blur(); } });
/* the ready message to one maker: the site cannot send it, the buyer taps and sends */
function pickMsg(m, v) {
  const msg = mpWellFormed([`היי ${firstName(m)}, כתבתי בקשה בבהזמנה ובחרתי בכם.`, '', v.title, v.body, ...(v.due ? [`עד מתי: ${v.due}`] : []), `שם: ${v.who}`].filter((x, i) => i === 1 || x).join('\n'));
  if (m.contact) return { label: 'וואטסאפ', icon: UI.wa, out: true, href: `${m.contact.wa}?text=${encodeURIComponent(msg)}` };
  if (m.email) return { label: 'מייל', icon: UI.mail, out: false, href: `mailto:${m.email}?subject=${encodeURIComponent(mpWellFormed(`בקשה חדשה מבהזמנה, מאת ${v.who}`))}&body=${encodeURIComponent(msg.replace(/\n/g, '\r\n'))}` };
  return null;
}
function pickSentHTML(x) {
  if (!x) return '';
  const rows = x.ids.map(id => REAL.list.find(m => m.id === id)).filter(Boolean);
  const failed = x.ok ? '' : `<p class="note" role="alert">הבקשה נשמרה, אבל עוד לא הגיעה ליוצרים.</p>${x.token ? '<button type="button" class="btn" data-act="pickretry">לנסות שוב</button>' : ''}`;
  return `${failed}<p class="small">${x.ok ? 'רוצים שיראו מהר? שלחו להם גם הודעה. היא כבר כתובה.' : 'אפשר גם לשלוח להם הודעה. היא כבר כתובה.'}</p><ul class="picklist sent">${rows.map(m => { const l = pickMsg(m, x.v); return `<li class="pickm"><span class="info"><b>${esc(m.name)}</b></span>${l ? `<a class="btn small ghost" href="${esc(l.href)}" ${l.out ? OUT : ''}>${l.label}</a>` : '<span class="small muted">יראו באזור שלהם</span>'}</li>`; }).join('')}</ul>`;
}

//@@live
function postForm({ edit = false, token = '', title = '', hint, vals = null, like = '' } = {}) {
//@@beta
function postForm({ edit = false, token = '', title = '', hint, vals = null } = {}) {
//@@end
  let t = vals ? vals.title : title, text = vals ? vals.text : '', who = '', other = '', due = vals ? vals.due : '', contact = vals ? vals.contact : '';
  const set = vals ? new Set(vals.crafts) : new Set(hint ? [hint] : []), otherOn = vals ? set.has('other') : false;
//@@live
  if (vals) { const n = POST_NAME.exec(text); if (n) { who = n[1]; text = text.replace(POST_NAME, ''); } const m = POST_OTHER.exec(text); if (m) { other = m[1]; text = text.replace(POST_OTHER, '').trim(); } const rp = refPath(text); if (rp) { like = rp; text = refText(text); } }
//@@beta
  if (vals) { const n = POST_NAME.exec(text); if (n) { who = n[1]; text = text.replace(POST_NAME, ''); } const m = POST_OTHER.exec(text); if (m) { other = m[1]; text = text.replace(POST_OTHER, '').trim(); } if (RF.tok !== token) { RF.edit = refList(text); RF.tok = token; } text = refText(text); }
//@@end
  const tile = (k, v) => `<label class="tile"><input type="checkbox" name="crafts" value="${k}" id="pc-${k}" ${set.has(k) ? 'checked' : ''}><span class="face">${svg(UI['c_' + k])}<span class="tl">${v}</span>${svg(UI.tick).replace('<svg ', '<svg class="tick" ')}</span></label>`;
  return `<div class="order zig">
                <p class="order-intro">${edit ? 'אפשר לשנות הכול.' : 'כמה מילים, ובחרו למי לשלוח.'}</p>
      <form class="f" data-form="${edit ? 'editreq' : 'post'}" data-v="${esc(token)}" novalidate>
        <p class="hint">כוכבית (<span aria-hidden="true">*</span><span class="sr">כוכבית</span>) מסמנת שדה חובה.</p>
        <div class="field"><label for="p-title">מה תרצו להזמין? ${STAR}</label><input class="input" id="p-title" name="title" maxlength="120" aria-required="true" autocomplete="off" placeholder="למשל: ספלים לזוג שמתחתן" value="${esc(t)}"></div>
//@@live
        ${likeCard(like)}
//@@beta
        ${refsBox(edit ? RF.edit : RF.post)}
//@@end
        <fieldset class="field"><legend class="lbl">תחום (אפשר כמה) ${STAR}</legend>
          <div class="tiles">${Object.entries(CRAFTS).map(([k, v]) => tile(k, v)).join('')}
            <label class="tile"><input type="checkbox" id="pc-other" name="otherOn" value="1" ${otherOn ? 'checked' : ''}><span class="face">${svg(UI.c_other)}<span class="tl">אחר</span>${svg(UI.tick).replace('<svg ', '<svg class="tick" ')}</span></label></div>
          <input class="input" id="p-other" name="other" maxlength="60" aria-label="איזה תחום אחר?" placeholder="איזה? למשל זכוכית או טקסטיל" value="${esc(other)}" ${otherOn ? '' : 'hidden'}></fieldset>
        <div class="field look"><h2 class="sec-title" id="p-look">פרטים על היצירה ${STAR}</h2>
          <p class="hint" id="p-text-h">ככל שתכתבו יותר, נמצא לכם יוצר שמתאים יותר: מה בדיוק, מאיזה חומר, באיזה גודל, צבע וסגנון, ולמה זה מיועד.</p>
          <textarea class="input" id="p-text" name="text" rows="6" maxlength="1800" aria-labelledby="p-look" aria-describedby="p-text-h" aria-required="true" placeholder="למשל: שני ספלי קרמיקה גדולים, בגוון כחול ים, עם השמות שלנו חרוטים. מתנה לחתונה, בסגנון פשוט וטבעי.">${esc(text)}</textarea></div>
        ${edit ? '' : `<fieldset class="field target"><legend class="lbl">עוד פרטים <span class="m">(לא חובה)</span></legend>
          <div class="field"><label for="p-city">עיר מגורים</label><input class="input" id="p-city" name="city" data-city maxlength="60" autocomplete="off"></div>
          <div class="field"><label for="p-occ">למה זה מיועד?</label><select class="input" id="p-occ" name="occasion"><option value=""></option>${Object.entries(OCC).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
          <div class="field"><label for="p-date">תאריך יעד</label><input class="input" id="p-date" name="due_date" type="date" min="${todayStr()}"></div></fieldset>`}
        ${edit ? `<div class="field"><label for="p-due">עד מתי? <span class="m">(לא חובה)</span></label><input class="input" id="p-due" name="due" maxlength="80" placeholder="למשל לפני יום ההולדת, ב־12.12" value="${esc(due)}"></div>` : ''}
        ${edit ? '' : '<fieldset class="field" id="p-pick" hidden></fieldset>'}
        <div class="field"><label for="p-name">השם שלכם ${STAR}</label><input class="input" id="p-name" name="name" maxlength="60" autocomplete="name" aria-required="true" value="${esc(who)}"></div>
        <div class="field"><label for="p-contact">איך חוזרים אליכם? ${STAR}</label><input class="input" id="p-contact" name="contact" dir="auto" maxlength="120" autocomplete="email" placeholder="מייל או טלפון" aria-required="true" aria-describedby="p-contact-h" value="${esc(contact)}"><span class="hint" id="p-contact-h">${edit ? 'רק ליוצרים שמתאימים.' : 'רק ליוצרים שמתאימים.'}</span></div>
        ${edit ? '' : '<div class="hp" aria-hidden="true"><label for="p-hp">אל תמלאו את השדה הזה</label><input id="p-hp" name="hp_site" type="text" tabindex="-1" autocomplete="off"></div>'}
        <p class="form-err" id="p-err" role="alert" hidden></p>
        <button class="btn block" type="submit">${edit ? 'שמירת השינויים' : 'שליחת הבקשה'}</button>
        ${edit ? '' : `<p class="small muted" id="p-agree">בשליחה אתם מסכימים שהבקשה ופרטי הקשר שלכם יגיעו ליוצרים שבחרתם ולבהזמנה.</p><div class="links-col"><button type="button" class="link" data-act="privacy">מדיניות הפרטיות</button></div>`}
      </form></div>`;
}
/* ---------- an unsent request is not lost: it waits on this device (two days) until it is sent ---------- */
const PD_KEY = 'behazmana.draft.request', PD_AGE = 2 * 864e5;
const PD_FIELDS = ['title', 'text', 'city', 'occasion', 'due_date', 'name', 'contact', 'other'];
const pdRead = () => { const d = lsGet(PD_KEY, x => !!(x && x.v), null); return d && Date.now() - d.at < PD_AGE ? d : null; };
const pdDrop = () => { try { localStorage.removeItem(PD_KEY); } catch (e) { /* ignore */ } };
function pdSave(f) {
  if (PV !== 'admin' || !f.dataset.typed) return;
  const fd = new FormData(f), v = {};
  PD_FIELDS.forEach(k => { v[k] = String(fd.get(k) || ''); });
//@@live
  v.crafts = fd.getAll('crafts'); v.otherOn = !!fd.get('otherOn'); v.like = String(fd.get('like') || '');
  if (!PD_FIELDS.some(k => v[k].trim()) && !v.like) return pdDrop();
//@@beta
  v.crafts = fd.getAll('crafts'); v.otherOn = !!fd.get('otherOn'); v.refs = RF.post.filter(x => x.p).map(x => ({ b: x.b, p: x.p }));
  if (!PD_FIELDS.some(k => v[k].trim()) && !v.refs.length && !RF.post.length) return pdDrop();
//@@end
  lsSet(PD_KEY, { at: Date.now(), v, ids: [...PICK.ids] });
}
/* put it back into a freshly drawn form. What the buyer just chose (a craft, a picture, a maker) stays on top of it */
function pdRestore(f) {
  if (PV !== 'admin' || f.dataset.pd) return;
  f.dataset.pd = '1';
  const d = pdRead(); if (!d) return;
  const v = d.v;
  PD_FIELDS.forEach(k => { const el = f.elements[k]; if (el && v[k] && !(el.value && v[k].startsWith('משהו בסגנון העבודה של'))) el.value = v[k]; });
  f.dataset.typed = '1';
  (v.crafts || []).forEach(k => { const el = f.querySelector('#pc-' + CSS.escape(k)); if (el) el.checked = true; });
  if (v.otherOn) { const el = f.querySelector('#pc-other'); if (el) { el.checked = true; const o = f.querySelector('#p-other'); if (o) o.hidden = false; } }
//@@live
  if (v.like && !f.querySelector('[name="like"]')) f.querySelector('#p-title').closest('.field').insertAdjacentHTML('afterend', likeCard(v.like));
//@@beta
  if (!RF.post.length) { const old = Array.isArray(v.refs) ? v.refs : okPath(v.like) ? [{ b: BUCKET, p: v.like }] : []; RF.post = old.filter(x => x && [BUCKET, RB].includes(x.b) && okPath(x.p)).slice(0, REF_MAX).map(x => ({ b: x.b, p: x.p })); drawRefs(f); }
//@@end
  if (!PICK.ids.size && Array.isArray(d.ids)) PICK.ids = new Set(d.ids);
  const hint = f.querySelector('.hint');
  if (hint) hint.insertAdjacentHTML('afterend', '<p class="small pdnote">מה שכתבתם נשמר. <button type="button" class="link sm" data-act="draftclear">להתחיל מחדש</button></p>');
  pdSave(f);
}
let PD_T = 0;
const pdSoon = f => { clearTimeout(PD_T); PD_T = setTimeout(() => { if (f.isConnected) pdSave(f); }, 250); };
['input', 'change'].forEach(type => document.addEventListener(type, e => {
  const f = e.target && e.target.closest && e.target.closest('form[data-form="post"], form[data-form="editreq"]'); if (!f || e.target.id === 'p-find') return;
  const err = f.querySelector('#p-err'); if (err) err.hidden = true;   /* the buyer is fixing it */
  if (f.dataset.form === 'post') { f.dataset.typed = '1'; pdSoon(f); }
}));
window.addEventListener('pagehide', () => { const f = document.querySelector('#view form[data-form="post"]'); if (f) pdSave(f); });
/* the keyboard's "go" key in a short field must not send the whole request */
document.addEventListener('keydown', e => {
  const t = e.target; if (e.key !== 'Enter' || !t || !t.closest || !t.closest('form[data-form="post"]') || !['p-title', 'p-city', 'p-other', 'p-name', 'p-date'].includes(t.id)) return;
  e.preventDefault();
  if (t.id === 'p-name') document.getElementById('p-contact').focus(); else t.blur();
});
function readPost(f) {
  const fd = new FormData(f), d = Object.fromEntries(fd);
  const title = String(d.title || '').trim(), crafts = fd.getAll('crafts').filter(hasCraft), otherOn = !!d.otherOn, other = otherOn ? String(d.other || '').trim() : '', contact = String(d.contact || '').trim(), who = cleanText(String(d.name || '').trim(), 60);
  const body = String(d.text || '').trim();
  const bad = !title ? ['p-title', 'כתבו מה תרצו.'] : !crafts.length && !otherOn ? ['pc-wood', 'בחרו תחום, או ״אחר״.']
    : otherOn && !other ? ['p-other', 'כתבו איזה תחום.']
    : !body ? ['p-text', 'כתבו כמה פרטים על היצירה.']
    : !who ? ['p-name', 'כתבו את השם שלכם.']
    : !contact ? ['p-contact', 'השאירו מייל או טלפון.'] : !(EMAIL_RE.test(contact) || phoneOK(contact)) ? ['p-contact', 'המייל או הטלפון לא נראים נכון. בדקו שוב.']
    : String(d.due_date || '') && !(/^\d{4}-\d{2}-\d{2}$/.test(String(d.due_date)) && String(d.due_date) >= todayStr()) ? ['p-date', 'התאריך עבר. בחרו תאריך עתידי.'] : null;
  const city = String(d.city || '').trim().slice(0, 60), delivery = fd.getAll('delivery').filter(k => DELIV[k]), occasion = OCC[d.occasion] ? String(d.occasion) : '', due_date = /^\d{4}-\d{2}-\d{2}$/.test(String(d.due_date || '')) ? String(d.due_date) : '';
//@@live
  const like = String(d.like || ''), ref = okPath(like) ? `תמונה להשראה: ${photoURL(like)}` : '', words = ref ? [body.slice(0, 1750), ref].filter(Boolean).join(String.fromCharCode(10)) : body;
  return { bad, city, delivery, occasion, due_date, title, crafts: [...crafts, ...(other ? ['other'] : [])], text: [`מאת: ${who}`, words + (other ? `${words ? '\n' : ''}תחום נוסף: ${other}` : '')].filter(Boolean).join('\n').slice(0, 2000), due: String(d.due || '').trim(), contact };
//@@beta
  const refs = rfOf(f).filter(x => x.p).map(x => `תמונה להשראה: ${photoURL(x.p, x.b)}`), words = refs.length ? [body.slice(0, 1800), ...refs].filter(Boolean).join(String.fromCharCode(10)) : body;
  return { bad, city, delivery, occasion, due_date, title, crafts: [...crafts, ...(other ? ['other'] : [])], text: [`מאת: ${who}`, words + (other ? `${words ? '\n' : ''}תחום נוסף: ${other}` : '')].filter(Boolean).join('\n').slice(0, TEXT_MAX), due: String(d.due || '').trim(), contact };
//@@end
}
function showBad(f, bad) {
  const el = f.querySelector('#' + bad[0]), err = f.querySelector('#p-err');
  if (el.classList.contains('input')) el.setAttribute('aria-invalid', 'true'); err.textContent = bad[1]; err.hidden = false;
  if (!f.matches('[data-form="post"], [data-form="editreq"]')) { el.focus(); return; }
  const tiles = el.closest('.tiles'); if (tiles) tiles.before(err); else (el.closest('.field') || el.parentNode).appendChild(err); el.focus({ preventScroll: true }); err.scrollIntoView({ block: 'center' }); aboveKeys(el, err);
}
/* saving a request, with the fallbacks for a database that is missing the newest updates. Throws when the row was not saved */
async function insertRequest(row, extra, token) {
  let tracked = true;
  let { error } = await SB.from('requests').insert({ ...row, ...extra, token });
  if (error && /city|delivery|occasion|due_date/.test(String(error.message || '')) && (errCode(error) === 'PGRST204' || /column/i.test(String(error.message || '')))) ({ error } = await SB.from('requests').insert({ ...row, token }));   /* the newest database update is not applied yet: the request still goes through */
  if (error && (errCode(error) === 'PGRST204' || /'token' column/i.test(String(error.message || '')))) { tracked = false; ({ error } = await SB.from('requests').insert(row)); }   /* the database update is not applied yet: never block a real request */
  else if (error && errCode(error) === '23505') error = null;                                                                                                        /* our own retry after a dropped connection: it was saved */
  if (error) throw error;
  return { tracked };
}
async function submitPost(f) {
  const err = f.querySelector('#p-err'), btn = f.querySelector('button[type="submit"]');
  f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  btn.before(err); err.hidden = true;
  const v = readPost(f); if (v.bad) { showBad(f, v.bad); return; }
  if (CFG_ON && SB && PICK.st !== 'on' && PICK.st !== 'off') { btn.disabled = true; await probePick(); btn.disabled = false; }
  if (PICK.st === 'on' && realState() === 'loading') { err.textContent = 'היוצרים עוד נטענים. נסו שוב בעוד רגע.'; err.hidden = false; return; }
  const pick = pickState(f), chosen = pick ? pick.chosen.map(r => r.m.id).slice(0, PICK_MAX) : [];
  if (pick && pick.fits.length && !chosen.length) {
    PICK.fold = false; PICK.q = ''; PICK.done = pick.sig; drawPick();
    err.textContent = 'בחרו לפחות יוצר אחד.'; err.hidden = false;
    const el = f.querySelector('#p-pick'); el.before(err); err.scrollIntoView({ block: 'start' }); const first = el.querySelector('[data-pick]'); if (first) first.focus({ preventScroll: true }); return;
  }
  let to = null;
  MT.crafts = v.crafts.filter(hasCraft); MT.city = v.city || '';
  err.hidden = true;
  const sent = (demo, tracked, kept = true) => { S.stack = [{ s: 'home' }, { s: 'sent', demo, tr: !!tracked && kept, ns: !!tracked && !kept, em: EMAIL_RE.test(String(v.contact || '').trim()) ? String(v.contact).trim() : '', to }]; replaceH(); render(true); };
  if (!CFG_ON) { sent(true); return; }
  const trap = f.querySelector('[name="hp_site"]'); if (trap && trap.value) { sent(false, false); return; }   /* a bot filled the hidden field: look like success, send nothing */
  /* never say "sent" when nothing was saved: the library is still loading, or it could not load at all */
  if (!SB) { err.textContent = AD.failed ? 'אין חיבור, והבקשה לא נשמרה. רעננו ונסו שוב.' : 'החיבור נטען. נסו שוב.'; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); return; }
  btn.disabled = true; btn.textContent = 'שולחים...';
//@@beta
  try { await refUpload(f, btn); } catch (e) { console.warn('reference upload failed', errCode(e), e); showErr(err, 'התמונות להשראה לא עלו, והבקשה עוד לא נשלחה. נסו שוב, או הסירו את התמונות מהטלפון.', sendWhy(e)); btn.disabled = false; btn.textContent = 'שליחת הבקשה'; return; }
  btn.textContent = 'שולחים...'; Object.assign(v, readPost(f));
//@@end
  PT = PT || newToken();
  const row = { title: v.title, crafts: v.crafts, text: v.text, due: v.due || v.due_date.split('-').reverse().join('.'), contact: v.contact, consent: true, status: 'new' };
  let tracked = true, kept = true;
  try {
    const extra = { city: v.city || null, delivery: v.delivery || [], occasion: v.occasion || null, due_date: v.due_date || null };
    ({ tracked } = await insertRequest(row, extra, PT));
  } catch (e) {
    console.warn('request failed', errCode(e), e);
    showErr(err, 'לא נשלח. מה שכתבתם נשאר, נסו שוב.', errCode(e) === '23514' && /requests_token_ck/.test(String(e.message || '')) ? friendly(e) : sendWhy(e));
    btn.disabled = false; btn.textContent = 'שליחת הבקשה'; return;
  }
  if (chosen.length) {   /* the request is already saved. If handing it on fails, it waits on the owner's screen like any other */
    let ok = false;
    if (tracked) { const r = await dbq(x => x.rpc('send_request', { p_token: PT, p_makers: chosen })); ok = !r.error && Number(r.data) > 0; }
    const lines = v.text.split('\n'), who = (POST_NAME.exec(v.text) || [])[1] || '';
    to = { ids: chosen, ok, token: tracked ? PT : '', v: { title: v.title, body: lines.filter((l, i) => !(i === 0 && POST_NAME.test(l))).join('\n').slice(0, 900), who, due: v.due_date ? v.due_date.split('-').reverse().join('.') : v.due } };
  }
  PICK.ids.clear(); PICK.more = false; PICK.fold = false; PICK.q = ''; PICK.done = '';
//@@live
  clearTimeout(PD_T); f.dataset.form = 'sent'; pdDrop();
//@@beta
  clearTimeout(PD_T); f.dataset.form = 'sent'; pdDrop(); RF.post = [];
//@@end
  if (tracked) { MYREQ = [{ token: PT, title: v.title.slice(0, 120), createdAt: new Date().toISOString() }, ...MYREQ.filter(x => x.token !== PT)].slice(0, 50); if (!saveMyReq()) kept = false; }
  else { MINE = [{ t: v.title.slice(0, 120), d: new Date().toISOString() }, ...MINE].slice(0, 30); lsSet(MINE_KEY, MINE); }
  PT = null; sent(false, tracked, kept);
}

