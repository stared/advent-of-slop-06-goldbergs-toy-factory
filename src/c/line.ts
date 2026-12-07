// The assembly line: items ride from node to node and are changed by the machines on the way.
import { type C2D, IMPACT, R, T, em, pick, rnd, sfx, tone, txt, visible, floatText, burst, firework } from './engine';
import { BR, floorY } from './world';
import { memes, nudge } from './memes';

export const BY1 = floorY(1) - 60;
export const BY2 = floorY(2) - 60;
export const BY3 = floorY(3) - 60;
export const SP = 40; // item size

export const S = {
  speed: 0, // 0..2
  loop: true,
  qc: true,
  ship: 0, // 0 rocket, 1 group chat, 2 aunt's wall
  fryer: true,
  jpeg: 1, // 0..2 extra passes
  stopUntil: -1,
  fried: false, // everything deep fried (secret)
  made: 0, shipped: 0, dead: 0, respects: 0,
  coffin: [] as string[],
  graves: [] as string[],
  rocket: 0, rocketT: -99, // loaded count, launch time
  /** Shipped minus dead, sampled every few seconds: what the stonks chart plots. */
  hist: [0] as number[],
  orders: 0, orderT: -99,
  chat: [] as HTMLCanvasElement[],
  aunt: [] as HTMLCanvasElement[],
};
/** When each machine last did its thing. */
export const ev = {
  photo: -9, press: -9, fry: -9, jpeg: -9, repost: -9, qc: -9, qcOk: true, ship: -9, wrap: -9, brain: -9, over9000: -9,
};
export const speedMul = () => [1, 2.2, 5][S.speed] ?? 1;
export const running = () => T.now > S.stopUntil;

export interface Item {
  emoji: string; bg: string; top: string; bot: string;
  word: string; wrapped: boolean;
  card: boolean; cap: boolean; fried: number; jpeg: number; reposts: number; brain: number; likes: number;
  x: number; y: number; to: string; wait: number; spr: HTMLCanvasElement; rot: number; gone?: boolean;
}
export const items: Item[] = [];

/** Raw concepts: what goes in at the start. An idea is not a meme yet. */
const RAW: [string, string, string][] = [
  ['🐈', '#f4a261', 'a cat'], ['🐕', '#e9c46a', 'a dog'], ['🐸', '#90be6d', 'a frog'], ['👨‍💼', '#a8c5e6', 'stock photo'], ['😢', '#c8b6ff', 'a feeling'],
  ['🥁', '#8ecae6', 'a bad pun'], ['🤷', '#ffd6a5', 'a vibe'], ['🦝', '#b7b7a4', 'chaos'], ['🐧', '#bde0fe', 'mondays'], ['👩‍💻', '#ffc8dd', 'a deadline'],
  ['🐐', '#d8e2dc', 'a scream'], ['😴', '#a2d2ff', 'nap time'], ['🐒', '#ddb892', 'monke'], ['🧸', '#e5989b', 'a toy'], ['🤔', '#cdb4db', 'a doubt'],
  ['☕', '#f9c74f', 'coffee'], ['🤖', '#a9def9', 'the future'], ['🧦', '#fec89a', 'a sock'], ['🎄', '#b5e48c', 'december'], ['🦙', '#f1e3d3', 'drama'],
  ['🎁', '#ffb703', 'a gift'], ['⛄', '#dff3ff', 'winter'], ['🕯️', '#ffe5b4', 'a light'], ['🥔', '#e6ccb2', 'a latke'], ['🦌', '#d4a373', 'a reindeer'],
];
const CAPS: [string, string][] = [
  ['I CAN HAS', 'CHEEZBURGER?'], ['MUCH WOW', 'VERY TOY'], ['TOP TEXT', 'BOTTOM TEXT'], ['ONE DOES NOT SIMPLY', 'SHIP ON TIME'],
  ['Y U NO', 'WORK'], ['NOT SURE IF TOY', 'OR MEME'], ['SUCH BELT', 'SO CONVEY'], ['IT IS', 'WEDNESDAY'],
  ['I HAVE NO IDEA', "WHAT I'M DOING"], ['INVISIBLE', 'FORKLIFT'], ['OH NO', 'ANYWAY'], ['KEEP CALM', 'AND REPOST'],
  ['MOM', "I'M A MEME"], ['HELLO', 'YES THIS IS DOG'], ['WAT', ''], ['IM IN UR FACTORY', 'MAKING UR MEMES'],
  ['O RLY?', 'YA RLY'], ['NOBODY:', 'ME:'], ['DO NOT WANT', ''], ['HAI', 'KTHXBYE'], ['SRSLY', ''], ['I MADE THIS', 'I MADE THIS?'],
  ['BRACE YOURSELVES', 'REPOSTS ARE COMING'], ['FIRST', ''], ['WHEN YOU', 'FACTORY'], ['ALL THE THINGS', '!!!'],
  ['HOW DO I', 'SHOT TOY'], ['ALL I WANT', 'IS MEMES'], ['HO HO', 'HODL'], ['IT IS', 'DECEMBER'], ['8 NIGHTS', '8 MEMES'], ['FRUITCAKE:', 'DO NOT WANT'], ['SILENT NIGHT', 'LOUD GROUP CHAT'], ['CHALLENGE', 'ACCEPTED'], ['EPIC', 'FAIL'], ['LIKE A', 'BOSS'],
];

export function renderItem(it: Item) {
  const n = SP * 2;
  const g = it.spr.getContext('2d') as C2D;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, n, n);
  g.scale(2, 2);
  if (!it.card) {
    // a raw concept: a thought, not a picture yet
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath(); g.roundRect(1, 2, SP - 2, SP - 12, 6); g.fill();
    g.beginPath(); g.arc(9, SP - 7, 3.5, 0, 7); g.fill(); g.beginPath(); g.arc(4, SP - 2, 2, 0, 7); g.fill();
    em(g, it.emoji, SP / 2, SP / 2 - 7, 13);
    txt(g, it.word.toUpperCase(), SP / 2, SP / 2 + 6, Math.min(8.5, 60 / it.word.length), '#12101c', IMPACT);
    return;
  }
  R(g, 0, 0, SP, SP, it.likes >= 3 ? '#ffd23f' : '#fff');
  R(g, 2, 2, SP - 4, SP - 4, it.bg);
  // a hint of a backdrop, like a stock photo
  R(g, 2, SP - 12, SP - 4, 10, 'rgba(0,0,0,0.12)');
  em(g, it.emoji, SP / 2, SP / 2 + 1, 22 + it.brain * 2);
  if (it.brain > 0) {
    g.globalAlpha = 0.5;
    for (let i = 0; i < it.brain * 4; i++) R(g, rnd(3, SP - 4), rnd(3, SP - 4), 1.5, 1.5, pick(['#7df9ff', '#fff', '#ff5fa2']));
    g.globalAlpha = 1;
  }
  if (it.fried > 0 || S.fried) {
    const f = Math.max(it.fried, S.fried ? 2 : 0);
    g.globalCompositeOperation = 'overlay';
    R(g, 2, 2, SP - 4, SP - 4, `rgba(255,70,0,${0.55 + 0.2 * f})`);
    g.globalCompositeOperation = 'color-dodge';
    R(g, 2, 2, SP - 4, SP - 4, `rgba(255,210,0,${0.15 * f})`);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 40 * f; i++) {
      R(g, rnd(2, SP - 3), rnd(2, SP - 3), 1, 1, pick(['#ff0', '#f00', '#fff', '#0ff', '#000']));
    }
    for (const ex of [SP / 2 - 5, SP / 2 + 5]) {
      const rg = g.createRadialGradient(ex, SP / 2 - 3, 0, ex, SP / 2 - 3, 6);
      rg.addColorStop(0, '#fff'); rg.addColorStop(0.3, 'rgba(255,40,0,0.9)'); rg.addColorStop(1, 'rgba(255,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(ex - 7, SP / 2 - 10, 14, 14);
      R(g, ex - 9, SP / 2 - 3.5, 18, 1, 'rgba(255,255,255,0.8)');
    }
    em(g, '😂', 7, SP - 8, 7); em(g, '👌', SP - 7, SP - 8, 7);
    if (f > 1) { em(g, '💯', SP - 8, 9, 7, 0.3); em(g, '🅱️', 8, 9, 7, -0.3); }
  }
  if (it.cap) {
    const cap = (s: string, y: number) => {
      if (!s) return;
      g.font = `8px ${IMPACT}`;
      const w = g.measureText(s).width;
      const size = Math.min(8, (8 * (SP - 6)) / w);
      txt(g, s, SP / 2, y, size, '#fff', IMPACT, 'center', '#000');
    };
    cap(it.top, 7);
    cap(it.bot, SP - 6);
  }
  if (it.reposts > 0) {
    g.globalCompositeOperation = 'saturation';
    R(g, 0, 0, SP, SP, `rgba(128,128,128,${Math.min(0.9, 0.35 * it.reposts)})`);
    g.globalCompositeOperation = 'source-over';
    g.save(); g.translate(SP / 2, SP / 2); g.rotate(-0.5);
    g.globalAlpha = 0.5;
    txt(g, 'REPOST '.repeat(it.reposts).trim(), 0, 0, 5, '#fff', IMPACT, 'center', '#000');
    g.restore(); g.globalAlpha = 1;
  }
  if (it.jpeg > 0) {
    const k = [80, 52, 38, 28, 20, 13, 8, 5][Math.min(7, it.jpeg)] ?? 5;
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = k;
    const tg = tmp.getContext('2d') as C2D;
    tg.drawImage(it.spr, 0, 0, k, k);
    for (let i = 0; i < it.jpeg * 2; i++) {
      tg.fillStyle = pick(['rgba(0,255,0,0.18)', 'rgba(255,0,255,0.18)', 'rgba(0,0,0,0.15)']);
      tg.fillRect(Math.floor(rnd(k)), Math.floor(rnd(k)), Math.ceil(k / 4), Math.ceil(k / 4));
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, n, n);
    g.drawImage(tmp, 0, 0, n, n);
    g.imageSmoothingEnabled = true;
  }
  if (it.wrapped) {
    // a wrapped meme gift: ribbon, bow and a tag
    g.setTransform(2, 0, 0, 2, 0, 0);
    R(g, SP / 2 - 2.5, 0, 5, SP, '#c1121f'); R(g, 0, SP / 2 - 2.5, SP, 5, '#c1121f');
    R(g, SP / 2 - 0.5, 0, 1, SP, '#ffd23f'); R(g, 0, SP / 2 - 0.5, SP, 1, '#ffd23f');
    em(g, '🎀', SP / 2, SP / 2, 15);
  }
}

interface Nd { x: number; y: number; arrive?: (it: Item) => number | void; next: (it: Item) => string | null }
const say = (it: Item, s: string, col = '#fff') => {
  if (visible(it.x - 50, it.y - 80, 100, 100)) floatText(it.x, it.y - SP - 6, s, { col, size: 9 });
};
const snd = (it: Item, f: () => void) => {
  if (visible(it.x - 50, it.y - 80, 100, 100, 0)) f();
};
export const N: Record<string, Nd> = {
  photo: {
    x: 760, y: BY1, next: () => 'press',
    arrive: (it) => { it.card = true; ev.photo = T.now; nudge('hidepain', 0.2); renderItem(it); snd(it, sfx.click); return 0.25; },
  },
  press: {
    x: 1500, y: BY1, next: () => 'fryer',
    arrive: (it) => {
      const c = pick(CAPS);
      it.top = c[0]; it.bot = c[1]; it.cap = true; ev.press = T.now;
      renderItem(it); snd(it, sfx.clunk);
      return 0.45;
    },
  },
  fryer: {
    x: 2100, y: BY1, next: () => 'brain',
    arrive: (it) => {
      if (!S.fryer) return 0;
      it.fried++; ev.fry = T.now; nudge('saltbae'); renderItem(it); snd(it, sfx.hiss);
      return 0.7;
    },
  },
  brain: {
    x: 3830, y: BY1, next: () => 'e1b',
    arrive: (it) => {
      if (Math.random() < 0.5) return 0;
      it.brain = Math.min(3, it.brain + 1); ev.brain = T.now; renderItem(it);
      return 0.3;
    },
  },
  e1b: { x: 4120, y: BY1, next: () => 'e1t' },
  e1t: { x: 4120, y: BY2, next: () => 'jpeg' },
  jpeg: {
    x: 3900, y: BY2, next: () => 'loopR',
    arrive: (it) => {
      if (S.jpeg === 0) return 0;
      it.jpeg += S.jpeg; ev.jpeg = T.now; renderItem(it); snd(it, () => sfx.zap());
      return 0.4;
    },
  },
  loopR: { x: 3450, y: BY2, next: () => 'loopL' },
  loopL: { x: 2550, y: BY2, next: (it) => (S.loop && it.reposts < 2 ? 'upL' : 'e2b') },
  upL: { x: 2550, y: BY2 - 130, next: () => 'upM' },
  upM: {
    x: 3000, y: BY2 - 130, next: () => 'upR',
    arrive: (it) => {
      it.reposts++; it.jpeg++; ev.repost = T.now; renderItem(it); say(it, 'REPOST', '#7df9ff'); snd(it, sfx.pop);
      return 0.3;
    },
  },
  upR: { x: 3450, y: BY2 - 130, next: () => 'loopR' },
  e2b: { x: 720, y: BY2, next: () => 'e2t' },
  e2t: { x: 720, y: BY3, next: () => 'qc' },
  qc: {
    x: 1500, y: BY3, next: (it) => (it.rot === 0 ? 'wrap' : 'chute'),
    arrive: (it) => {
      // as the line stands at first (one JPEG pass, two reposts) a meme comes here at 3: most pass, some do not. One pass more and none does
      const bad = S.qc && it.likes < 3 && Math.random() < (it.jpeg >= 4 ? 1 : it.jpeg === 3 ? 0.3 : 0.1);
      ev.qc = T.now; ev.qcOk = !bad;
      if (bad) { it.rot = 0.001; say(it, 'NO', '#ff4d4d'); snd(it, sfx.no); } else snd(it, sfx.yes);
      return 0.6;
    },
  },
  wrap: {
    x: 3310, y: BY3, next: () => 'ship',
    arrive: (it) => { it.wrapped = true; ev.wrap = T.now; nudge('elves'); renderItem(it); snd(it, sfx.pop); return 0.5; },
  },
  chute: { x: 1700, y: BY3, next: () => 'chuteB' },
  chuteB: {
    x: 1700, y: 1455, next: () => null,
    arrive: (it) => { S.coffin.push(it.emoji); S.dead++; snd(it, sfx.clunk); },
  },
  ship: { x: 3760, y: BY3, next: () => (['rk', 'chat', 'aunt'] as const)[S.ship] ?? 'rk' },
  rk: {
    x: BR + 150, y: BY3, next: () => null,
    arrive: (it) => { S.rocket++; S.shipped++; ev.ship = T.now; nudge('onedoesnot'); snd(it, sfx.pop); deliver(it, 0); },
  },
  chat: {
    x: 3880, y: 420, next: () => null,
    arrive: (it) => { S.chat.push(it.spr); if (S.chat.length > 3) S.chat.shift(); S.shipped++; ev.ship = T.now; nudge('onedoesnot'); snd(it, sfx.ding); deliver(it, 1); },
  },
  aunt: {
    x: 4070, y: 430, next: () => null,
    arrive: (it) => { S.aunt.push(it.spr); if (S.aunt.length > 6) S.aunt.shift(); S.shipped++; ev.ship = T.now; nudge('onedoesnot'); snd(it, sfx.pop); deliver(it, 2); },
  },
};

/** What a customer wants: where it goes and how it should be cooked. Each maps to one switch. */
export const WANTS: { label: string; icon: string; ok: (it: Item) => boolean }[] = [
  { label: 'DEEP FRIED', icon: '🍟', ok: (it) => it.fried > 0 },
  { label: 'NOT FRIED', icon: '🥗', ok: (it) => it.fried === 0 },
  { label: 'REPOSTED', icon: '♻️', ok: (it) => it.reposts > 0 },
  { label: 'FRESH OC', icon: '🌱', ok: (it) => it.reposts === 0 },
  { label: 'CRISPY JPEG', icon: '🧱', ok: (it) => it.jpeg >= 3 },
  { label: 'PRISTINE', icon: '✨', ok: (it) => it.jpeg === 0 },
  { label: 'VIRAL', icon: '🔥', ok: (it) => it.likes >= 3 },
];
try { S.orders = Number(localStorage.getItem('aos06c-orders')) || 0; } catch { /* private mode */ }
export const order = { dest: 1, want: 0, t: 0 };
/** Which switch settings the current order cannot be filled with. */
export const blocks = {
  fryer: () => (order.want === 0 && !S.fryer) || (order.want === 1 && S.fryer),
  loop: () => (order.want === 2 && !S.loop) || ((order.want === 3 || order.want === 5) && S.loop) || (order.want === 4 && !S.loop && S.jpeg < 2),
  jpeg: () => (order.want === 5 && S.jpeg > 0) || (order.want === 4 && S.jpeg === 0),
  ship: () => S.ship !== order.dest,
};
export const HOW = ['fryer on', 'fryer off', 'repost loop on', 'repost loop off', 'more jpeg, and repost', 'no jpeg, no repost', 'tap one on the belt 3 times'];
export const rank = () => (S.orders >= 10 ? 'CHIEF MEME OFFICER' : S.orders >= 6 ? 'SENIOR MEME OPERATOR' : S.orders >= 3 ? 'MEME OPERATOR' : 'UNPAID INTERN');
export function newOrder() {
  const w = order.want;
  while (order.want === w) order.want = Math.floor(Math.random() * WANTS.length);
  order.dest = Math.floor(Math.random() * 3);
  order.t = T.now;
}
function deliver(it: Item, dest: number) {
  if (dest !== order.dest || !WANTS[order.want]?.ok(it)) return;
  S.orders++; S.orderT = T.now;
  try { localStorage.setItem('aos06c-orders', String(S.orders)); } catch { /* private mode */ }
  say(it, 'ORDER FILLED', '#9dff7a');
  sfx.fanfare();
  burst(it.x, it.y, '⭐', 8, 10, 110);
  if (S.orders === 3 || S.orders === 6 || S.orders === 10) {
    floatText(3660, 300, `PROMOTED: ${rank()}`, { size: 12, col: '#ffd23f', dur: 4, vy: -8 });
    for (let i = 0; i < 5; i++) setTimeout(() => firework(3500 + Math.random() * 400, 120 + Math.random() * 120), i * 250);
  }
  newOrder();
}
let spawnT = 1;
/** 0 just after a concept came out of the crate, 1 when the next one is due: the yard chain plays to this. */
export const spawnPhase = () => 1 - Math.max(0, Math.min(1, spawnT / 5.2));
let histT = 0;
/** Whether the factory is doing better than a little while ago. */
export const stonks = () => (S.hist[S.hist.length - 1] ?? 0) >= (S.hist[Math.max(0, S.hist.length - 5)] ?? 0);
export function spawn(x = 200) {
  let r = pick(RAW);
  // what you have found becomes raw material: the factory starts making your memes
  const mine = memes.filter((m) => m.count && m.found);
  if (mine.length && Math.random() < 0.3) r = [pick(mine).icon, `hsl(${Math.floor(rnd(360))},70%,82%)`, 'a find'];
  const spr = document.createElement('canvas');
  spr.width = spr.height = SP * 2;
  const it: Item = {
    emoji: r[0], bg: r[1], word: r[2], wrapped: false, top: '', bot: '', card: false, cap: false, fried: 0, jpeg: 0, reposts: 0, brain: 0, likes: 0,
    x, y: BY1, to: 'photo', wait: 0, spr, rot: 0,
  };
  renderItem(it);
  items.push(it);
  S.made++;
  return it;
}
/** Fill the line as if it had been running for a while. */
export function prefill() {
  const order = ['photo', 'press', 'fryer', 'brain', 'e1b', 'e1t', 'jpeg', 'loopR', 'loopL', 'e2b', 'e2t', 'qc', 'wrap', 'ship'];
  let prev = { x: 200, y: BY1 };
  const fake = spawn(200);
  items.pop();
  for (const key of order) {
    const nd = N[key] as Nd;
    const d = Math.hypot(nd.x - prev.x, nd.y - prev.y);
    for (let s = 180; s < d; s += 330) {
      const it = spawn(prev.x + ((nd.x - prev.x) * s) / d);
      it.y = prev.y + ((nd.y - prev.y) * s) / d;
      it.to = key;
      // apply what the earlier machines would have done
      const done = order.indexOf(key);
      if (done > 0) it.card = true;
      if (done > 1) { const c = pick(CAPS); it.top = c[0]; it.bot = c[1]; it.cap = true; }
      if (done > 2) it.fried = 1;
      if (done > 6) it.jpeg = 1;
      if (done > 8 && Math.random() < 0.6) { it.reposts = 2; it.jpeg = 3; }
      if (done > 12) it.wrapped = true;
      renderItem(it);
    }
    prev = nd;
  }
  void fake;
}

export function updateLine(dt: number) {
  if (!running()) return;
  histT -= dt * speedMul();
  if (histT <= 0) { histT = 4; S.hist.push(S.shipped - S.dead * 1.5); if (S.hist.length > 24) S.hist.shift(); }
  const v = 62 * speedMul();
  spawnT -= dt * speedMul();
  if (spawnT <= 0 && items.length < 90) {
    spawnT = 5.2;
    spawn();
  }
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i] as Item;
    if (it.wait > 0) { it.wait -= dt * Math.min(2, speedMul()); continue; }
    const nd = N[it.to] as Nd;
    const dx = nd.x - it.x;
    const dy = nd.y - it.y;
    const d = Math.hypot(dx, dy);
    const falling = it.to === 'chuteB';
    const step = (falling ? 420 : v) * dt;
    if (falling) it.rot += dt * 6;
    if (d <= step) {
      it.x = nd.x; it.y = nd.y;
      it.wait = nd.arrive?.(it) ?? 0;
      const nx = nd.next(it);
      if (nx === null) { items.splice(i, 1); it.gone = true; } else it.to = nx;
    } else {
      it.x += (dx / d) * step;
      it.y += (dy / d) * step;
    }
  }
}

function belt(c: C2D, x0: number, x1: number, y: number, dir: number) {
  if (!visible(x0, y - 4, x1 - x0, 70)) return;
  R(c, x0, y, x1 - x0, 9, '#23242e');
  R(c, x0, y, x1 - x0, 2, '#4b4d5e');
  const off = running() ? ((T.now * 62 * speedMul() * dir) % 24 + 24) % 24 : 0;
  c.fillStyle = '#f2c230';
  for (let x = x0 + off - 24; x < x1; x += 24) {
    if (x < x0 || x > x1 - 6) continue;
    c.fillRect(x, y + 3, 6, 3);
  }
  for (let x = x0 + 30; x < x1; x += 120) {
    R(c, x, y + 9, 4, 51, '#3a3b48');
    R(c, x - 4, y + 56, 12, 4, '#3a3b48');
  }
}
function lift(c: C2D, x: number, y0: number, y1: number, down = false) {
  if (!visible(x - 30, y1 - 60, 60, y0 - y1 + 80)) return;
  R(c, x - 26, y1 - 50, 4, y0 - y1 + 60, '#3a3b48');
  R(c, x + 22, y1 - 50, 4, y0 - y1 + 60, '#3a3b48');
  const off = running() ? (T.now * 62 * speedMul()) % 40 : 0;
  for (let y = y0 - (down ? 40 - off : off); y > y1 - 40; y -= 40) R(c, x - 22, y, 44, 3, '#f2c230');
  em(c, down ? '⬇️' : '⬆️', x, y1 - 62, 12);
}
export function drawBelts(c: C2D) {
  belt(c, 150, 4146, BY1, 1);
  belt(c, 694, 4146, BY2, -1);
  belt(c, 2524, 3476, BY2 - 130, 1);
  belt(c, 694, BR + 160, BY3, 1);
  lift(c, 4120, BY1, BY2);
  lift(c, 720, BY2, BY3);
  lift(c, 2550, BY2, BY2 - 130);
  lift(c, 3450, BY2, BY2 - 130, true);
  chain(c);
  // glass chute for the rejects, from quality control down to the basement
  if (visible(1680, BY3, 40, 1000)) {
    R(c, 1682, BY3 + 9, 36, 1455 - BY3 - 40, 'rgba(160,220,255,0.13)');
    R(c, 1682, BY3 + 9, 2, 1455 - BY3 - 40, 'rgba(200,240,255,0.5)');
    R(c, 1716, BY3 + 9, 2, 1455 - BY3 - 40, 'rgba(200,240,255,0.5)');
    for (let y = BY3 + 80; y < 1400; y += 150) R(c, 1680, y, 40, 4, '#555a66');
  }
}
/**
 * The chain reaction inside: every picture on the line has a marble rolling on the rail under it. At each stop the marble
 * knocks a row of dominoes, the last domino throws a lever, and the lever swings the thing that does the work.
 */
const pulse = (t: number, a: number, b: number) => (t < a || t > b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
const since = (k: 'photo' | 'press' | 'fry' | 'brain' | 'jpeg' | 'repost' | 'qc' | 'wrap' | 'ship') => T.now - ev[k];
function chain(c: C2D) {
  // the rails
  for (const [x0, x1, y] of [[200, 4120, BY1], [720, 4120, BY2], [720, 3760, BY3]] as const) {
    if (!visible(x0, y, x1 - x0, 40)) continue;
    R(c, x0, y + 31, x1 - x0, 1.5, '#c9a227');
    for (let x = x0 + 60; x < x1; x += 120) R(c, x - 0.5, y + 9, 1, 22, '#8a6f1c');
  }
  // one marble under every item: it is what carries the reaction from one stop to the next
  for (const it of items) {
    if (it.y !== BY1 && it.y !== BY2 && it.y !== BY3) continue;
    if (!visible(it.x - 6, it.y + 20, 12, 14)) continue;
    R(c, it.x - 3, it.y + 26, 6, 5, '#e63946'); R(c, it.x - 2, it.y + 25, 4, 7, '#e63946'); R(c, it.x - 1.5, it.y + 26.5, 1.5, 1.5, '#ffd6d6');
  }
  let t: number; let k: number;
  // 2 PICTURE: the marble treads on the tail of a long cat, the cat stretches all the way up and its paw presses the shutter
  if (visible(700, BY1 - 100, 120, 140)) {
    t = since('photo'); k = Math.min(1, pulse(t, 0, 1.6) * 1.6);
    const x = 728; const top = BY1 + 20 - k * 92;
    R(c, x - 14, BY1 + 27, 14, 3, '#f4f1ea'); // the tail on the rail
    R(c, x, top, 9, BY1 + 31 - top, '#f4f1ea'); R(c, x, top, 2, BY1 + 31 - top, '#d9d4c7');
    R(c, x - 1, top - 8, 11, 9, '#f4f1ea'); R(c, x - 1, top - 11, 3, 3, '#f4f1ea'); R(c, x + 7, top - 11, 3, 3, '#f4f1ea');
    R(c, x + 1.5, top - 5, 2, 2, '#12101c'); R(c, x + 6, top - 5, 2, 2, '#12101c'); R(c, x + 3.5, top - 2.5, 2, 1.2, '#e5989b');
    R(c, x + 9, top + 3, 8, 3, '#f4f1ea'); // the paw
    R(c, x + 14, BY1 - 78, 14, 10, '#2c2d38'); R(c, x + 18, BY1 - 81, 5, 3, '#e63946'); R(c, x + 24, BY1 - 76, 5, 6, '#7df9ff'); R(c, x + 20, BY1 - 68, 2, 68, '#3a3b48');
    if (t > 0.45 && t < 0.7) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(x + 29, BY1 - 73); c.lineTo(x + 70, BY1 - 44); c.lineTo(x + 70, BY1 - 4); c.fill(); }
  }
  // 3 CAPTION: a Saint Nicholas boot swings on its lace and kicks the TOP TEXT machine; the machine stamps, and its BOTTOM TEXT plate bats the marble on
  if (visible(1440, BY1 - 100, 130, 140)) {
    t = since('press'); k = pulse(t, 0, 0.5);
    R(c, 1452, BY1 - 92, 2, 92, '#6b4a2e'); R(c, 1452, BY1 - 92, 22, 2, '#6b4a2e');
    c.save(); c.translate(1472, BY1 - 90); c.rotate(-0.9 + k * 1.5); R(c, -0.5, 0, 1, 22, '#c9c4d6'); em(c, '🥾', 0, 28, 12); c.restore();
  }
  // 4 DEEP FRY: the flare of the fryer pops a cork, the cork rings the bell on the far side
  if (visible(2060, BY1 - 110, 130, 150)) {
    t = since('fry');
    R(c, 2132, BY1 - 52, 8, 22, '#1f7a4d'); R(c, 2134, BY1 - 60, 4, 8, '#1f7a4d'); R(c, 2128, BY1 - 30, 16, 2, '#6b4a2e'); R(c, 2135, BY1 - 28, 2, 28, '#6b4a2e');
    for (let i = 0; i < 4; i++) { const f = pulse(t, i * 0.04, 0.5 + i * 0.04) * (14 + i * 3); R(c, 2108 + i * 5, BY1 - 44 - f, 4, f, i % 2 ? '#ffd23f' : '#ff9f1c'); }
    const q = t < 0.3 || t > 1.5 ? 0 : (t - 0.3) / 0.5;
    if (q > 0 && q < 1) R(c, 2134 + q * 26, BY1 - 64 - Math.sin(q * 3.14) * 30 - q * 22, 4, 5, '#d4a373'); else if (q === 0) R(c, 2134, BY1 - 64, 4, 5, '#d4a373');
    R(c, 2168, BY1 - 100, 2, 100, '#6b4a2e'); R(c, 2154, BY1 - 100, 16, 2, '#6b4a2e');
    em(c, '🔔', 2158, BY1 - 88, 11, pulse(t, 0.8, 1.6) * Math.sin(t * 30) * 0.5);
  }
  // 5 OVERTHINK: the chart arrow climbs and pushes the lever up
  if (visible(3740, BY1 - 110, 130, 150)) {
    t = since('brain'); k = Math.min(1, pulse(t, 0, 2) * 2);
    c.strokeStyle = '#ff9f1c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(3756, BY1 - 8);
    const pts = [[8, -8], [14, -4], [24, -20], [30, -14], [42, -34]] as const;
    const nn = Math.ceil(k * pts.length);
    for (let i = 0; i < nn; i++) { const p = pts[i]; if (p) c.lineTo(3756 + p[0], BY1 - 8 + p[1] * (i === nn - 1 ? k * pts.length - i : 1)); }
    c.stroke();
    if (k > 0.95) { R(c, 3794, BY1 - 48, 8, 3, '#ff9f1c'); R(c, 3799, BY1 - 51, 3, 9, '#ff9f1c'); }
    c.save(); c.translate(3806, BY1 - 56); c.rotate(0.5 - (k > 0.9 ? 1 : 0)); R(c, -1, -1, 18, 2, '#8d99ae'); R(c, 15, -3, 5, 6, '#e63946'); c.restore(); R(c, 3805, BY1 - 56, 2, 56, '#3a3b48');
    // the lever closes the circuit: sparks run up the wire into the jar, and the brain itself flares and thinks the picture over
    R(c, 3824, BY1 - 70, 1.5, 14, '#c9a227'); R(c, 3824, BY1 - 71, 40, 1.5, '#c9a227'); R(c, 3863, BY1 - 82, 1.5, 12, '#c9a227');
    if (k > 0.9) for (let i = 0; i < 4; i++) { const u = ((t * 3 + i * 0.25) % 1) * 66; const px = u < 14 ? 3824 : u < 54 ? 3824 + (u - 14) : 3863; const py = u < 14 ? BY1 - 56 - u : u < 54 ? BY1 - 71 : BY1 - 71 - (u - 54); R(c, px - 1.5, py - 1.5, 4, 4, i % 2 ? '#fff' : '#7df9ff'); }
  }
  // 6 JPEG: the machine shakes one of its own grey blocks loose; the block falls on the picture and breaks it into more blocks, then is winched back
  if (visible(3780, BY2 - 110, 130, 150)) {
    t = since('jpeg'); k = pulse(t, 0, 0.6);
    R(c, 3828, BY2 - 80, 16, 3, '#3a3b48'); R(c, 3835, BY2 - 78, 1.5, k * 44, '#c9c4d6');
    R(c, 3828, BY2 - 78 + k * 44, 16, 18, '#6a637a'); R(c, 3828, BY2 - 78 + k * 44, 16, 3, '#7d7690'); R(c, 3832, BY2 - 72 + k * 44, 3, 3, '#ffd23f'); R(c, 3838, BY2 - 72 + k * 44, 3, 3, '#ffd23f');
    if (t > 0.25 && t < 0.9) for (let i = 0; i < 6; i++) { const d = (t - 0.25) * 60; R(c, 3830 + Math.cos(i * 1.05) * d, BY2 - 24 - Math.abs(Math.sin(i * 1.05)) * d * 0.6, 4, 4, ['#ff5fa2', '#7df9ff', '#ffd23f'][i % 3] ?? '#fff'); }
  }
  // REPOST: every repost gives the treadwheel a shove, and the parrot in it says the same thing again
  if (visible(2940, BY2 - 250, 130, 130)) {
    t = since('repost'); const ang = t < 3 ? (1 - Math.pow(1 - Math.min(1, t / 3), 3)) * 9 : 0;
    const cx = 3066; const cy = BY2 - 196;
    c.save(); c.translate(cx, cy); c.rotate(ang);
    for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); R(c, -2, 13, 4, 5, '#8d99ae'); R(c, -0.5, 0, 1, 14, '#5a5c6e'); }
    c.restore(); R(c, cx - 1, cy, 2, 70, '#3a3b48');
    em(c, '🦜', cx, cy + 3, 10, 0, t < 3 && Math.sin(t * 12) > 0);
  }
  // 7 QC: two arms. The one with the flat palm flicks a bad meme down the chute, the pointing one waves a good one through
  if (visible(1440, BY3 - 100, 140, 140)) {
    t = since('qc'); k = pulse(t, 0, 0.6);
    R(c, 1466, BY3 - 96, 4, 96, '#3a3b48');
    c.save(); c.translate(1470, BY3 - 78); c.rotate(ev.qcOk ? 0 : k * 0.9); R(c, 0, -3, 20, 6, '#e76f51'); R(c, 20, -8, 4, 16, '#a0673a'); c.restore();
    c.save(); c.translate(1470, BY3 - 60); c.rotate(ev.qcOk ? -k * 0.5 : 0); R(c, 0, -3, 20, 6, '#e76f51'); R(c, 20, -3, 6, 6, '#a0673a'); R(c, 26, -2, 7, 3, '#a0673a'); c.restore();
    R(c, 1458, BY3 - 100, 20, 6, t < 1 ? (ev.qcOk ? '#9dff7a' : '#ff4d4d') : '#5a5c6e');
  }
  // 8 GIFT WRAP: the ribbon spool swings down over the box
  if (visible(3270, BY3 - 100, 100, 140)) {
    t = since('wrap'); k = pulse(t, 0, 0.8);
    c.save(); c.translate(3311, BY3 - 86); c.rotate(Math.sin(t * 9) * 0.3 * k); R(c, -0.5, 0, 1, 16 + k * 14, '#c1121f'); em(c, '🎀', 0, 22 + k * 14, 11); c.restore();
  }
  // 9 SHIP: the skeleton on the shelf has waited so long that it falls over; its skull lands on the plunger and the hatch opens
  if (visible(3690, BY3 - 110, 130, 150)) {
    t = since('ship'); k = Math.min(1, pulse(t, 0, 2.4) * 3);
    R(c, 3712, BY3 - 62, 30, 3, '#6b4a2e'); R(c, 3712, BY3 - 59, 3, 59, '#6b4a2e');
    c.save(); c.translate(3736, BY3 - 62); c.rotate(k * 1.45);
    R(c, -5, -14, 3, 14, '#e9e4d4'); R(c, 0, -14, 3, 14, '#e9e4d4'); R(c, -6, -28, 10, 14, '#3a3b48'); for (let i = 0; i < 3; i++) R(c, -5, -26 + i * 4, 8, 1.5, '#e9e4d4');
    R(c, -6, -39, 10, 10, '#e9e4d4'); R(c, -4, -36, 2.5, 3, '#12101c'); R(c, 0.5, -36, 2.5, 3, '#12101c'); R(c, -3, -31, 5, 1, '#12101c');
    c.restore();
    R(c, 3772, BY3 - 60 + k * 8, 8, 3, '#e63946'); R(c, 3775, BY3 - 57 + k * 8, 2, 14 - k * 8, '#8d99ae'); R(c, 3768, BY3 - 43, 16, 5, '#3a3b48');
    c.save(); c.translate(3784, BY3 - 40); c.rotate(-k * 1.2); R(c, 0, -1.5, 22, 3, '#ffd23f'); c.restore();
  }
}
export function drawTags(c: C2D) {
  // one line, numbered start to end: what happens to a concept at each stop
  const tags: [number, number, string][] = [[200, BY1, 'CONCEPT'], [760, BY1, 'PICTURE'], [1316, BY1, 'CAPTION'], [N.fryer?.x ?? 2100, BY1, 'DEEP FRY'], [N.brain?.x ?? 3700, BY1, 'OVERTHINK'], [N.jpeg?.x ?? 3900, BY2, 'JPEG'], [3000, BY2 - 130, 'REPOST'], [1500, BY3, 'QC'], [3310, BY3, 'GIFT WRAP'], [3760, BY3, 'SHIP']];
  tags.forEach(([x, y, label], i) => {
    if (!visible(x - 40, y, 80, 30)) return;
    c.font = `5.5px ${IMPACT}`;
    const w = c.measureText(label).width + 20;
    c.fillStyle = '#12101c'; c.beginPath(); c.roundRect(x - w / 2, y + 11, w, 11, 5.5); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x - w / 2 + 6, y + 16.5, 5, 0, 7); c.fill();
    txt(c, String(i + 1), x - w / 2 + 6, y + 17, 6.5, '#12101c', IMPACT);
    txt(c, label, x + 5, y + 17, 5.5, '#ffd23f', IMPACT);
  });
}
export function drawItems(c: C2D) {
  for (const it of items) {
    if (!visible(it.x - SP, it.y - SP, SP * 2, SP * 2, 10)) continue;
    const bob = it.card ? 0 : Math.abs(Math.sin(T.now * 6 + it.x * 0.05)) * 3;
    if (it.rot !== 0 && it.to === 'chuteB') {
      c.save(); c.translate(it.x, it.y - SP / 2); c.rotate(it.rot);
      c.drawImage(it.spr, -SP / 2, -SP / 2, SP, SP);
      c.restore();
    } else c.drawImage(it.spr, it.x - SP / 2, it.y - SP - bob, SP, SP);
  }
}
/** Upvote the item under the pointer; three upvotes make it viral: gold frame, and quality control waves it through. */
export function likeAt(wx: number, wy: number) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i] as Item;
    if (Math.abs(wx - it.x) > SP / 2 + 3 || wy > it.y + 3 || wy < it.y - SP - 3) continue;
    it.likes++;
    tone(500 + it.likes * 120, 0.1, 'square', 0.2, 900 + it.likes * 120);
    floatText(it.x, it.y - SP - 4, it.likes === 3 ? 'VIRAL!' : '+1', { size: it.likes === 3 ? 12 : 9, col: it.likes >= 3 ? '#ffd23f' : '#ff7b00' });
    if (it.likes === 3) { burst(it.x, it.y - SP / 2, ['⬆️', '❤️', '🔥'], 10, 10, 60); sfx.yes(); renderItem(it); }
    return true;
  }
  return false;
}
/** Re-render every item, for when a global look changes. */
export function rerenderAll() {
  for (const it of items) renderItem(it);
}
export { burst };
