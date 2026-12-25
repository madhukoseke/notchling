// Notchling: one creature, driven by the lid angle.
// Used by both the Mac app (creature.html) and the browser preview.
const TUNE = {
  worryAt: 88,   // degrees: starts to look nervous
  braceAt: 74,   // degrees: arms shoot down to hold the lid up
  squashAt: 40,  // degrees: loses the fight
  offendedFor: 4.5, dangleEvery: 25, dangleFor: 7,
  body: '#ff6b7d', shade: '#e8485f', belly: '#ffa3a6', ink: '#3b0f1e', cheek: '#ff3f62',
};
const LINES = {
  worry: ['um. hello?', 'what are you doing', 'why is it getting dark'],
  brace: ['NO NO NO NO', 'I LIVE HERE', 'WE CAN TALK', 'PLEASE'],
  squash: ['ow', 'tell my wifi i love her', 'mmmff'],
  offended: ['rude.', 'wow. ok.', 'i saw everything'],
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

class Notchling {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.nw = opts.notchW || 185; this.nh = opts.notchH || 32;
    this.target = 110; this.lid = 110; this.vel = 0;
    this.mouse = { x: 0, y: 400 };
    this.t = 0; this.mode = 'idle'; this.modeT = 0; this.wasScared = false;
    this.line = ''; this.lineT = 0; this.nextDangle = 8; this.blink = 2;
    this.p = { e: .47, eo: .4, brace: 0, sq: 0, worry: 0, off: 0, dang: 0 };
    this.v = Object.fromEntries(Object.keys(this.p).map(k => [k, 0]));
    this.resize();
  }
  resize() {
    const d = window.devicePixelRatio || 1;
    this.W = this.c.clientWidth; this.H = this.c.clientHeight;
    this.c.width = Math.round(this.W * d); this.c.height = Math.round(this.H * d);
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }
  setLid(a) { if (Number.isFinite(a)) this.target = a; }
  setMouse(x, y) { this.mouse = { x, y }; }
  get calm() { return this.mode === 'idle' && this.p.brace < .01 && this.p.off < .01; }

  setMode(m) {
    if (m === this.mode) return;
    this.mode = m; this.modeT = 0; this.lineT = 0;
    this.line = LINES[m] ? LINES[m][Math.floor(Math.random() * LINES[m].length)] : '';
  }
  step(dt) {
    dt = Math.min(dt, .05); this.t += dt; this.modeT += dt; this.lineT += dt;
    const old = this.lid;
    this.lid += (this.target - this.lid) * (1 - Math.exp(-14 * dt));
    this.vel = lerp(this.vel, (this.lid - old) / dt, .2);
    const a = this.lid;
    // 3 degrees of slack on the way back up, so it never flickers between moods
    const s = (th, m) => a < th + (this.mode === m ? 3 : 0);
    if (s(TUNE.squashAt, 'squash')) { this.setMode('squash'); this.wasScared = true; }
    else if (s(TUNE.braceAt, 'brace')) { this.setMode('brace'); this.wasScared = true; }
    else if (this.wasScared && a > TUNE.braceAt + 3) { this.setMode('offended'); this.wasScared = false; }
    else if (this.mode === 'offended' && this.modeT < TUNE.offendedFor) { /* sulk */ }
    else if (s(TUNE.worryAt, 'worry')) this.setMode('worry');
    else if (this.mode === 'dangle' && this.modeT < TUNE.dangleFor) { /* hang */ }
    else if (this.mode === 'idle' && this.modeT > this.nextDangle) { this.setMode('dangle'); this.nextDangle = TUNE.dangleEvery; }
    else this.setMode('idle');
    if (this.mode === 'brace' && this.lineT > 1.6) {
      const L = LINES.brace; this.line = L[(L.indexOf(this.line) + 1) % L.length]; this.lineT = 0;
    }
    const m = this.mode, breath = Math.sin(this.t * 1.6) * .03;
    const T = {
      idle:     { e: .47 + breath, eo: .4, brace: 0, sq: 0, worry: 0, off: 0, dang: 0 },
      dangle:   { e: 1.75, eo: -.1, brace: 0, sq: 0, worry: 0, off: 0, dang: 1 },
      worry:    { e: .62, eo: .3, brace: 0, sq: 0, worry: 1, off: 0, dang: 0 },
      brace:    { e: 1, eo: -.05, brace: 1, sq: clamp((TUNE.braceAt - a) / (TUNE.braceAt - TUNE.squashAt)) * .4, worry: 1, off: 0, dang: 0 },
      squash:   { e: .8, eo: 0, brace: 1, sq: 1, worry: 1, off: 0, dang: 0 },
      offended: { e: 1, eo: -.1, brace: 0, sq: 0, worry: 0, off: 1, dang: 0 },
    }[m];
    if (m === 'offended' && this.modeT > TUNE.offendedFor - .7) T.e = .2;
    for (const k in this.p) { // springs: snappy, slightly bouncy
      const n = 3; for (let i = 0; i < n; i++) {
        const h = dt / n; this.v[k] += ((T[k] - this.p[k]) * 170 - this.v[k] * 17) * h; this.p[k] += this.v[k] * h;
      }
    }
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.5 + Math.random() * 4;
  }

  limb(pts, w) { // outlined noodle through a quadratic/cubic path
    const g = this.g; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, lw] of [[TUNE.ink, w + 5], [TUNE.body, w]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0], pts[1]);
      g.bezierCurveTo(...pts.slice(2)); g.stroke();
    }
  }
  hand(x, y, r, dir) { // three stubby fingers. dir 1 = pointing down, -1 = palm flat on the floor
    const g = this.g;
    for (const pass of [0, 1]) {
      g.fillStyle = pass ? TUNE.body : TUNE.ink; const o = pass ? 0 : 2.5;
      for (const i of [-1, 0, 1]) {
        g.beginPath(); g.ellipse(x + i * r * .72, y + (dir > 0 ? r * .25 : 0) - Math.abs(i) * r * .12, r * .42 + o, r * .72 + o, i * -.22 * dir, 0, 7); g.fill();
      }
    }
  }
  draw() {
    const { g, W, H, nw, nh, p, t } = this, cx = W / 2, R = nw * .27;
    g.clearRect(0, 0, W, H);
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
      g.fillStyle = TUNE.shade; g.strokeStyle = TUNE.ink; g.lineWidth = 2.5; g.beginPath();
      g.ellipse(s * R * .42, R * .93 + (dang ? Math.sin(t * 5 + s) * 3 * dang : 0), R * .24, R * .17, 0, 0, 7); g.fill(); g.stroke();
    }
    // body: rounded bean
    g.beginPath();
    g.moveTo(0, -R); g.bezierCurveTo(R * .85, -R, R * 1.08, -R * .3, R * 1.08, R * .2);
    g.bezierCurveTo(R * 1.08, R * .8, R * .6, R, 0, R);
    g.bezierCurveTo(-R * .6, R, -R * 1.08, R * .8, -R * 1.08, R * .2);
    g.bezierCurveTo(-R * 1.08, -R * .3, -R * .85, -R, 0, -R); g.closePath();
    g.fillStyle = TUNE.body; g.fill(); g.save(); g.clip();
    g.fillStyle = TUNE.shade; g.beginPath(); g.ellipse(0, R * 1.25, R * 1.3, R * .5, 0, 0, 7); g.fill();
    g.fillStyle = TUNE.belly; g.beginPath(); g.ellipse(-R * .62, -R * .6, R * .17, R * .08, -.85, 0, 7); g.fill();
    g.restore(); g.strokeStyle = TUNE.ink; g.lineWidth = 2.8; g.stroke();
    // hair sprout
    g.lineCap = 'round'; g.lineWidth = 3;
    for (const i of [-1, 0, 1]) { g.beginPath(); g.moveTo(i * 3, -R + 1); g.quadraticCurveTo(i * 6, -R - 8, i * 11 + Math.sin(t * 3 + i) * 2, -R - 11 + Math.abs(i) * 3); g.stroke(); }
    this.face(R, bx, by, sx, sy);
    g.restore();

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
      const shut = this.blink < 0 && wide < .5;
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
      if (p.off > .3) { g.fillStyle = TUNE.shade; g.fillRect(x - er, ey - er * 1.3, er * 2, er * 1.15 * p.off); g.fillStyle = TUNE.ink; g.fillRect(x - er, ey - er * 1.3 + er * 1.15 * p.off, er * 2, 2.5); }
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
    } else if (sq > .8) {
      g.beginPath(); g.ellipse(0, my, R * .2, R * .14, 0, 0, 7); g.fill();
      g.fillStyle = '#ff9db0'; g.lineWidth = 2; g.beginPath(); g.roundRect(-2, my, R * .22, R * .36, 6); g.fill(); g.stroke();
    } else if (p.worry > .4) {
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
    g.fillStyle = '#fff'; g.strokeStyle = TUNE.ink; g.lineWidth = 2.5; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(8, -h / 2, w, h, h / 2.4); g.stroke(); g.fill();
    g.beginPath(); g.moveTo(10, -6); g.lineTo(-2, 2); g.lineTo(10, 7); g.fill(); g.stroke();
    g.fillRect(9.5, -5, 4, 11);
    g.fillStyle = TUNE.ink; g.textBaseline = 'middle'; g.fillText(this.line, 21, 1); g.restore();
  }
}
