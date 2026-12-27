// Sanba ("three blades"): a wandering swordsman. Same brain as Notchling, same 3D engine as Ronin.
// Two swords for his hands and a third for his ponytail, which is really a giant ink brush, so his cuts land as brush strokes.
// The gems on the three pommels are a battery gauge: one goes out for every third you use.
const SANBA = {
  skin: '#d08a5c', hair: '#35305f', tip: '#ff4f2e', robe: '#f3e6cd', trim: '#e2452b', sash: '#3a2f63', trousers: '#27516b',
  gold: '#f2b544', steel: '#c9d3e2', straw: '#e6c25a', wrap: '#f6efe2', sole: '#8a5a33',
  hilts: ['#e2452b', '#2f9fb0', '#5b3fa0'], sheaths: ['#8f1f1c', '#17606e', '#332063'],
  eyes: '#ffb02e', angry: '#ff5a24', low: '#ff3b3b', charged: '#7dffa0', ink: '#1c1730',
};
const SANBA_LINES = {
  worry: ['something is coming', 'hm. good. i was bored', 'the light flinched first'],
  brace: ['IS THAT ALL?', 'THREE BLADES. ZERO DOORS', 'PUSH HARDER', 'I DO NOT FOLD'],
  squash: ['...best of three', 'i have had worse naps', 'still standing. technically'],
  offended: ['i had it handled', 'that was a warm-up', 'hmph.'],
  slammed: ['a slam? fight me properly', 'no bow. no manners', 'you cut the scene short'],
  grudge: ['i sharpen these for you', 'go away. i am training', 'your turn is coming'],
  hurt: ['i guarded your back', 'we shared a roof', '...that one landed'],
  pet: ['tch. who asked you', 'the hair is NOT wagging', "i'm allowing this"],
  forgive: ['fine. we are even', 'buy me lunch, then', 'forgotten. mostly'],
  wake: ['who won?', 'i was resting my swords', 'ten more hours'],
  hungry: ['cannot cut... on empty', 'food. or a fight. food', 'my stomach drew first'],
  eat: ['three cuts. one breath', 'seconds.', 'too slow, lightning'],
};

function buildSanba() {
  const C = Object.fromEntries(['skin', 'hair', 'tip', 'robe', 'trim', 'sash', 'trousers', 'gold', 'steel', 'straw', 'wrap', 'sole'].map(k => [k, linear(SANBA[k])]));
  const SKIN = [.6, 0, .12, 0], FACE = [.95, 0, 0, 4], HAIR = [.45, 0, .3, 0], BLADE = [.2, .9, 0, 0], parts = {};
  // a pointed lock of hair along a curve
  const lock = (m, P, w, flat = .6, tipAt = 9) => m.tube(bezier(...P), u => { const k = w * Math.min(1, .55 + u * 2) * (1 - u) ** .75 + .004; return [k, k * flat]; }, [0, 0, 1], u => u > tipAt ? C.tip : C.hair, HAIR, 26, 14);

  // head: the face itself is painted by visor()
  const h = parts.head = new Mesh();
  h.blob([0, -.16, 0], [.82, .7, .72], 2.6, C.skin, FACE, null, 56);
  h.blob([0, -.3, .72], [.065, .06, .07], 2.2, C.skin, SKIN, null, 16);
  for (const s of [-1, 1]) h.blob([s * .83, -.2, .06], [.1, .17, .1], 2.2, C.skin, SKIN, null, 18);
  h.blob([0, .24, -.13], [.9, .66, .8], 2.3, C.hair, HAIR, null, 48).blob([0, -.1, -.3], [.86, .62, .58], 2.4, C.hair, HAIR, null, 40);
  // a windswept fringe, parted off-centre
  for (const [x0, x1, x2, y2, w] of [[.12, -.2, -.44, .1, .17], [.18, -.04, -.12, .12, .15], [.22, .3, .22, .11, .14], [.3, .56, .58, .08, .17], [-.05, -.56, -.76, .02, .18], [.4, .84, .84, -.06, .16]])
    lock(h, [[x0, .82, .3], [x0 + (x1 - x0) * .5, .8, .74], [x1, .5, .9], [x2, y2, .72]], w, .5);
  for (const s of [-1, 1]) {
    lock(h, [[s * .74, .3, .34], [s * .98, .1, .42], [s * .96, -.25, .44], [s * .84, -.52, .5]], .13);
    for (const [y, l, w] of [[.62, .42, .2], [.3, .5, .22], [-.05, .46, .2], [-.36, .36, .17]]) lock(h, [[s * .5, y, -.4], [s * .85, y + .1, -.45], [s * (.95 + l * .3), y + .02, -.42], [s * (.98 + l * .55), y - .14, -.36]], w);
  }
  for (const [x, z] of [[-.4, -.1], [.02, .1], [.42, -.05]]) lock(h, [[x * .8, .72, z], [x, .98, z - .05], [x * 1.3, 1.1, z - .1], [x * 1.7 + .08, 1.08, z - .15]], .18);
  h.blob([0, .66, -.68], [.2, .2, .16], 2.4, C.trim, CLOTH, null, 20).tube(t => [Math.sin(t * 6.2832) * .19, .7 + Math.cos(t * 6.2832) * .16, -.76], () => [.045, .045], [0, 0, 1], C.gold, GOLD, 30, 8);
  // the straw he chews, with its origin at the corner of his mouth
  const st = parts.straw = new Mesh().tube(bezier([0, 0, 0], [.14, .01, .1], [.28, .04, .14], [.46, .13, .13]), () => [.014, .014], [0, 0, 1], C.straw, CLOTH, 18, 8);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) st.blob([.4 + i * .035, .1 + i * .026 + s * .024, .13], [.032, .017, .017], 2, C.straw, CLOTH, M4.rz(.6 + s * .4), 8);

  // ponytail: placeholders with the right layout. draw() reshapes them every frame
  const still = bezier([0, 0, 0], [0, .3, 0], [0, .6, 0], [0, 1, 0]);
  parts.tail = ponytail(still); parts.tailTip = ponytail(still, .7);

  // three swords, with their origin at the guard and the blade pointing up
  for (let i = 0; i < 3; i++) {
    const hilt = linear(SANBA.hilts[i]), sheath = linear(SANBA.sheaths[i]), m = parts['sword' + i] = new Mesh(), curve = u => [-.09 * u * u, .03 + u * 1.45, 0];
    m.tube(u => [0, -.04 - u * .6, 0], () => [.062, .05], [0, 0, 1], (u, v) => (u * 6 + Math.abs(v * 4 % 2 - 1) * .5) % 1 < .32 ? C.wrap : hilt, CLOTH, 60, 20);
    m.blob([0, 0, 0], i === 1 ? [.17, .03, .13] : [.15, .03, .13], i === 1 ? 5 : 2, C.gold, GOLD, null, 24).blob([0, -.64, 0], [.075, .045, .065], 2.6, C.gold, GOLD, null, 16);
    m.tube(curve, u => { const k = Math.min(1, (1 - u) * 9) ** .6; return [.066 * k + .002, .017 * k + .002]; }, [0, 0, 1], (u, v) => Math.cos(v * 6.2832) > .1 ? C.wrap : C.steel, BLADE, 48, 16);
    parts['sheath' + i] = new Mesh().tube(u => { const p = curve(u * 1.05); return [p[0], p[1] + .02, 0]; }, u => [.092 * (u > .97 ? .7 : 1), .06], [0, 0, 1], u => u < .05 || u > .93 || (u > .24 && u < .28) ? C.gold : sheath, LACQUER, 60, 16);
    const gem = mat => new Mesh().blob([0, -.7, 0], [.068, .062, .062], 2, [.03, .03, .05], mat, null, 16);
    parts['gem' + i] = gem([.1, 0, 1, 2]); parts['spent' + i] = gem([.1, 0, 1, 0]);
  }

  // body, with its origin at the neck
  const b = parts.body = new Mesh();
  b.blob([0, 0, 0], [.22, .2, .2], 2.3, C.skin, SKIN, null, 20).blob([0, -.34, 0], [.52, .36, .38], 2.8, C.robe, CLOTH, null, 40);
  b.blob([0, -.13, .27], [.17, .15, .1], 2.2, C.skin, SKIN, null, 20);
  for (const s of [1, -1]) b.tube(bezier([s * .3, .02, .1], [s * .28, -.12, .42], [s * .02, -.32, .43 - s * .015], [-s * .2, -.56, .37]), () => [.055, .03], [0, 0, 1], C.trim, CLOTH, 26, 10);
  b.tube(ring(.5, -.62, .39), () => [.11, .05], [0, 1, 0], C.sash, CLOTH, 48, 12).tube(ring(.53, -.62, .42), () => [.028, .035], [0, 1, 0], C.gold, CLOTH, 48, 8);
  b.blob([.16, -.62, .43], [.07, .06, .05], 2.2, C.gold, CLOTH, null, 14);
  for (const x of [.12, .22]) b.tube(bezier([x, -.64, .45], [x, -.72, .5], [x + .03, -.82, .5], [x + .04, -.92, .47]), () => [.03, .02], [0, 0, 1], C.gold, CLOTH, 14, 8);
  for (const s of [-1, 1]) {
    b.sheet((u, v) => { // wide pleated trousers
      const a = u * 6.2832, r = lerp(.24, .37, v) * (1 + .06 * Math.cos(a * 9) * v); return [s * lerp(.2, .29, v) - Math.sin(a) * r, -.62 - v * .46, -Math.cos(a) * r * .9];
    }, 72, 10, u => Math.cos(u * 56.5) < -.55 ? C.sash : C.trousers, CLOTH);
    b.blob([s * .29, -1.1, .04], [.15, .1, .2], 2.3, C.skin, SKIN, null, 18).blob([s * .29, -1.18, .05], [.18, .035, .25], 3.5, C.sole, CLOTH, null, 18);
  }
  for (const [name, s] of [['L', -1], ['R', 1]]) {
    parts['hand' + name] = new Mesh().blob([0, 0, 0], [.165, .15, .16], 2.4, C.skin, SKIN, null, 20).blob([-s * .12, .02, .08], [.065, .08, .07], 2.2, C.skin, SKIN, null, 14)
      .blob([0, .12, -.02], [.125, .075, .125], 2.8, C.wrap, CLOTH, null, 18);
    // sleeve from the shoulder (0) to the wrist (1). It is stretched between the two each frame
    parts['sleeve' + name] = new Mesh().sheet((u, v) => { const a = u * 6.2832, r = lerp(.19, .3, v ** 1.4) * Math.min(1, .35 + v * 6); return [Math.sin(a) * r, v * .9, Math.cos(a) * r]; }, 28, 12, (u, v) => v > .86 ? C.trim : C.robe, CLOTH).blob([0, .72, 0], [.11, .3, .11], 2.6, C.skin, SKIN, null, 16);
  }
  return parts;
}
// a brush of hair along a curve: tight at the knot, full in the middle, dipped in vermilion at the point
function ponytail(curve, from = 0) {
  const hair = linear(SANBA.hair), tip = linear(SANBA.tip);
  const size = u => { const w = (.1 + .19 * Math.sin(Math.min(1, u * 1.7) * Math.PI / 2)) * Math.min(1, (1 - u) * 2.1) ** .7 + .004; return [w, w * .8]; };
  const rings = new Map(), ring = a => { // every point around a ring shares one frame, so work it out once
    if (rings.has(a)) return rings.get(a);
    const u = lerp(from, 1, a), p = curve(u), q = curve(Math.max(0, u - .01)), dir = unit(curve(Math.min(1, u + .01)).map((x, k) => x - q[k]));
    const s = unit(cross(dir, [.02, .07, 1])), r = { u, p, s, w: unit(cross(s, dir)), size: size(u) };
    rings.set(a, r); return r;
  };
  return new Mesh().sheet((a, v) => {
    const { u, p, s, w, size: [h, k] } = ring(a), q = v * 6.2832, strand = 1 + .07 * Math.cos(q * 7) * Math.min(1, u * 4);
    return p.map((c, i) => c + (s[i] * Math.cos(q) * h + w[i] * Math.sin(q) * k) * strand);
  }, from ? 14 : 34, 42, (a, v) => lerp(from, 1, a) + .035 * Math.cos(v * 44) > .72 ? tip : hair, [.45, 0, .3, 0]);
}
// a matrix whose y axis runs from a to b
const stretch = (a, b, w = 1) => {
  const d = b.map((x, i) => x - a[i]), y = unit(d), x = unit(cross(y, [.02, .07, 1])), z = cross(x, y);
  return new Float32Array([...x.map(k => k * w), 0, ...d, 0, ...z.map(k => k * w), 0, ...a, 1]);
};

class Sanba extends Ronin {
  static model = null;
  static build = buildSanba;
  constructor(canvas, opts) {
    super(canvas, opts);
    const { face } = Sanba.getModel(); face.width = 512; face.height = 328; // a painted face needs more detail than a visor
    this.ink = SANBA.ink; this.lines = SANBA_LINES;
    // extra springs: swords drawn, the angle of each, and where the ponytail reaches
    for (const k of ['draw', 'a0', 'a1', 'a2', 'tx', 'ty', 'tz']) this.p[k] = this.v[k] = 0;
    this.p.tx = 1.2;
  }
  get U() { return this.nw * .22; }
  pose(T, m) {
    const { t, modeT } = this, shy = this.memory.trust < 25, dx = this.mouse.x - this.W / 2, dy = this.mouse.y - this.nh - this.U;
    const look = { yaw: clamp(dx / 420, -1, 1) * .7, pitch: clamp(dy / 600, -.35, 1) * .34 };
    const hands = (x, y, z, x2 = x, y2 = y, z2 = z) => ({ lx: -x, ly: y, lz: z, rx: x2, ry: y2, rz: z2 });
    const tail = (tx, ty, tz) => ({ tx, ty, tz }), arm = (a0, a1, a2) => ({ draw: 1, a0, a1, a2 });
    const glance = modeT > 1.4 && modeT < 2.5, cut = modeT > .6, done = modeT > 1.1, rep = -Math.cos(modeT * 3.6);
    const A = {
      idle:     { e: (shy ? .4 : 1) + Math.sin(t * 1.4) * .03, ...look, tilt: Math.sin(t * .6) * .04, tuck: 1, ...hands(.6, -1.3, .25), ...tail(1.32 + Math.sin(t * 1.4) * .08, -.5 + Math.sin(t * 1.1) * .08, -.25) },
      // bored: one-handed pull-ups. The hand on the notch is placed in draw()
      dangle:   { e: 1.62 - rep * .42, pitch: -.12 - rep * .1, yaw: .12, ...hands(.28, -1.45, -.45, .62, .5, .1), ...tail(-1.1 + Math.sin(t * 1.8) * .1, -1.1 - rep * .2, -.3) },
      worry:    { e: 1.12, ...look, tilt: -.05, ...hands(1.02, -.62, -.1, 1.02, -.62, -.1), ...tail(-1.45, -.35 + Math.sin(t * 20) * .02, -.3) },
      brace:    { e: 1.38, pitch: .14, tilt: Math.sin(t * 29) * .012, ...hands(.88, -1.22, .7), ...tail(-1.8, -.25, .35) },
      squash:   { e: 1.08, pitch: -.12, tilt: .06, ...hands(1, -1.25, .7), ...tail(-1.9, -.5, .35) },
      offended: { e: 1.42, yaw: glance ? 1.05 : 2.75, pitch: glance ? .1 : -.06, ...hands(.12, -1.22, .55, .14, -1.32, .62), ...tail(1.15, -.55 + Math.sin(t * 2) * .05, -.65) },
      // he looks away. The ponytail wags anyway
      pet:      { e: 1.3 + Math.sin(t * 7) * .02, yaw: -.42 + Math.sin(t * 2.2) * .06, pitch: .06, tilt: .1 + Math.sin(t * 3.4) * .05, ...hands(.13, -1.25, .55, .14, -1.33, .62), ...tail(1.35 + Math.sin(t * 13) * .4, .3 + Math.cos(t * 13) * .12, -.35) },
      sleep:    { e: .8 + Math.sin(t * .9) * .06, yaw: -.12, pitch: .22, tilt: .2, tuck: 1, ...hands(.3, -1.3, .4), ...tail(1.15, -.95 + Math.sin(t * .9) * .05, 0) },
      wake:     { e: 1.1, yaw: modeT < .7 ? -.7 : modeT < 1.2 ? .7 : 0, tilt: -.08, ...hands(.95, -.7, .3), ...tail(1.1, .7, -.3) },
      hungry:   { e: 1.4, ...look, pitch: .2, tilt: .14, ...hands(.2, -1.42 + Math.sin(t * 4) * .03, .56), ...tail(.95, -1.35, -.2) },
      eat:      !cut ? { e: 1.4, yaw: .35, pitch: .06, ...hands(1, -.75, .5, .95, -.55, .4), ...tail(-1.15, .35, .2), ...arm(.75, .25, 1.1) } // wind up
        : !done ? { e: 1.5, yaw: .6, pitch: .12, tilt: -.1, ...hands(-.35, -1.35, .85, 1.05, -1.1, .6), ...tail(1.3, -.1, .55), ...arm(-1.75, -2.05, -1.4) } // cut
        : { e: 1.4, yaw: modeT < 2.4 ? .3 : 0, pitch: modeT < 2.4 ? -.02 : -.12, ...hands(.95, -.72, 0), ...tail(1.35, .1 + Math.sin(t * 5) * .1, -.3) }, // sheathe, then lunch
    }[m];
    if (m === 'dangle') this.line = `${(9990 + Math.floor(modeT * 3.6 / 6.2832)).toLocaleString('en')}...`;
    return Object.assign(T, { yaw: 0, pitch: 0, tilt: 0, roll: 0, horn: 0, row: 0, tuck: 0, draw: 0, a0: .9, a1: -.9, a2: 1.2 }, A, m === 'offended' && T.e === .2 ? { e: .1 } : {});
  }

  draw() {
    const { g, W, H, nh, p, t, U, mode, modeT } = this, cx = W / 2, T3 = Sanba.getModel(), I = M4;
    g.clearRect(0, 0, W, H);
    const b = clamp(p.brace), sq = clamp(p.sq, 0, 1.1), dang = clamp(p.dang), strain = b * (mode === 'brace' ? 1 : .15) * (.4 + sq * 1.6);
    const x = cx + Math.sin(t * 59) * 1.3 * strain, y = nh + U * p.e + Math.sin(t * 43) * strain;
    const sx = 1 + sq * .35, sy = 1 - sq * .42, mid = y + U * .45;
    const at = (px, py) => [x + px * U * sx, mid - (py + .45) * U * sy]; // model units to pixels, facing forward
    if (this.festive) this.snow();
    if (b > .3) this.aura(x, mid, U * sx, clamp((b - .3) * 2) * (mode === 'squash' ? .35 : 1));

    // pose the model
    const root = I.mul(I.rz(p.roll), I.scale(sx, sy, 1), I.move(0, .45, 0)), head = I.mul(root, I.ry(p.yaw), I.rx(p.pitch), I.rz(p.tilt));
    const turn = p.yaw * lerp(.5, .95, clamp(Math.abs(p.yaw) - .8)), back = I.mul(root, I.ry(turn), I.move(0, p.tuck * .35, 0));
    const k = lerp(1, .35, clamp(p.tuck)), arms = I.mul(back, I.scale(k, k, k)), pose = { head }, out = p.tuck < .95;
    if (mode !== 'eat' && p.sq < .8) pose.straw = I.mul(head, I.move(.15, -.47, .66), I.rz(Math.sin(t * 2.3) * .1 + (b > .3 ? Math.sin(t * 50) * .06 : 0) - this.v.yaw * .03));
    if (out) {
      // hanging: this hand stays on the notch while the rest of him moves
      const grab = [p.rx, lerp(p.ry, p.e - .02, dang), p.rz];
      pose.body = I.mul(arms, I.move(0, -.86, 0));
      for (const [n, s, q] of [['L', -1, [p.lx, p.ly, p.lz]], ['R', 1, grab]]) {
        pose['hand' + n] = I.mul(arms, I.move(...q), I.rz(n === 'R' ? dang * Math.PI : 0));
        pose['sleeve' + n] = I.mul(arms, stretch([s * .4, -1.03, 0], q));
      }
    }
    // ponytail, from the knot to wherever it is reaching
    const knot = I.point(head, [0, .68, -.78]), tip = I.point(back, [p.tx, p.ty, p.tz]), up = I.point(head, [p.tx * .25, 1.15, -1.25]), ease = [tip[0] * 1.02, tip[1] + .75, tip[2] - .15];
    const curve = bezier(knot, up, ease, tip), wave = u => { const q = curve(u), a = Math.sin(t * 3 - u * 5) * .05 * u * (1 - u) * 4; return [q[0] + a, q[1] + a * .5, q[2]]; };
    T3.reshape('tail', ponytail(wave)); pose.tail = I.scale(1, 1, 1);
    // swords: crossed on his back, or in two hands and a ponytail
    const d = clamp(p.draw), planted = b > .05, charge = mode === 'eat' ? clamp((modeT - 2.3) * 2.5) : 0, level = this.battery;
    [[-.92, p.lx, p.ly, p.lz, p.a0], [.92, p.rx, p.ry, p.rz, p.a1], [-1.36, p.tx, p.ty, p.tz, p.a2]].forEach(([lean, hx, hy, hz, a], i) => {
      const rest = [Math.sin(lean) * 1.2, -.92 + Math.cos(lean) * 1.2, -.66 - i * .1], turnTo = lean < 0 ? -Math.PI - lean : Math.PI - lean;
      const hold = [hx - Math.sin(a) * .3, hy + Math.cos(a) * .3, hz + .05];
      pose['sheath' + i] = I.mul(back, I.move(...rest), I.rz(turnTo));
      if (planted) return;
      const M = pose['sword' + i] = I.mul(back, I.move(...rest.map((v, j) => lerp(v, hold[j], d))), I.rz(lerp(turnTo, a, d)));
      pose[(charge || level > i * 33.4 ? 'gem' : 'spent') + i] = M;
    });

    const low = this.hungry, beat = mode === 'sleep' ? .35 + .2 * Math.sin(t * .9) : low ? (Math.sin(t * 5) > 0 ? 1 : .1) : .8 + .15 * Math.sin(t * 2);
    const glow = linear(charge ? SANBA.charged : low ? SANBA.low : SANBA.eyes).map(c => c * (beat * 1.5 + charge * 2));
    this.visor(T3.face);
    const S = U * RoninModel.SPAN * 2, px = Math.min(2048, Math.round(S * (window.devicePixelRatio || 1)));
    const paint = only => g.drawImage(T3.render(px, pose, glow, only), x - S / 2, mid - S / 2, S, S);
    paint(null);

    if (planted) { // all three swords hold the lid up
      const F = H - 10, plant = [[p.tx, p.ty - .3, -4.1, 2], [p.lx, p.ly - .3, -1.75, 0], [p.rx, p.ry - .3, 1.75, 1]];
      for (const [hx, hy, foot, i] of plant) {
        const [gx, gy] = at(hx, hy), s = Math.sign(foot), ty = lerp(gy + U, F, b), fx = lerp(gx, cx + foot * U, b), bow = -s * (sq * Math.min(U * 2.2, (H - gy) * .3) + U * .1);
        this.blade(gx, gy, fx, ty, -bow, U * .115);
        this.grip(gx, gy, Math.atan2(gx - fx, ty - gy) - Math.atan2(bow * 1.2, ty - gy) * .8, U * (1 - sq * .35), SANBA.hilts[i], SANBA.wrap);
        if (mode === 'brace') this.floaters(4, 1.7, (u, j) => { // sparks where the point bites
          const a = -Math.PI * (.08 + .84 * ((j * 37 + i * 29) % 100 / 100)), r = u * U * (.6 + sq);
          g.strokeStyle = j % 2 ? '#ffe08a' : SANBA.angry; g.lineWidth = 2; g.beginPath();
          g.moveTo(fx + Math.cos(a) * r, ty + Math.sin(a) * r + u * u * 12); g.lineTo(fx + Math.cos(a) * r * 1.35, ty + Math.sin(a) * r * 1.35 + u * u * 12); g.stroke();
        });
      }
      if (out) { T3.reshape('tailTip', ponytail(wave, .7)); pose.tailTip = pose.tail; paint(['handL', 'handR', 'tailTip']); }
    }
    if (mode === 'eat') this.triple(x, y, U, at);
    if (p.love > .3) this.floaters(8, .26, (u, i) => { // maple leaves
      const s = U * (.13 + i % 3 * .035), lx = x + (i % 2 ? 1 : -1) * U * (1.4 + (i * 31 % 50) / 60) + Math.sin(u * 7 + i * 2) * U * .25;
      g.save(); g.translate(lx, nh + U * (.1 + u * 2.8)); g.rotate(u * 5 + i); g.scale(1, .5 + .5 * Math.abs(Math.sin(u * 8 + i)));
      g.fillStyle = [SANBA.tip, '#ff8a2e', '#d92b2b'][i % 3]; g.strokeStyle = SANBA.ink; g.lineWidth = 1.2; g.lineJoin = 'round'; g.beginPath();
      for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j - 4.5) * .56, r = j % 2 ? 1 : .45; g[j ? 'lineTo' : 'moveTo'](Math.cos(a) * s * r, Math.sin(a) * s * r); }
      g.lineTo(0, s * .3); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 1.15); g.stroke(); g.restore();
    });
    if (mode === 'hungry') this.floaters(3, .8, (u, i) => { // a growling stomach
      const [hx, hy] = at(0, -1.35), r = U * (.75 + u * .6); g.strokeStyle = SANBA.low; g.lineWidth = 2.5; g.lineCap = 'round';
      for (const s of [-1, 1]) { g.beginPath(); for (let j = 0; j <= 10; j++) { const a = (j / 10 - .5) * .9, q = r + (j % 2 ? 3 : -3); g[j ? 'lineTo' : 'moveTo'](hx + s * Math.cos(a) * q, hy + Math.sin(a) * q); } g.stroke(); }
    });
    if (mode === 'sleep') {
      const r = U * (.17 + .13 * Math.sin(t * .9)), n = I.point(head, [.07, -.36, .78]), nx = x + n[0] * U, ny = mid - n[1] * U; // the bubble he sleeps behind
      g.fillStyle = 'rgba(190,232,255,.55)'; g.strokeStyle = '#eafaff'; g.lineWidth = 1.6; g.beginPath(); g.arc(nx + r * .7, ny + r * .7, r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(nx + r * .4, ny + r * .35, r * .18, 0, 7); g.fill();
      this.zzz(x + U * .35, U, SANBA.eyes, SANBA.ink);
    }
    this.notch();
    if (dang > .5 && out) paint(['handR']); // fingers over the edge of the notch
    if (this.line) this.bubble(x + U * (mode === 'eat' ? 3 : mode === 'worry' || mode === 'pet' ? 2 : 1.75) * sx + 8, y, Math.min(1, this.lineT * 9));
  }

  aura(x, y, U, k) { // fighting spirit: ink flames licking upwards
    const { g, t } = this;
    this.floaters(12, .9, (u, i) => {
      const a = ((i * 41) % 100 / 50 - 1), fx = x + a * U * 1.7 + Math.sin(t * 5 + i) * 4, fy = y + U * (1.5 - u * 2.6), h = U * (.75 - u * .3), w = U * .15 * (1 - u * .5);
      g.globalAlpha *= k * .8; g.fillStyle = i % 3 ? SANBA.angry : SANBA.hair; g.beginPath(); g.moveTo(fx, fy - h);
      g.bezierCurveTo(fx + w * .4, fy - h * .5, fx + w * 1.5, fy - h * .2, fx, fy + w); g.bezierCurveTo(fx - w * 1.5, fy - h * .1, fx - w * .2, fy - h * .4, fx, fy - h); g.fill();
    });
  }
  stroke(x, y, a, L, w, u, seed) { // one brush stroke, u of the way through, with a dry tail and spatter
    const { g } = this, n = 26, edge = s => Array.from({ length: n + 1 }, (_, i) => { const q = i / n * u, k = Math.sin(Math.min(1, q * 1.25 + .03) * Math.PI) ** .6 || 0; return [(q - .5) * L, s * w * k * (1 + .22 * Math.sin(i * 2.7 + seed)) - Math.sin(q * Math.PI) * L * .07]; });
    g.save(); g.translate(x, y); g.rotate(a);
    for (const [col, m] of [['rgba(255,255,255,.9)', 1.5], [SANBA.ink, 1], [SANBA.tip, .4]]) {
      const top = edge(-m), low = edge(m).reverse(); g.fillStyle = col; g.beginPath(); [...top, ...low].forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px, py)); g.closePath(); g.fill();
    }
    g.fillStyle = SANBA.ink; if (u > .8) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(L * (.42 + i * .045), Math.sin(i * 9 + seed) * w * 2.4 - L * .02, w * (.42 - i * .06), 0, 7); g.fill(); }
    g.restore();
  }
  triple(x, y, U, at) { // three cuts at once. The bolt only notices when the swords click home
    const { g, modeT: m } = this, A = -.5, bx = x + U * 2.05, by = lerp(this.nh - U, y + U * .4, 1 - (1 - clamp(m / .4)) ** 3), split = clamp((m - 1.25) / .3), [mx, my] = at(.05, -.45);
    for (let i = 0; i < 4; i++) { // the slices, eaten one after another
      const pull = clamp((m - 1.6 - i * .16) / .3) ** 2; if (pull >= 1) continue;
      const k = U * 1.15, gap = (i - 1.5) * split * U * .2, px = lerp(bx - Math.sin(A) * gap + (i % 2 ? 1 : -1) * split * U * .07, mx, pull), py = lerp(by + Math.cos(A) * gap, my, pull) - Math.sin(pull * Math.PI) * U * .5;
      const cuts = [-2, -.36, 0, .36, 2];
      g.save(); g.translate(px, py); g.rotate(pull * 3); g.scale(1 - pull * .75, 1 - pull * .75); g.rotate(A); g.beginPath(); g.rect(-k * 2, cuts[i] * k, k * 4, (cuts[i + 1] - cuts[i]) * k); g.clip(); g.rotate(-A);
      g.fillStyle = '#ffd23f'; g.strokeStyle = SANBA.ink; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath();
      [[.15, -.75], [-.42, .1], [-.05, .1], [-.2, .75], [.44, -.14], [.06, -.14], [.36, -.75]].forEach(([a, c], j) => g[j ? 'lineTo' : 'moveTo'](a * k, c * k)); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    for (let i = 0; i < 3; i++) {
      const u = clamp((m - .62 - i * .06) / .1), off = (i - 1) * U * .42; if (!u) continue;
      g.globalAlpha = 1 - clamp((m - 1.05) / .3); if (g.globalAlpha > 0) this.stroke(bx - Math.sin(A) * off, by + Math.cos(A) * off, A, U * (2.7 - Math.abs(i - 1) * .4), U * .075, u, i * 2); g.globalAlpha = 1;
    }
    const click = clamp((m - 1.2) / .25); // the glint as they go home
    if (click > 0 && click < 1) for (const s of [-1, 1]) {
      const [gx, gy] = at(s * .95, -.2), r = U * .5 * Math.sin(click * Math.PI); g.fillStyle = '#fff'; g.beginPath();
      for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, q = j % 2 ? r * .13 : r; g[j ? 'lineTo' : 'moveTo'](gx + Math.cos(a) * q, gy + Math.sin(a) * q); } g.fill();
    }
    const pop = clamp((m - 2.4) / .5);
    if (pop > 0 && pop < 1) for (let i = 0; i < 12; i++) {
      const a = i * .5236, r = U * (1.2 + pop * .9); g.globalAlpha = 1 - pop; g.strokeStyle = SANBA.charged; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r * 1.18, y + Math.sin(a) * r * 1.18); g.stroke(); g.globalAlpha = 1;
    }
  }

  visor(c) { // his face, painted straight onto the skin
    const f = c.getContext('2d'), { mode: m, modeT, t, p } = this, w = c.width, h = c.height, ink = SANBA.ink, line = (...q) => { f.beginPath(); f.moveTo(q[0], q[1]); q.length === 4 ? f.lineTo(q[2], q[3]) : f.quadraticCurveTo(...q.slice(2)); f.stroke(); };
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = 1; f.fillStyle = SANBA.skin; f.fillRect(0, 0, w, h);
    f.translate(w / 2, h / 2); f.lineCap = f.lineJoin = 'round';
    const love = p.love > .5, fierce = m === 'brace' || (m === 'eat' && modeT < 1.25), flat = p.sq > .8, chew = m === 'eat' && modeT > 1.7;
    for (const s of [-1, 1]) { // blush, or just weather
      const q = f.createRadialGradient(s * 158, 48, 4, s * 158, 48, 58); q.addColorStop(0, `rgba(226,58,40,${love ? .75 : .22})`); q.addColorStop(1, 'rgba(226,58,40,0)'); f.fillStyle = q; f.fillRect(s * 158 - 60, -12, 120, 120);
      if (love) { f.strokeStyle = 'rgba(160,30,30,.7)'; f.lineWidth = 5; for (const i of [-1, 0, 1]) line(s * 158 + i * 17 + 5, 38, s * 158 + i * 17 - 5, 58); }
    }
    // a strip of bandage over the nose
    f.fillStyle = SANBA.wrap; f.strokeStyle = 'rgba(28,23,48,.55)'; f.lineWidth = 4; f.save(); f.translate(0, 34); f.rotate(-.05); f.beginPath(); f.roundRect(-64, -15, 128, 30, 10); f.fill(); f.stroke();
    f.fillStyle = 'rgba(28,23,48,.35)'; for (const x of [-48, -36, 36, 48]) for (const y of [-6, 6]) { f.beginPath(); f.arc(x, y, 2.6, 0, 7); f.fill(); } f.restore();

    const [open, tilt, lift] = love ? [0, -.12, 12] : flat ? [0, .3, 0] : m === 'sleep' ? [0, .02, 4] : fierce ? [.82, .4, -8] : m === 'worry' ? [.8, .3, -2] : p.off > .4 ? [.5, .3, -4] : m === 'hungry' ? [.5, -.3, 4]
      : m === 'wake' ? [modeT < .5 ? .3 : 1.1, -.05, 14] : m === 'dangle' ? [.6, .32, -3] : [.7, .16, 0];
    const near = clamp((this.mouse.x - this.W / 2) / 420, -1, 1), gaze = m === 'eat' ? 12 : p.off > .4 ? 0 : this.stillT > 30 ? Math.sin(t * .5) * 9 : near * 13;
    for (const s of [-1, 1]) {
      f.save(); f.translate(s * 104, -14);
      const o = this.blink < 0 && !fierce ? 0 : open, X = u => s * u; f.strokeStyle = ink;
      if (flat) { f.lineWidth = 13; line(X(34), -24, X(-28), 0); line(X(-28), 0, X(34), 24); }
      else if (!o) { f.lineWidth = 11; line(X(-40), love ? 12 : 2, 0, love ? -26 : 26, X(42), love ? 10 : -2); }
      else {
        const top = -46 * o, eye = new Path2D(); eye.moveTo(X(-44), 10 + tilt * 14); eye.quadraticCurveTo(X(-14), top + tilt * 26, X(50), top * .55 - 4); eye.quadraticCurveTo(X(40), 32, X(-6), 30); eye.quadraticCurveTo(X(-34), 28, X(-44), 10 + tilt * 14);
        f.fillStyle = '#fff8ec'; f.fill(eye); f.save(); f.clip(eye);
        const r = fierce ? 21 : m === 'wake' ? 20 : 27, col = fierce ? SANBA.angry : m === 'hungry' ? '#a8784a' : SANBA.eyes;
        f.fillStyle = ink; f.beginPath(); f.arc(gaze, 1, r + 4, 0, 7); f.fill(); f.fillStyle = col; f.beginPath(); f.arc(gaze, 1, r - 2, 0, 7); f.fill();
        f.fillStyle = ink; f.beginPath(); f.arc(gaze, 1, r * .46, 0, 7); f.fill(); f.fillStyle = '#fff'; f.beginPath(); f.arc(gaze - 9, -7, 6.5, 0, 7); f.fill();
        f.fillStyle = 'rgba(28,23,48,.22)'; f.fillRect(-60, -60, 120, 60 + top * .3); f.restore();
        f.lineWidth = 12; line(X(-46), 11 + tilt * 14, X(-14), top + tilt * 26 - 2, X(54), top * .55 - 6); f.lineWidth = 4; line(X(38), 22, X(20), 32, X(-10), 31);
      }
      // heavy brows. One stays raised when he is unimpressed
      const cocked = s > 0 && ['idle', 'offended'].includes(m) ? 12 : 0, by = -58 - lift - cocked, q = tilt * 46;
      f.fillStyle = SANBA.hair; f.beginPath(); f.moveTo(X(-46), by + q * .55 + 10); f.lineTo(X(-42), by + q * .55 - 9); f.quadraticCurveTo(X(12), by - q * .5 - 14, X(62), by - q * .15 - 2); f.quadraticCurveTo(X(14), by - q * .3 + 8, X(-46), by + q * .55 + 10); f.fill();
      f.restore();
    }
    // mouth
    f.strokeStyle = f.fillStyle = ink; f.lineWidth = 9; f.translate(0, 108);
    if (fierce) { // gritted grin
      f.fillStyle = '#fff'; f.beginPath(); f.moveTo(-50, -12); f.quadraticCurveTo(0, -2, 56, -20); f.quadraticCurveTo(50, 24, 0, 24); f.quadraticCurveTo(-42, 22, -50, -12); f.fill(); f.lineWidth = 7; f.stroke();
      f.lineWidth = 4; line(-44, 6, 0, 13, 50, 2); for (const x of [-24, 0, 26]) line(x, -7, x, 22);
    } else if (chew) { const o = Math.abs(Math.sin(t * 12)); f.beginPath(); f.ellipse(0, 2, 30, 6 + o * 18, 0, 0, 7); f.fill(); }
    else if (flat) { f.beginPath(); f.ellipse(0, 4, 26, 16, 0, 0, 7); f.fill(); }
    else if (m === 'sleep') { f.beginPath(); f.ellipse(6, 2, 18, 10 + Math.sin(t * .9) * 5, 0, 0, 7); f.fill(); }
    else if (m === 'hungry') { f.beginPath(); for (let i = -3; i <= 3; i++) f[i === -3 ? 'moveTo' : 'lineTo'](i * 14, i % 2 ? -5 : 6); f.stroke(); }
    else if (love) { f.beginPath(); for (let i = 0; i <= 12; i++) f[i ? 'lineTo' : 'moveTo']((i - 6) * 6, Math.sin(i * 1.05) * 6); f.stroke(); }
    else if (p.off > .4) line(-34, 8, 0, -10, 36, 8);
    else if (m === 'worry' || (m === 'eat')) line(-40, 4, 10, 14, 50, -14);
    else { line(-32, 2, 12, 12, 46, -8); line(44, -16, 50, -8, 48, 0); } // smirk
    f.lineWidth = 4; f.strokeStyle = 'rgba(28,23,48,.4)'; for (const x of [-14, 0, 14]) line(x, 38, x * .8, 48); // chin stubble
  }
}
