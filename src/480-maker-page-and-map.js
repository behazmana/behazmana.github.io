/* ---------- a maker's personal request page: #/maker/<slug> (or ?m=<slug>) ----------
   MAKER_PAGES (near the top of the file) only links a slug to a real maker. All the rest is read from public_makers, the same list the site shows,
   so a hidden phone or email never gets here, and a change in the maker's profile shows on the next load. */
const MP_TYPES = {
  male: { back: 'היוצר חוזר עם מחיר וזמן', reply: 'הוא יחזור אליך', yours: 'שלך' },
  female: { back: 'היוצרת חוזרת עם מחיר וזמן', reply: 'היא תחזור אליך', yours: 'שלך' },
  studio: { back: 'הסטודיו חוזר עם מחיר וזמן', reply: 'הם יחזרו אליך', yours: 'שלכם' }
};
const MP_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MP_MIN = 3, MP_MAX = 6, MP_LINE = 150, MP_WANT = 1000, MP_SLOW_MS = 20000;
/* the slug in the address, or null when this is not a personal page. Tracking words added by Instagram or Facebook (fbclid, igsh...) are ignored */
function mpSlug() {
  const h = location.hash, m = /^#\/maker(?=[\/?&]|$)\/?([^\/?&]*)/i.exec(h);
  let raw = m ? m[1] : null;
  if (raw === null) {
    if (/^#(join$|admin|maker=|review=|photo=|login=|me([&#]|$))|(access|refresh)_token=/.test(h)) return null;   /* the site's other links win over ?m= */
    const q = new URLSearchParams(location.search); if (!q.has('m')) return null; raw = q.get('m');
  }
  try { raw = decodeURIComponent(raw); } catch (e) { /* kept as it is: it will not match any record */ }
  return raw.trim().replace(/\/+$/, '').toLowerCase().slice(0, 80);
}
function mpRecord(slug) {
  const all = typeof MAKER_PAGES !== 'undefined' && Array.isArray(MAKER_PAGES) ? MAKER_PAGES : [];   /* a typing mistake in the records must not take the whole site down */
  if (!MP_SLUG.test(String(slug))) return null;
  const r = all.find(x => x && typeof x === 'object' && String(x.slug).toLowerCase() === slug && /^[0-9a-f-]{36}$/i.test(String(x.id)) && Object.prototype.hasOwnProperty.call(MP_TYPES, x.type));
  return r ? { slug, id: String(r.id).toLowerCase(), type: r.type, line: typeof r.line === 'string' ? cleanText(r.line, 200) : '' } : null;
}
/* the beginning of the maker's own story: their words, cut only at the end of a sentence or between words */
function mpShort(story) {
  const t = cleanBlock(story, 1500).split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'), ch = Array.from(t), flat = x => x.replace(/\n/g, ' ').trim();
  if (ch.length <= MP_LINE) return flat(t);
  let end = 0, space = 0;
  for (let i = 1; i <= MP_LINE; i++) {
    if (!/\s/.test(ch[i])) continue;
    space = i;
    if (ch[i] === '\n' || /[.!?…]/.test(ch[i - 1])) end = i;
  }
  if (end >= 30) return flat(ch.slice(0, end).join(''));
  return flat(ch.slice(0, space || MP_LINE).join('')).replace(/[\s,;:.\-–—]+$/, '') + '…';
}
let MP_SLOW = false, MP_TIMER = 0, MP_BUSY = false, MP_TOKEN = { sig: '', token: '' };
/* none: there is no such page. loading and failed: we do not know yet. ready: everything the page needs */
function mpData(slug) {
  const rec = mpRecord(slug); if (!rec) return { st: 'none' };
  const st = realState();
  if (st !== 'ready') return { st: st === 'failed' || MP_SLOW ? 'failed' : 'loading' };
  const m = REAL.list.find(x => x.id.toLowerCase() === rec.id); if (!m) return { st: 'none' };
  const photos = [...new Set(m.photos)].filter(p => p !== m.portrait).slice(0, MP_MAX);
  if (photos.length < MP_MIN || !(m.contact || m.email)) return { st: 'none' };
  return { st: 'ready', rec, m, photos, line: rec.line || mpShort(m.story), t: MP_TYPES[rec.type] };
}
const mpHome = (cls, label = 'לאתר בהזמנה') => `<a class="${cls}" href="${esc(location.pathname)}">${label}</a>`;
function mpScreen(c) {
  const d = mpData(c.slug);
  if (d.st === 'loading') return '<div class="mp-state g" data-mp="loading"><p class="muted ldp" role="status">טוענים את הדף</p></div>';
  if (d.st === 'failed') return `<div class="mp-state g" data-mp="failed"><h1>הדף לא נטען</h1><p role="status">נראה שיש בעיה בחיבור. בדקו את האינטרנט ונסו שוב.</p><button type="button" class="btn" data-act="mpretry">לנסות שוב</button>${mpHome('link')}</div>`;
  if (d.st === 'none') return `<div class="mp-state g" data-mp="none"><h1>העמוד לא נמצא</h1><p>יכול להיות שהקישור לא מדויק, או שהדף לא פתוח כרגע.</p>${mpHome('btn')}</div>`;
  return mpSentOK(c.sent) ? mpThanks(d, c.sent) : mpPage(d);
}
function mpPage(d) {
  const { m, photos, line, t, rec } = d, sub = [craftsLine(m), m.city].filter(Boolean).join(' · '), odd = photos.length % 2 === 1;
  const field = (id, label, input) => `<div class="field"><label for="${id}">${label}</label>${input}</div>`;
  return `<div data-mp="page"><header class="mp-head g"><h1 class="mp-name">${esc(m.name)}</h1>${sub ? `<p class="mp-sub">${esc(sub)}</p>` : ''}${line ? `<p class="mp-say">${esc(line)}</p>` : ''}
      <button type="button" class="btn block" data-act="mpgo">בקש יצירה</button></header>
    <div class="stack g">
      <section aria-labelledby="mp-gh"><h2 class="sr" id="mp-gh">עבודות</h2><div class="mp-gal">${photos.map((p, i) => `<button type="button" ${odd && !i ? 'class="wide"' : ''} data-act="mpzoom" data-v="${i}" aria-haspopup="dialog" aria-label="${esc(`הגדלת תמונה ${i + 1} של ${m.name}`)}">${rImg(p, `עבודה ${i + 1} של ${m.name}`, BUCKET, odd && !i)}</button>`).join('')}</div></section>
      <section aria-labelledby="mp-hh"><div class="sec-head"><h2 class="sec-title" id="mp-hh">איך זה עובד</h2></div>
        <ol class="mp-how zig"><li>כותבים מה רוצים</li><li>${t.back}</li><li>מסכמים ביניכם</li></ol></section>
      <section class="mp-form" aria-labelledby="mp-fh"><h2 class="sec-title" id="mp-fh" tabindex="-1">מה תרצו להזמין?</h2>
        <div class="order zig"><form class="f" data-form="mpage" data-v="${esc(rec.slug)}" novalidate>
          ${field('mp-want', 'כתבו מה תרצו', `<textarea class="input" id="mp-want" name="want" rows="5" maxlength="${MP_WANT}" aria-required="true"></textarea>`)}
          <div class="field"><label for="mp-date">עד מתי?</label><input class="input" id="mp-date" name="date" type="date" min="${todayStr()}"><label class="opt"><input type="checkbox" id="mp-nodate" name="nodate" value="1"><span class="grow">אין תאריך</span></label></div>
          ${field('mp-name', 'השם שלכם', '<input class="input" id="mp-name" name="name" maxlength="60" autocomplete="name" aria-required="true">')}
          ${field('mp-phone', 'טלפון', '<input class="input" id="mp-phone" name="phone" type="tel" inputmode="tel" dir="ltr" style="text-align:right" maxlength="25" autocomplete="tel" aria-required="true">')}
          ${field('mp-link', 'קישור להשראה <span class="m">(לא חובה)</span>', '<input class="input" id="mp-link" name="link" type="url" inputmode="url" dir="ltr" maxlength="500" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://">')}
          <div class="hp" aria-hidden="true"><label for="mp-hp">אל תמלאו את השדה הזה</label><input id="mp-hp" name="hp_site" type="text" tabindex="-1" autocomplete="off"></div>
          <p class="form-err" id="mp-err" role="alert" hidden></p>
          <button class="btn block" type="submit">שליחת הבקשה</button>
          <div><p class="small muted">בשליחה, הבקשה והפרטים שלכם עוברים אל ${esc(m.name)} ואל בהזמנה.</p><button type="button" class="link" data-act="privacy">מדיניות הפרטיות</button></div>
        </form></div></section>
      <p class="mp-foot">${mpHome('link small')}</p>
    </div></div>`;
}
/* what was sent is kept with the screen (for a reload after coming back from WhatsApp). The links are always rebuilt from the live profile */
const mpSentOK = x => !!x && typeof x === 'object' && ['want', 'due', 'link', 'name', 'phone'].every(k => typeof x[k] === 'string');
const mpWellFormed = s => Array.from(s).filter(c => !(c.length === 1 && c >= '\ud800' && c <= '\udfff')).join('');   /* half an emoji would stop the link from being built */
function mpSend(d, v) {
  const { m, rec, t } = d, hello = rec.type === 'studio' ? m.name : firstName(m);
  const msg = mpWellFormed([`היי ${hello}, הגעתי מהדף ${t.yours} בבהזמנה.`, '', 'הבקשה שלי:', v.want, '', `עד מתי: ${v.due}`, ...(v.link ? [`קישור להשראה: ${v.link}`] : []), `שם: ${v.name}`, `טלפון: ${v.phone}`].join('\n'));
  return m.contact ? { wa: true, href: `${m.contact.wa}?text=${encodeURIComponent(msg)}` }
    : { wa: false, href: `mailto:${m.email}?subject=${encodeURIComponent(mpWellFormed(`בקשה חדשה מבהזמנה, מאת ${v.name}`))}&body=${encodeURIComponent(msg.replace(/\n/g, '\r\n'))}` };
}
function mpThanks(d, v) {
  const x = mpSend(d, v), name = esc(d.m.name);
  return `<div class="stack g mp-done" data-mp="sent"><div class="thanks zig"><h1 tabindex="-1">הבקשה נשלחה אל ${name}, ${d.t.reply}</h1>
      <div class="mp-step"><p class="mp-step-t">${x.wa ? 'נשאר עוד צעד: לשלוח את ההודעה בוואטסאפ' : 'נשאר עוד צעד: לשלוח את המייל'}</p>
        <a class="btn block" id="mp-go" href="${esc(x.href)}" ${x.wa ? OUT : ''}>${x.wa ? 'לפתוח את וואטסאפ' : 'לפתוח את המייל'}</a>
        <p class="small">ההודעה כבר כתובה. היא תגיע אל ${name} רק אחרי שתלחצו שם על ״שליחה״.</p>
        ${x.wa ? '' : `<p class="small">המייל לא נפתח? אפשר לכתוב אל <bdi dir="ltr">${esc(d.m.email)}</bdi></p>`}</div></div>
    <p class="mp-foot">${mpHome('link small')}</p></div>`;
}
const MP_BASE_TITLE = document.title;
function mpTitle(c) {
  const d = c.s === 'mpage' ? mpData(c.slug) : null, want = d && d.st === 'ready' ? `${d.m.name} · בקשת יצירה` : MP_BASE_TITLE;
  if (document.title !== want) document.title = want;
}
/* a connection that never answers must not leave "loading" on the screen for good */
function mpWatch(c) {
  if (MP_TIMER || mpData(c.slug).st !== 'loading') return;
  MP_TIMER = setTimeout(() => { MP_SLOW = true; if (cur().s === 'mpage') mpRefresh(); }, MP_SLOW_MS);
}
/* the makers list arrived or failed. A form that is already on the screen is never redrawn, so nothing that was typed is lost */
function mpRefresh() { if (!document.querySelector('#view form[data-form="mpage"]')) render(); }
function mpLink(raw) {
  if (raw.length > 500 || /\s/.test(raw)) return null;
  const s = /^https?:\/\//i.test(raw) ? raw : /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}([\/?#]|$)/i.test(raw) ? 'https://' + raw : '';   /* "pinterest.com/..." gets https. Any other kind of address is refused */
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && !u.username && !u.password && u.href.length <= 700 ? u.href : null; } catch (e) { return null; }
}
function mpRead(f) {
  const fd = new FormData(f), val = k => String(fd.get(k) || '').trim();
  const want = cleanBlock(val('want'), MP_WANT), nodate = !!fd.get('nodate'), dateEl = f.querySelector('#mp-date'), date = nodate ? '' : val('date'), name = cleanText(val('name'), 60), phone = val('phone'), raw = val('link'), link = raw ? mpLink(raw) : '';
  const bad = !want ? ['mp-want', 'כתבו מה תרצו.']
    : !nodate && !date ? ['mp-date', dateEl.validity && dateEl.validity.badInput ? 'התאריך לא מלא. בדקו שוב, או סמנו ״אין תאריך״.' : 'בחרו תאריך, או סמנו ״אין תאריך״.']
    : date && !/^\d{4}-\d{2}-\d{2}$/.test(date) ? ['mp-date', 'התאריך לא נראה נכון. בדקו שוב.']
    : date && date < todayStr() ? ['mp-date', 'התאריך עבר. בחרו תאריך עתידי.']
    : date > '2099-12-31' ? ['mp-date', 'התאריך רחוק מדי. בדקו שוב.']
    : !name ? ['mp-name', 'כתבו את השם שלכם.']
    : !phone ? ['mp-phone', 'כתבו מספר טלפון.'] : !phoneOK(phone) ? ['mp-phone', 'הטלפון לא נראה נכון. בדקו שוב.']
    : link === null ? ['mp-link', 'הקישור לא נראה נכון. הדביקו קישור שמתחיל ב־https, או השאירו ריק.'] : null;
  return { bad, want, date, due: date ? date.split('-').reverse().join('.') : 'אין תאריך', name, phone, link: link || '' };
}
async function submitMp(f) {
  if (MP_BUSY) return;
  const slug = f.dataset.v, d = mpData(slug), err = f.querySelector('#mp-err'), btn = f.querySelector('button[type="submit"]');
  if (d.st !== 'ready') { render(); return; }
  f.querySelectorAll('[aria-invalid]').forEach(x => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
  err.hidden = true;
  const v = mpRead(f);
  if (v.bad) {   /* the message sits right under the field it is about, so both are on the screen together, above the keyboard */
    const el = f.querySelector('#' + v.bad[0]), box = el.closest('.field');
    box.appendChild(err); err.textContent = v.bad[1]; err.hidden = false;
    el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'mp-err'); el.focus({ preventScroll: true }); box.scrollIntoView({ block: 'center' }); return;
  }
  btn.before(err);
  const NOT_SENT = 'לא נשלח. מה שכתבתם נשאר, נסו שוב.', fail = (lead, why) => showErr(err, lead, why);
  const trap = f.querySelector('[name="hp_site"]'); if (trap && trap.value) { fail(NOT_SENT); return; }   /* a bot filled the hidden field: nothing is sent, and success is never claimed */
  if (!SB) { fail(!CFG_ON ? 'מצב הדגמה: לא נשלח ולא נשמר דבר.' : AD.failed ? 'אין חיבור, והבקשה לא נשמרה. רעננו ונסו שוב.' : 'החיבור נטען. נסו שוב.'); return; }
  const { m } = d;
  const row = { title: cleanText(`בקשה אל ${m.name}: ${v.want}`, 120), crafts: m.craft ? [m.craft] : [],
    text: cleanBlock([`בקשה ישירה מהדף האישי: ${slug}`, `אל: ${m.name}`, `מאת: ${v.name}`, ...(v.link ? [`קישור להשראה: ${v.link}`] : []), 'מה רוצים:', v.want].join('\n'), 2000),
    due: v.date ? `עד ${v.due}` : v.due, contact: v.phone, consent: true, status: 'new' };
  const sig = JSON.stringify(row); if (MP_TOKEN.sig !== sig) MP_TOKEN = { sig, token: newToken() };   /* the same request tried again is saved once; a changed one is a new request */
  MP_BUSY = true; btn.disabled = true; btn.textContent = 'שולחים...';
  try { await insertRequest(row, { city: null, delivery: [], occasion: null, due_date: v.date || null }, MP_TOKEN.token); }
  catch (e) {
    console.warn('request failed', errCode(e), e);
    MP_BUSY = false; btn.disabled = false; btn.textContent = 'שליחת הבקשה'; fail(NOT_SENT, sendWhy(e)); return;
  }
  MP_BUSY = false; MP_TOKEN = { sig: '', token: '' };
  if (cur().s !== 'mpage' || cur().slug !== slug) return;
  const sent = { want: v.want, due: v.due, link: v.link, name: v.name, phone: v.phone };
  S.stack = [{ s: 'mpage', slug, sent }]; replaceH(); render(true);
  /* try to open the message by itself. A phone may block this after the wait for saving (iPhone, the browser inside Instagram): the big button is always there */
  const x = mpSend(d, sent);
//@@live
  try { if (x.wa) { const w = window.open(x.href, '_blank'); if (w) w.opener = null; } else location.href = x.href; } catch (e) { /* the button does the same */ }
//@@beta
  try { if (x.wa) { const w = window.open(x.href, '_blank'); if (w) w.opener = null; } else window.__bzBeta.go(x.href); } catch (e) { /* the button does the same */ }
//@@end
}
/* ---------- the makers map: from the search, a real map of the land (OpenStreetMap through OpenFreeMap, free, no key), every maker a square photo standing on their city ----------
//@@live
   Only the city a maker wrote is used, never an address. The map library (MapLibre) and the list of settlements (map-israel.js) load only when the map opens.
//@@beta
   A maker stands on their address when one was saved and found (see mapSpot), otherwise on their settlement. The map library (MapLibre) and the list of settlements (map-israel.js) load only when the map opens.
//@@end
   The map draws the land, the roads, the settlements and their names in the site's colours; the photos, stacks, card and distance circle sit on top of it. */
const MP = { st: 'idle', sel: '', crafts: [], ws: false, cl: [], zBuilt: -1, rc: null, rkm: 0, rmsg: '', pick: false, gl: null, view: null };
const mapXY = (la, lo) => [lo, la];   /* a point on the map is [lon, lat] */
const mapScr = p => { if (!MP.gl) return [-9999, -9999]; const q = MP.gl.project(p); return [q.x, q.y]; };
const mapZ = () => MP.gl ? MP.gl.getZoom() : 0;
const ML = { js: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js', jsi: 'sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF',
  css: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.css', cssi: 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK',
  rtl: 'https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js', tiles: 'https://tiles.openfreemap.org/planet', glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf' };
function mapLoad() {
  if (window.maplibregl && Array.isArray(window.MAP_PLACES)) { MP.st = 'ready'; return; }
  if (MP.st === 'loading') return;
  MP.st = 'loading';
  const done = () => { if (MP.st !== 'loading' || !window.maplibregl || !Array.isArray(window.MAP_PLACES)) return; MP.st = 'ready'; try { maplibregl.setRTLTextPlugin(ML.rtl, true); } catch (e) { /* set once */ } if (cur().s === 'map') render(); };
  const fail = () => { MP.st = 'failed'; if (cur().s === 'map') render(); };
  if (!document.getElementById('ml-css')) { const l = document.createElement('link'); l.id = 'ml-css'; l.rel = 'stylesheet'; l.href = ML.css; l.integrity = ML.cssi; l.crossOrigin = 'anonymous'; document.head.appendChild(l); }
  const add = (src, sri) => { const s = document.createElement('script'); s.src = src; if (sri) { s.integrity = sri; s.crossOrigin = 'anonymous'; } s.async = true; s.onload = done; s.onerror = () => { s.remove(); fail(); }; document.head.appendChild(s); };
  if (!window.maplibregl) add(ML.js, ML.jsi);
  if (!Array.isArray(window.MAP_PLACES)) add('{{UP}}map-israel.js');
}
/* a city the site does not know: look for it among all the settlements (map-israel.js), forgiving spelling ("קרית" / "קריית") and one wrong letter */
let MAP_PN = null;
const placeKey = t => cityKey(String(t || '').replace(/^\s*(קיבוץ|מושב|ישוב|יישוב)\s+/, '')).replace(/יי/g, 'י').replace(/וו/g, 'ו');
//@@beta
/* a maker's address on the map. When a maker saves an address, their own browser asks OpenStreetMap (Nominatim) where it is,
   once, and the point is saved with the address. Only the address and the settlement are sent. Visitors never ask. */
const geoOf = (la, lo) => { la = +la; lo = +lo; return Number.isFinite(la) && Number.isFinite(lo) && la > 29 && la < 33.6 && lo > 34 && lo < 36 ? { la, lo } : null; };
async function addrGeo(address, city) {
  const ask = async qs => {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 5000);
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=il&accept-language=he&' + qs, { signal: ac.signal });
      const j = r.ok ? await r.json() : []; return Array.isArray(j) && j[0] ? geoOf(j[0].lat, j[0].lon) : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  };
  const e = encodeURIComponent;
  return (city && await ask(`street=${e(address)}&city=${e(city)}`)) || await ask(`q=${e(city && !address.includes(city) ? `${address}, ${city}` : address)}`);
}
/* the point is moved 150 to 250 metres in a random direction before it is saved, so the map shows the neighbourhood, never the house.
   The exact point is never saved anywhere */
const geoBlur = g => { const a = Math.random() * 2 * Math.PI, m = 150 + Math.random() * 100; return { la: +(g.la + m * Math.cos(a) / 111320).toFixed(5), lo: +(g.lo + m * Math.sin(a) / (111320 * Math.cos(g.la * Math.PI / 180))).toFixed(5) }; };
const addrGeoCols = async (address, city) => { const f = await addrGeo(address, city), g = f && geoBlur(f); return { addr_lat: g ? g.la : null, addr_lon: g ? g.lo : null }; };
/* where a maker stands on the map: their address when it was found and lies in or near their settlement, otherwise the settlement itself */
function mapSpot(m) {
  const c = mapPoint(m.city), g = m.geo;
  if (g && (!c || mapKm(c, g) <= 6)) return g;
  return c;
}
//@@end
function mapPoint(city) {
//@@live
  const c = cityPoint(city); if (c) return c;
  if (!Array.isArray(window.MAP_PLACES)) return null;
//@@beta
  /* the settlement's own point from OpenStreetMap (map-israel.js), the same one the map writes its name on.
     The short city list of the site (CITIES) is rounded to about a kilometre, so it only helps to recognise the name */
  const c = cityPoint(city);
  if (!Array.isArray(window.MAP_PLACES)) return c;
//@@end
  if (!MAP_PN) MAP_PN = window.MAP_PLACES.map(([n, la, lo]) => ({ k: placeKey(n), la, lo }));
//@@live
  const q = placeKey(city); if (q.length < 2) return null;
//@@beta
  const q = placeKey(city);
  const own = q.length >= 2 && MAP_PN.find(x => x.k === q) || c && MAP_PN.find(x => x.k === placeKey(c.n));
  if (own) return { la: own.la, lo: own.lo, ...(c ? { n: c.n } : {}) };
  if (c) return c;
  if (q.length < 2) return null;
//@@end
  const hit = MAP_PN.find(x => x.k === q) || (q.length >= 4 && (MAP_PN.find(x => near(x.k, q)) || MAP_PN.find(x => x.k.length >= 4 && Math.min(x.k.length, q.length) / Math.max(x.k.length, q.length) >= .75 && (x.k.startsWith(q) || q.startsWith(x.k)))));
  return hit ? { la: hit.la, lo: hit.lo } : null;
}
/* search by distance: a centre (my location or a settlement) and a radius in km */
const mapRadOn = () => !!(MP.rc && MP.rkm);
const mapKm = (a, b) => { const r = Math.PI / 180, x = (b.lo - a.lo) * r * Math.cos((a.la + b.la) / 2 * r), y = (b.la - a.la) * r; return Math.hypot(x, y) * 6371; };
const MAP_KMS = [5, 10, 25, 50];
const mapFits = m => (!MP.crafts.length || mcrafts(m).some(c => MP.crafts.includes(c))) && (!MP.ws || m.workshops);
function mapMakers() {
  const q = S.sq.trim(); let list = REAL.list;
  if (q) { const r = searchMakers(q); list = r.terms.length ? (r.list.length ? r.list : r.partial) : list; }
  const on = list.filter(mapFits), placed = [];
  let lost = 0;
//@@live
  on.forEach(m => { const c = mapPoint(m.city); if (!c) { lost++; return; } if (mapRadOn() && mapKm(c, MP.rc) > MP.rkm) return; placed.push({ m, p: mapXY(c.la, c.lo) }); });
//@@beta
  on.forEach(m => { const c = mapSpot(m); if (!c) { lost++; return; } if (mapRadOn() && mapKm(c, MP.rc) > MP.rkm) return; placed.push({ m, p: mapXY(c.la, c.lo) }); });
//@@end
  return { placed, lost, none: !on.length || (mapRadOn() && !placed.length) };
}
const mapChips = () => {
  const crafts = new Set(REAL.list.flatMap(mcrafts));
  return [['all', 'הכול'], ...Object.entries(CRAFTS).filter(([k]) => crafts.has(k)), ...(crafts.has('other') ? [['other', 'אחר']] : []), ...(REAL.list.some(m => m.workshops) ? [['workshops', 'סדנאות']] : [])];
};
/* the places where makers live (indices in MAP_PLACES) */
function mapMine() {
  const P = window.MAP_PLACES; if (!Array.isArray(P)) return new Set();
  const keys = new Set(), pts = [], names = new Set(P.map(([n]) => placeKey(n)));
  REAL.list.forEach(m => { const k = placeKey(m.city); if (names.has(k)) keys.add(k); else { const c = mapPoint(m.city); if (c) pts.push(c); } });
  const on = new Set();
  P.forEach(([n], i) => { if (keys.has(placeKey(n))) on.add(i); });
  /* a maker's place written another way ("טבעון") is the place nearest to the point it was put on */
  pts.forEach(c => { let bi = -1, bd = 1.5; P.forEach(([, la, lo], i) => { const d = mapKm(c, { la, lo }); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) on.add(bi); });
  return on;
}
/* the map's look: the site's own map colours (light or dark), names in Hebrew, and only once the map is close */
function mapStyle() {
  const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), C = { nb: v('--m-nb'), sea: v('--m-sea'), land: v('--m-c'), green: v('--m-n'), urban: v('--m-urban'), urban2: v('--m-urban2'), road: v('--m-road'), road2: v('--m-road2'), river: v('--m-river'), town: v('--m-town'), ink: v('--ink'), stamp: v('--stamp') };
  const he = ['coalesce', ['get', 'name:he'], ['get', 'name']], cls = (...c) => ['match', ['get', 'class'], c, true, false];
  const NB = window.MAP_NB, out = NB ? ['!', ['within', NB]] : true;
  const label = (id, f, minzoom, size, font) => ({ id, type: 'symbol', source: 'om', 'source-layer': 'place', minzoom, filter: ['all', f, out],
    layout: { 'text-field': he, 'text-font': [font || 'Noto Sans Regular'], 'text-size': size, 'text-anchor': 'top', 'text-offset': [0, .5], 'text-max-width': 8, 'text-padding': 4 },
    paint: { 'text-color': C.town, 'text-halo-color': C.land, 'text-halo-width': 1.6 } });
  return { version: 8, glyphs: ML.glyphs,
    sources: { om: { type: 'vector', url: ML.tiles, attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="https://www.geoboundaries.org" target="_blank" rel="noopener">geoBoundaries</a>' },
      rad: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }, nb: { type: 'geojson', data: NB || { type: 'FeatureCollection', features: [] } }, mine: { type: 'geojson', data: mapMineGeo() } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': C.land } },
      { id: 'green', type: 'fill', source: 'om', 'source-layer': 'landcover', filter: cls('wood', 'grass', 'farmland'), paint: { 'fill-color': C.green, 'fill-opacity': .55 } },
      { id: 'park', type: 'fill', source: 'om', 'source-layer': 'park', paint: { 'fill-color': C.green, 'fill-opacity': .5 } },
      { id: 'urban', type: 'fill', source: 'om', 'source-layer': 'landuse', filter: cls('residential', 'suburb', 'neighbourhood', 'commercial', 'industrial', 'retail'), paint: { 'fill-color': C.urban, 'fill-outline-color': C.urban2 } },

      { id: 'river', type: 'line', source: 'om', 'source-layer': 'waterway', minzoom: 8, paint: { 'line-color': C.river, 'line-width': 1 } },
      { id: 'minor', type: 'line', source: 'om', 'source-layer': 'transportation', minzoom: 11, filter: cls('minor', 'service'), paint: { 'line-color': C.road2, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, .5, 16, 4] } },
      { id: 'road2', type: 'line', source: 'om', 'source-layer': 'transportation', minzoom: 9, filter: cls('secondary', 'tertiary'), layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': C.road2, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, .4, 16, 4] } },
      { id: 'road1', type: 'line', source: 'om', 'source-layer': 'transportation', minzoom: 8, filter: cls('primary'), layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': C.road, 'line-opacity': .85, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, .5, 12, 1.4, 16, 5] } },
      { id: 'road', type: 'line', source: 'om', 'source-layer': 'transportation', filter: cls('motorway', 'trunk'), layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': C.road, 'line-opacity': .9, 'line-width': ['interpolate', ['linear'], ['zoom'], 5, .5, 8, 1, 12, 2, 16, 6] } },
      /* the neighbouring countries: one flat quiet colour over their roads and towns; the sea and the lakes on top */
      { id: 'nb', type: 'fill', source: 'nb', paint: { 'fill-color': C.nb } },
      { id: 'water', type: 'fill', source: 'om', 'source-layer': 'water', paint: { 'fill-color': C.sea } },
      { id: 'border', type: 'line', source: 'om', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1], ['has', 'adm0_l'], ['has', 'adm0_r']], paint: { 'line-color': C.ink, 'line-opacity': .45, 'line-width': 1.2, 'line-dasharray': [3, 2] } },
      { id: 'rad-fill', type: 'fill', source: 'rad', paint: { 'fill-color': C.stamp, 'fill-opacity': .07 } },
      { id: 'rad-line', type: 'line', source: 'rad', paint: { 'line-color': C.stamp, 'line-width': 1.6, 'line-dasharray': [3, 2.5] } },
      label('village', cls('village'), 11.5, 12),
      label('town', cls('town'), 9.5, 13),
      label('city', cls('city'), 8, 14),
      /* the places where makers live: their names come first, a little sooner than the others */
      { id: 'mine', type: 'symbol', source: 'mine', minzoom: 9, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-anchor': 'top', 'text-offset': [0, .6], 'text-padding': 4 }, paint: { 'text-color': C.town, 'text-halo-color': C.land, 'text-halo-width': 1.8 } }
    ] };
}
function mapMineGeo() {
  const P = window.MAP_PLACES || [];
  return { type: 'FeatureCollection', features: [...mapMine()].map(i => ({ type: 'Feature', properties: { n: P[i][0].replace(/\s*\(.*\)$/, '') }, geometry: { type: 'Point', coordinates: [P[i][2], P[i][1]] } })) };
}
const mapImg = p => okPath(p) ? `<img ${smAttrs(p)} alt="" draggable="false" decoding="async">` : '';
const mapPic = m => m.portrait || m.photos[0] || '';
/* the same search bar as in "יצירות": a field and one filter icon; every choice lives in the sheet it opens */
const mapCount = () => MP.crafts.length + (MP.ws ? 1 : 0) + (mapRadOn() ? 1 : 0);
const mapFbtn = () => { const n = mapCount(); return `<button type="button" class="fbtn" data-act="mapfsheet" aria-haspopup="dialog" aria-label="${n ? `סינון, ${n} פעילים` : 'סינון'}">${svg(UI.sliders)}${n ? `<b class="fn" aria-hidden="true">${n}</b>` : ''}</button>`; };
function mapSheet() {
  const crafts = mapChips().filter(([k]) => k !== 'all' && k !== 'workshops'), ws = REAL.list.some(m => m.workshops);
  return `<div class="sheet-body fsheet"><h2 class="sec-title">סינון</h2>
    <div role="group" aria-label="תחום"><h3>תחום <span class="small muted">אפשר כמה</span></h3><div class="ftiles">${crafts.map(([k, l]) => `<button type="button" data-act="mapfcraft" data-v="${k}" aria-pressed="${MP.crafts.includes(k)}">${svg(UI['c_' + k] || UI.c_other)}<span>${l}</span></button>`).join('')}</div></div>
    ${ws ? `<div role="group" aria-label="סדנאות"><h3>סדנאות</h3><div class="fopts"><button type="button" data-act="mapfcraft" data-v="workshops" aria-pressed="${MP.ws}">רק מי שמעבירים סדנאות</button></div></div>` : ''}
    <div role="group" aria-label="מרחק" class="mrad"><h3>מרחק</h3>${mapRadHtml()}</div>
    <div class="ffoot"><button type="button" class="link" data-act="mapfclear">לנקות</button><button type="button" class="btn" data-act="closesheet">להציג על המפה</button></div></div>`;
}
function mapRadHtml() {
  const me = MP.rc && MP.rc.me;
  return `<div class="fopts"><button type="button" data-act="mapme" aria-pressed="${!!me}">${svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="7"/>')}<span>מהמיקום שלי</span></button><button type="button" data-act="mappick" aria-pressed="${!!(MP.rc && MP.rc.pin)}">${svg('<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>')}<span>לבחור על המפה</span></button></div>
    <label class="mrfrom"><span class="small">או מיישוב</span><span class="mrrow"><input id="mrq" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(MP.rc && !me && !MP.rc.pin ? MP.rc.n : '')}"><button type="button" class="btn ghost" data-act="mrplace">למדוד מכאן</button></span></label>
    ${MP.rmsg ? `<p class="small mrmsg" role="status">${esc(MP.rmsg)}</p>` : ''}
    <div class="fopts" role="group" aria-label="עד כמה רחוק">${MAP_KMS.map(k => `<button type="button" data-act="mapkm" data-v="${k}" aria-pressed="${MP.rkm === k}">עד ${k} ק״מ</button>`).join('')}<button type="button" data-act="mapkm" data-v="0" aria-pressed="${!MP.rkm}">כל המרחקים</button></div>`;
}
/* after a choice: the sheet shows it, the map keeps only who is inside the circle and moves to show the whole circle */
function mapRadSet() {
  const g = document.querySelector('.fsheet .mrad'); if (g) g.innerHTML = '<h3>מרחק</h3>' + mapRadHtml();
  mapFiltered();
  if (mapRadOn() && MP.gl) { const b = mapCircle(MP.rc, MP.rkm * 1.1).bb; MP.gl.fitBounds(b, { padding: 24, duration: RM.matches ? 0 : 500 }); }
}
/* the point of the land under the middle of the map */
function mapMid() { const c = MP.gl.getCenter(); return { la: c.lat, lo: c.lng }; }
/* a circle on the ground: its outline as a polygon, and the box around it */
function mapCircle(c, km) {
  const pts = [], dla = km / 111.32, dlo = km / (111.32 * Math.cos(c.la * Math.PI / 180));
  for (let i = 0; i <= 72; i++) { const a = i / 72 * 2 * Math.PI; pts.push([c.lo + dlo * Math.cos(a), c.la + dla * Math.sin(a)]); }
  return { pts, bb: [[c.lo - dlo, c.la - dla], [c.lo + dlo, c.la + dla]] };
}
function mapRadDraw() {
  const src = MP.gl && MP.gl.getSource('rad'); if (!src) return;
  const c = MP.pick ? mapMid() : MP.rc;
  src.setData(c && MP.rkm ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [mapCircle(c, MP.rkm).pts] } } : { type: 'FeatureCollection', features: [] });
}
function mapPickHtml() {
  if (!MP.pick) return '';
  return `<div class="mpickc" aria-hidden="true">${svg('<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>')}</div>
    <div class="mpickbar" role="group" aria-label="מרכז המרחק"><p class="small">מזיזים את המפה עד שהסימן נמצא איפה שרוצים</p>
      <div class="fopts">${MAP_KMS.map(k => `<button type="button" data-act="mpickkm" data-v="${k}" aria-pressed="${MP.rkm === k}">${k} ק״מ</button>`).join('')}</div>
      <div class="mpickrow"><button type="button" class="link" data-act="mpickno">ביטול</button><button type="button" class="btn" data-act="mpickok">אישור</button></div></div>`;
}
function mapPickShow() { const el = document.getElementById('mpick'); if (el) el.innerHTML = mapPickHtml(); mapRadDraw(); }
function mapFiltered() {
  document.querySelectorAll('.fsheet [data-act="mapfcraft"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === 'workshops' ? MP.ws : MP.crafts.includes(b.dataset.v))));
  const f = document.querySelector('.mapscr .ffilters'); if (f) f.innerHTML = mapFbtn();
  MP.sel = ''; mapBuild();
}
function mapScreen() {
  MP.built = false;
  if (!document.getElementById('disc-css')) { const st = document.createElement('style'); st.id = 'disc-css'; st.textContent = DISC_CSS; document.head.appendChild(st); }
  const top = `${head('מפה')}
    <div class="g mapbar"><div class="fbar"><div class="search sq fsearch" role="search">${svg(UI.search)}<input id="mq" type="search" value="${esc(S.sq)}" maxlength="80" aria-label="חיפוש יוצרים על המפה" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></div>${REAL.list.length ? `<div class="ffilters">${mapFbtn()}</div>` : ''}</div></div>`;
  if (MP.st === 'failed') return `<div class="mapscr">${top}<div class="mapfail stack tight"><p class="say">המפה לא נטענה.</p><p class="small muted">בדקו את החיבור ונסו שוב, או חזרו לרשימה.</p><button type="button" class="btn" data-act="mapretry">לנסות שוב</button></div></div>`;
  return `<div class="mapscr">${top}<div class="mapbox" id="mapbox" tabindex="0" aria-label="מפת היוצרים. גוררים כדי לזוז, צובטים או לוחצים על הפלוס כדי להגדיל. כל תמונה היא יוצר, בעיר שלו.">
    ${MP.gl ? '' : '<p class="muted ldp mapld" id="mapld" role="status">טוענים את המפה</p>'}<div class="mgl" id="mgl"></div><div class="mlay" id="mlay"></div>
    <div class="mzoom"><button type="button" data-act="mapzoom" data-v="1" aria-label="להגדיל">${svg('<path d="M12 5v14M5 12h14"/>')}</button><button type="button" data-act="mapzoom" data-v="-1" aria-label="להקטין">${svg('<path d="M5 12h14"/>')}</button></div>
    <div id="mapnote"></div><div id="mapcard"></div><div id="mpick"></div></div></div>`;
}
/* the map fills the screen under the filters; the first time it shows the whole land */
function mapInit() {
  const box = document.getElementById('mapbox'), el = document.getElementById('mgl'); if (!box || !el) return;
  if (MP.st !== 'ready') { mapLoad(); return; }
  const top = box.getBoundingClientRect().top;
  box.style.height = Math.max(240, window.innerHeight - top) + 'px';
  MP.w = box.clientWidth; MP.h = box.clientHeight;
  if (MP.gl && MP.gl.getContainer() !== el) { MP.gl.remove(); MP.gl = null; }
  if (MP.gl) { MP.gl.resize(); mapBuild(); return; }
  let gl;
  try {
    gl = MP.gl = new maplibregl.Map({ container: el, style: mapStyle(), bounds: MP.view ? undefined : [[34.25, 29.5], [35.85, 33.3]], fitBoundsOptions: { padding: { top: 40, bottom: 24, left: 16, right: 16 } },
      center: MP.view ? MP.view.c : undefined, zoom: MP.view ? MP.view.z : undefined, minZoom: MP.zMin || 5.3, maxZoom: 16.5, maxBounds: [[33.7, 29.1], [36.5, 33.7]],
      dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: false, attributionControl: { compact: true } });
  } catch (e) { console.warn('map', e); MP.st = 'failed'; render(); return; }
  gl.touchZoomRotate.disableRotation(); gl.keyboard.disableRotation();
  gl.on('move', mapFrame);
  gl.on('moveend', () => { const c = gl.getCenter(); MP.view = { c: [c.lng, c.lat], z: gl.getZoom() }; mapBuild(); });
  gl.on('load', () => { const w = document.getElementById('mapld'); if (w) w.remove(); if (!MP.zMin) { MP.zMin = Math.max(5.3, gl.getZoom() - .15); gl.setMinZoom(MP.zMin); } mapRadDraw(); mapBuild(); const a = el.querySelector('.maplibregl-ctrl-attrib'); if (a) a.classList.remove('maplibregl-compact-show'); });
  gl.on('click', () => { if (MP.sel) { MP.sel = ''; mapBuild(); } });
  gl.on('error', e => console.warn('map', e && e.error));
  mapBuild();
}
/* stacks: makers whose photos would cover each other at this zoom become one stack */
function mapCluster(placed) {
  const cl = [], R = 46;
  placed.forEach(o => {
    const [sx, sy] = mapScr(o.p);
    const c = cl.find(c => { const [cx, cy] = mapScr(c.p); return Math.abs(cx - sx) < R && Math.abs(cy - sy) < R * 1.1; });
//@@live
    if (c) { c.ms.push(o); c.p = [c.ms.reduce((a, x) => a + x.p[0], 0) / c.ms.length, c.ms.reduce((a, x) => a + x.p[1], 0) / c.ms.length]; }
    else cl.push({ p: o.p, ms: [o] });
//@@beta
    if (c) { c.ms.push(o); const k = o.p.join(); c.n[k] = (c.n[k] || 0) + 1; if (c.n[k] > c.n[c.p.join()]) c.p = o.p; }   /* a stack stands where most of its makers are, never between places */
    else cl.push({ p: o.p, ms: [o], n: { [o.p.join()]: 1 } });
//@@end
  });
  return cl;
}
function mapBuild() {
  const lay = document.getElementById('mlay'); if (!lay || MP.st !== 'ready') return;
  const { placed, lost, none } = mapMakers(), anyFit = REAL.list.some(mapFits);
  if (MP.sel.startsWith('c:') ? Math.abs(mapZ() - MP.zBuilt) > .01 : MP.sel && !placed.some(o => o.m.id === MP.sel)) MP.sel = '';
  MP.cl = mapCluster(placed); MP.zBuilt = mapZ();
  /* the names of the places where makers live are part of the map */
  const ms = MP.gl && MP.gl.getSource('mine'); if (ms) { const g = mapMineGeo(), j = JSON.stringify(g); if (j !== MP.mineJ) { MP.mineJ = j; ms.setData(g); } }
  const parts = [];
  if (mapRadOn() && !MP.pick) parts.push({ p: mapXY(MP.rc.la, MP.rc.lo), k: 'rc', h: '<button type="button" class="mrc" data-act="mappick" aria-label="להזיז את מרכז המרחק"></button>' });
  MP.cl.forEach((c, i) => {
    const m = c.ms[0].m, n = c.ms.length, sel = MP.sel === m.id && n === 1 || MP.sel === 'c:' + i;
    const label = n === 1 ? `${m.name}, ${craftsLine(m)}, ${m.city}` : `${n} יוצרים: ${c.ms.map(o => o.m.name).join(', ')}`;
    parts.push({ p: c.p, k: 'pin:' + c.ms.map(o => o.m.id).join(','), upd: el => { el.dataset.v = i; el.classList.toggle('sel', !!sel); el.setAttribute('aria-label', label); }, h: `<button type="button" class="mpin${sel ? ' sel' : ''}" data-act="mappin" data-v="${i}" aria-label="${esc(label)}">${n > 1 ? `<span class="mpic under">${mapImg(mapPic(c.ms[1].m))}</span>` : ''}<span class="mpic">${mapImg(mapPic(m))}</span>${n > 1 ? `<b class="mcnt" aria-hidden="true">${n}</b>` : ''}</button>` });
  });
  /* what is already on the map stays (no picture loads again); only what is new is added, and fades in */
  const old = new Map([...lay.children].map(el => [el._k, el])), keep = new Set(), t = document.createElement('template');
  parts.forEach(x => {
    const k = x.k || x.h + '@' + x.p.join(','); let el = old.get(k);
    if (el && !keep.has(el)) { if (x.upd) x.upd(el); }
    else { t.innerHTML = x.h; el = t.content.firstElementChild; el._k = k; if (MP.built) el.classList.add('mnew'); lay.appendChild(el); }
    el._p = x.p; keep.add(el);
  });
  [...lay.children].forEach(el => { if (!keep.has(el)) el.remove(); });
  MP.built = true;
  mapRadDraw(); mapPlace();
  const note = document.getElementById('mapnote');
  if (note) note.innerHTML = realState() === 'loading' ? '<p class="mnote" role="status">טוענים את היוצרים</p>' : none && REAL.list.length ? `<p class="mnote" role="status">${S.sq.trim() ? 'לא מצאנו יוצרים לחיפוש הזה.' : mapRadOn() && anyFit ? `אין יוצרים עד ${MP.rkm} ק״מ ${MP.rc.me ? 'ממך' : MP.rc.pin ? 'מהנקודה שבחרתם' : 'מ' + MP.rc.n}.` : 'אין יוצרים בסינון הזה.'}</p>` : lost && !MP.noteOff ? '<p class="mnote">חלק מהיוצרים לא על המפה, כי לא הכרנו את העיר שלהם.<button type="button" class="mx" data-act="mapnoteoff" aria-label="סגירה">' + svg(UI.close) + '</button></p>' : '';
  mapCard();
}
function mapPlace() {
  if (MP.pick) mapRadDraw();
  const lay = document.getElementById('mlay'); if (!lay || !MP.gl) return;
  for (const el of lay.children) { const [x, y] = mapScr(el._p); el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
}
let MAP_RAF = 0;
const mapFrame = () => { if (!MAP_RAF) MAP_RAF = requestAnimationFrame(() => { MAP_RAF = 0; mapPlace(); }); };
window.addEventListener('resize', () => { if (cur().s === 'map' && MP.st === 'ready') { clearTimeout(MP.rt); MP.rt = setTimeout(mapInit, 120); } });
/* the card at the foot of the map: one maker with three works, or the makers of one stack */
function mapCard() {
  const box = document.getElementById('mapcard'); if (!box) return;
  if (!MP.sel) { box.innerHTML = ''; return; }
  const x = `<button type="button" class="mx" data-act="mapclose" aria-label="סגירה">${svg(UI.close)}</button>`;
  if (MP.sel.startsWith('c:')) {
    const c = MP.cl[+MP.sel.slice(2)]; if (!c) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="mpcard" role="dialog" aria-label="יוצרים במקום הזה">${x}<p class="mc-sub">${esc([...new Set(c.ms.map(o => o.m.city))].join(', '))}</p><div class="mc-list">${c.ms.map(({ m }) => `<button type="button" class="mc-row" data-act="mapsel" data-v="${esc(m.id)}"><span>${mapImg(mapPic(m))}</span><span><b>${esc(m.name)}</b><span class="mc-sub">${esc(craftsLine(m))}</span></span></button>`).join('')}</div></div>`;
    return;
  }
  const m = makerById(MP.sel); if (!m) { box.innerHTML = ''; return; }
  const here = mapPoint(m.city), near = here ? mapMakers().placed.filter(o => o.m.id !== m.id).map(o => ({ m: o.m, km: (() => { const c = mapPoint(o.m.city); return c ? kmBetween(here, c) : 999; })() })).filter(o => o.km <= 25).sort((a, b) => a.km - b.km).slice(0, 3) : [];
  const works = worksOf(m).slice(0, 3);
  box.innerHTML = `<div class="mpcard" role="dialog" aria-label="${esc(m.name)}">${x}<div class="mc-head"><span class="mc-big">${mapImg(mapPic(m))}</span><div><b class="mc-nm">${esc(m.name)}</b><span class="mc-sub">${esc([craftsLine(m), m.city].filter(Boolean).join(' · '))}</span>${works.length ? `<div class="mc-ths">${works.map(p => `<span class="mc-th">${mapImg(p)}</span>`).join('')}</div>` : ''}</div></div>
    ${near.length ? `<p class="mc-more">עוד בסביבה: ${near.map(o => `<button type="button" data-act="mapsel" data-v="${esc(o.m.id)}">${esc(o.m.name)}</button>`).join(', ')}</p>` : '<div style="height:12px"></div>'}
    <button type="button" class="btn" data-act="rmaker" data-v="${esc(m.id)}">לעמוד של ${esc(m.name)}</button></div>`;
}
Object.assign(SCREENS, { map: mapScreen });
Object.assign(ACT, {
//@@live
  openmap: () => { mapLoad(); go('map'); },
//@@beta
  openmap: () => { if (S.sqd != null) { clearTimeout(sqT); S.sq = S.sqd; S.sqd = null; } mapLoad(); go('map'); },
//@@end
  mapretry: () => { MP.st = 'idle'; mapLoad(); render(); },
  mapfsheet: () => openSheet(mapSheet(), 'סינון'),
  mapfcraft: v => { if (v === 'workshops') MP.ws = !MP.ws; else MP.crafts = MP.crafts.includes(v) ? MP.crafts.filter(c => c !== v) : [...MP.crafts, v]; mapFiltered(); },
  mapfclear: () => { MP.crafts = []; MP.ws = false; MP.rc = null; MP.rkm = 0; MP.rmsg = ''; MP.pick = false; mapPickShow(); const g = document.querySelector('.fsheet .mrad'); if (g) g.innerHTML = '<h3>מרחק</h3>' + mapRadHtml(); mapFiltered(); },
  mapkm: v => { MP.rkm = +v || 0; MP.rmsg = MP.rkm && !MP.rc ? 'בחרו ממה למדוד: המיקום שלכם או יישוב.' : ''; mapRadSet(); },
  mapme: () => {
    if (MP.rc && MP.rc.me) { MP.rc = null; MP.rmsg = ''; mapRadSet(); return; }
    if (!navigator.geolocation) { MP.rmsg = 'המכשיר לא נותן מיקום. אפשר לכתוב יישוב.'; mapRadSet(); return; }
    MP.rmsg = 'מחפשים את המיקום שלכם…'; mapRadSet();
    navigator.geolocation.getCurrentPosition(pos => { MP.rc = { la: pos.coords.latitude, lo: pos.coords.longitude, me: true, n: '' }; if (!MP.rkm) MP.rkm = 25; MP.rmsg = ''; mapRadSet(); },
      () => { MP.rmsg = 'לא קיבלנו את המיקום. אפשר לכתוב יישוב.'; mapRadSet(); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
  },
  mrplace: () => {
    const q = ((document.getElementById('mrq') || {}).value || '').trim(); if (!q) { MP.rmsg = 'כתבו שם של יישוב.'; mapRadSet(); return; }
    const c = mapPoint(q);
    if (!c) { MP.rmsg = `לא מצאנו את "${q}". נסו לכתוב אחרת.`; mapRadSet(); return; }
    MP.rc = { la: c.la, lo: c.lo, n: q }; if (!MP.rkm) MP.rkm = 25; MP.rmsg = ''; mapRadSet();
  },
  mapzoom: v => { if (MP.gl) MP.gl.easeTo({ zoom: mapZ() + (+v > 0 ? 1 : -1), duration: RM.matches ? 0 : 300 }); },
  /* placing the centre by hand: the map opens, the marker stays in the middle, the person moves the map under it */
  mappick: () => {
    const start = () => {
      MP.pick = true; MP.sel = ''; if (!MP.rkm) MP.rkm = 10; mapBuild(); mapPickShow();
      if (MP.rc && MP.gl) MP.gl.easeTo({ center: [MP.rc.lo, MP.rc.la], zoom: Math.max(mapZ(), 9), duration: RM.matches ? 0 : 400 });
      const b = document.querySelector('.mpickbar .btn'); if (b) b.focus({ preventScroll: true });
    };
    if (document.querySelector('.fsheet')) closeSheetThen(start); else start();
  },
  mpickkm: v => { MP.rkm = +v; document.querySelectorAll('[data-act="mpickkm"]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === MP.rkm))); mapRadDraw(); },
  mpickno: () => { MP.pick = false; if (!MP.rc) MP.rkm = 0; mapPickShow(); mapFiltered(); },
  mpickok: () => { const c = mapMid(); MP.rc = { la: c.la, lo: c.lo, n: '', pin: true }; MP.pick = false; MP.rmsg = ''; mapPickShow(); mapRadSet(); },
  mapnoteoff: () => { MP.noteOff = true; mapBuild(); },
  mapclose: () => { MP.sel = ''; mapBuild(); const b = document.getElementById('mapbox'); if (b) b.focus({ preventScroll: true }); },
  mapsel: v => {
    MP.sel = v; const o = mapMakers().placed.find(x => x.m.id === v);
    if (o && MP.gl) MP.gl.easeTo({ center: o.p, zoom: Math.max(mapZ(), 9), offset: [0, -MP.h * .12], duration: RM.matches ? 0 : 400 });
    else mapBuild();
  },
  mappin: v => {
    const c = MP.cl[+v]; if (!c) return;
    if (c.ms.length === 1) { MP.sel = c.ms[0].m.id; mapBuild(); return; }
    const a = mapScr(c.ms[0].p), far = c.ms.some(o => { const b = mapScr(o.p); return Math.hypot(b[0] - a[0], b[1] - a[1]) * 3 > 46; });
    if (far && mapZ() < 15) { MP.gl.easeTo({ center: c.p, zoom: mapZ() + 1.4, duration: RM.matches ? 0 : 400 }); return; }
    MP.sel = 'c:' + v; mapBuild();
  }
});
document.addEventListener('input', e => { if (!e.target || e.target.id !== 'mq') return; clearTimeout(MP.qt); const v = e.target.value; MP.qt = setTimeout(() => { S.sq = v; MP.sel = ''; mapBuild(); }, 150); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'mq') e.target.blur(); if (e.key === 'Enter' && e.target && e.target.id === 'mrq') { e.preventDefault(); ACT.mrplace(); } });
Object.assign(SCREENS, { mpage: mpScreen });
Object.assign(ACT, {
  mpretry: () => location.reload(),
  mpgo: () => { const h = document.getElementById('mp-fh'); if (!h) return; h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start', behavior: RM.matches ? 'auto' : 'smooth' }); },
  mpzoom: v => { const d = mpData(cur().slug); if (d.st === 'ready') openViewer(d.m, +v || 0, d.photos); }
});

