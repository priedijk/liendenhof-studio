// Home studio: replace and add furniture, hang your own artwork, switch and compare styles, and keep versions.
// index.html owns the walk-through; it calls setupStudio() once and passes the parts of it that this file needs.
//
// Plan coordinates: x east, y north, z up, in metres. In three.js that is (x, z, -y).
// Every piece in CATALOG is built with its front towards -y; FRONT turns it to the direction the original piece faces.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PREFIX = 'home-studio-';
const PIECES_KEY = PREFIX + 'pieces-v1', ART_KEY = PREFIX + 'art-v1', PRINTS_KEY = PREFIX + 'prints-v1';
const LOOKS_KEY = PREFIX + 'looks', BOOT_KEY = PREFIX + 'boot', STYLE_KEY = PREFIX + 'style';
const NOT_IN_LOOK = new Set([LOOKS_KEY, BOOT_KEY, PREFIX + 'cat-names', PREFIX + 'finishes']);
const CEILING = 2.6;

// ---------- materials
const FABRICS = [['Oat', '#cfc5b4'], ['Ivory', '#e6dfd2'], ['Sage', '#929c83'], ['Olive', '#66694b'], ['Terracotta', '#a9634a'], ['Rust', '#b4542b'],
  ['Ochre', '#b98d4a'], ['Dusty blue', '#7f929e'], ['Teal', '#1f5a5c'], ['Plum', '#6d3148'], ['Navy', '#33425a'], ['Grey', '#8b8a87'], ['Charcoal', '#454547']];
const WOODS = [['Light oak', '#c3a079'], ['Natural oak', '#a98258'], ['Walnut', '#6b4832'], ['White', '#ece9e2'], ['Black', '#2b2927']];
const TONES = { fabric: FABRICS, wood: WOODS };

function canvasTexture(size, draw, color = true) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  draw(cv.getContext('2d'), size);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let weave = null, grain = null;
function weaveTexture() {   // one repeat = 12 cm of cloth
  return weave ||= canvasTexture(256, (g, s) => {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) for (let x = 0; x < s; x += 4) {
      const v = Math.round(205 + rnd() * 50 - ((x + y) / 4 % 2) * 22);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 4, 4);
    }
  });
}
function grainTexture() {   // one repeat = 60 cm along u; the grain runs along u
  return grain ||= canvasTexture(512, (g, s) => {
    g.fillStyle = '#eeeeee'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) {
      const y = rnd() * s, a = 2 + rnd() * 5, p = rnd() * 6.28, v = Math.round(150 + rnd() * 80);
      g.strokeStyle = `rgba(${v},${v},${v},${0.12 + rnd() * 0.25})`; g.lineWidth = 0.6 + rnd() * 2;
      g.beginPath();
      for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin((x / s) * 6.283 + p) * a);   // a full period, so it tiles
      g.stroke();
    }
  });
}
const std = (o) => new THREE.MeshStandardMaterial({ envMapIntensity: 0.32, ...o });
const fabric = (hex) => std({ color: hex, roughness: 0.96, map: weaveTexture() });
const wood = (hex) => std({ color: hex, roughness: 0.55, map: grainTexture() });
const metal = (hex = '#26262a') => std({ color: hex, roughness: 0.42, metalness: 0.55 });
const plain = (hex, roughness = 0.8) => std({ color: hex, roughness });

// UVs in metres on each side, so cloth and wood grain keep their real size; u follows the longest side of the box
function metricUV(geo, scale, along) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  const axis = ['x', 'y', 'z'], get = (a, i, k) => (k === 'x' ? a.getX(i) : k === 'y' ? a.getY(i) : a.getZ(i));
  for (let i = 0; i < p.count; i++) {
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const flat = axis.filter((_, k) => k !== a.indexOf(Math.max(...a)));
    if (flat[1] === along) flat.reverse();
    uv.setXY(i, get(p, i, flat[0]) / scale, get(p, i, flat[1]) / scale);
  }
  uv.needsUpdate = true;
}

class Build {   // collects meshes and the solid parts [x0, y0, x1, y1, z0, z1, blocksCats]
  constructor() { this.group = new THREE.Group(); this.parts = []; this.size = null; this.lamp = null; }
  mesh(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, z, -y); this.group.add(m); return m;
  }
  solid(x0, y0, z0, x1, y1, z1) { this.parts.push([x0, y0, x1, y1, z0, z1, z0 < 0.3 ? 1 : 0]); }
  box(x0, y0, z0, x1, y1, z1, mat, { r = 0.004, solid = true } = {}) {
    const w = x1 - x0, d = y1 - y0, h = z1 - z0, round = Math.min(r, w / 2.01, d / 2.01, h / 2.01);
    const geo = new RoundedBoxGeometry(w, h, d, r > 0.01 ? 4 : 1, round);
    if (mat.map) metricUV(geo, mat.userData.size || (mat.map === weave ? 0.12 : 0.6), w >= d && w >= h ? 'x' : d >= h ? 'z' : 'y');
    if (solid) this.solid(x0, y0, z0, x1, y1, z1);
    return this.mesh(geo, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }
  cyl(x, y, z0, z1, r, mat, { top = r, solid = true, open = false } = {}) {
    const geo = new THREE.CylinderGeometry(top, r, z1 - z0, 40, 1, open);
    if (mat.map) { geo.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2; }); geo.attributes.uv.needsUpdate = true; }
    const q = Math.max(r, top) * 0.9;   // a circle as a slightly smaller square
    if (solid) this.solid(x - q, y - q, z0, x + q, y + q, z1);
    return this.mesh(geo, mat, x, y, (z0 + z1) / 2);
  }
  rod(a, b, r, mat) {   // a round bar from a to b, each [x, y, z]; decoration only, not solid
    const A = new THREE.Vector3(a[0], a[2], -a[1]), B = new THREE.Vector3(b[0], b[2], -b[1]), d = B.clone().sub(A);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), mat);
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    this.group.add(m); return m;
  }
  legs(w, d, h, r, mat, inset = 0.05) {
    for (const x of [-w / 2 + inset, w / 2 - inset]) for (const y of [-d / 2 + inset, d / 2 - inset])
      this.box(x - r, y - r, 0, x + r, y + r, h, mat);
  }
}

// ---------- the furniture: sizes are common shop sizes, not one brand's product
function sofa(b, hex, { w, d = 0.94, arm = 0.18, seats = 3, chaise = '', long = 1.6 }) {
  const f = fabric(hex), leg = wood('#5b4231'), x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, back = 0.2;
  b.box(x0, y0, 0.14, x1, y1, 0.31, f, { r: 0.03 });
  b.box(x0, y1 - back, 0.31, x1, y1, 0.78, f, { r: 0.06 });
  for (const [a, c, side] of [[x0, x0 + arm, 'left'], [x1 - arm, x1, 'right']])
    b.box(a, chaise === side ? y0 + 0.1 : y0, 0.31, c, y1 - back, 0.6, f, { r: 0.05 });
  const inner = (w - 2 * arm) / seats;
  for (let i = 0; i < seats; i++) {
    const a = x0 + arm + i * inner;
    b.box(a + 0.004, y0 + 0.01, 0.31, a + inner - 0.004, y1 - back, 0.46, f, { r: 0.045 });
    const c = b.box(a + 0.02, y1 - back - 0.19, 0.46, a + inner - 0.02, y1 - back + 0.02, 0.86, f, { r: 0.08 });
    c.rotation.x = -0.16;
  }
  if (chaise) {
    const a = chaise === 'left' ? x0 : x1 - arm - inner, c = a + arm + inner, e = y1 - long;
    b.box(a, e, 0.14, c, y0 + 0.02, 0.31, f, { r: 0.03 });
    b.box(a + 0.005, e + 0.01, 0.31, c - 0.005, y0 + 0.03, 0.46, f, { r: 0.045 });
    for (const x of [a + 0.07, c - 0.07]) b.cyl(x, e + 0.07, 0, 0.14, 0.018, leg);
  }
  for (const x of [x0 + 0.08, x1 - 0.08]) for (const y of [y0 + 0.08, y1 - 0.08]) b.cyl(x, y, 0, 0.14, 0.018, leg);
}
function woodSofa(b, hex, { w, d = 0.82, seats = 2, timber = '#6b4832' }) {   // loose cushions in an open wooden frame
  const f = fabric(hex), m = wood(timber), x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  for (const x of [x0, x1 - 0.05]) {
    b.box(x, y0 + 0.02, 0, x + 0.05, y0 + 0.07, 0.56, m); b.box(x, y1 - 0.09, 0, x + 0.05, y1 - 0.04, 0.56, m);
    b.box(x - 0.005, y0, 0.56, x + 0.055, y1 - 0.02, 0.6, m, { r: 0.015 });
  }
  b.box(x0 + 0.05, y0 + 0.03, 0.24, x1 - 0.05, y0 + 0.07, 0.31, m); b.box(x0 + 0.05, y1 - 0.12, 0.24, x1 - 0.05, y1 - 0.08, 0.31, m);
  const rail = b.box(x0 + 0.05, y1 - 0.1, 0.31, x1 - 0.05, y1 - 0.06, 0.74, m); rail.rotation.x = -0.14;
  const each = (w - 0.12) / seats;
  for (let i = 0; i < seats; i++) {
    const a = x0 + 0.06 + i * each;
    b.box(a + 0.003, y0 + 0.01, 0.3, a + each - 0.003, y1 - 0.2, 0.44, f, { r: 0.04 });
    const c = b.box(a + 0.006, y1 - 0.25, 0.42, a + each - 0.006, y1 - 0.1, 0.84, f, { r: 0.05 }); c.rotation.x = -0.16;
  }
}
function tableRound(b, hex, { d, h, thick = 0.03, foot = 'pedestal' }) {
  const m = wood(hex), r = d / 2;
  b.cyl(0, 0, h - thick, h, r, m);
  if (foot === 'pedestal') { b.cyl(0, 0, 0.02, h - thick, 0.05, metal()); b.cyl(0, 0, 0, 0.02, r * 0.5, metal()); }
  else if (foot === 'drum') b.cyl(0, 0, 0, h - thick, r * 0.72, m);
  else for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + 0.5, x = Math.cos(a) * r * 0.75, y = Math.sin(a) * r * 0.75;
    b.cyl(x, y, 0, h - thick, 0.018, m);
  }
}
function tableRect(b, hex, { w, d, h, thick = 0.03, frame = 'wood' }) {
  const m = wood(hex), leg = frame === 'wood' ? m : metal();
  b.box(-w / 2, -d / 2, h - thick, w / 2, d / 2, h, m, { r: 0.006 });
  b.legs(w, d, h - thick, frame === 'wood' ? 0.03 : 0.018, leg, 0.07);
}
function chairShell(b, hex) {
  const f = fabric(hex), leg = metal();
  b.box(-0.24, -0.24, 0.42, 0.24, 0.22, 0.49, f, { r: 0.034 });
  const back = b.box(-0.24, 0.18, 0.47, 0.24, 0.25, 0.83, f, { r: 0.034 }); back.rotation.x = -0.12;
  for (const x of [-0.18, 0.18]) for (const y of [-0.18, 0.18]) {
    b.rod([x * 0.8, y * 0.8, 0.43], [x * 1.15, y * 1.15, 0], 0.011, leg);
    b.solid(x - 0.02, y - 0.02, 0, x + 0.02, y + 0.02, 0.42);
  }
}
function chairWood(b, hex) {
  const m = wood(hex);
  b.box(-0.22, -0.22, 0.43, 0.22, 0.21, 0.46, m, { r: 0.012 });
  for (const x of [-0.19, 0.19]) { b.cyl(x, -0.19, 0, 0.43, 0.016, m); b.cyl(x, 0.19, 0, 0.82, 0.016, m); }
  b.box(-0.21, 0.175, 0.68, 0.21, 0.2, 0.82, m, { r: 0.01 });
  for (let i = -2; i <= 2; i++) b.rod([i * 0.07, 0.188, 0.46], [i * 0.07, 0.188, 0.68], 0.007, m);
}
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
  return std({ roughness: 1, map: patternTex[name] ||= canvasTexture(512, (g, s) => {
    draw(g, s);
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(rnd() * s, rnd() * s, 2, 2); }   // pile
  }), userData: { size } });
}
function rug(b, hex, { w, d, round = false, pattern = '' }) {
  const f = pattern ? patterned(pattern) : std({ color: hex, roughness: 1, map: weaveTexture() });
  const edge = std({ color: new THREE.Color(hex).multiplyScalar(0.72), roughness: 1, map: weaveTexture() });
  if (round) {
    b.cyl(0, 0, 0.002, 0.018, w / 2, edge, { solid: false }); b.cyl(0, 0, 0.002, 0.02, w / 2 - 0.035, f, { solid: false });
  } else {
    b.box(-w / 2, -d / 2, 0.002, w / 2, d / 2, 0.018, edge, { solid: false });
    b.box(-w / 2 + 0.035, -d / 2 + 0.035, 0.002, w / 2 - 0.035, d / 2 - 0.035, 0.02, f, { solid: false });
  }
  b.size = [-w / 2, -d / 2, w / 2, d / 2];
}
function media(b, hex, { w, h = 0.48, d = 0.4, tv = 0 }) {
  const m = wood(hex), doors = Math.round(w / 0.5), y0 = -d / 2, y1 = d / 2;
  b.box(-w / 2, y0 + 0.02, 0.14, w / 2, y1, h, m, { r: 0.005 });
  for (let i = 0; i < doors; i++) {
    const a = -w / 2 + (i * w) / doors;
    b.box(a + 0.003, y0, 0.15, a + w / doors - 0.003, y0 + 0.02, h - 0.012, m, { solid: false });
  }
  b.legs(w, d, 0.14, 0.014, metal(), 0.08);
  if (tv) {   // on the wall behind the cabinet, like the original; tv = the diagonal in inches
    const tw = tv * 0.0254 * 0.8716 + 0.01, th = tv * 0.0254 * 0.4903 + 0.02, z = 1.02;
    b.box(-tw / 2, y1 - 0.06, z, tw / 2, y1 - 0.02, z + th, plain('#141416', 0.5));
    b.box(-tw / 2 + 0.006, y1 - 0.063, z + 0.012, tw / 2 - 0.006, y1 - 0.06, z + th - 0.006, std({ color: '#050507', roughness: 0.12 }), { solid: false, r: 0.001 });
  }
}
function bed(b, hex, { w, head = 'fabric' }) {   // w = the mattress width
  const body = head === 'fabric' ? fabric(hex) : wood(hex), sheet = fabric('#efece5'), l = 2.0, o = w + 0.08;
  const y1 = l / 2 + 0.08, y0 = -l / 2 - 0.04;
  b.box(-o / 2, y1 - 0.08, 0, o / 2, y1, head === 'fabric' ? 1.15 : 0.95, body, { r: head === 'fabric' ? 0.035 : 0.01 });
  b.box(-o / 2, y0, 0.1, o / 2, y1 - 0.08, 0.3, body, { r: 0.02 });
  for (const x of [-o / 2 + 0.1, o / 2 - 0.1]) b.box(x - 0.03, y0 + 0.07, 0, x + 0.03, y0 + 0.13, 0.1, metal());
  b.box(-w / 2, -l / 2, 0.3, w / 2, l / 2, 0.52, sheet, { r: 0.05 });
  b.box(-w / 2 - 0.02, -l / 2 - 0.01, 0.42, w / 2 + 0.02, l / 2 - 0.6, 0.58, fabric('#dcd5c7'), { r: 0.06 });
  for (const s of [-1, 1]) {
    const p = b.box(s * w / 4 - w * 0.21, l / 2 - 0.5, 0.52, s * w / 4 + w * 0.21, l / 2 - 0.08, 0.66, sheet, { r: 0.065 });
    p.rotation.x = 0.22;
  }
}
function shade(b, x, y, z0, z1, r0, r1) {
  const m = std({ color: '#efe3cb', roughness: 0.9, emissive: '#6b5334', emissiveIntensity: 0.6, side: THREE.DoubleSide });
  b.cyl(x, y, z0, z1, r0, m, { top: r1, open: true, solid: false });
  b.lamp = [x, y, (z0 + z1) / 2];
}
function bookcase(b, hex, { w, h, d = 0.3 }) {
  const m = wood(hex), t = 0.022, rows = Math.round(h / 0.36), y0 = -d / 2, y1 = d / 2;
  b.solid(-w / 2, y0, 0, w / 2, y1, h);
  for (const x of [-w / 2, w / 2 - t]) b.box(x, y0, 0, x + t, y1, h, m, { solid: false });
  b.box(-w / 2, y1 - 0.008, 0, w / 2, y1, h, m, { solid: false });
  const colors = ['#6f7a63', '#b5654a', '#e1d7c3', '#3c4a5c', '#8b8378', '#c69a52', '#2f3031'];
  for (let i = 0; i <= rows; i++) {
    const z = (i * (h - t)) / rows; b.box(-w / 2, y0, z, w / 2, y1, z + t, m, { solid: false });
    if (i === rows) break;
    let x = -w / 2 + t + 0.01 + rnd() * 0.12; const end = w / 2 - t - 0.02 - rnd() * w * 0.4;
    while (x < end) {   // books
      const bw = 0.018 + rnd() * 0.03, bh = 0.19 + rnd() * 0.09;
      b.box(x, y0 + 0.04, z + t, x + bw, y0 + 0.22, z + t + bh, plain(colors[Math.floor(rnd() * colors.length)]), { solid: false, r: 0.001 });
      x += bw + 0.002;
    }
  }
}

const CATALOG = {   // type: { label, variants: { key: [name, tone, default colour, build] } }
  sofa: { label: 'Sofa', variants: {
    three: ['3-seat · 220 cm', 'fabric', 'Oat', (b, c) => sofa(b, c, { w: 2.2 })],
    two: ['2-seat · 170 cm', 'fabric', 'Sage', (b, c) => sofa(b, c, { w: 1.7, seats: 2 })],
    wood: ['Wooden frame · 200 cm', 'fabric', 'Rust', (b, c) => woodSofa(b, c, { w: 2.0, seats: 2 })],
    four: ['Wide · 260 cm', 'fabric', 'Grey', (b, c) => sofa(b, c, { w: 2.6, d: 1.0 })],
    corner_left: ['Chaise left · 260 × 160 cm', 'fabric', 'Oat', (b, c) => sofa(b, c, { w: 2.6, chaise: 'left' })],
    corner_right: ['Chaise right · 260 × 160 cm', 'fabric', 'Oat', (b, c) => sofa(b, c, { w: 2.6, chaise: 'right' })] } },
  armchair: { label: 'Armchair', variants: {
    lounge: ['Armchair · 85 cm', 'fabric', 'Terracotta', (b, c) => sofa(b, c, { w: 0.85, d: 0.85, arm: 0.14, seats: 1 })],
    wood: ['Wooden frame · 72 cm', 'fabric', 'Olive', (b, c) => woodSofa(b, c, { w: 0.72, d: 0.78, seats: 1 })],
    pouf: ['Pouf · Ø 50 cm', 'fabric', 'Ochre', (b, c) => { b.cyl(0, 0, 0, 0.4, 0.25, fabric(c)); }] } },
  coffee: { label: 'Coffee table', variants: {
    round: ['Round · Ø 80 cm', 'wood', 'Light oak', (b, c) => tableRound(b, c, { d: 0.8, h: 0.4, foot: 'three' })],
    drum: ['Drum · Ø 70 cm', 'wood', 'Walnut', (b, c) => tableRound(b, c, { d: 0.7, h: 0.35, foot: 'drum' })],
    rect: ['Rectangle · 110 × 60 cm', 'wood', 'Natural oak', (b, c) => tableRect(b, c, { w: 1.1, d: 0.6, h: 0.4, frame: 'metal' })],
    side: ['Side table · Ø 45 cm', 'wood', 'Black', (b, c) => tableRound(b, c, { d: 0.45, h: 0.5 })] } },
  dining: { label: 'Dining table', variants: {
    round: ['Round · Ø 120 cm', 'wood', 'Light oak', (b, c) => tableRound(b, c, { d: 1.2, h: 0.75 })],
    r140: ['Rectangle · 140 × 80 cm', 'wood', 'Natural oak', (b, c) => tableRect(b, c, { w: 1.4, d: 0.8, h: 0.75 })],
    r160: ['Rectangle · 160 × 85 cm', 'wood', 'Walnut', (b, c) => tableRect(b, c, { w: 1.6, d: 0.85, h: 0.75 })],
    r180: ['Rectangle · 180 × 90 cm', 'wood', 'Light oak', (b, c) => tableRect(b, c, { w: 1.8, d: 0.9, h: 0.75, frame: 'metal' })] } },
  chair: { label: 'Dining chair', variants: {
    shell: ['Upholstered', 'fabric', 'Sage', chairShell],
    wood: ['Wood, spindle back', 'wood', 'Light oak', chairWood] } },
  rug: { label: 'Rug', variants: {
    r160: ['160 × 230 cm', 'fabric', 'Ivory', (b, c) => rug(b, c, { w: 2.3, d: 1.6 })],
    r200: ['200 × 300 cm', 'fabric', 'Oat', (b, c) => rug(b, c, { w: 3.0, d: 2.0 })],
    round: ['Round · Ø 200 cm', 'fabric', 'Terracotta', (b, c) => rug(b, c, { w: 2.0, d: 2.0, round: true })],
    arcs: ['Arcs · 170 × 240 cm', '', '', (b) => rug(b, '#c8a37c', { w: 2.4, d: 1.7, pattern: 'arcs' })],
    diamonds: ['Diamonds · 200 × 300 cm', '', '', (b) => rug(b, '#a8323a', { w: 3.0, d: 2.0, pattern: 'diamonds' })],
    lines: ['Lines · 170 × 240 cm', '', '', (b) => rug(b, '#e9e2d4', { w: 2.4, d: 1.7, pattern: 'lines' })] } },
  media: { label: 'TV cabinet', variants: {
    tv55: ['160 cm · 55-inch TV', 'wood', 'Natural oak', (b, c) => media(b, c, { w: 1.6, tv: 55 })],
    tv65: ['180 cm · 65-inch TV', 'wood', 'Walnut', (b, c) => media(b, c, { w: 1.8, tv: 65 })],
    plain: ['160 cm · no TV', 'wood', 'Light oak', (b, c) => media(b, c, { w: 1.6, h: 0.75 })] } },
  bookcase: { label: 'Bookcase', variants: {
    tall: ['80 × 200 cm', 'wood', 'Light oak', (b, c) => bookcase(b, c, { w: 0.8, h: 2.0 })],
    wide: ['120 × 110 cm', 'wood', 'White', (b, c) => bookcase(b, c, { w: 1.2, h: 1.1 })] } },
  bed: { label: 'Bed', variants: {
    f160: ['160 × 200 cm · upholstered', 'fabric', 'Oat', (b, c) => bed(b, c, { w: 1.6 })],
    f180: ['180 × 200 cm · upholstered', 'fabric', 'Sage', (b, c) => bed(b, c, { w: 1.8 })],
    w160: ['160 × 200 cm · wood', 'wood', 'Natural oak', (b, c) => bed(b, c, { w: 1.6, head: 'wood' })],
    w140: ['140 × 200 cm · wood', 'wood', 'Light oak', (b, c) => bed(b, c, { w: 1.4, head: 'wood' })] } },
  nightstand: { label: 'Nightstand', variants: {
    round: ['Round · Ø 40 cm', 'wood', 'Walnut', (b, c) => tableRound(b, c, { d: 0.4, h: 0.5 })],
    drawer: ['Drawer · 45 × 40 cm', 'wood', 'Light oak', (b, c) => {
      const m = wood(c); b.box(-0.225, -0.18, 0.15, 0.225, 0.2, 0.5, m); b.box(-0.22, -0.2, 0.31, 0.22, -0.18, 0.49, m, { solid: false });
      b.box(-0.22, -0.2, 0.16, 0.22, -0.18, 0.305, m, { solid: false }); b.legs(0.45, 0.4, 0.15, 0.012, metal(), 0.04); }] } },
  lamp: { label: 'Floor lamp', variants: {
    tripod: ['Tripod · 150 cm', 'wood', 'Natural oak', (b, c) => {
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.rod([Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0], [0, 0, 1.2], 0.013, wood(c)); }
      b.solid(-0.2, -0.2, 0, 0.2, 0.2, 1.2); shade(b, 0, 0, 1.2, 1.5, 0.21, 0.15); }],
    arc: ['Arc · 195 cm', 'wood', 'Black', (b, c) => {
      const m = metal(c); b.cyl(0, 0, 0, 0.05, 0.16, m); let p = [0, 0, 0.05];
      for (let i = 1; i <= 14; i++) { const a = (i / 14) * Math.PI * 0.75, q = [0, -0.55 * (1 - Math.cos(a)), 0.05 + 1.9 * Math.sin(Math.min(a, Math.PI / 2)) - Math.max(0, i - 9.3) * 0.045]; b.rod(p, q, 0.011, m); p = q; }
      shade(b, p[0], p[1], p[2] - 0.2, p[2], 0.2, 0.1); }] } },
  desk: { label: 'Desk', variants: {
    d140: ['140 × 70 cm', 'wood', 'Light oak', (b, c) => tableRect(b, c, { w: 1.4, d: 0.7, h: 0.74, frame: 'metal' })],
    d160: ['160 × 80 cm', 'wood', 'Walnut', (b, c) => tableRect(b, c, { w: 1.6, d: 0.8, h: 0.74, frame: 'metal' })] } },
};
// the original pieces: their type and the direction of their front (degrees; 0 = towards -y, 90 = towards +x)
const ORIGINAL = { sofa: ['sofa', -90], rug: ['rug', 0], coffee_table: ['coffee', 0], sideboard: ['media', 90], dining_table: ['dining', 0],
  chair1: ['chair', 180], chair2: ['chair', 0], chair3: ['chair', 180], chair4: ['chair', 0], floor_lamp: ['lamp', -90],
  bed: ['bed', 90], nightstand1: ['nightstand', 90], nightstand2: ['nightstand', 90], desk: ['desk', 90], office_chair: ['', -90] };
const SETS = [['chair1', 'chair2', 'chair3', 'chair4'], ['nightstand1', 'nightstand2']];   // replaced together

const each = (ids, o) => Object.fromEntries(ids.map((i) => [i, o]));
const EVERYTHING = ['sofa', 'rug', 'coffee_table', 'sideboard', 'dining_table', 'chair1', 'chair2', 'chair3', 'chair4', 'floor_lamp', 'plant_big', 'plant_small',
  'bed', 'nightstand1', 'nightstand2', 'desk', 'office_chair', 'cat_tree'];
// The ready-made styles. pieces: as in PIECES_KEY; layout: as index.html saves it; prints: the two frames over the sofa;
// paint: a colour for each room; floor: a key of "floors" in apartment.json. A change here needs new pictures in looks/ (README).
const E = -Math.PI / 2;   // the front of an added piece towards the west
const STYLES = {
  plan: { name: 'My plan' },
  empty: { name: 'Empty', pieces: { gone: EVERYTHING }, paint: { Living: '#f2f2f0', 'Bedroom 1': '#f2f2f0', Study: '#f2f2f0' } },
  minimalist: { name: 'Minimalist', floor: 'pvc_light', prints: ['lines', 'sun'],
    pieces: { swap: { sofa: { v: 'three', c: 'Ivory' }, coffee_table: { v: 'drum', c: 'Light oak' }, rug: { v: 'r200', c: 'Ivory' }, dining_table: { v: 'r140', c: 'Light oak' },
      ...each(SETS[0], { v: 'wood', c: 'Light oak' }), sideboard: { v: 'tv55', c: 'White' }, floor_lamp: { v: 'tripod', c: 'Light oak' },
      bed: { v: 'f180', c: 'Oat' }, ...each(SETS[1], { v: 'drawer', c: 'White' }) } },
    paint: { Living: '#ece7dd', 'Bedroom 1': '#ece7dd', Study: '#ece7dd' } },
  midcentury: { name: 'Mid-century', floor: 'pvc_oak', prints: ['arches', 'shapes'],
    pieces: { swap: { sofa: { v: 'wood', c: 'Rust' }, coffee_table: { v: 'round', c: 'Walnut' }, rug: { v: 'arcs' }, dining_table: { v: 'round', c: 'Walnut' },
      ...each(SETS[0], { v: 'wood', c: 'Walnut' }), sideboard: { v: 'tv55', c: 'Walnut' }, floor_lamp: { v: 'tripod', c: 'Walnut' },
      bed: { v: 'w160', c: 'Walnut' }, ...each(SETS[1], { v: 'round', c: 'Walnut' }) },
      added: [{ id: 'add_mid_chair', type: 'armchair', v: 'wood', c: 'Olive', x: 8.3, y: 9.35, rot: -0.25 }] },
    paint: { Living: '#d9ccb2', 'Bedroom 1': '#a1a189', Study: '#d9ccb2' } },
  maximalist: { name: 'Maximalist', floor: 'pvc_oak', prints: ['shapes', 'arches'],
    pieces: { swap: { sofa: { v: 'three', c: 'Teal' }, coffee_table: { v: 'drum', c: 'Black' }, rug: { v: 'diamonds' }, dining_table: { v: 'round', c: 'Black' },
      ...each(SETS[0], { v: 'shell', c: 'Ochre' }), sideboard: { v: 'tv65', c: 'Walnut' }, floor_lamp: { v: 'arc', c: 'Black' },
      bed: { v: 'f180', c: 'Plum' }, ...each(SETS[1], { v: 'round', c: 'Black' }) },
      added: [{ id: 'add_max_chair', type: 'armchair', v: 'lounge', c: 'Plum', x: 8.3, y: 9.35, rot: -0.25 }] },
    paint: { Living: '#ddb8aa', 'Bedroom 1': '#33545a', Study: '#c0775a' } },
  livework: { name: 'Live & work', floor: 'pvc_greyed', prints: ['lines', 'arches'],
    pieces: { swap: { sofa: { v: 'two', c: 'Dusty blue' }, coffee_table: { v: 'rect', c: 'Natural oak' }, rug: { v: 'lines' }, sideboard: { v: 'tv55', c: 'Natural oak' } },
      gone: ['dining_table', 'chair2', 'chair3', 'chair4', 'floor_lamp'],
      added: [{ id: 'add_work_desk', type: 'desk', v: 'd160', c: 'Natural oak', x: 9.83, y: 5.35, rot: E },
        { id: 'add_work_case', type: 'bookcase', v: 'tall', c: 'Natural oak', x: 10.1, y: 6.62, rot: E }] },
    layout: { chair1: [9.1, 5.35, -90] },
    paint: { Living: '#8fa3b0', Study: '#ece7dd' } },
};
// posters for the frames over the sofa, drawn here so that no picture needs a licence
const POSTERS = {
  arches: ['Arches', (g, w, h) => {
    g.fillStyle = '#20241f'; g.fillRect(0, 0, w, h);
    ['#c9923b', '#e8dcc2', '#b4542b', '#5d6b45'].forEach((c, i) => { const r = w * (0.4 - i * 0.09); g.fillStyle = c; g.beginPath(); g.arc(w / 2, h * 0.5, r, Math.PI, 0); g.lineTo(w / 2 + r, h * 0.9); g.lineTo(w / 2 - r, h * 0.9); g.fill(); }); }],
  sun: ['Sun', (g, w, h) => {
    g.fillStyle = '#efe8db'; g.fillRect(0, 0, w, h); g.fillStyle = '#c98058'; g.beginPath(); g.arc(w * 0.58, h * 0.34, w * 0.2, 0, 7); g.fill();
    ['#cbb89b', '#a89a7d', '#7d7a63'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.6 + i * 0.12) + Math.sin(x / w * 5 + i * 2) * h * 0.04); g.lineTo(w, h); g.fill(); }); }],
  lines: ['Lines', (g, w, h) => {
    g.fillStyle = '#f1ede4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#33302b'; g.lineWidth = w * 0.006;
    for (let i = 0; i < 22; i++) { g.beginPath(); for (let x = w * 0.14; x <= w * 0.86; x += 6) { const t = (x / w - 0.5) * 5; g.lineTo(x, h * (0.22 + i * 0.027) - Math.exp(-t * t) * h * 0.1 * Math.sin(i * 0.5 + 1)); } g.stroke(); } }],
  shapes: ['Shapes', (g, w, h) => {
    g.fillStyle = '#e9d8b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5a5c'; g.fillRect(w * 0.12, h * 0.1, w * 0.42, h * 0.36);
    g.fillStyle = '#b4542b'; g.beginPath(); g.arc(w * 0.64, h * 0.42, w * 0.24, 0, 7); g.fill(); g.fillStyle = '#e0a93f'; g.beginPath(); g.arc(w * 0.36, h * 0.9, w * 0.26, Math.PI, 0); g.fill();
    g.fillStyle = '#33302b'; g.fillRect(w * 0.6, h * 0.64, w * 0.26, h * 0.26); }],
};
async function poster(key) {
  const [name, draw] = POSTERS[key], w = 700, h = 1000, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  return { id: `poster:${key}`, kind: 'image', builtin: true, name, w, h, blob: await new Promise((ok) => cv.toBlob(ok, 'image/png')) };
}

// ---------- files (your pictures and 3D models) stay in this browser, in IndexedDB
let dbReady = null;
function db() {
  return dbReady ||= new Promise((ok, fail) => {
    const r = indexedDB.open('home-studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
  });
}
async function files(mode, fn) {
  const tx = (await db()).transaction('files', mode), req = fn(tx.objectStore('files'));
  return new Promise((ok, fail) => { tx.oncomplete = () => ok(req?.result); tx.onerror = tx.onabort = () => fail(tx.error); });
}
const allFiles = () => files('readonly', (s) => s.getAll());
const putFile = (f) => files('readwrite', (s) => s.put(f));
const dropFile = (id) => files('readwrite', (s) => s.delete(id));
const newId = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; } };
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (_) { return false; } };

export async function setupStudio(ctx) {
  const { $, canvas, camera, movables, modelRoot, scene, me, perches, cats, paintMeshes } = ctx;
  let state = { swap: {}, added: [], gone: [], ...read(PIECES_KEY, {}) };
  let art = read(ART_KEY, []), prints = read(PRINTS_KEY, {});
  const library = new Map((await allFiles().catch(() => [])).map((f) => [f.id, f]));
  for (const k of Object.keys(POSTERS)) library.set(`poster:${k}`, await poster(k));
  let quiet = true;   // while a style loads, nothing is saved or added to the undo list
  const say = (text, bad = false) => { $('studio-msg').textContent = text; $('studio-msg').classList.toggle('bad', bad); };

  // ---------- furniture
  const tone = (kind, name) => (!kind ? '' : /^#/.test(name || '') ? name : (TONES[kind].find((t) => t[0] === name) || TONES[kind][0])[1]);
  const typeOf = (m) => m.type || ORIGINAL[m.id]?.[0] || '';
  const choice = (m) => (m.added ? state.added.find((a) => a.id === m.id) : state.swap[m.id]) || null;
  const saveState = () => write(PIECES_KEY, state);

  async function construct(type, o) {   // o: { v, c, w, d, h, name, file }
    const b = new Build();
    if (o.v === 'size') {
      const [w, d, h] = [o.w, o.d, o.h].map((v) => v / 100);
      b.box(-w / 2, -d / 2, 0, w / 2, d / 2, h, fabric(tone('fabric', o.c)), { r: 0.015 });
    } else if (o.v === 'file') {
      const f = library.get(o.file); if (!f) throw new Error('the 3D file is not in this browser');
      const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await f.blob.arrayBuffer(), '');
      const g = gltf.scene, box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3());
      const k = o.w ? o.w / 100 / size.x : 1, mid = box.getCenter(new THREE.Vector3());
      g.scale.multiplyScalar(k); g.position.add(new THREE.Vector3(-mid.x * k, -box.min.y * k, -mid.z * k));
      g.traverse((q) => { if (q.isMesh) for (const m of [].concat(q.material)) if ('envMapIntensity' in m) m.envMapIntensity = 0.32; });
      b.group.add(g); b.solid(-size.x * k / 2, -size.z * k / 2, 0, size.x * k / 2, size.z * k / 2, size.y * k);
    } else {
      const v = CATALOG[type]?.variants[o.v]; if (!v) throw new Error(`unknown piece ${type}/${o.v}`);
      v[3](b, tone(v[1], o.c || v[2]));
    }
    return b;
  }
  const turnRect = ([a, b, c, d], q) => {   // a rectangle turned by q quarter turns
    for (let i = 0; i < q; i++) [a, b, c, d] = [-d, a, -b, c];
    return [a, b, c, d];
  };
  function dress(m, b, deg) {   // put a built piece on movable m, in place of what it shows now
    const q = ((Math.round(deg / 90) % 4) + 4) % 4;
    undress(m, true);
    b.group.rotation.y = (q * Math.PI) / 2;
    m.node.add(b.group); m.custom = b.group; m.mats = [];
    b.group.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.movable = m; o.castShadow = o.receiveShadow = false;
      for (const mat of [].concat(o.material)) m.mats.push({ mat, emissive: mat.emissive ? mat.emissive.clone() : null });
    });
    m.parts = b.parts.map((p) => [...turnRect(p.slice(0, 4), q), ...p.slice(4)]);
    const all = m.parts.length ? m.parts : [turnRect(b.size, q)];
    m.box = [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[2])), Math.max(...all.map((p) => p[3]))];
    m.h = Math.max(0.02, ...m.parts.map((p) => p[5]));
    m.lampAt = b.lamp ? [...turnRect([b.lamp[0], b.lamp[1], b.lamp[0], b.lamp[1]], q).slice(0, 2), b.lamp[2]] : null;
    ctx.contactShadow(m); fitPerches(m);
  }
  function undress(m, hideOriginal) {   // remove the custom piece; show or hide the original meshes
    if (m.custom) { m.node.remove(m.custom); m.custom.traverse((o) => o.geometry?.dispose()); m.custom = null; }
    for (const o of m.meshes) o.visible = !hideOriginal;
    if (m.shadow) { m.node.remove(m.shadow); m.shadow = null; }
    m.gone = false;
    if (!hideOriginal) {
      Object.assign(m, { parts: m.was.parts, box: m.was.box, h: m.was.h, mats: m.was.mats, lampAt: null });
      ctx.contactShadow(m); fitPerches(m);
    }
  }
  function takeAway(m) { undress(m, true); m.gone = true; m.parts = []; m.mats = []; fitPerches(m); }
  function fitPerches(m) {   // the cats use a spot only when the new piece has a surface there, at its new height
    for (const p of perches) {
      if (p.mv !== m) continue;
      const original = !m.custom && !m.gone, [x, y] = p.local0;
      const under = m.parts.filter((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
      const top = Math.max(0, ...under.map((q) => q[5]));
      p.off = !original && !(top > 0.25 && top < 0.7);
      p.local = [x, y, original || p.off ? p.local0[2] : top];
      if (p.off) for (const c of cats) if (c.at === p) ctx.leavePerch(c, 'rest');
    }
  }
  function settle(m) {   // the nearest place where m fits: its own angle first, then quarter turns
    for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) for (let r = 0; r <= 2.4; r += 0.06) {
      const n = r ? Math.ceil((2 * Math.PI * r) / 0.12) : 1;
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n, x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r;
        if (ctx.fits(m, x, y, m.rot + turn)) { m.x = x; m.y = y; m.rot += turn; return true; }
      }
    }
    return false;
  }
  function refresh() { ctx.refreshCollision(); ctx.saveLayout(); }
  const groupOf = (m) => (SETS.find((s) => s.includes(m.id)) || [m.id]).map((id) => movables.find((k) => k.id === id)).filter(Boolean);

  async function replace(m, o) {   // o = null: the original piece back
    const list = m.added ? [m] : groupOf(m), before = list.map((k) => ({ k, x: k.x, y: k.y, rot: k.rot, o: choice(k), gone: k.gone }));
    try {
      for (const k of list) {
        if (k.gone && k !== m) continue;
        await show(k, o); if (!settle(k)) throw new Error('it does not fit here; move other furniture first');
        ctx.placeNode(k); ctx.refreshCollision();
      }
    } catch (err) {
      for (const b of before) { await show(b.k, b.o); if (b.gone) takeAway(b.k); Object.assign(b.k, { x: b.x, y: b.y, rot: b.rot }); ctx.placeNode(b.k); }
      ctx.refreshCollision(); ctx.pick(m); say(`Not replaced: ${err.message}.`, true); return false;
    }
    for (const k of list) {
      if (k.gone) continue;
      if (k.added) Object.assign(choice(k), o);
      else if (o) state.swap[k.id] = { ...o }; else delete state.swap[k.id];
    }
    refresh(); ctx.pick(m); say(`${nameOf(m)} is in place.`); return true;
  }
  async function show(m, o) {
    if (!o) return undress(m, false);
    dress(m, await construct(typeOf(m), o), m.added ? 0 : ORIGINAL[m.id]?.[1] || 0);
  }
  const nameOf = (m) => {
    const o = choice(m), type = CATALOG[typeOf(m)]?.label || m.label;
    if (!o) return m.label;
    if (o.v === 'size' || o.v === 'file') return o.name || type;
    return `${type}, ${CATALOG[typeOf(m)].variants[o.v][0]}`;
  };
  function makeMovable(a) {
    const node = new THREE.Group(); node.name = `Move_${a.id}`; modelRoot.add(node);
    const m = { id: a.id, type: a.type, label: a.name || CATALOG[a.type]?.label || 'Piece', node, added: true, origin: [a.x, a.y],
      x: a.x, y: a.y, rot: a.rot || 0, box: [0, 0, 0, 0], parts: [], h: 0, mats: [], meshes: [], was: null };
    movables.push(m); return m;
  }
  function forget(m) { undress(m, true); modelRoot.remove(m.node); movables.splice(movables.indexOf(m), 1); state.added = state.added.filter((a) => a.id !== m.id); }
  async function add(type, o) {
    const a = { id: newId('add_'), type, ...o, x: me.x + Math.cos(me.yaw) * 1.4, y: me.y + Math.sin(me.yaw) * 1.4, rot: 0 };
    state.added.push(a);
    const m = makeMovable(a);
    try {
      await show(m, a);
      m.rot = Math.round((me.yaw - Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2);   // its front towards you
      if (!settle(m)) throw new Error('there is no free space near you');
    } catch (err) { forget(m); ctx.refreshCollision(); say(`Not added: ${err.message}.`, true); return null; }
    ctx.placeNode(m); refresh(); ctx.setMoveMode(true); ctx.pick(m); say(`${nameOf(m)} is added. Drag it to its place.`);
    return m;
  }
  function remove(m) {
    ctx.pick(null);
    if (m.added) forget(m); else { takeAway(m); state.gone = [...new Set([...state.gone, m.id])]; delete state.swap[m.id]; }
    refresh(); say(`${m.label} is removed. Undo brings it back.`);
  }
  function resetPieces() {
    for (const m of [...movables]) { if (m.added) forget(m); else if (m.custom || m.gone) undress(m, false); }
    state = { swap: {}, added: [], gone: [] };
  }
  ctx.hooks.save = () => {   // index.html saves the moved originals; the added pieces carry their own place
    if (quiet) return;
    for (const m of movables) if (m.added) { const a = choice(m); if (a) Object.assign(a, { x: +m.x.toFixed(3), y: +m.y.toFixed(3), rot: +m.rot.toFixed(4) }); }
    saveState(); commit();
  };
  ctx.hooks.reset = resetPieces;

  for (const m of movables) {
    if (m.node.isMesh) {   // a piece of one material is a bare mesh: wrap it, or hiding it would hide its replacement too
      const inner = m.node, box = new THREE.Group(); if (m.shadow) box.add(m.shadow);
      box.name = inner.name; inner.name += '_original'; inner.parent.add(box); box.add(inner);
      inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); m.node = box;
    }
    m.meshes = []; m.node.traverse((o) => { if (o.isMesh && o !== m.shadow) m.meshes.push(o); });
    m.was = { parts: m.parts, box: m.box, h: m.h, mats: m.mats };
  }
  for (const p of perches) if (p.local) p.local0 = [...p.local];
  async function loadPieces(layout, fit) {   // show the pieces of `state`; fit: a ready-made style may move a piece a little
    for (const m of [...movables]) {
      if (m.added) { undress(m, true); modelRoot.remove(m.node); movables.splice(movables.indexOf(m), 1); continue; }
      if (m.custom || m.gone) undress(m, false);
      const p = layout[m.id] || [...m.origin, 0]; Object.assign(m, { x: p[0], y: p[1], rot: ((p[2] || 0) * Math.PI) / 180 });
    }
    for (const id of state.gone) { const m = movables.find((k) => k.id === id); if (m) takeAway(m); }
    for (const [id, o] of Object.entries(state.swap)) {
      const m = movables.find((k) => k.id === id); if (!m) continue;
      try { await show(m, o); } catch (err) { console.warn('studio: kept the original', id, err); }
    }
    for (const a of [...state.added]) {
      const m = makeMovable(a);
      try { await show(m, a); } catch (err) { console.warn('studio: skipped', a, err); forget(m); }
    }
    if (fit) {
      ctx.hooks.ignoreMe = true;
      for (const m of movables) if (!m.gone && !ctx.fits(m, m.x, m.y, m.rot) && !settle(m)) console.warn('studio: no free place for', m.id);
      ctx.hooks.ignoreMe = false;
      for (const m of movables) if (m.added) Object.assign(choice(m), { x: m.x, y: m.y, rot: m.rot });
    }
    for (const m of movables) ctx.placeNode(m);
    ctx.refreshCollision();
  }
  await loadPieces(read(ctx.LAYOUT_KEY, {}), false);

  // ---------- furniture panel
  const pieceSel = $('st-variant'), colours = $('st-colours'), addSel = $('st-add');
  for (const [type, c] of Object.entries(CATALOG)) {
    const g = document.createElement('optgroup'); g.label = c.label;
    for (const [v, d] of Object.entries(c.variants)) g.append(new Option(`${c.label} · ${d[0]}`, `${type}/${v}`));
    addSel.append(g);
  }
  const own = document.createElement('optgroup'); own.label = 'Your own';
  own.append(new Option('A block with your sizes', '/size'), new Option('A 3D file (.glb)', '/file')); addSel.append(own);
  let pending = null;   // { target: movable or null, mode: 'size' | 'file' } while the size form is open
  function showPiece(m) {
    $('st-piece').hidden = !m; $('st-none').hidden = !!m;
    if (!m) { if (pending?.target) closeForm(); return; }
    const o = choice(m), type = typeOf(m), kinds = CATALOG[type]?.variants || {};
    $('st-name').textContent = / cm/.test(nameOf(m)) ? nameOf(m) : `${nameOf(m)} · ${Math.round((m.box[2] - m.box[0]) * 100)} × ${Math.round((m.box[3] - m.box[1]) * 100)} cm`;
    pieceSel.replaceChildren();
    if (!m.added) pieceSel.append(new Option('Original', ''));
    for (const [v, d] of Object.entries(kinds)) pieceSel.append(new Option(d[0], v));
    if (m.id !== 'cat_tree') pieceSel.append(new Option('Your sizes…', 'size'), new Option('Your 3D file (.glb)…', 'file'));
    pieceSel.value = o?.v || '';
    colours.replaceChildren();
    const kind = !o || o.v === 'file' ? '' : o.v === 'size' ? 'fabric' : kinds[o.v][1];
    if (kind) for (const [name, hex] of TONES[kind]) {
      const b = document.createElement('button'); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name);
      b.style.background = hex; b.setAttribute('aria-pressed', name === (o.c || kinds[o.v]?.[2] || 'Oat'));
      b.addEventListener('click', () => replace(m, { ...o, c: name }));
      colours.append(b);
    }
  }
  function openForm(target, mode) {
    pending = { target, mode }; $('st-form').hidden = false;
    $('st-file-row').hidden = mode !== 'file'; $('st-d').parentElement.hidden = $('st-h').parentElement.hidden = mode === 'file';
    $('st-w').placeholder = mode === 'file' ? 'as file' : ''; $('st-w').required = mode === 'size';
    $('st-d').required = $('st-h').required = mode === 'size'; $('st-glb').required = mode === 'file';
    $('st-label').focus();
  }
  function closeForm() { pending = null; $('st-form').hidden = true; $('st-form').reset(); }
  pieceSel.addEventListener('change', () => {
    const m = ctx.picked(), v = pieceSel.value; if (!m) return;
    if (v === 'size' || v === 'file') return openForm(m, v);
    closeForm(); replace(m, v ? { v, c: CATALOG[typeOf(m)].variants[v][2] } : null);
  });
  $('st-add-btn').addEventListener('click', () => {
    const [type, v] = addSel.value.split('/');
    if (v === 'size' || v === 'file') return openForm(null, v);
    add(type, { v, c: CATALOG[type].variants[v][2] });
  });
  $('st-remove').addEventListener('click', () => { const m = ctx.picked(); if (m) remove(m); });
  $('st-form-cancel').addEventListener('click', () => { closeForm(); showPiece(ctx.picked()); });
  $('st-form').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!pending) return;
    const { target, mode } = pending, o = { v: mode, name: $('st-label').value.trim() || (mode === 'file' ? 'My 3D piece' : 'My piece') };
    for (const k of ['w', 'd', 'h']) o[k] = parseFloat($(`st-${k}`).value) || 0;
    if (mode === 'file') {
      const f = $('st-glb').files[0]; if (!f) return;
      o.file = newId('glb_'); const rec = { id: o.file, kind: 'glb', name: f.name, blob: f };
      library.set(rec.id, rec);
      try { await putFile(rec); } catch (_) { library.delete(rec.id); return say('The browser could not store the 3D file.', true); }
    } else o.c = 'Oat';
    closeForm();
    const done = target ? await replace(target, o) : await add('', o);
    if (!done && o.file) { library.delete(o.file); dropFile(o.file).catch(() => {}); }
  });
  ctx.hooks.pick = (m) => { showPiece(m); if (m) openSection('furniture'); };
  ctx.hooks.move = (on) => { if (on) setHanging(false); };

  // ---------- artwork on the walls
  const FRAMES = { oak: ['Oak frame', '#b48d62'], black: ['Black frame', '#232325'], white: ['White frame', '#f1efea'], none: ['No frame', null] };
  const wall = /^(Wall |Floor tile wall|Bath wall tile)/, artGroup = new THREE.Group(); scene.add(artGroup);
  const artRay = new THREE.Raycaster(), textures = new Map(); artRay.far = 12;
  const thumbs = new Map();
  let hanging = false, image = null, chosen = null, dragArt = null;

  const urlOf = (id) => { if (!thumbs.has(id) && library.has(id)) thumbs.set(id, URL.createObjectURL(library.get(id).blob)); return thumbs.get(id); };
  function textureOf(id) {
    if (!textures.has(id)) textures.set(id, new Promise((ok, fail) => new THREE.TextureLoader().load(urlOf(id), (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, fail)));
    return textures.get(id);
  }
  const sizeOf = (a) => { const f = library.get(a.img); const w = a.w / 100; return [w, (w * f.h) / f.w]; };
  const outer = (a) => { const [w, h] = sizeOf(a), e = a.frame === 'none' ? 0 : 0.04 + (a.mat ? 0.1 : 0); return [w + e, h + e]; };
  async function drawArt(a) {
    const old = a.node; const [w, h] = sizeOf(a), [ow, oh] = outer(a), g = new THREE.Group(), deep = a.frame === 'none' ? 0.02 : 0.028;
    const tex = await textureOf(a.img);
    const slab = (bw, bh, z, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d), mat); m.position.z = z + d / 2; m.userData.art = a; g.add(m); return m; };
    if (a.frame === 'none') slab(w, h, 0.002, deep, plain('#e9e5dc'));
    else {
      const fm = a.frame === 'oak' ? wood(FRAMES.oak[1]) : plain(FRAMES[a.frame][1], 0.5), t = 0.02;
      for (const s of [-1, 1]) {
        slab(ow, t, 0.002, deep, fm).position.y = (s * (oh - t)) / 2;
        slab(t, oh - 2 * t, 0.002, deep, fm).position.x = (s * (ow - t)) / 2;
      }
      slab(ow - 2 * t, oh - 2 * t, 0.002, 0.012, plain('#f4f1ea', 0.95));
    }
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, roughness: 0.85 }));
    pic.position.z = (a.frame === 'none' ? 0.002 + deep : 0.014) + 0.0015; pic.userData.art = a; g.add(pic);
    Object.defineProperty(a, 'node', { value: g, enumerable: false, configurable: true, writable: true });
    if (old) { artGroup.remove(old); old.traverse((o) => { o.geometry?.dispose(); }); }
    if (!art.includes(a)) return;   // removed while the picture loaded
    artGroup.add(g); seat(a); mark();
  }
  function seat(a) { a.node.position.set(a.x, a.z, -a.y); a.node.rotation.y = Math.atan2(a.nx, -a.ny); }
  function mark() {
    for (const a of art) a.node?.traverse((o) => { if (o.isMesh && o.material.emissive) o.material.emissive.set(hanging && a === chosen ? 0x1c3046 : 0); });
  }
  const aim = (ndc) => artRay.setFromCamera(new THREE.Vector2(...ndc), camera);
  const wallHit = (h) => {
    if (!h?.face || !wall.test(h.object.material?.name || '')) return null;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    if (Math.abs(n.y) > 0.5) return null;
    return { p: h.point, n: new THREE.Vector3(Math.round(n.x), 0, Math.round(n.z)) };
  };
  const solidMeshes = () => { const l = []; modelRoot.traverseVisible((o) => { if (o.isMesh && !/^(Glass|Outside_)/.test(o.material.name || '')) l.push(o); }); return l; };
  let targets = [];
  function wallAt(ndc) { aim(ndc); return wallHit(artRay.intersectObjects(targets, false)[0]); }
  function fitsWall(a, p, n) {   // all four corners must lie on the same flat wall, clear of the floor, the ceiling and other artwork
    const [w, h] = outer(a), side = new THREE.Vector3(n.z, 0, -n.x), back = n.clone().negate();
    let z = Math.abs(p.y - 1.5) < 0.05 ? 1.5 : p.y;   // snap the centre to 1.50 m, a common hanging height
    z = Math.min(CEILING - 0.04 - h / 2, Math.max(0.04 + h / 2, z));
    if (h > CEILING - 0.08) return null;
    const c = new THREE.Vector3(p.x, z, p.z);
    for (const o of art) {
      if (o === a || !o.node || o.nx !== n.x || o.ny !== -n.z) continue;
      const [ow, oh] = outer(o), d = new THREE.Vector3(o.x, o.z, -o.y).sub(c);
      if (Math.abs(d.dot(n)) < 0.05 && Math.abs(d.dot(side)) < (w + ow) / 2 + 0.01 && Math.abs(d.y) < (h + oh) / 2 + 0.01) return null;
    }
    const keep = artRay.far; artRay.far = 0.3;
    const ok = [[-1, -1], [-1, 1], [1, -1], [1, 1]].every(([i, j]) => {
      const q = c.clone().addScaledVector(side, (i * w) / 2).addScaledVector(n, 0.12); q.y += (j * h) / 2;
      artRay.set(q, back); const k = wallHit(artRay.intersectObjects(targets, false)[0]);
      return k && Math.abs(k.p.clone().sub(c).dot(n)) < 0.015;
    });
    artRay.far = keep;
    return ok ? { x: +c.x.toFixed(3), y: +(-c.z).toFixed(3), z: +z.toFixed(3), nx: n.x, ny: -n.z } : null;
  }
  const saveArt = () => { write(ART_KEY, art); commit(); };   // nx, ny are plan directions: three's z is minus plan y
  const savePrints = () => { write(PRINTS_KEY, prints); commit(); };

  function applyPrint(name, id) {   // your picture in one of the two frames that are part of the model
    const node = modelRoot.getObjectByName(name); if (!node) return Promise.resolve();
    const mesh = node.isMesh ? node : node.children.find((o) => o.isMesh);
    mesh.userData.print ||= { map: mesh.material.map };
    if (!id) { mesh.material.map = mesh.userData.print.map; mesh.material.needsUpdate = true; return Promise.resolve(); }
    return textureOf(id).then((base) => {
      const t = base.clone(), f = library.get(id), box = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
      const frame = Math.max(box.x, box.z) / box.y, pic = f.w / f.h;   // crop to fill the frame
      t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.channel = mesh.userData.print.map?.channel || 0;
      if (pic > frame) { t.repeat.x = frame / pic; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = pic / frame; t.offset.y = (1 - t.repeat.y) / 2; }
      t.needsUpdate = true; mesh.material.map = t; mesh.material.needsUpdate = true;
    });
  }
  const printName = (o) => { for (let p = o; p; p = p.parent) if (/^Print_/.test(p.name)) return p.name; return null; };

  function setHanging(on) {
    if (on && !hanging) { ctx.hooks.toWalk(); ctx.setMoveMode(false); ctx.setPainting(false); targets = solidMeshes(); if (document.pointerLockElement === canvas) document.exitPointerLock(); }
    hanging = on; if (!on) { dragArt = null; chosen = null; }
    $('st-hang').setAttribute('aria-pressed', on); $('st-hang').textContent = on ? 'Done hanging' : 'Hang artwork';
    canvas.classList.toggle('painting', on || $('paint-toggle').getAttribute('aria-pressed') === 'true');
    showArt(); mark();
  }
  function showArt() {
    const a = chosen, list = $('st-library'); list.replaceChildren();
    for (const f of library.values()) {
      if (f.kind !== 'image') continue;
      const b = document.createElement('button'); b.type = 'button'; b.title = f.name; b.setAttribute('aria-label', f.name);
      b.style.backgroundImage = `url("${urlOf(f.id)}")`; b.setAttribute('aria-pressed', f.id === image);
      b.addEventListener('click', () => { image = f.id; chosen = null; if (!hanging) setHanging(true); else { showArt(); mark(); } say('Click a wall to hang it, or click a print over the sofa to replace it.'); });
      list.append(b);
    }
    $('st-art-opts').hidden = !(a || image); $('st-art-remove').hidden = !a; $('st-art-forget').hidden = !!a || !image || !!library.get(image)?.builtin;
    if (a) { $('st-art-w').value = a.w; $('st-frame').value = a.frame; $('st-mat').checked = a.mat; }
    const f = library.get(a?.img || image), w = parseFloat($('st-art-w').value) || 50;
    $('st-art-size').textContent = f ? `${f.name} · ${w} × ${Math.round((w * f.h) / f.w)} cm` : '';
    $('st-prints-back').hidden = !Object.keys(prints).length;
  }
  for (const [k, f] of Object.entries(FRAMES)) $('st-frame').append(new Option(f[0], k));
  $('st-hang').addEventListener('click', () => setHanging(!hanging));
  $('st-art-file').addEventListener('change', async (e) => {
    for (const f of e.target.files) {
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));   // 2048 px is enough for the walk-through
        const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
        cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
        const blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.92));
        const rec = { id: newId('img_'), kind: 'image', name: f.name.replace(/\.\w+$/, ''), w: cv.width, h: cv.height, blob };
        await putFile(rec); library.set(rec.id, rec); image = rec.id; chosen = null;
        say('Set the width, then click a wall to hang it.');
      } catch (_) { say(`${f.name} could not be read as a picture.`, true); }
    }
    e.target.value = ''; if (image) setHanging(true); showArt();
  });
  for (const id of ['st-art-w', 'st-frame', 'st-mat']) $(id).addEventListener('change', async () => {
    const a = chosen;
    if (a) {
      const before = { w: a.w, frame: a.frame, mat: a.mat };
      Object.assign(a, { w: Math.min(250, Math.max(10, parseFloat($('st-art-w').value) || a.w)), frame: $('st-frame').value, mat: $('st-mat').checked });
      const spot = fitsWall(a, new THREE.Vector3(a.x, a.z, -a.y), new THREE.Vector3(a.nx, 0, -a.ny));
      if (spot) { Object.assign(a, spot); await drawArt(a); saveArt(); } else { Object.assign(a, before); say('That size does not fit at this place on the wall.', true); }
    }
    showArt();
  });
  $('st-art-remove').addEventListener('click', () => {
    if (!chosen) return; artGroup.remove(chosen.node); art = art.filter((a) => a !== chosen); chosen = null; saveArt(); showArt();
  });
  $('st-art-forget').addEventListener('click', async () => {   // out of the library, and off the walls
    const id = image; image = null;
    for (const a of art) if (a.img === id) artGroup.remove(a.node);
    art = art.filter((a) => a.img !== id); saveArt();
    for (const [n, i] of Object.entries(prints)) if (i === id) { delete prints[n]; await applyPrint(n, null); }
    savePrints(); library.delete(id); await dropFile(id).catch(() => {}); showArt();
  });
  $('st-prints-back').addEventListener('click', async () => { for (const n of Object.keys(prints)) await applyPrint(n, null); prints = {}; savePrints(); showArt(); });

  async function click(ndc) {
    aim(ndc);
    const onArt = artRay.intersectObjects(artGroup.children, true)[0], first = artRay.intersectObjects(targets, false)[0];
    if (onArt && (!first || onArt.distance < first.distance + 0.01)) { chosen = onArt.object.userData.art; image = null; showArt(); mark(); return chosen; }
    const print = first && printName(first.object);
    if (print && image) { prints[print] = image; savePrints(); await applyPrint(print, image); say('Your picture is in the frame.'); showArt(); return null; }
    const h = wallHit(first);
    if (!image) { chosen = null; showArt(); mark(); return null; }
    if (!h) { say('Click a bare part of a wall.', true); return null; }
    const a = { id: newId('art_'), img: image, w: Math.min(250, Math.max(10, parseFloat($('st-art-w').value) || 50)), frame: $('st-frame').value, mat: $('st-mat').checked };
    const spot = fitsWall(a, h.p, h.n);
    if (!spot) { say('There is not enough flat wall for this size. Try another place or a smaller width.', true); return null; }
    Object.assign(a, spot); art.push(a); chosen = a; image = null; saveArt(); await drawArt(a); showArt(); say('It hangs. Drag it to move it.');
    return a;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!hanging) return;
    e.stopImmediatePropagation();
    const ndc = ctx.ndcOf(e); aim(ndc);
    const onArt = artRay.intersectObjects(artGroup.children, true)[0], first = artRay.intersectObjects(targets, false)[0];
    const a = onArt && (!first || onArt.distance < first.distance + 0.01) ? onArt.object.userData.art : null;
    canvas.setPointerCapture(e.pointerId);
    dragArt = { id: e.pointerId, a, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    if (a) { chosen = a; image = null; showArt(); mark(); }
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!hanging || !dragArt || e.pointerId !== dragArt.id) return;
    e.stopImmediatePropagation();
    if (Math.hypot(e.clientX - dragArt.x, e.clientY - dragArt.y) > 5) dragArt.moved = true;
    if (!dragArt.moved) return;
    if (!dragArt.a) { ctx.look(e.clientX - dragArt.lx, e.clientY - dragArt.ly, 0.004); dragArt.lx = e.clientX; dragArt.ly = e.clientY; return; }
    const h = wallAt(ctx.ndcOf(e)), spot = h && fitsWall(dragArt.a, h.p, h.n);
    if (spot) { Object.assign(dragArt.a, spot); if (dragArt.a.node) seat(dragArt.a); }
  }, true);
  const end = (e) => {
    if (!hanging || !dragArt || e.pointerId !== dragArt.id) return;
    e.stopImmediatePropagation(); const d = dragArt; dragArt = null;
    if (d.a) saveArt(); else if (!d.moved && e.type === 'pointerup') click(ctx.ndcOf(e));
  };
  canvas.addEventListener('pointerup', end, true); canvas.addEventListener('pointercancel', end, true);
  addEventListener('keydown', (e) => {
    if (e.target.matches?.('input, select')) return;
    if (e.code === 'KeyH' && !e.repeat) setHanging(!hanging);
    if (e.code === 'Escape' && hanging) setHanging(false);
    if ((e.code === 'Delete' || e.code === 'Backspace')) { if (hanging && chosen) $('st-art-remove').click(); else if (ctx.picked()) remove(ctx.picked()); }
  });
  ctx.hooks.paint = (on) => { if (on && hanging) setHanging(false); };
  art = art.filter((a) => library.has(a.img));
  await Promise.all(art.map((a) => drawArt(a).catch((err) => console.warn('studio: artwork', err))));
  for (const [n, id] of Object.entries(prints)) if (library.has(id)) await applyPrint(n, id).catch(() => {});

  // ---------- styles, undo and comparison: these change the flat at once, without a reload
  let style = localStorage.getItem(STYLE_KEY) || 'plan', last = '', chain = Promise.resolve();
  const undo = [], redo = [], floorNow = () => localStorage.getItem(ctx.FLOOR_KEY) || ctx.meta.floor_default;
  const live = () => ({ style, pieces: state, layout: read(ctx.LAYOUT_KEY, {}), art, prints, paint: ctx.savedPaint(), floor: floorNow() });
  const step = () => { $('st-undo').disabled = !undo.length; $('st-redo').disabled = !redo.length; };
  function commit() {   // after each change: the state before it goes on the undo list
    if (quiet) return;
    const now = JSON.stringify(live()); if (now === last) return;
    undo.push(last); if (undo.length > 40) undo.shift();
    last = now; redo.length = 0; step();
  }
  ctx.hooks.painted = commit;
  async function applyLive(s, { fit = false, rooms = null } = {}) {
    quiet = true; ctx.pick(null); setHanging(false);
    try {
      style = s.style; state = { swap: {}, added: [], gone: [], ...structuredClone(s.pieces) };
      await loadPieces(s.layout || {}, fit);
      for (const a of art) if (a.node) artGroup.remove(a.node);
      art = (s.art || []).map((a) => ({ ...a })).filter((a) => library.has(a.img));
      await Promise.all(art.map(drawArt));
      for (const n of new Set([...Object.keys(prints), ...Object.keys(s.prints || {})])) await applyPrint(n, library.has(s.prints?.[n]) ? s.prints[n] : null);
      prints = { ...s.prints };
      ctx.clearPaint(); ctx.storePaint(s.paint || {}); ctx.restorePaint();
      for (const [room, hex] of Object.entries(rooms || {})) ctx.paintRoom(room, hex);
      if (s.floor !== floorNow()) ctx.setFloor(s.floor);
      ctx.saveLayout(); saveState(); write(ART_KEY, art); write(PRINTS_KEY, prints); localStorage.setItem(STYLE_KEY, style);
    } finally { quiet = false; }
    showArt(); showStyle();
  }
  const queue = (fn) => (chain = chain.then(fn).catch((err) => { console.error(err); say('That change did not work.', true); }));
  const ownPicture = (id) => library.has(id) && !library.get(id).builtin;
  function styleState(key) {   // a style keeps your own artwork on the walls and in the frames
    const s = STYLES[key], frames = ['Print_Erasmusbrug', 'Print_Euromast'];
    const pr = Object.fromEntries(frames.map((n, i) => [n, ownPicture(prints[n]) ? prints[n] : s.prints ? `poster:${s.prints[i]}` : null]).filter((e) => e[1]));
    return [{ style: key, pieces: s.pieces || {}, layout: s.layout || {}, art, prints: pr, paint: {}, floor: s.floor || ctx.meta.floor_default }, { fit: true, rooms: s.paint }];
  }
  const stand = () => { [me.x, me.y] = ctx.freeSpot(me.x, me.y); };   // out of a piece that now stands where you are
  const useStyle = (key) => queue(async () => { await applyLive(...styleState(key)); stand(); commit(); say(`${STYLES[key].name} is in place.`); });
  const travel = (from, to) => queue(async () => {
    if (!from.length) return; to.push(last); last = from.pop(); await applyLive(JSON.parse(last)); stand(); step();
  });
  $('st-undo').addEventListener('click', () => travel(undo, redo)); $('st-redo').addEventListener('click', () => travel(redo, undo));
  addEventListener('keydown', (e) => {
    if (e.target.matches?.('input, select') || !(e.ctrlKey || e.metaKey) || !$('compare').hidden) return;
    if (e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) travel(redo, undo); else travel(undo, redo); }
    if (e.code === 'KeyY') { e.preventDefault(); travel(redo, undo); }
  });
  function showStyle() { for (const b of $('styles').children) b.setAttribute('aria-pressed', b.dataset.style === style); }
  for (const [key, s] of Object.entries(STYLES)) {
    const b = document.createElement('button'), i = new Image(); b.type = 'button'; b.dataset.style = key; i.alt = ''; i.src = `looks/${key}.jpg`;
    b.append(i, s.name); b.addEventListener('click', () => useStyle(key)); $('styles').append(b);
  }
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function shot(type = 'image/jpeg') {   // the picture on screen, as a blob
    await pause(350);   // a new floor texture may still load
    ctx.renderNow(); return new Promise((ok) => canvas.toBlob(ok, type, 0.93));
  }
  $('st-photo').addEventListener('click', () => queue(async () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(await shot('image/png')); a.download = `home-studio-${style}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('The photo is downloaded.');
  }));
  // comparison: two pictures from the same spot with a slider; your design comes back at the end
  let mine = null;
  async function side(which) {
    const key = $(`cmp-${which}`).value, spot = { ...me };
    if (key === 'now') await applyLive(mine); else await applyLive(...styleState(key));
    Object.assign(me, spot); const img = $(which === 'a' ? 'cmp-left' : 'cmp-right'), old = img.src;
    img.src = URL.createObjectURL(await shot()); if (old) URL.revokeObjectURL(old); await img.decode().catch(() => {});
  }
  const split = () => { const v = $('cmp-split').value; $('cmp-left').style.clipPath = `inset(0 ${100 - v}% 0 0)`; $('cmp-line').style.left = `${v}%`; };
  for (const w of ['a', 'b']) {
    $(`cmp-${w}`).append(new Option('Current design', 'now'), ...Object.entries(STYLES).map(([k, s]) => new Option(s.name, k)));
    $(`cmp-${w}`).addEventListener('change', () => queue(() => side(w)));
  }
  $('cmp-split').addEventListener('input', split);
  $('st-compare').addEventListener('click', () => queue(async () => {
    if (mine) return; mine = JSON.parse(JSON.stringify(live())); if (document.pointerLockElement) document.exitPointerLock();
    ctx.hooks.frozen = true; $('cmp-a').value = style === 'empty' ? 'plan' : 'empty'; $('cmp-b').value = 'now'; $('cmp-split').value = 50; split();
    await side('a'); await side('b'); $('compare').hidden = false; $('cmp-split').focus();
  }));
  const endCompare = () => queue(async () => { if (!mine) return; const spot = { ...me }; await applyLive(mine); Object.assign(me, spot); mine = null; ctx.hooks.frozen = false; $('compare').hidden = true; });
  $('cmp-done').addEventListener('click', endCompare);
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('compare').hidden) endCompare(); });

  // ---------- versions: every saved choice of this page (furniture, artwork, paint, floors, tiles, kitchen) under one name
  const keysNow = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIX) && !NOT_IN_LOOK.has(k));
  const snapshot = () => Object.fromEntries(keysNow().map((k) => [k, localStorage.getItem(k)]));
  function apply(look) {
    for (const k of keysNow()) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(look)) if (k.startsWith(PREFIX) && !NOT_IN_LOOK.has(k)) localStorage.setItem(k, v);
    write(BOOT_KEY, { at: [me.x, me.y, me.yaw, me.pitch] });
    location.reload();
  }
  function showLooks() {
    const looks = Object.keys(read(LOOKS_KEY, {}));
    $('st-looks').replaceChildren(new Option(looks.length ? 'Choose a version…' : 'No saved versions yet', ''), ...looks.map((n) => new Option(n, n)));
    $('st-look-delete').hidden = $('st-look-go').disabled = true;
  }
  $('st-looks').addEventListener('change', () => { $('st-look-delete').hidden = $('st-look-go').disabled = !$('st-looks').value; });
  $('st-look-go').addEventListener('click', () => { const v = read(LOOKS_KEY, {})[$('st-looks').value]; if (v) apply(v); });
  $('st-look-save').addEventListener('submit', (e) => {
    e.preventDefault(); const n = $('st-look-name').value.trim(); if (!n) return;
    const looks = read(LOOKS_KEY, {}); looks[n] = snapshot();
    if (!write(LOOKS_KEY, looks)) return say('The browser storage is full. Delete a version first.', true);
    $('st-look-save').reset(); showLooks(); say(`The version "${n}" is saved.`);
  });
  $('st-look-delete').addEventListener('click', () => {
    const n = $('st-looks').value, looks = read(LOOKS_KEY, {}); delete looks[n]; write(LOOKS_KEY, looks); showLooks(); say(`The version "${n}" is deleted.`);
  });
  const b64 = (blob) => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(blob); });
  $('st-export').addEventListener('click', async () => {
    const out = { app: 'home-studio', version: 1, current: snapshot(), looks: read(LOOKS_KEY, {}), files: [] };
    for (const { blob, ...f } of library.values()) if (!f.builtin) out.files.push({ ...f, data: await b64(blob) });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
    a.download = 'home-studio-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('The backup file is downloaded.');
  });
  $('st-import').addEventListener('change', async (e) => {
    try {
      const d = JSON.parse(await e.target.files[0].text()); if (d.app !== 'home-studio') throw new Error();
      for (const { data, ...f } of d.files) { if (!/^data:/.test(data)) throw new Error(); await putFile({ ...f, blob: await (await fetch(data)).blob() }); }
      write(LOOKS_KEY, { ...read(LOOKS_KEY, {}), ...d.looks }); apply(d.current);
    } catch (_) { say('This is not a home studio backup file.', true); e.target.value = ''; }
  });

  const boot = read(BOOT_KEY, null); localStorage.removeItem(BOOT_KEY);   // after a version opens: stand where you stood

  // ---------- the panel: one section open at a time
  function openSection(name) {
    for (const s of ['furniture', 'artwork', 'looks']) { $(s === 'looks' ? 'st-looks-sec' : `st-${s}`).hidden = s !== name; $(`st-tab-${s}`).setAttribute('aria-pressed', s === name); }
  }
  for (const s of ['furniture', 'artwork', 'looks']) $(`st-tab-${s}`).addEventListener('click', () => openSection(s));
  function setOpen(open) { $('studio-toggle').setAttribute('aria-expanded', open); $('studio-body').hidden = !open; if (open) ctx.setFinishes(false, true); }
  $('studio-toggle').addEventListener('click', () => setOpen($('studio-body').hidden));
  ctx.hooks.finishes = (open) => { if (open) { $('studio-toggle').setAttribute('aria-expanded', false); $('studio-body').hidden = true; } };
  openSection('furniture'); showPiece(null); showArt(); showLooks(); showStyle();
  quiet = false; last = JSON.stringify(live());
  if (!matchMedia('(max-width: 640px), (max-height: 600px)').matches) setOpen(true);

  return { at: boot?.at || null, useStyle, shot, applied: () => chain, undoCount: () => undo.length, replace, add, remove, click, setHanging, library, state: () => state, art: () => art, catalog: CATALOG };
}
