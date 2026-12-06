// The registry of memes: every clickable thing in the factory, and which have been found.
import { CAP } from './captions';
import { type C2D, IMPACT, T, cam, em, ink, sfx, txt, visible } from './engine';

export interface Meme {
  id: string; icon: string;
  x: number; y: number; w: number; h: number;
  found: boolean; t: number; n: number;
  /** Set by a click handler to say this click does not count as finding it (a wrong step of a combination). */
  hold?: boolean;
  /** A clickable thing that is neither a meme nor a control of the line: no brackets. */
  plain?: boolean;
  /** For a control: true while its setting stands in the way of the current order. */
  wrong?: () => boolean;
  count: boolean; front?: boolean; glow?: boolean; always?: boolean;
  enabled?: () => boolean;
  draw?: (c: C2D, m: Meme, a: number) => void;
  click?: (m: Meme, wx: number, wy: number) => void;
}
type Def = Pick<Meme, 'id' | 'icon' | 'x' | 'y' | 'w' | 'h'> & Partial<Meme>;

export const memes: Meme[] = [];
/** Shared moods that several memes react to. */
export const G = { bananaUntil: -1, musicUntil: -1, panicUntil: -1, glitchUntil: -1, friedUntil: -1, partyUntil: -1, greenUntil: -1, freezeUntil: -1, bucketAt: -99, dousedUntil: -1 };

const KEY = 'aos06c-found';
let saved: string[] = [];
try {
  saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[];
} catch {
  saved = [];
}

export function add(d: Def): Meme {
  const m: Meme = { found: saved.includes(d.id), t: -1e9, n: 0, count: true, ...d };
  memes.push(m);
  return m;
}
export const byId = (id: string) => memes.find((m) => m.id === id);
export const total = () => memes.filter((m) => m.count).length;
export const foundCount = () => memes.filter((m) => m.count && m.found).length;

export const onFound: ((m: Meme) => void)[] = [];
export function markFound(id: string) {
  const m = byId(id);
  if (!m || m.found || !m.count) return;
  m.found = true;
  sfx.ding();
  try {
    localStorage.setItem(KEY, JSON.stringify(memes.filter((x) => x.found).map((x) => x.id)));
  } catch { /* private mode */ }
  for (const f of onFound) f(m);
}
export function resetFound() {
  for (const m of memes) m.found = false;
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export function hit(wx: number, wy: number): Meme | undefined {
  // moving things pass over fixed things. When several are under the pointer, the one not found yet wins,
  // so nothing can hide another thing for good; otherwise the one drawn last
  let first: Meme | undefined;
  for (let i = memes.length - 1; i >= 0; i--) {
    const m = memes[i] as Meme;
    if (!m.click && !m.count) continue;
    if (m.enabled && !m.enabled()) continue;
    if (wx >= m.x && wx <= m.x + m.w && wy >= m.y && wy <= m.y + m.h) {
      if (m.count && !m.found && m.click) return m;
      first ??= m;
    }
  }
  if (first) return first;
  // a fat finger's worth of slack around small things: 10 screen pixels
  const pad = 10 / cam.z;
  for (let i = memes.length - 1; i >= 0; i--) {
    const m = memes[i] as Meme;
    if (!m.click && !m.count) continue;
    if (m.enabled && !m.enabled()) continue;
    if (wx >= m.x - pad && wx <= m.x + m.w + pad && wy >= m.y - pad && wy <= m.y + m.h + pad) return m;
  }
  return undefined;
}
export function trigger(m: Meme, wx = m.x + m.w / 2, wy = m.y + m.h / 2) {
  m.t = T.now;
  m.n++;
  m.hold = false;
  m.click?.(m, wx, wy);
  if (m.count && !m.hold) markFound(m.id);
}
/** Replays a meme's animation without counting it as found. */
export function nudge(id: string, delay = 0) {
  const m = byId(id);
  if (m) m.t = T.now + delay;
}
/** The wave: every meme does its thing in turn, left to right, once the toy is made. */
export const waveAt = { t: -99 };
export function wave(delay = 0, span = 4.5) {
  waveAt.t = T.now + delay;
  for (const m of memes) if (m.count && m.id !== 'goldberg') m.t = T.now + delay + ((m.x + m.w / 2) / 5000) * span;
}
export function clickAt(wx: number, wy: number) {
  const m = hit(wx, wy);
  if (m) trigger(m, wx, wy);
  return m;
}

const capT = new Map<string, [number, number]>();
/**
 * Draws one meme. It has no words until it is found; once found it keeps a caption for good: its own standing words,
 * or, when it has none at this moment, the line from the caption table, stamped on and then still.
 */
export function drawOne(c: C2D, m: Meme, a: number) {
  const rest = a < 0 || a > 5;
  ink.hush = m.count && !m.found && rest;
  const v0 = ink.v;
  m.draw?.(c, m, a < 0 ? 1e9 : a);
  ink.hush = false;
  if (!m.count || !m.found || ink.v !== v0) return;
  let cap = CAP[m.id] ?? m.id.toUpperCase();
  const foot = cap.startsWith('_');
  if (foot) cap = cap.slice(1);
  const lines = cap.split('\n');
  const len = Math.max(...lines.map((l) => l.length));
  const size = Math.max(5.4, Math.min(8, (m.w + 30) / (len * 0.5)));
  // the stamp: it lands a little too big and settles
  const st = capT.get(m.id);
  const t0 = st && T.now - st[1] < 0.2 ? st[0] : T.now;
  capT.set(m.id, [t0, T.now]);
  const k = Math.min(1, (T.now - t0) / 0.22);
  const sc = 1 + (1 - k) * (1 - k) * 0.6;
  const cx = m.x + m.w / 2; const cy = foot ? m.y + m.h + 2 + size / 2 : m.y + 4 - (lines.length - 1) * size * 0.5;
  c.save(); c.translate(cx, cy); c.scale(sc, sc); c.globalAlpha = Math.min(1, k * 2);
  lines.forEach((l, i) => txt(c, l, 0, (i - (lines.length - 1) / 2) * size * 1.08, size, '#fff', IMPACT, 'center', '#000'));
  c.restore();
}
export function drawMemes(c: C2D, layer: 'back' | 'front' | 'glow') {
  for (const m of memes) {
    if (!m.draw) continue;
    const l = m.glow ? 'glow' : m.front ? 'front' : 'back';
    if (l !== layer) continue;
    if (!m.always && !visible(m.x, m.y, m.w, m.h, 260)) continue;
    const a = T.now - m.t;
    // a meme has no words until it is found: the caption is what a click leaves behind for good.
    // While its own animation plays it may speak, so a wrong step of a combination can still give its clue
    drawOne(c, m, a);
    if (T.now < G.bananaUntil && m.count) em(c, '🍌', m.x + m.w + 4, m.y + m.h - 6, 10);
    const bad = m.wrong?.() ?? false;
    if ((!m.count || bad) && m.click && !m.plain) {
      // controls of the line wear pulsing corner brackets
      c.strokeStyle = bad ? `rgba(255,95,95,${0.6 + 0.4 * Math.sin(T.now * 8)})` : `rgba(255,210,63,${0.35 + 0.3 * Math.sin(T.now * 4)})`;
      c.lineWidth = bad ? 2 : 1.2;
      if (bad) em(c, '🧾', m.x + m.w + 2, m.y - 4 + Math.sin(T.now * 6) * 2, 11);
      const k = 6;
      const x0 = m.x - 2; const y0 = m.y - 2; const x1 = m.x + m.w + 2; const y1 = m.y + m.h + 2;
      c.beginPath();
      c.moveTo(x0, y0 + k); c.lineTo(x0, y0); c.lineTo(x0 + k, y0);
      c.moveTo(x1 - k, y0); c.lineTo(x1, y0); c.lineTo(x1, y0 + k);
      c.moveTo(x1, y1 - k); c.lineTo(x1, y1); c.lineTo(x1 - k, y1);
      c.moveTo(x0 + k, y1); c.lineTo(x0, y1); c.lineTo(x0, y1 - k);
      c.stroke();
    }
  }
}
