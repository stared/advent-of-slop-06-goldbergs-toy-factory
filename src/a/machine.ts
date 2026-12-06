import { Circuit } from './circuit';
import { COL, FLOOR, INK, LW, box, candy, capsule, dial, disc, line, onPlank, text, type Ctx, type Part, type Sim, type Slot } from './game';
import { drawPart, mkPart, rampEnds } from './levels';
import { fireModule } from './fire';
import { Filament, drawBattery, drawWire, mkWire, type Wire } from './electric';
import { Body, G } from './phys';
import * as fx from './fx';

// ---------------- the one machine: a single ball through every stage, left to right ----------------
/** a stage built between the lift and the lever; it takes the ball at (ox, 1.22) and gives it back at (ox + w, 1.22) */
export type Placement = [string, string] | [string, string, number] | [string, number, number, number]; // into a slot; onto a rail, so far along it; free on the wall
export interface Mid {
  name: string;
  w: number;
  /** tray anchor and sign, relative to ox */
  at: number;
  signY: number;
  /** the sign's place, when it is not at `at` */
  signX?: number;
  /** the ball has entered this stage */
  gate: (h: Body, ox: number) => boolean;
  /** where the ball waits when it restarts here, relative to ox */
  spawn: [number, number];
  parts: (ox?: number) => Part[];
  slots: (ox: number) => Slot[];
  /** a build that works: part id, then its slot or x, y, angle */
  solve: (ox: number) => Placement[];
  build: (S: Sim, parts: Part[], ox: number, hero: Body, here: boolean) => void;
}
const MIDS: Mid[] = [];
export { sign };
export function addMid(m: Mid): void {
  MIDS.push(m);
}
const X_MID = 4.52; // the lift's upper landing: the stages in between start here
let laid: { T: number; names: string[]; ox: number[] } | null = null;
function lay(): { T: number; names: string[]; ox: number[] } {
  if (laid) return laid;
  const ox: number[] = [];
  let x = X_MID;
  for (const m of MIDS) {
    ox.push(x);
    x += m.w;
  }
  laid = { T: x - X_MID, names: ['GRAVITY', 'ENERGY', 'ELECTRICITY', ...MIDS.map((m) => m.name), 'LEVER', 'RESONANCE', 'FIRE', 'PRESSURE', 'HEAT', 'GEARS', 'DELAY'], ox };
  return laid;
}
/** index of a stage by its name */
export function stageIdx(name: string): number {
  return lay().names.indexOf(name);
}
export function stageNames(): string[] {
  return lay().names;
}
export function stageCount(): number {
  return lay().names.length;
}
/** m of wall */
export function machineWidth(): number {
  return 6.95 + GAP + G2 + lay().T;
}
/** the last gate the ball itself passes; after it the chain goes on through cord, fire and heat */
export function lastGate(): number {
  return stageIdx('LEVER');
}
/** where the ball is put back after each gate it has passed */
export function spawns(): [number, number][] {
  const L = lay();
  return [[0.2, 1.66], [1.02, 1.37], [2.95, 0.76], ...MIDS.map((m, k): [number, number] => [L.ox[k]! + m.spawn[0], m.spawn[1]]), [4.6 + L.T, 1.27]];
}
/** where on the wall each stage's parts go */
export function stageX(): number[] {
  const L = lay();
  return [0.8, 2.2, 3.9, ...MIDS.map((m, k) => L.ox[k]! + m.at), 4.86 + L.T, 5.6 + L.T, 5.3 + GAP + L.T, 6.16 + GAP + L.T, 6.1 + GAP + G2 + L.T, 6.0 + GAP + G2 + L.T, 6.45 + GAP + G2 + L.T];
}
const PART_STAGE: Record<string, string> = { ramp: 'GRAVITY', tramp: 'ENERGY', fulc: 'LEVER', pen: 'RESONANCE', rh: 'ELECTRICITY', ham: 'FIRE', ct: 'HEAT', reed: 'PRESSURE', belt: 'GEARS', trim: 'DELAY' };
/** the stage a part belongs to */
export function stageOfPart(p: Part): number {
  const own = PART_STAGE[p.id];
  if (own) return stageIdx(own);
  const k = MIDS.findIndex((m) => p.id.startsWith(m.name.toLowerCase().slice(0, 3) + '-'));
  return k >= 0 ? 3 + k : 0;
}
/** the gate the ball restarts from when a part is touched */
export function gateOfPart(p: Part): number {
  return Math.min(lastGate(), stageOfPart(p));
}
/** one build of the whole machine that boxes the toy (for the tests, and for the first hint) */
export function solution(): Placement[] {
  const L = lay();
  return [['ramp', 0.72, 1.44, -0.28], ['tramp', 2.25, 0.45, 0], ['rh', 's', (LIFT.R_OK / LIFT.RH) * LIFT.RAIL], ...MIDS.flatMap((m, k) => m.solve(L.ox[k]!)), ['fulc', 'f', LEVER.D1[1]! - LEVER.R0], ['pen', 'pen', 0.25 - RES.L0], ['ham', 'hm', FIREP.OK - FIREP.H0], ['reed', 'rd', PRESS.REED - PRESS.R0], ['ct', 'ct', STRIP.C_OK - STRIP.C0], ['belt', 'bl', GEAR.railOf(1)], ['trim', 'rt', DELAY.railOf(DELAY.R)]];
}
/** a part that is in the machine from the start, on its rail at a setting that does not work yet */
function stand(p: Part, slot: string, x: number, y: number): Part {
  p.slot = slot;
  p.x = x;
  p.y = y;
  return p;
}
export function machineParts(): Part[] {
  return [mkPart('ramp', 'ramp', 0, 0, 0.5), mkPart('tramp', 'tramp', 0, 0, 0.3), stand(mkPart('rh', 'wiper', 0, 0), 's', 3.8 + LIFT.RAIL, 1.45), ...MIDS.flatMap((m, k) => m.parts(lay().ox[k]!)), mkPart('fulc', 'wedge', 0, 0), stand(mkPart('pen', 'bob', 0, 0, -0.25), 'pen', 5.68 + lay().T, 1.6 - 0.4), stand(mkPart('ham', 'hammer', 0, 0, FIREP.M), 'hm', 5.3 + GAP + lay().T, FIREP.H0), stand(mkPart('reed', 'reed', 0, 0), 'rd', 6.36 + GAP + lay().T, 1.19 + 0.04), stand(mkPart('ct', 'contact', 0, 0), 'ct', 6.25 + GAP + G2 + lay().T, STRIP.Y + 0.05), stand(mkPart('belt', 'belt', 0, 0), 'bl', 5.86 + GAP + G2 + lay().T + GEAR.RAIL, 0.81), stand(mkPart('trim', 'wiper', 0, 0), 'rt', 6.4 + GAP + G2 + lay().T, 1.2)];
}
let slotCache: Slot[] | null = null;
export function machineSlots(): Slot[] {
  const L = lay();
  slotCache ??= [
    { id: 's', x: 3.8, y: 1.45, a: 0, accepts: ['wiper'], rail: [LIFT.RAIL, 0], step: 0.002 }, // the rheostat: 0 Ω at the left end, 20 Ω at the right
    ...MIDS.flatMap((m, k) => m.slots(L.ox[k]!)),
    { id: 'f', x: 4.647 + L.T + LEVER.R0 * Math.cos(LEVER.TILT), y: 1.08 - LEVER.R0 * Math.sin(LEVER.TILT) - 0.035, a: 0, accepts: ['wedge'], rail: [(LEVER.R1 - LEVER.R0) * Math.cos(LEVER.TILT), -(LEVER.R1 - LEVER.R0) * Math.sin(LEVER.TILT)], step: 0.002 },
    { id: 'pen', x: 5.68 + L.T, y: 1.6 - RES.L0, a: 0, accepts: ['bob'], rail: [0, -(RES.L1 - RES.L0)], step: 0.005 }, // the bauble is slid along its string: 10 to 50 cm
    { id: 'hm', x: 5.3 + GAP + L.T, y: FIREP.H0, a: 0, accepts: ['hammer'], rail: [0, FIREP.H1 - FIREP.H0], step: 0.01 }, // the hammer is hung at a height between its guides
    { id: 'rd', x: 6.36 + GAP + L.T, y: 1.19 + PRESS.R0, a: 0, accepts: ['reed'], rail: [0, PRESS.R1 - PRESS.R0], step: 0.0025 }, // the reed switch slides along the open arm: 2 to 11.5 cm above the resting level
    { id: 'bl', x: 5.86 + GAP + G2 + L.T, y: 0.81, a: 0, accepts: ['belt'], rail: [GEAR.RAIL, 0], step: 0.0025 }, // the belt slides along the two cones: 1 : 3 at the left end, 3 : 1 at the right
    { id: 'rt', x: 6.4 + GAP + G2 + L.T, y: 1.2, a: 0, accepts: ['wiper'], rail: [DELAY.RAIL, 0], step: 0.002 }, // the trimmer: 1 kΩ at the left end, 33 kΩ at the right, each step the same part more
    { id: 'ct', x: 6.25 + GAP + G2 + L.T, y: STRIP.C0, a: 0, accepts: ['contact'], rail: [0, STRIP.C1 - STRIP.C0], step: 0.002 }, // the contact slides up and down past the strip's tip
  ];
  return slotCache;
}
/** bimetal strip of two equal layers (Timoshenko): how far the free end moves when it is warmed by dT */
export const STRIP = {
  A_BRASS: 19e-6, // 1/K
  A_STEEL: 12e-6,
  H: 1e-3, // m, both layers together
  L: 0.35, // m
  DT: 150, // K over the candle
  Y: 1.45, // m, where the strip is clamped
  C0: 1.32, // m, the lowest the contact can stand
  C1: 1.52, // the highest
  C_OK: 1.386, // the known good place: 6 cm under the tip
  tip: (dT: number): number => ((3 * (19e-6 - 12e-6) * dT) / (2 * 1e-3)) * 0.35 ** 2 * 0.5,
};
/** the lever: a ball in the cup at one end has to raise the hammer's latch rod at the other by 2 cm */
export const LEVER = {
  LEN: 0.54, // m, cup end to rod end
  D1: [0.27, 0.44, 0.486], // m from the cup end: arm ratios 1 : 1, 4.4 : 1 and 9 : 1 (the middle one is the known good place)
  R0: 0.2, // m from the cup end: the fulcrum's rail runs from here
  R1: 0.5, // to here
  ROD: 2.5, // kg, the latch rod standing on the short arm
  BEAM: 0.15, // kg
  DROP: 0.15, // m the cup end can go down before it meets its stop
  NEED: 0.02, // m the rod has to rise
  TILT: 0.35, // rad, how the beam lies at rest (cup end up)
};
/** fire: one hammer; how high it hangs over the piston is what is set */
export const FIREP = {
  M: 3, // kg
  ANVIL: 0.792, // m, where the hammer's centre is when it meets the piston's rod
  H0: 0.95, // m, the lowest it can hang (its centre)
  H1: 1.6, // the highest
  OK: 1.3, // the known good height (0.45 to 0.56 m of fall work)
};
/** m of wall between the lever and the fire piston, where the pendulum hangs */
const GAP = 0.9;
/** m of wall between the hanukkiah and the hearth, where the U-tube stands */
const G2 = 0.62;
/** pressure: a weight on the piston of one arm of a U-tube pushes the water up the other, m g / A = ρ g h; a magnet on a float there has to come to rest at a reed switch */
export const PRESS = {
  A: 5e-4, // m², the open arm
  MW: 0.08, // kg, the weight on the thread
  RHO: 1000,
  LC: 0.5, // m of water in the tube
  MP: 0.05, // kg, piston and float
  ZETA: 0.5, // damping of the column
  DROP: 0.03, // m the weight falls when its thread burns
  STROKE: 0.15, // m the piston can go down before it stands on the bend
  REED: 0.08, // m above the resting level: where the reed switch has to stand
  R0: 0.02, // m above the resting level: the lower end of the reed's rail
  R1: 0.115, // its upper end
  BAND: 0.012, // m either way within which the reed closes
  HOLD: 0.5, // s it has to stay closed
  RIM: 0.12, // m above the resting level: the open arm ends there
  /** m the far level rises when the weight stands on a piston of a1 m²: Pascal, m g / a1 = ρ g (rise + sink), and what leaves one arm enters the other; a narrow piston runs out of stroke first */
  rise: (a1: number): number => Math.min(PRESS.MW / (PRESS.RHO * (a1 + PRESS.A)), (PRESS.STROKE * a1) / PRESS.A),
  /** one step of the column: x is the rise of the far level, the piston of a1 m² sinks x A / a1 */
  step: (x: number, v: number, a1: number, dt: number): [number, number] => {
    const q = PRESS.A / a1;
    const M = PRESS.RHO * PRESS.A * PRESS.LC + (PRESS.MP + PRESS.MW) * q * q;
    const k = PRESS.RHO * G * PRESS.A * (1 + q);
    const c = 2 * PRESS.ZETA * Math.sqrt(k * M);
    const nv = v + (dt * (PRESS.MW * G * q - k * x - c * v)) / M;
    const nx = x + dt * nv;
    return nx * q > PRESS.STROKE ? [PRESS.STROKE / q, 0] : [nx, nv];
  },
};
/** the delay: the strip closes a contact; the cart with the box starts, and a capacitor charges through a resistor until the relay of the claw pulls */
export const DELAY = {
  V0: 9, // V
  R: 10e3, // Ω, the setting that fits gears 24 : 24
  C: 330e-6, // F
  RAIL: 0.24, // m, the trimmer's track
  R0: 1e3, // Ω at its left end
  R1: 33e3, // Ω at its right end
  /** Ω with the wiper t m along the track (a logarithmic track) */
  ohms: (t: number): number => DELAY.R0 * (DELAY.R1 / DELAY.R0) ** (t / DELAY.RAIL),
  /** m along the track for r Ω */
  railOf: (r: number): number => (DELAY.RAIL * Math.log(r / DELAY.R0)) / Math.log(DELAY.R1 / DELAY.R0),
  K: 1 - 1 / Math.E, // the relay pulls at this part of V0: after exactly one R·C
  V: 0.1, // m/s of the cart with gears 1 : 1: the clockwork turns once a second, the belt's drum winds 10 cm a turn
  X0: 5.88 + GAP + G2, // m (+T), where the cart starts; the claw hangs 37 cm further
  RUN: 0.76, // m to the buffer
  W: 0.15,
  H: 0.2,
};
/** resonance: a crank shakes the pendulum's support 1 cm each way once a second; only a pendulum of that period builds up a swing */
export const RES = {
  A: 0.01, // m
  T0: 1, // s, one turn of the crank
  L0: 0.1, // m, the shortest string
  L1: 0.5, // m, the longest
  GAMMA: 0.15, // 1/s, air and string
  TH: 0.35, // rad, where the paddle of the hammer's pin stands
  RUN: 6, // s the clockwork runs
  /** one step of a pendulum of length L whose support has the acceleration acc: returns the new angle and angular velocity */
  step: (th: number, om: number, L: number, acc: number, dt: number): [number, number] => {
    const o = om + dt * (-(G / L) * Math.sin(th) - RES.GAMMA * om - (acc / L) * Math.cos(th));
    return [th + dt * o, o];
  },
};
/** a gear wheel with n teeth (2.5 mm of radius a tooth) */
function drawGear(c: Ctx, x: number, y: number, n: number, ang: number, fill: string): void {
  const r = n * 0.0025;
  c.beginPath();
  for (let k = 0; k < n; k++) {
    const a = ang + (k / n) * Math.PI * 2;
    const h = Math.PI / n / 2;
    c.lineTo(x + Math.cos(a - h) * (r - 0.004), y + Math.sin(a - h) * (r - 0.004));
    c.lineTo(x + Math.cos(a - h * 0.6) * (r + 0.004), y + Math.sin(a - h * 0.6) * (r + 0.004));
    c.lineTo(x + Math.cos(a + h * 0.6) * (r + 0.004), y + Math.sin(a + h * 0.6) * (r + 0.004));
    c.lineTo(x + Math.cos(a + h) * (r - 0.004), y + Math.sin(a + h) * (r - 0.004));
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = LW * 0.6;
  c.stroke();
  disc(c, x, y, Math.max(0.014, r * 0.45), COL.paper, LW * 0.5);
  disc(c, x + Math.cos(ang) * r * 0.7, y + Math.sin(ang) * r * 0.7, 0.004, INK, 0);
}
/** the cart's drive: a mainspring turns the first gear against a fly-fan governor; the second gear's drum winds the belt of the cart */
export const GEAR = {
  TAU: 0.1, // N m, the mainspring
  I1: 2e-4, // kg m², spring barrel and first gear
  I2: 1e-4, // kg m², second gear and drum
  M: 6, // kg, cart and box
  F: 6 * 0.05 * 9.81, // N, rolling resistance of the cart on its felt track
  RAIL: 0.18, // m, the length of the two cones
  RA: 0.012, // m, the thin end of a cone
  RZ: 0.036, // m, the thick end
  /** turns of the drum's cone for one of the spring's, with the belt t m along */
  ratio: (t: number): number => {
    const u = Math.max(0, Math.min(1, t / GEAR.RAIL));
    return (GEAR.RA + (GEAR.RZ - GEAR.RA) * u) / (GEAR.RZ - (GEAR.RZ - GEAR.RA) * u);
  },
  /** m along the cones for a ratio n */
  railOf: (n: number): number => (GEAR.RAIL * (GEAR.RZ * n - GEAR.RA)) / ((GEAR.RZ - GEAR.RA) * (1 + n)),
  RB: 0.1 / (2 * Math.PI), // m, the drum: 10 cm of belt a turn
  /** N m s, the fan: set so that with 24 : 24 the first gear settles at one turn a second */
  get C(): number {
    return (GEAR.TAU - GEAR.F * GEAR.RB) / (2 * Math.PI);
  },
  /** inertia of the whole train seen from the first gear, for n turns of the second per turn of the first */
  inertia: (n: number): number => GEAR.I1 + n * n * (GEAR.I2 + GEAR.M * GEAR.RB * GEAR.RB),
  /** rad/s the first gear settles at */
  settle: (n: number): number => (GEAR.TAU - n * GEAR.F * GEAR.RB) / GEAR.C,
  /** one step of the first gear's angular velocity */
  step: (w: number, n: number, dt: number): number => Math.max(0, w + (dt * (GEAR.TAU - GEAR.C * w - n * GEAR.F * GEAR.RB)) / GEAR.inertia(n)), // a load too heavy for the spring just stands
  /** m the cart has gone t seconds after the start */
  way: (n: number, t: number): number => {
    const tc = GEAR.inertia(n) / GEAR.C;
    return GEAR.settle(n) * n * GEAR.RB * (t - tc * (1 - Math.exp(-t / tc)));
  },
};
export const LIFT = { U: 9, R_BAT: 0.5, R_MOT: 2, I_FUSE: 3, R_OK: 2, RH: 20, RAIL: 0.2 }; // RH: Ω of the whole rheostat, along RAIL m; R_OK: a setting that works
const KM = 25; // N per A at the lift's rope = V per (m/s): motor constant over the drum radius

function sign(c: Ctx, x: number, y: number, name: string): void {
  const w = 0.07 + name.length * 0.027;
  box(c, x - w / 2, y - 0.035, w, 0.07, COL.brass, 0.012);
  disc(c, x - w / 2 + 0.022, y, 0.006, INK, 0);
  disc(c, x + w / 2 - 0.022, y, 0.006, INK, 0);
  text(c, name, x, y - 0.002, 0.036, '#4a3613');
}

export function buildMachine(S: Sim, parts: Part[]): void {
  const L = lay();
  const T = L.T;
  const SPAWNS = spawns();
  const LEVER_G = lastGate();
  const EL = 2;
  const spawn = Math.max(0, Math.min(SPAWNS.length - 1, S.spawn));
  // ---- gravity: a gap that the player's ramp bridges
  const sh: [number, number, number, number] = [0.12, 1.62, 0.45, 1.58];
  S.plank(...sh);
  S.plank(0.12, 1.62, 0.12, 1.7);
  S.plank(0.95, 1.32, 1.55, 1.24, 0.012, COL.woodDark);
  S.plank(0.9, FLOOR, 0.9, 0.55, 0.014, COL.navy);
  for (const p of parts) {
    if (!p.slot) continue;
    const e = rampEnds(p);
    if (p.type === 'ramp') {
      // the slide is a candy cane
      S.plank(e[0], e[1], e[2], e[3], 0.012, COL.mustard).draw = (c) => {
        candy(c, e[0], e[1], e[2], e[3], 0.012);
        disc(c, e[0], e[1], 0.004, INK, 0);
        disc(c, e[2], e[3], 0.004, INK, 0);
      };
    }
    if (p.type === 'tramp') {
      const t = S.plank(e[0], e[1], e[2], e[3], 0.012, '#e0607e');
      t.e = 0.88;
      t.bouncy = true;
      t.tag = 'tramp';
    }
  }
  // ---- energy: over the wall with the trampoline, down the long chute
  S.plank(2.75, FLOOR, 2.75, 0.85, 0.02, COL.navy);
  S.plank(2.78, 0.64, 4.26, 0.46, 0.012, COL.woodDark);
  // ---- the ball
  const start = spawn === 0 ? onPlank(...sh, 0.25, 0.03) : SPAWNS[spawn]!;
  const hero = S.ball(start[0], start[1]);
  const st = spawn > 0 ? S.spawnState : null;
  if (st) {
    // the same ball, exactly as it came through the gate
    [hero.x, hero.y, hero.vx, hero.vy, hero.w] = st as [number, number, number, number, number];
  }
  S.hero = hero;
  S.latch = null;

  // ---- electricity: the ball closes the circuit of the lift it is standing on
  const FLY = 300; // kg: what the motor's flywheel and gears add to the inertia at the rope, so the motor takes a moment to get going
  const lift = S.slider(4.385, 0, 0, 1, 0.4, 0.6 + FLY);
  lift.add(-0.085, 0.012, 0.085, -0.012, 0.012);
  lift.add(-0.089, 0.012, -0.089, 0.062, 0.008); // lip: the ball rolls in over it and cannot roll back out
  lift.layer = 2;
  lift.mask = 3;
  lift.e = 0;
  lift.mu = 0.8;
  lift.smin = 0.4;
  lift.smax = 1.25;
  lift.tag = 'lift';
  if (spawn > EL) lift.s = lift.smax;
  S.plank(4.5, FLOOR, 4.5, 1.223, 0.012, '#8a949b').e = 0; // felt-lined: the ball stops dead against it
  const inSocket = parts.find((p) => p.slot === 's');
  const cir = new Circuit(4);
  const bat = cir.branch(0, 1, 0.5, 9);
  const sw = cir.branch(1, 2, 1e9);
  const fil = inSocket?.type === 'bulb' ? new Filament(2) : null; // a small lamp: 2 Ω cold, some 15 Ω white-hot
  const rOhm = inSocket ? Math.max(0.005, ((inSocket.x - 3.8) / LIFT.RAIL) * LIFT.RH) : 1e9; // the wire between the left end and the wiper
  const s1 = cir.branch(2, 3, rOhm);
  S.probes['R'] = rOhm;
  const mot = cir.branch(3, 0, 2, 0, 0.01);
  let closed = spawn > EL;
  let closedAt = -1;
  S.button(4.486, 0.46, Math.PI, () => {
    closedAt = S.t;
    S.probes['closed'] = S.t;
  });
  const wires: Wire[] = [
    mkWire([3.8, 1.05, 3.62, 1.05, 3.62, 1.45, 3.79, 1.45], () => bat.i),
    mkWire([4.01, 1.5, 4.2, 1.5, 4.2, 1.6, 4.3, 1.6], () => bat.i),
    mkWire([4.47, 1.6, 4.58, 1.6, 4.58, 0.46, 4.52, 0.46], () => bat.i),
    mkWire([4.5, 0.36, 4.15, 0.36, 4.15, 1.05, 4.0, 1.05], () => bat.i),
  ];
  let iPeak = 0;
  // a fuse wire in series: it warms with I², and melts when more than 3 A flows for a moment
  const I_FUSE = 3;
  let fuseHeat = 0;
  let melted = false;

  // ---- the stages in between
  MIDS.forEach((m, k) => m.build(S, parts, L.ox[k]!, hero, spawn <= 3 + k));
  // ---- lever: the ball drops into the cup of a counterweighted beam and tips it; the far end pulls the hammer's pin
  S.plank(4.52 + T, 1.22, 4.63 + T, 1.205);
  S.plank(4.755 + T, 1.2, 4.755 + T, 1.42, 0.01, '#8a949b').e = 0; // a felt pad: a ball that comes fast drops into the cup all the same
  const wedge = parts.find((p) => p.type === 'wedge' && p.slot);
  const notch = wedge ? 0 : -1;
  const d1 = wedge ? (wedge.x - (4.647 + T)) / Math.cos(LEVER.TILT) : LEVER.D1[1]!; // m from the cup end to where the fulcrum stands on its rail
  const d2 = LEVER.LEN - d1;
  const CX = 4.647 + T; // the cup end at rest
  const CY = 1.08;
  const beam = new Body('hinge');
  beam.x = CX + d1 * Math.cos(LEVER.TILT);
  beam.y = CY - d1 * Math.sin(LEVER.TILT);
  {
    // the bar and the rod standing on its short end, as one body about the fulcrum
    const mid = (d2 - d1) / 2;
    beam.m = LEVER.BEAM + LEVER.ROD;
    beam.cx = (LEVER.BEAM * mid + LEVER.ROD * d2) / beam.m;
    beam.I = LEVER.BEAM * (LEVER.LEN ** 2 / 12 + mid * mid) + LEVER.ROD * d2 * d2;
  }
  beam.add(-d1, 0, d2, 0, 0.012);
  beam.add(-d1, 0, -d1, 0.075, 0.01);
  beam.add(-d1 + 0.17, 0, -d1 + 0.17, 0.04, 0.01);
  beam.amin = -LEVER.TILT;
  beam.amax = -LEVER.TILT + Math.asin(LEVER.DROP / d1);
  beam.a = beam.amin;
  beam.mask = 2;
  beam.e = 0;
  beam.mu = 0.8;
  beam.damp = 1;
  beam.tag = 'lever';
  beam.frozen = notch < 0; // no fulcrum: the bar lies on its rest
  S.world.add(beam);
  const rise = (): number => d2 * (beam.a - beam.amin); // of the rod, m (small angles)
  let tipped = false;
  // ---- resonance: the lever's rod starts a crank that shakes the support of a pendulum; the swing has to grow until the string strikes the paddle
  const RX = 5.68 + T; // the support's middle
  const RY = 1.6;
  const bobP = parts.find((p) => p.slot === 'pen');
  const bob = bobP ? { len: Math.max(RES.L0, Math.min(RES.L1, RY - bobP.y)) } : null; // the string is as long as the bauble hangs low
  if (bob) S.probes['L'] = bob.len;
  let crankAt = -1;
  let crankA = 0;
  let pivot = 0;
  let th = 0;
  let om = 0;
  let swing = 0;
  let knocked = false;
  const claw = S.claw(6.25 + GAP + G2 + T, 1.2, 'bear');
  let burn = -1; // -1: candle not lit; then 0..1: how warm the strip is
  // ---- heat: the fuse lights a candle under a bimetal strip; brass grows more than steel, so the strip curls towards its steel side
  const strip: { type: string } | null = { type: 'strip' }; // brass on top
  const ctP = parts.find((p) => p.slot === 'ct');
  const yc = ctP ? ctP.y : -1; // the middle of the contact's two leaves
  S.probes['contactY'] = yc;
  const SX = 5.9 + GAP + G2 + T; // clamp of the strip
  const SY = 1.45;
  const SL = 0.35;
  const bend = (): number => (strip ? (strip.type === 'strip' ? -1 : 1) * STRIP.tip(STRIP.DT * Math.max(0, burn)) : 0); // of the tip, m; brass on top: down
  let dropped = false;
  let rung = false;
  // ---- the hanukkiah: the fuse lights the shamash; the flame goes from wick to wick, and the last candle's flame burns the thread that holds the hearth's shutter
  const HX = 5.63 + GAP + T; // the shamash
  const HAN = { STEP: 0.22, THREAD: 0.45 }; // s from one wick to the next; s for the flame to burn through the thread
  let hanAt = -1;
  let hanDone = false;
  const pist: { len: number } | null = { len: 5 }; // the piston's arm is as wide as the open one
  const reedP = parts.find((p) => p.slot === 'rd');
  const reedH = reedP ? reedP.y - 1.19 : -1; // m above the resting level; no reed: nothing to close
  S.probes['reedH'] = reedH;
  const UX = 5.86 + GAP + T; // the left edge of the U-tube's bay
  let ux = 0; // m the far level has risen
  let uv = 0;
  let uT = 0;
  let landed = false;
  let spilled = false;
  let reedT = 0;
  const lit = (k: number): boolean => hanAt >= 0 && S.t - hanAt >= Math.abs(k) * HAN.STEP; // k = -4..4, 0 is the shamash
  const threadGone = (): boolean => hanAt >= 0 && S.t - hanAt >= 4 * HAN.STEP + HAN.THREAD;
  // ---- fire: the hammer falls on the fire piston; the tinder lights the fuse
  const hamY = parts.find((p) => p.slot === 'hm')?.y ?? FIREP.H0;
  S.probes['hang'] = hamY - FIREP.ANVIL;
  const fire = fireModule(S, {
    X: 5.3 + GAP + T,
    plates: 0,
    mass: FIREP.M,
    hang: hamY,
    burst: 29 * 101325,
    held: true,
    thermo: [5.64 + GAP + T, 0.62, 0.1],
    plot: [4.6 + T, 0.5, 0.36, 0.24],
    fuse: [5.52 + GAP + T, 0.36, 5.84 + GAP + T, 0.36, 5.84 + GAP + T, 1.44, HX, 1.44, HX, 1.385],
    onFuseEnd: () => {
      hanAt = S.t; // the shamash is lit
      S.probes['stage'] = LEVER_G + 3; // the hanukkiah burns: the weights of the U-tube come to the tray
    },
  });
  // ---- delay: the box rides a clockwork cart; the claw opens one R·C after the strip has closed the contact
  const trim = parts.find((p) => p.slot === 'rt');
  const rTrim = trim ? DELAY.ohms(trim.x - (6.4 + GAP + G2 + T)) : 1e12;
  const cap = trim ? { len: DELAY.C * 1e6 } : null; // without the wiper the capacitor never charges
  S.probes['Rk'] = rTrim / 1000;
  const beltP = parts.find((p) => p.slot === 'bl');
  const gear = beltP ? { len: GEAR.ratio(beltP.x - (5.86 + GAP + G2 + T)) } : null;
  S.probes['ratio'] = gear ? gear.len : 0;
  let turn = 0; // turns of the first gear
  let gw = 0; // rad/s of the first gear
  const cart = S.slider(DELAY.X0 + T, FLOOR, 1, 0, 0, 40);
  cart.add(-DELAY.W, 0.012, -DELAY.W, DELAY.H, 0.01);
  cart.add(DELAY.W, 0.012, DELAY.W, DELAY.H, 0.01);
  cart.smin = 0;
  cart.smax = DELAY.RUN;
  cart.frozen = true;
  cart.tag = 'box';
  cart.mu = 0.3;
  const cartX = (): number => DELAY.X0 + T + cart.s;
  S.boxX = 6.25 + GAP + G2 + T;
  let contact = -1; // when the strip closed it
  // the wires of the last stages: charges run along each while its current flows, so it can be seen what sets off what
  const O2 = GAP + G2 + T;
  const wReed = [
    mkWire([UX + 0.5, 1.19 + Math.max(reedH, 0.02) + PRESS.BAND, UX + 0.5, 1.37, UX + G2 + 0.09, 1.37, UX + G2 + 0.09, 1.325], () => (burn >= 0 ? 1 : 0)),
    mkWire([UX + G2 + 0.12, 1.262, UX + G2 + 0.12, 1.2, UX + 0.54, 1.2, UX + 0.54, 1.19 + Math.max(reedH, 0.02), UX + 0.523, 1.19 + Math.max(reedH, 0.02)], () => (burn >= 0 ? 1 : 0)),
  ];
  const iCharge = (): number => (contact >= 0 && trim ? 0.25 + (1.5 * (DELAY.V0 - vc)) / DELAY.V0 : 0); // the charging current fades as the capacitor fills
  const wDelay = [
    mkWire([6.275 + O2, yc + 0.014, 6.36 + O2, yc + 0.014, 6.36 + O2, 1.2, 6.68 + O2, 1.2, 6.68 + O2, 1.075], iCharge),
    mkWire([6.68 + O2, 0.965, 6.68 + O2, 0.84, 6.33 + O2, 0.84, 6.33 + O2, yc - 0.014, 6.275 + O2, yc - 0.014], iCharge),
    // a branch to the pawl on the clockwork's gear: the same contact lets the cart go
    mkWire([6.33 + O2, 0.92, 5.845 + O2, 0.92], () => (contact >= 0 ? 1 : 0)),
    // from the voltmeter's relay to the claw
    mkWire([6.82 + O2, 1.095, 6.82 + O2, 1.62, 6.29 + O2, 1.62], () => (dropped ? 1 : 0)),
  ];
  let vc = 0; // V on the capacitor
  let inBox = 0;
  let lid = 0;
  // each law is pencilled where it acts; a thin line leads to the thing when the note cannot sit on it
  S.scribbles.push(
    ['a = 5/7 · g · sin θ', 0.5, 1.63, 0.03, 0.7, 1.5],
    ['m g h = ½ m v² + ½ I ω²', 1.66, 0.74, 0.03, 2.12, 0.52],
    ['P = U · I = m g v', 3.72, 1.68, 0.03, 4.3, 1.62],
    ['F₁ d₁ = F₂ d₂', 4.97 + T, 1.27, 0.03],
    ['T = 2π √(L / g)', 5.25 + T, 1.3, 0.028, 5.66 + T, 1.36],
    ['m g / A = ρ g h', 6.17 + GAP + T, 1.63, 0.028, 6.26 + GAP + T, 1.36],
    ['τ = R · C', 6.4 + GAP + G2 + T, 0.98, 0.03, 6.66 + GAP + G2 + T, 1.03],
    ['T · V ^ (γ−1) = const', 4.93 + GAP + T, 0.53, 0.026, 5.31 + GAP + T, 0.48],
    ['τ₁ = n · τ₂', 6.16 + GAP + G2 + T, 0.745, 0.024],
    ['m g h = n Cv ΔT', 5.3 + GAP + T, 1.7, 0.026],
    ['α brass > α steel', 5.9 + GAP + G2 + T, 1.52, 0.026],
  );
  S.probes['gate'] = spawn;
  {
    // chalk dust behind the ball: the last three seconds of its way; when a run comes to a stop short of the lever, they stay on the paper
    const trail: number[] = [];
    let last = -1;
    S.ents.push({
      update: () => {
        const h = S.hero;
        if (!h || S.t - last < 0.04 || Math.hypot(h.vx, h.vy) < 0.06) return;
        last = S.t;
        trail.push(h.x, h.y);
        if (trail.length > 150) trail.splice(0, 2);
      },
      draw: (c) => {
        if ((S.probes['gate'] ?? 0) >= LEVER_G) return;
        for (let i = 0; i < trail.length; i += 2) disc(c, trail[i]!, trail[i + 1]!, 0.0065, `rgba(170,60,35,${(0.2 + (0.4 * i) / trail.length).toFixed(3)})`, 0);
      },
    });
  }
  S.probes['stage'] = spawn; // the furthest stage the chain has reached: its parts come to the tray

  S.ents.push({
    update: (dt) => {
      // gates: the same ball has to pass them in order
      let g = S.probes['gate']!;
      if (g < 1 && hero.x > 1.0 && hero.y > 1.2) g = 1;
      if (g === 1 && hero.x > 2.9 && hero.x < 4.5) g = 2;
      if (g >= 2 && g < LEVER_G) {
        const k = g - 2; // the next stage in between, or the lever after the last of them
        if (k < MIDS.length ? MIDS[k]!.gate(hero, L.ox[k]!) : hero.x > 4.56 + T && hero.y > 1.1) g += 1;
      }
      if (g !== S.probes['gate']) {
        S.probes['gate'] = g;
        S.probes['stage'] = Math.max(S.probes['stage'] ?? 0, g);
        S.probes['g' + g] = S.t;
        S.gateStates[g] = [hero.x, hero.y, hero.vx, hero.vy, hero.w];
        if (!S.quiet) fx.tone(500 + g * 130, 0.18, 'triangle', 0.1);
      }
      // the relay of the lift waits half a second for the ball to settle
      if (closedAt >= 0 && S.t - closedAt > 0.5) closed = true;
      if (closedAt >= 0 && !closed) S.keepAlive();
      S.probes['rise'] = Math.max(S.probes['rise'] ?? 0, rise());
      if (!tipped && rise() >= LEVER.NEED) {
        tipped = true;
        S.probes['tipped'] = S.t;
        S.probes['stage'] = LEVER_G + 1; // the rod lets the clockwork of the crank go: the baubles come to the tray
        crankAt = S.t;
        if (!S.quiet) fx.click(0.7, 700, 0.06);
      }
      if (crankAt >= 0 && !knocked) {
        const tau = S.t - crankAt;
        const run = tau < (bob ? RES.RUN : 1.5);
        const w = (2 * Math.PI) / RES.T0;
        // the support goes as A sin(w t) while the clockwork runs
        const acc = run ? -RES.A * w * w * Math.sin(w * tau) : 0;
        pivot = run ? RES.A * Math.sin(w * tau) : pivot * 0.98;
        if (run) {
          S.keepAlive();
          crankA = w * tau;
          if (!S.quiet && Math.floor(tau / RES.T0) !== Math.floor((tau - dt) / RES.T0)) fx.click(0.25, 1400, 0.02);
        }
        if (bob) {
          [th, om] = RES.step(th, om, bob.len, acc, dt);
          swing = Math.max(swing, Math.abs(th));
          S.probes['swing'] = swing;
          if (th >= RES.TH && bob.len >= 0.224) { // the string, or the bauble itself (2.6 cm across), reaches the paddle 25 cm down
            // the string comes against the paddle: the pin of the hammer is out
            knocked = true;
            S.probes['knock'] = S.t;
            S.probes['tKnock'] = tau;
            S.probes['stage'] = LEVER_G + 2; // the hammer falls: the plates of the fire come to the tray
            fire.release();
            if (!S.quiet) fx.click(0.8, 500, 0.07);
          }
        }
      } else if (bob && knocked) [th, om] = RES.step(th, om, bob.len, 0, dt);
      sw.R = closed && !melted ? 0.002 : 1e9;
      if (fil) s1.R = fil.R;
      mot.E = -KM * lift.sv; // back-EMF of the drum
      cir.step(dt);
      fil?.step(s1.i, dt);
      // the rope pulls with the motor's torque; nothing but the current holds the platform at the top
      lift.force += KM * mot.i - 2 * lift.sv + FLY * G; // (the flywheel has inertia but no weight)
      fuseHeat += (dt * ((bat.i / I_FUSE) ** 2 - fuseHeat)) / 0.04;
      if (!melted && fuseHeat > 1) {
        melted = true;
        S.probes['melted'] = S.t;
        if (!S.quiet) {
          fx.click(0.8, 2500, 0.03);
          fx.spawn('spark', 3.62, 1.25, 14, 1.0, '#ffd35a', 0.006, 0.4, -2, 0.5);
          fx.spawn('smoke', 3.62, 1.25, 4, 0.1, '#6d6257', 0.012, 0.9, 0.6);
        }
      }
      for (const w of wires) w.phase += w.cur() * 0.12 * dt;
      iPeak = Math.max(iPeak, bat.i);
      S.probes['Ipeak'] = iPeak;
      S.probes['I'] = bat.i;
      S.probes['lift'] = lift.s;
      if (mot.i > 0.3 && lift.s < lift.smax - 0.002 && Math.abs(lift.sv) > 0.004) S.keepAlive();
      if (fil && closed && fil.T < 1500 && !melted) S.keepAlive(); // the lamp is still warming up
      if (!S.quiet) fx.setHum(40 + Math.abs(lift.sv) * 300, Math.min(0.1, Math.abs(mot.i) * 0.04 * (lift.s < lift.smax - 0.002 ? 1 : 0)));
      if (hanAt >= 0 && !hanDone) {
        S.keepAlive();
        if (threadGone() && !S.probes['thread']) {
          S.probes['thread'] = S.t;
          S.probes['tThread'] = S.t - hanAt;
        }
        const since = S.t - hanAt - 4 * HAN.STEP - HAN.THREAD; // s since the thread burnt through
        const fallT = Math.sqrt((2 * PRESS.DROP) / G);
        if (pist && since >= 0) {
          const a1 = pist.len * 1e-4;
          const q = PRESS.A / a1;
          if (!landed && since >= fallT) {
            // the weight lands on the piston and stays: its momentum goes into the whole column
            landed = true;
            uv = (PRESS.MW * G * fallT * q) / (PRESS.RHO * PRESS.A * PRESS.LC + (PRESS.MP + PRESS.MW) * q * q);
            if (!S.quiet) fx.click(0.5, 300, 0.05);
          }
          if (landed) {
            [ux, uv] = PRESS.step(ux, uv, a1, dt);
            if (ux * q >= PRESS.STROKE - 1e-6) S.probes['bottom'] = S.t;
            if (ux > PRESS.RIM) {
              // over the rim of the open arm: the water runs out
              ux = PRESS.RIM;
              uv = Math.min(uv, 0);
              if (!spilled) S.probes['spill'] = S.t;
              spilled = true;
            }
            uT += dt;
            S.probes['uRise'] = ux;
            S.probes['uPeak'] = Math.max(S.probes['uPeak'] ?? 0, ux);
            reedT = Math.abs(ux - reedH) < PRESS.BAND ? reedT + dt : 0;
            if (reedT > PRESS.HOLD && burn < 0) {
              burn = 0; // the reed has closed: the glow wire lights the log under the strip
              S.probes['reed'] = S.t;
              S.probes['stage'] = LEVER_G + 4;
              if (!S.quiet) fx.tone(880, 0.1, 'square', 0.05);
            }
          }
        }
        if (!(since < 0 || (pist && (!landed || uT < 2.5)))) hanDone = true;
      }
      if (burn >= 0 && burn < 1) {
        // the strip warms towards the flame's temperature
        burn += (dt * (1.02 - burn)) / 0.7;
        if (burn < 0.98) S.keepAlive();
        S.probes['bend'] = bend();
        // the ring of the claw's string hangs on the tip: when the tip dips, it slides off
        if (contact < 0 && ctP && yc < SY - 0.016 && bend() <= yc - SY + 0.004) {
          // the tip presses the two leaves of the contact together: the cart is let go, the capacitor starts to charge
          contact = S.t;
          S.probes['contact'] = S.t;
          S.probes['dTdrop'] = STRIP.DT * burn; // K above the room when the contact closed
          S.probes['stage'] = LEVER_G + 5; // the cart's drive is next
          if (!S.quiet) fx.tone(660, 0.08, 'square', 0.05);
        }
      }
      if (contact >= 0) {
        const t = S.toy;
        // the clockwork runs while there is something to wait for: the claw, or for 3 s
        const wait = dropped ? S.t - (S.probes['dropped'] ?? 0) < 1.5 : cap ? true : S.t - contact < 3;
        const stop = S.won || !gear || !wait || cart.s >= cart.smax - 1e-4;
        if (stop) gw = 0;
        else {
          gw = GEAR.step(gw, gear.len, dt);
          turn += (gw * dt) / (2 * Math.PI);
          S.keepAlive();
        }
        cart.sv = stop ? 0 : gw * gear.len * GEAR.RB;
        if (cart.s > 0.02 && (S.probes['stage'] ?? 0) < LEVER_G + 6) S.probes['stage'] = LEVER_G + 6; // the cart runs: what is left is the delay
        cart.frozen = stop;
        if (cap && !dropped) {
          vc += (dt * (DELAY.V0 - vc)) / (rTrim * cap.len * 1e-6);
          S.keepAlive();
          if (vc >= DELAY.K * DELAY.V0) {
            dropped = true;
            S.probes['dropped'] = S.t;
            S.probes['tDelay'] = S.t - contact;
            S.probes['cartAt'] = cart.s;
            claw.release();
          }
        }
        S.probes['vc'] = vc;
        if (t && dropped) {
          if (Math.abs(t.x - cartX()) < DELAY.W && t.y < FLOOR + DELAY.H && Math.hypot(t.vx - cart.sv, t.vy) < 0.6) inBox += dt;
          else inBox = 0;
          if (inBox > 0 && inBox <= dt && !S.quiet) fx.tone(1200, 0.12, 'sine', 0.12, 0, 1700);
          if (inBox > 0.25) S.win();
        }
        if (S.won) lid = Math.min(1, lid + dt * 2.2);
      }
    },
    draw: (c) => {
      sign(c, 0.62, 1.2, 'GRAVITY');
      sign(c, 2.2, 1.25, 'ENERGY');
      sign(c, 3.9, 0.8, 'ELECTRICITY');
      MIDS.forEach((m, k) => sign(c, L.ox[k]! + (m.signX ?? m.at), m.signY, m.name));
      sign(c, 4.9 + T, 1.4, 'LEVER');
      sign(c, 5.1 + GAP + T, 0.4, 'FIRE');
      sign(c, 6.08 + GAP + G2 + T, 1.66, 'HEAT');
      sign(c, 6.66 + GAP + G2 + T, 1.52, 'DELAY');
      sign(c, 5.95 + GAP + G2 + T, 0.655, 'GEARS');
      {
        // the ruler of the cart, and the plumb line of the claw
        const RY = 0.56;
        line(c, [DELAY.X0 + T, RY, DELAY.X0 + T + DELAY.RUN, RY], 'rgba(42,32,25,0.6)', LW * 0.6);
        for (let k = 0; k <= 7; k++) {
          const x = DELAY.X0 + T + 0.1 * k;
          line(c, [x, RY, x, RY + 0.018], 'rgba(42,32,25,0.6)', LW * 0.6);
          if (k) text(c, k * 10 + (k === 7 ? ' cm' : ''), x, RY + 0.036, 0.022, 'rgba(42,32,25,0.75)');
        }
        {
          // the clockwork's gear turns once a second; its partner carries the drum of the cart's belt
          const AX = 5.89 + GAP + G2 + T;
          const BX = 6.01 + GAP + G2 + T;
          const GY = 0.8;
          line(c, [5.82 + GAP + G2 + T, 0.745, 5.76 + GAP + G2 + T, FLOOR + 0.02, DELAY.X0 + T + DELAY.RUN + 0.2, FLOOR + 0.02], '#5a4630', LW * 0.6);
          disc(c, 5.76 + GAP + G2 + T, FLOOR + 0.02, 0.01, COL.brass, LW * 0.5);
          disc(c, DELAY.X0 + T + DELAY.RUN + 0.2, FLOOR + 0.02, 0.01, COL.brass, LW * 0.5);
          {
            // two cones, thick end against thin end: the spring turns the upper one, the lower one carries the drum of the cart's belt
            const x0 = 5.86 + GAP + G2 + T;
            const x1 = x0 + GEAR.RAIL;
            const cone = (y: number, ra: number, rb: number, ph: number, fill: string): void => {
              c.beginPath();
              c.moveTo(x0, y - ra);
              c.lineTo(x1, y - rb);
              c.lineTo(x1, y + rb);
              c.lineTo(x0, y + ra);
              c.closePath();
              c.fillStyle = fill;
              c.fill();
              c.strokeStyle = INK;
              c.lineWidth = LW * 0.8;
              c.stroke();
              for (let k = 0; k < 4; k++) {
                const a = ph + (k * Math.PI) / 2;
                if (Math.cos(a) > 0) line(c, [x0, y + ra * Math.sin(a), x1, y + rb * Math.sin(a)], 'rgba(42,32,25,0.45)', LW * 0.5);
              }
              line(c, [x0 - 0.03, y, x0, y], '#59636b', LW * 1.6);
              line(c, [x1, y, x1 + 0.02, y], '#59636b', LW * 1.6);
            };
            const n = gear ? gear.len : 0;
            cone(0.86, GEAR.RA, GEAR.RZ, turn * 2 * Math.PI, COL.brass);
            cone(0.76, GEAR.RZ, GEAR.RA, turn * 2 * Math.PI * n, '#aab3b8');
            // the spring's barrel on the upper shaft, the drum on the lower
            disc(c, x0 - 0.04, 0.86, 0.026, COL.brass, LW * 0.7);
            line(c, [x0 - 0.04, 0.86, x0 - 0.04 + 0.022 * Math.cos(turn * 2 * Math.PI), 0.86 + 0.022 * Math.sin(turn * 2 * Math.PI)], INK, LW * 0.6);
            disc(c, x0 - 0.04, 0.76, 0.016, '#8d979e', LW * 0.7);
            if (beltP) {
              const u = (beltP.x - x0) / GEAR.RAIL;
              const r1 = GEAR.RA + (GEAR.RZ - GEAR.RA) * u;
              const r2 = GEAR.RZ - (GEAR.RZ - GEAR.RA) * u;
              box(c, beltP.x - 0.008, 0.76 - r2 - 0.004, 0.016, 0.1 + r1 + r2 + 0.008, '#5a4630', 0.005, LW * 0.6);
              const m = ((turn * 2 * Math.PI * r1) % 0.03) + 0.03;
              for (let q = 0; q < 5; q++) {
                const yy = 0.76 - r2 + ((m + q * 0.03) % (0.1 + r1 + r2));
                line(c, [beltP.x - 0.006, yy, beltP.x + 0.006, yy], 'rgba(251,246,230,0.5)', LW * 0.4);
              }
              text(c, '1 : ' + (n >= 1 ? n.toFixed(1) : n.toFixed(2)), x1 + 0.1, 0.81, 0.024, INK);
            }
            text(c, 'spring 0.1 N m', x0 + 0.03, 0.965, 0.02, 'rgba(42,32,25,0.75)');
            text(c, 'cart 0.047 N m', x0 - 0.14, 0.72, 0.02, 'rgba(42,32,25,0.75)');
            // the pawl: a magnet lifts it off the barrel when the strip's contact closes
            const up = contact >= 0;
            box(c, x0 - 0.062, 0.905, 0.044, 0.03, up ? COL.mustard : '#59636b', 0.005, LW * 0.6);
            line(c, [x0 - 0.04, 0.905, x0 - 0.04, 0.88 + (up ? 0.022 : 0)], INK, LW * 1.4);
          }
          text(c, '10 cm / turn', 5.69 + GAP + G2 + T, 0.62, 0.02, 'rgba(42,32,25,0.75)');
        }
        c.save();
        c.setLineDash([0.008, 0.012]);
        line(c, [6.25 + GAP + G2 + T, 0.98, 6.25 + GAP + G2 + T, RY + 0.06], 'rgba(42,32,25,0.4)', LW * 0.5);
        c.restore();
        c.beginPath();
        c.moveTo(6.25 + GAP + G2 + T, RY - 0.004);
        c.lineTo(6.262 + GAP + G2 + T, RY - 0.028);
        c.lineTo(6.238 + GAP + G2 + T, RY - 0.028);
        c.closePath();
        c.fillStyle = COL.red;
        c.fill();
        // the cart's pointer, the box behind
        const cx = cartX();
        line(c, [cx, FLOOR + DELAY.H, cx, RY - 0.004], '#59636b', LW * 0.7);
        box(c, cx - DELAY.W - 0.01, FLOOR, 2 * DELAY.W + 0.02, DELAY.H, COL.teal, 0.004);
        box(c, cx - DELAY.W - 0.01, FLOOR, 2 * DELAY.W + 0.02, DELAY.H, 'rgba(0,0,0,0.3)', 0.004, 0);
        // the circuit: contact, 10 kΩ, the capacitor, 9 V; a voltmeter across the capacitor works the relay of the claw
        const cu = '#b5653a';
        const live = contact >= 0;
        for (const w of [...wDelay, ...wReed]) w.phase += w.cur() * 0.004;
        for (const w of wDelay.slice(0, 3)) drawWire(c, w, 1);
        // the contact under the strip's tip: two brass leaves, a red cap on the upper one that the tip presses down
        if (ctP) {
          box(c, 6.235 + O2, yc - 0.02, 0.055, 0.008, COL.brass, 0.002, LW * 0.5);
          box(c, 6.235 + O2, yc + (live ? -0.01 : 0.012), 0.055, 0.008, COL.brass, 0.002, LW * 0.5);
          box(c, 6.243 + O2, yc + (live ? -0.002 : 0.02), 0.02, 0.012, COL.red, 0.004, LW * 0.5);
          if (live) disc(c, 6.262 + O2, yc - 0.008, 0.02, 'rgba(255,226,122,0.45)', 0);
        }
        {
          // the trimmer: a track of carbon, the wiper on it; the current goes through the part left of the wiper
          const x0 = 6.4 + GAP + G2 + T;
          box(c, x0, 1.184, DELAY.RAIL, 0.032, '#4a4038', 0.008, LW * 0.6);
          if (trim) box(c, x0, 1.184, Math.max(0.004, trim.x - x0), 0.032, '#b5653a', 0.008, LW * 0.6);
          for (const k of [1, 2, 3, 5, 10, 20, 30]) {
            const x = x0 + DELAY.railOf(k * 1000);
            line(c, [x, 1.18, x, 1.166], 'rgba(42,32,25,0.6)', LW * 0.5);
            if (k === 1 || k === 3 || k === 10 || k === 30) text(c, String(k), x, 1.148, 0.019, 'rgba(42,32,25,0.75)');
          }
          text(c, 'kΩ', x0 + DELAY.RAIL + 0.035, 1.148, 0.019, 'rgba(42,32,25,0.75)');
          if (trim) {
            c.save();
            c.translate(trim.x, 1.2);
            drawPart(c, 'wiper');
            c.restore();
          }
        }
        drawBattery(c, 6.5 + GAP + G2 + T, 0.84);
        {
          line(c, [6.68 + GAP + G2 + T, 1.075, 6.68 + GAP + G2 + T, 0.965], cu, LW * 0.8);
          c.save();
          c.translate(6.68 + GAP + G2 + T, 1.02);
          drawPart(c, 'ecap', DELAY.C * 1e6);
          c.restore();
        }
        line(c, [6.68 + GAP + G2 + T, 1.13, 6.82 + GAP + G2 + T, 1.13, 6.82 + GAP + G2 + T, 1.095], cu, LW * 0.5);
        line(c, [6.68 + GAP + G2 + T, 0.9, 6.82 + GAP + G2 + T, 0.9, 6.82 + GAP + G2 + T, 0.945], cu, LW * 0.5);
        dial(c, 6.82 + GAP + G2 + T, 1.02, 0.075, vc, 0, 9, 'V', { ticks: [0, 3, 6, 9], mark: DELAY.K * DELAY.V0 });
        // the relay's line to the claw
        drawWire(c, wDelay[3]!, 1);
      }
      {
        // the cord from the beam's short arm to the pin of the hammer
        // the beam, its three notches with their arm ratios, the fulcrum
        const co = Math.cos(beam.a);
        const si = Math.sin(beam.a);
        const P = (lx: number, ly: number): [number, number] => [beam.x + lx * co - ly * si, beam.y + lx * si + ly * co];
        {
          // a rail under the bar with the arm ratios marked on it; the fulcrum stands anywhere along it
          const ux = Math.cos(LEVER.TILT);
          const uy = -Math.sin(LEVER.TILT);
          const at = (d: number, o: number): [number, number] => [CX + d * ux + o * uy, CY + d * uy - o * ux];
          line(c, [...at(LEVER.R0, 0.075), ...at(LEVER.R1, 0.075)], 'rgba(42,32,25,0.45)', LW * 0.5);
          for (const r of [1, 2, 3, 4, 6, 9]) {
            const d = (LEVER.LEN * r) / (r + 1);
            line(c, [...at(d, 0.075), ...at(d, 0.092)], 'rgba(42,32,25,0.6)', LW * 0.5);
            if (r !== 3 && r !== 6) text(c, r + ' : 1', at(d, r === 4 ? 0.15 : 0.115)[0] - 0.012, at(d, r === 4 ? 0.15 : 0.115)[1] - 0.004, 0.02, 'rgba(42,32,25,0.75)');
          }
          if (wedge) {
            c.save();
            c.translate(...at(d1, 0.035));
            drawPart(c, 'wedge');
            c.restore();
          }
        }
        capsule(c, ...P(-d1, 0), ...P(d2, 0), 0.012, COL.copper);
        capsule(c, ...P(-d1, 0), ...P(-d1, 0.075), 0.01, COL.copper);
        capsule(c, ...P(-d1 + 0.17, 0), ...P(-d1 + 0.17, 0.04), 0.01, COL.copper);
        // the latch rod on the short arm: it has to rise 2 cm to rock the crank that pulls the pin
        const [tx, ty] = P(d2, 0);
        const top = 1.6 + (ty - (CY - LEVER.LEN * Math.sin(LEVER.TILT)));
        line(c, [tx, ty, tx, top], '#59636b', LW * 1.6);
        box(c, tx - 0.04, ty + 0.2, 0.08, 0.1, '#59636b', 0.008, LW * 0.7);
        text(c, '2.5 kg', tx, ty + 0.25, 0.02, '#e9e2cf');
        // the mark the rod's head has to reach
        const y0 = 1.6;
        line(c, [tx + 0.03, y0, tx + 0.075, y0], 'rgba(42,32,25,0.5)', LW * 0.4);
        line(c, [tx + 0.03, y0 + LEVER.NEED, tx + 0.075, y0 + LEVER.NEED], COL.red, LW * 0.6);
        text(c, '2 cm', tx + 0.11, y0 + 0.01, 0.02, 'rgba(42,32,25,0.7)');
        // a drag tick: how high the rod's head has come at most (short of the red line: the wedge is in the wrong place)
        const mx = S.probes['rise'] ?? 0;
        if (mx > 0.0015) line(c, [tx - 0.05, y0 + Math.min(mx, 0.05), tx - 0.018, y0 + Math.min(mx, 0.05)], COL.navy, LW * 0.9);
        disc(c, tx, top, 0.012, tipped ? COL.red : COL.brass, LW * 0.5);
        // the rod's cord to the latch of the crank
        const WX = RX - 0.26;
        line(c, [tx, top, 5.16 + T, 1.72, WX, 1.72, WX, RY + 0.05], '#5a4630', LW * 0.7);
        disc(c, 5.16 + T, 1.72, 0.012, COL.brass, LW * 0.5);
        disc(c, WX, 1.72, 0.012, COL.brass, LW * 0.5);
        // the crank: one turn a second, and its rod to the sliding support
        const px = RX + pivot; // at its true size: 1 cm each way
        line(c, [RX - 0.16, RY, RX + 0.16, RY], '#59636b', LW * 2.2);
        line(c, [RX - 0.16, RY, RX + 0.16, RY], '#aab3b8', LW * 0.9);
        disc(c, WX, RY, 0.05, COL.brass, LW * 0.8);
        line(c, [WX, RY, WX + 0.045 * Math.sin(crankA), RY + 0.045 * Math.cos(crankA)], INK, LW * 0.6); // a hand on the wheel shows it turning
        disc(c, WX, RY, 0.006, INK, 0);
        const kx = WX + RES.A * Math.sin(crankA); // the crank pin stands 1 cm off the axle
        const ky = RY + RES.A * Math.cos(crankA);
        line(c, [kx, ky, px - 0.03, RY], '#59636b', LW * 1.2);
        disc(c, kx, ky, 0.008, COL.red, LW * 0.5);
        box(c, px - 0.03, RY - 0.016, 0.06, 0.032, COL.navy, 0.006, LW * 0.7);
        text(c, '1 turn = 1 s', WX, RY - 0.085, 0.022, 'rgba(42,32,25,0.75)');
        text(c, '± 1 cm', RX + 0.02, RY + 0.04, 0.02, 'rgba(42,32,25,0.6)');
        // a ruler of lengths under the support
        for (let k = 1; k <= 5; k++) {
          line(c, [RX + 0.2, RY - k * 0.1, RX + 0.22, RY - k * 0.1], 'rgba(42,32,25,0.6)', LW * 0.5);
          text(c, k * 10 + (k === 5 ? ' cm' : ''), RX + 0.25, RY - k * 0.1, 0.02, 'rgba(42,32,25,0.75)', 'left');
        }
        line(c, [RX + 0.2, RY, RX + 0.2, RY - 0.5], 'rgba(42,32,25,0.6)', LW * 0.5);
        // on the ruler's other side: the time of one swing of a pendulum that long
        for (const Ts of [0.8, 1, 1.2, 1.4]) {
          const Lp = (G * Ts * Ts) / (4 * Math.PI * Math.PI);
          line(c, [RX + 0.18, RY - Lp, RX + 0.2, RY - Lp], 'rgba(42,32,25,0.6)', LW * 0.5);
          text(c, Ts + ' s', RX + 0.17, RY - Lp, 0.02, 'rgba(42,32,25,0.75)', 'right');
        }
        // the paddle on the pin's cord: the string of a swing 20° wide strikes it
        const PL = 0.25;
        const pdx = RX + PL * Math.sin(RES.TH) + 0.012;
        const pdy = RY - PL * Math.cos(RES.TH);
        const kick = knocked ? 0.03 : 0;
        line(c, [pdx + kick, pdy + 0.04, pdx + kick, pdy - 0.04], INK, LW * 2.4);
        line(c, [pdx + kick, pdy + 0.04, pdx + kick, pdy - 0.04], COL.red, LW * 1.2);
        line(c, [pdx + kick, pdy, RX + 0.36, pdy, RX + 0.36, hamY - 0.04, 5.3 + GAP + T - 0.135, hamY - 0.04], '#5a4630', LW * 0.7);
        disc(c, RX + 0.36, pdy, 0.01, COL.brass, LW * 0.5);
        if (swing > 0.02 && bob) {
          // chalk: the widest swing so far
          c.beginPath();
          c.arc(RX, RY, bob.len + 0.05, -Math.PI / 2 - swing, -Math.PI / 2 + swing);
          c.strokeStyle = 'rgba(42,32,25,0.35)';
          c.lineWidth = LW * 0.6;
          c.stroke();
        }
        if (bob) {
          const bx2 = px + bob.len * Math.sin(th);
          const by2 = RY - bob.len * Math.cos(th);
          line(c, [px, RY - 0.016, bx2, by2], '#5a4630', LW * 0.7);
          c.save();
          c.translate(bx2, by2);
          c.rotate(th);
          drawPart(c, 'bob', -0.25);
          c.restore();
        } else line(c, [px, RY - 0.016, px, RY - 0.04], '#5a4630', LW * 0.7);
        sign(c, RX, 0.9, 'RESONANCE');
      }
      {
        // the bell over the box: it rings when the gift is in
        const bx = 6.52 + GAP + G2 + T;
        const by = 1.36;
        const since = S.won ? S.t - S.wonAt : -1;
        if (S.won && !rung) {
          rung = true;
          if (!S.quiet) fx.bell();
        }
        const sw = since >= 0 ? 0.5 * Math.sin(since * 9) * Math.exp(-since * 0.9) : 0;
        line(c, [bx - 0.08, by + 0.12, bx, by + 0.12, bx, by + 0.085], '#59636b', LW * 1.4);
        c.save();
        c.translate(bx, by + 0.085);
        c.rotate(sw);
        c.beginPath();
        c.moveTo(-0.012, 0);
        c.quadraticCurveTo(-0.04, -0.02, -0.042, -0.075);
        c.lineTo(-0.056, -0.09);
        c.lineTo(0.056, -0.09);
        c.lineTo(0.042, -0.075);
        c.quadraticCurveTo(0.04, -0.02, 0.012, 0);
        c.closePath();
        c.fillStyle = COL.brass;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = LW * 0.8;
        c.stroke();
        disc(c, 0.02 * Math.sin(since >= 0 ? since * 9 + 1 : 0) * (since >= 0 ? Math.exp(-since * 0.9) : 0), -0.098, 0.012, '#8a6a2a', LW * 0.6);
        c.restore();
        // a star on top of the claw's rail
        c.save();
        c.translate(6.25 + GAP + G2 + T, 1.72);
        c.beginPath();
        for (let k = 0; k < 10; k++) {
          const rr = k % 2 ? 0.02 : 0.048;
          c.lineTo(Math.sin((k * Math.PI) / 5) * rr, Math.cos((k * Math.PI) / 5) * rr);
        }
        c.closePath();
        c.fillStyle = '#ffd35a';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = LW * 0.7;
        c.stroke();
        c.restore();
      }
      // lift shaft
      line(c, [4.285, FLOOR, 4.285, 0.4], '#8a949b', LW * 1.4);
      for (const w of wires) drawWire(c, w, 1);
      drawBattery(c, 3.9, 1.05);
      disc(c, 3.79, 1.45, 0.014, COL.brass, LW * 0.6);
      disc(c, 4.01, 1.45, 0.014, COL.brass, LW * 0.6);
      {
        // the rheostat: bare resistance wire wound on a rod, a wiper on a brass bar above it; the current goes through the turns left of the wiper
        const xw = inSocket ? inSocket.x : 3.8;
        box(c, 3.8, 1.432, LIFT.RAIL, 0.036, '#d9cfb8', 0.01, LW * 0.6);
        for (let k = 0; k <= 40; k++) {
          const x = 3.8 + (k / 40) * LIFT.RAIL;
          line(c, [x - 0.002, 1.434, x + 0.002, 1.466], inSocket && x <= xw + 1e-6 ? '#b5653a' : 'rgba(42,32,25,0.3)', LW * 0.5);
        }
        line(c, [3.8, 1.5, 4.01, 1.5, 4.01, 1.45], '#b08a3c', LW * 1.2);
        for (let k = 0; k <= 4; k++) {
          const x = 3.8 + (k / 4) * LIFT.RAIL;
          line(c, [x, 1.425, x, 1.41], 'rgba(42,32,25,0.6)', LW * 0.5);
          text(c, k * 5 + (k === 4 ? ' Ω' : ''), x + (k === 4 ? 0.012 : 0), 1.39, 0.02, 'rgba(42,32,25,0.75)');
        }
        if (inSocket) {
          c.save();
          c.translate(xw, 1.45);
          drawPart(c, 'wiper');
          c.restore();
        }
      }
      dial(c, 3.3, 1.42, 0.1, bat.i, 0, 5, 'A', { ticks: [0, 1, 2, 3, 4, 5], peak: iPeak, red: I_FUSE, mark: ((0.6 + 0.88) * G) / KM }); // the mark: the current whose pull just carries platform and ball
      {
        // the fuse: a hair of wire in a glass tube, marked with what it stands
        const fx0 = 3.62;
        const fy = 1.25;
        box(c, fx0 - 0.016, fy - 0.05, 0.032, 0.1, 'rgba(210,235,240,0.9)', 0.012, LW * 0.6);
        box(c, fx0 - 0.018, fy - 0.056, 0.036, 0.016, COL.brass, 0.003, LW * 0.5);
        box(c, fx0 - 0.018, fy + 0.04, 0.036, 0.016, COL.brass, 0.003, LW * 0.5);
        if (melted) {
          line(c, [fx0, fy - 0.04, fx0 - 0.004, fy - 0.018], INK, LW * 0.4);
          line(c, [fx0, fy + 0.04, fx0 + 0.004, fy + 0.02], INK, LW * 0.4);
          disc(c, fx0, fy, 0.012, 'rgba(60,52,46,0.35)', 0);
        } else {
          const h = Math.min(1, fuseHeat);
          line(c, [fx0, fy - 0.04, fx0, fy + 0.04], `rgb(${Math.round(90 + 165 * h)},${Math.round(80 + 80 * h)},${Math.round(70 - 30 * h)})`, LW * (0.4 + 0.5 * h));
        }
        text(c, '3 A', fx0 - 0.07, fy, 0.028, 'rgba(42,32,25,0.75)');
      }
      // rope, drum and motor
      line(c, [4.385, 1.56, 4.385, lift.s + 0.02], '#5a4630', LW * 0.7);
      box(c, 4.3, 1.52, 0.17, 0.16, '#3f6f95', 0.014);
      disc(c, 4.385, 1.6, 0.05, '#c9d3da', LW * 0.7);
      const a = lift.s / 0.02;
      for (let k = 0; k < 3; k++) line(c, [4.385, 1.6, 4.385 + Math.cos(a + k * 2.094) * 0.045, 1.6 + Math.sin(a + k * 2.094) * 0.045], INK, LW * 0.6);
      // the string of the claw, which the fuse burns
      {
        // clamp, candle, strip, ring and string
        box(c, SX - 0.05, SY - 0.03, 0.05, 0.06, '#59636b', 0.006, LW * 0.7);
        line(c, [SX - 0.025, SY + 0.03, SX - 0.025, 1.6], '#59636b', LW * 1.4);
        {
          // the hanukkiah: eight candles and the shamash, a wick cord from flame to flame
          const hy = 1.16;
          line(c, [HX, hy - 0.1, HX, hy], INK, LW * 2.6);
          line(c, [HX, hy - 0.1, HX, hy], COL.brass, LW * 1.5);
          box(c, HX - 0.07, hy - 0.115, 0.14, 0.022, COL.brass, 0.006, LW * 0.7);
          for (let k = 1; k <= 4; k++) {
            c.beginPath();
            c.arc(HX, hy + 0.1, 0.045 * k, Math.PI, 2 * Math.PI);
            c.strokeStyle = INK;
            c.lineWidth = LW * 2.2;
            c.stroke();
            c.strokeStyle = COL.brass;
            c.lineWidth = LW * 1.2;
            c.stroke();
          }
          for (let k = -4; k <= 4; k++) {
            const x = HX + k * 0.045;
            const top = k ? 1.33 : 1.375;
            if (!k) line(c, [x, hy, x, hy + 0.14], COL.brass, LW * 1.5);
            box(c, x - 0.009, hy + (k ? 0.1 : 0.14), 0.018, top - hy - (k ? 0.1 : 0.14), k ? (k % 2 ? '#f3ead2' : '#6f9fc8') : '#f3ead2', 0.003, LW * 0.5);
            line(c, [x, top, x, top + 0.01], INK, LW * 0.4);
            if (lit(k)) {
              const f = 0.022 + Math.random() * 0.006;
              c.beginPath();
              c.moveTo(x - 0.007, top + 0.008);
              c.quadraticCurveTo(x - 0.011, top + 0.008 + f, x, top + 0.008 + f * 1.8);
              c.quadraticCurveTo(x + 0.011, top + 0.008 + f, x + 0.007, top + 0.008);
              c.fillStyle = '#ffb53a';
              c.fill();
            }
          }
          // the thread over the last flame holds a weight over the piston of the U-tube
          const gone = threadGone();
          const x1 = UX + 0.2;
          const x2 = UX + 0.44;
          const Y0 = 1.19; // the resting level
          const since = hanAt >= 0 ? S.t - hanAt - 4 * HAN.STEP - HAN.THREAD : -1;
          if (!gone) line(c, [HX + 0.14, 1.52, HX + 0.18, 1.375, x1 - 0.06, 1.56, x1, 1.56, x1, 1.45], lit(4) ? '#c44a3a' : '#8a6a3a', LW * 0.7);
          else line(c, [x1 - 0.06, 1.56, x1, 1.56, x1, 1.5], '#8a6a3a', LW * 0.7);
          disc(c, HX + 0.14, 1.52, 0.006, INK, 0);
          disc(c, x1 - 0.06, 1.56, 0.01, COL.brass, LW * 0.5);
          disc(c, x1, 1.56, 0.01, COL.brass, LW * 0.5);
          // water, glass, piston, float; the piston's arm is as wide as the cylinder that was put in
          const w = 0.03;
          const w1 = pist ? w * Math.sqrt(pist.len / 5) : w;
          const d1 = pist ? (ux * PRESS.A) / (pist.len * 1e-4) : 0; // the piston sinks by what the far level gains, times the ratio of the areas
          c.fillStyle = 'rgba(96,156,204,0.55)';
          c.fillRect(x1 - w1, 1.0, 2 * w1, Y0 - d1 - 1.0);
          c.fillRect(x2 - w, 1.0, 2 * w, Y0 + ux - 1.0);
          c.fillRect(x1 - w1, 1.0 - 2 * w, x2 - x1 + w1 + w, 2 * w);
          const glass = 'rgba(42,32,25,0.75)';
          line(c, [x1 - w1, 1.4, x1 - w1, 1.0 - 2 * w, x2 + w, 1.0 - 2 * w, x2 + w, Y0 + PRESS.RIM], glass, LW * 0.8);
          line(c, [x1 + w1, 1.4, x1 + w1, 1.0, x2 - w, 1.0, x2 - w, Y0 + PRESS.RIM], glass, LW * 0.8);
          if (pist) {
            box(c, x1 - w1 + 0.002, Y0 - d1, 2 * w1 - 0.004, 0.012, '#59636b', 0.002, LW * 0.5);
            line(c, [x1, Y0 - d1 + 0.012, x1, Y0 - d1 + 0.03], '#59636b', LW * 1.2);
            line(c, [x1 - 0.016, Y0 - d1 + 0.03, x1 + 0.016, Y0 - d1 + 0.03], '#59636b', LW * 1.4);
            text(c, pist.len + ' cm²', x1, 0.925, 0.02, 'rgba(42,32,25,0.75)');
            // the stop: lower than this the piston cannot go
            line(c, [x1 - w1 - 0.012, Y0 - PRESS.STROKE, x1 - w1, Y0 - PRESS.STROKE], S.probes['bottom'] ? COL.red : glass, LW * 0.9);
            line(c, [x1 + w1, Y0 - PRESS.STROKE, x1 + w1 + 0.012, Y0 - PRESS.STROKE], S.probes['bottom'] ? COL.red : glass, LW * 0.9);
          }
          box(c, x2 - w + 0.003, Y0 + ux - 0.006, 2 * w - 0.006, 0.02, '#e9dcc0', 0.003, LW * 0.5);
          box(c, x2 - 0.012, Y0 + ux - 0.002, 0.024, 0.008, COL.red, 0, LW * 0.3); // the magnet
          if (spilled) for (let q = 0; q < 3; q++) disc(c, x2 + w + 0.012 + q * 0.006, Y0 + PRESS.RIM - ((S.t * 0.5 + q * 0.13) % 0.3), 0.005, 'rgba(96,156,204,0.8)', 0);
          // the 80 g weight: on its thread, falling, or on the piston (with no piston under it, it drops into the water)
          {
            const rest = pist ? Y0 - d1 + 0.052 : 1.05;
            const wy = !gone ? 1.41 : Math.max(rest, 1.41 - 0.5 * G * since * since);
            c.save();
            c.translate(x1, wy);
            drawPart(c, 'gram', gone && pist ? -PRESS.MW * 1000 : PRESS.MW * 1000); // once it stands on the piston its label would lie across the handle
            c.restore();
          }
          // cm marks beside the open arm, the reed switch at 8 cm, its wires to the glow wire in the log
          for (let q = 0; q <= 12; q++) {
            line(c, [x2 - w - 0.004, Y0 + q * 0.01, x2 - w - (q % 2 ? 0.012 : 0.022), Y0 + q * 0.01], 'rgba(42,32,25,0.6)', LW * 0.4);
            if (q % 4 === 0) text(c, String(q), x2 - w - 0.04, Y0 + q * 0.01, 0.022, 'rgba(42,32,25,0.8)');
          }
          text(c, 'cm', x2 - w - 0.04, Y0 - 0.025, 0.02, 'rgba(42,32,25,0.75)');
          // a drag mark: the highest the float has come
          const pk = S.probes['uPeak'] ?? 0;
          if (pk > 0.004) line(c, [x2 - w - 0.03, Y0 + pk, x2 - w - 0.002, Y0 + pk], COL.red, LW * 0.8);
          const on = burn >= 0;
          const ry = Y0 + reedH;
          if (reedP) {
            box(c, x2 + w + 0.008, ry - PRESS.BAND, 0.045, 2 * PRESS.BAND, on ? COL.mustard : '#cfd6da', 0.004, LW * 0.6);
            line(c, [x2 + w + 0.014, ry, x2 + w + 0.046, ry + (on ? 0 : 0.007)], INK, LW * 0.5);
            line(c, [x2 + w - 0.002, ry, x2 + w + 0.008, ry], INK, LW * 0.6); // its pointer on the glass
          }
          const cu = '#b5653a';
          for (const wr of wReed) drawWire(c, wr, 1);
          line(c, [UX + 0.6, 1.185, UX + 0.6, 1.215], INK, LW * 1.4); // a cell in the wire
          line(c, [UX + 0.61, 1.175, UX + 0.61, 1.225], INK, LW * 0.6);
          text(c, '5 cm²', x2, 0.925, 0.02, 'rgba(42,32,25,0.75)');
          sign(c, UX + 0.31, 0.84, 'PRESSURE');
        }
        // a small Yule log on an iron bracket is the heat under the strip
        line(c, [5.94 + GAP + G2 + T, 1.262, 6.06 + GAP + G2 + T, 1.262], '#59636b', LW * 1.4);
        line(c, [6.0 + GAP + G2 + T, 1.262, 6.0 + GAP + G2 + T, 1.2], '#59636b', LW * 1.2);
        box(c, 5.955 + GAP + G2 + T, 1.268, 0.09, 0.05, '#7a4a2a', 0.012, LW * 0.7);
        line(c, [5.975 + GAP + G2 + T, 1.283, 6.02 + GAP + G2 + T, 1.283], 'rgba(42,32,25,0.4)', LW * 0.4);
        line(c, [5.985 + GAP + G2 + T, 1.3, 6.03 + GAP + G2 + T, 1.3], 'rgba(42,32,25,0.4)', LW * 0.4);
        disc(c, 6.04 + GAP + G2 + T, 1.293, 0.022, '#d9b98a', LW * 0.6);
        disc(c, 6.04 + GAP + G2 + T, 1.293, 0.011, 'rgba(0,0,0,0)', LW * 0.4);
        disc(c, 5.975 + GAP + G2 + T, 1.322, 0.007, '#3f7a4c', LW * 0.4);
        disc(c, 5.987 + GAP + G2 + T, 1.326, 0.005, '#c44a3a', LW * 0.3);
        if (burn >= 0) {
          const f = 0.03 + Math.random() * 0.01;
          c.beginPath();
          c.moveTo(5.99 + GAP + G2 + T, 1.335);
          c.quadraticCurveTo(5.985 + GAP + G2 + T, 1.335 + f, 6.0 + GAP + G2 + T, 1.335 + f * 1.8);
          c.quadraticCurveTo(6.015 + GAP + G2 + T, 1.335 + f, 6.01 + GAP + G2 + T, 1.335);
          c.fillStyle = '#ff9a2a';
          c.fill();
        }
        const d = bend();
        const tipX = SX + SL;
        const tipY = SY + d;
        if (strip) {
          const up: number[] = [];
          const lo: number[] = [];
          for (let k = 0; k <= 12; k++) {
            const u = k / 12;
            up.push(SX + SL * u, SY + d * u * u + 0.005);
            lo.push(SX + SL * u, SY + d * u * u - 0.005);
          }
          const brassUp = strip.type === 'strip';
          line(c, up, brassUp ? COL.mustard : '#8d979e', LW * 1.6);
          line(c, lo, brassUp ? '#8d979e' : COL.mustard, LW * 1.6);
        }
        if (strip) disc(c, tipX, tipY, 0.008, COL.brass, LW * 0.5);
        text(c, 'brass', SX + 0.06, SY + 0.024, 0.018, 'rgba(42,32,25,0.75)');
        text(c, 'steel', SX + 0.06, SY - 0.024, 0.018, 'rgba(42,32,25,0.75)');
      }
    },
    front: (c) => {
      // platform of the lift
      c.save();
      c.translate(4.385, lift.s);
      line(c, [-0.085, 0.012, 0.085, -0.012], INK, LW * 3.2);
      line(c, [-0.085, 0.012, 0.085, -0.012], COL.mustard, LW * 2);
      line(c, [-0.089, 0.012, -0.089, 0.062], INK, LW * 2.4);
      line(c, [-0.089, 0.012, -0.089, 0.062], COL.mustard, LW * 1.2);
      c.restore();
      {
        // the front of the gift box on its cart, and its lid when the gift is in
        const cx = cartX();
        const w = DELAY.W;
        const h = DELAY.H;
        box(c, cx - w - 0.01, FLOOR + 0.012, 2 * w + 0.02, h * 0.92 - 0.012, COL.teal, 0.004);
        box(c, cx - 0.025, FLOOR + 0.012, 0.05, h * 0.92 - 0.012, COL.mustard, 0, LW * 0.6);
        disc(c, cx - w * 0.6, FLOOR + 0.012, 0.012, '#59636b', LW * 0.6);
        disc(c, cx + w * 0.6, FLOOR + 0.012, 0.012, '#59636b', LW * 0.6);
        if (lid > 0) {
          const e = 1 - (1 - lid) * (1 - lid);
          const ly = FLOOR + h * 0.92 + (1 - e) * 0.5;
          c.globalAlpha = Math.min(1, lid * 3);
          box(c, cx - w - 0.025, ly, 2 * w + 0.05, 0.05, COL.teal, 0.006);
          box(c, cx - w - 0.025, ly, 2 * w + 0.05, 0.05, 'rgba(255,255,255,0.22)', 0.006, 0);
          box(c, cx - 0.025, ly, 0.05, 0.05, COL.mustard, 0, LW * 0.6);
          if (lid >= 1) {
            c.beginPath();
            c.ellipse(cx - 0.045, ly + 0.075, 0.045, 0.026, -0.5, 0, 7);
            c.ellipse(cx + 0.045, ly + 0.075, 0.045, 0.026, 0.5, 0, 7);
            c.fillStyle = COL.mustard;
            c.fill();
            c.lineWidth = LW * 0.7;
            c.strokeStyle = INK;
            c.stroke();
            disc(c, cx, ly + 0.058, 0.016, COL.mustard, LW * 0.7);
          }
          c.globalAlpha = 1;
        }
      }
    },
  });
}
