// Opens the website after a publish and reports errors. GitHub Pages needs about a minute.
import puppeteer from 'puppeteer-core'; import path from 'node:path'; import { CHROME, OUT } from './lib.mjs';
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage(); await p.setViewport({ width: 1440, height: 860 }); const log = [];
p.on('pageerror', (e) => log.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); }); const a = Date.now();
await p.goto('https://priedijk.github.io/liendenhof-studio/'); await p.waitForFunction(() => document.getElementById('loader').hidden, { timeout: 120000 }); console.log('ready after', Math.round((Date.now() - a) / 1000), 's', log.join('\n') || 'no errors'); await new Promise((r) => setTimeout(r, 1500)); await p.screenshot({ path: path.join(OUT, 'live.png') }); await b.close();
