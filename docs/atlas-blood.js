// Generated with pack.mjs. atlas.wasm SHA-256 85c8e541a2ee038eb11e115baed37fbf6dc9094b0a11a0f0b5de0a7eef0661fc
// The build script embeds our freestanding Blood binary in this external script.
// There is no network fetch. On older browsers, a CSP refusal or any ABI error,
// select() returns null so the guide can use its original JS filter unchanged.
(() => {
  'use strict';

  const BASE64 = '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';
  // Lower five bits vary with the user's progress. The rest are stable metadata.
  const D = 1, O = 2, N = 4, S = 8, R = 16, PHOTO = 32, FILES = 64, FEATURED = 128;
  // Each pair specifies required and forbidden bits respectively.
  const modes = new Map([
    ['', [0, 0]], ['open', [0, D]], ['done', [D, 0]], ['got', [O, 0]],
    ['want', [0, O]], ['miss', [D, O]], ['memo', [N, 0]], ['saved', [S, 0]],
    ['route', [R, 0]], ['photo', [PHOTO, 0]], ['files', [FILES, 0]],
  ]);
  let wasm = null;
  let index = null;
  let state = 'loading';

  // Never re-enter an instance after a trap. The JS fallback stays available.
  function disable() {
    wasm = index = null;
    state = 'fallback';
    return false;
  }

  async function load() {
    try {
      if (typeof WebAssembly === 'undefined') return disable();
      const bytes = Uint8Array.from(atob(BASE64), c => c.charCodeAt(0));
      const { instance } = await WebAssembly.instantiate(bytes, {});
      const api = instance.exports;
      if (!api.memory || !api.blood_alloc || !api.blood_free || !api.select_points) return disable();
      api.__wasm_call_ctors?.();
      wasm = api;
      state = 'ready';
      return true;
    } catch {
      return disable();
    }
  }

  function code(table, name) {
    if (!table.has(name)) table.set(name, table.size + 1);
    if (table.size > 255) throw new RangeError('Category table exceeds the byte ABI');
    return table.get(name);
  }

  // Build this once per map data set. Do not copy names, coordinates or notes
  // to WASM. A hit is an index into the original array, not a new point object.
  function prepare(points, categories, featured) {
    if (index) {
      wasm.blood_free(index.ptr, index.size);
      index = null;
    }
    const n = points.length;
    const staticRows = new Uint8Array(n * 4);
    const cats = new Map(), groups = new Map(), recordKeys = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const offset = i * 4;
      staticRows[offset] = code(cats, p[1]);
      staticRows[offset + 1] = code(groups, categories[p[1]][1]);
      staticRows[offset + 2] = (p[9] ? PHOTO : 0) | (p[7] === 'game_files' ? FILES : 0)
        | (featured.has(p[1]) ? FEATURED : 0);
      recordKeys[i] = 'map' + p[0];
    }
    if (new Set(recordKeys).size !== n) throw new Error('Duplicate place ID');
    const size = n * 8;
    const ptr = wasm.blood_alloc(size, 16) >>> 0;
    if (!ptr) throw new RangeError('No WASM arena available');
    return { points, categories, featured, n, staticRows, recordKeys, cats, groups, size, ptr };
  }

  function select(points, categories, featured, highlights, key, group, mode, extras, term = '') {
    // Text remains in JS: the original search combines localized, normalized
    // strings and note text per token. The caller keeps the route-time sort.
    if (!wasm || term || !modes.has(mode) || !Array.isArray(points) || !extras) return null;
    if (!points.length) return [];
    if (points.length > 1000000) return null;
    try {
      if (!index || index.points !== points || index.n !== points.length ||
          index.categories !== categories || index.featured !== featured) {
        index = prepare(points, categories, featured);
      }
      const { ptr, n, staticRows, recordKeys, cats, groups } = index;
      if ((key && !cats.has(key)) || (group && !groups.has(group))) return [];
      const [need, reject] = modes.get(mode);
      const rows = new Uint8Array(wasm.memory.buffer, ptr, n * 4);
      rows.set(staticRows);
      // Cached keys avoid building IDs or enumerating all saved properties.
      // Read current flags each time, including after undo, import or reset.
      if ((need | reject) & 31) {
        for (let i = 0; i < n; i++) {
          const offset = i * 4 + 2;
          const f = extras[recordKeys[i]]?.value;
          if (!f) continue;
          rows[offset] |= (f.d ? D : 0) | (f.o ? O : 0) | (f.n?.trim() ? N : 0)
            | (f.s ? S : 0) | (f.r ? R : 0);
        }
      }
      const out = ptr + n * 4;
      const count = wasm.select_points(ptr, n * 4, out, n, cats.get(key) || 0,
        groups.get(group) || 0, need | (highlights ? FEATURED : 0), reject);
      if (count < 0 || count > n) throw new RangeError('Invalid result count');
      const indices = new Uint32Array(wasm.memory.buffer, out, count);
      const result = new Array(count);
      let prev = -1;
      for (let i = 0; i < count; i++) {
        const row = indices[i];
        if (row <= prev || row >= n) throw new RangeError('Invalid source index');
        result[i] = points[row];
        prev = row;
      }
      return result;
    } catch {
      disable();
      return null;
    }
  }

  globalThis.LeonidaBlood = Object.freeze({
    select, ready: load(), get state() { return state; },
  });
})();
