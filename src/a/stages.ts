// the stages between the lift and the lever; each registers itself with the machine, in the order the ball meets them
import { COL, FLOOR, INK, LW, box, dial, disc, line, railT, text, type Part, type Sim, type Slot } from './game';
import { drawPart } from './levels';
import { mkPart } from './levels';
import { addMid } from './machine';
import { G, type Body } from './phys';
import * as fx from './fx';
import { drawMirror, trace, type Trace } from './optics';
import { drawFloat } from './water';
import { rampEnds } from './levels';

// ---------------- spring: Hooke's law. A latched spring shoots the ball up to the next shelf ----------------
export const SPRING = {
  X: 0.17, // m the spring is compressed by in the known solution (15 to 19.5 cm work)
  K: 550, // N/m, the one spring
  X0: 0.08, // m of compression with the seat at the bottom of its rail
  RAIL: 0.16, // m the seat can be raised: so much more compression
  REST: 0.3, // m along the barrel: where the latched plunger stands
  M: 0.2, // kg, the plunger
  TILT: (12 * Math.PI) / 180, // of the barrel, from the vertical
};
function springRail(ox: number): Slot & { rail: [number, number] } {
  const ux = Math.sin(SPRING.TILT);
  const uy = Math.cos(SPRING.TILT);
  const bx = ox + 0.5 - ux * SPRING.REST;
  const by = 0.93 - uy * SPRING.REST;
  // 11 cm to the left of the barrel's axis, from 3 cm above its foot
  return { id: 'spr', x: bx + ux * 0.03 - uy * 0.11, y: by + uy * 0.03 + ux * 0.11, a: 0, accepts: ['screw'], rail: [ux * SPRING.RAIL, uy * SPRING.RAIL], step: 0.0025 };
}
addMid({
  name: 'SPRING',
  w: 1.5,
  at: 0.5,
  signY: 0.62,
  gate: (h, ox) => h.x > ox + 0.06 && h.y > 1.1 && h.y < 1.4,
  spawn: [0.1, 1.24],
  // one spring; its seat is a clamp on a rail beside the barrel: the higher the seat, the more the spring is pressed together under the latched plunger
  parts: (ox = 0) => {
    const p = mkPart('spr-s', 'screw', 0, 0);
    const q = springRail(ox);
    p.slot = 'spr';
    p.x = q.x + (q.rail[0] * 0.02) / SPRING.RAIL;
    p.y = q.y + (q.rail[1] * 0.02) / SPRING.RAIL;
    return [p];
  },
  solve: () => [['spr-s', 'spr', SPRING.X - SPRING.X0]],
  slots: (ox) => [springRail(ox)],
  build: (S: Sim, parts: Part[], ox: number, _hero: Body, _here: boolean) => {
    const ux = Math.sin(SPRING.TILT);
    const uy = Math.cos(SPRING.TILT);
    // the ball comes off the lift's landing and rolls down into the cup
    S.plank(ox + 0.0, 1.212, ox + 0.11, 1.2);
    S.plank(ox + 0.11, 1.2, ox + 0.4, 1.03);
    // landing shelf, and a roof that catches a shot too strong
    S.plank(ox + 0.78, 1.42, ox + 1.5, 1.36);
    S.plank(ox + 1.12, 1.7, ox + 1.46, 1.64, 0.012, COL.woodDark);
    S.plank(ox + 1.46, 1.64, ox + 1.46, 1.78, 0.012, COL.woodDark);
    const REST = SPRING.REST; // the plunger's position with the spring compressed
    const bx = ox + 0.5 - ux * REST;
    const by = 0.93 - uy * REST;
    const cup = S.slider(bx, by, ux, uy, REST, SPRING.M);
    cup.add(-0.06, 0.013, 0.06, -0.013, 0.012);
    cup.add(0.06, -0.013, 0.06 + ux * 0.09, -0.013 + uy * 0.09, 0.008); // far lip: the ball stops against it
    cup.layer = 2;
    cup.mask = 3;
    cup.e = 0;
    cup.mu = 0.8;
    cup.smin = REST;
    const seat = parts.find((p) => p.slot === 'spr');
    const z = seat ? railT(springRail(ox), seat) : 0; // m the seat is raised
    const X = seat ? SPRING.X0 + z : 0; // m the spring is compressed by
    cup.smax = REST + Math.max(X, 0.01);
    cup.frozen = true;
    cup.tag = 'plunger';
    const spring = seat ? { len: SPRING.K / 1000 } : null;
    const k = spring ? SPRING.K : 0; // N/m
    S.probes['xSpring'] = X;
    let armed = -1;
    let fired = false;
    let launched = false;
    let apex: [number, number] = [0, 0];
    S.button(ox + 0.56 + ux * 0.05, 0.92 + uy * 0.05, Math.PI, () => {
      armed = S.t;
    });
    S.scribbles.push(['½ k x² = m g h', ox + 0.74, 0.7, 0.03]);
    S.ents.push({
      update: () => {
        if (armed >= 0 && !fired) {
          S.keepAlive();
          if (S.t - armed > 0.6) {
            // the ball has come to rest in the cup: the latch lets go
            fired = true;
            cup.frozen = false;
            S.probes['fired'] = S.t;
            if (!S.quiet && k > 0) fx.click(0.8, 900, 0.05);
          }
        }
        if (fired) {
          const x = REST + X - cup.s; // how far the spring is still compressed
          if (x <= 0) launched = true;
          // chalk where the ball stood highest: short of the shelf, or far above it
          const h = S.hero;
          if (launched && h && h.x > ox && h.x < ox + 1.5 && h.y > apex[1] && S.t - (S.probes['fired'] ?? 0) < 3) apex = [h.x, h.y];
          if (x > 0) cup.force += k * x; // Hooke
          if (launched || k === 0) cup.force += SPRING.M * G - 30 * cup.sv; // afterwards the plunger comes to rest on its stop (with no spring, the latch opens and nothing happens)
          S.probes['vLaunch'] = Math.max(S.probes['vLaunch'] ?? 0, cup.sv);
        }
      },
      draw: (c) => {
        // barrel, scale of the compression, spring
        const px = -uy;
        const py = ux;
        const at = (s: number, o: number): [number, number] => [bx + ux * s + px * o, by + uy * s + py * o];
        for (const o of [-0.075, 0.075]) line(c, [...at(0.02, o), ...at(REST - 0.03, o)], '#8a949b', LW * 1.4);
        line(c, [...at(0.02, -0.075), ...at(0.02, 0.075)], '#8a949b', LW * 2);
        // the rail of the spring's seat, marked with the compression it gives: 2 cm a tick
        for (let i = 0; i <= 8; i++) {
          const sr = 0.03 + i * 0.02;
          line(c, [...at(sr, 0.11), ...at(sr, i % 2 ? 0.125 : 0.135)], INK, LW * 0.5);
          if (i % 2 === 0) text(c, String(8 + i * 2), ...at(sr, 0.165), 0.022, 'rgba(42,32,25,0.75)');
        }
        line(c, [...at(0.03, 0.11), ...at(0.03 + SPRING.RAIL, 0.11)], INK, LW * 0.5);
        text(c, 'x, cm', ...at(0.03 + SPRING.RAIL + 0.035, 0.15), 0.022, 'rgba(42,32,25,0.75)');
        if (spring && seat) {
          const s0 = 0.03 + z;
          line(c, [...at(s0, -0.07), ...at(s0, 0.11)], '#59636b', LW * 1.6); // the seat, held by its clamp on the rail
          c.save();
          c.translate(seat.x, seat.y);
          c.rotate(Math.PI / 2 - SPRING.TILT);
          drawPart(c, 'screw');
          c.restore();
          const zz: number[] = [...at(s0, 0)];
          const top = cup.s - 0.02;
          for (let i = 1; i < 12; i++) zz.push(...at(s0 + ((top - s0) * i) / 12, i % 2 ? 0.04 : -0.04));
          zz.push(...at(top, 0));
          line(c, zz, INK, LW * 2.1);
          line(c, zz, '#aab4bb', LW * 1.3);
          text(c, SPRING.K + ' N/m', ...at(0.13, -0.17), 0.022, 'rgba(42,32,25,0.75)');
        }
        // the height the ball has to gain
        line(c, [ox + 0.7, 0.99, ox + 0.7, 1.42], 'rgba(42,32,25,0.35)', LW * 0.4);
        for (const y of [0.99, 1.42]) line(c, [ox + 0.68, y, ox + 0.72, y], 'rgba(42,32,25,0.5)', LW * 0.5);
        text(c, '43 cm', ox + 0.645, 1.2, 0.024, 'rgba(42,32,25,0.7)');
        if (apex[1] > 0 && S.t - (S.probes['fired'] ?? 0) > 0.5) {
          line(c, [apex[0] - 0.05, apex[1] - 0.03, apex[0] + 0.05, apex[1] - 0.03], 'rgba(196,60,40,0.75)', LW * 0.7);
          c.setLineDash([0.012, 0.012]);
          line(c, [apex[0], apex[1] - 0.03, ox + 0.7, apex[1] - 0.03], 'rgba(196,60,40,0.4)', LW * 0.4);
          c.setLineDash([]);
        }
        // latch
        box(c, at(REST - 0.035, -0.11)[0] - 0.02, at(REST - 0.035, -0.11)[1] - 0.01, fired ? 0.02 : 0.045, 0.02, COL.brass, 0.004, LW * 0.6);
      },
      front: (c) => {
        const x = cup.x;
        const y = cup.y;
        line(c, [x - 0.06, y + 0.013, x + 0.06, y - 0.013], INK, LW * 3.2);
        line(c, [x - 0.06, y + 0.013, x + 0.06, y - 0.013], COL.red, LW * 2);
        line(c, [x + 0.06, y - 0.013, x + 0.06 + ux * 0.09, y - 0.013 + uy * 0.09], INK, LW * 2.4);
        line(c, [x + 0.06, y - 0.013, x + 0.06 + ux * 0.09, y - 0.013 + uy * 0.09], COL.red, LW * 1.2);
        disc(c, x, y - 0.02, 0.012, COL.steel, LW * 0.6);
      },
    });
  },
});

// ---------------- flight: a ball that rolled down 25 cm leaves the lip level and falls 25 cm; where does it come down? ----------------
export const FLIGHT = {
  LIP: 1.04, // m from the stage's left edge to the end of the lip
  LIPY: 1.088, // m, the lip's plank
  TOP: 0.88, // m, the plane of the horn's mouth
  RAIL0: 0.3, // m beyond the lip: the horn's rail runs from here
  RAIL1: 0.54, // to here
  SLOTS: [0.34, 0.414, 0.52], // m beyond the lip: a hoop would land at the first, a sliding block at the third; the second is where this ball does come down
  LOSS: 0.017, // of the speed, left in the bend of the ramp (the ball skids a little where the slope changes)
  HALF: 0.0645, // m, half the mouth (to the middle of its walls)
  /** how far beyond the lip a rolling ball is when it has fallen h, after rolling down H from rest */
  range: (H: number, h: number): number => Math.sqrt((10 / 7) * G * H) * Math.sqrt((2 * h) / G),
};
addMid({
  name: 'FLIGHT',
  w: 1.75,
  at: 1.3,
  signX: 1.5,
  signY: 1.45,
  gate: (h, ox) => h.x > ox + 0.04 && h.y > 1.3 && h.x < ox + 0.5,
  spawn: [0.08, 1.41],
  parts: () => [mkPart('fli-h', 'horn', 0, 0, 0.2)],
  solve: () => [['fli-h', 'fl', FLIGHT.SLOTS[1]! - FLIGHT.RAIL0]],
  // one horn, and the whole length of the ruler to stand it on
  slots: (ox) => [{ id: 'fl', x: ox + FLIGHT.LIP + FLIGHT.RAIL0, y: 0.8, a: 0, accepts: ['horn' as const], rail: [FLIGHT.RAIL1 - FLIGHT.RAIL0, 0] as [number, number], step: 0.005 }],
  build: (S: Sim, parts: Part[], ox: number, hero: Body, here: boolean) => {
    const felt = (x1: number, y1: number, x2: number, y2: number, col = COL.wood): Body => {
      const b = S.plank(ox + x1, y1, ox + x2, y2, 0.012, col);
      b.e = 0;
      return b;
    };
    // the ball stops at a gate, then rolls from rest down a ramp that ends level
    felt(0, 1.348, 0.2, 1.335);
    felt(0.2, 1.335, 0.62, 1.165);
    felt(0.62, 1.165, 0.74, 1.122);
    felt(0.74, 1.122, 0.86, 1.097);
    felt(0.86, 1.097, 0.96, FLIGHT.LIPY);
    felt(0.96, FLIGHT.LIPY, FLIGHT.LIP, FLIGHT.LIPY);
    felt(0.97, FLOOR, 0.97, FLIGHT.LIPY - 0.03, '#8a949b');
    // the pit, and the door in its far wall where the horn's pipe goes through
    felt(1.66, FLOOR, 1.66, 0.68, '#8a949b');
    felt(1.66, 0.8, 1.66, 1.05, '#8a949b');
    felt(1.66, 0.68, 1.75, 0.668);
    const bar = S.slider(ox + 0.2, 0, 0, 1, 1.34, 0.2);
    bar.add(0, 0, 0, 0.2, 0.012);
    bar.layer = 2;
    bar.mask = 3;
    bar.e = 0;
    bar.smin = 1.34;
    bar.smax = 1.49;
    bar.frozen = true;
    bar.tag = 'barrier';
    let up = !here;
    if (up) {
      bar.frozen = false;
      bar.s = bar.smax;
    }
    const horn = parts.find((p) => p.slot === 'fl');
    const xc = horn ? horn.x - ox : 0;
    const HALF = FLIGHT.HALF;
    if (horn) {
      const col = '#c44a3a';
      felt(xc - HALF, FLIGHT.TOP - 0.012, xc - HALF, 0.74, col);
      felt(xc - HALF, 0.74, 1.66, 0.68, col);
      felt(xc + HALF, FLIGHT.TOP - 0.012, xc + HALF, 0.845, col);
      felt(xc + HALF, 0.845, 1.66, 0.8, col);
    }
    S.scribbles.push(['v² = 10/7 · g h', ox + 0.62, 1.4, 0.032], ['− 2 % in the bend', ox + 0.86, 1.0, 0.022], ['x = v t ,  h = ½ g t²', ox + 1.1, 1.17, 0.028]);
    let still = 0;
    let y0 = 0;
    let yLip = 0;
    let stage = here ? 0 : 3; // 0 waiting at the gate, 1 rolling, 2 flying, 3 past the mouth's plane
    const trail: number[] = []; // where the ball flew, left on the wall as chalk dots
    let trailT = 0;
    let xMark = NaN;
    S.ents.push({
      update: (dt) => {
        if (!up) {
          if (hero.x > ox + 0.1 && hero.x < ox + 0.2 && Math.hypot(hero.vx, hero.vy) < 0.03) still += dt;
          else still = 0;
          if (still > 0) S.keepAlive();
          if (still > 0.5) {
            up = true;
            bar.frozen = false;
            y0 = hero.y;
            stage = 1;
            if (!S.quiet) fx.click(0.7, 1000, 0.05);
          }
        } else bar.force += 0.2 * G + 4 - 20 * bar.sv;
        if (stage === 1 && hero.x > ox + FLIGHT.LIP) {
          stage = 2;
          yLip = hero.y;
          S.probes['vLip'] = Math.hypot(hero.vx, hero.vy);
          S.probes['hRamp'] = y0 - hero.y;
        }
        if (stage === 2 && S.t - trailT > 0.02) {
          trailT = S.t;
          trail.push(hero.x, hero.y);
        }
        if (stage === 2 && hero.y < FLIGHT.TOP) {
          stage = 3;
          // back along the last step to the plane itself
          const k = hero.vy !== 0 ? (FLIGHT.TOP - hero.y) / hero.vy : 0;
          S.probes['xFall'] = hero.x + hero.vx * k - (ox + FLIGHT.LIP);
          S.probes['hFall'] = yLip - FLIGHT.TOP;
          xMark = hero.x + hero.vx * k;
        }
        if (stage === 3 && !S.probes['caught'] && hero.x > ox + 1.66 && hero.y < 0.8) S.probes['caught'] = S.t;
      },
      draw: (c) => {
        const ink = 'rgba(42,32,25,0.6)';
        {
          // why the gate opens: the ball lies on a pad in the shelf; the pad's wire feeds the magnet that lifts the gate
          const on = still > 0 || up;
          line(c, [ox + 0.15, 1.35, ox + 0.15, 1.28, ox + 0.27, 1.28, ox + 0.27, 1.725, ox + 0.23, 1.725], on ? '#c7703a' : 'rgba(199,112,58,0.55)', LW * (on ? 0.9 : 0.6));
          box(c, ox + 0.135, 1.349, 0.06, still > 0 || up ? 0.004 : 0.009, COL.red, 0.002, LW * 0.5);
          box(c, ox + 0.17, 1.7, 0.06, 0.05, up ? '#ffd35a' : '#59636b', 0.006, LW * 0.7);
        }
        box(c, bar.x - 0.012, bar.y - 0.012, 0.024, 0.224, '#8a949b', 0.01, LW * 0.8);
        // how far the ball's middle comes down on the ramp, and how far it falls to the mouth
        const yB = FLIGHT.LIPY + 0.042;
        const dim = (x: number, ya: number, yb: number, label: string): void => {
          line(c, [x, ya, x, yb], ink, LW * 0.5);
          line(c, [x - 0.012, ya, x + 0.012, ya], ink, LW * 0.5);
          line(c, [x - 0.012, yb, x + 0.012, yb], ink, LW * 0.5);
          text(c, label, x + 0.02, (ya + yb) / 2, 0.024, 'rgba(42,32,25,0.75)', 'left');
        };
        dim(ox + 0.9, yB, yB + 0.25, '25 cm');
        dim(ox + 1.1, FLIGHT.TOP, yB, '25 cm');
        // a ruler along the plane of the mouth, from under the end of the lip
        const x0 = ox + FLIGHT.LIP;
        c.save();
        c.setLineDash([0.006, 0.01]);
        line(c, [x0, yB, x0, FLIGHT.TOP], ink, LW * 0.4);
        c.restore();
        line(c, [x0, FLIGHT.TOP + 0.03, x0 + 0.6, FLIGHT.TOP + 0.03], ink, LW * 0.5);
        for (let k = 0; k <= 30; k++) {
          const x = x0 + k * 0.02;
          line(c, [x, FLIGHT.TOP + 0.03, x, FLIGHT.TOP + (k % 5 ? 0.04 : 0.05)], ink, LW * 0.5);
          if (k % 5 === 0 && k) text(c, String(k * 2), x, FLIGHT.TOP + 0.066, 0.02, 'rgba(42,32,25,0.75)');
        }
        text(c, 'cm', x0 + 0.64, FLIGHT.TOP + 0.066, 0.02, 'rgba(42,32,25,0.75)');
        for (let k = 0; k < trail.length; k += 2) disc(c, trail[k]!, trail[k + 1]!, 0.004, 'rgba(42,32,25,0.35)', 0);
        if (!Number.isNaN(xMark)) {
          // where it came through the plane of the mouth
          c.beginPath();
          c.moveTo(xMark, FLIGHT.TOP + 0.028);
          c.lineTo(xMark - 0.01, FLIGHT.TOP + 0.006);
          c.lineTo(xMark + 0.01, FLIGHT.TOP + 0.006);
          c.closePath();
          c.fillStyle = COL.red;
          c.fill();
        }
      },
      front: (c) => {
        if (horn) {
          // the white cuff of the horn's mouth
          disc(c, ox + xc - HALF, FLIGHT.TOP - 0.012, 0.016, '#fbf6ee', LW * 0.6);
          disc(c, ox + xc + HALF, FLIGHT.TOP - 0.012, 0.016, '#fbf6ee', LW * 0.6);
        }
      },
    });
  },
});

// ---------------- pulley: Atwood's machine. A counterweight hauls the ball up on a thread that holds only so much ----------------
export const PULLEY = {
  PAN: 0.3, // kg
  BALL: 0.88, // kg
  T_MAX: 16, // N, what the thread stands
  /** tension of the thread while both sides move freely */
  tension: (m: number, M: number): number => (2 * m * M * G) / (m + M),
  /** upward acceleration of the lighter side */
  accel: (m: number, M: number): number => ((M - m) * G) / (m + M),
};
addMid({
  name: 'PULLEY',
  w: 1.36,
  at: 0.85,
  signY: 0.38,
  gate: (h, ox) => h.x > ox + 0.03 && h.y > 0.5 && h.y < 0.8 && h.x < ox + 0.5,
  spawn: [0.1, 0.68],
  parts: () => [mkPart('pul-d', 'weight', 0, 0, 0.5), mkPart('pul-a', 'weight', 0, 0, 1), mkPart('pul-b', 'weight', 0, 0, 1.5), mkPart('pul-c', 'weight', 0, 0, 4)],
  solve: () => [['pul-b', 'pul']],
  slots: (ox) => [{ id: 'pul', x: ox + 0.81, y: 1.62, a: 0, accepts: ['weight'] }],
  build: (S: Sim, parts: Part[], ox: number, _hero: Body, here: boolean) => {
    const felt = (x1: number, y1: number, x2: number, y2: number, col = COL.wood): void => {
      S.plank(ox + x1, y1, ox + x2, y2, 0.012, col).e = 0;
    };
    // out of the horn's pipe, down a felt-lined ramp to the pan
    S.ents.push({
      update: () => {},
      draw: (c) => {
        // an Advent wreath on a nail: fir, a red bow, four candles
        const wx = ox + 0.42;
        const wy = 1.12;
        line(c, [wx, wy + 0.2, wx, wy + 0.1], '#8a6a3a', LW * 0.6);
        disc(c, wx, wy + 0.2, 0.006, INK, 0);
        for (let k = 0; k < 4; k++) {
          const cx = wx + (k - 1.5) * 0.045;
          box(c, cx - 0.008, wy + 0.085, 0.016, 0.05, k % 2 ? '#f3ead2' : '#c44a3a', 0.003, LW * 0.5);
          disc(c, cx, wy + 0.146, 0.007, '#ffb53a', 0);
        }
        c.beginPath();
        c.arc(wx, wy, 0.085, 0, 7);
        c.strokeStyle = INK;
        c.lineWidth = 0.05;
        c.stroke();
        c.strokeStyle = '#3f7a4c';
        c.lineWidth = 0.05 - LW;
        c.stroke();
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          line(c, [wx + Math.cos(a) * 0.07, wy + Math.sin(a) * 0.07, wx + Math.cos(a + 0.35) * 0.1, wy + Math.sin(a + 0.35) * 0.1], '#2c5a37', LW * 0.6);
          if (k % 3 === 0) disc(c, wx + Math.cos(a + 0.2) * 0.085, wy + Math.sin(a + 0.2) * 0.085, 0.007, '#c44a3a', LW * 0.4);
        }
        c.beginPath();
        c.moveTo(wx, wy - 0.085);
        c.lineTo(wx - 0.045, wy - 0.06);
        c.lineTo(wx - 0.045, wy - 0.11);
        c.closePath();
        c.moveTo(wx, wy - 0.085);
        c.lineTo(wx + 0.045, wy - 0.06);
        c.lineTo(wx + 0.045, wy - 0.11);
        c.closePath();
        c.fillStyle = '#c44a3a';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = LW * 0.6;
        c.stroke();
      },
    });
    felt(0, 0.62, 0.975, 0.46);
    // the pan's shaft and the landing at the top
    const PX = ox + 1.1;
    const shaft = S.plank(ox + 1.215, FLOOR, ox + 1.215, 1.425, 0.012, '#8a949b'); // polished: the ball slides up along it
    shaft.e = 0;
    shaft.mu = 0.02;
    S.plank(ox + 1.24, 1.423, ox + 1.36, 1.402); // (it ends 18 cm above the usual landing: the ball goes into the lock from above)
    // every edge from the pan to the landing is lower than the one before: nowhere to come to rest
    const weight = parts.find((p) => p.slot === 'pul');
    const M = weight ? weight.len : 0;
    const pan = S.slider(PX, 0, 0, 1, 0.4, PULLEY.PAN + M); // the counterweight moves with the pan: its inertia is the pan's too
    pan.add(-0.085, 0.012, 0.085, -0.012, 0.012);
    pan.add(-0.089, 0.012, -0.089, 0.062, 0.008);
    pan.layer = 2;
    pan.mask = 3;
    pan.e = 0;
    pan.mu = 0.8;
    pan.smin = 0.4;
    pan.smax = 1.47;
    pan.frozen = true;
    pan.tag = 'pan';
    if (!here && M > 0) pan.s = pan.smax;
    let armed = -1;
    let released = !here;
    let snapped = false;
    let tension = 0;
    let peak = 0;
    let vPrev = 0;
    let cwFall = 0; // m the weight has fallen on its own after the thread broke
    let cwV = 0;
    if (!here) pan.frozen = false;
    S.button(ox + 1.201, 0.46, Math.PI, () => {
      armed = S.t;
    });
    S.scribbles.push(['T = 2 m M g / (m + M)', ox + 0.36, 1.36, 0.03]);
    const cwY = (): number => 1.62 - (pan.s - 0.4) - cwFall;
    S.ents.push({
      update: (dt) => {
        if (armed >= 0 && !released) {
          S.keepAlive();
          if (S.t - armed > 0.5) {
            released = true;
            pan.frozen = false;
            S.probes['panFree'] = S.t;
            if (!S.quiet && M > 0) fx.click(0.6, 700, 0.05);
          }
        }
        if (!released) return;
        const a = (pan.sv - vPrev) / dt;
        vPrev = pan.sv;
        if (!snapped && M > 0) {
          pan.force += 2 * M * G; // the weight pulls up with M g and no longer weighs on the pan: net (M − m) g on a mass of (M + m)
          const moving = pan.s > pan.smin + 0.002 && pan.s < pan.smax - 0.004;
          // the thread pulls the weight with M (g − a) while it falls
          const T = moving ? M * (G - a) : Math.min(M * G, (PULLEY.PAN + (armed >= 0 ? PULLEY.BALL : 0)) * G);
          tension += (T - tension) * Math.min(1, dt / 0.03);
          if (moving) peak = Math.max(peak, tension);
          S.probes['tension'] = peak;
          if (moving && tension > PULLEY.T_MAX && pan.s < pan.smax - 0.05) {
            snapped = true;
            pan.m = PULLEY.PAN;
            S.probes['snapped'] = S.t;
            if (!S.quiet) {
              fx.click(0.9, 3000, 0.03);
              fx.spawn('spark', PX - 0.12, 1.66, 8, 0.6, '#d9c38a', 0.005, 0.4, -2, 0.5);
            }
          }
          if (moving) S.keepAlive();
        }
        if (snapped) {
          tension = 0;
          if (cwY() > 0.6) {
            cwV += G * dt;
            cwFall += cwV * dt;
            S.keepAlive();
          }
        }
        S.probes['pan'] = pan.s;
      },
      draw: (c) => {
        const wx = ox + 0.85;
        // pulleys, thread, spring scale
        for (const x of [PX, wx]) {
          line(c, [x, 1.73, x, 1.79], '#59636b', LW * 1.4);
          disc(c, x, 1.73, 0.04, '#c9d3da', LW * 0.7);
          disc(c, x, 1.73, 0.008, INK, 0);
        }
        const y = cwY();
        if (!snapped) line(c, [PX + 0.04, pan.s + 0.02, PX + 0.04, 1.73], '#8a6a3a', LW * 0.6);
        if (!snapped) line(c, [PX, 1.77, wx, 1.77], '#8a6a3a', LW * 0.6);
        if (!snapped || cwFall < 0.01) line(c, [wx - 0.04, 1.73, wx - 0.04, y + 0.06], '#8a6a3a', LW * 0.6);
        else {
          line(c, [PX + 0.04, pan.s + 0.02, PX + 0.04, pan.s + 0.3, PX + 0.06, pan.s + 0.34], '#8a6a3a', LW * 0.6);
          line(c, [wx - 0.04, y + 0.06, wx - 0.04, y + 0.14, wx - 0.02, y + 0.17], '#8a6a3a', LW * 0.6);
        }
        dial(c, ox + 0.6, 1.52, 0.085, tension, 0, 24, 'N', { ticks: [0, 8, 16, 24], red: PULLEY.T_MAX, peak });
        // a tag on the thread: what it stands
        box(c, wx + 0.0, 1.69, 0.05, 0.03, COL.paper, 0.003, LW * 0.4);
        text(c, '16 N', wx + 0.025, 1.705, 0.02, INK);
        // the weight on its hook, a cushion where it lands
        box(c, wx - 0.12, 0.5, 0.16, 0.03, '#b5524a', 0.012, LW * 0.6);
        c.save();
        c.translate(wx - 0.04, y);
        if (weight) drawPart(c, 'weight', weight.len);
        else {
          c.beginPath();
          c.arc(0, 0.045, 0.012, 0, Math.PI, true);
          c.strokeStyle = INK;
          c.lineWidth = LW * 0.8;
          c.stroke();
        }
        c.restore();
        // latch of the weight
        box(c, wx - 0.04 + (released ? 0.075 : 0.05), 1.59, 0.05, 0.018, COL.brass, 0.004, LW * 0.6);
        text(c, '0.3 kg', PX - 0.16, pan.s - 0.03, 0.022, 'rgba(42,32,25,0.6)');
      },
      front: (c) => {
        c.save();
        c.translate(PX, pan.s);
        line(c, [-0.085, 0.012, 0.085, -0.012], INK, LW * 3.2);
        line(c, [-0.085, 0.012, 0.085, -0.012], COL.teal, LW * 2);
        line(c, [-0.089, 0.012, -0.089, 0.062], INK, LW * 2.4);
        line(c, [-0.089, 0.012, -0.089, 0.062], COL.teal, LW * 1.2);
        c.restore();
      },
    });
  },
});

// ---------------- buoyancy: Archimedes. A lock: water runs in, and a block that floats carries the ball up ----------------
export const LOCK = {
  FW: 0.2, // m, the block is 20 cm wide,
  FH: 0.2, // 20 cm high
  D: 0.1, // and 10 cm deep (into the wall), like the tank
  TW: 0.253, // m, inner width of the tank
  RHO: 1000,
  CD: 0.7,
  BORE: 0.04, // m, the pipe from the reservoir
  V_RES: 9.2e-3, // m³ in the reservoir
  /** how deep a block of mass m sinks, m */
  draft: (m: number): number => m / (1000 * 0.2 * 0.1),
};
addMid({
  name: 'BUOYANCY',
  w: 0.95,
  at: 0.3,
  signX: 0.72,
  signY: 0.5,
  gate: (h, ox) => h.x > ox + 0.04 && h.y > 1.3 && h.x < ox + 0.3,
  spawn: [0.07, 1.44],
  parts: () => [mkPart('buo-a', 'float', 0, 0, 800), mkPart('buo-c', 'float', 0, 0, 7870), mkPart('buo-b', 'float', 0, 0, 240)],
  solve: () => [['buo-b', 'buo']],
  slots: (ox) => [{ id: 'buo', x: ox + 0.3, y: 0.95, a: 0, accepts: ['float'] }],
  build: (S: Sim, parts: Part[], ox: number, _hero: Body, here: boolean) => {
    const BASE = FLOOR + 0.02; // bottom of the tank
    const glass = (x: number, top: number): void => {
      const w = S.plank(ox + x, FLOOR, ox + x, top, 0.012, '#cfe6ee');
      w.e = 0;
      w.mu = 0.02;
    };
    S.plank(ox, 1.395, ox + 0.13, 1.385);
    glass(0.15, 1.36);
    glass(0.427, 1.385);
    S.plank(ox + 0.447, 1.383, ox + 0.95, 1.352);
    const block = parts.find((p) => p.slot === 'buo');
    const rho = block ? block.len : 0;
    const mF = rho * LOCK.FW * LOCK.FH * LOCK.D;
    const AF = LOCK.FW * LOCK.D; // m², the block's waterplane
    const AT = LOCK.TW * LOCK.D;
    // water in the tank at the start: enough for a cork block to hold its deck at 1.12 m
    let vW = AT * (1.12 - LOCK.FH + LOCK.draft(240 * LOCK.FW * LOCK.FH * LOCK.D) - BASE) - 240 * LOCK.FW * LOCK.FH * LOCK.D * 1e-3;
    let vR = LOCK.V_RES;
    const RES = { x: ox + 0.55, y: 1.47, w: 0.32 }; // the reservoir, 10 cm deep too
    /** water level for a block whose bottom is at yb */
    const levelFor = (yb: number): number => {
      const free = BASE + vW / AT;
      if (!block || free <= yb) return free;
      const part = (BASE * AT + vW - AF * yb) / (AT - AF);
      if (part <= yb + LOCK.FH) return part;
      return BASE + (vW + AF * LOCK.FH) / AT;
    };
    // the block starts where it floats (or on the bottom)
    let yb0 = BASE;
    if (block && rho < 1000) {
      const L = BASE + (vW + mF / LOCK.RHO) / AT;
      yb0 = L - LOCK.draft(mF);
    }
    const fl = S.slider(ox + 0.3, 0, 0, 1, yb0, Math.max(0.01, mF));
    if (block) {
      fl.add(-0.1, LOCK.FH - 0.012, 0.1, LOCK.FH - 0.024, 0.012);
      fl.layer = 2;
      fl.mask = 3;
    } else fl.frozen = true;
    fl.e = 0;
    fl.mu = 0.8;
    fl.smin = BASE;
    fl.tag = 'float';
    let level = levelFor(fl.s);
    let armed = -1;
    let open = !here;
    if (!here) {
      vW += vR;
      vR = 0;
    }
    S.button(ox + 0.407, 1.135, Math.PI, () => {
      armed = S.t;
    });
    S.button(ox + 0.407, BASE + LOCK.FH + 0.04, Math.PI, () => {
      if (armed < 0) armed = S.t; // the ball went down with a block that does not float
    });
    S.scribbles.push(['ρ g V = (m + M) g', ox + 0.72, 1.2, 0.028, ox + 0.42, 1.1]);
    S.ents.push({
      update: (dt) => {
        if (armed >= 0 && !open && S.t - armed > 0.4) {
          open = true;
          S.probes['valve'] = S.t;
          S.probes['draftBall'] = Math.max(0, Math.min(LOCK.FH, level - fl.s)); // how deep the block lies with the ball aboard
          if (!S.quiet) fx.click(0.6, 600, 0.05);
        }
        if (armed >= 0 && !open) S.keepAlive();
        level = levelFor(fl.s);
        if (open && vR > 0) {
          // Torricelli: the reservoir empties through the pipe into the bottom of the tank
          const head = RES.y + vR / (RES.w * LOCK.D) - level;
          const q = LOCK.CD * Math.PI * (LOCK.BORE / 2) ** 2 * Math.sqrt(2 * G * Math.max(0, head));
          const dv = Math.min(vR, q * dt);
          vR -= dv;
          vW += dv;
          S.keepAlive();
          if (!S.quiet && Math.random() < 0.2) fx.spawn('smoke', ox + 0.4, BASE + 0.05, 1, 0.2, '#bfe3ee', 0.01, 0.5, 0.4);
        }
        if (level > 1.35) {
          // over the brim
          vW -= (level - 1.35) * AT;
          level = 1.35;
        }
        if (block) {
          const sub = Math.max(0, Math.min(LOCK.FH, level - fl.s));
          fl.force += LOCK.RHO * G * AF * sub - 25 * fl.sv; // Archimedes, and the water's drag
          S.probes['draft'] = sub;
          S.probes['deck'] = fl.s + LOCK.FH;
          if (Math.abs(fl.sv) > 0.03 && fl.s > fl.smin + 0.003) S.keepAlive();
        }
        S.probes['level'] = level;
      },
      draw: (c) => {
        // reservoir and pipe
        box(c, RES.x - 0.012, RES.y - 0.012, RES.w + 0.024, 0.31, 'rgba(207,230,238,0.5)', 0.008, LW * 0.8);
        const hr = vR / (RES.w * LOCK.D);
        if (hr > 0.002) {
          c.fillStyle = 'rgba(70,150,200,0.55)';
          c.fillRect(RES.x, RES.y, RES.w, hr);
        }
        line(c, [RES.x + 0.05, RES.y - 0.012, RES.x + 0.05, 0.4, ox + 0.439, 0.4], INK, LW * 3.4);
        line(c, [RES.x + 0.05, RES.y - 0.012, RES.x + 0.05, 0.4, ox + 0.439, 0.4], open && vR > 0 ? '#6fb1d6' : '#b9c8cf', LW * 2.2);
        // valve
        disc(c, RES.x + 0.05, 1.0, 0.026, COL.brass, LW * 0.7);
        c.save();
        c.translate(RES.x + 0.05, 1.0);
        c.rotate(open ? Math.PI / 2 : 0);
        line(c, [-0.04, 0, 0.04, 0], COL.red, LW * 1.8);
        c.restore();
        // level marks on the glass: 10 cm apart
        for (let y = 0.4; y < 1.36; y += 0.1) line(c, [ox + 0.128, y, ox + 0.15, y], 'rgba(42,32,25,0.5)', LW * 0.4);
        if (block) {
          c.save();
          c.translate(ox + 0.3, fl.s);
          drawFloat(c, rho, LOCK.FW, LOCK.FH);
          c.restore();
        }
      },
      front: (c) => {
        // water
        c.fillStyle = 'rgba(70,150,200,0.38)';
        c.fillRect(ox + 0.162, BASE, LOCK.TW, level - BASE);
        line(c, [ox + 0.162, level, ox + 0.415, level], 'rgba(40,110,160,0.8)', LW * 0.6);
        line(c, [ox + 0.15, BASE - 0.012, ox + 0.427, BASE - 0.012], INK, LW * 1.6);
      },
    });
  },
});

// ---------------- light: the law of reflection. Low winter sun has to be turned up through a stone gate onto a photocell ----------------
export const LIGHT = {
  SUN: (-20 * Math.PI) / 180, // the beam comes in 20° below the horizontal
  P: 0.06, // W in the beam
  RESP: 0.5, // A/W of the photocell
  I_PULL: 0.021, // A that pulls the barrier's magnet
  /** the angle a mirror has to lie at to send a beam coming at `a` out at `b`: it halves the angle between them */
  mirror: (a: number, b: number): number => (a + b) / 2,
};
type Seg = [number, number, number, number];
const rect = (x: number, y: number, w: number, h: number): Seg[] => [
  [x, y, x + w, y],
  [x + w, y, x + w, y + h],
  [x + w, y + h, x, y + h],
  [x, y + h, x, y],
];
addMid({
  name: 'LIGHT',
  w: 1.3,
  at: 0.75,
  signY: 0.42,
  gate: (h, ox) => h.x > ox + 0.06 && h.y > 1.2 && h.y < 1.5,
  spawn: [0.1, 1.38],
  parts: () => [mkPart('lig-m', 'mirror', 0, 0, 0.2)],
  solve: (ox) => [['lig-m', ox + 0.75, 0.72, LIGHT.mirror(LIGHT.SUN, Math.PI / 2)]],
  slots: () => [],
  build: (S: Sim, parts: Part[], ox: number, _hero: Body, here: boolean) => {
    S.plank(ox, 1.34, ox + 1.3, 1.222);
    // the barrier across the shelf; a magnet lifts it when the photocell has light
    const bar = S.slider(ox + 0.45, 0, 0, 1, 1.335, 0.2);
    bar.add(0, 0, 0, 0.2, 0.012);
    bar.layer = 2;
    bar.mask = 3;
    bar.e = 0;
    bar.smin = 1.335;
    bar.smax = 1.475;
    bar.frozen = true;
    bar.tag = 'barrier';
    let open = !here; // the window's shutter
    let latched = !here;
    if (latched) {
      bar.frozen = false;
      bar.s = bar.smax;
    }
    S.button(ox + 0.44, 1.345, Math.PI, () => {
      open = true;
      S.probes['sun'] = S.t;
      if (!S.quiet) fx.tone(1200, 0.4, 'sine', 0.08, 0, 2000);
    });
    const mirrors: Seg[] = parts.filter((p) => p.type === 'mirror' && p.slot).map((p) => rampEnds(p));
    // the stone gate: two uprights on brackets and a lintel, the photocell under the lintel
    const stones: Seg[] = [...rect(ox + 0.665, 0.82, 0.05, 0.26), ...rect(ox + 0.785, 0.82, 0.05, 0.26), ...rect(ox + 0.645, 1.08, 0.21, 0.06)];
    const walls: Seg[] = [...stones, [ox - 0.5, FLOOR, ox + 2, FLOOR], [ox, 1.328, ox + 1.3, 1.21], [ox + 1.32, FLOOR, ox + 1.32, 1.3], [ox - 0.02, FLOOR, ox - 0.02, 1.3]];
    const cell: Seg = [ox + 0.715, 1.075, ox + 0.785, 1.075];
    const SX0 = ox + 0.17;
    const SY0 = 0.93;
    let tr: Trace = { pts: [], power: 0, cos: 0, stray: [] };
    let iCell = 0;
    let iPeak = 0;
    let pull = 0;
    const shoot = (): void => {
      tr = trace(SX0, SY0, Math.cos(LIGHT.SUN), Math.sin(LIGHT.SUN), LIGHT.P, mirrors, walls, [], cell);
      iCell = LIGHT.RESP * tr.power * tr.cos;
    };
    shoot();
    S.probes['cellAim'] = iCell;
    const note: [string, number, number, number] = ['angle in = angle out', ox + 1.02, 0.62, 0.028]; // it goes where the beam meets the mirror
    S.scribbles.push(note);
    S.ents.push({
      update: (dt) => {
        if (open && !latched) {
          iPeak = Math.max(iPeak, iCell);
          S.probes['iCell'] = iPeak;
          if (iCell > LIGHT.I_PULL) {
            pull += dt;
            S.keepAlive();
          }
          if (pull > 0.3) {
            latched = true;
            bar.frozen = false;
            S.probes['barUp'] = S.t;
            if (!S.quiet) fx.click(0.7, 1100, 0.05);
          }
        }
        if (latched) bar.force += 0.2 * G + 4 - 20 * bar.sv;
      },
      draw: (c) => {
        // a round window: snow outside, the sun low over the hill
        const wx = ox + 0.1;
        const wy = 0.95;
        disc(c, wx, wy, 0.085, COL.woodDark);
        c.save();
        c.beginPath();
        c.arc(wx, wy, 0.07, 0, 7);
        c.clip();
        c.fillStyle = '#9fc4dc';
        c.fillRect(wx - 0.08, wy - 0.08, 0.16, 0.16);
        disc(c, wx - 0.02, wy + 0.012, 0.022, '#ffe9a8', 0);
        c.fillStyle = '#f4f7f8';
        c.beginPath();
        c.ellipse(wx + 0.02, wy - 0.075, 0.11, 0.05, 0, 0, 7);
        c.fill();
        for (let i = 0; i < 9; i++) {
          const fall = (S.t * 0.03 + performance.now() * 0.00002 + i * 0.37) % 1;
          disc(c, wx - 0.06 + ((i * 0.618) % 1) * 0.12, wy + 0.07 - fall * 0.14, 0.004, '#ffffff', 0);
        }
        if (!open) {
          c.fillStyle = 'rgba(90,66,40,0.92)';
          c.fillRect(wx - 0.08, wy - 0.08, 0.16, 0.16);
          for (let i = 0; i < 5; i++) line(c, [wx - 0.07, wy - 0.05 + i * 0.027, wx + 0.07, wy - 0.05 + i * 0.027], 'rgba(42,32,25,0.5)', LW * 0.5);
        }
        c.restore();
        line(c, [wx, wy - 0.07, wx, wy + 0.07], INK, LW * 0.5);
        // brackets, stones, lintel
        for (const x of [0.665, 0.785]) {
          line(c, [ox + x - 0.01, 0.815, ox + x + 0.06, 0.815], INK, LW * 1.6);
          line(c, [ox + x + 0.025, 0.815, ox + x + 0.025, 0.77], INK, LW * 1.2);
          box(c, ox + x, 0.82, 0.05, 0.26, '#a9a79d', 0.012, LW * 0.8);
          line(c, [ox + x + 0.012, 0.9, ox + x + 0.03, 0.93], 'rgba(42,32,25,0.3)', LW * 0.4);
        }
        box(c, ox + 0.645, 1.08, 0.21, 0.06, '#b5b2a6', 0.014, LW * 0.8);
        box(c, ox + 0.715, 1.066, 0.07, 0.014, latched ? '#ffd35a' : COL.navy, 0.003, LW * 0.5);
        dial(c, ox + 1.05, 0.95, 0.085, iCell * (open ? 1000 : 0), 0, 30, 'mA', { ticks: [0, 10, 20, 30], mark: LIGHT.I_PULL * 1000, peak: iPeak * 1000 });
        line(c, [ox + 0.855, 1.1, ox + 0.97, 0.99], 'rgba(42,32,25,0.4)', LW * 0.5);
        // the magnet over the barrier
        box(c, ox + 0.42, 1.56, 0.06, 0.05, '#59636b', 0.006, LW * 0.7);
        {
          const pts = [ox + 0.855, 1.14, ox + 0.6, 1.14, ox + 0.6, 1.585, ox + 0.48, 1.585];
          const on = open && iCell > LIGHT.I_PULL;
          line(c, pts, on || latched ? '#c7703a' : 'rgba(199,112,58,0.6)', LW * (on || latched ? 0.9 : 0.6));
          if (on) {
            // charges on their way from the cell to the magnet
            const ph = (performance.now() * 0.0004) % 0.07;
            for (let d = ph; d < 0.82; d += 0.07) {
              const [x, y] = d < 0.255 ? [ox + 0.855 - d, 1.14] : d < 0.7 ? [ox + 0.6, 1.14 + d - 0.255] : [ox + 0.6 - (d - 0.7), 1.585];
              disc(c, x, y, 0.0065, '#ffe27a', LW * 0.4);
            }
          }
          box(c, ox + 0.42, 1.56, 0.06, 0.05, latched ? '#ffd35a' : '#59636b', 0.006, LW * 0.7);
        }
      },
      front: (c) => {
        if (S.t === 0) shoot(); // while building, the pencil line of the beam follows the mirror
        for (const m of mirrors) drawMirror(c, m);
        if (tr.pts.length >= 4) {
          if (open) {
            line(c, tr.pts, 'rgba(255,214,120,0.3)', LW * 3.5);
            line(c, tr.pts, '#ffcf5a', LW * 1.1);
            line(c, tr.pts, '#fff6dc', LW * 0.35);
            const n = tr.pts.length;
            disc(c, tr.pts[n - 2]!, tr.pts[n - 1]!, 0.012, 'rgba(255,214,120,0.8)', 0);
          } else {
            c.setLineDash([0.012, 0.014]);
            line(c, tr.pts, 'rgba(120,96,60,0.6)', LW * 0.6);
            c.setLineDash([]);
          }
          // where the beam turns on the mirror: the normal, and the two equal angles marked on either side of it
          note[1] = ox + 1.02;
          note[2] = 0.62;
          for (let i = 2; i + 3 < tr.pts.length; i += 2) {
            const bx0 = tr.pts[i]!;
            const by0 = tr.pts[i + 1]!;
            if (!mirrors.some((m) => Math.abs((m[2] - m[0]) * (by0 - m[1]) - (m[3] - m[1]) * (bx0 - m[0])) < 1e-3 * Math.hypot(m[2] - m[0], m[3] - m[1]))) continue;
            const aIn = Math.atan2(tr.pts[i - 1]! - by0, tr.pts[i - 2]! - bx0);
            const aOut = Math.atan2(tr.pts[i + 3]! - by0, tr.pts[i + 2]! - bx0);
            let d = aOut - aIn;
            while (d > Math.PI) d -= 2 * Math.PI;
            while (d < -Math.PI) d += 2 * Math.PI;
            const aN = aIn + d / 2;
            const ink = 'rgba(42,32,25,0.6)';
            c.setLineDash([0.008, 0.008]);
            line(c, [bx0, by0, bx0 + 0.13 * Math.cos(aN), by0 + 0.13 * Math.sin(aN)], ink, LW * 0.5);
            c.setLineDash([]);
            for (const [a0, a1] of [[aIn, aN], [aN, aOut]] as [number, number][]) {
              c.beginPath();
              c.arc(bx0, by0, 0.06, Math.min(a0, a1), Math.max(a0, a1));
              c.strokeStyle = ink;
              c.lineWidth = LW * 0.5;
              c.stroke();
              const am = (a0 + a1) / 2;
              line(c, [bx0 + 0.052 * Math.cos(am), by0 + 0.052 * Math.sin(am), bx0 + 0.068 * Math.cos(am), by0 + 0.068 * Math.sin(am)], ink, LW * 0.5);
            }
            note[1] = bx0 + 0.07;
            note[2] = by0 - 0.1;
            break;
          }
        }
        box(c, bar.x - 0.012, bar.y - 0.012, 0.024, 0.224, '#8a949b', 0.01, LW * 0.8);
      },
    });
  },
});
