// Murphy and Riley: modelled from photos of the real cats. Murphy is cream with faint stripes, Riley is black with a small
// white bib. index.html decides what a cat does; this file only shows it.
//
// A body is a smooth union of simple volumes (bones with flesh around them), turned into one mesh. The fur is that mesh
// drawn in thin shells, each with thinner hairs than the one below. Local axes: x forward, y up, z to the cat's right.
import * as THREE from 'three';
import { finger, stocked } from './stock.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x, y, z = 0) => [x, y, z];
const mixN = (a, b, t) => a + (b - a) * t;
const step01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = step01(0, 1, x - i), v = step01(0, 1, y - j), w = step01(0, 1, z - k);
  const l = (a, b) => mixN(mixN(hash(i, j + a, k + b), hash(i + 1, j + a, k + b), u), 0, 0);
  return mixN(mixN(l(0, 0), l(1, 0), v), mixN(l(0, 1), l(1, 1), v), w);
}

// ---------- volumes. part = the coat rule; s0..s1 = the place along the body, so stripes run on from bone to bone
export const bone = (a, b, r0, r1, part, s0 = 0, s1 = 1) => ({ a, b, r0, r1, part, s0, s1 });
export const ball = (c, r, part, s = 0.5) => ({ c, r, part, s });
export const both = (make) => [make(1), make(-1)];
export function chain(points, part, s0 = 0, s1 = 1) {   // one smooth tube through [x, y, z, radius]
  const n = points.length - 1, P = (i) => points[Math.max(0, Math.min(n, i))], path = [], SUB = n > 3 ? 4 : 3;
  for (let i = 0; i < n; i++) for (let k = 0; k < SUB || (i === n - 1 && k === SUB); k++) {
    const t = k / SUB, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    path.push([0, 1, 2, 3].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  return [{ path, part, segs: path.slice(1).map((p, i) => bone(path[i], p, path[i][3], p[3], part, mixN(s0, s1, i / (path.length - 1)), mixN(s0, s1, (i + 1) / (path.length - 1)))) }];
}
function dist(o, x, y, z) {
  if (o.segs) { let d = 9; for (const b of o.segs) { const q = dist(b, x, y, z); if (q < d) { d = q; o.t = b.t; } } return d; }
  if (o.c) {   // ellipsoid
    const [a, b, c] = o.r, px = x - o.c[0], py = y - o.c[1], pz = z - o.c[2];
    const k0 = Math.hypot(px / a, py / b, pz / c), k1 = Math.hypot(px / (a * a), py / (b * b), pz / (c * c));
    o.t = o.s; return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  }
  const ax = o.b[0] - o.a[0], ay = o.b[1] - o.a[1], az = o.b[2] - o.a[2], px = x - o.a[0], py = y - o.a[1], pz = z - o.a[2];
  const t = Math.min(1, Math.max(0, (px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az)));
  o.t = mixN(o.s0, o.s1, t);
  return Math.hypot(px - ax * t, py - ay * t, pz - az * t) - mixN(o.r0, o.r1, t);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function field(volumes, k, carve = []) {
  return (x, y, z) => {
    let d = 1; for (const o of volumes) d = smin(d, dist(o, x, y, z), o.k || k);
    for (const o of carve) d = -smin(-d, dist(o, x, y, z), 0.004);
    return d;
  };
}

export function mesh(volumes, { k = 0.03, cell = 0.007, carve = [], clip = null }) {   // surface nets: one vertex in each cell that the surface crosses
  const lo = [1, 1, 1], hi = [-1, -1, -1];
  for (const o of volumes) for (const [p, r] of o.c ? [[o.c, Math.max(...o.r)]] : o.path ? o.path.map((p) => [p, p[3]]) : [[o.a, o.r0], [o.b, o.r1]])
    for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r - 0.02); hi[i] = Math.max(hi[i], p[i] + r + 0.02); }
  let f = field(volumes, k, carve);
  if (clip != null) { const g = f; f = (x, y, z) => -smin(-g(x, y, z), y - clip, 0.008); }   // flat where the cat lies on the floor
  const name = finger([volumes, k, cell, carve, clip]), grid = () => {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), at = (i, j, l) => i + nx * (j + ny * l);
  const B = 4, far = B * cell * 1.5;   // a block far from the surface needs one sample only
  for (let l = 0; l < nz; l += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = f(lo[0] + (i + 1.5) * cell, lo[1] + (j + 1.5) * cell, lo[2] + (l + 1.5) * cell), one = Math.abs(d) > far;
    for (let c = l; c < Math.min(nz, l + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++)
      val[at(a, b, c)] = one ? d : f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
  }
  const id = new Int32Array(val.length).fill(-1), pos = [], index = [];
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]);
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = corner.map(([a, b, c]) => val[at(i + a, j + b, l + c)]); let m = 0, x = 0, y = 0, z = 0;
    for (const [a, b] of edges) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]), A = corner[a], B = corner[b]; m++;
      x += mixN(A[0], B[0], t); y += mixN(A[1], B[1], t); z += mixN(A[2], B[2], t);
    }
    if (m) { id[at(i, j, l)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (l + z / m) * cell); }
  }
  const quad = (a, b, c, d, flip) => { if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[at(i, j, l)] < 0;
    if (s !== val[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], !s);
    if (s !== val[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], !s);
    if (s !== val[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], !s);
  }
  const nor = new Float32Array(pos.length), e = 0.0015;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], q = Math.hypot(...g) || 1;
    nor[i] = g[0] / q; nor[i + 1] = g[1] / q; nor[i + 2] = g[2] / q;
  }
  return { position: new Float32Array(pos), normal: nor, index }; };
  const a = stocked(`mesh ${name}`, grid), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(a.position, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3)); geo.setIndex(Array.isArray(a.index) ? a.index : new THREE.BufferAttribute(a.index, 1));
  geo.userData.name = name; geo.userData.volumes = volumes; geo.userData.f = f; return geo;
}

// ---------- coats
const C = (hex) => new THREE.Color(hex);
const COATS = {
  murphy: { base: C('#efcea3'), light: C('#f8e0be'), dark: C('#cf9f72'), pale: C('#fdf2e2'), white: C('#fffaf2'), stripe: 0.6, nose: '#cf8378', rim: C('#6e4632'), ear: C('#dca08c'),
    eye: ['#5d5522', '#a08c42'], whisker: ['#fffdf8', 0.85], rough: 0.92, root: 0.66, bib: 0.5, muzzle: 0.75 },
  riley: { base: C('#1b1613'), light: C('#2b231d'), dark: C('#0b0908'), pale: C('#211b17'), white: C('#f2eee8'), stripe: 0.55, nose: '#1c1615', rim: C('#060505'), ear: C('#6d4c44'),
    eye: ['#84882f', '#c9c768'], whisker: ['#d8d4cc', 0.5], rough: 0.5, root: 0.8, bib: 1, muzzle: 0.2 },
};
const line = (v, w) => 1 - step01(w * 0.55, w, Math.abs(v));   // 1 on a line, 0 beside it
function coat(c, part, t, x, y, z, ny, out) {   // the colour, and the length of the hair there
  const wob = (noise(x * 28, y * 28, z * 28 + 9) - 0.5), side = Math.abs(z); let dark = 0, pale = 0, len = 0.009;
  if (part === 'torso' || part === 'haunch') {   // soft bands from the spine down, a darker back, a pale belly
    const u = t * 8.2 + wob * 1.1 + side * 2.2;
    dark = line((u - Math.floor(u)) - 0.5, 0.36) * step01(-0.6, 0.1, ny) * 0.55; dark = Math.max(dark, step01(0.8, 0.99, ny) * 0.4);
    pale = step01(-0.1, -0.8, ny); len = mixN(0.009, 0.013, pale);
  } else if (part === 'chest') { pale = 0.75; len = 0.013; }
  else if (part === 'neck') { pale = step01(0.2, -0.6, ny) * 0.8; len = 0.012; }
  else if (part === 'leg') { const u = t * 5.5 + wob * 0.9; dark = line((u - Math.floor(u)) - 0.5, 0.26) * step01(0.95, 0.7, t); pale = step01(0.7, 0.95, t) * 0.8; len = mixN(0.008, 0.004, t); }
  else if (part === 'paw') { pale = 0.9; len = 0.0035; }
  else if (part === 'tail') { const u = t * 8 + wob * 0.3; dark = Math.max(line((u - Math.floor(u)) - 0.5, 0.32), step01(0.86, 0.95, t)); len = 0.011; }
  out.col.copy(c.base).lerp(c.light, 0.35 + wob * 0.8).lerp(c.dark, dark * c.stripe).lerp(c.pale, pale * 0.9); out.len = len;
}
function headCoat(c, x, y, z, nx, ny, nz, out) {
  const side = Math.abs(z), wob = noise(x * 60, y * 60, z * 60) - 0.5; let dark = 0;
  if (y > 0.013) {   // the thin lines on the forehead, running back over the skull
    const w = 0.0032; dark = Math.max(line(side - 0.0045 - wob * 0.003, w), line(side - 0.0135 - (0.03 - x) * 0.14 - wob * 0.003, w)) * step01(0.013, 0.022, y);
  }
  if (x < 0.026 && side > 0.02) for (const k of [0.001, -0.014]) dark = Math.max(dark, 0.7 * line(y - k + (0.03 - x) * 0.25 + wob * 0.004, 0.0036) * step01(0.03, 0.02, x));   // cheek lines
  const muzzle = step01(0.03, 0.043, x) * step01(-0.006, -0.015, y), chin = step01(-0.012, -0.026, y), [ex, ey, ez] = eyeAt();
  const eye = Math.hypot(x - ex, y - ey, side - ez);
  const pale = Math.max(muzzle, chin * 0.8, step01(0.021, 0.013, eye) * 0.3) * c.muzzle;
  out.col.copy(c.base).lerp(c.light, 0.45 + wob * 0.6).lerp(c.dark, dark * c.stripe).lerp(c.pale, pale);
  let len = mixN(0.0085, 0.0026, step01(-0.02, 0.034, x)); if (side > 0.028 && y < 0.004) len = Math.max(len, 0.0052 * step01(0.04, 0.01, x) + 0.002);
  out.len = len * step01(0.0105, 0.0165, eye) * step01(0.004, 0.009, Math.hypot(x - 0.053, (y + 0.0115) * 1.1, z * 0.8));
}
function colour(geo, c, head, pose = {}) {   // one geometry serves both cats; each gets its own colours
  const g = new THREE.BufferGeometry(), p = geo.attributes.position, n = geo.attributes.normal, vol = geo.userData.volumes;
  g.setAttribute('position', p); g.setAttribute('normal', n); g.setIndex(geo.index);
  const paint = () => {
  const col = new Float32Array(p.count * 3), fur = new Float32Array(p.count), bib = new Float32Array(p.count), out = { col: new THREE.Color(), len: 0 }, sum = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (head) { headCoat(c, x, y, z, n.getX(i), n.getY(i), n.getZ(i), out); sum.copy(out.col); fur[i] = out.len; }
    else {   // blend the rules of the volumes that are near
      const ds = vol.map((o) => [dist(o, x, y, z), o.part, o.t]).sort((a, b) => a[0] - b[0]).slice(0, 3); let w = 0, l = 0; sum.setRGB(0, 0, 0);
      for (const [d, part, t] of ds) { const k = Math.exp(-(d - ds[0][0]) * 260); coat(c, part, t, x, y, z, n.getY(i), out); sum.r += out.col.r * k; sum.g += out.col.g * k; sum.b += out.col.b * k; l += out.len * k; w += k; }
      sum.multiplyScalar(1 / w); fur[i] = l / w;
    }
    bib[i] = Math.min(9, ...(pose.white || []).map(([bx, by, bz, ry, rz]) => Math.hypot((x - bx) * 12, (y - by) / ry, (z - bz) / rz) + (noise(x * 50, y * 50, z * 50) - 0.5) * 0.5));   // the white marks: below 1 = white
    col.set([sum.r, sum.g, sum.b], i * 3);
  }
  return { color: col, furLen: fur, bib }; };
  const a = geo.userData.name ? stocked(`coat ${geo.userData.name} ${finger([c, head, pose])}`, paint) : paint();
  g.setAttribute('color', new THREE.BufferAttribute(a.color, 3)); g.setAttribute('furLen', new THREE.BufferAttribute(a.furLen, 1)); g.setAttribute('bib', new THREE.BufferAttribute(a.bib, 1));
  return g;
}

// ---------- fur
const SHELLS = 14;
function materials(c) {   // each cat has its own: the number of shells follows the distance to the camera
  const shells = { value: SHELLS }, root = c.root.toFixed(2), mark = (jitter) => `diffuseColor.rgb = mix( diffuseColor.rgb, vec3( ${c.white.toArray().map((v) => v.toFixed(3))} ), ${c.bib.toFixed(2)} * smoothstep( 1.15, 0.85, vBib${jitter} ) );`;
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: c.rough, envMapIntensity: 0.3 });
  skin.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bib;\nvarying float vBib;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBib = bib;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBib;').replace('#include <color_fragment>', `#include <color_fragment>\n${mark('')}\ndiffuseColor.rgb *= ${root};`);
  };
  skin.customProgramCacheKey = () => 'catskin' + root;
  const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: c.rough, envMapIntensity: 0.35, alphaToCoverage: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });   // the alpha only selects samples; the picture stays opaque
  fur.customProgramCacheKey = () => 'catfur' + root;
  fur.onBeforeCompile = (s) => {
    s.uniforms.shells = shells;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float shells;\nattribute float furLen;\nattribute vec3 comb;\nattribute float bib;\nvarying float vBib;\nvarying vec3 vRoot;\nvarying float vShell;\nvarying float vLen;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBib = bib; vRoot = position; vLen = furLen; vShell = ( float( gl_InstanceID ) + 1.0 ) / shells;
        transformed += furLen * ( normal * vShell * 0.8 + ( comb * 1.1 + vec3( 0.0, -0.3, 0.0 ) ) * vShell * vShell );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRoot; varying float vShell; varying float vLen; varying float vBib;
        vec3 hairHash( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if ( vLen < 0.0004 ) discard;
        vec3 hp = vRoot * 820.0, hc = floor( hp ), hr = hairHash( hc + 400.0 );
        float tip = vShell * ( 1.35 - 0.6 * hr.x ), hd = length( hp - hc - 0.5 - ( hr - 0.5 ) * 0.5 );
        float wide = clamp( length( fwidth( hp ) ) * 0.55 - 0.6, 0.0, 1.0 ), clump = hairHash( floor( vRoot * 260.0 ) ).x;
        float hairA = mix( smoothstep( 0.0, 0.2, 0.78 * ( 1.0 - tip ) - hd * 0.8 + 0.2 ), smoothstep( 0.0, 0.5, ( 1.0 - vShell * 1.05 ) * ( 0.45 + 0.75 * hr.x ) ), wide );
        if ( hairA < 0.06 ) discard;
        ${mark(' + ( hr.z - 0.5 ) * 0.45')}
        diffuseColor.rgb *= mix( ${root}, 1.12, vShell ) * mix( 0.74 + 0.52 * hr.y, 0.94 + 0.12 * hr.y, wide ) * ( 0.93 + 0.14 * clump );`)
      .replace('#include <opaque_fragment>', 'gl_FragColor = vec4( outgoingLight, hairA );');
  };
  return { skin, fur, shells, all: [] };
}
function furry(geo, comb, m) {   // the skin and its fur; comb = the direction that the hair lies in
  const g = new THREE.Group(), n = geo.attributes.position.count, dir = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) dir.set(comb(geo.attributes.position.getX(i), geo.attributes.position.getY(i), geo.attributes.position.getZ(i)), i * 3);
  geo.setAttribute('comb', new THREE.BufferAttribute(dir, 3));
  const fur = new THREE.InstancedMesh(geo, m.fur, SHELLS), one = new THREE.Matrix4();
  for (let i = 0; i < SHELLS; i++) fur.setMatrixAt(i, one);
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.02; fur.boundingSphere = geo.boundingSphere; fur.raycast = () => {}; m.all.push(fur); g.add(new THREE.Mesh(geo, m.skin), fur); return g;
}

// ---------- head. The sizes come from the photos: the eyes sit halfway down the face, the muzzle is short, the ears are large
const lazy = (make) => { let v; return () => v ||= make(); };
const SKULL = [
  ball(V(-0.004, 0.005), [0.043, 0.036, 0.041]), ...both((s) => ball(V(0.009, -0.011, s * 0.0215), [0.026, 0.0235, 0.0225])),
  bone(V(0.02, 0.012), V(0.044, -0.0075), 0.0225, 0.0085), ...both((s) => ball(V(0.0415, -0.0185, s * 0.0072), [0.0125, 0.0092, 0.0108])), ball(V(0.0375, -0.0275), [0.0105, 0.0068, 0.0098]),
].map((o) => ({ ...o, part: 'head' }));
const GAZE = [Math.cos(0.36) * Math.cos(0.06), Math.sin(0.06), Math.sin(0.36)], EYE = 0.0108;   // the right eye looks a little outward
const eyeAt = lazy(() => { const f = field(SKULL, 0.016); let x = 0.07; while (f(x, 0.0035, 0.0172) > 0 && x > 0) x -= 0.0002; return [x - 0.0062, 0.0035, 0.0172]; });
const headGeo = lazy(() => {
  const [x, y, z] = eyeAt(), ahead = 0.0085;
  return mesh([...SKULL, ...both((s) => ({ ...ball(V(x - 0.001, y, s * z), [0.0112, 0.0112, 0.0112], 'head'), k: 0.012 }))], { k: 0.016, cell: 0.0028,
    carve: both((s) => ball(V(x + GAZE[0] * ahead, y, s * (z + GAZE[2] * ahead)), [0.009, 0.0085, 0.009])) });
});
const onFace = (y, z) => { const f = headGeo().userData.f; let x = 0.08; while (f(x, y, z) > 0 && x > 0) x -= 0.0002; return x; };
const eyeTexture = (c) => {   // the pupil looks along +x of the sphere
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'), x = 512, y = 256, R = 150;
  g.fillStyle = '#0d0a08'; g.fillRect(0, 0, 1024, 512);
  const r = g.createRadialGradient(x, y, 40, x, y, R); r.addColorStop(0, c.eye[0]); r.addColorStop(0.35, c.eye[1]); r.addColorStop(0.8, c.eye[1]); r.addColorStop(0.93, c.eye[0]); r.addColorStop(1, '#15120a');
  g.fillStyle = r; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.lineWidth = 1.4;
  for (let i = 0; i < 220; i++) { const a = (i / 220) * 6.283, q = 80 + hash(i, 1, 2) * 60; g.strokeStyle = i % 2 ? 'rgba(255,250,205,.13)' : 'rgba(45,45,10,.16)'; g.beginPath(); g.moveTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); }
  g.fillStyle = '#030303'; g.beginPath(); g.ellipse(x, y, 76, 92, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(x - 34, y - 46, 15, 13, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x + 40, y + 46, 22, 12, -0.6, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
function lidGeo(c, s) {   // a thin cap over the eyeball with an almond hole; the morph target closes the hole. Local x = where the eye looks
  const A = 40, N = 9, pos = [], shut = [], col = [], index = [], o = { col: new THREE.Color() }, [ex, ey, ez] = eyeAt(), yaw = 0.36 * s, v = new THREE.Vector3();
  const at = (a, j, open, out) => {   // up is +y, the nose side is -z for the right eye
    const tilt = a - 0.16, cu = Math.cos(tilt), sv = Math.sin(tilt), h = (sv > 0 ? 0.56 : 0.58) * open + 0.015, w = 0.78;
    const hole = 1 / Math.pow(Math.pow(Math.abs(cu) / w, 1.8) + Math.pow(Math.abs(sv) / h, 1.8), 1 / 1.8), q = mixN(hole, 1.45, Math.pow(j / N, 1.4)), R = EYE + 0.0003 + 0.0007 * Math.min(1, j / 2);
    const drop = open < 0.5 ? -0.2 * (1 - j / N) : 0;   // the upper lid comes down further than the lower lid goes up
    out.push(Math.cos(q) * R, Math.sin(q) * Math.sin(a) * R + drop * R, Math.sin(q) * Math.cos(a) * R * s);
  };
  for (let j = 0; j <= N; j++) for (let i = 0; i < A; i++) {
    const a = (i / A) * Math.PI * 2; at(a, j, 1, pos); at(a, j, 0, shut); v.fromArray(pos, pos.length - 3).applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
    headCoat(c, ex + v.x, ey + v.y, s * ez + v.z, 1, 0, 0, o); o.col.multiplyScalar(0.92).lerp(c.rim, step01(2.6, 1.2, j)); col.push(o.col.r, o.col.g, o.col.b);
    if (j < N) { const p = j * A + i, q = j * A + (i + 1) % A; if (s > 0) index.push(p, q, p + A, q, q + A, p + A); else index.push(p, p + A, q, q, p + A, q + A); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((p) => p / EYE), 3)); g.morphAttributes.position = [new THREE.Float32BufferAttribute(shut, 3)]; return g;
}
function earGeo(c, s) {   // a leaf that is bent into a cup; origin = the base of the ear
  const U = new THREE.Vector3(-0.1, 1, s * 0.3).normalize(), F = new THREE.Vector3(0.9, 0.05, s * 0.43), R = new THREE.Vector3(); F.addScaledVector(U, -F.dot(U)).normalize(); R.crossVectors(F, U).multiplyScalar(s);   // R points away from the other ear
  const NU = 14, NV = 14, H = 0.047, pos = [], col = [], fur = [], index = [], p = new THREE.Vector3(), k = new THREE.Color();
  for (const back of [0, 1]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const v = j / NV, u = (i / NU) * 2 - 1, w = 0.0205 * Math.pow(1 - Math.pow(v, 1.35), 0.78) + 0.0007, cup = 0.0125 * Math.pow(1 - v, 0.55) * (1 - u * u), n = noise(u * 5 + 9, v * 7, back * 4 + 2) - 0.5;
    p.copy(U).multiplyScalar(H * v - (u > 0 ? u * u * 0.006 * (1 - v) : 0)).addScaledVector(R, w * u + v * 0.002).addScaledVector(F, -cup - back * 0.0012 * (1 - u * u)); pos.push(p.x, p.y, p.z);
    k.copy(c.base).lerp(c.light, 0.4 + n * 0.5).lerp(c.dark, v * v * 0.3);
    if (!back) { const inside = step01(1, 0.72, Math.abs(u)) * step01(1, 0.86, v); k.lerp(c.ear, inside * 0.95).multiplyScalar(1 - 0.4 * inside * step01(0.55, 0, v) * (1 - u * u)); }
    col.push(k.r, k.g, k.b); fur.push(back ? 0.0034 : Math.abs(u) > 0.8 || v < 0.12 ? 0.0032 : 0);
    if (j < NV && i < NU) { const a = back * (NU + 1) * (NV + 1) + j * (NU + 1) + i, b = a + 1, d = a + NU + 1, e = d + 1; if ((s > 0) === !back) index.push(a, d, b, b, d, e); else index.push(a, b, d, b, e, d); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('furLen', new THREE.Float32BufferAttribute(fur, 1)); g.setAttribute('bib', new THREE.Float32BufferAttribute(fur.map(() => 9), 1)); g.setIndex(index); g.computeVertexNormals();
  return { g, U, F, R };
}
function head(c, m, shut) {
  const g = new THREE.Group(), away = new THREE.Vector3(); g.userData.ears = []; g.userData.lids = [];
  g.add(furry(colour(headGeo(), c, true), (x, y, z) => { away.set(x - 0.066, (y + 0.008) * 0.9, z * 1.1).normalize(); return [away.x, away.y * 0.7, away.z * 0.8]; }, m));
  const eyeM = c.eyeM ||= new THREE.MeshPhysicalMaterial({ map: eyeTexture(c), roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.7 }), lidM = c.lidM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: c.rough, side: THREE.DoubleSide });
  const [ex, ey, ez] = eyeAt(), line = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), 12, r, 5);
  const whole = (to, list, mat) => to.add(Object.assign(new THREE.Mesh(mergeGeometries(list), mat), { raycast: () => {} })), hairs = [], lips = [];   // one mesh for all hairs: 22 whiskers were 22 draw commands
  const hair = c.hairM ||= new THREE.MeshBasicMaterial({ color: c.whisker[0], transparent: true, opacity: c.whisker[1], depthWrite: false }), tuft = c.tuftM ||= new THREE.MeshStandardMaterial({ color: c.light.clone().lerp(c.white, 0.2), roughness: 1 });
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(c.eyeG ||= new THREE.SphereGeometry(EYE, 40, 28), eyeM); e.position.set(ex, ey, s * ez); e.rotation.set(0, -s * 0.3, 0); g.add(e);
    const l = new THREE.Mesh(lidGeo(c, s), lidM); l.position.copy(e.position); l.rotation.set(0, -s * 0.36, 0); l.morphTargetInfluences[0] = shut ? 1 : 0; g.add(l); g.userData.lids.push(l);
    const { g: geo, U, F, R } = earGeo(c, s), ear = furry(geo, () => [U.x * 0.8, U.y * 0.8, U.z * 0.8], m); ear.position.set(-0.001, 0.0215, s * 0.0248); g.add(ear); g.userData.ears.push(ear);
    const tufts = []; for (let i = 0; i < 9; i++) {   // the hairs in the ear
      const a = new THREE.Vector3().addScaledVector(R, -0.0135 + i * 0.0012).addScaledVector(U, 0.007 + i * 0.0014).addScaledVector(F, -0.004), b = a.clone().addScaledVector(R, 0.006 + hash(i, 1, 4) * 0.004).addScaledVector(U, 0.008).addScaledVector(F, 0.002);
      tufts.push(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.00028, 3));
    }
    whole(ear, tufts, tuft);
    for (let i = 0; i < 8; i++) {   // whiskers: two rows on the pad
      const row = i % 2, y = -0.0165 - row * 0.0032 - (i >> 1) * 0.0003, z = s * (0.0095 + (i >> 1) * 0.0022), x = onFace(y, z) - 0.0006, L = 0.05 + hash(i, s, 3) * 0.014, u = (i >> 1) / 3;
      hairs.push(line([[x, y, z], [x + 0.006 - u * 0.007, y + 0.003 - row * 0.003, z + s * L * 0.42], [x - 0.004 - u * 0.022, y - 0.003 - row * 0.008 - u * 0.002, z + s * L * 0.95]], 0.00021));
    }
    for (let i = 0; i < 3; i++) { const z = s * (0.0135 + i * 0.0026), x = onFace(0.0175, z); hairs.push(line([[x, 0.0175, z], [x + 0.008, 0.033, z + s * 0.003 * i], [x + 0.005, 0.047, z + s * (0.003 + i * 0.006)]], 0.00017)); }
  }
  whole(g, hairs, hair);
  const nx = onFace(-0.0105, 0), noseG = c.noseG ||= new THREE.SphereGeometry(1, 24, 16), q = noseG.attributes.position;   // wide above, a point below
  if (!noseG.done) { for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setZ(i, q.getZ(i) * (0.82 + y * 0.42)); } noseG.computeVertexNormals(); noseG.done = true; }
  const nose = new THREE.Mesh(noseG, c.noseM ||= new THREE.MeshStandardMaterial({ color: c.nose, roughness: 0.42 })); nose.scale.set(0.0032, 0.0035, 0.0052); nose.position.set(nx + 0.0002, -0.0112, 0); nose.rotation.z = -0.25; g.add(nose);
  const lipM = c.lipM ||= new THREE.MeshStandardMaterial({ color: c.rim.clone().lerp(new THREE.Color(c.nose), 0.25), roughness: 0.8 });
  for (const s of [1, -1]) {
    const hole = new THREE.Mesh(noseG, lipM); hole.scale.set(0.0009, 0.0009, 0.0013); hole.position.set(nx + 0.0026, -0.0118, s * 0.0026); g.add(hole);
    lips.push(line([[0, -0.0142, 0], [0, -0.0185, 0], [0, -0.0215, s * 0.0016], [0, -0.0236, s * 0.0055], [0, -0.0234, s * 0.0105]].map(([, y, z]) => [onFace(y, z) + 0.0006, y, z]), 0.00045));
  }
  whole(g, lips, lipM);
  g.userData.shut = shut; return g;
}

// ---------- bodies. Every list is one pose of the skeleton
const TAIL = (pts) => chain(pts, 'tail');
const FRONT = [V(0, 0), V(-0.016, -0.068), V(-0.004, -0.148)], HIND = [V(0, 0), V(0.032, -0.078), V(-0.034, -0.13), V(-0.016, -0.184)];
const BODY = {
  walk: lazy(() => mesh([
    ...chain([[0.125, 0.212, 0, 0.047], [0.075, 0.207, 0, 0.056], [-0.02, 0.208, 0, 0.055], [-0.1, 0.214, 0, 0.05], [-0.155, 0.21, 0, 0.043]], 'torso'),
    ball(V(0.13, 0.196), [0.036, 0.046, 0.037], 'chest'), ball(V(-0.02, 0.184), [0.1, 0.038, 0.04], 'torso'),
    bone(V(0.125, 0.232), V(0.195, 0.28), 0.038, 0.031, 'neck')], { k: 0.035 })),
  sit: lazy(() => mesh([
    ...chain([[0.062, 0.268, 0, 0.034], [0.044, 0.22, 0, 0.049], [0, 0.155, 0, 0.06], [-0.058, 0.085, 0, 0.068], [-0.098, 0.05, 0, 0.048]], 'torso'),
    ball(V(0.066, 0.205), [0.03, 0.055, 0.037], 'chest'), bone(V(0.056, 0.262), V(0.078, 0.315), 0.036, 0.032, 'neck'),
    ...both((s) => ball(V(-0.03, 0.07, s * 0.058), [0.066, 0.06, 0.036], 'haunch', 0.75)),
    ...both((s) => bone(V(-0.002, 0.016, s * 0.07), V(0.052, 0.013, s * 0.068), 0.014, 0.0145, 'paw')),
    ...both((s) => bone(V(0.052, 0.2, s * 0.034), V(0.062, 0.11, s * 0.031), 0.03, 0.0175, 'leg', 0, 0.5)),
    ...both((s) => bone(V(0.062, 0.11, s * 0.031), V(0.07, 0.022, s * 0.03), 0.0165, 0.0128, 'leg', 0.5, 1)), ...both((s) => ball(V(0.079, 0.013, s * 0.03), [0.0215, 0.0125, 0.0165], 'paw')),
    ...TAIL([[-0.14, 0.03, 0, 0.018], [-0.165, 0.02, 0.05, 0.0165], [-0.125, 0.018, 0.105, 0.016], [-0.045, 0.017, 0.125, 0.0155], [0.03, 0.016, 0.118, 0.0145], [0.085, 0.015, 0.088, 0.0115]]).map((o) => ({ ...o, k: 0.01 }))], { k: 0.028, clip: 0.001 })),
  loaf: lazy(() => mesh([
    ...chain([[0.1, 0.1, 0, 0.048], [0.05, 0.088, 0, 0.062], [-0.04, 0.08, 0, 0.068], [-0.11, 0.07, 0, 0.061], [-0.145, 0.052, 0, 0.045]], 'torso'),
    ball(V(0.108, 0.07), [0.032, 0.046, 0.041], 'chest'), bone(V(0.095, 0.115), V(0.135, 0.162), 0.039, 0.032, 'neck'),
    ...both((s) => ball(V(-0.075, 0.056, s * 0.062), [0.07, 0.054, 0.034], 'haunch', 0.75)), ...both((s) => ball(V(0.06, 0.044, s * 0.056), [0.05, 0.04, 0.026], 'leg', 0.2)),
    ...both((s) => bone(V(0.1, 0.017, s * 0.034), V(0.142, 0.015, s * 0.022), 0.016, 0.0145, 'paw')),
    ...TAIL([[-0.165, 0.035, 0, 0.018], [-0.17, 0.02, 0.06, 0.0165], [-0.11, 0.018, 0.105, 0.016], [-0.03, 0.017, 0.112, 0.0155], [0.05, 0.016, 0.1, 0.0145], [0.1, 0.015, 0.075, 0.0115]]).map((o) => ({ ...o, k: 0.01 }))], { k: 0.03, clip: 0.001 })),
  sleep: lazy(() => {   // curled up: the spine is an arc, the tail closes the circle
    const on = (deg, r, y) => { const a = (deg * Math.PI) / 180; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    return mesh([
      ...chain([[...on(62, 0.1, 0.054), 0.042], [...on(95, 0.104, 0.056), 0.05], [...on(140, 0.104, 0.058), 0.056], [...on(190, 0.1, 0.058), 0.058], [...on(240, 0.096, 0.054), 0.055], [...on(278, 0.096, 0.046), 0.044]], 'torso'),
      ball(on(225, 0.082, 0.046), [0.056, 0.044, 0.056], 'haunch', 0.8), ball(V(0, 0.032), [0.06, 0.034, 0.06], 'torso', 0.6), bone(on(62, 0.1, 0.066), on(34, 0.098, 0.062), 0.039, 0.031, 'neck'),
      bone(on(70, 0.065, 0.03), on(10, 0.055, 0.02), 0.022, 0.015, 'leg', 0.2, 0.8), bone(on(285, 0.07, 0.022), on(350, 0.07, 0.017), 0.017, 0.0145, 'paw'),
      ...TAIL([[...on(285, 0.125, 0.03), 0.018], [...on(315, 0.138, 0.02), 0.0165], [...on(345, 0.142, 0.018), 0.016], [...on(15, 0.15, 0.017), 0.0155], [...on(45, 0.152, 0.016), 0.0145], [...on(70, 0.155, 0.015), 0.0115]]).map((o) => ({ ...o, k: 0.01 }))], { k: 0.03, clip: 0.001 });
  }),
  frontUpper: lazy(() => mesh([bone(FRONT[0], FRONT[1], 0.031, 0.0175, 'leg', 0, 0.45)], { cell: 0.005 })),
  frontLower: lazy(() => mesh([bone(V(0, 0), V(0.012, -0.085), 0.0168, 0.0122, 'leg', 0.45, 1), ball(V(0.02, -0.1), [0.0215, 0.0125, 0.0162], 'paw')], { k: 0.014, cell: 0.0045 })),
  hindUpper: lazy(() => mesh([bone(V(-0.005, 0.012), V(0.004, -0.03), 0.045, 0.039, 'haunch', 0.7, 0.8), bone(V(0.004, -0.03), HIND[1], 0.038, 0.022, 'leg', 0, 0.4)], { cell: 0.005 })),
  hindLower: lazy(() => mesh([bone(V(0, 0), V(-0.064, -0.052), 0.0215, 0.0122, 'leg', 0.4, 0.7), bone(V(-0.064, -0.052), V(-0.05, -0.1), 0.0122, 0.012, 'leg', 0.7, 1), ball(V(-0.037, -0.11), [0.0235, 0.0125, 0.016], 'paw')], { k: 0.014, cell: 0.0045 })),
  tail: lazy(() => mesh(TAIL([[0.015, -0.005, 0, 0.02], [-0.05, 0.018, 0, 0.0165], [-0.095, 0.062, 0, 0.016], [-0.115, 0.12, 0, 0.0155], [-0.112, 0.175, 0, 0.0145], [-0.13, 0.22, 0, 0.011]]), { k: 0.012, cell: 0.005 })),
};
const back = () => [-0.85, -0.15, 0], down = () => [0, -0.9, 0];
const SIZE = 0.88;   // young cats: the body is small for the head
const HEADS = { sit: [[0.094, 0.352, 0], [0, 0, -0.05]], loaf: [[0.16, 0.196, 0], [0, 0, -0.08]], walk: [[0.226, 0.306, 0], [0, 0, -0.06]],
  sleep: [[0.112, 0.056, 0.018], [0.35, -1.75, -0.28]] };   // place, and angles (roll, yaw, pitch)
const WHITE = { sit: [[0.1, 0.228, 0.002, 0.024, 0.014]], loaf: [[0.14, 0.085, 0.002, 0.02, 0.014]], walk: [[0.168, 0.198, 0.002, 0.022, 0.014], [0.0, 0.144, 0.008, 0.02, 0.012], [-0.06, 0.146, -0.008, 0.02, 0.01]], sleep: [] };   // x, y, z, half height, half width

export function buildCat(id, loaf) {   // the four nodes that index.html switches between, and the parts that move
  const c = COATS[id] || COATS.riley, nodes = {}, heads = {}, m = materials(c);
  const put = (name, body, pose, shut = false) => {
    const g = new THREE.Group(), k = new THREE.Group(), b = furry(colour(body(), c, false, { white: WHITE[pose] }), back, m), h = head(c, m, shut), [p, r] = HEADS[pose];
    k.scale.setScalar(SIZE); h.scale.setScalar(1.04 / SIZE); h.position.set(...p); h.rotation.set(r[0], r[1], r[2], 'YXZ'); h.userData.rest = [...r]; k.add(b, h); g.add(k); g.userData.body = b; g.userData.in = k;
    g.name = `Cat_${id}_${name}`; nodes[name] = g; heads[name] = h; return k;
  };
  put('situp', BODY.sit, 'sit'); if (loaf) put('sit', BODY.loaf, 'loaf'); else { nodes.sit = nodes.situp; heads.sit = heads.situp; }
  put('sleep', BODY.sleep, 'sleep', true);
  const w = put('walk', BODY.walk, 'walk'), legs = [];
  for (const [front, s] of [[1, 1], [1, -1], [0, 1], [0, -1]]) {   // leg 0, 1 = front; 2, 3 = hind
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(front ? 0.108 : -0.128, front ? 0.178 : 0.2, s * (front ? 0.03 : 0.029));
    hip.add(furry(colour((front ? BODY.frontUpper : BODY.hindUpper)(), c), down, m)); knee.position.set(...(front ? FRONT[1] : HIND[1]));
    knee.add(furry(colour((front ? BODY.frontLower : BODY.hindLower)(), c), down, m)); hip.add(knee); hip.userData = { knee, front }; w.add(hip); legs.push(hip);
  }
  const tail = new THREE.Group(); tail.position.set(-0.185, 0.218, 0); tail.add(furry(colour(BODY.tail(), c), () => [-0.4, 0.5, 0], m)); w.add(tail);
  return { nodes, heads, legs, tail, fur: m, blink: 2 + Math.random() * 4, twitch: 1 };
}
export function catDetail(cat, d) {   // fewer shells for a cat that is further away
  const n = d < 1.3 ? SHELLS : d < 2.4 ? 9 : d < 4.5 ? 5 : 3; if (cat.fur.shells.value === n) return;
  cat.fur.shells.value = n; for (const f of cat.fur.all) f.count = n;
}

// each frame: breathing, blinking, the head that follows you, and the bend in the legs
export function animateCat(cat, c, me, clock, dt) {
  const b = cat.nodes[c.shownName], h = cat.heads[c.shownName]; if (!b) return;
  const asleep = c.shownName === 'sleep', breath = Math.sin(clock * (asleep ? 1.7 : 2.6) + c.seed * 6);
  if (c.shownName !== 'walk') b.userData.body.scale.set(1, 1 + breath * (asleep ? 0.014 : 0.006), 1 + breath * (asleep ? 0.01 : 0.004));
  if (!asleep) {
    cat.blink -= dt; if (cat.blink < -0.16) cat.blink = 2.5 + Math.random() * 5;
    const shut = cat.blink < 0 || c.purrT > 0; for (const l of h.userData.lids) l.morphTargetInfluences[0] += ((shut ? 1 : 0.06) - l.morphTargetInfluences[0]) * (1 - Math.exp(-dt * 38));   // a petted cat closes its eyes
    cat.twitch -= dt; if (cat.twitch < 0) cat.twitch = 2 + Math.random() * 6; h.userData.ears.forEach((e, i) => { e.rotation.y = (i === Math.round(cat.twitch * 10) % 2 ? 1 : 0.2) * 0.22 * Math.sin(cat.twitch * 26) * step01(0.35, 0.1, cat.twitch); });
    const dx = me.x - c.x, dy = me.y - c.y, d = Math.hypot(dx, dy), r = h.userData.rest;
    let yaw = Math.atan2(dy, dx) - c.heading; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    const look = d < 4 && Math.abs(yaw) < 1.9 && c.shownName !== 'walk', k = 1 - Math.exp(-dt * 4);
    h.rotation.y += (r[1] + (look ? Math.max(-1.05, Math.min(1.05, yaw)) : 0.18 * Math.sin(clock * 0.35 + c.seed * 9)) - h.rotation.y) * k;
    h.rotation.z += (r[2] + (look ? Math.max(-0.2, Math.min(0.6, Math.atan2(1.5 - c.z - 0.35, d) * 0.8)) : 0) - h.rotation.z) * k;
  }
  if (c.shownName === 'walk') for (const l of cat.legs) {   // the knee folds while the leg swings forward
    const s = l.rotation.z; l.userData.knee.rotation.z = l.userData.front ? -0.1 - 0.9 * Math.max(0, (l.userData.was ?? s) < s ? 0.45 - Math.abs(s) : 0) : 0.75 * Math.max(0, (l.userData.was ?? s) < s ? 0.45 - Math.abs(s) : 0); l.userData.was = s;
  }
}
