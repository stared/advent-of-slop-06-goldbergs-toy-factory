import { Sfx } from './audio';
import { HALL_POS, LEVELS, WAYS, hall } from './levels';
import {
  DX,
  DY,
  linkParents,
  nativeExp,
  portCell,
  simulate,
  solve,
  tileAt,
  type Dir,
  type Ev,
  type Grid,
  type Level,
  type Tile,
  type Timeline,
  type Toy,
} from './sim';

const canvasEl = document.querySelector<HTMLCanvasElement>('#game');
if (!canvasEl) throw new Error('Missing #game canvas');
const canvas: HTMLCanvasElement = canvasEl;
const c2d = canvas.getContext('2d');
if (!c2d) throw new Error('No 2d context');
const c: CanvasRenderingContext2D = c2d;
const sfx = new Sfx();

// ---------------------------------------------------------------- constants

const INSET = 0.8; // part of a box tile taken by the room inside it
const TICK_MS = 430;
const MIN_EDIT = 20; // tiles smaller than this on screen are not edited, the box is clicked instead
const TOY_COLORS = ['#d9b382', '#e5533a', '#3f84e0', '#45b36b', '#f4c22e', '#a66bd6'];
const TOY_DARK = ['#a67c4c', '#a8321f', '#255aa8', '#2b7f47', '#b98a0f', '#7242a3'];
const FLOORS = [
  ['#f2e7cf', '#eadcbd'],
  ['#dfeee6', '#d0e4d9'],
  ['#e9e0f2', '#dcd0ea'],
];
const BG = '#241d33';
const STORE = 'goldberg-b-v2';

// ---------------------------------------------------------------- state

interface View {
  g: number;
  p: number;
  x0: number;
  y0: number;
}
interface Hit {
  g: number;
  x: number;
  y: number;
  tile: Tile;
  rx: number;
  ry: number;
  rs: number;
  copy: View;
}
interface Part {
  g: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}
interface Confetto {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  color: string;
  life: number;
  toy: Toy | null;
  slow?: boolean;
}
interface Cmd {
  x: number;
  y: number;
  s: number;
  toy: Toy;
  alpha: number;
  rot: number;
  ghost: boolean;
  look: number;
  id: number;
  stuck: boolean;
}
interface Btn {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

let W = 0;
let H = 0;
let dpr = 1;
/** A level with its day worked out. All of them run at once: each is a gift box in the hall. */
interface World {
  level: Level;
  tlm: Timeline;
  native: number[];
  ph: number;
  celebrated: boolean;
  /** How many stretches of the way through the level the lamp has shown. */
  hints?: number;
}
const hallLevel = hall();
const hallWorld: World = { level: hallLevel, tlm: solve(hallLevel), native: nativeExp(hallLevel), ph: 0, celebrated: false };
/** The level the camera is in, or -1 in the hall. */
let li = -1;
let level: Level = hallWorld.level;
let tlm: Timeline = hallWorld.tlm;
let native: number[] = hallWorld.native;
let view: View = { g: 0, p: 60, x0: 0, y0: 0 };
let tween: { from: View; to: View; t: number; dur: number; done?: () => void } | null = null;
/** The camera is travelling between rooms; input waits. */
let busy = false;
/** Drawing a room that the camera is not in: no hover, no sparks. */
let noFx = false;
/** When the level was entered, for the cards to slide in. */
let enteredAt = 0;
let ph = 0;
let playing = true;
let fast = false;
let lastTick = 0;
let tool: 'belt' | 'erase' = 'belt';
let lastDir: Dir = 0;
let celebrated = false;
let winAt = 0;
let glitch = 0;
let shake = 0;
/** A short buzz on phones that can. Only after a touch, and not when the sound is off. */
function buzz(pattern: number | number[]): void {
  if (sfx.muted || !touched) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // not allowed here
  }
}
/** The last picture before the surroundings changed, faded out over the new one. */
const fadeCv = document.createElement('canvas');
let fadeAt = -1e9;
function snapFade(): void {
  if (!canvas.width || !canvas.height) return;
  fadeCv.width = canvas.width;
  fadeCv.height = canvas.height;
  fadeCv.getContext('2d')?.drawImage(canvas, 0, 0);
  fadeAt = now;
}
/** When a toy from the future was delivered: the toys still on their way jump. */
let surpriseAt = -1e9;
let paradoxHold = 0;
let now = 0;
let hover: Hit | null = null;
let touched = false;
const parts: Part[] = [];
const confetti: Confetto[] = [];
const tileFx = new Map<string, { t0: number; type: string }>();
let buttons: Btn[] = [];
const undo: string[] = [];
const store: { belts: Record<string, [number, number, number, number][]>; solved: boolean[]; best?: number[]; muted?: boolean } = (() => {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) return JSON.parse(raw);
  } catch {
    /* no storage */
  }
  return { belts: {}, solved: [] };
})();
sfx.muted = !!store.muted;

const G = (g: number): Grid => level.grids[g] as Grid;

function buildWorld(i: number, keep: boolean): World {
  const lv = (LEVELS[i] as () => Level)();
  linkParents(lv);
  if (keep)
    for (const [g, x, y, d] of store.belts[i] ?? []) {
      const grid = lv.grids[g];
      if (grid && tileAt(grid, x, y).t === 'empty') grid.tiles[y * grid.w + x] = { t: 'belt', d: (d & 3) as Dir };
    }
  return { level: lv, tlm: solve(lv), native: nativeExp(lv), ph: 0, celebrated: false };
}
const worlds: World[] = LEVELS.map((_, i) => buildWorld(i, true));
const worldOf = (i: number): World => (i >= 0 ? (worlds[i] as World) : hallWorld);

/** The belts of the first n stretches of the known way through level i. */
function wayCells(i: number, n: number): { g: number; x: number; y: number; d: Dir }[] {
  const out: { g: number; x: number; y: number; d: Dir }[] = [];
  (WAYS[i] ?? []).slice(0, n).forEach(([g, pts]) => {
    for (let k = 0; k < pts.length - 1; k++) {
      let [x, y] = pts[k] as [number, number];
      const [tx, ty] = pts[k + 1] as [number, number];
      const d: Dir = tx > x ? 0 : tx < x ? 2 : ty > y ? 1 : 3;
      while (x !== tx || y !== ty) {
        out.push({ g, x, y, d });
        x += DX[d];
        y += DY[d];
      }
    }
  });
  return out;
}
/** The hinted belts that are not laid yet, in the level the game is in. */
function hintCells(): { g: number; x: number; y: number; d: Dir }[] {
  if (li < 0) return [];
  const n = worldOf(li).hints ?? 0;
  if (!n) return [];
  return wayCells(li, n).filter((q) => {
    const grid = level.grids[q.g];
    if (!grid) return false;
    const tl = tileAt(grid, q.x, q.y);
    return !tl.lock && !(tl.t === 'belt' && tl.d === q.d) && (tl.t === 'empty' || tl.t === 'belt');
  });
}
let hintList: { g: number; x: number; y: number; d: Dir }[] = [];

/** Moves the game into another room: a level, or the hall (-1). The camera is set by the caller. */
function activate(i: number): void {
  const old = worldOf(li);
  old.ph = ph;
  old.celebrated = celebrated;
  li = i;
  const w = worldOf(i);
  level = w.level;
  tlm = w.tlm;
  native = w.native;
  ph = w.ph;
  celebrated = w.celebrated && tlm.winTick > 0;
  lastTick = Math.min(level.day, Math.floor(ph));
  undo.length = 0;
  parts.length = 0;
  tileFx.clear();
  hover = null;
  paradoxHold = 0;
  enteredAt = now;
}

// ---------------------------------------------------------------- level handling

function save(): void {
  const list: [number, number, number, number][] = [];
  level.grids.forEach((grid, g) => {
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        const tl = tileAt(grid, x, y);
        if (tl.t === 'belt' && !tl.lock) list.push([g, x, y, tl.d]);
      }
  });
  if (li >= 0) store.belts[li] = list;
  try {
    localStorage.setItem(STORE, JSON.stringify(store));
  } catch {
    /* no storage */
  }
}

function recompute(): void {
  tlm = solve(level);
  worldOf(li).tlm = tlm;
  if (ph > level.day + 1.4) ph = 0;
  lastTick = Math.min(level.day, Math.floor(ph));
  if (tlm.winTick < 0) celebrated = false;
  paradoxHold = 0;
}

/** Jumps straight into a level, without the trip through the hall. */
function loadLevel(i: number, keep = true): void {
  const n = Math.max(0, Math.min(LEVELS.length - 1, i));
  if (!keep) worlds[n] = buildWorld(n, false);
  activate(n);
  ph = 0;
  lastTick = 0;
  celebrated = false;
  confetti.length = 0;
  view = fitView(0);
  tween = null;
  busy = false;
}

/** The view of the hall in which the gift box of level i shows its room exactly as the view v does. */
function hallViewOf(v: View, i: number): View {
  const grid = (worlds[i] as World).level.grids[0] as Grid;
  const [dx, dy] = HALL_POS[i] as [number, number];
  const m = Math.max(grid.w, grid.h);
  const pP = (v.p * m) / INSET;
  const tx = v.x0 - (pP - v.p * grid.w) / 2;
  const ty = v.y0 - (pP - v.p * grid.h) / 2;
  return { g: 0, p: pP, x0: tx - dx * pP, y0: ty - dy * pP };
}
/** The other way: the view of level i's room as it shows in its gift box, in the hall view hv. */
function doorView(hv: View, i: number): View {
  const grid = (worlds[i] as World).level.grids[0] as Grid;
  const [dx, dy] = HALL_POS[i] as [number, number];
  const r = innerRect(grid, hv.x0 + dx * hv.p, hv.y0 + dy * hv.p, hv.p);
  return { g: 0, p: r.q, x0: r.x, y0: r.y };
}
function fitGrid(grid: Grid): View {
  const top = narrow() ? 196 : 56;
  const bottom = narrow() ? 150 : 96;
  const side = narrow() ? 14 : 204;
  const p = Math.min((W - side * 2) / grid.w, (H - top - bottom) / grid.h);
  return { g: 0, p, x0: (W - p * grid.w) / 2, y0: top + (H - top - bottom - p * grid.h) / 2 };
}
/** From the hall: the camera flies into the gift box of level i. */
function enterDoor(i: number, done?: () => void): void {
  if (li !== -1) return;
  busy = true;
  const target = hallViewOf(fitGrid((worlds[i] as World).level.grids[0] as Grid), i);
  tween = {
    from: view,
    to: target,
    t: 0,
    dur: 0.9,
    done: () => {
      busy = false;
      if (li === -1) {
        const dv = doorView(view, i);
        if (((worlds[i] as World).level.grids[0] as Grid).parent) snapFade();
        activate(i);
        view = dv;
      }
      done?.();
    },
  };
  sfx.zoom(1);
}
/** From a level: the camera pulls back until the whole hall shows. */
function exitToHall(done?: () => void): void {
  if (li < 0) return;
  const from = li;
  const root = view.g === 0 ? view : fitView(0);
  if (G(0).parent) snapFade();
  activate(-1);
  view = hallViewOf(root, from);
  busy = true;
  tween = {
    from: view,
    to: fitView(0),
    t: 0,
    dur: 0.75,
    done: () => {
      busy = false;
      done?.();
    },
  };
  sfx.zoom(-1);
}
/** Goes to level i by way of the hall. */
function travel(i: number): void {
  if (busy || i === li) return;
  confetti.length = 0;
  if (li >= 0) exitToHall(() => enterDoor(i));
  else enterDoor(i);
}

function pushUndo(): void {
  undo.push(JSON.stringify(level.grids.map((g) => g.tiles)));
  if (undo.length > 60) undo.shift();
}
function popUndo(): void {
  const s = undo.pop();
  if (!s) return;
  const tiles = JSON.parse(s) as Tile[][];
  level.grids.forEach((g, i) => {
    g.tiles = tiles[i] ?? g.tiles;
  });
  recompute();
  save();
  sfx.erase();
}

function setBelt(g: number, x: number, y: number, d: Dir): boolean {
  const grid = level.grids[g];
  if (!grid || x < 0 || y < 0 || x >= grid.w || y >= grid.h) return false;
  const tl = tileAt(grid, x, y);
  if (tl.lock) return false;
  if (tl.t === 'belt' && tl.d === d) return false;
  if (tl.t !== 'empty' && tl.t !== 'belt') return false;
  grid.tiles[y * grid.w + x] = { t: 'belt', d };
  tileFx.set(`${g},${x},${y}`, { t0: now, type: 'place' });
  return true;
}
function eraseBelt(g: number, x: number, y: number): boolean {
  const grid = level.grids[g];
  if (!grid) return false;
  const tl = tileAt(grid, x, y);
  if (tl.t !== 'belt' || tl.lock) return false;
  grid.tiles[y * grid.w + x] = { t: 'empty' };
  return true;
}
function clearBelts(): void {
  pushUndo();
  for (const grid of level.grids) grid.tiles = grid.tiles.map((tl) => (tl.t === 'belt' && !tl.lock ? { t: 'empty' } : tl));
  recompute();
  save();
}
function playerBelts(g = -1): number {
  let n = 0;
  level.grids.forEach((grid, gi) => {
    if (g >= 0 && gi !== g) return;
    for (const tl of grid.tiles) if (tl.t === 'belt' && !tl.lock) n++;
  });
  return n;
}

// ---------------------------------------------------------------- camera

function innerRect(inner: Grid, x: number, y: number, p: number): { q: number; x: number; y: number } {
  const m = Math.max(inner.w, inner.h);
  const q = (p * INSET) / m;
  return { q, x: x + (p - q * inner.w) / 2, y: y + (p - q * inner.h) / 2 };
}
function upView(v: View): View | null {
  const grid = G(v.g);
  const par = grid.parent;
  if (!par) return null;
  const m = Math.max(grid.w, grid.h);
  const pP = (v.p * m) / INSET;
  const tx = v.x0 - (pP - v.p * grid.w) / 2;
  const ty = v.y0 - (pP - v.p * grid.h) / 2;
  return { g: par.g, p: pP, x0: tx - par.x * pP, y0: ty - par.y * pP };
}
function downView(v: View, bx: number, by: number): View | null {
  const tl = tileAt(G(v.g), bx, by);
  if (tl.t !== 'box') return null;
  const r = innerRect(G(tl.g), v.x0 + bx * v.p, v.y0 + by * v.p, v.p);
  return { g: tl.g, p: r.q, x0: r.x, y0: r.y };
}
function fitView(g: number): View {
  if (li < 0) {
    // the hall takes the whole window
    const grid = G(g);
    const top = narrow() ? 150 : 70;
    const p = Math.min((W - 40) / grid.w, (H - top - 40) / grid.h);
    return { g, p, x0: (W - p * grid.w) / 2, y0: top + (H - top - 40 - p * grid.h) / 2 };
  }
  return { ...fitGrid(G(g)), g };
}
let focusX = 0;
let focusY = 0;
function normalizeView(): void {
  for (let i = 0; i < 6; i++) {
    const grid = G(view.g);
    const size = view.p * Math.max(grid.w, grid.h);
    const lim = Math.min(W, H);
    let changed = false;
    if (size < lim * 0.3) {
      const up = upView(view);
      if (up) {
        view = up;
        changed = true;
      } else if (li >= 0 && view.g === 0) {
        // out of a level, into the hall around it
        const hv = hallViewOf(view, li);
        activate(-1);
        view = hv;
        changed = true;
      }
    }
    for (const [fx0, fy0] of [[W / 2, H / 2], [focusX, focusY]] as [number, number][]) {
      if (changed) break;
      const cx = Math.floor((fx0 - view.x0) / view.p);
      const cy = Math.floor((fy0 - view.y0) / view.p);
      if (cx >= 0 && cy >= 0 && cx < grid.w && cy < grid.h) {
        const tl = tileAt(grid, cx, cy);
        if (li === -1 && tl.t === 'door') {
          // into a gift box: the level in it becomes the room the game is in
          const dv = doorView(view, tl.lvl);
          const ig = (worlds[tl.lvl] as World).level.grids[0] as Grid;
          const inside = fx0 > dv.x0 && fx0 < dv.x0 + dv.p * ig.w && fy0 > dv.y0 && fy0 < dv.y0 + dv.p * ig.h;
          if (inside && dv.p * Math.max(ig.w, ig.h) >= lim * 0.75) {
            activate(tl.lvl);
            view = dv;
            changed = true;
            break;
          }
        }
        const d = downView(view, cx, cy);
        if (d) {
          const ig = G(d.g);
          const inside = fx0 > d.x0 && fx0 < d.x0 + d.p * ig.w && fy0 > d.y0 && fy0 < d.y0 + d.p * ig.h;
          if (inside && d.p * Math.max(ig.w, ig.h) >= lim * 0.75) {
            view = d;
            changed = true;
          }
        }
      }
    }
    if (!changed) break;
  }
}
function lerpView(a: View, b: View, t: number): View {
  const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  if (Math.abs(a.p - b.p) < 1e-6) return { g: a.g, p: a.p, x0: a.x0 + (b.x0 - a.x0) * e, y0: a.y0 + (b.y0 - a.y0) * e };
  const p = a.p * Math.pow(b.p / a.p, e);
  const fx = (a.x0 * b.p - b.x0 * a.p) / (b.p - a.p);
  const fy = (a.y0 * b.p - b.y0 * a.p) / (b.p - a.p);
  return { g: a.g, p, x0: fx - ((fx - a.x0) * p) / a.p, y0: fy - ((fy - a.y0) * p) / a.p };
}
function zoomTo(from: View, to: View, dur = 0.65): void {
  view = from;
  tween = { from, to, t: 0, dur };
  sfx.zoom(to.p > from.p ? 1 : -1);
}
function zoomIntoBox(h: Hit): void {
  if (h.tile.t !== 'box') return;
  const fit = fitView(h.tile.g);
  // The same picture, described from the room that holds the box.
  const inner = G(h.tile.g);
  const m = Math.max(inner.w, inner.h);
  const pP = (fit.p * m) / INSET;
  const tx = fit.x0 - (pP - fit.p * inner.w) / 2;
  const ty = fit.y0 - (pP - fit.p * inner.h) / 2;
  zoomTo(h.copy, { g: h.g, p: pP, x0: tx - h.x * pP, y0: ty - h.y * pP });
}
function zoomOut(): void {
  if (busy) return;
  const grid = G(view.g);
  const par = grid.parent;
  // If this room is far from fitting the screen, fit it first; otherwise go one room up.
  const fitHere = fitView(view.g);
  const off = view.p > fitHere.p * 1.25 || view.p < fitHere.p * 0.8 || Math.abs(view.x0 - fitHere.x0) > 40 || Math.abs(view.y0 - fitHere.y0) > 40;
  if (off) {
    zoomTo(view, fitHere, 0.45);
    return;
  }
  if (li >= 0 && view.g === 0) {
    // the root of a level: out into the hall
    exitToHall();
    return;
  }
  if (!par) return;
  const fit = fitView(par.g);
  const d = downView(fit, par.x, par.y);
  if (d) zoomTo(view, d);
}
function zoomAt(px: number, py: number, f: number): void {
  if (busy) return;
  tween = null;
  focusX = px;
  focusY = py;
  const grid = G(view.g);
  let p = view.p * f;
  // Past a certain size there is nothing more to see, unless the pointer is on a box to dive into.
  const ux = Math.floor((px - view.x0) / view.p);
  const uy = Math.floor((py - view.y0) / view.p);
  const under = ux >= 0 && uy >= 0 && ux < grid.w && uy < grid.h ? tileAt(grid, ux, uy).t : 'empty';
  const onBox = under === 'box' || under === 'door';
  if (!onBox && f > 1) p = Math.min(p, Math.max(view.p, Math.min(W, H) / 2.2));
  const k = p / view.p;
  view = { g: view.g, p, x0: px - (px - view.x0) * k, y0: py - (py - view.y0) * k };
  normalizeView();
}

/** The outermost copy worth drawing: a few rooms up from the one the camera is in. */
function topView(): View {
  let v = view;
  for (let i = 0; i < 4; i++) {
    const grid = G(v.g);
    const covers = v.x0 <= 0 && v.y0 <= 0 && v.x0 + v.p * grid.w >= W && v.y0 + v.p * grid.h >= H;
    if (covers) break;
    const up = upView(v);
    if (!up) break;
    v = up;
  }
  return v;
}

function hitTest(px: number, py: number): Hit | null {
  let v = topView();
  for (let depth = 0; depth < 12; depth++) {
    const grid = G(v.g);
    const x = Math.floor((px - v.x0) / v.p);
    const y = Math.floor((py - v.y0) / v.p);
    if (x < 0 || y < 0 || x >= grid.w || y >= grid.h) return null;
    const tile = tileAt(grid, x, y);
    const here: Hit = { g: v.g, x, y, tile, rx: v.x0 + x * v.p, ry: v.y0 + y * v.p, rs: v.p, copy: v };
    if (tile.t !== 'box') return here;
    const d = downView(v, x, y);
    if (!d || d.p < MIN_EDIT) return here;
    const ig = G(d.g);
    if (px < d.x0 || py < d.y0 || px >= d.x0 + d.p * ig.w || py >= d.y0 + d.p * ig.h) return here;
    v = d;
  }
  return null;
}

/** Centre on screen of a cell, in the largest copy of its room that is drawn. Used by tests. */
function cellScreen(g: number, x: number, y: number): { x: number; y: number; p: number } | null {
  if (view.g === g) return { x: view.x0 + (x + 0.5) * view.p, y: view.y0 + (y + 0.5) * view.p, p: view.p };
  let best: View | null = null;
  const walk = (v: View, depth: number): void => {
    if (v.g === g && (!best || v.p > best.p) && v.p < Math.max(W, H)) best = v;
    if (depth > 6 || v.p < 4) return;
    const grid = G(v.g);
    for (let yy = 0; yy < grid.h; yy++)
      for (let xx = 0; xx < grid.w; xx++)
        if (tileAt(grid, xx, yy).t === 'box') {
          const d = downView(v, xx, yy);
          if (d) walk(d, depth + 1);
        }
  };
  walk(topView(), 0);
  const b = best as View | null;
  if (!b) return null;
  return { x: b.x0 + (x + 0.5) * b.p, y: b.y0 + (y + 0.5) * b.p, p: b.p };
}

// ---------------------------------------------------------------- drawing helpers

function rr(x: number, y: number, w: number, h: number, r: number): void {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}
function circle(x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
}

let lookDir = -1;
let blinkId = -1;

function drawToy(toy: Toy, cx: number, cy: number, r: number, wob = 0, depth = 0): void {
  const lx = lookDir >= 0 && depth === 0 ? DX[lookDir as Dir] * 0.05 * r : 0;
  const ly = lookDir >= 0 && depth === 0 ? DY[lookDir as Dir] * 0.05 * r : 0;
  const blink = blinkId >= 0 && depth === 0 && (now * 0.001 + blinkId * 0.77) % 3.1 < 0.12;
  const col = TOY_COLORS[toy.color] ?? '#ccc';
  const dark = TOY_DARK[toy.color] ?? '#888';
  if (r < 1.3) {
    c.fillStyle = col;
    c.fillRect(cx - r, cy - r, r * 2, r * 2);
    return;
  }
  if (r < 4) {
    c.fillStyle = col;
    circle(cx, cy, r);
    c.fill();
    return;
  }
  c.save();
  c.translate(cx, cy);
  c.rotate(wob);
  c.lineWidth = Math.max(1, r * 0.09);
  c.strokeStyle = '#2a2233';
  if (toy.kind === 'bear') {
    c.fillStyle = dark;
    for (const s of [-1, 1]) {
      circle(s * 0.62 * r, -0.62 * r, 0.34 * r);
      c.fill();
      c.stroke();
    }
    c.fillStyle = col;
    circle(0, 0, 0.82 * r);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff4dc';
    c.beginPath();
    c.ellipse(0, 0.28 * r, 0.4 * r, 0.3 * r, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2a2233';
    for (const sgn of [-1, 1]) {
      c.beginPath();
      c.ellipse(sgn * 0.3 * r + lx, -0.14 * r + ly, 0.085 * r, blink ? 0.015 * r : 0.085 * r, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.beginPath();
    c.ellipse(0, 0.2 * r, 0.12 * r, 0.085 * r, 0, 0, Math.PI * 2);
    c.fill();
  } else if (toy.kind === 'duck') {
    // A rubber duck, seen from the side.
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-0.85 * r, 0.1 * r);
    c.quadraticCurveTo(-0.95 * r, -0.3 * r, -0.6 * r, -0.05 * r);
    c.quadraticCurveTo(-0.3 * r, 0.1 * r, 0.05 * r, -0.05 * r);
    c.quadraticCurveTo(-0.15 * r, -0.85 * r, 0.42 * r, -0.85 * r);
    c.quadraticCurveTo(0.95 * r, -0.8 * r, 0.82 * r, -0.3 * r);
    c.quadraticCurveTo(0.75 * r, 0 * r, 0.6 * r, 0.05 * r);
    c.quadraticCurveTo(1.0 * r, 0.85 * r, 0 * r, 0.85 * r);
    c.quadraticCurveTo(-0.85 * r, 0.85 * r, -0.85 * r, 0.1 * r);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#f08a2e';
    c.beginPath();
    c.ellipse(0.98 * r, -0.42 * r, 0.24 * r, 0.11 * r, 0.15, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = dark;
    c.beginPath();
    c.ellipse(-0.1 * r, 0.38 * r, 0.36 * r, 0.2 * r, -0.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2a2233';
    c.beginPath();
    c.ellipse(0.5 * r + lx, -0.5 * r + ly, 0.08 * r, blink ? 0.015 * r : 0.08 * r, 0, 0, Math.PI * 2);
    c.fill();
  } else if (toy.kind === 'robot') {
    // A tin robot.
    c.strokeStyle = '#2a2233';
    c.beginPath();
    c.moveTo(0, -0.62 * r);
    c.lineTo(0, -0.95 * r);
    c.stroke();
    c.fillStyle = '#e5533a';
    circle(0, -0.95 * r, 0.1 * r);
    c.fill();
    c.fillStyle = dark;
    rr(-0.95 * r, -0.2 * r, 0.25 * r, 0.5 * r, 0.08 * r);
    c.fill();
    c.stroke();
    rr(0.7 * r, -0.2 * r, 0.25 * r, 0.5 * r, 0.08 * r);
    c.fill();
    c.stroke();
    c.fillStyle = col;
    rr(-0.72 * r, -0.65 * r, 1.44 * r, 1.4 * r, 0.22 * r);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff4dc';
    rr(-0.5 * r, -0.42 * r, 1.0 * r, 0.5 * r, 0.12 * r);
    c.fill();
    c.fillStyle = '#2a2233';
    for (const sgn of [-1, 1]) {
      c.beginPath();
      c.ellipse(sgn * 0.24 * r + lx, -0.18 * r + ly, 0.1 * r, blink ? 0.02 * r : 0.1 * r, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = dark;
    for (let i = -1; i <= 1; i++) c.fillRect(i * 0.26 * r - 0.08 * r, 0.3 * r, 0.16 * r, 0.22 * r);
  } else {
    // Matryoshka.
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-0.34 * r, -0.62 * r);
    c.bezierCurveTo(-0.5 * r, -1.05 * r, 0.5 * r, -1.05 * r, 0.34 * r, -0.62 * r);
    c.bezierCurveTo(1.0 * r, -0.2 * r, 0.95 * r, 0.95 * r, 0, 0.95 * r);
    c.bezierCurveTo(-0.95 * r, 0.95 * r, -1.0 * r, -0.2 * r, -0.34 * r, -0.62 * r);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#ffe9cf';
    circle(0, -0.52 * r, 0.27 * r);
    c.fill();
    c.fillStyle = '#2a2233';
    for (const sgn of [-1, 1]) {
      c.beginPath();
      c.ellipse(sgn * 0.1 * r + lx * 0.6, -0.55 * r + ly * 0.6, 0.04 * r, blink ? 0.008 * r : 0.04 * r, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#f08a8a';
    circle(-0.17 * r, -0.45 * r, 0.045 * r);
    c.fill();
    circle(0.17 * r, -0.45 * r, 0.045 * r);
    c.fill();
    if (toy.inner && depth < 4) {
      // A window in the belly shows the doll inside.
      const wr = 0.5 * r;
      c.fillStyle = '#2a2233';
      circle(0, 0.3 * r, wr);
      c.fill();
      const k = Math.pow(2, -(toy.inner.e - toy.e - 1));
      drawToy(toy.inner, 0, 0.32 * r, wr * 0.78 * Math.min(1, k), 0, depth + 1);
    } else {
      c.fillStyle = '#fff4dc';
      circle(0, 0.3 * r, 0.2 * r);
      c.fill();
      c.fillStyle = dark;
      circle(0, 0.3 * r, 0.09 * r);
      c.fill();
    }
  }
  c.restore();
}

function arrowHead(x: number, y: number, d: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.rotate((d * Math.PI) / 2);
  c.beginPath();
  c.moveTo(s, 0);
  c.lineTo(-s * 0.6, -s * 0.8);
  c.lineTo(-s * 0.6, s * 0.8);
  c.closePath();
  c.fill();
  c.restore();
}

/** The direction in which toys come onto this belt: straight from behind if anything feeds it there, else from a side. */
function feedDir(g: number, x: number, y: number, d: Dir): Dir {
  const grid = G(g);
  for (const q of [d, (d + 1) & 3, (d + 3) & 3] as Dir[]) {
    const nx = x - DX[q];
    const ny = y - DY[q];
    if (nx < 0 || ny < 0 || nx >= grid.w || ny >= grid.h) {
      const pc = portCell(grid, ((q + 2) & 3) as Dir);
      if (grid.parent && pc.x === x && pc.y === y && q !== d) {
        // a door: toys from the box come in here, if anything out there pushes them in
        const par = grid.parent;
        const out = tileAt(G(par.g), par.x - DX[q], par.y - DY[q]);
        if ('d' in out && out.d === q) return q;
      }
      continue;
    }
    const tl = tileAt(grid, nx, ny);
    if ((tl.t === 'belt' || tl.t === 'paint' || tl.t === 'src' || tl.t === 'tout' || tl.t === 'nest') && tl.d === q) return q;
  }
  return d;
}

function drawBelt(x: number, y: number, p: number, d: Dir, locked: boolean, phase: number, from: Dir = d): void {
  const m = p * 0.07;
  if (p >= 14) {
    c.fillStyle = 'rgba(40,30,60,0.28)';
    rr(x + m, y + m + p * 0.05, p - 2 * m, p - 2 * m, p * 0.14);
    c.fill();
  }
  c.fillStyle = locked ? '#3a4658' : '#46566c';
  rr(x + m, y + m, p - 2 * m, p - 2 * m, p * 0.14);
  c.fill();
  if (p < 9) return;
  c.save();
  c.beginPath();
  c.rect(x + m, y + m, p - 2 * m, p - 2 * m);
  c.clip();
  c.translate(x + p / 2, y + p / 2);
  c.rotate((d * Math.PI) / 2);
  c.strokeStyle = locked ? '#7f93ab' : '#a9c1dc';
  c.lineWidth = Math.max(1, p * 0.07);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (from !== d) {
    // a bend: two faint rails curve in from the side the toys come from
    const side = ((from - d + 4) & 3) === 1 ? -1 : 1;
    c.save();
    c.globalAlpha = 0.4;
    c.lineWidth = Math.max(1, p * 0.035);
    for (const rad of [0.26, 0.74]) {
      c.beginPath();
      if (side < 0) c.arc(p * 0.5, -p * 0.5, p * rad, Math.PI / 2, Math.PI);
      else c.arc(p * 0.5, p * 0.5, p * rad, Math.PI, Math.PI * 1.5);
      c.stroke();
    }
    c.restore();
  }
  for (let i = -1; i < 2; i++) {
    const ox = (i + phase) * p * 0.5 - p * 0.12;
    c.beginPath();
    c.moveTo(ox - p * 0.1, -p * 0.2);
    c.lineTo(ox + p * 0.1, 0);
    c.lineTo(ox - p * 0.1, p * 0.2);
    c.stroke();
  }
  c.restore();
}

function swirl(cx: number, cy: number, r: number, color: string, spin: number): void {
  c.strokeStyle = color;
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    c.lineWidth = Math.max(1, r * 0.13);
    c.globalAlpha = 0.9 - i * 0.22;
    c.beginPath();
    const rad = r * (0.95 - i * 0.26);
    const a = spin * (1 + i * 0.5) + i * 2.1;
    c.arc(cx, cy, rad, a, a + Math.PI * 1.3);
    c.stroke();
  }
  c.globalAlpha = 1;
}

function sizeLabel(e: number): string {
  if (e === 0) return '';
  if (e < 0) return `×${Math.pow(2, -e)}`;
  return ['', '½', '¼', '⅛', '1⁄16', '1⁄32', '1⁄64'][e] ?? '';
}

// ---------------------------------------------------------------- world drawing

let cmds: Cmd[][] = [];
let tickI = 0;
let tickF = 0;

function buildCmds(): void {
  cmds = level.grids.map(() => []);
  const snap = tlm.snaps[tickI] ?? [];
  const moves = tlm.moves[tickI];
  const f = tickF;
  for (const L of snap) {
    const mv = moves?.get(L.id);
    const nat = native[L.g] ?? 0;
    const size = (e: number, n: number): number => 0.36 * Math.pow(2, -(e - n));
    const slotOff = (slot: number, d: Dir): [number, number] => (slot === 1 ? [-DX[d] * 0.27, -DY[d] * 0.27] : [0, 0]);
    let pop = 1;
    if (L.fresh && f < 0.35) {
      const u = f / 0.35;
      pop = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
    }
    const wob = Math.sin(now * 0.005 + L.id * 1.7) * 0.07;
    // A toy on a belt that did not move this tick and will not move in the next one either is stuck.
    const under = tileAt(G(L.g), L.x, L.y);
    const nextMv = tlm.moves[tickI + 1]?.get(L.id);
    const stuck = (under.t === 'belt' || under.t === 'paint') && (!mv || mv.fate === 'stay') && tickI < level.day - 1 && (!nextMv || nextMv.fate === 'stay') && !L.fresh;
    const [sx, sy] = slotOff(L.slot, L.d);
    const push = (g: number, x: number, y: number, s: number, alpha = 1, rot = wob): void => {
      (cmds[g] as Cmd[]).push({ x, y, s: s * pop, toy: L.toy, alpha, rot, ghost: L.ghost, look: mv && mv.fate !== 'stay' ? mv.d : -1, id: L.id, stuck });
    };
    if (!mv || mv.fate === 'stay') {
      const shake = L.jam ? Math.sin(now * 45 + L.id) * 0.035 : 0;
      push(L.g, L.x + sx + shake, L.y + sy, size(L.toy.e, nat));
      continue;
    }
    const [tx, ty] = slotOff(mv.slot, mv.d);
    const e0 = L.toy.e;
    if (mv.fate === 'move' && !mv.cross) {
      push(L.g, L.x + sx + (mv.x + tx - L.x - sx) * f, L.y + sy + (mv.y + ty - L.y - sy) * f, size(e0, nat));
    } else if (mv.fate === 'move' || ((mv.fate === 'sink' || mv.fate === 'reject' || mv.fate === 'tin' || mv.fate === 'merge') && mv.cross)) {
      // Into or out of a box: first half in the old room, second half in the new one.
      const eNow = e0 + mv.de * f;
      const dn = native[mv.g] ?? 0;
      if (f < 0.5) {
        let s1 = size(eNow, nat);
        if (L.g !== mv.g && mv.de !== 0) {
          // Between two rooms the toy keeps its size on screen: it shrinks into the box, or grows out of the door.
          const small = G(mv.de > 0 ? mv.g : L.g);
          const k = INSET / Math.max(small.w, small.h);
          const mid = size(e0 + mv.de * 0.5, dn) * (mv.de > 0 ? k : 1 / k);
          s1 = size(e0, nat) + (mid - size(e0, nat)) * f * 2;
        }
        push(L.g, L.x + DX[mv.d] * f, L.y + DY[mv.d] * f, s1);
      }
      else {
        let k = 1;
        let a = 1;
        if (mv.fate !== 'move') {
          k = 1 - (f - 0.5) * 2;
          a = k;
        }
        push(mv.g, mv.x - DX[mv.d] * (1 - f), mv.y - DY[mv.d] * (1 - f), size(eNow, dn) * Math.max(0.05, k), a);
      }
    } else if (mv.fate === 'sink') {
      const k = f < 0.55 ? 1 : 1 - (f - 0.55) / 0.45;
      push(L.g, L.x + (mv.x - L.x) * f, L.y + (mv.y - L.y) * f, size(e0, nat) * k, 1, wob + f * f * 5);
    } else if (mv.fate === 'reject') {
      const u = Math.min(1, f / 0.5);
      const back = f < 0.5 ? 0 : (f - 0.5) * 2;
      push(L.g, L.x + (mv.x - L.x) * u * 0.8 - DY[mv.d] * back * 0.9, L.y + (mv.y - L.y) * u * 0.8 - back * 0.9 + DX[mv.d] * back * 0.2, size(e0, nat), 1 - back, wob + back * 6);
    } else if (mv.fate === 'tin') {
      push(L.g, L.x + (mv.x - L.x) * f, L.y + (mv.y - L.y) * f, size(e0, nat) * (1 - f * f), 1 - f * 0.5, wob - f * f * 9);
    } else {
      // merge: slides under the shell
      push(L.g, L.x + sx + (mv.x - L.x - sx) * f, L.y + sy + (mv.y - L.y - sy) * f, size(e0, nat) * (1 - 0.3 * f), 1 - f * f);
    }
  }
}

function fx(g: number, x: number, y: number, type: string, dur: number): number {
  if (noFx) return 0;
  const e = tileFx.get(`${g},${x},${y}`);
  if (!e || e.type !== type) return 0;
  const u = (now - e.t0) / dur;
  return u >= 0 && u < 1 ? 1 - u : 0;
}

function drawTile(g: number, x: number, y: number, tile: Tile, sx: number, sy: number, p: number, depth: number, phase: number): void {
  const cx = sx + p / 2;
  const cy = sy + p / 2;
  const fine = p >= 12;
  switch (tile.t) {
    case 'empty':
      return;
    case 'wall': {
      c.fillStyle = 'rgba(40,30,60,0.28)';
      rr(sx + p * 0.04, sy + p * 0.1, p * 0.92, p * 0.92, p * 0.16);
      c.fill();
      c.fillStyle = '#5b4a5e';
      rr(sx + p * 0.04, sy + p * 0.04, p * 0.92, p * 0.92, p * 0.16);
      c.fill();
      if (fine) {
        c.fillStyle = '#746079';
        rr(sx + p * 0.1, sy + p * 0.08, p * 0.8, p * 0.62, p * 0.12);
        c.fill();
      }
      return;
    }
    case 'belt': {
      const k = fx(g, x, y, 'place', 180);
      const pp = p * (1 - k * 0.18);
      drawBelt(sx + (p - pp) / 2, sy + (p - pp) / 2, pp, tile.d, !!tile.lock, phase, p >= 16 ? feedDir(g, x, y, tile.d) : tile.d);
      return;
    }
    case 'src': {
      const k = fx(g, x, y, 'spawn', 260);
      const col = TOY_COLORS[tile.color] ?? '#ccc';
      c.fillStyle = 'rgba(40,30,60,0.28)';
      rr(sx + p * 0.03, sy + p * 0.09, p * 0.94, p * 0.94, p * 0.2);
      c.fill();
      c.fillStyle = '#39314a';
      rr(sx + p * 0.03, sy + p * 0.03, p * 0.94, p * 0.94, p * 0.2);
      c.fill();
      c.fillStyle = col;
      c.globalAlpha = 0.35 + 0.4 * k;
      rr(sx + p * 0.12, sy + p * 0.12, p * 0.76, p * 0.76, p * 0.14);
      c.fill();
      c.globalAlpha = 1;
      if (fine) {
        c.fillStyle = '#fff4dc';
        arrowHead(cx + DX[tile.d] * p * 0.36, cy + DY[tile.d] * p * 0.36, tile.d, p * 0.09);
        c.strokeStyle = '#fff4dc';
        c.lineWidth = Math.max(1, p * 0.03);
        c.setLineDash([p * 0.06, p * 0.06]);
        circle(cx, cy, p * 0.3 * Math.pow(2, -(tile.e ?? 0)));
        c.stroke();
        c.setLineDash([]);
      }
      return;
    }
    case 'sink': {
      const k = fx(g, x, y, 'deliver', 700);
      const bad = fx(g, x, y, 'reject', 400);
      const s = 1 + k * 0.12;
      c.save();
      c.translate(cx, cy);
      c.scale(s, s);
      // A gift box seen from above, with the wanted toy drawn on the lid.
      c.fillStyle = bad > 0 ? '#c0392b' : '#2f7d5b';
      rr(-p * 0.47, -p * 0.47, p * 0.94, p * 0.94, p * 0.14);
      c.fill();
      c.fillStyle = '#1c2a2a';
      rr(-p * 0.37, -p * 0.37, p * 0.74, p * 0.74, p * 0.1);
      c.fill();
      if (fine) {
        c.strokeStyle = '#f4c22e';
        c.lineWidth = Math.max(1, p * 0.035);
        c.setLineDash([p * 0.07, p * 0.07]);
        c.lineDashOffset = -now * 0.02;
        rr(-p * 0.37, -p * 0.37, p * 0.74, p * 0.74, p * 0.1);
        c.stroke();
        c.setLineDash([]);
        c.globalAlpha = 0.45 + 0.15 * Math.sin(now * 0.004);
        const nat = native[g] ?? 0;
        drawToy(level.order, 0, 0, Math.min(0.5, 0.3 * Math.pow(2, -(level.order.e - nat))) * p);
        c.globalAlpha = 1;
        if (k > 0) {
          // the lid goes on, with its ribbon
          c.globalAlpha = Math.min(1, k * 2.2);
          c.fillStyle = '#2f7d5b';
          rr(-p * 0.4, -p * 0.4, p * 0.8, p * 0.8, p * 0.1);
          c.fill();
          c.fillStyle = '#f4c22e';
          c.fillRect(-p * 0.4, -p * 0.06, p * 0.8, p * 0.12);
          c.fillRect(-p * 0.06, -p * 0.4, p * 0.12, p * 0.8);
          for (const sgn of [-1, 1]) {
            c.beginPath();
            c.ellipse(sgn * p * 0.12, -p * 0.02, p * 0.12, p * 0.07, sgn * 0.6, 0, Math.PI * 2);
            c.fill();
          }
          c.globalAlpha = 1;
        }
      }
      c.restore();
      return;
    }
    case 'paint': {
      drawBelt(sx, sy, p, tile.d, true, phase);
      const col = TOY_COLORS[tile.color] ?? '#ccc';
      const k = fx(g, x, y, 'paint', 300);
      c.save();
      c.translate(cx, cy);
      c.rotate((tile.d * Math.PI) / 2);
      c.fillStyle = '#39314a';
      rr(-p * 0.16, -p * 0.5, p * 0.32, p * 0.2, p * 0.05);
      c.fill();
      rr(-p * 0.16, p * 0.3, p * 0.32, p * 0.2, p * 0.05);
      c.fill();
      c.fillStyle = col;
      rr(-p * (0.1 + k * 0.04), -p * 0.44, p * (0.2 + k * 0.08), p * 0.88, p * 0.08);
      c.globalAlpha = 0.85;
      c.fill();
      c.globalAlpha = 1;
      if (fine) {
        // drips
        c.fillStyle = col;
        for (let i = 0; i < 3; i++) {
          const u = (now * 0.0012 + i * 0.37) % 1;
          circle(p * 0.12 * (i - 1) * 0.6, -p * 0.3 + u * p * 0.6, p * 0.03 * (1 - u) + p * 0.012);
          c.fill();
        }
      }
      c.restore();
      return;
    }
    case 'nest': {
      const k = fx(g, x, y, 'nest', 260);
      const jam = fx(g, x, y, 'jam', 500);
      const s = 1 + k * 0.16 - jam * 0.05 * Math.sin(now * 0.08);
      c.save();
      c.translate(cx, cy);
      c.scale(s, 2 - s);
      c.rotate((tile.d * Math.PI) / 2);
      c.fillStyle = '#1f8a8a';
      rr(-p * 0.47, -p * 0.47, p * 0.94, p * 0.94, p * 0.22);
      c.fill();
      c.fillStyle = '#156a6c';
      circle(0, 0, p * 0.36);
      c.fill();
      if (fine) {
        // big hole at the back for the shell, small holes at the sides for the doll that goes inside
        c.fillStyle = '#fff4dc';
        arrowHead(p * 0.4, 0, 0, p * 0.08);
        c.strokeStyle = '#fff4dc';
        c.lineWidth = Math.max(1, p * 0.035);
        c.beginPath();
        c.arc(-p * 0.47, 0, p * 0.2, -Math.PI / 2, Math.PI / 2);
        c.stroke();
        c.beginPath();
        c.arc(0, -p * 0.47, p * 0.1, 0, Math.PI);
        c.stroke();
        c.beginPath();
        c.arc(0, p * 0.47, p * 0.1, Math.PI, Math.PI * 2);
        c.stroke();
        if (p >= 40) {
          // a big doll goes in at the back, a small one at either side; drawn upright whatever way the machine faces
          const mark = (mx: number, my: number, r: number): void => {
            c.save();
            c.translate(mx, my);
            c.rotate((-tile.d * Math.PI) / 2);
            c.scale(1 / s, 1 / (2 - s));
            c.globalAlpha = 0.55;
            c.fillStyle = '#fff4dc';
            c.beginPath();
            c.arc(0, -r * 0.45, r * 0.42, 0, Math.PI * 2);
            c.ellipse(0, r * 0.25, r * 0.7, r * 0.75, 0, 0, Math.PI * 2);
            c.fill();
            c.globalAlpha = 1;
            c.restore();
          };
          mark(-p * 0.3, 0, p * 0.12);
          mark(0, -p * 0.33, p * 0.06);
          mark(0, p * 0.33, p * 0.06);
        }
        if (jam > 0) {
          c.strokeStyle = '#ff5a4a';
          c.lineWidth = p * 0.07;
          c.beginPath();
          c.moveTo(-p * 0.2, -p * 0.2);
          c.lineTo(p * 0.2, p * 0.2);
          c.moveTo(p * 0.2, -p * 0.2);
          c.lineTo(-p * 0.2, p * 0.2);
          c.stroke();
        }
      }
      c.restore();
      return;
    }
    case 'flip': {
      drawBelt(sx, sy, p, tile.d, true, phase);
      return;
    }
    case 'tin':
    case 'tout': {
      const isIn = tile.t === 'tin';
      const col = isIn ? '#ff9b45' : '#5fd4ff';
      const k = fx(g, x, y, isIn ? 'tin' : 'tout', 450);
      c.fillStyle = 'rgba(40,30,60,0.28)';
      rr(sx + p * 0.03, sy + p * 0.09, p * 0.94, p * 0.94, p * 0.24);
      c.fill();
      c.fillStyle = '#1b1530';
      rr(sx + p * 0.03, sy + p * 0.03, p * 0.94, p * 0.94, p * 0.24);
      c.fill();
      const asleep = isIn && tickI + 1 - tile.k < 0;
      if (fine) {
        c.globalAlpha = asleep ? 0.35 : 1;
        swirl(cx, cy, p * (0.36 + k * 0.08), col, (isIn ? 1 : -1) * now * 0.004);
        c.globalAlpha = 1;
        c.fillStyle = col;
        if (isIn) {
          c.font = `700 ${Math.max(7, p * 0.2)}px system-ui, sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(`−${tile.k}`, cx, cy + p * 0.01);
        } else {
          arrowHead(cx + DX[tile.d] * p * 0.36, cy + DY[tile.d] * p * 0.36, tile.d, p * 0.09);
          // a clock whose hand runs backwards
          c.strokeStyle = col;
          c.lineWidth = Math.max(1, p * 0.03);
          const a = -now * 0.006;
          c.beginPath();
          c.moveTo(cx, cy);
          c.lineTo(cx + Math.cos(a) * p * 0.1, cy + Math.sin(a) * p * 0.1);
          c.stroke();
        }
      } else {
        c.fillStyle = col;
        circle(cx, cy, p * 0.3);
        c.fill();
      }
      if (isIn && !noFx && paradoxHold > 0 && tlm.missing && tlm.missing.pair === tile.pair && p > 16) {
        // the toy that should be going in right now, and is not there
        c.globalAlpha = 0.35 + 0.5 * Math.random();
        const nat = native[g] ?? 0;
        drawToy(tlm.missing.toy, cx + (Math.random() - 0.5) * p * 0.1, cy, 0.36 * Math.pow(2, -(tlm.missing.toy.e - nat)) * p);
        c.globalAlpha = 1;
        c.strokeStyle = '#ff3b4e';
        c.lineWidth = p * 0.09;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(cx - p * 0.3, cy - p * 0.3);
        c.lineTo(cx + p * 0.3, cy + p * 0.3);
        c.moveTo(cx + p * 0.3, cy - p * 0.3);
        c.lineTo(cx - p * 0.3, cy + p * 0.3);
        c.stroke();
      }
      return;
    }
    case 'door': {
      drawDoor(tile.lvl, sx, sy, p, depth, phase);
      return;
    }
    case 'box': {
      const inner = G(tile.g);
      const self = tile.g === g;
      c.fillStyle = self ? '#d88f4e' : '#c9a06c';
      rr(sx + p * 0.015, sy + p * 0.015, p * 0.97, p * 0.97, p * 0.07);
      c.fill();
      if (fine) {
        // tape
        c.fillStyle = self ? '#f0b36f' : '#e0bd8c';
        c.fillRect(sx + p * 0.015, cy - p * 0.05, p * 0.97, p * 0.1);
        c.fillRect(cx - p * 0.05, sy + p * 0.015, p * 0.1, p * 0.97);
      }
      const r = innerRect(inner, sx, sy, p);
      drawGrid(tile.g, r.x, r.y, r.q, depth + 1, phase);
      if (p >= 44 && p < 420) {
        // stencilled on the cardboard: what goes in comes out half the size
        c.fillStyle = 'rgba(70,40,20,0.75)';
        c.font = `800 ${p * 0.085}px system-ui, sans-serif`;
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillText('×½', sx + p * 0.045, sy + p * 0.06);
      }
      return;
    }
  }
}

const RIBBONS = ['#e5533a', '#3f84e0', '#a66bd6', '#f4c22e', '#e5533a', '#45b36b', '#ff9b45', '#1f8a8a'];
/** The level the camera is in while the hall is drawn around it, and what it needs to be drawn as usual. */
let liveDoor = -1;
let live: { view: View; cmds: Cmd[][]; tickI: number; tickF: number; hover: Hit | null } | null = null;
const worldCmds = new Map<World, { at: number; cmds: Cmd[][]; tickI: number; tickF: number }>();

/** A gift box in the hall, with its level running inside. */
function drawDoor(i: number, sx: number, sy: number, p: number, depth: number, phase: number): void {
  const w = worlds[i];
  if (!w) return;
  const ribbon = RIBBONS[i % RIBBONS.length] as string;
  c.fillStyle = '#c9a06c';
  rr(sx + p * 0.015, sy + p * 0.015, p * 0.97, p * 0.97, p * 0.07);
  c.fill();
  if (p < 10) return;
  c.fillStyle = ribbon;
  c.fillRect(sx + p * 0.015, sy + p * 0.5 - p * 0.045, p * 0.97, p * 0.09);
  c.fillRect(sx + p * 0.5 - p * 0.045, sy + p * 0.015, p * 0.09, p * 0.97);
  const inner = w.level.grids[0] as Grid;
  const r = innerRect(inner, sx, sy, p);
  // draw that level with its own toys and its own clock
  const saved = { level, tlm, native, cmds, tickI, tickF, view, noFx, hover };
  level = w.level;
  tlm = w.tlm;
  native = w.native;
  if (i === liveDoor && live) {
    view = live.view;
    cmds = live.cmds;
    tickI = live.tickI;
    tickF = live.tickF;
    hover = live.hover;
    noFx = false;
  } else {
    let e = worldCmds.get(w);
    if (!e || e.at !== now) {
      tickI = Math.min(w.level.day, Math.floor(w.ph));
      tickF = tickI >= w.level.day ? 0 : Math.max(0, Math.min(1, w.ph - tickI));
      buildCmds();
      e = { at: now, cmds, tickI, tickF };
      worldCmds.set(w, e);
    }
    cmds = e.cmds;
    tickI = e.tickI;
    tickF = e.tickF;
    view = { g: -1, p: Infinity, x0: 0, y0: 0 };
    hover = null;
    noFx = true;
  }
  drawGrid(0, r.x, r.y, r.q, depth + 1, i === liveDoor ? phase : tickF);
  ({ level, tlm, native, cmds, tickI, tickF, view, noFx, hover } = saved);
  const hp = HALL_POS[i] as [number, number];
  if (li < 0 && !busy && hover && hover.g === 0 && hover.x === hp[0] && hover.y === hp[1] && p >= 40) {
    // the gift box under the pointer lights up
    c.strokeStyle = '#fff6e2';
    c.lineWidth = Math.max(2, p * 0.02) * (1 + 0.25 * Math.sin(now * 0.008));
    rr(sx + p * 0.015, sy + p * 0.015, p * 0.97, p * 0.97, p * 0.07);
    c.stroke();
  }
  if (p >= 40 && p < 900) {
    // the number of the level on a tag, and a bow once it is solved
    const tx = sx + p * 0.09;
    const ty = sy + p * 0.09;
    c.fillStyle = store.solved[i] ? '#2f9d68' : '#fff6e2';
    circle(tx, ty, p * 0.075);
    c.fill();
    c.fillStyle = store.solved[i] ? '#fff' : '#3b2f4d';
    c.font = `800 ${p * 0.09}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(i + 1), tx, ty + p * 0.006);
    // what the level asks for, on a label at the other corner
    const ox = sx + p * 0.91;
    const oy = sy + p * 0.09;
    c.fillStyle = '#fff6e2';
    circle(ox, oy, p * 0.075);
    c.fill();
    drawToy(w.level.order, ox, oy, p * 0.052 * Math.min(1.25, Math.max(0.5, Math.pow(2, -w.level.order.e * 0.5))));
    if (store.solved[i]) {
      c.fillStyle = ribbon;
      c.strokeStyle = '#2a2233';
      c.lineWidth = Math.max(1, p * 0.012);
      for (const sgn of [-1, 1]) {
        c.beginPath();
        c.ellipse(sx + p * 0.5 + sgn * p * 0.07, sy + p * 0.045, p * 0.07, p * 0.04, sgn * 0.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      circle(sx + p * 0.5, sy + p * 0.05, p * 0.028);
      c.fill();
      c.stroke();
    }
  }
}

function drawGrid(g: number, x0: number, y0: number, p: number, depth: number, phase: number): void {
  const grid = G(g);
  const gw = p * grid.w;
  const gh = p * grid.h;
  if (x0 > W || y0 > H || x0 + gw < 0 || y0 + gh < 0) return;
  const floor = FLOORS[(native[g] ?? 0) % FLOORS.length] as string[];
  if (p < 1.6 || depth > 9) {
    c.fillStyle = floor[1] as string;
    c.fillRect(x0, y0, gw, gh);
    return;
  }
  // frame
  c.fillStyle = '#3b2f4d';
  rr(x0 - p * 0.14, y0 - p * 0.14, gw + p * 0.28, gh + p * 0.28, p * 0.2);
  c.fill();
  c.fillStyle = floor[0] as string;
  c.fillRect(x0, y0, gw, gh);
  const xa = Math.max(0, Math.floor(-x0 / p));
  const xb = Math.min(grid.w - 1, Math.floor((W - x0) / p));
  const ya = Math.max(0, Math.floor(-y0 / p));
  const yb = Math.min(grid.h - 1, Math.floor((H - y0) / p));
  if (p >= 5) {
    c.fillStyle = floor[1] as string;
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) if ((x + y) & 1) c.fillRect(x0 + x * p, y0 + y * p, p, p);
  }
  // doors on the four sides of a room that sits in a box
  if (grid.parent && p >= 5) {
    for (let d = 0; d < 4; d++) {
      const pc = portCell(grid, d as Dir);
      const px = x0 + (pc.x + 0.5) * p + DX[d as Dir] * p * 0.5;
      const py = y0 + (pc.y + 0.5) * p + DY[d as Dir] * p * 0.5;
      c.fillStyle = floor[0] as string;
      if (d % 2 === 0) c.fillRect(px - p * 0.15, py - p * 0.36, p * 0.3, p * 0.72);
      else c.fillRect(px - p * 0.36, py - p * 0.15, p * 0.72, p * 0.3);
      c.fillStyle = '#f4c22e';
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.004 + d);
      c.globalAlpha = 0.5 + 0.3 * pulse;
      circle(px, py, p * 0.06);
      c.fill();
      c.globalAlpha = 1;
      if (p >= 40 && p < 700) {
        // on the frame next to each door: what leaves through it doubles
        c.fillStyle = 'rgba(70,40,20,0.8)';
        c.font = `800 ${p * 0.2}px system-ui, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('×2', px + DX[d as Dir] * p * 0.5, py + DY[d as Dir] * p * 0.5);
      }
    }
  }
  // In the rooms around the one the camera is in, boxes are drawn last, so that a toy out there never covers the view.
  const outer = p > view.p * 1.5;
  const later: [number, number, Tile][] = [];
  for (let y = ya; y <= yb; y++)
    for (let x = xa; x <= xb; x++) {
      const tile = tileAt(grid, x, y);
      if (tile.t === 'empty') continue;
      if (outer && tile.t === 'box') later.push([x, y, tile]);
      else drawTile(g, x, y, tile, x0 + x * p, y0 + y * p, p, depth, phase);
    }
  // the lamp's advice: belts drawn in light, to be laid by hand
  if (!noFx && p >= 10)
    for (const q of hintList) {
      if (q.g !== g) continue;
      const hx = x0 + q.x * p;
      const hy = y0 + q.y * p;
      const pulse = 0.55 + 0.25 * Math.sin(now * 0.006 - (q.x + q.y) * 0.7);
      c.globalAlpha = pulse;
      c.fillStyle = '#ffe27a';
      rr(hx + p * 0.14, hy + p * 0.14, p * 0.72, p * 0.72, p * 0.16);
      c.fill();
      c.fillStyle = '#8a5a00';
      arrowHead(hx + p / 2, hy + p / 2, q.d, p * 0.2);
      c.globalAlpha = 1;
    }
  // hover
  if (hover && !noFx && hover.g === g && p >= 10 && p < 420) {
    const hx = x0 + hover.x * p;
    const hy = y0 + hover.y * p;
    c.strokeStyle = tool === 'erase' ? '#ff6b5a' : '#ffffff';
    c.globalAlpha = 0.75;
    c.lineWidth = Math.max(1.5, p * 0.04);
    rr(hx + p * 0.04, hy + p * 0.04, p * 0.92, p * 0.92, p * 0.14);
    c.stroke();
    c.globalAlpha = 1;
  }
  // toys
  const list = cmds[g];
  if (list && p >= 2.5)
    for (const m of list) {
      const px = x0 + (m.x + 0.5) * p;
      const py = y0 + (m.y + 0.5) * p;
      const r = m.s * p;
      if (px < -r || py < -r || px > W + r || py > H + r) continue;
      c.globalAlpha = Math.max(0, Math.min(1, m.alpha));
      if (m.ghost && r > 5) {
        // toys that came from the future shimmer
        c.strokeStyle = '#5fd4ff';
        c.lineWidth = Math.max(1, r * 0.1);
        c.setLineDash([r * 0.3, r * 0.3]);
        c.lineDashOffset = now * 0.03;
        circle(px, py, r * 1.22);
        c.stroke();
        c.setLineDash([]);
      }
      if (r > 5) {
        c.fillStyle = 'rgba(30,20,50,0.18)';
        c.beginPath();
        c.ellipse(px, py + r * 0.85, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
        c.fill();
      }
      const su = (now - surpriseAt) / 700;
      if (!noFx && !m.ghost && su >= 0 && su < 1 && r > 7) {
        // it has just seen itself delivered
        const hop = Math.sin(su * Math.PI) * r * 0.5;
        c.fillStyle = '#fff6e2';
        circle(px + r * 0.8, py - r * 1.1 - hop, r * 0.36);
        c.fill();
        c.fillStyle = '#2a2233';
        c.font = `900 ${r * 0.5}px system-ui, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('?!', px + r * 0.8, py - r * 1.08 - hop);
        c.translate(0, -hop);
        lookDir = m.look;
        blinkId = -1;
        drawToy(m.toy, px, py, r, m.rot);
        c.translate(0, hop);
        lookDir = -1;
        c.globalAlpha = 1;
        continue;
      }
      if (m.stuck && r > 9) {
        // a small red flag over a toy that cannot go on
        const bob = Math.sin(now * 0.008 + m.id) * r * 0.08;
        c.fillStyle = '#e5533a';
        circle(px + r * 0.75, py - r * 0.95 + bob, r * 0.3);
        c.fill();
        c.fillStyle = '#fff';
        c.fillRect(px + r * 0.71, py - r * 1.12 + bob, r * 0.08, r * 0.22);
        c.fillRect(px + r * 0.71, py - r * 0.86 + bob, r * 0.08, r * 0.08);
      }
      lookDir = m.look;
      blinkId = m.id;
      drawToy(m.toy, px, py, r, m.rot);
      lookDir = -1;
      blinkId = -1;
      c.globalAlpha = 1;
    }
  for (const [x, y, tile] of later) drawTile(g, x, y, tile, x0 + x * p, y0 + y * p, p, depth, phase);
  // sparks
  if (p >= 8 && !noFx)
    for (const q of parts) {
      if (q.g !== g) continue;
      const a = q.life / q.max;
      c.globalAlpha = Math.max(0, a);
      c.fillStyle = q.color;
      circle(x0 + (q.x + 0.5) * p, y0 + (q.y + 0.5) * p, q.size * p * (0.4 + 0.6 * a));
      c.fill();
    }
  c.globalAlpha = 1;
}

// ---------------------------------------------------------------- effects

function burst(g: number, x: number, y: number, color: string, n: number, speed = 1.6, size = 0.07): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    parts.push({ g, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.3, max: 0.8, color, size: size * (0.6 + Math.random() * 0.8) });
  }
}

function fire(ev: Ev): void {
  const k = `${ev.g},${ev.x},${ev.y}`;
  tileFx.set(k, { t0: now, type: ev.type });
  switch (ev.type) {
    case 'deliver':
      if (ev.ghost) surpriseAt = now;
      if ((ev.toy?.e ?? 0) < 0) shake = 1;
      sfx.deliver(ev.toy?.e ?? 0);
      buzz(12);
      burst(ev.g, ev.x, ev.y, '#f4c22e', 14);
      burst(ev.g, ev.x, ev.y, '#ffffff', 6, 1, 0.05);
      break;
    case 'reject':
      sfx.reject();
      burst(ev.g, ev.x, ev.y, '#ff5a4a', 8, 1.2);
      break;
    case 'nest':
      sfx.nest();
      burst(ev.g, ev.x, ev.y, '#7fe3e3', 8, 1.2);
      break;
    case 'jam':
      shake = Math.max(shake, 0.5);
      sfx.jam();
      buzz(30);
      burst(ev.g, ev.x, ev.y, '#ff5a4a', 10, 2);
      break;
    case 'paint':
      sfx.paint();
      burst(ev.g, ev.x, ev.y, TOY_COLORS[ev.toy?.color ?? 0] ?? '#fff', 9, 1.1);
      break;
    case 'tin':
      sfx.tin();
      burst(ev.g, ev.x, ev.y, '#ff9b45', 12, 1.4);
      break;
    case 'tout':
      sfx.tout();
      burst(ev.g, ev.x, ev.y, '#5fd4ff', 12, 1.4);
      break;
    case 'shrink':
      sfx.shrink();
      burst(ev.g, ev.x, ev.y, '#ffffff', 5, 0.8, 0.04);
      break;
    case 'grow':
      shake = Math.max(shake, 0.35);
      sfx.grow();
      burst(ev.g, ev.x, ev.y, '#ffffff', 8, 1.6, 0.08);
      break;
    case 'spawn':
      break;
  }
}

function celebrate(): void {
  celebrated = true;
  winAt = now;
  store.solved[li] = true;
  // fewest belts this level was ever done with
  const best = (store.best ??= []);
  const used = playerBelts();
  if (!(best[li] as number | undefined) || used < (best[li] as number)) best[li] = used;
  save();
  sfx.win();
  buzz([20, 40, 20, 40, 60]);
  for (let i = 0; i < 90; i++)
    confetti.push({
      x: W / 2 + (Math.random() - 0.5) * W * 0.5,
      y: H * 0.45 + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 700,
      vy: -250 - Math.random() * 550,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 12,
      color: TOY_COLORS[1 + Math.floor(Math.random() * 5)] ?? '#fff',
      life: 2.4 + Math.random(),
      toy: i % 9 === 0 ? level.order : null,
    });
}

// ---------------------------------------------------------------- HUD

function panel(x: number, y: number, w: number, h: number, fill = '#fff6e2'): void {
  c.fillStyle = 'rgba(0,0,0,0.25)';
  rr(x + 2, y + 4, w, h, 12);
  c.fill();
  c.fillStyle = fill;
  rr(x, y, w, h, 12);
  c.fill();
}

/** On narrow screens the badge covers the top edge, so the cards start below it. */
const narrow = (): boolean => W < 900;
const hudTop = (): number => (narrow() ? 40 : 14);

function drawOrder(): void {
  const x = 14;
  const y = hudTop();
  const w = 168;
  const h = 96;
  c.save();
  const u = Math.max(0, Math.min(1, (now - enteredAt) / 450));
  const slide = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
  c.translate(x + w / 2 - (1 - slide) * 260, y + h / 2);
  c.rotate(-0.025 - (1 - slide) * 0.3);
  c.translate(-w / 2, -h / 2);
  panel(0, 0, w, h);
  // clip of the clipboard
  c.fillStyle = '#8c7a96';
  rr(w / 2 - 22, -7, 44, 16, 5);
  c.fill();
  // the toy, against a dashed outline of full size
  const cx = 46;
  const cy = 52;
  const full = 30;
  c.strokeStyle = '#b9a98f';
  c.lineWidth = 1.5;
  c.setLineDash([4, 4]);
  circle(cx, cy, full + 4);
  c.stroke();
  c.setLineDash([]);
  const r = Math.min(36, full * Math.pow(2, -level.order.e));
  drawToy(level.order, cx, cy, Math.max(3, r), Math.sin(now * 0.002) * 0.06);
  const lab = sizeLabel(level.order.e);
  if (lab) {
    c.fillStyle = '#5b4a5e';
    c.font = '800 20px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(lab, cx + 34, cy + 26);
  }
  // belts laid, and the fewest it was ever done with
  const used = playerBelts();
  const rec = store.best?.[li];
  if (used > 0 || rec) {
    drawBelt(98, 70, 16, 0, false, 0);
    c.fillStyle = '#5b4a5e';
    c.font = '700 13px system-ui, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(String(used), 118, 79);
    if (rec) {
      c.fillStyle = '#b98a0f';
      c.fillText(`★${rec}`, 118 + c.measureText(String(used)).width + 5, 79);
    }
  }
  // one circle per toy wanted
  const have = Math.min(level.need, tlm.consistent ? (tlm.delivered[tickI] ?? 0) : 0);
  for (let i = 0; i < level.need; i++) {
    const px = 104 + (i % 3) * 22;
    const py = 40 + Math.floor(i / 3) * 22;
    c.fillStyle = i < have ? '#2f9d68' : '#e3d6bb';
    circle(px, py, 8);
    c.fill();
    if (i < have) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(px - 4, py);
      c.lineTo(px - 1, py + 3);
      c.lineTo(px + 4, py - 3);
      c.stroke();
    }
  }
  c.restore();
}

function drawButton(b: Btn, active: boolean, draw: (cx: number, cy: number, s: number) => void, fill = '#fff6e2'): void {
  buttons.push(b);
  c.fillStyle = 'rgba(0,0,0,0.25)';
  rr(b.x + 1, b.y + 3, b.w, b.h, 10);
  c.fill();
  c.fillStyle = active ? '#f4c22e' : fill;
  rr(b.x, b.y, b.w, b.h, 10);
  c.fill();
  draw(b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h));
}

/** The loudspeaker, in the corner of the level and of the hall. */
function drawMute(): void {
  drawButton({ id: 'mute', x: W - 54, y: H - 62, w: 40, h: 46 }, false, (cx, cy) => {
    c.fillStyle = '#5b4a5e';
    c.beginPath();
    c.moveTo(cx - 10, cy - 4);
    c.lineTo(cx - 4, cy - 4);
    c.lineTo(cx + 3, cy - 10);
    c.lineTo(cx + 3, cy + 10);
    c.lineTo(cx - 4, cy + 4);
    c.lineTo(cx - 10, cy + 4);
    c.closePath();
    c.fill();
    c.strokeStyle = sfx.muted ? '#e5533a' : '#5b4a5e';
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    if (sfx.muted) {
      c.moveTo(cx + 6, cy - 5);
      c.lineTo(cx + 13, cy + 5);
      c.moveTo(cx + 13, cy - 5);
      c.lineTo(cx + 6, cy + 5);
    } else c.arc(cx + 3, cy, 8, -0.8, 0.8);
    c.stroke();
  });
}

function drawHallHud(): void {
  buttons = [];
  drawMute();
  // every order done: the factory keeps throwing a quiet party
  const allDone = LEVELS.every((_, i) => store.solved[i]);
  if (allDone && !busy && confetti.length < 60 && Math.random() < 0.12)
    confetti.push({
      x: Math.random() * W,
      y: -20,
      vx: (Math.random() - 0.5) * 60,
      vy: 40 + Math.random() * 80,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 6,
      color: TOY_COLORS[1 + Math.floor(Math.random() * 5)] ?? '#fff',
      life: 7 + Math.random() * 2,
      slow: true,
      toy: Math.random() < 0.12 ? ((worlds[Math.floor(Math.random() * LEVELS.length)] as World).level.order) : null,
    });
  // the name of the place, painted over the hall
  if (view.g === 0 && view.p > 60 && view.p < Math.max(W, H)) {
    c.fillStyle = allDone ? '#f4c22e' : '#fff6e2';
    c.globalAlpha = Math.max(0, Math.min(1, 2.4 - (1.4 * view.p) / fitView(0).p)) * (busy ? 0.4 : 1);
    c.font = `800 ${Math.min(view.p * 0.14, W * 0.045)}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(allDone ? '★ GOLDBERG’S TOY FACTORY ★' : 'GOLDBERG’S TOY FACTORY', view.x0 + view.p * 1.5, view.y0 - Math.min(view.p * 0.2, 34));
    c.globalAlpha = 1;
  }
  const fit = fitView(0);
  if (!tween && (Math.abs(view.p / fit.p - 1) > 0.08 || Math.abs(view.x0 - fit.x0) > 30 || Math.abs(view.y0 - fit.y0) > 30))
    drawButton({ id: 'out', x: 16, y: hudTop(), w: 40, h: 40 }, false, (cx, cy) => {
      c.strokeStyle = '#5b4a5e';
      c.lineWidth = 3;
      c.lineCap = 'round';
      circle(cx - 2, cy - 2, 9);
      c.stroke();
      c.beginPath();
      c.moveTo(cx + 5, cy + 5);
      c.lineTo(cx + 12, cy + 12);
      c.moveTo(cx - 6, cy - 2);
      c.lineTo(cx + 2, cy - 2);
      c.stroke();
    });
}

function drawHud(): void {
  if (li < 0) {
    drawHallHud();
    return;
  }
  buttons = [];
  drawOrder();
  // level row
  const lx = 16;
  const ly = hudTop() + 110;
  for (let i = 0; i < LEVELS.length; i++) {
    const b: Btn = { id: `lvl${i}`, x: lx + i * 23, y: ly, w: 20, h: 24 };
    buttons.push(b);
    c.fillStyle = i === li ? '#f4c22e' : store.solved[i] ? '#2f9d68' : '#4b3f60';
    rr(b.x, b.y, b.w, b.h, 6);
    c.fill();
    c.fillStyle = i === li ? '#2a2233' : '#fff6e2';
    c.font = '700 13px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(i + 1), b.x + 10, b.y + 13);
  }
  // tools
  const ty = H - 62;
  drawButton({ id: 'belt', x: 14, y: ty, w: 46, h: 46 }, tool === 'belt', (cx, cy) => {
    drawBelt(cx - 15, cy - 15, 30, 0, false, (now * 0.002) % 1);
  });
  drawButton({ id: 'erase', x: 66, y: ty, w: 46, h: 46 }, tool === 'erase', (cx, cy) => {
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.6);
    c.fillStyle = '#ef7d8d';
    rr(-14, -8, 18, 16, 3);
    c.fill();
    c.fillStyle = '#5b4a5e';
    rr(2, -8, 12, 16, 3);
    c.fill();
    c.restore();
  });
  drawButton({ id: 'undo', x: 118, y: ty, w: 46, h: 46 }, false, (cx, cy) => {
    c.strokeStyle = undo.length ? '#5b4a5e' : '#cfc3ab';
    c.fillStyle = c.strokeStyle;
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(cx + 1, cy + 2, 10, -Math.PI * 0.9, Math.PI * 0.5);
    c.stroke();
    arrowHead(cx - 10, cy - 4, 3.3, 6);
  });
  drawButton({ id: 'clear', x: 170, y: ty, w: 46, h: 46 }, false, (cx, cy) => {
    // a broom
    c.save();
    c.translate(cx, cy);
    c.rotate(0.7);
    c.fillStyle = playerBelts() ? '#5b4a5e' : '#cfc3ab';
    rr(-2, -17, 4, 20, 2);
    c.fill();
    c.fillStyle = playerBelts() ? '#e0a23a' : '#e3d6bb';
    c.beginPath();
    c.moveTo(-5, 2);
    c.lineTo(5, 2);
    c.lineTo(9, 15);
    c.lineTo(-9, 15);
    c.closePath();
    c.fill();
    c.restore();
  });
  const shown = worldOf(li).hints ?? 0;
  const total = (WAYS[li] ?? []).length;
  drawButton({ id: 'hint', x: 222, y: ty, w: 46, h: 46 }, false, (cx, cy) => {
    // a lamp, lit while it has more to show
    const lit = shown < total;
    c.fillStyle = lit ? '#f4c22e' : '#d9cdb4';
    circle(cx, cy - 4, 10);
    c.fill();
    c.fillStyle = '#5b4a5e';
    rr(cx - 5, cy + 6, 10, 7, 2);
    c.fill();
    if (lit) {
      c.strokeStyle = '#f4c22e';
      c.lineWidth = 2;
      c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i * Math.PI) / 4;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * 14, cy - 4 + Math.sin(a) * 14);
        c.lineTo(cx + Math.cos(a) * 18, cy - 4 + Math.sin(a) * 18);
        c.stroke();
      }
    }
  });
  // zoom out
  const fitRoot = fitView(view.g);
  const atRoot = view.g === 0 && Math.abs(view.p / fitRoot.p - 1) < 0.2 && Math.abs(view.x0 - fitRoot.x0) < 40 && Math.abs(view.y0 - fitRoot.y0) < 40;
  if (!tween && atRoot)
    drawButton({ id: 'out', x: 16, y: hudTop() + 144, w: 40, h: 40 }, false, (cx, cy) => {
      // the hall: nine boxes
      for (let i = 0; i < 9; i++) {
        c.fillStyle = i === 4 ? '#d88f4e' : '#5b4a5e';
        rr(cx - 12 + (i % 3) * 8.5, cy - 12 + Math.floor(i / 3) * 8.5, 7, 7, 1.5);
        c.fill();
      }
    });
  else if (!tween)
    drawButton({ id: 'out', x: 16, y: hudTop() + 144, w: 40, h: 40 }, false, (cx, cy) => {
      c.strokeStyle = '#5b4a5e';
      c.lineWidth = 3;
      c.lineCap = 'round';
      circle(cx - 2, cy - 2, 9);
      c.stroke();
      c.beginPath();
      c.moveTo(cx + 5, cy + 5);
      c.lineTo(cx + 12, cy + 12);
      c.moveTo(cx - 6, cy - 2);
      c.lineTo(cx + 2, cy - 2);
      c.stroke();
    });
  drawMute();
  drawTimeline();
  // next
  if (celebrated) {
    const s = 1 + 0.08 * Math.sin(now * 0.008);
    const appear = Math.min(1, (now - winAt) / 400);
    const bw = 76 * s * appear;
    const b: Btn = { id: 'next', x: 196, y: hudTop() + 12, w: 76, h: 72 };
    buttons.push(b);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    rr(b.x + 38 - bw / 2 + 2, b.y + 36 - (72 * s * appear) / 2 + 4, bw, 72 * s * appear, 16);
    c.fill();
    c.fillStyle = '#2f9d68';
    rr(b.x + 38 - bw / 2, b.y + 36 - (72 * s * appear) / 2, bw, 72 * s * appear, 16);
    c.fill();
    c.fillStyle = '#fff';
    arrowHead(b.x + 38, b.y + 36, 0, 18 * s * appear);
  }
}

function timelineRect(): { x: number; y: number; w: number; h: number } {
  if (narrow()) return { x: 118, y: H - 116, w: W - 132, h: 38 };
  const left = 280 + 104;
  const ww = Math.min(620, W - left - 70);
  return { x: Math.max(left, (W - ww) / 2 + 26), y: H - 58, w: ww, h: 38 };
}

function drawTimeline(): void {
  const r = timelineRect();
  if (r.w < 60) return;
  const T = level.day;
  drawButton({ id: 'fast', x: r.x - 52, y: r.y - 4, w: 46, h: 46 }, fast, (cx, cy) => {
    c.fillStyle = '#5b4a5e';
    arrowHead(cx - 6, cy, 0, 8);
    arrowHead(cx + 7, cy, 0, 8);
  });
  drawButton({ id: 'play', x: r.x - 104, y: r.y - 4, w: 46, h: 46 }, false, (cx, cy) => {
    c.fillStyle = '#5b4a5e';
    if (playing) {
      rr(cx - 9, cy - 10, 6, 20, 2);
      c.fill();
      rr(cx + 3, cy - 10, 6, 20, 2);
      c.fill();
    } else arrowHead(cx + 1, cy, 0, 11);
  });
  buttons.push({ id: 'time', x: r.x - 4, y: r.y - 16, w: r.w + 8, h: r.h + 26 });
  const jit = glitch > 0 ? (Math.random() - 0.5) * 10 * glitch : 0;
  panel(r.x + jit, r.y, r.w, r.h, tlm.consistent ? '#fff6e2' : '#ffd9d2');
  const px = (t: number): number => r.x + 12 + ((r.w - 24) * t) / T + jit;
  // ruler
  for (let t = 0; t <= T; t++) {
    c.fillStyle = '#b9a98f';
    const big = t % 4 === 0;
    c.fillRect(px(t) - 0.75, r.y + r.h - (big ? 14 : 8), 1.5, big ? 10 : 4);
  }
  // deliveries and rejects
  for (let t = 1; t <= T; t++) {
    const d = (tlm.delivered[t] ?? 0) - (tlm.delivered[t - 1] ?? 0);
    const b = (tlm.rejected[t] ?? 0) - (tlm.rejected[t - 1] ?? 0);
    if (d > 0 && tlm.consistent) {
      c.fillStyle = t <= ph ? '#2f9d68' : '#a9d9c1';
      circle(px(t), r.y + 11, 5);
      c.fill();
    }
    if (b > 0) {
      c.strokeStyle = t <= ph ? '#e5533a' : '#f0b2a8';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(px(t) - 3.5, r.y + 7.5);
      c.lineTo(px(t) + 3.5, r.y + 14.5);
      c.moveTo(px(t) + 3.5, r.y + 7.5);
      c.lineTo(px(t) - 3.5, r.y + 14.5);
      c.stroke();
    }
  }
  // jumps back in time, drawn as arcs over the ruler
  if (!tlm.consistent) {
    // the loop that does not close
    for (const s of tlm.arrivals) {
      const a = px(Math.min(T, s.from));
      const b = px(Math.max(0, s.tick));
      c.strokeStyle = '#ff3b4e';
      c.lineWidth = 2.5;
      c.setLineDash([3, 6]);
      c.beginPath();
      c.moveTo(a, r.y);
      c.quadraticCurveTo((a + b) / 2, r.y - Math.min(34, 10 + Math.abs(a - b) * 0.18) * 2, b, r.y);
      c.stroke();
      c.setLineDash([]);
    }
    const x = px(tlm.paradoxAt);
    c.strokeStyle = '#ff3b4e';
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 6, r.y + 5);
    c.lineTo(x + 6, r.y + 17);
    c.moveTo(x + 6, r.y + 5);
    c.lineTo(x - 6, r.y + 17);
    c.stroke();
  }
  for (const s of tlm.consistent ? tlm.sends : []) {
    const a = px(s.from);
    const b = px(Math.max(0, s.tick));
    const mid = (a + b) / 2;
    const hgt = Math.min(34, 10 + Math.abs(a - b) * 0.18);
    const g = c.createLinearGradient(a, 0, b, 0);
    g.addColorStop(0, '#ff9b45');
    g.addColorStop(1, '#5fd4ff');
    c.strokeStyle = g;
    c.lineWidth = 2.5;
    c.setLineDash([5, 4]);
    c.lineDashOffset = -now * 0.03;
    c.beginPath();
    c.moveTo(a, r.y);
    c.quadraticCurveTo(mid, r.y - hgt * 2, b, r.y);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#5fd4ff';
    arrowHead(b, r.y - 1, 1.25, 5);
  }
  if (tlm.winTick > 0 && tlm.consistent) {
    c.fillStyle = '#f4c22e';
    const x = px(tlm.winTick);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 ? 4 : 9;
      c.lineTo(x + Math.cos(a) * rad, r.y + 11 + Math.sin(a) * rad);
    }
    c.closePath();
    c.fill();
  }
  // playhead
  const hx = px(Math.min(T, ph));
  c.fillStyle = '#2a2233';
  c.fillRect(hx - 1.5, r.y - 3, 3, r.h + 6);
  circle(hx, r.y - 5, 6);
  c.fill();
  c.fillStyle = '#f4c22e';
  circle(hx, r.y - 5, 2.5);
  c.fill();
}


function drawHints(): void {
  if (li < 0 || (touched && playerBelts() > 0)) return;
  // Before anything is built: a finger drags a belt out of the source.
  const grid = G(0);
  for (let y = 0; y < grid.h; y++)
    for (let x = 0; x < grid.w; x++) {
      const tl = tileAt(grid, x, y);
      if (tl.t !== 'src' || playerBelts() > 0) continue;
      const cs = cellScreen(0, x, y);
      if (!cs || cs.p < 30) continue;
      const u = (now * 0.0006) % 1;
      const len = cs.p * 2.4;
      const e = u < 0.75 ? u / 0.75 : 1;
      const px = cs.x + DX[tl.d] * (cs.p * 0.9 + len * e);
      const py = cs.y + DY[tl.d] * (cs.p * 0.9 + len * e);
      c.globalAlpha = u < 0.75 ? 0.9 : 0.9 * (1 - (u - 0.75) / 0.25);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.setLineDash([2, 10]);
      c.beginPath();
      c.moveTo(cs.x + DX[tl.d] * cs.p * 0.9, cs.y + DY[tl.d] * cs.p * 0.9);
      c.lineTo(px, py);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#ffffff';
      circle(px, py, 9);
      c.fill();
      c.strokeStyle = '#2a2233';
      c.lineWidth = 2;
      c.stroke();
      c.globalAlpha = 1;
      return;
    }
}

/** Everything outside the room the camera is in gets dimmer, more so when that room fits the screen. */
function drawSpotlight(): void {
  const grid = G(view.g);
  if (!grid.parent && view.g !== 0) return;
  const fit = fitView(view.g).p;
  const k = Math.abs(Math.log(view.p / fit));
  const a = Math.max(0, 0.6 * (1 - k / 1.1));
  if (a <= 0.01) return;
  const m = view.p * 0.14;
  c.fillStyle = `rgba(30,22,48,${a})`;
  c.beginPath();
  c.rect(0, 0, W, H);
  c.rect(view.x0 - m, view.y0 - m, view.p * grid.w + 2 * m, view.p * grid.h + 2 * m);
  c.fill('evenodd');
}

function drawTrophy(): void {
  // The finished toy, held up; a matryoshka opens and its dolls line up.
  const t = (now - winAt) / 1000;
  if (!celebrated || t > 3) return;
  const chain: Toy[] = [];
  for (let q: Toy | null = level.order; q; q = q.inner) chain.push({ ...q, inner: null });
  const fade = t > 2.4 ? Math.max(0, 1 - (t - 2.4) / 0.6) : 1;
  const base = Math.min(64, W * 0.09) * Math.min(1.5, Math.pow(2, -level.order.e));
  const gap = base * 1.9;
  const total = gap * (chain.length - 1);
  chain.forEach((toy, i) => {
    const u = Math.max(0, Math.min(1, (t - i * 0.28) / 0.35));
    if (u <= 0) return;
    const pop = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
    const r = base * Math.pow(2, -(toy.e - level.order.e)) * pop;
    const x = W / 2 - total / 2 + i * gap * u + (1 - u) * (i > 0 ? -gap * 0.3 : 0);
    const y = H * 0.36 + base - r - Math.abs(Math.sin(t * 5 + i)) * 10 * fade;
    c.globalAlpha = fade;
    c.fillStyle = 'rgba(255,246,226,0.92)';
    circle(x, y, r * 1.35);
    c.fill();
    drawToy(toy, x, y, r, Math.sin(t * 6 + i) * 0.12);
  });
  c.globalAlpha = 1;
}

function drawBoxHint(): void {
  // A ring pulses on a box that has nothing built in it yet.
  if (tween) return;
  if (li < 0) {
    // in the hall: on the first gift box that is not done
    const i = LEVELS.findIndex((_, k) => !store.solved[k]);
    if (i < 0 || view.g !== 0) return;
    const [dx, dy] = HALL_POS[i] as [number, number];
    const u = (now * 0.001) % 1;
    c.strokeStyle = '#ffffff';
    c.globalAlpha = 1 - u;
    c.lineWidth = 3;
    circle(view.x0 + (dx + 0.5) * view.p, view.y0 + (dy + 0.5) * view.p, view.p * (0.5 + u * 0.25));
    c.stroke();
    c.globalAlpha = 1;
    return;
  }
  const grid = G(view.g);
  for (let y = 0; y < grid.h; y++)
    for (let x = 0; x < grid.w; x++) {
      const tl = tileAt(grid, x, y);
      if (tl.t !== 'box' || playerBelts(tl.g) > 0) continue;
      const u = (now * 0.001) % 1;
      const cx = view.x0 + (x + 0.5) * view.p;
      const cy = view.y0 + (y + 0.5) * view.p;
      c.strokeStyle = '#ffffff';
      c.globalAlpha = 1 - u;
      c.lineWidth = 3;
      circle(cx, cy, view.p * (0.5 + u * 0.5));
      c.stroke();
      c.globalAlpha = 1;
    }
}

// ---------------------------------------------------------------- frame

let prevTime = 0;
function frame(time: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (time - prevTime) / 1000 || 0);
  prevTime = time;
  now = time;
  const T = level.day;

  // camera
  if (tween) {
    tween.t += dt / tween.dur;
    if (tween.t >= 1) {
      view = tween.to;
      const done = tween.done;
      tween = null;
      if (done) done();
      else normalizeView();
    } else view = lerpView(tween.from, tween.to, tween.t);
  }

  // time
  if (playing && !scrubbing) {
    if (!tlm.consistent) {
      // A day that cannot happen: it runs up to the contradiction, tears, and starts again.
      const stop = Math.min(T, tlm.paradoxAt + 2);
      if (ph < stop) ph += ((dt * 1000) / TICK_MS) * (fast ? 3 : 1);
      else {
        if (paradoxHold === 0) {
          sfx.paradox();
          buzz([60, 30, 60, 30, 120]);
        }
        paradoxHold += dt;
        glitch = 1;
        if (paradoxHold > 1.1) {
          paradoxHold = 0;
          ph = 0;
          lastTick = 0;
        }
      }
    } else {
      ph += ((dt * 1000) / TICK_MS) * (fast ? 3 : 1);
      if (ph > T + 1.5) {
        ph = 0;
        lastTick = 0;
      }
    }
  }
  glitch = Math.max(0, glitch - dt * 2.5);
  shake = Math.max(0, shake - dt * 3);
  const nt = Math.min(T, Math.floor(ph));
  if (nt !== lastTick) {
    if (nt === T && lastTick === T - 1 && !scrubbing && tlm.consistent && li >= 0) sfx.bell();
    if (nt === lastTick + 1 && !scrubbing) {
      for (const ev of tlm.events[nt] ?? []) fire(ev);
      if (li >= 0) sfx.tick(nt, li, !tlm.consistent);
    } else if (scrubbing && li >= 0) sfx.tick(nt, li, !tlm.consistent);
    lastTick = nt;
  }
  tickI = nt;
  tickF = nt >= T ? 0 : Math.max(0, Math.min(1, ph - nt));
  if (tlm.consistent && tlm.winTick > 0 && ph >= tlm.winTick && !celebrated && !scrubbing) celebrate();

  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i] as Part;
    q.life -= dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vx *= 0.93;
    q.vy *= 0.93;
    if (q.life <= 0) parts.splice(i, 1);
  }

  // draw
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = BG;
  c.fillRect(0, 0, W, H);
  // faint dots so that panning over the dark is visible
  c.fillStyle = 'rgba(255,255,255,0.045)';
  const step = 36;
  for (let y = ((view.y0 % step) + step) % step; y < H; y += step)
    for (let x = ((view.x0 % step) + step) % step; x < W; x += step) c.fillRect(x, y, 2, 2);
  // the other rooms keep their own time
  for (const w of worlds) {
    if (w === worldOf(li)) continue;
    w.ph += (dt * 1000) / TICK_MS;
    if (w.ph > w.level.day + 1.5) w.ph = 0;
  }
  buildCmds();
  hintList = hintCells();
  const top = topView();
  const phase = playing && !scrubbing && tlm.consistent ? tickF : (ph % 1 + 1) % 1;
  const shx = shake > 0 ? Math.sin(now * 0.09) * 7 * shake * shake : 0;
  const shy = shake > 0 ? Math.cos(now * 0.11) * 7 * shake * shake : 0;
  liveDoor = -1;
  live = null;
  if (li >= 0 && top.g === 0 && !G(0).parent) {
    // The root of a level that does not hold itself: the hall is drawn around it, with this level in its gift box.
    live = { view, cmds, tickI, tickF, hover };
    liveDoor = li;
    const saved = { level, tlm, native, cmds, tickI, tickF, view, noFx, hover };
    const hv = hallViewOf(top, li);
    level = hallWorld.level;
    tlm = hallWorld.tlm;
    native = hallWorld.native;
    cmds = [[]];
    tickI = 0;
    tickF = 0;
    hover = null;
    noFx = true;
    view = hv;
    const ht = topView();
    drawGrid(0, ht.x0 + shx, ht.y0 + shy, ht.p, 0, phase);
    ({ level, tlm, native, cmds, tickI, tickF, view, noFx, hover } = saved);
    liveDoor = -1;
    live = null;
  } else drawGrid(top.g, top.x0 + shx, top.y0 + shy, top.p, 0, phase);
  drawSpotlight();
  if (ph > T && tlm.consistent && li >= 0) {
    // closing time: the lights go down, then the day starts again
    const u = Math.min(1, (ph - T) / 1.5);
    c.fillStyle = `rgba(14,10,30,${0.55 * Math.sin(u * Math.PI)})`;
    c.fillRect(0, 0, W, H);
  }
  drawBoxHint();
  drawHints();

  if (glitch > 0.02) {
    // tear the picture in horizontal strips
    for (let i = 0; i < 7; i++) {
      const sy = Math.random() * H;
      const sh = 8 + Math.random() * 50;
      const dx = (Math.random() - 0.5) * 70 * glitch;
      c.drawImage(canvas, 0, sy * dpr, W * dpr, sh * dpr, dx, sy, W, sh);
    }
    c.globalCompositeOperation = 'screen';
    c.fillStyle = `rgba(255,40,80,${0.1 * glitch})`;
    c.fillRect(0, Math.random() * H, W, 30 + Math.random() * 80);
    c.fillStyle = `rgba(40,220,255,${0.1 * glitch})`;
    c.fillRect(0, Math.random() * H, W, 30 + Math.random() * 80);
    c.globalCompositeOperation = 'source-over';
  }
  if (paradoxHold > 0) {
    c.save();
    c.translate(W / 2 + (Math.random() - 0.5) * 14, H * 0.3 + (Math.random() - 0.5) * 8);
    c.rotate(-0.06);
    c.font = `900 ${Math.min(92, W * 0.12)}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(40,220,255,0.8)';
    c.fillText('PARADOX', -5, 0);
    c.fillStyle = 'rgba(255,40,80,0.8)';
    c.fillText('PARADOX', 5, 2);
    c.fillStyle = '#fff6e2';
    c.fillText('PARADOX', 0, 1);
    c.restore();
  }

  const fk = (now - fadeAt) / 320;
  if (fk >= 0 && fk < 1 && fadeCv.width === canvas.width) {
    c.globalAlpha = 1 - fk;
    c.drawImage(fadeCv, 0, 0, W, H);
    c.globalAlpha = 1;
  }
  drawHud();
  drawTrophy();

  for (let i = confetti.length - 1; i >= 0; i--) {
    const q = confetti[i] as Confetto;
    q.life -= dt;
    q.vy += (q.slow ? 60 : 900) * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.rot += q.vr * dt;
    if (q.life <= 0 || q.y > H + 60) {
      confetti.splice(i, 1);
      continue;
    }
    c.save();
    c.translate(q.x, q.y);
    c.rotate(q.rot);
    c.globalAlpha = Math.min(1, q.life);
    if (q.toy) drawToy(q.toy, 0, 0, 16);
    else {
      c.fillStyle = q.color;
      c.fillRect(-5, -3, 10, 6);
    }
    c.restore();
  }
  c.globalAlpha = 1;
}

// ---------------------------------------------------------------- input

let scrubbing = false;
let wasPlaying = true;
interface Drag {
  mode: 'belt' | 'erase' | 'pan' | 'none';
  cur: Hit | null;
  moved: boolean;
  hadBelt: boolean;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  changed: boolean;
  boxHit: Hit | null;
}
let drag: Drag | null = null;
const pointers = new Map<number, { x: number; y: number }>();
let pinch: { d: number; cx: number; cy: number } | null = null;

function buttonAt(x: number, y: number): Btn | null {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i] as Btn;
    if (x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h) return b;
  }
  return null;
}

function scrubTo(x: number): void {
  const r = timelineRect();
  const t = ((x - r.x - 12) / (r.w - 24)) * level.day;
  ph = Math.max(0, Math.min(level.day, t));
}

function press(b: Btn, x: number): void {
  sfx.ui();
  if (b.id.startsWith('lvl')) travel(Number(b.id.slice(3)));
  else if (b.id === 'belt') tool = 'belt';
  else if (b.id === 'erase') tool = tool === 'erase' ? 'belt' : 'erase';
  else if (b.id === 'undo') popUndo();
  else if (b.id === 'hint') {
    const w = worldOf(li);
    w.hints = Math.min((WAYS[li] ?? []).length, (w.hints ?? 0) + 1);
  }
  else if (b.id === 'clear') {
    if (playerBelts()) {
      clearBelts();
      sfx.erase();
    }
  }
  else if (b.id === 'out') zoomOut();
  else if (b.id === 'play') playing = !playing;
  else if (b.id === 'fast') fast = !fast;
  else if (b.id === 'next') {
    if (li === LEVELS.length - 1) {
      // the last one: back to the hall, with all its bows
      exitToHall(() => {
        sfx.win();
        for (let i = 0; i < 140; i++)
          confetti.push({
            x: Math.random() * W,
            y: -20 - Math.random() * 200,
            vx: (Math.random() - 0.5) * 200,
            vy: Math.random() * 200,
            rot: Math.random() * 6,
            vr: (Math.random() - 0.5) * 12,
            color: TOY_COLORS[1 + Math.floor(Math.random() * 5)] ?? '#fff',
            life: 4 + Math.random() * 2,
            toy: i % 12 === 0 ? (worlds[i % worlds.length] as World).level.order : null,
          });
      });
    } else travel(li + 1);
  }
  else if (b.id === 'mute') {
    sfx.muted = !sfx.muted;
    store.muted = sfx.muted;
    save();
  } else if (b.id === 'time') {
    scrubbing = true;
    wasPlaying = playing;
    scrubTo(x);
  }
}

function sideOut(h: Hit, px: number, py: number): Dir {
  const dx = px - (h.rx + h.rs / 2);
  const dy = py - (h.ry + h.rs / 2);
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 0 : 2;
  return dy > 0 ? 1 : 3;
}
const inRect = (h: Hit, px: number, py: number): boolean => px >= h.rx && py >= h.ry && px < h.rx + h.rs && py < h.ry + h.rs;
const sameCell = (a: Hit | null, b: Hit | null): boolean => !!a && !!b && a.g === b.g && a.x === b.x && a.y === b.y && Math.abs(a.rs - b.rs) < 0.01;

function beltStroke(px: number, py: number): void {
  if (!drag || !drag.cur) return;
  for (let i = 0; i < 40; i++) {
    const cur: Hit = drag.cur;
    if (inRect(cur, px, py)) {
      // inside a box tile the pointer may be over a cell of the room in it
      const deeper = hitTest(px, py);
      if (deeper && !sameCell(deeper, cur) && deeper.rs < cur.rs) {
        drag.cur = deeper;
        if (setBelt(deeper.g, deeper.x, deeper.y, lastDir)) {
          drag.changed = true;
          sfx.place(lastDir);
        }
      }
      return;
    }
    const d = sideOut(cur, px, py);
    if (setBelt(cur.g, cur.x, cur.y, d)) {
      drag.changed = true;
      sfx.place(d);
    }
    lastDir = d;
    drag.moved = true;
    const next = hitTest(cur.rx + cur.rs / 2 + DX[d] * cur.rs * 0.75, cur.ry + cur.rs / 2 + DY[d] * cur.rs * 0.75);
    if (!next || sameCell(next, cur)) return;
    drag.cur = next;
    if (next.tile.t === 'empty' || (next.tile.t === 'belt' && !next.tile.lock)) {
      // do not turn a belt against the one that feeds it
      if (setBelt(next.g, next.x, next.y, d)) {
        drag.changed = true;
        sfx.place(d);
      }
    }
  }
}

function eraseAt(px: number, py: number): void {
  const h = hitTest(px, py);
  if (h && eraseBelt(h.g, h.x, h.y)) {
    if (drag) drag.changed = true;
    sfx.erase();
    recompute();
  }
}

canvas.addEventListener('pointerdown', (ev) => {
  sfx.start();
  const x = ev.clientX;
  const y = ev.clientY;
  pointers.set(ev.pointerId, { x, y });
  canvas.setPointerCapture(ev.pointerId);
  if (pointers.size === 2) {
    // two fingers: zoom and pan, and drop whatever the first finger was drawing
    if (drag && drag.changed) popUndo();
    drag = null;
    const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    return;
  }
  const b = buttonAt(x, y);
  if (b) {
    press(b, x);
    return;
  }
  if (busy) return;
  if (tween) {
    view = tween.to;
    tween = null;
    normalizeView();
  }
  const h = hitTest(x, y);
  hover = ev.pointerType === 'mouse' ? h : null;
  const base = { cur: h, moved: false, hadBelt: false, startX: x, startY: y, lastX: x, lastY: y, changed: false, boxHit: null };
  if (!h || ev.button === 1 || li < 0) {
    drag = { ...base, mode: 'pan', boxHit: h && li < 0 && (h.tile.t === 'door' || h.tile.t === 'box') ? h : null };
    return;
  }
  touched = true;
  pushUndo();
  if (ev.button === 2 || tool === 'erase') {
    drag = { ...base, mode: 'erase' };
    eraseAt(x, y);
    return;
  }
  if (h.tile.t === 'box') {
    drag = { ...base, mode: 'belt', boxHit: h };
    return;
  }
  drag = { ...base, mode: 'belt', hadBelt: h.tile.t === 'belt' };
  if (h.tile.t === 'empty' && setBelt(h.g, h.x, h.y, lastDir)) {
    drag.changed = true;
    sfx.place(lastDir);
    recompute();
  }
});

canvas.addEventListener('pointermove', (ev) => {
  const x = ev.clientX;
  const y = ev.clientY;
  if (pointers.has(ev.pointerId)) pointers.set(ev.pointerId, { x, y });
  if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    view = { ...view, x0: view.x0 + cx - pinch.cx, y0: view.y0 + cy - pinch.cy };
    if (pinch.d > 0) zoomAt(cx, cy, d / pinch.d);
    pinch = { d, cx, cy };
    return;
  }
  if (scrubbing) {
    scrubTo(x);
    return;
  }
  if (!drag) {
    if (ev.pointerType === 'mouse') {
      hover = buttonAt(x, y) ? null : hitTest(x, y);
      canvas.style.cursor = buttonAt(x, y) ? 'pointer' : hover ? (li < 0 ? 'pointer' : 'crosshair') : 'grab';
    }
    return;
  }
  if (drag.mode === 'pan') {
    tween = null;
    view = { ...view, x0: view.x0 + x - drag.lastX, y0: view.y0 + y - drag.lastY };
    drag.lastX = x;
    drag.lastY = y;
    if (Math.hypot(x - drag.startX, y - drag.startY) > 4) drag.moved = true;
    normalizeView();
    return;
  }
  if (drag.mode === 'erase') {
    eraseAt(x, y);
    hover = hitTest(x, y);
    return;
  }
  if (drag.mode === 'belt') {
    const before = drag.changed;
    drag.changed = false;
    beltStroke(x, y);
    if (drag.changed) recompute();
    drag.changed = drag.changed || before;
    hover = drag.cur;
  }
});

function endPointer(ev: PointerEvent): void {
  pointers.delete(ev.pointerId);
  if (pointers.size < 2) pinch = null;
  if (scrubbing) {
    scrubbing = false;
    playing = wasPlaying;
    lastTick = Math.min(level.day, Math.floor(ph));
    return;
  }
  const d = drag;
  drag = null;
  if (!d) return;
  if (d.mode === 'pan' && !d.moved && d.boxHit) {
    // in the hall: a click on a gift box flies into it
    if (d.boxHit.tile.t === 'door') {
      view = d.boxHit.copy;
      enterDoor(d.boxHit.tile.lvl);
    } else zoomIntoBox(d.boxHit);
    return;
  }
  if (d.mode === 'belt' && !d.moved) {
    if (d.boxHit) {
      undo.pop();
      zoomIntoBox(d.boxHit);
      return;
    }
    // a click on a belt turns it
    if (d.hadBelt && d.cur && d.cur.tile.t === 'belt' && !d.cur.tile.lock) {
      const nd = ((d.cur.tile.d + 1) & 3) as Dir;
      if (setBelt(d.cur.g, d.cur.x, d.cur.y, nd)) {
        lastDir = nd;
        d.changed = true;
        sfx.place(nd);
        recompute();
      }
    }
  }
  const onCard = d.startX < 200 && d.startY < hudTop() + 150;
  if (d.mode === 'pan' && !d.moved && !onCard && li >= 0 && view.g === 0 && !G(0).parent) {
    // a click on another gift box, seen past the edge of this room, goes there
    const hv = hallViewOf(view, li);
    const hx = Math.floor((d.startX - hv.x0) / hv.p);
    const hy = Math.floor((d.startY - hv.y0) / hv.p);
    const tl = hx >= 0 && hy >= 0 && hx < 3 && hy < 3 ? tileAt(hallLevel.grids[0] as Grid, hx, hy) : null;
    if (tl && tl.t === 'door' && tl.lvl !== li) travel(tl.lvl);
    return;
  }
  if (d.mode === 'pan' || !d.changed) {
    if (d.mode !== 'pan') undo.pop();
    return;
  }
  save();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', () => {
  if (!drag) hover = null;
});
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
canvas.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    zoomAt(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * 0.0022));
  },
  { passive: false },
);
window.addEventListener('keydown', (ev) => {
  if (ev.key === ' ') {
    playing = !playing;
    ev.preventDefault();
  } else if (ev.key === 'e' || ev.key === 'x') tool = tool === 'erase' ? 'belt' : 'erase';
  else if (ev.key === 'b') tool = 'belt';
  else if (ev.key === 'f') fast = !fast;
  else if (ev.key >= '1' && ev.key <= '9' && Number(ev.key) <= LEVELS.length) travel(Number(ev.key) - 1);
  else if (ev.key === 'h' || ev.key === '0') {
    if (li >= 0 && !busy) exitToHall();
  }
  else if (ev.key === 'Escape' || ev.key === '-') zoomOut();
  else if (ev.key === 'z' && (ev.metaKey || ev.ctrlKey)) popUndo();
  else if (ev.key === 'ArrowLeft') ph = Math.max(0, Math.ceil(ph) - 1);
  else if (ev.key === 'ArrowRight') ph = Math.min(level.day, Math.floor(ph) + 1);
});

function resize(): void {
  const oldFit = W > 0 ? fitView(view.g) : null;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  focusX = W / 2;
  focusY = H / 2;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  if (oldFit) {
    // keep the same room framed the same way
    const nf = fitView(view.g);
    const k = nf.p / oldFit.p;
    view = { g: view.g, p: view.p * k, x0: nf.x0 + (view.x0 - oldFit.x0) * k, y0: nf.y0 + (view.y0 - oldFit.y0) * k };
    tween = null;
  }
}
window.addEventListener('resize', resize);

// ---------------------------------------------------------------- start

resize();
const startAt = Number(new URLSearchParams(location.search).get('level') ?? NaN);
const firstOpen = LEVELS.findIndex((_, i) => !store.solved[i]);
if (Number.isFinite(startAt)) loadLevel(startAt - 1);
else {
  // Start in the hall, then fly into the first gift box that is not done.
  view = fitView(0);
  setTimeout(() => {
    if (li === -1 && !tween && !drag && firstOpen >= 0) enterDoor(firstOpen);
  }, 900);
}
requestAnimationFrame(frame);

// Hook for the tests only.
const path = (g: number, pts: [number, number][]): void => {
  for (let i = 0; i < pts.length - 1; i++) {
    let [x, y] = pts[i] as [number, number];
    const [tx, ty] = pts[i + 1] as [number, number];
    const d: Dir = tx > x ? 0 : tx < x ? 2 : ty > y ? 1 : 3;
    while (x !== tx || y !== ty) {
      setBelt(g, x, y, d);
      x += DX[d];
      y += DY[d];
    }
  }
  recompute();
  save();
};
Object.assign(window, {
  __b: {
    load: (i: number, keep = false) => loadLevel(i, keep),
    /** Every level, built fresh with the lamp's whole way: the tick at which it is won, or -1. */
    checkWays: () =>
      LEVELS.map((make, i) => {
        const lv = make();
        linkParents(lv);
        for (const q of wayCells(i, 99)) {
          const grid = lv.grids[q.g] as Grid;
          if (tileAt(grid, q.x, q.y).t === 'empty') grid.tiles[q.y * grid.w + q.x] = { t: 'belt', d: q.d };
        }
        const t = solve(lv);
        return t.consistent ? t.winTick : -1;
      }),
    hints: () => hintList.length,
    hall: () => {
      if (li >= 0) exitToHall();
    },
    travel,
    set: (g: number, x: number, y: number, d: Dir) => {
      const r = setBelt(g, x, y, d);
      recompute();
      return r;
    },
    erase: (g: number, x: number, y: number) => {
      const r = eraseBelt(g, x, y);
      recompute();
      return r;
    },
    path,
    clear: clearBelts,
    cell: cellScreen,
    info: () => ({
      level: li,
      consistent: tlm.consistent,
      winTick: tlm.winTick,
      delivered: tlm.delivered[level.day],
      rejected: tlm.rejected[level.day],
      sends: tlm.sends.map((s) => [s.from, s.tick]),
      paradoxAt: tlm.paradoxAt,
      iterations: tlm.iterations,
      ph,
      celebrated,
      view: { ...view },
      belts: playerBelts(),
      solved: [...store.solved],
      tweening: !!tween || busy,
    }),
    tiles: (g: number) => G(g).tiles.map((t) => (t.t === 'belt' ? `b${t.d}` : t.t)),
    seek: (t: number) => {
      ph = t;
      lastTick = Math.min(level.day, Math.floor(ph));
    },
    play: (v: boolean) => {
      playing = v;
    },
    level: () => level,
    solve,
    simulate,
  },
});
