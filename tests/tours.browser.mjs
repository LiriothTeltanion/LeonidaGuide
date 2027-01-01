/**
 * Optional offline integration test. Run with Playwright and Chromium installed
 * or set PLAYWRIGHT_LIB to an existing Playwright package directory.
 */
import assert from 'node:assert/strict';
import { realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_LIB || 'playwright');
const docs = realpathSync(new URL('../docs/', import.meta.url));
const origin = 'https://tours.test';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });

async function check(lang, width) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const errors = [];
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && route.request().method() === 'GET') {
      try {
        const file = realpathSync(path.resolve(docs, '.' + decodeURIComponent(url.pathname)));
        if (file.startsWith(docs + path.sep) && statSync(file).isFile()) return route.fulfill({ path: file });
      } catch {
        // Record missing assets as well as attempts to reach a video provider.
      }
    }
    errors.push(url.origin + url.pathname);
    return route.abort();
  });
  await context.setOffline(true);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => errors.push(error.message));
  const url = origin + (lang === 'en' ? '/index.html' : '/es.html');
  await page.goto(url + '#paseos');
  const toggle = page.locator('#tourLong');
  const field = page.locator('#tourZone');
  const list = page.locator('.tourList');
  await toggle.waitFor();
  assert.equal(await list.locator('a').count(), 6);

  // Exercise each real option in both modes. Compare the rendered links to the
  // chapter metadata independently, including the end time and spoiler policy.
  for (const filtered of [false, true]) {
    if (filtered) {
      await toggle.focus();
      await page.keyboard.press('Space');
      assert.ok(await toggle.isChecked());
      assert.equal(decodeURIComponent(new URL(page.url()).hash), '#paseos:long');
    }
    const result = await field.evaluate((select, long) => {
      const { videos, minimumSeconds } = window.LeonidaTours;
      const expected = new Map();
      for (const [id, video] of Object.entries(videos)) {
        for (const item of video.stops) {
          const seconds = item.start === null ? video.duration : item.until - item.start;
          if (
            long &&
            (item.shared || item.source === 'route-start' || seconds < minimumSeconds ||
              ['collect', 'story', 'flight'].includes(video.kind))
          )
            continue;
          const href = 'https://www.youtube.com/watch?v=' + id + (item.start ? '&t=' + item.start + 's' : '');
          if (!expected.has(item.zone)) expected.set(item.zone, []);
          expected.get(item.zone).push({ href, seconds });
        }
      }
      const keys = Array.from(select.options, (option) => option.value).filter(Boolean);
      const root = document.querySelector('#area-tours');
      if (keys.length !== expected.size || new Set(keys).size !== expected.size) throw Error('Area count');
      if (long && root.querySelectorAll('.tourJump').length !== keys.length)
        throw Error('Long tour overview');
      let count = 0;
      for (const key of keys) {
        select.value = key;
        select.dispatchEvent(new Event('change'));
        const hash = long ? '#paseos:long:' : '#paseos:';
        if (decodeURIComponent(location.hash) !== hash + key) throw Error('Location lost in ' + key);
        const links = Array.from(root.querySelectorAll('a'));
        const values = expected
          .get(key)
          .sort((a, b) => b.seconds - a.seconds)
          .map((item) => item.href);
        const actual = links.map((link) => link.href);
        if (!long) {
          actual.sort();
          values.sort();
        }
        if (JSON.stringify(values) !== JSON.stringify(actual))
          throw Error('Missing or misordered links in ' + key);
        for (const a of links) {
          if (
            a.target !== '_blank' ||
            !a.relList.contains('noopener') ||
            a.referrerPolicy !== 'no-referrer' ||
            !a.getAttribute('aria-label')?.includes('YouTube')
          )
            throw Error('Link attributes in ' + key);
        }
        if (root.querySelector(long ? '.tourExtra' : '.tourExtra[open]')) throw Error('Spoilers in ' + key);
        if (root.scrollWidth > root.clientWidth + 1) throw Error('Overflow in ' + key);
        count += links.length;
      }
      return [keys.length, count];
    }, filtered);
    assert.equal(filtered ? result[0] >= 27 : result[0] === 86, true);
    assert.ok(result[1] >= (filtered ? 41 : 190));
    console.log(lang, width, filtered ? 'long' : 'all', ...result);
    await field.selectOption('');
  }

  await list.locator('.tourJump').first().click();
  assert.ok(await field.evaluate((node) => node === document.activeElement && node.value !== ''));
  await field.selectOption('kelly|ambrosia');
  await page.locator('#detail .language-link').click();
  await toggle.waitFor();
  assert.notEqual(await page.locator('html').getAttribute('lang'), lang);
  assert.equal(await field.inputValue(), 'kelly|ambrosia');
  assert.ok(await toggle.isChecked());
  assert.ok(await list.locator('a[href$="&t=13670s"]').count());

  await toggle.uncheck();
  await field.selectOption('kelly|starlet motel');
  assert.match(await list.locator('.tourCue:visible').first().innerText(), /Route starts here|La ruta empieza aquí/);
  await toggle.check();
  assert.equal(await list.locator('a').count(), 0, 'An untimed route start is not a dedicated tour');
  await toggle.uncheck();
  await field.selectOption('kelly|mckittrick farm');
  await toggle.check();
  assert.equal(await field.inputValue(), 'kelly|mckittrick farm');
  assert.equal(await list.locator('a').count(), 0);
  await list.getByRole('button').first().click();
  assert.equal(await field.inputValue(), 'kelly|mckittrick farm');
  assert.ok(!(await toggle.isChecked()));
  assert.equal(await list.locator('.tourExtra[open]').count(), 0);
  assert.equal(await list.locator('.tourExtra a').first().isVisible(), false);
  await page.goto(url + '#paseos:long:unknown');
  await page.locator('.tourJump').first().waitFor();
  assert.equal(await field.inputValue(), '');
  assert.equal(await toggle.isChecked(), false);
  assert.deepEqual(errors, []);
  await context.close();
}

try {
  await check('es', 320);
  await check('en', 1280);
} finally {
  await browser.close();
}
