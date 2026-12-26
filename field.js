'use strict';
/* The thing behind the headline: a product that is half idea, half object. Below the glowing edge it is solid, above it is light */
const Things = (() => {
  const PI = Math.PI, CORAL = [.92, .13, .045], PALE = [.74, .7, .62], DARK = [.022, .026, .036], WOOD = [.5, .25, .1], BRASS = [.72, .42, .11];
  const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  // A part is a sheet bent into shape: at(u, v) with both from 0 to 1. a and b say how fine it is, and i and j which lines to draw
  const part = (tint, a, b, i, j, at) => ({ tint, a, b, i, j, at });
  const block = (tint, [x, y, z], [w, h, d], e = .3, bend = p => p) => part(tint, 32, 48, 4, 4, (u, v) => {
    const t = (u - .5) * PI, f = v * 2 * PI, c = pw(Math.cos(t), e);
    return bend([x + w * c * pw(Math.cos(f), e), y + h * pw(Math.sin(t), e), z + d * c * pw(Math.sin(f), e)]);
  });
  // A rod from p to q, round at both ends, r and s thick
  const rod = (tint, p, q, r, s = r) => {
    const l = Math.hypot(...q.map((n, k) => n - p[k])), d = q.map((n, k) => (n - p[k]) / l), g = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    let a = [d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]]; const m = Math.hypot(...a); a = a.map(n => n / m);
    const b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
    return part(tint, 40, 20, 5, 5, (u, v) => {
      const cap = u < .1 ? 1 - u / .1 : u > .9 ? (u - .9) / .1 : 0, k = (r + (s - r) * u) * Math.sqrt(Math.max(0, 1 - cap * cap)), f = v * 2 * PI;
      const w = Math.min(1, Math.max(0, (u - .1) / .8)) * l + (u < .1 ? -cap * r * .6 : u > .9 ? cap * s * .6 : 0);
      return p.map((n, i) => n + d[i] * w + (a[i] * Math.cos(f) + b[i] * Math.sin(f)) * k);
    });
  };
  // A turned shape: a line of [radius, height] points spun round an axis
  const turned = (tint, line, place, a = 48, i = 6) => part(tint, a, 56, i, 7, (u, v) => {
    const s = u * (line.length - 1), k = Math.min(line.length - 2, s | 0), t = s - k, n = q => line[Math.max(0, Math.min(line.length - 1, q))];
    const [r, h] = [0, 1].map(c => { const [A, B, C, D] = [n(k - 1)[c], n(k)[c], n(k + 1)[c], n(k + 2)[c]]; return B + .5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A))); });
    return place([Math.abs(r) * Math.cos(v * 2 * PI), h, Math.abs(r) * Math.sin(v * 2 * PI)]);
  });
  const headphones = () => {
    const arc = (tint, R, w, t, from) => part(tint, 72, 20, 4, 5, (u, v) => {
      const a = from + (PI - 2 * from) * u, f = v * 2 * PI, e = Math.min(1, Math.sqrt(Math.sin(u * PI)) * 1.6), r = R + t * e * pw(Math.sin(f), .7);
      return [Math.cos(a) * r * .93, Math.sin(a) * r * 1.02 + .12, w * e * pw(Math.cos(f), .7)];
    });
    const out = [arc(PALE, 1.03, .15, .035, -.05), arc(DARK, .955, .125, .05, .5)];
    for (const s of [-1, 1]) {
      const at = ([x, y, z]) => [s * (.93 + y), x * 1.16 - .42, z * .96];
      out.push(turned(CORAL, [[0, .2], [.2, .2], [.36, .185], [.45, .13], [.475, .04], [.46, -.03], [.4, -.05]], at), turned(BRASS, [[0, .215], [.12, .215], [.17, .213], [.185, .2]], at, 18, 6),
        turned(DARK, [[.44, -.04], [.485, -.09], [.475, -.17], [.4, -.215], [.29, -.2], [.23, -.13], [0, -.11]], at), rod(BRASS, [s * .985, .3, 0], [s * 1.03, -.12, 0], .045));
    }
    return out;
  };
  const chair = () => {
    const out = [block(CORAL, [0, -.1, .02], [.62, .075, .6], .42, ([x, y, z]) => [x * (1 + .1 * z), y + .1 * x * x + .07 * z * z, z])];
    out.push(block(CORAL, [0, .82, -.62], [.6, .3, .06], .45, ([x, y, z]) => [x, y, z + .34 * x * x - .16 * (y - .8)]));
    for (const s of [-1, 1]) out.push(rod(WOOD, [s * .42, -.12, .4], [s * .6, -1.22, .58], .058, .034), rod(WOOD, [s * .4, -.12, -.4], [s * .56, -1.22, -.66], .058, .034), rod(WOOD, [s * .36, -.08, -.44], [s * .36, .72, -.62], .042, .036), rod(WOOD, [s * .505, -.66, .485], [s * .475, -.66, -.52], .026));
    out.push(rod(WOOD, [-.49, -.66, 0], [.49, -.66, 0], .026));
    return out;
  };
  const lamp = () => {
    const c = Math.cos(.62), s = Math.sin(.62), at = ([x, y, z]) => [.5 + x * c + y * s, .62 - x * s + y * c, z], up = d => ([x, y, z]) => [x - .42, y + d, z];
    return [turned(DARK, [[0, .1], [.2, .1], [.4, .085], [.5, .045], [.51, 0], [.46, -.02], [0, -.02]], up(-1.12)),
      rod(PALE, [-.42, -1.02, 0], [-.72, .02, 0], .042), rod(PALE, [-.72, .02, 0], [.36, .84, 0], .042), rod(BRASS, [-.72, .02, -.1], [-.72, .02, .1], .1), rod(BRASS, [-.42, -.99, -.07], [-.42, -.99, .07], .075), rod(BRASS, [.34, .83, -.07], [.34, .83, .07], .075),
      turned(CORAL, [[0, .36], [.1, .35], [.15, .28], [.17, .16], [.3, .02], [.44, -.16], [.52, -.36], [.505, -.36], [.42, -.16], [.28, 0], [.1, .1], [0, .1]], at, 66, 6),
      turned([3, 2.2, 1.25], [[0, .02], [.1, -.02], [.155, -.14], [.12, -.25], [0, -.3]], at, 20, 5)];
  };
  // Corners, faces and lines for the drawing, and n dots spread evenly over the surface
  const mesh = (parts, n) => {
    const v = [], face = [], line = [], area = []; let all = 0;
    for (const { tint, a, b, i, j, at } of parts) {
      const o = v.length / 9, e = 1e-3, id = (p, q) => o + p * (b + 1) + q;
      for (let p = 0; p <= a; p++) for (let q = 0; q <= b; q++) {
        const u = Math.min(1 - 2 * e, Math.max(2 * e, p / a)), w = q / b, P = at(p / a, w), [A, B, C, D] = [at(u + e, w), at(u - e, w), at(u, w + e), at(u, w - e)];
        const s = A.map((x, k) => x - B[k]), t = C.map((x, k) => x - D[k]), N = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], l = Math.hypot(...N) || 1;
        v.push(...P, ...N.map(x => x / l), ...tint);
        if (p < a && q < b) {
          face.push(id(p, q), id(p + 1, q), id(p, q + 1), id(p, q + 1), id(p + 1, q), id(p + 1, q + 1));
          const X = at((p + .5) / a, (q + .5) / b); all += Math.hypot(at((p + 1) / a, w)[0] - P[0], at((p + 1) / a, w)[1] - P[1], at((p + 1) / a, w)[2] - P[2]) * Math.hypot(at(p / a, (q + 1) / b)[0] - P[0], at(p / a, (q + 1) / b)[1] - P[1], at(p / a, (q + 1) / b)[2] - P[2]); area.push([all, X, P]);
        }
        if (p < a && q < b && q % j === 0) line.push(id(p, q), id(p + 1, q));
        if (q < b && p % i === 0) line.push(id(p, q), id(p, q + 1));
      }
    }
    const dots = new Float32Array(n * 3); let k = 0;
    for (let d = 0; d < n; d++) { while (area[k][0] < (d + .5) / n * all) k++; const [, X, P] = area[k], r = Math.random() * 2 - 1, g = Math.random() < .5 ? 1 : -1; dots.set(X.map((x, c) => x + (P[c] - x) * r * (c === 1 ? g : 1)), d * 3); }
    // the dots of one part must not all fly to one place, so their order is mixed
    for (let d = n - 1; d > 0; d--) { const e = Math.floor(Math.random() * (d + 1)); for (let c = 0; c < 3; c++) { const t = dots[d * 3 + c]; dots[d * 3 + c] = dots[e * 3 + c]; dots[e * 3 + c] = t; } }
    return { v: Float32Array.from(v), face: Uint16Array.from(face), line: Uint16Array.from(line), dots };
  };
  const ease = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // One turn: dots gather, the solid rises, waits half way, completes, then goes back to light. x runs from 0 to 1
  const plan = x => ({ gather: ease(x, 0, .17), wire: ease(x, .1, .2) * (1 - ease(x, .93, 1)), edge: -1.75 + 1.8 * ease(x, .18, .38) + .1 * ease(x, .38, .56) + 1.9 * ease(x, .54, .68) - 3.8 * ease(x, .82, .98) });
  const turnOf = t => { const ry = -.5 + Math.sin(t * .28) * .55, rx = .2 + Math.sin(t * .19) * .06, [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)]; return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]; };
  return { all: [headphones, chair, lamp], mesh, plan, turnOf };
})();
if (typeof module !== 'undefined') module.exports = Things;
else (() => {
  const cv = $('field'), want = { antialias: true, alpha: true, premultipliedAlpha: true };
  // Without a graphics card every frame is drawn by the processor, so such a device gets one still picture
  const quick = cv.getContext('webgl', { ...want, failIfMajorPerformanceCaveat: true }), gl = quick || cv.getContext('webgl', want);
  if (!gl) return;
  const N = innerWidth < 700 ? 7000 : 14000, LAP = 12, HALF = LAP * .47 * 1000;
  const VIEW = `
    uniform mat3 rot; uniform vec2 res, off; uniform float grow;
    vec4 view(vec3 p) { float d = 4.6 - p.z, asp = res.x / res.y; vec2 q = p.xy * 2.6 * grow; q.x /= asp; return vec4(q + off * d, (d - 4.6) * .3 * d, d); }`;
  const LEVEL = 'float level(vec3 p) { return dot(p, vec3(.3, .954, 0.)); }';
  const make = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, 'precision mediump float;' + f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
    ['p', 'n', 'c', 'a', 'b', 'r'].forEach((n, i) => gl.bindAttribLocation(p, i % 3, n)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const SKIN = `attribute vec3 p, n, c; varying vec3 N, C, P; varying float L; ${VIEW} ${LEVEL} void main() { N = rot * n; C = c; P = rot * p; L = level(P); gl_Position = view(P); }`;
  const solid = make(SKIN, `
    varying vec3 N, C, P; varying float L; uniform float edge, fade;
    void main() {
      if (L > edge) discard;
      vec3 v = normalize(vec3(0., 0., 4.6) - P), n = normalize(N); n *= sign(dot(n, v) + 1e-4);
      vec3 key = normalize(vec3(-.45, .8, .62)), h = normalize(key + v);
      float d = max(0., dot(n, key) * .82 + .18), f = pow(1. - max(0., dot(n, v)), 3.);
      vec3 col = C * (d * vec3(1.15, 1.08, 1.) + (.5 + .5 * n.y) * vec3(.07, .1, .16) + .03);
      col += pow(max(0., dot(n, h)), 48.) * .55 * min(1., d * 2.) + f * max(0., n.x * .8 + .35) * vec3(.22, .32, .55);
      col = col / (1. + max(0., max(col.r, max(col.g, col.b)) - .8)); col = pow(col, vec3(.4545));
      col += exp((L - edge) * 26.) * vec3(1., .5, .22);
      gl_FragColor = vec4(col * fade, fade);
    }`);
  const wire = make(SKIN, `
    varying vec3 N, C, P; varying float L; uniform float edge, fade;
    void main() { if (L < edge) discard; float g = max(0., normalize(N).z), a = (.2 + .6 * g) * fade + exp((edge - L) * 9.) * .5 * fade; vec3 c = mix(vec3(.42, .6, .92), vec3(1., .62, .36), exp((edge - L) * 5.)); gl_FragColor = vec4(c * a, a * .4); }`);
  const dots = make(`
    attribute vec3 a, b; attribute float r; varying vec4 k; uniform float m, t, dpr, fade, edge; uniform vec2 ptr; ${VIEW} ${LEVEL}
    void main() {
      float g = smoothstep(r * .5, .5 + r * .5, m), loose = sin(g * 3.1416);
      vec3 p = mix(a, b, g) + loose * .6 * vec3(sin(r * 91. + b.y * 3.), cos(r * 57. + a.x * 3.), sin(r * 33. + b.z * 4.)) + .008 * vec3(sin(t + r * 60.), cos(t * 1.2 + r * 80.), 0.);
      p = rot * p; float up = level(p) - edge; p.y += up > 0. && r > .9 ? fract(r * 77. + t * .12) * .5 * (1. - g * .4) : 0.;
      vec4 q = view(p); float asp = res.x / res.y; vec2 v = (q.xy / q.w - ptr) * vec2(asp, 1.); q.xy += normalize(v + 1e-4) * vec2(1. / asp, 1.) * .1 * exp(-dot(v, v) * 16.) * q.w;
      gl_Position = q; gl_PointSize = dpr * (r > .985 ? 4.5 : 1.2 + r * 1.3) * 4.4 / q.w;
      float near = clamp((p.z + 1.2) / 2.2, 0., 1.);
      k = vec4(mix(mix(vec3(.34, .47, .72), vec3(.95, .95, .92), near), vec3(1., .42, .18), step(.8, r)), step(0., up) * (.2 + .7 * near) * fade);
    }`, 'varying vec4 k; void main() { float g = (1. - smoothstep(.12, .5, length(gl_PointCoord - .5))) * k.a; gl_FragColor = vec4(k.rgb * g, g * .5); }');
  if (!solid || !wire || !dots) return;
  const buf = (d, kind = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, d, gl.STATIC_DRAW); return b; };
  const things = Things.all.map(f => { const m = Things.mesh(f(), N); return { v: buf(m.v), dots: buf(m.dots), face: buf(m.face, gl.ELEMENT_ARRAY_BUFFER), line: buf(m.line, gl.ELEMENT_ARRAY_BUFFER), faces: m.face.length, lines: m.line.length }; });
  const rb = buf(Float32Array.from({ length: N }, Math.random));
  const bind = (i, b, k, step = 0, at = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, step, at); };
  let ptr = [9, 9], aim = [9, 9], on = true, raf = 0, dpr = 1, now = HALF, level = 0, last = 0, gaps = [], rest = !quick;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, level ? 1 : 2); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; gl.viewport(0, 0, cv.width, cv.height); if (calm || rest || still()) draw(now); };
  function draw(ms) {
    const t = ms / 1000, lap = Math.floor(t / LAP), one = things[lap % 3], old = things[(lap + 2) % 3], s = Things.plan(t / LAP % 1), wide = cv.width > cv.height, asp = cv.width / cv.height, rot = Things.turnOf(t), start = calm || rest ? 1 : Math.min(1, t / 1.2);
    ptr = ptr.map((v, k) => v + (aim[k] - v) * .12);
    const use = (k, more) => { gl.useProgram(k.p); const all = { res: [cv.width, cv.height], off: wide ? [Math.min(.5, .29 * asp), .06] : [0, .4], grow: wide ? Math.min(1, asp * .66) : Math.max(asp * 1.05, .46), edge: s.edge, ...more }; for (const n in all) if (k.u[n]) Array.isArray(all[n]) ? gl.uniform2fv(k.u[n], all[n]) : gl.uniform1f(k.u[n], all[n]); gl.uniformMatrix3fv(k.u.rot, false, rot); };
    gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    bind(0, one.v, 3, 36, 0); bind(1, one.v, 3, 36, 12); bind(2, one.v, 3, 36, 24);
    use(solid, { fade: start }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, one.face); gl.drawElements(gl.TRIANGLES, one.faces, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    use(wire, { fade: s.wire * start }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, one.line); gl.drawElements(gl.LINES, one.lines, gl.UNSIGNED_SHORT, 0);
    bind(0, old.dots, 3); bind(1, one.dots, 3); bind(2, rb, 1);
    use(dots, { m: s.gather, t, dpr, ptr, fade: start }); gl.drawArrays(gl.POINTS, 0, level ? N / 2 : N);
  }
  // A device that cannot keep up gets fewer dots, then a still picture
  const pace = ms => {
    if (last) gaps.push(ms - last);
    last = ms; if (gaps.length < 6) return;
    const slow = gaps.sort((a, b) => a - b)[3] > 50; gaps = []; if (!slow) return;
    if (++level === 1) size(); else { rest = true; draw(now = HALF); idle(); }
  };
  const idle = () => { $('home').querySelector('.pause').hidden = true; }; // nothing moves here, so there is nothing to pause
  const tick = ms => { if (rest) return; if (still()) last = 0; else { draw(now = ms); pace(ms); } raf = on ? requestAnimationFrame(tick) : 0; if (!on) last = 0; };
  addEventListener('resize', size); size(); if (rest) idle();
  $('home').addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); aim = [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; if (ptr[0] > 5) ptr = aim; });
  if (!calm && !rest) watch(cv, v => { on = v; if (v && !raf) raf = requestAnimationFrame(tick); });
})();
