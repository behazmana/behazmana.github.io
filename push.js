/* בהזמנה: notifications to the owner's phone (standard Web Push). Used only by the admin screen:
     ${window.BZPush ? BZPush.card(SB, CONFIG.SUPABASE_URL) : ''}
   Self contained: it has its own tap handling (data-push) and redraws only its own card.
   If the database part or the sending function is missing, the card says so and nothing else changes. */
(function () {
  'use strict';
  const ID = 'bz-push';
  const SW = 'sw.js';
  let sb = null, base = '', key = '', sub = null, reg = null;
  let state = 'loading', note = '', busy = false, checking = false, checked = 0;

  const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  const TEXT = {
    loading: 'בודקים את מצב ההתראות.',
    iosinstall: 'באייפון ההתראות פועלות רק מהאפליקציה שעל מסך הבית. פותחים את האתר ב־Safari, לוחצים על כפתור השיתוף, בוחרים "הוספה למסך הבית", ופותחים את "ניהול" משם.',
    unsupported: 'הדפדפן הזה לא תומך בהתראות. באייפון צריך גרסה 16.4 ומעלה.',
    notready: 'ההתראות עוד לא הוגדרו. ההוראות בקובץ "הפעלת-התראות".',
    offline: 'לא הצלחנו לבדוק כרגע. אפשר לנסות שוב.',
    denied: 'ההתראות חסומות בטלפון. פותחים את הגדרות הטלפון, נכנסים להתראות של "ניהול", ומאשרים.',
    off: 'קבלו התראה בטלפון כשמגיעה בקשה חדשה, כשמישהו כותב לכם, כשיוצר מחכה לאישור וכשהמקום לתמונות מתמלא.',
    on: 'ההתראות פועלות במכשיר הזה.'
  };

  const button = (act, label, cls) => `<button type="button" class="btn${cls}" data-push="${act}"${busy ? ' disabled' : ''}>${label}</button>`;
  function inner() {
    const btns = state === 'off' ? button('on', 'להפעיל התראות', '')
      : state === 'on' ? button('test', 'לשלוח התראת ניסיון', ' ghost') + button('off', 'לכבות', ' ghost')
      : state === 'offline' || state === 'denied' ? button('retry', 'לבדוק שוב', ' ghost') : '';
    return `<h2 class="sec-title" id="a-push">התראות</h2><p class="small muted" role="status">${TEXT[state]}</p>`
      + (note ? `<p class="small" role="status">${note}</p>` : '')
      + (btns ? `<div class="row" style="flex-wrap:wrap;gap:8px">${btns}</div>` : '');
  }
  function draw() { const el = document.getElementById(ID); if (el) el.innerHTML = inner(); }
  function set(s, n) { state = s; note = n || ''; draw(); }

  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const missing = err => !!err && (/^(42P01|42883|PGRST202|PGRST205)$/.test(err.code || '') || /does not exist|could not find/i.test(err.message || ''));
  const sameKey = s => { const k = s.options && s.options.applicationServerKey; return !k || b64(k) === key; };

  async function save(s) {
    const j = s.toJSON();
    const { error } = await sb.from('push_subscriptions').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
    if (error) throw error;
  }

  async function check() {
    if (checking || busy) return;
    if (ios() && !standalone()) return set('iosinstall');
    if (!supported()) return set('unsupported');
    if (!sb || !base) return set('notready');
    checking = true;
    try {
      const t = await sb.from('push_subscriptions').select('endpoint').limit(1);
      if (t.error) return set(missing(t.error) ? 'notready' : 'offline');
      const r = await fetch(base.replace(/\/$/, '') + '/functions/v1/push', { cache: 'no-store' }).catch(() => null);
      if (!r) return set(navigator.onLine === false ? 'offline' : 'notready');   /* a missing function answers without CORS headers */
      if (!r.ok) return set(r.status === 404 ? 'notready' : 'offline');
      const body = await r.json().catch(() => ({}));
      if (!body.publicKey) return set('notready');
      key = body.publicKey;
      reg = await navigator.serviceWorker.register(SW);
      if (Notification.permission === 'denied') return set('denied');
      sub = await reg.pushManager.getSubscription();
      if (sub && Notification.permission === 'granted' && sameKey(sub)) { await save(sub); return set('on'); }
      set('off');
    } catch (e) {
      set('offline');
    } finally {
      checking = false; checked = Date.now();
    }
  }

  /* the permission was given, but the browser itself would not register. The browser's own words are shown too, so a screenshot tells why.
     Brave on a computer blocks Google's service until it is switched on; Brave on Android has no such switch. */
  const words = e => [e && e.name, e && e.message].filter(Boolean).join(': ').replace(/[<>&]/g, '') || 'Error';
  const refused = e => (navigator.brave && !/android/i.test(navigator.userAgent)
    ? 'אישרתם, אבל Brave חוסם התראות מאתרים. בהגדרות שלו, תחת פרטיות, מפעילים את "Use Google services for push messaging", ופותחים אותו מחדש.'
    : 'אישרתם, אבל הדפדפן לא הצליח להירשם להתראות. צלמו את המסך הזה ושלחו לי.')
    + `<br><span dir="ltr">${words(e)}</span>`;

  async function turnOn() {
    /* iPhone: the permission question must be asked straight from the tap, before anything else is awaited */
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return set(perm === 'denied' ? 'denied' : 'off', perm === 'denied' ? '' : 'ההרשאה לא אושרה.');
    await navigator.serviceWorker.ready;
    sub = await reg.pushManager.getSubscription();
    if (sub && !sameKey(sub)) { await sub.unsubscribe(); sub = null; }
    if (!sub) {
      try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64(key) }); }
      catch (e) { return set('off', refused(e)); }
    }
    try { await save(sub); }
    catch (e) { return set('off', 'הטלפון מוכן, אבל הרישום לא נשמר באתר. אפשר לנסות שוב בעוד רגע.'); }
    set('on');
  }
  async function turnOff() {
    if (sub) {
      const { error } = await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      if (error) throw error;
      await sub.unsubscribe();
      sub = null;
    }
    set('off', 'ההתראות כבויות במכשיר הזה.');
  }
  async function test() {
    const { error } = await sb.rpc('push_test');
    if (error) throw error;
    set('on', 'נשלחה. ההתראה אמורה להגיע תוך כמה שניות.');
  }

  document.addEventListener('click', async e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-push]') : null;
    if (!b || busy) return;
    const act = b.getAttribute('data-push');
    if (act === 'retry') { set('loading'); return check(); }
    const run = act === 'on' ? turnOn : act === 'off' ? turnOff : test;
    busy = true;
    const p = run();          /* started inside the tap */
    draw();
    try { await p; } catch (err) { note = `לא הצליח. אפשר לנסות שוב.<br><span dir="ltr">${words(err)}</span>`; }
    busy = false;
    draw();
  });

  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.bzPush === 'admin' && location.hash !== '#admin') location.hash = '#admin'; });
  }

  window.BZPush = {
    card(client, url) {
      sb = client || sb; base = url || base;
      if (!checking && Date.now() - checked > 60000) setTimeout(check, 0);
      return `<section class="panel" id="${ID}" aria-labelledby="a-push">${inner()}</section>`;
    }
  };
})();
