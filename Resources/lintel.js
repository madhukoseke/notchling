// Lintel: a mossy stone giant, named after the beam over a doorway. Same brain as Notchling, same 3D engine as Ronin.
// His face is a doorway: lantern eyes inside, and two shutters that work like ears. When he sulks, he shuts them.
const LINTEL = {
  stone: '#7d8794', pale: '#a9b0b6', moss: '#5f9a35', fern: '#8cc04a', wood: '#9a5a2c', iron: '#30343d', dark: '#0c0a10',
  petal: '#fff6ea', pollen: '#ffbf2e', cap: '#d8503f',
  eyes: '#ffc45a', strain: '#ff7a2e', happy: '#ffe08f', low: '#ff4a3a', charged: '#a5ff6a', ink: '#22262e',
};
const LINTEL_LINES = {
  worry: ['the ceiling is moving', 'hmm. low clearance', 'was it always this dim?'],
  brace: ['I AM LOAD-BEARING', 'UP. STAY UP.', 'BUILT FOR THIS', 'GRANITE DOES NOT QUIT'],
  squash: ['i am a paving stone now', 'gravel. i am gravel', 'mind the... rubble'],
  offended: ['we are closed.', 'shutters. shut.', 'come back in a century'],
  slammed: ['that chipped my good side', 'i have a crack now. look', 'four hundred years. then you'],
  grudge: ['stone remembers', 'i carved your name. not nicely', 'no visitors.'],
  hurt: ['i grew flowers for you', 'my moss trusted you', '...i felt that in the foundations'],
  pet: ['the moss likes that', 'oh. a daisy.', 'gentle. good.'],
  forgive: ['open again. for you', 'erosion heals all', 'fine. mind the step'],
  wake: ['is it spring?', 'i blinked. for an hour', 'a bird nested on me'],
  hungry: ['my lantern is low', 'a small spark, please', 'getting... pebbly'],
  eat: ['warm. like a hearth', 'lights are on again', 'one bolt. well built'],
};

function buildLintel() {
  const C = Object.fromEntries(['stone', 'pale', 'moss', 'fern', 'wood', 'iron', 'dark', 'petal', 'pollen', 'cap'].map(k => [k, linear(LINTEL[k])]));
  const ROCK = [.85, 0, 0, 3], MOSS = [.95, 0, 0, 3], WOOD = [.7, 0, .15, 3], IRON = [.42, .8, 0, 0], PETAL = [.7, 0, 0, 0], parts = {};
  // a blob with a hand-hewn, uneven surface
  const hewn = (m, at, r, n, col, mat, lump = .035, rot = null, seg = 28) => m.sheet((u, v) => {
    const th = u * Math.PI * 2, ph = (1 - v) * Math.PI, d = [Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)];
    const k = d.reduce((s, x) => s + Math.abs(x) ** n, 0) ** (-1 / n);
    const w = 1 + lump * (Math.sin(d[0] * 5 + at[0] * 9 + 1) * Math.sin(d[1] * 6 + at[1] * 7) + Math.sin(d[2] * 7 + d[0] * 4 + at[0] * 5));
    const p = d.map((x, i) => x * k * r[i] * w);
    return (rot ? M4.point(rot, p) : p).map((x, i) => x + at[i]);
  }, seg, seg >> 1, col, mat);

  // head: one boulder with a doorway in it
  const h = parts.head = new Mesh();
  hewn(h, [0, -.04, 0], [1, .84, .76], 4, C.stone, ROCK, .025, null, 56);
  h.blob([0, -.17, .5], [.66, .55, .32], 3, C.dark, [.5, 0, 0, 1], null, 48);
  for (let i = 0; i <= 6; i++) if (i !== 3) { // arch stones
    const a = i * Math.PI / 6;
    hewn(h, [Math.cos(a) * .75, -.15 + Math.sin(a) * .64, .78], [.17, .125, .15], 4, i % 2 ? C.pale : C.stone, ROCK, .03, M4.rz(a - Math.PI / 2), 18);
  }
  for (const s of [-1, 1]) hewn(h, [s * .77, -.48, .77], [.13, .17, .15], 4, C.pale, ROCK, .03, null, 18);
  hewn(h, [0, -.76, .78], [.9, .1, .2], 5, C.pale, ROCK, .02, null, 28); // doorstep
  // moss, spilling over the edge
  hewn(h, [0, .77, 0], [.98, .2, .76], 2.8, C.moss, MOSS, .07, null, 48);
  for (const [x, y, z, r] of [[-.82, .62, .5, .2], [-.52, .66, .7, .17], [.6, .68, .66, .19], [.9, .5, .4, .17], [-.98, .4, .2, .15], [.25, .82, .62, .16]])
    hewn(h, [x, y, z], [r, r * 1.05, r * .75], 2.2, x > 0 ? C.moss : C.fern, MOSS, .09, null, 18);
  for (const [x, z, k] of [[.62, .2, 1], [.8, .32, .65]]) // toadstools
    h.blob([x, .98, z], [.05 * k, .13 * k, .05 * k], 2.4, C.petal, PETAL, null, 12).blob([x, .98 + .13 * k, z], [.15 * k, .09 * k, .15 * k], 2.2, C.cap, CERAMIC, null, 18);

  parts.light = new Mesh().blob([0, .5, .82], [.155, .17, .14], 3.4, [.05, .04, .03], [.3, 0, .6, 2]); // keystone
  // shutters, with their origin on the hinge
  for (const [name, s] of [['doorL', -1], ['doorR', 1]]) {
    const m = parts[name] = new Mesh();
    for (const x of [.11, .33, .55]) {
      const top = .53 * Math.sqrt(1 - ((.66 - x) / .72) ** 2), mid = (top - .5) / 2;
      m.blob([-s * x, mid, 0], [.107, (top + .5) / 2, .035], 5, x === .33 ? C.wood.map(c => c * .75) : C.wood, WOOD, null, 16);
    }
    for (const y of [-.32, .12]) m.blob([-s * .3, y, 0], [.3, .04, .05], 5, C.iron, IRON, null, 14);
    m.blob([-s * .56, -.12, .05], [.05, .05, .035], 2, C.pollen, GOLD, null, 12);
  }
  parts.sprout = new Mesh().tube(bezier([0, 0, 0], [.02, .12, 0], [-.04, .22, 0], [0, .34, 0]), () => [.028, .028], [0, 0, 1], C.fern, CLOTH, 16, 8)
    .blob([-.14, .37, 0], [.16, .065, .05], 2, C.fern, CERAMIC, M4.rz(-.45), 14).blob([.13, .4, 0], [.15, .06, .05], 2, C.fern, CERAMIC, M4.rz(.55), 14);
  for (let i = 0; i < 4; i++) { // daisies that open when he is happy
    const m = parts['bloom' + i] = new Mesh();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; m.blob([Math.cos(a) * .13, Math.sin(a) * .13, 0], [.085, .045, .022], 2, C.petal, PETAL, M4.rz(a), 10); }
    m.blob([0, 0, .025], [.07, .07, .045], 2, C.pollen, PETAL, null, 12);
  }
  // body, with its origin at the neck: wide shoulders, short legs, a ring to knock on
  const b = parts.body = new Mesh();
  hewn(b, [0, -.42, -.05], [1.06, .52, .6], 3.2, C.stone, ROCK, .035, null, 44);
  hewn(b, [0, -.95, -.02], [.8, .3, .5], 3.4, C.pale, ROCK, .03, null, 32);
  for (const s of [-1, 1]) {
    hewn(b, [s * 1.02, -.2, 0], [.36, .32, .42], 2.8, C.stone, ROCK, .05, null, 24);
    hewn(b, [s * 1.0, .03, 0], [.35, .15, .4], 2.3, s > 0 ? C.moss : C.fern, MOSS, .1, null, 24);
    hewn(b, [s * .4, -1.32, .02], [.29, .24, .34], 3.4, C.stone, ROCK, .04, null, 22);
  }
  b.blob([0, -.32, .56], [.09, .09, .07], 2.6, C.iron, IRON, null, 14).tube(t => [Math.sin(t * 6.2832) * .19, -.5 + Math.cos(t * 6.2832) * .19, .62], () => [.038, .038], [0, 0, 1], C.pollen, GOLD, 36, 10);
  for (const [name, s] of [['handL', -1], ['handR', 1]]) {
    const m = parts[name] = new Mesh();
    hewn(m, [0, 0, 0], [.31, .27, .29], 3, C.pale, ROCK, .04, null, 24);
    for (const x of [-.18, 0, .18]) hewn(m, [x, -.17, .2], [.095, .13, .12], 2.8, C.stone, ROCK, .04, null, 14);
    hewn(m, [-s * .28, .02, .14], [.1, .13, .12], 2.6, C.stone, ROCK, .04, null, 14);
    hewn(m, [s * .05, .22, -.02], [.24, .09, .22], 2.2, C.moss, MOSS, .1, null, 16);
  }
  return parts;
}

class Lintel extends Ronin {
  static model = null;
  static build = buildLintel;
  constructor(canvas, opts) {
    super(canvas, opts);
    this.ink = LINTEL.ink; this.lines = LINTEL_LINES;
    this.p.door = this.v.door = 0; // 0 is shut, 1 is wide open
  }
  get U() { return this.nw * .23; }
  pose(T, m) {
    const { t, modeT } = this, shy = this.memory.trust < 25, dx = this.mouse.x - this.W / 2, dy = this.mouse.y - this.nh - this.U;
    const look = { yaw: clamp(dx / 420, -1, 1) * .55, pitch: clamp(dy / 600, -.35, 1) * .3 };
    const hands = (x, y, z) => ({ lx: -x, ly: y, lz: z, rx: x, ry: y, rz: z });
    const peek = modeT > 1.4 && modeT < 2.5, fed = modeT > 1.25;
    const A = {
      idle:     { e: (shy ? .35 : .92) + Math.sin(t * 1.1) * .03, ...look, tilt: Math.sin(t * .5) * .03, door: shy ? .35 : .95, tuck: 1, ...hands(.8, -1.3, .3) },
      dangle:   { e: 1.75 + Math.sin(t * 2.6) * .04, yaw: Math.sin(t * .8) * .3, roll: Math.sin(t * 1.3) * .2, door: 1, ...hands(1.5, -.35, .3) },
      worry:    { e: 1, ...look, pitch: -.12, tilt: Math.sin(t * 27) * .012, door: .6 + Math.sin(t * 38) * .07, ...hands(.75, -1.05, .85) },
      brace:    { e: 1.2, pitch: .12, door: 1.05, ...hands(1.62, -1.25, .3) },
      squash:   { e: 1, pitch: -.12, door: .75, ...hands(1.75, -1.35, .3) },
      offended: { e: 1.2, yaw: peek ? .15 : -.45, tilt: peek ? .06 : 0, door: peek ? .3 : 0, ...hands(.42, -1.4, .85) },
      pet:      { e: 1.15 + Math.sin(t * 6) * .02, yaw: Math.sin(t * 2.4) * .12, pitch: -.08, tilt: Math.sin(t * 3.2) * .12, door: 1 + Math.sin(t * 12) * .06, ...hands(1.3, -1.35, .5) },
      sleep:    { e: .74 + Math.sin(t * .9) * .05, yaw: .1, pitch: .14, tilt: .1, door: .16 + Math.sin(t * .9) * .05, tuck: 1, ...hands(.8, -1.3, .4) },
      wake:     { e: 1, tilt: -.07, door: modeT < .5 ? .3 : 1.1, ...hands(1.2, -1.3, .4) },
      hungry:   { e: 1.2, ...look, pitch: .12, tilt: .1, door: .6, ...hands(.3, -1.2 + Math.sin(t * 4) * .04, .95) },
      eat:      { e: 1.2, pitch: -.05, door: fed ? (modeT > 2.1 ? 1.1 : 0) : 1.15, ...hands(1.3, -1.25, .5) },
    }[m];
    return Object.assign(T, { yaw: 0, pitch: 0, tilt: 0, roll: 0, horn: 0, row: 0, tuck: 0 }, A, m === 'offended' && T.e === .2 ? { e: .1 } : {});
  }

  draw() {
    const { g, W, H, nh, p, t, U, mode, modeT } = this, cx = W / 2, T3 = Lintel.getModel(), I = M4;
    g.clearRect(0, 0, W, H);
    const b = clamp(p.brace), sq = clamp(p.sq, 0, 1.1), dang = clamp(p.dang), love = clamp(p.love), strain = b * (mode === 'brace' ? 1 : .15) * (.4 + sq * 1.6);
    const x = cx + Math.sin(t * 53) * 1.2 * strain + Math.sin(p.roll) * U * 1.6, y = nh + U * p.e + Math.sin(t * 41) * strain;
    const sx = 1 + sq * .3, sy = 1 - sq * .4, mid = y + U * .45;
    const at = (px, py) => { // model units to pixels, facing forward
      const c = Math.cos(p.roll), s = Math.sin(p.roll), a = px * sx, d = (py + .45) * sy; return [x + (a * c - d * s) * U, mid - (a * s + d * c) * U];
    };
    if (this.festive) this.snow();
    if (dang > .05) for (const s of [-1, 1]) { // a swing made of vines
      const [hx, hy] = at(s * Math.abs(p.rx), p.ry), end = lerp(nh, hy + U * .5, dang), top = cx + s * U * 1.3;
      const vine = u => [lerp(top, hx, u) + Math.sin(u * 9 + s) * 1.5, lerp(nh - 4, end, u)];
      for (const [c, w] of [[LINTEL.ink, 6], [LINTEL.moss, 3.2]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 12; i++) g[i ? 'lineTo' : 'moveTo'](...vine(i / 12)); g.stroke(); }
      for (let i = 1; i < 5; i++) { const [vx, vy] = vine(i / 5), k = i % 2 ? 1 : -1; g.fillStyle = LINTEL.fern; g.strokeStyle = LINTEL.ink; g.lineWidth = 1.3; g.beginPath(); g.ellipse(vx + k * 5, vy, 5, 2.6, k * .5, 0, 7); g.fill(); g.stroke(); }
    }

    const root = I.mul(I.rz(p.roll), I.scale(sx, sy, 1), I.move(0, .45, 0)), head = I.mul(root, I.ry(p.yaw), I.rx(p.pitch), I.rz(p.tilt));
    const k = lerp(1, .35, clamp(p.tuck)), arms = I.mul(root, I.ry(p.yaw * .4), I.move(0, p.tuck * .25, 0), I.scale(k, k, k));
    const door = s => I.mul(head, I.move(s * .67, -.17, .95), I.ry(s * clamp(p.door, 0, 1.2) * 2.45));
    const pose = { head, light: head, doorL: door(-1), doorR: door(1), sprout: I.mul(head, I.move(-.25, .93, .1), I.rz(Math.sin(t * 1.9) * .1 - this.v.yaw * .04 + this.v.tilt * .06)) };
    [[-.72, .8, .72], [-.34, .9, .72], [.42, .92, .74], [.86, .72, .6]].forEach((q, i) => {
      const s = clamp(love * 1.5 - i * .15) * (1 + Math.sin(t * 5 + i) * .06); if (s > .02) pose['bloom' + i] = I.mul(head, I.move(...q), I.rx(-.25), I.rz(t * .4 + i), I.scale(s, s, s));
    });
    if (p.tuck < .95) { pose.body = I.mul(arms, I.move(0, -.86, 0)); pose.handL = I.mul(arms, I.move(p.lx, p.ly, p.lz)); pose.handR = I.mul(arms, I.move(p.rx, p.ry, p.rz)); }

    // keystone: the battery at a glance
    const low = this.hungry, charge = mode === 'eat' ? clamp((modeT - 1.4) * 2) : 0, beat = mode === 'sleep' ? .3 + .2 * Math.sin(t * .9) : low ? (Math.sin(t * 5) > 0 ? 1 : .15) : .85 + .1 * Math.sin(t * 9) * Math.sin(t * 5.3);
    const glow = linear(charge ? LINTEL.charged : low ? LINTEL.low : b > .4 ? LINTEL.strain : LINTEL.eyes).map(c => c * (beat * 1.2 + charge));

    if (b > .05) for (const s of [-1, 1]) this.pillar(...at(s * Math.abs(p.rx), p.ry - .2), cx + s * U * 1.9, H - 6, s, b, sq);
    this.visor(T3.face);
    const S = U * RoninModel.SPAN * 2, px = Math.min(2048, Math.round(S * (window.devicePixelRatio || 1)));
    g.drawImage(T3.render(px, pose, glow), x - S / 2, mid - S / 2, S, S);

    if (mode === 'brace') this.floaters(8, 1.1, (u, i) => { // dust and grit shaken off the ceiling
      const r = 1.5 + i % 3; g.fillStyle = i % 2 ? LINTEL.pale : LINTEL.stone; g.beginPath(); g.arc(cx + ((i * 37 % 100) / 50 - 1) * U * 2.4, nh + u * u * U * 3.2, r, 0, 7); g.fill();
    });
    if (mode === 'eat') this.swallow(at, U);
    if (love > .3) this.floaters(8, .28, (u, i) => { // fireflies
      const fx = x + (i % 2 ? 1 : -1) * U * (1.4 + (i * 31 % 50) / 55) + Math.sin(u * 8 + i * 2) * U * .25, fy = nh + U * (2.7 - u * 2.4) + Math.cos(u * 11 + i) * 5;
      g.fillStyle = LINTEL.happy; g.shadowColor = LINTEL.eyes; g.shadowBlur = 12; g.beginPath(); g.arc(fx, fy, 2.6 + Math.sin(t * 6 + i) * .8, 0, 7); g.fill(); g.shadowBlur = 0;
    });
    if (mode === 'sleep') this.zzz(x, U, LINTEL.eyes, LINTEL.ink);
    this.notch();
    if (this.line) this.bubble(x + U * (p.tuck > .5 ? 1.5 : 2.1) * sx + 8, y, Math.min(1, this.lineT * 9));
  }

  pillar(x0, y0, x1, y1, side, rise, sq) { // stones stacked from the floor up to his hand, bowing out under load
    const { g, U, t } = this, n = Math.max(4, Math.round((y1 - y0) / (U * .62))), h = (y1 - y0) / n, bow = sq * Math.min(U * 1.6, (y1 - y0) * .3);
    for (let i = 0; i < n; i++) {
      const grow = clamp(rise * (n + 1) - i); if (!grow) continue;
      const u = 1 - (i + .5) / n, w = U * (.4 + (i * 5 % 3) * .035 + (i ? 0 : .16)), jig = Math.sin(t * 45 + i * 2) * sq * 1.6;
      g.save(); g.translate(lerp(x0, x1, u) + side * Math.sin(u * Math.PI) * bow + jig, lerp(y0, y1, u) + (1 - grow) * h);
      g.rotate(-side * Math.cos(u * Math.PI) * sq * .3 + (i % 2 ? .025 : -.025)); g.scale(1, grow);
      const c = g.createLinearGradient(-w, 0, w, 0); c.addColorStop(0, '#b9c0c6'); c.addColorStop(.45, i % 2 ? LINTEL.stone : LINTEL.pale); c.addColorStop(1, '#58616e');
      g.fillStyle = c; g.strokeStyle = LINTEL.ink; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); g.roundRect(-w, -h / 2, w * 2, h, h * .24); g.fill(); g.stroke();
      if (i % 3 === 1) { g.fillStyle = LINTEL.moss; g.beginPath(); g.ellipse(-side * w * .4, -h * .42, w * .5, h * .16, 0, 0, 7); g.fill(); }
      if (sq > .3 && i % 2) { const q = clamp((sq - .3) * 2); g.lineWidth = 1.6; g.beginPath(); g.moveTo(w * .1, -h * .5); g.lineTo(-w * .15, -h * .5 + h * .4 * q); g.lineTo(w * .2, -h * .5 + h * .65 * q); g.lineTo(0, -h * .5 + h * .95 * q); g.stroke(); } // cracks
      g.restore();
    }
  }
  swallow(at, U) { // the bolt flies in through the doorway and the shutters close behind it
    const { g, modeT: m } = this, u = clamp((m - .15) / 1), [dx, dy] = at(0, -.17);
    if (u < 1) {
      const e = u * u, k = U * lerp(1, .3, e), bx = lerp(dx + U * 2.6, dx, e), by = lerp(dy + U * .6, dy, e) - Math.sin(u * Math.PI) * U * .7;
      g.save(); g.translate(bx, by); g.rotate(u * 6.2832); g.globalAlpha = clamp(m * 6);
      g.fillStyle = '#ffd23f'; g.strokeStyle = LINTEL.ink; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath();
      [[.15, -.75], [-.42, .1], [-.05, .1], [-.2, .75], [.44, -.14], [.06, -.14], [.36, -.75]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * k, b * k)); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    const pop = clamp((m - 2.1) / .5); // light bursts out as they reopen
    if (pop > 0 && pop < 1) for (let i = 0; i < 10; i++) {
      const a = i * .6283, r = U * (1.1 + pop * .8); g.globalAlpha = 1 - pop; g.strokeStyle = LINTEL.charged; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(dx + Math.cos(a) * r, dy + Math.sin(a) * r); g.lineTo(dx + Math.cos(a) * r * 1.2, dy + Math.sin(a) * r * 1.2); g.stroke(); g.globalAlpha = 1;
    }
  }

  visor(c) { // what you see through the doorway: two lantern eyes and a small mouth
    const f = c.getContext('2d'), { mode: m, modeT, t, p } = this, w = c.width, h = c.height, wide = clamp(p.worry), full = m === 'eat' && modeT > 1.4;
    f.setTransform(1, 0, 0, 1, 0, 0); f.shadowBlur = 0; f.fillStyle = '#000'; f.fillRect(0, 0, w, h);
    const col = full ? LINTEL.charged : this.hungry ? LINTEL.low : m === 'brace' ? LINTEL.strain : p.love > .5 ? LINTEL.happy : LINTEL.eyes;
    f.fillStyle = f.strokeStyle = col; f.shadowColor = col; f.shadowBlur = 18; f.lineCap = f.lineJoin = 'round';
    const near = clamp((this.mouse.x - this.W / 2) / 420, -1, 1);
    f.translate(w / 2 + (this.stillT > 30 ? Math.sin(t * .4) * 6 : near * 9) + (wide > .5 ? Math.sin(t * 45) * 1.2 : 0), h / 2 - 6);
    for (const s of [-1, 1]) {
      f.save(); f.translate(s * 46, 0); f.lineWidth = 11;
      if (p.sq > .8) { f.beginPath(); f.moveTo(s * 17, -18); f.lineTo(-s * 13, 0); f.lineTo(s * 17, 18); f.stroke(); }
      else if (p.love > .5) { f.beginPath(); f.arc(0, 12, 23, 3.5, 5.92); f.stroke(); }
      else if (m === 'sleep') { f.globalAlpha = .6; f.lineWidth = 9; f.beginPath(); f.arc(0, -8, 20, .5, 2.64); f.stroke(); }
      else {
        const r = m === 'hungry' ? 19 : 23 + wide * 4, lid = this.blink < 0 && wide < .5 ? .1 : m === 'wake' ? clamp((modeT - .3) * 1.6, .1) : 1;
        f.beginPath(); f.ellipse(0, 0, r, r * lid, 0, 0, 7); f.fill(); f.shadowBlur = 0; f.fillStyle = '#000';
        if (lid > .4) { f.beginPath(); f.arc(near * 6, wide > .4 ? 0 : 3, r * lerp(.42, .24, wide), 0, 7); f.fill(); }
        if (m === 'brace' || p.off > .4) { f.beginPath(); f.moveTo(-s * 34, -8); f.lineTo(s * 34, -26); f.lineTo(s * 34, -46); f.lineTo(-s * 34, -46); f.fill(); } // brow
        else if (m === 'worry' || m === 'hungry') { f.beginPath(); f.moveTo(-s * 34, -28); f.lineTo(s * 34, -8); f.lineTo(s * 34, -46); f.lineTo(-s * 34, -46); f.fill(); }
      }
      f.restore();
    }
    f.lineWidth = 7; f.beginPath();
    if (m === 'brace') { f.moveTo(-20, 46); f.lineTo(20, 46); }
    else if (p.sq > .8 || m === 'worry') f.ellipse(0, 46, 9, 7, 0, 0, 7);
    else if (m === 'hungry' || p.off > .4) f.arc(0, 56, 14, 3.7, 5.7);
    else if (m === 'eat' && modeT < 1.25) { f.ellipse(0, 46, 15, 13, 0, 0, 7); f.fill(); }
    else f.arc(0, p.love > .5 ? 30 : 34, p.love > .5 ? 20 : 15, .5, 2.64);
    if (m !== 'sleep') f.stroke();
  }
}
