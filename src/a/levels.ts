import { COL, FLOOR, INK, LW, STYLE, Sim, box, candy, capsule, disc, line, onPlank, text, type Ctx, type Part, type PartType, type Slot } from './game';
import { buildFire } from './fire';
import { buildCurrent, buildInduction } from './electric';
import { buildGrand } from './grand';
import { buildLever } from './lever';
import { VALVE, buildBalloon } from './balloon';
import { buildLight, drawMirror } from './optics';
import { FH, FW, TANK_Y, buildWater, drawFloat } from './water';
import { buildMachine, machineParts, machineSlots, machineWidth } from './machine';

export interface LevelDef {
  name: string;
  toy: string;
  parts: () => Part[];
  slots: Slot[];
  build(S: Sim, parts: Part[]): void;
  coilRange?: [number, number];
  /** in the long machine: where the cable from the stage before ends, when it is not at the first ball */
  latch?: [number, number];
  /** metres of wall, when it is wider than one screen */
  width?: number;
}

/** a plate's `len` is its mass in kg when it is not the default part length */
export function plateMass(len: number): number {
  return len === 0.55 ? 0.75 : len;
}
export function plateLabel(len: number): string {
  const m = plateMass(len);
  return (m === 0.25 ? '¼' : m === 0.5 ? '½' : m === 0.75 ? '¾' : String(m)) + ' kg';
}
export function mkPart(id: string, type: PartType, hx: number, hy: number, len = 0.55): Part {
  return { id, type, x: hx, y: hy, a: 0, hx, hy, ha: 0, slot: null, len };
}

export function rampEnds(p: Part): [number, number, number, number] {
  const dx = (Math.cos(p.a) * p.len) / 2;
  const dy = (Math.sin(p.a) * p.len) / 2;
  return [p.x - dx, p.y - dy, p.x + dx, p.y + dy];
}

/** icon of a part, centred on the origin */
export function drawPart(c: Ctx, type: PartType, len = 0.55, glow = 0): void {
  if (type === 'ramp') {
    if (STYLE.candy) candy(c, -len / 2, 0, len / 2, 0, 0.012);
    else capsule(c, -len / 2, 0, len / 2, 0, 0.012, COL.mustard);
    disc(c, -len / 2, 0, 0.004, INK, 0);
    disc(c, len / 2, 0, 0.004, INK, 0);
  } else if (type === 'tramp') {
    line(c, [-len / 2 + 0.02, -0.012, -len / 2 + 0.02, -0.04], INK, LW * 0.8);
    line(c, [len / 2 - 0.02, -0.012, len / 2 - 0.02, -0.04], INK, LW * 0.8);
    capsule(c, -len / 2, 0, len / 2, 0, 0.012, '#e0607e');
    for (let k = -2; k <= 2; k++) line(c, [k * len * 0.16 - 0.012, -0.006, k * len * 0.16 + 0.012, 0.006], 'rgba(255,255,255,0.7)', LW * 0.6);
  } else if (type === 'float') {
    c.translate(0, -FH * 0.3);
    drawFloat(c, len, FW * 0.6, FH * 0.6);
  } else if (type === 'mirror') {
    drawMirror(c, [-len / 2, 0, len / 2, 0]);
  } else if (type === 'ball') {
    disc(c, 0, 0, 0.03, COL.steel);
    disc(c, -0.01, 0.01, 0.008, 'rgba(255,255,255,0.7)', 0);
  } else if (type === 'dominoes') {
    capsule(c, -0.17, 0, 0.17, 0, 0.012, COL.woodDark);
    const cols = [COL.red, COL.teal, COL.mustard, COL.navy, COL.red];
    for (let k = 0; k < 5; k++) box(c, -0.13 + k * 0.06, 0.012, 0.02, 0.1, cols[k]!, 0.005, LW * 0.7);
  } else if (type === 'pend') {
    line(c, [0, 0, -0.07, -0.12], INK, LW * 0.7);
    disc(c, 0, 0, 0.012, COL.brass, LW * 0.6);
    disc(c, -0.07, -0.12, 0.035, COL.teal);
  } else if (type === 'strip' || type === 'stripR') {
    // bimetal: brass (yellow) riveted to steel (grey); 'strip' has the brass on top
    const top = type === 'strip' ? COL.mustard : '#8d979e';
    const bot = type === 'strip' ? '#8d979e' : COL.mustard;
    box(c, -0.065, 0, 0.13, 0.012, top, 0.002, LW * 0.5);
    box(c, -0.065, -0.012, 0.13, 0.012, bot, 0.002, LW * 0.5);
    disc(c, -0.055, 0, 0.005, INK, 0);
  } else if (type === 'ecap') {
    // an electrolytic capacitor; `len` is its capacitance in µF, and the can is as big as that
    const h = 0.03 + 0.012 * Math.log10(len);
    const w = 0.012 + 0.008 * Math.log10(len);
    line(c, [-w * 0.5, h, -w * 0.5, h + 0.02], '#59636b', LW * 0.8);
    line(c, [w * 0.5, h, w * 0.5, h + 0.02], '#59636b', LW * 0.8);
    box(c, -w, -h, 2 * w, 2 * h, COL.navy, 0.006, LW * 0.8);
    box(c, -w, h - 0.012, 2 * w, 0.012, '#aab3b8', 0.003, LW * 0.5);
    text(c, String(len), 0, 0.004, 0.02, '#e9e2cf');
    text(c, 'µF', 0, -0.018, 0.016, '#e9e2cf');
  } else if (type === 'horn') {
    // a catching horn: an open mouth on top, a pipe that leads away to the right
    line(c, [-0.06, 0.05, -0.06, -0.04, 0.09, -0.07], INK, LW * 3);
    line(c, [-0.06, 0.05, -0.06, -0.04, 0.09, -0.07], COL.red, LW * 1.8);
    line(c, [0.03, 0.05, 0.03, 0.03, 0.09, 0.015], INK, LW * 3);
    line(c, [0.03, 0.05, 0.03, 0.03, 0.09, 0.015], COL.red, LW * 1.8);
    disc(c, -0.06, 0.05, 0.01, '#fbf6ee', LW * 0.6);
    disc(c, 0.03, 0.05, 0.01, '#fbf6ee', LW * 0.6);
  } else if (type === 'bob') {
    // a glass bauble on a string; `len` is the string's length in m (below zero: the bauble alone, hanging from the origin)
    const col = Math.abs(len) > 0.4 ? COL.teal : Math.abs(len) > 0.2 ? '#c44a3a' : COL.mustard;
    const y = len < 0 ? 0 : 0.012;
    if (len >= 0) line(c, [0, y + 0.03, 0, y + 0.06], '#5a4630', LW * 0.7);
    box(c, -0.008, y + 0.022, 0.016, 0.012, COL.brass, 0.002, LW * 0.5);
    disc(c, 0, y, 0.026, col, LW * 0.8);
    disc(c, -0.009, y + 0.009, 0.006, 'rgba(255,255,255,0.6)', 0);
    if (len >= 0) text(c, Math.round(len * 100) + ' cm', 0, y - 0.045, 0.022, INK);
  } else if (type === 'gears') {
    // a pair of gears, 48 teeth together; `len` is how many turns the second makes for one of the first
    const n1 = Math.round((48 * len) / (1 + len));
    const r1 = n1 * 0.0011;
    const r2 = (48 - n1) * 0.0011;
    disc(c, -r2, 0.01, r1, COL.brass, LW * 0.8);
    disc(c, -r2, 0.01, 0.005, INK, 0);
    disc(c, r1, 0.01, r2, '#aab3b8', LW * 0.8);
    disc(c, r1, 0.01, 0.005, INK, 0);
    text(c, n1 + ' : ' + (48 - n1), 0, -0.05, 0.022, INK);
  } else if (type === 'gram') {
    // a small slotted weight; `len` is its mass in grams
    const r = 0.014 + 0.0016 * Math.sqrt(Math.abs(len)); // below zero: no label
    box(c, -r, -0.02, 2 * r, 0.036, COL.brass, 0.004, LW * 0.7);
    c.beginPath();
    c.arc(0, 0.024, 0.008, 0, 7);
    c.strokeStyle = INK;
    c.lineWidth = LW * 0.6;
    c.stroke();
    if (len > 0) text(c, len + ' g', 0, -0.04, 0.02, INK);
  } else if (type === 'piston') {
    // a glass cylinder with its piston; `len` is the area of the bore in cm² (drawn by its diameter)
    const hw = 0.03 * Math.sqrt(len / 5);
    c.fillStyle = 'rgba(96,156,204,0.35)';
    c.fillRect(-hw, -0.03, 2 * hw, 0.03);
    line(c, [-hw, 0.04, -hw, -0.03], 'rgba(42,32,25,0.75)', LW * 0.8);
    line(c, [hw, 0.04, hw, -0.03], 'rgba(42,32,25,0.75)', LW * 0.8);
    box(c, -hw + 0.002, 0, 2 * hw - 0.004, 0.012, '#59636b', 0.002, LW * 0.5);
    line(c, [0, 0.012, 0, 0.03], '#59636b', LW * 1.2);
    line(c, [-Math.min(hw, 0.016), 0.03, Math.min(hw, 0.016), 0.03], '#59636b', LW * 1.4);
    text(c, len + ' cm²', 0, -0.05, 0.02, INK);
  } else if (type === 'sand') {
    // the surface of the sand in a bucket
    line(c, [-0.045, 0, 0.045, 0], '#8a6a3a', LW * 1.2);
  } else if (type === 'level') {
    // the surface of the water in a tank
    line(c, [-0.04, 0, 0.04, 0], 'rgba(40,110,160,0.9)', LW * 1.2);
  } else if (type === 'reed') {
    // a reed switch in its glass: two leaves that a magnet brings together
    box(c, -0.022, -0.012, 0.045, 0.024, '#cfd6da', 0.004, LW * 0.6);
    line(c, [-0.016, 0, 0.016, 0.007], INK, LW * 0.5);
  } else if (type === 'hammer') {
    // the drop hammer; `len` is its mass in kg
    box(c, -0.085, -0.03, 0.17, 0.06, COL.red, 0.008);
    text(c, len + ' kg', 0, -0.001, 0.03, '#fbe9d8');
  } else if (type === 'contact') {
    // a spring contact: two brass leaves, a red cap on the one that is pressed
    box(c, -0.027, -0.02, 0.055, 0.008, COL.brass, 0.002, LW * 0.5);
    box(c, -0.027, 0.012, 0.055, 0.008, COL.brass, 0.002, LW * 0.5);
    box(c, -0.019, 0.02, 0.02, 0.012, COL.red, 0.004, LW * 0.5);
  } else if (type === 'belt') {
    // a flat belt, seen edge on
    box(c, -0.008, -0.06, 0.016, 0.12, '#5a4630', 0.004, LW * 0.6);
  } else if (type === 'wiper') {
    // the sliding contact of a wound resistor: a brass shoe under a knob
    box(c, -0.012, -0.012, 0.024, 0.03, COL.brass, 0.004, LW * 0.7);
    line(c, [0, 0.018, 0, 0.04], INK, LW * 1.1);
    disc(c, 0, 0.048, 0.014, COL.navy, LW * 0.7);
  } else if (type === 'screw') {
    // a clamp that slides on a rail and is the seat of a spring
    box(c, -0.02, -0.012, 0.04, 0.024, '#8a949b', 0.004, LW * 0.7);
    disc(c, 0, 0, 0.007, COL.brass, LW * 0.5);
  } else if (type === 'wedge') {
    // the fulcrum of the lever: a block with a knife edge
    c.beginPath();
    c.moveTo(0, 0.03);
    c.lineTo(0.045, -0.04);
    c.lineTo(-0.045, -0.04);
    c.closePath();
    c.fillStyle = COL.navy;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = LW * 0.8;
    c.stroke();
    disc(c, 0, 0.03, 0.008, COL.brass, LW * 0.5);
  } else if (type === 'res') {
    // a wire-wound resistor on a ceramic stick; `len` is its resistance in ohm
    line(c, [-0.1, 0, 0.1, 0], COL.copper, LW * 1.2);
    box(c, -0.06, -0.016, 0.12, 0.032, '#e9e2cf', 0.01, LW * 0.7);
    for (let k = 0; k < 6; k++) line(c, [-0.045 + k * 0.018, -0.016, -0.036 + k * 0.018, 0.016], '#59636b', LW * 0.6);
    disc(c, -0.085, 0, 0.006, INK, 0);
    disc(c, 0.085, 0, 0.006, INK, 0);
    box(c, -0.04, -0.056, 0.08, 0.028, COL.paper, 0.004, LW * 0.4);
    text(c, len + ' Ω', 0, -0.042, 0.02, INK);
  } else if (type === 'weight') {
    // a brass weight with a hook; `len` is its mass in kg
    const r = 0.03 + 0.012 * Math.sqrt(len);
    c.beginPath();
    c.moveTo(-r * 0.75, r);
    c.lineTo(r * 0.75, r);
    c.lineTo(r, -r);
    c.lineTo(-r, -r);
    c.closePath();
    c.fillStyle = COL.brass;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = LW * 0.8;
    c.stroke();
    c.beginPath();
    c.arc(0, r + 0.012, 0.012, 0, 7);
    c.stroke();
    text(c, (len === 1.5 ? '1½' : String(len)) + ' kg', 0, -0.004, 0.024, '#4a3613');
  } else if (type === 'spring') {
    // a coil spring; `len` is its stiffness in kN/m, and the wire is drawn as thick as it is stiff
    const z: number[] = [-0.055, 0];
    for (let k = 0; k < 8; k++) z.push(-0.045 + k * 0.0128, k % 2 ? -0.022 : 0.022);
    z.push(0.055, 0);
    line(c, z, INK, LW * (1.1 + len * 0.9));
    line(c, z, '#aab4bb', LW * (0.5 + len * 0.7));
    box(c, -0.05, -0.058, 0.1, 0.03, COL.paper, 0.004, LW * 0.4);
    text(c, Math.round(len * 1000) + ' N/m', 0, -0.043, 0.02, INK);
  } else if (type === 'plate') {
    box(c, -0.085, -0.02, 0.17, 0.04, '#59636b', 0.006);
    text(c, plateLabel(len), 0, 0, 0.026, '#e9e2cf');
  } else if (type === 'bar') {
    box(c, -0.1, -0.012, 0.2, 0.024, COL.copper, 0.004);
    disc(c, -0.085, 0, 0.006, INK, 0);
    disc(c, 0.085, 0, 0.006, INK, 0);
  } else if (type === 'cap') {
    line(c, [-0.1, 0, -0.05, 0], COL.copper, LW * 1.4);
    line(c, [0.05, 0, 0.1, 0], COL.copper, LW * 1.4);
    box(c, -0.055, -0.04, 0.11, 0.08, COL.navy, 0.012);
    box(c, -0.055, -0.04, 0.022, 0.08, '#c9d3da', 0.006, LW * 0.6);
    text(c, '0.1 F', 0.012, 0, 0.026, '#e9e2cf');
  } else if (type === 'bulb') {
    line(c, [-0.1, 0, -0.03, 0], COL.copper, LW * 1.4);
    line(c, [0.03, 0, 0.1, 0], COL.copper, LW * 1.4);
    box(c, -0.03, -0.022, 0.06, 0.035, COL.brass, 0.004);
    if (glow > 0.01) {
      const g = c.createRadialGradient(0, 0.05, 0.005, 0, 0.05, 0.16);
      g.addColorStop(0, `rgba(255,214,120,${0.8 * glow})`);
      g.addColorStop(1, 'rgba(255,214,120,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0.05, 0.16, 0, 7);
      c.fill();
    }
    const k = Math.min(1, glow);
    disc(c, 0, 0.055, 0.048, `rgb(${Math.round(233 + 22 * k)},${Math.round(236 - 10 * k)},${Math.round(226 - 90 * k)})`);
    line(c, [-0.016, 0.013, -0.012, 0.055, -0.004, 0.045, 0.004, 0.055, 0.012, 0.045, 0.016, 0.013], glow > 0.02 ? `rgb(255,${Math.round(120 + 135 * k)},${Math.round(40 + 160 * k)})` : '#6b5a48', LW * 0.6);
  } else {
    // coil
    box(c, -0.07, -0.05, 0.14, 0.1, 'rgba(199,112,58,0.9)', 0.01);
    for (let i = -4; i <= 4; i++) line(c, [-0.07, i * 0.011, 0.07, i * 0.011 + 0.006], '#8a4720', LW * 0.5);
  }
}

// ---------------- 1: gravity ----------------
const gravity: LevelDef = {
  name: 'GRAVITY',
  toy: 'bear',
  parts: () => [mkPart('ramp', 'ramp', 0.95, 0.15)],
  slots: [],
  build(S, parts) {
    const sh: [number, number, number, number] = [0.15, 1.5, 0.62, 1.45];
    S.plank(...sh);
    S.plank(0.15, 1.5, 0.15, 1.58);
    const [bx, by] = onPlank(...sh, 0.18, 0.03);
    S.ball(bx, by);
    S.plank(1.3, 0.85, 2.47, 0.85, 0.012, COL.woodDark);
    S.plank(1.3, 0.85, 1.3, 0.93, 0.012, COL.woodDark);
    for (const p of parts) {
      if (p.type === 'ramp' && p.slot) {
        const e = rampEnds(p);
        S.plank(e[0], e[1], e[2], e[3], 0.012, COL.mustard);
      }
    }
    const top = 0.862;
    const colors = [COL.red, COL.teal, COL.mustard, COL.navy];
    for (let i = 0; i < 8; i++) S.domino(1.7 + i * 0.085, top, 0.16, 0.028, 0.1, colors[i % 4]);
    const claw = S.claw(2.9, 1.2, 'bear');
    // the last domino shoves a small ball off the edge; it runs back along the lower plank to the button
    const [b2x, b2y] = onPlank(1.3, 0.85, 2.47, 0.85, 0.9, 0.045);
    S.ball(b2x, b2y, 0.045, 0.1, COL.mustard);
    S.plank(2.6, 0.62, 2.6, 0.84, 0.012, COL.woodDark);
    S.plank(2.6, 0.62, 1.55, 0.5, 0.012, COL.woodDark);
    S.plank(1.1, FLOOR, 1.1, FLOOR + 0.1, 0.014, COL.navy);
    S.button(1.114, FLOOR + 0.045, 0, () => claw.release(), [1.1, FLOOR + 0.04, 1.02, FLOOR + 0.04, 1.02, FLOOR - 0.03, 2.62, FLOOR - 0.03, 2.62, 1.31, 2.84, 1.31]);
    S.giftBox(2.9);
    S.scribbles.push(['a = 5/7 · g · sin θ', 0.72, 1.62, 0.036]);
  },
};

// ---------------- energy: over the wall ----------------
const energy: LevelDef = {
  name: 'ENERGY',
  toy: 'frog',
  parts: () => [mkPart('r1', 'ramp', 0.76, 0.195, 0.5), mkPart('r2', 'ramp', 0.76, 0.1, 0.5), mkPart('tramp', 'tramp', 1.4, 0.15, 0.3)],
  slots: [],
  build(S, parts) {
    const sh: [number, number, number, number] = [0.15, 1.5, 0.55, 1.46];
    S.plank(...sh);
    S.plank(0.15, 1.5, 0.15, 1.58);
    const [bx, by] = onPlank(...sh, 0.2, 0.03);
    S.ball(bx, by);
    // the wall in the way
    S.plank(1.45, FLOOR, 1.45, 1.05, 0.02, COL.navy);
    for (const p of parts) {
      if (!p.slot) continue;
      const e = rampEnds(p);
      if (p.type === 'ramp') S.plank(e[0], e[1], e[2], e[3], 0.012, COL.mustard);
      if (p.type === 'tramp') {
        const t = S.plank(e[0], e[1], e[2], e[3], 0.012, '#e0607e');
        t.e = 0.85;
        t.bouncy = true;
        t.tag = 'tramp';
      }
    }
    // basket with the button
    const bxk = 2.3;
    const byk = 0.62;
    S.plank(bxk - 0.1, byk, bxk + 0.1, byk, 0.012, COL.woodDark);
    S.plank(bxk - 0.1, byk, bxk - 0.15, byk + 0.16, 0.012, COL.woodDark);
    S.plank(bxk + 0.1, byk, bxk + 0.15, byk + 0.16, 0.012, COL.woodDark);
    line0(S, [bxk, byk, bxk, FLOOR]);
    const claw = S.claw(2.9, 1.2, 'frog');
    S.button(bxk, byk, Math.PI / 2, () => claw.release(), [bxk + 0.03, byk - 0.02, bxk + 0.03, byk - 0.1, 2.62, byk - 0.1, 2.62, 1.31, 2.84, 1.31], 0.075);
    S.giftBox(2.9, '#5d9b4c');
    S.scribbles.push(['m g h = ½ m v² + ½ I ω²', 1.62, 1.5, 0.036]);
  },
};

// ---------------- free play ----------------
const workshop: LevelDef = {
  name: 'WORKSHOP',
  toy: 'bear',
  parts: () => [
    { ...mkPart('r1', 'ramp', 0.76, 0.215, 0.5), slot: 'free', x: 0.5, y: 1.4, a: -0.25 },
    mkPart('r2', 'ramp', 0.76, 0.15, 0.5),
    mkPart('r3', 'ramp', 0.76, 0.085, 0.5),
    mkPart('tramp', 'tramp', 1.22, 0.205, 0.3),
    { ...mkPart('b1', 'ball', 1.12, 0.1), slot: 'free', x: 0.365, y: 1.478 },
    mkPart('b2', 'ball', 1.22, 0.1),
    mkPart('b3', 'ball', 1.32, 0.1),
    mkPart('dom', 'dominoes', 1.55, 0.075),
    mkPart('pend', 'pend', 1.82, 0.22),
  ],
  slots: [],
  build(S, parts) {
    const toys = ['bear', 'duck', 'robot', 'doll', 'frog', 'cat', 'rocket', 'ball'];
    const claw = S.claw(2.9, 1.2, toys[Math.floor(Date.now() / 86400000) % toys.length]!);
    S.plank(2.2, FLOOR, 2.14, FLOOR + 0.16, 0.012, COL.woodDark);
    S.plank(2.5, FLOOR, 2.56, FLOOR + 0.16, 0.012, COL.woodDark);
    S.button(2.35, FLOOR - 0.012, Math.PI / 2, () => claw.release(), [2.35, FLOOR - 0.02, 2.35, FLOOR - 0.05, 2.62, FLOOR - 0.05, 2.62, 1.31, 2.84, 1.31], 0.12);
    S.giftBox(2.9, '#8a5aa8');
    for (const p of parts) {
      if (!p.slot) continue;
      const e = rampEnds(p);
      if (p.type === 'ramp') S.plank(e[0], e[1], e[2], e[3], 0.012, COL.mustard);
      else if (p.type === 'tramp') {
        const t = S.plank(e[0], e[1], e[2], e[3], 0.012, '#e0607e');
        t.e = 0.85;
        t.bouncy = true;
        t.tag = 'tramp';
      } else if (p.type === 'ball') S.ball(p.x, p.y);
      else if (p.type === 'dominoes') {
        S.plank(p.x - 0.17, p.y, p.x + 0.17, p.y, 0.012, COL.woodDark);
        const cols = [COL.red, COL.teal, COL.mustard, COL.navy, COL.red];
        for (let k = 0; k < 5; k++) S.domino(p.x - 0.11 + k * 0.06, p.y + 0.012, 0.1, 0.02, 0.05, cols[k]);
      } else if (p.type === 'pend') S.pendulum(p.x, p.y, 0.4, 0.045, 0.6, -0.9);
    }
  },
};

/** a thin post, only drawn */
function line0(S: Sim, pts: number[]): void {
  S.ents.push({ draw: (c) => line(c, pts, INK, LW * 1.6) });
}

export const LEVELS: LevelDef[] = [
  gravity,
  { name: 'LEVER', toy: 'doll', parts: () => [{ ...mkPart('fulcrum', 'fulcrum', 1.2, 0.55), slot: 'rail' }], slots: [], build: buildLever, coilRange: [1.02, 1.2] },
  energy,
  { name: 'FIRE', toy: 'duck', latch: [0.56, 1.46], parts: () => [mkPart('p1', 'plate', 0.62, 0.15), mkPart('p2', 'plate', 0.84, 0.15), mkPart('ramp', 'ramp', 1.3, 0.15, 0.5)], slots: [{ id: 'h1', x: 0.45, y: 1.5, a: 0, accepts: ['plate'] }, { id: 'h2', x: 0.45, y: 1.54, a: 0, accepts: ['plate'] }], build: buildFire },
  {
    name: 'CURRENT',
    toy: 'robot',
    parts: () => [mkPart('bar', 'bar', 0.65, 0.15), mkPart('bulb', 'bulb', 0.95, 0.12), mkPart('cap', 'cap', 1.25, 0.15)],
    slots: [
      { id: 's1', x: 1.45, y: 1.35, a: 0, accepts: ['bar', 'bulb', 'cap'] },
      { id: 's2', x: 1.75, y: 0.95, a: -Math.PI / 2, accepts: ['bar', 'bulb', 'cap'] },
    ],
    build: buildCurrent,
  },
  { name: 'INDUCTION', toy: 'rocket', parts: () => [{ ...mkPart('coil', 'coil', 1.0, 1.24), slot: 'tube' }], slots: [], build: buildInduction, coilRange: [0.62, 1.24] },
  { name: 'LIGHT', toy: 'owl', parts: () => [mkPart('m1', 'mirror', 0.75, 0.15, 0.24), mkPart('m2', 'mirror', 1.15, 0.15, 0.24)], slots: [], build: buildLight },
  {
    name: 'WATER',
    toy: 'fish',
    parts: () => [{ ...mkPart('coil', 'coil', 1.7, TANK_Y[0]), slot: 'rack' }, mkPart('iron', 'float', 0.7, 0.15, 7870), mkPart('wood', 'float', 1.0, 0.15, 700), mkPart('cork', 'float', 1.3, 0.15, 240)],
    slots: [{ id: 'tank', x: 2.2, y: 0.62, a: 0, accepts: ['float'] }],
    build: buildWater,
    coilRange: TANK_Y,
  },
  { name: 'HOT AIR', toy: 'cat', parts: () => [{ ...mkPart('fulcrum', 'fulcrum', VALVE[0], 0.72), slot: 'rail' }], slots: [], build: buildBalloon, coilRange: VALVE },
  {
    name: 'EVERYTHING',
    toy: 'ball',
    parts: () => [mkPart('ramp', 'ramp', 0.7, 0.15, 0.4), mkPart('p1', 'plate', 1.02, 0.15), mkPart('p2', 'plate', 1.21, 0.15), mkPart('bar', 'bar', 1.44, 0.15), mkPart('bulb', 'bulb', 1.7, 0.12)],
    slots: [
      { id: 'h1', x: 0.28, y: 1.5, a: 0, accepts: ['plate'] },
      { id: 'h2', x: 0.28, y: 1.54, a: 0, accepts: ['plate'] },
      { id: 's', x: 1.66, y: 0.78, a: 0, accepts: ['bar', 'bulb'] },
    ],
    build: buildGrand,
  },
  workshop,
  {
    name: 'MACHINE',
    toy: 'bear',
    // read late: machine.ts and this file import each other
    get width() {
      return machineWidth();
    },
    parts: () => machineParts(),
    get slots() {
      return machineSlots();
    },
    build: buildMachine,
  },
];

export { FLOOR };
