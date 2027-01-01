import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, DynamicDrawUsage } from 'three';
import { COMMON } from './shaders.js';
import { trafficLayout } from './traffic-layout.js';

// All three bodies use the same faces. Each instance selects its silhouette
// in the vertex stage, so a whole district takes one draw plus the road shadows.
const profiles = [
  // half length, half width, tyre radius, sill, roof, rear glass, front glass
  [2.29, .91, .325, .91, 1.42, -1.56, -.84, .32, 1.16], // saloon
  [1.99, .87, .315, .96, 1.51, -1.74, -1.40, .37, 1.14], // hatchback
  [2.39, .97, .365, 1.05, 1.73, -2.13, -1.77, .50, 1.30], // crossover
];
const BODY = 0, GLASS = 1, TRIM = 2, ALLOY = 3, LIGHT = 4, TAIL = 5, HUB = 6;
function body([l, w, r, h, roof, back, rearTop, frontTop, front]) {
  const xyz = [], surface = [];
  function quad(k, a, b, c, d) {
    xyz.push(...a, ...b, ...c, ...a, ...c, ...d);
    surface.push(k, k, k, k, k, k);
  }
  const across = (k, x, y, z, x1, y1, z1) =>
    quad(k, [x,y,-z], [x,y,z], [x1,y1,z1], [x1,y1,-z1]);
  // Swept body shell, including the return under the doors and bevelled bonnet.
  const sections = [
    [-l, w * .80, h - .10], [-l + .18, w * .97, h], [-l + .46, w, h],
    [l - .76, w, h], [l - .17, w * .96, h - .09], [l, w * .79, h - .21],
  ].map(([x,z,y]) => [[x,.18,-z+.08], [x,.36,-z], [x,y-.12,-z], [x,y,-z+.12],
                      [x,y,z-.12], [x,y-.12,z], [x,.36,z], [x,.18,z-.08]]);
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    for (let j = 0; j < 7; j++) quad(BODY, a[j], b[j], b[j+1], a[j+1]);
  }
  for (const end of [sections[0], sections.at(-1)])
    for (let j = 0; j < 3; j++) quad(j ? BODY : TRIM, end[j], end[j+1], end[6-j], end[7-j]);

  const z0 = w - .12, z1 = w - .235, top = roof - .065;
  across(GLASS, back,h,z0, rearTop,top,z1);
  across(GLASS, front,h,z0, frontTop,top,z1);
  across(BODY, rearTop,top,z1, rearTop+.13,roof,z1-.04);
  across(BODY, rearTop+.13,roof,z1-.04, frontTop-.11,roof,z1-.04);
  across(BODY, frontTop-.11,roof,z1-.04, frontTop,top,z1);
  across(TRIM, l+.008,.43,.38, l+.008,h-.30,.40);
  across(ALLOY, -l-.008,.42,.23, -l-.008,.54,.23);
  for (const s of [-1, 1]) {
    quad(BODY, [rearTop,top,z1*s], [rearTop+.13,roof,(z1-.04)*s],
         [frontTop-.11,roof,(z1-.04)*s], [frontTop,top,z1*s]);
    // Painted A/C pillars bracket two panes and a dark centre pillar.
    const pillars = [[back,rearTop], [back+.135,rearTop+.11], [-.27,-.32],
                     [-.17,-.22], [front-.09,frontTop-.075], [front,frontTop]];
    const materials = [BODY, GLASS, TRIM, GLASS, BODY];
    for (let i = 0; i < materials.length; i++) {
      const [a,b] = pillars[i], [c,d] = pillars[i+1];
      quad(materials[i], [a,h,z0*s], [b,top,z1*s], [d,top,z1*s], [c,h,z0*s]);
    }
    for (const side of [-1, 1]) {
      const x = side * (l+.014), y = h - (side > 0 ? .32 : .24);
      quad(side > 0 ? LIGHT : TAIL, [x,y,s*.34], [x,y+.115,s*.31],
           [x,y+.115,s*w*.79], [x,y,s*w*.77]);
    }
  }
  const coarse = surface.length;
  across(ALLOY, l+.016,h-.35,.40, l+.016,h-.325,.40);
  across(TRIM, l+.016,.3,.64, l+.016,.385,.57);
  across(ALLOY, -l-.014,.30,.62, -l-.014,.335,.64);
  // Glass roof on the long-wheelbase variants. Keep one topology so all body
  // shapes fit a single instanced draw, collapsing the hatch aperture to zero.
  const aperture = l > 2 ? .48 : 0;
  across(GLASS, rearTop+.25,roof+.007,aperture, frontTop-.20,roof+.007,aperture);
  // Circular rims, recessed tyre walls and wing mirrors only resolve close up.
  for (const s of [-1, 1]) {
    for (const axle of [-1, 1]) {
      const wheel = (i, scale, z) => {
        const a = Math.PI * i / 6;
        return [axle*l*.61 + Math.cos(a)*r*scale, r + Math.sin(a)*r*scale, s*(w+z)];
      };
      for (let j = 0; j < 12; j++) {
        const a = wheel(j,1,.026), b = wheel(j+1,1,.026);
        quad(TRIM, a, b, wheel(j+1,1,-.17), wheel(j,1,-.17));
        quad(TRIM, a, b, wheel(j+1,.60,.035), wheel(j,.60,.035));
        quad(ALLOY, wheel(j,.60,.035), wheel(j+1,.60,.035), wheel(j+1,.48,.04), wheel(j,.48,.04));
        quad(HUB, wheel(j,.48,.04), wheel(j+1,.48,.04), wheel(j+1,0,.045), wheel(j,0,.045));
      }
    }
    const mx = front-.20, outer = s*(w+.14);
    quad(TRIM, [mx,h-.02,s*z0], [mx-.10,h+.055,outer], [mx+.04,h+.055,outer], [mx+.1,h,s*z0]);
    quad(BODY, [mx-.10,h+.055,outer], [mx-.10,h+.14,outer], [mx+.04,h+.14,outer], [mx+.04,h+.055,outer]);
    quad(BODY, [mx-.10,h+.14,outer], [mx-.1,h+.13,s*(w-.05)], [mx+.04,h+.13,s*(w-.05)], [mx+.04,h+.14,outer]);
    quad(GLASS, [mx-.10,h+.055,outer], [mx-.10,h+.14,outer], [mx-.1,h+.13,s*(w-.05)], [mx-.1,h+.055,s*(w-.05)]);
    for (const x of [-.88, -.07])
      quad(ALLOY, [x,h-.24,s*(w+.01)], [x,h-.19,s*(w+.01)], [x+.18,h-.19,s*(w+.01)], [x+.18,h-.24,s*(w+.01)]);
    quad(TRIM, [-l*.42,.24,s*(w-.025)], [-l*.42,.30,s*(w-.015)], [l*.42,.30,s*(w-.015)], [l*.42,.24,s*(w-.025)]);
  }
  return { xyz, surface, coarse };
}

const basis = /* glsl */`
precision highp float;
uniform vec2 uC;
uniform mat4 uVP;
in vec4 iPose;
in vec4 iStyle;
vec4 dimensions() {
  const vec4 dims[3] = vec4[3](${profiles.map(p => 'vec4(' + p.slice(0,4).join(',') + ')').join(',')});
  return dims[int(iStyle.x)];
}
mat2 axes() { return mat2(iPose.z, -iPose.w, iPose.w, iPose.z); }
vec3 world(vec3 p) {
  vec2 xz = axes() * p.xz + (iPose.xy - uC) * vec2(1., -1.);
  return vec3(xz.x, p.y, xz.y);
}`;
const vehicleV = basis + /* glsl */`
in vec3 position, hatch, utility;
in float surface;
out vec3 vP, vLocal;
flat out vec4 vSize;
flat out vec4 vFinish;
void main() {
  vLocal = iStyle.x < .5 ? position : iStyle.x < 1.5 ? hatch : utility;
  vP = world(vLocal);
  vSize = dimensions();
  vFinish = vec4(surface, iStyle.yzw);
  gl_Position = uVP * vec4(vP, 1.);
}`;
const vehicleF = COMMON + /* glsl */`
in vec3 vP, vLocal;
flat in vec4 vSize;
flat in vec4 vFinish;
out vec4 o;
const vec3 paint[10] = vec3[10](
  vec3(197,47,33), vec3(21,110,121), vec3(215,136,38), vec3(210,216,222), vec3(44,65,86),
  vec3(117,137,148), vec3(197,176,140), vec3(34,82,156), vec3(48,67,62), vec3(128,35,54));
void main() {
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(uEye - vP);
  float sh = shade(vP + n * .06), k = vFinish.x;
  vec3 base = lin(paint[int(vFinish.y)] / 255.);
  if (k > .5) base = k < 1.5 ? HEX(14,27,33) : k < 2.5 ? HEX(30,33,36) :
    k < 3.5 ? HEX(140,152,164) : k < 4.5 ? HEX(243,237,208) : k < 5.5 ? HEX(157,17,24) : HEX(66,73,80);
  vec3 c = lit(base, n, sh) * .66;
  float lamp = exp(-pow(abs(vFinish.z/255.-.5)*34./9.,2.));
  c += uNight * base * vec3(1.,.70,.43) * (.035+.21*lamp) * (.50+.50*n.y);
  if (k < 1.5) {
    vec3 r = reflect(-v,n);
    vec3 sky = mix(uHaze, uSky, smoothstep(.12,.9,r.y));
    float edge = pow(1.-clamp(dot(n,v),0.,1.),4.);
    float shine = pow(max(dot(n,normalize(uSun+v)),0.),84.) * sh;
    // A changing sky reflection makes the windscreen read even at overhead angles.
    float level = vLocal.y - vSize.w;
    float band = level + vLocal.x*.21 + vLocal.z*.31 + r.x*.29;
    float reflection = smoothstep(.26,.30,band) - smoothstep(.33,.63,band);
    float glass = .07 + .22*smoothstep(.0,.65,level) + .34*reflection + .44*edge;
    c += sky * (k > .5 ? glass : .018 + .15*edge) * (.46+.54*sh);
    c += uNight * lamp * vec3(.085,.052,.02) * (k > .5 ? glass : .30);
    c += uSunCol * shine * (k > .5 ? .85 : .55);
    if (k < .5) {
      float side = smoothstep(.80,.95,abs(vLocal.z)/vSize.y);
      float door = 1. - smoothstep(.006,.012+fwidth(vLocal.x),abs(vLocal.x+.22));
      float sheen = smoothstep(-.24,-.12,level) - smoothstep(-.12,-.02,level);
      c *= mix(.65,1.,smoothstep(.22,.94,vLocal.y)) * (1.-side*door*.55);
      c += side * sheen * (sky*.11 + uSunCol*sh*.025);
    }
  }
  if (k > 3.5 && k < 5.5) c += (k < 4.5 ? vec3(2.8,2.5,1.8) : vec3(2.,.025,.01)) * (.09+uNight);
  if (k > 5.5) {
    vec2 wheel = vec2(vLocal.x-sign(vLocal.x)*vSize.x*.61,vLocal.y-vSize.z) / vSize.z;
    float spin = uT * vFinish.w * .1 / vSize.z;
    float spoke = sin(6.*(atan(wheel.y,wheel.x)+spin));
    c *= 1. + 1.7*mix(max(spoke,0.),.32,smoothstep(55.,180.,vFinish.w))*smoothstep(.05,.32,length(wheel));
  }
  o = finish(c, vP);
}`;
const groundV = basis + /* glsl */`
uniform vec3 uSun;
in vec3 position;
out vec2 vLocal;
flat out vec2 vHalf, vCast;
void main() {
  vLocal = position.xz;
  vHalf = dimensions().xy;
  vCast = -(uSun.xz * axes()) / max(.36,uSun.y) * .86;
  gl_Position = uVP * vec4(world(position),1.);
}`;
const groundF = /* glsl */`
precision highp float;
uniform float uNight, uShadowOn;
in vec2 vLocal;
flat in vec2 vHalf, vCast;
out vec4 o;
float shadow(vec2 p, float softness) {
  vec2 d = abs(p) - vHalf;
  return 1.-smoothstep(-softness, softness, max(d.x,d.y));
}
void main() {
  float t = clamp(dot(vLocal,vCast)/max(.01,dot(vCast,vCast)),0.,1.);
  float projected = shadow(vLocal - vCast*t,.38) * .54 * (1.-uNight) * uShadowOn;
  float shade = max(projected,shadow(vLocal,.49)*.74);
  vec2 beam = vec2((abs(vLocal.x)-vHalf.x)*.45, abs(vLocal.y)-.54);
  if (vLocal.x < 0.) beam *= 2.;
  float lamp = exp(-dot(beam,beam)) * uNight * .60;
  vec3 hue = vLocal.x > 0. ? vec3(1.,.90,.66) : vec3(1.,.08,.02);
  o = vec4(mix(vec3(.038,.05,.075),hue,lamp/(lamp+shade+.001)),max(shade,lamp));
}`;

export function createTraffic(data, add, mat) {
  const place = trafficLayout(data), models = profiles.map(body), limit = 512;
  const poses = new InstancedBufferAttribute(new Float32Array(limit * 4), 4).setUsage(DynamicDrawUsage);
  const styles = new InstancedBufferAttribute(new Uint8Array(limit * 4), 4).setUsage(DynamicDrawUsage);
  function batch() {
    const g = new InstancedBufferGeometry();
    g.setAttribute('iPose', poses);
    g.setAttribute('iStyle', styles);
    return g;
  }
  const shells = batch(), ground = batch();
  for (const [i,key] of ['position','hatch','utility'].entries())
    shells.setAttribute(key, new BufferAttribute(new Float32Array(models[i].xyz), 3));
  shells.setAttribute('surface', new BufferAttribute(new Uint8Array(models[0].surface), 1));
  ground.setAttribute('position', new BufferAttribute(new Float32Array([-5,.015,-4, 8,.015,-4, 8,.015,4, -5,.015,4]), 3));
  ground.setIndex([0,1,2, 0,2,3]);
  const shadow = mat(groundV,groundF,{ z: 1 });
  shadow.transparent = true;
  shadow.forceSinglePass = true;
  shadow.depthWrite = false;
  const cars = add(shells,mat(vehicleV,vehicleF,{ z: 1 }),6), footprints = add(ground,shadow,7);
  return {
    update(v, time, vp) {
      const n = place(v.cx,v.cy,vp.elements,time,poses.array,styles.array,v.f / .96);
      cars.visible = footprints.visible = n > 0;
      shells.instanceCount = ground.instanceCount = n;
      shells.setDrawRange(0, v.unit < 3.4 ? models[0].coarse : models[0].surface.length);
      for (const attr of [poses,styles]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, n * attr.itemSize);
        attr.needsUpdate = true;
      }
    },
    hide() { cars.visible = footprints.visible = false; },
  };
}
