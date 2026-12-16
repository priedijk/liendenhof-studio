// Calculates the cats, the giraffe, the wood and the cloth one time and saves them in stock/. Run it after a change in a
// shape of cats.js, in giraffe() or in TEX (furniture.js):
//   npm install --no-save puppeteer-core     (once, in a folder outside OneDrive is fine too)
//   node tools/make-stock.mjs http://localhost:8080/
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const url = process.argv[2] || 'http://localhost:8080/', out = process.argv[3] || 'stock';
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage(); await page.setRequestInterception(true);
page.on('request', (q) => (/\/stock\//.test(q.url()) ? q.respond({ status: 404, body: '' }) : q.continue()));   // the page must calculate everything itself
await page.goto(`${url}#debug`); await page.waitForFunction(() => document.getElementById('loader').hidden, { timeout: 180000 });
const { list, bin, pics } = await page.evaluate(async () => {
  const { list, bin } = window.__wt.packStock(), { drawn } = await import(new URL('furniture.js', location.href).href), b64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(blob); }), pics = {};
  for (const [k, cv] of Object.entries(drawn())) pics[k] = await b64(await new Promise((ok) => cv.toBlob(ok, 'image/webp', 0.9)));
  return { list, bin: await b64(new Blob([bin])), pics };
});
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'shapes.json'), JSON.stringify(list)); fs.writeFileSync(path.join(out, 'shapes.bin'), Buffer.from(bin, 'base64'));
for (const [k, v] of Object.entries(pics)) fs.writeFileSync(path.join(out, `${k}.webp`), Buffer.from(v, 'base64'));
console.log(list.length, 'shapes', Math.round(fs.statSync(path.join(out, 'shapes.bin')).size / 1024), 'KB;', Object.keys(pics).join(' ')); await browser.close();
