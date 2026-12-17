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

// ---------- the light of the room: what you see from the middle of the living room, in all directions. The study and the
// bedroom have their own picture, only for the reflection in their floor
export function makeRoomLight(scene, renderer, eyes, { hide, outside }) {
  const cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), eye = new THREE.CubeCamera(0.1, 400, cube), pmrem = new THREE.PMREMGenerator(renderer);
  scene.add(eye); const last = [], wait = [];
  const take = (i) => {
    const gone = hide().filter((o) => o.visible); scene.traverseVisible((o) => { if (o.isMesh && ![].concat(o.material).some((m) => m.lightMap || /^Outside/.test(m.name || ''))) gone.push(o); });   // the rooms and the view only: they carry all the light, and few shaders
    const cut = renderer.clippingPlanes[0], level = cut.constant, sky = scene.backgroundIntensity, colours = outside.map((m) => m.color.clone());
    for (const o of gone) o.visible = false; cut.constant = 1000; outside.forEach((m) => m.color.multiplyScalar(2)); scene.backgroundIntensity = sky * 2;   // the windows are the strongest light
    const shine = SURFACE.shine.value; SURFACE.shine.value = 0; eye.position.copy(eyes[i]); eye.update(renderer, scene); SURFACE.shine.value = shine;
    for (const o of gone) o.visible = true; cut.constant = level; outside.forEach((m, k) => m.color.copy(colours[k])); scene.backgroundIntensity = sky;
    const next = pmrem.fromCubemap(cube.texture); if (!i) scene.environment = next.texture; SURFACE[`roomEnv${i}`].value = next.texture; last[i]?.dispose(); last[i] = next;
  };
  // day <-> evening without steps: the pictures of the end are taken at the start (to[], one a frame), and then each frame a quad mixes the two
  // pictures (they share the PMREM layout) into mix[]: one cheap pass in place of a new picture of the room every few frames
  const to = [], mix = [], quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { a: { value: null }, b: { value: null }, w: { value: 0 } },
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: 'precision highp float; uniform sampler2D a; uniform sampler2D b; uniform float w; out vec4 c;\nvoid main() { ivec2 p = ivec2( gl_FragCoord.xy ); c = mix( texelFetch( a, p, 0 ), texelFetch( b, p, 0 ), w ); }' }));
  const flat = new THREE.Scene(), cam = new THREE.Camera(); flat.add(quad); quad.frustumCulled = false;
  const show = (i, t) => { if (!i) scene.environment = t; SURFACE[`roomEnv${i}`].value = t; };
  const drop = () => { for (const t of to) t?.dispose(); to.length = 0; };
  return { fresh() { drop(); take(0); wait.length = 0; for (let i = 1; i < eyes.length; i++) wait.push(i); }, later() { if (wait.length) take(wait.shift()); },   // one picture for each frame, so that nothing stops
    aim(setEnd) {   // one picture of the end; true when there are enough. setEnd(true) puts the scene in the light of the end, setEnd(false) back
      if (wait.length) return false;   // first the pictures of now
      const i = to.length, was = last[i]; setEnd(true); last[i] = null; take(i); to[i] = last[i]; last[i] = was; show(i, was.texture); setEnd(false); return to.length === eyes.length;
    },
    turn() { for (let i = 0; i < to.length; i++) [last[i], to[i]] = [to[i], last[i]]; },   // back to where the fade came from: the same pictures, the other way
    blend(w) {   // 0 = the old pictures, 1 = the ones of the end
      if (!to.length) return; const back = renderer.getRenderTarget(), clip = renderer.clippingPlanes; renderer.clippingPlanes = [];
      for (let i = 0; i < to.length; i++) {
        const src = last[i], u = quad.material.uniforms;
        if (!mix[i] || mix[i].width !== src.width || mix[i].height !== src.height) {   // PMREM leaves its last sub-viewport on the target: the copy draws everything
          mix[i]?.dispose(); mix[i] = src.clone(); mix[i].texture.mapping = THREE.CubeUVReflectionMapping; mix[i].viewport.set(0, 0, src.width, src.height); mix[i].scissor.set(0, 0, src.width, src.height); mix[i].scissorTest = false;
        }
        u.a.value = src.texture; u.b.value = to[i].texture; u.w.value = w; renderer.setRenderTarget(mix[i]); renderer.render(flat, cam); show(i, mix[i].texture);
      }
      renderer.setRenderTarget(back); renderer.clippingPlanes = clip;
    },
    land() { for (let i = 0; i < to.length; i++) { last[i]?.dispose(); last[i] = to[i]; show(i, last[i].texture); } to.length = 0; },   // the end is reached
    aimed: () => to.length > 0 };
}

// ---------- the finish of the baked surfaces, in their shader: a little more shadow where two surfaces meet, the fine texture of a
// painted wall, and the reflection of the windows in the wooden floor
const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
export const SURFACE = { field: { value: blank }, fieldBox: { value: new THREE.Vector4(0, 0, 1, 1) }, grit: { value: blank }, shine: { value: 1 }, roomEnv0: { value: blank }, roomEnv1: { value: blank }, roomEnv2: { value: blank },
  roomBox: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, roomEye: { value: [0, 1, 2].map(() => new THREE.Vector3()) } };
export const surfaceOf = (name) => (/^(Wall |Ceiling)/.test(name) ? 1 : /^Oak floor/.test(name) ? 2 : /^(Floor tile|Bath wall)/.test(name) ? 3 : 0);
export function makeSurfaces(walls, low, [x0, y0, x1, y1], rooms, eyes) {   // walls, low: rectangles on the plan; low = what stands on the floor and does not move
  const C = 0.025, nx = Math.ceil((x1 - x0) / C), ny = Math.ceil((y1 - y0) / C), d = new Uint8Array(nx * ny * 4), far = (list, x, y) => { let m = 0.25; for (const [a, b, c, e] of list) { const u = Math.max(a - x, 0, x - c), v = Math.max(b - y, 0, y - e), q = u * u + v * v; if (q < m) m = q; } return Math.sqrt(m); };   // at most 50 cm
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * C, y = y0 + (j + 0.5) * C, k = (j * nx + i) * 4, w = far(walls, x, y); d[k] = w * 510; d[k + 1] = Math.min(w, far(low, x, y)) * 510; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, nx, ny); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; SURFACE.field.value = t; SURFACE.fieldBox.value.set(x0, y0, nx * C, ny * C);
  const S = 256, g = new Float32Array(S * S), h = new Uint8Array(S * S * 4); let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [r, n, a] of [[6, 420, 0.55], [3, 1900, 0.5], [1.5, 7000, 0.4]]) for (let i = 0; i < n; i++) { const X = rnd() * S, Y = rnd() * S, q = a * (rnd() - 0.35), e = Math.ceil(r * 2); for (let v = -e; v <= e; v++) for (let u = -e; u <= e; u++) { const x = (Math.floor(X) + u + S) % S, y = (Math.floor(Y) + v + S) % S; g[y * S + x] += q * Math.exp(-(u * u + v * v) / (r * r)); } }
  const lo = Math.min(...g), hi = Math.max(...g); g.forEach((v, i) => { const c = (255 * (v - lo)) / (hi - lo); h[i * 4] = h[i * 4 + 1] = h[i * 4 + 2] = c; h[i * 4 + 3] = 255; });
  const q = new THREE.DataTexture(h, S, S); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 4; q.needsUpdate = true; SURFACE.grit.value = q;
  rooms.forEach(([a, b, c, e], i) => { SURFACE.roomBox.value[i].set(a, -e, c, -b); SURFACE.roomEye.value[i].copy(eyes[i]); });
}
export const SURFACE_PARS = `
uniform float surf; uniform float shine; uniform sampler2D field; uniform vec4 fieldBox; uniform sampler2D grit;
uniform sampler2D roomEnv0; uniform sampler2D roomEnv1; uniform sampler2D roomEnv2; uniform vec4 roomBox[ 3 ]; uniform vec3 roomEye[ 3 ];
vec2 wallFar( vec2 xz ) { return texture2D( field, ( vec2( xz.x, - xz.y ) - fieldBox.xy ) / fieldBox.zw ).rg * 0.5; }`;
// vLampW = the place in the room (three.js axes); irradiance and totalEmissiveRadiance are variables of three.js
export const SURFACE_MAIN = `
	if ( surf > 0.5 ) {
		vec3 sN = inverseTransformDirection( normal, viewMatrix ); float dark;
		if ( sN.y > 0.5 ) { float d = wallFar( vLampW.xz ).g; dark = 0.3 * exp( - d / 0.07 ) + 0.16 * exp( - d / 0.3 ); }
		else if ( sN.y < - 0.5 ) { float d = wallFar( vLampW.xz ).r; dark = 0.14 * exp( - d / 0.06 ) + 0.1 * exp( - d / 0.3 ); }
		else {
			float c = clamp( ( 0.23 - wallFar( vLampW.xz + sN.xz * 0.24 ).r ) / 0.23, 0.0, 1.0 );
			dark = 0.24 * c * c + 0.2 * exp( - max( vLampW.y, 0.0 ) / 0.12 ) + 0.12 * exp( - max( 2.6 - vLampW.y, 0.0 ) / 0.1 );
		}
		float lit = 1.0 - min( dark, 0.5 );
		irradiance *= vec3( lit, pow( lit, 1.05 ), pow( lit, 1.12 ) );
		if ( surf < 1.5 ) {
			vec2 q = ( abs( sN.y ) > 0.5 ? vLampW.xz : vec2( vLampW.x + vLampW.z, vLampW.y ) ) / 0.42;
			irradiance *= 1.0 + 0.16 * ( texture2D( grit, q ).r - texture2D( grit, q + vec2( 0.006, 0.006 ) ).r );
		}
		#ifdef ENVMAP_TYPE_CUBE_UV
		else if ( surf < 2.5 ) {
			for ( int i = 0; i < 3; i ++ ) {
				vec4 b = roomBox[ i ]; if ( vLampW.x < b.x || vLampW.x > b.z || vLampW.z < b.y || vLampW.z > b.w ) continue;
				vec3 sV = normalize( cameraPosition - vLampW ), r = reflect( - sV, vec3( 0.0, 1.0, 0.0 ) );
				float tone = dot( diffuseColor.rgb, vec3( 0.333 ) ), rough = clamp( 0.3 + 0.35 * ( 0.4 - tone ), 0.24, 0.42 );
				vec3 side = ( mix( vec3( b.x, 0.0, b.y ), vec3( b.z, 2.6, b.w ), step( 0.0, r ) ) - vLampW ) / r;
				vec3 to = vLampW + r * min( min( side.x, side.y ), side.z ) - roomEye[ i ];
				vec3 seen = i == 0 ? textureCubeUV( roomEnv0, to, rough ).rgb : i == 1 ? textureCubeUV( roomEnv1, to, rough ).rgb : textureCubeUV( roomEnv2, to, rough ).rgb;
				radiance = vec3( 0.0 ); totalEmissiveRadiance += shine * lit * seen * ( 0.05 + 0.95 * pow( 1.0 - max( sV.y, 0.0 ), 4.5 ) ); break;
			}
		}
		#endif
	}`;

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

// ---------- the number of pixels: as many as this computer can draw in good time, and fewer when it cannot keep up
export function makePixels(renderer, canvas, touch) {
  // The budget comes from the real cost, measured once behind the loader: a strong computer then gives a wide screen in full screen
  // all its pixels and sharp edges. The time between two frames cannot tell: a graphics card lowers its clock when a page is light.
  let budget = touch ? 1.5e6 : 2.8e6, quality = 1, slow = 0, n = 0, rest = 2;
  const ratio = () => { const top = Math.min(devicePixelRatio, 2), r = Math.sqrt(budget / Math.max(1, canvas.clientWidth * canvas.clientHeight)); return (r > top * 0.85 ? top : r) * quality; };   // nearly all pixels: then all, a picture that is stretched a little is not sharp
  return { ratio, measure(draw) {
    if (touch) return; const gl = renderer.getContext(), px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   // asking for a pixel waits for the picture
    draw(); draw(); wait(); let ms = Infinity; const end = performance.now() + 400;   // the best of a few tries: the card may still be waking up
    for (let k = 0; k < 8 && performance.now() < end; k++) { const t = performance.now(); for (let i = 0; i < 4; i++) draw(); wait(); ms = Math.min(ms, (performance.now() - t) / 4); }
    budget = Math.max(budget, Math.min(9e6, (6 / Math.max(ms, 0.1)) * gl.drawingBufferWidth * gl.drawingBufferHeight));   // at most 6 ms for a picture
  }, frame(dt) {   // dt in seconds; true when the size has to change
    if (dt > 0.2 || document.hidden) { rest = 1; return false; } if ((rest -= dt) > 0) return false;
    n++; if (dt > 0.026) slow++; if (n < 150) return false;
    const bad = slow > 90; n = slow = 0; if (!bad || quality < 0.75) return false; quality *= 0.88; rest = 1; return true;
  } };
}
