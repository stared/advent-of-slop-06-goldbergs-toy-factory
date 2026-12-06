// Small shared props for drawing rooms.
import { type C2D, IMPACT, R, T, txt } from './engine';

/** A catwalk with a railing; people stand on y. */
export function plat(c: C2D, x: number, y: number, w: number) {
  R(c, x, y, w, 5, '#3a3b48');
  R(c, x, y, w, 1, '#7a7c92');
  for (let px = x; px <= x + w; px += 30) R(c, px, y - 14, 1, 14, '#55576a');
  R(c, x, y - 14, w, 1, '#55576a');
  for (let px = x + 12; px < x + w; px += 90) { R(c, px, y + 5, 3, 8, '#2c2d38'); }
}
export function sign(c: C2D, s: string, x: number, y: number, size = 8, bg = '#1a1226', fg = '#ffd23f', font = IMPACT) {
  c.font = `${size}px ${font}`;
  const w = c.measureText(s).width + size;
  R(c, x - w / 2, y - size * 0.8, w, size * 1.6, bg);
  txt(c, s, x, y + 0.5, size, fg, font);
}
export function frame(c: C2D, x: number, y: number, w: number, h: number, bg: string, edge = '#c9a66b') {
  R(c, x - 2, y - 2, w + 4, h + 4, edge);
  R(c, x, y, w, h, bg);
}
export function stone(c: C2D, x: number, y: number, w = 30, h = 40) {
  c.fillStyle = '#8b8fa3';
  c.beginPath();
  c.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 0, 0]);
  c.fill();
  R(c, x - w / 2, y - 4, w, 4, '#6c7086');
  R(c, x - w / 2 - 3, y - 2, w + 6, 3, '#e6eef8');
}
export const wob = (speed = 3, amp = 1, ph = 0) => Math.sin(T.now * speed + ph) * amp;
export const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** A larger figure with a readable face: where the head points, the eyes, the brows and the mouth carry the meme. */
export interface PO {
  s?: number; shirt?: string; pants?: string; skin?: string; hair?: string; long?: boolean; dress?: boolean; bald?: boolean;
  /** where the feet point and where the head points: -1 left, 0 at us, 1 right */
  body?: number; head?: number;
  brow?: 'up' | 'angry' | 'flat' | 'sad'; mouth?: 'o' | 'smile' | 'open' | 'flat' | 'frown' | 'grin';
  /** arm angles from hanging down: ra swings to the right, la to the left */
  ra?: number; la?: number; cap?: string; walk?: number; lean?: number; sit?: boolean;
  /** head size: above 1 for a billboard face that must read from afar */
  hs?: number;
}
export function person(c: C2D, x: number, y: number, o: PO = {}) {
  // the same blocks as the workers, only bigger, so that a face fits: all rectangles, no curves
  const s = o.s ?? 1; const h = o.head ?? 0; const b = o.body ?? 0;
  const skin = o.skin ?? '#f1c27d'; const shirt = o.shirt ?? '#3d5a80'; const hair = o.hair ?? '#3a2a1a';
  const ink = '#1b1b22';
  c.save(); c.translate(x, y); c.scale(s, s); if (o.lean) c.rotate(o.lean);
  const wk = o.walk !== undefined ? Math.sin(o.walk) * 2.5 : 0;
  const legC = o.dress ? skin : o.pants ?? '#2a2f45';
  if (o.sit) { R(c, b < 0 ? -15 : -5, -20, 20, 5, legC); R(c, b < 0 ? -15 : 10, -20, 5, 20, legC); R(c, b < 0 ? -18 : 10, -2, 8, 2, ink); }
  else {
    R(c, -6 - wk, -20, 5, 20, legC); R(c, 1 + wk, -20, 5, 20, legC);
    R(c, -6 - wk + (b < 0 ? -2 : 0), -2, 5 + (b !== 0 ? 2 : 0), 2, ink); R(c, 1 + wk + (b < 0 ? -2 : 0), -2, 5 + (b !== 0 ? 2 : 0), 2, ink);
  }
  const hs = o.hs ?? 1;
  const big = () => { c.save(); c.translate(0, -43); c.scale(hs, hs); c.translate(0, 43); };
  big();
  if (o.long) { if (h === 0) { R(c, -11, -58, 5, 24, hair); R(c, 6, -58, 5, 24, hair); } else R(c, h > 0 ? -12 : 5, -58, 7, 26, hair); }
  c.restore();
  const arm = (px: number, a: number, dir: number) => { c.save(); c.translate(px, -39); c.rotate(-a * dir); R(c, -2, 0, 4, 13, shirt); R(c, -2, 13, 4, 4, skin); c.restore(); };
  arm(-6, o.la ?? 0.1, -1);
  if (o.dress) { R(c, -6, -42, 12, 10, shirt); R(c, -7, -32, 14, 7, shirt); R(c, -9, -25, 18, 7, shirt); R(c, -10, -18, 20, 7, shirt); }
  else R(c, -7, -42, 14, 23, shirt);
  arm(6, o.ra ?? 0.1, 1);
  big();
  R(c, -2, -44, 4, 3, skin);
  R(c, -8, -59, 16, 16, skin);
  if (h !== 0) R(c, h > 0 ? 8 : -10, -52, 2, 3, skin);
  if (!o.bald) { R(c, -8, -60, 16, 5, hair); if (h === 0) { R(c, -8, -56, 2, 5, hair); R(c, 6, -56, 2, 5, hair); } else R(c, h > 0 ? -8 : 3, -56, 5, 8, hair); }
  if (o.cap) { R(c, -8, -63, 16, 5, o.cap); R(c, h >= 0 ? 6 : -13, -59, 7, 2, o.cap); }
  const ex = h * 3;
  for (const dx of [-3.5, 3.5]) {
    R(c, ex + dx - 2, -54, 4, 4, '#fff'); R(c, ex + dx - 1 + h * 1.2, -53, 2, 2.4, ink);
    const inner = dx < 0 ? 1 : -1; // the half of the brow that is nearer the nose
    const by = o.brow === 'up' ? -57.5 : -56;
    const t = o.brow === 'angry' ? 1.4 : o.brow === 'sad' ? -1.4 : 0;
    R(c, ex + dx - 2 + (inner > 0 ? 0 : 2), by - t * 0.5, 2, 1.3, ink); R(c, ex + dx - 2 + (inner > 0 ? 2 : 0), by + t * 0.5, 2, 1.3, ink);
  }
  const mx = h * 3; const my = -47; const lip = '#7a2e2e';
  const mo = o.mouth ?? 'flat';
  if (mo === 'o') R(c, mx + h * 1.5 - 1.5, my - 1.5, 3, 3, lip);
  else if (mo === 'smile') { R(c, mx - 3, my, 6, 1.2, lip); R(c, mx - 4, my - 1.2, 1.2, 1.2, lip); R(c, mx + 2.8, my - 1.2, 1.2, 1.2, lip); }
  else if (mo === 'grin') { R(c, mx - 4, my - 2, 8, 4, lip); R(c, mx - 3, my - 1.2, 6, 1.6, '#fff'); }
  else if (mo === 'frown') { R(c, mx - 3, my - 1, 6, 1.2, lip); R(c, mx - 4, my + 0.2, 1.2, 1.2, lip); R(c, mx + 2.8, my + 0.2, 1.2, 1.2, lip); }
  else if (mo === 'open') { R(c, mx - 3, my - 2.2, 6, 4.4, lip); R(c, mx - 2, my - 2.2, 4, 1, '#fff'); R(c, mx - 4, my + 1.2, 1.2, 1.4, lip); R(c, mx + 2.8, my + 1.2, 1.2, 1.4, lip); }
  else R(c, mx - 2.5, my - 0.5, 5, 1.2, lip);
  c.restore();
  c.restore();
}
