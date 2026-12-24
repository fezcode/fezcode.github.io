// The ornament. Every motif fills one rectangle with smaller rectangles.
// `out(x, y, w, h, token)` records one; `dice` is { int, chance }.

export const LINE = 0.125;

// What a surface is made of. The shader in surface.js has a recipe for each.
export const MATERIAL = {
  earth: 0,
  plaster: 1,
  terracotta: 2,
  glaze: 3,
  stone: 4,
  water: 5,
  foliage: 6,
  soil: 7,
  wood: 8,
  cloth: 9,
  gilt: 10,
};
const M = MATERIAL;

// The same pen, held at height `z` (in cells) over one material. Either can
// be left out, and then the token decides.
export const at = (out, z, material) => (x, y, w, h, token, z2, m2) =>
  out(x, y, w, h, token, z2 ?? z, m2 ?? material);
export const deep = (tone) =>
  tone.startsWith('roof') ? tone.replace('roof', 'deep') : 'line';

// Concentric boxes. `corner` pins them all to one corner, as Stroque does.
export function nest(out, x, y, w, h, step, tokens, corner = null) {
  for (let i = 0; ; i += 1) {
    const inset = step * i;
    const shrink = corner ? inset : inset * 2;
    const [iw, ih] = [w - shrink, h - shrink];
    if (iw < step * 0.9 || ih < step * 0.9) break;
    const left = corner ? (corner[0] ? inset : 0) : inset;
    const top = corner ? (corner[1] ? inset : 0) : inset;
    out(x + left, y + top, iw, ih, tokens[i % tokens.length]);
  }
}

export function bars(out, x, y, w, h, count, token, upright) {
  const step = (upright ? w : h) / (count * 2 + 1);
  for (let i = 0; i < count; i += 1) {
    const from = step * (i * 2 + 1);
    if (upright) out(x + from, y, step, h, token);
    else out(x, y + from, w, step, token);
  }
}

export function dots(out, x, y, w, h, pitch, size, token) {
  const [nx, ny] = [
    Math.max(1, Math.floor(w / pitch)),
    Math.max(1, Math.floor(h / pitch)),
  ];
  for (let j = 0; j < ny; j += 1)
    for (let i = 0; i < nx; i += 1)
      out(
        x + ((i + 0.5) * w) / nx - size / 2,
        y + ((j + 0.5) * h) / ny - size / 2,
        size,
        size,
        token,
      );
}

export function ring(out, x, y, w, h, t, token) {
  out(x, y, w, t, token);
  out(x, y + h - t, w, t, token);
  out(x, y + t, t, h - t * 2, token);
  out(x + w - t, y + t, t, h - t * 2, token);
}

// A row of posts around the inside of a rectangle: an arcade.
export function arcade(out, x, y, w, h, pitch, size, token) {
  const nx = Math.max(1, Math.round((w - size) / pitch));
  const ny = Math.max(1, Math.round((h - size) / pitch));
  for (let i = 0; i <= nx; i += 1)
    for (const top of [y, y + h - size])
      out(x + ((w - size) * i) / nx, top, size, size, token);
  for (let j = 1; j < ny; j += 1)
    for (const left of [x, x + w - size])
      out(left, y + ((h - size) * j) / ny, size, size, token);
}

// A square spiral, the running fret of Andalusian tilework.
export function fret(
  out,
  x,
  y,
  w,
  h,
  token,
  t = Math.max(0.25, Math.min(w, h) / 13),
) {
  let [l, top, r, b] = [x, y, x + w, y + h];
  let first = true;
  while (r - l > t * 2 && b - top > t * 2) {
    const lead = first ? 0 : t * 2;
    out(l - lead, top, r - l + lead, t, token);
    out(r - t, top, t, b - top, token);
    out(l, b - t, r - l, t, token);
    out(l, top + t * 2, t, b - top - t * 2, token);
    [l, top, r, b] = [l + t * 2, top + t * 2, r - t * 2, b - t * 2];
    first = false;
  }
}

// The stepped merlon (almena) of Alhambra dados.
export function merlon(out, x, y, w, h, steps, token, side = 'bottom') {
  const flat = side === 'bottom' || side === 'top';
  const tall = (flat ? h : w) / steps;
  const cut = (flat ? w : h) / (steps * 2);
  for (let i = 0; i < steps; i += 1) {
    const length = (flat ? w : h) - cut * i * 2;
    const far = side === 'bottom' || side === 'right';
    const offset = far ? (flat ? h : w) - tall * (i + 1) : tall * i;
    if (flat) out(x + cut * i, y + offset, length, tall, token);
    else out(x + offset, y + cut * i, tall, length, token);
  }
}

// A stepped diamond, one inside the other.
function diamond(out, x, y, w, h, tokens) {
  const steps = Math.max(3, Math.min(8, Math.round(Math.min(w, h))));
  tokens.forEach((token, k) => {
    const [iw, ih] = [w * (1 - k * 0.34), h * (1 - k * 0.34)];
    const [ix, iy] = [x + (w - iw) / 2, y + (h - ih) / 2];
    for (let i = 0; i < steps; i += 1) {
      const wide = (iw * (i + 1)) / steps;
      const tall = (ih * (steps - i)) / steps;
      out(ix + (iw - wide) / 2, iy + (ih - tall) / 2, wide, tall, token);
    }
  });
}

// Basketwork: little bundles of bars, turned a quarter each time.
function weave(out, x, y, w, h, token) {
  const [nx, ny] = [
    Math.max(2, Math.round(w / 1.25)),
    Math.max(2, Math.round(h / 1.25)),
  ];
  const [cw, ch] = [w / nx, h / ny];
  for (let j = 0; j < ny; j += 1)
    for (let i = 0; i < nx; i += 1)
      bars(out, x + i * cw, y + j * ch, cw, ch, 2, token, (i + j) % 2 === 0);
}

// Squared Kufic is a labyrinth of even strokes, so it is drawn as one.
export function maze(out, x, y, w, h, token, { int }, t = 0.25) {
  const [nx, ny] = [Math.floor((w / t - 1) / 2), Math.floor((h / t - 1) / 2)];
  if (nx < 2 || ny < 2) return;
  const [ox, oy] = [
    x + (w - (nx * 2 - 1) * t) / 2,
    y + (h - (ny * 2 - 1) * t) / 2,
  ];
  const seen = new Uint8Array(nx * ny);
  const stack = [int(0, nx * ny - 1)];
  seen[stack[0]] = 1;
  while (stack.length) {
    const here = stack[stack.length - 1];
    const [i, j] = [here % nx, Math.floor(here / nx)];
    const ways = [
      i > 0 && here - 1,
      i < nx - 1 && here + 1,
      j > 0 && here - nx,
      j < ny - 1 && here + nx,
    ].filter((to) => to !== false && !seen[to]);
    if (!ways.length) {
      stack.pop();
      continue;
    }
    const to = ways[int(0, ways.length - 1)];
    seen[to] = 1;
    stack.push(to);
    const [a, b] = [Math.min(here, to), Math.max(here, to)];
    const [ax, ay] = [ox + (a % nx) * t * 2, oy + Math.floor(a / nx) * t * 2];
    if (b - a === 1) out(ax, ay, t * 3, t, token);
    else out(ax, ay, t, t * 3, token);
  }
}

function checks(out, x, y, w, h, token) {
  const [nx, ny] = [Math.max(3, Math.round(w)), Math.max(3, Math.round(h))];
  for (let j = 0; j < ny; j += 1)
    for (let i = j % 2; i < nx; i += 2)
      out(x + (i * w) / nx, y + (j * h) / ny, w / nx, h / ny, token);
}

// Interlocking crosses, the plainest of the star-and-cross tilings.
function crosses(out, x, y, w, h, token, dot) {
  const [nx, ny] = [
    Math.max(1, Math.round(w / 1.75)),
    Math.max(1, Math.round(h / 1.75)),
  ];
  const [cw, ch] = [w / nx, h / ny];
  for (let j = 0; j < ny; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const [l, t] = [x + i * cw, y + j * ch];
      out(l + cw * 0.36, t + ch * 0.1, cw * 0.28, ch * 0.8, token);
      out(l + cw * 0.1, t + ch * 0.36, cw * 0.8, ch * 0.28, token);
      out(l + cw * 0.4, t + ch * 0.4, cw * 0.2, ch * 0.2, dot);
    }
}

// Fills a rectangle with tilework. Large ones get a frieze and start again
// inside it; long ones become two panels.
export function tilework(out, x, y, w, h, tones, dice, level = 0) {
  const { int, chance } = dice;
  const [main, second, third] = tones;
  out(x, y, w, h, main);
  const least = Math.min(w, h);
  if (least < 1.5) return;
  if (least < 2.5) {
    nest(out, x, y, w, h, least / 5, [main, second, third]);
    return;
  }
  const most = Math.max(w, h);
  if (most > least * 1.7 && most > 5) {
    const flip = [second, main, third];
    if (w > h) {
      tilework(out, x, y, w / 2 - LINE / 2, h, tones, dice, level + 1);
      tilework(
        out,
        x + w / 2 + LINE / 2,
        y,
        w / 2 - LINE / 2,
        h,
        flip,
        dice,
        level + 1,
      );
      out(x + w / 2 - LINE / 2, y, LINE, h, 'line');
    } else {
      tilework(out, x, y, w, h / 2 - LINE / 2, tones, dice, level + 1);
      tilework(
        out,
        x,
        y + h / 2 + LINE / 2,
        w,
        h / 2 - LINE / 2,
        flip,
        dice,
        level + 1,
      );
      out(x, y + h / 2 - LINE / 2, w, LINE, 'line');
    }
    return;
  }
  if (least > 4 && level < 2 && chance(0.7)) {
    const band = 0.625;
    out(x, y, w, h, deep(main));
    arcade(out, x + 0.1875, y + 0.1875, w - 0.375, h - 0.375, 0.5, 0.25, third);
    ring(out, x + band, y + band, w - band * 2, h - band * 2, LINE, 'line');
    const inset = band + LINE;
    tilework(
      out,
      x + inset,
      y + inset,
      w - inset * 2,
      h - inset * 2,
      [second, main, third],
      dice,
      level + 2,
    );
    return;
  }
  const pad = 0.25;
  const [ix, iy, iw, ih] = [x + pad, y + pad, w - pad * 2, h - pad * 2];
  switch (int(0, 10)) {
    case 0:
    case 1:
      nest(
        out,
        x,
        y,
        w,
        h,
        Math.max(0.25, least / 16),
        [main, second, main, second, main, third],
        [int(0, 1), int(0, 1)],
      );
      break;
    case 2:
      nest(out, x, y, w, h, Math.max(0.25, least / 17), [
        main,
        second,
        main,
        third,
      ]);
      break;
    case 3:
      fret(out, ix, iy, iw, ih, second);
      break;
    case 4:
    case 5:
      maze(out, x, y, w, h, second, dice, least > 5 ? 0.375 : 0.25);
      break;
    case 6:
      weave(out, ix, iy, iw, ih, second);
      break;
    case 7:
      diamond(out, ix, iy, iw, ih, [second, main, third]);
      break;
    case 8:
      crosses(out, ix, iy, iw, ih, second, third);
      break;
    case 9:
      checks(out, x, y, w, h, second);
      dots(out, x, y, w, h, 1, 0.25, third);
      break;
    default:
      merlon(out, x, iy + ih / 2, w / 2, ih / 2, 4, second, 'bottom');
      merlon(out, x + w / 2, iy + ih / 2, w / 2, ih / 2, 4, third, 'bottom');
      merlon(out, x, y, w / 2, ih / 2, 4, third, 'top');
      merlon(out, x + w / 2, y, w / 2, ih / 2, 4, second, 'top');
  }
}

// ─── Houses ──────────────────────────────────────────────────────────────

// A pitched roof of barrel tiles seen from above, with its ridge.
export function tiledRoof(pen, x, y, w, h, tone, along = w >= h, z = 1.4) {
  const count = Math.max(1, Math.round((along ? w : h) / 0.75));
  // Two pitches, each climbing one step before it meets the ridge.
  for (const [inset, rise] of [
    [0, 0],
    [0.24, 0.3],
  ]) {
    const out = at(pen, z + rise, M.terracotta);
    const [x2, w2] = along ? [x, w] : [x + w * inset, w * (1 - inset * 2)];
    const [y2, h2] = along ? [y + h * inset, h * (1 - inset * 2)] : [y, h];
    out(x2, y2, w2, h2, tone);
    bars(out, x2, y2, w2, h2, count, deep(tone), along);
  }
  const ridge = at(pen, z + 0.55, M.terracotta);
  if (along) ridge(x, y + h / 2 - LINE, w, LINE * 2, 'line');
  else ridge(x + w / 2 - LINE, y, LINE * 2, h, 'line');
}

function terrace(pen, x, y, w, h, tones, { chance }, z = 1.4) {
  const out = at(pen, z, M.plaster);
  const hut = at(pen, z + 0.6, M.plaster);
  const cloth = at(pen, z + 0.3, M.cloth);
  // A parapet, then the floor it shelters.
  at(pen, z + 0.3, M.plaster)(x, y, w, h, tones[0]);
  const [main, second, third] = tones;
  out(x + LINE, y + LINE, w - LINE * 2, h - LINE * 2, main);
  ring(out, x + 0.25, y + 0.25, w - 0.5, h - 0.5, LINE, deep(main));
  const least = Math.min(w, h);
  // A stair hut, washing on the line, a water jar or two.
  const box = Math.max(0.75, least * 0.3);
  const [right, low] = [chance(0.5), chance(0.5)];
  const bx = right ? x + w - box - 0.5 : x + 0.5;
  const by = low ? y + h - box - 0.5 : y + 0.5;
  out(bx + 0.125, by + 0.125, box, box, 'shade');
  hut(bx, by, box, box, 'line');
  hut(bx + LINE, by + LINE, box - LINE * 2, box - LINE * 2, second);
  if (least < 2.5) return;
  const wy = low ? y + 0.625 : y + h - 1;
  for (let i = 0.75; i < w - 1; i += 0.5)
    if (chance(0.7))
      cloth(x + i, wy, 0.25, 0.375, chance(0.5) ? third : 'patio');
  const jx = right ? x + 0.625 : x + w - 0.875;
  for (let k = 0; k < 2; k += 1)
    out(jx, y + h / 2 - 0.25 + k * 0.5, 0.25, 0.25, k ? 'green' : second);
}

export function patioHouse(pen, x, y, w, h, tones, dice, z = 1.4) {
  const roof = (...args) => tiledRoof(pen, ...args, z);
  const out = at(pen, 0.15);
  const { chance } = dice;
  const [main, second] = tones;
  const least = Math.min(w, h);
  const wing = Math.max(1, least * 0.27);
  // Four wings of tiled roof meet around the court.
  roof(x, y, w, wing, main, true);
  roof(x, y + h - wing, w, wing, main, true);
  roof(x, y + wing, wing, h - wing * 2, chance(0.4) ? second : main, false);
  roof(x + w - wing, y + wing, wing, h - wing * 2, main, false);
  const [px, py, pw, ph] = [x + wing, y + wing, w - wing * 2, h - wing * 2];
  out(px, py, pw, ph, 'line');
  out(px + LINE, py + LINE, pw - LINE * 2, ph - LINE * 2, 'patio');
  out(px + LINE, py + LINE, pw - LINE * 2, 0.25, 'shade');
  out(px + LINE, py + LINE, 0.25, ph - LINE * 2, 'shade');
  const court = Math.min(pw, ph);
  if (court > 1.75)
    arcade(
      at(pen, 1),
      px + 0.25,
      py + 0.25,
      pw - 0.5,
      ph - 0.5,
      0.625,
      0.125,
      'line',
    );
  const pool = court * 0.34;
  const [cx, cy] = [px + pw / 2, py + ph / 2];
  if (chance(0.55)) {
    out(
      cx - pool / 2 - LINE,
      cy - pool / 2 - LINE,
      pool + LINE * 2,
      pool + LINE * 2,
      'accent',
    );
    out(cx - pool / 2, cy - pool / 2, pool, pool, 'water');
    out(cx - LINE / 2, cy - LINE / 2, LINE, LINE, 'patio');
  } else tree(pen, cx, cy, Math.max(0.5, pool * 1.3));
}

export function tree(pen, cx, cy, size, z = 0.9) {
  at(pen, z, M.foliage)(cx - size / 2, cy - size / 2, size, size, 'leaf');
  const crown = size * 0.7;
  at(pen, z + 0.35, M.foliage)(
    cx - size / 2,
    cy - size / 2,
    crown,
    crown,
    'green',
  );
}

// Returns what was built, so the page can count patios.
export function house(pen, lot, tones, ornament, dice) {
  const z = lot.z ?? 1.4;
  const out = at(pen, z, M.plaster);
  const { chance } = dice;
  const [x, y] = [lot.x + LINE, lot.y + LINE];
  const [w, h] = [lot.w - LINE * 2, lot.h - LINE * 2];
  const least = Math.min(lot.w, lot.h);
  out(lot.x, lot.y, lot.w, lot.h, 'line');
  if (least < 2) {
    tiledRoof(pen, x, y, w, h, tones[0], undefined, z);
    return 'plain';
  }
  if (least >= 3 && chance(ornament)) {
    tilework(at(pen, z + 0.1, M.glaze), x, y, w, h, tones, dice);
    return 'pattern';
  }
  if (least >= 4 && chance(0.75)) {
    patioHouse(pen, x, y, w, h, tones, dice, z);
    return 'patio';
  }
  if (Math.max(lot.w, lot.h) > 3 && chance(0.35)) {
    // Two neighbours under one outline: half roof, half terrace.
    const wide = w >= h;
    const cut = (wide ? w : h) * 0.5;
    tiledRoof(
      pen,
      x,
      y,
      wide ? cut : w,
      wide ? h : cut,
      tones[0],
      undefined,
      z,
    );
    if (wide)
      terrace(
        pen,
        x + cut + LINE,
        y,
        w - cut - LINE,
        h,
        [tones[1], tones[0], tones[2]],
        dice,
        z,
      );
    else
      terrace(
        pen,
        x,
        y + cut + LINE,
        w,
        h - cut - LINE,
        [tones[1], tones[0], tones[2]],
        dice,
        z,
      );
    return 'plain';
  }
  if (chance(0.5)) tiledRoof(pen, x, y, w, h, tones[0], undefined, z);
  else terrace(pen, x, y, w, h, tones, dice, z);
  return 'plain';
}

// ─── Countryside ─────────────────────────────────────────────────────────

function bed(out, x, y, w, h, { int, chance }) {
  const crop = chance(0.5) ? 'field' : 'green';
  const row = crop === 'field' ? 'green' : 'leaf';
  out(x, y, w, h, crop);
  if (Math.min(w, h) < 1.25) return;
  const upright = chance(0.5);
  switch (int(0, 5)) {
    case 0: // an orchard
      for (let j = 0.75; j < h - 0.5; j += 1.25)
        for (let i = 0.75; i < w - 0.5; i += 1.25)
          tree(out, x + i, y + j, 0.75);
      break;
    case 1: // vines on stakes
      bars(
        out,
        x + 0.25,
        y + 0.25,
        w - 0.5,
        h - 0.5,
        Math.max(1, Math.round((upright ? w : h) / 1.25)),
        row,
        upright,
      );
      dots(out, x + 0.25, y + 0.25, w - 0.5, h - 0.5, 1.25, 0.25, 'accent');
      break;
    case 2: // terraces
      nest(out, x, y, w, h, 0.375, [crop, row]);
      break;
    case 3: // seedlings
      dots(out, x, y, w, h, 0.625, 0.25, row);
      break;
    default: // furrows
      bars(
        out,
        x + 0.125,
        y + 0.125,
        w - 0.25,
        h - 0.25,
        Math.max(2, Math.round((upright ? w : h) / 0.75)),
        row,
        upright,
      );
  }
}

function beds(out, x, y, w, h, dice, depth = 0) {
  const { chance } = dice;
  const long = Math.max(w, h);
  if (long < 4 || depth > 3 || (depth > 1 && chance(0.3))) {
    bed(out, x, y, w, h, dice);
    return;
  }
  // Irrigation runs between the beds.
  const gap = depth ? 0.25 : 0.5;
  const cut = long * (0.35 + dice.int(0, 30) / 100);
  if (w >= h) {
    beds(out, x, y, cut - gap / 2, h, dice, depth + 1);
    out(x + cut - gap / 2, y, gap, h, depth ? 'pave' : 'water');
    beds(out, x + cut + gap / 2, y, w - cut - gap / 2, h, dice, depth + 1);
  } else {
    beds(out, x, y, w, cut - gap / 2, dice, depth + 1);
    out(x, y + cut - gap / 2, w, gap, depth ? 'pave' : 'water');
    beds(out, x, y + cut + gap / 2, w, h - cut - gap / 2, dice, depth + 1);
  }
}

export function farmland(out, { x, y, w, h }, dice) {
  const { int, chance } = dice;
  const least = Math.min(w, h);
  if (least > 5 && chance(0.12)) {
    // A hamlet: a handful of houses instead of crops.
    const [nx, ny] = [Math.floor(w / 3), Math.floor(h / 3)];
    for (let j = 0; j < ny; j += 1)
      for (let i = 0; i < nx; i += 1) {
        const [hx, hy] = [x + (i * w) / nx + 0.25, y + (j * h) / ny + 0.25];
        const [hw, hh] = [w / nx - 0.5, h / ny - 0.5];
        if (chance(0.25)) tree(out, hx + hw / 2, hy + hh / 2, 1.25);
        else {
          out(hx + 0.25, hy + 0.25, hw, hh, 'shade');
          house(
            out,
            { x: hx, y: hy, w: hw, h: hh },
            [`roof${int(0, 1)}`, 'roof0', 'accent'],
            0,
            dice,
          );
        }
      }
    return;
  }
  const edge = 0.25;
  out(x + edge, y + edge, w - edge * 2, h - edge * 2, 'leaf');
  beds(out, x + edge * 2, y + edge * 2, w - edge * 4, h - edge * 4, dice);
  if (least > 6 && chance(0.45)) {
    const [fx, fy] = [x + int(1, w - 6), y + int(1, h - 6)];
    out(fx + 0.375, fy + 0.375, 5, 5, 'shade');
    out(fx, fy, 5, 5, 'line');
    patioHouse(
      out,
      fx + LINE,
      fy + LINE,
      5 - LINE * 2,
      5 - LINE * 2,
      ['roof0', 'roof1', 'accent'],
      dice,
    );
  }
}
