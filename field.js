'use strict';
/* The field of light behind the headline */
(() => {
  const cv = $('field'), want = { antialias: false, alpha: true, premultipliedAlpha: true };
  // Without a graphics card every frame is drawn by the processor, so such a device gets one still picture
  const quick = cv.getContext('webgl', { ...want, failIfMajorPerformanceCaveat: true }), gl = quick || cv.getContext('webgl', want);
  if (!gl) return;
  const N = innerWidth < 700 ? 18000 : 40000, T = Math.PI * 2, R = Math.random;
  const forms = [
    // a headset: rounded visor, two lenses and a strap
    () => {
      const u = R();
      if (u < 0.62) {
        const a = R() * T, b = Math.acos(2 * R() - 1), p = (v, e) => Math.sign(v) * Math.abs(v) ** e;
        return [p(Math.cos(a), 0.45) * p(Math.sin(b), 0.45) * 1.15, p(Math.cos(b), 0.5) * 0.58, p(Math.sin(a), 0.45) * p(Math.sin(b), 0.45) * 0.42 + 0.5];
      }
      if (u < 0.76) { const s = R() < 0.5 ? -1 : 1, a = R() * T, r = 0.33 * Math.sqrt(R()); return [s * 0.52 + Math.cos(a) * r, Math.sin(a) * r, 0.98 + 0.06 * Math.cos(r * 9)]; }
      const a = Math.PI * R(); return [Math.cos(a) * 1.16, (R() - 0.5) * 0.24, 0.35 - Math.sin(a) * 1.5];
    },
    // a knot
    () => {
      const t = R() * T, f = R() * T, r = 0.2 * Math.sqrt(R()), k = 1 + 0.42 * Math.cos(3 * t);
      return [k * Math.cos(2 * t) * 0.95 + r * Math.cos(f), k * Math.sin(2 * t) * 0.95 + r * Math.sin(f), 0.5 * Math.sin(3 * t) + r * Math.cos(f + 1)];
    },
    // a landscape
    () => { const x = (R() - 0.5) * 3.6, z = (R() - 0.5) * 3; return [x, -0.35 + 0.3 * Math.sin(x * 2.3 + z) * Math.cos(z * 1.9) + 0.12 * Math.sin(x * 5.1 - z * 3.7), z]; }
  ];
  const data = forms.map(f => { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set(f(), i * 3); return a; });
  const rnd = Float32Array.from({ length: N }, R);
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `
    attribute vec3 a, b; attribute float r;
    uniform float m, t, dpr, fade; uniform vec2 res, ptr, off; uniform mat3 rot;
    varying vec4 c;
    void main() {
      float k = smoothstep(r * .45, .55 + r * .45, m);
      vec3 p = mix(a, b, k);
      float loose = sin(k * 3.1416);
      p += loose * .55 * vec3(sin(r * 91. + p.y * 3.), cos(r * 57. + p.x * 3.), sin(r * 33. + p.z * 4.));
      p += .012 * vec3(sin(t + r * 60.), cos(t * 1.2 + r * 80.), sin(t * .8 + r * 40.));
      p = rot * p;
      float d = 4.2 - p.z, asp = res.x / res.y, s = asp > 1. ? 1. : max(asp * 1.25, .55);
      vec2 q = p.xy * 2.5 * s / d; q.x /= asp; q += off;
      vec2 v = (q - ptr) * vec2(asp, 1.); float l = length(v);
      q += normalize(v + 1e-4) * vec2(1. / asp, 1.) * .13 * exp(-l * l * 14.);
      gl_Position = vec4(q, 0., 1.);
      gl_PointSize = dpr * (r > .985 ? 5. : 1.3 + r * 1.5) * 4. / d;
      float near = clamp((p.z + 1.3) / 2.4, 0., 1.);
      vec3 cool = vec3(.36, .47, .66), warm = vec3(1., .35, .12), pale = vec3(.96, .93, .86);
      c = vec4(mix(mix(cool, pale, near), warm, step(.74, r) * (.35 + .65 * near)), (.24 + .74 * near) * fade);
    }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `
    precision mediump float; varying vec4 c;
    void main() { float g = (1. - smoothstep(.12, .5, length(gl_PointCoord - .5))) * c.a; gl_FragColor = vec4(c.rgb * g, g * .55); }`));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n), at = n => gl.getAttribLocation(pr, n);
  const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const bufs = data.map(buf), rb = buf(rnd);
  const bind = (n, b, k) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(at(n)); gl.vertexAttribPointer(at(n), k, gl.FLOAT, false, 0, 0); };
  bind('r', rb, 1);
  const u = Object.fromEntries(['m', 't', 'dpr', 'fade', 'res', 'ptr', 'off', 'rot'].map(n => [n, U(n)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let ptr = [9, 9], aim = [9, 9], on = true, raf = 0, dpr = 1, now = 2600, level = 0, last = 0, gaps = [], rest = !quick;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, level ? 1 : 2); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; gl.viewport(0, 0, cv.width, cv.height); if (calm || rest || still()) draw(now); };
  function draw(ms) {
    const t = ms / 1000, cyc = t / 9, i = Math.floor(cyc) % 3, m = calm ? 0 : Math.max(0, (cyc % 1 - 0.68) / 0.32);
    bind('a', bufs[i], 3); bind('b', bufs[(i + 1) % 3], 3);
    ptr = ptr.map((v, k) => v + (aim[k] - v) * 0.12);
    const ry = -0.55 + Math.sin(t * 0.25) * 0.45, rx = 0.22 + Math.sin(t * 0.18) * 0.08;
    const [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)];
    gl.uniformMatrix3fv(u.rot, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    gl.uniform1f(u.m, m); gl.uniform1f(u.t, t); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.fade, calm ? 1 : Math.min(1, t / 1.2));
    gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.ptr, ptr[0], ptr[1]);
    const wide = cv.width > cv.height; gl.uniform2f(u.off, wide ? 0.4 : 0, wide ? 0.12 : 0.42);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, level ? N / 2 : N);
  }
  // A device that cannot keep up gets fewer dots, then a still picture
  const pace = ms => {
    if (last) gaps.push(ms - last);
    last = ms; if (gaps.length < 6) return;
    const slow = gaps.sort((a, b) => a - b)[3] > 50; gaps = []; if (!slow) return;
    if (++level === 1) size(); else { rest = true; draw(now = 2600); idle(); }
  };
  const idle = () => { $('home').querySelector('.pause').hidden = true; }; // nothing moves here, so there is nothing to pause
  const tick = ms => { if (rest) return; if (still()) last = 0; else { draw(now = ms); pace(ms); } raf = on ? requestAnimationFrame(tick) : 0; if (!on) last = 0; };
  addEventListener('resize', size); size(); if (rest) idle();
  $('home').addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); aim = [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; if (ptr[0] > 5) ptr = aim; });
  if (!calm && !rest) watch(cv, v => { on = v; if (v && !raf) raf = requestAnimationFrame(tick); });
})();
