// Views: walk (first person), 3D overview (the flat without its ceiling) and floor plan (straight from above).
// Furniture can be moved in every view; a click on a floor in an overview walks you there.
import * as THREE from 'three';

const CUT = 2.45;   // the walls are cut at this height (m), above the tall cupboards

export function setupViews(ctx) {
  const { $, meta, scene, renderer, modelRoot, canvas, me, hooks } = ctx;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.5, 150); cam.rotation.order = 'YXZ';
  const [x0, y0, x1, y1] = ctx.bounds(), clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), CUT)];
  const target = new THREE.Vector3(), paper = new THREE.Color(0xd8d4cb);
  let mode = 'walk', yaw = 0, pitch = 1, dist = 20, hidden = [], sky = null;

  const caps = new THREE.Group(); caps.visible = false; scene.add(caps);   // the cut surface of the walls
  const ink = new THREE.MeshBasicMaterial({ color: 0x4a4640, toneMapped: false });
  for (const [a, b, c, d] of meta.walls) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), ink);
    m.position.set((a + c) / 2, CUT - 0.004, -(b + d) / 2); caps.add(m);
  }
  // the outside of the outer walls is black in the bake (no light reaches it), so an overview covers it with a light skin
  const skin = new THREE.MeshBasicMaterial({ color: 0xb9b3a8, toneMapped: false }), solid = meta.walls.concat(meta.rooms.map((r) => r.rect));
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
  const here = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc2512f, toneMapped: false, depthTest: false, transparent: true }));
  here.renderOrder = 9; here.visible = false; scene.add(here);

  const labels = $('room-labels'), names = { 'Bedroom 1': 'Bedroom' };
  for (const r of meta.rooms) {
    if (/west|Corridor|Storage/.test(r.name)) continue;
    const b = document.createElement('button'), [a, c, d, e] = r.rect; b.type = 'button';
    const s = r.size || [Math.abs(d - a), Math.abs(e - c)];
    b.innerHTML = `${names[r.name] || r.name}<small>${s.map((v) => v.toFixed(2)).join(' × ')} m</small>`;
    b.at = new THREE.Vector3((a + d) / 2, 0.1, -(c + e) / 2);
    b.addEventListener('click', () => { [me.x, me.y] = ctx.freeSpot((a + d) / 2, (c + e) / 2); set('walk'); });
    labels.append(b);
  }

  function frame() {   // the whole flat in view, whatever the window's shape
    const aspect = canvas.clientWidth / canvas.clientHeight, half = Math.tan((cam.fov * Math.PI) / 360);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    dist = Math.max(h / (2 * half), w / (2 * half * aspect)) * (mode === 'plan' ? 1.32 : 1.2);
    target.set((x0 + x1) / 2, 0, -(y0 + y1) / 2 + (mode === 'plan' ? 0.5 : 0));
  }
  function set(next) {
    if (next === mode) return;
    const over = next !== 'walk', was = mode !== 'walk'; mode = next; hooks.overview = over;
    if (over && document.pointerLockElement) document.exitPointerLock();
    if (over && !was) {
      hidden = []; modelRoot.traverse((o) => { if (/^(Ceiling|Outside_)/.test(o.name) && o.visible) { o.visible = false; hidden.push(o); } });
      sky = [scene.background, scene.backgroundIntensity]; scene.background = paper;
    }
    if (!over && was) { for (const o of hidden) o.visible = true; [scene.background, scene.backgroundIntensity] = sky; }
    renderer.clippingPlanes = over ? clip : [];
    caps.visible = here.visible = over; labels.hidden = next !== 'plan';
    $('stage').classList.toggle('overview', over);
    if (over) { yaw = next === 'plan' ? 0 : -0.5; pitch = next === 'plan' ? Math.PI / 2 : 0.95; frame(); }
    ctx.setViewCamera(over ? cam : null, over ? CUT : Infinity);
    for (const k of ['walk', 'orbit', 'plan']) $(`view-${k}`).setAttribute('aria-pressed', k === next);
  }
  hooks.frame = () => {   // each frame, before the render
    if (mode === 'walk') return;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    if (cam.aspect !== aspect) { cam.aspect = aspect; frame(); }
    const c = Math.cos(pitch);
    cam.position.set(target.x + dist * Math.sin(yaw) * c, dist * Math.sin(pitch), target.z + dist * Math.cos(yaw) * c);
    cam.rotation.set(-pitch, yaw, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    here.position.set(me.x, 0.05, -me.y);
    renderer.toneMappingExposure = 0.62;   // one exposure for all rooms together
    if (mode === 'plan') for (const b of labels.children) {
      const p = b.at.clone().project(cam);
      b.style.transform = `translate(-50%, -50%) translate(${((p.x + 1) / 2) * canvas.clientWidth}px, ${((1 - p.y) / 2) * canvas.clientHeight}px)`;
    }
  };
  hooks.look = (dx, dy) => {
    if (mode === 'walk') return false;
    const k = (2 * dist * Math.tan((cam.fov * Math.PI) / 360)) / canvas.clientHeight;   // metres for each pixel
    if (mode === 'plan') { target.x = Math.min(x1, Math.max(x0, target.x - dx * k)); target.z = Math.min(-y0, Math.max(-y1, target.z - dy * k)); }
    else { yaw -= dx * 0.005; pitch = Math.min(1.5, Math.max(0.35, pitch + dy * 0.005)); }
    return true;
  };
  hooks.tap = (ndc) => {   // a click on a floor: walk there
    if (mode === 'walk') return false;
    const f = ctx.floorAt(ndc); if (f && ctx.roomAt(...f)) { [me.x, me.y] = ctx.freeSpot(...f); set('walk'); }
    return true;
  };
  const zoom = (f) => { if (mode !== 'walk') dist = Math.min(45, Math.max(4, dist * f)); };
  canvas.addEventListener('wheel', (e) => { if (mode !== 'walk' && !ctx.picked()) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); } }, { passive: false });
  hooks.toWalk = () => set('walk');
  for (const k of ['walk', 'orbit', 'plan']) $(`view-${k}`).addEventListener('click', () => { set(k); canvas.focus({ preventScroll: true }); });
  addEventListener('keydown', (e) => { if (!e.target.matches?.('input, select') && !e.repeat && e.code === 'KeyV') set({ walk: 'orbit', orbit: 'plan', plan: 'walk' }[mode]); });
  $('views').hidden = false;
  const project = (x, y, z) => { const v = new THREE.Vector3(x, z, -y).project(cam); return [((v.x + 1) / 2) * canvas.clientWidth, ((1 - v.y) / 2) * canvas.clientHeight]; };   // for tests
  return { set, project, mode: () => mode };
}
