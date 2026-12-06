// Three formats that were missing: the stacked brains, the clasped arms, the curve with three faces.
import { COMIC, IMPACT, R, T, seq, sfx, tone, txt } from './engine';
import { add } from './memes';
import { frame } from './kit';

add({
  id: 'galaxybrain', icon: '🧠', x: 2932, y: 928, w: 100, h: 88,
  draw(c, m, a) {
    frame(c, 2934, 930, 96, 84, '#f4f1ea', '#12101c');
    const lines = ['make a toy', 'make a meme', 'a meme about the toy', 'a toy that makes memes'];
    const hot = m.n > 0 && a < 6 ? Math.min(3, Math.floor(a / 1.2)) : -1;
    for (let i = 0; i < 4; i++) {
      const y = 931 + i * 20.5;
      R(c, 2984, y, 45, 20, ['#0b1030', '#16308a', '#7a2d5a', '#0b3d91'][i] ?? '#000'); R(c, 2935, y + 20, 94, 0.8, '#12101c');
      txt(c, lines[i] ?? '', 2959.5, y + 10, Math.min(4.6, 62 / (lines[i] ?? '').length * 1.4), '#12101c', COMIC);
      // a head in profile, and in it a brain that glows more in every panel
      const hx = 3006; const hy = y + 11; const col = ['#3a5bd0', '#5a7cf0', '#f0a0b8', '#3ad0e0'][i] ?? '#fff';
      R(c, hx - 7, hy - 8, 14, 13, col + '55'); R(c, hx + 7, hy - 2, 2, 3, col + '55'); R(c, hx - 3, hy + 5, 7, 4, col + '55');
      const g = 1 + i * 0.9 + (hot === i ? Math.sin(T.now * 12) * 0.8 : 0);
      R(c, hx - 4 - g, hy - 6 - g, 9 + g * 2, 7 + g * 2, ['#4f6fe0', '#c77dff', '#ffffff', '#7df9ff'][i] ?? '#fff');
      R(c, hx - 4, hy - 6, 9, 7, ['#8ea2f0', '#f0b0ff', '#fff3b0', '#e0ffff'][i] ?? '#fff'); R(c, hx - 1, hy - 6, 1, 7, col); R(c, hx - 4, hy - 3, 9, 1, col);
      if (i === 3) for (let r = 0; r < 8; r++) { const an = r * 0.785 + T.now; R(c, hx + Math.cos(an) * 15 - 1, hy - 2 + Math.sin(an) * 8 - 1, 2, 2, '#e0ffff'); }
      if (hot === i) { c.strokeStyle = '#ffd23f'; c.lineWidth = 1.2; c.strokeRect(2935, y + 0.5, 94, 19.5); }
    }
  },
  click() { seq([60, 64, 67, 72, 76], 0.22, 'sine', 0.2); },
});
add({
  id: 'handshake', icon: '🤝', x: 2700, y: 1228, w: 96, h: 84,
  draw(c, m, a) {
    c.save(); c.translate(676, 298);
    frame(c, 2026, 932, 92, 80, '#4b5560', '#12101c');
    const sq = m.n > 0 && a < 1.5 ? Math.sin(a * 20) * 1.2 : 0;
    // one arm comes up from the left in a white sleeve, one from the right in a red sleeve; the hands clasp high in the middle
    const arm = (x0: number, y0: number, x1: number, y1: number, w: number, col: string) => { const n = 9; for (let i = 0; i <= n; i++) R(c, x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, col); };
    R(c, 2027, 968, 26, 43, '#f4f1ea'); R(c, 2093, 962, 24, 49, '#e63946');
    arm(2048, 996, 2064, 988, 15, '#6b3a26'); arm(2064, 988, 2071 + sq, 956, 12, '#6b3a26');
    arm(2096, 984, 2084, 990, 16, '#e8a27a'); arm(2084, 990, 2069 + sq, 958, 12, '#e8a27a');
    R(c, 2062 + sq, 940, 16, 18, '#e8a27a'); R(c, 2066 + sq, 944, 13, 14, '#6b3a26'); for (let i = 0; i < 4; i++) R(c, 2062 + sq, 942 + i * 4, 7, 2.6, '#f1b48c');
    txt(c, 'TOYMAKERS', 2046, 1005, 5, '#fff', IMPACT, 'center', '#000'); txt(c, 'MEMERS', 2100, 1005, 5, '#fff', IMPACT, 'center', '#000');
    txt(c, m.n > 0 && a < 5 ? 'IT BREAKS BY BOXING DAY' : 'SHIPPING IT ON DEC 24', 2072, 937, 4.6, '#fff', IMPACT, 'center', '#000');
    c.restore();
  },
  click() { tone(196, 0.4, 'sawtooth', 0.18); tone(294, 0.5, 'sawtooth', 0.14, undefined, 0.1); sfx.clunk(); },
});
add({
  id: 'bellcurve', icon: '🔔', x: 2128, y: 930, w: 100, h: 84,
  draw(c, m, a) {
    frame(c, 2130, 932, 96, 80, '#f4f1ea', '#12101c');
    // the curve, in steps
    for (let i = 0; i < 30; i++) { const u = (i - 14.5) / 5.2; const h = Math.round(34 * Math.exp(-u * u / 2)) + 1; R(c, 2134 + i * 2.95, 1004 - h, 3, h, '#74b3e8'); }
    R(c, 2133, 1004, 90, 1, '#12101c');
    const say = m.n > 0 && a < 6;
    // left: a simple soul. middle: glasses and tears. right: a hood. The two ends agree
    R(c, 2136, 978, 12, 12, '#f4f1ea'); c.strokeStyle = '#12101c'; c.lineWidth = 0.7; c.strokeRect(2136, 978, 12, 12); R(c, 2139, 982, 1.5, 1.5, '#12101c'); R(c, 2144, 983, 1.5, 1.5, '#12101c'); R(c, 2140, 986.5, 5, 1, '#12101c');
    R(c, 2172, 948, 13, 13, '#f4f1ea'); c.strokeRect(2172, 948, 13, 13); R(c, 2172, 946, 13, 3, '#8a5a3a'); c.strokeRect(2173.5, 951, 4, 4); c.strokeRect(2179.5, 951, 4, 4); R(c, 2175, 955, 1.2, 5, '#7df9ff'); R(c, 2181, 955, 1.2, 5, '#7df9ff'); R(c, 2175.5, 958, 6, 2, '#12101c'); R(c, 2176, 958.5, 5, 0.8, '#fff');
    R(c, 2206, 974, 16, 18, '#8a5a3a'); R(c, 2209, 978, 10, 10, '#f4f1ea'); R(c, 2209, 978, 10, 3, '#12101c'); R(c, 2211, 982.5, 2, 1.2, '#12101c'); R(c, 2215, 982.5, 2, 1.2, '#12101c'); R(c, 2212, 986, 4, 0.8, '#12101c');
    if (say) { txt(c, 'just click it', 2146, 973, 3.8, '#12101c', COMIC); txt(c, 'NOOO you must find all 277 in order', 2178, 941, 3.4, '#12101c', COMIC); txt(c, 'just click it', 2209, 969, 3.8, '#12101c', COMIC); }
  },
  click() { seq([55, 79, 55], 0.2, 'triangle', 0.2); },
});
