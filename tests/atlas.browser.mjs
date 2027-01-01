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
      document.querySelector('#detail .count8')?.innerText.startsWith('8 '),
    );
    await dialog.locator('.row8').first().press('Enter');
    assert.ok(await mark.evaluate((el) => el === document.activeElement), 'Focus on selected location');
    await page.keyboard.press('Space');
    await dialog.locator('.grab81[aria-pressed="true"]').waitFor();
    assert.ok(await mark.evaluate((el) => el === document.activeElement), 'Focus after marking');
    const hash = new URL(page.url()).hash;
    assert.match(hash, /^#punto-/);
    for (let i = 0; i < 12; i++) await canvas.press('+');
    await expectZoom(420);

    if (gpu) {
      const world = scene.locator('canvas.world9');
      await world.waitFor({ timeout: 45000 });
      await scene.locator('.pins9').waitFor({ state: 'attached' });
      await world.evaluate((el) =>
        el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
      );
      await page.waitForFunction(() => !document.querySelector('canvas.world9, .pins9'));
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
    assert.match(await dialog.locator('.count8').innerText(), /^8 /);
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

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: [process.argv.includes('--disable-webgl') ? '--disable-webgl' : '--enable-gpu', '--mute-audio'],
});
try {
  await checkAtlas(browser, 'en', 1440);
  await checkAtlas(browser, 'es', 390);
} finally {
  await browser.close();
}
