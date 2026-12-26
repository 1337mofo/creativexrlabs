// Opens the finished page and takes pictures of it
import { writeFileSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 240000 });
{
  mkdirSync('look', { recursive: true }); const report = [];
  for (const [name, width, height] of [['wide', 1440, 900], ['phone', 390, 844]]) {
    const p = await b.newPage(), log = []; p.on('console', m => log.push(m.text())); p.on('pageerror', e => log.push('ERROR ' + e)); p.on('requestfailed', r => log.push('FAILED ' + r.url()));
    await p.setViewport({ width, height, deviceScaleFactor: 1 }); await p.goto('http://localhost:8000/site/'); const wait = ms => new Promise(ok => setTimeout(ok, ms)), text = s => p.$eval(s, e => e.textContent), go = s => p.$eval(s, e => e.scrollIntoView({ behavior: 'instant' })), snap = n => p.screenshot({ path: `look/${name}-${n}.png` });
    const out = { name, log }; await go('#run'); await wait(9000); await snap('run'); await go('#truss'); await wait(9000); await snap('bridge'); await p.click('#bracket'); await wait(9000); await snap('bracket');
    await go('#who-film'); await wait(2500); await snap('films'); await go('#space'); await wait(2200); await snap('idea-1'); await wait(3000); await snap('idea-2'); await wait(5200); await snap('idea-3'); await wait(5500); await snap('idea-4a');
    await p.waitForFunction("document.getElementById('room-read').textContent.startsWith('Done')", { timeout: 180000 }).catch(() => {}); out.scan = await text('#room-read'); await snap('idea-4b'); await p.click('[data-look="1"]'); await wait(700); await snap('idea-shape'); await p.waitForFunction("document.getElementById('room-read').textContent.startsWith('Printing layer 3')", { timeout: 60000 }).catch(() => {}); await snap('idea-5a'); await p.waitForFunction("document.getElementById('room-read').textContent.startsWith('Printed')", { timeout: 90000 }).catch(() => {}); await snap('idea-5b'); out.print = await text('#room-read');
    out.films = []; for (const n of ['phones', 'skate', 'cross', 'shoe']) { await p.$eval(`[data-film="${n}"]`, e => e.click()); await wait(1500); out.films.push([n, await p.$eval('#who-film', v => [v.currentSrc.split('/').pop(), v.videoWidth, v.error && v.error.message])]); }
    await go('#memory'); await p.waitForFunction("document.querySelector('#handed li')", { timeout: 30000 }).catch(() => {}); await wait(5000); await (await p.$('#memory')).screenshot({ path: `look/${name}-memory.png` }); out.answers = [];
    for (const q of ['How should we pack the lamps?', 'Can we give a lower price?', 'Why did the print go wrong?', 'When may the van arrive?', 'What does Mara like?', 'A lamp came in pieces, what now?']) { await p.$eval('#question', (e, v) => { e.value = v; }, q); await p.click('#recall button'); await wait(150); out.answers.push([q, await p.$$eval('#handed li', l => l.map(e => e.textContent))]); }
    await p.$eval('#question', e => { e.value = 'Mara is allergic to cats.'; }); await p.click('#remember'); await wait(200); out.stored = await text('#memory-read'); out.wider = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); report.push(out); await p.close();
  }
  writeFileSync('look/report.json', JSON.stringify(report, null, 1)); console.log(JSON.stringify(report, null, 1));
}
await b.close();
