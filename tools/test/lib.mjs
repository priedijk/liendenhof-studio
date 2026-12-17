// Starts the studio on a free port in a hidden Chrome. STUDIO = another copy of the studio, SHOTS = the folder for the
// pictures (default: home-studio-shots in the temp folder), CHROME = the path of the browser.
import puppeteer from 'puppeteer-core'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = process.env.STUDIO || fileURLToPath(new URL('../../', import.meta.url)), OUT = process.env.SHOTS || path.join(os.tmpdir(), 'home-studio-shots'); fs.mkdirSync(OUT, { recursive: true });
export const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function start(root, w = 1440, h = 900) {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')));
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-length': d.length }); r.end(d); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/#debug`;
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] });
  const p = await b.newPage(); await p.setViewport({ width: w, height: h }); p.setDefaultTimeout(180000); const log = [];
  p.on('console', (m) => { if (/error|warn/.test(m.type()) && !/X4000|X3595|WebGLProgram/.test(m.text())) log.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  p.on('pageerror', (e) => log.push(`PAGEERROR ${e.stack?.slice(0, 500)}`)); p.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); });
  const ready = () => p.waitForFunction(() => document.getElementById('loader').hidden, { timeout: 180000 });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 }); await ready().catch(async () => log.push('NOT READY: ' + await p.evaluate(() => document.getElementById('load-msg').textContent)));
  return { p, b, log, ready, url, stop: async () => { await b.close(); srv.close(); } };
}
