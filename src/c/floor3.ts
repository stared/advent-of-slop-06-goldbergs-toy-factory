// Top floor: music room, quality control, the stonks office, assembly, the museum and shipping.
import {
  COMIC, IMPACT, MONO, R, T, bubble, burst, circ, em, floatText, guy, line, noise, pick, rnd, seq, sfx, shake, tone, txt,
} from './engine';
import { G, add, byId, nudge } from './memes';
import { HOW, S, SP, WANTS, blocks, ev, newOrder, order, rank, stonks } from './line';
import { frame, plat, sign, wob, ease, person } from './kit';

const F = 600;
const CW = 430;
const music = () => T.now < G.musicUntil;
const bop = (ph = 0) => (music() ? Math.abs(Math.sin(T.now * 7 + ph)) * 4 : 0);

// ---------- music room (600-1200) ----------
add({
  id: 'keyboardcat', icon: '🎹', x: 830, y: 350, w: 110, h: 82,
  draw(c) {
    plat(c, 780, CW, 412);
    R(c, 846, 398, 84, 8, '#111'); for (let i = 0; i < 14; i++) R(c, 848 + i * 5.8, 399, 4.6, 5, '#f4f1ea');
    line(c, 860, 406, 880, 430, '#555', 2); line(c, 916, 406, 896, 430, '#555', 2);
    R(c, 868, 376, 22, 22, '#3a86ff');
    em(c, '🐱', 879, 366 - bop(), 24);
    R(c, 884 + (music() ? wob(18, 6) : 0), 392, 7, 5, '#f4a261'); R(c, 870 + (music() ? wob(15, 6, 2) : 0), 392, 7, 5, '#f4a261');
    if (music()) for (let i = 0; i < 3; i++) em(c, pick(['🎵', '🎶']), 900 + i * 18, 350 - ((T.now * 30 + i * 20) % 40), 9);
  },
  click() {
    G.musicUntil = T.now + 5.2;
    seq([72, 76, 79, 76, 72, 76, 79, 76, 69, 72, 76, 72, 69, 72, 76, 72, 67, 71, 74, 71, 67, 71, 74, 77, 76, 74, 72], 0.17, 'triangle', 0.3);
    seq([48, null, 55, null, 48, null, 55, null, 45, null, 52, null, 45, null, 52, null, 43, null, 50, null, 43, null, 50, null, 48], 0.17, 'square', 0.12);
  },
});
add({
  id: 'bongo', icon: '🥁', x: 970, y: 360, w: 80, h: 72,
  draw(c, _m, a) {
    const hitL = (a < 2.4 && Math.sin(a * 16) > 0) || (music() && Math.sin(T.now * 14) > 0.3);
    const hitR = (a < 2.4 && Math.sin(a * 16) <= 0) || (music() && Math.sin(T.now * 14) < -0.3);
    c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(1010, 392, 26, 20, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(990, 380); c.lineTo(994, 364); c.lineTo(1004, 376); c.fill();
    c.beginPath(); c.moveTo(1030, 380); c.lineTo(1026, 364); c.lineTo(1016, 376); c.fill();
    R(c, 1001, 388, 2, 2, '#111'); R(c, 1017, 388, 2, 2, '#111'); line(c, 1006, 394, 1010, 396, '#111', 1); line(c, 1010, 396, 1014, 394, '#111', 1);
    R(c, 984, 414, 22, 16, '#c1666b'); R(c, 1014, 414, 22, 16, '#c1666b'); R(c, 984, 412, 22, 3, '#f4e3c1'); R(c, 1014, 412, 22, 3, '#f4e3c1');
    c.fillStyle = '#f4f1ea'; c.strokeStyle = '#8d8a82'; c.lineWidth = 1;
    c.beginPath(); c.ellipse(994, hitL ? 409 : 398, 7, 5, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(1026, hitR ? 409 : 398, 7, 5, 0, 0, 7); c.fill(); c.stroke();
  },
  click() { for (let i = 0; i < 12; i++) tone(i % 3 === 2 ? 180 : 260, 0.08, 'sine', 0.5, 120, i * 0.19); },
});
add({
  id: 'oiia', icon: '🐈‍⬛', x: 1100, y: 364, w: 70, h: 68,
  draw(c, _m, a) {
    R(c, 1110, 420, 50, 8, '#222'); circ(c, 1135, 420, 3, '#f2c230');
    const sp = a < 3;
    if (sp) {
      // spin by squashing horizontally
      c.save(); c.translate(1135, 400); c.scale(Math.cos(a * 22), 1); em(c, '🐈‍⬛', 0, 0, 28); c.restore();
      txt(c, 'O I I A I', 1135, 372, 9, '#fff', IMPACT, 'center', '#000');
    } else em(c, '🐈‍⬛', 1135, 400 - bop(1), 28);
  },
  click() { seq([79, 76, 76, 81, 76, 79, 76, 76, 81, 76, 79, 76, 76, 81, 76], 0.13, 'sawtooth', 0.16); },
});

// ---------- quality control (1200-1800) ----------
add({
  id: 'qcgate', icon: '🚦', x: 1460, y: 440, w: 80, h: 110, count: false, front: true,
  draw(c) {
    const t = T.now - ev.qc;
    R(c, 1466, 452, 8, 96, '#3a3b48'); R(c, 1526, 452, 8, 96, '#3a3b48'); R(c, 1466, 444, 68, 12, '#3a3b48');
    const col = !S.qc ? '#555' : t < 1 ? (ev.qcOk ? '#9dff7a' : '#ff4d4d') : '#f2c230';
    circ(c, 1500, 450, 5, col);
    if (S.qc) { c.globalAlpha = 0.25 + 0.1 * Math.sin(T.now * 8); R(c, 1474, 456, 52, 84, t < 1 ? (ev.qcOk ? '#9dff7a' : '#ff4d4d') : '#7df9ff'); c.globalAlpha = 1; }
    if (!S.qc) txt(c, 'QC OFF', 1500, 470, 8, '#8d99ae', IMPACT);
    R(c, 1470, 428, 60, 12, '#111'); txt(c, `REJECTED ${String(S.dead).padStart(3, '0')}`, 1500, 434.5, 6, '#ff4d4d', MONO);
    // trapdoor over the chute
    const open = t < 2.2 && !ev.qcOk;
    c.save(); c.translate(1682, 549); c.rotate(open ? 1.2 : 0); R(c, 0, 0, 36, 4, '#f2c230'); c.restore();
  },
});
add({
  id: 'grumpy', icon: '😾', x: 1380, y: 360, w: 70, h: 72,
  draw(c, _m, a) {
    plat(c, 1220, CW, 240);
    const t = T.now - ev.qc;
    const no = a < 2 || (t < 1.2 && !ev.qcOk);
    R(c, 1398, 412, 30, 18, '#6b4a2e');
    em(c, '😾', 1413, 394, 30 + (no ? 3 : 0));
    if (no) bubble(c, 'NO.', 1413, 378, 9, '#fff', '#111', IMPACT);
  },
  click() { sfx.no(); },
});
add({
  id: 'drake', icon: '🧥', x: 1548, y: 322, w: 100, h: 104,
  draw(c, m, a) {
    const t = T.now - ev.qc;
    const lit = a < 2.5 ? (m.n % 2 ? 0 : 1) : t < 1.5 ? (ev.qcOk ? 1 : 0) : -1;
    R(c, 1596, 310, 4, 14, '#333');
    frame(c, 1550, 324, 96, 100, '#f4f1ea', '#222');
    R(c, 1550, 373, 96, 2, '#222'); R(c, 1596, 324, 2, 100, '#222');
    R(c, 1550, 324, 46, 49, lit === 0 ? '#ffd23f' : '#b08a2e'); R(c, 1550, 375, 46, 49, lit === 1 ? '#ffd23f' : '#b08a2e');
    // top: turning away, hand up. bottom: pointing, pleased
    person(c, 1569, 372, { s: 0.74, shirt: '#e76f51', hair: '#111', skin: '#a0673a', head: -1, brow: 'angry', mouth: 'frown', ra: 2.0, lean: -0.14 });
    person(c, 1568, 423, { s: 0.74, shirt: '#e76f51', hair: '#111', skin: '#a0673a', head: 1, brow: 'up', mouth: 'grin', ra: 1.75 });
    txt(c, 'REPOST', 1622, 343, 8, '#111', IMPACT); txt(c, 'x3', 1622, 356, 8, '#111', IMPACT);
    txt(c, 'FRESH', 1622, 394, 8, '#111', IMPACT); txt(c, 'OC', 1622, 407, 8, '#111', IMPACT);
    if (lit === 0) R(c, 1598, 324, 48, 49, 'rgba(255,0,0,0.25)');
    if (lit === 1) R(c, 1598, 375, 48, 49, 'rgba(0,255,0,0.25)');
  },
  click(m) { tone(m.n % 2 ? 200 : 600, 0.2, 'sine', 0.3); },
});
add({
  id: 'bonk', icon: '🏏', x: 1722, y: 360, w: 72, h: 72,
  draw(c, _m, a) {
    plat(c, 1724, CW, 70);
    const t = Math.min(a, ev.qcOk ? 9 : T.now - ev.qc - 0.7);
    const sw = t > 0 && t < 0.35 ? Math.sin((t / 0.35) * Math.PI) : 0;
    em(c, '🐕', 1764, 408, 30);
    c.save(); c.translate(1744, 404); c.rotate(-0.5 - sw * 1.7);
    R(c, -2, -34, 5, 34, '#c9a66b'); R(c, -4, -44, 9, 22, '#e0c08a');
    c.restore();
    if (t > 0.1 && t < 0.9) txt(c, 'BONK', 1716, 372, 13, '#ffd23f', IMPACT, 'center', '#000');
  },
  click() { tone(160, 0.12, 'square', 0.5, 80, 0.12); noise(0.06, 0.5, 1500, 0.12); },
});
add({
  id: 'ceilingcat', icon: '👁️', x: 1290, y: 306, w: 60, h: 46,
  draw(c, _m, a) {
    R(c, 1300, 308, 40, 10, '#050508');
    const out = a < 4 ? ease(a * 3) * (1 - ease((a - 3.4) * 2)) : 0;
    c.save(); c.beginPath(); c.rect(1296, 310, 48, 50); c.clip();
    em(c, '🐱', 1320, 306 + out * 16 + wob(1, 1), 26, Math.PI);
    c.restore();
    if (out > 0.5) { txt(c, 'CEILING CAT', 1320, 352, 8, '#fff', IMPACT, 'center', '#000'); txt(c, 'IS WATCHING YOU ASSEMBLE', 1320, 362, 7, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { tone(1200, 0.4, 'sine', 0.15, 600); },
});

// ---------- stonks office (1800-2400) ----------
add({
  id: 'stonks', icon: '📈', x: 1836, y: 326, w: 250, h: 106,
  draw(c, _m, a) {
    plat(c, 1820, CW, 570);
    const up = stonks();
    R(c, 1840, 330, 150, 84, '#0b2a5b');
    for (let i = 0; i < 6; i++) txt(c, `${(i * 37 + 12) % 97}.${i}`, 1850 + (i % 3) * 48, 340 + Math.floor(i / 3) * 62, 5, '#3f6fb5', MONO);
    // the real thing: shipped minus buried, over the last minutes
    const h = S.hist.length > 1 ? S.hist : [0, 0];
    const lo = Math.min(...h);
    const hi = Math.max(...h, lo + 1);
    const px = (i: number) => 1848 + (i / (h.length - 1)) * 124;
    const py = (v: number) => 402 - ((v - lo) / (hi - lo)) * 56;
    c.strokeStyle = '#ff9f1c'; c.lineWidth = 3.5; c.lineJoin = 'miter';
    c.beginPath();
    h.forEach((v, i) => (i ? c.lineTo(px(i), py(v)) : c.moveTo(px(i), py(v))));
    c.stroke();
    const ex = px(h.length - 1);
    const ey = py(h[h.length - 1] ?? 0);
    c.fillStyle = '#ff9f1c'; c.beginPath();
    if (up) { c.moveTo(ex + 10, ey - 8); c.lineTo(ex - 6, ey - 4); c.lineTo(ex + 4, ey + 8); } else { c.moveTo(ex + 10, ey + 8); c.lineTo(ex - 6, ey + 4); c.lineTo(ex + 4, ey - 8); }
    c.fill();
    guy(c, 2040, CW, { s: 1.5, shirt: '#1b263b', pants: '#1b263b', skin: '#c9c4d6', hair: '#c9c4d6', flip: true, ra: a < 1 ? 2 : 0 });
    R(c, 2037, 394, 3, 10, '#e63946');
    txt(c, up ? 'STONKS' : 'NOT STONKS', 2030, 344 - (a < 0.5 ? 4 : 0), 13, '#fff', IMPACT, 'center', '#000');
  },
  click() { const up = stonks(); if (up) seq([60, 64, 67, 72], 0.08, 'square', 0.25); else seq([72, 67, 63, 58], 0.1, 'sawtooth', 0.25); },
});
add({
  id: 'successkid', icon: '✊', x: 2118, y: 318, w: 50, h: 52,
  draw(c, _m, a) {
    frame(c, 2122, 322, 42, 44, '#d9c9a3');
    R(c, 2122, 350, 42, 16, '#e9d8a6');
    em(c, '👶', 2140, 340, 20); em(c, '✊', 2154, 350 - (a < 1 ? Math.abs(Math.sin(a * 12)) * 6 : 0), 11);
    if (a < 3) { txt(c, 'SHIPPED A MEME', 2143, 312, 7, '#fff', IMPACT, 'center', '#000'); txt(c, 'ON FIRST TRY', 2143, 376, 7, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { sfx.yes(); },
});
add({
  id: 'badluck', icon: '🦷', x: 2184, y: 318, w: 50, h: 52,
  draw(c, _m, a) {
    const fall = a < 6 ? Math.min(1, a * 2.5) : 0;
    c.save(); c.translate(2209, 344 + fall * fall * 44); c.rotate(fall * 0.5);
    frame(c, -21, -22, 42, 44, '#7fb3d5');
    R(c, -10, 4, 20, 18, '#c0392b'); for (let i = -10; i < 10; i += 5) R(c, i, 4, 1, 18, '#f4d03f'); R(c, -10, 12, 20, 1, '#f4d03f');
    R(c, -7, -14, 14, 16, '#f1c27d'); R(c, -7, -16, 14, 5, '#d68910'); R(c, -4, -8, 2, 2, '#111'); R(c, 2, -8, 2, 2, '#111');
    R(c, -4, -3, 8, 3, '#fff'); for (let i = -3; i < 4; i += 2) R(c, i, -3, 1, 3, '#888');
    c.restore();
    if (a < 4) { txt(c, 'EMPLOYEE OF THE MONTH', 2209, 312, 6, '#fff', IMPACT, 'center', '#000'); if (a > 0.5) txt(c, 'FRAME FALLS OFF', 2209, 372, 6, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { setTimeout(() => { sfx.clunk(); noise(0.2, 0.3, 4000, 0, 'highpass'); }, 400); },
});
add({
  id: 'hanginthere', icon: '🧶', x: 2250, y: 318, w: 50, h: 52,
  draw(c, _m, a) {
    frame(c, 2254, 322, 42, 44, '#bde0fe');
    R(c, 2254, 330, 42, 3, '#6b4a2e');
    const fall = a < 5 ? Math.min(1, a * 1.6) : 0;
    c.save(); c.beginPath(); c.rect(2254, 322, 42, 100); c.clip();
    em(c, '🐈', 2275, 344 + wob(2, 1) + fall * fall * 70, 18, 1.5 + wob(2, 0.1) + fall * 3);
    c.restore();
    txt(c, a < 5 && a > 0.8 ? 'NVM' : 'HANG IN THERE', 2275, 361, 5, '#111', IMPACT);
  },
  click() { tone(900, 0.5, 'sine', 0.3, 200); },
});
add({
  id: 'leeroy', icon: '🍗', x: 2140, y: 376, w: 240, h: 56,
  draw(c, _m, a) {
    frame(c, 2320, 380, 60, 36, '#f4f1ea', '#8d99ae');
    txt(c, '32.33%', 2350, 392, 8, '#e63946', COMIC); txt(c, '(repeating of course)', 2350, 404, 4.5, '#111', COMIC);
    guy(c, 2296, CW, { s: 1.1, shirt: '#577590', ra: 1.5 }); guy(c, 2270, CW, { s: 1.1, shirt: '#43aa8b' });
    const run = a < 3.2;
    const x = run ? 2240 - a * 130 : 2240;
    if (!run || x > 1830) guy(c, x, CW, { s: 1.1, shirt: '#f94144', flip: run, walk: run ? T.now * 22 : undefined, ra: run ? 2.6 : 0, la: run ? 2.6 : 0 });
    if (run && a < 2.6) txt(c, 'LEEEEEROOOY!!', Math.max(1900, x), 380, 9, '#fff', IMPACT, 'center', '#000');
    if (a > 3.2 && a < 6) bubble(c, 'at least I have chicken 🍗', 2240, 384, 6);
  },
  click() { nudge('yuno', 0.4); nudge('tableflip', 0.7); nudge('rage', 0.9); tone(300, 1.4, 'sawtooth', 0.25, 600); },
});

// ---------- assembly (2400-3000) ----------
add({
  id: 'ppap', icon: '🍍', x: 2430, y: 350, w: 150, h: 82,
  draw(c, _m, a) {
    plat(c, 2420, CW, 180);
    const k = a < 4 ? ease(a * 2.5) : 0;
    R(c, 2440, 312, 6, 60, '#55576a'); R(c, 2566, 312, 6, 60, '#55576a');
    line(c, 2443, 372, 2460 + k * 38, 396, '#8d99ae', 4); line(c, 2569, 372, 2552 - k * 38, 396, '#8d99ae', 4);
    em(c, '🖊️', 2462 + k * 36, 400, 18, 0.8); em(c, '🍍', 2550 - k * 36, 398, 24);
    if (k > 0.9) { txt(c, 'UH!', 2506, 356, 12, '#ffd23f', IMPACT, 'center', '#000'); txt(c, 'PINEAPPLE-PEN', 2506, 440, 8, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { seq([60, 60, 63, 65, null, 60, 60, 63, 65, null, 72], 0.11, 'square', 0.2); },
});
add({
  id: 'nokia', icon: '📱', x: 2660, y: 320, w: 100, h: 112,
  draw(c, _m, a) {
    plat(c, 2640, CW, 140);
    const k = a < 0.25 ? a / 0.25 : 1;
    const broken = a < 8 && a > 0.25;
    R(c, 2700, 310, 20, 30 + (broken ? 0 : 0), '#8d99ae');
    if (!broken) R(c, 2680, 340 + (a < 0.25 ? k * 62 : 0), 60, 16, '#55576a');
    else { c.save(); c.translate(2690, 394); c.rotate(-0.5); R(c, -20, -8, 28, 14, '#55576a'); c.restore(); c.save(); c.translate(2734, 396); c.rotate(0.7); R(c, -6, -8, 26, 14, '#55576a'); c.restore(); em(c, '💥', 2710, 398, a < 0.7 ? 30 : 0); }
    R(c, 2688, 424, 44, 6, '#3a3b48');
    R(c, 2702, 404, 16, 20, '#1b3a57'); R(c, 2705, 407, 10, 7, '#9fd89a'); for (let i = 0; i < 6; i++) R(c, 2705 + (i % 3) * 4, 416 + Math.floor(i / 3) * 3, 2, 2, '#c9c4d6');
    if (broken && a < 4) txt(c, 'INDESTRUCTIBLE', 2710, 330 + 30, 8, '#fff', IMPACT, 'center', '#000');
  },
  click() { setTimeout(() => { sfx.boom(); shake.a = 14; }, 250); },
});
add({
  id: 'unit', icon: '🐑', x: 2850, y: 340, w: 130, h: 92,
  draw(c, _m, a) {
    plat(c, 2820, CW, 172);
    em(c, '🐑', 2900, 392 - (a < 0.6 ? Math.sin(a * 5) * 4 : 0), 64);
    guy(c, 2966, CW, { s: 0.8, flip: true, shirt: '#606c38', hat: '👒' });
    if (a < 4) { txt(c, 'IN AWE AT THE SIZE OF THIS LAD', 2900, 340, 7, '#fff', IMPACT, 'center', '#000'); txt(c, 'ABSOLUTE UNIT', 2900, 442, 9, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { tone(90, 0.8, 'sawtooth', 0.3, 70); },
});
add({
  id: 'dramatic', icon: '🐿️', x: 2440, y: 556, w: 50, h: 44,
  draw(c, _m, a) {
    const turn = a < 3;
    em(c, '🐿️', 2465, 582, turn ? 26 + Math.min(1, a * 3) * 10 : 24, 0, turn);
    if (turn && a > 0.3) { c.globalAlpha = 0.35; R(c, 2400, 556, 600, 44, '#000'); c.globalAlpha = 1; em(c, '🐿️', 2465, 582, 36, 0, true); em(c, '👀', 2462, 574, 8); }
  },
  click() { tone(196, 0.3, 'sawtooth', 0.3); tone(185, 0.3, 'sawtooth', 0.3, undefined, 0.3); tone(110, 1.2, 'sawtooth', 0.4, undefined, 0.6); tone(165, 1.2, 'sawtooth', 0.3, undefined, 0.6); },
});

// ---------- museum of old memes (3000-3600) ----------
const ped = (c: CanvasRenderingContext2D, x: number, label: string) => {
  R(c, x - 14, 412, 28, 18, '#e9eef5'); R(c, x - 17, 408, 34, 5, '#c9c4d6');
  R(c, x - 12, 418, 24, 7, '#c9a227'); txt(c, label, x, 421.5, 5, '#111', IMPACT);
};
add({
  id: 'dancingbaby', icon: '👶', x: 3044, y: 356, w: 56, h: 76,
  draw(c, _m, a) {
    plat(c, 3020, CW, 560);
    for (let x = 3030; x < 3570; x += 90) { R(c, x, 414, 2, 16, '#c9a227'); circ(c, x + 1, 413, 2.5, '#c9a227'); }
    ped(c, 3072, '1996');
    const d = a < 5;
    em(c, '👶', 3072 + (d ? wob(8, 5) : 0), 392, 26, d ? wob(8, 0.4, 1) : wob(2, 0.06));
  },
  click() { seq([60, null, 63, 60, 67, null, 65, 63, 60, null, 63, 60, 58, null, 55, 58], 0.14, 'square', 0.18); },
});
add({
  id: 'philosoraptor', icon: '🦖', x: 3130, y: 340, w: 60, h: 92,
  draw(c, m, a) {
    ped(c, 3160, '2008');
    em(c, '🦖', 3160, 390, 30, 0, true);
    const q = ['if a meme is reposted,\nis it still OC?', 'if toys are memes,\nare memes toys?', 'if the factory makes memes,\nwho makes the factory?', 'is a JPEG of a JPEG\nmore JPEG?'];
    if (a < 5) bubble(c, q[(m.n - 1) % q.length] ?? '', 3160, 368, 6.5);
    else em(c, '💭', 3176, 368, 12);
  },
  click() { tone(300, 0.4, 'sine', 0.25, 380); },
});
add({
  id: 'rage', icon: '😡', x: 3222, y: 336, w: 56, h: 60,
  draw(c, _m, a) {
    frame(c, 3226, 340, 48, 52, '#fff', '#222');
    const s = a < 2 ? rnd(-1, 1) : 0;
    c.strokeStyle = '#111'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(3250 + s, 366 + s, 16, 0, 7); c.stroke();
    line(c, 3240 + s, 358, 3247 + s, 362, '#111', 1.5); line(c, 3260 + s, 358, 3253 + s, 362, '#111', 1.5);
    R(c, 3242 + s, 370, 16, a < 2 ? 8 : 3, a < 2 ? '#e63946' : '#111');
    if (a < 2.5) txt(c, 'FFFFFFUUUUUU-', 3250, 400 + a * 3, 9, '#e63946', IMPACT, 'center', '#000');
  },
  click() { tone(140, 0.9, 'sawtooth', 0.35, 90); shake.a = 8; },
});
add({
  id: 'rickroll', icon: '🕺', x: 3300, y: 340, w: 76, h: 92,
  draw(c, _m, a) {
    R(c, 3330, 404, 16, 26, '#55576a'); R(c, 3308, 350, 60, 56, '#222');
    if (a < 7) {
      R(c, 3312, 354, 52, 48, '#e07a5f'); R(c, 3312, 386, 52, 16, '#3d405b');
      const sw = Math.sin(T.now * 6.5);
      guy(c, 3338 + sw * 8, 400, { s: 0.85, shirt: '#d9c5a0', pants: '#22223b', hair: '#b5651d', la: 1 + sw, ra: 1 - sw, flip: sw < 0 });
      txt(c, "GOT 'EM", 3338, 344, 10, '#fff', IMPACT, 'center', '#000');
      if (a > 1.5) txt(c, 'NEVER GONNA GIVE YOU TOY', 3338, 440, 6.5, '#fff', IMPACT, 'center', '#000');
    } else {
      R(c, 3312, 354, 52, 48, Math.sin(T.now * 5) > 0 ? '#1e88e5' : '#1565c0');
      txt(c, 'FREE TOYS', 3338, 370, 10, '#ffd23f', IMPACT); txt(c, 'CLICK HERE!!', 3338, 386, 8, '#fff', IMPACT);
      em(c, '👆', 3352, 396, 8);
    }
  },
  click() { nudge('dancingbaby', 0.5); nudge('crabrave', 0.8); nudge('numa', 1.0); nudge('horsedance', 1.2); nudge('leekspin', 1.4);
    for (let i = 0; i < 24; i++) {
      tone(i % 4 === 0 ? 98 : 147, 0.12, 'square', 0.2, undefined, i * 0.27);
      if (i % 2) tone([440, 494, 587, 494][(i >> 1) % 4] ?? 440, 0.2, 'sawtooth', 0.14, undefined, i * 0.27);
      noise(0.03, 0.2, 7000, i * 0.27 + 0.13, 'highpass');
    }
  },
});
add({
  id: 'dialup', icon: '☎️', x: 3400, y: 372, w: 60, h: 60,
  draw(c, _m, a) {
    ped(c, 3430, '56k');
    em(c, '☎️', 3430, 394, 22, a < 3.4 ? wob(40, 0.08) : 0);
    if (a < 3.4) for (let i = 0; i < 4; i++) { const k = (a * 2 + i / 4) % 1; c.globalAlpha = 1 - k; c.strokeStyle = '#7df9ff'; c.lineWidth = 1; c.beginPath(); c.arc(3430, 394, 14 + k * 26, -0.8, 0.8); c.stroke(); c.globalAlpha = 1; }
  },
  click() {
    tone(350, 0.3, 'sine', 0.2); tone(440, 0.3, 'sine', 0.2);
    for (let i = 0; i < 7; i++) tone([1300, 2100, 1100, 1800, 980, 2250, 1650][i] ?? 1000, 0.18, 'square', 0.1, [2100, 1300, 1800, 1100, 2250, 980, 1200][i], 0.4 + i * 0.2);
    noise(1.4, 0.2, 2200, 1.9, 'bandpass');
  },
});
add({
  id: 'construction', icon: '🚧', x: 3490, y: 350, w: 84, h: 82,
  draw(c, m, a) {
    frame(c, 3494, 354, 76, 50, '#000080', '#c0c0c0');
    for (let i = 0; i < 7; i++) R(c, 3494 + i * 11 + ((T.now * 10) % 11) - 5.5, 354, 5.5, 5, '#ffd23f');
    R(c, 3489, 354, 5, 5, '#c0c0c0'); R(c, 3570, 354, 6, 5, '#c0c0c0');
    em(c, '🚧', 3508, 376, 12); em(c, '👷', 3556, 376 + wob(8, 1.5), 12);
    txt(c, 'UNDER', 3532, 370, 6, '#ff0', COMIC); txt(c, 'CONSTRUCTION', 3532, 379, 5, '#ff0', COMIC);
    txt(c, `visitors: ${String(42 + m.n).padStart(6, '0')}`, 3532, 395, 5, '#0f0', MONO);
    if (a < 3) txt(c, 'best viewed in 800×600', 3532, 414, 5.5, '#f0f', COMIC);
  },
  click() { tone(800, 0.05, 'square', 0.2); tone(1000, 0.05, 'square', 0.2, undefined, 0.08); },
});

// ---------- shipping (3600-4200) ----------
add({
  id: 'shipsel', icon: '🔀', x: 3724, y: 400, w: 72, h: 80, count: false,
  draw(c) {
    R(c, 3758, 312, 4, 96, '#3a3b48'); R(c, 3728, 404, 64, 30, '#1a1226');
    c.strokeStyle = '#ff5fa2'; c.lineWidth = 1.5; c.strokeRect(3728, 404, 64, 30);
    ['🚀', '💬', '🌹'].forEach((e, i) => { c.globalAlpha = i === S.ship ? 1 : 0.3; em(c, e, 3742 + i * 18, 419, i === S.ship ? 15 : 10); });
    c.globalAlpha = 1;
    em(c, '👆', 3742 + S.ship * 18, 446 + wob(5, 2), 10);
    R(c, 3734, 388, 52, 12, '#111'); txt(c, `SHIPPED ${String(S.shipped).padStart(3, '0')}`, 3760, 394.5, 6, '#9dff7a', MONO);
  },
  click() { S.ship = (S.ship + 1) % 3; sfx.clunk(); },
  wrong: blocks.ship,
});
for (const [id, f] of [['fryswitch', blocks.fryer], ['repost', blocks.loop], ['jpeg', blocks.jpeg]] as const) { const m = byId(id); if (m) m.wrong = f; }
// The order ticket: the reason to touch the switches. Deliver what it asks, where it asks.
add({
  id: 'ticket', icon: '🧾', x: 3612, y: 322, w: 96, h: 108, count: false,
  draw(c, _m, a) {
    const w = WANTS[order.want];
    const fresh = T.now - S.orderT < 1.2;
    R(c, 3640, 322, 40, 12, '#3a3b48'); R(c, 3646, 331, 28, 2, '#111');
    const drop = fresh ? ease((T.now - S.orderT) / 1.2) : a < 0.5 ? ease(a / 0.5) : 1;
    c.save(); c.beginPath(); c.rect(3612, 333, 96, 90); c.clip();
    c.translate(0, -70 * (1 - drop));
    R(c, 3622, 333, 76, 66, '#fffdf2');
    for (let i = 0; i < 10; i++) { c.fillStyle = '#fffdf2'; c.beginPath(); c.moveTo(3622 + i * 7.6, 399); c.lineTo(3625.8 + i * 7.6, 403); c.lineTo(3629.6 + i * 7.6, 399); c.fill(); }
    txt(c, `ORDER #${String(S.orders + 1).padStart(3, '0')}`, 3660, 341, 6, '#111', MONO);
    R(c, 3628, 346, 64, 1, '#bbb');
    em(c, w?.icon ?? '', 3640, 362, 16); txt(c, w?.label ?? '', 3652, 362, 6.5, '#111', IMPACT, 'left');
    txt(c, 'deliver to', 3628, 380, 5, '#666', MONO, 'left'); em(c, ['🚀', '💬', '🌹'][order.dest] ?? '', 3682, 381, 14);
    txt(c, T.now - order.t > 25 ? `psst: ${HOW[order.want] ?? ''}` : 'tap: tear it off', 3660, 393, 4, T.now - order.t > 25 ? '#c1121f' : '#999', MONO);
    c.restore();
    for (let i = 0; i < Math.min(S.orders, 10); i++) em(c, '⭐', 3619 + i * 9, 411, 7 + (fresh && i === S.orders - 1 ? 6 : 0));
    sign(c, rank(), 3660, 424, 5, '#1a1226', S.orders >= 3 ? '#ffd23f' : '#8d99ae');
  },
  click() { newOrder(); noise(0.12, 0.25, 4000, 0, 'highpass'); },
});
add({
  id: 'groupchat', icon: '💬', x: 3836, y: 318, w: 90, h: 140,
  draw(c, _m, a) {
    c.fillStyle = '#111'; c.beginPath(); c.roundRect(3840, 320, 82, 134, 8); c.fill();
    R(c, 3845, 330, 72, 114, '#ece5dd'); R(c, 3845, 330, 72, 12, '#075e54');
    txt(c, 'fam 👪', 3850, 336.5, 6, '#fff', 'sans-serif', 'left');
    S.chat.forEach((s, i) => {
      const y = 346 + i * 32;
      R(c, 3849, y, 30, 30, '#fff'); c.drawImage(s, 3851, y + 2, 26, 26);
      em(c, ['😂', '💀', '😭'][i % 3] ?? '😂', 3890, y + 22, 8);
      if (i === S.chat.length - 1 && T.now - ev.ship < 2) R(c, 3884, y + 4, 28, 9, '#dcf8c6'), txt(c, pick(['lol', 'lmao', 'who made this']), 3898, y + 9, 5, '#111', 'sans-serif');
    });
    if (a < 4) { const msg = ['lol', 'mom pls stop', '💀💀💀', 'seen ✓✓', 'who is this']; for (let i = 0; i < 3; i++) { if (a > i * 0.7) { R(c, 3880, 350 + i * 26, 34, 10, '#dcf8c6'); txt(c, msg[(i + Math.floor(a)) % 5] ?? '', 3897, 355.5 + i * 26, 5, '#111', 'sans-serif'); } } }
  },
  click() { for (let i = 0; i < 3; i++) tone(1200, 0.06, 'sine', 0.3, 1600, i * 0.7); },
});
add({
  id: 'aunt', icon: '🌹', x: 3980, y: 318, w: 200, h: 150,
  draw(c, _m, a) {
    frame(c, 3990, 326, 132, 100, '#c49a6c', '#6b4a2e');
    S.aunt.forEach((s, i) => {
      const x = 3996 + (i % 3) * 42;
      const y = 332 + Math.floor(i / 3) * 46;
      c.save(); c.translate(x + 18, y + 18); c.rotate(((i * 7) % 5 - 2) * 0.05);
      c.drawImage(s, -18, -18, 36, 36); em(c, '🌹', 14, 14, 9); circ(c, 0, -17, 2, '#e63946');
      c.restore();
    });
    c.save(); c.translate(4056, 322);
    txt(c, 'GOOD MORNING', 0, 0, 9, `hsl(${(T.now * 80) % 360},90%,70%)`, COMIC, 'center', '#603');
    c.restore();
    plat(c, 4136, 468, 56);
    guy(c, 4166, 468, { s: 1.25, shirt: '#c77dff', hair: '#adb5bd', flip: true, ra: a < 2 ? 2.2 : 0.4 });
    circ(c, 4166, 412, 4, '#adb5bd'); R(c, 4159, 420, 9, 2, '#333');
    if (a < 4) bubble(c, 'share if u agree 🙏\ngod bless', 4150, 404, 6);
  },
  click() { seq([67, 72, 76], 0.12, 'sine', 0.3); burst(4056, 380, ['🌹', '🙏', '✨', '☕'], 10, 11, 70); },
});
add({
  id: 'onedoesnot', icon: '🚪', x: 4088, y: 440, w: 110, h: 54,
  draw(c, _m, a) {
    const s = a < 1 ? rnd(-1, 1) : 0;
    R(c, 4090 + s, 442, 106, 50, '#3d2a1c'); R(c, 4092 + s, 444, 102, 46, '#c08a4a'); R(c, 4150 + s, 444, 44, 30, '#d9a866');
    // a long-haired man, brows raised, one hand up with thumb and finger closed in a ring: he is explaining
    c.save(); c.beginPath(); c.rect(4092 + s, 444, 102, 31); c.clip();
    person(c, 4136 + s, 508, { s: 1.0, hs: 1.2, shirt: '#3a3b30', hair: '#8a5a3a', long: true, brow: 'up', mouth: 'open', la: 2.55, ra: 0.1 });
    R(c, 4131 + s, 465, 10, 3, '#8a5a3a'); // a short beard
    R(c, 4118 + s, 452, 7, 7, '#f1c27d'); R(c, 4120 + s, 454, 3, 3, '#c08a4a'); R(c, 4116 + s, 456, 3, 6, '#f1c27d');
    c.restore();
    R(c, 4092 + s, 475, 102, 15, '#5a3d2b');
    txt(c, 'ONE DOES NOT SIMPLY', 4143 + s, 479, 5.4, '#f4e3c1', IMPACT); txt(c, 'WALK INTO SHIPPING', 4143 + s, 486, 5.4, '#f4e3c1', IMPACT);
  },
  click() { tone(110, 0.8, 'sawtooth', 0.25, 98); },
});
add({
  id: 'mittens', icon: '🧤', x: 3620, y: 552, w: 54, h: 48,
  draw(c, _m, a) {
    line(c, 3636, 584, 3628, 600, '#555', 2); line(c, 3650, 584, 3658, 600, '#555', 2); R(c, 3632, 582, 22, 3, '#555'); R(c, 3630, 562, 3, 22, '#555');
    c.save(); c.translate(3642, 584);
    R(c, 0, -4, 12, 5, '#3d405b'); R(c, 9, -4, 4, 18, '#3d405b');
    R(c, -6, -22, 13, 19, '#6b705c'); R(c, -4, -32, 10, 10, '#f1c27d'); R(c, -4, -33, 10, 3, '#e9eef5'); R(c, 1, -27, 2, 1.5, '#111');
    R(c, -1, -15, 12, 4, '#6b705c'); em(c, '🧤', 10, -12, 9);
    c.restore();
    if (a < 4.5) bubble(c, 'I am once again asking\nfor your memes', 3650, 552, 6);
  },
  click() { tone(180, 0.4, 'triangle', 0.3, 150); },
});
add({
  id: 'money', icon: '💵', x: 3930, y: 552, w: 100, h: 48,
  draw(c, _m, a) {
    R(c, 3990, 556, 40, 44, '#3d405b'); R(c, 3994, 560, 32, 22, '#f4e3c1'); sign(c, 'GIFT SHOP', 4010, 554, 5, '#e63946', '#fff');
    em(c, '🧸', 4003, 572, 9); em(c, '🗿', 4017, 572, 9);
    const k = a < 2.5 ? Math.abs(Math.sin(a * 8)) * 10 : 0;
    guy(c, 3950, F, { s: 1.05, shirt: '#2a9d8f', ra: 1.6 });
    em(c, '💵', 3970 + k, 572, 12);
    if (a < 3) txt(c, 'SHUT UP AND TAKE MY MONEY!', 3970, 548, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { seq([84, 88, 91], 0.05, 'square', 0.2); tone(2000, 0.2, 'sine', 0.2, undefined, 0.2); },
});
void SP; void sign; void floatText;
