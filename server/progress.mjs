// Only deploy behind a gateway that removes visitor-supplied identity headers.
// The Sites gateway authenticates the request. Never take owner IDs from JSON or a query string.
const MAX_BODY = 16384;
const json = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Cookie' },
  });

async function boundedJSON(request) {
  if (!request.body || Number(request.headers.get('Content-Length')) > MAX_BODY) return null;
  const reader = request.body.getReader(),
    data = new Uint8Array(MAX_BODY);
  let used = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (used + value.length > data.length) {
        await reader.cancel();
        return null;
      }
      data.set(value, used);
      used += value.length;
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, used)));
  } catch {
    return null;
  }
}

// Each mission has a [mission number, completion flag, checked step numbers] tuple.
// There are deliberately no free-text fields, location history or device IDs.
export function validProgress(rows, limits) {
  if (!Array.isArray(rows) || rows.length > limits.length) return false;
  const seen = new Set();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 3) return false;
    const [id, done, steps] = row;
    if (!Number.isInteger(id) || id < 1 || id > limits.length || seen.has(id) || typeof done !== 'boolean')
      return false;
    const max = limits[id - 1];
    if (
      !Array.isArray(steps) ||
      steps.length > max ||
      new Set(steps).size !== steps.length ||
      steps.some((n) => !Number.isInteger(n) || n < 0 || n >= max) ||
      (!done && !steps.length)
    )
      return false;
    seen.add(id);
  }
  return true;
}

export async function progress(request, env, limits) {
  const owner = request.headers.get('oai-authenticated-user-id');
  if (!owner || owner.length > 512) return json({ error: 'sign_in' }, 401);
  const { method } = request;
  if (!['GET', 'PUT', 'DELETE'].includes(method)) return json({ error: 'method' }, 405);
  if (
    method !== 'GET' &&
    (request.headers.get('Origin') !== new URL(request.url).origin ||
      request.headers.get('X-Guide-Action') !== 'checkpoint')
  )
    return json({ error: 'origin' }, 403);
  try {
    const db = env.DB;
    if (method === 'GET') {
      const row = await db
        .prepare('SELECT revision, payload, updated_at FROM checkpoints WHERE owner = ?')
        .bind(owner)
        .first();
      return json(
        row
          ? { revision: row.revision, missions: JSON.parse(row.payload), updated: row.updated_at }
          : { revision: null, missions: [], updated: null },
      );
    }
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
      return json({ error: 'type' }, 415);
    const body = await boundedJSON(request);
    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      !(
        body.revision === null ||
        (typeof body.revision === 'string' && /^[0-9a-f-]{36}$/.test(body.revision))
      )
    )
      return json({ error: 'invalid' }, 400);
    if (method === 'DELETE') {
      if (!body.revision || Object.keys(body).length !== 1) return json({ error: 'invalid' }, 400);
      const result = await db
        .prepare('DELETE FROM checkpoints WHERE owner=? AND revision=?')
        .bind(owner, body.revision)
        .run();
      return result.meta.changes === 1
        ? json({ revision: null, missions: [], updated: null })
        : json({ error: 'conflict' }, 409);
    }
    if (Object.keys(body).length !== 2 || !validProgress(body.missions, limits) || !body.missions.length)
      return json({ error: 'invalid' }, 400);
    const revision = crypto.randomUUID(),
      updated = Date.now(),
      payload = JSON.stringify(body.missions);
    // One conditional write per mutation. A stale browser must never overwrite a newer device.
    const result =
      body.revision === null
        ? await db
            .prepare(
              'INSERT INTO checkpoints(owner,revision,payload,updated_at) VALUES(?,?,?,?) ON CONFLICT(owner) DO NOTHING',
            )
            .bind(owner, revision, payload, updated)
            .run()
        : await db
            .prepare('UPDATE checkpoints SET revision=?,payload=?,updated_at=? WHERE owner=? AND revision=?')
            .bind(revision, payload, updated, owner, body.revision)
            .run();
    return result.meta.changes === 1
      ? json({ revision, missions: body.missions, updated })
      : json({ error: 'conflict' }, 409);
  } catch {
    return json({ error: 'unavailable' }, 503);
  }
}
