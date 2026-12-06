// A fifth helping: the sky, the edges of the world, and a few more under the belts.
import { COMIC, IMPACT, MONO, R, T, bubble, burst, circ, em, guy, noise, seq, sfx, tone, txt } from './engine';
import { add, nudge } from './memes';
import { frame, wob, ease } from './kit';

add({
  id: 'sleigh', icon: '🛷', x: 0, y: 150, w: 170, h: 50, always: true,
  draw(c, m, a) {
    const x = ((T.now * 55 + 2600) % 4800) + 40; // always over the world, so it can always be caught
    const y = 190 + Math.sin(T.now * 0.7) * 14;
    m.x = x - 20; m.y = y - 28;
    for (let i = 0; i < 3; i++) em(c, '🐕', x + 70 + i * 28, y - 4 + Math.sin(T.now * 6 + i) * 3, 18, 0, true);
    c.strokeStyle = '#c9a66b'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x + 18, y - 2); c.lineTo(x + 130, y - 2); c.stroke();
    em(c, '🛷', x, y, 26, 0, true); em(c, '🎅', x - 2, y - 12, 16); em(c, '🎁', x - 16, y - 8, 10);
    if (a < 5) txt(c, 'HO HO HODL. MUCH SLEIGH.', x + 60, y - 34, 7, '#fff', IMPACT, 'center', '#000');
  },
  click(m) { burst(m.x + 20, m.y + 30, '🎁', 6, 12, 70); for (let i = 0; i < 8; i++) tone(1800 + (i % 2) * 400, 0.05, 'sine', 0.15, undefined, i * 0.09); },
});
add({
  id: 'spacecar', icon: '🚘', x: 0, y: 0, w: 60, h: 40, always: true,
  draw(c, m, a) {
    const x = 3300 + Math.cos(T.now * 0.05) * 1300;
    const y = 150 + Math.sin(T.now * 0.1) * 40;
    m.x = x - 30; m.y = y - 20;
    c.save(); c.translate(x, y); c.rotate(T.now * 0.15); em(c, '🏎️', 0, 0, 26); em(c, '🧑‍🚀', 0, -8, 10); c.restore();
    if (a < 5) txt(c, "DON'T PANIC", x, y - 26, 7, '#ff5f5f', IMPACT, 'center', '#000');
  },
  click() { tone(110, 2, 'sine', 0.2, 55); },
});
add({
  id: 'sharknado', icon: '🦈', x: 4085, y: 60, w: 90, h: 130,
  draw(c, m, a) {
    const sp = a < 6 && m.n > 0 ? 9 : 2.5;
    for (let i = 0; i < 8; i++) {
      const w = 50 - i * 5; const y = 70 + i * 14; const dx = Math.sin(T.now * 3 + i * 0.6) * (3 + i);
      c.fillStyle = `rgba(150,160,180,${0.5 - i * 0.03})`; c.beginPath(); c.ellipse(4130 + dx, y, w / 2 + 6, 6, 0, 0, 7); c.fill();
    }
    for (let i = 0; i < 4; i++) { const p = T.now * sp + i * 1.6; const r = 40 - i * 8; em(c, '🦈', 4130 + Math.cos(p) * r, 82 + i * 26 + Math.sin(p * 2) * 3, 12 + (Math.sin(p) > 0 ? 3 : 0), 0, Math.sin(p) > 0); }
    if (a < 5 && m.n > 0) txt(c, 'ENOUGH SAID', 4130, 52, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { noise(1.5, 0.4, 400); tone(80, 1.5, 'sawtooth', 0.15, 160); },
});
add({
  id: 'endofinternet', icon: '🔚', x: 4850, y: 1560, w: 130, h: 70,
  draw(c, _m, a) {
    R(c, 4912, 1600, 4, 34, '#6b4a2e'); frame(c, 4862, 1566, 104, 38, '#ffd23f', '#111');
    txt(c, 'END OF THE INTERNET', 4914, 1578, 7.5, '#111', IMPACT);
    txt(c, a < 5 ? 'you have seen all of it.' : 'please turn around', 4914, 1589, 5, '#111', MONO);
    txt(c, a < 5 ? 'go outside.' : '← ← ←', 4914, 1597, 5, '#111', MONO);
  },
  click() { sfx.sad(); },
});
add({
  id: 'firstworld', icon: '😭', x: 636, y: 626, w: 76, h: 74,
  draw(c, m, a) {
    frame(c, 640, 630, 68, 56, '#8ecae6', '#fff');
    em(c, a < 3 && m.n > 0 ? '😭' : '😢', 674, 656, 30);
    const q = ['my factory makes\ntoo many memes', 'the free memes\nload slowly', 'I found a meme\nI had already seen'];
    (q[m.n % 3] ?? '').split('\n').forEach((l, i) => txt(c, l.toUpperCase(), 674, 634 + i * 46, 5.2, '#fff', IMPACT, 'center', '#000'));
    txt(c, 'first world problems', 674, 694, 4.6, '#c9c4d6', COMIC);
  },
  click() { seq([64, 63, 62, 61], 0.3, 'sine', 0.2); },
});
add({
  id: 'geyser', icon: '🥤', x: 2770, y: 852, w: 80, h: 48, front: true,
  draw(c, m, a) {
    em(c, '🥤', 2810, 886, 22); em(c, '🍬', 2832, 892, 9);
    if (m.n === 0 || a > 3.5) return;
    const k = a < 0.4 ? a / 0.4 : a > 2.6 ? 1 - (a - 2.6) / 0.9 : 1;
    const h = 150 * ease(k);
    c.fillStyle = 'rgba(190,120,60,0.75)'; c.beginPath(); c.moveTo(2806, 874); c.lineTo(2814, 874); c.lineTo(2822 + wob(30, 3), 874 - h); c.lineTo(2798 + wob(27, 3), 874 - h); c.fill();
    for (let i = 0; i < 10; i++) { const p = (T.now * 2 + i * 0.1) % 1; circ(c, 2810 + Math.sin(i * 7) * (10 + p * 26), 874 - h + p * p * 60, 2, 'rgba(230,180,120,0.8)'); }
    txt(c, 'SCIENCE!', 2810, 846, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { nudge('icebucket', 0.5); nudge('flextape', 0.9); noise(2.6, 0.4, 3000, 0, 'highpass'); tone(200, 0.4, 'sawtooth', 0.2, 900); },
});
add({
  id: 'unboxing', icon: '📦', x: 3486, y: 552, w: 110, h: 48,
  draw(c, m, a) {
    const st = m.n === 0 ? 0 : Math.min(4, Math.floor(a / 0.8) + 1);
    guy(c, 3508, 600, { s: 0.95, shirt: '#457b9d', ra: m.n > 0 && a < 3.6 ? 1.6 + wob(14, 0.4) : 0.4 });
    em(c, '📱', 3530, 566, 8);
    for (let i = st; i < 4; i++) { const s = 34 - i * 8; R(c, 3560 - s / 2, 598 - s, s, s, ['#b08968', '#c9a27c', '#ddb892', '#e6ccb2'][i] ?? '#b08968'); R(c, 3560 - 1, 598 - s, 2, s, 'rgba(0,0,0,0.2)'); }
    if (st >= 4) em(c, '🧸', 3560, 590, 8);
    if (m.n > 0 && a < 5) bubble(c, ['', 'what is up guys', 'a smaller box!', 'smash that like', 'so tiny. 10/10'][st] ?? '', 3524, 552, 5.5);
  },
  click() { for (let i = 0; i < 4; i++) noise(0.1, 0.3, 1200 + i * 500, i * 0.8); },
});
add({
  id: 'asmr', icon: '🎙️', x: 2790, y: 552, w: 100, h: 48,
  draw(c, _m, a) {
    guy(c, 2816, 600, { s: 0.95, shirt: '#cdb4db', hair: '#ffafcc', ra: a < 6 ? 1.5 + wob(18, 0.15) : 0.5 });
    em(c, '🎙️', 2846, 580, 18); em(c, '🧽', 2832, 574 + (a < 6 ? wob(18, 1.5) : 0), 8);
    if (a < 6) txt(c, ['*tapping*', '*whispers* hello', '*crinkle*', '*mouth sounds*'][Math.floor(a / 1.5) % 4] ?? '', 2840, 554, 5, '#c9c4d6', COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 14; i++) noise(0.03, 0.12, 5000 + (i % 3) * 1500, i * 0.11 + (i % 2) * 0.03, 'highpass'); },
});
