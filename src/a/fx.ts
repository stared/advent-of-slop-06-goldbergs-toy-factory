// Particles, screen shake, slow motion and sound.

export interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  grav: number;
  kind: 'dot' | 'smoke' | 'confetti' | 'spark';
  rot: number;
}

export const parts: P[] = [];
export let shake = 0;
export let timeScale = 1;
let slowUntil = 0;
let slowTo = 1;
let clock = 0;

export function resetFx(): void {
  parts.length = 0;
  shake = 0;
  timeScale = 1;
  slowUntil = 0;
  setHum(0, 0);
  setRoll(0);
}

export function addShake(v: number): void {
  shake = Math.min(0.03, shake + v);
}

export function slow(to: number, seconds: number): void {
  slowTo = to;
  slowUntil = clock + seconds;
}

/** where the stage that is spawning stands in the long machine */
let originX = 0;
export function setOrigin(x: number): void {
  originX = x;
}
export function spawn(kind: P['kind'], x: number, y: number, n: number, speed: number, color: string, size = 0.008, life = 0.6, grav = -3, up = 0): void {
  if (parts.length > 900) return;
  x += originX;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + up, life: life * (0.6 + Math.random() * 0.6), max: life, color, size: size * (0.6 + Math.random() * 0.8), grav, kind, rot: Math.random() * 6 });
  }
}

/** real-time update */
export function updateFx(dt: number): void {
  clock += dt;
  const target = clock < slowUntil ? slowTo : 1;
  timeScale += (target - timeScale) * Math.min(1, dt * 10);
  shake *= Math.exp(-dt * 9);
  const sdt = dt * Math.max(0.3, timeScale);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]!;
    p.life -= sdt;
    if (p.life <= 0) {
      parts[i] = parts[parts.length - 1]!;
      parts.pop();
      continue;
    }
    p.vy += p.grav * sdt;
    if (p.kind === 'smoke' || p.kind === 'confetti') {
      p.vx *= 1 - 2 * sdt;
      p.vy *= 1 - 2 * sdt;
    }
    p.x += p.vx * sdt;
    p.y += p.vy * sdt;
    p.rot += sdt * 8;
  }
}

export function drawFx(c: CanvasRenderingContext2D): void {
  for (const p of parts) {
    const k = Math.max(0, p.life / p.max);
    c.globalAlpha = p.kind === 'smoke' ? k * 0.45 : Math.min(1, k * 2);
    c.fillStyle = p.color;
    if (p.kind === 'confetti') {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillRect(-p.size, -p.size * 0.5 * Math.cos(p.rot * 1.7), p.size * 2, p.size * Math.cos(p.rot * 1.7));
      c.restore();
    } else {
      const s = p.kind === 'smoke' ? p.size * (2.5 - 1.5 * k) : p.size * (0.4 + 0.6 * k);
      c.beginPath();
      c.arc(p.x, p.y, s, 0, 7);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}

// ---------- sound ----------
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let humOsc: OscillatorNode | null = null;
let humGain: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let rollGain: GainNode | null = null;
export let muted = false;

export function initAudio(): void {
  if (ac) {
    if (ac.state === 'suspended') void ac.resume();
    return;
  }
  try {
    ac = new AudioContext();
  } catch {
    return;
  }
  master = ac.createGain();
  master.gain.value = 0.8;
  master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  humOsc = ac.createOscillator();
  humOsc.type = 'sawtooth';
  humGain = ac.createGain();
  humGain.gain.value = 0;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 500;
  humOsc.connect(lp).connect(humGain).connect(master);
  humOsc.start();
  const rs = ac.createBufferSource();
  rs.buffer = noiseBuf;
  rs.loop = true;
  const rl = ac.createBiquadFilter();
  rl.type = 'lowpass';
  rl.frequency.value = 260;
  rollGain = ac.createGain();
  rollGain.gain.value = 0;
  rs.connect(rl).connect(rollGain).connect(master);
  rs.start();
}

let rollAt = 0;
let rollVol = 0;
export function setRoll(vol: number): void {
  if (!ac || !rollGain) return;
  // called every physics step: only touch the audio graph a few dozen times a second
  const now = performance.now();
  if (vol === rollVol || (now - rollAt < 30 && vol !== 0)) return;
  rollAt = now;
  rollVol = vol;
  rollGain.gain.setTargetAtTime(vol, ac.currentTime, 0.04);
}

export function setMuted(m: boolean): void {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.8;
}

let humAt = 0;
let humVol = 0;
export function setHum(freq: number, vol: number): void {
  if (!ac || !humOsc || !humGain) return;
  const now = performance.now();
  if ((vol === 0 && humVol === 0) || (now - humAt < 30 && vol !== 0)) return;
  humAt = now;
  humVol = vol;
  humOsc.frequency.setTargetAtTime(Math.max(20, freq), ac.currentTime, 0.03);
  humGain.gain.setTargetAtTime(vol, ac.currentTime, 0.03);
}

let lastClick = 0;
/** short filtered noise burst: impacts */
export function click(vol: number, freq = 1200, dur = 0.05): void {
  if (!ac || !master || !noiseBuf) return;
  const now = ac.currentTime;
  if (now - lastClick < 0.012) return;
  lastClick = now;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.playbackRate.value = 0.6 + Math.random() * 0.8;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = 1.2;
  const g = ac.createGain();
  g.gain.setValueAtTime(Math.min(1, vol), now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp).connect(g).connect(master);
  src.start(now, Math.random() * 0.5, dur + 0.02);
}

export function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, delay = 0, slideTo = 0): void {
  if (!ac || !master) return;
  const now = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(vol, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
  o.connect(g).connect(master);
  o.start(now);
  o.stop(now + dur + 0.05);
}

export function whoosh(dur: number, vol: number, f0 = 400, f1 = 3000): void {
  if (!ac || !master || !noiseBuf) return;
  const now = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(f0, now);
  bp.frequency.exponentialRampToValueAtTime(f1, now + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.exponentialRampToValueAtTime(vol, now + dur * 0.2);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp).connect(g).connect(master);
  src.start(now);
  src.stop(now + dur + 0.05);
}

export function jingle(): void {
  const notes = [523, 659, 784, 1047, 784, 1047, 1319];
  notes.forEach((f, i) => {
    tone(f, 0.35, 'triangle', 0.18, i * 0.09);
    tone(f * 2, 0.2, 'sine', 0.05, i * 0.09);
  });
}

/** the bell over the gift box */
export function bell(): void {
  tone(1318, 1.6, 'sine', 0.16, 0, 1318);
  tone(2637, 1.2, 'sine', 0.06, 0.01, 2637);
  tone(1318, 1.4, 'sine', 0.12, 0.45, 1318);
}
/** 'none' until the first gesture has made the audio context */
export function audioState(): string {
  return ac ? ac.state : 'none';
}
/** For the tests, which cannot hear: each effect rendered offline, with its peak, its loudness and how long it sounds. */
export async function renderEffects(): Promise<{ name: string; peak: number; rms: number; dur: number }[]> {
  const out: { name: string; peak: number; rms: number; dur: number }[] = [];
  const list: [string, () => void][] = [
    ['click', () => click(0.7, 900, 0.05)],
    ['tone', () => tone(660, 0.2)],
    ['whoosh', () => whoosh(0.5, 0.3)],
    ['jingle', jingle],
    ['bell', bell],
    ['hum', () => setHum(70, 0.1)],
    ['roll', () => setRoll(0.2)],
  ];
  const keep = { ac, master, noiseBuf, humOsc, humGain, rollGain };
  for (const [name, play] of list) {
    const off = new OfflineAudioContext(1, 44100 * 3, 44100);
    ac = null;
    const real = window.AudioContext;
    (window as unknown as { AudioContext: unknown }).AudioContext = function () {
      return off;
    };
    initAudio(); // the same graph as in the page, on the offline context
    (window as unknown as { AudioContext: unknown }).AudioContext = real;
    lastClick = -1;
    rollAt = humAt = 0;
    rollVol = humVol = -1;
    play();
    const d = (await off.startRendering()).getChannelData(0);
    let peak = 0;
    let sum = 0;
    let n = 0;
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const v = Math.abs(d[i]!);
      if (v > peak) peak = v;
      if (v > 0.002) {
        sum += v * v;
        n++;
        last = i;
      }
    }
    out.push({ name, peak, rms: n ? Math.sqrt(sum / n) : 0, dur: last / 44100 });
  }
  ({ ac, master, noiseBuf, humOsc, humGain, rollGain } = keep);
  return out;
}
