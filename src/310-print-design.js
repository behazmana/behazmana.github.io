/* ----- the photos on the page: the maker's choice, in the order chosen. The first is the main one. No design holds more than four ----- */
const FL_PICS = 4;
const flPool = m => [...new Set([m.portrait, ...(m.photos || [])].filter(Boolean))];
const flPics = m => { const pool = flPool(m); return (FL.pics ? FL.pics.filter(p => pool.includes(p)) : pool).slice(0, FL_PICS); };

/* ----- what is remembered on this device: the choices, the texts and the arrangement of each design and page size ----- */
const flStore = () => lsGet(FL_KEY, x => !!x && typeof x === 'object' && !Array.isArray(x), {});
function flLoad(id) {
  const o = flStore()[id] || {}, d = flFresh(), str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  if (FL_VARS.some(x => x[0] === o.v)) d.v = o.v;
  if (o.size === 'a5') d.size = 'a5';
  d.line = str(o.line, 60); if (['top', 'mid', 'bot'].includes(o.pos)) d.pos = o.pos;
  ['ph', 'cap', 'city', 'tel'].forEach(k => { if (typeof o[k] === 'boolean') d[k] = o[k]; });
  if (Array.isArray(o.pics)) d.pics = o.pics.filter(p => typeof p === 'string').slice(0, FL_PICS);
  if (o.txt) d.txt = { name: str(o.txt.name, 60), cta: str(o.txt.cta, 60), sub: str(o.txt.sub, 90) };
  Object.entries(o.lay && typeof o.lay === 'object' ? o.lay : {}).forEach(([key, els]) => {
    if (!/^[1-4]-a[45]$/.test(key) || !els || typeof els !== 'object') return;
    d.lay[key] = {};
    Object.entries(els).forEach(([k, e]) => { if (FL_NAMES[k] && e) d.lay[key][k] = { x: Number.isFinite(e.x) ? e.x : 0, y: Number.isFinite(e.y) ? e.y : 0, s: Number.isFinite(e.s) ? Math.min(1.8, Math.max(.5, e.s)) : 1, h: !!e.h && k !== 'qr' }; });
  });
  return d;
}
function flSave() {
  if (!FL.m) return;
  const all = flStore(); all[FL.m.id] = { v: FL.v, size: FL.size, line: FL.line, pos: FL.pos, ph: FL.ph, cap: FL.cap, city: FL.city, tel: FL.tel, txt: FL.txt, lay: FL.lay, pics: FL.pics }; lsSet(FL_KEY, all);
}
const flKey = () => `${FL.v}-${FL.size}`;
const flState = k => ({ x: 0, y: 0, s: 1, h: false, ...((FL.lay[flKey()] || {})[k] || {}) });
function flPut(k, st) {
  const L = FL.lay[flKey()] || (FL.lay[flKey()] = {});
  if (!st.x && !st.y && st.s === 1 && !st.h) delete L[k]; else L[k] = { x: Math.round(st.x * 10) / 10, y: Math.round(st.y * 10) / 10, s: Math.round(st.s * 100) / 100, h: !!st.h };
  if (!Object.keys(L).length) delete FL.lay[flKey()];
}

/* ----- the four designs. The personal line is part of the page's flow, so it always has its own room ----- */
function flyerPage(m, v) {
  const url = makerLink(m.id), all = FL.ph ? flPics(m) : [], face = all[0] || '', works = all.slice(1);
  const shownName = FL.txt.name.trim() || m.name, u = p => esc(photoURL(p)), el = k => `data-el="${k}"`;
  const name = (base, tag = true) => `<div class="f-nm"${tag ? ' ' + el('name') : ''} style="--fs:${flSize(shownName, base)}px">${esc(shownName)}</div>`;
  const whereText = `${esc(craftsLine(m))}${m.city && FL.city ? ` · ${esc(m.city)}` : ''}${m.phone && FL.tel ? ` · <span dir="ltr" style="white-space:nowrap">${esc(m.phone)}</span>` : ''}`;
  const where = (tag = true, style = '') => `<div class="f-wh"${tag ? ' ' + el('where') : ''}${style ? ` style="${style}"` : ''}>${whereText}</div>`;
  const qr = `<div class="f-qr" ${el('qr')}>${qrSvg(url)}</div>`;
  const cta = FL.cap ? `<div class="f-ctx" ${el('cta')}><div class="f-cta">${esc(FL.txt.cta.trim() || FL_CTA)}</div><div class="f-sub">${esc(FL.txt.sub.trim() || FL_SUB)}</div></div>` : '';
  const bot = `<div class="f-bot">${qr}<div>${cta}</div></div>`;
//@@live
  const host = esc(location.host + location.pathname.replace(/\/$/, ''));
//@@beta
  const host = esc('behazmana.github.io');
//@@end
  const ln = String(FL.line || '').trim(), line = at => ln && FL.pos === at ? `<div class="f-line p-${at}${Array.from(ln).length > 28 ? ' s' : ''}" ${el('line')}>${esc(ln)}</div>` : '';
  if (v === '2') return `<div class="fl-page v2">${line('top')}<div class="f-big" ${el('photo')}>${face ? `<img class="f-photo" src="${u(face)}" alt="">` : `<div class="f-init">${esc(Array.from(shownName)[0] || '')}</div>`}<img class="f-st" ${el('mark')} src="{{UP}}logo/mark-slip.svg" alt=""></div>
    <div class="f-card" ${el('card')}>${name(150, false)}${where(false)}</div>${line('mid')}${bot}${line('bot')}<div class="f-ft" ${el('host')}>${host}</div></div>`;
  if (v === '3') return `<div class="fl-page v3"><img class="f-lg" ${el('logo')} src="{{UP}}logo/logo-primary-olive.svg" alt="בהזמנה">${line('top')}
    <div>${name(270)}${where()}</div>${line('mid')}
    <div>${bot}<div class="f-ft" ${el('host')}>${host}</div></div>${line('bot')}</div>`;
  if (v === '4') { const imgs = all; return `<div class="fl-page v4">${line('top')}${imgs.length ? `<div class="f-mos n${imgs.length}" ${el('photo')}>${imgs.map(p => `<img src="${u(p)}" alt="">`).join('')}</div>` : ''}
    <div class="f-info">${line('mid')}<div>${name(130)}${where()}</div>${bot}${line('bot')}<div class="f-ft"><span ${el('host')}>${host}</span><img ${el('logo')} src="{{UP}}logo/logo-wordmark-olive.svg" alt="בהזמנה"></div></div></div>`; }
  return `<div class="fl-page v1"><div class="f-top"><img ${el('logo')} src="{{UP}}logo/logo-primary-olive.svg" alt="בהזמנה"></div>${line('top')}
    <div class="f-hero">${face ? `<div class="f-ph" ${el('photo')}><img src="${u(face)}" alt=""></div>` : ''}<div class="f-tx">${name(face ? 118 : 160)}${where(true, 'margin-top:12px')}</div></div>${line('mid')}
    ${works.length ? `<div class="f-works" ${el('works')}>${works.slice(0, 3).map(p => `<img src="${u(p)}" alt="">`).join('')}</div>` : ''}
    ${bot}${line('bot')}<div class="f-ft" ${el('host')} style="color:#4b4f40">${host}</div></div>`;
}

/* ----- geometry, all in page units (794 x 1122) ----- */
const flBox = () => document.getElementById('flyer');
const flPageEl = () => { const b = flBox(); return b && b.querySelector('.fl-page'); };
const flEls = () => { const pg = flPageEl(); return pg ? [...pg.querySelectorAll('[data-el]')] : []; };
const flEl = k => flEls().find(e => e.dataset.el === k) || null;
function flRect(e, pg) { const p = pg.getBoundingClientRect(), z = p.width / FL_PW || 1, r = e.getBoundingClientRect(); return { x: (r.left - p.left) / z, y: (r.top - p.top) / z, w: r.width / z, h: r.height / z }; }
const flHits = (a, b, t = 1) => a.x < b.x + b.w - t && b.x < a.x + a.w - t && a.y < b.y + b.h - t && b.y < a.y + a.h - t;
/* keeps a part inside the printable area (a part that bleeds to the edge by design may stay there) */
function flClamp(k, st) {
  const B = FL.base[k]; if (!B) return { ...st };
  const x0 = Math.min(FL_SAFE, B.x), y0 = Math.min(FL_SAFE, B.y), x1 = Math.max(FL_PW - FL_SAFE, B.x + B.w), y1 = Math.max(FL_PH - FL_SAFE, B.y + B.h), [lo, hi] = flRange(k);
  const s = Math.max(lo, Math.min(st.s, hi, Math.max(1, Math.min((x1 - x0) / B.w, (y1 - y0) / B.h)))), w = B.w * s, h = B.h * s;
  const mid = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));
  return { ...st, s, x: mid(B.x + B.w / 2 + st.x, x0 + w / 2, x1 - w / 2) - (B.x + B.w / 2), y: mid(B.y + B.h / 2 + st.y, y0 + h / 2, y1 - h / 2) - (B.y + B.h / 2) };
}
const flAt = (k, st) => { const B = FL.base[k], w = B.w * st.s, h = B.h * st.s; return { x: B.x + B.w / 2 + st.x - w / 2, y: B.y + B.h / 2 + st.y - h / 2, w, h }; };
/* the code (with the white quiet zone around it) may never be covered: nothing moves onto it, and it never moves onto anything */
function flObstacles(k) {
  const keys = k === 'qr' ? Object.keys(FL.base).filter(o => o !== 'qr') : FL.base.qr ? ['qr'] : [];
  return keys.filter(o => FL.cur[o] && !FL.cur[o].h).map(o => flAt(o, FL.cur[o]));
}
const flFree = (k, st, obs) => { const r = flAt(k, st); return !obs.some(o => flHits(r, o)); };
/* the nearest free place to where the finger asks for: the part slides along the code instead of going over it. null: there is none */
function flResolve(k, want, prev) {
  const obs = flObstacles(k), w1 = flClamp(k, want); if (flFree(k, w1, obs)) return w1;
  const B = FL.base[k], w = B.w * w1.s, h = B.h * w1.s, cx = B.x + B.w / 2, cy = B.y + B.h / 2;
  const xs = [w1.x], ys = [w1.y]; if (prev) { xs.push(prev.x); ys.push(prev.y); }
  obs.forEach(o => { xs.push(o.x - w / 2 - cx, o.x + o.w + w / 2 - cx); ys.push(o.y - h / 2 - cy, o.y + o.h + h / 2 - cy); });
  let best = null, bd = Infinity;
  xs.forEach(x => ys.forEach(y => { const c = flClamp(k, { ...w1, x, y }), d = Math.hypot(c.x - w1.x, c.y - w1.y); if (d < bd && flFree(k, c, obs)) { best = c; bd = d; } }));
  return best;
}
function flStyle(k) {
  const e = flEl(k), c = FL.cur[k]; if (!e || !c) return;
  e.style.translate = c.x || c.y ? `${c.x}px ${c.y}px` : ''; e.style.scale = c.s !== 1 ? String(c.s) : ''; e.style.visibility = c.h ? 'hidden' : '';
  if (k !== 'qr' && k !== 'photo' && k !== 'works' && k !== 'mark') e.style.zIndex = c.x || c.y || c.s !== 1 ? '3' : '';   /* words and the logo, once moved, lie above the pictures */
}
const flCovering = () => { const q = FL.base.qr && FL.cur.qr; if (!q) return []; const Q = flAt('qr', FL.cur.qr); return Object.keys(FL.cur).filter(k => k !== 'qr' && !FL.cur[k].h && flHits(flAt(k, FL.cur[k]), Q, 2)); };
/* when the page is too full (a long name, a long line) the big letters, the photo and the code step down a little */
function flFitText(pg) {
  const over = () => {
    const flow = [...pg.children].filter(e => getComputedStyle(e).position !== 'absolute'), last = flow[flow.length - 1]; if (!last) return false;
    const limit = FL_PH - parseFloat(getComputedStyle(pg).paddingBottom), r = flRect(last, pg), info = pg.querySelector('.f-info');
    return r.y + r.h + (parseFloat(getComputedStyle(last).marginBottom) || 0) > limit + 1 || (!!info && info.scrollHeight > info.clientHeight + 1);
  };
  let k = 1; const set = () => { pg.style.setProperty('--k', k.toFixed(2)); pg.style.setProperty('--kq', Math.max(.84, k).toFixed(2)); };
  set(); while (k > .56 && over()) { k -= .04; set(); }
}
function flLayout() {
  const box = flBox(), pg = flPageEl(); if (!box || !pg || !box.classList.contains('show') || !pg.getBoundingClientRect().width) return;
  const els = flEls();
  els.forEach(e => { e.style.translate = ''; e.style.scale = ''; e.style.visibility = ''; if (e.dataset.el !== 'qr') e.style.zIndex = ''; });
  flFitText(pg);
  FL.base = {}; FL.cur = {};
  els.forEach(e => { FL.base[e.dataset.el] = flRect(e, pg); });
  els.forEach(e => { const k = e.dataset.el; FL.cur[k] = flClamp(k, flState(k)); flStyle(k); });
  flCovering().forEach(k => { const free = flResolve(k, FL.cur[k]); FL.cur[k] = free || flClamp(k, { x: 0, y: 0, s: 1, h: false }); flStyle(k); });
  if (flCovering().length) { ['qr', ...flCovering()].forEach(k => { FL.cur[k] = flClamp(k, { x: 0, y: 0, s: 1, h: false }); flStyle(k); }); }
  FL.cover = flCovering(); flOverlay();
}
let FL_RAF = 0;
const flLater = () => { cancelAnimationFrame(FL_RAF); FL_RAF = requestAnimationFrame(flLayout); };
function flFit() {
  const box = flBox(), st = box && box.querySelector('.fe-stage'); if (!st || !box.classList.contains('show')) return;
  const cs = getComputedStyle(st), hint = box.querySelector('.fe-hint');
  const w = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (hint && hint.offsetHeight ? hint.offsetHeight + 4 : 0);
  box.style.setProperty('--z', String(Math.max(.1, Math.min(1, w / FL_PW, h / FL_PH)).toFixed(4)));
  flOverlay();
}
function flOverlay(guides) {
  const box = flBox(), ov = box && box.querySelector('.fe-ov'), pg = flPageEl(); if (!ov || !pg) return;
  const z = pg.getBoundingClientRect().width / FL_PW, px = r => `left:${r.x * z}px;top:${r.y * z}px;width:${r.w * z}px;height:${r.h * z}px`;
  let html = '';
  (guides || []).forEach(g => { html += g[0] === 'x' ? `<i class="fe-guide gx" style="left:${g[1] * z}px"></i>` : `<i class="fe-guide gy" style="top:${g[1] * z}px"></i>`; });
  if (FL.cover.length && FL.cur.qr) html += `<div class="fe-box bad" style="${px(flAt('qr', FL.cur.qr))}"></div>`;
  if (FL.sel && FL.cur[FL.sel] && !FL.cur[FL.sel].h) html += `<div class="fe-box sel" style="${px(flAt(FL.sel, FL.cur[FL.sel]))}"><span class="fe-handle" aria-hidden="true"></span></div>`;
  ov.innerHTML = html; flHint();
}
function flHint() {
  const h = flBox() && flBox().querySelector('.fe-hint'); if (!h) return;
  const warn = FL.cover.length ? `משהו מכסה את הקוד: ${FL.cover.map(k => FL_NAMES[k]).join(', ')}. הזיזו הצידה או אפסו את הסידור.` : FL.note;
  const text = warn || (FL.sel ? 'גוררים כדי להזיז. העיגול משנה גודל.' : 'נוגעים בכל חלק בדף כדי להזיז או לשנות.');
  if (h.textContent !== text) h.textContent = text;
  h.classList.toggle('warn', !!warn);
}
let FL_NOTE_T = 0;
function flNote(t) { FL.note = t; flHint(); clearTimeout(FL_NOTE_T); FL_NOTE_T = setTimeout(() => { FL.note = ''; flHint(); }, 3500); }

/* ----- the controls ----- */
const flChip = (act, v, l, on, extra = '') => `<button type="button" class="fl-chip" data-act="${act}" data-v="${v}"${on == null ? '' : ` aria-pressed="${on}"`} ${extra}>${l}</button>`;
const flGroup = (label, body, cls = 'fl-row') => `<div class="fl-grp"><span class="fl-lbl">${label}</span><div class="${cls}" role="group" aria-label="${label}">${body}</div></div>`;
const flField = (id, label, value, ph, max) => `<div class="fl-grp"><label class="fl-lbl" for="${id}">${label}</label><input class="fl-in" id="${id}" maxlength="${max}" autocomplete="off" enterkeyhint="done" placeholder="${esc(ph)}" value="${esc(value)}"></div>`;
const flPosRow = () => flGroup('מקום השורה בדף', [['top', 'למעלה'], ['mid', 'באמצע'], ['bot', 'למטה']].map(([k, l]) => flChip('flpos', k, l, FL.pos === k)).join(''));
const flLineField = () => flField('fl-line', 'השורה שלכם על הדף', FL.line, 'למשל: עבודת יד, בהזמנה אישית', 60);
function flEditor(what) {
  if (what === 'line') return flLineField() + flPosRow();
  if (what === 'name') return flField('fl-name', 'שם על הדף', FL.txt.name, FL.m.name, 60);
  return flField('fl-cta', 'כותרת ליד הקוד', FL.txt.cta, FL_CTA, 60) + flField('fl-sub', 'משפט קטן מתחתיה', FL.txt.sub, FL_SUB, 90);
}
/* the bar at the foot of the editor: an icon and a short word, as in page design apps */
const FL_TOOLS = [['design', 'עיצוב', 'layout'], ['pics', 'תמונות', 'image'], ['text', 'טקסט', 'text'], ['parts', 'מה בדף', 'layers'], ['size', 'גודל', 'paper']];
const flTool = (act, v, icon, label, extra = '') => `<button type="button" class="fl-tool" data-act="${act}" data-v="${v}" ${extra}>${svg(UI[icon])}<span>${label}</span></button>`;
function flPicsBody() {
  const pool = flPool(FL.m); if (!pool.length) return '<p class="fl-tip">עוד אין תמונות בפרופיל. מוסיפים אותן בעריכת הפרופיל.</p>';
  const on = FL.ph ? flPics(FL.m) : [];
  const say = FL.v === '3' ? 'בעיצוב הכחול אין תמונות.' : FL.v === '2' ? 'בעיצוב הזה מופיעה התמונה שמספרה 1.' : 'התמונה שמספרה 1 היא הגדולה.';
  return `<p class="fl-tip">בחרו עד ${FL_PICS} תמונות (${on.length} מתוך ${FL_PICS}). ${say}</p><div class="fl-pics" role="group" aria-label="תמונות בדף">${pool.map((p, i) => { const n = on.indexOf(p) + 1;
    return `<button type="button" class="fl-pic" data-act="flpic" data-v="${i}" aria-pressed="${!!n}" aria-label="תמונה ${i + 1}"><img src="${esc(photoURL(p))}" alt="" loading="lazy">${n ? `<b aria-hidden="true">${n}</b>` : ''}</button>`; }).join('')}</div>`;
}
function flTabBody() {
  const m = FL.m, has = !!(m.portrait || (m.photos || []).length), vars = has ? FL_VARS : FL_VARS.filter(x => x[0] === '3');
  if (FL.tab === 'text') return flLineField() + flPosRow() + flEditor('name') + (FL.cap ? flEditor('cta') : '') + '<p class="fl-tip">שדה ריק חוזר לנוסח הרגיל.</p>';
  if (FL.tab === 'pics') return flPicsBody();
  if (FL.tab === 'size') return flGroup('גודל הדף', [['a4', 'A4 לתלייה'], ['a5', 'A5 לשולחן']].map(([k, l]) => flChip('flsize', k, l, FL.size === k)).join(''))
    + '<p class="fl-tip">לפני ההדפסה כדאי לבדוק את הקוד עם הטלפון. נייר מט, בלי ברק, נסרק הכי טוב.</p>';
  if (FL.tab === 'parts') {
    const opts = [['ph', 'תמונות', has], ['cap', 'כיתוב לסריקה', true], ['city', 'עיר', !!m.city], ['tel', 'טלפון', !!m.phone]].filter(x => x[2]);
    const parts = flEls().map(e => e.dataset.el).filter(k => k !== 'qr' && k !== 'cta');
    const moved = !!FL.lay[flKey()];
    return flGroup('מה להציג בדף', opts.map(([k, l]) => flChip('flopt', k, l, !!FL[k], 'data-tog')).join(''))
      + flGroup('חלקים בדף', parts.map(k => flChip('flshow', k, FL_NAMES[k], !flState(k).h, 'data-tog')).join(''))
      + `<div class="fl-row">${flChip('flreset', '1', 'חזרה לסידור המקורי', null, moved ? '' : 'disabled')}</div>`;
  }
  return flGroup('עיצוב', vars.map(([k, l]) => flChip('flvar', k, `<i class="fl-mini d${k}" aria-hidden="true"></i><span>${l}</span>`, FL.v === k)).join(''), 'fl-designs');
}
function flPanel(keepScroll) {
  const box = flBox(), p = box && box.querySelector('.fe-panel'); if (!p) return;
  const old = p.querySelector('.fe-body'), top = keepScroll && old ? old.scrollTop : 0, a = document.activeElement, had = a && p.contains(a) ? [a.dataset.act, a.dataset.v, a.id] : null;
  if (FL.sel) {
    const k = FL.sel, st = FL.cur[k] || flState(k), edit = FL_EDITS[k], [lo, hi] = flRange(k);
    const tools = flTool('flscale', '-1', 'minus', 'הקטנה', st.s <= lo + .001 ? 'disabled' : '') + flTool('flscale', '1', 'plus', 'הגדלה', st.s >= hi - .001 ? 'disabled' : '')
      + (edit && !FL.edit ? flTool('fledit', '1', 'pencil', 'עריכה') : '') + (k === 'qr' ? '' : flTool('flhide', k, 'eyeoff', 'הסתרה')) + flTool('flback', k, 'undo', 'איפוס') + flTool('fldone', '1', 'tick', 'סיום', 'data-primary');
    p.innerHTML = `<div class="fe-body"><p class="fe-selname">${FL_NAMES[k]}</p>${edit && FL.edit ? flEditor(edit) : ''}${k === 'qr' ? '<p class="fl-tip">את הקוד אי אפשר להסתיר או לכסות, כדי שתמיד אפשר יהיה לסרוק.</p>' : ''}</div>
      <div class="fe-tabs" role="toolbar" aria-label="${FL_NAMES[k]}">${tools}</div>`;
  } else {
    p.innerHTML = `<div class="fe-body" id="fl-tp" role="tabpanel" aria-labelledby="flt-${FL.tab}">${flTabBody()}</div>
      <div class="fe-tabs" role="tablist" aria-label="עריכת הדף">${FL_TOOLS.map(([k, l, i]) => `<button type="button" role="tab" class="fl-tab" id="flt-${k}" aria-selected="${FL.tab === k}" aria-controls="fl-tp" data-act="fltab" data-v="${k}">${svg(UI[i])}<span>${l}</span></button>`).join('')}</div>`;
  }
  const body = p.querySelector('.fe-body'); if (body) body.scrollTop = top;
  if (had) { const el = had[2] ? p.querySelector('#' + had[2]) : p.querySelector(`[data-act="${had[0]}"][data-v="${had[1]}"]`); if (el && !el.disabled) el.focus({ preventScroll: true }); }
}
function flSelect(k) {
  if (k === FL.sel) return;
  FL.sel = k && FL.cur[k] && !FL.cur[k].h ? k : ''; FL.edit = false; FL.note = '';
  flPanel(); flFit();
}
/* builds the page again (after a choice or while typing), then lays it out */
function flRefresh() {
  const box = flBox(), fit = box && box.querySelector('.fe-fit'); if (!fit || !FL.m) return;
  const old = fit.querySelector('.fl-page'); if (old) old.outerHTML = flyerPage(FL.m, FL.v); else fit.insertAdjacentHTML('afterbegin', flyerPage(FL.m, FL.v));
  flEls().forEach(e => { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', `בחירת ${FL_NAMES[e.dataset.el]}`); });
  flPageEl().querySelectorAll('img').forEach(i => { if (!i.complete) i.addEventListener('load', flLater, { once: true }); });
  flLayout();
}
function drawFlyer() {
  const box = flBox(), m = FL.m; if (!box || !m) return;
  const has = !!(m.portrait || (m.photos || []).length); if (!has) FL.v = '3';
  flRefresh(); if (FL.sel && !FL.cur[FL.sel]) FL.sel = '';
  flPanel(true); flFit();
}
function flInput(t) {
  if (t.id === 'fl-line') { FL.line = t.value; if (flState('line').h) flPut('line', { ...flState('line'), h: false }); }
  else if (t.id === 'fl-name') FL.txt.name = t.value; else if (t.id === 'fl-cta') FL.txt.cta = t.value; else if (t.id === 'fl-sub') FL.txt.sub = t.value; else return;
  flRefresh(); flSave();
}
function flScale(k, s) {
  if (!FL.cur[k]) return false;
  const cur = FL.cur[k], want = flClamp(k, { ...cur, s }), next = flResolve(k, want, cur);
  if (!next || Math.hypot(next.x - want.x, next.y - want.y) > 160) { flNote('אין מקום להגדיל כאן בלי לכסות את הקוד.'); return false; }
  if (s > cur.s && next.s <= cur.s + .001) { flNote('זה הגודל הכי גדול שנכנס בדף.'); return false; }
  FL.cur[k] = next; flPut(k, next); flStyle(k); FL.cover = flCovering(); flOverlay(); return true;
}

/* ----- fingers and mouse: tap to choose, drag to move (with gentle snapping to the centre and to the original place), pinch or the round handle to resize ----- */
function flPick(cx, cy) {
  const pg = flPageEl(), z = pg.getBoundingClientRect().width / FL_PW, p = pg.getBoundingClientRect(), x = (cx - p.left) / z, y = (cy - p.top) / z, near = 14 / z;
  let best = null;
  Object.keys(FL.cur).forEach(k => {
    if (FL.cur[k].h) return;
    const r = flAt(k, FL.cur[k]), dx = Math.max(r.x - x, 0, x - r.x - r.w), dy = Math.max(r.y - y, 0, y - r.y - r.h), d = Math.hypot(dx, dy); if (d > near) return;
    const score = [d, r.w * r.h]; if (!best || score[0] < best.s[0] - .5 || (Math.abs(score[0] - best.s[0]) <= .5 && score[1] < best.s[1])) best = { k, s: score };
  });
  return best ? best.k : '';
}
function flSnap(k, st, z) {
  const B = FL.base[k], t = 7 / z, guides = [], out = { ...st };
  [['x', FL_PW / 2, B.x + B.w / 2], ['y', FL_PH / 2, B.y + B.h / 2]].forEach(([a, middle, home]) => {
    const c = home + st[a], to = [middle, home].find(g => Math.abs(c - g) <= t);
    if (to !== undefined) { out[a] = to - home; guides.push([a, to]); }
  });
  return { st: out, guides };
}
const FLP = { pts: new Map(), g: null };
function flDown(e) {
  const stage = e.target.closest && e.target.closest('#flyer .fe-stage'); if (!stage || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault();
  const a = document.activeElement; if (a && a.classList.contains('fl-in')) a.blur();
  FLP.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { stage.setPointerCapture(e.pointerId); } catch (x) { /* a synthetic pointer */ }
  if (FLP.pts.size === 2 && FL.sel) {   /* two fingers on a chosen part resize it */
    const [p, q] = [...FLP.pts.values()]; FLP.g = { type: 'pinch', k: FL.sel, d: Math.hypot(p.x - q.x, p.y - q.y) || 1, s: FL.cur[FL.sel].s }; return;
  }
  if (FLP.pts.size > 1) return;
  if (e.target.closest('.fe-handle') && FL.sel) {
    const r = stage.querySelector('.fe-box.sel').getBoundingClientRect(), c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    FLP.g = { type: 'size', k: FL.sel, c, d: Math.hypot(e.clientX - c.x, e.clientY - c.y) || 1, s: FL.cur[FL.sel].s, id: e.pointerId }; return;
  }
  let k = flPick(e.clientX, e.clientY);
  /* a chosen part stays in the finger even when it was laid over something smaller. The large photo is the exception: what lies on it can still be chosen */
  if (FL.sel && k !== FL.sel && (FL.sel !== 'photo' || !k)) { const sb = stage.querySelector('.fe-box.sel'), mine = flEl(FL.sel), other = k && flEl(k); if (sb && !(mine && other && mine.contains(other))) { const r = sb.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) k = FL.sel; } }
  flSelect(k); if (!FL.sel) { FLP.g = null; return; }
  FLP.g = { type: 'move', k: FL.sel, x: e.clientX, y: e.clientY, from: { ...FL.cur[FL.sel] }, moved: false, id: e.pointerId };
}
function flMove(e) {
  if (!FLP.pts.has(e.pointerId)) return;
  FLP.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const g = FLP.g, pg = flPageEl(); if (!g || !pg || !FL.cur[g.k]) return;
  e.preventDefault();
  if (g.type === 'pinch') { if (FLP.pts.size < 2) return; const [p, q] = [...FLP.pts.values()]; flScale(g.k, g.s * Math.hypot(p.x - q.x, p.y - q.y) / g.d); return; }
  if (g.id !== e.pointerId) return;
  if (g.type === 'size') { flScale(g.k, g.s * Math.hypot(e.clientX - g.c.x, e.clientY - g.c.y) / g.d); return; }
  if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
  g.moved = true;
  const z = pg.getBoundingClientRect().width / FL_PW, want = { ...g.from, x: g.from.x + (e.clientX - g.x) / z, y: g.from.y + (e.clientY - g.y) / z };
  const snap = flSnap(g.k, flClamp(g.k, want), z), next = flResolve(g.k, snap.st, FL.cur[g.k]) || FL.cur[g.k];
  const bumped = Math.hypot(next.x - snap.st.x, next.y - snap.st.y) > 1;
  FL.cur[g.k] = next; flPut(g.k, next); flStyle(g.k); FL.cover = flCovering(); flOverlay(bumped ? [] : snap.guides);
  const note = bumped ? 'הקוד נשאר פנוי, כדי שאפשר יהיה לסרוק.' : ''; if (note !== FL.note) { FL.note = note; flHint(); }
}
function flUp(e) {
  if (!FLP.pts.delete(e.pointerId)) return;
  const g = FLP.g; if (!g) return;
  if (g.type !== 'pinch' || FLP.pts.size < 2) { FLP.g = null; FL.note = ''; flSave(); flOverlay(); if (g.type !== 'move' || g.moved) flPanel(true); }
}
document.addEventListener('pointerdown', flDown);
document.addEventListener('pointermove', flMove, { passive: false });
document.addEventListener('pointerup', flUp);
document.addEventListener('pointercancel', flUp);
/* keyboard: Tab reaches every part; arrows move it, plus and minus resize, Escape lets go and then closes */
document.addEventListener('focusin', e => { const t = e.target; if (t.closest && t.closest('#flyer .fl-page') && t.dataset.el && t.matches(':focus-visible')) flSelect(t.dataset.el); });
document.addEventListener('keydown', e => {
  const box = flBox(); if (!box || !box.classList.contains('show')) return;
  const typing = e.target.classList && e.target.classList.contains('fl-in');
  if (e.key === 'Escape') { e.preventDefault(); if (typing) e.target.blur(); else if (FL.sel) flSelect(''); else ACT.flclose(); return; }
  if (typing) { if (e.key === 'Enter') e.target.blur(); return; }
  if (e.target.dataset && e.target.dataset.el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flSelect(e.target.dataset.el); return; }
  const k = FL.sel; if (!k || !FL.cur[k]) return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { e.preventDefault(); const n = e.shiftKey ? 20 : 3, next = flResolve(k, { ...FL.cur[k], x: FL.cur[k].x + d[0] * n, y: FL.cur[k].y + d[1] * n }, FL.cur[k]); if (next) { FL.cur[k] = next; flPut(k, next); flStyle(k); FL.cover = flCovering(); flOverlay(); flSave(); } }
  else if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); if (flScale(k, FL.cur[k].s + (e.key === '-' ? -.08 : .08))) flSave(); }
});
/* the phone keyboard covers the bottom of the screen: the editor shrinks to what is visible, so the sign stays in view while typing */
function flViewport() {
  const b = flBox(); if (!b || !b.classList.contains('show')) return;
  const vv = window.visualViewport;
  if (vv && vv.scale === 1) { b.style.height = vv.height + 'px'; b.style.top = vv.offsetTop + 'px'; } else { b.style.height = ''; b.style.top = ''; }
  const a = document.activeElement, typing = !!(a && a.classList.contains('fl-in'));
  b.classList.toggle('fe-kb', typing && b.offsetHeight < 520);
  flFit(); if (typing) a.scrollIntoView({ block: 'nearest' });
}
if (window.visualViewport) { window.visualViewport.addEventListener('resize', flViewport); window.visualViewport.addEventListener('scroll', flViewport); }
window.addEventListener('afterprint', () => { document.documentElement.classList.remove('fl-printing'); document.documentElement.classList.remove('fl-a5'); });
window.addEventListener('resize', flViewport);
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (FL.m) flLater(); });
let FL_RO = null;
function showFlyer(m) {
  if (!document.getElementById('flyer-css')) { const st = document.createElement('style'); st.id = 'flyer-css'; st.textContent = FLYER_CSS; document.head.appendChild(st); }
  let box = document.getElementById('flyer'); if (!box) { box = document.createElement('div'); box.id = 'flyer'; document.body.appendChild(box); }
  Object.assign(FL, flLoad(m.id), { m, tab: 'design', sel: '', edit: false, base: {}, cur: {}, cover: [], note: '' });
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'הדף להדפסה');
  box.innerHTML = `<header class="fe-top"><button type="button" class="fl-x" data-act="flclose" aria-label="סגירה">${svg(UI.close)}</button><h2 class="fl-title">הדף להדפסה</h2><button type="button" class="btn fl-go" data-act="flprint" aria-label="הדפסה או שמירה כ־PDF">${svg(UI.print)}<span>הדפסה / PDF</span></button></header>
    <div class="fe-stage"><div class="fe-fit"><div class="fe-ov" aria-hidden="true"></div></div><p class="fe-hint" role="status" aria-live="polite"></p></div><div class="fe-panel"></div>`;
  closeSheet(true); box.classList.add('show'); flViewport(); drawFlyer();
  if (FL_RO) FL_RO.disconnect(); if (window.ResizeObserver) { FL_RO = new ResizeObserver(() => flFit()); FL_RO.observe(box.querySelector('.fe-stage')); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(flLater);
  box.querySelector('.fl-x').focus({ preventScroll: true });
}
function flClose() {
  const b = flBox(); if (b) { flSave(); b.classList.remove('show'); b.innerHTML = ''; b.style.height = ''; b.style.top = ''; }
  if (FL_RO) FL_RO.disconnect(); FL.sel = ''; FLP.pts.clear(); FLP.g = null;
  document.documentElement.classList.remove('fl-printing');
}
const qrTile = (act, id, icon, label, cls = '') => `<button type="button" class="btn ghost qr-tile${cls}" data-act="${act}" data-v="${esc(id)}">${svg(icon)}<span>${label}</span></button>`;
/* share the code (only where the phone has a share screen), copy the link, download the code: the same three on both sheets */
const qrActions = id => (navigator.share ? `<button type="button" class="shico" data-act="qrsend" data-v="${esc(id)}" aria-label="שיתוף ה־QR">${svg(UI.share)}</button>` : '') + qrTile('sharecopy', id, UI.copy, 'העתקת הקישור') + qrTile('shareqr', id, UI.download, 'הורדת ה־QR');
const qrBlock = (url, label) => `<div class="qr-box">${qrSvg(url)}</div><input class="input" id="share-url" readonly dir="ltr" value="${esc(url)}" aria-label="${label}" hidden>`;
const reviewKitSheet = m => { const url = makerLink(m.id);
  return `<div class="sheet-body qr-sheet"><div><h2 class="sec-title">קוד לשיתוף</h2><p class="small" style="margin-top:2px">מי שסורק מגיע לדף שלכם באתר, ויכול לכתוב בקשה או ביקורת.</p></div>
    ${qrBlock(url, 'הקישור לדף שלכם')}
    <div class="qr-acts">${qrActions(m.id)}${qrTile('rvflyer', m.id, UI.print, 'יצירת הדף להדפסה', ' go')}</div>
    <p class="small muted qr-note">הדף להדפסה: לשולחן באירוע או בפסטיבל, עם השם, תמונות מהעבודות וקוד QR. מדפיסים או שומרים כ־PDF.</p></div>`; };
/* the name the person wrote (my_name) wins. Google writes its own full_name again at every sign-in, so the person's choice is kept under a key of its own */
const myName = () => { const m = AD.session && AD.session.user && AD.session.user.user_metadata || {}; return cleanText(m.my_name || m.full_name || m.name || '', 60); };
const rvMyName = () => (myName() || cleanText(SI.name || '', 60)).split(' ')[0];
const reviewSheet = m => `<form class="sheet-body" data-form="review" data-v="${esc(m.id)}" novalidate>
    <div><h2 class="sec-title">ביקורת על ${esc(m.name)}</h2><p style="margin-top:6px">אם נהניתם, פרגנו. כמה מילים טובות חשובות מאוד ליוצר, שמשקיע בכל יצירה, והן עוזרות גם לקונים הבאים לבחור. ספרו בכנות איך היה.</p><p class="small muted" style="margin-top:4px">הביקורת תופיע בדף של היוצר מיד.</p></div>
    <fieldset class="field"><legend class="lbl">איך היה?</legend><div class="rv-pick-row">${['גרוע', 'לא משהו', 'בסדר', 'טוב', 'מעולה'].map((w, i) => `<label><input type="radio" name="stars" value="${i + 1}" aria-label="${i + 1} מתוך 5, ${w}"><svg viewBox="0 0 24 24" aria-hidden="true">${RV_STAR}</svg><span aria-hidden="true">${w}</span></label>`).join('')}</div></fieldset>
    <div class="field"><label for="rv-name">השם שלכם</label><input class="input" id="rv-name" name="name" maxlength="60" autocomplete="given-name" value="${esc(rvMyName())}"></div>
    <div class="field"><label for="rv-body">מה תרצו לספר</label><textarea class="input" id="rv-body" name="body" rows="4" maxlength="800"></textarea></div>
//@@live
    <div class="field" id="rv-ph"${RV_PH ? '' : ' hidden'}><span class="lbl">תמונות של מה שקיבלתם</span><span class="hint">עד ${RV_PH_MAX} תמונות, מהמצלמה או מהגלריה.</span>
//@@beta
    <div class="field" id="rv-ph"${RV_PH ? '' : ' hidden'}><span class="lbl">תמונות של מה שקיבלתם</span><span class="hint">עד ${RV_PH_MAX} תמונות מהגלריה.</span>
//@@end
      <div id="rv-phbox">${rvPhInner()}</div><p class="small" id="rv-phmsg" role="status"></p>
//@@live
      <input type="file" id="rv-cam" accept="image/*" capture="environment" hidden><input type="file" id="rv-gal" accept="image/*" multiple hidden></div>
//@@beta
      <input type="file" id="rv-gal" accept="image/*" multiple hidden></div>
//@@end
    <div class="hp" aria-hidden="true"><label for="rv-hp">אל תמלאו את השדה הזה</label><input id="rv-hp" name="hp_site" type="text" tabindex="-1" autocomplete="off"></div>
    <p class="form-err" id="rv-err" role="alert" hidden></p>
    <div class="row"><button type="button" class="btn ghost block" data-act="closesheet">ביטול</button><button type="submit" class="btn block">פרסום הביקורת</button></div></form>`;
/* anyone may write a review; only someone signed in may publish it (the database refuses anyone else: add-review-photos.sql). Whoever is not signed in
   is asked to when they press publish: the review waits on this phone (RVD), and goes out by itself once they are in, whether by code on this page,
   from Google, or from the link in the mail (RVW_KEY remembers the maker for an hour) */
const RVW_KEY = 'behazmana.wantsReview';
const rvWant = () => { const o = lsGet(RVW_KEY, x => !!x && typeof x.id === 'string', null); return o && Date.now() - o.at < 3600000 ? o.id : ''; };
const rvWantClear = () => { SI.rv = ''; try { localStorage.removeItem(RVW_KEY); } catch (e) { /* ignore */ } };
async function rvSigned() {
  if (AD.session) return true;
  if (!SB || PV !== 'admin') return false;
  try { const { data } = await SB.auth.getSession(); return !!(data && data.session); } catch (e) { return false; }   /* a saved session may still be loading */
}
function rvAskSignin(id) {
  Object.assign(SI, { rv: id, buyer: false, sent: 0, err: '', busy: false }); clearInterval(SI.t); SI.t = 0; lsSet(RVW_KEY, { id, at: Date.now() });
  openSheet(`<div class="sheet-body" id="si-body"><div><h2 class="sec-title">רק נשאר להירשם</h2><p style="margin-top:6px">כדי לפרסם את הביקורת צריך להירשם לאתר. מה שכתבתם נשמר, והביקורת תתפרסם מיד אחרי ההרשמה.</p></div>${googleHTML('me')}<div class="who"><button type="button" class="btn block" data-act="rvup">הרשמה</button><button type="button" class="btn ghost block" data-act="regback">כניסה</button></div></div>`, 'כניסה או הרשמה');
}
/* the review that waits: kept in memory for the code on this page, and in the phone's database for the way through Google or the mail. A day at most */
let RVD = null, RV_GO = '';
const RVD_MS = 86400000;
async function rvKeep(d) { RVD = d; const k = { ...d, photos: await Promise.all((d.photos || []).map(bare)) }; await draftDB('readwrite', s => s.put(k, 'review')); }
async function rvKept(id) {
  let d = RVD; if (!d) { d = await draftDB('readonly', s => s.get('review')); if (d) d = { ...d, photos: (d.photos || []).map(x => ({ blob: x.blob instanceof Blob ? x.blob : new Blob([x.blob], { type: 'image/jpeg' }) })) }; }
  if (!d) return null;
  if (!(Date.now() - d.at < RVD_MS)) { rvDrop(); return null; }
  return d.id === id ? d : null;
}
function rvDrop() { RVD = null; draftDB('readwrite', s => s.delete('review')); }
let RV_RES = 0;
function rvResume(id, n = 0) {
  if (!n) { rvWantClear(); clearWantsMe(); if (Date.now() - RV_RES < 3000) return; RV_RES = Date.now(); }
  if (!AD.session) { if (n < 30) setTimeout(() => rvResume(id, n + 1), 100); return; }
  RV_GO = id;
  if (cur().s === 'rmaker' && cur().id === id && REAL.list.some(x => x.id === id)) { ACT.rvwrite(id); return; }
  RV_AUTO = id; S.stack = [{ s: 'home' }, { s: 'rmaker', id }]; BH = 1; replaceH(location.pathname + location.search); render(true);
}
async function submitReview(f, id) {
  const fd = new FormData(f), name = String(fd.get('name') || '').trim(), stars = +fd.get('stars') || 0, body = String(fd.get('body') || '').trim(), err = f.querySelector('#rv-err');
  const bad = !stars ? ['', 'בחרו דירוג מ־1 עד 5.'] : null;
  if (bad) { err.textContent = bad[1]; err.hidden = false; const el = bad[0] && f.querySelector('#' + bad[0]); if (el) el.focus(); return; }
  if (fd.get('hp_site')) { closeSheet(true); toast('תודה. הביקורת עלתה'); return; }   /* a bot filled the hidden field: look like success, send nothing */
  const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
  if (!(await rvSigned())) {
    if (name && !SI.name) SI.name = name.slice(0, 60);
    await rvKeep({ id, at: Date.now(), name, stars, body, photos: RVF.map(x => ({ blob: x.blob })) });
    if (f.isConnected) closeSheetThen(() => rvAskSignin(id)); return;
  }
  const photos = [];
  if (RVF.length && RV_PH) {
    const label = btn.textContent;
    try {
      for (let i = 0; i < RVF.length; i++) {
        btn.textContent = `מעלים תמונה ${i + 1} מתוך ${RVF.length}`;
        if (!RVF[i].p) {
          const p = `v/${crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36)}.jpg`;
          const { error, path } = await uploadOne(RVB, p, RVF[i].blob);
          if (error) throw error;
          RVF[i].p = path;
        }
        photos.push(RVF[i].p);
      }
    } catch (e) { btn.textContent = label; btn.disabled = false; err.textContent = 'התמונות לא עלו. בדקו את החיבור ונסו שוב, או הסירו אותן ושלחו בלי.'; err.hidden = false; return; }
    btn.textContent = label;
  }
  const row = { maker_id: id, name: (name || 'לקוח').slice(0, 60), stars, body: body.slice(0, 800) };
  if (photos.length) row.photos = photos;
  const r = await dbq(s => s.from('reviews').insert(row));
  if (r.error) { err.textContent = friendly(r.error) || 'השליחה לא הצליחה. נסו שוב.'; err.hidden = false; btn.disabled = false; return; }
  delete RV[id]; closeSheet(true); toast('תודה. הביקורת עלתה'); rvPhReset(); rvDrop(); loadReviews(id);
}
async function loadAdminReviews() {
  const ask = cols => dbq(s => s.from('reviews').select(cols).eq('status', 'approved').order('created_at', { ascending: false }).limit(30));
  let r = await ask('id,maker_id,name,stars,body,created_at,photos,makers(name)');
  if (r.error) r = await ask('id,maker_id,name,stars,body,created_at,makers(name)');
  AD.rv = r.error || !Array.isArray(r.data) ? [] : r.data.map(x => Object.assign(x, { photos: rvPaths(x.photos) }));
  /* how many reviews each maker has in all (not only the 30 shown) */
  const c = await dbAll(s => s.from('reviews').select('maker_id').eq('status', 'approved').order('id'));
  AD.rvN = {}; (c.error || !Array.isArray(c.data) ? [] : c.data).forEach(x => { AD.rvN[x.maker_id] = (AD.rvN[x.maker_id] || 0) + 1; });
}
/* when a review was written: date, hour, and how long ago */
const rvWhen = s => {
  const d = new Date(s); if (isNaN(d)) return '';
  const m = Math.max(0, Math.floor((Date.now() - d) / 60000)), h = Math.floor(m / 60), dd = Math.floor(h / 24);
  const ago = m < 1 ? 'הרגע' : m < 60 ? (m === 1 ? 'לפני דקה' : `לפני ${m} דקות`) : h < 24 ? (h === 1 ? 'לפני שעה' : h === 2 ? 'לפני שעתיים' : `לפני ${h} שעות`) : dd === 1 ? 'לפני יום' : dd === 2 ? 'לפני יומיים' : `לפני ${dd} ימים`;
  return `${d.toLocaleDateString('he-IL')} בשעה ${d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} (${ago})`;
};
const rvCount = n => n === 1 ? 'ביקורת אחת ליוצר הזה' : `${n} ביקורות ליוצר הזה`;
/* sharing one maker: a link to the profile, and a QR code made in the browser */
const MK_RE = /^#(maker|review)=([0-9a-fA-F-]{36})$/;
let RV_AUTO = '';
let PHOTO_LINK = '';
const photoUrl = () => { const m = /^#photo=([A-Za-z0-9_./-]+)$/.exec(location.hash); return m && okPath(m[1]) ? m[1] : ''; };
function openPhotoLink() {
  if (!PHOTO_LINK || !REAL.loaded || cur().s !== 'shop') return;
  const path = PHOTO_LINK; PHOTO_LINK = '';
  Object.assign(FEED, { crafts: [], ws: false, area: '', q: '' });
  const i = discItems().findIndex(x => x.k === 'p' && x.p === path);
  if (i < 0) { toast('התמונה כבר לא באתר'); return; }
  FEED.shown = Math.max(FEED.shown, i + 1); render();
  setTimeout(() => { const t = document.getElementById('dt-' + i); if (t) { t.scrollIntoView({ block: 'center' }); dpOpen(i); } }, 60);
}
const mkUrl = () => { const m = MK_RE.exec(location.hash); if (m && m[1] === 'review') RV_AUTO = m[2]; return m ? m[2] : ''; };
//@@live
const reviewLink = id => `${location.origin}${location.pathname}#review=${id}`;
const makerLink = id => `${location.origin}${location.pathname}#maker=${id}`;
const inviteLink = () => `${location.origin}${location.pathname}#join`;
//@@beta
const reviewLink = id => `${window.__bzBeta.live}#review=${id}`;
const makerLink = id => `${window.__bzBeta.live}#maker=${id}`;
const inviteLink = () => `${window.__bzBeta.live}#join`;
//@@end
const INVITE_MSG = 'מצאתי את בהזמנה: אנשים כותבים באתר מה הם מחפשים, והבקשות מגיעות ליוצרים מתאימים. אפשר להצטרף כיוצרים כאן:';
const inviteText = () => INVITE_MSG + String.fromCharCode(10) + inviteLink();
const qrOf = (text, lvl) => { const q = qrcode(0, lvl || 'H'); q.addData(text); q.make(); return q; };
/* A QR in the site's own look: stamp-blue square dots with a hair of air between them, finder eyes with cut corners, and the stamp in the middle.
   High error correction (30%) keeps it readable with the stamp covering the centre. The same shapes feed the on-page SVG and the downloaded picture. */
const QR_FG = '#1040c3';
function qrShapes(text) {
  const q = qrOf(text, 'H'), n = q.getModuleCount(), pad = 3, vb = n + pad * 2, h = Math.max(7, 2 * Math.floor(n * 0.1) + 1), c0 = Math.floor((n - h) / 2);
  const isF = (r, c) => (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
  const inHole = (r, c) => r >= c0 - 1 && r < c0 + h + 1 && c >= c0 - 1 && c < c0 + h + 1;
  let mods = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c) && !isF(r, c) && !inHole(r, c)) mods += `M${(c + pad + .07).toFixed(2)} ${(r + pad + .07).toFixed(2)}h.86v.86h-.86z`;
  const cham = (x, y, w, k) => `M${x + k} ${y}h${w - 2 * k}l${k} ${k}v${w - 2 * k}l${-k} ${k}h${-(w - 2 * k)}l${-k} ${-k}v${-(w - 2 * k)}z`;
  let ring = '', cen = '';
  [[0, 0], [n - 7, 0], [0, n - 7]].forEach(([ox, oy]) => { const x = ox + pad, y = oy + pad; ring += cham(x, y, 7, 1.5) + cham(x + 1, y + 1, 5, .9); cen += cham(x + 2, y + 2, 3, .5); });
  return { vb, mods, ring, cen, badge: { x: c0 + pad - .5, y: c0 + pad - .5, s: h + 1 } };
}
function qrSvg(text) {
  const t = qrShapes(text), b = t.badge, bh = b.s * 0.86, bw = bh * 0.8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t.vb} ${t.vb}" role="img" aria-label="קוד QR לפרופיל" shape-rendering="geometricPrecision"><rect width="100%" height="100%" fill="#fff"/><path d="${t.mods}" fill="${QR_FG}"/><path d="${t.ring}" fill="${QR_FG}" fill-rule="evenodd"/><path d="${t.cen}" fill="${QR_FG}"/><rect x="${b.x}" y="${b.y}" width="${b.s}" height="${b.s}" fill="#fff"/><image href="{{UP}}logo/mark-slip.svg" x="${(b.x + (b.s - bw) / 2).toFixed(2)}" y="${(b.y + (b.s - bh) / 2).toFixed(2)}" width="${bw.toFixed(2)}" height="${bh.toFixed(2)}"/></svg>`;
}
const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
/* draws the QR on a canvas: top-left corner (x, y), side `size` pixels */
async function qrCanvas(g, text, x, y, size) {
  const t = qrShapes(text), k = size / t.vb, logo = await loadImg('{{UP}}logo/mark-slip.svg');
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, t.vb, t.vb); g.fillStyle = QR_FG;
  g.fill(new Path2D(t.mods)); g.fill(new Path2D(t.ring), 'evenodd'); g.fill(new Path2D(t.cen));
  const b = t.badge; g.fillStyle = '#fff'; g.fillRect(b.x, b.y, b.s, b.s);
  if (logo) { const bh = b.s * 0.86, bw = bh * 0.8; g.drawImage(logo, b.x + (b.s - bw) / 2, b.y + (b.s - bh) / 2, bw, bh); }
  g.restore();
}
const saveCanvas = (cv, name) => cv.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
async function qrDownload(text, name) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1200; await qrCanvas(cv.getContext('2d'), text, 0, 0, 1200); saveCanvas(cv, name);
}
const shareBtn = m => `<button type="button" class="shico" data-act="share" data-v="${esc(m.id)}" aria-label="שיתוף וקוד QR">${svg(UI.share)}</button>`;
function shareSheet(m) {
  const url = makerLink(m.id);
  return `<div class="sheet-body qr-sheet"><div><h2 class="sec-title">שיתוף של ${esc(m.name)}</h2><p class="small" style="margin-top:2px">מי שיפתח את הקישור או יסרוק את הקוד יגיע ישר לפרופיל.</p></div>
    ${qrBlock(url, 'הקישור לפרופיל')}
    <div class="qr-acts row3">${qrActions(m.id)}</div></div>`;
}
/* the picture of the code is made as the sheet opens, so that the tap on share can hand it over at once */
let QR_FILE = { url: '', file: null };
async function qrPrepare(url) {
  if (!navigator.share || !navigator.canShare || QR_FILE.url === url) return;
  const cv = document.createElement('canvas'); cv.width = cv.height = 1200; await qrCanvas(cv.getContext('2d'), url, 0, 0, 1200);
  cv.toBlob(b => { if (b) QR_FILE = { url, file: new File([b], 'behazmana-qr.png', { type: 'image/png' }) }; }, 'image/png');
}
function qrSend(m, id) {
  const url = makerLink(id), title = m && m.name ? m.name : 'בהזמנה', f = QR_FILE.url === url ? QR_FILE.file : null;
  const data = f && navigator.canShare({ files: [f] }) ? { files: [f], title, text: url } : { title, url };
  navigator.share(data).catch(() => { /* the person closed the share screen */ });
}
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200); }

