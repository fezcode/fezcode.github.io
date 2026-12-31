// Where the goo is at any moment. Everything here is plain numbers: the
// renderer hands them to the shader, which turns them into liquid.
//
// Space: y runs 0 (top) to 1 (bottom), x runs 0 to `aspect`. The second photo
// is the liquid. It is a flat front plus up to MAX_BLOBS round-ended strokes,
// all joined by a smooth minimum so neighbours grow sticky necks.

export const MAX_BLOBS = 16;

export const MELTS = [
  { id: 'drip', label: 'Drip', hint: 'Runs down from the top' },
  { id: 'lava', label: 'Lava', hint: 'Blobs rise from below' },
  { id: 'bloom', label: 'Bloom', hint: 'Spots grow and join up' },
  { id: 'taffy', label: 'Taffy', hint: 'Sticky fingers from the side' },
];

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smoothstep = (a, b, v) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// Holes travel to the shader as numbers below -1.
const hole = (r) => -1 - r;

function randomFrom(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One loop melts photo 1 into photo 2, then photo 2 back into photo 1, with a
// short rest on each. `swapped` says which photo is the liquid.
export function loopAt(phase) {
  const at = ((phase % 1) + 1) % 1;
  const swapped = at >= 0.5;
  const half = (at % 0.5) * 2;
  const run = clamp((half - 0.08) / 0.84);
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * run);
  return { progress: 0.65 * run + 0.35 * eased, swapped };
}

// `phase` also drives the wobble, in whole turns, so the loop has no seam.
export function gooAt({ melt, progress: p, phase, aspect, seed, size }) {
  const rnd = randomFrom(seed);
  const turn = phase * Math.PI * 2;
  const env = Math.sin(Math.PI * p);
  const wobble = (amount) => {
    const speed = 1 + Math.floor(rnd() * 3);
    return amount * env * Math.sin(turn * speed + rnd() * 6.283);
  };
  const blobs = [];
  // x, y, how far the stroke reaches in x and y, radius. A radius from
  // hole() is a finger of the first photo poking into the liquid.
  const add = (x, y, dx, dy, r) => blobs.push([x, y, dx, dy, r]);
  const spread = (i, offset) => (offset + (i + 1) * 0.61803398875) % 1;
  // Liquid is where dot(point, front.xy) < front.z.
  let front = [0, 1, -10];

  if (melt === 'drip') {
    const level = -0.15 + 1.25 * p - 0.16 * env;
    front = [0, 1, level];
    const tips = [];
    for (let i = 0; i < 8; i += 1) {
      const x = ((i + 0.5 + (rnd() - 0.5) * 0.7) / 8) * aspect;
      const r = (0.03 + 0.045 * rnd()) * size;
      const reach = env * (0.08 + 0.5 * rnd() ** 1.6) + wobble(0.015);
      add(x, level - 0.1, 0, 0.1 + reach, r);
      tips.push([x, level + reach, r]);
    }
    // A heavy bead hangs at the end of every drip, some of them letting go.
    for (let i = 0; i < 8; i += 1) {
      const [x, y, r] = tips[i];
      add(x + wobble(0.006), y + env * 0.17 * rnd() ** 2, 0, 0, r * 1.3);
    }
  } else if (melt === 'lava') {
    const level = 1.15 - 1.25 * p + 0.2 * env;
    front = [0, -1, -level];
    const offset = rnd();
    for (let i = 0; i < MAX_BLOBS; i += 1) {
      const lift = env * (0.04 + 0.7 * rnd());
      const r = (0.04 + 0.08 * rnd()) * size * (0.4 + 0.6 * env);
      add(
        spread(i, offset) * aspect + wobble(0.03),
        level - lift + wobble(0.03),
        0,
        0,
        r,
      );
    }
  } else if (melt === 'bloom') {
    const offset = rnd();
    for (let i = 0; i < MAX_BLOBS; i += 1) {
      const delay = i === 0 ? 0 : rnd() * 0.4;
      const grown = clamp((p - delay) / (1 - delay));
      const y = (i + 0.5) / MAX_BLOBS;
      // Below zero until it is born, so it casts no shadow before it shows.
      const r =
        0.3 * grown ** 1.2 * (size + (1 - size) * p) -
        0.12 * (1 - smoothstep(0, 0.15, grown));
      add(
        spread(i, offset) * aspect + wobble(0.025),
        y + wobble(0.025),
        0,
        0,
        r,
      );
    }
  } else {
    const level = aspect * (1.12 - 1.24 * p);
    front = [-1, 0, -level];
    for (let i = 0; i < 9; i += 1) {
      const y = (i + 0.5 + (rnd() - 0.5) * 0.4) / 9;
      const reach = env * aspect * (0.1 + 0.3 * rnd()) + wobble(0.02);
      const r = (0.03 + 0.022 * rnd()) * size;
      const out = i % 2 === 0;
      add(level, y + wobble(0.006), out ? -reach : reach, 0, out ? r : hole(r));
    }
  }

  // Both ends must be clean: no liquid at the start, nothing else at the end.
  const grow =
    0.6 * smoothstep(0.88, 1, p) - 0.35 * (1 - smoothstep(0, 0.12, p));
  return { front, blobs, grow };
}

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

// The shader's distance field, without its ripples. Below zero is liquid.
export function fieldAt(goo, x, y, stick) {
  const { front, blobs, grow } = goo;
  let d = x * front[0] + y * front[1] - front[2];
  blobs.forEach(([bx, by, dx, dy, r]) => {
    const px = x - bx;
    const py = y - by;
    const along = clamp(
      (px * dx + py * dy) / Math.max(dx * dx + dy * dy, 1e-6),
    );
    const away =
      Math.hypot(px - dx * along, py - dy * along) - (r < -1 ? -1 - r : r);
    d = r < -1 ? -smin(-d, away, stick) : smin(d, away, stick);
  });
  return d - grow;
}
