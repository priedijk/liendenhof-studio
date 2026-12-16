// Makes the pictures of the styles in looks/. Run it after a change in STYLES (catalog.js):
//   npm install --no-save puppeteer-core     (once, in a folder outside OneDrive is fine too)
//   node tools/make-thumbnails.mjs http://localhost:8080/
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const url = process.argv[2] || 'http://localhost:8080/', out = process.argv[3] || 'looks';
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage(); await page.setViewport({ width: 736, height: 432 });
await page.goto(`${url}#debug`); await page.waitForFunction(() => document.getElementById('loader').hidden, { timeout: 90000 });
for (const key of await page.evaluate(() => [...document.querySelectorAll('#styles button')].map((b) => b.dataset.style))) {
  const data = await page.evaluate(async (k) => {
    const { studio, me } = window.__wt; studio.useStyle(k); await studio.applied();
    Object.assign(me, { x: 6.75, y: 4.9, yaw: 0.98, pitch: -0.17 }); await new Promise((r) => setTimeout(r, 1500));
    const b = await studio.shot(); return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(b); });
  }, key);
  fs.writeFileSync(path.join(out, `${key}.jpg`), Buffer.from(data, 'base64')); console.log(key);
}
await browser.close();
