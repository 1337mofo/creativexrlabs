# v21 -> v22. Run inside the site's folder
def sub(f, pairs):
    t = open(f, encoding='utf8').read()
    for a, b in pairs:
        assert t.count(a) == 1, (f, t.count(a), a[:70]); t = t.replace(a, b)
    open(f, 'w', encoding='utf8').write(t)
sub('scan.js', [("""  for (let y = 0; y < h; y++) for (const q of [y * w, y * w + w - 1]) if (open(q)) flood(q, open, shut);
  return m;""", """  for (let y = 0; y < h; y++) for (const q of [y * w, y * w + w - 1]) if (open(q)) flood(q, open, shut);
  // A sizeable patch inside the outline that looks just like the background is a hole, such as the one in a handle
  const gone = new Uint8Array(n), same = r => m[r] && !gone[r] && d[r] <= level * 0.7;
  for (let q = 0; q < n; q++) if (same(q)) { const part = []; if (flood(q, same, r => { gone[r] = 1; part.push(r); }) > n * 0.002) for (const r of part) m[r] = 0; }
  return m;""")])
sub('space.js', [("""    views.forEach((v, i) => d.push(Math.cos(v.phi) * Math.sin(v.th) * 1.75, Math.sin(v.phi) * 1.75, Math.cos(v.phi) * Math.cos(v.th) * 1.75, i));
""", ""), ("off = wide ? [0.3, 0.04] : [0, 0.5], d = wide ? 3.1 : Math.max(4.2, 3.4 / asp),", "off = wide ? [0.3, 0.04] : [0, 1 - innerHeight * 0.7 / b.height], d = wide ? 3.1 : 0.95 * b.height / (TAN * Math.min(b.width * 0.8, innerHeight * 0.42)),")])
sub('memory.js', [("  const draw = () => {\n", """  // Swap notes between places as long as that brings related ones closer and uncrosses their links
  const tidy = () => {
    const side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const cost = () => { let s = 0; links.forEach((l, i) => { const a = all[l.a], b = all[l.b]; s += Math.hypot(a.x - b.x, a.y - b.y) / DX; for (let j = 0; j < i; j++) { const c = all[links[j].a], d = all[links[j].b]; if (a !== c && a !== d && b !== c && b !== d && side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) s += 0.7; } }); return s; };
    const swap = (p, q) => { [p.x, q.x] = [q.x, p.x]; [p.y, q.y] = [q.y, p.y]; };
    let now = cost(), better = true;
    for (let r = 0; r < 12 && better; r++) { better = false; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { swap(all[i], all[j]); const c = cost(); if (c < now - 1e-6) { now = c; better = true; } else swap(all[i], all[j]); } }
  };
  const draw = () => {
"""), ("link(); for (let i = 0; i < 60; i++) relax(); settle(120);", "link(); for (let i = 0; i < 60; i++) relax(); for (let r = 0; r < 3; r++) { tidy(); for (let i = 0; i < 60; i++) relax(); } settle(60);")])
sub('app.js', [("OY = 70, cv = $('truss')", "OY = 70, K = innerWidth < 700 ? 5 : 10, cv = $('truss')"), ("width: NX * 5, height: NY * 5 })", "width: NX * K, height: NY * K })"), ("sg.createImageData(NX * 5, NY * 5)", "sg.createImageData(NX * K, NY * K)")])
t = open('app.js', encoding='utf8').read(); a = t.index("      const W = NX * 5, H = NY * 5;"); b = t.index("      sg.putImageData(px, 0, 0);")
t = t[:a] + """      // A smooth curve through the squares, with a sharp edge. What is still thin shows as a faint shadow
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
""" + t[b:]
open('app.js', 'w', encoding='utf8').write(t)
