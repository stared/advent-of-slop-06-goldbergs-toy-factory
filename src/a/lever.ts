import { Body } from './phys';
import { COL, FLOOR, INK, LW, box, capsule, disc, line, text, type Part, type Sim } from './game';

// ---------------- 2: lever ----------------
export const BASKET_X = 2.08;
export function buildLever(S: Sim, parts: Part[]): void {
  const f = parts.find((p) => p.type === 'fulcrum');
  const px = f?.x ?? 1.2;
  const py = 0.72;
  const xl = 0.75;
  const xr = 1.65;
  const rest = 0.4;
  const ll = px - xl;
  const lr = xr - px;
  const beam = new Body('hinge');
  beam.x = px;
  beam.y = py;
  beam.amin = -Math.asin((py - rest) / lr);
  beam.amax = -0.35; // a stop on the stand
  beam.a = beam.amin;
  const L = xr - xl;
  const d = (xl + xr) / 2 - px;
  beam.m = 0.2;
  beam.I = beam.m * ((L * L) / 12 + d * d);
  beam.cx = d;
  beam.add(-ll, 0, lr, 0, 0.012);
  beam.add(-ll, 0, -ll, 0.07, 0.01);
  beam.add(-ll + 0.14, 0, -ll + 0.14, 0.035, 0.01);
  beam.add(lr, 0, lr, 0.035, 0.01);
  beam.add(lr - 0.085, 0, lr - 0.085, 0.03, 0.01);
  beam.mask = 2;
  beam.e = 0;
  beam.mu = 0.7;
  beam.tag = 'beam';
  beam.draw = (c) => {
    c.save();
    c.translate(px, py);
    c.rotate(beam.a);
    capsule(c, -ll, 0, lr, 0, 0.012, COL.wood);
    for (let k = 1; k < 9; k++) line(c, [-ll + (k * L) / 9, -0.008, -ll + (k * L) / 9, 0.008], 'rgba(42,32,25,0.45)', LW * 0.5);
    capsule(c, -ll, 0, -ll, 0.07, 0.01, COL.wood);
    capsule(c, -ll + 0.14, 0, -ll + 0.14, 0.035, 0.01, COL.wood);
    capsule(c, lr, 0, lr, 0.035, 0.01, COL.wood);
    capsule(c, lr - 0.085, 0, lr - 0.085, 0.03, 0.01, COL.wood);
    c.restore();
  };
  S.world.add(beam);
  // the heavy ball, held by a clamp until the start
  const cx = px + Math.cos(beam.a) * (-ll + 0.07);
  const lead = S.ball(cx, 1.5, 0.035, 2.0, '#6f7780');
  lead.e = 0.05;
  // the light ball that gets launched
  const c0 = Math.cos(beam.a);
  const s0 = Math.sin(beam.a);
  const lx = lr - 0.042;
  const wood = S.ball(px + c0 * lx - s0 * 0.038, py + s0 * lx + c0 * 0.038, 0.025, 0.05, '#e3b877');
  wood.tag = 'ball-wood';
  // basket with the button
  const bx = BASKET_X;
  const byy = 0.95;
  S.plank(bx - 0.1, byy, bx + 0.1, byy, 0.012, COL.woodDark);
  S.plank(bx - 0.1, byy, bx - 0.14, byy + 0.14, 0.012, COL.woodDark);
  S.plank(bx + 0.1, byy, bx + 0.14, byy + 0.14, 0.012, COL.woodDark);
  const claw = S.claw(2.9, 1.2, 'doll');
  S.button(bx, byy, Math.PI / 2, () => claw.release(), [bx, byy - 0.02, bx, byy - 0.1, 2.62, byy - 0.1, 2.62, 1.31, 2.84, 1.31], 0.075);
  S.giftBox(2.9, '#c9703a');
  S.scribbles.push(['F₁ · a = F₂ · b', 1.75, 0.5, 0.04]);
  let top = 0;
  S.ents.push({
    update: () => {
      if (wood.y > top) top = wood.y;
      S.probes['top'] = top;
      if (wood.vy < 0 && wood.y > byy + 0.1 && wood.y < byy + 0.16 && S.probes['landX'] === undefined) S.probes['landX'] = wood.x;
    },
    draw: (c) => {
      // clamp
      const open = S.t > 0 ? 0.03 : 0;
      line(c, [0.62, 1.62, 1.1, 1.62], '#8d979e', LW * 1.6);
      box(c, cx - 0.04, 1.6, 0.08, 0.04, COL.navy, 0.006, LW * 0.7);
      line(c, [cx, 1.6, cx, 1.56], INK, LW * 1.4);
      for (const s of [-1, 1]) line(c, [cx, 1.56, cx + s * (0.045 + open), 1.54, cx + s * (0.04 + open), 1.48], INK, LW * 1.2);
      // ruler under the beam: where the fulcrum can stand
      box(c, 0.9, FLOOR, 0.34, 0.03, COL.steel, 0.004, LW * 0.6);
      for (let k = 0; k <= 6; k++) line(c, [0.92 + k * 0.05, FLOOR + 0.012, 0.92 + k * 0.05, FLOOR + 0.03], INK, LW * 0.4);
      // fulcrum
      c.beginPath();
      c.moveTo(px, py - 0.006);
      c.lineTo(px - 0.09, FLOOR + 0.03);
      c.lineTo(px + 0.09, FLOOR + 0.03);
      c.closePath();
      c.fillStyle = COL.teal;
      c.fill();
      c.lineWidth = LW;
      c.strokeStyle = INK;
      c.lineJoin = 'round';
      c.stroke();
      disc(c, px, py, 0.016, COL.brass);
      
    },
  });
}
