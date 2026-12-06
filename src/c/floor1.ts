// Ground floor: receiving, the caption press, the deep fryer, the boiler room, the spa and the brain machine.
import {
  COMIC, IMPACT, MONO, R, T, bubble, burst, circ, em, floatText, guy, line, noise, pick, rnd, seq, sfx, shake, tone, txt,
} from './engine';
import { G, add } from './memes';
import { BY1, S, ev, running, speedMul } from './line';
import { frame, plat, sign, wob, ease, person } from './kit';

const F = 1200; // floor
const CW = 1030; // catwalk

// ---------- receiving (600-1200) ----------
add({
  id: 'photo', icon: '📸', x: 730, y: 940, w: 60, h: 70, count: false,
  draw(c) {
    const fl = T.now - ev.photo;
    line(c, 760, 910, 760, 960, '#333', 3);
    R(c, 742, 960, 36, 24, '#222'); circ(c, 760, 990, 9, '#333'); circ(c, 760, 990, 5, '#7df9ff');
    if (fl < 0.15) { c.globalAlpha = 0.8; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(760, 990); c.lineTo(700, BY1); c.lineTo(820, BY1); c.fill(); c.globalAlpha = 1; }
  },
});
add({
  id: 'hidepain', icon: '🙂', x: 620, y: 960, w: 90, h: 72,
  draw(c, _m, a) {
    plat(c, 612, CW, 110);
    R(c, 624, 968, 4, 62, '#444'); R(c, 614, 962, 24, 18, '#f4f1ea'); // softbox
    R(c, 688, CW - 22, 24, 2, '#c9c4d6'); R(c, 699, CW - 20, 2, 20, '#8d99ae'); R(c, 694, CW - 32, 14, 10, '#adb5bd'); R(c, 694, CW - 23, 16, 1.5, '#6c757d'); // his laptop
    // an old man with a mug: the mouth smiles, the brows do not
    person(c, 668, CW, { s: 1.05, shirt: '#8d99ae', hair: '#e2e2e2', brow: 'sad', mouth: 'grin', ra: a < 2.5 ? 1.9 : 1.2 });
    em(c, '☕', a < 2.5 ? 691 : 690, CW - (a < 2.5 ? 48 : 36), 9);
    if (a < 2.5) { bubble(c, 'smile.jpg 👍', 672, 968, 7); txt(c, '(internal screaming)', 672, 944 - a * 3, 5, '#c9c4d6', COMIC); }
  },
  click() { tone(660, 0.12, 'sine', 0.3); tone(620, 0.4, 'sine', 0.2, 300, 0.15); },
});
add({
  id: 'speed', icon: '⚙️', x: 905, y: 985, w: 60, h: 70, count: false,
  draw(c) {
    R(c, 912, 1000, 46, 46, '#2c2d38'); R(c, 912, 1000, 46, 3, '#f2c230');
    em(c, '🐢', 920, 1054, 8); em(c, '🐇', 935, 1054, 8); em(c, '🚀', 950, 1054, 8);
    const an = (-0.7 + S.speed * 0.7);
    c.save(); c.translate(935, 1040); c.rotate(an);
    R(c, -2, -44, 4, 44, '#c9c4d6'); circ(c, 0, -46, 6, '#e63946');
    c.restore();
  },
  click() { S.speed = (S.speed + 1) % 3; sfx.clunk(); if (S.speed === 2) floatText(935, 980, 'FASTER', { size: 11, col: '#ff4d4d' }); },
});
add({
  id: 'hamsters', icon: '🐹', x: 985, y: 1150, w: 190, h: 50,
  draw(c, _m, a) {
    const sp = running() ? speedMul() : 0;
    c.strokeStyle = '#c9c4d6'; c.lineWidth = 2;
    c.beginPath(); c.arc(1012, 1174, 21, 0, 7); c.stroke();
    for (let i = 0; i < 6; i++) { const an = T.now * 3 * sp + (i * Math.PI) / 3; line(c, 1012, 1174, 1012 + Math.cos(an) * 21, 1174 + Math.sin(an) * 21, '#8d99ae', 1); }
    R(c, 1010, 1174, 4, 24, '#55576a');
    em(c, '🐹', 1012, 1180 - Math.abs(Math.sin(T.now * 9 * Math.max(sp, 0.3))) * 3, 17);
    line(c, 1033, 1174, 1060, BY1 + 9, '#55576a', 1.5);
    const dance = a < 5;
    for (let i = 0; i < 5; i++) {
      const hop = dance ? Math.abs(Math.sin(T.now * 10 + i)) * 9 : Math.abs(Math.sin(T.now * 2 + i)) * 1.5;
      em(c, '🐹', 1064 + i * 24, 1186 - hop, 15, dance ? Math.sin(T.now * 10 + i) * 0.4 : 0, i % 2 === 0);
    }
  },
  click() { seq([76, 76, 79, 76, 72, 74, 76, null, 76, 76, 79, 76, 81, 79, 76], 0.1, 'square', 0.18); },
});
add({
  id: 'catbox', icon: '📦', x: 1120, y: 950, w: 64, h: 82,
  draw(c, _m, a) {
    plat(c, 1100, CW, 96);
    const up = a < 3 ? ease(a * 4) * (1 - ease((a - 2.4) * 2)) : 0;
    R(c, 1126, 1004, 30, 26, '#a47848'); R(c, 1162, 1010, 22, 20, '#b98a55');
    em(c, '🐈', 1150, 992 - up * 14 + 14, 22);
    R(c, 1128, 990, 46, 40, '#b98a55'); R(c, 1128, 990, 46, 4, '#8a6238'); R(c, 1149, 990, 3, 40, '#8a6238');
    if (up > 0.5) txt(c, 'IF I FITS, I SITS', 1150, 960, 8, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(700, 0.2, 'sine', 0.3, 1000); },
});
add({
  id: 'forklift', icon: '🚜', x: 800, y: 1150, w: 60, h: 48, always: true,
  draw(c, m, a) {
    const x = 870 + Math.sin(T.now * 0.6) * 70;
    const dir = Math.cos(T.now * 0.6) > 0;
    m.x = x - 30;
    em(c, '🐈', x, 1172, 22, 0.25 * (dir ? -1 : 1), dir);
    em(c, '📦', x + (dir ? 22 : -22), 1166 + wob(5, 1), 14);
    if (a < 3) { txt(c, 'INVISIBLE', x, 1146, 8, '#fff', IMPACT, 'center', '#000'); txt(c, 'FORKLIFT', x, 1196, 8, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { tone(120, 0.5, 'sawtooth', 0.2, 180); },
});

// ---------- caption press (1200-1800) ----------
add({
  id: 'caption', icon: '🔤', x: 1440, y: 915, w: 120, h: 190, front: true,
  draw(c, _m, a) {
    const t = Math.min(T.now - ev.press, a);
    const d = t < 0.15 ? t / 0.15 : t < 0.45 ? 1 - (t - 0.15) / 0.3 : 0;
    R(c, 1446, 912, 108, 26, '#3a3b48'); R(c, 1446, 912, 8, 230, '#3a3b48'); R(c, 1546, 912, 8, 230, '#3a3b48');
    sign(c, 'TOP TEXT', 1500, 925, 11, '#3a3b48', '#fff');
    R(c, 1492, 938, 16, 60 + d * 62, '#8d99ae');
    R(c, 1470, 998 + d * 62, 60, 22, '#55576a'); R(c, 1470, 1016 + d * 62, 60, 4, '#f2c230');
    // the stamp comes down, and its own BOTTOM TEXT plate swings on its hinge and bats the marble on to the next stop
    const sw = t > 0.2 && t < 0.9 ? Math.sin(((t - 0.2) / 0.7) * Math.PI) : 0;
    c.save(); c.translate(1454, 1152); c.rotate(-sw * 0.28);
    R(c, 0, 0, 92, 16, '#3a3b48'); txt(c, 'BOTTOM TEXT', 46, 9, 9, '#fff', IMPACT, 'center', '#000');
    c.restore();
  },
  click() { sfx.clunk(); shake.a = 5; floatText(1500, 900, pick(['IMPACT', 'TOP TEXT', 'BOTTOM TEXT', 'WHEN THE', 'ME:']), { size: 14 }); },
});
add({
  id: 'yuno', icon: '😤', x: 1226, y: 940, w: 110, h: 92,
  draw(c, _m, a) {
    plat(c, 1216, CW, 180);
    const sh = a < 1.5 ? rnd(-2, 2) : 0;
    R(c, 1232 + sh, 950, 42, 80, '#c1121f'); R(c, 1237 + sh, 956, 22, 46, '#1b263b'); R(c, 1263 + sh, 960, 7, 10, '#f4f1ea');
    em(c, '🥤', 1248 + sh, 968, 9); em(c, '🍫', 1248 + sh, 986, 9); R(c, 1238 + sh, 1012, 28, 8, '#111');
    guy(c, 1306, CW, { s: 1.25, flip: true, shirt: '#e9c46a', la: 2.3 + wob(20, a < 1.5 ? 0.3 : 0), ra: 2.5 + wob(22, a < 1.5 ? 0.3 : 0), skin: a < 1.5 ? '#f08080' : '#f1c27d' });
    if (a < 2.2) txt(c, 'Y U NO GIVE SNACK?!', 1300, 936, 10, '#fff', IMPACT, 'center', '#000');
  },
  click() { sfx.no(); noise(0.3, 0.3, 800); },
});
add({
  id: 'comicsans', icon: '🚫', x: 1590, y: 940, w: 84, h: 44,
  draw(c, _m, a) {
    frame(c, 1594, 944, 76, 36, '#f4f1ea', '#222');
    txt(c, 'Comic Sans', 1632, 962, 11, '#333', COMIC);
    c.strokeStyle = '#e63946'; c.lineWidth = 3;
    c.beginPath(); c.arc(1632, 962, 16, 0, 7); c.stroke(); line(c, 1621, 973, 1643, 951, '#e63946', 3);
    if (a < 2.5) txt(c, 'graphic design is my passion', 1632, 992 + a * 3, 7, pick(['#9dff7a', '#ff5fa2', '#7df9ff']), COMIC);
  },
  click() { tone(300, 0.15, 'triangle', 0.3, 200); },
});

// ---------- deep fryer (1800-2400) ----------
add({
  id: 'deepfry', icon: '🍟', x: 2040, y: 1040, w: 120, h: 130, front: true,
  draw(c, _m, a) {
    const t = Math.min(T.now - ev.fry, a);
    R(c, 2050, 1118, 100, 46, '#55576a'); R(c, 2050, 1118, 100, 5, '#8d99ae');
    R(c, 2056, 1124, 88, 14, S.fryer ? '#e09f3e' : '#5a4a3a');
    if (S.fryer) for (let i = 0; i < 5; i++) circ(c, 2062 + i * 19 + wob(3, 2, i), 1128 + wob(7, 2, i * 2), 2.5, '#ffd97a');
    R(c, 2064, 1164, 6, 36, '#3a3b48'); R(c, 2130, 1164, 6, 36, '#3a3b48');
    // hood
    c.fillStyle = '#3a3b48'; c.beginPath(); c.moveTo(2046, 1046); c.lineTo(2154, 1046); c.lineTo(2136, 1022); c.lineTo(2064, 1022); c.fill();
    R(c, 2090, 912, 20, 110, '#3a3b48');
    txt(c, 'DEEP FRYER', 2100, 1035, 11, S.fryer ? (Math.sin(T.now * 20) > -0.9 ? '#ffd23f' : '#ff7b00') : '#666', IMPACT, 'center', '#000');
    if (t < 0.8 && S.fryer) for (let i = 0; i < 4; i++) em(c, pick(['😂', '👌', '💯', '🔥']), 2070 + i * 20, 1110 - ((t * 60 + i * 13) % 50), 10);
  },
  click() { sfx.hiss(); burst(2100, 1100, ['😂', '👌', '💯', '🔥', '🅱️'], 14, 13, 90); },
});
add({
  id: 'fryswitch', icon: '🔌', x: 2168, y: 1100, w: 30, h: 40, count: false, front: true,
  draw(c) {
    R(c, 2172, 1104, 22, 32, '#2c2d38');
    R(c, 2178, S.fryer ? 1108 : 1120, 10, 12, S.fryer ? '#9dff7a' : '#e63946');
  },
  click() { S.fryer = !S.fryer; sfx.click(); },
});
add({
  id: 'saltbae', icon: '🧂', x: 2230, y: 940, w: 90, h: 92,
  draw(c, _m, a) {
    plat(c, 2190, CW, 190);
    guy(c, 2280, CW, { s: 1.4, flip: true, shirt: '#f4f1ea', hair: '#111', ra: 2.9, la: 0.3 });
    R(c, 2272, 978, 12, 3, '#111'); // sunglasses
    em(c, '🧂', 2254, 962, 8, 2.4);
    const n = a < 3 ? 14 : 3;
    for (let i = 0; i < n; i++) {
      const k = (T.now * 0.9 + i / n) % 1;
      R(c, 2252 - k * 26 + Math.sin(i * 9) * 4, 968 + k * k * 150, 1.5, 1.5, '#fff');
    }
  },
  click() { noise(0.6, 0.15, 6000, 0, 'highpass'); floatText(2250, 930, '✨', { size: 16 }); },
});
add({
  id: 'mlg', icon: '📯', x: 1836, y: 950, w: 110, h: 80,
  draw(c, _m, a) {
    plat(c, 1820, CW, 150);
    em(c, '📯', 1870, 1004, 34, a < 0.9 ? rnd(-0.2, 0.2) : 0);
    em(c, '🔺', 1924, 1016, 14);
    if (a < 1.2) {
      txt(c, '360', 1890, 950, 16, '#9dff7a', IMPACT, 'center', '#000');
      for (let i = 0; i < 3; i++) { const x = 1840 + ((i * 53 + Math.floor(a * 8) * 31) % 120); const y = 950 + ((i * 37 + Math.floor(a * 8) * 17) % 70); line(c, x - 5, y - 5, x + 5, y + 5, '#fff', 2); line(c, x + 5, y - 5, x - 5, y + 5, '#fff', 2); }
      txt(c, 'MOM GET THE CAMERA', 1890, 1052, 8, '#fff', IMPACT, 'center', '#000');
    }
  },
  click() { for (let i = 0; i < 3; i++) { tone(440, 0.22, 'sawtooth', 0.3, 430, i * 0.25); tone(554, 0.22, 'sawtooth', 0.2, 540, i * 0.25); } shake.a = 10; },
});

// ---------- boiler room: this is fine (2400-3000) ----------
add({
  id: 'thisisfine', icon: '🔥', x: 2640, y: 1146, w: 130, h: 54,
  draw(c, _m, a) {
    const out = T.now < G.dousedUntil;
    const hot = out ? 0.12 : a < 5 ? 1.8 : 1;
    for (let i = 0; i < 26; i++) {
      const x = 2412 + i * 22.5;
      const h = (12 + 10 * Math.abs(Math.sin(T.now * 5 + i * 1.7))) * hot;
      R(c, x, F - h, 12, h, '#ff7b00'); R(c, x + 3, F - h * 0.6, 6, h * 0.6, '#ffd23f');
    }
    R(c, 2700, 1180, 34, 3, '#6b4a2e'); R(c, 2715, 1183, 4, 17, '#6b4a2e');
    R(c, 2700, 1040, 112, 30, '#f4f1ea'); R(c, 2700, 1040, 112, 3, '#2a9d8f');
    txt(c, 'DAYS WITHOUT INCIDENT', 2756, 1051, 6.5, '#111', IMPACT); txt(c, out ? '1' : '0', 2756, 1061.5, 10, out ? '#2a9d8f' : '#e63946', IMPACT);
    em(c, '☕', 2722, 1173, 10);
    em(c, '🐕', 2682, 1178, 26, 0, true); em(c, '🎩', 2694, 1158, 10);
    if (out && a < 8) bubble(c, a < 3 ? 'oh.' : 'now it is actually fine.\nI miss the fire.', 2690, 1146, 6.5);
    else if (a < 4) bubble(c, 'THIS IS FINE.', 2690, 1150, 8);
    if (out) for (let i = 0; i < 8; i++) { const k = (T.now * 0.5 + i / 8) % 1; c.globalAlpha = 0.35 * (1 - k); circ(c, 2430 + i * 72, 1190 - k * 60, 6 + k * 14, '#e6eef8'); c.globalAlpha = 1; }
    for (let i = 0; i < 5; i++) { const k = (T.now * 0.2 + i / 5) % 1; c.globalAlpha = 0.25 * (1 - k); circ(c, 2500 + i * 100 + k * 30, 1130 - k * 200, 14 + k * 30, '#222'); }
    c.globalAlpha = 1;
  },
  click() {
    // a bucket of ice water, thrown a moment ago, puts it out for a while
    if (T.now - G.bucketAt < 15) { G.dousedUntil = T.now + 30; G.bucketAt = -99; noise(1.6, 0.5, 6000, 0, 'highpass'); floatText(2700, 1120, 'INCIDENT RESOLVED', { size: 10, col: '#7df9ff', dur: 3 }); return; }
    noise(1, 0.3, 700); tone(520, 0.15, 'sine', 0.2, undefined, 0.2);
  },
});
let niceAt = -9;
add({
  id: 'g69', icon: '♋', x: 2440, y: 950, w: 50, h: 50,
  draw(c, _m, a) {
    plat(c, 2420, CW, 190);
    R(c, 2430, 940, 160, 90, '#6c7086'); R(c, 2430, 940, 160, 6, '#8b8fa3'); R(c, 2430, 1000, 160, 4, '#55576a');
    for (let x = 2438; x < 2590; x += 16) circ(c, x, 1016, 2, '#3a3b48');
    gauge(c, 2465, 975, 69, 100, '69', a < 2);
  },
  click() { niceAt = T.now; tone(500, 0.1, 'sine', 0.3); floatText(2465, 940, 'nice', { size: 10, font: COMIC }); },
});
add({
  id: 'g420', icon: '🌿', x: 2530, y: 950, w: 50, h: 50,
  draw(c, _m, a) { gauge(c, 2555, 975, 420, 500, '420', a < 2); },
  click() {
    tone(400, 0.1, 'sine', 0.3);
    floatText(2555, 940, 'nice', { size: 10, font: COMIC });
    if (T.now - niceAt < 4) { G.greenUntil = T.now + 12; floatText(2510, 910, 'NICE.', { size: 26, col: '#9dff7a', dur: 2.5 }); seq([64, 67, 72, 76], 0.1, 'sawtooth', 0.25); burst(2510, 960, ['🌿', '💨', '👌'], 14, 12, 100); niceAt = -9; }
  },
});
function gauge(c: CanvasRenderingContext2D, x: number, y: number, v: number, max: number, label: string, hot: boolean) {
  circ(c, x, y, 20, '#f4f1ea'); c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 20, 0, 7); c.stroke();
  const an = Math.PI * (0.8 + (1.4 * v) / max) + wob(11, 0.03);
  line(c, x, y, x + Math.cos(an) * 15, y + Math.sin(an) * 15, '#e63946', 2);
  txt(c, label, x, y + 9, 8, hot ? '#e63946' : '#222', MONO);
}
add({
  id: 'flextape', icon: '🩹', x: 2830, y: 915, w: 100, h: 60,
  draw(c, _m, a) {
    R(c, 2620, 928, 380, 12, '#4a6fa5'); R(c, 2620, 928, 380, 3, '#7aa0d8');
    for (const x of [2700, 2800, 2960]) R(c, x, 925, 6, 18, '#39507a');
    if (a < 14) {
      const k = Math.min(1, a * 6);
      c.save(); c.translate(2880, 934); c.rotate(-0.15); c.scale(2 - k, 2 - k);
      R(c, -20, -12, 40, 24, '#111'); txt(c, 'TAPE', 0, 0, 9, '#fff', IMPACT); c.restore();
      if (a < 3) txt(c, "THAT'S A LOT OF DAMAGE", 2880, 962, 8, '#fff', IMPACT, 'center', '#000');
    } else for (let i = 0; i < 8; i++) { const k = (T.now * 1.5 + i / 8) % 1; R(c, 2880 + (i - 4) * k * 9, 940 + k * k * 150, 2, 4, '#8ecae6'); }
  },
  click() { noise(0.12, 0.6, 2000); sfx.clunk(); },
});

// ---------- spa (3000-3600) ----------
add({
  id: 'capybara', icon: '🦫', x: 3070, y: 1150, w: 240, h: 50, front: true,
  draw(c, _m, a) {
    R(c, 3070, 1164, 240, 36, '#6c7086'); R(c, 3076, 1168, 228, 32, '#3aa6b9');
    for (let x = 3080; x < 3300; x += 16) R(c, x + wob(2, 3, x), 1170, 8, 1.5, '#9be7f2');
    em(c, '🦫', 3150, 1166 + wob(1.5, 1), 26); em(c, '🍊', 3150, 1150 + wob(1.5, 1), 9);
    em(c, '🍊', 3200 + wob(1, 4), 1172, 8); em(c, '🍊', 3240 + wob(1.3, 4, 2), 1174, 8); em(c, '🦆', 3280 + wob(0.8, 6), 1168, 11);
    for (let i = 0; i < 4; i++) { const k = (T.now * 0.3 + i / 4) % 1; c.globalAlpha = 0.3 * (1 - k); circ(c, 3110 + i * 55, 1160 - k * 50, 6 + k * 10, '#fff'); }
    c.globalAlpha = 1;
    if (a < 3) bubble(c, 'ok i pull up', 3150, 1140, 7);
  },
  click() { seq([55, 59, 62, 59, 55], 0.16, 'sine', 0.3); },
});
add({
  id: 'dealwithit', icon: '🕶️', x: 3040, y: 950, w: 80, h: 80,
  draw(c, m, a) {
    plat(c, 3020, CW, 170);
    em(c, '🐕', 3080, 1008, 34, 0, true);
    if (m.n > 0) {
      const k = ease(a / 1.6);
      em(c, '🕶️', 3091, 940 + k * 56, 15);
      if (a > 1.6 && a < 5) txt(c, 'DEAL WITH IT', 3080, 1046, 9, '#fff', IMPACT, 'center', '#000');
    }
  },
  click() { seq([48, null, 48, 51, 55], 0.14, 'sawtooth', 0.25, 1.4); },
});
add({
  id: 'icebucket', icon: '🪣', x: 3430, y: 930, w: 80, h: 100,
  draw(c, _m, a) {
    plat(c, 3390, CW, 180);
    const wet = a < 4;
    guy(c, 3470, CW, { s: 1.3, shirt: '#2a9d8f', la: wet ? 0.6 + wob(40, 0.2) : 0, ra: wet ? 0.6 + wob(42, 0.2) : 0, skin: wet ? '#a8dadc' : '#f1c27d' });
    line(c, 3470, 910, 3470, 946, '#333', 1);
    em(c, '🪣', 3470, 954, 18, a < 1.5 ? Math.PI * ease(a * 3) : 0);
    if (a < 1.2) for (let i = 0; i < 16; i++) R(c, 3458 + (i % 6) * 5, 960 + ((a * 150 + i * 11) % 60), 3, 7, i % 3 ? '#8ecae6' : '#fff');
    if (wet) em(c, '🥶', 3470, 978, 15);
  },
  click() { G.bucketAt = T.now; noise(0.7, 0.4, 3000); tone(900, 0.3, 'sine', 0.2, 1400, 0.3); },
});
add({
  id: 'bottleflip', icon: '🧴', x: 3396, y: 1146, w: 60, h: 54,
  draw(c, m, a) {
    R(c, 3400, 1186, 52, 4, '#6b4a2e'); R(c, 3406, 1190, 4, 10, '#6b4a2e'); R(c, 3442, 1190, 4, 10, '#6b4a2e');
    const st = m as unknown as { fail?: boolean };
    const k = Math.min(1, a / 0.9);
    const y = 1174 - Math.sin(k * Math.PI) * 60;
    const rot = k < 1 ? k * Math.PI * 2 : st.fail ? Math.PI / 2 : 0;
    em(c, '🧴', 3426, y + (k >= 1 && st.fail ? 6 : 0), 18, rot);
    if (a > 0.9 && a < 2.5) txt(c, st.fail ? 'FAIL' : 'NAILED IT', 3426, 1140, 8, st.fail ? '#ff4d4d' : '#9dff7a', IMPACT, 'center', '#000');
  },
  click(m) { const st = m as unknown as { fail?: boolean }; st.fail = Math.random() < 0.3; tone(300, 0.4, 'sine', 0.2, 900); setTimeout(() => (st.fail ? sfx.no() : sfx.yes()), 900); },
});

// ---------- brain machine and lift (3600-4200) ----------
const BRAIN = ['MAKE TOYS', 'MAKE MEMES', 'MAKE MEMES ABOUT TOYS', 'MAKE A FACTORY THAT MAKES MEMES', 'PLAY A GAME ABOUT A FACTORY THAT MAKES MEMES ABOUT TOYS'];
add({
  id: 'brain', icon: '🧠', x: 3740, y: 925, w: 180, h: 170, front: true,
  draw(c, m, a) {
    const st = m.n % 5;
    R(c, 3780, 1058, 100, 12, '#3a3b48'); R(c, 3786, 1070, 6, 70, '#3a3b48'); R(c, 3868, 1070, 6, 70, '#3a3b48');
    R(c, 3822, 912, 16, 30, '#3a3b48');
    const glow = c.createRadialGradient(3830, 1000, 4, 3830, 1000, 60 + st * 10);
    glow.addColorStop(0, ['rgba(255,255,255,0.15)', 'rgba(125,249,255,0.45)', 'rgba(255,95,162,0.55)', 'rgba(255,210,63,0.7)', 'rgba(255,255,255,0.9)'][st] ?? '#fff');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(3740, 920, 180, 160);
    c.strokeStyle = 'rgba(200,240,255,0.6)'; c.lineWidth = 2; c.beginPath(); c.arc(3830, 1000, 46, Math.PI, 0); c.lineTo(3876, 1058); c.lineTo(3784, 1058); c.closePath(); c.stroke();
    if (st >= 3) for (let i = 0; i < 12; i++) { const an = T.now * 0.8 + (i * Math.PI) / 6; line(c, 3830 + Math.cos(an) * 30, 1000 + Math.sin(an) * 30, 3830 + Math.cos(an) * (58 + st * 5), 1000 + Math.sin(an) * (58 + st * 5), st === 4 ? '#fff' : '#ffd23f', 1.5); }
    em(c, st === 4 ? '🌌' : '🧠', 3830, 1004 + wob(2, 2), 26 + st * 7 + (T.now - ev.brain > 0.9 && T.now - ev.brain < 1.6 ? 9 : 0));
    if (st === 4) em(c, '🧠', 3830, 1004 + wob(2, 2), 22);
    for (let i = 0; i < 5; i++) circ(c, 3806 + i * 12, 1064, 3, i <= st ? '#9dff7a' : '#222');
    if (a < 4 && m.n > 0) {
      const words = (BRAIN[st] ?? '').split(' ');
      const lines: string[] = [];
      let cur = '';
      for (const w of words) { if ((cur + ' ' + w).length > 22) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
      lines.push(cur);
      lines.forEach((l, i) => txt(c, l, 3830, 936 - (lines.length - 1 - i) * 10, 9, '#fff', IMPACT, 'center', '#000'));
    }
  },
  click(m) { const st = m.n % 5; seq([60 + st * 4, 64 + st * 4, 67 + st * 4], 0.09, 'sine', 0.3); if (st === 4) shake.a = 8; },
});
add({
  id: 'npc', icon: '🤖', x: 3930, y: 950, w: 130, h: 82,
  draw(c, _m, a) {
    plat(c, 3920, CW, 160);
    for (let i = 0; i < 3; i++) guy(c, 3950 + i * 40, CW, { s: 1.25, shirt: '#8d99ae', pants: '#6c7086', skin: '#adb5bd', hair: '#adb5bd', flip: i === 2 });
    if (a < 3.5) for (let i = 0; i < 3; i++) bubble(c, 'i support the\ncurrent thing', 3950 + i * 40, 972 - (i % 2) * 26, 5.5, '#dee2e6', '#333', MONO);
  },
  click() { tone(220, 0.3, 'square', 0.2); tone(220, 0.3, 'square', 0.2, undefined, 0.02); tone(220, 0.3, 'square', 0.2, undefined, 0.04); },
});
add({
  id: 'lift', icon: '💪', x: 4150, y: 1040, w: 44, h: 50,
  draw(c, _m, a) {
    frame(c, 4154, 1046, 36, 38, '#f4f1ea', '#222');
    txt(c, 'DO U EVEN', 4172, 1054, 6, '#111', IMPACT); txt(c, 'LIFT?', 4172, 1062, 8, '#111', IMPACT);
    em(c, '💪', 4172, 1074, 10 + (a < 1 ? Math.sin(a * 20) * 3 : 0));
  },
  click() { tone(110, 0.3, 'sawtooth', 0.3, 220); },
});
void guy; void seq; void noise;
