// The build script embeds our freestanding Blood binary in this external script.
// There is no network fetch. On older browsers, a CSP refusal or any ABI error,
// each operation returns null so the guide can use its original JS filter unchanged.
(() => {
  'use strict';

  const BASE64 = '__BLOOD_WASM__';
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
  let nearby = null;
  let state = 'loading';

  // Never re-enter an instance after a trap. The JS fallback stays available.
  function disable() {
    wasm = index = nearby = null;
    state = 'fallback';
    return false;
  }

  async function load() {
    try {
      if (typeof WebAssembly === 'undefined') return disable();
      const bytes = Uint8Array.from(atob(BASE64), c => c.charCodeAt(0));
      const { instance } = await WebAssembly.instantiate(bytes, {});
      const api = instance.exports;
      if (!api.memory || !api.blood_alloc || !api.blood_free || !api.select_points || !api.nearest_pending) return disable();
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

  // Run after the route sort. Use the guide's exact distance and progress
  // functions so custom filters, equal distances and edits retain their meaning.
  // Only distances and a negative skip marker cross the WebAssembly boundary.
  function nearest(points, origin, flag, distance) {
    if (!wasm || !Array.isArray(points) || !origin ||
        typeof flag !== 'function' || typeof distance !== 'function') return null;
    const n = points.length;
    if (!n) return [];
    if (n > 1000000) return null;
    try {
      // Cache capacity only. The visible order and collection flags can change
      // between two clicks, including when the array reference is unchanged.
      if (!nearby || nearby.capacity < n) {
        if (nearby) wasm.blood_free(nearby.ptr, nearby.size);
        const size = n * 8 + 5 * 4;
        const ptr = wasm.blood_alloc(size, 16) >>> 0;
        if (!ptr) throw new RangeError('No nearby scratch space');
        nearby = { ptr, size, capacity: n };
      }
      const { ptr } = nearby;
      const distances = new Float64Array(wasm.memory.buffer, ptr, n);
      let eligible = 0;
      for (let i = 0; i < n; i++) {
        const point = points[i];
        if (point === origin || flag(point).o) {
          distances[i] = -1;
          continue;
        }
        const d = distance(origin, point);
        if (!Number.isFinite(d) || d < 0) return null;
        distances[i] = d;
        eligible++;
      }
      const out = ptr + n * 8;
      const count = wasm.nearest_pending(ptr, n, out, 5);
      if (count !== Math.min(5, eligible)) throw new RangeError('Invalid nearby count');
      const indices = new Uint32Array(wasm.memory.buffer, out, count);
      const result = new Array(count);
      let prev = -1;
      for (let i = 0; i < count; i++) {
        const row = indices[i];
        if (row >= n || distances[row] < 0 || (i && (distances[row] < distances[prev] ||
            (distances[row] === distances[prev] && row <= prev)))) {
          throw new RangeError('Invalid nearby order');
        }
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
    select, nearest, ready: load(), get state() { return state; },
  });
})();
