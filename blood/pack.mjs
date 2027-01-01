import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const wasm = readFileSync(file('web/atlas.wasm'));
const mod = new WebAssembly.Module(wasm);
assert.deepEqual(WebAssembly.Module.imports(mod), [], 'This module must not receive host capabilities');
const exports = new Set(WebAssembly.Module.exports(mod).map(e => e.name));
for (const name of ['memory', 'blood_alloc', 'blood_free', 'select_points', 'nearest_pending']) assert(exports.has(name));
const sha = createHash('sha256').update(wasm).digest('hex');
const template = readFileSync(file('src/adapter.js'), 'utf8').replaceAll('\r\n', '\n');
assert.equal(template.split('__BLOOD_WASM__').length, 2);
const payload = '// Generated with pack.mjs. atlas.wasm SHA-256 ' + sha + '\n' +
  template.replace('__BLOOD_WASM__', wasm.toString('base64'));
const target = process.env.LEONIDA_BUNDLE ? resolve(process.env.LEONIDA_BUNDLE) : file('web/atlas-blood.js');
if (process.argv.includes('--check')) {
  assert.equal(readFileSync(target, 'utf8').replaceAll('\r\n','\n'), payload, 'Rebuild the Blood bundle');
} else {
  writeFileSync(target, payload);
}
console.log(JSON.stringify({ wasm: wasm.length, sha, bundle: Buffer.byteLength(payload), imports: 0 }));
