// Key sequences, each with a thing in the world that does the same for people without a keyboard.
import { IMPACT, MONO, R, T, cam, em, floatText, seq, sfx, tone, txt, view, s2w } from './engine';
import { G, add, byId, markFound, trigger, wave } from './memes';
import { items, renderItem, rerenderAll, S } from './line';

const SEQ = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
const GLYPH = ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'];
let step = 0; // how far into the code the arcade cabinet is

function deepFry() {
  markFound('konami');
  S.fried = true; G.friedUntil = T.now + 12;
  rerenderAll();
  setTimeout(() => { S.fried = false; rerenderAll(); }, 12000);
  seq([60, 62, 64, 65, 67, 69, 71, 72], 0.06, 'square', 0.3);
  const m = s2w(view.w / 2, view.h / 2);
  floatText(m.x, m.y, '👌😂 DEEP FRIED MODE 💯🔥', { size: 22 / cam.z + 8, dur: 3, col: '#ffd23f' });
}
function roll() {
  if (cam.roll === 0) cam.roll = 0.001;
  sfx.wow();
}

add({
  id: 'konami', icon: '🕹️', x: 966, y: 848, w: 40, h: 52,
  draw(c, m, a) {
    R(c, 972, 852, 28, 48, '#3a0ca3'); R(c, 972, 852, 28, 5, '#f72585'); R(c, 975, 859, 22, 16, '#03130a');
    R(c, 972, 878, 28, 6, '#4361ee'); R(c, 978, 876, 2, 4, '#e63946'); R(c, 989, 879, 3, 3, '#ffd23f'); R(c, 994, 879, 3, 3, '#9dff7a');
    if (m.found && a > 3) em(c, '👌', 986, 867, 9);
    else for (let i = 0; i < 3; i++) {
      const k = step + i - 1;
      if (k >= 0 && k < 10) txt(c, GLYPH[k] ?? '', 979 + i * 7, 867, i === 1 ? 9 : 6, i === 1 ? '#4dff6a' : '#1f7a33', MONO);
    }
    if (a < 0.2) R(c, 975, 859, 22, 16, 'rgba(77,255,106,0.4)');
  },
  click(m) {
    tone(400 + step * 60, 0.08, 'square', 0.25);
    step++;
    if (step < 10) { m.hold = true; return; }
    step = 0;
    deepFry();
  },
});
add({
  id: 'barrel', icon: '🛢️', x: 3776, y: 1452, w: 48, h: 48,
  draw(c, _m, a) {
    em(c, '🛢️', 3800, 1478, 30, a < 1.3 ? a * 9.6 : 0);
    if (a < 3) txt(c, 'DO A BARREL ROLL', 3800, 1446, 8, '#fff', IMPACT, 'center', '#000');
  },
  click() { roll(); },
});

const keys: string[] = [];
export function keyTyped(k: string) {
  const key = k.length === 1 ? k.toLowerCase() : k;
  keys.push(key);
  if (keys.length > 24) keys.shift();
  const word = keys.filter((x) => x.length === 1).join('');
  if (key === 'f') {
    const f = byId('f');
    if (f) trigger(f);
  }
  if (keys.slice(-10).join(',') === SEQ.join(',')) {
    step = 0;
    deepFry();
    keys.length = 0;
  }
  for (const [w, e] of [['doge', '🐕'], ['cat', '🐈'], ['frog', '🐸'], ['toy', '🧸']] as const) {
    if (!word.endsWith(w)) continue;
    // every meme on the line becomes that
    for (const it of items) { it.emoji = e; renderItem(it); }
    sfx.wow();
    const m = s2w(view.w / 2, view.h / 2);
    floatText(m.x, m.y, `ALL ${w.toUpperCase()}`, { size: 16 / cam.z + 6, dur: 2, col: '#ffd23f' });
    keys.length = 0;
  }
  const say = (t: string) => { const m = s2w(view.w / 2, view.h / 2); floatText(m.x, m.y, t, { size: 16 / cam.z + 6, dur: 2, col: '#ffd23f' }); keys.length = 0; };
  if (word.endsWith('party')) { G.partyUntil = T.now + 10; sfx.fanfare(); say('PARTY HARD'); }
  if (word.endsWith('wave')) { wave(0.3); sfx.wow(); say('~ THE WAVE ~'); }
  if (word.endsWith('stonks')) { S.shipped += 100; S.hist.push(S.shipped); sfx.yes(); say('STONKS ↗'); }
  if (word.endsWith('nice')) { G.greenUntil = T.now + 8; sfx.yes(); say('NICE.'); }
  if (word.endsWith('roll') || word.endsWith('barrel')) {
    roll();
    markFound('barrel');
    const b = byId('barrel');
    if (b) b.t = T.now;
    keys.length = 0;
  }
}
