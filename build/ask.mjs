// Which share of common meaning to remove, and how much to trust shared words? Tries a few settings on questions with a known best note
import { readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const q = createRequire(import.meta.url), w = readFileSync('site/words.txt', 'utf8'), b = readFileSync('site/words.bin'), bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), src = readFileSync('site/memory.js', 'utf8');
const Q = [['How should we pack the lamps?', 'Packing'], ['Can we give a lower price?', 'Discounts'], ['Why did the print go wrong?', 'Failed print'], ['When may the van arrive?', 'Delivery times'], ['What does Mara like?', 'Mara’s taste'], ['A lamp came in pieces, what now?', 'Damage'], ['How much money does the museum have?', 'Budget'], ['How tall is the lamp?', 'Lamp size'], ['How long does paint take?', 'Paint supplier'], ['When does the exhibition start?', 'Opening date'], ['How much wood do we have?', 'Oak in stock'], ['When do we send the bill?', 'Invoices']];
let best = null, k = 0;
for (const share of [0.6, 0.8, 0.9, 1]) for (const words of [0.2, 0.3, 0.4, 0.5]) {
  const text = src.replace(/SHARE = [\d.]+/, 'SHARE = ' + share).replace(/WORDS = [\d.]+/, 'WORDS = ' + words), f = `./try-${k++}.cjs`; writeFileSync(f, text);
  const M = q(f), e = M.centre(M.meaning(w, bin), M.NOTES.map(n => n[1])), all = M.NOTES.map(n => ({ name: n[0], note: n[1], v: e(n[1]) })); let first = 0, three = 0; const log = [];
  for (const [t, want] of Q) { const h = M.recall(all, e(t), 3, t).map(x => all[x.i].name), r = h.indexOf(want); first += r === 0; three += r >= 0; log.push([t, h.join(' / ')]); }
  if (!best || first * 2 + three > best.first * 2 + best.three) best = { share, words, first, three, of: Q.length, log, text };
}
writeFileSync('site/memory.js', best.text); delete best.text; writeFileSync('memory-check.json', JSON.stringify(best, null, 1)); console.log(best);
