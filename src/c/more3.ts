// A third helping: posters, notices and oddities.
import { COMIC, IMPACT, MONO, R, T, bubble, circ, em, guy, noise, rnd, seq, sfx, shake, tone, txt } from './engine';
import { add, nudge } from './memes';
import { frame, sign, stone, wob, ease } from './kit';

add({
  id: 'loading99', icon: '⏳', x: 796, y: 946, w: 96, h: 44,
  draw(c, m, a) {
    frame(c, 800, 950, 88, 36, '#f4f1ea', '#222');
    const k = m.n === 0 ? 0.99 : Math.min(0.99, a / 2.5);
    R(c, 806, 968, 76, 8, '#c9c4d6'); R(c, 806, 968, 76 * k, 8, '#2a9d8f');
    txt(c, `loading… ${Math.floor(k * 100)}%`, 844, 960, 6, '#111', MONO);
    if (m.n > 0 && a > 2.5 && a < 7) txt(c, 'any second now'.slice(0, Math.floor((a - 2.5) * 6)), 844, 981, 5, '#6c7086', COMIC);
  },
  click() { for (let i = 0; i < 5; i++) tone(500 + i * 80, 0.05, 'square', 0.15, undefined, i * 0.5); },
});
add({
  id: 'gitfire', icon: '🧯', x: 1722, y: 940, w: 74, h: 86,
  draw(c, _m, a) {
    frame(c, 1726, 944, 66, 52, '#f4f1ea', '#e63946');
    txt(c, 'IN CASE OF FIRE', 1759, 951, 5.5, '#e63946', IMPACT);
    ['1. git commit', '2. git push', '3. leave building'].forEach((l, i) => txt(c, l, 1730, 962 + i * 9, 5, i < Math.floor(a * 2) || a > 6 ? '#111' : '#aaa', MONO, 'left'));
    em(c, '🧯', 1763, 1012, 16, a < 0.6 ? wob(40, 0.2) : 0);
  },
  click() { for (let i = 0; i < 3; i++) tone(700, 0.06, 'square', 0.2, undefined, i * 0.5); },
});
add({
  id: 'rubberduck', icon: '🦆', x: 3622, y: 1148, w: 120, h: 52,
  draw(c, m, a) {
    R(c, 3660, 1178, 60, 4, '#6b4a2e'); R(c, 3664, 1182, 3, 18, '#6b4a2e'); R(c, 3714, 1182, 3, 18, '#6b4a2e');
    em(c, '💻', 3676, 1168, 16); em(c, '🦆', 3704, 1168 + (a < 0.4 ? -4 : 0), 14, 0, true);
    guy(c, 3640, 1200, { s: 1.05, shirt: '#264653', ra: a < 5 ? 1.6 + wob(6, 0.3) : 0.8 });
    const q = ['…so the bug must be in—\nOH.', 'and then the meme is null\nbecause… wait.', 'you are the best\ncolleague I have'];
    if (a < 5) bubble(c, q[(m.n - 1) % 3] ?? '', 3650, 1152, 5.5);
  },
  click() { nudge('ackchyually', 1.0); nudge('hackerman', 1.4); tone(900, 0.08, 'sine', 0.3, 1300); tone(900, 0.08, 'sine', 0.3, 1300, 0.12); },
});
add({
  id: 'leet', icon: '⏰', x: 2836, y: 616, w: 90, h: 36,
  draw(c, _m, a) {
    const d = new Date();
    const real = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const s = a < 3 ? (Math.floor(a * 2) % 2 ? '13:37' : '04:20') : real;
    R(c, 2840, 620, 82, 28, '#111'); R(c, 2840, 620, 82, 2, '#555');
    c.shadowColor = '#f00'; c.shadowBlur = 6;
    txt(c, Math.sin(T.now * 3) > 0 || a < 3 ? s : s.replace(':', ' '), 2881, 634.5, 16, '#ff3b3b', MONO);
    c.shadowBlur = 0;
    if (real === '13:37' || real === '04:20' || real === '16:20') em(c, '👌', 2930, 634, 12);
  },
  click() { tone(880, 0.1, 'square', 0.2); tone(880, 0.1, 'square', 0.2, undefined, 0.2); },
});
add({
  id: 'hiring', icon: '📄', x: 606, y: 326, w: 80, h: 64,
  draw(c, _m, a) {
    frame(c, 610, 330, 72, 56, '#f4f1ea', '#222');
    txt(c, 'NOW HIRING', 646, 339, 8, '#e63946', IMPACT);
    ['junior meme operator', '• entry level', '• 10 yrs exp in', '  a 3-year-old meme', '• pay: exposure'].forEach((l, i) => txt(c, l, 614, 350 + i * 7, 4.5, '#111', MONO, 'left'));
    if (a < 3) em(c, '🤡', 672, 376, 12 + Math.sin(a * 10) * 2);
  },
  click() { seq([67, 66, 65, 64, 63], 0.09, 'sawtooth', 0.2); },
});
add({
  id: 'facepalm', icon: '🤦', x: 1570, y: 550, w: 50, h: 50,
  draw(c, _m, a) {
    R(c, 1582, 588, 26, 12, '#8d99ae'); R(c, 1580, 586, 30, 3, '#c9c4d6');
    c.save(); c.filter = 'sepia(1) saturate(1.6) brightness(0.8)';
    em(c, '🤦', 1595, 570, 26 + (a < 0.4 ? 4 : 0));
    c.restore();
    if (a < 3) txt(c, 'for whoever reposted it again', 1595, 552, 5.5, '#c9c4d6', COMIC, 'center', '#000');
  },
  click() { tone(200, 0.08, 'square', 0.4, 100); noise(0.05, 0.3, 2000); },
});
add({
  id: 'slapsroof', icon: '🚗', x: 2620, y: 550, w: 150, h: 50,
  draw(c, _m, a) {
    const sl = a < 2.5;
    em(c, '🚗', 2720, 580 + (sl ? Math.abs(Math.sin(a * 12)) * 2 : 0), 40);
    guy(c, 2664, 600, { s: 1.1, shirt: '#3a5a40', ra: sl ? 2.2 + Math.sin(a * 12) * 0.6 : 0.6 });
    if (a < 5) { txt(c, '*slaps roof*', 2700, 548, 6, '#fff', COMIC, 'center', '#000'); bubble(c, 'this bad boy can fit\nso many memes in it', 2650, 556, 5.5); }
  },
  click() { for (let i = 0; i < 3; i++) { tone(140, 0.08, 'square', 0.4, 90, i * 0.26); noise(0.05, 0.3, 900, i * 0.26); } },
});
add({
  id: 'florida', icon: '📰', x: 3396, y: 550, w: 84, h: 50,
  draw(c, m, a) {
    R(c, 3402, 560, 72, 40, '#c1121f'); R(c, 3408, 566, 60, 26, '#f4f1ea');
    const h = ['FEEDS MEME TO GATOR', 'ARRESTED FOR REPOSTING', 'DEEP FRIES A JPEG', 'RIDES FROG TO WORK', 'SUES MOON'];
    txt(c, 'FLORIDA MAN', 3438, 573, 7, '#111', IMPACT);
    txt(c, h[m.n % h.length] ?? '', 3438, 583, 4.6, '#111', IMPACT);
    if (a < 0.5) em(c, '🐊', 3476, 590, 14);
  },
  click() { tone(300, 0.1, 'triangle', 0.3); noise(0.1, 0.2, 3000, 0.05, 'highpass'); },
});
add({
  id: 'manager', icon: '💇', x: 3706, y: 228, w: 130, h: 64,
  draw(c, _m, a) {
    R(c, 3790, 240, 40, 50, '#3a3b48'); R(c, 3794, 244, 32, 46, '#6b4a2e'); sign(c, 'MANAGER', 3810, 236, 5.5, '#111', '#fff');
    guy(c, 3744, 290, { s: 1.2, shirt: '#e5989b', hair: '#e9c46a', long: true, ra: a < 4 ? 1.8 + wob(22, 0.3) : 0.4 });
    R(c, 3737, 242, 12, 5, '#e9c46a');
    if (a < 4) bubble(c, 'I want to speak\nto the manager', 3744, 236, 6.5);
    if (a > 1.5 && a < 4) txt(c, '(the manager is a cat)', 3810, 300, 5, '#c9c4d6', COMIC);
  },
  click() { tone(700, 0.4, 'sawtooth', 0.2, 900); },
});
add({
  id: 'boat', icon: '🛥️', x: 1566, y: 244, w: 90, h: 48,
  draw(c, _m, a) {
    em(c, '🐈', 1596, 272, 28, 0, true); em(c, '📰', 1622, 274, 16, -0.2);
    if (a < 4) txt(c, 'I SHOULD BUY A BOAT', 1606, 246, 7.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(160, 0.6, 'sawtooth', 0.2, 150); },
});
add({
  id: 'thegame', icon: '🎲', x: 286, y: 1570, w: 120, h: 80,
  draw(c, m, a) {
    c.save(); c.translate(346, 1612); c.rotate(-0.06);
    c.fillStyle = '#8b8fa3'; c.beginPath(); c.roundRect(-52, -30, 104, 60, 6); c.fill();
    txt(c, 'YOU JUST', 0, -14, 10, '#3a3d4d', IMPACT); txt(c, 'LOST', 0, 0, 14, '#3a3d4d', IMPACT); txt(c, 'THE GAME', 0, 15, 10, '#3a3d4d', IMPACT);
    c.restore();
    if (a < 3) txt(c, `(${m.n} time${m.n > 1 ? 's' : ''})`, 346, 1660, 6, '#c9c4d6', COMIC);
  },
  click() { sfx.sad(); },
});
add({
  id: 'realestate', icon: '🏡', x: 2690, y: 1524, w: 130, h: 64,
  draw(c, _m, a) {
    c.fillStyle = '#1b1410'; c.beginPath(); c.ellipse(2755, 1560, 60, 26, 0, 0, 7); c.fill();
    R(c, 2748, 1548, 2, 30, '#c9c4d6'); R(c, 2732, 1536, 34, 16, '#f4f1ea'); txt(c, 'FOR SALE', 2749, 1544.5, 5.5, '#e63946', IMPACT);
    guy(c, 2790, 1582, { s: 0.85, shirt: '#111', pants: '#111', flip: true, ra: a < 4 ? 2.4 : 0.4 });
    if (a < 4) bubble(c, "it's free real estate", 2784, 1540, 6);
  },
  click() { seq([60, 64, 67, 71, 72], 0.08, 'sine', 0.25); },
});
add({
  id: 'worm', icon: '🪱', x: 4690, y: 1290, w: 130, h: 70,
  draw(c, _m, a) {
    const sp = a < 4 ? 14 : 3;
    c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = '#ff5fa2';
    c.beginPath();
    for (let i = 0; i <= 12; i++) { const x = 4710 + i * 7.5; const y = 1326 + Math.sin(T.now * sp + i * 0.9) * (a < 4 ? 12 : 6); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke(); c.lineCap = 'butt';
    const hy = 1326 + Math.sin(T.now * sp + 12 * 0.9) * (a < 4 ? 12 : 6);
    circ(c, 4802, hy - 2, 3, '#fff'); circ(c, 4803, hy - 2, 1.5, '#111');
    if (a < 4) txt(c, 'wom on a strimg', 4755, 1296, 7, '#ff5fa2', COMIC, 'center', '#000');
  },
  click() { tone(300, 0.5, 'sine', 0.3, 900); tone(900, 0.5, 'sine', 0.3, 300, 0.5); },
});
add({
  id: 'download', icon: '💾', x: 1996, y: 746, w: 100, h: 44,
  draw(c, _m, a) {
    frame(c, 2000, 750, 92, 36, '#111', '#444');
    const j = a < 2 ? rnd(-0.6, 0.6) : 0;
    txt(c, "YOU WOULDN'T", 2046 + j, 760, 7, '#fff', IMPACT); txt(c, 'DOWNLOAD A TOY', 2046 - j, 772, 8, '#fff', IMPACT);
    if (a < 4) txt(c, a < 1.5 ? '…' : 'I absolutely would', 2046, 796, 6, '#9dff7a', COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 8; i++) tone(110, 0.1, 'sawtooth', 0.25, undefined, i * 0.14); },
});
add({
  id: 'captcha', icon: '☑️', x: 1226, y: 322, w: 60, h: 78,
  draw(c, m, a) {
    frame(c, 1230, 326, 52, 70, '#f4f1ea', '#4a90d9');
    R(c, 1230, 326, 52, 14, '#4a90d9'); txt(c, 'select all MEMES', 1256, 333, 4.6, '#fff', 'sans-serif');
    const e = ['🐈', '🚦', '🐸', '🚲', '🐕', '🚌', '🍌', '🗿', '🚦'];
    for (let i = 0; i < 9; i++) {
      const x = 1233 + (i % 3) * 16; const y = 343 + Math.floor(i / 3) * 16;
      R(c, x, y, 15, 15, '#dfe6ee'); em(c, e[i] ?? '', x + 7.5, y + 8, 9);
      if (m.n > 0 && a > i * 0.12) { R(c, x, y, 15, 15, 'rgba(74,144,217,0.35)'); txt(c, '✓', x + 11, y + 4, 5, '#fff', 'sans-serif'); }
    }
    if (m.n > 0 && a > 1.3 && a < 5) txt(c, 'verdict: robot', 1256, 392.5, 4.8, '#e63946', MONO);
  },
  click() { for (let i = 0; i < 9; i++) tone(700, 0.03, 'square', 0.15, undefined, i * 0.12); sfx.no(); },
});
add({
  id: 'cookies', icon: '🍪', x: 1722, y: 636, w: 70, h: 66,
  draw(c, m, a) {
    frame(c, 1726, 640, 62, 58, '#fff', '#8d99ae');
    const eaten = m.n > 0 && a < 8;
    if (!eaten) em(c, '🍪', 1757, 656, 18); else if (a < 0.8) em(c, '🍪', 1757, 656, 18 * (1 - a / 0.8));
    txt(c, 'this factory uses cookies', 1757, 672, 4.2, '#111', 'sans-serif');
    R(c, 1732, 680, 50, 12, '#2a9d8f'); txt(c, eaten ? 'ACCEPTED ALL' : 'ACCEPT ALL', 1757, 686.5, 5, '#fff', IMPACT);
    txt(c, 'manage 1,284 partners', 1757, 695, 3.2, '#aaa', 'sans-serif');
  },
  click() { noise(0.12, 0.3, 1500); noise(0.12, 0.3, 1500, 0.2); },
});
void stone; void ease; void shake;
