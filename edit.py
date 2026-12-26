# Turns the version before into this one. Run inside a copy of the site
import re, shutil, os
here = os.path.dirname(os.path.abspath(__file__))
for n in ('scan.js', 'space.js', 'memory.js'): shutil.copy(here + '/' + n, n)
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)
def cut(s, a, b, new): i = s.index(a); return s[:i] + new + s[s.index(b, i):]
def one(s, a, b): assert s.count(a) == 1, (a, s.count(a)); return s.replace(a, b)

h = rd('index.html')
h = one(h, "img-src 'self' blob: data:;", "img-src 'self' blob: data:; media-src 'self' blob:;")
h = one(h, '<script src="run.js" defer></script>', '<script src="run.js" defer></script>\n<script src="memory.js" defer></script>')
h = cut(h, '<section class="space" id="space">', '<section class="enquire"', '''<section class="space" id="space">
  <canvas id="room" tabindex="0" role="application" aria-label="The object rebuilt in three dimensions. Turn it with the left and right arrow keys."></canvas>
  <div class="say">
    <h2>Scan</h2>
    <p class="lead">A short film goes in. A 3D object comes out.</p>
    <canvas id="scan-film" width="400" height="300" role="img" aria-label="The film being read, with its background dimmed"></canvas>
    <p>Each picture shows where the object cannot be, and that part is cut away. After 36 pictures only the object is left, and it takes its colours from the film.</p>
    <p class="read" id="room-read" role="status">Waiting to start</p>
    <div class="row"><label class="file"><input type="file" id="scan-own" accept="video/*"><span>Use my own film</span></label><button id="scan-again">Run the sample again</button><button id="scan-save" disabled>Download the 3D file</button></div>
    <div class="row"><button data-look="0" aria-pressed="true">Colour</button><button data-look="1" aria-pressed="false">Shape</button><button data-look="2" aria-pressed="false">Points</button><button id="turn-left">Turn left</button><button id="turn-right">Turn right</button><button class="pause">Pause motion</button><button id="enter-vr" hidden>Enter in my headset</button><button id="enter-ar" hidden>Place it in my room</button></div>
    <p class="read">For your own film: keep the camera still, use a plain background, and turn one object round once. The film stays on your device.</p>
    <p class="read">This basic method cannot see into hollows. Full photogrammetry also matches surface detail between pictures. The sample film shows a <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe">digital shoe by Shopify</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, turned into pictures by us.</p>
  </div>
</section>

<section class="memory" id="memory">
  <div class="memory-head"><h2>Memory</h2><p class="lead">How an AI agent remembers. Every note becomes a point, and notes that mean similar things settle near each other.</p></div>
  <svg id="graph" role="img" aria-label="A graph of 24 notes, joined by lines where their meaning is close"></svg>
  <div class="memory-text">
    <div>
      <form id="recall"><label>Ask it something, or give it something new to remember<input id="question" maxlength="140" autocomplete="off"></label><div class="row"><button>Ask</button><button type="button" id="remember">Remember this</button></div></form>
      <div class="row asks"><button data-ask>How should we pack the lamps?</button><button data-ask>Can we give a lower price?</button><button data-ask>Why did the print go wrong?</button></div>
      <p class="key"><span class="fact">Facts</span><span class="event">Things that happened</span><span class="skill">How to do things</span></p>
    </div>
    <div><h3>What the agent is handed</h3><ol id="handed"></ol><p class="read" id="memory-read" role="status">Waiting to start</p></div>
    <p class="read">An agent cannot read its whole past before every answer. It looks up the few notes that matter and reads those. This memory belongs to an invented lamp workshop. A 2 MB language model by <a href="https://huggingface.co/minishlab/potion-base-2M">Minish Lab</a> places the notes on your device, and nothing you type leaves it. It is small, so it sometimes picks a wrong note. <a class="next" href="#enquire">Need an agent that remembers your business? Tell us about it</a></p>
  </div>
</section>

''')
wr('index.html', h)

a = rd('app.js'); a = cut(a, '/* Memory */', '/* Enquiries */', ''); wr('app.js', a.replace('the turning bridge', 'the turning object'))
l = rd('lab.js')
l = cut(l, '/* 3. MEMORY', "if (typeof module", '')
l = one(l, 'Form, Memory, SHAPES', 'Form, SHAPES')
l = cut(l, '    memory() {', '  };\n  const go', '')
l = one(l, ": kind === 'form' ? new Form(d.nx, d.ny, 0.25) : new Memory(d.size, d.seed)", ': new Form(d.nx, d.ny, 0.25)')
l = one(l, '    if (d.rgb) tool.learn(d.rgb);\n', '')
l = one(l, 'the three instruments', 'Sketch and Form'); l = one(l, 'let tool = null, kind = \'\', run = false, last = 0, turn = 0;', "let tool = null, kind = '', run = false, turn = 0;")
wr('lab.js', l)
open('space.css', 'a').write('''
#scan-film { width: min(100%, 20rem); height: auto; border-radius: .75rem; background: var(--panel); }
.space { min-height: max(100svh, 54rem); }
.space .say { max-width: 27rem; gap: .9rem; }
.space .say a, .space .say label { pointer-events: auto; }
.space h2 + .lead { margin-bottom: .2rem; }
@media (max-width: 1000px) { .space { padding-top: 62vh; } }
.memory { padding: clamp(4rem, 10vh, 8rem) var(--pad); display: grid; gap: clamp(1.5rem, 4vh, 2.5rem); }
.memory-head { display: grid; grid-template-columns: 4fr 8fr; gap: 1rem clamp(2rem, 5vw, 5rem); align-items: end; }
.memory-head .lead { max-width: 38rem; }
#graph { display: block; width: 100%; max-height: 82svh; background: var(--panel); border-radius: 1.5rem; font: 500 15px Archivo, Arial, sans-serif; }
#graph text { fill: #c9ced6; }
#graph .thread { stroke: #4a5462; }
#graph .note { cursor: pointer; }
#graph .note circle { stroke: var(--panel); stroke-width: 3; transition: r .3s; }
#graph .fact circle { fill: #8fb4cc; } #graph .event circle { fill: #e9c46a; } #graph .skill circle { fill: #7fd1a4; }
#graph.asking .note:not(.lit) { opacity: .45; }
#graph .lit circle { r: 14px; } #graph .lit text { fill: #fff; font-weight: 700; }
#graph .mine circle { stroke: var(--paper); }
#graph .ray { fill: none; stroke: var(--hot); stroke-width: 3; stroke-dasharray: 1; animation: reach .7s ease-out both; }
#graph .asked path { fill: var(--hot); }
@keyframes reach { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.memory-text { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem clamp(2rem, 5vw, 5rem); }
.memory-text > div { display: grid; gap: 1.1rem; align-content: start; }
.memory-text > .read { grid-column: 1 / -1; max-width: 62rem; }
.memory-text .next { color: var(--paper); }
#recall { justify-items: stretch; }
#handed { padding-left: 0; list-style: none; display: grid; gap: .7rem; min-height: 8rem; }
#handed li { display: grid; grid-template-columns: 3.4rem 1fr; font-size: 1.1rem; line-height: 1.35; }
#handed b { color: var(--hot); font-variant-numeric: tabular-nums; }
.memory h3 { font-size: 1.4rem; }
.key { display: flex; flex-wrap: wrap; gap: .4rem 1.4rem; font-size: .95rem; }
.key span::before { content: ''; display: inline-block; width: .75rem; height: .75rem; border-radius: 50%; margin-right: .5rem; background: #8fb4cc; }
.key .event::before { background: #e9c46a; } .key .skill::before { background: #7fd1a4; }
@media (max-width: 800px) { .memory-head, .memory-text { grid-template-columns: minmax(0, 1fr); } #graph { max-height: none; } }
@media (prefers-reduced-motion: reduce) { #graph .ray { animation: none; } }
''')
