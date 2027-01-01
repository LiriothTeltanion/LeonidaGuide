import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const file = (name) => new URL('../docs/' + name, import.meta.url);
const read = (name) => fs.readFileSync(file(name), 'utf8');
const load = (lang) => {
  const scope = vm.createContext({ window: {} });
  const names = ['geography', 'landmarks', 'names.' + lang, 'players.' + lang, 'signs', 'finds.' + lang];
  for (const name of names) vm.runInContext(read('data/' + name + '.js'), scope);
  return scope.window;
};
const en = load('en'),
  es = load('es');
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
const points = new Map(en.Leonida8.points.map((p) => [p[0], p]));

test('Both languages share the same map records, places and drawings', () => {
  const stable = (w) => w.Leonida8.points.map(([id, kind, x, y]) => [id, kind, x, y]);
  same(stable(en), stable(es));
  assert.equal(en.LeonidaPlaces.x.length, 857);
  assert.equal(points.size, 15605);
  assert.equal(Object.keys(en.Leonida8.categories).length, 112);
  assert.equal(en.Leonida8.points.length, points.size);
  for (const p of en.LeonidaPlaces.x) {
    assert.ok(en.Leonida8.categories[p[1]], p[1]);
    assert.ok(Number.isFinite(p[2]) && Number.isFinite(p[3]));
  }
  for (const w of [en, es]) for (const p of w.Leonida8.points) assert.ok(p[4].trim(), p[0]);
  same(Object.keys(en.Leonida8.categories), Object.keys(es.Leonida8.categories));
});

test('Every record can be saved: the backup only accepts 16 hex digits after "map"', () => {
  for (const id of points.keys()) assert.match(id, /^[a-f0-9]{16}$/);
  const guide = fs.readFileSync(file('guide.js'), 'utf8');
  for (const [, ceiling] of guide.matchAll(/extras8\)\.length >= (\d+)/g)) assert.ok(+ceiling > points.size);
  assert.ok(+guide.match(/Object\.keys\(input\)\.length < (\d+)/)[1] > points.size);
});

test('Player reports carry directions in both languages and hide the name of a spoiler', () => {
  same(Object.keys(en.LeonidaPlayers.d), Object.keys(es.LeonidaPlayers.d));
  same(Object.keys(en.LeonidaPlayers.s), Object.keys(es.LeonidaPlayers.s));
  assert.equal(Object.keys(en.LeonidaPlayers.d).length, 3971);
  for (const w of [en, es])
    for (const [id, name] of Object.entries(w.LeonidaPlayers.s)) {
      const p = w.Leonida8.points.find((x) => x[0] === id);
      assert.ok(name.trim() && p[4] !== name && /spoiler/.test(p[4]), id);
    }
});

test('Every drawing named by the data is present and small', () => {
  const { g, ids, p, t, c } = en.LeonidaSigns;
  let tile = 0;
  for (const [sheet, total] of g) {
    assert.ok(fs.statSync(file('iconos/' + sheet + '.webp')).size < 3e6, sheet);
    for (const id of ids.slice(tile, tile + total)) {
      const { size } = fs.statSync(file('iconos/' + sheet + '/' + id + '.webp'));
      assert.ok(size > 500 && size < 40000, sheet + '/' + id);
    }
    tile += total;
  }
  assert.equal(tile, ids.length);
  assert.ok(t > 0 && c > 0);
  for (const [id, n] of Object.entries(p)) assert.ok(points.has(id) && n >= 0 && n < tile, id);
  const { i, l, s } = en.LeonidaPlaces;
  for (const [id, n] of [i, l, s].flatMap(Object.entries)) {
    assert.ok(points.has(id), id);
    assert.ok(fs.existsSync(file('iconos/' + (n[0] === 'r' ? 'reales/' + n.slice(1) : 'edificios/' + n) + '.webp')), n);
  }
});

test('Every secret and encounter has its illustration', () => {
  const guide = read('guide.js');
  const art = new Set(['x1', 'x2', ...en.LeonidaOnce.s.map((x) => x.id).filter((id) => guide.includes('artS9'))]);
  for (const id of art) assert.ok(fs.statSync(file('arte/' + id + '.webp')).size > 1000, id);
  const total = Object.keys(en.LeonidaOnce.e).length;
  assert.ok(total > 0);
  for (let n = 1; n <= 18; n++) assert.ok(fs.statSync(file('arte/n' + n + '.webp')).size > 1000, 'n' + n);
});

test('One-time finds keep their mission, place and sources in both languages', () => {
  const stable = (w) =>
    ['u', 's', 'a'].map((k) => w.LeonidaOnce[k].map(({ id, cap, tipo, m, fin, f, p }) => [id, cap, tipo, m, fin, f, p]));
  same(stable(en), stable(es));
  const all = ['u', 's', 'a'].flatMap((k) => en.LeonidaOnce[k]);
  assert.equal(new Set(all.map((x) => x.id)).size, all.length);
  assert.equal(all.length, 166);
  for (const x of all) {
    assert.ok(x.t.trim() && x.como.trim(), x.id);
    assert.ok(x.f.length && x.f.every((k) => en.LeonidaOnce.f[k]?.[1].startsWith('https://')), x.id);
    if (x.p) assert.ok(points.has(x.p), x.id);
  }
  same(Object.keys(en.LeonidaOnce.e), Object.keys(es.LeonidaOnce.e));
  same(
    en.LeonidaGallery.map(([, list]) => list),
    es.LeonidaGallery.map(([, list]) => list),
  );
  assert.equal(en.LeonidaGallery.flatMap(([, list]) => list).length, 307);
  same(Object.keys(en.LeonidaSafeCodes), Object.keys(es.LeonidaSafeCodes));
  for (const [id, [code]] of Object.entries(en.LeonidaSafeCodes)) {
    assert.ok(points.has(id), id);
    assert.match(code, /^\d{4,6}$/);
    assert.equal(code, es.LeonidaSafeCodes[id][0]);
  }
});

test('New data holds no Spanish leftovers in English and nothing personal', () => {
  for (const x of ['u', 's', 'a'].flatMap((k) => en.LeonidaOnce[k])) {
    const text = [x.t, x.como, x.da || ''].join(' ').replaceAll('Los Santos', '');
    assert.doesNotMatch(text, /[¿¡«»]|\b(los|las|desde|hasta|cerca|misión)\b/i, x.id);
  }
  for (const name of ['landmarks', 'signs', 'names.en', 'names.es', 'finds.en', 'finds.es']) {
    assert.doesNotMatch(read('data/' + name + '.js'), /partida\.js|(your|tu) PS5|[A-Z]:\\|localhost/i, name);
  }
});

test('Both pages load the new data before the guide', () => {
  for (const [page, lang] of [
    ['index.html', 'en'],
    ['es.html', 'es'],
  ]) {
    const order = [...read(page).matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    const names = ['geography', 'landmarks', 'names.' + lang, 'signs', 'finds.' + lang].map((n) => 'data/' + n + '.js');
    const at = [...names, 'guide.js'].map((n) => order.indexOf(n));
    assert.ok(at.every((n, i) => n >= 0 && (!i || n > at[i - 1])), page);
    if (lang === 'en') assert.ok(order.indexOf('en.js') < order.indexOf('data/names.en.js'));
  }
});
