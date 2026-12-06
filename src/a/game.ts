import { Body, World } from './phys';
import * as fx from './fx';

export type Ctx = CanvasRenderingContext2D;
export const VW = 3.2;
export const VH = 1.8;
export const FLOOR = 0.3;
export const DT = 1 / 500;
export const INK = '#2a2019';
export const LW = 0.007;
export const COL = {
  wall: '#f1e6cc',
  wood: '#c9924f',
  woodDark: '#9a6a36',
  red: '#d8472b',
  teal: '#1f8a8a',
  mustard: '#e8b339',
  navy: '#27425f',
  steel: '#b8c3cb',
  brass: '#c8a24a',
  paper: '#fbf6e6',
  copper: '#c7703a',
  green: '#5d9b4c',
};

export type PartType = 'sand' | 'reed' | 'hammer' | 'contact' | 'belt' | 'level' | 'ramp' | 'plate' | 'bulb' | 'cap' | 'bar' | 'coil' | 'fulcrum' | 'tramp' | 'ball' | 'dominoes' | 'pend' | 'mirror' | 'float' | 'strip' | 'stripR' | 'spring' | 'weight' | 'res' | 'wedge' | 'ecap' | 'horn' | 'bob' | 'gears' | 'gram' | 'piston' | 'wiper' | 'screw';
export interface Part {
  id: string;
  type: PartType;
  x: number;
  y: number;
  a: number;
  hx: number;
  hy: number;
  ha: number;
  slot: string | null;
  len: number;
}
export interface Slot {
  id: string;
  x: number;
  y: number;
  a: number;
  accepts: PartType[];
  /** a rail: the part may stand anywhere between (x, y) and (x + rail[0], y + rail[1]); where it stands is the setting */
  rail?: [number, number];
  /** steps along the rail, m (0 or absent: continuous) */
  step?: number;
}
/** the point of a slot nearest to (x, y), and how far along its rail that is, m */
export function railSnap(s: Slot, x: number, y: number): { x: number; y: number; t: number; d: number } {
  if (!s.rail) return { x: s.x, y: s.y, t: 0, d: Math.hypot(x - s.x, y - s.y) };
  const L = Math.hypot(s.rail[0], s.rail[1]);
  const ux = s.rail[0] / L;
  const uy = s.rail[1] / L;
  let t = Math.max(0, Math.min(L, (x - s.x) * ux + (y - s.y) * uy));
  if (s.step) t = Math.min(L, Math.round(t / s.step) * s.step);
  const px = s.x + ux * t;
  const py = s.y + uy * t;
  return { x: px, y: py, t, d: Math.hypot(x - px, y - py) };
}
/** how far along the rail of its slot a part stands, m */
export function railT(s: Slot, p: Part): number {
  return railSnap(s, p.x, p.y).t;
}
export interface Ent {
  update?(dt: number): void;
  draw?(c: Ctx): void;
  front?(c: Ctx): void;
}

// ---------- drawing helpers (world units, y up) ----------
export function capsule(c: Ctx, x1: number, y1: number, x2: number, y2: number, r: number, fill: string, ink = INK): void {
  c.lineCap = 'round';
  c.strokeStyle = ink;
  c.lineWidth = 2 * r + LW;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.strokeStyle = fill;
  c.lineWidth = Math.max(0.001, 2 * r - LW);
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
/** looks that only the one long machine has */
export const STYLE = { candy: false };
/** a candy cane: white stick with red bands, and a crook at its first end when it is the higher one */
export function candy(c: Ctx, x1: number, y1: number, x2: number, y2: number, r: number): void {
  capsule(c, x1, y1, x2, y2, r, '#fbf6ee');
  c.save();
  c.lineCap = 'butt';
  c.strokeStyle = COL.red;
  c.lineWidth = Math.max(0.001, 2 * r - LW);
  c.setLineDash([0.022, 0.034]);
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.restore();
}
export function disc(c: Ctx, x: number, y: number, r: number, fill: string, lw = LW): void {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.stroke();
  }
}
export function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string, rad = 0.008, lw = LW): void {
  c.beginPath();
  c.roundRect(x, y, w, h, rad);
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.stroke();
  }
}
export function line(c: Ctx, pts: number[], color = INK, lw = LW): void {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    if (i === 0) c.moveTo(pts[i]!, pts[i + 1]!);
    else c.lineTo(pts[i]!, pts[i + 1]!);
  }
  c.stroke();
}
export function text(c: Ctx, str: string, x: number, y: number, size: number, color = INK, align: CanvasTextAlign = 'center', rot = 0): void {
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  c.scale(0.001, -0.001);
  c.font = `700 ${size * 1000}px "Trebuchet MS", "Avenir Next", Verdana, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(str, 0, 0);
  c.restore();
}

export interface DialOpts {
  red?: number;
  peak?: number;
  ticks?: number[];
  mark?: number; // a green notch on the rim
}
export function dial(c: Ctx, x: number, y: number, r: number, value: number, min: number, max: number, label: string, o: DialOpts = {}): void {
  const ang = (v: number): number => ((225 - (270 * (Math.max(min, Math.min(max, v)) - min)) / (max - min)) * Math.PI) / 180;
  disc(c, x, y, r, COL.brass);
  disc(c, x, y, r * 0.86, COL.paper, LW * 0.6);
  if (o.red !== undefined) {
    c.beginPath();
    c.arc(x, y, r * 0.74, ang(max), ang(o.red));
    c.strokeStyle = COL.red;
    c.lineWidth = r * 0.12;
    c.lineCap = 'butt';
    c.stroke();
  }
  if (o.mark !== undefined) {
    const a = ang(o.mark);
    line(c, [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84], COL.green, LW * 1.6);
  }
  for (const t of o.ticks ?? []) {
    const a = ang(t);
    line(c, [x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82], INK, LW * 0.6);
    text(c, String(t), x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48, r * 0.2);
  }
  text(c, label, x, y - r * 0.5, r * 0.26, COL.navy);
  if (o.peak !== undefined && o.peak > min + (max - min) * 0.02) {
    // drag pointer: stays at the highest reading
    const a = ang(o.peak);
    // a ghost of the needle where it stood highest, so a reading that fell back can still be read
    if (Math.abs(o.peak - value) > (max - min) * 0.04) line(c, [x, y, x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74], 'rgba(196,60,40,0.5)', LW * 0.7);
    c.save();
    c.translate(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
    c.rotate(a);
    c.beginPath();
    c.moveTo(-r * 0.3, 0);
    c.lineTo(0, r * 0.1);
    c.lineTo(0, -r * 0.1);
    c.closePath();
    c.fillStyle = COL.red;
    c.fill();
    c.restore();
  }
  const a = ang(value);
  line(c, [x - Math.cos(a) * r * 0.15, y - Math.sin(a) * r * 0.15, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8], INK, LW * 0.9);
  disc(c, x, y, r * 0.09, INK, 0);
}

export function drawToy(c: Ctx, kind: string, r: number): void {
  if (kind === 'weight') {
    disc(c, 0, 0, r, COL.brass);
    disc(c, 0, 0, r * 0.6, '#b58f2e', LW * 0.5);
    disc(c, 0, 0, r * 0.16, INK, 0);
    return;
  }
  if (kind === 'bear') {
    disc(c, -r * 0.7, r * 0.7, r * 0.38, '#a8703f');
    disc(c, r * 0.7, r * 0.7, r * 0.38, '#a8703f');
    disc(c, 0, 0, r, '#b97e48');
    disc(c, 0, -r * 0.25, r * 0.42, '#ecd3a8', LW * 0.6);
    disc(c, 0, -r * 0.12, r * 0.13, INK, 0);
  } else if (kind === 'duck') {
    disc(c, 0, 0, r, '#f4c531');
    c.beginPath();
    c.ellipse(r * 0.75, -r * 0.1, r * 0.5, r * 0.22, 0, 0, 7);
    c.fillStyle = '#ee7b22';
    c.fill();
    c.lineWidth = LW * 0.7;
    c.strokeStyle = INK;
    c.stroke();
  } else if (kind === 'robot') {
    line(c, [0, r, 0, r * 1.4], INK, LW);
    disc(c, 0, r * 1.45, r * 0.16, COL.red);
    disc(c, 0, 0, r, '#7fb3b0');
    box(c, -r * 0.7, -r * 0.1, r * 1.4, r * 0.55, '#1d2b33', r * 0.1, LW * 0.6);
    box(c, -r * 0.4, -r * 0.65, r * 0.8, r * 0.2, '#e9e2cf', r * 0.05, LW * 0.5);
  } else if (kind === 'frog') {
    disc(c, -r * 0.5, r * 0.75, r * 0.36, '#6fb24f');
    disc(c, r * 0.5, r * 0.75, r * 0.36, '#6fb24f');
    disc(c, 0, 0, r, '#7cc35a');
    disc(c, -r * 0.5, r * 0.78, r * 0.2, '#fff', LW * 0.4);
    disc(c, r * 0.5, r * 0.78, r * 0.2, '#fff', LW * 0.4);
    disc(c, -r * 0.5, r * 0.78, r * 0.09, INK, 0);
    disc(c, r * 0.5, r * 0.78, r * 0.09, INK, 0);
    c.beginPath();
    c.arc(0, r * 0.05, r * 0.6, Math.PI + 0.3, -0.3);
    c.strokeStyle = INK;
    c.lineWidth = LW * 0.6;
    c.stroke();
    return;
  } else if (kind === 'fish') {
    c.beginPath();
    c.moveTo(-r * 0.7, 0);
    c.lineTo(-r * 1.35, r * 0.55);
    c.lineTo(-r * 1.35, -r * 0.55);
    c.closePath();
    c.fillStyle = '#e8762a';
    c.fill();
    c.lineWidth = LW * 0.7;
    c.strokeStyle = INK;
    c.stroke();
    disc(c, 0, 0, r, '#f08a3c');
    c.save();
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.clip();
    c.fillStyle = '#fff3e0';
    c.fillRect(-r * 0.25, -r, r * 0.3, 2 * r);
    c.restore();
    disc(c, r * 0.5, r * 0.3, r * 0.22, '#fff', LW * 0.5);
    disc(c, r * 0.55, r * 0.3, r * 0.1, INK, 0);
    return;
  } else if (kind === 'owl') {
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.moveTo(sx * r * 0.3, r * 0.9);
      c.lineTo(sx * r * 0.85, r * 1.2);
      c.lineTo(sx * r * 0.9, r * 0.4);
      c.closePath();
      c.fillStyle = '#7a5a3a';
      c.fill();
    }
    disc(c, 0, 0, r, '#8c6843');
    disc(c, 0, -r * 0.35, r * 0.55, '#e3c9a0', LW * 0.5);
    for (const sx of [-1, 1]) {
      disc(c, sx * r * 0.36, r * 0.3, r * 0.3, '#fff', LW * 0.5);
      disc(c, sx * r * 0.36, r * 0.3, r * 0.13, INK, 0);
    }
    c.beginPath();
    c.moveTo(-r * 0.12, r * 0.05);
    c.lineTo(r * 0.12, r * 0.05);
    c.lineTo(0, -r * 0.2);
    c.closePath();
    c.fillStyle = '#e8a339';
    c.fill();
    return;
  } else if (kind === 'cat') {
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.moveTo(sx * r * 0.35, r * 0.85);
      c.lineTo(sx * r * 0.95, r * 1.25);
      c.lineTo(sx * r * 0.95, r * 0.3);
      c.closePath();
      c.fillStyle = '#8f8a86';
      c.fill();
      c.lineWidth = LW * 0.7;
      c.strokeStyle = INK;
      c.stroke();
    }
    disc(c, 0, 0, r, '#a7a29c');
    disc(c, 0, -r * 0.1, r * 0.1, '#e58a9a', 0);
    line(c, [-r * 0.2, -r * 0.3, 0, -r * 0.2, r * 0.2, -r * 0.3], INK, LW * 0.5);
    for (const sx of [-1, 1]) line(c, [sx * r * 0.3, -r * 0.12, sx * r * 0.85, -r * 0.05], INK, LW * 0.35);
  } else if (kind === 'rocket') {
    c.beginPath();
    c.moveTo(-r * 0.75, -r * 0.5);
    c.lineTo(-r * 1.15, -r * 1.0);
    c.lineTo(-r * 0.3, -r * 0.8);
    c.moveTo(r * 0.75, -r * 0.5);
    c.lineTo(r * 1.15, -r * 1.0);
    c.lineTo(r * 0.3, -r * 0.8);
    c.fillStyle = COL.red;
    c.fill();
    c.lineWidth = LW * 0.7;
    c.strokeStyle = INK;
    c.stroke();
    disc(c, 0, 0, r, '#e9e2cf');
    c.beginPath();
    c.arc(0, 0, r, 0.5, Math.PI - 0.5);
    c.closePath();
    c.fillStyle = COL.red;
    c.fill();
    c.stroke();
    disc(c, 0, -r * 0.1, r * 0.34, '#7fc4e8', LW * 0.6);
    return;
  } else if (kind === 'ball') {
    const cols = ['#d8472b', '#fbf6e6', '#1f8a8a', '#fbf6e6', '#e8b339', '#fbf6e6'];
    for (let k = 0; k < 6; k++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, r, (k * Math.PI) / 3, ((k + 1) * Math.PI) / 3);
      c.closePath();
      c.fillStyle = cols[k]!;
      c.fill();
    }
    disc(c, 0, 0, r, 'rgba(0,0,0,0)');
    disc(c, 0, 0, r * 0.18, '#27425f', LW * 0.5);
    return;
  } else {
    disc(c, 0, 0, r, '#d8472b');
    disc(c, 0, r * 0.25, r * 0.55, '#f7dfc2', LW * 0.6);
    c.beginPath();
    c.arc(0, r * 0.3, r * 0.55, 0.2, Math.PI - 0.2);
    c.strokeStyle = '#6b3a1e';
    c.lineWidth = r * 0.16;
    c.stroke();
    disc(c, 0, -r * 0.5, r * 0.18, COL.mustard, LW * 0.5);
  }
  if (kind === 'cat') {
    disc(c, -r * 0.32, r * 0.25, r * 0.09, INK, 0);
    disc(c, r * 0.32, r * 0.25, r * 0.09, INK, 0);
  } else if (kind !== 'robot') {
    const ex = kind === 'duck' ? 0.25 : 0;
    const ey = kind === 'doll' ? 0.32 : 0.25;
    disc(c, r * (ex - 0.28), r * ey, r * 0.09, INK, 0);
    disc(c, r * (ex + 0.28), r * ey, r * 0.09, INK, 0);
  } else {
    disc(c, -r * 0.3, r * 0.18, r * 0.12, '#7dffb2', 0);
    disc(c, r * 0.3, r * 0.18, r * 0.12, '#7dffb2', 0);
  }
}

// ---------- the simulation of one level ----------
export class Sim {
  world = new World();
  ents: Ent[] = [];
  t = 0;
  won = false;
  wonAt = 0;
  toy: Body | null = null;
  toyKind = 'bear';
  probes: Record<string, number> = {};
  quiet = false; // no sound / particles (fast test stepping)
  lastActive = 0;
  trails: number[][] = []; // paths of the balls, shown as ghosts after a reset
  private steps = 0;
  boxX = 2.9;
  scribbles: [string, number, number, number, number?, number?][] = []; // pencil notes on the wall: text, x, y, size; and, if it does not sit right on the thing, the point a thin pencil line leads to
  /** set when this is one stage of the long machine: its end hands over to the next stage instead of boxing a toy */
  chain: { first: boolean; last: boolean } | null = null;
  handoff = false;
  handAt = 0;
  /** where the cable from the stage before ends: at whatever moves first */
  latch: [number, number] | null = null;
  get relay(): boolean {
    return !!this.chain && !this.chain.last;
  }
  get stalled(): boolean {
    return !this.won && !this.handoff && this.t - this.lastActive > 1.3;
  }
  hand(): void {
    if (this.handoff) return;
    this.handoff = true;
    this.handAt = this.t;
    if (this.quiet) return;
    fx.tone(520, 0.12, 'square', 0.07);
    fx.tone(780, 0.25, 'triangle', 0.14, 0.08);
    fx.spawn('spark', this.boxX, FLOOR + 0.05, 10, 0.7, COL.mustard, 0.007, 0.35);
  }
  /** something is still going on (a fuse burning, a motor turning) */
  keepAlive(): void {
    this.lastActive = this.t;
  }
  private lastHit = new Map<string, number>();

  /** the one long machine: where the ball is put (index of the last gate passed), and the ball itself */
  spawn = 0;
  hero: Body | null = null;
  /** x, y, vx, vy, spin of the ball as it passed the gate it restarts from; and what it had at each gate of this run */
  spawnState: number[] | null = null;
  gateStates: Record<number, number[]> = {};
  constructor(public width = VW, spawn = 0) {
    this.spawn = spawn;
    const VW = width;
    const walls = new Body('static');
    walls.add(-1, FLOOR - 0.05, VW + 1, FLOOR - 0.05, 0.05);
    walls.add(-0.05, 0, -0.05, VH + 2, 0.05);
    walls.add(VW + 0.05, 0, VW + 0.05, VH + 2, 0.05);
    walls.tag = 'floor';
    walls.mu = 0.6;
    this.world.add(walls);
  }

  step(): void {
    for (const e of this.ents) e.update?.(DT);
    this.world.step(DT);
    this.t += DT;
    let roll = 0;
    if (this.steps++ % 8 === 0) {
      let k = 0;
      for (const b of this.world.bodies) {
        if (b.kind !== 'free' || b.tag === 'toy') continue;
        const tr = (this.trails[k++] ??= []);
        if (!b.frozen && tr.length < 1600 && (tr.length < 2 || Math.hypot(b.x - tr[tr.length - 2]!, b.y - tr[tr.length - 1]!) > 0.012)) tr.push(b.x, b.y);
      }
    }
    for (const b of this.world.bodies) {
      if (b.fixed || b.tag === 'pendulum' || b.tag === 'hammer' || b.tag === 'piston') continue;
      const v = b.kind === 'free' ? Math.hypot(b.vx, b.vy) : b.kind === 'hinge' ? Math.abs(b.w) * 0.2 : Math.abs(b.sv);
      if (v > 0.04) this.lastActive = this.t;
      if (b.kind === 'free' && b.tag !== 'toy') roll = Math.max(roll, Math.abs(b.w) * 0.03);
    }
    if (this.quiet) return;
    let touching = false;
    for (const h of this.world.hits) if (h.A.tag.startsWith('ball') || h.B.tag.startsWith('ball')) touching = true;
    fx.setRoll(touching ? Math.min(0.25, roll * 0.12) : 0);
    for (const h of this.world.hits) {
      if (h.j < 0.06) continue;
      const key = h.A.tag + '|' + h.B.tag;
      const last = this.lastHit.get(key) ?? -1;
      if (this.t - last < 0.08) continue;
      this.lastHit.set(key, this.t);
      if (h.A.tag === 'tramp' || h.B.tag === 'tramp') fx.tone(170, 0.25, 'sine', 0.2, 0, 420);
      const steel = h.A.tag.startsWith('ball') || h.B.tag.startsWith('ball');
      fx.click(Math.min(0.9, 0.15 + h.j * 0.5), steel ? 900 + Math.random() * 400 : 2200 + Math.random() * 800, steel ? 0.07 : 0.04);
      if (h.j > 0.5) fx.spawn('dot', h.x, h.y, Math.min(8, Math.floor(h.j * 4)), 0.5, '#e9d9b0', 0.006, 0.3);
      if (h.j > 2) fx.addShake(Math.min(0.012, h.j * 0.002));
    }
  }

  win(): void {
    if (this.won) return;
    this.won = true;
    this.wonAt = this.t;
    if (this.quiet) return;
    fx.jingle();
    fx.slow(0.4, 0.8);
  }

  // ----- builders -----
  plank(x1: number, y1: number, x2: number, y2: number, r = 0.012, color = COL.wood): Body {
    const b = new Body('static');
    b.add(x1, y1, x2, y2, r);
    b.tag = 'plank';
    b.mu = 0.6;
    b.draw = (c) => {
      capsule(c, x1, y1, x2, y2, r, color);
      disc(c, x1, y1, r * 0.35, INK, 0);
      disc(c, x2, y2, r * 0.35, INK, 0);
    };
    return this.world.add(b);
  }

  ball(x: number, y: number, r = 0.03, m = 0.88, color = COL.steel): Body {
    const b = new Body('free');
    b.x = x;
    b.y = y;
    b.m = m;
    b.I = 0.4 * m * r * r;
    b.add(0, 0, 0, 0, r);
    b.e = 0.35;
    b.mu = 0.6;
    b.tag = 'ball' + this.world.bodies.length;
    this.latch ??= [x + r + 0.014, y];
    b.draw = (c) => {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.a);
      disc(c, 0, 0, r, color);
      c.beginPath();
      c.arc(0, 0, r * 0.62, 0.3, 1.5);
      c.strokeStyle = 'rgba(255,255,255,0.75)';
      c.lineWidth = r * 0.16;
      c.stroke();
      disc(c, -r * 0.4, -r * 0.35, r * 0.1, 'rgba(42,32,25,0.45)', 0);
      c.restore();
    };
    return this.world.add(b);
  }

  /** a domino standing on (x, y): x is its right bottom corner, it falls to the right */
  domino(x: number, y: number, h = 0.16, t = 0.028, m = 0.1, color = COL.red): Body {
    const b = new Body('hinge');
    b.x = x;
    b.y = y;
    b.m = m;
    b.I = (m * (h * h + t * t)) / 3;
    b.cx = -t / 2;
    b.cy = h / 2;
    b.add(-t / 2, t / 2, -t / 2, h - t / 2, t / 2);
    b.amin = -1.5;
    b.amax = 0;
    b.mask = 2;
    b.mu = 0.3;
    b.e = 0.05;
    b.damp = 0.2;
    b.tag = 'domino' + this.world.bodies.length;
    b.draw = (c) => {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.a);
      box(c, -t, 0, t, h, color, t * 0.3);
      disc(c, -t / 2, h * 0.75, t * 0.16, COL.paper, 0);
      disc(c, -t / 2, h * 0.25, t * 0.16, COL.paper, 0);
      line(c, [-t * 0.85, h / 2, -t * 0.15, h / 2], 'rgba(42,32,25,0.5)', LW * 0.5);
      c.restore();
    };
    return this.world.add(b);
  }

  pendulum(px: number, py: number, L: number, r: number, m: number, a0: number, color = COL.teal): Body {
    const b = new Body('hinge');
    b.x = px;
    b.y = py;
    b.a = a0;
    b.m = m;
    b.I = m * L * L + 0.4 * m * r * r;
    b.cx = 0;
    b.cy = -L;
    b.add(0, -L, 0, -L, r);
    b.mask = 2;
    b.e = 0.5;
    b.tag = 'pendulum';
    b.draw = (c) => {
      const [bx, by] = b.toWorld(0, -L);
      line(c, [px, py, bx, by], INK, LW * 0.7);
      disc(c, px, py, 0.014, COL.brass);
      disc(c, bx, by, r, color);
      disc(c, bx - r * 0.3, by + r * 0.3, r * 0.25, 'rgba(255,255,255,0.5)', 0);
    };
    return this.world.add(b);
  }

  slider(ox: number, oy: number, ux: number, uy: number, s: number, m: number): Body {
    const b = new Body('slider');
    b.ox = ox;
    b.oy = oy;
    b.ux = ux;
    b.uy = uy;
    b.s = s;
    b.m = m;
    b.mask = 2;
    b.e = 0;
    return this.world.add(b);
  }

  /** the gift box on the floor; the level is won when the toy rests inside */
  giftBox(xc: number, color = COL.teal): void {
    this.boxX = xc;
    const relay = this.relay;
    const w = 0.15;
    const h = 0.2;
    const wall = (x: number): void => {
      const b = new Body('static');
      b.add(x, FLOOR, x, FLOOR + h, 0.01);
      b.tag = 'box';
      this.world.add(b);
    };
    wall(xc - w);
    wall(xc + w);
    let inside = 0;
    let lid = 0;
    this.ents.push({
      update: (dt) => {
        const t = this.toy;
        if (!t) return;
        if (Math.abs(t.x - xc) < w && t.y < FLOOR + h && Math.hypot(t.vx, t.vy) < 0.6) inside += dt;
        else inside = 0;
        if (inside > 0.25) relay ? this.hand() : this.win();
        if (inside > 0 && inside <= dt && !this.quiet) fx.tone(1200, 0.12, 'sine', 0.12, 0, 1700);
        if (this.won) lid = Math.min(1, lid + dt * 2.2);
      },
      draw: (c) => {
        if (relay) {
          // a pressure pad in a crate: its cable runs on to the next stage
          const lit = this.handoff ? COL.mustard : '#6d6257';
          line(c, [xc, FLOOR - 0.015, VW + 0.04, FLOOR - 0.015], INK, LW * 1.6);
          line(c, [xc, FLOOR - 0.015, VW + 0.04, FLOOR - 0.015], lit, LW * 0.8);
          box(c, xc - w + 0.02, FLOOR - 0.012, 2 * w - 0.04, 0.03, this.handoff ? '#8f2c19' : COL.red, 0.01);
          capsule(c, xc - w, FLOOR, xc - w, FLOOR + h, 0.01, COL.woodDark);
          capsule(c, xc + w, FLOOR, xc + w, FLOOR + h, 0.01, COL.woodDark);
          return;
        }
        box(c, xc - w - 0.01, FLOOR, 2 * w + 0.02, h, color, 0.004);
        box(c, xc - w - 0.01, FLOOR, 2 * w + 0.02, h, 'rgba(0,0,0,0.3)', 0.004, 0);
      },
      front: (c) => {
        if (relay) return;
        box(c, xc - w - 0.01, FLOOR, 2 * w + 0.02, h * 0.92, color, 0.004);
        box(c, xc - 0.025, FLOOR, 0.05, h * 0.92, COL.mustard, 0, LW * 0.6);
        if (lid > 0) {
          const e = 1 - (1 - lid) * (1 - lid);
          const ly = FLOOR + h * 0.92 + (1 - e) * 0.5;
          c.globalAlpha = Math.min(1, lid * 3);
          box(c, xc - w - 0.025, ly, 2 * w + 0.05, 0.05, color, 0.006);
          box(c, xc - w - 0.025, ly, 2 * w + 0.05, 0.05, 'rgba(255,255,255,0.22)', 0.006, 0);
          box(c, xc - 0.025, ly, 0.05, 0.05, COL.mustard, 0, LW * 0.6);
          if (lid >= 1) {
            c.beginPath();
            c.ellipse(xc - 0.045, ly + 0.075, 0.045, 0.026, -0.5, 0, 7);
            c.ellipse(xc + 0.045, ly + 0.075, 0.045, 0.026, 0.5, 0, 7);
            c.fillStyle = COL.mustard;
            c.fill();
            c.lineWidth = LW * 0.7;
            c.strokeStyle = INK;
            c.stroke();
            disc(c, xc, ly + 0.058, 0.016, COL.mustard, LW * 0.7);
          }
          c.globalAlpha = 1;
        }
      },
    });
  }

  makeToy(x: number, y: number, kind: string, frozen: boolean): Body {
    if (this.relay) kind = 'weight';
    const r = 0.055;
    const b = new Body('free');
    b.x = x;
    b.y = y;
    b.m = 0.15;
    b.I = 0.4 * b.m * r * r;
    b.add(0, 0, 0, 0, r);
    b.e = 0.1;
    b.mu = 0.9;
    b.frozen = frozen;
    b.tag = 'toy';
    b.draw = (c) => {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.a);
      drawToy(c, kind, r);
      c.restore();
    };
    this.toy = b;
    this.toyKind = kind;
    return this.world.add(b);
  }

  /** a claw that holds the toy above the box until release() */
  claw(x: number, y: number, kind: string): { release: () => void } {
    const toy = this.makeToy(x, y, kind, true);
    let open = 0;
    let released = false;
    this.ents.push({
      update: (dt) => {
        if (released) open = Math.min(1, open + dt * 8);
      },
      draw: (c) => {
        box(c, x - 0.03, y + 0.1, 0.06, VH, COL.navy, 0.004);
        box(c, x - 0.07, y + 0.085, 0.14, 0.04, COL.mustard, 0.01);
      },
      front: (c) => {
        for (const s of [-1, 1]) {
          const a = s * (0.1 + open * 0.7);
          c.save();
          c.translate(x + s * 0.05, y + 0.09);
          c.rotate(a);
          line(c, [0, 0, s * 0.03, -0.07, s * 0.005, -0.15], INK, LW * 2.2);
          line(c, [0, 0, s * 0.03, -0.07, s * 0.005, -0.15], COL.steel, LW * 1.1);
          c.restore();
        }
      },
    });
    return {
      release: () => {
        if (released) return;
        released = true;
        toy.frozen = false;
        if (!this.quiet) {
          fx.tone(880, 0.12, 'square', 0.08);
          fx.slow(0.35, 0.7);
        }
      },
    };
  }

  /** a push button facing direction `ang`; pressed by any moving body that touches its cap */
  button(x: number, y: number, ang: number, onPress: () => void, cable: number[] = [], reach = 0.02): { pressed: () => boolean } {
    const nx = Math.cos(ang);
    const ny = Math.sin(ang);
    const sx = x + nx * 0.028;
    const sy = y + ny * 0.028;
    let pressed = false;
    let depth = 0;
    this.ents.push({
      update: (dt) => {
        if (!pressed) {
          for (const b of this.world.bodies) {
            if (b.fixed) continue;
            for (const sh of b.shapes) {
              const dx = sh.wbx - sh.wax;
              const dy = sh.wby - sh.way;
              const l2 = dx * dx + dy * dy;
              let t = l2 > 0 ? ((sx - sh.wax) * dx + (sy - sh.way) * dy) / l2 : 0;
              t = Math.max(0, Math.min(1, t));
              const d = Math.hypot(sx - sh.wax - dx * t, sy - sh.way - dy * t);
              if (d < sh.r + reach) pressed = true;
            }
          }
          if (pressed) {
            this.probes['button'] = this.t;
            if (!this.quiet) {
              fx.click(0.8, 500, 0.08);
              fx.tone(660, 0.1, 'square', 0.06);
              fx.spawn('spark', sx, sy, 8, 0.6, COL.mustard, 0.006, 0.3);
            }
            onPress();
          }
        } else depth = Math.min(1, depth + dt * 20);
      },
      draw: (c) => {
        if (cable.length) {
          line(c, cable, INK, LW * 1.6);
          line(c, cable, pressed ? COL.mustard : '#6d6257', LW * 0.8);
        }
        c.save();
        c.translate(x, y);
        c.rotate(ang - Math.PI / 2);
        box(c, -0.01 - reach, 0.006 - depth * 0.016, 0.02 + 2 * reach, 0.034, pressed ? '#8f2c19' : COL.red, 0.012);
        box(c, -0.045, -0.014, 0.09, 0.028, COL.navy, 0.006);
        c.restore();
      },
    });
    return { pressed: () => pressed };
  }
}

/** point where a ball of radius rb rests on a plank (x1,y1)-(x2,y2) of radius rs, at fraction t */
export function onPlank(x1: number, y1: number, x2: number, y2: number, t: number, rb: number, rs = 0.012): [number, number] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l = Math.hypot(dx, dy);
  let nx = -dy / l;
  let ny = dx / l;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  return [x1 + dx * t + nx * (rb + rs), y1 + dy * t + ny * (rb + rs)];
}
