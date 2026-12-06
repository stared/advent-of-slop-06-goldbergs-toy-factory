// A fourth helping: basement posters, old video stars, things buried in the ground.
import { COMIC, IMPACT, MONO, R, T, bubble, circ, em, floatText, guy, noise, seq, sfx, tone, txt } from './engine';
import { G, add, nudge } from './memes';
import { S } from './line';
import { frame, plat, sign, wob, ease, person } from './kit';

// --- basement wall ---
add({
  id: 'demotivational', icon: '🖼️', x: 1256, y: 1226, w: 96, h: 86,
  draw(c, m, a) {
    R(c, 1260, 1230, 88, 78, '#0a0a0a'); c.strokeStyle = '#eee'; c.lineWidth = 0.8; c.strokeRect(1272, 1237, 64, 38);
    R(c, 1273, 1238, 62, 36, '#27405e'); em(c, '🦥', 1304, 1257, 22, a < 0.6 ? wob(20, 0.1) : 0);
    const p: [string, string][] = [['PROCRASTINATION', 'hard work pays off later.\nlaziness pays off now.'], ['MEETINGS', 'none of us is as dumb\nas all of us.'], ['QUALITY', 'the race for it has no finish line,\nso technically it is a death march.']];
    const q = p[m.n % p.length] ?? p[0];
    txt(c, q?.[0] ?? '', 1304, 1284, 8, '#eee', 'Georgia, serif');
    (q?.[1] ?? '').split('\n').forEach((l, i) => txt(c, l, 1304, 1294 + i * 6, 4.2, '#bbb', 'Georgia, serif'));
  },
  click() { seq([60, 55, 52], 0.25, 'sine', 0.2); },
});
add({
  id: 'keepcalm', icon: '👑', x: 1396, y: 1226, w: 64, h: 86,
  draw(c, m, a) {
    const v: string[][] = [['KEEP', 'CALM', 'AND', 'SHIP', 'MEMES'], ['PANIC', 'AND', 'REPOST', 'IT', 'ALL'], ['NOW', 'PANIC', 'AND', 'FREAK', 'OUT']];
    const w = v[m.n % 3] ?? [];
    R(c, 1400, 1230, 56, 78, m.n % 3 === 0 ? '#c1121f' : m.n % 3 === 1 ? '#2a9d8f' : '#6a4c93');
    em(c, '👑', 1428, 1243, 12, a < 0.5 ? wob(30, 0.2) : 0);
    w.forEach((l, i) => txt(c, l, 1428, 1258 + i * 10, i % 2 ? 6 : 9, '#fff', 'sans-serif'));
  },
  click() { seq([72, 76, 79], 0.1, 'triangle', 0.2); },
});
add({
  id: 'salad', icon: '🥗', x: 1540, y: 1226, w: 96, h: 80,
  draw(c, _m, a) {
    frame(c, 1544, 1230, 88, 60, '#fdfdfd', '#ddd');
    const l = a < 4 ? Math.sin(a * 14) * 0.08 : 0;
    guy(c, 1578, 1286, { s: 1.3, shirt: '#fff', hair: '#8d5524', face: a < 4 ? '😂' : '😄', lean: l, ra: 1.2 });
    em(c, '🥗', 1602, 1262 + (a < 4 ? Math.abs(Math.sin(a * 14)) * -2 : 0), 16);
    txt(c, 'STOCK PHOTO #48291', 1588, 1298, 4.5, '#8d99ae', MONO);
    if (a < 4) txt(c, 'HA HA SALAD', 1588, 1224, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 6; i++) tone(700 - (i % 2) * 120, 0.07, 'triangle', 0.25, undefined, i * 0.11); },
});
add({
  id: 'schrodinger', icon: '📦', x: 1690, y: 1236, w: 80, h: 76,
  draw(c, m, a) {
    R(c, 1696, 1300, 68, 4, '#6b4a2e'); R(c, 1700, 1304, 3, 10, '#3a2a1e'); R(c, 1757, 1304, 3, 10, '#3a2a1e');
    R(c, 1708, 1266, 44, 34, '#b08968'); R(c, 1708, 1266, 44, 3, '#8d6e4f'); txt(c, '☢', 1730, 1285, 12, '#3a2a1e', 'sans-serif');
    if (m.n === 0) { txt(c, '?', 1730, 1254 + wob(3, 2), 12, '#c9c4d6', IMPACT); return; }
    const alive = (m.n * 7 + Math.floor(m.t * 13)) % 2 === 0;
    const k = ease(a / 0.4);
    c.save(); c.translate(1708, 1266); c.rotate(-1.9 * k); R(c, 0, -3, 44, 3, '#8d6e4f'); c.restore();
    em(c, alive ? '🐈' : '👻', 1730, 1262 - k * 6, 18);
    if (a < 4) txt(c, alive ? 'ALIVE. (it was both until you looked)' : 'you collapsed the cat', 1730, 1240, 5.5, alive ? '#9dff7a' : '#c9c4d6', COMIC, 'center', '#000');
  },
  click(m) { if ((m.n * 7 + Math.floor(T.now * 13)) % 2 === 0) sfx.meow(); else tone(200, 0.6, 'sine', 0.2, 120); },
});
add({
  id: 'charlie', icon: '👶', x: 2450, y: 1250, w: 90, h: 60,
  draw(c, _m, a) {
    plat(c, 2446, 1306, 98);
    R(c, 2456, 1284, 78, 22, '#6a4c93'); R(c, 2452, 1272, 8, 34, '#553c7a'); R(c, 2530, 1272, 8, 34, '#553c7a');
    const bite = a < 2.5;
    em(c, bite ? '😫' : '👦', 2478, 1272, 20); em(c, bite && a > 0.3 ? '😁' : '👶', 2512, 1276 + (bite ? Math.sin(a * 20) : 0), 17);
    if (a < 4) bubble(c, a < 2.5 ? 'OUCH! he bit me!' : '…and that really hurt', 2484, 1248, 6);
  },
  click() { tone(700, 0.25, 'sawtooth', 0.25, 1000); tone(1100, 0.2, 'sine', 0.2, 1400, 0.5); },
});
add({
  id: 'numa', icon: '🎧', x: 2580, y: 1236, w: 90, h: 76,
  draw(c, _m, a) {
    const on = a < 6;
    plat(c, 2580, 1310, 90);
    R(c, 2636, 1296, 24, 14, '#6b4a2e'); em(c, '🖥️', 2644, 1282, 20);
    guy(c, 2612, 1310, { s: 1.35, shirt: '#111', lean: on ? Math.sin(a * 8) * 0.1 : 0, la: on ? 2.6 + Math.sin(a * 16) * 0.5 : 0, ra: on ? 2.6 - Math.sin(a * 16) * 0.5 : 0.5 });
    em(c, '🎧', 2612 + (on ? Math.sin(a * 8) * 5 : 0), 1259, 14);
    if (on) txt(c, ['MA-IA-HII', 'MA-IA-HUU', 'MA-IA-HOO', 'MA-IA-HA-HA'][Math.floor(a * 1.4) % 4] ?? '', 2624, 1238, 7.5, '#ffd23f', IMPACT, 'center', '#000');
  },
  click() { seq([76, 74, 76, 74, 71, 69, 71, 74, 76, 74, 71, 69], 0.16, 'square', 0.14); },
});
add({
  id: 'chocorain', icon: '🍫', x: 2880, y: 1226, w: 100, h: 86,
  draw(c, _m, a) {
    plat(c, 2890, 1310, 84);
    em(c, '☁️', 2930, 1242, 34);
    for (let i = 0; i < 7; i++) { const p = (T.now * (a < 6 ? 1.4 : 0.5) + i * 0.37) % 1; em(c, '🍫', 2906 + ((i * 29) % 52), 1252 + p * 50, 6); }
    R(c, 2952, 1280, 1.5, 30, '#8d99ae'); circ(c, 2952.7, 1278, 3, '#333');
    const away = a < 6 && Math.floor(a * 0.8) % 2 === 1;
    guy(c, away ? 2924 : 2938, 1310, { s: 1.15, shirt: '#e9c46a', skin: '#8d5524', hair: '#111', lean: away ? -0.08 : 0 });
    if (a < 6) txt(c, away ? '*moves away from the mic to breathe*' : 'CHOCOLATE RAIN', 2930, 1224, away ? 4.8 : 7, '#fff', away ? COMIC : IMPACT, 'center', '#000');
  },
  click() { seq([48, 51, 55, 48, 51, 55, 46, 50, 53, 46, 50, 53], 0.17, 'triangle', 0.25); },
});
// --- roof ---
add({
  id: 'butterfly', icon: '🦋', x: 1760, y: 226, w: 110, h: 66,
  draw(c, _m, a) {
    // glasses, an open palm held out towards a yellow butterfly, and a sincere wrong question
    person(c, 1788, 292, { s: 0.95, shirt: '#e9e4d4', hair: '#1b1b2f', head: 1, brow: 'up', mouth: 'open', ra: 1.95 });
    c.strokeStyle = '#5a3d2b'; c.lineWidth = 0.9; c.strokeRect(1787.2, 239.6, 4.6, 4.6); c.strokeRect(1793.8, 239.6, 4.6, 4.6);
    { const bx = 1838 + wob(2, 4); const by = 240 + wob(3.1, 4); const f = Math.sin(T.now * 14) > 0 ? 7 : 4; R(c, bx - f, by - 6, f, 7, '#ffe066'); R(c, bx, by - 6, f, 7, '#ffe066'); R(c, bx - f + 1, by + 1, f - 1, 4, '#ffd23f'); R(c, bx, by + 1, f - 1, 4, '#ffd23f'); R(c, bx - 0.7, by - 6, 1.4, 11, '#5a3d2b'); }
    if (a < 5) { txt(c, 'is this a toy?', 1810, 302, 6.5, '#fff', COMIC, 'center', '#000'); txt(c, 'MEME', 1840, 228, 6, '#ffd23f', IMPACT, 'center', '#000'); }
  },
  click() { seq([72, 79, 84], 0.12, 'sine', 0.2); },
});
// --- wall posters upstairs ---
add({
  id: 'doubt', icon: '❌', x: 2420, y: 640, w: 96, h: 60,
  draw(c, m, a) {
    frame(c, 2424, 644, 88, 52, '#2b2118', '#111');
    guy(c, 2452, 696, { s: 1.2, shirt: '#5c4a32', pants: '#3a2a1e', face: a < 3 ? '🤨' : '😐' }); em(c, '🎩', 2452, 644, 13);
    c.fillStyle = a < 0.25 ? '#fff' : '#4a90d9'; c.beginPath(); c.arc(2488, 668, 9, 0, 7); c.fill(); txt(c, 'X', 2488, 668.5, 10, '#fff', IMPACT);
    txt(c, 'DOUBT', 2488, 686, 7, '#fff', IMPACT);
    if (m.n > 2 && a < 3) txt(c, `doubted ${m.n}×`, 2468, 706, 5, '#c9c4d6', MONO);
  },
  click() { tone(150, 0.25, 'sawtooth', 0.3, 90); },
});
add({
  id: 'taskfailed', icon: '🪟', x: 3076, y: 636, w: 112, h: 64,
  draw(c, m, a) {
    const dx = m.n > 0 && a < 0.3 ? wob(60, 2) : 0;
    R(c, 3080 + dx, 640, 104, 56, '#c0c0c0'); R(c, 3082 + dx, 642, 100, 10, '#000080'); txt(c, 'Meme Factory', 3085 + dx, 647.5, 5, '#fff', 'sans-serif', 'left');
    R(c, 3172 + dx, 643.5, 8, 7, '#c0c0c0'); txt(c, '×', 3176 + dx, 647, 6, '#000', 'sans-serif');
    em(c, 'ℹ️', 3096 + dx, 666, 14); txt(c, 'Task failed', 3140 + dx, 662, 6, '#000', 'sans-serif'); txt(c, 'successfully.', 3140 + dx, 670, 6, '#000', 'sans-serif');
    R(c, 3116 + dx, 680, 34, 11, '#dcdcdc'); c.strokeStyle = '#000'; c.lineWidth = 0.6; c.strokeRect(3116 + dx, 680, 34, 11); txt(c, 'OK', 3133 + dx, 686, 6, '#000', 'sans-serif');
  },
  click() { seq([67, 63, 58, 67], 0.14, 'triangle', 0.25); },
});
add({
  id: 'violin', icon: '🎻', x: 3290, y: 944, w: 90, h: 60,
  draw(c, _m, a) {
    em(c, '🤏', 3330, 978, 30); em(c, '🎻', 3324, 968, 8, a < 5 ? wob(20, 0.25) : 0);
    if (a < 5) txt(c, "world's smallest violin, playing just for you", 3335, 948, 5, '#fff', COMIC, 'center', '#000');
  },
  click() { seq([76, 75, 76, 75, 76, 71, 74, 72, 69], 0.2, 'sawtooth', 0.08); },
});
add({
  id: 'mannequin', icon: '🧍', x: 3140, y: 940, w: 70, h: 80,
  draw(c, m, a) {
    const on = m.n > 0 && a < 5;
    R(c, 3160, 1010, 30, 4, '#8d99ae'); R(c, 3174, 990, 2, 20, '#8d99ae');
    c.save(); c.filter = 'grayscale(1) brightness(1.3)'; em(c, '🧍', 3175, 976, 40); c.restore();
    if (on) { txt(c, 'MANNEQUIN CHALLENGE', 3175, 934, 7, '#fff', IMPACT, 'center', '#000'); txt(c, `nobody move (${Math.ceil(5 - a)})`, 3175, 1026, 5.5, '#c9c4d6', COMIC, 'center', '#000'); }
  },
  click() { S.stopUntil = T.now + 5; G.freezeUntil = T.now + 5; tone(1200, 0.08, 'sine', 0.3); noise(0.3, 0.15, 6000, 0.05, 'highpass'); },
});
add({
  id: 'blinking', icon: '😑', x: 1950, y: 936, w: 70, h: 70,
  draw(c, m, a) {
    frame(c, 1954, 940, 62, 50, '#b8c0cc', '#fff');
    R(c, 1970, 968, 30, 22, '#3a5a8c'); R(c, 1976, 950, 18, 20, '#f1c27d'); R(c, 1975, 947, 20, 6, '#c9a26b');
    const blink = m.n > 0 && a < 2.4 && (a % 0.8) > 0.4;
    const lean = m.n > 0 && a < 2.4 ? -2 : 0;
    if (blink) { R(c, 1979 + lean, 958, 4, 1, '#111'); R(c, 1987 + lean, 958, 4, 1, '#111'); } else { R(c, 1980 + lean, 956, 2.5, 3, '#111'); R(c, 1988 + lean, 956, 2.5, 3, '#111'); }
    R(c, 1982 + lean, 964, 6, 1, '#7a4a2a');
    txt(c, a < 4 && m.n > 0 ? '…excuse me?' : 'me, reading the brief', 1985, 998, 5, '#c9c4d6', COMIC, 'center', '#000');
  },
  click() { tone(400, 0.05, 'square', 0.15); tone(400, 0.05, 'square', 0.15, undefined, 0.8); },
});
add({
  id: 'kombucha', icon: '🧋', x: 2330, y: 940, w: 80, h: 64,
  draw(c, m, a) {
    const st = m.n === 0 ? 3 : Math.min(3, Math.floor(a / 0.9));
    em(c, ['🤢', '🤔', '😬', '😋'][st] ?? '😋', 2362, 968, 30);
    em(c, '🧋', 2392, 982, 14, a < 0.5 ? -0.6 : 0);
    if (m.n > 0 && a < 5) txt(c, ['no.', 'well…', 'hm.', 'okay, yes'][st] ?? '', 2366, 944, 6.5, '#fff', COMIC, 'center', '#000');
  },
  click() { noise(0.2, 0.2, 800); tone(300, 0.2, 'sine', 0.2, 500, 0.9); tone(500, 0.3, 'sine', 0.2, 800, 2.7); },
});
// --- under the belts ---
add({
  id: 'horsedance', icon: '🕺', x: 2260, y: 852, w: 90, h: 48,
  draw(c, _m, a) {
    const on = a < 6;
    const hop = on ? -Math.abs(Math.sin(a * 9)) * 5 : 0;
    guy(c, 2300, 900 + hop, { s: 0.95, shirt: '#8ecae6', pants: '#111', la: on ? 1.4 : 0, ra: on ? 1.4 + Math.sin(a * 18) * 0.4 : 0.3, walk: on ? a * 18 : undefined });
    em(c, '🕶️', 2300, 866 + hop, 7);
    if (on) { em(c, '🐎', 2330, 884 - hop, 16, 0, true); txt(c, 'OP OP OP', 2296, 852, 6.5, '#ffd23f', IMPACT, 'center', '#000'); }
  },
  click() { for (let i = 0; i < 12; i++) tone(i % 4 === 3 ? 147 : 110, 0.09, 'sawtooth', 0.2, undefined, i * 0.14); },
});
add({
  id: 'honeybadger', icon: '🦡', x: 1470, y: 1154, w: 100, h: 46,
  draw(c, m, a) {
    const run = m.n > 0 && a < 3 ? Math.sin(a * 2.1) * 26 : 0;
    em(c, '🦡', 1510 + run, 1186, 24, 0, run > 0 && a < 1.5);
    em(c, '🐍', 1552, 1190, 12); em(c, '🐝', 1480 + wob(7, 4), 1166 + wob(9, 3), 7);
    if (a < 4) txt(c, "HONEY BADGER DON'T CARE", 1516, 1158, 6, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(180, 0.2, 'sawtooth', 0.3, 120); tone(160, 0.2, 'sawtooth', 0.3, 100, 0.25); },
});
add({
  id: 'sneeze', icon: '🐼', x: 1740, y: 552, w: 110, h: 48,
  draw(c, m, a) {
    const s = m.n > 0 && a < 0.5;
    const jump = m.n > 0 && a > 0.12 && a < 0.8 ? -Math.sin(((a - 0.12) / 0.68) * Math.PI) * 14 : 0;
    em(c, '🐼', 1778, 578 + jump, 32); em(c, '🐼', 1826 + (s ? -3 : 0), 590, 13);
    em(c, '🎋', 1750, 582, 16);
    if (s) txt(c, 'ACHOO', 1836, 574, 6, '#fff', IMPACT, 'center', '#000');
  },
  click() { nudge('facepalm', 0.2); nudge('bonk', 0.3); nudge('dramatic', 0.4); nudge('cucumber', 0.5); noise(0.12, 0.5, 2500); tone(900, 0.08, 'square', 0.2, 500); },
});
add({
  id: 'leekspin', icon: '🥬', x: 2180, y: 552, w: 70, h: 48,
  draw(c, _m, a) {
    const sp = a < 8 ? 12 : 2.5;
    guy(c, 2206, 600, { s: 0.95, shirt: '#2a9d8f', hair: '#48cae4', ra: 1.6 });
    c.save(); c.translate(2222, 574); c.rotate(T.now * sp); em(c, '🥬', 0, -8, 14); c.restore();
    if (a < 8) txt(c, `spins: ${Math.floor(a * sp / 6.28)}`, 2214, 554, 5.5, '#9dff7a', MONO, 'center', '#000');
  },
  click() { seq([69, 69, 71, 73, 71, 69, 73, 76, 73, 71, 69, 71], 0.13, 'square', 0.13); },
});
add({
  id: 'holdmybeer', icon: '🍺', x: 1400, y: 852, w: 120, h: 48,
  draw(c, m, a) {
    const go = m.n > 0 && a < 3;
    const k = go ? Math.min(1, a / 1.2) : 0;
    guy(c, 1424, 900, { s: 0.95, shirt: '#606c38', ra: go ? 0.4 : 1.5 });
    em(c, '🍺', go ? 1436 : 1470, 882, 10);
    const x = 1458 + k * 46; const y = 900 - Math.sin(k * Math.PI) * 26;
    c.save(); c.translate(x, y - 14); c.rotate(k * 6.28 * (go ? 1 : 0)); guy(c, 0, 14, { s: 0.95, shirt: '#bc6c25', la: go ? 2.6 : 1.5, ra: go ? 2.6 : 0 }); c.restore();
    if (go && a > 1.2) em(c, '💥', 1508, 892, 14);
    if (m.n > 0 && a < 4) txt(c, a < 1.2 ? 'hold my beer' : 'nailed it', 1450, 852, 6, '#fff', COMIC, 'center', '#000');
  },
  click() { tone(300, 1.1, 'sine', 0.2, 900); noise(0.2, 0.5, 600, 1.2); },
});
add({
  id: 'cucumber', icon: '🥒', x: 1060, y: 552, w: 110, h: 48,
  draw(c, m, a) {
    const j = m.n > 0 && a < 1 ? Math.sin(a * Math.PI) : 0;
    em(c, '🥒', 1088, 592, 16, 1.57);
    c.save(); c.translate(1126 + j * 20, 586 - j * 30); c.rotate(j * 1.2); em(c, j > 0 ? '🙀' : '🐈', 0, 0, j > 0 ? 20 : 22, 0, true); c.restore();
    if (m.n > 0 && a < 3) txt(c, 'IT WAS BEHIND ME THE WHOLE TIME', 1116, 548, 5, '#fff', IMPACT, 'center', '#000');
  },
  click() { nudge('grumpy', 0.15); nudge('catbox', 0.25); nudge('ceilingcat', 0.3); nudge('longcat', 0.4); nudge('keyboardcat', 0.35); nudge('bongo', 0.45); nudge('oiia', 0.5); nudge('boat', 0.55); sfx.meow(); tone(900, 0.2, 'sawtooth', 0.2, 1500); },
});
// --- in the ground ---
add({
  id: 'badgers', icon: '🍄', x: 2840, y: 1560, w: 180, h: 70,
  draw(c, _m, a) {
    const on = a < 7;
    const beat = Math.floor(a * 4);
    for (let i = 0; i < 6; i++) em(c, '🦡', 2860 + i * 22, 1600 + (on && beat % 16 < 12 && (beat + i) % 2 ? -8 : 0), 15, 0, i % 2 === 0);
    if (on && beat % 16 >= 12) em(c, '🍄', 3000, 1590, 20 + (beat % 2) * 6);
    else em(c, '🍄', 3000, 1596, 12);
    if (on && a > 5.5) { em(c, '🐍', 2920, 1570, 22 + wob(20, 3)); txt(c, 'SNAAAKE!', 2920, 1556, 7, '#9dff7a', IMPACT, 'center', '#000'); }
    else if (on) txt(c, beat % 16 < 12 ? 'badger '.repeat((beat % 12) % 4 + 1) : 'MUSHROOM MUSHROOM', 2920, 1574, 6, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 12; i++) tone(98, 0.1, 'square', 0.2, undefined, i * 0.25); tone(147, 0.4, 'square', 0.25, undefined, 3); tone(147, 0.4, 'square', 0.25, undefined, 3.5); tone(220, 1, 'sawtooth', 0.2, 440, 5.5); },
});
add({
  id: 'aliensguy', icon: '👽', x: 3470, y: 1556, w: 120, h: 76,
  draw(c, _m, a) {
    c.fillStyle = '#1b1410'; c.beginPath(); c.ellipse(3530, 1598, 58, 34, 0, 0, 7); c.fill();
    guy(c, 3512, 1626, { s: 1.2, shirt: '#3a3b48', la: a < 4 ? 1.9 : 0.4, ra: a < 4 ? 1.9 : 0.4 });
    c.fillStyle = '#5c4033'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(3512 + i * 2.5, 1586); c.lineTo(3512 + i * 5.5, 1572 + Math.abs(i) * 2); c.lineTo(3513 + i * 2.5, 1586); c.fill(); R(c, 3511.5 + i * 2.5, 1578, 1.6, 8, '#5c4033'); }
    em(c, '🏺', 3556, 1614, 14);
    if (a < 5) txt(c, "I'm not saying it was memes", 3530, 1562, 5.5, '#fff', COMIC, 'center', '#000');
    if (a > 1.5 && a < 5) txt(c, 'BUT IT WAS MEMES', 3530, 1640, 7.5, '#ffd23f', IMPACT, 'center', '#000');
  },
  click() { tone(200, 1.2, 'sine', 0.15, 800); tone(203, 1.2, 'sine', 0.15, 812); },
});
add({
  id: 'first', icon: '🦴', x: 4250, y: 1560, w: 110, h: 60,
  draw(c, m, a) {
    em(c, '🦴', 4276, 1590, 18, 0.5); em(c, '💀', 4302, 1586, 18);
    R(c, 4318, 1576, 38, 16, '#f4f1ea'); txt(c, m.n > 3 ? 'still first' : 'FIRST!', 4337, 1584.5, 7, '#111', IMPACT);
    txt(c, a < 4 ? 'posted 65,000,000 years ago · 0 replies' : '', 4310, 1606, 4.5, '#8d99ae', MONO);
  },
  click() { sfx.ding(); },
});
add({
  id: 'tubes', icon: '🧪', x: 560, y: 1580, w: 420, h: 40,
  draw(c, _m, a) {
    c.strokeStyle = '#4a6a7a'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(570, 1600); c.lineTo(970, 1600); c.stroke();
    c.strokeStyle = 'rgba(160,220,240,0.35)'; c.lineWidth = 11; c.beginPath(); c.moveTo(570, 1600); c.lineTo(970, 1600); c.stroke(); c.lineCap = 'butt';
    for (let x = 620; x < 970; x += 80) R(c, x, 1590, 5, 20, '#35505e');
    const sp = a < 6 ? 220 : 40;
    ['🐈', '📧', '🐈', '🎵', '🐈‍⬛', '📹'].forEach((e, i) => { const x = 575 + ((T.now * sp + i * 66) % 390); em(c, e, x, 1600, 9); });
    if (a < 6) txt(c, 'THE INTERNET IS A SERIES OF TUBES', 770, 1578, 6.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 8; i++) tone(300 + i * 90, 0.06, 'sine', 0.2, 500 + i * 90, i * 0.07); },
});
void sign; void floatText;
