const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('pageerror', e.message.slice(0, 180));
    });
    await page.route('**/*', (r) =>
      r.request().url().startsWith('http://localhost:4173') ? r.continue() : r.abort(),
    );
    const go = async (path) => {
      await page.goto('http://localhost:4173' + path);
      await page.waitForFunction(() => {
        const content = document.querySelector('main')?.innerText.trim();
        return content && content !== 'Loading…';
      });
    };
    await page.addInitScript(() => {
      new MutationObserver(() => {
        if (document.querySelector('.water-track[data-opening]')) window.sawIntro = true;
      }).observe(document, { childList: true, subtree: true });
    });
    await go('/');
    await page.waitForSelector('.water-track.ready:not([data-opening])');
    assert.equal(await page.evaluate(() => window.sawIntro), true);
    assert.equal(await page.locator('h1').innerText(), 'Your brand.\nOur water.');
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: '/tmp/page' + width + '.jpg' });
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
      console.log(
        width,
        await page.evaluate(() => [document.body.scrollWidth, document.querySelector('h1')?.innerText]),
      );
    }
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.waitForSelector('.water-track.ready');
    const scrub = async (progress) => {
      await page.evaluate((p) => {
        const track = document.querySelector('.water-track');
        scrollTo({
          top: p * (track.offsetHeight - track.firstElementChild.clientHeight),
          behavior: 'instant',
        });
      }, progress);
      await page.waitForFunction((p) => {
        const actual = document.querySelector('.water-track').style.getPropertyValue('--progress');
        return actual && Math.abs(Number(actual) - p) < 0.01;
      }, progress);
    };
    await scrub(0.5);
    await scrub(1);
    assert.equal(await page.locator('h1').evaluate((el) => el.style.opacity), '0');
    assert.equal(await page.locator('.water-tagline').evaluate(el => getComputedStyle(el).opacity), '1');
    await scrub(0);
    assert.equal(await page.locator('h1').evaluate((el) => el.style.opacity), '1');
    await page.locator('.water-360').click();
    await page.waitForSelector('dialog canvas');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: '/tmp/three.jpg' });
    await page.locator('dialog canvas').press('ArrowRight');
    await page.locator('dialog[open]').getByText('Zoom +').click();
    await page.locator('dialog[open]').getByText('Add to cart').click();
    await page.locator('.water-cart').click();
    await page.getByLabel('Increase boxes').click();
    await page.getByText('₹199.99', { exact: false }).first().waitFor();
    await page.reload();
    await page.getByLabel('Remove', { exact: true }).click();
    await page.getByText('Your cart is empty.').waitFor();
    await go('/shop');
    await page.getByLabel('Wishlist 500ml').click();
    await page.getByLabel('Search products').fill('1 L');
    assert.equal(await page.locator('article').count(), 1);
    await go('/wishlist');
    assert.equal(await page.locator('article').count(), 1);
    for (const p of [
      'admin',
      'order',
      'checkout',
      'account',
      'my-orders',
      'our-work',
      'contact',
      'product/1L',
      'register',
      'about',
      'faq',
      'terms',
      'privacy',
      'returns',
      'categories',
      'compare',
      'new',
      'best',
      'search',
    ]) {
      await go('/' + p);
      const content = await page.locator('main').innerText();
      if (['admin', 'order', 'checkout', 'account', 'my-orders'].includes(p))
        assert.match(content, /Continue with Google/);
      assert.ok(content.length > 8, p);
    }
    assert.deepEqual(errors, []);
    console.log('PASS');
  } finally {
    await browser.close();
  }
})();
