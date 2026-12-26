// From where was each picture of the film taken? Finds the height and distance of the camera, then the turn of every picture,
// by asking which answer lets one solid object explain all the outlines.   node solve.mjs frames.rgba w h out.json
import { readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { cut, distance, Scan, camera } = createRequire(import.meta.url)(process.env.SCAN || './site/scan.js');
const [, , file, W, H, out] = process.argv, w = +W, h = +H, raw = readFileSync(file), n = raw.length / (w * h * 4);
const shots = [...Array(n)].map((_, i) => { const rgba = new Uint8ClampedArray(raw.subarray(i * w * h * 4, (i + 1) * w * h * 4)), mask = cut(rgba, w, h); return { rgba, mask, sd: distance(mask, w, h) }; });
const box = shots.map(({ mask }) => { let b = [w, 0, h, 0]; for (let q = 0; q < mask.length; q++) if (mask[q]) { const x = q % w, y = q / w | 0; b = [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], y), Math.max(b[3], y)]; } return b; });
const mean = f => box.reduce((a, b) => a + f(b), 0) / n, cx = mean(b => (b[0] + b[1] + 1) / 2), cy = mean(b => (b[2] + b[3] + 1) / 2);
const span = Math.max(...box.map(b => Math.max(cx - b[0], b[1] - cx, cy - b[2], b[3] - cy))), G = 5, gw = Math.ceil(w / G), gh = Math.ceil(h / G);
const small = shots.map(s => { const g = new Uint8Array(gw * gh); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) g[y * gw + x] = s.mask[Math.min(h - 1, y * G + 2) * w + Math.min(w - 1, x * G + 2)]; return g; });
const score = (th, phi, D, x0, every = 1, N = 32, soft = 0, each) => {
  const F = span * D / 0.86, s = new Scan(N), v = i => ({ th: th[i], phi, F, cx: x0, cy, D }); let hit = 0, all = 0;
  for (let i = 0; i < n; i += every) s.carve(soft ? shots[i].sd.map(a => a + soft) : shots[i].sd, w, h, v(i));
  const pts = []; for (let k = 0, p = 0; k < N; k++) for (let j = 0; j < N; j++) for (let l = 0; l < N; l++, p++) if (s.field[p] > -0.02) pts.push(s.at(l), s.at(j), s.at(k));
  for (let i = 0; i < n; i += every) {
    const c = camera(v(i)), seen = new Uint8Array(gw * gh); let a = 0, b = 0;
    for (let p = 0; p < pts.length; p += 3) { const x = pts[p], y = pts[p + 1], z = pts[p + 2], d = D - x * c.f[0] - y * c.f[1] - z * c.f[2], X = (x0 + F * (x * c.r[0] + z * c.r[2]) / d) / G | 0, Y = (cy - F * (x * c.u[0] + y * c.u[1] + z * c.u[2]) / d) / G | 0; if (X >= 0 && Y >= 0 && X < gw && Y < gh) seen[Y * gw + X] = 1; }
    for (let q = 0; q < seen.length; q++) if (small[i][q]) { b++; a += seen[q]; } hit += a; all += b; if (each) each[i] = a / b;
  }
  return hit / all;
};
const even = way => [...Array(n)].map((_, i) => way * i / n * 2 * Math.PI); let best = { s: -1 }; const seen = {};
for (const way of [1, -1]) for (const D of [4, 7]) for (let deg = 0; deg <= 40; deg += 5) { const s = score(even(way), deg * Math.PI / 180, D, cx, 2, 26); seen[way] = Math.max(seen[way] || 0, s); if (s > best.s) best = { s, way, D, deg }; }
console.log('even turn', JSON.stringify(best), 'by direction', JSON.stringify(seen));
// A made-up film rarely turns evenly: a smooth unevenness first, then small corrections picture by picture
let { way, D, deg } = best, phi = deg * Math.PI / 180, x0 = cx, p = [0, 0, 0, 0, 0, 0];
const bend = p => { const t = [...Array(n)].map((_, i) => { const u = i / n * 2 * Math.PI; return way * (u + p[0] * Math.sin(u) + p[1] * (Math.cos(u) - 1) + p[2] * Math.sin(2 * u) + p[3] * (Math.cos(2 * u) - 1) + p[4] * Math.sin(3 * u) + p[5] * (Math.cos(3 * u) - 1)); }); return t.every((v, i) => !i || way * (v - t[i - 1]) > 0) ? t : null; };
let th = bend(p), now = score(th, phi, D, x0);
const tryOne = (P, f, d, x) => { const t = bend(P); if (!t || f < 0 || d < 3) return false; const s = score(t, f, d, x); if (s <= now) return false; now = s; p = P; phi = f; D = d; x0 = x; th = t; return true; };
for (let round = 0, r = 0.3; round < 7; round++, r *= 0.6) {
  for (let again = 0; again < 3; again++) { let moved = false;
    for (let k = 0; k < 6; k++) for (const e of [r, -r]) { const P = p.slice(); P[k] += e / (1 + (k >> 1)); moved = tryOne(P, phi, D, x0) || moved; }
    for (const e of [1, -1]) { moved = tryOne(p, phi + e * r / 3, D, x0) || moved; moved = tryOne(p, phi, D + e * r * 5, x0) || moved; moved = tryOne(p, phi, D, x0 + e * r * 10) || moved; }
    if (!moved) break; }
  console.log('smooth', round, now.toFixed(4), 'height', (phi * 57.3).toFixed(1), 'distance', D.toFixed(1));
}
for (const step of [2.5, 1.2]) for (let i = 1; i < n; i++) for (const e of [-1, 1]) { const t = th.slice(); t[i] += e * step / 57.3; if (way * (t[i] - t[i - 1]) <= 0 || (i < n - 1 && way * (t[i + 1] - t[i]) <= 0)) continue; const s = score(t, phi, D, x0, 1, 40); if (step === 2.5 && i === 1 && e < 0) now = score(th, phi, D, x0, 1, 40); if (s > now + 1e-5) { now = s; th = t; } }
let slack = 0, fit = score(th, phi, D, x0, 1, 64); while (fit < 0.985 && slack < 4) { slack++; fit = score(th, phi, D, x0, 1, 64, slack); }
const each = []; score(th, phi, D, x0, 1, 64, slack, each); console.log('slack', slack, 'fit', fit.toFixed(4), 'worst', Math.min(...each).toFixed(3), 'turn', th.map(t => Math.round(t * 57.3)).join(' '));
writeFileSync(out, JSON.stringify({ th: th.map(t => +t.toFixed(4)), phi: +phi.toFixed(4), F: +(span * D / 0.86).toFixed(2), cx: +x0.toFixed(2), cy: +cy.toFixed(2), D: +D.toFixed(3), slack, fit: +fit.toFixed(4) }));
