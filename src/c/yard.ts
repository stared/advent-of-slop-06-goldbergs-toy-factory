// Outdoors: the left yard, the roof, the rocket pad and the graveyard.
import {
  COMIC, IMPACT, R, T, bubble, burst, circ, em, floatText, fx, guy, line, noise, pick, rnd, seq, sfx, shake, tone, txt,
} from './engine';
import { G, add, nudge } from './memes';
import { S, spawnPhase } from './line';
import { frame, person, stone, wob, ease } from './kit';

const GY = 1196;

// ---------- left yard ----------
add({
  id: 'monke', icon: '🐒', x: 14, y: 975, w: 110, h: 95,
  draw(c, _m, a) {
    R(c, 62, 1040, 14, 156, '#3d2a1c');
    R(c, 14, 992, 76, 56, '#1f4d3a'); R(c, 60, 980, 66, 60, '#1f4d3a'); R(c, 26, 1048, 84, 10, '#1f4d3a'); R(c, 38, 962, 64, 48, '#27604a'); R(c, 50, 954, 40, 10, '#27604a');
    R(c, 46, 954, 34, 10, '#e6eef8'); R(c, 52, 964, 22, 6, '#e6eef8'); R(c, 82, 974, 22, 8, '#e6eef8'); R(c, 86, 982, 14, 5, '#e6eef8');
    em(c, '🐒', 86, 1048 + (a < 1 ? -Math.abs(Math.sin(a * 12)) * 8 : 0), 22, wob(2, 0.2));
  },
  click() { seq([60, 60, 67, 67, 60], 0.09, 'triangle', 0.3); floatText(70, 960, 'RETURN TO MONKE', { size: 11, col: '#ffd23f' }); },
});
add({
  id: 'doge', icon: '🐕', x: 22, y: 1132, w: 100, h: 66,
  draw(c, _m, a) {
    R(c, 28, 1156, 52, 40, '#8a5a3a');
    c.fillStyle = '#b3432f';
    c.beginPath(); c.moveTo(22, 1158); c.lineTo(54, 1134); c.lineTo(86, 1158); c.fill();
    R(c, 22, 1156, 64, 3, '#e6eef8');
    R(c, 44, 1170, 20, 26, '#2a1a12');
    em(c, '🐕', 98, 1180 + (a < 0.7 ? -Math.abs(Math.sin(a * 12)) * 6 : 0), 30, 0, true);
  },
  click(m) {
    sfx.wow();
    if (m.n === 10) floatText(100, 1100, 'SO CLICK. VERY PERSIST. HERE IS COIN.', { size: 10, col: '#ffd23f', dur: 3 });
    if (m.n === 10) burst(98, 1170, '🪙', 16, 12, 90);
    const words = ['wow', 'such raw', 'very material', 'much factory', 'so toy', 'many meme', 'such assemble', 'amaze'];
    for (let i = 0; i < 4; i++) {
      floatText(rnd(40, 240), rnd(1060, 1130), pick(words), {
        col: pick(['#ff5fa2', '#7df9ff', '#ffd23f', '#9dff7a', '#ff9b54']), font: COMIC, size: 12, dur: 2, stroke: 'rgba(0,0,0,0.5)',
      });
    }
  },
});
add({
  id: 'hopper', icon: '📦', x: 140, y: 1070, w: 100, h: 70, count: false, front: true, always: true,
  draw(c) {
    // the start of the Goldberg chain: his head whips round, the cap flies off, lands on the candy cane seesaw,
    // which throws a snowball at the bell, which pops the crate open, and out comes one raw concept
    const ph = spawnPhase();
    R(c, 286, 1066, 46, 3, '#444'); R(c, 284, 1058, 4, 12, '#444');
    const tip = ph >= 0.62 ? Math.min(1, (ph - 0.62) / 0.04) : ph < 0.33 ? 1 : 0;
    c.save(); c.translate(286, 1058); c.rotate(-0.3 + tip * 0.6);
    for (let i = 0; i < 8; i++) R(c, -24 + i * 6, -2, 6, 4, i % 2 ? '#fff' : '#e63946');
    if (ph < 0.62 && ph >= 0.33) circ(c, -20, -6, 4.5, '#fff');
    if (tip > 0 && (ph >= 0.62 || ph < 0.33)) { R(c, 12, -7.5, 12, 5.5, '#ffd23f'); R(c, 8, -4, 8, 2, '#ffd23f'); }
    c.restore();
    if (ph >= 0.45 && ph < 0.62) { const k = (ph - 0.45) / 0.17; const cx = 450 + (304 - 450) * k; const cy = 906 + (1052 - 918) * k * k - Math.sin(k * 3.14) * 30; c.save(); c.translate(cx, cy); c.rotate(-k * 9); R(c, -8, -3, 16, 5.5, '#ffd23f'); R(c, -12, 0.5, 8, 2, '#ffd23f'); c.restore(); }
    const ring = ph >= 0.86 ? (ph - 0.86) / 0.14 : -1;
    if (ph >= 0.62 && ph < 0.86) { const k = (ph - 0.62) / 0.24; circ(c, 266 + (246 - 266) * k, 1052 + (1046 - 1052) * k - Math.sin(k * 3.14) * 46, 4.5, '#fff'); }
    R(c, 244, 1030, 3, 112, '#6b4a2e'); R(c, 232, 1030, 15, 3, '#6b4a2e');
    em(c, '🔔', 236, 1046, 17, ring >= 0 ? Math.sin(ring * 30) * 0.5 * (1 - ring) : 0);
    line(c, 232, 1056, 232, 1072, '#c9c4d6', 0.6);
    if (ring >= 0) { c.save(); c.translate(142, 1074); c.rotate(-Math.sin(ring * 3.14) * 0.5); R(c, 0, -4, 96, 4, '#e6eef8'); c.restore(); em(c, '💡', 190, 1070 - Math.sin(ring * 3.14) * 22, 13); }

    R(c, 146, 1076, 88, 66, '#b98a55'); R(c, 146, 1076, 88, 4, '#8a6238'); R(c, 188, 1076, 4, 66, '#8a6238');
    if (ring < 0) R(c, 142, 1072, 96, 4, '#e6eef8');
    txt(c, 'RAW', 190, 1096, 15, '#3d2a1c', IMPACT);
    txt(c, 'CONCEPTS', 190, 1114, 10.5, '#3d2a1c', IMPACT);
    em(c, '💡', 160, 1130, 9); em(c, '💭', 176, 1130, 9);
    em(c, '⬆️', 218, 1130, 8);
  },
});
add({
  id: 'banana', icon: '🍌', x: 250, y: 1166, w: 60, h: 32,
  draw(c, _m, a) {
    R(c, 254, 1191, 52, 4, '#f2c230');
    for (let x = 256; x < 306; x += 5) R(c, x, 1191, 1, 2, '#3d2a1c');
    em(c, '🍌', 280, 1180, 18, a < 0.5 ? Math.sin(a * 30) * 0.3 : 0.2);
  },
  click() { G.bananaUntil = T.now + 9; sfx.pop(); floatText(280, 1160, 'FOR SCALE', { size: 10, col: '#ffd23f' }); },
});
add({
  id: 'datboi', icon: '🐸', x: 380, y: 1150, w: 34, h: 48, always: true,
  draw(c, m, a) {
    const x = 440 + Math.sin(T.now * 0.45) * 110;
    const dir = Math.cos(T.now * 0.45) > 0;
    const jump = a < 0.8 ? -Math.sin((a / 0.8) * Math.PI) * 26 : 0;
    m.x = x - 17;
    c.strokeStyle = '#111'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, GY - 9 + jump, 8, 0, 7); c.stroke();
    for (let i = 0; i < 3; i++) {
      const an = x * 0.12 + (i * Math.PI) / 3;
      line(c, x - Math.cos(an) * 8, GY - 9 + jump - Math.sin(an) * 8, x + Math.cos(an) * 8, GY - 9 + jump + Math.sin(an) * 8, '#555', 1);
    }
    line(c, x, GY - 9 + jump, x, GY - 22 + jump, '#111', 2);
    em(c, '🐸', x, GY - 32 + jump, 22, a < 0.8 ? a * 8 : 0, !dir);
    if (a < 2) bubble(c, 'o shit waddup!', x, GY - 50 + jump, 7);
  },
  click() { tone(200, 0.25, 'square', 0.3, 800); },
});
add({
  id: 'distracted', icon: '👀', x: 306, y: 884, w: 268, h: 130,
  draw(c, _m, a) {
    R(c, 330, 1010, 6, 190, '#444'); R(c, 544, 1010, 6, 190, '#444');
    frame(c, 310, 888, 260, 122, '#9fc4e8', '#222');
    R(c, 310, 990, 260, 20, '#8d99ae');
    R(c, 310, 884, 260, 4, '#e6eef8');
    // the meme: he walks one way with her, his head is turned back at the one passing by; she sees it
    const ph = spawnPhase();
    const looking = !(ph > 0.33 && ph < 0.45);
    const hatless = ph >= 0.45 || ph < 0.33;
    txt(c, 'NEW MEME', 362, 895, 7, '#fff', IMPACT, 'center', '#000');
    txt(c, 'ME', 450, 895, 7, '#fff', IMPACT, 'center', '#000');
    txt(c, 'THE TOY I WAS BUILDING', 520, 895, 5.4, '#fff', IMPACT, 'center', '#000'); txt(c, '', 520, 903, 6.5, '#fff', IMPACT, 'center', '#000');

    person(c, 524, 1007, { s: 1.15, hs: 1.75, shirt: '#8ecae6', hair: '#3a2a1a', long: true, body: 1, head: looking ? -1 : 1, brow: looking ? 'angry' : 'flat', mouth: looking ? 'open' : 'flat', la: 1.2, ra: looking ? 0.9 : 0.12, walk: 0.6 });
    person(c, 450, 1007, { s: 1.15, hs: 1.75, shirt: '#3d5a80', pants: '#22303f', hair: '#2b2118', body: 1, head: looking ? -1 : 1, brow: looking ? 'up' : 'flat', mouth: looking ? 'o' : 'smile', ra: 1.1, la: 0.2, walk: 0.6, cap: hatless ? undefined : '#ffd23f' });
    if (looking) {
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.8; c.setLineDash([2, 3]);
      c.beginPath(); c.moveTo(430, 938); c.lineTo(388, 932); c.stroke(); c.setLineDash([]);
      em(c, '💘', 408, 926 + wob(4, 1.5), 9);
      txt(c, '!?', 556, 922, 11, '#e63946', IMPACT, 'center', '#000');
      if (a < 3) for (let i = 0; i < 3; i++) em(c, '💢', 548 + i * 6, 912 - ((a * 20 + i * 6) % 16), 6);
    }
    // she is nearest to us and walks on, facing us, unaware
    person(c, 362, 1009, { s: 1.3, hs: 1.75, shirt: '#e63946', hair: '#5a3825', long: true, dress: true, mouth: 'flat', walk: T.now * 3 });
  },
  click() { tone(500, 0.2, 'sine', 0.3, 900); },
});
add({
  id: 'rainbow', icon: '🌈', x: 140, y: 590, w: 320, h: 110,
  draw(c, _m, a) {
    const dbl = a < 9;
    const cols = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
    const arc = (r: number, al: number, rev: boolean) => {
      c.globalAlpha = al; c.lineWidth = 5;
      cols.forEach((col, i) => {
        c.strokeStyle = cols[rev ? 5 - i : i] ?? col;
        c.beginPath(); c.arc(300, 780, r - i * 5, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      });
      c.globalAlpha = 1;
    };
    arc(170, dbl ? 0.8 : 0.3, false);
    if (dbl) arc(215, 0.55 * ease(a), true);
  },
  click() { seq([60, 64, 67, 72, 76, 79], 0.1, 'sine', 0.3); floatText(300, 560, 'DOUBLE RAINBOW', { size: 14, col: '#fff' }); floatText(300, 720, 'WHAT DOES IT MEAN??', { size: 11, col: '#ffca3a', dur: 2.5 }); },
});
add({
  id: 'longcat', icon: '🐈', x: 556, y: 330, w: 36, h: 870, always: true,
  draw(c, m) {
    const ext = Math.min(m.n * 70, 280);
    const cur = (m as unknown as { e?: number }).e ?? 0;
    const e = cur + (ext - cur) * Math.min(1, T.dt * 4);
    (m as unknown as { e?: number }).e = e;
    const top = 360 - e;
    m.y = top - 24; m.h = 1200 - m.y;
    R(c, 566, top, 18, GY - top - 6, '#f4f1ea');
    R(c, 566, top, 3, GY - top - 6, '#d9d4c7');
    R(c, 562, GY - 10, 10, 8, '#f4f1ea'); R(c, 578, GY - 10, 10, 8, '#f4f1ea');
    R(c, 562, top + 30, 6, 14, '#f4f1ea'); R(c, 582, top + 30, 6, 14, '#f4f1ea');
    for (let y = top + 70; y < GY - 30; y += 46) R(c, 569, y, 12, 3, '#e3ded2');
    em(c, '🐱', 575, top - 6, 24, wob(1.5, 0.08));
  },
  click(m) { tone(200 + m.n * 60, 0.5, 'sine', 0.3, 500 + m.n * 80); floatText(575, m.y - 10, 'L' + 'O'.repeat(Math.min(12, 2 + m.n * 2)) + 'NG', { size: 12 }); },
});

// ---------- roof ----------
add({
  id: 'smoke', icon: '💨', x: 950, y: 60, w: 2600, h: 160, count: false,
  draw(c) {
    for (const cx of [1022, 1472, 3422]) {
      for (let i = 0; i < 6; i++) {
        const k = ((T.now * 0.25 + i / 6 + cx) % 1);
        c.globalAlpha = (1 - k) * 0.35;
        circ(c, cx + Math.sin(k * 5 + i) * 14 + k * 30, 200 - k * 130, 8 + k * 22, cx === 1472 && T.now < G.greenUntil ? '#9dff7a' : '#c9c4d6');
      }
    }
    c.globalAlpha = 1;
  },
});
add({
  id: 'grass', icon: '🌱', x: 680, y: 238, w: 130, h: 52,
  draw(c, _m, a) {
    R(c, 690, 280, 110, 8, '#3a8f4a');
    for (let x = 692; x < 800; x += 5) R(c, x, 274 + ((x * 7) % 4), 2, 8, '#58c46a');
    R(c, 782, 250, 2, 30, '#6b4a2e'); R(c, 752, 244, 54, 16, '#e9dcc0');
    txt(c, 'TOUCH GRASS', 779, 252.5, 7, '#3d2a1c', IMPACT);
    if (a < 1.6) em(c, '🖐️', 730, 262 + Math.abs(Math.sin(a * 4)) * 8 - 8, 20);
  },
  click() { sfx.pop(); floatText(730, 240, '+1 OUTSIDE', { size: 9, col: '#9dff7a' }); },
});
add({
  id: 'goat', icon: '🐐', x: 990, y: 160, w: 66, h: 50,
  draw(c, _m, a) {
    em(c, '🐐', 1022, 186 + (a < 0.8 ? rnd(-2, 2) : 0), 30);
    if (a < 0.8) txt(c, 'A'.repeat(3 + Math.floor(a * 14)), 1070 + a * 30, 170, 12, '#fff', IMPACT, 'left', '#000');
  },
  click() { sfx.scream(); shake.a = 6; nudge('dramatic', 0.3); nudge('orly', 0.5); },
});
add({
  id: 'spinner', icon: '🌀', x: 1218, y: 236, w: 64, h: 58,
  draw(c, m, a) {
    const st = m as unknown as { ang?: number };
    const sp = 1 + (a < 6 ? (6 - a) * 8 : 0);
    st.ang = (st.ang ?? 0) + sp * T.dt;
    R(c, 1246, 268, 8, 22, '#444');
    c.save(); c.translate(1250, 262); c.rotate(st.ang);
    for (let i = 0; i < 3; i++) {
      c.rotate((Math.PI * 2) / 3);
      R(c, -5, -20, 10, 20, '#e63946'); circ(c, 0, -20, 9, '#e63946'); circ(c, 0, -20, 5, '#c9c4d6');
    }
    circ(c, 0, 0, 7, '#c9c4d6');
    c.restore();
  },
  click() { tone(200, 1.2, 'sawtooth', 0.12, 1800); },
});
add({
  id: 'orly', icon: '🦉', x: 1722, y: 132, w: 44, h: 40,
  draw(c, m, a) {
    em(c, '🦉', 1744, 154, 26, a < 0.4 ? Math.sin(a * 30) * 0.2 : 0);
    if (a < 2.2) bubble(c, ['O RLY?', 'YA RLY', 'NO WAI!!'][(m.n - 1) % 3] ?? '', 1744, 138, 8, '#fff', '#111', IMPACT);
  },
  click(m) { tone([400, 300, 600][(m.n - 1) % 3] ?? 400, 0.2, 'sine', 0.4, 500); },
});
add({
  id: 'goose', icon: '🦢', x: 3200, y: 256, w: 40, h: 36, always: true,
  draw(c, m, a) {
    const run = a < 3;
    const st = m as unknown as { px?: number };
    const sp = run ? 3.2 : 0.4;
    st.px = (st.px ?? 0) + sp * T.dt;
    const x = 3260 + Math.sin(st.px) * 150;
    const dir = Math.cos(st.px) > 0;
    m.x = x - 20;
    em(c, '🦢', x, 272 + Math.abs(Math.sin(st.px * 9)) * -3, 28, 0, dir);
    if (run) { em(c, '🔑', x + (dir ? 14 : -14), 266, 10); txt(c, 'HONK', x, 244, 10, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { sfx.honk(); setTimeout(sfx.honk, 260); },
});
add({
  id: 'moai', icon: '🗿', x: 3870, y: 230, w: 60, h: 62,
  draw(c, _m, a) {
    const p = a < 0.5 ? 1 + (0.5 - a) * 0.8 : 1;
    em(c, '🗿', 3900, 262, 44 * p);
  },
  click() { sfx.boom(); shake.a = 22; nudge('badluck', 0.2); nudge('hanginthere', 0.3); nudge('goat', 0.4); },
});

// ---------- rocket to the moon ----------
const RX = 4400;
add({
  id: 'moon', icon: '🚀', x: RX - 40, y: 520, w: 80, h: 670, always: true,
  draw(c, m) {
    const t = T.now - S.rocketT;
    if (S.rocket >= 5 && t > 14) m.click?.(m, 0, 0);
    let off = 0;
    let flame = false;
    if (t < 7) { off = -t * t * 55; flame = true; } else if (t < 11) { off = -1500; } else if (t < 14) { off = -Math.pow((14 - t) / 3, 2) * 1300; flame = true; }
    if (t > 3.2 && t < 7.5) { em(c, '🌝', 4700, 150, 80); em(c, '🚀', 4700 + (t - 3.2) * 6, 120, 14, -0.6); }
    c.save(); c.translate(RX, 1184 + off);
    if (flame) {
      for (let i = 0; i < 5; i++) { c.globalAlpha = 0.7; circ(c, rnd(-14, 14), rnd(6, 50), rnd(8, 18), pick(['#ffd23f', '#ff7b00', '#fff'])); }
      c.globalAlpha = 1;
    }
    c.fillStyle = '#e63946';
    c.beginPath(); c.moveTo(-34, 0); c.lineTo(-58, 0); c.lineTo(-34, -90); c.fill();
    c.beginPath(); c.moveTo(34, 0); c.lineTo(58, 0); c.lineTo(34, -90); c.fill();
    R(c, -34, -560, 68, 560, '#e9eef5'); R(c, -34, -560, 10, 560, '#c4ccd8');
    c.fillStyle = '#e63946';
    c.beginPath(); c.moveTo(-34, -560); c.quadraticCurveTo(0, -720, 34, -560); c.fill();
    R(c, -34, -300, 68, 8, '#e63946'); R(c, -34, -120, 68, 8, '#e63946');
    circ(c, 0, -500, 16, '#2a3a5c'); circ(c, 0, -500, 12, '#7df9ff');
    em(c, '🦍', 0, -499, 15);
    R(c, -34, -648 + 4, 0, 0, '#000');
    // hatch and cargo lights
    R(c, -38, -664 + 20, 8, 44, '#555a66');
    for (let i = 0; i < 5; i++) circ(c, -22 + i * 11, -330, 3.5, i < S.rocket ? '#9dff7a' : '#39404f');
    txt(c, 'MOON', 0, -230, 15, '#2a3a5c', IMPACT);
    txt(c, 'OR', 0, -212, 11, '#2a3a5c', IMPACT);
    txt(c, 'BUST', 0, -194, 15, '#2a3a5c', IMPACT);
    c.restore();
  },
  click() {
    if (T.now - S.rocketT < 14) return;
    S.rocketT = T.now; S.rocket = 0;
    noise(3.5, 0.5, 400); tone(60, 3, 'sawtooth', 0.3, 200);
    shake.a = 16;
    floatText(RX, 480, 'TO THE MOON', { size: 20, col: '#ffd23f', dur: 3, vy: 60 });
  },
});
add({
  id: 'diamond', icon: '💎', x: RX - 30, y: 1096, w: 60, h: 46,
  draw(c, _m, a) {
    const t = T.now - S.rocketT;
    if (t < 14) return;
    em(c, '💎', RX - 9, 1118, 14, 0, false, 1); em(c, '🙌', RX + 9, 1118, 14);
    if (a < 2.5) { txt(c, 'HODL', RX, 1086 - a * 6, 14, '#7df9ff', IMPACT, 'center', '#000'); }
  },
  click() { seq([72, 76, 79, 84], 0.08, 'square', 0.25); burst(RX, 1110, ['💎', '🙌'], 10, 12, 70); },
});

// ---------- graveyard ----------
add({
  id: 'f', icon: '🪦', x: 4578, y: 1146, w: 40, h: 52,
  draw(c, _m, a) {
    R(c, 4584, 1176, 28, 20, '#6c7086');
    const d = a < 0.15 ? 3 : 0;
    R(c, 4588, 1160 + d, 20, 16 - d, '#e9eef5'); R(c, 4588, 1174, 20, 3, '#aab');
    txt(c, 'F', 4598, 1168 + d, 12, '#111', IMPACT);
  },
  click() {
    S.respects++;
    tone(174, 0.5, 'triangle', 0.4); tone(130, 0.7, 'triangle', 0.3, undefined, 0.1);
    floatText(4598, 1140, 'F', { size: 20, dur: 2, vy: 70 });
    floatText(4598, 1128, `${S.respects} RESPECT${S.respects > 1 ? 'S' : ''} PAID`, { size: 7, col: '#c9c4d6', dur: 2, vy: 40 });
  },
});
add({
  id: 'harambe', icon: '🦍', x: 4628, y: 1140, w: 44, h: 58,
  draw(c, _m, a) {
    stone(c, 4650, GY, 34, 46);
    em(c, '🦍', 4650, 1170, 18);
    R(c, 4672, 1186, 3, 10, '#f4f1ea');
    circ(c, 4673.5, 1183 + wob(9, 0.6), a < 2 ? 5 : 2.5, '#ffca3a');
  },
  click() { sfx.sad(); floatText(4650, 1136, 'NEVER FORGET', { size: 9, col: '#c9c4d6', dur: 2.5 }); },
});
add({
  id: 'vine', icon: '🌿', x: 4692, y: 1148, w: 40, h: 50,
  draw(c, _m, a) {
    stone(c, 4712, GY, 30, 40);
    txt(c, 'RIP', 4712, 1166, 7, '#3a3d4d', IMPACT); em(c, '🌿', 4712, 1180, 12);
    if (a < 6) txt(c, `${Math.max(0, 6 - Math.floor(a))}`, 4712, 1142, 11, '#9dff7a', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 6; i++) tone(880, 0.05, 'square', 0.15, undefined, i); floatText(4712, 1126, '6 SECONDS OF SILENCE', { size: 8, dur: 6, vy: 8 }); },
});
add({
  id: 'ie', icon: '🐌', x: 4742, y: 1148, w: 40, h: 50,
  draw(c, _m, a) {
    stone(c, 4762, GY, 30, 40);
    txt(c, 'e', 4762, 1168, 20, '#1e88e5', 'Georgia, serif');
    c.strokeStyle = '#ffca3a'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(4762, 1170, 12, 4, -0.5, 0, 7); c.stroke();
    if (a > 4 && a < 8) bubble(c, 'sorry, was still loading…', 4762, 1148, 7);
    else if (a < 4) em(c, '⏳', 4762, 1140, 10, a * 3);
  },
  click() { setTimeout(() => sfx.ding(), 4000); },
});
add({
  id: 'graves', icon: '🪦', x: 4790, y: 1160, w: 80, h: 40, count: false,
  draw(c) {
    S.graves.slice(-2).forEach((g, i) => {
      stone(c, 4834 + i * 22, GY, 19, 26);
      em(c, g, 4834 + i * 22, 1182, 10);
    });
  },
});
add({
  id: 'waiting', icon: '💀', x: 4868, y: 1136, w: 64, h: 62,
  draw(c, _m, a) {
    R(c, 4872, 1178, 58, 4, '#6b4a2e'); R(c, 4876, 1182, 3, 14, '#6b4a2e'); R(c, 4924, 1182, 3, 14, '#6b4a2e');
    // a skeleton slumped on a bench, hands on the seat: it has waited a long time
    R(c, 4872, 1160, 58, 3, '#6b4a2e'); R(c, 4872, 1168, 58, 3, '#6b4a2e');
    person(c, 4898, 1198, { s: 0.78, sit: true, body: 1, shirt: '#3a3b48', pants: '#e9e4d4', skin: '#e9e4d4', bald: true, mouth: 'grin', la: a < 1 ? 2.4 : 0.5, ra: 0.5, lean: -0.06 });
    for (let i = 0; i < 4; i++) R(c, 4893.5, 1198 - 41 * 0.78 + i * 3.6, 9, 1.6, '#e9e4d4');
    R(c, 4893.6, 1198 - 54.6 * 0.78, 3.6, 3.8, '#12101c'); R(c, 4899, 1198 - 54.6 * 0.78, 3.6, 3.8, '#12101c'); R(c, 4897.2, 1198 - 50 * 0.78, 1.6, 1.8, '#12101c');
    if (a < 3.5) bubble(c, 'OP will surely deliver', 4900, 1140, 7);
  },
  click() { seq([72, 71, 70, 69], 0.1, 'triangle', 0.2); },
});
fx(0, () => undefined);
