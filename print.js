'use strict';
// Turns the finished sheet of squares into a closed solid that a 3D printer can use (STL, in millimetres)
function printable(x, nx, ny, wide = 80, deep = 8) {
  const R = 3, W = nx * R, H = ny * R, P = W + 2, u = wide / W, c = new Uint8Array(P * (H + 2));
  const at = (i, j) => x[Math.max(0, Math.min(nx - 1, i)) * ny + Math.max(0, Math.min(ny - 1, j))];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = (i + 0.5) / R - 0.5, b = (j + 0.5) / R - 0.5, i0 = Math.floor(a), j0 = Math.floor(b), s = a - i0, t = b - j0;
    const v = (at(i0, j0) * (1 - s) + at(i0 + 1, j0) * s) * (1 - t) + (at(i0, j0 + 1) * (1 - s) + at(i0 + 1, j0 + 1) * s) * t;
    if (v > 0.5) c[(j + 1) * P + i + 1] = 1;
  }
  // Squares that touch only at a corner would make a faulty solid: fill in beside them
  for (let more = true; more;) {
    more = false;
    for (let j = 1; j < H; j++) for (let i = 1; i < W; i++) {
      const k = j * P + i, a = c[k], b = c[k + 1], d = c[k + P], e = c[k + P + 1];
      if (a && e && !b && !d) { c[k + 1] = 1; more = true; } else if (b && d && !a && !e) { c[k] = 1; more = true; }
    }
  }
  // Keep the largest connected piece, so that nothing falls off the print
  const seen = new Uint8Array(c.length); let best = [];
  for (let q = 0; q < c.length; q++) if (c[q] && !seen[q]) {
    const part = [q]; seen[q] = 1;
    for (let n = 0; n < part.length; n++) for (const k of [part[n] - 1, part[n] + 1, part[n] - P, part[n] + P]) if (c[k] && !seen[k]) { seen[k] = 1; part.push(k); }
    if (part.length > best.length) best = part;
  }
  c.fill(0); for (const k of best) c[k] = 1;
  const f = [], quad = (n, a, b, d, e) => { f.push(...n, ...a, ...b, ...d, ...n, ...a, ...d, ...e); };
  for (const k of best) {
    const i = k % P - 1, j = Math.floor(k / P) - 1, l = i * u, r = (i + 1) * u, t = (H - j) * u, b = (H - j - 1) * u, z = deep;
    quad([0, 0, 1], [l, b, z], [r, b, z], [r, t, z], [l, t, z]);
    quad([0, 0, -1], [l, b, 0], [l, t, 0], [r, t, 0], [r, b, 0]);
    if (!c[k - 1]) quad([-1, 0, 0], [l, b, 0], [l, b, z], [l, t, z], [l, t, 0]);
    if (!c[k + 1]) quad([1, 0, 0], [r, b, 0], [r, t, 0], [r, t, z], [r, b, z]);
    if (!c[k - P]) quad([0, 1, 0], [l, t, 0], [l, t, z], [r, t, z], [r, t, 0]);
    if (!c[k + P]) quad([0, -1, 0], [l, b, 0], [r, b, 0], [r, b, z], [l, b, z]);
  }
  const n = f.length / 12, out = new DataView(new ArrayBuffer(84 + n * 50)); out.setUint32(80, n, true);
  for (let q = 0; q < n; q++) for (let k = 0; k < 12; k++) out.setFloat32(84 + q * 50 + k * 4, f[q * 12 + k], true);
  return out.buffer;
}
