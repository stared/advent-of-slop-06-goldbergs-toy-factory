import { COL, FLOOR, INK, LW, box, capsule, dial, disc, line, onPlank, text, type Ctx, type Part, type Sim } from './game';
import { plateLabel, plateMass, rampEnds } from './levels';
import * as fx from './fx';

export const GAMMA = 1.4;
export const P_ATM = 101325;
export const T_ROOM = 293;
export const T_IGNITE = 680; // K, cotton tinder autoignition (407 °C)

function heatColor(T: number, alpha: number): string {
  if (T < 290) return `rgba(150,200,255,${alpha * Math.min(1, (290 - T) / 25)})`; // expansion cools it below the room
  const k = Math.max(0, Math.min(1, (T - 320) / 500));
  const r = 255;
  const g = Math.round(120 + 110 * k);
  const b = Math.round(40 + 150 * k * k);
  return `rgba(${r},${g},${b},${alpha * Math.min(1, k * 1.6)})`;
}

/** burning cord: polyline, lit at the start, calls onEnd when the flame reaches the end */
export function fuse(S: Sim, pts: number[], speed: number, onEnd: () => void): { light: () => void } {
  const seg: number[] = [];
  let total = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const l = Math.hypot(pts[i + 2]! - pts[i]!, pts[i + 3]! - pts[i + 1]!);
    seg.push(l);
    total += l;
  }
  let lit = false;
  let d = 0;
  let ended = false;
  const at = (dist: number): [number, number] => {
    let rest = dist;
    for (let i = 0; i < seg.length; i++) {
      const l = seg[i]!;
      if (rest <= l || i === seg.length - 1) {
        const k = Math.min(1, rest / l);
        return [pts[i * 2]! + (pts[i * 2 + 2]! - pts[i * 2]!) * k, pts[i * 2 + 1]! + (pts[i * 2 + 3]! - pts[i * 2 + 1]!) * k];
      }
      rest -= l;
    }
    return [pts[0]!, pts[1]!];
  };
  let hiss = 0;
  S.ents.push({
    update: (dt) => {
      if (!lit || ended) return;
      S.keepAlive();
      d += speed * dt;
      const [x, y] = at(d);
      if (!S.quiet) {
        if (Math.random() < 0.5) fx.spawn('spark', x, y, 1, 0.5, Math.random() < 0.5 ? '#ffd35a' : '#ff7a2a', 0.006, 0.25, -2);
        if (Math.random() < 0.08) fx.spawn('smoke', x, y, 1, 0.05, '#6d6257', 0.012, 0.9, 0.6);
        hiss += dt;
        if (hiss > 0.06) {
          hiss = 0;
          fx.click(0.08, 5000, 0.05);
        }
      }
      if (d >= total) {
        ended = true;
        S.probes['fuseEnd'] = S.t;
        onEnd();
      }
    },
    draw: (c) => {
      // unburnt cord
      const p: number[] = [];
      const [hx, hy] = at(d);
      p.push(hx, hy);
      let acc = 0;
      for (let i = 0; i < seg.length; i++) {
        acc += seg[i]!;
        if (acc > d) p.push(pts[i * 2 + 2]!, pts[i * 2 + 3]!);
      }
      // ash
      const ash: number[] = [pts[0]!, pts[1]!];
      acc = 0;
      for (let i = 0; i < seg.length; i++) {
        acc += seg[i]!;
        if (acc < d) ash.push(pts[i * 2 + 2]!, pts[i * 2 + 3]!);
      }
      ash.push(hx, hy);
      if (lit) line(c, ash, 'rgba(60,52,46,0.35)', LW * 0.7);
      if (!ended && p.length >= 4) {
        line(c, p, INK, LW * 1.5);
        c.setLineDash([0.012, 0.012]);
        line(c, p, '#d9c38a', LW * 0.8);
        c.setLineDash([]);
      }
      if (lit && !ended) {
        disc(c, hx, hy, 0.014 + Math.random() * 0.006, '#ffd35a', 0);
        disc(c, hx, hy, 0.007, '#fff', 0);
      }
    },
  });
  return {
    light: () => {
      lit = true;
    },
  };
}

export interface FireOpts {
  X: number;
  plates: number;
  /** the plates on the hammer, each by its `len` (see plateMass); replaces `plates` */
  plateLens?: number[];
  /** the glass cylinder bursts above this pressure, Pa */
  burst?: number;
  /** one hammer of this mass, kg, and no plates */
  mass?: number;
  /** m, where the hammer hangs (its centre); 1.45 if not given */
  hang?: number;
  held: boolean; // the hammer waits for release()
  thermo: [number, number, number];
  plot: [number, number, number, number];
  fuse: number[]; // continues from the touch-hole of the cylinder
  onFuseEnd: () => void;
}

/** fire piston: a hammer falls on a piston and compresses air adiabatically until the tinder lights */
export function fireModule(S: Sim, o: FireOpts): { release: () => void } {
  const X = o.X;
  const CY = 0.42;
  const L0 = 0.16;
  const A = 4e-4; // m^2
  const BW = 0.035; // drawn half bore
  const lens = o.plateLens ?? Array.from({ length: o.plates }, () => 0.55);
  const plates = o.mass ? 0 : lens.length;
  const mass = o.mass ?? 1 + lens.reduce((a, l) => a + plateMass(l), 0);
  const HANG = o.hang ?? 1.45;
  const BURST = o.burst ?? Infinity;
  let burst = false;
  let catchT = -1; // the tinder glows, a moment later the cord catches

  // --- piston ---
  const piston = S.slider(X, CY, 0, 1, L0, 0.25);
  piston.add(-0.04, 0.17, 0.04, 0.17, 0.012);
  piston.smin = 0.01;
  piston.smax = L0;
  piston.damp = 3;
  piston.tag = 'piston';
  // --- hammer ---
  const hammer = S.slider(X, 0, 0, 1, HANG, mass);
  hammer.add(-0.05, 0, 0.05, 0, 0.03);
  hammer.tag = 'hammer';
  hammer.frozen = o.held;
  let dropT = o.held ? -1 : 0;

  const V0 = A * L0;
  let T = T_ROOM;
  let Vprev = V0;
  let P = P_ATM;
  let Tpeak = T_ROOM;
  let lit = false;
  let slowed = false;
  const trace: number[] = [];
  const mol: { x: number; y: number; vx: number; vy: number }[] = [];
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * 7;
    mol.push({ x: (Math.random() * 2 - 1) * (BW - 0.006), y: 0.006 + Math.random() * (L0 - 0.012), vx: Math.cos(a), vy: Math.sin(a) });
  }
  S.probes['Tmax'] = T;
  S.probes['Vmin'] = V0;
  S.probes['mass'] = mass;

  const cord = fuse(S, [X + BW + 0.012, CY + 0.012, ...o.fuse], 0.8, o.onFuseEnd);

  S.ents.push({
    update: (dt) => {
      const V = A * piston.s;
      T *= Math.pow(Vprev / V, GAMMA - 1); // adiabat: T V^(γ-1) = const
      T += ((T_ROOM - T) * dt) / 1.5; // slow leak of heat into the walls
      Vprev = V;
      P = (P_ATM * (V0 / V) * T) / T_ROOM; // ideal gas, fixed amount
      if (burst) {
        P = P_ATM;
        T = T_ROOM;
      } else if (P > BURST) {
        // too hard a blow: the glass gives way, the gas is gone and the glowing tinder is blown out
        burst = true;
        catchT = -1;
        P = P_ATM;
        T = T_ROOM;
        S.probes['burst'] = S.t;
        if (!S.quiet) {
          fx.whoosh(0.7, 0.3, 2000, 6000);
          fx.addShake(0.03);
          fx.spawn('spark', X, CY + 0.05, 30, 2.2, '#cfe8ee', 0.007, 0.7, -3, 0.5);
          fx.spawn('smoke', X, CY + 0.05, 10, 0.6, '#b9c4c8', 0.02, 1.0, 0.5);
        }
      }
      if (P > (S.probes['Pmax'] ?? 0)) S.probes['Pmax'] = P;
      piston.force += (P - P_ATM) * A;
      if (T > Tpeak) Tpeak = T;
      if (T > S.probes['Tmax']!) S.probes['Tmax'] = T;
      if (V < S.probes['Vmin']!) S.probes['Vmin'] = V;
      S.probes['T'] = T;
      S.probes['P'] = P;
      if (trace.length < 4000 && (trace.length === 0 || Math.abs(trace[trace.length - 2]! - V) > V0 * 0.004)) trace.push(V, P);
      if (!slowed && hammer.sv < -1 && hammer.y - 0.03 - (piston.y + 0.182) < 0.06) {
        slowed = true;
        if (!S.quiet) fx.slow(0.12, 1.1);
      }
      if (!lit && !burst && T >= T_IGNITE) {
        lit = true;
        S.probes['ignite'] = S.t;
        catchT = S.t + 0.12;
        if (!S.quiet) {
          fx.whoosh(0.5, 0.5, 300, 4000);
          fx.tone(90, 0.3, 'sawtooth', 0.15, 0, 40);
          fx.addShake(0.02);
          fx.spawn('spark', X, CY + 0.02, 24, 1.4, '#ffd35a', 0.008, 0.5, -3, 0.5);
        }
      }
      if (catchT >= 0 && S.t >= catchT) {
        catchT = -1;
        S.probes['caught'] = S.t;
        cord.light();
      }
      if (catchT >= 0) S.keepAlive();
      // molecules: speed follows sqrt(T)
      const v = 0.45 * Math.sqrt(T / T_ROOM);
      for (const m of mol) {
        const n = Math.hypot(m.vx, m.vy) || 1;
        m.vx *= v / n;
        m.vy *= v / n;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const w = BW - 0.006;
        if (m.x > w) {
          m.x = w;
          m.vx = -Math.abs(m.vx);
        }
        if (m.x < -w) {
          m.x = -w;
          m.vx = Math.abs(m.vx);
        }
        if (m.y < 0.005) {
          m.y = 0.005;
          m.vy = Math.abs(m.vy);
        }
        const top = Math.max(0.006, piston.s - 0.005);
        if (m.y > top) {
          m.y = top;
          m.vy = -Math.abs(m.vy);
        }
      }
    },
    draw: (c) => {
      // rails and latch
      for (const s of [-1, 1]) line(c, [X + s * 0.1, 0.62, X + s * 0.1, 1.63], '#8d979e', LW * 1.6);
      line(c, [X - 0.1, 1.63, X + 0.1, 1.63], '#8d979e', LW * 1.6);
      const latch = dropT >= 0 && S.t > dropT ? 0.03 : 0;
      if (o.mass) {
        // the latch is on the left, and the fall is written under the hammer
        box(c, X - 0.135 - latch, HANG - 0.05, 0.05, 0.02, COL.brass, 0.004, LW * 0.7);
        if (dropT < 0) {
          const top = HANG - 0.036;
          const bot = CY + L0 + 0.188;
          line(c, [X - 0.06, bot, X - 0.06, top], 'rgba(42,32,25,0.55)', LW * 0.5);
          line(c, [X - 0.07, bot, X - 0.05, bot], 'rgba(42,32,25,0.55)', LW * 0.5);
          line(c, [X - 0.07, top, X - 0.05, top], 'rgba(42,32,25,0.55)', LW * 0.5);
          text(c, Math.round((top - bot + 0.012) * 100) + ' cm', X + 0.02, (top + bot) / 2, 0.026, INK);
        }
      } else box(c, X + 0.085 + latch, HANG - 0.05, 0.05, 0.02, COL.brass, 0.004, LW * 0.7);
      // stand
      box(c, X - 0.09, FLOOR, 0.18, CY - FLOOR, COL.navy, 0.006);
      // thermometer
      dial(c, o.thermo[0], o.thermo[1], o.thermo[2], T, 200, 900, 'K', { red: T_IGNITE, peak: Tpeak, ticks: [300, 500, 700, 900] });
      // pV plotter
      const [px, py, pw, ph] = o.plot;
      box(c, px - 0.025, py - 0.025, pw + 0.05, ph + 0.05, COL.woodDark, 0.01);
      box(c, px, py, pw, ph, COL.paper, 0.002, LW * 0.5);
      const mx = (V: number): number => px + 0.03 + (V / V0) * (pw - 0.05);
      const my = (p: number): number => py + 0.025 + (p / (30 * P_ATM)) * (ph - 0.045);
      line(c, [mx(0), my(0), mx(1.02 * V0), my(0)], 'rgba(42,32,25,0.5)', LW * 0.4);
      line(c, [mx(0), my(0), mx(0), my(30 * P_ATM)], 'rgba(42,32,25,0.5)', LW * 0.4);
      text(c, 'V', px + pw - 0.022, py + 0.045, 0.026, 'rgba(42,32,25,0.6)');
      text(c, 'p', px + 0.052, py + ph - 0.03, 0.026, 'rgba(42,32,25,0.6)');
      // printed isotherm pV = const, for comparison
      const iso: number[] = [];
      for (let k = 0.04; k <= 1.001; k += 0.02) iso.push(mx(V0 * k), my(P_ATM / k));
      c.setLineDash([0.008, 0.008]);
      line(c, iso, 'rgba(31,138,138,0.55)', LW * 0.4);
      c.setLineDash([]);
      if (BURST < Infinity) {
        // the maker's mark: the glass is good up to here
        line(c, [mx(0), my(BURST), mx(0.5 * V0), my(BURST)], COL.red, LW * 0.5);
        for (let i = 0; i < 6; i++) line(c, [mx(0.02 * V0) + i * 0.02, my(BURST), mx(0.02 * V0) + i * 0.02 + 0.012, my(BURST) + 0.012], COL.red, LW * 0.4);
      }
      if (trace.length >= 4) {
        const tr: number[] = [];
        for (let i = 0; i < trace.length; i += 2) tr.push(mx(trace[i]!), Math.min(py + ph - 0.004, my(trace[i + 1]!)));
        line(c, tr, COL.red, LW * 0.6);
      }
      const penx = mx(A * piston.s);
      const peny = Math.min(py + ph - 0.004, my(P));
      line(c, [penx, peny, penx + 0.02, peny + 0.03], INK, LW * 0.8);
      disc(c, penx, peny, 0.006, COL.red, 0);
    },
    front: (c) => {
      // cylinder: glass, gas, molecules, piston
      const top = CY + L0 + 0.03;
      c.fillStyle = 'rgba(190,225,235,0.35)';
      c.fillRect(X - BW, CY, 2 * BW, top - CY);
      c.fillStyle = heatColor(T, 0.75);
      c.fillRect(X - BW, CY, 2 * BW, piston.s);
      const mc = T > 500 ? '#fff6d0' : COL.navy;
      for (const m of mol) disc(c, X + m.x, CY + m.y, 0.0035, mc, 0);
      // tinder
      if (lit && !burst) {
        const f = 0.02 + Math.random() * 0.012;
        c.beginPath();
        c.moveTo(X - 0.014, CY);
        c.quadraticCurveTo(X - 0.02, CY + f, X, CY + f * 2);
        c.quadraticCurveTo(X + 0.02, CY + f, X + 0.014, CY);
        c.fillStyle = '#ff9a2a';
        c.fill();
      }
      disc(c, X - 0.008, CY + 0.004, 0.007, lit ? '#3a2a1e' : '#e9e2cf', LW * 0.4);
      disc(c, X + 0.006, CY + 0.005, 0.008, lit ? '#3a2a1e' : '#e9e2cf', LW * 0.4);
      line(c, [X - BW, CY, X - BW, top], INK, LW);
      line(c, [X + BW, CY, X + BW, top], INK, LW);
      if (burst) {
        // cracks
        line(c, [X - BW, CY + 0.02, X - 0.01, CY + 0.05, X - 0.02, CY + 0.09, X + 0.012, CY + 0.12], INK, LW * 0.5);
        line(c, [X - 0.01, CY + 0.05, X + BW, CY + 0.035], INK, LW * 0.5);
        line(c, [X - 0.02, CY + 0.09, X - BW, CY + 0.11], INK, LW * 0.5);
      }
      line(c, [X - BW - 0.02, CY, X + BW + 0.02, CY], INK, LW * 1.6);
      // piston head, rod, anvil
      const y = CY + piston.s;
      box(c, X - 0.008, y + 0.02, 0.016, 0.14, COL.steel, 0.002, LW * 0.7);
      box(c, X - BW + 0.002, y, 2 * BW - 0.004, 0.026, '#59636b', 0.004);
      capsule(c, X - 0.04, y + 0.17, X + 0.04, y + 0.17, 0.012, COL.steel);
      // hammer with its plates
      const hy = hammer.y;
      box(c, X - 0.085, hy - 0.03, 0.17, 0.06, COL.red, 0.008);
      text(c, (o.mass ?? 1) + ' kg', X, hy - 0.001, 0.03, '#fbe9d8');
      for (let i = 0; i < plates; i++) {
        box(c, X - 0.085, hy + 0.03 + i * 0.04, 0.17, 0.04, '#59636b', 0.006);
        text(c, plateLabel(lens[i]!), X, hy + 0.05 + i * 0.04, 0.026, '#e9e2cf');
      }
    },
  });
  return {
    release: () => {
      if (!hammer.frozen) return;
      hammer.frozen = false;
      dropT = S.t;
      if (!S.quiet) fx.click(0.6, 1500, 0.04);
    },
  };
}

export function buildFire(S: Sim, parts: Part[]): void {
  const a0 = (-60 * Math.PI) / 180;
  const pend = S.pendulum(1.95, 1.62, 0.55, 0.05, 0.7, a0);
  pend.frozen = true;
  const anchor: [number, number] = [1.22, 1.4];
  let ropeBurn = -1;
  fireModule(S, {
    X: 0.45,
    plates: parts.filter((p) => p.type === 'plate' && p.slot).length,
    held: false,
    thermo: [0.86, 0.66, 0.12],
    plot: [0.7, 0.92, 0.42, 0.3],
    fuse: [0.6, 0.36, 1.22, 0.36, 1.22, 1.4],
    onFuseEnd: () => {
      ropeBurn = 0;
    },
  });
  S.ents.push({
    update: (dt) => {
      if (ropeBurn >= 0 && ropeBurn < 1) {
        ropeBurn += dt * 5;
        if (ropeBurn >= 1) {
          pend.frozen = false;
          S.probes['release'] = S.t;
          if (!S.quiet) fx.click(0.5, 3000, 0.03);
        }
      }
    },
    draw: (c) => {
      if (ropeBurn < 1) {
        const [bx, by] = pend.toWorld(0, -0.55);
        line(c, [anchor[0], anchor[1], bx, by], ropeBurn >= 0 ? '#ff7a2a' : '#8a6a3a', LW * 0.8);
      }
      disc(c, anchor[0], anchor[1], 0.012, COL.brass);
    },
  });

  // --- the ball the pendulum knocks, and the button it has to reach ---
  const sh: [number, number, number, number] = [1.93, 1.0, 2.4, 1.0];
  S.plank(...sh, 0.012, COL.woodDark);
  const [bx, by] = onPlank(...sh, 0.2, 0.03);
  S.ball(bx, by);
  for (const p of parts) {
    if (p.type === 'ramp' && p.slot) {
      const e = rampEnds(p);
      S.plank(e[0], e[1], e[2], e[3], 0.012, COL.mustard);
    }
  }
  S.plank(1.9, FLOOR, 1.9, FLOOR + 0.12, 0.012, COL.woodDark);
  const claw = S.claw(2.9, 1.2, 'duck');
  S.button(2.0, FLOOR - 0.012, Math.PI / 2, () => claw.release(), [2.0, FLOOR - 0.02, 2.0, FLOOR - 0.06, 2.62, FLOOR - 0.06, 2.62, 1.31, 2.84, 1.31]);
  S.giftBox(2.9, '#b5456b');
  S.scribbles.push(['T·V^(γ−1) = const', 0.7, 1.3, 0.036], ['407 °C', 0.99, 0.62, 0.03]);
}
