'use strict';
// Run: an animal that was never taught to run. This file is both the page's drawing and, in a worker, the learning.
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
      this.round++; this.tries += size; const better = all[0].s > this.top; if (better) { this.top = all[0].s; this.best = all[0].g; } return { better, first: all[size >> 1].g };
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
      const r = l.next(); postMessage({ id: world.id, tries: l.tries, gene: r.better ? l.best : null, plain: l.round === 1 ? r.first : null, done: l.round >= 90 });
      if (l.round < 90) setTimeout(go, l.round < 12 ? 350 : 120);
    };
    go();
  };
}

/* On the page: race the runners it has found so far */
if (typeof document !== 'undefined') (() => {
  const cv = $('race'), c = cv.getContext('2d'), said = $('race-read'), far = $('race-far'), T = Math.PI * 2;
  const worlds = { earth: { gravity: 9.8, legs: 1 }, moon: { gravity: 1.62, legs: 1 }, legs: { gravity: 9.8, legs: 1.35 } };
  let world = worlds.earth, id = 0, worker, found = [], tries = 0, done = false, lanes = [], most = 0, clock = 0, cam = 0, on = false, last = 0, once = !calm, wait = 0, dust = [], loop = false;
  // the first, one in between, and the newest
  const pick = () => { const n = found.length - 1; return n < 0 ? [] : [...new Set([0, Math.round(n * .4), n])].map(i => found[i]); };
  const race = () => { lanes = pick().map(f => ({ body: new RUN.Body(f.gene, world), tries: f.tries, far: 0, over: 0 })); clock = 0; wait = 0; cam = 0; dust = []; };
  const learn = name => {
    world = worlds[name]; found = []; lanes = []; tries = 0; most = 0; done = false; far.textContent = 'Learning'; said.textContent = 'Making the first attempts.';
    for (const b of document.querySelectorAll('[data-world]')) b.setAttribute('aria-pressed', b.dataset.world === name);
    worker ??= Object.assign(new Worker('run.js'), { onmessage: hear }); worker.postMessage({ ...world, id: ++id });
  };
  const tell = () => { said.textContent = `${tries.toLocaleString('en')} attempts${done ? ', and it has finished learning.' : ' so far, and still learning.'}${most > .5 ? ` Furthest run yet: ${most.toFixed(1)} metres.` : ''}`; };
  const hear = ({ data: d }) => {
    if (d.id !== id) return; tries = d.tries; done = d.done;
    if (d.plain) found.push({ gene: d.plain, tries: 1 }); if (d.gene) found.push({ gene: d.gene, tries: d.tries });
    tell();
    if (!lanes.length) race(); if (!on || calm) frame();
  };
  const limb = (p, a, b, r, s) => { const x = p[2 * a], y = p[2 * a + 1], X = p[2 * b], Y = p[2 * b + 1], t = Math.atan2(Y - y, X - x), k = Math.PI / 2; c.beginPath(); c.arc(x, y, r, t + k, t - k); c.arc(X, Y, s, t - k, t + k); c.closePath(); c.fill(); };
  const smooth = q => { c.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z = m(q[q.length - 1], q[0]); c.moveTo(z[0], z[1]); q.forEach((a, i) => { const e = m(a, q[(i + 1) % q.length]); c.quadraticCurveTo(a[0], a[1], e[0], e[1]); }); c.closePath(); c.fill(); };
  const animal = (b, coat, shade, eye) => {
    const p = b.p, ax = p[0], ay = p[1], hx = p[4], hy = p[5], l = Math.hypot(ax - hx, ay - hy), ux = (ax - hx) / l, uy = (ay - hy) / l, at = (x, y, u, n) => [x + ux * u - uy * n, y + uy * u + ux * n];
    const leg = (h, f) => { limb(p, 2, h, .15, .08); limb(p, h, h + 1, .08, .043); limb(p, h + 1, h + 2, .043, .036); paw(h + 2); limb(p, 0, f, .115, .062); limb(p, f, f + 1, .06, .036); paw(f + 1); };
    const paw = i => { c.beginPath(); c.ellipse(p[2 * i] + .035, p[2 * i + 1] + .03, .075, .034, 0, 0, T); c.fill(); };
    // tail, streaming behind
    const s = Math.sin(b.t * 9) * .1, t0 = at(hx, hy, -.12, .05), t1 = at(hx, hy, -.45, .1 + s), t2 = at(hx, hy, -.75, -.12 - s), t3 = at(hx, hy, -1.02, .06 - s * 1.6);
    c.strokeStyle = shade; c.lineCap = 'round'; c.lineWidth = .065; c.beginPath(); c.moveTo(...t0); c.bezierCurveTo(...t1, ...t2, ...t3); c.stroke();
    c.fillStyle = shade; leg(4, 10);
    c.fillStyle = coat; const m = [p[2], p[3]], k = [p[6], p[7]], g = Math.atan2(k[1] - ay, k[0] - ax);
    smooth([at(hx, hy, -.2, .02), at(hx, hy, -.1, .15), [m[0], m[1] + .05], at(ax, ay, -.02, .17), [ax + (k[0] - ax) * .55 - .05, ay + (k[1] - ay) * .55 + .13], [k[0] - .02, k[1] + .12], [k[0] + .1, k[1] - .03], [ax + (k[0] - ax) * .6 + .07, ay + (k[1] - ay) * .6 - .1], at(ax, ay, .16, -.1), at(ax, ay, -.02, -.24), at(hx, hy, .4, -.17), at(hx, hy, .12, -.12), at(hx, hy, -.1, -.16)]);
    leg(7, 12);
    // head, muzzle, ear, eye
    const a = Math.max(-.5, Math.min(.35, g * .6 - .45)), h = (u, n) => [k[0] + Math.cos(a) * u - Math.sin(a) * n, k[1] + Math.sin(a) * u + Math.cos(a) * n];
    smooth([h(-.13, .04), h(-.04, .14), h(.1, .1), h(.24, .02), h(.25, -.06), h(.08, -.1), h(-.1, -.08)]); smooth([h(-.1, .08), h(-.13, .2), h(-.05, .19), h(-.01, .09)]);
    c.fillStyle = eye; c.beginPath(); c.arc(...h(.07, .045), .017, 0, T); c.fill();
  };
  const frame = () => {
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * d), H = Math.round(cv.clientHeight * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const moon = world === worlds.moon, small = cv.clientWidth < 700, u = Math.min(H / 3.6, W / (small ? 3.2 : 6)), base = H * .87, sky = c.createLinearGradient(0, 0, 0, H * .62);
    if (moon) { sky.addColorStop(0, '#05060a'); sky.addColorStop(1, '#151a24'); } else { sky.addColorStop(0, '#0b0d10'); sky.addColorStop(.6, '#33202a'); sky.addColorStop(1, '#a8431f'); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    if (moon) { c.fillStyle = '#eceae4'; for (let i = 0; i < 90; i++) c.fillRect((i * 7919 % 997) / 997 * W, (i * 6101 % 991) / 991 * H * .55, d * (1 + i % 2), d * (1 + i % 2)); c.beginPath(); c.fillStyle = '#5a8fc4'; c.arc(W * .8, H * .2, H * .06, 0, T); c.fill(); }
    // hills that slide past, the far ones slower
    [[.12, .15, moon ? '#1d222c' : '#4c2426'], [.3, .09, moon ? '#272d38' : '#2a191d']].forEach(([v, up, col], n) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 6 * d) { const s = x / u + cam * v; c.lineTo(x, H * .56 - H * up * (.5 + .3 * Math.sin(s * 1.1 + n * 2) + .2 * Math.sin(s * 2.7 + n))); } c.lineTo(W, H); c.fill(); });
    c.fillStyle = moon ? '#31353d' : '#14171c'; c.fillRect(0, H * .55, W, H);
    const count = lanes.length, place = i => { const k = count < 2 ? 1 : i / (count - 1), z = .4 + .6 * k; return { y: H * .58 + (base - H * .58) * k, z: u * z }; };
    const left = W * (small ? .42 : .5);
    c.textAlign = 'center';
    lanes.forEach((r, i) => {
      const { y, z } = place(i), now = i === count - 1, X = x => left + (x - cam) * z;
      c.strokeStyle = moon ? '#4a505c' : '#2b3038'; c.lineWidth = d; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
      c.font = `600 ${Math.round((small ? 10 : 12) * d)}px Archivo, Arial, sans-serif`; c.fillStyle = '#a3a9b3';
      for (let m = Math.floor(cam - left / z); m < cam + (W - left) / z; m++) if (m >= 0) { c.fillRect(X(m), y, d, (m % 5 ? 5 : 11) * d); if (now && m % 5 === 0) c.fillText(m + ' m', X(m), y + 26 * d); }
      const b = r.body; c.fillStyle = 'rgb(0 0 0 / .35)'; c.beginPath(); c.ellipse(X(b.x), y + 2 * d, z * .8, z * .06, 0, 0, T); c.fill();
      if (now) for (const e of dust) { c.fillStyle = `rgb(236 234 228 / ${Math.max(0, .35 - e.t * .7)})`; c.beginPath(); c.arc(X(e.x), y - e.y * z, z * (.02 + e.t * .09), 0, T); c.fill(); }
      c.save(); c.translate(X(0), y); c.scale(z, -z); const tone = ['#5b616c', '#8a909c'][i] || '#a3a9b3'; now ? animal(b, '#ff5a1f', '#a83a12', '#0b0d10') : animal(b, tone, '#3f444d', '#0b0d10'); c.restore();
      const lx = X(b.x); if (lx > -40 * d && lx < W + 40 * d) { c.fillStyle = now ? '#ff5a1f' : '#eceae4'; c.fillText(r.tries === 1 ? 'an early try' : `after ${r.tries.toLocaleString('en')} tries`, Math.max(50 * d, Math.min(W - 50 * d, lx)), y - z * 1.62 * Math.max(1, world.legs * .92)); }
    });
  };
  const tick = t => {
    if (!on) { loop = false; return; } requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (still() || !once || !lanes.length) return frame();
    clock += dt; const lead = lanes[lanes.length - 1];
    for (const r of lanes) { let n = Math.min(12, Math.floor((clock - r.body.t) / RUN.DT)); if (r.body.down && r.over > .5) continue; while (n-- > 0) { const was = r.body.touch.slice(); r.body.step(); if (r === lead) for (const i of [6, 9, 11, 13]) if (r.body.touch[i] && !was[i]) dust.push({ x: r.body.p[2 * i], y: .02, t: 0 }); } if (r.body.down) r.over += dt; }
    dust = dust.filter(e => (e.t += dt, e.y += dt * .25, e.t < .5)); const x = lead.body.x; cam += (x - cam) * Math.min(1, dt * 5);
    const run = Math.max(0, x - .5); if (run > most) most = run; far.textContent = `${run.toFixed(1)} metres`; frame();
    if (clock > 10 || lead.body.down) wait += dt; if (wait > 1.1) { tell(); if (calm) once = false; race(); }
  };
  document.querySelectorAll('[data-world]').forEach(b => b.onclick = () => { learn(b.dataset.world); });
  $('race-again').onclick = () => { once = true; if (still()) flip(); race(); };
  watch(cv, v => { if (v && !worker) learn('earth'); on = v; if (v && !loop) { loop = true; last = performance.now(); requestAnimationFrame(tick); } });
})();
