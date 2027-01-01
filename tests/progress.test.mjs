import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { progress } from '../server/progress.mjs';

const base = 'https://guide.example';
function sandbox() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(new URL('../server/drizzle/0000_checkpoints.sql', import.meta.url), 'utf8'));
  const DB = {
    prepare: (sql) => ({
      bind: (...args) => ({
        first: () => db.prepare(sql).get(...args),
        run: () => ({ meta: db.prepare(sql).run(...args) }),
      }),
    }),
  };
  return (id, method = 'GET', data, origin = base) => {
    const headers = { 'Content-Type': 'application/json', 'X-Guide-Action': 'checkpoint', Origin: origin };
    if (id) headers['oai-authenticated-user-id'] = id;
    return progress(
      new Request(base + '/api/progress', { method, headers, body: JSON.stringify(data) }),
      { DB },
      [4, 3],
    );
  };
}
const entry = { revision: null, missions: [[1, false, [1, 2]]] };
test('unauthenticated, cross-site and malformed writes never reach the database', async () => {
  const call = sandbox();
  assert.equal((await call(null)).status, 401);
  assert.equal((await call('a', 'PUT', entry, 'https://other.example')).status, 403);
  assert.equal((await call('a', 'POST', entry)).status, 405);
  for (const rows of [
    [],
    [[1, 1, []]],
    [[1, true, [4]]],
    [[2, true, [0, 0]]],
    [
      [1, true, []],
      [1, false, [3]],
    ],
    [[3, true, []]],
    [[2, true, [], 'note']],
  ]) {
    assert.equal((await call('a', 'PUT', { revision: null, missions: rows })).status, 400);
  }
  for (const extra of [{ note: 'private' }, { owner: 'b' }, { junk: 'x'.repeat(16400) }])
    assert.equal((await call('a', 'PUT', { ...entry, ...extra })).status, 400);
  assert.equal((await (await call('a')).json()).revision, null);
});
test('each account reads its own snapshot, and stale updates cannot win', async () => {
  const call = sandbox();
  const result = await (await call('a', 'PUT', entry)).json();
  assert.ok(result.revision);
  assert.equal((await call('a', 'PUT', entry)).status, 409);
  assert.deepEqual((await (await call('b')).json()).missions, []);
  assert.deepEqual((await (await call('a')).json()).missions, entry.missions);
  const next = { revision: result.revision, missions: [[1, true, [1, 2, 3]]] };
  assert.equal((await call('b', 'PUT', next)).status, 409);
  const responses = await Promise.all([call('a', 'PUT', next), call('a', 'PUT', next)]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  const { revision } = await (await call('a')).json();
  assert.equal((await call('b', 'DELETE', { revision })).status, 409);
  assert.equal((await call('a', 'DELETE', { revision: result.revision })).status, 409);
  assert.equal((await call('a', 'DELETE', { revision })).status, 200);
  assert.equal((await (await call('a')).json()).revision, null);
});
