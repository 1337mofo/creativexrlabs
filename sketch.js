'use strict';
/* Sketch: a visitor draws anything, and every time they pause, an open vision model predicts what it is and what it could become */
(() => {
  const cv = $('pad'), g = cv.getContext('2d'), hint = $('pad-hint'), say = $('verdict'), read = $('sketch-read'), trail = $('see-trail'), PARTS = ['why', 'product', 'make', 'other'];
  // Drawings to start from, on a square of 100
  const DEMOS = ['M30 40L30 78Q50 88 70 78L70 40M30 40Q50 32 70 40Q50 48 30 40M70 48Q88 48 86 60Q84 70 70 68M42 28Q38 22 43 16M56 27Q52 21 57 14', 'M32 16L32 88M32 56L68 56L68 88M32 56L26 62L26 90M68 56L62 62L62 90M32 20L38 18L38 52M26 62L62 62', 'M22 62L80 62L70 78L32 78ZM50 62L50 18L74 54L50 54M50 24L30 54L50 54'];
  let strokes = [], pen = null, finger = 0, turn = 0, demo = 0, busy = false, again = false, timer = 0, past = [];
  const ink = (c = g, k = 1) => {
    c.lineWidth = 11 * k; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#0b0d10';
    for (const s of strokes) { c.beginPath(); s.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * k, y * k)); if (s.length === 1) c.lineTo(s[0][0] * k + 0.1, s[0][1] * k); c.stroke(); }
  };
  const paint = () => { g.clearRect(0, 0, 640, 640); ink(); hint.hidden = strokes.length > 0; };
  const clear = () => { turn++; clearTimeout(timer); again = false; pen = null; strokes = []; past = []; trail.textContent = ''; $('seen').hidden = true; say.textContent = 'Draw anything'; read.textContent = 'A thing, an animal, a word. It predicts while you draw.'; paint(); };
  const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 640, (e.clientY - b.top) / b.height * 640]; };
  const soon = ms => { clearTimeout(timer); timer = setTimeout(ask, ms); };
  const ask = async () => {
    if (!strokes.length || pen) return; if (busy) { again = true; return; } const my = turn; busy = true; again = false; read.textContent = 'Looking at your drawing';
    const small = Object.assign(document.createElement('canvas'), { width: 384, height: 384 }), c = small.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 384, 384); ink(c, 0.6);
    let d = null, full = false;
    try { const r = await fetch('https://see.creativexrlabs.com/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image: small.toDataURL('image/png') }), signal: AbortSignal.timeout(25000) }); full = r.status === 429; if (r.ok) d = await r.json(); } catch {}
    busy = false; if (my !== turn) { if (strokes.length && !strokes.demo) soon(300); return; }
    if (!d) { read.textContent = full ? 'Many people are drawing. Wait a minute, then add a line.' : 'No answer this time. Add a line to try again.'; return; }
    if (past.at(-1) !== d.sees) past.push(d.sees); say.textContent = d.sees; trail.textContent = past.length > 1 ? 'Before that it guessed: ' + past.slice(-5, -1).join(', then ') : '';
    for (const p of PARTS) $('see-' + p).textContent = d[p]; $('seen').hidden = false; read.textContent = 'Keep drawing and it will think again.'; if (again) soon(200);
  };
  cv.addEventListener('pointerdown', e => { if (pen) return; cv.setPointerCapture(e.pointerId); if (strokes.demo) clear(); clearTimeout(timer); finger = e.pointerId; pen = [spot(e)]; strokes.push(pen); paint(); });
  cv.addEventListener('pointermove', e => { if (pen && e.pointerId === finger) { pen.push(spot(e)); paint(); } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (pen && e.pointerId === finger) { pen = null; soon(900); } });
  $('pad-clear').onclick = clear;
  $('pad-example').onclick = () => {
    clear(); const my = turn, path = document.createElementNS('http://www.w3.org/2000/svg', 'path'), lines = [];
    for (const d of DEMOS[demo++ % DEMOS.length].split(/(?=M)/)) { path.setAttribute('d', d); const n = path.getTotalLength(), q = []; for (let i = 0; i <= n; i += 2) { const p = path.getPointAtLength(i); q.push([p.x * 6.4 + Math.sin(i / 9) * 3, p.y * 6.4 + Math.cos(i / 7) * 3]); } lines.push(q); }
    let i = calm ? 1e9 : 3; const all = lines.reduce((a, l) => a + l.length, 0);
    const grow = () => { if (my !== turn) return; let left = i; strokes = lines.map(l => { const s = l.slice(0, Math.max(0, left)); left -= l.length; return s; }).filter(s => s.length); strokes.demo = true; paint(); if (i < all) { i += 3; requestAnimationFrame(grow); } else soon(100); };
    grow();
  };
  clear();
})();
