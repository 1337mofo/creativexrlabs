'use strict';
/* Memory: an agent's notes as points placed by meaning. A question is turned into numbers the same way, and the nearest notes are handed over.
   Meaning comes from potion-base-2M by Minish Lab (MIT licence), stored here as words.txt and words.bin */
const meaning = (words, bin) => {
  const list = words.split(/\r?\n/), rows = list.length, D = Math.round((bin.byteLength / rows) - 4), row = new Map(list.map((t, i) => [t, i])), v = new Int8Array(bin, 0, rows * D), scale = new Float32Array(bin, rows * D, rows);
  const pieces = text => {
    const out = [];
    for (const t of text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || []) {
      const got = []; let a = 0;
      while (a < t.length) { let b = t.length; while (b > a && !row.has((a ? '##' : '') + t.slice(a, b))) b--; if (b === a) { got.length = 0; break; } got.push(row.get((a ? '##' : '') + t.slice(a, b))); a = b; }
      out.push(...got);
    }
    return out;
  };
  return text => {
    const s = new Float32Array(D), p = pieces(text); for (const r of p) for (let i = 0; i < D; i++) s[i] += v[r * D + i] * scale[r];
    const l = Math.hypot(...s); return l ? s.map(x => x / l) : null;
  };
};
const NOTES = [
  ['Mara’s taste', 'Mara at the museum likes oak and dislikes shiny finishes.', 0], ['Delivery times', 'The museum accepts deliveries on weekday mornings only.', 0], ['Lamp size', 'The desk lamp is 42 centimetres tall and weighs two kilos.', 0], ['Paint supplier', 'Our paint supplier needs nine days to deliver.', 0],
  ['Budget', 'The museum has a budget of 12,000 euros for the lamps.', 0], ['Safety paper', 'Lamps sold in Europe need an electrical safety certificate.', 0], ['Oak in stock', 'There are 14 sheets of oak wood left in the store room.', 0], ['Big printer', 'The large 3D printer makes nylon parts up to 30 centimetres.', 0],
  ['Broken parcel', 'In March two lamps arrived broken because the box was too thin.', 1], ['Price talk', 'On Tuesday Mara asked for a lower price on fifty lamps.', 1], ['Late paint', 'The last paint order arrived a week late.', 1], ['Failed print', 'Yesterday a nylon print failed because the material was damp.', 1],
  ['Praise', 'Visitors said the curved shape of the lamp was their favourite.', 1], ['Opening date', 'We agreed with the museum that the exhibition opens in May.', 1], ['Refund', 'We refunded a customer whose lamp cable stopped working.', 1], ['Dark orange', 'The orange colour sample looked too dark under museum lights.', 1],
  ['Packing', 'Wrap each lamp twice and pack it in a double cardboard box.', 2], ['Dry the nylon', 'Dry nylon for six hours before printing.', 2], ['Quotes', 'To write a quote, add materials, hours and shipping, then ten percent.', 2], ['Discounts', 'Offer a five percent discount above forty pieces. Ask a person before going lower.', 2],
  ['Damage', 'When goods arrive damaged, apologise, send a new one and ask for a photograph.', 2], ['Invoices', 'Send the invoice when the goods leave, and a reminder after thirty days.', 2], ['Cable test', 'Test every electrical cable for ten minutes before it ships.', 2], ['Show colours', 'Show colour samples under the customer’s own lights.', 2]
];
// Words that sit in nearly every note, such as lamp, say little about any one of them. Take the average note away before comparing
const centre = (embed, texts) => {
  const v = texts.map(t => embed(t)).filter(Boolean), m = v[0].map((_, i) => v.reduce((s, o) => s + o[i], 0) / v.length);
  return t => { const o = embed(t); if (!o) return null; const d = o.map((x, i) => x - m[i] * SHARE), l = Math.hypot(...d); return l > 1e-6 ? d.map(x => x / l) : null; };
};
const SHARE = 1;
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
// Good memories search twice: by meaning, and by the words themselves, where a rare word counts for more than a common one
const COMMON = new Set('a an and are as at be before by can do does for from give go goes have how in is it its may must of on one or our should so than that the their them there this to too up was we were what when where which who why will with you your left'.split(' '));
const stems = t => [...new Set((t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => !COMMON.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ed|es|s|e)$/, '') : w.replace(/s$/, '')))];
const overlap = (notes, text) => {
  const has = notes.map(n => new Set(stems(n))), q = stems(text).map(w => { const c = has.filter(h => h.has(w)).length; return [w, c ? Math.log(1 + notes.length / c) : 1.5]; }), all = q.reduce((a, [, g]) => a + g, 0) || 1;
  return has.map(h => q.reduce((a, [w, g]) => a + (h.has(w) ? g : 0), 0) / all);
};
const WORDS = 0.3;
const recall = (all, q, n = 3, text = '') => { const o = text && overlap(all.map(a => a.name + ' ' + a.note), text); return all.map((a, i) => ({ i, s: dot(a.v, q) * (o ? 1 - WORDS : 1) + (o ? o[i] * WORDS : 0) })).sort((a, b) => b.s - a.s).slice(0, n); };
if (typeof module !== 'undefined') module.exports = { meaning, centre, overlap, NOTES, recall, dot };
else (() => {
  const NS = 'http://www.w3.org/2000/svg', svg = $('graph'), KIND = ['fact', 'event', 'skill'], read = $('memory-read'), list = $('handed'), box = $('question');
  const el = (t, a, up) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (up) up.append(e); return e; };
  const tall = innerWidth < 700, W = tall ? 440 : 900, H = tall ? 700 : 620, DX = tall ? 104 : 148, DY = tall ? 50 : 78;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const threads = el('g', {}, svg), rays = el('g', {}, svg), points = el('g', {}, svg);
  let all = [], links = [], embed = null, raf = 0, heat = 0, ask = null;
  const link = () => {
    const have = new Set(); links = [];
    all.forEach((o, i) => { for (const [r, { i: j, s }] of recall(all, o.v, 3).entries()) { const k = i < j ? i + '-' + j : j + '-' + i; if (i !== j && s > (r > 1 ? 0.3 : 0.12) && !have.has(k)) { have.add(k); links.push({ a: i, b: j, s }); } } });
    threads.replaceChildren(); for (const l of links) l.e = el('line', { class: 'thread', 'stroke-width': (0.8 + l.s * 3).toFixed(1) }, threads);
  };
  // Related notes pull together, all notes keep their distance, so groups form by themselves
  const relax = () => {
    for (const o of all) { o.fx = (W / 2 - o.x) * 0.012; o.fy = (H / 2 - o.y) * 0.02; }
    for (const { a, b, s } of links) { const p = all[a], q = all[b], x = q.x - p.x, y = q.y - p.y, d = Math.hypot(x, y) || 1, f = (d - 95) * 0.05 * s / d; p.fx += x * f; p.fy += y * f; q.fx -= x * f; q.fy -= y * f; }
    for (const o of all) { o.x += o.fx; o.y += o.fy; }
    for (let r = 0; r < 4; r++) for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) {
      const p = all[i], q = all[j], x = p.x - q.x || 0.1, y = p.y - q.y || 0.1, u = 1 - Math.abs(x) / DX, v = 1 - Math.abs(y) / DY; if (u <= 0 || v <= 0) continue;
      if (u * DX < v * DY * 1.6) { const m = Math.sign(x) * u * DX * 0.3; p.x += m; q.x -= m; } else { const m = Math.sign(y) * v * DY * 0.3; p.y += m; q.y -= m; }
    }
    for (const o of all) { o.x = Math.max(DX / 2, Math.min(W - DX / 2, o.x)); o.y = Math.max(22, Math.min(H - 40, o.y)); }
  };
  // Swap notes between places as long as that brings related ones closer and uncrosses their links
  const tidy = () => {
    const side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const cost = () => { let s = 0; links.forEach((l, i) => { const a = all[l.a], b = all[l.b]; s += Math.hypot(a.x - b.x, a.y - b.y) / DX; for (let j = 0; j < i; j++) { const c = all[links[j].a], d = all[links[j].b]; if (a !== c && a !== d && b !== c && b !== d && side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) s += 0.7; } }); return s; };
    const swap = (p, q) => { [p.x, q.x] = [q.x, p.x]; [p.y, q.y] = [q.y, p.y]; };
    let now = cost(), better = true;
    for (let r = 0; r < 12 && better; r++) { better = false; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { swap(all[i], all[j]); const c = cost(); if (c < now - 1e-6) { now = c; better = true; } else swap(all[i], all[j]); } }
  };
  const draw = () => {
    for (const o of all) o.e.setAttribute('transform', `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)})`);
    for (const l of links) for (const [k, v] of [['x1', all[l.a].x], ['y1', all[l.a].y], ['x2', all[l.b].x], ['y2', all[l.b].y]]) l.e.setAttribute(k, v.toFixed(1));
    if (ask) { const m = ask.hits.map(h => all[h.i]), x = m.reduce((a, o) => a + o.x, 0) / 3, y = m.reduce((a, o) => a + o.y, 0) / 3 - 34; ask.e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); m.forEach((o, i) => ask.rays[i].setAttribute('d', `M${x} ${y}Q${(x + o.x) / 2} ${Math.min(y, o.y) - 26} ${o.x} ${o.y}`)); }
  };
  const tick = () => { raf = 0; for (let i = 0; i < 2; i++) relax(); draw(); if (--heat > 0) raf = requestAnimationFrame(tick); };
  const settle = n => { if (calm || still()) { for (let i = 0; i < n * 2; i++) relax(); draw(); return; } heat = n; if (!raf) raf = requestAnimationFrame(tick); };
  const show = o => { read.textContent = o.note; };
  const add = (name, note, kind, x, y) => {
    const v = embed(note); if (!v) return null;
    const e = el('g', { class: 'note ' + KIND[kind] }, points), o = { name, note, kind, v, x, y, e };
    el('circle', { r: tall ? 8 : 11 }, e); el('text', { y: tall ? 23 : 31, 'text-anchor': 'middle' }, e).textContent = name; el('title', {}, e).textContent = note; e.addEventListener('pointerenter', () => show(o)); e.addEventListener('click', () => show(o)); all.push(o); return o;
  };
  const answer = text => {
    if (!embed || !text.trim()) return; const q = embed(text); if (!q) { read.textContent = 'Those words mean nothing to this small model. Try others.'; return; }
    const hits = recall(all, q, 3, text); rays.replaceChildren(); ask = { hits, rays: hits.map(() => el('path', { class: 'ray', pathLength: 1 }, rays)), e: el('g', { class: 'asked' }, rays) }; el('path', { d: 'M0-11L11 0L0 11L-11 0Z' }, ask.e);
    svg.classList.add('asking'); all.forEach((o, i) => o.e.classList.toggle('lit', hits.some(h => h.i === i))); draw();
    list.replaceChildren(...hits.map(h => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = Math.round(Math.max(0, h.s) * 100) + '%'; li.append(b, all[h.i].note); return li; }));
    read.textContent = `Compared the question with ${all.length} notes and picked the three that fit best, by meaning and by shared words.`;
  };
  $('recall').addEventListener('submit', e => { e.preventDefault(); answer(box.value); });
  document.querySelectorAll('[data-ask]').forEach(b => { b.onclick = () => { box.value = b.textContent; answer(b.textContent); }; });
  $('remember').onclick = () => {
    const t = box.value.trim(); if (!embed || !t) { read.textContent = 'Type a sentence first, then store it.'; box.focus(); return; }
    if (all.length >= 34) { read.textContent = 'This small memory is full. Reload the page to start again.'; return; }
    const v = embed(t), near = v && all[recall(all, v, 1)[0].i], o = near && add(t.length > 16 ? t.slice(0, 14).trim() + '…' : t, t, 1, near.x + 30, near.y + 30); if (!o) return;
    o.e.classList.add('mine'); svg.classList.remove('asking'); ask = null; rays.replaceChildren(); list.replaceChildren(); link(); settle(90); box.value = ''; read.textContent = `Stored. It settled next to “${near.name}”. Now ask about it.`;
  };
  let begun = false;
  watch($('memory'), async v => {
    if (!v || begun) return; begun = true;
    try {
      const get = async n => { const r = await fetch(n); if (!r.ok) throw 0; return r; }; embed = centre(meaning(await (await get('words.txt')).text(), await (await get('words.bin')).arrayBuffer()), NOTES.map(n => n[1]));
      NOTES.forEach(([a, b, c], i) => add(a, b, c, W * (0.5 + 0.42 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 24)), H * (0.5 + 0.42 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 24))));
      link(); for (let i = 0; i < 60; i++) relax(); for (let r = 0; r < 3; r++) { tidy(); for (let i = 0; i < 60; i++) relax(); } settle(60); box.value = document.querySelector('[data-ask]').textContent; answer(box.value);
    } catch { read.textContent = 'The memory could not be loaded. Reload the page to try again.'; }
  }, '300px');
})();
