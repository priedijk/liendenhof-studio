// The light that works in real time, on top of the baked light of the rooms:
// - the sun, with shadows of the walls, the window frames and the furniture
// - the light of the room on everything that is not baked (furniture, doors, cats): a picture of the room in all directions
// - the soft dark area on the floor below a piece, drawn from its own shape
// - the number of pixels: as many as this computer can draw smoothly
import * as THREE from 'three';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';

export const ENV_GAIN = 1.25;   // the materials have an envMapIntensity of about 0.6 for a dull surface: together about 1
THREE.ShaderChunk.envmap_physical_pars_fragment = THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('envMapColor.rgb * envMapIntensity', `envMapColor.rgb * vec3( 0.97, 1.0, 1.07 ) * envMapIntensity * ${ENV_GAIN.toFixed(2)}`);

const NO_SHADOW = /Glass|LED|shadow|Distant|Mirror/;
export function shades(o, on = true) {   // o gives and takes shadow; glass and lamps do not give it
  const list = [].concat(o.material), clear = list.every((m) => NO_SHADOW.test(m.name || '') || (m.transparent && m.opacity < 0.5) || m.isMeshBasicMaterial);
  o.castShadow = on && !clear; o.receiveShadow = on && !list.some((m) => m.isMeshBasicMaterial);
}

// ---------- the sun: low, from the north-east, so it comes in through the windows
export function makeSun(scene, renderer, centre, touch) {
  const sun = new THREE.DirectionalLight(0xffe2bd, 1), towards = new THREE.Vector3(0.46, 0.5, -0.8).normalize();
  sun.position.copy(centre).addScaledVector(towards, 16); sun.target.position.copy(centre); sun.castShadow = true;
  const size = touch ? 1536 : 3072, s = sun.shadow; s.mapSize.set(size, size); s.radius = touch ? 2 : 3.2; s.bias = -0.0003; s.normalBias = 0.018;
  Object.assign(s.camera, { left: -8.2, right: 8.2, top: 6.6, bottom: -6.6, near: 2, far: 32 }); s.camera.updateProjectionMatrix();
  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.25, 12.4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); roof.position.set(centre.x, 2.74, centre.z); roof.castShadow = true; roof.raycast = () => {};   // not visible: no sun through the joint of the walls and the ceiling
  scene.add(sun, sun.target, roof); renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  return sun;
}

// ---------- the light of the room: what you see from the middle of the living room, in all directions
export function makeRoomLight(scene, renderer, at, { hide, outside }) {
  const cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), eye = new THREE.CubeCamera(0.1, 400, cube), pmrem = new THREE.PMREMGenerator(renderer);
  eye.position.copy(at); scene.add(eye); let last = null;
  return () => {
    const gone = hide().filter((o) => o.visible); scene.traverseVisible((o) => { if (o.isMesh && ![].concat(o.material).some((m) => m.lightMap || /^Outside/.test(m.name || ''))) gone.push(o); });   // the rooms and the view only: they carry all the light, and few shaders
    const cut = renderer.clippingPlanes[0], level = cut.constant, sky = scene.backgroundIntensity, colours = outside.map((m) => m.color.clone());
    for (const o of gone) o.visible = false; cut.constant = 1000; outside.forEach((m) => m.color.multiplyScalar(2)); scene.backgroundIntensity = sky * 2;   // the windows are the strongest light
    eye.update(renderer, scene);
    for (const o of gone) o.visible = true; cut.constant = level; outside.forEach((m, i) => m.color.copy(colours[i])); scene.backgroundIntensity = sky;
    const next = pmrem.fromCubemap(cube.texture); scene.environment = next.texture; last?.dispose(); last = next;
  };
}

// ---------- the dark area on the floor: the piece from below, darker where it is close to the floor, then blurred
const UP = 0.75, below = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
below.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), pow( 1.0 - fragCoordZ, 1.6 ) );'); };
const look = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, UP), room = new THREE.Scene(), flat = new THREE.Scene(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), straight = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const blur = [[HorizontalBlurShader, 'h'], [VerticalBlurShader, 'v']].map(([s, k]) => [new THREE.ShaderMaterial({ ...s, uniforms: THREE.UniformsUtils.clone(s.uniforms), depthTest: false, blending: THREE.NoBlending }), k]);
flat.add(sheet); sheet.frustumCulled = false; let spare = null;
export function softShadow(renderer, node, [x0, y0, x1, y1], lift) {   // node: the piece at its own zero point; the box in plan coordinates
  const M = 0.3, w = x1 - x0 + 2 * M, d = y1 - y0 + 2 * M, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, S = 192, target = new THREE.WebGLRenderTarget(S, S); spare ||= new THREE.WebGLRenderTarget(S, S);
  const home = node.parent, p = node.position.clone(), r = node.rotation.clone(), k = node.scale.x, old = { t: renderer.getRenderTarget(), c: renderer.getClearColor(new THREE.Color()), a: renderer.getClearAlpha(), s: renderer.shadowMap.needsUpdate };
  room.add(node); node.position.set(0, 0, 0); node.rotation.set(0, 0, 0); node.scale.setScalar(1);
  Object.assign(look, { left: -w / 2, right: w / 2, top: d / 2, bottom: -d / 2 }); look.position.set(cx, 0.001, -cy); look.up.set(0, 0, -1); look.lookAt(cx, 1, -cy); look.updateProjectionMatrix();
  room.overrideMaterial = below; renderer.shadowMap.needsUpdate = false; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(target); renderer.clear(); renderer.render(room, look);
  for (const step of [1, 0.45]) for (const [m, axis] of blur) {
    const from = axis === 'h' ? target : spare, to = axis === 'h' ? spare : target; m.uniforms.tDiffuse.value = from.texture; m.uniforms[axis].value = (0.028 * step) / (axis === 'h' ? w : d);
    sheet.material = m; renderer.setRenderTarget(to); renderer.clear(); renderer.render(flat, straight);
  }
  renderer.setRenderTarget(old.t); renderer.setClearColor(old.c, old.a); renderer.shadowMap.needsUpdate = old.s;
  home ? home.add(node) : room.remove(node); node.position.copy(p); node.rotation.copy(r); node.scale.setScalar(k);
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(cx, lift, -cy), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));   // seen from below: mirrored
  const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ name: 'shadow', map: target.texture, color: 0x000000, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  s.renderOrder = 1; s.raycast = () => {}; s.drop = () => { target.dispose(); g.dispose(); s.material.dispose(); }; return s;
}

// ---------- the number of pixels: a limit for the size of the picture, and a lower one when the computer cannot keep up
export function makePixels(renderer, canvas, touch) {
  let quality = 1, slow = 0, n = 0, rest = 2;
  const ratio = () => Math.min(devicePixelRatio, 2, Math.sqrt((touch ? 1.5e6 : 2.8e6) / Math.max(1, canvas.clientWidth * canvas.clientHeight))) * quality;
  return { ratio, frame(dt) {   // dt in seconds; true when the size has to change
    if (dt > 0.2 || document.hidden) { rest = 1; return false; } if ((rest -= dt) > 0) return false;
    n++; if (dt > 0.026) slow++; if (n < 150) return false;
    const bad = slow > 90; n = slow = 0; if (!bad || quality < 0.75) return false; quality *= 0.88; rest = 1; return true;
  } };
}
