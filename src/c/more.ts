// More memes for the quieter corners, and the one honest Rube Goldberg machine that makes an actual toy.
import {
  COMIC, IMPACT, MONO, R, T, bubble, burst, circ, em, floatText, guy, line, noise, rnd, seq, sfx, shake, tone, txt,
} from './engine';
import { add, wave } from './memes';
import { frame, sign, wob, ease } from './kit';

// ---------- the toy department: a chain reaction in the basement ----------
let toys = 0;
add({
  id: 'goldberg', icon: '🧸', x: 624, y: 1340, w: 540, h: 160,
  draw(c, m, a) {
    const t = m.n === 0 ? -1 : a;
    const on = t >= 0 && t < 9;
    sign(c, `TOY DEPT.  TOYS MADE: ${toys}`, 890, 1334, 8, '#1a1226', '#ffd23f');
    // boot on a pivot kicks the ball
    const sw = on && t < 0.5 ? Math.sin((t / 0.5) * Math.PI) * 1.1 : 0;
    R(c, 646, 1350, 3, 26, '#8d99ae'); circ(c, 647.5, 1350, 3, '#55576a');
    c.save(); c.translate(647, 1376); c.rotate(-sw); em(c, '🥾', 4, 12, 20); c.restore();
    // ramp
    line(c, 668, 1418, 818, 1446, '#c9a66b', 3); R(c, 668, 1418, 3, 82, '#6b4a2e'); R(c, 815, 1446, 3, 54, '#6b4a2e');
    const k1 = on ? Math.min(1, Math.max(0, (t - 0.3) / 1.5)) : 0;
    const bx = 676 + k1 * k1 * 142;
    em(c, '⚽', bx, 1410 + k1 * k1 * 27, 12, k1 * 14);
    // dominoes on a shelf
    R(c, 822, 1452, 108, 4, '#6b4a2e'); R(c, 826, 1456, 3, 44, '#6b4a2e'); R(c, 922, 1456, 3, 44, '#6b4a2e');
    for (let i = 0; i < 6; i++) {
      const k = on ? Math.min(1, Math.max(0, (t - 1.8 - i * 0.2) / 0.25)) : 0;
      c.save(); c.translate(836 + i * 15, 1452); c.rotate(k * 1.15);
      R(c, -2, -22, 5, 22, ['#e63946', '#f4a261', '#ffd23f', '#9dff7a', '#7df9ff', '#c77dff'][i] ?? '#fff');
      c.restore();
    }
    // weight drops on the seesaw
    const k2 = on ? Math.min(1, Math.max(0, (t - 3.1) / 0.45)) : 0;
    em(c, '🎳', 934, 1440 + k2 * k2 * 40, 16);
    const tip = k2 >= 1 ? 1 : 0;
    c.save(); c.translate(972, 1488); c.rotate(tip ? -0.28 : 0.28);
    R(c, -44, -3, 88, 5, '#c9a66b');
    c.restore();
    c.fillStyle = '#6b4a2e'; c.beginPath(); c.moveTo(972, 1486); c.lineTo(962, 1500); c.lineTo(982, 1500); c.fill();
    // the teddy flies into the gift box
    const k3 = on ? Math.min(1, Math.max(0, (t - 3.55) / 1.3)) : 0;
    const boxX = 1120;
    if (k3 < 1) em(c, '🧸', 1012 + k3 * (boxX - 1012), 1470 - Math.sin(k3 * Math.PI) * 110 + k3 * 6, 18, k3 * 9);
    const closed = on && t > 4.9;
    R(c, boxX - 20, 1470, 40, 30, '#e63946'); R(c, boxX - 3, 1470, 6, 30, '#ffd23f');
    c.save(); c.translate(boxX - 20, 1470); c.rotate(closed || !on ? 0 : -1.2);
    R(c, -2, -8, 44, 8, '#c1121f'); R(c, 17, -8, 6, 8, '#ffd23f');
    c.restore();
    if (closed) em(c, '🎀', boxX, 1458, 14);
    em(c, '🔔', boxX + 34, 1420, 14, closed && t < 6.2 ? Math.sin(t * 30) * 0.5 : 0);
    line(c, boxX + 34, 1340, boxX + 34, 1412, '#555', 1);
    if (closed && t < 8) txt(c, 'AN ACTUAL TOY!', boxX - 30, 1400 - (t - 4.9) * 6, 10, '#ffd23f', IMPACT, 'center', '#000');
  },
  click(m) {
    if (m.n > 1 && T.now - (m as unknown as { last?: number }).last! < 9) return;
    (m as unknown as { last?: number }).last = T.now;
    sfx.clunk();
    tone(300, 1.4, 'sine', 0.15, 180, 0.3);
    for (let i = 0; i < 6; i++) tone(900 - i * 60, 0.05, 'square', 0.2, undefined, 1.8 + i * 0.2);
    setTimeout(sfx.boom, 3500);
    tone(400, 1.2, 'sine', 0.2, 1200, 3.6);
    setTimeout(() => { toys++; sfx.fanfare(); burst(1120, 1450, ['🎉', '✨', '🧸'], 14, 12, 90); }, 4900);
    // and the bell sets off the whole factory, left to right
    wave(5.4);
    for (let i = 0; i < 24; i++) tone(220 * Math.pow(2, i / 12), 0.12, 'triangle', 0.12, undefined, 5.4 + i * 0.19);
  },
});

// ---------- people going about their day (not part of the hunt) ----------
const WALK: { y: number; x0: number; x1: number; sp: number; prop: string; shirt: string }[] = [
  { y: 600, x0: 1250, x1: 1420, sp: 0.5, prop: '🧹', shirt: '#6a994e' },
  { y: 900, x0: 2650, x1: 3250, sp: 0.23, prop: '📦', shirt: '#bc6c25' },
  { y: 1200, x0: 3480, x1: 3740, sp: 0.4, prop: '☕', shirt: '#9d4edd' },
  { y: 1500, x0: 2420, x1: 2640, sp: 0.45, prop: '🔦', shirt: '#577590' },
  { y: 1500, x0: 3160, x1: 3560, sp: 0.3, prop: '🛒', shirt: '#e76f51' },
  { y: 600, x0: 2520, x1: 2960, sp: 0.27, prop: '📋', shirt: '#0077b6' },
];
add({
  id: 'walkers', icon: '🚶', x: 600, y: 300, w: 3600, h: 1200, count: false,
  draw(c) {
    WALK.forEach((w, i) => {
      const ph = T.now * w.sp + i * 1.7;
      const x = (w.x0 + w.x1) / 2 + (Math.sin(ph) * (w.x1 - w.x0)) / 2;
      const dir = Math.cos(ph) > 0;
      guy(c, x, w.y, { s: 1.05, shirt: w.shirt, flip: !dir, walk: T.now * 9 + i, ra: 1.1 });
      em(c, w.prop, x + (dir ? 12 : -12), w.y - 20, 12, 0, !dir);
    });
  },
});

// ---------- basement ----------
add({
  id: 'roomba', icon: '🦈', x: 1900, y: 1470, w: 50, h: 30, always: true,
  draw(c, m, a) {
    const x = 2060 + Math.sin(T.now * 0.35) * 190;
    const dir = Math.cos(T.now * 0.35) > 0;
    m.x = x - 25;
    c.fillStyle = '#2c2d38'; c.beginPath(); c.ellipse(x, 1494, 20, 6, 0, 0, 7); c.fill();
    circ(c, x + (dir ? 12 : -12), 1493, 1.5, '#9dff7a');
    em(c, '🐈', x, 1478, 20, 0, dir);
    if (a < 6) { em(c, '🦈', x, 1462, 12, 0, dir); txt(c, 'dun dun… dun dun…', x, 1446, 6, '#c9c4d6', COMIC, 'center', '#000'); }
  },
  click() { for (let i = 0; i < 6; i++) { tone(82, 0.25, 'sawtooth', 0.3, undefined, i * 0.7); tone(87, 0.25, 'sawtooth', 0.3, undefined, i * 0.7 + 0.3); } },
});
add({
  id: 'hackerman', icon: '🧑‍💻', x: 1830, y: 1370, w: 110, h: 100,
  draw(c, _m, a) {
    R(c, 1838, 1374, 96, 60, '#111'); R(c, 1842, 1378, 88, 52, '#03130a');
    c.save(); c.beginPath(); c.rect(1842, 1378, 88, 52); c.clip();
    for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) {
      const ch = '01アカ#$%&'[(i * 7 + j * 3 + Math.floor(T.now * (a < 4 ? 14 : 3) + i)) % 8] ?? '0';
      txt(c, ch, 1848 + i * 8, 1384 + ((j * 9 + T.now * (a < 4 ? 40 : 8) + i * 5) % 54), 6, '#2bff6a', MONO);
    }
    c.restore();
    R(c, 1862, 1440, 48, 4, '#6b4a2e'); R(c, 1866, 1444, 3, 22, '#6b4a2e'); R(c, 1904, 1444, 3, 22, '#6b4a2e');
    guy(c, 1886, 1466, { s: 1.05, shirt: '#222', hair: '#222', skin: '#222', ra: 1.4 + (a < 4 ? wob(40, 0.2) : 0), la: 1.4 });
    if (a < 4) txt(c, "I'M IN.", 1886, 1364, 12, '#2bff6a', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 20; i++) tone(rnd(600, 1800), 0.03, 'square', 0.1, undefined, i * 0.05); },
});
add({
  id: 'ackchyually', icon: '🤓', x: 3880, y: 1420, w: 70, h: 80,
  draw(c, m, a) {
    guy(c, 3912, 1500, { s: 1.25, face: '🤓', shirt: '#f4f1ea', pants: '#6b705c', ra: 2.9 });
    const q = ["ackchyually, it's GIF,\nnot JIF", 'ackchyually, that meme\nis from 2007', 'ackchyually, a toy\nis also a meme'];
    if (a < 5) bubble(c, q[(m.n - 1) % q.length] ?? '', 3912, 1436, 6.5);
  },
  click() { tone(900, 0.1, 'square', 0.2); tone(1100, 0.1, 'square', 0.2, undefined, 0.12); tone(1000, 0.3, 'square', 0.2, 900, 0.24); },
});
add({
  id: 'lava', icon: '🌋', x: 4010, y: 1420, w: 90, h: 80,
  draw(c, _m, a) {
    if (a < 5) { c.globalAlpha = 0.75; for (let x = 3610; x < 4190; x += 20) R(c, x, 1492 - Math.abs(Math.sin(T.now * 3 + x)) * 5, 20, 12, x % 40 ? '#ff7b00' : '#ffd23f'); c.globalAlpha = 1; }
    R(c, 4034, 1470, 30, 30, '#b98a55'); R(c, 4034, 1470, 30, 4, '#8a6238');
    guy(c, 4049, 1470, { s: 1.1, shirt: '#e76f51', la: a < 5 ? 2.5 : 0.2, ra: a < 5 ? 2.5 : 0.2 });
    if (a < 5) txt(c, 'THE FLOOR IS LAVA', 4049, 1410, 9, '#fff', IMPACT, 'center', '#000');
  },
  click() { noise(1.5, 0.3, 500); tone(100, 1.5, 'sawtooth', 0.2, 60); },
});
add({
  id: 'pizzarat', icon: '🐀', x: 2500, y: 1596, w: 60, h: 40, always: true,
  draw(c, m, a) {
    R(c, 2380, 1632, 640, 10, '#3d3d46'); R(c, 2380, 1632, 640, 2, '#55576a');
    for (let x = 2400; x < 3020; x += 80) R(c, x, 1629, 5, 16, '#2c2d38');
    const sp = a < 4 ? 3 : 1;
    const st = m as unknown as { p?: number };
    st.p = ((st.p ?? 0) + T.dt * 0.07 * sp) % 1;
    const x = 2400 + st.p * 600;
    m.x = x - 30;
    em(c, '🍕', x + 18, 1620, 16, 0.3); em(c, '🐀', x, 1620 + wob(14, 1), 18, 0, true);
    if (a < 4) txt(c, 'DETERMINATION', x, 1600, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { seq([67, 67, 72, null, 67, 72, 76], 0.1, 'square', 0.2); },
});

// ---------- roof and sky ----------
add({
  id: 'roofpizza', icon: '🍕', x: 2120, y: 262, w: 50, h: 30,
  draw(c, m, a) {
    const n = Math.min(4, 1 + m.n);
    for (let i = 0; i < n; i++) {
      const fall = i === n - 1 && a < 0.6 ? 1 - a / 0.6 : 0;
      em(c, '🍕', 2134 + i * 9, 280 - i * 3 - fall * 120, 18, i * 0.8 + fall * 6);
    }
    if (a < 3) bubble(c, 'who keeps throwing these?!', 2145, 262, 6.5);
  },
  click() { tone(500, 0.5, 'sine', 0.2, 150); setTimeout(sfx.clunk, 550); },
});
add({
  id: 'pigeon', icon: '🦋', x: 3540, y: 228, w: 120, h: 64,
  draw(c, _m, a) {
    guy(c, 3570, 286, { s: 1.2, shirt: '#3d5a80', hair: '#3a2a1a', ra: 2.2 });
    em(c, '🦋', 3620 + wob(3, 6), 246 + wob(5, 4), 14, wob(9, 0.3));
    if (a < 4) { txt(c, 'IS THIS A TOY?', 3600, 300 - 78, 9, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { tone(700, 0.2, 'sine', 0.25, 900); tone(900, 0.3, 'sine', 0.25, 1100, 0.2); },
});
add({
  id: 'trebuchet', icon: '🏗️', x: 3990, y: 216, w: 110, h: 76,
  draw(c, _m, a) {
    const k = a < 0.5 ? a / 0.5 : 1;
    const an = a < 6 ? -0.9 + ease(k) * 2.2 : -0.9;
    line(c, 4020, 286, 4045, 244, '#6b4a2e', 4); line(c, 4070, 286, 4045, 244, '#6b4a2e', 4); R(c, 4010, 284, 70, 4, '#6b4a2e');
    c.save(); c.translate(4045, 244); c.rotate(an);
    R(c, -40, -2, 62, 4, '#8a6238'); R(c, 16, 0, 10, 12, '#55576a');
    if (a > 0.45 && a < 6) { /* released */ } else em(c, '📦', -40, -6, 10);
    c.restore();
    if (a > 0.45 && a < 3.5) {
      const f = (a - 0.45) / 3;
      em(c, '📦', 4020 + f * 780, 210 - Math.sin(f * Math.PI) * 190 + f * 900 * f, 10, f * 20);
    }
    if (a < 4) { txt(c, '90 kg OVER 300 m', 4045, 204, 8, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { noise(0.25, 0.4, 900); tone(200, 2.5, 'sine', 0.15, 600, 0.4); },
});
add({
  id: 'ufo', icon: '🛸', x: 900, y: 60, w: 60, h: 50, always: true,
  draw(c, m, a) {
    const x = 1500 + Math.sin(T.now * 0.11) * 1100;
    const y = 90 + Math.sin(T.now * 0.5) * 16;
    m.x = x - 30; m.y = y - 25;
    if (a < 5) { c.globalAlpha = 0.3; c.fillStyle = '#9dff7a'; c.beginPath(); c.moveTo(x - 8, y + 8); c.lineTo(x + 8, y + 8); c.lineTo(x + 46, y + 190); c.lineTo(x - 46, y + 190); c.fill(); c.globalAlpha = 1; em(c, '🐄', x, y + 170 - Math.min(1, a / 4) * 140, 20, a * 2); }
    em(c, '🛸', x, y, 36, wob(2, 0.1));
    if (a < 5) txt(c, "I'M NOT SAYING IT WAS ALIENS…", x, y - 30, 8, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(300, 2.5, 'sine', 0.25, 1500); tone(305, 2.5, 'sine', 0.2, 1480); },
});
add({
  id: 'pluto', icon: '🪐', x: 3780, y: 50, w: 44, h: 44,
  draw(c, _m, a) {
    circ(c, 3802, 72, 5, '#c9b79c'); circ(c, 3800, 70, 1.5, '#e9dcc0');
    if (a < 5) { txt(c, 'pluto', 3802, 58, 6, '#c9c4d6', COMIC); bubble(c, 'still a planet\nin my heart', 3802, 52, 6); }
  },
  click() { sfx.sad(); },
});
add({
  id: 'moonface', icon: '🌚', x: 4640, y: 90, w: 120, h: 120,
  draw(c, m, a) {
    if (m.n > 0 && a < 8) em(c, m.n % 2 ? '🌝' : '🌚', 4700, 150, 80, wob(1, 0.1));
  },
  click() { tone(220, 0.8, 'sine', 0.25, 110); },
});
add({
  id: 'alwayshasbeen', icon: '🧑‍🚀', x: 4440, y: 60, w: 150, h: 70,
  draw(c, _m, a) {
    em(c, '🧑‍🚀', 4480, 96 + wob(1, 4), 26, wob(0.7, 0.2)); em(c, '🧑‍🚀', 4550, 92 + wob(1, 4, 2), 26, wob(0.6, 0.2, 1), true);
    em(c, '🔫', 4530, 96 + wob(1, 4, 2), 11, 0, true);
    if (a < 5) { bubble(c, "wait, it's all memes?", 4470, 76, 6.5); if (a > 1.2) bubble(c, 'always has been', 4560, 70, 6.5); }
  },
  click() { tone(400, 0.3, 'sine', 0.2, 300); tone(200, 0.6, 'sine', 0.3, 150, 1.2); },
});
add({
  id: 'banner', icon: '🛩️', x: 0, y: 380, w: 190, h: 40, always: true,
  draw(c, m, a) {
    const x = ((T.now * 28) % 5600) - 300;
    m.x = x - 150;
    em(c, '🛩️', x, 400, 26, 0, true);
    line(c, x - 14, 402, x - 34, 402, '#c9c4d6', 1);
    R(c, x - 150, 392, 116, 20, '#f4f1ea'); R(c, x - 150, 392, 3, 20, '#e63946');
    txt(c, a < 6 ? 'SEND MEMES. PLS.' : 'EAT AT JOE’S. JK. SEND MEMES', x - 91, 402.5, a < 6 ? 9 : 5.5, '#e63946', IMPACT);
  },
  click() { tone(140, 1, 'sawtooth', 0.15, 120); },
});

// ---------- under the belts ----------
add({
  id: 'itsraw', icon: '👨‍🍳', x: 150, y: 1146, w: 60, h: 54,
  draw(c, _m, a) {
    guy(c, 180, 1196, { s: 1.1, shirt: '#f4f1ea', hair: '#e9c46a', hat: '👨‍🍳', ra: a < 2.5 ? 2.6 + wob(30, 0.2) : 0.3, la: a < 2.5 ? 2.4 : 0 });
    if (a < 2.5) txt(c, "IT'S RAW!!", 180, 1050, 14, '#ff4d4d', IMPACT, 'center', '#000');
  },
  click() { tone(500, 0.5, 'sawtooth', 0.3, 300); shake.a = 6; },
});
add({
  id: 'wrong', icon: '⌨️', x: 1240, y: 1150, w: 110, h: 50,
  draw(c, _m, a) {
    R(c, 1290, 1178, 50, 4, '#6b4a2e'); R(c, 1294, 1182, 3, 18, '#6b4a2e'); R(c, 1334, 1182, 3, 18, '#6b4a2e');
    R(c, 1312, 1158, 24, 18, '#222'); R(c, 1314, 1160, 20, 14, '#bde0fe'); R(c, 1296, 1175, 14, 3, '#444');
    guy(c, 1276, 1200, { s: 1.0, shirt: '#577590', ra: 1.3 + wob(40, 0.25), la: 1.2 + wob(37, 0.25, 1) });
    if (a < 5) bubble(c, "can't sleep. someone is\nWRONG on the internet", 1290, 1152, 6);
  },
  click() { for (let i = 0; i < 14; i++) tone(rnd(1500, 2500), 0.02, 'square', 0.12, undefined, i * 0.06); },
});
add({
  id: 'cowbell', icon: '🔔', x: 880, y: 552, w: 50, h: 48,
  draw(c, _m, a) {
    R(c, 904, 566, 2, 34, '#555'); R(c, 896, 598, 18, 2, '#555');
    em(c, '🔔', 905, 570, 18, a < 2 ? Math.sin(a * 28) * 0.5 : 0);
    if (a < 3) txt(c, 'NEEDS MORE COWBELL', 905, 556, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 8; i++) { tone(800, 0.08, 'square', 0.25, undefined, i * 0.22); tone(540, 0.08, 'square', 0.2, undefined, i * 0.22); } },
});
add({
  id: 'noidea', icon: '🥽', x: 1980, y: 550, w: 100, h: 50,
  draw(c, _m, a) {
    R(c, 2010, 578, 54, 4, '#6b4a2e'); R(c, 2014, 582, 3, 18, '#6b4a2e'); R(c, 2058, 582, 3, 18, '#6b4a2e');
    em(c, '💻', 2046, 568, 16); em(c, '🧪', 2024, 570, 9 + (a < 2 ? wob(30, 1) : 0));
    em(c, '🐕', 1996, 580, 26, 0, true); em(c, '🥽', 2003, 570, 9);
    if (a < 4) txt(c, "I HAVE NO IDEA WHAT I'M DOING", 2020, 556, 7, '#fff', IMPACT, 'center', '#000');
    if (a > 1 && a < 2.2) em(c, '💥', 2024, 566, 20);
  },
  click() { tone(300, 0.2, 'sine', 0.2, 500); setTimeout(() => noise(0.3, 0.4, 900), 1000); },
});
add({
  id: 'enhance', icon: '🔍', x: 3640, y: 850, w: 90, h: 50,
  draw(c, m, a) {
    R(c, 3650, 854, 56, 38, '#222'); R(c, 3672, 892, 12, 8, '#333');
    const st = m.n === 0 || a > 7 ? 0 : Math.min(3, Math.floor(a / 0.9) + 1);
    const n = [3, 5, 9, 0][st] ?? 3;
    if (n === 0) { R(c, 3654, 858, 48, 30, '#bde0fe'); em(c, '🧸', 3678, 873, 22); } else {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) R(c, 3654 + (i * 48) / n, 858 + (j * 30) / n, 48 / n + 0.5, 30 / n + 0.5, ['#bde0fe', '#c9844a', '#a8683a', '#bde0fe', '#e2a76f'][(i * 3 + j * 7 + n) % 5] ?? '#fff');
    }
    if (st > 0 && a < 7) txt(c, st < 3 ? 'ENHANCE' + '.'.repeat(st) : 'ENHANCED', 3678, 848, 8, '#9dff7a', MONO, 'center', '#000');
  },
  click() { for (let i = 0; i < 3; i++) tone(600 + i * 300, 0.12, 'square', 0.2, undefined, i * 0.9); },
});
add({
  id: 'bliss', icon: '🏞️', x: 3966, y: 626, w: 70, h: 50,
  draw(c, _m, a) {
    frame(c, 3970, 630, 62, 42, '#3a8de0', '#222');
    circ(c, 3990, 644, 5, 'rgba(255,255,255,0.8)'); circ(c, 3998, 642, 6, 'rgba(255,255,255,0.8)'); circ(c, 4018, 650, 4, 'rgba(255,255,255,0.7)');
    c.fillStyle = '#58c46a'; c.beginPath(); c.moveTo(3970, 672); c.lineTo(3970, 660); c.quadraticCurveTo(4000, 640, 4032, 664); c.lineTo(4032, 672); c.fill();
    if (a < 3) { R(c, 3970, 664, 62, 8, '#245edb'); R(c, 3970, 664, 16, 8, '#3c9a3c'); txt(c, 'start', 3978, 668.5, 5, '#fff', 'sans-serif'); }
  },
  click() { seq([75, 70, 63, 75, 70, null, 82], 0.16, 'sine', 0.3); },
});
add({
  id: 'flash', icon: '⚡', x: 4790, y: 1152, w: 30, h: 46,
  draw(c, _m, a) {
    c.fillStyle = '#8b8fa3'; c.beginPath(); c.roundRect(4792, 1160, 26, 36, [13, 13, 0, 0]); c.fill();
    R(c, 4789, 1194, 32, 3, '#e6eef8');
    em(c, '⚡', 4805, 1176, 12); txt(c, '2020', 4805, 1189, 5, '#3a3d4d', IMPACT);
    if (a < 4) { R(c, 4786, 1136, 38, 12, '#333'); txt(c, 'SKIP INTRO ▶', 4805, 1142.5, 5, '#fff', 'sans-serif'); }
  },
  click() { tone(1200, 0.1, 'square', 0.2, 600); },
});
void floatText; void circ;
