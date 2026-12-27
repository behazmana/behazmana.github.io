/* ---------- the owner's screen: what waits for a decision, 200 at a time ---------- */
const PAGE = 200;
/* the approved makers (for routing by craft). craft_other may not exist yet: ask without it then */
async function approvedRows() {
  let flagged = true;
  const q = cols => dbAll(s => { const x = s.from('makers').select(cols).eq('status', 'approved'); return (flagged ? x.eq('is_test', false) : x).order('id'); });
  if ((await q('id')).error) flagged = false;
  let a = await q('id,name,city,craft,crafts,craft_other,story,email,reviews_url,gives_workshops,workshop_info'); if (a.error) a = await q('id,name,city,craft,crafts,craft_other,story,email,reviews_url'); if (a.error) a = await q('id,name,city,craft,crafts,craft_other,story,email'); if (a.error) a = await q('id,name,city,craft,craft_other,story,email'); if (a.error) a = await q('id,name,city,craft,craft_other,email'); if (a.error) a = await q('id,name,city,craft,email'); if (a.error) a = await q('id,craft,email'); return a;
}
/* the beta is a copy of the site in the beta/ folder. "#home" keeps the owner's home-screen app from jumping straight to its admin screen */
const IS_BETA = /\/beta\//.test(location.pathname);
/* the owner works on the newest version: from the live admin, the other pages open in the beta. Everyone else is not touched */
function toBeta(kind, v) {
  if (IS_BETA || !isOwner()) return false;
  const a = document.createElement('a'); a.href = 'beta/#bz-' + kind + '=' + v; document.body.append(a); a.click(); a.remove(); return true;
}
/* in the beta, the beta bar and the view bar fold into one small blue square on the right, which stays put while scrolling. A tap opens both */
if (IS_BETA) {
//@@live
  const a = document.createElement('a'); a.className = 'beta-back'; a.href = '../#admin'; a.textContent = 'אתם בבטא. חזרה לניהול';
//@@beta
  const a = document.createElement('a'); a.className = 'beta-back'; a.href = '../#admin'; a.textContent = `בטא מ־${new Date(document.lastModified).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}, נשמר רק בבטא. חזרה לניהול`;
//@@end
  const dock = document.createElement('div'); dock.id = 'bdock';
  dock.innerHTML = `<button type="button" class="bdock-btn" aria-expanded="false" aria-controls="bdock-panel" aria-label="לפתוח את פס הבטא והניהול"><span class="bdock-b" aria-hidden="true">β</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="bdock-panel" id="bdock-panel" hidden></div>`;
  const panel = dock.querySelector('.bdock-panel'), btn = dock.querySelector('.bdock-btn');
  panel.append(a); const pv = document.getElementById('pvbar'); if (pv) panel.append(pv);
  document.getElementById('prelaunch').after(dock); document.body.classList.add('beta', 'bdock');
  const set = open => { panel.hidden = !open; dock.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'לסגור את פס הבטא והניהול' : 'לפתוח את פס הבטא והניהול'); if (open) pvBar(); };
  btn.addEventListener('click', () => set(panel.hidden));
  panel.addEventListener('click', e => { if (e.target.closest('[data-act="pvmode"]')) setTimeout(() => set(false), 0); });
  document.addEventListener('click', e => { if (!panel.hidden && !dock.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus({ preventScroll: true }); } });
}
async function adminLoad(which) {
  if (!SB || !isOwner() || AD.loading) return;
  probePick();
  AD.loading = true; AD.err = ''; if (!which) redrawAdmin();
  const pending = from => SB.from('makers').select('*').eq('status', 'pending').order('created_at', { ascending: false }).range(from, from + PAGE - 1);
  /* requests: the view with routing when the database has it, else the old list of new requests */
  const reqs = async from => {
    if (AD.ro !== false) { const r = await dbq(() => SB.from('admin_requests').select('*').neq('status', 'closed').order('created_at', { ascending: false }).range(from, from + PAGE - 1)); if (!r.gone) return { ...r, ro: true }; AD.ro = false; }
    const r = await dbq(() => SB.from('requests').select('*').eq('status', 'new').order('created_at', { ascending: false }).range(from, from + PAGE - 1)); return { ...r, ro: false };
  };
  const lq = (status, from) => dbq(async s => { let r = await s.from('listings').select('*, makers(name,city)').eq('status', status).order('created_at', { ascending: false }).range(from, from + PAGE - 1);
    if (r.error && !isGone(r.error) && !isOff(r.error)) r = await s.from('listings').select('*').eq('status', status).order('created_at', { ascending: false }).range(from, from + PAGE - 1); return r; });
  try {
    if (which === 'm') { const m = await pending(AD.makers.length); if (m.error) throw m.error; AD.makers = AD.makers.concat((m.data || []).map(safeMk)); AD.moreM = (m.data || []).length === PAGE; }
    else if (which === 'r') { const r = await reqs(AD.requests.length); if (r.error) throw r.error; const add = r.data || []; AD.requests = AD.requests.concat(add); AD.moreR = add.length === PAGE; if (AD.ro) await loadRoutes(add.map(x => x.id)); }
    else if (which === 'lp') { const l = await lq('pending', AD.lpend.length); if (l.error) throw l.error; AD.lpend = AD.lpend.concat(l.data || []); AD.moreLP = (l.data || []).length === PAGE; }
    else if (which === 'la') { const l = await lq('approved', AD.lappr.length); if (l.error) throw l.error; AD.lappr = AD.lappr.concat(l.data || []); AD.moreLA = (l.data || []).length === PAGE; }
    else {
      const [m, r, a, lp, la] = await Promise.all([pending(0), reqs(0), approvedRows(), lq('pending', 0), lq('approved', 0)]);
      const bad = m.error || r.error || a.error; if (bad) throw bad;
      AD.makers = (m.data || []).map(safeMk); AD.requests = r.data || []; AD.approved = (a.data || []).map(safeMk); AD.ro = r.ro; AD.routes = {};
      AD.lst = lp.gone ? 'gone' : lp.error ? 'failed' : 'ok'; AD.lpend = lp.data || []; AD.lappr = la.data || [];
      AD.moreM = AD.makers.length === PAGE; AD.moreR = AD.requests.length === PAGE; AD.moreLP = AD.lpend.length === PAGE; AD.moreLA = AD.lappr.length === PAGE; AD.loaded = true;
      if (AD.ro) await loadRoutes();
      await loadAdminReviews();
      loadStorage().then(movePhotos); acList();

    }
  } catch (e) { console.warn(e); AD.err = 'הנתונים לא נטענו. לחצו על ״רענון״, ואם זה חוזר, פנו למי שבנה את האתר.'; }
  AD.loading = false; redrawAdmin();
  try { const n = AD.makers.length + AD.requests.length + acWait(); if (navigator.setAppBadge) { if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } } catch (e) { /* no badge on this device */ }
}
/* how full the photo storage is. Only the owner gets an answer (the database checks), and without that function the line is simply not shown.
   The phone warnings at 70% and 90% are sent by the database itself */
async function loadStorage() {
  const all = await dbq(s => s.rpc('limits_usage')); AD.limits = !all.error && all.data && typeof all.data === 'object' ? all.data : null;
  if (AD.limits) { const o = AD.limits.old_space || {}; AD.storage = +o.limit_bytes > 0 ? { used: +o.used_bytes || 0, lim: +o.limit_bytes } : null; redrawAdmin(); return; }
  const r = await dbq(s => s.rpc('storage_usage'));
  const d = !r.error && r.data, used = d ? Number(d.used_bytes) : NaN, lim = d ? Number(d.limit_bytes) : NaN;
  AD.storage = used >= 0 && lim > 0 ? { used, lim } : null; redrawAdmin();
  if (!PHOTOS_URL) return;
  const e = await dbq(s => s.rpc('photo_store_usage')), x = !e.error && e.data;
  AD.storage2 = x && Number(x.limit_bytes) > 0 ? { used: Number(x.used_bytes), lim: Number(x.limit_bytes), views: Number(x.views_today) || 0, vlim: Number(x.views_limit) || 100000 } : null; redrawAdmin();
}
/* the older photos leave Supabase by themselves whenever the owner opens this screen: the ones not copied yet are copied by the Worker, and a photo that was
   copied more than a week ago is deleted from Supabase, only after the copy answers with exactly the same size. Anything unclear stays where it is */
const MV = { on: false, left: 0, bytes: 0, copied: 0, gone: 0, bad: 0 };
async function movePhotos() {
  if (!PHOTOS_URL || !SB || !isOwner() || PV !== 'admin' || MV.on) return;
  const r = await dbq(s => s.rpc('photo_old_list')); if (r.error || !Array.isArray(r.data)) return;
  const L = r.data.filter(x => okPath(x.p)); Object.assign(MV, { on: true, left: L.length, bytes: L.reduce((n, x) => n + (+x.size || 0), 0), copied: L.filter(x => x.copied).length, gone: 0, bad: 0 });
  const there = async x => { const a = await fetch(photoURL(x.p, x.b), { method: 'HEAD', cache: 'no-store' }); return a.ok && !a.redirected && +a.headers.get('x-size') === +x.size; };
  const todo = L.filter(x => !x.copied || x.due); let inRow = 0;
  const one = async () => {
    for (let x; inRow < 8 && isOwner() && (x = todo.shift());) {
      try {
        if (!(await there(x))) throw new Error('not copied');
        if (!x.copied) MV.copied++;
        if (x.due) { const d = await SB.storage.from(x.b).remove([x.p]); if (d.error || !(d.data || []).length) throw d.error || new Error('not deleted'); MV.gone++; MV.left--; MV.copied--; MV.bytes -= +x.size || 0; }
        inRow = 0;
      } catch (e) { MV.bad++; inRow++; console.warn('photo not moved', x.b, x.p, errCode(e)); }   /* eight in a row: something is wrong, stop until the next time */
    }
  };
  await Promise.all([one(), one(), one(), one()]);
  MV.on = false; if (todo.length + MV.bad + MV.gone + MV.copied) loadStorage();
}
/* every free limit that can be measured: how much now, out of how much, and what happens at the end. warn = where a phone notification is sent */
function limitRows() {
  const d = AD.limits || {}, n = v => Math.max(0, Number(v) || 0), whole = v => Math.round(v).toLocaleString('he-IL');
  const size = v => v >= 1e9 ? `${(Math.round(v / 1e8) / 10).toLocaleString('he-IL')} ג׳יגה` : `${(v < 1e7 ? Math.round(v / 1e5) / 10 : Math.round(v / 1e6)).toLocaleString('he-IL')} מגה`;
  const row = (id, name, used, lim, fmt, end, warn = []) => ({ id, name, used: n(used), lim: n(lim), fmt, end, warn });
  const a = d.new_space, o = d.old_space, soon = PHOTOS_URL ? '' : 'יתחיל להתמלא כשנחבר את Cloudflare. ', R = [];
  if (a) R.push(row('new', PHOTOS_URL ? 'מקום לתמונות' : 'מקום לתמונות חדשות', a.used_bytes, a.limit_bytes, size, soon + 'כשמתמלא: תמונות עולות ל־Supabase, עד העצירה שם.', [70, 90]),
    row('views', PHOTOS_URL ? 'צפיות בתמונות היום' : 'צפיות בתמונות החדשות היום', a.views_today, a.views_limit, whole, soon + (PHOTOS_SPARE ? 'כשנגמר: התמונות מגיעות מכתובת גיבוי. מתאפס כל לילה.' : 'כשנגמר: חלק מהתמונות לא יוצגו עד הלילה.'), [50, 80]));
  if (o) R.push(row('old', 'תמונות שעדיין ב־Supabase', o.used_bytes, o.limit_bytes, size, (PHOTOS_URL ? `עוברות לבד ל־Cloudflare, ונמחקות מכאן שבוע אחרי שהועתקו.${MV.left ? ` הועתקו ${MV.copied} מתוך ${MV.left}.` : ''} ` : '') + 'ב־800 מגה העלאות לכאן נעצרות, כדי ש־Supabase לא תגביל את האתר.', [70, 90]));
  if (d.database) R.push(row('db', 'מסד הנתונים', d.database.used, d.database.limit, size, 'כאן נשמרים יוצרים, בקשות וביקורות. רישומים טכניים ישנים נמחקים לבד. כשמתמלא: אי אפשר לשמור חדשים.', [60, 80]));
  if (d.people) R.push(row('people', 'אנשים פעילים ב־30 ימים', d.people.used, d.people.limit, whole, 'מי שהשתמש באתר מחובר לחשבון. כשנגמר: צריך תוכנית בתשלום.'));
  if (d.mails) R.push(row('mails', 'מיילים ליוצרים ביממה האחרונה', d.mails.used, d.mails.limit, whole, 'הגבול שלנו, נגד הצפה. כשנגמר: השאר נשלחים אחר כך.'));
  return R.filter(r => r.lim > 0).map(r => ({ ...r, pct: r.used * 100 / r.lim }));
}
const pctText = p => p > 0 && p < 1 ? 'פחות מ־1%' : `${Math.floor(p)}%`;
function limitsPanel() {
  const R = limitRows(); if (!R.length) return storageLine();
  const top = R.reduce((a, b) => b.pct > a.pct ? b : a), state = p => p >= 90 ? 'כמעט בגבול' : p >= 70 ? 'מתקרב לגבול' : '';
  return `<section class="panel lims" aria-labelledby="a-storage"><h2 class="sec-title" id="a-storage">כמה נשאר בחינם</h2>
    <p>${top.pct >= 70 ? `<b>כדאי לטפל: ${esc(top.name)}.</b>` : `הכול רחוק מהגבול. הכי מלא: ${esc(top.name)}, ${pctText(top.pct)}.`}</p>
    <ul>${R.map(r => { const st = state(r.pct); return `<li class="lim${st ? ' hot' : ''}"><div class="lim-t"><b>${esc(r.name)}</b><span class="lim-p">${st ? `${svg('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>')}${st}, ` : ''}${pctText(r.pct)}</span></div>
      <div class="lim-r" aria-hidden="true"><i style="width:${r.used ? `max(3px, ${Math.min(100, r.pct).toFixed(2)}%)` : 0}"></i>${r.warn.map(w => `<u style="inset-inline-start:${w}%"></u>`).join('')}</div>
      <div class="lim-n"><span><b>${esc(r.fmt(r.used))}</b> עכשיו</span><span>מקסימום ${esc(r.fmt(r.lim))}</span></div>
      <p class="small muted">${esc(r.end)}</p></li>`; }).join('')}</ul>
    <p class="small muted">הקו החום על הסרגל: כאן מגיעה התראה לטלפון${IS_BETA ? ' (רק באתר החי, לא בבטא)' : ''}. התעבורה של Supabase (5 ג׳יגה בחודש) לא נמדדת מכאן: <a class="link sm" href="https://supabase.com/dashboard/org/_/usage" target="_blank" rel="noopener">לראות ב־Supabase</a></p></section>`;
}
function storageLine() {
  const x = AD.storage; if (!x) return '';
  const pct = Math.floor(x.used * 100 / x.lim), mb = n => (n < 1e7 ? Math.round(n / 1e5) / 10 : Math.round(n / 1e6)).toLocaleString('he-IL');
  const text = `מקום לתמונות: בשימוש ${mb(x.used)} מתוך ${mb(x.lim)} מגה (${pct}%).`;
  const y = AD.storage2; if (y) { const p2 = Math.floor(y.used * 100 / y.lim); return `<p class="${p2 >= 70 || y.views >= y.vlim / 2 ? 'note' : 'small muted'}" id="a-storage">מקום לתמונות חדשות: בשימוש ${mb(y.used)} מתוך ${mb(y.lim)} מגה (${p2}%). צפיות היום: בערך ${y.views.toLocaleString('he-IL')} מתוך ${y.vlim.toLocaleString('he-IL')}. תמונות ישנות: ${mb(x.used)} מתוך ${mb(x.lim)} מגה.</p>`; }
  return pct >= 70 ? `<p class="note" role="note" id="a-storage">${text} ${pct >= 90 ? 'המקום כמעט מלא, כדאי לטפל בזה עכשיו.' : 'המקום מתמלא, כדאי להתארגן.'}</p>` : `<p class="small muted" id="a-storage">${text}</p>`;
}
/* a ready-to-edit email to the approved makers of the right craft. The buyer's contact details are NOT in it:
   the owner adds the buyer only after the buyer agreed. Text from the database becomes one plain line, and the link is kept short. */
const oneLine = (s, n = 120) => String(s || '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const okMail = e => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(e);
const MAILTO_MAX = 1800;
function mailtoFor(r) {
  const keys = new Set(r.crafts || []), rows = AD.approved.filter(m => !wsOnlyOf(admW(m)) && mcrafts(m).some(c => keys.has(c)));
  const mails = [...new Set(rows.map(m => String(m.email || '').trim()).filter(okMail))];
  const kinds = (r.crafts || []).map(c => Object.prototype.hasOwnProperty.call(CRAFTS, c) ? CRAFTS[c] : c === 'other' ? 'אחר' : oneLine(c, 20)).join(', ');
  const body = ['שלום,', '', 'הגיעה אלינו בקשה שנראית לנו מתאימה לכם:', '', oneLine(r.title, 120), ...(r.text ? [oneLine(r.text, 600)] : []), '', `תחום: ${kinds}`, ...(r.due ? [`עד מתי: ${oneLine(r.due, 80)}`] : []), '',
    'אם זה מעניין אתכם, ענו למייל הזה בכמה מילים: בערך כמה זה יעלה וכמה זמן ייקח. אם זה מתאים גם למי שביקש, נחבר ביניכם.', '', 'תודה,', 'בהזמנה'].join('\n');
  const base = `subject=${encodeURIComponent('בקשה חדשה מבהזמנה: ' + oneLine(r.title, 80))}&body=${encodeURIComponent(body)}`;
  const href = `mailto:?bcc=${mails.map(encodeURIComponent).join(',')}&${base}`;
  return { mails, noMail: rows.length - rows.filter(m => okMail(String(m.email || '').trim())).length, href, tooLong: href.length > MAILTO_MAX, bare: `mailto:?${base}` };
}
/* the mail goes out only if the owner wrote one here (supabase/add-maker-mails.sql, tools/robot.gs). The button always says which of the two will happen */
const RR_SEND = 'לדחות ולשלוח את המייל', RR_QUIET = 'לדחות בלי לשלוח מייל';
const radRejectSheet = m => `<form class="sheet-body" data-form="rreject" data-v="${esc(m.id)}" novalidate>
    <h2 class="sec-title">דחיית ההרשמה של ${esc(m.name)}</h2>
    ${okMail(String(m.email || '').trim()) ? `<div class="field"><label for="rr-mail">המייל שיישלח אל ${esc(m.name)}</label><textarea class="input" id="rr-mail" name="mail" rows="8" maxlength="2000" aria-describedby="rr-hint"></textarea><p class="small muted" id="rr-hint">נשלח בדיוק מה שתכתבו, מתחת לכותרת ״תודה שנרשמתם״. אם התיבה ריקה, לא יישלח מייל.</p></div>` : '<p class="small muted">אין כתובת מייל בהרשמה הזו, ולכן לא יישלח מייל.</p>'}
    <div class="field"><label for="rr-note">הערה פרטית, רק לכם</label><textarea class="input" id="rr-note" name="note" rows="2" maxlength="300"></textarea></div>
    <p class="form-err" id="rr-err" role="alert" hidden></p>
    <button type="submit" class="btn block warnbtn" id="rr-go">${RR_QUIET}</button><button type="button" class="btn ghost block" data-act="closesheet">ביטול</button>
  </form>`;

