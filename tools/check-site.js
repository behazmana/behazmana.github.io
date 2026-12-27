/* Opens the site like a visitor on a phone, walks through the main screens, and fails if something is broken.
   Runs after every publish (.github/workflows/check-site.yml), for the live site and the beta.
     node tools/check-site.js https://behazmana.github.io/ https://behazmana.github.io/beta/
   Before publishing, the same walk on the files in this folder (.github/workflows/check-before-publish.yml):
     node tools/check-site.js --local .
   Every request that would write something (counts of views, a sign-in code, the test request) is stopped before it leaves the browser. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
/* the folder, served the way GitHub Pages serves it (only as much as this check needs) */
function serve(dir) {
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(data);
    });
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

const NAMES = { home: 'home', shop: 'works', makers: 'makers', post: 'request form', mine: 'my area' };

async function check(browser, base) {
  const bad = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'he-IL', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => bad.push('error in the page: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (/Content Security Policy/i.test(m.text())) bad.push('blocked by the page\'s own rules: ' + m.text().slice(0, 200)); });
  page.on('response', r => { if (/\.supabase\.co\/rest\//.test(r.url()) && r.status() >= 500) bad.push('the database answered ' + r.status() + ': ' + r.url().split('?')[0]); });
  const saved = [];   /* the requests the page tried to save. None of them leaves the browser */
  await ctx.route(/\.supabase\.co\/|workers\.dev\//, r => {
    const q = r.request();
    if (/^(GET|HEAD|OPTIONS)$/.test(q.method())) return r.fallback();
    if (q.method() === 'POST' && /\/rest\/v1\/requests(\?|$)/.test(q.url())) saved.push(q.postData() || '');
    return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
  });

  const step = async (name, fn) => {
    try { const why = await fn(); if (why) bad.push(name + ': ' + why); } catch (e) { bad.push(name + ': ' + String(e.message).split('\n')[0].slice(0, 200)); }
  };
  const seen = async min => (await page.locator('#view').innerText()).trim().length < min ? 'the screen is empty' : '';
  const photos = async () => { await page.waitForFunction(() => [...document.querySelectorAll('#view img')].some(i => i.complete && i.naturalWidth > 50)); };

  await step('opening', async () => {
    const r = await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!r || !r.ok()) return 'answered ' + (r && r.status());
    await page.waitForFunction(() => typeof REAL !== 'undefined' && REAL.list.length > 0, null, { timeout: 45000 });
  });
  if (!bad.length) {
    await step('home photos', photos);
    for (const tab of ['shop', 'makers', 'post', 'mine', 'home']) {
      await step(NAMES[tab], async () => {
        await page.evaluate(() => { if (typeof closeSheet === 'function') closeSheet(); });
        await page.locator(`#nav [data-act="tab"][data-v="${tab}"]`).click();
        await page.waitForFunction(t => (cur().s === t), tab);
        await page.waitForTimeout(800);
        if (tab === 'shop' || tab === 'makers') await photos();
        if (tab === 'post') await page.locator('#p-title').waitFor();
        return seen(20);
      });
    }
    /* a buyer writes a request and sends it: the one thing that must never break */
    await step('sending a request', async () => {
      await page.locator('#nav [data-act="tab"][data-v="post"]').click();
      await page.locator('#p-title').fill('check-site test');
      await page.locator('label.tile:has(#pc-other)').click();   /* "other": no maker has to be chosen */
      await page.locator('#p-other').fill('check');
      await page.locator('#p-text').fill('check-site test, never saved');
      await page.locator('#p-name').fill('check');
      await page.locator('#p-contact').fill('check@example.com');
      await page.locator('form[data-form="post"] button[type="submit"]').click();
      await page.waitForFunction(() => cur().s === 'sent');
      if (!saved.some(b => b.includes('check-site test'))) return 'the page said "sent" but did not try to save the request';
    });
    await step('sign-up form', async () => {
      await page.goto('about:blank'); await page.goto(base + '#join', { waitUntil: 'domcontentloaded' });
      await page.locator('form[data-form="join"]').waitFor();
      await page.locator('form[data-form="join"] button[type="submit"]').click();   /* sent empty: the page must explain what is missing */
      await page.locator('form[data-form="join"] [aria-invalid="true"]').first().waitFor({ state: 'attached' });
    });
    await step('sign-in', async () => { await page.evaluate(() => { ACT.signin(); }); await page.locator('#si-email').waitFor(); });
  }
  await ctx.close();
  return [...new Set(bad)];
}

(async () => {
  let bases = process.argv.slice(2), server = null;
  if (bases[0] === '--local') {
    server = await serve(bases[1] || '.');
    const at = `http://127.0.0.1:${server.address().port}/`;
    bases = [at, at + 'beta/'];
  }
  if (!bases.length) { console.log('no address to check'); process.exit(2); }
  const browser = await chromium.launch();
  let failed = false;
  for (const base of bases) {
    let bad = await check(browser, base);
    if (bad.length) { console.log('trying again in 30 seconds: ' + bad.join(' | ')); await new Promise(r => setTimeout(r, 30000)); bad = await check(browser, base); }
    console.log((bad.length ? 'BROKEN ' : 'OK ') + base);
    bad.forEach(b => console.log('  - ' + b));
    failed = failed || !!bad.length;
  }
  await browser.close();
  if (server) server.close();
  process.exit(failed ? 1 : 0);
})();
