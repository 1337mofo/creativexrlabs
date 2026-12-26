'use strict';
// Where enquiries go
const ENQUIRIES_TO = 'steve@creativexrlabs.com';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seed = () => Math.floor(Math.random() * 1e9);
// Calls back with true or false as an element enters or leaves the screen
const watch = (el, fn, margin = '0px') => new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), { rootMargin: margin }).observe(el);

// One choice stops the moving background and the turning bridge
const still = () => document.documentElement.classList.contains('still');
const flip = () => {
  document.documentElement.classList.toggle('still');
  document.querySelectorAll('.pause').forEach(o => { o.textContent = still() ? 'Resume motion' : 'Pause motion'; });
};
document.querySelectorAll('.pause').forEach(b => b.addEventListener('click', flip));

/* Sketch */
(() => {
  const NAMES = ['circle', 'square', 'triangle', 'star', 'heart', 'spiral', 'lightning', 'infinity'];
  const cv = $('pad'), g = cv.getContext('2d'), bars = $('bars'), say = $('verdict'), read = $('sketch-read'), hint = $('pad-hint');
  const rows = NAMES.map(n => { const [li, bar, pc] = ['li', 'i', 'b'].map(t => document.createElement(t)); li.append(n, bar, pc); bars.append(li); return { li, bar, pc }; });
  const show = (r, v, top) => { r.li.className = top ? 'top1' : ''; r.bar.style.setProperty('--v', Math.max(0.01, v)); r.pc.textContent = Math.round(v * 100) + '%'; };
  const w = new Worker('lab.js');
  let strokes = [], pen = null, finger = 0, film = 0, ready = false, started = false;
  const ink = () => {
    g.clearRect(0, 0, 640, 640); g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0b0d10';
    for (const s of strokes) { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (s.length === 1) g.lineTo(s[0][0] + 0.1, s[0][1]); g.stroke(); }
    hint.hidden = strokes.length > 0;
  };
  const ask = () => { const s = strokes.filter(q => q.length > 2); if (s.length) w.postMessage({ strokes: s }); };
  const clear = () => { film++; pen = null; strokes = []; ink(); rows.forEach(r => show(r, 0)); say.textContent = ready ? 'Ready when you are' : 'Learning'; };
  const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 640, (e.clientY - b.top) / b.height * 640]; };
  cv.addEventListener('pointerdown', e => { if (pen) return; cv.setPointerCapture(e.pointerId); if (strokes.fresh) clear(); finger = e.pointerId; pen = [spot(e)]; strokes.push(pen); ink(); });
  cv.addEventListener('pointermove', e => { if (pen && e.pointerId === finger) { pen.push(spot(e)); ink(); } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (pen && e.pointerId === finger) { pen = null; ask(); } });
  const begin = () => w.postMessage({ start: 'sketch', seed: seed(), run: true });
  w.onmessage = ({ data: d }) => {
    if (d.seen) {
      ready = !!d.done;
      read.textContent = `${d.seen.toLocaleString('en')} shapes studied. Reads ${Math.round(d.score * 100)}% of its own new drawings correctly.`;
      if (!strokes.length) say.textContent = ready ? 'Ready when you are' : 'Learning'; else ask();
    }
    if (d.guess && strokes.length) {
      const best = d.guess.indexOf(Math.max(...d.guess)), p = d.guess[best];
      rows.forEach((r, i) => show(r, d.guess[i], i === best));
      const word = `${p > 0.85 ? 'Closest match:' : 'Not sure. Perhaps'} ${NAMES[best]}`;
      if (say.textContent !== word) say.textContent = word;
    }
    if (d.example && !pen) {
      const mine = ++film;
      const pts = d.example.map(([x, y]) => [320 + x * 190, 320 + y * 190]); let i = calm ? pts.length : 2;
      const grow = () => { if (mine !== film) return; strokes = [pts.slice(0, i)]; strokes.fresh = true; ink(); if (i < pts.length) { i += 2; requestAnimationFrame(grow); } else ask(); };
      grow();
    }
  };
  $('pad-clear').onclick = clear;
  $('pad-example').onclick = () => w.postMessage({ example: true });
  $('pad-again').onclick = () => { ready = false; begin(); };
  watch($('sketch'), v => { if (v && !started) { started = true; begin(); } });
})();

/* Form */
(() => {
  const NX = 80, NY = 40, S = 10, OX = 40, OY = 70, cv = $('truss'), g = cv.getContext('2d');
  const w = new Worker('lab.js'), skin = Object.assign(document.createElement('canvas'), { width: NX * 5, height: NY * 5 }), sg = skin.getContext('2d'), px = sg.createImageData(NX * 5, NY * 5);
  let kind = 'bridge', load = [0.5, 0.6], x = null, drag = false, started = false, touched = false;
  const ROADY = 0.6, SHELF = 0;
  const box = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); }, disc = (col, a, b, r) => { g.fillStyle = col; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }, poly = (col, q) => { g.fillStyle = col; g.beginPath(); q.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.closePath(); g.fill(); };
  // Where it stands: a gorge with a road, or a wall. The grown part is drawn between this and what it carries
  const behind = () => {
    if (kind === 'bridge') {
      const sky = g.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#8fb4cc'); sky.addColorStop(1, '#e6e2d6'); g.fillStyle = sky; g.fillRect(0, 0, 880, 500);
      poly('#a9bcc2', [[0, 330], [90, 262], [190, 306], [320, 236], [470, 312], [600, 254], [730, 304], [880, 246], [880, 500], [0, 500]]);
      box('#4f8199', 0, 452, 880, 48); for (let i = 0; i < 12; i++) box('#79a5b8', 70 + i * 67, 463 + i % 3 * 11, 34, 2);
      const y = OY + ROADY * 400;
      for (const m of [a => a, a => 880 - a]) { poly('#6d5f50', [[0, y], [36, y], [32, 350], [40, 404], [80, 404], [92, 500], [0, 500]].map(([a, b]) => [m(a), b])); poly('#857564', [[0, y], [20, y], [14, 370], [26, 500], [0, 500]].map(([a, b]) => [m(a), b])); }
    } else {
      box('#d9d3c7', 0, 0, 880, 500); box('#a9553c', 0, 0, 38, 500);
      for (let r = 0; r < 21; r++) { box('#c9b8a6', 0, r * 24, 38, 2); box('#c9b8a6', r % 2 ? 12 : 27, r * 24, 2, 24); }
    }
  };
  const front = () => {
    const at = OX + load[0] * 800;
    if (kind === 'bridge') {
      const y = OY + ROADY * 400 + 5; box('#30343b', 0, y - 7, 880, 14); for (let i = 0; i < 22; i++) box('#eceae4', 8 + i * 40, y - 1, 20, 2);
      box('#59616d', 0, y - 21, 880, 2); for (let i = 0; i < 45; i++) box('#59616d', i * 20, y - 21, 2, 14);
      // the truck is the load
      const a = Math.max(48, Math.min(832, at)); box('#ff5a1f', a - 44, y - 53, 58, 38); poly('#e04510', [[a + 17, y - 15], [a + 17, y - 45], [a + 34, y - 45], [a + 45, y - 30], [a + 45, y - 15]]); poly('#dcebf2', [[a + 23, y - 40], [a + 32, y - 40], [a + 39, y - 30], [a + 23, y - 30]]);
      for (const o of [-30, -14, 31]) { disc('#14171c', a + o, y - 14, 8); disc('#a3a9b3', a + o, y - 14, 3); }
    } else {
      box('#5b626d', 38, OY - 8, 12, 416); for (const b of [22, 130, 270, 378]) { disc('#2b3038', 44, OY + b, 9); disc('#c6cad0', 44, OY + b, 5); }
      const y = OY - 2; box('#9a6b43', 40, y - 14, 828, 14); box('#b98556', 40, y - 14, 828, 4);
      const a = Math.min(818, at); poly('#ff5a1f', [[a - 30, y - 50], [a + 30, y - 50], [a + 23, y - 14], [a - 23, y - 14]]); box('#e04510', a - 33, y - 55, 66, 8);
    }
    if (!touched) { g.font = '600 26px Archivo, Arial, sans-serif'; g.fillStyle = '#14171c'; g.textAlign = at > 600 ? 'right' : 'left'; g.fillText(kind === 'bridge' ? 'Drag the truck' : 'Drag the weight', at + (at > 600 ? -58 : 58), OY + (kind === 'bridge' ? ROADY * 400 - 30 : -30)); g.textAlign = 'left'; }
  };
  const paint = () => {
    behind();
    if (x) {
      const W = NX * 5, H = NY * 5;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = Math.min(NX - 1, Math.max(0, i / 5 - 0.4)), b = Math.min(NY - 1, Math.max(0, j / 5 - 0.4));
        const i0 = a | 0, j0 = b | 0, i1 = Math.min(NX - 1, i0 + 1), j1 = Math.min(NY - 1, j0 + 1), s = a - i0, t = b - j0;
        const v = (x[i0 * NY + j0] * (1 - s) + x[i1 * NY + j0] * s) * (1 - t) + (x[i0 * NY + j1] * (1 - s) + x[i1 * NY + j1] * s) * t;
        const k = Math.max(0, Math.min(1, (v - 0.15) / 0.5)), o = (j * W + i) * 4;
        px.data[o] = 34; px.data[o + 1] = 52; px.data[o + 2] = 74; px.data[o + 3] = 255 * k * k * (3 - 2 * k);
      }
      sg.putImageData(px, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(skin, OX, OY, NX * S, NY * S);
    }
    front();
  };
  const limit = () => { const b = kind === 'bridge'; load = [Math.max(b ? 0.08 : 0.35, Math.min(b ? 0.92 : 1, load[0])), b ? ROADY : SHELF]; };
  // One request at a time, so that a slow phone never falls behind the finger
  let busy = false, next = false;
  const send = () => { busy = true; next = false; w.postMessage({ place: kind, lx: load[0], ly: load[1], run: true }); };
  const place = () => { touched = true; limit(); paint(); $('print').disabled = true; if (busy) next = true; else send(); };
  w.onmessage = ({ data: d }) => {
    busy = false; if (next) send();
    const better = d.gain >= 1, note = `as stiff as a plain sheet of the same weight, ${d.done ? 'after' : 'round'} ${d.iter}${d.done ? ' rounds' : ''}`;
    x = d.x; paint(); $('gain').textContent = better ? d.gain.toFixed(1) + '×' : 'Growing';
    $('form-read').textContent = better ? note : `Round ${d.iter}. The first rounds are always weak. Watch it improve.`;
    const over = d.done && !busy; $('print').disabled = !over; $('form-hear').textContent = over ? `Finished. ${d.gain.toFixed(1)} times ${note}.` : '';
  };
  const move = e => { const b = cv.getBoundingClientRect(); load = [((e.clientX - b.left) / b.width * 880 - OX) / 800, ((e.clientY - b.top) / b.height * 500 - OY) / 400]; place(); };
  cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener('pointermove', e => { if (drag) move(e); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = false; });
  cv.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0] }[e.key];
    if (d) { e.preventDefault(); load = [load[0] + d[0], load[1] + d[1]]; place(); }
  });
  const pick = (k, at) => () => { kind = k; load = at; for (const n of ['bridge', 'bracket']) $(n).setAttribute('aria-pressed', n === k); place(); };
  $('bridge').onclick = pick('bridge', [0.5, 0.6]); $('bracket').onclick = pick('bracket', [0.95, 0]);
  $('print').onclick = () => {
    const href = URL.createObjectURL(new Blob([printable(x, NX, NY)], { type: 'model/stl' }));
    Object.assign(document.createElement('a'), { href, download: `creative-xr-labs-${kind}.stl` }).click(); setTimeout(() => URL.revokeObjectURL(href), 20000);
  };
  paint();
  watch($('truss'), v => { if (v && !started) { started = true; w.postMessage({ start: 'form', nx: NX, ny: NY, run: true }); } });
})();

/* Memory */
(() => {
  const S = 72, a = $('truth').getContext('2d', { willReadFrequently: true }), b = $('recall').getContext('2d'), img = b.createImageData(S, S);
  const w = new Worker('lab.js');
  let started = false, going = false, finished = false;
  const scene = () => {
    const f = (c, fn) => { a.fillStyle = c; a.beginPath(); fn(); a.fill(); };
    const sky = a.createLinearGradient(0, 0, 0, 50); sky.addColorStop(0, '#16264f'); sky.addColorStop(0.6, '#c9566a'); sky.addColorStop(1, '#ffb259'); a.fillStyle = sky; a.fillRect(0, 0, S, S);
    f('#fff0c9', () => a.arc(46, 27, 10, 0, 7));
    f('#5b3a63', () => { a.moveTo(0, 44); a.lineTo(16, 24); a.lineTo(28, 38); a.lineTo(38, 30); a.lineTo(56, 47); a.lineTo(72, 38); a.lineTo(72, 72); a.lineTo(0, 72); });
    f('#182c40', () => { a.moveTo(0, 54); a.quadraticCurveTo(20, 44, 40, 53); a.quadraticCurveTo(58, 60, 72, 51); a.lineTo(72, 72); a.lineTo(0, 72); });
    f('#ff5a1f', () => { a.moveTo(16, 58); a.lineTo(22, 50); a.lineTo(28, 58); a.lineTo(28, 65); a.lineTo(16, 65); });
    f('#ffe9a8', () => a.rect(20, 59, 4, 6));
  };
  const study = () => {
    const d = a.getImageData(0, 0, S, S).data, rgb = new Float32Array(S * S * 3);
    for (let i = 0; i < S * S; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = d[i * 4 + c] / 255;
    finished = false; w.postMessage({ rgb, run: true }); going = true;
  };
  w.onmessage = ({ data: d }) => {
    for (let i = 0; i < S * S; i++) { for (let c = 0; c < 3; c++) img.data[i * 4 + c] = d.rgb[i * 3 + c] * 255; img.data[i * 4 + 3] = 255; }
    b.putImageData(img, 0, 0); finished = d.done;
    $('memory-read').textContent = `${d.looks.toLocaleString('en')} dots studied. Typical colour error: ${(d.error * 100).toFixed(1)}%.`;
  };
  scene();
  $('forget').onclick = study;
  $('photo').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try { const p = await createImageBitmap(file), s = Math.min(p.width, p.height); a.drawImage(p, (p.width - s) / 2, (p.height - s) / 2, s, s, 0, 0, S, S); study(); }
    catch { $('memory-read').textContent = 'That file could not be opened as a picture. Try a JPG or PNG.'; }
    e.target.value = '';
  };
  watch($('truth'), v => {
    if (v && !started) { started = true; w.postMessage({ start: 'memory', size: S, seed: seed() }); study(); }
    else if (started && !finished && v !== going) { going = v; w.postMessage({ run: v }); }
  });
})();

/* Enquiries */
(() => {
  const f = $('ask'), note = $('ask-note'), v = n => f.elements[n].value.trim();
  const ready = () => {
    const bad = [...f.elements].find(i => i.willValidate && !i.checkValidity());
    if (!bad) return true;
    note.textContent = bad.type === 'email' && bad.value ? 'That email address looks incomplete.' : 'Please fill in your name, your email and what you would like to make.';
    bad.focus(); return false;
  };
  const text = () => [v('problem'), v('name') + '\n' + v('email'), v('source') && 'Heard about you: ' + v('source')].filter(Boolean).join('\n\n');
  f.addEventListener('submit', e => {
    e.preventDefault(); if (!ready()) return;
    location.href = `mailto:${ENQUIRIES_TO}?subject=${encodeURIComponent('Project enquiry from ' + v('name'))}&body=${encodeURIComponent(text())}`;
    note.textContent = `Your email app should have opened with the message ready. Press send there. If nothing opened, copy the message and send it to ${ENQUIRIES_TO}.`;
  });
  $('ask-copy').onclick = async () => {
    if (!ready()) return;
    try { await navigator.clipboard.writeText(text()); note.textContent = `Copied. Paste it into an email to ${ENQUIRIES_TO}.`; }
    catch { note.textContent = `Your browser did not allow copying. Please write to ${ENQUIRIES_TO}.`; }
  };
})();
