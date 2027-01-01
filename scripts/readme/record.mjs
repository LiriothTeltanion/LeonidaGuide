/**
 * Records the README tours from the real guide in docs/, in an empty browser profile and without network access.
 *   PLAYWRIGHT_LIB=<path> node scripts/readme/record.mjs <frames folder> [zoom|light|journal|reports ...]
 * Each tour leaves numbered PNG frames; scripts/readme/media.py turns them into animated WebP and a still.
 */
import { mkdirSync, realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_LIB || 'playwright');
const docs = realpathSync(new URL('../../docs/', import.meta.url));
const [out, ...only] = process.argv.slice(2);
if (!out) throw new Error('Usage: record.mjs <frames folder> [tour ...]');
const origin = 'https://readme.test';

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--mute-audio'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 810 }, colorScheme: 'dark', hasTouch: true });
await context.route('**/*', (route) => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const file = path.join(docs, decodeURIComponent(url.pathname));
  if (!file.startsWith(docs) || !statSync(file, { throwIfNoEntry: false })?.isFile()) return route.fulfill({ status: 404 });
  return route.fulfill({ path: file });
});
const page = await context.newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));

let folder, frame, clip;
const start = async (name, hash, target, wait = 4000, lang = 'index') => {
  folder = path.join(out, name);
  mkdirSync(folder, { recursive: true });
  frame = 0;
  await page.goto(`${origin}/${lang}.html?${name}${hash}`);
  await page.waitForTimeout(wait);
  clip = undefined;
  if (!target) return;
  const box = page.locator(target).first();
  await box.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  const { x, y, width, height } = await box.boundingBox();
  const top = Math.max(0, y);
  clip = { x, y: top, width, height: Math.min(810, y + height) - top };
};
const shot = () => page.screenshot({ path: path.join(folder, String(frame++).padStart(3, '0') + '.png'), clip });

const scene = '#detail .scene8';
/** The map on the whole viewport, as the Full screen button shows it. */
async function wholeMap(name, hash) {
  await start(name, hash, null, 5500);
  await page.locator(scene).getByRole('button', { name: 'Full screen' }).click();
  await page.waitForTimeout(1200);
  const box = await page.locator(scene).boundingBox();
  clip = { x: Math.ceil(box.x), y: Math.ceil(box.y), width: Math.floor(box.width) - 1, height: Math.floor(box.height) - 1 };
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}
const wheel = async (steps, delta, wait, record) => {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, delta);
    await page.waitForTimeout(wait);
    if (record) await shot();
  }
};
/** Two fingers moving apart: the smooth zoom a phone gets. One frame per step. */
async function pinch(x, y, steps, rate) {
  const touch = await context.newCDPSession(page);
  const send = (type, half) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: half ? [-half, half].map((d, id) => ({ x: x + d, y, id })) : [],
    });
  let half = 0;
  for (let i = 0; i < steps; i++) {
    if (!half || half * rate > 190) {
      if (half) await send('touchEnd');
      half = 50;
      await send('touchStart', half);
    }
    half *= rate;
    await send('touchMove', half);
    await page.waitForTimeout(90);
    await shot();
  }
  await send('touchEnd');
}
const tours = {
  /* From the coastline down to one street. */
  async zoom() {
    await wholeMap('zoom', '#3d');
    await wheel(Number(process.env.OUT || 4), 300, 200);
    // Aim at a crossroads, so the last frames show the street and its traffic instead of a roof.
    const [fx, fy] = (process.env.AIM || '0.495,0.542').split(',').map(Number);
    await page.waitForTimeout(1500);
    await shot();
    await pinch(clip.x + clip.width * fx, clip.y + clip.height * fy, Number(process.env.STEPS || 68), Number(process.env.RATE || 1.068));
    console.log('zoom ends at', await page.locator(scene + ' .scale8').innerText());
  },
  /* One corner at four hours of the day. */
  async light() {
    await wholeMap('light', '#3d');
    await wheel(Number(process.env.STEPS || 5), -300, 200);
    const hours = page.locator(scene).getByLabel('Map light').getByRole('button');
    for (let i = 2; i < 6; i++) {
      await hours.nth(i).click();
      await page.waitForTimeout(1800);
      await shot();
    }
  },
  /* A task checked in English is still checked in Spanish. */
  async journal() {
    await start('journal', '#m1', null, 3000);
    await shot();
    await page.locator('#detail').getByRole('button', { name: 'View objectives' }).click();
    await page.waitForTimeout(900);
    await shot();
    await page.locator('#detail input[type=checkbox]').first().click();
    await page.waitForTimeout(900);
    await shot();
    await page.locator('#detail a.language-link').click();
    await page.waitForTimeout(3000);
    await shot();
    await page.locator('#detail').getByRole('button', { name: 'Ver objetivos' }).click();
    await page.waitForTimeout(900);
    await shot();
  },
  /* Directions reported by players, and a spoiler that stays folded until asked. */
  async reports() {
    for (const id of ['9735276df9dcbef1', '82dec937de1d4f85', '072b2fa131dd85f8', 'd25ba37aa2c8e3d4']) {
      await page.goto(`${origin}/index.html?reports${id}#punto-${id}`);
      await page.waitForTimeout(4200);
      if (!frame || folder !== path.join(out, 'reports')) {
        folder = path.join(out, 'reports');
        mkdirSync(folder, { recursive: true });
        frame = 0;
        clip = undefined;
      }
      await page.locator('#detail .open9').scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await shot();
    }
  },
};
for (const name of only.length ? only : Object.keys(tours)) await tours[name]();
await browser.close();
