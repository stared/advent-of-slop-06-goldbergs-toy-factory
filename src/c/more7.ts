// A seventh helping.
import { COMIC, IMPACT, MONO, R, T, bubble, circ, em, guy, line, noise, seq, sfx, tone, txt } from './engine';
import { add } from './memes';
import { frame, plat, wob, ease, person } from './kit';

add({
  id: 'skatefail', icon: '🛹', x: 3490, y: 1250, w: 100, h: 64,
  draw(c, m, a) {
    plat(c, 3490, 1310, 100);
    const k = m.n > 0 && a < 2.5 ? Math.min(1, a / 0.7) : 0;
    const fell = k >= 1;
    em(c, '🛹', 3512 + k * 60, 1304, 14, fell ? a * 6 : 0);
    c.save(); c.translate(3512 + k * 40, 1300); c.rotate(fell ? 1.5 : k * 0.4); guy(c, 0, 0, { s: 1, shirt: '#e76f51', la: 2, ra: 2 }); c.restore();
    if (fell && a < 4) { txt(c, 'EPIC FAIL', 3540, 1252, 8, '#e63946', IMPACT, 'center', '#000'); em(c, '💫', 3560, 1284, 10, a * 4); }
  },
  click() { tone(500, 0.5, 'sawtooth', 0.15, 300); noise(0.2, 0.5, 500, 0.7); },
});
add({
  id: 'itsupport', icon: '☎️', x: 3630, y: 1236, w: 110, h: 78,
  draw(c, m, a) {
    plat(c, 3630, 1310, 110);
    R(c, 3690, 1292, 40, 4, '#6b4a2e'); em(c, '🖥️', 3712, 1280, 18); em(c, '☎️', 3694, 1286, 9);
    guy(c, 3662, 1310, { s: 1.15, shirt: '#457b9d', hair: '#111', ra: 2.4 });
    if (m.n > 0 && a < 5) bubble(c, a < 2.5 ? 'hello, IT. have you tried\nturning it off and on again?' : 'is it plugged in?', 3676, 1240, 5.5);
  },
  click() { tone(480, 0.3, 'sine', 0.2); tone(620, 0.3, 'sine', 0.2); tone(480, 0.3, 'sine', 0.2, undefined, 0.5); tone(620, 0.3, 'sine', 0.2, undefined, 0.5); },
});
add({
  id: 'mindblown', icon: '🤯', x: 3780, y: 1232, w: 70, h: 78,
  draw(c, m, a) {
    frame(c, 3784, 1236, 62, 62, '#1d3557', '#c9a66b');
    const k = m.n > 0 && a < 2 ? a / 2 : 0;
    em(c, k > 0.3 || m.n === 0 ? '🤯' : '🤔', 3815, 1268, 30 + k * 10);
    if (k > 0.3) for (let i = 0; i < 8; i++) circ(c, 3815 + Math.cos(i * 0.8) * k * 34, 1256 + Math.sin(i * 0.8) * k * 24, 2, `hsl(${i * 45},90%,65%)`);
    txt(c, m.n > 0 && a < 4 ? 'the toys were memes all along' : 'MIND = BLOWN', 3815, 1304, 4.8, '#c9c4d6', COMIC);
  },
  click() { sfx.boom(); },
});
add({
  id: 'ragequit', icon: '⌨️', x: 3890, y: 1240, w: 100, h: 74,
  draw(c, m, a) {
    plat(c, 3890, 1310, 100);
    const on = m.n > 0 && a < 3;
    R(c, 3940, 1292, 44, 4, '#6b4a2e'); em(c, '🖥️', 3966, 1280, 18);
    guy(c, 3920, 1310, { s: 1.15, shirt: '#9d0208', face: on ? '🤬' : undefined, la: on ? 2.4 + Math.sin(a * 30) * 0.6 : 0.4, ra: on ? 2.4 - Math.sin(a * 30) * 0.6 : 0.4 });
    em(c, '⌨️', on ? 3944 + Math.sin(a * 30) * 3 : 3950, on ? 1272 + Math.abs(Math.sin(a * 30)) * 14 : 1288, 12, on ? a * 9 : 0);
    if (on) txt(c, 'RAGE QUIT', 3940, 1242, 8, '#e63946', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 10; i++) noise(0.05, 0.4, 900 + (i % 3) * 400, i * 0.1); },
});
add({
  id: 'onmute', icon: '🔇', x: 4040, y: 1232, w: 104, h: 80,
  draw(c, m, a) {
    R(c, 4044, 1236, 96, 66, '#111'); 
    const f = ['👩‍💼', '🧔', '👨‍🦲', '🐈'];
    for (let i = 0; i < 4; i++) {
      const x = 4047 + (i % 2) * 47; const y = 1239 + Math.floor(i / 2) * 31;
      R(c, x, y, 44, 28, i === 1 && m.n > 0 && a < 5 ? '#2b4a2b' : '#2b2d42'); em(c, f[i] ?? '', x + 22, y + 14 + (i === 1 && m.n > 0 && a < 5 ? wob(20, 1) : 0), 16);
      if (i === 1) em(c, '🔇', x + 38, y + 22, 7);
    }
    txt(c, m.n > 0 && a < 5 ? "YOU'RE ON MUTE" : 'weekly sync', 4092, 1308, 5.5, m.n > 0 && a < 5 ? '#ffd23f' : '#8d99ae', m.n > 0 && a < 5 ? IMPACT : MONO);
  },
  click() { tone(700, 0.1, 'sine', 0.2); tone(500, 0.15, 'sine', 0.2, undefined, 0.12); },
});
add({
  id: 'aesthetic', icon: '🌴', x: 2990, y: 1230, w: 110, h: 84,
  draw(c, m, a) {
    const g = c.createLinearGradient(0, 1234, 0, 1304); g.addColorStop(0, '#ff71ce'); g.addColorStop(1, '#01cdfe');
    c.fillStyle = g; c.fillRect(2994, 1234, 102, 70);
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.6;
    for (let i = 0; i <= 6; i++) { line(c, 2994 + i * 17, 1304, 3045 + (i - 3) * 6, 1276, 'rgba(255,255,255,0.5)', 0.6); }
    for (let i = 0; i < 4; i++) R(c, 2994, 1280 + i * i * 2.6, 102, 0.6, 'rgba(255,255,255,0.5)');
    circ(c, 3045, 1262, 14, '#fffb96');
    c.save(); c.filter = 'grayscale(1) brightness(1.5)'; em(c, '🗿', 3022, 1284, 22); c.restore(); em(c, '🌴', 3078, 1282, 22); em(c, '🐬', 3064 + wob(1.5, 4), 1250 + wob(2, 3), 10);
    txt(c, m.n > 0 && a < 5 ? 'Ｍ Ｅ Ｍ Ｅ Ｓ'.slice(0, Math.floor(a * 5) + 1) : 'A E S T H E T I C', 3045, 1242, 6, '#fff', MONO);
  },
  click() { seq([64, 67, 71, 74, 71, 67], 0.35, 'sine', 0.2); },
});
add({
  id: 'disastergirl', icon: '😏', x: 2330, y: 1150, w: 66, h: 50,
  draw(c, m, a) {
    // a house burns behind her; she looks back at us over her shoulder with a small, knowing smile
    R(c, 2366, 1172, 28, 28, '#8d99ae'); R(c, 2362, 1166, 36, 7, '#5c3a3a'); R(c, 2372, 1180, 6, 7, '#ffd23f'); R(c, 2384, 1180, 6, 7, '#ffd23f');
    for (let i = 0; i < 3; i++) em(c, '🔥', 2370 + i * 10, 1166 - (i % 2) * 4 + wob(9, 1.5, i), 12 + i * 2);
    person(c, 2348, 1200, { s: 0.72, hs: 1.45, shirt: '#b5838d', hair: '#3a2a1e', long: true, dress: true, body: -1, head: 0, brow: 'angry', mouth: 'smile' });
    if (m.n > 0 && a < 4) txt(c, 'worth it', 2360, 1152, 6, '#fff', COMIC, 'center', '#000');
  },
  click() { noise(0.6, 0.3, 700); tone(300, 0.2, 'sine', 0.2, 500, 0.3); },
});
add({
  id: 'tpose', icon: '🧍', x: 3522, y: 1150, w: 90, h: 50,
  draw(c, m, a) {
    const on = m.n > 0 && a < 4;
    guy(c, 3566, 1200, { s: 1.0, shirt: '#8d99ae', la: 1.57, ra: 1.57 });
    if (on) { c.strokeStyle = `rgba(255,255,255,${0.5 - (a % 1) * 0.5})`; c.lineWidth = 1; c.beginPath(); c.arc(3566, 1176, 14 + (a % 1) * 30, 0, 7); c.stroke(); txt(c, 'ASSERTING DOMINANCE', 3566, 1150, 5.5, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { tone(110, 1, 'sawtooth', 0.2); tone(165, 1, 'sawtooth', 0.15); },
});
add({
  id: 'chonk', icon: '🐈', x: 640, y: 1150, w: 120, h: 50,
  draw(c, m, a) {
    const lv = Math.min(4, m.n);
    const names = ['a fine boi', 'he chomnk', 'a heckin chonker', 'HEFTY CHONK', 'OH LAWD HE COMIN'];
    c.save(); c.translate(700, 1186); c.scale(1 + lv * 0.28, 1 + lv * 0.06); em(c, '🐈', 0, a < 0.3 ? -3 : 0, 26); c.restore();
    txt(c, names[lv] ?? '', 700, 1156, 5 + lv * 0.6, '#fff', IMPACT, 'center', '#000');
  },
  click(m) { tone(260 - Math.min(4, m.n) * 35, 0.3, 'sawtooth', 0.25, 120); },
});
add({
  id: 'crates', icon: '🧱', x: 680, y: 850, w: 120, h: 50,
  draw(c, m, a) {
    const k = m.n > 0 && a < 3 ? Math.min(1, a / 1.6) : 0;
    const fall = k >= 1 && a < 3;
    for (let r = 0; r < 3; r++) for (let i = 0; i <= 2 * (2 - r); i++) {
      const x = 696 + r * 14 + i * 14; const y = 888 - r * 12;
      R(c, x + (fall ? Math.sin(i * 5 + r) * 10 : 0), y + (fall ? r * 6 : 0), 13, 11, '#3a86ff'); R(c, x + 2 + (fall ? Math.sin(i * 5 + r) * 10 : 0), y + 3 + (fall ? r * 6 : 0), 9, 2, '#1d4ed8');
    }
    const px = 702 + k * 28; const py = 888 - Math.min(2, Math.floor(k * 3)) * 12;
    c.save(); c.translate(fall ? 770 : px, fall ? 896 : py); c.rotate(fall ? 1.5 : 0); guy(c, 0, 0, { s: 0.7, shirt: '#f4a261', la: 1.57, ra: 1.57 }); c.restore();
    if (m.n > 0 && a < 4) txt(c, fall ? 'gravity: 1  him: 0' : 'crate challenge', 740, 850, 5.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 3; i++) tone(300 + i * 100, 0.1, 'square', 0.15, undefined, i * 0.5); noise(0.4, 0.5, 400, 1.6); },
});
add({
  id: 'coffee', icon: '☕', x: 1530, y: 852, w: 110, h: 48,
  draw(c, m, a) {
    R(c, 1590, 868, 22, 32, '#3a3b48'); R(c, 1594, 872, 14, 8, '#111'); circ(c, 1601, 888, 2, a < 2 && m.n > 0 ? '#9dff7a' : '#e63946');
    const had = m.n > 0 && a > 2 && a < 9;
    guy(c, 1560, 900, { s: 0.95, shirt: '#6c757d', face: had ? '😊' : '😠', ra: had ? 1.8 : 0.3 });
    em(c, '☕', had ? 1574 : 1601, had ? 872 : 896, 8);
    if (m.n > 0 && a < 5) bubble(c, had ? 'ok. now you may talk.' : "don't talk to me until\nI've had my coffee", 1566, 852, 5);
    else if (m.n === 0) txt(c, 'zzz', 1568, 860 + wob(2, 2), 5, '#c9c4d6', COMIC);
  },
  click() { noise(1.8, 0.25, 500); tone(880, 0.1, 'sine', 0.2, undefined, 2); },
});
add({
  id: 'cables', icon: '🔌', x: 2370, y: 852, w: 120, h: 48,
  draw(c, m, a) {
    R(c, 2376, 858, 30, 40, '#2c2d38'); for (let i = 0; i < 6; i++) circ(c, 2382 + (i % 2) * 10, 866 + Math.floor(i / 2) * 11, 1.5, Math.sin(T.now * 6 + i) > 0 ? '#9dff7a' : '#e63946');
    const cols = ['#e63946', '#ffd23f', '#3a86ff', '#9dff7a', '#ff5fa2', '#fff'];
    c.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = cols[i] ?? '#fff'; c.beginPath(); c.moveTo(2406, 864 + i * 6);
      const j = m.n > 0 && a < 1 ? Math.sin(a * 40 + i) * 3 : 0;
      c.bezierCurveTo(2430, 850 + ((i * 37) % 50) + j, 2440 + ((i * 17) % 30), 900 - ((i * 23) % 44) - j, 2480, 866 + ((i * 11) % 30));
      c.stroke();
    }
    R(c, 2476, 860, 10, 40, '#2c2d38');
    R(c, 2424, 884, 44, 13, '#ffd23f'); txt(c, m.n > 0 && a < 4 ? 'WHY DID YOU TOUCH IT' : 'IT WORKS. DO NOT TOUCH.', 2446, 890.5, 3.6, '#111', IMPACT);
  },
  click() { sfx.zap(); },
});
add({
  id: 'leftshark', icon: '🦈', x: 2870, y: 852, w: 120, h: 48,
  draw(c, _m, a) {
    const on = a < 6;
    em(c, '🦈', 2900, 880 + (on ? Math.sin(a * 7 + 1.3) * 5 : 0), 26, on ? Math.sin(a * 3.1) * 0.5 : -1.2, true);
    em(c, '🦈', 2960, 880 + (on ? Math.abs(Math.sin(a * 8)) * -5 : 0), 26, on ? Math.sin(a * 8) * 0.15 - 1.2 : -1.2);
    if (on) { txt(c, 'LEFT SHARK', 2900, 854, 6, '#fff', IMPACT, 'center', '#000'); txt(c, '(doing his best)', 2900, 862, 4, '#c9c4d6', COMIC, 'center', '#000'); }
  },
  click() { seq([60, 62, 64, 67, 64, 62, 60, 67], 0.16, 'square', 0.15); },
});
add({
  id: 'chesspigeon', icon: '♟️', x: 1440, y: 552, w: 120, h: 48,
  draw(c, m, a) {
    R(c, 1476, 584, 44, 4, '#6b4a2e'); R(c, 1480, 588, 3, 12, '#6b4a2e'); R(c, 1513, 588, 3, 12, '#6b4a2e');
    const on = m.n > 0 && a < 4;
    for (let i = 0; i < 4; i++) em(c, i % 2 ? '♟️' : '♙', 1482 + i * 10 + (on ? i * 3 : 0), on ? 588 + i * 3 : 578, 9, on ? 1.5 : 0);
    guy(c, 1456, 600, { s: 0.9, shirt: '#264653', face: on ? '😩' : '🤔' });
    em(c, '🕊️', 1536, on ? 572 + wob(12, 2) : 578, 18, 0, true);
    if (on) txt(c, 'knocks over the pieces. struts like it won.', 1500, 554, 4.6, '#fff', COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 4; i++) noise(0.05, 0.3, 2000, i * 0.09); tone(700, 0.1, 'sine', 0.2, 900, 0.5); },
});
add({
  id: 'expectation', icon: '🍔', x: 2286, y: 552, w: 120, h: 48,
  draw(c, m, a) {
    frame(c, 2290, 556, 52, 36, '#fff3b0', '#222'); frame(c, 2350, 556, 52, 36, '#adb5bd', '#222');
    em(c, '🍔', 2316, 572, 24); c.save(); c.translate(2376, 578); c.scale(1.3, 0.45); c.filter = 'saturate(0.4)'; em(c, '🍔', 0, 0, 22); c.restore();
    txt(c, 'EXPECTATION', 2316, 596, 4.5, '#fff', IMPACT, 'center', '#000'); txt(c, 'REALITY', 2376, 596, 4.5, '#fff', IMPACT, 'center', '#000');
    if (m.n > 0 && a < 0.3) R(c, 2350, 556, 52, 36, 'rgba(255,255,255,0.5)');
  },
  click() { sfx.sad(); },
});
add({
  id: 'parkour', icon: '🤸', x: 4106, y: 226, w: 90, h: 68,
  draw(c, m, a) {
    const k = m.n > 0 && a < 1.4 ? a / 1.4 : 0;
    R(c, 4150, 280, 30, 12, '#b08968');
    c.save(); c.translate(4124 + k * 50, 292 - Math.sin(k * Math.PI) * 34); c.rotate(k * 6.28); guy(c, 0, k > 0 ? 14 : 0, { s: 1.05, shirt: '#2a9d8f', la: k > 0 ? 2.6 : 0, ra: k > 0 ? 2.6 : 0.4 }); c.restore();
    if (m.n > 0 && a < 3) txt(c, 'PARKOUR!', 4150, 228, 8, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(300, 0.7, 'sine', 0.2, 900); tone(200, 0.1, 'square', 0.3, 100, 1.3); },
});
void ease;

// The break room radio: factory muzak, off until someone turns it on.
const radio = { on: false, bar: 0, timer: 0 };
const CH: [number, number, number][] = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]];
const MEL: (number | null)[][] = [[76, null, 79, null, 76, 74, 72, null], [74, null, 71, null, 74, 76, 74, null], [72, null, 76, null, 81, null, 79, 76], [77, 76, 74, null, 72, null, 74, null]];
function playBar() {
  const ch = CH[radio.bar % 4] ?? CH[0]!;
  tone(440 * Math.pow(2, (ch[0] - 12 - 69) / 12), 1.9, 'triangle', 0.16);
  [0, 1, 2, 1, 0, 1, 2, 1].forEach((k, i) => tone(440 * Math.pow(2, ((ch[k] ?? 60) - 69) / 12), 0.22, 'triangle', 0.07, undefined, i * 0.25));
  seq(MEL[radio.bar % 4] ?? [], 0.25, 'square', 0.045);
  for (let i = 0; i < 4; i++) noise(0.04, 0.05, 7000, i * 0.5 + 0.25, 'highpass');
  radio.bar++;
}
add({
  id: 'radio', icon: '📻', x: 770, y: 640, w: 70, h: 60, count: false,
  draw(c) {
    R(c, 774, 690, 62, 4, '#6b4a2e'); R(c, 778, 694, 3, 10, '#3a2a1e'); R(c, 829, 694, 3, 10, '#3a2a1e');
    em(c, '📻', 805, 672, 30, radio.on ? wob(12, 0.06) : 0);
    if (radio.on) for (let i = 0; i < 3; i++) { const p = (T.now * 0.6 + i / 3) % 1; c.globalAlpha = 1 - p; em(c, i % 2 ? '🎵' : '🎶', 814 + Math.sin(p * 6 + i) * 8 + i * 6, 654 - p * 26, 8); c.globalAlpha = 1; }
    else txt(c, 'muzak', 805, 650, 5, '#8d99ae', COMIC);
  },
  click() {
    radio.on = !radio.on;
    window.clearInterval(radio.timer);
    if (radio.on) { playBar(); radio.timer = window.setInterval(playBar, 2000); } else sfx.click();
  },
});
