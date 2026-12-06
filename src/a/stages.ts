// the stages between the lift and the lever; each registers itself with the machine, in the order the ball meets them
import { COL, INK, LW, box, disc, line, text, type Part, type Sim } from './game';
import { mkPart } from './levels';
import { addMid } from './machine';
import { G, type Body } from './phys';
import * as fx from './fx';

// ---------------- spring: Hooke's law. A latched spring shoots the ball up to the next shelf ----------------
export const SPRING = {
  X: 0.12, // m the spring is compressed by
  M: 0.2, // kg, the plunger
  TILT: (12 * Math.PI) / 180, // of the barrel, from the vertical
};
addMid({
  name: 'SPRING',
  w: 1.5,
  at: 0.5,
  signY: 0.62,
  gate: (h, ox) => h.x > ox + 0.06 && h.y > 1.1 && h.y < 1.4,
  spawn: [0.1, 1.24],
  parts: () => [mkPart('spr-a', 'spring', 0, 0, 0.6), mkPart('spr-b', 'spring', 0, 0, 1.1), mkPart('spr-c', 'spring', 0, 0, 2)],
  slots: (ox) => [{ id: 'spr', x: ox + 0.47, y: 0.8, a: Math.PI / 2 - SPRING.TILT, accepts: ['spring'] }],
  build: (S: Sim, parts: Part[], ox: number, _hero: Body, _here: boolean) => {
    const ux = Math.sin(SPRING.TILT);
    const uy = Math.cos(SPRING.TILT);
    // the ball comes off the lift's landing and rolls down into the cup
    S.plank(ox + 0.0, 1.22, ox + 0.11, 1.205);
    S.plank(ox + 0.11, 1.205, ox + 0.4, 1.03);
    // landing shelf, and a roof that catches a shot too strong
    S.plank(ox + 0.78, 1.42, ox + 1.5, 1.225);
    S.plank(ox + 0.95, 1.66, ox + 1.46, 1.6, 0.012, COL.woodDark);
    S.plank(ox + 1.46, 1.6, ox + 1.46, 1.78, 0.012, COL.woodDark);
    const REST = 0.3; // the plunger's position with the spring compressed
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
    cup.smax = REST + SPRING.X;
    cup.frozen = true;
    cup.tag = 'plunger';
    const spring = parts.find((p) => p.slot === 'spr');
    const k = spring ? spring.len * 1000 : 0; // N/m
    let armed = -1;
    let fired = false;
    let launched = false;
    S.button(ox + 0.56 + ux * 0.05, 0.92 + uy * 0.05, Math.PI, () => {
      armed = S.t;
    });
    S.scribbles.push(['½ k x² = m g h', ox + 0.86, 1.02, 0.034]);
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
          const x = REST + SPRING.X - cup.s; // how far the spring is still compressed
          if (x <= 0) launched = true;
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
        for (let i = 0; i <= 4; i++) {
          // ruler: 3 cm a tick, 12 cm in all
          const s = REST + (SPRING.X * i) / 4;
          line(c, [...at(s, 0.085), ...at(s, i % 4 === 0 ? 0.115 : 0.1)], INK, LW * 0.5);
        }
        text(c, 'x = 12 cm', at(REST + 0.06, 0.2)[0], at(REST + 0.06, 0.2)[1], 0.026, 'rgba(42,32,25,0.7)');
        if (spring) {
          const z: number[] = [...at(0.03, 0)];
          const top = cup.s - 0.02;
          for (let i = 1; i < 12; i++) z.push(...at(0.03 + ((top - 0.03) * i) / 12, i % 2 ? 0.04 : -0.04));
          z.push(...at(top, 0));
          line(c, z, INK, LW * (1.1 + spring.len * 0.9));
          line(c, z, '#aab4bb', LW * (0.5 + spring.len * 0.7));
        }
        // the height the ball has to gain
        line(c, [ox + 0.7, 0.99, ox + 0.7, 1.42], 'rgba(42,32,25,0.35)', LW * 0.4);
        for (const y of [0.99, 1.42]) line(c, [ox + 0.68, y, ox + 0.72, y], 'rgba(42,32,25,0.5)', LW * 0.5);
        text(c, 'h', ox + 0.66, 1.2, 0.03, 'rgba(42,32,25,0.6)');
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
