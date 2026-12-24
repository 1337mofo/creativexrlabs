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

/* The field of light behind the headline */
(() => {
  const cv = $('field'), gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return;
  const N = innerWidth < 700 ? 18000 : 40000, T = Math.PI * 2, R = Math.random;
  const forms = [
    // a headset: rounded visor, two lenses and a strap
    () => {
      const u = R();
      if (u < 0.62) {
        const a = R() * T, b = Math.acos(2 * R() - 1), p = (v, e) => Math.sign(v) * Math.abs(v) ** e;
        return [p(Math.cos(a), 0.45) * p(Math.sin(b), 0.45) * 1.15, p(Math.cos(b), 0.5) * 0.58, p(Math.sin(a), 0.45) * p(Math.sin(b), 0.45) * 0.42 + 0.5];
      }
      if (u < 0.76) { const s = R() < 0.5 ? -1 : 1, a = R() * T, r = 0.33 * Math.sqrt(R()); return [s * 0.52 + Math.cos(a) * r, Math.sin(a) * r, 0.98 + 0.06 * Math.cos(r * 9)]; }
      const a = Math.PI * R(); return [Math.cos(a) * 1.16, (R() - 0.5) * 0.24, 0.35 - Math.sin(a) * 1.5];
    },
    // a knot
    () => {
      const t = R() * T, f = R() * T, r = 0.2 * Math.sqrt(R()), k = 1 + 0.42 * Math.cos(3 * t);
      return [k * Math.cos(2 * t) * 0.95 + r * Math.cos(f), k * Math.sin(2 * t) * 0.95 + r * Math.sin(f), 0.5 * Math.sin(3 * t) + r * Math.cos(f + 1)];
    },
    // a landscape
    () => { const x = (R() - 0.5) * 3.6, z = (R() - 0.5) * 3; return [x, -0.35 + 0.3 * Math.sin(x * 2.3 + z) * Math.cos(z * 1.9) + 0.12 * Math.sin(x * 5.1 - z * 3.7), z]; }
  ];
  const data = forms.map(f => { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set(f(), i * 3); return a; });
  const rnd = Float32Array.from({ length: N }, R);
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `
    attribute vec3 a, b; attribute float r;
    uniform float m, t, dpr, fade; uniform vec2 res, ptr, off; uniform mat3 rot;
    varying vec4 c;
    void main() {
      float k = smoothstep(r * .45, .55 + r * .45, m);
      vec3 p = mix(a, b, k);
      float loose = sin(k * 3.1416);
      p += loose * .55 * vec3(sin(r * 91. + p.y * 3.), cos(r * 57. + p.x * 3.), sin(r * 33. + p.z * 4.));
      p += .012 * vec3(sin(t + r * 60.), cos(t * 1.2 + r * 80.), sin(t * .8 + r * 40.));
      p = rot * p;
      float d = 4.2 - p.z, asp = res.x / res.y, s = asp > 1. ? 1. : max(asp * 1.25, .55);
      vec2 q = p.xy * 2.5 * s / d; q.x /= asp; q += off;
      vec2 v = (q - ptr) * vec2(asp, 1.); float l = length(v);
      q += normalize(v + 1e-4) * vec2(1. / asp, 1.) * .13 * exp(-l * l * 14.);
      gl_Position = vec4(q, 0., 1.);
      gl_PointSize = dpr * (r > .985 ? 5. : 1.3 + r * 1.5) * 4. / d;
      float near = clamp((p.z + 1.3) / 2.4, 0., 1.);
      vec3 cool = vec3(.36, .47, .66), warm = vec3(1., .35, .12), pale = vec3(.96, .93, .86);
      c = vec4(mix(mix(cool, pale, near), warm, step(.74, r) * (.35 + .65 * near)), (.24 + .74 * near) * fade);
    }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `
    precision mediump float; varying vec4 c;
    void main() { float g = (1. - smoothstep(.12, .5, length(gl_PointCoord - .5))) * c.a; gl_FragColor = vec4(c.rgb * g, g * .55); }`));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n), at = n => gl.getAttribLocation(pr, n);
  const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const bufs = data.map(buf), rb = buf(rnd);
  const bind = (n, b, k) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(at(n)); gl.vertexAttribPointer(at(n), k, gl.FLOAT, false, 0, 0); };
  bind('r', rb, 1);
  const u = Object.fromEntries(['m', 't', 'dpr', 'fade', 'res', 'ptr', 'off', 'rot'].map(n => [n, U(n)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let ptr = [9, 9], aim = [9, 9], on = true, raf = 0, dpr = 1, now = 2600, level = 0, last = 0, gaps = [];
  const size = () => { dpr = Math.min(devicePixelRatio || 1, level ? 1 : 2); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; gl.viewport(0, 0, cv.width, cv.height); if (calm || still()) draw(now); };
  function draw(ms) {
    const t = ms / 1000, cyc = t / 9, i = Math.floor(cyc) % 3, m = calm ? 0 : Math.max(0, (cyc % 1 - 0.68) / 0.32);
    bind('a', bufs[i], 3); bind('b', bufs[(i + 1) % 3], 3);
    ptr = ptr.map((v, k) => v + (aim[k] - v) * 0.12);
    const ry = -0.55 + Math.sin(t * 0.25) * 0.45, rx = 0.22 + Math.sin(t * 0.18) * 0.08;
    const [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)];
    gl.uniformMatrix3fv(u.rot, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    gl.uniform1f(u.m, m); gl.uniform1f(u.t, t); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.fade, calm ? 1 : Math.min(1, t / 1.2));
    gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.ptr, ptr[0], ptr[1]);
    const wide = cv.width > cv.height; gl.uniform2f(u.off, wide ? 0.4 : 0, wide ? 0.12 : 0.42);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, level ? N / 2 : N);
  }
  // A device that cannot keep up gets fewer dots, then a still picture. Pressing Resume overrules that
  const pace = ms => {
    if (last && level < 2) gaps.push(ms - last);
    last = ms; if (gaps.length < 12) return;
    const slow = gaps.sort((a, b) => a - b)[6] > 50; gaps = []; if (!slow) return;
    if (++level === 1) size(); else { draw(now = 2600); flip(); }
  };
  const tick = ms => { if (still()) last = 0; else { draw(now = ms); pace(ms); } raf = on ? requestAnimationFrame(tick) : 0; if (!on) last = 0; };
  addEventListener('resize', size); size();
  $('home').addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); aim = [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; if (ptr[0] > 5) ptr = aim; });
  if (!calm) watch(cv, v => { on = v; if (v && !raf) raf = requestAnimationFrame(tick); });
})();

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
  let kind = 'bridge', load = [0.5, 0], x = null, drag = false, started = false, touched = false;
  const paint = () => {
    g.clearRect(0, 0, 880, 500); g.fillStyle = '#0b0d10'; g.fillRect(0, 0, 880, 500);
    if (x) {
      const W = NX * 5, H = NY * 5;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = Math.min(NX - 1, Math.max(0, i / 5 - 0.4)), b = Math.min(NY - 1, Math.max(0, j / 5 - 0.4));
        const i0 = a | 0, j0 = b | 0, i1 = Math.min(NX - 1, i0 + 1), j1 = Math.min(NY - 1, j0 + 1), s = a - i0, t = b - j0;
        const v = (x[i0 * NY + j0] * (1 - s) + x[i1 * NY + j0] * s) * (1 - t) + (x[i0 * NY + j1] * (1 - s) + x[i1 * NY + j1] * s) * t;
        const k = Math.max(0, Math.min(1, (v - 0.15) / 0.5)), o = (j * W + i) * 4;
        px.data[o] = 236; px.data[o + 1] = 234; px.data[o + 2] = 228; px.data[o + 3] = 255 * k * k * (3 - 2 * k);
      }
      sg.putImageData(px, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(skin, OX, OY, NX * S, NY * S);
    }
    g.fillStyle = '#6f7a8c';
    if (kind === 'bridge') { g.fillRect(OX - 14, OY + 400, 48, 14); g.fillRect(OX + 766, OY + 400, 48, 14); } else g.fillRect(OX - 16, OY, 14, 400);
    const lx = OX + load[0] * 800, ly = OY + load[1] * 400;
    g.fillStyle = '#ff5a1f'; g.beginPath(); g.moveTo(lx, ly); for (const [a, b] of [[-22, 30], [-8, 30], [-8, 64], [8, 64], [8, 30], [22, 30]]) g.lineTo(lx + a, ly - b); g.fill();
    g.beginPath(); g.arc(lx, ly, 13, 0, 7); g.fill();
    if (!touched) { g.font = '600 30px Archivo, Arial, sans-serif'; g.fillText('Drag me', lx + 36, ly - 30); }
  };
  const limit = () => { const b = kind === 'bridge'; load = [Math.max(b ? 0.08 : 0.35, Math.min(b ? 0.92 : 1, load[0])), Math.max(0, Math.min(b ? 0.8 : 1, load[1]))]; };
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
    const d = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key];
    if (d) { e.preventDefault(); load = [load[0] + d[0], load[1] + d[1]]; place(); }
  });
  const pick = (k, at) => () => { kind = k; load = at; for (const n of ['bridge', 'bracket']) $(n).setAttribute('aria-pressed', n === k); place(); };
  $('bridge').onclick = pick('bridge', [0.5, 0]); $('bracket').onclick = pick('bracket', [1, 0.5]);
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
