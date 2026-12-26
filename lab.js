/* Creative XR Labs: Form. Written from scratch, no libraries.
   Runs in a Web Worker in the visitor's browser; also loads in Node for tests. */
'use strict';

/* FORM: topology optimisation (SIMP) with a matrix-free finite element solver */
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
const ROAD = 1;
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
    const li = Math.round(clamp(lx, bridge ? 0.08 : 0.6, bridge ? 0.92 : 1) * nx), lj = Math.round(clamp(ly, 0, bridge ? 0.8 : 1) * ny);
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

if (typeof module !== 'undefined') module.exports = { Form, KE };
else {
  let tool = null, run = false, turn = 0;
  const go = my => {
    if (!run || my !== turn) return;
    tool.step(); run = tool.iter < 90 && !(tool.iter > 25 && tool.change < 0.02);
    postMessage({ x: Float32Array.from(tool.x), iter: tool.iter, gain: tool.gain, load: tool.load, kind: tool.kind, done: !run }); setTimeout(go, 16, my);
  };
  onmessage = ({ data: d }) => {
    if (d.start) tool = new Form(d.nx, d.ny, 0.25);
    if (d.place) tool.set(d.place, d.lx, d.ly);
    if ('run' in d) { run = d.run; turn++; go(turn); }
  };
}
