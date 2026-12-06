// The basement, the coffin crew and what is buried underneath.
import {
  COMIC, IMPACT, MONO, R, T, bubble, burst, circ, em, floatText, guy, line, noise, pick, rnd, seq, sfx, shake, tone, txt,
} from './engine';
import { G, add, markFound } from './memes';
import { S } from './line';
import { lights } from './world';
import { frame, sign, wob, ease } from './kit';

const F = 1500;

// ---------- coffin dance ----------
const crew = { phase: 'idle' as 'idle' | 'carry' | 'bury' | 'back', x: 1700, t: 0, load: [] as string[] };
const pathY = (x: number) => (x < 4450 ? F : x < 4550 ? F - ((x - 4450) / 100) * 304 : 1196);
add({
  id: 'coffin', icon: '⚰️', x: 1650, y: 1420, w: 100, h: 80, always: true,
  draw(c, m, a) {
    const dt = T.dt;
    if (crew.phase === 'idle' && S.coffin.length >= 3) startCarry();
    if (crew.phase === 'carry') {
      crew.x += 175 * dt;
      if (crew.x >= 4770) { crew.phase = 'bury'; crew.t = 0; }
    } else if (crew.phase === 'bury') {
      crew.t += dt;
      if (crew.t > 2.2) { S.graves.push(...crew.load); crew.load = []; crew.phase = 'back'; }
    } else if (crew.phase === 'back') {
      crew.x -= 520 * dt;
      if (crew.x <= 1700) { crew.x = 1700; crew.phase = 'idle'; }
    }
    const x = crew.x;
    const y = pathY(x);
    m.x = x - 50; m.y = y - 80;
    const dance = a < 6 || crew.phase === 'carry';
    const lower = crew.phase === 'bury' ? ease(crew.t / 2) * 30 : 0;
    const has = crew.phase === 'carry' || crew.phase === 'bury' || crew.phase === 'idle';
    for (let i = 0; i < 4; i++) {
      const px = x + [-30, -12, 12, 30][i]!;
      const b = dance ? Math.sin(T.now * 9 + i * Math.PI) * 3 : 0;
      guy(c, px + (dance ? Math.sin(T.now * 4.5) * 4 : 0), pathY(px) - Math.abs(b), {
        s: 1.1, shirt: '#111', pants: '#111', skin: '#6f4e37', hair: '#111', hat: '🎩', flip: crew.phase === 'back',
        ra: has && crew.phase !== 'idle' ? 2.9 : 0, la: dance ? 1 + b * 0.2 : 0, walk: crew.phase === 'idle' ? undefined : T.now * 12 + i,
      });
    }
    if (has) {
      const cy = (crew.phase === 'idle' ? y - 26 : y - 72) + lower + (dance ? Math.sin(T.now * 9) * 3 : 0);
      c.save(); c.translate(x, cy); c.rotate(dance ? Math.sin(T.now * 4.5) * 0.06 : 0);
      R(c, -34, -8, 68, 16, '#5a3d2b'); R(c, -34, -8, 68, 3, '#7a5a40'); R(c, -6, -5, 12, 2, '#c9a227'); R(c, -1, -8, 2, 10, '#c9a227');
      const show = crew.phase === 'idle' ? S.coffin : crew.load;
      show.slice(-4).forEach((e, i) => em(c, e, -22 + i * 15, -14, 11));
      c.restore();
      if (crew.phase === 'idle') { R(c, x - 26, y - 18, 4, 18, '#3a3b48'); R(c, x + 22, y - 18, 4, 18, '#3a3b48'); }
    }
  },
  click() {
    beat();
    if (crew.phase === 'idle' && S.coffin.length > 0) startCarry();
  },
});
function startCarry() {
  crew.load = S.coffin.splice(0);
  crew.phase = 'carry';
}
function beat() {
  for (let i = 0; i < 16; i++) {
    tone(60, 0.18, 'sine', 0.8, 40, i * 0.3);
    noise(0.04, 0.25, 7000, i * 0.3 + 0.15, 'highpass');
    tone([392, 392, 466, 440, 392, 349, 392, 523][i % 8] ?? 392, 0.14, 'sawtooth', 0.14, undefined, i * 0.3);
  }
}

// ---------- loss, as four panels of pipes ----------
let lossStep = 0;
let lossAt = -9;
add({
  id: 'loss', icon: '📰', x: 740, y: 1244, w: 232, h: 72,
  draw(c, m) {
    const done = m.found;
    for (let i = 0; i < 4; i++) {
      const x = 746 + i * 58;
      const lit = done || i < lossStep;
      frame(c, x, 1250, 48, 60, '#20232e', lit ? '#9dff7a' : '#3a3b48');
      const col = lit ? '#9dff7a' : '#6c7086';
      const p = (px: number, h: number) => R(c, x + px, 1300 - h, 5, h, col);
      if (i === 0) p(20, 40);
      if (i === 1) { p(12, 40); p(28, 30); }
      if (i === 2) { p(12, 40); p(28, 40); }
      if (i === 3) { p(12, 40); R(c, x + 22, 1295, 22, 5, col); }
      for (const px of [8, 38]) circ(c, x + px, 1256, 1.5, '#55576a');
    }
    if (T.now - lossAt < 3) txt(c, 'IS THIS LOSS?', 856, 1236, 10, '#fff', IMPACT, 'center', '#000');
  },
  click(m, wx) {
    const i = Math.floor((wx - 746) / 58);
    if (m.found) { lossAt = T.now; return; }
    if (i === lossStep) { lossStep++; tone(300 + lossStep * 100, 0.15, 'square', 0.25); } else { lossStep = i === 0 ? 1 : 0; sfx.no(); }
    if (lossStep === 4) { lossAt = T.now; seq([60, 58, 55, 51], 0.25, 'triangle', 0.3); } else m.hold = true;
  },
});

add({
  id: 'coconut', icon: '🥥', x: 1170, y: 1262, w: 70, h: 78,
  draw(c, _m, a) {
    const gone = a < 3;
    frame(c, 1180, 1270, 50, 46, gone ? '#111' : '#8ecae6', '#c9a66b');
    if (!gone) em(c, '🥥', 1205, 1294, 26);
    else txt(c, '?', 1205, 1294, 20, '#e63946', MONO);
    sign(c, 'coconut.jpg', 1205, 1326, 6, '#111', '#9dff7a', MONO);
    txt(c, 'DO NOT DELETE', 1205, 1338, 5, '#e63946', IMPACT);
  },
  click() { G.glitchUntil = T.now + 2.6; S.stopUntil = T.now + 3; noise(2.5, 0.25, 3000, 0, 'bandpass'); for (let i = 0; i < 12; i++) tone(rnd(100, 2000), 0.08, 'square', 0.15, undefined, i * 0.2); },
});
add({
  id: 'crabrave', icon: '🦀', x: 1340, y: 1440, w: 170, h: 60,
  draw(c, _m, a) {
    const d = a < 6;
    if (d) for (let i = 0; i < 3; i++) { c.globalAlpha = 0.25; c.fillStyle = ['#ff5fa2', '#7df9ff', '#ffd23f'][i] ?? '#fff'; c.beginPath(); c.moveTo(1425, 1215); c.lineTo(1360 + i * 50 + wob(4, 30, i), F); c.lineTo(1400 + i * 50 + wob(4, 30, i), F); c.fill(); c.globalAlpha = 1; }
    for (let i = 0; i < 6; i++) em(c, '🦀', 1356 + i * 28 + (d ? Math.sin(T.now * 8 + i) * 6 : 0), 1484 - (d ? Math.abs(Math.sin(T.now * 8 + i * 1.3)) * 10 : 0), 18);
    if (d) { txt(c, 'MONDAY IS GONE', 1425, 1430, 11, '#fff', IMPACT, 'center', '#000'); }
  },
  click() { for (let i = 0; i < 20; i++) { tone(55, 0.12, 'sine', 0.7, 40, i * 0.28); tone([523, 659, 784, 659, 523, 440, 523, 587][i % 8] ?? 523, 0.2, 'square', 0.12, undefined, i * 0.28 + 0.14); } },
});
add({
  id: 'area51', icon: '👽', x: 2290, y: 1330, w: 80, h: 170,
  draw(c, _m, a) {
    R(c, 2294, 1480, 72, 20, '#3a3b48'); R(c, 2294, 1332, 72, 12, '#3a3b48');
    R(c, 2300, 1344, 60, 136, 'rgba(120,255,160,0.22)'); R(c, 2300, 1344, 4, 136, 'rgba(220,255,230,0.5)');
    for (let i = 0; i < 5; i++) { const k = (T.now * 0.4 + i / 5) % 1; circ(c, 2310 + i * 10, 1478 - k * 130, 2, 'rgba(220,255,230,0.6)'); }
    em(c, '👽', 2330, 1410 + wob(1.2, 6), 30, a < 3 ? wob(10, 0.25) : 0);
    if (a < 3) em(c, '👋', 2350, 1396, 12, wob(12, 0.5));
    sign(c, 'TOTALLY EMPTY TANK', 2330, 1322, 5.5, '#111', '#f2c230');
    if (a < 5) {
      txt(c, "THEY CAN'T STOP ALL OF US", 2330, 1306, 9, '#fff', IMPACT, 'center', '#000');
      for (let i = 0; i < 5; i++) { const x = 2700 - a * 240 + i * 34; if (x > 1830 && x < 2390) guy(c, x, F, { s: 0.95, shirt: ['#f77f00', '#577590', '#90be6d'][i % 3], flip: true, lean: -0.5, la: -1.8, ra: -1.8, walk: T.now * 25 + i }); }
    }
  },
  click() { tone(400, 0.6, 'sine', 0.3, 1200); tone(1200, 0.6, 'sine', 0.2, 400, 0.3); },
});
add({
  id: 'e404', icon: '🚫', x: 2676, y: 1392, w: 70, h: 108,
  draw(c, _m, a) {
    R(c, 2680, 1400, 62, 100, '#111');
    const open = a < 5 ? ease(a * 2) * (1 - ease((a - 4.3) * 2)) : 0;
    if (open > 0.3) { txt(c, '404', 2711, 1440, 16, '#fff', MONO); txt(c, 'room not found', 2711, 1458, 5.5, '#8d99ae', MONO); }
    R(c, 2680, 1400, 62 * (1 - open * 0.85), 100, '#6b4a2e'); R(c, 2680 + 62 * (1 - open * 0.85) - 10, 1450, 4, 4, '#f2c230');
    R(c, 2676, 1396, 70, 4, '#3a3b48');
    sign(c, 'ROOM 404', 2711, 1386, 6, '#1a1226', '#fff', MONO);
  },
  click() { tone(200, 0.4, 'sawtooth', 0.15, 120); },
});
add({
  id: 'y2k', icon: '🥫', x: 2860, y: 1400, w: 110, h: 100,
  draw(c, m, a) {
    R(c, 2866, 1440, 98, 4, '#6b4a2e'); R(c, 2866, 1474, 98, 4, '#6b4a2e'); R(c, 2866, 1410, 4, 90, '#6b4a2e'); R(c, 2960, 1410, 4, 90, '#6b4a2e');
    for (let i = 0; i < 5; i++) { em(c, '🥫', 2882 + i * 17, 1430, 12); em(c, i % 2 ? '🥫' : '🧻', 2882 + i * 17, 1464, 12); }
    em(c, '🔦', 2890, 1490, 10); em(c, '📻', 2930, 1489, 11);
    R(c, 2888, 1402, 54, 16, '#111');
    const yr = m.n > 0 && a > 1.2 ? '00' : '99';
    txt(c, `31.12.${a < 1.2 && m.n > 0 && Math.sin(a * 30) > 0 ? '  ' : yr}`, 2915, 1410.5, 8, '#ff4d4d', MONO);
    if (a > 1.6 && a < 5) bubble(c, '…nothing happened', 2915, 1400, 6.5);
  },
  click() { for (let i = 0; i < 4; i++) tone(1000, 0.08, 'square', 0.2, undefined, i * 0.3); tone(1500, 0.5, 'square', 0.2, undefined, 1.2); },
});
add({
  id: 'vent', icon: '👀', x: 3070, y: 1462, w: 80, h: 38,
  draw(c, _m, a) {
    R(c, 3080, 1484, 60, 16, '#111');
    const open = a < 3.5 ? ease(a * 4) * (1 - ease((a - 3) * 2)) : 0;
    if (open > 0.2) em(c, '👀', 3110, 1486 - open * 6, 14);
    c.save(); c.translate(3080, 1484); c.rotate(-open * 1.1);
    R(c, 0, -3, 60, 6, '#8d99ae'); for (let i = 4; i < 58; i += 7) R(c, i, -2, 3, 4, '#3a3b48');
    c.restore();
    if (open > 0.5) txt(c, 'sus.', 3150, 1460, 9, '#ff4d4d', COMIC, 'center', '#000');
  },
  click() { tone(660, 0.12, 'square', 0.2); tone(440, 0.4, 'square', 0.2, undefined, 0.14); },
});
add({
  id: 'lenny', icon: '😏', x: 3340, y: 1310, w: 150, h: 60, glow: true,
  enabled: () => !lights.on,
  draw(c, _m, a) {
    if (lights.on) return;
    c.shadowColor = '#9dff7a'; c.shadowBlur = 10;
    txt(c, '( ͡° ͜ʖ ͡°)', 3415, 1340, 26 + (a < 0.5 ? 6 : 0), '#9dff7a', 'sans-serif');
    c.shadowBlur = 0;
  },
  click() { tone(300, 0.2, 'sine', 0.3, 500); tone(500, 0.3, 'sine', 0.3, 300, 0.2); },
});
add({
  id: 'eyes', icon: '👁️', x: 600, y: 300, w: 10, h: 10, count: false, glow: true, always: true,
  draw(c) {
    if (lights.on) return;
    const pts = [[900, 1150], [1466, 692], [2682, 1172], [1413, 392], [879, 364], [3150, 1162], [3080, 1004], [1764, 404], [2330, 1404], [3160, 384], [1320, 322], [2040, 370], [3900, 780], [1135, 398]];
    for (const [x, y] of pts) { const bl = Math.sin(T.now * 0.7 + (x ?? 0)) > 0.95 ? 0 : 1; c.globalAlpha = bl; circ(c, (x ?? 0) - 4, y ?? 0, 2, '#ffe66d'); circ(c, (x ?? 0) + 4, y ?? 0, 2, '#ffe66d'); }
    c.globalAlpha = 1;
    // things that glow in the dark: the boiler fire, the fryer, screens
    const glow = (x: number, y: number, r: number, col: string) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(2700, 1190, 260, 'rgba(255,120,0,0.35)'); glow(2100, 1130, 90, 'rgba(255,170,40,0.3)'); glow(2255, 690, 70, 'rgba(77,255,106,0.25)');
    glow(1886, 1404, 90, 'rgba(43,255,106,0.22)'); glow(3830, 1000, 80, 'rgba(255,95,162,0.25)'); glow(2330, 1410, 80, 'rgba(120,255,160,0.25)'); glow(3338, 378, 60, 'rgba(30,136,229,0.3)');
  },
});
add({
  id: 'nft', icon: '🖼️', x: 3600, y: 1400, w: 120, h: 100,
  draw(c, _m, a) {
    for (let i = 0; i < 3; i++) {
      c.save(); c.translate(3626 + i * 34, 1470 - i * 14); c.rotate((i - 1) * 0.12);
      frame(c, -14, -16, 28, 32, ['#ffd6a5', '#caffbf', '#bdb2ff'][i] ?? '#fff', '#c9a227');
      em(c, '🐵', 0, -2, 16); em(c, ['🕶️', '🎩', '🚬'][i] ?? '🎩', 0, i === 1 ? -14 : -4, 8);
      c.restore();
    }
    R(c, 3690, 1476, 26, 12, '#f4f1ea'); txt(c, a < 4 ? '$0' : '$69k', 3703, 1482.5, 7, a < 4 ? '#e63946' : '#111', MONO);
    if (a < 4) bubble(c, 'right click → save as', 3660, 1420, 6.5);
  },
  click() { seq([76, 72, 67, 60, 55], 0.12, 'sawtooth', 0.2); },
});

// ---------- deep underground ----------
add({
  id: 'offline', icon: '🦖', x: 1010, y: 1580, w: 220, h: 70,
  draw(c, _m, a) {
    R(c, 1010, 1640, 220, 1.5, '#8d99ae');
    const run = a < 4;
    const cx = run ? 1240 - ((a * 120) % 240) : 1180;
    em(c, '🌵', cx, 1628, 16);
    const near = run && Math.abs(cx - 1060) < 46;
    c.save(); c.filter = 'grayscale(1)';
    em(c, '🦖', 1060, 1622 - (near ? Math.sin(((cx - 1060 + 46) / 92) * Math.PI) * 30 : 0), 28, 0, true);
    c.restore();
    txt(c, run ? `HI ${String(Math.floor(a * 97)).padStart(5, '0')}` : 'No internet', 1180, 1592, 7, '#c9c4d6', MONO);
  },
  click() { for (let i = 0; i < 3; i++) tone(600, 0.08, 'square', 0.2, 900, 0.35 + i * 2); },
});
add({
  id: 'coin', icon: '🪙', x: 1980, y: 1580, w: 44, h: 44,
  draw(c, _m, a) {
    const s = a < 2 ? Math.abs(Math.cos(a * 8)) : 1;
    c.save(); c.translate(2002, 1602); c.scale(s, 1);
    circ(c, 0, 0, 15, '#e0a800'); circ(c, 0, 0, 12, '#ffd23f');
    c.restore();
    if (s > 0.4) em(c, '🐕', 2002, 1602, 14 * s);
    if (a < 3) txt(c, 'much invest. very hodl.', 2002, 1574, 7, '#ffd23f', COMIC, 'center', '#000');
  },
  click() { seq([84, 88, 91, 96], 0.06, 'square', 0.2); },
});
void floatText; void burst; void line; void pick; void shake; void markFound;
