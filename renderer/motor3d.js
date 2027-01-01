/* Leonida world renderer. It draws under the existing marker canvas and follows its camera,
 * so every filter, route, note and marker keeps working exactly as before. */
import { WebGLRenderer, Scene, Camera, Mesh, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, RawShaderMaterial, GLSL3,
  Matrix4, Vector2, Vector3, Vector4, Color, Texture, LinearFilter, ClampToEdgeWrapping, NoColorSpace, WebGLRenderTarget, DepthTexture, UnsignedIntType,
  LessEqualCompare, DoubleSide, FrontSide, ConeGeometry, CylinderGeometry, IcosahedronGeometry, LinearSRGBColorSpace, ShapeUtils, DataArrayTexture, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three';
import * as G from './shaders.js';
const rgb = (r, g, b, k = 1) => new Vector3(...[r, g, b].map(v => Math.pow(v / 255, 2.2) * k));
/* columns and floors drawn in each facade: condo, glass, deco, stucco, office */
const CELLS = [[8, 6.9], [8, 8], [6.8, 6.7], [8, 7.7], [8, 6.9]];
const HOURS = {
  amanecer: { sun: [.80, .34, .42], col: rgb(255, 190, 138, 3.6), sky: rgb(156, 172, 226, .72), amb: rgb(176, 140, 130, .40), haze: rgb(255, 196, 176, .95), night: .12 },
  dia: { sun: [-.66, .56, .44], col: rgb(255, 224, 178, 3.55), sky: rgb(132, 164, 212, .76), amb: rgb(172, 154, 130, .38), haze: rgb(150, 178, 206, .84), night: 0 },
  atardecer: { sun: [-.84, .30, .30], col: rgb(255, 184, 116, 3.9), sky: rgb(124, 136, 196, .80), amb: rgb(140, 116, 112, .42), haze: rgb(236, 168, 138, .74), night: .42 },
  noche: { sun: [.42, .74, .46], col: rgb(120, 150, 230, .52), sky: rgb(48, 66, 128, .85), amb: rgb(46, 40, 78, .6), haze: rgb(40, 40, 92, .7), night: 1 }
};
async function unpack(src) {
  const b = Uint8Array.fromBase64 ? Uint8Array.fromBase64(src.body) : Uint8Array.from(atob(src.body), c => c.charCodeAt(0));
  const buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  if (buf.byteLength !== src.size) throw Error('El mundo está incompleto');
  const T = { Int16Array, Uint8Array, Uint32Array, Uint16Array }, o = {};
  for (const [k, [t, off, n]] of Object.entries(src.head)) o[k] = new T[t](buf, off, n);
  return o;
}
function city(d) {
  const P = [], H = [], N = [], L = [], I = [], X = []; let v = 0, at = 0;
  const vert = (x, y, z, h, n, l, i) => { P.push(Math.round(x), Math.round(y)); H.push(Math.max(0, Math.round(z)), Math.round(h)); N.push(...n); L.push(Math.min(65535, Math.round(l))); I.push(i[0], i[1], 0, 0); return v++; };
  function prism(r, z0, z1, h, inf, cap) {
    const n = r.length / 2; let l = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[2 * i], ay = r[2 * i + 1], bx = r[2 * j], by = r[2 * j + 1], q = Math.hypot(bx - ax, by - ay) || 1, nx = Math.round((by - ay) / q * 120), ny = Math.round(-(bx - ax) / q * 120), N4 = [nx, ny, 0, 0];
      const a = vert(ax, ay, z0, h, N4, l, inf), b = vert(bx, by, z0, h, N4, l + q * 5, inf), c = vert(bx, by, z1, h, N4, l + q * 5, inf), e = vert(ax, ay, z1, h, N4, l, inf);
      X.push(a, b, c, a, c, e); l += q * 5;
    }
    if (cap) {
      const pts = []; for (let i = 0; i < n; i++) pts.push(new Vector2(r[2 * i], r[2 * i + 1]));
      const o = v; for (let i = 0; i < n; i++) vert(r[2 * i], r[2 * i + 1], z1, h, [0, 0, 120, 0], 0, inf);
      for (const [a, b, c] of ShapeUtils.triangulateShape(pts, [])) X.push(o + a, o + b, o + c);
    }
  }
  for (let i = 0; i < d.bh.length; i += 4) {
    const n = d.bh[i], h = d.bh[i + 1], st = d.bh[i + 2], sd = d.bh[i + 3], r = Array.from(d.bp.subarray(at, at + 2 * n)); at += 2 * n; const inf = [st, sd];
    if (n === 4 && st === 0) { // hipped roof for houses
      prism(r, 0, h, h, inf, false);
      const c = [0, 1, 2, 3].map(k => [r[2 * k], r[2 * k + 1]]), l0 = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), l1 = Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1]);
      const q = l0 >= l1 ? c : [c[1], c[2], c[3], c[0]], lo = Math.max(l0, l1), sh = Math.min(l0, l1), f = Math.min(.5, sh / lo * .5), z = h + Math.min(34, sh * .5 * 10 * .42 * .5);
      const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m0 = mid(q[0], q[3], .5), m1 = mid(q[1], q[2], .5), a = mid(m0, m1, f), b = mid(m0, m1, 1 - f);
      const face = pts => { const A = pts[0], B = pts[1], C = pts[2]; const u = [(B[0] - A[0]) / 2, (B[1] - A[1]) / 2, (B[2] - A[2]) / 10], w = [(C[0] - A[0]) / 2, (C[1] - A[1]) / 2, (C[2] - A[2]) / 10]; let nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const s = Math.hypot(...nn) || 1; if (nn[2] < 0) nn = nn.map(t => -t); nn = nn.map(t => Math.round(t / s * 113)); const o = v; for (const p of pts) vert(p[0], p[1], p[2], h, [nn[0], nn[1], nn[2], 1], 0, inf); for (let k = 2; k < pts.length; k++) X.push(o, o + k - 1, o + k); };
      const Z = (p, zz) => [p[0], p[1], zz];
      face([Z(q[0], h), Z(q[1], h), Z(b, z), Z(a, z)]); face([Z(q[2], h), Z(q[3], h), Z(a, z), Z(b, z)]); face([Z(q[1], h), Z(q[2], h), Z(b, z)]); face([Z(q[3], h), Z(q[0], h), Z(a, z)]);
      continue;
    }
    let mx = 0, my = 0; for (let k = 0; k < n; k++) { mx += r[2 * k] / n; my += r[2 * k + 1] / n; } const inset = s => r.map((t, k) => k % 2 ? my + (t - my) * s : mx + (t - mx) * s);
    if ((st === 3 || st === 4) && h > 240 && n < 26) { const c = Math.round(h * (sd % 3 ? .82 : .64)); prism(r, 0, c, h, inf, true); prism(inset(.80), c, h, h, inf, true); prism(inset(.32), h, h + 55, h + 55, inf, true); }
    else { prism(r, 0, h, h, inf, true); if (h > 90 && n < 26) prism(inset(.34), h, h + 32, h + 32, [2, sd], true); }
  }
  const g = new BufferGeometry();
  g.setAttribute('aP', new BufferAttribute(new Int16Array(P), 2)); g.setAttribute('aH', new BufferAttribute(new Uint16Array(H), 2)); g.setAttribute('aN', new BufferAttribute(new Int8Array(N), 4));
  g.setAttribute('aL', new BufferAttribute(new Uint16Array(L), 1)); g.setAttribute('aI', new BufferAttribute(new Uint8Array(I), 4)); g.setIndex(new BufferAttribute(new Uint32Array(X), 1));
  return g;
}
function plants() {
  const make = parts => { const p = [], n = [], c = []; for (const [g0, col, m] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); const a = g.attributes.position, b = g.attributes.normal; for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); const k = typeof col === 'function' ? col(a.getY(i)) : col; c.push(k.x, k.y, k.z); } } const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); return g; };
  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const fronds = []; const FR = 9; for (let i = 0; i < FR; i++) { const a = i / FR * 6.283, up = i % 2 ? .55 : .15; const pts = []; for (let s = 0; s <= 4; s++) { const t = s / 4, r = t * 3.5, y = 8.6 + up * Math.sin(t * 2.4) * 1.9 - t * t * 2.1; pts.push([Math.cos(a) * r, y, Math.sin(a) * r, (.52 * Math.sin(Math.min(1, t * 1.25 + .12) * 3.0) + .05)]); }
    const q = [], ox = -Math.sin(a), oz = Math.cos(a); for (let s = 0; s < 4; s++) { const A = pts[s], B = pts[s + 1], v = (P, k, d) => [P[0] + ox * P[3] * k, P[1] - d, P[2] + oz * P[3] * k]; for (const k of [-1, 1]) q.push(...v(A, 0, 0), ...v(B, 0, 0), ...v(B, k, .28), ...v(A, 0, 0), ...v(B, k, .28), ...v(A, k, .28)); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(q), 3)); g.computeVertexNormals(); fronds.push([g, i % 2 ? rgb(82, 104, 60) : rgb(104, 122, 74)]); }
  const palm = make([[new CylinderGeometry(.16, .26, 8.7, 5, 1, true), rgb(168, 142, 112), T(0, 4.35, 0)], ...fronds]);
  const blob = (r, x, y, z, k) => { const g = new IcosahedronGeometry(r, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const f = 1 + .17 * Math.sin(a.getX(i) * 3.1 + a.getZ(i) * 2.3 + k) * Math.cos(a.getY(i) * 2.7 + k); a.setXYZ(i, a.getX(i) * f, a.getY(i) * f * .82, a.getZ(i) * f); } g.computeVertexNormals(); return [g, y1 => y1 > .4 ? rgb(94, 110, 66) : rgb(58, 74, 46), T(x, y, z)]; };
  const tree = make([[new CylinderGeometry(.2, .32, 3, 5, 1, true), rgb(116, 92, 70), T(0, 1.5, 0)], blob(2.5, 0, 4.7, 0, 1), blob(1.8, 1.6, 3.9, .7, 2), blob(1.7, -1.4, 4.1, -.9, 3)]);
  const pine = make([[new CylinderGeometry(.18, .3, 4, 5, 1, true), rgb(120, 98, 78), T(0, 2, 0)], [new ConeGeometry(1.9, 4.4, 7, 1, true), rgb(70, 108, 58), T(0, 5.2, 0)], [new ConeGeometry(1.35, 3.6, 7, 1, true), rgb(88, 128, 66), T(0, 7.4, 0)]]);
  return [palm, tree, pine];
}
/* Twelve square materials become one texture array. Any failure keeps the painted look. */
async function materials(urls, size) {
  const px = new Uint8Array(size * size * 4 * urls.length), cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d', { willReadFrequently: true });
  const im = await Promise.all(urls.map(async u => { const i = new Image(); i.src = u; await i.decode(); return i; }));
  const avg = [], L = Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2));
  im.forEach((i, k) => { g.drawImage(i, 0, 0, size, size); const q = g.getImageData(0, 0, size, size).data; px.set(q, size * size * 4 * k); let r = 0, a = 0, b = 0, n = 0; for (let j = 0; j < q.length; j += 28) { r += L[q[j]]; a += L[q[j + 1]]; b += L[q[j + 2]]; n++; } avg.push(new Vector3(r / n, a / n, b / n)); });
  const t = new DataArrayTexture(px, size, size, urls.length); t.format = RGBAFormat; t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return { t, avg };
}
export async function crear(canvas, src, tintUrl, matUrls = []) {
  const d = await unpack(src);
  const img = new Image(); img.src = tintUrl; await img.decode();
  const R = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); R.outputColorSpace = LinearSRGBColorSpace; R.autoClear = false; R.info.autoReset = true;
  const tint = new Texture(img); tint.colorSpace = NoColorSpace; tint.minFilter = tint.magFilter = LinearFilter; tint.wrapS = tint.wrapT = ClampToEdgeWrapping; tint.generateMipmaps = false; tint.needsUpdate = true;
  const SM = 3072, rt = new WebGLRenderTarget(SM, SM); rt.depthTexture = new DepthTexture(SM, SM, UnsignedIntType); rt.depthTexture.compareFunction = LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = LinearFilter;
  R.setRenderTarget(rt); R.clear(); R.setRenderTarget(null); // allocate the shadow map before its first use
  const blank = new DataArrayTexture(new Uint8Array(4).fill(128), 1, 1, 1); blank.needsUpdate = true;
  const U = { uC: { value: new Vector2() }, uT: { value: 0 }, uMpp: { value: 1 }, uNight: { value: 0 }, uHs: { value: 1 }, uShadowOn: { value: 0 }, uWet: { value: 0 }, uSun: { value: new Vector3() }, uSunCol: { value: new Vector3() }, uSky: { value: new Vector3() }, uGroundAmb: { value: new Vector3() }, uHaze: { value: new Vector3() }, uEye: { value: new Vector3() }, uTint: { value: tint }, uRect: { value: new Vector4(...src.rect) }, uShadow: { value: rt.depthTexture }, uShadowM: { value: new Matrix4() }, uVP: { value: new Matrix4() }, uR: { value: 1 }, uGrow: { value: 1 }, uTraffic: { value: 1 }, uMat: { value: blank }, uMatOn: { value: 0 }, uAvg: { value: Array.from({ length: 17 }, () => new Vector3(.2, .2, .2)) }, uCell: { value: CELLS.map(c => new Vector2(...c)) } };
  const ready = matUrls.length ? materials(matUrls, R.capabilities.maxTextureSize >= 8192 && !/Android/.test(navigator.userAgent) ? 1024 : 512)  .then(({ t, avg }) => { avg.forEach((v, k) => U.uAvg.value[k].copy(v)); t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); U.uMat.value = t; U.uMatOn.value = 1; return true; }, () => false) : Promise.resolve(false);
  const none = new DepthTexture(4, 4, UnsignedIntType); none.compareFunction = LessEqualCompare;
  const mat = (vs, fs, o = {}) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...(o.u || {}) }, depthTest: !!o.z, depthWrite: !!o.z, side: o.side ?? DoubleSide });
  const S = new Scene(), C = new Camera(); S.matrixWorldAutoUpdate = false;
  const add = (g, m, k) => { const q = new Mesh(g, m); q.frustumCulled = false; q.renderOrder = k; q.matrixAutoUpdate = false; S.add(q); return q; };
  const A = (g, n, a, s) => g.setAttribute(n, new BufferAttribute(a, s));
  const sg = new BufferGeometry(); A(sg, 'position', new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3); sg.setIndex([0, 1, 2, 0, 2, 3]);
  const lg = new BufferGeometry(); A(lg, 'aP', d.pos, 2); A(lg, 'aK', d.lay, 1); lg.setIndex(new BufferAttribute(d.idx, 1)); lg.setDrawRange(0, d.idx.length);
  const rg = new BufferGeometry(); A(rg, 'aP', d.rp, 4); A(rg, 'aM', d.rm, 4); A(rg, 'aL', d.rl, 2); rg.setIndex(new BufferAttribute(d.ri, 1));
  const sea = add(sg, mat(G.SEA_V, G.SEA_F), 0), land = add(lg, mat(G.LAND_V, G.LAND_F), 1);
  const curb = add(rg, mat(G.ROAD_V, G.ROAD_F, { u: { uCase: { value: 1 } } }), 2), road = add(rg, mat(G.ROAD_V, G.ROAD_F, { u: { uCase: { value: 0 } } }), 3);
  const cg = city(d), block = add(cg, mat(G.CITY_V, G.CITY_F, { z: 1 }), 4);
  const MAX = 26000, tiles = new Map(); const [X0, Y0] = src.rect; for (let i = 0; i < d.tr.length; i += 4) { const k = Math.floor((d.tr[i] / 2 - X0) / 400) * 100 + Math.floor((d.tr[i + 1] / 2 - Y0) / 400); let t = tiles.get(k); if (!t) tiles.set(k, t = [[], [], []]); t[d.tr[i + 2]].push(d.tr[i], d.tr[i + 1], 0, d.tr[i + 3]); }
  for (const t of tiles.values()) for (let k = 0; k < 3; k++) t[k] = new Int16Array(t[k]);
  const TM = mat(G.TREE_V, G.TREE_F, { z: 1 }); const wood = plants().map(g => { const a = new InstancedBufferAttribute(new Int16Array(MAX * 4), 4); g.setAttribute('iT', a); g.instanceCount = 0; return add(g, TM, 5); });
  const dep = v => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: v, fragmentShader: G.DEPTH_F, uniforms: { ...U, uVP: U.uShadowM, uShadow: { value: none } }, side: DoubleSide, colorWrite: false });
  const DC = dep(G.CITY_V), DT = dep(G.TREE_V), BM = block.material;
  const opt = { hora: 'dia', edificios: true, arboles: true, sombras: true, trafico: true }; let key = '';
  function forest(cx, cy, rad) { const id = Math.round(cx / 60) + ',' + Math.round(cy / 60) + ',' + Math.round(rad / 60); if (id === key) return; key = id; const n = [0, 0, 0], a = Math.floor((cx - rad - X0) / 400), b = Math.floor((cx + rad - X0) / 400), e = Math.floor((cy - rad - Y0) / 400), f = Math.floor((cy + rad - Y0) / 400); const L = [];
    for (let i = a; i <= b; i++) for (let j = e; j <= f; j++) { const t = tiles.get(i * 100 + j); if (t) L.push([Math.hypot((i + .5) * 400 + X0 - cx, (j + .5) * 400 + Y0 - cy), t]); } L.sort((p, q) => p[0] - q[0]);
    for (const [, t] of L) for (let k = 0; k < 3; k++) { const s = t[k]; if (n[k] + s.length > MAX * 4) continue; wood[k].geometry.attributes.iT.array.set(s, n[k]); n[k] += s.length; }
    wood.forEach((w, k) => { const at = w.geometry.attributes.iT; at.clearUpdateRanges(); at.addUpdateRange(0, n[k]); at.needsUpdate = true; w.geometry.instanceCount = n[k] / 4; }); }
  const eye = new Vector3(), up = new Vector3(), zero = new Vector3(), pj = new Matrix4(), vw = new Matrix4(), sp = new Matrix4(), sv = new Matrix4(), tmp = new Vector3();
  /* v: {w,h,dpr,cx,cy,unit(px/m),f(px),yaw,tilt(deg)} exactly as the marker camera */
  function pintar(v, time) {
    const q = Math.PI / 180, a = v.yaw * q, t = v.tilt * q, D = v.f / v.unit, st = Math.sin(t), ct = Math.cos(t), sn = Math.sin(a), cs = Math.cos(a), H = HOURS[opt.hora];
    if (R.getPixelRatio() !== v.dpr) R.setPixelRatio(v.dpr); R.getSize(tmp2); if (tmp2.x !== v.w || tmp2.y !== v.h) R.setSize(v.w, v.h, false);
    eye.set(D * st * sn, D * ct, D * st * cs); up.set(-sn * ct, st, -cs * ct); const n = D * .04, fr = D * 7, y = n * v.h / 2 / v.f, x = n * v.w / 2 / v.f;
    pj.makePerspective(-x, x, y, -y, n, fr); vw.lookAt(eye, zero, up).setPosition(eye).invert(); U.uVP.value.multiplyMatrices(pj, vw);
    U.uC.value.set(v.cx, v.cy); U.uT.value = time; U.uMpp.value = 1 / v.unit; U.uEye.value.copy(eye); U.uR.value = D * 6; U.uHs.value = Math.min(1, D / 420) * (v.tilt < 5 ? .55 : 1);
    U.uSun.value.set(...H.sun).normalize(); U.uSunCol.value.copy(H.col); U.uSky.value.copy(H.sky); U.uGroundAmb.value.copy(H.amb); U.uHaze.value.copy(H.haze); U.uNight.value = H.night; U.uTraffic.value = opt.trafico ? 1 : 0;
    const mpp = 1 / v.unit, rad = Math.hypot(v.w, v.h) * .5 * mpp * (1 + st * .75) + 60, trees = opt.arboles && mpp < 4.2; U.uGrow.value = Math.min(1, (4.2 - mpp) * 1.2);
    if (trees) forest(v.cx, v.cy, Math.min(rad, 5200)); wood.forEach(w => w.visible = trees); block.visible = opt.edificios && mpp < 11;
    const shadow = opt.sombras && mpp < 3.4 && (block.visible || trees); U.uShadowOn.value = shadow ? 1 : 0;
    if (shadow) { const s = Math.min(rad, 2600), L = U.uSun.value; tmp.copy(L).multiplyScalar(s * 2.2); sp.makeOrthographic(-s, s, s, -s, s * .2, s * 4.4); sv.lookAt(tmp, zero, new Vector3(0, 0, -1)).setPosition(tmp).invert(); U.uShadowM.value.multiplyMatrices(sp, sv);
      for (const m of [sea, land, curb, road]) m.visible = false; block.material = DC; wood.forEach(w => w.material = DT); R.setRenderTarget(rt); R.clear(); R.render(S, C); R.setRenderTarget(null); block.material = BM; wood.forEach(w => w.material = TM); for (const m of [sea, land, curb, road]) m.visible = true; }
    R.clear(); R.render(S, C); return R.info.render;
  }
  const tmp2 = new Vector2();
  return { pintar, listo: ready, opciones: opt, horas: Object.keys(HOURS), info: R.info, cerrar() { R.dispose(); rt.dispose(); R.forceContextLoss(); } };
}
