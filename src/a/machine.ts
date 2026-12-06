import { Circuit } from './circuit';
import { COL, FLOOR, INK, LW, box, candy, capsule, dial, disc, line, onPlank, text, type Ctx, type Part, type Sim, type Slot } from './game';
import { drawPart, mkPart, rampEnds } from './levels';
import { fireModule } from './fire';
import { Filament, drawBattery, drawWire, mkWire, type Wire } from './electric';
import { Body, G } from './phys';
import * as fx from './fx';

// ---------------- the one machine: a single ball through every stage, left to right ----------------
/** a stage built between the lift and the lever; it takes the ball at (ox, 1.22) and gives it back at (ox + w, 1.22) */
export type Placement = [string, string] | [string, number, number, number];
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
  parts: () => Part[];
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
  laid = { T: x - X_MID, names: ['GRAVITY', 'ENERGY', 'ELECTRICITY', ...MIDS.map((m) => m.name), 'LEVER', 'RESONANCE', 'FIRE', 'HEAT', 'GEARS', 'DELAY'], ox };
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
  return 6.95 + GAP + lay().T;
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
  return [0.8, 2.2, 3.9, ...MIDS.map((m, k) => L.ox[k]! + m.at), 4.86 + L.T, 5.6 + L.T, 5.3 + GAP + L.T, 6.1 + GAP + L.T, 6.0 + GAP + L.T, 6.45 + GAP + L.T];
}
const PART_STAGE: Record<string, string> = { ramp: 'GRAVITY', tramp: 'ENERGY', fulc: 'LEVER', penA: 'RESONANCE', penB: 'RESONANCE', penC: 'RESONANCE', bar: 'ELECTRICITY', bulb: 'ELECTRICITY', res: 'ELECTRICITY', p1: 'FIRE', p2: 'FIRE', p3: 'FIRE', sA: 'HEAT', sB: 'HEAT', gA: 'GEARS', gB: 'GEARS', gC: 'GEARS', cA: 'DELAY', cB: 'DELAY', cC: 'DELAY' };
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
  return [['ramp', 0.72, 1.44, -0.28], ['tramp', 2.25, 0.45, 0], ['res', 's'], ...MIDS.flatMap((m, k) => m.solve(L.ox[k]!)), ['fulc', 'f2'], ['penB', 'pen'], ['p1', 'h1'], ['p2', 'h2'], ['sA', 'b'], ['gB', 'gs'], ['cB', 'cs']];
}
export function machineParts(): Part[] {
  return [mkPart('ramp', 'ramp', 0, 0, 0.5), mkPart('tramp', 'tramp', 0, 0, 0.3), mkPart('bar', 'bar', 0, 0), mkPart('bulb', 'bulb', 0, 0), mkPart('res', 'res', 0, 0, 0.6), ...MIDS.flatMap((m) => m.parts()), mkPart('fulc', 'wedge', 0, 0), mkPart('penA', 'bob', 0, 0, 0.12), mkPart('penB', 'bob', 0, 0, 0.25), mkPart('penC', 'bob', 0, 0, 0.5), mkPart('p1', 'plate', 0, 0, 0.5), mkPart('p2', 'plate', 0, 0, 1), mkPart('p3', 'plate', 0, 0, 3), mkPart('sA', 'strip', 0, 0, 0.13), mkPart('sB', 'stripR', 0, 0, 0.13), mkPart('gA', 'gears', 0, 0, 1 / 3), mkPart('gB', 'gears', 0, 0, 1), mkPart('gC', 'gears', 0, 0, 3), mkPart('cA', 'ecap', 0, 0, 100), mkPart('cB', 'ecap', 0, 0, 330), mkPart('cC', 'ecap', 0, 0, 1000)];
}
let slotCache: Slot[] | null = null;
export function machineSlots(): Slot[] {
  const L = lay();
  slotCache ??= [
    { id: 's', x: 3.9, y: 1.45, a: 0, accepts: ['bar', 'bulb', 'res'] },
    ...MIDS.flatMap((m, k) => m.slots(L.ox[k]!)),
    ...LEVER.D1.map((d, i): Slot => ({ id: 'f' + (i + 1), x: 4.647 + L.T + d * Math.cos(LEVER.TILT), y: 1.08 - d * Math.sin(LEVER.TILT) - 0.035, a: 0, accepts: ['wedge'] })),
    { id: 'pen', x: 5.68 + L.T, y: 1.4, a: 0, accepts: ['bob'] },
    { id: 'h1', x: 5.3 + GAP + L.T, y: 1.5, a: 0, accepts: ['plate'] },
    { id: 'gs', x: 5.95 + GAP + L.T, y: 0.8, a: 0, accepts: ['gears'] },
    { id: 'cs', x: 6.68 + GAP + L.T, y: 1.02, a: 0, accepts: ['ecap'] },
    { id: 'h2', x: 5.3 + GAP + L.T, y: 1.54, a: 0, accepts: ['plate'] },
    { id: 'b', x: 6.07 + GAP + L.T, y: 1.45, a: 0, accepts: ['strip', 'stripR'] },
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
  tip: (dT: number): number => ((3 * (19e-6 - 12e-6) * dT) / (2 * 1e-3)) * 0.35 ** 2 * 0.5,
};
/** the lever: a ball in the cup at one end has to raise the hammer's latch rod at the other by 2 cm */
export const LEVER = {
  LEN: 0.54, // m, cup end to rod end
  D1: [0.27, 0.44, 0.486], // m from the cup end to each of the three notches for the fulcrum
  ROD: 2.5, // kg, the latch rod standing on the short arm
  BEAM: 0.15, // kg
  DROP: 0.15, // m the cup end can go down before it meets its stop
  NEED: 0.02, // m the rod has to rise
  TILT: 0.35, // rad, how the beam lies at rest (cup end up)
};
/** m of wall between the lever and the fire piston, where the pendulum hangs */
const GAP = 0.9;
/** the delay: the strip closes a contact; the cart with the box starts, and a capacitor charges through a resistor until the relay of the claw pulls */
export const DELAY = {
  V0: 9, // V
  R: 10e3, // Ω
  K: 1 - 1 / Math.E, // the relay pulls at this part of V0: after exactly one R·C
  V: 0.1, // m/s of the cart with gears 1 : 1: the clockwork turns once a second, the belt's drum winds 10 cm a turn
  X0: 5.88 + GAP, // m (+T), where the cart starts; the claw hangs 37 cm further
  RUN: 0.76, // m to the buffer
  W: 0.15,
  H: 0.2,
};
/** resonance: a crank shakes the pendulum's support 1 cm each way once a second; only a pendulum of that period builds up a swing */
export const RES = {
  A: 0.01, // m
  T0: 1, // s, one turn of the crank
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
export const LIFT = { U: 9, R_BAT: 0.5, R_MOT: 2, I_FUSE: 3, R_OK: 0.6 };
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
  const s1 = cir.branch(2, 3, inSocket?.type === 'bar' ? 0.005 : inSocket?.type === 'res' ? inSocket.len : fil ? fil.R0 : 1e9);
  const mot = cir.branch(3, 0, 2, 0, 0.01);
  let closed = spawn > EL;
  let closedAt = -1;
  S.button(4.486, 0.46, Math.PI, () => {
    closedAt = S.t;
    S.probes['closed'] = S.t;
  });
  const wires: Wire[] = [
    mkWire([3.8, 1.05, 3.62, 1.05, 3.62, 1.45, 3.79, 1.45], () => bat.i),
    mkWire([4.01, 1.45, 4.2, 1.45, 4.2, 1.6, 4.3, 1.6], () => bat.i),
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
  const notch = wedge ? Number(wedge.slot!.slice(1)) - 1 : -1;
  const d1 = notch >= 0 ? LEVER.D1[notch]! : LEVER.D1[1]!;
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
  const bob = parts.find((p) => p.slot === 'pen');
  const RX = 5.68 + T; // the support's middle
  const RY = 1.6;
  let crankAt = -1;
  let crankA = 0;
  let pivot = 0;
  let th = 0;
  let om = 0;
  let swing = 0;
  let knocked = false;
  const claw = S.claw(6.25 + GAP + T, 1.2, 'bear');
  let burn = -1; // -1: candle not lit; then 0..1: how warm the strip is
  // ---- heat: the fuse lights a candle under a bimetal strip; brass grows more than steel, so the strip curls towards its steel side
  const strip = parts.find((p) => p.slot === 'b');
  const SX = 5.9 + GAP + T; // clamp of the strip
  const SY = 1.45;
  const SL = 0.35;
  const bend = (): number => (strip ? (strip.type === 'strip' ? -1 : 1) * STRIP.tip(STRIP.DT * Math.max(0, burn)) : 0); // of the tip, m; brass on top: down
  let dropped = false;
  let rung = false;
  // ---- fire: the hammer falls on the fire piston; the tinder lights the fuse
  const fire = fireModule(S, {
    X: 5.3 + GAP + T,
    plates: 0,
    plateLens: ['h1', 'h2'].flatMap((id) => parts.filter((p) => p.slot === id).map((p) => p.len)),
    burst: 29 * 101325,
    held: true,
    thermo: [5.64 + GAP + T, 0.62, 0.1],
    plot: [4.6 + T, 0.5, 0.36, 0.24],
    fuse: [5.52 + GAP + T, 0.36, 5.82 + GAP + T, 0.36, 5.82 + GAP + T, 1.3, 6.0 + GAP + T, 1.3, 6.0 + GAP + T, 1.34],
    onFuseEnd: () => {
      burn = 0;
      S.probes['stage'] = LEVER_G + 3;
    },
  });
  // ---- delay: the box rides a clockwork cart; the claw opens one R·C after the strip has closed the contact
  const cap = parts.find((p) => p.slot === 'cs');
  const gear = parts.find((p) => p.slot === 'gs');
  let turn = 0; // turns of the clockwork's gear
  const cart = S.slider(DELAY.X0 + T, FLOOR, 1, 0, 0, 40);
  cart.add(-DELAY.W, 0.012, -DELAY.W, DELAY.H, 0.01);
  cart.add(DELAY.W, 0.012, DELAY.W, DELAY.H, 0.01);
  cart.smin = 0;
  cart.smax = DELAY.RUN;
  cart.frozen = true;
  cart.tag = 'box';
  cart.mu = 0.3;
  const cartX = (): number => DELAY.X0 + T + cart.s;
  S.boxX = 6.25 + GAP + T;
  let contact = -1; // when the strip closed it
  let vc = 0; // V on the capacitor
  let inBox = 0;
  let lid = 0;
  S.scribbles.push(['a = 5/7 · g · sin θ', 0.6, 1.72, 0.036], ['m g h = ½ m v² + ½ I ω²', 1.75, 1.45, 0.036], ['P = U · I = m g v', 3.1, 1.66, 0.036], ['F₁ d₁ = F₂ d₂', 4.97 + T, 1.27, 0.032], ['T = 2π √(L / g)', 5.68 + T, 0.78, 0.032], ['V = V₀ (1 − e^(−t / RC))', 6.56 + GAP + T, 0.7, 0.026], ['T · V ^ (γ−1) = const', 5.5 + GAP + T, 1.74, 0.034], ['α brass > α steel', 6.38 + GAP + T, 1.6, 0.03]);
  S.probes['gate'] = spawn;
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
          if (th >= RES.TH && bob.len >= 0.245) {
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
      if (burn >= 0 && burn < 1) {
        // the strip warms towards the flame's temperature
        burn += (dt * (1.02 - burn)) / 0.7;
        if (burn < 0.98) S.keepAlive();
        S.probes['bend'] = bend();
        // the ring of the claw's string hangs on the tip: when the tip dips, it slides off
        if (contact < 0 && bend() < -0.06) {
          // the tip presses the two leaves of the contact together: the cart is let go, the capacitor starts to charge
          contact = S.t;
          S.probes['contact'] = S.t;
          S.probes['dTdrop'] = STRIP.DT * burn; // K above the room when the contact closed
          S.probes['stage'] = LEVER_G + (gear ? 5 : 4); // with gears the cart runs, and the capacitors come
          if (!S.quiet) fx.tone(660, 0.08, 'square', 0.05);
        }
      }
      if (contact >= 0) {
        const t = S.toy;
        // the clockwork runs while there is something to wait for: the claw, or for 3 s
        const wait = dropped ? S.t - (S.probes['dropped'] ?? 0) < 1.5 : cap ? true : S.t - contact < 3;
        const stop = S.won || !gear || !wait || cart.s >= cart.smax - 1e-4;
        cart.sv = stop ? 0 : DELAY.V * gear.len;
        cart.frozen = stop;
        if (!stop) {
          turn += dt;
          S.keepAlive();
        }
        if (cap && !dropped) {
          vc += (dt * (DELAY.V0 - vc)) / (DELAY.R * cap.len * 1e-6);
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
      sign(c, 5.98 + GAP + T, 1.0, 'FIRE');
      sign(c, 6.08 + GAP + T, 1.66, 'HEAT');
      sign(c, 6.72 + GAP + T, 1.52, 'DELAY');
      sign(c, 5.95 + GAP + T, 0.655, 'GEARS');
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
          const AX = 5.89 + GAP + T;
          const BX = 6.01 + GAP + T;
          const GY = 0.8;
          line(c, [BX, GY, 5.76 + GAP + T, FLOOR + 0.02, DELAY.X0 + T + DELAY.RUN + 0.2, FLOOR + 0.02], '#5a4630', LW * 0.6);
          disc(c, 5.76 + GAP + T, FLOOR + 0.02, 0.01, COL.brass, LW * 0.5);
          disc(c, DELAY.X0 + T + DELAY.RUN + 0.2, FLOOR + 0.02, 0.01, COL.brass, LW * 0.5);
          if (gear) {
            const n1 = Math.round((48 * gear.len) / (1 + gear.len));
            drawGear(c, AX, GY, n1, turn * 2 * Math.PI, COL.brass);
            drawGear(c, BX, GY, 48 - n1, -turn * 2 * Math.PI * gear.len + Math.PI / (48 - n1), '#aab3b8');
            text(c, String(n1), AX, GY - 0.002, 0.022, INK);
            text(c, String(48 - n1), BX, GY - 0.002, 0.022, INK);
          } else {
            disc(c, AX, GY, 0.012, COL.brass, LW * 0.6);
            disc(c, BX, GY, 0.016, '#aab3b8', LW * 0.6);
          }
          text(c, '1 turn / s', AX - 0.02, GY + 0.115, 0.02, 'rgba(42,32,25,0.75)');
          text(c, '10 cm / turn', BX + 0.105, GY + 0.03, 0.02, 'rgba(42,32,25,0.75)', 'left');
        }
        c.save();
        c.setLineDash([0.008, 0.012]);
        line(c, [6.25 + GAP + T, 0.98, 6.25 + GAP + T, RY + 0.06], 'rgba(42,32,25,0.4)', LW * 0.5);
        c.restore();
        c.beginPath();
        c.moveTo(6.25 + GAP + T, RY - 0.004);
        c.lineTo(6.262 + GAP + T, RY - 0.028);
        c.lineTo(6.238 + GAP + T, RY - 0.028);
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
        line(c, [6.275 + GAP + T, 1.4, 6.36 + GAP + T, 1.4, 6.36 + GAP + T, 1.2, 6.68 + GAP + T, 1.2, 6.68 + GAP + T, 1.075], cu, LW * 0.8);
        line(c, [6.68 + GAP + T, 0.965, 6.68 + GAP + T, 0.84, 6.33 + GAP + T, 0.84, 6.33 + GAP + T, 1.372, 6.275 + GAP + T, 1.372], cu, LW * 0.8);
        line(c, [6.245 + GAP + T, 1.4, 6.285 + GAP + T, 1.4], INK, LW * 1.3);
        line(c, [6.245 + GAP + T, live ? 1.394 : 1.372, 6.285 + GAP + T, live ? 1.394 : 1.372], INK, LW * 1.3);
        box(c, 6.46 + GAP + T, 1.182, 0.1, 0.036, '#e9dcc0', 0.008, LW * 0.7);
        text(c, '10 kΩ', 6.51 + GAP + T, 1.199, 0.02, INK);
        drawBattery(c, 6.5 + GAP + T, 0.84);
        if (!cap) {
          line(c, [6.665 + GAP + T, 1.075, 6.695 + GAP + T, 1.075], INK, LW);
          line(c, [6.665 + GAP + T, 0.965, 6.695 + GAP + T, 0.965], INK, LW);
        } else {
          line(c, [6.68 + GAP + T, 1.075, 6.68 + GAP + T, 0.965], cu, LW * 0.8);
          c.save();
          c.translate(6.68 + GAP + T, 1.02);
          drawPart(c, 'ecap', cap.len);
          c.restore();
        }
        line(c, [6.68 + GAP + T, 1.13, 6.82 + GAP + T, 1.13, 6.82 + GAP + T, 1.095], cu, LW * 0.5);
        line(c, [6.68 + GAP + T, 0.9, 6.82 + GAP + T, 0.9, 6.82 + GAP + T, 0.945], cu, LW * 0.5);
        dial(c, 6.82 + GAP + T, 1.02, 0.075, vc, 0, 9, 'V', { ticks: [0, 3, 6, 9], mark: DELAY.K * DELAY.V0 });
        // the relay's line to the claw
        c.save();
        c.setLineDash([0.012, 0.012]);
        line(c, [6.82 + GAP + T, 1.095, 6.82 + GAP + T, 1.62, 6.29 + GAP + T, 1.62], dropped ? COL.red : 'rgba(42,32,25,0.45)', LW * 0.6);
        c.restore();
      }
      {
        // the cord from the beam's short arm to the pin of the hammer
        // the beam, its three notches with their arm ratios, the fulcrum
        const co = Math.cos(beam.a);
        const si = Math.sin(beam.a);
        const P = (lx: number, ly: number): [number, number] => [beam.x + lx * co - ly * si, beam.y + lx * si + ly * co];
        LEVER.D1.forEach((d, i) => {
          const nx = CX + d * Math.cos(LEVER.TILT);
          const ny = CY - d * Math.sin(LEVER.TILT);
          line(c, [nx, ny - 0.075, nx, ny - 0.1 - (i === 2 ? 0.04 : 0)], 'rgba(42,32,25,0.35)', LW * 0.5);
          text(c, ['1 : 1', '4 : 1', '9 : 1'][i]!, nx, ny - 0.12 - (i === 2 ? 0.04 : 0), 0.024, 'rgba(42,32,25,0.7)');
          if (i === notch) {
            c.save();
            c.translate(nx, ny - 0.035);
            drawPart(c, 'wedge');
            c.restore();
          }
        });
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
        disc(c, tx, top, 0.012, tipped ? COL.red : COL.brass, LW * 0.5);
        // the rod's cord to the latch of the crank
        const WX = RX - 0.26;
        line(c, [tx, top, 5.16 + T, 1.72, WX, 1.72, WX, RY + 0.05], '#5a4630', LW * 0.7);
        disc(c, 5.16 + T, 1.72, 0.012, COL.brass, LW * 0.5);
        disc(c, WX, 1.72, 0.012, COL.brass, LW * 0.5);
        // the crank: one turn a second, and its rod to the sliding support
        const px = RX + pivot * 4; // drawn four times as large as it is, to be seen
        line(c, [RX - 0.16, RY, RX + 0.16, RY], '#59636b', LW * 2.2);
        line(c, [RX - 0.16, RY, RX + 0.16, RY], '#aab3b8', LW * 0.9);
        disc(c, WX, RY, 0.05, COL.brass, LW * 0.8);
        disc(c, WX, RY, 0.012, INK, 0);
        const kx = WX + 0.036 * Math.sin(crankA);
        const ky = RY + 0.036 * Math.cos(crankA);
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
        // the paddle on the pin's cord: the string of a swing 20° wide strikes it
        const PL = 0.25;
        const pdx = RX + PL * Math.sin(RES.TH) + 0.012;
        const pdy = RY - PL * Math.cos(RES.TH);
        const kick = knocked ? 0.03 : 0;
        line(c, [pdx + kick, pdy + 0.04, pdx + kick, pdy - 0.04], INK, LW * 2.4);
        line(c, [pdx + kick, pdy + 0.04, pdx + kick, pdy - 0.04], COL.red, LW * 1.2);
        line(c, [pdx + kick, pdy, RX + 0.36, pdy, RX + 0.36, 1.72, 5.49 + GAP + T, 1.72, 5.49 + GAP + T, 1.41, 5.435 + GAP + T, 1.41], '#5a4630', LW * 0.7);
        disc(c, RX + 0.36, 1.72, 0.012, COL.brass, LW * 0.5);
        disc(c, 5.49 + GAP + T, 1.72, 0.012, COL.brass, LW * 0.5);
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
          drawPart(c, 'bob', -1);
          c.restore();
        } else line(c, [px, RY - 0.016, px, RY - 0.04], '#5a4630', LW * 0.7);
        sign(c, RX, 0.9, 'RESONANCE');
      }
      {
        // the bell over the box: it rings when the gift is in
        const bx = 6.52 + GAP + T;
        const by = 1.36;
        const since = S.won ? S.t - S.wonAt : -1;
        if (S.won && !rung) {
          rung = true;
          if (!S.quiet) {
            fx.tone(1318, 1.6, 'sine', 0.16, 0, 1318);
            fx.tone(2637, 1.2, 'sine', 0.06, 0.01, 2637);
            fx.tone(1318, 1.4, 'sine', 0.12, 0.45, 1318);
          }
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
        c.translate(6.25 + GAP + T, 1.72);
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
      if (inSocket) {
        c.save();
        c.translate(3.9, 1.45);
        drawPart(c, inSocket.type, 0, fil?.glow ?? 0);
        c.restore();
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
        // a small Yule log on an iron bracket is the heat under the strip
        line(c, [5.94 + GAP + T, 1.262, 6.06 + GAP + T, 1.262], '#59636b', LW * 1.4);
        line(c, [6.0 + GAP + T, 1.262, 6.0 + GAP + T, 1.2], '#59636b', LW * 1.2);
        box(c, 5.955 + GAP + T, 1.268, 0.09, 0.05, '#7a4a2a', 0.012, LW * 0.7);
        line(c, [5.975 + GAP + T, 1.283, 6.02 + GAP + T, 1.283], 'rgba(42,32,25,0.4)', LW * 0.4);
        line(c, [5.985 + GAP + T, 1.3, 6.03 + GAP + T, 1.3], 'rgba(42,32,25,0.4)', LW * 0.4);
        disc(c, 6.04 + GAP + T, 1.293, 0.022, '#d9b98a', LW * 0.6);
        disc(c, 6.04 + GAP + T, 1.293, 0.011, 'rgba(0,0,0,0)', LW * 0.4);
        disc(c, 5.975 + GAP + T, 1.322, 0.007, '#3f7a4c', LW * 0.4);
        disc(c, 5.987 + GAP + T, 1.326, 0.005, '#c44a3a', LW * 0.3);
        if (burn >= 0) {
          const f = 0.03 + Math.random() * 0.01;
          c.beginPath();
          c.moveTo(5.99 + GAP + T, 1.335);
          c.quadraticCurveTo(5.985 + GAP + T, 1.335 + f, 6.0 + GAP + T, 1.335 + f * 1.8);
          c.quadraticCurveTo(6.015 + GAP + T, 1.335 + f, 6.01 + GAP + T, 1.335);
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
