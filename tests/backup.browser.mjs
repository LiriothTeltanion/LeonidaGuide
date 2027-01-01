/**
 * Exercise export, import, merge and recovery against the real static pages.
 * Only anonymous, disposable browser contexts and synthetic data are used.
 * Run with Playwright installed, or set PLAYWRIGHT_LIB to its package directory.
 */
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_LIB || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const origin = 'https://backup.test';
const docs = realpathSync(new URL('../docs/', import.meta.url));
const storage = 'leonida-public/v1';
const timestamp = '2025-01-01T00:00:00.000Z';
const errors = [];

async function open(lang, width, hash = 'copia') {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 400 ? 680 : 820 },
    locale: lang,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  await ctx.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && route.request().method() === 'GET') {
      try {
        const file = realpathSync(path.resolve(docs, '.' + decodeURIComponent(url.pathname)));
        if (file.startsWith(docs + path.sep) && statSync(file).isFile()) return route.fulfill({ path: file });
      } catch {
        // Missing files are reported with unexpected network attempts.
      }
    }
    errors.push(url.origin + url.pathname);
    return route.abort();
  });
  await ctx.setOffline(true);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message));
  const url = origin + (lang === 'en' ? '/index.html' : '/es.html');
  await page.goto(url + '#' + hash);
  const dialog = page.locator('#detail');
  await dialog.waitFor();
  const action = (en, es) => dialog.getByRole('button', { name: lang === 'en' ? en : es, exact: true });
  const slots = () =>
    page.evaluate((key) => [localStorage.getItem(key), localStorage.getItem(key + '/anterior')], storage);
  const input = dialog.locator('input[type=file]');
  const raw = dialog.locator('#raw');
  const message = dialog.locator('#message');
  const review = dialog.locator('.backupReview');
  const merge = action('Confirm merge', 'Confirmar combinación');
  const inspect = action('Review text', 'Revisar texto');
  const show = action('Show JSON', 'Mostrar JSON');
  const whole = action('Use entire backup', 'Usar la copia completa');
  const replace = action('Confirm replacement', 'Confirmar reemplazo');
  const previous = action('Restore previous backup', 'Recuperar copia anterior');
  const restore = action('Confirm restore', 'Confirmar restauración');
  const paste = async (object) => {
    await raw.fill(JSON.stringify(object));
    await inspect.click();
    await merge.waitFor();
  };
  const select = (buffer) =>
    input.setInputFiles({ name: 'example.json', mimeType: 'application/json', buffer });
  const download = async () => {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      action('Save JSON', 'Guardar JSON').click(),
    ]);
    assert.equal(file.suggestedFilename(), 'Leonida-Guia-VI.json');
    const data = readFileSync(await file.path());
    await file.delete();
    return data;
  };
  return {
    ctx,
    page,
    url,
    dialog,
    action,
    slots,
    input,
    raw,
    message,
    review,
    merge,
    inspect,
    show,
    whole,
    replace,
    previous,
    restore,
    paste,
    select,
    download,
  };
}

async function sample(lang, width) {
  const p = await open(lang, width, 'm1');
  const [local, previous] = await p.slots();
  assert.equal(previous, null);
  const initial = JSON.parse(local);
  assert.equal(initial.last, 'm1');
  assert.deepEqual(initial.records, {});
  assert.deepEqual(initial.events, []);
  const notes = p.dialog.getByLabel(lang === 'en' ? 'My notes' : 'Mis notas', { exact: true });
  await p.action('Add to route', 'Añadir a mi ruta').click();
  await notes.fill('Example · áéíú · דוגמה · 🌴');
  await p.page.locator('#close').click();
  await p.page.goto(p.url + '#copia');
  await p.show.click();
  const text = JSON.parse(await p.raw.inputValue());
  const data = await p.download();
  const file = JSON.parse(data);
  assert.ok(file.exportedAt);
  delete file.exportedAt;
  delete text.exportedAt;
  assert.deepEqual(file, text);
  assert.deepEqual(file.route, ['m1']);
  assert.equal(file.records.m1.note, 'Example · áéíú · דוגמה · 🌴');
  await p.ctx.close();
  return data;
}

async function transfer(lang, width, file) {
  const p = await open(lang, width);
  assert.deepEqual(await p.slots(), [null, null]);
  await p.select(file);
  await p.merge.waitFor();
  assert.deepEqual(await p.slots(), [null, null]);
  assert(await p.message.evaluate((el) => el === document.activeElement));
  assert(
    await p.message.evaluate((el) => {
      const r = el.getBoundingClientRect(),
        d = el.closest('dialog');
      return (
        r.top >= d.querySelector('.modalHeader').getBoundingClientRect().bottom &&
        r.bottom <= d.getBoundingClientRect().bottom
      );
    }),
  );
  assert.equal(await p.dialog.evaluate((el) => el.scrollWidth - el.clientWidth), 0);
  await p.page.keyboard.press('Tab');
  assert(await p.merge.evaluate((el) => el === document.activeElement));
  await p.merge.press('Enter');
  const first = await p.slots();
  const earlier = JSON.parse(first[0]);
  assert.deepEqual(earlier.records, JSON.parse(file).records);
  assert.deepEqual(earlier.route, ['m1']);
  await p.page.reload();
  await p.paste(earlier);
  await p.merge.click();
  assert.deepEqual(await p.slots(), first, 'Reimport must preserve the previous backup');
  await p.paste(earlier);
  await p.whole.click();
  await p.action('Back to review', 'Volver a la revisión').click();
  assert.deepEqual(await p.slots(), first);
  await p.whole.click();
  await p.replace.click();
  assert.deepEqual(await p.slots(), first);

  // Simulate a second device that continued typing during event coalescing.
  const update = structuredClone(earlier);
  const edit = update.events.find((event) => event.kind === 'records' && event.after?.note);
  const next = new Date(Date.parse(edit.at) + 1000).toISOString();
  edit.after.note = 'Newer example';
  edit.at = next;
  update.records.m1.note = edit.after.note;
  update.records.m1.updated = next;
  update.records.m1.checked = [0, 2];
  const personal = 'u-' + 'a'.repeat(20);
  update.personal[personal] = {
    title: 'Example',
    sub: '',
    layer: 'secreto',
    zone: '_none',
    updated: timestamp,
  };
  update.records.m2 = { status: 'done', favorite: true, updated: timestamp };
  update.route = [personal, 'm1', 'm2'];
  update.book['note-v5-fishing'] = { text: 'One example', updated: timestamp };
  update.sessions['b'.repeat(20)] = {
    date: '2025-01-01',
    mode: 'plan',
    minutes: 15,
    links: [personal, 'm1'],
    title: 'Try it',
    archived: false,
    body: '',
    next: '',
    updated: timestamp,
  };
  update.extras8['map' + 'c'.repeat(16)] = { value: { d: true, n: 'Example' }, updated: timestamp };
  await p.paste(update);
  assert.equal(await p.review.locator('dd').count(), 7);
  assert(!(await p.review.innerText()).includes(edit.after.note));
  assert.equal(await p.dialog.evaluate((el) => el.scrollWidth - el.clientWidth), 0);
  await p.merge.click();
  const combined = await p.slots();
  const saved = JSON.parse(combined[0]);
  assert.equal(saved.records.m1.note, 'Newer example');
  assert.deepEqual(saved.route, ['m1', personal, 'm2']);
  assert.deepEqual(
    saved.events.find((e) => e.id === edit.id),
    edit,
  );
  assert.deepEqual(saved.records.m1.checked, [0, 2]);
  assert.deepEqual(JSON.parse(combined[1]), earlier);
  await p.paste(earlier);
  await p.merge.click();
  assert.deepEqual(await p.slots(), combined, 'Merging older entries must preserve both backups');
  await p.previous.click();
  await p.restore.click();
  assert.deepEqual(
    (await p.slots()).map((json) => JSON.parse(json)),
    [earlier, saved],
  );
  await p.previous.click();
  await p.restore.click();
  assert.deepEqual(
    (await p.slots()).map((json) => JSON.parse(json)),
    [saved, earlier],
  );
  await p.page.reload();
  const roundTrip = JSON.parse(await p.download());
  delete roundTrip.exportedAt;
  assert.deepEqual(roundTrip, saved);
  await p.paste(earlier);
  await p.whole.click();
  assert.deepEqual(await p.slots(), combined);
  await p.replace.click();
  assert.deepEqual(
    (await p.slots()).map((json) => JSON.parse(json)),
    [earlier, saved],
  );
  await p.ctx.close();
}

async function interrupted(lang, width, file) {
  const p = await open(lang, width);
  const sample = JSON.parse(file);
  const empty = [null, null];
  await p.paste(sample);
  await p.whole.click();
  await p.raw.fill('{');
  assert.equal(await p.replace.count(), 0);
  assert.equal(await p.message.textContent(), '');
  await p.inspect.click();
  assert.match(await p.message.innerText(), /JSON/);
  assert.equal(await p.review.locator('button').count(), 0);
  await p.paste(sample);
  await p.select(Buffer.alloc(4 * 1024 * 1024 + 1, 32));
  assert.match(await p.message.innerText(), /4 MiB/);
  assert.equal(await p.merge.count(), 0);
  await p.paste(sample);
  await p.show.click();
  assert.equal(await p.review.locator('button').count(), 0);
  await p.raw.fill(JSON.stringify({ ...sample, edition: 999 }));
  await p.inspect.click();
  assert.equal(await p.merge.count(), 0);
  assert.deepEqual(await p.slots(), empty);

  // Hold a read in flight, then change the draft. Completing the old file
  // must not replace the draft or make its old merge action available.
  await p.page.evaluate(() => {
    const read = File.prototype.text;
    File.prototype.text = function () {
      return new Promise((resolve) => {
        window.finishPending = () => resolve(read.call(this));
      });
    };
  });
  await p.select(file);
  await p.page.waitForFunction(() => !!window.finishPending);
  await p.raw.fill('Newer draft');
  await p.page.evaluate(() => window.finishPending());
  await p.page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  assert.equal(await p.raw.inputValue(), 'Newer draft');
  assert.equal(await p.merge.count(), 0);
  await p.page.reload();

  // Simulate a quota error specifically on the second storage write.
  await p.page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException('Test quota', 'QuotaExceededError');
      return original.call(this, k, v);
    };
  }, storage);
  await p.paste(sample);
  await p.merge.click();
  assert.deepEqual(await p.slots(), empty);
  await p.page.reload();
  await p.paste(sample);
  await p.merge.click();
  const first = await p.slots();
  await p.previous.click();
  await p.show.click();
  assert.equal(await p.restore.count(), 0);
  await p.paste(sample);

  // A second tab writes after the review appeared. Never overwrite it.
  const second = await p.ctx.newPage();
  await second.goto(p.url + '#m2');
  await second.locator('#detail[open]').waitFor();
  const other = await p.slots();
  assert.notEqual(other[0], first[0]);
  await p.merge.click();
  assert.deepEqual(await p.slots(), other);
  await p.ctx.close();
}

// Moving the two alternate lesson pins across devices must keep both marks,
// but the completion checklist should credit only one introductory lesson.
async function mapProgress(lang) {
  const p = await open(lang, 390, 'c:meditacion-001');
  const en = lang === 'en';
  const goal = p.dialog.locator('[data-key="meditacion"] input');
  const links = p.dialog.locator('.guide8').getByRole('button', { name: en ? /^Map · / : /^Mapa · / });
  for (const i of [0, 1]) {
    await p.page.goto(p.url + '#c:meditacion-001');
    await links.nth(i).click();
    const marker = p.dialog.locator('.focus8 [data-mark="o"]');
    await marker.click();
    await p.action('Related entry', 'Ficha relacionada').click();
    await links.first().waitFor();
    const data = JSON.parse((await p.slots())[0]);
    assert.equal(Object.keys(data.records).length, 0);
    assert.equal(Object.values(data.extras8).filter((x) => x.value.o).length, i + 1);
    await p.page.goto(p.url + '#finales100');
    assert.equal(await goal.inputValue(), '1');
  }
  await goal.fill('15');
  await goal.press('Tab');
  await p.page.goto(p.url + '#copia');
  const data = await p.download();
  await p.ctx.close();
  const other = await open(en ? 'es' : 'en', 320);
  await other.select(data);
  await other.merge.click();
  await other.page.goto(other.url + '#finales100');
  assert.equal(await other.dialog.locator('[data-key="meditacion"] input').inputValue(), '15');
  const restored = JSON.parse((await other.slots())[0]);
  assert.equal(Object.values(restored.extras8).filter((x) => x.value?.o).length, 2);
  await other.ctx.close();
}

// Source lists disagree on numbering. Cross-check each title with the street on its own pin.
// Reading a shelf clue or returning to an entry must never mark a book as collected.
async function bookDirections(lang) {
  const p = await open(lang, lang === 'es' ? 320 : 390, 'c:intercambio-001');
  const en = lang === 'en';
  const streets = [
    'Beaumont Avenue',
    'Dolphin Drive',
    'SW 3rd Avenue',
    'Neptune Circle',
    'Mamey Circle',
    'Reservoir Street',
    'Fortuna Street',
  ];
  const bookTitles = [
    'Wizard',
    'Killer Prom',
    'Thighlander',
    'Dollface',
    'Outback Gas Junkie',
    'Humanity vs Space',
    'Badlands Revenge',
  ];
  const pins = new Set();
  for (const [index, street] of streets.entries()) {
    const ref = 'c:intercambio-' + String(index + 1).padStart(3, '0');
    await p.page.goto(p.url + '#' + ref);
    const guide = p.dialog.locator('.guide8');
    await guide.waitFor();
    assert.ok((await guide.innerText()).includes(street));
    const jump = guide.getByRole('button', { name: en ? /^Map · / : /^Mapa · / });
    assert.equal(await jump.count(), 1);
    await jump.click();
    const detail = p.dialog.locator('.focus8');
    await detail.locator('h3').waitFor();
    const hash = new URL(p.page.url()).hash;
    pins.add(hash);
    assert.ok((await detail.innerText()).includes(street));
    assert.ok((await detail.locator('h3').innerText()).includes(bookTitles[index]));
    const search = p.dialog.locator('.filters8 input[type="search"]');
    const queries = [street, bookTitles[index]];
    if (index === 3) queries.push('Vespucci Island', en ? 'lighthouse' : 'faro');
    for (const q of queries) {
      await search.fill(q);
      const row = p.dialog.locator('.results8 .row8').filter({ hasText: bookTitles[index] });
      assert.equal(await row.count(), 1, q);
      if (q === 'Dollface') {
        const singular = en ? /^1 location · / : /^1 punto · /;
        await p.dialog.locator('.count8').filter({ hasText: singular }).waitFor();
      }
      await row.click();
      await detail.locator('h3').waitFor();
      assert.equal(new URL(p.page.url()).hash, hash);
    }
    await p.action('Related entry', 'Ficha relacionada').click();
    await guide.waitFor();
    assert.equal(decodeURIComponent(new URL(p.page.url()).hash), '#' + ref);
    const saved = JSON.parse((await p.slots())[0]);
    assert.equal(Object.keys(saved.records).length, 0);
    assert.equal(Object.keys(saved.extras8).length, 0);
    assert.equal(saved.route.length, 0);
  }
  assert.equal(pins.size, 7);
  await p.ctx.close();
}

try {
  for (const lang of ['en', 'es']) {
    const file = await sample(lang, 390);
    const to = lang === 'en' ? 'es' : 'en';
    await transfer(to, lang === 'en' ? 320 : 1360, file);
    await interrupted(to, 390, file);
    await mapProgress(lang);
    await bookDirections(lang);
    console.log(lang + ' to ' + to + ' · private backup transfer and recovery passed');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
