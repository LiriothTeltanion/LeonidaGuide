import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const file = (name) => new URL('../docs/' + name, import.meta.url);
const read = (name) => fs.readFileSync(file(name), 'utf8');
const data = (lang) => {
  const scope = vm.createContext({ window: {} });
  for (const section of ['entries', 'stories']) {
    vm.runInContext(read('data/' + section + '.' + lang + '.js'), scope);
  }
  return vm.runInContext('({guide:LEONIDA, stories:stories82, places:places82})', scope);
};
const en = data('en'),
  es = data('es');
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));

test('The same links, IDs and objectives work in both languages', () => {
  const stable = (g) =>
    g.items.map(([id, layer, kind, , , zone, source, anchor]) => [id, layer, kind, zone, source, anchor]);
  same(stable(en.guide), stable(es.guide));
  same(en.guide.sources, es.guide.sources);
  assert.equal(en.guide.items.length, 2182);
  assert.equal(new Set(en.guide.items.map((row) => row[0])).size, 2182);
  assert.equal(en.guide.sources.length, 1491);
  let total = 0;
  for (let n = 1; n <= 200; n++) {
    const key = 'm' + n,
      a = en.guide.details[key],
      b = es.guide.details[key];
    assert.equal(a.steps.length, b.steps.length, key);
    assert.ok(
      a.steps.every((s) => typeof s === 'string' && s.trim()),
      key,
    );
    assert.equal(a.text.length, b.text.length);
    total += a.steps.length;
    assert.ok(en.stories[key].intro && es.stories[key].intro);
    same(
      en.places[key]?.map((x) => x.pin),
      es.places[key]?.map((x) => x.pin),
    );
    assert.ok(fs.statSync(file('arte/' + key + '.webp')).size > 1000);
  }
  assert.equal(total, 1007);
  assert.equal(Object.values(en.places).flat().length, 224);
});

test('Every story location resolves to a map record', () => {
  const scope = vm.createContext({ window: {} });
  for (const key of ['geography', 'open-map']) vm.runInContext(read('data/' + key + '.js'), scope);
  const { Leonida8: map, OGM83: streets } = scope.window;
  assert.equal(Object.keys(map.categories).length, 109);
  assert.equal(map.points.length, 10777);
  assert.equal(streets.buildings, 9896);
  const ids = new Set(map.points.map((p) => p[0]));
  for (const { pin } of Object.values(en.places).flat()) assert.ok(ids.has(pin), pin);
  for (const [, kind, x, y] of map.points)
    assert.ok(map.categories[kind] && Number.isFinite(x) && Number.isFinite(y));
});

test('Both entry points use only local scripts and segregate personal data', () => {
  for (const [page, lang] of [
    ['index.html', 'en'],
    ['es.html', 'es'],
  ]) {
    const html = read(page);
    assert.ok(html.includes('lang="' + lang + '"'));
    assert.ok(html.includes('entries.' + lang + '.js'));
    assert.doesNotMatch(html, /partida\.js|mi-ps5|https?:\/\/localhost|[A-Z]:\\/i);
    for (const [, src] of html.matchAll(/<script[^>]*src="([^"]+)"/g)) {
      assert.match(src, /^[a-zA-Z0-9./-]+$/);
      assert.ok(!src.includes('..') && fs.existsSync(file(src)), src);
    }
  }
  assert.doesNotMatch(read('guide.js'), /PARTIDA9|mi-ps5|[A-Z]:\\Users\\/i);
  for (const name of ['guide.js', 'en.js']) new vm.Script(read(name));
});

test('Book exchanges and meditation locations retain the same source in both languages', () => {
  for (const [guide, title, wrong] of [
    [en.guide, 'Book exchange', /Drive-ins/i],
    [es.guide, 'Intercambio de libros', /Autocines/i],
  ]) {
    const books = guide.items.filter((item) => item[2] === 'intercambio');
    const spots = guide.items.filter((item) => item[2] === 'meditacion');
    assert.equal(books.length, 7);
    assert.equal(spots.length, 10);
    for (const row of books) {
      assert.ok(row[4].startsWith(title));
      assert.doesNotMatch(row[4], wrong);
      assert.ok(guide.sources[row[6]].endsWith('/gta-6-all-book-swap-locations/'));
    }
    for (const row of spots) {
      assert.ok(guide.sources[row[6]].endsWith('/gta-6-all-meditation-spot-locations/'));
      assert.doesNotMatch(row[4], /See source|Consultar fuente/i);
    }
  }
});
