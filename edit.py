# The next version: edit1.py makes "Idea to object", the films and the memory. Here: Sketch that predicts any drawing, and clearer Run, Form and Memory
import os, re, shutil, subprocess
here = os.path.dirname(os.path.abspath(__file__)); subprocess.run(['python3', here + '/edit1.py'], check=True); shutil.copy(here + '/sketch.js', 'sketch.js')
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)
def ed(p, *pairs):
    s = rd(p)
    for a, b in pairs: assert s.count(a) == 1, (p, a[:60], s.count(a)); s = s.replace(a, b)
    wr(p, s)
def cut(p, a, b, new=''): s = rd(p); i = s.index(a); wr(p, s[:i] + new + s[s.index(b, i):])
cut('index.html', '<section class="tool" id="sketch">', '<section class="tool flip" id="form">', '''<section class="tool" id="sketch">
  <div class="say">
    <h2>Sketch</h2>
    <p class="lead">Draw anything. AI predicts what it is, and changes its mind as you add lines.</p>
    <p>It has no list of shapes to choose from. It reads your lines, tells you which ones gave it away, and says what your drawing could become as a real product.</p>
    <p class="use">Each time you pause, the drawing goes to an open AI model running at Cloudflare. We keep no copy.</p>
    <a class="next" href="#enquire">Have a sketch worth making? Tell us about it</a>
  </div>
  <div class="stage">
    <div class="pad"><canvas id="pad" width="640" height="640" role="img" aria-label="Drawing area. Use the example button if you cannot draw here."></canvas><p class="hint" id="pad-hint">Draw here</p></div>
    <div class="side">
      <div><p class="verdict" id="verdict" aria-live="polite">Draw anything</p><p class="read" id="see-trail"></p></div>
      <div id="seen" hidden><p id="see-why"></p><h3>It could become</h3><p id="see-product"></p><h3>Made like this</h3><p id="see-make"></p><h3>Or did you mean</h3><p id="see-other"></p></div>
      <p class="read" id="sketch-read"></p>
      <div class="row"><button id="pad-example">Draw one for me</button><button id="pad-clear">Clear</button></div>
    </div>
  </div>
</section>

''')
ed('index.html', ("default-src 'self';", "default-src 'self'; connect-src 'self' https://see.creativexrlabs.com;"),
  ('Try five working tools below. What you draw or open stays on your device.</p>', 'Try five working tools below.</p>'),
  ('What you draw or open stays on your device.</p></footer>', 'Pictures and films you open stay on your device. A drawing in Sketch is sent to be read, and not kept.</p></footer>'),
  ('<script src="field.js" defer></script>', '<script src="sketch.js" defer></script>\n<script src="field.js" defer></script>'),
  ('Thin outlines show', 'Faint copies show'), ('and for staying on its feet and charged', 'and for staying up on its feet, and charged'))
cut('app.js', '/* Sketch */', '/* Form */')
ed('app.js', ("const seed = () => Math.floor(Math.random() * 1e9);\n", ''), ('Math.max(b ? 0.08 : 0.35,', 'Math.max(b ? 0.08 : 0.6,'))
cut('lab.js', '// Repeatable random numbers', '/* 2. FORM'); s = rd('lab.js')
s = s[:s.index("if (typeof module")] + '''if (typeof module !== 'undefined') module.exports = { Form, KE };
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
'''
wr('lab.js', s.replace('/* 2. FORM: ', '/* FORM: ').replace('Sketch and Form', 'Form'))
# The truck weighs as much as the road, so moving it visibly changes the arch
ed('lab.js', ('const ROAD = 4;', 'const ROAD = 1;'), ('bridge ? 0.08 : 0.35', 'bridge ? 0.08 : 0.6'))
# Run: reward it for staying tall, show its past as faint copies of itself, and let the chart speak
cut('run.js', '  const outline = ', '  const machine = '); cut('run.js', '    // the whole of what it knows', '    lanes.forEach(')
ed('run.js', ('let n = secs / DT; while (n-- > 0 && !b.down) b.step();', 'let n = secs / DT, low = 0; const tall = .85 * world.legs; while (n-- > 0 && !b.down) { b.step(); low += Math.max(0, tall - b.p[5]) + Math.max(0, tall - b.p[1]); }'),
  ('- b.work * .02 : -9', '- b.work * .02 - low * DT * 6 : -9'), ('with a price for effort and for falling', 'with a price for effort, for crouching and for falling'),
  ("now ? machine(b, b.down) : outline(b, i ? '#8a909c' : '#646b77');", "c.globalAlpha = now ? 1 : i ? .3 : .16; machine(b, b.down || !now);"),
  ("say('Every attempt so far, better ones higher',", "say(small ? 'Every attempt. Orange: best of each round' : 'Every attempt is a dot, and higher is better. Orange: the best of each round',"),
  ('wide = small ? W - 2 * pad : W * .56 - pad', 'wide = W - 2 * pad'), ('far.textContent = `${run', 'far.textContent = `This run: ${run'))
ed('run.css', ('clamp(24rem, 78svh, 50rem)', 'clamp(22rem, 56svh, 44rem)'), ('clamp(4rem, 10vh, 7rem) var(--pad) 2.5rem', 'clamp(3rem, 7vh, 5rem) var(--pad) 1.5rem'))
ed('hosts.css', ('min(56.25vw, max(20rem, 100svh - 16rem))', 'min(56.25vw, max(18rem, 68svh))'), ('.film { position: relative; background: #000; }', '.film { position: relative; background: var(--ink); }'), ('.film-text button[aria-pressed=true] { background: var(--hot); color: var(--ink); }\n', ''), ('.film-head p { max-width: 40rem; }', '.film-head p { max-width: 46rem; text-wrap: balance; }'))
open('style.css', 'a').write('''
#seen { display: grid; gap: .3rem; } #seen h3 { font-size: .95rem; color: var(--grey); font-stretch: 100%; letter-spacing: 0; margin-top: .7rem; } #seen p { line-height: 1.4; }
#verdict::first-letter { text-transform: uppercase; }
''')
open('space.css', 'a').write('''
#graph text { fill: #e4e7eb; } #graph .thread { stroke: #38414d; }
@media (min-width: 1001px) {
  .memory { grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); align-items: start; } .memory-head { grid-column: 1 / -1; }
  .memory-text { grid-template-columns: minmax(0, 1fr); gap: 1.6rem; }
}
@media (max-width: 700px) { #graph.asking .note:not(.lit) text { opacity: 0; } }
''')
# Pictures of Sketch too, with a made-up answer, because the reader only answers the real site
ed(here + '/build/shoot.mjs', ("await p.goto('http://localhost:8000/site/');", "await p.evaluateOnNewDocument(() => { const f = window.fetch; window.fetch = (u, o) => String(u).includes('see.creative') ? Promise.resolve(new Response(JSON.stringify({ sees: 'a steaming mug', why: 'The oval rim, the side handle and two rising wisps.', product: 'hand-thrown stoneware mug', make: 'Throw it in stoneware clay, then glaze and fire it.', other: 'a paint pot' }))) : f(u, o); }); await p.goto('http://localhost:8000/site/');"),
  ("await go('#truss');", "await go('#sketch'); await p.click('#pad-example'); await wait(6000); await snap('sketch'); await go('#truss');"))
