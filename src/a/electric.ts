import { Body } from './phys';
import { Circuit, type Comp } from './circuit';
import { COL, FLOOR, INK, LW, box, capsule, dial, disc, line, onPlank, text, type Ctx, type Part, type Sim } from './game';
import { drawPart } from './levels';
import * as fx from './fx';

const MU0 = 4e-7 * Math.PI;

export interface Wire {
  pts: number[];
  cur: () => number;
  phase: number;
  len: number;
}
export function mkWire(pts: number[], cur: () => number): Wire {
  let len = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) len += Math.hypot(pts[i + 2]! - pts[i]!, pts[i + 3]! - pts[i + 1]!);
  return { pts, cur, phase: 0, len };
}
export function drawWire(c: Ctx, w: Wire, dotScale: number): void {
  line(c, w.pts, INK, LW * 1.5);
  line(c, w.pts, COL.copper, LW * 0.8);
  const I = w.cur();
  if (Math.abs(I) * dotScale < 0.02) return;
  // charges drift along the wire, speed proportional to the current
  const gap = 0.07;
  let d = ((w.phase % gap) + gap) % gap;
  let seg = 0;
  let acc = 0;
  const p = w.pts;
  while (d < w.len && seg * 2 + 3 < p.length) {
    const l = Math.hypot(p[seg * 2 + 2]! - p[seg * 2]!, p[seg * 2 + 3]! - p[seg * 2 + 1]!);
    if (d - acc > l) {
      acc += l;
      seg++;
      continue;
    }
    const k = (d - acc) / l;
    disc(c, p[seg * 2]! + (p[seg * 2 + 2]! - p[seg * 2]!) * k, p[seg * 2 + 1]! + (p[seg * 2 + 3]! - p[seg * 2 + 1]!) * k, 0.0075, '#ffe27a', LW * 0.4);
    d += gap;
  }
}

export function drawBattery(c: Ctx, x: number, y: number, hot = 0): void {
  box(c, x - 0.1, y - 0.045, 0.2, 0.09, COL.navy, 0.012);
  box(c, x - 0.1, y - 0.045, 0.07, 0.09, COL.mustard, 0.012);
  box(c, x - 0.115, y - 0.02, 0.016, 0.04, COL.steel, 0.003, LW * 0.6);
  text(c, '+', x - 0.066, y, 0.05, INK);
  text(c, '9 V', x + 0.035, y, 0.036, '#e9e2cf');
  if (hot > 0) {
    c.globalAlpha = Math.min(0.6, hot);
    box(c, x - 0.1, y - 0.045, 0.2, 0.09, '#ff5a2a', 0.012, 0);
    c.globalAlpha = 1;
  }
}

/** incandescent bulb: tungsten resistance and radiative cooling */
export class Filament {
  T = 293;
  broken = false;
  /** ohm, cold */
  constructor(readonly R0 = 0.21) {}
  get R(): number {
    return this.broken ? 1e9 : this.R0 * Math.pow(this.T / 293, 1.2);
  }
  get glow(): number {
    const k = Math.max(0, Math.min(1.3, (this.T - 900) / 1900));
    return k * k;
  }
  step(i: number, dt: number): boolean {
    if (this.broken) return false;
    const P = i * i * this.R;
    this.T += (dt * (P - 2.26e-13 * (Math.pow(this.T, 4) - Math.pow(293, 4)))) / 1.4e-3;
    if (this.T > 2957) {
      this.broken = true;
      this.T = 600;
      return true;
    }
    return false;
  }
}

export interface MotorOut {
  setCurrent(i: number): number; // returns back-EMF
  omega: () => number;
}
/** geared DC motor driving a conveyor that carries the toy to the box */
export function conveyor(S: Sim, mx: number, my: number, x1: number, x2: number, y: number, toy: string): MotorOut {
  const K = 0.5; // V s / rad = N m / A at the drive pulley
  const J = 0.02;
  const TF = 0.2; // N m of friction
  const RP = 0.02; // m, drive pulley
  const belt = new Body('static');
  belt.add(x1, y, x2, y, 0.02);
  belt.mu = 1;
  belt.tag = 'belt';
  S.world.add(belt);
  const t = S.makeToy(x1 + 0.08, y + 0.02 + 0.055, toy, false);
  t.damp = 10;
  let omega = 0;
  let cur = 0;
  let spin = 0;
  let tread = 0;
  S.ents.push({
    update: (dt) => {
      const tq = K * cur;
      if (omega > 1e-4 || tq > TF) omega = Math.max(0, omega + ((tq - TF - 0.01 * omega) / J) * dt);
      else omega = 0;
      belt.beltV = omega * RP;
      if (omega > 0.05) S.keepAlive();
      spin += omega * dt;
      tread += omega * RP * dt;
      S.probes['omega'] = omega;
      if (!S.quiet) fx.setHum(40 + omega * 9, Math.min(0.12, Math.abs(cur) * 0.05));
    },
    draw: (c) => {
      // drive belt
      line(c, [mx, my + 0.03, x1, y + 0.02], '#3a2f28', LW * 0.7);
      line(c, [mx, my - 0.03, x1, y - 0.02], '#3a2f28', LW * 0.7);
      // motor
      box(c, mx - 0.085, my - 0.075, 0.17, 0.15, '#3f6f8f', 0.02);
      disc(c, mx, my, 0.05, COL.steel);
      for (let k = 0; k < 3; k++) {
        const a = spin + (k * Math.PI * 2) / 3;
        line(c, [mx, my, mx + Math.cos(a) * 0.045, my + Math.sin(a) * 0.045], INK, LW * 0.8);
      }
      disc(c, mx, my, 0.012, COL.brass, LW * 0.5);
      // conveyor
      capsule(c, x1, y, x2, y, 0.02, '#4a4038');
      const n = Math.floor((x2 - x1) / 0.04);
      for (let k = 0; k <= n; k++) {
        const xx = x1 + ((k * 0.04 + tread) % (x2 - x1));
        line(c, [xx, y + 0.012, xx, y + 0.02], '#8a7a66', LW * 0.6);
      }
      for (const xx of [x1, x2]) {
        disc(c, xx, y, 0.014, COL.steel, LW * 0.6);
        line(c, [xx, y, xx + Math.cos(-spin) * 0.012, y + Math.sin(-spin) * 0.012], INK, LW * 0.5);
      }
      line(c, [x1 + 0.05, y - 0.02, x1 + 0.05, FLOOR], INK, LW * 1.4);
      line(c, [x2 - 0.05, y - 0.02, x2 - 0.05, FLOOR], INK, LW * 1.4);
    },
  });
  return {
    setCurrent: (i) => {
      cur = i;
      return K * omega;
    },
    omega: () => omega,
  };
}

/** copper knife switch: a counterweighted lever with a cup; a ball in the cup presses it onto the contact */
export function knifeSwitch(S: Sim, PX: number, PY: number): Body {
  const lever = new Body('hinge');
  lever.x = PX;
  lever.y = PY;
  lever.m = 0.15;
  lever.I = 0.009;
  lever.cx = 0.06;
  lever.add(0, 0, -0.44, 0, 0.012);
  lever.add(-0.44, 0, -0.44, 0.075, 0.01);
  lever.add(-0.27, 0, -0.27, 0.04, 0.01);
  lever.amin = -0.35;
  lever.amax = 0.1;
  lever.a = -0.35;
  lever.mask = 2;
  lever.e = 0;
  lever.mu = 0.8;
  lever.damp = 1;
  lever.tag = 'lever';
  lever.draw = (c) => {
    c.save();
    c.translate(PX, PY);
    c.rotate(lever.a);
    capsule(c, 0.1, 0, -0.44, 0, 0.012, COL.copper);
    capsule(c, -0.44, 0, -0.44, 0.075, 0.01, COL.copper);
    capsule(c, -0.27, 0, -0.27, 0.04, 0.01, COL.copper);
    disc(c, 0.1, 0, 0.03, '#59636b');
    c.restore();
    disc(c, PX, PY, 0.016, COL.brass);
  };
  S.world.add(lever);
  return lever;
}

// ---------------- 3: current ----------------
export function buildCurrent(S: Sim, parts: Part[]): void {
  // ball and knife switch
  const sh: [number, number, number, number] = [0.3, 1.47, 0.52, 1.455];
  S.plank(...sh);
  S.plank(0.3, 1.47, 0.3, 1.55);
  const [bx, by] = onPlank(...sh, 0.25, 0.03);
  S.ball(bx, by);
  const PX = 0.95;
  const PY = 1.0;
  const lever = knifeSwitch(S, PX, PY);

  const slotPart = (id: string): Part | undefined => parts.find((p) => p.slot === id);
  const cir = new Circuit(4);
  const bat = cir.branch(0, 1, 0.5, 9);
  const sw = cir.branch(1, 2, 1e9);
  const fil: (Filament | null)[] = [null, null];
  const mk = (id: string, n1: number, n2: number, k: number): Comp => {
    const p = slotPart(id);
    if (p?.type === 'cap') return cir.cap(n1, n2, 0.1);
    if (p?.type === 'bulb') fil[k] = new Filament();
    return cir.branch(n1, n2, p?.type === 'bar' ? 0.005 : p?.type === 'bulb' ? 0.21 : 1e9);
  };
  const s1 = mk('s1', 2, 3, 0);
  const s2 = mk('s2', 3, 0, 1);
  const mot = cir.branch(3, 0, 2, 0, 0.01);
  const conv = conveyor(S, 2.05, 1.0, 2.2, 2.7, 0.62, 'robot');
  S.giftBox(2.9, '#3f6f8f');
  S.scribbles.push(['P = I² R', 1.84, 0.82, 0.036], ['τ = R C', 1.22, 1.46, 0.036]);

  const wires: Wire[] = [
    mkWire([1.1, 0.5, 0.95, 0.5, PX, PY], () => bat.i),
    mkWire([0.75, 0.955, 0.75, 1.35, 1.34, 1.35], () => bat.i),
    mkWire([1.56, 1.35, 1.75, 1.35], () => s1.i),
    mkWire([1.75, 1.35, 2.05, 1.35, 2.05, 1.07], () => mot.i),
    mkWire([2.05, 0.93, 2.05, 0.5, 1.75, 0.5], () => mot.i),
    mkWire([1.75, 0.5, 1.3, 0.5], () => bat.i),
    mkWire([1.75, 1.35, 1.75, 1.06], () => s2.i),
    mkWire([1.75, 0.84, 1.75, 0.5], () => s2.i),
  ];
  let closed = false;
  let hot = 0;
  let iPeak = 0;
  S.ents.push({
    update: (dt) => {
      const nowClosed = lever.a >= lever.amax - 0.015;
      if (nowClosed && !closed) {
        S.probes['closed'] = S.t;
        if (!S.quiet) {
          fx.click(0.7, 800, 0.06);
          fx.spawn('spark', 0.75, 0.97, 10, 0.7, '#bfe8ff', 0.006, 0.25);
        }
      }
      closed = nowClosed;
      sw.R = closed ? 0.002 : 1e9;
      if (fil[0]) s1.R = fil[0].R;
      if (fil[1]) s2.R = fil[1].R;
      mot.E = -conv.setCurrent(mot.i);
      cir.step(dt);
      conv.setCurrent(mot.i);
      fil.forEach((f, k) => {
        if (f?.step((k ? s2 : s1).i, dt)) {
          S.probes['pop'] = S.t;
          if (!S.quiet) {
            const sl = k ? [1.75, 0.95] : [1.45, 1.4];
            fx.click(1, 4000, 0.1);
            fx.spawn('spark', sl[0]!, sl[1]!, 30, 1.5, '#fff3c0', 0.007, 0.5);
            fx.addShake(0.012);
          }
        }
      });
      for (const w of wires) w.phase += w.cur() * 0.12 * dt;
      hot = Math.abs(bat.i) > 6 ? Math.min(1, hot + dt) : Math.max(0, hot - dt);
      if (hot > 0.2 && !S.quiet && Math.random() < 0.1) fx.spawn('smoke', 1.2, 0.56, 1, 0.05, '#6d6257', 0.02, 1.2, 0.8);
      iPeak = Math.max(iPeak, bat.i);
      S.probes['I'] = bat.i;
      S.probes['Ipeak'] = iPeak;
      S.probes['Vmot'] = cir.volt[3]!;
      if (fil[0]) S.probes['Tbulb'] = Math.max(S.probes['Tbulb'] ?? 0, fil[0].T);
      if (fil[1]) S.probes['Tbulb'] = Math.max(S.probes['Tbulb'] ?? 0, fil[1].T);
      if (s1.type === 'cap') S.probes['Vcap'] = s1.v;
    },
    draw: (c) => {
      for (const w of wires) drawWire(c, w, 1);
      // contact post under the lever
      box(c, 0.735, 0.9, 0.03, 0.065, COL.brass, 0.004);
      drawBattery(c, 1.2, 0.5, hot);
      dial(c, 1.42, 0.82, 0.11, bat.i, 0, 5, 'A', { ticks: [0, 1, 2, 3, 4, 5], peak: iPeak });
      dial(c, 2.42, 1.28, 0.11, cir.volt[3]!, 0, 10, 'V', { ticks: [0, 2, 4, 6, 8, 10] });
      line(c, [2.05, 1.35, 2.31, 1.3], 'rgba(42,32,25,0.5)', LW * 0.5);
      for (const [id, x, y, a, k] of [
        ['s1', 1.45, 1.35, 0, 0],
        ['s2', 1.75, 0.95, -Math.PI / 2, 1],
      ] as [string, number, number, number, number][]) {
        disc(c, x - Math.cos(a) * 0.11, y - Math.sin(a) * 0.11, 0.014, COL.brass, LW * 0.6);
        disc(c, x + Math.cos(a) * 0.11, y + Math.sin(a) * 0.11, 0.014, COL.brass, LW * 0.6);
        const p = slotPart(id);
        if (!p) continue;
        c.save();
        c.translate(x, y);
        c.rotate(a);
        drawPart(c, p.type, 0, fil[k]?.glow ?? 0);
        if (fil[k]?.broken) line(c, [-0.03, 0.03, 0.03, 0.08], INK, LW * 0.6);
        c.restore();
      }
    },
  });
}

// ---------------- 4: induction ----------------
export function buildInduction(S: Sim, parts: Part[]): void {
  const coilPart = parts.find((p) => p.type === 'coil');
  const TX = 1.0;
  const coilY = coilPart?.y ?? 1.3;
  // ball, dominoes, button
  S.plank(0.08, 1.57, 0.26, 1.5);
  S.plank(0.08, 1.57, 0.08, 1.64);
  S.plank(0.26, 1.5, 0.78, 1.5, 0.012, COL.woodDark);
  const [bx, by] = onPlank(0.08, 1.57, 0.26, 1.5, 0.3, 0.025);
  S.ball(bx, by, 0.025, 0.5);
  const colors = [COL.teal, COL.mustard, COL.red, COL.navy];
  for (let i = 0; i < 4; i++) S.domino(0.42 + i * 0.065, 1.512, 0.11, 0.022, 0.06, colors[i]);

  const magnet = S.slider(TX, 0, 0, 1, 1.4, 0.05);
  magnet.add(0, -0.02, 0, 0.02, 0.014);
  magnet.mask = 0;
  magnet.smin = 0.5;
  magnet.frozen = true;
  magnet.tag = 'magnet';
  S.button(0.725, 1.5, Math.PI / 2, () => {
    magnet.frozen = false;
    S.probes['drop'] = S.t;
  }, [0.725, 1.49, 0.725, 1.44, 0.9, 1.44, 0.9, 1.375, 0.96, 1.375]);

  // coil circuit: coil, two LEDs back to back, diode, relay coil
  const N = 1500;
  const RC = 0.03;
  const MOM = 4; // A m^2
  const dPhi = (z: number): number => (-1.5 * MU0 * MOM * N * RC * RC * z) / Math.pow(RC * RC + z * z, 2.5);
  const cA = new Circuit(3);
  const coil = cA.branch(0, 1, 60, 0);
  const ledR = cA.diode(1, 0, 1.8, 20);
  const ledG = cA.diode(0, 1, 1.8, 20);
  cA.diode(1, 2, 0.6, 1);
  const relay = cA.branch(2, 0, 100);
  // power circuit: battery, relay contact, motor
  const cB = new Circuit(3);
  const bat = cB.branch(0, 1, 0.5, 9);
  const contact = cB.branch(1, 2, 1e9);
  const mot = cB.branch(2, 0, 2, 0, 0.01);
  const conv = conveyor(S, 2.05, 1.0, 2.2, 2.7, 0.62, 'rocket');
  S.giftBox(2.9, '#5d9b4c');
  S.scribbles.push(['ε = − dΦ/dt', 1.3, 1.69, 0.036], ['v = √(2 g h)', 0.56, 1.05, 0.036]);

  const I_PULL = 0.026;
  let latched = false;
  let pull = 0;
  let iPeak = 0;
  let emf = 0;
  let glowR = 0;
  let glowG = 0;
  let slowed = false;
  let t0 = -1;
  const trace: number[] = [];
  let flux = 0;
  S.probes['emfMax'] = 0;
  S.probes['emfMin'] = 0;
  S.probes['coilY'] = coilY;
  const wires: Wire[] = [
    mkWire([TX + 0.07, coilY + 0.03, 1.2, 1.16, 1.65, 1.16, 1.65, 1.05], () => coil.i),
    mkWire([1.65, 0.93, 1.65, 0.9, 1.52, 0.9, 1.52, 1.02, 1.2, 1.02, TX + 0.07, coilY - 0.03], () => coil.i),
    mkWire([1.4, 0.5, 1.3, 0.5, 1.3, 0.8, 1.55, 0.8], () => bat.i),
    mkWire([1.75, 0.8, 1.9, 0.8, 1.9, 1.2, 2.05, 1.2, 2.05, 1.07], () => bat.i),
    mkWire([2.05, 0.93, 2.05, 0.5, 1.6, 0.5], () => bat.i),
  ];
  S.ents.push({
    update: (dt) => {
      const z = magnet.s - coilY;
      const dp = dPhi(z);
      emf = magnet.frozen ? 0 : -dp * magnet.sv; // Faraday: EMF = -dΦ/dt
      coil.E = emf;
      cA.step(dt);
      if (!magnet.frozen) magnet.force += dp * coil.i; // Lenz: the induced current brakes the magnet
      flux += emf * dt;
      S.probes['fluxInt'] = flux;
      if (emf > S.probes['emfMax']!) S.probes['emfMax'] = emf;
      if (emf < S.probes['emfMin']!) S.probes['emfMin'] = emf;
      iPeak = Math.max(iPeak, relay.i);
      S.probes['iRelay'] = iPeak;
      S.probes['vMag'] = Math.max(S.probes['vMag'] ?? 0, Math.abs(z) < 0.02 ? -magnet.sv : 0);
      glowR += ((ledR.i > 0.002 ? Math.min(1, ledR.i / 0.08) : 0) - glowR) * Math.min(1, dt * 60);
      glowG += ((ledG.i > 0.002 ? Math.min(1, ledG.i / 0.08) : 0) - glowG) * Math.min(1, dt * 60);
      if (!slowed && !magnet.frozen && Math.abs(z) < 0.16) {
        slowed = true;
        if (!S.quiet) fx.slow(0.07, 0.9);
      }
      if (t0 < 0 && Math.abs(emf) > 0.3) t0 = S.t;
      if (t0 >= 0 && S.t - t0 < 0.08) trace.push(S.t - t0, emf);
      if (!latched) {
        if (relay.i > I_PULL) pull += dt;
        if (pull > 0.003) {
          latched = true;
          S.probes['latched'] = S.t;
          if (!S.quiet) {
            fx.click(0.9, 700, 0.05);
            fx.spawn('spark', 1.72, 0.8, 8, 0.6, '#bfe8ff', 0.006, 0.25);
          }
        }
      }
      contact.R = latched ? 0.002 : 1e9;
      mot.E = -conv.setCurrent(mot.i);
      cB.step(dt);
      conv.setCurrent(mot.i);
      wires.forEach((w, i) => (w.phase += w.cur() * (i < 2 ? 3 : 0.12) * dt));
      if (!S.quiet && Math.abs(emf) > 2) fx.setHum(100 + Math.abs(emf) * 30, 0.05);
    },
    draw: (c) => {
      wires.forEach((w, i) => drawWire(c, w, i < 2 ? 12 : 1));
      // LEDs between the rails
      for (const [x, g, col, dim, up] of [
        [1.3, glowR, '#ff4a3a', '#7d3a34', false],
        [1.4, glowG, '#5dff8a', '#3a6a48', true],
      ] as [number, number, string, string, boolean][]) {
        line(c, [x, 1.16, x, 1.02], COL.copper, LW * 0.8);
        if (g > 0.03) {
          const gr = c.createRadialGradient(x, 1.09, 0.004, x, 1.09, 0.12);
          gr.addColorStop(0, col);
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          c.globalAlpha = Math.min(1, g);
          c.fillStyle = gr;
          c.beginPath();
          c.arc(x, 1.09, 0.12, 0, 7);
          c.fill();
          c.globalAlpha = 1;
        }
        disc(c, x, 1.09, 0.024, g > 0.03 ? col : dim);
        const s = up ? 1 : -1;
        line(c, [x - 0.01, 1.09 - s * 0.008, x, 1.09 + s * 0.008, x + 0.01, 1.09 - s * 0.008], INK, LW * 0.5);
      }
      // diode
      c.beginPath();
      c.moveTo(1.5, 1.185);
      c.lineTo(1.5, 1.135);
      c.lineTo(1.545, 1.16);
      c.closePath();
      c.fillStyle = INK;
      c.fill();
      line(c, [1.548, 1.185, 1.548, 1.135], INK, LW);
      // relay
      box(c, 1.57, 0.93, 0.16, 0.12, COL.navy, 0.012);
      for (let k = 0; k < 5; k++) line(c, [1.59, 0.95 + k * 0.02, 1.71, 0.955 + k * 0.02], COL.copper, LW * 0.6);
      disc(c, 1.55, 0.8, 0.012, COL.brass, LW * 0.6);
      disc(c, 1.75, 0.8, 0.012, COL.brass, LW * 0.6);
      const up = latched ? 0 : 0.07;
      line(c, [1.55, 0.8, 1.75, 0.8 + up], INK, LW * 2);
      line(c, [1.55, 0.8, 1.75, 0.8 + up], COL.steel, LW);
      drawBattery(c, 1.5, 0.5);
      dial(c, 2.42, 1.28, 0.11, relay.i * 1000, 0, 60, 'mA', { ticks: [0, 20, 40, 60], red: I_PULL * 1000, peak: iPeak * 1000 });
      line(c, [1.73, 1.0, 2.31, 1.26], 'rgba(42,32,25,0.4)', LW * 0.5);
      // scope: EMF against time
      const px = 1.25;
      const py = 1.3;
      const pw = 0.52;
      const ph = 0.3;
      box(c, px - 0.025, py - 0.025, pw + 0.05, ph + 0.05, COL.woodDark, 0.01);
      box(c, px, py, pw, ph, '#1d2b2a', 0.004, LW * 0.5);
      c.strokeStyle = 'rgba(125,255,178,0.14)';
      c.lineWidth = LW * 0.3;
      c.beginPath();
      for (let k = 1; k < 8; k++) {
        c.moveTo(px + (pw * k) / 8, py);
        c.lineTo(px + (pw * k) / 8, py + ph);
      }
      for (let k = 1; k < 6; k++) {
        c.moveTo(px, py + (ph * k) / 6);
        c.lineTo(px + pw, py + (ph * k) / 6);
      }
      c.stroke();
      text(c, 'V', px + 0.03, py + ph - 0.035, 0.028, 'rgba(125,255,178,0.7)');
      text(c, '10 ms', px + pw - 0.07, py + 0.03, 0.022, 'rgba(125,255,178,0.7)');
      const tr: number[] = [];
      for (let i = 0; i < trace.length; i += 2) tr.push(px + (trace[i]! / 0.08) * pw, py + ph / 2 + Math.max(-1, Math.min(1, trace[i + 1]! / 24)) * (ph / 2 - 0.01));
      if (tr.length >= 4) line(c, tr, '#7dffb2', LW * 0.7);
      else line(c, [px + 0.01, py + ph / 2, px + pw - 0.01, py + ph / 2], 'rgba(125,255,178,0.6)', LW * 0.5);
    },
    front: (c) => {
      // glass tube, magnet, coil
      c.fillStyle = 'rgba(190,225,235,0.3)';
      c.fillRect(TX - 0.025, 0.46, 0.05, 1.01);
      line(c, [TX - 0.025, 0.46, TX - 0.025, 1.47], INK, LW * 0.7);
      line(c, [TX + 0.025, 0.46, TX + 0.025, 1.47], INK, LW * 0.7);
      box(c, TX - 0.05, FLOOR, 0.1, 0.17, COL.navy, 0.006);
      if (magnet.frozen) box(c, TX - 0.05, 1.37, 0.04, 0.012, COL.brass, 0.002, LW * 0.6);
      const my = magnet.s;
      box(c, TX - 0.018, my, 0.036, 0.034, COL.red, 0.003, LW * 0.7);
      box(c, TX - 0.018, my - 0.034, 0.036, 0.034, '#3f6f8f', 0.003, LW * 0.7);
      text(c, 'N', TX, my + 0.017, 0.024, '#fff');
      text(c, 'S', TX, my - 0.017, 0.024, '#fff');
      c.save();
      c.translate(TX, coilY);
      drawPart(c, 'coil');
      c.restore();
    },
  });
}
