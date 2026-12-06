// Nodal analysis with backward-Euler companion models. Node 0 is ground.
// Every branch is written as  i(n1 -> n2) = g * (v1 - v2) + j.

export type CompType = 'branch' | 'cap' | 'diode';

export class Comp {
  type: CompType;
  n1: number;
  n2: number;
  R = 1; // series resistance (branch), on-resistance (diode)
  L = 0; // series inductance (branch)
  E = 0; // series EMF, raises potential from n1 to n2 (branch)
  C = 0; // capacitance (cap)
  Vf = 0; // forward voltage (diode)
  i = 0; // current n1 -> n2
  v = 0; // v1 - v2
  on = false; // diode state
  g = 0;
  j = 0;
  name = '';
  constructor(type: CompType, n1: number, n2: number) {
    this.type = type;
    this.n1 = n1;
    this.n2 = n2;
  }
  get power(): number {
    return this.i * this.i * this.R;
  }
}

export class Circuit {
  comps: Comp[] = [];
  nodes: number;
  volt: number[];
  constructor(nodes: number) {
    this.nodes = nodes;
    this.volt = new Array<number>(nodes).fill(0);
  }
  branch(n1: number, n2: number, R: number, E = 0, L = 0): Comp {
    const c = new Comp('branch', n1, n2);
    c.R = R;
    c.E = E;
    c.L = L;
    this.comps.push(c);
    return c;
  }
  cap(n1: number, n2: number, C: number): Comp {
    const c = new Comp('cap', n1, n2);
    c.C = C;
    this.comps.push(c);
    return c;
  }
  diode(n1: number, n2: number, Vf: number, R = 0.5): Comp {
    const c = new Comp('diode', n1, n2);
    c.Vf = Vf;
    c.R = R;
    this.comps.push(c);
    return c;
  }

  step(dt: number): void {
    const n = this.nodes - 1;
    for (const c of this.comps) {
      if (c.type === 'branch') {
        const z = c.R + c.L / dt;
        c.g = 1 / z;
        c.j = (c.E + (c.L / dt) * c.i) / z;
      } else if (c.type === 'cap') {
        c.g = c.C / dt;
        c.j = -c.g * c.v;
      }
    }
    const A: number[][] = [];
    const x = new Array<number>(n).fill(0);
    for (let iter = 0; iter < 8; iter++) {
      for (let r = 0; r < n; r++) {
        const row = new Array<number>(n + 1).fill(0);
        row[r] = 1e-9;
        A[r] = row;
      }
      for (const c of this.comps) {
        if (c.type === 'diode') {
          if (c.on) {
            c.g = 1 / c.R;
            c.j = -c.Vf / c.R;
          } else {
            c.g = 1e-9;
            c.j = 0;
          }
        }
        const a = c.n1 - 1;
        const b = c.n2 - 1;
        if (a >= 0) {
          A[a]![a]! += c.g;
          A[a]![n]! -= c.j;
        }
        if (b >= 0) {
          A[b]![b]! += c.g;
          A[b]![n]! += c.j;
        }
        if (a >= 0 && b >= 0) {
          A[a]![b]! -= c.g;
          A[b]![a]! -= c.g;
        }
      }
      // Gaussian elimination with partial pivoting
      for (let k = 0; k < n; k++) {
        let p = k;
        for (let r = k + 1; r < n; r++) if (Math.abs(A[r]![k]!) > Math.abs(A[p]![k]!)) p = r;
        const t = A[k]!;
        A[k] = A[p]!;
        A[p] = t;
        const piv = A[k]![k]!;
        if (Math.abs(piv) < 1e-18) continue;
        for (let r = k + 1; r < n; r++) {
          const f = A[r]![k]! / piv;
          if (f === 0) continue;
          for (let q = k; q <= n; q++) A[r]![q]! -= f * A[k]![q]!;
        }
      }
      for (let k = n - 1; k >= 0; k--) {
        let s = A[k]![n]!;
        for (let q = k + 1; q < n; q++) s -= A[k]![q]! * x[q]!;
        const piv = A[k]![k]!;
        x[k] = Math.abs(piv) < 1e-18 ? 0 : s / piv;
      }
      let changed = false;
      for (const c of this.comps) {
        if (c.type !== 'diode') continue;
        const v = (c.n1 > 0 ? x[c.n1 - 1]! : 0) - (c.n2 > 0 ? x[c.n2 - 1]! : 0);
        const want = c.on ? c.g * v + c.j > 0 : v > c.Vf;
        if (want !== c.on) {
          c.on = want;
          changed = true;
        }
      }
      if (!changed) break;
    }
    this.volt[0] = 0;
    for (let k = 0; k < n; k++) this.volt[k + 1] = x[k]!;
    for (const c of this.comps) {
      c.v = this.volt[c.n1]! - this.volt[c.n2]!;
      c.i = c.g * c.v + c.j;
    }
  }
}
