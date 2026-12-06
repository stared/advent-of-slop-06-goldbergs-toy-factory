import { COL, DT, FLOOR, INK, LW, Sim, VH, VW, box, disc, drawToy, line, text, type Ctx, type Part } from './game';
import { LEVELS, drawPart, rampEnds } from './levels';
import * as fx from './fx';
import { physTests } from './tests';
import { setG } from './phys';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Missing #game');
const ctx = canvas.getContext('2d') as Ctx;
document.documentElement.style.cssText = 'height:100%;background:#3a2c20';
document.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:#3a2c20;touch-action:none;user-select:none;-webkit-user-select:none';
canvas.style.cssText = 'display:block;width:100vw;height:100vh;touch-action:none;cursor:default';

// ---------- state ----------
let levelIdx = Math.max(0, Math.min(LEVELS.length - 1, Number(new URLSearchParams(location.search).get('level') ?? localStorage.getItem('gtf-a-level') ?? 0) || 0));
const partsOf: Part[][] = LEVELS.map((l) => l.parts());
try {
  const saved = JSON.parse(localStorage.getItem('gtf-a-parts') ?? '[]') as Part[][];
  partsOf.forEach((ps, i) => {
    for (const p of ps) {
      const q = saved[i]?.find((r) => r.id === p.id && r.type === p.type);
      if (q && [q.x, q.y, q.a].every((v) => Number.isFinite(v))) Object.assign(p, { x: q.x, y: q.y, a: q.a, slot: q.slot });
    }
  });
} catch {
  // a broken save is ignored
}
function saveParts(): void {
  localStorage.setItem('gtf-a-parts', JSON.stringify(partsOf));
}
const done = new Set<number>(JSON.parse(localStorage.getItem('gtf-a-done') ?? '[]') as number[]);
let mode: 'build' | 'run' = 'build';
let sim = new Sim();
let acc = 0;
let leverAnim = 0;
let winFx = 0;
let hintT = 0;
let lastPart: Part | null = null;
let wasStalled = false;
let ghosts: number[][] = [];

function def() {
  return LEVELS[levelIdx]!;
}
function parts(): Part[] {
  return partsOf[levelIdx]!;
}
function rebuild(): void {
  sim = new Sim();
  def().build(sim, parts());
  for (const b of sim.world.bodies) b.sync();
}
function reset(): void {
  if (mode === 'run' && sim.t > 0.3) ghosts = sim.trails;
  mode = 'build';
  acc = 0;
  winFx = 0;
  fx.resetFx();
  rebuild();
}
function run(): void {
  if (mode === 'run') return;
  rebuild();
  mode = 'run';
  acc = 0;
  fx.click(0.9, 300, 0.12);
  fx.tone(140, 0.15, 'square', 0.1);
}
function setLevel(i: number): void {
  levelIdx = Math.max(0, Math.min(LEVELS.length - 1, i));
  localStorage.setItem('gtf-a-level', String(levelIdx));
  hintT = 0;
  lastPart = null;
  reset();
  ghosts = [];
}

// ---------- view ----------
let S = 100;
let offX = 0;
let offY = 0;
let turned = false;
function resize(): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas!.width = Math.round(window.innerWidth * dpr);
  canvas!.height = Math.round(window.innerHeight * dpr);
  // on a tall screen the workshop is drawn sideways: turn the phone
  turned = canvas!.height > canvas!.width * 1.15;
  const cw = turned ? canvas!.height : canvas!.width;
  const ch = turned ? canvas!.width : canvas!.height;
  S = Math.min(cw / VW, ch / VH);
  offX = (cw - VW * S) / 2;
  offY = (ch - VH * S) / 2;
}
window.addEventListener('resize', resize);
resize();
function toWorld(e: PointerEvent | WheelEvent): [number, number] {
  const r = canvas!.getBoundingClientRect();
  const px = ((e.clientX - r.left) / r.width) * canvas!.width;
  const py = ((e.clientY - r.top) / r.height) * canvas!.height;
  if (turned) return [(py - offX) / S, (px - offY) / S];
  return [(px - offX) / S, VH - (py - offY) / S];
}

// ---------- UI geometry ----------
const LEVER = { x: 0.2, y: 0.14 };
const COLS = 6;
const tokenX = (i: number): number => 1.99 + (i % COLS) * 0.128;
const tokenY = (i: number): number => (i < COLS ? 0.205 : 0.085);
const BELL = { x: 2.84, y: 0.085 };
const PLANET = { x: 2.84, y: 0.2 };
// the workshop can be moved: gravity of Earth, Moon, Mars, Jupiter (m/s²)
const PLANETS: [string, number, string, string][] = [
  ['earth', 9.81, '#3f7fb5', '#5d9b4c'],
  ['moon', 1.62, '#b9b6ae', '#8f8c85'],
  ['mars', 3.71, '#c9643a', '#9a4526'],
  ['jupiter', 24.79, '#d9b48a', '#b0784f'],
];
let planet = 0;
let userSlow = false;

// ---------- input ----------
interface Drag {
  part: Part;
  kind: 'move' | 'rotA' | 'rotB' | 'coil';
  dx: number;
  dy: number;
}
let drag: Drag | null = null;
let hover: Part | null = null;
let hoverEnd = 0;
let pointer: [number, number] = [0, 0];

function distSeg(px: number, py: number, x1: number, y1: number, x2: number, y2: number): [number, number] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)) : 0;
  return [Math.hypot(px - x1 - dx * t, py - y1 - dy * t), t];
}

let fat = 1; // fingers get a bigger grab radius than the mouse
function pick(x: number, y: number): { part: Part; end: number } | null {
  let best: { part: Part; end: number } | null = null;
  let bd = 0.09 * fat;
  for (const p of parts()) {
    if (isRamp(p)) {
      const e = rampEnds(p);
      const [d, t] = distSeg(x, y, e[0], e[1], e[2], e[3]);
      if (d < bd) {
        bd = d;
        best = { part: p, end: p.slot ? (t < 0.22 ? 1 : t > 0.78 ? 2 : 0) : 0 };
      }
    } else if (slides(p)) {
      const big = def().name === 'WATER'; // the whole reservoir is the handle
      if (Math.abs(x - p.x) < (big ? 0.24 : 0.13) && Math.abs(y - p.y) < (big ? 0.27 : 0.11)) return { part: p, end: 0 };
    } else {
      let cx = p.hx;
      let cy = p.hy;
      if (isFree(p) && p.slot) {
        cx = p.x;
        cy = p.y + (p.type === 'dominoes' ? 0.05 : p.type === 'pend' ? -0.1 : 0);
      } else if (p.slot) {
        const s = def().slots.find((q) => q.id === p.slot);
        if (s) {
          cx = s.x;
          cy = s.y;
        }
        // a block in the tank is grabbed where it floats
        const fb = p.type === 'float' ? sim.world.bodies.find((b) => b.tag === 'float') : undefined;
        if (fb) cy = fb.s + 0.1;
      }
      const d = Math.hypot(x - cx, y - cy) * 0.7;
      if (d < bd) {
        bd = d;
        best = { part: p, end: 0 };
      }
    }
  }
  return best;
}

function isRamp(p: Part): boolean {
  return p.type === 'ramp' || p.type === 'tramp' || p.type === 'mirror';
}
function isFree(p: Part): boolean {
  return p.type === 'ball' || p.type === 'dominoes' || p.type === 'pend';
}
function slides(p: Part): boolean {
  return p.type === 'coil' || p.type === 'fulcrum';
}
function near(x: number, y: number, o: { x: number; y: number }, r: number): boolean {
  return Math.hypot(x - o.x, y - o.y) < r;
}

canvas.addEventListener('pointerdown', (e) => {
  fx.initAudio();
  fat = e.pointerType === 'touch' ? 1.7 : 1;
  const [x, y] = toWorld(e);
  pointer = [x, y];
  if (near(x, y, LEVER, 0.15)) {
    if (mode === 'build') run();
    else reset();
    return;
  }
  if (near(x, y, BELL, 0.05)) {
    fx.setMuted(!fx.muted);
    return;
  }
  if (near(x, y, PLANET, 0.055)) {
    planet = (planet + 1) % PLANETS.length;
    setG(PLANETS[planet]![1]);
    fx.tone(300 + planet * 120, 0.25, 'sine', 0.15, 0, 500 + planet * 150);
    reset();
    ghosts = [];
    return;
  }
  for (let i = 0; i < LEVELS.length; i++) {
    if (near(x, y, { x: tokenX(i), y: tokenY(i) }, 0.066)) {
      fx.click(0.5, 1500);
      setLevel(i);
      return;
    }
  }
  if (sim.won && Math.abs(x - sim.boxX) < 0.22 && y < FLOOR + 0.4 && y > FLOOR) {
    fx.click(0.5, 1500);
    setLevel((levelIdx + 1) % LEVELS.length);
    return;
  }
  if (sim.toy && Math.hypot(x - sim.toy.x, y - sim.toy.y) < 0.08) {
    fx.tone(900 + Math.random() * 500, 0.14, 'sine', 0.15, 0, 1900);
    fx.spawn('spark', sim.toy.x, sim.toy.y + 0.05, 5, 0.4, '#ff8fb0', 0.008, 0.5, 1, 0.3);
    if (sim.toy.frozen) sim.toy.a = (Math.random() - 0.5) * 0.8;
    return;
  }
  if (mode === 'run') {
    // touching a part while running goes back to building
    if (pick(x, y)) reset();
    else return;
  }
  const hit = pick(x, y);
  if (!hit) return;
  const p = hit.part;
  lastPart = p;
  canvas!.setPointerCapture(e.pointerId);
  if (slides(p)) drag = { part: p, kind: 'coil', dx: x - p.x, dy: y - p.y };
  else if (isRamp(p)) {
    drag = { part: p, kind: hit.end === 1 ? 'rotA' : hit.end === 2 ? 'rotB' : 'move', dx: x - p.x, dy: y - p.y };
    if (!p.slot) {
      p.slot = 'free';
      p.a = p.type === 'tramp' ? 0 : p.type === 'mirror' ? -Math.PI / 4 : -0.5;
      drag.dx = 0;
      drag.dy = 0;
      p.x = x;
      p.y = y;
    }
  } else if (isFree(p)) {
    drag = { part: p, kind: 'move', dx: p.slot ? x - p.x : 0, dy: p.slot ? y - p.y : 0 };
    if (!p.slot) {
      p.slot = 'free';
      p.x = x;
      p.y = y;
    }
  } else {
    p.slot = null;
    p.x = x;
    p.y = y;
    drag = { part: p, kind: 'move', dx: 0, dy: 0 };
  }
  fx.click(0.3, 2500, 0.03);
  rebuild();
});

canvas.addEventListener('pointermove', (e) => {
  const [x, y] = toWorld(e);
  pointer = [x, y];
  if (!drag) {
    const h = mode === 'build' ? pick(x, y) : null;
    hover = h?.part ?? null;
    hoverEnd = h?.end ?? 0;
    const overUi = near(x, y, LEVER, 0.15) || LEVELS.some((_, i) => near(x, y, { x: tokenX(i), y: tokenY(i) }, 0.066)) || near(x, y, BELL, 0.05) || near(x, y, PLANET, 0.055);
    canvas!.style.cursor = overUi ? 'pointer' : hover ? (hoverEnd ? 'crosshair' : 'grab') : 'default';
    return;
  }
  const p = drag.part;
  if (drag.kind === 'coil') {
    const r = def().coilRange ?? [0, 2];
    if (p.type === 'fulcrum') p.x = Math.max(r[0], Math.min(r[1], x - drag.dx));
    else p.y = Math.max(r[0], Math.min(r[1], y - drag.dy));
  } else if (drag.kind === 'move') {
    p.x = Math.max(0.05, Math.min(VW - 0.05, x - drag.dx));
    p.y = Math.max(0.05, Math.min(VH - 0.05, y - drag.dy));
  } else {
    const e2 = rampEnds(p);
    const fxp = drag.kind === 'rotA' ? e2[2] : e2[0];
    const fyp = drag.kind === 'rotA' ? e2[3] : e2[1];
    let ang = Math.atan2(y - fyp, x - fxp);
    if (p.type === 'mirror') ang = Math.round(ang / (Math.PI / 36)) * (Math.PI / 36); // mirrors click in 5° steps
    p.a = drag.kind === 'rotA' ? ang + Math.PI : ang;
    p.x = fxp + (Math.cos(ang) * p.len) / 2;
    p.y = fyp + (Math.sin(ang) * p.len) / 2;
  }
  rebuild();
});

function drop(): void {
  if (!drag) return;
  const p = drag.part;
  if (isRamp(p) || isFree(p)) {
    if (p.y < FLOOR + 0.02) {
      p.slot = null;
      p.x = p.hx;
      p.y = p.hy;
      p.a = 0;
    }
  } else if (!slides(p)) {
    let best: string | null = null;
    let bd = 0.2;
    for (const s of def().slots) {
      if (!s.accepts.includes(p.type)) continue;
      if (parts().some((q) => q !== p && q.slot === s.id)) continue;
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < bd) {
        bd = d;
        best = s.id;
      }
    }
    p.slot = best;
    if (best) fx.click(0.6, 1800, 0.04);
  }
  drag = null;
  saveParts();
  rebuild();
}
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
canvas.addEventListener(
  'wheel',
  (e) => {
    const p = drag?.part ?? hover;
    if (p && isRamp(p) && p.slot && mode === 'build') {
      p.a += Math.sign(e.deltaY) * (p.type === 'mirror' ? Math.PI / 36 : 0.05);
      rebuild();
    }
    e.preventDefault();
  },
  { passive: false },
);
window.addEventListener('keydown', (e) => {
  fx.initAudio();
  if (e.key === ' ' || e.key === 'Enter') {
    if (mode === 'build') run();
    else reset();
    e.preventDefault();
  } else if (e.key === 'r' || e.key === 'Escape') reset();
  else if (/^[0-9]$/.test(e.key)) setLevel(Math.min(LEVELS.length - 1, e.key === '0' ? 9 : Number(e.key) - 1));
  else if (e.key === 'w') setLevel(LEVELS.length - 1);
  else if (e.key.startsWith('Arrow') || e.key === 'q' || e.key === 'e') {
    // fine adjustment of the part under the pointer, or the one touched last
    const p = hover ?? lastPart;
    if (!p || mode !== 'build' || !p.slot) return;
    const step = e.shiftKey ? 0.02 : 0.005;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowDown' ? -step : e.key === 'ArrowUp' ? step : 0;
    if (slides(p)) {
      const r = def().coilRange ?? [0, 2];
      if (p.type === 'fulcrum') p.x = Math.max(r[0], Math.min(r[1], p.x + dx));
      else p.y = Math.max(r[0], Math.min(r[1], p.y + dy));
    } else if (p.slot === 'free') {
      p.x = Math.max(0.05, Math.min(VW - 0.05, p.x + dx));
      p.y = Math.max(FLOOR + 0.03, Math.min(VH - 0.05, p.y + dy));
      if (isRamp(p) && (e.key === 'q' || e.key === 'e')) p.a += (e.key === 'q' ? 1 : -1) * (p.type === 'mirror' ? Math.PI / 36 : 0.02);
    } else return;
    e.preventDefault();
    saveParts();
    rebuild();
  }
  else if (e.key === 'm') fx.setMuted(!fx.muted);
  else if (e.key === 's') userSlow = !userSlow;
});

// ---------- drawing ----------
function drawBackground(c: Ctx): void {
  c.fillStyle = COL.wall;
  c.fillRect(0, FLOOR, VW, VH - FLOOR);
  c.fillStyle = 'rgba(120,96,60,0.16)';
  for (let x = 0.1; x < VW; x += 0.1) for (let y = FLOOR + 0.1; y < VH; y += 0.1) c.fillRect(x - 0.005, y - 0.005, 0.01, 0.01);
  // bench
  c.fillStyle = '#7a5a3a';
  c.fillRect(0, 0, VW, FLOOR);
  c.fillStyle = '#8c6843';
  c.fillRect(0, FLOOR - 0.035, VW, 0.035);
  line(c, [0, FLOOR, VW, FLOOR], INK, LW);
  c.fillStyle = 'rgba(42,32,25,0.12)';
  for (let i = 0; i < 9; i++) c.fillRect(0, 0.03 + i * 0.027 + Math.sin(i * 5) * 0.004, VW, 0.003);
  // name plate
  box(c, 0.08, 1.665, 0.5, 0.075, COL.brass, 0.012);
  disc(c, 0.105, 1.7025, 0.007, INK, 0);
  disc(c, 0.555, 1.7025, 0.007, INK, 0);
  text(c, def().name === 'WORKSHOP' ? '∞ · WORKSHOP' : `${levelIdx + 1} · ${def().name}`, 0.33, 1.7, 0.04, '#4a3613');
}

function drawUi(c: Ctx, time: number): void {
  // tray
  const tray = parts().filter((p) => !slides(p));
  if (tray.length) {
    box(c, 0.45, 0.045, 1.42, 0.2, '#5d442b', 0.02);
    box(c, 0.465, 0.06, 1.39, 0.17, '#6f5235', 0.014, LW * 0.5);
  }
  // empty slots
  if (mode === 'build') {
    for (const s of def().slots) {
      if (parts().some((p) => p.slot === s.id)) continue;
      const live = drag && s.accepts.includes(drag.part.type);
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.a);
      c.setLineDash([0.02, 0.016]);
      c.lineDashOffset = -time * 0.06;
      c.strokeStyle = live ? COL.red : 'rgba(42,32,25,0.55)';
      c.lineWidth = LW * (live ? 1.4 : 0.9);
      c.beginPath();
      c.roundRect(-0.11, -0.03, 0.22, 0.06, 0.02);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }
  // parts in the tray or in the hand
  for (const p of parts()) {
    if (slides(p)) continue;
    const held = drag?.part === p;
    if (p.slot && !(held && !isRamp(p) && !isFree(p))) continue;
    c.save();
    if (held) {
      c.translate(p.x, p.y);
      c.scale(1.08, 1.08);
    } else {
      const idx = parts().indexOf(p);
      const nudge = !done.has(levelIdx) && mode === 'build' ? 0.01 * Math.max(0, Math.sin(time * 2.5 - idx * 0.9)) ** 6 : 0;
      c.translate(p.hx, p.hy + (hover === p ? 0.012 : nudge));
    }
    drawPart(c, p.type, p.len);
    c.restore();
  }
  // handles of a placed ramp
  if (mode === 'build') {
    for (const p of parts()) {
      if (isRamp(p) && p.slot) {
        const strong = hover === p || drag?.part === p;
        c.globalAlpha = strong ? 1 : 0.4;
        const e = rampEnds(p);
        const pulse = 0.03 + 0.004 * Math.sin(time * 6);
        for (const [hx, hy, on] of [
          [e[0], e[1], strong && (drag ? drag.kind === 'rotA' : hoverEnd === 1)],
          [e[2], e[3], strong && (drag ? drag.kind === 'rotB' : hoverEnd === 2)],
        ] as [number, number, boolean][]) {
          c.beginPath();
          c.arc(hx, hy, pulse, 0, 7);
          c.strokeStyle = on ? COL.red : 'rgba(42,32,25,0.6)';
          c.lineWidth = LW * (on ? 1.2 : 0.7);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (p.type === 'coil' && def().name !== 'WATER') {
        const strong = hover === p || drag?.part === p;
        c.globalAlpha = strong ? 1 : 0.45 + 0.3 * Math.sin(time * 5);
        const r = def().coilRange ?? [0, 0];
        for (const s of [-1, 1]) {
          if ((s < 0 && p.y <= r[0] + 0.01) || (s > 0 && p.y >= r[1] - 0.01)) continue;
          c.beginPath();
          c.moveTo(p.x + 0.11, p.y + s * 0.08);
          c.lineTo(p.x + 0.09, p.y + s * 0.05);
          c.lineTo(p.x + 0.13, p.y + s * 0.05);
          c.fillStyle = COL.red;
          c.fill();
        }
        c.globalAlpha = 1;
      }
      if (p.type === 'fulcrum') {
        const strong = hover === p || drag?.part === p;
        c.globalAlpha = strong ? 1 : 0.45 + 0.3 * Math.sin(time * 5);
        const r = def().coilRange ?? [0, 0];
        for (const s of [-1, 1]) {
          if ((s < 0 && p.x <= r[0] + 0.01) || (s > 0 && p.x >= r[1] - 0.01)) continue;
          c.beginPath();
          c.moveTo(p.x + s * 0.13, p.y - 0.07);
          c.lineTo(p.x + s * 0.1, p.y - 0.05);
          c.lineTo(p.x + s * 0.1, p.y - 0.09);
          c.fillStyle = COL.red;
          c.fill();
        }
        c.globalAlpha = 1;
      }
    }
  }
  // start lever
  const target = mode === 'run' ? 1 : 0;
  leverAnim += (target - leverAnim) * 0.3;
  box(c, LEVER.x - 0.12, 0.035, 0.24, 0.11, COL.navy, 0.02);
  box(c, LEVER.x - 0.085, 0.105, 0.17, 0.03, '#152738', 0.014, LW * 0.5);
  const la = 0.75 - leverAnim * 1.5;
  const lx = LEVER.x + Math.sin(la) * 0.17;
  const ly = 0.11 + Math.cos(la) * 0.17;
  line(c, [LEVER.x, 0.11, lx, ly], INK, LW * 2.6);
  line(c, [LEVER.x, 0.11, lx, ly], COL.steel, LW * 1.4);
  const stalled = mode === 'run' && sim.stalled;
  if (stalled && !wasStalled) fx.tone(220, 0.35, 'triangle', 0.12, 0, 110);
  wasStalled = stalled;
  const idle = stalled ? 0.012 * Math.sin(time * 9) : mode === 'build' && !drag ? 0.004 * Math.sin(time * 4) : 0;
  if (stalled) {
    c.beginPath();
    c.arc(lx, ly, 0.07 + 0.008 * Math.sin(time * 9), 0.6 - time * 2, 5.2 - time * 2);
    c.strokeStyle = COL.mustard;
    c.lineWidth = LW * 1.6;
    c.lineCap = 'round';
    c.stroke();
  }
  disc(c, lx, ly, 0.042 + idle, mode === 'run' ? '#8f2c19' : COL.red);
  disc(c, lx - 0.012, ly + 0.014, 0.012, 'rgba(255,255,255,0.45)', 0);
  // play / rewind mark on the base
  c.fillStyle = COL.mustard;
  c.beginPath();
  if (mode === 'build') {
    c.moveTo(LEVER.x - 0.012, 0.053);
    c.lineTo(LEVER.x - 0.012, 0.089);
    c.lineTo(LEVER.x + 0.02, 0.071);
  } else {
    c.rect(LEVER.x - 0.016, 0.055, 0.032, 0.032);
  }
  c.fill();

  // level tokens
  for (let i = 0; i < LEVELS.length; i++) {
    const x = tokenX(i);
    const TOKEN_Y = tokenY(i);
    const cur = i === levelIdx;
    const next = sim.won && i === levelIdx + 1 && sim.t - sim.wonAt > 0.8 && def().name !== 'WORKSHOP';
    const r = 0.047 + (next ? 0.008 * Math.sin(time * 8) : 0);
    c.save();
    c.translate(x, TOKEN_Y);
    // when every numbered level is done the whole gear train keeps turning
    const allDone = done.size >= LEVELS.length - 1;
    c.rotate(cur && mode === 'run' ? time * 1.5 : allDone ? time * 0.5 * (i % 2 ? 1 : -1) : 0);
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const rr = k % 2 ? r * 1.16 : r * 0.98;
      c.lineTo(Math.cos(a - 0.1) * rr, Math.sin(a - 0.1) * rr);
      c.lineTo(Math.cos(a + 0.1) * rr, Math.sin(a + 0.1) * rr);
    }
    c.closePath();
    c.fillStyle = cur ? COL.mustard : done.has(i) ? COL.teal : '#a89a82';
    c.fill();
    c.lineWidth = LW;
    c.strokeStyle = INK;
    c.stroke();
    c.restore();
    disc(c, x, TOKEN_Y, r * 0.62, COL.paper, LW * 0.6);
    text(c, LEVELS[i]!.name === 'WORKSHOP' ? '∞' : String(i + 1), x, TOKEN_Y - 0.002, 0.044, INK);
    if (done.has(i)) {
      // the toy that was made here sits on the gear
      c.save();
      c.translate(x + 0.05, TOKEN_Y + 0.035);
      c.rotate(0.25 + 0.08 * Math.sin(time * 2 + i));
      drawToy(c, LEVELS[i]!.toy, 0.026);
      c.restore();
    }
    if (next) {
      // a ring that closes in on the gear to press next
      const k = (time * 1.2) % 1;
      c.beginPath();
      c.arc(x, TOKEN_Y, r * (1.25 + 0.5 * (1 - k)), 0, 7);
      c.strokeStyle = COL.red;
      c.globalAlpha = Math.min(1, k * 3);
      c.lineWidth = LW * 1.2;
      c.stroke();
      c.globalAlpha = 1;
    }
    if (next && i < COLS) {
      const by = TOKEN_Y + 0.1 + 0.012 * Math.sin(time * 8);
      c.beginPath();
      c.moveTo(x, by - 0.03);
      c.lineTo(x - 0.03, by + 0.01);
      c.lineTo(x + 0.03, by + 0.01);
      c.closePath();
      c.fillStyle = COL.red;
      c.fill();
      c.lineWidth = LW * 0.7;
      c.strokeStyle = INK;
      c.stroke();
    }
  }
  // bell
  disc(c, BELL.x, BELL.y, 0.04, '#5d442b');
  c.beginPath();
  c.moveTo(BELL.x - 0.02, BELL.y - 0.011);
  c.quadraticCurveTo(BELL.x - 0.018, BELL.y + 0.023, BELL.x, BELL.y + 0.023);
  c.quadraticCurveTo(BELL.x + 0.018, BELL.y + 0.023, BELL.x + 0.02, BELL.y - 0.011);
  c.closePath();
  c.fillStyle = fx.muted ? '#8a7a66' : COL.mustard;
  c.fill();
  disc(c, BELL.x, BELL.y - 0.018, 0.006, fx.muted ? '#8a7a66' : COL.mustard, 0);
  if (fx.muted) line(c, [BELL.x - 0.027, BELL.y - 0.027, BELL.x + 0.027, BELL.y + 0.027], COL.red, LW);
  // planet: which gravity the workshop feels
  const pl = PLANETS[planet]!;
  disc(c, PLANET.x, PLANET.y, 0.045, pl[2]);
  c.save();
  c.beginPath();
  c.arc(PLANET.x, PLANET.y, 0.045, 0, 7);
  c.clip();
  c.fillStyle = pl[3];
  if (pl[0] === 'jupiter') {
    c.fillRect(PLANET.x - 0.05, PLANET.y + 0.012, 0.1, 0.012);
    c.fillRect(PLANET.x - 0.05, PLANET.y - 0.022, 0.1, 0.01);
    c.beginPath();
    c.ellipse(PLANET.x + 0.012, PLANET.y - 0.008, 0.012, 0.007, 0, 0, 7);
    c.fill();
  } else {
    for (const [dx, dy, r] of [
      [-0.018, 0.015, 0.018],
      [0.02, -0.012, 0.014],
      [0.005, 0.03, 0.009],
    ] as [number, number, number][]) {
      c.beginPath();
      c.arc(PLANET.x + dx, PLANET.y + dy, r, 0, 7);
      c.fill();
    }
  }
  c.restore();
  text(c, 'g = ' + pl[1].toFixed(2), PLANET.x + 0.065, PLANET.y + 0.012, 0.03, '#e9d9b0', 'left');
  text(c, 'm/s²', PLANET.x + 0.065, PLANET.y - 0.022, 0.024, 'rgba(233,217,176,0.7)', 'left');

  // first-visit hint: a hand that drags the first loose part
  hintT += 1 / 60;
  const loose = parts().find((p) => !p.slot);
  if (mode === 'build' && !drag && loose && levelIdx === 0 && !done.has(0) && hintT > 2) {
    const k = (hintT * 0.5) % 1;
    const e = k < 0.7 ? k / 0.7 : 1;
    const tx = 0.9;
    const ty = 1.2;
    // where it could go
    c.save();
    c.translate(tx, ty);
    c.rotate(-0.5);
    c.setLineDash([0.02, 0.016]);
    c.strokeStyle = 'rgba(42,32,25,0.4)';
    c.lineWidth = LW * 0.8;
    c.beginPath();
    c.roundRect(-loose.len / 2, -0.014, loose.len, 0.028, 0.014);
    c.stroke();
    c.setLineDash([]);
    c.restore();
    const hx = loose.hx + (tx - loose.hx) * e * e * (3 - 2 * e);
    const hy = loose.hy + (ty - loose.hy) * e * e * (3 - 2 * e);
    c.globalAlpha = k < 0.85 ? 0.85 : (1 - k) / 0.15;
    disc(c, hx, hy, 0.03, 'rgba(255,255,255,0.7)', LW * 0.7);
    disc(c, hx, hy, 0.012, COL.red, 0);
    c.globalAlpha = 1;
  }
}

let lastT = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const time = now / 1000;
  fx.updateFx(dt);
  if (mode === 'run') {
    acc += dt * fx.timeScale * (userSlow ? 0.2 : 1);
    let n = 0;
    while (acc >= DT && n < 60) {
      sim.step();
      acc -= DT;
      n++;
    }
    if (n >= 60) acc = 0;
    if (sim.won) {
      if (!done.has(levelIdx)) {
        done.add(levelIdx);
        localStorage.setItem('gtf-a-done', JSON.stringify([...done]));
      }
      winFx += dt;
      if (winFx < 1.6 && Math.random() < 0.5 && sim.toy) {
        const colors = [COL.red, COL.teal, COL.mustard, COL.navy, '#fff'];
        fx.spawn('confetti', sim.toy.x + (Math.random() - 0.5) * 0.3, FLOOR + 0.3, 3, 1.6, colors[Math.floor(Math.random() * colors.length)]!, 0.012, 1.6, -2.5, 1.6);
      }
    }
  }
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#3a2c20';
  c.fillRect(0, 0, canvas!.width, canvas!.height);
  const sx = (Math.random() - 0.5) * fx.shake * S;
  const sy = (Math.random() - 0.5) * fx.shake * S;
  if (turned) c.setTransform(0, S, S, 0, offY + sy, offX + sx);
  else c.setTransform(S, 0, 0, -S, offX + sx, offY + VH * S + sy);
  c.save();
  c.beginPath();
  c.rect(0, 0, VW, VH);
  c.clip();
  drawBackground(c);
  for (const [str, x, y, size] of sim.scribbles) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.04);
    c.scale(0.001, -0.001);
    c.font = `italic 600 ${size * 1000}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`;
    c.fillStyle = 'rgba(84,70,52,0.62)';
    c.fillText(str, 0, 0);
    c.restore();
  }
  for (const e of sim.ents) e.draw?.(c);
  // ghost of the last attempt
  c.fillStyle = 'rgba(39,66,95,0.3)';
  for (const tr of ghosts) {
    for (let i = 0; i < tr.length; i += 4) {
      c.beginPath();
      c.arc(tr[i]!, tr[i + 1]!, 0.006, 0, 7);
      c.fill();
    }
  }
  for (const b of sim.world.bodies) b.draw?.(c);
  for (const e of sim.ents) e.front?.(c);
  fx.drawFx(c);
  drawUi(c, time);
  const slowK = Math.max(0, 1 - fx.timeScale);
  if (slowK > 0.02 && mode === 'run') {
    c.fillStyle = `rgba(30,22,16,${0.5 * slowK})`;
    c.fillRect(0, VH - 0.07 * slowK, VW, 0.07 * slowK);
    c.fillRect(0, 0, VW, 0.03 * slowK);
  }
  c.restore();
  requestAnimationFrame(frame);
}

reset();
requestAnimationFrame(frame);

// ---------- hooks for automated play-testing ----------
function fast(seconds: number): { won: boolean; t: number; probes: Record<string, number> } {
  rebuild();
  sim.quiet = true;
  mode = 'run';
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n && !(sim.won && sim.t - sim.wonAt > 0.2); i++) sim.step();
  return { won: sim.won, t: sim.t, probes: { ...sim.probes } };
}
function place(id: string, a: number | string, b?: number, ang?: number): void {
  const p = parts().find((q) => q.id === id);
  if (!p) throw new Error('no part ' + id);
  if (typeof a === 'string') p.slot = a === '' ? null : a;
  else if (p.type === 'coil') p.y = b ?? p.y;
  else if (p.type === 'fulcrum') p.x = a;
  else {
    p.slot = 'free';
    p.x = a;
    p.y = b ?? p.y;
    p.a = ang ?? 0;
  }
  rebuild();
}
function toScreen(x: number, y: number): [number, number] {
  const r = canvas!.getBoundingClientRect();
  if (turned) return [r.left + ((offY + y * S) / canvas!.width) * r.width, r.top + ((offX + x * S) / canvas!.height) * r.height];
  return [r.left + ((offX + x * S) / canvas!.width) * r.width, r.top + ((offY + (VH - y) * S) / canvas!.height) * r.height];
}
Object.assign(window, {
  __a: {
    get sim() {
      return sim;
    },
    get mode() {
      return mode;
    },
    get level() {
      return levelIdx;
    },
    parts,
    setLevel,
    run,
    reset,
    fast,
    place,
    toScreen,
    Sim,
    DT,
    physTests,
    tokenPos: (i: number) => [tokenX(i), tokenY(i)],
  },
});
