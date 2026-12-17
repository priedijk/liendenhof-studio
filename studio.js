// Home studio, the logic: replace, recolour, scale and add furniture, hang your own artwork, switch and compare styles, keep versions.
// index.html owns the walk-through and calls setupStudio() once. ui.js shows the panels and calls the functions that this file returns.
import * as THREE from 'three';
import { shades } from './light.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { TONES, CATALOG, ORIGINAL, SETS, STYLES, PALETTES, POSTERS, poster } from './catalog.js';
import { Build, fabric, wood, plain, std } from './furniture.js';

const PREFIX = 'home-studio-';
const PIECES_KEY = PREFIX + 'pieces-v1', ART_KEY = PREFIX + 'art-v1', PRINTS_KEY = PREFIX + 'prints-v1';
const LOOKS_KEY = PREFIX + 'looks', BOOT_KEY = PREFIX + 'boot', STYLE_KEY = PREFIX + 'style';
const NOT_IN_LOOK = new Set([LOOKS_KEY, BOOT_KEY, PREFIX + 'cat-names', PREFIX + 'finishes']);
const CEILING = 2.6;
const FRAMES = { oak: ['Oak', '#b48d62'], black: ['Black', '#232325'], white: ['White', '#f1efea'], none: ['No frame', null] };
const PRINTS = ['Print_Erasmusbrug', 'Print_Euromast'];   // the two frames over the sofa that are part of the model
// which palette colour a kind of furniture takes, and the tones that suit it when it is an original piece
const ROLE = { sofa: 'sofa', armchair: 'accent', coffee: 'wood', dining: 'wood', chair: 'chair', deskchair: 'chair', rug: 'rug', media: 'wood', sideboard: 'wood', bookcase: 'wood', bed: 'bed', nightstand: 'wood', lamp: 'wood', desk: 'wood', plant: 'accent', cattree: 'wood', catstep: 'wood', catcare: 'wood' };
const KIND = { coffee: 'wood', dining: 'wood', media: 'wood', sideboard: 'wood', pendant: 'wood', lamp: 'wood', bookcase: 'wood', nightstand: 'wood', desk: 'wood', chair: 'fabric', cattree: 'wood', catstep: 'wood' };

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
  const { $, canvas, camera, movables, modelRoot, scene, me, perches, cats } = ctx;
  const first = ![PIECES_KEY, STYLE_KEY, ctx.LAYOUT_KEY].some((k) => localStorage.getItem(k));   // a first visit opens with our design
  let state = { swap: {}, added: [], gone: [], ...read(PIECES_KEY, {}) };
  let art = read(ART_KEY, []), prints = read(PRINTS_KEY, {});
  const library = new Map((await allFiles().catch(() => [])).map((f) => [f.id, f]));
  for (const k of Object.keys(POSTERS)) library.set(`poster:${k}`, await poster(k));
  let quiet = true;   // while a style loads, nothing is saved or added to the undo list
  const say = (text, bad = false) => ctx.hooks.say?.(text, bad), changed = (what) => ctx.hooks.changed?.(what);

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
    } else if (o.v === 'copy') {   // a second one of an original piece
      const src = movables.find((k) => k.id === o.of); if (!src?.was) throw new Error('the original piece is not in the model');
      for (const c of src.node.children) if (c !== src.shadow && c !== src.custom && !c.isInstancedMesh) { const q = c.clone(true); q.traverse((e) => { e.visible = true; if (e.userData.mat0) e.material = e.userData.mat0; }); b.group.add(q); }
      b.parts = src.was.parts; b.size = src.was.box; b.wall = !!src.was.wall; b.copied = true;
    } else {
      const v = CATALOG[type]?.variants[o.v]; if (!v) throw new Error(`unknown piece ${type}/${o.v}`);
      v[3](b, tone(v[1], o.c || v[2])); b.finish();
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
    m.node.add(b.group); m.custom = b.group; m.mats = []; m.top = b.top; m.wall = b.wall; m.front = deg; if (b.wall) m.lift ??= 1.2;
    b.group.traverse((o) => {
      if (!o.isMesh) return;
      ctx.owner(o, m); shades(o);
      for (const mat of [].concat(o.material)) m.mats.push({ mat, emissive: mat.emissive ? mat.emissive.clone() : null });
    });
    m.parts = b.parts.map((p) => [...turnRect(p.slice(0, 4), q), ...p.slice(4)]);
    const all = m.parts.length ? m.parts : [turnRect(b.size, q)];
    m.box = [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[2])), Math.max(...all.map((p) => p[3]))];
    m.h = Math.max(0.02, ...m.parts.map((p) => p[5]));
    m.lampAt = b.lamp ? [...turnRect([b.lamp[0], b.lamp[1], b.lamp[0], b.lamp[1]], q).slice(0, 2), b.lamp[2]] : null; m.lampUp = b.up;
    const own = b.perch.map(([x, y, z, look, poses], i) => { const [lx, ly] = turnRect([x, y, x, y], q), [fx, fy] = turnRect([x, b.wall ? y - 0.42 : Math.min(y, ...b.parts.map((p) => p[1])) - 0.36, 0, 0], q);
      return { id: `${m.id}:${i}`, pos: [0, 0, 0], floor: [0, 0], poses, taken: null, own: true, mv: m, local: [lx, ly, z], local0: [lx, ly, z], localFloor: [fx, fy], heading0: look + q * 90 }; });
    ctx.contactShadow(m); ctx.glowPiece(m); fitPerches(m, own);
  }
  function undress(m, hideOriginal) {   // remove the custom piece; show or hide the original meshes
    if (m.custom) { m.node.remove(m.custom); if (!m.copied) m.custom.traverse((o) => o.geometry?.dispose()); m.custom = null; }
    for (const o of m.meshes) { o.visible = !hideOriginal; if (o.userData.mat0) { o.material = o.userData.mat0; delete o.userData.mat0; } }
    m.node.scale.setScalar(1); m.k = 1; m.dyed = false;
    if (m.shadow) { m.node.remove(m.shadow); m.shadow.drop?.(); m.shadow = null; }
    m.gone = false; m.top = false; m.wall = false; m.host = null; if (!hideOriginal) { m.top = !!m.was?.top; m.wall = !!m.was?.wall; m.front = m.wall ? -90 : 0; }
    if (!hideOriginal) {
      Object.assign(m, { parts: m.was.parts, box: m.was.box, h: m.was.h, mats: m.was.mats, lampAt: null });
      ctx.contactShadow(m); fitPerches(m);
    }
  }
  function takeAway(m) { undress(m, true); m.gone = true; m.parts = []; m.mats = []; fitPerches(m); }
  function fitPerches(m, own = null) {   // the cats use a spot only when the new piece has a surface there, at its new height
    const here = cats.filter((c) => c.at?.mv === m && c.state === 'perched');
    for (const p of perches.filter((q) => q.mv === m && q.own)) { if (own || !m.custom) perches.splice(perches.indexOf(p), 1); else p.local = p.local0.map((v) => v * (m.k || 1)); }   // the places of the piece that was here
    if (own) perches.push(...own);
    for (const p of perches) {
      if (p.mv !== m || p.own) continue;
      const original = !m.custom && !m.gone, k = m.k || 1, [x, y] = p.local0.map((v) => v * k);
      const under = m.parts.filter((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
      const top = Math.max(0, ...under.map((q) => q[5]));
      p.off = !original && !(top > 0.25 && top < 0.7);
      p.local = [x, y, original || p.off ? p.local0[2] * k : top];
    }
    for (const c of cats) if (c.target?.mv === m && !perches.includes(c.target)) { c.target = null; if (c.goal === 'perch') c.goal = 'wander'; }
    if (!here.length) return; ctx.placeNode(m);
    for (const c of here) if (c.at.off || !perches.includes(c.at)) { const p = perches.find((q) => q.mv === m && !q.off && !q.taken); if (p) { if (c.at) c.at.taken = null; ctx.settleCat(c, p); [c.x, c.y, c.z] = p.pos; } else ctx.leavePerch(c, 'rest'); }
  }
  function settle(m) {   // the nearest place where m fits: its own angle first, then quarter turns
    if (m.wall) {   // along its own wall, and up or down; after that the nearest other wall
      const spots = [[m.x, m.y, m.rot]], near = ctx.wallSpot(m.x + Math.cos(ctx.facing(m)) * 0.3, m.y + Math.sin(ctx.facing(m)) * 0.3, m.lift + 0.02), was = m.lift; if (near) spots.push([near[0], near[1], ctx.turnTowards(m, near[2])]);
      for (const [x, y, r] of spots) { const a = ctx.facing(m, r); for (let t = 0; t <= 2.4; t += 0.06) for (const s of t ? [1, -1] : [0]) for (const dz of [0, 0.15, -0.15, 0.3, -0.3]) { m.lift = was + dz; const X = x - Math.sin(a) * t * s, Y = y + Math.cos(a) * t * s; if (ctx.fits(m, X, Y, r)) { Object.assign(m, { x: X, y: Y, rot: r }); return true; } } }
      m.lift = was; return false;
    }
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

  function keepOn(q, k, [sx, sy, turn]) {   // k has another size: the small piece q stays on it, not beside it
    const c = Math.cos(turn), s = Math.sin(turn), [a, b, d, e] = q.box, xs = [], ys = []; for (const [x, y] of [[a, b], [d, b], [d, e], [a, e]]) { xs.push(x * c - y * s); ys.push(x * s + y * c); }
    const inside = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v))), x = inside(sx, k.box[0] - Math.min(...xs), k.box[2] - Math.max(...xs)), y = inside(sy, k.box[1] - Math.min(...ys), k.box[3] - Math.max(...ys)), C = Math.cos(k.rot), S = Math.sin(k.rot);
    Object.assign(q, { x: k.x + x * C - y * S, y: k.y + x * S + y * C, rot: k.rot + turn }); ctx.placeNode(q);
  }
  async function replace(m, o) {   // o = null: the original piece back
    const list = m.added || o?.alone ? [m] : groupOf(m), before = list.map((k) => ({ k, x: k.x, y: k.y, rot: k.rot, o: choice(k), gone: k.gone }));
    try {
      for (const k of list) {
        if (k.gone && k !== m) continue; const on = movables.filter((q) => q.host === k).map((q) => [q, [...q.seat]]);
        await show(k, o); if (!settle(k)) throw new Error('it does not fit here; move other furniture first');
        ctx.placeNode(k); for (const [q, seat] of on) keepOn(q, k, seat); ctx.refreshCollision();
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
    if (!o || o.v === 'original') undress(m, false);
    else { const b = await construct(typeOf(m), o); dress(m, b, o.v === 'copy' ? 0 : m.added ? o.front || 0 : ORIGINAL[m.id]?.[1] || 0); m.copied = o.v === 'copy'; }
    if (o?.c && (o.v === 'original' || o.v === 'copy')) dye(m, tone(KIND[typeOf(m)] || 'fabric', o.c));
    const k = o?.k || 1;
    if (k !== 1) {   // the size: the collision boxes and the cats' places follow
      m.k = k; m.node.scale.setScalar(k); m.h *= k; m.box = m.box.map((v) => v * k); m.parts = m.parts.map((p) => [...p.slice(0, 6).map((v) => v * k), p[6]]);
      if (m.lampAt) m.lampAt = m.lampAt.map((v) => v * k); fitPerches(m);
    }
  }
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b, light = new WeakMap();
  function brightness(map) {   // the mean brightness of a texture (linear), to keep its pattern under a new colour
    if (!light.has(map)) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(map.image, 0, 0, 16, 16);
      const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += lum(...[d[i], d[i + 1], d[i + 2]].map((v) => (v / 255) ** 2.2)); light.set(map, Math.max(0.02, s / 256));
    }
    return light.get(map);
  }
  function dye(m, hex) {   // give the material that covers most of an original piece another colour
    const area = new Map(), list = []; (m.custom || m.node).traverse((o) => { if (o.isMesh && o.visible && o !== m.shadow) list.push(o); });
    for (const o of list) {
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = (i) => (ix ? ix.getX(i) : i); let s = 0; o.updateWorldMatrix(true, false);
      for (let i = 0; i + 2 < n; i += 3) { a.fromBufferAttribute(p, at(i)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, at(i + 1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, at(i + 2)).applyMatrix4(o.matrixWorld); s += b.sub(a).cross(c.sub(a)).length(); }
      area.set(o.material, (area.get(o.material) || 0) + s);
    }
    const main = [...area].sort((p, q) => q[1] - p[1])[0]?.[0]; if (!main) return;
    const t = main.clone(), before = main.onBeforeCompile, key = main.map?.image ? brightness(main.map) : 0; t.color.set(hex); delete t.userData.day; m.dyed = true;
    if (key) {
      t.onBeforeCompile = (s, r) => { before?.call(main, s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `float shadeOf = dot( texture2D( map, vMapUv ).rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); diffuseColor.rgb *= clamp( shadeOf / ${key.toFixed(4)}, 0.4, 1.6 );`); };
      const ck = main.customProgramCacheKey.call(main); t.customProgramCacheKey = () => `dye${key.toFixed(4)}${ck}`;
    }
    for (const o of list) if (o.material === main) { o.userData.mat0 ||= main; o.material = t; }
    m.mats = m.mats.map((e) => (e.mat === main ? { mat: t, emissive: e.emissive } : e)); ctx.glowPiece(m);
  }
  const nameOf = (m) => {
    const o = choice(m), type = CATALOG[typeOf(m)]?.label || m.label;
    if (!o || o.v === 'original') return m.label;
    if (o.v === 'copy') return o.name || type;
    if (o.v === 'size' || o.v === 'file') return o.name || type;
    return `${type}, ${CATALOG[typeOf(m)].variants[o.v][0]}`;
  };
  function makeMovable(a) {
    const node = new THREE.Group(); node.name = `Move_${a.id}`; modelRoot.add(node);
    const m = { id: a.id, type: a.type, label: a.name || CATALOG[a.type]?.label || 'Piece', node, added: true, origin: [a.x, a.y],
      x: a.x, y: a.y, rot: a.rot || 0, lift: a.lift, lift0: a.lift, front: a.front || 0, box: [0, 0, 0, 0], parts: [], h: 0, mats: [], meshes: [], was: null };
    movables.push(m); return m;
  }
  function forget(m) { undress(m, true); modelRoot.remove(m.node); movables.splice(movables.indexOf(m), 1); state.added = state.added.filter((a) => a.id !== m.id); }
  async function add(type, o, at = null) {   // at: [x, y, turn]; without it the piece comes in front of you
    const a = { id: newId('add_'), type, ...o, x: at?.[0] ?? me.x + Math.cos(me.yaw) * 1.4, y: at?.[1] ?? me.y + Math.sin(me.yaw) * 1.4, rot: at?.[2] ?? 0 };
    state.added.push(a);
    const m = makeMovable(a);
    try {
      await show(m, a);
      if (!at && m.wall) {   // on the wall that you look at, or else on the nearest one
        const h = ctx.hitWall(me.x, me.y, m.lift, Math.round(me.yaw / (Math.PI / 2)) * (Math.PI / 2), 7), w = h ? [h[0], h[1], Math.round(me.yaw / (Math.PI / 2)) * (Math.PI / 2) + Math.PI] : ctx.wallSpot(me.x, me.y, m.lift);
        if (!w) throw new Error('there is no wall here'); Object.assign(m, { x: w[0], y: w[1], rot: ctx.turnTowards(m, w[2]) });
      } else if (!at) m.rot = Math.round((me.yaw - Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2);   // its front towards you
      if (!settle(m)) throw new Error('there is no free space here');
    } catch (err) { forget(m); ctx.refreshCollision(); say(`Not added: ${err.message}.`, true); return null; }
    ctx.placeNode(m); refresh(); ctx.pick(m); say(`${nameOf(m)} is added. Drag it to its place.`);
    return m;
  }
  function remove(m) {
    ctx.pick(null);
    if (m.added) forget(m); else { takeAway(m); state.gone = [...new Set([...state.gone, m.id])]; delete state.swap[m.id]; }
    refresh(); say(`${m.label} is removed. Undo brings it back.`);
  }
  function resetPieces() {
    for (const m of [...movables]) { if (m.added) forget(m); else if (m.custom || m.gone || m.dyed || m.k !== 1) undress(m, false); }
    state = { swap: {}, added: [], gone: [] };
  }
  ctx.hooks.save = () => {   // index.html saves the moved originals; the added pieces carry their own place
    if (quiet) return;
    for (const m of movables) if (m.added) { const a = choice(m); if (a) Object.assign(a, { x: +m.x.toFixed(3), y: +m.y.toFixed(3), rot: +m.rot.toFixed(4), ...(m.wall ? { lift: +m.lift.toFixed(3) } : {}) }); }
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
    m.was = { parts: m.parts, box: m.box, h: m.h, mats: m.mats, top: m.top, wall: m.wall };
  }
  for (const p of perches) if (p.local) p.local0 = [...p.local];
  async function loadPieces(layout, fit) {   // show the pieces of `state`; fit: a ready-made style may move a piece a little
    for (const m of [...movables]) {
      if (m.added) { undress(m, true); modelRoot.remove(m.node); movables.splice(movables.indexOf(m), 1); continue; }
      if (m.custom || m.gone || m.dyed || m.k !== 1) undress(m, false);
      const p = layout[m.id] || [...m.origin, 0]; Object.assign(m, { x: p[0], y: p[1], rot: ((p[2] || 0) * Math.PI) / 180 }); if (m.lift0) m.lift = p[3] ?? m.lift0;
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
      for (const m of movables) if (m.added) Object.assign(choice(m), { x: m.x, y: m.y, rot: m.rot, ...(m.wall ? { lift: m.lift } : {}) });
    }
    for (const m of movables) ctx.placeNode(m);
    ctx.refreshCollision();
  }
  for (const [id, y0, y] of [['add_home_pc', 7.6, 7.45], ['add_home_lamp4', 7.2, 7.15]]) { const a = state.added.find((q) => q.id === id); if (a && a.y === y0) a.y = y; }   // saved with the wider desk of 2026-12-16
  await loadPieces(read(ctx.LAYOUT_KEY, {}), false);

  // ---------- what the side panel asks for
  const toneKind = (m) => { const o = choice(m), v = o && CATALOG[typeOf(m)]?.variants[o.v]; return v ? v[1] : o?.v === 'file' ? '' : KIND[typeOf(m)] || 'fabric'; };
  const colourOf = (m) => { const o = choice(m), v = o && CATALOG[typeOf(m)]?.variants[o.v]; return o?.c || (v ? v[2] : ''); };
  const now = (m) => ({ v: 'original', ...choice(m) });
  const recolour = (m, c) => replace(m, { ...now(m), c });
  const resize = (m, k) => replace(m, { ...now(m), k });
  const plain0 = (m) => (m.added ? null : replace(m, null));
  async function duplicate(m) {
    const o = choice(m), front = m.added ? o.front || 0 : ORIGINAL[m.id]?.[1] || 0, { x, y, rot, id, type, ...rest } = o || {};
    const copy = !o || o.v === 'original' ? { v: 'copy', of: m.id, name: m.label, c: o?.c, k: o?.k, front } : { ...rest, front }; if (m.wall) copy.lift = m.lift;
    return add(typeOf(m), copy, [m.x, m.y, m.rot]);
  }
  function nudge(m, dx, dy, dz = 0) {
    if (m.wall) {   // dx = along the wall to the right, dz = up
      const a = ctx.facing(m), was = m.lift, x = m.x - Math.sin(a) * dx, y = m.y + Math.cos(a) * dx; m.lift = was + dz;
      if (!ctx.fits(m, x, y, m.rot)) { m.lift = was; return say('There is no space in that direction.', true); } Object.assign(m, { x, y }); ctx.placeNode(m); refresh(); return ctx.pick(m);
    }
    if (!ctx.fits(m, m.x + dx, m.y + dy, m.rot)) return say('There is no space in that direction.', true);
    m.x += dx; m.y += dy; ctx.placeNode(m); refresh(); ctx.pick(m);
  }
  const sizeText = (m) => `${Math.round((m.box[2] - m.box[0]) * 100)} × ${Math.round((m.box[3] - m.box[1]) * 100)} × ${Math.round(m.h * 100)} cm`;
  const roomOf = (m) => ctx.roomKey(ctx.roomAt(m.x, m.y))?.[0] || '';

  // ---------- artwork on the walls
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

  let width = 50, frame = 'oak', mount = true;   // for the next picture
  function setHanging(on) {
    if (on && !hanging) { ctx.hooks.toWalk(); ctx.pick(null); ctx.setPainting(false); targets = solidMeshes(); }
    if (!on) { dragArt = null; chosen = null; image = null; }
    if (on === hanging) { mark(); return changed('art'); }
    hanging = ctx.hooks.hanging = on; canvas.classList.toggle('painting', on); mark(); changed('art');
  }
  function choose(a, img = null) { chosen = a; image = img; if (a || img) { if (!hanging) setHanging(true); chosen = a; image = img; } mark(); changed('art'); }
  async function addFiles(list) {
    let done = null;
    for (const f of list) {
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));   // 2048 px is enough for the walk-through
        const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
        cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
        const blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.92));
        const rec = { id: newId('img_'), kind: 'image', name: f.name.replace(/\.\w+$/, ''), w: cv.width, h: cv.height, blob };
        await putFile(rec); library.set(rec.id, rec); done = rec.id;
      } catch (_) { say(`${f.name} could not be read as a picture.`, true); }
    }
    if (done) { choose(null, done); say('Click a wall to hang it.'); }
  }
  async function styleArt(o) {   // { w, frame, mat } of the chosen artwork, or of the next one
    if (o.w) o.w = Math.min(250, Math.max(10, Math.round(o.w)));
    const a = chosen;
    if (!a) { width = o.w ?? width; frame = o.frame ?? frame; mount = o.mat ?? mount; return changed('art'); }
    const before = { w: a.w, frame: a.frame, mat: a.mat }; Object.assign(a, o);
    const spot = fitsWall(a, new THREE.Vector3(a.x, a.z, -a.y), new THREE.Vector3(a.nx, 0, -a.ny));
    if (spot) { Object.assign(a, spot); await drawArt(a); saveArt(); } else { Object.assign(a, before); say('That size does not fit at this place on the wall.', true); }
    changed('art');
  }
  function takeDown(a) { if (a.node) artGroup.remove(a.node); art = art.filter((q) => q !== a); if (chosen === a) chosen = null; saveArt(); changed('art'); }
  async function setPrint(name, id) { if (id) prints[name] = id; else delete prints[name]; savePrints(); await applyPrint(name, id); changed('art'); }
  async function forgetPicture(id) {   // out of the library, and off the walls
    image = null; for (const a of art) if (a.img === id && a.node) artGroup.remove(a.node);
    art = art.filter((a) => a.img !== id); saveArt();
    for (const [n, i] of Object.entries(prints)) if (i === id) await setPrint(n, null);
    library.delete(id); await dropFile(id).catch(() => {}); changed('art');
  }
  async function clearWalls() { for (const a of art) if (a.node) artGroup.remove(a.node); art = []; chosen = null; saveArt(); changed('art'); }
  function artAt(ndc) {   // the artwork under the pointer, also outside the hanging mode
    aim(ndc); const onArt = artRay.intersectObjects(artGroup.children, true)[0]; if (!onArt) return null;
    const first = artRay.intersectObjects(hanging ? targets : solidMeshes(), false)[0]; return !first || onArt.distance < first.distance + 0.01 ? onArt.object.userData.art : null;
  }

  async function click(ndc) {
    aim(ndc);
    const onArt = artRay.intersectObjects(artGroup.children, true)[0], first = artRay.intersectObjects(targets, false)[0];
    if (onArt && (!first || onArt.distance < first.distance + 0.01)) { choose(onArt.object.userData.art); return chosen; }
    const print = first && printName(first.object);
    if (print && image) { await setPrint(print, image); say('Your picture is in the frame.'); return null; }
    const h = wallHit(first);
    if (!image) { chosen = null; mark(); changed('art'); return null; }
    if (!h) { say('Click a bare part of a wall.', true); return null; }
    const a = { id: newId('art_'), img: image, w: width, frame, mat: mount }, spot = fitsWall(a, h.p, h.n);
    if (!spot) { say('There is not enough flat wall for this size. Try another place or a smaller width.', true); return null; }
    Object.assign(a, spot); art.push(a); chosen = a; image = null; saveArt(); await drawArt(a); changed('art'); say('It hangs. Drag it to move it.');
    return a;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!hanging) return;
    e.stopImmediatePropagation(); canvas.focus({ preventScroll: true });
    const ndc = ctx.ndcOf(e); aim(ndc);
    const onArt = artRay.intersectObjects(artGroup.children, true)[0], first = artRay.intersectObjects(targets, false)[0];
    const a = onArt && (!first || onArt.distance < first.distance + 0.01) ? onArt.object.userData.art : null;
    canvas.setPointerCapture(e.pointerId);
    dragArt = { id: e.pointerId, a, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    if (a) choose(a);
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
  ctx.hooks.paint = (on) => { if (on && hanging) setHanging(false); };
  art = art.filter((a) => library.has(a.img));
  await Promise.all(art.map((a) => drawArt(a).catch((err) => console.warn('studio: artwork', err))));
  for (const [n, id] of Object.entries(prints)) if (library.has(id)) await applyPrint(n, id).catch(() => {});

  // ---------- styles, undo and comparison: these change the flat at once, without a reload
  let style = localStorage.getItem(STYLE_KEY) || 'plan', last = '', chain = Promise.resolve();
  const undo = [], redo = [], floorNow = () => localStorage.getItem(ctx.FLOOR_KEY) || ctx.meta.floor_default;
  const live = () => ({ style, pieces: state, layout: read(ctx.LAYOUT_KEY, {}), art, prints, paint: ctx.savedPaint(), floor: floorNow() });
  const step = () => changed('undo');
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
    changed('style'); changed('art');
  }
  const queue = (fn) => (chain = chain.then(fn).catch((err) => { console.error(err); say('That change did not work.', true); }));
  const ownPicture = (id) => library.has(id) && !library.get(id).builtin;
  function styleState(key) {   // a style keeps your own artwork on the walls and in the frames
    const s = STYLES[key], frames = ['Print_Erasmusbrug', 'Print_Euromast'];
    const pr = Object.fromEntries(frames.map((n, i) => [n, ownPicture(prints[n]) ? prints[n] : s.prints ? `poster:${s.prints[i]}` : null]).filter((e) => e[1]));
    return [{ style: key, pieces: s.pieces || {}, layout: s.layout || {}, art, prints: pr, paint: {}, floor: s.floor || ctx.meta.floor_default }, { fit: true, rooms: s.paint }];
  }
  const stand = () => { [me.x, me.y] = ctx.freeSpot(me.x, me.y); };   // out of a piece that now stands where you are
  const useStyle = (key) => queue(async () => { const end = ctx.hooks.dissolve?.(); try { await applyLive(...styleState(key)); stand(); ctx.hooks.freshLight?.(); } finally { end?.(); } commit(); say(`${STYLES[key].name} is in place.`); });
  const travel = (from, to) => queue(async () => {
    if (!from.length) return; to.push(last); last = from.pop(); await applyLive(JSON.parse(last)); stand(); step();
  });
  const usePalette = (key) => queue(async () => {   // new colours for the pieces that are there, and for the walls
    const p = PALETTES[key], s = JSON.parse(JSON.stringify(live()));
    for (const m of movables) {
      const role = ROLE[typeOf(m)], c = p[role]; if (!c || m.gone || !toneKind(m) || (role === 'accent' && typeOf(m) === 'plant' && !m.custom)) continue;   // the plants of the model stay green
     
      if (m.added) Object.assign(s.pieces.added.find((a) => a.id === m.id), { c }); else s.pieces.swap[m.id] = { ...now(m), c };
    }
    await applyLive({ ...s, style: s.style }, { rooms: { Living: p.wall[0], 'Bedroom 1': p.wall[1], Study: p.wall[2] } }); commit(); say(`The ${p.name} palette is in place.`);
  });
  const restyleRoom = (room, key) => queue(async () => {   // the furniture and the walls of one room in another style
    const t = STYLES[key], s = JSON.parse(JSON.stringify(live())), names = ctx.ROOMS.find((r) => r[0] === room)[2], at = (x, y) => ctx.roomKey(ctx.roomAt(x, y))?.[0] === room;
    for (const m of movables) if (!m.added && at(...m.origin)) {
      delete s.pieces.swap[m.id]; delete s.layout[m.id]; s.pieces.gone = s.pieces.gone.filter((id) => id !== m.id);
      if (t.pieces?.swap?.[m.id]) s.pieces.swap[m.id] = { ...t.pieces.swap[m.id] }; if (t.pieces?.gone?.includes(m.id)) s.pieces.gone.push(m.id); if (t.layout?.[m.id]) s.layout[m.id] = t.layout[m.id];
    }
    s.pieces.added = s.pieces.added.filter((a) => !at(a.x, a.y)).concat((t.pieces?.added || []).filter((a) => at(a.x, a.y)).map((a) => ({ ...a, id: newId('add_') })));
    for (const k of Object.keys(s.paint)) if (names.includes(k.split('|')[0])) delete s.paint[k];
    await applyLive(s, { fit: true, rooms: Object.fromEntries(Object.entries(t.paint || {}).filter(([r]) => names.includes(r))) }); stand(); commit(); say('The room is restyled.');
  });
  addEventListener('keydown', (e) => {
    if (e.target.matches?.('input:not([type="range"]), select') || !(e.ctrlKey || e.metaKey) || !$('compare').hidden) return;
    if (e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) travel(redo, undo); else travel(undo, redo); }
    if (e.code === 'KeyY') { e.preventDefault(); travel(redo, undo); }
  });
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function shot(type = 'image/jpeg') {   // the picture on screen, as a blob
    await pause(350);   // a new floor texture may still load
    ctx.renderNow(); return new Promise((ok) => canvas.toBlob(ok, type, 0.93));
  }
  const photo = () => queue(async () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(await shot('image/png')); a.download = `home-studio-${style}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('The photo is downloaded.');
  });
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
  const compare = () => queue(async () => {
    if (mine) return; mine = JSON.parse(JSON.stringify(live())); 
    ctx.hooks.frozen = true; $('cmp-a').value = style === 'empty' ? 'plan' : 'empty'; $('cmp-b').value = 'now'; $('cmp-split').value = 50; split();
    await side('a'); await side('b'); $('compare').hidden = false; $('cmp-split').focus();
  });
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
  const looks = () => Object.entries(read(LOOKS_KEY, {})).map(([name, v]) => ({ name, pic: v._pic || '' }));
  async function saveLook(name) {
    ctx.renderNow(); const cv = document.createElement('canvas'); cv.width = 208; cv.height = 136;
    const k = Math.max(208 / canvas.width, 136 / canvas.height), w = canvas.width * k, h = canvas.height * k; cv.getContext('2d').drawImage(canvas, (208 - w) / 2, (136 - h) / 2, w, h);
    const all = read(LOOKS_KEY, {}); all[name] = { ...snapshot(), _pic: cv.toDataURL('image/jpeg', 0.75) };
    if (!write(LOOKS_KEY, all)) return say('The browser storage is full. Delete a version first.', true);
    changed('looks'); say(`The version "${name}" is saved.`);
  }
  function openLook(name) { const v = read(LOOKS_KEY, {})[name]; if (v) apply(v); }
  function deleteLook(name) { const all = read(LOOKS_KEY, {}); delete all[name]; write(LOOKS_KEY, all); changed('looks'); say(`The version "${name}" is deleted.`); }
  const b64 = (blob) => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(blob); });
  async function exportBackup() {
    const out = { app: 'home-studio', version: 1, current: snapshot(), looks: read(LOOKS_KEY, {}), files: [] };
    for (const { blob, ...f } of library.values()) if (!f.builtin) out.files.push({ ...f, data: await b64(blob) });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
    a.download = 'home-studio-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('The backup file is downloaded.');
  }
  async function importBackup(file) {
    try {
      const d = JSON.parse(await file.text()); if (d.app !== 'home-studio') throw new Error();
      for (const { data, ...f } of d.files) { if (!/^data:/.test(data)) throw new Error(); await putFile({ ...f, blob: await (await fetch(data)).blob() }); }
      write(LOOKS_KEY, { ...read(LOOKS_KEY, {}), ...d.looks }); apply(d.current);
    } catch (_) { say('This is not a home studio backup file.', true); }
  }
  async function exportModel() {   // the apartment with your furniture as one .glb file, without the surroundings
    say('Making the 3D file. This takes a moment.'); await pause(60);
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'), out = [];
    modelRoot.traverse((o) => { if (o.visible && (/^Outside_/.test(o.name) || o.isReflector || o.material?.name === 'shadow')) { o.visible = false; out.push(o); } });
    try {
      const data = await new GLTFExporter().parseAsync([modelRoot, artGroup], { binary: true, onlyVisible: true, maxTextureSize: 1024 });
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' })); a.download = 'liendenhof.glb'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
      say(`The 3D file is downloaded (${Math.round(data.byteLength / 1048576)} MB).`); return data.byteLength;
    } catch (err) { console.error(err); say('The 3D file could not be made.', true); return 0; } finally { for (const o of out) o.visible = true; }
  }

  const boot = read(BOOT_KEY, null); localStorage.removeItem(BOOT_KEY);   // after a version opens: stand where you stood

  async function addFile(target, file, o) {   // your own 3D file, as a new piece or in place of `target`
    const rec = { id: newId('glb_'), kind: 'glb', name: file.name, blob: file }; library.set(rec.id, rec);
    try { await putFile(rec); } catch (_) { library.delete(rec.id); say('The browser could not store the 3D file.', true); return null; }
    const piece = { v: 'file', file: rec.id, name: o.name || file.name.replace(/\.\w+$/, ''), ...(o.w ? { w: o.w } : {}) }, done = target ? await replace(target, piece) : await add('', piece);
    if (!done) { library.delete(rec.id); dropFile(rec.id).catch(() => {}); }
    return done;
  }
  ctx.hooks.pick = (m) => { if (m && hanging) setHanging(false); changed('pick'); };
  if (first) { await applyLive(...styleState('home')); stand(); }
  quiet = false; last = JSON.stringify(live());

  return { at: boot?.at || null, CATALOG, TONES, STYLES, PALETTES, FRAMES, PRINTS, library, urlOf, say,
    // furniture
    pieces: () => movables.filter((m) => !m.gone), choice, typeOf, nameOf, sizeText, roomOf, toneKind, colourOf, tone, construct, replace, original: plain0, recolour, resize, duplicate, nudge, reach: (m) => perches.some((p) => p.mv === m && !p.off && p.far), add, addFile, remove,
    // artwork
    art: () => art, prints: () => prints, printMap: (n) => { const o = modelRoot.getObjectByName(n), q = o && (o.isMesh ? o : o.children.find((c) => c.isMesh)); return (q?.userData.print?.map || q?.material.map)?.image; },
    chosen: () => chosen, image: () => image, hanging: () => hanging, nextArt: () => ({ w: width, frame, mat: mount }), setHanging, choose, addFiles, styleArt, takeDown, setPrint, forgetPicture, clearWalls, artAt, click,
    // styles, history, versions
    style: () => style, useStyle, usePalette, restyleRoom, undo: () => travel(undo, redo), redo: () => travel(redo, undo), undoCount: () => undo.length, redoCount: () => redo.length, commit,
    shot, photo, compare, looks, saveLook, openLook, deleteLook, exportBackup, importBackup, exportModel, applied: () => chain, state: () => state };
}
