// The static part of the scene: sky, ground, the cutaway building and its rooms.
import { type C2D, H, IMPACT, R, T, W, circ, em, line, txt, visible } from './engine';

export const BX = 600; // building left
export const RW = 600; // room width
export const RH = 300; // room height
export const COLS = 6;
export const BR = BX + RW * COLS; // building right, 4200
export const ROOF = 300;
export const GROUND = 1200;
export const BASE = 1500; // basement floor
/** Floor surface y of a storey: 1 to 3 above ground, 0 the basement. */
export const floorY = (f: number) => GROUND - (f - 1) * RH;
export const roomX = (col: number) => BX + col * RW;

const THEME: string[][] = [
  ['#2b2b36', '#2a2d38', '#26262f', '#2d2a33', '#262b30', '#2b2830'], // basement
  ['#3d4a5c', '#4a3f5c', '#5c432e', '#5c2e2e', '#2e5c5a', '#3f3a66'],
  ['#4f5c3a', '#5c553a', '#2e3a4f', '#3a4f4a', '#35504a', '#4f3a4a'],
  ['#5c3a55', '#4a4a55', '#3a4a5c', '#55503a', '#4f4636', '#3a5540'],
];

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let brick: CanvasPattern | null = null;
let wallp: CanvasPattern | null = null;
let earth: CanvasPattern | null = null;
function patterns(c: C2D) {
  const mk = (w: number, h: number, f: (g: C2D) => void) => {
    const p = document.createElement('canvas');
    p.width = w; p.height = h;
    f(p.getContext('2d') as C2D);
    return c.createPattern(p, 'repeat');
  };
  brick = mk(32, 16, (g) => {
    R(g, 0, 0, 32, 16, '#6b3b34');
    R(g, 0, 0, 32, 1, '#3d211d'); R(g, 0, 8, 32, 1, '#3d211d');
    R(g, 0, 0, 1, 8, '#3d211d'); R(g, 16, 8, 1, 8, '#3d211d');
    R(g, 3, 3, 9, 2, '#7a463d'); R(g, 20, 11, 8, 2, '#5e322c');
  });
  wallp = mk(40, 40, (g) => {
    R(g, 0, 0, 1, 40, 'rgba(255,255,255,0.05)');
    R(g, 20, 0, 1, 40, 'rgba(0,0,0,0.08)');
    R(g, 0, 39, 40, 1, 'rgba(0,0,0,0.10)');
  });
  earth = mk(64, 64, (g) => {
    R(g, 0, 0, 64, 64, '#3b2a22');
    const r = mulberry(7);
    for (let i = 0; i < 40; i++) R(g, r() * 64, r() * 64, 2 + r() * 4, 2, r() > 0.5 ? '#4a362b' : '#2c1f19');
  });
}

const stars: { x: number; y: number; s: number; p: number }[] = [];
{
  const r = mulberry(42);
  for (let i = 0; i < 260; i++) stars.push({ x: r() * W, y: r() * 900, s: r() > 0.9 ? 2 : 1, p: r() * 6 });
}
const buried: { x: number; y: number; e: string; s: number; r: number }[] = [];
{
  const r = mulberry(99);
  const kinds = ['🦴', '💾', '📼', '📟', '🪨', '💀', '🕹️', '📀', '🪱', '🏺', '☎️', '📠', '🪨', '🦴'];
  for (let i = 0; i < 46; i++) buried.push({ x: 60 + r() * (W - 120), y: 1530 + r() * 150, e: kinds[Math.floor(r() * kinds.length)] ?? '🪨', s: 10 + r() * 8, r: r() * 6 });
}
const flakes: { x: number; y: number; v: number; p: number }[] = [];
{
  const r = mulberry(5);
  for (let i = 0; i < 300; i++) flakes.push({ x: r() * W, y: r() * 1200, v: 12 + r() * 20, p: r() * 6 });
}

export const lights = { on: true };

export function drawWorld(c: C2D) {
  if (!brick) patterns(c);
  // sky
  const g = c.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, '#070a1f');
  g.addColorStop(0.6, '#1b1740');
  g.addColorStop(1, '#4a2f63');
  c.fillStyle = g;
  c.fillRect(0, 0, W, GROUND);
  for (const s of stars) {
    c.globalAlpha = 0.5 + 0.5 * Math.sin(T.now * 1.5 + s.p);
    R(c, s.x, s.y, s.s, s.s, '#fff');
  }
  c.globalAlpha = 1;
  // far hills and a village skyline behind the yards
  c.fillStyle = '#231b45';
  c.beginPath();
  c.moveTo(0, GROUND);
  for (let x = 0; x <= W; x += 100) c.lineTo(x, GROUND - 120 - 50 * Math.sin(x * 0.004) - 30 * Math.sin(x * 0.013));
  c.lineTo(W, GROUND);
  c.fill();
  // ground: snow over earth
  c.fillStyle = earth as CanvasPattern;
  c.fillRect(0, GROUND, W, H - GROUND);
  R(c, 0, GROUND - 6, BX - 10, 10, '#e6eef8');
  R(c, BR + 10, GROUND - 6, W - BR - 10, 10, '#e6eef8');
  R(c, 0, GROUND + 4, BX - 10, 3, '#b9c7dc');
  R(c, BR + 10, GROUND + 4, W - BR - 10, 3, '#b9c7dc');
  // strata lines, and the sediment of older internets
  if (visible(0, 1510, W, 190, 0)) {
    for (const b of buried) { c.globalAlpha = 0.55; em(c, b.e, b.x, b.y, b.s, b.r); }
    c.globalAlpha = 1;
  }
  for (let y = 1560; y < H; y += 46) R(c, 0, y, W, 2, 'rgba(0,0,0,0.18)');

  // building shell
  c.fillStyle = brick as CanvasPattern;
  c.fillRect(BX - 14, ROOF - 12, BR - BX + 28, GROUND - ROOF + 12);
  R(c, BX - 22, ROOF - 18, BR - BX + 44, 10, '#2a1a1a');
  R(c, BX - 22, ROOF - 22, BR - BX + 44, 5, '#e6eef8'); // snow on the roof edge
  // basement shell, reaches under the right yard to the graveyard stairs
  R(c, BX - 14, GROUND, 4004, BASE - GROUND + 14, '#17171d');

  for (let f = 0; f <= 3; f++) {
    const fy = floorY(f);
    for (let col = 0; col < COLS + (f === 0 ? 1 : 0); col++) {
      const x = roomX(col);
      const w = col === COLS ? 380 : RW;
      if (!visible(x, fy - RH, w, RH)) continue;
      const th = (THEME[f] as string[])[col] ?? '#25252c';
      R(c, x, fy - RH + 10, w, RH - 10, th);
      c.fillStyle = wallp as CanvasPattern;
      c.fillRect(x, fy - RH + 10, w, RH - 10);
      // wainscot
      R(c, x, fy - 46, w, 46, 'rgba(0,0,0,0.22)');
      R(c, x, fy - 48, w, 2, 'rgba(255,255,255,0.08)');
      // lamps
      for (const lx of [x + 150, x + 450]) {
        if (lx > x + w) continue;
        line(c, lx, fy - RH + 10, lx, fy - RH + 26, '#111', 1);
        R(c, lx - 7, fy - RH + 26, 14, 5, '#222');
        if (lights.on) {
          const lg = c.createLinearGradient(0, fy - RH + 30, 0, fy);
          lg.addColorStop(0, 'rgba(255,230,160,0.20)');
          lg.addColorStop(1, 'rgba(255,230,160,0)');
          c.fillStyle = lg;
          c.beginPath();
          c.moveTo(lx - 6, fy - RH + 31);
          c.lineTo(lx + 6, fy - RH + 31);
          c.lineTo(lx + 110, fy);
          c.lineTo(lx - 110, fy);
          c.fill();
          R(c, lx - 4, fy - RH + 31, 8, 2, '#ffe9a8');
        }
      }
    }
    // slab under this storey, and partition walls with a doorway for the belt
    R(c, BX - 14, fy, (f === 0 ? 4004 : BR - BX + 28), 10, '#15151c');
    for (let col = 1; col < COLS + (f === 0 ? 1 : 0); col++) {
      const x = roomX(col);
      R(c, x - 4, fy - RH + 10, 8, RH - (f === 0 ? 95 : 105), '#15151c');
      R(c, x - 6, fy - (f === 0 ? 87 : 97), 12, 4, '#f2c230');
    }
  }
  // outer side walls with openings: yard intake (F1 left), rocket gantry (F3 right)
  R(c, BX - 14, ROOF - 12, 14, GROUND - ROOF - 80 + 12, '#2a1a1a');
  R(c, BR, ROOF + 250, 14, GROUND - ROOF - 250, '#2a1a1a');
  R(c, BR, ROOF - 12, 14, 170, '#2a1a1a');

  // roof sign: TOY is struck out, MEME scrawled over it
  if (visible(1700, 150, 1500, 150)) {
    for (let x = 1760; x <= 3040; x += 160) R(c, x, 232, 6, 58, '#222');
    R(c, 1720, 170, 1380, 66, '#1a1226');
    c.strokeStyle = '#ff5fa2'; c.lineWidth = 3; c.strokeRect(1720, 170, 1380, 66);
    const flick = Math.sin(T.now * 13) > -0.96 ? 1 : 0.35;
    c.globalAlpha = flick;
    c.shadowColor = '#ffd23f'; c.shadowBlur = 18;
    txt(c, "GOLDBERG'S", 2010, 205, 54, '#ffd23f', IMPACT);
    txt(c, 'FACTORY', 2880, 205, 54, '#ffd23f', IMPACT);
    c.shadowColor = '#7df9ff';
    txt(c, 'TOY', 2390, 205, 54, '#3b4a6b', IMPACT);
    c.shadowBlur = 0; c.globalAlpha = 1;
    line(c, 2330, 214, 2452, 196, '#ff3b3b', 5);
    c.save(); c.translate(2590, 200); c.rotate(-0.07);
    c.shadowColor = '#ff5fa2'; c.shadowBlur = 14;
    txt(c, 'MEME', 0, 0, 58, '#ff5fa2', IMPACT);
    c.restore(); c.shadowBlur = 0;
  }
  // chimneys
  for (const cx of [1000, 1450, 3400]) {
    R(c, cx, 215, 44, 75, '#4a2a26'); R(c, cx - 4, 208, 52, 10, '#2a1a1a'); R(c, cx - 4, 204, 52, 4, '#e6eef8');
  }

  // launch pad and gantry (right yard)
  if (visible(4230, 300, 330, 900)) {
    R(c, 4250, GROUND - 16, 280, 16, '#555a66');
    R(c, 4250, GROUND - 18, 280, 3, '#f2c230');
    for (let y = 560; y < GROUND - 16; y += 40) {
      line(c, 4262, y, 4296, y + 40, '#7a3b3b', 2); line(c, 4296, y, 4262, y + 40, '#7a3b3b', 2);
    }
    R(c, 4260, 548, 4, GROUND - 564, '#9a4b4b'); R(c, 4294, 548, 4, GROUND - 564, '#9a4b4b');
    R(c, BR + 14, 548, 150, 6, '#9a4b4b'); // loading arm from the shipping room
  }
  // graveyard fence and a dead tree
  if (visible(4560, 1000, 440, 220)) {
    for (let x = 4570; x < W; x += 14) R(c, x, GROUND - 30, 2, 26, '#1d1d28');
    R(c, 4570, GROUND - 24, W - 4570, 2, '#1d1d28');
    line(c, 4950, GROUND - 6, 4945, GROUND - 120, '#1a1420', 7);
    line(c, 4946, GROUND - 90, 4985, GROUND - 140, '#1a1420', 4);
    line(c, 4946, GROUND - 70, 4905, GROUND - 125, '#1a1420', 4);
    line(c, 4920, GROUND - 105, 4905, GROUND - 150, '#1a1420', 2);
  }
  // stairs up from the basement tunnel to a hatch by the graveyard
  if (visible(4440, 1180, 140, 330)) {
    R(c, 4534, GROUND - 6, 34, 16, '#17171d');
    for (let i = 0; i < 10; i++) R(c, 4450 + i * 10, BASE - (i + 1) * 30, 110 - i * 10 + 20, 30, i % 2 ? '#3a3b48' : '#444656');
    c.save(); c.translate(4568, GROUND - 6); c.rotate(-1.1); R(c, 0, -3, 34, 4, '#6b4a2e'); c.restore();
  }
  // left yard: fence, tree, pond
  if (visible(0, 900, 600, 320)) {
    for (let x = 6; x < 130; x += 16) { R(c, x, GROUND - 40, 5, 36, '#6b4a2e'); }
    R(c, 0, GROUND - 30, 130, 3, '#6b4a2e');
  }
  // moon
  circ(c, 4700, 150, 60, '#f3f0d8');
  circ(c, 4680, 135, 12, '#d9d5b8'); circ(c, 4725, 170, 16, '#d9d5b8'); circ(c, 4712, 118, 7, '#d9d5b8');
}

export function drawSnow(c: C2D) {
  c.fillStyle = 'rgba(255,255,255,0.8)';
  for (const f of flakes) {
    const y = (f.y + T.now * f.v) % 1195;
    const x = f.x + Math.sin(T.now * 0.7 + f.p) * 12;
    if (x > BX - 14 && x < BR + 14 && y > ROOF - 20) continue; // not indoors
    c.fillRect(x, y, 2, 2);
  }
}

/** Darkness for when someone switches the lights off: indoors only. */
export function drawDark(c: C2D) {
  if (lights.on) return;
  R(c, BX, ROOF, BR - BX, BASE - ROOF, 'rgba(3,3,12,0.8)');
}
