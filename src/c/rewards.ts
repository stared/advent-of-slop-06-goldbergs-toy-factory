// What the factory gains as the hunt goes on: fairy lights at a quarter, an aurora at half, a blimp at three quarters.
import { IMPACT, R, T, circ, em, txt } from './engine';
import { add, foundCount, total } from './memes';
import { BR, BX, ROOF } from './world';

const part = () => foundCount() / Math.max(1, total());
add({
  id: 'aurora', icon: '🌌', x: 0, y: 0, w: 5000, h: 300, count: false,
  draw(c) {
    if (part() < 0.5) return;
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = 0.16;
      c.fillStyle = ['#7dffb2', '#7df9ff', '#c77dff'][i] ?? '#fff';
      c.beginPath();
      c.moveTo(0, 120);
      for (let x = 0; x <= 5000; x += 100) c.lineTo(x, 60 + i * 26 + Math.sin(x * 0.003 + T.now * 0.4 + i * 2) * 34);
      for (let x = 5000; x >= 0; x -= 100) c.lineTo(x, 150 + i * 30 + Math.sin(x * 0.004 - T.now * 0.3 + i) * 40);
      c.fill();
    }
    c.globalAlpha = 1;
  },
});
add({
  id: 'fairylights', icon: '🎄', x: BX, y: ROOF - 40, w: BR - BX, h: 30, count: false,
  draw(c) {
    if (part() < 0.25) return;
    const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff5fa2'];
    for (let x = BX; x <= BR; x += 30) {
      const y = ROOF - 24 + Math.sin(((x - BX) / 120) * Math.PI) ** 2 * 7;
      const on = Math.sin(T.now * 3 + x * 0.7) > -0.3;
      c.globalAlpha = on ? 1 : 0.35;
      circ(c, x, y, 2.5, cols[(x / 30) % 5 | 0] ?? '#fff');
    }
    c.globalAlpha = 1;
  },
});
add({
  id: 'blimp', icon: '🎈', x: 0, y: 420, w: 10, h: 10, count: false, always: true,
  draw(c) {
    if (part() < 0.75) return;
    const x = 2400 + Math.sin(T.now * 0.07) * 1700;
    const y = 78 + Math.sin(T.now * 0.4) * 10;
    c.fillStyle = '#e0a800'; c.beginPath(); c.ellipse(x, y, 90, 32, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x, y - 6, 82, 22, 0, 0, 7); c.fill();
    R(c, x - 16, y + 30, 32, 9, '#6b4a2e');
    em(c, '🐕', x - 54, y - 2, 30, 0, true);
    txt(c, part() >= 1 ? 'MUCH FOUND. ALL MEME. WOW.' : 'SUCH HUNT. VERY CLOSE.', x + 18, y - 2, 9, '#3d2a1c', IMPACT);
  },
});
