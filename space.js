'use strict';
/* Space: a structure grown by the same solver as Form, given depth, on screen or in a headset */
(() => {
  const el = id => document.getElementById(id), cv = el('room'), gl = cv.getContext('webgl', { antialias: true, alpha: true });
  const sorry = why => { el('room-note').hidden = false; el('room-note').textContent = why; };
  if (!gl) { for (const n of ['room-gain', 'turn-left', 'turn-right']) el(n).hidden = true; sorry('This device cannot show the 3D view. Form, above, shows the same structure.'); return; }
  cv.addEventListener('webglcontextlost', () => sorry('The 3D view stopped. Reload the page to bring it back.'));
  const NX = 80, NY = 40, Q = 3, M = 2, W = (NX + 2 * M) * Q + 1, H = (NY + 2 * M) * Q + 1, TAN = Math.tan(Math.PI / 9);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    return { p, u: n => gl.getUniformLocation(p, n), a: n => gl.getAttribLocation(p, n) };
  };
  const solid = prog(`
    attribute vec2 xy; attribute vec3 s; uniform mat4 pv, model; uniform float side; varying vec3 pos, n; varying float d;
    void main() { float r = sqrt(max(s.x, 0.)); d = s.x; pos = vec3(xy, side * .12 * r); n = vec3(-.12 * s.yz, side * (2. * r + .02)); gl_Position = pv * model * vec4(pos, 1.); }`, `
    precision highp float; varying vec3 pos, n; varying float d; uniform vec3 eye; uniform vec2 load;
    void main() {
      if (d < 0.) discard;
      vec3 N = normalize(n), V = normalize(eye - pos), L = normalize(vec3(.5, .8, .55)); if (dot(N, V) < 0.) N = -N;
      float key = max(dot(N, L), 0.), cool = max(dot(N, normalize(vec3(-.8, -.1, .3))), 0.), rim = pow(1. - max(dot(N, V), 0.), 3.), shine = pow(max(dot(N, normalize(V + L)), 0.), 40.);
      vec3 c = vec3(.93, .91, .86) * (.1 + .8 * key) + vec3(.2, .3, .52) * cool * .7 + vec3(.5, .62, .85) * rim * .45 + shine * .25;
      float heat = exp(-dot(pos.xy - load, pos.xy - load) * 9.);
      gl_FragColor = vec4(mix(c, c * vec3(1.25, .5, .25) + vec3(.4, .09, 0.), heat), 1.);
    }`);
  // Dots: the floor, and a stream of force falling on the load
  const dots = prog(`
    attribute vec3 p; uniform mat4 pv, model; uniform vec2 load; uniform float t, px; varying vec4 c;
    void main() {
      vec3 q = vec3(p.x, -.5, p.y); float size = .012; c = vec4(.42, .5, .64, max(0., 1. - length(q.xz) / 4.5) * .7);
      if (p.z > .5) { float h = fract(p.x - t * .45); q = vec3(load, 0.) + vec3(sin(p.y * 40.) * .035, .04 + h * .6, cos(p.y * 40.) * .035); c = vec4(1., .35, .12, 1. - h); size = .022; }
      gl_Position = pv * model * vec4(q, 1.); gl_PointSize = clamp(size * px * length(model[0].xyz) / gl_Position.w, 1., 40.);
    }`, `
    precision mediump float; varying vec4 c;
    void main() { float g = (1. - smoothstep(.3, .5, length(gl_PointCoord - .5))) * c.a; gl_FragColor = vec4(c.rgb * g, g); }`);

  const buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  const xy = new Float32Array(W * H * 2), idx = new Uint16Array((W - 1) * (H - 1) * 6), now = new Float32Array(W * H).fill(-1), goal = new Float32Array(W * H).fill(-1), surf = new Float32Array(W * H * 3).fill(-1), tmp = new Float32Array(W * H);
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = j * W + i; xy[a * 2] = (i / Q - M) / 40 - 1; xy[a * 2 + 1] = 0.5 - (j / Q - M) / 40;
    if (i < W - 1 && j < H - 1) { idx.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], k); k += 6; }
  }
  const pts = [];
  for (let i = -30; i <= 30; i++) for (let j = -30; j <= 30; j++) pts.push(i * 0.15, j * 0.15, 0);
  const FLOOR = pts.length / 3;
  for (let i = 0; i < 70; i++) pts.push(i / 70, i, 1);
  const bxy = buf(xy), bi = buf(idx, gl.ELEMENT_ARRAY_BUFFER), bs = buf(surf, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), bp = buf(new Float32Array(pts));

  // Solver output becomes a smooth height field; outside the sheet counts as empty
  const w = new Worker('lab.js');
  let load = [0.5, 0.6], stir = 0, started = false;
  w.onmessage = ({ data: { x, gain } }) => {
    const at = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NY ? 0 : x[i * NY + j]);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = i / Q - M - 0.5, b = j / Q - M - 0.5, i0 = Math.floor(a), j0 = Math.floor(b), s = a - i0, t = b - j0;
      goal[j * W + i] = (at(i0, j0) * (1 - s) + at(i0 + 1, j0) * s) * (1 - t) + (at(i0, j0 + 1) * (1 - s) + at(i0 + 1, j0 + 1) * s) * t;
    }
    for (let r = 0; r < 3; r++) { tmp.set(goal); for (let a = W; a < W * (H - 1); a++) goal[a] = (tmp[a] * 2 + tmp[a - 1] + tmp[a + 1] + tmp[a - W] + tmp[a + W]) / 6; }
    for (let a = 0; a < W * H; a++) goal[a] = Math.min(1, (goal[a] - 0.36) / 0.4);
    stir = 90; el('room-gain').textContent = gain >= 1 ? gain.toFixed(1) + '×' : 'Growing'; el('room-read').hidden = gain < 1;
  };
  const settle = () => {
    if (!stir) return;
    stir--; for (let a = 0; a < W * H; a++) now[a] += (goal[a] - now[a]) * 0.09;
    for (let a = W; a < W * (H - 1); a++) { surf[a * 3] = now[a]; surf[a * 3 + 1] = (now[a + 1] - now[a - 1]) * 20 * Q; surf[a * 3 + 2] = (now[a - W] - now[a + W]) * 20 * Q; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.bufferSubData(gl.ARRAY_BUFFER, 0, surf);
  };
  const place = (x, y) => { load = [Math.max(0.08, Math.min(0.92, x)), Math.max(0, Math.min(0.8, y))]; w.postMessage({ place: 'bridge', lx: load[0], ly: load[1], run: true }); };
  // Where a ray, in the structure's own space, meets its middle
  const hit = (o, d) => { const k = -o[2] / d[2], x = o[0] + d[0] * k, y = o[1] + d[1] * k; if (k > 0 && Math.abs(x) < 1.1 && Math.abs(y) < 0.65) place((x + 1) / 2, 0.5 - y); };

  const attr = (l, b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const scene = (pv, model, eye, t, px, floor) => {
    const on = p => { for (const l of [0, 1]) gl.disableVertexAttribArray(l); gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('pv'), false, pv); gl.uniformMatrix4fv(p.u('model'), false, model); gl.uniform2f(p.u('load'), load[0] * 2 - 1, 0.5 - load[1]); };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    on(solid); gl.uniform3f(solid.u('eye'), ...eye); attr(solid.a('xy'), bxy, 2); attr(solid.a('s'), bs, 3); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi);
    for (const s of [1, -1]) { gl.uniform1f(solid.u('side'), s); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    on(dots); gl.uniform1f(dots.u('t'), calm ? 0 : t); gl.uniform1f(dots.u('px'), px); attr(dots.a('p'), bp, 3);
    gl.drawArrays(gl.POINTS, floor ? 0 : FLOOR, floor ? FLOOR + 70 : 70); gl.depthMask(true);
  };

  // On screen
  let yaw = -0.6, pitch = 0.2, grab = null, seen = false, raf = 0, xr = null, last = 0, flow = 0, turn = 0, idle = 0;
  const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const view = () => {
    const b = cv.getBoundingClientRect(), asp = b.width / b.height, [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    return { b, asp, d: Math.max(3.5, 3.3 / asp), off: b.width > 1000 && asp > 1.1 ? [0.28, 0.12] : [0, 0.56], R: [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy] };
  };
  const back = (R, v) => [0, 3, 6].map(i => R[i] * v[0] + R[i + 1] * v[1] + R[i + 2] * v[2]);
  const tick = ms => {
    raf = 0; if (!seen || xr) return;
    const dt = Math.min(0.05, (ms - last) / 1000), quiet = calm || document.documentElement.classList.contains('still'); last = ms;
    if (!quiet) { flow += dt; if (!grab) { yaw += 0.45 * (Math.sin((idle + dt) * 0.3) - Math.sin(idle * 0.3)); idle += dt; } }
    if (turn) { const s = turn * Math.min(1, dt * 6); yaw += s; turn -= s; }
    const { b, asp, d, off, R } = view(), k = Math.min(devicePixelRatio || 1, 2), cw = Math.round(b.width * k), ch = Math.round(b.height * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    settle(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = [1 / (TAN * asp), 0, 0, 0, 0, 1 / TAN, 0, 0, -off[0], -off[1], -1.01, -1, 0, 0, -0.1, 0], V = [R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, -d, 1];
    scene(mul(P, V), I, back(R, [0, 0, d]), flow, ch / (2 * TAN), true);
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  cv.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY, far: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!grab) return;
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab = { x: e.clientX, y: e.clientY, far: grab.far + Math.abs(dx) + Math.abs(dy) };
    if (grab.far > 6) { yaw += dx * 0.007; pitch = Math.max(-0.05, Math.min(1.2, pitch + dy * 0.005)); }
  });
  cv.addEventListener('pointerup', e => {
    if (grab && grab.far <= 6) { const { b, asp, d, off, R } = view(), x = (e.clientX - b.left) / b.width * 2 - 1 - off[0], y = 1 - (e.clientY - b.top) / b.height * 2 - off[1]; hit(back(R, [0, 0, d]), back(R, [x * TAN * asp, y * TAN, -1])); }
    grab = null;
  });
  el('turn-left').onclick = () => { turn -= 0.6; }; el('turn-right').onclick = () => { turn += 0.6; };
  cv.addEventListener('pointercancel', () => { grab = null; });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: -0.06, ArrowRight: 0.06 }[e.key]; if (k) { e.preventDefault(); place(load[0] + k, load[1]); } });
  new IntersectionObserver(es => {
    seen = es[es.length - 1].isIntersecting; if (!seen) return;
    if (!started) { started = true; w.postMessage({ start: 'form', nx: NX, ny: NY, run: true }); }
    wake();
  }).observe(cv);

  // In a headset, or placed in the room through a phone
  const enter = async mode => {
    const s = await navigator.xr.requestSession(mode, { optionalFeatures: ['local-floor'] });
    try { await begin(s, mode); } catch (e) { await s.end().catch(() => {}); throw e; }
  };
  const begin = async (s, mode) => {
    await gl.makeXRCompatible(); s.updateRenderState({ baseLayer: new XRWebGLLayer(s, gl) });
    let low = 0; const ref = await s.requestReferenceSpace('local-floor').catch(() => { low = -1.5; return s.requestReferenceSpace('local'); });
    const vr = mode === 'immersive-vr', k = vr ? 4 : 0.5, T = vr ? [0, 2 + low, -5] : [0, 0.25 + low, -1.6];
    const model = new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, ...T, 1]), into = p => [(p.x - T[0]) / k, (p.y - T[1]) / k, (p.z - T[2]) / k];
    xr = s; s.addEventListener('end', () => { xr = null; wake(); });
    s.addEventListener('select', e => { const p = e.frame.getPose(e.inputSource.targetRaySpace, ref); if (p) { const m = p.transform.matrix; hit(into(p.transform.position), [-m[8], -m[9], -m[10]]); } });
    const loop = (ms, f) => {
      s.requestAnimationFrame(loop); const pose = f.getViewerPose(ref), layer = s.renderState.baseLayer; if (!pose) return;
      settle(); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0.043 * vr, 0.051 * vr, 0.063 * vr, +vr); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const v of pose.views) { const r = layer.getViewport(v); gl.viewport(r.x, r.y, r.width, r.height); scene(mul(v.projectionMatrix, v.transform.inverse.matrix), model, into(v.transform.position), ms / 1000, r.height * v.projectionMatrix[5] / 2, vr); }
    };
    s.requestAnimationFrame(loop);
  };
  const offer = (mode, id) => navigator.xr?.isSessionSupported(mode).then(ok => {
    if (!ok) return;
    el(id).hidden = false; el('room-note').hidden = true;
    el(id).onclick = () => enter(mode).catch(() => sorry('The headset view could not start on this device.'));
  }).catch(() => {});
  offer('immersive-vr', 'enter-vr'); offer('immersive-ar', 'enter-ar');
})();
