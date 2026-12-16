// Views: first person, third person and the floor plan (flat from above, or 3D: the apartment without its ceiling).
// In every view a click on the floor walks you there, and furniture can be selected and moved.
import * as THREE from 'three';
import { buildAvatar } from './avatar.js';

const CUT = 2.45;   // the walls are cut at this height (m), above the tall cupboards

export function setupViews(ctx) {
  const { $, meta, scene, renderer, modelRoot, canvas, camera, me, hooks } = ctx;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.5, 150); cam.rotation.order = 'YXZ';
  const [x0, y0, x1, y1] = ctx.bounds(), cut = renderer.clippingPlanes[0];
  const target = new THREE.Vector3(), paper = new THREE.Color(0xd9dbd3);
  let mode = 'first', walkMode = 'first', flat = true, yaw = 0, pitch = 1, dist = 20, aim = null, hidden = [], sky = null, clock = 0;
  const want = { yaw: 0, pitch: 1, dist: 20 };   // the plan camera moves softly to this
  let grip = null, pinch = 0;   // grip: the place on the floor that stays under the pointer during a zoom
  let fov = 0, back = 2.5, backWant = 2.5, reach = 2.5;   // zoom: the lens in first person, the distance in third person

  // ---------- what only a floor plan shows: the cut surface of the walls, and a light skin on the outside
  const caps = new THREE.Group(); caps.visible = false; scene.add(caps);
  const ink = new THREE.MeshBasicMaterial({ color: 0x565b55, toneMapped: false });
  for (const [a, b, c, d] of meta.walls) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), ink);
    m.position.set((a + c) / 2, CUT - 0.004, -(b + d) / 2); caps.add(m);
  }
  // the outside of the outer walls is black in the bake, because no light reaches it
  const skin = new THREE.MeshBasicMaterial({ color: 0xbfc1b9, toneMapped: false }), solid = meta.walls.concat(meta.rooms.map((r) => r.rect));
  const inside = (x, y) => solid.some(([a, b, c, d]) => x > Math.min(a, c) - 0.01 && x < Math.max(a, c) + 0.01 && y > Math.min(b, d) - 0.01 && y < Math.max(b, d) + 0.01);
  const windows = (meta.curtains || []).map((c) => c.win), STEP = 0.1;
  for (const [a, b, c, d] of meta.walls) {
    const high = windows.some(([p, , q]) => Math.abs(a - p) < 0.05 && Math.abs(c - q) < 0.05) ? 0.85 : CUT;   // below a window only
    for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [from, to] = nx ? [b, d] : [a, c], n = Math.max(1, Math.round((to - from) / STEP)), w = (to - from) / n;
      for (let i = 0; i < n; i++) {
        const t = from + (i + 0.5) * w, x = nx ? (nx > 0 ? c : a) : t, y = ny ? (ny > 0 ? d : b) : t;
        if (inside(x + nx * 0.06, y + ny * 0.06)) continue;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.002, high), skin);
        m.position.set(x + nx * 0.003, high / 2, -(y + ny * 0.003)); m.rotation.y = Math.atan2(nx, -ny); caps.add(m);
      }
    }
  }

  // ---------- you: the figure, a ring under it in the plan, and the mark on the floor where a click takes you
  const avatar = buildAvatar(); avatar.root.visible = false; scene.add(avatar.root);
  const flatMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity, depthWrite: false });
  const here = new THREE.Group(); here.visible = false; scene.add(here);
  here.add(new THREE.Mesh(new THREE.RingGeometry(0.36, 0.42, 48).rotateX(-Math.PI / 2), flatMat(0x174d3c, 0.95)), new THREE.Mesh(new THREE.CircleGeometry(0.36, 48).rotateX(-Math.PI / 2), flatMat(0x174d3c, 0.16)));
  const nose = new THREE.Mesh(new THREE.CircleGeometry(0.1, 3).rotateX(-Math.PI / 2), flatMat(0x174d3c, 0.95)); nose.position.x = 0.52; here.add(nose);
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.19, 40).rotateX(-Math.PI / 2), flatMat(0xffffff, 0.75)); mark.visible = false; mark.renderOrder = 3; scene.add(mark);
  const goal = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.17, 40).rotateX(-Math.PI / 2), flatMat(0x2f8f6d, 0.9)); goal.visible = false; goal.renderOrder = 3; scene.add(goal);
  for (const o of [here, mark, goal]) o.traverse((q) => { q.raycast = () => {}; });

  const labels = $('room-labels'), names = { 'Bedroom 1': 'Bedroom', Living: 'Living room' };
  for (const r of meta.rooms) {
    if (/west|Corridor|Storage/.test(r.name)) continue;
    const b = document.createElement('button'), [a, c, d, e] = r.rect; b.type = 'button';
    const s = r.size || [Math.abs(d - a), Math.abs(e - c)];
    b.innerHTML = `${names[r.name] || r.name}<small>${s.map((v) => v.toFixed(2)).join(' × ')} m</small>`; b.title = 'Go into this room';
    b.at = new THREE.Vector3((a + d) / 2, 0.1, -(c + e) / 2);
    b.addEventListener('click', () => { const k = ctx.roomKey(r); if (k && meta.spawn[k[0]]) ctx.goTo(k[0]); else { [me.x, me.y] = ctx.freeSpot((a + d) / 2, (c + e) / 2); set(walkMode); } });
    labels.append(b);
  }

  // ---------- switching
  function fit() {   // the whole apartment in view, clear of the controls, whatever the shape of the window
    const aspect = canvas.clientWidth / canvas.clientHeight, half = Math.tan((cam.fov * Math.PI) / 360), w = x1 - x0 + 1, h = y1 - y0 + 1;
    want.dist = Math.max(h / (2 * half), w / (2 * half * aspect)) * (flat ? 1.34 : 1.2);
    aim = new THREE.Vector3((x0 + x1) / 2, 0, -(y0 + y1) / 2 + (flat ? h * 0.06 : 0)); grip = null;
  }
  function plan(toFlat) { flat = toFlat; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); want.yaw = flat ? 0 : -0.5; want.pitch = flat ? Math.PI / 2 : 0.95; labels.hidden = mode !== 'plan' || !flat; fit(); hooks.changed?.('view'); }
  function set(next) {
    if (next === mode) return;
    const end = hooks.dissolve?.(), over = next === 'plan', was = mode === 'plan'; mode = next; hooks.overview = over; if (!over) walkMode = next;
    if (over && !was) {
      hidden = []; modelRoot.traverse((o) => { if (/^Outside_/.test(o.name) && o.visible) { o.visible = false; hidden.push(o); } });
      sky = [scene.background, scene.backgroundIntensity]; scene.background = paper;
    }
    if (!over && was) { for (const o of hidden) o.visible = true; [scene.background, scene.backgroundIntensity] = sky; }
    cut.constant = over ? CUT : 1000;   // this also cuts the ceiling away; its shadow stays
    caps.visible = here.visible = over; mark.visible = false;
    $('stage').classList.toggle('overview', over);
    ctx.setViewCamera(over ? cam : null, over ? CUT : Infinity);
    if (over) { plan(flat); target.copy(aim); aim = null; dist = want.dist * 0.82; yaw = want.yaw - (flat ? 0 : 0.35); pitch = want.pitch - (flat ? 0 : 0.2); } else { labels.hidden = true; back = backWant; reach = back * 0.6; }   // it starts close by and moves out
    for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === next);
    hooks.changed?.('view'); end?.();
  }

  // ---------- cameras
  function wallDistance(ax, ay, bx, by) {   // how much of the line a-b is free of walls and closed doors (0..1)
    let free = 1;
    for (const [p, q, r, s] of meta.walls) {
      const g = 0.12; let t0 = 0, t1 = 1, ok = true;
      for (const [o, d, lo, hi] of [[ax, bx - ax, p - g, r + g], [ay, by - ay, q - g, s + g]]) {
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) ok = false; continue; }
        const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      }
      if (ok && t0 < t1) free = Math.min(free, t0);
    }
    for (const d of ctx.doors) {
      const [p, q, r, s] = ctx.leafSeg(d), vx = bx - ax, vy = by - ay, wx = r - p, wy = s - q, den = vx * wy - vy * wx; if (Math.abs(den) < 1e-9) continue;
      const t = ((p - ax) * wy - (q - ay) * wx) / den, u = ((p - ax) * vy - (q - ay) * vx) / den; if (t > 0 && t < free && u > -0.1 && u < 1.1) free = Math.max(0, t - 0.1);
    }
    return free;
  }
  hooks.camera = () => {   // after index.html put the camera at your eyes
    if (mode !== 'third') return;
    const tilt = Math.max(-0.9, Math.min(0.5, me.pitch)), flatBack = Math.cos(tilt) * back, side = Math.min(0.32, back * 0.13), c = Math.cos(me.yaw), s = Math.sin(me.yaw);
    const bx = me.x - c * flatBack + s * side, by = me.y - s * flatBack - c * side, free = back * wallDistance(me.x, me.y, bx, by);
    reach = free < reach ? free : reach + (free - reach) * 0.08;
    const k = reach / back;
    camera.position.set(me.x + (bx - me.x) * k, Math.min(2.42, Math.max(0.25, 1.5 + 0.22 * k - Math.sin(tilt) * reach)), -(me.y + (by - me.y) * k));
    camera.rotation.set(tilt - 0.08, me.yaw - Math.PI / 2, 0);
  };
  hooks.frame = (dt = 0) => {   // each frame, before the render
    clock += dt; avatar.update(me, dt || 1e-4, clock); const ease = 1 - Math.exp(-dt * 9);
    back += (backWant - back) * ease; const lensWant = fov || (canvas.clientWidth < canvas.clientHeight ? 80 : 70); if (Math.abs(camera.fov - lensWant) > 0.02) { hooks.fov = camera.fov += (lensWant - camera.fov) * ease; camera.updateProjectionMatrix(); }
    avatar.root.visible = mode === 'plan' || (mode === 'third' && reach > 0.62);
    const r = ctx.route; goal.visible = !!r; if (r) { const e = r.path[r.path.length - 1]; goal.position.set(e[0], 0.026, -e[1]); goal.scale.setScalar((mode === 'plan' ? 1.7 : 1) * (1 + 0.12 * Math.sin(clock * 5))); if (mark.visible && Math.hypot(mark.position.x - e[0], mark.position.z + e[1]) < 0.3) mark.visible = false; }
    if (mode !== 'plan') return;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    if (Math.abs(cam.aspect - aspect) > 1e-3) { cam.aspect = aspect; fit(); }
    if (aim) { target.lerp(aim, 1 - Math.exp(-dt * 6)); if (target.distanceTo(aim) < 0.01) aim = null; }
    yaw += (want.yaw - yaw) * ease; pitch += (want.pitch - pitch) * ease; dist += (want.dist - dist) * ease;
    const put = () => { const c = Math.cos(pitch); cam.position.set(target.x + dist * Math.sin(yaw) * c, dist * Math.sin(pitch), target.z + dist * Math.cos(yaw) * c); cam.rotation.set(-pitch, yaw, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
    put();
    if (grip) { const g = ground(grip.ndc); if (g) { target.x = Math.min(x1, Math.max(x0, target.x + grip.at.x - g.x)); target.z = Math.min(-y0, Math.max(-y1, target.z + grip.at.z - g.z)); put(); } if (Math.abs(want.dist - dist) < 0.01) grip = null; }
    here.position.set(me.x, 0.03, -me.y); here.rotation.y = me.yaw;
    renderer.toneMappingExposure = 0.62;   // one exposure for all rooms together
    if (flat) for (const b of labels.children) {
      const p = b.at.clone().project(cam);
      b.style.transform = `translate(-50%, -50%) translate(${((p.x + 1) / 2) * canvas.clientWidth}px, ${((1 - p.y) / 2) * canvas.clientHeight}px)`;
    }
  };
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ground = (ndc) => { ray.setFromCamera(new THREE.Vector2(...ndc), cam); return ray.ray.intersectPlane(floor, new THREE.Vector3()); };
  hooks.look = (dx, dy) => {
    if (pinch) return true;
    if (mode !== 'plan') return false; grip = null;
    const k = (2 * dist * Math.tan((cam.fov * Math.PI) / 360)) / canvas.clientHeight; aim = null;   // k = metres for each pixel
    if (flat) { target.x = Math.min(x1, Math.max(x0, target.x - dx * k)); target.z = Math.min(-y0, Math.max(-y1, target.z - dy * k)); }
    else { want.yaw -= dx * 0.005; want.pitch = Math.min(1.5, Math.max(0.35, want.pitch + dy * 0.005)); }
    return true;
  };
  function zoom(step, e = null) {   // step > 0 = closer; e: the pointer, the place below it stays below it
    if (mode === 'plan') {
      const ndc = e && ctx.ndcOf(e), at = ndc && ground(ndc); grip = at ? { ndc, at } : null; if (at) aim = null;
      want.dist = Math.min(45, Math.max(3.4, want.dist * Math.pow(0.88, step)));
    } else if (mode === 'third') backWant = Math.min(4.5, Math.max(1.1, backWant * Math.pow(0.9, step)));
    else fov = Math.min(88, Math.max(30, (fov || camera.fov) * Math.pow(0.94, step)));
  }
  function reset() { if (mode === 'plan') return plan(flat); me.pitch = -0.05; if (mode === 'third') backWant = 2.5; else fov = 0; }
  const wheel = (e) => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1) * (e.ctrlKey ? 4 : 1); zoom(-Math.max(-1.6, Math.min(1.6, d / 90)), e); };   // a wheel, or two fingers on a touchpad
  for (const o of [canvas, labels]) o.addEventListener('wheel', wheel, { passive: false });
  const touch = new Map(), apart = () => { const [a, b] = [...touch.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };   // two fingers on a touch screen
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 2) pinch = apart(); }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!touch.has(e.pointerId)) return; touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size !== 2 || !pinch) return;
    const now = apart(), [a, b] = [...touch.values()]; zoom(Math.log(now / pinch) / (mode === 'plan' ? 0.128 : 0.062), { clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }); pinch = now;
  }, true);
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { touch.delete(e.pointerId); if (touch.size < 2) pinch = 0; }, true);
  hooks.toWalk = () => set(walkMode);

  // ---------- the mark on the floor under the pointer: a place in sight that you can stand on
  let last = 0;
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) { mark.visible = false; return; }
    const now = performance.now(); if (now - last < 45) return; last = now;
    const f = hooks.busy?.() || ctx.route ? null : ctx.floorAt(ctx.ndcOf(e));
    mark.visible = !!f && !!ctx.roomAt(...f) && !ctx.hit(...f) && (mode === 'plan' || (Math.hypot(f[0] - camera.position.x, f[1] + camera.position.z) < 9 && wallDistance(camera.position.x, -camera.position.z, ...f) > 0.97));
    if (mark.visible) { mark.position.set(f[0], 0.028, -f[1]); mark.scale.setScalar(mode === 'plan' ? 1.6 : 1); }
  });
  canvas.addEventListener('pointerleave', () => { mark.visible = false; });

  function warm() {   // draw everything one time while the page still loads: the first look at another room or at the plan is then smooth
    const c = new THREE.PerspectiveCamera(60, 1, 0.1, 200), p = camera.position.clone(); c.position.set((x0 + x1) / 2, 16, -(y0 + y1) / 2); c.rotation.set(-Math.PI / 2, 0, 0); c.updateMatrixWorld();
    const shown = [caps, here, avatar.root].filter((o) => !o.visible); for (const o of shown) o.visible = true; renderer.render(scene, c); for (const o of shown) o.visible = false; camera.position.copy(p);
  }
  const project = (x, y, z = 0) => { const v = new THREE.Vector3(x, z, -y).project(mode === 'plan' ? cam : camera); return [((v.x + 1) / 2) * canvas.clientWidth, ((1 - v.y) / 2) * canvas.clientHeight, v.z]; };
  const centreOn = (x, y) => { aim = new THREE.Vector3(x, 0, -y); };
  return { set, plan, warm, zoom, reset, project, centreOn, mode: () => mode, walkMode: () => walkMode, flat: () => flat, avatar };
}
