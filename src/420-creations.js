/* ---------- the creations tab: a page to wander in (real photos and stories of the makers who joined) ---------- */
const DISC_CSS = `.disc{column-count:2;column-gap:4px;margin-inline:calc(6px - var(--gr)) calc(6px - var(--gl))}
@media (min-width:700px){.disc{column-count:3}}
.disc>*{break-inside:avoid;margin:0 0 4px;display:block;width:100%}
.dtile{position:relative;background:var(--tone);text-align:start}.dtile img.nosize{min-height:140px}
.dtile .dimg{display:block;width:100%;border:0;padding:0;background:none;cursor:zoom-in}
.dtile img{display:block;width:100%;height:auto;object-fit:cover;opacity:0}.dtile img.in{opacity:1}@media (prefers-reduced-motion:no-preference){.dtile img{transition:opacity .35s ease}}
.dtile.dp-src img{visibility:hidden}
.dtile .dheart{position:absolute;inset-block-start:0;inset-inline-end:0;width:44px;height:44px;border:0;padding:0;display:grid;place-items:center;background:none;color:#fff;cursor:pointer}
.dtile .dheart svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 2px rgba(0,0,0,.55))}
.dtile .dheart[aria-pressed="true"] svg{fill:var(--clay);stroke:var(--clay)}
.dp{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:16px;overscroll-behavior:contain;touch-action:none}
.dp-back{position:absolute;inset:0;background:rgba(31,34,24,.45)}
.dp-card{position:relative;width:min(440px,100%);background:transparent;color:var(--ink);max-height:100%;overflow:hidden}
.dp-photo{position:relative;background:var(--tone)}
.dp-photo img{display:block;width:100%;height:46vh;object-fit:contain}
.dp .dheart{position:absolute;inset-block-start:0;inset-inline-end:0;width:44px;height:44px;border:0;padding:0;display:grid;place-items:center;background:none;color:var(--ink);cursor:pointer}
.dp .dheart svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.dp .dheart[aria-pressed="true"] svg{fill:var(--clay);stroke:var(--clay)}
//@@beta
#dp-heart{display:flex;align-items:center}
.dp .dsave{width:44px;height:44px;border:0;padding:0;display:grid;place-items:center;background:none;cursor:pointer}
.dp .dsave svg{width:21px;height:21px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linejoin:round}
.dp .dsave[aria-pressed="true"] svg{fill:currentColor}
//@@end
body.dp-open{overflow:hidden}
.dp .dopen{padding:0;background:var(--paper)}.dp .dbtns{display:flex;gap:2px;background:var(--paper)}.dp .dbtns .btn{flex:1 1 0;min-width:0;padding-inline:8px;clip-path:none;text-decoration:none}.dp .dinfo{margin:0;padding:10px 12px}
.dp .dclose{position:absolute;inset-block-start:0;inset-inline-start:0;width:44px;height:44px;border:0;padding:0;display:grid;place-items:center;background:none;color:var(--ink);cursor:pointer}.dp .dclose svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round}
.dtile .dcap{position:absolute;inset-inline:0;bottom:0;padding:20px 8px 5px;font-size:12px;line-height:1.25;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.6));pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.dtile .dcap b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis}.dtile .dcap span{display:block;font-size:11px;opacity:.85;overflow:hidden;text-overflow:ellipsis}
.dtile.dp-src .dcap{visibility:hidden}
.dquote{border:0;text-align:start;cursor:pointer;padding:20px 18px 18px;background:var(--olive);color:var(--on-olive)}
.dquote p{font-family:var(--display);font-size:var(--fs-3);line-height:1.15;margin:0 0 10px}
.dquote .by{font-size:var(--fs-1);color:var(--olive-soft);display:block}
.dp.full{padding:0;display:block}.dp.full .dp-back{background:#0f100c}
.dp.full .dp-card{width:100%;max-width:none;height:100%;margin:0 auto;display:flex;flex-direction:column;overflow:visible;color:#fbfaf6;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}
.dp.full .dtop{flex:none;display:flex;justify-content:space-between;padding:4px 8px;position:relative;z-index:2}
.dp.full .dtop button{position:static;width:48px;height:48px;color:#fbfaf6}
.dp.full .dp-photo{flex:1;min-height:0;background:none;overflow:hidden;direction:rtl;touch-action:none}
.dp.full .dp-photo.moving{overflow:visible}
.dp.full .viewer-track{display:flex;height:100%}.dp.full .viewer-slide{flex:0 0 100%;min-width:0;height:100%}
.dp.full .viewer-slide img{display:block;width:100%;height:100%;object-fit:contain;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;pointer-events:none}
.dp.full .dopen{flex:none;position:relative;z-index:2;background:none;width:min(440px,100%);margin:0 auto;padding:6px 12px 12px}
//@@live
.dnote { font-size: var(--fs-1); opacity: .85; margin: 0 0 4px; text-align: center; overflow-wrap: anywhere; }
.viewer-cap { padding: 8px 16px 12px; color: #fbfaf6; text-align: center; overflow-wrap: anywhere; } .viewer-cap b, .viewer-cap span { display: block; }
.dp.full .dcaption{margin:0 0 2px;text-align:center;font-weight:700}.dp.full .dwho{margin:0 0 8px;font-size:var(--fs-1);text-align:center;color:#d7d9cc}
//@@beta
.dp.full .dbtns{margin-top:10px}
//@@end
.dp.full .dbtns{background:none;gap:6px}
.feed{display:grid;grid-template-columns:1fr 1fr;gap:4px;align-items:start;margin-inline:calc(6px - var(--gr)) calc(6px - var(--gl))}
.fcol{display:flex;flex-direction:column;gap:4px;min-width:0}
.dnew{position:absolute;inset-block-start:10px;inset-inline-start:8px;padding:1px 8px;font-size:11px;font-weight:700;background:#fbfaf6;color:#14150f}
.feed .dquote{background:var(--paper);color:var(--ink);padding:14px 12px 16px;width:100%}
.feed .dquote .dq-head{display:flex;align-items:center;gap:10px;margin-bottom:10px;font-size:13px;line-height:1.25}
.feed .dquote .dq-head .av{width:40px;height:50px}
.feed .dquote .dq-head b{display:block}
.feed .dquote .by{color:#b4b7a6;font-size:12px}
.feed .dquote p{font-family:var(--body);font-size:14px;line-height:1.5;margin:0;color:#e4e6da}
.fbar{display:flex;align-items:center;gap:8px}
.fbar .fsearch{flex:1;min-width:0;margin:0}
.ffilters{flex:none}
.fbtn{position:relative;display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;cursor:pointer;background:none;color:var(--ink)}
.fbtn svg{width:22px;height:22px}
.fbtn .fn{position:absolute;top:3px;inset-inline-end:3px;display:grid;place-items:center;min-width:17px;height:17px;background:var(--stamp);color:#fbfaf6;font-size:11px;font-weight:700}
.fsheet h2,.fsheet h3{color:var(--ink)}
.fsheet h3{font-size:var(--fs-2);margin:0 0 8px}
.fsheet{gap:14px}
.ftiles svg,.fbtn svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ftiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.ftiles button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:64px;padding:8px 4px;border:0;font:inherit;cursor:pointer;background:var(--ground);color:var(--ink)}
.ftiles svg{width:26px;height:26px}
.fopts{display:flex;flex-wrap:wrap;gap:8px}
.fopts button{min-height:44px;padding:8px 16px;border:0;font:inherit;cursor:pointer;background:var(--ground);color:var(--ink)}
.ftiles button[aria-pressed="true"],.fopts button[aria-pressed="true"]{background:var(--ink);color:var(--paper);font-weight:700}
.ffoot{position:sticky;bottom:0;background:var(--paper);display:flex;align-items:center;gap:16px;padding-block:10px 4px}
.ffoot .btn{flex:1}
@media (forced-colors:active){.fbtn,.ftiles button,.fopts button{border:2px solid ButtonText;clip-path:none}.ftiles button[aria-pressed="true"],.fopts button[aria-pressed="true"]{outline:2px solid Highlight}}
.fmore{margin-top:16px}
.fend{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:32px 12px 8px}
.fend .say{font-family:var(--display);font-size:var(--fs-4);line-height:1.1}
.dp.full .dtop-end{display:flex;align-items:center}.dp.full .dtop .dshare{border:0;background:none;display:grid;place-items:center;padding:0}.dp.full .dshare svg{width:21px;height:21px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
//@@live
.dp.full .dwant{display:block;width:100%;margin:0 0 6px;min-height:48px}
//@@end
.dp.full .dbtns .btn{font-size:var(--fs-1);min-height:44px}
.dp.full .dmore{position:absolute;inset:0;z-index:6;overflow-y:auto;overscroll-behavior:contain;background:#0f100c;padding:calc(env(safe-area-inset-top,0px) + 10px) 6px calc(env(safe-area-inset-bottom,0px) + 20px)}
.dp.full .dmore[hidden]{display:none}.dp.full .dmore,.dp.full .dmore *{touch-action:pan-y}
.dp.full .dmore h3{font-family:var(--display);font-size:var(--fs-3);margin:18px 6px 10px}.dp.full .dmore p{text-align:center;padding:24px}
.dp.full .dback{display:block;width:calc(100% - 12px);margin:0 6px}
.dgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.dgrid button{border:0;padding:0;background:#23251b;aspect-ratio:4/5;overflow:hidden}.dgrid img{display:block;width:100%;height:100%;object-fit:cover}
.dq-card{background:var(--paper);display:flex;flex-direction:column;max-height:calc(100dvh - 32px)}
.dq-body{padding:16px 16px 8px;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain}
.dq-card .face-row{gap:12px;align-items:flex-start}.dq-card .face-row .av{width:56px;height:68px}.dq-who{flex:1;min-width:0}.dq-who b{display:block;font-family:var(--display);font-size:var(--fs-3);line-height:1.1}
.dq-story{margin:14px 0 0;line-height:1.5;white-space:pre-line}
.dq-row{display:flex;gap:6px;margin-top:14px}.dq-th{position:relative;flex:1 1 0;aspect-ratio:1;overflow:hidden;background:var(--tone)}.dq-th .art{position:absolute;inset:0;aspect-ratio:auto;height:100%}
//@@live
.dq-acts{display:flex;gap:2px;background:var(--paper);padding:8px 16px 16px;flex:none}.dq-acts .btn:first-child{flex:1 1 auto}.dq-x{flex:none;min-width:48px;padding-inline:14px}.dq-x svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round}
//@@beta
.dq-acts{display:flex;gap:2px;background:var(--paper);padding:8px 16px 16px;flex:none}.dq-acts .btn:first-child{flex:1 1 auto}.dq-x{flex:none;width:48px;min-height:48px;padding:0;border:0;background:none;color:var(--ink);display:grid;place-items:center;cursor:pointer}.dq-x svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round}
//@@end
.dquote.b1{background:var(--stamp);color:var(--on-dark)}.dquote.b1 .by{color:#dfe3ef}
.dquote.b2{background:var(--tone);color:var(--ink)}.dquote.b2 .by{color:var(--muted)}
.dhead{display:flex;justify-content:space-between;align-items:flex-end;gap:12px}.dhead .chip{flex:none;white-space:nowrap}
@media (prefers-reduced-motion:no-preference){.disc>*{animation:dfade .65s var(--ease) both;animation-delay:calc(var(--i,0) * 40ms)}@keyframes dfade{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}}`;
let DISC = null;
/* tapping a photo in the feed enlarges it in place (the tile spans the feed, about half the screen) with two small buttons under it: the profile and the details.
   Each photo has a heart (a like, per photo). Signed out, the heart opens the buyer sign-up sheet. */
const LKS = { set: new Set(), uid: '', st: 'idle', busy: new Set() };
const plKey = (mid, p) => String(mid) + '\n' + String(p);
const plOn = (mid, p) => LKS.set.has(plKey(mid, p));
const plBtn = (x, i) => `<button type="button" class="dheart" data-act="plike" data-v="${i}" aria-pressed="${plOn(x.m.id, x.p)}" aria-label="${plOn(x.m.id, x.p) ? 'הסרת הלב מהתמונה' : 'לב לתמונה'}">${svg(UI.heart)}</button>`;
async function loadPhotoLikes() {
  const uid = AD.session && AD.session.user ? String(AD.session.user.id || '') : '';
  if (!SB || !uid) return;
  if (LKS.uid !== uid) { LKS.set = new Set(); LKS.uid = uid; }
  const r = await dbAll(s => s.from('photo_likes').select('maker_id,photo').eq('user_id', uid).order('maker_id').order('photo'));
  if (!AD.session || String(AD.session.user.id) !== uid || r.error || !Array.isArray(r.data)) return;
  LKS.set = new Set(r.data.map(x => plKey(x.maker_id, x.photo))); LKS.st = 'ready';
  await moveHearts(uid, LOCAL_LIKES, LKS.set, 'photo_likes', k => { const [maker_id, photo] = k.split(plKey('', '')); return { maker_id, photo }; });
  plPaint(); if (['liked', 'mine', 'mebuyer', 'memaker'].includes(cur().s) && !DPO) render();
}
function plPaint(i) {
//@@live
  const items = cur().s === 'liked' ? LKI : FEED.items;
//@@beta
  const items = cur().s === 'liked' || cur().s === 'coll' ? tileItems() : FEED.items;
//@@end
  document.querySelectorAll('.dheart').forEach(b => {
    const x = b.dataset.v === 'dp' ? DPO && DPO.list[DPO.at] : items[+b.dataset.v]; if (!x) return; const on = plOn(x.m.id, x.p);
    b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'הסרת הלב מהתמונה' : 'לב לתמונה');
  });
}
async function plToggle(i) {
  const x = i === 'dp' ? DPO && DPO.list[DPO.at] : tileItems()[+i]; if (!x || x.k !== 'p') return;
  if (!AD.session) { localHeart(LKS.set, plKey(x.m.id, x.p), LOCAL_LIKES); plPaint(); localHint(); return; }
  if (!SB) return;
  if (PV !== 'admin') { toast(PV_NOTE); return; }
  const key = plKey(x.m.id, x.p); if (LKS.busy.has(key)) return; LKS.busy.add(key);
  const uid = String(AD.session.user.id), was = LKS.set.has(key);
  if (was) LKS.set.delete(key); else LKS.set.add(key);
  plPaint(i);
  const r = await dbq(s => was ? s.from('photo_likes').delete().eq('user_id', uid).eq('maker_id', x.m.id).eq('photo', x.p) : s.from('photo_likes').insert({ user_id: uid, maker_id: x.m.id, photo: x.p }));
  LKS.busy.delete(key);
  if (r.error && !(String(r.error.code) === '23505' && !was)) { if (was) LKS.set.add(key); else LKS.set.delete(key); plPaint(i); toast('לא הצלחנו לשמור. נסו שוב.'); }
}
/* write to the maker about a photo: the maker's own contact path (WhatsApp or mail), only if they chose to show it; otherwise no button (a request still reaches them) */
const loveText = (m, p) => `היי ${firstName(m)}, ראיתי את העבודה שלך באתר בהזמנה ואהבתי.${p ? ' ' + photoURL(p) : ''}`;
const loveHref = (m, p) => m.contact ? `${m.contact.wa}?text=${encodeURIComponent(loveText(m, p))}` : m.email ? `mailto:${m.email}?subject=${encodeURIComponent('אהבתי את העבודה שלך בבהזמנה')}&body=${encodeURIComponent(loveText(m, p))}` : '';
const writeBtn = (m, p, cls = 'link') => loveHref(m, p) ? `<a class="${cls}" data-write href="${esc(loveHref(m, p))}" ${OUT}>לכתוב ליוצר</a>` : '';
function photoTile(x, i) {
  const z = sizeOf(x.p), fresh = NEWPH.has(x.p), cap = capOf(x.m.id, x.p);
  return `<div class="dtile" id="dt-${i}" style="--i:${i % 12}${z && z[2] ? `;background:#${z[2]}` : ''}"><button type="button" class="dimg" data-act="dphoto" data-v="${i}" aria-expanded="false" aria-label="${esc('הגדלת התמונה של ' + x.m.name)}"><img ${smAttrs(x.p)} ${z ? `width="${z[0]}" height="${z[1]}"` : 'class="nosize"'} alt="${esc(cap || 'עבודה של ' + x.m.name)}" ${i < 4 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false"></button>${plBtn(x, i)}${fresh ? '<span class="dnew">חדש</span>' : ''}<span class="dcap">${cap ? `<b>${esc(cap)}</b><span>${esc(x.m.name)}</span>` : `<b>${esc(x.m.name)}</b>`}</span></div>`;
}
/* a photo fades in over its own colour once it has arrived */
document.addEventListener('load', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest('.dtile')) t.classList.add('in'); }, true);
/* the photos this person hearted (their own photo_likes rows), from the makers' real data; photos that are gone are skipped */
let LKI = [];
function likedItems() { const out = []; REAL.list.forEach(m => m.photos.forEach(p => { if (plOn(m.id, p)) out.push({ k: 'p', p, m }); })); return out; }
//@@live
const tileItems = () => cur().s === 'liked' ? LKI : cur().s === 'home' ? HOMEI : discItems();
//@@beta
const tileItems = () => cur().s === 'liked' ? LKI : cur().s === 'coll' ? CLI : cur().s === 'home' ? HOMEI : discItems();
//@@end
SCREENS.liked = () => {
  LKI = likedItems();
  if (!document.getElementById('disc-css')) { const st = document.createElement('style'); st.id = 'disc-css'; st.textContent = DISC_CSS; document.head.appendChild(st); }
  return `${head('תמונות שאהבתי')}<div class="stack tight g">${LKI.length ? `<div class="disc">${LKI.map(photoTile).join('')}</div>`
    : '<p class="empty">עוד אין. <button type="button" class="link" data-act="tab" data-v="shop">לפיד</button></p>'}</div>`;
};
const likedSpot = () => AD.session || LKS.set.size ? meEntry(UI.grid, 'תמונות שאהבתי', likedItems().length ? plural(likedItems().length, 'תמונה אחת', 'תמונות') : 'עוד אין', 'go', 'liked') : '';
//@@beta
/* ---------- collections: named folders of saved photos, like saved posts on Instagram (Yoav, 20.12).
   Signed out they live on this phone; signed in, in the person's own row of saved_collections (one row per person, only they can read it).
   After signing in, what was saved on the phone joins the account (a folder with the same name is merged). ---------- */
const COL_KEY = 'behazmana.collections', COL_MAX = 50, COL_ITEMS = 500;
const COL = { list: [], uid: '', st: 'idle', t: 0, cur: null, dirty: false };
const colId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function colClean(a) {
  const out = [];
  (Array.isArray(a) ? a : []).forEach(c => {
    if (!c || typeof c !== 'object' || out.length >= COL_MAX) return;
    const name = cleanText(String(c.name || ''), 40), id = String(c.id || '').replace(/[^a-z0-9]/g, '').slice(0, 20);
    if (!name || !id || out.some(x => x.id === id)) return;
    const items = [...new Set((Array.isArray(c.items) ? c.items : []).filter(k => typeof k === 'string' && k.length < 300 && k.includes('\n')))].slice(-COL_ITEMS);
    out.push({ id, name, items });
  });
  return out;
}
function loadLocalCols() { COL.list = colClean(lsGet(COL_KEY, Array.isArray, [])); COL.uid = ''; COL.st = 'idle'; }
const colHas = key => COL.list.some(c => c.items.includes(key));
async function loadCols() {
  const uid = AD.session && AD.session.user ? String(AD.session.user.id || '') : '';
  if (!SB || !uid) return;
  const r = await dbq(s => s.from('saved_collections').select('data').eq('user_id', uid).maybeSingle());
  if (!AD.session || String(AD.session.user.id) !== uid) return;
  if (r.error) { COL.st = 'off'; return; }   /* the database update is not in yet: keep what is on the phone */
  const remote = colClean(r.data && r.data.data), local = PV === 'admin' ? colClean(lsGet(COL_KEY, Array.isArray, [])) : [];
  local.forEach(c => { const same = remote.find(x => x.name === c.name); if (same) same.items = [...new Set([...same.items, ...c.items])].slice(-COL_ITEMS); else if (remote.length < COL_MAX) remote.push(c); });
  COL.list = remote; COL.uid = uid; COL.st = 'ready';
  if (local.length) { const ok = await colPush(); if (ok) lsSet(COL_KEY, []); }
  colPaint(); if (['colls', 'coll', 'mine', 'mebuyer', 'memaker'].includes(cur().s) && !DPO) render();
}
async function colPush() {
  const uid = COL.uid; if (!SB || !uid || !AD.session || String(AD.session.user.id) !== uid) return false;
  const r = await dbq(s => s.from('saved_collections').upsert({ user_id: uid, data: COL.list, updated_at: new Date().toISOString() }));
  if (r.error) { toast('לא הצלחנו לשמור את האוספים. נסו שוב.'); return false; }
  return true;
}
/* every change: on the phone right away, or to the account a moment later (several taps, one save) */
function colSave() {
  COL.dirty = true;
  if (PV !== 'admin') return;
  if (COL.uid && COL.st === 'ready') { clearTimeout(COL.t); COL.t = setTimeout(colPush, 500); }
  else lsSet(COL_KEY, COL.list);
}
function colPaint() {
  document.querySelectorAll('[data-act="psave"]').forEach(b => { const x = DPO && DPO.list[DPO.at]; if (!x) return; const on = colHas(plKey(x.m.id, x.p)); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'שמור באוסף. לשינוי' : 'שמירה לאוסף'); });
}
const saveBtn = x => { const on = colHas(plKey(x.m.id, x.p)); return `<button type="button" class="dsave" data-act="psave" aria-pressed="${on}" aria-label="${on ? 'שמור באוסף. לשינוי' : 'שמירה לאוסף'}">${svg(UI.bookmark)}</button>`; };
/* the photos of a collection that still exist on the site, newest first */
function colItems(c) { const out = []; [...c.items].reverse().forEach(k => { const [mid, p] = k.split('\n'), m = REAL.list.find(y => y.id === mid); if (m && m.photos.includes(p)) out.push({ k: 'p', p, m }); }); return out; }
const colCover = c => colItems(c).slice(0, 3);
const colCount = c => plural(colItems(c).length, 'תמונה אחת', 'תמונות', 'עוד ריק');
/* the sheet that saves the open photo: tick one or more collections, or make a new one */
function saveSheetHTML() {
  const key = COL.cur, rows = COL.list.map(c => { const on = c.items.includes(key), cv = colCover(c)[0];
    return `<li><button type="button" class="colrow" data-act="colput" data-v="${esc(c.id)}" aria-pressed="${on}"><span class="cov">${cv ? `<img ${smAttrs(cv.p)} alt="" loading="lazy" decoding="async">` : ''}</span><span class="tx"><b>${esc(c.name)}</b><span class="small muted">${colCount(c)}</span></span><span class="chk" aria-hidden="true">${svg(UI.tick)}</span></button></li>`; }).join('');
  return `<div class="sheet-body"><h2 class="sec-title">לשמור לאוסף</h2>
    <p class="small muted">${COL.list.length ? 'אפשר לשמור את אותה תמונה בכמה אוספים.' : 'תנו שם לאוסף הראשון שלכם, והתמונה תישמר בו.'}</p>
    ${rows ? `<ul class="colpick">${rows}</ul>` : ''}
    ${COL.list.length < COL_MAX ? `<form class="colnew" data-form="colnew" novalidate><label class="lbl" for="col-name">${COL.list.length ? 'אוסף חדש' : 'שם האוסף'}</label><div class="row"><input class="input" id="col-name" name="name" maxlength="40" autocomplete="off"><button class="btn small" type="submit">${key ? 'יצירה ושמירה' : 'יצירה'}</button></div></form>` : ''}
    ${!AD.session && COL.list.length ? '<p class="small muted" style="margin-top:12px">האוספים שמורים בטלפון הזה. אחרי הרשמה הם יישמרו בחשבון.</p>' : ''}
    ${key && COL.list.length ? '<button type="button" class="btn block" style="margin-top:12px" data-act="closesheet">סיום</button>' : ''}</div>`;
}
function saveSheet(key) { COL.cur = key || null; openSheet(saveSheetHTML(), key ? 'שמירה לאוסף' : 'אוסף חדש'); if (!COL.list.length) { const i = document.getElementById('col-name'); if (i) i.focus({ preventScroll: true }); } }
function saveSheetRedraw() { const b = document.querySelector('#sheet .sheet-body'); if (!b) return; const at = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.v : ''; b.outerHTML = saveSheetHTML(); const back = at && document.querySelector(`#sheet [data-act="colput"][data-v="${CSS.escape(at)}"]`); if (back) back.focus({ preventScroll: true }); }
function colPut(id) {
  const c = COL.list.find(x => x.id === id), key = COL.cur; if (!c || !key) return;
  if (AD.session && PV !== 'admin') { toast(PV_NOTE); return; }
  const i = c.items.indexOf(key); if (i >= 0) c.items.splice(i, 1); else { c.items.push(key); if (c.items.length > COL_ITEMS) c.items.shift(); }
  colSave(); saveSheetRedraw(); colPaint();
}
function colNew(f) {
  const name = cleanText(String(new FormData(f).get('name') || ''), 40), i = f.querySelector('#col-name');
  if (!name) { i.setAttribute('aria-invalid', 'true'); i.focus(); return; }
  if (AD.session && PV !== 'admin') { toast(PV_NOTE); return; }
  if (COL.list.some(c => c.name === name)) { toast('כבר יש אוסף בשם הזה'); i.focus(); return; }
  if (COL.list.length >= COL_MAX) return;
  const c = { id: colId(), name, items: COL.cur ? [COL.cur] : [] }; COL.list.push(c); colSave(); colPaint();
  if (COL.cur) { toast(`נשמר ב״${name}״`); closeSheet(); } else { closeSheetThen(() => go('coll', { id: c.id })); }
}
/* the person's collections, in "אני" */
const colSpot = () => AD.session || COL.list.length ? meEntry(UI.bookmark, 'האוספים שלי', COL.list.length ? plural(COL.list.length, 'אוסף אחד', 'אוספים') : 'עוד אין', 'go', 'colls') : '';
const colCard = c => { const cv = colCover(c); return `<button type="button" class="colcard" data-act="opencoll" data-v="${esc(c.id)}"><span class="cv${cv.length < 3 ? ' one' : ''}">${(cv.length < 3 ? cv.slice(0, 1) : cv).map(x => `<img ${smAttrs(x.p)} alt="" loading="lazy" decoding="async">`).join('')}</span><b>${esc(c.name)}</b><span class="small muted">${colCount(c)}</span></button>`; };
SCREENS.colls = () => `${head('האוספים שלי')}<div class="stack tight g">
  <p class="small muted">שומרים תמונה בלחיצה על הסימנייה ${svg(UI.bookmark).replace('<svg ', '<svg style="width:16px;height:16px;vertical-align:-3px;stroke:currentColor;fill:none;stroke-width:1.8" ')} כשפותחים אותה ביצירות.</p>
  <div class="colgrid">${COL.list.map(colCard).join('')}${COL.list.length < COL_MAX ? `<button type="button" class="colcard add" data-act="colnew"><span class="cv">${svg(UI.plus)}</span><b>אוסף חדש</b></button>` : ''}</div>
  ${!AD.session && COL.list.length ? `<p class="lhint">האוספים שמורים בטלפון הזה. ${signinOK() ? '<button type="button" class="link sm" data-act="signupbuyer">להרשמה, כדי לשמור אותם בכל מכשיר</button>' : ''}</p>` : ''}</div>`;
let CLI = [];
SCREENS.coll = ({ id }) => {
  const c = COL.list.find(x => x.id === id);
  if (!c) return `${head('אוסף')}<div class="stack g"><div class="s-empty"><p>האוסף הזה לא נמצא.</p><button type="button" class="btn" data-act="go" data-v="colls">לאוספים שלי</button></div></div>`;
  CLI = colItems(c);
  if (!document.getElementById('disc-css')) { const st = document.createElement('style'); st.id = 'disc-css'; st.textContent = DISC_CSS; document.head.appendChild(st); }
  return `${head(esc(c.name))}<div class="stack tight g"><div class="colacts"><button type="button" class="chip" data-act="colrename" data-v="${esc(c.id)}">שינוי שם</button><button type="button" class="chip" data-act="coldel" data-v="${esc(c.id)}">מחיקת האוסף</button></div>
    ${CLI.length ? `<div class="disc">${CLI.map(photoTile).join('')}</div>` : '<p class="empty">עוד אין כאן תמונות. פותחים תמונה ביצירות ולוחצים על הסימנייה. <button type="button" class="link" data-act="tab" data-v="shop">ליצירות</button></p>'}</div>`;
};
function colRenameSheet(id) {
  const c = COL.list.find(x => x.id === id); if (!c) return;
  openSheet(`<div class="sheet-body"><h2 class="sec-title">שינוי שם</h2><form class="colnew" data-form="colrename" data-v="${esc(c.id)}" novalidate><label class="lbl" for="col-name">שם האוסף</label><div class="row"><input class="input" id="col-name" name="name" maxlength="40" autocomplete="off" value="${esc(c.name)}"><button class="btn small" type="submit">שמירה</button></div></form></div>`, 'שינוי שם האוסף');
}
function colRename(f) {
  const c = COL.list.find(x => x.id === f.dataset.v), name = cleanText(String(new FormData(f).get('name') || ''), 40), i = f.querySelector('#col-name'); if (!c) return;
  if (!name) { i.setAttribute('aria-invalid', 'true'); i.focus(); return; }
  if (AD.session && PV !== 'admin') { toast(PV_NOTE); return; }
  if (COL.list.some(x => x !== c && x.name === name)) { toast('כבר יש אוסף בשם הזה'); return; }
  c.name = name; colSave(); closeSheet(true); render();
}
function colDelSheet(id) {
  const c = COL.list.find(x => x.id === id); if (!c) return;
  openSheet(`<div class="sheet-body"><h2 class="sec-title">למחוק את ״${esc(c.name)}״?</h2><p>התמונות לא נמחקות מהאתר, רק האוסף.</p><div class="row" style="margin-top:14px;gap:8px"><button type="button" class="btn danger" data-act="coldelok" data-v="${esc(c.id)}">מחיקה</button><button type="button" class="btn ghost" data-act="closesheet">ביטול</button></div></div>`, 'מחיקת אוסף');
}
function colDel(id) {
  if (AD.session && PV !== 'admin') { toast(PV_NOTE); return; }
  COL.list = COL.list.filter(x => x.id !== id); colSave();
  closeSheetThen(() => { S.stack[S.stack.length - 1] = { s: 'colls' }; replaceH(); render(true); toast('האוסף נמחק'); });
}
/* choosing reference pictures for a request: every collection (and the hearts) with its photos; a tap marks, one button adds */
const RP = { f: null, sel: [] };
function refPickHTML() {
  const L = rfOf(RP.f), room = REF_MAX - L.filter(x => !(x.b === BUCKET && RP.sel.includes(x.p))).length;
  const srcs = [...COL.list.map(c => [c.name, colItems(c)]), ['תמונות שאהבתי', likedItems()]].filter(([, items]) => items.length);
  const grid = items => `<div class="refgrid">${items.map(x => { const on = RP.sel.includes(x.p); return `<button type="button" data-act="refsel" data-v="${esc(x.p)}" aria-pressed="${on}" aria-label="${esc((capOf(x.m.id, x.p) || 'עבודה של ' + x.m.name))}"><img ${smAttrs(x.p)} alt="" loading="lazy" decoding="async"><span class="chk" aria-hidden="true">${svg(UI.tick)}</span></button>`; }).join('')}</div>`;
  return `<div class="sheet-body refpick"><h2 class="sec-title">מהאוספים שלי</h2>
    ${srcs.length ? `<p class="small muted">בחרו עד ${REF_MAX} תמונות בסך הכול. ${room > 0 ? '' : 'הגעתם למקסימום.'}</p>${srcs.map(([name, items]) => `<h3>${esc(name)}</h3>${grid(items)}`).join('')}
      <div class="refpick-go"><button type="button" class="btn block" data-act="refadd">${RP.sel.length ? `להוסיף לבקשה (${RP.sel.length})` : 'סיום'}</button></div>`
    : `<p>עוד אין לכם תמונות שמורות. פותחים תמונה ביצירות ולוחצים על הסימנייה או על הלב, והיא תופיע כאן.</p><button type="button" class="btn ghost block" style="margin-top:12px" data-act="closesheet">הבנתי</button>`}</div>`;
}
function refPickOpen(f) { if (!f) return; RP.f = f; RP.sel = rfOf(f).filter(x => x.b === BUCKET && x.p).map(x => x.p); openSheet(refPickHTML(), 'בחירת תמונות מהאוספים'); }
function refPickToggle(p, t) {
  const i = RP.sel.indexOf(p), others = rfOf(RP.f).filter(x => !(x.b === BUCKET)).length;
  if (i >= 0) RP.sel.splice(i, 1); else if (RP.sel.length + others < REF_MAX) RP.sel.push(p); else { toast(`אפשר עד ${REF_MAX} תמונות`); return; }
  document.querySelectorAll(`#sheet [data-act="refsel"]`).forEach(b => b.setAttribute('aria-pressed', String(RP.sel.includes(b.dataset.v))));
  const go = document.querySelector('#sheet [data-act="refadd"]'); if (go) go.textContent = RP.sel.length ? `להוסיף לבקשה (${RP.sel.length})` : 'סיום';
}
function refPickDone() {
  const f = RP.f; if (!f || !f.isConnected) { closeSheet(); return; }
  const L = rfOf(f), keep = L.filter(x => x.b !== BUCKET || RP.sel.includes(x.p)), have = new Set(keep.filter(x => x.b === BUCKET).map(x => x.p));
  RP.sel.forEach(p => { if (!have.has(p) && keep.length < REF_MAX) keep.push({ b: BUCKET, p }); });
  L.splice(0, L.length, ...keep); closeSheet(); drawRefs(f); f.dataset.typed = '1'; pdSoon(f);
}

//@@end
/* the enlarged photo: an overlay card over the still feed (nothing underneath moves). The photo grows from its tile (FLIP) and shrinks back.
   Back button, Escape, the backdrop and the close button all collapse it. */
let DPO = null, DPN = false;
const DP_MS = 280, DP_EASE = 'cubic-bezier(.2,.7,.2,1)';
const dpCalm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const dpFrom = (r0, r1) => { const s = Math.max(r0.width / r1.width, r0.height / r1.height), cx = r0.left + r0.width / 2 - (r1.left + r1.width / 2), cy = r0.top + r0.height / 2 - (r1.top + r1.height / 2), ix = (r1.width - r0.width / s) / 2, iy = (r1.height - r0.height / s) / 2;
  return { transform: `translate(${cx}px,${cy}px) scale(${s})`, clipPath: `inset(${iy}px ${ix}px ${iy}px ${ix}px)` }; };
/* where the large photo (shown whole inside its box) has to move and shrink to sit exactly on the small one in the feed */
const dpFit = (r0, box, img) => { const nw = img.naturalWidth || r0.width, nh = img.naturalHeight || r0.height, w = nw * Math.min(box.width / nw, box.height / nh);
  return `translate(${r0.left + r0.width / 2 - (box.left + box.width / 2)}px,${r0.top + r0.height / 2 - (box.top + box.height / 2)}px) scale(${r0.width / (w || 1)})`; };
/* the photo opens over the whole screen. Sideways = the next photo in the feed, down = close. Only the photos next to the one on screen are loaded */
function dpOpen(i) {
  if (DPO) return;
  if (!document.getElementById('disc-css')) { const st = document.createElement('style'); st.id = 'disc-css'; st.textContent = DISC_CSS; document.head.appendChild(st); }
  const t = document.getElementById('dt-' + i), x = tileItems()[+i]; if (!t || !x || x.k !== 'p') return;
  const img0 = t.querySelector('img'), r0 = img0.getBoundingClientRect(), list = tileItems().filter(k => k.k === 'p');
  const el = document.createElement('div'); el.className = 'dp full'; el.id = 'dp';
  el.innerHTML = `<div class="dp-back"></div><div class="dp-card" role="dialog" aria-modal="true" aria-label="${esc('עבודה של ' + x.m.name)}">
    <div class="dtop"><button type="button" class="dclose" data-act="dpclose" aria-label="סגירה">${svg(UI.close)}</button><span class="dtop-end"><button type="button" class="dshare" data-act="sharephoto" aria-label="שיתוף התמונה">${svg(SHARE_ICON)}</button><span id="dp-heart"></span></span></div>
    <div class="dp-photo"></div>
    <div class="dopen" id="dp-info"></div><div class="dmore" id="dp-more" hidden></div></div>`;
  DPO = { el, tile: t, i: +i, first: +i, y: window.scrollY, ret: document.activeElement, list, at: Math.max(0, list.indexOf(x)), first0: img0.currentSrc || img0.src };
  document.body.appendChild(el); document.body.classList.add('dp-open');
  img0.closest('.dimg').setAttribute('aria-expanded', 'true');
  pushH({ dp: 1 });
  dpBuild(DPO.at);
  const ph = el.querySelector('.dp-photo'), big = ph.querySelectorAll('img')[DPO.at];
  if (!dpCalm() && big.animate) {
    const o = { duration: DP_MS, easing: DP_EASE, fill: 'backwards' };
    ph.classList.add('moving'); setTimeout(() => ph.classList.remove('moving'), DP_MS + 40);
    big.animate([{ transform: dpFit(r0, ph.getBoundingClientRect(), img0) }, { transform: 'none' }], o);
    el.querySelector('.dp-back').animate([{ opacity: 0 }, { opacity: 1 }], o);
    el.querySelector('.dopen').animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: DP_MS * 0.8 });
  }
  DPO.first0 = '';
//@@live
  const b = el.querySelector('[data-act="wantlike"]'); if (b) b.focus({ preventScroll: true });
//@@beta
  const b = el.querySelector('[data-act="psave"]') || el.querySelector('.dclose'); if (b) b.focus({ preventScroll: true });
//@@end
}
const SHARE_ICON = '<circle cx="18" cy="5" r="2.500"/><circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="M8.300 10.800l7.400-4.500M8.300 13.200l7.400 4.500"/>';
function dpBuild(at) {
  const old = DPO.el.querySelector('.dp-photo'), ph = old.cloneNode(false); old.replaceWith(ph);   /* a new box, so the finger handling is never attached twice */
  ph.innerHTML = `<div class="viewer-track">${DPO.list.map(k => `<div class="viewer-slide"><img alt="${esc(capOf(k.m.id, k.p) || 'עבודה של ' + k.m.name)}" draggable="false"></div>`).join('')}</div>`;
  DPO.at = at; DPO.view = viewerGestures(ph, ph.firstElementChild, DPO.list.length, at, dpShow, () => dpClose());
}
function dpLoad(k, sharp) {
  const x = DPO.list[k], img = x && DPO.el.querySelectorAll('.dp-photo img')[k]; if (!img) return;
  if (!img.getAttribute('src')) {
    const sm = smallPath(x.p);
    img.dataset.full = showURL(photoURL(x.p)); if (sm) img.dataset.hi = '';
    img.src = DPO.first0 && k === DPO.at ? DPO.first0 : showURL(photoURL(sm || x.p));
    if (!sm) delete img.dataset.full;
  }
  if (sharp) sharpen(img);
}
/* a new photo is on the screen: load it and its neighbours, and write its details under it */
function dpShow(k) {
  if (!DPO) return;
  const x = DPO.list[k], moved = DPO.shown !== x.p; DPO.at = k;
  dpLoad(k, true); dpLoad(k - 1); dpLoad(k + 1);
  [...DPO.el.querySelectorAll('.viewer-slide')].forEach((el, j) => el.setAttribute('aria-hidden', j === k ? 'false' : 'true'));
  if (!moved) return;
  DPO.shown = x.p; DPO.i = tileItems().indexOf(x);
  document.querySelectorAll('.dp-src').forEach(t => t.classList.remove('dp-src'));
  const tile = DPO.i >= 0 && document.getElementById('dt-' + DPO.i); if (tile) tile.classList.add('dp-src');
  const m = x.m, cap = capOf(m.id, x.p), on = plOn(m.id, x.p);
//@@live
  DPO.el.querySelector('#dp-heart').innerHTML = `<button type="button" class="dheart" data-act="plike" data-v="dp" aria-pressed="${on}" aria-label="${on ? 'הסרת הלב מהתמונה' : 'לב לתמונה'}">${svg(UI.heart)}</button>`;
  DPO.el.querySelector('#dp-info').innerHTML = `${cap ? `<p class="dcaption">${esc(cap)}</p>` : ''}${noteOf(m.id, x.p) ? `<p class="dnote">${esc(noteOf(m.id, x.p))}</p>` : ''}<p class="dwho">${esc(m.name)} · ${esc(craftsLine(m))}${m.city ? ' · ' + esc(m.city) : ''}</p>
    <button type="button" class="btn small dwant" data-act="wantlike">אני רוצה כזה</button>
//@@beta
  DPO.el.querySelector('#dp-heart').innerHTML = `${saveBtn(x)}<button type="button" class="dheart" data-act="plike" data-v="dp" aria-pressed="${on}" aria-label="${on ? 'הסרת הלב מהתמונה' : 'לב לתמונה'}">${svg(UI.heart)}</button>`;
  DPO.el.querySelector('#dp-info').innerHTML = `${workHTML(cap, noteOf(m.id, x.p), `${cap ? 'נוצר ע״י ' : ''}<b>${esc(m.name)}</b> · ${esc(craftsLine(m))}${m.city ? ' · ' + esc(m.city) : ''}`)}
//@@end
    <div class="dbtns"><button type="button" class="btn small ghost" data-act="rmaker" data-v="${esc(m.id)}" data-post="${esc(x.p)}">לפרופיל</button>${writeBtn(m, x.p, "btn small ghost")}<button type="button" class="btn small ghost" data-act="dpmore">עוד כמו זה</button></div>`;
//@@live
  trackPost(m.id, x.p, 'open');
//@@beta
  workFit(DPO.el);
  trackPost(m.id, x.p, 'open'); loadPrints();
//@@end
}
//@@live
/* more from the same maker, and works of the same kind by others */
//@@beta
/* ---- what a photo shows, for "similar works": read from its words (photo-words.js and the robot's words, the thing itself first), then its caption.
   A table brings tables, then other furniture; never a painting only because both are made of wood ---- */
const LOOSE = new Set(['נוי', 'בית', 'אחסון', 'אוכל', 'מחזיק', 'טבע'].map(norm));   /* too wide to make two works alike */
const wider = c => { const out = new Set(), walk = k => k.up.forEach(u => { if (!out.has(u)) { out.add(u); walk(u); } }); walk(c); return out; };
function photoIdeas(m, p) {
  const words = withPhrases(toks(`${TAGS.get(p) || ''} ${capOf(m.id, p)} ${noteOf(m.id, p)}`), false), all = new Set(), room = c => c.up.length === 1 && c.up[0].words[0] === norm('בית');
  let main = null;
  words.forEach(w => { const cs = conceptsOf(w); cs.forEach(c => all.add(c)); if (!main) main = cs.find(c => c.type === 'thing' && !LOOSE.has(c.words[0]) && !room(c)) || null; });
  const kin = main ? new Set([main, ...wider(main)].filter(c => !LOOSE.has(c.words[0]) && !room(c))) : new Set();
  return { main, kin, all };
}
/* how photos look: photo-prints.json, made by tools/photo-prints.py (128 small numbers per photo). Read once, when someone opens a photo */
let PRINTS = null, PRINTS_ASK = null;
function loadPrints() {
  return PRINTS_ASK ||= fetch('../photo-prints.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => {
    PRINTS = new Map(Object.entries(d.prints).map(([p, [code, day]]) => {
      const raw = atob(code), v = Float32Array.from(raw, c => c.charCodeAt(0) << 24 >> 24); let len = 0; v.forEach(n => { len += n * n; }); len = Math.sqrt(len) || 1;
      return [p, { v: v.map(n => n / len), day }];
    }));
  }).catch(() => { PRINTS_ASK = null; });   /* no network: words alone decide, and the next photo tries again */
}
/* 1: the same picture. Above 0.3: very alike. About 0: nothing in common */
function alike(a, b) {
  const x = PRINTS && PRINTS.get(a), y = PRINTS && PRINTS.get(b); if (!x || !y) return 0;
  let sum = 0; for (let i = 0; i < x.v.length; i++) sum += x.v[i] * y.v[i]; return sum;
}
const NEW_DAYS = 30, isNewPhoto = p => { const x = PRINTS && PRINTS.get(p); return !!(x && x.day) && Date.now() - Date.parse(x.day) < NEW_DAYS * 864e5; };
/* the works that go with x, best first. Four things add up: the kind of thing it is, the words both have, how alike they look,
   and what people keep together (kept: photo -> { score 0 to 1, people }). The more people keep two works together, the more that counts */
function similarWorks(x, kept = new Map()) {
  const me = photoIdeas(x.m, x.p), craft = mcrafts(x.m), furniture = conceptsOf(norm('רהיט')).find(c => c.type === 'thing');
  const pool = REAL.list.filter(m => m.id !== x.m.id).flatMap(m => worksOf(m).map(p => ({ p, m, i: photoIdeas(m, p), look: alike(x.p, p) })));
  const seen = new Map(); pool.forEach(k => k.i.all.forEach(c => seen.set(c, (seen.get(c) || 0) + 1)));
  const rare = c => Math.log(1 + pool.length / (1 + (seen.get(c) || 0)));   /* "wood" says little, "bookcase" says a lot */
  const kind = k => {   /* 0: another family, such as a painting next to a table */
    if (!me.main || !k.i.main) return mcrafts(k.m).some(c => craft.includes(c)) ? 2 : 0;   /* no words for one of them yet: the same craft */
    if (![...k.i.kin].some(c => me.kin.has(c))) return 0;
    return k.i.main === me.main ? 12 : k.i.kin.has(me.main) || me.kin.has(k.i.main) ? 8 : me.main.near.has(k.i.main) ? 5 : 3;
  };
  const list = [], other = [];
  pool.forEach(k => {
    if (k.look > .97) return;   /* the same picture, uploaded twice */
    const s = kind(k), t = kept.get(k.p), hold = t && (s || t.people > 2) ? 14 * t.score * t.people / (t.people + 4) : 0;
    if (s || hold) list.push({ ...k, s: s + hold + 16 * Math.max(0, k.look) + [...k.i.all].reduce((a, c) => a + (me.all.has(c) && c !== me.main ? rare(c) * .35 : 0), 0) });
    else if (k.look > .25 && !me.kin.has(furniture) && !k.i.kin.has(furniture)) other.push({ ...k, s: 16 * k.look });
  });
  list.sort((a, b) => b.s - a.s); other.sort((a, b) => b.s - a.s);
  const out = varied(list), at = out.findIndex(k => isNewPhoto(k.p));
  if (at > 8) out.splice(4, 0, ...out.splice(at, 1));   /* a place near the top for a new photo, which nobody had time to keep yet */
  return list.length < 9 ? [...out, ...varied(other).slice(0, 9 - list.length)] : out;   /* a kind that almost nobody makes: works that look alike */
}
/* the same works in an order with variety: each next one loses points for looking like the ones already chosen, and for a maker who was just shown */
function varied(list) {
  const top = list.slice(0, 240).map(k => ({ ...k, near: 0 })), out = [];
  while (top.length) {
    const last = out.slice(-6); let best = 0, most = -Infinity;
    top.forEach((k, i) => { const v = k.s - 12 * Math.max(0, k.near - .45) - 2 * last.filter(o => o.m.id === k.m.id).length; if (v > most) { most = v; best = i; } });
    const [k] = top.splice(best, 1); if (k.near > .97) continue;
    out.push(k); top.forEach(o => { o.near = Math.max(o.near, alike(o.p, k.p)); });
  }
  return [...out, ...list.slice(240)];
}
/* more from the same maker, and works that go with this one. The list goes on while scrolling */
//@@end
function dpMore() {
  const box = DPO && DPO.el.querySelector('#dp-more'); if (!box) return;
  const x = DPO.list[DPO.at], mine = worksOf(x.m).filter(p => p !== x.p).slice(0, 9).map(p => ({ p, m: x.m }));
//@@live
  const kinds = mcrafts(x.m), others = shuffled(REAL.list.filter(m => m.id !== x.m.id && mcrafts(m).some(c => kinds.includes(c))).flatMap(m => shuffled(worksOf(m)).slice(0, 3).map(p => ({ p, m })))).slice(0, 9);
  const grid = (title, items) => items.length ? `<h3>${title}</h3><div class="dgrid">${items.map(k => `<button type="button" data-act="dpjump" data-v="${esc(k.m.id + '|' + k.p)}" aria-label="${esc('עבודה של ' + k.m.name)}"><img ${smAttrs(k.p)} alt="" loading="lazy" decoding="async"></button>`).join('')}</div>` : '';
  box.innerHTML = `<button type="button" class="btn small ghost dback" data-act="dpmoreclose">חזרה לתמונה</button>${grid(esc('עוד מ' + x.m.name), mine)}${grid('עבודות דומות', others)}${mine.length || others.length ? '' : '<p>עוד אין עבודות דומות.</p>'}`;
  box.hidden = false; box.scrollTop = 0; box.querySelector('.dback').focus({ preventScroll: true });
//@@beta
  const tile = k => `<button type="button" data-act="dpjump" data-v="${esc(k.m.id + '|' + k.p)}" aria-label="${esc('עבודה של ' + k.m.name)}"><img ${smAttrs(k.p)} alt="" loading="lazy" decoding="async"></button>`;
  const grid = (title, items) => items.length ? `<h3>${title}</h3><div class="dgrid">${items.map(tile).join('')}</div>` : '';
  box.innerHTML = `<button type="button" class="btn small ghost dback" data-act="dpmoreclose">חזרה לתמונה</button>${grid(esc('עוד מ' + x.m.name), mine)}<div id="dp-sim"><p class="ldp" role="status">מחפשים עבודות דומות</p></div>`;
  box.onscroll = null; box.hidden = false; box.scrollTop = 0; box.querySelector('.dback').focus({ preventScroll: true });
  let kept = new Map(), done = false;
  const draw = () => {
    const el = DPO && DPO.list[DPO.at] === x && box.querySelector('#dp-sim'); if (!el || done) return; done = true;
    const sim = similarWorks(x, kept), STEP = 12; let n = STEP;
    el.innerHTML = grid('עבודות דומות', sim.slice(0, STEP)) + (mine.length || sim.length ? '' : '<p>עוד אין עבודות דומות.</p>');
    box.onscroll = () => {
      if (n >= sim.length || box.scrollHeight - box.scrollTop - box.clientHeight > 700) return;
      el.querySelector('.dgrid').insertAdjacentHTML('beforeend', sim.slice(n, n += STEP).map(tile).join(''));
    };
  };
  /* waits a moment for the prints and for what people keep, never long */
  Promise.all([loadPrints(), savedWith(x).then(r => { kept = r; }, () => {})]).then(draw); setTimeout(draw, 1200);
}
/* "kept together": photos that at least two people keep with this one, in a collection or among their hearts, and photos kept with those
   (supabase/add-saved-walk.sql; before it has run: add-collections.sql, without the second step). Counts only, never who */
const SW = new Map();
async function savedWith(x) {
  const key = plKey(x.m.id, x.p); if (SW.has(key)) return SW.get(key);
  if (!SB) return new Map();
  let r = await dbq(s => s.rpc('photos_saved_walk', { p_photo: x.p }));
  if (r.error) r = await dbq(s => s.rpc('photos_saved_with', { p_maker: x.m.id, p_photo: x.p }));
  const rows = Array.isArray(r.data) ? r.data : [], most = Math.max(1, ...rows.map(d => +d.n || 0));
  const out = new Map(rows.map(d => [String(d.photo), { score: Math.min(1, +(d.score ?? d.n / most) || 0), people: +(d.people ?? d.n) || 0 }]));
  if (!r.error) SW.set(key, out);
  return out;
//@@end
}
function dpJump(v) {
  if (!DPO) return;
  const [mid, path] = String(v).split('|'), m = REAL.list.find(y => y.id === mid); if (!m) return;
  let k = DPO.list.findIndex(y => y.p === path); if (k < 0) { DPO.list.splice(DPO.at + 1, 0, { k: 'p', p: path, m }); k = DPO.at + 1; }
  DPO.el.querySelector('#dp-more').hidden = true; DPO.shown = ''; dpBuild(k);
}
document.addEventListener('keydown', e => { if (DPO && DPO.view && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); DPO.view.step(e.key === 'ArrowLeft' ? 1 : -1); } });
function dpClose(now) {
  if (!DPO) return; DPN = !!now;
  if (history.state && history.state.dp) history.back(); else dpHide(now);
}
function dpHide(now) {
  const o = DPO; if (!o) return; DPO = null;
//@@beta
  if (COL.dirty && cur().s === 'coll') { COL.dirty = false; setTimeout(() => { if (!DPO && cur().s === 'coll') render(); }, DP_MS + 80); }
//@@end
  if (!o.story) {
    if (o.i >= 0 && o.i >= FEED.shown && document.querySelector('.feed')) feedGrow(o.i + 1);
    const last = o.i >= 0 ? document.getElementById('dt-' + o.i) : null;
    document.querySelectorAll('.dp-src').forEach(t => t.classList.remove('dp-src'));
    if (last) {
      last.classList.add('dp-src'); o.tile = last;
      if (o.i !== o.first) { window.scrollTo(0, o.y); const r = last.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 90) o.y = Math.max(0, o.y + r.top - Math.max(90, (innerHeight - r.height) / 2)); }
    }
    else now = true;   /* a photo that is not in the feed as filtered: there is no tile to shrink back into */
  }
  const { el, tile } = o, ph = el.querySelector('.dp-photo') || el.querySelector('.dp-card'), done = () => { el.remove(); tile.classList.remove('dp-src'); };
  document.body.classList.remove('dp-open'); if (window.scrollY !== o.y) window.scrollTo(0, o.y);
  const b = tile.querySelector('.dimg'); if (b) b.setAttribute('aria-expanded', 'false');
  if (o.ret && document.contains(o.ret)) o.ret.focus({ preventScroll: true });
  const img0 = o.story ? tile : tile.querySelector('img');
  if (now || dpCalm() || !ph.animate || !img0) { done(); return; }
  tile.classList.remove('dp-src');   /* the tile is back underneath at once: nothing blank is left behind the shrinking card */
  const r0 = img0.getBoundingClientRect(), r1 = ph.getBoundingClientRect(), opt = { duration: DP_MS, easing: DP_EASE, fill: 'forwards' };
  el.inert = true; el.querySelector('.dp-card').style.pointerEvents = 'none';
  const big = o.story ? null : ph.querySelectorAll('img')[o.at];
  if (big) { big.style.transition = 'none'; ph.classList.add('moving'); el.querySelector('.dtop').animate([{ opacity: 1 }, { opacity: 0 }], { ...opt, duration: DP_MS * 0.5 }); }
  const a = big ? big.animate([{ transform: big.style.transform || 'none' }, { transform: dpFit(r0, r1, big) }], opt) : ph.animate([{ transform: 'none', clipPath: 'inset(0px 0px 0px 0px)' }, dpFrom(r0, r1)], opt);
  el.querySelector('.dp-back').animate([{ opacity: 1 }, { opacity: 0 }], opt);
  const dop = el.querySelector('.dopen'); if (dop) dop.animate([{ opacity: 1 }, { opacity: 0 }], { ...opt, duration: DP_MS * 0.5 });
  a.onfinish = done; setTimeout(done, DP_MS + 120);
}
/* a blue story card opens the same way: it grows from its tile into a calm card with the maker, the whole story and a few works */
function dqOpen(i) {
  if (DPO) return;
  const t = document.getElementById('dt-' + i), x = tileItems()[+i]; if (!t || !x || x.k !== 's') return;
  const m = x.m, r0 = t.getBoundingClientRect(), works = (m.portrait ? m.photos : m.photos.slice(1)), shown = works.slice(0, 4);
  const el = document.createElement('div'); el.className = 'dp'; el.id = 'dp';
  el.innerHTML = `<div class="dp-back" data-act="dpclose"></div><div class="dp-card dq-card" role="dialog" aria-modal="true" aria-label="${esc('הסיפור של ' + m.name)}">
    <div class="dq-body"><div class="face-row">${realAv(m)}<div class="dq-who"><b>${esc(m.name)}</b><div class="small muted">${esc(craftsLine(m))}${m.city ? ' · ' + esc(m.city) : ''}</div>${works.length ? `<div class="small muted">${plural(works.length, 'עבודה אחת באתר', 'עבודות באתר')}</div>` : ''}</div>${favBtn(m)}</div>
    <p class="dq-story">${esc(m.story)}</p>${shown.length ? `<div class="dq-row">${shown.map(p => `<span class="dq-th">${rImg(p, '')}</span>`).join('')}</div>` : ''}</div>
//@@live
    <div class="dq-acts"><button type="button" class="btn" data-act="rmaker" data-v="${esc(m.id)}">לפרופיל</button><button type="button" class="btn ghost dq-x" data-act="dpclose" aria-label="סגירה">${svg(UI.close)}</button></div></div>`;
//@@beta
    <div class="dq-acts"><button type="button" class="btn" data-act="rmaker" data-v="${esc(m.id)}">לפרופיל</button><button type="button" class="dq-x" data-act="dpclose" aria-label="סגירה">${svg(UI.close)}</button></div></div>`;
//@@end
  DPO = { el, tile: t, i, story: 1, y: window.scrollY, ret: document.activeElement };
  document.body.appendChild(el); document.body.classList.add('dp-open');
  pushH({ dp: 1 });
  const card = el.querySelector('.dp-card'), r1 = card.getBoundingClientRect();
  if (!dpCalm() && card.animate) {
    const o = { duration: DP_MS, easing: DP_EASE, fill: 'backwards' };
    card.animate([dpFrom(r0, r1), { transform: 'none', clipPath: 'inset(0px 0px 0px 0px)' }], o);
    el.querySelector('.dp-back').animate([{ opacity: 0 }, { opacity: 1 }], o);
  }
  const b = el.querySelector('[data-act="rmaker"]'); if (b) b.focus({ preventScroll: true });
}
document.addEventListener('keydown', e => { if (DPO && e.key === 'Escape' && document.getElementById('sheet').hidden) { e.preventDefault(); dpClose(); } });
const shuffled = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
/* ---- which photos, in what order ---- */
const FEED = { crafts: [], ws: false, area: '', q: '', note: '', shown: 30, items: [], key: '' };
const PAGE_OF = 30;
/* "new" = a photo that was not there on this phone's last visit. The first visit marks nothing */
const SEENPH_KEY = 'behazmana.seenPhotos';
const NEWPH = new Set(); let SEENPH = null;
function markNew(all) {
  if (SEENPH === null) { SEENPH = new Set(lsGet(SEENPH_KEY, Array.isArray, [])); SEENPH.first = !SEENPH.size; }
  if (!SEENPH.first) all.forEach(p => { if (!SEENPH.has(p)) NEWPH.add(p); });
  if (PV === 'admin') lsSet(SEENPH_KEY, all.slice(0, 3000));
}
const worksOf = m => m.portrait ? m.photos : m.photos.slice(1);
/* the makers take turns: whoever has had the fewest places so far goes next, and never the same maker twice in a row while anyone else is waiting.
   A maker with something new goes first, and their new photos come before the older ones */
function mixPhotos(list) {
  const q = shuffled(list).map(m => { const w = shuffled(worksOf(m)); return { m, left: w.filter(p => NEWPH.has(p)).concat(w.filter(p => !NEWPH.has(p))), used: 0, fresh: w.some(p => NEWPH.has(p)) ? 0 : 1 }; }).filter(x => x.left.length).sort((a, b) => a.fresh - b.fresh);
  const out = []; let last = null;
  for (;;) {
    let pick = null;
    for (const x of q) if (x.left.length && x !== last && (!pick || x.used < pick.used)) pick = x;
    if (!pick) pick = q.find(x => x.left.length);
    if (!pick) return out;
    out.push({ k: 'p', p: pick.left.shift(), m: pick.m }); pick.used++; last = pick;
  }
}
function baseItems() {
  const key = REAL.list.map(m => m.id + m.photos.length).join(',');
  if (DISC && DISC.key === key) return DISC.items;
  markNew(REAL.list.flatMap(worksOf));
  const ph = mixPhotos(REAL.list), stories = shuffled(REAL.list.filter(m => String(m.story || '').trim().length > 30));
  const out = [];
  ph.forEach((x, i) => { out.push(x); if (stories.length && i % 14 === 9) out.push({ k: 's', m: stories.shift() }); });
  DISC = { key, items: out }; return out;
}
const AREAS = [['north', 'צפון'], ['center', 'מרכז'], ['jerusalem', 'ירושלים והסביבה'], ['south', 'דרום']];
function areaOf(city) {
  const c = cityPoint(city); if (!c) return '';
  return c.la >= 32.5 ? 'north' : c.la < 31.55 || (c.la < 31.75 && c.lo < 34.8) ? 'south' : c.lo > 35.06 && c.la < 31.95 ? 'jerusalem' : 'center';
}
const fitsFeed = m => (!FEED.crafts.length || mcrafts(m).some(c => FEED.crafts.includes(c))) && (!FEED.ws || m.workshops) && (!FEED.area || areaOf(m.city) === FEED.area);
const feedFiltered = () => !!(FEED.crafts.length || FEED.ws || FEED.area);
/* ---- free search in the photos: a photo's name, description and tags first, then what its maker wrote and does ---- */
const photoTerms = q => parseQuery(q);
/* the forms of a written word, with the joined forms too: "קערת" meets "קערה", "עגילי" meets "עגיל" */
function photoForms(w) {
  const f = forms(w);
  if (isHe(w) && w.length >= 4) { if (w.endsWith('ת')) f.add(w.slice(0, -1) + 'ה'); if (w.endsWith('י')) f.add(w.slice(0, -1)); }
  return f;
}
function photoSearch(terms) {
  const best = fields => termScores(terms, fields);
  const found = [];
  REAL.list.filter(fitsFeed).forEach(m => {
    const mk = best([[m.name, 3], [m.city, 2], [craftsLine(m), 2], [m.story, 2], [mcrafts(m).map(c => CRAFT_WORDS[c] || '').join(' '), 1], [m.workshops ? WS_WORDS + ' ' + wsWords(m) : '', 1]]);
    let direct = 0, related = 0;
    worksOf(m).forEach(p => {
      const own = best([[capOf(m.id, p), 5], [noteOf(m.id, p), 4], [TAGS.get(p) || '', 4]]);
      if (!terms.some((t, i) => own[i] || mk[i])) return;
      const hits = terms.filter((t, i) => own.strong[i] || mk.strong[i]).length;
      const mine = own.reduce((a, b) => a + b, 0);
      found.push({ k: 'p', p, m, hits, mine, score: mine * 10 + mk.reduce((a, b) => a + b, 0), turn: mine ? direct++ : related++ });
    });
  });
  const full = found.filter(x => x.hits === terms.length), list = full.length ? full : found;
  /* the best first; between equals the makers take turns */
  list.sort((a, b) => b.hits - a.hits || b.score - a.score || a.turn - b.turn);
  const exact = list.filter(x => x.mine).length;
  FEED.note = !list.length ? '' : !full.length ? 'אין התאמה מלאה. אלה הכי קרובות.' : !exact ? 'אלה יצירות של יוצרים שמתאימים לחיפוש.' : exact < list.length ? 'קודם היצירות המתאימות, ואחריהן עוד מאותם יוצרים ותחומים.' : '';
  return list;
}
/* what the feed shows now. Every tile's number is its place in this list */
function discItems() {
  const base = baseItems(), key = [DISC.key, FEED.crafts.join(), FEED.ws, FEED.area, FEED.q, CAP.size, TAGS.size].join('|');
  if (FEED.key !== key || FEED.base !== base) {
    FEED.key = key; FEED.base = base; FEED.note = '';
    const terms = photoTerms(FEED.q);
    FEED.items = terms.length ? photoSearch(terms) : feedFiltered() ? mixPhotos(REAL.list.filter(fitsFeed)) : base;
//@@beta
    if (terms.length && !FEED.items.length) { const fix = sqFix(FEED.q); if (fix) { FEED.items = photoSearch(photoTerms(fix)); if (FEED.items.length) FEED.note = `מציג תוצאות ל״${esc(fix)}״. ${FEED.note}`.trim(); } }
//@@end
  }
  return FEED.items;
}
const storyTile = (x, i) => `<button type="button" class="dquote" id="dt-${i}" style="--i:${i % 12}" data-act="dstory" data-v="${i}" aria-haspopup="dialog"><span class="dq-head">${realAv(x.m)}<span><b>${esc(x.m.name)}</b><span class="by">${esc(craftsLine(x.m))}</span></span></span><p>${esc(excerpt(x.m.story))}</p></button>`;
const tileHTML = (x, i) => x.k === 'p' ? photoTile(x, i) : storyTile(x, i);
/* two columns, each new tile into the shorter one: the order reads from the top down, and adding more never moves what is already there */
function columnsFor(items, upto) {
  const cols = [[], []], tall = [0, 0];
  items.slice(0, upto).forEach((x, i) => {
    const z = x.k === 'p' ? sizeOf(x.p) : null, h = x.k === 's' ? 1.05 : z ? z[1] / z[0] : 1.25, c = tall[1] < tall[0] ? 1 : 0;
    cols[c].push(i); tall[c] += h + .02;
  });
  return cols;
}
const feedEnd = (items) => FEED.shown < items.length
  ? `<button type="button" class="btn block fmore" data-act="feedmore">להציג עוד</button>`
  : `<div class="fend"><p class="say">ראיתם הכול.</p><p>לא מצאתם מה שחיפשתם? כתבו מה תרצו.</p><button type="button" class="btn" data-act="tab" data-v="post">לכתוב בקשה</button></div>`;
function feedBody() {
  const items = discItems();
  if (!items.length) return `<div class="fend"><p>${FEED.q.trim() ? 'לא מצאנו יצירות לחיפוש הזה.' : 'עוד אין תמונות בסינון הזה.'}</p><button type="button" class="btn" data-act="feedall">להציג הכול</button></div>`;
  const cols = columnsFor(items, FEED.shown);
  return `${FEED.note ? `<p class="small muted fnote">${FEED.note}</p>` : ''}<div class="feed">${cols.map(c => `<div class="fcol">${c.map(i => tileHTML(items[i], i)).join('')}</div>`).join('')}</div>${feedEnd(items)}`;
}
/* more tiles are added under the ones on the screen, so nothing jumps or loads again */
function feedGrow(upto) {
  const items = discItems(), box = document.querySelector('.feed'); FEED.shown = Math.max(FEED.shown, upto);
  if (!box) return;
  const cols = columnsFor(items, FEED.shown), els = box.querySelectorAll('.fcol');
  cols.forEach((c, k) => c.forEach(i => { if (!document.getElementById('dt-' + i)) els[k].insertAdjacentHTML('beforeend', tileHTML(items[i], i)); }));
  const end = document.querySelector('.fmore, .fend'); if (end) end.outerHTML = feedEnd(items);
  localHint();
}
const feedChips = () => {
  const crafts = new Set(REAL.list.flatMap(mcrafts));
  return [['all', 'הכול'], ...Object.entries(CRAFTS).filter(([k]) => crafts.has(k)), ...(crafts.has('other') ? [['other', 'אחר']] : []), ...(REAL.list.some(m => m.workshops) ? [['workshops', 'סדנאות']] : [])];
};
const chipOn = k => k === 'all' ? !FEED.crafts.length && !FEED.ws : k === 'workshops' ? FEED.ws : FEED.crafts.includes(k);
const feedCount = () => FEED.crafts.length + (FEED.ws ? 1 : 0) + (FEED.area ? 1 : 0);
const areaChips = () => { const areas = new Set(REAL.list.map(m => areaOf(m.city))); return [['', 'כל הארץ'], ...AREAS.filter(([k]) => areas.has(k))]; };
const feedShowLabel = () => { const n = discItems().filter(x => x.k === 'p').length; return n === 1 ? 'להציג יצירה אחת' : n ? `להציג ${n} יצירות` : 'אין יצירות בסינון הזה'; };
/* one icon next to the search; every choice lives in the sheet it opens */
const feedRow = () => {
  const n = feedCount();
  return `<button type="button" class="fbtn" data-act="fsheet" aria-haspopup="dialog" aria-label="${n ? `סינון, ${n} פעילים` : 'סינון'}">${svg(UI.sliders)}${n ? `<b class="fn" aria-hidden="true">${n}</b>` : ''}</button>`;
};
function feedFilters() {
  return `<div class="fbar"><div class="search sq fsearch" role="search">${svg(UI.search)}<input id="fq" type="search" value="${esc(FEED.q)}" maxlength="80" aria-label="חיפוש ביצירות" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></div><div class="ffilters">${feedRow()}</div></div>`;
}
function feedSheet() {
  const crafts = feedChips().filter(([k]) => k !== 'all' && k !== 'workshops'), ws = REAL.list.some(m => m.workshops);
  return `<div class="sheet-body fsheet"><h2 class="sec-title">סינון</h2>
    <div role="group" aria-label="תחום"><h3>תחום <span class="small muted">אפשר כמה</span></h3><div class="ftiles">${crafts.map(([k, l]) => `<button type="button" data-act="fcraft" data-v="${k}" aria-pressed="${chipOn(k)}">${svg(UI['c_' + k] || UI.c_other)}<span>${l}</span></button>`).join('')}</div></div>
    <div role="group" aria-label="אזור"><h3>אזור</h3><div class="fopts">${areaChips().map(([k, l]) => `<button type="button" data-act="farea" data-v="${k}" aria-pressed="${FEED.area === k}">${l}</button>`).join('')}</div></div>
    ${ws ? `<div role="group" aria-label="סדנאות"><h3>סדנאות</h3><div class="fopts"><button type="button" data-act="fcraft" data-v="workshops" aria-pressed="${FEED.ws}">רק מי שמעבירים סדנאות</button></div></div>` : ''}
    <div class="ffoot"><button type="button" class="link" data-act="feedclear">לנקות</button><button type="button" class="btn" data-act="closesheet" id="f-show">${feedShowLabel()}</button></div></div>`;
}
/* the filters and the search change only the photos under them: the row keeps its place and the keyboard stays open */
function feedApply(top) {
  const box = document.getElementById('feed-area'); if (!box) return render();
  FEED.shown = PAGE_OF; box.innerHTML = feedBody();
  const row = document.querySelector('.ffilters');
  if (row) {
    const held = row.contains(document.activeElement);
    row.innerHTML = feedRow();
    if (held) row.querySelector('.fbtn').focus({ preventScroll: true });
  }
  document.querySelectorAll('.fsheet [data-act="fcraft"]').forEach(b => b.setAttribute('aria-pressed', String(chipOn(b.dataset.v))));
  document.querySelectorAll('.fsheet [data-act="farea"]').forEach(b => b.setAttribute('aria-pressed', String(FEED.area === b.dataset.v)));
  const show = document.getElementById('f-show'); if (show) show.textContent = feedShowLabel();
  const q = document.getElementById('fq'); if (q && q.value !== FEED.q) q.value = FEED.q;
  localHint(); if (top) window.scrollTo(0, 0);
}
function feedSet(patch) { Object.assign(FEED, patch); feedApply(true); }
const feedPick = v => feedSet(v === 'all' ? { crafts: [], ws: false } : v === 'workshops' ? { ws: !FEED.ws } : { crafts: FEED.crafts.includes(v) ? FEED.crafts.filter(c => c !== v) : [...FEED.crafts, v] });
let FQ_T = 0;
document.addEventListener('input', e => { const t = e.target; if (!t || t.id !== 'fq') return; clearTimeout(FQ_T); FQ_T = setTimeout(() => { if (!t.isConnected) return; FEED.q = t.value; feedApply(false); }, 200); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'fq') e.target.blur(); });
const excerpt = t => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= 110) return t; const c = t.slice(0, 110), i = c.lastIndexOf(' '); return (i > 60 ? c.slice(0, i) : c) + '…'; };
const shopHas = () => { if (!CFG_ON) return false; const st = shopState('all'); return st === 'failed' || (st === 'ready' && shopOf('all').list.length > 0); };
function discoverHTML() {
  if (!document.getElementById('disc-css')) { const st = document.createElement('style'); st.id = 'disc-css'; st.textContent = DISC_CSS; document.head.appendChild(st); }
  const st = realState();
  if (st === 'loading') return '<p class="muted ldp" role="status">טוענים</p>';
  if (st === 'failed') return '<p class="note">התמונות לא נטענו. נסו לרענן את הדף.</p>';
  if (!REAL.list.length) return emptyMakers();
  return `${feedFilters()}${localHint(true)}<div id="feed-area">${feedBody()}</div>`;
}
