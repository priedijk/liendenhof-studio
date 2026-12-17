// Starts the studio on a free port in a hidden Chrome. STUDIO = another copy of the studio, SHOTS = the folder for the
// pictures (default: home-studio-shots in the temp folder), CHROME = the path of the browser.
import puppeteer from 'puppeteer-core'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
export const ROOT = process.env.STUDIO || fileURLToPath(new URL('../../', import.meta.url)), OUT = process.env.SHOTS || path.join(os.tmpdir(), 'home-studio-shots'); fs.mkdirSync(OUT, { recursive: true });
export const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Edge can start itself again and end the first process; puppeteer.launch then says "Failed to launch, Code: 0" and leaves a browser
// behind (2026-12-17). So start it here and connect by the port that it writes in its profile.
export async function launch(args = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-')), file = path.join(dir, 'DevToolsActivePort'), list = await puppeteer.defaultArgs({ headless: 'new', userDataDir: dir, args });
  spawn(CHROME, [...list.filter((a) => a !== 'about:blank' && !a.startsWith('--remote-debugging')), '--remote-debugging-port=0', 'about:blank'], { stdio: 'ignore', detached: true }).unref();
  for (let i = 0; i < 150; i++) { await wait(200); let text = ''; try { text = fs.readFileSync(file, 'utf8'); } catch (_) { continue; } const [port, ws] = text.trim().split(/\r?\n/); if (!ws) continue;
    const b = await puppeteer.connect({ browserWSEndpoint: `ws://127.0.0.1:${port}${ws}`, defaultViewport: null }), close = b.close.bind(b);
    b.close = async () => { await close().catch(() => {}); for (let k = 0; k < 20; k++) { await wait(250); try { fs.rmSync(dir, { recursive: true, force: true }); return; } catch (_) {} } }; return b; }
  throw new Error('The browser did not start: ' + CHROME);
}
export async function start(root, w = 1440, h = 900) {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')));
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-length': d.length }); r.end(d); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/#debug`;
  const b = await launch(['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio']);
  const p = await b.newPage(); await p.setViewport({ width: w, height: h }); p.setDefaultTimeout(180000); const log = [];
  p.on('console', (m) => { if (/error|warn/.test(m.type()) && !/X4000|X3595|WebGLProgram/.test(m.text())) log.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  p.on('pageerror', (e) => log.push(`PAGEERROR ${e.stack?.slice(0, 500)}`)); p.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); });
  const ready = () => p.waitForFunction(() => document.getElementById('loader').hidden, { timeout: 180000 });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 }); await ready().catch(async () => log.push('NOT READY: ' + await p.evaluate(() => document.getElementById('load-msg').textContent)));
  return { p, b, log, ready, url, stop: async () => { await b.close(); srv.close(); } };
}
