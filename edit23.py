# v22 -> v23. Run inside the site's folder. Each tool fits on one screen with its controls
def sub(f, pairs, end=''):
    t = open(f, encoding='utf8').read()
    for a, b in pairs:
        assert t.count(a) == 1, (f, t.count(a), a[:70]); t = t.replace(a, b)
    open(f, 'w', encoding='utf8').write(t + end)
def cut(t, a, b):
    i = t.index(a); return t[i:t.index(b, i)]
h = open('index.html', encoding='utf8').read()
worlds = cut(h, '<div class="row"><button data-world="earth"', '<a class="next" href="#enquire">Have something')
now = cut(h, '    <div class="row"><button id="scan-save"', '    <div class="row"><button data-look="0"')
look = cut(h, '    <div class="row"><button data-look="0"', '    <p class="read">For your own film')
own = cut(h, '    <p class="read">For your own film', '    <a class="next" href="#enquire">Have an idea')
sub('index.html', [
  (cut(h, '    <div><p class="big" id="race-far">', '<a class="next" href="#enquire">Have something'), '    <div>'),
  ('  <div class="run-text">\n', '  <div class="run-bar"><div><p class="big" id="race-far">Learning</p><p class="read" id="race-read">Waiting to start</p></div>' + worlds + '</div>\n  <div class="run-text">\n'),
  ('It is working it out by trial and error, on your device, right now.', 'It is working it out by trial and error, on your device, right now. The same method can tune a robot, a game character or a machine before anything is built.'),
  (now + look + own, look.replace('class="row"', 'class="row looks"') + now + '    <details><summary>How it works, and using your own film</summary>' + own.strip() + '</details>\n'),
  ('This is a flat model: the bridge', 'The figure compares it with a plain slab or bar of the same weight, in the same simulation. This is a flat model: the bridge'),
  ('How an AI agent remembers. Every note becomes a point, and related notes settle near each other.', 'An AI agent that knows a business. Ask it something: it finds the notes that matter, and says so when it does not know.'),
  ('<button data-ask>Why did the print go wrong?</button>', '<button data-ask>Why did the print go wrong?</button><button data-ask>What is the weather on Mars?</button>'),
  ('<button id="film-stop">Play</button>', '<button id="film-stop">Play</button><button id="film-full">Full screen</button>'),
  ('your object, your machine or your story.</p></div>\n  </div>\n', '''your object, your machine or your story.</p></div>
  </div>
  <div class="sample">
    <h3>What a small project looks like</h3>
    <ol><li><b>You send</b>One sentence: a watering can that looks like a bird.</li><li><b>You get back</b>A picture, a film of it turning, a 3D model and a file for a 3D printer. <a href="#space">See all four below</a>.</li><li><b>Then, together</b>We hollow it, test that it pours, and decide whether to make one or a thousand.</li></ol>
    <p>A sample we made for ourselves, not for a client.</p>
  </div>
''')])
sub('style.css', [], '''
.sample { margin-top: clamp(3rem, 7vh, 5rem); } .sample h3 { font-size: 1.9rem; }
.sample ol { list-style: none; padding: 0; margin: 1.6rem 0 1.2rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 1.5rem clamp(2rem, 4vw, 4rem); font-size: 1.15rem; } .sample b { display: block; margin-bottom: .3rem; }
@media (max-width: 1000px), (pointer: coarse) { .row button, .row .file span, .steps button { min-height: 2.75rem; } .next, .direct a { display: inline-block; padding: .65rem 0; } }
''')
sub('run.css', [], '''
.run-head { max-width: none; padding: clamp(2rem, 6vh, 4rem) var(--pad) 1.2rem; } .run-head .lead { max-width: 46rem; }
#race { height: clamp(15rem, 100svh - 25rem, 42rem); }
.run-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem 3rem; padding: 1.2rem var(--pad) 0; } .run-bar .big { color: var(--hot); font-size: clamp(1.7rem, 3vw, 2.6rem); } .run-bar .read { margin-top: .4rem; }
@media (min-width: 1001px) { .run-head { display: grid; grid-template-columns: 4fr 8fr; align-items: end; } }
''')
sub('space.css', [], '''
.space details { pointer-events: auto; color: var(--grey); font-size: .95rem; } .space summary { cursor: pointer; padding: .4rem 0; } .space[data-now="0"] .looks, .space[data-now="1"] .looks, .space[data-now="2"] .looks { display: none; }
@media (min-width: 1001px) {
  .space { min-height: max(calc(100svh - 4.5rem), 46rem); padding-top: 2rem; padding-bottom: 2rem; }
  .now { min-height: 14.5rem; } .space[data-now="3"] .now, .space[data-now="4"] .now { min-height: 5rem; }
  .space[data-now="1"] #scan-film, .space[data-now="2"] #scan-film { bottom: 1rem; width: min(50vw, 46rem, 100svh - 12rem); }
  .space[data-now="3"] #scan-film, .space[data-now="4"] #scan-film { position: absolute; top: 0; left: calc(100vw - 2 * var(--pad) - 14rem); width: 13rem; }
  .memory { grid-template-rows: auto auto 1fr auto; } .memory-text { display: contents; } #graph { grid-row: 2 / span 2; grid-column: 1; }
  .memory-text > div { grid-column: 2; }
}
@media (max-width: 1000px) {
  .space { display: grid; grid-template-columns: minmax(0, 1fr); gap: .9rem; min-height: 0; padding: 3.5rem var(--pad) 3rem; } .space .say, .now { display: contents; }
  .space h2 { grid-row: 1; } .space .lead { grid-row: 2; } .steps { grid-row: 4; } .now [data-text] { grid-row: 5; } #room-read { grid-row: 6; } .space .looks { grid-row: 7; } .space .row:not(.looks) { grid-row: 8; } .space details { grid-row: 9; } .space .next { grid-row: 10; }
  .space .row, .space .read { max-width: none; }
  #room { position: static; grid-row: 3; grid-column: 1; height: 42svh; }
  #scan-film { grid-row: 3; grid-column: 1; z-index: 1; pointer-events: none; align-self: end; justify-self: end; width: 30%; }
  .space[data-now="1"] #scan-film, .space[data-now="2"] #scan-film { position: static; width: 100%; height: 42svh; max-height: none; }
  .space[data-now="0"] [data-text]:first-of-type { grid-row: 3; grid-column: 1; align-self: center; z-index: 1; pointer-events: none; }
  .now .typed { font-size: 1rem; margin-bottom: 0; } .now .typed + p { display: none; }
  .memory-text { display: contents; } .memory-text > div:first-child { order: 1; } #graph { order: 2; } .memory-text > div:nth-child(2) { order: 3; } .memory-text > .read { order: 4; } #handed { min-height: 0; }
}
#handed .none { display: block; }
''')
sub('hosts.css', [], '''@media (max-width: 680px) { .film video::cue { font-size: .8rem; } }
''')
sub('hosts.js', [("  stop.onclick =", """  document.getElementById('film-full').onclick = () => { if (film.requestFullscreen) film.requestFullscreen().catch(() => {}); else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen(); };
  // After a jump the browser can leave the old caption standing under the new one
  film.addEventListener('seeked', () => { const t = film.textTracks[0]; if (t && t.mode === 'showing') { t.mode = 'hidden'; t.mode = 'showing'; } });
  stop.onclick =""")])
sub('field.js', [("  if (!gl) return;\n", "  if (!gl) return;\n  cv.addEventListener('webglcontextlost', () => { rest = true; cv.style.visibility = 'hidden'; idle(); });\n")])
sub('space.js', [
  ("say('The 3D view stopped. Reload the page to bring it back.'))", "{ cv.style.visibility = 'hidden'; say('The 3D view stopped. Reload the page to bring it back.'); })"),
  ("[0, 1 - innerHeight * 0.7 / b.height]", "[0, 0]"), ("innerHeight * 0.42)), k =", "b.height * 0.92)), k ="),
  ("if (done) { step(3); setLook(0); } else build();", "if (done) { step(3); setLook(0); say(`Done. ${(mesh.tri.length / 3).toLocaleString('en')} triangles. Drag it to turn it.`); } else build();"),
  ("later(3200, () => { open(1); later(5200, () => { open(2); later(calm ? 2500 : 5600, build);", "later(2400, () => { open(1); later(3800, () => { open(2); later(calm ? 2500 : 3900, build);")])
sub('lab.js', [("  reset() {", """  // The plain alternative: a solid slab or bar of the same weight, with the same load on it. Gives how far it bends
  bar() {
    const { nx, ny, kind, load } = this, b = new Form(nx, ny, this.volume), t = Math.round(ny * this.volume), bridge = kind === 'bridge', top = bridge ? ny - t : Math.max(0, Math.min(ny - t, Math.round(load[1] * ny) - (t >> 1)));
    b.set(kind, load[0], bridge ? top / ny : load[1]); b.x.fill(0); for (let i = 0; i < nx; i++) b.x.fill(1, i * ny + top, i * ny + top + t);
    b.solve(); return b.f.reduce((s, f, i) => s + f * b.u[i], 0);
  }
  reset() {"""),
  ("  let tool = null, run = false, turn = 0;", "  let tool = null, run = false, turn = 0, plain = 0;"),
  ("    tool.step(); run =", "    const bend = tool.step(); if (tool.iter === 6) plain = tool.bar(); run ="),
  ("gain: tool.gain, load", "gain: tool.iter < 6 ? 0 : plain / bend, load")])
sub('app.js', [("as stiff as a plain sheet of the same weight, $", "as stiff as a ${d.kind === 'bridge' ? 'flat slab' : 'straight bar'} of the same weight, $")])
sub('memory.js', [
  ("euros for the lamps.', 0]", "euros for the lamps.', 0, 'money cost pay']"), ("safety certificate.', 0]", "safety certificate.', 0, 'safe law']"), ("weekday mornings only.', 0]", "weekday mornings only.', 0, 'day days deliver when']"),
  ("because the material was damp.', 1]", "because the material was damp.', 1, 'wrong']"), ("six hours before printing.', 2]", "six hours before printing.', 2, 'wrong failed']"),
  ("We refunded a customer whose lamp cable stopped working.', 1]", "We refunded a shopper whose lamp cable stopped working.', 1, 'money back']"),
  ("['Show colours', 'Show colour samples under the customer’s own lights.', 2]", "['The customer', 'Our customer is a design museum. It wants fifty desk lamps for a new exhibition.', 0]"),
  ("a => a.name + ' ' + a.note)", "a => a.name + ' ' + a.note + ' ' + (a.tags || ''))"),
  ("const WORDS = 0.4;", "const WORDS = 0.4;\n// Below this a note does not answer the question, and an agent should say so instead of guessing\nconst KNOWN = 0.3, ALSO = 0.25;\nconst fit = hits => hits[0].s < KNOWN ? [] : hits.filter(h => h.s >= ALSO);"),
  ("NOTES, recall, dot }", "NOTES, recall, dot, fit }"),
  ("H = tall ? 700 : 620", "H = tall ? 480 : 620"),
  ("/ 3, y = m.reduce((a, o) => a + o.y, 0) / 3 - 34", "/ m.length, y = m.reduce((a, o) => a + o.y, 0) / m.length - 34"),
  ("const add = (name, note, kind, x, y) => {", "const add = (name, note, kind, x, y, tags) => {"), ("o = { name, note, kind, v, x, y, e }", "o = { name, note, kind, v, x, y, e, tags }"),
  ("NOTES.forEach(([a, b, c], i) => add(a, b, c, ", "NOTES.forEach(([a, b, c, d], i) => add(a, b, c, "), ("H * (0.5 + 0.42 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 24))))", "H * (0.5 + 0.42 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 24)), d))"),
  ("const answer = text => {", "const answer = (text, asked) => {"),
  ("    const hits = recall(all, q, 3, text); rays", """    if (asked && tall) svg.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    const hits = fit(recall(all, q, 3, text));
    if (!hits.length) {
      rays.replaceChildren(); ask = null; svg.classList.add('asking'); all.forEach(o => o.e.classList.remove('lit'));
      const li = document.createElement('li'); li.className = 'none'; li.textContent = 'Nothing. No note answers that, so the agent should say it does not know.'; list.replaceChildren(li);
      read.textContent = `Compared the question with ${all.length} notes. None came close enough.`; return;
    }
    rays"""),
  ("picked the three that fit best, by meaning", "kept what fits, by meaning"),
  ("answer(box.value); });", "answer(box.value, true); });"), ("answer(b.textContent); }; });", "answer(b.textContent, true); }; });")])
