// node shoot.mjs film   makes the sample film.   node shoot.mjs look   opens the finished page and takes pictures of it
import { writeFileSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 240000 });
if (process.argv[2] === 'film') {
  const p = await b.newPage(); p.on('console', m => console.log(m.text())); await p.goto('http://localhost:8000/build/shoe.html');
  await p.waitForFunction('window.result', { timeout: 200000 }); const r = await p.evaluate('window.result'); if (r.error) throw new Error(r.error);
  writeFileSync('site/scan.jpg', Buffer.from(r.jpg, 'base64')); writeFileSync('site/scan.json', JSON.stringify({ floor: r.floor })); console.log('floor', r.floor);
} else {
  mkdirSync('look', { recursive: true }); const report = [];
  for (const [name, width, height] of [['wide', 1440, 900], ['phone', 390, 844]]) {
    const p = await b.newPage(), log = []; p.on('console', m => log.push(m.text())); p.on('pageerror', e => log.push('ERROR ' + e)); p.on('requestfailed', r => log.push('FAILED ' + r.url()));
    await p.setViewport({ width, height, deviceScaleFactor: 1 }); await p.goto('http://localhost:8000/site/'); const wait = ms => new Promise(ok => setTimeout(ok, ms)), text = s => p.$eval(s, e => e.textContent), go = s => p.$eval(s, e => e.scrollIntoView({ behavior: 'instant' })), snap = n => p.screenshot({ path: `look/${name}-${n}.png` });
    const out = { name, log }; await go('#run'); await wait(9000); await snap('run'); await go('#truss'); await wait(9000); await snap('bridge'); await p.click('#bracket'); await wait(9000); await snap('bracket');
    await go('#space'); await wait(3500); await snap('scan-early'); await p.waitForFunction("document.getElementById('room-read').textContent.startsWith('Done')", { timeout: 180000 }).catch(() => {}); await wait(1500); out.scan = await text('#room-read'); await snap('scan');
    await p.click('[data-look="1"]'); await wait(1500); await snap('scan-shape');
    await go('#memory'); await p.waitForFunction("document.querySelector('#handed li')", { timeout: 30000 }).catch(() => {}); await wait(5000); await (await p.$('#memory')).screenshot({ path: `look/${name}-memory.png` }); out.answers = [];
    for (const q of ['How should we pack the lamps?', 'Can we give a lower price?', 'Why did the print go wrong?', 'When may the van arrive?', 'What does Mara like?', 'A lamp came in pieces, what now?']) { await p.$eval('#question', (e, v) => { e.value = v; }, q); await p.click('#recall button'); await wait(150); out.answers.push([q, await p.$$eval('#handed li', l => l.map(e => e.textContent))]); }
    await p.$eval('#question', e => { e.value = 'Mara is allergic to cats.'; }); await p.click('#remember'); await wait(200); out.stored = await text('#memory-read'); out.wider = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); report.push(out); await p.close();
  }
  writeFileSync('look/report.json', JSON.stringify(report, null, 1)); console.log(JSON.stringify(report, null, 1));
}
await b.close();
