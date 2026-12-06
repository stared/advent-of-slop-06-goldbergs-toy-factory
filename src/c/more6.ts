// A sixth helping.
import { COMIC, IMPACT, MONO, R, T, bubble, circ, em, guy, noise, seq, sfx, tone, txt } from './engine';
import { add, byId, nudge } from './memes';
import { S, running } from './line';
import { frame, plat, wob, ease, person } from './kit';

add({
  id: 'saxguy', icon: '🎷', x: 3340, y: 852, w: 90, h: 48,
  draw(c, _m, a) {
    const on = a < 6;
    const th = on ? Math.sin(a * 10) * 5 : 0;
    guy(c, 3380 + th, 900, { s: 0.95, shirt: '#111', pants: '#c9c4d6', hair: '#e9c46a', lean: on ? Math.sin(a * 10) * 0.12 : 0, ra: 1.3, la: 1.0 });
    em(c, '🎷', 3394 + th, 878, 14, on ? wob(10, 0.3) : 0);
    if (on) { txt(c, 'EPIC', 3384, 852, 7, '#ffd23f', IMPACT, 'center', '#000'); em(c, '🎵', 3410 + (a * 14) % 30, 866 - (a * 9) % 18, 7); }
  },
  click() { seq([67, null, 67, 67, 65, 67, null, 67, null, 67, 67, 65, 67, null, 70, 67], 0.13, 'sawtooth', 0.16); },
});
add({
  id: 'nope', icon: '🐙', x: 3756, y: 1152, w: 110, h: 48,
  draw(c, m, a) {
    const k = m.n > 0 && a < 4 ? ease(a / 1.6) * (a > 3 ? ease((4 - a)) : 1) : 0;
    em(c, '🐙', 3790 + k * 60, 1182 + Math.abs(Math.sin(a * 12)) * (k > 0 ? -3 : 0), 24, 0, k > 0);
    if (k > 0) for (let i = 0; i < 3; i++) txt(c, 'NOPE', 3790 + k * 60 - 24 - i * 18, 1164 - i * 3, 7 - i, `rgba(255,255,255,${0.9 - i * 0.3})`, IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 4; i++) tone(240, 0.12, 'square', 0.25, 160, i * 0.2); },
});
add({
  id: 'haters', icon: '🦩', x: 3690, y: 552, w: 100, h: 48,
  draw(c, _m, a) {
    const w = a < 5 ? ((a * 26) % 60) : 30;
    em(c, '🦩', 3710 + w, 578 + Math.sin(a * 14) * (a < 5 ? 2 : 0), 30, a < 5 ? Math.sin(a * 7) * 0.12 : 0, true);
    if (a < 5) txt(c, 'HATERS GONNA HATE', 3740, 552, 6, '#fff', IMPACT, 'center', '#000');
  },
  click() { seq([55, 58, 60, 55, 58, 60, 62, 60], 0.14, 'triangle', 0.25); },
});
add({
  id: 'ermahgerd', icon: '📚', x: 4000, y: 852, w: 90, h: 48,
  draw(c, m, a) {
    guy(c, 4030, 900, { s: 0.95, shirt: '#f4a261', hair: '#8d5524', face: '😬', la: 1.3, ra: 1.3 });
    em(c, '📚', 4030, 880, 12);
    if (a < 5) txt(c, ['ERMAHGERD', 'MERMS', 'FERCTERY'][Math.floor(a * 1.2) % 3 + (m.n > 0 ? 0 : 0)] ?? '', 4050, 852, 7, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(500, 0.5, 'sawtooth', 0.2, 900); },
});
add({
  id: 'photogenic', icon: '🏃', x: 4090, y: 1152, w: 100, h: 48,
  draw(c, _m, a) {
    const on = a < 5;
    guy(c, 4116, 1200, { s: 0.9, shirt: '#8d99ae', walk: T.now * 14, lean: 0.15 });
    guy(c, 4168, 1200, { s: 0.9, shirt: '#6c757d', walk: T.now * 14 + 2, lean: 0.15 });
    guy(c, 4142, 1200, { s: 1.0, shirt: '#3a86ff', walk: T.now * 14 + 1, face: '😁' });
    if (on) { em(c, '✨', 4156, 1160 + wob(8, 2), 8); txt(c, 'RIDICULOUSLY PHOTOGENIC', 4140, 1150, 5, '#fff', IMPACT, 'center', '#000'); if (a < 0.15) R(c, 4090, 1152, 100, 48, 'rgba(255,255,255,0.7)'); }
  },
  click() { sfx.click(); noise(0.05, 0.3, 6000, 0.02, 'highpass'); },
});
add({
  id: 'notime', icon: '⏱️', x: 4050, y: 700, w: 110, h: 70,
  draw(c, _m, a) {
    plat(c, 4050, 770, 110);
    em(c, '🕰️', 4136, 726, 22, a < 4 ? wob(30, 0.15) : 0);
    guy(c, 4090, 770, { s: 1.15, shirt: '#e63946', skin: '#8d5524', hair: '#111', long: true, ra: a < 4 ? 2 + wob(12, 0.4) : 0.4 });
    em(c, '🧣', 4090, 726, 9);
    if (a < 4) bubble(c, "ain't nobody got\ntime for that", 4092, 706, 6);
  },
  click() { for (let i = 0; i < 6; i++) tone(1000, 0.03, 'square', 0.15, undefined, i * 0.12); },
});
// Reads the line: calm while it runs, not while it is stopped or losing memes.
add({
  id: 'panik', icon: '😱', x: 2762, y: 322, w: 86, h: 96,
  draw(c, m, a) {
    const stopped = !running();
    const bad = stopped || S.dead > S.shipped;
    // three panels: panik, kalm, panik. A smooth bald head; in panik the hands grip it
    const rows: [string, boolean][] = [[m.n > 0 && a < 4 ? 'you clicked me' : 'a meme went to QC', true], [bad ? 'it was only a test' : 'it passed', false], [stopped ? 'the line stopped' : bad ? `${S.dead} are in the basement` : 'it is a repost', true]];
    R(c, 2764, 324, 82, 93, '#12101c');
    rows.forEach((r, i) => {
      const y = 325 + i * 31; const p = r[1]; const j = p ? Math.round(Math.sin(T.now * 40 + i)) * 0.8 : 0;
      R(c, 2765, y, 39, 29, '#f4f1ea'); R(c, 2806, y, 39, 29, '#f4f1ea');
      txt(c, r[0], 2784.5, y + 14, Math.min(4.2, 70 / r[0].length), '#12101c', COMIC);
      const hx = 2820 + j;
      R(c, hx - 6, y + 3, 12, 15, '#c9b79c'); R(c, hx - 4, y + 18, 8, 6, '#c9b79c'); R(c, hx + 5, y + 10, 2, 3, '#b3a184');
      R(c, hx - 2, y + 9, 2, 2, '#3a6ea5'); R(c, hx + 2, y + 9, 2, 2, '#3a6ea5'); R(c, hx - 1, y + 14, 4, 1, '#7a6a55');
      if (p) { R(c, hx - 9, y + 5, 4, 8, '#f1b7a0'); R(c, hx + 5, y + 5, 4, 8, '#f1b7a0'); }
      txt(c, p ? 'PANIK' : 'KALM', 2836, y + 24, 5, '#12101c', IMPACT);
    });
  },
  click() { sfx.scream(); },
});
add({
  id: 'tradeoffer', icon: '🤝', x: 3516, y: 930, w: 80, h: 84,
  draw(c, m, a) {
    frame(c, 3520, 934, 72, 76, '#4a2c8a', '#e63946'); R(c, 3522, 962, 68, 1.5, '#c77dff');
    R(c, 3520, 934, 72, 10, '#e63946'); txt(c, '⚠ TRADE OFFER ⚠', 3556, 939.5, 5, '#fff', IMPACT);
    txt(c, 'i receive:', 3538, 950, 4.2, '#fff', MONO); txt(c, 'you receive:', 3574, 950, 4.2, '#fff', MONO);
    txt(c, '1 click', 3538, 958, 5, '#ffd23f', IMPACT); txt(c, m.n > 0 && a < 4 ? 'this text' : 'nothing', 3574, 958, 5, '#ffd23f', IMPACT);
    // a long-haired man in a suit, fingertips pressed together, making his pitch
    person(c, 3556, 1010, { s: 0.74, hs: 1.25, shirt: '#3d5a80', hair: '#1b1210', long: true, brow: 'up', mouth: 'flat', la: -0.62, ra: -0.62 });
    R(c, 3555, 982, 2, 8, '#8d99ae');
  },
  click() { seq([60, 60, 67], 0.12, 'sawtooth', 0.2); },
});
add({
  id: 'whodidthis', icon: '😂', x: 4150, y: 936, w: 46, h: 60,
  draw(c, m, a) {
    const k = m.n > 0 && a < 3 ? 1 + Math.sin(a * 20) * 0.15 : 1;
    c.save(); c.filter = 'saturate(3) contrast(1.4)'; em(c, '😂', 4173, 958, 26 * k, wob(3, 0.1)); c.restore();
    em(c, '👌', 4186, 978, 9); em(c, '💯', 4160, 980, 9);
    txt(c, 'WHO DID THIS', 4173, 992, 5, '#fff', IMPACT, 'center', '#000');
  },
  click() { for (let i = 0; i < 7; i++) tone(600 + (i % 2) * 200, 0.06, 'square', 0.2, undefined, i * 0.08); },
});
add({
  id: 'lazer', icon: '🔴', x: 2290, y: 240, w: 60, h: 54,
  draw(c, m, a) {
    const fire = m.n > 0 && a > 0.9 && a < 2.6;
    const ch = m.n > 0 && a < 0.9 ? a / 0.9 : 0;
    circ(c, 2320, 268, 22, '#111'); circ(c, 2311, 261, 4, '#fff'); circ(c, 2329, 261, 4, '#fff'); circ(c, 2311, 261, 1.5, '#111'); circ(c, 2329, 261, 1.5, '#111');
    c.fillStyle = '#e63946'; c.beginPath(); c.ellipse(2320, 276, 9, 5 + (fire ? 6 : ch * 4), 0, 0, 7); c.fill();
    if (ch > 0) circ(c, 2320, 276, 3 + ch * 5, 'rgba(120,200,255,0.8)');
    if (fire) {
      const g = c.createLinearGradient(2330, 0, 3200, 0); g.addColorStop(0, 'rgba(160,220,255,0.95)'); g.addColorStop(1, 'rgba(160,220,255,0)');
      c.fillStyle = g; c.fillRect(2330, 270 + wob(60, 1), 870, 12);
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(2330, 274, 600, 4);
    }
    if (m.n > 0 && a < 3) txt(c, a < 0.9 ? "IMMA CHARGIN' MAH LAZER" : 'SHOOP DA WHOOP', 2330, 236, 6.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { nudge('yulegoat', 1.2); const g = byId('yulegoat'); if (g) g.n++; tone(100, 0.9, 'sawtooth', 0.2, 900); tone(900, 1.6, 'sawtooth', 0.3, 700, 0.9); noise(1.6, 0.3, 2000, 0.9); },
});
add({
  id: 'basementcat', icon: '🐈‍⬛', x: 2556, y: 1446, w: 96, h: 54, glow: true,
  draw(c, _m, a) {
    em(c, '🐈‍⬛', 2600, 1478, 34);
    const b = Math.sin(T.now * 0.8) > 0.96 ? 0.3 : 3;
    c.fillStyle = '#ff3b3b'; c.shadowColor = '#f00'; c.shadowBlur = 6;
    c.beginPath(); c.ellipse(2587.5, 1469, 2.4, b * 0.8, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(2595.5, 1469, 2.4, b * 0.8, 0, 0, 7); c.fill();
    c.shadowBlur = 0;
    if (a < 5) txt(c, a < 2.5 ? 'BASEMENT CAT' : 'IS PLOTTING UR DOOM', 2604, 1448, 6.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(90, 1.2, 'sawtooth', 0.25, 60); },
});
add({
  id: 'monorail', icon: '🚝', x: 1800, y: 1222, w: 60, h: 34, always: true,
  draw(c, m, a) {
    R(c, 1800, 1246, 600, 3, '#55576a'); for (let x = 1810; x < 2400; x += 60) R(c, x, 1202, 2, 44, '#3a3b48');
    const p = (T.now * (a < 5 ? 0.22 : 0.06)) % 2; const k = p < 1 ? p : 2 - p;
    const x = 1830 + ease(k) * 540;
    m.x = x - 30;
    c.save(); c.translate(x, 1238); c.scale(p < 1 ? -1 : 1, 1);
    c.fillStyle = '#f4a261'; c.beginPath(); c.roundRect(-24, -8, 44, 14, 7); c.fill();
    circ(c, 22, -6, 8, '#f4a261'); c.beginPath(); c.moveTo(16, -12); c.lineTo(18, -18); c.lineTo(22, -13); c.fill(); c.beginPath(); c.moveTo(24, -13); c.lineTo(28, -18); c.lineTo(29, -11); c.fill();
    circ(c, 20, -7, 1, '#111'); circ(c, 25, -7, 1, '#111');
    R(c, -18, 5, 4, 5, '#e58e4a'); R(c, 8, 5, 4, 5, '#e58e4a');
    c.restore();
    if (a < 5) txt(c, 'MONORAIL CAT', x, 1218, 6, '#fff', IMPACT, 'center', '#000');
  },
  click() { tone(500, 0.3, 'sine', 0.2, 700); tone(700, 0.4, 'sine', 0.2, 500, 0.35); },
});
add({
  id: 'lolrus', icon: '🦭', x: 3396, y: 1440, w: 120, h: 60,
  draw(c, m, a) {
    const stolen = m.n % 2 === 1;
    em(c, '🦭', 3440, 1474, 40);
    const k = ease(Math.min(1, a / 1.2));
    if (!stolen) em(c, '🪣', m.n === 0 ? 3476 : 3540 - k * 64, 1484, 16);
    else if (a < 1.2) em(c, '🪣', 3476 + k * 64, 1484 - Math.sin(k * 3.14) * 20, 16);
    if (a < 5 && m.n > 0) txt(c, stolen ? 'NOOO THEY BE STEALIN MAH BUCKET' : 'I HAS A BUCKET', 3456, 1440, 6, '#fff', IMPACT, 'center', '#000');
  },
  click(m) { if (m.n % 2 === 1) sfx.sad(); else sfx.yes(); },
});
add({
  id: 'gnome', icon: '🧙', x: 392, y: 1158, w: 56, h: 42,
  draw(c, m, a) {
    const pop = m.n > 0 && a < 3 ? Math.sin(Math.min(1, a / 0.2) * 1.57) : 0;
    em(c, '🧙', 420, 1184 - pop * 8, 22 + pop * 8, m.n > 0 && a < 3 ? wob(14, 0.2) : 0);
    em(c, '🍄', 440, 1194, 8);
    if (m.n > 0 && a < 3) txt(c, "YOU'VE BEEN GNOMED", 420, 1150, 6.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { seq([72, 76, 79, 76, 72, 76, 79, 84], 0.09, 'square', 0.18); },
});
add({
  id: 'reallife', icon: '😵‍💫', x: 1340, y: 950, w: 70, h: 80,
  draw(c, m, a) {
    R(c, 1356, 996, 36, 34, '#6c757d'); R(c, 1352, 990, 44, 8, '#495057');
    em(c, m.n > 0 && a < 5 ? '😵‍💫' : '😶', 1374, 992, 22, m.n > 0 && a < 5 ? wob(2, 0.3) : 0);
    if (m.n > 0 && a < 5) bubble(c, a < 2.5 ? 'is this real life?' : 'why is this\nhappening to me', 1374, 958, 6);
  },
  click() { tone(400, 1.5, 'sine', 0.2, 300); tone(404, 1.5, 'sine', 0.2, 310); },
});
add({
  id: 'turtles', icon: '🐢', x: 968, y: 934, w: 70, h: 72,
  draw(c, m, a) {
    frame(c, 972, 938, 62, 50, '#577590', '#222');
    guy(c, 996, 988, { s: 1.2, shirt: '#2a9d8f', face: '🧟' }); em(c, '🎤', 1018, 962, 12, -0.4);
    R(c, 972, 978, 62, 10, '#c1121f'); txt(c, 'LIVE · LOCAL NEWS', 1003, 983.5, 4.5, '#fff', IMPACT);
    if (m.n > 0 && a < 4) { txt(c, 'I LIKE TURTLES', 1003, 996, 6.5, '#fff', IMPACT, 'center', '#000'); em(c, '🐢', 1024 + wob(4, 3), 946, 10); }
  },
  click() { tone(300, 0.15, 'square', 0.2); tone(250, 0.3, 'square', 0.2, undefined, 0.2); },
});
