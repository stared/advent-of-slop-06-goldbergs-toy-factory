import { COL, FLOOR, INK, LW, box, disc, drawToy, line, onPlank, text, type Ctx, type Part, type Sim } from './game';
import { G } from './phys';
import * as fx from './fx';

// ---------------- water: communicating vessels, Torricelli, Archimedes ----------------
export const RHO_W = 1000; // kg/m^3
export const DEPTH = 0.1; // m, how deep the flat tanks are
export const W1 = 0.4; // reservoir width
export const W2 = 0.2; // float tank width
export const YB2 = FLOOR + 0.02; // float tank bottom
export const A1_0 = W1 * 0.45; // m^2 of water (side view) in the reservoir
export const A2_0 = W2 * 0.1;
export const HOSE = 0.016; // m, bore of the hose
export const CD = 0.7;
export const FW = 0.12; // float width
export const FH = 0.2; // float height
export const TANK_Y: [number, number] = [0.62, 1.12]; // range of the reservoir handle (its bottom + 0.22)

/** surface height in the float tank holding water area A with a float of bottom fb in it */
export function surface(A: number, fb: number): number {
  const free = YB2 + A / W2;
  if (free <= fb) return free;
  const part = (YB2 + (A - FW * fb) / W2) / (1 - FW / W2);
  if (part <= fb + FH) return part;
  return YB2 + (A + FW * FH) / W2;
}

/** hose flow from the reservoir to the tank, m^2/s of side view: Torricelli between the two surfaces */
export function hoseFlow(s1: number, s2: number, a1: number, yb1: number): number {
  // an empty reservoir can only receive, and only when the tank stands above its bottom
  const up = a1 > 1e-6 ? s1 : yb1;
  const d = up - s2;
  if (d > 0 && a1 <= 1e-6) return 0;
  return Math.sign(d) * CD * HOSE * Math.sqrt(2 * G * Math.abs(d));
}

export function drawFloat(c: Ctx, rho: number, w = FW, h = FH): void {
  if (rho > 2000) {
    box(c, -w / 2, 0, w, h, '#6f7a83', 0.006);
    for (const sx of [-1, 1]) for (const sy of [0.15, 0.85]) disc(c, (sx * w) / 3, h * sy, w * 0.045, '#3f474d', 0);
    text(c, 'Fe', 0, h / 2, w * 0.36, '#dfe5e8');
  } else if (rho > 400) {
    box(c, -w / 2, 0, w, h, '#b9814a', 0.006);
    for (const k of [0.25, 0.5, 0.75]) line(c, [-w / 2 + 0.01, h * k, w / 2 - 0.01, h * k + (k - 0.5) * 0.01], 'rgba(60,35,15,0.45)', LW * 0.5);
  } else {
    box(c, -w / 2, 0, w, h, '#e3c79b', 0.012);
    for (let i = 0; i < 9; i++) disc(c, Math.sin(i * 7.3) * w * 0.36, h * (0.12 + 0.76 * ((i * 0.37) % 1)), w * 0.035, 'rgba(120,80,40,0.5)', 0);
  }
}

export function buildWater(S: Sim, parts: Part[]): void {
  const handle = parts.find((p) => p.type === 'coil');
  const yb1 = (handle?.y ?? TANK_Y[0]) - 0.22;
  const X1 = 1.5;
  const X2 = 2.1;
  const FX = X2 + W2 / 2;
  const Y_BTN = 1.103;
  const fl = parts.find((p) => p.type === 'float' && p.slot === 'tank');
  const rho = fl?.len ?? 0;

  // the ball's way down to the valve button
  const sh: [number, number, number, number] = [0.15, 1.5, 0.55, 1.46];
  S.plank(...sh);
  S.plank(0.15, 1.5, 0.15, 1.58);
  const [bx, by] = onPlank(...sh, 0.2, 0.03);
  S.ball(bx, by);
  S.plank(1.05, 1.18, 0.55, 1.06, 0.012, COL.woodDark);
  S.plank(1.05, 1.18, 1.05, 1.26, 0.012, COL.woodDark);
  S.plank(0.3, 0.8, 0.95, 0.66, 0.012, COL.woodDark);
  S.plank(0.3, 0.8, 0.3, 0.88, 0.012, COL.woodDark);
  S.plank(1.3, FLOOR, 1.3, FLOOR + 0.1, 0.014, COL.navy);

  let open = false;
  let a1 = A1_0;
  let a2 = A2_0;
  let q = 0;
  S.button(1.286, FLOOR + 0.05, Math.PI, () => {
    open = true;
    S.probes['open'] = S.t;
    if (!S.quiet) fx.whoosh(0.5, 0.25, 300, 900);
  }, [1.31, FLOOR + 0.05, 1.4, FLOOR + 0.05, 1.4, FLOOR - 0.03, 1.98, FLOOR - 0.03, 1.98, YB2 + 0.02]);

  // the float: a slider on the tank's axis, carried by the water
  const m = rho * FW * FH * DEPTH;
  const f = rho ? S.slider(FX, 0, 0, 1, YB2, m) : null;
  if (f) {
    f.add(-0.01, FH / 2, 0.01, FH / 2, FH / 2 - 0.045);
    f.add(-0.01, FH - 0.05, 0.01, FH - 0.05, 0.05);
    f.mask = 0;
    f.tag = 'float';
    f.smin = YB2;
    f.smax = Y_BTN - 0.03 - FH;
    f.s = Math.max(YB2, surface(A2_0, 9) - (Math.min(rho, RHO_W) / RHO_W) * FH);
    // let it settle where it floats before the run starts
    for (let i = 0; i < 40; i++) {
      const s2 = surface(a2, f.s);
      f.s = rho >= RHO_W ? YB2 : Math.max(YB2, s2 - (rho / RHO_W) * FH);
    }
  }
  const claw = S.claw(2.9, 1.2, 'fish');
  S.button(FX, Y_BTN, -Math.PI / 2, () => claw.release(), [FX, Y_BTN + 0.012, FX, 1.31, 2.84, 1.31]);
  S.giftBox(2.9, '#2f8f9d');
  S.scribbles.push(['v = √(2 g h)', 1.36, 1.6, 0.04], ['F = ρ g V', 2.42, 0.95, 0.036]);
  const s1of = (): number => yb1 + a1 / W1;
  S.probes['level'] = surface(a2, f ? f.s : 9);

  let wave = 0;
  S.ents.push({
    update: (dt) => {
      const fb = f ? f.s : 9;
      const s2 = surface(a2, fb);
      q = open ? hoseFlow(s1of(), s2, a1, yb1) : 0;
      if (q < 0 && a2 <= 0) q = 0;
      // never step past the moment the two surfaces meet
      const gap = Math.abs((a1 > 1e-6 ? s1of() : yb1) - s2) / (1 / W1 + 1 / (W2 - (f ? FW : 0)));
      const moved = Math.max(-a2, Math.min(a1, Math.sign(q) * Math.min(Math.abs(q * dt), gap)));
      if (open && S.probes['settled'] === undefined && Math.abs(q) < 1e-4) S.probes['settled'] = S.t;
      a1 -= moved;
      a2 += moved;
      if (Math.abs(q) > 2e-4) S.keepAlive();
      wave += Math.abs(q) * dt * 60;
      if (f) {
        // Archimedes: the weight of the displaced water, plus the water's drag
        const draft = Math.max(0, Math.min(FH, s2 - f.s));
        f.force += RHO_W * G * FW * draft * DEPTH - (draft > 0 ? 6 * f.sv + 40 * f.sv * Math.abs(f.sv) : 0);
        S.probes['top'] = Math.max(S.probes['top'] ?? 0, f.s + FH);
        S.probes['draft'] = draft;
      }
      S.probes['level'] = s2;
      S.probes['a1'] = a1;
      S.probes['s1'] = s1of();
      if (!S.quiet) {
        fx.setHum(90 + Math.abs(q) * 2500, Math.min(0.03, Math.abs(q) * 1.2));
        if (Math.abs(q) > 0.003 && Math.random() < 0.3) fx.spawn('dot', X2 + 0.03, YB2 + 0.03, 1, 0.12, 'rgba(255,255,255,0.8)', 0.006, 0.5, 0.6, 0.15);
      }
    },
    draw: (c) => {
      // rack the reservoir slides on
      line(c, [X1 - 0.05, FLOOR, X1 - 0.05, 1.7], '#8a949b', LW * 1.8);
      line(c, [X1 + W1 + 0.05, FLOOR, X1 + W1 + 0.05, 1.7], '#8a949b', LW * 1.8);
      for (let y = TANK_Y[0] - 0.22; y <= TANK_Y[1] - 0.2; y += 0.1) line(c, [X1 - 0.07, y, X1 - 0.03, y], INK, LW * 0.5);
      // hose
      const hose = (col: string, lw: number): void => {
        c.beginPath();
        c.moveTo(X1 + W1 / 2, yb1);
        c.bezierCurveTo(X1 + W1 / 2, yb1 - 0.1, 1.98, YB2 + 0.06 + (yb1 - YB2) * 0.5, 1.98, YB2 + 0.06);
        c.lineTo(1.98, YB2 + 0.03);
        c.lineTo(X2, YB2 + 0.03);
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.lineCap = 'round';
        c.stroke();
      };
      hose(INK, LW * 3.2);
      hose(open ? '#5aa9c9' : '#7d8a92', LW * 2);
      // water
      const water = (x: number, w: number, yb: number, top: number): void => {
        if (top <= yb + 1e-4) return;
        c.beginPath();
        c.moveTo(x, yb);
        c.lineTo(x + w, yb);
        const amp = Math.min(0.006, Math.abs(q) * 0.25);
        for (let i = 10; i >= 0; i--) c.lineTo(x + (w * i) / 10, top + amp * Math.sin(wave + i * 1.3));
        c.closePath();
        c.fillStyle = 'rgba(70,160,205,0.75)';
        c.fill();
      };
      // a bath duck rides the reservoir down
      c.save();
      c.translate(X1 + 0.1, s1of() + 0.018 + Math.min(0.006, Math.abs(q) * 0.25) * Math.sin(wave + 1.3));
      c.rotate(0.12 * Math.sin(wave * 0.7) * Math.min(1, Math.abs(q) * 40));
      drawToy(c, 'duck', 0.028);
      c.restore();
      water(X1, W1, yb1, s1of());
      water(X2, W2, YB2, surface(a2, f ? f.s : 9));
    },
    front: (c) => {
      // float, drawn through the glass
      if (f) {
        c.save();
        c.translate(FX, f.s);
        drawFloat(c, rho);
        c.restore();
        const s2 = surface(a2, f.s);
        if (s2 > f.s) {
          c.fillStyle = 'rgba(70,160,205,0.35)';
          c.fillRect(FX - FW / 2, f.s, FW, Math.min(FH, s2 - f.s));
        }
      }
      if (S.t === 0) {
        // while building: the reservoir slides up and down its rack
        const k = 0.75 + 0.25 * Math.sin(performance.now() / 200);
        c.globalAlpha = k;
        for (const sg of [-1, 1]) {
          if ((sg < 0 && yb1 <= TANK_Y[0] - 0.21) || (sg > 0 && yb1 >= TANK_Y[1] - 0.23)) continue;
          c.beginPath();
          c.moveTo(X1 - 0.12, yb1 + 0.25 + sg * 0.1);
          c.lineTo(X1 - 0.15, yb1 + 0.25 + sg * 0.05);
          c.lineTo(X1 - 0.09, yb1 + 0.25 + sg * 0.05);
          c.closePath();
          c.fillStyle = COL.red;
          c.fill();
          c.lineWidth = LW * 0.6;
          c.strokeStyle = INK;
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      // glass walls
      const glass = (x: number, w: number, yb: number, h: number): void => {
        line(c, [x, yb + h, x, yb, x + w, yb, x + w, yb + h], INK, LW * 2.2);
        line(c, [x, yb + h, x, yb, x + w, yb, x + w, yb + h], '#d7edf3', LW * 1.1);
      };
      glass(X1, W1, yb1, 0.5);
      glass(X2, W2, YB2, 0.8);
      // level marks on the float tank
      for (let y = YB2 + 0.1; y < YB2 + 0.8; y += 0.1) line(c, [X2 + W2, y, X2 + W2 + 0.025, y], INK, LW * 0.5);
      // valve
      box(c, 1.955, YB2 + 0.005, 0.05, 0.05, COL.brass, 0.008, LW * 0.7);
      c.save();
      c.translate(1.98, YB2 + 0.03);
      c.rotate(open ? Math.PI / 2 : 0);
      line(c, [-0.03, 0, 0.03, 0], COL.red, LW * 1.6);
      c.restore();
      // bracket of the button over the tank
      line(c, [FX - 0.05, Y_BTN + 0.012, FX + 0.05, Y_BTN + 0.012], INK, LW * 1.4);
    },
  });
}
