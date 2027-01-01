// Illustrative traffic, in the same local metres as the map. This module only
// reads road geometry. Vehicles never become searchable atlas locations.
const TILE = 160;
const lanes = [
  // Lane centres measured from the centreline, spacing and speed in m/s.
  [[1.55], 83, 6],       // local
  [[2.05], 56, 9],       // avenue
  [[1.62, 4.2], 59, 11], // divided by the painted dashes at 3 m
  [[3.95], 37, 18],      // expressway, between the dashed line and shoulder
];

// Stable spacing and variety across camera moves, reloads and language changes.
function mix(n) {
  const h = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function trafficLayout({ rp, rm, ri, rl }) {
  const tiles = new Map(), overpasses = new Map(), visibleTiles = [];
  let path = 0;
  // Each road quad has two side vertices at each station, six indices.
  // Centreline positions are in half metres and distances in quarter metres.
  for (let i = 0; i < ri.length; i += 6) {
    const a = ri[i] * 4, k = rm[a + 1];
    if (k < 12 || k > 15) continue;
    // Wider strips are painted last. Index their entire bounds so traffic on
    // a parallel service road never rides on top of an expressway marking.
    if (k >= 14) {
      const x0 = rp[a] / 2, y0 = rp[a + 1] / 2, x1 = rp[a + 8] / 2, y1 = rp[a + 9] / 2;
      for (let x = Math.floor((Math.min(x0,x1)-9)/TILE); x*TILE <= Math.max(x0,x1)+9; x++)
        for (let y = Math.floor((Math.min(y0,y1)-9)/TILE); y*TILE <= Math.max(y0,y1)+9; y++) {
          const id = x * 1024 + y;
          if (!overpasses.has(id)) overpasses.set(id, []);
          overpasses.get(id).push(a);
        }
    }
    if (rl[a / 2] === 0) path = mix(a + 1);
    if (rl[a / 2] + rl[a / 2 + 1] < 88) continue; // no short stubs
    const x = (rp[a] + rp[a + 8]) / 4, y = (rp[a + 1] + rp[a + 9]) / 4;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), key = tx * 1024 + ty;
    let tile = tiles.get(key);
    if (!tile) {
      tile = { x: (tx + .5) * TILE, y: (ty + .5) * TILE, radius: 0, edges: [] };
      tiles.set(key, tile);
    }
    // An edge can be longer than a tile. Include both ends in the cull.
    const reach = Math.hypot(rp[a] - rp[a + 8], rp[a + 1] - rp[a + 9]) / 4;
    tile.radius = Math.max(tile.radius, Math.hypot(x - tile.x, y - tile.y) + reach + 14);
    tile.edges.push(a, path);
  }

  function covered(a, x, y, fx, fy) {
    const higher = overpasses.get(Math.floor(x/TILE)*1024 + Math.floor(y/TILE));
    if (!higher) return false;
    for (let j = higher.length - 1; j >= 0; j--) {
      const b = higher[j];
      if (b <= a+8) break;
      const dx = (rp[b+8]-rp[b])*.5, dy = (rp[b+9]-rp[b+1])*.5;
      const len2 = dx*dx + dy*dy;
      if ((dy*fx-dx*fy)**2 > .15*len2) continue; // keep genuine cross streets
      const u = x-rp[b]*.5, v = y-rp[b+1]*.5, dot = u*dx+v*dy;
      if (dot <= 0 || dot >= len2) continue;
      if ((u*dy-v*dx)**2 < (rm[b+1] === 15 ? 8.25 : 7)**2*len2) return true;
    }
    return false;
  }

  // Each frame writes directly to the two shared instance buffers. The camera
  // matrix is relative to (cx,cy), with map north pointing down world -Z.
  return function place(cx, cy, m, time, poses, styles, maxDepth = Infinity) {
    const capacity = Math.min(poses.length,styles.length) / 4;
    if (!capacity || !Number.isFinite(time)) return 0;
    let count = 0;
    const mx = 1 + Math.hypot(m[0], m[8]), my = 1 + Math.hypot(m[1], m[9]);
    function visible(x, y, r) {
      const dx = x - cx, dz = cy - y, w = m[3] * dx + m[11] * dz + m[15];
      return w <= maxDepth + r && Math.abs(m[0] * dx + m[8] * dz + m[12]) <= w + r * mx &&
        Math.abs(m[1] * dx + m[9] * dz + m[13]) <= w + r * my;
    }
    // Reserve the fixed instance budget for the centre of a busy viewport.
    visibleTiles.length = 0;
    for (const tile of tiles.values()) {
      if (!visible(tile.x, tile.y, tile.radius)) continue;
      tile.distance = (cx-tile.x)**2 + (cy-tile.y)**2;
      visibleTiles.push(tile);
    }
    visibleTiles.sort((a,b) => a.distance - b.distance);
    for (const tile of visibleTiles) {
      const e = tile.edges;
      for (let j = 0; j < e.length; j += 2) {
        const a = e[j], k = rm[a + 1], [offsets, gap, speed] = lanes[k - 12];
        const start = rl[a / 2] / 4, end = rl[a / 2 + 4] / 4;
        const lo = Math.max(7, start), hi = Math.min(end, start + rl[a / 2 + 1] / 4 - 7);
        if (hi <= lo) continue;
        for (let lane = 0; lane < offsets.length; lane++) {
          for (let sign = -1; sign <= 1; sign += 2) {
            const seed = mix(e[j + 1] + lane * 7 + sign);
            const velocity = speed * (1 - lane * .15);
            const phase = (seed % 997) / 997 * gap + time * velocity * sign;
            // Half-open intervals keep a car unique as it crosses a bend.
            for (let id = Math.ceil((lo - phase) / gap); ; id++) {
              const distance = phase + id * gap;
              if (distance >= hi) break;
              const f = (distance - start) / (end - start);
              const at = i => rp[a + i] + (rp[a + i + 8] - rp[a + i]) * f;
              const nx = at(2), ny = at(3), len = Math.hypot(nx, ny);
              if (len < 4096) continue;
              const fx = sign * ny / len, fy = -sign * nx / len;
              const x = at(0) * .5 + fy * offsets[lane], y = at(1) * .5 - fx * offsets[lane];
              if (!visible(x, y, 9) || covered(a,x,y,fx,fy)) continue;
              // Overlapping strips at a junction cannot share a vehicle footprint.
              let blocked = false;
              for (let p = 0; p < count * 4; p += 4) {
                const dx = x - poses[p], dy = y - poses[p + 1];
                if (Math.abs(dx) > 5.5 || Math.abs(dy) > 5.5) continue;
                const angle = Math.abs(fx * poses[p + 3] - fy * poses[p + 2]);
                if (Math.abs(dx * fy - dy * fx) < 2.2 + angle * 2.4 &&
                    Math.abs(dx * fx + dy * fy) < 5.2) { blocked = true; break; }
              }
              if (blocked) continue;
              const p = count * 4, style = mix(seed + id * 131);
              poses[p] = x; poses[p + 1] = y; poses[p + 2] = fx; poses[p + 3] = fy;
              styles[p] = style % 3;
              styles[p+1] = (style >>> 8) % 10;
              styles[p+2] = (distance % 34) * 7.5; // light pools match ROAD_F
              styles[p+3] = velocity * 10;
              if (++count >= capacity) return count;
            }
          }
        }
      }
    }
    return count;
  };
}
