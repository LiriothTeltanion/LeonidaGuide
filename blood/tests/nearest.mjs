// The same public atlas and original distance/flag semantics as choose8.
// No personal records, game progress or network access are required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const docs = resolve(process.argv[2] || 'docs');
const bundle = process.argv[3] ? resolve(process.argv[3]) :
  fileURLToPath(new URL('../web/atlas-blood.js', import.meta.url));
const raw = readFileSync(join(docs, 'data/geography.js'), 'utf8');
const marker = 'window.Leonida8=';
const line = raw.split('\n').find(l => l.startsWith(marker));
const { points, categories } = JSON.parse(line.slice(marker.length).replace(/;\s*$/, ''));
const source = readFileSync(bundle, 'utf8');
await import(pathToFileURL(bundle).href);
const atlas = globalThis.LeonidaBlood;
assert(await atlas.ready);
const flags = Object.create(null);
const flag = p => flags['map' + p[0]]?.value || {};
const distance = (p, q) => Math.hypot(p[2] - q[2], p[3] - q[3]);
let cases = 0;
function check(data, p) {
  const expected = data.filter(q => q !== p && !flag(q).o)
    .sort((a, b) => distance(p, a) - distance(p, b)).slice(0, 5);
  const found = atlas.nearest(data, p, flag, distance);
  assert.ok(Array.isArray(found), 'Unexpected fallback');
  assert.equal(found.length, expected.length);
  for (let i = 0; i < found.length; i++) assert.equal(found[i], expected[i]);
  cases++;
}

// Empty result, same coordinates and tied distances across the fifth slot.
// Reordering in place simulates the guide's route sort after filtering.
const origin = ['origin', '', 0, 0];
const ring = Array.from({ length: 8 }, (_, i) => ['ring' + i, '', i % 2 ? 1 : -1, 0]);
ring.push(['other', '', 0, 0], origin);
check([], origin);
check([origin], origin);
check(ring, origin);
check(ring.reverse(), origin);
flags.mapother = { value: { d: true } };
check(ring, origin);
flags.mapother.value.o = true;
check(ring, origin);
delete flags.mapother;
check(ring, origin);
for (let n = 0; n <= 8; n++) check(ring.slice(0, n), origin);
for (let i = 0; i < 40; i++) check(points, points[(i * 307) % points.length]);
for (let i = 0; i < points.length; i += 61) flags['map' + points[i][0]] = { value: { o: true } };
for (const key of Object.keys(categories)) {
  const subset = points.filter(p => p[1] === key);
  check(subset, points[0]);
  check(subset.reverse(), subset[0] ?? points[0]);
}
const featured = new Set([points[0][1]]);
for (let i = 0; i < points.length; i++) flags['map' + points[i][0]] = { value: { o: i % 3 !== 0 } };
for (const mode of ['', 'want', 'got', 'photo', 'files']) {
  const subset = atlas.select(points, categories, featured, false, '', '', mode, flags);
  for (let i = 0; i < 12; i++) check(subset, points[i * 53]);
}
for (const p of points) flags['map' + p[0]].value.o = true;
check(points, points[0]);
for (let i = 0; i < 12; i++) {
  flags['map' + points[i][0]].value.o = false;
  check(points, points[11]);
}

// Seeded fuzzing produces many exact ties on a small integer lattice.
let seed = 0x512f13;
function next() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed >>> 16;
}
for (let t = 0; t < 700; t++) {
  const sample = Array.from({ length: next() % 180 }, (_, i) => {
    const id = 'x' + i;
    flags['map' + id] = { value: { o: next() % 3 === 0 } };
    return [id, '', next() % 11 - 5, next() % 11 - 5];
  });
  check(sample, sample[t % 2 ? 0 : sample.length] ?? origin);
}
assert.equal(atlas.nearest(ring, origin, flag, () => NaN), null);
assert.equal(atlas.nearest(new Array(1000001), origin, flag, distance), null);
assert.equal(atlas.state, 'ready');
const context = { WebAssembly, atob };
runInNewContext(source, context);
assert.equal(context.LeonidaBlood.nearest(ring, origin, flag, distance), null);
assert(await context.LeonidaBlood.ready);
for (const runtime of [undefined, { instantiate: async () => { throw Error('Blocked'); } }]) {
  const ctx = { WebAssembly: runtime, atob };
  runInNewContext(source, ctx);
  assert.equal(await ctx.LeonidaBlood.ready, false);
  assert.equal(ctx.LeonidaBlood.nearest(ring, origin, flag, distance), null);
}

// A broken module must yield null before returning any untrusted index.
for (const failure of ['trap', 'count', 'range', 'tie', 'excluded']) {
  const ctx = { atob, WebAssembly: { instantiate: async (...args) => {
    const { instance: { exports: api } } = await WebAssembly.instantiate(...args);
    return { instance: { exports: { ...api, nearest_pending(...params) {
      if (failure === 'trap') throw new WebAssembly.RuntimeError('Trap');
      const count = api.nearest_pending(...params);
      if (failure === 'count') return count + 1;
      const indices = new Uint32Array(api.memory.buffer, params[2], 5);
      indices[0] = failure === 'range' ? params[1] : failure === 'tie' ? indices[1] : ring.indexOf(origin);
      return count;
    } } } };
  } } };
  runInNewContext(source, ctx);
  assert(await ctx.LeonidaBlood.ready);
  assert.equal(ctx.LeonidaBlood.nearest(ring, origin, flag, distance), null);
  assert.equal(ctx.LeonidaBlood.state, 'fallback');
}
console.log(JSON.stringify({ places: points.length, cases, fallbackChecks: 10, state: atlas.state }));
