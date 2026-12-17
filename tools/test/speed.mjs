// Frames per second at 1920 x 1080 x 1.5. Measure the old and the new version on the same PC: STUDIO=<copy of the old version>.
import { start, wait, ROOT } from './lib.mjs';
const meter = (p, ms) => p.evaluate((ms) => new Promise((ok) => { const f = []; let a = performance.now(), b = a; const g = (n) => { f.push(n - a); a = n; n - b < ms ? requestAnimationFrame(g) : ok((f.sort((x, y) => x - y), { frames: f.length, fps: Math.round(f.length / ms * 1000), p50: +f[f.length >> 1].toFixed(1), p95: +f[Math.floor(f.length * .95)].toFixed(1), max: +f.at(-1).toFixed(0) })); }; requestAnimationFrame(g); }), ms);
{
  const t = await start(ROOT, 1440, 860), { p } = t; await p.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1.5 }); await wait(1500);
  for (const [n, a] of Object.entries({ living: [7.2, 8.6, -0.5], kitchen: [8.4, 5.2, -1.2], study: [5.4, 6.2, 3.1] })) { await p.evaluate((a) => Object.assign(__wt.me, { x: a[0], y: a[1], yaw: a[2], pitch: -0.08 }), a); await wait(500); const m = await meter(p, 2500);
    const i = await p.evaluate(() => { const r = __wt.ctx.renderer, t = performance.now(); r.info.autoReset = true; return new Promise((ok) => requestAnimationFrame(() => ok({ calls: r.info.render.calls, tris: r.info.render.triangles, prog: r.info.programs.length, tex: r.info.memory.textures }))); }); console.log(n, JSON.stringify(m), JSON.stringify(i)); }
  await p.focus('#view'); await p.keyboard.down('d'); const w = await meter(p, 1500); await p.keyboard.up('d'); console.log('walking', JSON.stringify(w));
  console.log(await p.evaluate(() => { const g = __wt.ctx.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); })); await t.stop();
}
