# From an idea to a print: the section that was Scan now shows the whole way, with an object invented for it
import os, subprocess
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run(['patch', '-p0', '-i', here + '/code.diff'], check=True)
s = open('index.html', encoding='utf-8').read(); a = s.index('<section class="space" id="space">'); b = s.index('<section class="memory"', a)
s = s[:a] + '''<section class="space" id="space" data-now="0">
  <canvas id="room" tabindex="0" role="application" aria-label="The object in three dimensions. Turn it with the left and right arrow keys."></canvas>
  <div class="say">
    <h2>Idea to object</h2>
    <p class="lead">One sentence becomes a picture, a film, a 3D model and a file for the printer.</p>
    <ol class="steps"><li><button data-step>Idea</button></li><li><button data-step>Prompt</button></li><li><button data-step>Film</button></li><li><button data-step>3D model</button></li><li><button data-step>Print</button></li></ol>
    <div class="now">
      <canvas id="scan-film" width="400" height="300" role="img" aria-label="An invented watering can shaped like a bird, turning round once"></canvas>
      <div data-text><p class="quote">“A watering can that looks like a bird.”</p></div>
      <div data-text hidden><p class="typed">One small watering can shaped like a plump, friendly bird. Coral body with a flat base. A long yellow beak that is the pouring spout. A thick navy loop handle that rises like a tail. Thick simple shapes, no thin parts.</p><p>The idea, written so that an image model can picture it.</p></div>
      <div data-text hidden><p>A video model turns the picture round once. Nobody has made this object, and no camera filmed it.</p></div>
      <div data-text hidden><p>Your device cuts the model out of the film: each picture shows where the object cannot be, and that part goes.</p></div>
      <div data-text hidden><p>Sliced into layers and built from the bottom up. This print is solid. Hollowing it so that it holds water, and testing it, is the part where you want people.</p></div>
    </div>
    <p class="read" id="room-read" role="status">Waiting to start</p>
    <div class="row"><button id="scan-save" disabled>Download the 3D model</button><button id="print-save" disabled>Download the print file</button><button id="scan-again">Start again</button><label class="file"><input type="file" id="scan-own" accept="video/*"><span>Use my own film</span></label></div>
    <div class="row"><button data-look="0" aria-pressed="true">Colour</button><button data-look="1" aria-pressed="false">Shape</button><button data-look="2" aria-pressed="false">Points</button><button id="turn-left">Turn left</button><button id="turn-right">Turn right</button><button class="pause">Pause motion</button><button id="enter-vr" hidden>Enter in my headset</button><button id="enter-ar" hidden>Place it in my room</button></div>
    <p class="read">For your own film: keep the camera still, use a plain background, and turn one object round once. The film stays on your device. This basic method cannot see into hollows. The picture and film were made in advance with AI; the 3D model and the print file are made while you watch.</p>
    <a class="next" href="#enquire">Have an idea that should exist? Tell us about it</a>
  </div>
</section>

''' + s[b:]
open('index.html', 'w', encoding='utf-8').write(s)
open('space.css', 'a').write('''
.steps { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .3rem 1.2rem; }
.steps button { background: none; color: var(--grey); padding: .5rem 0; border-radius: 0; border-bottom: 3px solid var(--line); font-size: 1rem; }
.steps button:hover { color: var(--paper); }
.steps button[aria-current=step] { color: var(--paper); border-color: var(--hot); }
.now { display: grid; gap: .9rem; align-content: end; min-height: 21rem; }
.now .quote { font: 600 clamp(1.8rem, 3.4vw, 2.9rem)/1.12 Archivo, Arial, sans-serif; }
.now .typed { font-size: 1.15rem; line-height: 1.45; color: var(--paper); margin-bottom: .8rem; }
.space[data-now="0"] #scan-film { display: none; }
.space[data-now="1"] #scan-film, .space[data-now="2"] #scan-film { position: absolute; left: calc(100% + 5vw); bottom: 4rem; width: min(50vw, 46rem); max-width: none; }
@media (max-width: 1000px) {
  .space[data-now="1"] #scan-film, .space[data-now="2"] #scan-film { left: 0; bottom: auto; top: -52vh; width: 100%; max-height: 48vh; object-fit: contain; }
  .now { min-height: 17rem; }
}
''')

def ed(p, *pairs):
    s = open(p, encoding='utf-8').read()
    for a, b in pairs: assert s.count(a) == 1, (p, a[:60], s.count(a)); s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s)
# Films for makers, businesses and founders, each ending on the same line
SHOE = 'A shopkeeper turns one white running shoe into a ring of coloured ones, and a customer picks the orange pair.'
ed('index.html', ('poster="business.jpg"', 'poster="shoe.jpg"'), ('src="business.mp4"', 'src="shoe.mp4"'), ('src="business.vtt"', 'src="shoe.vtt"'),
  ('<button data-film="business" aria-pressed="true">One shoe, every colour</button><button data-film="cross" aria-pressed="false">A horse and a lamp</button>',
   '<button data-film="shoe" aria-pressed="true">For businesses</button><button data-film="phones" aria-pressed="false">For founders</button><button data-film="skate" aria-pressed="false">For makers</button><button data-film="cross" aria-pressed="false">For the curious</button>'),
  ('Every note becomes a point, and notes that mean similar things settle near each other.', 'Every note becomes a point, and related notes settle near each other.'))
ed('who.js', ("Two short films about", "Short films about"), ("    business: [", "    shoe: ["), ("    cross: [", """    phones: ['All you have is a scribble? That is enough to start.', 'A man turns a sketch of headphones into a glowing model, shrinks it with his fingers, and puts on the real pair.'],
    skate: ['Bring the thing you already love. Leave with your own version of it.', 'A woman reshapes her old skateboard as points of light and rides away on a new coral one.'],
    cross: ["""))
ed('app.js', ("g.fillText(kind === 'bridge' ? 'Drag the truck' : 'Drag the weight', at + (at > 600 ? -58 : 58), OY + (kind === 'bridge' ? ROADY * 400 - 30 : -30));",
  "const t = kind === 'bridge' ? 'Drag the truck' : 'Drag the weight', wide = g.measureText(t).width + 28, tx = at > 600 ? at - 52 - wide : at + 52, ty = OY + (kind === 'bridge' ? ROADY * 400 - 64 : -56); g.textAlign = 'left'; g.fillStyle = '#ecebe6'; g.beginPath(); g.roundRect ? g.roundRect(tx, ty, wide, 40, 20) : g.rect(tx, ty, wide, 40); g.fill(); g.fillStyle = '#14171c'; g.fillText(t, tx + 14, ty + 29);"))
for f in ('business.mp4', 'business.jpg', 'business.vtt', 'cross.vtt'):
    if f != 'cross.vtt' and os.path.exists(f): os.remove(f)
