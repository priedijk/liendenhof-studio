// The shapes of the furniture: materials, a small building kit and one function for each kind of piece. catalog.js names them.
//
// Plan coordinates: x east, y north, z up, in metres. In three.js that is (x, z, -y). Every piece has its front towards -y.
// finish() gives each vertex its own soft shade (less light between cushions, under a table top, in a shelf), because the
// furniture is not part of the baked light of the apartment.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { bone, ball, chain, mesh as blend } from './cats.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const tau = Math.PI * 2;

// ---------- textures, drawn here; each one repeats without a seam
function canvasTexture(w, h, draw, color = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const lattice = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y, px, py, s = 0) {   // value noise that repeats after px, py
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), q = (a, b) => lattice(((i + a) % px + px) % px, ((j + b) % py + py) % py, s);
  return mix(mix(q(0, 0), q(1, 0), u), mix(q(0, 1), q(1, 1), u), v);
}
function pixels(w, h, fn) {   // fn(u, v) gives a grey value, or [r, g, b, a], each 0..1
  return (g) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(x / w, y / h), k = (y * w + x) * 4, a = Array.isArray(c);
      d.data[k] = 255 * (a ? c[0] : c); d.data[k + 1] = 255 * (a ? c[1] : c); d.data[k + 2] = 255 * (a ? c[2] : c); d.data[k + 3] = a ? 255 * c[3] : 255;
    }
    g.putImageData(d, 0, 0);
  };
}
const grain = (u, v, s) => {   // oak: slow growth rings, fine fibres, short dark pores
  const ring = 0.5 + 0.5 * Math.sin(tau * (v * 11 + 1.5 * noise(u * 2, v * 4, 2, 4, s) + 0.5 * noise(u * 5, v * 9, 5, 9, s + 1)));
  const fibre = noise(u * 22, v * 190, 22, 190, s + 2), pore = smooth(0.8, 0.95, noise(u * 46, v * 250, 46, 250, s + 3));
  return 0.93 + 0.045 * ring * ring + 0.06 * (fibre - 0.5) - 0.09 * pore * (0.4 + 0.6 * ring);
};
const TEX = {
  wood: [[1.2, 0.5], () => canvasTexture(1024, 512, pixels(1024, 512, (u, v) => grain(u, v, 3)))],
  boards: [[1.2, 0.6], () => canvasTexture(1024, 512, pixels(1024, 512, (u, v) => {   // a glued top: five boards, each with its own grain
    const k = Math.floor(v * 5), e = v * 5 - k; return grain((u + lattice(k, 1, 5)) % 1, (v * 0.7 + lattice(k, 2, 5)) % 1, k) * (0.96 + 0.07 * lattice(k, 3, 5)) * (e < 0.012 ? 0.86 : 1); }))],
  weave: [[0.16, 0.16], () => canvasTexture(512, 512, pixels(512, 512, (u, v) => {   // linen: thick and thin threads over and under
    const a = u * 64, b = v * 64, over = (Math.floor(a) + Math.floor(b)) % 2, t = over ? a % 1 : b % 1, round = Math.sin(Math.PI * t);
    const slub = over ? noise(a, v * 5, 64, 5, 4) : noise(u * 5, b, 5, 64, 6); return 0.8 + 0.16 * round + 0.1 * (slub - 0.35); }))],
  leather: [[0.09, 0.09], () => canvasTexture(512, 512, pixels(512, 512, (u, v) => {   // the fold lines between small cells
    const n = 26, x = u * n, y = v * n; let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const p = Math.floor(x) + i, q = Math.floor(y) + j, m = (k) => ((k % n) + n) % n, d = Math.hypot(p + lattice(m(p), m(q), 1) - x, q + lattice(m(p), m(q), 2) - y);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return 0.35 + 0.6 * smooth(0, 0.28, b - a); }), false)],
  pile: [[0.5, 0.5], () => canvasTexture(512, 512, pixels(512, 512, (u, v) => {   // wool loops in soft rows
    const row = 0.5 + 0.5 * Math.sin(tau * (v * 28 + 0.25 * noise(u * 6, v * 6, 6, 6))); return 0.82 + 0.1 * row + 0.16 * (noise(u * 120, v * 120, 120, 120, 2) - 0.5) + 0.07 * noise(u * 4, v * 4, 4, 4, 7); }))],
  cord: [[1, 1], () => canvasTexture(512, 512, pixels(512, 512, (u, v) => {   // a seat of woven paper cord: four triangles that meet in the middle
    const x = Math.abs(u - 0.5), y = Math.abs(v - 0.5), t = (x > y ? v : u) * 46, edge = smooth(0, 0.02, Math.abs(x - y)); return (0.62 + 0.36 * Math.sin(Math.PI * (t % 1))) * (0.8 + 0.2 * edge) * (0.94 + 0.08 * noise(u * 60, v * 60, 60, 60)); }))],
  rope: [[0.07, 0.07], () => canvasTexture(256, 256, pixels(256, 256, (u, v) => {   // sisal rope, wound round a post: eight turns, each with twisted strands
    const t = u * 8 + v, turn = Math.sin(Math.PI * (t % 1)), strand = 0.5 + 0.5 * Math.sin(tau * (v * 14 + (t % 1))); return Math.min(1, (0.8 + 0.2 * turn ** 0.6) * (0.92 + 0.1 * strand) * (0.95 + 0.1 * noise(u * 40, v * 40, 40, 40, 5))); }))],
  bamboo: [[0.21, 0.21], () => canvasTexture(512, 512, pixels(512, 512, (u, v) => {   // flat strips on the two diagonals, with small open diamonds
    const n = 9, a = (u + v) * n, b = (u - v + 1) * n, p = a % 1, q = b % 1, w = 0.6, A = p < w, B = q < w; if (!A && !B) return [0.85, 0.72, 0.52, 0];
    const top = A && (!B || (Math.floor(a) + Math.floor(b)) % 2), t = (top ? p : q) / w, k = (0.8 + 0.2 * Math.sin(Math.PI * t)) * (0.86 + 0.22 * lattice(top ? Math.floor(a) % n : Math.floor(b) % n, top ? 1 : 2, 3)) * (A && B ? 1 : 0.95);
    return [0.97 * k, 0.86 * k, 0.68 * k, 1]; }))],
};
const made = {};
const COLOURLESS = new Set(['leather']);
const tex = (k) => made[k] ||= picture(k);
export const drawn = () => Object.fromEntries(Object.keys(TEX).map((k) => [k, TEX[k][1]().image]));   // for tools/make-stock.mjs
function picture(k) {   // the ready picture from stock/; when it is not there, the page draws it
  const t = new THREE.TextureLoader().load(`stock/${k}.webp`, undefined, undefined, () => { t.image = TEX[k][1]().image; t.needsUpdate = true; });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!COLOURLESS.has(k)) t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- materials
export const std = (o) => new THREE.MeshStandardMaterial({ envMapIntensity: 0.62, ...o });
const cloth = (hex, k, o = {}) => std({ color: hex, roughness: 0.95, map: tex(k), bumpMap: tex(k), bumpScale: 0.6, userData: { size: TEX[k][0] }, ...o });
export const fabric = (hex) => cloth(hex, 'weave');
export const leather = (hex) => std({ color: hex, roughness: 0.82, envMapIntensity: 0.52, bumpMap: tex('leather'), bumpScale: 0.3, userData: { size: TEX.leather[0] } });
export const wood = (hex, boards = false) => { const k = boards ? 'boards' : 'wood'; return std({ color: hex, roughness: 0.6, map: tex(k), userData: { size: TEX[k][0] } }); };
const metal = (hex = '#26262a') => std({ color: hex, roughness: 0.42, metalness: 0.55 });
export const plain = (hex, roughness = 0.8) => std({ color: hex, roughness });
const glow = (hex, day, evening, o = {}) => std({ color: hex, roughness: 0.9, emissive: '#ffb566', emissiveIntensity: day, side: THREE.DoubleSide, userData: { glow: [day, evening] }, ...o });
export const shift = (hex, l, s = 0) => `#${new THREE.Color(hex).offsetHSL(0, s, l).getHexString()}`;

// ---------- geometry
// separate triangles, with UVs in metres from the side that each triangle faces; the grain runs along the axis `along`
function dress(geo, size, along, crease = 0) {
  const g = crease ? toCreasedNormals(geo, crease) : geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array, uv = new Float32Array((p.length / 3) * 2);
  const [su, sv] = Array.isArray(size) ? size : [size, size], ou = rnd(), ov = rnd();
  for (let t = 0; t < p.length; t += 9) {
    const f = [0, 1, 2].map((k) => Math.abs(n[t + k] + n[t + 3 + k] + n[t + 6 + k])), top = f.indexOf(Math.max(...f)), flat = [0, 1, 2].filter((k) => k !== top);
    if (flat[1] === along) flat.reverse();
    for (let k = 0; k < 3; k++) { uv[((t / 3) + k) * 2] = p[t + k * 3 + flat[0]] / su + ou; uv[((t / 3) + k) * 2 + 1] = p[t + k * 3 + flat[1]] / sv + ov; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (g !== geo) geo.dispose(); return g;
}
// A box with round edges. puff = how far each pair of sides swells, like the filling of a cushion; folds = the depth of soft creases
function softBox(w, h, d, r, { puff = null, folds = 0, step = 0.09, fine = true } = {}) {
  const half = [w / 2, h / 2, d / 2]; r = Math.min(r, ...half.map((a) => a * 0.98));
  const k = !fine ? 0 : r > 0.012 ? 4 : 1, list = half.map((a) => {
    const out = [], i0 = a - (k ? r : 0), n = fine ? Math.max(1, Math.min(puff ? 12 : 16, Math.ceil((2 * i0) / step))) : 1;
    for (let i = 0; i < k; i++) out.push(-i0 - r * Math.tan((Math.PI / 4) * ((k - i) / k)));
    for (let i = 0; i <= n; i++) out.push(-i0 + (2 * i0 * i) / n);
    for (let i = 1; i <= k; i++) out.push(i0 + r * Math.tan((Math.PI / 4) * (i / k)));
    return out;
  });
  const g = new THREE.BoxGeometry(1, 1, 1, ...list.map((l) => l.length - 1)), p = g.attributes.position, n = g.attributes.normal, v = [0, 0, 0], q = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
    for (let a = 0; a < 3; a++) { v[a] = list[a][Math.round((v[a] + 0.5) * (list[a].length - 1))]; q[a] = k ? clamp(v[a], -(half[a] - r), half[a] - r) : v[a]; }
    if (k) { const e = v.map((c, a) => c - q[a]), l = Math.hypot(...e) || 1; for (let a = 0; a < 3; a++) v[a] = q[a] + (e[a] / l) * r; n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
    if (puff) {
      const t = v.map((c, a) => clamp(c / half[a], -1, 1)), bow = (a) => 1 - Math.abs(t[a]) ** 2.6, o = [...v];
      for (let a = 0; a < 3; a++) v[a] += puff[a] * t[a] * bow((a + 1) % 3) * bow((a + 2) % 3);
      if (folds) v[1] += folds * Math.sin(o[0] * 23 + 3 * Math.sin(o[2] * 9)) * Math.sin(o[2] * 17 + o[0] * 5) * (t[1] > 0 ? 1 : 0);
    }
    p.setXYZ(i, ...v);
  }
  g.userData.bent = !!puff; return g;
}
const VOX = 0.03, DIRS = [];
for (let i = 0; i < 26; i++) { const y = 1 - (2 * (i + 0.5)) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996; DIRS.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
const MARCH = [0.03, 0.07, 0.12, 0.19, 0.28, 0.4];

export class Build {   // collects meshes and the solid parts [x0, y0, x1, y1, z0, z1, blocksCats]
  constructor() { this.group = new THREE.Group(); this.parts = []; this.size = null; this.lamp = null; this.up = false; this.top = false; this.wall = false; this.perch = []; }
  mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, z, -y); this.group.add(m); return m; }
  solid(x0, y0, z0, x1, y1, z1) { this.parts.push([x0, y0, x1, y1, z0, z1, z0 < 0.3 ? 1 : 0]); }
  box(x0, y0, z0, x1, y1, z1, mat, { r = 0.004, solid = true, puff = null, folds = 0, along = null, fine = true } = {}) {
    const w = x1 - x0, d = y1 - y0, h = z1 - z0, geo = softBox(w, h, d, r, { puff: puff && [puff[0], puff[2], puff[1]], folds, fine });   // puff in plan order
    const axis = along == null ? (w >= d && w >= h ? 0 : d >= h ? 2 : 1) : { x: 0, y: 2, z: 1 }[along];
    if (solid) this.solid(x0, y0, z0, x1, y1, z1);
    return this.mesh(dress(geo, mat.userData.size || 1, axis, puff ? 1.0 : 0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }
  lathe(profile, mat, x = 0, y = 0, { solid = true, seg = 56, flutes = 0, deep = 0.006, along = 1, crease = 0.6 } = {}) {   // profile: [radius, z] from the bottom to the top
    if (crease >= 1) {   // a soft shape: a smooth line through the points of the profile
      const c = new THREE.SplineCurve(profile.map(([r, z]) => new THREE.Vector2(r, z))); profile = c.getPoints(profile.length * 4).map((q) => [Math.max(0, q.x), q.y]);
    }
    const n = flutes ? flutes * 6 : seg, geo = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 0.0001), z)), n), p = geo.attributes.position;
    if (flutes) for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), R = Math.hypot(X, Z), k = R > deep * 4 ? 1 - (deep / R) * (1 - Math.abs(Math.sin((Math.atan2(Z, X) * flutes) / 2)) ** 0.7) : 1; p.setX(i, X * k); p.setZ(i, Z * k); }
    const R = Math.max(...profile.map((q) => q[0])), zs = profile.map((q) => q[1]);
    if (solid) for (const [i, j] of R > 0.3 ? [[1, 0.3], [0.3, 1], [0.74, 0.74]] : [[0.9, 0.9]]) this.solid(x - R * i, y - R * j, Math.min(...zs), x + R * i, y + R * j, Math.max(...zs));   // a circle as a few rectangles
    return this.mesh(dress(geo, mat.userData.size || 1, along, flutes ? 1.3 : crease), mat, x, y);
  }
  cyl(x, y, z0, z1, r, mat, { top = r, solid = true, open = false } = {}) {
    if (!open) { const e = Math.min(0.004, (z1 - z0) / 4, r / 3); return this.lathe([[0, z0], [r - e, z0], [r, z0 + e], [top, z1 - e], [top - e, z1], [0, z1]], mat, x, y, { solid, seg: r < 0.05 ? 18 : 48 }); }
    if (solid) this.solid(x - r * 0.9, y - r * 0.9, z0, x + r * 0.9, y + r * 0.9, z1);
    return this.mesh(new THREE.CylinderGeometry(top, r, z1 - z0, 48, 6, true), mat, x, y, (z0 + z1) / 2);
  }
  bar(points, r, mat, { seg = 0, flat = 1, closed = false, round = 12, tension = 0.5 } = {}) {   // a bent bar through [x, y, z]; r = a radius or r(t)
    const c = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, z, -y)), closed, 'catmullrom', tension), n = seg || Math.max(2, (points.length - 1) * 7);
    const g = new THREE.TubeGeometry(c, n, 1, round, closed), p = g.attributes.position, o = new THREE.Vector3(), f = typeof r === 'function' ? r : () => r;
    for (let i = 0; i <= n; i++) { c.getPointAt(closed && i === n ? 0 : i / n, o); const R = f(i / n); for (let k = 0; k <= round; k++) { const q = i * (round + 1) + k; p.setXYZ(q, o.x + (p.getX(q) - o.x) * R, o.y + (p.getY(q) - o.y) * R * flat, o.z + (p.getZ(q) - o.z) * R); } }
    g.computeVertexNormals();
    if (!closed) for (const t of [0, 1]) { const R = f(t); c.getPointAt(t, o); this.mesh(new THREE.SphereGeometry(R, 10, 8), mat, o.x, -o.z, o.y).scale.y = flat; }
    return this.mesh(g, mat);
  }
  rod(a, b, r, mat) { return this.bar([a, b], r, mat, { seg: Math.min(12, Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.1))) }); }
  legs(w, d, h, r, mat, inset = 0.05) {
    for (const x of [-w / 2 + inset, w / 2 - inset]) for (const y of [-d / 2 + inset, d / 2 - inset]) this.box(x - r, y - r, 0, x + r, y + r, h, mat, { along: 'z' });
  }
  ribs(x0, x1, z0, z1, y, mat, { pitch = 0.024, deep = 0.009 } = {}) {   // a front of half-round slats, towards -y
    const n = Math.max(1, Math.round((x1 - x0) / pitch)), S = 6, pos = [], idx = [], rows = Math.max(1, Math.ceil((z1 - z0) / 0.09));
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n * S; i++) { const u = ((i % S) / S) * 2 - 1; pos.push(mix(x0, x1, i / (n * S)), mix(z0, z1, j / rows), 0.0015 - y + deep * (i % S ? Math.sqrt(1 - u * u) : 0)); }
    const W = n * S + 1; for (let j = 0; j < rows; j++) for (let i = 0; i < n * S; i++) { const a = j * W + i; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return this.mesh(dress(g, mat.userData.size || 1, 1), mat);
  }
  loft(rings, mat, paint = null) {   // a closed skin through rings of [x, y, z] with equal counts; paint(i, k) gives the colour of a point
    const n = rings[0].length, pos = [], idx = [], col = [], mid = (r) => r.reduce((a, p) => a.map((v, k) => v + p[k] / n), [0, 0, 0]);
    const all = [rings[0].map(() => mid(rings[0])), ...rings, rings[0].map(() => mid(rings[rings.length - 1]))];
    all.forEach((r, i) => r.forEach((p, k) => { pos.push(p[0], p[2], -p[1]); if (paint) col.push(...new THREE.Color(paint(clamp(i - 1, 0, rings.length - 1), k)).toArray()); }));
    for (let i = 0; i < all.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (paint) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); return this.mesh(dress(g, mat.userData.size || 1, 0, 0.9), mat);
  }
  finish() { this.shade(); this.join(); }
  join() {   // the parts of one material become one mesh: one draw command in place of many
    const sets = new Map(), look = (m) => [m.type, m.name, m.color?.getHex(), m.roughness, m.metalness, m.map?.uuid, m.bumpMap?.uuid, m.bumpScale, m.emissive?.getHex(), m.emissiveMap?.uuid, m.emissiveIntensity, m.envMapIntensity, m.side, m.vertexColors, m.alphaTest, m.clearcoat, JSON.stringify(m.userData)].join();
    this.group.updateMatrixWorld(true); const back = this.group.matrixWorld.clone().invert(), seams = [];
    this.group.traverse((o) => { if (o.isMesh && o.parent.isMesh) seams.push(o); }); for (const o of seams) this.group.attach(o);   // the seam of a cushion hangs on its cushion: loose, both can join
    this.group.traverse((o) => { if (o.isMesh && !o.name && !o.isInstancedMesh && !o.children.length && !Array.isArray(o.material) && !o.material.transparent && !o.renderOrder && !o.geometry.morphAttributes.position && o.visible) { const k = look(o.material) + (o.geometry.attributes.color ? 'c' : ''); sets.has(k) ? sets.get(k).push(o) : sets.set(k, [o]); } });
    const M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const list of sets.values()) {
      if (list.length < 2) continue; const total = list.reduce((a, o) => a + o.geometry.attributes.position.count, 0), out = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3), uv: new Float32Array(total * 2) }, idx = []; let at = 0;
      if (list[0].geometry.attributes.color) out.color = new Float32Array(total * 3);
      for (const o of list) {
        const a = o.geometry.attributes, n = a.position.count, ix = o.geometry.index, m = ix ? ix.count : n; M.multiplyMatrices(back, o.matrixWorld); N.getNormalMatrix(M); const turned = M.determinant() < 0;
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M).toArray(out.position, (at + i) * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize().toArray(out.normal, (at + i) * 3); if (a.uv) { out.uv[(at + i) * 2] = a.uv.getX(i); out.uv[(at + i) * 2 + 1] = a.uv.getY(i); } if (out.color) v.fromBufferAttribute(a.color, i).toArray(out.color, (at + i) * 3); }
        for (let i = 0; i < m; i += 3) { const t = [0, 1, 2].map((k) => at + (ix ? ix.getX(i + k) : i + k)); if (turned) t.reverse(); idx.push(...t); }
        at += n; o.removeFromParent(); o.geometry.dispose();
      }
      const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(out)) g.setAttribute(k, new THREE.BufferAttribute(a, k === 'uv' ? 2 : 3)); g.setIndex(idx); this.group.add(new THREE.Mesh(g, list[0].material));
    }
  }
  shade() {   // the soft shade; a coarse grid of filled cells tells what stands in front of each point
    const g = this.group, list = [], cells = new Set(), key = (x, y, z) => (Math.floor(x / VOX) + 512) * 1048576 + (Math.floor(y / VOX) + 64) * 1024 + Math.floor(z / VOX) + 512;
    g.updateMatrixWorld(true); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), N = new THREE.Matrix3();
    g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) list.push(o); });
    for (const o of list) {
      if (o.material.side === THREE.DoubleSide || o.material.transparent) continue;
      const p = o.geometry.attributes.position, ix = o.geometry.index, count = ix ? ix.count : p.count, q = (i) => (ix ? ix.getX(i) : i);
      for (let i = 0; i < count; i += 3) {
        a.fromBufferAttribute(p, q(i)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, q(i + 1)).applyMatrix4(o.matrixWorld).sub(a); c.fromBufferAttribute(p, q(i + 2)).applyMatrix4(o.matrixWorld).sub(a);
        const s = Math.max(1, Math.ceil(Math.max(b.length(), c.length()) / (VOX * 0.8)));
        for (let j = 0; j <= s; j++) for (let k = 0; k <= s - j; k++) cells.add(key(a.x + (b.x * j + c.x * k) / s, a.y + (b.y * j + c.y * k) / s, a.z + (b.z * j + c.z * k) / s));
      }
    }
    for (const o of list) {
      if (o.material.userData.glow || o.material.userData.leafy) continue;
      const p = o.geometry.attributes.position, nn = o.geometry.attributes.normal, old = o.geometry.attributes.color, col = new Float32Array(p.count * 3), seen = new Map(), tint = o.material.map && !o.material.userData.even ? 0.97 + 0.06 * rnd() : 1; N.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        a.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(nn, i).applyMatrix3(N).normalize();
        const id = Math.round(a.x * 250) * 4e9 + Math.round(a.y * 250) * 2e6 + Math.round(a.z * 250) * 900 + Math.round(n.x * 3 + 3) * 64 + Math.round(n.y * 3 + 3) * 8 + Math.round(n.z * 3 + 3); let s = seen.get(id);
        if (s === undefined) {
          let sum = 0, all = 0;
          for (const d of DIRS) {
            const w = n.x * d[0] + n.y * d[1] + n.z * d[2]; if (w < 0.15) continue; all += w;
            for (const t of MARCH) {
              const x = a.x + n.x * VOX * 1.3 + d[0] * t, y = a.y + n.y * VOX * 1.3 + d[1] * t, z = a.z + n.z * VOX * 1.3 + d[2] * t;
              if (y < 0) { sum += w * 0.4 * (1 - t / 0.6); break; }
              if (cells.has(key(x, y, z))) { sum += w * (1 - t / 0.55); break; }
            }
          }
          s = (1 - 0.8 * (sum / (all || 1))) ** 1.25 * (n.y < -0.5 ? 0.75 : 1); seen.set(id, s);
        }
        for (let k = 0; k < 3; k++) col[i * 3 + k] = (old ? old.getComponent(i, k) : 1) * s * tint;
      }
      o.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.material.vertexColors = true;
    }
    return this;
  }
}

// ---------- small things
function cushion(b, x, y, z, hex, turn, { w = 0.46, h = w, t = 0.085, lean = -0.3 } = {}) {   // a loose cushion that leans on the back; z = its lower edge
  const g = new THREE.SphereGeometry(1, 34, 24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {   // a ball pressed into a square pillow
    const u = p.getX(i), v = p.getY(i), q = p.getZ(i), k = Math.pow(u ** 4 + v ** 4, 0.25) || 1, e = Math.hypot(u, v) / k;
    p.setXYZ(i, (u * e * w) / 2, (v * e * h) / 2, Math.sign(q) * Math.abs(q) ** 0.8 * t);
  }
  g.computeVertexNormals(); const f = fabric(hex), m = b.mesh(dress(g, f.userData.size, 0), f, x, y, z + (h / 2) * Math.cos(lean) - 0.01); m.rotation.set(lean, turn, 0, 'YXZ'); return m;
}
function piping(m, w, h, d, r, mat, side = 'top') {   // the round seam of a cushion; m = the cushion that it belongs to
  if (side === 'front') [h, d] = [d, h];
  const e = r * 0.29, pts = [], X = w / 2 - e, Z = d / 2 - e, Y = h / 2 - e, c = r * 0.9;
  for (const [a, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const l = [[a * X, q * (Z - c)], [a * (X - c), q * Z]]; pts.push(...(a * q > 0 ? l : l.reverse())); }
  const three = pts.map(([x, z]) => (side === 'top' ? new THREE.Vector3(x, Y, z) : new THREE.Vector3(x, z, Y)));
  const curve = new THREE.CatmullRomCurve3(three, true, 'catmullrom', 0.12); m.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.0045, 6, true), mat));
}
const BOOKS = ['#8c8a72', '#b7a58a', '#e2dacb', '#4a5566', '#6d6f5c', '#c4ae8c', '#33343a', '#a56a4c', '#d8cfc0'];
function books(b, x0, x1, y, z, depth = 0.17, tall = 0.24) {   // a row that stands on z, with the backs towards -y
  let x = x0; const mats = BOOKS.map((c) => plain(c, 0.75));
  while (x < x1) { const w = 0.016 + rnd() * 0.026, h = tall * (0.76 + rnd() * 0.24), d = depth * (0.82 + rnd() * 0.18); if (x + w > x1) break; b.box(x, y, z, x + w, y + d, z + h, mats[Math.floor(rnd() * mats.length)], { r: 0.002, solid: false }); x += w + 0.0015; }
}
function stack(b, x, y, z, n = 3) { for (let i = 0; i < n; i++) { const w = 0.23 - i * 0.02, d = 0.165 - i * 0.012, h = 0.018 + rnd() * 0.014, m = b.box(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + h, plain(BOOKS[(i * 4 + 2) % 9], 0.75), { r: 0.002, solid: false }); m.rotation.y = rnd() * 0.3 - 0.15; z += h; } return z; }
const ceramic = (hex) => std({ color: hex, roughness: 0.7 });
const VASES = { tall: [[0.035, 0], [0.055, 0.02], [0.07, 0.09], [0.06, 0.17], [0.03, 0.225], [0.026, 0.25], [0.032, 0.262], [0.026, 0.26], [0.02, 0.22]], round: [[0.045, 0], [0.08, 0.025], [0.098, 0.075], [0.082, 0.125], [0.04, 0.15], [0.036, 0.163], [0.042, 0.17], [0.034, 0.168], [0.028, 0.14]], low: [[0.05, 0], [0.09, 0.012], [0.125, 0.045], [0.135, 0.062], [0.128, 0.06], [0.1, 0.03], [0, 0.018]] };
const vase = (b, kind, hex, x, y, z, k = 1) => b.lathe(VASES[kind].map(([r, h]) => [r * k, z + h * k]), ceramic(hex), x, y, { solid: false, seg: 40, crease: 1.2 });
function twigs(b, x, y, z, n = 5, l = 0.45) {   // dry branches with small buds
  const bark = plain('#7a6550'), bud = plain('#b59b78');
  for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.6, s = 0.3 + 0.35 * rnd(), p = [0, 0.35, 0.7, 1].map((t) => [x + Math.cos(a) * s * l * t * t * 0.8, y + Math.sin(a) * s * l * t * t * 0.5, z + l * t * (0.8 + 0.25 * rnd())]); b.bar(p, (t) => 0.0026 - 0.0015 * t, bark, { round: 5 });
    for (let k = 1; k < 6; k++) { const t = 0.35 + k * 0.12, q = p[Math.min(3, Math.floor(t * 3))], r = p[Math.min(3, Math.floor(t * 3) + 1)], f = (t * 3) % 1, m = b.mesh(new THREE.SphereGeometry(0.0075, 8, 6), bud, ...[0, 1, 2].map((e) => mix(q[e], r[e], f) + (rnd() - 0.5) * 0.02)); m.scale.y = 1.6; } }
}

function strip(b, mat, path, [ya, yb], { amp = 0.007, fringe = '' } = {}) {   // a cloth that follows a line of [x, z], between the depths ya and yb
  const c = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, z, 0)), false, 'catmullrom', 0.4), N = 56, M = 22, pos = [], idx = [], o = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    c.getPointAt(i / N, o); c.getTangentAt(i / N, t); const free = smooth(0.62, 1, i / N);
    for (let j = 0; j <= M; j++) {
      const v = j / M, y = mix(ya, yb, v) + 0.012 * Math.sin(i * 0.21 + 1) * (v - 0.5) * 2, w = amp * (Math.sin(v * 19 + i * 0.09) * (0.35 + 1.5 * free) + 0.5 * Math.sin(v * 8 - i * 0.16)) + 0.004 + amp * 1.6 * free;
      pos.push(o.x - t.y * w, o.y + t.x * w, -y);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mat.side = THREE.DoubleSide; b.mesh(dress(g, mat.userData.size, 0, 1.2), mat);
  if (fringe) { const q = N * (M + 1) * 3, f = plain(shift(fringe, -0.03), 1); for (let k = 0; k <= 34; k++) { const j = Math.min(M - 1, Math.floor((k / 34) * M)), e = (k / 34) * M - j, a = q + j * 3, P = [0, 1, 2].map((n) => mix(pos[a + n], pos[a + 3 + n], e)); b.bar([[P[0], -P[2], P[1] + 0.004], [P[0] + 0.002, -P[2] + (rnd() - 0.5) * 0.008, P[1] - 0.045]], 0.0016, f, { seg: 1, round: 4 }); } }
}

// ---------- sofas and armchairs
export function sofa(b, hex, { w, d = 0.94, arm = 0.17, seats = 3, chaise = '', long = 1.6, skin = 'fabric', pillows = null, foot = '#7b5a3d', plaid = '' }) {
  const f = skin === 'leather' ? leather(hex) : fabric(hex), leg = wood(foot), x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, back = 0.19, lea = skin === 'leather';
  b.box(x0 + 0.01, y0 + 0.02, 0.15, x1 - 0.01, y1 - 0.01, 0.31, f, { r: 0.025 });
  b.box(x0 + 0.02, y1 - back, 0.28, x1 - 0.02, y1, 0.76, f, { r: 0.055, puff: [0, 0.01, 0.006] });
  for (const [a, c, side] of [[x0, x0 + arm, 'left'], [x1 - arm, x1, 'right']]) {
    const y = chaise === side ? y0 + 0.1 : y0, m = b.box(a, y, 0.16, c, y1 - 0.02, 0.61, f, { r: 0.06, puff: [0.012, 0.006, 0.01] }); if (lea) piping(m, arm, 0.45, y1 - 0.02 - y, 0.06, f, 'front');
  }
  const inner = (w - 2 * arm) / seats;
  for (let i = 0; i < seats; i++) {
    const a = x0 + arm + i * inner, sw = inner - 0.008, sd = d - back - 0.0;
    const s = b.box(a + 0.004, y0 - 0.005, 0.3, a + inner - 0.004, y1 - back - 0.005, 0.455, f, { r: 0.045, puff: [0.002, 0.012, 0.022], folds: lea ? 0.0022 : 0.0012 }); piping(s, sw, 0.155, sd, 0.045, f);
    const c = b.box(a + 0.012, y1 - back - 0.17, 0.44, a + inner - 0.012, y1 - back + 0.01, 0.85, f, { r: 0.07, puff: [0.004, 0.03, 0.012] }); c.rotation.x = -0.17; piping(c, inner - 0.024, 0.41, 0.18, 0.07, f, 'front');
  }
  if (chaise) {
    const a = chaise === 'left' ? x0 : x1 - arm - inner, c = a + arm + inner, e = y1 - long;
    b.box(a + 0.01, e + 0.01, 0.15, c - 0.01, y0 + 0.04, 0.31, f, { r: 0.025 });
    const s = b.box(a + 0.005, e, 0.3, c - 0.005, y0 + 0.01, 0.455, f, { r: 0.045, puff: [0.004, 0.01, 0.02] }); piping(s, c - a - 0.01, 0.155, y0 + 0.01 - e, 0.045, f);
    for (const x of [a + 0.08, c - 0.08]) b.cyl(x, e + 0.08, 0, 0.16, 0.014, leg, { top: 0.021 });
  }
  for (const x of [x0 + 0.09, x1 - 0.09]) for (const y of [y0 + 0.1, y1 - 0.09]) b.cyl(x, y, 0, 0.16, 0.014, leg, { top: 0.021 });
  if (plaid) {   // a wool throw over the arm: from the seat, over the top, down the outside
    const a = x1 - arm, top = 0.628, path = [[a - 0.17, 0.482], [a - 0.1, 0.486], [a - 0.05, 0.492], [a - 0.018, 0.53], [a + 0.004, 0.6], [a + 0.05, top], [a + arm / 2, top + 0.006], [x1 - 0.05, top], [x1 + 0.012, 0.6], [x1 + 0.026, 0.5], [x1 + 0.026, 0.38], [x1 + 0.03, 0.27]];
    strip(b, cloth(plaid, 'pile', { bumpScale: 1 }), path, [y0 + 0.13, y0 + 0.6], { fringe: plaid });
  }
  if (w > 1.2) {
    const l = new THREE.Color(hex).getHSL({}).l, [p, q] = pillows || [shift(hex, l > 0.5 ? -0.12 : 0.18, -0.04), shift(hex, l > 0.5 ? -0.12 : 0.18, -0.04)], y = y1 - back - 0.25;
    cushion(b, x0 + arm + 0.23, y, 0.46, p, 0.32); if (pillows?.[2]) cushion(b, x0 + arm + 0.44, y - 0.1, 0.46, pillows[2], 0.12, { w: 0.46, h: 0.3, lean: -0.42 }); cushion(b, x1 - arm - 0.24, y, 0.46, q, -0.28);
  }
}
export function woodSofa(b, hex, { w, d = 0.82, seats = 2, timber = '#6b4832' }) {   // loose cushions in an open wooden frame
  const f = fabric(hex), m = wood(timber), x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, k = 0.026;
  for (const x of [x0 + k, x1 - k]) {
    b.bar([[x, y0 + 0.05, 0], [x, y0 + 0.055, 0.3], [x, y0 + 0.05, 0.57]], (t) => 0.014 + 0.007 * t, m); b.bar([[x, y1 - 0.02, 0], [x, y1 - 0.1, 0.28], [x, y1 - 0.06, 0.57]], (t) => 0.014 + 0.007 * t, m);
    b.bar([[x, y0 - 0.005, 0.578], [x, y0 + 0.2, 0.59], [x, y1 - 0.25, 0.585], [x, y1 - 0.02, 0.565]], (t) => 0.027 - 0.008 * t, m, { flat: 0.6 }); b.rod([x, y0 + 0.06, 0.26], [x, y1 - 0.1, 0.24], 0.013, m);
    b.solid(x - k, y0, 0, x + k, y1, 0.6);
  }
  b.box(x0 + 0.04, y0 + 0.035, 0.23, x1 - 0.04, y0 + 0.065, 0.3, m, { r: 0.01 }); b.box(x0 + 0.04, y1 - 0.13, 0.22, x1 - 0.04, y1 - 0.1, 0.29, m, { r: 0.01 });
  for (const z of [0.46, 0.72]) b.bar([[x0 + k, y1 - 0.09 + (z - 0.5) * 0.28, z], [0, y1 - 0.06 + (z - 0.5) * 0.28, z], [x1 - k, y1 - 0.09 + (z - 0.5) * 0.28, z]], 0.014, m);
  const each = (w - 0.12) / seats;
  for (let i = 0; i < seats; i++) {
    const a = x0 + 0.06 + i * each, s = b.box(a + 0.003, y0 - 0.005, 0.29, a + each - 0.003, y1 - 0.2, 0.43, f, { r: 0.045, puff: [0.002, 0.01, 0.022] }); piping(s, each - 0.006, 0.14, d - 0.195, 0.045, f);
    const c = b.box(a + 0.008, y1 - 0.27, 0.41, a + each - 0.008, y1 - 0.12, 0.84, f, { r: 0.055, puff: [0.003, 0.025, 0.01] }); c.rotation.x = -0.2; piping(c, each - 0.016, 0.43, 0.15, 0.055, f, 'front');
  }
}
export function loungeCorner(b, hex, { a = 2.1, c = 1.45, d = 0.7, right = false, timber = '#9b6a43' } = {}) {   // a low L of acacia boxes with loose cushions; the corner is at the back left (or right)
  const f = fabric(hex), m = wood(timber), o = right ? -1 : 1, x0 = -a / 2, x1 = a / 2, y1 = c / 2, y0 = -c / 2, Y = y1 - d, X = x0 + d, s = 0.3, back = 0.17;
  const bx = (p, q, z0, r, t, z1, mat, opt) => (right ? b.box(-r, q, z0, -p, t, z1, mat, opt) : b.box(p, q, z0, r, t, z1, mat, opt));   // drawn for the left corner, mirrored for the right
  for (const [p, q, r, t] of [[x0, Y, x1, y1], [x0, y0, X, Y]]) {   // the frames: slats on a dark gap, like NÄMMARÖ
    bx(p + 0.01, q + 0.01, 0.015, r - 0.01, t - 0.01, s - 0.03, plain('#3a2c22', 0.9), { solid: false });
    for (let z = 0.03; z < s - 0.02; z += 0.054) bx(p, q, z, r, t, z + 0.044, m, { r: 0.006, solid: false });
    if (right) b.solid(-r, q, 0, -p, t, s); else b.solid(p, q, 0, r, t, s);
  }
  const seat = (p, q, r, t) => { const k = bx(p + 0.004, q + 0.004, s, r - 0.004, t - 0.004, s + 0.12, f, { r: 0.04, puff: [0.003, 0.008, 0.02] }); piping(k, r - p - 0.008, 0.12, t - q - 0.008, 0.04, f); };
  const n = Math.max(1, Math.round((a - d) / 0.75)), e = (a - d) / n;
  seat(x0 + back, Y, X, y1 - back); for (let i = 0; i < n; i++) seat(X + i * e, Y, X + (i + 1) * e, y1 - back);   // the corner seat sits inside both backs
  const k = Math.max(1, Math.round((Y - y0) / 0.75)), g = (Y - y0) / k; for (let i = 0; i < k; i++) seat(x0 + back, y0 + i * g, X, y0 + (i + 1) * g);
  for (let i = 0; i <= n; i++) { const p = i ? X + (i - 1) * e : x0 + back, r = i ? p + e : X, q = bx(p + 0.01, y1 - back - 0.02, s + 0.1, r - 0.01, y1 - 0.01, s + 0.56, f, { r: 0.06, puff: [0.004, 0.03, 0.012] }); q.rotation.x = -0.12; }
  for (let i = 0; i <= k; i++) { const q0 = y0 + i * g, q1 = i < k ? q0 + g : y1 - back - 0.02, q = bx(x0 + 0.01, q0 + 0.01, s + 0.1, x0 + back + 0.02, q1 - 0.01, s + 0.56, f, { r: 0.06, puff: [0.03, 0.004, 0.012] }); q.rotation.z = 0.12 * o; }   // the side backs run on round the corner
  cushion(b, o * (x0 + d - 0.12), y1 - back - 0.16, s + 0.12, '#929c83', 0.6 * o, { w: 0.42 }); cushion(b, o * (x0 + d + 0.42), y1 - back - 0.14, s + 0.12, '#a9634a', 0.15 * o, { w: 0.4 });
  b.perch.push([o * (x1 - 0.4), Y + 0.3, s + 0.12, -90, ['sleep', 'sit']]);
}
export function pouf(b, hex) { b.lathe([[0, 0], [0.2, 0], [0.24, 0.03], [0.262, 0.12], [0.265, 0.2], [0.262, 0.29], [0.235, 0.375], [0.19, 0.4], [0, 0.415]], fabric(hex), 0, 0, { crease: 1.5 }); }

// ---------- tables
const disc = (r, z0, z1, under = 0.04) => [[0, z0], [r - under, z0], [r - 0.004, z1 - 0.013], [r, z1 - 0.008], [r - 0.002, z1 - 0.003], [r - 0.008, z1], [0, z1]];   // a top with a light, slanted edge
export function tableRound(b, hex, { d, h, thick = 0.032, foot = 'column', x = 0, y = 0, top = hex, decor = '' }) {
  const m = wood(hex), r = d / 2, big = d > 1, t = top === hex ? wood(hex, big) : ceramic(top);
  b.lathe(disc(r, h - thick, h, big ? 0.06 : 0.03), t, x, y, { seg: 96, along: 0, crease: 0.5 });
  if (foot === 'column') {   // a ribbed oak column on a round plate
    const c = big ? 0.2 : r * 0.42, p = big ? 0.31 : r * 0.72;
    b.lathe([[c * 1.06, 0.03], [c, 0.08], [c * 0.97, h * 0.5], [c, h - thick - 0.02], [c, h - thick]], m, x, y, { flutes: Math.round(c * 150), deep: 0.007 });
    b.lathe([[0, 0], [p - 0.004, 0], [p, 0.005], [p, 0.02], [p - 0.008, 0.03], [0, 0.032]], m, x, y, { seg: 72, along: 0 }); if (big) b.lathe([[0, h - thick - 0.02], [0.34, h - thick - 0.02], [0.36, h - thick], [0, h - thick]], m, x, y, { along: 0 });
  } else if (foot === 'pedestal') { b.lathe([[r * 0.5, 0], [r * 0.5, 0.012], [r * 0.2, 0.03], [0.032, 0.09], [0.028, h * 0.5], [0.032, h - thick - 0.05], [0.09, h - thick]], metal(), x, y, { crease: 0.9 }); }
  else if (foot === 'drum') b.lathe([[0, 0], [r * 0.7, 0], [r * 0.74, 0.02], [r * 0.74, h - thick]], m, x, y, { flutes: Math.round(r * 110), deep: 0.007 });
  else for (let i = 0; i < 3; i++) {   // three legs that lean out, round at the joint
    const a = (i * tau) / 3 + 0.5, R = r * 0.62, Q = r * 0.86, c = Math.cos(a), s = Math.sin(a), k = big ? 0.03 : 0.019;
    b.bar([[x + c * R, y + s * R, h - thick - 0.002], [x + c * mix(R, Q, 0.4), y + s * mix(R, Q, 0.4), h * 0.5], [x + c * Q, y + s * Q, 0.002]], (q) => mix(k, k * 0.62, q), m); b.solid(x + c * Q - 0.03, y + s * Q - 0.03, 0, x + c * Q + 0.03, y + s * Q + 0.03, h - thick);
  }
  if (decor === 'dining') { vase(b, 'low', '#b9aa98', 0.02, 0, h, 1.1); for (let i = 0; i < 4; i++) b.mesh(new THREE.SphereGeometry(0.036, 18, 14), plain(i % 2 ? '#8e9a4e' : '#a9763f', 0.5), 0.02 + Math.cos(i * 1.7) * 0.055, Math.sin(i * 1.7) * 0.055, h + 0.06); }
  if (decor === 'coffee') {   // a round tray with a vase, a candle and the remote control; two books beside it
    const X = x + 0.1, Y = y - 0.06, t2 = wood('#9c7a58'), o = { solid: false }; b.lathe([[0, h + 0.001], [0.15, h + 0.001], [0.157, h + 0.006], [0.157, h + 0.026], [0.149, h + 0.026], [0.146, h + 0.01], [0, h + 0.009]], t2, X, Y, { solid: false, seg: 72, along: 0 });
    vase(b, 'round', '#a9634a', X + 0.055, Y + 0.05, h + 0.009, 0.55); twigs(b, X + 0.055, Y + 0.05, h + 0.09, 3, 0.16); b.cyl(X - 0.065, Y + 0.035, h + 0.009, h + 0.075, 0.032, plain('#efe6d6', 0.55), o); b.cyl(X - 0.065, Y + 0.035, h + 0.075, h + 0.083, 0.0012, plain('#3a332c'), o);
    const rc = b.box(X - 0.085, Y - 0.078, h + 0.009, X + 0.075, Y - 0.04, h + 0.025, plain('#1f1f21', 0.5), { r: 0.006, solid: false }); rc.rotation.y = 0.16; stack(b, x - 0.2, y + 0.13, h, 2);
  }
}
export const tableNest = (b, hex) => {   // a low oak table and a higher, smaller one in the sand colour of the kitchen
  tableRound(b, hex, { d: 0.78, h: 0.36, foot: 'three', x: -0.12, y: 0.03, decor: 'coffee' }); tableRound(b, hex, { d: 0.46, h: 0.46, foot: 'three', x: 0.4, y: -0.17, top: '#b3a594' });
};
export function tableRect(b, hex, { w, d, h, thick = 0.034, frame = 'wood' }) {
  const m = wood(hex), X = w / 2 - 0.07, Y = d / 2 - 0.07, big = h > 0.6;
  const top = b.box(-w / 2, -d / 2, h - thick, w / 2, d / 2, h, wood(hex, true), { r: 0.011 }); top.material.userData.even = true;
  if (frame === 'wood') {
    const k = big ? 0.032 : 0.024;
    for (const x of [-X, X]) for (const y of [-Y, Y]) { b.bar([[x * 0.97, y * 0.95, h - thick], [x, y, h * 0.5], [x * 1.02, y * 1.03, 0.002]], (t) => mix(k, k * 0.6, t), m, { round: 18 }); b.solid(x - k, y - k, 0, x + k, y + k, h - thick); }
    for (const y of [-Y, Y]) b.box(-X, y * 0.95 - 0.011, h - thick - 0.06, X, y * 0.95 + 0.011, h - thick, m); for (const x of [-X, X]) b.box(x * 0.97 - 0.011, -Y, h - thick - 0.06, x * 0.97 + 0.011, Y, h - thick, m);
  } else {   // two closed frames of flat steel
    const s = metal(), k = 0.015; for (const x of [-X, X]) { for (const y of [-Y, Y]) b.box(x - k, y - k, 0, x + k, y + k, h - thick, s); b.box(x - k, -Y, 0, x + k, Y, 0.012, s); b.box(x - k, -Y, h - thick - 0.012, x + k, Y, h - thick, s); }
    b.box(-X, -0.012, h - thick - 0.03, X, 0.012, h - thick, s);
  }
}

// ---------- chairs
export function chairShell(b, hex) {
  const f = fabric(hex), leg = metal();
  const s = b.box(-0.235, -0.235, 0.415, 0.235, 0.215, 0.485, f, { r: 0.033, puff: [0, 0, 0.012] }); piping(s, 0.47, 0.07, 0.45, 0.033, f);
  const rings = []; for (let i = 0; i <= 12; i++) {   // a back that bends around you
    const t = i / 12, W = 0.235 * (1 - 0.1 * t) * (t > 0.85 ? Math.sqrt(1 - ((t - 0.85) / 0.17) ** 2) : 1), z = mix(0.47, 0.82, t), y = 0.2 + 0.06 * t;
    rings.push(Array.from({ length: 28 }, (_, k) => { const a = (k / 28) * tau, x = W * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6; return [x, y + 0.025 * Math.sin(a) - 0.95 * x * x, z]; }));
  }
  b.loft(rings, f); b.solid(-0.23, 0.15, 0.47, 0.23, 0.26, 0.82);
  for (const x of [-0.18, 0.18]) for (const y of [-0.18, 0.18]) { b.bar([[x * 0.8, y * 0.8, 0.425], [x * 1.18, y * 1.15, 0]], (t) => 0.0125 - 0.004 * t, leg); b.solid(x - 0.02, y - 0.02, 0, x + 0.02, y + 0.02, 0.42); }
}
export function chairWood(b, hex) {
  const m = wood(hex);
  b.box(-0.22, -0.22, 0.425, 0.22, 0.21, 0.457, m, { r: 0.014 });
  for (const x of [-0.18, 0.18]) { b.bar([[x * 0.95, -0.17, 0.43], [x * 1.1, -0.2, 0]], (t) => 0.018 - 0.006 * t, m); b.bar([[x * 1.12, 0.23, 0], [x, 0.175, 0.43], [x * 1.04, 0.2, 0.66], [x * 1.1, 0.25, 0.81]], (t) => 0.011 + 0.007 * Math.sin(Math.PI * t), m); for (const y of [-0.19, 0.19]) b.solid(x - 0.02, y - 0.02, 0, x + 0.02, y + 0.02, 0.43); }
  b.bar([[-0.215, 0.232, 0.775], [-0.1, 0.262, 0.785], [0, 0.272, 0.787], [0.1, 0.262, 0.785], [0.215, 0.232, 0.775]], 0.011, m, { flat: 3.2 }); b.solid(-0.21, 0.19, 0.46, 0.21, 0.27, 0.82);
  for (let i = -2; i <= 2; i++) b.bar([[i * 0.06, 0.188, 0.455], [i * 0.066, 0.215, 0.62], [i * 0.07, 0.258 - i * i * 0.004, 0.765]], 0.0065, m);
}
export function chairCord(b, hex) {   // round oak, a bent rail as back and arm rest, a seat of paper cord
  const m = wood(hex), c = cloth('#d8c39c', 'cord');
  const s = b.box(-0.235, -0.215, 0.405, 0.235, 0.2, 0.452, c, { r: 0.022, puff: [0, 0, -0.012] }), p = s.geometry.attributes.position, uv = s.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.47 + 0.5, p.getZ(i) / 0.415 + 0.5);
  for (const q of [-1, 1]) {
    b.bar([[q * 0.228, -0.2, 0], [q * 0.226, -0.198, 0.24], [q * 0.222, -0.192, 0.452]], (t) => 0.0125 + 0.0055 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)), m);
    b.bar([[q * 0.2, 0.235, 0], [q * 0.205, 0.195, 0.25], [q * 0.222, 0.185, 0.45], [q * 0.252, 0.15, 0.6], [q * 0.272, 0.075, 0.705]], (t) => 0.0125 + 0.006 * Math.sin(Math.PI * t), m);
    b.rod([q * 0.224, -0.19, 0.25], [q * 0.207, 0.19, 0.25], 0.0095, m); b.solid(q * 0.225 - 0.02, -0.22, 0, q * 0.225 + 0.02, 0.24, 0.45);
    b.bar([[q * 0.012, 0.2, 0.455], [q * 0.014, 0.222, 0.56], [q * 0.05, 0.25, 0.66], [q * 0.085, 0.252, 0.722]], 0.0085, m, { flat: 1 });
  }
  b.rod([-0.2, 0.196, 0.3], [0.2, 0.196, 0.3], 0.0095, m); b.rod([-0.224, -0.196, 0.36], [0.224, -0.196, 0.36], 0.0095, m);
  b.bar([[-0.282, -0.075, 0.69], [-0.277, 0.06, 0.708], [-0.21, 0.195, 0.725], [-0.1, 0.26, 0.735], [0, 0.277, 0.738], [0.1, 0.26, 0.735], [0.21, 0.195, 0.725], [0.277, 0.06, 0.708], [0.282, -0.075, 0.69]], (t) => 0.013 + 0.006 * Math.sin(Math.PI * t), m, { seg: 64, flat: 0.95 }); b.solid(-0.24, 0.16, 0.45, 0.24, 0.28, 0.71);
}
const starBase = (b, m, R = 0.33) => {
  const w = plain('#17171a', 0.5);
  for (let i = 0; i < 5; i++) { const a = (i * tau) / 5 + 0.3, c = Math.cos(a), s = Math.sin(a); b.bar([[c * 0.03, s * 0.03, 0.125], [c * R * 0.55, s * R * 0.55, 0.112], [c * R, s * R, 0.082]], (t) => 0.027 - 0.011 * t, m, { flat: 0.7 }); b.cyl(c * R, s * R, 0.05, 0.075, 0.012, w, { solid: false }); for (const q of [-1, 1]) { const k = b.mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.018, 18), w, c * R + s * q * 0.013, s * R - c * q * 0.013, 0.029); k.rotation.set(Math.PI / 2, 0, 0); k.rotation.order = 'YXZ'; k.rotation.y = a; } }
  b.solid(-0.25, -0.25, 0, 0.25, 0.25, 0.12); b.cyl(0, 0, 0.1, 0.24, 0.028, m, { solid: false }); b.cyl(0, 0, 0.2, 0.42, 0.015, metal('#8c8c90'), { solid: false });
};
export function deskChair(b, hex) {
  const f = fabric(hex), m = metal(), s = b.box(-0.245, -0.245, 0.43, 0.245, 0.225, 0.505, f, { r: 0.035, puff: [0, 0, 0.012] }); piping(s, 0.49, 0.075, 0.47, 0.035, f);
  const k = b.box(-0.22, 0.215, 0.6, 0.22, 0.275, 1.02, f, { r: 0.029, puff: [0, 0.012, 0] }); k.rotation.x = -0.12; b.bar([[0, 0.05, 0.425], [0, 0.27, 0.43], [0, 0.31, 0.52], [0, 0.29, 0.76]], 0.016, m, { flat: 1 }); starBase(b, m, 0.31);
}
export function raceChair(b, hex) {   // a high-backed gaming chair: black, with bands in the colour of choice. Sizes of a Secretlab Omega
  const skin = leather('#ffffff'); skin.roughness = 0.5; skin.envMapIntensity = 0.4; skin.bumpScale = 0.12; const K = '#19191b', N = 64, up = (z0, zs) => zs.map((q) => z0 + q);
  const row = (W, T, wing, place, n = 0.55) => Array.from({ length: N }, (_, k) => { const a = (k / N) * tau, c = Math.cos(a), s = Math.sin(a), x = W * Math.sign(c) * Math.abs(c) ** n, e = Math.abs(x) / 0.265; return place(x, T * Math.sign(s) * Math.abs(s) ** 0.75, wing * smooth(0.5, 1, e) , c); });
  const band = (x, lo, hi) => Math.abs(x) > lo && Math.abs(x) < hi;
  // the back: waist, shoulders and a narrower head, 81 cm high
  const back = [[0, 0.2, 0.9], [0.05, 0.235, 1], [0.15, 0.25, 1.15], [0.28, 0.235, 1], [0.4, 0.245, 1], [0.5, 0.265, 1.1], [0.56, 0.262, 1], [0.62, 0.225, 0.8], [0.67, 0.175, 0.45], [0.73, 0.155, 0.3], [0.78, 0.13, 0.2], [0.805, 0.085, 0.1]], rows = [], xs = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * 0.805, j = Math.max(1, back.findIndex((p) => p[0] >= t)), p = back[j - 1], q = back[j], u = smooth(0, 1, (t - p[0]) / (q[0] - p[0])), W = mix(p[1], q[1], u), wing = 0.075 * mix(p[2], q[2], u), T = 0.042 * (t < 0.03 ? 0.75 : t > 0.76 ? 0.8 : 1);
    const r = row(W, T, wing, (x, y, f) => [x, 0.235 + t * 0.19 + y - f, 0.47 + t * 0.985]); rows.push(r); xs.push(r.map((v) => [v[0] / W, t, v[0]]));
  }
  b.loft(rows, skin, (i, k) => { const [u, t, x] = xs[i][k], front = k > N / 2; return front && ((band(u, 0.66, 0.8) && t > 0.03 && t < 0.6) || (t > 0.6 && t < 0.625 && Math.abs(u) < 0.85)) ? hex : K; });
  b.solid(-0.25, 0.15, 0.47, 0.25, 0.4, 1.27);
  // the seat, with raised sides
  const seat = []; for (let i = 0; i <= 18; i++) { const t = i / 18, W = 0.27 * (0.9 + 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.15))) * (t < 0.04 || t > 0.96 ? 0.94 : 1), T = 0.05 * (t < 0.04 ? 0.6 : 1), y = -0.27 + t * 0.52; seat.push(row(W, T, 0.052 * (0.6 + 0.4 * t), (x, z, f) => [x, y, 0.435 + z + f - 0.02 * (1 - smooth(0, 0.14, t))])); }
  b.loft(seat.map((r) => [...r].reverse()), skin, (i, k) => { const u = Math.abs(Math.cos(((N - 1 - k) / N) * tau)) ** 0.55; return band(u, 0.6, 0.76) && i > 0 && i < 18 && N - 1 - k < N / 2 ? hex : K; }); b.solid(-0.26, -0.27, 0.38, 0.26, 0.25, 0.49);
  const m = metal('#1d1d20'), pad = plain('#1b1b1e', 0.7);
  for (const q of [-1, 1]) { b.box(q * 0.315 - 0.028, -0.03, 0.37, q * 0.315 + 0.028, 0.06, 0.645, m, { r: 0.014, solid: false }); b.box(q * 0.315 - 0.05, -0.15, 0.645, q * 0.315 + 0.05, 0.12, 0.675, pad, { r: 0.014 }); b.box(Math.min(q * 0.2, q * 0.335), -0.02, 0.36, Math.max(q * 0.2, q * 0.335), 0.05, 0.376, m, { solid: false });
    b.cyl(q * 0.262, 0.23, 0.44, 0.47, 0.03, m, { solid: false }).rotation.set(0, 0, 0); b.bar([[q * 0.262, 0.2, 0.43], [q * 0.268, 0.235, 0.47], [q * 0.262, 0.26, 0.56]], 0.018, m); }
  b.box(-0.13, -0.12, 0.36, 0.13, 0.14, 0.39, m, { r: 0.01, solid: false }); starBase(b, metal('#2a2a2e'), 0.34);
  const soft = fabric('#2b2b2f'); cushion(b, 0, 0.225, 1.1, '#2b2b2f', 0, { w: 0.27, h: 0.12, t: 0.05, lean: -0.19 }).material = soft; cushion(b, 0, 0.165, 0.56, '#2b2b2f', 0, { w: 0.34, h: 0.19, t: 0.055, lean: -0.19 }).material = soft;
}

// ---------- rugs
const PATTERNS = {   // [size of one repeat in metres, draw(context, pixels)]
  arcs: [1.0, (g, s) => {
    const c = ['#c99a3f', '#5d6b45', '#ece0c8', '#37342f'], q = s / 4; g.fillStyle = '#c8a37c'; g.fillRect(0, 0, s, s); g.lineWidth = q * 0.5; g.lineCap = 'butt';
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) {   // rows of half circles, up and down in turn: a wave
      const up = (i + j + 4) % 2; g.strokeStyle = c[(((i + 4) >> 1) + j) % 4];
      g.beginPath(); g.arc((i + 0.5) * q + q / 2 * (j % 2), (j + (up ? 0.75 : 0.25)) * q, q * 0.5, up ? Math.PI : 0, up ? 0 : Math.PI); g.stroke();
    } }],
  diamonds: [0.5, (g, s) => {
    g.fillStyle = '#a8323a'; g.fillRect(0, 0, s, s);
    for (const [k, c] of [[0.48, '#e7b549'], [0.36, '#1f5a5c'], [0.22, '#f0dfc4'], [0.1, '#a8323a']]) for (const [x, y] of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]]) {
      g.fillStyle = c; g.beginPath(); const X = x * s, Y = y * s, R = k * s * 0.5; g.moveTo(X, Y - R); g.lineTo(X + R, Y); g.lineTo(X, Y + R); g.lineTo(X - R, Y); g.fill();
    } }],
  lines: [0.6, (g, s) => {
    g.fillStyle = '#e9e2d4'; g.fillRect(0, 0, s, s); g.strokeStyle = '#4c4842'; g.lineWidth = s * 0.016;
    for (let i = 0; i < 2; i++) for (const k of [0, 1]) { g.beginPath(); const x = (i * s) / 2; g.moveTo(x + (k ? s / 2 : 0), 0); g.lineTo(x + s / 4, s / 2); g.lineTo(x + (k ? 0 : s / 2), s); g.stroke(); } }],
};
const patternTex = {};
function patterned(name) {
  const [size, draw] = PATTERNS[name];
  return std({ roughness: 1, map: patternTex[name] ||= canvasTexture(512, 512, (g, s) => {
    draw(g, s);
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(rnd() * s, rnd() * s, 2, 2); }   // pile
  }), userData: { size } });
}
export function rug(b, hex, { w, d, round = false, pattern = '', fringe = false }) {
  const f = pattern ? patterned(pattern) : cloth(hex, 'pile', { roughness: 1, bumpScale: 1 }), edge = cloth(shift(hex, -0.06), 'weave', { roughness: 1 });
  if (round) { b.lathe([[w / 2, 0.002], [w / 2, 0.014], [w / 2 - 0.006, 0.018], [0, 0.018]], edge, 0, 0, { solid: false, seg: 90, along: 0 }); b.lathe([[w / 2 - 0.03, 0.014], [w / 2 - 0.036, 0.021], [0, 0.021]], f, 0, 0, { solid: false, seg: 90, along: 0 }); }
  else {
    b.box(-w / 2, -d / 2, 0.002, w / 2, d / 2, 0.017, edge, { solid: false, r: 0.006 }); b.box(-w / 2 + 0.022, -d / 2 + 0.022, 0.002, w / 2 - 0.022, d / 2 - 0.022, 0.021, f, { solid: false, r: 0.008, along: 'x' });
    if (fringe) { const t = plain(shift(hex, -0.02), 1), g = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.002, 0.003, 0.055, 5), t, Math.round(d / 0.022) * 2), q = new THREE.Matrix4(), e = new THREE.Euler(); let i = 0;
      for (const s of [-1, 1]) for (let k = 0; k < Math.round(d / 0.022); k++) { e.set((rnd() - 0.5) * 0.5, 0, Math.PI / 2 + s * 0.06); q.makeRotationFromEuler(e); q.setPosition(s * (w / 2 + 0.026), 0.0065, -d / 2 + 0.011 + k * 0.022); g.setMatrixAt(i++, q); } g.userData.plainColour = true; b.group.add(g); }
  }
  b.size = [-w / 2, -d / 2, w / 2, d / 2];
}

// ---------- cabinets
function carcass(b, m, w, d, z0, h, { t = 0.022, back = true } = {}) {   // an open case; the front is at -d / 2
  const x = w / 2, y = d / 2; b.solid(-x, -y, z0, x, y, h);
  b.box(-x, -y, h - t, x, y, h, m, { r: 0.005, solid: false }); b.box(-x, -y, z0, x, y, z0 + t, m, { r: 0.004, solid: false });
  for (const s of [-x, x - t]) b.box(s, -y, z0 + t, s + t, y, h - t, m, { r: 0.003, solid: false, along: 'z' }); if (back) b.box(-x + t, y - 0.01, z0 + t, x - t, y, h - t, m, { solid: false });
}
export function cabinet(b, hex, { w, h = 0.5, d = 0.4, tv = 0, niche = false, z0 = 0.13, style = false, games = false }) {   // ribbed doors; with a niche: an open part in the middle for books
  const m = wood(hex), t = 0.022, y0 = -d / 2, open = niche || games ? Math.min(games ? 0.56 : 0.52, w * 0.36) : 0, side = (w - 2 * t - open) / 2, n = Math.max(1, Math.round(side / 0.45));
  carcass(b, m, w, d, z0, h);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -w / 2 + t : open / 2; if (open) b.box(s < 0 ? -open / 2 - t : open / 2, y0 + 0.004, z0 + t, s < 0 ? -open / 2 : open / 2 + t, d / 2 - 0.01, h - t, m, { solid: false, along: 'z' });
    const A = open && s > 0 ? a + t : a, L = open ? side - t : side, B = A + L;
    b.box(A, y0 + 0.012, z0 + t, B, y0 + 0.03, h - t, m, { solid: false, along: 'z' });
    for (let i = 0; i < n; i++) b.ribs(A + (i * L) / n + 0.002, A + ((i + 1) * L) / n - 0.002, z0 + t + 0.003, h - t - 0.003, y0 + 0.012, m);
  }
  if (games) {   // an open part for the game console, so that its warm air can leave; a sound bar on top
    const z = z0 + t, dark = plain('#1d1d20', 0.45), o = { solid: false }; b.box(-0.19, y0 + 0.07, z + 0.012, 0.19, d / 2 - 0.05, z + 0.07, dark, { ...o, r: 0.012 }); b.box(-0.195, y0 + 0.064, z + 0.07, 0.195, d / 2 - 0.044, z + 0.08, plain('#e9e7e2', 0.5), { ...o, r: 0.005 }); for (const x of [-0.15, 0.15]) b.cyl(x, 0, z, z + 0.014, 0.02, dark, o);
    for (const [x, hex2, a] of [[-0.12, '#e9e7e2', 0.25], [0.1, '#2a2b2f', -0.2]]) pad(b, x, y0 + 0.13, z + 0.08, hex2, a);
    b.box(-0.45, -0.035, h, 0.45, 0.045, h + 0.058, cloth('#3a3936', 'weave'), { ...o, r: 0.022 });
  } else if (open) { const z = (z0 + h) / 2; b.box(-open / 2, y0 + 0.02, z, open / 2, d / 2 - 0.01, z + 0.018, m, { solid: false }); books(b, -open / 2 + 0.02, open / 2 - 0.16, y0 + 0.07, z + 0.018, 0.17, h - z - 0.07); vase(b, 'round', '#c9bba6', open / 2 - 0.09, 0, z + 0.018, 0.75); stack(b, -open / 2 + 0.16, y0 + 0.15, z0 + t, 4); vase(b, 'low', '#8f9a80', open / 2 - 0.13, -0.02, z0 + t, 0.8); }
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const y of [y0 + 0.07, d / 2 - 0.07]) b.bar([[x, y, z0], [x * 1.015, y * 1.06, 0.001]], (q) => 0.019 - 0.007 * q, m);
  if (style) { vase(b, 'tall', '#d9cfbf', -w / 2 + 0.2, 0.03, h, 1.05); twigs(b, -w / 2 + 0.2, 0.03, h + 0.22, 6, 0.42); stack(b, -w / 2 + 0.52, 0, h, 2); }
  if (tv) {   // on the wall behind the cabinet, like the original; tv = the diagonal in inches
    const tw = tv * 0.0254 * 0.8716 + 0.01, th = tv * 0.0254 * 0.4903 + 0.014, z = 0.98;
    b.box(-tw / 2, d / 2 - 0.05, z, tw / 2, d / 2 - 0.02, z + th, plain('#141416', 0.5), { r: 0.005 });
    if (games) {   // a band of light behind the TV: easier for the eyes when you watch in the evening
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(tw + 0.9, th + 0.9), new THREE.MeshBasicMaterial({ name: 'LED halo', map: soft(), color: '#ffb877', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, userData: { halo: 0.62 } })); halo.name = 'halo'; halo.raycast = () => {}; halo.position.set(0, z + th / 2, -(d / 2 + 0.005)); b.group.add(halo);
    }
    b.box(-tw / 2 + 0.004, d / 2 - 0.052, z + 0.008, tw / 2 - 0.004, d / 2 - 0.049, z + th - 0.004, std({ color: '#07070a', roughness: 0.16, envMapIntensity: 0.5 }), { solid: false, r: 0.001 });
  }
}
let softTex = null;
const soft = () => softTex ||= canvasTexture(192, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(13px)'; g.fillStyle = '#fff'; g.fillRect(w * 0.2, h * 0.24, w * 0.6, h * 0.52); });   // a soft bright rectangle
function pad(b, x, y, z, hex, turn) {   // a game controller
  const m = plain(hex, 0.5), g = new THREE.Group(), add = (geo, px, py, pz, mat = m) => { const q = new THREE.Mesh(geo, mat); q.position.set(px, pz, -py); g.add(q); return q; };
  add(softBox(0.1, 0.03, 0.058, 0.014), 0, 0, 0.02); for (const s of [-1, 1]) { const q = add(new THREE.SphereGeometry(0.021, 16, 12), s * 0.05, -0.016, 0.018); q.scale.set(0.95, 0.75, 1.9); q.rotation.y = s * 0.3; add(new THREE.CylinderGeometry(0.0075, 0.006, 0.012, 14), s * 0.022, -0.012, 0.038, plain('#151517', 0.6)); }
  g.position.set(x, z, -y); g.rotation.y = turn; b.group.add(g);
}
export function bookcase(b, hex, { w, h, d = 0.3, legs = 0 }) {
  const m = wood(hex), t = 0.024, rows = Math.max(1, Math.round((h - legs) / 0.36)), y0 = -d / 2, two = w > 1;
  carcass(b, m, w, d, legs, h, { t }); if (two) b.box(-t / 2, y0 + 0.004, legs + t, t / 2, d / 2 - 0.01, h - t, m, { solid: false, along: 'z' });
  for (let i = 0; i < rows; i++) {
    const z = legs + (i * (h - legs - t)) / rows, H = (h - legs - t) / rows - t; if (i) b.box(-w / 2 + t, y0 + 0.006, z, w / 2 - t, d / 2 - 0.01, z + t, m, { solid: false });
    for (const s of two ? [-1, 1] : [0]) {   // each shelf another mix of books, baskets and open space
      const a = s === 0 ? -w / 2 + t : s < 0 ? -w / 2 + t : t / 2, e = s === 0 ? w / 2 - t : s < 0 ? -t / 2 : w / 2 - t, L = e - a, kind = (i * 2 + (s > 0 ? 1 : 0) + (two ? 1 : 0)) % 4, Z = z + t;
      if (i === 0 && rows > 2) { for (const q of [0, 1]) b.box(a + 0.02 + (q * L) / 2, y0 + 0.03, Z, a + L / 2 - 0.02 + (q * L) / 2, y0 + 0.25, Z + H * 0.72, cloth('#c9b48f', 'weave'), { r: 0.018, solid: false }); continue; }
      if (kind === 0) { books(b, a + 0.015, a + L * 0.62, y0 + 0.05, Z, 0.17, Math.min(0.27, H * 0.88)); vase(b, 'round', '#b9aa98', e - L * 0.17, y0 + 0.14, Z, 0.85); }
      if (kind === 1) { stack(b, a + L * 0.24, y0 + 0.15, Z, 4); books(b, a + L * 0.5, e - 0.02, y0 + 0.05, Z, 0.17, Math.min(0.26, H * 0.85)); }
      if (kind === 2) { vase(b, 'tall', '#8f9a80', a + L * 0.18, y0 + 0.14, Z, Math.min(1, (H * 0.9) / 0.26)); books(b, a + L * 0.36, e - L * 0.12, y0 + 0.05, Z, 0.17, Math.min(0.25, H * 0.85)); }
      if (kind === 3) { books(b, a + 0.015, a + L * 0.4, y0 + 0.05, Z, 0.17, Math.min(0.27, H * 0.88)); vase(b, 'low', '#a9634a', e - L * 0.24, y0 + 0.15, Z, 0.85); }
    }
  }
  if (legs) for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) for (const y of [y0 + 0.05, d / 2 - 0.05]) b.bar([[x, y, legs], [x * 1.01, y * 1.05, 0.001]], (q) => 0.017 - 0.006 * q, m);
}
export function nightstand(b, hex) {   // one drawer over an open shelf
  const m = wood(hex), w = 0.45, d = 0.38, h = 0.5; carcass(b, m, w, d, 0.15, h, { t: 0.02 }); b.box(-w / 2 + 0.02, -d / 2 + 0.01, 0.32, w / 2 - 0.02, d / 2, 0.338, m, { solid: false });
  b.box(-w / 2 + 0.022, -d / 2 + 0.006, 0.34, w / 2 - 0.022, -d / 2 + 0.024, h - 0.022, m, { solid: false }); b.ribs(-w / 2 + 0.023, w / 2 - 0.023, 0.342, h - 0.024, -d / 2 + 0.008, m); stack(b, -0.04, -0.02, 0.17, 3);
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) for (const y of [-d / 2 + 0.05, d / 2 - 0.05]) b.bar([[x, y, 0.15], [x * 1.04, y * 1.04, 0.001]], (q) => 0.015 - 0.005 * q, m);
}

// ---------- the bed
function drape(b, mat, { w, y0, y1, top, drop, amp = 0.012, s = 1 }) {   // cloth over a mattress of width w, down to `drop` at both sides and at the foot
  const nx = 46, ny = 40, pos = [], idx = [], half = w / 2, side = top - drop, L = half + side, R = 0.05;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = (i / nx) * 2 - 1, a = Math.abs(u) * L, v = mix(y0, y1, j / ny), k = smooth(half - R, half + R, a), out = Math.max(0, a - half - R);
    const n = Math.sin(v * 7.3 * s + u * 4) * 0.5 + Math.sin(v * 13.1 + u * 9 + 1.7) * 0.3 + Math.sin(u * 11 - v * 3.1) * 0.4, wave = amp * n * (1 + 1.3 * k);
    pos.push(Math.sign(u) * (Math.min(a, half) + 0.02 * k + Math.abs(wave) * k), top + wave * (1 - k) + 0.006 - Math.max(0, a - half) * 1 - (k > 0 && a < half ? 0.012 * k : 0), -v);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mat.side = THREE.DoubleSide; return b.mesh(dress(g, mat.userData.size, 0), mat);
}
export function bed(b, hex, { w, head = 'fabric', linen = '#e6dece', throwHex = '#8f9a80' }) {   // w = the mattress width
  const oak = head !== 'fabric', body = oak ? wood(hex) : fabric(hex), sheet = fabric('#f1ece2'), l = 2.0, o = w + 0.09, y1 = l / 2 + 0.09, y0 = -l / 2 - 0.045;
  if (oak) {
    b.box(-o / 2, y1 - 0.035, 0.1, o / 2, y1, 0.96, body, { r: 0.012, along: 'x' }); b.ribs(-o / 2 + 0.03, o / 2 - 0.03, 0.34, 0.93, y1 - 0.036, body, { pitch: 0.036, deep: 0.013 });
    b.box(-o / 2, y0, 0.17, o / 2, y0 + 0.035, 0.31, body, { r: 0.012 }); for (const s of [-1, 1]) b.box(s * (o / 2 - 0.0175) - 0.0175, y0 + 0.03, 0.17, s * (o / 2 - 0.0175) + 0.0175, y1 - 0.03, 0.31, body, { r: 0.012 }); b.box(-o / 2 + 0.03, y0 + 0.03, 0.24, o / 2 - 0.03, y1 - 0.04, 0.27, body, { solid: false });
    for (const x of [-o / 2 + 0.06, o / 2 - 0.06]) for (const y of [y0 + 0.07, y1 - 0.06]) { b.cyl(x, y, 0, 0.18, 0.017, body, { top: 0.026 }); }
  } else {
    const n = Math.round(o / 0.28); for (let i = 0; i < n; i++) b.box(-o / 2 + (i * o) / n + 0.002, y1 - 0.09, 0.1, -o / 2 + ((i + 1) * o) / n - 0.002, y1, 1.08, body, { r: 0.035, puff: [0.002, 0.012, 0.004] });   // upright padded channels
    b.box(-o / 2, y0, 0.1, o / 2, y1 - 0.08, 0.31, body, { r: 0.025 }); for (const x of [-o / 2 + 0.1, o / 2 - 0.1]) b.box(x - 0.03, y0 + 0.07, 0, x + 0.03, y0 + 0.13, 0.1, metal());
  }
  b.box(-w / 2, -l / 2, 0.29, w / 2, l / 2 - 0.005, 0.51, sheet, { r: 0.05, puff: [0, 0, 0.008] });
  drape(b, fabric(linen), { w: w + 0.03, y0: -l / 2 - 0.02, y1: l / 2 - 0.62, top: 0.545, drop: 0.3, amp: 0.011 }); drape(b, fabric('#f4efe6'), { w: w + 0.035, y0: l / 2 - 0.82, y1: l / 2 - 0.6, top: 0.556, drop: 0.33, amp: 0.006 });   // the duvet and its folded edge
  b.box(-w / 2 - 0.015, -l / 2 - 0.028, 0.3, w / 2 + 0.015, -l / 2 + 0.03, 0.55, fabric(linen), { r: 0.027, solid: false, puff: [0, 0.006, 0] });
  drape(b, cloth(throwHex, 'pile'), { w: w + 0.1, y0: -l / 2 + 0.14, y1: -l / 2 + 0.64, top: 0.572, drop: 0.27, amp: 0.011 });
  for (const s of [-1, 1]) { cushion(b, (s * w) / 4, l / 2 - 0.2, 0.53, '#f1ece2', 0, { w: w * 0.43, h: 0.46, t: 0.1, lean: -0.7 }); cushion(b, (s * w) / 4, l / 2 - 0.36, 0.53, s < 0 ? linen : shift(linen, -0.03), s * 0.05, { w: w * 0.4, h: 0.42, t: 0.085, lean: -0.62 }); }
  cushion(b, 0, l / 2 - 0.5, 0.54, throwHex, 0.06, { w: 0.5, h: 0.3, t: 0.07, lean: -0.55 });
}

// ---------- lamps. b.lamp = the place of the light, for the evening
function shade(b, x, y, z0, z1, r0, r1, hex = '#efe3cb') {
  const m = glow(hex, 0.12, 0.85, { map: tex('weave') }), g = b.cyl(x, y, z0, z1, r0, m, { top: r1, open: true, solid: false }), uv = g.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 2);
  for (const [r, z] of [[r0, z0], [r1, z1]]) { const t = b.mesh(new THREE.TorusGeometry(r, 0.0032, 6, 48), plain('#d8c9ac'), x, y, z); t.rotation.x = Math.PI / 2; }
  b.mesh(new THREE.SphereGeometry(0.03, 16, 12), glow('#fff3dd', 0.4, 3), x, y, mix(z0, z1, 0.45)); b.lamp = [x, y, (z0 + z1) / 2];
}
export function lampTripod(b, hex) {
  const m = wood(hex); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.bar([[Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0], [Math.cos(a) * 0.02, Math.sin(a) * 0.02, 1.2]], (t) => 0.011 + 0.004 * Math.sin(Math.PI * t), m); } b.cyl(0, 0, 1.17, 1.215, 0.035, metal(), { solid: false });
  b.solid(-0.2, -0.2, 0, 0.2, 0.2, 1.2); shade(b, 0, 0, 1.2, 1.5, 0.21, 0.16);
}
export function lampSlim(b, hex) {   // an oak pole on a round foot, with a linen shade
  const m = wood(hex); b.lathe([[0, 0], [0.135, 0], [0.14, 0.006], [0.138, 0.022], [0.12, 0.03], [0, 0.032]], m, 0, 0, { along: 0 }); b.bar([[0, 0, 0.03], [0, 0, 0.75], [0, 0, 1.3]], (t) => 0.0145 - 0.004 * t, m); b.cyl(0, 0, 1.3, 1.36, 0.016, metal('#8d7448'), { solid: false }); shade(b, 0, 0, 1.2, 1.54, 0.2, 0.165, '#eadfc8');
}
export function lampArc(b, hex) {
  const m = metal(hex), p = []; b.lathe([[0, 0], [0.16, 0], [0.163, 0.01], [0.16, 0.042], [0.15, 0.05], [0, 0.05]], m);
  p.push([0, 0, 0.05], [0, -0.01, 0.7], [0, -0.06, 1.3], [0, -0.22, 1.7], [0, -0.48, 1.83], [0, -0.74, 1.72], [0, -0.84, 1.6]); b.bar(p, 0.011, m, { seg: 60 }); const e = p[6]; shade(b, e[0], e[1], e[2] - 0.2, e[2], 0.2, 0.1);
}
const GLOBE = (b, x, y, z, r) => { const g = new THREE.SphereGeometry(r, 48, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / r, k = 1 - 0.018 * (0.5 + 0.5 * Math.cos(t * 46)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); b.mesh(g, glow('#f6eddc', 0.18, 0.95), x, y, z); b.lamp = [x, y, z]; };
export function lampTable(b, hex, kind) {   // stands on a cabinet, a desk or a bedside table
  b.top = true;
  if (kind === 'paper') { const m = wood(hex); b.lathe([[0, 0], [0.07, 0], [0.072, 0.012], [0.06, 0.018], [0, 0.018]], m, 0, 0, { along: 0 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.bar([[Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.015], [Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.11]], 0.0055, m); } GLOBE(b, 0, 0, 0.2, 0.115); b.solid(-0.1, -0.1, 0, 0.1, 0.1, 0.31); }
  else if (kind === 'clamp') {   // the user's lamp (photo, 2026-12-17): a spring-arm clamp lamp like the TERTIAL, clamped at the back of the desk, its shade turned up
    const m = metal(hex), dark = plain('#1c1c1e', 0.6); b.up = true; b.box(-0.025, 0.03, -0.03, 0.025, 0.08, 0.025, m, { solid: false });
    for (const s of [-1, 1]) { b.rod([s * 0.008, 0.06, 0.02], [s * 0.008, 0.03, 0.42], 0.004, m); b.rod([s * 0.008, 0.03, 0.42], [s * 0.008, -0.15, 0.31], 0.004, m); }
    for (const [a, c] of [[[0.015, 0.055, 0.06], [0.015, 0.04, 0.3]], [[0.015, 0.0, 0.41], [0.015, -0.11, 0.34]]]) b.rod(a, c, 0.0018, plain('#b9b4aa', 0.4));   // the springs
    b.cyl(0, -0.16, 0.26, 0.32, 0.032, m, { solid: false }); b.mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 16), dark, 0, -0.16, 0.25);
    b.lathe([[0.03, 0.315], [0.05, 0.34], [0.072, 0.38], [0.083, 0.43], [0.085, 0.445]], m, 0, -0.16, { solid: false, crease: 1 }); b.mesh(new THREE.CircleGeometry(0.07, 24).rotateX(-Math.PI / 2), glow('#fff3dd', 0.3, 3), 0, -0.16, 0.425);
    b.solid(-0.04, -0.02, 0, 0.04, 0.09, 0.45); b.lamp = [0, -0.16, 0.42];   // only the clamp and the arm: the shade may hang over a speaker
  }
  else if (kind === 'desk') { const m = metal(hex); b.lathe([[0, 0], [0.085, 0], [0.087, 0.008], [0.08, 0.016], [0, 0.017]], m); b.bar([[0, 0.05, 0.015], [0, 0.07, 0.3], [0, 0.02, 0.4], [0, -0.12, 0.42]], 0.0065, m); b.lathe([[0.075, 0.355], [0.07, 0.385], [0.035, 0.425], [0, 0.43]], m, 0, -0.14, { solid: false, crease: 1 }); b.mesh(new THREE.SphereGeometry(0.026, 14, 10), glow('#fff3dd', 0.4, 3), 0, -0.14, 0.375); b.lamp = [0, -0.14, 0.36]; }
  else { b.lathe([[0, 0], [0.055, 0], [0.085, 0.02], [0.112, 0.075], [0.1, 0.135], [0.05, 0.18], [0.022, 0.2], [0.018, 0.22], [0, 0.22]], ceramic(hex), 0, 0, { crease: 1.2 }); b.cyl(0, 0, 0.21, 0.27, 0.009, metal('#8d7448'), { solid: false }); shade(b, 0, 0, 0.235, 0.42, 0.15, 0.11, '#eadfc8'); }
}
export function lampUplight(b, hex) {   // like the TÅGARP: a 180 cm pole on a 21 cm foot, and a white bowl of 24 cm that throws all light up
  const m = metal(hex); b.up = true;
  b.lathe([[0, 0], [0.105, 0], [0.106, 0.01], [0.095, 0.018], [0.02, 0.024], [0, 0.024]], m, 0, 0, { along: 0 }); b.cyl(0, 0, 0.02, 1.71, 0.0095, m, { solid: false });
  b.lathe([[0.012, 1.7], [0.05, 1.712], [0.094, 1.745], [0.118, 1.79], [0.12, 1.8]], glow('#f3f0e8', 0.08, 0.7), 0, 0, { solid: false, crease: 1 });
  b.mesh(new THREE.CircleGeometry(0.1, 32).rotateX(-Math.PI / 2), glow('#fff3dd', 0.3, 3.2), 0, 0, 1.78);   // the lit inside, seen from the bookcase or the stairs
  b.solid(-0.11, -0.11, 0, 0.11, 0.11, 1.8); b.lamp = [0, 0, 1.78];
}
let perforated = null;
export function lampNymo(b) {   // NYMÖ shade (black perforated metal, brass inside, Ø 44 cm) on a SKAFTET brass foot: 163 cm high, foot Ø 29 cm
  const brass = std({ color: '#b8935a', roughness: 0.3, metalness: 0.85 }), z0 = 1.31, z1 = 1.63;
  perforated ||= canvasTexture(128, 128, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc((i + 0.5 + (j % 2) * 0.5) * W / 4 % W, (j + 0.5) * H / 4, W / 22, 0, 7); g.fill(); } }, false);
  const holes = perforated.clone(); holes.repeat.set(18, 5); holes.needsUpdate = true;
  b.lathe([[0, 0], [0.145, 0], [0.146, 0.012], [0.13, 0.024], [0.02, 0.03], [0, 0.03]], brass, 0, 0, { along: 0 }); b.cyl(0, 0, 0.03, z0 + 0.06, 0.011, brass, { solid: false });
  const geo = new THREE.CylinderGeometry(0.19, 0.22, z1 - z0, 64, 1, true);
  b.mesh(geo, std({ color: '#1d1d1f', roughness: 0.5, metalness: 0.4, alphaMap: holes, alphaTest: 0.5, side: THREE.FrontSide }), 0, 0, (z0 + z1) / 2);
  b.mesh(geo.clone(), glow('#b8935a', 0.05, 0.9, { roughness: 0.35, metalness: 0.7, alphaMap: holes, alphaTest: 0.5, side: THREE.BackSide }), 0, 0, (z0 + z1) / 2);
  for (const [r, z] of [[0.22, z0], [0.19, z1]]) { const t = b.mesh(new THREE.TorusGeometry(r, 0.004, 6, 64), plain('#1d1d1f', 0.5), 0, 0, z); t.rotation.x = Math.PI / 2; }
  b.mesh(new THREE.SphereGeometry(0.035, 16, 12), glow('#fff3dd', 0.4, 3), 0, 0, z0 + 0.1);
  b.solid(-0.15, -0.15, 0, 0.15, 0.15, z0); b.solid(-0.21, -0.21, z0, 0.21, 0.21, z1); b.lamp = [0, 0, z0 + 0.1];
}
export function pendantBamboo(b, hex, { over = 0.75 } = {}) {   // three woven bamboo rings, 50 cm wide and 54 cm high, like the SINNERLIG lamp
  const z = over + 0.7, m = std({ color: hex, roughness: 0.8, map: tex('bamboo'), alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ff9c45', emissiveIntensity: 0.05, userData: { glow: [0.05, 0.55] } }), k = plain('#1c1c1e', 0.5);
  const ring = (prof) => { const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, z + h)), 72), uv = g.attributes.uv, p = g.attributes.position, R = Math.max(...prof.map((q) => q[0])), n = Math.round((tau * R) / TEX.bamboo[0][0]); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, p.getY(i) / TEX.bamboo[0][1]); b.mesh(g, m); };
  ring([[0.178, 0], [0.187, 0.015], [0.191, 0.06], [0.19, 0.15]]); ring([[0.186, 0.108], [0.222, 0.112], [0.243, 0.13], [0.25, 0.19], [0.25, 0.29], [0.246, 0.36], [0.23, 0.39], [0.184, 0.397]]); ring([[0.19, 0.36], [0.189, 0.46], [0.184, 0.52], [0.168, 0.54]]);
  const rim = wood('#c9a064'); for (const [r, h] of [[0.18, 0.002], [0.168, 0.54], [0.228, 0.112], [0.23, 0.39]]) { const t = b.mesh(new THREE.TorusGeometry(r, 0.004, 6, 60), rim, 0, 0, z + h); t.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 3; i++) { const a = i * 2.094; b.rod([0, 0, z + 0.5], [Math.cos(a) * 0.168, Math.sin(a) * 0.168, z + 0.538], 0.002, k); }
  b.rod([0, 0, z + 0.36], [0, 0, 2.56], 0.0035, k); b.cyl(0, 0, z + 0.3, z + 0.38, 0.021, k, { solid: false }); b.mesh(new THREE.SphereGeometry(0.047, 20, 14), glow('#fff1d8', 0.9, 4), 0, 0, z + 0.26); b.lathe([[0.02, 2.5], [0.045, 2.515], [0.058, 2.55], [0.06, 2.6]], k, 0, 0, { solid: false, crease: 1 }).name = 'cup'; b.lamp = [0, 0, z + 0.26];   // index.html keeps the cup on the ceiling point
  b.size = [-0.25, -0.25, 0.25, 0.25];
}

// ---------- the desk with a drawer unit
export function deskAlex(b, hex, { w = 2.2, d = 0.8 } = {}) {   // a white drawer unit (36 x 58 x 70 cm) on the right, two round legs on the left
  const h = 0.73, white = plain('#f0efeb', 0.5), dark = plain('#131314', 0.9), y0 = -d / 2, X1 = w / 2 - 0.02, X0 = X1 - 0.36, Y0 = y0 + 0.01, Y1 = y0 + 0.59, zs = [0.03, 0.2, 0.36, 0.5, 0.6, 0.687];
  b.box(-w / 2, y0, 0.7, w / 2, d / 2, h, wood(hex, true), { r: 0.006 });
  b.box(X0, Y0 + 0.004, 0.02, X0 + 0.014, Y1, 0.7, white, { solid: false }); b.box(X1 - 0.014, Y0 + 0.004, 0.02, X1, Y1, 0.7, white, { solid: false }); b.box(X0, Y0 + 0.004, 0.687, X1, Y1, 0.7, white, { solid: false }); b.box(X0, Y0 + 0.004, 0.015, X1, Y1, 0.03, white, { solid: false }); b.box(X0 + 0.014, Y0 + 0.03, 0.03, X1 - 0.014, Y1, 0.687, dark, { solid: false }); b.solid(X0, Y0, 0, X1, Y1, 0.7);
  for (let i = 0; i < 5; i++) {   // a drawer front with the curved hand grip cut out of its upper edge
    const a = X0 + 0.0155, c = X1 - 0.0155, z0 = zs[i] + 0.002, z1 = zs[i + 1] - 0.002, m = (a + c) / 2, s = new THREE.Shape(), g = 0.026;
    s.moveTo(a, z0); s.lineTo(c, z0); s.lineTo(c, z1); s.lineTo(m + 0.088, z1); s.bezierCurveTo(m + 0.068, z1, m + 0.066, z1 - g, m + 0.045, z1 - g); s.lineTo(m - 0.045, z1 - g); s.bezierCurveTo(m - 0.066, z1 - g, m - 0.068, z1, m - 0.088, z1); s.lineTo(a, z1);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1, curveSegments: 10 }); b.mesh(e, white, 0, Y0 + 0.016);
  }
  for (const x of [X0 + 0.03, X1 - 0.03]) for (const y of [Y0 + 0.05, Y1 - 0.05]) b.cyl(x, y, 0, 0.018, 0.013, dark, { solid: false });
  for (const y of [y0 + 0.07, d / 2 - 0.07]) { b.cyl(-w / 2 + 0.08, y, 0.012, 0.7, 0.02, white); b.cyl(-w / 2 + 0.08, y, 0, 0.014, 0.022, dark, { solid: false }); b.cyl(-w / 2 + 0.08, y, 0.69, 0.7, 0.045, white, { solid: false }); }
  // a 34-inch and a 25-inch screen on one arm with two branches, and a keyboard and a mouse on a felt mat
  const k = plain('#1a1a1d', 0.55), arm = metal('#1f1f22'), px = -0.3, py = y0 + d - 0.05, zc = h + 0.385;
  screen(b, 0, py - 0.085, zc, 0.81, 0.35, 1.5, 0, [0.3, 1]); screen(b, -0.66, py - 0.33, zc, 0.56, 0.325, 0, 0.8, [0, 0.4]);   // turned well towards the chair (user, 2026-12-17): a speaker stands behind its left end
  b.box(px - 0.05, py - 0.05, h, px + 0.05, py + 0.045, h + 0.012, arm, { solid: false }); b.cyl(px, py, h, h + 0.44, 0.0175, arm, { solid: false });
  for (const [z, e, c] of [[zc + 0.005, [-0.13, py + 0.012], [0, py - 0.055]], [zc - 0.045, [-0.5, py - 0.02], [-0.63, py - 0.29]]]) {
    b.cyl(px, py, z - 0.02, z + 0.02, 0.027, arm, { solid: false }); b.cyl(e[0], e[1], z - 0.022, z + 0.022, 0.021, arm, { solid: false }); b.bar([[px, py, z], [...e, z]], 0.0145, arm, { flat: 1.25 }); b.bar([[...e, z], [...c, zc]], 0.013, arm, { flat: 1.25 });
  }
  b.box(-0.45, y0 + 0.03, h, 0.45, y0 + 0.36, h + 0.003, cloth('#7f7f7c', 'weave'), { r: 0.001, solid: false });
  const Y = y0 + 0.13; b.box(-0.2, Y, h + 0.004, 0.16, Y + 0.13, h + 0.02, k, { r: 0.005, solid: false }); for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) b.box(-0.194 + c * 0.025, Y + 0.005 + r * 0.0245, h + 0.02, -0.173 + c * 0.025, Y + 0.025 + r * 0.0245, h + 0.026, plain('#2c2c31', 0.7), { solid: false, fine: false });
  const mouse = b.mesh(new THREE.SphereGeometry(0.034, 18, 12), k, 0.28, Y + 0.06, h + 0.006); mouse.scale.set(0.9, 0.95, 1.65);
}
let dusk = null;
function screen(b, x, y, z, w, h, R, turn, [u0, u1]) {   // R = the radius of a curved screen; the two screens share one wide picture
  const bend = (g) => { const p = g.attributes.position; if (R) for (let i = 0; i < p.count; i++) { const a = p.getX(i) / R; p.setXYZ(i, Math.sin(a) * (R - p.getZ(i)), p.getY(i), R - Math.cos(a) * (R - p.getZ(i))); } g.computeVertexNormals(); return g; };
  dusk ||= canvasTexture(2048, 620, (g, W, H) => {   // hills at dusk, in the colours of the room
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#31506a'); q.addColorStop(0.45, '#b98d7d'); q.addColorStop(0.66, '#f0c493'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#ffe9c4'; g.beginPath(); g.arc(W * 0.71, H * 0.5, H * 0.085, 0, 7); g.fill();
    ['#a98578', '#7b7b6c', '#55695a', '#334c43', '#1b2e2b'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let X = 0; X <= W; X += 6) { const t = (X / W) * 11; g.lineTo(X, H * (0.54 + i * 0.095) - H * (0.075 - i * 0.008) * (Math.sin(t * (0.8 + i * 0.35) + i * 2.1) + 0.5 * Math.sin(t * (2.1 + i * 0.5) + i))); } g.lineTo(W, H); g.fill(); }); });
  const body = b.mesh(bend(new THREE.BoxGeometry(w, h, 0.022, 24, 1, 1)), plain('#18181a', 0.5), x, y, z), pic = new THREE.PlaneGeometry(w - 0.012, h - 0.02, 24, 1), uv = pic.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, mix(u0, u1, uv.getX(i))); pic.translate(0, 0.004, 0.0122);
  const m = std({ color: '#08080a', roughness: 0.3, envMapIntensity: 0.35, emissive: '#ffffff', emissiveMap: dusk, emissiveIntensity: 0.8, userData: { glow: [0.8, 0.6] } }), face = b.mesh(bend(pic), m, x, y, z); body.rotation.y = face.rotation.y = turn;
}
export function speaker(b) {   // a bookshelf speaker like the user's Polks: walnut sides, a black front with a tweeter over a woofer; 18 x 23 cm, 29 cm high
  b.top = true; const w = 0.18, d = 0.23, h = 0.29, dark = plain('#141416', 0.7), cone = plain('#2a2a2d', 0.45);
  b.box(-w / 2, -d / 2 + 0.012, 0, w / 2, d / 2, h, wood('#6b4630', true), { r: 0.006 }); b.box(-w / 2 + 0.004, -d / 2, 0.004, w / 2 - 0.004, -d / 2 + 0.014, h - 0.004, dark, { r: 0.004, solid: false });
  for (const [z, r] of [[h - 0.065, 0.032], [0.1, 0.068]]) { const t = b.mesh(new THREE.TorusGeometry(r - 0.006, 0.006, 8, 40), dark, 0, -d / 2 - 0.001, z); b.mesh(new THREE.CircleGeometry(r - 0.008, 40), cone, 0, -d / 2 - 0.0015, z).rotation.y = Math.PI; void t; }
}
const PLATES = {   // the user's two Displates (metal prints, 32 x 45 cm), drawn here from their photo
  sun: (g, W, H) => {
    g.fillStyle = '#efe4cf'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8322b'; g.beginPath(); g.arc(W * 0.56, H * 0.4, W * 0.3, 0, 7); g.fill();
    g.strokeStyle = '#2a1d19'; g.lineCap = 'round';
    const limb = (x, y, a, l, wd, n) => { if (n < 0 || l < 8) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + X) / 2 + l * 0.12, (y + Y) / 2 - l * 0.08, X, Y); g.stroke();
      if (n < 3) for (let k = 0; k < 7; k++) { g.fillStyle = k % 3 ? '#f2b7c0' : '#e88f9e'; g.beginPath(); g.arc(X + Math.sin(k * 2.1 + n) * l * 0.35, Y + Math.cos(k * 1.7 + n) * l * 0.3, W * 0.016, 0, 7); g.fill(); }
      limb(X, Y, a - 0.45, l * 0.72, wd * 0.62, n - 1); limb(X, Y, a + 0.38, l * 0.66, wd * 0.6, n - 1); };
    limb(-W * 0.05, H * 0.95, -0.95, H * 0.3, W * 0.05, 5);
  },
  mountains: (g, W, H) => {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0f3b40'); q.addColorStop(0.5, '#1f6a68'); q.addColorStop(0.62, '#d9a441'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f1c766'; g.beginPath(); g.arc(W * 0.5, H * 0.6, W * 0.17, 0, 7); g.fill();
    ['#2e7d77', '#1d5754', '#123a3a', '#0b0f10'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) { const t = x / W; g.lineTo(x, H * (0.52 + i * 0.12) - H * (0.16 - i * 0.025) * Math.abs(Math.sin(t * (2.2 + i * 0.9) + i * 1.3)) ** (1.4 - i * 0.2)); } g.lineTo(W, H); g.fill();
      if (i < 2) { g.strokeStyle = '#d9a441'; g.lineWidth = 2; g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; } });
  },
};
const plates = {};
export function displates(b) {   // the pair, one above the other: a narrow wall takes them better than side by side; the wall is at y = 0
  b.wall = true; const w = 0.32, h = 0.45, gap = 0.06;
  ['sun', 'mountains'].forEach((k, i) => {
    plates[k] ||= canvasTexture(448, 630, PLATES[k]); const z = i * (h + gap);
    b.box(-w / 2 + 0.03, -0.012, z + 0.05, w / 2 - 0.03, 0, z + h - 0.05, plain('#1a1a1a'), { solid: false });   // the magnet mount
    b.box(-w / 2, -0.016, z, w / 2, -0.012, z + h, plain('#202022', 0.4), { r: 0.001, solid: false });
    b.mesh(new THREE.PlaneGeometry(w - 0.002, h - 0.002), std({ map: plates[k], roughness: 0.35, metalness: 0.25 }), 0, -0.0165, z + h / 2);
  });
  b.solid(-w / 2, -0.02, 0, w / 2, 0, 2 * h + gap);
}
export function pcTower(b, hex) {   // a Lian Li Lancool 216: 23.5 cm wide, 48 cm deep, 49 cm high. Glass on the left side, two 16 cm fans behind a mesh front
  b.top = true; const w = 0.235, d = 0.481, h = 0.492, X = w / 2, Y = d / 2, m = std({ color: hex, roughness: 0.55, metalness: 0.2 }), dark = plain('#101013', 0.8), P = { emissive: '#b795ff' }, light = glow('#4a3d80', 2.2, 2.2, P), o = { solid: false, r: 0.003 };
  b.solid(-X, -Y, 0, X, Y, h); for (const x of [-X + 0.03, X - 0.03]) for (const y of [-Y + 0.05, Y - 0.05]) b.cyl(x, y, 0, 0.014, 0.014, dark, { solid: false });
  b.box(X - 0.008, -Y, 0.013, X, Y, h, m, o); b.box(-X, -Y, h - 0.012, X - 0.008, Y, h, m, o); b.box(-X, -Y, 0.013, X - 0.008, Y, 0.028, m, o); b.box(-X, Y - 0.01, 0.028, X - 0.008, Y, h - 0.012, m, o); b.box(-X + 0.004, -Y + 0.05, 0.028, X - 0.01, Y - 0.012, 0.125, m, o);
  for (const [a, c] of [[-X, -X + 0.014], [X - 0.022, X - 0.008]]) b.box(a, -Y, 0.028, c, -Y + 0.02, h - 0.012, m, o); b.box(-X + 0.014, -Y, h - 0.034, X - 0.022, -Y + 0.02, h - 0.012, m, o); b.box(-X + 0.014, -Y, 0.028, X - 0.022, -Y + 0.02, 0.06, m, o); b.box(-X, -Y + 0.02, 0.028, -X + 0.006, -Y + 0.055, h - 0.012, m, o);
  for (let i = 0; i < 7; i++) b.box(-X + 0.02, -Y + 0.07 + i * 0.05, h - 0.001, X - 0.02, -Y + 0.1 + i * 0.05, h + 0.0005, dark, { ...o, r: 0.0005 });
  const fan = (x, y, z, r, across, lit = true) => {   // across = its axis runs front to back
    const t = b.mesh(new THREE.TorusGeometry(r * 0.94, 0.0042, 8, 48), lit ? light : dark, x, y, z), hub = b.mesh(new THREE.CylinderGeometry(r * 0.26, r * 0.26, 0.014, 24), dark, x, y, z); if (across) hub.rotation.x = Math.PI / 2; else { t.rotation.y = Math.PI / 2; hub.rotation.z = Math.PI / 2; }
    for (let i = 0; i < 7; i++) { const g = new THREE.PlaneGeometry(r * 0.62, r * 0.42); g.translate(r * 0.56, 0, 0); g.rotateX(0.6); g.rotateZ((i * tau) / 7); if (!across) g.rotateY(Math.PI / 2); b.mesh(g, std({ color: '#2c2a36', roughness: 0.5, side: THREE.DoubleSide, emissive: '#9a78ea', emissiveIntensity: lit ? 0.4 : 0 }), x, y, z); }
  };
  fan(-0.004, -Y + 0.032, 0.152, 0.08, true); fan(-0.004, -Y + 0.032, 0.345, 0.08, true); fan(0.0, Y - 0.028, 0.39, 0.066, true, false);
  b.mesh(new THREE.PlaneGeometry(w - 0.036, h - 0.1), std({ color: '#0c0c0e', roughness: 0.7, transparent: true, opacity: 0.62, depthWrite: false }), -0.004, -Y + 0.004, 0.258).renderOrder = 2;
  b.box(0.086, -0.12, 0.14, 0.094, 0.19, 0.45, plain('#1c1d22', 0.6), o); b.box(-0.03, -0.12, 0.2, 0.084, 0.18, 0.247, plain('#26272b', 0.45), o);   // the mainboard and the graphics card; no light inside
  b.lathe([[0, 0], [0.036, 0], [0.036, 0.04], [0, 0.04]], dark, 0, 0, { solid: false }).position.set(0, 0, 0); const cool = b.group.children[b.group.children.length - 1]; cool.rotation.z = Math.PI / 2; cool.position.set(0.085, 0.355, -0.07);
  for (let i = 0; i < 4; i++) { b.box(0.048, -0.03 + i * 0.011, 0.29, 0.086, -0.025 + i * 0.011, 0.425, plain('#2a2a30', 0.5), o); }
  const glass = b.mesh(new THREE.PlaneGeometry(d - 0.06, h - 0.042), std({ color: '#15151a', roughness: 0.08, envMapIntensity: 0.9, transparent: true, opacity: 0.3, depthWrite: false }), -X + 0.001, 0.027, 0.253); glass.rotation.y = -Math.PI / 2; glass.renderOrder = 2; b.lamp = null;
}

// ---------- the sliding door: one leaf. x = its thickness, y = its width from the south end
export function slidingLeaf(b, { w = 0.759, grip = 'n', hex = '#dfc094' } = {}) {   // light oak with ribbed glass: daylight comes through, the desk behind it does not show
  const m = wood(hex), x0 = 0, x1 = 0.026, s = 0.052, z0 = 0.012, z1 = 2.1, o = { solid: false, r: 0.004 };
  for (const y of [0, w - s]) b.box(x0, y, z0, x1, y + s, z1, m, { ...o, along: 'z' }); b.box(x0 + 0.001, s, z1 - s, x1 - 0.001, w - s, z1, m, { ...o, along: 'y' }); b.box(x0 + 0.001, s, z0, x1 - 0.001, w - s, z0 + 0.1, m, { ...o, along: 'y' });
  b.box(x0 + 0.002, s, 0.78, x1 - 0.002, w - s, 0.805, m, { ...o, along: 'y' });
  const g = canvasTexture(16, 4, pixels(16, 4, (u) => { const e = Math.abs(u * 2 - 1); return [1, 1, 1, 0.7 + 0.25 * e ** 2]; })), glass = std({ color: '#e9ebe2', map: g, roughness: 0.16, envMapIntensity: 1.1, transparent: true, depthWrite: false, emissive: '#8f8c80', emissiveIntensity: 0.22, side: THREE.DoubleSide });
  const n = Math.round((w - 2 * s) / 0.0125), S = 6, pos = [], uv = [], idx = []; for (const z of [z0 + 0.1, z1 - s]) for (let i = 0; i <= n * S; i++) { const u = i / S; pos.push(0.013 + 0.003 * Math.cos(u * tau), z, -(s + ((w - 2 * s) * i) / (n * S))); uv.push(u, z); }
  const W = n * S + 1; for (let i = 0; i < n * S; i++) idx.push(i, i + 1, i + W, i + 1, i + W + 1, i + W); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); b.mesh(geo, glass).renderOrder = 2;
  const y = grip === 'n' ? w - s / 2 : s / 2, black = plain('#1c1b1a', 0.5); for (const x of [x0 - 0.0008, x1 + 0.0008]) { const c = b.mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.0016, 28), black, x, y, 1.0); c.rotation.z = Math.PI / 2; c.scale.z = 1; c.scale.x = 1; }
}

// ---------- bathroom and toilet. The wall is at y = 0, the front towards -y
const BOWL = [[0, 0], [0.1, 0], [0.155, 0.025], [0.188, 0.075], [0.2, 0.125], [0.1985, 0.1325], [0.1925, 0.132], [0.186, 0.12], [0.168, 0.066], [0.12, 0.026], [0.05, 0.017], [0, 0.016]];
function tap(b, x, y, z, h, reach, m, side = 0) {   // a slim bent spout with a lever
  b.lathe([[0, z], [0.024, z], [0.024, z + 0.006], [0, z + 0.007]], m, x, y, { solid: false, seg: 24 }); b.bar([[x, y, z], [x, y, z + h * 0.55], [x, y, z + h - 0.045], ...[[0.018, -0.008], [0.055, 0], [reach - 0.02, 0], [reach, -0.012], [reach, -0.035]].map(([r, e]) => [x - (side ? r : 0), y - (side ? 0 : r), z + h + e])], 0.0095, m, { seg: 60, tension: 0.35 });
  b.rod([x, y, z + 0.06], [x + 0.034, y, z + 0.06], 0.0085, m); b.rod([x + 0.034, y, z + 0.06], [x + 0.04, y - 0.004, z + 0.115], 0.0042, m);
}
const steel = () => std({ color: '#b9b7b2', roughness: 0.3, metalness: 0.85, envMapIntensity: 1.1 });
function bowl(b, x, y, z, k, flat) {   // ivory ceramic; its own soft shade, darker towards the drain
  const m = b.lathe(BOWL.map(([r, h]) => [r * k, h * (k < 1 ? 0.8 : 1)]), std({ color: '#f4eee2', roughness: 0.36, vertexColors: true, userData: { leafy: true } }), x, y, { solid: false, seg: 72, crease: 1.2 }), p = m.geometry.attributes.position, n = m.geometry.attributes.normal, c = new Float32Array(p.count * 3), H = 0.1325 * (k < 1 ? 0.8 : 1);
  for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i) / H), inside = p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i) < -0.0005 || n.getY(i) > 0.4; c.fill(inside ? 0.66 + 0.34 * t ** 0.8 : 0.5 + 0.5 * t ** 0.6, i * 3, i * 3 + 3); }
  m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); m.position.y = z; m.scale.z = flat; return m;
}
export function vanity(b, { w = 0.9, d = 0.455 } = {}) {   // a floating oak cabinet with two ribbed drawers and a bowl on a stone top
  const m = wood('#dfc094'), o = { solid: false }, x = w / 2, z0 = 0.42, z1 = 0.8, mid = 0.61, s = steel();
  b.box(-x, -d + 0.012, z0, x, -0.002, z1, m, { ...o, along: 'x' }); for (const [a, c] of [[z0 + 0.003, mid - 0.004], [mid + 0.004, z1 - 0.014]]) { b.box(-x + 0.002, -d, a, x - 0.002, -d + 0.014, c, m, { ...o, along: 'z' }); b.ribs(-x + 0.003, x - 0.003, a, c, -d, m); }
  b.box(-x - 0.006, -d - 0.016, z1, x + 0.006, -0.001, z1 + 0.02, plain('#e7dfd1', 0.45), { ...o, r: 0.004 });
  b.box(-x - 0.012, -0.013, z1 + 0.02, x + 0.012, -0.001, z1 + 0.112, plain('#e7dfd1', 0.45), { ...o, r: 0.003 });   // the upstand, up to the light that the first basin left on the wall
  const z = z1 + 0.02; bowl(b, 0, -0.235, z, 1, 1); b.cyl(0, -0.235, z + 0.016, z + 0.021, 0.021, s, o); tap(b, 0, -0.026 - 0.012, z, 0.285, 0.135, s);
  const amber = std({ color: '#6e4225', roughness: 0.25, envMapIntensity: 0.8 }), k = plain('#1b1b1c', 0.5); b.lathe([[0, z], [0.03, z], [0.032, z + 0.006], [0.032, z + 0.11], [0.013, z + 0.13], [0.013, z + 0.142], [0, z + 0.142]], amber, -0.34, -0.14, o); b.cyl(-0.34, -0.14, z + 0.142, z + 0.168, 0.005, k, o); b.box(-0.345, -0.172, z + 0.166, -0.335, -0.132, z + 0.174, k, o);
  vase(b, 'round', '#8f9a80', 0.34, -0.13, z, 0.7); twigs(b, 0.34, -0.13, z + 0.1, 4, 0.24);
}
export function washstand(b) {   // the toilet: a small ribbed cupboard with an oval bowl, 42 x 22 cm
  const m = wood('#dfc094'), st = plain('#e7dfd1', 0.45), o = { solid: false }, s = steel(), z = 0.805;
  b.box(-0.21, -0.2, 0.545, 0.21, -0.002, 0.785, m, { ...o, along: 'x' }); b.ribs(-0.208, 0.208, 0.548, 0.782, -0.2, m); b.box(-0.215, -0.22, 0.785, 0.215, -0.001, z, st, { ...o, r: 0.004 }); b.box(-0.215, -0.012, z, 0.215, -0.001, 0.872, st, { ...o, r: 0.003 });
  bowl(b, -0.055, -0.116, z, 0.72, 0.68); b.cyl(-0.055, -0.116, z + 0.0125, z + 0.017, 0.016, s, o); tap(b, 0.165, -0.116, z, 0.21, 0.125, s, 1);
}
export function ledgeVase(b) { b.lathe([[0, 0], [0.06, 0], [0.066, 0.01], [0.06, 0.008], [0, 0.005]], ceramic('#8f9a80'), 0, 0, { solid: false }); vase(b, 'tall', '#d9cfbf', 0, 0, 0.006, 0.85); twigs(b, 0, 0, 0.19, 5, 0.34); vase(b, 'low', '#8f9a80', 0.42, 0, 0, 0.62); }

// ---------- decoration
let herd = null;
export function giraffe(b, hex, { h = 0.9 } = {}) {   // carved wood; it looks to the right
  b.top = true; const k0 = h / 0.7;
  if (!herd) {
    const leg = (x, s, r) => [bone([x, 0.36, s * 0.026], [x + r * 0.006, 0.2, s * 0.03], 0.021, 0.0125, 0), bone([x + r * 0.006, 0.2, s * 0.03], [x, 0.018, s * 0.032], 0.0125, 0.0085, 0), ball([x + 0.004, 0.01, s * 0.032], [0.015, 0.0105, 0.012], 2)];
    const parts = [ball([0.0, 0.375, 0], [0.105, 0.05, 0.043], 0), ball([0.065, 0.39, 0], [0.052, 0.056, 0.042], 0), ball([-0.07, 0.372, 0], [0.047, 0.048, 0.041], 0), ...[1, -1].flatMap((s) => [...leg(0.075, s, 1), ...leg(-0.083, s, -1)]),
      ...chain([[0.085, 0.4, 0, 0.037], [0.115, 0.47, 0, 0.026], [0.138, 0.55, 0, 0.0205], [0.152, 0.625, 0, 0.018]], 0), ball([0.168, 0.645, 0], [0.034, 0.0215, 0.0195], 0), bone([0.175, 0.642, 0], [0.222, 0.62, 0], 0.0165, 0.0115, 1),
      ...[1, -1].flatMap((s) => [bone([0.153, 0.66, s * 0.008], [0.147, 0.692, s * 0.011], 0.0045, 0.0042, 2), ball([0.146, 0.694, s * 0.011], [0.0064, 0.0064, 0.0064], 2), bone([0.145, 0.652, s * 0.015], [0.133, 0.661, s * 0.037], 0.0075, 0.0035, 1)]), ...chain([[-0.108, 0.395, 0, 0.0075], [-0.128, 0.34, 0, 0.0055], [-0.131, 0.27, 0, 0.005], [-0.131, 0.24, 0, 0.009], [-0.131, 0.215, 0, 0.003]], 1)];
    herd = blend(parts, { k: 0.018, cell: 0.0056 });
  }
  const g = herd.clone(), p = g.attributes.position, col = new Float32Array(p.count * 3), light = new THREE.Color('#ffffff'), dark = new THREE.Color('#6b4a33'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {   // burnt patches with light lines between them, none on the lower legs and the face
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = [x / 0.034, y / 0.036, z / 0.04]; let a = 9, d = 9;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let e = -1; e <= 1; e++) { const I = Math.floor(q[0]) + e, J = Math.floor(q[1]) + j, L = Math.floor(q[2]) + k, D = Math.hypot(I + lattice(I, J, L) - q[0], J + lattice(J, L, I + 3) - q[1], L + lattice(L, I, J + 7) - q[2]); if (D < a) { d = a; a = D; } else if (D < d) d = D; }
    const spot = smooth(0.1, 0.2, d - a) * smooth(0.13, 0.24, y) * (1 - smooth(0.165, 0.185, x) * smooth(0.6, 0.62, y)), hoof = y < 0.02 || y > 0.69 || (y < 0.255 && x < -0.12) ? 1 : 0; c.copy(light).lerp(dark, Math.max(spot * 0.85, hoof)); c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); const m = wood(hex); m.roughness = 0.5; b.mesh(dress(g, m.userData.size, 1), m, -0.04 * k0).scale.setScalar(k0); b.solid(-0.16 * k0, -0.05 * k0, 0, 0.16 * k0, 0.05 * k0, h);
}
export function vases(b, hex) { b.top = true; vase(b, 'tall', hex, -0.07, 0.02, 0); twigs(b, -0.07, 0.02, 0.22, 6, 0.4); vase(b, 'round', '#d9cfbf', 0.09, -0.03, 0, 0.8); b.solid(-0.14, -0.08, 0, 0.16, 0.09, 0.26); }
export function basket(b, hex) {   // a low basket for blankets and toys
  const m = cloth(hex, 'weave', { side: THREE.DoubleSide, bumpScale: 1.5, userData: { size: [0.5, 0.5] } }); b.lathe([[0, 0.004], [0.17, 0.004], [0.2, 0.03], [0.215, 0.15], [0.2, 0.3]], m, 0, 0, { crease: 1.2 }); const t = b.mesh(new THREE.TorusGeometry(0.2, 0.011, 10, 60), cloth(hex, 'weave'), 0, 0, 0.3); t.rotation.x = Math.PI / 2; cushion(b, 0.01, 0, 0.16, '#8f9a80', 0.4, { w: 0.32, h: 0.3, t: 0.12, lean: -1.2 });
}

// ---------- plants. All leaves of a plant are one mesh; each point has its own colour: a light midrib, dark between the leaves
const leafMat = () => std({ color: '#ffffff', roughness: 0.56, envMapIntensity: 0.5, side: THREE.DoubleSide, vertexColors: true, userData: { leafy: true } });
const V = (x, y, z) => new THREE.Vector3(x, z, -y), UP = new THREE.Vector3(0, 1, 0);
const OVAL = (t) => Math.sin(Math.PI * t ** 0.8) ** 0.8, LANCE = (t) => Math.min(1, t * 7) * (1 - t) ** 0.55, SPOON = (t) => Math.sin(Math.PI * t ** 1.35) ** 0.75;
class Leaves {
  constructor() { this.pos = []; this.col = []; this.idx = []; }
  // at, dir: plan. shape(t) = the width from stalk to tip; fold = the V of the two halves; back = lobes behind the stalk; paint(t, s) = brightness or a colour
  add(at, dir, { l, w, shape = OVAL, hex, fold = 0.25, droop = 0.3, n = 8, m = 2, roll = 0, back = 0, wave = 0, rib = 0.16, dark = 1, paint = null, twist = 0, gap = null }) {
    const d = V(...dir).normalize(), a = Math.abs(d.y) > 0.97 ? new THREE.Vector3(Math.cos(roll), 0, Math.sin(roll)) : UP, side = new THREE.Vector3().crossVectors(d, a).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize();
    if (roll && a === UP) { side.applyAxisAngle(d, roll); up.applyAxisAngle(d, roll); }
    const o = V(...at), base = this.pos.length / 3, c = new THREE.Color(hex).offsetHSL((rnd() - 0.5) * 0.018, 0, (rnd() - 0.5) * 0.03), q = new THREE.Color(), v = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), ph = rnd() * 6;
    for (let i = 0; i <= n; i++) for (let j = -m; j <= m; j++) {
      const t = i / n, s = j / m, e = Math.abs(s), W = (w / 2) * Math.max(0.02, shape(t)) * (gap ? gap(t, e) : 1), r = twist * t;
      S.copy(side).multiplyScalar(Math.cos(r)).addScaledVector(up, Math.sin(r)); U.copy(up).multiplyScalar(Math.cos(r)).addScaledVector(side, -Math.sin(r));
      v.copy(o).addScaledVector(d, l * (t - back * e ** 1.4 * (1 - t) ** 2)).addScaledVector(S, s * W).addScaledVector(U, e * W * fold + wave * Math.sin(t * 9 + ph + s) * e * w); v.y -= droop * l * t * t + droop * 0.25 * e * e * W;
      this.pos.push(v.x, v.y, v.z);
      const k = paint ? paint(t, s, e) : 1; if (typeof k === 'number') q.copy(c).multiplyScalar(k); else q.copy(k);
      q.multiplyScalar(dark * (0.82 + 0.2 * t) * (1 + (e < 0.01 ? rib : 0)) * (0.95 + 0.07 * e)); this.col.push(q.r, q.g, q.b);
    }
    const R = 2 * m + 1; for (let i = 0; i < n; i++) for (let j = 0; j < 2 * m; j++) { const p = base + i * R + j; this.idx.push(p, p + 1, p + R, p + 1, p + R + 1, p + R); }
  }
  done(b) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeVertexNormals();
    return b.mesh(g, leafMat());
  }
}
const curveOf = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), planOf = (v) => [v.x, -v.z, v.y];
function pot(b, hex, r, h, kind = 'ceramic', z0 = 0) {   // returns the height of the soil
  const soil = cloth('#4b3a2c', 'pile', { roughness: 1, bumpScale: 2 });
  if (kind === 'basket') {
    const m = cloth(hex, 'weave', { bumpScale: 2.2, userData: { size: [0.42, 0.42] } }); b.lathe([[0, z0], [r * 0.78, z0], [r * 0.9, z0 + h * 0.12], [r * 1.02, z0 + h * 0.5], [r * 0.97, z0 + h * 0.85], [r * 0.95, z0 + h], [r * 0.9, z0 + h], [r * 0.88, z0 + h * 0.8]], m, 0, 0, { crease: 1.1 });
    for (const [k, q] of [[0.955, 1], [0.99, 0.82], [1.015, 0.6]]) { const t = b.mesh(new THREE.TorusGeometry(r * k, q === 1 ? 0.011 : 0.006, 10, 64), cloth(shift(hex, q === 1 ? -0.05 : -0.1), 'weave'), 0, 0, z0 + h * q); t.rotation.x = Math.PI / 2; }
    for (const s of [-1, 1]) b.bar([[s * r * 0.95, -0.05, z0 + h * 0.98], [s * r * 1.04, -0.035, z0 + h + 0.045], [s * r * 1.06, 0, z0 + h + 0.06], [s * r * 1.04, 0.035, z0 + h + 0.045], [s * r * 0.95, 0.05, z0 + h * 0.98]], 0.007, cloth(shift(hex, -0.05), 'weave'));
  } else b.lathe([[0, z0], [r * 0.74, z0], [r * 0.79, z0 + 0.006], [r * 0.93, z0 + h * 0.5], [r, z0 + h - 0.014], [r, z0 + h - 0.004], [r - 0.005, z0 + h], [r - 0.014, z0 + h - 0.002], [r - 0.018, z0 + h - 0.05]], ceramic(hex), 0, 0, { crease: 0.9 });
  const s = z0 + h - Math.min(0.045, h * 0.2); b.lathe([[r * 0.93, s - 0.008], [r * 0.8, s], [r * 0.4, s + 0.008], [0, s + 0.011]], soil, 0, 0, { solid: false, crease: 1 }); return s;
}
const ONE = { top: true };   // a small plant stands on a cabinet or a worktop
export function kentia(b, hex) {   // a palm: long fronds that hang over. The back (+y) is flatter, for a corner
  const z = pot(b, hex, 0.2, 0.34, 'basket'), L = new Leaves(), stalk = plain('#6f8a4c', 0.6);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996 + 0.5, back = Math.max(0, Math.sin(a)), R = (0.2 + 0.2 * (i / 10)) * (1 - 0.55 * back), H = 1.42 - 0.06 * i - 0.14 * rnd(), c = Math.cos(a), s = Math.sin(a), r0 = 0.035;
    const p = [0, 0.25, 0.5, 0.72, 0.88, 1].map((u) => [c * (r0 + R * 0.16 * u + R * u ** 3.1), s * (r0 + R * 0.16 * u + R * u ** 3.1), z - 0.02 + H * (u < 0.72 ? u * 1.12 : 0.806 + 0.194 * Math.sin(((u - 0.72) / 0.28) * 1.9))]), k = curveOf(p);
    b.bar(p, (t) => 0.0085 - 0.0065 * t, stalk, { seg: 22, round: 7 });
    const n = 19; for (let j = 0; j < n; j++) for (const q of [-1, 1]) {
      const t = 0.4 + (0.6 * (j + (q > 0 ? 0.5 : 0))) / n, o = k.getPointAt(t), g = k.getTangentAt(t), f = (t - 0.4) / 0.6, sd = new THREE.Vector3().crossVectors(g, UP).normalize(), dir = g.clone().multiplyScalar(0.5 + f * 0.9).addScaledVector(sd, q * (1 - f * 0.45)); dir.y += 0.1;
      const l = (0.18 + 0.2 * Math.sin(Math.PI * Math.min(1, f * 0.85 + 0.18))) * (q * sd.z < 0 ? 1 - 0.35 * back : 1);
      L.add(planOf(o), planOf(dir), { l, w: 0.034, shape: LANCE, hex: i % 4 === 3 ? '#6b8f4b' : '#4f7a3f', fold: 0.5, droop: 0.5 + 0.2 * rnd(), n: 6, m: 1, dark: 0.72 + 0.4 * (p[5][2] * t) / 1.8, rib: 0.2 });
    }
  }
  L.done(b);
}
export function pachira(b, hex) {   // a money tree: a braided trunk, and hands of five to seven leaves
  const feet = wood('#c9a679'); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; b.bar([[Math.cos(a) * 0.162, Math.sin(a) * 0.162, 0.215], [Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0]], 0.0115, feet); } for (const s of [0.785, 2.356]) b.rod([Math.cos(s) * 0.166, Math.sin(s) * 0.166, 0.12], [-Math.cos(s) * 0.166, -Math.sin(s) * 0.166, 0.12], 0.011, feet);
  const z = pot(b, hex, 0.165, 0.28, 'ceramic', 0.131), L = new Leaves(), bark = wood('#a08a68'), green = plain('#75904f', 0.6), top = z + 0.46;
  for (let i = 0; i < 3; i++) b.bar(Array.from({ length: 13 }, (_, k) => { const t = k / 12, a = t * 8.6 + i * 2.094, r = 0.027 - 0.01 * t; return [Math.cos(a) * r, Math.sin(a) * r, z - 0.02 + t * 0.48]; }), (t) => 0.0235 - 0.0085 * t, bark, { seg: 60, round: 10 });
  for (let i = 0; i < 24; i++) {
    const f = i / 23, a = i * 2.39996, out = 0.08 + 0.27 * Math.sqrt(1 - f * 0.85) * (0.75 + 0.25 * rnd()), h = top + 0.02 + 0.3 * f + 0.06 * rnd(), s = [Math.cos(a) * 0.012, Math.sin(a) * 0.012, top - 0.04 + f * 0.12], e = [Math.cos(a) * out, Math.sin(a) * out, h];
    b.bar([s, [e[0] * 0.45, e[1] * 0.45, mix(s[2], h, 0.68)], e], (t) => 0.0036 - 0.0014 * t, green, { seg: 7, round: 5 });
    const n = 5 + (i % 3 === 0 ? 2 : i % 2), big = 0.115 + 0.05 * (1 - f) + 0.02 * rnd();
    for (let k = 0; k < n; k++) { const g = (k - (n - 1) / 2) * (4.6 / n), l = big * (1 - 0.09 * Math.abs(k - (n - 1) / 2)), x = Math.cos(a + g), y = Math.sin(a + g); L.add(e, [x, y, 0.12 + 0.12 * rnd() - 0.2 * (1 - f)], { l, w: l * 0.42, shape: SPOON, hex: f > 0.75 ? '#84a64e' : '#55823f', fold: 0.22, droop: 0.42, n: 8, m: 2, wave: 0.02, dark: 0.7 + 0.35 * f + 0.15 * (out / 0.35) }); }
  }
  L.done(b);
}
export function olive(b, hex) {   // a small olive tree, with grey-green leaves
  const z = pot(b, hex, 0.19, 0.33), bark = wood('#93846c'), L = new Leaves(), tip = [0.015, 0.01, 1.0];
  b.bar([[0, 0, z - 0.02], [0.028, -0.012, 0.5], [-0.012, 0.012, 0.75], tip], (t) => 0.0215 - 0.008 * t + 0.0025 * Math.sin(t * 19), bark, { seg: 40 });
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996, f = (i + 0.5) / 17, R = 0.31 * Math.sqrt(1 - (1.15 * f - 0.25) ** 2) * (0.8 + 0.2 * rnd()), s = [0.005, 0.005, 0.78 + 0.22 * f], e = [Math.cos(a) * R, Math.sin(a) * R, 0.96 + 0.58 * f], p = [s, [e[0] * 0.5 + 0.02 * rnd(), e[1] * 0.5, mix(s[2], e[2], 0.6)], e], k = curveOf(p); b.bar(p, (t) => 0.0062 - 0.0045 * t, bark, { seg: 8, round: 6 });
    for (let j = 0; j < 8; j++) {   // twigs with pairs of narrow leaves
      const t = 0.3 + 0.1 * j, o = planOf(k.getPointAt(Math.min(1, t))), c = a + (j % 2 ? 1 : -1) * (0.5 + 0.5 * rnd()) * (j === 7 ? 0.1 : 1), w = [o[0] + Math.cos(c) * 0.11, o[1] + Math.sin(c) * 0.11, o[2] + 0.07 * rnd() + 0.015]; b.rod(o, w, 0.0016, bark);
      for (let q = 0; q < 8; q++) for (const h of [-1, 1]) { const u = (q + 0.6) / 8, g = c + h * 1.0; L.add([0, 1, 2].map((v) => mix(o[v], w[v], u)), [Math.cos(g), Math.sin(g), 0.35 * rnd() + 0.05], { l: 0.058 + 0.022 * rnd(), w: 0.0165, shape: LANCE, hex: rnd() > 0.3 ? '#7d8f62' : '#a9b494', fold: 0.3, droop: 0.12, n: 3, m: 1, dark: 0.62 + 0.45 * Math.min(1, Math.hypot(o[0], o[1]) / 0.26), roll: (rnd() - 0.5) * 0.8, rib: 0.06 }); }
    }
  }
  L.done(b);
}
export function snake(b, hex) {   // upright leaves with grey bands and a yellow edge
  const z = pot(b, hex, 0.145, 0.25), L = new Leaves(), edge = new THREE.Color('#b9b566'), A = new THREE.Color('#39583a'), B = new THREE.Color('#86a07c'), c = new THREE.Color();
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996, r = 0.018 + 0.07 * Math.sqrt(i / 17), l = 0.68 - 0.36 * (i / 17) * (0.6 + 0.4 * rnd()), p = rnd() * 9;
    L.add([Math.cos(a) * r, Math.sin(a) * r, z - 0.02], [Math.cos(a) * (0.05 + r * 1.6), Math.sin(a) * (0.05 + r * 1.6), 1], { l, w: 0.062, shape: (t) => 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - smooth(0.6, 1, t)) - 0.62 * smooth(0.6, 1, t) + 0.45 * (smooth(0.6, 1, t) - smooth(0.82, 1, t)), hex: '#ffffff', fold: 0.5, droop: 0, n: 30, m: 2, roll: a, twist: (rnd() - 0.5) * 1.1, rib: 0, dark: 0.95,
      paint: (t, s, e) => (e > 0.9 ? edge : c.copy(A).lerp(B, smooth(0.35, 0.8, 0.5 + 0.5 * Math.sin(t * l * 95 + p + Math.sin(t * 40 + s * 3) * 1.1)) * 0.75)) });
  }
  L.done(b);
}
export function monstera(b, hex) {   // broad leaves with deep cuts between the veins
  const z = pot(b, hex, 0.19, 0.31), L = new Leaves(), stem = plain('#64834a', 0.6);
  for (let i = 0; i < 15; i++) {
    const f = i / 14, a = i * 2.39996 + 0.3, R = 0.13 + 0.2 * f + 0.03 * rnd(), h = z + 0.78 - 0.42 * f + 0.1 * rnd(), e = [Math.cos(a) * R, Math.sin(a) * R, h]; b.bar([[Math.cos(a) * 0.02, Math.sin(a) * 0.02, z - 0.02], [e[0] * 0.4, e[1] * 0.4, mix(z, h, 0.62)], e], (t) => 0.0062 - 0.0025 * t, stem, { seg: 12, round: 7 });
    const l = 0.23 + 0.07 * rnd(), cuts = 5, deep = i < 3 ? 0.25 : 0.62;
    L.add(e, [Math.cos(a), Math.sin(a), -0.25 - 0.3 * f], { l, w: l * 1.2, shape: (t) => (0.62 + 0.38 * smooth(0, 0.28, t)) * (1 - t ** 2.1) ** 0.85, hex: i < 2 ? '#7ba24f' : '#3f6f3c', fold: 0.14, droop: 0.5, n: 56, m: 4, back: 0.62, wave: 0.012, rib: 0.3, dark: 0.72 + 0.34 * (1 - f),
      gap: (t, q) => { const u = (t * 1.15 * cuts) % 1, cut = t > 0.1 && t < 0.86 ? smooth(0.8, 0.9, u) * (1 - smooth(0.97, 1, u)) : 0; return 1 - cut * deep * q; }, paint: (t, s, q) => 1 + 0.16 * (1 - smooth(0, 0.16, Math.abs(((t * 1.15 * cuts + 0.35 + q * 0.25) % 1) - 0.5))) });
  }
  L.done(b);
}
export function calathea(b, hex) {   // oval leaves with a pattern of light and dark stripes
  Object.assign(b, ONE); const z = pot(b, hex, 0.095, 0.15), L = new Leaves(), stem = plain('#7d6a4c', 0.6), D = new THREE.Color('#2f5638'), G = new THREE.Color('#9db784'), c = new THREE.Color();
  for (let i = 0; i < 17; i++) {
    const f = i / 16, a = i * 2.39996, R = 0.045 + 0.095 * f, h = z + 0.2 - 0.13 * f + 0.035 * rnd(), e = [Math.cos(a) * R, Math.sin(a) * R, h]; b.bar([[Math.cos(a) * 0.012, Math.sin(a) * 0.012, z - 0.01], [e[0] * 0.5, e[1] * 0.5, mix(z, h, 0.66)], e], 0.0021, stem, { seg: 6, round: 5 });
    L.add(e, [Math.cos(a), Math.sin(a), 0.5 - 0.45 * f], { l: 0.125 + 0.03 * rnd(), w: 0.078, hex: '#ffffff', fold: 0.2, droop: 0.42, n: 26, m: 4, wave: 0.02, rib: 0.1, dark: 0.75 + 0.3 * (1 - f * 0.6),
      paint: (t, s, e2) => c.copy(G).lerp(D, e2 > 0.88 ? 1 : smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin((t - e2 * 0.16) * 44)) * 0.85 * smooth(0.06, 0.2, e2)) });
  }
  L.done(b);
}
export function pilea(b, hex) {   // round leaves like coins
  Object.assign(b, ONE); const z = pot(b, hex, 0.075, 0.12), L = new Leaves(), stem = plain('#8aa05a', 0.6);
  for (let i = 0; i < 26; i++) {
    const f = i / 25, a = i * 2.39996, R = 0.03 + 0.1 * Math.sqrt(f), h = z + 0.17 - 0.12 * f ** 1.3 + 0.02 * rnd(), e = [Math.cos(a) * R, Math.sin(a) * R, h], l = 0.05 + 0.022 * rnd(); b.bar([[0, 0, z + 0.03], [e[0] * 0.55, e[1] * 0.55, mix(z + 0.03, h, 0.75)], e], 0.0014, stem, { seg: 6, round: 5 });
    L.add([e[0] - Math.cos(a) * l * 0.3, e[1] - Math.sin(a) * l * 0.3, h + 0.004], [Math.cos(a), Math.sin(a), 0.25 - 0.75 * f], { l, w: l * 0.98, shape: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), hex: '#5d8f45', fold: -0.05, droop: 0.12, n: 10, m: 4, rib: 0.04, dark: 0.75 + 0.32 * (1 - f * 0.5), paint: (t, s, e2) => 1 + 0.35 * (1 - smooth(0, 0.22, Math.hypot(t - 0.3, e2 * 0.5))) });
  }
  L.done(b);
}
export function fern(b, hex) {   // fine fronds that hang over the edge of the pot
  Object.assign(b, ONE); const z = pot(b, hex, 0.1, 0.15), L = new Leaves(), stem = plain('#7c8f4e', 0.6);
  for (let i = 0; i < 30; i++) {
    const f = i / 29, a = i * 2.39996, R = 0.1 + 0.13 * f, h = 0.2 - 0.07 * f + 0.04 * rnd(), p = [0, 0.3, 0.6, 1].map((u) => [Math.cos(a) * (0.012 + R * u ** 1.25), Math.sin(a) * (0.012 + R * u ** 1.25), z + h * Math.sin(u * (1.75 + 0.75 * f))]), k = curveOf(p); b.bar(p, (t) => 0.0014 - 0.0008 * t, stem, { seg: 9, round: 4 });
    for (let j = 0; j < 22; j++) for (const q of [-1, 1]) { const t = 0.1 + (0.9 * j) / 22, o = k.getPointAt(t), g = k.getTangentAt(t), sd = new THREE.Vector3().crossVectors(g, UP).normalize(); L.add(planOf(o), planOf(g.clone().multiplyScalar(0.3).addScaledVector(sd, q)), { l: 0.034 * Math.sin(Math.PI * (0.16 + 0.8 * t)) + 0.004, w: 0.011, shape: LANCE, hex: i % 3 ? '#6c9a49' : '#86b058', fold: 0.1, droop: 0.2, n: 2, m: 1, rib: 0.05, dark: 0.62 + 0.45 * t }); }
  }
  L.done(b);
}

// ---------- for the cats. b.perch = places where a cat sits: [x, y, z, direction that it looks in degrees, poses]
const rope = (hex = '#ecd9b6') => cloth(hex, 'rope', { bumpScale: 1.6 });
const bedOf = (b, x, y, z, r, hex) => { b.lathe([[0, z], [r - 0.01, z], [r, z + 0.02], [r + 0.004, z + 0.055], [r - 0.02, z + 0.078], [r - 0.055, z + 0.06], [r - 0.075, z + 0.034], [r * 0.4, z + 0.03], [0, z + 0.03]], cloth(hex, 'pile'), x, y, { solid: false, crease: 1.4 }); return z + 0.032; };   // a soft round bed with a thick edge
const front = (b, mat, x0, x1, z0, z1, y, [hx, hz, r]) => {   // a panel with a round opening, and a ring round it
  const s = new THREE.Shape([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector2(x, z))), h = new THREE.Path(); h.absarc(hx, hz, r, 0, tau, true); s.holes.push(h);
  b.mesh(dress(new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false, curveSegments: 40 }), mat.userData.size, 1, 0.5), mat, 0, y + 0.016, 0); b.mesh(new THREE.TorusGeometry(r, 0.0075, 10, 64), mat, hx, y, hz);
};
export function catStep(b, hex, { w = 0.32, d = 0.26 } = {}) {   // a shelf on the wall with a soft mat; the wall is at y = 0
  const m = wood(hex), t = 0.026; b.wall = true; b.box(-w / 2, -d, 0, w / 2, 0, t, m, { r: 0.008 }); b.box(-w / 2 + 0.03, -0.03, -0.045, w / 2 - 0.03, 0, 0, m, { r: 0.004, solid: false });
  b.box(-w / 2 + 0.018, -d + 0.018, t, w / 2 - 0.018, -0.02, t + 0.013, cloth('#b9b29f', 'pile'), { r: 0.006, solid: false }); const z = t + 0.013;
  if (w > 0.9) b.perch.push([-w / 2 + 0.27, -d / 2, z, -90, ['sit', 'sleep']], [w / 2 - 0.28, -d / 2, z, -90, ['sleep', 'sit']]); else b.perch.push([0, -d / 2, z, -90, w > 0.45 ? ['sleep', 'sit'] : ['sit']]);
}
export function catTree(b, hex, { kind = 'tall' } = {}) {   // oak and sisal rope
  const m = wood(hex), r = rope(), o = { solid: false };
  if (kind === 'post') { b.box(-0.2, -0.2, 0, 0.2, 0.2, 0.03, m, { r: 0.012 }); b.cyl(0, 0, 0.03, 0.72, 0.052, r); b.lathe([[0, 0.72], [0.066, 0.72], [0.07, 0.726], [0.07, 0.742], [0.062, 0.75], [0, 0.75]], m, 0, 0, o); return; }
  if (kind === 'window') {   // a thick post with a round bed: high enough to look over the window sill
    b.lathe([[0, 0], [0.235, 0], [0.24, 0.006], [0.24, 0.026], [0.232, 0.034], [0, 0.034]], m, 0, 0, { along: 0, seg: 72 }); b.cyl(0, 0, 0.034, 0.74, 0.07, r); b.lathe([[0, 0.74], [0.2, 0.74], [0.214, 0.752], [0.214, 0.764], [0.206, 0.772], [0, 0.772]], m, 0, 0, { along: 0, seg: 72 });
    b.perch.push([0, 0, bedOf(b, 0, 0, 0.772, 0.2, '#cfc5b4'), 90, ['sit', 'sleep']]); return;
  }
  const x = 0.27, y = 0.24; b.box(-x, -y, 0, x, y, 0.03, m, { r: 0.012 });   // tall: a cave below, a shelf in the middle, a round bed on top
  const zc = 0.36, x0 = -x + 0.02, x1 = 0.14; b.solid(x0, -y + 0.02, 0.03, x1, y - 0.02, zc); for (const q of [x0, x1 - 0.018]) b.box(q, -y + 0.036, 0.03, q + 0.018, y - 0.02, zc - 0.02, m, { ...o, along: 'z' }); b.box(x0, y - 0.034, 0.03, x1, y - 0.02, zc - 0.02, m, o); b.box(x0 - 0.008, -y + 0.012, zc - 0.02, x1 + 0.008, y - 0.012, zc, m, { ...o, r: 0.006 });
  front(b, m, x0, x1, 0.03, zc - 0.02, -y + 0.02, [(x0 + x1) / 2, 0.185, 0.105]); b.box(x0 + 0.02, -y + 0.04, 0.03, x1 - 0.02, y - 0.04, 0.06, cloth('#cfc5b4', 'pile'), { ...o, r: 0.012 });
  b.cyl(0.205, 0.1, 0.03, 1.1, 0.045, r); b.cyl(-0.17, -0.1, zc, 0.7, 0.04, r); b.cyl(-0.17, 0.12, zc, 1.1, 0.04, r);
  b.box(-x, -y + 0.02, 0.7, 0.06, 0.06, 0.725, m, { r: 0.01 }); b.box(-x + 0.02, -y + 0.04, 0.725, 0.04, 0.04, 0.742, cloth('#b9b29f', 'pile'), { ...o, r: 0.008 });
  b.box(-x, -0.06, 1.1, x, y, 1.126, m, { r: 0.012 }); const z = bedOf(b, 0.02, 0.09, 1.126, 0.155, '#cfc5b4');
  b.perch.push([0.02, 0.09, z, -90, ['sit', 'sleep']], [-0.105, -0.08, 0.742, -90, ['sit', 'sleep']]);
}
export function litterBox(b, hex, { w = 0.8, d = 0.48, h = 0.56 } = {}) {   // a closed cabinet: a ribbed door in front of the litter tray, a round way in, and air slots at the side
  const m = wood(hex), t = 0.02, z0 = 0.07, y0 = -d / 2, mid = -0.02, o = { solid: false }; carcass(b, m, w, d, z0, h, { t });
  b.box(-w / 2 + t, y0 + 0.012, z0 + t, mid, y0 + 0.03, h - t, m, { ...o, along: 'z' }); b.ribs(-w / 2 + t + 0.002, mid - 0.002, z0 + t + 0.003, h - t - 0.003, y0 + 0.012, m); b.box(mid, y0 + 0.004, z0 + t, mid + 0.014, d / 2 - 0.01, h - t, m, { ...o, along: 'z' });
  front(b, m, mid + 0.014, w / 2 - t, z0 + t, h - t, y0 + 0.006, [(mid + w / 2) / 2 - 0.002, 0.285, 0.118]); b.box(mid + 0.03, y0 + 0.04, z0 + t, w / 2 - t - 0.01, d / 2 - 0.03, z0 + t + 0.008, cloth('#8b8a80', 'weave'), o);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.box(s * (w / 2 + 0.0004) - 0.001, -0.09, h - 0.1 - i * 0.022, s * (w / 2 + 0.0004) + 0.001, 0.09, h - 0.092 - i * 0.022, plain('#2b2622'), { ...o, r: 0.0005 });
  b.box(-w / 2 + 0.03, y0 + 0.035, 0, w / 2 - 0.03, d / 2 - 0.02, z0, m, o); b.perch.push([0.12, 0.02, h, -90, ['sit', 'sleep']]);
}
export function feeder(b, hex) {   // food and water: two ceramic bowls in an oak stand, on a mat
  const m = wood(hex), o = { solid: false }, h = 0.11; b.box(-0.29, -0.19, 0.001, 0.29, 0.12, 0.005, cloth('#8f9a80', 'weave'), { ...o, r: 0.002 }); b.box(-0.23, -0.1, h - 0.02, 0.23, 0.1, h, m, { r: 0.008, solid: false }); for (const s of [-1, 1]) b.box(s * 0.19 - 0.011, -0.085, 0.005, s * 0.19 + 0.011, 0.085, h - 0.02, m, { ...o, along: 'y' }); b.solid(-0.23, -0.1, 0, 0.23, 0.1, h + 0.02);
  for (const s of [-1, 1]) b.lathe([[0, h - 0.004], [0.05, h - 0.004], [0.07, h + 0.004], [0.079, h + 0.026], [0.075, h + 0.028], [0.069, h + 0.018], [0.055, h + 0.004], [0, h + 0.002]], std({ color: '#efe8da', roughness: 0.35 }), s * 0.105, 0, { ...o, seg: 56, crease: 1.2 });
  b.cyl(0.105, 0, h + 0.003, h + 0.018, 0.067, std({ color: '#aebcbc', roughness: 0.04, envMapIntensity: 1.3 }), o); const food = plain('#8a5f3d', 0.85); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.052 * Math.sqrt(i / 46); b.mesh(new THREE.SphereGeometry(0.0058, 7, 5), food, -0.105 + Math.cos(a) * r, Math.sin(a) * r, h + 0.012 + 0.006 * (1 - i / 46) + rnd() * 0.004); }
}
export function towels(b, hex) {   // a rail with two towels; the wall is at y = 0, the rail 62 cm wide
  const s = steel(), z = 0.66, o = { solid: false }; b.wall = true; b.bar([[-0.31, -0.07, z], [0.31, -0.07, z]], 0.008, s, { seg: 2 }); for (const x of [-0.3, 0.3]) { b.rod([x, -0.07, z], [x, 0, z], 0.007, s); b.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 24), s, x, -0.004, z).rotation.x = Math.PI / 2; }
  for (const [x, w, drop, c] of [[-0.14, 0.27, 0.6, hex], [0.16, 0.22, 0.44, '#d8cdb9']]) for (const [k, l] of [[-1, drop], [1, drop * 0.8]]) b.box(x - w / 2, -0.07 + k * 0.012 - 0.008, z - l, x + w / 2, -0.07 + k * 0.012 + 0.008, z + 0.012, cloth(c, 'pile', { bumpScale: 1.2 }), { ...o, r: 0.0075, along: 'x', puff: [0.002, 0.003, 0] });
  b.solid(-0.31, -0.1, z - 0.6, 0.31, 0, z + 0.02);
}
export function shelfBooks(b) {   // the books on the two shelves over the desk (the shelves are part of the building); along x, backs towards -y
  const o = [-0.2, 0.0]; books(b, -0.86, -0.28, o[0], 0, 0.17, 0.27); stack(b, -0.1, -0.11, 0, 4); vase(b, 'round', '#8f9a80', 0.12, -0.12, 0, 0.9); books(b, 0.3, 0.86, o[0], 0, 0.17, 0.26);
  const z = 0.36; books(b, -0.84, -0.5, o[0], z, 0.17, 0.26); vase(b, 'tall', '#d9cfbf', -0.34, -0.12, z, 0.95); twigs(b, -0.34, -0.12, z + 0.21, 4, 0.2); books(b, -0.1, 0.42, o[0], z, 0.17, 0.27); stack(b, 0.66, -0.11, z, 3); vase(b, 'low', '#a9634a', 0.66, -0.11, z + 0.07, 0.6);
}
export function rungTowels(b) {   // two folded towels over a bar of the towel radiator; the bar is at zero, the front towards +y
  for (const [x, w, l, c] of [[-0.095, 0.2, 0.52, '#8f9a80'], [0.1, 0.17, 0.4, '#e2d8c6']]) for (const [y, k] of [[0.026, 1], [-0.006, 0.6]]) b.box(x - w / 2, y - 0.009, -l * k, x + w / 2, y + 0.009, 0.018, cloth(c, 'pile', { bumpScale: 1.2 }), { solid: false, r: 0.0085, along: 'x', puff: [0.003, 0.004, 0] });
}
