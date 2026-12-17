// Does each piece of each style stand on the place that catalog.js gives?
import { start, wait, ROOT, OUT } from './lib.mjs';
const t = await start(ROOT, 900, 600);
console.log(await t.p.evaluate(async () => { const { studio: s, ctx } = __wt, out = []; for (const [k, S] of Object.entries(s.STYLES)) { s.useStyle(k); await s.applied(); for (const m of ctx.movables) { const a = S.pieces?.added?.find((q) => q.id === m.id), w = a ? [a.x, a.y] : S.layout?.[m.id] || m.origin; if (!m.gone && Math.hypot(m.x - w[0], m.y - w[1]) > 0.01) out.push(`${k} ${m.id} ${Math.round(Math.hypot(m.x - w[0], m.y - w[1]) * 100)} cm, now ${m.x.toFixed(2)},${m.y.toFixed(2)}`); } } return out.join('\n') || 'every piece is on its place'; }));
await t.stop();
