// Small synthesised sounds. The audio context starts on the first click.

export class Sfx {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  muted = false;

  start(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    const c = this.ctx;
    if (!c || !this.out || this.muted) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, f0: number, f1: number, delay = 0): void {
    const c = this.ctx;
    if (!c || !this.out || this.muted) return;
    const t = c.currentTime + delay;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out);
    s.start(t);
  }

  place(d: number): void {
    this.tone(520 + d * 60, 700 + d * 60, 0.06, 'triangle', 0.18);
  }
  erase(): void {
    this.tone(300, 140, 0.08, 'triangle', 0.16);
  }
  /** A music box: one soft note per tick, from a tune that belongs to the level. */
  tick(n: number, seed = 0, sour = false): void {
    seed = Math.abs(Math.floor(seed));
    n = Math.abs(Math.floor(n));
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const tune = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 7, 5, 4, 2];
    const step = (tune[(n + seed * 3) % tune.length] ?? 0) + (seed % 3);
    const semi = (scale[step % scale.length] ?? 0) + (sour ? Math.random() * 3 - 1.5 : 0);
    const f = 523.25 * Math.pow(2, (semi + [0, 3, -2, 5, 2, -4, 7, 0][seed % 8]!) / 12);
    this.tone(f, f, 0.5, 'sine', 0.05);
    this.tone(f * 4, f * 4, 0.12, 'sine', 0.012);
    if (n % 4 === 0) this.tone(f / 2, f / 2, 0.6, 'triangle', 0.03);
  }
  /** Smaller toys ring higher, bigger ones lower. */
  deliver(e: number): void {
    const f = 523.25 * Math.pow(2, e / 2);
    this.tone(f, f, 0.5, 'sine', 0.3);
    this.tone(f * 1.5, f * 1.5, 0.4, 'sine', 0.16, 0.07);
    this.tone(f * 3, f * 3, 0.2, 'sine', 0.05, 0.02);
  }
  reject(): void {
    this.tone(150, 90, 0.22, 'sawtooth', 0.14);
    this.tone(157, 95, 0.22, 'square', 0.06);
  }
  nest(): void {
    this.tone(300, 620, 0.09, 'sine', 0.25);
    this.tone(620, 880, 0.12, 'triangle', 0.16, 0.08);
  }
  jam(): void {
    this.noise(0.18, 0.2, 2400, 500);
    this.tone(90, 70, 0.2, 'square', 0.1);
  }
  paint(): void {
    this.noise(0.22, 0.12, 900, 3200);
  }
  shrink(): void {
    this.tone(500, 1500, 0.14, 'sine', 0.14);
  }
  grow(): void {
    this.tone(700, 180, 0.2, 'sine', 0.18);
  }
  tin(): void {
    this.tone(900, 110, 0.35, 'sine', 0.2);
    this.noise(0.35, 0.08, 4000, 300);
  }
  tout(): void {
    this.tone(110, 900, 0.3, 'sine', 0.2);
    this.noise(0.3, 0.08, 300, 4000);
  }
  zoom(dir: number): void {
    if (dir > 0) this.tone(220, 660, 0.35, 'sine', 0.1);
    else this.tone(660, 220, 0.35, 'sine', 0.1);
  }
  paradox(): void {
    for (let i = 0; i < 6; i++) {
      this.tone(80 + Math.random() * 900, 60 + Math.random() * 900, 0.07, 'square', 0.09, i * 0.06);
      this.noise(0.05, 0.1, 500 + Math.random() * 4000, 800, i * 0.06);
    }
  }
  win(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, f, 0.5, 'triangle', 0.22, i * 0.09);
      this.tone(f * 2, f * 2, 0.3, 'sine', 0.08, i * 0.09);
    });
  }
  /** Closing time. */
  bell(): void {
    this.tone(784, 784, 0.9, 'sine', 0.1);
    this.tone(1568, 1568, 0.5, 'sine', 0.04);
    this.tone(587, 587, 1.1, 'sine', 0.08, 0.28);
  }
  ui(): void {
    this.tone(700, 900, 0.05, 'sine', 0.12);
  }
}
