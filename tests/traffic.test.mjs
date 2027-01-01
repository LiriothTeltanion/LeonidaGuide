import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trafficLayout } from '../renderer/traffic-layout.js';

// Minimal strips using the renderer's paired vertices and quarter-metre
// distances. No browser, third-party library or downloaded assets required.
function roadData(...roads) {
  const rp = [], rm = [], rl = [], ri = [];
  for (const [kind, y, xs] of roads) {
    for (const x of xs) {
      const i = rp.length / 4;
      for (const side of [0, 2]) {
        rp.push(x * 2, y * 2, 0, 8192);
        rm.push(side, kind, 1, 0);
        rl.push(4 * (x - xs[0]), 4 * (xs.at(-1) - x));
      }
      if (x !== xs.at(-1)) ri.push(i, i+1, i+2, i+2, i+1, i+3);
    }
  }
  return { rp, rm, ri, rl };
}

function sample(place, time = 0, cx = 0, limit = 64) {
  const poses = new Float32Array(limit * 4), styles = new Uint8Array(limit * 4);
  const matrix = [1,0,0,0, 0,0,0,0, 0,1,0,0, 0,0,0,400];
  const n = place(cx, 0, matrix, time, poses, styles);
  return Array.from({ length: n }, (_, i) => ({
    x: poses[i*4], y: poses[i*4+1], fx: poses[i*4+2], fy: poses[i*4+3],
    model: styles[i*4], colour: styles[i*4+1], lamp: styles[i*4+2], speed: styles[i*4+3],
  })).sort((a,b) => a.x-b.x);
}

test('Illustrative cars use opposing lanes, stay inside the road and move at a consistent speed', () => {
  const place = trafficLayout(roadData([13, 0, [-200, 200]]));
  const now = sample(place), later = sample(place, .05);
  assert.ok(now.length >= 12);
  assert.deepEqual(now, sample(place, 0, 15));
  for (const p of now) {
    assert.ok(Math.abs(p.y + p.fx*2.05) < .001);
    assert.ok(Math.abs(p.x) <= 193 && Math.abs(p.fx) === 1 && p.fy === 0);
    assert.ok(p.model < 3 && p.colour < 10 && p.speed === 90);
    if (Math.abs(p.x) > 192) continue;
    assert.ok(later.some(q => q.y === p.y && q.model === p.model && q.colour === p.colour &&
      Math.abs(q.x - p.x - p.fx*.45) < .001));
  }
});

test('Extra vertices in one road do not restart, duplicate or recolour the stream', () => {
  const long = trafficLayout(roadData([14, 0, [-150, 150]]));
  const split = trafficLayout(roadData([14, 0, [-150, -34, 0, 7, 94, 150]]));
  for (const t of [0, 1.2, 43, 123456.75]) assert.deepEqual(sample(split,t), sample(long,t));
});

test('Lane offsets and heading follow the normals through a bend', () => {
  const data = roadData([13, 0, [-120, 0, 120]]);
  // The middle station turns from east to north. Honour both side vertices
  // so these quads have the same layout as the public road buffer.
  for (const side of [0, 4]) {
    data.rp[10 + side] = -8192;
    data.rp.splice(16 + side, 4, 0, 240, -8192, 0);
  }
  const place = trafficLayout(data);
  for (const t of [0, .5, 3.2]) {
    const cars = sample(place, t);
    assert.ok(cars.length > 4);
    for (const { x, y, fx, fy } of cars) {
      assert.ok(Math.abs(Math.hypot(fx, fy) - 1) < .0001);
      const u = x - fy*2.05, v = y + fx*2.05;
      if (u < -.001) assert.ok(Math.abs(v) < .001 && Math.abs(fx) > .70);
      else assert.ok(Math.abs(u) < .001 && Math.abs(fy) > .70);
    }
  }
});

test('Tiles cull distant roads and respect the instance budget, path classes and endpoints', () => {
  const place = trafficLayout(roadData([10,0,[-300,300]], [11,30,[-300,300]], [12,70,[-6,6]]));
  assert.deepEqual(sample(place), []);
  const wide = trafficLayout(roadData([14,0,[-300,300]]));
  assert.deepEqual(sample(wide, NaN), []);
  assert.deepEqual(sample(wide, 0, 0, 0), []);
  assert.deepEqual(sample(wide, 0, 2500), []);
  assert.equal(sample(wide, 0, 0, 3).length, 3);
});

test('A parallel expressway hides traffic from the lower road strip', () => {
  const place = trafficLayout(roadData([12,0,[-200,200]], [15,0,[-200,200]]));
  const cars = sample(place);
  assert.ok(cars.length > 10);
  for (const p of cars) assert.ok(Math.abs(Math.abs(p.y)-3.95) < .001);
});
