import { wrapText } from '../utils';

// Four generative-art themes. Each draws its picture from gradient noise
// seeded by the repository name, so every repo gets its own artwork and the
// same repo always gets the same one. The palette comes from the chosen
// primary, secondary and background colours.

// ---------------------------------------------------------------- helpers

const seedOf = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const makeRandom = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Gradient (Perlin-style) noise, roughly -1..1.
const makeNoise = (seed) => {
  const random = makeRandom(seed);
  const order = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = order[i & 255];
  const grad = (hash, x, y) => {
    const angle = (hash & 7) * 0.785398;
    return Math.cos(angle) * x + Math.sin(angle) * y;
  };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const mix = (a, b, t) => a + (b - a) * t;
  return (x, y) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    return mix(
      mix(
        grad(perm[perm[X] + Y], xf, yf),
        grad(perm[perm[X + 1] + Y], xf - 1, yf),
        u,
      ),
      mix(
        grad(perm[perm[X] + Y + 1], xf, yf - 1),
        grad(perm[perm[X + 1] + Y + 1], xf - 1, yf - 1),
        u,
      ),
      v,
    );
  };
};

// Three octaves of noise layered for natural-looking detail.
const layered = (noise, x, y) =>
  noise(x, y) +
  0.5 * noise(x * 2.03, y * 2.03) +
  0.25 * noise(x * 4.01, y * 4.01);

const toRgb = (hex) => {
  const clean = String(hex || '#000000').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0);
};
const blend = (a, b, t) => {
  const x = toRgb(a);
  const y = toRgb(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
};
const isDark = (hex) => {
  const [r, g, b] = toRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
};

// The repository details, set bottom-left over a scrim so they stay readable
// on top of any artwork.
const drawDetails = (ctx, width, height, scale, data, ink, scrim) => {
  const {
    repoOwner,
    repoName,
    description,
    language,
    stars,
    forks,
    supportUrl,
  } = data;
  const pad = 70 * scale;

  ctx.save();
  const shade = ctx.createLinearGradient(0, height * 0.42, 0, height);
  shade.addColorStop(
    0,
    blend(scrim, scrim, 0).replace('rgb', 'rgba').replace(')', ',0)'),
  );
  shade.addColorStop(
    1,
    blend(scrim, scrim, 0).replace('rgb', 'rgba').replace(')', ',0.94)'),
  );
  ctx.fillStyle = shade;
  ctx.fillRect(0, height * 0.42, width, height * 0.58);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;

  ctx.globalAlpha = 0.75;
  ctx.font = `500 ${22 * scale}px "JetBrains Mono", monospace`;
  ctx.fillText(repoOwner, pad, height - 250 * scale);

  ctx.globalAlpha = 1;
  let size = 84;
  ctx.font = `900 ${size * scale}px "Inter", sans-serif`;
  while (ctx.measureText(repoName).width > width - pad * 2 && size > 40) {
    size -= 4;
    ctx.font = `900 ${size * scale}px "Inter", sans-serif`;
  }
  ctx.fillText(repoName, pad, height - 170 * scale);

  ctx.globalAlpha = 0.85;
  ctx.font = `400 ${24 * scale}px "Inter", sans-serif`;
  wrapText(
    ctx,
    description,
    pad,
    height - 122 * scale,
    width * 0.62,
    32 * scale,
  );

  ctx.globalAlpha = 0.8;
  ctx.font = `700 ${18 * scale}px "JetBrains Mono", monospace`;
  const facts = [language, stars && `${stars} stars`, forks && `${forks} forks`]
    .filter(Boolean)
    .join('   /   ');
  ctx.fillText(facts, pad, height - 44 * scale);
  if (supportUrl) {
    ctx.textAlign = 'right';
    ctx.font = `400 ${18 * scale}px "JetBrains Mono", monospace`;
    ctx.fillText(supportUrl, width - pad, height - 44 * scale);
  }
  ctx.restore();
};

// ---------------------------------------------------------------- Currents

// A flow field: thousands of short strokes, each following the direction the
// noise gives at every step, so they gather into streams and eddies.
export const flowCurrents = (ctx, width, height, scale, data) => {
  const { primaryColor, secondaryColor, bgColor, showPattern, repoName } = data;
  const seed = seedOf(repoName || 'fezcodex');
  const noise = makeNoise(seed);
  const random = makeRandom(seed ^ 0x9e3779b9);
  const dark = isDark(bgColor);
  const paper = dark ? '#f1ece0' : '#14161a';
  const palette = [
    primaryColor,
    secondaryColor,
    blend(primaryColor, paper, 0.45),
    blend(secondaryColor, paper, 0.4),
    blend(primaryColor, secondaryColor, 0.5),
    paper,
  ];

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.lineCap = 'round';
  const strokes = showPattern ? 2000 : 1100;
  const stepLength = 5 * scale;
  const zoom = 330 * scale;
  for (let i = 0; i < strokes; i++) {
    let x = random() * width;
    let y = random() * height;
    ctx.strokeStyle =
      palette[Math.floor(Math.pow(random(), 1.3) * palette.length)];
    ctx.lineWidth = (0.5 + random() * 1.5) * scale;
    ctx.globalAlpha = 0.25 + random() * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 40 + Math.floor(random() * 90);
    for (let k = 0; k < steps; k++) {
      const angle = layered(noise, x / zoom, y / zoom) * Math.PI * 2.2;
      x += Math.cos(angle) * stepLength;
      y += Math.sin(angle) * stepLength;
      if (x < -10 || x > width + 10 || y < -10 || y > height + 10) break;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  drawDetails(
    ctx,
    width,
    height,
    scale,
    data,
    dark ? '#ffffff' : '#111111',
    bgColor,
  );
};

// ---------------------------------------------------------------- Strata

// Layered ridgelines: each band is a noise curve filled down to the bottom,
// drawn back to front, with the colour running from one end of the palette to
// the other.
export const strata = (ctx, width, height, scale, data) => {
  const { primaryColor, secondaryColor, bgColor, showPattern, repoName } = data;
  const noise = makeNoise(seedOf(repoName || 'fezcodex'));
  const sky = blend(primaryColor, '#ffffff', 0.78);
  const bands = 11;

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = blend(sky, '#ffffff', 0.6);
  ctx.beginPath();
  ctx.arc(width * 0.77, height * 0.2, 76 * scale, 0, Math.PI * 2);
  ctx.fill();

  const ridge = (i, x, offset) =>
    (75 + i * 49) * scale +
    offset +
    layered(noise, x / (260 * scale) + i * 3.1, i * 1.7 + offset * 0.0025) *
      (35 + i * 4.5) *
      scale +
    Math.sin(x / (95 * scale) + i) * 5 * scale;

  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    ctx.fillStyle =
      t < 0.5
        ? blend(blend(primaryColor, '#ffffff', 0.45), secondaryColor, t * 2)
        : blend(secondaryColor, bgColor, (t - 0.5) * 2);
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 8 * scale) ctx.lineTo(x, ridge(i, x, 0));
    ctx.lineTo(width, ridge(i, width, 0));
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    if (showPattern) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1 * scale;
      for (let k = 1; k <= 3; k++) {
        ctx.globalAlpha = 0.16 - k * 0.035;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 8 * scale) {
          const y = ridge(i, x, k * 10 * scale);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawDetails(
    ctx,
    width,
    height,
    scale,
    data,
    isDark(bgColor) ? '#ffffff' : '#111111',
    bgColor,
  );
};

// ---------------------------------------------------------------- Loom

// Weaving: horizontal coloured threads that drift with the noise, crossed by
// evenly spaced pale warp threads, which gives the over-and-under look.
export const loom = (ctx, width, height, scale, data) => {
  const { primaryColor, secondaryColor, bgColor, showPattern, repoName } = data;
  const seed = seedOf(repoName || 'fezcodex');
  const noise = makeNoise(seed);
  const random = makeRandom(seed ^ 0x51ed270b);
  const linen = '#e9dfc8';
  const yarns = [
    primaryColor,
    secondaryColor,
    bgColor,
    blend(primaryColor, '#ffffff', 0.45),
    blend(secondaryColor, '#000000', 0.35),
    blend(primaryColor, secondaryColor, 0.5),
    blend(bgColor, '#ffffff', 0.3),
  ];

  ctx.fillStyle = linen;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.lineCap = 'round';
  const rows = 46;
  for (let i = 0; i < rows; i++) {
    const baseY = 20 * scale + (i * (height - 40 * scale)) / (rows - 1);
    const pick = Math.floor(layered(noise, i / 6, 2) * 4 + 4 + random() * 1.5);
    const colour = yarns[Math.abs(pick) % yarns.length];
    const thickness = (5 + random() * 6) * scale;
    const trace = (lift) => {
      ctx.beginPath();
      for (let x = -10 * scale; x <= width + 10 * scale; x += 10 * scale) {
        const y =
          baseY +
          lift +
          layered(noise, x / (350 * scale), i / 9) * 23 * scale +
          Math.sin(x / (30 * scale) + i * 1.3) * 1.5 * scale;
        if (x <= -10 * scale) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = thickness + 2 * scale;
    trace(2 * scale);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colour;
    ctx.lineWidth = thickness;
    trace(0);
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = thickness * 0.22;
    trace(-thickness * 0.22);
  }
  ctx.restore();

  if (showPattern) {
    ctx.save();
    for (let x = 15 * scale; x < width; x += 22 * scale) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#efe6d2';
      ctx.fillRect(x, 0, 6 * scale, height);
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#000000';
      ctx.fillRect(x + 6 * scale, 0, 1.5 * scale, height);
    }
    ctx.restore();
  }

  drawDetails(ctx, width, height, scale, data, '#f4efe2', '#1d1a16');
};

// ---------------------------------------------------------------- Contours

// A contour map: the noise is treated as terrain height and a line is traced
// wherever the height crosses each level (marching squares), with every fifth
// line drawn heavier, as on a survey map.
export const contourLines = (ctx, width, height, scale, data) => {
  const { primaryColor, secondaryColor, bgColor, showPattern, repoName } = data;
  const noise = makeNoise(seedOf(repoName || 'fezcodex'));
  const dark = isDark(bgColor);
  const cell = 5 * scale;
  const cols = Math.ceil(width / cell) + 1;
  const rows = Math.ceil(height / cell) + 1;
  const field = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      field[j * cols + i] = layered(
        noise,
        (i * cell) / (380 * scale),
        (j * cell) / (380 * scale),
      );

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.lineCap = 'round';
  const levels = showPattern ? 26 : 14;
  for (let level = 0; level < levels; level++) {
    const t = -0.95 + (level / (levels - 1)) * 1.9;
    const major = level % 5 === 0;
    ctx.strokeStyle = major ? primaryColor : secondaryColor;
    ctx.globalAlpha = major ? 0.95 : 0.5;
    ctx.lineWidth = (major ? 1.8 : 0.9) * scale;
    ctx.beginPath();
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < cols - 1; i++) {
        const a = field[j * cols + i];
        const b = field[j * cols + i + 1];
        const c = field[(j + 1) * cols + i + 1];
        const d = field[(j + 1) * cols + i];
        const points = [];
        const at = (from, to) => (t - from) / (to - from);
        const below = (value) => value < t;
        if (below(a) !== below(b))
          points.push([(i + at(a, b)) * cell, j * cell]);
        if (below(b) !== below(c))
          points.push([(i + 1) * cell, (j + at(b, c)) * cell]);
        if (below(d) !== below(c))
          points.push([(i + at(d, c)) * cell, (j + 1) * cell]);
        if (below(a) !== below(d))
          points.push([i * cell, (j + at(a, d)) * cell]);
        for (let k = 0; k + 1 < points.length; k += 2) {
          ctx.moveTo(points[k][0], points[k][1]);
          ctx.lineTo(points[k + 1][0], points[k + 1][1]);
        }
      }
    ctx.stroke();
  }
  ctx.restore();

  drawDetails(
    ctx,
    width,
    height,
    scale,
    data,
    dark ? primaryColor : '#111111',
    bgColor,
  );
};
