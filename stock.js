// Shapes and textures that take seconds to calculate (the cats, the giraffe, the wood and the cloth) are ready in the folder
// stock/. tools/make-stock.mjs makes them. Without that folder, or after a change in a shape, the page calculates them itself.
const ready = new Map(), made = new Map();
const RANGE = { position: [1, Int16Array], normal: [1, Int8Array], color: [1, Uint16Array], furLen: [0.06, Uint16Array], bib: [10, Uint16Array], index: [0, Uint16Array] };
const top = (T) => ({ Int16Array: 32767, Int8Array: 127, Uint16Array: 65535 })[T.name];

export function finger(value) {   // a short name for the numbers that a shape is made from
  const s = JSON.stringify(value, (k, v) => (k === 't' ? undefined : typeof v === 'number' ? Math.round(v * 1e6) : v)); let a = 2166136261, b = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
export function stocked(key, make) {   // make() gives { name: array }; the arrays from the folder are the same ones, rounded
  const s = ready.get(key); if (s) return s; const out = make(); made.set(key, out); return out;
}
export async function loadStock() {
  try {
    const [list, bin] = await Promise.all([fetch('stock/shapes.json').then((r) => (r.ok ? r.json() : [])), fetch('stock/shapes.bin').then((r) => r.arrayBuffer())]);
    for (const [key, parts] of list) ready.set(key, Object.fromEntries(parts.map(([name, at, n]) => {
      const [range, T] = RANGE[name], raw = new T(bin, at, n); if (name === 'index') return [name, raw];
      const out = new Float32Array(n), k = range / top(T); for (let i = 0; i < n; i++) out[i] = raw[i] * k; return [name, out];
    })));
  } catch (_) { ready.clear(); }
}
export function packStock() {   // for tools/make-stock.mjs, on a page that calculated everything itself
  const list = [], chunks = []; let at = 0;
  for (const [key, arrays] of made) list.push([key, Object.entries(arrays).map(([name, a]) => {
    const [range, T] = RANGE[name], raw = name === 'index' ? T.from(a) : T.from(a, (v) => Math.round(Math.min(1, Math.max(T.name[0] === 'U' ? 0 : -1, v / range)) * top(T))), bytes = new Uint8Array(raw.buffer), from = at;
    chunks.push(bytes); at += bytes.length; const rest = (4 - (at % 4)) % 4; if (rest) { chunks.push(new Uint8Array(rest)); at += rest; } return [name, from, raw.length];
  })]);
  const bin = new Uint8Array(at); let p = 0; for (const c of chunks) { bin.set(c, p); p += c.length; } return { list, bin };
}
