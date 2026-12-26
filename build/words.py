# Packs the small language model: one signed byte per number, and one scale per word
import array, json, struct
raw = open('model.safetensors', 'rb').read(); n = struct.unpack('<Q', raw[:8])[0]; head = json.loads(raw[8:8 + n])
t = head['embeddings']; rows, dim = t['shape']; assert t['dtype'] == 'F32' and dim == 64, t
v = array.array('f'); a, b = t['data_offsets']; v.frombytes(raw[8 + n + a:8 + n + b])
vocab = json.load(open('tokenizer.json', encoding='utf-8'))['model']['vocab']; words = [''] * rows
for w, i in vocab.items():
    if i < rows: words[i] = w
assert not any('\n' in w for w in words)
q, scale = array.array('b'), array.array('f')
for r in range(rows):
    x = v[r * dim:r * dim + dim]; s = max(map(abs, x)) / 127 or 1e-9; scale.append(s); q.extend(round(y / s) for y in x)
open('site/words.bin', 'wb').write(q.tobytes() + scale.tobytes()); open('site/words.txt', 'w', encoding='utf-8').write('\n'.join(words)); print(rows, dim)
