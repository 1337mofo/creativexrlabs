'use strict';
/* Scan: a film of one object becomes a 3D model. Every frame cuts away what the film shows to be empty.
   Written from scratch, no libraries. Runs in a Web Worker; also loads in Node for tests. */

// The object is whatever differs from the plain background seen down the left and right edges
function cut(p, w, h) {
  const n = w * h, m = new Uint8Array(n), d = new Uint8Array(n), hist = new Float64Array(256), side = [];
  for (const at of [0, w - 6]) for (let c = 0; c < 3; c++) {
    const v = new Float32Array(h);
    for (let y = 0; y < h; y++) { let s = 0, k = 0; for (let b = Math.max(0, y - 4); b <= Math.min(h - 1, y + 4); b++) for (let x = at; x < at + 6; x++) { s += p[(b * w + x) * 4 + c]; k++; } v[y] = s / k; }
    side.push(v);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = y * w + x, t = x / w; let far = 0;
    for (let c = 0; c < 3; c++) far = Math.max(far, Math.abs(p[q * 4 + c] - side[c][y] * (1 - t) - side[c + 3][y] * t));
    d[q] = far; hist[d[q]]++;
  }
  // The level that best splits background from object (Otsu)
  let sum = 0, w0 = 0, s0 = 0, best = 0, level = 24; hist.forEach((v, i) => { sum += v * i; });
  for (let i = 0; i < 255; i++) { w0 += hist[i]; s0 += i * hist[i]; if (!w0 || w0 === n) continue; const g = w0 * (n - w0) * (s0 / w0 - (sum - s0) / (n - w0)) ** 2; if (g > best) { best = g; level = i; } }
  level = Math.max(14, Math.min(34, level * 0.6));
  // Keep the largest connected piece, then fill whatever the outside cannot reach
  const tag = new Int32Array(n), stack = []; let id = 0, big = 0, most = 0;
  const flood = (q0, ok, mark) => { let k = 0; stack.push(q0); mark(q0); while (stack.length) { const q = stack.pop(), x = q % w; k++; for (const r of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (r >= 0 && r < n && ok(r)) { mark(r); stack.push(r); } } return k; };
  for (let q = 0; q < n; q++) if (d[q] > level && !tag[q]) { id++; const k = flood(q, r => d[r] > level && !tag[r], r => { tag[r] = id; }); if (k > most) { most = k; big = id; } }
  m.fill(1); const open = r => m[r] && (tag[r] !== big || !big), shut = r => { m[r] = 0; };
  for (let x = 0; x < w; x++) for (const q of [x, n - 1 - x]) if (open(q)) flood(q, open, shut);
  for (let y = 0; y < h; y++) for (const q of [y * w, y * w + w - 1]) if (open(q)) flood(q, open, shut);
  // A sizeable patch inside the outline that looks just like the background is a hole, such as the one in a handle
  const gone = new Uint8Array(n), same = r => m[r] && !gone[r] && d[r] <= level * 0.7;
  for (let q = 0; q < n; q++) if (same(q)) { const part = []; if (flood(q, same, r => { gone[r] = 1; part.push(r); }) > n * 0.002) for (const r of part) m[r] = 0; }
  return m;
}

// Distance to the outline in pixels, positive inside
function distance(m, w, h) {
  const pass = v => {
    const d = new Float32Array(w * h); for (let q = 0; q < d.length; q++) d[q] = m[q] === v ? 99 : 0;
    const at = (x, y, dx, dy, c) => { const a = x + dx, b = y + dy; return a < 0 || b < 0 || a >= w || b >= h ? 99 : d[b * w + a] + c; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = Math.min(d[y * w + x], at(x, y, -1, 0, 1), at(x, y, 0, -1, 1), at(x, y, -1, -1, 1.38), at(x, y, 1, -1, 1.38));
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) d[y * w + x] = Math.min(d[y * w + x], at(x, y, 1, 0, 1), at(x, y, 0, 1, 1), at(x, y, 1, 1, 1.38), at(x, y, -1, 1, 1.38));
    return d;
  };
  const a = pass(1), b = pass(0); for (let q = 0; q < a.length; q++) a[q] = Math.max(-12, Math.min(12, a[q] > 0 ? a[q] - 0.5 : 0.5 - b[q]));
  return a;
}

// A camera that looks at the middle from angle th around and phi above. F, cx, cy in pixels, D away
function camera(v) {
  const [s, c, S, C] = [Math.sin(v.th), Math.cos(v.th), Math.sin(v.phi), Math.cos(v.phi)];
  return { ...v, r: [c, 0, -s], u: [-S * s, C, -S * c], f: [C * s, S, C * c] };
}

class Scan {
  constructor(N) { this.N = N; this.field = new Float32Array(N * N * N).fill(9); }
  at(i) { return i / (this.N - 1) * 2 - 1; }
  carve(sd, w, h, v) {
    const { N, field } = this, c = camera(v), deep = -8 / N;
    for (let k = 0, q = 0; k < N; k++) for (let j = 0; j < N; j++) {
      const y = this.at(j), z = this.at(k), x0 = y * c.u[0] * 0 + z * c.r[2], y0 = y * c.u[1] + z * c.u[2], z0 = c.D - y * c.f[1] - z * c.f[2];
      for (let i = 0; i < N; i++, q++) {
        if (field[q] < deep) continue;
        const x = this.at(i), d = z0 - x * c.f[0], X = c.cx + c.F * (x0 + x * c.r[0]) / d - 0.5, Y = c.cy - c.F * (y0 + x * c.u[0]) / d - 0.5;
        let s = -12;
        if (X >= 0 && Y >= 0 && X < w - 1 && Y < h - 1) { const a = X | 0, b = Y | 0, t = X - a, e = Y - b, o = b * w + a; s = (sd[o] * (1 - t) + sd[o + 1] * t) * (1 - e) + (sd[o + w] * (1 - t) + sd[o + w + 1] * t) * e; }
        s *= d / c.F; if (s < field[q]) field[q] = s;
      }
    }
  }
  floor(y) { const { N, field } = this; for (let k = 0, q = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, q++) field[q] = Math.min(field[q], this.at(j) - y); }
  // Seen only from above, an object seems to stand on a cone. Cut that off where the object starts
  stand() {
    const { N, field } = this, area = new Float64Array(N); for (let k = 0, q = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, q++) if (field[q] > 0) area[j]++;
    const lo = area.findIndex(a => a > 0), hi = N - 1 - [...area].reverse().findIndex(a => a > 0), top = Math.max(...area.slice(lo, lo + Math.ceil((hi - lo) / 3) + 1));
    let j = lo; while (area[j] < top * 0.5) j++; this.floor(this.at(j));
  }
  // Only the largest piece stays, so that nothing floats beside it
  whole() {
    const { N, field: f } = this, N2 = N * N, tag = new Int32Array(f.length), stack = []; let id = 0, big = 0, most = 0;
    for (let q0 = 0; q0 < f.length; q0++) if (f[q0] > 0 && !tag[q0]) {
      let k = 0; tag[q0] = ++id; stack.push(q0);
      while (stack.length) { const q = stack.pop(), i = q % N, j = (q / N | 0) % N; k++; for (const r of [i ? q - 1 : -1, i < N - 1 ? q + 1 : -1, j ? q - N : -1, j < N - 1 ? q + N : -1, q - N2, q + N2]) if (r >= 0 && r < f.length && f[r] > 0 && !tag[r]) { tag[r] = id; stack.push(r); } }
      if (k > most) { most = k; big = id; }
    }
    for (let q = 0; q < f.length; q++) if (tag[q] && tag[q] !== big) f[q] = -1e-3;
  }
  // Surface nets: one point in every cell the surface passes through
  mesh(smooth) {
    const { N, field: f } = this, N2 = N * N, id = new Int32Array(N * N2).fill(-1), P = [], T = [], step = 2 / (N - 1);
    for (let q = 0; q < f.length; q++) { const i = q % N, j = (q / N | 0) % N, k = q / N2 | 0; if (!i || !j || !k || i === N - 1 || j === N - 1 || k === N - 1) f[q] = Math.min(f[q], -1e-3); }
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], o = [0, 1, N, N + 1, N2, N2 + 1, N2 + N, N2 + N + 1];
    for (let k = 0; k < N - 1; k++) for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      const q = k * N2 + j * N + i; let c = 0; for (let e = 0; e < 8; e++) if (f[q + o[e]] > 0) c++;
      if (!c || c === 8) continue;
      let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of E) { const A = f[q + o[a]], B = f[q + o[b]]; if (A > 0 === B > 0) continue; const t = A / (A - B); x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++; }
      id[q] = P.length / 3; P.push((i + x / n) * step - 1, (j + y / n) * step - 1, (k + z / n) * step - 1);
    }
    for (let k = 1; k < N - 1; k++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const q = k * N2 + j * N + i, a = f[q] > 0;
      for (const [d, u, v] of [[1, N, N2], [N, N2, 1], [N2, 1, N]]) if (a !== f[q + d] > 0) { const A = id[q - u - v], B = id[q - v], C = id[q], D = id[q - u]; if (a) T.push(A, B, C, A, C, D); else T.push(A, C, B, A, D, C); }
    }
    const pos = new Float32Array(P), tri = new Uint32Array(T), nv = pos.length / 3;
    for (let r = 0; r < smooth * 2; r++) {
      const s = new Float32Array(pos.length), c = new Float32Array(nv), g = r % 2 ? -0.52 : 0.5;
      for (let t = 0; t < tri.length; t++) { const a = tri[t], b = tri[t % 3 === 2 ? t - 2 : t + 1]; for (let e = 0; e < 3; e++) { s[a * 3 + e] += pos[b * 3 + e]; s[b * 3 + e] += pos[a * 3 + e]; } c[a]++; c[b]++; }
      for (let a = 0; a < nv; a++) for (let e = 0; e < 3; e++) pos[a * 3 + e] += g * (s[a * 3 + e] / c[a] - pos[a * 3 + e]);
    }
    const nor = new Float32Array(pos.length);
    for (let t = 0; t < tri.length; t += 3) {
      const [a, b, c] = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3], u = [0, 1, 2].map(e => pos[b + e] - pos[a + e]), v = [0, 1, 2].map(e => pos[c + e] - pos[a + e]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [a, b, c]) for (let e = 0; e < 3; e++) nor[i + e] += n[e];
    }
    for (let a = 0; a < nor.length; a += 3) { const l = Math.hypot(nor[a], nor[a + 1], nor[a + 2]) || 1; for (let e = 0; e < 3; e++) nor[a + e] /= l; }
    return { pos, nor, tri };
  }
}

// Each point takes its colour from the frames that saw it most squarely and with nothing in the way
function colour({ pos, nor }, shots, w, h, careful) {
  const n = pos.length / 3, col = new Uint8Array(n * 3).fill(150), sum = new Float32Array(n * 4), G = 3, gw = Math.ceil(w / G), gh = Math.ceil(h / G);
  for (const { rgba, v, mask } of shots) {
    const c = camera(v), z = careful && new Float32Array(gw * gh).fill(99), see = a => { const [x, y, q] = [pos[a], pos[a + 1], pos[a + 2]], d = c.D - x * c.f[0] - y * c.f[1] - q * c.f[2]; return [c.cx + c.F * (x * c.r[0] + q * c.r[2]) / d, c.cy - c.F * (x * c.u[0] + y * c.u[1] + q * c.u[2]) / d, d]; };
    if (careful) for (let a = 0; a < n; a++) { const [X, Y, d] = see(a * 3), g = (Y / G | 0) * gw + (X / G | 0); if (d < z[g]) z[g] = d; }
    for (let a = 0; a < n; a++) {
      const face = nor[a * 3] * c.f[0] + nor[a * 3 + 1] * c.f[1] + nor[a * 3 + 2] * c.f[2]; if (face < 0.12) continue;
      const [X, Y, d] = see(a * 3), x = X | 0, y = Y | 0; if (x < 0 || y < 0 || x >= w || y >= h || !mask[y * w + x]) continue;
      if (careful && d > z[(Y / G | 0) * gw + (X / G | 0)] + 0.09) continue;
      const k = face ** 6, q = (y * w + x) * 4; for (let e = 0; e < 3; e++) sum[a * 4 + e] += k * rgba[q + e]; sum[a * 4 + 3] += k;
    }
  }
  for (let a = 0; a < n; a++) if (sum[a * 4 + 3] > 1e-6) for (let e = 0; e < 3; e++) col[a * 3 + e] = sum[a * 4 + e] / sum[a * 4 + 3];
  return col;
}

// A visitor's film says nothing about the camera. Try heights and both directions, keep what explains the outlines best
function guess(shots, w, h) {
  let x0 = 0, y0 = 0, half = 0, tall = 0; const box = shots.map(({ mask }) => { let [a, b, c, d] = [w, 0, h, 0]; for (let q = 0; q < mask.length; q++) if (mask[q]) { const x = q % w, y = q / w | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; });
  for (const b of box) { x0 += (b[0] + b[1] + 1) / 2 / box.length; y0 += (b[2] + b[3] + 1) / 2 / box.length; }
  for (const b of box) { half = Math.max(half, x0 - b[0], b[1] - x0); tall = Math.max(tall, y0 - b[2], b[3] - y0); }
  const D = 6, F = Math.max(half, tall) * D / 0.86, few = shots.filter((_, i) => i % 3 === 0), G = 5, gw = Math.ceil(w / G), gh = Math.ceil(h / G); let best = { score: -1 };
  for (const way of [1, -1]) for (let deg = 0; deg <= 50; deg += 5) {
    const s = new Scan(30), v = i => ({ th: way * i / shots.length * 2 * Math.PI, phi: deg * Math.PI / 180, F, cx: x0, cy: y0, D });
    few.forEach((q, i) => s.carve(q.sd, w, h, v(i * 3)));
    let hit = 0, all = 0;
    few.forEach((q, i) => {
      const c = camera(v(i * 3)), seen = new Uint8Array(gw * gh);
      for (let k = 0, p = 0; k < 30; k++) for (let j = 0; j < 30; j++) for (let l = 0; l < 30; l++, p++) if (s.field[p] > -0.02) { const [x, y, z] = [s.at(l), s.at(j), s.at(k)], d = D - x * c.f[0] - y * c.f[1] - z * c.f[2], X = (x0 + F * (x * c.r[0] + z * c.r[2]) / d) / G | 0, Y = (y0 - F * (x * c.u[0] + y * c.u[1] + z * c.u[2]) / d) / G | 0; if (X >= 0 && Y >= 0 && X < gw && Y < gh) seen[Y * gw + X] = 1; }
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (q.mask[Math.min(h - 1, y * G + 2) * w + Math.min(w - 1, x * G + 2)]) { all++; hit += seen[y * gw + x]; }
    });
    const score = hit / all; if (score > best.score + 0.002) best = { score, deg, way, v };
  }
  return best;
}

if (typeof module !== 'undefined') module.exports = { cut, distance, Scan, colour, guess, camera };
else {
  let turn = 0;
  onmessage = ({ data: d }) => {
    const my = ++turn, { w, h, slack = 0 } = d, shots = d.frames.map(b => { const rgba = new Uint8ClampedArray(b), mask = cut(rgba, w, h); const sd = distance(mask, w, h); if (slack) for (let q = 0; q < sd.length; q++) sd[q] += slack; return { rgba, mask, sd }; });
    const share = shots.map(s => s.mask.reduce((a, b) => a + b, 0) / (w * h)).sort((a, b) => a - b), mid = share[share.length >> 1];
    if (mid < 0.01 || mid > 0.8) { postMessage({ fail: true }); return; }
    let cams = d.views, found = null; if (!cams) { found = guess(shots, w, h); cams = shots.map((_, i) => found.v(i)); }
    shots.forEach((s, i) => { s.v = cams[i]; });
    const s = new Scan(d.N); if (d.floor !== undefined) s.floor(d.floor); let i = 0;
    const next = () => {
      if (my !== turn) return;
      const q = shots[i]; s.carve(q.sd, w, h, q.v); i++;
      const last = i === shots.length; if (last && (found ? found.deg > 4 : d.stand)) s.stand(); if (last) s.whole();
      const m = s.mesh(last ? 3 : 0); m.col = colour(m, shots.slice(0, i), w, h, last);
      const mask = q.mask.slice(); postMessage({ ...m, i, mask, view: q.v, done: last, deg: found && found.deg, fit: found && found.score }, [m.pos.buffer, m.nor.buffer, m.tri.buffer, m.col.buffer, mask.buffer]);
      if (!last) setTimeout(next, 40);
    };
    next();
  };
}
