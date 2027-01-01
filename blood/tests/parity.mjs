// Integration tests exercise the same data as the guide, without evaluating
// the data file as code, reading personal progress or talking to any server.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const docs = resolve(process.argv[2] || 'docs');
const bundle = process.argv[3] ? resolve(process.argv[3]) :
  fileURLToPath(new URL('../web/atlas-blood.js', import.meta.url));
const raw = readFileSync(join(docs, 'data/geography.js'), 'utf8');
const marker = 'window.Leonida8=';
const line = raw.split('\n').find(l => l.startsWith(marker));
assert(line, 'Missing Leonida8 data');
const { points, categories } = JSON.parse(line.slice(marker.length).replace(/;\s*$/, ''));
const guide = readFileSync(join(docs, 'guide.js'), 'utf8');
const set = guide.match(/const featured83\s*=\s*new Set\(\[([\s\S]*?)\]\);/);
assert(set, 'The featured categories in guide.js changed');
const featured = new Set(Array.from(set[1].matchAll(/['"]([^'"]+)['"]/g), m => m[1]));
assert(featured.size > 0);
const modes = ['', 'open','done','got','want','miss','memo','saved','route','photo','files'];
const cats = Object.keys(categories);
const groups = [...new Set(Object.values(categories).map(c => c[1]))];
const source = readFileSync(bundle,'utf8');
const sha = x => createHash('sha256').update(x).digest('hex');
const meta = { runtime: process.version, platform: process.platform, arch: process.arch,
  places: points.length, categories: cats.length, groups: groups.length, features: featured.size,
  bundleSHA256: sha(source), dataLineSHA256: sha(line), modes: modes.length };
assert(points.length > 0);

function progress(step) {
  const records = Object.create(null);
  for (let i = 0; i < points.length; i += step) {
    const j = i / step;
    records['map' + points[i][0]] = { value: { d: j % 3 !== 0, o: j % 5 !== 0,
      s: j % 2 === 0, r: j % 7 === 0, n: ['   ', 'נקודה', 'café','', undefined][j % 5] } };
  }
  records.finalOther = { value: { d: true } };
  return records;
}
const sparse = progress(61), dense = progress(1);
const data = [points, categories, featured];

// Reference copied from filter8 for the no-text case. Return point references
// and compare them in order BEFORE the existing guide's route-time sort.
function reference([places, table, chosen], highlights, key, group, mode, extras) {
  const flag8 = p => extras['map' + p[0]]?.value || {};
  return places.filter(p => {
    if (highlights && !chosen.has(p[1])) return false;
    if ((key && p[1] !== key) || (group && table[p[1]][1] !== group)) return false;
    if (mode === '') return true;
    const f = flag8(p);
    return { open: !f.d, done: f.d, got: f.o, want: !f.o, miss: f.d && !f.o,
      memo: !!f.n?.trim(), saved: f.s, route: f.r, photo: p[9],
      files: p[7] === 'game_files' }[mode];
  });
}

await import(pathToFileURL(bundle).href);
const engine = globalThis.LeonidaBlood;
assert(await engine.ready, 'Expected a working WebAssembly module');
assert.equal(engine.state, 'ready');
let cases = 0;
function equal(inputs, highlights, key, group, mode, extras) {
  const expected = reference(inputs, highlights, key, group, mode, extras);
  const start = performance.now();
  const found = engine.select(...inputs, highlights, key, group, mode, extras);
  const elapsed = performance.now() - start;
  const label = JSON.stringify({ highlights, key, group, mode });
  assert(Array.isArray(found), 'Unexpected fallback ' + label);
  assert.equal(found.length, expected.length, label);
  if (!found.every((p, i) => p === expected[i])) assert.fail('Different IDs or order ' + label);
  cases++;
  return elapsed;
}
meta.coldIndexAndFirstSelectionMs = +equal(data, false, '', '', '', sparse).toFixed(4);
for (const highlights of [false, true]) {
  for (const mode of modes) {
    for (const key of ['', ...cats, 'missing']) equal(data, highlights, key, '', mode, sparse);
    for (const group of [...groups, 'missing']) equal(data, highlights, '', group, mode, sparse);
    for (const records of [dense, {}]) equal(data, highlights, '', '', mode, records);
    const key = points[0][1];
    for (const group of groups) equal(data, highlights, key, group, mode, sparse);
  }
}
const id = 'map' + points[0][0];
const edit = Object.create(null);
for (const change of [{ d: true }, { d: true, o: true, n: ' \t ', r: true }, { n: '✿', s: true }, null]) {
  if (change) edit[id] = { value: change };
  else delete edit[id];
  for (const mode of modes) equal(data, false, '', '', mode, edit);
}
// Switching between maps forces deallocation, a new index and a new view.
const alternate = [points.slice(0, 13).reverse(), categories, featured];
for (let i = 0; i < 12; i++) {
  equal(alternate, false, '', '', 'miss', dense);
  equal(data, true, '', '', 'route', sparse);
}
assert.deepEqual(engine.select([], categories, featured, false, '', '', '', {}), []);
assert.equal(engine.select(...data, true, '', '', 'memo', sparse, 'café'), null);
assert.equal(engine.select(...data, true, '', '', 'future-mode', sparse), null);
for (const WebAssembly of [undefined, { instantiate: async () => { throw Error('Simulated CSP'); } }]) {
  const context = { WebAssembly, atob };
  runInNewContext(source, context);
  assert.equal(context.LeonidaBlood.select(...data, false, '', '', 'open', sparse), null);
  assert.equal(await context.LeonidaBlood.ready, false);
  assert.equal(context.LeonidaBlood.state, 'fallback');
}
const bad = { WebAssembly, atob };
runInNewContext(source, bad);
assert.equal(bad.LeonidaBlood.select(...data, false, '', '', 'open', sparse), null);
assert(await bad.LeonidaBlood.ready);
assert.equal(bad.LeonidaBlood.select([points[0], points[0]], categories, featured,
  false, '', '', 'open', {}), null);
assert.equal(bad.LeonidaBlood.state, 'fallback');
meta.parityCases = cases;
meta.fallbackChecks = ['text', 'unknown mode', 'unavailable runtime', 'CSP denial', 'loading', 'duplicate ID'];
meta.sparse = Object.keys(sparse).length - 1;
meta.dense = Object.keys(dense).length - 1;
assert.equal(engine.state, 'ready');

if (!process.argv.includes('--no-benchmark')) {
  const rounds = 11, iterations = 12;
  const results = [];
  let checksum = 0;
  for (const [name, ...args] of [
    ['all', false, '', '', '', sparse], ['category', false, points[0][1], '', '', sparse],
    ['featured', true, '', '', '', sparse], ['photo', false, '', '', 'photo', sparse],
    ['miss-sparse', false, '', '', 'miss', sparse], ['done-dense', false, '', '', 'done', dense],
  ]) {
    const js = () => reference(data, ...args);
    const wasm = () => engine.select(...data, ...args);
    const hits = js().length;
    function sample(run) {
      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        const result = run();
        if (result.length !== hits) throw Error(name);
        checksum += result.length;
      }
      return (performance.now() - start) / iterations;
    }
    sample(js);
    sample(wasm);
    const a = [], b = [];
    for (let i = 0; i < rounds; i++) {
      if (i % 2) { a.push(sample(js)); b.push(sample(wasm)); }
      else { b.push(sample(wasm)); a.push(sample(js)); }
    }
    const median = v => +v.sort((x, y) => x - y)[Math.floor(v.length / 2)].toFixed(5);
    results.push({ name, hits, jsMs: median(a), adapterAndWasmMs: median(b) });
  }
  meta.measurement = { rounds, iterations, statistic: 'median of warmed round means, ms/query',
    excludes: 'cold index, load, text, route sort, paint and network', checksum, results };
}
console.log(JSON.stringify(meta, null, 2));
