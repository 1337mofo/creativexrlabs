# Turns the version called next into the following one. Every change must match exactly once, or nothing is published
import os
here = os.path.dirname(os.path.abspath(__file__)); part = lambda n: open(os.path.join(here, n)).read()
def ed(name, *pairs):
    s = open(name).read()
    for a, b in pairs:
        if a.startswith('FROM '): i = s.index(a[5:]); a = s[i:s.index(b[0], i)]; b = b[1]
        assert s.count(a) == 1, (name, s.count(a), a[:80])
        s = s.replace(a, b)
    open(name, 'w').write(s)
# Run: a machine on a test bench, with every attempt on a chart
ed('run.js',
   ('FROM   const limb = (p', ('  const tick = t =>', part('draw.js'))),
   ("first: all[size >> 1].g };", "first: all[size >> 1].g, marks: all.map(e => e.s) };"),
   ("plain: l.round === 1 ? r.first : null,", "plain: l.round === 1 ? r.first : null, marks: r.marks,"),
   ("found = [], tries = 0,", "found = [], rounds = [], tries = 0,"),
   ("found = []; lanes = [];", "found = []; rounds = []; lanes = [];"),
   ("tries = d.tries; done = d.done;", "tries = d.tries; done = d.done; rounds.push(d.marks);"),
   (", dust = [], loop", ", loop"), (" dust = []; };", " };"),
   ('FROM { const was = r.body.touch', (' if (r.body.down) r.over', 'r.body.step();')),
   ("dust = dust.filter(e => (e.t += dt, e.y += dt * .25, e.t < .5)); ", ""),
   ("// Run: an animal that was never taught to run.", "// Run: a legged machine that was never taught to run."),
   ("race the runners it has found so far", "show the machine, its earlier attempts and the learning"))
# Form: a bridge over a gorge with a truck, and a shelf bracket on a wall
ed('app.js',
   ("  const paint = () => {\n    g.clearRect(0, 0, 880, 500); g.fillStyle = '#0b0d10'; g.fillRect(0, 0, 880, 500);", part('scene.js') + "  const paint = () => {\n    behind();"),
   ("px.data[o] = 236; px.data[o + 1] = 234; px.data[o + 2] = 228;", "px.data[o] = 34; px.data[o + 1] = 52; px.data[o + 2] = 74;"),
   ("FROM     g.fillStyle = '#6f7a8c';", ("  };\n  const limit", "    front();\n")),
   ("FROM   const limit", ("  // One request at a time", "  const limit = () => { const b = kind === 'bridge'; load = [Math.max(b ? 0.08 : 0.35, Math.min(b ? 0.92 : 1, load[0])), b ? ROADY : SHELF]; };\n")),
   (", ArrowUp: [0, -0.08], ArrowDown: [0, 0.08]", ""),
   ("pick('bracket', [1, 0.5])", "pick('bracket', [0.95, 0])"))
ed('index.html',
   ("Nobody animated this animal. It started by falling over, and it is teaching itself to run on your device, right now.", "Nobody programmed this machine to run. It is working it out by trial and error, on your device, right now."),
   ("Animals racing. The orange one is the best runner found so far, the grey ones are its earlier attempts.", "A simulated four-legged machine on a test bench. Above it, a chart of every attempt so far. Thin outlines show its earlier attempts."),
   ("This is a simple flat animal that is rewarded for distance and for staying on its feet, not for grace.", "Early attempts fall, and those failures are what it learns from. This is a simple flat model, rewarded for distance and for staying on its feet and charged for effort."),
   ("Drag the orange load. It grows a structure around it, from only the material that does the work.", "Drag the orange truck across the bridge, or the weight along the shelf. The structure that carries it grows again in front of you."),
   ("Move the load with the arrow keys.", "Move the load with the left and right arrow keys."), ("Wall bracket</button>", "Shelf bracket</button>"),
   ("We make digital products from real things, and real products from things that exist only on a screen. Try five working tools below. What you draw", "From digital idea to real product, or real product to digital asset: Creative XR Labs is the answer. Try five working tools below. What you draw"),
   ("A cross reality studio. We make digital products from real things, and real products from things that exist only on a screen. Try five", "From digital idea to real product, or real product to digital asset. Creative XR Labs is a cross reality studio. Try five"),
   ('content="Five working AI instruments that run on your own device. Watch one learn to run."', 'content="From digital idea to real product, or real product to digital asset. Try five working AI tools."'))
