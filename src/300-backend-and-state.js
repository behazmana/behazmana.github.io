<script>
/* ---------- the real backend (Supabase, free plan) ----------
   Leave SUPABASE_URL empty and the site runs with nothing behind it: the forms work but say plainly that nothing is sent.
   Fill in the three values (see SETUP-HE.md) and makers can join, requests are saved, and #admin opens the owner's screen.
   Only the public "anon" key belongs here. Never paste a secret / service_role key into this file.
   Everything the site shows is real: makers appear only after the owner approved them by hand. There is no invented content. */
/* SELLING: makers adding creations for sale. POSTS: the posts tab, a post's short name and the per-post counts. Both are hidden for now; change to true to bring one back */
/* PRELAUNCH: the floating "not open yet" note; set false on opening day. SOCIAL: full https addresses of the pages; an empty one shows no button. */
//@@live
const CONFIG = { BOT_KEY: '0x4AAAAAAG8YY6U3dKI9FfJV', BOT_WAIT: true, PHOTOS_URL: 'https://photos.behazmana1.workers.dev', PHOTOS_SPARE: '', SELLING: false, POSTS: false, CAPTIONS: true, AUTO_TAGS: true, SUPABASE_URL: 'https://ierrrodoriperjrmfbun.supabase.co', SUPABASE_ANON_KEY: 'sb_publishable_Vdh0fFHScU2-vwiyqXCpPw_tVX00CJG', ADMIN_EMAIL: 'behazmana1@gmail.com', WAITLIST: false, CODE_LOGIN: true, PRELAUNCH: true, SOCIAL: { instagram: 'https://www.instagram.com/behazmana/', facebook: '' } };   /* true: visitors see only the waiting page (sign-up for makers and buyers); the owner sees the whole site. Set false to open the site to everyone. */
//@@beta
const CONFIG = { BOT_KEY: '0x4AAAAAAG8YY6U3dKI9FfJV', PHOTOS_URL: 'https://photos-beta.behazmana1.workers.dev', PHOTOS_SPARE: '', SELLING: false, POSTS: false, CAPTIONS: true, AUTO_TAGS: true, SUPABASE_URL: 'https://synktaichklzhrwugneo.supabase.co', SUPABASE_ANON_KEY: 'sb_publishable_i1iIjmrPceFAf-TQL6iAmg_D1KtyKw6', ADMIN_EMAIL: 'behazmana1@gmail.com', WAITLIST: false, CODE_LOGIN: true, PRELAUNCH: true, SOCIAL: { instagram: 'https://www.instagram.com/behazmana/', facebook: '' } };   /* true: visitors see only the waiting page (sign-up for makers and buyers); the owner sees the whole site. Set false to open the site to everyone. */
//@@end

const CRAFTS = { wood: 'עץ', leather: 'עור', ceramic: 'קרמיקה', jewelry: 'תכשיטים', metal: 'מתכת', glass: 'זכוכית', textile: 'בדים', paper: 'נייר', art: 'ציור' };
const UI = {
//@@live
  cal: '<rect x="3.5" y="5" width="17" height="15.500"/><path d="M3.500 10h17M8 2.500v4M16 2.500v4M8 14h.01M12 14h.01M16 14h.01M8 17.300h.01M12 17.300h.01"/>',
//@@end
  share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/>',
  back: '<path d="M9 6l6 6-6 6"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', map: '<path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>', list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="3"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  home: '<path d="M4 11l8-7 8 7v9H4z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  sliders: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  c_wood: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><path d="M12 12h.01"/>',
  c_leather: '<rect x="3" y="6" width="18" height="13"/><path d="M3 10.5h18M15.5 15h2.5"/>',
  c_ceramic: '<path d="M5.5 5h10.5v9a5.25 5.25 0 0 1-10.5 0z"/><path d="M16 7.5h1.5a2.5 2.5 0 0 1 0 5H16"/>',
  c_jewelry: '<path d="M8 2.5h8L19 6.5l-7 5-7-5z"/><path d="M5 6.5h14"/><circle cx="12" cy="17" r="4.5"/>',
  c_metal: '<g transform="rotate(-40 12 12)"><rect x="4.5" y="3" width="15" height="6"/><path d="M12 9v12.5"/></g>',
  c_glass: '<path d="M7 3h10l-1 7a4 4 0 0 1-8 0z"/><path d="M12 14v7M8.5 21h7"/>',
  c_textile: '<path d="M4 6c3-2 5 2 8 0s5-2 8 0v12c-3-2-5 2-8 0s-5-2-8 0z"/>',
  c_paper: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  c_art: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="9.5" cy="7" r=".8"/><circle cx="14.5" cy="7" r=".8"/>',
  c_other: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
//@@beta
  hist: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
//@@end
  s_ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  s_tt: '<path d="M14 3v12a4 4 0 1 1-4-4"/><path d="M14 3c.4 3 2.4 4.8 5.5 5"/>',
  s_fb: '<path transform="translate(1.5 1.5) scale(.875)" style="fill:currentColor;stroke:none" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>',
  s_web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9S9.500 5.600 12 3z"/>',
  grid: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  heart: '<path d="M12 19.5c-4.6-3.3-7-6-7-9a3.8 3.8 0 0 1 7-2 3.8 3.8 0 0 1 7 2c0 3-2.4 5.7-7 9z"/>',
//@@beta
  bookmark: '<path d="M6.500 3.500h11v17l-5.500-4.200-5.500 4.200z"/>',
  image: '<rect x="3.500" y="5" width="17" height="14" rx="1.500"/><circle cx="9" cy="10.500" r="1.800"/><path d="M20.500 16l-5-5-8.500 8"/>',
//@@end
  mail: '<rect x="3" y="5" width="18" height="14"/><path d="M3 7l9 6 9-6"/>',
  wa: '<path transform="translate(1.2 1.2) scale(.9)" style="fill:currentColor;stroke:none" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>'
};
Object.assign(UI, {
//@@live
  camera: '<path d="M3.5 8h3.5l2-3h6l2 3h3.5v11.5h-17z"/><circle cx="12" cy="13.2" r="3.6"/>',
//@@beta
  cal: '<rect x="3.5" y="5" width="17" height="15.500"/><path d="M3.500 10h17M8 2.500v4M16 2.500v4M8 14h.01M12 14h.01M16 14h.01M8 17.300h.01M12 17.300h.01"/>',
//@@end
  copy: '<rect x="9" y="9" width="11" height="11"/><path d="M5 15H4V4h11v1"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  print: '<path d="M7 9V4h10v5M7 17H4V9h16v8h-3"/><path d="M7 14h10v6H7z"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15"/><circle cx="9" cy="10" r="1.8"/><path d="M5 18l5-5 3 3 3-3 3.5 3.5"/>',
  text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  layers: '<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>',
  paper: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  layout: '<rect x="4" y="3.5" width="16" height="17"/><path d="M4 10h16M10 10v10.5"/>',
  minus: '<path d="M5 12h14"/>',
  eyeoff: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><path d="M4 20L20 4"/>',
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h11a5 5 0 0 1 0 10"/>'
});
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const initials = name => String(name).trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('');
const hasCraft = c => Object.prototype.hasOwnProperty.call(CRAFTS, c);
const craftName = c => Object.prototype.hasOwnProperty.call(CRAFTS, c) ? CRAFTS[c] : c === 'other' ? 'אחר' : esc(String(c).slice(0, 30));
/* a maker who picked "other" writes their own craft (craft_other). It comes from the database and from a form, so it is cleaned the same way both times:
   tags, control characters and line breaks become spaces, invisible direction marks and angle brackets go, spaces collapse, 40 characters at most. */
const cleanOther = s => Array.from(String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff<>]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 40).join('').trim();
/* every craft a maker works in (the older rows have only the one in craft) and the same as one line of text */
const THEMES = { stone: { l: 'אבן', b: '#dbdccb', t: '#191c13', s: '#4b4f40' }, olive: { l: 'זית', b: '#d3e1bd', t: '#191c13', s: '#3d462f' }, clay: { l: 'חימר', b: '#933d1c', t: '#fbfaf6', s: '#f3dfd6' }, blue: { l: 'כחול', b: '#1040c3', t: '#fbfaf6', s: '#dfe3ef' }, ink: { l: 'שחור זית', b: '#191c13', t: '#fbfaf6', s: '#d3e1bd' }, sand: { l: 'חול', b: '#e8dcc0', t: '#191c13', s: '#5a4e2e' }, mist: { l: 'ערפל', b: '#d5dad6', t: '#191c13', s: '#3f4a44' }, sage: { l: 'מרווה', b: '#b8c4a5', t: '#191c13', s: '#2f3a26' }, moss: { l: 'אזוב', b: '#a9b58a', t: '#191c13', s: '#2a3320' }, straw: { l: 'קש', b: '#e0cf94', t: '#191c13', s: '#5a4a14' }, ochre: { l: 'אוכרה', b: '#dfb86a', t: '#191c13', s: '#4f3600' }, honey: { l: 'דבש', b: '#e2b24f', t: '#191c13', s: '#4a3200' }, peach: { l: 'אפרסק', b: '#efc3a5', t: '#191c13', s: '#6a3420' }, blush: { l: 'סומק', b: '#ecc9bd', t: '#191c13', s: '#6a3a2c' }, rose: { l: 'ורד', b: '#dba9a0', t: '#191c13', s: '#5e2a22' }, lilac: { l: 'לילך', b: '#cfc6d6', t: '#191c13', s: '#4a3f5a' }, sky: { l: 'שמיים', b: '#bccbdc', t: '#191c13', s: '#2c3f5e' }, sea: { l: 'ים', b: '#b4cdc6', t: '#191c13', s: '#244640' }, brick: { l: 'לבנה', b: '#8a3a2a', t: '#fbfaf6', s: '#f1d9cf' }, rust: { l: 'חלודה', b: '#a04b24', t: '#fbfaf6', s: '#f6e0d2' }, wine: { l: 'יין', b: '#6e2b3a', t: '#fbfaf6', s: '#ecd3d9' }, plum: { l: 'שזיף', b: '#5b3a5a', t: '#fbfaf6', s: '#e6d5e5' }, night: { l: 'כחול לילה', b: '#1c2e5e', t: '#fbfaf6', s: '#d5dcf0' }, teal: { l: 'טורקיז כהה', b: '#1f5a5a', t: '#fbfaf6', s: '#cfe6e3' }, pine: { l: 'אורן', b: '#2d4a34', t: '#fbfaf6', s: '#d3e4d6' }, deepolive: { l: 'זית כהה', b: '#55612f', t: '#fbfaf6', s: '#e3e9cf' }, umber: { l: 'אדמה', b: '#5a3d2a', t: '#fbfaf6', s: '#ecdccf' }, slate: { l: 'צפחה', b: '#3e4650', t: '#fbfaf6', s: '#d9dee3' } };
const themeKey = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(THEMES, k) ? k : 'stone';
const themeOf = m => THEMES[themeKey(m && m.theme)];
const themeVars = m => { const t = themeOf(m); return `--tb:${t.b};--tt:${t.t};--ts:${t.s}`; };
const mcrafts = m => (Array.isArray(m.crafts) && m.crafts.length ? m.crafts : [m.craft]).filter(Boolean);
const craftsLine = m => { const o = m.craftOther != null ? m.craftOther : m.other != null ? m.other : m.craft_other; return [...new Set(mcrafts(m).map(c => craftText(c, o)))].join(', '); };
/* the craft as plain text (escape it where it is used): "other" shows the maker's own word, or "אחר" when it is missing */
const craftText = (c, other) => c === 'other' ? (cleanOther(other) || 'אחר') : Object.prototype.hasOwnProperty.call(CRAFTS, c) ? CRAFTS[c] : String(c).slice(0, 30);
const plural = (n, one, many, none) => n === 0 && none ? none : n === 1 ? one : `${n} ${many}`;

/* ---------- this device only: what you sent, and whether you already joined. Every read survives garbage and private mode ---------- */
const lsGet = (k, ok, dflt) => { try { const raw = localStorage.getItem(k); if (raw == null) return dflt; const v = JSON.parse(raw); return ok(v) ? v : dflt; } catch (e) { return dflt; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return localStorage.getItem(k) !== null; } catch (e) { return false; /* private mode: keep it for this visit only */ } };
const MINE_KEY = 'behazmana.mine', JOINED_KEY = 'behazmana.joined';
let MINE = lsGet(MINE_KEY, Array.isArray, []).filter(x => x && typeof x.t === 'string' && typeof x.d === 'string').map(x => ({ t: x.t.slice(0, 120), d: x.d.slice(0, 40) })).slice(0, 30);
let JOINED = lsGet(JOINED_KEY, v => v === true, false);
const dateHe = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('he-IL'); };

/* ---------- state and navigation ----------
   S.stack is the trail of screens. Every step forward is also a browser history entry, so the phone's back button
   walks the same trail (and closes an open sheet first). Switching tabs replaces the entry instead of adding one. */
//@@live
const S = { stack: [{ s: 'home' }], sq: '', mcraft: 'all', scraft: 'all' };
//@@beta
const S = { stack: [{ s: 'home' }], sq: '', sqc: '', sqt: null, mcraft: 'all', scraft: 'all' };
//@@end
const cur = () => S.stack[S.stack.length - 1];
let HN = 0, BH = 1, RENDERED = '', BOOTED = false;     // HN: history entries above the first one; BH: the first entry is home
const snap = () => S.stack.map(x => ({ ...x }));
const hState = extra => ({ bz: 1, stack: snap(), n: HN, bh: BH, ...extra });
function pushH(extra) { HN++; try { history.pushState(hState(extra), ''); } catch (e) { /* history unavailable: the in-app back still works */ } }
function replaceH(url) { try { history.replaceState(hState(), '', url); } catch (e) { /* ignore */ } }
const gated = () => cur().s === 'join' && !!cur().gate;
function go(s, p = {}) { S.stack.push({ s, ...p }); pushH(); render(true); }
function back() {
  if (gated()) return;
  if (history.state && history.state.bz && HN > 0) { history.back(); return; }
  S.stack = S.stack.length > 1 ? S.stack.slice(0, -1) : [{ s: 'home' }]; replaceH(); render(true);
}
function tab(s) {
  /* a new order of makers on each visit, but not when coming back to a place further down the page */
  const left = SCROLLS[JSON.stringify(s === 'home' ? [{ s }] : [{ s: 'home' }, { s }])];
  if ((s === 'home' || s === 'makers') && !(left > 60 && cur().s !== s)) remix();
  if (s === 'home') {
    if (HN > 0 && BH && history.state && history.state.bz) { history.go(-HN); return; }
    S.stack = [{ s: 'home' }]; BH = 1; replaceH(location.pathname + location.search); render(true); return;
  }
  const was = S.stack.length; S.stack = [{ s: 'home' }, { s }];
  if (was === 1 && cur().s !== S.stack[0].s) pushH(); else replaceH();
  render(true);
}
window.addEventListener('popstate', e => {
  const st = e.state, sheetOpen = !document.getElementById('sheet').hidden;
  if (DPO && !(st && st.dp)) { dpHide(DPN); DPN = false; }
  if (sheetOpen) hideSheet(SHEET_NOW); SHEET_NOW = false;
  if (SHEET_THEN) { const fn = SHEET_THEN; SHEET_THEN = null; setTimeout(fn, 0); return; }   /* the sheet closed on the way to another screen: that step comes next */
  if (st && st.bz) HN = st.n;
  /* someone who came to sign up stays on the form until they send it: back does not leave it */
  if (gated()) { if (!st || !st.bz || st.n < 1) { HN = 1; try { history.pushState(hState(), ''); } catch (x) { /* ignore */ } } return; }
  if (st && st.bz && Array.isArray(st.stack) && st.stack.length) { S.stack = st.stack.map(x => ({ ...x })); BH = st.bh; } else { S.stack = mpSlug() !== null ? [{ s: 'mpage', slug: mpSlug() }] : [{ s: 'home' }]; HN = 0; }
  if (JOINED && gated()) S.stack = [{ s: 'home' }];
  if (!SCREENS[cur().s]) S.stack = [{ s: 'home' }];
  if (JSON.stringify(S.stack) === RENDERED) return;   /* only a sheet closed: leave the screen (and what was typed in it) alone */
  render(true);
});
/* reviews of a maker: shown after the owner approves them */
const RV = {};
async function loadReviews(id) {
  if (!SB || RV[id]) return; RV[id] = { st: 'loading', list: [] };
  const ask = cols => dbq(s => s.from('public_reviews').select(cols).eq('maker_id', id).order('created_at', { ascending: false }).limit(30));
  let r = RV_PH === false ? { error: true } : await ask('id,name,stars,body,created_at,photos');
  if (r.error) { r = await ask('id,name,stars,body,created_at'); if (!r.error) RV_PH = false; } else RV_PH = true;
  RV[id] = r.error || !Array.isArray(r.data) ? { st: 'failed', list: [] } : { st: 'ready', list: r.data.map(x => ({ id: String(x.id), name: cleanText(x.name, 60), stars: Math.min(5, Math.max(1, (+x.stars) | 0)), body: cleanBlock(x.body, 800), at: String(x.created_at || ''), photos: rvPaths(x.photos) })) };
  if (cur().s === 'rmaker' && cur().id === id) render(); else meRedraw();
}
function reviewsHTML(m) {
  if (!CFG_ON) return '';
  if (!RV[m.id]) setTimeout(() => loadReviews(m.id), 0);
  if (RV_AUTO === m.id && RV[m.id] && RV[m.id].st !== 'loading') { RV_AUTO = ''; setTimeout(() => ACT.rvwrite(m.id), 250); }
  const rv = RV[m.id] || { st: 'loading', list: [] }, n = rv.list.length, avg = n ? (rv.list.reduce((a, x) => a + x.stars, 0) / n).toFixed(1).replace('.0', '') : '';
  const slip = x => `<article class="rv-slip">${rvStars(x.stars)}${x.body ? `<p class="rv-q" dir="auto">${esc(x.body)}</p>${x.body.length > 140 ? '<button type="button" class="rv-more" data-act="rvmore" aria-expanded="false">להמשך</button>' : ''}` : ''}${rvPics(x.photos)}
      <div class="rv-who"><span class="rv-av" aria-hidden="true">${esc(Array.from(x.name || 'ל')[0])}</span><div><b dir="auto">${esc(rvName(x.name))}</b><span>${esc(rvMonth(x.at))}</span></div></div></article>`;
  return `<section aria-labelledby="h-rv"><div class="sec-head"><h2 class="sec-title" id="h-rv">${n ? 'מה לקוחות כתבו' : 'ביקורות'}</h2></div>
    ${rv.st === 'loading' ? '<p class="muted ldp" role="status">טוענים...</p>' : n ? `<div class="rv-sum">${rvStars(Math.round(+avg))}<span>${plural(n, 'ביקורת אחת', 'ביקורות')}</span></div>
    <div class="rv-rail bleed${n === 1 ? ' one' : ''}" tabindex="0" aria-label="ביקורות, אפשר להחליק לצד">${rv.list.map(slip).join('')}</div>
    ${n > 1 && n <= 12 ? `<div class="rv-dots" aria-hidden="true">${rv.list.map((x, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : '<div style="height:16px"></div>'}` : '<p class="rv-none">עוד אין ביקורות. אפשר להיות הראשונים לספר איך היה.</p>'}
    <button type="button" class="btn ghost block" data-act="rvwrite" data-v="${esc(m.id)}">לכתוב ביקורת</button></section>`;
}
/* reviews: small drawn stars, the writer's name, the month it was written */
const RV_STAR = '<path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z" stroke-linejoin="round"/>';
const rvStars = k => `<span class="rv-stars" role="img" aria-label="${k} כוכבים מתוך 5">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 24 24"${i > k ? ' class="o"' : ''}>${RV_STAR}</svg>`).join('')}</span>`;
const rvName = s => !s || s === 'לקוח' ? 'לקוח/ה' : s;
/* photos in reviews (supabase/add-review-photos.sql): a public bucket; they show at once, the owner can remove them in #admin */
const RVB = 'review-photos', RV_PH_MAX = 3;
let RV_PH = null;                 // does the database keep review photos? (null: not asked yet)
let RVF = [];                     // the photos picked in the open review sheet: { blob, url }, waiting on the phone until sending
const rvPaths = a => Array.isArray(a) ? a.filter(p => okPath(p) && /^v\//.test(p)).slice(0, RV_PH_MAX) : [];
const rvPics = L => L && L.length ? `<div class="rv-pics">${L.map((p, i) => `<a href="${esc(photoURL(p, RVB))}" target="_blank" rel="noopener" aria-label="${esc('תמונה ' + (i + 1) + ' מהביקורת, בגודל מלא')}">${rImg(p, '', RVB, true)}</a>`).join('')}</div>` : '';
const rvPhInner = () => `<div class="refrow">${RVF.map((x, i) => `<div class="art"><img src="${esc(x.url)}" alt="${esc('תמונה ' + (i + 1))}" decoding="async" draggable="false"><button type="button" class="rm" data-act="rvphrm" data-v="${i}" aria-label="${esc('הסרת תמונה ' + (i + 1))}">${svg(UI.close)}</button></div>`).join('')}</div>
//@@live
  ${RVF.length < RV_PH_MAX ? `<button type="button" class="btn ghost small rv-phadd" data-act="rvphadd" aria-expanded="false" aria-controls="rv-phmenu">${svg(UI.image)}הוספת תמונה</button>
  <div class="refadd" id="rv-phmenu" hidden><button type="button" class="btn ghost small" data-act="rvcam">${svg(UI.camera)}צילום</button><button type="button" class="btn ghost small" data-act="rvgal">${svg(UI.image)}מהגלריה</button></div>` : `<p class="small muted">הגעתם ל־${RV_PH_MAX} תמונות.</p>`}`;
//@@beta
  ${RVF.length < RV_PH_MAX ? `<button type="button" class="btn ghost small rv-phadd" data-act="rvgal">${svg(UI.image)}הוספת תמונה</button>` : `<p class="small muted">הגעתם ל־${RV_PH_MAX} תמונות.</p>`}`;
//@@end
function rvPhDraw() { const b = document.getElementById('rv-phbox'); if (b) b.innerHTML = rvPhInner(); }
async function rvAddFiles(files) {
  const msg = document.getElementById('rv-phmsg'), notes = [];
  if (msg) msg.textContent = 'מכינים את התמונות...';
  for (const file of files) {
    if (RVF.length >= RV_PH_MAX) { notes.push(`אפשר עד ${RV_PH_MAX} תמונות. את השאר לא הוספנו.`); break; }
    const x = await refPrep(file); if (x) RVF.push(x); else notes.push(`לא הצלחנו לקרוא את ${fileLabel(file)}. נסו תמונה אחרת.`);
  }
  if (msg) msg.textContent = notes.join(' ');
  rvPhDraw();
}
function rvPhReset() { RVF.forEach(x => { try { URL.revokeObjectURL(x.url); } catch (e) { /* gone already */ } }); RVF = []; }
const rvMonth = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }); };
/* the dots under the rail follow the slip in view */
document.addEventListener('scroll', e => {
  const r = e.target; if (!r || !r.classList || !r.classList.contains('rv-rail')) return;
  const dots = r.nextElementSibling && r.nextElementSibling.classList.contains('rv-dots') ? r.nextElementSibling.children : null, first = r.firstElementChild; if (!dots || !first) return;
  const max = r.scrollWidth - r.clientWidth, i = max > 4 && Math.abs(r.scrollLeft) >= max - 4 ? dots.length - 1 : Math.round(Math.abs(r.scrollLeft) / (first.offsetWidth + 12));
  Array.from(dots).forEach((d, k) => d.classList.toggle('on', k === i));
}, true);
document.addEventListener('change', e => { const t = e.target, row = t && t.name === 'stars' && t.closest('.rv-pick-row'); if (row) row.dataset.v = t.value; });
//@@live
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
//@@end
const FLYER_CSS = `#flyer{display:none}
/* the editor: a slim top bar, the sign always in view (scaled to fit), and a small control area that scrolls inside itself */
#flyer.show{display:grid;grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr);grid-template-areas:"top" "stage" "panel";position:fixed;left:0;right:0;top:0;height:100vh;height:100dvh;z-index:9999;background:var(--ground);color:var(--ink);overflow:hidden}
#flyer .fe-top{grid-area:top;display:flex;align-items:center;gap:10px;padding:calc(6px + env(safe-area-inset-top,0px)) 10px 6px;background:var(--paper)}
//@@live
#flyer .fl-x{flex:none;width:44px;height:44px;padding:0;border:0;background:var(--ground);color:var(--ink);display:grid;place-items:center}
//@@beta
#flyer .fl-x{flex:none;width:44px;height:44px;padding:0;border:0;background:none;color:var(--ink);display:grid;place-items:center}
//@@end
#flyer .fl-x svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}
#flyer .fl-title{flex:1;min-width:0;margin:0;font:700 17px var(--body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#flyer .fl-go{flex:none;min-height:44px;padding:8px 14px;font-size:15px;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
#flyer .fl-go svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linejoin:round}
#flyer .fe-stage{grid-area:stage;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 12px 4px;min-height:0;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#flyer .fe-fit{position:relative;flex:none;width:calc(794px * var(--z,.4));height:calc(1122px * var(--z,.4));direction:ltr}
#flyer .fe-hint{flex:none;margin:0;min-height:20px;max-width:100%;font-size:12.5px;line-height:1.35;color:var(--muted);text-align:center;direction:rtl}
#flyer .fe-hint.warn{color:var(--clay-text);font-weight:700}
#flyer .fe-ov{position:absolute;inset:0;pointer-events:none}
#flyer .fe-box{position:absolute;border:2px solid #1040c3;outline:2px solid #fff}
#flyer .fe-box.bad{border-color:#b3261e;border-style:dashed;border-width:3px}
#flyer .fe-handle{position:absolute;left:-22px;bottom:-22px;width:44px;height:44px;pointer-events:auto;cursor:nesw-resize;touch-action:none}
#flyer .fe-handle::after{content:"";position:absolute;inset:13px;background:#1040c3;border:3px solid #fff;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,.35)}
#flyer .fe-guide{position:absolute;background:#e0007a;pointer-events:none}
#flyer .fe-guide.gx{top:0;bottom:0;width:1px}
#flyer .fe-guide.gy{left:0;right:0;height:1px}
#flyer .fe-panel{grid-area:panel;display:flex;flex-direction:column;height:clamp(204px,33vh,268px);height:clamp(204px,33dvh,268px);min-height:0;background:var(--paper);padding-bottom:env(safe-area-inset-bottom,0px);box-shadow:0 -1px 0 var(--tone)}
#flyer .fe-tabs{flex:none;display:flex;gap:2px;padding:3px 4px;border-top:1px solid var(--tone)}
#flyer .fl-tab,#flyer .fl-tool{flex:1;min-width:0;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:4px 2px;border:0;background:none;color:var(--muted);font:700 12px/1.1 var(--body);white-space:nowrap}
#flyer .fl-tool{color:var(--ink)}
#flyer .fl-tab svg,#flyer .fl-tool svg{width:22px;height:22px;flex:none;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#flyer .fl-tab[aria-selected="true"]{color:var(--ink);background:var(--ground);box-shadow:inset 0 -3px 0 var(--stamp)}
#flyer .fl-tool[data-primary]{color:var(--stamp-text)}
#flyer .fl-tool:disabled{opacity:.35}
#flyer .fl-tool:focus-visible{outline:3px solid var(--stamp);outline-offset:-3px}
#flyer .fl-pics{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;flex:none;padding:3px}
#flyer .fl-pic{position:relative;aspect-ratio:1;padding:0;border:0;background:var(--ground);overflow:hidden}
#flyer .fl-pic img{width:100%;height:100%;object-fit:cover;display:block;opacity:.6}
#flyer .fl-pic[aria-pressed="true"] img{opacity:1}
#flyer .fl-pic[aria-pressed="true"]{box-shadow:0 0 0 3px var(--stamp)}
#flyer .fl-pic b{position:absolute;top:0;right:0;min-width:22px;line-height:22px;background:var(--stamp);color:var(--on-dark);font-size:13px}
#flyer .fl-pic:focus-visible{outline:3px solid var(--ink);outline-offset:1px}
#flyer .fe-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;display:flex;flex-direction:column;align-items:stretch;gap:12px;padding:12px 12px 14px}
#flyer .fl-grp{display:flex;flex-direction:column;gap:6px;border:0;margin:0;padding:0;min-width:0}
#flyer .fl-lbl{font-size:13px;color:var(--muted);padding:0}
#flyer .fl-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#flyer .fl-chip{border:0;min-height:44px;min-width:44px;padding:8px 14px;background:var(--ground);color:var(--ink);font:700 14px/1.2 var(--body);display:inline-flex;align-items:center;justify-content:center;gap:6px;text-align:center;clip-path:polygon(8px 0,100% 0,100% 100%,0 100%,0 8px)}
#flyer .fl-chip:focus-visible,#flyer .fl-tab:focus-visible,#flyer .fl-x:focus-visible{clip-path:none;outline:3px solid var(--stamp);outline-offset:1px}
#flyer .fl-chip[aria-pressed="true"]{background:var(--ink);color:var(--paper)}
#flyer .fl-chip[data-tog]::before{content:"";flex:none;width:12px;height:12px;box-shadow:inset 0 0 0 1.5px currentColor}
#flyer .fl-chip[data-tog][aria-pressed="true"]::before{content:"✓";box-shadow:none;line-height:12px;font-size:14px}
#flyer .fl-chip:disabled{opacity:.4}
#flyer .fl-chip.go{background:var(--stamp);color:var(--on-dark)}
#flyer .fl-designs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#flyer .fl-designs .fl-chip{flex-direction:column;gap:5px;padding:7px 2px;font-size:12px}
#flyer .fl-mini{width:26px;height:36px;box-shadow:0 0 0 1px rgba(125,125,110,.55)}
#flyer .fl-mini.d1{background:linear-gradient(#1040c3,#1040c3) 50% 78%/18px 7px no-repeat,linear-gradient(#a98a66,#a98a66) 50% 42%/18px 10px no-repeat,#fbfaf6}
#flyer .fl-mini.d2{background:linear-gradient(#a98a66,#a98a66) top/100% 56% no-repeat,linear-gradient(#1040c3,#1040c3) 50% 84%/12px 7px no-repeat,#fbfaf6}
#flyer .fl-mini.d3{background:linear-gradient(#fbfaf6,#fbfaf6) 50% 40%/18px 8px no-repeat,linear-gradient(#fbfaf6,#fbfaf6) 50% 82%/10px 7px no-repeat,#1040c3}
#flyer .fl-mini.d4{background:linear-gradient(90deg,transparent 12px,#fbfaf6 12px 14px,transparent 14px) top/100% 18px no-repeat,linear-gradient(#a98a66,#a98a66) top/100% 18px no-repeat,#d3dfba}
#flyer .fl-in{width:100%;min-height:44px;border:0;background:var(--ground);color:var(--ink);font:400 16px var(--body);padding:8px 12px;border-radius:0;-webkit-user-select:text;user-select:text}
#flyer .fl-in:focus-visible{outline:3px solid var(--stamp);outline-offset:-1px}
#flyer .fl-tip{font-size:12.5px;line-height:1.4;color:var(--muted);margin:0}
#flyer .fe-selname{margin:0;font:700 16px var(--body)}
@media (min-width:860px){
  #flyer.show{grid-template-columns:384px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:"top top" "panel stage"}
  #flyer .fe-top{padding-inline:16px}
  #flyer .fe-panel{height:auto;box-shadow:none}
  #flyer .fe-stage{padding:22px 22px 10px}
}
/* while typing with the phone keyboard open there is little height: the controls take less of it */
#flyer.fe-kb .fe-panel{height:150px}
#flyer.fe-kb .fe-tabs,#flyer.fe-kb .fe-selname,#flyer.fe-kb .fe-hint{display:none}
/* the sign itself: one A4 page of 794 x 1122 units. A5 is the same page, printed smaller */
#flyer .fl-page{position:absolute;left:0;top:0;width:794px;height:1122px;overflow:hidden;box-sizing:border-box;transform-origin:0 0;transform:scale(var(--z,.4));background:#fbfaf6;color:#1c2116;font-family:var(--body);box-shadow:0 10px 30px rgba(31,34,24,.25);direction:rtl;text-align:start;cursor:grab}
#flyer .fl-page *{box-sizing:border-box}
#flyer .fl-page img{display:block;pointer-events:none;-webkit-user-drag:none}
#flyer .fl-page img[data-el]{pointer-events:auto}
#flyer .fl-page [data-el]:focus{outline:none}
#flyer .fl-page [data-el]:not(.f-st){position:relative}
#flyer .fl-page .f-qr{z-index:6}
#flyer .f-line{flex:none;align-self:center;width:fit-content;max-width:100%;text-align:center;text-wrap:balance;font-family:var(--display);font-size:calc(64px * var(--k,1));line-height:1.02;font-weight:700;background:#fbfaf6;color:#1c2116;padding:10px 24px 12px;border:3px dashed #1040c3;overflow-wrap:anywhere}
#flyer .f-line.s{font-size:calc(46px * var(--k,1))}
#flyer .f-nm{width:fit-content;max-width:100%;font-family:var(--display);font-size:calc(var(--fs) * var(--k,1));line-height:.86;font-weight:700;letter-spacing:0;overflow-wrap:anywhere}
#flyer .f-wh{width:fit-content;max-width:100%;font-size:30px;line-height:1.2}
#flyer .f-ctx{width:fit-content;max-width:100%}
#flyer .f-cta{font-family:var(--display);font-size:calc(54px * var(--k,1));line-height:.95;font-weight:700;overflow-wrap:anywhere}
#flyer .f-sub{font-size:calc(24px * var(--k,1));line-height:1.3;margin-top:12px;overflow-wrap:anywhere}
#flyer .f-qr{background:#fff;padding:12px;flex:none}
#flyer .f-qr svg{display:block;width:100%;height:auto}
#flyer .f-ft{flex:none;width:fit-content;max-width:100%;font-size:20px;letter-spacing:.02em}
/* 1: the order slip */
#flyer .v1{padding:58px 58px 46px;display:flex;flex-direction:column;justify-content:space-between;gap:16px}
#flyer .v1::before{content:"";position:absolute;inset:22px;border:3px dashed #1040c3;pointer-events:none}
#flyer .v1 .f-top{flex:none;display:flex;justify-content:space-between;align-items:flex-start}
#flyer .v1 .f-top img{width:150px;aspect-ratio:466/302;height:auto;object-fit:contain}
#flyer .v1 .f-hero{flex:none;display:flex;gap:30px;align-items:flex-end}
#flyer .v1 .f-hero .f-ph{width:calc(280px * var(--k,1));height:calc(280px * var(--k,1));flex:none;background:#dbdccb;padding:10px}
#flyer .v1 .f-hero .f-ph img{width:100%;height:100%;object-fit:cover}
#flyer .v1 .f-hero .f-tx{flex:1;min-width:0}
#flyer .v1 .f-works{flex:0 1 165px;min-height:90px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:minmax(0,1fr);gap:12px}
#flyer .v1 .f-works img{width:100%;height:100%;min-height:0;object-fit:cover}
#flyer .v1 .f-bot{flex:none;display:flex;gap:30px;align-items:center}
#flyer .v1 .f-qr{width:calc(290px * var(--kq,1));border:4px solid #1040c3}
/* 2: one large picture */
#flyer .v2{display:flex;flex-direction:column}
#flyer .v2 .f-big{flex:0 1 590px;min-height:300px;background:#d3dfba}
#flyer .v2 .f-big img.f-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#flyer .v2 .f-big .f-st{position:absolute;top:34px;inset-inline-start:34px;width:92px;aspect-ratio:4/5;object-fit:contain;transform:rotate(-4deg)}
#flyer .v2 .f-big .f-init{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;font:700 420px/1 var(--display);color:rgba(31,34,24,.16)}
#flyer .v2 .f-card{flex:none;margin:-110px 48px 0;background:#fbfaf6;padding:26px 34px 22px;z-index:1}
#flyer .v2 .f-line{margin:16px 48px 0;max-width:calc(100% - 96px)}
#flyer .v2 .f-line.p-top{margin:18px 48px}
#flyer .v2 .f-line.p-top + .f-big + .f-card{position:relative}
#flyer .v2 .f-line.p-bot{margin:0 48px 14px}
#flyer .v2 .f-bot{flex:1 0 auto;display:flex;gap:34px;align-items:center;padding:12px 48px}
#flyer .v2 .f-qr{width:calc(270px * var(--kq,1))}
#flyer .v2 .f-ft{margin:0 48px 30px;align-self:flex-start;color:#4b4f40}
/* 3: type only, in the stamp blue */
#flyer .v3{background:#1040c3;color:#fbfaf6;padding:64px 64px 52px;display:flex;flex-direction:column;justify-content:space-between;gap:20px}
#flyer .v3::before{content:"";position:absolute;inset:22px;border:3px dashed rgba(242,241,238,.85);pointer-events:none}
#flyer .v3>*{flex:none}
#flyer .v3 .f-lg{width:190px;aspect-ratio:466/302;height:auto;align-self:flex-start;object-fit:contain;filter:brightness(0) invert(1)}
#flyer .v3 .f-nm{color:#fbfaf6}
#flyer .v3 .f-wh{color:#d3dfba;margin-top:18px;font-size:34px}
#flyer .v3 .f-bot{display:flex;gap:34px;align-items:center}
#flyer .v3 .f-qr{width:calc(300px * var(--kq,1))}
#flyer .v3 .f-sub{color:#dfe3ef}
#flyer .v3 .f-ft{color:#d3dfba;margin-top:26px}
/* 4: a collage */
#flyer .v4{display:flex;flex-direction:column;background:#d3dfba}
#flyer .v4 .f-mos{flex:0 1 560px;min-height:280px;display:grid;grid-auto-rows:minmax(0,1fr);gap:6px;background:#fbfaf6}
#flyer .v4 .f-mos img{width:100%;height:100%;object-fit:cover;min-height:0}
#flyer .v4 .n1{grid-template-columns:1fr}
#flyer .v4 .n2{grid-template-columns:1fr 1fr}
#flyer .v4 .n3{grid-template-columns:1.25fr 1fr;grid-template-rows:minmax(0,1fr) minmax(0,1fr)}
#flyer .v4 .n3 img:first-child{grid-row:1/3}
#flyer .v4 .n4{grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr) minmax(0,1fr)}
#flyer .v4 .f-info{flex:1 0 auto;padding:34px 48px 30px;display:flex;flex-direction:column;justify-content:space-between;gap:16px}
#flyer .v4 .f-info>*{flex:none}
#flyer .v4 .f-line.p-top{margin:22px 48px;max-width:calc(100% - 96px)}
#flyer .v4 .f-wh{color:#3d462f}
#flyer .v4 .f-bot{display:flex;gap:30px;align-items:center}
#flyer .v4 .f-qr{width:calc(240px * var(--kq,1))}
#flyer .v4 .f-ft{width:auto;color:#3d462f;display:flex;justify-content:space-between;align-items:center}
#flyer .v4 .f-ft img{width:120px;aspect-ratio:466/220;height:auto;object-fit:contain}
@media print{
  html.fl-printing body>*:not(#flyer){display:none!important}
  html.fl-printing,html.fl-printing body{background:#fff!important;margin:0!important;padding:0!important;min-height:0!important;height:auto!important}
  #flyer.show{position:static;display:block;height:auto!important;background:none;overflow:visible}
  #flyer .fe-top,#flyer .fe-panel,#flyer .fe-ov,#flyer .fe-hint{display:none!important}
  #flyer .fe-stage,#flyer .fe-fit{display:block;position:static;width:auto;height:auto;padding:0;margin:0;overflow:visible}
  #flyer .fl-page{position:relative;margin:0;transform:none;zoom:1;box-shadow:none;page-break-after:avoid;break-after:avoid;page-break-inside:avoid;break-inside:avoid}
  html.fl-a5 #flyer .fl-page{zoom:.704}
  #flyer *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}`;
const FL_VARS = [['1', 'שובר'], ['2', 'תמונה גדולה'], ['3', 'כחול'], ['4', 'קולאז׳']];
const FL_PW = 794, FL_PH = 1122, FL_SAFE = 20, FL_KEY = 'behazmana.sign';
const FL_CTA = 'סרקו כדי לראות עוד', FL_SUB = 'כתבו לנו מה תרצו שיכינו לכם.';
/* every movable part of the sign, by the name the maker sees */
const FL_NAMES = { logo: 'לוגו', mark: 'חותמת', photo: 'תמונה ראשית', works: 'עוד תמונות', name: 'שם', where: 'פרטים', card: 'שם ופרטים', qr: 'קוד', cta: 'כיתוב', host: 'כתובת אתר', line: 'שורה אישית' };
const FL_EDITS = { name: 'name', card: 'name', cta: 'cta', line: 'line' };   /* the parts whose words are the maker's own */
const flRange = k => k === 'qr' ? [.8, 1.4] : [.5, 1.8];
const flFresh = () => ({ v: '1', size: 'a4', line: '', pos: 'bot', pics: null, ph: true, cap: true, city: true, tel: false, txt: { name: '', cta: '', sub: '' }, lay: {} });
const FL = { m: null, tab: 'design', sel: '', edit: false, base: {}, cur: {}, cover: [], note: '', ...flFresh() };
const flSize = (name, base) => { const n = Array.from(String(name || '')).length; return Math.round(base * (n <= 8 ? 1 : n <= 12 ? .8 : n <= 18 ? .62 : .5)); };

