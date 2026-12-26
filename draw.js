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
