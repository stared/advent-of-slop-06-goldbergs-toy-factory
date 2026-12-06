// December in the factory: winter holidays of many houses, as things to find.
// The jokes are on the holiday internet (regifting, group chats, the yearly arguments), never on the faiths.
import { type C2D, COMIC, IMPACT, MONO, R, T, bubble, burst, circ, em, guy, line, noise, seq, sfx, tone, txt } from './engine';
import { add, nudge } from './memes';
import { ev } from './line';
import { frame, plat, sign, wob, ease } from './kit';

const D = new Date();
const DEC = D.getMonth() === 11;
const DAY = D.getDate();
const flame = (c: C2D, x: number, y: number, s = 1, ph = 0) => {
  const f = 1 + Math.sin(T.now * 9 + ph) * 0.15;
  c.fillStyle = '#ff9f1c'; c.beginPath(); c.ellipse(x, y - 3 * s * f, 1.8 * s, 3.4 * s * f, 0, 0, 7); c.fill();
  c.fillStyle = '#fff3b0'; c.beginPath(); c.ellipse(x, y - 2 * s, 0.8 * s, 1.6 * s, 0, 0, 7); c.fill();
};
/** One of the workshop elves: green jacket, pointed hat. */
const elf = (c: C2D, x: number, y: number, o: { flip?: boolean; ra?: number; la?: number; s?: number } = {}) => {
  const s = o.s ?? 0.8;
  guy(c, x, y, { s, shirt: '#2a9d8f', pants: '#c1121f', hair: '#e9c46a', flip: o.flip, ra: o.ra, la: o.la });
  c.fillStyle = '#c1121f'; c.beginPath(); c.moveTo(x - 5 * s, y - 41 * s); c.lineTo(x + 5 * s, y - 41 * s); c.lineTo(x + (o.flip ? 4 : -4) * s, y - 54 * s); c.fill();
  circ(c, x + (o.flip ? 4 : -4) * s, y - 54 * s, 1.6 * s, '#fff');
};

// ---------- Christmas ----------
add({
  id: 'xmastree', icon: '🎄', x: 2556, y: 200, w: 88, h: 96,
  draw(c, m, a) {
    R(c, 2596, 282, 8, 12, '#6b4a2e');
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#1f7a4d' : '#196b43'; c.beginPath(); c.moveTo(2600, 208 + i * 16); c.lineTo(2600 - 16 - i * 8, 240 + i * 16); c.lineTo(2600 + 16 + i * 8, 240 + i * 16); c.fill(); }
    const on = m.n > 0 && a < 8;
    for (let i = 0; i < 14; i++) { const y = 228 + ((i * 29) % 56); const w = (y - 204) * 0.42; const x = 2600 + Math.sin(i * 2.4) * w; const lit = on ? Math.sin(T.now * 8 + i * 1.3) > 0 : Math.sin(T.now * 1.5 + i) > 0.6; circ(c, x, y, lit ? 2.6 : 1.8, lit ? ['#ffd23f', '#ff5fa2', '#7df9ff', '#ff4d4d'][i % 4] ?? '#fff' : '#7a8b7a'); }
    em(c, '⭐', 2600, 206, on ? 14 + wob(10, 2) : 11);
    em(c, '🎁', 2574, 288, 11); em(c, '🎁', 2626, 289, 9); em(c, '📦', 2586, 290, 8);
    if (on) txt(c, a < 4 ? 'O MEMEBAUM' : 'the lights: tangled since 1997', 2600, 196, a < 4 ? 8 : 5, '#fff', a < 4 ? IMPACT : COMIC, 'center', '#000');
  },
  click() { seq([67, 72, 72, 72, 74, 76, 76, 76], 0.18, 'triangle', 0.22); },
});
add({
  id: 'elves', icon: '🧝', x: 3262, y: 440, w: 98, h: 60,
  draw(c, m, a) {
    const busy = T.now - ev.wrap < 0.8 || (m.n > 0 && a < 4);
    R(c, 3266, 452, 90, 5, '#c1121f'); R(c, 3266, 457, 4, 84, '#8d99ae'); R(c, 3352, 457, 4, 84, '#8d99ae');
    sign(c, "SANTA'S WORKSHOP · MEME DEPT", 3311, 446, 5, '#fff', '#c1121f');
    for (let i = 0; i < 3; i++) { circ(c, 3286 + i * 25, 464, 6, ['#c1121f', '#1f7a4d', '#ffd23f'][i] ?? '#fff'); circ(c, 3286 + i * 25, 464, 2, '#fff'); }
    elf(c, 3276, 498, { ra: busy ? 1.6 + wob(24, 0.5) : 1.2, s: 0.75 });
    elf(c, 3346, 498, { flip: true, ra: busy ? 1.6 + wob(24, 0.5, 1) : 1.2, s: 0.75 });
    R(c, 3266, 498, 22, 3, '#6b4a2e'); R(c, 3336, 498, 22, 3, '#6b4a2e');
    if (m.n > 0 && a < 4) bubble(c, ['we used to make toys.', 'memes need no batteries', 'union break at 3'][m.n % 3] ?? '', 3311, 432, 5.5);
  },
  click() { for (let i = 0; i < 5; i++) tone(1400 + (i % 2) * 300, 0.05, 'sine', 0.15, undefined, i * 0.1); },
});
add({
  id: 'reindeer', icon: '🦌', x: 2696, y: 236, w: 104, h: 60,
  draw(c, m, a) {
    const on = m.n > 0 && a < 5;
    for (let i = 0; i < 3; i++) em(c, '🦌', 2716 + i * 30, 276 + (on ? Math.abs(Math.sin(a * 8 + i)) * -5 : 0), 26, 0, true);
    c.strokeStyle = '#1f7a4d'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2706, 262); c.quadraticCurveTo(2745, 250 + wob(2, 2), 2790, 262); c.stroke();
    for (let i = 0; i < 6; i++) circ(c, 2712 + i * 15, 259 - Math.sin((i / 5) * 3.14) * 5, 1.6, Math.sin(T.now * 5 + i) > 0 ? '#ffd23f' : '#ff4d4d');
    if (on) txt(c, a < 2.5 ? 'nine reindeer. one night a year.' : 'the other 364: content creators', 2748, 240, 5.2, '#fff', COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 8; i++) tone(2000 + (i % 2) * 500, 0.04, 'sine', 0.14, undefined, i * 0.08); },
});
add({
  id: 'whiteelephant', icon: '🎁', x: 1196, y: 552, w: 130, h: 48,
  draw(c, m, a) {
    const p = m.n % 3;
    for (let i = 0; i < 3; i++) guy(c, 1216 + i * 44, 600, { s: 0.9, shirt: ['#c1121f', '#1f7a4d', '#3a86ff'][i] ?? '#fff', ra: i === p ? 1.6 : 0.3, long: i === 1 });
    const k = a < 0.5 ? ease(a / 0.5) : 1; const from = 1216 + ((p + 2) % 3) * 44; const to = 1216 + p * 44;
    em(c, '🎁', from + (to - from) * k + 10, 578 - Math.sin(k * 3.14) * 12, 13);
    if (m.n > 0 && a < 4) txt(c, m.n % 4 === 3 ? 'it was socks. it is always socks.' : `stolen ${m.n} time${m.n > 1 ? 's' : ''}`, 1260, 554, 5.5, '#fff', COMIC, 'center', '#000');
  },
  click() { sfx.pop(); },
});
add({
  id: 'uglysweater', icon: '🧶', x: 2136, y: 852, w: 90, h: 48,
  draw(c, m, a) {
    guy(c, 2176, 900, { s: 1.0, shirt: '#c1121f', ra: m.n > 0 && a < 3 ? 2.4 : 0.3, la: m.n > 0 && a < 3 ? 2.4 : 0.3 });
    for (let i = 0; i < 4; i++) { R(c, 2170 + i * 3, 876 + (i % 2) * 2, 2, 2, '#fff'); R(c, 2170 + i * 3, 882 - (i % 2) * 2, 2, 2, '#1f7a4d'); }
    circ(c, 2176, 879, 1.5, Math.sin(T.now * 6) > 0 ? '#ffd23f' : '#fff');
    if (m.n > 0 && a < 4) txt(c, a < 2 ? 'UGLY SWEATER' : 'worn ironically since 2011', 2180, 852, a < 2 ? 6.5 : 5, '#fff', a < 2 ? IMPACT : COMIC, 'center', '#000');
  },
  click() { seq([64, 64, 64, null, 64, 64, 64], 0.13, 'square', 0.16); },
});
add({
  id: 'fruitcake', icon: '🍰', x: 2492, y: 852, w: 84, h: 48,
  draw(c, m, a) {
    R(c, 2512, 888, 44, 4, '#6b4a2e'); R(c, 2532, 892, 4, 8, '#6b4a2e');
    c.fillStyle = '#7a4a2a'; c.beginPath(); c.roundRect(2518, 874, 32, 14, 3); c.fill();
    for (let i = 0; i < 7; i++) circ(c, 2522 + i * 4, 878 + ((i * 5) % 8), 1.4, ['#e63946', '#9dff7a', '#ffd23f'][i % 3] ?? '#fff');
    c.strokeStyle = 'rgba(220,240,255,0.7)'; c.lineWidth = 1; c.beginPath(); c.arc(2534, 888, 20, Math.PI, 0); c.stroke();
    txt(c, `regifted ${39 + m.n}×`, 2534, 862 + (a < 0.3 ? -2 : 0), 5, '#c9c4d6', MONO);
    if (m.n > 0 && a < 4) txt(c, 'FRUITCAKE. NOBODY EATS IT.', 2534, 852, 5, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(140, 0.3, 'triangle', 0.3, 100); },
});
add({
  id: 'elfshelf', icon: '👀', x: 696, y: 336, w: 70, h: 62,
  draw(c, m, a) {
    R(c, 700, 388, 62, 4, '#6b4a2e'); R(c, 706, 392, 3, 8, '#3a2a1e'); R(c, 754, 392, 3, 8, '#3a2a1e');
    em(c, '📕', 748, 380, 10);
    const dx = Math.sin(T.now * 0.7) * 1.2;
    R(c, 722, 372, 12, 16, '#c1121f'); R(c, 720, 384, 6, 3, '#c1121f'); R(c, 730, 384, 6, 3, '#c1121f');
    circ(c, 728, 366, 6.5, '#f1c27d'); c.fillStyle = '#c1121f'; c.beginPath(); c.moveTo(721, 363); c.lineTo(735, 363); c.lineTo(731, 350); c.fill(); circ(c, 731, 350, 1.5, '#fff');
    circ(c, 725.5 + dx, 366, 1.3, '#111'); circ(c, 730.5 + dx, 366, 1.3, '#111'); R(c, 725, 369.5, 6, 0.8, '#111');
    if (m.n > 0 && a < 5) txt(c, a < 2.5 ? 'he sees you when you are scrolling' : 'he moved. nobody moved him.', 731, 340, 4.8, '#fff', COMIC, 'center', '#000');
  },
  click() { tone(1800, 0.3, 'sine', 0.12, 1700); },
});
add({
  id: 'xmasfilm', icon: '📺', x: 3604, y: 928, w: 130, h: 86,
  draw(c, m, a) {
    R(c, 3608, 932, 122, 78, '#111'); R(c, 3612, 936, 114, 46, '#16213e');
    R(c, 3660, 946, 18, 36, '#3a3b48'); for (let i = 0; i < 6; i++) R(c, 3663 + (i % 2) * 8, 949 + Math.floor(i / 2) * 10, 4, 5, '#ffd23f');
    em(c, '💥', 3669, 944, 12 + wob(6, 2)); em(c, '🎄', 3626, 972, 12); em(c, '🚁', 3704 + wob(1, 6), 948, 10);
    const yes = 50 + ((m.n * 37) % 41) - 20;
    R(c, 3612, 986, 114, 9, '#c1121f'); R(c, 3612, 986, 114 * (yes / 100), 9, '#1f7a4d');
    txt(c, `IT IS ${yes}%`, 3616, 990.5, 5, '#fff', IMPACT, 'left'); txt(c, `IT IS NOT ${100 - yes}%`, 3722, 990.5, 5, '#fff', IMPACT, 'right');
    txt(c, m.n > 0 && a < 4 ? 'the group chat has been arguing since 1988' : 'IS THIS A CHRISTMAS FILM?', 3669, 1003, 5, '#fff', MONO);
  },
  click() { tone(300, 0.1, 'square', 0.2); tone(250, 0.1, 'square', 0.2, undefined, 0.15); },
});
add({
  id: 'gingerbread', icon: '🍪', x: 1856, y: 552, w: 110, h: 48,
  draw(c, m, a) {
    const fell = m.n % 2 === 1;
    R(c, 1866, 592, 90, 4, '#6b4a2e');
    if (!fell) { R(c, 1892, 572, 30, 20, '#b5651d'); c.fillStyle = '#8d4f17'; c.beginPath(); c.moveTo(1888, 572); c.lineTo(1907, 558); c.lineTo(1926, 572); c.fill(); R(c, 1904, 580, 6, 12, '#fff'); for (let i = 0; i < 4; i++) circ(c, 1894 + i * 9, 572, 1.5, '#fff'); }
    else { c.save(); c.translate(1907, 590); c.rotate(0.3); R(c, -22, -6, 30, 6, '#b5651d'); c.rotate(-0.7); R(c, -4, -8, 28, 5, '#8d4f17'); c.restore(); em(c, '🍬', 1930, 586, 7); }
    em(c, '🍪', 1946, 582, 12, fell && a < 1 ? wob(30, 0.3) : 0);
    if (m.n > 0 && a < 4) txt(c, fell ? 'NAILED IT' : 'structural icing: reapplied', 1910, 554, fell ? 7 : 5, '#fff', fell ? IMPACT : COMIC, 'center', '#000');
  },
  click(m) { if (m.n % 2 === 1) noise(0.3, 0.4, 900); else sfx.yes(); },
});
add({
  id: 'giftcat', icon: '🐈', x: 3166, y: 552, w: 88, h: 48,
  draw(c, m, a) {
    em(c, '🎁', 3186, 584, 20); R(c, 3212, 578, 34, 22, '#b08968'); R(c, 3212, 578, 34, 3, '#8d6e4f');
    em(c, '🐈', 3229, 574 + (m.n > 0 && a < 0.4 ? -4 : 0), 22);
    if (m.n > 0 && a < 4) txt(c, 'the gift: ignored.  the box: 10/10', 3210, 554, 5, '#fff', COMIC, 'center', '#000');
  },
  click() { sfx.meow(); },
});
add({
  id: 'adventcal', icon: '🗓️', x: 4166, y: 1228, w: 124, h: 86,
  draw(c, m, a) {
    frame(c, 4170, 1232, 116, 78, '#7a1f2b', '#ffd23f');
    for (let i = 0; i < 24; i++) {
      const x = 4174 + (i % 8) * 14; const y = 1236 + Math.floor(i / 8) * 24;
      const open = DEC ? i + 1 <= DAY : i < m.n;
      R(c, x, y, 12, 21, open ? '#16213e' : '#a12b3b'); c.strokeStyle = '#ffd23f'; c.lineWidth = 0.4; c.strokeRect(x, y, 12, 21);
      if (open) em(c, i + 1 === 6 ? '🧸' : ['🍫', '⭐', '🐸', '🔔', '🐕', '🍬', '🐈', '🕯️'][i % 8] ?? '🍫', x + 6, y + 11, i + 1 === 6 ? 9 + wob(5, 1) : 7);
      else txt(c, String(i + 1), x + 6, y + 11, 6, '#ffd23f', IMPACT);
    }
    if (m.n > 0 && a < 4) txt(c, 'door 6: you are in it', 4228, 1318, 5.5, '#ffd23f', COMIC, 'center', '#000');
  },
  click() { sfx.ding(); },
});
// ---------- Yule and the solstice ----------
add({
  id: 'yulelog', icon: '🪵', x: 1716, y: 1150, w: 116, h: 50,
  draw(c, m, a) {
    R(c, 1724, 1158, 100, 42, '#5c3a3a'); R(c, 1720, 1154, 108, 6, '#8d99ae'); R(c, 1738, 1168, 72, 32, '#16110f');
    em(c, '🪵', 1774, 1190, 20);
    for (let i = 0; i < 5; i++) flame(c, 1760 + i * 7, 1184, 2 + (i % 2), i);
    R(c, 1738, 1196, 72 * ((T.now * 0.02) % 1), 2, '#e63946');
    txt(c, m.n > 0 && a < 5 ? 'yule_log_10_hours.mp4' : '▶ 9:59:59', 1774, 1164, 4.2, '#c9c4d6', MONO);
    if (m.n > 0 && a < 5) txt(c, 'the oldest livestream', 1774, 1150, 5.5, '#fff', COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 6; i++) noise(0.04, 0.25, 2500, i * 0.17 + (i % 2) * 0.05, 'highpass'); },
});
// The straw goat: built every year, and every year somebody burns it. The roof laser counts as somebody.
const goat = { burned: 0, since: 0 };
add({
  id: 'yulegoat', icon: '🐐', x: 2876, y: 216, w: 104, h: 80,
  draw(c, m, a) {
    const burning = m.n > 0 && a < 4;
    const ash = m.n > 0 && a >= 4 && a < 7;
    R(c, 2940, 232, 36, 20, '#f4f1ea'); txt(c, 'YEARS SINCE', 2958, 238, 3.6, '#111', IMPACT); txt(c, 'GOAT BURNED', 2958, 243, 3.6, '#111', IMPACT); txt(c, '0', 2958, 248.5, 5, '#e63946', IMPACT); R(c, 2957, 252, 2, 42, '#6b4a2e');
    if (ash) { em(c, '💨', 2910, 280, 16); txt(c, 'rebuilding…', 2910, 262, 5, '#c9c4d6', COMIC); return; }
    c.strokeStyle = burning ? '#5c3a1a' : '#e9c46a'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(2892, 268); c.lineTo(2926, 268); c.moveTo(2894, 268); c.lineTo(2892, 292); c.moveTo(2924, 268); c.lineTo(2926, 292); c.moveTo(2924, 266); c.lineTo(2932, 250); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(2931, 248); c.quadraticCurveTo(2924, 236, 2916, 240); c.moveTo(2933, 248); c.quadraticCurveTo(2930, 234, 2922, 234); c.stroke(); c.lineCap = 'butt';
    for (const y of [262, 274]) R(c, 2896, y, 26, 1.5, '#c1121f');
    R(c, 2928, 246, 8, 5, burning ? '#5c3a1a' : '#e9c46a');
    if (burning) { for (let i = 0; i < 7; i++) flame(c, 2890 + i * 6, 270 - (i % 3) * 8, 3.5, i); txt(c, 'EVERY. YEAR.', 2910, 224, 7, '#ff9f1c', IMPACT, 'center', '#000'); }
  },
  click() { goat.burned++; goat.since = T.now; noise(2.5, 0.35, 900); tone(200, 0.4, 'sawtooth', 0.15, 500); },
});
add({
  id: 'krampus', icon: '👹', x: 2746, y: 1424, w: 110, h: 76,
  draw(c, m, a) {
    const on = m.n > 0 && a < 5;
    guy(c, 2790, 1500, { s: 1.4, shirt: '#3b2a20', pants: '#3b2a20', skin: '#8c2f39', hair: '#1a1210', ra: on ? 2.2 + wob(10, 0.3) : 0.5 });
    c.strokeStyle = '#e6ddc8'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(2785, 1442); c.quadraticCurveTo(2776, 1432, 2780, 1424); c.moveTo(2795, 1442); c.quadraticCurveTo(2806, 1432, 2802, 1424); c.stroke(); c.lineCap = 'butt';
    R(c, 2790, 1456, 2, 6, '#e63946');
    em(c, '🧺', 2772, 1470, 12); em(c, '⛓️', 2806, 1484, 8);
    R(c, 2820, 1444, 32, 44, '#f4f1ea'); txt(c, 'NAUGHTY', 2836, 1450, 4.5, '#c1121f', IMPACT);
    ['reposters', 'reply-all', 'spoilers', on ? 'YOU (3 reposts)' : '…'].forEach((l, i) => txt(c, l, 2823, 1459 + i * 7, i === 3 && on ? 3.6 : 4, i === 3 && on ? '#c1121f' : '#333', MONO, 'left'));
    if (on) txt(c, 'KRAMPUS HAS READ YOUR POSTS', 2800, 1420, 5.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 6; i++) noise(0.05, 0.3, 3500, i * 0.14, 'highpass'); tone(90, 0.8, 'sawtooth', 0.2, 70); },
});
add({
  id: 'mistletoe', icon: '🌿', x: 2530, y: 612, w: 66, h: 60,
  draw(c, m, a) {
    line(c, 2563, 612, 2563, 630 , '#6b4a2e', 1);
    em(c, '🌿', 2563, 640, 18, wob(1.5, 0.15)); circ(c, 2560, 646, 1.6, '#fff'); circ(c, 2566, 648, 1.6, '#fff'); R(c, 2560, 630, 6, 3, '#c1121f');
    if (m.n > 0 && a < 4) { em(c, '😳', 2548, 664, 9); em(c, '😳', 2578, 664, 9); txt(c, a < 2 ? 'both: suddenly very interested in their phones' : 'evergreen since the druids', 2563, 676, 4.4, '#fff', COMIC, 'center', '#000'); }
  },
  click() { tone(880, 0.15, 'sine', 0.2, 1100); },
});
add({
  id: 'wassail', icon: '🍵', x: 3166, y: 852, w: 104, h: 48,
  draw(c, m, a) {
    const on = m.n > 0 && a < 6;
    for (let i = 0; i < 3; i++) guy(c, 3186 + i * 30, 900, { s: 0.9, shirt: ['#1f7a4d', '#c1121f', '#6a4c93'][i] ?? '#fff', long: i === 1, ra: 1.5, lean: on ? Math.sin(a * 4 + i) * 0.08 : 0 });
    for (let i = 0; i < 3; i++) em(c, '🍵', 3198 + i * 30, 874, 7);
    if (on) { for (let i = 0; i < 3; i++) em(c, '🎶', 3190 + i * 28, 858 - ((a * 12 + i * 5) % 14), 7); txt(c, 'WASSAIL!', 3220, 850, 6.5, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { seq([60, 65, 65, 67, 69, 65, 69, 72], 0.2, 'triangle', 0.2); seq([57, 60, 60, 64, 65, 60, 65, 69], 0.2, 'sine', 0.12); },
});
add({
  id: 'wreath', icon: '🌲', x: 1376, y: 1150, w: 70, h: 50,
  draw(c, m, a) {
    c.strokeStyle = '#1f7a4d'; c.lineWidth = 7; c.beginPath(); c.arc(1410, 1176, 14, 0, 7); c.stroke();
    c.strokeStyle = '#2d9b63'; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.arc(1410, 1176, 14, T.now * 0.2, T.now * 0.2 + 6.28); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 5; i++) circ(c, 1410 + Math.cos(i * 1.26) * 14, 1176 + Math.sin(i * 1.26) * 14, 1.8, '#e63946');
    em(c, '🎀', 1410, 1192, 9);
    if (m.n > 0 && a < 4) txt(c, 'evergreen: the original "still alive" post', 1410, 1152, 4.6, '#fff', COMIC, 'center', '#000');
  },
  click() { seq([72, 76, 79], 0.15, 'sine', 0.2); },
});
add({
  id: 'solstice', icon: '🌄', x: 1656, y: 240, w: 100, h: 56,
  draw(c, m, a) {
    const on = m.n > 0 && a < 6;
    if (on) { const g = c.createLinearGradient(1700, 0, 1760, 0); g.addColorStop(0, 'rgba(255,220,120,0.7)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(1700, 268, 60, 8); circ(c, 1668, 272, 8 + wob(3, 1), '#ffd23f'); }
    for (const x of [1686, 1716]) { R(c, x, 262, 8, 32, '#8b8fa3'); R(c, x + 1, 262, 2, 32, '#a3a7b8'); }
    R(c, 1682, 256, 46, 7, '#8b8fa3'); R(c, 1738, 270, 7, 24, '#8b8fa3');
    if (on) txt(c, a < 3 ? 'SHORTEST DAY: 21 DEC' : 'it gets brighter from here', 1706, 244, a < 3 ? 6 : 5, '#ffd23f', a < 3 ? IMPACT : COMIC, 'center', '#000');
  },
  click() { tone(220, 2, 'sine', 0.2, 330); tone(330, 2, 'sine', 0.12, 440, 0.5); },
});
add({
  id: 'yulecat', icon: '😼', x: 2000, y: 232, w: 110, h: 64,
  draw(c, m, a) {
    c.save(); c.translate(2052, 262); c.scale(1.5, 1.25); em(c, '🐈‍⬛', 0, 0, 40, 0, true); c.restore();
    circ(c, 2034, 250, 2, '#ffd23f'); circ(c, 2042, 250, 2, '#ffd23f');
    em(c, '🧦', 2096, 284, 12, m.n > 0 && a < 1 ? wob(20, 0.3) : 0);
    if (m.n > 0 && a < 5) txt(c, a < 2.5 ? 'THE YULE CAT' : 'got new socks? then you are safe.', 2054, 232, a < 2.5 ? 7 : 5, '#fff', a < 2.5 ? IMPACT : COMIC, 'center', '#000');
  },
  click() { tone(140, 0.7, 'sawtooth', 0.2, 90); },
});
// ---------- Hanukkah ----------
const nights = D.getFullYear() === 2026 && DEC && DAY >= 4 && DAY <= 11 ? DAY - 3 : 0;
add({
  id: 'menorah', icon: '🕎', x: 3800, y: 546, w: 100, h: 54,
  draw(c, m, a) {
    const lit = Math.min(8, Math.max(nights, 0) + m.n) || 0;
    R(c, 3810, 592, 80, 4, '#6b4a2e');
    R(c, 3848, 572, 4, 20, '#ffd23f'); R(c, 3838, 590, 24, 3, '#ffd23f');
    for (let i = 0; i < 9; i++) {
      const x = 3818 + i * 8; const sh = i === 4;
      c.strokeStyle = '#ffd23f'; c.lineWidth = 1.5; if (!sh) { c.beginPath(); c.moveTo(x, 568); c.quadraticCurveTo(x, 584 - Math.abs(i - 4) * 2, 3850, 584); c.stroke(); }
      R(c, x - 1.2, sh ? 556 : 562, 2.4, sh ? 16 : 7, sh ? '#fff' : '#a2d2ff');
      // the shamash is always lit; the others from the right, one more each night
      if (sh || (i > 4 ? 8 - i : 7 - i) < lit) flame(c, x, sh ? 556 : 562, 1.1, i);
    }
    if (m.n > 0 && a < 5) txt(c, lit >= 8 ? 'all eight. the group chat got 8 photos.' : `night ${lit} of 8`, 3850, 546, 5.5, '#fff', COMIC, 'center', '#000');
  },
  click() { tone(660, 0.5, 'sine', 0.2); tone(880, 0.6, 'sine', 0.12, undefined, 0.15); },
});
const dr = { face: 0, gelt: 5 };
add({
  id: 'dreidel', icon: '🪙', x: 4036, y: 552, w: 90, h: 48,
  draw(c, m, a) {
    const spin = m.n > 0 && a < 1.6;
    const L = ['נ', 'ג', 'ה', 'ש'];
    c.save(); c.translate(4062, 582); c.rotate(spin ? 0 : 0.25); const sx = spin ? Math.cos(a * 22) : 1;
    c.scale(sx, 1); R(c, -8, -10, 16, 14, '#3a86ff'); c.fillStyle = '#3a86ff'; c.beginPath(); c.moveTo(-8, 4); c.lineTo(8, 4); c.lineTo(0, 13); c.fill(); R(c, -1.5, -17, 3, 7, '#8d99ae');
    if (!spin) txt(c, L[dr.face] ?? 'נ', 0, -2.5, 10, '#fff', 'serif'); c.restore();
    for (let i = 0; i < Math.min(9, dr.gelt); i++) em(c, '🪙', 4090 + (i % 3) * 9, 592 - Math.floor(i / 3) * 6, 9);
    if (m.n > 0 && a > 1.6 && a < 6) txt(c, ['nun: nothing happens', 'gimel: take the whole pot', 'hei: take half', 'shin: put one in'][dr.face] ?? '', 4080, 554, 5, '#fff', COMIC, 'center', '#000');
  },
  click() {
    dr.face = Math.floor(Math.random() * 4);
    setTimeout(() => { dr.gelt = dr.face === 1 ? dr.gelt + 4 : dr.face === 2 ? Math.max(1, Math.ceil(dr.gelt / 2)) : dr.face === 3 ? dr.gelt + 1 : dr.gelt; if (dr.gelt > 9) dr.gelt = 3; }, 1600);
    for (let i = 0; i < 12; i++) tone(500 + i * 20, 0.03, 'triangle', 0.12, undefined, i * 0.12);
  },
});
add({
  id: 'latkes', icon: '🥔', x: 1096, y: 852, w: 126, h: 48,
  draw(c, m, a) {
    R(c, 1104, 888, 110, 4, '#6b4a2e');
    c.fillStyle = '#2c2d38'; c.beginPath(); c.ellipse(1134, 884, 20, 5, 0, 0, 7); c.fill(); R(c, 1152, 882, 16, 2.5, '#2c2d38');
    for (let i = 0; i < 3; i++) { c.fillStyle = '#d4a04a'; c.beginPath(); c.ellipse(1124 + i * 9, 881 - (m.n > 0 && a < 0.6 && i === 1 ? Math.sin(a * 5.2) * 14 : 0), 5.5, 2.4, 0, 0, 7); c.fill(); }
    const v = m.n % 2;
    R(c, 1176, 870, 12, 18, '#f4f1ea'); R(c, 1194, 870, 12, 18, '#e9c46a'); txt(c, 'sour', 1182, 866, 3.6, '#fff', MONO); txt(c, 'apple', 1200, 866, 3.6, '#fff', MONO);
    em(c, '👑', v === 0 ? 1182 : 1200, 860 + wob(4, 1), 7);
    if (m.n > 0 && a < 4) txt(c, 'sour cream or applesauce: the thread is 400 replies long', 1160, 850, 4.4, '#fff', COMIC, 'center', '#000');
  },
  click() { noise(0.6, 0.3, 4500, 0, 'highpass'); },
});
// ---------- more houses, more lights ----------
add({
  id: 'stnicholas', icon: '🥾', x: 1590, y: 1152, w: 104, h: 48,
  draw(c, m, a) {
    c.save(); c.translate(826, 0);
    for (let i = 0; i < 4; i++) { em(c, '🥾', 780 + i * 22, 1190, 15); if (m.n > 0 || (DEC && DAY >= 6)) em(c, ['🍊', '🍬', '🍫', '🥜'][i] ?? '🍊', 780 + i * 22, 1178 - (a < 0.5 ? Math.sin(a * 6.28) * 4 : 0), 7); }
    if (m.n > 0 && a < 5) txt(c, DEC && DAY === 6 ? '6 DEC: SAINT NICHOLAS CAME LAST NIGHT' : 'boots out on 5 Dec. filled by morning.', 816, 1154, 4.8, '#fff', COMIC, 'center', '#000');
    c.restore();
  },
  click() { for (let i = 0; i < 4; i++) tone(800 + i * 150, 0.08, 'sine', 0.2, undefined, i * 0.1); },
});
add({
  id: 'lucia', icon: '🕯️', x: 606, y: 1238, w: 130, h: 76, glow: true,
  draw(c, m, a) {
    plat(c, 606, 1310, 130);
    const on = m.n > 0 && a < 8;
    const w = on ? Math.min(60, a * 9) : 0;
    const g = c.createRadialGradient(640 + w, 1266, 0, 640 + w, 1266, 46); g.addColorStop(0, 'rgba(255,225,150,0.4)'); g.addColorStop(1, 'rgba(255,225,150,0)'); c.fillStyle = g; c.fillRect(590 + w, 1220, 100, 92);
    for (let i = 0; i < 3; i++) guy(c, 640 + w - i * 20, 1310, { s: i === 0 ? 1.1 : 0.85, shirt: '#f8f9fa', hair: '#e9c46a', long: true, dress: true, ra: 1.3, walk: on ? a * 6 + i : undefined });
    for (let i = 0; i < 4; i++) { R(c, 635 + w + i * 3.4, 1259, 1.4, 4, '#fff'); flame(c, 635.7 + w + i * 3.4, 1259, 0.8, i); }
    R(c, 634 + w, 1263, 13, 1.5, '#1f7a4d'); R(c, 636 + w, 1282, 9, 2, '#c1121f');
    em(c, '🥐', 652 + w, 1282, 7);
    if (on) txt(c, '13 DEC: SAINT LUCIA brings light and saffron buns', 672, 1236, 4.6, '#fff3b0', COMIC, 'center', '#000');
  },
  click() { seq([67, 72, 71, 69, 67, 65, 64], 0.3, 'sine', 0.2); },
});
add({
  id: 'threekings', icon: '👑', x: 3116, y: 232, w: 116, h: 64,
  draw(c, m, a) {
    c.save(); c.translate(-212, 0);
    const on = m.n > 0 && a < 6;
    em(c, '🌟', 3434, 240, on ? 14 + wob(8, 2) : 10);
    for (let i = 0; i < 3; i++) { guy(c, 3350 + i * 28, 294, { s: 0.95, shirt: ['#6a4c93', '#c1121f', '#1f7a4d'][i] ?? '#fff', skin: ['#f1c27d', '#8d5524', '#c68642'][i], ra: 1.4, walk: on ? a * 5 + i : undefined }); em(c, '👑', 3350 + i * 28, 250, 9); em(c, on && a > 3 && i === 2 ? '💳' : '🎁', 3361 + i * 28, 270, 7); }
    txt(c, '20 K+M+B 27', 3386, 300, 4, '#f4f1ea', MONO);
    if (on) txt(c, a < 3 ? '6 JAN: THREE KINGS' : 'gold, frankincense, and a gift card', 3386, 232, a < 3 ? 6 : 5, '#fff', a < 3 ? IMPACT : COMIC, 'center', '#000');
    c.restore();
  },
  click() { seq([62, 62, 69, 69, 71, 71, 69], 0.2, 'triangle', 0.2); },
});
add({
  id: 'befana', icon: '🧹', x: 0, y: 0, w: 70, h: 50, always: true,
  draw(c, m, a) {
    const x = 5200 - ((T.now * 42 + 900) % 5600);
    const y = 130 + Math.sin(T.now * 0.9) * 20;
    m.x = x - 35; m.y = y - 25;
    em(c, '🧹', x + 4, y + 6, 30, 0.9); guy(c, x, y + 8, { s: 0.8, shirt: '#6a4c93', hair: '#adb5bd', long: true, dress: true, flip: true, ra: 1.5 }); em(c, '🧣', x, y - 16, 8);
    if (m.n > 0 && a < 5) { txt(c, 'LA BEFANA, 6 JAN', x, y - 40, 6, '#fff', IMPACT, 'center', '#000'); txt(c, 'sweets for the kind, coal for reposters', x, y - 32, 4.6, '#fff', COMIC, 'center', '#000'); }
  },
  click(m) { burst(m.x + 35, m.y + 30, ['🍬', '🍭', '⚫'], 8, 10, 70); tone(700, 0.3, 'sine', 0.2, 1000); },
});
add({
  id: 'dedmoroz', icon: '❄️', x: 2172, y: 228, w: 112, h: 68,
  draw(c, m, a) {
    const on = m.n > 0 && a < 6;
    guy(c, 2204, 294, { s: 1.3, shirt: '#1d4ed8', pants: '#1d4ed8', hair: '#f8f9fa', ra: 1.6 });
    R(c, 2196, 258, 16, 12, '#f8f9fa'); R(c, 2197, 238, 14, 5, '#1d4ed8'); R(c, 2196, 242, 16, 2.5, '#f8f9fa');
    R(c, 2218, 240, 2, 54, '#dff3ff'); em(c, '❄️', 2219, 238, 10, T.now);
    guy(c, 2246, 294, { s: 1.1, shirt: '#a2d2ff', hair: '#e9c46a', long: true, dress: true, flip: true });
    em(c, '🎁', 2268, 286, 12);
    if (on) txt(c, a < 3 ? 'DED MOROZ AND SNEGUROCHKA' : 'they come at New Year. no rush.', 2228, 226, a < 3 ? 5.5 : 5, '#fff', a < 3 ? IMPACT : COMIC, 'center', '#000');
    if (on) for (let i = 0; i < 5; i++) em(c, '❄️', 2190 + i * 20, 240 + ((a * 30 + i * 13) % 50), 5);
  },
  click() { for (let i = 0; i < 6; i++) tone(1600 - i * 100, 0.2, 'sine', 0.12, undefined, i * 0.1); },
});
const KW = ['Umoja · unity', 'Kujichagulia · self-determination', 'Ujima · shared work', 'Ujamaa · cooperative economics', 'Nia · purpose', 'Kuumba · creativity', 'Imani · faith'];
add({
  id: 'kinara', icon: '🕯️', x: 3548, y: 850, w: 90, h: 50,
  draw(c, m, a) {
    const real = DEC && DAY >= 26 ? DAY - 25 : 0;
    const lit = Math.min(7, real + m.n);
    R(c, 3562, 890, 62, 5, '#6b4a2e'); R(c, 3572, 895, 42, 3, '#4a3320');
    // black in the middle is lit first, then red and green in turn
    const orderLit = [3, 2, 4, 1, 5, 0, 6];
    for (let i = 0; i < 7; i++) { const x = 3569 + i * 8; R(c, x - 1.5, 874, 3, 16, i < 3 ? '#c1121f' : i === 3 ? '#111' : '#1f7a4d'); if (orderLit.indexOf(i) < lit) flame(c, x, 874, 1.1, i); }
    if (m.n > 0 && a < 5) txt(c, KW[Math.max(0, lit - 1)] ?? '', 3593, 856, 4.8, '#fff', COMIC, 'center', '#000');
    else txt(c, 'KWANZAA · 26 DEC – 1 JAN', 3593, 902, 3.6, '#c9c4d6', MONO);
  },
  click() { tone(392, 0.5, 'sine', 0.2); tone(523, 0.6, 'sine', 0.14, undefined, 0.2); },
});
add({
  id: 'festivus', icon: '📏', x: 2994, y: 546, w: 94, h: 54,
  draw(c, m, a) {
    R(c, 3012, 548, 3, 50, '#c9c4d6'); R(c, 3013, 548, 1, 50, '#fff'); R(c, 3006, 596, 15, 4, '#8d99ae');
    R(c, 3028, 560, 56, 32, '#f4f1ea'); txt(c, 'GRIEVANCES', 3056, 566, 5, '#111', IMPACT);
    const g = ['the JPEG machine', 'reply-all', '“per my last meme”', 'the intern (it is you)'];
    for (let i = 0; i < Math.min(4, m.n + 1); i++) txt(c, `· ${g[i] ?? ''}`, 3031, 573 + i * 5.5, 3.6, '#333', MONO, 'left');
    if (m.n > 0 && a < 4) txt(c, 'A FESTIVUS FOR THE REST OF US', 3040, 546, 4.6, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(300, 0.2, 'square', 0.18); tone(280, 0.3, 'square', 0.18, undefined, 0.25); },
});
add({
  id: 'diwali', icon: '🪔', x: 3102, y: 1250, w: 96, h: 64,
  draw(c, m, a) {
    plat(c, 3102, 1310, 96);
    const lit = Math.min(5, 1 + m.n);
    for (let r = 3; r > 0; r--) { c.strokeStyle = ['#ff5fa2', '#ffd23f', '#7df9ff'][r - 1] ?? '#fff'; c.lineWidth = 1.5; c.setLineDash([2, 2]); c.beginPath(); c.arc(3150, 1276, r * 6, T.now * 0.3 * (r % 2 ? 1 : -1), T.now * 0.3 * (r % 2 ? 1 : -1) + 6.28); c.stroke(); } c.setLineDash([]);
    for (let i = 0; i < 5; i++) { const x = 3112 + i * 19; c.fillStyle = '#b5651d'; c.beginPath(); c.ellipse(x, 1305, 6, 3, 0, 0, 7); c.fill(); if (i < lit) flame(c, x, 1303, 1.3, i); }
    if (m.n > 0 && a < 5) txt(c, lit >= 5 ? 'DIWALI: a row of lights against the dark' : 'one more diya', 3150, 1250, 4.8, '#fff3b0', COMIC, 'center', '#000');
  },
  click() { seq([62, 66, 69, 74], 0.16, 'sine', 0.2); },
});
add({
  id: 'lunar', icon: '🏮', x: 1414, y: 232, w: 150, h: 64,
  draw(c, m, a) {
    const on = m.n > 0 && a < 7;
    line(c, 1420, 240, 1560, 240, '#6b4a2e', 0.8); for (let i = 0; i < 5; i++) em(c, '🏮', 1432 + i * 29, 250 + wob(2, 1.5, i), 12);
    for (let i = 0; i < 4; i++) { const x = 1446 + i * 22; const y = 280 + Math.sin(T.now * (on ? 7 : 2) + i * 0.9) * (on ? 6 : 2); circ(c, x, y, 9, i % 2 ? '#e63946' : '#ffd23f'); R(c, x - 2, y + 8, 4, 294 - y - 8, '#2a2f45'); }
    em(c, '🐲', 1538, 276 + Math.sin(T.now * (on ? 7 : 2) + 3.6) * (on ? 6 : 2), 24, 0, true);
    em(c, '🧧', 1424, 286, 10);
    if (on) txt(c, a < 3.5 ? 'LUNAR NEW YEAR' : 'see you in February', 1490, 230, a < 3.5 ? 6.5 : 5, '#ffd23f', a < 3.5 ? IMPACT : COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 10; i++) { noise(0.05, 0.35, 1800, i * 0.13); tone(i % 2 ? 220 : 330, 0.08, 'square', 0.15, undefined, i * 0.13); } },
});
// ---------- a Polish Christmas Eve ----------
add({
  id: 'carp', icon: '🐟', x: 2968, y: 1440, w: 100, h: 60,
  draw(c, m, a) {
    c.fillStyle = '#f4f1ea'; c.beginPath(); c.roundRect(2976, 1466, 86, 28, [4, 4, 14, 14]); c.fill(); R(c, 2982, 1494, 5, 6, '#c9c4d6'); R(c, 3052, 1494, 5, 6, '#c9c4d6');
    R(c, 2980, 1470, 78, 14, '#8ecae6'); R(c, 3056, 1452, 3, 14, '#c9c4d6'); R(c, 3050, 1452, 9, 3, '#c9c4d6');
    const x = 3018 + Math.sin(T.now * 0.9) * 24;
    em(c, '🐟', x, 1477, 16, 0, Math.cos(T.now * 0.9) > 0);
    if (m.n > 0) { R(c, 2990, 1448, 34, 10, '#fff'); txt(c, 'KAROL', 3007, 1453.5, 5, '#111', MONO); }
    if (m.n > 0 && a < 5) txt(c, a < 2.5 ? 'the carp lives in the bathtub until the 24th' : 'you named him. now nobody can eat him.', 3018, 1438, 4.6, '#fff', COMIC, 'center', '#000');
  },
  click() { tone(300, 0.1, 'sine', 0.25, 600); noise(0.2, 0.2, 1200, 0.05); },
});
add({
  id: 'emptyseat', icon: '🪑', x: 4100, y: 1436, w: 150, h: 64,
  draw(c, m, a) {
    const guest = m.n > 0 && a < 12;
    R(c, 4116, 1470, 118, 5, '#f8f9fa'); R(c, 4116, 1475, 118, 3, '#dee2e6'); R(c, 4124, 1478, 4, 22, '#6b4a2e'); R(c, 4222, 1478, 4, 22, '#6b4a2e');
    for (let i = 0; i < 6; i++) em(c, ['🥟', '🐟', '🍲', '🥣', '🍞', '🍰'][i] ?? '🥟', 4126 + i * 19, 1465, 8);
    R(c, 4172, 1462, 6, 8, '#fff'); flame(c, 4175, 1462, 1, 0);
    guy(c, 4108, 1500, { s: 0.9, shirt: '#c1121f', long: true, ra: 1.2 }); guy(c, 4144, 1500, { s: 0.9, shirt: '#1f7a4d', ra: 1.2 });
    R(c, 4196, 1480, 14, 3, '#6b4a2e'); R(c, 4208, 1462, 3, 38, '#6b4a2e'); R(c, 4196, 1483, 3, 17, '#6b4a2e');
    if (guest) { const k = ease(Math.min(1, a / 1.5)); em(c, '🐕', 4260 - k * 56, 1474, 20, 0, true); }
    if (m.n > 0 && a < 6) txt(c, a < 3 ? 'ONE PLACE IS ALWAYS LEFT EMPTY' : 'for whoever turns up. somebody did.', 4175, 1436, a < 3 ? 5.5 : 5, '#fff', a < 3 ? IMPACT : COMIC, 'center', '#000');
  },
  click() { seq([67, 67, 69, 67, 72, 71], 0.28, 'triangle', 0.2); },
});
add({
  id: 'firststar', icon: '🌠', x: 3920, y: 90, w: 50, h: 50,
  draw(c, m, a) {
    const on = m.n > 0 && a < 6;
    em(c, '⭐', 3945, 115, on ? 20 + wob(8, 3) : 9 + wob(2, 1.5));
    if (on) { c.strokeStyle = 'rgba(255,240,180,0.6)'; c.lineWidth = 1; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(3945 + Math.cos(i * 0.785) * 14, 115 + Math.sin(i * 0.785) * 14); c.lineTo(3945 + Math.cos(i * 0.785) * (22 + wob(6, 3, i)), 115 + Math.sin(i * 0.785) * (22 + wob(6, 3, i))); c.stroke(); } txt(c, 'FIRST STAR: DINNER MAY BEGIN', 3945, 80, 5.5, '#fff3b0', IMPACT, 'center', '#000'); }
  },
  click() { nudge('emptyseat', 1); nudge('carp', 1.5); tone(1200, 1, 'sine', 0.2, 1800); },
});
