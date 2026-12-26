/* Creative XR Labs: the three instruments. Written from scratch, no libraries.
   Runs in a Web Worker in the visitor's browser; also loads in Node for tests. */
'use strict';

// Repeatable random numbers
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 1831565813) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small neural network: ReLU layers, Adam, softmax or sigmoid output
class Net {
  constructor(sizes, out, rand, lr) {
    this.sizes = sizes; this.out = out; this.lr = lr; this.t = 0;
    this.layers = [];
    for (let l = 0; l < sizes.length - 1; l++) {
      const n = sizes[l], m = sizes[l + 1], W = new Float32Array(n * m);
      const s = Math.sqrt(6 / n);
      for (let i = 0; i < W.length; i++) W[i] = (rand() * 2 - 1) * s * (l === sizes.length - 2 ? 0.3 : 1);
      const F = k => new Float32Array(k);
      this.layers.push({ n, m, W, b: F(m), gW: F(n * m), gb: F(m), mW: F(n * m), vW: F(n * m), mb: F(m), vb: F(m) });
    }
    this.acts = sizes.map(k => new Float32Array(k));
    this.errs = sizes.map(k => new Float32Array(k));
  }
  forward(x) {
    this.acts[0].set(x);
    const last = this.layers.length - 1;
    for (let l = 0; l <= last; l++) {
      const { n, m, W, b } = this.layers[l], a = this.acts[l], z = this.acts[l + 1];
      for (let j = 0, k = 0; j < m; j++) {
        let s = b[j];
        for (let i = 0; i < n; i++, k++) s += W[k] * a[i];
        z[j] = l < last ? (s > 0 ? s : 0) : s;
      }
    }
    const y = this.acts[last + 1];
    if (this.out === 'softmax') {
      let mx = -Infinity, sum = 0;
      for (const v of y) if (v > mx) mx = v;
      for (let j = 0; j < y.length; j++) sum += (y[j] = Math.exp(y[j] - mx));
      for (let j = 0; j < y.length; j++) y[j] /= sum;
    } else for (let j = 0; j < y.length; j++) y[j] = 1 / (1 + Math.exp(-y[j]));
    return y;
  }
  backward(target) {
    const L = this.layers.length, y = this.acts[L], e = this.errs[L];
    for (let j = 0; j < y.length; j++) e[j] = y[j] - target[j];
    for (let l = L - 1; l >= 0; l--) {
      const { n, m, W, gW, gb } = this.layers[l], a = this.acts[l], d = this.errs[l + 1], p = this.errs[l];
      p.fill(0);
      for (let j = 0; j < m; j++) {
        const dj = d[j];
        if (dj === 0) continue;
        gb[j] += dj;
        const o = j * n;
        for (let i = 0; i < n; i++) { gW[o + i] += dj * a[i]; p[i] += dj * W[o + i]; }
      }
      if (l) for (let i = 0; i < n; i++) if (a[i] <= 0) p[i] = 0;
    }
  }
  step(batch) {
    this.t++;
    const b1 = 0.9, b2 = 0.99, rate = this.lr * Math.sqrt(1 - b2 ** this.t) / (1 - b1 ** this.t);
    const upd = (P, G, M, V) => {
      for (let i = 0; i < P.length; i++) {
        const g = G[i] / batch;
        M[i] = b1 * M[i] + (1 - b1) * g;
        V[i] = b2 * V[i] + (1 - b2) * g * g;
        P[i] -= rate * M[i] / (Math.sqrt(V[i]) + 1e-8);
        G[i] = 0;
      }
    };
    for (const l of this.layers) { upd(l.W, l.gW, l.mW, l.vW); upd(l.b, l.gb, l.mb, l.vb); }
  }
  get size() { return this.layers.reduce((s, l) => s + l.W.length + l.b.length, 0); }
}

/* 1. SKETCH: learns shapes it draws for itself */
const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'spiral', 'lightning', 'infinity'];
const GRID = 20;

function outline(kind, rand) {
  const p = [], T = Math.PI * 2;
  const corners = (pts, closed) => {
    const q = closed ? [...pts, pts[0]] : pts;
    for (let i = 0; i < q.length - 1; i++)
      for (let k = 0; k < 12; k++) p.push([q[i][0] + (q[i + 1][0] - q[i][0]) * k / 12, q[i][1] + (q[i + 1][1] - q[i][1]) * k / 12]);
    p.push(q[q.length - 1]);
  };
  const ring = (n, r, off) => Array.from({ length: n }, (_, i) => {
    const a = off + i * T / n, R = r(i);
    return [Math.cos(a) * R, Math.sin(a) * R];
  });
  const curve = (n, f) => { for (let i = 0; i <= n; i++) p.push(f(i / n)); };
  if (kind === 0) curve(48, t => [Math.cos(t * T), Math.sin(t * T)]);
  if (kind === 1) corners([[-1, -1], [1, -1], [1, 1], [-1, 1]], true);
  if (kind === 2) corners([[(rand() - 0.5) * 0.8, -1], [1, 0.8], [-1, 0.8]], true);
  if (kind === 3) {
    if (rand() < 0.5) corners(ring(10, i => (i % 2 ? 0.38 + rand() * 0.14 : 1), -T / 4), true);
    else { const v = ring(5, () => 1, -T / 4); corners([v[0], v[2], v[4], v[1], v[3]], true); }
  }
  if (kind === 4) curve(56, t => {
    const a = t * T, s = Math.sin(a);
    return [s * s * s, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
  });
  if (kind === 5) {
    const turns = 2 + rand() * 1.8, d = rand() < 0.5 ? 1 : -1, o = rand() * T;
    curve(90, t => { const a = o + d * t * turns * T; return [Math.cos(a) * (0.06 + t), Math.sin(a) * (0.06 + t)]; });
  }
  if (kind === 6) {
    if (rand() < 0.5) corners([[0.35, -1], [-0.45, 0.1], [0.4, -0.05], [-0.3, 1]], false);
    else corners([[0.2, -1], [-0.5, 0.15], [-0.05, 0.15], [-0.25, 1], [0.5, -0.2], [0.05, -0.2], [0.45, -1]], true);
  }
  if (kind === 7) curve(64, t => { const a = t * T + T / 4, k = 1 + Math.sin(a) ** 2 * 0.6; return [Math.cos(a) * 1.2 / k, Math.sin(a) * Math.cos(a) * 1.3 / k]; });
  return p;
}

// Makes a clean outline look drawn by a person in a hurry
function handDraw(kind, rand) {
  let p = outline(kind, rand);
  const n = p.length, closed = kind !== 5 && !(kind === 6 && n < 40);
  if (closed) {
    const s = Math.floor(rand() * n), len = Math.floor(n * (0.92 + rand() * 0.13));
    const q = p; p = Array.from({ length: len }, (_, i) => q[(s + i) % n]);
  }
  const a = (rand() - 0.5) * 0.6, c = Math.cos(a), s = Math.sin(a);
  const sx = 0.75 + rand() * 0.5, sy = 0.75 + rand() * 0.5, sh = (rand() - 0.5) * 0.35;
  const w = Array.from({ length: 4 }, () => [(rand() - 0.5) * 0.16, 1 + rand() * 4, rand() * 6.3]);
  return p.map(([x, y], i) => {
    const t = i / p.length * 6.283;
    x += w[0][0] * Math.sin(t * w[0][1] + w[0][2]) + w[1][0] * Math.sin(t * w[1][1] * 2 + w[1][2]) * 0.6;
    y += w[2][0] * Math.sin(t * w[2][1] + w[2][2]) + w[3][0] * Math.sin(t * w[3][1] * 2 + w[3][2]) * 0.6;
    x = x * sx + y * sh; y *= sy;
    return [x * c - y * s, x * s + y * c];
  });
}

// Strokes to a small grid of ink, whatever size or place they were drawn at
function rasterise(strokes) {
  const g = new Float32Array(GRID * GRID);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = (GRID - 4) / Math.max(x1 - x0, y1 - y0, 1e-6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, h = (GRID - 1) / 2;
  const dot = (x, y) => {
    for (let j = Math.max(0, Math.floor(y - 1)); j <= Math.min(GRID - 1, Math.ceil(y + 1)); j++)
      for (let i = Math.max(0, Math.floor(x - 1)); i <= Math.min(GRID - 1, Math.ceil(x + 1)); i++) {
        const v = 1.25 - Math.hypot(i - x, j - y), q = j * GRID + i;
        if (v > g[q]) g[q] = Math.min(1, v);
      }
  };
  for (const s of strokes) for (let i = 0; i < s.length; i++) {
    const ax = (s[i][0] - cx) * k + h, ay = (s[i][1] - cy) * k + h;
    dot(ax, ay);
    if (i) {
      const bx = (s[i - 1][0] - cx) * k + h, by = (s[i - 1][1] - cy) * k + h, m = Math.ceil(Math.hypot(ax - bx, ay - by) * 2);
      for (let q = 1; q < m; q++) dot(bx + (ax - bx) * q / m, by + (ay - by) * q / m);
    }
  }
  return g;
}

class Sketch {
  constructor(seed) { this.r = rng(seed); this.net = new Net([GRID * GRID, 64, SHAPES.length], 'softmax', this.r, 0.003); this.seen = 0; }
  sample() { const k = Math.floor(this.r() * SHAPES.length); return [rasterise([handDraw(k, this.r)]), k]; }
  train(batches) {
    const y = new Float32Array(SHAPES.length);
    for (let b = 0; b < batches; b++) {
      for (let i = 0; i < 24; i++) { const [x, k] = this.sample(); y.fill(0); y[k] = 1; this.net.forward(x); this.net.backward(y); }
      this.net.step(24); this.seen += 24;
    }
    if (this.seen > 6000) this.net.lr = 0.001;
  }
  test(n) {
    let ok = 0;
    for (let i = 0; i < n; i++) { const [x, k] = this.sample(), y = this.net.forward(x); if (y.indexOf(Math.max(...y)) === k) ok++; }
    return ok / n;
  }
  read(strokes) { return Array.from(this.net.forward(rasterise(strokes))); }
}

/* 2. FORM: topology optimisation (SIMP) with a matrix-free finite element solver */
// Stiffness of one square of sheet material, by 2 x 2 Gauss integration
const KE = (() => {
  const v = 0.3, K = new Float64Array(64), g = 0.5 / Math.sqrt(3);
  const sx = [-1, 1, 1, -1], sy = [-1, -1, 1, 1];
  for (const x of [-g, g]) for (const y of [-g, g]) {
    const dx = sx.map((s, i) => s * (0.5 + sy[i] * y)), dy = sy.map((s, i) => s * (0.5 + sx[i] * x));
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const w = 0.25 / (1 - v * v), h = (1 - v) / 2, o = 16 * a + 2 * b;
      K[o] += w * (dx[a] * dx[b] + h * dy[a] * dy[b]);
      K[o + 1] += w * (v * dx[a] * dy[b] + h * dy[a] * dx[b]);
      K[o + 8] += w * (v * dy[a] * dx[b] + h * dx[a] * dy[b]);
      K[o + 9] += w * (dy[a] * dy[b] + h * dx[a] * dx[b]);
    }
  }
  return K;
})();

// How heavy the road is beside the load you move, which counts as 1
const ROAD = 4;
class Form {
  constructor(nx, ny, volume) {
    Object.assign(this, { nx, ny, volume });
    this.N = 2 * (nx + 1) * (ny + 1);
    const n = nx * ny;
    this.x = new Float64Array(n); this.dc = new Float64Array(n);
    this.edof = new Int32Array(n * 8);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = 2 * ((ny + 1) * i + j), b = a + 2 * (ny + 1);
      this.edof.set([a, a + 1, b, b + 1, b + 2, b + 3, a + 2, a + 3], (i * ny + j) * 8);
    }
    this.set('bridge', 0.5, 0.6);
  }
  set(kind, lx, ly) {
    const { nx, ny, N } = this, node = (i, j) => (ny + 1) * i + j, bridge = kind === 'bridge';
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    this.kind = kind; this.free = new Uint8Array(N).fill(1); this.f = new Float64Array(N);
    const hold = k => { this.free[2 * k] = 0; this.free[2 * k + 1] = 0; };
    if (bridge) for (let i = 0; i < 3; i++) { hold(node(i, ny)); hold(node(nx - i, ny)); }
    else for (let j = 0; j <= ny; j++) hold(node(0, j));
    const li = Math.round(clamp(lx, bridge ? 0.08 : 0.35, bridge ? 0.92 : 1) * nx), lj = Math.round(clamp(ly, 0, bridge ? 0.8 : 1) * ny);
    this.load = [li / nx, lj / ny];
    this.f[2 * node(li, lj) + 1] = 1;
    // A bridge also carries its road: a solid strip that weighs on it along its whole length
    this.road = new Uint8Array(nx * ny);
    if (bridge) for (let i = 0; i <= nx; i++) { this.f[2 * node(i, lj) + 1] += ROAD / (nx + 1); if (i < nx) this.road[i * ny + lj] = 1; }
    this.reset();
  }
  reset() { this.x.fill(this.volume); this.u = new Float64Array(this.N); this.iter = 0; this.base = 0; this.gain = 1; this.change = 1; }
  mul(p, out) {
    out.fill(0);
    const { edof, E, free } = this, q = new Float64Array(8);
    for (let e = 0; e < E.length; e++) {
      const o = e * 8, s = E[e];
      for (let a = 0; a < 8; a++) q[a] = p[edof[o + a]];
      for (let a = 0; a < 8; a++) {
        const r = a * 8;
        out[edof[o + a]] += s * (KE[r] * q[0] + KE[r + 1] * q[1] + KE[r + 2] * q[2] + KE[r + 3] * q[3] + KE[r + 4] * q[4] + KE[r + 5] * q[5] + KE[r + 6] * q[6] + KE[r + 7] * q[7]);
      }
    }
    for (let i = 0; i < out.length; i++) if (!free[i]) out[i] = 0;
  }
  solve() {
    const { N, u, f, free, edof } = this, F = () => new Float64Array(N);
    this.E = this.x.map(v => 1e-4 + v * v * v * (1 - 1e-4));
    const D = F(), r = F(), z = F(), p = F(), Ap = F();
    for (let e = 0; e < this.E.length; e++) for (let a = 0; a < 8; a++) D[edof[e * 8 + a]] += this.E[e] * KE[0];
    this.mul(u, Ap);
    let rz = 0, k = 0;
    for (let i = 0; i < N; i++) { r[i] = free[i] ? f[i] - Ap[i] : 0; z[i] = r[i] / D[i]; p[i] = z[i]; rz += r[i] * z[i]; }
    for (; k < 1500; k++) {
      this.mul(p, Ap);
      let pAp = 0; for (let i = 0; i < N; i++) pAp += p[i] * Ap[i];
      if (!(pAp > 0)) break;
      const al = rz / pAp; let rn = 0, nz = 0;
      for (let i = 0; i < N; i++) { u[i] += al * p[i]; r[i] -= al * Ap[i]; rn += r[i] * r[i]; z[i] = r[i] / D[i]; nz += r[i] * z[i]; }
      if (rn < 1e-7) break;
      const be = nz / rz; rz = nz;
      for (let i = 0; i < N; i++) p[i] = z[i] + be * p[i];
    }
    this.cg = k;
  }
  step() {
    const { nx, ny, x, dc, u, edof } = this, q = new Float64Array(8);
    this.solve();
    let c = 0;
    for (let e = 0; e < x.length; e++) {
      for (let a = 0; a < 8; a++) q[a] = u[edof[e * 8 + a]];
      let s = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) s += q[a] * KE[a * 8 + b] * q[b];
      c += this.E[e] * s; dc[e] = 3 * x[e] * x[e] * s;
    }
    // Compare with a plain sheet of the same weight, whose stiffness is proportional to its thickness
    if (!this.base) this.base = c * this.volume ** 2;
    this.gain = this.base / c;
    const d2 = new Float64Array(x.length), nw = new Float64Array(x.length);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      let s = 0, w = 0;
      for (let a = Math.max(0, i - 1); a <= Math.min(nx - 1, i + 1); a++) for (let b = Math.max(0, j - 1); b <= Math.min(ny - 1, j + 1); b++) {
        const h = 1.5 - Math.hypot(a - i, b - j), e = a * ny + b;
        if (h > 0) { w += h; s += h * x[e] * dc[e]; }
      }
      d2[i * ny + j] = s / (w * Math.max(1e-3, x[i * ny + j]));
    }
    let lo = 0, hi = 1e9; const want = this.volume * x.length;
    while ((hi - lo) / (hi + lo) > 1e-4) {
      const mid = (lo + hi) / 2; let v = 0;
      for (let e = 0; e < x.length; e++) v += (nw[e] = this.road[e] ? 1 : Math.max(0.001, x[e] - 0.2, Math.min(1, x[e] + 0.2, x[e] * Math.sqrt(d2[e] / mid))));
      if (v > want) lo = mid; else hi = mid;
    }
    this.change = 0;
    for (let e = 0; e < x.length; e++) { this.change = Math.max(this.change, Math.abs(nw[e] - x[e])); x[e] = nw[e]; }
    this.iter++;
    return c;
  }
}

/* 3. MEMORY: a coordinate network learns one picture (the idea behind neural radiance fields) */
class Memory {
  constructor(size, seed) {
    this.S = size; this.r = rng(seed); this.K = 40;
    const g = () => Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(6.2832 * this.r());
    const B = Array.from({ length: this.K }, (_, i) => { const s = i < 12 ? 1.5 : 6; return [g() * s, g() * s]; });
    const n = size * size, D = this.K * 2;
    this.feat = new Float32Array(n * D);
    for (let q = 0; q < n; q++) {
      const x = (q % size) / size, y = Math.floor(q / size) / size;
      B.forEach(([a, b], k) => { const t = 6.2832 * (a * x + b * y); this.feat[q * D + k] = Math.sin(t); this.feat[q * D + this.K + k] = Math.cos(t); });
    }
  }
  learn(rgb) { this.y = rgb; this.net = new Net([this.K * 2, 64, 64, 3], 'sigmoid', this.r, 0.004); this.looks = 0; }
  train(batches) {
    const n = this.S * this.S, D = this.K * 2;
    for (let b = 0; b < batches; b++) {
      for (let i = 0; i < 64; i++) {
        const q = Math.floor(this.r() * n);
        this.net.forward(this.feat.subarray(q * D, q * D + D)); this.net.backward(this.y.subarray(q * 3, q * 3 + 3));
      }
      this.net.step(64);
    }
    this.looks += batches * 64;
    this.net.lr = this.looks > 150000 ? 0.0008 : this.looks > 60000 ? 0.002 : 0.004;
  }
  recall() {
    const n = this.S * this.S, D = this.K * 2, rgb = new Float32Array(n * 3); let e = 0;
    for (let q = 0; q < n; q++) { const v = this.net.forward(this.feat.subarray(q * D, q * D + D)); for (let c = 0; c < 3; c++) { rgb[q * 3 + c] = v[c]; e += (v[c] - this.y[q * 3 + c]) ** 2; } }
    return { rgb, error: Math.sqrt(e / (n * 3)) };
  }
}

if (typeof module !== 'undefined') module.exports = { rng, Net, Sketch, Form, Memory, SHAPES, handDraw, rasterise, KE };
else {
  let tool = null, kind = '', run = false, last = 0, turn = 0;
  const job = {
    sketch() {
      run = tool.seen < 14400;
      if (run) tool.train(10);
      postMessage({ seen: tool.seen, score: tool.test(run ? 120 : 600), size: tool.net.size, done: !run });
    },
    form() {
      tool.step(); run = tool.iter < 90 && !(tool.iter > 25 && tool.change < 0.02);
      postMessage({ x: Float32Array.from(tool.x), iter: tool.iter, gain: tool.gain, load: tool.load, kind: tool.kind, done: !run });
    },
    memory() {
      const t = Date.now(); while (Date.now() - t < 40) tool.train(2);
      if (Date.now() - last < 160) return;
      last = Date.now(); run = tool.looks < 400000;
      postMessage({ ...tool.recall(), looks: tool.looks, size: tool.net.size, done: !run });
    }
  };
  const go = my => { if (run && my === turn) { job[kind](); setTimeout(go, 16, my); } };
  onmessage = ({ data: d }) => {
    if (d.start) { kind = d.start; tool = kind === 'sketch' ? new Sketch(d.seed) : kind === 'form' ? new Form(d.nx, d.ny, 0.25) : new Memory(d.size, d.seed); }
    if (d.strokes) postMessage({ guess: tool.read(d.strokes) });
    if (d.example) postMessage({ example: handDraw(Math.floor(Math.random() * SHAPES.length), Math.random) });
    if (d.place) tool.set(d.place, d.lx, d.ly);
    if (d.rgb) tool.learn(d.rgb);
    if ('run' in d) { run = d.run; turn++; go(turn); }
  };
}
