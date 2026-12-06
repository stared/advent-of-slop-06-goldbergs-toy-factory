// An eighth helping: mostly things buried under the factory.
import { COMIC, IMPACT, MONO, R, T, bubble, circ, em, guy, noise, seq, sfx, tone, txt } from './engine';
import { add } from './memes';
import { frame, wob } from './kit';

add({
  id: 'landfill', icon: '🕹️', x: 60, y: 1556, w: 140, h: 64,
  draw(c, m, a) {
    c.fillStyle = '#1b1410'; c.beginPath(); c.ellipse(130, 1592, 66, 26, 0, 0, 7); c.fill();
    for (let i = 0; i < 7; i++) { const x = 84 + ((i * 37) % 92); const y = 1582 + ((i * 13) % 18); R(c, x, y, 14, 9, '#2c2d38'); R(c, x + 2, y + 2, 10, 3, ['#e63946', '#ffd23f', '#3a86ff'][i % 3] ?? '#fff'); }
    em(c, '🕹️', 130, 1578, 14, m.n > 0 && a < 1 ? wob(30, 0.3) : 0);
    txt(c, m.n > 0 && a < 5 ? 'the worst game ever made. 700,000 copies.' : 'LANDFILL, 1983', 130, 1562, 4.8, '#c9c4d6', MONO);
  },
  click() { seq([48, 47, 46, 45, 44], 0.12, 'square', 0.2); },
});
add({
  id: 'ants', icon: '🐜', x: 420, y: 1534, w: 130, h: 36,
  draw(c, m, a) {
    const sp = m.n > 0 && a < 6 ? 26 : 8;
    for (let i = 0; i < 6; i++) { const x = 424 + ((T.now * sp + i * 21) % 122); em(c, '🐜', x, 1560 + Math.sin(x * 0.4) * 1.5, 8, 0, true); if (i % 2 === 0) em(c, ['🍕', '🧀', '🍪'][i / 2] ?? '🍕', x, 1552, 6); }
    if (m.n > 0 && a < 6) txt(c, 'what is this? a factory for ANTS?', 485, 1540, 5, '#fff', COMIC, 'center', '#000');
  },
  click() { for (let i = 0; i < 10; i++) tone(2000, 0.02, 'square', 0.08, undefined, i * 0.06); },
});
add({
  id: 'pizzacoin', icon: '🍕', x: 1250, y: 1540, w: 130, h: 64,
  draw(c, m, a) {
    em(c, '🍕', 1290, 1576, 22, -0.3); em(c, '🍕', 1322, 1582, 22, 0.4);
    c.save(); c.filter = 'grayscale(0.7)'; em(c, '🪙', 1356, 1560 + wob(3, 2), 12); c.restore();
    R(c, 1262, 1592, 106, 10, '#f4f1ea'); txt(c, m.n > 0 && a < 5 ? 'worth a small country now' : 'paid: 10,000 coins (2010)', 1315, 1597.5, 4.6, '#111', MONO);
  },
  click() { sfx.sad(); },
});
add({
  id: 'saveicon', icon: '💾', x: 1440, y: 1530, w: 120, h: 62,
  draw(c, m, a) {
    em(c, '💾', 1476, 1566, 26, m.n > 0 && a < 0.5 ? wob(40, 0.2) : 0.15);
    guy(c, 1528, 1590, { s: 0.75, shirt: '#ffafcc', flip: true, ra: 2.2 });
    if (m.n > 0 && a < 5) bubble(c, 'cool, you 3D-printed\nthe save icon', 1520, 1540, 5);
  },
  click() { tone(1200, 0.05, 'square', 0.15); noise(0.4, 0.15, 3000, 0.05); },
});
add({
  id: 'gator', icon: '🐊', x: 1650, y: 1530, w: 150, h: 60,
  draw(c, m, a) {
    c.strokeStyle = '#3d4a3a'; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath(); c.moveTo(1666, 1562); c.lineTo(1784, 1562); c.stroke();
    c.strokeStyle = '#1b2a1b'; c.lineWidth = 22; c.beginPath(); c.moveTo(1666, 1562); c.lineTo(1784, 1562); c.stroke(); c.lineCap = 'butt';
    const out = m.n > 0 && a < 4 ? Math.min(1, a / 0.4) : 0;
    em(c, '🐊', 1700 + out * 30 + wob(1.5, 4), 1564, 24, 0, true);
    circ(c, 1764, 1558, 1.5, '#ffd23f'); circ(c, 1770, 1558, 1.5, '#ffd23f');
    if (out > 0) txt(c, 'SEWER GATORS: CONFIRMED', 1725, 1538, 5.5, '#9dff7a', IMPACT, 'center', '#000');
  },
  click() { tone(90, 0.6, 'sawtooth', 0.3, 60); },
});
add({
  id: 'oldweb', icon: '🏛️', x: 2060, y: 1536, w: 180, h: 84,
  draw(c, m, a) {
    for (let i = 0; i < 4; i++) { const x = 2076 + i * 44; const h = [58, 40, 62, 30][i] ?? 40; R(c, x, 1616 - h, 14, h, '#8b8fa3'); R(c, x - 3, 1616 - h - 4, 20, 5, '#a3a7b8'); for (let y = 1616 - h + 6; y < 1612; y += 8) R(c, x + 3, y, 8, 1, '#6c7086'); }
    R(c, 2066, 1616, 170, 4, '#6c7086');
    const blink = Math.sin(T.now * 8) > 0;
    if (blink || !(m.n > 0 && a < 6)) txt(c, '<blink>', 2105, 1548, 6, '#ff5fa2', MONO);
    txt(c, '<marquee>', 2130 + ((T.now * (m.n > 0 && a < 6 ? 60 : 12)) % 90), 1570, 6, '#7df9ff', MONO);
    txt(c, 'RUINS OF THE OLD WEB', 2150, 1628, 5, '#c9c4d6', IMPACT);
    em(c, '🚧', 2224, 1606, 10);
  },
  click() { seq([60, 64, 67, 72, 67, 64], 0.1, 'square', 0.15); },
});
add({
  id: 'iceberg', icon: '🧊', x: 2476, y: 1532, w: 124, h: 86,
  draw(c, m, a) {
    frame(c, 2480, 1536, 116, 78, '#0b2a4a', '#c9c4d6');
    R(c, 2480, 1536, 116, 18, '#8ecae6');
    c.fillStyle = '#f1faee'; c.beginPath(); c.moveTo(2524, 1554); c.lineTo(2538, 1540); c.lineTo(2552, 1554); c.lineTo(2566, 1586); c.lineTo(2544, 1610); c.lineTo(2516, 1590); c.fill();
    const lv = ['cat pics', 'deep fried', 'surreal', 'e'];
    const open = m.n === 0 ? 1 : Math.min(4, Math.floor(a / 0.7) + 1);
    lv.forEach((l, i) => { if (i < open) txt(c, l, 2484, 1546 + i * 19, 4.6, i === 0 ? '#111' : '#bcd', MONO, 'left'); });
    txt(c, 'THE MEME ICEBERG', 2538, 1622, 5, '#c9c4d6', IMPACT);
  },
  click() { for (let i = 0; i < 4; i++) tone(500 - i * 110, 0.5, 'sine', 0.2, undefined, i * 0.7); },
});
add({
  id: 'rare', icon: '🧰', x: 3050, y: 1550, w: 120, h: 70,
  draw(c, m, a) {
    const open = m.n > 0 && a < 6;
    R(c, 3086, 1590, 48, 26, '#6b4a2e'); R(c, 3086, 1600, 48, 3, '#ffd23f'); R(c, 3107, 1596, 6, 9, '#ffd23f');
    c.save(); c.translate(3086, 1590); c.rotate(open ? -1.1 : 0); R(c, 0, -10, 48, 10, '#8d6e4f'); c.restore();
    if (open) { const g = c.createRadialGradient(3110, 1586, 0, 3110, 1586, 44); g.addColorStop(0, 'rgba(255,220,90,0.7)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.fillRect(3060, 1540, 100, 60);
      em(c, ['🐸', '🐈', '🐕', '🗿'][m.n % 4] ?? '🐸', 3110, 1574 - Math.min(1, a) * 8, 16); txt(c, 'RARE. DO NOT STEAL.', 3110, 1554, 6, '#ffd23f', IMPACT, 'center', '#000'); }
    else txt(c, '✕', 3110, 1578, 10, '#e63946', IMPACT);
  },
  click() { seq([72, 76, 79, 84, 88], 0.08, 'triangle', 0.2); },
});
// Close one and two more open, up to a point.
add({
  id: 'popup', icon: '🪟', x: 3640, y: 1540, w: 150, h: 84,
  draw(c, m, a) {
    const n = Math.min(4, 1 + m.n);
    const ads = ['HOT MAGMA IN YOUR AREA', 'YOU ARE THE 1,000,000th MOLE', 'DOWNLOAD MORE DIRT', 'ONE WEIRD ROCK'];
    for (let i = 0; i < n; i++) {
      const x = 3646 + i * 18; const y = 1546 + i * 11; const j = i === n - 1 && a < 0.3 ? wob(50, 1.5) : 0;
      R(c, x + j, y, 84, 34, '#c0c0c0'); R(c, x + 1 + j, y + 1, 82, 8, '#000080'); R(c, x + 75 + j, y + 2, 6, 6, '#c0c0c0'); txt(c, '×', x + 78 + j, y + 5, 5, '#000', 'sans-serif');
      txt(c, ads[i] ?? '', x + 42 + j, y + 17, 4.4, '#c1121f', IMPACT); R(c, x + 28 + j, y + 23, 28, 8, '#dcdcdc'); txt(c, 'CLICK', x + 42 + j, y + 27.5, 4, '#000', 'sans-serif');
    }
  },
  click(m) { tone(m.n > 4 ? 200 : 900, 0.08, 'square', 0.2); tone(m.n > 4 ? 150 : 1200, 0.08, 'square', 0.2, undefined, 0.1); },
});
add({
  id: 'oldgold', icon: '🥇', x: 4420, y: 1556, w: 100, h: 60,
  draw(c, m, a) {
    c.save(); c.shadowColor = '#ffd23f'; c.shadowBlur = m.n > 0 && a < 4 ? 14 : 4; em(c, '🪨', 4470, 1590, 30); c.restore();
    for (let i = 0; i < 4; i++) circ(c, 4458 + i * 8, 1584 + ((i * 7) % 10), 2.2, '#ffd23f');
    if (m.n > 0 && a < 4) txt(c, 'OLD, BUT GOLD', 4470, 1562, 6.5, '#ffd23f', IMPACT, 'center', '#000');
  },
  click() { sfx.ding(); },
});
// --- above ground ---
add({
  id: 'dish', icon: '📡', x: 1900, y: 236, w: 90, h: 58,
  draw(c, m, a) {
    em(c, '📡', 1940, 270, 34, m.n > 0 && a < 4 ? wob(3, 0.2) : 0);
    if (m.n > 0 && a < 4) { for (let i = 0; i < 3; i++) { const p = (a * 1.5 + i / 3) % 1; c.strokeStyle = `rgba(125,249,255,${1 - p})`; c.lineWidth = 1; c.beginPath(); c.arc(1954, 252, 6 + p * 30, -1.2, 0.2); c.stroke(); } bubble(c, a < 2 ? 'can you hear me now?' : 'good.', 1930, 236, 5.5); }
  },
  click() { tone(1000, 0.1, 'sine', 0.2); tone(1000, 0.1, 'sine', 0.2, undefined, 0.3); tone(1400, 0.2, 'sine', 0.2, undefined, 2); },
});
add({
  id: 'tubeman', icon: '🎈', x: 3460, y: 200, w: 60, h: 94,
  draw(c, m, a) {
    const en = m.n > 0 && a < 6 ? 2.2 : 1;
    R(c, 3478, 286, 24, 8, '#3a3b48');
    c.strokeStyle = '#e63946'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(3490, 286);
    let x = 3490; let y = 286;
    for (let i = 1; i <= 6; i++) { x += Math.sin(T.now * 5 * en + i * 0.9) * 5 * en; y -= 11; c.lineTo(x, y); }
    c.stroke();
    c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y + 22); c.lineTo(x + s * (16 + Math.sin(T.now * 9 * en + s) * 6), y + 12 + Math.cos(T.now * 7 * en + s) * 10); c.stroke(); }
    c.lineCap = 'butt';
    circ(c, x - 2, y + 2, 1.2, '#111'); circ(c, x + 2, y + 2, 1.2, '#111');
    if (m.n > 0 && a < 6) txt(c, 'WACKY WAVING', x, y - 12, 5.5, '#fff', IMPACT, 'center', '#000');
  },
  click() { noise(1.5, 0.2, 800); },
});
add({
  id: 'wifi', icon: '📶', x: 3506, y: 632, w: 88, h: 60,
  draw(c, m, a) {
    frame(c, 3510, 636, 80, 52, '#f4f1ea', '#222');
    em(c, '📶', 3524, 648, 10); txt(c, 'WIFI PASSWORD', 3558, 648, 6, '#111', IMPACT);
    const l = m.n % 3 === 0 ? ['is on the router.', 'the router is in', 'the locked room.'] : m.n % 3 === 1 ? ['the key is with', 'the manager.', '(a cat.)'] : ['hunter2', '', '(we all see *******)'];
    l.forEach((s, i) => txt(c, s, 3550, 660 + i * 8, 4.6, '#333', MONO));
    if (a < 0.3 && m.n > 0) R(c, 3510, 636, 80, 52, 'rgba(255,255,255,0.4)');
  },
  click() { tone(600, 0.06, 'sine', 0.2); tone(900, 0.06, 'sine', 0.2, undefined, 0.08); tone(1200, 0.06, 'sine', 0.2, undefined, 0.16); },
});
add({
  id: 'dogshaming', icon: '🐶', x: 2496, y: 552, w: 110, h: 48,
  draw(c, m, a) {
    em(c, '🐶', 2526, 578, 30, m.n > 0 && a < 3 ? -0.15 : 0);
    const s = ['I ate the QC report', 'I reposted my own meme', 'I pressed the button'];
    R(c, 2548, 566, 54, 24, '#f4f1ea'); c.strokeStyle = '#111'; c.lineWidth = 0.5; c.strokeRect(2548, 566, 54, 24);
    (s[m.n % 3] ?? '').split(' ').reduce<string[]>((r, w) => { if (r.length && (r[r.length - 1] + ' ' + w).length < 13) r[r.length - 1] += ' ' + w; else r.push(w); return r; }, []).forEach((l, i) => txt(c, l, 2575, 573 + i * 7, 5, '#111', COMIC));
  },
  click() { tone(500, 0.2, 'sine', 0.25, 300); tone(450, 0.3, 'sine', 0.25, 250, 0.25); },
});
add({
  id: 'selfie', icon: '🤳', x: 2896, y: 552, w: 100, h: 48,
  draw(c, m, a) {
    const on = m.n > 0 && a < 3;
    guy(c, 2930, 600, { s: 0.95, shirt: '#ff5fa2', face: on ? '😗' : undefined, ra: 2.3 });
    c.strokeStyle = '#8d99ae'; c.lineWidth = 1; c.beginPath(); c.moveTo(2938, 574); c.lineTo(2970, 556); c.stroke(); em(c, '📱', 2972, 556, 8);
    if (on && a < 0.15) R(c, 2896, 540, 100, 60, 'rgba(255,255,255,0.8)');
    if (on) txt(c, 'but first…', 2940, 552, 6, '#fff', COMIC, 'center', '#000');
  },
  click() { sfx.click(); noise(0.05, 0.3, 6000, 0.02, 'highpass'); },
});
add({
  id: 'prod', icon: '😰', x: 1936, y: 852, w: 130, h: 48,
  draw(c, m, a) {
    const on = m.n > 0 && a < 6;
    R(c, 1990, 880, 60, 4, '#6b4a2e'); R(c, 2004, 858, 34, 22, '#111'); 
    txt(c, on ? (a < 1.5 ? '$ rm -rf /prod'.slice(0, Math.floor(a * 10)) : 'memes: 0') : '$ _', 2007, 866, 3.6, on && a >= 1.5 ? '#e63946' : '#9dff7a', MONO, 'left');
    guy(c, 1966, 900, { s: 0.95, shirt: '#8ecae6', face: on && a > 1.5 ? '😰' : undefined, ra: 1.5 });
    if (on && a > 1.5) { em(c, '💧', 1976, 864 + ((a * 20) % 14), 5); bubble(c, a < 4 ? 'it was the\ntest database, right?' : '…right?', 1960, 852, 5); }
  },
  click() { for (let i = 0; i < 12; i++) tone(1400, 0.02, 'square', 0.1, undefined, i * 0.11); tone(200, 0.8, 'sawtooth', 0.25, 80, 1.5); },
});
