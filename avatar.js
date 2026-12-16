// The person you see in third person and in the floor plan: 1.75 m tall, jeans and an orange sweater.
// Local axes: x forward, y up, z to the right. The body is made from the same smooth volumes as the cats.
import * as THREE from 'three';
import { V, bone, ball, both, chain, mesh } from './cats.js';

export function buildAvatar() {
  const mat = (color, roughness = 0.92) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.3 });
  const knit = mat('#c4622d'), jeans = mat('#3d5068'), skin = mat('#d6a283', 0.65), hair = mat('#3a2a20', 0.8), shoe = mat('#eceae4', 0.7), sole = mat('#b9b4a8');
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const part = (volumes, material, parent, k = 0.05, cell = 0.011) => { const m = new THREE.Mesh(mesh(volumes, { k, cell }), material); parent.add(m); return m; };
  const joint = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const torso = joint(0, 0.94, 0, body);
  part([...chain([[0, -0.02, 0, 0.11], [0.005, 0.14, 0, 0.11], [0.0, 0.3, 0, 0.115], [-0.005, 0.42, 0, 0.1], [-0.005, 0.49, 0, 0.06]], ''),
    ...both((s) => ball(V(-0.004, 0.0, s * 0.07), [0.118, 0.1, 0.108])), ...both((s) => ball(V(0.004, 0.16, s * 0.065), [0.108, 0.14, 0.092])), ...both((s) => ball(V(0.005, 0.32, s * 0.075), [0.1, 0.13, 0.085])), bone(V(0, 0.42, -0.14), V(0, 0.42, 0.14), 0.058, 0.058)], knit, torso, 0.07);
  part([bone(V(0, 0.47, 0), V(0.012, 0.57, 0), 0.05, 0.047)], skin, torso, 0.02);
  const head = joint(0.012, 0.58, 0, torso);
  part([ball(V(0.0, 0.115, 0), [0.092, 0.108, 0.075]), ball(V(0.028, 0.05, 0), [0.06, 0.058, 0.052]), ball(V(0.092, 0.085, 0), [0.016, 0.022, 0.012]), ...both((s) => ball(V(-0.004, 0.09, s * 0.076), [0.018, 0.028, 0.01]))], skin, head, 0.022, 0.008);
  part([ball(V(-0.022, 0.142, 0), [0.092, 0.098, 0.086]), ball(V(0.028, 0.196, 0), [0.062, 0.034, 0.066]), ball(V(-0.058, 0.075, 0), [0.042, 0.06, 0.06])], hair, head, 0.03, 0.009);
  const dark = mat('#2b1f19', 0.4), lip = mat('#b0705f', 0.6);
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 14, 10), dark); e.position.set(0.083, 0.106, s * 0.03); head.add(e);
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.02, 4, 8), hair); b.position.set(0.085, 0.126, s * 0.03); b.rotation.x = Math.PI / 2; head.add(b);
  }
  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.0028, 0.022, 4, 8), lip); mouth.position.set(0.0845, 0.05, 0); mouth.rotation.x = Math.PI / 2; head.add(mouth);

  const limbs = {};
  for (const s of [1, -1]) {
    const upper = joint(-0.002, 0.415, s * 0.175, torso); upper.rotation.x = -s * 0.1;
    part([bone(V(0, 0, 0), V(0, -0.27, 0), 0.056, 0.044)], knit, upper, 0.02);
    const fore = joint(0, -0.27, 0, upper); part([bone(V(0, 0, 0), V(0.01, -0.21, 0), 0.044, 0.034)], knit, fore, 0.02);
    part([ball(V(0.014, -0.275, 0), [0.032, 0.052, 0.02]), bone(V(0.012, -0.2, 0), V(0.014, -0.25, 0), 0.026, 0.026), bone(V(0.035, -0.25, 0), V(0.045, -0.29, 0), 0.01, 0.008)], skin, fore, 0.015, 0.008);
    const thigh = joint(0, 0.94, s * 0.078, body); part([bone(V(0, -0.03, 0), V(0.004, -0.41, 0), 0.082, 0.058)], jeans, thigh, 0.02);
    const shin = joint(0.004, -0.41, 0, thigh); part([bone(V(0, 0, 0), V(-0.012, -0.43, 0), 0.058, 0.044)], jeans, shin, 0.02);
    part([ball(V(0.05, -0.485, 0), [0.125, 0.036, 0.046]), ball(V(-0.01, -0.46, 0), [0.056, 0.046, 0.042])], shoe, shin, 0.02, 0.009);
    part([ball(V(0.05, -0.513, 0), [0.128, 0.013, 0.048])], sole, shin, 0.005, 0.007);
    limbs[s] = { upper, fore, thigh, shin };
  }
  root.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  let phase = 0, amount = 0, yaw = 0, first = true;

  function update(me, dt, clock) {   // me.vx, me.vy = the speed on the plan (m/s)
    const v = Math.hypot(me.vx || 0, me.vy || 0), want = v > 0.12 ? Math.atan2(me.vy, me.vx) : me.yaw, turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
    if (first) { yaw = me.yaw; first = false; } else if (v > 0.12 || Math.abs(turn) > 1.1) yaw += turn * (1 - Math.exp(-dt * 9));
    amount += (Math.min(1, v / 1.4) - amount) * (1 - Math.exp(-dt * 10)); phase += v * dt * (Math.PI * 2 / 1.42);   // one full stride = 1.42 m
    const run = Math.max(0, Math.min(1, (v - 1.9) / 1)), swing = amount * (0.46 + run * 0.25);
    for (const s of [1, -1]) {
      const p = phase + (s > 0 ? 0 : Math.PI), l = limbs[s], a = Math.sin(p);
      l.thigh.rotation.z = a * swing + run * 0.1; l.shin.rotation.z = -amount * (0.12 + Math.max(0, Math.cos(p)) * (0.85 + run * 0.5));
      l.upper.rotation.z = -a * swing * 0.85 + 0.02; l.fore.rotation.z = 0.16 + amount * 0.22 + run * 0.9;
    }
    const idle = Math.sin(clock * 1.7) * (1 - amount);
    body.position.y = -amount * 0.018 + amount * 0.022 * Math.abs(Math.cos(phase)); torso.rotation.z = -0.02 - amount * 0.03 - run * 0.09; torso.rotation.y = Math.sin(phase) * 0.07 * amount; torso.scale.set(1 + idle * 0.006, 1, 1 + idle * 0.004);
    const look = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(me.yaw - yaw), Math.cos(me.yaw - yaw)))); head.rotation.y += (look - head.rotation.y) * (1 - Math.exp(-dt * 6)); head.rotation.z = Math.max(-0.4, Math.min(0.4, me.pitch * 0.5));
    root.position.set(me.x, 0, -me.y); root.rotation.y = yaw;
  }
  return { root, update };
}
