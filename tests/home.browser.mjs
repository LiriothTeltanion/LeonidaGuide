/**
 * Run with Playwright and Chromium. Each language starts with a blank,
 * offline profile. All progress created in this test is discarded.
 */
import assert from 'node:assert/strict';
import { realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_LIB || 'playwright');
const docs = realpathSync(new URL('../docs/', import.meta.url));
const origin = 'https://reader.test';

// Only serve files beneath docs, including after resolving symlinks.
function localFile(request) {
  const url = new URL(request.url());
  if (request.method() !== 'GET' || url.origin !== origin) return;
  try {
    const file = realpathSync(path.resolve(docs, '.' + decodeURIComponent(url.pathname)));
    if (file.startsWith(docs + path.sep) && statSync(file).isFile()) return file;
  } catch {
    // Missing or malformed requests are blocked and reported by the caller.
  }
}

async function checkReader(browser, lang, viewport, large) {
  const context = await browser.newContext({
    viewport,
    locale: lang,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    offline: true,
  });
  const errors = [];
  try {
    await context.route('**/*', (route) => {
      const file = localFile(route.request());
      if (file) return route.fulfill({ path: file });
      errors.push('Blocked request: ' + new URL(route.request().url()).pathname);
      return route.abort();
    });
    const p = await context.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errors.push(e.message));
    const href = origin + (lang === 'en' ? '/index.html' : '/es.html');
    await p.goto(href);
    await p.locator('.front9 .dock9').waitFor();
    if (large) await p.addStyleTag({ content: 'html { font-size: 200% !important }' });
    const key = (k) => p.keyboard.press(k);
    const focused = async (selector) => {
      const element = p.locator(selector + ':focus');
      assert.equal(await element.count(), 1, 'Expected focus on ' + selector);
      const box = await element.boundingBox();
      assert.ok(
        box && box.y >= -1 && box.y + box.height <= viewport.height + 1,
        'Focus outside the viewport: ' + selector,
      );
    };
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), viewport.width);
    const covers = await p
      .locator('.chapter9 img')
      .evaluateAll((images) => images.map((image) => image.getAttribute('src')));
    assert.equal(covers.length, 7);
    assert.equal(new Set(covers).size, 7);

    // A keyboard user should not have to traverse the entire chapter rail.
    await key('Tab');
    await key('Tab');
    await focused('#jumpSearch');
    await key('Enter');
    await focused('#q');
    const q = p.locator('#q'),
      list = p.locator('#list');
    if (viewport.width <= 900) await p.locator('#viewMap').click();
    await q.fill('Dollface');
    assert.equal(await p.locator('#cards').isVisible(), true);
    assert.equal(
      await p.locator('#summary').innerText(),
      lang === 'en' ? '1 entry · 0 completed' : '1 ficha · 0 completadas',
    );
    await q.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
    assert.equal(await q.evaluate((node) => node === document.activeElement), true);
    await key('Enter');
    await focused('.name[data-id="c:intercambio-004"]');
    await key('Escape');
    await focused('#q');
    await q.fill(lang === 'en' ? 'lighthouse Neptune' : 'faro Neptune');
    await p.locator('#jumpResults').click();
    await focused('.name[data-id="c:intercambio-004"]');
    assert.equal(p.url(), href);

    // A failed search has a reachable way back. Loading more starts at the new page.
    await q.fill('no-fixture-matches-this-query');
    await key('Enter');
    await focused('#list button');
    await key('Enter');
    await focused('.name[data-id="m1"]');
    const previous = await list.locator('.name').count();
    await p.locator('#more').focus();
    await key('Enter');
    const newId = await list.locator('.name').nth(previous).getAttribute('data-id');
    await focused('.name[data-id="' + newId + '"]');

    // The list is rebuilt on changes. Restore the control, unless its row disappeared.
    for (const action of ['.star', '.check']) {
      await list.locator(action).nth(2).focus();
      await key('Space');
      await focused('#list ' + action + '[aria-pressed="true"]');
      assert.equal(
        await p.locator(':focus').evaluate((n) => n.closest('article').querySelector('.name').dataset.id),
        'm3',
      );
    }
    await p.locator('#filter').click();
    await p.locator('#status').selectOption('fav');
    await list.locator('.star').focus();
    await key('Space');
    await focused('#list button');
    await p.locator('#clear').click();
    await p.locator('#progress').focus();
    await key('Enter');
    await focused('#heading');
    assert.equal(
      await p.locator('#summary').innerText(),
      lang === 'en' ? '1 entry · 1 completed' : '1 ficha · 1 completada',
    );
    assert.equal(p.url(), href);
    if (large && viewport.width > viewport.height) {
      await p.goto(href + '#e:2:0');
      await p.locator('#detail[open] .tracking').waitFor();
      // The title scrolls with the article. The close action stays reachable.
      const dialog = p.locator('#detail');
      await dialog.evaluate((node) => {
        node.scrollTop = node.scrollHeight;
      });
      await p.locator('#close').focus();
      await focused('#close');
      await key('Enter');
      await dialog.waitFor({ state: 'hidden' });
    }
    assert.deepEqual(errors, []);
    return covers;
  } finally {
    await context.close();
  }
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--disable-webgl', '--mute-audio'],
});
try {
  for (const [width, height, large] of [
    [320, 680, false],
    [568, 320, true],
    [1360, 890, false],
  ]) {
    const en = await checkReader(browser, 'en', { width, height }, large);
    const es = await checkReader(browser, 'es', { width, height }, large);
    assert.deepEqual(en, es, 'Both editions should show the same chapter covers');
    console.log('Search and keyboard navigation passed in English and Spanish at ' + width + ' × ' + height);
  }
} finally {
  await browser.close();
}
