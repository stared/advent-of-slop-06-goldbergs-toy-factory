// A second helping of memes for the remaining empty corners.
import { COMIC, IMPACT, MONO, R, T, bubble, circ, em, guy, line, noise, rnd, seq, sfx, shake, tone, txt } from './engine';
import { add } from './memes';
import { frame, sign, wob, ease, person } from './kit';

// ---------- basement ----------
add({
  id: 'conspiracy', icon: '🧵', x: 3200, y: 1322, w: 180, h: 178,
  draw(c, _m, a) {
    frame(c, 3210, 1330, 124, 84, '#b98a55', '#6b4a2e');
    const pins: [number, number, string][] = [[3228, 1348, '🐈'], [3272, 1342, '📦'], [3316, 1352, '🌕'], [3236, 1392, '🧸'], [3284, 1384, '🍌'], [3318, 1396, '🐸']];
    const links = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 2], [4, 5], [1, 4]];
    links.forEach(([i, j], k) => { if (a < 6 || k < 3) line(c, pins[i ?? 0]![0], pins[i ?? 0]![1], pins[j ?? 0]![0], pins[j ?? 0]![1], '#e63946', 1); });
    for (const [x, y, e] of pins) { R(c, x - 7, y - 7, 14, 14, '#f4f1ea'); em(c, e, x, y, 9); circ(c, x, y - 7, 1.5, '#e63946'); }
    guy(c, 3356, 1500, { s: 1.2, shirt: '#606c38', hair: '#111', flip: true, ra: a < 6 ? 2.2 + wob(14, 0.5) : 1.8, la: a < 6 ? 1.2 + wob(11, 0.5) : 0 });
    em(c, '🚬', 3340, 1452, 6);
    if (a < 6) txt(c, "IT'S ALL CONNECTED", 3290, 1318, 9, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 10; i++) tone(rnd(200, 400), 0.07, 'sawtooth', 0.15, rnd(200, 400), i * 0.09); },
});
add({
  id: 'backrooms', icon: '🚪', x: 4250, y: 1388, w: 80, h: 112,
  draw(c, _m, a) {
    const open = a < 6 ? ease(a * 1.5) * (1 - ease((a - 5.2) * 2)) : 0;
    R(c, 4256, 1396, 68, 104, '#3a3b48');
    R(c, 4260, 1400, 60, 100, '#d9c56a');
    for (let x = 4262; x < 4320; x += 8) R(c, x, 1400, 1, 100, '#c4ae4e');
    R(c, 4260, 1478, 60, 22, '#a8935a'); R(c, 4276, 1404, 28, 4, '#fffbe0');
    if (open > 0.4) txt(c, 'you no-clipped', 4290, 1446, 5.5, '#6b5d1e', MONO);
    R(c, 4260, 1400, 60 * (1 - open * 0.8), 100, '#2c2d38'); circ(c, 4260 + 60 * (1 - open * 0.8) - 6, 1452, 2, '#c9c4d6');
    if (a < 5) txt(c, 'do not enter. do not no-clip.', 4290, 1386, 5.5, '#c9c4d6', COMIC);
  },
  click() { tone(120, 5, 'sawtooth', 0.06, 118); tone(60, 5, 'sine', 0.2, 59); },
});
add({
  id: 'shrug', icon: '🤷', x: 1530, y: 1400, w: 110, h: 100,
  draw(c, _m, a) {
    R(c, 1538, 1408, 38, 92, '#1b1b24'); R(c, 1538, 1408, 38, 3, '#55576a');
    for (let i = 0; i < 7; i++) { R(c, 1542, 1416 + i * 12, 30, 8, '#2c2d38'); circ(c, 1566, 1420 + i * 12, 1.3, Math.sin(T.now * (3 + i) + i) > 0 ? '#9dff7a' : '#e63946'); }
    const s = a < 4;
    guy(c, 1610, 1500, { s: 1.2, shirt: '#457b9d', la: s ? -1.6 : 0, ra: s ? 1.6 : 0 });
    if (s) { txt(c, '¯\\_(ツ)_/¯', 1610, 1432, 9, '#fff', 'sans-serif', 'center', '#000'); bubble(c, 'works on my machine', 1600, 1424, 6.5); }
  },
  click() { tone(300, 0.15, 'sine', 0.25, 380); tone(380, 0.2, 'sine', 0.25, 280, 0.15); },
});
add({
  id: 'justdoit', icon: '🟩', x: 2430, y: 1372, w: 110, h: 128,
  draw(c, m, a) {
    R(c, 2436, 1378, 98, 122, '#2dc653'); R(c, 2432, 1374, 106, 5, '#222');
    const on = a < 5;
    guy(c, 2485, 1500, { s: 1.4, shirt: '#3a5a40', hair: '#3a2a1a', la: on ? 2.4 + wob(18, 0.3) : 0.3, ra: on ? 2.4 + wob(17, 0.3, 1) : 0.3, lean: on ? wob(9, 0.08) : 0 });
    if (on) txt(c, ["DON'T LET YOUR MEMES", 'JUST', 'YESTERDAY YOU SAID'][(m.n - 1) % 3] ?? '', 2485, 1392, 8, '#fff', IMPACT, 'center', '#000');
    if (on) txt(c, ['BE DREAMS', 'DO IT!!', 'TOMORROW'][(m.n - 1) % 3] ?? '', 2485, 1404, 11, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(200, 0.3, 'sawtooth', 0.3, 420); tone(420, 0.5, 'sawtooth', 0.3, 300, 0.3); shake.a = 6; },
});
add({
  id: 'twobuttons', icon: '😰', x: 2040, y: 1372, w: 190, h: 94,
  draw(c, _m, a) {
    R(c, 2072, 1440, 16, 60, '#55576a'); R(c, 2044, 1408, 72, 34, '#f4f1ea'); R(c, 2044, 1408, 72, 3, '#8d99ae');
    for (const [x, l] of [[2062, 'MAKE TOYS'], [2098, 'MAKE MEMES']] as const) {
      circ(c, x, 1430, 7, '#7a1f1f'); circ(c, x, 1428, 6, '#e63946');
      txt(c, l, x, 1415, 4.5, '#111', IMPACT);
    }
    const s = a < 6;
    // he stares at the two buttons, sweating, and wipes his brow: he cannot choose
    person(c, 2176, 1500, { s: 1.0, shirt: '#e63946', head: -1, brow: 'sad', mouth: s ? 'open' : 'flat', la: s ? 2.75 : 0.1, lean: s ? Math.sin(T.now * 20) * 0.015 : 0 });
    if (s) { for (let i = 0; i < 3; i++) R(c, 2166 + i * 12, 1440 + ((a * 40 + i * 13) % 26), 2, 4, '#8ecae6'); em(c, '🧻', 2162, 1448, 8); }
  },
  click() { tone(500, 0.6, 'sine', 0.2, 250); },
});

// ---------- under the belts ----------
add({
  id: 'sandwich', icon: '🥪', x: 1840, y: 1146, w: 120, h: 54,
  draw(c, _m, a) {
    guy(c, 1870, 1200, { s: 1.1, shirt: '#f4f1ea', hair: '#e9c46a', ra: 1.9, la: 1.7 });
    guy(c, 1910, 1200, { s: 1.05, shirt: '#9d4edd', flip: true });
    em(c, '🍞', 1898, 1158, 9); em(c, '🍞', 1923, 1158, 9);
    if (a < 5) { bubble(c, 'WHAT ARE YOU?', 1860, 1150, 6, '#fff', '#111', IMPACT); if (a > 1.2) bubble(c, 'an idiot sandwich', 1938, 1148, 6); }
  },
  click() { tone(240, 0.3, 'sawtooth', 0.3, 200); tone(500, 0.3, 'sine', 0.2, 350, 1.2); },
});
add({
  id: 'trashpanda', icon: '🦝', x: 2206, y: 1146, w: 70, h: 54,
  draw(c, _m, a) {
    const up = a < 4 ? ease(a * 4) * (1 - ease((a - 3.4) * 2)) : 0.15;
    em(c, '🦝', 2240, 1178 - up * 16, 22);
    R(c, 2222, 1172, 36, 28, '#3a5a40'); R(c, 2220, 1170, 40, 4, '#588157'); for (let i = 0; i < 4; i++) R(c, 2227 + i * 8, 1178, 2, 18, '#2f4a33');
    if (up > 0.5) bubble(c, 'it me. trash.', 2240, 1150, 6.5);
  },
  click() { noise(0.2, 0.3, 1800); tone(700, 0.15, 'sine', 0.2, 900, 0.2); },
});
add({
  id: 'swole', icon: '🦴', x: 3916, y: 1146, w: 170, h: 54,
  draw(c, _m, a) {
    const f = a < 1 ? 1 + Math.sin(a * 18) * 0.08 : 1;
    em(c, '🐕', 3956, 1174, 40 * f, 0, true); em(c, '💪', 3984, 1162, 14 * f);
    em(c, '🐕', 4050, 1188, 16); em(c, '🍔', 4066, 1192, 7);
    txt(c, 'MEMES IN 2012', 3962, 1150, 6.5, '#fff', IMPACT, 'center', '#000');
    txt(c, 'MEMES NOW', 4052, 1170, 5.5, '#fff', IMPACT, 'center', '#000');
    if (a < 3) bubble(c, 'pls I need amburger', 4056, 1178, 5.5);
  },
  click() { tone(110, 0.3, 'sawtooth', 0.3, 80); tone(900, 0.2, 'sine', 0.2, 1100, 0.4); },
});
add({
  id: 'artbanana', icon: '🩹', x: 3086, y: 550, w: 66, h: 50,
  draw(c, _m, a) {
    R(c, 3092, 552, 54, 40, '#f4f1ea');
    const eaten = a < 7;
    if (!eaten) em(c, '🍌', 3119, 572, 16, 0.5);
    else if (a < 1) em(c, '🍌', 3119 + a * 20, 572 + a * 10, 16 * (1 - a), 0.5 + a * 6);
    c.save(); c.translate(3119, 570); c.rotate(-0.4); R(c, -9, -2, 18, 5, '#9aa0a6'); c.restore();
    R(c, 3100, 594, 38, 6, '#111'); txt(c, eaten ? 'was $120,000' : '$120,000', 3119, 597.5, 4.5, '#fff', MONO);
    if (eaten && a > 0.6) em(c, '😋', 3158, 574, 12);
  },
  click() { tone(400, 0.1, 'sine', 0.3, 200); setTimeout(() => noise(0.15, 0.3, 1500), 500); },
});
add({
  id: 'monadoge', icon: '🖼️', x: 3288, y: 550, w: 60, h: 50,
  draw(c, _m, a) {
    frame(c, 3300, 554, 36, 42, '#3a4a2a', '#c9a227');
    R(c, 3300, 578, 36, 18, '#2a3a2a');
    em(c, '🐕', 3318, 578, 22 + (a < 0.5 ? 4 : 0));
    if (a < 3.5) txt(c, 'much renaissance. wow.', 3318, 550, 6, '#ffd23f', COMIC, 'center', '#000');
  },
  click() { seq([60, 67, 64, 72], 0.2, 'triangle', 0.25); },
});
add({
  id: 'printer', icon: '🖨️', x: 3748, y: 848, w: 90, h: 52,
  draw(c, _m, a) {
    const hit = a < 3;
    R(c, 3760, 884, 34, 4, '#6b4a2e'); R(c, 3764, 888, 3, 12, '#6b4a2e'); R(c, 3788, 888, 3, 12, '#6b4a2e');
    em(c, '🖨️', 3777, 872 + (hit ? rnd(-1.5, 1.5) : 0), 20, hit ? rnd(-0.1, 0.1) : 0);
    guy(c, 3816, 900, { s: 1.1, shirt: '#f4f1ea', flip: true, ra: hit ? 2 + Math.sin(a * 16) * 1.1 : 0.3 });
    if (hit) { em(c, '💥', 3784, 862, 10 + Math.abs(Math.sin(a * 16)) * 8); txt(c, 'PC LOAD LETTER?!', 3790, 848, 7, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { for (let i = 0; i < 6; i++) { noise(0.06, 0.4, 1200, i * 0.4); tone(120, 0.08, 'square', 0.3, 80, i * 0.4); } },
});
add({
  id: 'livelaugh', icon: '🪧', x: 2610, y: 614, w: 170, h: 40,
  draw(c, m, a) {
    const s = a < 0.6 ? rnd(-1, 1) : 0;
    line(c, 2640, 610, 2640, 620, '#333', 1); line(c, 2750, 610, 2750, 620, '#333', 1);
    R(c, 2616 + s, 620, 158, 28, '#e9dcc0'); R(c, 2616 + s, 620, 158, 3, '#c9b79c');
    txt(c, `Live  Laugh  ${['Love', 'Repost', 'JPEG', 'Deep Fry', 'Touch Grass'][m.n % 5] ?? 'Love'}`, 2695 + s, 635, 12, '#6b4a2e', '"Brush Script MT", "Snell Roundhand", cursive');
  },
  click() { tone(800, 0.1, 'sine', 0.2); tone(1000, 0.15, 'sine', 0.2, undefined, 0.1); },
});

// ---------- roof ----------
add({
  id: 'birds', icon: '🐦', x: 826, y: 232, w: 160, h: 60,
  draw(c, _m, a) {
    R(c, 832, 240, 3, 50, '#3d2a1c'); R(c, 978, 240, 3, 50, '#3d2a1c');
    c.strokeStyle = '#111'; c.lineWidth = 1; c.beginPath(); c.moveTo(833, 244); c.quadraticCurveTo(906, 258, 979, 244); c.stroke();
    for (let i = 0; i < 4; i++) {
      const x = 862 + i * 30;
      const y = 244 + Math.sin(((x - 833) / 146) * Math.PI) * 7;
      em(c, '🐦', x, y - 5, 13, a < 5 ? wob(20, 0.1, i) : 0, i % 2 === 0);
      if (a < 5) { circ(c, x + (i % 2 ? -3 : 3), y - 7, 1.2, '#f00'); R(c, x, y - 18, 0.8, 7, '#c9c4d6'); }
    }
    if (a < 5) { txt(c, "BIRDS AREN'T REAL", 906, 222, 9, '#fff', IMPACT, 'center', '#000'); em(c, '🔋', 906, 270, 9); txt(c, 'charging…', 906, 280, 5, '#9dff7a', MONO); }
  },
  click() { for (let i = 0; i < 8; i++) tone(2000 + (i % 2) * 400, 0.04, 'square', 0.12, undefined, i * 0.09); },
});
add({
  id: 'changemymind', icon: '☕', x: 1064, y: 232, w: 140, h: 60,
  draw(c, m, a) {
    guy(c, 1112, 290, { s: 1.15, shirt: '#283618', hair: '#3a2a1a', ra: a < 3 ? 1.9 : 0.6 });
    em(c, '☕', 1128, 262, 8);
    R(c, 1090, 268, 104, 4, '#f4f1ea'); R(c, 1096, 272, 3, 18, '#8d99ae'); R(c, 1186, 272, 3, 18, '#8d99ae');
    R(c, 1124, 268, 68, 22, '#f4f1ea');
    txt(c, ['TOYS ARE MEMES', 'MEMES ARE TOYS', 'JPEG IS A SPICE'][m.n % 3] ?? '', 1158, 275, 6, '#111', IMPACT);
    txt(c, 'CHANGE MY MIND', 1158, 284, 5.5, '#111', IMPACT);
  },
  click() { tone(260, 0.2, 'triangle', 0.25, 220); },
});
add({
  id: 'itstime', icon: '🧊', x: 1300, y: 226, w: 110, h: 66,
  draw(c, _m, a) {
    const dec = new Date().getMonth() === 11;
    const sing = dec && a < 5;
    em(c, '👩‍🎤', 1354, 266 - (sing ? Math.abs(Math.sin(T.now * 6)) * 3 : 0), 30);
    em(c, '🎤', 1372, 264, 10);
    if (!dec) {
      c.globalAlpha = 0.6; R(c, 1328, 236, 54, 56, '#bde0fe'); c.globalAlpha = 1;
      R(c, 1328, 236, 6, 56, 'rgba(255,255,255,0.6)'); txt(c, 'defrosting…', 1355, 230, 6, '#bde0fe', COMIC);
      if (a < 3) txt(c, 'not yet.', 1355, 220, 8, '#fff', IMPACT, 'center', '#000');
    } else {
      for (let i = 0; i < 3; i++) R(c, 1330 + i * 18, 288, 12, 4, 'rgba(189,224,254,0.7)');
      em(c, '🎄', 1322, 274, 16);
      if (sing) { txt(c, "IT'S TIIIIME", 1355, 222 - a * 2, 11, '#ff5fa2', IMPACT, 'center', '#000'); for (let i = 0; i < 3; i++) em(c, '🎵', 1380 + i * 12, 250 - ((T.now * 30 + i * 14) % 40), 8); }
    }
  },
  click() { if (new Date().getMonth() === 11) { tone(1568, 1.6, 'sine', 0.25, 2093); tone(1046, 0.3, 'triangle', 0.2); } else tone(200, 0.3, 'sine', 0.2, 150); },
});

// ---------- deep underground ----------
add({
  id: 'trolley', icon: '🚃', x: 1400, y: 1586, w: 500, h: 96,
  draw(c, _m, a) {
    const tr = (x0: number, y0: number, x1: number, y1: number) => { line(c, x0, y0, x1, y1, '#8d99ae', 2); for (let i = 0; i <= 1; i += 0.07) R(c, x0 + (x1 - x0) * i - 1, y0 + (y1 - y0) * i - 3, 2, 6, '#5a3d2b'); };
    tr(1410, 1640, 1650, 1640); tr(1650, 1640, 1890, 1612); tr(1650, 1640, 1890, 1668);
    for (let i = 0; i < 5; i++) em(c, '🐸', 1750 + i * 24, 1618 - i * 2.8, 11);
    em(c, '🧸', 1800, 1650, 12);
    line(c, 1640, 1640, 1632 + (a < 5 ? 10 : 0), 1620, '#c9c4d6', 2); circ(c, 1632 + (a < 5 ? 10 : 0), 1620, 3, '#e63946');
    guy(c, 1616, 1640, { s: 0.8, shirt: '#577590', ra: a < 5 ? 2 : 1 });
    const k = a < 5 ? Math.min(1, a / 3.2) : 0;
    const x = 1430 + k * 440;
    if (x < 1650) em(c, '🚃', x, 1630, 22);
    else { const f = (x - 1650) / 240; em(c, '🚃', x, 1630 + 0 * f, 22, Math.PI / 2 * Math.min(1, f * 3)); if (a < 5) txt(c, 'MULTI-TRACK DRIFTING!!', 1700, 1596, 10, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { tone(90, 3, 'sawtooth', 0.2, 180); for (let i = 0; i < 14; i++) noise(0.04, 0.25, 3000, i * 0.22); },
});
add({
  id: 'digdown', icon: '⛏️', x: 3300, y: 1512, w: 100, h: 170,
  draw(c, m, a) {
    R(c, 3334, 1510, 32, 124, '#1b1410');
    for (let x = 3290; x < 3410; x += 12) R(c, x, 1662 - Math.abs(Math.sin(T.now * 2 + x)) * 4, 12, 20, x % 24 ? '#ff7b00' : '#ffd23f');
    const fall = m.n > 0 && a < 6;
    const y = fall ? Math.min(1660, 1620 + a * a * 60) : 1620;
    if (!fall || y < 1655) em(c, '👷', 3350, y - 8, 16, fall ? a * 4 : 0);
    if (!fall) em(c, '⛏️', 3360, 1616 + wob(8, 3), 10, wob(8, 0.5));
    else { R(c, 3334, 1634, 32, 28, '#1b1410'); if (a > 0.8) { em(c, '🔥', 3350, 1652, 16); txt(c, 'never dig straight down', 3350, 1694, 7, '#fff', IMPACT, 'center', '#000'); } }
  },
  click() { tone(600, 0.8, 'sine', 0.25, 120); setTimeout(() => sfx.hiss(), 800); },
});
add({
  id: 'treefiddy', icon: '🦕', x: 4020, y: 1570, w: 190, h: 110,
  draw(c, _m, a) {
    c.fillStyle = '#14202e'; c.beginPath(); c.ellipse(4115, 1630, 92, 48, 0, 0, 7); c.fill();
    c.fillStyle = '#1d4e89'; c.beginPath(); c.ellipse(4115, 1650, 84, 24, 0, 0, 7); c.fill();
    for (let i = 0; i < 4; i++) R(c, 4050 + i * 34 + wob(1.5, 4, i), 1646 + (i % 2) * 6, 14, 1.5, '#5fa8d3');
    em(c, '🦕', 4110, 1626 + wob(1.2, 3), 44, 0, true);
    if (a < 5) bubble(c, 'I need about tree fiddy', 4130, 1596, 7);
  },
  click() { tone(80, 1, 'sawtooth', 0.3, 60); },
});
void sign;
