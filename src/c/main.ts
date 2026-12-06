// Goldberg's toy (meme) factory: one big animated cutaway to pan around and poke at.
import {
  H, IMPACT, R, T, W, audioOn, cam, clampCam, clamp, ctx, cv, drawFx, em, firework, flyTo, fx, ink, isMuted, setMuted, visible, minZoom, mood, resize, rnd, s2w, sfx, shake, txt, view,
} from './engine';
import { drawDark, drawSnow, drawWorld, lights } from './world';
import { S, ev, drawBelts, drawItems, drawTags, items, likeAt, order, prefill, updateLine } from './line';
import { G, type Meme, byId, clickAt, drawMemes, drawOne, foundCount, hit, memes, onFound, resetFound, total, trigger, waveAt } from './memes';
import './yard';
import './floor1';
import './floor2';
import './floor3';
import './under';
import './more';
import './more2';
import './more3';
import './more4';
import './more5';
import './more6';
import './more7';
import './more8';
import './holiday';
import './more9';
import './rewards';
import { keyTyped } from './secrets';

document.body.style.cssText = 'margin:0;overflow:hidden;background:#070a1f;touch-action:none;overscroll-behavior:none';
cv.style.cssText = 'display:block;width:100vw;height:100vh;touch-action:none;cursor:grab';

// ---------- found counter (the only HUD) ----------
const flying: { icon: string; x: number; y: number; t0: number }[] = [];
let chipPulse = -9;
onFound.push((m: Meme) => {
  flying.push({
    icon: m.icon,
    x: (m.x + m.w / 2 - cam.x) * cam.z + view.w / 2,
    y: (m.y + m.h / 2 - cam.y) * cam.z + view.h / 2,
    t0: T.now,
  });
  // every quarter of the hunt is celebrated over the roof
  const q = (n: number) => Math.floor((n * 4) / total());
  if (q(foundCount()) > q(foundCount() - 1)) {
    setTimeout(sfx.fanfare, 500);
    const mid = s2w(view.w / 2, view.h / 2);
    for (let i = 0; i < 7; i++) setTimeout(() => firework(mid.x + rnd(-260, 260) / cam.z, mid.y + rnd(-200, 60) / cam.z), 300 + i * 220);
  }
});
const chip = () => ({ x: 12, y: view.h - 46, w: 96, h: 34 });
const spk = () => ({ x: 132, y: view.h - 29, r: 16 });
const inSpk = (x: number, y: number) => { const s = spk(); return Math.hypot(x - s.x, y - s.y) <= s.r + 4; };
// start over: the first click arms it for three seconds, the second one forgets every find
const rst = () => ({ x: 170, y: view.h - 29, r: 16 });
const inRst = (x: number, y: number) => { const s = rst(); return Math.hypot(x - s.x, y - s.y) <= s.r + 4; };
let rstArmed = -9;
function startOver() {
  resetFound(); S.orders = 0;
  try { localStorage.removeItem('aos06c-orders'); } catch { /* private mode */ }
  sfx.sad(); chipPulse = T.now; rstArmed = -9;
}
function drawHud() {
  const c = ctx;
  const b = chip();
  const p = Math.max(0, 1 - (T.now - chipPulse) * 3);
  c.save();
  c.translate(b.x + b.w / 2, b.y + b.h / 2);
  c.scale(1 + p * 0.25, 1 + p * 0.25);
  c.fillStyle = 'rgba(10,8,24,0.82)';
  c.beginPath(); c.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 10); c.fill();
  c.strokeStyle = foundCount() === total() ? '#ffd23f' : '#ff5fa2'; c.lineWidth = 2; c.stroke();
  em(c, foundCount() === total() ? '🏆' : '🔎', -b.w / 2 + 18, 0, 16);
  txt(c, `${foundCount()}/${total()}`, 12, 1, 17, '#fff', IMPACT);
  c.restore();
  const s = spk();
  c.fillStyle = 'rgba(10,8,24,0.82)'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.5; c.stroke();
  em(c, isMuted() ? '🔇' : '🔊', s.x, s.y + 1, 15);
  const r = rst();
  const armed = T.now - rstArmed < 3;
  c.fillStyle = armed ? '#c8102e' : 'rgba(10,8,24,0.82)'; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 7); c.fill();
  c.strokeStyle = armed ? '#fff' : 'rgba(255,255,255,0.25)'; c.lineWidth = 1.5; c.stroke();
  if (armed) txt(c, '0?', r.x, r.y + 1, 15, '#fff', IMPACT);
  else em(c, '↺', r.x, r.y + 1, 17);
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i] as (typeof flying)[number];
    const k = (T.now - f.t0) / 0.9;
    if (k >= 1) { flying.splice(i, 1); chipPulse = T.now; continue; }
    const e = k * k * (3 - 2 * k);
    const x = f.x + (b.x + 18 - f.x) * e;
    const y = f.y + (b.y + b.h / 2 - f.y) * e - Math.sin(k * Math.PI) * 80;
    em(c, f.icon, x, y, 30 - 14 * e, k * 6);
  }
}

// ---------- input ----------
const ptrs = new Map<number, { x: number; y: number }>();
let moved = 0;
let pinch = 0;
let downAt = 0;
let userMoved = false;
let lastEmpty = { t: -9, x: 0, y: 0 };
let hintT = 6;
let resetTimer = 0;
const stopFly = () => { cam.tx = NaN; userMoved = true; };
let lastInput = performance.now();
let nextTour = 0;
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart'] as const) window.addEventListener(ev, () => { lastInput = performance.now(); }, { capture: true, passive: true });
cv.addEventListener('pointerdown', (e) => {
  audioOn();
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) {
    moved = 0; downAt = performance.now();
    if (inChip(e.clientX, e.clientY)) resetTimer = window.setTimeout(() => { if (ptrs.size === 1 && moved <= 6) { startOver(); downAt = 0; } }, 1500);
  }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y); moved = 99; }
  cam.vx = cam.vy = 0;
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) {
    const w = s2w(e.clientX, e.clientY);
    cv.style.cursor = hit(w.x, w.y) || inChip(e.clientX, e.clientY) || inSpk(e.clientX, e.clientY) || inRst(e.clientX, e.clientY) ? 'pointer' : 'grab';
    return;
  }
  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 1) {
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 6) {
      stopFly();
      cam.x -= dx / cam.z; cam.y -= dy / cam.z;
      cam.vx = -dx / cam.z / Math.max(T.dt, 0.008); cam.vy = -dy / cam.z / Math.max(T.dt, 0.008);
      cv.style.cursor = 'grabbing';
    }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    if (pinch > 0) zoomAt((a!.x + b!.x) / 2, (a!.y + b!.y) / 2, d / pinch);
    pinch = d;
    cam.x -= dx / 2 / cam.z; cam.y -= dy / 2 / cam.z;
  }
  clampCam();
});
const inChip = (x: number, y: number) => { const b = chip(); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; };
function up(e: PointerEvent) {
  const had = ptrs.delete(e.pointerId);
  window.clearTimeout(resetTimer);
  if (!had) return;
  cv.style.cursor = 'grab';
  if (ptrs.size === 0 && moved <= 6 && performance.now() - downAt < 600) {
    if (inSpk(e.clientX, e.clientY)) { setMuted(!isMuted()); if (!isMuted()) sfx.ding(); return; }
    if (inRst(e.clientX, e.clientY)) { if (T.now - rstArmed < 3) startOver(); else { rstArmed = T.now; sfx.ding(); } return; }
    if (inChip(e.clientX, e.clientY)) {
      const b = byId('board');
      if (b) flyTo(b.x + b.w / 2, b.y + b.h / 2 + 20, Math.min(2.2, view.w / 380));
      return;
    }
    const w = s2w(e.clientX, e.clientY);
    if (!clickAt(w.x, w.y) && !likeAt(w.x, w.y)) {
      // double click or double tap on nothing zooms in
      const now = performance.now();
      if (now - lastEmpty.t < 350 && Math.hypot(e.clientX - lastEmpty.x, e.clientY - lastEmpty.y) < 40) zoomAt(e.clientX, e.clientY, 1.8);
      lastEmpty = { t: now, x: e.clientX, y: e.clientY };
    }
  }
  if (moved <= 6) cam.vx = cam.vy = 0;
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
function zoomAt(sx: number, sy: number, f: number) {
  stopFly();
  const before = s2w(sx, sy);
  cam.z *= f;
  clampCam();
  const after = s2w(sx, sy);
  cam.x += before.x - after.x; cam.y += before.y - after.y;
  clampCam();
}
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
}, { passive: false });
const held = new Set<string>();
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey) return;
  audioOn();
  held.add(e.key);
  keyTyped(e.key);
  if (e.key === 'm' || e.key === 'M') setMuted(!isMuted());
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', (e) => held.delete(e.key));
window.addEventListener('blur', () => held.clear());
window.addEventListener('resize', resize);

// ---------- loop ----------
function update(dt: number) {
  const sp = 520 / cam.z;
  if (held.has('ArrowLeft')) { cam.x -= sp * dt; stopFly(); }
  if (held.has('ArrowRight')) { cam.x += sp * dt; stopFly(); }
  if (held.has('ArrowUp')) { cam.y -= sp * dt; stopFly(); }
  if (held.has('ArrowDown')) { cam.y += sp * dt; stopFly(); }
  if (held.has('+') || held.has('=')) zoomAt(view.w / 2, view.h / 2, 1 + dt * 1.5);
  if (held.has('-') || held.has('_')) zoomAt(view.w / 2, view.h / 2, 1 - dt * 1.5);
  if (!Number.isNaN(cam.tx)) {
    const k = 1 - Math.exp(-dt * 3.2);
    cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.z += (cam.tz - cam.z) * k;
    if (Math.abs(cam.tx - cam.x) < 1 && Math.abs(cam.ty - cam.y) < 1 && Math.abs(cam.tz - cam.z) < 0.01) cam.tx = NaN;
  } else if (ptrs.size === 0 && (Math.abs(cam.vx) > 2 || Math.abs(cam.vy) > 2)) {
    cam.x += cam.vx * dt; cam.y += cam.vy * dt;
    const d = Math.exp(-dt * 5);
    cam.vx *= d; cam.vy *= d;
  }
  // attract mode: left alone for a while, the camera wanders between memes not found yet
  if (performance.now() - lastInput > 45000 && T.now > nextTour && ptrs.size === 0) {
    const pool = memes.filter((m) => m.count && !m.found);
    const all = pool.length ? pool : memes.filter((m) => m.count);
    const m = all[Math.floor(Math.random() * all.length)];
    if (m) flyTo(m.x + m.w / 2, m.y + m.h / 2, Math.min(1.5, view.w / 420));
    nextTour = T.now + 9;
  }
  if (cam.roll !== 0) {
    cam.roll += dt * 5;
    if (cam.roll >= Math.PI * 2) cam.roll = 0;
  }
  shake.a *= Math.exp(-dt * 6);
  mood.party = foundCount() === total() || T.now < G.partyUntil;
  mood.panic = T.now < G.panicUntil;
  mood.freeze = T.now < G.freezeUntil;
  if (foundCount() === total() && Math.random() < dt * 1.2) firework(rnd(700, 4100), rnd(40, 240));
  clampCam();
  updateLine(dt);
  // now and then something not yet found twinkles
  hintT -= dt;
  if (hintT <= 0) {
    hintT = 3.5;
    const cand = memes.filter((m) => m.count && !m.found && m.w > 0 && (!m.enabled || m.enabled()) && visible(m.x, m.y, m.w, m.h, -10));
    const m = cand[Math.floor(Math.random() * cand.length)];
    if (m) {
      const px = m.x + m.w * (0.3 + Math.random() * 0.4);
      const py = m.y + m.h * (0.3 + Math.random() * 0.4);
      fx(1.1, (c, k) => { c.globalAlpha = Math.sin(k * Math.PI); em(c, '✨', px, py, 8 + 10 * Math.sin(k * Math.PI), k * 2); c.globalAlpha = 1; });
    }
  }
}

const prof = { n: 0, ms: { world: 0, memes: 0, front: 0, fx: 0 } };
function draw() {
  const c = ctx;
  const d = view.dpr;
  c.setTransform(d, 0, 0, d, 0, 0);
  c.fillStyle = '#070a1f';
  c.fillRect(0, 0, view.w, view.h);
  c.translate(view.w / 2, view.h / 2);
  if (cam.roll) c.rotate(cam.roll);
  if (shake.a > 0.2) c.translate((Math.random() - 0.5) * shake.a, (Math.random() - 0.5) * shake.a);
  c.scale(cam.z, cam.z);
  c.translate(-cam.x, -cam.y);
  const p0 = performance.now();
  drawWorld(c);
  const p1 = performance.now();
  drawBelts(c);
  drawMemes(c, 'back');
  const p2 = performance.now();
  drawItems(c);
  drawMemes(c, 'front');
  drawTags(c);
  drawDark(c);
  drawMemes(c, 'glow');
  // the wave front, while it sweeps
  const wk = (T.now - waveAt.t) / 4.5;
  if (wk > 0 && wk < 1) {
    const wx = wk * W;
    const g = c.createLinearGradient(wx - 120, 0, wx + 10, 0);
    g.addColorStop(0, 'rgba(255,210,63,0)'); g.addColorStop(1, 'rgba(255,210,63,0.22)');
    c.fillStyle = g; c.fillRect(wx - 120, 0, 130, H);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(wx + 8, 0, 2, H);
  }
  const p3 = performance.now();
  drawSnow(c);
  drawFx(c);
  const p4 = performance.now();
  prof.n++; prof.ms.world += p1 - p0; prof.ms.memes += p2 - p1; prof.ms.front += p3 - p2; prof.ms.fx += p4 - p3;
  if (T.now < G.glitchUntil) glitch();
  c.setTransform(d, 0, 0, d, 0, 0);
  if (T.now < G.friedUntil) {
    c.globalCompositeOperation = 'overlay';
    R(c, 0, 0, view.w, view.h, 'rgba(255,80,0,0.55)');
    c.globalCompositeOperation = 'source-over';
  }
  // zoomed out, everything is small: lift the exposure so the scene still reads
  const far = clamp((1.15 - cam.z) / 0.6, 0, 1);
  if (far > 0 && lights.on) {
    c.globalCompositeOperation = 'screen';
    R(c, 0, 0, view.w, view.h, `rgba(120,105,90,${0.34 * far})`);
    c.globalCompositeOperation = 'overlay';
    R(c, 0, 0, view.w, view.h, `rgba(255,245,225,${0.3 * far})`);
    c.globalCompositeOperation = 'source-over';
  }
  // the first hint: a hand over the dog in the yard, until something is found
  if (foundCount() === 0 && T.now > 4) {
    const m = byId('doge');
    if (m) {
      const x = (m.x + m.w / 2 - cam.x) * cam.z + view.w / 2;
      const y = (m.y + m.h - cam.y) * cam.z + view.h / 2;
      em(c, '👆', x, y + 14 + Math.abs(Math.sin(T.now * 4)) * 10, 26);
    }
  }
  drawHud();
}
function glitch() {
  const c = ctx;
  c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  for (let i = 0; i < 14; i++) {
    const y = Math.random() * view.h;
    const h = 4 + Math.random() * 30;
    const dx = (Math.random() - 0.5) * 80;
    c.drawImage(cv, 0, y * view.dpr, cv.width, h * view.dpr, dx, y, view.w, h);
  }
  R(c, 0, 0, view.w, view.h, `rgba(${Math.random() > 0.5 ? 255 : 0},0,${Math.random() > 0.5 ? 255 : 0},0.08)`);
  txt(c, 'coconut.jpg not found', view.w / 2, view.h / 2, 30, '#fff', '"Courier New", monospace', 'center', '#000');
}

let last = performance.now();
function frame(now: number) {
  T.dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  T.now += T.dt;
  update(T.dt);
  draw();
  requestAnimationFrame(frame);
}

resize();
prefill();
// the camera starts where the line starts: the crate of raw concepts in the yard
{
  // on a short screen (a phone on its side) zoom out a little, so the whole billboard clears the badge
  const z = clamp(Math.min(Math.sqrt(view.w * view.h) / 600, view.h / 420), Math.max(0.9, minZoom()), 1.7);
  cam.x = Math.min(470, view.w / 2 / z + 8); cam.y = 1200 - (view.h / z) * 0.5 + Math.min(84, (view.h / z) * 0.18); cam.z = z;
  clampCam();
}
void userMoved;
requestAnimationFrame(frame);

// test hook, used only by the play-through scripts
(window as unknown as { __c: unknown }).__c = {
  memes, cam, S, G, T, prof, ink, items, order, ev, hit, drawOne, total, foundCount, resetFound, trigger, byId, flyTo,
  goto(id: string, z = 2) { const m = byId(id); if (m) { cam.tx = NaN; cam.x = m.x + m.w / 2; cam.y = m.y + m.h / 2; cam.z = z; clampCam(); } },
  screen(id: string) {
    const m = byId(id);
    if (!m) return null;
    return { x: (m.x + m.w / 2 - cam.x) * cam.z + view.w / 2, y: (m.y + m.h / 2 - cam.y) * cam.z + view.h / 2 };
  },
};
