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
}
export function person(c: C2D, x: number, y: number, o: PO = {}) {
  const s = o.s ?? 1; const h = o.head ?? 0; const b = o.body ?? 0;
  const skin = o.skin ?? '#f1c27d'; const shirt = o.shirt ?? '#3d5a80'; const hair = o.hair ?? '#3a2a1a';
  c.save(); c.translate(x, y); c.scale(s, s); if (o.lean) c.rotate(o.lean);
  const sw = o.walk !== undefined ? Math.sin(o.walk) * 0.35 : 0;
  // legs
  for (const [lx, k] of [[-4.5, 1], [0.5, -1]] as const) {
    c.save(); c.translate(lx + 2, o.sit ? -14 : -20); c.rotate(o.sit ? -b * 1.4 : sw * k);
    R(c, -2, 0, 4, o.sit ? 14 : 20, o.dress ? skin : o.pants ?? '#2b2d42'); R(c, -2 + (b < 0 ? -2.5 : 0), (o.sit ? 14 : 20) - 2.5, 4 + (b !== 0 ? 2.5 : 0), 2.5, '#1b1b22');
    c.restore();
  }
  if (o.long) { c.fillStyle = hair; c.beginPath(); c.roundRect(-8.5 - h * 4, -58, 17, 26, 6); c.fill(); }
  // body
  c.fillStyle = shirt;
  if (o.dress) { c.beginPath(); c.moveTo(-6, -42); c.lineTo(6, -42); c.lineTo(10, -11); c.lineTo(-10, -11); c.fill(); }
  else { c.beginPath(); c.roundRect(-7, -42, 14, 23, 3); c.fill(); }
  // arms
  c.lineCap = 'round'; c.lineWidth = 3.6;
  for (const [sx, ang, dir] of [[6, o.ra ?? 0.12, 1], [-6, o.la ?? 0.12, -1]] as const) {
    const ex = sx + Math.sin(ang) * 15 * dir; const ey = -39 + Math.cos(ang) * 15;
    c.strokeStyle = shirt; c.beginPath(); c.moveTo(sx, -39); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = skin; c.beginPath(); c.arc(ex, ey, 2.1, 0, 7); c.fill();
  }
  c.lineCap = 'butt';
  // head
  R(c, -2, -44, 4, 3, skin);
  c.fillStyle = skin; c.beginPath(); c.arc(0, -51, 8.5, 0, 7); c.fill();
  if (h !== 0) { c.beginPath(); c.arc(h * 8.6, -49.5, 1.6, 0, 7); c.fill(); }
  if (!o.bald) { c.fillStyle = hair; c.beginPath(); c.arc(-h * 1.8, -52.5, 8.9, Math.PI * (1.02 - h * 0.1), Math.PI * (1.98 - h * 0.1)); c.fill(); if (h !== 0) { c.beginPath(); c.arc(-h * 5, -51, 5.4, 0, 7); c.fill(); } }
  if (o.cap) { R(c, -8, -61, 16, 5.5, o.cap); R(c, h >= 0 ? 4 : -13, -57.5, 9, 2, o.cap); }
  const ex = h * 3.2;
  for (const dx of [-2.9, 2.9]) {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + dx, -51.5, 2, 0, 7); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(ex + dx + h * 0.9, -51.5, 1.05, 0, 7); c.fill();
    const inner = -Math.sign(dx);
    const by = o.brow === 'up' ? -56 : -54.6; const t = o.brow === 'angry' ? 1.5 : o.brow === 'sad' ? -1.3 : 0;
    c.strokeStyle = '#1b1b22'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ex + dx - inner * 2, by - t * 0.4); c.lineTo(ex + dx + inner * 2, by + t); c.stroke();
  }
  const mx = h * 3.4; const my = -46.2;
  c.strokeStyle = '#5a1f1f'; c.fillStyle = '#5a1f1f'; c.lineWidth = 0.9;
  const mo = o.mouth ?? 'flat';
  if (mo === 'o') { c.beginPath(); c.arc(mx + h * 1.2, my, 1.3, 0, 7); c.fill(); }
  else if (mo === 'smile') { c.beginPath(); c.arc(mx, my - 1.2, 2.6, 0.25, Math.PI - 0.25); c.stroke(); }
  else if (mo === 'grin') { c.beginPath(); c.arc(mx, my - 1.4, 3, 0, Math.PI); c.fill(); R(c, mx - 2.4, my - 1.4, 4.8, 1, '#fff'); }
  else if (mo === 'frown') { c.beginPath(); c.arc(mx, my + 1.8, 2.6, Math.PI + 0.3, -0.3); c.stroke(); }
  else if (mo === 'open') { c.beginPath(); c.ellipse(mx, my + 0.3, 2.2, 1.9, 0, 0, 7); c.fill(); R(c, mx - 1.5, my - 1.2, 3, 0.8, '#fff'); }
  else { c.beginPath(); c.moveTo(mx - 2, my); c.lineTo(mx + 2, my); c.stroke(); }
  c.restore();
}
