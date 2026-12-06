import type { Dir, Grid, Kind, Level, Tile, Toy } from './sim';

const grid = (w: number, h: number): Grid => ({
  w,
  h,
  tiles: Array.from({ length: w * h }, (): Tile => ({ t: 'empty' })),
  parent: null,
});
const put = (g: Grid, x: number, y: number, t: Tile): void => {
  g.tiles[y * g.w + x] = { ...t, lock: true };
};
const walls = (g: Grid, cells: [number, number][]): void => cells.forEach(([x, y]) => put(g, x, y, { t: 'wall' }));
const toy = (kind: Kind, color: number, e = 0, inner: Toy | null = null): Toy => ({ kind, color, e, inner });
const src = (d: Dir, kind: Kind, color: number, period: number, count: number, start = 0, e = 0): Tile => ({
  t: 'src',
  d,
  kind,
  color,
  period,
  count,
  start,
  e,
});

/** 1. Belts: through the red painter, around the wall. */
function belts(): Level {
  const g = grid(9, 7);
  put(g, 0, 3, src(0, 'bear', 0, 3, 8));
  put(g, 4, 1, { t: 'paint', d: 0, color: 1 });
  walls(g, [[4, 2], [4, 3], [4, 4], [4, 5], [4, 0], [6, 3], [7, 3]]);
  put(g, 8, 5, { t: 'sink' });
  return { grids: [g], day: 32, order: toy('bear', 1), need: 3 };
}

/** 2. A box: the blue painter is inside it. */
function box(): Level {
  const g = grid(9, 7);
  const h = grid(5, 5);
  put(g, 0, 3, src(0, 'robot', 0, 3, 8));
  put(g, 4, 3, { t: 'box', g: 1 });
  put(g, 8, 3, { t: 'sink' });
  walls(g, [[4, 0], [4, 1], [4, 5], [4, 6]]);
  put(h, 2, 1, { t: 'paint', d: 0, color: 2 });
  walls(h, [[2, 2], [2, 3]]);
  return { grids: [g, h], day: 36, order: toy('robot', 2), need: 3 };
}

/** 3. A box that holds the room it stands in: every pass halves the toy. */
function droste(): Level {
  const g = grid(7, 7);
  put(g, 3, 3, { t: 'box', g: 0 });
  put(g, 0, 0, src(1, 'bear', 5, 4, 6));
  put(g, 6, 6, { t: 'sink' });
  walls(g, [[5, 1], [1, 6]]);
  return { grids: [g], day: 44, order: toy('bear', 5, 2), need: 2 };
}

/** 4. The other way: a toy that leaves the room through a door comes out of the box twice as big. */
function giant(): Level {
  const g = grid(7, 7);
  put(g, 3, 3, { t: 'box', g: 0 });
  put(g, 1, 1, src(0, 'duck', 4, 5, 5));
  put(g, 1, 5, { t: 'sink' });
  walls(g, [[5, 5], [0, 6]]);
  return { grids: [g], day: 40, order: toy('duck', 4, -1), need: 2 };
}

/** 5. Matryoshka: a half-size doll goes inside a full one. */
function matryoshka(): Level {
  const g = grid(7, 7);
  put(g, 3, 3, { t: 'box', g: 0 });
  put(g, 0, 1, src(0, 'doll', 1, 4, 5));
  put(g, 0, 5, src(0, 'doll', 2, 4, 5));
  put(g, 5, 2, { t: 'nest', d: 1 });
  put(g, 5, 6, { t: 'sink' });
  walls(g, [[6, 0]]);
  return { grids: [g], day: 44, order: toy('doll', 1, 0, toy('doll', 2, 1)), need: 2 };
}

/** 6. The day is too short: the toy has to be delivered before it is painted. */
function time(): Level {
  const g = grid(9, 7);
  put(g, 0, 1, src(0, 'robot', 0, 4, 2));
  put(g, 7, 1, { t: 'paint', d: 0, color: 3 });
  put(g, 0, 5, { t: 'sink' });
  put(g, 8, 3, { t: 'tin', k: 10, pair: 0 });
  put(g, 4, 5, { t: 'tout', d: 2, pair: 0 });
  walls(g, [[3, 3], [4, 3], [5, 3]]);
  return { grids: [g], day: 16, order: toy('robot', 3), need: 2 };
}

/**
 * 7. The grandfather: the finished doll comes back out of the portal right onto the straight way to the machine
 * that makes it. If it gets there first it jams the machine and is never made. The red doll has to go around.
 */
function grandfather(): Level {
  const g = grid(9, 5);
  put(g, 0, 1, src(0, 'doll', 1, 99, 1, 2));
  put(g, 4, 1, { t: 'nest', d: 0 });
  put(g, 4, 3, src(3, 'doll', 2, 99, 1, 0, 1));
  put(g, 4, 2, { t: 'belt', d: 3 });
  put(g, 5, 1, { t: 'belt', d: 0 });
  put(g, 6, 1, { t: 'tin', k: 8, pair: 0 });
  put(g, 2, 2, { t: 'tout', d: 3, pair: 0 });
  put(g, 0, 0, { t: 'sink' });
  walls(g, [[5, 0], [5, 2], [6, 0], [6, 2], [7, 0], [7, 1], [7, 2], [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [7, 3], [7, 4], [6, 3], [6, 4], [5, 3], [5, 4]]);
  return { grids: [g], day: 16, order: toy('doll', 1, 0, toy('doll', 2, 1)), need: 1 };
}

/** 8. All of it: three dolls, one inside the other, and a day that is too short. */
function finale(): Level {
  const g = grid(9, 9);
  put(g, 4, 4, { t: 'box', g: 0 });
  put(g, 1, 2, src(0, 'doll', 2, 99, 1));
  put(g, 6, 0, src(1, 'doll', 4, 99, 1));
  put(g, 8, 7, src(3, 'doll', 1, 99, 1));
  put(g, 6, 2, { t: 'nest', d: 1 });
  put(g, 7, 6, { t: 'nest', d: 2 });
  put(g, 0, 8, { t: 'sink' });
  put(g, 5, 6, { t: 'tin', k: 10, pair: 0 });
  put(g, 3, 8, { t: 'tout', d: 2, pair: 0 });
  walls(g, [[8, 0], [0, 0], [8, 8]]);
  return {
    grids: [g],
    day: 23,
    order: toy('doll', 1, 0, toy('doll', 4, 1, toy('doll', 2, 2))),
    need: 1,
  };
}

/** Where the gift box of each level stands in the hall. The middle of the hall holds the hall itself. */
export const HALL_POS: [number, number][] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [2, 2],
  [1, 2],
  [0, 2],
  [0, 1],
];

/** The hall: one gift box per level, around a box that holds the hall. */
export function hall(): Level {
  const g = grid(3, 3);
  HALL_POS.forEach(([x, y], i) => put(g, x, y, { t: 'door', lvl: i }));
  put(g, 1, 1, { t: 'box', g: 0 });
  return { grids: [g], day: 8, order: toy('bear', 0), need: 1 };
}

type Way = [room: number, corners: [number, number][]];
/**
 * One way to do each level, as belts laid from corner to corner (the last corner is where the belt leads, not a belt).
 * The lamp in the game shows them one stretch at a time.
 */
export const WAYS: Way[][] = [
  [[0, [[1, 3], [3, 3], [3, 1], [5, 1], [5, 5], [8, 5]]]],
  [
    [0, [[1, 3], [4, 3]]],
    [1, [[0, 2], [1, 2], [1, 1], [3, 1], [3, 2], [5, 2]]],
    [0, [[5, 3], [8, 3]]],
  ],
  [
    [0, [[0, 1], [0, 2], [1, 2], [1, 3], [3, 3]]],
    [0, [[0, 3], [0, 5], [3, 5], [3, 3]]],
    [0, [[3, 6], [6, 6]]],
  ],
  [
    [0, [[2, 1], [6, 1], [6, 3], [7, 3]]],
    [0, [[4, 3], [4, 5], [1, 5]]],
  ],
  [
    [0, [[1, 1], [5, 1], [5, 2]]],
    [0, [[1, 5], [1, 3], [3, 3]]],
    [0, [[0, 3], [0, 2], [5, 2]]],
    [0, [[5, 3], [5, 6]]],
  ],
  [
    [0, [[1, 1], [7, 1]]],
    [0, [[8, 1], [8, 3]]],
    [0, [[3, 5], [0, 5]]],
  ],
  [
    [0, [[1, 1], [1, 3], [3, 3], [3, 1], [4, 1]]],
    [0, [[2, 1], [2, 0], [0, 0]]],
  ],
  [
    [0, [[6, 1], [6, 2]]],
    [0, [[2, 2], [4, 2], [4, 4]]],
    [0, [[4, 0], [5, 0], [5, 2], [6, 2]]],
    [0, [[6, 3], [6, 4], [4, 4]]],
    [0, [[8, 6], [7, 6]]],
    [0, [[8, 4], [7, 4], [7, 6]]],
    [0, [[6, 6], [5, 6]]],
    [0, [[2, 8], [0, 8]]],
  ],
];

export const LEVELS: (() => Level)[] = [belts, box, droste, giant, matryoshka, time, grandfather, finale];
