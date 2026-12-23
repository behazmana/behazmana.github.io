/* בהזמנה: this service worker does ONE thing, show the owner's notifications.
   It has no "fetch" handler and no cache on purpose: pages and files always come from the network, exactly as without it. */
const TEXTS = {
  maker:        ['יוצר חדש מחכה לאישור', 'פתחו את מסך הניהול כדי לבדוק ולאשר.'],
  request:      ['בקשה חדשה באתר', 'קונה כתב בקשה. אפשר לקרוא אותה במסך הניהול.'],
  review:       ['ביקורת חדשה באתר', 'אפשר לקרוא אותה במסך הניהול.'],
  message:      ['הודעה חדשה באתר', 'מישהו כתב לכם. אפשר לענות במסך הניהול.'],
  storage:      ['המקום לתמונות מתמלא', 'עדיין יש זמן להתארגן. הפרטים במסך הניהול.'],
  storage_full: ['המקום לתמונות כמעט מלא', 'כדאי לטפל בזה עכשיו. הפרטים במסך הניהול.'],
  views:        ['הרבה צפיות בתמונות היום', 'המכסה היומית מתקרבת לסוף. הפרטים במסך הניהול.'],
  problem:      ['משהו באתר צריך טיפול', 'הפרטים במייל של בהזמנה.'],
  test:         ['ההתראות פועלות', 'כך תיראה התראה מבהזמנה.']
};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let kind = '';
  try { kind = e.data.json().kind; } catch (err) { /* an unreadable message still shows a notification */ }
  const [title, body] = Object.prototype.hasOwnProperty.call(TEXTS, kind) ? TEXTS[kind] : ['בהזמנה', 'יש עדכון במסך הניהול.'];
  e.waitUntil(self.registration.showNotification(title, {
    body, dir: 'rtl', lang: 'he', tag: 'bz-' + (kind || 'other'), renotify: true,
    icon: 'admin-192.png'
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./#admin', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = wins.find(w => w.url.startsWith(self.registration.scope) && w.url.includes('#admin'));
    if (open) { open.postMessage({ bzPush: 'admin' }); return open.focus(); }
    return self.clients.openWindow(url);
  })());
});
