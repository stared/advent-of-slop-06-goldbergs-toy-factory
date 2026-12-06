// Pure simulation of the toy factory: belts, recursive boxes and time portals.
// No DOM here, so it can be checked with plain node.

export type Dir = 0 | 1 | 2 | 3; // east, south, west, north
export const DX = [1, 0, -1, 0] as const;
export const DY = [0, 1, 0, -1] as const;

export type Kind = 'bear' | 'doll' | 'duck' | 'robot';

/** A toy. Its size is 2^-e: e = 0 is full size, 1 is half, -1 is double. */
export interface Toy {
  kind: Kind;
  color: number;
  e: number;
  inner: Toy | null;
}

export type Tile = (
  | { t: 'empty' }
  | { t: 'wall' }
  | { t: 'belt'; d: Dir }
  | { t: 'src'; d: Dir; kind: Kind; color: number; period: number; count: number; start: number; e?: number }
  | { t: 'sink' }
  | { t: 'paint'; d: Dir; color: number }
  | { t: 'nest'; d: Dir }
  | { t: 'flip'; d: Dir }
  | { t: 'box'; g: number }
  | { t: 'door'; lvl: number }
  | { t: 'tin'; k: number; pair: number }
  | { t: 'tout'; d: Dir; pair: number }
) & { lock?: boolean };

export interface Grid {
  w: number;
  h: number;
  tiles: Tile[];
  /** The box tile that holds this grid, if any. A grid can be its own parent. */
  parent: { g: number; x: number; y: number } | null;
}

export interface Level {
  grids: Grid[];
  /** Length of the factory day in ticks. */
  day: number;
  order: Toy;
  need: number;
}

export interface Live {
  id: number;
  toy: Toy;
  g: number;
  x: number;
  y: number;
  slot: 0 | 1;
  d: Dir;
  done: boolean;
  jam: boolean;
  /** 1: just left a source, 2: just came out of a time portal. */
  fresh: 0 | 1 | 2;
  /** Came from the future at some point. */
  ghost: boolean;
}

export type Fate = 'stay' | 'move' | 'sink' | 'reject' | 'tin' | 'merge';

export interface Move {
  fate: Fate;
  g: number;
  x: number;
  y: number;
  slot: 0 | 1;
  d: Dir;
  de: number;
  cross: boolean;
}

export interface Ev {
  type: 'deliver' | 'reject' | 'nest' | 'jam' | 'tin' | 'tout' | 'paint' | 'shrink' | 'grow' | 'spawn';
  g: number;
  x: number;
  y: number;
  toy?: Toy;
  /** The toy came from the future. */
  ghost?: boolean;
}

export interface Arrival {
  tick: number;
  pair: number;
  toy: Toy;
  from: number;
}

export interface Timeline {
  day: number;
  snaps: Live[][];
  moves: Map<number, Move>[];
  events: Ev[][];
  flips: Map<number, number>[];
  delivered: number[];
  rejected: number[];
  winTick: number;
  consistent: boolean;
  paradoxAt: number;
  /** In a day that cannot happen: the toy that arrived from the future and was never sent back. */
  missing: Arrival | null;
  /** What arrived from the future in this run of the day. */
  arrivals: Arrival[];
  sends: Arrival[];
  iterations: number;
}

export const E_MIN = -2;
export const E_MAX = 6;

export function tileAt(grid: Grid, x: number, y: number): Tile {
  return grid.tiles[y * grid.w + x] ?? { t: 'wall' };
}

/** The cell on the edge of the grid through which toys travelling in direction `side` leave. */
export function portCell(grid: Grid, side: Dir): { x: number; y: number } {
  const mx = grid.w >> 1;
  const my = grid.h >> 1;
  if (side === 0) return { x: grid.w - 1, y: my };
  if (side === 2) return { x: 0, y: my };
  if (side === 1) return { x: mx, y: grid.h - 1 };
  return { x: mx, y: 0 };
}

export function linkParents(level: Level): void {
  for (const g of level.grids) g.parent = null;
  level.grids.forEach((grid, gi) => {
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        const tl = tileAt(grid, x, y);
        if (tl.t === 'box') {
          const child = level.grids[tl.g];
          if (child && !child.parent) child.parent = { g: gi, x, y };
        }
      }
  });
}

/** Size exponent at which toys look "full size" in each grid. */
export function nativeExp(level: Level): number[] {
  const out: number[] = level.grids.map(() => 0);
  const seen = new Set<number>([0]);
  const queue = [0];
  while (queue.length) {
    const gi = queue.shift() as number;
    const grid = level.grids[gi];
    if (!grid) continue;
    for (const tl of grid.tiles)
      if (tl.t === 'box' && !seen.has(tl.g)) {
        seen.add(tl.g);
        out[tl.g] = (out[gi] ?? 0) + 1;
        queue.push(tl.g);
      }
  }
  return out;
}

export function cloneToy(t: Toy): Toy {
  return { kind: t.kind, color: t.color, e: t.e, inner: t.inner ? cloneToy(t.inner) : null };
}

export function toySig(t: Toy | null): string {
  if (!t) return '';
  return `${t.kind}${t.color}@${t.e}[${toySig(t.inner)}]`;
}

function shiftToy(t: Toy, de: number): void {
  t.e += de;
  if (t.inner) shiftToy(t.inner, de);
}

const key = (g: number, x: number, y: number, s: number): number => (((g * 64 + y) * 64 + x) << 1) | s;

interface Target {
  kind: 'cell' | 'sink' | 'tin';
  g: number;
  x: number;
  y: number;
  slot: 0 | 1;
  de: number;
  cross: boolean;
  k: number;
  pair: number;
}

export function simulate(level: Level, arrivals: Arrival[]): { tl: Timeline; sends: Arrival[] } {
  const T = level.day;
  const grids = level.grids;
  const lives: Live[] = [];
  const occ = new Map<number, Live>();
  let nextId = 1;
  const srcs: { g: number; x: number; y: number; tile: Extract<Tile, { t: 'src' }>; emitted: number; pending: number }[] = [];
  const touts: { g: number; x: number; y: number; tile: Extract<Tile, { t: 'tout' }>; queue: Toy[] }[] = [];
  grids.forEach((grid, g) => {
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        const tile = tileAt(grid, x, y);
        if (tile.t === 'src') srcs.push({ g, x, y, tile, emitted: 0, pending: 0 });
        if (tile.t === 'tout') touts.push({ g, x, y, tile, queue: [] });
      }
  });
  const flip = new Map<number, number>();
  const tl: Timeline = {
    day: T,
    snaps: [],
    moves: [],
    events: [],
    flips: [],
    delivered: [],
    rejected: [],
    winTick: -1,
    consistent: true,
    paradoxAt: -1,
    missing: null,
    arrivals,
    sends: [],
    iterations: 1,
  };
  const sends: Arrival[] = [];
  let delivered = 0;
  let rejected = 0;
  let pendingEv: Ev[] = [];

  const enterCell = (g: number, x: number, y: number, d: Dir, de: number, cross: boolean, t: number, depth: number): Target | null => {
    const grid = grids[g];
    if (!grid || x < 0 || y < 0 || x >= grid.w || y >= grid.h) return null;
    const tile = tileAt(grid, x, y);
    const base = { g, x, y, slot: 0 as 0 | 1, de, cross, k: 0, pair: 0 };
    switch (tile.t) {
      case 'belt':
      case 'paint':
        return ((tile.d + 2) & 3) === d ? null : { kind: 'cell', ...base };
      case 'flip':
        return tile.d === d ? { kind: 'cell', ...base } : null;
      case 'sink':
        return { kind: 'sink', ...base };
      case 'tin':
        return t + 1 - tile.k >= 0 ? { kind: 'tin', ...base, k: tile.k, pair: tile.pair } : null;
      case 'nest':
        if (tile.d === d) return { kind: 'cell', ...base };
        if (((tile.d + 2) & 3) === d) return null;
        return { kind: 'cell', ...base, slot: 1 };
      case 'box': {
        if (depth > 2) return null;
        const inner = grids[tile.g];
        if (!inner) return null;
        const p = portCell(inner, ((d + 2) & 3) as Dir);
        return enterCell(tile.g, p.x, p.y, d, de + 1, true, t, depth + 1);
      }
      default:
        return null;
    }
  };

  const targetOf = (L: Live, d: Dir, t: number): Target | null => {
    const grid = grids[L.g] as Grid;
    const nx = L.x + DX[d];
    const ny = L.y + DY[d];
    let tg: Target | null;
    if (nx < 0 || ny < 0 || nx >= grid.w || ny >= grid.h) {
      const p = portCell(grid, d);
      if (p.x !== L.x || p.y !== L.y || !grid.parent) return null;
      tg = enterCell(grid.parent.g, grid.parent.x + DX[d], grid.parent.y + DY[d], d, -1, true, t, 1);
    } else tg = enterCell(L.g, nx, ny, d, 0, false, t, 0);
    if (!tg) return null;
    const e = L.toy.e + tg.de;
    if (e < E_MIN || e > E_MAX) return null;
    return tg;
  };

  for (let t = 0; t <= T; t++) {
    const ev: Ev[] = pendingEv;
    pendingEv = [];
    // Things that appear at the start of this tick.
    for (const a of arrivals) {
      if (a.tick !== t) continue;
      const o = touts.find((q) => q.tile.pair === a.pair);
      if (o) o.queue.push(cloneToy(a.toy));
    }
    for (const o of touts) {
      const k0 = key(o.g, o.x, o.y, 0);
      if (o.queue.length && !occ.has(k0)) {
        const toy = o.queue.shift() as Toy;
        const L: Live = { id: nextId++, toy, g: o.g, x: o.x, y: o.y, slot: 0, d: o.tile.d, done: false, jam: false, fresh: 2, ghost: true };
        lives.push(L);
        occ.set(k0, L);
        ev.push({ type: 'tout', g: o.g, x: o.x, y: o.y, toy });
      }
    }
    for (const s of srcs) {
      const dt = t - s.tile.start;
      if (dt >= 0 && dt % s.tile.period === 0 && s.emitted < s.tile.count) {
        s.emitted++;
        s.pending++;
      }
      const k0 = key(s.g, s.x, s.y, 0);
      if (s.pending > 0 && !occ.has(k0)) {
        s.pending--;
        const toy: Toy = { kind: s.tile.kind, color: s.tile.color, e: s.tile.e ?? 0, inner: null };
        const L: Live = { id: nextId++, toy, g: s.g, x: s.x, y: s.y, slot: 0, d: s.tile.d, done: false, jam: false, fresh: 1, ghost: false };
        lives.push(L);
        occ.set(k0, L);
        ev.push({ type: 'spawn', g: s.g, x: s.x, y: s.y, toy });
      }
    }
    tl.snaps.push(lives.map((L) => ({ ...L, toy: cloneToy(L.toy) })));
    tl.flips.push(new Map(flip));
    tl.delivered.push(delivered);
    tl.rejected.push(rejected);
    tl.events.push(ev);
    if (t === T) break;

    // Where does each toy want to go?
    const want = new Map<number, { tg: Target; d: Dir }>();
    for (const L of lives) {
      L.fresh = 0;
      const tile = tileAt(grids[L.g] as Grid, L.x, L.y);
      let d: Dir | -1 = -1;
      if (tile.t === 'belt' || tile.t === 'paint' || tile.t === 'src' || tile.t === 'tout') d = tile.d;
      else if (tile.t === 'nest') d = L.done ? tile.d : -1;
      else if (tile.t === 'flip') d = flip.get(key(L.g, L.x, L.y, 0)) ? (((tile.d + 1) & 3) as Dir) : tile.d;
      if (d < 0) continue;
      const tg = targetOf(L, d as Dir, t);
      if (tg) want.set(L.id, { tg, d: d as Dir });
    }
    // One winner per cell: the toy going straight, then a fixed order of directions.
    const winner = new Map<number, Live>();
    const rank = (L: Live): number => {
      const w = want.get(L.id);
      if (!w) return 99;
      const tile = tileAt(grids[w.tg.g] as Grid, w.tg.x, w.tg.y);
      const straight = 'd' in tile && tile.d === w.d && !w.tg.cross;
      return (straight ? 0 : 4) + w.d + (w.tg.cross ? 0.5 : 0);
    };
    for (const L of lives) {
      const w = want.get(L.id);
      if (!w || w.tg.kind !== 'cell') continue;
      const kk = key(w.tg.g, w.tg.x, w.tg.y, w.tg.slot);
      const cur = winner.get(kk);
      if (!cur || rank(L) < rank(cur)) winner.set(kk, L);
    }
    const state = new Map<number, number>(); // 1 visiting, 2 yes, 3 no
    const canMove = (L: Live): boolean => {
      const s = state.get(L.id);
      if (s === 1 || s === 2) return true;
      if (s === 3) return false;
      const w = want.get(L.id);
      if (!w) {
        state.set(L.id, 3);
        return false;
      }
      if (w.tg.kind !== 'cell') {
        state.set(L.id, 2);
        return true;
      }
      const kk = key(w.tg.g, w.tg.x, w.tg.y, w.tg.slot);
      if (winner.get(kk) !== L) {
        state.set(L.id, 3);
        return false;
      }
      const o = occ.get(kk);
      if (!o || o === L) {
        state.set(L.id, 2);
        return true;
      }
      state.set(L.id, 1);
      const ok = canMove(o);
      state.set(L.id, ok ? 2 : 3);
      return ok;
    };
    const movers: Live[] = [];
    for (const L of lives) if (canMove(L)) movers.push(L);
    const moves = new Map<number, Move>();
    for (const L of lives) moves.set(L.id, { fate: 'stay', g: L.g, x: L.x, y: L.y, slot: L.slot, d: L.d, de: 0, cross: false });
    for (const L of movers) occ.delete(key(L.g, L.x, L.y, L.slot));
    const gone = new Set<Live>();
    for (const L of movers) {
      const w = want.get(L.id) as { tg: Target; d: Dir };
      const tg = w.tg;
      const from = tileAt(grids[L.g] as Grid, L.x, L.y);
      if (from.t === 'flip') {
        const fk = key(L.g, L.x, L.y, 0);
        flip.set(fk, flip.get(fk) ? 0 : 1);
      }
      const mv: Move = { fate: 'move', g: tg.g, x: tg.x, y: tg.y, slot: tg.slot, d: w.d, de: tg.de, cross: tg.cross };
      moves.set(L.id, mv);
      if (tg.de !== 0) {
        shiftToy(L.toy, tg.de);
        pendingEv.push({ type: tg.de > 0 ? 'shrink' : 'grow', g: tg.g, x: tg.x, y: tg.y, toy: L.toy });
      }
      L.d = w.d;
      L.done = false;
      if (tg.kind === 'sink') {
        const ok = toySig(L.toy) === toySig(level.order);
        mv.fate = ok ? 'sink' : 'reject';
        if (ok) {
          delivered++;
          if (delivered >= level.need && tl.winTick < 0) tl.winTick = t + 1;
        } else rejected++;
        pendingEv.push({ type: ok ? 'deliver' : 'reject', g: tg.g, x: tg.x, y: tg.y, toy: cloneToy(L.toy), ghost: L.ghost });
        gone.add(L);
      } else if (tg.kind === 'tin') {
        mv.fate = 'tin';
        sends.push({ tick: t + 1 - tg.k, pair: tg.pair, toy: cloneToy(L.toy), from: t + 1 });
        pendingEv.push({ type: 'tin', g: tg.g, x: tg.x, y: tg.y, toy: cloneToy(L.toy) });
        gone.add(L);
      } else {
        L.g = tg.g;
        L.x = tg.x;
        L.y = tg.y;
        L.slot = tg.slot;
        occ.set(key(L.g, L.x, L.y, L.slot), L);
      }
    }
    // What the tiles do to the toys standing on them.
    for (const L of movers) {
      if (gone.has(L)) continue;
      const tile = tileAt(grids[L.g] as Grid, L.x, L.y);
      if (tile.t === 'paint' && L.toy.color !== tile.color) {
        L.toy.color = tile.color;
        pendingEv.push({ type: 'paint', g: L.g, x: L.x, y: L.y, toy: L.toy });
      }
    }
    grids.forEach((grid, g) => {
      for (let y = 0; y < grid.h; y++)
        for (let x = 0; x < grid.w; x++) {
          if (tileAt(grid, x, y).t !== 'nest') continue;
          const shell = occ.get(key(g, x, y, 0));
          const inner = occ.get(key(g, x, y, 1));
          if (!shell || !inner || shell.done) continue;
          if (shell.toy.inner === null && inner.toy.e > shell.toy.e) {
            shell.toy.inner = inner.toy;
            shell.done = true;
            shell.ghost = shell.ghost || inner.ghost;
            shell.jam = false;
            gone.add(inner);
            occ.delete(key(g, x, y, 1));
            const mv = moves.get(inner.id);
            if (mv && mv.fate === 'move') mv.fate = 'merge';
            else moves.set(inner.id, { fate: 'merge', g, x, y, slot: 1, d: inner.d, de: 0, cross: false });
            pendingEv.push({ type: 'nest', g, x, y, toy: cloneToy(shell.toy) });
          } else {
            if (!shell.jam) pendingEv.push({ type: 'jam', g, x, y });
            shell.jam = true;
            inner.jam = true;
          }
        }
    });
    if (gone.size) for (let i = lives.length - 1; i >= 0; i--) if (gone.has(lives[i] as Live)) lives.splice(i, 1);
    tl.moves.push(moves);
  }
  tl.moves.push(new Map());
  tl.sends = sends;
  return { tl, sends };
}

function arrivalKeys(a: Arrival[]): string[] {
  return a.map((s) => `${s.tick}|${s.pair}|${toySig(s.toy)}`).sort();
}

/** Looks for a day in which everything that arrives from the future is also sent back from it. */
export function solve(level: Level): Timeline {
  linkParents(level);
  let arrivals: Arrival[] = [];
  let last: { tl: Timeline; sends: Arrival[] } | null = null;
  const LIMIT = 64;
  for (let i = 0; i < LIMIT; i++) {
    const r = simulate(level, arrivals);
    r.tl.iterations = i + 1;
    const a = arrivalKeys(arrivals);
    const b = arrivalKeys(r.sends);
    if (a.length === b.length && a.every((v, j) => v === b[j])) return r.tl;
    last = r;
    // The first moment at which the loop fails to close: a toy that arrived is not sent, or one is sent that never arrived.
    const sa = new Set(a);
    const sb = new Set(b);
    let at = Infinity;
    r.tl.missing = null;
    for (const q of arrivals)
      if (!sb.has(`${q.tick}|${q.pair}|${toySig(q.toy)}`) && q.from < at) {
        at = q.from;
        r.tl.missing = q;
      }
    for (const q of r.sends)
      if (!sa.has(`${q.tick}|${q.pair}|${toySig(q.toy)}`) && q.from < at) {
        at = q.from;
        r.tl.missing = null;
      }
    r.tl.paradoxAt = Math.max(0, Math.min(level.day, at === Infinity ? 0 : at));
    arrivals = r.sends;
  }
  const tl = (last as { tl: Timeline }).tl;
  tl.consistent = false;
  tl.winTick = -1;
  return tl;
}
