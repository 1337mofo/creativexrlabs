'use strict';
/* Idea to object on screen: a sentence, a prompt, a film, a 3D model carved out of that film, and a file for a 3D printer */
(() => {
  const cv = $('room'), gl = cv.getContext('webgl', { antialias: true, alpha: true }), film = $('scan-film'), fg = film.getContext('2d'), say = t => { $('room-read').textContent = t; };
  if (!gl || !gl.getExtension('OES_element_index_uint')) { for (const n of ['turn-left', 'turn-right', 'scan-save', 'print-save']) $(n).hidden = true; say('This device cannot show the 3D view.'); return; }
  cv.addEventListener('webglcontextlost', () => say('The 3D view stopped. Reload the page to bring it back.'));
  const TAN = Math.tan(Math.PI / 9), COUNT = 36;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    return { p, u: n => gl.getUniformLocation(p, n), a: n => gl.getAttribLocation(p, n) };
  };
  const solid = prog(`
    attribute vec3 p, n, c; uniform mat4 pv, model; uniform float px; varying vec3 pos, N, col;
    void main() { pos = p; N = n; col = c; gl_Position = pv * model * vec4(p, 1.); gl_PointSize = clamp(.011 * px * length(model[0].xyz) / gl_Position.w, 1., 12.); }`, `
    precision highp float; varying vec3 pos, N, col; uniform vec3 eye; uniform float look, cut;
    void main() {
      if (pos.y > cut) discard;
      vec3 n = normalize(N), V = normalize(eye - pos); float key = max(dot(n, normalize(vec3(.5, .8, .55))), 0.), cool = max(dot(n, normalize(vec3(-.8, .1, .3))), 0.), rim = pow(1. - max(dot(n, V), 0.), 3.);
      vec3 clay = vec3(.93, .91, .86) * (.1 + .8 * key) + vec3(.2, .3, .52) * cool * .7 + vec3(.5, .62, .85) * rim * .45;
      vec3 c = look > .5 && look < 1.5 ? clay : col * (.86 + .24 * key);
      // Printing: visible layers, a hot line where the nozzle is, and the filling where the top is still open
      if (look > 2.5) { c *= .86 + .2 * smoothstep(.1, .5, abs(fract(pos.y * 46.) - .5)); if (!gl_FrontFacing) c = mix(vec3(.16, .17, .2), vec3(.5, .52, .56), step(.72, max(fract((pos.x + pos.z) * 9.), fract((pos.x - pos.z) * 9.)))); if (cut < 8.) c = mix(vec3(1., .5, .2), c, smoothstep(.0, .022, cut - pos.y)); }
      gl_FragColor = vec4(c, 1.);
    }`);
  // Dots: the floor, and one for every place the camera stood
  const dots = prog(`
    attribute vec4 p; uniform mat4 pv, model; uniform float px, at; varying vec4 c;
    void main() {
      float here = p.w < 0. ? 0. : 1. - step(.5, abs(p.w - at)), past = p.w < 0. ? 0. : step(p.w, at), size = p.w < 0. ? .012 : .03 + .05 * here;
      c = p.w < 0. ? vec4(.42, .5, .64, max(0., 1. - length(p.xz) / 4.) * .6) : mix(vec4(.6, .66, .76, .25 + .4 * past), vec4(1., .35, .12, 1.), here);
      gl_Position = pv * model * vec4(p.xyz, 1.); gl_PointSize = clamp(size * px * length(model[0].xyz) / gl_Position.w, 1., 60.);
    }`, `
    precision mediump float; varying vec4 c;
    void main() { float g = (1. - smoothstep(.3, .5, length(gl_PointCoord - .5))) * c.a; gl_FragColor = vec4(c.rgb * g, g); }`);
  const mk = () => gl.createBuffer(), B = { p: mk(), n: mk(), c: mk(), i: mk(), d: mk() };
  const put = (b, d, t = gl.ARRAY_BUFFER) => { gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); };
  let mesh = null, look = 0, at = -1, views = [], low = -0.6, dotsN = 0, frames = [], masks = [], w = 0, h = 0, done = false, busy = false, showing = 0, slack = 0, cutAt = 9, foot = -0.6, peak = 0.6;
  const stage = () => {
    const d = []; for (let i = -26; i <= 26; i++) for (let j = -26; j <= 26; j++) d.push(i * 0.15, low, j * 0.15, -1);
    views.forEach((v, i) => d.push(Math.cos(v.phi) * Math.sin(v.th) * 1.75, Math.sin(v.phi) * 1.75, Math.cos(v.phi) * Math.cos(v.th) * 1.75, i));
    dotsN = d.length / 4; put(B.d, new Float32Array(d));
  };

  // The film, with everything judged to be background dimmed
  const page = i => {
    if (!frames[i]) return; showing = i; const img = new ImageData(new Uint8ClampedArray(frames[i]), w, h), m = masks[i];
    if (m) for (let q = 0; q < m.length; q++) if (!m[q]) { img.data[q * 4] = 20 + img.data[q * 4] * 0.12; img.data[q * 4 + 1] = 23 + img.data[q * 4 + 1] * 0.12; img.data[q * 4 + 2] = 28 + img.data[q * 4 + 2] * 0.14; }
    fg.putImageData(img, 0, 0);
  };
  const worker = new Worker('scan.js');
  const carve = (list, W, H, extra) => {
    step(3); setLook(0);
    frames = list; masks = []; w = film.width = W; h = film.height = H; done = false; mesh = null; views = extra.views || []; low = extra.floor === undefined ? -0.8 : extra.floor; at = -1; stage(); page(0);
    $('scan-save').disabled = true; $('print-save').disabled = true; cutAt = 9; say('Finding the outline in every frame'); worker.postMessage({ frames: list, w: W, h: H, N: innerWidth < 700 ? 84 : 112, ...extra });
  };
  worker.onmessage = ({ data: d }) => {
    if (d.fail) { say('The object could not be told apart from its background. Try a plain wall or a sheet of paper behind it.'); return; }
    at = d.i - 1; masks[at] = d.mask; if (!views[at]) { views[at] = d.view; stage(); }
    mesh = d; put(B.p, d.pos); put(B.n, d.nor); put(B.c, d.col); put(B.i, d.tri, gl.ELEMENT_ARRAY_BUFFER); page(at); done = d.done; $('scan-save').disabled = $('print-save').disabled = !done;
    if (done) { foot = 9; peak = -9; for (let a = 1; a < d.pos.length; a += 3) { foot = Math.min(foot, d.pos[a]); peak = Math.max(peak, d.pos[a]); } if (auto) later(4500, () => print()); }
    say(done ? `Done. ${d.tri.length / 3 | 0 ? (d.tri.length / 3).toLocaleString('en') : 0} triangles, worked out from ${frames.length} pictures.${d.deg == null ? '' : ` It judged that your camera looked down at about ${d.deg} degrees.`}` : `Frame ${d.i} of ${frames.length}. Cutting away what this picture shows to be empty.`);
  };

  // Five steps. They run by themselves once, and every one can be opened by hand
  const steps = [...document.querySelectorAll('[data-step]')], texts = [...document.querySelectorAll('[data-text]')], place = document.getElementById('space');
  let now = 0, auto = true, timer = 0, reelOnly = false, ours = null, printing = false;
  const later = (ms, f) => { clearTimeout(timer); timer = setTimeout(f, ms); };
  const step = n => { now = n; place.dataset.now = n; printing = false; if (n !== 4) cutAt = 9; reelOnly = n === 2; steps.forEach((b, i) => b.setAttribute('aria-current', i === n ? 'step' : 'false')); texts.forEach((t, i) => { t.hidden = i !== n; }); };
  const setLook = n => { look = n; document.querySelectorAll('[data-look]').forEach(o => o.setAttribute('aria-pressed', +o.dataset.look === n)); };
  const plain = i => { if (!frames[i]) return; showing = i; fg.putImageData(new ImageData(new Uint8ClampedArray(frames[i]), w, h), 0, 0); };
  const print = () => { if (!done) return; step(4); setLook(3); cutAt = calm || still() ? 9 : foot; printing = cutAt < 9; if (!printing) say(printed()); };
  const printed = () => `Printed. At 120 mm tall that is ${(600).toLocaleString('en')} layers of 0.2 mm.`;
  const film3 = () => { step(2); say('A made-up film of a thing that does not exist yet. One full turn, 36 pictures.'); };
  const build = () => { if (ours) carve(ours.list, ours.W, ours.H, ours.extra); };
  const open = n => {
    if (n < 3 && ours && frames !== ours.list) { frames = ours.list; masks = []; w = film.width = ours.W; h = film.height = ours.H; mesh = null; done = false; dotsN = 0; }
    if (n === 0) { step(0); say('Step 1 of 5'); } else if (n === 1) { step(1); plain(0); say('Step 2 of 5'); } else if (n === 2) film3(); else if (n === 3) { if (done) { step(3); setLook(0); } else build(); } else if (done) print(); else { auto = true; build(); }
  };
  steps.forEach((b, i) => { b.onclick = () => { auto = false; clearTimeout(timer); open(i); }; });
  const run = () => { auto = true; mesh = null; done = false; open(0); later(3200, () => { open(1); later(5200, () => { open(2); later(calm ? 2500 : 5600, build); }); }); };

  // Our sample: one turn of an invented object, 36 pictures on one sheet. scan.json says from where each was seen
  const sample = async () => {
    if (busy) return; busy = true;
    try {
      const pic = new Image(); pic.src = 'scan.jpg'; await pic.decode();
      const W = pic.width / 6, H = pic.height / 6, c = Object.assign(document.createElement('canvas'), { width: pic.width, height: pic.height }).getContext('2d', { willReadFrequently: true }); c.drawImage(pic, 0, 0);
      const g = await (await fetch('scan.json')).json(), list = [];
      for (let i = 0; i < COUNT; i++) list.push(c.getImageData(i % 6 * W, (i / 6 | 0) * H, W, H).data.buffer);
      ours = { list, W, H, extra: { views: g.th.map(th => ({ th, phi: g.phi, F: g.F, cx: g.cx, cy: g.cy, D: g.D })), slack: g.slack, stand: g.phi > 0.07 } };
      frames = list; w = film.width = W; h = film.height = H; run();
    } catch { say('The sample film could not be loaded.'); }
    busy = false;
  };
  // A visitor's own film: 36 moments of one full turn
  const own = async file => {
    if (busy) return; busy = true; auto = false; clearTimeout(timer); step(2); const v = document.createElement('video'), url = URL.createObjectURL(file); let err = false;
    const once = (n, ms) => new Promise((ok, no) => { const t = setTimeout(no, ms); v.addEventListener(n, () => { clearTimeout(t); ok(); }, { once: true }); });
    try {
      Object.assign(v, { muted: true, playsInline: true, preload: 'auto' }); const open = once('loadeddata', 15000); v.src = url; await open;
      const k = 400 / Math.max(v.videoWidth, v.videoHeight), W = Math.round(v.videoWidth * k), H = Math.round(v.videoHeight * k), c = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true }), list = [];
      if (!(v.duration > 1 && v.duration < 180)) throw 0;
      for (let i = 0; i < COUNT; i++) { say(`Reading your film, picture ${i + 1} of ${COUNT}`); const there = once('seeked', 8000); v.currentTime = i / COUNT * v.duration; await there; c.drawImage(v, 0, 0, W, H); list.push(c.getImageData(0, 0, W, H).data.buffer); }
      carve(list, W, H, {});
    } catch { err = true; }
    URL.revokeObjectURL(url); busy = false; if (err) say('That film could not be read. Use an MP4 of up to three minutes.');
  };
  $('scan-own').onchange = e => { const f = e.target.files[0]; if (f) own(f); e.target.value = ''; };
  $('scan-again').onclick = () => { if (ours) run(); else sample(); };
  document.querySelectorAll('[data-look]').forEach(b => { b.onclick = () => { if (now === 4) step(3); setLook(+b.dataset.look); }; });

  // A file for a 3D printer (STL, in millimetres, standing upright, 120 mm tall)
  $('print-save').onclick = () => {
    const { pos, tri } = mesh, k = 120 / (peak - foot), n = tri.length / 3, v = new DataView(new ArrayBuffer(84 + n * 50)); v.setUint32(80, n, true);
    for (let t = 0; t < n; t++) {
      const [a, b, c] = [0, 1, 2].map(e => { const q = tri[t * 3 + e] * 3; return [pos[q] * k, -pos[q + 2] * k, (pos[q + 1] - foot) * k]; }), u = b.map((x, e) => x - a[e]), w = c.map((x, e) => x - a[e]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1;
      [...m.map(x => x / l), ...a, ...b, ...c].forEach((x, e) => v.setFloat32(84 + t * 50 + e * 4, x, true));
    }
    const href = URL.createObjectURL(new Blob([v.buffer], { type: 'model/stl' })); Object.assign(document.createElement('a'), { href, download: 'creative-xr-labs-print.stl' }).click(); setTimeout(() => URL.revokeObjectURL(href), 20000);
  };

  // A GLB file opens in Blender, Windows, and most 3D and AR tools
  $('scan-save').onclick = () => {
    const { pos, nor, col, tri } = mesh, n = pos.length / 3, c4 = new Uint8Array(n * 4).fill(255), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (let a = 0; a < n; a++) for (let e = 0; e < 3; e++) { c4[a * 4 + e] = 255 * (col[a * 3 + e] / 255) ** 2.2; lo[e] = Math.min(lo[e], pos[a * 3 + e]); hi[e] = Math.max(hi[e], pos[a * 3 + e]); }
    const parts = [pos, nor, c4, tri]; let o = 0; const bv = parts.map((p, i) => { const r = { buffer: 0, byteOffset: o, byteLength: p.byteLength, target: i === 3 ? 34963 : 34962 }; o += p.byteLength; return r; });
    const acc = (i, type, componentType, count, x) => ({ bufferView: i, type, componentType, count, ...x });
    let js = JSON.stringify({ asset: { version: '2.0', generator: 'Creative XR Labs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'Scan' }], materials: [{ pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.8 } }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }], accessors: [acc(0, 'VEC3', 5126, n, { min: lo, max: hi }), acc(1, 'VEC3', 5126, n), acc(2, 'VEC4', 5121, n, { normalized: true }), acc(3, 'SCALAR', 5125, tri.length)], bufferViews: bv, buffers: [{ byteLength: o }] });
    while (js.length % 4) js += ' ';
    const href = URL.createObjectURL(new Blob([new Uint32Array([0x46546c67, 2, 28 + js.length + o, js.length, 0x4e4f534a]), js, new Uint32Array([o, 0x004e4942]), ...parts], { type: 'model/gltf-binary' }));
    Object.assign(document.createElement('a'), { href, download: 'creative-xr-labs-scan.glb' }).click(); setTimeout(() => URL.revokeObjectURL(href), 20000);
  };

  const attr = (l, b, n, t = gl.FLOAT, norm = false) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, 0, 0); };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const scene = (pv, model, eye, px, extras) => {
    const on = p => { for (const l of [0, 1, 2]) gl.disableVertexAttribArray(l); gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('pv'), false, pv); gl.uniformMatrix4fv(p.u('model'), false, model); gl.uniform1f(p.u('px'), px); };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    if (mesh && now > 2) {
      on(solid); gl.uniform3f(solid.u('eye'), ...eye); gl.uniform1f(solid.u('look'), look); gl.uniform1f(solid.u('cut'), cutAt); attr(solid.a('p'), B.p, 3); attr(solid.a('n'), B.n, 3); attr(solid.a('c'), B.c, 3, gl.UNSIGNED_BYTE, true);
      if (look === 2) gl.drawArrays(gl.POINTS, 0, mesh.pos.length / 3); else { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.i); gl.drawElements(gl.TRIANGLES, mesh.tri.length, gl.UNSIGNED_INT, 0); }
    }
    if (!extras || !dotsN) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); on(dots); gl.uniform1f(dots.u('at'), showing); attr(dots.a('p'), B.d, 4); gl.drawArrays(gl.POINTS, 0, dotsN); gl.depthMask(true);
  };

  // On screen
  let yaw = -0.6, pitch = 0.32, grab = null, seen = false, raf = 0, xr = null, last = 0, turn = 0, idle = 0, reel = 0, started = false;
  const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), back = (R, v) => [0, 3, 6].map(i => R[i] * v[0] + R[i + 1] * v[1] + R[i + 2] * v[2]);
  const tick = ms => {
    raf = 0; if (!seen || xr) return;
    const dt = Math.min(0.05, (ms - last) / 1000), quiet = calm || still(); last = ms;
    if (!quiet) { if (!grab) { yaw += 0.7 * (Math.sin((idle + dt) * 0.35) - Math.sin(idle * 0.35)); idle += dt; } if ((done || reelOnly) && !busy && (reel += dt) > (reelOnly ? 0.1 : 0.14)) { reel = 0; (reelOnly ? plain : page)((showing + 1) % (frames.length || 1)); } }
    if (printing) { if (!quiet) cutAt += dt * (peak - foot) / 9; if (cutAt >= peak) { cutAt = 9; printing = false; say(printed()); } else say(`Printing layer ${Math.max(1, Math.round((cutAt - foot) / (peak - foot) * 600))} of 600`); }
    if (turn) { const s = turn * Math.min(1, dt * 6); yaw += s; turn -= s; }
    const b = cv.getBoundingClientRect(), asp = b.width / b.height, wide = b.width > 1000 && asp > 1.1, off = wide ? [0.3, 0.04] : [0, 0.5], d = wide ? 3.1 : Math.max(4.2, 3.4 / asp), k = Math.min(devicePixelRatio || 1, 2), cw = Math.round(b.width * k), ch = Math.round(b.height * k);
    const [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)], R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = [1 / (TAN * asp), 0, 0, 0, 0, 1 / TAN, 0, 0, -off[0], -off[1], -1.002, -1, 0, 0, -0.1, 0], V = [R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, -d, 1];
    scene(mul(P, V), I, back(R, [0, 0, d]), ch / (2 * TAN), true); raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  cv.addEventListener('pointerdown', e => { grab = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!grab) return; yaw += (e.clientX - grab[0]) * 0.007; pitch = Math.max(-0.1, Math.min(1.4, pitch + (e.clientY - grab[1]) * 0.005)); grab = [e.clientX, e.clientY]; });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { grab = null; });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]; if (k) { e.preventDefault(); turn += k; } });
  $('turn-left').onclick = () => { turn -= 0.6; }; $('turn-right').onclick = () => { turn += 0.6; };
  watch(cv, v => { seen = v; if (!v) return; if (!started) { started = true; sample(); } wake(); });

  // In a headset, or placed in the room through a phone
  const enter = async mode => { const s = await navigator.xr.requestSession(mode, { optionalFeatures: ['local-floor'] }); try { await begin(s, mode); } catch (e) { await s.end().catch(() => {}); throw e; } };
  const begin = async (s, mode) => {
    await gl.makeXRCompatible(); s.updateRenderState({ baseLayer: new XRWebGLLayer(s, gl) });
    let drop = 0; const ref = await s.requestReferenceSpace('local-floor').catch(() => { drop = -1.5; return s.requestReferenceSpace('local'); });
    const vr = mode === 'immersive-vr', k = vr ? 0.8 : 0.25, T = [0, (vr ? 1.2 : 0.6) + drop, vr ? -2 : -1], model = new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, ...T, 1]);
    xr = s; s.addEventListener('end', () => { xr = null; wake(); });
    const loop = (ms, f) => {
      s.requestAnimationFrame(loop); const pose = f.getViewerPose(ref), layer = s.renderState.baseLayer; if (!pose) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0.043 * vr, 0.051 * vr, 0.063 * vr, +vr); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const v of pose.views) { const r = layer.getViewport(v), p = v.transform.position; gl.viewport(r.x, r.y, r.width, r.height); scene(mul(v.projectionMatrix, v.transform.inverse.matrix), model, [(p.x - T[0]) / k, (p.y - T[1]) / k, (p.z - T[2]) / k], r.height * v.projectionMatrix[5] / 2, vr); }
    };
    s.requestAnimationFrame(loop);
  };
  const offer = (mode, id) => navigator.xr?.isSessionSupported(mode).then(ok => { if (!ok) return; $(id).hidden = false; $(id).onclick = () => enter(mode).catch(() => say('The headset view could not start on this device.')); }).catch(() => {});
  offer('immersive-vr', 'enter-vr'); offer('immersive-ar', 'enter-ar');
})();
