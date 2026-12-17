// One picture of each room: node tools/test/pictures.mjs <name> [eve]. Make them before and after a change and compare.
import { start, wait, ROOT, OUT } from './lib.mjs';
const root = ROOT, out = OUT, [tag = 'v', eve] = process.argv.slice(2), t = await start(root, 1440, 900), { p, log } = t;
await p.addStyleTag({ content: '.ui, .glass, .strip, .credits { opacity: 0 !important }' });
if (eve) { await p.evaluate(() => __wt.ctx.setEvening(true)); await wait(4500); }
const V = { living: [7.1, 9.6, 9.4, 7.0, -0.14], living2: [10.0, 6.3, 7.6, 9.4, -0.1], kitchen: [8.3, 6.6, 9.4, 3.0, -0.08], study: [5.6, 7.7, 3.3, 6.0, -0.18], bedroom: [2.3, 4.1, 0.9, 7.6, -0.1], hall: [2.6, 2.8, 6, 3.2, -0.1], bath: [7.6, 1.2, 9.2, 1.7, -0.1], table: [8.0, 8.2, 9.8, 5.4, -0.2] };
for (const [n, [x, y, a, b, q]] of Object.entries(V)) { await p.evaluate((x, y, a, b, q) => Object.assign(__wt.me, { x, y, yaw: Math.atan2(b - y, a - x), pitch: q }), x, y, a, b, q); await wait(900); await p.screenshot({ path: `${out}/${tag}_${n}.png` }); }
console.log(log.join('\n') || 'no errors'); await t.stop();
