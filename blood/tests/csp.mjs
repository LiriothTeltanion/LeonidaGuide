// Optional browser test. Playwright intercepts every request in an isolated
// page. No dev server, access to user sessions, app data, or external network.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_LIB || 'playwright');
const bundle = process.argv[2] ? resolve(process.argv[2]) :
  fileURLToPath(new URL('../web/atlas-blood.js', import.meta.url));
const body = readFileSync(bundle);
const browser = await chromium.launch({ headless: true,
  ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
const proof = { browser: browser.version(), cases: [] };
try {
  for (const allow of [true, false]) {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    const errors = [];
    const paths = [];
    const policy = "default-src 'none'; script-src 'self'" +
      (allow ? " 'wasm-unsafe-eval'" : '') + "; connect-src 'none'";
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://127.0.0.1:18871') return route.abort();
      paths.push(url.pathname);
      if (url.pathname === '/') return route.fulfill({
        status: 200, headers: { 'content-security-policy': policy, 'content-type': 'text/html' },
        body: '<!doctype html><title>Atlas test</title><script defer src="/atlas-blood.js"></script>',
      });
      if (url.pathname === '/atlas-blood.js') {
        return route.fulfill({ status: 200, contentType: 'application/javascript', body });
      }
      return route.abort();
    });
    await page.goto('http://127.0.0.1:18871/');
    const result = await page.evaluate(async () => {
      const atlas = window.LeonidaBlood;
      const ready = await atlas.ready;
      const points = [['a', 'red'], ['b', 'blue'], ['c', 'red']];
      const categories = { red: ['Red', 'North'], blue: ['Blue', 'North'] };
      const extras = { mapa: { value: { d: true } }, mapc: { value: { d: true, o: true } } };
      const picks = atlas.select(points, categories, new Set(['red']), true, '', 'North', 'miss', extras);
      const matched = picks ?? points.filter(p => {
        const f = extras['map' + p[0]]?.value;
        return p[1] === 'red' && f?.d && !f.o;
      });
      return { ready, state: atlas.state, usedFallback: picks === null,
        matched: matched.map(p => p[0]) };
    });
    assert.deepEqual(result, { ready: allow, state: allow ? 'ready' : 'fallback',
      usedFallback: !allow, matched: ['a'] });
    assert.deepEqual(paths, ['/', '/atlas-blood.js']);
    assert.deepEqual(errors, []);
    proof.cases.push({ policy, paths, errors, ...result });
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(proof, null, 2));
