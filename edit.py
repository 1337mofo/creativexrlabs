# Turns the live site into the next version. Every change must match exactly once, or nothing is published
import re
def ed(name, *pairs):
    s = open(name).read()
    for a, b in pairs:
        assert s.count(a) == 1, (name, s.count(a), a)
        s = s.replace(a, b)
    open(name, 'w').write(s)
ed('app.js', ("load = [0.5, 0], x", "load = [0.5, 0.6], x"), ("pick('bridge', [0.5, 0])", "pick('bridge', [0.5, 0.6])"))
ed('space.js', ("let load = [0.5, 0],", "let load = [0.5, 0.6],"))
ed('lab.js',
   ("class Form {", "// How heavy the road is beside the load you move, which counts as 1\nconst ROAD = 4;\nclass Form {"),
   ("this.set('bridge', 0.5, 0);", "this.set('bridge', 0.5, 0.6);"),
   ("this.f[2 * node(li, lj) + 1] = 1;", """this.f[2 * node(li, lj) + 1] = 1;
    // A bridge also carries its road: a solid strip that weighs on it along its whole length
    this.road = new Uint8Array(nx * ny);
    if (bridge) for (let i = 0; i <= nx; i++) { this.f[2 * node(i, lj) + 1] += ROAD / (nx + 1); if (i < nx) this.road[i * ny + lj] = 1; }"""),
   ("(nw[e] = Math.max(", "(nw[e] = this.road[e] ? 1 : Math.max("),
   ("d.ny, 0.35)", "d.ny, 0.25)"))
ed('run.js',
   ("lanes = [], clock", "lanes = [], most = 0, clock"),
   ("  // first, two in between, and the newest", "  // the first, one in between, and the newest"),
   ("Math.round(n * .3), Math.round(n * .6), n", "Math.round(n * .4), n"),
   ("lanes = []; tries = 0; done", "lanes = []; tries = 0; most = 0; done"),
   ("said.textContent = `${tries.toLocaleString('en')} attempts${done ? '. This is the best it found.' : ' so far, and still learning.'}`;", "tell();"),
   ("  const hear = (", "  const tell = () => { said.textContent = `${tries.toLocaleString('en')} attempts${done ? ', and it has finished learning.' : ' so far, and still learning.'}${most > .5 ? ` Furthest run yet: ${most.toFixed(1)} metres.` : ''}`; };\n  const hear = ("),
   ("far.textContent = `${Math.max(0, x - .5).toFixed(1)} metres`;", "const run = Math.max(0, x - .5); if (run > most) most = run; far.textContent = `${run.toFixed(1)} metres`;"),
   ("if (wait > 1.1) {", "if (wait > 1.1) { tell();"),
   ("base = H * .84", "base = H * .87"),
   ("z = .55 + .45 * k; return { y: H * .62 + (base - H * .62) * k", "z = .4 + .6 * k; return { y: H * .58 + (base - H * .58) * k"),
   ("'#7a808c', '#a3a9b3'][i]", "'#8a909c'][i]"))
ed('run.css', ("50rem); }\n", "50rem); }\n.run-head { display: grid; gap: 1.1rem; max-width: 46rem; padding: clamp(4rem, 10vh, 7rem) var(--pad) 2.5rem; }\n"))
ed('hosts.css',
   ("min(56.25vw, 100svh); object-fit: cover", "min(56.25vw, max(20rem, 100svh - 16rem)); object-fit: contain"),
   ("color: var(--ink); }\n", """color: var(--ink); }
.film-head { display: grid; gap: 1.1rem; padding: clamp(4rem, 10vh, 7rem) var(--pad) 2.5rem; background: var(--ink); }
.film-head p { max-width: 40rem; }
@media (max-width: 680px) { .film video::cue { font-size: 1rem; } }
"""))
# The page: the shoe and horse films come first, the narrator film moves below the instruments
s = open('index.html').read()
old = re.search(r'<section class="film" id="cross">.*?</section>\n\n', s, re.S)[0]
film = re.search(r'<section class="film" id="hosts">.*?</section>\n\n', s, re.S)[0]
new = '''<section class="film" id="cross">
  <div class="film-head"><h2>Real to digital. Digital to real.</h2><p class="lead" id="who-text">Show customers every version, and let them choose before you make one.</p></div>
  <video id="who-film" controls muted loop playsinline preload="none" poster="business.jpg" width="1280" height="720" aria-label="A shopkeeper turns one white running shoe into a ring of coloured ones, and a customer picks the orange pair."><source src="business.mp4" type="video/mp4"><track kind="captions" src="business.vtt" srclang="en" label="English" default></video>
  <div class="film-text">
    <div><p class="read">These films were made with AI, to show the idea. The five tools below really work.</p></div>
    <div class="row" id="who"><button data-film="business" aria-pressed="true">One shoe, every colour</button><button data-film="cross" aria-pressed="false">A horse and a lamp</button><a class="btn" href="#enquire">What shall we bring across?</a></div>
  </div>
</section>

'''
s = s.replace(old, '').replace(film, new).replace('<section class="make"', film + '<section class="make"')
open('index.html', 'w').write(s)
head = '<h2>Run</h2><p class="lead">Nobody animated this animal. It started by falling over, and it is teaching itself to run on your device, right now.</p>'
ed('index.html',
   (head, ''),
   ('  <canvas id="race"', '  <div class="run-head">' + head + '</div>\n  <canvas id="race"'),
   ('<script src="app.js" defer></script>', '<script src="app.js" defer></script>\n<script src="who.js" defer></script>'),
   ('The software strips away the material that does the least work.', 'It grows a structure around it, from only the material that does the work.'),
   ('This is a flat model with one load.', 'This is a flat model: the bridge carries its road and one load, the bracket one load.'))
open('business.vtt', 'w').write("""WEBVTT

00:01.000 --> 00:04.300
One shoe. One sample!

00:06.400 --> 00:11.000
Now it's every colour, before you've made a single one!

00:15.500 --> 00:19.200
They choose. Then you make it!

00:21.100 --> 00:25.000
You bring the product. We'll bring it across!
""")
open('who.js', 'w').write("""'use strict';
// Two short films about crossing between real and digital: silent while on screen, and the buttons change film, captions and words
(() => {
  const film = document.getElementById('who-film'), text = document.getElementById('who-text'), row = document.getElementById('who');
  const about = {
    business: ['Show customers every version, and let them choose before you make one.', 'A shopkeeper turns one white running shoe into a ring of coloured ones, and a customer picks the orange pair.'],
    cross: ['A real thing can come alive on a screen, and a drawing can end up on your desk.', 'A wooden horse goes through a sheet of glass and becomes digital, and a drawn lamp comes back through it as a real one.']
  };
  // own: the visitor has stopped it, so it does not start again by itself
  let mine = false, seen = false, own = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = () => film.play().catch(() => {});
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { mine = !film.paused; film.pause(); } else if (!own) play(); }, { threshold: .3 }).observe(film);
  film.addEventListener('pause', () => { if (!mine && seen) own = true; mine = false; });
  film.addEventListener('play', () => { own = false; });
  row.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const n = b.dataset.film;
    for (const x of row.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b);
    text.textContent = about[n][0]; film.setAttribute('aria-label', about[n][1]);
    film.poster = n + '.jpg'; film.querySelector('track').src = n + '.vtt'; film.querySelector('source').src = n + '.mp4';
    film.load(); play();
  });
})();
""")
ed('.github/check.mjs',
   ("await shot('8-film');", "await shot('8-film'); await go('#cross', 1500); await shot('11-cross');"),
   ("  await chrome.close();", """  const who = () => page.evaluate(() => { const v = document.getElementById('who-film'); return { file: v.currentSrc, at: v.currentTime, length: v.duration, paused: v.paused, captions: v.textTracks[0].cues?.length, high: v.clientHeight }; });
  await page.evaluate(() => document.querySelector('#cross').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(4000); report.who = [await who()];
  await page.click('[data-film=cross]'); await page.waitForTimeout(4000); report.who.push(await who());
  await chrome.close();"""))
