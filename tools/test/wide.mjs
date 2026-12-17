// GPU time per frame at 3440 x 1440 (an ultrawide in full screen), in each room. The frame cap of the PC hides it in speed.mjs:
// this one draws 20 frames in a row and waits for the GPU. STUDIO=<copy> measures another version.
import { start, wait, ROOT } from './lib.mjs';
const t = await start(ROOT, 3440, 1440), { p, log } = t; await wait(2000);
const SPOTS = { living: [7.2, 8.6, -0.5], kitchen: [8.4, 5.2, -1.2], study: [5.4, 6.2, 3.1], hall: [3.0, 3.1, 0], bath: [7.7, 1.2, -0.2], bath_mirror: [8.7, 1.0, 1.57], bedroom: [2.6, 4.2, 2.2] };
for (const [n, a] of Object.entries(SPOTS)) {
  await p.evaluate((a) => Object.assign(__wt.me, { x: a[0], y: a[1], yaw: a[2], pitch: -0.08 }), a); await wait(600);
  const r = await p.evaluate(() => {
    const R = __wt.ctx.renderer, gl = R.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    __wt.ctx.renderNow(); sync(); const t0 = performance.now(); for (let i = 0; i < 20; i++) __wt.ctx.renderNow(); sync();
    return { ms: +((performance.now() - t0) / 20).toFixed(1), calls: R.info.render.calls, ratio: +R.getPixelRatio().toFixed(2), w: R.domElement.width, h: R.domElement.height };
  });
  const f = await p.evaluate(() => new Promise((ok) => { const d = []; let a = performance.now(); const s = a; const g = (n) => { d.push(n - a); a = n; n - s < 2500 ? requestAnimationFrame(g) : ok({ fps: Math.round(d.length / 2.5), p95: +d.sort((x, y) => x - y)[Math.floor(d.length * 0.95)].toFixed(0), max: +d.at(-1).toFixed(0), ratio: +__wt.ctx.renderer.getPixelRatio().toFixed(2) }); }; requestAnimationFrame(g); }));
  console.log(n, JSON.stringify(r), JSON.stringify(f));
}
console.log(log.join('\n') || 'no errors'); await t.stop();
