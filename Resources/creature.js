// Notchling: the original creature, driven by the lid angle, your cursor and the battery.
// Used by both the Mac app (creature.html) and the browser preview. Ronin (ronin.js) builds on this class.
const TUNE = {
  worryAt: 88,   // degrees: starts to look nervous
  braceAt: 74,   // degrees: arms shoot down to hold the lid up
  squashAt: 40,  // degrees: loses the fight
  offendedFor: 4.5, dangleEvery: 25, dangleFor: 7,
  slamSpeed: 150,  // degrees per second: closing faster than this is a slam
  sleepAfter: 90,  // seconds without cursor movement
  hungryAt: 15,    // battery percent
  hungryEvery: 120, hungryFor: 6, eatFor: 3.2, wakeFor: 1.8,
  body: '#ff6b7d', shade: '#e8485f', belly: '#ffa3a6', ink: '#3b0f1e', cheek: '#ff3f62',
};
const LINES = {
  worry: ['um. hello?', 'what are you doing', 'why is it getting dark'],
  brace: ['NO NO NO NO', 'I LIVE HERE', 'WE CAN TALK', 'PLEASE'],
  squash: ['ow', 'tell my wifi i love her', 'mmmff'],
  offended: ['rude.', 'wow. ok.', 'i saw everything'],
  slammed: ['you SLAMMED me', 'was that necessary', 'i felt that in my pixels'],
  grudge: ["i'm writing this down", "we're not friends", "don't look at me"],
  hurt: ['i trusted you', 'but we were friends', '...why'],
  pet: ['prrrrr', 'left a bit', "don't stop", 'ok this is nice'],
  forgive: ['...fine.', 'ok. forgiven.', "i'm still a bit mad"],
  wake: ['i was awake', 'huh? wha', 'five more minutes'],
  hungry: ['so... hungry...', 'feed me volts', 'is that a charger?'],
  eat: ['NOM', 'mmm, 60 hertz', 'crunchy'],
};
const pick = L => L[Math.floor(Math.random() * L.length)];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

class Notchling {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.nw = opts.notchW || 185; this.nh = opts.notchH || 32;
    this.target = 110; this.lid = 110; this.vel = 0;
    this.mouse = { x: 0, y: 400 };
    this.t = 0; this.mode = 'idle'; this.modeT = 0; this.wasScared = false;
    this.ink = TUNE.ink; this.lines = LINES;
    this.line = ''; this.lineT = 0; this.nextDangle = 8; this.blink = 2;
    // What it remembers about you. trust runs from 0 (grudge) to 100 (best friends).
    this.memory = { trust: 50, squashes: 0, slams: 0, pets: 0 };
    this.onMemory = opts.onMemory || (() => {});
    this.fake = false; this.slammed = false; this.calmT = 0; this.stillT = 0;
    this.rubs = 0; this.rubT = 9; this.rubDir = 0;
    this.battery = 100; this.plugged = null; this.snack = false; this.nextHungry = 0;
    this.festive = opts.festive ?? new Date().getMonth() === 11;
    this.col = { body: TUNE.body, shade: TUNE.shade, belly: TUNE.belly };
    this.p = { e: .47, eo: .4, brace: 0, sq: 0, worry: 0, off: 0, dang: 0, love: 0, pale: 0 };
    this.v = Object.fromEntries(Object.keys(this.p).map(k => [k, 0]));
    this.resize();
  }
  resize() {
    const d = window.devicePixelRatio || 1;
    this.W = this.c.clientWidth; this.H = this.c.clientHeight;
    this.c.width = Math.round(this.W * d); this.c.height = Math.round(this.H * d);
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }
  // fake: a pretend lid close, which it does not hold against you
  setLid(a, fake = false) { if (Number.isFinite(a)) { this.target = a; this.fake = fake; } }
  setMouse(x, y) {
    const dx = x - this.mouse.x, moved = Math.hypot(dx, y - this.mouse.y) > 1;
    this.mouse = { x, y };
    if (!moved) return;
    this.stillT = 0;
    // petting is rubbing back and forth over the body, so passing by does not count
    const { R, by } = this.hitbox;
    if (Math.abs(x - this.W / 2) > R * 1.4 || y > by + R * 1.3 || Math.abs(dx) < 1) return;
    const dir = Math.sign(dx);
    if (dir !== this.rubDir) { this.rubDir = dir; this.rubs++; this.rubT = 0; }
  }
  setPower(level, plugged) {
    if (plugged && this.plugged === false) this.feedSnack();
    if (!plugged && this.plugged) this.nextHungry = 0;
    this.battery = level; this.plugged = plugged;
  }
  feedSnack() { this.snack = true; }
  remember(m) {
    for (const k in this.memory) if (Number.isFinite(m[k])) this.memory[k] = m[k];
    this.memory.trust = clamp(this.memory.trust, 0, 100);
  }
  change(d) { // d: amounts to add to the memory
    for (const k in d) this.memory[k] += d[k];
    this.memory.trust = clamp(this.memory.trust, 0, 100);
    this.onMemory({ ...this.memory });
  }
  get hitbox() { const R = this.nw * .27; return { R, by: this.nh + R * (2 * this.p.e - 1.05) }; }
  get every() { return this.calm ? 3 : 1; }  // draw one frame in this many: idle costs a third
  pose(T) { return T; }            // lets another character act out the same moods
  get petting() { return this.rubs >= 3 && this.rubT < 1.2; }
  get hungry() { return this.plugged === false && this.battery <= TUNE.hungryAt; }
  get calm() { return (this.mode === 'idle' || this.mode === 'sleep') && ['brace', 'off', 'love'].every(k => this.p[k] < .01); }

  setMode(m) {
    if (m === this.mode) return;
    const was = this.mode;
    this.mode = m; this.modeT = 0; this.lineT = 0;
    const lines = this.lines; let L = lines[m];
    if (m === 'squash' && !this.fake) {
      this.change({ squashes: 1, slams: this.slammed ? 1 : 0, trust: this.slammed ? -18 : -8 });
    } else if (m === 'offended') {
      const { trust, squashes } = this.memory;
      if (this.slammed) L = lines.slammed;
      else if (trust < 25) L = [...lines.grudge, ...(squashes > 2 ? [`that's ${squashes} times now`] : [])];
      else if (trust > 75) L = lines.hurt;
      this.slammed = false;
    } else if (m === 'pet') {
      if (was === 'offended') L = lines.forgive;
      this.change({ pets: 1 });
    } else if (was === 'pet') this.change({}); // save the trust it just earned
    this.line = L ? pick(L) : '';
  }
  step(dt) {
    dt = Math.min(dt, .05); this.t += dt; this.modeT += dt; this.lineT += dt;
    this.stillT += dt; this.rubT += dt; if (this.rubT > 1.2) this.rubs = 0;
    const old = this.lid;
    this.lid += (this.target - this.lid) * (1 - Math.exp(-14 * dt));
    this.vel = lerp(this.vel, (this.lid - old) / dt, .2);
    const a = this.lid;
    if (this.vel < -TUNE.slamSpeed && a < TUNE.worryAt) this.slammed = true;
    else if (a > TUNE.worryAt && !this.wasScared) this.slammed = false;
    // a grudge makes the sulk longer, friendship makes it short
    const sulk = TUNE.offendedFor * lerp(1.7, .6, this.memory.trust / 100);
    // 3 degrees of slack on the way back up, so it never flickers between moods
    const s = (th, m) => a < th + (this.mode === m ? 3 : 0);
    if (s(TUNE.squashAt, 'squash')) { this.setMode('squash'); this.wasScared = true; }
    else if (s(TUNE.braceAt, 'brace')) { this.setMode('brace'); this.wasScared = true; }
    else if (this.wasScared && a > TUNE.braceAt + 3) { this.setMode('offended'); this.wasScared = false; }
    else if (this.petting && a > TUNE.worryAt) this.setMode('pet');
    else if (this.mode === 'offended' && this.modeT < sulk) { /* sulk */ }
    else if (s(TUNE.worryAt, 'worry')) this.setMode('worry');
    else if (this.snack) { this.snack = false; this.setMode('eat'); }
    else if (this.mode === 'eat' && this.modeT < TUNE.eatFor) { /* chew */ }
    else if (this.mode === 'wake' && this.modeT < TUNE.wakeFor) { /* blink */ }
    else if (this.mode === 'hungry' && this.modeT < TUNE.hungryFor && this.hungry) { /* beg */ }
    else if (this.hungry && this.t > this.nextHungry) { this.nextHungry = this.t + TUNE.hungryEvery; this.setMode('hungry'); }
    else if (this.stillT > TUNE.sleepAfter) this.setMode('sleep');
    else if (this.mode === 'sleep') this.setMode('wake');
    else if (this.mode === 'dangle' && this.modeT < TUNE.dangleFor) { /* hang */ }
    else if (this.mode === 'idle' && this.modeT > this.nextDangle) { this.setMode('dangle'); this.nextDangle = TUNE.dangleEvery; }
    else this.setMode('idle');
    if (this.mode === 'brace' && this.lineT > 1.6) {
      const L = this.lines.brace; this.line = L[(L.indexOf(this.line) + 1) % L.length]; this.lineT = 0;
    }
    const m = this.mode, breath = Math.sin(this.t * 1.6) * .03;
    if (m === 'pet') this.memory.trust = clamp(this.memory.trust + 4 * dt, 0, 100);
    // time heals: a point a minute, back up to neutral
    if (this.calm && this.memory.trust < 50 && (this.calmT += dt) > 60) { this.calmT = 0; this.change({ trust: 1 }); }
    const shy = this.memory.trust < 25; // hides deeper when it does not trust you
    const T = {
      idle:     { e: (shy ? .38 : .47) + breath, eo: shy ? .45 : .4, brace: 0, sq: 0, worry: 0, off: 0, dang: 0 },
      dangle:   { e: 1.75, eo: -.1, brace: 0, sq: 0, worry: 0, off: 0, dang: 1 },
      worry:    { e: .62, eo: .3, brace: 0, sq: 0, worry: 1, off: 0, dang: 0 },
      brace:    { e: 1, eo: -.05, brace: 1, sq: clamp((TUNE.braceAt - a) / (TUNE.braceAt - TUNE.squashAt)) * .4, worry: 1, off: 0, dang: 0 },
      squash:   { e: .8, eo: 0, brace: 1, sq: 1, worry: 1, off: 0, dang: 0 },
      offended: { e: 1, eo: -.1, brace: 0, sq: 0, worry: 0, off: 1, dang: 0 },
      pet:      { e: .95 + Math.sin(this.t * 9) * .02, eo: 0, brace: 0, sq: .08, worry: 0, off: 0, dang: 0, love: 1 },
      sleep:    { e: .5 + Math.sin(this.t * .9) * .05, eo: .4, brace: 0, sq: 0, worry: 0, off: 0, dang: 0 },
      wake:     { e: .6, eo: .3, brace: 0, sq: 0, worry: .3, off: 0, dang: 0 },
      hungry:   { e: .95, eo: -.05, brace: 0, sq: 0, worry: .25, off: 0, dang: 0 },
      eat:      { e: 1.1, eo: -.15, brace: 0, sq: 0, worry: 0, off: 0, dang: 0 },
    }[m];
    T.love = T.love || 0; T.pale = this.hungry ? 1 : 0;
    if (m === 'offended' && this.modeT > sulk - .7) T.e = .2;
    this.pose(T, m);
    for (const k in this.p) { // springs: snappy, slightly bouncy
      const n = 3; for (let i = 0; i < n; i++) {
        const h = dt / n; this.v[k] += ((T[k] - this.p[k]) * 170 - this.v[k] * 17) * h; this.p[k] += this.v[k] * h;
      }
    }
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.5 + Math.random() * 4;
  }

  limb(pts, w) { // outlined noodle through a quadratic/cubic path
    const g = this.g; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, lw] of [[TUNE.ink, w + 5], [this.col.body, w]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0], pts[1]);
      g.bezierCurveTo(...pts.slice(2)); g.stroke();
    }
  }
  hand(x, y, r, dir) { // three stubby fingers. dir 1 = pointing down, -1 = palm flat on the floor
    const g = this.g;
    for (const pass of [0, 1]) {
      g.fillStyle = pass ? this.col.body : TUNE.ink; const o = pass ? 0 : 2.5;
      for (const i of [-1, 0, 1]) {
        g.beginPath(); g.ellipse(x + i * r * .72, y + (dir > 0 ? r * .25 : 0) - Math.abs(i) * r * .12, r * .42 + o, r * .72 + o, i * -.22 * dir, 0, 7); g.fill();
      }
    }
  }
  draw() {
    const { g, W, H, nw, nh, p, t } = this, cx = W / 2, R = nw * .27;
    g.clearRect(0, 0, W, H);
    const pale = clamp(p.pale) * .75;
    this.col = { body: mix(TUNE.body, '#c9bcc4', pale), shade: mix(TUNE.shade, '#a897a2', pale), belly: mix(TUNE.belly, '#e6dde2', pale) };
    const b = clamp(p.brace), sq = clamp(p.sq, 0, 1.1), dang = clamp(p.dang);
    const strain = b * (this.mode === 'brace' ? 1 : .15) * (.5 + sq * 1.6);
    const jx = Math.sin(t * 61) * 1.8 * strain, jy = Math.sin(t * 47) * 1.3 * strain;
    const wor = this.mode === 'worry' ? Math.sin(t * 34) * .9 : 0;
    const swing = Math.sin(t * 2.3) * .3 * dang;
    const sx = 1 + sq * .55 - Math.sin(t * 1.6) * .012, sy = 1 - sq * .52;
    const rise = nh + R * (2 * p.e - 1.05) * (1 - sq * .35);
    const bx = cx + jx + wor + Math.sin(swing) * R * 2.2, by = rise + jy;

    // shadow of effort: arms braced from shoulders to the floor
    if (b > .02) {
      const len = b, bow = 30 + sq * W * .16, spread = R * 1.7;
      for (const s of [-1, 1]) {
        const x0 = bx + s * R * .85 * sx, y0 = by + R * .2 * sy;
        const fx = cx + s * spread, fy = lerp(y0 + 10, H - 12, len), wob = Math.sin(t * 40 + s) * 4 * strain;
        const k = (fy - y0) / 3, bw = bow * s * len;
        this.limb([x0, y0, x0 + bw + wob, y0 + k, fx + bw - wob, fy - k, fx, fy], R * .24);
        this.hand(fx, fy - 2, R * .3, -1);
      }
    }
    // dangling by one arm
    if (dang > .05) {
      const hx = cx + R * .35, sxx = bx + R * .55, syy = by - R * .6;
      this.limb([hx, nh - 4, hx, nh + 12, sxx, syy - 16, sxx, syy], R * .22);
      const lx = bx - R * .9, ly = by + R * .1;
      this.limb([lx, ly, lx - 10, ly + 10, lx - 14 + swing * 20, ly + R * .5, lx - 6 + swing * 30, ly + R * .8], R * .22);
    }

    g.save(); g.translate(bx, by); g.rotate(-swing * .8 + jx * .006); g.scale(sx, sy);
    // feet
    if (p.e > .8) for (const s of [-1, 1]) {
      g.fillStyle = this.col.shade; g.strokeStyle = TUNE.ink; g.lineWidth = 2.5; g.beginPath();
      g.ellipse(s * R * .42, R * .93 + (dang ? Math.sin(t * 5 + s) * 3 * dang : 0), R * .24, R * .17, 0, 0, 7); g.fill(); g.stroke();
    }
    // body: rounded bean
    const bean = new Path2D();
    bean.moveTo(0, -R); bean.bezierCurveTo(R * .85, -R, R * 1.08, -R * .3, R * 1.08, R * .2);
    bean.bezierCurveTo(R * 1.08, R * .8, R * .6, R, 0, R);
    bean.bezierCurveTo(-R * .6, R, -R * 1.08, R * .8, -R * 1.08, R * .2);
    bean.bezierCurveTo(-R * 1.08, -R * .3, -R * .85, -R, 0, -R); bean.closePath();
    g.fillStyle = this.col.body; g.fill(bean); g.save(); g.clip(bean);
    g.fillStyle = this.col.shade; g.beginPath(); g.ellipse(0, R * 1.25, R * 1.3, R * .5, 0, 0, 7); g.fill();
    g.fillStyle = this.col.belly; g.beginPath(); g.ellipse(-R * .62, -R * .6, R * .17, R * .08, -.85, 0, 7); g.fill();
    g.restore(); g.strokeStyle = TUNE.ink; g.lineWidth = 2.8; g.stroke(bean);
    // hair sprout
    g.lineCap = 'round'; g.lineWidth = 3;
    for (const i of [-1, 0, 1]) { g.beginPath(); g.moveTo(i * 3, -R + 1); g.quadraticCurveTo(i * 6, -R - 8, i * 11 + Math.sin(t * 3 + i) * 2, -R - 11 + Math.abs(i) * 3); g.stroke(); }
    this.face(R, bx, by, sx, sy);
    if (this.festive) this.hat(R);
    g.restore();
    if (this.mode === 'eat') this.bolt(R, bx, by);

    // sulking: folded arms over the belly
    if (p.off > .3) {
      const q = clamp(p.off), y = by + R * .66;
      g.globalAlpha = clamp((q - .3) * 3);
      this.limb([bx - R * 1, by + R * .25, bx - R * 1.1, y + 8, bx - R * .1, y + 8, bx + R * .5, y - 2], R * .22);
      this.limb([bx + R * 1, by + R * .25, bx + R * 1.1, y + 10, bx + R * .1, y + 10, bx - R * .45, y + 1], R * .22);
      g.globalAlpha = 1;
    }
    // sweat
    if (p.worry > .3) for (let i = 0; i < (b > .4 ? 5 : 2); i++) {
      const u = (t * (b > .4 ? 1.5 : .7) + i * .37) % 1, s = i % 2 ? 1 : -1;
      const x = bx + s * R * sx * (1 + u * .75), y = by - R * .35 + (u * u * 1.7 - u * .8) * R - (i % 3) * 5;
      if (y < nh + 4) continue;
      g.globalAlpha = 1 - u; g.fillStyle = '#7fd6ff'; g.strokeStyle = '#1b5f86'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y - 7); g.quadraticCurveTo(x + 6, y + 3, x, y + 4); g.quadraticCurveTo(x - 6, y + 3, x, y - 7); g.fill(); g.stroke(); g.globalAlpha = 1;
    }
    if (p.love > .3) this.floaters(4, .55, (u, i) => { // hearts
      const s = R * .15 * (1 + i % 2 * .4), x = bx + (i % 2 ? 1 : -1) * R * (1.15 + u * .5) + Math.sin(u * 7 + i) * 5, y = by + R * (.7 - u * 1.3);
      g.fillStyle = TUNE.cheek; g.strokeStyle = TUNE.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + s);
      g.bezierCurveTo(x - s * 2, y - s * .4, x - s * .8, y - s * 1.6, x, y - s * .5);
      g.bezierCurveTo(x + s * .8, y - s * 1.6, x + s * 2, y - s * .4, x, y + s); g.stroke(); g.fill();
    });
    if (this.mode === 'sleep') this.floaters(3, .28, (u, i) => { // z z z, drifting down out of the notch
      g.font = `900 ${12 + u * 12}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; g.textBaseline = 'middle';
      const x = bx + R * (1.05 + u * .9), y = nh + 12 + u * R * .9 + Math.sin(u * 8) * 3;
      g.fillStyle = '#fff'; g.strokeStyle = TUNE.ink; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeText('z', x, y); g.fillText('z', x, y);
    });
    // the notch itself, over the top, so the creature comes from behind it
    g.fillStyle = '#000'; g.beginPath(); g.roundRect(cx - nw / 2, -20, nw, nh + 20, [0, 0, 11, 11]); g.fill();
    // fingers curled over the notch edge
    const grip = clamp(Math.max(b > .3 ? 0 : p.worry * (1 - b), dang) * 1.2);
    if (grip > .05) {
      if (dang < .5) this.hand(cx - nw * .4, nh - 9 + grip * 6, R * .24, 1);
      this.hand(dang > .5 ? cx + R * .35 : cx + nw * .4, nh - 9 + grip * 6, R * .24, 1);
    }
    if (this.line) this.bubble(bx + R * sx + 14, by, Math.min(1, this.lineT * 9));
  }
  floaters(n, speed, draw) { // n looping particles that fade in and out; u runs 0 to 1
    for (let i = 0; i < n; i++) {
      const u = (this.t * speed + i / n) % 1;
      this.g.globalAlpha = Math.min(1, u * 6, (1 - u) * 3); draw(u, i);
    }
    this.g.globalAlpha = 1;
  }
  hat(R) { // December only
    const { g, t } = this, tip = Math.sin(t * 2.1) * 4;
    g.strokeStyle = TUNE.ink; g.lineWidth = 2.6; g.lineJoin = 'round';
    g.fillStyle = '#d7263d'; g.beginPath(); g.moveTo(-R * .6, -R * .78);
    g.quadraticCurveTo(-R * .2, -R * 1.75, R * .85, -R * 1.2 + tip); g.quadraticCurveTo(R * .5, -R * 1.15, R * .6, -R * .78); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-R * .74, -R * .92, R * 1.48, R * .28, R * .14); g.fill(); g.stroke();
    g.beginPath(); g.arc(R * .88, -R * 1.16 + tip, R * .15, 0, 7); g.fill(); g.stroke();
  }
  bolt(R, bx, by) { // a lightning bolt, held in both hands and eaten from the top
    const { g } = this, left = 1 - clamp((this.modeT - .5) / (TUNE.eatFor - 1)), x = bx, h = R * 1.1;
    const mouth = by + R * .42, y = mouth - h * (1 - left) * .8;
    if (left <= 0) return;
    g.save(); g.beginPath(); g.rect(x - R, mouth, R * 2, h * 1.5); g.clip();
    g.fillStyle = '#ffd23f'; g.strokeStyle = TUNE.ink; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath();
    [[.12, 0], [-.34, .56], [-.04, .56], [-.16, 1], [.36, .4], [.05, .4], [.3, 0]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * R, y + b * h));
    g.closePath(); g.fill(); g.stroke(); g.restore();
    for (const s of [-1, 1]) {
      const hy = Math.max(y + h * .72, mouth + 8);
      this.limb([x + s * R, by + R * .3, x + s * R * 1.15, hy, x + s * R * .7, hy + 6, x + s * R * .32, hy], R * .2);
    }
  }
  face(R, bx, by, sx, sy) {
    const { g, p, mode, t } = this, ey = p.eo * R, ex = R * .4, sq = p.sq;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const wide = clamp(p.worry), er = R * (.27 + wide * .07);
    for (const s of [-1, 1]) {
      const x = s * ex;
      if (sq > .8) { // ><
        g.strokeStyle = TUNE.ink; g.lineWidth = 4.5; g.beginPath();
        g.moveTo(x + s * 9, ey - 11); g.lineTo(x - s * 6, ey); g.lineTo(x + s * 9, ey + 11); g.stroke(); continue;
      }
      if (p.love > .5) { // ^ ^
        g.strokeStyle = TUNE.ink; g.lineWidth = 4; g.beginPath(); g.arc(x, ey + er * .4, er * .75, 3.5, 5.92); g.stroke(); continue;
      }
      const shut = mode === 'sleep' || (this.blink < 0 && wide < .5);
      if (shut) { g.strokeStyle = TUNE.ink; g.lineWidth = 3; g.beginPath(); g.arc(x, ey - 2, er * .7, .3, 2.84); g.stroke(); continue; }
      g.fillStyle = '#fff'; g.strokeStyle = TUNE.ink; g.lineWidth = 2.4;
      g.beginPath(); g.ellipse(x, ey, er, er * 1.12, 0, 0, 7); g.fill(); g.stroke();
      let dx = this.mouse.x - (bx + x), dy = this.mouse.y - (by + ey); const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120) * er * .42;
      dx = dx / d * k; dy = dy / d * k;
      if (wide > .4) { dx = Math.sin(t * 50 + s) * .8; dy = er * .25; }
      if (p.off > .4) { dx = -er * .5; dy = er * .1; }
      const pr = er * lerp(.6, .32, wide);
      g.save(); g.beginPath(); g.ellipse(x, ey, er - 1, er * 1.12 - 1, 0, 0, 7); g.clip();
      g.fillStyle = TUNE.ink; g.beginPath(); g.arc(x + dx, ey + dy, pr, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + dx - pr * .35, ey + dy - pr * .4, pr * .32, 0, 7); g.fill();
      if (p.off > .3) { g.fillStyle = this.col.shade; g.fillRect(x - er, ey - er * 1.3, er * 2, er * 1.15 * p.off); g.fillStyle = TUNE.ink; g.fillRect(x - er, ey - er * 1.3 + er * 1.15 * p.off, er * 2, 2.5); }
      g.restore();
      // brows
      if (wide > .2 || p.off > .3) {
        g.strokeStyle = TUNE.ink; g.lineWidth = 3.4; const y = ey - er * 1.5, tilt = p.off > .3 ? 5 : -6 * wide;
        g.beginPath(); g.moveTo(x - s * 9, y + tilt); g.lineTo(x + s * 9, y - tilt * .5); g.stroke();
      }
    }
    g.globalAlpha = .55; g.fillStyle = TUNE.cheek;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * R * .78, ey + R * .36, R * .15, R * .09, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    const my = Math.min(ey + R * .5, R * .8); g.strokeStyle = TUNE.ink; g.lineWidth = 3; g.fillStyle = TUNE.ink;
    if (mode === 'brace') { // gritted teeth
      const w = R * .36, h = R * .19; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w, my - h, w * 2, h * 2, 6); g.fill(); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.moveTo(-w, my); g.lineTo(w, my); for (const i of [-.5, 0, .5]) { g.moveTo(i * w, my - h); g.lineTo(i * w, my + h); } g.stroke();
    } else if (mode === 'eat') { // chomp
      g.beginPath(); g.ellipse(0, my, R * .24, R * (.05 + Math.abs(Math.sin(t * 11)) * .15), 0, 0, 7); g.fill();
    } else if (p.love > .5) { // open smile
      g.beginPath(); g.arc(0, my - 6, R * .24, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
    } else if (mode === 'sleep') {
      g.beginPath(); g.ellipse(0, my, R * .08, R * (.08 + Math.sin(t * .9) * .03), 0, 0, 7); g.fill();
    } else if (sq > .8) {
      g.beginPath(); g.ellipse(0, my, R * .2, R * .14, 0, 0, 7); g.fill();
      g.fillStyle = '#ff9db0'; g.lineWidth = 2; g.beginPath(); g.roundRect(-2, my, R * .22, R * .36, 6); g.fill(); g.stroke();
    } else if (p.worry > .4 || mode === 'hungry') {
      g.beginPath(); for (let i = -3; i <= 3; i++) g[i === -3 ? 'moveTo' : 'lineTo'](i * R * .07, my + (i % 2 ? -2.5 : 2.5)); g.stroke();
    } else if (p.off > .4) { g.beginPath(); g.arc(0, my + 1, R * .15, 3.6, 5.8); g.stroke(); }
    else { g.beginPath(); g.arc(0, my - 5, R * .18, .35, 2.8); g.stroke(); }
  }
  bubble(x, y, s) {
    const { g } = this, loud = this.mode === 'brace', fs = loud ? 19 : 16;
    g.font = `${loud ? 900 : 700} ${fs}px ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif`;
    const w = g.measureText(this.line).width + 26, h = fs + 20;
    y = Math.max(y, this.nh + h / 2 + 8); x = Math.min(x, this.W - w - 14);
    g.save(); g.translate(x, y); g.scale(s, s); if (loud) g.rotate(Math.sin(this.t * 30) * .025);
    g.fillStyle = '#fff'; g.strokeStyle = this.ink; g.lineWidth = 2.5; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(8, -h / 2, w, h, h / 2.4); g.stroke(); g.fill();
    g.beginPath(); g.moveTo(10, -6); g.lineTo(-2, 2); g.lineTo(10, 7); g.fill(); g.stroke();
    g.fillRect(9.5, -5, 4, 11);
    g.fillStyle = this.ink; g.textBaseline = 'middle'; g.fillText(this.line, 21, 1); g.restore();
  }
}
