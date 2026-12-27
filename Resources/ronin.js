// Ronin: a robot samurai with the same brain as Notchling (creature.js), drawn as a real 3D model.
// The horns are its antennae, so they show its mood. It has no mouth: the visor does all the acting.
// Everything is generated here in plain WebGL. No libraries, no model files, no network.
const RONIN = {
  lacquer: '#1d2f93', trim: '#ffb52e', cord: '#e0301e', shell: '#f4ecdc', metal: '#2b2f3d', glass: '#07090f',
  eyes: '#45e0ff', angry: '#ff6a24', happy: '#ff9cc4', low: '#ff3b3b', charged: '#4dff9a', ink: '#1a1d3a',
};
const RONIN_LINES = {
  worry: ['...the light fades', 'i sense a hinge', 'hm. a draft.'],
  brace: ['NOT TODAY', 'HONOR HOLDS THE LID', 'MY BLADE BENDS. I DO NOT', 'STAND DOWN'],
  squash: ['a worthy opponent', 'tell my charger... i fought', 'dishonor. flat dishonor.'],
  offended: ['i turn my back on you.', 'we shall not speak of this', 'a haiku: no.'],
  slammed: ['a SLAM? have you no code?', 'cowardly. swift, but cowardly', 'that dented my ancestors'],
  grudge: ['your name is in the scroll', 'i have no master now', 'trust: 404'],
  hurt: ['i would have died for you', 'you were my shogun', '...et tu, thumb'],
  pet: ['this is... acceptable', 'the armor purrs. ignore it', 'left horn. yes. there.'],
  forgive: ['honor is restored', 'very well. we ride again', 'forgiven. not forgotten.'],
  wake: ['i was meditating', 'rebooting honor.exe', 'the blade never sleeps. i do'],
  hungry: ['a samurai needs... volts', 'my spirit is fading', 'bring me the sacred cable'],
  eat: ['one cut. one charge.', 'sliced, then savored', 'itadakimasu'],
};

// 4x4 matrices, column-major
const M4 = {
  mul: (...ms) => ms.reduce((a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  }),
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  scale: (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  point: (m, [x, y, z], w = 1) => [0, 1, 2].map(r => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r] * w),
};
const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// Surfaces: [roughness, metalness, clear coat, kind]. Kind 1 is the visor, 2 is the crest light, 3 is grainy (stone, moss and wood, for lintel.js), 4 is skin with a painted face (sanba.js).
const LACQUER = [.38, 0, 1, 0], CERAMIC = [.42, 0, .7, 0], GOLD = [.24, 1, 0, 0], CLOTH = [.8, 0, 0, 0], STEEL = [.4, .85, 0, 0];

class Mesh { // collects shapes into one vertex buffer
  constructor() { this.v = []; this.i = []; this.n = 0; }
  // a surface from f(u, v), both 0 to 1. col may be a function of (u, v)
  sheet(f, nu, nv, col, mat) {
    const e = 1e-3, base = this.n, c = v => clamp(v, 2e-3, 1 - 2e-3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, a = c(u), b = c(v), p0 = f(a - e, b), p1 = f(a + e, b), q0 = f(a, b - e), q1 = f(a, b + e);
      const n = unit(cross(p1.map((x, k) => x - p0[k]), q1.map((x, k) => x - q0[k])));
      this.v.push(...f(u, v), ...n, ...(typeof col === 'function' ? col(u, v) : col), ...mat); this.n++;
    }
    this.join(base, nu, nv); return this;
  }
  // rounded box to ball, depending on n (2 is a ball, 4 is a soft box)
  blob(at, r, n, col, mat, rot = null, seg = 24) {
    const base = this.n, nu = seg, nv = Math.max(6, seg >> 1);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const th = i / nu * Math.PI * 2, ph = j / nv * Math.PI, d = [Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)];
      const k = d.reduce((s, x) => s + Math.abs(x) ** n, 0) ** (-1 / n);
      let p = d.map((x, a) => x * k * r[a]), nn = unit(p.map((x, a) => spow(x / r[a], n - 1) / r[a]));
      if (rot) { p = M4.point(rot, p); nn = M4.point(rot, nn, 0); }
      this.v.push(...p.map((x, a) => x + at[a]), ...nn, ...col, ...mat); this.n++;
    }
    this.join(base, nu, nv); return this;
  }
  join(base, nu, nv) {
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + nu + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  // a curved armour plate around the y axis, angles measured from the front
  plate(a0, a1, r0, y0, r1, y1, thick, col, edge, mat, peak = 0) {
    const L = Math.hypot(r1 - r0, y1 - y0), dr = (r1 - r0) / L, dy = (y1 - y0) / L;
    return this.sheet((u, v) => {
      const th = lerp(a0, a1, u), q = v * Math.PI * 2, end = Math.max(.02, Math.min(1, (1 - Math.abs(2 * u - 1)) * 14)) ** .5;
      const along = spow(Math.cos(q), .55) * L / 2 * lerp(.72, 1, end), out = spow(Math.sin(q), .8) * thick * end;
      const r = (r0 + r1) / 2 + along * dr - out * dy + peak * Math.max(0, Math.cos(th * 2.2)) * (along / L + .5), y = (y0 + y1) / 2 + along * dy + out * dr;
      return [Math.sin(th) * r, y, Math.cos(th) * r];
    }, 72, 28, (u, v) => Math.cos(v * Math.PI * 2) > .9 || u < .02 || u > .98 ? edge : col, mat);
  }
  // a tube along curve(t) with half-widths size(t) = [across, thick]. `side` points along "thick"
  tube(curve, size, side, col, mat, nu = 40, nv = 14, sharp = 1) {
    return this.sheet((u, v) => {
      const p = curve(u), a = curve(Math.max(0, u - .01)), b = curve(Math.min(1, u + .01)), dir = unit(b.map((x, k) => x - a[k]));
      const s = unit(cross(dir, side)), w = unit(cross(s, dir)), [h, k] = size(u), q = v * Math.PI * 2;
      const x = spow(Math.cos(q), sharp) * h, y = spow(Math.sin(q), sharp) * k;
      return p.map((c, i) => c + s[i] * x + w[i] * y);
    }, nu, nv, col, mat);
  }
}
const bezier = (...P) => t => [0, 1, 2].map(k => { const s = 1 - t; return s * s * s * P[0][k] + 3 * s * s * t * P[1][k] + 3 * s * t * t * P[2][k] + t * t * t * P[3][k]; });
const ring = (r, y, z = r) => t => [-Math.sin(t * 6.2832) * r, y, -Math.cos(t * 6.2832) * z]; // starts at the back, to hide the seam

function buildRonin() {
  const C = Object.fromEntries(['lacquer', 'trim', 'cord', 'shell', 'metal', 'glass'].map(k => [k, linear(RONIN[k])])), D = Math.PI / 180;
  const parts = {};
  // head: ceramic skull, glass visor, ribbed helmet bowl
  const h = parts.head = new Mesh();
  h.blob([0, -.16, 0], [.8, .68, .72], 2.6, C.shell, CERAMIC, null, 48);
  h.blob([0, -.17, .4], [.72, .48, .37], 3, C.metal, STEEL, null, 48);
  h.blob([0, -.17, .42], [.66, .42, .4], 3, C.glass, [.08, 0, 1, 1], null, 56);
  const rib = u => Math.abs(Math.cos(u * Math.PI * 16)) ** 26;
  h.sheet((u, v) => {
    const th = u * Math.PI * 2, ph = v * Math.PI / 2, r = .97 * Math.cos(ph) ** .85 * (1 + .03 * rib(u) * (1 - v ** 6));
    return [Math.sin(th) * r, .14 + .84 * Math.sin(ph), Math.cos(th) * r];
  }, 256, 28, (u, v) => rib(u) > .45 && v < .93 ? C.trim : C.lacquer, LACQUER);
  h.tube(ring(.975, .14), () => [.045, .04], [0, 1, 0], C.trim, GOLD, 72, 10);
  h.plate(-66 * D, 66 * D, .95, .19, 1.17, .07, .028, C.lacquer, C.trim, LACQUER, .08);
  h.blob([0, .985, 0], [.15, .04, .15], 2, C.trim, GOLD).blob([0, 1.02, 0], [.07, .06, .07], 2, C.trim, GOLD);
  // crest mount between the horns
  h.tube(t => [Math.sin(t * 6.2832) * .16, .37 + Math.cos(t * 6.2832) * .16, 1.02], () => [.04, .04], [0, 0, 1], C.trim, GOLD, 40, 10);
  h.blob([0, .37, .97], [.15, .15, .07], 2.4, C.metal, STEEL);
  // folded side plates, where a robot's ears would be
  for (const s of [-1, 1]) {
    const at = [s * .97, -.04, .6], rot = M4.ry(s * .5), push = d => at.map((x, i) => x + [Math.sin(s * .5), 0, Math.cos(.5)][i] * d);
    h.blob(at, [.26, .23, .03], 4, C.trim, GOLD, rot).blob(push(.02), [.225, .195, .035], 4, C.lacquer, LACQUER, rot);
    h.blob(push(.05), [.1, .1, .035], 2.4, C.trim, GOLD, rot).blob(push(.075), [.045, .045, .025], 2, C.cord, LACQUER, rot);
  }
  // cheek guard with a speaker grille, tied under the chin
  h.blob([0, -.68, .42], [.44, .19, .32], 3, C.cord, LACQUER, null, 36);
  for (let i = -2; i <= 2; i++) h.blob([i * .125, -.68, .735 - Math.abs(i) * .012], [.026, .085, .03], 3, C.metal, STEEL, null, 12);
  for (const s of [-1, 1]) h.blob([s * .1, -.92, .5], [.1, .05, .045], 2, C.cord, CLOTH, M4.rz(s * .35), 14);
  h.blob([0, -.91, .53], [.045, .05, .05], 2, C.cord, CLOTH, null, 12);

  parts.light = new Mesh().blob([0, .37, 1.04], [.115, .115, .045], 2, [.02, .02, .03], [.1, 0, 1, 2]);
  for (const [name, s] of [['hornL', -1], ['hornR', 1]]) parts[name] = new Mesh().tube(
    bezier([0, 0, 0], [s * .62, -.16, .02], [s * 1.3, .1, -.12], [s * 1.06, .86, -.3]),
    t => [.012 + .14 * (.5 + .5 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2)) * (1 - t) ** .7, .012 + .035 * (1 - t) ** .5], [0, 0, 1], C.trim, GOLD, 56, 20, 1.35);
  // neck guard: three hinged rows that flare and clamp
  for (let i = 0; i < 3; i++) {
    const m = parts['row' + i] = new Mesh(), r0 = .98 + i * .085, y0 = .1 - i * .2, r1 = r0 + .13, y1 = y0 - .25;
    m.plate(60 * D, 300 * D, r0, y0, r1, y1, .03, C.lacquer, C.trim, LACQUER);
    for (let a = 66; a <= 294; a += 7.6) m.blob([Math.sin(a * D) * (r0 + .085), y0 - .09, Math.cos(a * D) * (r0 + .085)], [.034, .09, .026], 3.5, C.cord, CLOTH, M4.ry(a * D), 10);
  }
  // body, with its origin at the neck
  const b = parts.body = new Mesh();
  b.blob([0, 0, 0], [.27, .16, .25], 2.4, C.metal, STEEL).blob([0, -.32, 0], [.5, .34, .4], 3, C.lacquer, LACQUER, null, 40);
  for (const y of [-.2, -.4]) for (let a = 0; a < 360; a += 12) {
    const x = Math.sin(a * D), z = Math.cos(a * D), k = (Math.abs(x / .5) ** 3 + Math.abs(z / .4) ** 3) ** (-1 / 3) * .985;
    b.blob([x * k, y, z * k], [.032, .072, .026], 3.5, C.cord, CLOTH, M4.ry(a * D), 10);
  }
  b.blob([0, -.3, .4], [.1, .1, .04], 2, C.trim, GOLD);
  b.tube(ring(.47, -.6, .38), () => [.065, .05], [0, 1, 0], C.cord, CLOTH, 48, 10);
  for (let k = 0; k < 7; k++) { // skirt plates
    const a = (k + .5) / 7 * 360 * D, rot = M4.mul(M4.ry(a), M4.rx(-.28)), at = [Math.sin(a) * .48, -.78, Math.cos(a) * .4];
    b.blob(at, [.185, .15, .025], 4, C.trim, GOLD, rot, 16).blob(at.map((x, i) => x + [Math.sin(a) * .015, .012, Math.cos(a) * .015][i]), [.165, .13, .03], 4, C.lacquer, LACQUER, rot, 16);
  }
  for (const s of [-1, 1]) {
    const rot = M4.rz(s * .3);
    b.blob([s * .64, -.27, 0], [.04, .25, .27], 4, C.trim, GOLD, rot).blob([s * .66, -.26, 0], [.05, .225, .245], 4, C.lacquer, LACQUER, rot);
    for (const y of [-.18, -.36]) for (const z of [-.14, 0, .14]) b.blob([s * (.71 + (-.26 - y) * .3), y, z], [.03, .06, .04], 3.5, C.cord, CLOTH, null, 10);
    b.blob([s * .22, -.9, 0], [.12, .14, .13], 2.4, C.metal, STEEL).blob([s * .23, -1.04, .07], [.17, .1, .24], 2.6, C.shell, CERAMIC);
  }
  // sword at the hip: the scabbard stays, the handle leaves when it is drawn
  b.tube(bezier([.55, -.52, .42], [.6, -.52, 0], [.72, -.64, -.6], [.8, -.9, -1.15]), t => [.06, .045 * (t > .98 ? .6 : 1)], [1, 0, 0], C.metal, LACQUER, 40, 12);
  parts.hilt = new Mesh().tube(bezier([.55, -.52, .44], [.53, -.5, .6], [.5, -.44, .8], [.46, -.38, .98]), () => [.05, .04], [1, 0, 0],
    u => (u * 7) % 1 < .3 ? C.shell : C.cord, CLOTH, 60, 12).blob([.55, -.52, .43], [.13, .13, .025], 2, C.trim, GOLD).blob([.46, -.38, .99], [.055, .055, .03], 2.5, C.trim, GOLD);
  for (const [name, s] of [['handL', -1], ['handR', 1]]) parts[name] = new Mesh()
    .blob([0, 0, 0], [.17, .155, .165], 2.5, C.shell, CERAMIC).blob([-s * .13, .0, .07], [.07, .08, .075], 2.2, C.shell, CERAMIC, null, 16)
    .blob([0, .13, 0], [.105, .07, .105], 2.6, C.metal, STEEL, null, 16).tube(ring(.11, .125), () => [.026, .026], [0, 1, 0], C.trim, GOLD, 30, 8);
  return parts;
}

const RONIN_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec4 m;
uniform mat4 M, VP, L; out vec3 W, N, C, P; out vec4 S, K;
void main() { vec4 w = M * vec4(p, 1.); W = w.xyz; N = transpose(inverse(mat3(M))) * n; C = c; K = m; P = p; S = L * vec4(w.xyz + normalize(N) * .02, 1.); gl_Position = VP * w; }`;
const RONIN_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 W, N, C, P; in vec4 S, K; out vec4 o;
uniform vec3 eye, sun, glow; uniform sampler2D face; uniform sampler2DShadow depth;
// a photo studio made of maths: soft key light, two coloured rim strips, a warm floor
vec3 env(vec3 d, float r) {
  float b = .03 + r * .5, e = 1. / (1. + r * 5.);
  vec3 c = mix(vec3(.12, .06, .06), vec3(.3, .38, .62), smoothstep(-.7 - r, .9 + r, d.y));
  vec3 k = normalize(vec3(-.5, .72, .62)), t = normalize(cross(k, vec3(0, 1, 0))), u = cross(t, k);
  float box = (1. - smoothstep(.34 - b, .34 + b, abs(dot(d, t)))) * (1. - smoothstep(.24 - b, .24 + b, abs(dot(d, u)))) * step(0., dot(d, k));
  c += vec3(1., .96, .9) * 9. * box * e;
  c += vec3(.35, .75, 1.) * 5. * smoothstep(.72 - b, .9 + b, dot(d, normalize(vec3(.95, .25, -.25)))) * e;
  c += vec3(1., .38, .55) * 4. * smoothstep(.74 - b, .92 + b, dot(d, normalize(vec3(-.95, -.15, -.3)))) * e;
  return c;
}
float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float grain(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
    mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + 1.), f.x), f.y), f.z);
}
void main() {
  vec3 V = normalize(eye - W), n = normalize(N), base = C; if (dot(n, V) < 0.) n = -n;
  if (K.w > 3.5) { if (P.z > 0.) base = pow(texture(face, vec2(P.x / 1.32 + .5, .5 - (P.y + .17) / .84)).rgb, vec3(2.2)); }
  else if (K.w > 2.5) {
    vec3 q = P * 9. + 20.; float a = grain(q), b = grain(q * 2.3);
    base *= .62 + .5 * a + .3 * b;
    n = normalize(n + .3 * (vec3(grain(q + vec3(.4, 0, 0)), grain(q + vec3(0, .4, 0)), grain(q + vec3(0, 0, .4))) - a));
  }
  float sh = 0.; vec3 s = S.xyz / S.w * .5 + .5;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) sh += texture(depth, vec3(s.xy + vec2(i, j) * .0016, s.z - .002));
  sh /= 9.;
  float r = K.x, metal = K.y, nv = max(dot(n, V), 0.), f5 = pow(1. - nv, 5.);
  vec3 R = reflect(-V, n), F0 = mix(vec3(.04), base, metal), F = F0 + (max(vec3(1. - r), F0) - F0) * f5;
  vec3 sky = mix(vec3(.16, .1, .12), vec3(.38, .44, .62), n.y * .5 + .5);
  float open = mix(.5, 1., sh);
  vec3 c = base * (1. - metal) * (sky * open + vec3(1., .95, .87) * 1.75 * max(dot(n, sun), 0.) * sh) + env(R, r) * F * open;
  float Fc = (.05 + .95 * f5) * K.z; c = c * (1. - Fc) + env(R, .05) * Fc * mix(.6, 1., sh);
  if (K.w > 1.5 && K.w < 2.5) c += glow * (.55 + .45 * nv);
  else if (K.w > .5 && K.w < 1.5 && P.z > .42) {
    vec3 e = pow(texture(face, vec2(P.x / 1.32 + .5, .5 - (P.y + .17) / .84)).rgb, vec3(2.2));
    c = c * .7 + e * 1.35;
  }
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

class RoninModel { // owns the WebGL side. Draws the parts into its own small canvas
  constructor(build = buildRonin) {
    this.canvas = document.createElement('canvas');
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) throw new Error('WebGL 2 is not available');
    const program = fs => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, RONIN_VS], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      }
      gl.linkProgram(p); const at = {};
      return { p, u: k => at[k] ??= gl.getUniformLocation(p, k) };
    };
    this.lit = program(RONIN_FS); this.dark = program('#version 300 es\nprecision lowp float; void main() {}');
    this.parts = {};
    for (const [k, m] of Object.entries(build())) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
      [[3, 0], [3, 12], [3, 24], [4, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, o); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW);
      this.parts[k] = { vao, vbo, n: m.i.length };
    }
    this.face = document.createElement('canvas'); this.face.width = 256; this.face.height = 164;
    this.faceTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.faceTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024);
    for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['COMPARE_MODE', gl.COMPARE_REF_TO_TEXTURE], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    gl.enable(gl.DEPTH_TEST);
    // camera 13 units back, framing SPAN units either side of the centre
    const n = 8, f = 18, k = 13 / RoninModel.SPAN;
    this.VP = M4.mul(new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, (n + f) / (n - f), -1, 0, 0, 2 * n * f / (n - f), 0]), M4.move(0, 0, -13));
    const z = this.sun = unit([-.42, .72, .62]), x = unit(cross([0, 1, 0], z)), y = cross(z, x), q = 1 / 3;
    this.L = new Float32Array([x[0] * q, y[0] * q, -z[0] * q, 0, x[1] * q, y[1] * q, -z[1] * q, 0, x[2] * q, y[2] * q, -z[2] * q, 0, 0, 0, 0, 1]);
  }
  static SPAN = 2.7;
  reshape(k, m) { // new positions for a part that bends. The mesh must have the same layout as before
    const { gl } = this; gl.bindBuffer(gl.ARRAY_BUFFER, this.parts[k].vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.DYNAMIC_DRAW);
  }
  // pose maps part names to matrices. `only` draws a subset and reuses the last shadows
  render(px, pose, glow, only = null) {
    const { gl } = this, all = Object.keys(pose);
    if (this.canvas.width !== px) this.canvas.width = this.canvas.height = px;
    const pass = (prog, VP, names) => {
      gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.u('VP'), false, VP);
      if (prog === this.lit) {
        gl.uniformMatrix4fv(prog.u('L'), false, this.L); gl.uniform3f(prog.u('eye'), 0, 0, 13); gl.uniform3fv(prog.u('sun'), this.sun); gl.uniform3fv(prog.u('glow'), glow);
        gl.uniform1i(prog.u('face'), 0); gl.uniform1i(prog.u('depth'), 1);
      }
      for (const k of names) { gl.uniformMatrix4fv(prog.u('M'), false, pose[k]); gl.bindVertexArray(this.parts[k].vao); gl.drawElements(gl.TRIANGLES, this.parts[k].n, gl.UNSIGNED_INT, 0); }
    };
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
    if (!only) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); pass(this.dark, this.L, all.filter(k => k !== 'straw')); // too thin to cast a clean shadow
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.faceTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.face); gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    pass(this.lit, this.VP, only || all);
    return this.canvas;
  }
}

class Ronin extends Notchling {
  static model = null;
  static build = buildRonin;
  static getModel() { // one per character, and rebuilt if the GPU drops it
    if (this.model?.gl.isContextLost()) this.model = null;
    return this.model ??= new RoninModel(this.build);
  }
  constructor(canvas, opts) {
    super(canvas, opts); this.constructor.getModel();
    this.ink = RONIN.ink; this.lines = RONIN_LINES;
    // extra springs: head turn, somersault, horns, neck guard, body tucked into the helmet, both hands
    for (const k of ['tuck', 'yaw', 'pitch', 'tilt', 'roll', 'horn', 'row', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz']) this.p[k] = this.v[k] = 0;
    this.p.tuck = 1; this.p.e = -1.2; // jumps out of the notch
  }
  get U() { return this.nw * .21; }
  get hitbox() { return { R: this.U, by: this.nh + this.U * this.p.e }; }
  get every() { // 3D costs more, so it slows right down when nothing moves
    if (!this.calm || this.p.dang > .05) return 1;
    return this.stillT < .6 || Math.abs(this.v.yaw) > .05 ? 2 : 5;
  }
  pose(T, m) { // same moods as Notchling, different acting
    const { t, modeT } = this, shy = this.memory.trust < 25, dx = this.mouse.x - this.W / 2, dy = this.mouse.y - this.nh - this.U;
    const look = { yaw: clamp(dx / 420, -1, 1) * .75, pitch: clamp(dy / 600, -.35, 1) * .38 };
    const hands = (x, y, z, x2 = x, y2 = y, z2 = z) => ({ lx: -x, ly: y, lz: z, rx: x2, ry: y2, rz: z2 });
    const glance = modeT > 1.4 && modeT < 2.5, cut = modeT > .62;
    const A = {
      idle:     { e: (shy ? .3 : .98) + Math.sin(t * 1.6) * .03, ...look, tilt: Math.sin(t * .7) * .03, horn: shy ? -.25 : Math.sin(t * 1.6) * .03, tuck: 1, ...hands(.62, -1.35, .25) },
      dangle:   { e: 1.95 + Math.sin(t * 1.7) * .05, yaw: Math.sin(t * .9) * .9, roll: Math.PI, horn: .06, row: .5, ...hands(.03, -1.02, .72, .03, -1.27, .72) },
      worry:    { e: 1.05, ...look, tilt: Math.sin(t * 31) * .02, horn: -.38 + Math.sin(t * 34) * .03, row: .5 + Math.sin(t * 40) * .3, ...hands(.3, -1, .85) },
      brace:    { e: 1.35, pitch: .16, horn: .12, row: 1.3, ...hands(0, -1.1, .95, 0, -1.4, .95) },
      squash:   { e: 1.05, pitch: -.2, horn: -.6, row: 1.6, ...hands(0, -1.45, .95, 0, -1.7, .95) },
      offended: { e: 1.5, yaw: glance ? .95 : 2.7, pitch: glance ? .1 : -.08, horn: .1, row: -.2, ...hands(.14, -1.2, .58, .14, -1.28, .66) },
      pet:      { e: 1.3 + Math.sin(t * 9) * .02, yaw: Math.sin(t * 3) * .12, pitch: -.1, tilt: Math.sin(t * 4.5) * .13, horn: .1 + Math.sin(t * 13) * .07, row: .7, ...hands(.72, -.8, .72) },
      sleep:    { e: .72 + Math.sin(t * .9) * .05, yaw: .12, pitch: .3, tilt: .13, horn: -.3 + Math.sin(t * .9) * .05, row: -.6, tuck: 1, ...hands(.25, -1.3, .5) },
      wake:     { e: 1.05, tilt: -.1, horn: modeT < .5 ? -.2 : .22, row: 1, ...hands(.6, -1.2, .35) },
      hungry:   { e: 1.45, ...look, pitch: .12, tilt: .12, horn: -.42, row: -.3, ...hands(.17, -1.08 + Math.sin(t * 4) * .04, .95) },
      eat:      { e: 1.45, yaw: modeT < 1.5 ? .55 : 0, pitch: modeT < 1.5 ? .08 : -.12, horn: cut ? .16 : 0, row: cut ? 1 : 0, ...hands(.5, -1.2, .45, .82, cut ? -1.3 : -.95, .6) },
    }[m];
    // T.e is .2 when the sulk is ending, which means duck out of sight
    return Object.assign(T, { yaw: 0, pitch: 0, tilt: 0, roll: 0, horn: 0, row: 0, tuck: 0 }, A, m === 'offended' && T.e === .2 ? { e: .1 } : {});
  }

  draw() {
    const { g, W, H, nh, p, t, U, mode, modeT } = this, cx = W / 2, T3 = Ronin.getModel(), I = M4;
    g.clearRect(0, 0, W, H);
    const b = clamp(p.brace), sq = clamp(p.sq, 0, 1.1), dang = clamp(p.dang), strain = b * (mode === 'brace' ? 1 : .15) * (.4 + sq * 1.6);
    const x = cx + Math.sin(t * 61) * 1.4 * strain + Math.sin(t * 1.7) * U * .3 * dang, y = nh + U * p.e + Math.sin(t * 47) * strain; // centre of the head
    const sx = 1 + sq * .4, sy = 1 - sq * .45, mid = y + U * .45;
    const at = (px, py) => [x + px * U * sx, mid - (py + .45) * U * sy]; // model units to pixels, facing forward

    if (this.festive) this.snow();
    if (dang > .05) { // silk cord around the feet
      const fy = mid + U * 1.45 * Math.cos(p.roll);
      for (const [c, w] of [[RONIN.ink, 5.5], [RONIN.cord, 3]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, nh - 4); g.quadraticCurveTo(cx, (nh + fy) / 2, x, Math.max(nh, fy)); g.stroke(); }
    }

    // pose the model
    const root = I.mul(I.rz(p.roll), I.scale(sx, sy, 1), I.move(0, .45, 0));
    const head = I.mul(root, I.ry(p.yaw), I.rx(p.pitch), I.rz(p.tilt)), arms = I.mul(root, I.ry(p.yaw * lerp(.5, .95, clamp(Math.abs(p.yaw) - .8))), I.move(0, p.tuck * .25, 0), I.scale(...[1, 1, 1].map(() => lerp(1, .35, clamp(p.tuck)))));
    const torso = I.mul(arms, I.move(0, -.86, 0));
    const whip = clamp(this.v.yaw * .035, -.25, .25), horn = s => I.mul(head, I.move(s * .13, .33, 1.02), I.rz(s * p.horn + whip));
    const armed = b > .3 || (mode === 'eat' && modeT < 1.7), out = p.tuck < .95, pose = { head, light: head, hornL: horn(-1), hornR: horn(1) };
    for (let i = 0; i < 3; i++) { const k = 1 + p.row * .035 * (i + 1); pose['row' + i] = I.mul(head, I.move(0, -p.row * .035 * i, 0), I.scale(k, 1, k)); }
    if (out) pose.body = torso;
    if (out && !armed) pose.hilt = torso;
    if (out) pose.handL = I.mul(arms, I.move(p.lx, p.ly, p.lz)), pose.handR = I.mul(arms, I.move(p.rx, p.ry, p.rz));

    // crest light: the battery at a glance
    const low = this.hungry, charge = mode === 'eat' ? clamp((modeT - 2) * 2) : 0, beat = mode === 'sleep' ? .25 + .2 * Math.sin(t * .9) : low ? (Math.sin(t * 5) > 0 ? 1 : .12) : .9 + .15 * Math.sin(t * 2);
    const glow = linear(charge ? RONIN.charged : low ? RONIN.low : b > .4 ? RONIN.angry : p.love > .5 ? RONIN.happy : RONIN.eyes).map(c => c * (beat * 1.7 + charge * 2));
    this.visor(T3.face);
    const S = U * RoninModel.SPAN * 2, px = Math.min(2048, Math.round(S * (window.devicePixelRatio || 1)));
    const paint = only => g.drawImage(T3.render(px, pose, glow, only), x - S / 2, mid - S / 2, S, S);
    paint(null);

    if (b > .05) { // the sword holds the lid up, and bends
      const [hx, hy] = at(0, -1.62 - sq * .3), tip = lerp(hy + U, H - 10, b), bow = sq * Math.min(W * .16, (H - hy) * .34) + U * .1;
      this.blade(hx, hy, cx + bow * .15, tip, bow, U * .13);
      this.grip(hx, hy, Math.atan2(bow * 1.2, tip - hy) * -.8, U * (1 - sq * .4));
      if (out) paint(['handL', 'handR']);
      if (mode === 'brace') this.floaters(7, 1.7, (u, i) => { // sparks where the point bites
        const a = -Math.PI * (.08 + .84 * ((i * 37 % 100) / 100)), d = u * U * (.7 + sq);
        g.strokeStyle = i % 2 ? '#ffe08a' : RONIN.angry; g.lineWidth = 2; g.beginPath();
        g.moveTo(cx + Math.cos(a) * d, tip + Math.sin(a) * d + u * u * 12); g.lineTo(cx + Math.cos(a) * d * 1.3, tip + Math.sin(a) * d * 1.3 + u * u * 12); g.stroke();
      });
    }
    if (mode === 'eat') this.slice(x, y, U, at);
    if (p.love > .3) this.floaters(7, .3, (u, i) => { // cherry blossom
      const s = U * (.13 + i % 3 * .03), px = x + (i % 2 ? 1 : -1) * U * (1.35 + (i * 31 % 50) / 60) + Math.sin(u * 7 + i * 2) * U * .22, py = nh + U * (.1 + u * 2.7);
      g.save(); g.translate(px, py); g.rotate(u * 5 + i); g.scale(1, .55 + .45 * Math.sin(u * 9 + i));
      const c = g.createLinearGradient(0, -s, 0, s); c.addColorStop(0, '#fff0f5'); c.addColorStop(1, '#ff8fb8'); g.fillStyle = c;
      g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 1.1, s * .2, -s * .8, -s, -s * .18, -s); g.lineTo(0, -s * .72); g.lineTo(s * .18, -s); g.bezierCurveTo(s * .8, -s, s * 1.1, s * .2, 0, s); g.fill(); g.restore();
    });
    if (mode === 'sleep') this.zzz(x, U, RONIN.eyes, RONIN.ink);
    this.notch();
    if (this.line) this.bubble(x + U * (mode === 'eat' ? 3 : 1.5) * sx + 10, y, Math.min(1, this.lineT * 9));
  }

  snow() { // December only
    const { g, nw, nh, U } = this;
    this.floaters(6, .16, (u, i) => {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(this.W / 2 + ((i * 67 % 100) / 50 - 1) * nw * .62 + Math.sin(u * 6 + i) * 7, nh + u * U * 3, 1.4 + i % 3 * .6, 0, 7); g.fill();
    });
  }
  zzz(x, U, fill, ink) {
    const { g, nh } = this;
    this.floaters(3, .28, (u, i) => {
      g.font = `900 ${11 + u * 11}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; g.textBaseline = 'middle';
      const zx = x + U * (1.45 + u * .9), zy = nh + 12 + u * U * 1.1 + Math.sin(u * 8) * 3;
      g.fillStyle = fill; g.strokeStyle = ink; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeText('z', zx, zy); g.fillText('z', zx, zy);
    });
  }
  notch() { // over the top, so the character comes from behind it
    const { g, W, nw, nh } = this;
    g.fillStyle = '#000'; g.beginPath(); g.roundRect((W - nw) / 2, -20, nw, nh + 20, [0, 0, 11, 11]); g.fill();
  }
  blade(x0, y0, x1, y1, bow, w) { // a katana blade from the guard to the point, bent sideways by `bow`
    const { g } = this, n = 90, P = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / L, ny = -(x1 - x0) / L, k = Math.sin(u * Math.PI) * bow;
      P.push([lerp(x0, x1, u) + nx * k, lerp(y0, y1, u) + ny * k]);
    }
    const strip = (a, z, fill) => { // the band between offsets a(u) and z(u), from -1 (spine) to 1 (edge)
      const A = [], Z = [];
      P.forEach(([x, y], i) => {
        const u = i / n, [ax, ay] = P[Math.max(0, i - 1)], [bx, by] = P[Math.min(n, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1;
        const nx = (by - ay) / l * w * lerp(1, .8, u), ny = -(bx - ax) / l * w * lerp(1, .8, u), tip = clamp((1 - u) / .07);
        const e = a(u), f = Math.min(z(u), lerp(-1, 1, tip ** .7)); A.push([x + nx * Math.min(e, f), y + ny * Math.min(e, f)]); Z.unshift([x + nx * f, y + ny * f]);
      });
      g.beginPath(); [...A, ...Z].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = fill; g.fill();
    };
    const hamon = u => .15 + Math.sin(u * 70) * .16 + Math.sin(u * 31) * .1, shine = (this.t * .55) % 1.6;
    strip(() => -1.25, () => 1.2, RONIN.ink); strip(() => -1, () => 1, '#aebbd0'); strip(() => -1, () => -.45, '#6d7b96'); strip(hamon, () => 1, '#f7fbff');
    strip(() => -.85, u => -.85 + 1.8 * clamp(1 - Math.abs(u - shine) * 9), 'rgba(255,255,255,.85)');
  }
  grip(x, y, a, U, cord = RONIN.cord, wrap = RONIN.shell) { // handle and guard, pointing up from (x, y)
    const { g } = this, w = U * .1, h = U * .82;
    g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 2; g.strokeStyle = RONIN.ink;
    g.fillStyle = cord; g.beginPath(); g.roundRect(-w, -h, w * 2, h, w * .6); g.fill(); g.stroke();
    g.fillStyle = wrap; for (let i = 0; i < 5; i++) { const c = -h * (.14 + i * .18); g.beginPath(); g.moveTo(0, c - w * .75); g.lineTo(w * .6, c); g.lineTo(0, c + w * .75); g.lineTo(-w * .6, c); g.fill(); }
    const m = g.createLinearGradient(-w * 3, 0, w * 3, 0); m.addColorStop(0, '#a8691a'); m.addColorStop(.35, '#ffe9a8'); m.addColorStop(1, '#c98a24'); g.fillStyle = m;
    g.beginPath(); g.roundRect(-w * 1.25, -h - w * .7, w * 2.5, w * 1.3, w * .5); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, w * 2.7, w * .8, 0, 0, 7); g.fill(); g.stroke(); g.restore();
  }
  slice(x, y, U, at) { // cuts a lightning bolt in half, then absorbs both halves through the crest
    const { g, modeT: m, p } = this, cut = clamp((m - .62) / .13), split = clamp((m - .72) / .5), pull = clamp((m - 1.35) / .65) ** 2;
    const [hx, hy] = at(p.rx, p.ry), bx = x + U * 2.05, by = lerp(this.nh - U, y + U * .55, 1 - (1 - clamp(m / .4)) ** 3), [gx, gy] = at(0, .37);
    for (const s of [-1, 1]) {
      if (pull >= 1) break;
      const px = lerp(bx + s * split * U * .12, gx, pull), py = lerp(by + s * split * U * .32, gy, pull) - Math.sin(pull * Math.PI) * U * .5, k = U * 1.15 * (1 - pull * .8);
      g.save(); g.translate(px, py); g.rotate(s * split * .35 + pull * 5 * s);
      g.beginPath(); g.moveTo(-k, k * .12); g.lineTo(k, -k * .12); g.lineTo(k, s * k); g.lineTo(-k, s * k); g.closePath(); g.clip();
      g.fillStyle = '#ffd23f'; g.strokeStyle = RONIN.ink; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath();
      [[.15, -.75], [-.42, .1], [-.05, .1], [-.2, .75], [.44, -.14], [.06, -.14], [.36, -.75]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * k, b * k)); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    if (m < 1.7) {
      const a = lerp(-1.25, 1.05, 1 - (1 - cut) ** 2), L = U * 1.9;
      g.globalAlpha = Math.min(clamp(m * 6), clamp((1.7 - m) * 5));
      this.blade(hx + Math.cos(a) * U * .12, hy + Math.sin(a) * U * .12, hx + Math.cos(a) * L, hy + Math.sin(a) * L, -U * .09, U * .085); this.grip(hx + Math.cos(a) * U * .12, hy + Math.sin(a) * U * .12, a - Math.PI / 2, U * .7);
      const fade = clamp((m - .62) * 12) * (1 - clamp((m - .8) / .3));
      if (fade > 0) { // the arc it leaves behind
        g.globalAlpha = fade; g.fillStyle = '#eafcff'; g.shadowColor = RONIN.eyes; g.shadowBlur = 18; g.beginPath();
        g.arc(hx, hy, L * 1.04, -1.25, a); g.arc(hx - U * .2, hy, L * .97, a, -1.25, true); g.fill(); g.shadowBlur = 0;
      }
      g.globalAlpha = 1;
    }
    const pop = clamp((m - 2) / .45);
    if (pop > 0 && pop < 1) { g.globalAlpha = 1 - pop; g.strokeStyle = RONIN.charged; g.lineWidth = 3; g.beginPath(); g.arc(gx, gy, U * (.2 + pop * 1.3), 0, 7); g.stroke(); g.globalAlpha = 1; }
  }

  visor(c) { // the face, painted on the glass
    const f = c.getContext('2d'), { mode: m, modeT, t, p } = this, w = c.width, h = c.height, wide = clamp(p.worry);
    f.setTransform(1, 0, 0, 1, 0, 0); f.shadowBlur = 0; f.fillStyle = '#000'; f.fillRect(0, 0, w, h);
    const charging = m === 'eat' && modeT > 1.95, battery = charging || (m === 'hungry' && modeT % 2.4 > 1.2);
    const col = charging ? RONIN.charged : m === 'hungry' ? RONIN.low : m === 'brace' || p.off > .4 ? RONIN.angry : p.love > .5 ? RONIN.happy : RONIN.eyes;
    f.fillStyle = f.strokeStyle = col; f.shadowColor = col; f.shadowBlur = 16; f.lineCap = f.lineJoin = 'round';
    f.translate(w / 2, h / 2 + 8);
    if (battery) {
      f.lineWidth = 8; f.beginPath(); f.roundRect(-56, -30, 104, 60, 14); f.stroke(); f.beginPath(); f.roundRect(56, -12, 9, 24, 4); f.fill();
      const full = charging ? clamp((modeT - 1.95) / .8) : .14;
      if (charging || Math.sin(t * 9) > -.3) { f.beginPath(); f.roundRect(-44, -18, Math.max(10, 80 * full), 36, 6); f.fill(); }
      return;
    }
    const near = (this.mouse.x - this.W / 2) / 420, gaze = this.stillT > 30 ? Math.sin(t * .5) * 6 : clamp(near, -1, 1) * 9;
    if (m !== 'sleep' && p.off < .4) f.translate(gaze + (wide > .5 ? Math.sin(t * 50) * 1.5 : 0), 0);
    for (const s of [-1, 1]) {
      const x = s * 50; f.save(); f.translate(x, 0);
      if (p.sq > .8) { f.lineWidth = 13; f.beginPath(); f.moveTo(s * 20, -24); f.lineTo(-s * 16, 0); f.lineTo(s * 20, 24); f.stroke(); }
      else if (p.love > .5) { f.lineWidth = 13; f.beginPath(); f.arc(0, 14, 25, 3.5, 5.92); f.stroke(); }
      else if (m === 'sleep') { f.globalAlpha = .45 + .25 * Math.sin(t * .9); f.lineWidth = 9; f.beginPath(); f.arc(0, -8, 22, .5, 2.64); f.stroke(); }
      else if (m === 'brace' || p.off > .4 || (m === 'eat' && modeT < 1.2)) { // resolve: slanted top edge
        const cutY = m === 'eat' ? 2 : -8; f.beginPath(); f.moveTo(-s * 25, cutY + 9); f.lineTo(s * 25, cutY - 17); f.lineTo(s * 25, 12); f.quadraticCurveTo(s * 22, 28, 0, 28); f.quadraticCurveTo(-s * 25, 28, -s * 25, cutY + 9); f.fill();
      } else if (wide > .6) { f.lineWidth = 9; f.beginPath(); f.arc(0, 0, 28, 0, 7); f.stroke(); f.beginPath(); f.arc(0, 5, 8, 0, 7); f.fill(); }
      else if (m === 'hungry') { f.rotate(s * .32); f.beginPath(); f.roundRect(-17, -14, 34, 36, 14); f.fill(); }
      else {
        const boot = m === 'wake' ? clamp((modeT - .2) * 2.5) * (Math.sin(t * 40) > -.6 || modeT > .9 ? 1 : .3) : 1;
        const hh = Math.max(7, 58 * boot * (this.blink < 0 ? .08 : 1)); f.beginPath(); f.roundRect(-17, -hh / 2, 34, hh, Math.min(17, hh / 2)); f.fill();
      }
      f.restore();
    }
  }
}

// Falls back to Notchling if this browser cannot draw 3D.
function makeCreature(kind, canvas, opts) {
  const Kind = { ronin: Ronin, lintel: Lintel, sanba: Sanba }[kind];
  if (Kind) try { return new Kind(canvas, opts); } catch (e) { console.warn(`${kind} is unavailable:`, e.message); }
  return new Notchling(canvas, opts);
}
