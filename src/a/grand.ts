import { Circuit } from './circuit';
import { COL, LW, dial, disc, line, onPlank, type Part, type Sim } from './game';
import { drawPart, rampEnds } from './levels';
import { fireModule } from './fire';
import { Filament, conveyor, drawBattery, drawWire, knifeSwitch, mkWire, type Wire } from './electric';
import * as fx from './fx';

// ---------------- 5: the whole machine ----------------
export function buildGrand(S: Sim, parts: Part[]): void {
  // ball, ramp, dominoes, button
  const sh: [number, number, number, number] = [0.6, 1.62, 0.84, 1.6];
  S.plank(...sh);
  S.plank(0.6, 1.62, 0.6, 1.69);
  const [bx, by] = onPlank(...sh, 0.25, 0.03);
  S.ball(bx, by);
  for (const p of parts) {
    if (p.type === 'ramp' && p.slot) {
      const e = rampEnds(p);
      S.plank(e[0], e[1], e[2], e[3], 0.012, COL.mustard);
    }
  }
  S.plank(1.05, 1.2, 1.87, 1.2, 0.012, COL.woodDark);
  const colors = [COL.red, COL.teal, COL.mustard, COL.navy, COL.red];
  for (let i = 0; i < 5; i++) S.domino(1.3 + i * 0.085, 1.212, 0.16, 0.028, 0.1, colors[i]);

  // the weight hanging on a rope that the fuse burns through
  const anchor: [number, number] = [1.11, 0.97];
  const drop = S.ball(1.11, 0.88, 0.03, 0.88, '#d7b46a');
  drop.frozen = true;
  let ropeBurn = -1;

  const fire = fireModule(S, {
    X: 0.28,
    plates: parts.filter((p) => p.type === 'plate' && p.slot).length,
    held: true,
    thermo: [0.62, 0.62, 0.1],
    plot: [1.17, 0.84, 0.36, 0.24],
    fuse: [0.5, 0.36, 0.9, 0.36, 0.9, 0.86, anchor[0], anchor[1]],
    onFuseEnd: () => {
      ropeBurn = 0;
    },
  });
  S.button(1.765, 1.2, Math.PI / 2, () => fire.release(), [1.765, 1.185, 1.765, 1.135, 0.47, 1.135, 0.47, 1.41, 0.415, 1.41]);

  // switch, battery, socket, motor
  const PX = 1.45;
  const PY = 0.55;
  const lever = knifeSwitch(S, PX, PY);
  const inSocket = parts.find((p) => p.slot === 's');
  const cir = new Circuit(4);
  const bat = cir.branch(0, 1, 0.5, 9);
  const sw = cir.branch(1, 2, 1e9);
  const fil = inSocket?.type === 'bulb' ? new Filament() : null;
  const s1 = cir.branch(2, 3, inSocket?.type === 'bar' ? 0.005 : fil ? fil.R0 : 1e9);
  const mot = cir.branch(3, 0, 2, 0, 0.01);
  const conv = conveyor(S, 2.05, 1.0, 2.2, 2.7, 0.62, 'ball');
  S.giftBox(2.9, '#7a5aa8');
  const wires: Wire[] = [
    mkWire([1.65, 0.345, PX, 0.345, PX, PY], () => bat.i),
    mkWire([PX - 0.2, PY - 0.045, PX - 0.2, 0.78, 1.55, 0.78], () => bat.i),
    mkWire([1.77, 0.78, 1.92, 0.78, 1.92, 1.14, 2.05, 1.14, 2.05, 1.07], () => bat.i),
    mkWire([2.05, 0.93, 2.05, 0.345, 1.85, 0.345], () => bat.i),
  ];
  let closed = false;
  let iPeak = 0;
  S.ents.push({
    update: (dt) => {
      if (ropeBurn >= 0 && ropeBurn < 1) {
        ropeBurn += dt * 5;
        if (ropeBurn >= 1) {
          drop.frozen = false;
          S.probes['release'] = S.t;
          if (!S.quiet) fx.click(0.5, 3000, 0.03);
        }
      }
      const nowClosed = lever.a >= lever.amax - 0.015;
      if (nowClosed && !closed) {
        S.probes['closed'] = S.t;
        if (!S.quiet) {
          fx.click(0.7, 800, 0.06);
          fx.spawn('spark', PX - 0.2, PY - 0.03, 10, 0.7, '#bfe8ff', 0.006, 0.25);
        }
      }
      closed = nowClosed;
      sw.R = closed ? 0.002 : 1e9;
      if (fil) s1.R = fil.R;
      mot.E = -conv.setCurrent(mot.i);
      cir.step(dt);
      conv.setCurrent(mot.i);
      fil?.step(s1.i, dt);
      for (const w of wires) w.phase += w.cur() * 0.12 * dt;
      iPeak = Math.max(iPeak, bat.i);
      S.probes['I'] = bat.i;
    },
    draw: (c) => {
      if (ropeBurn < 1) line(c, [anchor[0], anchor[1], drop.x, drop.y], ropeBurn >= 0 ? '#ff7a2a' : '#8a6a3a', LW * 0.8);
      disc(c, anchor[0], anchor[1], 0.012, COL.brass);
      for (const w of wires) drawWire(c, w, 1);
      disc(c, PX - 0.2, PY - 0.045, 0.014, COL.brass, LW * 0.6);
      drawBattery(c, 1.75, 0.345);
      dial(c, 2.42, 1.28, 0.11, bat.i, 0, 5, 'A', { ticks: [0, 1, 2, 3, 4, 5], peak: iPeak });
      disc(c, 1.55, 0.78, 0.014, COL.brass, LW * 0.6);
      disc(c, 1.77, 0.78, 0.014, COL.brass, LW * 0.6);
      if (inSocket) {
        c.save();
        c.translate(1.66, 0.78);
        drawPart(c, inSocket.type, 0, fil?.glow ?? 0);
        c.restore();
      }
    },
  });
}
