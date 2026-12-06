import { COL, FLOOR, INK, LW, box, dial, disc, line, onPlank, type Part, type Sim } from './game';
import { G } from './phys';
import * as fx from './fx';

// ---------------- hot air ----------------
export const RHO0 = 1.204; // kg/m^3, air at 293 K
export const T_PAPER = 506; // K, paper catches fire (451 °F)
export const VALVE: [number, number] = [2.02, 2.42];

export function buildBalloon(S: Sim, parts: Part[]): void {
  const valve = parts.find((p) => p.type === 'fulcrum');
  const k01 = ((valve?.x ?? VALVE[0]) - VALVE[0]) / (VALVE[1] - VALVE[0]);
  const POWER = 980 + 3780 * k01; // W
  const R = 0.2;
  const VOL = (4 / 3) * Math.PI * R * R * R;
  const M = 0.01437; // kg: paper, basket, burner; floats once the air inside passes 455 K
  const T_LIFT = 293 / (1 - M / (RHO0 * VOL));
  const LOSS = 14; // W/K through the paper
  const CP = 1005;
  const BX = 1.5;
  const PAD = 0.44;

  // ball, planks, igniter button
  const sh: [number, number, number, number] = [0.15, 1.5, 0.6, 1.45];
  S.plank(...sh);
  S.plank(0.15, 1.5, 0.15, 1.58);
  const [bx, by] = onPlank(...sh, 0.2, 0.03);
  S.ball(bx, by);
  S.plank(0.5, 1.0, 1.02, 0.56, 0.012, COL.woodDark);
  S.plank(1.3, FLOOR, 1.3, FLOOR + 0.1, 0.014, COL.navy);

  const b = S.slider(BX, 0, 0, 1, PAD, M + RHO0 * VOL);
  b.add(0, 0.42, 0, 0.42, R);
  b.add(-0.05, 0.03, 0.05, 0.03, 0.03);
  b.mask = 0;
  b.smin = PAD;
  b.smax = 1.085;
  b.tag = 'balloon';
  let T = 293;
  let Tpeak = 293;
  let lit = false;
  let burning = 0; // the envelope is on fire
  S.probes['Tmax'] = T;
  S.probes['power'] = POWER;
  S.probes['Tlift'] = T_LIFT;

  S.button(1.286, FLOOR + 0.05, Math.PI, () => {
    lit = true;
    S.probes['lit'] = S.t;
    if (!S.quiet) fx.whoosh(0.4, 0.3, 500, 2500);
  }, [1.31, FLOOR + 0.05, 1.42, FLOOR + 0.05, 1.42, PAD - 0.02]);
  const claw = S.claw(2.9, 1.2, 'cat');
  S.button(BX, 1.74, -Math.PI / 2, () => claw.release(), [BX, 1.752, 2.2, 1.752, 2.2, 1.55, 2.62, 1.55, 2.62, 1.31, 2.84, 1.31]);
  S.giftBox(2.9, '#d98a2b');
  S.scribbles.push(['ρ = p M / R T', 0.62, 1.66, 0.04], ['451 °F', 1.1, 1.17, 0.032]);

  S.ents.push({
    update: (dt) => {
      if (lit && burning === 0) {
        // burner heats the air inside, the paper loses heat to the room
        const rhoIn = (RHO0 * 293) / T;
        const dT = (POWER - LOSS * (T - 293)) / (rhoIn * VOL * CP);
        if (dT > 1.5) S.keepAlive();
        T += dT * dt;
        if (T >= T_PAPER) {
          burning = 0.001;
          S.probes['burnt'] = S.t;
          if (!S.quiet) {
            fx.whoosh(0.8, 0.5, 300, 2000);
            fx.addShake(0.01);
          }
        }
      }
      if (burning > 0) {
        burning = Math.min(1, burning + dt * 1.5);
        T += (293 - T) * dt * 2;
        if (!S.quiet && burning < 1 && Math.random() < 0.6) fx.spawn('spark', BX + (Math.random() - 0.5) * 0.3, b.s + 0.42 + (Math.random() - 0.5) * 0.3, 1, 0.5, Math.random() < 0.5 ? '#ff7a2a' : '#ffd35a', 0.012, 0.5, 1.5, 0.4);
      }
      Tpeak = Math.max(Tpeak, T);
      S.probes['Tmax'] = Tpeak;
      S.probes['T'] = T;
      const vol = VOL * (1 - burning);
      const rhoIn = (RHO0 * 293) / T;
      b.m = M + rhoIn * vol;
      // Archimedes: the displaced room air carries the balloon; drag from the air
      b.force += RHO0 * vol * G - 0.5 * RHO0 * 1.0 * Math.PI * R * R * b.sv * Math.abs(b.sv);
      S.probes['height'] = Math.max(S.probes['height'] ?? 0, b.s - PAD);
      if (!S.quiet && lit && burning === 0) fx.setHum(70 + POWER / 70, 0.03);
    },
    draw: (c) => {
      // launch pad and gas line
      box(c, BX - 0.12, FLOOR, 0.24, PAD - FLOOR - 0.03, COL.navy, 0.006);
      line(c, [2.12, 0.62, 2.12, FLOOR + 0.03, BX + 0.12, FLOOR + 0.03], '#59636b', LW * 1.6);
      // regulator with its slide
      box(c, VALVE[0] - 0.1, 0.62, VALVE[1] - VALVE[0] + 0.2, 0.2, '#59636b', 0.016);
      box(c, VALVE[0] - 0.03, 0.705, VALVE[1] - VALVE[0] + 0.06, 0.03, '#2f363b', 0.012, LW * 0.6);
      for (const [fxp, sc] of [
        [VALVE[0] - 0.05, 0.6],
        [VALVE[1] + 0.05, 1.3],
      ] as [number, number][]) {
        c.beginPath();
        c.moveTo(fxp - 0.014 * sc, 0.765);
        c.quadraticCurveTo(fxp - 0.02 * sc, 0.765 + 0.03 * sc, fxp, 0.765 + 0.05 * sc);
        c.quadraticCurveTo(fxp + 0.02 * sc, 0.765 + 0.03 * sc, fxp + 0.014 * sc, 0.765);
        c.fillStyle = '#ff9a2a';
        c.fill();
      }
      const vx = valve?.x ?? VALVE[0];
      box(c, vx - 0.03, 0.675, 0.06, 0.09, COL.red, 0.012);
      line(c, [vx, 0.69, vx, 0.75], '#fbe9d8', LW * 0.8);
      dial(c, 0.95, 1.25, 0.13, T, 250, 600, 'K', { red: T_PAPER, peak: Tpeak, ticks: [300, 400, 500, 600], mark: T_LIFT });
    },
    front: (c) => {
      const y = b.s;
      const cy = y + 0.42;
      const k = 1 - burning;
      // ropes and basket
      line(c, [BX - 0.05, y + 0.06, BX - R * 0.62 * k, cy - R * 0.78 * k], INK, LW * 0.5);
      line(c, [BX + 0.05, y + 0.06, BX + R * 0.62 * k, cy - R * 0.78 * k], INK, LW * 0.5);
      if (lit && burning === 0) {
        const f = (0.03 + 0.05 * (POWER / 4760)) * (0.8 + Math.random() * 0.4);
        c.beginPath();
        c.moveTo(BX - 0.016, y + 0.07);
        c.quadraticCurveTo(BX - 0.03, y + 0.07 + f, BX, y + 0.07 + f * 2);
        c.quadraticCurveTo(BX + 0.03, y + 0.07 + f, BX + 0.016, y + 0.07);
        c.fillStyle = '#ffb02a';
        c.fill();
        disc(c, BX, y + 0.085, 0.01, '#7fc4e8', 0);
      }
      box(c, BX - 0.06, y, 0.12, 0.06, COL.wood, 0.01);
      line(c, [BX - 0.06, y + 0.03, BX + 0.06, y + 0.03], 'rgba(42,32,25,0.4)', LW * 0.5);
      if (k > 0.02) {
        // envelope: warmer air glows through the paper
        const heat = Math.max(0, Math.min(1, (T - 293) / 220));
        c.save();
        c.translate(BX, cy);
        c.scale(k, k);
        c.beginPath();
        c.arc(0, 0, R, -0.9, Math.PI + 0.9);
        c.lineTo(-0.05, -R * 1.25);
        c.lineTo(0.05, -R * 1.25);
        c.closePath();
        c.fillStyle = `rgb(${Math.round(227 + 28 * heat)},${Math.round(120 + 70 * heat)},${Math.round(70 + 30 * heat)})`;
        c.fill();
        c.lineWidth = LW;
        c.strokeStyle = INK;
        c.stroke();
        c.clip();
        c.fillStyle = 'rgba(251,246,230,0.75)';
        c.fillRect(-R, -0.03, 2 * R, 0.06);
        c.fillStyle = 'rgba(39,66,95,0.6)';
        c.fillRect(-R, 0.03, 2 * R, 0.02);
        c.fillRect(-R, -0.05, 2 * R, 0.02);
        c.restore();
      }
    },
  });
}
