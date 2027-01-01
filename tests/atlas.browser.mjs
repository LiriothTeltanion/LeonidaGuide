/**
 * Optional offline check. Run `node tests/atlas.browser.mjs` with Playwright
 * and Chromium installed. PLAYWRIGHT_LIB can point to a separate Playwright
 * package and CHROMIUM_EXECUTABLE_PATH can select an existing browser binary.
 * Append --disable-webgl to check classic canvas startup explicitly.
 * Each case uses an empty, ephemeral profile. No web server is needed.
 */
import assert from 'node:assert/strict';
import { realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_LIB || 'playwright');
const docs = realpathSync(new URL('../docs/', import.meta.url));
const origin = 'https://atlas.test';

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

// The atlas uses the classic canvas on software-only renderers. Check the
// browser independently so a broken renderer cannot silently skip this test.
function supportsWorld() {
  const gl = document.createElement('canvas').getContext('webgl2', {
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl || typeof DecompressionStream !== 'function') return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const chip = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|basic render|software/i.test(chip);
}

async function checkAtlas(browser, lang, width) {
  const started = performance.now();
  const context = await browser.newContext({
    viewport: { width, height: 928 },
    hasTouch: width < 500,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  try {
    const errors = [];
    await context.route('**/*', (route) => {
      const file = localFile(route.request());
      if (file) return route.fulfill({ path: file });
      errors.push('Blocked request: ' + new URL(route.request().url()).pathname);
      return route.abort();
    });
    await context.setOffline(true);
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (error) => errors.push(error.message));
    const gpu = await page.evaluate(supportsWorld);
    const target = lang === 'en' ? 'es' : 'en';
    await page.goto(origin + (lang === 'en' ? '/index.html' : '/es.html') + '#3d');
    const dialog = page.locator('#detail[open]');
    const search = dialog.getByRole('searchbox');
    const mark = dialog.locator('.grab81');
    const canvas = dialog.locator('.canvas8');
    const scene = dialog.locator('.scene8');
    const expectZoom = (value) =>
      page.waitForFunction(
        (zoom) => document.querySelector('#detail .scale8')?.textContent.split(' · ').at(-1) === zoom,
        value.toFixed(1) + '×',
      );

    await dialog.locator('.scene8.isDepth82').waitFor();
    await search.fill('Slinger');
    await page.waitForFunction(() =>
      document.querySelector('#detail .count8')?.innerText.startsWith('10 '),
    );
    // The sticky header used to obscure the primary action when the keyboard
    // opened a lower result. Returning should restore that exact row.
    const sixth = dialog.locator('.results8 .row8').nth(5);
    await sixth.press('Enter');
    await mark.waitFor();
    const focusVisible = (node) => {
      const box = node.getBoundingClientRect();
      const center = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return node === document.activeElement && node.contains(center);
    };
    await page.waitForFunction(focusVisible, await mark.elementHandle());
    await dialog.locator('.focus8').getByRole('button', { name: /^(Volver a los resultados|Back to results|Return to results)$/i }).press('Enter');
    await page.waitForFunction(focusVisible, await sixth.elementHandle());
    await dialog.locator('.row8').first().press('Enter');
    assert.ok(await mark.evaluate((el) => el === document.activeElement), 'Focus on selected location');
    await page.keyboard.press('Space');
    await dialog.locator('.grab81[aria-pressed="true"]').waitFor();
    assert.ok(await mark.evaluate((el) => el === document.activeElement), 'Focus after marking');
    const hash = new URL(page.url()).hash;
    assert.match(hash, /^#punto-/);
    for (let i = 0; i < 12; i++) await canvas.press('+');
    await expectZoom(420);
    // Keep Ctrl shortcuts available to the browser's own page zoom.
    await canvas.press('Control+-');
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expectZoom(420);

    if (gpu) {
      const world = scene.locator('canvas.world9');
      await world.waitFor({ timeout: 45000 });
      await scene.locator('.pins9').waitFor({ state: 'attached' });
      if (width < 500) {
        for (const [w, h] of [[320, 568], [568, 320], [667, 375]]) {
          await page.setViewportSize({ width: w, height: h });
          const tools = scene.locator('.hours9 button');
          await tools.last().scrollIntoViewIfNeeded();
          assert.equal(await tools.count(), 8);
          const contained = await scene.evaluate((node) => {
            const box = node.getBoundingClientRect();
            const credit = node.querySelector('.credit8').getBoundingClientRect();
            return [...node.querySelectorAll('.hours9 button')].every((button) => {
              const r = button.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && r.top >= box.top && r.bottom <= box.bottom &&
                r.left >= box.left && r.right <= box.right &&
                (r.bottom <= credit.top || r.top >= credit.bottom || r.left >= credit.right || r.right <= credit.left);
            });
          });
          assert.ok(contained, 'Lighting controls clipped or covering the attribution at ' + w);
          await tools.last().click({ trial: true });
        }
        await page.setViewportSize({ width, height: 928 });
      }
      await world.evaluate((el) =>
        el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
      );
      await page.waitForFunction(() => !document.querySelector('canvas.world9, .pins9'));
      await scene.locator('.hours9').waitFor({ state: 'hidden' });
    }
    // Exercise a fresh draw on the fallback, including after forced context loss.
    await canvas.press('ArrowLeft');
    await canvas.press('-');
    await expectZoom(273);
    await canvas.press('+');
    await canvas.press('+');
    await expectZoom(420);
    assert.equal(await page.locator('canvas.world9, .pins9').count(), 0, 'No stale overlays');

    await dialog.locator('a.language-link').click();
    await page.locator('html[lang="' + target + '"] #detail .grab81[aria-pressed="true"]').waitFor();
    await dialog.locator('.scene8.isDepth82').waitFor();
    await expectZoom(420);
    assert.equal(await search.inputValue(), 'Slinger');
    assert.match(await dialog.locator('.count8').innerText(), /^10 /);
    assert.equal(new URL(page.url()).hash, hash);
    assert.ok(!page.url().includes('Slinger'), 'Search stays out of the URL');
    assert.equal(
      await page.evaluate(() =>
        Object.keys(sessionStorage).some((key) => key.startsWith('leonida:atlas-language:')),
      ),
      false,
      'Language transfer consumed',
    );

    await dialog.locator('.depthMode82').click();
    await expectZoom(140);
    await canvas.press('+');
    await canvas.press('-');
    await expectZoom(91);
    await canvas.press('+');
    await canvas.press('+');
    await expectZoom(140);
    assert.deepEqual(errors, []);
    console.log(
      lang + ' → ' + target,
      width,
      'px: passed in',
      Math.round(performance.now() - started),
      'ms;',
      gpu ? 'WebGL context loss verified' : 'classic canvas (WebGL loss skipped)',
    );
  } finally {
    await context.close();
  }
}

// Simulate a dropped 3D script without relying on any remote service. Successful
// downloads are reused and a second failure must leave the classic map interactive.
async function checkReconnect(browser, target, scenario) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    if (!(await page.evaluate(supportsWorld))) return;
    const attempts = new Map([['mundo.js', 0], ['motor.js', 0]]);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await context.route('**/*', (route) => {
      const file = localFile(route.request());
      if (!file) {
        errors.push('Unexpected request outside the guide');
        return route.abort();
      }
      const name = path.basename(file);
      if (attempts.has(name)) {
        attempts.set(name, attempts.get(name) + 1);
        if (name === target && (scenario === 'missing' || attempts.get(name) === 1))
          return route.abort('internetdisconnected');
      }
      return route.fulfill({ path: file });
    });
    if (scenario === 'reconnect') await context.setOffline(true);
    const failed = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/' + target));
    await page.goto(origin + '/index.html#3d');
    await failed;
    const map = page.locator('#detail');
    const search = map.getByRole('searchbox');
    const count = map.locator('.count8');
    const world = map.locator('canvas.world9');
    await map.locator('.canvas8').waitFor();
    await search.fill('Dollface');
    await count.filter({ hasText: /^1 location · / }).waitFor();
    const progress = () => page.evaluate(() => localStorage.getItem('leonida-public/v1'));
    const before = await progress();
    if (scenario === 'reconnect') {
      assert.equal(attempts.get(target), 1);
      await context.setOffline(false);
    }
    if (scenario === 'missing') {
      // Cover two retry windows and several repaints without triggering another network attempt.
      await page.waitForTimeout(2800);
      await search.fill('Slinger');
      await count.filter({ hasText: /^10 locations · / }).waitFor();
      assert.equal(await world.count(), 0);
      assert.equal(await map.locator('.pins9').count(), 0);
    } else {
      await world.waitFor({ timeout: 15000 });
      assert.equal(await world.count(), 1);
      assert.equal(await search.inputValue(), 'Dollface');
      assert.match(await count.innerText(), /^1 location · /);
    }
    for (const [name, total] of attempts) assert.equal(total, name === target ? 2 : 1, name);
    assert.equal(await progress(), before);
    assert.deepEqual(errors, []);
    console.log(target, scenario, 'passed');
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: [process.argv.includes('--disable-webgl') ? '--disable-webgl' : '--enable-gpu', '--mute-audio'],
});
try {
  await checkAtlas(browser, 'en', 1440);
  await checkAtlas(browser, 'es', 390);
  await checkReconnect(browser, 'mundo.js', 'reconnect');
  await checkReconnect(browser, 'motor.js', 'transient');
  await checkReconnect(browser, 'motor.js', 'missing');
} finally {
  await browser.close();
}
