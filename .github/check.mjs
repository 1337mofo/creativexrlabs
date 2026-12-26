// Opens the site in a real browser, uses each instrument, and saves pictures and a report
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
const url = 'http://localhost:8080/', out = 'proof/', report = {}; mkdirSync(out, { recursive: true });
// The typeface, saved for the site to carry, and served during this check
const css = await (await fetch('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..800&display=swap', { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' } })).text();
const file = css.split('/* latin */')[1]?.match(/url\((.+?)\)/)?.[1];
if (file) for (const to of ['', out]) writeFileSync(to + 'archivo.woff2', Buffer.from(await (await fetch(file)).arrayBuffer()));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// A picture as rows of characters, so that a reader without eyes can check the layout: $ is orange
const eye = await (await browser.newContext()).newPage();
const words = (jpg, cols) => eye.evaluate(async ([d, cols]) => {
  const i = new Image(); i.src = 'data:image/jpeg;base64,' + d; await i.decode();
  const w = cols, h = Math.round(cols * i.height / i.width / 2), c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(i, 0, 0, w, h);
  const p = c.getImageData(0, 0, w, h).data; let s = '';
  for (let k = 0; k < w * h; k++) { const [r, g, b] = p.subarray(k * 4); s += r > 110 && r > b * 1.9 && r > g * 1.35 ? '$' : ' .:-=+*#%@'[Math.min(9, Math.floor(((r + g + b) / 765) ** 0.6 * 10))]; if (k % w === w - 1) s += '\n'; }
  return s;
}, [jpg.toString('base64'), cols]);
const sizes = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
for (const [name, opt] of Object.entries(sizes)) {
  const page = await (await browser.newContext(opt)).newPage(), log = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push(m.text()); }); page.on('pageerror', e => log.push(String(e)));
  const shot = async n => { const j = await page.screenshot({ path: `${out}${name}-${n}.jpg`, type: 'jpeg', quality: 80, timeout: 120000 }); writeFileSync(`${out}${name}-${n}.txt`, await words(j, name === 'phone' ? 78 : 150)); };
  const go = async (q, ms) => { await page.evaluate(s => document.querySelector(s).scrollIntoView({ behavior: 'instant' }), q); await page.waitForTimeout(ms); };
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(4000); await shot('1-home');
  await go('#sketch', 30000); await page.evaluate(() => document.getElementById('pad-example').click()); await page.waitForTimeout(6000); await shot('2-sketch');
  await go('#form', 20000); await shot('3-form');
  await go('#space', 25000); await shot('4-space');
  await go('#memory', 25000); await shot('5-memory');
  await go('.make', 800); await shot('6-make');
  await go('#enquire', 800); await shot('7-enquire');
  await go('#hosts', 4000); await shot('8-film'); await go('#cross', 1500); await shot('11-cross');
  await go('#run', 45000); await shot('9-run'); await page.click('[data-world=moon]'); await page.waitForTimeout(30000); await shot('10-moon');
  const boxes = await page.evaluate(() => [...document.querySelectorAll('h1, h2, .btn, button, nav a, .stage, .say, .pad, canvas, input, textarea')].map(e => { const r = e.getBoundingClientRect(); return r.width ? `${e.tagName}${e.id && '#' + e.id} ${Math.round(r.x)},${Math.round(r.y + scrollY)} ${Math.round(r.width)}x${Math.round(r.height)}` : ''; }).filter(Boolean));
  report[name] = { log, boxes, font: await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length), wider: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), text: await page.evaluate(() => Object.fromEntries(['verdict', 'sketch-read', 'gain', 'form-read', 'room-gain', 'memory-read', 'race-far', 'race-read'].map(i => [i, document.getElementById(i).textContent]))) };
}
writeFileSync(out + 'report.json', JSON.stringify(report, null, 1));
// Does the film play, with captions and working buttons? Google Chrome, because the test browser cannot play mp4.
// Its own server, because python's cannot send part of a file, and without that no film can skip ahead
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', mp4: 'video/mp4', vtt: 'text/vtt', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2' };
const server = createServer((q, r) => {
  const name = q.url.split('?')[0].slice(1) || 'index.html'; let all;
  try { if (!/^[\w-]+\.\w+$/.test(name)) throw 0; all = readFileSync(name); } catch { r.writeHead(404); return r.end(); }
  const part = /bytes=(\d+)-(\d*)/.exec(q.headers.range), from = part ? +part[1] : 0, to = part?.[2] ? Math.min(+part[2], all.length - 1) : all.length - 1;
  const head = { 'content-type': types[name.split('.').pop()] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': to - from + 1 };
  if (part) head['content-range'] = `bytes ${from}-${to}/${all.length}`;
  r.writeHead(part ? 206 : 200, head); r.end(all.subarray(from, to + 1));
}).listen(8081);
try {
  const chrome = await chromium.launch({ channel: 'chrome' }), page = await chrome.newPage({ viewport: { width: 1440, height: 900 } }); await page.goto('http://localhost:8081/');
  await page.evaluate(() => document.querySelector('#hosts').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(4000);
  const now = () => page.evaluate(() => { const v = document.getElementById('film'); return { at: v.currentTime, length: v.duration, size: `${v.videoWidth}x${v.videoHeight}`, paused: v.paused, muted: v.muted, captions: v.textTracks[0].cues?.length, body: document.querySelector('[data-at][aria-pressed=true]')?.textContent }; });
  report.film = [await now()]; for (const b of await page.$$('[data-at]')) { const want = +await b.getAttribute('data-at'); await b.click(); await page.waitForTimeout(1500); const got = await now(); report.film.push({ want, ...got }); const j = await page.locator('#film').screenshot({ path: `${out}body-${want}.jpg`, type: 'jpeg', quality: 80 }); writeFileSync(`${out}body-${want}.txt`, await words(j, 110)); }
  await page.click('#film-sound'); await page.waitForTimeout(1500); report.film.push(await now());
  const who = () => page.evaluate(() => { const v = document.getElementById('who-film'); return { file: v.currentSrc, at: v.currentTime, length: v.duration, paused: v.paused, captions: v.textTracks[0].cues?.length, high: v.clientHeight }; });
  await page.evaluate(() => document.querySelector('#cross').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(4000); report.who = [await who()];
  await page.click('[data-film=cross]'); await page.waitForTimeout(4000); report.who.push(await who());
  await chrome.close();
} catch (e) { report.film = String(e); }
server.close(); server.closeAllConnections();
writeFileSync(out + 'report.json', JSON.stringify(report, null, 1));
// The picture shown when someone shares the address
const card = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, bypassCSP: true })).newPage();
await card.goto(url); await card.addStyleTag({ content: '.top, .hero .row, .hero p, .pause { display: none !important }' }); await card.waitForTimeout(4000);
await card.screenshot({ path: out + 'share.jpg', type: 'jpeg', quality: 85, timeout: 120000 });
await browser.close();
