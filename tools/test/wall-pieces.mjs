// The cats' steps: drag on the wall and on the floor plan, buttons, add, copy, remove, undo, reload. Takes about 2 minutes.
import { start, wait, ROOT, OUT } from './lib.mjs';
const root = ROOT, out = OUT, t = await start(root, 1440, 900), { p, log } = t, ev = (f, ...a) => p.evaluate(f, ...a); let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const get = (id) => ev((id) => { const m = __wt.ctx.movables.find((k) => k.id === id); if (!m) return null; return { gone: !!m.gone, x: +m.x.toFixed(3), y: +m.y.toFixed(3), lift: +m.lift.toFixed(3), fit: __wt.ctx.fits(m, m.x, m.y, m.rot) }; }, id), applied = () => ev(() => __wt.studio.applied());
const scr = (x, y, z) => ev((x, y, z) => { const c = __wt.ctx, r = c.canvas.getBoundingClientRect(), cam = __wt.camera; cam.updateMatrixWorld(); const v = c.modelRoot.position.clone().set(x, z, -y).project(cam); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, v.z]; }, x, y, z);
const drag = async (s, e) => { s = s.slice(0, 2); await p.screenshot({ path: `${out}/w0.png` }); await p.mouse.click(...s); await wait(800); const s2 = s; console.log('picked', await ev(() => __wt.picked)); await p.mouse.move(...s2); await p.mouse.down(); for (let i = 1; i <= 14; i++) { await p.mouse.move(s2[0] + (e[0] - s2[0]) * i / 14, s2[1] + (e[1] - s2[1]) * i / 14); await wait(50); } await p.mouse.up(); await wait(500); };
await ev(() => Object.assign(__wt.me, { x: 5.0, y: 6.6, yaw: Math.atan2(1.0, 1.0), pitch: 0 })); await p.click('#t-edit, #edit, .primary').catch(() => {}); await wait(1000);
const a = await get('step6'); let s = [435, 393], e = await scr(6.014, 7.6, 2.1); await drag(s, e); const b = await get('step6'); ok('drag over the wall', Math.hypot(b.y - a.y, b.lift - a.lift) > 0.1 && b.fit, [a, b, s, e]);
await p.screenshot({ path: `${out}/w1.png` }); ok('panel: position on the wall', await ev(() => /Position on the wall/i.test(document.body.innerText)));
await ev(() => __wt.studio.undo()); await applied(); const c = await get('step6'); ok('undo', c.y === a.y && c.lift === a.lift, c);


await ev(() => { __wt.ctx.pick(null); __wt.views.set('plan'); }); await wait(2200);
const q = (x, y, z) => ev((x, y, z) => __wt.views.project(x, y, z), x, y, z), g = await get('step6'); await drag(await q(5.9, 8.12, 1.72), await q(5.3, 4.6, 0)); const h = await get('step6'); ok('drag on the floor plan follows the walls', Math.hypot(h.x - g.x, h.y - g.y) > 0.3 && h.fit && h.lift === g.lift, [g, h]); await p.screenshot({ path: `${out}/w2.png` });
{
await ev(() => { __wt.ctx.pick(null); __wt.views.set('first'); }); await wait(1500); await ev(() => __wt.studio.useStyle('home')); await applied(); const a3 = await get('step3');
await ev(() => __wt.studio.nudge(__wt.ctx.movables.find((k) => k.id === 'step3'), 0.1, 0, 0.1)); const d = await get('step3'); ok('the buttons move it', Math.abs(d.lift - a3.lift - 0.1) < 0.005 && Math.abs(Math.abs(d.y - a3.y) - 0.1) < 0.005, d);
await ev(() => Object.assign(__wt.me, { x: 4.6, y: 6.6, yaw: 0, pitch: 0 })); await wait(300); 
const id = await ev(async () => { const m = await __wt.studio.add('catstep', { v: 'small', c: 'Light oak' }); return m && m.id; }); const f = id && await get(id); ok('a new step hangs on the wall you look at', f && f.fit && f.lift > 0.3, f);
const id2 = await ev(async (id) => { const m = await __wt.studio.duplicate(__wt.ctx.movables.find((k) => k.id === id)); return m && m.id; }, id); const g = id2 && await get(id2); ok('a copy finds its own place', g && g.fit && Math.hypot(g.x - f.x, g.y - f.y, g.lift - f.lift) > 0.1, [f, g]);
await ev((id) => __wt.studio.remove(__wt.ctx.movables.find((k) => k.id === id)), 'step5'); ok('remove', (await get('step5')).gone); await ev(() => __wt.studio.undo()); await applied(); ok('undo brings it back', !(await get('step5')).gone);
await p.reload({ waitUntil: 'domcontentloaded' }); await t.ready(); await wait(1000); const h = await get('step3'); ok('the place stays after a reload', Math.abs(h.lift - d.lift) < 0.01 && Math.abs(h.y - d.y) < 0.01, h); const k = await ev(() => __wt.ctx.movables.filter((m) => m.added && m.wall && m.type === 'catstep').length);   // not the Displates of our design ok('the new steps stay after a reload', k === 2, k);
for (const st of ['empty', 'minimalist', 'home']) { await ev((s) => __wt.studio.useStyle(s), st); await applied(); await wait(300); const q = await ev(() => __wt.ctx.movables.filter((m) => !m.gone && /step|cat_tree/.test(m.id)).map((m) => m.id + (__wt.ctx.fits(m, m.x, m.y, m.rot) ? '' : ' BAD')).join(', ')); console.log(st, '->', q || 'none'); }
ok('every step can be reached', await ev(() => __wt.ctx.perches.filter((q) => !q.off && q.far).length) === 0);
}
const seen = await ev(async () => { const S = new Set(), t0 = performance.now(), P = __wt.ctx.perches; while (performance.now() - t0 < 60000) { for (const q of P) if (q.taken) { const c = q.taken; if (c.state === 'perched' && c.at === q) S.add(c.id + '@' + q.id); if (c.timer > 0.6) c.timer = 0.6; } await new Promise((r) => setTimeout(r, 60)); } return [...S]; }); console.log('the cats were at', seen.join(' | '));   // where they go is chance: no step in one minute is not always a fault
console.log(log.join('\n') || 'no errors', bad, 'failed'); await t.stop();
