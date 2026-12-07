import { railSnap, STYLE, COL, DT, FLOOR, INK, LW, Sim, VH, VW, box, disc, drawToy, line, text, type Ctx, type Part } from './game';
import { solution, stageNames, gateOfPart, lastGate, machineWidth, spawns, stageCount, stageOfPart, stageX } from './machine';
import './stages';
const MW = machineWidth();
const SPAWNS = spawns();
const STAGE_X = stageX();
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
// settings that stand in the machine from the start (a wiper, a spring's seat, a water mark): they never leave their place for the tray
const HOME = new Map<Part, { slot: string; x: number; y: number }>();
for (const ps of partsOf) for (const p of ps) if (p.slot && p.slot !== 'free') HOME.set(p, { slot: p.slot, x: p.x, y: p.y });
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
// a save from before this rule may hold such a setting in the tray: it goes back to where it stood
for (const [p, h] of HOME) if (p.slot !== h.slot) Object.assign(p, h);
function saveParts(): void {
  localStorage.setItem('gtf-a-parts', JSON.stringify(partsOf));
}
const done = new Set<number>(JSON.parse(localStorage.getItem('gtf-a-done') ?? '[]') as number[]);
let mode: 'build' | 'run' = 'build';
let sim = new Sim();
let acc = 0;
let leverAnim = 0;
let winFx = 0;
let ranFrom = 0; // the gate the current run began at
let hintT = 0;
let hinted = !!localStorage.getItem('gtf-a-hinted'); // the player has placed a part: no more ghost hand
let lastPart: Part | null = null;
let wasStalled = false;
let ghosts: number[][] = [];
let spawnAt = 0; // the one machine: the gate the ball restarts from
let gateStates: Record<number, number[]> = {};
try {
  gateStates = JSON.parse(localStorage.getItem('gtf-a-gs') ?? '{}') as Record<number, number[]>;
} catch {
  // no saved gates
}

// ---------- the long machine: every stage side by side, each one's end starts the next ----------
const ONE = !new URLSearchParams(location.search).has('level'); // the one machine, one world, one ball
const CHAIN: boolean = false; // (the earlier version: rooms joined by cables; kept for reference, not reachable)
const SECX = STAGE_X.map((x) => Math.max(0, Math.min(MW - VW, x - VW / 2))); // camera positions of the cogs, one per stage
/** where the camera stands while building: at the ball, or, once the ball lies in the lever's cup, at the stage the chain has got to */
function buildCam(): number {
  const f = Math.min(unlocked, STAGE_X.length - 1);
  return spawnAt >= lastGate() && f > lastGate() ? clamp(STAGE_X[f]! - VW / 2, 0, CAM_MAX) : clamp(SPAWNS[spawnAt]![0] - 1.0, 0, CAM_MAX);
}
let follow = true;
let zoomOut = false;
const ZOOM = { x: 2.62, y: 0.085 };
const REPLAY = { x: 2.4, y: 0.085 }; // always there: the ball goes back to the very start and the whole machine runs again; placed parts and progress stay
const ZROW = (VH - FLOOR) / 2; // overview: two rows of this height
const ZK = Math.min(ZROW / 1.5, VW / (MW / 2));
const ZX0 = (VW - (MW / 2) * ZK) / 2;
// the tray holds only the pieces of the stage in view; a stage's pieces arrive when the chain first reaches it
let unlocked = Math.max(0, Number(localStorage.getItem('gtf-a-unl') ?? 0) || 0);
let arrived = Math.max(0, Number(localStorage.getItem('gtf-a-arr') ?? 0) || 0);
const dropT = new Map<Part, number>(); // seconds since a new piece began to fall into the tray
const TRAY_W: Partial<Record<Part['type'], number>> = { plate: 0.19, bar: 0.22, bulb: 0.2, strip: 0.15, stripR: 0.15, spring: 0.14, weight: 0.13, res: 0.22, wedge: 0.12, ecap: 0.12, gram: 0.11, piston: 0.14, wiper: 0.1, screw: 0.1, gears: 0.16, bob: 0.13, horn: 0.2, float: 0.14, mirror: 0.22 };
function layoutTray(dt: number): void {
  const centre = camX + VW / 2;
  let view = 0;
  STAGE_X.forEach((sx, k) => {
    if (Math.abs(sx - centre) < Math.abs(STAGE_X[view]! - centre)) view = k;
  });
  const onScreen = (k: number): boolean => STAGE_X[k]! > camX + 0.1 && STAGE_X[k]! < camX + VW - 0.1;
  const shown = parts().filter((p) => {
    const st = stageOfPart(p);
    return (!p.slot || drag?.part === p) && st <= unlocked && (st === view || ((st === unlocked || st > lastGate()) && onScreen(st))); // past the lever the stages stand close: all that are in sight show their spare parts
  });
  const width = (p: Part): number => (isRamp(p) ? p.len : (TRAY_W[p.type] ?? 0.2)) + 0.03;
  const total = shown.reduce((a, p) => a + width(p), 0);
  const squeeze = Math.min(1, 1.38 / Math.max(0.01, total)); // many spare parts stand closer together
  traySq = squeeze;
  let x = camX + 1.16 - (total * squeeze) / 2;
  for (const p of parts()) {
    if (!shown.includes(p)) {
      p.hx = -9;
      p.hy = -9;
      if (!p.slot) {
        p.x = p.hx;
        p.y = p.hy;
      }
      continue;
    }
    p.hx = x + (width(p) * squeeze) / 2;
    x += width(p) * squeeze;
    p.hy = 0.15;
    if (stageOfPart(p) > arrived && mode === 'build' && intro <= 0 && !dropT.has(p)) dropT.set(p, 0);
    const t = dropT.get(p);
    if (t !== undefined) {
      // a new piece falls into the tray
      const k = Math.min(1, t / 0.45);
      p.hy = 0.15 + 0.5 * (1 - k * k);
      dropT.set(p, t + dt);
      if (t < 0.45 && t + dt >= 0.45) fx.click(0.5, 500 + 60 * stageOfPart(p), 0.05);
      if (t > 0.5) {
        dropT.delete(p);
        if (![...dropT.keys()].some((q) => stageOfPart(q) === stageOfPart(p))) {
          arrived = Math.max(arrived, stageOfPart(p));
          localStorage.setItem('gtf-a-arr', String(arrived));
        }
      }
    }
    if (!p.slot && drag?.part !== p) {
      p.x = p.hx;
      p.y = p.hy;
    }
  }
}
const NST = 9; // stages of the machine: the first nine levels
const NT = ONE ? stageCount() : CHAIN ? NST : LEVELS.length; // cogs on the bench
const CAM_MAX = ONE ? MW - VW : (NST - 1) * VW;
const sims: Sim[] = [];
let cp = 0; // checkpoint: stages before it are solved
let active = 0; // the stage that is running
let camX = 0;
let camTo = 0;
let pan: { x0: number; cam0: number } | null = null;
let ghostStage = 0;
let intro = 0; // 1 → 0 while the opening pan runs
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
function saveCp(): void {
  localStorage.setItem('gtf-a-cp', String(cp));
}
function focus(i: number): void {
  levelIdx = clamp(i, 0, NST - 1);
  sim = sims[levelIdx]!;
  fx.setOrigin(levelIdx * VW);
}
function buildStage(i: number): void {
  levelIdx = i;
  rebuild();
}
function stageAt(hudX: number): number {
  return clamp(Math.floor((hudX + camX) / VW), 0, NST - 1);
}
/** run a solved stage to its end without sound, so it stands there done */
function solveQuiet(i: number): boolean {
  buildStage(i);
  sim.quiet = true;
  let at = -1;
  for (let n = 0; n < 40 / DT; n++) {
    sim.step();
    if (sim.won || sim.handoff) {
      if (at < 0) at = sim.t;
      if (sim.t - at > 0.6) break;
    } else if (sim.stalled) break;
  }
  return sim.won || sim.handoff;
}
function chainInit(): void {
  cp = clamp(Number(localStorage.getItem('gtf-a-cp') ?? 0) || 0, 0, NST);
  for (let i = 0; i < NST; i++) {
    if (i < cp && !solveQuiet(i)) cp = i;
    if (i >= cp) buildStage(i);
  }
  fx.resetFx();
  focus(Math.min(cp, NST - 1));
  camX = camTo = levelIdx * VW;
  if (cp === 0 && !localStorage.getItem('gtf-a-seen')) {
    intro = 1;
    camX = CAM_MAX;
  }
}
/** everything back to the start (new gravity, or a replay of the whole machine) */
function chainRestart(): void {
  const keep = levelIdx;
  cp = 0;
  saveCp();
  mode = 'build';
  acc = 0;
  winFx = 0;
  fx.resetFx();
  for (let j = NST - 1; j >= 0; j--) buildStage(j);
  focus(keep);
}

function def() {
  return LEVELS[levelIdx]!;
}
function parts(): Part[] {
  return partsOf[levelIdx]!;
}
function saveGate(): void {
  localStorage.setItem('gtf-a-gate', String(spawnAt));
}
function rebuild(): void {
  sim = new Sim(def().width ?? VW, spawnAt);
  sim.spawnState = gateStates[spawnAt] ?? null;
  if (CHAIN) {
    sim.chain = { first: levelIdx === 0, last: levelIdx === NST - 1 };
    sims[levelIdx] = sim;
    fx.setOrigin(levelIdx * VW);
  }
  def().build(sim, parts());
  if (CHAIN && def().latch) sim.latch = def().latch ?? null;
  for (const b of sim.world.bodies) b.sync();
}
function reset(): void {
  if (CHAIN) {
    if (mode === 'run' && sim.t > 0.3 && !sim.handoff && !sim.won) {
      ghosts = sim.trails;
      ghostStage = levelIdx;
    }
    mode = 'build';
    acc = 0;
    winFx = 0;
    fx.resetFx();
    // back to the checkpoint: only the stage that broke is set up again
    if (cp < NST) buildStage(cp);
    focus(Math.min(cp, NST - 1));
    camTo = levelIdx * VW;
    return;
  }
  if (mode === 'run' && sim.t > 0.3) ghosts = sim.trails;
  if (ONE && mode === 'run') {
    // the ball goes back to the last gate it passed; after a win, to the very start
    spawnAt = sim.won ? 0 : Math.max(spawnAt, sim.probes['gate'] ?? 0);
    Object.assign(gateStates, sim.gateStates);
    localStorage.setItem('gtf-a-gs', JSON.stringify(gateStates));
    saveGate();
    camTo = buildCam();
  }
  mode = 'build';
  acc = 0;
  winFx = 0;
  fx.resetFx();
  rebuild();
}
function replayAll(): void {
  mode = 'build';
  acc = 0;
  winFx = 0;
  fx.resetFx();
  ghosts = [];
  spawnAt = 0;
  gateStates = {};
  localStorage.setItem('gtf-a-gs', JSON.stringify(gateStates));
  saveGate();
  camX = camTo = 0;
  run();
}
function run(): void {
  if (mode === 'run') return;
  if (CHAIN) {
    if (cp >= NST) cp = 0; // all done: play the whole machine again
    saveCp();
    for (let j = NST - 1; j >= cp; j--) buildStage(j);
    active = cp;
    focus(active);
    camTo = active * VW;
  } else rebuild();
  ranFrom = spawnAt;
  follow = true;
  zoomOut = false;
  mode = 'run';
  acc = 0;
  fx.click(0.9, 300, 0.12);
  fx.tone(140, 0.15, 'square', 0.1);
}
function setLevel(i: number): void {
  if (ONE) {
    camTo = SECX[clamp(i, 0, SECX.length - 1)]!;
    follow = false;
    zoomOut = false;
    return;
  }
  if (CHAIN) {
    // the cogs only move the camera along the machine
    const k = clamp(i, 0, NST - 1);
    camTo = k * VW;
    if (mode === 'build') focus(k);
    return;
  }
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
const tokenX = (i: number): number => (ONE ? 1.975 + i * Math.min(0.128, 1.17 / Math.max(1, NT - 1)) : 1.99 + (i % COLS) * 0.128);
const tokenY = (i: number): number => (ONE ? 0.19 : i < COLS ? 0.205 : 0.085);
const TOKEN_R = ONE ? 0.045 : 0.066;
STYLE.candy = ONE;
let everWon = !!localStorage.getItem('gtf-a-won');
const BELL = { x: 2.84, y: 0.085 };
const ARROW_X = 0.075;
const ARROW_Y = 0.95;
const PLANET_ON: boolean = false; // cut: gravity is not a part of this machine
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
          cx = s.rail ? p.x : s.x;
          cy = s.rail ? p.y : s.y;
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
let railOf: string | null = null; // while a part is dragged along a rail: the rail's slot
function slides(p: Part): boolean {
  return p.type === 'coil' || p.type === 'fulcrum';
}
function near(x: number, y: number, o: { x: number; y: number }, r: number): boolean {
  return Math.hypot(x - o.x, y - o.y) < r;
}

canvas.addEventListener('pointerdown', (e) => {
  fx.initAudio();
  fat = e.pointerType === 'touch' ? 1.7 : 1;
  hintT = 0;
  if (CHAIN || ONE) {
    localStorage.setItem('gtf-a-seen', '1');
    if (intro > 0) {
      intro = 0;
      camX = camTo;
    }
  }
  let [x, y] = toWorld(e);
  const hudX = x;
  const startPan = (): void => {
    pan = { x0: hudX, cam0: camX };
    canvas!.setPointerCapture(e.pointerId);
    canvas!.style.cursor = 'grabbing';
  };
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
  if (PLANET_ON && near(x, y, PLANET, 0.055)) {
    planet = (planet + 1) % PLANETS.length;
    setG(PLANETS[planet]![1]);
    fx.tone(300 + planet * 120, 0.25, 'sine', 0.15, 0, 500 + planet * 150);
    if (CHAIN) chainRestart();
    else {
      spawnAt = 0;
      reset();
      spawnAt = 0;
      gateStates = {};
      saveGate();
      rebuild();
    }
    ghosts = [];
    return;
  }
  for (let i = 0; i < NT; i++) {
    if (near(x, y, { x: tokenX(i), y: tokenY(i) }, TOKEN_R)) {
      fx.click(0.5, 1500);
      setLevel(i);
      return;
    }
  }
  if (CHAIN) {
    // arrows on the wall: along the machine, one stage at a time
    for (const d of [-1, 1]) {
      if (near(x, y, { x: d < 0 ? ARROW_X : VW - ARROW_X, y: ARROW_Y }, 0.09) && (d < 0 ? camTo > 0.01 : camTo < CAM_MAX - 0.01)) {
        fx.click(0.4, 1800);
        setLevel((d < 0 ? Math.ceil(camTo / VW - 0.01) : Math.floor(camTo / VW + 0.01)) + d);
        return;
      }
    }
  }
  if (ONE) {
    if (near(x, y, REPLAY, 0.05)) {
      replayAll();
      return;
    }
    if (near(x, y, ZOOM, 0.05)) {
      zoomOut = !zoomOut;
      fx.click(0.4, 1600);
      return;
    }
    if (zoomOut) {
      // a touch on the overview goes there
      zoomOut = false;
      camX = camTo = clamp((hudX - ZX0) / ZK + (y < FLOOR + ZROW ? MW / 2 : 0) - VW / 2, 0, CAM_MAX);
      follow = false;
      return;
    }
    x = hudX + camX;
    pointer = [x, y];
  }
  if (CHAIN) {
    const st = stageAt(hudX);
    if (mode === 'build') focus(st);
    else if (st !== active) {
      startPan();
      return;
    }
    x = hudX + camX - levelIdx * VW;
    pointer = [x, y];
  }
  if (!CHAIN && !ONE && sim.won && Math.abs(x - sim.boxX) < 0.22 && y < FLOOR + 0.4 && y > FLOOR) {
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
    // the view glides back to the stage, so this press only stops the run: a drag begun now would slide under the pointer
    if (pick(x, y)) reset();
    else if (CHAIN || ONE) startPan();
    return;
  }
  const hit = pick(x, y);
  if (!hit) {
    if (CHAIN || ONE) startPan();
    return;
  }
  const p = hit.part;
  lastPart = p;
  if (ONE && gateOfPart(p) < spawnAt) {
    // a part behind the ball is touched: the ball has to come through there again
    spawnAt = gateOfPart(p);
    saveGate();
  }
  if (CHAIN && levelIdx < cp) {
    // a solved stage is touched: the machine has to prove itself again from here
    cp = levelIdx;
    saveCp();
  }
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
    const onRail = !!def().slots.find((q) => q.id === p.slot)?.rail;
    drag = { part: p, kind: 'move', dx: onRail ? x - p.x : 0, dy: onRail ? y - p.y : 0 }; // a part on a rail is slid from where it stands
    if (!HOME.has(p)) p.slot = null;
    if (!onRail) {
      p.x = x;
      p.y = y;
    }
  }
  fx.click(0.3, 2500, 0.03);
  rebuild();
});

canvas.addEventListener('pointermove', (e) => {
  let [x, y] = toWorld(e);
  const hudX = x;
  if (pan) {
    camX = camTo = clamp(pan.cam0 - (hudX - pan.x0), 0, CAM_MAX);
    follow = false;
    return;
  }
  if (ONE) x = hudX + camX;
  if (CHAIN) {
    if (!drag && mode === 'build') focus(stageAt(hudX));
    x = hudX + camX - levelIdx * VW;
  }
  pointer = [x, y];
  if (!drag) {
    const h = mode === 'build' ? pick(x, y) : null;
    hover = h?.part ?? null;
    hoverEnd = h?.end ?? 0;
    const overUi = near(hudX, y, LEVER, 0.15) || LEVELS.some((_, i) => i < NT && near(hudX, y, { x: tokenX(i), y: tokenY(i) }, TOKEN_R)) || near(hudX, y, BELL, 0.05) || (ONE && near(hudX, y, REPLAY, 0.05)) || (ONE && near(hudX, y, ZOOM, 0.05)) || (PLANET_ON && near(hudX, y, PLANET, 0.055));
    canvas!.style.cursor = overUi ? 'pointer' : hover ? (hoverEnd ? 'crosshair' : 'grab') : CHAIN && y > FLOOR ? 'ew-resize' : 'default';
    return;
  }
  const p = drag.part;
  if (drag.kind === 'coil') {
    const r = def().coilRange ?? [0, 2];
    if (p.type === 'fulcrum') p.x = Math.max(r[0], Math.min(r[1], x - drag.dx));
    else p.y = Math.max(r[0], Math.min(r[1], y - drag.dy));
  } else if (drag.kind === 'move' && HOME.has(p) && def().slots.find((s) => s.id === HOME.get(p)!.slot)?.rail) {
    // a setting that stands in the machine only ever runs along its own rail, however far the pointer strays
    const hs = def().slots.find((s) => s.id === HOME.get(p)!.slot)!;
    const q = railSnap(hs, x - drag.dx, y - drag.dy);
    p.x = q.x;
    p.y = q.y;
    p.slot = hs.id;
  } else if (drag.kind === 'move') {
    p.x = Math.max(0.05, Math.min((def().width ?? VW) - 0.05, x - drag.dx));
    p.y = Math.max(0.05, Math.min(VH - 0.05, y - drag.dy));
    if (railOf) p.slot = null;
    railOf = null;
    for (const s of def().slots) {
      // near its rail the part runs along it, and the machine is set up with it there: the scale can be read while sliding
      if (!s.rail || !s.accepts.includes(p.type) || parts().some((q) => q !== p && q.slot === s.id)) continue;
      const q = railSnap(s, p.x, p.y);
      if (q.d < 0.12 * fat) {
        p.x = q.x;
        p.y = q.y;
        railOf = s.id;
        p.slot = s.id;
      }
    }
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
  if (pan) canvas!.style.cursor = 'default';
  pan = null;
  if (!drag) return;
  const p = drag.part;
  if (isRamp(p) || isFree(p)) {
    if (p.y < FLOOR + 0.02) {
      p.slot = null;
      p.x = p.hx;
      p.y = p.hy;
      p.a = 0;
    }
  } else if (!slides(p) && !(HOME.has(p) && p.slot === HOME.get(p)!.slot)) {
    let best: string | null = null;
    let bd = 0.2;
    let bx = 0;
    let by = 0;
    for (const s of def().slots) {
      if (!s.accepts.includes(p.type)) continue;
      if (parts().some((q) => q !== p && q.slot === s.id)) continue;
      const q = railSnap(s, p.x, p.y);
      if (q.d < bd) {
        bd = q.d;
        best = s.id;
        bx = q.x;
        by = q.y;
      }
    }
    p.slot = best;
    if (best && def().slots.find((s) => s.id === best)?.rail) {
      p.x = bx;
      p.y = by;
    }
    railOf = null;
    if (best) fx.click(0.6, 1800, 0.04);
  }
  if (p.slot && !slides(p) && !hinted) {
    hinted = true;
    localStorage.setItem('gtf-a-hinted', '1');
  }
  drag = null;
  railOf = null;
  saveParts();
  rebuild();
}
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
canvas.addEventListener(
  'wheel',
  (e) => {
    if ((CHAIN || ONE) && !drag && !(hover && isRamp(hover) && hover.slot && mode === 'build')) {
      camTo = clamp(camTo + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.004, 0, CAM_MAX);
      e.preventDefault();
      return;
    }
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
  else if (e.key === 'w') setLevel(LEVELS.findIndex((l) => l.name === 'WORKSHOP'));
  else if (e.key.startsWith('Arrow') || e.key === 'q' || e.key === 'e') {
    // fine adjustment of the part under the pointer, or the one touched last
    if (ONE && !hover && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      camTo = clamp(camTo + (e.key === 'ArrowLeft' ? -0.8 : 0.8), 0, CAM_MAX);
      follow = false;
      return;
    }
    if (CHAIN && !hover && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      setLevel(Math.round(camTo / VW) + (e.key === 'ArrowLeft' ? -1 : 1));
      return;
    }
    const p = hover ?? lastPart;
    if (!p || mode !== 'build' || !p.slot || !parts().includes(p)) return;
    if (CHAIN && levelIdx < cp) {
      cp = levelIdx;
      saveCp();
    }
    const step = e.shiftKey ? 0.02 : 0.005;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowDown' ? -step : e.key === 'ArrowUp' ? step : 0;
    if (slides(p)) {
      const r = def().coilRange ?? [0, 2];
      if (p.type === 'fulcrum') p.x = Math.max(r[0], Math.min(r[1], p.x + dx));
      else p.y = Math.max(r[0], Math.min(r[1], p.y + dy));
    } else if (p.slot === 'free') {
      p.x = Math.max(0.05, Math.min((def().width ?? VW) - 0.05, p.x + dx));
      p.y = Math.max(FLOOR + 0.03, Math.min(VH - 0.05, p.y + dy));
      if (isRamp(p) && (e.key === 'q' || e.key === 'e')) p.a += (e.key === 'q' ? 1 : -1) * (p.type === 'mirror' ? Math.PI / 36 : 0.02);
    } else return;
    e.preventDefault();
    saveParts();
    rebuild();
  }
  else if (e.key === 'm') fx.setMuted(!fx.muted);
  else if (e.key === 'z' && ONE) zoomOut = !zoomOut;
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
  if (ONE) return; // the machine has its own signs along the wall
  // name plate
  box(c, 0.08, 1.665, 0.5, 0.075, COL.brass, 0.012);
  disc(c, 0.105, 1.7025, 0.007, INK, 0);
  disc(c, 0.555, 1.7025, 0.007, INK, 0);
  text(c, def().name === 'WORKSHOP' ? '∞ · WORKSHOP' : `${levelIdx + 1} · ${def().name}`, 0.33, 1.7, 0.04, '#4a3613');
}

function drawTray(c: Ctx, time: number): void {
  // tray
  const tray = parts().filter((p) => !slides(p));
  const tx = ONE ? camX : 0;
  if (tray.length) {
    box(c, tx + 0.45, 0.045, 1.42, 0.2, '#5d442b', 0.02);
    box(c, tx + 0.465, 0.06, 1.39, 0.17, '#6f5235', 0.014, LW * 0.5);
  }
  // empty slots
  if (mode === 'build') {
    for (const s of def().slots) {
      if (parts().some((p) => p.slot === s.id)) {
        const q = s.rail ? parts().find((p) => p.slot === s.id) : undefined;
        if (s.rail && q && drag?.part !== q) {
          // a part on its rail can be slid: a small arrowhead on either side of it says so
          const L = Math.hypot(s.rail[0], s.rail[1]);
          const ux = s.rail[0] / L;
          const uy = s.rail[1] / L;
          const off = q.type === 'bob' ? 0.05 : q.type === 'horn' ? 0.09 : 0.04;
          c.fillStyle = hover === q ? 'rgba(196,60,40,0.95)' : 'rgba(196,60,40,0.6)';
          for (const d of [-1, 1]) {
            const ax = q.x + ux * d * off;
            const ay = q.y + uy * d * off;
            c.beginPath();
            c.moveTo(ax + ux * d * 0.02, ay + uy * d * 0.02);
            c.lineTo(ax - uy * 0.011, ay + ux * 0.011);
            c.lineTo(ax + uy * 0.011, ay - ux * 0.011);
            c.closePath();
            c.fill();
          }
        }
        continue;
      }
      const live = drag && s.accepts.includes(drag.part.type);
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.rail ? Math.atan2(s.rail[1], s.rail[0]) : s.a);
      c.setLineDash([0.02, 0.016]);
      c.strokeStyle = live ? COL.red : 'rgba(42,32,25,0.55)';
      c.lineWidth = LW * (live ? 1.4 : 0.9);
      c.beginPath();
      if (s.rail) c.roundRect(-0.03, -0.03, Math.hypot(s.rail[0], s.rail[1]) + 0.06, 0.06, 0.03);
      else c.roundRect(-0.11, -0.03, 0.22, 0.06, 0.02);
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
    if (held && railOf) continue; // on its rail the machine draws it in place
    c.save();
    if (held) {
      c.translate(p.x, p.y);
      c.scale(1.08, 1.08);
    } else {
      const idx = parts().indexOf(p);
      const nudge = 0;
      c.translate(p.hx, p.hy + (hover === p ? 0.012 : nudge));
      if (ONE && traySq < 1) c.scale(Math.max(0.72, traySq), Math.max(0.72, traySq)); // a full tray: the spare parts are drawn a little smaller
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
        const pulse = 0.03;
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
}

function drawHud(c: Ctx, time: number): void {
  if (CHAIN || ONE) {
    // the lever and the cogs stand on their own boards, the trays of the stages slide by behind them
    for (const [bx, bw] of [
      [-0.02, 0.43],
      [1.9, 1.32],
    ] as [number, number][]) {
      c.fillStyle = '#7a5a3a';
      c.fillRect(bx, 0, bw, FLOOR - 0.036);
      c.fillStyle = 'rgba(42,32,25,0.12)';
      for (let i = 0; i < 9; i++) c.fillRect(bx, 0.03 + i * 0.027 + Math.sin(i * 5) * 0.004, bw, 0.003);
      line(c, [bx, 0, bx, FLOOR - 0.036, bx + bw, FLOOR - 0.036, bx + bw, 0], 'rgba(42,32,25,0.5)', LW * 0.6);
    }
    for (const d of CHAIN ? [-1, 1] : []) {
      if (d < 0 ? camTo <= 0.01 : camTo >= CAM_MAX - 0.01) continue;
      const ax = (d < 0 ? ARROW_X : VW - ARROW_X) + d * 0.008 * Math.sin(time * 4);
      disc(c, ax, ARROW_Y, 0.05, 'rgba(58,44,32,0.55)', 0);
      c.beginPath();
      c.moveTo(ax + d * 0.026, ARROW_Y);
      c.lineTo(ax - d * 0.014, ARROW_Y + 0.028);
      c.lineTo(ax - d * 0.014, ARROW_Y - 0.028);
      c.closePath();
      c.fillStyle = '#f1e6cf';
      c.fill();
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
  for (let i = 0; i < NT; i++) {
    const x = tokenX(i);
    const TOKEN_Y = tokenY(i);
    const cur = ONE ? i === SECX.reduce((b, sx, k) => (Math.abs(sx - camX) < Math.abs(SECX[b]! - camX) ? k : b), 0) : i === (CHAIN ? Math.round(camX / VW) : levelIdx);
    const isDone = ONE ? sim.won || i < Math.max(spawnAt, mode === 'run' ? (sim.probes['gate'] ?? 0) : 0) : CHAIN ? i < cp : done.has(i);
    if (ONE) {
      // a row of brass stars, one for each stage: gold when the chain has passed it
      const lit = everWon || sim.won || i < unlocked;
      if (cur) box(c, x - 0.036, 0.118, 0.072, 0.012, COL.mustard, 0.006, LW * 0.6);
      c.save();
      c.translate(x, 0.185);
      c.rotate(lit ? 0.08 * Math.sin(time * 1.3 + i) : 0);
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 ? 0.018 : 0.042;
        c.lineTo(Math.sin((k * Math.PI) / 5) * rr, Math.cos((k * Math.PI) / 5) * rr);
      }
      c.closePath();
      c.fillStyle = lit ? '#ffd35a' : '#8a7458';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = LW * 0.7;
      c.stroke();
      c.restore();
      if (i === (mode === 'run' ? (sim.probes['stage'] ?? 0) : -1) && !sim.won) disc(c, x, 0.105, 0.006, COL.red, 0);
      continue;
    }
    const next = !CHAIN && !ONE && sim.won && i === levelIdx + 1 && sim.t - sim.wonAt > 0.8 && def().name !== 'WORKSHOP';
    const r = 0.047 + (next ? 0.008 * Math.sin(time * 8) : 0);
    c.save();
    c.translate(x, TOKEN_Y);
    // when every numbered level is done the whole gear train keeps turning
    const allDone = ONE ? sim.won : CHAIN ? cp >= NST : done.size >= LEVELS.length - 1;
    c.rotate((CHAIN ? i === active : cur) && mode === 'run' ? time * 1.5 : allDone ? time * 0.5 * (i % 2 ? 1 : -1) : 0);
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const rr = k % 2 ? r * 1.16 : r * 0.98;
      c.lineTo(Math.cos(a - 0.1) * rr, Math.sin(a - 0.1) * rr);
      c.lineTo(Math.cos(a + 0.1) * rr, Math.sin(a + 0.1) * rr);
    }
    c.closePath();
    c.fillStyle = cur ? COL.mustard : isDone ? COL.teal : '#a89a82';
    c.fill();
    c.lineWidth = LW;
    c.strokeStyle = INK;
    c.stroke();
    c.restore();
    disc(c, x, TOKEN_Y, r * 0.62, COL.paper, LW * 0.6);
    text(c, LEVELS[i]!.name === 'WORKSHOP' ? '∞' : String(i + 1), x, TOKEN_Y - 0.002, 0.044, INK);
    if ((CHAIN || ONE) && isDone && cur) disc(c, x + 0.045, TOKEN_Y + 0.04, 0.014, COL.teal, LW * 0.6);
    if (!CHAIN && !ONE && done.has(i)) {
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
  if (ONE) {
    // replay from the very start: an arrow turning back on itself
    disc(c, REPLAY.x, REPLAY.y, 0.04, '#5d442b');
    c.beginPath();
    c.arc(REPLAY.x, REPLAY.y, 0.019, -0.3, Math.PI * 1.45);
    c.strokeStyle = COL.mustard;
    c.lineWidth = LW * 1.1;
    c.lineCap = 'round';
    c.stroke();
    c.beginPath();
    c.moveTo(REPLAY.x + 0.009, REPLAY.y - 0.003);
    c.lineTo(REPLAY.x + 0.03, REPLAY.y - 0.002);
    c.lineTo(REPLAY.x + 0.02, REPLAY.y - 0.022);
    c.closePath();
    c.fillStyle = COL.mustard;
    c.fill();
  }
  if (ONE) {
    // overview: the whole machine at once
    disc(c, ZOOM.x, ZOOM.y, 0.04, '#5d442b');
    box(c, ZOOM.x - 0.024, ZOOM.y - 0.012, 0.048, 0.024, zoomOut ? COL.mustard : 'rgba(0,0,0,0)', 0.004, LW * 0.7);
    if (!zoomOut) box(c, ZOOM.x - 0.008, ZOOM.y - 0.012, 0.02, 0.024, COL.mustard, 0.002, LW * 0.5);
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
  if (!PLANET_ON) return;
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
}

/** where the ghost hand takes each part of the machine (a solution that works) */
const HINT_TO: Record<string, [number, number, number]> = { ramp: [0.72, 1.44, -0.28], tramp: [2.25, 0.45, 0] };
let traySq = 1;
let hintOn = false; // the arrow is on the screen (for the tests)
function drawHint(c: Ctx): void {
  // wordless: a ghost hand drags a part from the tray along a dotted path to its ghost place, until the player has placed one
  hintT += 1 / 60;
  hintOn = false;
  if (hinted || mode !== 'build' || drag || hintT < (ONE ? 1 : 2)) return;
  let loose: Part | undefined;
  let to: [number, number, number] | undefined;
  if (ONE) {
    for (const p of parts().slice(0, 1)) {
      const t = HINT_TO[p.id];
      if (!p.slot && t && t[0] > camX + 0.15 && t[0] < camX + VW - 0.15) {
        loose = p;
        to = t;
        break;
      }
    }
  } else if (levelIdx === 0 && !done.has(0)) {
    loose = parts().find((p) => !p.slot);
    to = [0.9, 1.2, -0.5];
  }
  if (!loose || !to) return;
  hintOn = true;
  const k = ((hintT - (ONE ? 1 : 2)) * 0.18) % 1; // one slow pass every five or six seconds
  const e0 = Math.max(0, Math.min(1, (k - 0.05) / 0.5));
  const e = e0 * e0 * (3 - 2 * e0);
  const [tx, ty, ta] = to;
  // the ghost of the part where it could go
  c.save();
  c.translate(tx, ty);
  c.rotate(ta);
  c.globalAlpha = 0.3;
  drawPart(c, loose.type, loose.len);
  c.globalAlpha = 1;
  c.setLineDash([0.02, 0.016]);
  c.strokeStyle = 'rgba(216,71,43,0.7)';
  c.lineWidth = LW * 0.9;
  const w = isRamp(loose) ? loose.len / 2 + 0.03 : 0.12;
  c.beginPath();
  c.roundRect(-w, -0.04, 2 * w, 0.08, 0.03);
  c.stroke();
  c.setLineDash([]);
  c.restore();
  // dotted path, bowed a little like a hand's reach
  const at = (u: number): [number, number] => [loose!.hx + (tx - loose!.hx) * u, loose!.hy + (ty - loose!.hy) * u + 0.18 * Math.sin(Math.PI * u)];
  const march = (hintT * 0.04) % (1 / 24); // the dots drift slowly towards the place
  for (let i = 1; i < 23; i++) {
    const [qx, qy] = at(i / 24 + march);
    disc(c, qx, qy, 0.005, 'rgba(216,71,43,0.55)', 0);
  }
  {
    // arrowhead at the place
    const [ax, ay] = at(0.97);
    const [bx, by] = at(0.9);
    const an = Math.atan2(ay - by, ax - bx);
    c.beginPath();
    c.moveTo(ax + Math.cos(an) * 0.03, ay + Math.sin(an) * 0.03);
    c.lineTo(ax + Math.cos(an + 2.5) * 0.028, ay + Math.sin(an + 2.5) * 0.028);
    c.lineTo(ax + Math.cos(an - 2.5) * 0.028, ay + Math.sin(an - 2.5) * 0.028);
    c.closePath();
    c.fillStyle = 'rgba(216,71,43,0.75)';
    c.fill();
  }
  if (k > 0.7) return; // the hand rests between passes
  const [hx, hy] = at(e);
  const fade = Math.min(1, k / 0.05, (0.7 - k) / 0.1);
  c.globalAlpha = fade;
  // the part travels with the hand
  if (e > 0) {
    c.save();
    c.translate(hx, hy);
    c.rotate(ta * e);
    c.globalAlpha *= 0.75;
    drawPart(c, loose.type, loose.len);
    c.restore();
    c.globalAlpha = fade;
  }
  // the hand: a glove with a finger, pinching while it carries
  c.save();
  c.translate(hx + 0.012, hy - 0.03);
  c.rotate(-0.35);
  box(c, -0.022, -0.05, 0.044, 0.05, '#fbf6e6', 0.014, LW * 0.8);
  box(c, -0.022, -0.012, 0.016, 0.05, '#fbf6e6', 0.008, LW * 0.8);
  box(c, 0.02, -0.04, 0.02, 0.03, '#fbf6e6', 0.008, LW * 0.8);
  box(c, -0.022, -0.064, 0.044, 0.016, COL.red, 0.004, LW * 0.6);
  c.restore();
  c.globalAlpha = 1;
}

/** the cable that comes in from the stage before, and the pin it pulls */
function drawLink(c: Ctx): void {
  if (levelIdx === 0) return;
  box(c, -0.03, FLOOR, 0.06, VH, COL.woodDark, 0.004);
  const L = sim.latch;
  if (!L) return;
  const lit = sims[levelIdx - 1]?.handoff;
  const path = [-0.04, FLOOR - 0.015, 0.07, FLOOR - 0.015, 0.07, L[1] - 0.05, L[0], L[1] - 0.05];
  line(c, path, INK, LW * 1.6);
  line(c, path, lit ? COL.mustard : '#6d6257', LW * 0.8);
  if (lit && sim.t > 0 && sim.t < 0.5) {
    // the pulse that pulls the pin
    const k = sim.t / 0.5;
    const len = [0.11, FLOOR - 0.015 - (L[1] - 0.05), L[0] - 0.07].map(Math.abs);
    let d = k * (len[0]! + len[1]! + len[2]!);
    let px = -0.04;
    let py = FLOOR - 0.015;
    if (d < len[0]!) px += d;
    else if ((d -= len[0]!) < len[1]!) { px = 0.07; py += Math.sign(L[1] - 0.05 - py) * d; }
    else { px = 0.07 + Math.sign(L[0] - 0.07) * (d - len[1]!); py = L[1] - 0.05; }
    disc(c, px, py, 0.016, '#fff3b8', LW * 0.5);
  }
  box(c, L[0] - 0.02, L[1] - 0.07, 0.04, 0.035, COL.navy, 0.006, LW * 0.7);
  if (sim.t === 0) box(c, L[0] - 0.007, L[1] - 0.04, 0.014, 0.075, COL.red, 0.004, LW * 0.6);
}

function drawStage(c: Ctx, time: number): void {
  for (let k = 0; k < (ONE ? Math.ceil(MW / VW) : 1); k++) {
    c.save();
    c.translate(k * VW, 0);
    drawBackground(c);
    c.restore();
  }
  for (const [str, x, y, size, lx, ly] of sim.scribbles) {
    if (lx !== undefined && ly !== undefined) {
      // the leader starts under the middle of the note
      const mx = x + str.length * size * 0.2;
      line(c, [mx, y + (ly > y ? size * 0.9 : -size * 0.3), lx, ly], 'rgba(84,70,52,0.4)', LW * 0.45);
      disc(c, lx, ly, 0.005, 'rgba(84,70,52,0.5)', 0);
    }
    c.save();
    c.translate(x, y);
    c.rotate(-0.04);
    c.scale(0.001, -0.001);
    c.font = `italic 600 ${size * 1000}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`;
    c.fillStyle = 'rgba(84,70,52,0.62)';
    c.fillText(str, 0, 0);
    c.restore();
  }
  if (CHAIN) drawLink(c);
  for (const e of sim.ents) e.draw?.(c);
  // ghost of the last attempt
  c.fillStyle = 'rgba(39,66,95,0.3)';
  for (const tr of CHAIN && levelIdx !== ghostStage ? [] : ghosts) {
    for (let i = 0; i < tr.length; i += 4) {
      c.beginPath();
      c.arc(tr[i]!, tr[i + 1]!, 0.006, 0, 7);
      c.fill();
    }
  }
  for (const b of sim.world.bodies) b.draw?.(c);
  for (const e of sim.ents) e.front?.(c);
  drawTray(c, time);
  drawHint(c);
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
      if (CHAIN) {
        // the stage before keeps settling for a moment; the active one runs
        const prev = sims[active - 1];
        if (prev && prev.t - prev.handAt < 2.5) {
          fx.setOrigin((active - 1) * VW);
          prev.step();
        }
        fx.setOrigin(active * VW);
        const s = sims[active]!;
        s.step();
        if (s.handoff && active < NST - 1 && s.t - s.handAt > 0.3) {
          // the pad's cable pulls the latch of the next stage
          s.quiet = true;
          cp = active + 1;
          saveCp();
          active++;
          focus(active);
          camTo = active * VW;
          fx.click(0.6, 900, 0.06);
        }
      } else sim.step();
      acc -= DT;
      n++;
    }
    if (n >= 60) acc = 0;
    if (CHAIN && sim.won && cp < NST) {
      cp = NST;
      saveCp();
    }
    if (sim.won) {
      if (!CHAIN && !done.has(levelIdx)) {
        done.add(levelIdx);
        localStorage.setItem('gtf-a-done', JSON.stringify([...done]));
      }
      winFx += dt;
      if (ONE && !everWon) {
        everWon = true;
        localStorage.setItem('gtf-a-won', '1');
      }
      if (ONE && ranFrom > 0 && winFx > 3.2) {
        // the reward: the whole machine once more, from the first shelf to the box, in one go
        reset();
        run();
      }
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
  const mX = CHAIN || ONE ? offX / S : 0; // on a wide screen the machine goes on to both sides
  c.rect(-mX, 0, VW + 2 * mX, VH);
  c.clip();
  if (intro > 0) {
    // first visit: one look along the whole machine, from the gift box back to the start
    intro = Math.max(0, intro - dt / 5);
    const k = Math.min(1, intro / 0.85);
    camX = CAM_MAX * k * k * (3 - 2 * k);
  } else {
    if (ONE && mode === 'run' && follow && !pan && sim.hero) {
      // the camera goes with the ball, and at the end with the fire to the claw
      camTo = (sim.probes['gate'] ?? 0) >= lastGate() && sim.hero.vx < 0.2 ? ((sim.probes['stage'] ?? 0) >= lastGate() + 2 ? CAM_MAX : clamp(STAGE_X[lastGate()]! - 0.56, 0, CAM_MAX)) : clamp(sim.hero.x - VW * 0.42, 0, CAM_MAX);
    }
    camX += (camTo - camX) * Math.min(1, dt * 4);
  }
  if (ONE) {
    const st = mode === 'run' ? (sim.probes['stage'] ?? 0) : 0;
    if (st > unlocked) {
      unlocked = st;
      localStorage.setItem('gtf-a-unl', String(unlocked));
    }
    layoutTray(dt);
  }
  if (CHAIN) {
    const keep = levelIdx;
    // the hall beyond both ends of the machine
    c.fillStyle = COL.wall;
    c.fillRect(-mX, FLOOR, VW + 2 * mX, VH - FLOOR);
    c.fillStyle = '#7a5a3a';
    c.fillRect(-mX, 0, VW + 2 * mX, FLOOR);
    c.fillStyle = '#8c6843';
    c.fillRect(-mX, FLOOR - 0.035, VW + 2 * mX, 0.035);
    line(c, [-mX, FLOOR, VW + mX, FLOOR], INK, LW);
    c.save();
    c.translate(-camX, 0);
    for (let i = Math.max(0, Math.floor((camX - mX) / VW)); i <= Math.min(NST - 1, Math.floor((camX + VW + mX) / VW)); i++) {
      levelIdx = i;
      sim = sims[i]!;
      c.save();
      c.translate(i * VW, 0);
      drawStage(c, time);
      c.restore();
    }
    levelIdx = keep;
    sim = sims[keep]!;
    fx.drawFx(c);
    c.restore();
  } else if (ONE) {
    c.fillStyle = COL.wall;
    c.fillRect(-mX, FLOOR, VW + 2 * mX, VH - FLOOR);
    c.fillStyle = '#7a5a3a';
    c.fillRect(-mX, 0, VW + 2 * mX, FLOOR);
    if (zoomOut) {
      // the whole machine at once, in two rows: the first half above, the second below
      for (let r = 0; r < 2; r++) {
        const y0 = FLOOR + (1 - r) * ZROW;
        c.save();
        c.beginPath();
        c.rect(-mX, y0, VW + 2 * mX, ZROW);
        c.clip();
        c.translate(ZX0, y0 - FLOOR * ZK);
        c.scale(ZK, ZK);
        c.translate((-r * MW) / 2, 0);
        drawStage(c, time);
        fx.drawFx(c);
        c.restore();
        line(c, [-mX, y0, VW + mX, y0], '#7a5a3a', LW * 2.5);
      }
    } else {
      c.save();
      c.translate(-camX, 0);
      drawStage(c, time);
      fx.drawFx(c);
      c.restore();
    }
  } else {
    drawStage(c, time);
    fx.drawFx(c);
  }
  drawHud(c, time);
  const slowK = Math.max(0, 1 - fx.timeScale);
  if (slowK > 0.02 && mode === 'run') {
    c.fillStyle = `rgba(30,22,16,${0.5 * slowK})`;
    c.fillRect(0, VH - 0.07 * slowK, VW, 0.07 * slowK);
    c.fillRect(0, 0, VW, 0.03 * slowK);
  }
  c.restore();
  requestAnimationFrame(frame);
}

if (ONE) {
  levelIdx = LEVELS.length - 1;
  spawnAt = clamp(Number(localStorage.getItem('gtf-a-gate') ?? 0) || 0, 0, SPAWNS.length - 1);
  reset();
  camX = camTo = buildCam();
  // (no opening pan here: the first thing a new player sees is the ramp in the tray and the arrow to its place)
  if (!ONE && spawnAt === 0 && !localStorage.getItem('gtf-a-seen')) {
    intro = 1;
    camX = CAM_MAX;
  }
} else if (CHAIN) chainInit();
else reset();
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
  if (typeof a === 'string') {
    p.slot = a === '' ? null : a;
    const s = def().slots.find((q) => q.id === a);
    if (s?.rail) {
      // on a rail: b is how far along, m
      const L = Math.hypot(s.rail[0], s.rail[1]);
      p.x = s.x + (s.rail[0] / L) * (b ?? 0);
      p.y = s.y + (s.rail[1] / L) * (b ?? 0);
    }
  }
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
  if (ONE) x -= camX;
  if (CHAIN) x += levelIdx * VW - camX;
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
    spawn: (g: number) => {
      spawnAt = g;
    },
    tokenPos: (i: number) => [tokenX(i), tokenY(i)],
    replayPos: () => [REPLAY.x, REPLAY.y],
    chain: () => ({ on: CHAIN, intro, cp, active, camX, camTo, stage: levelIdx, mode, stalled: sim.stalled, won: sim.won }),
    goto: setLevel,
    /** test hooks: stand every stage in its solved state; put the camera somewhere */
    chainSolve: () => {
      localStorage.setItem('gtf-a-cp', String(NST));
      chainInit();
      return cp;
    },
    cam: (x: number) => {
      camX = camTo = clamp(x, 0, CAM_MAX);
    },
    hudScreen: (x: number, y: number) => toScreen(ONE ? x + camX : CHAIN ? x - levelIdx * VW + camX : x, y),
    unlock: (n: number) => {
      unlocked = n;
      arrived = n;
    },
    slot: (id: string) => def().slots.find((q) => q.id === id),
    /** build the known solution, except the parts named */
    solve: (skip: string[] = []) => {
      const fresh = def().parts(); // parts that stand in the machine from the start go back to where they stood
      for (const p of parts()) {
        const f = fresh.find((q) => q.id === p.id);
        p.slot = f?.slot ?? null;
        if (f?.slot) {
          p.x = f.x;
          p.y = f.y;
        }
      }
      for (const [id, a, b, ang] of solution()) if (!skip.includes(id)) place(id, a, b, ang);
      rebuild();
    },
    solution: () => solution(),
    stages: () => ({ x: STAGE_X, last: lastGate(), n: stageCount(), MW, names: stageNames() }),
    hint: () => ({ on: hintOn, t: hintT }),
    audio: () => fx.audioState(),
    audioTest: () => fx.renderEffects(),
    one: () => ({ on: ONE, ranFrom, unlocked, arrived, spawnAt, gate: sim.probes['gate'] ?? 0, camX, camTo, mode, intro, zoomOut, won: sim.won, stalled: sim.stalled, t: sim.t }),
  },
});
