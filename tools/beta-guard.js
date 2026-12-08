/* בהזמנה, practice mode (beta). Runs before every other script of /beta/ (tools/make-beta.py puts it there).
   DEFAULT DENY: only reads leave the page. Everything else is answered here with a made-up success and sent nowhere.
   The beta shares its origin with the live site, so its storage is kept apart (prefix), except the sign-in session. */
(function () {
  'use strict';
  var SUPA = new URL('__SUPABASE_URL__').origin;
  var P = 'bzbeta:';
  var FAKE = 'beta-fake';
  var AUTH = 'sb-' + new URL(SUPA).hostname.split('.')[0] + '-auth-token';
  var LIVE = location.origin + location.pathname.replace(/beta\/(index\.html)?$/, '');
  var realFetch = window.fetch.bind(window);
  var RealRequest = window.Request, RealResponse = window.Response;

  /* ---------- storage kept apart ---------- */
  var realLocal = window.localStorage, realSession = window.sessionStorage;
  var signedOut = false;   /* signing out in the beta only hides the session here, until the next load */
  function get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function area(real, shareAuth) {
    var api = {
      getItem: function (k) {
        k = String(k);
        if (shareAuth && k === AUTH) {
          var f = get(realSession, P + AUTH);               /* a practice sign-in: only in this window */
          if (f !== null) return f;
          return signedOut ? null : get(real, AUTH);        /* the owner's real sign-in */
        }
        return real.getItem(P + k);
      },
      setItem: function (k, v) {
        k = String(k); v = String(v);
        if (shareAuth && k === AUTH) {
          if (v.indexOf(FAKE) >= 0) { realSession.setItem(P + AUTH, v); return; }
          /* only a renewal of the session that is already there is written back, or the live site would be left with a used token */
          var had = get(real, AUTH), same = false;
          try { same = JSON.parse(had).user.id === JSON.parse(v).user.id; } catch (e) { same = false; }
          if (same) { real.setItem(AUTH, v); signedOut = false; }
          return;
        }
        real.setItem(P + k, v);
      },
      removeItem: function (k) {
        k = String(k);
        if (shareAuth && k === AUTH) { try { realSession.removeItem(P + AUTH); } catch (e) { } signedOut = true; return; }
        real.removeItem(P + k);
      },
      clear: function () { keys().forEach(function (k) { real.removeItem(P + k); }); },
      key: function (i) { var a = keys(); return i < a.length ? a[i] : null; }
    };
    function keys() { var out = []; for (var i = 0; i < real.length; i++) { var k = real.key(i); if (k && k.indexOf(P) === 0) out.push(k.slice(P.length)); } return out; }
    return new Proxy(api, {
      get: function (t, p) { if (p === 'length') return keys().length; if (p in t || typeof p !== 'string') return t[p]; var v = t.getItem(p); return v === null ? undefined : v; },
      set: function (t, p, v) { t.setItem(p, v); return true; },
      deleteProperty: function (t, p) { t.removeItem(p); return true; }
    });
  }
  try {
    var L = area(realLocal, true), S = area(realSession, false);
    Object.defineProperty(window, 'localStorage', { configurable: false, get: function () { return L; } });
    Object.defineProperty(window, 'sessionStorage', { configurable: false, get: function () { return S; } });
  } catch (e) { document.documentElement.innerHTML = ''; throw new Error('beta: storage cannot be kept apart, stopping'); }
  if (window.IDBFactory) ['open', 'deleteDatabase'].forEach(function (n) {
    var o = IDBFactory.prototype[n];
    IDBFactory.prototype[n] = function (name) { var a = Array.prototype.slice.call(arguments); a[0] = P + name; return o.apply(this, a); };
  });
  if (window.BroadcastChannel) {   /* the sign-in library tells other tabs about sign-in and sign-out: not from here */
    var BC = window.BroadcastChannel;
    window.BroadcastChannel = function (name) { return new BC(P + name); };
    window.BroadcastChannel.prototype = BC.prototype;
  }
  if (window.caches) ['open', 'delete', 'has'].forEach(function (n) { var o = caches[n].bind(caches); try { caches[n] = function (name) { return o(P + name); }; } catch (e) { } });

  /* ---------- practice memory: what was "sent" in this window ---------- */
  function mem() { try { return JSON.parse(realSession.getItem(P + 'practice')) || {}; } catch (e) { return {}; } }
  function keep(m) { try { realSession.setItem(P + 'practice', JSON.stringify(m)); } catch (e) { } }
  var MAKERS = {}, UPLOADS = {};
  var uuid = function () { return crypto.randomUUID ? crypto.randomUUID() : '10000000-0000-4000-8000-100000000000'.replace(/[018]/g, function (c) { return (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16); }); };
  var now = function () { return new Date().toISOString(); };

  var said = 0;
  function say(text) {
    var el = document.getElementById('bz-beta-say');
    if (!el) { if (!document.body) return; el = document.createElement('div'); el.id = 'bz-beta-say'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = text; el.className = 'on';
    clearTimeout(said); said = setTimeout(function () { el.className = ''; }, 2600);
  }

  /* ---------- made-up answers ---------- */
  function json(body, status, headers) {
    var h = { 'content-type': 'application/json' }; for (var k in headers || {}) h[k] = headers[k];
    return new RealResponse(status === 204 ? null : JSON.stringify(body), { status: status || 200, headers: h });
  }
  var b64 = function (o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); };
  function fakeSession(email) {
    var exp = Math.floor(Date.now() / 1000) + 31536000, id = '00000000-0000-4000-8000-00000000beta'.replace('beta', 'be7a');
    var user = { id: id, aud: 'authenticated', role: 'authenticated', email: email, email_confirmed_at: now(), app_metadata: { provider: 'email' }, user_metadata: {}, created_at: now() };
    return { access_token: b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: id, email: email, role: 'authenticated', aud: 'authenticated', exp: exp }) + '.' + FAKE, token_type: 'bearer', expires_in: 31536000, expires_at: exp, refresh_token: FAKE, user: user };
  }
  var eqs = function (url) { var o = {}; url.searchParams.forEach(function (v, k) { if (v.indexOf('eq.') === 0) o[k] = v.slice(3); }); return o; };

  function fakeRpc(name, a) {
    var m = mem(), r = m.req || {}, one = r[a.p_token];
    if (name === 'send_request') {
      if (!a.p_token) return json(0);
      if (one) { one.makers = (a.p_makers || []).slice(0, 5); keep(m); }
      return json((a.p_makers || []).length);
    }
    if (name === 'request_status') {
      if (!one) return json(null);
      return json({ title: one.title, crafts: one.crafts, text: one.text, due: one.due, status: one.closed ? 'closed' : 'new', created_at: one.at, closed: !!one.closed,
        routes: (one.makers || []).map(function (id) { var k = MAKERS[id] || {}; return { maker_id: id, maker_name: k.name || 'יוצר', maker_city: k.city || '', maker_craft: k.craft || '', maker_craft_other: k.craft_other || null, maker_portrait: k.portrait || '', route_status: 'sent', seen_at: null, offer_note: null, offer_price_ils: null, updated_at: one.at, contact_phone: k.contact_phone || null, contact_email: k.contact_email || null }; }) });
    }
    if (name === 'request_for_edit') return json(!one ? null : one.closed ? { closed: true } : { closed: false, title: one.title, crafts: one.crafts, text: one.text, due: one.due, contact: one.contact });
    if (name === 'close_request') { if (one) { one.closed = true; keep(m); } return json(!!one); }
    if (name === 'update_request') { if (one) { one.title = a.p_title; one.crafts = a.p_crafts; one.text = a.p_text; one.due = a.p_due; one.contact = a.p_contact; keep(m); } return json(!!one); }
    return json(null);
  }

  async function readBody(req) {
    var type = req.headers.get('content-type') || '';
    try {
      if (type.indexOf('multipart/form-data') >= 0) { var f = await req.formData(), file = null; f.forEach(function (v) { if (v instanceof Blob) file = v; }); return { file: file }; }
      if (type.indexOf('json') >= 0 || type.indexOf('text') === 0) return JSON.parse(await req.text() || '{}');
      return { file: await req.blob() };
    } catch (e) { return {}; }
  }

  async function fake(req, url) {
    var path = url.pathname, method = req.method, body = await readBody(req);
    if (url.origin !== SUPA) return json({});
    if (path.indexOf('/auth/v1/') === 0) {
      var step = path.slice(9);
      if (step === 'otp' || step === 'magiclink' || step === 'resend' || step === 'recover') { say('בבטא לא נשלח מייל. אפשר להקליד כל קוד'); return json({}); }
      if (step === 'verify' || step === 'token' || step === 'signup') {
        var cur = null; try { cur = JSON.parse(L.getItem(AUTH)); } catch (e) { }
        return json(fakeSession(String(body.email || (cur && cur.user && cur.user.email) || 'beta@example.com').toLowerCase()));
      }
      if (step === 'user') { var s = null; try { s = JSON.parse(L.getItem(AUTH)); } catch (e) { } return json((s && s.user) || fakeSession('beta@example.com').user); }
      if (step === 'logout') return json(null, 204);
      return json({});
    }
    if (path.indexOf('/storage/v1/') === 0) {
      var m = /^\/storage\/v1\/object\/([^/]+)\/(.+)$/.exec(path);
      if (m && (method === 'POST' || method === 'PUT') && ['list', 'sign', 'copy', 'move'].indexOf(m[1]) < 0) {
        var file = decodeURIComponent(m[2]);
        if (body.file) UPLOADS[m[1] + '/' + file] = URL.createObjectURL(body.file);
        return json({ Key: m[1] + '/' + file, Id: uuid() });
      }
      return json([]);
    }
    if (path.indexOf('/functions/v1/') === 0) return json({ message: 'not in beta' }, 404);
    if (path.indexOf('/rest/v1/rpc/') === 0) return fakeRpc(path.slice(13), method === 'GET' ? Object.fromEntries(url.searchParams) : body);
    if (path.indexOf('/rest/v1/') === 0) {
      var table = path.slice(9), rows = Array.isArray(body) ? body : [body];
      if (table === 'requests' && method === 'POST') {
        var mm = mem(); mm.req = mm.req || {};
        rows.forEach(function (x) { if (x.token) mm.req[x.token] = { title: x.title, crafts: x.crafts, text: x.text, due: x.due || null, contact: x.contact, at: now() }; });
        keep(mm);
      }
      if (method === 'POST') rows = rows.map(function (x) { return Object.assign({ id: uuid(), created_at: now() }, x); });
      else rows = [Object.assign({ id: uuid() }, eqs(url), method === 'PATCH' ? body : {})];
      var wants = (req.headers.get('prefer') || '').indexOf('return=representation') >= 0;
      var single = (req.headers.get('accept') || '').indexOf('vnd.pgrst.object') >= 0;
      if (wants) return json(single ? rows[0] : rows, method === 'POST' ? 201 : 200);
      return method === 'POST' ? new RealResponse(null, { status: 201 }) : json(null, 204);
    }
    return json({});
  }

  /* ---------- what may really leave the page ---------- */
  var READ_RPC = ['storage_usage', 'my_photo_stats'];   /* both "stable" in the database: they cannot write */
  function allowed(method, url, bodyText) {
    if (url.protocol === 'blob:' || url.protocol === 'data:') return true;
    var read = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
    if (url.origin !== SUPA) return read;
    var path = url.pathname;
    if (method === 'OPTIONS') return true;
    if (path.indexOf('/rest/v1/rpc/') === 0) return method === 'POST' && READ_RPC.indexOf(path.slice(13)) >= 0;
    if (path.indexOf('/rest/v1/') === 0) return read;
    if (path.indexOf('/storage/v1/object/public/') === 0 || path.indexOf('/storage/v1/render/image/public/') === 0) return read;
    if (path === '/auth/v1/settings' || path === '/auth/v1/user') return read;
    if (path === '/auth/v1/token') return method === 'POST' && url.searchParams.get('grant_type') === 'refresh_token' && !!bodyText && bodyText.indexOf(FAKE) < 0;   /* renewing the owner's own sign-in */
    return false;
  }

  window.fetch = async function (input, init) {
    var req = new RealRequest(input, init), url = new URL(req.url, location.href), method = req.method.toUpperCase();
    var bodyText = url.pathname === '/auth/v1/token' ? await req.clone().text() : '';
    var auth = req.headers.get('authorization') || '', practice = auth.slice(-FAKE.length) === FAKE;
    if (!allowed(method, url, bodyText)) return fake(req, url);
    if (practice) {
      if (url.pathname === '/auth/v1/user') return fake(req, url);
      var h = new Headers(req.headers); h.delete('authorization');   /* the made-up sign-in is never shown to the server */
      req = new RealRequest(req, { headers: h });
    }
    var res = await realFetch(req);
    /* until add-interest.sql is run this table is missing: practise as if it were there and empty */
    if (url.origin === SUPA && url.pathname === '/rest/v1/interest' && res.status === 404) return json([]);
    if (url.origin === SUPA && url.pathname === '/rest/v1/public_makers' && res.ok) res.clone().json().then(function (a) { (Array.isArray(a) ? a : [a]).forEach(function (k) { if (k && k.id) MAKERS[k.id] = k; }); }).catch(function () { });
    return res;
  };

  var X = XMLHttpRequest.prototype, xopen = X.open, xsend = X.send;
  X.open = function (method, u) { this.__bz = { m: String(method).toUpperCase(), u: new URL(u, location.href) }; return xopen.apply(this, arguments); };
  X.send = function (body) {
    var q = this.__bz, self = this;
    if (q && allowed(q.m, q.u, '')) return xsend.call(this, body);
    ['readyState', 'status', 'responseText', 'response'].forEach(function (k, i) { Object.defineProperty(self, k, { configurable: true, value: [4, 200, '{}', '{}'][i] }); });
    setTimeout(function () { ['readystatechange', 'load', 'loadend'].forEach(function (n) { self.dispatchEvent(new Event(n)); }); }, 0);
  };
  navigator.sendBeacon = function () { return true; };
  window.WebSocket = function () { return { readyState: 3, send: function () { }, close: function () { }, addEventListener: function () { }, removeEventListener: function () { } }; };
  window.WebSocket.CONNECTING = 0; window.WebSocket.OPEN = 1; window.WebSocket.CLOSING = 2; window.WebSocket.CLOSED = 3;

  /* no service worker, no notifications from the beta */
  if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.reject(new Error('not in beta')); };
  if (window.PushManager) PushManager.prototype.subscribe = function () { return Promise.reject(new Error('not in beta')); };
  if (window.Notification) Notification.requestPermission = function () { return Promise.resolve('denied'); };

  /* ---------- no message, mail or call starts from here ---------- */
  var OUTGOING = /^\s*(mailto:|tel:|sms:|whatsapp:|https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\b)/i;
  var NOTE = 'בבטא לא נפתחים וואטסאפ, מייל או טלפון';
  function stop(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a && OUTGOING.test(a.getAttribute('href'))) { e.preventDefault(); e.stopImmediatePropagation(); say(NOTE); }
  }
  window.addEventListener('click', stop, true);
  window.addEventListener('auxclick', stop, true);
  window.addEventListener('contextmenu', stop, true);
  var aclick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (OUTGOING.test(this.getAttribute('href') || '')) { say(NOTE); return; } return aclick.call(this); };
  var wopen = window.open.bind(window);
  window.open = function (u) { if (u && OUTGOING.test(String(u))) { say(NOTE); return null; } return wopen.apply(null, arguments); };

  window.__bzBeta = {
    live: LIVE,
    go: function (u) { if (OUTGOING.test(String(u))) say(NOTE); else location.href = u; },
    oauth: function () { say('בבטא אין כניסה עם Google'); return Promise.resolve({ data: {}, error: null }); }
  };

  /* ---------- pictures "uploaded" in practice are shown from this device ---------- */
  function swap(img) {
    var src = img.getAttribute('src') || '', i = src.indexOf('/storage/v1/object/public/');
    if (i < 0) return;
    var u = UPLOADS[decodeURIComponent(src.slice(i + 26).split('?')[0])];
    if (u) { img.removeAttribute('srcset'); img.src = u; }
  }
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.type === 'attributes') { if (m.target.tagName === 'IMG') swap(m.target); return; }
      m.addedNodes.forEach(function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'IMG') swap(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(swap); });
    });
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
})();
