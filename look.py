# Describes one take in words: what is said and when, where the picture jumps, and frames as text ($ is orange)
import subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
name = sys.argv[1]; src = name + '.src'; W, H = 72, 20
print('SAID', flush=True)
wav = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
wav = np.frombuffer(wav, np.float32)
print('LOUDNESS per second:', ' '.join(f'{float(np.sqrt((wav[i:i + 16000] ** 2).mean())):.3f}' for i in range(0, len(wav), 16000)))
for s in WhisperModel('small.en', device='cpu', compute_type='int8').transcribe(wav, word_timestamps=True)[0]:
    print(f'{s.start:.2f} {s.end:.2f}{s.text} |', ' '.join(f'{w.word.strip()}@{w.start:.1f}' for w in s.words))
raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', src, '-vf', f'fps=12,scale={W}:{H}:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout
size = W * H * 3; frames = [raw[i:i + size] for i in range(0, len(raw) - size + 1, size)]
step = [sum(abs(a - b) for a, b in zip(p, q)) / size for p, q in zip(frames, frames[1:])]
print('CHANGE per half second:', ' '.join(f'{max(step[i:i + 6]):.0f}' for i in range(0, len(step), 6)))
print('BIGGEST JUMPS:', sorted(((round(v, 1), round((i + 1) / 12, 2)) for i, v in enumerate(step)), reverse=True)[:10])
for t in range(2, 30, 3):
    if t * 12 >= len(frames): break
    f = frames[t * 12]; print(f'\nAT {t} s, average colour', [sum(f[c::3]) // (W * H) for c in range(3)])
    for y in range(H):
        row = ''
        for x in range(W):
            r, g, b = f[(y * W + x) * 3:][:3]
            row += '$' if r > 110 and r > b * 1.9 and r > g * 1.35 else ' .:-=+*#%@'[min(9, int(((r + g + b) / 765) ** .6 * 10))]
        print(row)
