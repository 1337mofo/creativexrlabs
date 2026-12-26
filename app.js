'use strict';
// Where enquiries go
const ENQUIRIES_TO = 'steve@creativexrlabs.com';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Calls back with true or false as an element enters or leaves the screen
const watch = (el, fn, margin = '0px') => new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), { rootMargin: margin }).observe(el);

// One choice stops the moving background and the turning object
const still = () => document.documentElement.classList.contains('still');
const flip = () => {
  document.documentElement.classList.toggle('still');
  document.querySelectorAll('.pause').forEach(o => { o.textContent = still() ? 'Resume motion' : 'Pause motion'; });
};
document.querySelectorAll('.pause').forEach(b => b.addEventListener('click', flip));

/* Form */
(() => {
  const NX = 80, NY = 40, S = 10, OX = 40, OY = 70, K = innerWidth < 700 ? 5 : 10, cv = $('truss'), g = cv.getContext('2d');
  const w = new Worker('lab.js'), skin = Object.assign(document.createElement('canvas'), { width: NX * K, height: NY * K }), sg = skin.getContext('2d'), px = sg.createImageData(NX * K, NY * K);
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
    if (!touched) { g.font = '600 26px Archivo, Arial, sans-serif'; g.fillStyle = '#14171c'; g.textAlign = at > 600 ? 'right' : 'left'; const t = kind === 'bridge' ? 'Drag the truck' : 'Drag the weight', wide = g.measureText(t).width + 28, tx = at > 600 ? at - 52 - wide : at + 52, ty = OY + (kind === 'bridge' ? ROADY * 400 - 64 : -56); g.textAlign = 'left'; g.fillStyle = '#ecebe6'; g.beginPath(); g.roundRect ? g.roundRect(tx, ty, wide, 40, 20) : g.rect(tx, ty, wide, 40); g.fill(); g.fillStyle = '#14171c'; g.fillText(t, tx + 14, ty + 29); g.textAlign = 'left'; }
  };
  const paint = () => {
    behind();
    if (x) {
      // A smooth curve through the squares, with a sharp edge. What is still thin shows as a faint shadow
      const W = NX * K, H = NY * K, mid = new Float32Array(W * NY), at = (v, n) => Math.max(0, Math.min(n - 1, v));
      const curve = (n, i) => { const p = (i + 0.5) / K - 0.5, k = Math.floor(p), t = p - k, u = 1 - t; return [[k - 1, u * u * u / 6], [k, 2 / 3 - t * t * (2 - t) / 2], [k + 1, 2 / 3 - u * u * (2 - u) / 2], [k + 2, t * t * t / 6]].map(([q, w]) => [at(q, n), w]); };
      for (let i = 0; i < W; i++) { const c = curve(NX, i); for (let j = 0; j < NY; j++) mid[i * NY + j] = c.reduce((s, [q, w]) => s + x[q * NY + j] * w, 0); }
      for (let j = 0; j < H; j++) {
        const [[a, p], [b, q], [c, r], [d, s]] = curve(NY, j);
        for (let i = 0; i < W; i++) {
          const m = i * NY, v = mid[m + a] * p + mid[m + b] * q + mid[m + c] * r + mid[m + d] * s, o = (j * W + i) * 4;
          px.data[o] = 34; px.data[o + 1] = 52; px.data[o + 2] = 74; px.data[o + 3] = 255 * Math.max(Math.min(0.35, v * 0.8 - 0.06), Math.min(1, (v - 0.36) / 0.09));
        }
      }
      sg.putImageData(px, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(skin, OX, OY, NX * S, NY * S);
    }
    front();
  };
  const limit = () => { const b = kind === 'bridge'; load = [Math.max(b ? 0.08 : 0.6, Math.min(b ? 0.92 : 1, load[0])), b ? ROADY : SHELF]; };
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
  const send = f.querySelector('.btn.dark');
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (send.disabled || !ready()) return;
    send.disabled = true; note.textContent = 'Sending';
    let sent = false;
    try {
      const r = await fetch('https://enquiry.creativexrlabs.com/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(f))), signal: AbortSignal.timeout(15000) });
      sent = r.ok;
    } catch {}
    send.disabled = false;
    if (sent) { f.reset(); note.textContent = 'Sent. We will answer by email.'; return; }
    location.href = `mailto:${ENQUIRIES_TO}?subject=${encodeURIComponent('Project enquiry from ' + v('name'))}&body=${encodeURIComponent(text())}`;
    note.textContent = `We could not send it from here, so your email app should have opened with the message ready. Press send there. If nothing opened, copy the message and send it to ${ENQUIRIES_TO}.`;
  });
  $('ask-copy').onclick = async () => {
    if (!ready()) return;
    try { await navigator.clipboard.writeText(text()); note.textContent = `Copied. Paste it into an email to ${ENQUIRIES_TO}.`; }
    catch { note.textContent = `Your browser did not allow copying. Please write to ${ENQUIRIES_TO}.`; }
  };
})();
