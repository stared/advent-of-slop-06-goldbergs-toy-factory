import { Circuit } from './circuit';
import { COL, FLOOR, INK, LW, VH, VW, box, dial, disc, line, onPlank, type Ctx, type Part, type Sim } from './game';
import { rampEnds } from './levels';
import { conveyor, drawBattery, drawWire, mkWire, type Wire } from './electric';
import * as fx from './fx';

// ---------------- light ----------------
export const N_GLASS = 1.52;
type Seg = [number, number, number, number];

/** unpolarized Fresnel reflectance going from index n1 to n2 at incidence cosine ci; 1 for total internal reflection */
export function fresnel(n1: number, n2: number, ci: number): number {
  const s2 = (n1 / n2) * Math.sqrt(Math.max(0, 1 - ci * ci));
  if (s2 >= 1) return 1;
  const ct = Math.sqrt(1 - s2 * s2);
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct);
  const rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci);
  return 0.5 * (rs * rs + rp * rp);
}

function hitSeg(ox: number, oy: number, dx: number, dy: number, s: Seg): number {
  const ex = s[2] - s[0];
  const ey = s[3] - s[1];
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-12) return Infinity;
  const t = ((s[0] - ox) * ey - (s[1] - oy) * ex) / den;
  const u = ((s[0] - ox) * dy - (s[1] - oy) * dx) / den;
  return t > 1e-6 && u >= 0 && u <= 1 ? t : Infinity;
}

export interface Trace {
  pts: number[];
  power: number; // W arriving at the cell
  cos: number; // cosine of the incidence on the cell
  /** the weak Fresnel reflections off the glass: x, y, dx, dy, share of the laser power */
  stray: [number, number, number, number, number][];
}

/** follow the beam through mirrors (95 %) and glass (Snell + Fresnel losses) until it is absorbed */
export function trace(ox: number, oy: number, dx: number, dy: number, P0: number, mirrors: Seg[], walls: Seg[], glass: Seg[], cell: Seg): Trace {
  const pts = [ox, oy];
  const stray: Trace['stray'] = [];
  let P = P0;
  let inside = false;
  for (let bounce = 0; bounce < 16; bounce++) {
    let best = Infinity;
    let kind = '';
    let seg: Seg | null = null;
    const test = (list: Seg[], k: string): void => {
      for (const s of list) {
        const t = hitSeg(ox, oy, dx, dy, s);
        if (t < best) {
          best = t;
          kind = k;
          seg = s;
        }
      }
    };
    test(mirrors, 'mirror');
    test(walls, 'wall');
    test(glass, 'glass');
    test([cell], 'cell');
    if (!seg || best === Infinity) {
      pts.push(ox + dx * 5, oy + dy * 5);
      return { pts, power: 0, cos: 0, stray };
    }
    const s = seg as Seg;
    ox += dx * best;
    oy += dy * best;
    pts.push(ox, oy);
    let nx = -(s[3] - s[1]);
    let ny = s[2] - s[0];
    const nl = Math.hypot(nx, ny);
    nx /= nl;
    ny /= nl;
    let ci = -(dx * nx + dy * ny);
    if (ci < 0) {
      nx = -nx;
      ny = -ny;
      ci = -ci;
    }
    if (kind === 'wall') return { pts, power: 0, cos: 0, stray };
    if (kind === 'cell') return { pts, power: P, cos: ci, stray };
    if (kind === 'mirror') {
      dx += 2 * ci * nx;
      dy += 2 * ci * ny;
      P *= 0.95;
    } else {
      const n1 = inside ? N_GLASS : 1;
      const n2 = inside ? 1 : N_GLASS;
      const R = fresnel(n1, n2, ci);
      if (R >= 1) {
        dx += 2 * ci * nx; // total internal reflection
        dy += 2 * ci * ny;
      } else {
        stray.push([ox, oy, dx + 2 * ci * nx, dy + 2 * ci * ny, (P * R) / P0]);
        const r = n1 / n2;
        const ct = Math.sqrt(1 - r * r * (1 - ci * ci));
        dx = r * dx + (r * ci - ct) * nx; // Snell
        dy = r * dy + (r * ci - ct) * ny;
        P *= 1 - R;
        inside = !inside;
      }
    }
    const l = Math.hypot(dx, dy);
    dx /= l;
    dy /= l;
  }
  return { pts, power: 0, cos: 0, stray };
}

export function buildLight(S: Sim, parts: Part[]): void {
  const LX = 0.36;
  const LY = 1.3;
  const P_LASER = 0.06; // W
  const RESP = 0.5; // A/W of the photocell
  const I_PULL = 0.021;
  // ball that opens the shutter
  const sh: [number, number, number, number] = [0.62, 1.62, 1.0, 1.59];
  S.plank(...sh);
  S.plank(0.62, 1.62, 0.62, 1.69);
  const [bx, by] = onPlank(...sh, 0.15, 0.03);
  S.ball(bx, by);
  S.plank(0.99, FLOOR, 0.95, FLOOR + 0.12, 0.012, COL.woodDark);
  S.plank(1.21, FLOOR, 1.25, FLOOR + 0.12, 0.012, COL.woodDark);
  let open = false;
  S.button(1.1, FLOOR - 0.012, Math.PI / 2, () => {
    open = true;
    S.probes['open'] = S.t;
    if (!S.quiet) fx.tone(1400, 0.5, 'sine', 0.1, 0, 2400);
  }, [1.1, FLOOR - 0.02, 1.1, FLOOR - 0.06, 0.36, FLOOR - 0.06, 0.36, LY - 0.09], 0.09);

  const mirrors: Seg[] = parts.filter((p) => p.type === 'mirror' && p.slot).map((p) => rampEnds(p));
  const wall: Seg = [1.2, 0.95, 1.2, 1.76];
  for (const m of mirrors) S.plank(m[0], m[1], m[2], m[3], 0.008, '#cfe6ee'); // glass is solid: a mirror in the ball's way stops it
  S.plank(wall[0], wall[1], wall[2], wall[3], 0.02, COL.navy);
  const walls: Seg[] = [wall, [0, FLOOR, VW, FLOOR], [0, VH, VW, VH], [0, 0, 0, VH], [VW, 0, VW, VH], [1.87, 0.66, 1.87, 0.84]];
  // glass block: a tilted slab in the lower path
  const gc = [1.5, 0.75];
  const ga = 0.45;
  const gw = 0.05;
  const gh = 0.13;
  const corner = (sx: number, sy: number): [number, number] => [gc[0]! + Math.cos(ga) * sx * gw - Math.sin(ga) * sy * gh, gc[1]! + Math.sin(ga) * sx * gw + Math.cos(ga) * sy * gh];
  const q = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  const glass: Seg[] = q.map((p, i) => [p[0], p[1], q[(i + 1) % 4]![0], q[(i + 1) % 4]![1]] as Seg);
  const cell: Seg = [1.75, 0.68, 1.75, 0.82];

  const cir = new Circuit(3);
  const bat = cir.branch(0, 1, 0.5, 9);
  const contact = cir.branch(1, 2, 1e9);
  const mot = cir.branch(2, 0, 2, 0, 0.01);
  const conv = conveyor(S, 2.05, 1.0, 2.2, 2.7, 0.62, 'owl');
  S.giftBox(2.9, '#3f6f8f');
  S.scribbles.push(['n₁ sin θ₁ = n₂ sin θ₂', 1.36, 1.05, 0.036], ['I ∝ cos θ', 1.9, 1.45, 0.036]);
  const wires: Wire[] = [
    mkWire([1.5, 0.37, 1.44, 0.37, 1.44, 0.52, 1.81, 0.52, 1.81, 0.67], () => bat.i),
    mkWire([1.81, 0.83, 1.81, 1.2, 2.05, 1.2, 2.05, 1.07], () => bat.i),
    mkWire([2.05, 0.93, 2.05, 0.37, 1.7, 0.37], () => bat.i),
  ];
  let latched = false;
  let pull = 0;
  let iCell = 0;
  let iPeak = 0;
  let tr: Trace = { pts: [], power: 0, cos: 0, stray: [] };
  const shoot = (): void => {
    tr = trace(LX + 0.1, LY, 1, 0, open ? P_LASER : 0.001, mirrors, walls, glass, cell);
    iCell = RESP * tr.power * tr.cos;
  };
  shoot();
  S.ents.push({
    update: (dt) => {
      shoot();
      if (open) iPeak = Math.max(iPeak, iCell);
      S.probes['iCell'] = iPeak;
      if (!latched && open) {
        if (iCell > I_PULL) pull += dt;
        if (pull > 0.02) {
          latched = true;
          S.probes['latched'] = S.t;
          if (!S.quiet) {
            fx.click(0.9, 700, 0.05);
            fx.spawn('spark', 1.81, 0.75, 8, 0.6, '#bfe8ff', 0.006, 0.25);
          }
        }
      }
      contact.R = latched ? 0.002 : 1e9;
      mot.E = -conv.setCurrent(mot.i);
      cir.step(dt);
      conv.setCurrent(mot.i);
      for (const w of wires) w.phase += w.cur() * 0.12 * dt;
    },
    draw: (c) => {
      for (const w of wires) drawWire(c, w, 1);
      drawBattery(c, 1.6, 0.37);
      // laser on its stand
      line(c, [LX, LY - 0.05, LX, FLOOR], INK, LW * 1.6);
      box(c, LX - 0.12, LY - 0.05, 0.22, 0.1, '#3a3f45', 0.012);
      box(c, LX + 0.1, LY - 0.03, 0.03, 0.06, open ? '#ff4a3a' : '#7d3a34', 0.004, LW * 0.7);
      disc(c, LX - 0.07, LY, 0.014, open ? '#ff4a3a' : '#5a2a26', LW * 0.5);
      // photocell with its relay
      box(c, 1.75, 0.66, 0.12, 0.18, COL.navy, 0.01);
      box(c, 1.742, 0.68, 0.02, 0.14, latched ? '#ffd35a' : '#27425f', 0.003, LW * 0.6);
      disc(c, 1.83, 0.75, 0.016, latched ? '#5dff8a' : '#3a6a48', LW * 0.5);
      dial(c, 2.42, 1.28, 0.11, iCell * 1000, 0, 30, 'mA', { ticks: [0, 10, 20, 30], mark: I_PULL * 1000, peak: iPeak * 1000 });
      line(c, [1.87, 0.8, 2.32, 1.24], 'rgba(42,32,25,0.4)', LW * 0.5);
    },
    front: (c) => {
      if (S.t === 0) shoot(); // while building: the pilot beam follows the mirrors
      // glass
      c.beginPath();
      q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.closePath();
      c.fillStyle = 'rgba(170,220,235,0.45)';
      c.fill();
      c.lineWidth = LW * 0.7;
      c.strokeStyle = 'rgba(42,32,25,0.7)';
      c.stroke();
      // mirrors
      for (const m of mirrors) drawMirror(c, m);
      // beam
      if (tr.pts.length >= 4) {
        if (open) {
          line(c, tr.pts, 'rgba(255,60,40,0.25)', LW * 3.5);
          line(c, tr.pts, '#ff3a2a', LW * 1.1);
          line(c, tr.pts, '#ffd0c8', LW * 0.35);
          for (const g of tr.stray) {
            // a few percent bounce off each glass face
            const gr = c.createLinearGradient(g[0], g[1], g[0] + g[2] * 0.45, g[1] + g[3] * 0.45);
            gr.addColorStop(0, `rgba(255,60,40,${Math.min(0.6, Math.sqrt(g[4]) * 2)})`);
            gr.addColorStop(1, 'rgba(255,60,40,0)');
            c.strokeStyle = gr;
            c.lineWidth = LW * 0.8;
            c.beginPath();
            c.moveTo(g[0], g[1]);
            c.lineTo(g[0] + g[2] * 0.45, g[1] + g[3] * 0.45);
            c.stroke();
          }
          // dust in the beam
          for (let i = 0; i + 3 < tr.pts.length; i += 2) {
            for (let k = 0; k < 3; k++) {
              const u = Math.random();
              disc(c, tr.pts[i]! + (tr.pts[i + 2]! - tr.pts[i]!) * u, tr.pts[i + 1]! + (tr.pts[i + 3]! - tr.pts[i + 1]!) * u, 0.003 + Math.random() * 0.003, 'rgba(255,235,225,0.9)', 0);
            }
          }
          const n = tr.pts.length;
          disc(c, tr.pts[n - 2]!, tr.pts[n - 1]!, 0.012 + Math.random() * 0.006, 'rgba(255,120,90,0.8)', 0);
        } else {
          c.setLineDash([0.012, 0.014]);
          line(c, tr.pts, 'rgba(255,60,40,0.55)', LW * 0.6);
          c.setLineDash([]);
        }
      }
    },
  });
}

export function drawMirror(c: Ctx, m: Seg): void {
  // a looking-glass seen from its edge: a wooden back with brass corners, hatched as in the textbooks, the silvered glass on the upper face with a glint on it
  const L = Math.hypot(m[2] - m[0], m[3] - m[1]);
  let a = Math.atan2(m[3] - m[1], m[2] - m[0]);
  if (Math.cos(a) < 0) a += Math.PI; // the back is the lower face
  c.save();
  c.translate((m[0] + m[2]) / 2, (m[1] + m[3]) / 2);
  c.rotate(a);
  box(c, -L / 2 - 0.004, -0.028, L + 0.008, 0.028, '#8a5a34', 0.004, LW * 0.8);
  for (let x = -L / 2 + 0.012; x < L / 2 - 0.004; x += 0.02) line(c, [x, -0.005, x - 0.012, -0.024], 'rgba(42,32,25,0.45)', LW * 0.45);
  box(c, -L / 2, 0, L, 0.015, '#bfe3f2', 0.002, LW * 0.8);
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.fillRect(-L / 2 + 0.008, 0.008, L * 0.38, 0.004);
  c.fillRect(L * 0.02, 0.008, L * 0.1, 0.004);
  c.fillStyle = 'rgba(120,170,200,0.9)';
  c.fillRect(-L / 2 + 0.004, 0.0015, L - 0.008, 0.002);
  for (const x of [-L / 2 - 0.004, L / 2 - 0.01]) box(c, x, -0.03, 0.014, 0.048, COL.brass, 0.003, LW * 0.6);
  // the glint: a four-pointed star where the light catches the glass
  const gx = L * 0.3;
  const gy = 0.02;
  const tw = 0.75 + 0.25 * Math.sin(performance.now() * 0.003);
  c.beginPath();
  for (let k = 0; k < 8; k++) {
    const r = k % 2 ? 0.006 : 0.028 * tw;
    const t = (k * Math.PI) / 4;
    c.lineTo(gx + r * Math.cos(t), gy + r * Math.sin(t));
  }
  c.closePath();
  c.fillStyle = '#ffffff';
  c.fill();
  c.strokeStyle = 'rgba(120,170,200,0.9)';
  c.lineWidth = LW * 0.35;
  c.stroke();
  c.restore();
}
