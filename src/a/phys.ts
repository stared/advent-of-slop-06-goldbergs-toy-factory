// Small rigid-body solver. SI units, y up. Every shape is a capsule (a circle is a capsule of zero length).
// Bodies have 3 (free), 1 (hinge, slider) or 0 (static) degrees of freedom; contacts are solved with
// sequential impulses through the generalized inverse mass of each body at the contact point.

export interface Shape {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  r: number;
  // world-space cache
  wax: number;
  way: number;
  wbx: number;
  wby: number;
}

export type Kind = 'static' | 'free' | 'hinge' | 'slider';

export let G = 9.81;
export function setG(g: number): void {
  G = g;
}

export class Body {
  kind: Kind;
  x = 0;
  y = 0;
  a = 0;
  vx = 0;
  vy = 0;
  w = 0;
  m = 1;
  I = 1; // free: about centre; hinge: about pivot
  cx = 0; // hinge: centre of mass, local
  cy = 0;
  ox = 0; // slider: origin and axis
  oy = 0;
  ux = 0;
  uy = 1;
  s = 0;
  sv = 0;
  smin = -Infinity;
  smax = Infinity;
  amin = -Infinity;
  amax = Infinity;
  shapes: Shape[] = [];
  e = 0.2;
  mu = 0.5;
  frozen = false;
  layer = 2;
  mask = 3;
  force = 0; // generalized external force (slider: N along axis, hinge: N m), reset each step
  fx = 0; // free: external force
  fy = 0;
  damp = 0;
  bouncy = false; // a trampoline: its restitution wins over the other body's
  beltV = 0; // static: surface speed along the first shape, a -> b
  tag = '';
  draw: ((c: CanvasRenderingContext2D) => void) | null = null;
  minx = 0;
  miny = 0;
  maxx = 0;
  maxy = 0;
  constructor(kind: Kind) {
    this.kind = kind;
    if (kind === 'static') {
      this.layer = 1;
      this.mask = 2;
    }
  }
  get fixed(): boolean {
    return this.kind === 'static' || this.frozen;
  }
  add(ax: number, ay: number, bx: number, by: number, r: number): this {
    this.shapes.push({ ax, ay, bx, by, r, wax: 0, way: 0, wbx: 0, wby: 0 });
    return this;
  }
  sync(): void {
    if (this.kind === 'slider') {
      this.x = this.ox + this.ux * this.s;
      this.y = this.oy + this.uy * this.s;
    }
    const c = Math.cos(this.a);
    const s = Math.sin(this.a);
    let minx = Infinity;
    let miny = Infinity;
    let maxx = -Infinity;
    let maxy = -Infinity;
    for (const sh of this.shapes) {
      sh.wax = this.x + c * sh.ax - s * sh.ay;
      sh.way = this.y + s * sh.ax + c * sh.ay;
      sh.wbx = this.x + c * sh.bx - s * sh.by;
      sh.wby = this.y + s * sh.bx + c * sh.by;
      minx = Math.min(minx, sh.wax - sh.r, sh.wbx - sh.r);
      maxx = Math.max(maxx, sh.wax + sh.r, sh.wbx + sh.r);
      miny = Math.min(miny, sh.way - sh.r, sh.wby - sh.r);
      maxy = Math.max(maxy, sh.way + sh.r, sh.wby + sh.r);
    }
    this.minx = minx;
    this.miny = miny;
    this.maxx = maxx;
    this.maxy = maxy;
  }
  /** local point to world */
  toWorld(lx: number, ly: number): [number, number] {
    const c = Math.cos(this.a);
    const s = Math.sin(this.a);
    return [this.x + c * lx - s * ly, this.y + s * lx + c * ly];
  }
  velX(_px: number, py: number): number {
    if (this.kind === 'static') return this.beltVx;
    if (this.frozen) return 0;
    if (this.kind === 'slider') return this.ux * this.sv;
    return (this.kind === 'free' ? this.vx : 0) - this.w * (py - this.y);
  }
  velY(px: number, _py: number): number {
    if (this.kind === 'static') return this.beltVy;
    if (this.frozen) return 0;
    if (this.kind === 'slider') return this.uy * this.sv;
    return (this.kind === 'free' ? this.vy : 0) + this.w * (px - this.x);
  }
  beltVx = 0;
  beltVy = 0;
  invMass(px: number, py: number, dx: number, dy: number): number {
    if (this.fixed) return 0;
    if (this.kind === 'slider') {
      const d = this.ux * dx + this.uy * dy;
      return (d * d) / this.m;
    }
    const cr = (px - this.x) * dy - (py - this.y) * dx;
    if (this.kind === 'hinge') return (cr * cr) / this.I;
    return 1 / this.m + (cr * cr) / this.I;
  }
  impulse(px: number, py: number, jx: number, jy: number): void {
    if (this.fixed) return;
    if (this.kind === 'slider') {
      this.sv += (this.ux * jx + this.uy * jy) / this.m;
      return;
    }
    const cr = (px - this.x) * jy - (py - this.y) * jx;
    this.w += cr / this.I;
    if (this.kind === 'free') {
      this.vx += jx / this.m;
      this.vy += jy / this.m;
    }
  }
  /** positional correction with the same generalized mass */
  nudge(px: number, py: number, jx: number, jy: number): void {
    if (this.fixed) return;
    if (this.kind === 'slider') {
      this.s += (this.ux * jx + this.uy * jy) / this.m;
      return;
    }
    const cr = (px - this.x) * jy - (py - this.y) * jx;
    this.a += cr / this.I;
    if (this.kind === 'free') {
      this.x += jx / this.m;
      this.y += jy / this.m;
    }
  }
  /** kinetic + gravitational potential energy */
  energy(): number {
    if (this.kind === 'free') return 0.5 * this.m * (this.vx * this.vx + this.vy * this.vy) + 0.5 * this.I * this.w * this.w + this.m * G * this.y;
    if (this.kind === 'hinge') {
      const c = this.toWorld(this.cx, this.cy);
      return 0.5 * this.I * this.w * this.w + this.m * G * c[1];
    }
    if (this.kind === 'slider') return 0.5 * this.m * this.sv * this.sv + this.m * G * this.y;
    return 0;
  }
}

interface Contact {
  A: Body;
  B: Body;
  px: number;
  py: number;
  nx: number;
  ny: number;
  pen: number;
  kn: number;
  kt: number;
  bias: number;
  jn: number;
  jt: number;
  mu: number;
}

export interface Hit {
  x: number;
  y: number;
  j: number;
  A: Body;
  B: Body;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// closest points between segments p1q1 and p2q2 (Ericson, Real-Time Collision Detection)
const cp = { x1: 0, y1: 0, x2: 0, y2: 0 };
function closest(p1x: number, p1y: number, q1x: number, q1y: number, p2x: number, p2y: number, q2x: number, q2y: number): void {
  const d1x = q1x - p1x;
  const d1y = q1y - p1y;
  const d2x = q2x - p2x;
  const d2y = q2y - p2y;
  const rx = p1x - p2x;
  const ry = p1y - p2y;
  const a = d1x * d1x + d1y * d1y;
  const e = d2x * d2x + d2y * d2y;
  const f = d2x * rx + d2y * ry;
  let s = 0;
  let t = 0;
  const EPS = 1e-12;
  if (a <= EPS && e <= EPS) {
    s = 0;
    t = 0;
  } else if (a <= EPS) {
    t = clamp01(f / e);
  } else {
    const c = d1x * rx + d1y * ry;
    if (e <= EPS) {
      s = clamp01(-c / a);
    } else {
      const b = d1x * d2x + d1y * d2y;
      const den = a * e - b * b;
      s = den > EPS ? clamp01((b * f - c * e) / den) : 0.5;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp01(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clamp01((b - c) / a);
      }
    }
  }
  cp.x1 = p1x + d1x * s;
  cp.y1 = p1y + d1y * s;
  cp.x2 = p2x + d2x * t;
  cp.y2 = p2y + d2y * t;
}

export class World {
  bodies: Body[] = [];
  hits: Hit[] = [];
  time = 0;
  iterations = 10;
  add(b: Body): Body {
    b.sync();
    this.bodies.push(b);
    return b;
  }
  private contacts: Contact[] = [];

  private detect(): void {
    const cs = this.contacts;
    cs.length = 0;
    const bs = this.bodies;
    for (let i = 0; i < bs.length; i++) {
      const A = bs[i]!;
      for (let j = i + 1; j < bs.length; j++) {
        const B = bs[j]!;
        if (A.fixed && B.fixed) continue;
        if (!(A.layer & B.mask) || !(B.layer & A.mask)) continue;
        if (A.maxx < B.minx || B.maxx < A.minx || A.maxy < B.miny || B.maxy < A.miny) continue;
        for (const sa of A.shapes) {
          for (const sb of B.shapes) {
            closest(sa.wax, sa.way, sa.wbx, sa.wby, sb.wax, sb.way, sb.wbx, sb.wby);
            const dx = cp.x2 - cp.x1;
            const dy = cp.y2 - cp.y1;
            const d2 = dx * dx + dy * dy;
            const rr = sa.r + sb.r;
            if (d2 >= rr * rr || d2 < 1e-14) continue;
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const pen = rr - d;
            const px = cp.x1 + nx * (sa.r - pen / 2);
            const py = cp.y1 + ny * (sa.r - pen / 2);
            const kn = A.invMass(px, py, nx, ny) + B.invMass(px, py, nx, ny);
            const kt = A.invMass(px, py, -ny, nx) + B.invMass(px, py, -ny, nx);
            if (kn <= 0) continue;
            const vn = (B.velX(px, py) - A.velX(px, py)) * nx + (B.velY(px, py) - A.velY(px, py)) * ny;
            const e = A.bouncy || B.bouncy ? Math.max(A.e, B.e) : Math.min(A.e, B.e);
            cs.push({ A, B, px, py, nx, ny, pen, kn, kt, bias: vn < -0.6 ? e * vn : 0, jn: 0, jt: 0, mu: Math.sqrt(A.mu * B.mu) });
          }
        }
      }
    }
  }

  step(dt: number): void {
    const bs = this.bodies;
    this.hits.length = 0;
    for (const b of bs) {
      if (b.kind === 'static') {
        const sh = b.shapes[0];
        if (sh && b.beltV !== 0) {
          const dx = sh.wbx - sh.wax;
          const dy = sh.wby - sh.way;
          const l = Math.hypot(dx, dy) || 1;
          b.beltVx = (b.beltV * dx) / l;
          b.beltVy = (b.beltV * dy) / l;
        } else {
          b.beltVx = 0;
          b.beltVy = 0;
        }
        continue;
      }
      if (b.frozen) {
        b.force = 0;
        b.fx = 0;
        b.fy = 0;
        continue;
      }
      if (b.kind === 'free') {
        b.vx += (b.fx / b.m) * dt;
        b.vy += (-G + b.fy / b.m) * dt;
        if (b.damp) b.w *= Math.max(0, 1 - b.damp * dt);
      } else if (b.kind === 'hinge') {
        const c = Math.cos(b.a);
        const s = Math.sin(b.a);
        const rx = c * b.cx - s * b.cy;
        b.w += ((-rx * b.m * G + b.force) / b.I) * dt;
        if (b.damp) b.w *= Math.max(0, 1 - b.damp * dt);
      } else {
        b.sv += (-G * b.uy + b.force / b.m) * dt;
        if (b.damp) b.sv *= Math.max(0, 1 - b.damp * dt);
      }
      b.force = 0;
      b.fx = 0;
      b.fy = 0;
    }
    this.detect();
    const cs = this.contacts;
    for (let it = 0; it < this.iterations; it++) {
      for (const c of cs) {
        const { A, B, px, py, nx, ny } = c;
        let rvx = B.velX(px, py) - A.velX(px, py);
        let rvy = B.velY(px, py) - A.velY(px, py);
        const vn = rvx * nx + rvy * ny;
        let dj = -(vn + c.bias) / c.kn;
        const old = c.jn;
        c.jn = Math.max(0, old + dj);
        dj = c.jn - old;
        A.impulse(px, py, -nx * dj, -ny * dj);
        B.impulse(px, py, nx * dj, ny * dj);
        if (c.kt > 0) {
          rvx = B.velX(px, py) - A.velX(px, py);
          rvy = B.velY(px, py) - A.velY(px, py);
          const tx = -ny;
          const ty = nx;
          const vt = rvx * tx + rvy * ty;
          let dt2 = -vt / c.kt;
          const oldt = c.jt;
          const lim = c.mu * c.jn;
          c.jt = Math.max(-lim, Math.min(lim, oldt + dt2));
          dt2 = c.jt - oldt;
          A.impulse(px, py, -tx * dt2, -ty * dt2);
          B.impulse(px, py, tx * dt2, ty * dt2);
        }
      }
      for (const b of bs) {
        if (b.fixed) continue;
        if (b.kind === 'hinge') {
          if (b.a <= b.amin && b.w < 0) b.w = 0;
          if (b.a >= b.amax && b.w > 0) b.w = 0;
        } else if (b.kind === 'slider') {
          if (b.s <= b.smin && b.sv < 0) b.sv = 0;
          if (b.s >= b.smax && b.sv > 0) b.sv = 0;
        }
      }
    }
    for (const c of cs) if (c.jn > 0) this.hits.push({ x: c.px, y: c.py, j: c.jn, A: c.A, B: c.B });
    for (const b of bs) {
      if (b.fixed) continue;
      if (b.kind === 'free') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.w * dt;
      } else if (b.kind === 'hinge') {
        b.a += b.w * dt;
      } else {
        b.s += b.sv * dt;
      }
    }
    // positional correction
    for (const c of cs) {
      const corr = Math.max(0, c.pen - 0.0005) * 0.3;
      if (corr <= 0) continue;
      const l = corr / c.kn;
      c.A.nudge(c.px, c.py, -c.nx * l, -c.ny * l);
      c.B.nudge(c.px, c.py, c.nx * l, c.ny * l);
    }
    for (const b of bs) {
      if (b.fixed) continue;
      if (b.kind === 'hinge') {
        if (b.a < b.amin) b.a = b.amin;
        if (b.a > b.amax) b.a = b.amax;
      } else if (b.kind === 'slider') {
        if (b.s < b.smin) b.s = b.smin;
        if (b.s > b.smax) b.s = b.smax;
      }
      b.sync();
    }
    this.time += dt;
  }
}
