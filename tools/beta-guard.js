/* בהזמנה, the beta. Runs before every other script of /beta/ (tools/make-beta.py puts it there).
   The beta works for real, against its OWN database: the Supabase project "behazmana-beta" (__BETA_URL__).
   It holds a copy of the live site's public data only (makers' contacts replaced). Nothing typed here reaches the live site:
     * every request to the live database (__LIVE_URL__) is refused here, before it leaves the page;
     * the beta shares its address (behazmana.github.io) with the live site, so its storage is kept apart (prefix);
     * no service worker and no notifications, because those would act on the live site too. */
(function () {
  'use strict';
  var LIVE_DB = new URL('__LIVE_URL__').host;
  var P = 'bzbeta:';
  var LIVE = location.origin + location.pathname.replace(/beta\/(index\.html)?$/, '');

  /* ---------- storage kept apart from the live site (same address, different prefix) ---------- */
  var realLocal = window.localStorage, realSession = window.sessionStorage;
  function area(real) {
    function keys() { var out = []; for (var i = 0; i < real.length; i++) { var k = real.key(i); if (k && k.indexOf(P) === 0) out.push(k.slice(P.length)); } return out; }
    var api = {
      getItem: function (k) { return real.getItem(P + k); },
      setItem: function (k, v) { real.setItem(P + k, String(v)); },
      removeItem: function (k) { real.removeItem(P + k); },
      clear: function () { keys().forEach(function (k) { real.removeItem(P + k); }); },
      key: function (i) { var a = keys(); return i < a.length ? a[i] : null; }
    };
    return new Proxy(api, {
      get: function (t, p) { if (p === 'length') return keys().length; if (p in t || typeof p !== 'string') return t[p]; var v = t.getItem(p); return v === null ? undefined : v; },
      set: function (t, p, v) { t.setItem(p, v); return true; },
      deleteProperty: function (t, p) { t.removeItem(p); return true; }
    });
  }
  try {
    var L = area(realLocal), S = area(realSession);
    Object.defineProperty(window, 'localStorage', { configurable: false, get: function () { return L; } });
    Object.defineProperty(window, 'sessionStorage', { configurable: false, get: function () { return S; } });
  } catch (e) { document.documentElement.innerHTML = ''; throw new Error('beta: storage cannot be kept apart, stopping'); }
  if (window.IDBFactory) ['open', 'deleteDatabase'].forEach(function (n) {
    var o = IDBFactory.prototype[n];
    IDBFactory.prototype[n] = function (name) { var a = Array.prototype.slice.call(arguments); a[0] = P + name; return o.apply(this, a); };
  });
  if (window.BroadcastChannel) {
    var BC = window.BroadcastChannel;
    window.BroadcastChannel = function (name) { return new BC(P + name); };
    window.BroadcastChannel.prototype = BC.prototype;
  }
  if (window.caches) ['open', 'delete', 'has'].forEach(function (n) { var o = caches[n].bind(caches); try { caches[n] = function (name) { return o(P + name); }; } catch (e) { } });

  /* ---------- the wall: nothing goes to the live database ---------- */
  function live(u) { try { return new URL(u, location.href).host === LIVE_DB; } catch (e) { return false; } }
  var refused = function () { return new Response(JSON.stringify({ message: 'the beta never talks to the live database' }), { status: 403, headers: { 'content-type': 'application/json' } }); };
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var u = input && input.url ? input.url : String(input);
    if (live(u)) { console.warn('beta: refused a request to the live database', u); return Promise.resolve(refused()); }
    return realFetch(input, init);
  };
  var X = XMLHttpRequest.prototype, xopen = X.open, xsend = X.send;
  X.open = function (method, u) { this.__bzLive = live(u); return xopen.apply(this, arguments); };
  X.send = function () { if (this.__bzLive) { this.abort(); return; } return xsend.apply(this, arguments); };
  var beacon = navigator.sendBeacon && navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = function (u, d) { return live(u) ? false : beacon ? beacon(u, d) : false; };
  var RealWS = window.WebSocket;
  window.WebSocket = function (u, p) { if (live(u)) throw new Error('beta: no connection to the live database'); return p === undefined ? new RealWS(u) : new RealWS(u, p); };
  window.WebSocket.prototype = RealWS.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { window.WebSocket[k] = RealWS[k]; });

  /* pictures: a maker added on the live site after the copy has photos only there. When a picture is missing from the
     beta's storage, it is shown from the live site's public storage (a picture only: <img> can read, never write) */
  var BETA_PIC = '__BETA_URL__/storage/v1/', LIVE_PIC = '__LIVE_URL__/storage/v1/';
  window.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || img.__bzLive) return;
    var src = img.currentSrc || img.src || '';
    if (src.indexOf(BETA_PIC) !== 0) return;
    img.__bzLive = true;
    if (img.srcset) img.srcset = img.srcset.split(BETA_PIC).join(LIVE_PIC);
    img.src = LIVE_PIC + src.slice(BETA_PIC.length);
  }, true);

  /* no service worker (it would control the live site's pages too), no notifications from the beta */
  if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.reject(new Error('not in beta')); };
  if (window.PushManager) PushManager.prototype.subscribe = function () { return Promise.reject(new Error('not in beta')); };
  if (window.Notification) Notification.requestPermission = function () { return Promise.resolve('denied'); };

  /* the page calls these where the old practice mode stood in the way; now they do what the live site does */
  /* the email signed in to the LIVE site on this phone (read only, never sent anywhere). The beta lets the owner's phone use the view bar
     (יוצר / קונה / קונה לא רשום, made-up examples only) without a second sign-in to the beta */
  var liveEmail = '';
  try { var t = JSON.parse(realLocal.getItem('sb-' + LIVE_DB.split('.')[0] + '-auth-token') || 'null'); liveEmail = String((t && t.user && t.user.email) || (t && t.currentSession && t.currentSession.user && t.currentSession.user.email) || '').toLowerCase(); } catch (e) { /* none */ }

  /* makers copied from the live site come without their phone. So that their page looks like the live one, they get a practice contact:
     WhatsApp opens with the message written and no number (the sender picks a chat), and the phone button only explains itself */
  var NO_DIAL = 'tel:+972000000000';
  function contact(email) { return /^behazmana1\+m[^@]*@gmail\.com$/i.test(String(email || '')) ? { tel: NO_DIAL, wa: 'https://wa.me/' } : null; }
  function say(words) {
    var old = document.getElementById('bz-beta-say'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'bz-beta-say'; d.setAttribute('role', 'status'); d.textContent = words; document.body.appendChild(d);
    setTimeout(function () { d.className = 'on'; }, 20); setTimeout(function () { d.remove(); }, 4000);
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href="' + NO_DIAL + '"]');
    if (a) { e.preventDefault(); say('בבטא אין את הטלפון האמיתי של היוצר. באתר עצמו הכפתור מחייג.'); }
  }, true);

  /* one admin screen, on the live site (Yoav 22.12). The beta's own admin opens only from a #admin-preview link, to show a new admin feature before it goes live */
  var adminPreview = /^#admin-preview/.test(location.hash);

  window.__bzBeta = {
    adminPreview: adminPreview,
    live: LIVE,
    contact: contact,
    liveEmail: liveEmail,
    go: function (u) { location.href = u; },
    oauth: function (o) { return typeof SB !== 'undefined' && SB ? SB.auth.signInWithOAuth(o) : Promise.resolve({ data: {}, error: { message: 'not available' } }); }
  };
})();
