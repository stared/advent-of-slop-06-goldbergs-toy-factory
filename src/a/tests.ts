// Numeric checks of the physics against textbook formulas. Run from the console: __a.physTests()
import { Body, G, World } from './phys';
import { Circuit } from './circuit';
import { DT, Sim, type Part } from './game';
import { A1_0, A2_0, CD, FH, HOSE, W1, W2, YB2, buildWater } from './water';
import { N_GLASS, fresnel, trace } from './optics';
import { DELAY, GEAR, LEVER, PRESS, LIFT, RES, STRIP, buildMachine, machineParts, machineSlots, machineWidth, solution } from './machine';
import { FLIGHT, LIGHT, LOCK, PULLEY, SPRING } from './stages';

export interface Check {
  name: string;
  got: number;
  want: number;
  tol: number; // relative
  ok: boolean;
}

function check(name: string, got: number, want: number, tol: number): Check {
  return { name, got, want, tol, ok: Math.abs(got - want) <= tol * Math.max(1e-9, Math.abs(want)) };
}

export function physTests(): Check[] {
  const out: Check[] = [];

  // 1. pendulum: energy is conserved, period matches the large-amplitude series
  {
    const w = new World();
    const L = 0.55;
    const r = 0.05;
    const m = 0.7;
    const b = new Body('hinge');
    b.x = 0;
    b.y = 2;
    b.m = m;
    b.I = m * L * L + 0.4 * m * r * r;
    b.cy = -L;
    b.add(0, -L, 0, -L, r);
    const th = Math.PI / 3;
    b.a = -th;
    w.add(b);
    const e0 = b.energy();
    const eRef = m * G * L * (1 - Math.cos(th));
    let crossings = 0;
    let tFirst = 0;
    let tLast = 0;
    let prev = b.a;
    let worst = 0;
    for (let i = 0; i < 10 / DT; i++) {
      w.step(DT);
      worst = Math.max(worst, Math.abs(b.energy() - e0));
      if (prev < 0 && b.a >= 0) {
        if (crossings === 0) tFirst = w.time;
        tLast = w.time;
        crossings++;
      }
      prev = b.a;
    }
    out.push(check('pendulum energy drift over 10 s (fraction of swing energy)', worst / eRef, 0, 0) );
    out[out.length - 1]!.ok = worst / eRef < 0.01;
    const period = (tLast - tFirst) / (crossings - 1);
    const T0 = 2 * Math.PI * Math.sqrt(b.I / (m * G * L));
    const series = 1 + th ** 2 / 16 + (11 * th ** 4) / 3072 + (173 * th ** 6) / 737280;
    out.push(check('pendulum period at 60° amplitude, s', period, T0 * series, 0.005));
  }

  // 2. a ball rolling down a plank without slipping: a = 5/7 g sin θ
  {
    const w = new World();
    const th = (12 * Math.PI) / 180;
    const p = new Body('static');
    p.add(0, 0, 3 * Math.cos(th), -3 * Math.sin(th), 0.012);
    p.mu = 0.6;
    w.add(p);
    const r = 0.03;
    const ball = new Body('free');
    ball.m = 0.88;
    ball.I = 0.4 * ball.m * r * r;
    ball.add(0, 0, 0, 0, r);
    ball.mu = 0.6;
    ball.x = 0.2 * Math.cos(th) + Math.sin(th) * (r + 0.012);
    ball.y = -0.2 * Math.sin(th) + Math.cos(th) * (r + 0.012);
    w.add(ball);
    for (let i = 0; i < 0.3 / DT; i++) w.step(DT);
    const v1 = Math.hypot(ball.vx, ball.vy);
    for (let i = 0; i < 0.5 / DT; i++) w.step(DT);
    const v2 = Math.hypot(ball.vx, ball.vy);
    out.push(check('rolling ball acceleration on a 12° plank, m/s²', (v2 - v1) / 0.5, (5 / 7) * G * Math.sin(th), 0.02));
    out.push(check('rolling without slipping: v / (ω r)', v2 / Math.abs(ball.w * r), 1, 0.02));
  }

  // 3. RC charging: after one time constant the capacitor is at 1 - 1/e
  {
    const c = new Circuit(3);
    c.branch(0, 1, 0.5, 9);
    c.branch(1, 2, 6);
    const cap = c.cap(2, 0, 0.1);
    const tau = 6.5 * 0.1;
    for (let i = 0; i < Math.round(tau / DT); i++) c.step(DT);
    out.push(check('RC: capacitor voltage after τ = RC, V', cap.v, 9 * (1 - Math.exp(-1)), 0.01));
  }

  // 4. RL: current after one time constant L/R
  {
    const c = new Circuit(2);
    const br = c.branch(0, 1, 2, 9, 0.5);
    c.branch(1, 0, 1e-3);
    const tau = 0.5 / 2.001;
    for (let i = 0; i < Math.round(tau / DT); i++) c.step(DT);
    out.push(check('RL: current after τ = L/R, A', br.i, (9 / 2.001) * (1 - Math.exp(-1)), 0.01));
  }

  // 5. Kirchhoff: divider with a diode
  {
    const c = new Circuit(3);
    c.branch(0, 1, 1, 9);
    const d = c.diode(1, 2, 0.6, 1);
    c.branch(2, 0, 100);
    c.step(DT);
    out.push(check('diode + resistor: current, A', d.i, (9 - 0.6) / 102, 0.001));
  }

  // 6. free fall of a slider
  {
    const w = new World();
    const b = new Body('slider');
    b.s = 2;
    b.m = 0.05;
    w.add(b);
    for (let i = 0; i < 0.4 / DT; i++) w.step(DT);
    out.push(check('free fall distance after 0.4 s, m', 2 - b.s, 0.5 * G * 0.16, 0.01));
  }

  // 7. elastic-ish collision conserves momentum
  {
    const w = new World();
    const mk = (x: number, v: number, m: number): Body => {
      const b = new Body('slider');
      b.ux = 1;
      b.uy = 0;
      b.s = x;
      b.sv = v;
      b.m = m;
      b.e = 0.5;
      b.add(0, 0, 0, 0, 0.05);
      return w.add(b);
    };
    const a = mk(0, 2, 0.7);
    const b = mk(0.5, 0, 0.88);
    for (let i = 0; i < 0.5 / DT; i++) w.step(DT);
    out.push(check('collision: momentum after / before', (a.sv * 0.7 + b.sv * 0.88) / 1.4, 1, 0.001));
    out.push(check('collision: restitution (v2 - v1) / u', (b.sv - a.sv) / 2, 0.5, 0.02));
  }

  // 8. optics: Fresnel loss at normal incidence, mirror at 45°, sideways shift through a tilted slab
  {
    out.push(check('Fresnel reflectance of glass at normal incidence', fresnel(1, N_GLASS, 1), ((N_GLASS - 1) / (N_GLASS + 1)) ** 2, 1e-9));
    const far: [number, number, number, number] = [5, -5, 5, 5];
    const m = trace(0, 0, 1, 0, 1, [[0.9, 0.1, 1.1, -0.1]], [], [], [-5, -3, 5, -3]);
    out.push(check('mirror at 45°: beam goes straight down, x of the hit', m.pts[m.pts.length - 2]!, 1, 1e-9));
    out.push(check('mirror keeps 95 % of the power', m.power, 0.95, 1e-9));
    const th = 0.45;
    const t = 0.1;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    // slab of thickness t whose normal is tilted by th from the beam
    const face = (d: number): [number, number, number, number] => [1 + d * c - 2 * sn, d * sn + 2 * c, 1 + d * c + 2 * sn, d * sn - 2 * c];
    const g = trace(0, 0, 1, 0, 1, [], [], [face(0), face(t)], far);
    const thr = Math.asin(sn / N_GLASS);
    out.push(check('glass slab: sideways shift of the beam, m', Math.abs(g.pts[g.pts.length - 1]!), (t * Math.sin(th - thr)) / Math.cos(thr), 1e-6));
    out.push(check('glass slab: beam leaves parallel (cos of incidence on a wall across)', g.cos, 1, 1e-9));
    const R = fresnel(1, N_GLASS, c);
    out.push(check('glass slab: transmitted power', g.power, (1 - R) * (1 - fresnel(N_GLASS, 1, Math.cos(thr))), 1e-9));
  }

  // 9. water: two vessels joined by a hose, and blocks that float
  {
    const runWater = (yb1: number, rho: number): Record<string, number> => {
      const S = new Sim();
      S.quiet = true;
      const mk = (id: string, type: Part['type'], y: number, slot: string | null, len: number): Part => ({ id, type, x: 0, y, a: 0, hx: 0, hy: 0, ha: 0, slot, len });
      buildWater(S, [mk('coil', 'coil', yb1 + 0.22, 'rack', 0), ...(rho ? [mk('f', 'float', 0, 'tank', rho)] : [])]);
      for (const b of S.world.bodies) b.sync();
      for (let i = 0; i < 20 / DT; i++) S.step();
      return S.probes;
    };
    const yb1 = 0.6;
    const p = runWater(yb1, 0);
    const level = (A1_0 + A2_0 + W1 * yb1 + W2 * YB2) / (W1 + W2);
    out.push(check('communicating vessels: final level in the tank, m', p['level']!, level, 1e-6));
    out.push(check('communicating vessels: the reservoir stands at the same height, m', p['s1']!, level, 1e-6));
    const d0 = yb1 + A1_0 / W1 - (YB2 + A2_0 / W2);
    out.push(check('Torricelli: time for the levels to meet, s', p['settled']! - p['open']!, (2 * Math.sqrt(d0)) / (CD * HOSE * Math.sqrt(2 * G) * (1 / W1 + 1 / W2)), 0.01));
    out.push(check('Archimedes: draft of cork (240 kg/m³), m', runWater(yb1, 240)['draft']!, 0.24 * FH, 0.005));
    out.push(check('Archimedes: draft of wood (700 kg/m³), m', runWater(yb1, 700)['draft']!, 0.7 * FH, 0.005));
    out.push(check('Archimedes: iron stays on the bottom, top of the block, m', runWater(yb1, 7870)['top']!, YB2 + FH, 0.01));
  }

  // 10. the one machine: run the known solution and compare each stage's numbers with its law
  {
    const runMachine = (swap: [string, string, number][] = []): Record<string, number> => {
      const onRail = (p: Part, slot: string, t: number): void => {
        const sl = machineSlots().find((q) => q.id === slot)!;
        p.slot = slot;
        if (sl.rail) {
          const L = Math.hypot(sl.rail[0], sl.rail[1]);
          p.x = sl.x + (sl.rail[0] / L) * t;
          p.y = sl.y + (sl.rail[1] / L) * t;
        }
      };
      const S = new Sim(machineWidth(), 0);
      S.quiet = true;
      const parts = machineParts();
      for (const [id, a, b, ang] of solution()) {
        const p = parts.find((q) => q.id === id)!;
        if (typeof a === 'string') onRail(p, a, typeof b === 'number' ? b : 0);
        else Object.assign(p, { slot: 'free', x: a, y: b, a: ang });
      }
      for (const [id, slot, t] of swap) onRail(parts.find((q) => q.id === id)!, slot, t);
      buildMachine(S, parts);
      for (const b of S.world.bodies) b.sync();
      for (let i = 0; i < 40 / DT && !S.won; i++) S.step();
      return { ...S.probes, won: S.won ? 1 : 0 };
    };
    const p = runMachine();
    out.push(check('machine: the known solution boxes the toy', p['won']!, 1, 0));
    const mm = SPRING.M + 0.88;
    out.push(check('Hooke: speed of plunger and ball off a 550 N/m spring pressed 17 cm, m/s', p['vLaunch']!, Math.sqrt((SPRING.K * SPRING.X ** 2) / mm - 2 * G * SPRING.X * Math.cos(SPRING.TILT)), 0.01));
    out.push(check('rolling: speed of a ball that has rolled down 25 cm from rest (10/7 g h), m/s', p['vLip']!, Math.sqrt((10 / 7) * G * p['hRamp']!), 0.025));
    out.push(check('flight: how far beyond the lip the ball is after falling 25 cm, m', p['xFall']!, p['vLip']! * Math.sqrt((2 * p['hFall']!) / G), 0.01));
    out.push(check('flight: the same from the heights alone, less the 1.7 % of speed lost in the bend, m', p['xFall']!, FLIGHT.range(p['hRamp']!, p['hFall']!) * (1 - FLIGHT.LOSS), 0.005));
    out.push(check('flight: the middle slot stands where the ball comes down, m', FLIGHT.SLOTS[1]!, p['xFall']!, 0.01));
    out.push(check('Atwood: tension of the thread with bucket and sand (1.5 kg) against 1.18 kg, N', p['tension']!, PULLEY.tension(PULLEY.PAN + PULLEY.BALL, 1.5), 0.02));
    out.push(check('Archimedes: draft of the cork bridge (0.96 kg) once the ball is across, m', p['draft']!, LOCK.draft(LOCK.CORK * LOCK.FW * LOCK.FH * LOCK.D), 0.03));
    out.push(check('Archimedes: the deck dips under the 0.88 kg ball at least by what the weight alone asks (M/ρ)(1/A − 1/A tank), m (1 = yes)', p['deck0']! - p['deckLow']! >= LOCK.dip(0.88) && p['deck0']! - p['deckLow']! < 2.5 * LOCK.dip(0.88) ? 1 : 0, 1, 0));
    out.push(check('reflection: photocell current with the beam turned straight up, A', p['cellAim']!, LIGHT.RESP * LIGHT.P * 0.95, 1e-6));
    out.push(check('bimetal: warming at which the tip of a 35 cm brass-steel strip has moved 6 cm, K', p['dTdrop']!, 0.06 / STRIP.tip(1), 0.01));
    {
      // a free pendulum of 25 cm let go at 0.1 rad: time of ten swings
      let th = 0.1;
      let om = 0;
      let t = 0;
      let n = 0;
      const g0 = RES.GAMMA;
      (RES as { GAMMA: number }).GAMMA = 0;
      while (n < 20 && t < 30) {
        const was = th;
        [th, om] = RES.step(th, om, 0.25, 0, DT);
        t += DT;
        if (was * th < 0) n++;
      }
      (RES as { GAMMA: number }).GAMMA = g0;
      out.push(check('pendulum: period of a 25 cm pendulum, s', t / 9.75, 2 * Math.PI * Math.sqrt(0.25 / G) * (1 + 0.1 ** 2 / 16), 0.005));
    }
    out.push(check('resonance: the 25 cm pendulum, shaken ±1 cm once a second, reaches 20° within the 6 s of the clockwork (1 = yes)', p['tKnock']! > 1 && p['tKnock']! < RES.RUN ? 1 : 0, 1, 0));
    out.push(check('hanukkiah: s from the lit shamash, four wicks on, to the burnt thread', p['tThread']!, 4 * 0.22 + 0.45, 0.01));
    out.push(check('belt at 1 : 1: way of the cart when the claw opens, against the train\'s own equation, m', p['cartAt']!, GEAR.way(1, p['tDelay']!), 0.005));
    {
      // the train alone, belt at 1 : 2: its speed after 20 s against (spring - load) / fan; at 1 : 3 the load is more than the spring's torque
      let w = 0;
      for (let i = 0; i < 20 / DT; i++) w = GEAR.step(w, 2, DT);
      out.push(check('belt at 1 : 2: the spring settles under the heavier load, rad/s', w, GEAR.settle(2), 0.001));
      let w3 = 0;
      for (let i = 0; i < 2 / DT; i++) w3 = GEAR.step(w3, 3, DT);
      out.push(check('belt at 1 : 3: 3 × 0.047 N m against 0.1 N m, the spring stands, rad/s', w3, 0, 0));
      out.push(check('cones: the ratio halfway along is 1', GEAR.ratio(GEAR.RAIL / 2), 1, 1e-9));
      out.push(check('cones: railOf is the inverse of ratio', GEAR.ratio(GEAR.railOf(1.7)), 1.7, 1e-9));
    }
    {
      // a 50 cm pendulum shaken off its own period for 80 s: the swing it settles to
      let th = 0;
      let om = 0;
      let amp = 0;
      const w = (2 * Math.PI) / RES.T0;
      for (let i = 0; i < 80 / DT; i++) {
        const t = i * DT;
        [th, om] = RES.step(th, om, 0.5, -RES.A * w * w * Math.sin(w * t), DT);
        if (t > 70) amp = Math.max(amp, Math.abs(th));
      }
      const w0 = G / 0.5;
      out.push(check('resonance: swing of a 50 cm pendulum shaken ±1 cm once a second, rad', amp, ((RES.A * w * w) / 0.5) / Math.hypot(w0 - w * w, RES.GAMMA * w), 0.02));
    }
    out.push(check('pressure: rise of the far level under 80 g on a 5 cm² piston, the open arm 5 cm² (m / ρ (A₁ + A₂)), m', p['uRise']!, 0.08 / (1000 * 10e-4), 0.02));
    {
      // the other two pistons, stepped on their own: the wide one makes too little pressure, the narrow one runs out of stroke
      for (const [a1, want, what] of [[15e-4, 0.08 / (1000 * 20e-4), '15 cm²: m / ρ (A₁ + A₂)'], [1e-4, (PRESS.STROKE * 1e-4) / PRESS.A, '1 cm²: stroke × A₁ / A₂']] as [number, number, string][]) {
        let x = 0;
        let v = 0;
        for (let i = 0; i < 5 / DT; i++) [x, v] = PRESS.step(x, v, a1, DT);
        out.push(check(`pressure: rise of the far level under 80 g on ${what}, m`, x, want, 0.02));
        out.push(check(`pressure: the same from PRESS.rise, m`, PRESS.rise(a1), want, 1e-6));
      }
    }
    out.push(check('RC: time for 330 µF to reach 63.2 % of 9 V through 10 kΩ, s', p['tDelay']!, DELAY.R * 330e-6, 0.005));
    out.push(check('belt at 1 : 1: way of the cart in that time, 10 cm/s times (R C less the time the train takes to come up to speed), m', p['cartAt']!, DELAY.V * (DELAY.R * 330e-6 - GEAR.inertia(1) / GEAR.C), 0.02));
    out.push(check('lever 4 : 1: rise of the short arm when the long one drops 15 cm, m', p['rise']!, 0.1 * Math.asin(LEVER.DROP / 0.44), 0.05));
    out.push(check('lift: stall current with the rheostat at 2 Ω stays under the fuse, A', p['Ipeak']!, LIFT.U / (LIFT.R_BAT + LIFT.R_MOT + LIFT.R_OK), 0.02));
    const bar = runMachine([['rh', 's', 0]]);
    out.push(check('lift: switch-on current with the rheostat at 0 Ω, A', bar['Ipeak']!, LIFT.U / (LIFT.R_BAT + LIFT.R_MOT), 0.02));
    out.push(check('lift: at 0 Ω the fuse melts and the chain stops at the lift (gate)', bar['gate']!, 2, 0));
  }
  return out;
}
