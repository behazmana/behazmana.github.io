/* Opens the site like a visitor on a phone, walks through the main screens, and fails if something is broken.
   Runs after every publish (.github/workflows/check-site.yml), for the live site and the beta.
     node tools/check-site.js https://behazmana.github.io/ https://behazmana.github.io/beta/
   It only looks: every request that would write something (counts of views, a sign-in code) is stopped before it leaves the browser. */
const { chromium } = require('playwright');

const NAMES = { home: 'home', shop: 'works', makers: 'makers', post: 'request form', mine: 'my area' };

async function check(browser, base) {
  const bad = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'he-IL', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => bad.push('error in the page: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (/Content Security Policy/i.test(m.text())) bad.push('blocked by the page\'s own rules: ' + m.text().slice(0, 200)); });
  page.on('response', r => { if (/\.supabase\.co\/rest\//.test(r.url()) && r.status() >= 500) bad.push('the database answered ' + r.status() + ': ' + r.url().split('?')[0]); });
  await ctx.route(/\.supabase\.co\/|workers\.dev\//, r => /^(GET|HEAD|OPTIONS)$/.test(r.request().method()) ? r.fallback() : r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }));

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
    await step('sign-up form', async () => {
      await page.goto('about:blank'); await page.goto(base + '#join', { waitUntil: 'domcontentloaded' });
      await page.locator('form[data-form="join"]').waitFor();
    });
    await step('sign-in', async () => { await page.evaluate(() => { ACT.signin(); }); await page.locator('#si-email').waitFor(); });
  }
  await ctx.close();
  return [...new Set(bad)];
}

(async () => {
  const browser = await chromium.launch();
  let failed = false;
  for (const base of process.argv.slice(2)) {
    let bad = await check(browser, base);
    if (bad.length) { console.log('trying again in 30 seconds: ' + bad.join(' | ')); await new Promise(r => setTimeout(r, 30000)); bad = await check(browser, base); }
    console.log((bad.length ? 'BROKEN ' : 'OK ') + base);
    bad.forEach(b => console.log('  - ' + b));
    failed = failed || !!bad.length;
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
