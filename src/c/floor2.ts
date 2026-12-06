// First floor: break room, canteen, control room, the repost loop and the JPEG compressor.
import {
  COMIC, IMPACT, MONO, R, T, bubble, burst, circ, em, floatText, flyTo, guy, line, noise, pick, rnd, seq, sfx, shake, tone, txt,
} from './engine';
import { G, add, foundCount, memes, nudge } from './memes';
import { BY2, S, ev, speedMul } from './line';
import { lights } from './world';
import { frame, plat, sign, wob, ease, person } from './kit';

const F = 900;
const CW = 730;

// ---------- break room (600-1200) ----------
add({
  id: 'shake', icon: '🪖', x: 840, y: 660, w: 200, h: 72,
  draw(c, _m, a) {
    plat(c, 800, CW, 392);
    const drop = a > 1.2 && a < 6;
    const cols = ['#e76f51', '#2a9d8f', '#e9c46a', '#577590'];
    for (let i = 0; i < 4; i++) {
      const x = 862 + i * 50;
      const solo = i === 1;
      const wild = drop || (solo && a < 6);
      const j = wild ? Math.abs(Math.sin(T.now * 12 + i * 2)) * (drop ? 14 : 5) : 0;
      guy(c, x, CW - j, {
        s: 1.25, shirt: cols[i], flip: i % 2 === 1,
        la: wild ? 2 + Math.sin(T.now * 14 + i) * 1.4 : 0, ra: wild ? 2 + Math.cos(T.now * 13 + i) * 1.4 : 0,
        lean: drop ? Math.sin(T.now * 9 + i * 3) * 0.4 : 0,
        face: solo ? undefined : drop ? pick(['🐴', '🤪', '🦄']) : undefined, hat: solo ? '🪖' : undefined,
      });
    }
    if (a < 1.2) txt(c, 'CON LOS…', 940, 650, 8, '#fff', IMPACT, 'center', '#000');
  },
  click() { nudge('horsedance', 1.3); nudge('numa', 1.5); nudge('leekspin', 1.7); nudge('dancingbaby', 1.9); nudge('crabrave', 2.1);
    seq([45, 45, 45, 45, 45, 45, 45, 45], 0.14, 'sawtooth', 0.25);
    for (let i = 0; i < 16; i++) { tone(55, 0.25, 'sine', 0.8, 35, 1.2 + i * 0.3); noise(0.05, 0.3, 6000, 1.35 + i * 0.3, 'highpass'); }
    setTimeout(() => { shake.a = 14; G.partyUntil = T.now + 4.8; }, 1200);
  },
});
add({
  id: 'theydontknow', icon: '🥳', x: 1140, y: 640, w: 50, h: 92,
  draw(c, _m, a) {
    // alone by the wall at the party, in a party hat, a cup in his hand, sure of his secret
    R(c, 1186, 650, 2, CW - 650, '#2c2d38');
    person(c, 1166, CW, { s: 0.95, shirt: '#f4f1ea', pants: '#6c757d', bald: true, brow: 'sad', mouth: 'flat', la: 1.9 });
    for (let i = 0; i < 4; i++) R(c, 1166 - 4 + i, CW - 60 - i * 3.4, 8 - i * 2, 3.4, i % 2 ? '#e63946' : '#f4f1ea');
    em(c, '🥤', 1151, CW - 44, 7);
    for (let i = 0; i < 2; i++) em(c, '🎶', 1196 + i * 12, CW - 30 - ((T.now * 9 + i * 7) % 14), 6);
    if (a < 5) bubble(c, `they don't know\nI found ${foundCount()} memes`, 1150, 664, 6.5, '#f4f1ea', '#333');
  },
  click() { tone(330, 0.3, 'triangle', 0.2, 300); },
});
add({
  id: 'wednesday', icon: '📅', x: 1056, y: 630, w: 56, h: 100,
  draw(c, _m, a) {
    const day = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][new Date().getDay()] ?? '';
    frame(c, 1066, 636, 36, 40, '#f4f1ea', '#222'); R(c, 1066, 636, 36, 10, '#e63946');
    txt(c, day, 1084, 660, 12, '#111', IMPACT);
    R(c, 1062, 706, 44, 3, '#6b4a2e');
    const wed = day === 'WED';
    em(c, '🐸', 1084, 694 + (a < 1 ? -Math.abs(Math.sin(a * 9)) * 8 : 0), 20);
    if (a < 4) bubble(c, wed ? 'IT IS WEDNESDAY,\nMY DUDES' : 'it is not wednesday,\nmy dudes', 1084, 680, 6.5);
  },
  click() { if (new Date().getDay() === 3) { sfx.scream(); shake.a = 8; } else tone(180, 0.3, 'square', 0.2, 120); },
});
add({
  id: 'plank', icon: '🪵', x: 850, y: 862, w: 90, h: 36,
  draw(c, _m, a) {
    R(c, 860, 884, 70, 4, '#6b4a2e'); R(c, 866, 888, 4, 12, '#6b4a2e'); R(c, 920, 888, 4, 12, '#6b4a2e');
    c.save(); c.translate(870, 882); c.rotate(Math.PI / 2 + (a < 1.5 ? Math.sin(a * 16) * 0.06 : 0));
    guy(c, 0, 0, { s: 1.15, shirt: '#b5838d', la: 0, ra: 0 });
    c.restore();
    if (a < 3) txt(c, 'PLANKING. 2011.', 895, 858, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(140, 0.2, 'square', 0.2); },
});
add({
  id: 'dab', icon: '🙅', x: 1030, y: 846, w: 60, h: 54,
  draw(c, _m, a) {
    const d = a < 1.4;
    guy(c, 1060, F, { s: 1.15, shirt: '#ffb703', la: d ? 2.2 : 0, ra: d ? 2.0 : 0, lean: d ? -0.35 : 0 });
    if (d) { txt(c, '*dabs*', 1060, 842, 7, '#fff', COMIC, 'center', '#000'); }
  },
  click() { tone(250, 0.1, 'square', 0.25, 700); noise(0.1, 0.2, 4000, 0.05, 'highpass'); },
});

// ---------- canteen (1200-1800) ----------
add({
  id: 'yelling', icon: '🥗', x: 1228, y: 650, w: 170, h: 82,
  draw(c, _m, a) {
    plat(c, 1216, CW, 450);
    const y = a < 2.5;
    // she yells and points across the table, in tears; her friend holds her back; the cat does not follow
    person(c, 1240, CW, { s: 0.95, shirt: '#b56576', hair: '#6d4c41', long: true, head: 1, brow: 'sad', mouth: 'open', ra: 1.25 });
    person(c, 1266, CW, { s: 1.0, shirt: '#f4f1ea', hair: '#e9c46a', long: true, head: 1, brow: 'angry', mouth: 'open', ra: Math.PI / 2 + 0.15 + (y ? wob(30, 0.12) : 0), lean: y ? 0.16 : 0.08 });
    if (y) { circ(c, 1273, CW - 47, 1, '#7df9ff'); circ(c, 1274, CW - 44, 1, '#7df9ff'); }
    R(c, 1300, 706, 90, 4, '#f4f1ea'); R(c, 1340, 710, 5, 20, '#8d99ae');
    // a white cat behind its plate, sneering, unmoved
    { const X = 1364, Y = 690; c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(X - 11, Y - 4); c.lineTo(X - 9, Y - 15); c.lineTo(X - 3, Y - 9); c.fill(); c.beginPath(); c.moveTo(X + 11, Y - 4); c.lineTo(X + 9, Y - 15); c.lineTo(X + 3, Y - 9); c.fill();
      c.beginPath(); c.ellipse(X, Y, 12, 10.5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(X, Y + 12, 10, 8, 0, 0, 7); c.fill();
      R(c, X - 7, Y - 3, 5, 1.8, '#3a3a2a'); R(c, X + 2, Y - 3, 5, 1.8, '#3a3a2a'); line(c, X - 8, Y - 5.5, X - 2, Y - 4, '#888', 0.8); line(c, X + 8, Y - 5.5, X + 2, Y - 4, '#888', 0.8);
      circ(c, X, Y + 1.5, 1.2, '#e5989b'); c.strokeStyle = '#555'; c.lineWidth = 0.9; c.beginPath(); c.arc(X + 1, Y + 6.5, 3, Math.PI + 0.4, -0.2); c.stroke(); } em(c, '🥗', 1340, 698, 12);
    if (y) { txt(c, '!!!!', 1280, 652, 12, '#ff4d4d', IMPACT, 'center', '#000'); txt(c, '?', 1378, 668, 12, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { sfx.scream(); tone(900, 0.15, 'sine', 0.3, 700, 0.7); },
});
add({
  id: 'cheez', icon: '🍔', x: 1440, y: 660, w: 80, h: 72,
  draw(c, _m, a) {
    R(c, 1430, 708, 100, 22, '#8d6e63'); R(c, 1430, 706, 100, 4, '#d7ccc8');
    em(c, '🐈', 1466, 692, 26, 0, true); em(c, '🍔', 1502, 696 + (a < 1 ? -Math.abs(Math.sin(a * 10)) * 6 : 0), 14);
    if (a < 3.5) txt(c, 'I CAN HAS CHEEZBURGER?', 1480, 660, 8, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(600, 0.15, 'sine', 0.3, 900); tone(900, 0.2, 'sine', 0.3, 700, 0.15); },
});
add({
  id: 'forbidden', icon: '🧼', x: 1566, y: 668, w: 80, h: 64,
  draw(c, _m, a) {
    R(c, 1596, 714, 20, 16, '#6c7086');
    c.fillStyle = '#e9eef5'; c.beginPath(); c.ellipse(1606, 712, 26, 8, 0, 0, Math.PI); c.fill();
    for (const [dx, dy] of [[-12, 0], [0, -3], [12, 0], [-6, -8], [7, -8]] as const) {
      circ(c, 1606 + dx, 706 + dy, 6, '#f4f1ea');
      c.fillStyle = '#ff7b00'; c.beginPath(); c.arc(1606 + dx, 706 + dy, 5, 0, Math.PI); c.fill();
      c.fillStyle = '#1e88e5'; c.beginPath(); c.arc(1606 + dx, 706 + dy, 5, Math.PI, Math.PI * 1.6); c.fill();
    }
    sign(c, 'FORBIDDEN SNACK', 1606, 678, 7, '#e63946', '#fff');
    if (a < 2) em(c, '🤤', 1640, 700 - a * 6, 12);
  },
  click() { sfx.no(); },
});
add({
  id: 'tableflip', icon: '🪑', x: 1236, y: 846, w: 110, h: 54,
  draw(c, _m, a) {
    const k = a < 1 ? a : a < 4 ? 1 : a < 4.6 ? 1 - (a - 4) / 0.6 : 0;
    guy(c, 1260, F, { s: 1.15, shirt: '#d62828', ra: k > 0 ? 2.6 : 0.2, la: k > 0 ? 2.4 : 0 });
    c.save(); c.translate(1300 + k * 34, 884 - Math.sin(k * Math.PI) * 30 - (k >= 1 ? 0 : 0)); c.rotate(k * Math.PI);
    R(c, -18, -3, 36, 4, '#a47848'); R(c, -14, 1, 3, 15, '#a47848'); R(c, 11, 1, 3, 15, '#a47848');
    c.restore();
    if (a < 4) txt(c, '(╯°□°)╯︵ ┻━┻', 1296, 842, 9, '#fff', 'sans-serif', 'center', '#000');
    else if (a < 6.5) txt(c, '┬─┬ノ( º _ ºノ)', 1296, 842, 9, '#fff', 'sans-serif', 'center', '#000');
  },
  click() { sfx.clunk(); noise(0.3, 0.4, 900, 0.5); },
});
add({
  id: 'cake', icon: '🍰', x: 1736, y: 838, w: 56, h: 62,
  draw(c, m, a) {
    R(c, 1756, 876, 16, 24, '#8d99ae'); R(c, 1746, 872, 36, 5, '#c9c4d6');
    const gone = m.n > 0 && a < 8;
    c.globalAlpha = gone ? (a < 0.6 ? (Math.sin(a * 60) > 0 ? 0.7 : 0.1) : 0) : 1;
    em(c, '🍰', 1764, 862, 16);
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(200,240,255,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(1764, 872, 17, Math.PI, 0); c.stroke();
    if (gone) { c.save(); c.translate(1764, 846); c.rotate(-0.08); txt(c, 'the cake is a lie', 0, 0, 7, '#ff7b00', COMIC, 'center', '#000'); c.restore(); }
  },
  click() { sfx.zap(); },
});

// ---------- control room (1800-2400) ----------
const BCOLS = 35;
const BSZ = 9.75;
add({
  id: 'board', icon: '📋', x: 1826, y: 618, w: 346, h: 120, count: false, plain: true,
  // a slot takes you to its meme: right to it once found, only to its neighbourhood before
  click(_m, wx, wy) {
    const list = memes.filter((m) => m.count);
    const i = Math.floor((wx - 1830) / BSZ) + Math.floor((wy - 622) / 14) * BCOLS;
    const t = list[i];
    if (!t || wx < 1830 || wy < 622) return;
    sfx.click();
    if (t.found) flyTo(t.x + t.w / 2, t.y + t.h / 2, 2.2);
    else flyTo(Math.round((t.x + t.w / 2) / 300) * 300, Math.round((t.y + t.h / 2) / 150) * 150, 1.0);
  },
  draw(c) {
    const list = memes.filter((m) => m.count);
    const cols = BCOLS;
    const sz = BSZ;
    const rows = Math.ceil(list.length / cols);
    R(c, 1826, 618, cols * sz + 6, rows * 14 + 8, '#1a1226');
    c.strokeStyle = '#ff5fa2'; c.lineWidth = 1.5; c.strokeRect(1826, 618, cols * sz + 6, rows * 14 + 8);
    list.forEach((m, i) => {
      const x = 1830 + (i % cols) * sz;
      const y = 622 + Math.floor(i / cols) * 14;
      R(c, x, y, sz - 2, 11.5, m.found ? '#3b2a5c' : '#0f0a18');
      if (m.found) em(c, m.icon, x + (sz - 2) / 2, y + 6, 8 + (T.now - m.t < 0.6 ? 5 : 0));
      else txt(c, '?', x + (sz - 2) / 2, y + 6, 6, '#3b2a5c', MONO);
    });
  },
});
add({
  id: 'rollsafe', icon: '🤔', x: 1840, y: 846, w: 90, h: 54,
  draw(c, _m, a) {
    // the finger on the temple and the knowing grin
    person(c, 1868, F, { s: 0.9, shirt: '#6f4e37', hair: '#111', skin: '#8d5524', brow: 'up', mouth: 'grin', ra: 2.2 });
    { const tp = a < 0.6 ? wob(40, 0.8) : 0; c.strokeStyle = '#6f4e37'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(1884.3, F - 43); c.lineTo(1877.5 + tp, F - 47.5); c.stroke(); c.lineCap = 'butt'; circ(c, 1876.8 + tp, F - 47.8, 1.7, '#8d5524'); }
    R(c, 1896, 866, 26, 30, '#2c2d38'); circ(c, 1909, 876, 5, S.qc ? '#9dff7a' : '#e63946'); txt(c, 'QC', 1909, 889, 6, '#fff', IMPACT);
    if (a < 5) bubble(c, S.qc ? "can't ship bad memes\nif QC rejects them" : "can't fail QC\nif there is no QC", 1880, 850, 6.5);
  },
  click() { S.qc = !S.qc; sfx.click(); tone(S.qc ? 600 : 300, 0.15, 'sine', 0.3); },
});
add({
  id: 'donotpress', icon: '🔴', x: 2076, y: 846, w: 50, h: 54,
  draw(c, _m, a) {
    R(c, 2090, 872, 22, 28, '#8d99ae'); R(c, 2084, 868, 34, 6, '#f2c230');
    for (let i = 0; i < 5; i++) R(c, 2084 + i * 8, 868, 4, 6, '#111');
    c.fillStyle = '#e63946'; c.beginPath(); c.ellipse(2101, 868 + (a < 0.2 ? 2 : 0), 12, a < 0.2 ? 4 : 7, 0, Math.PI, 0); c.fill();
    sign(c, 'DO NOT PRESS', 2101, 853, 5.5, '#111', '#f2c230');
  },
  click() { nudge('thisisfine', 0.3); nudge('y2k', 0.6); nudge('bsod', 0.8); nudge('gitfire', 0.5);
    G.panicUntil = T.now + 5; S.stopUntil = T.now + 5;
    for (let i = 0; i < 6; i++) tone(700, 0.35, 'sawtooth', 0.25, 400, i * 0.8);
    shake.a = 12;
  },
});
add({
  id: 'alarm', icon: '🚨', x: 600, y: 300, w: 3600, h: 1200, count: false, glow: true,
  draw(c) {
    if (T.now > G.panicUntil) return;
    c.globalAlpha = 0.12 + 0.12 * Math.sin(T.now * 12);
    R(c, 600, 300, 3600, 1200, '#f00');
    c.globalAlpha = 1;
    for (let x = 900; x < 4200; x += 600) em(c, '🚨', x, 330, 18, T.now * 6);
  },
});
add({
  id: 'lightswitch', icon: '💡', x: 2160, y: 744, w: 30, h: 44, count: false, glow: true,
  draw(c) {
    R(c, 2166, 750, 18, 28, '#f4f1ea'); R(c, 2171, lights.on ? 754 : 764, 8, 10, lights.on ? '#9dff7a' : '#555');
    if (!lights.on) { c.globalAlpha = 0.5 + wob(4, 0.3); circ(c, 2175, 746, 2, '#9dff7a'); c.globalAlpha = 1; }
  },
  click() { lights.on = !lights.on; sfx.click(); if (!lights.on) tone(200, 0.6, 'sine', 0.2, 60); },
});
add({
  id: 'allyourbase', icon: '🖥️', x: 2212, y: 660, w: 86, h: 70,
  draw(c, _m, a) {
    plat(c, 2200, CW, 190);
    R(c, 2216, 664, 78, 58, '#d9d4c7'); R(c, 2222, 670, 66, 42, '#0b1f0f'); R(c, 2240, 722, 30, 8, '#b8b2a2');
    const g = '#4dff6a';
    if (a < 7) {
      const s = 'ALL YOUR BASE\nARE BELONG\nTO US'.slice(0, Math.floor(a * 14));
      s.split('\n').forEach((l, i) => txt(c, l, 2226, 679 + i * 10, 7, g, MONO, 'left'));
    } else txt(c, '> ' + (Math.sin(T.now * 6) > 0 ? '_' : ''), 2226, 679, 7, g, MONO, 'left');
  },
  click() { for (let i = 0; i < 12; i++) tone(900 + (i % 3) * 200, 0.03, 'square', 0.12, undefined, i * 0.07); },
});
add({
  id: 'over9000', icon: '💥', x: 2300, y: 622, w: 90, h: 34,
  draw(c, m, a) {
    const base = [1337, 4242, 9001][S.speed] ?? 0;
    const v = base + Math.floor(Math.abs(Math.sin(T.now * 3)) * (S.speed === 2 ? 900 : 60));
    R(c, 2304, 626, 82, 26, '#111'); R(c, 2304, 626, 82, 2, '#555');
    txt(c, `PWR ${v}`, 2345, 640, 11, v > 9000 ? '#ff4d4d' : '#ffb347', MONO);
    if (v > 9000 && m.found) { line(c, 2310, 628, 2330, 646, '#fff', 1); line(c, 2330, 646, 2325, 652, '#fff', 1); line(c, 2330, 646, 2350, 640, '#fff', 1); }
    if (a < 3 && S.speed === 2) txt(c, "IT'S OVER 9000!!!", 2330, 608 - a * 4, 13, '#ffd23f', IMPACT, 'center', '#000');
    else if (a < 2) txt(c, 'under 9000…', 2345, 664, 6, '#c9c4d6', COMIC);
  },
  enabled: () => true,
  click(m) {
    if (S.speed === 2) { ev.over9000 = T.now; shake.a = 20; sfx.boom(); tone(200, 1, 'sawtooth', 0.3, 1600); } else { sfx.no(); m.hold = true; }
  },
});
add({
  id: 'bsod', icon: '💻', x: 2306, y: 668, w: 72, h: 62,
  draw(c, _m, a) {
    R(c, 2310, 672, 64, 46, '#222'); R(c, 2334, 718, 16, 10, '#333');
    if (a < 3) { R(c, 2314, 676, 56, 38, '#111'); R(c, 2322, 700, 40 * (a / 3), 4, '#9dff7a'); txt(c, 'rebooting', 2342, 690, 6, '#fff', MONO); } else {
      R(c, 2314, 676, 56, 38, '#0a5bd3'); txt(c, ':(', 2326, 690, 14, '#fff', 'sans-serif'); txt(c, 'MEME_OVERFLOW', 2342, 706, 5, '#fff', MONO);
    }
  },
  click() { tone(880, 0.1, 'sine', 0.2); seq([72, 67, 64, 60], 0.12, 'sine', 0.2, 3); },
});

// ---------- repost loop (2400-3600) ----------
add({
  id: 'repost', icon: '♻️', x: 2440, y: 740, w: 70, h: 100,
  draw(c, _m, a) {
    R(c, 2452, 800, 46, 40, '#2c2d38'); R(c, 2452, 800, 46, 3, '#f2c230');
    c.save(); c.translate(2475, 832); c.rotate(S.loop ? 0.6 : -0.6);
    R(c, -2, -48, 4, 48, '#c9c4d6'); circ(c, 0, -50, 7, S.loop ? '#9dff7a' : '#e63946');
    c.restore();
    em(c, '♻️', 2475, 760, 22, S.loop ? T.now * 1.5 : 0);
    if (a < 2.5) txt(c, S.loop ? 'REPOST' : 'ORIGINAL CONTENT ONLY', 2475, 734, 9, '#fff', IMPACT, 'center', '#000');
  },
  click() { S.loop = !S.loop; sfx.clunk(); },
});
add({
  id: 'stamper', icon: '🔨', x: 2970, y: 610, w: 60, h: 60, count: false, front: true,
  draw(c) {
    const t = T.now - ev.repost;
    const d = t < 0.1 ? t / 0.1 : t < 0.3 ? 1 - (t - 0.1) / 0.2 : 0;
    R(c, 2994, 610, 12, 22 + d * 22, '#8d99ae'); R(c, 2978, 632 + d * 22, 44, 14, '#1e88e5');
    txt(c, 'REPOST', 3000, 639.5 + d * 22, 8, '#fff', IMPACT);
    R(c, 3226, 624, 150, 26, '#f4f1ea'); R(c, 3226, 624, 150, 3, '#2a9d8f');
    txt(c, 'DAYS SINCE LAST REPOST', 3301, 634, 6.5, '#111', IMPACT); txt(c, '0', 3301, 643.5, 9, '#e63946', IMPACT);
  },
});
add({
  id: 'robots', icon: '🤖', x: 2880, y: 748, w: 240, h: 46,
  draw(c, _m, a) {
    const sh = a < 2 ? wob(30, 1.5) : 0;
    line(c, 2920, 719, 2920, 752, '#555', 2); line(c, 3080, 719, 3080, 752, '#555', 2);
    em(c, '🤖', 2920 + sh, 770, 26); em(c, '🤖', 3080 - sh, 770, 26);
    line(c, 2936, 772, 2974 + sh, 770, '#8d99ae', 3); line(c, 3064, 772, 3026 - sh, 770, '#8d99ae', 3);
    em(c, '👉', 2982 + sh, 770, 10); em(c, '👈', 3018 - sh, 770, 10);
    if (a < 2.5) { bubble(c, 'REPOST!', 2920, 756, 6.5, '#fff', '#111', IMPACT); if (a > 0.5) bubble(c, 'NO U', 3080, 756, 6.5, '#fff', '#111', IMPACT); }
  },
  click() { tone(300, 0.15, 'square', 0.25); tone(350, 0.15, 'square', 0.25, undefined, 0.5); },
});
add({
  id: 'dress', icon: '👗', x: 3280, y: 846, w: 44, h: 54,
  draw(c, m, a) {
    const alt = m.n % 2 === 1;
    const A = alt ? '#f4f1ea' : '#3a5fcd';
    const B = alt ? '#c9a227' : '#1b1b1f';
    R(c, 3300, 852, 3, 48, '#555');
    c.fillStyle = A; c.beginPath(); c.moveTo(3294, 856); c.lineTo(3310, 856); c.lineTo(3320, 894); c.lineTo(3284, 894); c.fill();
    R(c, 3294, 856, 16, 4, B); R(c, 3291, 868, 22, 3, B); R(c, 3288, 880, 28, 3, B); R(c, 3285, 891, 34, 3, B);
    if (a < 3) txt(c, alt ? 'WHITE & GOLD?' : 'BLUE & BLACK?', 3302, 846, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(500, 0.1, 'sine', 0.3); tone(505, 0.2, 'sine', 0.3, undefined, 0.1); },
});
add({
  id: 'yanny', icon: '🔊', x: 2680, y: 852, w: 44, h: 48,
  draw(c, m, a) {
    em(c, '🔊', 2702, 880, 22 + (a < 1 ? Math.sin(a * 40) * 2 : 0));
    if (a < 3) txt(c, m.n % 2 ? 'YANNY' : 'LAUREL', 2702, 850, 8, m.n % 2 ? '#ff5fa2' : '#7df9ff', IMPACT, 'center', '#000');
  },
  click(m) { if (m.n % 2) { tone(1200, 0.15, 'sine', 0.3, 1600); tone(1500, 0.2, 'sine', 0.3, 1300, 0.16); } else { tone(240, 0.2, 'sawtooth', 0.25, 200); tone(200, 0.25, 'sawtooth', 0.25, 160, 0.2); } },
});
add({
  id: 'copypasta', icon: '🍝', x: 3496, y: 852, w: 50, h: 48,
  draw(c, _m, a) {
    em(c, '🍝', 3520, 882, 22);
    if (a < 3) for (let i = 0; i < 5; i++) txt(c, 'copy 👏 pasta 👏', 3520 + i * 3, 846 - i * 8 - a * 4, 6, '#f4f1ea', COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 5; i++) tone(500, 0.05, 'square', 0.15, undefined, i * 0.08); },
});
add({
  id: 'karma', icon: '⬆️', x: 2580, y: 852, w: 80, h: 48,
  draw(c, _m, a) {
    R(c, 2584, 890, 72, 10, '#5a3d2b');
    const g = a < 4 ? ease(a / 1.5) : 0;
    for (let i = 0; i < 5; i++) { R(c, 2594 + i * 14, 880 - g * 12, 1.5, 10 + g * 12, '#58c46a'); em(c, '⬆️', 2595 + i * 14, 876 - g * 14 + wob(3, 1, i), 7 + g * 4); }
    if (a < 3) txt(c, '+1 +1 +1', 2620, 850, 7, '#ff7b00', IMPACT, 'center', '#000');
  },
  click() { seq([60, 64, 67, 72, 76], 0.06, 'square', 0.2); },
});

// ---------- JPEG compressor (3600-4200) ----------
add({
  id: 'jpeg', icon: '🧱', x: 3840, y: 716, w: 120, h: 140, front: true,
  draw(c, _m, a) {
    const t = T.now - ev.jpeg;
    const j = t < 0.4 ? rnd(-1.5, 1.5) : 0;
    // deliberately blocky
    for (let by = 0; by < 5; by++) for (let bx = 0; bx < 7; bx++) {
      if (by >= 3 && bx >= 1 && bx <= 5) continue; // the slot the belt runs through
      R(c, 3844 + bx * 16 + j, 760 + by * 18, 16, 18, ['#5d576b', '#6a637a', '#544e62', '#625b73'][(bx * 3 + by * 5) % 4] ?? '#555');
    }
    txt(c, 'JPEG', 3900 + j, 778, 20, '#fff', IMPACT, 'center', '#000');
    sign(c, ['JPEG OFF', 'MORE JPEG', 'MOAR JPEG!!'][S.jpeg] ?? '', 3900, 746, 9, '#111', ['#8d99ae', '#ffd23f', '#ff4d4d'][S.jpeg] ?? '#fff');
    for (let i = 0; i < 3; i++) circ(c, 3884 + i * 16, 798, 4, i <= S.jpeg ? ['#8d99ae', '#ffd23f', '#ff4d4d'][S.jpeg] ?? '#fff' : '#222');
    if (a < 2) txt(c, 'NEEDS MORE JPEG', 3900, 726 - a * 4, 9, '#fff', IMPACT, 'center', '#000');
  },
  click() { S.jpeg = (S.jpeg + 1) % 3; sfx.zap(); },
});
add({
  id: 'mathlady', icon: '🧮', x: 3640, y: 640, w: 130, h: 92,
  draw(c, _m, a) {
    plat(c, 3620, CW, 180);
    guy(c, 3700, CW, { s: 1.35, shirt: '#e9c46a', hair: '#e9d8a6', ra: 2.6, la: 0.4, long: true });
    const f = ['∑', 'π', '√x', 'x²', 'sin θ', '∫', 'a²+b²', '∞', 'Δ', 'e=mc²'];
    const n = a < 4 ? 10 : 4;
    for (let i = 0; i < n; i++) {
      const an = T.now * 0.6 + i * 1.9;
      c.globalAlpha = 0.55 + 0.3 * Math.sin(an * 2);
      txt(c, f[i] ?? '?', 3700 + Math.cos(an) * (40 + i * 3), 668 + Math.sin(an * 1.3) * 22, 8, '#fff', 'Georgia, serif');
    }
    c.globalAlpha = 1;
  },
  click() { seq([72, 74, 71, 76, 69, 77], 0.07, 'sine', 0.2); floatText(3700, 640, '???', { size: 12 }); },
});
void BY2; void speedMul; void burst; void line;
