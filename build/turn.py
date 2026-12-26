# 36 pictures of the turn: raw for the solver, and one sheet for the page. The last frame repeats the first, so it is left out
import json, subprocess
run = lambda *a: subprocess.run(a, check=True, capture_output=True, text=True).stdout
n = int(json.loads(run('ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames', '-of', 'json', 'turn.mp4'))['streams'][0]['nb_read_frames'])
pick = '+'.join(f'eq(n\\,{round(i * (n - 1) / 36)})' for i in range(36)); print(n, 'frames')
base = f"select='{pick}',scale=400:300:force_original_aspect_ratio=increase:flags=lanczos,crop=400:300"
run('ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', 'turn.mp4', '-vf', base, '-vsync', '0', '-pix_fmt', 'rgba', '-f', 'rawvideo', 'frames.rgba')
run('ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', 'turn.mp4', '-vf', base + ',tile=6x6', '-frames:v', '1', '-vsync', '0', '-q:v', '3', 'site/scan.jpg')
import os; assert os.path.getsize('frames.rgba') == 36 * 400 * 300 * 4
