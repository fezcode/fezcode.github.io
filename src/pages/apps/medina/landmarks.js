import {
  LINE,
  MATERIAL as M,
  at,
  arcade,
  bars,
  dots,
  fret,
  house,
  maze,
  merlon,
  nest,
  ring,
  tiledRoof,
  tilework,
  tree,
} from './motifs';

const pavilion = (out, cx, cy, size) => {
  nest(
    at(out, 1.6, M.terracotta),
    cx - size / 2,
    cy - size / 2,
    size,
    size,
    size / 9,
    ['line', 'roof0', 'deep0', 'accent', 'line'],
  );
};

// An awning over a market stall, with goods laid out in front of it.
export function stall(pen, x, y, tone, upright = false) {
  const out = at(pen, 0.8, M.cloth);
  const [w, h] = upright ? [1, 1.5] : [1.5, 1];
  out(x + 0.125, y + 0.125, w, h, 'shade');
  out(x, y, w, h, tone);
  bars(out, x, y, w, h, 3, 'patio', !upright);
}

// A chahar bagh: four gardens between crossing water channels.
function garden(pen, { x, y, w, h }, dice) {
  const out = at(pen, 0.15);
  out(x, y, w, h, 'line');
  out(x + 0.25, y + 0.25, w - 0.5, h - 0.5, 'patio');
  arcade(out, x + 0.5, y + 0.5, w - 1, h - 1, 0.75, 0.375, 'leaf');
  const [bw, bh] = [(w - 5) / 2, (h - 5) / 2];
  for (const bx of [x + 1.25, x + w - 1.25 - bw])
    for (const by of [y + 1.25, y + h - 1.25 - bh]) {
      out(bx, by, bw, bh, 'leaf');
      out(bx + LINE, by + LINE, bw - LINE * 2, bh - LINE * 2, 'green');
      const kind = dice.int(0, 2);
      if (kind === 0) maze(out, bx, by, bw, bh, 'leaf', dice);
      else if (kind === 1) {
        nest(out, bx + 0.25, by + 0.25, bw - 0.5, bh - 0.5, 0.375, [
          'green',
          'leaf',
        ]);
        dots(out, bx, by, bw, bh, 1, 0.25, 'accent');
      } else
        for (let j = 0.75; j < bh - 0.25; j += 1.125)
          for (let i = 0.75; i < bw - 0.25; i += 1.125)
            tree(out, bx + i, by + j, 0.75);
    }
  const [cx, cy] = [x + w / 2, y + h / 2];
  out(cx - 0.625, y + 1, 1.25, h - 2, 'accent');
  out(x + 1, cy - 0.625, w - 2, 1.25, 'accent');
  out(cx - 0.5, y + 1, 1, h - 2, 'water');
  out(x + 1, cy - 0.5, w - 2, 1, 'water');
  for (let k = 1.5; k < h - 1.5; k += 0.75)
    out(cx - LINE, y + k, 0.25, 0.25, 'ripple');
  for (let k = 1.5; k < w - 1.5; k += 0.75)
    out(x + k, cy - LINE, 0.25, 0.25, 'ripple');
  nest(out, cx - 1.75, cy - 1.75, 3.5, 3.5, 0.375, [
    'line',
    'patio',
    'accent',
    'water',
    'water',
  ]);
  for (const end of [y + 1, y + h - 1]) pavilion(out, cx, end, 1.75);
  for (const end of [x + 1, x + w - 1]) pavilion(out, end, cy, 1.75);
}

function plaza(pen, { x, y, w, h }, { int, chance }) {
  const out = at(pen, 0.1);
  out(x, y, w, h, 'line');
  out(x + 0.25, y + 0.25, w - 0.5, h - 0.5, 'patio');
  for (let j = 1; j < h - 1; j += 1)
    for (let i = 1; i < w - 1; i += 1)
      if ((i + j) % 2) {
        out(x + i, y + j, 1, 1, 'pave');
        out(x + i + 0.375, y + j + 0.375, 0.25, 0.25, 'patio');
      }
  ring(out, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 0.125, 'line');
  const s = Math.min(w, h) * 0.42;
  const [cx, cy] = [x + w / 2, y + h / 2];
  nest(out, cx - s / 2, cy - s / 2, s, s, 0.25, [
    'line',
    'patio',
    'accent',
    'patio',
    'water',
    'water',
    'ripple',
    'water',
  ]);
  const goods = ['roof0', 'roof2', 'accent', 'roof4'];
  for (let i = 1.25; i < w - 2.5; i += 2)
    for (const row of [y + 1.25, y + h - 2.25])
      if (chance(0.75)) stall(out, x + i, row, goods[int(0, 3)]);
  for (let j = 3.25; j < h - 4; j += 2)
    for (const column of [x + 1.25, x + w - 2.25])
      if (chance(0.6)) stall(out, column, y + j, goods[int(0, 3)], true);
  for (const tx of [cx - s / 2 - 0.75, cx + s / 2 + 0.75])
    for (const ty of [cy - s / 2 - 0.75, cy + s / 2 + 0.75])
      tree(out, tx, ty, 0.875);
}

// A forest of columns under striped arches, an orange-tree court, a minaret.
function mosque(pen, { x, y, w, h }, dice) {
  const out = at(pen, 2);
  const hall = Math.round(h * 0.58);
  out(x, y, w, h, 'line');
  out(x + 0.25, y + 0.25, w - 0.5, h - 0.5, 'accent');
  arcade(out, x + 0.375, y + 0.375, w - 0.75, h - 0.75, 1, 0.375, 'line');
  out(x + 1, y + 1, w - 2, hall - 1.5, 'line');
  const vault = at(pen, 2.2, M.terracotta);
  const bay = (w - 2.25) / Math.max(4, Math.round((w - 2.25) / 1.75));
  for (let i = 0; i * bay < w - 2.5; i += 1) {
    const [l, t] = [x + 1.125 + i * bay, y + 1.125];
    const [aw, ah] = [bay - LINE, hall - 1.75];
    vault(l, t, aw, ah, 'roof1');
    // Red and white voussoirs, bay after bay.
    bars(vault, l, t, aw, ah, Math.round(ah), 'roof0', false);
    out(l + aw / 2 - 0.25, t, 0.5, ah, 'patio');
    dots(out, l + aw / 2 - 0.25, t, 0.5, ah, 1, 0.25, 'line');
  }
  const dome = Math.max(3, w * 0.24);
  nest(at(pen, 3, M.gilt), x + w / 2 - dome / 2, y + 0.75, dome, dome, 0.25, [
    'line',
    'accent',
    'line',
    'roof2',
    'roof2',
    'patio',
  ]);
  const [cx, cy, cw, ch] = [x + 1, y + hall + 0.25, w - 2, h - hall - 1.25];
  const floor = at(pen, 0.15);
  floor(cx, cy, cw, ch, 'line');
  floor(cx + LINE, cy + LINE, cw - LINE * 2, ch - LINE * 2, 'patio');
  arcade(
    out,
    cx + 0.375,
    cy + 0.375,
    cw - 0.75,
    ch - 0.75,
    0.75,
    0.25,
    'roof0',
  );
  for (let j = 1.75; j < ch - 1; j += 1.75) {
    floor(cx + 1, cy + j - LINE, cw - 2, 0.25, 'water');
    for (let i = 1.75; i < cw - 1; i += 1.75) {
      tree(out, cx + i, cy + j, 1);
      out(cx + i, cy + j, 0.25, 0.25, 'accent', 1.3);
    }
  }
  const s = Math.max(5, Math.round(w / 4));
  const left = dice.chance(0.5) ? x : x + w - s;
  out(left, y + h - s, s, s, 'line', 3.4);
  tilework(
    at(pen, 3.6, M.glaze),
    left + 0.25,
    y + h - s + 0.25,
    s - 0.5,
    s - 0.5,
    ['accent', 'line', 'patio'],
    dice,
    1,
  );
  nest(at(pen, 4.6, M.gilt), left + s / 2 - 1, y + h - s / 2 - 1, 2, 2, 0.25, [
    'line',
    'patio',
    'line',
    'accent',
  ]);
}

function court(pen, x, y, w, h, dice, kind) {
  const out = at(pen, 0.15);
  out(x, y, w, h, 'line');
  out(x + LINE, y + LINE, w - LINE * 2, h - LINE * 2, 'patio');
  out(x + LINE, y + LINE, w - LINE * 2, 0.375, 'shade');
  arcade(out, x + 0.375, y + 0.375, w - 0.75, h - 0.75, 0.625, 0.25, 'roof0');
  if (Math.min(w, h) < 3) return;
  const [ix, iy, iw, ih] = [x + 1, y + 1, w - 2, h - 2];
  if (kind === 0) {
    // The long pool, hedged with myrtle.
    const upright = h > w;
    const [pw, ph] = upright ? [iw * 0.4, ih] : [iw, ih * 0.4];
    const [px, py] = [ix + (iw - pw) / 2, iy + (ih - ph) / 2];
    out(px - 0.5, py, pw + 1, ph, 'green');
    dots(out, px - 0.5, py, pw + 1, ph, 0.5, 0.25, 'leaf');
    out(px, py, pw, ph, 'accent');
    out(px + LINE, py + LINE, pw - LINE * 2, ph - LINE * 2, 'water');
    dots(out, px, py, pw, ph, 1, 0.25, 'ripple');
  } else if (kind === 1) {
    out(ix, iy, iw, ih, 'green');
    maze(out, ix, iy, iw, ih, 'leaf', dice);
    pavilion(out, ix + iw / 2, iy + ih / 2, Math.min(iw, ih, 2.5));
  } else {
    // The court of lions: a basin and four runnels.
    out(ix + iw / 2 - LINE, iy, 0.25, ih, 'water');
    out(ix, iy + ih / 2 - LINE, iw, 0.25, 'water');
    const s = Math.min(iw, ih) * 0.5;
    nest(out, ix + (iw - s) / 2, iy + (ih - s) / 2, s, s, s / 11, [
      'line',
      'patio',
      'accent',
      'patio',
      'water',
    ]);
  }
}

function palace(pen, { x, y, w, h }, dice) {
  const out = at(pen, 1.9);
  out(x, y, w, h, 'line');
  out(x + 0.25, y + 0.25, w - 0.5, h - 0.5, 'roof2');
  ring(out, x + 0.5, y + 0.5, w - 1, h - 1, 0.25, 'accent');
  arcade(out, x + 1, y + 1, w - 2, h - 2, 0.75, 0.375, 'patio');
  // Ranges of rooms and courts, cut up until each is about a house wide.
  let kind = dice.int(0, 2);
  const cutUp = (l, t, cw, ch, depth) => {
    const long = Math.max(cw, ch);
    if (depth > 3 || long < 7) {
      const open = Math.min(cw, ch) > 3.5 && dice.chance(0.62);
      if (open) {
        court(pen, l, t, cw - LINE, ch - LINE, dice, kind % 3);
        kind += 1;
      } else if (Math.min(cw, ch) > 2.5 && dice.chance(0.6)) {
        out(l, t, cw - LINE, ch - LINE, 'line');
        tilework(
          at(pen, 2.1, M.glaze),
          l + LINE,
          t + LINE,
          cw - LINE * 3,
          ch - LINE * 3,
          ['accent', 'roof2', 'patio'],
          dice,
        );
      } else
        tiledRoof(pen, l, t, cw - LINE, ch - LINE, 'roof0', undefined, 1.9);
      return;
    }
    const cut = Math.round(long * (0.4 + dice.int(0, 20) / 100));
    if (cw >= ch) {
      cutUp(l, t, cut, ch, depth + 1);
      cutUp(l + cut, t, cw - cut, ch, depth + 1);
    } else {
      cutUp(l, t, cw, cut, depth + 1);
      cutUp(l, t + cut, cw, ch - cut, depth + 1);
    }
  };
  out(x + 1.75, y + 1.75, w - 3.5, h - 3.5, 'line');
  cutUp(x + 1.875, y + 1.875, w - 3.625, h - 3.625, 0);
  for (const cx of [x, x + w - 2.5])
    for (const cy of [y, y + h - 2.5])
      nest(at(pen, 3, M.stone), cx, cy, 2.5, 2.5, 0.25, [
        'line',
        'accent',
        'line',
        'patio',
      ]);
}

// A covered market: lanes of awnings between rows of tiny shops.
function souk(pen, { x, y, w, h }, { int }) {
  const out = at(pen, 0.9, M.cloth);
  pen(x, y, w, h, 'line', 0.3);
  pen(x + 0.25, y + 0.25, w - 0.5, h - 0.5, 'pave', 0.1);
  const rows = Math.floor((h - 1) / 2.5);
  const tall = (h - 0.5) / rows;
  for (let j = 0; j < rows; j += 1) {
    const top = y + 0.5 + j * tall;
    for (let i = 0.5; i < w - 1.25; i += 1.5) {
      const tone = `roof${int(0, 5)}`;
      out(x + i, top, 1.25, tall - 1, 'line');
      out(x + i + LINE, top + LINE, 1, tall - 1.25, tone);
      bars(out, x + i + LINE, top + LINE, 1, tall - 1.25, 2, 'patio', true);
      out(x + i + 0.25, top + tall - 0.875, 0.25, 0.25, `roof${int(0, 5)}`);
      out(x + i + 0.75, top + tall - 0.875, 0.25, 0.25, 'accent');
    }
  }
}

// A bath house: vaults pierced with skylights around a hot room.
function hammam(pen, { x, y, w, h }, { chance }) {
  const out = at(pen, 1.7);
  out(x, y, w, h, 'line');
  tiledRoof(pen, x + 0.25, y + 0.25, w - 0.5, h - 0.5, 'roof1');
  const [nx, ny] = [
    Math.max(2, Math.floor((w - 1) / 3)),
    Math.max(2, Math.floor((h - 1) / 3)),
  ];
  const [cw, ch] = [(w - 1) / nx, (h - 1) / ny];
  for (let j = 0; j < ny; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const [l, t] = [x + 0.5 + i * cw + 0.125, y + 0.5 + j * ch + 0.125];
      out(l, t, cw - 0.25, ch - 0.25, 'line');
      out(
        l + LINE,
        t + LINE,
        cw - 0.5,
        ch - 0.5,
        chance(0.3) ? 'accent' : 'patio',
      );
      out(
        l + 0.375,
        t + 0.375,
        cw - 1,
        ch - 1,
        chance(0.5) ? 'water' : 'roof0',
      );
      dots(out, l + 0.375, t + 0.375, cw - 1, ch - 1, 0.625, 0.25, 'patio');
    }
}

// The citadel: a small walled town of its own.
function citadel(pen, { x, y, w, h }, dice) {
  const out = at(pen, 2.8, M.stone);
  out(x, y, w, h, 'line');
  arcade(out, x + 0.25, y + 0.25, w - 0.5, h - 0.5, 0.75, 0.375, 'accent');
  arcade(out, x + 1, y + 1, w - 2, h - 2, 0.75, 0.25, 'accent');
  pen(x + 1.5, y + 1.5, w - 3, h - 3, 'street', 0.2);
  const [nx, ny] = [Math.floor((w - 4) / 3.5), Math.floor((h - 4) / 3.5)];
  const [cw, ch] = [(w - 4) / nx, (h - 4) / ny];
  for (let j = 0; j < ny; j += 1)
    for (let i = 0; i < nx; i += 1) {
      if (i === nx >> 1 && j === ny >> 1) continue;
      house(
        pen,
        {
          x: x + 2 + i * cw + 0.25,
          y: y + 2 + j * ch + 0.25,
          w: cw - 0.5,
          h: ch - 0.5,
        },
        ['roof0', 'accent', 'roof1'],
        0.4,
        dice,
      );
    }
  const [kx, ky] = [x + 2 + (nx >> 1) * cw, y + 2 + (ny >> 1) * ch];
  out(kx, ky, cw, ch, 'line');
  fret(
    at(out, 3.2, M.gilt),
    kx + 0.25,
    ky + 0.25,
    cw - 0.5,
    ch - 0.5,
    'accent',
  );
  for (const cx of [x - 0.5, x + w - 2.5])
    for (const cy of [y - 0.5, y + h - 2.5])
      nest(out, cx, cy, 3, 3, 0.25, [
        'line',
        'accent',
        'line',
        'patio',
        'line',
      ]);
}

export const LANDMARKS = {
  garden,
  plaza,
  mosque,
  palace,
  souk,
  hammam,
  citadel,
};

export function tower(pen, x, y, size) {
  const out = at(pen, 3.2, M.stone);
  out(x + 0.375, y + 0.375, size, size, 'shade');
  out(x, y, size, size, 'line');
  arcade(
    out,
    x + 0.25,
    y + 0.25,
    size - 0.5,
    size - 0.5,
    0.75,
    0.375,
    'accent',
  );
  nest(out, x + 0.875, y + 0.875, size - 1.75, size - 1.75, 0.25, [
    'accent',
    'line',
    'patio',
    'line',
  ]);
}

export function boat(pen, x, y, upright, tone) {
  const out = (a, b, la, lb, token) => {
    const sail = token === 'patio' || token === tone;
    pen(a, b, la, lb, token, sail ? 0.9 : 0.15, sail ? M.cloth : M.wood);
  };
  const place = (a, b, la, lb, token) =>
    upright
      ? out(x + b, y + a, lb, la, token)
      : out(x + a, y + b, la, lb, token);
  place(0.25, 0, 2.5, 1, 'line');
  place(0, 0.25, 3, 0.5, 'line');
  place(0.375, 0.25, 2.25, 0.5, 'accent');
  place(1, -0.25, 0.75, 1.5, 'patio');
  place(1.25, -0.25, 0.25, 1.5, tone);
}

// Two friezes run round the map: stepped merlons, then a running key.
export function border(pen, W, H, band) {
  const out = at(pen, 0.5, M.glaze);
  const [fullW, fullH] = [W + band * 2, H + band * 2];
  out(0, 0, fullW, fullH, 'line');
  out(0.5, 0.5, fullW - 1, fullH - 1, 'accent');
  out(1, 1, fullW - 2, fullH - 2, 'line');
  const sides = [
    [W, (a, d, la, ld, t) => out(band + a, d, la, ld, t)],
    [W, (a, d, la, ld, t) => out(band + a, fullH - d - ld, la, ld, t)],
    [H, (a, d, la, ld, t) => out(d, band + a, ld, la, t)],
    [H, (a, d, la, ld, t) => out(fullW - d - ld, band + a, ld, la, t)],
  ];
  for (const [length, put] of sides) {
    put(0, 1.25, length, 5.75, 'patio');
    for (let a = 0, i = 0; a < length; a += 8, i += 1) {
      const tone = i % 2 ? 'tile0' : 'tile1';
      const other = i % 2 ? 'accent' : 'water';
      for (let k = 0; k < 6; k += 1) {
        const cut = k * 0.625;
        put(a + cut, 6.5 - k * 0.875 - 0.375, 8 - cut * 2, 0.875, tone);
      }
      for (let k = 0; k < 3; k += 1) {
        const cut = 2 + k * 0.625;
        put(a + cut, 6 - k * 0.875 - 0.25, 8 - cut * 2, 0.875, other);
      }
      put(a + 3.75, 5.5, 0.5, 0.75, 'patio');
      // The gap between two merlons holds a small star of its own.
      put(a - 0.375 + (i ? 0 : 0.375), 1.75, i ? 0.75 : 0.375, 1.75, other);
      if (i) put(a - 0.875, 2.25, 1.75, 0.75, other);
      if (i) put(a - 0.25, 2.375, 0.5, 0.5, 'patio');
    }
    put(0, 7.25, length, 0.25, 'accent');
    put(0, 7.75, length, 3.25, 'patio');
    for (let a = 0; a < length; a += 4) {
      put(a, 8, 4, 0.5, 'line');
      put(a + 3, 8, 0.5, 2.75, 'line');
      put(a + 0.5, 10.25, 3, 0.5, 'line');
      put(a + 0.5, 9.125, 0.5, 1.625, 'line');
      put(a + 0.5, 9.125, 1.75, 0.375, 'line');
      put(a + 1.5, 9.75, 0.75, 0.25, 'tile0');
    }
  }
  for (const x of [0, W + band])
    for (const y of [0, H + band]) {
      nest(out, x, y, band, band, 0.5, [
        'line',
        'accent',
        'line',
        'patio',
        'patio',
        'tile1',
        'tile1',
        'patio',
        'tile0',
        'tile0',
        'patio',
        'accent',
      ]);
      for (const [a, side] of [
        [1.5, 'bottom'],
        [band - 3, 'top'],
      ])
        merlon(out, x + 3.5, y + a, band - 7, 1.5, 4, 'tile0', side);
    }
  out(band - 0.5, band - 0.5, W + 1, H + 1, 'line');
}
