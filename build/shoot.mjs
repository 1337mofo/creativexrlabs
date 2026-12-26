// Opens the finished page and takes pictures of it
import { writeFileSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 240000 });
mkdirSync('look', { recursive: true }); const report = [], wait = ms => new Promise(ok => setTimeout(ok, ms));
for (const [name, width, height] of [['wide', 1440, 900], ['phone', 390, 844]]) {
  const p = await b.newPage(), log = []; p.on('console', m => log.push(m.text())); p.on('pageerror', e => log.push('ERROR ' + e)); p.on('requestfailed', r => log.push('FAILED ' + r.url()));
  await p.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 700, hasTouch: width < 700 }); await p.goto('http://localhost:8000/site/');
  const text = s => p.$eval(s, e => e.textContent), go = s => p.$eval(s, e => e.scrollIntoView({ behavior: 'instant' })), snap = n => p.screenshot({ path: `look/${name}-${n}.png` }), out = { name, log, fits: {} };
  // Where a tool's top and its last control are once its section is scrolled to
  const fits = async (n, a, z) => { out.fits[n] = await p.evaluate((a, z) => [Math.round(document.querySelector(a).getBoundingClientRect().top), Math.round(document.querySelector(z).getBoundingClientRect().bottom), innerHeight], a, z); };
  for (const n of [1, 2, 3, 4, 5, 6]) { await wait(3000); await snap('top-' + n); }
  await go('#run'); await wait(15000); await fits('run', '#race', '#race-again'); await snap('run');
  await go('#build'); await wait(500); await snap('build');
  await go('#truss'); await wait(9000); await snap('bridge'); await p.click('#bracket'); await wait(9000); await snap('bracket');
  await go('#space'); for (const [n, s] of [[1, 'idea'], [2, 'prompt'], [3, 'film']]) { await p.waitForFunction(n => document.getElementById('space').dataset.now == n - 1, { timeout: 60000 }, n).catch(() => {}); await wait(800); await snap(s); }
  await fits('film', '#scan-film', '#room-read'); await p.waitForFunction("document.getElementById('room-read').textContent.startsWith('Done')", { timeout: 200000 }).catch(() => {}); out.scan = await text('#room-read'); await fits('model', '#room', '#turn-right'); await snap('model');
  await p.waitForFunction("document.getElementById('room-read').textContent.startsWith('Printing layer 3')", { timeout: 60000 }).catch(() => {}); await snap('print');
  await go('#memory'); await p.waitForFunction("document.querySelector('#handed li')", { timeout: 30000 }).catch(() => {}); await wait(5000); await (await p.$('#memory')).screenshot({ path: `look/${name}-memory.png` });
  await p.$$eval('[data-ask]', b => b[3].click()); await wait(2500); out.mars = await text('#handed'); await fits('memory', '#graph', '#handed'); await snap('mars');
  // The enquiry address answers only to the real site, so here the form must fall back to the visitor's own email
  await go('#ask'); await snap('ask'); for (const [k, v] of [['name', 'Test'], ['email', 'test@example.com'], ['problem', 'A test of the form']]) await p.$eval(`#ask [name=${k}]`, (e, v) => { e.value = v; }, v);
  await p.click('#ask .btn.dark'); await wait(4000); out.form = await text('#ask-note'); await snap('ask-after'); out.wider = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); report.push(out); await p.close();
}
writeFileSync('look/report.json', JSON.stringify(report, null, 1)); console.log(JSON.stringify(report, null, 1));
await b.close();
