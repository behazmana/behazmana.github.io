/* ---------- matching a request to makers ----------
   The request is read the way a person would read it: what the thing is (a wallet, a cutting board), what it is made of, how it should look,
   whether it is engraved or made to measure. Each of those is looked for in what the maker actually makes (the titles and descriptions of their
   listed pieces count the most, then their own story). Then place, how the buyer wants to receive it, deadline and the maker's current
   load adjust the order. Craft is the gate. Everything is added up as points, and every point has a reason shown to the owner,
   who decides. Nothing here sends anything. */
const finalLetters = w => w.replace(/ך/g, 'כ').replace(/ם/g, 'מ').replace(/ן/g, 'נ').replace(/ף/g, 'פ').replace(/ץ/g, 'צ');
const wordsOf = t => (String(t || '').replace(/[\u0591-\u05c7"'׳״]/g, '').toLowerCase().match(/[\u05d0-\u05eaa-z0-9]+/g) || []).map(finalLetters);
function stemSet(w) {
  const out = new Set([w]), cand = [w];
  for (const pre of ['ו', 'ה', 'ב', 'ל', 'מ', 'כ', 'ש', 'וה', 'וב', 'ול', 'שה', 'מה', 'לה', 'בה', 'כש', 'וש']) if (w.startsWith(pre) && w.length - pre.length >= 3) cand.push(w.slice(pre.length));
  for (const c of cand) { out.add(c); for (const suf of ['ים', 'ות', 'יות', 'ה', 'ת', 'י']) if (c.endsWith(suf) && c.length - suf.length >= 3) out.add(c.slice(0, -suf.length)); }
  return out;
}
const bag = text => { const all = new Set(); wordsOf(text).forEach(w => stemSet(w).forEach(x => { if (x.length >= 3) all.add(x); })); return all; };
const inBag = (B, word) => { for (const x of stemSet(finalLetters(word))) if (x.length >= 3 && B.has(x)) return true; return false; };
const PRODUCT_CRAFT = { קרש: ['wood'], שולחן: ['wood', 'metal'], כיסא: ['wood'], כסא: ['wood'], מדף: ['wood', 'metal'], ארון: ['wood'], שידה: ['wood'], מיטה: ['wood'], שעון: ['wood', 'metal'], קופסה: ['wood'], ארגז: ['wood'], כף: ['wood'], מצקת: ['wood'], ספסל: ['wood', 'metal'], מגש: ['wood', 'ceramic'], מנורה: ['wood', 'metal', 'ceramic'], מסגרת: ['wood', 'metal'], ארנק: ['leather'], חגורה: ['leather'], תיק: ['leather'], נרתיק: ['leather'], כיסוי: ['leather'], רצועה: ['leather'], מחזיק: ['leather'], נעל: ['leather'], סנדל: ['leather'], ספל: ['ceramic'], כוס: ['ceramic'], קערה: ['ceramic'], צלחת: ['ceramic'], אגרטל: ['ceramic'], כד: ['ceramic'], קנקן: ['ceramic'], עציץ: ['ceramic'], אריח: ['ceramic'], צנצנת: ['ceramic'], טבעת: ['jewelry'], צמיד: ['jewelry'], שרשרת: ['jewelry'], עגיל: ['jewelry'], תליון: ['jewelry'], סיכה: ['jewelry'], נזם: ['jewelry'], תכשיט: ['jewelry'], סכין: ['metal'], גריל: ['metal'], פסל: ['metal', 'ceramic'], שער: ['metal'], מעקה: ['metal'], שלט: ['metal', 'wood'], פמוט: ['metal', 'ceramic', 'wood'], נברשת: ['metal'], ידית: ['metal', 'wood'] };
const WOODS = ['אלון', 'אגוז', 'זית', 'אורן', 'בוק', 'אקליפטוס', 'שיטה', 'ארז', 'מייפל', 'דובדבן'];
const MATERIALS = ['עץ', ...WOODS, 'שיש', 'עור', 'כסף', 'זהב', 'נחושת', 'פליז', 'ברזל', 'פלדה', 'נירוסטה', 'אלומיניום', 'חימר', 'קרמיקה', 'פורצלן', 'חרס', 'זכוכית', 'בד', 'אבן', 'בטון', 'שרף', 'קנבס', 'קש', 'נייר'];
const LOOKS = ['מודרני', 'מינימליסטי', 'כפרי', 'וינטג', 'תעשייתי', 'עתיק', 'מסורתי', 'בוהו', 'סקנדינבי', 'עדין', 'גדול', 'קטן', 'צבעוני', 'טבעי', 'גולמי', 'מבריק', 'מט', 'רטרו', 'אלגנטי', 'יוקרתי', 'פשוט', 'אדום', 'כחול', 'ירוק', 'שחור', 'לבן', 'חום', 'בז', 'אפור', 'צהוב', 'ורוד', 'סגול', 'טורקיז', 'כתום', 'תכלת', 'בורדו', 'קרם', 'זהוב', 'כסוף'];
const CUSTOMS = ['חריטה', 'חרוט', 'לחרוט', 'שם', 'שמות', 'אותיות', 'ראשי', 'הקדשה', 'תאריך', 'מידה', 'מידות', 'בהתאמה', 'אישי', 'תיקון', 'לתקן', 'שיפוץ', 'סדרה'];
const MATCH_STOP = new Set('את של עם על אני אנחנו רוצה רוצים צריך צריכה מאוד בבקשה לי לנו זה הזה הזאת מה איך כמו אבל או גם יש אם כי אל עד לא כן פה למי בשביל אפשר היה היו תרצו תרצה אשמח שיכינו להכין הכנה'.split(' ').map(finalLetters));
/* what the request says: { products, materials, looks, customs, rest } (words as the buyer wrote them, the rest are the other meaningful words) */
function understand(r) {
  const text = `${r.title || ''} ${String(r.text || '').replace(POST_NAME, '')}`, ws = wordsOf(text), B = bag(text);
  const pick = list => list.filter(w => inBag(B, w));
  const products = Object.keys(PRODUCT_CRAFT).filter(w => inBag(B, w));
  const rawMat = pick(MATERIALS), species = rawMat.filter(w => WOODS.includes(w)), solid = /עץ\s+מלא/.test(String(text).replace(/[\u0591-\u05c7]/g, ''));
  const materials = [...new Set(rawMat.map(w => WOODS.includes(w) ? (solid ? 'עץ מלא' : 'עץ') : w === 'עץ' && solid ? 'עץ מלא' : w))], looks = pick(LOOKS), customs = pick(CUSTOMS);
  const known = new Set([...products, ...rawMat, ...looks, ...customs].flatMap(w => [...stemSet(finalLetters(w))]));
  const rest = [...new Set(ws.filter(w => w.length >= 3 && !MATCH_STOP.has(w) && ![...stemSet(w)].some(x => known.has(x))))];
  return { products, materials, species, looks, customs, rest };
}
const MK_EVID = {};   /* per maker: the words of what they make (listing titles, listing descriptions, their story) */
function evidenceOf(m) {
  const L = (AD.mlist && AD.mlist[m.id]) || [], key = m.id + '|' + L.length + '|' + (m.story || '').length;
  if (MK_EVID[m.id] && MK_EVID[m.id].key === key) return MK_EVID[m.id];
  const titles = L.map(x => cleanText(x.title, 120)).filter(Boolean), descs = L.map(x => cleanText(x.description, 600)).join(' ');
  const prices = L.map(x => +x.price_ils).filter(x => x > 0);
  return (MK_EVID[m.id] = { key, titles, titleBag: bag(titles.join(' ')), descBag: bag(descs), storyBag: bag(`${m.story || ''} ${craftsLine(m)}`), prices, L });
}
function matchMakers(r, done) {
  const keys = new Set(r.crafts || []), u = understand(r), pool = AD.approved.filter(m => !wsOnlyOf(admW(m))), ev = pool.map(evidenceOf), N = Math.max(1, ev.length);
  const df = w => ev.filter(e => inBag(e.titleBag, w) || inBag(e.descBag, w) || inBag(e.storyBag, w)).length;
  const implied = new Set(u.products.flatMap(p => PRODUCT_CRAFT[p] || []));
  const load = {}; Object.values(AD.routes || {}).forEach(a => (a || []).forEach(x => { if (['sent', 'seen', 'thinking'].includes(x.status)) load[x.maker_id] = (load[x.maker_id] || 0) + 1; }));
  const buyer = r.city ? cityPoint(r.city) : null, dl = Array.isArray(r.delivery) ? r.delivery : [], pickupOnly = dl.length > 0 && dl.every(k => k === 'pickup');
  const days = r.due_date ? Math.round((new Date(String(r.due_date).slice(0, 10)) - new Date(todayStr())) / 86400000) : null, urgent = days !== null && days >= 0 && days <= 14;
  return pool.map((m, i) => {
    const e = ev[i], why = []; let sc = 0;
    const chosen = mcrafts(m).some(c => keys.has(c)), viaProduct = !chosen && mcrafts(m).some(c => implied.has(c));
    if (chosen) { sc += 60; why.push('מתאים לתחום'); } else if (viaProduct) { sc += 40; why.push('המוצר שביקשו שייך לתחום שלו'); }
    let pHit = 0; const shownP = [];
    for (const p of u.products) {
      if (pHit >= 70) break;
      const t = e.L.find(x => inBag(bag(x.title), p));
      if (t) { pHit += 35; shownP.push(`הכין: ${cleanText(t.title, 40)}`); } else if (inBag(e.descBag, p) || inBag(e.storyBag, p)) { pHit += 18; shownP.push(`כותב על ${p}`); }
    }
    if (pHit) { sc += pHit; why.push(...shownP.slice(0, 2)); }
    let mHit = 0; const mats = [];
    const matWords = [...new Set([...u.materials.map(w => w === 'עץ מלא' ? 'עץ' : w), ...u.species])];
    for (const w of matWords) { const sp = WOODS.includes(w), pts = sp ? 4 : 12, ptsS = sp ? 3 : 8, alts = w === 'עץ' ? ['עץ', ...WOODS] : [w]; if (alts.some(x => inBag(e.titleBag, x) || inBag(e.descBag, x))) { mHit += pts; mats.push(w); } else if (alts.some(x => inBag(e.storyBag, x))) { mHit += ptsS; mats.push(w); } }
    if (mHit) { sc += Math.min(24, mHit); why.push(`עובד ב${mats.slice(0, 2).join(' וב')}`); }
    let lHit = 0; for (const w of u.looks) if (inBag(e.titleBag, w) || inBag(e.descBag, w) || inBag(e.storyBag, w)) lHit += 5;
    if (lHit) { sc += Math.min(15, lHit); why.push('הסגנון מוזכר אצלו'); }
    let cHit = 0; for (const w of u.customs) if (inBag(e.titleBag, w) || inBag(e.descBag, w) || inBag(e.storyBag, w)) cHit += 8;
    if (cHit) { sc += Math.min(16, cHit); why.push('עושה גם התאמה אישית'); }
    let gHit = 0; for (const w of u.rest) { if (inBag(e.titleBag, w) || inBag(e.descBag, w) || inBag(e.storyBag, w)) gHit += Math.min(6, 2 * Math.log(1 + N / Math.max(1, df(w)))); }
    if (gHit >= 3) { sc += Math.min(20, Math.round(gHit)); why.push('מילים משותפות'); }
    const mp = m.city ? cityPoint(m.city) : null;
    if (buyer && mp) {
      const km = kmBetween(buyer, mp), w = pickupOnly ? (km <= 10 ? 30 : km <= 30 ? 22 : km <= 60 ? 12 : km <= 120 ? 4 : -15) : (km <= 30 ? 8 : km <= 100 ? 4 : 0);
      sc += w; if (km <= 120 || pickupOnly) why.push(km <= 3 ? 'באותה עיר' : `כ־${km} ק״מ`);
    } else if (r.city && m.city && normCity(r.city) === normCity(m.city)) { sc += pickupOnly ? 25 : 8; why.push('באותה עיר'); }
    const l = load[m.id] || 0; if (l) { sc -= Math.min(40, (urgent ? 20 : 10) * l); why.push(`${l} בקשות פתוחות אצלו`); } else why.push(urgent ? 'פנוי, והבקשה דחופה' : 'פנוי');
    return { m, sc: Math.round(sc), why, gate: chosen || viaProduct, done: done.has(m.id), km: buyer && mp ? kmBetween(buyer, mp) : null };
  }).sort((a, b) => b.sc - a.sc);
}
const understoodHTML = u => { const rows = [['מוצר', u.products], ['חומר', u.materials], ['איך זה אמור להיראות', u.looks], ['התאמה אישית', u.customs]].filter(([, a]) => a.length); return rows.length ? `<dl class="specs">${rows.map(([k, a]) => `<div><dt>${k}</dt><dd>${esc(a.join(', '))}</dd></div>`).join('')}</dl>` : '<p class="small muted">לא זיהינו בטקסט מוצר או חומר מוכרים. ההצעות מבוססות בעיקר על התחום.</p>'; };
const routeSheet = r => { const done = new Set(routesOf(r).map(x => x.maker_id)), list = matchMakers(r, done), u = understand(r), ok = list.filter(x => x.gate && !x.done), others = list.filter(x => !x.gate && !x.done && x.sc >= 25);
  const direct = directSlug(r), target = direct ? mpRecord(direct) : null, found = target ? list.find(x => String(x.m.id).toLowerCase() === target.id) : null;
  const pick = direct ? new Set(found && !found.done ? [found.m.id] : []) : new Set([...ok.slice(0, MATCH_N), ...(ok.length < MATCH_MIN ? others.slice(0, MATCH_MIN - ok.length) : [])].map(x => x.m.id)), few = pick.size < MATCH_MIN;
  return `<form class="sheet-body" data-form="rroutes" data-v="${esc(r.id)}" novalidate>
    <div><h2 class="sec-title">להעביר ליוצרים</h2><p class="small muted" style="margin-top:4px">${esc(oneLine(r.title, 80))}</p></div>
    <section aria-label="מה הבנו מהבקשה"><span class="lbl">מה הבנו מהבקשה</span>${understoodHTML(u)}${factsHTML(r)}</section>
    ${direct ? `<p class="small note" role="note">זו בקשה ישירה ליוצר אחד. ${!found ? 'לא זיהינו אותו ברשימה, ולכן לא סימנו אף אחד. ' : found.done ? 'היא כבר הועברה אליו. ' : 'סימנו רק אותו. '}להעביר ליוצרים אחרים רק אחרי שמי שביקש הסכים.</p>` : `<p class="small muted">סימנו מראש עד ${MATCH_N} יוצרים מתאימים, לפי מה שהם באמת מכינים, המקום והעומס. אפשר לשנות לפני השליחה.${few ? ` יש רק ${pick.size} מתאימים, כדאי להוסיף ידנית.` : ''}</p>`}
    <fieldset class="field"><legend class="lbl">יוצרים מאושרים</legend>${list.map(({ m, why, done: d }) => `<label class="opt"><input type="checkbox" name="mk" value="${esc(m.id)}" ${pick.has(m.id) ? 'checked' : ''} ${d ? 'disabled' : ''}><span class="grow"><b>${esc(cleanText(m.name, 80) || 'יוצר')}</b> <span class="small muted">${esc(craftsLine(m))}${m.city ? ` · ${esc(cleanText(m.city, 60))}` : ''} · ${d ? 'כבר הועבר' : esc(why.slice(0, 5).join(', '))}</span></span></label>`).join('') || '<p class="empty">עוד אין יוצרים מאושרים.</p>'}</fieldset>
    <div id="rt-res" role="status" aria-live="polite"></div>
    <div class="row"><button type="button" class="btn ghost block" data-act="closesheet">סגירה</button><button type="submit" class="btn block">העברה</button></div></form>`; };
async function loadApprovedListings() {
  if (AD.mlistSt === 'busy' || AD.mlistSt === 'done') return; AD.mlistSt = 'busy'; const out = {};
  try { for (let from = 0; from < 3000; from += 500) { const r = await dbq(s => s.from('listings').select('maker_id,title,description,price_ils').eq('status', 'approved').range(from, from + 499)); if (r.error || !Array.isArray(r.data)) break; r.data.forEach(x => { if (x && x.maker_id) (out[x.maker_id] || (out[x.maker_id] = [])).push(x); }); if (r.data.length < 500) break; } } catch (e) { /* the suggestion then rests on the story and the craft only */ }
  AD.mlist = out; AD.mlistSt = 'done';
}
async function submitRoutes(f, id) {
  const r = AD.requests.find(x => x.id === id), res = f.querySelector('#rt-res'), ids = [...f.querySelectorAll('input[name="mk"]:checked')].map(x => x.value); if (!r) return;
  if (!ids.length) { res.innerHTML = '<p class="form-err">בחרו לפחות יוצר אחד.</p>'; return; }
  const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
  const ok = [], dup = [], bad = [];
  for (const m of ids) {   /* one by one: a batch fails as a whole when one pair already exists */
    const x = await dbq(s => s.from('request_routes').insert({ request_id: id, maker_id: m }));
    if (!x.error) ok.push(m); else if (errCode(x.error) === '23505') dup.push(m); else bad.push(`${mkName(m)}: ${friendly(x.error)}`);
  }
  btn.disabled = false;
  const lines = [ok.length ? `הבקשה הועברה ל${plural(ok.length, 'יוצר אחד', 'יוצרים')}.` : '', dup.length ? `כבר הועברה אל ${dup.map(mkName).join(', ')}.` : '', ...bad].filter(Boolean);
  res.innerHTML = `<p class="${bad.length || !ok.length ? 'form-err' : 'form-ok'}">${lines.map(esc).join('<br>')}</p>`;
  if (ok.length || dup.length) { await loadRoutes([id]); const n = routesOf(r).length; if (n) { r.route_count = n; if (r.status === 'new') r.status = 'routed'; } ['sent', 'seen', 'thinking', 'offered', 'declined'].forEach(k => { r['routes_' + k] = routesOf(r).filter(y => y.status === k).length; }); redrawAdmin(); }
  f.querySelectorAll('input[name="mk"]').forEach(c => { if (ok.includes(c.value) || dup.includes(c.value)) { c.checked = false; c.disabled = true; } });
}
const lReject = l => `<form class="sheet-body" data-form="lreject" data-v="${esc(l.id)}" novalidate>
    <div><h2 class="sec-title">דחיית היצירה ״${esc(cleanText(l.title, 60))}״</h2><p class="small muted" style="margin-top:4px">היוצר יראה את ההערה אצלו, ליד היצירה. עד 300 תווים.</p></div>
    <div class="field"><label for="lr-note">הערה</label><textarea class="input" id="lr-note" name="note" rows="3" maxlength="300"></textarea></div>
    <p class="form-err" id="lr-err" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn ghost block" data-act="closesheet">ביטול</button><button type="submit" class="btn block warnbtn">דחייה</button></div></form>`;

/* search results: the makers who joined, or a way to ask for it */
let sqT;
//@@beta
/* the last searches stay on this phone only (never sent anywhere), six at most */
const SQ_RK = 'bzRecentSearches';
const sqRecent = () => { try { const a = JSON.parse(localStorage.getItem(SQ_RK) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string' && x.trim()).map(x => cleanText(x, 80)).slice(0, 6) : []; } catch (e) { return []; } };
const sqKeep = a => { try { if (a.length) localStorage.setItem(SQ_RK, JSON.stringify(a.slice(0, 6))); else localStorage.removeItem(SQ_RK); } catch (e) { /* private mode: nothing is kept */ } };
const sqRemember = q => { q = cleanText(q, 80).trim(); if (Array.from(q).length < 2) return; sqKeep([q, ...sqRecent().filter(x => x !== q)]); };
/* a craft chosen from the tiles: the makers of that craft (or who give workshops) and their works */
const sqLabel = c => c === 'workshops' ? 'סדנאות' : CRAFTS[c] || 'אחר';
const sqFit = m => !S.sqc || (S.sqc === 'workshops' ? !!m.workshops : mcrafts(m).includes(S.sqc));
const sqFitL = l => { if (!S.sqc) return true; if (S.sqc === 'workshops') return false; const m = REAL.list.find(x => x.id === l.makerId); return m ? mcrafts(m).includes(S.sqc) : l.mcraft === S.sqc; };
const sqTiles = () => { const have = new Set(REAL.list.flatMap(mcrafts)); return [...Object.entries(CRAFTS).filter(([k]) => have.has(k)), ...(have.has('other') ? [['other', 'אחר']] : []), ...(REAL.list.some(m => m.workshops) ? [['workshops', 'סדנאות']] : [])]; };
const sqOn = () => S.sqc ? `<div class="sq-on"><span class="small">תחום</span><b>${esc(sqLabel(S.sqc))}</b><button type="button" class="sq-x" data-act="sqcoff" aria-label="${esc(`להסיר את הסינון ${sqLabel(S.sqc)}`)}">${svg(UI.close)}</button></div>` : '';
/* ---------- understanding what was meant: completions, typos, the next word, ideas that change ----------
   All on the phone, from what is really on the site (photo words, titles, makers) and the meaning dictionary,
   so nothing suggested leads to an empty page. */
let SQX = null;
function sqIndex() {
  const shop = shopOf('all').list, key = [REAL.list.length, TAGS.size, shop.length, CAP.size].join();
  if (SQX && SQX.key === key && SQX.list === REAL.list) return SQX;
  const { at } = lexicon(), orig = new Map();
  Object.values(LEX_SRC).forEach(lines => lines.forEach(l => l.split('|')[0].split(' ').filter(Boolean).forEach(w => { const d = w.replace(/_/g, ' '); orig.set(w.split('_').map(norm).join('_'), d); })));
  const docs = [];
  REAL.list.forEach(m => {
    worksOf(m).forEach(ph => docs.push(`${capOf(m.id, ph)} ${noteOf(m.id, ph)} ${TAGS.get(ph) || ''}`));
    docs.push(`${m.story || ''} ${craftsLine(m)} ${m.workshops ? m.workshopInfo || '' : ''}`);
  });
  shop.forEach(l => docs.push(`${l.title} ${l.desc || ''}`));
  const words = docs.map(d => new Set(withPhrases(toks(d), true)));
  const cand = new Map(), add = (n, d, c) => { if (!n || n.length < 2) return; const o = cand.get(n); if (!o || o.c < c) cand.set(n, { n, d, c }); };
  const count = new Map();
  words.forEach(w => { const seen = new Set(); w.forEach(x => conceptsOf(x).forEach(c => { if (c.type !== 'look') seen.add(c); })); seen.forEach(c => count.set(c, (count.get(c) || 0) + 1)); });
  count.forEach((n, c) => c.words.forEach((w, i) => add(w.replace(/_/g, ' '), orig.get(w) || w, n - i / 100)));
  Object.entries(CRAFTS).forEach(([k, v]) => { const n = REAL.list.filter(m => mcrafts(m).includes(k)).length; if (n) add(norm(v), v, n + 1); });
  if (REAL.list.some(m => m.workshops)) add(norm('סדנה'), 'סדנה', 3);
  REAL.list.forEach(m => { if (m.city) add(norm(m.city), m.city, 1); add(norm(firstOf(m.name)), firstOf(m.name), 1); });
  /* every word written about a photo or a work can be completed; what appears more often comes first */
  const lit = new Map(), shown = new Map();
  [...REAL.list.flatMap(m => worksOf(m).map(ph => `${capOf(m.id, ph)} ${noteOf(m.id, ph)} ${TAGS.get(ph) || ''}`)), ...shop.map(l => l.title)].forEach(d => {
    new Set(String(d).split(/[^א-ת׳״'"]+/).filter(Boolean)).forEach(w => { const n = norm(w); if (n.length < 2 || n.includes(' ')) return; lit.set(n, (lit.get(n) || 0) + 1); if (!shown.has(n)) shown.set(n, w); });
  });
  lit.forEach((n, w) => { if (w.length >= 3 && !STOPW.has(w) && !cand.has(w) && !(/^(וה|ו|ה)/.test(w) && lit.has(w.replace(/^(וה|ו|ה)/, '')))) cand.set(w, { n: w, d: shown.get(w), c: 0 }); });
  cand.forEach(c => { c.c = (lit.get(c.n) || 0) + Math.max(0, c.c) * .1; });
  const all = new Set(); docs.forEach(d => toks(d).forEach(w => all.add(w)));
  REAL.list.forEach(m => toks(`${m.name} ${m.city}`).forEach(w => all.add(w)));
  return (SQX = { key, list: REAL.list, cand: [...cand.values()], words, all, orig });
}
/* what a person means when they describe a need and not an object. Written ahead of time, so it answers at once and
   nothing is sent anywhere. Each line: the phrase offered | the words that must appear, groups split by +, alternatives
   by commas | the things that answer it. Works on new photos too, since it points at kinds of things. */
const SQ_IDEAS = `
מתנה לחתונה|חתונה,מתחתנים,מתחתנת,מתחתן,נישואים,נישואין|גביע קערה מגש קרש ציור
מתנה לאירוסין|אירוסין,מתארסים,הצעת|טבעת גביע תכשיט
מתנה ליום נישואין|יום_נישואין,נישואין|תכשיט ציור גביע אגרטל
מתנה לחנוכת בית|חנוכת_בית,חנוכת_דירה,חנוכת,דירה_חדשה,בית_חדש,עוברים|מזוזה אגרטל קערה מגש ציור
מתנה ליום הולדת|הולדת,יומולדת|תכשיט ספל אגרטל ארנק ציור
מתנה ללידה|לידה,תינוק,תינוקת,נולד,נולדה,יולדת,ברית,בריתה|צעצוע שמיכה
מתנה לבר מצווה|מצווה|יודאיקה גביע תכשיט
מתנה לאמא|מתנה,שי,לקנות,להביא+אמא,אימא,אם|תכשיט שרשרת אגרטל ספל קערה
מתנה לאבא|מתנה,שי,לקנות,להביא+אבא|ארנק חגורה ספל קרש סכין
מתנה לחברה|מתנה,שי,לקנות+חברה,חברתי|תכשיט צמיד עגילים ספל אגרטל
מתנה לחבר|מתנה,שי,לקנות+חבר,חברי|ארנק ספל קרש חגורה
מתנה לבת זוג|מתנה,שי+זוג,אהובה,אשתי,אישתי,בת_זוג|טבעת שרשרת תכשיט עגילים
מתנה לבעל|מתנה,שי+בעלי,בעל|ארנק חגורה ספל סכין
מתנה לסבתא|מתנה,שי+סבתא|אגרטל קערה שמיכה ציור
מתנה לסבא|מתנה,שי+סבא|ספל קרש ארנק מחברת
מתנה למורה|מתנה,שי,סוף_שנה+מורה,גננת,מורים,סייעת|ספל אגרטל קערה מחברת
מתנה לילדים|ילד,ילדה,ילדים|צעצוע שמיכה
מתנה לאוהבי קפה|קפה|ספל כוס מגש
מתנה לאוהבי תה|תה|ספל קומקום כוס
מתנה לאוהבי יין|יין|גביע כוס מדף
מתנה לאוהבי בישול|מבשל,מבשלת,בישול,לבשל,טבח|קרש קערה סכין מגש
מתנה לאופה|אופה,אפייה,לאפות|קרש קערה מגש
משהו לפרחים|פרחים,פרח,זר|אגרטל
משהו לסלון|סלון|אגרטל ציור שולחן מדף מנורה
משהו למטבח|מטבח|קרש קערה צלחת ספל מגש
משהו לחדר שינה|שינה|מנורה מדף שמיכה כרית ציור
משהו לחדר ילדים|חדר_ילדים,לילדים|צעצוע מדף ציור
משהו לקיר|קיר,לתלות,תלוי|ציור מדף ויטראז
משהו למרפסת|מרפסת,גינה,גינות|אגרטל שולחן
משהו למשרד|משרד,שולחן_עבודה|ספל מחברת מדף קופסה
משהו לשבת|שבת|גביע פמוט מגש
משהו לחג|חג,חגים,ראש_השנה,פסח|גביע מגש קערה פמוט
משהו לאחסון|לאחסן,אחסון,לשמור,לארגן|קופסה מדף ארון תיק
משהו לתכשיטים|תכשיטים|קופסה
משהו לנרות|נרות,נר|פמוט מנורה
משהו להגשה|להגיש,הגשה,לארח,אירוח|מגש קרש קערה צלחת
משהו לאור|אור,תאורה,להאיר|מנורה פמוט
מתנה אישית עם שם|שם,אישי,אישית,הקדשה|תכשיט שרשרת ספל מזוזה
כלים מקרמיקה|סרוויס|צלחת קערה ספל
`
    .trim().split('\n').map(l => { const [ph, k, w] = l.split('|'); return { p: ph, k: k.split('+').map(g => g.split(',').map(x => norm(x.replace(/_/g, ' ')))), w: w.split(' ') }; });
const SQ_IDEA_W = new Set([...SQ_IDEAS.flatMap(d => d.k.flat()).flatMap(x => x.split(' ')), ...['מתנה', 'שי'].map(norm)]);
/* which whole needs are offered first, the most wanted last */
const SQ_TOP = ['משהו לקיר', 'משהו למטבח', 'משהו לסלון', 'משהו לפרחים', 'מתנה למורה', 'מתנה ליום הולדת', 'מתנה לחנוכת בית', 'מתנה לחתונה', 'מתנה לאמא'];
/* the idea a sentence describes, or null. When it names a thing itself ("ציור של פרחים") the plain search is right */
function sqIdea(q) {
  const ws = toks(q); if (!ws.length || ws.some(w => conceptsOf(w).some(c => c.words.includes('סדנה')))) return null;   /* a workshop is not a present to buy */
  const hit = (i, a) => { const parts = a.split(' '); if (parts.length > 1) return parts.every((x, j) => ws[i + j] && forms(ws[i + j]).has(x)) ? parts.length : 0; return forms(ws[i]).has(a) ? 1 : 0; };
  let best = null;
  for (const d of SQ_IDEAS) {
    const used = new Set(); let size = 0;
    const all = d.k.every(g => ws.some((_, i) => !used.has(i) && g.some(a => { const n = hit(i, a); if (n) { for (let j = 0; j < n; j++) used.add(i + j); size += n; } return !!n; })));
    if (!all) continue;
    if (ws.some((w, i) => !used.has(i) && ![...forms(w)].some(x => SQ_IDEA_W.has(x)) && !STOPW.has(w) && conceptsOf(w).some(c => c.type === 'thing'))) continue;
    size -= [...used].filter(i => ['מתנה', 'שי', 'לקנות', 'להביא'].some(x => forms(ws[i]).has(norm(x)))).length;   /* "gift" alone says little */
    if (!best || size > best.size) best = { ...d, size };
  }
  return best;
}
/* the makers and works that answer an idea: those who answer more of its things come first */
function sqIdeaFind(d) {
  const mk = new Map(), ls = new Map();
  d.w.forEach((w, i) => {
    searchMakers(w).list.forEach(m => mk.set(m, (mk.get(m) || 0) + 10 - i));
    searchListings(w).forEach(l => ls.set(l, (ls.get(l) || 0) + 10 - i));
  });
  const order = m => [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return { list: order(mk), lst: order(ls), things: d.w.filter(w => sqReal(w) && (searchMakers(w).list.length || searchListings(w).length)) };
}
/* a suggestion is offered only when what it says is really on the site: the words themselves are written on one work
   (or one maker's craft, city or name). A related word, or a word only a story mentions, is not enough */
const sqForms = w => { const a = new Set(sing(w)); a.add(w); const b = w.replace(/^(וה|מה|שה|ו|ה|ב|ל|מ)/, ''); if (b !== w && b.length > 2) sing(b).forEach(x => a.add(x)); return a; };
let SQ_REAL = null;
function sqShown() {
  const x = sqIndex(); if (SQ_REAL && SQ_REAL.x === x) return SQ_REAL.l;
  const l = [], add = t => { const set = new Set(); toks(t).forEach(w => sqForms(w).forEach(f => set.add(f))); l.push(set); };
  REAL.list.forEach(m => {
    const who = `${m.name} ${m.city || ''} ${craftsLine(m)}${m.workshops ? ' סדנה סדנאות' : ''}`;
    add(`${who} ${m.workshops ? m.workshopInfo || '' : ''}`);
    worksOf(m).forEach(ph => add(`${who} ${capOf(m.id, ph)} ${noteOf(m.id, ph)} ${TAGS.get(ph) || ''}`));
  });
  shopOf('all').list.forEach(o => add(`${o.title} ${o.desc || ''}`));
  SQ_REAL = { x, l }; return l;
}
const sqReal = q => { const ws = toks(q).filter(w => !STOPW.has(w)).map(w => [...sqForms(w)]); return !!ws.length && sqShown().some(set => ws.every(f => f.some(y => set.has(y)))); };
const SQ_HAS = new Map();
const sqHas = q => {
  const k = sqIndex().key + '|' + q; let v = SQ_HAS.get(k); if (v !== undefined) return v;
  if (SQ_HAS.size > 400) SQ_HAS.clear();
  const d = sqIdea(q);
  v = d ? sqIdeaFind(d).things.some(sqReal) : sqReal(q) && (searchMakers(q).list.length > 0 || searchListings(q).length > 0);
  SQ_HAS.set(k, v); return v;
};
/* letters that sound alike are the usual slips: ט/ת, כ/ק/ח, א/ע, ס/ש, ב/ו */
const sqSound = w => w.replace(/ט/g, 'ת').replace(/ק/g, 'כ').replace(/ע/g, 'א').replace(/ש/g, 'ס').replace(/ח/g, 'כ').replace(/ו/g, 'ב');
/* a word the site or the dictionary knows as written (or with ה/ו/ב/ל before it) */
const sqKnown = t => { const { cand, all } = sqIndex(); return STOPW.has(t) || all.has(t) || cand.some(c => c.n === t) || [...forms(t)].some(x => x.length > 2 && (all.has(x) || conceptsOf(x).length)) || conceptsOf(t).length > 0; };
/* the words that start with what was typed, the most common on the site first; then words one letter away */
function sqLike(t) {
  const { cand } = sqIndex(), by = (a, b) => (sqSound(b.n) === sqSound(t)) - (sqSound(a.n) === sqSound(t)) || b.c - a.c || a.n.length - b.n.length;
  const pre = cand.filter(c => c.n.startsWith(t) && c.n !== t).sort(by);
  const nr = t.length >= 3 ? cand.filter(c => c.n !== t && !c.n.startsWith(t) && near(c.n, t)).sort(by) : [];
  /* a longer word with the vowel letters written differently ("קוראמיקה") */
  if (!pre.length && !nr.length && t.length >= 5) { const bare = w => sqSound(w.replace(/[ויא]/g, '')), k = bare(t); if (k.length >= 3) nr.push(...cand.filter(c => c.n !== t && bare(c.n) === k).sort(by)); }
  return { pre, nr };
}
const sqFinal = w => w.replace(/[כמנפצ]$/, c => ({ 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' })[c]);
const KB_HE = { e: 'ק', r: 'ר', t: 'א', y: 'ט', u: 'ו', i: 'ן', o: 'ם', p: 'פ', a: 'ש', s: 'ד', d: 'ג', f: 'כ', g: 'ע', h: 'י', j: 'ח', k: 'ל', l: 'ך', ';': 'ף', z: 'ז', x: 'ס', c: 'ב', v: 'ה', b: 'נ', n: 'מ', m: 'צ', ',': 'ת', '.': 'ץ', q: '/', w: "'" };
/* what was probably meant, when what was written finds nothing: '' = no better guess */
function sqFix(q) {
  const lat = String(q).toLowerCase();
  if (/[a-z]/.test(lat) && !/[א-ת]/.test(lat)) { const he = [...lat].map(c => KB_HE[c] || c).join(''); if (sqHas(he)) return he; }
  const ws = String(q).trim().split(/\s+/).filter(Boolean); if (!ws.length || sqIdea(q)) return '';
  let changed = false;
  const out = ws.map(w => {
    const t = norm(w); if (t.length < 2 || /\d/.test(t) || sqKnown(t)) return w;
    const { pre, nr } = sqLike(t), best = nr.find(c => sqSound(c.n) === sqSound(t)) || pre[0] || nr[0];
    if (!best) return w; changed = true;
    return (sing(best.n).slice(1).map(x => sqIndex().cand.find(o => o.n === x && o.n.startsWith(t))).find(Boolean) || best).d;   /* "ספל", not "ספלים" */
  });
  const fixed = out.join(' ');
  return changed && sqHas(fixed) ? fixed : '';
}
let SQ_EFF = { in: null, key: null, out: null };
function sqEff() {
  const q = S.sq.trim(), key = sqIndex().key;
  if (SQ_EFF.in === q && SQ_EFF.key === key) return SQ_EFF.out;
  SQ_EFF = { in: q, key, out: { q, fix: q ? sqFix(q) : '' } };   /* what was written is what is searched; the guess is only offered */
  return SQ_EFF.out;
}
/* up to five things to tap under the box: the word being written completed, or what usually comes next */
/* what to offer under the box: one word at a time. Each is shown alone; tapping it completes what is written */
function sqSuggest() {
  const raw = String(S.sqd ?? S.sq).replace(/^\s+/, ''), q = raw.trim(); if (!q) return [];
  const typed = norm(q), open = !/\s$/.test(raw), ws = q.split(/\s+/);
  const last = norm(ws[ws.length - 1]), head = (open ? ws.slice(0, -1) : ws).map(x => /[א-ת]{3}$/.test(x) ? sqFinal(x) : x).join(' ');
  const out = [], stems = new Set();
  const push = (word, v) => {
    const k = norm(word), st = sing(k);
    if (out.length >= 8 || norm(v) === typed || st.some(x => stems.has(x)) || !sqHas(v)) return;
    st.forEach(x => stems.add(x)); out.push({ t: word, v });
  };
  /* a whole need is offered only to someone who started writing one */
  if (/^(מתנה|משהו)(\s|$)/.test(q)) {
    SQ_IDEAS.filter(d => { const n = norm(d.p); return n !== typed && n.startsWith(typed); }).sort((a, b) => SQ_TOP.indexOf(b.p) - SQ_TOP.indexOf(a.p)).slice(0, 8).forEach(d => push(d.p, d.p));
    return out;
  }
  /* a whole word that finds something stands first, and what usually follows it comes after */
  const full = open && last.length > 1 && conceptsOf(last).length > 0 && sqHas(q);
  if (full) out.push({ t: q, v: q });
  /* English letters left on by mistake */
  if (/[a-z]/i.test(q) && !/[א-ת]/.test(q)) { const he = [...q.toLowerCase()].map(c => KB_HE[c] || c).join(''); push(he, he); }
  if (open && last) {
    /* the word being written */
    const { pre, nr } = sqLike(last), seen = new Set(conceptsOf(last));
    const known = sqKnown(last) && (conceptsOf(last).length > 0 || sqIndex().all.has(last));
    const { cand } = sqIndex();
    [...pre, ...(known || pre.length ? [] : nr)].filter(c => !c.n.includes(' ')).slice(0, 60).forEach(c0 => {
      /* the singular is offered rather than the plural ("ספל", not "ספלים") */
      const c = sing(c0.n).slice(1).map(x => cand.find(o => o.n === x && o.n.startsWith(last) && o.n !== last)).find(Boolean) || c0;
      const cs = conceptsOf(c.n); if (cs.some(x => seen.has(x))) return;   /* "ספלון" after "ספל" adds nothing */
      const v = head ? `${head} ${c.d}` : c.d, n = out.length; push(c.d, v); if (out.length > n) cs.forEach(x => seen.add(x));
    });
  }
  if (!open || full) {
    /* the second half of a pair of words ("קרש" then "חיתוך", "שולחן" then "אוכל") */
    const pairs = [...sqIndex().orig].filter(([k]) => k.startsWith(norm(ws[ws.length - 1]) + '_'));
    pairs.forEach(([, v]) => { const w = v.split(' ').slice(1).join(' '), h = q.split(/\s+/).map(x => /[א-ת]{3}$/.test(x) ? sqFinal(x) : x).join(' '); push(w, `${h} ${w}`); });
  }
  if (!open || full) {
    /* after a space: the word that usually comes next, a material, a colour, a style or an occasion */
    const { words, orig } = sqIndex(), terms = parseQuery(q), n = new Map(); if (!terms.length) return out;
    words.forEach(w => { const list = [...w]; if (!terms.every(t => bestHit(t, list) >= STRONG)) return;
      const seen = new Set(); list.forEach(x => conceptsOf(x).forEach(c => { if (c.type === 'material' || c.type === 'occasion' || (c.type === 'look' && !/^(שימושי|תיקון)/.test(c.words[0]))) seen.add(c); })); seen.forEach(c => n.set(c, (n.get(c) || 0) + 1)); });
    const noun = ws[0], fem = /[הת]$/.test(noun) && !['בית'].includes(noun) || ['כוס', 'אבן'].includes(noun), plural = /(ים|ות)$/.test(noun);
    [...n].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([c]) => {
      if (terms.some(t => conceptsOf(t.w).includes(c))) return;
      let w = orig.get(c.words[0]) || c.words[0].replace(/_/g, ' ');
      if (c.type === 'material') w = 'מ' + w;
      else if (c.type === 'look') { if (plural) return; if (fem && c.words[1] && /ה$/.test(c.words[1])) w = orig.get(c.words[1]) || c.words[1]; }
      else w = 'ל' + w;
      push(w, `${q.split(/\s+/).map(x => /[א-ת]{3}$/.test(x) ? sqFinal(x) : x).join(' ')} ${w}`);
    });
  }
  return out;
}
let SQ_SUG = { k: null, l: [] };
const sqList = () => { const k = (S.sqd ?? S.sq) + '|' + sqIndex().key; if (SQ_SUG.k !== k) SQ_SUG = { k, l: sqSuggest() }; return SQ_SUG.l; };
/* the list under the box while writing, as in Google: what was written is plain, what a tap would add is bold.
   Nothing is written into the box and nothing is searched until the person taps a line or presses search */
function sqDrop() {
  const raw = String(S.sqd).trim(), lines = sqList(); if (!lines.length) return sqHas(raw) ? '' : '<p class="small muted">אין הצעות. אפשר ללחוץ על חיפוש.</p>';
  const line = v => v.startsWith(raw) ? `${esc(raw)}<b>${esc(v.slice(raw.length))}</b>` : `<b>${esc(v)}</b>`;
  return `<ul class="sq-drop" aria-label="הצעות לחיפוש">${lines.map(x => `<li><button type="button" data-act="sqtry" data-v="${esc(x.v)}">${svg(UI.search)}<span>${line(x.v)}</span></button></li>`).join('')}</ul>`;
}
/* "אפשר לנסות": things people look for. A new mix every time the search opens, the first two close to what this person
   searched for or gave a heart to (read on the phone only) */
const SQ_POOL = ['ספל קרמיקה', 'קערה לסלט', 'מגש עץ', 'שולחן אוכל', 'קרש חיתוך', 'טבעת', 'שרשרת', 'עגילים', 'צמיד', 'ארנק עור', 'תיק', 'חגורה', 'אגרטל', 'פמוט', 'מנורה', 'מדף', 'צעצוע מעץ', 'ציור לסלון', 'פורטרט', 'מחברת', 'ויטראז', 'כוס קידוש', 'מזוזה', 'חנוכייה', 'סכין', 'שמיכה', 'כרית', 'קופסה', 'פסל', 'מתנה לחתונה', 'חנוכת בית', 'יום הולדת', 'סדנת קרמיקה', 'סדנה', 'כלים מחרס', 'מתנה לאמא', 'מתנה למורה', 'משהו לפרחים', 'משהו לסלון', 'מתנה לאוהבי קפה', 'תכשיט מכסף', 'מתנה לתינוק', 'שעון'];
function sqTry(rec) {
  if (S.sqt && S.sqt.length) return S.sqt;
  const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  let last = []; try { last = JSON.parse(localStorage.getItem('bzTryLast') || '[]'); } catch (e) { last = []; }
  const ok = mix(SQ_POOL.filter(t => !rec.includes(t) && sqHas(t)));
  const liked = [...LKS.set].slice(-12).map(k => TAGS.get(k.split(plKey('', ''))[1]) || '').join(' ');
  const mine = new Set([...rec, liked].flatMap(x => withPhrases(toks(x), true)).flatMap(conceptsOf));
  const kin = new Set([...mine].flatMap(c => [c, ...c.near, ...c.up, ...c.up.flatMap(u => [...u.kids])]));
  const close = kin.size ? ok.filter(t => !last.includes(t) && withPhrases(toks(t), true).flatMap(conceptsOf).some(c => kin.has(c))).slice(0, 2) : [];
  const rest = ok.filter(t => !close.includes(t)).sort((a, b) => last.includes(a) - last.includes(b));
  S.sqt = [...close, ...rest].slice(0, 5);
  try { localStorage.setItem('bzTryLast', JSON.stringify(S.sqt)); } catch (e) { /* private mode */ }
  return S.sqt;
}
function sqHome() {
  const tiles = sqTiles(), rec = sqRecent(), tries = sqTry(rec);
  return `<div class="sq-home">
    ${tiles.length > 1 ? `<section class="sq-sec" aria-labelledby="sqh-c"><h2 id="sqh-c">תחומים</h2><div class="sqtiles${[4, 7, 8].includes(tiles.length) ? ' four' : ''}">${tiles.map(([k, l]) => `<button type="button" data-act="sqcraft" data-v="${k}">${svg(UI['c_' + k] || UI.cal)}<span>${esc(l)}</span></button>`).join('')}</div></section>` : ''}
    ${rec.length ? `<section class="sq-sec" aria-labelledby="sqh-r"><div class="sq-h"><h2 id="sqh-r">חיפושים אחרונים</h2><button type="button" class="link small" data-act="sqrclear">לנקות</button></div><ul class="sq-rec">${rec.map((r, i) => `<li><button type="button" class="sq-rq" data-act="sqrecent" data-v="${i}">${svg(UI.hist)}<span>${esc(r)}</span></button><button type="button" class="sq-x" data-act="sqforget" data-v="${i}" aria-label="${esc(`להסיר את ״${r}״ מהחיפושים האחרונים`)}">${svg(UI.close)}</button></li>`).join('')}</ul></section>` : ''}
    ${tries.length ? `<section class="sq-sec" aria-labelledby="sqh-t"><h2 id="sqh-t">אפשר לנסות</h2><div class="sq-try">${tries.map(t => `<button type="button" class="chip" data-act="sqtry" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></section>` : ''}
    ${!tiles.length && !rec.length && !tries.length ? '<p class="small muted">אפשר לחפש שם, עיר, חפץ או סדנה.</p>' : ''}
  </div>`;
}
//@@end
function searchHTML() {
//@@live
  const q = S.sq.trim(), { terms, list, partial } = searchMakers(q), h = t => hl(t, terms), lst = searchListings(q);
//@@beta
  const { q, fix } = sqEff(), { terms, list: list0, partial: partial0 } = searchMakers(q), h = t => hl(t, terms), lst0 = searchListings(q);
  if (S.sqd != null) return sqDrop();
  const top = fix ? `<p class="sq-fix">התכוונת ל<button type="button" class="link" data-act="sqtry" data-v="${esc(fix)}">${esc(fix)}</button>?</p>` : '';
//@@end
  if (realState() === 'loading') return '<p class="muted ldp" role="status">טוענים את היוצרים</p>';
//@@live
  if (!terms.length) return !REAL.list.length ? emptyMakers() : '<p class="small muted">אפשר לחפש שם, עיר, חפץ או סדנה: ארנק, ספל, טבעת, סדנת קרמיקה.</p>';
//@@beta
  if (!terms.length && !S.sqc) return !REAL.list.length ? emptyMakers() : `${top}${sqHome()}`;
  const idea = sqIdea(q), more = idea ? sqIdeaFind(idea) : null;
  const list = (more ? [...new Set([...more.list, ...list0])] : list0).filter(sqFit), partial = partial0.filter(m => !list.includes(m)).filter(sqFit), lst = (more ? [...new Set([...more.lst, ...lst0])] : lst0).filter(sqFitL);
  const things = more && more.things.length ? `<div class="sq-idea"><p class="small muted">רעיונות:</p><div class="sq-try">${more.things.map(t => `<button type="button" class="chip" data-act="sqtry" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>` : '';
  if (!terms.length) {
    const ms = REAL.list.filter(sqFit), ls = shopOf('all').list.filter(sqFitL);
    return `${sqOn()}${ms.length ? `<div class="mlist">${ms.map(m => realRow(m)).join('')}</div>` : `<p class="empty">עוד אין כאן יוצרים ב${esc(sqLabel(S.sqc))}.</p>`}
      ${ls.length ? `<h2 class="sec-title small">יצירות</h2><div class="lgrid">${ls.map(l => lcard(l)).join('')}</div>` : ''}`;
  }
//@@end
  if (!REAL.list.length && !lst.length && searchSweeping()) return '<p class="muted ldp" role="status">מחפשים</p>';
  if (!REAL.list.length && !lst.length && shopOf('all').list.length) return `<div class="s-empty"><p class="say">לא מצאנו התאמה.</p>
      <p class="small muted">כתבו בקשה ושלחו ליוצרים.</p>
      <button type="button" class="btn" data-act="askfor">לבקש: ${esc(q)}</button></div>`;
  if (!REAL.list.length && !lst.length) {
    /* nobody has joined yet, but a buyer who searched should still be able to ask: the search words become the request */
    return `<div class="s-empty"><p class="say">עוד אין כאן יוצרים, האתר חדש.</p>
      <p class="small muted">כתבו מה אתם מחפשים ושלחו ליוצרים.</p>
      <button type="button" class="btn" data-act="askfor">לבקש: ${esc(q)}</button>
      ${canJoin() ? '<p class="small muted">יוצרים? <button type="button" class="link" data-act="join">אפשר להצטרף</button></p>' : ''}</div>`;
  }
  const rows = ms => ms.map(m => { const direct = [m.name, m.city, craftsLine(m)].some(t => scoreDoc(terms, [[t, 1]]));
      return realRow(m, h, !direct && m.story && termScores(terms, [[m.story, 1]]).some(Boolean) ? `<span class="small clamp">${h(m.story)}</span>` : ''); }).join('');
//@@live
  if (!list.length && !partial.length && !lst.length && searchSweeping()) return `<p class="muted ldp" role="status">מחפשים</p>`;   /* no verdict before all the works were looked through */
  if (!list.length && !partial.length && !lst.length) return `<div class="s-empty"><p class="say">לא מצאנו התאמה.</p>
      <p class="small muted">כתבו בקשה ושלחו ליוצרים.</p>
//@@beta
  if (!list.length && !partial.length && !lst.length && searchSweeping()) return `${top}${sqOn()}<p class="muted ldp" role="status">מחפשים</p>`;   /* no verdict before all the works were looked through */
  if (!list.length && !partial.length && !lst.length) return `${top}${sqOn()}<div class="s-empty"><p class="say">לא מצאנו התאמה${S.sqc ? ` ב${esc(sqLabel(S.sqc))}` : ''}.</p>
      <p class="small muted">${S.sqc ? 'אפשר להסיר את התחום, או ' : ''}כתבו בקשה ושלחו ליוצרים.</p>
//@@end
      <button type="button" class="btn" data-act="askfor">לבקש: ${esc(q)}</button></div>`;
//@@live
  return `${list.length ? `<div class="mlist">${rows(list)}</div>` : ''}
//@@beta
  return `${top}${things}${sqOn()}${list.length ? `<div class="mlist">${rows(list)}</div>` : ''}
//@@end
    ${partial.length ? `<h2 class="sec-title small">${list.length ? 'אולי גם' : 'הכי קרוב למה שחיפשתם'}</h2><div class="mlist">${rows(partial)}</div>` : ''}
    ${lst.length ? `<h2 class="sec-title small">יצירות</h2><div class="lgrid">${lst.map(l => lcard(l, h)).join('')}</div>` : ''}${searchSweeping() ? '<p class="muted ldp" role="status">מחפשים עוד יצירות</p>' : ''}
    <button type="button" class="btn ghost block" data-act="askfor">לא בדיוק זה? לבקש: ${esc(q)}</button>`;
}
function searchStatus() {
//@@live
  const q = S.sq.trim(), { terms, list, partial } = searchMakers(q); if (!terms.length) return '';
  const m = searchListings(q).length; if (!REAL.list.length && !m) return '';
//@@beta
  if (S.sqd != null) return '';
  const q = sqEff().q, { terms, list: l0, partial: p0 } = searchMakers(q); if (!terms.length) return '';
  const d = sqIdea(q), more = d ? sqIdeaFind(d) : null;
  const list = (more ? [...new Set([...more.list, ...l0])] : l0).filter(sqFit), partial = p0.filter(sqFit), m = (more ? [...new Set([...more.lst, ...searchListings(q)])] : searchListings(q)).filter(sqFitL).length; if (!REAL.list.length && !m) return '';
//@@end
  const n = list.length, k = partial.length;   /* no maker numbers on screen */
  if (!n && !k) return m ? 'נמצאו יצירות' : `לא נמצאו יוצרים ל״${q}״`;
  return n ? 'נמצאו יוצרים' : 'נמצאו יוצרים קרובים';
}
//@@beta
/* a word tapped from the last searches or the ideas: it is written in the box and searched at once */
function sqSet(q) {
  const i = document.getElementById('sq'); clearTimeout(sqT); S.sqd = null; S.sq = q; sqRemember(q);
  if (i) { i.value = q; const c = document.querySelector('.sq-clear'); if (c) c.hidden = false; }
  runSearch(); window.scrollTo(0, 0);
}
/* back into the box: the list is offered again */
document.addEventListener('click', e => { if (e.target && e.target.id === 'sq' && S.sqd == null && e.target.value.trim()) { S.sqd = e.target.value; runSearch(); } });
/* a search is kept among the last ones when the person opens something it found */
document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#sq-results [data-act]'); if (t && !/^sq/.test(t.dataset.act) && S.sq.trim()) sqRemember(sqEff().q); }, true);
//@@end
function runSearch() {
  const box = document.getElementById('sq-results'); if (!box) return;
  box.innerHTML = searchHTML();
  const st = document.getElementById('sq-status'); if (st) st.textContent = searchStatus();
}
const craftOf = q => { const ws = toks(q); for (const [c, words] of Object.entries(CRAFT_WORDS)) { const t = toks(words); if (ws.some(w => t.some(x => wordHit({ alts: forms(w), fz: new Set(sing(w)), pre: [] }, x)))) return c; } return undefined; };

const NAV = [['home', 'בית', UI.home], ['shop', 'יצירות', UI.grid], ['post', 'בקשה', UI.plus], ['makers', 'יוצרים', UI.users], ['mine', 'אני', UI.user]];
const NAVKEYS = NAV.map(n => n[0]);
const root = document.documentElement;
const navOn = () => S.stack.length > 1 && NAVKEYS.includes(S.stack[1].s) ? S.stack[1].s : S.stack[0].s === 'home' ? 'home' : '';
const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
const SCROLLS = Object.create(null);                 // scroll position per screen, so back lands where you were
try { history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ }
let PL = 0, PON = null;                              // depth and current tab of the screen on show
let STRIP_Y = 0;                                     // where the finger last turned, for the strips at the top
const stripsAway = on => document.body.classList.toggle('strips-away', on);
/* switching the phone between night and day with the page open: phones (iPhone above all) can leave parts in the old
   colours, so the status-bar colour is handed over again and the whole page is drawn anew, in the same place */
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.replaceWith(m.cloneNode()));
  const y = window.scrollY, page = document.documentElement;
  page.style.display = 'none'; void page.offsetHeight; page.style.display = '';
  window.scrollTo(0, y);
});
/* the browser and the installed app colour the status bar from theme-color: red while the strip is at the top, as before otherwise */
new MutationObserver(() => {
  const c = document.body.classList, red = c.contains('pl-striped') && !c.contains('pl-carded') && !c.contains('strips-away') && !c.contains('sheet-open');
  document.querySelectorAll('meta[name=theme-color]').forEach(m => {
    if (!m.dataset.was) m.dataset.was = m.content;
    const want = red ? '#9a382e' : m.dataset.was; if (m.content !== want) m.content = want;
  });
}).observe(document.body, { attributes: true, attributeFilter: ['class'] });
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (y < 60) stripsAway(false); else if (y - STRIP_Y > 8) stripsAway(true); else if (STRIP_Y - y > 8) stripsAway(false); else return;
  STRIP_Y = y;
}, { passive: true });
function drawNav(noNav, on) {
  const nav = document.getElementById('nav');
  nav.querySelectorAll('button').forEach(b => b.remove());
  if (noNav) return;
  const i = NAVKEYS.indexOf(on);
  if (!nav.dataset.ready) { nav.classList.add('nav-first'); requestAnimationFrame(() => requestAnimationFrame(() => { nav.classList.remove('nav-first'); nav.dataset.ready = '1'; })); }
  if (i >= 0) nav.style.setProperty('--i', i);
  nav.dataset.on = i >= 0 ? '1' : '0';
  nav.insertAdjacentHTML('beforeend', NAV.map(([k, label, icon]) => k === 'post'
    ? `<button class="plus" data-act="tab" data-v="post" ${on === k ? 'aria-current="page"' : ''}><span class="c">${svg(icon)}</span>${label}</button>`
    : `<button data-act="tab" data-v="${k}" ${on === k ? 'aria-current="page"' : ''}>${svg(icon)}${label}${k === 'mine' && chUnread() ? '<i class="ch-dot"></i><span class="sr">, יש תשובה חדשה</span>' : ''}</button>`).join(''));
}
/* what a screen needs to fetch the moment it appears (each is guarded, so a repaint never fetches twice) */
/* it lives outside the screen, so page transitions never move it */
function drawAskBar(c) {
  let bar = document.getElementById('askbar');
  const ws = wsOf(c), m = c.s === 'rmaker' ? makerById(c.id) : ws ? ws.m : null;
  document.body.classList.toggle('has-askbar', !!m && !(!ws && m.wsOnly && !(m.contact || m.email)));
  if (!m) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'askbar'; bar.className = 'askbar'; const at = document.querySelector('.nav'); at.parentNode.insertBefore(bar, at); }
  const nav = document.querySelector('.nav'); bar.style.bottom = nav && nav.offsetHeight ? Math.floor(nav.getBoundingClientRect().height) + 'px' : '';   /* rounded down, so that no line of the page shows between the two bars */
  if (ws) { const own = AU.maker && AU.maker.id === m.id, href = own ? '' : wsAskHref(m, ws.w); bar.innerHTML = `${own ? `<button type="button" class="btn" data-act="${AU.maker.hasWsList ? 'wsedit' : 'editprofile'}" data-k="${esc(ws.w.i)}">${svg(UI.pencil)}עריכת הסדנה</button>` : href ? `<a class="btn" href="${esc(href)}" ${m.contact ? OUT : ''}>${svg(m.contact ? UI.wa : UI.mail)}לשאול על הסדנה</a>` : '<span style="flex:1"></span>'}<button type="button" class="cbtn" data-act="wsshare" data-v="${esc(m.id)}" data-k="${esc(ws.w.i)}" aria-label="שיתוף הסדנה">${svg(UI.share)}</button>`; return; }
  bar.innerHTML = `${m.contact || m.email ? `<button type="button" class="btn ghost" data-act="reach" data-v="${esc(m.id)}" aria-haspopup="dialog">צור קשר</button>` : ''}${m.wsOnly ? '' : `<button type="button" class="btn" data-act="ask" data-v="${esc(m.craft)}" data-m="${esc(m.id)}">לכתוב בקשה</button>`}`;
}
//@@beta
let AUTH_ON = false;
//@@end
function screenHooks(c) {
//@@live
  if (c.s === 'join') { const f = jdForm(); if (f) jdRestore(f).catch(() => {}); }
//@@beta
  if (AUTH_ON && c.s !== 'auth') siDrop();   /* the person left the page for the code */
  AUTH_ON = c.s === 'auth';
  if (c.s === 'join') { const f = jdForm(); if (f) jdRestore(f).catch(() => {}).then(() => { if (c.lock && f.isConnected) mkFill(); }); }
//@@end
  if (c.s === 'post') { const f = document.querySelector('#view form[data-form="post"]'); if (f) pdRestore(f); drawPick(); probePick(); }
  if (c.s === 'mpage') mpWatch(c);
  if (c.s === 'map') requestAnimationFrame(mapInit);
  if (c.s === 'search' && MP.st === 'idle') (window.requestIdleCallback || setTimeout)(() => { if (MP.st === 'idle') mapLoad(); }, { timeout: 2500 });   /* the map is ready before the button is pressed */
  if (LF.active && c.s !== 'lform') clearListingForm(true);
  if (c.s === 'listing' && !LST.has(c.id) && !LFETCH[c.id]) fetchListing(c.id);
  if (c.s === 'shop' && shopOf(S.scraft).st === 'idle') loadShop(S.scraft);
  if (c.s === 'myreq' && !RQ[c.token] && MYREQ.some(x => x.token === c.token)) loadReq(c.token);
  if (c.s === 'editprofile') epRestore();
  if (c.s === 'chat') { if (PV !== 'admin') { if (!CH_PVSEEN) { CH_PVSEEN = true; drawNav(document.body.classList.contains('no-nav'), navOn()); } } else if (CH.st !== 'ok' || chUnread()) { if (CH.st !== 'failed') setTimeout(chCheck, 0); } }
  if (ME_SCREENS.includes(c.s)) { probeMe(); if (AD.session && AU.st === 'none') loadMe(); }
}
