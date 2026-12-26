'use strict';
// Run: a legged machine that was never taught to run. This file is both the page's drawing and, in a worker, the learning.
// Body: points joined by bones; muscles pull a joint towards an angle. Mover: 21 numbers that set the rhythm.
const RUN = (() => {
  // 0 shoulder, 1 back, 2 hip, 3 head, 4-9 hind legs (knee, hock, toe) x2, 10-13 front legs (elbow, paw) x2
  const N = 14, DT = 1 / 240;
  const start = L => { const h = .98 * L; return [1, h, .5, h + .13, 0, h, 1.42, h + .3, .2, h * .62, -.12, h * .3, .04, 0, .2, h * .62, -.12, h * .3, .04, 0, .82, h * .52, .98, 0, .82, h * .52, .98, 0]; };
  const bones = [[0, 1], [1, 2], [0, 3], [1, 3], [2, 4], [4, 5], [5, 6], [2, 7], [7, 8], [8, 9], [0, 10], [10, 11], [0, 12], [12, 13]];
  // joint: ends a and b, turning at c. Hind hip, knee, hock (a tendon, no muscle), front shoulder, elbow
  const joints = [[0, 4, 2], [2, 5, 4], [4, 6, 5], [0, 7, 2], [2, 8, 7], [7, 9, 8], [2, 10, 0], [0, 11, 10], [2, 12, 0], [0, 13, 12]];
  const mass = [3.2, 2.2, 3.2, 1.1, .9, .4, .3, .9, .4, .3, .7, .35, .7, .35], w = mass.map(m => 1 / m);
  const SIZE = 21, first = [.5, .5, .5, .4, .5, .5, .5, .4, .5, .5, 0, 0, 0, 0, 0, .5, .3, 0, .5, 0, 0];
  const len = (p, a, b) => Math.hypot(p[2 * a] - p[2 * b], p[2 * a + 1] - p[2 * b + 1]);
  class Body {
    constructor(gene, world) {
      this.g = gene; this.gravity = world.gravity; this.p = Float64Array.from(start(world.legs)); this.q = this.p.slice(); this.t = 0; this.down = false; this.work = 0;
      this.bone = bones.map(([a, b]) => len(this.p, a, b)); this.back = len(this.p, 0, 2);
      this.side = joints.map(([a, b, c]) => [len(this.p, a, c), len(this.p, b, c)]);
      this.touch = new Uint8Array(N);
    }
    // the angles the muscles ask for at this moment
    ask() {
      const g = this.g, k = Math.min(1, this.t * 2), r = (1.6 + 1.8 * g[0]) * 2 * Math.PI * Math.sqrt(this.gravity / 9.8), s = f => Math.sin(r * this.t + f), out = [];
      const hind = f => { out.push(1.35 + .8 * (g[1] - .5) + k * .75 * g[2] * s(f), 1.85 + .8 * (g[3] - .5) + k * .8 * g[4] * s(f + 3 * g[10]), 2.1); };
      const fore = f => { out.push(1.35 + .8 * (g[5] - .5) + k * .75 * g[6] * s(f), 2.35 + .8 * (g[7] - .5) + k * .7 * g[8] * s(f + 3 * g[11])); };
      hind(3 * g[12]); hind(3 * g[13]); fore(3 * g[14]); fore(3 * g[17]);
      out.push(k * .14 * g[16] * s(3 * g[18])); return out;
    }
    step() {
      const p = this.p, q = this.q, g = this.gravity * DT * DT;
      for (let i = 0; i < N; i++) { const x = 2 * i, y = x + 1, vx = (p[x] - q[x]) * .9995, vy = (p[y] - q[y]) * .9995; q[x] = p[x]; q[y] = p[y]; p[x] += vx; p[y] += vy - g; }
      const want = this.ask(), flex = this.back * (1 + want[10] - .04);
      const pull = (a, b, d, stiff, most) => {
        const x = p[2 * b] - p[2 * a], y = p[2 * b + 1] - p[2 * a + 1], l = Math.hypot(x, y) || 1e-6, m = w[a] + w[b]; let e = (l - d) / m * stiff; if (e > most) e = most; else if (e < -most) e = -most;
        const ux = x / l * e, uy = y / l * e; p[2 * a] += ux * w[a]; p[2 * a + 1] += uy * w[a]; p[2 * b] -= ux * w[b]; p[2 * b + 1] -= uy * w[b]; return e;
      };
      const strong = 2.6e-3;
      for (let j = 0; j < joints.length; j++) { const [a, b, c] = joints[j], [u, v] = this.side[j], d = Math.sqrt(u * u + v * v - 2 * u * v * Math.cos(Math.max(.35, Math.min(2.9, want[j])))); this.work += Math.abs(pull(a, b, d, .10, strong)); }
      pull(0, 2, flex, .12, strong * 2);
      for (let r = 0; r < 6; r++) {
        for (let j = 0; j < bones.length; j++) pull(bones[j][0], bones[j][1], this.bone[j], 1, 1);
        // the ground: feet grip, and anything else that touches it is a fall
        for (let i = 0; i < N; i++) if (p[2 * i + 1] < 0) { p[2 * i + 1] = 0; const slip = p[2 * i] - q[2 * i]; p[2 * i] -= slip * .85; this.touch[i] = 1; } else if (!r) this.touch[i] = 0;
      }
      this.t += DT;
      if (p[1] < .32 || p[5] < .32 || p[7] < .25 || p[3] < Math.min(p[1], p[5]) - .02) this.down = true;
    }
    get x() { return (this.p[0] + this.p[4]) / 2; }
  }
  // how far it gets, with a price for effort and for falling
  const score = (gene, world, secs = 8) => { const b = new Body(gene, world); let n = secs / DT; while (n-- > 0 && !b.down) b.step(); const x = b.x - .5; return Number.isFinite(x) ? x + (b.down ? -1 + b.t * .3 : secs * .3) - b.work * .02 : -9; };
  // Learning: try many variations, keep the best quarter, let the next round vary around them
  class Learner {
    constructor(world, rnd = Math.random) { this.world = world; this.rnd = rnd; this.mean = first.slice(); this.wide = this.mean.map(() => .5); this.round = 0; this.tries = 0; this.best = null; this.top = -99; }
    bell() { return Math.sqrt(-2 * Math.log(1 - this.rnd())) * Math.cos(2 * Math.PI * this.rnd()); }
    next(size = 48) {
      const all = []; for (let i = 0; i < size; i++) { const g = i === 0 && this.best ? this.best : this.mean.map((m, k) => m + this.wide[k] * this.bell()); all.push({ g, s: g === this.best ? this.top : score(g, this.world) }); }
      all.sort((a, b) => b.s - a.s); const keep = all.slice(0, size >> 2);
      for (let k = 0; k < SIZE; k++) { const m = keep.reduce((t, e) => t + e.g[k], 0) / keep.length, v = Math.sqrt(keep.reduce((t, e) => t + (e.g[k] - m) ** 2, 0) / keep.length); this.mean[k] += .8 * (m - this.mean[k]); this.wide[k] = .3 * this.wide[k] + .7 * v + .012; }
      this.round++; this.tries += size; const better = all[0].s > this.top; if (better) { this.top = all[0].s; this.best = all[0].g; } return { better, first: all[size >> 1].g, marks: all.map(e => e.s) };
    }
  }
  return { Body, Learner, score, bones, DT };
})();
if (typeof module !== 'undefined') module.exports = RUN;

/* In the worker: learn, and send every better runner back */
if (typeof importScripts === 'function') {
  let turn = 0;
  onmessage = ({ data: world }) => {
    const mine = ++turn, l = new RUN.Learner(world);
    const go = () => {
      if (mine !== turn) return;
      const r = l.next(); postMessage({ id: world.id, tries: l.tries, gene: r.better ? l.best : null, plain: l.round === 1 ? r.first : null, marks: r.marks, done: l.round >= 90 });
      if (l.round < 90) setTimeout(go, l.round < 12 ? 350 : 120);
    };
    go();
  };
}

/* On the page: show the machine, its earlier attempts and the learning */
if (typeof document !== 'undefined') (() => {
  const cv = $('race'), c = cv.getContext('2d'), said = $('race-read'), far = $('race-far'), T = Math.PI * 2;
  const worlds = { earth: { gravity: 9.8, legs: 1 }, moon: { gravity: 1.62, legs: 1 }, legs: { gravity: 9.8, legs: 1.35 } };
  let world = worlds.earth, id = 0, worker, found = [], rounds = [], tries = 0, done = false, lanes = [], most = 0, clock = 0, cam = 0, on = false, last = 0, once = !calm, wait = 0, loop = false;
  // the first, one in between, and the newest
  const pick = () => { const n = found.length - 1; return n < 0 ? [] : [...new Set([0, Math.round(n * .4), n])].map(i => found[i]); };
  const race = () => { lanes = pick().map(f => ({ body: new RUN.Body(f.gene, world), tries: f.tries, far: 0, over: 0 })); clock = 0; wait = 0; cam = 0; };
  const learn = name => {
    world = worlds[name]; found = []; rounds = []; lanes = []; tries = 0; most = 0; done = false; far.textContent = 'Learning'; said.textContent = 'Making the first attempts.';
    for (const b of document.querySelectorAll('[data-world]')) b.setAttribute('aria-pressed', b.dataset.world === name);
    worker ??= Object.assign(new Worker('run.js'), { onmessage: hear }); worker.postMessage({ ...world, id: ++id });
  };
  const tell = () => { said.textContent = `${tries.toLocaleString('en')} attempts${done ? ', and it has finished learning.' : ' so far, and still learning.'}${most > .5 ? ` Furthest run yet: ${most.toFixed(1)} metres.` : ''}`; };
  const hear = ({ data: d }) => {
    if (d.id !== id) return; tries = d.tries; done = d.done; rounds.push(d.marks);
    if (d.plain) found.push({ gene: d.plain, tries: 1 }); if (d.gene) found.push({ gene: d.gene, tries: d.tries });
    tell();
    if (!lanes.length) race(); if (!on || calm) frame();
  };
  // The drawing is a test bench: one machine with visible motors, its earlier selves as thin outlines, and the learning itself on top
  const line = (p, a, b) => { c.beginPath(); c.moveTo(p[2 * a], p[2 * a + 1]); c.lineTo(p[2 * b], p[2 * b + 1]); c.stroke(); };
  const dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); };
  const outline = (b, col) => { c.strokeStyle = col; c.lineWidth = .018; c.lineCap = 'round'; for (const [a, e] of RUN.bones) line(b.p, a, e); };
  const machine = (b, down) => {
    const p = b.p, hot = down ? '#a3a9b3' : '#ff5a1f'; c.lineCap = 'round'; c.lineJoin = 'round';
    const leg = (path, near) => {
      for (let i = 1; i < path.length; i++) { c.strokeStyle = near ? '#d7dade' : '#4d535d'; c.lineWidth = .085 - i * .014; line(p, path[i - 1], path[i]); if (near) { c.strokeStyle = '#0b0d10'; c.lineWidth = .014; line(p, path[i - 1], path[i]); } }
      const f = path[path.length - 1]; c.fillStyle = near ? '#eceae4' : '#4d535d'; dot(p[2 * f], p[2 * f + 1] + .02, .042);
    };
    // the body: two plates that hinge in the middle, as the simulation does, with a sensor on a boom
    const plate = (a, e, n, col) => { const x = p[2 * e] - p[2 * a], y = p[2 * e + 1] - p[2 * a + 1], l = Math.hypot(x, y) || 1, ux = x / l, uy = y / l; c.fillStyle = c.strokeStyle = col; c.lineWidth = .06; c.beginPath(); [[-.06, -n], [l + .02, -n], [l + .02, n], [-.06, n]].forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](p[2 * a] + ux * u - uy * v, p[2 * a + 1] + uy * u + ux * v)); c.closePath(); c.fill(); c.stroke(); };
    leg([2, 4, 5, 6]); leg([0, 10, 11]);
    c.strokeStyle = '#8a909c'; c.lineWidth = .04; line(p, 0, 3); plate(2, 1, .075, '#a9aeb7'); plate(0, 1, .075, '#c6cad0');
    c.fillStyle = '#eceae4'; dot(p[6], p[7], .085); c.fillStyle = hot; dot(p[6] + .03, p[7] + .01, .035);
    leg([2, 7, 8, 9], true); leg([0, 12, 13], true);
    // motors: the orange arc shows the angle each one is asking for right now
    const ask = b.ask();
    [[2, 3], [7, 4], [0, 8], [12, 9]].forEach(([i, j]) => { const x = p[2 * i], y = p[2 * i + 1]; c.fillStyle = '#20252d'; dot(x, y, .085); c.strokeStyle = '#eceae4'; c.lineWidth = .016; c.beginPath(); c.arc(x, y, .085, 0, T); c.stroke(); c.strokeStyle = hot; c.lineWidth = .036; c.beginPath(); c.arc(x, y, .052, -Math.PI / 2, -Math.PI / 2 + ask[j]); c.stroke(); });
  };
  const frame = () => {
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * d), H = Math.round(cv.clientHeight * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const small = cv.clientWidth < 700, pad = (small ? 18 : 40) * d, size = (small ? 12 : 14) * d, count = lanes.length, lead = lanes[count - 1];
    const u = Math.min(H * .5 / (2 * Math.max(1, world.legs * .92)), W / (small ? 3 : 6)), base = H - 44 * d, left = W * (small ? .45 : .5), X = x => left + (x - cam) * u;
    const say = (t, x, y, col = '#a3a9b3', side = 'left', heavy = 500) => { c.font = `${heavy} ${size}px Archivo, Arial, sans-serif`; c.textAlign = side; c.fillStyle = col; c.fillText(t, x, y); };
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#101318'; c.fillRect(0, 0, W, H);
    // measured ground: a line every half metre, numbers every metre
    c.lineWidth = d;
    for (let m = Math.floor((cam - left / u) * 2); m < (cam + (W - left) / u) * 2; m++) { c.strokeStyle = m % 2 ? '#181c23' : '#222831'; c.beginPath(); c.moveTo(X(m / 2), H * .44); c.lineTo(X(m / 2), base); c.stroke(); if (m >= 0 && m % 2 === 0) say(`${m / 2} m`, X(m / 2), base + 28 * d, '#a3a9b3', 'center'); }
    for (let y = base - u / 2; y > H * .44; y -= u / 2) { c.strokeStyle = '#181c23'; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = '#eceae4'; c.fillRect(0, base, W, 2 * d);
    // every attempt is one dot, a column for each round, higher is better
    const top = pad + size * 1.9, foot = H * .4, wide = small ? W - 2 * pad : W * .56 - pad;
    say('Every attempt so far, better ones higher', pad, pad + size * .6, '#eceae4');
    let lo = 0, hi = 4; for (const r of rounds) for (const s of r) if (s > hi) hi = s;
    const py = s => foot - (Math.max(lo, Math.min(hi, s + 1)) - lo) / (hi + 1 - lo) * (foot - top), px = i => pad + (i + .5) / 90 * wide;
    c.strokeStyle = '#3a414c'; c.lineWidth = d; c.beginPath(); c.moveTo(pad, foot + 5 * d); c.lineTo(pad + wide, foot + 5 * d); c.stroke();
    const r0 = (small ? 1 : 1.6) * d; c.fillStyle = 'rgb(163 169 179 / .5)';
    rounds.forEach((r, i) => { for (const s of r) c.fillRect(px(i) - r0, py(s) - r0, 2 * r0, 2 * r0); });
    c.strokeStyle = '#ff5a1f'; c.lineWidth = 2.5 * d; c.lineJoin = 'round'; c.beginPath(); rounds.forEach((r, i) => c[i ? 'lineTo' : 'moveTo'](px(i), py(r[0]))); c.stroke();
    // the whole of what it knows: 21 numbers
    if (!small && lead) {
      const x0 = W * .64, w = W - pad - x0, mid = (top + foot) / 2, s = w / 21, g = lead.body.g;
      say('All it has learned: these 21 numbers', x0, pad + size * .6, '#eceae4'); c.fillStyle = '#3a414c'; c.fillRect(x0, mid, w, d);
      g.forEach((v, i) => { const h = Math.max(-1, Math.min(1, v / 2)) * (foot - top) / 2; c.fillStyle = '#eceae4'; c.fillRect(x0 + s * (i + .2), h > 0 ? mid - h : mid, s * .6, Math.max(d, Math.abs(h))); });
    }
    lanes.forEach((r, i) => {
      const b = r.body, now = i === count - 1; c.save(); c.translate(X(0), base); c.scale(u, -u); now ? machine(b, b.down) : outline(b, i ? '#8a909c' : '#646b77'); c.restore();
    });
    if (lead) { const lx = Math.max(pad + 70 * d, Math.min(W - pad - 70 * d, X(lead.body.x))), y = H * .44 + size * 1.6; say(lead.body.down ? `Attempt ${lead.tries.toLocaleString('en')}: test stopped at ${Math.max(0, lead.body.x - .5).toFixed(1)} m` : `Attempt ${lead.tries.toLocaleString('en')}`, small ? W / 2 : lx, y, lead.body.down ? '#eceae4' : '#ff5a1f', 'center', 650); }
  };
  const tick = t => {
    if (!on) { loop = false; return; } requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (still() || !once || !lanes.length) return frame();
    clock += dt; const lead = lanes[lanes.length - 1];
    for (const r of lanes) { let n = Math.min(12, Math.floor((clock - r.body.t) / RUN.DT)); if (r.body.down && r.over > .5) continue; while (n-- > 0) r.body.step(); if (r.body.down) r.over += dt; }
    const x = lead.body.x; cam += (x - cam) * Math.min(1, dt * 5);
    const run = Math.max(0, x - .5); if (run > most) most = run; far.textContent = `${run.toFixed(1)} metres`; frame();
    if (clock > 10 || lead.body.down) wait += dt; if (wait > 1.1) { tell(); if (calm) once = false; race(); }
  };
  document.querySelectorAll('[data-world]').forEach(b => b.onclick = () => { learn(b.dataset.world); });
  $('race-again').onclick = () => { once = true; if (still()) flip(); race(); };
  watch(cv, v => { if (v && !worker) learn('earth'); on = v; if (v && !loop) { loop = true; last = performance.now(); requestAnimationFrame(tick); } });
})();
