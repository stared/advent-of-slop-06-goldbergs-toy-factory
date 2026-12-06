// Camera, time, sound, drawing helpers and effects for the meme factory.
export type C2D = CanvasRenderingContext2D;

export const W = 5000;
export const H = 1700;
export const cv = document.getElementById('game') as HTMLCanvasElement;
export const ctx = cv.getContext('2d') as C2D;
export const cam = { x: 700, y: 1040, z: 1.3, tx: NaN, ty: NaN, tz: NaN, vx: 0, vy: 0, roll: 0 };
export const view = { w: 0, h: 0, dpr: 1 };
export const T = { now: 0, dt: 0 };
export const shake = { a: 0 };
/** Global moods: party makes every pixel person dance, panic makes them flail. */
export const mood = { party: false, panic: false, freeze: false };

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const rnd = (a = 1, b?: number) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = <X>(a: readonly X[]): X => a[Math.floor(Math.random() * a.length)] as X;

export function resize() {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  cv.width = Math.floor(view.w * view.dpr);
  cv.height = Math.floor(view.h * view.dpr);
  clampCam();
}
export const minZoom = () => Math.max(view.w / W, view.h / H);
export function clampCam() {
  cam.z = clamp(cam.z, minZoom(), 5);
  const hw = view.w / 2 / cam.z;
  const hh = view.h / 2 / cam.z;
  cam.x = clamp(cam.x, hw, W - hw);
  cam.y = clamp(cam.y, hh, H - hh);
}
export const s2w = (sx: number, sy: number) => ({
  x: (sx - view.w / 2) / cam.z + cam.x,
  y: (sy - view.h / 2) / cam.z + cam.y,
});
export function flyTo(x: number, y: number, z?: number) {
  cam.tx = x;
  cam.ty = y;
  cam.tz = z ?? cam.z;
}
export function visible(x: number, y: number, w: number, h: number, pad = 60) {
  const hw = view.w / 2 / cam.z + pad;
  const hh = view.h / 2 / cam.z + pad;
  return x + w > cam.x - hw && x < cam.x + hw && y + h > cam.y - hh && y < cam.y + hh;
}

// ---------- sound ----------
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
try { muted = localStorage.getItem('aos06c-mute') === '1'; } catch { /* private mode */ }
export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.22;
  try { localStorage.setItem('aos06c-mute', m ? '1' : '0'); } catch { /* private mode */ }
}
export function audioOn() {
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.22;
    // a limiter, so a dozen gags at once do not clip
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -14; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
    master.connect(lim);
    lim.connect(ac.destination);
  }
  if (ac.state === 'suspended') void ac.resume();
}
export function tone(f: number, d = 0.15, type: OscillatorType = 'square', v = 0.3, f2?: number, delay = 0) {
  if (!ac || !master) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + d + 0.03);
}
let noiseBuf: AudioBuffer | null = null;
export function noise(d = 0.2, v = 0.3, fc = 1200, delay = 0, type: BiquadFilterType = 'lowpass') {
  if (!ac || !master) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = fc;
  const g = ac.createGain();
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t);
  s.stop(t + d + 0.03);
}
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
/** Plays midi notes (null is a rest) one per step. */
export function seq(notes: readonly (number | null)[], step = 0.12, type: OscillatorType = 'square', v = 0.2, delay = 0) {
  notes.forEach((n, i) => {
    if (n !== null) tone(midi(n), step * 0.95, type, v, undefined, delay + i * step);
  });
}
export const sfx = {
  ding: () => { tone(880, 0.08, 'square', 0.2); tone(1320, 0.18, 'square', 0.2, undefined, 0.07); },
  click: () => tone(300, 0.04, 'square', 0.2),
  clunk: () => { noise(0.08, 0.5, 500); tone(90, 0.1, 'square', 0.3, 50); },
  boom: () => { tone(110, 0.5, 'sine', 0.9, 30); noise(0.35, 0.5, 300); },
  pop: () => tone(500, 0.08, 'sine', 0.4, 1200),
  no: () => tone(200, 0.3, 'sawtooth', 0.3, 110),
  yes: () => seq([72, 76, 79], 0.07, 'square', 0.2),
  hiss: () => noise(0.5, 0.25, 5000, 0, 'highpass'),
  wow: () => tone(300, 0.35, 'sine', 0.4, 700),
  sad: () => seq([67, 66, 65, 64], 0.22, 'triangle', 0.3),
  honk: () => { tone(330, 0.18, 'sawtooth', 0.35); tone(333, 0.18, 'square', 0.2); },
  scream: () => tone(700, 0.6, 'sawtooth', 0.3, 1100),
  zap: () => tone(1500, 0.2, 'sawtooth', 0.25, 80),
  fanfare: () => seq([60, 64, 67, 72, null, 67, 72], 0.11, 'square', 0.25),
  meow: () => { tone(700, 0.12, 'sawtooth', 0.2, 1000); tone(1000, 0.25, 'sawtooth', 0.2, 600, 0.12); },
};

// ---------- drawing ----------
export const IMPACT = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Arial Black", sans-serif';
export const COMIC = '"Comic Sans MS", "Comic Sans", "Chalkboard SE", "Comic Neue", cursive';
export const MONO = '"Courier New", Courier, monospace';

export function R(c: C2D, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
export function circ(c: C2D, x: number, y: number, r: number, col: string) {
  // a disc in steps: the same blocks as everything else
  c.fillStyle = col;
  const st = Math.max(0.8, r / 3.5);
  for (let yy = -r; yy < r - 0.01; yy += st) {
    const mid = yy + st / 2;
    const half = Math.max(st / 2, Math.round(Math.sqrt(Math.max(0, r * r - mid * mid)) / st) * st);
    c.fillRect(x - half, y + yy, half * 2, st + 0.05);
  }
}
export function line(c: C2D, x1: number, y1: number, x2: number, y2: number, col: string, w = 1) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

// Emoji are sprites here, so they get the same treatment as everything else: a coarse pixel grid, hard edges.
const EM = 96;
const EMPX = 22;
const emCache = new Map<string, HTMLCanvasElement>();
function emSprite(ch: string) {
  let s = emCache.get(ch);
  if (!s) {
    const big = document.createElement('canvas');
    big.width = big.height = EM * 1.5;
    const g = big.getContext('2d') as C2D;
    g.font = `${EM}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText(ch, big.width / 2, big.height / 2 + EM * 0.06);
    const n = Math.round(EMPX * 1.5);
    const small = document.createElement('canvas');
    small.width = small.height = n;
    const q = small.getContext('2d', { willReadFrequently: true }) as C2D;
    q.drawImage(big, 0, 0, n, n);
    const im = q.getImageData(0, 0, n, n);
    const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const al = d[i + 3] ?? 0;
      d[i + 3] = al > 110 ? 255 : 0;
      // fewer shades: the flat look of the drawn sprites
      for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round((d[i + k] ?? 0) / 36) * 36);
    }
    q.putImageData(im, 0, 0);
    const K = 6;
    s = document.createElement('canvas');
    s.width = s.height = n * K;
    const o = s.getContext('2d') as C2D;
    o.imageSmoothingEnabled = false;
    o.drawImage(small, 0, 0, n * K, n * K);
    emCache.set(ch, s);
  }
  return s;
}
/** Draws an emoji centred on x, y at the given size. */
export function em(c: C2D, ch: string, x: number, y: number, size: number, rot = 0, flip = false, sy = 1) {
  const s = emSprite(ch);
  const d = size * 1.5;
  if (rot === 0 && !flip && sy === 1) {
    c.drawImage(s, x - d / 2, y - d / 2, d, d);
    return;
  }
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  c.scale(flip ? -1 : 1, sy);
  c.drawImage(s, -d / 2, -d / 2, d, d);
  c.restore();
}
/** While `hush` is set, words are not drawn: a meme that has not been found yet has no caption. `n` counts the words asked for. */
export const ink = { hush: false, n: 0, v: 0 };
export function txt(
  c: C2D, s: string, x: number, y: number, size: number, col = '#fff',
  font = IMPACT, align: CanvasTextAlign = 'center', stroke?: string,
) {
  ink.n++;
  if (ink.hush) return;
  ink.v++;
  c.font = `${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (stroke) {
    c.lineJoin = 'round';
    c.lineWidth = Math.max(1, size / 5);
    c.strokeStyle = stroke;
    c.strokeText(s, x, y);
  }
  c.fillStyle = col;
  c.fillText(s, x, y);
}
/** Speech bubble whose tail points down to x, y. */
export function bubble(c: C2D, s: string, x: number, y: number, size = 8, bg = '#fff', fg = '#111', font = COMIC) {
  ink.n++;
  if (ink.hush) return;
  ink.v++;
  const lines = s.split('\n');
  c.font = `${size}px ${font}`;
  let w = 0;
  for (const l of lines) w = Math.max(w, c.measureText(l).width);
  w += size * 1.4;
  const h = lines.length * size * 1.25 + size * 0.7;
  const bx = x - w / 2;
  const by = y - h - 6;
  c.fillStyle = bg;
  c.beginPath();
  c.roundRect(bx, by, w, h, size * 0.6);
  c.fill();
  c.beginPath();
  c.moveTo(x - 4, by + h - 1);
  c.lineTo(x, y);
  c.lineTo(x + 4, by + h - 1);
  c.fill();
  lines.forEach((l, i) => txt(c, l, x, by + size * 0.95 + i * size * 1.25, size, fg, font));
}

export interface GuyO {
  shirt?: string; pants?: string; skin?: string; hair?: string; hat?: string; face?: string;
  la?: number; ra?: number; flip?: boolean; s?: number; lean?: number; walk?: number;
  /** Long hair, and a dress in the colour of the shirt. */
  long?: boolean; dress?: boolean;
}
/** A small pixel person, feet at x, y, facing right. Arm angles: 0 down, PI/2 forward, PI up. */
export function guy(c: C2D, x: number, y: number, o: GuyO = {}) {
  const s = o.s ?? 1;
  const skin = o.skin ?? '#f1c27d';
  const shirt = o.shirt ?? '#3b82c4';
  c.save();
  c.translate(x, y);
  c.scale((o.flip ? -1 : 1) * s, s);
  if (o.lean) c.rotate(o.lean);
  const wild = (mood.party || mood.panic) && !mood.freeze;
  const ph = x * 0.37;
  if (!wild && !mood.freeze) c.translate(0, Math.sin(T.now * 2.2 + ph) * 0.5);
  if (wild) c.translate(mood.panic ? Math.sin(T.now * 30 + ph) * 1.5 : 0, -Math.abs(Math.sin(T.now * (mood.panic ? 16 : 8) + ph)) * 4);
  const wk = o.walk === undefined ? 0 : Math.sin(o.walk) * 3;
  R(c, -5 - wk * 0.5, -14, 4, 14, o.dress ? skin : o.pants ?? '#2a2f45');
  R(c, 1 + wk * 0.5, -14, 4, 14, o.dress ? skin : o.pants ?? '#2a2f45');
  if (o.dress) { c.fillStyle = shirt; c.beginPath(); c.moveTo(-6, -15); c.lineTo(6, -15); c.lineTo(9, -5); c.lineTo(-9, -5); c.fill(); }
  if (o.long && !o.face) R(c, -7, -42, 6, 17, o.hair ?? '#3a2a1a');
  const arm = (px: number, a: number) => {
    c.save();
    c.translate(px, -28);
    c.rotate(-a);
    R(c, -1.5, 0, 3, 10, shirt);
    R(c, -1.5, 10, 3, 3, skin);
    c.restore();
  };
  arm(-5, wild ? 2.4 + Math.sin(T.now * 9 + ph) * 0.7 : o.la ?? -wk * 0.1);
  R(c, -6, -30, 12, 17, shirt);
  if (o.face) em(c, o.face, 0, -36, 14);
  else {
    R(c, -5, -41, 10, 11, skin);
    R(c, -5, -42, 10, 4, o.hair ?? '#3a2a1a');
    R(c, -5, -39, 3, o.long ? 9 : 4, o.hair ?? '#3a2a1a');
    R(c, 2.5, -37, 1.6, 2, '#111'); R(c, -1, -37, 1.6, 2, '#111'); R(c, 0, -33.4, 3.4, 1, '#7a2e2e');
  }
  if (o.hat) em(c, o.hat, 0, -46, 12);
  arm(5, wild ? 2.4 + Math.cos(T.now * 9 + ph) * 0.7 : o.ra ?? wk * 0.1);
  c.restore();
}

// ---------- effects ----------
interface Fx { t0: number; dur: number; draw(c: C2D, k: number, age: number): void }
export const fxs: Fx[] = [];
export function fx(dur: number, draw: Fx['draw']) {
  fxs.push({ t0: T.now, dur, draw });
}
export function floatText(
  x: number, y: number, s: string,
  o: { col?: string; size?: number; font?: string; dur?: number; vy?: number; stroke?: string; rot?: number } = {},
) {
  const dur = o.dur ?? 1.4;
  fx(dur, (c, k) => {
    c.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4;
    const sc = Math.min(1, k * 8);
    c.save();
    c.translate(x, y - k * (o.vy ?? 30));
    if (o.rot) c.rotate(o.rot);
    c.scale(sc, sc);
    txt(c, s, 0, 0, o.size ?? 12, o.col ?? '#fff', o.font ?? IMPACT, 'center', o.stroke ?? '#000');
    c.restore();
    c.globalAlpha = 1;
  });
}
export function burst(x: number, y: number, ch: string | readonly string[], n = 8, size = 12, spread = 60) {
  for (let i = 0; i < n; i++) {
    const a = rnd(Math.PI * 2);
    const sp = rnd(0.4, 1) * spread;
    const e = typeof ch === 'string' ? ch : pick(ch);
    const rot = rnd(-2, 2);
    fx(rnd(0.7, 1.3), (c, k) => {
      c.globalAlpha = 1 - k * k;
      em(c, e, x + Math.cos(a) * sp * k, y + Math.sin(a) * sp * k + 50 * k * k, size, rot * k);
      c.globalAlpha = 1;
    });
  }
}
export function firework(x: number, y: number, col = `hsl(${Math.floor(rnd(360))},95%,65%)`) {
  const n = 26;
  const ps = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + rnd(0.2), s: rnd(50, 110) }));
  tone(rnd(300, 500), 0.3, 'sine', 0.12, 90);
  noise(0.25, 0.12, 2500, 0.05, 'highpass');
  fx(1.5, (c, k) => {
    c.globalAlpha = 1 - k;
    c.fillStyle = col;
    const e = 1 - Math.pow(1 - k, 3);
    for (const p of ps) c.fillRect(x + Math.cos(p.a) * p.s * e, y + Math.sin(p.a) * p.s * e + 40 * k * k, 3, 3);
    c.globalAlpha = 1;
  });
}
export function drawFx(c: C2D) {
  for (let i = fxs.length - 1; i >= 0; i--) {
    const f = fxs[i] as Fx;
    const age = T.now - f.t0;
    if (age >= f.dur) {
      fxs.splice(i, 1);
      continue;
    }
    f.draw(c, age / f.dur, age);
  }
}
