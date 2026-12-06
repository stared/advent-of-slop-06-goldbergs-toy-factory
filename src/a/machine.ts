import { Circuit } from './circuit';
import { COL, FLOOR, INK, LW, box, candy, dial, disc, line, onPlank, text, type Ctx, type Part, type Sim, type Slot } from './game';
import { drawPart, mkPart, rampEnds } from './levels';
import { fireModule } from './fire';
import { Filament, drawBattery, drawWire, knifeSwitch, mkWire, type Wire } from './electric';
import { G, type Body } from './phys';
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
  laid = { T: x - X_MID, names: ['GRAVITY', 'ENERGY', 'ELECTRICITY', ...MIDS.map((m) => m.name), 'LEVER', 'FIRE', 'HEAT'], ox };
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
  return 6.6 + lay().T;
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
  return [0.8, 2.2, 3.9, ...MIDS.map((m, k) => L.ox[k]! + m.at), 4.86 + L.T, 5.3 + L.T, 6.1 + L.T];
}
const PART_STAGE: Record<string, string> = { ramp: 'GRAVITY', tramp: 'ENERGY', bar: 'ELECTRICITY', bulb: 'ELECTRICITY', res: 'ELECTRICITY', p1: 'FIRE', p2: 'FIRE', p3: 'FIRE', sA: 'HEAT', sB: 'HEAT' };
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
  return [['ramp', 0.72, 1.44, -0.28], ['tramp', 2.25, 0.45, 0], ['res', 's'], ...MIDS.flatMap((m, k) => m.solve(L.ox[k]!)), ['p1', 'h1'], ['p2', 'h2'], ['sA', 'b']];
}
export function machineParts(): Part[] {
  return [mkPart('ramp', 'ramp', 0, 0, 0.5), mkPart('tramp', 'tramp', 0, 0, 0.3), mkPart('bar', 'bar', 0, 0), mkPart('bulb', 'bulb', 0, 0), mkPart('res', 'res', 0, 0, 0.6), ...MIDS.flatMap((m) => m.parts()), mkPart('p1', 'plate', 0, 0, 0.5), mkPart('p2', 'plate', 0, 0, 1), mkPart('p3', 'plate', 0, 0, 3), mkPart('sA', 'strip', 0, 0, 0.13), mkPart('sB', 'stripR', 0, 0, 0.13)];
}
let slotCache: Slot[] | null = null;
export function machineSlots(): Slot[] {
  const L = lay();
  slotCache ??= [
    { id: 's', x: 3.9, y: 1.45, a: 0, accepts: ['bar', 'bulb', 'res'] },
    ...MIDS.flatMap((m, k) => m.slots(L.ox[k]!)),
    { id: 'h1', x: 5.3 + L.T, y: 1.5, a: 0, accepts: ['plate'] },
    { id: 'h2', x: 5.3 + L.T, y: 1.54, a: 0, accepts: ['plate'] },
    { id: 'b', x: 6.07 + L.T, y: 1.45, a: 0, accepts: ['strip', 'stripR'] },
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
  const LEVER = lastGate();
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
  const beam = knifeSwitch(S, 5.06 + T, 0.93);
  let tipped = false;
  const claw = S.claw(6.25 + T, 1.2, 'bear');
  let burn = -1; // -1: candle not lit; then 0..1: how warm the strip is
  // ---- heat: the fuse lights a candle under a bimetal strip; brass grows more than steel, so the strip curls towards its steel side
  const strip = parts.find((p) => p.slot === 'b');
  const SX = 5.9 + T; // clamp of the strip
  const SY = 1.45;
  const SL = 0.35;
  const bend = (): number => (strip ? (strip.type === 'strip' ? -1 : 1) * STRIP.tip(STRIP.DT * Math.max(0, burn)) : 0); // of the tip, m; brass on top: down
  let dropped = false;
  let rung = false;
  // ---- fire: the hammer falls on the fire piston; the tinder lights the fuse
  const fire = fireModule(S, {
    X: 5.3 + T,
    plates: 0,
    plateLens: ['h1', 'h2'].flatMap((id) => parts.filter((p) => p.slot === id).map((p) => p.len)),
    burst: 29 * 101325,
    held: true,
    thermo: [5.64 + T, 0.62, 0.1],
    plot: [4.6 + T, 0.5, 0.36, 0.24],
    fuse: [5.52 + T, 0.36, 5.82 + T, 0.36, 5.82 + T, 1.3, 6.0 + T, 1.3, 6.0 + T, 1.34],
    onFuseEnd: () => {
      burn = 0;
      S.probes['stage'] = LEVER + 2;
    },
  });
  S.giftBox(6.25 + T, COL.teal);
  S.scribbles.push(['a = 5/7 · g · sin θ', 0.6, 1.72, 0.036], ['m g h = ½ m v² + ½ I ω²', 1.75, 1.45, 0.036], ['P = U · I = m g v', 3.1, 1.66, 0.036], ['T · V ^ (γ−1) = const', 5.5 + T, 1.74, 0.034], ['α brass > α steel', 6.38 + T, 1.6, 0.03]);
  S.probes['gate'] = spawn;
  S.probes['stage'] = spawn; // the furthest stage the chain has reached: its parts come to the tray

  S.ents.push({
    update: (dt) => {
      // gates: the same ball has to pass them in order
      let g = S.probes['gate']!;
      if (g < 1 && hero.x > 1.0 && hero.y > 1.2) g = 1;
      if (g === 1 && hero.x > 2.9 && hero.x < 4.5) g = 2;
      if (g >= 2 && g < LEVER) {
        const k = g - 2; // the next stage in between, or the lever after the last of them
        if (k < MIDS.length ? MIDS[k]!.gate(hero, L.ox[k]!) : hero.x > 4.56 + T && hero.y > 1.1) g += 1;
      }
      if (g !== S.probes['gate']) {
        S.probes['gate'] = g;
        S.probes['stage'] = Math.max(S.probes['stage'] ?? 0, g === LEVER ? LEVER + 1 : g); // the lever has no parts: the plates of the fire come with it
        S.probes['g' + g] = S.t;
        S.gateStates[g] = [hero.x, hero.y, hero.vx, hero.vy, hero.w];
        if (!S.quiet) fx.tone(500 + g * 130, 0.18, 'triangle', 0.1);
      }
      // the relay of the lift waits half a second for the ball to settle
      if (closedAt >= 0 && S.t - closedAt > 0.5) closed = true;
      if (closedAt >= 0 && !closed) S.keepAlive();
      if (!tipped && beam.a >= beam.amax - 0.015) {
        tipped = true;
        S.probes['tipped'] = S.t;
        fire.release();
        if (!S.quiet) fx.click(0.7, 700, 0.06);
      }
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
        if (!dropped && bend() < -0.06) {
          dropped = true;
          S.probes['dropped'] = S.t;
          S.probes['dTdrop'] = STRIP.DT * burn; // K above the room when the ring slid off
          claw.release();
        }
      }
    },
    draw: (c) => {
      sign(c, 0.62, 1.2, 'GRAVITY');
      sign(c, 2.2, 1.25, 'ENERGY');
      sign(c, 3.9, 0.8, 'ELECTRICITY');
      MIDS.forEach((m, k) => sign(c, L.ox[k]! + m.at, m.signY, m.name));
      sign(c, 4.86 + T, 1.45, 'LEVER');
      sign(c, 5.98 + T, 1.0, 'FIRE');
      sign(c, 6.08 + T, 1.66, 'HEAT');
      {
        // the cord from the beam's short arm to the pin of the hammer
        const tx = 5.06 + T + 0.1 * Math.cos(beam.a);
        const ty = 0.93 + 0.1 * Math.sin(beam.a);
        line(c, [tx, ty, 5.16 + T, 1.72, 5.49 + T, 1.72, 5.49 + T, 1.41, 5.435 + T, 1.41], '#5a4630', LW * 0.7);
        disc(c, 5.16 + T, 1.72, 0.012, COL.brass, LW * 0.5);
        disc(c, 5.49 + T, 1.72, 0.012, COL.brass, LW * 0.5);
      }
      {
        // the bell over the box: it rings when the gift is in
        const bx = 6.5 + T;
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
        c.translate(6.25 + T, 1.72);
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
        box(c, 5.985 + T, 1.24, 0.03, 0.09, '#f3ead2', 0.004, LW * 0.6);
        if (burn >= 0) {
          const f = 0.03 + Math.random() * 0.01;
          c.beginPath();
          c.moveTo(5.99 + T, 1.335);
          c.quadraticCurveTo(5.985 + T, 1.335 + f, 6.0 + T, 1.335 + f * 1.8);
          c.quadraticCurveTo(6.015 + T, 1.335 + f, 6.01 + T, 1.335);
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
        if (!dropped) {
          // the ring sits on the strip's tip (or, with no strip, on a nail)
          const ry = strip ? tipY : SY;
          disc(c, tipX, ry + 0.004, 0.014, 'rgba(0,0,0,0)', LW * 0.9);
          line(c, [tipX, ry - 0.01, 6.25 + T, 1.3], '#8a6a3a', LW * 0.9);
          if (!strip) disc(c, tipX, SY + 0.004, 0.006, INK, 0);
        }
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
    },
  });
}
