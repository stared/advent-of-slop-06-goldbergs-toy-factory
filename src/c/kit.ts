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
