# Captions with the scripted words, timed by what was heard in each film.   python3 captions.py <folder with films> <site>
import difflib, re, sys
END = ["From digital idea to real product,", "or real product to digital asset,", "Creative XR Labs is the answer!"]
S = {"shoe": ["One shoe. One sample!", "Now it's every colour, before you've made a single one!", "They choose. Then you make it!", "You bring the product. We'll bring it across!"] + END,
     "phones": ["All I've got is a scribble!", "Too big. Too silly. Perfect!", "Hang on. They're real!"] + END,
     "skate": ["Good board. Let's make it brilliant!", "Longer!", "Lighter!", "Totally mine!", "And now it's real!"] + END}
n = lambda w: re.sub(r'[^a-z]', '', w.lower().replace('color', 'colour'))
for name, lines in S.items():
    heard = [(n(w), float(t)) for l in open(f'{sys.argv[1]}/{name}.txt') if ' | ' in l for w, t in re.findall(r'(\S+)@([\d.]+)', l.split(' | ', 1)[1])]
    said = [(n(w), i) for i, l in enumerate(lines) for w in l.split()]; at = {}
    for a, b, k in difflib.SequenceMatcher(None, [w for w, _ in said], [w for w, _ in heard], False).get_matching_blocks():
        for j in range(k): at.setdefault(said[a + j][1], []).append(heard[b + j][1])
    out = 'WEBVTT\n\n'; f = lambda t: f'00:{t:06.3f}'
    for i, l in enumerate(lines):
        if i not in at: print('NOT HEARD', name, l); continue
        nxt = min([at[k][0] for k in at if k > i], default=99); out += f(at[i][0]) + ' --> ' + f(max(at[i][0] + .5, min(nxt, at[i][-1] + 1.2))) + '\n' + l + '\n\n'
    open(f'{sys.argv[2]}/{name}.vtt', 'w').write(out); print(name, len(at), 'of', len(lines), 'lines heard')
