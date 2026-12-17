// The longest frame of each transition. Known on an Intel Iris Xe: evening 183 ms, another style 400-500 ms, the others 17-50 ms.
import { start, wait, ROOT, OUT } from './lib.mjs';
const root = ROOT, out = OUT, t = await start(root, 1440, 860), { p, log } = t;
const stall = (f) => p.evaluate((f) => new Promise((ok) => { const d = []; let a = performance.now(); const b = a; eval(f); const g = (n) => { d.push(Math.round(n - a)); a = n; n - b < 1400 ? requestAnimationFrame(g) : ok(`longest ${Math.max(...d)} ms, ${d.filter((v) => v > 40).length} slow of ${d.length}`); }; requestAnimationFrame(g); }), f);
console.log('to plan ', await stall(`document.querySelector('[data-mode="plan"]').click()`)); await p.screenshot({ path: `${out}/p_flat.png` });
const el = await p.evaluate(() => { const b = [...document.querySelectorAll('#room-labels button')].find((q) => /Study/.test(q.innerText)).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
await p.mouse.move(...el); const at = () => p.evaluate(() => __wt.views.project(4.6, 6.3).map((v) => Math.round(v))), a0 = await at(); for (let i = 0; i < 8; i++) { await p.mouse.wheel({ deltaY: -100 }); await wait(60); } await wait(900); console.log('label', el.map(Math.round), 'study before', a0, 'after', await at()); await p.screenshot({ path: `${out}/p_zoom.png` });
console.log('to 3D ', await stall(`document.getElementById('r-flat').click()`)); await p.screenshot({ path: `${out}/p_3d.png` });
console.log('to third ', await stall(`document.querySelector('[data-mode="third"]').click()`)); await p.screenshot({ path: `${out}/p_third.png` });
console.log('to first ', await stall(`document.querySelector('[data-mode="first"]').click()`));
console.log('evening ', await stall(`__wt.ctx.setEvening(true)`)); await wait(3500); await p.screenshot({ path: `${out}/p_eve.png` });
console.log('style ', await stall(`__wt.studio.useStyle('midcentury')`)); await wait(1500); await p.screenshot({ path: `${out}/p_mid.png` });
console.log(log.join('\n') || 'no errors'); await t.stop();
