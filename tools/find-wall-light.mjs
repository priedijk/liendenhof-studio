// Finds the texels of the light maps that lie behind the pieces that were fixed before (the cats' steps, the study books, the
// towel), and saves them in a file for fill-wall-light.py. Start the studio first (open-studio.cmd), then:
//   npm install puppeteer-core
//   node tools/find-wall-light.mjs http://localhost:8080/ mask.json
import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const url = process.argv[2] || 'http://localhost:8080/', out = process.argv[3] || 'mask.json';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage(); await page.goto(url + '#debug', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.getElementById('loader').hidden, { timeout: 90000 });
const r = await page.evaluate(() => {
  const { ctx } = __wt, out = {}; ctx.modelRoot.updateMatrixWorld(true);
  // [x0,y0,z0,x1,y1,z1, kind] kind 1 = fill all, 2 = fill the dark part only
  const B = [[0.15, 4.5775, 0.35], [0.15, 5.027, 0.75], [0.15, 5.477, 1.15], [0.8, 6.377, 1.8]].map(([w, y, z]) => [10.2, y - w - 0.14, z - 0.42, 10.3, y + w + 0.14, z + 0.3, 1]).concat([[0.15, 7.563, 1.3], [0.2, 7.963, 1.7]].map(([w, y, z]) => [5.98, y - w - 0.14, z - 0.4, 6.05, y + w + 0.14, z + 0.3, 1]), [[3.15, 5.6, 1.635, 3.46, 7.6, 1.985, 2], [3.15, 5.6, 1.995, 3.46, 7.6, 2.32, 2]], [[8.48, 0.2, 0.75, 8.95, 0.34, 1.42, 2]]);
  ctx.modelRoot.traverse((o) => {
    if (!o.isMesh || !o.material.lightMap) return; let q = o; while (q) { if (/^(Move_|Door_|Cat_)/.test(q.name)) return; q = q.parent; }
    const g = o.geometry, p = g.attributes.position, uv = g.attributes.uv1, ix = g.index; if (!uv || !ix) return;
    const W = o.material.lightMap.image.width, H = o.material.lightMap.image.height, src = o.material.lightMap.image.currentSrc || o.material.lightMap.image.src, name = src.split('/').pop().split('?')[0], v = o.position.clone(), hits = out[name]?.hits || {};
    for (let i = 0; i < ix.count; i += 3) {
      const P = [], U = []; for (let k = 0; k < 3; k++) { const a = ix.getX(i + k); v.fromBufferAttribute(p, a).applyMatrix4(o.matrixWorld); P.push([v.x, -v.z, v.y]); U.push([uv.getX(a) * W, uv.getY(a) * H]); }
      const lo = [0, 1, 2].map((k) => Math.min(...P.map((q) => q[k]))), hi = [0, 1, 2].map((k) => Math.max(...P.map((q) => q[k]))); const bs = B.filter((b) => lo[0] < b[3] && hi[0] > b[0] && lo[1] < b[4] && hi[1] > b[1] && lo[2] < b[5] && hi[2] > b[2]); if (!bs.length) continue;
      const [a, b, c] = U, D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(D) < 1e-9) continue;
      for (let y = Math.floor(Math.min(a[1], b[1], c[1]) - 1); y <= Math.max(a[1], b[1], c[1]) + 1; y++) for (let x = Math.floor(Math.min(a[0], b[0], c[0]) - 1); x <= Math.max(a[0], b[0], c[0]) + 1; x++) {
        const X = x + 0.5, Y = y + 0.5, l = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / D, m = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / D, n = 1 - l - m, e = -0.001; if (l < e || m < e || n < e) continue;
        const w = [0, 1, 2].map((k) => P[0][k] * l + P[1][k] * m + P[2][k] * n), h = bs.find((b) => w[0] > b[0] && w[0] < b[3] && w[1] > b[1] && w[1] < b[4] && w[2] > b[2] && w[2] < b[5]); if (h) hits[y * W + x] = h[6] * 10 + B.indexOf(h) * 100;
      }
    }
    if (Object.keys(hits).length) out[name] = { W, H, hits, mat: o.material.name };
  }); return out;
});
for (const [k, o] of Object.entries(r)) console.log(k, Object.keys(o.hits).length);
fs.writeFileSync(out, JSON.stringify(r)); await browser.close();
