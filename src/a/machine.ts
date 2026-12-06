import { Circuit } from './circuit';
import { COL, FLOOR, INK, LW, box, dial, disc, line, onPlank, text, type Ctx, type Part, type Sim } from './game';
import { drawPart, rampEnds } from './levels';
import { fireModule } from './fire';
import { Filament, drawBattery, drawWire, knifeSwitch, mkWire, type Wire } from './electric';
import { G } from './phys';
import * as fx from './fx';

// ---------------- the one machine: a single ball through gravity, energy, electricity, a lever and fire ----------------
export const MW = 6.6; // m of wall
/** where the ball is put back after each gate it has passed */
export const SPAWNS: [number, number][] = [
  [0.2, 1.66],
  [1.02, 1.37],
  [2.95, 0.76],
  [4.6, 1.27],
];
/** which gate a part belongs to: touching it means the ball has to come through there again */
export function gateOfPart(p: Part): number {
  return p.type === 'ramp' ? 0 : p.type === 'tramp' ? 1 : p.type === 'plate' ? 3 : 2;
}
const KM = 25; // N per A at the lift's rope = V per (m/s): motor constant over the drum radius

function sign(c: Ctx, x: number, y: number, name: string): void {
  const w = 0.07 + name.length * 0.027;
  box(c, x - w / 2, y - 0.035, w, 0.07, COL.brass, 0.012);
  disc(c, x - w / 2 + 0.022, y, 0.006, INK, 0);
  disc(c, x + w / 2 - 0.022, y, 0.006, INK, 0);
  text(c, name, x, y - 0.002, 0.036, '#4a3613');
}

export function buildMachine(S: Sim, parts: Part[]): void {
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
    if (p.type === 'ramp') S.plank(e[0], e[1], e[2], e[3], 0.012, COL.mustard);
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
  const lift = S.slider(4.385, 0, 0, 1, 0.4, 0.6);
  lift.add(-0.085, 0.012, 0.085, -0.012, 0.012);
  lift.add(-0.089, 0.012, -0.089, 0.062, 0.008); // lip: the ball rolls in over it and cannot roll back out
  lift.layer = 2;
  lift.mask = 3;
  lift.e = 0;
  lift.mu = 0.8;
  lift.smin = 0.4;
  lift.smax = 1.25;
  lift.tag = 'lift';
  if (spawn >= 3) lift.s = lift.smax;
  S.plank(4.5, FLOOR, 4.5, 1.2, 0.012, '#8a949b').e = 0; // felt-lined: the ball stops dead against it
  const inSocket = parts.find((p) => p.slot === 's');
  const cir = new Circuit(4);
  const bat = cir.branch(0, 1, 0.5, 9);
  const sw = cir.branch(1, 2, 1e9);
  const fil = inSocket?.type === 'bulb' ? new Filament() : null;
  const s1 = cir.branch(2, 3, inSocket?.type === 'bar' ? 0.005 : fil ? fil.R0 : 1e9);
  const mot = cir.branch(3, 0, 2, 0, 0.01);
  let closed = spawn >= 3;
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

  // ---- fire: at the end of the shelf the ball trips the hammer; the fuse burns the string of the claw
  // ---- lever: the ball drops into the cup of a counterweighted beam and tips it; the far end pulls the hammer's pin
  S.plank(4.52, 1.22, 4.63, 1.205);
  const beam = knifeSwitch(S, 5.06, 0.93);
  let tipped = false;
  const claw = S.claw(6.25, 1.2, 'bear');
  let burn = -1;
  const fire = fireModule(S, {
    X: 5.3,
    plates: parts.filter((p) => p.type === 'plate' && p.slot).length,
    held: true,
    thermo: [5.64, 0.62, 0.1],
    plot: [4.6, 0.5, 0.36, 0.24],
    fuse: [5.52, 0.36, 5.82, 0.36, 5.82, 1.5, 6.25, 1.5],
    onFuseEnd: () => {
      burn = 0;
    },
  });
  S.giftBox(6.25, COL.teal);
  S.scribbles.push(['a = 5/7 · g · sin θ', 0.6, 1.72, 0.036], ['m g h = ½ m v² + ½ I ω²', 1.75, 1.45, 0.036], ['P = U · I = m g v', 3.1, 1.66, 0.036], ['T · V ^ (γ−1) = const', 5.5, 1.74, 0.034]);
  S.probes['gate'] = spawn;

  S.ents.push({
    update: (dt) => {
      // gates: the same ball has to pass them in order
      let g = S.probes['gate']!;
      if (g < 1 && hero.x > 1.0 && hero.y > 1.2) g = 1;
      if (g < 2 && hero.x > 2.9 && hero.x < 4.5) g = 2;
      if (g < 3 && hero.x > 4.56 && hero.y > 1.1) g = 3;
      if (g !== S.probes['gate']) {
        S.probes['gate'] = g;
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
      sw.R = closed ? 0.002 : 1e9;
      if (fil) s1.R = fil.R;
      mot.E = -KM * lift.sv; // back-EMF of the drum
      cir.step(dt);
      fil?.step(s1.i, dt);
      // the rope pulls with the motor's torque; a ratchet holds the platform at the top
      lift.force += KM * mot.i - 2 * lift.sv;
      if (lift.s >= lift.smax - 0.002) lift.force += 0.6 * G + 12;
      for (const w of wires) w.phase += w.cur() * 0.12 * dt;
      iPeak = Math.max(iPeak, bat.i);
      S.probes['I'] = bat.i;
      S.probes['lift'] = lift.s;
      if (mot.i > 0.3 && lift.s < lift.smax - 0.002) S.keepAlive();
      if (!S.quiet) fx.setHum(40 + Math.abs(lift.sv) * 300, Math.min(0.1, Math.abs(mot.i) * 0.04 * (lift.s < lift.smax - 0.002 ? 1 : 0)));
      if (burn >= 0 && burn < 1) {
        burn += dt * 4;
        if (burn >= 1) claw.release();
      }
    },
    draw: (c) => {
      sign(c, 0.62, 1.2, 'GRAVITY');
      sign(c, 2.2, 1.25, 'ENERGY');
      sign(c, 3.9, 0.8, 'ELECTRICITY');
      sign(c, 4.86, 1.45, 'LEVER');
      sign(c, 5.98, 1.0, 'FIRE');
      {
        // the cord from the beam's short arm to the pin of the hammer
        const tx = 5.06 + 0.1 * Math.cos(beam.a);
        const ty = 0.93 + 0.1 * Math.sin(beam.a);
        line(c, [tx, ty, 5.16, 1.72, 5.49, 1.72, 5.49, 1.41, 5.435, 1.41], '#5a4630', LW * 0.7);
        disc(c, 5.16, 1.72, 0.012, COL.brass, LW * 0.5);
        disc(c, 5.49, 1.72, 0.012, COL.brass, LW * 0.5);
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
      dial(c, 3.3, 1.42, 0.1, bat.i, 0, 5, 'A', { ticks: [0, 1, 2, 3, 4, 5], peak: iPeak });
      // rope, drum and motor
      line(c, [4.385, 1.56, 4.385, lift.s + 0.02], '#5a4630', LW * 0.7);
      box(c, 4.3, 1.52, 0.17, 0.16, '#3f6f95', 0.014);
      disc(c, 4.385, 1.6, 0.05, '#c9d3da', LW * 0.7);
      const a = lift.s / 0.02;
      for (let k = 0; k < 3; k++) line(c, [4.385, 1.6, 4.385 + Math.cos(a + k * 2.094) * 0.045, 1.6 + Math.sin(a + k * 2.094) * 0.045], INK, LW * 0.6);
      // the string of the claw, which the fuse burns
      if (burn < 1) line(c, [6.25, 1.5, 6.25, 1.3], burn >= 0 ? '#ff7a2a' : '#8a6a3a', LW * 0.9);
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
