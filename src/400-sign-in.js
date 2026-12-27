/* ---------- continue with Google, Facebook, Apple or Microsoft ----------
   Shown only when the provider is switched on in the database settings. Signing in this way makes an account, never a maker profile. */
const GOOG = { on: [] };   /* the ones switched on in the database, in the order they are shown */
const G_MARK = '<svg class="g-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const PROV = {
  google: ['Google', G_MARK],
  facebook: ['Facebook', '<svg class="g-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0866FF" d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.8-4.67 4.54-4.67 1.31 0 2.68.24 2.68.24v2.95h-1.5c-1.5 0-1.96.93-1.96 1.87V12h3.32l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12z"/></svg>'],
  apple: ['Apple', '<svg class="g-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.05 12.54c-.03-2.9 2.37-4.3 2.48-4.37-1.35-1.98-3.45-2.25-4.2-2.28-1.79-.18-3.49 1.05-4.4 1.05-.9 0-2.3-1.03-3.79-1-1.95.03-3.75 1.13-4.75 2.88-2.03 3.51-.52 8.71 1.45 11.56.97 1.4 2.12 2.96 3.63 2.9 1.46-.05 2.01-.94 3.77-.94s2.26.94 3.8.91c1.57-.03 2.56-1.42 3.52-2.82 1.11-1.62 1.57-3.19 1.59-3.27-.03-.02-3.06-1.18-3.1-4.62zM14.15 4.03c.8-.98 1.35-2.33 1.2-3.68-1.16.05-2.56.77-3.39 1.74-.74.87-1.4 2.25-1.22 3.57 1.29.1 2.61-.66 3.41-1.63z"/></svg>'],
  azure: ['Microsoft', '<svg class="g-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="#F25022" d="M1 1h10v10H1z"/><path fill="#7FBA00" d="M13 1h10v10H13z"/><path fill="#00A4EF" d="M1 13h10v10H1z"/><path fill="#FFB900" d="M13 13h10v10H13z"/></svg>']
};
const provNames = () => { const L = GOOG.on.map(k => PROV[k][0]); return L.length > 1 ? L.slice(0, -1).join(', ') + ' או ' + L[L.length - 1] : L[0] || ''; };
/* Google refuses to sign in from the browser inside another app */
const inApp = () => { const u = navigator.userAgent; return /FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|Line\/|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|; wv\)/i.test(u) || (/iPhone|iPad|iPod/.test(u) && !/Safari/.test(u) && navigator.standalone !== true); };
const googleShow = where => GOOG.on.length > 0 && !(where === 'join' && AD.session);
const provHTML = where => inApp() ? `<p class="small muted">כניסה עם ${esc(provNames())} לא פועלת מתוך אפליקציה כמו וואטסאפ או אינסטגרם. פתחו את הדף ב־Chrome או ב־Safari, או המשיכו עם קוד למייל.</p>`
  : GOOG.on.map(k => `<button type="button" class="btn ghost block g-btn" data-act="google" data-v="${where}:${k}">${PROV[k][1]}<span>המשך עם ${PROV[k][0]}</span></button>`).join('');
const googleHTML = where => (GOOG.miss && googleProbe(), `<div class="g-auth" data-where="${where}" ${googleShow(where) ? '' : 'hidden'}><div class="g-list">${provHTML(where)}</div><p class="g-or small muted">${where === 'join' ? 'או ממלאים כאן ומאמתים את המייל בקוד' : 'או עם קוד למייל'}</p></div>`);
function paintGoogle() {
  document.querySelectorAll('.g-auth').forEach(x => { x.hidden = !googleShow(x.dataset.where); const l = x.querySelector('.g-list'); if (l && l.childElementCount !== (inApp() ? 1 : GOOG.on.length)) l.innerHTML = provHTML(x.dataset.where); });
  const v = document.getElementById('j-verify'), e = AD.session && AD.session.user && AD.session.user.email;
  if (v && e) v.textContent = `מחוברים עם ${e}. אם תכתבו מייל אחר, נאמת אותו עם קוד.`;
}
async function googleProbe() {
  GOOG.miss = false;
  try {
    const r = await fetch(CONFIG.SUPABASE_URL.trim().replace(/\/+$/, '') + '/auth/v1/settings', { headers: { apikey: CONFIG.SUPABASE_ANON_KEY.trim() } }), j = await r.json();
    GOOG.on = Object.keys(PROV).filter(k => j && j.external && j.external[k] === true); paintGoogle(); pageAsk();
  } catch (e) { GOOG.miss = true; /* no answer, no button; asked again the next time a sign-in is drawn, or when the network is back */ }
}
addEventListener('online', () => { if (GOOG.miss) googleProbe(); });
/* what was typed and picked on the signup form waits on this phone while the page is away at Google */
const draftDB = (mode, fn) => new Promise(res => {
  try {
    const o = indexedDB.open('behazmana-draft', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('k');
    o.onerror = () => res(null);
    o.onsuccess = () => { const db = o.result, t = db.transaction('k', mode), r = fn(t.objectStore('k')); t.oncomplete = () => { db.close(); res(r && r.result); }; t.onabort = t.onerror = () => { db.close(); res(null); }; };
  } catch (e) { res(null); }
});
/* the pictures are kept as plain bytes: Safari refuses to keep picture files themselves in a private window */
const PIC_KEYS = ['blob', 'small', 'tiny'];
const bare = async x => { const { url, path, smBase, xsBase, ...rest } = x; for (const k of PIC_KEYS) if (rest[k] instanceof Blob) rest[k] = await new Response(rest[k]).arrayBuffer(); return rest; };
const unbare = x => { const o = { ...x }; PIC_KEYS.forEach(k => { if (o[k] && !(o[k] instanceof Blob)) o[k] = new Blob([o[k]], { type: 'image/jpeg' }); }); return { ...o, url: URL.createObjectURL(o.blob) }; };
const joinPack = async () => { const [portrait, ...list] = await Promise.all([JP.portrait ? bare(JP.portrait) : null, ...JP.map(bare)]); return { list, portrait }; };
async function googleStart(v) {
  const [where, prov = 'google'] = String(v).split(':'); if (!SB || !PROV[prov]) return;
//@@live
  const f = where === 'join' && document.querySelector('form[data-form="join"]'), st = { at: Date.now(), to: f ? 'join' : INBOX_LINK ? 'inbox' : 'me' };
//@@beta
  const f = where === 'join' && document.querySelector('form[data-form="join"]'), st = { at: Date.now(), to: f ? 'join' : INBOX_LINK ? 'inbox' : 'me', buyer: !f && !!document.getElementById('si-name') };
//@@end
  if (f) {
    st.gate = !!cur().gate; st.fields = [...new FormData(f)].filter(x => x[0] !== 'hp_site' && typeof x[1] === 'string');
    const pics = await joinPack(); await draftDB('readwrite', s => s.put(pics, 'join'));
    clearWantsMe();
  } else setWantsMe();
  lsSet(G_KEY, st);
  let error = null;
//@@live
  try { ({ error } = await SB.auth.signInWithOAuth({ provider: prov, options: { redirectTo: location.origin + location.pathname, ...(prov === 'google' || prov === 'azure' ? { queryParams: { prompt: 'select_account' } } : {}), ...(prov === 'azure' ? { scopes: 'email' } : {}) } })); } catch (e) { error = e; }
//@@beta
  try { ({ error } = await window.__bzBeta.oauth({ provider: prov, options: { redirectTo: location.origin + location.pathname, ...(prov === 'google' || prov === 'azure' ? { queryParams: { prompt: 'select_account' } } : {}), ...(prov === 'azure' ? { scopes: 'email' } : {}) } })); } catch (e) { error = e; }
//@@end
  if (error) { try { localStorage.removeItem(G_KEY); } catch (e) { /* ignore */ } clearWantsMe(); toast('לא הצלחנו לפתוח את ' + PROV[prov][0] + '. אפשר להמשיך עם קוד למייל.'); }
}
function googleLand() {
//@@live
  if (G_BACK.to === 'join') { S.stack = G_BACK.gate ? [{ s: 'join', gate: 1 }] : [{ s: 'home' }, { s: 'join' }]; BH = G_BACK.gate ? 0 : 1; HN = 0; replaceH(); if (G_BACK.gate) pushH(); }
//@@beta
  if (G_BACK.to === 'join' && !G_BACK.code && !G_FAILED) { S.stack = [{ s: 'join', gate: 1, lock: 1 }]; BH = 0; HN = 0; replaceH(); pushH(); }   /* signed in on the makers' form: they stay on it */
  else if (G_BACK.to === 'join') { S.stack = G_BACK.gate ? [{ s: 'join', gate: 1 }] : [{ s: 'home' }, { s: 'join' }]; BH = G_BACK.gate ? 0 : 1; HN = 0; replaceH(); if (G_BACK.gate) pushH(); }
//@@end
  else if (G_BACK.to === 'inbox') { openInbox(); HN = 0; replaceH(); }
  else { S.stack = [{ s: 'home' }, { s: 'mine' }]; BH = 1; HN = 0; replaceH(); }
}
function joinPut(f, fields) {
  const left = (fields || []).slice();
  [...f.elements].forEach(el => {
    if (!el.name || el.type === 'file' || el.name === 'hp_site') return;
    const box = el.type === 'checkbox' || el.type === 'radio', i = left.findIndex(x => x[0] === el.name && (!box || x[1] === el.value));
    if (box) el.checked = i >= 0; else if (i >= 0) el.value = left[i][1];
    if (i >= 0) { left.splice(i, 1); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
  });
}
function joinPics(d) {
  clearPhotos(); (d.list || []).forEach(x => JP.push(unbare(x))); if (d.portrait) JP.portrait = unbare(d.portrait);
  drawPhotos(); drawPortrait();
}
/* ---------- a half-filled signup is not lost: phones often reload the page while the person is in the camera or in another app.
   It waits on this device (two days), pictures included, until it is sent ---------- */
const JD_KEY = 'behazmana.draft.join';
const jdForm = () => PV === 'admin' ? document.querySelector('#view form[data-form="join"]') : null;
const jdRead = () => { const d = lsGet(JD_KEY, x => !!x && Array.isArray(x.fields), null); return d && Date.now() - d.at < PD_AGE ? d : null; };
//@@live
const jdSave = f => { if (f.dataset.typed) lsSet(JD_KEY, { at: Date.now(), fields: [...new FormData(f)].filter(x => x[0] !== 'hp_site' && typeof x[1] === 'string') }); };
//@@beta
const jdSave = f => { if (f.dataset.typed) lsSet(JD_KEY, { at: Date.now(), fields: [...new FormData(f)].filter(x => x[0] !== 'hp_site' && typeof x[1] === 'string'), words: JP.map(x => [x.cap || '', x.note || '']) }); };
//@@end
let JD_T = 0, JD_N = 0;   /* JD_N: only the latest set of pictures is kept */
const jdSoon = f => { f.dataset.typed = '1'; clearTimeout(JD_T); JD_T = setTimeout(() => { if (f.isConnected) jdSave(f); }, 250); };
/* called each time the pictures on the form are drawn */
function jdPhotos() {
  const f = jdForm(); if (!f || f.dataset.jd !== '2') return;
  f.dataset.typed = '1'; jdSave(f);
  const n = ++JD_N; joinPack().then(pics => { if (n === JD_N) return draftDB('readwrite', s => s.put(pics, 'joindraft')); }).catch(() => {});
}
function jdDrop() { clearTimeout(JD_T); JD_N++; try { localStorage.removeItem(JD_KEY); } catch (e) { /* ignore */ } draftDB('readwrite', s => s.delete('joindraft')); }
async function jdRestore(f) {
  if (PV !== 'admin' || f.dataset.jd) return;
  f.dataset.jd = '1';
  const d = !(G_BACK && G_BACK.to === 'join' && !G_BACK.done) && jdRead();   /* back from Google or from the code window: that way back has its own copy */
  if (d) {
    joinPut(f, d.fields);
    const pics = JP.length || JP.portrait ? null : await draftDB('readonly', s => s.get('joindraft'));
    if (!f.isConnected) return;
//@@beta
    if (pics && Array.isArray(d.words)) (pics.list || []).forEach((x, i) => { if (d.words[i]) { x.cap = String(d.words[i][0] || ''); x.note = String(d.words[i][1] || ''); } });   /* the words are kept at every letter, the pictures only when they change */
//@@end
    if (pics && !JP.length && !JP.portrait) joinPics(pics);
    const hint = f.querySelector('.hint');
    if (hint && !f.querySelector('.pdnote')) hint.insertAdjacentHTML('afterend', '<p class="small pdnote">מה שמילאתם נשמר. <button type="button" class="link sm" data-act="joinclear">להתחיל מחדש</button></p>');
  }
  f.dataset.jd = '2';
  if (G_BACK) G_BACK.done = true;
  if (JP.length || JP.portrait) jdPhotos();   /* pictures added while the kept ones were being read */
}
['input', 'change'].forEach(type => document.addEventListener(type, e => { const f = e.target && e.target.closest && e.target.closest('form[data-form="join"]'); if (f && f === jdForm()) jdSoon(f); }));
window.addEventListener('pagehide', () => { const f = jdForm(); if (f) jdSave(f); });
/* after the first drawing: put the form back as it was */
async function googleRestore() {
  if (!G_BACK) return;
  if (G_FAILED) { const rv = G_BACK.to === 'me' && rvWant(); replaceH(location.pathname + location.search); if (rv) { rvWantClear(); RV_AUTO = rv; S.stack = [{ s: 'home' }, { s: 'rmaker', id: rv }]; BH = 1; render(true); } toast('ההתחברות לא הושלמה. אפשר לנסות שוב, או להמשיך עם קוד למייל.'); }
  const f = G_BACK.to === 'join' && document.querySelector('form[data-form="join"]'); if (!f) return;
  joinPut(f, G_BACK.fields);
  const d = await draftDB('readonly', s => s.get('join')) || await draftDB('readonly', s => s.get('joindraft'));
  await draftDB('readwrite', s => s.delete('join'));
  if (d) joinPics(d);
}
/* signed in on the signup form: someone who is already a maker goes to their own page, anyone else gets name and email filled in, to check */
/* back from the mail app after the phone reloaded the page, or from the link in the mail: the code window again, or straight on when the email is already confirmed */
async function joinCodeBack() {
  if (!G_BACK || !G_BACK.code || G_FAILED || G_BACK.to !== 'join') return;
  const em = String(G_BACK.code);
  for (let i = 0; i < 50 && !SB; i++) await new Promise(r => setTimeout(r, 300));
  const f = document.querySelector('form[data-form="join"]');
  if (!SB || !f) return;
  if (await joinVerified(em)) { toast('המייל אומת. שולחים את ההרשמה'); submitJoin(f); return; }
  Object.assign(JV, { email: em, form: f, err: '', busy: false, sent: Number(G_BACK.sent) || Date.now() });
  openSheet(`<div id="jv-body">${jvBody()}</div>`, 'אימות המייל');
  toast('מה שמילאתם חזר. כתבו את הקוד מהמייל');
}
async function googleFill() {
  const u = AD.session && AD.session.user; if (!G_BACK || G_BACK.to !== 'join' || G_FAILED || !u) return;
  const r = await dbq(s => s.from('my_maker').select('id').limit(1));
  if (!r.error && Array.isArray(r.data) && r.data.length) { jdDrop(); clearPhotos(); showMe(); toast('כבר נרשמתם. זה האזור שלכם'); return; }
//@@live
  const put = (id, v) => { const i = document.getElementById(id); if (i && !i.value && v) i.value = String(v).slice(0, i.maxLength > 0 ? i.maxLength : 120); };
  put('j-name', myName()); put('j-email', u.email);
  paintGoogle();
//@@beta
  if (!r.error && !isOwner()) mkSet('maker');
  mkFill(); paintGoogle();
//@@end
}

/* ---------- the check against robots (Cloudflare Turnstile), before a code is emailed ----------
   CONFIG.BOT_KEY is the public site key; empty = off. Most people see nothing. The page itself never stops anyone: if the check does not load or fails,
   the email is asked for anyway, and only the server can refuse it (when captcha is on in Supabase). Then the person gets words and other ways in. */
const BOT = { api: null, stop: null, wait: !!CONFIG.BOT_WAIT };   /* wait: nothing is loaded and nobody is checked until the server itself asks for the check (the owner turns captcha on in Supabase) */
function botApi() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!BOT.api) BOT.api = new Promise(res => {
    const x = document.createElement('script'), end = ok => { clearTimeout(t); if (!ok) { BOT.api = null; x.remove(); } res(ok ? window.turnstile : null); };
    const t = setTimeout(() => end(!!window.turnstile), 8000);
    x.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; x.async = true; x.onload = () => end(!!window.turnstile); x.onerror = () => end(false);
    document.head.appendChild(x);
  });
  return BOT.api;
}
/* a fresh token each time (it works once, for 5 minutes): { token }, { token: '' } when there is none, or { left: true } when the person closed it */
async function botToken() {
  if (!CONFIG.BOT_KEY) return { token: '' };
  if (BOT.stop) BOT.stop({ left: true });
  const sheet = document.getElementById('sheet'), wasOpen = !sheet.hidden, home = wasOpen && sheet.querySelector('.sheet-panel');
  const api = await botApi();
  if (wasOpen && !(home && document.contains(home))) return { left: true };
  if (!api) return { token: '' };
  return new Promise(res => {
    const box = document.createElement('div'); let id = null, t = 0, over = false;
    box.className = 'bot-box' + (home ? '' : ' alone'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'בדיקה קצרה');
    box.innerHTML = '<p class="bot-say" tabindex="-1">בדיקה קצרה שאתם לא רובוט. סמנו את התיבה, והקוד יישלח.</p><div class="bot-in"></div><button type="button" class="link">ביטול</button>';
    const end = x => { if (over) return; over = true; clearTimeout(t); clearInterval(gone); if (BOT.stop === end) BOT.stop = null; try { if (id) api.remove(id); } catch (e) { /* ignore */ } box.remove(); res(x); };
    const wait = ms => { clearTimeout(t); t = setTimeout(() => end({ token: '' }), ms); };
    const gone = setInterval(() => { if (!document.contains(box)) end({ left: true }); }, 400);
    BOT.stop = end; box.querySelector('button').addEventListener('click', () => end({ left: true }));
    { const top = home && home.querySelector('#jv-body'); if (top) top.before(box); else (home || document.body).appendChild(box); } wait(15000);
    try {
      id = api.render(box.querySelector('.bot-in'), { sitekey: CONFIG.BOT_KEY, appearance: 'interaction-only', size: 'flexible', language: 'he', theme: 'light', retry: 'never', 'refresh-expired': 'never',
        callback: token => end({ token }), 'error-callback': () => { end({ token: '' }); return true; }, 'unsupported-callback': () => end({ token: '' }), 'timeout-callback': () => end({ token: '' }), 'expired-callback': () => end({ token: '' }),
        'before-interactive-callback': () => { box.classList.add('on'); wait(180000); const p = box.querySelector('.bot-say'); p.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); } });
    } catch (e) { end({ token: '' }); }
  });
}
const botErr = e => /captcha/i.test(String(e && e.message || '') + ' ' + String(e && e.code || ''));
const BOT_MSG = 'הקוד לא נשלח, כי הבדיקה נגד רובוטים לא עברה או לא נטענה. נסו שוב. אם זה חוזר, כבו חוסם פרסומות או נסו בדפדפן אחר.';
/* asks for the emailed code, with the check when it is needed: { error }, or { left: true } when the person closed the check */
async function askCode(email, options) {
  const send = async t => { try { return (await SB.auth.signInWithOtp({ email, options: { ...options, ...(t ? { captchaToken: t } : {}) } })).error; } catch (e) { return e; } };
  let bot = { token: '' };
  if (!BOT.wait) { bot = await botToken(); if (bot.left) return { left: true }; }
  let error = await send(bot.token);
  if (error && BOT.wait && CONFIG.BOT_KEY && botErr(error)) { BOT.wait = false; bot = await botToken(); if (bot.left) return { left: true }; error = await send(bot.token); }
  return { error };
}
const botHelp = where => `<div class="links-col">${googleShow(where) ? `<p class="small muted">${where === 'join' ? 'אפשר גם לסגור ולהמשיך עם Google בראש הטופס.' : 'אפשר גם להיכנס עם Google, למעלה.'}</p>` : ''}<p class="small muted">או כתבו לנו ונעזור:</p>${mailLink('לא מצליחים לקבל קוד כניסה לבהזמנה')}</div>`;

/* ---------- maker sign-in by email link ---------- */
const SI = { sent: 0, email: '', err: '', busy: false, t: 0, buyer: false, rv: '', name: '' };   /* rv: the maker whose review waits for this sign-in */
const RESEND_MS = 60000;
/* phones often reload the page while the person is in the mail app: the window for the code comes back by itself (this tab only, half an hour), unless it was closed */
const SI_KEY = 'behazmana.codeWait';
const siKeep = () => { try { sessionStorage.setItem(SI_KEY, JSON.stringify({ email: SI.email, sent: SI.sent, buyer: SI.buyer, name: SI.name })); } catch (e) { /* private mode */ } };
const siDrop = () => { try { sessionStorage.removeItem(SI_KEY); } catch (e) { /* private mode */ } };
function siBack() {
  let o = null; try { o = JSON.parse(sessionStorage.getItem(SI_KEY)); } catch (e) { /* nothing kept */ }
  if (!o || !CONFIG.CODE_LOGIN) return;
  if (AD.session || !EMAIL_RE.test(String(o.email)) || !(Date.now() - o.sent < 1800000)) { siDrop(); return; }
  if (PV !== 'admin' || PENDING_LOGIN || cur().s === 'radmin' || !document.getElementById('sheet').hidden) return;
  Object.assign(SI, { email: String(o.email), sent: +o.sent, buyer: !!o.buyer, name: cleanText(o.name, 60), rv: rvWant(), err: '', busy: false });
//@@live
  openSheet(signinSheet(), 'כניסה'); siTick(); clearInterval(SI.t); SI.t = setInterval(siTick, 1000);
//@@beta
  if (SI.rv) openSheet(signinSheet(), 'כניסה');
  else { const m = SI.buyer ? 'buyer' : 'in'; if (cur().s === 'auth' && cur().m === m) drawSignin(); else go('auth', { m }); }
  siTick(); clearInterval(SI.t); SI.t = setInterval(siTick, 1000);
//@@end
}
/* a code that was not sent is reported as a bare count (no email, nothing about the person), so that the owner hears about it: supabase/add-health-check.sql.
   Not reported: no connection, a mistyped email, asking again within a minute */
function codeFail(e) {
  const m = String(e && e.message || '') + ' ' + String(e && e.code || ''), st = +(e && (e.status || e.statusCode)) || 0, bot = /captcha/i.test(m);
  if (!SB || isOff(e) || (!bot && /after \d+ seconds|not allowed|disabled|invalid|validation_failed/i.test(m))) return;
  SB.rpc('code_failed', { p_kind: bot ? 'bot' : st === 429 ? 'limit' : st >= 500 ? 'mail' : 'other' }).then(() => {}, () => {});
}
function otpErr(e) {
  const m = String(e && e.message || '') + ' ' + String(e && e.code || ''), st = String(e && (e.status || e.statusCode) || '');
  if (isOff(e)) return NO_NET;
  if (/signups? not allowed|signup.?disabled|otp.?disabled|signups? .*disabled/i.test(m)) return 'הכניסה עוד לא פתוחה.';
  if (st === '429' || /rate.?limit|too many|after \d+ seconds|over_email_send_rate_limit|over_request_rate_limit/i.test(m)) return 'נסו שוב בעוד כמה דקות.';
  if (/invalid|email_address_invalid|validation_failed/i.test(m)) return 'המייל לא נראה נכון. בדקו שוב.';
  return `${CONFIG.CODE_LOGIN ? 'הקוד' : 'הקישור'} לא נשלח. נסו שוב בעוד רגע.`;
}
//@@live
const signinBody = () => SI.sent && !CONFIG.CODE_LOGIN ? `<div><h2 class="sec-title">שלחנו קישור למייל</h2><p style="margin-top:6px">פתחו את המייל <span dir="ltr">${esc(SI.email)}</span> במכשיר הזה ולחצו על הקישור. אם לא הגיע, בדקו בספאם.</p></div>
//@@beta
const signinBody = () => !SI.rv && cur().s === 'auth' ? authBody(cur().m) : SI.sent && !CONFIG.CODE_LOGIN ? `<div><h2 class="sec-title">שלחנו קישור למייל</h2><p style="margin-top:6px">פתחו את המייל <span dir="ltr">${esc(SI.email)}</span> במכשיר הזה ולחצו על הקישור. אם לא הגיע, בדקו בספאם.</p></div>
//@@end
    <p class="form-err" role="alert" ${SI.err ? '' : 'hidden'}>${esc(SI.err)}</p>
    <div class="field"><button type="button" class="btn ghost block" id="si-resend" data-act="siresend" ${Date.now() - SI.sent >= RESEND_MS && !SI.busy ? '' : 'disabled'}>לא הגיע?</button><span class="small muted" id="si-wait"></span></div>
    <button type="button" class="btn block" data-act="closesheet">סגירה</button>`
  : SI.sent ? `<form class="sheet-body" data-form="sicode" novalidate><div><h2 class="sec-title">שלחנו קוד למייל</h2><p style="margin-top:6px">שלחנו קוד בן 8 ספרות אל <span dir="ltr">${esc(SI.email)}</span>. אם לא הגיע, בדקו בספאם.</p></div>
    <div class="field"><label for="si-code">הקוד</label><input class="input" id="si-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="80" dir="ltr" aria-required="true" ${SI.err ? 'aria-invalid="true"' : ''}></div>
    <p class="form-err" id="si-err" role="alert" ${SI.err ? '' : 'hidden'}>${esc(SI.err)}</p>${SI.err && SI.bot ? botHelp('me') : ''}
    <button type="submit" class="btn block" ${SI.busy ? 'disabled' : ''}>${SI.busy ? 'בודקים...' : 'כניסה'}</button>
    <div class="field"><button type="button" class="btn ghost block" id="si-resend" data-act="siresend" ${Date.now() - SI.sent >= RESEND_MS && !SI.busy ? '' : 'disabled'}>לא הגיע?</button><span class="small muted" id="si-wait"></span></div></form>`
  : `<form class="sheet-body" data-form="signin" novalidate>${SI.rv ? `<div><h2 class="sec-title">${SI.buyer ? 'הרשמה' : 'כניסה'}</h2></div>` : SI.buyer ? '<div><h2 class="sec-title">הרשמה</h2><p style="margin-top:6px">בלי סיסמה. אפשר לשמור יוצרים מועדפים.</p></div>' : '<div><h2 class="sec-title">כניסה</h2><p style="margin-top:6px">עם המייל שבו נרשמתם. נשלח אליו ' + (CONFIG.CODE_LOGIN ? 'קוד' : 'קישור') + '.</p></div>'}
    ${googleHTML('me')}
    ${SI.buyer ? `<div class="field"><label for="si-name">השם שלכם</label><input class="input" id="si-name" name="name" maxlength="60" autocomplete="name" aria-required="true" value="${esc(SI.name)}"></div>` : ''}
    <div class="field"><label for="si-email">מייל</label><input class="input" id="si-email" name="email" type="email" dir="ltr" maxlength="120" autocomplete="email" inputmode="email" aria-required="true" value="${esc(SI.email)}" ${SI.err ? 'aria-invalid="true"' : ''}></div>
    <p class="form-err" id="si-err" role="alert" ${SI.err ? '' : 'hidden'}>${esc(SI.err)}</p>${SI.err && SI.bot ? botHelp('me') : ''}
    <button type="submit" class="btn block" ${SI.busy ? 'disabled' : ''}>${SI.busy ? 'שולחים...' : SI.buyer || CONFIG.CODE_LOGIN ? 'שליחת קוד' : 'שליחת קישור כניסה'}</button>
    <button type="button" class="link" data-act="sitoggle">${SI.buyer ? 'כבר רשומים?' : 'עוד לא נרשמתם? הרשמה'}</button></form>`;
//@@beta
/* the page for signing up and signing in ({ s: 'auth', m }): 'who' maker or buyer, before anything is typed. 'buyer' the buyer's sign-up. 'in' signing in. 'ask' a new account that has not said yet who they are.
   A maker goes on from here to the makers' form. Only a review that waits (SI.rv) asks in its own sheet, over what was written */
const whoCards = (mk, by) => `<div class="whos">${meEntry(UI.pencil, 'באתי ליצור', 'להציג את העבודות שלי ולקבל הזמנות', mk, '1')}${meEntry(UI.heart, 'באתי להזמין', 'למצוא יוצר שיכין לי משהו משלי', by, '1')}</div>`;
const authErr = () => `<p class="form-err" id="si-err" role="alert" ${SI.err ? '' : 'hidden'}>${esc(SI.err)}</p>${SI.err && SI.bot ? botHelp('me') : ''}`;
const authTabs = up => { const tab = (on, act, l) => `<button type="button" ${on ? 'aria-current="page"' : `data-act="${act}"`}>${l}</button>`; return signinOK() ? `<nav class="au-tabs" aria-label="כניסה או הרשמה">${tab(!up, 'regback', 'כניסה')}${tab(up, 'sitoggle', 'הרשמה')}</nav>` : ''; };
const authForm = up => `<form data-form="signin" novalidate>${up ? `<h2 class="sr">הרשמה</h2><p class="au-role">${svg(UI.heart)}<span>באתי להזמין</span><button type="button" class="link sm" data-act="authwho">שינוי</button></p>` : `<h2 class="sr">כניסה</h2><p class="au-lead">כתבו את המייל ונשלח אליו ${CONFIG.CODE_LOGIN ? 'קוד' : 'קישור'}. בלי סיסמה.</p>`}
    ${googleHTML('me')}
    ${up ? `<div class="field"><label for="si-name">השם שלכם</label><input class="input" id="si-name" name="name" maxlength="60" autocomplete="name" aria-required="true" value="${esc(SI.name)}"></div>` : ''}
    <div class="field"><label for="si-email">מייל</label><input class="input" id="si-email" name="email" type="email" dir="ltr" maxlength="120" autocomplete="email" inputmode="email" aria-required="true" value="${esc(SI.email)}" ${SI.err ? 'aria-invalid="true"' : ''}></div>
    ${authErr()}
    <button type="submit" class="btn block" ${SI.busy ? 'disabled' : ''}>${SI.busy ? 'שולחים...' : CONFIG.CODE_LOGIN ? 'שליחת קוד' : 'שליחת קישור'}</button></form>`;
const authSent = () => { const wait = Date.now() - SI.sent < RESEND_MS || SI.busy, more = `<div class="au-more"><button type="button" class="link" id="si-resend" data-act="siresend" ${wait ? 'disabled' : ''}>לא הגיע? לשלוח שוב</button><button type="button" class="link" data-act="sichange">להחליף מייל</button><span class="small muted" id="si-wait"></span></div>`;
  return CONFIG.CODE_LOGIN ? `<form data-form="sicode" novalidate><h2>שלחנו לכם קוד</h2><p class="au-lead">קוד בן 8 ספרות מחכה במייל <bdi dir="ltr">${esc(SI.email)}</bdi>. אם לא הגיע, בדקו בספאם.</p>
    <div class="field"><label for="si-code">הקוד</label><input class="input" id="si-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="80" dir="ltr" aria-required="true" ${SI.err ? 'aria-invalid="true"' : ''}></div>
    ${authErr()}
    <button type="submit" class="btn block" ${SI.busy ? 'disabled' : ''}>${SI.busy ? 'בודקים...' : 'כניסה'}</button>${more}</form>`
    : `<h2>שלחנו לכם קישור</h2><p class="au-lead">פתחו את המייל <bdi dir="ltr">${esc(SI.email)}</bdi> במכשיר הזה ולחצו על הקישור. אם לא הגיע, בדקו בספאם.</p>${authErr()}${more}`; };
/* the slip: two tabs on top (not while a code is on its way, and not when only the question is left) and what belongs to the open one under them */
const authBody = m => SI.sent && (m === 'in' || m === 'buyer') ? `<div class="au-in zig">${authSent()}</div>`
  : m === 'ask' ? `<div class="au-in zig"><h2>מה מביא אתכם?</h2>${whoCards('iammaker', 'iambuyer')}</div>`
  : `${authTabs(m !== 'in')}<div class="au-in zig">${m === 'who' ? `<h2>מה מביא אתכם?</h2>${whoCards('regmaker', 'regbuyer')}` : authForm(m === 'buyer')}</div>`;
/* a phone is not made to open its keyboard over the choice: only the code box asks for it */
const authFocus = () => { if (COARSE.matches && !SI.sent) return; const i = document.getElementById(SI.sent ? 'si-code' : cur().m === 'buyer' ? 'si-name' : cur().m === 'in' ? 'si-email' : ''); if (i) i.focus({ preventScroll: true }); };
/* swap: the other side of the same page (sign-in instead of sign-up), so the back button does not walk between them */
function authGo(m, swap) {
  if (m !== 'who' && m !== 'ask') Object.assign(SI, { buyer: m === 'buyer', sent: 0, err: '', busy: false });
  clearInterval(SI.t); SI.t = 0;
  const on = () => { if (swap && cur().s === 'auth') { S.stack[S.stack.length - 1] = { s: 'auth', m }; replaceH(); render(true); } else go('auth', { m }); authFocus(); };
  if (document.getElementById('sheet').hidden) on(); else closeSheetThen(on);
}
//@@end
const signinSheet = () => `<div class="sheet-body" id="si-body">${signinBody()}</div>`;
const askWho = () => `<div><h2 class="sec-title">הרשמה</h2></div>${googleHTML('me')}<div><p class="whoq">אתם יוצרים?</p><p class="muted">באתם להציג את העבודות שלכם, או להזמין יצירה משלכם?</p></div>
    <div class="who"><button type="button" class="btn block" data-act="regmaker">באתי ליצור</button>
    <button type="button" class="btn ghost block" data-act="regbuyer">באתי להזמין</button></div>
    ${signinOK() ? '<button type="button" class="link" data-act="regback">כבר רשומים?</button>' : ''}`;
/* nothing to ask when only one kind of sign-up is possible */
function openRegister() {
  if (!canJoin() && PV === 'admin') return openSignup();
  if (!signinOK()) return ACT.join();
//@@beta
  if (!SI.rv) return authGo('who', true);
//@@end
  clearInterval(SI.t); SI.t = 0; SI.sent = 0; SI.err = '';
  const html = `<div class="sheet-body" id="si-body">${askWho()}</div>`;
  if (document.getElementById('sheet').hidden) openSheet(html, 'הרשמה'); else { const b = document.getElementById('si-body'); if (b) { b.innerHTML = askWho(); const h = b.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
/* the buyer sign-up: the same emailed-code sheet, worded for a new buyer account */
//@@live
function openSignup() { SI.buyer = true; SI.sent = 0; SI.err = ''; SI.busy = false; clearInterval(SI.t); SI.t = 0; if (document.getElementById('sheet').hidden) openSheet(signinSheet(), 'הרשמה'); else drawSignin(true); const i = document.getElementById('si-name'); if (i) i.focus({ preventScroll: true }); }
//@@beta
function openSignup() { if (!SI.rv) return authGo('buyer', cur().s === 'auth' && cur().m !== 'who'); SI.buyer = true; SI.sent = 0; SI.err = ''; SI.busy = false; clearInterval(SI.t); SI.t = 0; if (document.getElementById('sheet').hidden) openSheet(signinSheet(), 'הרשמה'); else drawSignin(true); const i = document.getElementById('si-name'); if (i) i.focus({ preventScroll: true }); }
//@@end
function drawSignin(focusH) { const b = document.getElementById('si-body'); if (!b) return; b.innerHTML = signinBody(); if (focusH) { const h = b.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } siTick(); }
function siTick() {
  const b = document.getElementById('si-body'); if (!b) { clearInterval(SI.t); SI.t = 0; return; }
  const btn = document.getElementById('si-resend'); if (!btn) return;
  const left = Math.ceil((RESEND_MS - (Date.now() - SI.sent)) / 1000), w = document.getElementById('si-wait');
  if (left <= 0) { if (!SI.busy) btn.disabled = false; if (w) w.textContent = ''; } else { btn.disabled = true; if (w) w.textContent = `שליחה חוזרת בעוד ${left} שניות`; }
}
async function sendLink(email) {
  if (!SB || SI.busy) return;
  SI.busy = true; SI.err = ''; SI.bot = false; SI.email = email; drawSignin(); setWantsMe();
//@@live
  const { error, left } = await askCode(email, { shouldCreateUser: SI.buyer || !SI.rv, emailRedirectTo: location.origin + location.pathname + '#me', ...(SI.buyer && SI.name ? { data: { full_name: SI.name } } : {}) });
//@@beta
  const { error, left } = await askCode(email, { shouldCreateUser: SI.buyer || !SI.rv, emailRedirectTo: location.origin + location.pathname + '#me', ...(SI.buyer ? { data: { bz_role: 'buyer', ...(SI.name ? { full_name: SI.name } : {}) } } : {}) });
//@@end
  SI.busy = false;
  if (left) { clearWantsMe(); drawSignin(); return; }
  if (error) { codeFail(error); clearWantsMe(); SI.bot = botErr(error); SI.err = SI.bot ? BOT_MSG : SI.rv && !SI.buyer && /signups? not allowed|otp_disabled|user.?not.?found/i.test(String(error.message || '') + ' ' + String(error.code || '')) ? 'המייל הזה עוד לא רשום. לחצו על ״הרשמה״ למטה.' : otpErr(error); drawSignin(); const i = document.getElementById(SI.sent ? 'si-resend' : 'si-email'); if (i) i.focus(); return; }
  SI.sent = Date.now(); SI.err = ''; siKeep(); drawSignin(true);
  clearInterval(SI.t); SI.t = setInterval(siTick, 1000);
}
function codeErr(e) {
  const m = String(e && e.message || '') + ' ' + String(e && e.code || ''), st = String(e && (e.status || e.statusCode) || '');
  if (isOff(e)) return NO_NET;
  if (st === '429' || /rate.?limit|too many/i.test(m)) return 'נסו שוב בעוד כמה דקות.';
  return 'הקוד לא נכון, או שעבר יותר מדי זמן. בדקו שכתבתם את הקוד מהמייל האחרון, או בקשו קוד חדש.';
}
async function runLogin() {
  const pl = PENDING_LOGIN; PENDING_LOGIN = null; if (!pl || !SB) return;
  const rv = rvWant();
  toast('נכנסים...');
  const { error } = await verifyCode(pl.email, pl.code);
//@@live
  if (error) { toast(codeErr(error)); return; }
  if (pl.email === String(CONFIG.ADMIN_EMAIL || '').trim().toLowerCase()) { location.hash = '#admin'; } else if (rv) rvResume(rv); else { showMe(); }
//@@beta
  if (error) {
    /* the code works once: whoever typed it already and then taps the button is in, and is not told that something is wrong */
    let me = ''; try { const { data } = await SB.auth.getSession(); me = String((data && data.session && data.session.user && data.session.user.email) || '').toLowerCase(); } catch (e) { /* not signed in */ }
    if (me !== pl.email || isOff(error)) {   /* the reason stays on the screen, with the email filled in and a new code one tap away */
      SI.buyer = false; SI.sent = 0; SI.busy = false; SI.email = pl.email; clearInterval(SI.t); SI.t = 0;
      SI.err = isOff(error) ? NO_NET : 'הקישור מהמייל כבר שימש או שעבר זמנו. אפשר לבקש כאן קוד חדש.';
      { const er = SI.err, em = SI.email; authGo('in', true); SI.err = er; SI.email = em; drawSignin(true); }
      return;
    }
  }
  /* a maker's signup that waits on this phone for this email: back to the form, which is then sent */
  const wait = lsGet(G_KEY, x => !!x && typeof x === 'object', null);
  if (wait && wait.to === 'join' && String(wait.code || '').toLowerCase() === pl.email && Date.now() - wait.at < 900000) { try { history.replaceState(null, '', location.pathname + location.search + '#join'); } catch (e) { /* ignore */ } location.reload(); return; }
  if (pl.email === String(CONFIG.ADMIN_EMAIL || '').trim().toLowerCase()) { location.hash = '#admin'; } else if (rv) rvResume(rv); else { showMe(); setTimeout(whoAsk, 400); }
//@@end
  toast('נכנסתם');
}
/* after a first sign-up with Google: an empty box for the name (Google's name stays if it is left). Closing the sheet changes nothing, and it is not asked again; settings has the same sheet */
const nameSheet = first => `<form class="sheet-body" data-form="myname" novalidate><h2 class="sec-title" id="mn-h">איך לקרוא לכם?</h2>
    <div class="field"><input class="input" id="mn-name" name="name" aria-labelledby="mn-h" maxlength="60" autocomplete="name" aria-required="true" value="${first ? '' : esc(myName())}"></div>
    <p class="form-err" id="mn-err" role="alert" hidden></p>
    <button type="submit" class="btn mn-save">שמירה</button></form>`;
function nameAsk(n = 0) {
  const u = AD.session && AD.session.user; if (!G_BACK || G_BACK.to === 'join' || G_FAILED || !u || isOwner() || PV !== 'admin') return;
  const made = Date.parse(u.created_at), last = Date.parse(u.last_sign_in_at);   /* a new account: made at this very sign-in (both times are the server's) */
  if (!(Math.abs(last - made) < 120000) || (u.user_metadata || {}).my_name) return;
  const busy = AU.st === 'loading' || AU.st === 'none' || !document.getElementById('sheet').hidden;
  if (rvWant() || SI.rv || RV_GO || AU.maker) return;   /* a review that waits goes first, and it has a name field of its own */
  if (busy) { if (n < 20) setTimeout(() => nameAsk(n + 1), 300); return; }
//@@beta
  if (!mkRole() && !AU.rows.length && AU.st === 'ready') { if (G_BACK.buyer) mkSet('buyer'); else { whoAsk(); return; } }
  if (mkRole() === 'maker') return;
//@@end
  openSheet(nameSheet(true), 'איך לקרוא לכם?');
}
async function saveMyName(f) {
  const i = f.querySelector('#mn-name'), er = f.querySelector('#mn-err'), b = f.querySelector('button[type="submit"]'), name = cleanText(i.value, 60);
  const bad = m => { er.textContent = m; er.hidden = false; b.disabled = false; };
  if (!name) { i.setAttribute('aria-invalid', 'true'); bad('כתבו את השם שלכם.'); i.focus(); return; }
  i.removeAttribute('aria-invalid'); er.hidden = true; b.disabled = true;
  let r; try { r = await SB.auth.updateUser({ data: { my_name: name, full_name: name } }); } catch (e) { r = { error: e }; }
  if (r.error) return bad(isOff(r.error) ? NO_NET : 'השם לא נשמר. נסו שוב בעוד רגע.');
  if (AD.session && r.data && r.data.user) AD.session.user = r.data.user;
  if (f.isConnected) closeSheetThen(() => { if (cur().s === 'settings') render(); else meRedraw(); }); toast('השם נשמר');
}
/* an account that existed before the sign-up has no name yet: keep the one just written */
async function keepName(name) {
  if (!name || !SB) return;
  try { const { data } = await SB.auth.getUser(), u = data && data.user, m = u && u.user_metadata || {}; if (u && !m.full_name && !m.name) await SB.auth.updateUser({ data: { full_name: name } }); } catch (e) { /* the name can be written in the review itself */ }
}
async function verifyCode(email, token) {
  if (!SB) return { error: { message: 'offline' } };
  try { return await SB.auth.verifyOtp({ email, token: String(token || '').replace(/\D/g, ''), type: 'email' }); } catch (e) { return { error: e }; }
}
function showMe() { if (INBOX_LINK) { openInbox(); INBOX_LINK = false; } else { S.stack = [{ s: 'home' }, { s: 'mine' }]; BH = 1; } replaceH(location.pathname + location.search); render(true); }

