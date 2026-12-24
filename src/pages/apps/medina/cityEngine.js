// Medina: city maps made of nothing but upright rectangles.
//
// A city is planned on a grid of cells (water, walls, streets), then every
// block left over is packed the way Stroque packs its boxes: walk the grid,
// drop the biggest box that fits, move on. A rectangle is [x, y, w, h, token];
// tokens are looked up in a palette at draw time, so recolouring is free.

import { LINE, MATERIAL as M, at, farmland, house, tree } from './motifs';
import { LANDMARKS, boat, border, stall, tower } from './landmarks';

const FREE = 0;
const STREET = 1;
const WATER = 2;
const WALL = 3;
const TAKEN = 4;
const MOAT = 5;

export const PLANS = [
  { value: 'medina', label: 'Medina' },
  { value: 'grid', label: 'Grid' },
  { value: 'rings', label: 'Rings' },
  { value: 'spiral', label: 'Spiral' },
];
export const WATERS = [
  { value: 'none', label: 'Dry' },
  { value: 'river', label: 'River' },
  { value: 'coast', label: 'Coast' },
];
export const SCALES = [
  { value: 'town', label: 'Town' },
  { value: 'city', label: 'City' },
  { value: 'metropolis', label: 'Metropolis' },
];
export const FORMATS = [
  { value: 'square', label: 'Square' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
];
export const DEFAULT_CITY = {
  plan: 'medina',
  water: 'river',
  scale: 'city',
  format: 'square',
  crooked: 60,
  ornament: 55,
  walls: true,
  border: true,
};

const CELLS = { town: 128, city: 200, metropolis: 288 };
const BORDER = 12;
const TOWER = 5;
// Sides stay multiples of 8 so the tile border always ends on a whole tile.
const ASPECTS = {
  square: [1, 1],
  portrait: [0.8, 1.15],
  landscape: [1.15, 0.8],
};

export function citySize({ scale, format }) {
  return ASPECTS[format].map(
    (part) => Math.round((CELLS[scale] * part) / 8) * 8,
  );
}

export function seededRandom(seed) {
  let state = 2166136261;
  for (const char of String(seed))
    state = Math.imul(state ^ char.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAME_STARTS =
  'Guadal Ben Beni Al Alca Zahar Cala Medina Tor Jimena Alma Azna Gibral'.split(
    ' ',
  );
const NAME_ENDS =
  'mora zira meda rique zara fana haba lema jarafe zoque quería mor dún zahir luz cázar farad'.split(
    ' ',
  );

// ─── Planning ────────────────────────────────────────────────────────────

function planCity(options, rng) {
  const [W, H] = citySize(options);
  const grid = new Uint8Array(W * H);
  // 0 = countryside, otherwise how many cells deep inside the city walls.
  const depth = new Uint8Array(W * H).fill(255);
  const int = (min, max) => min + Math.floor(rng() * (max - min + 1));
  const chance = (p) => rng() < p;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const at = (x, y) => (inside(x, y) ? grid[y * W + x] : -1);
  const crook = options.crooked / 100;
  const size = Math.min(W, H);
  const special = [];
  const towers = [];
  const piers = [];
  const spans = new Uint8Array(W * H); // bridges: 1 runs across, 2 runs down
  let gates = 0;
  let riverAxis = null;

  // Water first: a band, or a shoreline, that only ever turns square corners.
  if (options.water !== 'none') {
    const vertical = chance(0.5);
    const [along, across] = vertical ? [H, W] : [W, H];
    const coast = options.water === 'coast';
    const farSide = chance(0.5);
    const width = Math.round(size * (coast ? 0.17 : 0.055)) + 1;
    const middle = coast ? 0 : across * (chance(0.5) ? 0.33 : 0.67);
    let centre = Math.round(middle);
    let reach = width;
    if (!coast) riverAxis = vertical ? 'v' : 'h';
    for (let a = 0, next = int(6, 16); a < along; a += 1) {
      let from = coast ? 0 : centre;
      let to = coast ? reach : centre + width;
      if (a === next) {
        next += int(7, 20);
        const step = int(2, 7) * (chance(0.5) ? 1 : -1);
        if (coast) {
          reach = Math.max(4, Math.min(width * 1.5, reach + step)) | 0;
          to = Math.max(to, reach);
        } else if (Math.abs(centre + step - middle) < across * 0.11) {
          centre += step;
          from = Math.min(from, centre);
          to = Math.max(to, centre + width);
        }
        // The turn itself is as wide as the river.
        for (let k = 0; k < (coast ? 1 : width) && a + k < along; k += 1)
          for (let b = from; b < to; b += 1) flood(a + k, b);
      }
      for (let b = from; b < to; b += 1) flood(a, b);
    }
    // eslint-disable-next-line no-inner-declarations
    function flood(a, b) {
      const c = coast && farSide ? across - 1 - b : b;
      const [x, y] = vertical ? [c, a] : [a, c];
      if (inside(x, y)) grid[y * W + x] = WATER;
    }
    if (coast) {
      for (let a = int(10, 20); a < along - 8; a += int(16, 34)) {
        const cell = (b) => {
          const c = farSide ? across - 1 - b : b;
          return vertical ? at(c, a) : at(a, c);
        };
        let shore = 0;
        while (cell(shore) === WATER) shore += 1;
        const length = Math.min(shore - 2, int(6, 14));
        if (length < 4) continue;
        const start = farSide ? across - shore : shore - length;
        piers.push(
          vertical ? [start, a, length, 1.5] : [a, start, 1.5, length],
        );
      }
    }
  }
  // A quay runs along every bank.
  const banks = [];
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1)
      if (grid[y * W + x] === FREE)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (at(x + dx, y + dy) === WATER) {
            banks.push(y * W + x);
            break;
          }

  // The walled town is a few rectangles fused together.
  const core = { x: 0, y: 0, w: W, h: H };
  if (options.walls) {
    const margin = Math.round(size * 0.1);
    Object.assign(core, {
      x: margin,
      y: margin,
      w: W - margin * 2,
      h: H - margin * 2,
    });
    const notch = () => int(0, Math.round(size * 0.13));
    const parts = [
      [core.x + notch(), core.y, core.w, core.h],
      [core.x, core.y + notch(), core.w, core.h],
    ].map(([x, y, w, h]) => [
      x,
      y,
      core.x + w - (x - core.x) - notch() - x,
      core.y + h - (y - core.y) - notch() - y,
    ]);
    depth.fill(0);
    for (const [x, y, w, h] of parts)
      for (let j = y; j < y + h; j += 1)
        depth.fill(1, j * W + x, j * W + x + w);
    // Two passes are enough for a square-metric distance up to 4 cells.
    for (let level = 1; level < 4; level += 1) {
      const deeper = [];
      for (let y = 1; y < H - 1; y += 1)
        for (let x = 1; x < W - 1; x += 1) {
          if (depth[y * W + x] !== level) continue;
          let edge = false;
          for (let j = -1; j < 2 && !edge; j += 1)
            for (let i = -1; i < 2 && !edge; i += 1)
              edge = depth[(y + j) * W + x + i] < level;
          if (!edge) deeper.push(y * W + x);
        }
      for (const index of deeper) depth[index] = level + 1;
    }
    for (let i = 0; i < grid.length; i += 1) {
      if (grid[i] === WATER) continue;
      if (depth[i] === 1 || depth[i] === 2) grid[i] = WALL;
      else if (depth[i] === 3) grid[i] = STREET;
    }
    for (let y = 0; y < H; y += 1)
      for (let x = 0; x < W; x += 1) {
        if (depth[y * W + x] || grid[y * W + x] !== FREE) continue;
        for (let k = 0; k < 25; k += 1) {
          const [i, j] = [x + (k % 5) - 2, y + Math.floor(k / 5) - 2];
          if (inside(i, j) && depth[j * W + i]) {
            grid[y * W + x] = MOAT;
            break;
          }
        }
      }
  }
  for (const index of banks) if (grid[index] === FREE) grid[index] = STREET;

  const town = (x, y) => depth[y * W + x] > 3;
  const country = (x, y) => depth[y * W + x] === 0;

  // One straight run of street. Only wide streets cross water, head on.
  function pave(x, y, w, h, axis, width, where, wall = false) {
    for (let j = y; j < y + h; j += 1)
      for (let i = x; i < x + w; i += 1) {
        if (!inside(i, j) || !where(i, j)) continue;
        const index = j * W + i;
        const cell = grid[index];
        if (cell === FREE || (wall && cell === WALL)) grid[index] = STREET;
        else if (wall && cell === MOAT) {
          grid[index] = STREET;
          spans[index] = axis === 'h' ? 1 : 2;
        } else if (
          cell === WATER &&
          width > 2 &&
          riverAxis &&
          riverAxis !== axis
        ) {
          grid[index] = STREET;
          spans[index] = axis === 'h' ? 1 : 2;
        }
      }
  }

  // A street from a to b that may sidestep a few times on the way.
  function street(axis, a, b, c, width, where, bend = crook) {
    const reach = Math.round(Math.min(7, (b - a) / 7) * bend);
    const run = (from, to, line) =>
      axis === 'h'
        ? pave(from, line, to - from, width, 'h', width, where)
        : pave(line, from, width, to - from, 'v', width, where);
    let line = c;
    let from = a;
    const turns = reach ? int(1, Math.max(1, Math.round((b - a) / 34))) : 0;
    for (let i = 1; i <= turns; i += 1) {
      const turn = Math.round(
        a + ((b - a) * (i + rng() * 0.5 - 0.25)) / (turns + 1),
      );
      const next = c + int(-reach, reach);
      run(from, turn + width, line);
      const [low, high] = [Math.min(line, next), Math.max(line, next)];
      if (axis === 'h')
        pave(turn, low, width, high - low + width, 'v', width, where);
      else pave(low, turn, high - low + width, width, 'h', width, where);
      line = next;
      from = turn;
    }
    run(from, b, line);
    // Parents sidestep too, so walk each end on until it meets something.
    const ends = [
      [a - 1, -1, c],
      [b, 1, line],
    ];
    for (const [start, step, l] of ends)
      for (let k = start, n = 0; n < 9; k += step, n += 1) {
        const [x, y] = axis === 'h' ? [k, l] : [l, k];
        if (at(x, y) !== FREE || !where(x, y)) break;
        run(k, k + 1, l);
      }
  }

  function subdivide(
    x,
    y,
    w,
    h,
    limit,
    where,
    { bend = crook, lanes = null } = {},
  ) {
    const wide = w > h * (0.8 + rng() * 0.45);
    const long = wide ? w : h;
    if (long < limit * (1 + rng() * 0.7)) return;
    const width = lanes || (long > 84 ? 4 : long > 46 ? 3 : long > 24 ? 2 : 1);
    const cut = Math.round(long * (0.36 + rng() * 0.28));
    const rest = long - cut - width;
    // Now and then an alley is a dead end.
    const deadEnd = width === 1 && !lanes && chance(0.3 * crook);
    if (wide) {
      const end = deadEnd ? y + Math.round(h * 0.65) : y + h;
      street('v', y, end, x + cut, width, where, bend);
      subdivide(x, y, cut, h, limit, where, { bend, lanes });
      subdivide(x + cut + width, y, rest, h, limit, where, { bend, lanes });
    } else {
      const end = deadEnd ? x + Math.round(w * 0.65) : x + w;
      street('h', x, end, y + cut, width, where, bend);
      subdivide(x, y, w, cut, limit, where, { bend, lanes });
      subdivide(x, y + cut + width, w, rest, limit, where, { bend, lanes });
    }
  }

  // Claims a whole rectangle, with a street around it.
  function claim(kind, x, y, w, h, where) {
    for (let j = y - 1; j <= y + h; j += 1)
      for (let i = x - 1; i <= x + w; i += 1)
        if (at(i, j) !== FREE || !where(i, j)) return false;
    for (let j = y - 1; j <= y + h; j += 1)
      for (let i = x - 1; i <= x + w; i += 1)
        grid[j * W + i] =
          i < x || j < y || i === x + w || j === y + h ? STREET : TAKEN;
    special.push({ kind, x, y, w, h });
    return true;
  }
  const settle = (kind, near, low, high, where, spread) => {
    for (let i = 0; i < 80; i += 1) {
      const w = int(low, high);
      const h = Math.max(low, Math.min(high, w + int(-4, 4)));
      const x = Math.round(near.x + (rng() - 0.5) * spread * near.w - w / 2);
      const y = Math.round(near.y + (rng() - 0.5) * spread * near.h - h / 2);
      if (claim(kind, x, y, w, h, where)) return { x, y, w, h };
    }
    return null;
  };

  const middle = {
    x: core.x + core.w / 2,
    y: core.y + core.h / 2,
    w: core.w,
    h: core.h,
  };
  const big = Math.round(size * 0.13);
  const heart =
    settle('mosque', middle, big, big + 5, town, 0.16) ||
    settle('mosque', middle, big - 4, big, town, 0.6);
  const focus = heart
    ? { x: heart.x + (heart.w >> 1), y: heart.y + (heart.h >> 1) }
    : { x: Math.round(middle.x), y: Math.round(middle.y) };
  settle('palace', middle, big - 5, big, town, 0.85);
  const extra = { town: 4, city: 8, metropolis: 15 }[options.scale];
  const kinds = ['garden', 'plaza', 'souk', 'hammam', 'citadel'];
  for (let i = 0; i < extra; i += 1) {
    const [low, high] = i % 5 === 4 ? [15, 19] : [9, 15];
    settle(kinds[i % 5], middle, low, high, town, 0.92);
  }

  // Gates, each with a road out to the edge of the map.
  if (options.walls) {
    const sides = ['top', 'bottom', 'left', 'right'];
    for (const side of sides) {
      const upright = side === 'top' || side === 'bottom';
      const span = upright ? core.w : core.h;
      const c =
        (upright ? core.x : core.y) + Math.round(span * (0.32 + rng() * 0.36));
      const cells = [];
      const limit = upright ? H : W;
      let hit = false;
      for (let k = 0; k < limit; k += 1) {
        const line = side === 'top' || side === 'left' ? k : limit - 1 - k;
        const [x, y] = upright ? [c + 1, line] : [line, c + 1];
        if (at(x, y) === WATER && riverAxis === (upright ? 'v' : 'h')) break;
        if (at(x, y) === WATER && !riverAxis) break;
        cells.push(line);
        if (depth[y * W + x] >= 3) {
          hit = true;
          break;
        }
      }
      if (!hit) continue;
      const [from, to] = [Math.min(...cells), Math.max(...cells) + 1];
      if (upright) pave(c, from, 3, to - from, 'v', 3, () => true, true);
      else pave(from, c, to - from, 3, 'h', 3, () => true, true);
      gates += 1;
      const wallLine = side === 'top' || side === 'left' ? to - 4 : from - 1;
      for (const flank of [c - TOWER, c + 3])
        towers.push(upright ? [flank, wallLine] : [wallLine, flank]);
    }
  }

  // Short alleys across the band between two parallel streets.
  const alleys = (axis, from, to, line, length) => {
    for (let c = from + int(5, 12); c < to - 4; c += int(8, 17))
      if (axis === 'h') pave(c, line, 1, length, 'v', 1, town);
      else pave(line, c, length, 1, 'h', 1, town);
  };

  // The street plan itself.
  const { x: cx, y: cy, w: cw, h: ch } = core;
  if (options.plan === 'grid') {
    const pitch = int(13, 16);
    for (const axis of ['v', 'h']) {
      const [start, length, a, b, mid] =
        axis === 'v'
          ? [cx, cw, cy, cy + ch, focus.x]
          : [cy, ch, cx, cx + cw, focus.y];
      const shift = (((mid - start) % pitch) + pitch) % pitch;
      for (let c = shift, n = 0; c < length; c += pitch, n += 1) {
        const width = n % 4 === 2 ? 4 : 2;
        if (width === 2 && chance(0.06)) continue;
        street(axis, a, b, start + c, width, town, crook * 0.7);
      }
    }
  } else if (options.plan === 'rings') {
    const gap = int(11, 14);
    const most = Math.max(cw, ch);
    for (let r = gap; r < most; r += gap) {
      const width = (r / gap) % 3 === 0 ? 3 : 2;
      const [l, t] = [focus.x - r, focus.y - r];
      const side = r * 2 + width;
      pave(l, t, side, width, 'h', width, town);
      pave(l, t + r * 2, side, width, 'h', width, town);
      pave(l, t, width, side, 'v', width, town);
      pave(l + r * 2, t, width, side, 'v', width, town);
      alleys('h', l, l + side, t - gap, gap);
      alleys('h', l, l + side, t + side, gap);
      alleys('v', t, t + side, l - gap, gap);
      alleys('v', t, t + side, l + side, gap);
    }
    street('v', cy, cy + ch, focus.x, 4, town, crook * 0.4);
    street('h', cx, cx + cw, focus.y, 4, town, crook * 0.4);
  } else if (options.plan === 'spiral') {
    const gap = int(12, 15);
    let [x, y, reach] = [focus.x - gap, focus.y - gap, gap * 2];
    const turns = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    for (let i = 0; reach < Math.max(W, H) * 2.2; i += 1) {
      const [dx, dy] = turns[i % 4];
      const [nx, ny] = [x + dx * reach, y + dy * reach];
      pave(
        Math.min(x, nx),
        Math.min(y, ny),
        Math.abs(nx - x) + 3,
        Math.abs(ny - y) + 3,
        dx ? 'h' : 'v',
        3,
        town,
      );
      // Each arm serves the houses on its outer side.
      if (dx)
        alleys(
          'h',
          Math.min(x, nx),
          Math.max(x, nx),
          dx > 0 ? y - gap + 3 : y + 3,
          gap - 3,
        );
      else
        alleys(
          'v',
          Math.min(y, ny),
          Math.max(y, ny),
          dy > 0 ? x + 3 : x - gap + 3,
          gap - 3,
        );
      [x, y] = [nx, ny];
      if (i % 2) reach += gap;
    }
  }
  if (options.plan === 'medina') subdivide(cx, cy, cw, ch, 13, town);
  if (options.walls)
    subdivide(0, 0, W, H, 22, country, { bend: crook * 0.5, lanes: 1 });

  const bridges = settleBridges({ W, H, grid, spans });

  // Towers on the corners of the wall, then evenly between them.
  if (options.walls) {
    const spots = [];
    for (let y = 1; y < H - 1; y += 1)
      for (let x = 1; x < W - 1; x += 1) {
        const index = y * W + x;
        if (depth[index] !== 1 || grid[index] !== WALL) continue;
        const sideways = !depth[index - 1] || !depth[index + 1];
        const upright = !depth[index - W] || !depth[index + W];
        spots.push({
          rank: sideways && upright ? 0 : 1,
          x: depth[index - 1] ? (depth[index + 1] ? x - 1 : x - 3) : x - 1,
          y: depth[index - W] ? (depth[index + W] ? y - 1 : y - 3) : y - 1,
        });
      }
    spots.sort((a, b) => a.rank - b.rank);
    for (const { x, y } of spots)
      if (
        towers.every(
          ([i, j]) => Math.max(Math.abs(i - x), Math.abs(j - y)) > 14,
        )
      )
        towers.push([x, y]);
    for (const [x, y] of towers)
      for (let j = y; j < y + TOWER; j += 1)
        for (let i = x; i < x + TOWER; i += 1)
          if (inside(i, j) && grid[j * W + i] === FREE)
            grid[j * W + i] = STREET;
  }

  return {
    W,
    H,
    grid,
    depth,
    spans,
    special,
    towers,
    piers,
    focus,
    bridges,
    gates,
    int,
    chance,
  };
}

// A street that turned mid-river leaves a stump. Keep only the spans that
// reach land at both ends, and count them.
function settleBridges({ W, H, grid, spans }) {
  const kept = new Uint8Array(W * H);
  let bridges = 0;
  for (const [mark, along, across, step, side] of [
    [1, W, H, 1, W],
    [2, H, W, W, 1],
  ])
    for (let c = 0; c < across; c += 1)
      for (let a = 0; a < along; a += 1) {
        const first = c * side + a * step;
        if (spans[first] !== mark) continue;
        let end = a;
        while (end < along && spans[c * side + end * step] === mark) end += 1;
        const wet = (k) =>
          k < 0 || k >= along || grid[c * side + k * step] === WATER;
        const stump = wet(a - 1) || wet(end);
        for (let k = a; k < end; k += 1) {
          const index = c * side + k * step;
          if (stump) {
            grid[index] = WATER;
            spans[index] = 0;
          } else kept[index] = 1;
        }
        // Its neighbour already counted when the bridge is wider than a cell.
        if (!stump && end - a > 2 && !(c && kept[first - side])) bridges += 1;
        a = end;
      }
  return bridges;
}

// ─── Packing ─────────────────────────────────────────────────────────────

function packLots(plan, rng) {
  const { W, H, grid, depth, int, chance } = plan;
  const lots = [];
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      if (grid[y * W + x] !== FREE) continue;
      const rural = depth[y * W + x] === 0;
      const same = (index) =>
        grid[index] === FREE && (depth[index] === 0) === rural;
      const mansion = chance(0.09);
      const [low, high] = rural ? [8, 18] : mansion ? [7, 11] : [3, 6];
      let run = 0;
      while (x + run < W && run < high + 2 && same(y * W + x + run)) run += 1;
      // Take the wanted size, but never strand a one-cell sliver.
      const fit = (room, want) =>
        room - want < 2 ? Math.min(room, high) : want;
      const w = fit(run, int(low, high));
      let drop = 1;
      grow: while (y + drop < H && drop < high + 2) {
        for (let i = x; i < x + w; i += 1)
          if (!same((y + drop) * W + i)) break grow;
        drop += 1;
      }
      const want = Math.round(w * (0.7 + rng() * 0.7));
      const h = fit(
        drop,
        Math.max(Math.min(low, drop), Math.min(high, want, drop)),
      );
      for (let j = y; j < y + h; j += 1)
        grid.fill(TAKEN, j * W + x, j * W + x + w);
      lots.push({ x, y, w, h, rural });
    }
  return lots;
}

// ─── Drawing ─────────────────────────────────────────────────────────────

const snap = (value) => Math.round(value * 8) / 8;

// Grooves sit a little lower than what they divide.
const RELIEF = {
  line: -0.12,
  accent: 0.06,
  leaf: -0.1,
  water: -0.3,
  ripple: -0.3,
};
for (let i = 0; i < 6; i += 1) RELIEF[`deep${i}`] = -0.12;
const MATERIALS = {
  street: M.earth,
  patio: M.stone,
  line: M.stone,
  pave: M.stone,
  water: M.water,
  ripple: M.water,
  green: M.foliage,
  leaf: M.foliage,
  field: M.soil,
};
const materialOf = (token) => MATERIALS[token] ?? M.glaze;

// Runs of one kind of cell, merged into as few rectangles as a scan allows.
function mergeCells(W, H, wanted) {
  const open = new Map();
  const done = [];
  for (let y = 0; y <= H; y += 1) {
    const row = new Map();
    for (let x = 0; y < H && x < W; x += 1) {
      if (!wanted(x, y)) continue;
      const start = x;
      while (x < W && wanted(x, y)) x += 1;
      row.set(`${start},${x}`, [start, y, x - start, 1]);
    }
    for (const [key, rect] of open) {
      if (row.has(key)) {
        rect[3] += 1;
        row.set(key, rect);
      } else done.push(rect);
    }
    open.clear();
    for (const [key, rect] of row) open.set(key, rect);
  }
  return done;
}

// Everything that repeats cell by cell: paving, waves, banks, bridges, walls.
function drawCells({ W, H, grid, depth, spans, chance, int }, ground, cellAt) {
  const wet = (cell) => cell === WATER || cell === MOAT;
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const index = y * W + x;
      const cell = grid[index];
      if (spans[index]) {
        const down = spans[index] === 2;
        for (let k = 0; k < 1; k += 0.5)
          if (down) ground(x, y + k, 1, 0.25, 'pave', 0.2, M.wood);
          else ground(x + k, y, 0.25, 1, 'pave', 0.2, M.wood);
        const rails = down
          ? [
              [x - 1, y, x, y, 0.25, 1],
              [x + 1, y, x + 0.75, y, 0.25, 1],
            ]
          : [
              [x, y - 1, x, y, 1, 0.25],
              [x, y + 1, x, y + 0.75, 1, 0.25],
            ];
        for (const [i, j, ...rail] of rails)
          if (wet(cellAt(i, j))) ground(...rail, 'line', 0.7);
      } else if (wet(cell)) {
        for (const [i, j, ...edge] of [
          [x - 1, y, x, y, 0.25, 1],
          [x + 1, y, x + 0.75, y, 0.25, 1],
          [x, y - 1, x, y, 1, 0.25],
          [x, y + 1, x, y + 0.75, 1, 0.25],
        ])
          if (cellAt(i, j) >= 0 && !wet(cellAt(i, j)))
            ground(...edge, 'ripple');
        if ((x + y * 2) % 5 === 0 && chance(0.6))
          ground(x + 0.25, y + 0.375, int(3, 7) / 8, 0.125, 'ripple');
      } else if (cell === WALL) {
        if (depth[index] === 1)
          ground(x + 0.25, y + 0.25, 0.5, 0.5, 'accent', 3, M.stone);
        else ground(x + 0.375, y + 0.375, 0.25, 0.25, 'patio', 2.7);
      } else if (cell === STREET && depth[index]) {
        // Setts, laid in alternating directions.
        if ((x + y) % 2)
          ground(x + 0.125, y + 0.375, 0.75, 0.125, 'pave', 0.04);
        else ground(x + 0.375, y + 0.125, 0.125, 0.75, 'pave', 0.04);
      }
    }
}

export function generateCity(options, seed) {
  const rng = seededRandom(`${seed}`);
  const plan = planCity(options, rng);
  const { W, H, grid, focus, int, chance, special, towers, piers } = plan;
  const { depth, spans } = plan;
  const band = options.border ? BORDER : 0;
  const base = [];
  // The last two entries, height and material, only matter to surface.js.
  const recorder =
    (list) =>
    (x, y, w, h, token, z = 0, material) => {
      const [l, t] = [snap(x), snap(y)];
      const [sw, sh] = [snap(x + w) - l, snap(y + h) - t];
      if (sw > 0 && sh > 0)
        list.push([
          l + band,
          t + band,
          sw,
          sh,
          token,
          z + (RELIEF[token] || 0),
          material ?? materialOf(token),
        ]);
    };
  const ground = recorder(base);
  const cellAt = (x, y) =>
    x < 0 || y < 0 || x >= W || y >= H ? -1 : grid[y * W + x];
  const fill = (kind, token, z) => {
    for (const [x, y, w, h] of mergeCells(
      W,
      H,
      (i, j) => grid[j * W + i] === kind,
    ))
      ground(x, y, w, h, token, z);
  };
  const clear = (x, y, w, h, kind) => {
    for (let j = y; j < y + h; j += 1)
      for (let i = x; i < x + w; i += 1)
        if (cellAt(i, j) !== kind || spans[j * W + i]) return false;
    return true;
  };

  if (band)
    border(
      (x, y, w, h, ...rest) => ground(x - band, y - band, w, h, ...rest),
      W,
      H,
      band,
    );
  ground(0, 0, W, H, 'street');
  fill(WATER, 'water');
  fill(MOAT, 'water');
  fill(WALL, 'line', 2.6);
  drawCells(plan, ground, cellAt);

  // Traffic on the water, then trees, stalls and people in the wider streets.
  const boats = [];
  for (let i = 0; i < (W * H) / 60; i += 1) {
    const upright = chance(0.5);
    const [x, y] = [int(1, W - 6), int(1, H - 6)];
    const [w, h] = upright ? [3, 5] : [5, 3];
    if (!clear(x, y, w, h, WATER)) continue;
    if (boats.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) < 9))
      continue;
    boats.push([x, y]);
    boat(ground, x + 1, y + 1, upright, `roof${int(0, 5)}`);
  }
  for (const [x, y, w, h] of piers) {
    ground(x, y, w, h, 'line', 0.2, M.wood);
    ground(x + LINE, y + LINE, w - LINE * 2, h - LINE * 2, 'pave', 0.2, M.wood);
    const across = w > h;
    for (let k = 0.5; k < (across ? w : h) - 0.25; k += 0.5)
      if (across) ground(x + k, y, LINE, h, 'line', 0.2, M.wood);
      else ground(x, y + k, w, LINE, 'line', 0.2, M.wood);
  }
  const busy = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y += 1)
    for (let x = 1; x < W - 1; x += 1) {
      if (depth[y * W + x] < 3 || busy[y * W + x]) continue;
      if (!clear(x - 1, y - 1, 3, 3, STREET) || !chance(0.5)) continue;
      if (chance(0.7)) tree(ground, x + 0.5, y + 0.5, 1);
      else stall(ground, x - 0.25, y, `roof${int(0, 5)}`);
      for (let j = y; j < Math.min(H, y + 3); j += 1)
        busy.fill(1, j * W + Math.max(0, x - 2), j * W + Math.min(W, x + 3));
    }
  for (let i = 0; i < (W * H) / 14; i += 1) {
    const [x, y] = [int(0, W - 1), int(0, H - 1)];
    if (grid[y * W + x] !== STREET || depth[y * W + x] < 3) continue;
    ground(
      x + int(1, 5) / 8,
      y + int(1, 5) / 8,
      0.25,
      0.25,
      chance(0.5) ? 'line' : `roof${int(0, 5)}`,
      0.45,
      M.cloth,
    );
  }

  // Remember the streets before packing claims the rest: shadows fall there.
  const streets = grid.map((cell) => (cell === STREET ? 1 : 0));
  const packed = packLots(plan, rng);

  // Districts, nearest centre in square distance, each with its own colours.
  const districts = Array.from({ length: int(6, 10) }, () => {
    const main = int(0, 5);
    return {
      x: int(0, W),
      y: int(0, H),
      tones: [main, (main + int(1, 5)) % 6, int(0, 5)],
    };
  });
  const toneAt = (x, y) => {
    let best = districts[0];
    let nearest = Infinity;
    for (const each of districts) {
      const away = Math.max(Math.abs(each.x - x), Math.abs(each.y - y));
      if (away < nearest) [best, nearest] = [each, away];
    }
    const [a, b, c] = best.tones;
    const main = chance(0.55) ? a : chance(0.6) ? b : int(0, 5);
    const second = main === a ? (chance(0.7) ? b : 5) : a;
    const other = second === main ? (main + 1) % 6 : second;
    return [`roof${main}`, `roof${other}`, c === main ? 'accent' : `roof${c}`];
  };

  const lots = [];
  const counts = { houses: 0, patios: 0, landmarks: special.length };
  const build = (lot, draw) => {
    const rects = [];
    const out = recorder(rects);
    // A short shadow to the right and below, only where there is street.
    const cast = (length, cell, place) => {
      for (let k = 0; k < length; k += 1) {
        const [x, y] = cell(k);
        if (x >= W || y >= H || !streets[y * W + x]) continue;
        let end = k;
        for (; end + 1 < length; end += 1) {
          const [i, j] = cell(end + 1);
          if (!streets[j * W + i]) break;
        }
        place(k, end - k + 1);
        k = end;
      }
    };
    if (!lot.rural) {
      cast(
        lot.h,
        (k) => [lot.x + lot.w, lot.y + k],
        (k, n) =>
          out(
            lot.x + lot.w,
            lot.y + k + (k ? 0 : 0.5),
            0.5,
            n - (k ? 0 : 0.5),
            'shade',
          ),
      );
      cast(
        lot.w,
        (k) => [lot.x + k, lot.y + lot.h],
        (k, n) =>
          out(
            lot.x + k + (k ? 0 : 0.5),
            lot.y + lot.h,
            n - (k ? 0 : 0.5),
            0.5,
            'shade',
          ),
      );
    }
    draw(out);
    lots.push({
      rects,
      order: Math.max(
        Math.abs(lot.x + lot.w / 2 - focus.x),
        Math.abs(lot.y + lot.h / 2 - focus.y),
      ),
    });
  };
  for (const lot of packed)
    build(lot, (out) => {
      if (lot.rural) {
        farmland(out, lot, plan);
        return;
      }
      counts.houses += 1;
      const tones = toneAt(lot.x, lot.y);
      // Roofs step up and down; the largest houses stand tallest.
      lot.z = 1.1 + int(0, 7) / 10 + Math.min(lot.w, lot.h) / 14;
      const door = at(out, 0.5, M.wood);
      const kind = house(out, lot, tones, options.ornament / 100, plan);
      // A door wherever the house meets a street.
      const [mx, my] = [lot.x + (lot.w >> 1), lot.y + (lot.h >> 1)];
      const below = lot.y + lot.h;
      const beside = lot.x + lot.w;
      if (below < H && streets[below * W + mx]) {
        door(mx, below - 0.375, 0.75, 0.375, 'line');
        door(mx + LINE, below - 0.25, 0.5, 0.5, 'accent');
      } else if (beside < W && streets[my * W + beside]) {
        door(beside - 0.375, my, 0.375, 0.75, 'line');
        door(beside - 0.25, my + LINE, 0.5, 0.5, 'accent');
      }
      if (kind === 'patio') counts.patios += 1;
    });
  for (const place of special) {
    build(place, (out) => LANDMARKS[place.kind](out, place, plan));
  }
  for (const [x, y] of towers)
    build({ x, y, w: TOWER, h: TOWER, rural: true }, (out) =>
      tower(out, x, y, TOWER),
    );
  lots.sort((a, b) => a.order - b.order);

  const start = NAME_STARTS[int(0, NAME_STARTS.length - 1)];
  const end = NAME_ENDS[int(0, NAME_ENDS.length - 1)];
  const spaced = /^(Beni|Medina|Jimena|Tor)$/.test(start);
  return {
    name: spaced
      ? `${start} ${end[0].toUpperCase()}${end.slice(1)}`
      : start + end,
    width: W + band * 2,
    height: H + band * 2,
    focus: [focus.x + band, focus.y + band],
    base,
    lots,
    counts: { ...counts, bridges: plan.bridges, gates: plan.gates },
  };
}

// ─── Output ──────────────────────────────────────────────────────────────

const isHidden = (token, shadows) => token === 'shade' && !shadows;

export function drawRects(ctx, rects, palette, unit, shadows = true) {
  let last = null;
  for (const [x, y, w, h, token] of rects) {
    if (isHidden(token, shadows)) continue;
    if (token !== last) {
      ctx.fillStyle = palette[token];
      last = token;
    }
    ctx.fillRect(x * unit, y * unit, w * unit, h * unit);
  }
}

export function drawCity(ctx, city, palette, unit, shadows = true) {
  drawRects(ctx, city.base, palette, unit, shadows);
  for (const lot of city.lots)
    drawRects(ctx, lot.rects, palette, unit, shadows);
}

// Lots never overlap, so the first colour of each can share a path, then the
// second, and so on. Every path is made of h and v moves alone.
export function citySvg(city, palette, shadows = true) {
  const paths = [];
  const add = (rects) => {
    for (const [x, y, w, h, token] of rects) {
      if (isHidden(token, shadows)) continue;
      const last = paths[paths.length - 1];
      const d = `M${x} ${y}h${w}v${h}h${-w}z`;
      if (last?.token === token) last.d.push(d);
      else paths.push({ token, d: [d] });
    }
  };
  add(city.base);
  const runs = city.lots.map(({ rects }) => {
    const list = [];
    for (const rect of rects) {
      if (isHidden(rect[4], shadows)) continue;
      const last = list[list.length - 1];
      if (last?.[0][4] === rect[4]) last.push(rect);
      else list.push([rect]);
    }
    return list;
  });
  const deepest = Math.max(0, ...runs.map((list) => list.length));
  for (let level = 0; level < deepest; level += 1) {
    const layer = runs.map((list) => list[level]).filter(Boolean);
    layer.sort((a, b) => (a[0][4] < b[0][4] ? -1 : a[0][4] > b[0][4] ? 1 : 0));
    for (const run of layer) add(run);
  }
  const body = paths
    .map(({ token, d }) => `<path fill="${palette[token]}" d="${d.join('')}"/>`)
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${city.width} ${city.height}" width="${city.width * 10}" height="${city.height * 10}" shape-rendering="crispEdges">\n<title>${city.name}</title>\n${body}\n</svg>\n`;
}
